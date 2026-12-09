// Sales Corner — SaaS paneli (app.salescorner.co ve salescorner.co/app/)
// Oturum Supabase'de; kota/plan kontrolü sunucuda (Supabase RPC + worker /api/app/*). Bu dosya yalnızca arayüzdür.
// BÖLME PLANI (STANDART §14 "≤2000 satır ya da bölünme planı yazılı"; T19 P3). Kalıp: rotaya özel gövde m/<ad>.js'e taşınır,
//   modül kur(C) ile çekirdek durumunu getter/setter üzerinden alır, ROTA_MOD/MOD_BAG'e eklenir; çekirdekte yalnız vekil kalır
//   (modül yokken "" ya da iskelet döndürür). Taşınanlar (T18): ekip, odeme, paylas (+ önceki turlarda fiyatlar, hesap, rakip, sekans,
//   seo, briefing, fireflies, takip, yonetim, ozel, palet). Sıradaki adaylar, sırayla: 1) renderJob + poll/startSync iş sonucu çizimi
//   (~140 satır) → m/is.js, yalnız araç rotalarında yüklenir (ekip/paylas renderJob çağırır: MOD_BAG'e is eklenir); 2) errorPage ve yetki yok ekranı (~45) → ilk hatada yüklenir, modül
//   yükleme hatası ekranı çekirdekte kalır; 3) authLayout/pageGiris/pageKayit/pageSifre/pageYeniSifre → m/giris.js (Tur 35 A13, yapıldı; Tur 36 A7:
//   yalnız oturum yokken iner). Çekirdekte kalanlar ve nedeni: errorPage (ağ yokken çizilen ekran; ağ isteyen modüle taşınırsa tam
//   gerektiği anda açılmaz), hataMetni (her hata yolunda eşzamanlı), palKabuk (Ara/⌘K'de kutu modülden önce anında açılır, INP). Genel bakış (pagePanel) çekirdekte kalır: LCP yolu.
//   Her taşımada: node --check, gorev.mjs 20/20, ilgili rota 1440/390 konsol 0, LCP medyanı gerilemez.
import { createClient } from "/_a/vendor/supabase-js-2.49.4.js";

// Dış adresler tek yerde (kit lint dis-adres). Hiçbiri kaynak yüklemez: Supabase oturum/RPC ucu supabase-js içinden, SITE ve FF_AYAR yalnız <a href> bağlantısıdır.
const SB_URL = "https://jqllcrmwjxnuzxbzfydu.supabase.co", SITE = "https://salescorner.co", FF_AYAR = "https://app.fireflies.ai/settings"; // lint-izin: panelin kendi Supabase arka ucu, şirketin kendi tanıtım/yasal sitesi (panel app.salescorner.co alt alanında çalışır), Fireflies API anahtarı ayar sayfası (yeni sekme bağlantısı)
const SB_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpxbGxjcm13anhudXp4YnpmeWR1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU0NzE2NzcsImV4cCI6MjExMTA0NzY3N30.kn2IDDNLcI3bjSOXlNWvx9ISHcvN9xkIezFh70xiqiw";
const initialHash = location.hash;
const sb = createClient(SB_URL, SB_ANON, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });

const $app = document.getElementById("app");
const S = { session: null, ben: null, benErr: "", setupErr: false, planlar: null, recovery: /type=recovery/.test(initialHash), authErr: "", yillik: false, odeme: null, abonelik: null };
{
  const m = initialHash.match(/error_description=([^&]+)/);
  if (m) S.authErr = decodeURIComponent(m[1].replace(/\+/g, " "));
}

// ---------- İkonlar (tek renk çizgi, currentColor) ----------
const ico = (d, z = 20) => `<svg class="ico" width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const P = {
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  trend: '<path d="M22 7l-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
  clip: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4M12 16h4M8 11h.01M8 16h.01"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1"/><path d="M12 18v4"/>',
  radar: '<path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/>',
  zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  cpu: '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
  code: '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
  head: '<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>',
  scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><circle cx="11.5" cy="11.5" r="3.5"/><path d="m16 16-2-2"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  chart: '<path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  file: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  up: '<path d="M7 17 17 7M7 7h10v10"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h3.5v-6h5v6H18a1 1 0 0 0 1-1V9.5"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chev: '<path d="m6 9 6 6 6-6"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  x: '<path d="M18 6 6 18"/><path d="M6 6l12 12"/>',
  out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
  arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  ext: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  circle: '<circle cx="12" cy="12" r="8"/>',
  dots: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  silgi: '<path d="m7 21-4.3-4.3a1 1 0 0 1 0-1.4l10-10a1 1 0 0 1 1.4 0l5.6 5.6a1 1 0 0 1 0 1.4L11 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>', // Tur 34 A1: Formu temizle
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
  copy: '<rect x="8" y="8" width="14" height="14" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4"/><path d="m15.4 6.5-6.8 4"/>',
  down: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  pause: '<path d="M9 5v14"/><path d="M15 5v14"/>',
  play: '<path d="M7 5v14l11-7z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/>',
  ygRahat: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9.5h18M3 14.5h18"/>',
  ygSik: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 8h18M3 12h18M3 16h18"/>',
  panelKapa: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/><path d="m16 15-3-3 3-3"/>',
  panelAc: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/><path d="m14 9 3 3-3 3"/>',
};
const ic = (k, z) => ico(P[k], z);

// ---------- Modüller ----------
// ad: sunucu ve plan satırlarında kullanılan ad (değişmez). menu: yalnız arayüzde görünen ad (silinirse ad'a düşer).
// kisa: menü ipucu ve "Yeni çalışma" menüsündeki tek satırlık açıklama. grup: sol menüdeki grup.
// Araç modülleri: k rota, ik ikon anahtarı (çizim ic(m.ik) ile; ikonun HTML kopyası tutulmaz, tek kaynak P)
// Tur 38 A8: "cold call" yerine tek Türkçe terim; mad("sogukArama") ile modüllere de bu kaynak gider
const SOGUK_ARAMA = "Soğuk arama senaryosu";
const MODS = [
  { k: "rakip", ad: "Rakip Analizi", grup: "pazar", ik: "target", kisa: "Rakiplerinizi karşılaştırın, sunumunu alın", d: "Rakip sitelerinizi tarar, güçlü/zayıf yönleri karşılaştırır ve hazır bir sunum çıkarır." },
  { k: "seo", ad: "SEO Analizi", grup: "pazar", ik: "trend", kisa: "Puan, eksikler ve içerik önerisi", d: "SEO puanı, eksikler, anahtar kelime hacimleri ve hazır içerik önerisi." },
  { k: "takip", ad: "Rakip Radarı", grup: "pazar", ik: "radar", kisa: "Haftalık rakip takibi: blog, RSS, LinkedIn", d: "Rakiplerinizin blog, RSS ve LinkedIn paylaşımlarını firma firma haftalık izler; özet ve aksiyon önerisi e-postanıza gelir." },
  { k: "sekans", ad: "Mesaj Sekansı", grup: "gorusme", ik: "pen", kisa: `${SOGUK_ARAMA} ve LinkedIn mesajları`, d: `Firmanız için ${SOGUK_ARAMA.toLocaleLowerCase("tr")} ve LinkedIn mesaj sekansı yazar.` },
  { k: "briefing", ad: "Toplantı Hazırlığı", grup: "gorusme", ik: "clip", kisa: "Görüşme öncesi hazırlık ve fırsat puanı", d: "Görüşme öncesi firma ve kişi araştırması, fırsat puanı ve hazırlık sunumu." },
  { k: "fireflies", ad: "Görüşme Analizi", grup: "gorusme", ik: "mic", kisa: "Fireflies kayıtlarına satış koçu gözüyle puan", d: "Fireflies kayıtlarınızı satış koçu gözüyle puanlar; itirazlar, BANT ve takip e-postası." },
];
const MOD = Object.fromEntries(MODS.map(m => [m.k, m]));
// Modül dışı sayfa/plan adları da tek kaynaktan: menü, başlık, plan kartı ve SSS aynı adı kullanır.
// Plan eylemi tek adla: birincil "Plan seç" (deneme/süre doldu), ikincil "Planı değiştir" (ücretli plan); plan kartında
// abonelik yoksa "Bu planı seç", abonelik varsa "Plan değişikliği iste" (aktif abonelikte yeni ödeme alınmaz, talep ekibe gider).
const AD_EK = { panel: "Genel bakış", ozel: "Özel Çözümler", klasor: "Klasör", fiyatlar: "Planlar ve fiyatlar", hesap: "Hesabım", admin: "Yönetim", davet: "Ekip daveti", sogukArama: SOGUK_ARAMA,
  planSec: "Plan seç", planDegis: "Planı değiştir", planBuSec: "Bu planı seç", planIste: "Plan değişikliği iste",
  denemeBitti: "Deneme bitti" };
// T13 P2: araç başına tek ad (MODS.ad); menü, h1, kırıntı, sekme başlığı, sonuç başlığı ve paylaşım başlığı yalnız mad(k)'dan okunur.
const mad = k => MOD[k]?.ad || AD_EK[k] || "";
// T16 P3: sunucudaki eski kayıt başlıkları ("Rakip takip özeti …") araç adıyla gösterilir (K6 tek ad); kayıt değişmez.
// Tur 36 A2: kayıt adı her yerde (Son çalışmalar, Klasör, Paylaşılanlar, Hazırlanan işler) tek kalıp "Firma — nitelik"; araç adı satırın alt bilgisinde.
// Sunucudaki eski biçimler gösterimde çevrilir, kayıt değişmez: "Araç adı — " öneki, "·" ayracı, "— 3 rakip karşılaştırması", "sekansı (6 adım)",
// "— toplantı briefingi" (→ toplantı hazırlığı), "… SEO raporu", "X keşif görüşmesi analizi".
// Tur 37 A13: uzun SEO adresi listede iki satıra taşmasın — alan adı + son yol parçası (ara parçalar "…", son parça 28 karakterden uzunsa kelime sınırında kısalır; 30 karakteri aşan çok parçalı alan adında yalnız son iki parça); tam ad satırın title'ında
const seoYol = a => { let [h, ...y] = a.split("/"); const e = h.split("."); if (h.length > 30 && e.length > 2) h = "…" + e.slice(-2).join("."); if (!y.length) return h; let s = y[y.length - 1]; if (s.length > 28) s = s.slice(0, 28).replace(/[-_.][^-_.]*$/, "") + "…"; return `${h}/${y.length > 1 ? "…/" : ""}${s}`; };
const kAd = (m, b, tam) => {
  b = String(b || "").replace(/\s+/g, " ").trim();
  if (m === "takip") return b.replace(/^Rakip tak(?:ip|ibi)(?=[\s:—-]|$)/i, mad("takip"));
  const on = mad(m).toLocaleLowerCase("tr"), lb = b.toLocaleLowerCase("tr");
  if (!b || lb === on) return b;
  if (on && lb.startsWith(on + " ")) b = b.slice(on.length).replace(/^\s*[—–·:-]\s*/, "") || b;
  let [f, ...p] = b.split(/\s+[—–·]\s+/), ek = p.join(" — ");
  if (/^toplu (?:briefing|hazırlık)$/i.test(f) && p.length) [f, ek] = [p[p.length - 1], ""]; // toplu kayıt: "Toplu hazırlık — tarih · Firma" (eski: "Toplu briefing")
  const kucuk = t => t.charAt(0).toLocaleLowerCase("tr") + t.slice(1);
  if (m === "briefing") return `${f.replace(/\s+toplantı briefingi$/i, "")} — toplantı hazırlığı`;
  if (m === "seo") { const u = f.replace(/\s+SEO raporu$/i, ""); return `${/^(?:https?:\/\/)?[\w.-]+\.[a-z]{2,}(?:[/?#]\S*)?$/i.test(u) ? (a => tam ? a : seoYol(a))(u.replace(/^(?:https?:\/\/)?(?:www\.)?/i, "").split(/[?#]/)[0].replace(/\/+$/, "")) : u} — SEO raporu`; }
  if (m === "fireflies") {
    if (ek) return `${f} — ${kucuk(ek).replace(/\s+analizi$/i, "")} analizi`;
    const x = f.match(/^(.+?)\s+(\S+ görüşmesi) analizi$/i);
    return x ? `${x[1]} — ${kucuk(x[2])} analizi` : `${f} — görüşme analizi`;
  }
  if (m === "rakip") return ek ? `${f} — ${ek.replace(/^(\d+) rakip(?: karşılaştırması)?(?:\s*\(.*\))?$/i, "$1 rakip")}` : `${f} — rakip analizi`;
  if (m === "sekans") return ek && !/^(?:satış |mesaj )?sekans(?:ı)?$/i.test(ek) ? `${f} — ${ek.replace(/\s*\(\d+ adım[^)]*\)$/, "")}` : `${f.replace(/\s*(?:satış |mesaj )?sekans(?:ı)?(?:\s*\(.*\))?$/i, "") || f} — mesaj sekansı`;
  return ek ? `${f} — ${ek}` : f;
};
// T14 P2: "Panele git" yerine kök sayfanın menüdeki adı (ek uyumu gerektirmeyen kalıp)
const panelGit = () => `${esc(mad("panel"))} sayfasına git`;
// Plan adı sunucudan gelir; "ozel" planı panelde menüdeki adla gösterilir (sunucu adı değişmez).
const planAdi = (kod, ad) => (kod === "ozel" ? mad("ozel") : ad || kod || ""); // arayüzde görünen araç adı
// T19 P2: süresi dolan denemede plan adının süre eki ("(14 gün)") yerine durum adı: menü, Plan kartı, Hesabım ve Yönetim aynı adı yazar
const planAdiDurum = (kod, ad, aktif) => (kod === "deneme" && !aktif ? mad("denemeBitti") : planAdi(kod, ad));
// İki grup, üçer araç: pazarı ve rakipleri izleyen araçlar / satış görüşmesinin öncesi ve sonrası.
const GRUP = { pazar: "Pazar ve rakipler", gorusme: "Satış görüşmeleri" };
// T14 P2: menü bilgi mimarisi — araç grupları, ardından hizmet, hesap ve (yalnız yöneticide) yönetici grubu; her grup başlıklı.
// T16 P3: Hizmetler grubu kalktı; Özel Çözümler hesap grubunda. T33 U1/U2: ilk grup başlıklı, Yönetim yalnız yöneticide ayrı "Yönetici" grubunda
// Tur 36 A1: grup adı role göre DEĞİŞMEZ (her rolde aynı ad); Yönetim yalnız yöneticide ayrı "Yönetici" grubunda.
// NAV_H tek kaynak: çekmece, dar menü ve komut paleti (palet grup başlıkları) bu sözlükten okur.
const NAV_H = { calisma: "Çalışma alanı", ...GRUP, hesap: "Hesap" }; // Tur 37 A1: tek öğeli "Yönetici" grubu yok. Tur 38 A6: "Hesap ve hizmetler" → "Hesap" (her rolde aynı; öğeler hesabın kendisi: profil, plan, özel çözüm talebi, yönetim)
const navGrupH = g => `<div class="nav-h">${esc(NAV_H[g])}</div>`;
const STEPS = {
  rakip: ["Siteler taranıyor", "Rakipler analiz ediliyor", "Karşılaştırma yapılıyor", "Sunum hazırlanıyor"],
  sekans: ["Kaynak inceleniyor", "Alıcı profili çıkarılıyor", `${SOGUK_ARAMA} yazılıyor`, "LinkedIn mesajları yazılıyor", "Sunum hazırlanıyor"],
  seo: ["Sayfa indiriliyor", "Başlık ve meta etiketleri inceleniyor", "Anahtar kelimeler çıkarılıyor", "İçerik önerisi yazılıyor"],
  briefing: ["Firma araştırılıyor", "Kişi profili inceleniyor", "Satış fırsatı puanlanıyor", "Toplantı sunumu hazırlanıyor"],
  fireflies: ["Transkript alınıyor", "Konuşma oranları hesaplanıyor", "Satış koçu analizi yapılıyor"],
};
const EST = { rakip: 240, sekans: 150, seo: 45, briefing: 120, fireflies: 60 };
const estDk = k => `${Math.round(EST[k] / 60) || 1}–${Math.ceil((EST[k] * 1.6) / 60)}`;
const PLAN_FALLBACK = [
  { kod: "deneme", ad: "Deneme (14 gün)", aylik_tl: 0, koltuk: 1, kota: { rakip: 0, sekans: 5, seo: 5, briefing: 5, fireflies: 3, takip: 1 } },
  { kod: "baslangic", ad: "Başlangıç", aylik_tl: 1490, koltuk: 1, kota: { rakip: 1, sekans: 3, seo: 2, briefing: 2, takip: 1 } },
  { kod: "profesyonel", ad: "Profesyonel", aylik_tl: 3490, koltuk: 1, kota: { rakip: 4, sekans: 15, seo: 8, briefing: 10, fireflies: 4, takip: 3 } },
  { kod: "ekip", ad: "Ekip", aylik_tl: 8990, koltuk: 5, kota: { rakip: 15, sekans: 60, seo: 30, briefing: 40, fireflies: 20, takip: 10 } },
  { kod: "ozel", ad: "Özel Çözümler", aylik_tl: null, koltuk: 0, kota: { rakip: -1, sekans: -1, seo: -1, briefing: -1, fireflies: -1, takip: -1 } },
];
const PLAN_META = {
  baslangic: { d: "Tek başına satış yapanlar için temel araçlar." },
  profesyonel: { d: "Aktif satış yapan profesyoneller için tam paket.", hot: true, ek: ["Kullanıcı başına fiyat; ekip arkadaşı için ek kullanıcı", "Sunumlarda kendi logonuz"] },
  ekip: { d: "Satış ekipleri için yüksek kota.", ek: ["5 kullanıcı dahil", "Öncelikli destek", "Sunumlarda kendi logonuz"] },
  ozel: { d: "Şirketinize özel kurulan yapay zekâ altyapısı." },
};

// ---------- Yardımcılar ----------
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const safeUrl = u => { try { const x = new URL(String(u)); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch { return ""; } };
// Tur 31 A3 (açılış uzun görevi): toLocale*String(…, seçenekler) her çağrıda yeni bir Intl biçimleyici kurar (liste başına yüzlerce);
// biçimleyiciler bir kez kurulur, çıktı aynıdır. Geçersiz tarih eskisi gibi "Invalid Date" döner (format() hata atmaz).
const INTL_N = new Intl.NumberFormat("tr-TR"), INTL_D = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric" }), INTL_DT = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const intlTarih = (f, d) => { const t = new Date(d); return isNaN(t) ? String(t) : f.format(t); };
const fmtN = n => INTL_N.format(n);
// Tur 38 A14: kullanım sayımı tek biçim "2 / 4 bu ay" (Rakip Radarı: "2 / 4 firma") — Yeni çalışma menüsü ve Genel bakış kartları aynı yardımcıyı kullanır;
// dar yerde ek (.sy-ek) app.css Tur 38 A bloğunda görsel olarak gizlenir ("2 / 4"), ekran okuyucu tam metni okur
const sayim = (k, kul, lim) => `${fmtN(kul)} / ${fmtN(lim)}<span class="sy-ek">${k === "takip" ? " firma" : " bu ay"}</span>`;
const fmtD = d => (d ? intlTarih(INTL_D, d).replace(/ (\d{4})$/, "\u00a0$1") : "—"); // T17 P2: yıl satıra yalnız düşmez
const fmtDT = d => (d ? intlTarih(INTL_DT, d).replace(/ (\d{1,2}:\d{2})$/, "\u00a0$1") : "—"); // T16 P2: saat tarihten ayrı satıra düşmez
const daysLeft = d => Math.max(0, Math.ceil((new Date(d) - Date.now()) / 864e5));
const wait = ms => new Promise(r => setTimeout(r, ms));
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const initials = s => (String(s || "?").trim().split(/[\s@.]+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("") || "?").toLocaleUpperCase("tr-TR");
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
function normUrl(s) {
  s = String(s || "").trim();
  if (!s) return "";
  if (!/^https?:\/\//i.test(s)) s = "https://" + s;
  try { const u = new URL(s); return u.hostname.includes(".") ? u.href : ""; } catch { return ""; }
}
const store = {
  get(k, d) { try { const v = localStorage.getItem("sc_app_" + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("sc_app_" + k, JSON.stringify(v)); } catch {} },
};
let toastT;
// Bildirim / alan iletisi içeriği tek yerden yazılır (ikon HTML'i + esc() ile kaçışlı metin)
// Tek HTML yazım noktası (T16 P1: innerHTML/outerHTML/insertAdjacentHTML yok). Şablonlar esc()/safeUrl()/ic() ile kurulur; dize canlı belgeye
// dize olarak girmez: etkisiz (inert) bir belgede <template> içinde ayrıştırılır (bağlamdan bağımsız: tr/td/option dahil), htmlTemizle()
// betik/gömülü çerçeve/olay özniteliği/javascript: adresini atar, kalan düğümler DOM yöntemleriyle yerleşir.
// yer: yok → içerik (replaceChildren), "dis" → öğenin kendisi (replaceWith), "beforebegin"/"afterbegin"/"beforeend"/"afterend" → before/prepend/append/after.
const HTML_AYR = new DOMParser();
const HTML_AT = "script,object,embed,base,meta,iframe,frame,frameset,noscript";
const HTML_URL = new Set(["href", "src", "action", "formaction", "xlink:href", "poster", "background"]);
function htmlTemizle(kok) {
  kok.querySelectorAll(HTML_AT).forEach(n => n.remove());
  kok.querySelectorAll("*").forEach(n => {
    for (const a of [...n.attributes]) {
      const ad = a.name; // HTML ayrıştırıcısı öznitelik adlarını zaten küçük harfe çevirir (SVG dahil, on* hep küçük)
      if (ad.startsWith("on") || ad === "srcdoc" || (HTML_URL.has(ad) && /^(?:javascript|vbscript|data:text\/html)/i.test(a.value.replace(/[\u0000-\u0020]/g, "")))) n.removeAttribute(a.name);
    }
    if (n.localName === "a" && n.target && !/\bnoopener\b/.test(n.rel)) n.rel = (n.rel + " noopener").trim();
  });
  return kok;
}
const htmlParca = html => {
  const t = HTML_AYR.parseFromString(`<template>${html == null ? "" : html}</template>`, "text/html").querySelector("template");
  return t ? htmlTemizle(t.content) : document.createDocumentFragment();
};
const HTML_YER = { beforebegin: "before", afterbegin: "prepend", beforeend: "append", afterend: "after", dis: "replaceWith" };
// Tur 36 PJ P1-a: kök :has (body:has(#shell.open)) yerine body.cek-acik; kabuk yeniden çizilince sınıf açık/kapalı durumla eşlenir
const cekSinif = () => document.body.classList.toggle("cek-acik", !!$app.querySelector("#shell.open"));
const htmlYaz = (el, html, yer) => { if (el) { el[HTML_YER[yer] || "replaceChildren"](htmlParca(html)); if (el === $app) cekSinif(); } };
const htmlEkle = (el, yer, html) => htmlYaz(el, html, yer);
// Alan düzeyi doğrulama: hatalı alan aria-invalid alır, iletisi alanın altında durur (aria-describedby);
// kullanıcı alanı değiştirince ileti kalkar. alanHatalari() ilk hatalı alana odaklanır.
const alanHataId = el => `${el.id || el.name || "alan"}-hata`;
function alanTemizle(el) {
  const id = alanHataId(el);
  document.getElementById(id)?.remove();
  const kutu = el.dataset.alanKutu; // Tur 27: alanKutuHata() bağı (ileti form kutusunda; kutu silinmez, yalnız bağ kalkar)
  el.removeAttribute("aria-invalid"); delete el.dataset.alanHata; delete el.dataset.alanKutu;
  const db = (el.getAttribute("aria-describedby") || "").split(/\s+/).filter(x => x && x !== id && x !== kutu);
  if (db.length) el.setAttribute("aria-describedby", db.join(" ")); else el.removeAttribute("aria-describedby");
}
function alanHata(el, metin) {
  if (!el) return;
  const id = alanHataId(el);
  let p = document.getElementById(id);
  if (!p) { p = document.createElement("p"); p.className = "hint f-hata"; p.id = id; (el.type === "checkbox" ? el.closest("label") || el : el).after(p); }
  htmlYaz(p, `${ic("alert", 16)}<span>${esc(metin)}</span>`);
  el.setAttribute("aria-invalid", "true");
  const db = (el.getAttribute("aria-describedby") || "").split(/\s+/).filter(x => x && x !== id);
  el.setAttribute("aria-describedby", [...db, id].join(" "));
  if (!el.dataset.alanHata) { el.dataset.alanHata = "1"; el.addEventListener(el.type === "checkbox" ? "change" : "input", () => alanTemizle(el), { once: true }); }
}
// hatalar: [[alan, metin], …]; önce formdaki eski alan iletileri temizlenir. Hata varsa true döner.
function alanHatalari(form, hatalar) {
  form?.querySelectorAll("[data-alan-hata]").forEach(alanTemizle);
  const h = hatalar.filter(x => x && x[0]);
  h.forEach(([el, m]) => alanHata(el, m));
  const ilk = h[0]?.[0];
  if (ilk) { ilk.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); ilk.focus({ preventScroll: true }); }
  return h.length > 0;
}
// Tur 27: sunucu doğrulama hatası (422/400) alana eşlenemediğinde ileti tek yerde, formun kutusunda kalır; olası alanlar
// aria-invalid alır ve aria-describedby ile o kutuya bağlanır, odak ilk alana gider. Formda bir sonraki düzenlemede işaretler kalkar.
const KUTU_DINLE = new WeakMap(); // form → önceki işaretin dinleyicileri (yeni işaretlemede eskisi kaldırılır)
// Tur 36 A5: öğe [alan, kural] olarak verilirse kural alanın ALTINDA da yazar (aria-describedby önce alan iletisi, sonra kutu).
function alanKutuHata(form, alanlar, kutu) {
  if (form) KUTU_DINLE.get(form)?.abort();
  form?.querySelectorAll("[data-alan-hata]").forEach(alanTemizle);
  const ciftler = alanlar.map(x => Array.isArray(x) ? x : [x, ""]).filter(x => x[0]), h = ciftler.map(x => x[0]);
  if (!form || !kutu?.id || !h.length) return false;
  ciftler.forEach(([el, metin]) => {
    el.dataset.alanHata = "1"; // alanHata() tek seferlik dinleyici eklemesin: işaretleri aşağıdaki form dinleyicisi kaldırır
    if (metin) alanHata(el, metin);
    el.setAttribute("aria-invalid", "true"); el.dataset.alanKutu = kutu.id;
    const db = (el.getAttribute("aria-describedby") || "").split(/\s+/).filter(x => x && x !== kutu.id);
    el.setAttribute("aria-describedby", [...db, kutu.id].join(" "));
  });
  const ac = new AbortController(); KUTU_DINLE.set(form, ac);
  const temizle = () => { ac.abort(); h.forEach(el => { if (el.dataset.alanKutu) alanTemizle(el); }); };
  form.addEventListener("input", temizle, { signal: ac.signal }); form.addEventListener("change", temizle, { signal: ac.signal });
  h[0].scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); h[0].focus({ preventScroll: true });
  return true;
}
// Kısa başarı / bilgi bildirimi (#toast, role=status): 2,6 sn sonra kapanır.
// Hata bildirimi ayrıdır ve kendiliğinden kapanmaz: toast(x, "err") → hataBildir(x).
function toast(t, tur) {
  if (tur === "err") return void hataBildir(String(t ?? ""));
  const el = document.getElementById("toast");
  let s = String(t ?? "");
  // Sondaki " ✓" artık ikonla gösterilir; eski çağrılar değişmeden çalışır
  if (!tur && /\s*✓\s*$/.test(s)) { tur = "ok"; s = s.replace(/\s*✓\s*$/, ""); }
  el.className = "toast on" + (tur ? " " + tur : "");
  htmlYaz(el, (tur === "ok" ? ic("check", 16) : "") + `<span>${esc(s)}</span>`);
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), 2600);
}
// Kalıcı hata bildirimi (#toast-hata, role=alert): ne oldu + ne yapmalı, kısa kod ("Kod: 503"),
// verilirse "Tekrar dene"; "Kapat" ya da Esc ile kapanır, odak bildirimi açan öğeye döner.
let HATA = null;
// T28 P3: odak yeri — adaylardan ilk bağlı, görünür, etkin olana; yedekle sonra liste kabı/sayfa başlığı (h1#bar-t, tabindex=-1, kaydırmadan). Odak asla BODY'de kalmaz.
function odakVer(adaylar, yedek = true) {
  for (const a of [...adaylar, ...(yedek ? ["#bar-t", "main.main"] : [])]) {
    const x = typeof a === "string" ? document.querySelector(a) : a;
    if (!x || !x.isConnected || x.disabled || !x.getClientRects().length || x.closest("[inert]")) continue;
    const kap = !x.matches("a[href],button,input,select,textarea,summary,[tabindex]");
    if (kap) x.tabIndex = -1;
    odakla(x, { preventScroll: kap || x.id === "bar-t" });
    if (document.activeElement === x) return x;
  }
  return null;
}
// Odak kaybolmuş sayılır: BODY, kopmuş düğüm, bildirim bölgesi ya da bir önceki adımda yedek olarak verilen kap/başlık
const odakKayip = (kap, ae = document.activeElement) => !ae || ae === document.body || !ae.isConnected || !!ae.closest("#toasts") || ae.matches("#bar-t, main.main") || !!(kap && ae.matches(kap));
// Tur 32 A2 · hata/boş/yetki yok/plan kilidi görünümü → başlığına odak (C.hataOdak; modüller de kullanır). Yalnız kullanıcı bir şey yaptıktan
// (tık/tuş) ya da rota değiştikten sonra; ilk açılışta odak taşınmaz (ilk Tab "İçeriğe geç"). Odak kullanıcıdaysa ya da "Tekrar dene"
// yeniden çizimi sürüyorsa (yenileOdak düğmeye döndürür) dokunulmaz. kap: kap öğesi/seçicisi; sec: kap içindeki başlık.
// o.ikincil: sayfanın bir parçası (ör. Genel bakış › Son çalışmalar) — rota başlığındaki (h1#bar-t) odak alınmaz, yalnız kaybolmuşsa taşınır.
let ODAK_IZIN = false, SON_TUS = null;
for (const t of ["pointerdown", "keydown"]) document.addEventListener(t, () => { ODAK_IZIN = true; SON_TUS = t === "keydown"; }, { capture: true, passive: true });
// Tur 38 A4: betikle verilen odak — klavye bağlamında (ya da henüz etkileşim yokken) focusVisible:true; tabindex=-1 hedefte .odak-prog (B4 görünümü), odak gidince kalkar
function odakla(x, o = {}) { const kv = SON_TUS !== false; x.focus({ ...o, focusVisible: kv }); if (kv && x.tabIndex < 0 && document.activeElement === x) { x.classList.add("odak-prog"); x.addEventListener("blur", () => x.classList.remove("odak-prog"), { once: true }); } }
addEventListener("hashchange", () => (ODAK_IZIN = true));
// Tur 35 A4: hata kutusunda (.hk) tek odak kuralı — ilk hatada da "Tekrar dene" sonrasında da aynı: 401'de "Yeniden giriş yap",
// yoksa "Tekrar dene", o da yoksa kutu başlığı (.hk-t). Modüller C.kutuOdak ile aynı kuralı kullanır.
const kutuAdaylar = hk => [hk.querySelector(".hk-a [data-logout]"), [...hk.querySelectorAll(".hk-a button:not([data-logout])")].find(b => /Tekrar dene/.test(b.textContent)), hk.querySelector(".hk-t")].filter(Boolean);
function kutuOdak(x) {
  const el = typeof x === "string" ? document.querySelector(x) : x, hk = el && el.isConnected ? el.closest(".hk") || el.querySelector(".hk") : null;
  return hk ? odakVer(kutuAdaylar(hk), false) : null;
}
// o.ilk === false: ilk açılışta (kullanıcı henüz bir şey yapmadan) odak taşınmaz — ilk Tab "İçeriğe geç" (Tur 35 A2: yetki yok ekranı)
function hataOdak(kap, sec = ".hk-t, h2", o = {}) {
  const ae = document.activeElement; // Tur 34 A3: ilk açılışta da yükleme hatası kutuya (yalnız odak BODY iken; kullanıcı bir şey yaptıysa eski kural)
  if ((!ODAK_IZIN && ((ae && ae !== document.body) || o.ilk === false)) || (yenileOdak && Date.now() - yenileOdak.t < 15000)) return null;
  if (!odakKayip(null, ae) || (o.ikincil && ae && ae.matches("#bar-t, main.main"))) return null;
  const k = typeof kap === "string" ? document.querySelector(kap) : kap;
  const h = k && k.isConnected ? (k.matches(sec) ? k : k.querySelector(sec)) : null;
  return h ? (h.closest(".hk") ? kutuOdak(h) : odakVer([h], false)) : null;
}
function hataBildir(e, o = {}) {
  const h = typeof e === "string" ? { t: e, kod: "", tekrar: true } : hataMetni(e, o.yedek);
  if (o.metin) h.t = o.metin; // bağlama özel metin; kod yine gösterilir
  if (o.kod && !h.kod) h.kod = String(o.kod); // Tur 31 A6: sunucunun döndürdüğü neden kodu (istisnasız ret)
  // Tur 37 A9: api() 401 iletisi metin olarak gelir (kod yok); oturum düştüyse yine "Yeniden giriş yap" çıkar, "Tekrar dene" çıkmaz
  const oturum = String(h.kod) === "401" || /^Oturumunuzun süresi doldu/.test(String(h.t));
  if (oturum) h.tekrar = false;
  const el = document.getElementById("toast-hata");
  if (!el) return h;
  // o.odak: işlem geri alındığında (silme reddedildi, satır geri geldi) odağın gideceği öğe — yalnız odak kaybolmuşsa taşınır
  const kayip = odakKayip(o.kap), icteydi = el.contains(document.activeElement);
  let ae = document.activeElement;
  if (o.odak && kayip) ae = odakVer([o.odak], false) || ae;
  // Tur 30 B2: "Tekrar dene" yalnız tekrar denemekle düzelebilecek hatalarda (5xx, ağ, 429); 400/422 ve 401'de gösterilmez
  const tekrarOk = h.tekrar;
  HATA = { tekrar: typeof o.tekrar === "function" && tekrarOk ? o.tekrar : null, odak: ae && ae !== document.body && !el.contains(ae) && !ae.matches("#bar-t, main.main") ? ae : (HATA && HATA.odak) || null, kap: o.kap || (HATA && HATA.kap) || null };
  el.className = "toast err on";
  // o.baslik: hangi işlemin başarısız olduğu ("Kayıt silinemedi.") nedenin önüne yazılır; neden zaten aynıysa tekrarlanmaz
  const bas = o.baslik && !String(h.t).startsWith(o.baslik) ? `<b>${esc(o.baslik)}</b> ` : "";
  htmlYaz(el, `${ic("alert", 16)}<span class="toast-m">${bas}${esc(h.t)}${h.kod ? `<small class="toast-k">Kod: ${esc(h.kod)}</small>` : ""}</span>`
    + (HATA.tekrar ? `<button type="button" class="toast-b" data-hata-tekrar>${ic("refresh", 16)}Tekrar dene</button>` : "")
    + (oturum ? '<button type="button" class="toast-b" data-logout>Yeniden giriş yap</button>' : "") // Tur 32 A1: oturum düştüyse giriş yolu
    + `<button type="button" class="toast-x" data-hata-kapat aria-label="Bildirimi kapat">${ic("x", 16)}</button>`);
  // Odak hâlâ kayıpsa (geri gelen satır yok ya da odak eski bildirimin içindeydi) bildirimin eylem düğmesine
  if (kayip && (o.odak || icteydi)) { const b = el.querySelector("[data-hata-tekrar], [data-logout], [data-hata-kapat]"); if (b && odakKayip(o.kap)) b.focus(); }
  return h;
}
function hataKapat(odakla) {
  const el = document.getElementById("toast-hata"), h = HATA;
  if (!el || !el.classList.contains("on")) return;
  const ae = document.activeElement, icerde = el.contains(ae);
  el.className = "toast err"; el.replaceChildren(); HATA = null;
  // Kapat/Esc: odak tetikleyiciye; tetikleyici yoksa liste kabı → sayfa başlığı (asla BODY)
  if (odakla || icerde || !ae || ae === document.body) odakVer([h && h.odak, h && h.kap].filter(Boolean));
}
// Geri alınabilir işlem bildirimi (#toast-eylem): "… silindi" + [Geri al] + [Kapat]. Kendiliğinden kapanmaz (★#5, WCAG 2.2.1):
// kullanıcı kapatınca, başka bir geri alınabilir işlem başlayınca, rota değişince ya da sayfadan çıkarken (pagehide) işlem sunucuya gönderilir.
let GERI = null;
function geriAlBildir(metin, { geriAl, bitir, kap, odakla, bekle }) {
  geriAlBitir();
  const el = document.getElementById("toast-eylem"), ae = document.activeElement;
  // odak: bildirim açılırken odağın olduğu öğe (silinen satırın yerine geçen düğme); kap: liste kabı (yedek)
  GERI = { geriAl, bitir, kap: kap || null, odak: ae && ae !== document.body && !ae.closest("#toasts") ? ae : null };
  el.className = "toast on";
  // Tur 30 B5: bekle — işlem henüz sunucuya gitmedi; başarı simgesi (check) yerine bekleme simgesi
  htmlYaz(el, `${ic(bekle ? "clock" : "check", 16)}<span class="toast-m">${esc(metin)}</span><button type="button" class="toast-b" data-geri-al>${ic("undo", 16)}Geri al</button>`
    + `<button type="button" class="toast-x" data-geri-kapat aria-label="Bildirimi kapat">${ic("x", 16)}</button>`);
  // T29 B12: odakla — tetikleyici satırla birlikte kalktıysa odak "Geri al"a (asla BODY); kapanınca kap'a (ör. sayfa başlığı #bar-t)
  if (odakla) el.querySelector("[data-geri-al]")?.focus();
}
function geriKapat() { const el = document.getElementById("toast-eylem"); if (el) { el.className = "toast"; el.replaceChildren(); } }
function geriAlBitir(acil) { const g = GERI; if (!g) return; GERI = null; geriKapat(); g.bitir(!!acil); }
function geriAlIptal() { const g = GERI; if (!g) return; GERI = null; geriKapat(); g.geriAl(); if (odakKayip(g.kap)) odakVer([g.odak, g.kap].filter(Boolean)); }
// Kapat/Esc: işlem gönderilir; odak bildirimdeyse (ya da kaybolmuşsa) tetikleyicinin yerine → liste kabı → sayfa başlığı
function geriAlKapat() { const g = GERI; if (!g) return; const kayip = odakKayip(g.kap); geriAlBitir(); if (kayip) odakVer([g.odak, g.kap].filter(Boolean)); }
// Sayfadan çıkarken bekleyen işlem hemen gönderilir (sb.rpc oturum kilidini beklediği için burada keepalive fetch kullanılır; aynı RPC ucu)
function acilRpc(fn, args) {
  const tok = S.session && S.session.access_token;
  if (!tok) return;
  try { fetch(`${SB_URL}/rest/v1/rpc/${fn}`, { method: "POST", keepalive: true, headers: { "content-type": "application/json", apikey: SB_ANON, authorization: "Bearer " + tok }, body: JSON.stringify(args || {}) }).catch(() => {}); } catch {}
}
addEventListener("pagehide", () => geriAlBitir(true));
addEventListener("beforeunload", () => geriAlBitir(true));
{
  const kap = document.getElementById("toasts");
  if (kap) {
    kap.addEventListener("click", e => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.hasAttribute("data-hata-kapat")) hataKapat(true);
      else if (b.hasAttribute("data-hata-tekrar")) { const f = HATA && HATA.tekrar; hataKapat(true); if (f) f(); }
      else if (b.hasAttribute("data-geri-al")) geriAlIptal();
      else if (b.hasAttribute("data-geri-kapat")) geriAlKapat();
    });
    // T29 B9: açık bildirim yığınının yüksekliği --toast-h'ye yazılır; dar ekranda (<768) sayfa alt dolgusu bu kadar büyür, son satır bildirimin altında kalmaz
    if ("ResizeObserver" in window) new ResizeObserver(() => document.documentElement.style.setProperty("--toast-h", Math.ceil(kap.getBoundingClientRect().height) + "px")).observe(kap);
  }
}
// Sayaç dolulukları: şablon yalnız data-pct yazar; genişlik CSS'te .meter>i{width:var(--pct)} ile verilir (satır içi style= yok).
// render() sonunda ve DOM'a eklenen her parçada (iş sonucu, toplu briefing, firma kartı) boyanır.
function sayacBoya(kok) {
  if (!kok || kok.nodeType !== 1) return;
  const boya = el => { const v = Number(el.dataset.pct); el.style.setProperty("--pct", (Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 0) + "%"); };
  if (kok.matches("[data-pct]")) boya(kok);
  kok.querySelectorAll("[data-pct]").forEach(boya);
}
// Tur 36 PJ P1-b: kök :has kuralları (html/body:has(...)) yerine <html> sınıfları; her DOM/sınıf değişikliği tüm belge stilini yeniden hesaplatmaz.
// Gözlemci mikro görevde (aynı karede, boyamadan önce) eşler; toggle durum aynıysa özniteliğe dokunmaz.
function kokSinif() {
  const k = document.documentElement.classList, f = document.getElementById("f"), t = document.getElementById("toasts"), oz = document.getElementById("oz-bar");
  k.toggle("toast-acik", !!(t && t.querySelector(":scope>.on")));
  k.toggle("form-alt-var", !!(f && f.querySelector(".form-alt")));
  k.toggle("form-kilitli", !!(f && f.classList.contains("kilitli")));
  k.toggle("oz-bar-acik", !!(oz && oz.classList.contains("oz-bar") && !oz.hidden));
}
// Tur 36 PJ P4-d: yükleniyor iskeleti (.isk / .mod-yuk) 3 s'den uzun kalırsa içine görünür "Veriler yükleniyor…" notu (mutlak konum, yer kaplamaz → CLS 0).
// İskelet aria-busy olduğundan duyuru #sr-durum canlı bölgesinden yapılır; not ekran okuyucudan gizli (çift okuma yok). Depoya hiçbir şey yazılmaz.
// Tur 38 A12: 5 s'yi geçince not "Hâlâ yükleniyor…" olur ve bir kez (#sr-durum, polite) duyurulur; 3 s notu sessiz. Süre iskeletin kimliğiyle
// (rota + ekran okuyucu metni) tutulur: yeniden çizilen iskelet saati sıfırlamaz (Klasör/Radar/Yönetim). Veri gelince iskeletle birlikte kalkar.
const YAVAS = new WeakSet(), YAVAS_T = new Map();
function yavasNot(k, metin) { let n = k.querySelector(":scope>.yuk-not"); if (!n) { n = document.createElement("p"); n.className = "yuk-not"; n.setAttribute("aria-hidden", "true"); k.append(n); } if (n.textContent !== metin) n.textContent = metin; }
function yavasIzle() {
  const simdi = performance.now(), gor = new Set();
  for (const k of document.querySelectorAll(".isk[aria-busy=true],.mod-yuk")) {
    const ad = location.hash + "|" + (k.querySelector(":scope>.sr")?.textContent || k.className); gor.add(ad);
    let z = YAVAS_T.get(ad); if (!z) YAVAS_T.set(ad, (z = { t: simdi, duyuru: false }));
    if (YAVAS.has(k)) continue; YAVAS.add(k);
    const gec = simdi - z.t, ok = () => k.isConnected && k.getClientRects().length;
    setTimeout(() => { if (ok() && performance.now() - z.t < 5000) yavasNot(k, "Veriler yükleniyor…"); }, Math.max(0, 3000 - gec));
    setTimeout(() => { if (!ok()) return; yavasNot(k, "Hâlâ yükleniyor…"); if (!z.duyuru) { z.duyuru = true; srDuyur("Hâlâ yükleniyor…"); } }, Math.max(0, 5000 - gec));
  }
  for (const ad of YAVAS_T.keys()) if (!gor.has(ad)) YAVAS_T.delete(ad);
}
new MutationObserver(ms => { for (const m of ms) m.addedNodes.forEach(sayacBoya); kokSinif(); yavasIzle(); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "hidden"] });
kokSinif();
// rol verilmezse hata role=alert (kullanıcının başlattığı işlem); kendiliğinden yüklenen içerikte "status" verilir
const msg = (kind, html, rol) => `<div class="msg ${kind}" role="${rol || (kind === "err" ? "alert" : "status")}">${html}</div>`;
function setMsg(id, kind, html) { const el = document.getElementById(id); if (el) htmlYaz(el, html ? msg(kind, html) : ""); }
// Yükleniyor iskeleti: listenin satır ölçüsünde n satır (.isk-row = .rw ölçüsü; yükseklik değişmez, CLS yok).
// o.s: ikonsuz kısa satır (.rw.s), o.sr: ekran okuyucu metni, o.cls: ek sınıf (bağlama göre çerçeve).
// Tur 30 B6: o.a — satır eylem yer tutucuları (küçük düğme + simge düğmesi; ör. Klasör "Aç" + çöp), gerçek satır anatomisi
function sk(n = 3, o = {}) {
  const sat = `<div class="isk-row${o.s ? " s" : ""}${o.a ? " a" : ""}">${o.s ? "" : '<i class="isk-i"></i>'}<span class="isk-b"><i class="isk-l"></i><i class="isk-l k"></i></span>${o.a ? '<span class="isk-a"><i class="isk-ab"></i><i class="isk-ai"></i></span>' : ""}</div>`;
  return `<div class="isk${o.cls ? " " + o.cls : ""}" role="status" aria-busy="true"><span class="sr">${esc(o.sr || "Yükleniyor…")}</span><div class="isk-rows" aria-hidden="true">${sat.repeat(Math.max(1, n))}</div></div>`;
}
// Metin iskeleti (açılan çıktı gövdesi): paragraf çubukları
const skMetin = (sr, n = 4) => `<div class="isk isk-p" role="status" aria-busy="true"><span class="sr">${esc(sr || "Yükleniyor…")}</span><span class="isk-b" aria-hidden="true">${'<i class="isk-l"></i>'.repeat(n)}</span></div>`;
// Tek hata deseni: başlık + açıklama (hataMetni'nden geçmiş ya da sabit metin) + "Tekrar dene" (+ gerekirse Destek).
// Kullanıcının başlattığı işlemde role=alert; liste yüklemelerinde role=status (sessiz duyuru).
const DESTEK = "/iletisim#form";
// ek: güvenli (uygulamanın ürettiği) ek eylem HTML'i, ör. planCta().
// T14 P1: kod verilirse (hataMetni(e).kod: HTTP durumu ya da veritabanı kodu) kutuda "Kod:" satırı; bildirim (#toast-hata) ile aynı biçim
// Tur 30 B1/B2: tekrar=false (hataMetni(e).tekrar: 401, 400/422, 403) iken "Tekrar dene" düğmesi çizilmez
function hataKutu({ baslik = "Yüklenemedi", metin = "", yenile = "", destek = false, alert = false, cls = "", ek = "", kod = "", tekrar = true } = {}) {
  return `<div class="hk${cls ? " " + cls : ""}" role="${alert ? "alert" : "status"}"><span class="hk-i" aria-hidden="true">${ic("alert", 16)}</span><div class="hk-b"><b class="hk-t">${esc(baslik)}</b>${metin ? `<p>${esc(metin)}</p>` : ""}${kod ? `<small class="hk-kod">Kod: ${esc(kod)}</small>` : ""}<div class="hk-a">${yenile && tekrar !== false ? `<button type="button" class="btn btn-g btn-s" ${yenile}>${ic("refresh", 16)}Tekrar dene</button>` : ""}${String(kod) === "401" ? '<button type="button" class="btn btn-p btn-s" data-logout>Yeniden giriş yap</button>' : ""}${ek}${destek ? `<a class="linkbtn" href="${DESTEK}">Destek</a>` : ""}</div></div></div>`;
}
// Meşgul düğme: özgün etiket kalır (ilk ikonun yerine dönen gösterge), aria-busy + aria-disabled; odak düğmede kalır.
// İlerleme metni (label) ekran okuyucuya #sr-durum canlı bölgesinden duyurulur. Çift tıklama / Enter / Space aşağıdaki
// yakalama dinleyicisiyle engellenir (disabled kullanılmaz: odak kaybolmasın).
// T28 P5: özgün etiket HTML metni olarak değil, düğüm kopyası olarak saklanır (WeakMap; geri yüklemede ayrıştırma yok, ikon aynen döner)
const BUSY_ETIKET = new WeakMap();
const BUSY_SR = new WeakMap(); // düğme → #sr-durum'a yazdığı ilerleme metni
function busy(btn, on, label) {
  if (!btn) return;
  if (on) {
    if (btn.getAttribute("aria-busy") === "true") return;
    BUSY_ETIKET.set(btn, Array.from(btn.childNodes, n => n.cloneNode(true)));
    const ico = btn.querySelector("svg.ico");
    const sp = document.createElement("span"); sp.className = "spin s"; sp.setAttribute("aria-hidden", "true");
    if (ico) ico.replaceWith(sp); else btn.prepend(sp);
    btn.setAttribute("aria-busy", "true"); btn.setAttribute("aria-disabled", "true");
    const srt = label && /[^.…\s]/.test(label) ? label : "Lütfen bekleyin…"; BUSY_SR.set(btn, srt); srDuyur(srt);
  } else {
    btn.removeAttribute("aria-busy"); btn.removeAttribute("aria-disabled"); btn.disabled = false;
    // Tur 30 B4: bekleyen "…ılıyor" duyurusu iptal; okunmuş olan da bölgeden kalkar (hata/başarı iletisinden sonra eski durum kalmaz)
    if (SR_ZAMAN) { clearTimeout(SR_ZAMAN); SR_ZAMAN = 0; }
    const srb = document.getElementById("sr-durum"), srt = BUSY_SR.get(btn); BUSY_SR.delete(btn);
    if (srb && srt && srb.textContent === srt) srb.textContent = "";
    const l = BUSY_ETIKET.get(btn);
    if (l) { btn.replaceChildren(...l); BUSY_ETIKET.delete(btn); }
  }
}
// Tur 30 B4: bekleyen duyuru zamanlayıcısı tutulur; busy(false) iptal eder (hata iletisinden sonra "Atanıyor…" okunmaz)
let SR_ZAMAN = 0;
function srDuyur(t) { const el = document.getElementById("sr-durum"); if (!el) return; clearTimeout(SR_ZAMAN); el.textContent = ""; SR_ZAMAN = setTimeout(() => { SR_ZAMAN = 0; el.textContent = t; }, 30); }
{
  const mesgul = e => { const b = e.target.closest && e.target.closest('[aria-busy="true"]:is(button,a,.btn)'); return b || null; };
  document.addEventListener("click", e => { if (mesgul(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && mesgul(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  document.addEventListener("submit", e => { if (e.target.querySelector && e.target.querySelector('[type=submit][aria-busy="true"], button:not([type])[aria-busy="true"]')) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
}
// ---------- Tek hata eşleyicisi ----------
// Her hata buradan geçer: kod/durum → { t: ne oldu + ne yapmalı (Türkçe), kod: kısa kod ("503"), tekrar: tekrar denemek anlamlı mı }.
// Ham ileti (İngilizce, teknik) ekrana hiç çıkmaz; yalnız console.warn'a yazılır. trErr/ekErr/payErr bunun ince sarmalayıcısıdır.
const HAM = /[{}<>]|https?:\/\/|\b(PGRST\w*|SQLSTATE|\w*Error|undefined|null|NaN|JSON|fetch|stack|exception|permission denied|violates|constraint|relation|duplicate key|unexpected|is not a function|cannot read|status \d{3})\b/i;
// Ham hata iletisi tek yerden okunur: yalnız düzenli ifadeyle sınıflandırmak için; ekrana hataMetni'nin Türkçe metni gider
function hataIzi(e, ...alan) { if (!e || typeof e !== "object") return String(e || ""); for (const a of alan) if (e[a]) return String(e[a]); return ""; } // lint-izin: ham ileti yalnız sınıflandırılır, ekrana basılmaz
const hataIleti = e => hataIzi(e, "message"), hataKodIleti = e => `${(e && e.code) || ""} ${hataIleti(e)}`;
// Tur 30 B3: hız sınırı (429 / 54000 / "rate limit") için tek metin; sözlükteki mevcut ileti
const HIZ_SINIRI = "Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar deneyin.";
const TR_HARITA = [
  [/hesap_kapali|user is banned|user_banned/i, "Hesabınız kapatıldı. Bilgi için bizimle iletişime geçin."],
  [/ip_engelli/i, "Bu ağdan erişim engellendi."],
  [/invalid login credentials/i, "E-posta ya da şifre hatalı."],
  [/email not confirmed/i, "E-posta adresiniz henüz doğrulanmadı. Gelen kutunuzdaki bağlantıya tıklayın."],
  [/already registered|already been registered|already exists/i, "Bu e-posta ile zaten bir hesap var. Giriş yapın ya da şifrenizi sıfırlayın."],
  [/signups? not allowed|signup.*disabled/i, "Yeni kayıtlar şu an kapalı. Lütfen bizimle iletişime geçin."],
  [/weak.?password|pwned|known to be weak|easy to guess/i, "Bu şifre çok zayıf. Harf, rakam ve sembol içeren daha güçlü bir şifre seçin."],
  [/password should|password.*(short|at least|characters)/i, "Şifre en az 8 karakter olmalı."],
  [/same.?password|different from the old/i, "Yeni şifre eskisinden farklı olmalı."],
  [/rate limit|too many|for security purposes|over_email_send|çok fazla deneme/i, HIZ_SINIRI], // Tur 34 A12: sunucunun TR 429 iletisi de tek metne
  [/invalid.*email|unable to validate email|email address.*invalid/i, "Geçerli bir e-posta adresi girin."],
  // Tur 30 B1: "JWT expired" önce oturum eşleşmesine düşer (daha özel kalıp önce); bağlantı/OTP süresi aşağıda
  [/jwt|not authenticated|oturum yok|auth session missing/i, "Oturumunuzun süresi doldu. Devam etmek için yeniden giriş yapın."],
  [/expired|invalid.*(link|token|flow)|otp/i, "Bağlantının süresi dolmuş ya da geçersiz. Lütfen yeniden isteyin."],
  [/failed to fetch|networkerror|load failed|network request failed/i, "Bağlantı kurulamadı. İnternet bağlantınızı kontrol edip tekrar deneyin."],
  [/geçersiz anahtar/i, "Anahtar 10–300 karakter olmalı."],
  [/kullanıcı bulunamadı/i, "Bu e-posta ile kayıtlı kullanıcı yok. Önce kişinin kayıt olması gerekir."],
  [/yetki yok/i, "Bu işlem için yetkiniz yok. Erişim gerekiyorsa hesap yöneticinize yazın."],
  [/pro_gerekli/i, "Kendi logonuzu eklemek Profesyonel ve üstü planlarda var."],
  [/gecersiz_logo/i, "Logo okunamadı ya da çok büyük. Daha küçük bir PNG/JPG deneyin."],
  [/gecersiz_oran/i, "Logo çok ince ya da çok uzun. Daha dengeli oranlı bir logo deneyin."],
];
const httpKod = c => !c ? "" : /^(PGRST30\d|28\w{3})$/.test(c) ? "401" : c === "42501" ? "403"
  : /^(P0002|PGRST202|42883|42P01)$/.test(c) ? "404" : c === "23505" ? "409" : c === "54000" ? "429"
  : /^(2[23]\w{3}|P0001|PGRST1\d\d)$/.test(c) ? "400" : /^(08|53|57)\w{3}$/.test(c) ? "503" : /^(PGRST\d+|[0-9A-Z]{5})$/.test(c) ? "500" : "";
const BAGLANTI_YOK = "Bağlantı kurulamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.";
// Tur 36 A10: sunucuMetni=false → sunucunun Türkçe iletisi de gösterilmez, yalnız koda göre kalıp (liste yükleme kartları: ham ileti asla)
function hataMetni(e, yedek, sunucuMetni = true) {
  const m = hataIzi(e, "message", "error_description", "msg", "error");
  const c = String((e && e.code) || ""), st = Number(e && e.status) || 0, ad = String((e && e.name) || "");
  if (e) console.warn("[salescorner] hata", c || st || ad || "-", m);
  // T28 P4: "Kod:" satırı her zaman HTTP durumu (ör. 422, 500); veritabanı kodu (23514, XX000) gösterilmez.
  // Durum gelmediyse (doğrudan sb.rpc yolu) PostgREST'in kod → HTTP eşlemesiyle yazılır
  const kod = st >= 400 ? String(st) : httpKod(c);
  const r = (t, tekrar = true) => ({ t, kod, tekrar });
  // Tur 27: ağ hatasında HTTP durumu yok; destek için "Kod: 500" ile aynı kalıpta "Kod: AĞ" satırı
  const ag = () => ({ t: BAGLANTI_YOK, kod: kod || "AĞ", tekrar: true });
  for (const [rx, t] of TR_HARITA) if (rx.test(m)) return t === BAGLANTI_YOK ? ag() : r(t, !/^(Hesabınız|Bu ağdan|E-posta ya da|Bu işlem için|Oturumunuzun)/.test(t));
  if (navigator.onLine === false || (ad === "TypeError" && !st)) return ag();
  if (ad === "AbortError" || /timed? ?out/i.test(m)) return r("İstek zaman aşımına uğradı. Bağlantınızı kontrol edip tekrar deneyin.");
  if (st === 401 || c === "28000" || c === "PGRST301") return r("Oturumunuzun süresi doldu. Devam etmek için yeniden giriş yapın.", false);
  // Sunucunun Türkçe iş kuralı iletisi (ham değilse) en özel açıklamadır
  if (sunucuMetni && m && !HAM.test(m) && /[çğıöşüÇĞİÖŞÜ]/.test(m)) return r(m);
  if (st === 403 || c === "42501") return r("Bu işlem için yetkiniz yok. Erişim gerekiyorsa hesap yöneticinize yazın.", false);
  if (st === 404 || c === "P0002") return r("Kayıt bulunamadı. Silinmiş ya da taşınmış olabilir; liste yenilendi.", false);
  if (st === 409 || c === "23505") return r("Bu kayıt başka bir yerde değişti. Sayfayı yenileyip tekrar deneyin.");
  // 422/doğrulama: tekrar denemekle düzelmez; "Biraz sonra tekrar deneyin" diyen yedek metin burada kullanılmaz (T14 P1)
  if (st === 400 || st === 422 || c === "22023" || c === "23514") return r(yedek && !/sonra tekrar|bağlantı/i.test(yedek) ? yedek : yedek ? "Sunucu bu isteği geçersiz buldu. Sayfayı yenileyip bilgileri kontrol edin; sürerse destekle iletişime geçin." : "Bazı alanlar eksik ya da hatalı. İşaretli alanları düzeltip tekrar deneyin.", false);
  if (st === 429 || c === "54000") return r(HIZ_SINIRI);
  if (c === "PGRST202") return r("Bu özellik şu an hazırlanıyor. Biraz sonra tekrar deneyin.");
  if (st >= 500) return r("Sunucu şu an yanıt vermiyor. Biraz sonra tekrar deneyin; sürerse destekle iletişime geçin.");
  return r(yedek || "Bir şeyler ters gitti. Tekrar deneyin; sürerse destekle iletişime geçin.");
}
const trErr = (e, yedek) => hataMetni(e, yedek).t;
// Takip kaynaklarının (site, LinkedIn) hata metinleri: teknik ayrıntı, kod ya da İngilizce ileti kullanıcıya gösterilmez
function trKaynak(e, yedek = "Siteye ulaşılamadı.") {
  const m = hataIzi(e, "message", "error").trim();
  const map = [
    [/^LinkedIn araması başarısız/i, "LinkedIn gönderileri bu taramada alınamadı."],
    [/arama anahtarı tanımlı değil/i, "LinkedIn araması şu an kullanılamıyor."],
    [/^geçersiz adres/i, "Adres geçersiz. Site adresini kontrol edin."],
    [/^istek sınırı/i, "Site bu taramada tamamlanamadı."],
    [/^RSS \/ site haritası \/ blog sayfası bulunamadı/i, "Sitede RSS, site haritası ya da blog sayfası bulunamadı."],
  ];
  for (const [rx, t] of map) if (rx.test(m)) return t;
  if (m && !HAM.test(m) && !/\d{3}/.test(m) && /[çğıöşüÇĞİÖŞÜ]/.test(m)) return m;
  return yedek;
}

// "SEO Analizi" → "SEO analizi": kısaltmalar büyük harf kalır
const kucuk = s => s.split(" ").map(w => w.length > 1 && w === w.toLocaleUpperCase("tr-TR") ? w : w.toLocaleLowerCase("tr-TR")).join(" ");

// ---------- Sunucu çağrıları ----------
async function rpc(fn, args) {
  const { data, error, status } = await sb.rpc(fn, args || {});
  if (error) {
    error.status = status;
    if (/PGRST202|could not find the function|does not exist/i.test(hataKodIleti(error))) S.setupErr = true;
    throw error;
  }
  return data;
}
// Firma profili (Hesabım > Firma profili): briefing/sekans "biz kimiz" bilgisini buradan alır
let FIRMA = { v: undefined, yuk: false, err: "" };
const FIRMA_ALAN = [["firma_adi", "Firma adı"], ["web", "Web sitesi"], ["urunler", "Ürün / hizmetler"], ["hedef", "Hedef müşteri"], ["deger", "Değer önerisi"]];
const firmaEksik = f => FIRMA_ALAN.filter(([k]) => !String(f?.[k] ?? "").trim());
// Sonucu yalnız başladığı FIRMA nesnesine yazar; arada çıkış yapıldıysa (FIRMA yenilendiyse) false döner
async function loadFirma() {
  const o = FIRMA;
  o.yuk = true; o.err = "";
  try { const r = await rpc("app_firma_al"); o.v = r && typeof r === "object" && !Array.isArray(r) ? r : null; }
  catch (e) { const hm = hataMetni(e, "Bağlantınızı kontrol edip yeniden deneyin."); /* Tur 30 B21: okuma bağlamı — 422 form doğrulama metni yerine mevcut "Sunucu bu isteği geçersiz buldu…" */ o.err = hm.t; o.kod = hm.kod || ""; o.tekrar = hm.tekrar; o.v = null; }
  o.yuk = false;
  return o === FIRMA;
}
// Kullanıcı bir alana yazdıysa geç gelen profil yüzünden sayfayı yeniden çizip yazdığını silmeyelim
let yaziSay = 0;
$app.addEventListener("input", () => { yaziSay++; });
// Sayfa ilk açıldığında profil yoksa bir kez çeker, gelince o sayfadaysak yeniden çizer (hata olursa "Tekrar dene" ile yeniden ister)
function firmaIste(sayfa) {
  if (FIRMA.v !== undefined || FIRMA.yuk) return;
  const y = yaziSay;
  loadFirma().then(ok => {
    if (!ok || route !== sayfa) return;
    const el = document.getElementById("firma");
    // Hesabım'da profil yalnız #firma bölümünü etkiler: sekme/radyo grupları ve odak yerinde kalsın diye sayfanın tamamını yeniden çizme
    if (sayfa === "hesap" && el && S.ben) { htmlYaz(el, firmaBolum(S.ben), "dis"); bindFirma(); if (FIRMA.err) hataOdak(el, ".hk-t", { ikincil: true }); return; } /* Tur 32 kapı: firma hatası → başlığına (yalnız odak kaybolmuşsa) */
    if (yaziSay === y) render();
  });
}
async function loadBen() {
  try { S.ben = await rpc("app_ben"); S.benErr = ""; S.setupErr = false; admIz(S.ben?.admin ? S.session?.user?.id : null); }
  catch (e) {
    S.ben = null; S.benErr = trErr(e);
    // sunucu oturumu reddetti (iptal/silinmiş oturum): hata ekranında bırakma, yerel oturumu kapat → giriş
    const engel = /hesap_kapali|ip_engelli/.test(hataIleti(e));
    if (engel || e?.status === 401 || /PGRST30[123]|jwt/i.test(hataKodIleti(e))) {
      S.session = null; S.authErr = engel ? trErr(e) : "Oturumunuzun süresi doldu. Lütfen yeniden giriş yapın.";
      try { await sb.auth.signOut({ scope: "local" }); } catch {}
    }
  }
}
async function loadPlanlar() {
  if (S.planlar) return S.planlar;
  try { const p = await rpc("app_planlar"); S.planlar = Array.isArray(p) && p.length ? p : PLAN_FALLBACK; }
  catch { S.planlar = PLAN_FALLBACK; }
  return S.planlar;
}
async function readJSON(r) {
  const t = await r.text();
  try { const j = JSON.parse(t.trim()); return j && typeof j === "object" ? j : null; } catch { return null; }
}
// Worker /api/app/* — kullanıcının kendi oturum anahtarıyla
async function api(path, body) {
  const { data } = await sb.auth.getSession();
  const tok = data.session?.access_token;
  if (!tok) { go("giris"); return { success: false, message: "Oturumunuzun süresi doldu. Lütfen yeniden giriş yapın." }; }
  let r, j;
  try {
    r = await fetch(path, {
      method: body ? "POST" : "GET",
      headers: { "content-type": "application/json", authorization: "Bearer " + tok, apikey: SB_ANON },
      body: body ? JSON.stringify(body) : undefined,
    });
    j = await readJSON(r);
  } catch { return { success: false, message: "Bağlantı kurulamadı. İnternetinizi kontrol edip tekrar deneyin." }; }
  if (!j) return { success: false, status: r.status, message: r.status >= 500 ? "Sunucu şu an yanıt veremedi, lütfen tekrar deneyin." : "Sunucudan beklenmeyen bir yanıt geldi. Tekrar deneyin." };
  // Sunucu iletisi tek eşleyiciden geçer: Türkçe iş kuralı iletisi aynen kalır, teknik/İngilizce ileti Türkçe açıklamaya döner
  if (j.success !== true) { j.success = false; j.status = r.status; j.message = hataMetni({ message: j.message || j.error || "", status: r.status >= 400 ? r.status : 0 }, "İşlem tamamlanamadı. Tekrar deneyin.").t; if (j.error) j.error = j.message; }
  if (r.status === 401) j.message = "Oturumunuzun süresi doldu. Lütfen yeniden giriş yapın.";
  return j;
}
function applyKota(k, q) {
  if (!S.ben || !q) return;
  S.ben.kullanim = S.ben.kullanim || {};
  S.ben.kullanim[k] = q.limit > 0 ? q.limit - q.kalan : (S.ben.kullanim[k] || 0) + 1;
}
function durum(k) {
  const b = S.ben;
  if (!b) return { ok: false, neden: "yok", lim: 0, kul: 0 };
  const lim = Number((b.kota || {})[k] ?? 0), kul = Number(k === "takip" ? b.takip_adet || 0 : (b.kullanim || {})[k] || 0);
  if (!b.aktif) return { ok: false, neden: "sure", lim, kul };
  if (!lim) return { ok: false, neden: "plan", lim, kul };
  if (lim > 0 && kul >= lim) return { ok: false, neden: "kota", lim, kul };
  return { ok: true, lim, kul };
}
const NEDEN = {
  sure: () => (S.ben?.plan === "deneme" ? "14 günlük deneme süreniz doldu." : "Plan süreniz doldu."),
  plan: k => `${mad(k) || "Bu araç"} mevcut planınıza dahil değil.`,
  kota: k => (k === "takip" ? "Planınızdaki takip edilen firma sınırına ulaştınız." : `Bu ayki ${mad(k) || ""} kullanım hakkınız doldu.`),
};

// ---------- İşler (arka planda süren analizler) ----------
// Rakip ve sekans işi durum sorgulandıkça ilerler: sorgu, sayfa değişse de bu sekmede sürer; sayfa yenilenirse kaldığı yerden devam eder.
const STATUS = { rakip: "/api/rakip-analizi-status?executionId=", sekans: "/api/sekans-status?executionId=" };
const JOBS = {};
{
  const saved = store.get("jobs", {});
  for (const k of Object.keys(STATUS)) if (saved[k] && saved[k].id) JOBS[k] = saved[k];
}
function saveJobs() {
  const o = {};
  for (const k of Object.keys(STATUS)) if (JOBS[k] && !JOBS[k].sync && !JOBS[k].gecmis) o[k] = JOBS[k];
  store.set("jobs", o);
}
function addHist(e) {
  const h = store.get("hist", []);
  h.unshift({ ...e, at: Date.now() });
  store.set("hist", h.slice(0, 12));
}
// ---------- Geçmiş (son 3 gün, hesaba bağlı) ----------
// Başarılı her çıktı bir kez app_gecmis_kaydet ile saklanır; sunucu son 3 günü listeler.
// Geçmiş içeriği yalnız bellekte tutulur (localStorage'a yazılmaz), çıkışta temizlenir.
const GM_MODS = new Set(["rakip", "sekans", "seo", "briefing", "fireflies", "takip"]);
const GM_MAX = 1.5 * 1024 * 1024;
let GECMIS = {}, GM_OTO = {}, GM_UID = "", GM_TK = null, GM_ACILIYOR = {};
// T15 P1: "Tekrar çalıştır" için bu oturumda araç formuna son gönderilen girdiler. Yalnız bellekte; depoya ve URL'ye yazılmaz.
// Düğme formu bu girdilerle doldurur ve gönder düğmesine odaklanır; çalıştırmayı kullanıcı onaylar (hak kendiliğinden düşmez).
const FORM_SON = {};
document.addEventListener("submit", e => {
  const f = e.target;
  if (f.id !== "f" || !MOD[route] || f.classList.contains("kilitli")) return;
  const v = {};
  f.querySelectorAll("input[id],select[id],textarea[id]").forEach(x => { if (x.type !== "file" && x.type !== "password") v[x.id] = x.type === "checkbox" || x.type === "radio" ? x.checked : x.value; });
  FORM_SON[route] = v;
}, true);
function gecmisSifirla() {
  GECMIS = {}; GM_OTO = {}; GM_UID = ""; GM_TK = null; GM_ACILIYOR = {};
  for (const k of Object.keys(JOBS)) if (JOBS[k] && JOBS[k].gecmis) delete JOBS[k];
}
// Oturum değiştiyse önceki kullanıcının listesi kullanılmaz
function gmUid() { const u = S.session?.user?.id || ""; if (u !== GM_UID) { gecmisSifirla(); GM_UID = u; } return u; }
// Geçmiş uçları henüz yoksa genel "kurulum" ekranı tetiklenmesin
async function gmRpc(fn, args) { const s = S.setupErr; try { return await rpc(fn, args); } finally { S.setupErr = s; } }
const gmBaslik = s => Array.from(String(s ?? "").replace(/\s+/g, " ").trim()).slice(0, 200).join("") || "Çalışma";
async function gecmisKaydet(k, j, veri) {
  if (!GM_MODS.has(k) || !j || j.kaydedildi || j.gecmis || veri == null || !S.session) return;
  j.kaydedildi = true;
  try {
    const boyut = new TextEncoder().encode(JSON.stringify(veri)).length;
    if (boyut > GM_MAX) { console.warn("Geçmiş kaydı atlandı (içerik 1,5 MB üstü)", k, boyut); return; }
    const uid = gmUid();
    await gmRpc("app_gecmis_kaydet", { p_modul: k, p_baslik: gmBaslik(j.title), p_veri: veri });
    if (GM_UID !== uid) return;
  } catch (err) { console.warn("Geçmiş kaydedilemedi", k, err); return; }
  delete GECMIS[k]; delete GECMIS["*"];
  if (route === k) gecmisYukle(k); else if (route === "panel") panelGecmis();
}
// k: modül ya da "*" (tüm modüller). Aynı anda tek istek; hata olursa bir sonraki çağrı yeniden dener.
function gecmisListe(k) {
  gmUid();
  let c = GECMIS[k];
  if (c && !c.err) return c.p;
  c = GECMIS[k] = { list: null, err: false };
  c.p = gmRpc("app_gecmis_liste", { p_modul: k === "*" ? null : k })
    .then(r => { c.list = (Array.isArray(r) ? r : []).filter(x => x && x.id != null && GM_MODS.has(x.modul) && (k === "*" || x.modul === k)); return c; })
    .catch(err => { console.warn("Geçmiş alınamadı", err); const h = hataMetni(err, "Bağlantınızı kontrol edip yeniden deneyin.", false); c.err = true; c.t = h.t; c.kod = h.kod; c.tekrar = h.tekrar; return c; });
  return c.p;
}
// Tur 37 A13: liste satırının adı; SEO satırında " — SEO raporu" eki düşer (modül adı satırın alt bilgisinde / araç sayfasında zaten var), ad kısaltıldıysa tam ad title'da
const rwT = (m, b, yedek) => { const a = (m === "seo" ? kAd(m, b).replace(/ — SEO raporu$/, "") : kAd(m, b)) || yedek || "", t = kAd(m, b, 1) || a; return `<span class="rw-t"${t !== a ? ` title="${esc(t)}"` : ""}>${esc(a)}</span>`; };
// Panel "Son çalışmalar" kartının içi: hesaptaki son 3 gün; alınamazsa bu cihazdaki kısa liste gösterilir
const pgSatir = (k, baslik, at) => `<span class="rw-i" aria-hidden="true">${ic(MOD[k]?.ik || "file", 16)}</span><span class="rw-b">${rwT(k, baslik, "Çalışma")}<span class="rw-m pg-m">${MOD[k] ? `${esc(mad(k))} · ` : ""}${esc(fmtDT(at))}</span></span>`;
// Liste ana sütunda, araç kartlarının altında; en çok 3 satır (1440×900'de sayfa kaydırmasın)
const pgSinir = () => 3;
function panelGecmisHtml(c) {
  if (!c || (!c.list && !c.err)) return sk(pgSinir(), { sr: "Son çalışmalar yükleniyor…" });
  if (c.err) {
    const hist = store.get("hist", []), tekrar = `<button type="button" class="linkbtn" data-gecmis-yenile="*">Tekrar dene</button>`;
    return hist.length ? `<div class="rows">${hist.slice(0, pgSinir()).map(h => {
      const u = safeUrl(h.url);
      return u ? `<a class="rw" href="${esc(u)}" target="_blank" rel="noopener">${pgSatir(h.k, h.title, h.at)}<span class="rw-a" aria-hidden="true">${ic("ext", 16)}</span></a>` : `<div class="rw">${pgSatir(h.k, h.title, h.at)}</div>`;
    }).join("")}</div><p class="hint pc-n"><span>Hesap geçmişi şu an yüklenemedi; bu cihazdaki son çalışmalar gösteriliyor. ${tekrar}</span></p>`
      : hataKutu({ baslik: "Son çalışmalar yüklenemedi", metin: c.t || "Bağlantınızı kontrol edip yeniden deneyin.", kod: c.kod, tekrar: c.tekrar, yenile: `data-gecmis-yenile="*"`, cls: "pc-hk" });
  }
  return c.list.length ? `<div class="rows">${c.list.slice(0, pgSinir()).map(x => `<button type="button" class="rw" data-gecmis-ac="${esc(x.id)}" data-gecmis-mod="${esc(x.modul)}">${pgSatir(x.modul, x.baslik, x.olusturma)}</button>`).join("")}</div><p class="hint pc-n">Son 3 günün çalışmaları listelenir.</p>`
    : pgBos();
}
// T16 P3 · Genel bakışta boş Son çalışmalar = metin + 1 eylem: planın açık olduğu ilk araç; süre dolduysa plan bağlantısı
function pgBos() {
  const ilk = S.ben?.aktif ? MODS.find(m => m.k !== "takip" && durum(m.k).ok) : null;
  const ey = ilk ? `<a class="linkbtn" href="#/${ilk.k}">${esc(mad(ilk.k))} başlat</a>` : planCta("linkbtn");
  return `<div class="pc-bos"><p class="hint">${ilk ? "Henüz çalışma yok; bir aracı çalıştırdığınızda sonuç burada görünür." : "Henüz çalışma yok."}</p>${ey}</div>`;
}
async function panelGecmis() {
  const box = document.getElementById("son-gecmis");
  if (!box) return;
  const c = await gecmisListe("*");
  if (route !== "panel" || GECMIS["*"] !== c || document.getElementById("son-gecmis") !== box) return;
  htmlYaz(box, panelGecmisHtml(c)); box.removeAttribute("aria-busy");
  if (c.err) hataOdak(box, ".hk-t", { ikincil: true }); // Tur 32 A2
}
const polling = {};
async function poll(k) {
  const j = JOBS[k];
  if (!j || polling[k] === j) return;
  polling[k] = j;
  let fails = 0;
  await wait(Math.max(0, 5000 - (Date.now() - j.t0)));
  while (JOBS[k] === j && j.state === "run") {
    if (Date.now() - j.t0 > 12 * 60e3) { j.state = "err"; j.err = "İşlem beklenenden uzun sürdü. Lütfen tekrar deneyin."; break; }
    let r = null, http = 0;
    try { const res = await fetch(STATUS[k] + encodeURIComponent(j.id), { headers: { accept: "application/json" } }); http = res.status; r = await readJSON(res); } catch {}
    if (JOBS[k] !== j) break;
    const done = r && (r.status === "completed" || (k === "rakip" ? r.slides_url || r.slides_view_url : r.presentationUrl || r.presentationViewUrl));
    if (done) {
      j.state = "done"; j.res = r;
      const url = safeUrl(k === "rakip" ? r.slides_view_url || r.slides_url : r.presentationViewUrl || r.presentationUrl || r.publicUrl);
      if (url) addHist({ k, title: j.title, url });
      gecmisKaydet(k, j, r);
    } else if (!r || http >= 500) {
      if (++fails > 4) { j.state = "err"; j.err = (r && (r.message || r.error)) || "Durum bilgisi alınamadı. Lütfen tekrar deneyin."; }
    } else if (r.success === false || r.status === "error" || r.status === "failed") {
      j.state = "err"; j.err = r.error || r.message || "İşlem tamamlanamadı.";
    } else {
      fails = 0;
      if (typeof r.progress === "number") j.prog = Math.max(j.prog || 0, Math.min(99, r.progress));
      if (r.current_step) j.step = String(r.current_step).slice(0, 160);
    }
    saveJobs();
    if (route === k) renderJob(k);
    if (j.state === "run") await wait(8000);
  }
  if (polling[k] === j) polling[k] = null;
  saveJobs();
  if (j.state === "err") await iade(k, j);
  if (JOBS[k] === j) {
    if (j.state === "done") toast(`${mad(k)} hazır ✓`);
    if (route === k) render(); else if (S.ben && $app.querySelector(".shell")) render();
  }
}
// Yarım kalan/başarısız iş için kullanım hakkı bir kez iade edilir (sunucu işin gerçekten başarısız olduğunu doğrular).
async function iade(k, j) {
  if (!j || !j.id || j.iade || j.state !== "err") return;
  j.iade = 1; saveJobs();
  const r = await api("/api/app/iade", { modul: k, executionId: j.id }).catch(() => null);
  if (!r || !r.success) return;
  j.iade = 2;
  if (r.kota) applyKota(k, r.kota);
  j.err = (j.err || "İşlem tamamlanamadı.") + " Kullanım hakkınız iade edildi.";
  saveJobs();
  toast("Kullanım hakkınız iade edildi");
  if (route === k || (S.ben && $app.querySelector(".shell"))) render();
}

// ---------- Yönlendirme ----------
let route = "";
const AUTH_ROUTES = new Set(["giris", "kayit", "sifre", "yeni-sifre"]);
function go(n) { if (location.hash !== "#/" + n) location.hash = "#/" + n; else render(); }
// Ekip daveti: e-postadaki /app/#/davet/<jeton> bağlantısı. Jeton adres çubuğunda kalmasın diye hemen
// yerel depoya alınır, adres #/davet olur. Oturum yoksa kayıt/giriş sonrası kabul ekranına dönülür.
const DAVET_RX = /^#\/davet\/([0-9a-f]{48})\/?$/;
function davetYakala() {
  const m = location.hash.match(DAVET_RX);
  if (!m) return;
  store.set("davet", { j: m[1], t: Date.now() });
  history.replaceState(null, "", location.pathname + location.search + "#/davet");
}
function davetBekleyen() {
  const d = store.get("davet", null);
  if (!d || typeof d !== "object" || !/^[0-9a-f]{48}$/.test(String(d.j || "")) || !(Date.now() - Number(d.t) < 14 * 864e5)) return "";
  return d.j;
}
const sonraki = () => (davetBekleyen() ? "davet" : "panel");
function render() {
  davetYakala();
  let n = (location.hash.match(/^#\/([\w-]+)/) || [])[1] || "";
  if (S.recovery && S.session) n = "yeni-sifre";
  else if (!S.session) { if (n === "davet") n = davetBekleyen() ? "kayit" : "giris"; else if (!AUTH_ROUTES.has(n) || n === "yeni-sifre") n = n === "kayit" || n === "sifre" ? n : "giris"; }
  else if (AUTH_ROUTES.has(n) || !PAGES[n]) n = "panel";
  if (location.hash !== "#/" + n) history.replaceState(null, "", location.pathname + location.search + "#/" + n);
  const changed = route !== n;
  if (changed) geriAlBitir(); // ★#5: rota değişince bekleyen geri alınabilir işlem gönderilir, bildirim kapanır
  route = n;
  { const ta = barAd(n); document.title = (ta ? ta + " · " : "") + "Sales Corner"; } // ilk yükleme/hata sayfası dahil her çizimde: menü = h1 = konum = sekme adı
  if (!AUTH_ROUTES.has(n) && !S.ben) return errorPage();
  // T14 P1: yetkisiz rota sessizce Genel bakış'a atılmaz; tasarlanmış "yetki yok" ekranı (URL aynı kalır, geri tuşu çalışır)
  if (n === "admin" && !S.ben.admin) izinYok(n);
  else PAGES[n]();
  // Tur 32 A2: plan kilitli araç formu — kilit nedeni satırına (süre dolduysa nedeni durum şeridi söyler); yalnız rota değişince
  if (changed && $app.querySelector("#f.kilitli")) hataOdak("#f.kilitli>.form-alt.kapali:not([hidden])", ".fa-neden") || hataOdak("main .notice", "p");
  sayacBoya($app);
  sekmeKlavye($app);
  // İlk tam çizim ölçüsü (harness console.json → sure.panelHazir); yalnız bir kez işaretlenir
  if (!performance.getEntriesByName("panel-hazir").length) performance.mark("panel-hazir");
  // Tur 29: palet/ekip/paylas açılışta inmez. Palet Ara/⌘K ile (düğmede anında meşgul işareti), paylas araç rotasıyla,
  // ekip klasör/davet/Hesabım rotasıyla ya da ilk ekip/klasör düğmesinde (modEylem) yüklenir; üzerine gelince modIsit önceden indirir.
  if (changed) { window.scrollTo(0, 0); const gw = $app.querySelector(".main>.wrap"); if (gw) gw.classList.add("gir"); }
}
// Yetki yok: ikon + başlık + ne olduğu + dönüş eylemi. Rol bilgisi sunucudan (S.ben.admin); burada yalnız gösterim, yetki sunucuda denetlenir.
function izinYok(n) {
  shell(`<section class="card izin-yok" aria-labelledby="iy-t"><div class="big" aria-hidden="true">${ic("lock", 20)}</div>
    <h2 id="iy-t">Bu sayfayı görme yetkiniz yok</h2>
    <p>${esc(mad(n) || "Bu sayfa")} yalnız Sales Corner yöneticilerine açık. Hesabınızın verileri ve araçlarınız etkilenmedi; Genel bakış'tan devam edebilirsiniz.</p>
    <div class="iy-a"><a class="btn ${S.ben?.aktif || S.ben?.ekip_uye ? "btn-p" : "btn-g"}" href="#/panel">Genel bakış'a dön</a></div></section>`);
  srDuyur("Bu sayfayı görme yetkiniz yok.");
  hataOdak(".izin-yok", "#iy-t", { ilk: false }); // Tur 32 A2: rota başlığından yetki yok başlığına; Tur 35 A2: doğrudan açılışta odak yerinde (ilk Tab "İçeriğe geç")
}
const TITLES = { giris: "Giriş", kayit: "Kayıt ol", sifre: "Şifre sıfırlama", "yeni-sifre": "Yeni şifre", panel: "Genel bakış", ...Object.fromEntries(MODS.map(m => [m.k, mad(m.k)])), fiyatlar: mad("fiyatlar"), hesap: mad("hesap"), admin: mad("admin"), ozel: mad("ozel"), davet: mad("davet"), klasor: mad("klasor") };
// Üst bardaki sayfa adı (tek h1). Klasör adı ekibe göre değişir.
const barAd = r => (MOD[r] ? mad(r) : TITLES[r] || "");
// Rota → içerik genişliği (.wrap sınıfı)
const EN = { panel: "wide", klasor: "wide", rakip: "wide", sekans: "wide", seo: "wide", briefing: "wide", fireflies: "wide", admin: "wide", hesap: "split" };

// ---------- Giriş ekranları ----------
// Koyu temada açık renkli logo. <source media> elle temaya göre (boot.js ckTema.logoMedia): Koyu "screen", Açık "not all",
// Sistem "screen and (prefers-color-scheme: dark)"; baskı her temada açık logo. Tema değişince boot.js [data-logo-koyu] kaynaklarını yerinde günceller.
// .brand>picture{display:contents} yerleşimi değiştirmez; .brand>picture>source{display:none}.
const logo = () => `<picture><source data-logo-koyu srcset="/img/sales-corner-logo-dark.png?v=1" media="${esc(window.__scTema?.logoMedia?.() || "screen and (prefers-color-scheme: dark)")}"><img class="lg" src="/img/sales-corner-logo.png?v=1" width="495" height="178" alt="Sales Corner"></picture>`;
// ---------- Elle tema: Açık / Koyu / Sistem ----------
// Seçim boot.js'te (localStorage sc_tema, ilk boyamadan önce). Burada yalnız düğme grubu: role=radiogroup, oklarla gezinme,
// yeniden çizim yok; seçim anında uygulanır, document "ck-tema" olayıyla (kit 1.3; boot.js yayar) tüm gruplar eşitlenir.
const TEMALAR = [["acik", "Açık", "sun"], ["koyu", "Koyu", "moon"], ["sistem", "Sistem", "monitor"]];
const temaAl = () => window.__scTema?.al?.() || "sistem";
// Kit adı: seçimi yazan çağrı ckTema.kaydet (boot.js window.ckTema = window.__scTema; davranış aynı)
const ckTema = { kaydet: t => (window.ckTema || window.__scTema)?.kaydet?.(t) };
// Kit sürümü tek kaynak: index.html <meta name="ck-surum">. window.ck.surum oradan okunur (elle ikinci kopya yazılmaz).
// index.html ?v değerleri dosya önbellek sürümüdür (her dosya kendi sayacı), kit sürümü değildir.
window.ck = Object.assign(window.ck || {}, { surum: document.querySelector('meta[name="ck-surum"]')?.content || "" });
function temaSeg(etiket) {
  if (!window.__scTema) return "";
  const t = temaAl(), T = Object.fromEntries(TEMALAR.map(([k, ad, i]) => [k, ` aria-checked="${k === t}" tabindex="${k === t ? 0 : -1}"><span aria-hidden="true">${ic(i, 16)}</span><span>${ad}</span>`]));
  // Kit işareti: data-ck-tema kapsayıcı, seçenekler sabit data-deger (acik/koyu/sistem); tıklama yine data-tema ile
  return `<div class="seg ck-seg ck-seg--tam tema-seg" data-ck-tema role="radiogroup" aria-labelledby="${etiket}"><button type="button" role="radio" data-tema="acik" data-deger="acik"${T.acik}</button><button type="button" role="radio" data-tema="koyu" data-deger="koyu"${T.koyu}</button><button type="button" role="radio" data-tema="sistem" data-deger="sistem"${T.sistem}</button></div>`;
}
function temaEsitle() {
  const t = temaAl();
  document.querySelectorAll("[data-tema]").forEach(b => { const s = b.dataset.tema === t; b.setAttribute("aria-checked", String(s)); b.tabIndex = s ? 0 : -1; });
}
document.addEventListener("ck-tema", temaEsitle);
// ---------- Yoğunluk: Rahat / Yoğun (T14 P3, kit STANDART §1.4) ----------
// Seçim boot.js'te (localStorage sc_yogunluk, ilk boyamadan önce html[data-yogunluk=sik]); ölçüler tokens.css --yg-* (tek kaynak).
// Tema seçiciyle aynı kalıp: role=radiogroup + roving tabindex, oklar genel radiogroup tuşlarıyla; yeniden çizim yok, seçim anında uygulanır;
// window "sc-yogunluk" olayı (boot.js; başka sekme dahil) tüm grupları eşitler. Düğme özniteliği data-yg: html[data-yogunluk] closest() ile eşleşmesin.
const YOGUNLUK = [["rahat", "Rahat", "ygRahat"], ["sik", "Yoğun", "ygSik"]];
// Tur 31 A2 (INP): html[data-yogunluk] değişimi tüm belgenin stilini yeniden hesaplatır (4× CPU'da 160–215 ms).
// Önce seçim (aria-checked) boyanır, kök öznitelik bir sonraki karede + yield sonrası uygulanır; bekleyen seçim ygSik()'te görünür.
let YG_BEK = null;
const ygSik = () => (YG_BEK !== null ? YG_BEK : !!window.__scYogunluk?.sikMi?.());
const ygUygula = () => { if (YG_BEK === null) return; const s = YG_BEK; YG_BEK = null; window.__scYogunluk?.kaydet?.(s); yogunlukEsitle(); };
const ygKaydet = sik => { YG_BEK = !!sik; yogunlukEsitle(); requestAnimationFrame(() => setTimeout(ygUygula)); setTimeout(ygUygula, 120); };
function yogunlukSeg(etiket) {
  if (!window.__scYogunluk) return "";
  const v = ygSik() ? "sik" : "rahat";
  return `<div class="seg ck-seg ck-seg--tam tema-seg yg-seg" role="radiogroup" aria-labelledby="${etiket}">${YOGUNLUK.map(([k, ad, i]) => `<button type="button" role="radio" data-yg="${k}" aria-checked="${k === v}" tabindex="${k === v ? 0 : -1}"${k === v ? "" : ' data-ck-perf="filtre"'}><span aria-hidden="true">${ic(i, 16)}</span><span>${ad}</span></button>`).join("")}</div>`;
}
function yogunlukEsitle() {
  const v = ygSik() ? "sik" : "rahat";
  document.querySelectorAll("button[data-yg]").forEach(b => { const s = b.dataset.yg === v; b.setAttribute("aria-checked", String(s)); b.tabIndex = s ? 0 : -1; if (s) b.removeAttribute("data-ck-perf"); else b.setAttribute("data-ck-perf", "filtre"); }); // data-ck-perf: kit INP "filtre/seçim" hedefi = seçili olmayan seçenek
}
window.addEventListener("sc-yogunluk", yogunlukEsitle);
// Hesap menüsündeki Tema bölümü (kabuk ve hata kabuğu aynı parçayı kullanır). Tur 37 A5: yoğunluk seçimi tek yerde, Hesabım › Görünüm.
const menuGorunum = () => (window.__scTema ? `<div class="menu-tema"><div class="menu-h" id="ben-tema">Tema</div>${temaSeg("ben-tema")}</div><div class="menu-sep"></div>` : "");
// ---------- Birincil eylem işareti (kit E1/K5) ----------
// Rota başına en çok bir birincil eylem: ana içerikte görünen ilk .btn-p, yoksa sayfanın önerdiği [data-birincil]
// (T15 P1: Planlar'da mevcut planın bir üstü, Klasör'de ilk kaydın "Aç"ı), yoksa görünen ilk form gönder düğmesi.
// İşaret data-ck-birincil + ck-btn--birincil; içerik değiştikçe (kabuk, iş durumu, modül çizimi) bir karede bir kez yeniden hesaplanır.
// Gözlemci yalnız düğüm ekleme/çıkarmayı izler; işaretin kendisi öznitelik değişikliği olduğundan döngü yapmaz.
let birincilKare = 0;
function birincilIsaretle() {
  birincilKare = 0;
  const kok = $app.querySelector("main"), gor = e => e.getClientRects().length > 0;
  $app.querySelectorAll("[data-ck-birincil]").forEach(e => { e.removeAttribute("data-ck-birincil"); e.classList.remove("ck-btn--birincil"); });
  if (!kok) return;
  const b = [...kok.querySelectorAll(".btn-p")].find(gor) || [...kok.querySelectorAll("[data-birincil]")].find(gor) || [...kok.querySelectorAll("form [type=submit]")].find(gor);
  if (b) { b.setAttribute("data-ck-birincil", ""); b.classList.add("ck-btn--birincil"); }
}
// T14 P2: gizli/arka plandaki sekmede rAF çalışmaz, işaret hiç konmazdı — o durumda gözlemci toplu çağrısında doğrudan işaretle
// Tur 29 (INP): işaret hesabı (getClientRects = zorunlu yerleşim) etkileşim karesinin boyamasından önce (rAF) değil, boyamadan sonra boşta yapılır; en geç 150 ms.
const boslukta = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 150 }) : f => setTimeout(f, 0);
new MutationObserver(() => { if (document.hidden) birincilIsaretle(); else if (!birincilKare) birincilKare = boslukta(birincilIsaretle); }).observe($app, { childList: true, subtree: true });
// Yenileme sonrası odak: "Tekrar dene"/"Yenile" (#re, #ayen, data-…-yenile, toast data-hata-tekrar) yeniden çizimi tetikleyince
// odak BODY'ye düşmesin. Tıklanan düğmenin anahtarı (id ya da data-… özniteliği) saklanır; $app değişip odak kaybolunca aynı anahtarlı
// düğmeye, yoksa sayfa başlığına (#bar-t) ya da main'e preventScroll ile döner. Ara çizimde (yükleniyor) başlığa düşüp düğme sonra
// geri gelirse odak, kullanıcı başka yere gitmediyse düğmeye taşınır. Toast düğmesi $app dışında olduğu için body gözlenir. Programla verilen odak fareyle tıklayanda halka göstermez (:focus-visible).
const YENILE_AD = /^data-[a-z-]*yenile$/;
const odakAnahtar = (b, herData) => {
  if (b.id) return "#" + CSS.escape(b.id);
  const a = [...b.attributes].find(x => herData ? x.name.startsWith("data-") : YENILE_AD.test(x.name));
  return a ? `[${a.name}${a.value ? `="${CSS.escape(a.value)}"` : ""}]` : "";
};
let yenileOdak = null;
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("button");
  if (!b) { yenileOdak = null; return; } // boş alana/bağlantıya tık: kullanıcı odağı bıraktı, sonraki çizimde odak çekilmesin
  if (b.hasAttribute("data-hata-tekrar")) { const o = HATA && HATA.odak; yenileOdak = { k: o && o.isConnected ? odakAnahtar(o, true) : "", c: o ? o.className : "", t: Date.now() }; }
  else if (b.matches("#re,#ayen") || [...b.attributes].some(x => YENILE_AD.test(x.name))) yenileOdak = { k: odakAnahtar(b), c: b.className, t: Date.now() };
  else yenileOdak = null;
}, true);
new MutationObserver(() => {
  const p = yenileOdak;
  if (!p) return;
  if (Date.now() - p.t > 15000) { yenileOdak = null; return; }
  const ae = document.activeElement, bos = !ae || ae === document.body;
  const bizde = !bos && (ae === p.odak || (p.yedek && ae.matches("#bar-t,main.main")));
  if (!bos && !bizde) { if (p.odak) yenileOdak = null; return; } // kullanıcı ya da uygulama odağı başka yere taşıdı
  if (bizde && p.tam) return;
  // Önce aynı türden düğme (başlıktaki simge değil kutudaki "Tekrar dene"); ara çizimde yakını/başlık seçildiyse o gelince oraya geçilir
  // Tur 22: aynı anahtarlı ama başka türden düğme (kutudaki "Tekrar dene" btn ↔ başlıktaki iconbtn) aday değil; ilk sınıf tür sayılır
  // (sonradan eklenen ck-btn--birincil gibi sınıflar sona gelir). Kutu kalktıysa (veri geldi) odak başlığa gider.
  const tur = c => String(c || "").split(" ")[0];
  const adaylar = p.k ? [...$app.querySelectorAll(p.k)].filter(x => tur(x.className) === tur(p.c)) : [], tam = adaylar.find(x => !x.disabled && x.className === p.c);
  const hedef = tam || (bizde && !p.yedek ? null : adaylar.find(x => !x.disabled));
  if (hedef) { p.odak = hedef; p.yedek = false; p.tam = !!tam; odakla(hedef, { preventScroll: true }); return; }
  if (!bos || adaylar.length) return; // başlıkta bekliyor ya da düğme hâlâ meşgul
  // Tur 35 A4: yeniden denenen istek yine hata verdiyse ve kutuda aynı düğme yoksa (ör. bu kez 401) odak kutunun eylemine (tek kural)
  const hk = $app.querySelector("main .hk .hk-a [data-logout]")?.closest(".hk") || $app.querySelector("main .hk");
  const ke = hk && odakVer(kutuAdaylar(hk), false);
  if (ke) { p.odak = ke; p.yedek = false; p.tam = true; return; }
  const el = document.getElementById("bar-t") || $app.querySelector("main.main");
  if (el) { p.odak = el; p.yedek = true; odakla(el, { preventScroll: true }); }
}).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled"] });
// ---------- Sol menü daraltma (ikon modu) ----------
// Durum boot.js'te (localStorage sc_menu = dar → html[data-menu=dar], ilk boyamadan önce). Yalnız ≥1280'de etkili;
// 861–1279 ray ve ≤860 çekmecede düğme gizli, öznitelik yok sayılır (CSS). Geçişte yeniden çizim yok: öznitelik + düğme eşitlenir.
const menuDar = () => !!window.__scMenu?.darMi?.();
const DAR_GENIS = "(min-width:1280px)";
// Tur 37 A6: 861–1279 rayında aynı düğme menüyü geçici olarak genişletir (html[data-ray=acik]: içeriğin üstünde katman, ızgara değişmez).
// Düğmede data-ray + aria-expanded yalnız rayda; Esc, dışarı tıklama, menüden gezinme, odak dışarı ve genişlik değişimi kapatır. ≥1280 aynı (data-menu).
const RAY = "(min-width:861px) and (max-width:1279px)";
const rayMi = () => matchMedia(RAY).matches;
const rayAcik = () => document.documentElement.dataset.ray === "acik";
function rayAyarla(ac, odak) {
  if (ac && rayMi()) document.documentElement.dataset.ray = "acik"; else document.documentElement.removeAttribute("data-ray");
  darEsitle(); anaInert();
  if (odak) document.querySelector("button[data-dar]")?.focus({ preventScroll: true });
}
// Tur 38 A1/A16: ray katmanı ya da çekmece açıkken içerik (.main) inert; stil hesabı ilk boyamadan sonraki göreve kalır (T37 PerfJS P1 Esc INP korunur)
function anaInert() { requestAnimationFrame(() => setTimeout(() => { const m = document.querySelector("#shell .main"); if (m) m.inert = rayAcik() || !!document.querySelector("#shell.open"); })); }
const darDurum = () => (rayMi() ? !rayAcik() : menuDar());
const darMetin = dar => (k => [k, k + " · Kısayol: ["])(dar ? "Menüyü genişlet" : rayMi() ? "Menüyü kapat" : "Menüyü daralt"); // Tur 38 A1: açık katmanda "kapat"
const darIc = dar => `<span class="ni" aria-hidden="true">${ic(dar ? "panelAc" : "panelKapa", 20)}</span><span class="lb">${darMetin(dar)[0]}</span><kbd class="dar-k" aria-hidden="true">[</kbd>`;
function darBtn() {
  if (!window.__scMenu) return "";
  const dar = darDurum(), [ad, ipucu] = darMetin(dar);
  // ≥1280 aria-expanded yok: menü her iki durumda da görünür (yalnız genişlik değişir); durum değişen eylem adında ("daralt"/"genişlet").
  // Rayda (Tur 37 A6) geçici katman açılıp kapandığından aria-expanded var. Enter/Space yerel <button> tıklaması.
  return `<button class="side-dar" type="button" data-dar aria-controls="side" aria-keyshortcuts="[" aria-label="${ad}" data-ipucu="${ipucu}"${rayMi() ? ` data-ray aria-expanded="${!dar}"` : ""}>${darIc(dar)}</button>`;
}
function darEsitle() {
  const dar = darDurum(), [ad, ipucu] = darMetin(dar), ray = rayMi();
  document.querySelectorAll("button[data-dar]").forEach(b => {
    b.setAttribute("aria-label", ad); b.setAttribute("data-ipucu", ipucu); htmlYaz(b, darIc(dar));
    b.toggleAttribute("data-ray", ray); if (ray) b.setAttribute("aria-expanded", String(!dar)); else b.removeAttribute("aria-expanded");
  });
}
function menuDarAyarla(dar) {
  if (!window.__scMenu) return;
  window.__scMenu.kaydet(dar);
  darEsitle();
}
// ---------- Komut paleti (⌘K / Ctrl+K, "/") ----------
// Yerel <dialog> + showModal: odak tuzağı, arka plan inert ve Esc tarayıcıdan. Combobox (giriş) + listbox (sonuçlar);
// seçili satır aria-activedescendant ile, odak hep girişte. Kapanınca odak açan öğeye döner. Adlar mad() sözlüğünden.
const PAL_MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || "");
const PAL_KISA = PAL_MAC ? "⌘K" : "Ctrl K";
// ---------- Komut paleti → m/palet.js (ilk açılışta yüklenir) ----------
// İlk açılışta modül yüklenir (Ara düğmesi o sırada meşgul görünür); düğmeye gelince/odaklanınca modIsit önceden indirir. Kurulumdan sonra eşzamanlı açılır.
// Tur 29: palet kabuğu (yerel <dialog>) çekirdekte; Enter/⌘K anında açar, modül gelene kadar listede mevcut iskelet durur. Modül dinleyicileri bu kabuğa bağlar.
function palKabuk() {
  let d = document.getElementById("pal");
  if (d) return d;
  htmlEkle(document.body, "beforeend", `<dialog class="pal" id="pal" aria-modal="true" aria-labelledby="pal-t">
    <h2 class="sr" id="pal-t">Ara ve git</h2>
    <div class="pal-g"><span class="pal-i" aria-hidden="true">${ic("search", 20)}</span><input id="pal-q" type="text" role="combobox" aria-expanded="true" aria-controls="pal-ls" aria-autocomplete="list" aria-label="Sayfa ya da eylem ara" placeholder="Sayfa ya da eylem ara" autocomplete="off" spellcheck="false" enterkeyhint="go"><kbd class="ck-kbd">Esc</kbd></div>
    <ul class="pal-ls" id="pal-ls" role="listbox" aria-label="Sonuçlar"></ul>
    <p class="pal-bos" id="pal-bos" hidden>Sonuç yok</p>
  </dialog>`);
  return document.getElementById("pal");
}
function palAc() {
  if (M.palet) return M.palet.palAc();
  if (!S.ben || !document.getElementById("shell")) return;
  const d = palKabuk();
  if (d.open) return;
  const geri = document.activeElement && document.activeElement !== document.body ? document.activeElement : document.querySelector("[data-pal]");
  cekmece(false);
  document.querySelectorAll("details.menu[open]").forEach(m => { m.open = false; });
  const ls = d.querySelector("#pal-ls"), q = d.querySelector("#pal-q");
  q.value = ""; d.querySelector("#pal-bos").hidden = true;
  ls.setAttribute("aria-busy", "true");
  htmlYaz(ls, `<li role="presentation">${skMetin("", 3)}</li>`);
  d.showModal(); q.focus();
  const bitir = () => { ls.removeAttribute("aria-busy"); if (!M.palet) htmlYaz(ls, ""); };
  modYukle("palet").then(m => { bitir(); if (d.open) m.palAc(geri); }, () => { bitir(); if (d.open) d.close(); toast("Arama şu an açılamadı. Bağlantınızı kontrol edip tekrar deneyin.", "err"); });
}
function palKapat(...a) { if (M.palet) return M.palet.palKapat(...a); const d = document.getElementById("pal"); if (d?.open) d.close(); }
window.addEventListener("sc-menu", darEsitle);
// Giriş sol sütunu: panelin süs amaçlı küçük önizlemesi (yalnız CSS/HTML). Ad ve sayı yok: menü adları mad()'den,
// içerik iskelet çubukları; ekran okuyucudan gizli, tıklanmaz.
// Tur 35 A13: giriş/kayıt/şifre ekranları (authLayout, pageGiris, pageKayit, pageSifre, pageYeniSifre) m/giris.js'te; oturumlu açılışta inmez.
// Oturumsuz açılışta dosya oturum isteğiyle paralel iner ve ilk çizimden önce beklenir (Başlangıç); çıkışta signOut ile birlikte beklenir. Hesabım da pwField/redirectTo kullanır: çekirdekte.
const pwField = (id, label, ac, extra = "", ipucu = "") => `<div class="f"><label for="${id}">${label}</label><div class="pw"><input class="in" id="${id}" type="password" autocomplete="${ac}" required ${extra}${ipucu ? ` aria-describedby="${id}-h"` : ""}><button type="button" data-eye="${id}" aria-label="Şifreyi göster">Göster</button></div>${ipucu ? `<p class="hint" id="${id}-h">${ipucu}</p>` : ""}</div>`;
const redirectTo = () => location.origin + location.pathname;
// Kilitli araç için "X ve üstü planlarda açılır": plan listesindeki ilk kotalı (deneme dışı) plan; uydurma yok
// Tur 37 A10: yanında o planın Planlar sayfasındaki biçimde aylık fiyatı (aynı kaynak: S.planlar, yoksa PLAN_FALLBACK; rakam burada yazılmaz)
const acilisIlk = k => (S.planlar || PLAN_FALLBACK).find(p => p.kod !== "deneme" && Number((p.kota || {})[k]));
function acilisPlan(k) { const ilk = acilisIlk(k); return ilk ? `${ilk.ad} ve üstü planlarda açılır` : ""; }
function acilisFiyat(k) {
  // fiyat yalnız Planlar sayfasının kaynağından; sunucu liste vermezse (PLAN_FALLBACK) kilit sayfasıyla aynı rakam — tek yükleme, tek yeniden çizim
  if (!S.planlar) { acilisFiyat.y ||= loadPlanlar().then(() => { if (route === "panel" && S.session) render(); }); return ""; }
  const p = acilisIlk(k), m = Number(p && p.aylik_tl) || 0;
  return m > 0 ? `₺${fmtN(m)}${Number(p.koltuk) > 1 ? `/ay · ${fmtN(p.koltuk)} kullanıcı` : "/kullanıcı/ay"} · KDV dahil` : "";
}
// ---------- Uygulama kabuğu ----------
const ICON_LOCK = ic("lock", 16);
// ph() çağrısının üst bar için bıraktığı eylem; shell() okur ve sıfırlar
let PH = null;
// Son çizilen kabuk rotası: rota değişince odak sayfa başlığına (#bar-t) taşınır
let sonRota = "";
// Hesap durumu şeridi: içerikten önce, en çok bir tane (süre doldu > deneme bitiyor)
function durumSeridi() {
  const b = S.ben;
  if (route === "fiyatlar" || route === "davet") return "";
  // Süre bitişi bir hata değil hesap durumu: nötr şerit + saat simgesi; tek "Plan seç" buradadır (kilitli formda tekrarlanmaz)
  if (!b.aktif) return `<div class="notice" role="status">${ic("clock", 20)}<p>${esc(NEDEN.sure())} Araçları kullanmaya devam etmek için bir plan seçin; verileriniz ve geçmişiniz korunur.</p>${b.ekip_uye ? "" : `<a class="btn btn-p btn-s" href="#/fiyatlar">${esc(mad("planSec"))}</a>`}</div>`;
  const kalan = daysLeft(b.bitis);
  if (b.plan === "deneme" && kalan <= 3) return `<div class="notice warn" role="status">${ic("clock", 20)}<p>Ücretsiz denemenizin bitmesine ${kalan} gün kaldı.</p>${b.ekip_uye ? "" : `<a class="btn btn-g btn-s" href="#/fiyatlar">${esc(mad("planSec"))}</a>`}</div>`;
  return "";
}
// Çekmeceyi klavye mi (Enter/Boşluk: click.detail 0) yoksa işaretçi mi açtı; odak halkası yalnız klavyede görünür
let CEK_KLAVYE = false;
// Mobil çekmece (≤860 px): açıkken üst bar inert, içerik aria-hidden + odak tuzağı (T37); kapanınca odak menü düğmesine döner
// Tur 36 PJ P1-c: çekmece kapanırken bir kare (100 ms) hover ön indirmesi (modIsit closest zinciri) Esc/kapanış görevine binmez
let ISIT_SUS = 0;
function cekmece(ac, escIle) {
  const sh = document.getElementById("shell");
  if (!sh) return;
  const acikti = sh.classList.contains("open"), btn = sh.querySelector(".bar-l [data-menu]");
  // Tur 35 P1 (Esc INP): kapanışta üst barın inert'i ve odak sınıf değişiminden ÖNCE; focus() geçersiz stil varken tüm kabuğun
  // zorunlu stil hesabını yapıyordu (iz: 245 ms). Şimdi yalnız üst bar yeniden hesaplanır; görünen sonuç aynı (odak menü düğmesinde).
  if (!ac) ISIT_SUS = performance.now() + 100;
  // Tur 37 PerfJS P1: Esc'de odak dönüşü ilk boyamadan sonraki göreve kalır (aşağıda geriOdak); stil temizken focus() zorunlu hesap yapmaz
  // (iz: Esc keydown 54 ms'nin 38'i bu focus'taki zorunlu stil hesabıydı). Diğer kapanışlarda eşzamanlı (T29 B11).
  if (!ac) { for (const el of sh.querySelectorAll(".skip, .top")) el.removeAttribute("inert"); if (acikti && !escIle) btn?.focus({ preventScroll: true }); }
  sh.classList.toggle("open", ac); cekSinif();
  btn?.setAttribute("aria-expanded", String(ac));
  // Klavyeyle açıldıysa odak bulunulan sayfanın menü öğesine; fare/dokunmayla açıldıysa çekmecenin kendisine (görünür halka yok)
  // Tur 34 A5: "İçeriğe geç" de. Tur 37 PerfJS P1/P2: içerik (.main) inert yerine aria-hidden + odak tuzağı (cekTuzak, aşağıda); .main'e inert
  // koymak/kaldırmak alt ağacın tamamında stil hesabıydı (admin 492 öğe, 4× CPU izinde 108 ms uzun görev). Scrim (z 39) içeriği örttüğü için
  // işaretçi zaten ulaşmaz; odak tuzağa, ekran okuyucu aria-hidden'a takılır. Üst bar ve İçeriğe geç ucuz (34 öğe): inert kalır.
  const arka = () => { for (const el of sh.querySelectorAll(".skip, .top")) el.toggleAttribute("inert", ac); const m = sh.querySelector(".main"); if (m) { ac ? m.setAttribute("aria-hidden", "true") : m.removeAttribute("aria-hidden"); m.inert = ac; } };
  // Tur 35 A1: klavyeyle açılınca odak bulunulan sayfanın bağlantısında (yoksa ilk bağlantı); menü kısa ekranda kayıyorsa bağlantı görünür alana gelir
  const icOdak = k => { const el = k ? sh.querySelector('.nav a[aria-current="page"]') || sh.querySelector(".nav a") : sh.querySelector("#side"); el?.focus({ preventScroll: true }); if (k && el) el.scrollIntoView({ block: "nearest" }); };
  if (ac && !acikti) {
    // T17 P1 (INP): açılışta yalnız sınıf + aria aynı karede; inert (içerik alt ağacında stil yeniden hesabı) ve odak
    // ilk boyamadan sonraki göreve kalır. Bu arada kapandıysa ya da kabuk yeniden çizildiyse hiçbir şey yapılmaz.
    const k = CEK_KLAVYE;
    requestAnimationFrame(() => setTimeout(() => {
      if (!sh.isConnected || !sh.classList.contains("open")) return;
      icOdak(k); arka();
    }));
    return;
  }
  if (ac) { arka(); icOdak(CEK_KLAVYE); return; }
  // Odak hâlâ kapanan menüdeyse (ya da hareketi azalt'ta gövdeye düştüyse) menü düğmesine; bu arada başka yere gittiyse dokunulmaz
  const geriOdak = () => { const a = document.activeElement; if (!sh.classList.contains("open") && (!a || a === document.body || sh.querySelector("#side")?.contains(a))) btn?.focus({ preventScroll: true }); };
  if (escIle && acikti) { requestAnimationFrame(() => setTimeout(geriOdak)); setTimeout(geriOdak, 100); }
  // T28 P2 / T29 B11: içeriğin kilidi her kapanışta eşzamanlı kalkar (aria-hidden kaldırmak stil hesabı istemez; ertelemeye gerek yok,
  // kapanıştan hemen sonra içeriğe verilen odak düşmez)
  // Tur 38 A16: inert de kalkar — Esc'de ilk boyamadan sonra (anaInert; odak üst bardaki düğmeye döner), diğer kapanışlarda eşzamanlı
  const m = sh.querySelector(".main"); m?.removeAttribute("aria-hidden"); if (m?.inert) escIle ? anaInert() : (m.inert = false);
}
// Plan adı ve durum satırı (menü, plan kutusu ve Genel bakış selamlaması aynı metni kullanır)
// T15 P1: Genel bakışta da konum izi var (kök, tek öğe: aria-current) — üst bar sol yarısı her rotada aynı kalıp.
const izHtml = () => (route === "panel" ? `<nav class="crumb ck-iz sr" aria-label="Konum"><ol><li><span aria-current="page">${esc(mad("panel"))}</span></li></ol></nav>` : `<nav class="crumb ck-iz" aria-label="Konum"><ol><li><a href="#/panel"><span class="cr-g" aria-hidden="true">‹&nbsp;</span>${esc(mad("panel"))}</a></li><li class="sr"><span aria-current="page">${esc(barAd(route))}</span></li></ol></nav>`);
const planEylem = b => mad(b.plan === "deneme" || !b.aktif ? "planSec" : "planDegis");
function planBilgi(b) {
  const kalan = daysLeft(b.bitis);
  return { planAd: esc(planAdiDurum(b.plan, b.plan_ad, b.aktif)), planDurum: b.ekip_uye ? `${esc(ekipAd(b.ekip_uye))} ekibi` : !b.aktif ? (b.plan === "deneme" ? `Bitiş ${fmtD(b.bitis)}` : "Süre doldu") : b.plan === "deneme" ? `Denemede ${kalan} gün kaldı` : `Geçerlilik: ${fmtD(b.bitis)}` };
}
function shell(content) {
  const b = S.ben, name = b.ad || b.email, h = PH;
  PH = null;
  const { planAd, planDurum } = planBilgi(b);
  // Yeniden çizimde (iş durumu değişince) açık menü ve açık çekmece açık kalsın
  const acik = $app.querySelector(`.shell[data-rota="${route}"] details.menu[open]`)?.dataset.m || "";
  const ac = m => `data-m="${m}"${acik === m ? " open data-r" : ""}`;
  const cekAcik = !!$app.querySelector(`.shell.open[data-rota="${route}"]`);
  const odakNav = cekAcik ? document.activeElement?.closest?.(".nav a")?.getAttribute("href") || "" : "";
  const odakBar = document.activeElement?.id === "bar-t";
  const yakin = d => d.lim > 0 && d.kul / d.lim >= .8;
  // Menü rozeti: öğe başına en çok bir (çalışıyor > kilitli > hak doldu > hak azaldı). T16 P3: süre dolunca da her araç kilit simgesi
  // taşır (Genel bakış kartlarıyla aynı sinyal); nedeni ve "Plan seç"i durum şeridi bir kez anlatır.
  const rozet = k => {
    const d = durum(k);
    if (JOBS[k]?.state === "run") return ["run", "Hazırlanıyor", ""];
    if (d.neden === "sure") return ["kilit", "Plan gerekli", ic("lock", 16)];
    if (d.neden === "plan") return ["kilit", "Planınıza dahil değil", ic("lock", 16)];
    if (d.neden === "kota") return ["uyari dolu", "Hak doldu", "Dolu"];
    if (d.ok && yakin(d)) return ["uyari az", "Hakkın çoğu kullanıldı", "Az"];
    return null;
  };
  const nav = (n, ad, ikon, r = null, ipucu = "") => `<a href="#/${n}"${n === route ? ' aria-current="page"' : ""} aria-label="${esc(r ? `${ad}, ${r[1].toLocaleLowerCase("tr-TR")}` : ad)}"${!r && ipucu ? ` data-ipucu="${esc(ipucu)}"` : ""}><span class="ni" aria-hidden="true">${ic(ikon, 20)}</span><span class="lb ck-yan__metin">${esc(ad)}</span>${r ? `<span class="lock nb ${r[0]}" role="img" aria-label="${r[1]}">${r[2]}</span>` : ""}</a>`;
  const grup = g => `${navGrupH(g)}${MODS.filter(m => m.grup === g).map(m => nav(m.k, mad(m.k), m.ik, rozet(m.k), `${mad(m.k)}: ${m.kisa}`)).join("")}`;
  // Üst bar: kırıntı; sağda arama, sayfa eylemi, çalışan işler, yeni çalışma, kullanıcı menüsü
  // Kırıntı: kök menüdeki adla ("Genel bakış", #/panel); Genel bakışta tek öğe (T15). Menü düz olduğu için (gruplar sayfa değil)
  // tüm sayfalar kökün bir altındadır. Son öğe = h1 = menü adı = sekme başlığı; Tur 34 A7: her genişlikte görsel gizli (li.sr, aria-current kalır), görünen iz "‹ Genel bakış".
  const iz = izHtml();
  const isler = MODS.filter(x => JOBS[x.k]?.state === "run");
  const islerMenu = isler.length ? `<details class="menu" ${ac("is")}><summary class="iconbtn isb" aria-label="Hazırlanan işler: ${isler.length}" data-ipucu="Hazırlanan işler"><span class="spin s"></span><span>${isler.length}</span></summary><div class="menu-p"><div class="menu-h">Hazırlanıyor</div>${isler.map(x => `<a class="mi2" href="#/${x.k}"><span class="ni" aria-hidden="true">${ic(x.ik, 20)}</span><span class="mt"><b>${esc(mad(x.k))}</b>${JOBS[x.k].title ? `<span>${esc(kAd(x.k, JOBS[x.k].title))}</span>` : ""}</span><span class="mq">Aç</span></a>`).join("")}</div></details>` : "";
  // T13 P2: plan bilgisi ekranda tek yerde (kit STANDART #2). Genel bakışta plan kartı, Hesabım ve Planlar'da plan bölümü var; çip yalnız öteki sayfalarda.
  // T15 P1: üst bar sağı her rotada aynı kalıp (Ara · Yeni çalışma · hesap). Deneme/süre çipi kalktı: kalan gün Genel bakış plan kartında,
  // hesap menüsünde ve Hesabım/Planlar'da; son 3 gün ve süre bitişi içerikteki durum şeridinde (dördüncü bar öğesi ve tekrar yok).
  // Tur 36 A8: bar sağ öğesi her rotada AYNI kimlik ("Yeni çalışma" araç seçici); sonuç ekranında silgiye dönüşmez.
  // Bağlama özel "Formu temizle" / "Tekrar çalıştır" sonuç kartının eylem satırında (m/is.js renderJob → resEylem).
  const yeniMenu = `<details class="menu yeni" ${ac("yeni")}><summary class="btn btn-t btn-s" aria-label="Yeni çalışma" data-ipucu="Yeni çalışma">${ic("plus", 16)}<span>Yeni çalışma</span></summary><div class="menu-p">${MODS.map(x => {
    // T16 P3: süre dolunca da kilit simgesi (menü rozeti ve Genel bakış kartıyla aynı); plan seçebilen hesapta Planlar'a gider
    const q = durum(x.k), sure = q.neden === "sure", kilit = q.neden === "plan" || sure, kt = sure ? "Plan gerekli" : "Planınıza dahil değil";
    return `<a class="mi2" href="#/${kilit && !(sure && b.ekip_uye) ? "fiyatlar" : x.k}"><span class="ni" aria-hidden="true">${ic(x.ik, 20)}</span><span class="mt"><b>${esc(mad(x.k))}</b><span>${esc(x.kisa)}</span></span><span class="mq">${kilit ? ic("lock", 16) + `<span class="sr">${kt}</span>` : q.lim < 0 ? "Sınırsız" : q.lim > 0 ? sayim(x.k, q.kul, q.lim) : ""}</span></a>`;
  }).join("")}</div></details>`;
  // T15 P3: plan adı ve durumu ayrı satırda, ayraçsız — dar menüde "Profesyonel ·" gibi sarkan ayraç kalmaz; boş parça basılmaz
  const benMenu = `<details class="menu ben" ${ac("ben")}><summary class="avbtn" aria-label="Hesap menüsü"><span class="av" aria-hidden="true">${esc(initials(name))}</span></summary><div class="menu-p">
      <div class="menu-u"><span class="av" aria-hidden="true">${esc(initials(name))}</span><span class="mu-t"><b>${esc(name)}</b>${b.ad ? `<span>${esc(b.email)}</span>` : ""}${planAd ? `<span>${planAd}</span>` : ""}${planDurum ? `<span>${planDurum}</span>` : ""}</span></div>
      <div class="menu-sep"></div>
      ${menuGorunum()}
      <a class="mi2" href="#/hesap">${ic("user", 16)}<span class="mt">${esc(mad("hesap"))}</span></a>
      <button class="mi2" type="button" data-logout>${ic("out", 16)}<span class="mt">Çıkış yap</span></button>
    </div></details>`;
  // Tur 27: üst bar tetikleyicileri ("Ara ve git", "Menüyü aç") yeniden çizimde aynı öğe kalır — içerikleri sabit, öznitelikler
  // yeni şablondan eşitlenir; palet/çekmece kapanınca odak tetikleyiciye döner, klavye odağı yeniden çizimde düşmez.
  // Yönetim "Plan ata" (#aform) da aynı: liste geç gelip sayfa yeniden çizildiğinde düğme ve odağı yerinde kalır.
  const SABIT = ["#shell .pal-btn[data-pal]", "#shell .bar-l [data-menu]", "#shell #aform"];
  const sabitEski = SABIT.map(q => $app.querySelector(q)), sabitOdak = sabitEski.find(el => el && document.activeElement === el);
  // Kapı T27: odak yeniden çizilen içerikteyse (ör. açık Plan ata formunun alanı) aynı id'li yeni öğeye geri verilir; body'ye düşmez.
  // T29 B11: id'siz öğede (satır düğmesi, İşlemler menüsü) aynı data-* anahtarlı (summary'de aria-label'lı) yeni öğeye.
  const odakSec = !sabitOdak && $app.contains(document.activeElement) ? cizimOdakSec(document.activeElement) : "";
  htmlYaz($app, `<div class="shell${cekAcik ? " open" : ""}" id="shell" data-rota="${route}">
  <button class="skip" type="button" data-atla${cekAcik ? " inert" : ""}>İçeriğe geç</button>
  <aside class="side ck-yan" id="side" aria-label="Menü" tabindex="-1">
    <div class="side-head ck-ust__marka"><a class="brand" href="#/panel">${logo()}</a><button class="iconbtn side-tog" type="button" data-side aria-label="Menüyü kapat" data-ipucu="Menüyü kapat">${ic("x", 20)}</button></div>
    <nav class="nav" aria-label="Sayfalar">
      ${navGrupH("calisma")}${nav("panel", mad("panel"), "home")}
      ${nav("klasor", klasorAd(), "folder")}
      ${grup("pazar")}
      ${grup("gorusme")}
      ${navGrupH("hesap")}
      ${nav("hesap", mad("hesap"), "user")}
      ${nav("fiyatlar", mad("fiyatlar"), "card")}
      ${nav("ozel", mad("ozel"), "zap", null, `${mad("ozel")}: size özel otomasyon ve entegrasyon`)}
      ${b.admin ? nav("admin", mad("admin"), "shield", null, `${mad("admin")}: kullanıcılar, planlar ve kullanım`) : ""}
    </nav>
    ${darBtn()}
  </aside>
  <div class="frame">
    <div class="scrim" data-menu></div>
    <header class="top ck-ust"${cekAcik ? " inert" : ""}>
      <div class="bar-l"><button class="iconbtn" type="button" data-menu data-ck-perf="menu" aria-label="Menüyü aç" data-ipucu="Menüyü aç" aria-expanded="${cekAcik}" aria-controls="side">${ic("menu")}</button><div class="bar-ad">${iz}</div></div>
      <div class="bar-r"><button class="pal-btn" type="button" data-pal data-ck-modal-ac aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K /" aria-label="Ara ve git">${ic("search", 16)}<span class="pal-bt">Ara</span><kbd class="ck-kbd" aria-hidden="true">${PAL_KISA}</kbd></button>${h?.bar || ""}${islerMenu}${yeniMenu}${benMenu}</div>
    </header>
    <main class="main" tabindex="-1" aria-labelledby="bar-t"${cekAcik ? ' aria-hidden="true" inert' : rayAcik() ? " inert" : ""}>${durumSeridi()}<div class="wrap${EN[route] ? " " + EN[route] : ""}">${h?.h1 ? "" : `<div class="ph"><div class="ph-b">${baslikH1()}</div></div>`}${content}</div></main>
  </div>
</div>`);
  SABIT.forEach((q, i) => {
    const eski = sabitEski[i], yeni = eski && $app.querySelector(q);
    if (!yeni) return;
    for (const a of yeni.attributes) if (eski.getAttribute(a.name) !== a.value) eski.setAttribute(a.name, a.value);
    yeni.replaceWith(eski);
  });
  // Odak: rota değişince sayfa başlığına; aynı rotanın yeniden çiziminde yerinde kalır (ilk açılışta taşınmaz: ilk Tab "İçeriğe geç")
  const ilk = !sonRota, degisti = sonRota !== route;
  sonRota = route;
  if (odakNav) $app.querySelector(`.nav a[href="${odakNav}"]`)?.focus({ preventScroll: true });
  else if ((degisti && !ilk) || odakBar) { const bt = document.getElementById("bar-t"); if (bt) odakla(bt, { preventScroll: true }); }
  else if (sabitOdak?.isConnected) sabitOdak.focus({ preventScroll: true });
  else if (odakSec && (!document.activeElement || document.activeElement === document.body)) $app.querySelector(odakSec)?.focus({ preventScroll: true });
}
// Yeniden çizimde odağın geri verileceği öğenin seçicisi: id; yoksa etiket + data-* öznitelikleri (kit/ipucu işaretleri hariç); summary'de aria-label.
function cizimOdakSec(el) {
  if (!el || el === document.body) return "";
  if (el.id) return "#" + CSS.escape(el.id);
  const at = [...el.attributes].filter(a => (/^data-/.test(a.name) && !/^data-(ck-|ipucu)/.test(a.name)) || (el.localName === "summary" && a.name === "aria-label"));
  return at.length ? el.localName + at.map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join("") : "";
}
// Sayfa girişi. T13 P2: tek h1 içerikte (kit STANDART #3: başlık barda değil), adı mad() ile = menü = kırıntı = sekme başlığı.
// t yalnız Genel bakışta h1'in altında selam satırıdır; p alt satır; right sağ eylem yuvası; bar: üst bardaki eylem yuvası.
const baslikH1 = (ad = barAd(route)) => `<h1 id="bar-t" tabindex="-1">${esc(ad)}</h1>`;
const ph = (t, p, right = "", bar = "") => {
  PH = { bar, h1: true };
  const alt = `${route === "panel" && t ? `<p class="ph-t">${t}</p>` : ""}${p ? `<p>${p}</p>` : ""}`;
  return `<div class="ph"><div class="ph-b">${baslikH1()}${alt}</div>${right}</div>`;
};
// Hesap bilgisi yüklenemediğinde: kabuk (logo, menü, üst bar) yerinde kalır, içerikte sabit ve dostça metin.
// Ham hata ekrana yazılmaz; destek için yalnız zaman damgalı kısa bir başvuru kodu gösterilir (SC-YYAAGG-SSDD).
// Hesap bilgisi olmadan çizilir: plan kutusu, rozetler, kullanıcı menüsü ve yönetici bağlantısı yok.
let HATA_REF = "";
const hataRef = () => {
  if (!HATA_REF) { const d = new Date(), z = n => String(n).padStart(2, "0"); HATA_REF = `SC-${z(d.getFullYear() % 100)}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}`; }
  return HATA_REF;
};
function errorPage() {
  const cekAcik = !!$app.querySelector(`.shell.open[data-rota="${route}"]`);
  const nav = (n, ad, ikon) => `<a href="#/${n}"${n === route ? ' aria-current="page"' : ""} aria-label="${esc(ad)}"><span class="ni" aria-hidden="true">${ic(ikon, 20)}</span><span class="lb ck-yan__metin">${esc(ad)}</span></a>`;
  const grup = g => `${navGrupH(g)}${MODS.filter(m => m.grup === g).map(m => nav(m.k, mad(m.k), m.ik)).join("")}`;
  const ref = hataRef();
  htmlYaz($app, `<div class="shell${cekAcik ? " open" : ""}" id="shell" data-rota="${route}">
  <button class="skip" type="button" data-atla${cekAcik ? " inert" : ""}>İçeriğe geç</button>
  <aside class="side ck-yan" id="side" aria-label="Menü" tabindex="-1">
    <div class="side-head ck-ust__marka"><a class="brand" href="#/panel">${logo()}</a><button class="iconbtn side-tog" type="button" data-side aria-label="Menüyü kapat" data-ipucu="Menüyü kapat">${ic("x", 20)}</button></div>
    <nav class="nav" aria-label="Sayfalar">
      ${navGrupH("calisma")}${nav("panel", mad("panel"), "home")}
      ${nav("klasor", mad("klasor"), "folder")}
      ${grup("pazar")}
      ${grup("gorusme")}
      ${navGrupH("hesap")}
      ${nav("hesap", mad("hesap"), "user")}
      ${nav("fiyatlar", mad("fiyatlar"), "card")}
      ${nav("ozel", mad("ozel"), "zap")}
      ${S.ben?.admin ? nav("admin", mad("admin"), "shield") : ""}
    </nav>
    ${darBtn()}
  </aside>
  <div class="frame">
    <div class="scrim" data-menu></div>
    <header class="top ck-ust"${cekAcik ? " inert" : ""}>
      <div class="bar-l"><button class="iconbtn" type="button" data-menu data-ck-perf="menu" aria-label="Menüyü aç" data-ipucu="Menüyü aç" aria-expanded="${cekAcik}" aria-controls="side">${ic("menu")}</button><div class="bar-ad">${barAd(route) ? izHtml() : ""}</div></div>
      <div class="bar-r"><details class="menu ben" data-m="ben"><summary class="avbtn" aria-label="Hesap menüsü"><span class="av" aria-hidden="true">${ic("user", 16)}</span></summary><div class="menu-p">
        ${menuGorunum()}
        <button class="mi2" type="button" data-logout>${ic("out", 16)}<span class="mt">Çıkış yap</span></button>
      </div></details></div>
    </header>
    <main class="main" tabindex="-1" aria-labelledby="bar-t"${cekAcik ? ' aria-hidden="true" inert' : rayAcik() ? " inert" : ""}><div class="wrap"><div class="ph"><div class="ph-b">${baslikH1(barAd(route) || mad("panel"))}</div></div><div class="card empty err-p" role="alert">
      <span class="big" aria-hidden="true">${ic("alert", 20)}</span>
      <h2>Hesap bilgileriniz yüklenemedi</h2>
      <p>Bağlantınızı kontrol edip tekrar deneyin. Sorun sürerse destek ekibimize yazın.</p>
      <button class="btn btn-p" id="re" type="button">${ic("refresh", 16)}Tekrar dene</button>
      <p class="err-ref">Kod: <b class="num">${esc(ref)}</b></p>
      <p class="err-a"><a class="linkbtn" href="${DESTEK}">Destek</a></p>
    </div></div></main>
  </div>
</div>`);
  document.getElementById("re").onclick = async e => { busy(e.currentTarget, true); await loadBen(); if (S.ben) HATA_REF = ""; render(); };
}

// ---------- Panel ----------
function pagePanel() {
  const b = S.ben, kalan = daysLeft(b.bitis);
  // Bu ayki hak: aylık araçların durum() toplamı (Rakip Radarı haftalık firma sayısıdır, dahil edilmez); bir araç sınırsızsa yalnız kullanılan gösterilir
  const ayl = MODS.filter(m => m.k !== "takip").map(m => durum(m.k));
  const kulT = ayl.reduce((a, d) => a + d.kul, 0), limT = ayl.reduce((a, d) => a + (d.lim > 0 ? d.lim : 0), 0);
  const hak = ayl.some(d => d.lim < 0) || !limT ? fmtN(kulT) : `${fmtN(kulT)} <span class="stat-y">/ ${fmtN(limT)}</span>`;
  const sinirli = !ayl.some(d => d.lim < 0) && limT > 0;
  const hakMeter = sinirli && b.aktif ? `<span class="meter${kulT >= limT ? " full" : kulT / limT >= .8 ? " near" : ""}" aria-hidden="true"><i data-pct="${Math.min(100, (kulT / limT) * 100)}"></i></span>` : "";
  const ad = (b.ad || "").split(" ")[0];
  firmaIste("panel");
  const eksik = FIRMA.v !== undefined && !FIRMA.err ? firmaEksik(FIRMA.v) : [];
  const dolu = FIRMA_ALAN.length - eksik.length;
  const run = MODS.filter(m => JOBS[m.k]?.state === "run");
  // Süre doldu / son 3 gün uyarısı durum şeridinde (durumSeridi). T12: sakin deneme bandı kalktı; kalan gün Plan kartında,
  // Rakip Analizi'nin açıldığı plan kilitli araç kartında yazar (aynı bilgi ikinci kez, ikinci "Plan seç" ile tekrarlanmaz)
  // T16 P3: süre dolunca neden + "Plan seç" yalnız durum şeridinde; Plan kartı olgu (bitiş tarihi) gösterir, ikinci bağlantı yok
  // T17 P2: süre dolunca kart başlığında durum rozeti ("Süre doldu": menü altı ve Hesap ile aynı ad), alt satır "Bitiş" —
  // deneme dalı artık süresi dolan hesabı ezmez; tarih tek parça (yıl alt satıra yalnız düşmez)
  // T18 P2: süre dolunca kırmızı rozet de kalktı — kilit mesajı yalnız durum şeridinde (bant + rozet aynı şeyi iki kez söylemez)
  // T19 P2: süre dolunca plan adı "Deneme bitti" (süre eki yok) ve "Bu ay kullanılan hak" kartı çizilmez: araçlar kapalıyken sayaç
  // ana KPI olarak durumu üçüncü kez anlatmaz; ızgara iki karta (pst-2) iner
  const pcHam = planCta("linkbtn"), pc = b.aktif ? pcHam : "";
  // Plan adındaki süre eki ("Deneme (14 gün)") ikincil tonda ve bölünmez: 390'da ad tek satırda kalır
  const pAd = esc(planAdiDurum(b.plan, b.plan_ad, b.aktif)).replace(/^(.+?) (\([^()<>]*\))$/, '$1 <span class="stat-y nw">$2</span>');
  const planAlt = b.ekip_uye ? `${esc(ekipAd(b.ekip_uye))} ekibi · ` : pcHam ? "" : "Size özel tanımlı · ";
  const gecer = `${!b.aktif ? "Bitiş" : b.plan === "deneme" ? "Deneme bitişi" : "Geçerlilik"} <span class="num nw">${fmtD(b.bitis)}</span>${b.aktif ? `<span class="ayr"> · </span><span class="nw">${kalan} gün kaldı</span>` : ""}`;
  const card = m => {
    const d = durum(m.k), lim = d.lim, pct = lim > 0 ? Math.min(100, (d.kul / lim) * 100) : 0;
    // T16 P3: süresi dolan hesapta her araç aynı biçimde kilitli: pasif kart, kilit simgesi, sayaç yok; kart tek tıkla Planlar'a gider
    // (ekip üyesi plan seçemez: kart araca gider, kilitli form orada görünür)
    const tk = m.k === "takip", sure = d.neden === "sure", kilit = d.neden === "plan" || (sure && !b.ekip_uye);
    // Kotası 0 olan modül de "0 / 0" yerine plan dışı olarak etiketlenir (bağlantı ve durum mantığı aynı)
    const planDisi = d.neden === "plan" || lim === 0;
    const st = JOBS[m.k]?.state === "run" ? `<span class="pill info mod-k"><span class="spin s"></span><span>Hazırlanıyor</span></span>`
      : sure && !kilit ? `<span class="mod-l" aria-hidden="true">${ICON_LOCK}</span>` // Tur 38 A3: süre dolunca da deneme kalıbı (kilit + plan + fiyat); yalnız ekip üyesinde simge
      : planDisi || sure ? `<span class="pill mod-k">${ICON_LOCK}<span>Planınıza dahil değil</span></span>`
      : lim < 0 ? `<span class="pill ok">Sınırsız</span>`
      : `<span class="mod-n num">${sayim(m.k, d.kul, lim)}${tk ? `<span class="sr">, haftalık takipte</span>` : ""}</span>`;
    const off = !d.ok && !(tk && d.neden === "kota");
    // T29 B2: birincil araç kartı ayrı çizgi almaz (altı kart tek anatomi); birincil eylem başlıktaki "… başlat" düğmesi
    return `<a class="card mod${off ? " off" : ""}" href="#/${kilit ? "fiyatlar" : m.k}" aria-describedby="md-${m.k}">
      <span class="mi" aria-hidden="true">${ic(m.ik, 20)}</span><h4>${esc(mad(m.k))}</h4>${st}
      <p><span>${esc(m.kisa)}</span>${kilit ? `<b>${esc(acilisPlan(m.k) || planEylem(b))}</b>${acilisPlan(m.k) && acilisFiyat(m.k) ? `<b class="mod-f num">${esc(acilisFiyat(m.k))}</b>` : ""}` : ""}</p><span id="md-${m.k}" hidden>${esc(m.d)}</span>
      ${lim > 0 && !sure ? `<span class="meter${d.kul >= lim ? " full" : ""}" aria-hidden="true"><i data-pct="${pct}"></i></span>` : ""}</a>`;
  };
  const devam = run.length ? `<section class="card pc" aria-labelledby="pg-devam"><div class="pc-h"><h3 id="pg-devam">Devam eden</h3><span class="mute num">${run.length}</span></div>
      <div class="rows">${run.map(m => `<div class="rw s"><span class="pc-run"><span class="spin s"></span><span>${esc(mad(m.k))}</span></span><a class="linkbtn" href="#/${m.k}">İzle</a></div>`).join("")}</div>
      <p class="hint pc-n">Bu sekme açık kaldığı sürece devam eder.</p></section>` : "";
  const yapilacak = eksik.length ? `<div class="stack s"><section class="card pc" aria-labelledby="pg-yap"><div class="pc-h"><h3 id="pg-yap">Yapılacak</h3></div>
      <div class="pc-b"><b>Profilinizi doldurun · %${Math.round((dolu / FIRMA_ALAN.length) * 100)}</b>
      <div class="meter" aria-hidden="true"><i data-pct="${(dolu / FIRMA_ALAN.length) * 100}"></i></div>
      <p class="hint">Toplantı hazırlığı ve sekanslar firmanızı, ürünlerinizi ve hedef müşterinizi bu bilgilerden tanır. Eksik: ${eksik.map(([, a]) => esc(a)).join(", ")}.</p>
      <a class="btn btn-t btn-s" href="#/hesap" data-hs="firma">Profili doldur</a></div></section></div>` : "";
  // T12 ölçüt 2: Son çalışmalar yan sütunda (1280×800 ilk ekranda ilk veri satırı görünür; yan sütunun altı boş kalmaz)
  // Tur 36 A9: Size özel girişi tam genişlik bant değil; yan sütunda Son çalışmalar'ın altında küçük kart (menüdeki girişin ikinci kopyası büyümesin). Metin aynı.
  const ozKart = `<a class="banner oz-teaser" href="#/ozel"><span class="rw-i" aria-hidden="true">${ic("zap", 16)}</span><span class="oz-tt"><b>Hazır araçların ötesine geçin</b><span>Ekibinize özel otomasyonları biz geliştirelim.</span></span><span class="btn btn-g btn-s">${esc(mad("ozel"))}'i gör</span></a>`;
  const son = `<section class="card pc pg-son" aria-labelledby="pg-son"><div class="pc-h"><h3 id="pg-son">Son çalışmalar</h3></div><div id="son-gecmis">${panelGecmisHtml(GECMIS["*"])}</div></section>`;
  // Plan ve geçerlilik hemen alttaki istatistik kartlarında ve menüdeki plan kutusunda; başlık altında tekrar edilmez
  // T14 P2: Genel bakışın tek birincil eylemi — planın açık olduğu ilk aracı başlatır (süre doldu: durum şeridindeki "Plan seç" birincildir)
  // T18 P2: süre dolunca 6 kartta tekrar eden "Plan gerekli" / "Plan seç" yerine bölüm başlığında tek ortak not (eylem durum şeridinde)
  const tumuKilit = !b.aktif && MODS.every(m => durum(m.k).neden === "sure");
  const ilkArac = b.aktif ? MODS.find(m => m.k !== "takip" && durum(m.k).ok) : null;
  const anaEylem = ilkArac ? `<a class="btn btn-p ph-a" href="#/${ilkArac.k}">${ic(ilkArac.ik, 16)}<span>${esc(mad(ilkArac.k))} başlat</span></a>` : "";
  shell(`${ph(`Merhaba${ad ? ", " + esc(ad) : ""}`, "", anaEylem)}
  <div class="stats pst${b.aktif ? "" : " pst-2"}">
    <div class="card stat"><span class="stat-h"><span>Plan</span>${pc}</span><b>${pAd}</b><small class="stat-n">${planAlt}${gecer}</small></div>
    ${b.aktif ? `<div class="card stat ck-kpi ck-kpi--ana"><span>Bu ay kullanılan hak</span><b class="num ck-kpi__deger">${hak}</b>${hakMeter}${MODS.some(m => m.k === "takip") ? `<small class="stat-n">${esc(mad("takip"))} hariç<span class="sr">: haftalık takipteki firma sayısıyla sayılır</span></small>` : ""}</div>` : ""}
    <div class="card stat"><span class="stat-h"><span>Fireflies</span>${b.fireflies ? "" : `<a class="linkbtn" href="#/fireflies">Bağla</a>`}</span>${b.fireflies ? `<b><span class="pill ok">${ic("check", 16)}Bağlı</span></b>` : `<b><span class="pill">Bağlı değil</span></b>`}<small class="stat-n">${b.fireflies ? `Kayıtlar ${esc(mad("fireflies"))} için hazır` : `${esc(mad("fireflies"))} için gerekli`}</small></div>
  </div>
  <div class="pgrid">
    <div class="pmain">
      <section id="pg-araclar" aria-labelledby="pg-arac"><h3 class="pg-h" id="pg-arac">Araçlar${tumuKilit ? `<span class="pg-k">${ICON_LOCK}<span>Plan gerekli</span></span>` : ""}</h3><div class="cards">${MODS.map(card).join("")}</div></section>
    </div>
    <div class="pside">${devam}${yapilacak}${son}${ozKart}</div>
  </div>`);
  panelGecmis();
}

// ---------- Size özel → m/ozel.js (rotaya ilk girişte yüklenir) ----------
function pageOzel() { return modSayfa("ozel", "pageOzel"); }
// Teklif formu aynı origin'de (/iletisim) ve aynı sekmede açılır: Supabase oturumu localStorage'da olduğundan
// iletişim sayfası girişli kullanıcıyı tanır ve "Panele dön" gösterir. Dönüş adresi sessionStorage'a yazılır.
// ---------- iyzico abonelik (sunucu bayrağı kapalıysa eski teklif akışı aynen kalır) ----------
// Ödeme sayfası aynı origin'de açılır (/api/app/odeme/sayfa); iyzico dönüşü ?odeme=tamam|hata#/hesap ile panele gelir.
const ODEME_PLAN = new Set(["baslangic", "profesyonel", "ekip"]);
let ODM = { sec: "", hata: "", iptal: false, sonuc: "", v: {} };
const odemeAcik = () => !!S.odeme?.acik;
const abonelikVar = () => !!S.abonelik && ["aktif", "bekliyor", "odenmedi"].includes(S.abonelik.durum);
async function odemeYukle() {
  if (S.odeme) return;
  S.odeme = { acik: false, yuk: true };
  let acik = false, kdv = 20, test = false;
  try { let tst = ""; try { if (localStorage.getItem("sc_odeme_test") === "1") tst = "?test=1"; } catch {}
    const r = await api("/api/app/odeme/durum" + tst); acik = r.success === true && r.acik === true; kdv = Number(r.kdv) || 20; test = acik && r.test === true; } catch {}
  if (acik) {
    try { const { data, error } = await sb.rpc("app_abonelik_ben"); S.abonelik = !error && data && typeof data === "object" && data.durum ? data : null; }
    catch { S.abonelik = null; }
  }
  S.odeme = { acik, kdv, test };
}
// Liste fiyatı KDV dahil aylık; yıllık = aylık × 12 × 0,86 (%14 indirim), tam TL
const yillikToplam = m => Math.round(m * 12 * 0.86);
// ---------- iyzico ödeme formu ve Hesabım › Abonelik → m/odeme.js (rotaya ilk girişte yüklenir) ----------
// Planlar ve Hesabım modülleri bunları C üzerinden eşzamanlı çağırır; MOD_BAG odeme modülünü onlardan önce kurar.
function odemeForm(...a) { return M.odeme?.odemeForm(...a); }
function bindOdeme(...a) { return M.odeme?.bindOdeme(...a); }
function abonelikBolum(...a) { return M.odeme?.abonelikBolum(...a); }
let HP = { degis: "" };
function odemeSonucYakala() {
  const q = new URLSearchParams(location.search), o = q.get("odeme");
  if (!o) return;
  q.delete("odeme");
  const qs = q.toString();
  history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
  if (o !== "tamam" && o !== "hata") return;
  ODM.sonuc = o;
  toast(o === "tamam" ? "Ödemeniz alındı ✓" : "Ödeme tamamlanamadı. Kartınızdan çekim yapılmadıysa planlar sayfasından tekrar deneyebilirsiniz.", o === "tamam" ? "" : "err");
}
function teklifLink(msj, konu) {
  return `/iletisim?${konu ? `konu=${encodeURIComponent(konu)}&` : ""}mesaj=${encodeURIComponent(msj)}#form`;
}
function ozLink(adlar) {
  const msj = "Panelden size özel çözüm talebi:\n" + adlar.map(a => "- " + a).join("\n") + "\n\nKısaca ihtiyacımız: ";
  return teklifLink(msj, "AI otomasyonu");
}

// ---------- Araç sayfaları (ortak) ----------
// Plan bağlantısı: deneme ya da süresi biten hesapta "Plan seç", ücretli planda "Planı değiştir" (mad: tek ad, her yerde aynı);
// ekip üyesi ve özel planda gösterilmez. cls verilirse düğme görünümünde döner.
function planCta(cls = "") {
  const b = S.ben;
  if (!b || b.ekip_uye || b.plan === "ozel") return "";
  return `<a${cls ? ` class="${cls}"` : ""} href="#/fiyatlar">${planEylem(b)}</a>`;
}
// Ödeme açıksa ve etkin abonelik yoksa Planlar sayfası o planın fatura formuyla açılır (Planlar'daki "Bu planı seç" ile aynı yol, ödeme başlatılmaz);
// değilse yalnız Planlar sayfası açılır. Modül, plan ve ödeme durumu önceden yüklenir ki form ilk çizimde hazır olsun.
async function yukselt(kod, btn) {
  busy(btn, true, "Planlar açılıyor…");
  try { await Promise.all([odemeYukle(), loadPlanlar(), modYukle("fiyatlar")]); } catch {}
  busy(btn, false);
  const form = odemeAcik() && ODEME_PLAN.has(kod) && !abonelikVar();
  if (form) { ODM.sec = kod; ODM.hata = ""; }
  addEventListener("hashchange", () => setTimeout(() => {
    const kutu = form && document.getElementById("odeme-kutu");
    if (kutu) { kutu.scrollIntoView({ block: "start" }); document.getElementById("o-ad")?.focus({ preventScroll: true }); }
  }, 0), { once: true });
  go("fiyatlar");
}
// [m/is.js] Araç sayfalarının ortak çekirdeği (form kabuğu, sonuç ekranı, Son çalışmalar, iş başlatma, PAY_MD) — araç rotasına girince yüklenir.
// Çekirdekte yalnız şu vekiller kalır (modül yoksa sessizce geçer; araç rotasında modül zaten kuruludur).
function renderJob(k) { M.is?.renderJob(k); }
function gecmisYukle(k) { return M.is?.gecmisYukle(k); }
function gecmisAc(...a) { return modEylem("is", "gecmisAc", ...a); }
function formDoldur(...a) { return M.is?.formDoldur(...a); }
function gmListeHtml(...a) { return M.is ? M.is.gmListeHtml(...a) : ""; }

// ---------- Rakip analizi → m/rakip.js (rotaya ilk girişte yüklenir) ----------
function pageRakip() { return modSayfa("rakip", "pageRakip"); }

// ---------- Paylaşım linki (/r/<id>) ----------
// Çıktı yalnız kullanıcı "Paylaşım linki oluştur"a basınca kaydedilir; içerik sade markdown olarak saklanır,
// e-postalar sunucuda maskelenir. Paylaşım kullanım hakkından düşmez (araç çağrısı yok, yalnız app_cikti_paylas).
const PAY_URL = id => `${SITE}/r/${encodeURIComponent(id)}`;
// ---------- Çıktı paylaşımı ve Hesabım › Paylaşılan çıktılar → m/paylas.js (rotaya ilk girişte yüklenir) ----------
// Modül henüz gelmediyse paylaşım kutusu boş kalır; tıklamada modEylem modülü yükleyip işlemi sürdürür.
function paySec(k) { return M.paylas ? M.paylas.paySec(k) : ""; }
function modEylem(ad, fn, ...a) {
  if (M[ad]) return M[ad][fn](...a);
  modYukle(ad).then(m => m[fn](...a), () => toast("İşlem şu an yapılamadı. Bağlantınızı kontrol edip tekrar deneyin.", "err"));
}
function payBolum(...a) { return M.paylas?.payBolum(...a); }
function payCiz(...a) { return M.paylas?.payCiz(...a); }
// Hesabım › Paylaşılan çıktılar: yalnız bu bölüm yeniden çizilir (formlara yazılanlar silinmez)
let PAY = { list: null, err: "", yuk: false };

// ---------- Ekip ve ekip klasörü ----------
// Yeni RPC'ler doğrudan sb.rpc ile çağrılır: rpc() PGRST202'de bütün paneli "kurulum" ekranına alır
async function erpc(fn, args) {
  const { data, error, status } = await sb.rpc(fn, args || {});
  if (error) { error.status = status; throw error; } // T28 P4: "Kod:" satırı HTTP durumunu göstersin
  return data;
}
const ekipAd = o => (o && (o.sirket || o.ad || o.email)) || "Ekip";
const klasorEkip = () => Number(S.ben?.koltuk) > 1 || !!S.ben?.ekip_uye;
// Klasör her planda aynı adla görünür (ekip planında içerik ekiple paylaşılır; ad değişmez)
const klasorAd = () => mad("klasor");
const klasorA = () => "Klasöre";
function ekErr(e, gen) {
  const c = String((e && e.code) || "");
  if (c === "54000") return "Bugünkü kayıt sınırına ulaştınız (günde 30; paylaşım linkleriyle ortak). Yarın tekrar deneyin.";
  if (c === "22023") return "Çıktı boş ya da kaydetmek için çok uzun.";
  if (c === "P0002") return "Bu kayıt bulunamadı; liste yenilendi.";
  return hataMetni(e, gen || "İşlem şu an yapılamadı. Biraz sonra tekrar deneyin.").t;
}

// --- Davet kabul ekranı (#/davet) ---
// ---------- Ekip daveti, ekip klasörü, Hesabım › Ekip → m/ekip.js (rotaya ilk girişte yüklenir) ----------
// Klasöre kaydet / Ekip düğmeleri yüklü değilken tıklanırsa modEylem modülü önce yükler; boşta önceden kurulduğu için genelde eşzamanlı çalışır.
function pageDavet() { return modSayfa("ekip", "pageDavet"); }
function pageKlasor() { return modSayfa("ekip", "pageKlasor"); }
function klasorAc(...a) { return M.ekip?.klasorAc(...a); }
function ekipBolum(...a) { return M.ekip?.ekipBolum(...a); }
let DAVET = { sonuc: null };
const klasorBos = () => ({ v: null, err: "", yuk: false, acik: "", ic: {}, icErr: "" });
let KLASOR = klasorBos();
const ekipBos = () => ({ v: null, err: "", yuk: false, sor: "", ayril: false, not: null });
let EKIP = ekipBos();
const EPOSTA_RX = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/;
// Ekip/klasör düğmeleri ve davet formu: dinleyici çekirdekte; işlem m/ekip.js'te (yüklü değilse önce yüklenir).
const EKIP_SEC = "[data-klasor],[data-klasor-ac],[data-klasor-sor],[data-klasor-yenile],[data-ekip-sor],[data-ekip-cikar],[data-ekip-vazgec],[data-ekip-ayril-sor],[data-ekip-ayril],[data-ekip-yenile],[data-davet-kabul],[data-davet-red]";
document.addEventListener("submit", e => {
  if (e.target && e.target.id === "ekip-f") { e.preventDefault(); modEylem("ekip", "ekipDavet", e.target); }
});
document.addEventListener("click", e => { const t = e.target.closest(EKIP_SEC); if (t) modEylem("ekip", "ekipTik", t); });

// ---------- Sekans → m/sekans.js (rotaya ilk girişte yüklenir) ----------
function pageSekans() { return modSayfa("sekans", "pageSekans"); }
function skExport(...a) { return M.sekans?.skExport(...a); }

// ---------- SEO ----------
// [m/seo.js] pageSeo, seoResult — rotaya girince yüklenir; burada yalnız vekiller
function pageSeo() { return modSayfa("seo", "pageSeo"); }
function seoResult(...a) { return M.seo ? M.seo.seoResult(...a) : ""; }
// [m/briefing.js] pageBriefing, tbCiz, tbSifirla — rotaya girince yüklenir; burada yalnız vekiller
function pageBriefing() { return modSayfa("briefing", "pageBriefing"); }
function tbCiz() { if (M.briefing) M.briefing.tbCiz(); }
// Toplu kuyruk modülü yüklenmemişse bellekte durum yoktur; çıkışta yalnız kayıtlı kuyruk silinir
function tbSifirla(sil) { if (M.briefing) M.briefing.tbSifirla(sil); else if (sil) store.set("toplu", null); }
let BRF_SEKME = store.get("brf_sekme", "tek") === "toplu" ? "toplu" : "tek";
// ---------- Fireflies ----------
let FF = { list: null, err: "", sel: "" };
// [m/fireflies.js] pageFireflies — rotaya girince yüklenir; burada yalnız vekiller
function pageFireflies() { return modSayfa("fireflies", "pageFireflies"); }

// [m/fiyatlar.js] pageFiyatlar — rotaya girince yüklenir; burada yalnız vekiller
function pageFiyatlar() { return modSayfa("fiyatlar", "pageFiyatlar"); }
// [m/takip.js] pageTakip, tkSonuc — rotaya girince yüklenir; burada yalnız vekiller
function pageTakip() { return modSayfa("takip", "pageTakip"); }
function tkSonuc(...a) { return M.takip ? M.takip.tkSonuc(...a) : ""; }
// [m/hesap.js] pageHesap, firmaBolum, bindFirma — rotaya girince yüklenir; burada yalnız vekiller
function pageHesap() { return modSayfa("hesap", "pageHesap"); }
function firmaBolum(...a) { return M.hesap ? M.hesap.firmaBolum(...a) : ""; }
function bindFirma() { if (M.hesap) M.hesap.bindFirma(); }
function seritGoster(s, a) {
  if (!s || !a || s.scrollWidth <= s.clientWidth + 1) return;
  const r = s.getBoundingClientRect(), b = a.getBoundingClientRect();
  // T29 B10: eşik = kenar solma genişliği (48 px, app.css kenar-solma): seçili sekme solan bölgede kalmaz, ortaya alınır
  if (b.left < r.left + 48 || b.right > r.right - 48) s.scrollLeft += b.left - r.left - (r.width - b.width) / 2;
}
let ADM_RO = null;
// [m/yonetim.js] pageAdmin — rotaya girince yüklenir; burada yalnız vekiller
function pageAdmin() { return modSayfa("yonetim", "pageAdmin"); }
// ---------- Rota modülleri (rota başına dinamik import) ----------
// Ağır ve rotaya özel bölümler m/<ad>.js'tedir; rotaya ilk girişte import() ile yüklenir, sonra bellekte kalır.
// Sürüm tek yerden gelir: index.html'deki app.js?v= değeri modül adreslerine aynen geçer (önbellek tek noktadan kırılır).
const MOD_V = new URL(import.meta.url).searchParams.get("v") || "";
const M = {}, M_SOZ = {}, M_HATA = {};
let CEK = null;
// Tur 33 A (Yönetim Slow 4G): #/admin açılışında yönetim listeleri app_ben ile paralel istenir (iki ardışık gidiş-dönüş yerine bir); modül hazır sözü erkenAl ile alır.
// Yalnız bu cihazda son açılışta yönetici görülen kullanıcıda (sc_adm = kimlik): yönetici olmayanın adına yönetim RPC'si gitmez. Yetki yine sunucuda.
const ERKEN = new Map(), ADM_IZ = "sc_adm";
const erkenAl = fn => { const p = ERKEN.get(fn); ERKEN.delete(fn); return p; };
const admIz = uid => { try { if (uid) localStorage.setItem(ADM_IZ, uid); else localStorage.removeItem(ADM_IZ); } catch {} };
function erkenYonetim() {
  let iz = null; try { iz = localStorage.getItem(ADM_IZ); } catch {}
  if (ERKEN.size || M.yonetim || !iz || iz !== S.session?.user?.id) return;
  for (const fn of ["app_admin_liste", "app_admin_iletisim"]) { const p = rpc(fn); p.catch(() => {}); ERKEN.set(fn, p); }
  ERKEN.set("app_planlar", loadPlanlar());
}
// Modüllere verilen çekirdek bağları; değişen (let) durum okuma/yazma ile paylaşılır. İlk modül yüklenirken bir kez kurulur.
const cekirdek = () => CEK || (CEK = {
  $app,
  EPOSTA_RX,
  EST,
  FIRMA_ALAN,
  JOBS,
  MOD,
  MODS,
  NEDEN,
  ODEME_PLAN,
  PLAN_FALLBACK,
  PLAN_META,
  S,
  abonelikBolum,
  abonelikVar,
  addHist,
  api,
  applyKota,
  bindOdeme,
  busy,
  daysLeft,
  odakVer,
  hataOdak,
  kutuOdak,
  durum,
  ekErr,
  ekipBolum,
  erkenAl,
  erpc,
  esc,
  estDk,
  firmaEksik,
  firmaIste,
  fmtD,
  fmtDT,
  fmtN,
  gecmisKaydet,
  gecmisYukle,
  hataKutu,
  ic,
  klasorAd,
  klasorBos,
  klasorEkip,
  kucuk,
  loadBen,
  loadPlanlar,
  mad,
  planEylem,
  msg,
  normUrl,
  odemeAcik,
  odemeForm,
  odemeYukle,
  ozLink,
  payBolum,
  ph,
  planAdi,
  planAdiDurum,
  planCta,
  pwField,
  redirectTo,
  sonraki,
  hataIleti,
  render,
  rpc,
  safeUrl,
  sayacBoya,
  sb,
  sekmeKlavye,
  seritGoster,
  setMsg,
  shell,
  sk,
  store,
  teklifLink,
  temaSeg,
  yogunlukSeg,
  toast,
  today,
  trErr,
  trKaynak,
  hataKodIleti,
  hataIzi,
  htmlEkle,
  htmlYaz,
  srDuyur,
  cizimOdakSec,
  hataBildir,
  hataMetni,
  geriAlBildir,
  acilRpc,
  alanHatalari,
  alanKutuHata,
  wait,
  yillikToplam,
  mmss,
  NAV_H, FORM_SON, DAR_GENIS, TEMALAR, cekmece, ckTema, darMetin, go, menuDar, menuDarAyarla, palKabuk, temaEsitle, ygKaydet, ygSik,
  SITE, davetBekleyen, ekipAd, ekipBos, htmlParca, kAd, rwT, klasorA, logo, panelGit, renderJob, saveJobs, skMetin, yukselt,
  SB_ANON,
  PAY_URL,
  // Tur 29: m/is.js'in çekirdekten okudukları (is kurulunca kendi dışa açtıklarını bu nesneye ekler)
  STEPS, GM_MODS, gmUid, gmRpc, gecmisListe, panelGecmis, poll, paySec, seoResult, tbCiz, tkSonuc, M, FF_AYAR, gecmisAc, formDoldur, gmListeHtml,
  get yaziSay() { return yaziSay; }, // Tur 37 PerfJS P5: arka plan tazelemesi kullanıcı yazarken yeniden çizmez
  get GECMIS() { return GECMIS; }, set GECMIS(v) { GECMIS = v; },
  get GM_OTO() { return GM_OTO; }, set GM_OTO(v) { GM_OTO = v; },
  get GM_UID() { return GM_UID; }, set GM_UID(v) { GM_UID = v; },
  get GM_TK() { return GM_TK; }, set GM_TK(v) { GM_TK = v; },
  get GM_ACILIYOR() { return GM_ACILIYOR; }, set GM_ACILIYOR(v) { GM_ACILIYOR = v; },
  get PAY() { return PAY; }, set PAY(v) { PAY = v; },
  get DAVET() { return DAVET; }, set DAVET(v) { DAVET = v; },
  get EKIP() { return EKIP; }, set EKIP(v) { EKIP = v; },
  get ADM_RO() { return ADM_RO; }, set ADM_RO(v) { ADM_RO = v; },
  get BRF_SEKME() { return BRF_SEKME; }, set BRF_SEKME(v) { BRF_SEKME = v; },
  get FF() { return FF; }, set FF(v) { FF = v; },
  get FIRMA() { return FIRMA; }, set FIRMA(v) { FIRMA = v; },
  get HP() { return HP; }, set HP(v) { HP = v; },
  get HS_SEKME() { return HS_SEKME; }, set HS_SEKME(v) { HS_SEKME = v; },
  get KLASOR() { return KLASOR; }, set KLASOR(v) { KLASOR = v; },
  get ODM() { return ODM; }, set ODM(v) { ODM = v; },
  get route() { return route; }, set route(v) { route = v; }
});
// T12: Hesabım sekmeli; bağlamlı bağlantılar (data-hs="firma|ekip|plan") ilgili sekmeyi açar. Yalnız bellekte; URL'ye ve depoya yazılmaz.
let HS_SEKME = "";
document.addEventListener("click", e => { const a = e.target.closest?.("a[data-hs]"); if (a) HS_SEKME = a.dataset.hs; });
// Başarısız modül isteğini bazı tarayıcılar önbellekte tutar; "Tekrar dene" aynı adresi değil yeni bir adresi ister.
const modQ = ad => [MOD_V && "v=" + encodeURIComponent(MOD_V), M_HATA[ad] && "r=" + M_HATA[ad]].filter(Boolean).join("&");
// Sayfa modülü başka bir modülün işlevini çekirdek vekiliyle eşzamanlı çağırıyorsa (Hesabım › Ekip, Planlar/Hesabım ödeme formu, araç sonucundaki paylaşım kutusu) önce o modül kurulur.
// "is" (araç ortak çekirdeği) paylas/ekip üzerinden de gelir; zincir modYukle içinde çözülür.
const MOD_BAG = { hesap: ["ekip", "odeme", "paylas"], fiyatlar: ["odeme"], rakip: ["paylas"], sekans: ["paylas"], seo: ["paylas"], briefing: ["paylas"], fireflies: ["paylas"], paylas: ["is"], ekip: ["is"], takip: ["is"] };
function modYukle(ad) {
  if (M[ad]) return Promise.resolve(M[ad]);
  const q = modQ(ad);
  return M_SOZ[ad] || (M_SOZ[ad] = Promise.all([import(`./m/${ad}.js${q ? "?" + q : ""}`), ...(MOD_BAG[ad] || []).map(modYukle)])
    .then(([m]) => (M[ad] = m.default(cekirdek())))
    .catch(err => { delete M_SOZ[ad]; M_HATA[ad] = (M_HATA[ad] || 0) + 1; throw err; }));
}
// Bağlantı (ya da Ara düğmesi) üzerine gelince veya klavyeyle odaklanınca modül dosyası önceden indirilir; aynı adres olduğu için rotaya girince önbellekten gelir. Kurulum (default) yine rotada yapılır.
const ROTA_MOD = { rakip: "rakip", sekans: "sekans", ozel: "ozel", seo: "seo", briefing: "briefing", fireflies: "fireflies", takip: "takip", fiyatlar: "fiyatlar", hesap: "hesap", admin: "yonetim", klasor: "ekip", davet: "ekip" };
const ISINAN = new Set();
let ISIT_BEK = "", SON_UZERI = null, ISIT_BOS = null; // ISIT_BOS: son bakılan, bağlantı/palet/çıkış olmayan hedef (Tur 35 4e)
function modIsit(e) {
  if (e.type === "pointerover") SON_UZERI = e.target; // Tur 35 P2: Esc ipucu denetimi belgeyi taramak yerine bu adaya bakar
  if (e.target === ISIT_BOS || performance.now() < ISIT_SUS) return; // Tur 36 P1-c: kapanış karesinde bekle · Tur 35 4e: aynı boş hedefte closest() zincirini yeniden yürütme
  const a = e.target.closest?.('a[href^="#/"]'), ad = a ? ROTA_MOD[a.getAttribute("href").slice(2)] : (e.target.closest?.("[data-pal]") ? "palet" : e.target.closest?.("[data-logout]") && "giris");
  if (!ad) { ISIT_BOS = e.target; return; }
  ISIT_BOS = null;
  // T30 (uzun görev): ön indirme etkileşim görevinde değil boşta başlar; aynı modül için tek bekleyen istek
  if (ad === ISIT_BEK || M[ad] || M_SOZ[ad] || ISINAN.has(ad)) return;
  ISIT_BEK = ad;
  const f = () => { ISIT_BEK = ""; onIndir(ad); };
  if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 300 }); else setTimeout(f, 50);
}
function onIndir(ad) {
  if (!ad || M[ad] || M_SOZ[ad] || ISINAN.has(ad)) return;
  const hep = new Set([ad]); for (const x of hep) for (const y of MOD_BAG[x] || []) hep.add(y); // bağımlılık zinciri (ör. rakip → paylas → is)
  for (const x of hep) {
    if (M[x] || M_SOZ[x] || ISINAN.has(x)) continue;
    ISINAN.add(x);
    // T30: modulepreload dosyayı indirip derler ama çalıştırmaz (kurulum ve üst düzey kod rotaya girince import() ile); aynı adres → modül haritasından gelir
    const q = modQ(x), l = document.createElement("link");
    // Kapı T30: adres app.js'e göre çözülür (import() ile aynı); belgeye göre çözülseydi app.salescorner.co kökünde /m/… → 404
    l.rel = "modulepreload"; l.href = new URL(`./m/${x}.js${q ? "?" + q : ""}`, import.meta.url).href;
    l.onerror = () => { ISINAN.delete(x); l.remove(); };
    document.head.append(l);
  }
}
document.addEventListener("pointerover", modIsit, { passive: true });
document.addEventListener("focusin", modIsit);
function modSifirla() { for (const m of Object.values(M)) if (m.sifirla) m.sifirla(); }
// Modül yüklenene kadar kabuk + kısa iskelet; yüklenince sayfa ilk girişteki gibi çizilir. Yüklenemezse kabuk içinde dostça hata.
function modSayfa(ad, fn, tekrar = false) {
  if (M[ad]) return M[ad][fn]();
  const n = route;
  shell(`<div class="card pad mod-yuk" role="status" aria-busy="true"><span class="sr">Sayfa yükleniyor…</span><span class="isk-b" aria-hidden="true">${'<i class="isk-l"></i>'.repeat(5)}</span></div>`);
  modYukle(ad).then(() => {
    if (route !== n || !S.session) return;
    route = "";
    render();
  }, err => {
    console.warn("Sayfa modülü yüklenemedi", err);
    if (route !== n || !S.session) return;
    shell(`<div class="card pad">${hataKutu({ baslik: "Bu sayfa şu an açılamadı", metin: "Bağlantınızı kontrol edip tekrar deneyin.", alert: true, ek: `<button type="button" class="btn btn-g btn-s" data-mod-yenile>${ic("refresh", 16)}Tekrar dene</button>` })}</div>`);
    const b = $app.querySelector("[data-mod-yenile]"), t = $app.querySelector(".hk-t");
    if (b) b.onclick = () => { busy(b, true, "Yükleniyor…"); modSayfa(ad, fn, true); };
    // T31 A5b: odak kaybolduysa (BODY / başlık / main) hata kutusuna — tekrar denemede "Tekrar dene"ye, ilk hatada başlığa (.hk-t, tabindex=-1)
    if (odakKayip()) odakVer(tekrar ? [b, t] : [t, b], true);
  });
}
// Tur 35 A13: oturumsuz ekranlar m/giris.js'te. Modül hazırsa eşzamanlı çizilir; değilse açılış ekranı kalır, yüklenince sayfa çizilir; yüklenemezse dostça hata + "Tekrar dene".
function authSayfa(fn, tekrar = false) {
  if (M.giris) return M.giris[fn]();
  const n = route;
  if (!$app.querySelector(".boot")) htmlYaz($app, `<main class="boot"><div class="boot-d" role="status"><p class="boot-m">Sales Corner</p><p class="boot-s"><span class="spin s" aria-hidden="true"></span>Yükleniyor…</p></div></main>`);
  modYukle("giris").then(() => { if (route === n) { route = ""; render(); } }, err => {
    console.warn("Giriş ekranı yüklenemedi", err);
    if (route !== n) return;
    htmlYaz($app, `<main class="boot"><div class="boot-d card pad">${hataKutu({ baslik: "Bu sayfa şu an açılamadı", metin: "Bağlantınızı kontrol edip tekrar deneyin.", alert: true, ek: `<button type="button" class="btn btn-p btn-s" data-mod-yenile>${ic("refresh", 16)}Tekrar dene</button>` })}</div></main>`);
    const b = $app.querySelector("[data-mod-yenile]"), t = $app.querySelector(".hk-t");
    if (b) b.onclick = () => { busy(b, true, "Yükleniyor…"); authSayfa(fn, true); };
    if (odakKayip()) odakVer(tekrar ? [b, t] : [t, b], true);
  });
}
const PAGES = { giris: () => authSayfa("pageGiris"), kayit: () => authSayfa("pageKayit"), sifre: () => authSayfa("pageSifre"), "yeni-sifre": () => authSayfa("pageYeniSifre"), panel: pagePanel, rakip: pageRakip, sekans: pageSekans, seo: pageSeo, briefing: pageBriefing, fireflies: pageFireflies, takip: pageTakip, fiyatlar: pageFiyatlar, hesap: pageHesap, admin: pageAdmin, ozel: pageOzel, davet: pageDavet, klasor: pageKlasor };

// ---------- Genel olaylar ----------
document.addEventListener("focusin", e => { if (e.target.matches?.("[data-pay-in]")) e.target.select(); });
document.addEventListener("click", e => {
  const mo = e.target.closest(".menu-p a, .menu-p button:not([role=radio])");
  const tb = e.target.closest("button[data-tema]");
  if (tb && window.__scTema) { ckTema.kaydet(tb.dataset.tema); temaEsitle(); }
  const yb = e.target.closest("button[data-yg]");
  if (yb && window.__scYogunluk) ygKaydet(yb.dataset.yg === "sik");
  document.querySelectorAll("details.menu[open]").forEach(dm => { if (mo || !dm.contains(e.target)) dm.open = false; });
  if (e.target.closest("a[data-teklif]")) try { sessionStorage.setItem("sc_app_ret", location.pathname + location.hash); } catch {}
});
document.addEventListener("click", async e => {
  // [data-menu]:not(html): daraltılmış menüde <html data-menu="dar"> da eşleşirdi; o zaman sayfadaki her boş tıklama çekmeceyi açıp üst bar ile içeriği inert yapıyordu (T14).
  const t = e.target.closest("[data-yukselt],[data-pal],[data-go],[data-eye],[data-side],[data-dar],[data-menu]:not(html),[data-atla],[data-logout],[data-firma-yenile],[data-copy],[data-copy-el],[data-reset],[data-tekrar],[data-exp],[data-paylas],[data-pay-kapat],[data-pay-yenile],[data-gecmis-ac],[data-gecmis-yenile],[data-gecmis-kapat],[data-git],.nav a");
  if (!t) return;
  if (t.dataset.yukselt) { e.preventDefault(); yukselt(t.dataset.yukselt, t); }
  else if (t.hasAttribute("data-pal")) palAc();
  else if (t.dataset.go) { e.preventDefault(); go(t.dataset.go); }
  else if (t.dataset.eye) { const i = document.getElementById(t.dataset.eye); const show = i.type === "password"; i.type = show ? "text" : "password"; t.textContent = show ? "Gizle" : "Göster"; t.setAttribute("aria-label", show ? "Şifreyi gizle" : "Şifreyi göster"); }
  else if (t.hasAttribute("data-side")) cekmece(false);
  else if (t.hasAttribute("data-dar")) rayMi() ? rayAyarla(!rayAcik()) : menuDarAyarla(!menuDar());
  else if (t.hasAttribute("data-menu")) { CEK_KLAVYE = e.detail === 0; cekmece(!document.getElementById("shell")?.classList.contains("open")); }
  else if (t.hasAttribute("data-atla")) { cekmece(false); document.querySelector("main.main")?.focus(); }
  else if (t.hasAttribute("data-logout")) { document.querySelectorAll("dialog[open]").forEach(d => d.close()); geriAlBitir(true); hataKapat(); tbSifirla(true); await Promise.all([sb.auth.signOut(), modYukle("giris").catch(() => {})]); S.session = null; S.ben = null; FIRMA = { v: undefined, yuk: false, err: "" }; FF = { list: null, err: "", sel: "" }; modSifirla(); PAY = { list: null, err: "", yuk: false }; EKIP = ekipBos(); KLASOR = klasorBos(); DAVET = { sonuc: null }; gecmisSifirla(); const emOdak = () => odakVer(["#em"]); if (location.hash === "#/giris") { go("giris"); emOdak(); } else { addEventListener("hashchange", () => setTimeout(emOdak), { once: true }); go("giris"); } }
  else if (t.hasAttribute("data-firma-yenile")) { FIRMA = { v: undefined, yuk: false, err: "" }; render(); }
  else if (t.dataset.paylas) modEylem("paylas", "paylas", t.dataset.paylas, t);
  else if (t.dataset.payKapat) modEylem("paylas", "payKapat", t.dataset.payKapat, t);
  else if (t.hasAttribute("data-pay-yenile")) { PAY = { list: null, err: "", yuk: false }; payCiz(); }
  else if (t.dataset.copy || t.dataset.copyEl) {
    const txt = t.dataset.copy || document.getElementById(t.dataset.copyEl)?.innerText || "";
    try { await navigator.clipboard.writeText(txt); toast("Kopyalandı ✓"); } catch { toast("Kopyalanamadı; metni seçip kopyalayın."); }
  }
  else if (t.dataset.exp) skExport(t.dataset.exp);
  else if (t.dataset.reset) modEylem("is", "formTemizle", t.dataset.reset); // Tur 34 A1 (m/is.js)
  else if (t.dataset.tekrar) { const k = t.dataset.tekrar, v = FORM_SON[k]; delete JOBS[k]; GM_OTO[k] = true; saveJobs(); render(); if (v) formDoldur(k, v); }
  else if (t.dataset.gecmisAc) gecmisAc(t.dataset.gecmisMod, t.dataset.gecmisAc, { btn: t });
  else if (t.dataset.gecmisYenile) { const k = t.dataset.gecmisYenile; delete GECMIS[k]; if (k === "*") { busy(t, true); document.getElementById("son-gecmis")?.setAttribute("aria-busy", "true"); panelGecmis(); } else { const el = document.querySelector("#gecmis [data-gm-list]"); if (el) { el.style.setProperty("--gm-min", el.offsetHeight + "px"); el.setAttribute("aria-busy", "true"); htmlYaz(el, gmListeHtml(k)); } gecmisYukle(k); } } // Tur 36 A11: tıklamada anında meşgul işareti
  else if (t.hasAttribute("data-gecmis-kapat")) { GM_TK = null; render(); }
  else if (t.dataset.git) {
    // Sonucun üstündeki "Klasöre kaydet / Paylaş": alttaki kutuya götürür, kutudaki ilk düğmeye odaklanır
    const s = document.getElementById(t.dataset.git);
    // T16 P3: hedef formsa (boş Son çalışmalar → "İlk çalışmayı başlat") ilk doldurulacak alana odaklanır
    if (s) { s.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); s.querySelector(s.tagName === "FORM" ? "input:not([type=hidden]):not([type=checkbox]), textarea, select" : "button, a")?.focus({ preventScroll: true }); }
  }
  else if (t.matches(".nav a")) cekmece(false);
});
// Sekme dizileri (role=tablist): yalnız seçili sekme Tab sırasında; ok tuşları/Home/End aşağıdaki keydown'da
function sekmeKlavye(kok) {
  if (!kok) return;
  kok.querySelectorAll('[role="tablist"]').forEach(tl => {
    const ts = [...tl.querySelectorAll('[role="tab"]')];
    const sec = ts.find(t => t.getAttribute("aria-selected") === "true") || ts[0];
    // Tur 31 A2 (INP): değişmeyen tabindex yeniden yazılmaz — odaktaki sekmeye yazmak, az önce eklenen panelin stilini zorla hesaplatıyordu
    ts.forEach(t => { const v = t === sec ? 0 : -1; if (t.tabIndex !== v) t.tabIndex = v; });
  });
}
const SEKME_TUS = ["ArrowLeft", "ArrowRight", "Home", "End"];
const RADYO_TUS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"];
const IP_SEC = ".nav a, .side-dar, [data-ipucu]";
document.addEventListener("keydown", e => {
  // Komut paleti: Ctrl/⌘+K her yerde (metin alanında da); "/" yalnız yazı alanı odakta değilken.
  if (!e.isComposing && !e.repeat && ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey || e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey)) {
    const el = e.target, yazi = el?.isContentEditable || el?.closest?.("input,textarea,select,[contenteditable]");
    if (e.key === "/" && yazi) return;
    if (S.ben && document.getElementById("shell")) {
      const d = document.getElementById("pal");
      if (d?.open) { if (e.key !== "/") { e.preventDefault(); palKapat(); } return; }
      if (document.querySelector("dialog[open]")) return;
      e.preventDefault();
      palAc();
      return;
    }
  }
  if (RADYO_TUS.includes(e.key) && !e.altKey && !e.ctrlKey && !e.metaKey) {
    const r = e.target.closest?.('[role="radio"]'), g = r?.closest('[role="radiogroup"]');
    if (g) {
      const rs = [...g.querySelectorAll('[role="radio"]')].filter(x => !x.disabled), i = rs.indexOf(r), n = rs.length;
      if (i < 0 || !n) return;
      e.preventDefault();
      const j = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : (i + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1) + n) % n;
      rs[j].click(); rs[j].focus();
      return;
    }
  }
  if (SEKME_TUS.includes(e.key) && !e.altKey && !e.ctrlKey && !e.metaKey) {
    const t = e.target.closest?.('[role="tab"]'), tl = t?.closest('[role="tablist"]');
    if (!tl) return;
    const ts = [...tl.querySelectorAll('[role="tab"]')].filter(x => !x.disabled);
    const i = ts.indexOf(t), n = ts.length;
    if (i < 0 || !n) return;
    e.preventDefault();
    const j = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + n) % n;
    const h = ts[j];
    if (h === t) return;
    const id = h.id;
    h.click(); // seçimi sekmenin kendi tıklama işleyicisi yapar (bazıları sayfayı yeniden çizer)
    const yeni = (id && document.getElementById(id)) || h;
    sekmeKlavye(yeni.closest('[role="tablist"]')?.parentElement || $app);
    yeni.focus();
    return;
  }
  // "[" : sol menüyü daralt/genişlet (≥1280). Metin alanlarında, IME bestesinde, tekrarda ve Cmd/Ctrl kısayollarında çalışmaz;
  // Türkçe klavyede "[" Option+8 / AltGr+8 ile gelir, bu yüzden Alt serbest (AltGr = Ctrl+Alt).
  if (e.key === "[" && !e.repeat && !e.isComposing && !e.metaKey && !(e.ctrlKey && !e.altKey)) {
    const el = e.target;
    if (el?.isContentEditable || el?.closest?.("input,textarea,select,[contenteditable]")) return;
    if (!window.__scMenu || !document.getElementById("shell") || !(rayMi() || matchMedia(DAR_GENIS).matches)) return;
    e.preventDefault();
    rayMi() ? rayAyarla(!rayAcik()) : menuDarAyarla(!menuDar()); // Tur 37 A6: rayda geçici katman
    return;
  }
  // Tur 34 A: yerel <dialog> son öğeden Tab'ı tarayıcı arayüzüne bırakır (odak BODY) → kutunun içinde döndür
  if (e.key === "Tab" && !e.altKey && !e.ctrlKey && !e.metaKey) { const d = document.querySelector("dialog[open]") || ((rayAcik() || document.querySelector(".shell.open")) && document.getElementById("side")); if (!d) return; /* Tur 38 A1/A16: ray katmanı ve çekmece de (son öğeden Tab BODY'ye düşmez) */ const f = [...d.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])')].filter(x => x.checkVisibility()), i = f.indexOf(document.activeElement);
    if (f.length && (e.shiftKey ? i <= 0 : i < 0 || i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } return; }
  if (e.key !== "Escape") return;
  // Kit Esc sırası (tek basış, tek iş): görünen ipucu → iletişim kutusu → açılır menü → çekmece → kalıcı bildirim
  // Tur 35 P2 (Esc INP): belge çapında :hover/:focus-visible taraması yerine yalnız son işaretçi hedefinin ve odaktaki öğenin ipucu ataları
  const ipAta = el => { const r = []; for (let x = el?.closest?.(IP_SEC); x; x = x.parentElement?.closest(IP_SEC)) r.unshift(x); return r; };
  const ip = [...new Set([...ipAta(SON_UZERI), ...ipAta(document.activeElement)])].find(x => x.matches(":hover, :focus-visible") && !x.hasAttribute("data-gizle") && (ps => ps.display !== "none" && ps.content !== "none" && ps.content !== "normal")(getComputedStyle(x, "::after")));
  if (ip) {
    ip.setAttribute("data-gizle", "");
    const geri = () => { ip.removeAttribute("data-gizle"); ip.removeEventListener("mouseleave", geri); ip.removeEventListener("blur", geri); };
    ip.addEventListener("mouseleave", geri); ip.addEventListener("blur", geri);
    return;
  }
  if (document.querySelector("dialog[open]")) return; // iletişim kutusu Esc'yi kendisi kapatır
  const dm = document.querySelector("details.menu[open]");
  if (dm) { dm.open = false; dm.querySelector("summary")?.focus(); return; }
  // T16 P2: açık klasör çıktısı (aç/kapat açılımı) Esc ile kapanır; odak tetikleyici düğmede kalır
  const klr = KLASOR.acik && document.activeElement && document.activeElement.closest(".kl-r"), klb = klr && klr.querySelector("[data-klasor-ac]");
  if (klb && klb.dataset.klasorAc === String(KLASOR.acik)) { e.preventDefault(); klasorAc(KLASOR.acik); klb.isConnected ? klb.focus() : document.querySelector(`[data-klasor-ac="${CSS.escape(String(KLASOR.acik || klb.dataset.klasorAc))}"]`)?.focus(); return; }
  if (rayAcik()) { rayAyarla(false, true); return; } // Tur 37 A6: genişletilmiş ray Esc ile kapanır, odak düğmeye
  if (document.querySelector("#toast-hata.on") && !document.querySelector("dialog[open], .shell.open")) { hataKapat(); return; }
  // T28 P3: geri alınabilir bildirim de Esc ile kapanır (Kapat ile aynı: işlem gönderilir); yalnız odak bildirimdeyken ya da kayıpken
  if (GERI && document.querySelector("#toast-eylem.on") && !document.querySelector("dialog[open], .shell.open") && odakKayip(GERI.kap)) { geriAlKapat(); return; }
  cekmece(false, true);
});
// Tur 37 PerfJS P1 (cekTuzak): çekmece açıkken içeriğe (aria-hidden) kaçan odak — menünün son öğesinden Tab, programatik focus —
// menünün ilk bağlantısına döner; inert ile aynı sonuç (içerik odak almaz), alt ağaç stil hesabı olmadan
document.addEventListener("focusin", e => {
  const sh = document.getElementById("shell");
  if (!sh?.classList.contains("open") || !sh.querySelector(".main")?.contains(e.target)) return;
  (sh.querySelector(".nav a") || sh.querySelector("#side"))?.focus({ preventScroll: true });
});
// Çekmece açıkken ekran 860 px üstüne genişlerse kapat (inert takılı kalmasın)
matchMedia("(min-width:861px)").addEventListener("change", e => { if (e.matches) cekmece(false); });
// Tur 37 A6: ray katmanı — genişlik değişince sıfırlanır; dışarı tıklama (odak boştaysa düğmeye döner), menüden gezinme ve odağın menüden çıkması kapatır
matchMedia(RAY).addEventListener("change", () => rayAyarla(false));
document.addEventListener("click", e => {
  if (!rayAcik()) return;
  const yan = e.target.closest?.(".side");
  if (!yan) rayAyarla(false, e.target.id === "shell" || document.activeElement === document.body || !document.activeElement); // Tur 38 A1: perde (.shell::after) → odak düğmeye
  else if (e.target.closest("a[href]")) rayAyarla(false);
}, true);
document.addEventListener("focusin", e => { if (rayAcik() && !e.target.closest?.(".side")) rayAyarla(false); });

// ---------- Başlangıç ----------
sb.auth.onAuthStateChange((ev, session) => {
  S.session = session;
  if (ev === "PASSWORD_RECOVERY") { S.recovery = true; setTimeout(() => go("yeni-sifre"), 0); }
  if (ev === "SIGNED_OUT") { tbSifirla(false); ERKEN.clear(); admIz(null); S.ben = null; S.odeme = null; S.abonelik = null; ODM = { sec: "", hata: "", iptal: false, sonuc: "", v: {} }; HP = { degis: "" }; FIRMA = { v: undefined, yuk: false, err: "" }; M.hesap?.sifirla(); PAY = { list: null, err: "", yuk: false }; EKIP = ekipBos(); KLASOR = klasorBos(); DAVET = { sonuc: null }; gecmisSifirla(); if (route &&!AUTH_ROUTES.has(route)) setTimeout(render, 0); }
});
{
  // Tur 29 (LCP): açılış rotası bir sayfa modülüyse dosyası oturum/profil isteğiyle paralel iner (kurulum yine rotada; oturum yoksa kullanılmaz)
  onIndir(ROTA_MOD[(location.hash.match(/^#\/([\w-]+)/) || [])[1]]);
  // Tur 36 A7: giriş ekranı modülü (m/giris.js) yalnız oturum yoksa iner; oturumlu panel/Yönetim açılışında hiç istenmez. Saklı jeton yokken getSession
  // ağa çıkmadan döner, bu yüzden beklemek ilk çizime gidiş-dönüş eklemez. E-posta bağlantısıyla dönüşte (jeton değişimi ağda) paralel iner.
  const girisSoz = /access_token|[?#&]type=/.test(initialHash) ? modYukle("giris").catch(() => {}) : null;
  const { data } = await sb.auth.getSession();
  S.session = data.session;
  if (!S.session || S.recovery) await (girisSoz || modYukle("giris").catch(() => {}));
  const ADM_RE = /^#\/admin(?:$|[/?])/;
  if (S.session && ADM_RE.test(location.hash)) erkenYonetim();
  if (S.session) await loadBen();
  if (!S.ben?.admin || !ADM_RE.test(location.hash)) ERKEN.clear(); // yönetici değil ya da app_ben beklenirken rotadan çıkıldı: bayat söz kalmasın
  if (/access_token|error_description|[?#&]type=/.test(initialHash))
    history.replaceState(null, "", location.pathname + location.search + "#/" + (S.recovery && S.session ? "yeni-sifre" : S.session ? sonraki() : "giris"));
  window.addEventListener("hashchange", render);
  if (S.session) odemeSonucYakala();
  render();
  // Tur 36 PJ P2-b: süren işlerin yoklaması ilk çizimden sonra boşta başlar (en geç 2 s; mantık aynı, yalnız zamanlama). Ödeme dönüşü yukarıda hemen kalır.
  const isler = () => { for (const k of Object.keys(JOBS)) if (JOBS[k].state === "run") poll(k); else if (S.session && JOBS[k].state === "err" && !JOBS[k].iade) iade(k, JOBS[k]); };
  if (Object.keys(JOBS).length) window.requestIdleCallback ? requestIdleCallback(isler, { timeout: 2000 }) : setTimeout(isler, 300);
}
