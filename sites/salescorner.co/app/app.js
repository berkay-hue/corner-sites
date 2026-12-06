// Sales Corner — SaaS paneli (app.salescorner.co ve salescorner.co/app/)
// Oturum Supabase'de; kota/plan kontrolü sunucuda (Supabase RPC + worker /api/app/*). Bu dosya yalnızca arayüzdür.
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
const MODS = [
  { k: "rakip", ad: "Rakip Analizi", grup: "pazar", ik: "target", kisa: "Rakiplerinizi karşılaştırın, sunumunu alın", d: "Rakip sitelerinizi tarar, güçlü/zayıf yönleri karşılaştırır ve hazır bir sunum çıkarır." },
  { k: "seo", ad: "SEO Analizi", grup: "pazar", ik: "trend", kisa: "Puan, eksikler ve içerik önerisi", d: "SEO puanı, eksikler, anahtar kelime hacimleri ve hazır içerik önerisi." },
  { k: "takip", ad: "Rakip Radarı", grup: "pazar", ik: "radar", kisa: "Haftalık rakip takibi: blog, RSS, LinkedIn", d: "Rakiplerinizin blog, RSS ve LinkedIn paylaşımlarını firma firma haftalık izler; özet ve aksiyon önerisi e-postanıza gelir." },
  { k: "sekans", ad: "Mesaj Sekansı", grup: "gorusme", ik: "pen", kisa: "Cold call senaryosu ve LinkedIn mesajları", d: "Firmanız için cold call senaryosu ve LinkedIn mesaj sekansı yazar." },
  { k: "briefing", ad: "Toplantı Hazırlığı", grup: "gorusme", ik: "clip", kisa: "Görüşme öncesi briefing ve fırsat puanı", d: "Görüşme öncesi firma ve kişi araştırması, fırsat puanı ve briefing sunumu." },
  { k: "fireflies", ad: "Görüşme Analizi", grup: "gorusme", ik: "mic", kisa: "Fireflies kayıtlarına satış koçu gözüyle puan", d: "Fireflies kayıtlarınızı satış koçu gözüyle puanlar; itirazlar, BANT ve takip e-postası." },
];
const MOD = Object.fromEntries(MODS.map(m => [m.k, m]));
// Modül dışı sayfa/plan adları da tek kaynaktan: menü, başlık, plan kartı ve SSS aynı adı kullanır.
// Plan eylemi tek adla: birincil "Plan seç" (deneme/süre doldu), ikincil "Planı değiştir" (ücretli plan); plan kartında
// abonelik yoksa "Bu planı seç", abonelik varsa "Plan değişikliği iste" (aktif abonelikte yeni ödeme alınmaz, talep ekibe gider).
const AD_EK = { panel: "Genel bakış", ozel: "Özel Çözümler", klasor: "Klasör", fiyatlar: "Planlar ve fiyatlar", hesap: "Hesabım", admin: "Yönetim",
  planSec: "Plan seç", planDegis: "Planı değiştir", planBuSec: "Bu planı seç", planIste: "Plan değişikliği iste" };
// T13 P2: araç başına tek ad (MODS.ad); menü, h1, kırıntı, sekme başlığı, sonuç başlığı ve paylaşım başlığı yalnız mad(k)'dan okunur.
const mad = k => MOD[k]?.ad || AD_EK[k] || "";
// T16 P3: sunucudaki eski kayıt başlıkları ("Rakip takip özeti …") araç adıyla gösterilir (K6 tek ad); kayıt değişmez
const kAd = (m, b) => { b = String(b || ""); return m === "takip" ? b.replace(/^Rakip tak(?:ip|ibi)(?=[\s:—-]|$)/i, mad("takip")) : b; };
// T14 P2: "Panele git" yerine kök sayfanın menüdeki adı (ek uyumu gerektirmeyen kalıp)
const panelGit = () => `${esc(mad("panel"))} sayfasına git`;
// Plan adı sunucudan gelir; "ozel" planı panelde menüdeki adla gösterilir (sunucu adı değişmez).
const planAdi = (kod, ad) => (kod === "ozel" ? mad("ozel") : ad || kod || ""); // arayüzde görünen araç adı
// İki grup, üçer araç: pazarı ve rakipleri izleyen araçlar / satış görüşmesinin öncesi ve sonrası.
const GRUP = { pazar: "Pazar ve rakipler", gorusme: "Satış görüşmeleri" };
// T14 P2: menü bilgi mimarisi — araç grupları, ardından hizmet, hesap ve (yalnız yöneticide) yönetici grubu; her grup başlıklı.
// T16 P3: tek öğeli gruplar (Hizmetler · Yönetici) kalktı; Özel Çözümler ve Yönetim hesap grubunda
const NAV_H = { ...GRUP, hesap: "Hesap ve hizmetler" };
const navGrupH = g => `<div class="nav-h">${esc(NAV_H[g])}</div>`;
const STEPS = {
  rakip: ["Siteler taranıyor", "Rakipler analiz ediliyor", "Karşılaştırma yapılıyor", "Sunum hazırlanıyor"],
  sekans: ["Kaynak inceleniyor", "Alıcı profili çıkarılıyor", "Cold call senaryosu yazılıyor", "LinkedIn mesajları yazılıyor", "Sunum hazırlanıyor"],
  seo: ["Sayfa indiriliyor", "Başlık ve meta etiketleri inceleniyor", "Anahtar kelimeler çıkarılıyor", "İçerik önerisi yazılıyor"],
  briefing: ["Firma araştırılıyor", "Kişi profili inceleniyor", "Satış fırsatı puanlanıyor", "Briefing sunumu hazırlanıyor"],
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
const fmtN = n => new Intl.NumberFormat("tr-TR").format(n);
const fmtD = d => (d ? new Date(d).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }) : "—");
const fmtDT = d => (d ? new Date(d).toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).replace(/ (\d{1,2}:\d{2})$/, "\u00a0$1") : "—"); // T16 P2: saat tarihten ayrı satıra düşmez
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
const htmlYaz = (el, html, yer) => { if (el) el[HTML_YER[yer] || "replaceChildren"](htmlParca(html)); };
const htmlEkle = (el, yer, html) => htmlYaz(el, html, yer);
// Alan düzeyi doğrulama: hatalı alan aria-invalid alır, iletisi alanın altında durur (aria-describedby);
// kullanıcı alanı değiştirince ileti kalkar. alanHatalari() ilk hatalı alana odaklanır.
const alanHataId = el => `${el.id || el.name || "alan"}-hata`;
function alanTemizle(el) {
  const id = alanHataId(el);
  document.getElementById(id)?.remove();
  el.removeAttribute("aria-invalid"); delete el.dataset.alanHata;
  const db = (el.getAttribute("aria-describedby") || "").split(/\s+/).filter(x => x && x !== id);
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
function hataBildir(e, o = {}) {
  const h = typeof e === "string" ? { t: e, kod: "", tekrar: true } : hataMetni(e, o.yedek);
  if (o.metin) h.t = o.metin; // bağlama özel metin; kod yine gösterilir
  const el = document.getElementById("toast-hata");
  if (!el) return h;
  const ae = document.activeElement;
  HATA = { tekrar: typeof o.tekrar === "function" && h.tekrar ? o.tekrar : null, odak: ae && ae !== document.body && !el.contains(ae) ? ae : (HATA && HATA.odak) || null };
  el.className = "toast err on";
  // o.baslik: hangi işlemin başarısız olduğu ("Kayıt silinemedi.") nedenin önüne yazılır; neden zaten aynıysa tekrarlanmaz
  const bas = o.baslik && !String(h.t).startsWith(o.baslik) ? `<b>${esc(o.baslik)}</b> ` : "";
  htmlYaz(el, `${ic("alert", 16)}<span class="toast-m">${bas}${esc(h.t)}${h.kod ? `<small class="toast-k">Kod: ${esc(h.kod)}</small>` : ""}</span>`
    + (HATA.tekrar ? `<button type="button" class="toast-b" data-hata-tekrar>${ic("refresh", 16)}Tekrar dene</button>` : "")
    + `<button type="button" class="toast-x" data-hata-kapat aria-label="Bildirimi kapat" title="Kapat">${ic("x", 16)}</button>`);
  return h;
}
function hataKapat(odakla) {
  const el = document.getElementById("toast-hata"), h = HATA;
  if (!el || !el.classList.contains("on")) return;
  const icerde = el.contains(document.activeElement);
  el.className = "toast err"; el.replaceChildren(); HATA = null;
  if ((odakla || icerde) && h && h.odak && h.odak.isConnected) h.odak.focus();
}
// Geri alınabilir işlem bildirimi (#toast-eylem): "… silindi" + [Geri al]. Süre (~6 sn) bitince, başka bir geri alınabilir
// işlem başlayınca ya da sayfadan çıkarken (pagehide) işlem sunucuya gönderilir. Fare üstündeyken / odak içindeyken süre durur (WCAG 2.2.1).
let GERI = null;
function geriAlBildir(metin, { geriAl, bitir, sure = 6000 }) {
  geriAlBitir();
  const el = document.getElementById("toast-eylem");
  const g = GERI = { geriAl, bitir, kalan: sure, bas: 0, t: 0 };
  el.className = "toast on";
  htmlYaz(el, `${ic("check", 16)}<span class="toast-m">${esc(metin)}</span><button type="button" class="toast-b" data-geri-al>${ic("undo", 16)}Geri al</button>`);
  geriSay(g);
}
function geriSay(g) { if (!g || GERI !== g || g.t) return; g.bas = Date.now(); g.t = setTimeout(() => geriAlBitir(), Math.max(0, g.kalan)); }
function geriDur(g) { if (!g || GERI !== g || !g.t) return; clearTimeout(g.t); g.t = 0; g.kalan -= Date.now() - g.bas; }
function geriKapat() { const el = document.getElementById("toast-eylem"); if (el) { el.className = "toast"; el.replaceChildren(); } }
function geriAlBitir(acil) { const g = GERI; if (!g) return; GERI = null; clearTimeout(g.t); geriKapat(); g.bitir(!!acil); }
function geriAlIptal() { const g = GERI; if (!g) return; GERI = null; clearTimeout(g.t); geriKapat(); g.geriAl(); }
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
    });
    const ey = document.getElementById("toast-eylem");
    ey.addEventListener("mouseenter", () => geriDur(GERI));
    ey.addEventListener("mouseleave", () => { if (!ey.contains(document.activeElement)) geriSay(GERI); });
    ey.addEventListener("focusin", () => geriDur(GERI));
    ey.addEventListener("focusout", e => { if (!ey.contains(e.relatedTarget) && !ey.matches(":hover")) geriSay(GERI); });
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
new MutationObserver(ms => { for (const m of ms) m.addedNodes.forEach(sayacBoya); }).observe(document.body, { childList: true, subtree: true });
// rol verilmezse hata role=alert (kullanıcının başlattığı işlem); kendiliğinden yüklenen içerikte "status" verilir
const msg = (kind, html, rol) => `<div class="msg ${kind}" role="${rol || (kind === "err" ? "alert" : "status")}">${html}</div>`;
function setMsg(id, kind, html) { const el = document.getElementById(id); if (el) htmlYaz(el, html ? msg(kind, html) : ""); }
// Yükleniyor iskeleti: listenin satır ölçüsünde n satır (.isk-row = .rw ölçüsü; yükseklik değişmez, CLS yok).
// o.s: ikonsuz kısa satır (.rw.s), o.sr: ekran okuyucu metni, o.cls: ek sınıf (bağlama göre çerçeve).
function sk(n = 3, o = {}) {
  const sat = `<div class="isk-row${o.s ? " s" : ""}">${o.s ? "" : '<i class="isk-i"></i>'}<span class="isk-b"><i class="isk-l"></i><i class="isk-l k"></i></span></div>`;
  return `<div class="isk${o.cls ? " " + o.cls : ""}" role="status" aria-busy="true"><span class="sr">${esc(o.sr || "Yükleniyor…")}</span><div class="isk-rows" aria-hidden="true">${sat.repeat(Math.max(1, n))}</div></div>`;
}
// Metin iskeleti (açılan çıktı gövdesi): paragraf çubukları
const skMetin = (sr, n = 4) => `<div class="isk isk-p" role="status" aria-busy="true"><span class="sr">${esc(sr || "Yükleniyor…")}</span><span class="isk-b" aria-hidden="true">${'<i class="isk-l"></i>'.repeat(n)}</span></div>`;
// Tek hata deseni: başlık + açıklama (hataMetni'nden geçmiş ya da sabit metin) + "Tekrar dene" (+ gerekirse Destek).
// Kullanıcının başlattığı işlemde role=alert; liste yüklemelerinde role=status (sessiz duyuru).
const DESTEK = "/iletisim#form";
// ek: güvenli (uygulamanın ürettiği) ek eylem HTML'i, ör. planCta().
// T14 P1: kod verilirse (hataMetni(e).kod: HTTP durumu ya da veritabanı kodu) kutuda "Kod:" satırı; bildirim (#toast-hata) ile aynı biçim
function hataKutu({ baslik = "Yüklenemedi", metin = "", yenile = "", destek = false, alert = false, cls = "", ek = "", kod = "" } = {}) {
  return `<div class="hk${cls ? " " + cls : ""}" role="${alert ? "alert" : "status"}"><span class="hk-i" aria-hidden="true">${ic("alert", 16)}</span><div class="hk-b"><b class="hk-t">${esc(baslik)}</b>${metin ? `<p>${esc(metin)}</p>` : ""}${kod ? `<small class="hk-kod">Kod: ${esc(kod)}</small>` : ""}<div class="hk-a">${yenile ? `<button type="button" class="btn btn-g btn-s" ${yenile}>${ic("refresh", 16)}Tekrar dene</button>` : ""}${ek}${destek ? `<a class="linkbtn" href="${DESTEK}">Destek</a>` : ""}</div></div></div>`;
}
// Meşgul düğme: özgün etiket kalır (ilk ikonun yerine dönen gösterge), aria-busy + aria-disabled; odak düğmede kalır.
// İlerleme metni (label) ekran okuyucuya #sr-durum canlı bölgesinden duyurulur. Çift tıklama / Enter / Space aşağıdaki
// yakalama dinleyicisiyle engellenir (disabled kullanılmaz: odak kaybolmasın).
function busy(btn, on, label) {
  if (!btn) return;
  if (on) {
    if (btn.getAttribute("aria-busy") === "true") return;
    btn.dataset.l = btn.innerHTML;
    const ico = btn.querySelector("svg.ico");
    const sp = document.createElement("span"); sp.className = "spin s"; sp.setAttribute("aria-hidden", "true");
    if (ico) ico.replaceWith(sp); else btn.prepend(sp);
    btn.setAttribute("aria-busy", "true"); btn.setAttribute("aria-disabled", "true");
    srDuyur(label && /[^.…\s]/.test(label) ? label : "Lütfen bekleyin…");
  } else {
    btn.removeAttribute("aria-busy"); btn.removeAttribute("aria-disabled"); btn.disabled = false;
    if (btn.dataset.l) { htmlYaz(btn, btn.dataset.l); delete btn.dataset.l; }
  }
}
function srDuyur(t) { const el = document.getElementById("sr-durum"); if (!el) return; el.textContent = ""; setTimeout(() => { el.textContent = t; }, 30); }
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
  [/rate limit|too many|for security purposes|over_email_send/i, "Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar deneyin."],
  [/invalid.*email|unable to validate email|email address.*invalid/i, "Geçerli bir e-posta adresi girin."],
  [/expired|invalid.*(link|token|flow)|otp/i, "Bağlantının süresi dolmuş ya da geçersiz. Lütfen yeniden isteyin."],
  [/failed to fetch|networkerror|load failed|network request failed/i, "Bağlantı kurulamadı. İnternet bağlantınızı kontrol edip tekrar deneyin."],
  [/jwt|not authenticated|oturum yok|auth session missing/i, "Oturumunuzun süresi doldu. Devam etmek için yeniden giriş yapın."],
  [/geçersiz anahtar/i, "Anahtar 10–300 karakter olmalı."],
  [/kullanıcı bulunamadı/i, "Bu e-posta ile kayıtlı kullanıcı yok. Önce kişinin kayıt olması gerekir."],
  [/yetki yok/i, "Bu işlem için yetkiniz yok. Erişim gerekiyorsa hesap yöneticinize yazın."],
  [/pro_gerekli/i, "Kendi logonuzu eklemek Profesyonel ve üstü planlarda var."],
  [/gecersiz_logo/i, "Logo okunamadı ya da çok büyük. Daha küçük bir PNG/JPG deneyin."],
  [/gecersiz_oran/i, "Logo çok ince ya da çok uzun. Daha dengeli oranlı bir logo deneyin."],
];
const BAGLANTI_YOK = "Bağlantı kurulamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.";
function hataMetni(e, yedek) {
  const m = hataIzi(e, "message", "error_description", "msg", "error");
  const c = String((e && e.code) || ""), st = Number(e && e.status) || 0, ad = String((e && e.name) || "");
  if (e) console.warn("[salescorner] hata", c || st || ad || "-", m);
  const kod = st >= 400 ? String(st) : /^(PGRST\d+|[0-9A-Z]{5})$/.test(c) ? c : "";
  const r = (t, tekrar = true) => ({ t, kod, tekrar });
  for (const [rx, t] of TR_HARITA) if (rx.test(m)) return r(t, !/^(Hesabınız|Bu ağdan|E-posta ya da|Bu işlem için)/.test(t));
  if (navigator.onLine === false || (ad === "TypeError" && !st)) return r(BAGLANTI_YOK);
  if (ad === "AbortError" || /timed? ?out/i.test(m)) return r("İstek zaman aşımına uğradı. Bağlantınızı kontrol edip tekrar deneyin.");
  if (st === 401 || c === "28000" || c === "PGRST301") return r("Oturumunuzun süresi doldu. Devam etmek için yeniden giriş yapın.", false);
  // Sunucunun Türkçe iş kuralı iletisi (ham değilse) en özel açıklamadır
  if (m && !HAM.test(m) && /[çğıöşüÇĞİÖŞÜ]/.test(m)) return r(m);
  if (st === 403 || c === "42501") return r("Bu işlem için yetkiniz yok. Erişim gerekiyorsa hesap yöneticinize yazın.", false);
  if (st === 404 || c === "P0002") return r("Kayıt bulunamadı. Silinmiş ya da taşınmış olabilir; liste yenilendi.", false);
  if (st === 409 || c === "23505") return r("Bu kayıt başka bir yerde değişti. Sayfayı yenileyip tekrar deneyin.");
  // 422/doğrulama: tekrar denemekle düzelmez; "Biraz sonra tekrar deneyin" diyen yedek metin burada kullanılmaz (T14 P1)
  if (st === 400 || st === 422 || c === "22023" || c === "23514") return r(yedek && !/sonra tekrar/i.test(yedek) ? yedek : yedek ? "Sunucu bu isteği geçersiz buldu. Sayfayı yenileyip bilgileri kontrol edin; sürerse destekle iletişime geçin." : "Bazı alanlar eksik ya da hatalı. İşaretli alanları düzeltip tekrar deneyin.", false);
  if (st === 429 || c === "54000") return r("Çok sık denendi. Bir dakika bekleyip tekrar deneyin.");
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
  catch (e) { o.err = trErr(e); o.kod = hataMetni(e).kod || ""; o.v = null; }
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
    if (yaziSay === y) return render();
    const el = document.getElementById("firma");
    if (sayfa === "hesap" && el && S.ben) { htmlYaz(el, firmaBolum(S.ben), "dis"); bindFirma(); }
  });
}
async function loadBen() {
  try { S.ben = await rpc("app_ben"); S.benErr = ""; S.setupErr = false; }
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
function formDoldur(k, v, n = 0) {
  const f = document.getElementById("f");
  if (route !== k) return;
  if (!f) { if (n < 30) requestAnimationFrame(() => formDoldur(k, v, n + 1)); return; }
  for (const [id, d] of Object.entries(v)) {
    const x = f.querySelector("#" + CSS.escape(id));
    if (!x) continue;
    if (typeof d === "boolean") x.checked = d; else x.value = d;
    x.dispatchEvent(new Event("input", { bubbles: true }));
  }
  f.querySelector("[type=submit]")?.focus();
}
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
    .catch(err => { console.warn("Geçmiş alınamadı", err); const h = hataMetni(err, "Bağlantınızı kontrol edip yeniden deneyin."); c.err = true; c.t = h.t; c.kod = h.kod; return c; });
  return c.p;
}
function gecmisKutu(k) {
  const v = k === "takip" && GM_TK ? `<div class="gm-v">
    <div class="gm-vh"><span class="rw-b"><span class="rw-t">${esc(kAd("takip", GM_TK.baslik) || mad("takip"))}</span><span class="rw-m">${esc(fmtDT(GM_TK.olusturma))}</span></span><button type="button" class="btn btn-g btn-s" data-gecmis-kapat>Kapat</button></div>
    ${tkSonuc(GM_TK.veri)}</div>` : "";
  return `<section class="card pc gm" id="gecmis" data-gm="${esc(k)}" aria-labelledby="gm-t">
    <div class="pc-h"><h3 id="gm-t">Son çalışmalar</h3><button type="button" class="iconbtn" data-gecmis-yenile="${esc(k)}" aria-label="Son çalışmaları yenile" title="Yenile">${ic("refresh", 16)}</button></div>
    <div data-gm-list>${gmListeHtml(k, GECMIS[k])}</div>${v}</section>`;
}
function gmListeHtml(k, c) {
  if (!c || (!c.list && !c.err)) return sk(3, { s: true, sr: "Son çalışmalar yükleniyor…" });
  if (c.err) return hataKutu({ baslik: "Son çalışmalar yüklenemedi", metin: c.t || "Bağlantınızı kontrol edip yeniden deneyin.", kod: c.kod, yenile: `data-gecmis-yenile="${esc(k)}"`, cls: "pc-hk" });
  // T16 P3 · boş durum = metin + 1 eylem: araç açıksa forma götürür; kilitliyse tek yükseltme yolu (ekip üyesinde Genel bakış)
  if (!c.list.length) {
    const d = durum(k), ey = d.ok ? `<button type="button" class="linkbtn" data-git="f">İlk çalışmayı başlat</button>` : planCta("linkbtn") || `<a class="linkbtn" href="#/panel">Genel bakışa dön</a>`;
    return `<p class="hint pc-n"><span>${d.ok ? "Henüz çalışma yok; bu aracı çalıştırdığınızda sonuçlar burada listelenir." : "Henüz çalışma yok."}</span>${ey}</p>`;
  }
  const acik = k === "takip" ? GM_TK && GM_TK.id : JOBS[k]?.gecmis && JOBS[k].gecmisId;
  return `<div class="rows gm-l">${c.list.slice(0, 30).map(x => {
    const on = acik != null && String(acik) === String(x.id);
    return `<button type="button" class="rw s" data-gecmis-ac="${esc(x.id)}" data-gecmis-mod="${esc(x.modul)}"${on ? ' aria-current="true"' : ""}><span class="rw-b"><span class="rw-t">${esc(kAd(x.modul, x.baslik) || "Çalışma")}</span><span class="rw-m">${esc(fmtDT(x.olusturma))}</span></span>${on ? `<span class="pill">Açık</span>` : ""}</button>`;
  }).join("")}</div><p class="hint pc-n">Son 3 günün çalışmaları listelenir.</p>`;
}
async function gecmisYukle(k) {
  const box = document.getElementById("gecmis");
  if (!box || box.dataset.gm !== k) return;
  const c = await gecmisListe(k);
  if (route !== k || GECMIS[k] !== c || document.getElementById("gecmis") !== box) return;
  const el = box.querySelector("[data-gm-list]");
  if (el) htmlYaz(el, gmListeHtml(k, c));
  // İş yokken son kayıt kendiliğinden açılır (sayfa başına bir kez; "Yeni çalışma" sonrası açılmaz)
  if (!c.err && c.list.length && !GM_OTO[k] && !JOBS[k] && k !== "takip" && !(k === "briefing" && BRF_SEKME === "toplu")) {
    GM_OTO[k] = true;
    gecmisAc(k, c.list[0].id, { oto: true });
  }
}
async function gecmisAc(k, id, o = {}) {
  if (!GM_MODS.has(k) || id == null || id === "") return;
  if (JOBS[k]?.state === "run") { if (!o.oto) toast("Süren çalışma bitince geçmişi açabilirsiniz."); return; }
  const x = [...(GECMIS[k]?.list || []), ...(GECMIS["*"]?.list || [])].find(y => String(y.id) === String(id));
  const from = route, uid = gmUid(), tok = {};
  GM_ACILIYOR[k] = tok;
  busy(o.btn, true, "Açılıyor…");
  let v = null;
  try { v = await gmRpc("app_gecmis_getir", { p_id: x ? x.id : id }); } catch (err) { console.warn("Geçmiş kaydı alınamadı", err); v = undefined; }
  if (o.btn && o.btn.isConnected) busy(o.btn, false);
  if (GM_ACILIYOR[k] !== tok || GM_UID !== uid || route !== from) return;
  delete GM_ACILIYOR[k];
  if (!v || typeof v !== "object" || v.modul !== k || v.veri == null) {
    if (!o.oto) toast(v === undefined ? "Kayıt şu an açılamadı. Lütfen tekrar deneyin." : "Bu kayıt artık yok; son 3 günün dışında kalmış olabilir.", "err");
    if (v !== undefined) { delete GECMIS[k]; delete GECMIS["*"]; if (route === k) gecmisYukle(k); else if (route === "panel") panelGecmis(); }
    return;
  }
  // Beklerken kullanıcı yeni bir çalışma başlattıysa ekrandaki iş ezilmez
  if (JOBS[k] && (o.oto || JOBS[k].state === "run")) return;
  GM_OTO[k] = true;
  if (k === "takip") GM_TK = { id: v.id, baslik: v.baslik, olusturma: v.olusturma, veri: v.veri };
  else {
    if (k === "briefing" && BRF_SEKME === "toplu") { BRF_SEKME = "tek"; store.set("brf_sekme", "tek"); }
    JOBS[k] = { state: "done", res: v.veri, title: v.baslik, gecmis: true, gecmisId: v.id, t0: Date.parse(v.olusturma) || Date.now(), kaydedildi: true };
    saveJobs();
  }
  if (from !== k) return go(k);
  render();
  if (!o.oto) document.getElementById(k === "takip" ? "gecmis" : "out")?.scrollIntoView({ block: "start", behavior: "smooth" });
}
// Panel "Son çalışmalar" kartının içi: hesaptaki son 3 gün; alınamazsa bu cihazdaki kısa liste gösterilir
const pgSatir = (k, baslik, at) => `<span class="rw-i" aria-hidden="true">${ic(MOD[k]?.ik || "file", 16)}</span><span class="rw-b"><span class="rw-t">${esc(baslik)}</span><span class="rw-m">${MOD[k] ? `${esc(mad(k))} · ` : ""}${esc(fmtDT(at))}</span></span>`;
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
      : hataKutu({ baslik: "Son çalışmalar yüklenemedi", metin: c.t || "Bağlantınızı kontrol edip yeniden deneyin.", kod: c.kod, yenile: `data-gecmis-yenile="*"`, cls: "pc-hk" });
  }
  return c.list.length ? `<div class="rows">${c.list.slice(0, pgSinir()).map(x => `<button type="button" class="rw" data-gecmis-ac="${esc(x.id)}" data-gecmis-mod="${esc(x.modul)}">${pgSatir(x.modul, kAd(x.modul, x.baslik) || "Çalışma", x.olusturma)}</button>`).join("")}</div><p class="hint pc-n">Son 3 günün çalışmaları listelenir.</p>`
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
  htmlYaz(box, panelGecmisHtml(c));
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
async function startAsync(k, body, title) {
  const res = await api("/api/app/" + k, body);
  if (!res.success) return res;
  applyKota(k, res.kota);
  const id = res.sonuc && res.sonuc.executionId;
  if (!id) return { success: false, message: "İşlem başlatılamadı, lütfen tekrar deneyin." };
  JOBS[k] = { id, t0: Date.now(), title, state: "run", prog: 2, step: "" };
  saveJobs(); poll(k);
  return res;
}
async function startSync(k, path, body, title, onDone) {
  const job = (JOBS[k] = { sync: true, t0: Date.now(), title, state: "run" });
  render();
  const res = await api(path, body);
  if (JOBS[k] !== job) return;
  if (res.success) {
    applyKota(k, res.kota);
    job.state = "done"; job.res = res;
    if (onDone) onDone(res);
    const { kota, ...veri } = res;
    gecmisKaydet(k, job, veri);
    toast(`${mad(k)} hazır ✓`);
  } else { job.state = "err"; job.err = res.message; job.neden = res.neden; }
  if (route === k || $app.querySelector(".shell")) render();
}
// Saniyelik sayaç: süren işin geçen süresi, ilerleme çubuğu ve adımları (DOM yeniden çizilmez)
setInterval(() => {
  const j = JOBS[route];
  if (!j || j.state !== "run") return;
  const out = document.getElementById("out");
  if (!out) return;
  const { el, pct, idx } = isAdim(route, j);
  const t = out.querySelector("[data-el]"); if (t) t.textContent = mmss(el);
  const b = out.querySelector("[data-bar]"); if (b) { b.dataset.pct = Math.max(3, pct).toFixed(1); sayacBoya(b); }
  out.querySelectorAll(".steps li").forEach((li, i) => { li.className = i < idx ? "done" : i === idx ? "on" : ""; });
}, 1000);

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
  route = n;
  { const ta = barAd(n); document.title = (ta ? ta + " · " : "") + "Sales Corner"; } // ilk yükleme/hata sayfası dahil her çizimde: menü = h1 = konum = sekme adı
  if (!AUTH_ROUTES.has(n) && !S.ben) return errorPage();
  // T14 P1: yetkisiz rota sessizce Genel bakış'a atılmaz; tasarlanmış "yetki yok" ekranı (URL aynı kalır, geri tuşu çalışır)
  if (n === "admin" && !S.ben.admin) izinYok(n);
  else PAGES[n]();
  sayacBoya($app);
  sekmeKlavye($app);
  // İlk tam çizim ölçüsü (harness console.json → sure.panelHazir); yalnız bir kez işaretlenir
  if (!performance.getEntriesByName("panel-hazir").length) performance.mark("panel-hazir");
  if (changed) { window.scrollTo(0, 0); const gw = $app.querySelector(".main>.wrap"); if (gw) gw.classList.add("gir"); }
}
// Yetki yok: ikon + başlık + ne olduğu + dönüş eylemi. Rol bilgisi sunucudan (S.ben.admin); burada yalnız gösterim, yetki sunucuda denetlenir.
function izinYok(n) {
  shell(`<section class="card izin-yok" aria-labelledby="iy-t"><div class="big" aria-hidden="true">${ic("lock", 20)}</div>
    <h2 id="iy-t">Bu sayfayı görme yetkiniz yok</h2>
    <p>${esc(mad(n) || "Bu sayfa")} yalnız Sales Corner yöneticilerine açık. Hesabınızın verileri ve araçlarınız etkilenmedi; Genel bakış'tan devam edebilirsiniz.</p>
    <div class="iy-a"><a class="btn btn-p" href="#/panel">Genel bakış'a dön</a></div></section>`);
  srDuyur("Bu sayfayı görme yetkiniz yok.");
}
const TITLES = { giris: "Giriş", kayit: "Kayıt ol", sifre: "Şifre sıfırlama", "yeni-sifre": "Yeni şifre", panel: "Genel bakış", ...Object.fromEntries(MODS.map(m => [m.k, mad(m.k)])), fiyatlar: mad("fiyatlar"), hesap: mad("hesap"), admin: mad("admin"), ozel: mad("ozel"), davet: "Ekip daveti", klasor: mad("klasor") };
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
const ygSik = () => !!window.__scYogunluk?.sikMi?.();
const ygKaydet = sik => { window.__scYogunluk?.kaydet?.(sik); yogunlukEsitle(); };
function yogunlukSeg(etiket) {
  if (!window.__scYogunluk) return "";
  const v = ygSik() ? "sik" : "rahat";
  return `<div class="seg ck-seg ck-seg--tam tema-seg yg-seg" role="radiogroup" aria-labelledby="${etiket}">${YOGUNLUK.map(([k, ad, i]) => `<button type="button" role="radio" data-yg="${k}" aria-checked="${k === v}" tabindex="${k === v ? 0 : -1}"><span aria-hidden="true">${ic(i, 16)}</span><span>${ad}</span></button>`).join("")}</div>`;
}
function yogunlukEsitle() {
  const v = ygSik() ? "sik" : "rahat";
  document.querySelectorAll("button[data-yg]").forEach(b => { const s = b.dataset.yg === v; b.setAttribute("aria-checked", String(s)); b.tabIndex = s ? 0 : -1; });
}
window.addEventListener("sc-yogunluk", yogunlukEsitle);
// Hesap menüsündeki Tema + Yoğunluk bölümü (kabuk ve hata kabuğu aynı parçayı kullanır)
const menuGorunum = () => (window.__scTema ? `<div class="menu-tema"><div class="menu-h" id="ben-tema">Tema</div>${temaSeg("ben-tema")}</div>` : "")
  + (window.__scYogunluk ? `<div class="menu-tema"><div class="menu-h" id="ben-yg">Yoğunluk</div>${yogunlukSeg("ben-yg")}</div>` : "")
  + (window.__scTema || window.__scYogunluk ? `<div class="menu-sep"></div>` : "");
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
new MutationObserver(() => { if (document.hidden) birincilIsaretle(); else if (!birincilKare) birincilKare = requestAnimationFrame(birincilIsaretle); }).observe($app, { childList: true, subtree: true });
// ---------- Sol menü daraltma (ikon modu) ----------
// Durum boot.js'te (localStorage sc_menu = dar → html[data-menu=dar], ilk boyamadan önce). Yalnız ≥1280'de etkili;
// 861–1279 ray ve ≤860 çekmecede düğme gizli, öznitelik yok sayılır (CSS). Geçişte yeniden çizim yok: öznitelik + düğme eşitlenir.
const menuDar = () => !!window.__scMenu?.darMi?.();
const DAR_GENIS = "(min-width:1280px)";
const darMetin = dar => dar ? ["Menüyü genişlet", "Menüyü genişlet · Kısayol: ["] : ["Menüyü daralt", "Menüyü daralt · Kısayol: ["];
const darIc = dar => `<span class="ni" aria-hidden="true">${ic(dar ? "panelAc" : "panelKapa", 20)}</span><span class="lb">${darMetin(dar)[0]}</span><kbd class="dar-k" aria-hidden="true">[</kbd>`;
function darBtn() {
  if (!window.__scMenu) return "";
  const dar = menuDar(), [ad, ipucu] = darMetin(dar);
  // aria-expanded yok: menü her iki durumda da görünür (yalnız genişlik değişir); durum değişen eylem adında ("daralt"/"genişlet").
  // Enter/Space yerel <button> tıklaması; kit tetik sözleşmesi (Enter = açılır) daraltmaya uygulanmaz.
  return `<button class="side-dar" type="button" data-dar aria-controls="side" aria-keyshortcuts="[" aria-label="${ad}" title="${ipucu}">${darIc(dar)}</button>`;
}
function darEsitle() {
  const dar = menuDar(), [ad, ipucu] = darMetin(dar);
  document.querySelectorAll("button[data-dar]").forEach(b => { b.setAttribute("aria-label", ad); b.title = ipucu; htmlYaz(b, darIc(dar)); });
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
let PAL = { liste: [], sec: 0, geri: null };
const palNorm = s => String(s || "").toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i");
function palOgeler() {
  const b = S.ben || {}, r = (k, ad, i, d) => ({ t: "rota", k, ad, i, d, git: () => go(k) });
  const o = [r("panel", mad("panel"), "home"), r("klasor", klasorAd(), "folder")];
  for (const m of MODS) o.push(r(m.k, mad(m.k), m.ik, m.kisa || ""));
  o.push(r("hesap", mad("hesap"), "user"), r("fiyatlar", mad("fiyatlar"), "card"), r("ozel", mad("ozel"), "zap"));
  if (b.admin) o.push(r("admin", mad("admin"), "shield"));
  if (window.__scTema) for (const [k, ad, i] of TEMALAR) o.push({ t: "eylem", k: "tema-" + k, ad: `Tema: ${ad}`, i, git: () => { ckTema.kaydet(k); temaEsitle(); } });
  if (window.__scYogunluk) o.push({ t: "eylem", k: "yogunluk", ad: ygSik() ? "Rahat görünüm" : "Yoğun görünüm", i: ygSik() ? "ygRahat" : "ygSik", git: () => ygKaydet(!ygSik()) });
  if (window.__scMenu && matchMedia(DAR_GENIS).matches) o.push({ t: "eylem", k: "dar", ad: darMetin(menuDar())[0], i: menuDar() ? "panelAc" : "panelKapa", git: () => menuDarAyarla(!menuDar()) });
  o.push({ t: "eylem", k: "cikis", ad: "Çıkış yap", i: "out", git: () => document.querySelector("#shell [data-logout]")?.click() });
  return o;
}
function palKutu() {
  let d = document.getElementById("pal");
  if (d) return d;
  htmlEkle(document.body, "beforeend", `<dialog class="pal" id="pal" aria-modal="true" aria-labelledby="pal-t">
    <h2 class="sr" id="pal-t">Ara ve git</h2>
    <div class="pal-g"><span class="pal-i" aria-hidden="true">${ic("search", 20)}</span><input id="pal-q" type="text" role="combobox" aria-expanded="true" aria-controls="pal-ls" aria-autocomplete="list" aria-label="Sayfa ya da eylem ara" placeholder="Sayfa ya da eylem ara" autocomplete="off" spellcheck="false" enterkeyhint="go"><kbd class="ck-kbd">Esc</kbd></div>
    <ul class="pal-ls" id="pal-ls" role="listbox" aria-label="Sonuçlar"></ul>
    <p class="pal-bos" id="pal-bos" hidden>Sonuç yok</p>
  </dialog>`);
  d = document.getElementById("pal");
  const q = d.querySelector("#pal-q"), ls = d.querySelector("#pal-ls");
  q.addEventListener("input", () => { PAL.sec = 0; palCiz(); });
  q.addEventListener("keydown", e => {
    const n = PAL.liste.length;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (n) { PAL.sec = (PAL.sec + (e.key === "ArrowDown" ? 1 : -1) + n) % n; palSecGoster(); } }
    else if ((e.key === "Home" || e.key === "End") && e.ctrlKey) { e.preventDefault(); if (n) { PAL.sec = e.key === "Home" ? 0 : n - 1; palSecGoster(); } }
    else if (e.key === "Enter") { e.preventDefault(); palCalistir(PAL.sec); }
    else if (e.key === "Tab") e.preventDefault(); // tek odak durağı: giriş
  });
  ls.addEventListener("mousemove", e => { const li = e.target.closest("[data-i]"); if (li && +li.dataset.i !== PAL.sec) { PAL.sec = +li.dataset.i; palSecGoster(); } });
  ls.addEventListener("mousedown", e => e.preventDefault()); // odak girişte kalsın
  ls.addEventListener("click", e => { const li = e.target.closest("[data-i]"); if (li) palCalistir(+li.dataset.i); });
  d.addEventListener("click", e => { if (e.target === d) palKapat(); }); // perde tıklaması
  // Kapanış olayı sonra gelir: rota değiştiyse render odağı başlığa taşımıştır, ona dokunma.
  d.addEventListener("close", () => { const g = PAL.geri; PAL.geri = null; if (g?.isConnected) g.focus(); else if (!document.activeElement || document.activeElement === document.body) (document.getElementById("bar-t") || document.querySelector("main.main"))?.focus({ preventScroll: true }); });
  return d;
}
function palCiz() {
  const d = document.getElementById("pal"), q = palNorm(d.querySelector("#pal-q").value).trim();
  const tum = palOgeler(), sorgu = q.split(/\s+/).filter(Boolean);
  PAL.liste = sorgu.length ? tum.filter(o => { const h = palNorm(o.ad + " " + (o.d || "")); return sorgu.every(w => h.includes(w)); }) : tum;
  if (PAL.sec >= PAL.liste.length) PAL.sec = 0;
  let onceki = "";
  htmlYaz(d.querySelector("#pal-ls"), PAL.liste.map((o, i) => {
    const bas = o.t !== onceki ? `<li class="pal-h" role="presentation">${o.t === "rota" ? "Sayfalar" : "Eylemler"}</li>` : "";
    onceki = o.t;
    return `${bas}<li class="pal-o" role="option" id="pal-o-${i}" data-i="${i}" aria-selected="${i === PAL.sec}"><span class="pal-oi" aria-hidden="true">${ic(o.i, 16)}</span><span class="pal-ot">${esc(o.ad)}</span>${o.d ? `<span class="pal-od">${esc(o.d)}</span>` : ""}${o.t === "rota" && o.k === route ? `<span class="pal-or">Buradasınız</span>` : ""}</li>`;
  }).join(""));
  d.querySelector("#pal-bos").hidden = PAL.liste.length > 0;
  palSecGoster();
}
function palSecGoster() {
  const d = document.getElementById("pal"), q = d.querySelector("#pal-q");
  d.querySelectorAll(".pal-o").forEach(li => li.setAttribute("aria-selected", String(+li.dataset.i === PAL.sec)));
  const s = PAL.liste.length ? d.querySelector(`#pal-o-${PAL.sec}`) : null;
  if (s) { q.setAttribute("aria-activedescendant", s.id); s.scrollIntoView({ block: "nearest" }); } else q.removeAttribute("aria-activedescendant");
}
function palAc() {
  if (!S.ben || !document.getElementById("shell")) return;
  const d = palKutu();
  if (d.open) return;
  cekmece(false);
  document.querySelectorAll("details.menu[open]").forEach(m => { m.open = false; });
  PAL.geri = document.activeElement && document.activeElement !== document.body ? document.activeElement : document.querySelector("[data-pal]");
  d.querySelector("#pal-q").value = ""; PAL.sec = 0;
  palCiz();
  d.showModal();
  d.querySelector("#pal-q").focus();
}
function palKapat() { const d = document.getElementById("pal"); if (d?.open) d.close(); }
function palCalistir(i) {
  const o = PAL.liste[i];
  if (!o) return;
  if (o.k === "cikis" || o.t === "rota") PAL.geri = null; // sayfa değişir: odak yeni sayfanın başlığına (render) gider
  palKapat();
  o.git();
}
window.addEventListener("sc-menu", darEsitle);
// Giriş sol sütunu: panelin süs amaçlı küçük önizlemesi (yalnız CSS/HTML). Ad ve sayı yok: menü adları mad()'den,
// içerik iskelet çubukları; ekran okuyucudan gizli, tıklanmaz.
const artOnizleme = () => `<div class="art-onz" aria-hidden="true">
  <div class="onz-s"><i class="onz-lg"></i>${MODS.map((m, i) => `<span class="onz-n${i ? "" : " on"}">${ic(m.ik, 16)}<em>${esc(mad(m.k))}</em></span>`).join("")}</div>
  <div class="onz-m"><div class="onz-t"><b>${esc(mad("rakip"))}</b><i></i></div><div class="onz-k"><i></i><i></i><i></i></div><div class="onz-r"><i></i><i></i><i></i><i></i></div></div>
</div>`;
function authLayout(inner) {
  htmlYaz($app, `<div class="auth">
  <aside class="auth-art">
    <a class="brand" href="${SITE}/">${logo()}</a>
    <div class="art-b">
      <p class="art-t">Satışın ağır işini yapay zekâya bırakın.</p>
      <p class="lead">${["rakip", "sekans", "seo", "briefing", "fireflies"].map(k => esc(mad(k))).join(", ")} ve haftalık ${esc(mad("takip"))} tek panelde.</p>
      <ul class="auth-mods" aria-label="Paneldeki araçlar">${MODS.map(m => `<li class="card mod mini"><span class="mi" aria-hidden="true">${ic(m.ik, 20)}</span><b>${esc(mad(m.k))}</b><p><span>${esc(m.kisa)}</span></p></li>`).join("")}</ul>
      ${artOnizleme()}
    </div>
    <small>© ${new Date().getFullYear()} Sales Corner · <a href="${SITE}/kvkk">KVKK</a> · <a href="${SITE}/gizlilik-politikasi">Gizlilik</a> · <a href="${SITE}/cerez-politikasi">Çerez Politikası</a></small>
  </aside>
  <main class="auth-main"><div class="auth-card">
    <a class="brand" href="${SITE}/">${logo()}</a>
    <p class="auth-lead">Satışın ağır işini yapay zekâya bırakın.</p>
    <ul class="auth-pills" aria-label="Paneldeki araçlar">${MODS.map(m => `<li>${ic(m.ik, 16)}<span>${esc(mad(m.k))}</span></li>`).join("")}</ul>
    ${inner}
    <p class="auth-legal"><a href="${SITE}/kvkk">KVKK</a> · <a href="${SITE}/gizlilik-politikasi">Gizlilik</a> · <a href="${SITE}/cerez-politikasi">Çerez Politikası</a></p>
  </div></main>
</div>`);
}
const tabs = on => `<nav class="tabs" aria-label="Giriş ya da kayıt"><button type="button"${on === "giris" ? ' aria-current="page"' : ""} data-go="giris">Giriş yap</button><button type="button"${on === "kayit" ? ' aria-current="page"' : ""} data-go="kayit">Ücretsiz dene</button></nav>`;
const pwField = (id, label, ac, extra = "", ipucu = "") => `<div class="f"><label for="${id}">${label}</label><div class="pw"><input class="in" id="${id}" type="password" autocomplete="${ac}" required ${extra}${ipucu ? ` aria-describedby="${id}-h"` : ""}><button type="button" data-eye="${id}" aria-label="Şifreyi göster">Göster</button></div>${ipucu ? `<p class="hint" id="${id}-h">${ipucu}</p>` : ""}</div>`;
const redirectTo = () => location.origin + location.pathname;
const davetNot = t => (davetBekleyen() ? `<div class="trial-note">${ic("mail", 16)}<span>${t}</span></div>` : "");

function pageGiris() {
  authLayout(`<h1>Tekrar hoş geldiniz</h1><p class="sub">Hesabınıza giriş yapın.</p>${tabs("giris")}
  ${davetNot("Ekip davetiniz hazır. Davetin geldiği e-posta adresiyle giriş yapın; hesabınız yoksa “Ücretsiz dene” ile kayıt olun.")}
  <div id="m">${S.authErr ? msg("err", esc(trErr(S.authErr))) : ""}</div>
  <form id="f" data-sk-noform>
    <div class="f"><label for="em">E-posta</label><input class="in" id="em" type="email" autocomplete="email" required></div>
    <div class="f"><div class="row"><label for="pw">Şifre</label><button type="button" class="linkbtn" data-go="sifre">Şifremi unuttum</button></div>
      <div class="pw"><input class="in" id="pw" type="password" autocomplete="current-password" required><button type="button" data-eye="pw" aria-label="Şifreyi göster">Göster</button></div></div>
    <button class="btn btn-p btn-w" type="submit">Giriş yap</button>
  </form>`);
  S.authErr = "";
  const f = document.getElementById("f");
  f.onsubmit = async e => {
    e.preventDefault();
    const btn = f.querySelector("[type=submit]"), email = f.em.value.trim();
    busy(btn, true, "Giriş yapılıyor…"); setMsg("m");
    const { data, error } = await sb.auth.signInWithPassword({ email, password: f.pw.value });
    if (error) {
      busy(btn, false);
      const t = trErr(error);
      setMsg("m", "err", esc(t) + (/doğrulanmadı/.test(t) ? ` <button type="button" class="linkbtn" id="rs">Doğrulama e-postasını tekrar gönder</button>` : ""));
      const rs = document.getElementById("rs");
      if (rs) rs.onclick = () => resend(email);
      return;
    }
    S.session = data.session;
    await loadBen();
    go(sonraki());
  };
}
async function resend(email) {
  const { error } = await sb.auth.resend({ type: "signup", email, options: { emailRedirectTo: redirectTo() } });
  setMsg("m", error ? "err" : "ok", esc(error ? trErr(error) : "Doğrulama e-postası tekrar gönderildi. Gelen kutunuzu (ve spam klasörünü) kontrol edin."));
}
// Rakip Analizi denemede yoksa hangi planda açıldığı plan verisinden (sabit plan adı yok)
function rakipYokNot() {
  const ilk = (S.planlar || PLAN_FALLBACK).find(p => p.kod !== "deneme" && Number((p.kota || {}).rakip));
  return `${mad("rakip")} deneme planında yok${ilk ? `; ${ilk.ad} ve üstü planlarda açılır` : ""}.`;
}
// Kilitli araç için "X ve üstü planlarda açılır": plan listesindeki ilk kotalı (deneme dışı) plan; uydurma yok
function acilisPlan(k) {
  const ilk = (S.planlar || PLAN_FALLBACK).find(p => p.kod !== "deneme" && Number((p.kota || {})[k]));
  return ilk ? `${ilk.ad} ve üstü planlarda açılır` : "";
}
function denemeOzet() {
  const deneme = (S.planlar || PLAN_FALLBACK).find(p => p.kod === "deneme") || PLAN_FALLBACK[0];
  const q = deneme.kota || {};
  const acik = MODS.filter(m => q[m.k]).map(m => m.k === "takip" ? `${q[m.k]} firma için ${kucuk(mad(m.k))}` : `${q[m.k]} ${kucuk(mad(m.k))}`);
  return `Denemede: ${acik.join(", ")}.${q.rakip ? "" : " " + rakipYokNot()}`;
}
async function pageKayit() {
  authLayout(`<h1>14 gün ücretsiz deneyin</h1><p class="sub">Kredi kartı gerekmez. Dakikalar içinde ilk analizinizi alın.</p>${tabs("kayit")}
  ${davetNot("Ekip davetiniz hazır. Davetin geldiği e-posta adresiyle kayıt olun; hesabınız varsa “Giriş yap” sekmesinden girin.")}
  <div class="trial-note">${ic("gift", 16)}<span id="trial-ozet">${esc(denemeOzet())}</span></div>
  <div id="m"></div>
  <form id="f" data-sk-noform>
    <div class="grid2">
      <div class="f"><label for="ad">Ad soyad</label><input class="in" id="ad" autocomplete="name" required maxlength="120"></div>
      <div class="f"><label for="sr">Şirket</label><input class="in" id="sr" autocomplete="organization" maxlength="160"></div>
    </div>
    <div class="f"><label for="em">İş e-postası</label><input class="in" id="em" type="email" autocomplete="email" required></div>
    ${pwField("pw", "Şifre", "new-password", 'minlength="8"', "En az 8 karakter")}
    <div class="f"><label class="chk"><input type="checkbox" id="ok" required><span><a href="${SITE}/kullanim-kosullari" target="_blank" rel="noopener">Kullanım koşullarını</a> ve <a href="${SITE}/hizmet-sartlari" target="_blank" rel="noopener">Hizmet Şartları</a>'nı kabul ediyorum. <a href="${SITE}/kvkk" target="_blank" rel="noopener">KVKK aydınlatma metnini</a> okudum.</span></label></div>
    <button class="btn btn-p btn-w" type="submit">Ücretsiz hesap oluştur</button>
  </form>`);
  const f = document.getElementById("f");
  f.onsubmit = async e => {
    e.preventDefault();
    const btn = f.querySelector("[type=submit]"), email = f.em.value.trim();
    if (f.pw.value.length < 8) return setMsg("m", "err", "Şifre en az 8 karakter olmalı.");
    busy(btn, true, "Hesap oluşturuluyor…"); setMsg("m");
    const { data, error } = await sb.auth.signUp({ email, password: f.pw.value, options: { emailRedirectTo: redirectTo(), data: { ad: f.ad.value.trim(), sirket: f.sr.value.trim() } } });
    busy(btn, false);
    if (error) return setMsg("m", "err", esc(trErr(error)));
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0)
      return setMsg("m", "err", "Bu e-posta ile zaten bir hesap var. <button type=\"button\" class=\"linkbtn\" data-go=\"giris\">Giriş yapın</button> ya da şifrenizi sıfırlayın.");
    if (data.session) {
      S.session = data.session;
      await loadBen();
      if (S.ben && (f.ad.value.trim() || f.sr.value.trim())) { try { S.ben = await rpc("app_profil", { p_ad: f.ad.value.trim(), p_sirket: f.sr.value.trim() }); } catch {} }
      return go(sonraki());
    }
    f.hidden = true;
    setMsg("m", "ok", `<div><b>Neredeyse hazır!</b><br><b>${esc(email)}</b> adresine bir doğrulama bağlantısı gönderdik. Bağlantıya tıklayınca paneliniz açılır.<br><button type="button" class="linkbtn" id="rs">E-posta gelmedi mi? Tekrar gönder</button></div>`);
    document.getElementById("rs").onclick = () => resend(email);
  };
  if (!S.planlar) loadPlanlar().then(() => { const o = document.getElementById("trial-ozet"); if (o) o.textContent = denemeOzet(); });
}
function pageSifre() {
  authLayout(`<h1>Şifrenizi sıfırlayın</h1><p class="sub">E-posta adresinizi girin, size bir sıfırlama bağlantısı gönderelim.</p>
  <div id="m"></div>
  <form id="f" data-sk-noform>
    <div class="f"><label for="em">E-posta</label><input class="in" id="em" type="email" autocomplete="email" required></div>
    <button class="btn btn-p btn-w" type="submit">Sıfırlama bağlantısı gönder</button>
  </form>
  <p class="auth-back"><button type="button" class="linkbtn" data-go="giris">← Girişe dön</button></p>`);
  const f = document.getElementById("f");
  f.onsubmit = async e => {
    e.preventDefault();
    const btn = f.querySelector("[type=submit]");
    busy(btn, true, "Gönderiliyor…");
    const { error } = await sb.auth.resetPasswordForEmail(f.em.value.trim(), { redirectTo: redirectTo() });
    busy(btn, false);
    // Hesap varlığını sızdırmamak için "kullanıcı yok" türü hatalar başarı gibi gösterilir; ağ/5xx/SMTP/rate-limit hataları gösterilir, form açık kalır.
    if (error && !/not.?found|no user|(does not|doesn't) exist/i.test(hataIleti(error))) return setMsg("m", "err", esc(trErr(error)));
    f.hidden = true;
    setMsg("m", "ok", "Bu adresle kayıtlı bir hesap varsa sıfırlama bağlantısı birkaç dakika içinde gelecek. Spam klasörünü de kontrol edin.");
  };
}
function pageYeniSifre() {
  authLayout(`<h1>Yeni şifre belirleyin</h1><p class="sub">Hesabınız için yeni bir şifre seçin.</p>
  <div id="m"></div>
  <form id="f" data-sk-noform>
    ${pwField("p1", "Yeni şifre", "new-password", 'minlength="8"', "En az 8 karakter")}
    ${pwField("p2", "Yeni şifre (tekrar)", "new-password", 'minlength="8"')}
    <button class="btn btn-p btn-w" type="submit">Şifreyi kaydet</button>
  </form>`);
  const f = document.getElementById("f");
  f.onsubmit = async e => {
    e.preventDefault();
    if (f.p1.value.length < 8) return setMsg("m", "err", "Şifre en az 8 karakter olmalı.");
    if (f.p1.value !== f.p2.value) return setMsg("m", "err", "Şifreler aynı değil.");
    const btn = f.querySelector("[type=submit]");
    busy(btn, true, "Kaydediliyor…");
    const { error } = await sb.auth.updateUser({ password: f.p1.value });
    busy(btn, false);
    if (error) return setMsg("m", "err", esc(trErr(error)));
    S.recovery = false;
    await loadBen();
    toast("Şifreniz güncellendi ✓");
    go(sonraki());
  };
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
// Mobil çekmece (≤860 px): açıkken arka plan (üst bar + içerik) inert olur; kapanınca odak menü düğmesine döner
function cekmece(ac) {
  const sh = document.getElementById("shell");
  if (!sh) return;
  const acikti = sh.classList.contains("open"), btn = sh.querySelector(".bar-l [data-menu]");
  sh.classList.toggle("open", ac);
  btn?.setAttribute("aria-expanded", String(ac));
  for (const el of sh.querySelectorAll(".top, .main")) el.toggleAttribute("inert", ac);
  // Klavyeyle açıldıysa odak ilk menü öğesine; fare/dokunmayla açıldıysa çekmecenin kendisine (görünür halka yok)
  if (ac) (CEK_KLAVYE ? sh.querySelector(".nav a") : sh.querySelector("#side"))?.focus({ preventScroll: true });
  else if (acikti) btn?.focus();
}
// Plan adı ve durum satırı (menü, plan kutusu ve Genel bakış selamlaması aynı metni kullanır)
// T15 P1: Genel bakışta da konum izi var (kök, tek öğe: aria-current) — üst bar sol yarısı her rotada aynı kalıp.
const izHtml = () => (route === "panel" ? `<nav class="crumb ck-iz" aria-label="Konum"><ol><li><span aria-current="page">${esc(mad("panel"))}</span></li></ol></nav>` : `<nav class="crumb ck-iz" aria-label="Konum"><ol><li><a href="#/panel"><span class="cr-g" aria-hidden="true">‹&nbsp;</span>${esc(mad("panel"))}</a><span class="cr-s" aria-hidden="true">/</span></li><li><span aria-current="page">${esc(barAd(route))}</span></li></ol></nav>`);
const planEylem = b => mad(b.plan === "deneme" || !b.aktif ? "planSec" : "planDegis");
function planBilgi(b) {
  const kalan = daysLeft(b.bitis);
  return { planAd: esc(planAdi(b.plan, b.plan_ad)), planDurum: b.ekip_uye ? `${esc(ekipAd(b.ekip_uye))} ekibi` : !b.aktif ? "Süre doldu" : b.plan === "deneme" ? `Denemede ${kalan} gün kaldı` : `Geçerlilik: ${fmtD(b.bitis)}` };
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
  const nav = (n, ad, ikon, r = null, ipucu = "") => `<a href="#/${n}"${n === route ? ' aria-current="page"' : ""} aria-label="${esc(r ? `${ad}, ${r[1].toLocaleLowerCase("tr-TR")}` : ad)}" title="${esc(r ? `${ad}, ${r[1].toLocaleLowerCase("tr-TR")}` : ipucu || ad)}"><span class="ni" aria-hidden="true">${ic(ikon, 20)}</span><span class="lb ck-yan__metin">${esc(ad)}</span>${r ? `<span class="lock nb ${r[0]}" role="img" aria-label="${r[1]}">${r[2]}</span>` : ""}</a>`;
  const grup = g => `${navGrupH(g)}${MODS.filter(m => m.grup === g).map(m => nav(m.k, mad(m.k), m.ik, rozet(m.k), `${mad(m.k)}: ${m.kisa}`)).join("")}`;
  // Üst bar: kırıntı; sağda arama, sayfa eylemi, çalışan işler, yeni çalışma, kullanıcı menüsü
  const m = MOD[route];
  // Kırıntı: kök menüdeki adla ("Genel bakış", #/panel); Genel bakışta tek öğe (T15). Menü düz olduğu için (gruplar sayfa değil)
  // tüm sayfalar kökün bir altındadır. Son öğe = h1 = menü adı = sekme başlığı; h1 hemen yanında göründüğü için yalnız ekran okuyucuya okunur.
  const iz = izHtml();
  const isler = MODS.filter(x => JOBS[x.k]?.state === "run");
  const islerMenu = isler.length ? `<details class="menu" ${ac("is")}><summary class="iconbtn isb" aria-label="Hazırlanan işler: ${isler.length}" title="Hazırlanan işler"><span class="spin s"></span><span>${isler.length}</span></summary><div class="menu-p"><div class="menu-h">Hazırlanıyor</div>${isler.map(x => `<a class="mi2" href="#/${x.k}"><span class="ni" aria-hidden="true">${ic(x.ik, 20)}</span><span class="mt"><b>${esc(mad(x.k))}</b>${JOBS[x.k].title ? `<span>${esc(JOBS[x.k].title)}</span>` : ""}</span><span class="mq">Aç</span></a>`).join("")}</div></details>` : "";
  // T13 P2: plan bilgisi ekranda tek yerde (kit STANDART #2). Genel bakışta plan kartı, Hesabım ve Planlar'da plan bölümü var; çip yalnız öteki sayfalarda.
  // T15 P1: üst bar sağı her rotada aynı kalıp (Ara · Yeni çalışma · hesap). Deneme/süre çipi kalktı: kalan gün Genel bakış plan kartında,
  // hesap menüsünde ve Hesabım/Planlar'da; son 3 gün ve süre bitişi içerikteki durum şeridinde (dördüncü bar öğesi ve tekrar yok).
  // "Yeni çalışma": araç ekranında sonuç hazırken tek düğme (formu temizler; sonuç kartında tekrar yok); klasörde araç seçici.
  // T15 P1: öteki her rotada (Genel bakış, Takip, Hesabım, Planlar, Yönetim dahil) aynı yerde araç seçici — üst bar sağı rotaya göre değişmez.
  const yeniBtn = m && JOBS[route]?.state === "done" ? `<button class="btn btn-t btn-s yeni-b" type="button" data-reset="${route}" aria-label="Yeni çalışma: ${esc(mad(route))}" data-ipucu="Formu temizleyip yeni ${esc(mad(route))} başlatın" aria-describedby="yb-ip">${ic("plus", 16)}<span>Yeni<span class="yb-u"> çalışma</span></span><span id="yb-ip" hidden>Formu temizleyip yeni ${esc(mad(route))} başlatın</span></button>` : "";
  // T15 P1: aynı girdilerle yeniden çalıştırma (bu oturumda formdan gönderilmiş, tamamlanmış iş); formu doldurur, göndermez
  const tekrarBtn = yeniBtn && FORM_SON[route] ? `<button class="btn btn-t btn-s yeni-b" type="button" data-tekrar="${route}" aria-label="Tekrar çalıştır: ${esc(mad(route))}" data-ipucu="Formu son girdilerinizle doldurur; göndermeden önce değiştirebilirsiniz" aria-describedby="tb-ip">${ic("refresh", 16)}<span>Tekrar<span class="yb-u"> çalıştır</span></span><span id="tb-ip" hidden>Formu son girdilerinizle doldurur; göndermeden önce değiştirebilirsiniz</span></button>` : "";
  const yeniVar = !yeniBtn;
  const yeniMenu = !yeniVar ? "" : `<details class="menu yeni" ${ac("yeni")}><summary class="btn btn-t btn-s" aria-label="Yeni çalışma" title="Yeni çalışma">${ic("plus", 16)}<span>Yeni çalışma</span></summary><div class="menu-p">${MODS.map(x => {
    // T16 P3: süre dolunca da kilit simgesi (menü rozeti ve Genel bakış kartıyla aynı); plan seçebilen hesapta Planlar'a gider
    const q = durum(x.k), sure = q.neden === "sure", kilit = q.neden === "plan" || sure, kt = sure ? "Plan gerekli" : "Planınıza dahil değil";
    return `<a class="mi2" href="#/${kilit && !(sure && b.ekip_uye) ? "fiyatlar" : x.k}"><span class="ni" aria-hidden="true">${ic(x.ik, 20)}</span><span class="mt"><b>${esc(mad(x.k))}</b><span>${esc(x.kisa)}</span></span><span class="mq"${kilit ? ` title="${kt}"` : ""}>${kilit ? ic("lock", 16) + `<span class="sr">${kt}</span>` : q.lim < 0 ? "Sınırsız" : q.lim > 0 ? `${q.kul}/${q.lim}` : ""}</span></a>`;
  }).join("")}</div></details>`;
  // T15 P3: plan adı ve durumu ayrı satırda, ayraçsız — dar menüde "Profesyonel ·" gibi sarkan ayraç kalmaz; boş parça basılmaz
  const benMenu = `<details class="menu ben" ${ac("ben")}><summary class="avbtn" aria-label="Hesap menüsü" title="${esc(name)}"><span class="av" aria-hidden="true">${esc(initials(name))}</span></summary><div class="menu-p">
      <div class="menu-u"><span class="av" aria-hidden="true">${esc(initials(name))}</span><span class="mu-t"><b>${esc(name)}</b>${b.ad ? `<span>${esc(b.email)}</span>` : ""}${planAd ? `<span>${planAd}</span>` : ""}${planDurum ? `<span>${planDurum}</span>` : ""}</span></div>
      <div class="menu-sep"></div>
      ${menuGorunum()}
      <a class="mi2" href="#/hesap">${ic("user", 16)}<span class="mt">${esc(mad("hesap"))}</span></a>
      <button class="mi2" type="button" data-logout>${ic("out", 16)}<span class="mt">Çıkış yap</span></button>
    </div></details>`;
  htmlYaz($app, `<div class="shell${cekAcik ? " open" : ""}" id="shell" data-rota="${route}">
  <button class="skip" type="button" data-atla>İçeriğe geç</button>
  <aside class="side ck-yan" id="side" aria-label="Menü" tabindex="-1">
    <div class="side-head ck-ust__marka"><a class="brand" href="#/panel">${logo()}</a><button class="iconbtn side-tog" type="button" data-side aria-label="Menüyü kapat" title="Menüyü kapat">${ic("x", 20)}</button></div>
    <nav class="nav" aria-label="Sayfalar">
      ${nav("panel", mad("panel"), "home")}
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
      <div class="bar-l"><button class="iconbtn" type="button" data-menu data-ck-perf="menu" aria-label="Menüyü aç" title="Menü" aria-expanded="${cekAcik}" aria-controls="side">${ic("menu")}</button><div class="bar-ad">${iz}</div></div>
      <div class="bar-r"><button class="pal-btn" type="button" data-pal data-ck-modal-ac aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K /" aria-label="Ara ve git">${ic("search", 16)}<span class="pal-bt">Ara</span><kbd class="ck-kbd" aria-hidden="true">${PAL_KISA}</kbd></button>${h?.bar || ""}${islerMenu}${tekrarBtn}${yeniBtn}${yeniMenu}${benMenu}</div>
    </header>
    <main class="main" tabindex="-1" aria-labelledby="bar-t"${cekAcik ? " inert" : ""}>${durumSeridi()}<div class="wrap${EN[route] ? " " + EN[route] : ""}">${h?.h1 ? "" : `<div class="ph"><div class="ph-b">${baslikH1()}</div></div>`}${content}</div></main>
  </div>
</div>`);
  // Odak: rota değişince sayfa başlığına; aynı rotanın yeniden çiziminde yerinde kalır (ilk açılışta taşınmaz: ilk Tab "İçeriğe geç")
  const ilk = !sonRota, degisti = sonRota !== route;
  sonRota = route;
  if (odakNav) $app.querySelector(`.nav a[href="${odakNav}"]`)?.focus({ preventScroll: true });
  else if ((degisti && !ilk) || odakBar) document.getElementById("bar-t")?.focus({ preventScroll: true });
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
  const nav = (n, ad, ikon) => `<a href="#/${n}"${n === route ? ' aria-current="page"' : ""} title="${esc(ad)}"><span class="ni" aria-hidden="true">${ic(ikon, 20)}</span><span class="lb ck-yan__metin">${esc(ad)}</span></a>`;
  const grup = g => `${navGrupH(g)}${MODS.filter(m => m.grup === g).map(m => nav(m.k, mad(m.k), m.ik)).join("")}`;
  const ref = hataRef();
  htmlYaz($app, `<div class="shell${cekAcik ? " open" : ""}" id="shell" data-rota="${route}">
  <button class="skip" type="button" data-atla>İçeriğe geç</button>
  <aside class="side ck-yan" id="side" aria-label="Menü" tabindex="-1">
    <div class="side-head ck-ust__marka"><a class="brand" href="#/panel">${logo()}</a><button class="iconbtn side-tog" type="button" data-side aria-label="Menüyü kapat" title="Menüyü kapat">${ic("x", 20)}</button></div>
    <nav class="nav" aria-label="Sayfalar">
      ${nav("panel", mad("panel"), "home")}
      ${nav("klasor", mad("klasor"), "folder")}
      ${grup("pazar")}
      ${grup("gorusme")}
      ${navGrupH("hesap")}
      ${nav("hesap", mad("hesap"), "user")}
      ${nav("fiyatlar", mad("fiyatlar"), "card")}
      ${nav("ozel", mad("ozel"), "zap")}
    </nav>
    ${darBtn()}
  </aside>
  <div class="frame">
    <div class="scrim" data-menu></div>
    <header class="top ck-ust"${cekAcik ? " inert" : ""}>
      <div class="bar-l"><button class="iconbtn" type="button" data-menu data-ck-perf="menu" aria-label="Menüyü aç" title="Menü" aria-expanded="${cekAcik}" aria-controls="side">${ic("menu")}</button><div class="bar-ad">${barAd(route) ? izHtml() : ""}</div></div>
      <div class="bar-r"><details class="menu ben" data-m="ben"><summary class="avbtn" aria-label="Hesap menüsü" title="Hesap menüsü"><span class="av" aria-hidden="true">${ic("user", 16)}</span></summary><div class="menu-p">
        ${menuGorunum()}
        <button class="mi2" type="button" data-logout>${ic("out", 16)}<span class="mt">Çıkış yap</span></button>
      </div></details></div>
    </header>
    <main class="main" tabindex="-1" aria-labelledby="bar-t"${cekAcik ? " inert" : ""}><div class="wrap"><div class="ph"><div class="ph-b">${baslikH1(barAd(route) || mad("panel"))}</div></div><div class="card empty err-p" role="alert">
      <span class="big" aria-hidden="true">${ic("alert", 20)}</span>
      <h2>Hesap bilgileriniz yüklenemedi</h2>
      <p>Bağlantınızı kontrol edip tekrar deneyin. Sorun sürerse destek ekibimize yazın.</p>
      <button class="btn btn-p" id="re" type="button">${ic("refresh", 16)}Tekrar dene</button>
      <p class="err-ref">Hata kodu: <b class="num">${esc(ref)}</b></p>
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
  const hakMeter = sinirli ? `<span class="meter${kulT >= limT ? " full" : kulT / limT >= .8 ? " near" : ""}" aria-hidden="true"><i data-pct="${Math.min(100, (kulT / limT) * 100)}"></i></span>` : "";
  const ad = (b.ad || "").split(" ")[0];
  firmaIste("panel");
  const eksik = FIRMA.v !== undefined && !FIRMA.err ? firmaEksik(FIRMA.v) : [];
  const dolu = FIRMA_ALAN.length - eksik.length;
  const run = MODS.filter(m => JOBS[m.k]?.state === "run");
  // Süre doldu / son 3 gün uyarısı durum şeridinde (durumSeridi). T12: sakin deneme bandı kalktı; kalan gün Plan kartında,
  // Rakip Analizi'nin açıldığı plan kilitli araç kartında yazar (aynı bilgi ikinci kez, ikinci "Plan seç" ile tekrarlanmaz)
  // T16 P3: süre dolunca neden + "Plan seç" yalnız durum şeridinde; Plan kartı olgu (bitiş tarihi) gösterir, ikinci bağlantı yok
  const pcHam = planCta("linkbtn"), pc = b.aktif ? pcHam : "";
  const planAlt = b.ekip_uye ? `${esc(ekipAd(b.ekip_uye))} ekibi · ` : pcHam ? "" : "Size özel tanımlı · ";
  const gecer = `${b.plan === "deneme" ? "Deneme bitişi" : b.aktif ? "Geçerlilik" : "Bitiş"} <span class="num">${fmtD(b.bitis)}</span>${b.aktif ? `<span class="ayr"> · </span><span class="nw">${kalan} gün kaldı</span>` : ""}`;
  const card = m => {
    const d = durum(m.k), lim = d.lim, pct = lim > 0 ? Math.min(100, (d.kul / lim) * 100) : 0;
    // T16 P3: süresi dolan hesapta her araç aynı biçimde kilitli: pasif kart, kilit simgesi, sayaç yok; kart tek tıkla Planlar'a gider
    // (ekip üyesi plan seçemez: kart araca gider, kilitli form orada görünür)
    const tk = m.k === "takip", sure = d.neden === "sure", kilit = d.neden === "plan" || (sure && !b.ekip_uye);
    // Kotası 0 olan modül de "0 / 0" yerine plan dışı olarak etiketlenir (bağlantı ve durum mantığı aynı)
    const planDisi = d.neden === "plan" || lim === 0;
    const st = JOBS[m.k]?.state === "run" ? `<span class="pill info mod-k" title="Hazırlanıyor"><span class="spin s"></span><span>Hazırlanıyor</span></span>`
      : sure ? `<span class="pill mod-k" title="Plan gerekli">${ICON_LOCK}<span>Plan gerekli</span></span>`
      : planDisi ? `<span class="pill mod-k" title="Planınıza dahil değil">${ICON_LOCK}<span>Planınıza dahil değil</span></span>`
      : lim < 0 ? `<span class="pill ok">Sınırsız</span>`
      : `<span class="mod-n num">${d.kul} / ${lim}${tk ? " firma" : " bu ay"}${tk ? `<span class="sr">, haftalık takipte</span>` : ""}</span>`;
    const off = !d.ok && !(tk && d.neden === "kota");
    return `<a class="card mod${off ? " off" : ""}" href="#/${kilit ? "fiyatlar" : m.k}" aria-describedby="md-${m.k}">
      <span class="mi" aria-hidden="true">${ic(m.ik, 20)}</span><h4>${esc(mad(m.k))}</h4>${st}
      <p><span>${esc(m.kisa)}</span>${kilit ? `<b>${esc(sure ? planEylem(b) : acilisPlan(m.k) || planEylem(b))}</b>` : ""}</p><span id="md-${m.k}" hidden>${esc(m.d)}</span>
      ${lim > 0 && !sure ? `<span class="meter${d.kul >= lim ? " full" : ""}" aria-hidden="true"><i data-pct="${pct}"></i></span>` : ""}</a>`;
  };
  const devam = run.length ? `<section class="card pc" aria-labelledby="pg-devam"><div class="pc-h"><h3 id="pg-devam">Devam eden</h3><span class="mute num">${run.length}</span></div>
      <div class="rows">${run.map(m => `<div class="rw s"><span class="pc-run"><span class="spin s"></span><span>${esc(mad(m.k))}</span></span><a class="linkbtn" href="#/${m.k}">İzle</a></div>`).join("")}</div>
      <p class="hint pc-n">Bu sekme açık kaldığı sürece devam eder.</p></section>` : "";
  const yapilacak = eksik.length ? `<div class="stack s"><section class="card pc" aria-labelledby="pg-yap"><div class="pc-h"><h3 id="pg-yap">Yapılacak</h3></div>
      <div class="pc-b"><b>Profilinizi doldurun · %${Math.round((dolu / FIRMA_ALAN.length) * 100)}</b>
      <div class="meter" aria-hidden="true"><i data-pct="${(dolu / FIRMA_ALAN.length) * 100}"></i></div>
      <p class="hint">Briefing ve sekanslar firmanızı, ürünlerinizi ve hedef müşterinizi bu bilgilerden tanır. Eksik: ${eksik.map(([, a]) => esc(a)).join(", ")}.</p>
      <a class="btn btn-t btn-s" href="#/hesap" data-hs="firma">Profili doldur</a></div></section></div>` : "";
  // T12 ölçüt 2: Son çalışmalar yan sütunda (1280×800 ilk ekranda ilk veri satırı görünür; yan sütunun altı boş kalmaz)
  const son = `<section class="card pc pg-son" aria-labelledby="pg-son"><div class="pc-h"><h3 id="pg-son">Son çalışmalar</h3></div><div id="son-gecmis">${panelGecmisHtml(GECMIS["*"])}</div></section>`;
  // Plan ve geçerlilik hemen alttaki istatistik kartlarında ve menüdeki plan kutusunda; başlık altında tekrar edilmez
  // T14 P2: Genel bakışın tek birincil eylemi — planın açık olduğu ilk aracı başlatır (süre doldu: durum şeridindeki "Plan seç" birincildir)
  const ilkArac = b.aktif ? MODS.find(m => m.k !== "takip" && durum(m.k).ok) : null;
  const anaEylem = ilkArac ? `<a class="btn btn-p ph-a" href="#/${ilkArac.k}">${ic(ilkArac.ik, 16)}<span>${esc(mad(ilkArac.k))} başlat</span></a>` : "";
  shell(`${ph(`Merhaba${ad ? ", " + esc(ad) : ""}`, "", anaEylem)}
  <div class="stats pst">
    <div class="card stat"><span class="stat-h"><span>Plan</span>${pc}</span><b>${esc(planAdi(b.plan, b.plan_ad))}</b><small class="stat-n">${planAlt}${gecer}</small></div>
    <div class="card stat ck-kpi ck-kpi--ana"><span>Bu ay kullanılan hak</span><b class="num ck-kpi__deger">${hak}</b>${hakMeter}${MODS.some(m => m.k === "takip") ? `<small class="stat-n">Rakip Radarı hariç<span class="sr">: haftalık takipteki firma sayısıyla sayılır</span></small>` : ""}</div>
    <div class="card stat"><span class="stat-h"><span>Fireflies</span>${b.fireflies ? "" : `<a class="linkbtn" href="#/fireflies">Bağla</a>`}</span>${b.fireflies ? `<b><span class="pill ok">${ic("check", 16)}Bağlı</span></b>` : `<b class="stat-b">Bağlı değil</b>`}<small class="stat-n">${b.fireflies ? `Kayıtlar ${esc(mad("fireflies"))} için hazır` : `${esc(mad("fireflies"))} için gerekli`}</small></div>
  </div>
  <div class="pgrid">
    <div class="pmain">
      <section id="pg-araclar" aria-labelledby="pg-arac"><h3 class="pg-h" id="pg-arac">Araçlar</h3><div class="cards">${MODS.map(card).join("")}</div></section>
      <a class="banner oz-teaser" href="#/ozel"><span class="rw-i" aria-hidden="true">${ic("zap", 16)}</span><span class="oz-tt"><b>Hazır araçların ötesine geçin</b><span>Ekibinize özel otomasyonları biz geliştirelim.</span></span><span class="btn btn-g btn-s">Paketleri gör</span></a>
    </div>
    <div class="pside">${devam}${yapilacak}${son}</div>
  </div>`);
  panelGecmis();
}

// ---------- Size özel ----------
const OZ_PAKET = [
  { k: "hiz", ad: "Satış Hızlandırma", ic: ic("zap", 20), d: "Görüşme anında ekibinizin yanında duran araçlar.", li: ["Canlı satış destek Chrome eklentisi", "Görüşmede itiraz cevapları ve konuşma ipuçları", "Toplantı öncesi otomatik briefing", "Görüşme notlarının CRM'e aktarımı"] },
  { k: "veri", ad: "Lead ve Veri", ic: ic("search", 20), hot: true, d: "Hedef pazarınızı tarar, temiz ve kullanılabilir veri çıkarır.", li: ["HTML sorgusu ile web'den düzenli veri", "Keyword scanner ile fırsat ve sinyal takibi", "Rakip fiyat ve içerik izleme", "Google Sheets veya CRM'e otomatik aktarım"] },
  { k: "ai", ad: "Entegrasyon ve Kişisel AI", ic: ic("cpu", 20), d: "Satış sürecinizin tamamına bağlanan, size özel yapay zekâ.", li: ["HubSpot, Pipedrive, Salesforce entegrasyonu", "Şirket verinizle çalışan kişisel AI asistan", "Teklif ve e-posta taslağı üretici", "Slack / Teams bildirim botları"] },
];
const OZ_KAT = [
  { k: "html", ad: "HTML sorgusu", ic: ic("code"), d: "Herhangi bir web sayfasından firma, ürün, fiyat ve iletişim bilgisini düzenli tabloya çevirir." },
  { k: "ext", ad: "Canlı satış destek eklentisi", ic: ic("head"), d: "Görüşme sırasında tarayıcıda itiraz cevapları, fiyat bilgisi ve sıradaki adım önerisi gösterir." },
  { k: "kw", ad: "Keyword scanner", ic: ic("scan"), d: "Siteleri, haberleri ve ilanları anahtar kelimelerinize göre tarar; fırsat çıkınca haber verir." },
  { k: "crm", ad: "CRM entegrasyonu", ic: ic("link"), d: "Panel çıktılarını HubSpot, Pipedrive veya Salesforce kayıtlarına otomatik yazar." },
  { k: "rakip", ad: "Rakip izleme", ic: ic("radar"), d: "Rakiplerin fiyat, kampanya ve sayfa değişikliklerini takip eder, haftalık özet gönderir." },
  { k: "sekans", ad: "E-posta ve sekans otomasyonu", ic: ic("mail"), d: "Segmentinize göre kişiselleştirilmiş takip e-postalarını hazırlar ve sıraya koyar." },
  { k: "rapor", ad: "Otomatik satış raporu", ic: ic("chart"), d: "Pipeline ve aktivite verinizi haftalık rapora çevirip yöneticinize iletir." },
  { k: "bot", ad: "Bildirim botu", ic: ic("bell"), d: "Sıcak lead, yeni form ya da fırsat değişikliğinde Slack, Teams veya WhatsApp'a bildirim düşer." },
  { k: "teklif", ad: "Teklif üretici", ic: ic("file"), d: "Görüşme notlarından markanıza uygun teklif dokümanı taslağı çıkarır." },
];
const OZ_ADIM = [
  ["Keşif", "30 dakikalık görüşmede sürecinizi ve hedefinizi dinliyoruz."],
  ["Prototip", "İlk çalışan sürümü kısa sürede sizinle birlikte deniyoruz."],
  ["Kurulum", "Ekibinizin araçlarına bağlıyor, kullanımı anlatıyoruz."],
  ["Destek", "Ölçüyor, iyileştiriyor ve yeni ihtiyaçlara göre büyütüyoruz."],
];
const OZ_SEL = new Set();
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
function odemeTutar(p, yillik) {
  const m = Number(p.aylik_tl) || 0, kdv = Number(S.odeme?.kdv) || 20;
  const brut = yillik ? yillikToplam(m) : m;
  return { net: Math.round(brut / (1 + kdv / 100)), brut, kdv };
}
function odemeForm(planlar) {
  // "test": 1 TL aylık test planı (yalnız yönetici; sunucu ayrıca denetler)
  const test = ODM.sec === "test" && !!S.odeme?.test && !!S.ben?.admin;
  const p = test ? { kod: "test", ad: "Test planı" } : planlar.find(x => x.kod === ODM.sec);
  if (!p || !odemeAcik()) return "";
  const y = test ? false : S.yillik, v = ODM.v, b = S.ben || {};
  const t = test ? { net: 0, brut: 1, kdv: 0 } : odemeTutar(p, y);
  const ad0 = String(b.ad || "").trim().split(/\s+/), soy0 = ad0.length > 1 ? ad0.pop() : "";
  const val = (k, d) => esc(v[k] ?? d ?? "");
  const donem = y ? "yıllık" : "aylık";
  // ≥1024 px iki sütun: solda fatura formu, sağda yapışkan sipariş özeti (DESIGN §5.11). Alan adları ve gizli alanların sırası sunucu sözleşmesidir.
  return `<section class="card odm" id="odeme-kutu" aria-labelledby="odm-t">
    <div class="odm-l">
      <h3 id="odm-t">${esc(p.ad)} · ${donem} abonelik</h3>
      <p class="hint odm-lead">Fatura bilgilerinizi girin; ardından iyzico'nun güvenli ödeme sayfasında kart bilgilerinizi gireceksiniz. Kart bilgileriniz bize ulaşmaz.</p>
      <form id="odeme-f" method="post" action="/api/app/odeme/sayfa" data-sk-noform novalidate>
        <input type="hidden" name="access_token" value=""><input type="hidden" name="apikey" value="">
        <input type="hidden" name="plan" value="${esc(p.kod)}"><input type="hidden" name="donem" value="${y ? "yillik" : "aylik"}">
        <fieldset class="fgrp"><legend>Kişi</legend><div class="grid2">
          <div class="f"><label for="o-ad">Ad</label><input class="in" id="o-ad" name="ad" maxlength="60" autocomplete="given-name" value="${val("ad", ad0.join(" "))}" required></div>
          <div class="f"><label for="o-soyad">Soyad</label><input class="in" id="o-soyad" name="soyad" maxlength="60" autocomplete="family-name" value="${val("soyad", soy0)}" required></div>
          <div class="f"><label for="o-tel">Cep telefonu</label><input class="in" id="o-tel" name="tel" inputmode="tel" maxlength="20" autocomplete="tel" placeholder="05xx xxx xx xx" value="${val("tel")}" required></div>
          <div class="f"><label for="o-kimlik">T.C. kimlik no ya da vergi no</label><input class="in" id="o-kimlik" name="kimlik" inputmode="numeric" maxlength="11" autocomplete="off" value="${val("kimlik")}" required></div>
        </div></fieldset>
        <fieldset class="fgrp"><legend>Adres</legend>
          <div class="f"><label for="o-adres">Fatura adresi</label><input class="in" id="o-adres" name="adres" maxlength="300" autocomplete="street-address" value="${val("adres")}" required></div>
          <div class="grid2"><div class="f"><label for="o-sehir">Şehir</label><input class="in" id="o-sehir" name="sehir" maxlength="60" autocomplete="address-level1" value="${val("sehir")}" required></div></div>
        </fieldset>
        <label class="chk odm-onay"><input type="checkbox" name="onay" value="1"${v.onay ? " checked" : ""}><span><a href="${SITE}/hizmet-sartlari" target="_blank" rel="noopener">Hizmet Şartları</a>, <a href="${SITE}/on-bilgilendirme-formu" target="_blank" rel="noopener">Ön Bilgilendirme Formu</a>, <a href="${SITE}/mesafeli-satis-sozlesmesi" target="_blank" rel="noopener">Mesafeli Satış Sözleşmesi</a> ve <a href="${SITE}/iade-politikasi" target="_blank" rel="noopener">Teslimat ve İade Şartları</a>'nı okudum; aboneliğin her ${y ? "yıl" : "ay"} aynı kartla otomatik yenileneceğini ve Hesabım sayfasından istediğim an iptal edebileceğimi kabul ediyorum.</span></label>
        <div id="odm-m">${ODM.hata ? msg("err", esc(ODM.hata)) : ""}</div>
        <div class="odm-act"><button class="btn btn-p" type="submit">Ödemeye geç</button><button type="button" class="btn btn-g" data-odeme-kapat>Vazgeç</button></div>
      </form>
    </div>
    <aside class="odm-oz" aria-label="Sipariş özeti">
      <div class="odm-pl"><b>${esc(p.ad)}</b><span>${donem} abonelik</span></div>
      <div class="odm-tt"><b>₺${fmtN(t.brut)}</b><span>KDV dahil · ${y ? "yılda" : "ayda"} bir</span></div>
      <p class="hint">${test ? "Test: abonelik kaydı oluşur, hesabınızın mevcut planı değişmez. Denemeden sonra Hesabım'dan iptal edin." : `₺${fmtN(t.net)} + %${t.kdv} KDV`}</p>
      <img class="odm-iyz" src="/_a/odeme/iyzico_ile_ode_colored_horizontal.svg" alt="iyzico ile Öde" height="26" loading="lazy">
    </aside>
  </section>`;
}
// Bütün hatalı alanları birlikte döndürür ([[alan, ileti], …]); kurallar değişmedi
function odemeDogrula(f) {
  const tel = f.tel.value.replace(/[^\d+]/g, ""), kim = f.kimlik.value.replace(/\D/g, ""), h = [];
  if (f.ad.value.trim().length < 2) h.push([f.ad, "Ad gerekli."]);
  if (f.soyad.value.trim().length < 2) h.push([f.soyad, "Soyad gerekli."]);
  if (!/^(\+?90|0)?5\d{9}$/.test(tel)) h.push([f.tel, "Cep telefonu 05xx xxx xx xx biçiminde olmalı."]);
  if (!/^\d{10,11}$/.test(kim)) h.push([f.kimlik, "T.C. kimlik no (11 hane) ya da vergi no (10 hane) gerekli."]);
  if (f.adres.value.trim().length < 10) h.push([f.adres, "Fatura adresini eksiksiz yazın."]);
  if (f.sehir.value.trim().length < 2) h.push([f.sehir, "Şehir gerekli."]);
  if (!f.onay.checked) h.push([f.onay, "Devam etmek için koşulları onaylayın."]);
  return h;
}
function bindOdeme() {
  document.querySelectorAll("[data-odeme]").forEach(x => (x.onclick = () => {
    ODM.sec = x.dataset.odeme; ODM.hata = ""; render(); // Planlar ya da Hesabım: geçerli rota yeniden çizilir
    setTimeout(() => { const k = document.getElementById("odeme-kutu"); if (k) { k.scrollIntoView({ behavior: "smooth", block: "start" }); document.getElementById("o-ad")?.focus({ preventScroll: true }); } }, 0);
  }));
  const kap = document.querySelector("[data-odeme-kapat]");
  if (kap) kap.onclick = () => { ODM.sec = ""; ODM.hata = ""; render(); };
  const f = document.getElementById("odeme-f");
  if (!f) return;
  f.oninput = () => { for (const k of ["ad", "soyad", "tel", "kimlik", "adres", "sehir"]) ODM.v[k] = f[k].value; ODM.v.onay = f.onay.checked; };
  f.onsubmit = async e => {
    e.preventDefault();
    const h = odemeDogrula(f);
    if (h.length) { ODM.hata = h.length > 1 ? `Formda düzeltilmesi gereken ${h.length} alan var.` : h[0][1]; setMsg("odm-m", "err", esc(ODM.hata)); alanHatalari(f, h); return; }
    ODM.hata = ""; setMsg("odm-m");
    const btn = f.querySelector("[type=submit]");
    busy(btn, true, "Ödeme sayfası hazırlanıyor…");
    const { data } = await sb.auth.getSession();
    const tok = data.session?.access_token;
    if (!tok) { busy(btn, false); return go("giris"); }
    f.access_token.value = tok; f.apikey.value = SB_ANON;
    HTMLFormElement.prototype.submit.call(f);
  };
}
function abonelikBolum() {
  if (!odemeAcik() || !S.abonelik) return "";
  const a = S.abonelik, pl = (S.planlar || PLAN_FALLBACK).find(x => x.kod === a.plan);
  const DUR = { aktif: ["Etkin", "ok"], bekliyor: ["Onay bekliyor", "info"], odenmedi: ["Ödeme alınamadı", "bad"], iptal: ["İptal edildi", "warn"] };
  const [dt, dc] = DUR[a.durum] || [a.durum, ""];
  const iptalEdilebilir = a.durum === "aktif" || a.durum === "odenmedi";
  // Tek satır özet + satır içi iptal onayı (DESIGN §5.11)
  return `<section class="card pad abn" id="abonelik-bolum">
    <div class="abn-r"><div class="abn-t"><h3>Abonelik</h3><span class="pill ${dc}">${esc(dt)}</span></div>${iptalEdilebilir && !ODM.iptal ? `<button type="button" class="btn btn-g btn-s" data-abn-iptal>Aboneliği iptal et</button>` : ""}</div>
    <div id="abm">${ODM.sonuc === "tamam" ? msg("ok", "Ödemeniz alındı; planınız hesabınıza tanımlandı.") : ODM.sonuc === "hata" ? msg("err", "Ödeme tamamlanamadı. Kartınızdan çekim yapılmadıysa planlar sayfasından tekrar deneyebilirsiniz.") : ""}</div>
    <p>${[esc(pl?.ad || a.plan || ""), `${a.donem === "yillik" ? "yıllık" : "aylık"} ödeme`, "iyzico ile kartınızdan otomatik"].filter(Boolean).join(" · ")}</p>
    <p class="hint">${a.durum === "iptal" ? `Yenileme durduruldu. Planınız ${esc(fmtD(a.bitis))} tarihine kadar açık kalır.` : a.durum === "odenmedi" ? "Son yenileme ödemesi alınamadı. Kartınızı kontrol edin ya da bizimle iletişime geçin." : a.durum === "bekliyor" ? "Ödeme onayı bekleniyor; birkaç dakika içinde güncellenir." : `Sonraki yenileme: ${esc(fmtD(a.bitis))}`}</p>
    ${iptalEdilebilir && ODM.iptal ? `<div class="abn-ok"><span>Yenileme durdurulsun mu? Ödediğiniz dönemin sonuna kadar planınız açık kalır.</span><button type="button" class="btn btn-d btn-s" data-abn-iptal-ok>Aboneliği iptal et</button><button type="button" class="btn btn-g btn-s" data-abn-iptal-no>Vazgeç</button></div>` : ""}
  </section>`;
}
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
function ozSecilen() {
  return [...OZ_PAKET.filter(p => OZ_SEL.has("p:" + p.k)).map(p => p.ad + " paketi"), ...OZ_KAT.filter(x => OZ_SEL.has("k:" + x.k)).map(x => x.ad)];
}
function ozBar() {
  const s = ozSecilen(), bar = document.getElementById("oz-bar");
  if (!bar) return;
  // Seçim çubuğu yalnız seçim varken görünür; düğmenin seçili görünümü .oz-sel + aria-pressed ile verilir
  bar.hidden = !s.length;
  bar.querySelector("b").textContent = s.length;
  document.getElementById("oz-cta").href = ozLink(s.length ? s : ["Size özel çözüm"]);
  document.querySelectorAll(".oz-pick").forEach(x => {
    const on = OZ_SEL.has(x.dataset.oz);
    x.setAttribute("aria-pressed", on);
    if (x.matches(".oz-sel") !== on) x.classList.toggle("oz-sel", on);
  });
}
function pageOzel() {
  // Seçim düğmesi: artı/onay ikonu ve metni .oz-sel sınıfına göre CSS değiştirir; ekran okuyucu için ad başa eklenir
  const sec = (k, ad, kisa) => `<button type="button" class="oz-pick" data-oz="${k}" aria-pressed="false"><span class="sr">${esc(ad)}: </span><span class="oz-off" aria-hidden="true">${ic("plus", 16)}</span><span class="oz-on" aria-hidden="true">${ic("check", 16)}</span><span class="oz-off">${kisa ? "Ekle" : "Listeye ekle"}</span><span class="oz-on">Listede</span></button>`;
  const paket = p => `<div class="card pad oz-pk">${p.hot ? `<span class="pill oz-tag">En çok istenen</span>` : ""}
    <div class="oz-ph"><h3>${esc(p.ad)}</h3><span class="oz-fy">Teklif ile</span></div>
    <p class="hint">${esc(p.d)}</p>
    <ul class="oz-li">${p.li.map(t => `<li>${ic("check", 16)}<span>${esc(t)}</span></li>`).join("")}</ul>
    <div class="oz-pf">${sec("p:" + p.k, p.ad + " paketi")}<a class="linkbtn" href="${esc(ozLink([p.ad + " paketi"]))}" data-teklif>Bu paket için teklif al${ic("arrow", 16)}</a></div></div>`;
  const item = x => `<li class="card oz-it"><span class="rw-i" aria-hidden="true">${x.ic}</span><b class="oz-ad">${esc(x.ad)}</b>${sec("k:" + x.k, x.ad, true)}<p class="oz-d">${esc(x.d)}</p></li>`;
  shell(`${ph("Size özel çözümler")}
  <section class="oz-hero" aria-labelledby="oz-t">
    <h2 id="oz-t">İhtiyacınız olan satış aracını sizin için geliştirelim.</h2>
    <p>HTML sorgusundan canlı satış destek eklentisine, keyword scanner'dan CRM entegrasyonuna kadar; ekibinizin her gün tekrarladığı işi otomasyona çeviriyoruz.</p>
    <div class="oz-act"><a class="btn btn-p" href="${esc(ozLink(["Size özel çözüm"]))}" data-teklif>Ücretsiz keşif görüşmesi</a><button type="button" class="btn btn-g" data-oz-to="oz-paket">Paketleri gör</button></div>
  </section>
  <div class="oz-h" id="oz-paket"><h3>Hazır size özel paketler</h3><p>En sık istenen çözümleri paketledik; kapsamı şirketinize göre uyarlıyoruz.</p></div>
  <div class="plans oz-plans">${OZ_PAKET.map(paket).join("")}</div>
  <div class="oz-h"><h3>Geliştirebileceklerimiz</h3><p>İhtiyacınız olanları listeye ekleyin, teklifinizi buna göre hazırlayalım.</p></div>
  <ul class="oz-kat">${OZ_KAT.map(item).join("")}</ul>
  <div class="oz-h"><h3>Nasıl çalışıyoruz?</h3><p>Fikirden çalışan araca dört adım.</p></div>
  <ol class="oz-steps">${OZ_ADIM.map((a, i) => `<li><span class="oz-n" aria-hidden="true">${i + 1}</span><b>${a[0]}</b><p>${a[1]}</p></li>`).join("")}</ol>
  <div class="banner oz-more">${ic("chat", 16)}<p><b>Listede olmayan bir fikriniz mi var?</b> Satış ekibinizin elle yaptığı, tekrar eden her iş otomasyon adayıdır. Anlatın, uygulanabilir mi birlikte bakalım.</p></div>
  <div class="oz-bar" id="oz-bar" aria-live="polite" hidden><span class="oz-bt"><b>0</b> çözüm seçildi</span><a class="btn btn-p btn-s" id="oz-cta" href="${esc(ozLink(["Size özel çözüm"]))}" data-teklif>Teklif iste</a></div>`);
  document.querySelectorAll("[data-oz]").forEach(x => (x.onclick = () => { const k = x.dataset.oz; OZ_SEL.has(k) ? OZ_SEL.delete(k) : OZ_SEL.add(k); ozBar(); }));
  document.querySelectorAll("[data-oz-to]").forEach(x => (x.onclick = () => document.getElementById(x.dataset.ozTo)?.scrollIntoView({ behavior: "smooth", block: "start" })));
  ozBar();
}

// ---------- Araç sayfaları (ortak) ----------
// Plan bağlantısı: deneme ya da süresi biten hesapta "Plan seç", ücretli planda "Planı değiştir" (mad: tek ad, her yerde aynı);
// ekip üyesi ve özel planda gösterilmez. cls verilirse düğme görünümünde döner.
function planCta(cls = "") {
  const b = S.ben;
  if (!b || b.ekip_uye || b.plan === "ozel") return "";
  return `<a${cls ? ` class="${cls}"` : ""} href="#/fiyatlar">${planEylem(b)}</a>`;
}
// Sayının kesme işaretinden sonraki iyelik eki, son okunan sözcüğe göre: 3'ü, 5'i, 10'u, 20'si, 100'ü, 1000'i
function sayEk(n) {
  n = Math.abs(Math.trunc(Number(n) || 0));
  if (!n) return "ı";
  const b = n % 10, o = Math.floor(n / 10) % 10;
  if (b) return ["", "i", "si", "ü", "ü", "i", "sı", "si", "i", "u"][b];
  if (o) return ["", "u", "si", "u", "ı", "si", "ı", "i", "i", "ı"][o];
  return n % 1000000 === 0 ? "u" : n % 1000 === 0 ? "i" : "ü";
}
// T14 P1: kilitli ya da hakkı dolan araç için bir üst plan, plan verisinden (sabit ad/fiyat yok): plan → aracı içeren ilk ücretli plan;
// kota → mevcut sınırdan yüksek (ya da sınırsız) kotalı ilk ücretli plan. Ekip üyesinde ve özel planda yok (planCta ile aynı kural).
function ustPlan(k, d = durum(k)) {
  const b = S.ben;
  if (!b || b.ekip_uye || b.plan === "ozel" || (d.neden !== "plan" && d.neden !== "kota" && d.neden !== "sure")) return null;
  const q = p => Number((p.kota || {})[k] || 0);
  // T16 P3 · sure: aracı içeren ilk ücretli plan (mevcut ücretli plan da yenilenebilir); yalnız gösterim, plan kuralı değişmez
  if (d.neden === "sure") return (S.planlar || PLAN_FALLBACK).find(p => p.kod !== "deneme" && Number(p.aylik_tl) > 0 && q(p) !== 0) || null;
  return (S.planlar || PLAN_FALLBACK).find(p => p.kod !== "deneme" && p.kod !== b.plan && Number(p.aylik_tl) > 0 && (d.neden === "plan" ? q(p) !== 0 : q(p) < 0 || q(p) > d.lim)) || null;
}
// Plan adı + Planlar sayfasındaki biçimde KDV dahil aylık fiyat + tek dokunuşla yükseltme (Planlar'da o planın fatura formu açık gelir).
// Plan listesi henüz yüklenmediyse bir kez yüklenir ve sayfa yeniden çizilir (gösterilen fiyat Planlar sayfasındakiyle aynı kaynaktan).
// T15 P1 · basliksiz: "X ve üstü planlarda açılır" cümlesi kutunun üstündeki neden satırına taşınmışsa kutuda tekrarlanmaz.
function ustPlanHtml(k, d, kucukDugme, basliksiz) {
  const p = ustPlan(k, d);
  if (!p) return "";
  if (!S.planlar) loadPlanlar().then(() => { if (route === k && S.session) render(); });
  const ad = planAdi(p.kod, p.ad), n = Number((p.kota || {})[k] || 0);
  const ne = d.neden === "plan" ? `${ad} ve üstü planlarda açılır.` : n < 0 ? `${ad} planında sınırsız.` : k === "takip" ? `${ad} planında ${fmtN(n)} firma takip edilir.` : `${ad} planında ayda ${fmtN(n)} hak.`;
  return `<div class="up-plan">${basliksiz ? "" : `<p class="up-t">${esc(ne)}</p>`}<p class="up-f"><b class="num">₺${fmtN(Number(p.aylik_tl) || 0)}</b><span>${Number(p.koltuk) > 1 ? `/ay · ${fmtN(p.koltuk)} kullanıcı` : "/kullanıcı/ay"} · KDV dahil</span></p></div>`
    + `<a class="btn btn-p ${kucukDugme ? "btn-s" : "btn-w"}" href="#/fiyatlar" data-yukselt="${esc(p.kod)}">${esc(ad)} planını seç</a>`
    + `<a class="up-hep" href="#/fiyatlar">Bütün planları karşılaştır</a>`;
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
// Araç kullanılamıyorsa formun üstündeki kısa not. Süre bitişini üst şerit zaten anlattığı için burada tekrarlanmaz.
function gate(k) {
  const d = durum(k);
  if (d.ok || d.neden === "sure" || !NEDEN[d.neden]) return "";
  const up = ustPlanHtml(k, d, true);
  const cta = up ? `<div class="up-yan">${up}</div>` : planCta("btn btn-g btn-s");
  return `<div class="notice inl${d.neden === "kota" ? " warn" : ""}${up ? " up" : ""}" role="status">${ic(d.neden === "plan" ? "lock" : "alert", 20)}<p>${esc(NEDEN[d.neden](k))}</p>${cta}</div>`;
}
function quota(k) {
  const d = durum(k);
  if (d.lim < 0) return `<div class="quota"><div class="quota-t"><span>Bu ay ${d.kul} kullanım</span><span class="pill ok">Sınırsız</span></div></div>`;
  if (!d.lim) return "";
  const pct = Math.min(100, (d.kul / d.lim) * 100);
  const t = d.kul ? `Bu ay ${d.lim} hakkın ${d.kul}'${sayEk(d.kul)} kullanıldı` : `Bu ay ${d.lim} hakkın hiçbiri kullanılmadı`;
  return `<div class="quota"><div class="quota-t"><span>${t}</span></div><div class="meter${d.kul >= d.lim ? " full" : pct >= 80 ? " near" : ""}" aria-hidden="true"><i data-pct="${pct}"></i></div></div>`;
}
// Formun gönder alanı: düğme + altında kalan hak (durum(k)'dan; sınırsızda "Sınırsız", plan dışında hiç).
// Araç kullanılamıyorsa düğme gizlenmez: yerinde neden ve plan bağlantısı durur (devre dışı düğme yok).
// Dar ekranda alan yapışkandır; zemini opak, form altında düğme yüksekliği kadar boşluk bırakılır.
function formAlt(k, dugme) {
  const d = durum(k);
  if (!d.ok) {
    // T15 P1 · kilit mesajı ekranda bir kez: süre bitişini (neden + "Plan seç") üst şerit anlatır, burada yalnız kısa bağlam kalır;
    // plan dışı araçta neden ile açıldığı plan tek cümle olur ("Rakip Analizi, Başlangıç ve üstü planlarda açılır."), fiyat + yükseltme altında.
    const sure = d.neden === "sure" && !S.ben?.aktif, p = d.neden === "plan" ? ustPlan(k, d) : null;
    // T16 P3: süre dolunca form içinde neden yeniden yazılmaz (şeritte); yerinde maliyet satırı + tek tık yükseltme (ustPlanHtml) durur.
    // Ekip üyesi plan seçemediği için ona yalnız kimin açabileceği söylenir.
    const t = sure ? (S.ben?.ekip_uye ? "Ekip yöneticiniz planı yenilediğinde form yeniden açılır." : "")
      : p ? `${mad(k)}, ${planAdi(p.kod, p.ad)} ve üstü planlarda açılır.` : NEDEN[d.neden] ? NEDEN[d.neden](k) : "";
    const ik = d.neden === "kota" ? "alert" : "lock";
    const up = ustPlanHtml(k, d, false, !!p);
    return `<div class="form-alt kapali"${t ? ' role="status"' : ""}>${t ? `<p class="fa-neden${sure ? " sure" : ""}">${ic(ik, 16)}<span>${esc(t)}</span></p>` : ""}${up || (sure ? "" : planCta("btn btn-p btn-w"))}</div>`;
  }
  const kalan = d.lim < 0 ? "Sınırsız" : d.lim > 0 ? `Bu ay ${Math.max(0, d.lim - d.kul)} hakkınız kaldı` : "";
  return `<div class="form-alt">${dugme}${kalan ? `<p class="kalan num">${kalan}</p>` : ""}</div>`;
}
function toolShell(k, form, intro, right = "") {
  const m = MOD[k];
  // Gönder alanlı formda kalan hak ve engel nedeni düğmenin yanında; üstteki not ve sayaç tekrarlanmaz
  const fa = form.includes('class="form-alt');
  shell(`${ph("", esc(intro || m.d), right)}${fa ? "" : gate(k)}
  <div class="tool"><div class="tool-l"><div class="card pad">${fa ? "" : quota(k)}${form}</div>${gecmisKutu(k)}</div><section class="card out" id="out" aria-live="polite" aria-label="${esc(mad(k))} sonucu"></section></div>`);
  renderJob(k);
  gecmisYukle(k);
  const f = document.getElementById("f");
  // Düğmesiz (engelli) formda Enter ile örtük gönderim de durur; sayfanın kendi onsubmit'inden önce kayıtlıdır
  if (f && !durum(k).ok) {
    if (fa) {
      f.addEventListener("submit", e => { e.preventDefault(); e.stopImmediatePropagation(); });
      // Kullanılamayan araçta alanlar doldurulamaz: neden, açıldığı plan + fiyat + yükseltme formun başına gelir.
      // T14 P1: içerik inert (tıklanmaz, odaklanmaz, doldurulmaz). T15 P1: kilit görünür de olur — kesik çizgili, soluk zeminli alanlar,
      // ok yerine "izin yok" imleci; metin --mute ile okunur kalır (kontrast kuralı). Kilit nedeni üstteki tek satırda (kilit simgesiyle).
      f.classList.add("kilitli");
      const ka = f.querySelector(":scope>.form-alt.kapali");
      if (ka) f.prepend(ka);
      f.querySelectorAll("[placeholder]").forEach(i => i.removeAttribute("placeholder"));
      f.querySelectorAll("#add, #tkadd").forEach(x => (x.hidden = true));
      f.querySelectorAll(":scope>:not(.form-alt)").forEach(x => { x.inert = true; x.classList.add("kilit-ic"); });
      // T16 P3: onay kutuları da pasif görünür (inert tek başına görünümü değiştirmez)
      f.querySelectorAll(".kilit-ic input[type=checkbox]").forEach(c => (c.disabled = true));
    } else f.querySelectorAll("[type=submit]").forEach(b => (b.disabled = true));
  }
  // Ekranda hazır bir sonuç varken (geçmişten açılan dahil) sonucun kendi eylemi birincil kalır; formdaki yeniden çalıştır ikincile döner
  if (f && JOBS[k]?.state === "done") f.querySelectorAll("[type=submit].btn-p").forEach(b => b.classList.replace("btn-p", "btn-g"));
  if (f && JOBS[k]?.state === "run") f.querySelectorAll("[type=submit]").forEach(b => { b.disabled = true; b.textContent = "Hazırlanıyor…"; });
}
const EMPTY = {
  rakip: ["", "Rakip analiziniz burada görünecek", "Firmanızı ve 1–5 rakibi girin. Yapay zekâ siteleri tarar; konumlandırma, fiyat, mesaj ve fırsatları karşılaştıran bir Google Slides sunumu hazırlar."],
  sekans: ["", "Sekansınız burada görünecek", "Firmanızın sitesini ya da elinizdeki dokümanı verin; cold call senaryosu ve çok adımlı LinkedIn mesajları hazırlansın."],
  seo: ["", "SEO raporunuz burada görünecek", "Bir sayfa adresi girin; SEO puanı, eksikler, anahtar kelime hacimleri ve yayına hazır içerik önerisi çıkarılsın."],
  briefing: ["", "Hazırlığınız burada görünecek", "Görüşeceğiniz firma ve kişiyi girin; toplantıdan önce okuyacağınız araştırma ve fırsat puanı hazırlansın."],
  fireflies: ["", "Görüşme analizi burada görünecek", "Bir toplantı seçip analiz edin: puan, itirazlar, BANT ve takip e-postası."],
};
// Süren işin ilerlemesi; saniyelik sayaçla aynı hesap (ilk çizimde çubuk ve adım sıçramasın)
function isAdim(k, j) {
  const el = (Date.now() - j.t0) / 1000, n = STEPS[k].length;
  const pct = typeof j.prog === "number" && !j.sync ? j.prog : Math.min(95, (el / EST[k]) * 100);
  return { el, pct, idx: Math.min(n - 1, Math.floor((pct / 100) * n)) };
}
function renderJob(k) {
  const out = document.getElementById("out");
  if (!out) return;
  if (k === "briefing" && BRF_SEKME === "toplu") return tbCiz();
  const j = JOBS[k];
  // T12 ölçüt 2: sonuç/kilit varken "Son çalışmalar" sağ sütunda sonucun altına geçer (sol form, sağ sonuç+geçmiş);
  // uzun sonuçlarda (SEO, Görüşme) sonuç tam genişlik iner, geçmiş formun yanına çıkar. DOM sırası değişmez.
  const d0 = j ? null : durum(k), kilit = !!d0 && !d0.ok, uzun = !!j && j.state === "done" && (k === "seo" || k === "fireflies");
  const tl = out.closest(".tool");
  if (tl) { tl.classList.toggle("t-ust", uzun); tl.classList.toggle("t-yan", (!!j || kilit) && !uzun); }
  out.classList.toggle("dolu", !!j || kilit); // boş durumdaki asgari yükseklik yalnız boşken geçerli
  // T15 P1: kilitli araçta sağ panel kilidi üçüncü kez yazmaz; aracın ne üreteceğini gösteren normal boş durum (önizleme) kalır.
  if (!j) {
    // T16 P3: kilitliyken "burada görünecek / … dk sürer" çağrısı yok; yalnız aracın ne ürettiği (önizleme) kalır
    const [, t, p] = EMPTY[k];
    htmlYaz(out, `<div class="empty"><div class="big" aria-hidden="true">${ic(MOD[k].ik, 20)}</div><h3>${kilit ? `${esc(mad(k))} neler hazırlar` : t}</h3><p>${p}</p>
      <ol class="steps how" aria-label="Nasıl hazırlanır">${STEPS[k].map(s => `<li>${esc(s)}</li>`).join("")}</ol>
      ${kilit ? "" : `<p class="hint">Genellikle ${estDk(k)} dk sürer.</p>`}</div>`);
    return;
  }
  if (j.state === "run") {
    const { el, pct, idx } = isAdim(k, j);
    htmlYaz(out, `<div class="prog"><div class="spin" aria-hidden="true"></div><div><h3>${esc(mad(k))} hazırlanıyor</h3><p class="prog-t">${esc(j.title)}</p></div>
      <div class="meter" aria-hidden="true"><i data-bar data-pct="${Math.max(3, pct).toFixed(1)}"></i></div>
      <ol class="steps">${STEPS[k].map((s, i) => `<li${i < idx ? ' class="done"' : i === idx ? ' class="on"' : ""}>${esc(s)}</li>`).join("")}</ol>
      ${j.step ? `<p class="hint">${esc(j.step)}</p>` : ""}
      <p class="hint" aria-live="off">Geçen süre <span data-el>${mmss(el)}</span> · genellikle ${estDk(k)} dk</p>
      ${j.sync ? "" : `<p class="hint">Bu sekme açık kaldığı sürece devam eder; başka sayfalara geçebilirsiniz.</p>`}</div>`);
    sayacBoya(out);
    return;
  }
  if (j.state === "err") {
    const cta = j.neden ? planCta("linkbtn") : "";
    let metin = trErr({ message: j.err || "İşlem tamamlanamadı." });
    // Adres okunamadıysa aynı isteği yinelemek yerine formdaki görünür web adresi alanı işaretlenir ve oraya götürülür
    const u = !cta && /\b(site|web|adres)/i.test(metin) ? [...document.querySelectorAll("#f [inputmode=url]")].find(x => !x.disabled && !x.closest("[hidden]")) : null;
    if (u && k === "sekans") {
      const et = (u.labels?.[0]?.textContent || "").trim(), cm = metin.split(/(?<=\.)\s+/);
      if (et && /okunamad/i.test(cm[0] || "")) metin = [`${et} okunamadı.`, ...cm.slice(1)].join(" ");
    }
    const duz = u ? `<button type="button" class="btn btn-g btn-s" data-adres-duzelt>${ic("pen", 16)}Adresi düzelt</button>` : "";
    htmlYaz(out, `<div class="res-b">${hataKutu({ baslik: `${mad(k)} tamamlanamadı`, metin, yenile: u ? "" : `data-reset="${esc(k)}"`, ek: duz + cta, destek: !cta, alert: true, cls: "hk-k" })}</div>`);
    if (u) {
      const ilk = !document.getElementById("adres-hata");
      u.setAttribute("aria-invalid", "true");
      if (ilk) htmlEkle(u, "afterend", `<p class="hint f-hata" id="adres-hata">${ic("alert", 16)}<span>Bu adres okunamadı. Adresi kontrol edip yeniden gönderin.</span></p>`);
      u.setAttribute("aria-describedby", "adres-hata");
      const git = () => { (document.getElementById("adres-hata") || u).scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); u.focus({ preventScroll: true }); u.select?.(); }; // T15 P3: alanın hemen altındaki hata satırı ortalanır; 390'da yapışkan gönder alanının altında kalmaz
      out.querySelector("[data-adres-duzelt]").onclick = git;
      if (ilk) u.addEventListener("input", () => { u.removeAttribute("aria-invalid"); u.removeAttribute("aria-describedby"); document.getElementById("adres-hata")?.remove(); }, { once: true });
      // Doğrulama hatası yeni geldiyse odak ilk hatalı alana gider (kullanıcı başka bir alana yazmıyorsa; yeniden çizimde tekrar odaklanmaz)
      const ae = document.activeElement;
      if (!j.odaklandi && (!ae || ae === document.body || out.contains(ae) || ae.matches?.("[type=submit], .form-alt *"))) { j.odaklandi = true; git(); }
    }
    return;
  }
  htmlYaz(out, RESULT[k](j) + "");
  sayacBoya(out);
  if (j.gecmis) htmlEkle(out.querySelector(".res-h .row") || out.querySelector(".res-h"), "beforeend", `<span class="pill" title="Geçmişten açıldı">${ic("clock", 16)}Geçmiş · ${esc(fmtDT(j.t0))}</span>`);
  // Eylem sırası: birincil eylemler; hemen altında klasör/paylaşım kutusu.
  // Kutu eylem satırının altına alındı: üstte ikinci bir "Klasöre kaydet/Paylaş" düğmesi gerekmez (tek kaydet, tek paylaş).
  const ks = klasorSec(k), ps = paySec(k), rb = out.querySelector(".res-b"), ra = rb?.querySelector(":scope>.res-act");
  // "Yeni çalışma" sonuç kartında tekrarlanmaz: üst bardaki tek düğme (shell → yeniBtn) formu temizler
  if (ra && !ra.children.length) ra.hidden = true;
  if ((ks || ps) && rb) {
    const kutu = `<div class="res-s">${ks}${ps}</div>`;
    // SEO raporunda önce bulgular okunur; kaydet/paylaş kutusu raporun en sonuna gelir.
    if (k === "seo") { htmlEkle(rb, "beforeend", kutu); return; }
    // Eylemi açıklayan ipucu satırı ve SEO rapor alanı eylemlerle birlikte kalsın; kutu onların altına gelir.
    let cap = ra;
    while (cap?.nextElementSibling?.matches("p.hint,#seo-frame")) cap = cap.nextElementSibling;
    if (cap) htmlEkle(cap, "afterend", kutu); else htmlEkle(rb, "beforeend", kutu);
  }
}
const linkBtn = (u, t, cls = "btn-g") => (safeUrl(u) ? `<a class="btn ${cls} btn-s" href="${esc(safeUrl(u))}" target="_blank" rel="noopener">${t}</a>` : "");
// Özet şeridinde uzun metin değerleri (toplantı adı, unvan) bir kademe küçük yazılır: istatistik puntosunda iki satıra kırılmasın
const kvUzun = v => typeof v === "string" && !/^[\d\s.,:/%+-]+$/.test(v) && Array.from(v).length > 16;
const kv = (rows, cls = "") => `<div class="kv${cls ? " " + cls : ""}">${rows.filter(r => r[1] !== undefined && r[1] !== null && r[1] !== "").map(([a, v]) => `<div><span>${esc(a)}</span><b${kvUzun(v) ? ' class="uz"' : ""}>${esc(v)}</b></div>`).join("")}</div>`;
// SEO çalışmasının adı her yerde aynı: protokol, baştaki www. ve sondaki / atılmış tam adres (geçmiş kaydı ve formla aynı)
const seoAdres = u => String(u || "").trim().replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/+$/, "");
const resHead = (t, pill = "") => `<div class="res-h"><div class="row res-t"><h3>${esc(t).replace(/\./g, ".<wbr>")}</h3><span class="pill ok">${ic("check", 16)}Hazır</span>${pill}</div></div>`;
function urlRows(f) {
  return [...f.querySelectorAll("[data-url]")];
}

// ---------- Rakip analizi ----------
function pageRakip() {
  const b = S.ben, fp = FIRMA.v || {};
  firmaIste("rakip");
  toolShell("rakip", `<form id="f" data-sk-noform>
    <fieldset class="fgrp"><legend>Firmanız</legend>
      <div class="f"><label for="cn">Firma adınız</label><input class="in" id="cn" required maxlength="150" autocomplete="organization" value="${esc(fp.firma_adi || b.sirket || "")}"></div>
      <div class="f"><label for="cw">Web siteniz</label><input class="in" id="cw" inputmode="url" placeholder="ornek.com" required value="${esc(fp.web || "")}"></div>
    </fieldset>
    <fieldset class="fgrp"><legend>Rakip siteleri <span class="hint">(1–5)</span></legend>
      <div id="urls" class="urls"></div>
      <button type="button" class="btn btn-g btn-s" id="add">${ic("plus", 16)}Rakip ekle</button>
    </fieldset>
    <fieldset class="fgrp"><legend>Teslim</legend>
      <label class="chk"><input type="checkbox" id="mail" checked><span>Sunum linkini e-postama da gönder</span></label>
    </fieldset>
    <div id="m"></div>
    ${formAlt("rakip", `<button class="btn btn-p btn-w" type="submit">Analizi başlat</button>`)}
  </form>`);
  const f = document.getElementById("f"), box = document.getElementById("urls");
  const add = (v = "") => {
    if (box.children.length >= 5) return;
    const i = box.children.length + 1;
    // Kilitli (plan dışı) formda örnek metin dolu değer gibi okunmasın
    const ph = f.classList.contains("kilitli") ? "" : ` placeholder="rakip${i}.com"`;
    htmlEkle(box, "beforeend", `<div class="row"><input class="in" data-url inputmode="url"${ph} aria-label="Rakip ${i}" value="${esc(v)}"><button type="button" class="iconbtn" data-rm aria-label="Adresi kaldır" title="Kaldır">${ic("x", 16)}</button></div>`);
    document.getElementById("add").hidden = box.children.length >= 5 || f.classList.contains("kilitli");
  };
  const pr = String(fp.rakipler || "").split(/[,;\n]+/).map(x => x.trim()).filter(x => /\.[a-z]{2,}/i.test(x)).slice(0, 5);
  if (pr.length) pr.forEach(u => add(u)); else { add(); add(); }
  document.getElementById("add").onclick = () => { add(); box.lastElementChild.querySelector("input").focus(); };
  box.onclick = e => { if (e.target.closest("[data-rm]") && box.children.length > 1) { e.target.closest(".row").remove(); document.getElementById("add").hidden = false; } };
  f.onsubmit = async e => {
    e.preventDefault();
    const site = normUrl(f.cw.value);
    if (!site) return setMsg("m", "err", "Web sitenizi geçerli bir adres olarak girin (ör. ornek.com).");
    const raw = urlRows(f).map(i => i.value.trim()).filter(Boolean);
    const urls = raw.map(normUrl);
    if (!urls.length) return setMsg("m", "err", "En az bir rakip sitesi girin.");
    if (urls.some(u => !u)) return setMsg("m", "err", "Rakip adreslerinden biri geçersiz görünüyor.");
    const btn = f.querySelector("[type=submit]");
    busy(btn, true, "Başlatılıyor…"); setMsg("m");
    const name = f.cn.value.trim();
    const res = await startAsync("rakip", { company_name: name, company_website: site, manual_competitor_urls: [...new Set(urls)], eposta: f.mail.checked }, `${name} · ${urls.length} rakip`);
    if (!res.success) { busy(btn, false); return setMsg("m", "err", esc(res.message) + (res.neden ? ` <a href="#/fiyatlar">Planlar →</a>` : "")); }
    render();
  };
}
// Sonuç düzeni: özet şeridi → eylem satırı (.res-act; "Yeni çalışma" düğmesini renderJob ekler) → klasör/paylaşım kutusu → içerik
const RESULT = {
  rakip: j => {
    const r = j.res || {};
    const ac = linkBtn(r.slides_view_url, `Sunumu aç${ic("ext", 16)}`, "btn-p") + linkBtn(r.slides_url, `Google Slides'ta düzenle${ic("ext", 16)}`);
    const pdf = linkBtn(r.slides_pdf_url, `${ic("down", 16)}PDF indir`);
    return `${resHead(mad("rakip"), r.slideCount ? `<span class="pill">${esc(r.slideCount)} slayt</span>` : "")}
    <div class="res-b">${kv([["Analiz", j.title], ["Öne çıkan rakip", r.rakip_adi], ["Süre", r.elapsed_seconds ? mmss(r.elapsed_seconds) : j.gecmis ? "" : mmss((Date.now() - j.t0) / 1000)]], "ozet")}
    <div class="act res-act">${ac}${pdf}</div>
    <p class="hint">Sunum Google Slides'ta oluşturuldu; düzenleyip müşterinizle paylaşabilirsiniz.</p></div>`;
  },
  sekans: j => {
    const r = j.res || {}, rep = skData(r), n = rep ? skSteps(rep).length : 0;
    const ac = linkBtn(r.presentationViewUrl || r.presentationUrl, `Sekansı aç${ic("ext", 16)}`, "btn-p") + linkBtn(r.presentationUrl, `Düzenle${ic("ext", 16)}`);
    // T13 P2: paylaşım tek düğmeyle (aşağıdaki Paylaşım linki bölümü); sonuç satırında ikinci kopyalama düğmesi yok
    return `${resHead(mad("sekans"))}
    <div class="res-b">${kv([["Firma", r.company || j.title], ["Adım", n || ""]], "ozet")}
    <div class="act res-act">${ac}</div>
    <p class="hint">Dokümanda cold call senaryosu, itiraz karşılama cümleleri ve LinkedIn mesaj adımları yer alır.</p>${skExportHtml(r)}</div>`;
  },
  seo: j => seoResult(j.res.sonuc || {}),
  briefing: j => {
    const r = j.res.sonuc || {};
    const ac = linkBtn(r.presentationViewUrl || r.presentationUrl, `Sunumu aç${ic("ext", 16)}`, "btn-p") + linkBtn(r.presentationUrl, `Düzenle${ic("ext", 16)}`);
    return `${resHead(mad("briefing"), r.deal_pct_label ? `<span class="pill">${esc(r.deal_pct_label)}</span>` : "")}
    <div class="res-b">${kv([["Firma", r.firma_adi || r.company], ["Kişi", r.kisi_adi || r.person], ["Firma skoru", r.f_skor], ["Kişi skoru", r.k_skor]], "ozet")}
    <div class="act res-act">${ac}</div>
    <div class="sec">${kv([["Toplantı", r.toplanti_tarihi], ["En uygun hizmet", r.en_uygun_hizmet], ["Slayt", r.slideCount]], "sat")}</div>
    ${r.message ? `<p class="hint">${esc(r.message)}</p>` : ""}</div>`;
  },
  fireflies: j => ffResult(j),
};

// ---------- Paylaşım linki (/r/<id>) ----------
// Çıktı yalnız kullanıcı "Paylaşım linki oluştur"a basınca kaydedilir; içerik sade markdown olarak saklanır,
// e-postalar sunucuda maskelenir. Paylaşım kullanım hakkından düşmez (araç çağrısı yok, yalnız app_cikti_paylas).
const PAY_URL = id => `${SITE}/r/${encodeURIComponent(id)}`;
const mdT = s => String(s ?? "").replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
const mdLine = s => String(s ?? "").replace(/\s+/g, " ").trim();
const mdLink = (u, t) => { const x = safeUrl(u); return x && x.startsWith("https://") && x.length <= 2000 ? `[${mdLine(t).replace(/[\[\]]/g, "")}](${x.replace(/\(/g, "%28").replace(/\)/g, "%29")})` : ""; };
const mdList = arr => (Array.isArray(arr) ? arr.map(x => mdLine(asText(x))).filter(Boolean).map(x => "- " + x).join("\n") : "");
const mdKv = rows => rows.filter(r => r[1] !== undefined && r[1] !== null && mdLine(r[1]) !== "").map(([a, v]) => `- **${a}:** ${mdLine(v)}`).join("\n");
const mdSec = (h, body) => (mdT(body) ? `## ${h}\n\n${mdT(body)}` : "");
const mdJoin = (...p) => p.map(mdT).filter(Boolean).join("\n\n");
const mdSkor = (v, ek = "") => (v !== "" && v != null && Number.isFinite(Number(v)) ? `${Number(v)}/100${ek}` : "");
const PAY_MD = {
  rakip: j => {
    const r = j.res || {};
    return { b: `${mad("rakip")} — ${j.title || r.rakip_adi || ""}`, m: mdJoin(
      mdKv([["Analiz", j.title], ["Öne çıkan rakip", r.rakip_adi], ["Slayt", r.slideCount]]),
      mdSec("Sunum", [mdLink(r.slides_view_url, "Sunumu aç"), mdLink(r.slides_pdf_url, "PDF indir")].filter(Boolean).map(x => "- " + x).join("\n"))) };
  },
  sekans: j => {
    const r = j.res || {}, rep = skData(r);
    const steps = rep ? skSteps(rep) : [];
    // Gönderen yer tutucusu ([Adınız]) olduğu gibi kalır: paylaşılan sayfada hazırlayanın adı yer almaz
    const ctx = rep ? { firma: skCtx(r, rep).firma, yazar: "" } : {};
    const link = String(r.presentationViewUrl || r.presentationUrl || "");
    return { b: `${mad("sekans")}${r.company ? " — " + r.company : ""}`, m: mdJoin(
      mdKv([["Firma", r.company], ["Adım", steps.length || ""]]),
      ...steps.map((s, i) => `### ${i + 1}. ${mdLine(skHead(s))} (${SK_KANAL[s.kanal] || "Adım"})\n\n${mdJoin(s.konu ? `**Konu:** ${mdLine(skPh(s.konu, "insan", ctx))}` : "", s.amac ? `**Amaç:** ${mdLine(s.amac)}` : "", skPh(s.metin, "insan", ctx))}`),
      !steps.length && !/\/api\/rapor/.test(link) ? mdLink(link, "Sekans dokümanını aç") : "") };
  },
  seo: j => {
    const r = seoTemiz((j.res && j.res.sonuc) || {}) || {}, sc = r.seo_score || {}, pi = r.page_info || {}, g = r.generated_content || {}, c = g.content || {};
    const kw = seoKw(r.keywords);
    const host = seoAdres(r.url);
    return { b: `${mad("seo")}${host ? " — " + host : ""}`, m: mdJoin(
      mdKv([["Adres", r.url], ["SEO puanı", mdSkor(sc.total, sc.level ? " · " + sc.level : "")]]),
      mdSec("Sayfa", mdKv([["Başlık", pi.title || "Başlık yok"], ["Meta açıklama", pi.meta_description || "Meta açıklama yok"], ["H1", pi.h1]])),
      mdSec("Düzeltilmesi gerekenler", mdList(r.issues)),
      mdSec("Anahtar kelimeler", kw.map(t => { const ek = [["hacim", t.volume], ["rekabet", t.competition], ["niyet", t.intent]].filter(x => x[1] != null && mdLine(asText(x[1]))).map(([a, v]) => a + " " + mdLine(asText(v))).join(", "); return `- **${mdLine(asText(t.keyword))}**${ek ? " — " + ek : ""}`; }).join("\n")),
      mdSec("Hazır içerik önerisi", mdKv([["SEO başlığı", g.seo_title], ["Meta açıklama", g.meta_description], ["URL", g.slug ? "/" + String(g.slug).replace(/^\//, "") : ""]])),
      c.intro || (Array.isArray(c.sections) && c.sections.length) ? mdSec("Makale taslağı", mdJoin(c.intro, ...(Array.isArray(c.sections) ? c.sections : []).filter(s => s && (s.h2 || s.content)).map(s => mdJoin(s.h2 ? `### ${mdLine(s.h2)}` : "", mdT(s.content))),
        Array.isArray(c.faq) && c.faq.some(q => q && q.question) ? `### Sık sorulan sorular\n\n${c.faq.filter(q => q && q.question).map(q => mdJoin(`**${mdLine(q.question)}**`, mdT(q.answer))).join("\n\n")}` : "", c.conclusion)) : "") };
  },
  briefing: j => {
    const r = (j.res && j.res.sonuc) || {};
    return { b: `${mad("briefing")} — ${r.firma_adi || r.company || j.title || ""}`, m: mdJoin(
      mdKv([["Firma", r.firma_adi || r.company], ["Kişi", r.kisi_adi || r.person], ["Toplantı", r.toplanti_tarihi], ["En uygun hizmet", r.en_uygun_hizmet], ["Firma skoru", r.f_skor], ["Kişi skoru", r.k_skor], ["Fırsat", r.deal_pct_label]]),
      mdSec("Hazırlık sunumu", mdLink(r.presentationViewUrl, "Sunumu aç")), r.message) };
  },
  fireflies: j => {
    const a = (j.res && j.res.analiz) || {}, meta = (j.res && j.res.meta) || {}, bant = a.bant || {};
    return { b: `${mad("fireflies")} — ${meta.title || j.title || ""}`, m: mdJoin(
      mdKv([["Toplantı", meta.title || j.title], ["Tarih", meta.date ? fmtDT(meta.date) : ""], ["Süre", meta.duration ? Math.round(meta.duration) + " dk" : ""], ["Satış aşaması", a.asama], ["Puan", mdSkor(a.skor)]]),
      mdSec("Özet", mdJoin(a.ozet, a.skor_gerekce)),
      mdSec("Konuşma oranı", (Array.isArray(meta.oranlar) ? meta.oranlar : []).map(o => `- ${mdLine(o && o.ad)}: %${Math.round(Number(o && o.pay) || 0)}`).join("\n")),
      mdSec("Güçlü yönler", mdList(a.guclu)), mdSec("Gelişim alanları", mdList(a.gelisim)),
      mdSec("İtirazlar", (Array.isArray(a.itirazlar) ? a.itirazlar : []).map(i => mdJoin(`**“${mdLine(i && i.itiraz)}”**`, i && i.nasil_yanitlandi ? `Verilen yanıt: ${mdLine(i.nasil_yanitlandi)}` : "", i && i.oneri ? `**Öneri:** ${mdLine(i.oneri)}` : "")).join("\n\n")),
      mdSec("BANT", mdKv([["Bütçe", bant.butce], ["Yetki", bant.yetki], ["İhtiyaç", bant.ihtiyac], ["Zamanlama", bant.zamanlama]])),
      mdSec("Sonraki adımlar", (Array.isArray(a.sonraki_adimlar) ? a.sonraki_adimlar : []).map(s => `- ${mdLine(asText(s && (s.adim || s)))}${s && s.sorumlu ? " — " + mdLine(s.sorumlu) : ""}${s && s.tarih ? " (" + mdLine(s.tarih) + ")" : ""}`).join("\n")),
      mdSec("Riskler", mdList(a.riskler)),
      mdSec("Takip e-postası taslağı", a.takip_epostasi)) };
  },
};
function paySec(k) {
  const j = JOBS[k];
  if (!j || j.state !== "done" || !PAY_MD[k]) return "";
  if (j.pay && j.payU === S.session?.user?.id) {
    const u = PAY_URL(j.pay);
    return `<div class="sec" id="pay-sec"><h4>Paylaşım linki</h4>
      <input class="in pay-in" readonly value="${esc(u)}" aria-label="Paylaşım linki" data-pay-in>
      <div class="row bas"><button class="btn btn-g btn-s" type="button" data-copy="${esc(u)}">Kopyala</button>${linkBtn(u, "Aç")}</div>
      <p class="form-not">Bağlantıyı bilen herkes bu çıktıyı görebilir. Paylaşımı Hesabım › Paylaşılan çıktılar bölümünden kapatabilirsiniz.</p></div>`;
  }
  return `<div class="sec" id="pay-sec"><h4>Paylaşım linki</h4>
    <p class="form-lead">Bu çıktının herkese açık, salt okunur bir sayfasını oluşturur. E-posta adresleri maskelenir; kullanım hakkınızdan düşmez.</p>
    <div id="pay-m"></div><button class="btn btn-g btn-s" type="button" data-paylas="${esc(k)}">Paylaşım linki oluştur</button></div>`;
}
function payErr(e) {
  const c = String((e && e.code) || "");
  if (c === "54000") return "Bugünkü paylaşım sınırına ulaştınız (günde 30 link). Yarın tekrar deneyin.";
  if (c === "22023") return "Çıktı boş ya da paylaşım için çok uzun.";
  if (c === "P0002") return "Bu paylaşım bulunamadı; liste yenilendi.";
  return hataMetni(e, "Paylaşım şu an yapılamadı. Biraz sonra tekrar deneyin.").t;
}
async function paylas(k, btn) {
  const j = JOBS[k];
  if (!j || j.state !== "done" || !PAY_MD[k]) return;
  let o = null;
  try { o = PAY_MD[k](j); } catch {}
  const m = o ? mdT(o.m) : "";
  if (!m) return setMsg("pay-m", "err", "Bu çıktıda paylaşılacak içerik bulunamadı.");
  if (new TextEncoder().encode(m).length > 204800) return setMsg("pay-m", "err", "Çıktı paylaşım için çok uzun (en fazla 200 KB).");
  const uid = S.session?.user?.id;
  setMsg("pay-m", "", "");
  busy(btn, true, "Link oluşturuluyor…");
  try {
    // mad(k): sunucuya giden başlık yedeği (o.b boşsa), gösterim değil
    const id = await rpc("app_cikti_paylas", { p_modul: k, p_baslik: mdLine(o.b).slice(0, 200) || mad(k), p_icerik: m });
    if (!/^[A-Za-z0-9_-]{22}$/.test(String(id))) throw new Error("gecersiz_yanit");
    if (JOBS[k] !== j || S.session?.user?.id !== uid) return;
    j.pay = id; j.payU = uid; saveJobs();
    PAY = { list: null, err: "", yuk: false };
    if (route === k) renderJob(k);
    toast("Paylaşım linki hazır ✓");
  } catch (e) {
    busy(btn, false);
    if (JOBS[k] === j && route === k) setMsg("pay-m", "err", esc(payErr(e)));
  }
}
// Hesabım › Paylaşılan çıktılar: yalnız bu bölüm yeniden çizilir (formlara yazılanlar silinmez)
let PAY = { list: null, err: "", yuk: false };
function payBolum() {
  if (PAY.list === null && !PAY.err && !PAY.yuk) payYukle();
  const acik = PAY.list ? PAY.list.filter(x => !x.paylasim_iptal).length : 0;
  let body;
  if (PAY.err) body = hataKutu({ baslik: "Paylaşılan çıktılar yüklenemedi", metin: PAY.err.replace(/^Paylaşılan çıktılar yüklenemedi\.\s*/, "") || "Bağlantınızı kontrol edip yeniden deneyin.", yenile: "data-pay-yenile" });
  else if (!PAY.list) body = sk(2, { s: true, sr: "Paylaşılan çıktılar yükleniyor…" });
  else if (!PAY.list.length) body = `<p class="hs-yok">Henüz paylaştığınız bir çıktı yok. Araç sonuçlarındaki "Paylaşım linki oluştur" düğmesiyle bağlantı açabilirsiniz.</p>`;
  else body = `<div class="rows">${PAY.list.map(payRow).join("")}</div>`;
  return `<div class="hs-b" id="pay-bolum"><div class="hs-h"><h3>Paylaşılan çıktılar</h3>${PAY.list && PAY.list.length ? `<span class="pill ${acik ? "info" : ""}">${acik} açık</span>` : ""}</div>
    <p class="hint">Kapattığınız bağlantı hemen geçersiz olur; açan kişi "Bu bağlantı artık geçerli değil" mesajını görür.</p>
    <div id="paym"></div>${body}</div>`;
}
function payRow(x) {
  const acik = !x.paylasim_iptal, u = PAY_URL(x.paylas_id);
  return `<div class="rw s hs-r"><div class="rw-b"><span class="rw-t">${esc(kAd(x.modul, x.baslik))}</span><span class="rw-m">${esc(mad(x.modul) || x.modul)} · ${esc(fmtDT(x.olusturma))}</span></div>
    <div class="rw-a"><span class="pill ${acik ? "ok" : ""}">${acik ? "Açık" : "Kapalı"}</span>${acik ? `<button class="btn btn-g btn-s" type="button" data-copy="${esc(u)}">Linki kopyala</button>${linkBtn(u, "Aç")}<button class="btn btn-d btn-s" type="button" data-pay-kapat="${esc(x.id)}">Paylaşımı kapat</button>` : ""}</div></div>`;
}
async function payYukle() {
  const o = PAY;
  o.yuk = true; o.err = "";
  try { const r = await rpc("app_cikti_listem"); o.list = Array.isArray(r) ? r : []; }
  catch (e) { o.list = null; const t = payErr(e); o.err = /^Paylaşım şu an/.test(t) || /^Bu paylaşım/.test(t) ? "Paylaşılan çıktılar yüklenemedi. Biraz sonra tekrar deneyin." : t; }
  o.yuk = false;
  if (o === PAY) payCiz();
}
function payCiz() { const el = document.getElementById("pay-bolum"); if (el) htmlYaz(el, payBolum(), "dis"); }
async function payKapat(id, btn) {
  const o = PAY;
  setMsg("paym", "", "");
  busy(btn, true, "Kapatılıyor…");
  try {
    await rpc("app_cikti_iptal", { p_id: id });
    if (o !== PAY) return;
    const x = (o.list || []).find(r => r.id === id);
    if (x) {
      x.paylasim_iptal = true;
      for (const k of Object.keys(JOBS)) if (JOBS[k] && JOBS[k].pay === x.paylas_id) { delete JOBS[k].pay; delete JOBS[k].payU; }
      saveJobs();
    }
    payCiz();
    toast("Paylaşım kapatıldı");
  } catch (e) {
    if (o !== PAY) return;
    if (String(e && e.code) === "P0002") { hataBildir(e, { metin: payErr(e) }); PAY = { list: null, err: "", yuk: false }; payCiz(); return; }
    busy(btn, false);
    setMsg("paym", "err", esc(payErr(e)));
  }
}

// ---------- Ekip ve ekip klasörü ----------
// Yeni RPC'ler doğrudan sb.rpc ile çağrılır: rpc() PGRST202'de bütün paneli "kurulum" ekranına alır
async function erpc(fn, args) {
  const { data, error } = await sb.rpc(fn, args || {});
  if (error) throw error;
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
const DAVET_NEDEN = {
  gecersiz: ["err", "Bu davet geçersiz ya da süresi dolmuş. Ekip sahibinden yeni bir davet isteyin.", true],
  kendi: ["err", "Bu davet sizin ekibinize ait; kendi davetinizi kabul edemezsiniz.", true],
  onay: ["warn", "Daveti kabul etmeden önce e-posta adresinizi doğrulayın. Gelen kutunuzdaki doğrulama bağlantısına tıklayıp tekrar deneyin.", false],
  eposta: ["warn", "Bu davet başka bir e-posta adresine gönderilmiş. Davetin geldiği e-posta adresiyle giriş yapın.", false],
  baska_ekip: ["err", "Zaten başka bir ekiptesiniz. Bu daveti kabul etmek için önce Hesabım › Ekip bölümünden mevcut ekipten ayrılın.", true],
  sahip: ["err", "Kendi ekibinizde kullanıcılar var; başka bir ekibe katılamazsınız.", true],
  sahip_plan: ["err", "Ekip sahibinin planı şu an etkin değil. Ekip sahibiyle iletişime geçin.", true],
  koltuk: ["err", "Bu ekip dolu. Ekip sahibinin yer açması gerekiyor.", true],
};
let DAVET = { sonuc: null };
function pageDavet() {
  const j = davetBekleyen(), b = S.ben, r = DAVET.sonuc;
  let body;
  if (r && r.ok) {
    body = `${msg("ok", `${ic("check", 16)}<span><b>${esc(ekipAd(r.sahip))}</b> ekibine katıldınız. Araçlardaki kullanımınız ekip planından düşer; ekip klasörünü birlikte kullanırsınız.</span>`)}
      <div class="dv-a"><a class="btn btn-p btn-w" href="#/panel">${panelGit()}</a><a class="btn btn-g btn-w" href="#/klasor">Klasörü aç</a></div>`;
  } else if (!j) {
    body = `${msg("info", "Bekleyen bir ekip davetiniz yok. Davet bağlantısını e-postanızdan yeniden açabilirsiniz.")}
      <div class="dv-a"><a class="btn btn-g btn-w" href="#/panel">${panelGit()}</a></div>`;
  } else {
    body = `<p class="dv-p">Sales Corner'da bir ekibe davet edildiniz. Daveti <b>${esc(b.email)}</b> hesabıyla kabul ediyorsunuz.</p>
      <ul class="dv-l">
        <li>${ic("check", 16)}<span>Araçları kullandığınızda kullanım ekip sahibinin plan hakkından düşer.</span></li>
        <li>${ic("check", 16)}<span>Ekip klasörüne kaydettiğiniz çıktıları ekipteki herkes görür.</span></li>
        <li>${ic("check", 16)}<span>İstediğiniz zaman Hesabım › Ekip bölümünden ayrılabilirsiniz.</span></li></ul>
      <div class="dv-a"><button class="btn btn-p btn-w" type="button" data-davet-kabul>Daveti kabul et</button><button class="btn btn-g btn-w" type="button" data-davet-red>Vazgeç</button></div>
      <div id="dvm"></div>
      <p class="dv-o"><button class="linkbtn" type="button" data-logout>Başka hesapla giriş yap</button></p>`;
  }
  // Sade kabuk: sol menü, üst bar ve durum şeridi çizilmez (ortalı tek kart)
  htmlYaz($app, `<main class="auth-main solo"><div class="auth-card dv"><a class="brand" href="${SITE}/">${logo()}</a>
    <h1>Ekip daveti</h1><p class="sub">Ekip arkadaşlarınızla aynı planı ve klasörü kullanın.</p>${body}</div></main>`);
}
async function davetKabul(btn) {
  const j = davetBekleyen();
  if (!j) return render();
  setMsg("dvm", "", "");
  busy(btn, true, "Katılıyorsunuz…");
  let r;
  try { r = await erpc("app_ekip_kabul", { p_jeton: j }); }
  catch (e) { busy(btn, false); return setMsg("dvm", "err", esc(ekErr(e, "Davet şu an kabul edilemedi. Biraz sonra tekrar deneyin."))); }
  if (r && r.ok) {
    store.set("davet", null);
    DAVET = { sonuc: r };
    EKIP = ekipBos(); KLASOR = klasorBos();
    await loadBen();
    if (!S.ben) return render();
    toast(r.zaten ? "Zaten bu ekiptesiniz ✓" : "Ekibe katıldınız ✓");
    if (route === "davet") pageDavet(); else go("davet");
    return;
  }
  const n = DAVET_NEDEN[r && r.neden] || ["err", "Davet şu an kabul edilemedi. Biraz sonra tekrar deneyin.", false];
  busy(btn, false);
  if (n[2]) store.set("davet", null);
  setMsg("dvm", n[0], esc(n[1]));
  if (n[2] && btn) btn.remove();
}

// --- Ekip klasörü (#/klasor) ---
const klasorBos = () => ({ v: null, err: "", yuk: false, acik: "", ic: {}, icErr: "", sil: "" });
let KLASOR = klasorBos();
function pageKlasor() {
  const ekip = klasorEkip(), b = S.ben || {};
  // T15 P1: denemede, Başlangıç'ta ve süre dolunca "Ekibi yönet" Hesabım'da yalnız "plan seçin" diyen bir sekmeye çıkıyordu (çıkmaz yol).
  // Bu durumda düğme doğrudan çok kullanıcılı planı seçtirir (mevcut plan listesi; ödeme formunu açar, ödeme başlatmaz).
  const ekipPlan = (S.planlar || PLAN_FALLBACK).find(p => Number(p.koltuk) > 1 && p.aylik_tl);
  const ekipUst = !ekip && ekipPlan && (b.plan === "deneme" || b.plan === "baslangic" || !b.aktif);
  const ekipBtn = ekip ? "" : ekipUst
    ? `<a class="btn btn-g btn-s" href="#/fiyatlar" data-yukselt="${esc(ekipPlan.kod)}" data-ipucu="${esc(`${planAdi(ekipPlan.kod, ekipPlan.ad)} planında ${fmtN(ekipPlan.koltuk)} kullanıcı dahil`)}" aria-describedby="ekip-ip">${ic("user", 16)}<span>${esc(planAdi(ekipPlan.kod, ekipPlan.ad))} planını seç</span><span id="ekip-ip" hidden>${esc(`${planAdi(ekipPlan.kod, ekipPlan.ad)} planında ${fmtN(ekipPlan.koltuk)} kullanıcı dahil`)}</span></a>`
    : `<a class="btn btn-g btn-s" href="#/hesap" data-hs="ekip">Ekibi yönet</a>`;
  shell(`${ph(esc(klasorAd()), ekip ? "Ekipteki herkesin kaydettiği çıktılar burada toplanır." : "Kaydettiğiniz çıktılar burada saklanır. Profesyonel planda ekip arkadaşlarınızla paylaşılır.",
    `<div class="kl-a">${ekipBtn}<button class="iconbtn" type="button" data-klasor-yenile aria-label="Yenile" title="Yenile">${ic("refresh", 16)}</button></div>`)}<div id="klasor-ic">${klasorIc()}</div>`);
}
// T15 P1: boş klasörde birincil eylem doğrudan açık ilk araca gider (Genel bakış üzerinden ikinci tıklama yok); açık araç yoksa Genel bakış.
function klasorBosEylem() {
  const m = S.ben?.aktif ? MODS.find(x => x.k !== "takip" && durum(x.k).ok) : null;
  return m ? `<a class="btn btn-p bos-a" href="#/${m.k}">${ic(m.ik, 16)}<span>${esc(mad(m.k))} başlat</span></a>` : `<a class="btn btn-p bos-a" href="#/panel">${panelGit()}</a>`;
}
function klasorIc() {
  const o = KLASOR;
  if (o.v === null && !o.err && !o.yuk) klasorYukle();
  if (o.err) return hataKutu({ baslik: "Klasör yüklenemedi", metin: o.err.replace(/^Klasör yüklenemedi\.\s*/, ""), yenile: "data-klasor-yenile", cls: "hk-c" });
  if (!o.v) return sk(4, { sr: "Klasör yükleniyor…", cls: "isk-c" });
  const ls = Array.isArray(o.v.liste) ? o.v.liste : [];
  if (!ls.length) return `<div class="empty"><span class="big" aria-hidden="true">${ic("folder", 20)}</span><b>Klasör henüz boş</b><p>Bir aracı çalıştırdıktan sonra sonuç sayfasındaki <b>"${esc(klasorA())} kaydet"</b> düğmesiyle çıktıyı buraya ekleyebilirsiniz.</p>${klasorBosEylem()}</div>`;
  return `<div id="klm"></div><div class="rows kl">${ls.map(klasorRow).join("")}</div>`;
}
// Klasör metni md* yardımcılarının ürettiği sade Markdown'dır: başlık, madde, kalın ve https bağlantısı okunur biçimde gösterilir.
// Önce her satır kaçırılır; yalnız bu dört kalıp etikete çevrilir. Kopyalanan metin ham Markdown olarak kalır.
const mdAc = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const mdSatir = s => esc(s)
  .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
  .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, (a, t, u) => { const x = safeUrl(mdAc(u)); return x ? `<a href="${esc(x)}" target="_blank" rel="noopener">${t}</a>` : a; });
function mdHtml(src) {
  const out = []; let ul = null, p = null;
  const kapat = () => {
    if (ul) { out.push(`<ul>${ul.join("")}</ul>`); ul = null; }
    if (p) { out.push(`<p>${p.join("<br>")}</p>`); p = null; }
  };
  for (const ham of String(src ?? "").replace(/\r\n?/g, "\n").split("\n")) {
    const l = ham.trimEnd(), h = /^(#{1,3})\s+(.+)$/.exec(l), li = /^\s*[-*]\s+(.+)$/.exec(l);
    if (!l.trim()) kapat();
    else if (h) { kapat(); const n = h[1].length + 2; out.push(`<h${n}>${mdSatir(h[2])}</h${n}>`); }
    else if (li) { if (p) kapat(); (ul || (ul = [])).push(`<li>${mdSatir(li[1])}</li>`); }
    else { if (ul) kapat(); (p || (p = [])).push(mdSatir(l.trim())); }
  }
  kapat();
  return out.join("");
}
// data-* öznitelikleri metin döner; RPC kimlikleri sayı. Karşılaştırma String ile, gönderim sayı ile.
const ekNum = v => (/^\d+$/.test(String(v)) ? Number(v) : v);
function klasorRow(x, i) {
  const o = KLASOR, acik = o.acik !== "" && String(o.acik) === String(x.id), id = esc(x.id);
  const kimAd = o.v && o.v.ekip ? (x.ben ? "Siz" : x.kaydeden || "") : "", kim = kimAd ? `<span class="ayr"> · </span><span class="nw">${esc(kimAd)}</span>` : ""; // T15 P3: kaydeden adı yoksa sarkan ayraç basılmaz
  let icerik = "";
  if (acik) {
    const t = o.ic[x.id];
    icerik = `<div class="rw-x">${o.icErr ? msg("err", esc(o.icErr))
      : t === undefined ? skMetin("Çıktı yükleniyor…")
      : `<div class="kl-ic" id="kic-${id}">${mdHtml(t)}</div><pre hidden id="kic-${id}-md">${esc(t)}</pre>
        <button class="btn btn-g btn-s" type="button" data-copy-el="kic-${id}-md">${ic("copy", 16)}Metni kopyala</button>`}</div>`;
  }
  const sil = o.sil !== "" && String(o.sil) === String(x.id)
    ? `<span class="kl-q">Silinsin mi?</span><button class="btn btn-d btn-s" type="button" data-klasor-sil="${id}">Evet, sil</button><button class="btn btn-g btn-s" type="button" data-klasor-vazgec>Vazgeç</button>`
    : `<button class="btn btn-g btn-s" type="button" data-klasor-ac="${id}"${i === 0 ? " data-birincil" : ""} aria-expanded="${acik}"${acik && !o.icErr && o.ic[x.id] !== undefined ? ` aria-controls="kic-${id}"` : ""}>${acik ? "Kapat" : "Aç"}</button>${x.silinebilir ? `<button class="iconbtn" type="button" data-klasor-sor="${id}" aria-label="Kaydı sil" title="Kaydı sil">${ic("trash", 16)}</button>` : ""}`;
  return `<div class="rw kl-r"><span class="rw-i" aria-hidden="true">${ic(MOD[x.modul]?.ik || "file", 16)}</span>
    <span class="rw-b"><span class="rw-t">${esc(kAd(x.modul, x.baslik))}</span><span class="rw-m">${esc(MOD[x.modul] ? mad(x.modul) : x.modul)} · ${esc(fmtDT(x.olusturma))}${kim}</span></span>
    <span class="rw-a">${sil}</span>${icerik}</div>`;
}
async function klasorYukle() {
  const o = KLASOR;
  o.yuk = true; o.err = "";
  try { const r = await erpc("app_klasor_liste"); o.v = r && typeof r === "object" ? r : { liste: [] }; }
  catch (e) { o.v = null; o.err = ekErr(e, "Klasör yüklenemedi. Biraz sonra tekrar deneyin."); }
  o.yuk = false;
  if (o === KLASOR) klasorCiz();
}
function klasorCiz() { const el = document.getElementById("klasor-ic"); if (el && route === "klasor") htmlYaz(el, klasorIc()); }
// T16 P2: Aç/Kapat yalnız ilgili satırları günceller; tetikleyici düğme yerinde kalır (odak düğmede, aria-expanded aynı düğümde değişir).
// Satır ya da düğme bulunamazsa (silme onayı açık, liste değişmiş) tüm liste yeniden çizilir.
function klasorSatirYenile(ids) {
  const kap = document.getElementById("klasor-ic"), ls = KLASOR.v && Array.isArray(KLASOR.v.liste) ? KLASOR.v.liste : null;
  if (!kap || route !== "klasor" || !ls) return klasorCiz();
  for (const id of ids) {
    if (id === "") continue;
    const i = ls.findIndex(x => String(x.id) === id), btn = [...kap.querySelectorAll("[data-klasor-ac]")].find(b => b.dataset.klasorAc === id);
    const satir = btn && btn.closest(".kl-r"), yeni = i >= 0 ? htmlParca(klasorRow(ls[i], i)).firstElementChild : null, yb = yeni && yeni.querySelector("[data-klasor-ac]");
    if (!satir || !yb) return klasorCiz();
    for (const a of ["aria-expanded", "aria-controls"]) { if (yb.hasAttribute(a)) btn.setAttribute(a, yb.getAttribute(a)); else btn.removeAttribute(a); }
    btn.textContent = yb.textContent;
    satir.querySelector(":scope > .rw-x")?.remove();
    const x = yeni.querySelector(":scope > .rw-x");
    if (x) satir.append(x);
  }
}
async function klasorAc(id) {
  id = String(id);
  const o = KLASOR, eski = o.acik, silVardi = o.sil !== "";
  o.sil = "";
  const ciz = ids => (silVardi ? klasorCiz() : klasorSatirYenile(ids));
  if (o.acik === id) { o.acik = ""; return ciz([id]); }
  o.acik = id; o.icErr = "";
  ciz([String(eski), id]);
  if (o.ic[id] !== undefined) return;
  try {
    const r = await erpc("app_klasor_getir", { p_id: ekNum(id) });
    if (o !== KLASOR) return;
    o.ic[id] = String((r && r.icerik) || "");
  } catch (e) {
    if (o !== KLASOR) return;
    if (String(e && e.code) === "P0002") { hataBildir(e, { metin: ekErr(e) }); KLASOR = klasorBos(); return klasorCiz(); }
    if (o.acik === id) o.icErr = ekErr(e, "Çıktı açılamadı. Biraz sonra tekrar deneyin.");
  }
  klasorSatirYenile([id]);
}
// Silme geri alınabilir: satır hemen listeden kalkar, "Geri al" bildirimi ~6 sn açık kalır; süre bitince (ya da sayfadan
// çıkarken) aynı RPC (app_klasor_sil) gönderilir. Sunucu reddederse satır geri gelir ve hata bildirilir.
function klasorSil(id, btn) {
  id = String(id);
  const o = KLASOR, ls = o.v && Array.isArray(o.v.liste) ? o.v.liste : null;
  const i = ls ? ls.findIndex(x => String(x.id) === id) : -1;
  if (i < 0) return;
  const x = ls[i], acikti = o.acik === id, klavye = !!(btn && btn.matches(":focus-visible"));
  ls.splice(i, 1); o.sil = ""; if (acikti) o.acik = "";
  klasorCiz();
  if (klavye) {
    // Odak kaybolmasın: aynı sıradaki (yoksa bir önceki) satırın düğmesine, liste boşaldıysa içerik başlığına
    const rs = document.querySelectorAll("#klasor-ic .kl-r");
    const r = rs[Math.min(i, rs.length - 1)];
    (r?.querySelector("button") || document.querySelector("main.main"))?.focus?.();
  }
  const baslik = kAd(x.modul, x.baslik) || "Kayıt", kisa = baslik.length > 40 ? baslik.slice(0, 39) + "…" : baslik;
  const geriKoy = () => {
    if (o !== KLASOR || !o.v || !Array.isArray(o.v.liste)) return false;
    if (!o.v.liste.some(y => String(y.id) === id)) o.v.liste.splice(Math.min(i, o.v.liste.length), 0, x);
    if (acikti) o.acik = id;
    klasorCiz();
    return true;
  };
  const temizle = () => {
    delete o.ic[id];
    for (const k of Object.keys(JOBS)) if (JOBS[k] && String(JOBS[k].klasor) === id) { delete JOBS[k].klasor; delete JOBS[k].klasorU; }
    saveJobs();
  };
  geriAlBildir(`"${kisa}" silindi`, {
    geriAl: () => { if (geriKoy()) document.querySelector(`#klasor-ic [data-klasor-sor="${CSS.escape(id)}"]`)?.focus(); },
    bitir: async acil => {
      if (acil) { acilRpc("app_klasor_sil", { p_id: ekNum(id) }); temizle(); return; }
      try { await erpc("app_klasor_sil", { p_id: ekNum(id) }); temizle(); }
      catch (e) {
        if (String(e && e.code) === "P0002") { temizle(); return; } // zaten silinmiş: istenen sonuç
        geriKoy();
        hataBildir(e, { baslik: "Kayıt silinemedi.", yedek: "Kayıt silinemedi. Biraz sonra tekrar deneyin.", tekrar: () => klasorSil(id) });
      }
    },
  });
}
// Araç sonucunun altındaki "Ekip klasörüne kaydet" bölümü
function klasorSec(k) {
  const j = JOBS[k];
  if (!j || j.state !== "done" || !PAY_MD[k]) return "";
  const ad = klasorAd(), ekip = klasorEkip();
  if (j.klasor && j.klasorU === S.session?.user?.id)
    return `<div class="sec" id="klasor-sec"><h4>${esc(ad)}</h4><p class="satir-ic">${ic("check", 16)}Bu çıktı ${ekip ? "ekip klasörüne" : "klasörünüze"} kaydedildi.</p>
      <div class="row bas"><a class="btn btn-g btn-s" href="#/klasor">Klasörü aç</a></div></div>`;
  return `<div class="sec" id="klasor-sec"><h4>${esc(ad)}</h4>
    <p class="form-lead">${ekip ? "Çıktının bir kopyasını ekip klasörüne ekler; ekipteki herkes görür." : "Çıktının bir kopyasını klasörünüze ekler; menüdeki Klasör sayfasından açabilirsiniz."} Kullanım hakkınızdan düşmez.</p>
    <div id="klasor-m"></div><button class="btn btn-g btn-s" type="button" data-klasor="${esc(k)}">${esc(klasorA())} kaydet</button></div>`;
}
async function klasorKaydet(k, btn) {
  const j = JOBS[k];
  if (!j || j.state !== "done" || !PAY_MD[k]) return;
  let o = null;
  try { o = PAY_MD[k](j); } catch {}
  const m = o ? mdT(o.m) : "";
  if (!m) return setMsg("klasor-m", "err", "Bu çıktıda kaydedilecek içerik bulunamadı.");
  if (new TextEncoder().encode(m).length > 204800) return setMsg("klasor-m", "err", "Çıktı kaydetmek için çok uzun (en fazla 200 KB).");
  const uid = S.session?.user?.id;
  setMsg("klasor-m", "", "");
  busy(btn, true, "Kaydediliyor…");
  try {
    // mad(k): sunucuya giden başlık yedeği (o.b boşsa), gösterim değil
    const r = await erpc("app_klasor_kaydet", { p_modul: k, p_baslik: mdLine(o.b).slice(0, 200) || mad(k), p_icerik: m });
    if (!r || !r.ok || !r.id) throw new Error("gecersiz_yanit");
    if (JOBS[k] !== j || S.session?.user?.id !== uid) return;
    j.klasor = r.id; j.klasorU = uid; saveJobs();
    KLASOR = klasorBos();
    if (route === k) renderJob(k);
    toast("Klasöre kaydedildi ✓");
  } catch (e) {
    busy(btn, false);
    if (JOBS[k] === j && route === k) setMsg("klasor-m", "err", esc(ekErr(e, "Kaydedilemedi. Biraz sonra tekrar deneyin.")));
  }
}

// --- Hesabım › Ekip ---
const ekipBos = () => ({ v: null, err: "", yuk: false, sor: "", ayril: false, not: null });
let EKIP = ekipBos();
function ekipBolum() {
  const o = EKIP;
  if (o.v === null && !o.err && !o.yuk) ekipYukle();
  let body, pill = "";
  const not = o.not ? msg(o.not[0], esc(o.not[1])) : "";
  if (o.err) body = hataKutu({ baslik: "Ekip bilgisi yüklenemedi", metin: o.err.replace(/^Ekip bilgisi yüklenemedi\.\s*/, ""), yenile: "data-ekip-yenile" });
  else if (!o.v) body = sk(2, { s: true, sr: "Ekip bilgisi yükleniyor…" });
  else if (o.v.uye) {
    const u = o.v.uye;
    body = `<p class="hs-p"><b>${esc(ekipAd(u))}</b> ekibindesiniz${u.sirket || u.ad ? ` <span class="mute">(${esc(u.email)})</span>` : ""}. Araçlardaki kullanımınız ekip planından düşer; ${esc(klasorAd())} sayfasını birlikte kullanırsınız.</p>
      ${u.etkin ? "" : msg("warn", "Ekip sahibinin planı şu an etkin değil; bu sürede kendi planınız geçerli.")}
      <div class="hs-ac">${o.ayril
        ? `<span class="rw-q">Ekipten ayrılınsın mı?</span><button class="btn btn-d btn-s" type="button" data-ekip-ayril>Evet, ayrıl</button><button class="btn btn-g btn-s" type="button" data-ekip-vazgec>Vazgeç</button>`
        : `<a class="btn btn-g btn-s" href="#/klasor">${esc(klasorAd())}</a><button class="btn btn-g btn-s" type="button" data-ekip-ayril-sor>Ekipten ayrıl</button>`}</div>`;
    pill = `<span class="pill">Ekip üyesi</span>`;
  } else if (Number(o.v.koltuk) > 1) {
    const ls = Array.isArray(o.v.uyeler) ? o.v.uyeler : [], dolu = 1 + ls.length, k = Number(o.v.koltuk);
    pill = `<span class="pill ${dolu < k ? "" : "warn"}">${dolu}/${k} kullanıcı</span>`;
    const satir = x => {
      const akt = x.durum === "aktif";
      const sag = EKIP.sor !== "" && String(EKIP.sor) === String(x.id)
        ? `<span class="rw-q">${akt ? "Ekipten çıkarılsın mı?" : "Davet iptal edilsin mi?"}</span><button class="btn btn-d btn-s" type="button" data-ekip-cikar="${esc(x.id)}">${akt ? "Evet, çıkar" : "Evet, iptal et"}</button><button class="btn btn-g btn-s" type="button" data-ekip-vazgec>Vazgeç</button>`
        : `<button class="btn btn-g btn-s" type="button" data-ekip-sor="${esc(x.id)}">${akt ? "Çıkar" : "Daveti iptal et"}</button>`;
      return `<div class="rw s hs-r"><div class="rw-b"><span class="rw-t">${esc(x.ad || x.email)}</span>
        <span class="rw-m">${x.ad ? esc(x.email) + " · " : ""}${akt ? "Katıldı: " + esc(fmtD(x.kabul || x.olusturma)) : "Davet: " + esc(fmtD(x.olusturma)) + " · 14 gün geçerli"}</span></div>
        <div class="rw-a"><span class="pill ${akt ? "ok" : "warn"}">${akt ? "Aktif" : "Bekliyor"}</span>${sag}</div></div>`;
    };
    const form = o.v.davet_edebilir && dolu < k
      ? `<form id="ekip-f" class="hs-f" data-sk-noform><div class="f"><label for="ekip-em">Ekip arkadaşınızın e-postası</label><input class="in" id="ekip-em" type="email" maxlength="254" autocomplete="off" required></div>
          <button class="btn btn-p" type="submit">Davet gönder</button></form>`
      : !o.v.aktif ? `<div class="hs-f">${msg("warn", "Planınızın süresi dolduğu için ekip şu an pasif. Planı yenilediğinizde ekip arkadaşlarınız yeniden kullanabilir.")}</div>`
      : dolu >= k ? `<p class="hs-yok hs-f">${o.v.kisi_basi ? "Tüm kullanıcılarınız dolu. Yeni kullanıcı için ek Profesyonel kullanıcı ekleyin ya da Ekip planına geçin (5 kullanıcı dahil)." : "Ekip dolu. Yeni biri için bir kullanıcıyı çıkarın ya da bekleyen bir daveti iptal edin."}</p>${o.v.kisi_basi ? `<div class="hs-ac"><a class="btn btn-g btn-s" href="#/fiyatlar">Planları gör</a></div>` : ""}` : "";
    body = `<p class="hint">${esc(o.v.plan_ad ? planAdi(o.v.plan, o.v.plan_ad) : "Planınız")} ile toplam ${k} kullanıcı (siz + ${k - 1} davet). Ekip arkadaşlarınızın kullanımı planınızın aylık hakkından düşer.</p>
      <div class="rows"><div class="rw s hs-r"><div class="rw-b"><span class="rw-t">Siz</span><span class="rw-m">${esc(S.ben?.email || "")}</span></div><div class="rw-a"><span class="pill">Ekip sahibi</span></div></div>
      ${ls.map(satir).join("")}</div>${form}`;
  } else {
    body = `<p class="hs-yok">${o.v.plan === "ozel" ? "Özel planınızda ekip kullanıcıları için bizimle iletişime geçin." : o.v.plan === "profesyonel" ? "Profesyonel planda fiyat kullanıcı başınadır. Ekip arkadaşı eklemek için ek Profesyonel kullanıcı ekleyin ya da Ekip planına geçin (5 kullanıcı dahil). Ekip arkadaşlarınız aynı plan hakkını ve ortak klasörü kullanır." : "Başlangıç ve Profesyonel planlarda fiyat kullanıcı başınadır. Ekip planında 5 kullanıcı dahildir. Ekip arkadaşlarınız aynı plan hakkını ve ortak klasörü kullanır."}</p>
      ${o.v.plan === "ozel" ? "" : `<div class="hs-ac"><a class="btn btn-g btn-s" href="#/fiyatlar">${esc(planEylem(S.ben || {}))}</a></div>`}`;
  }
  return `<div class="hs-b" id="ekip-bolum"><div class="hs-h"><h3>Kullanıcılar</h3>${pill}</div><div id="ekm">${not}</div>${body}</div>`;
}
async function ekipYukle() {
  const o = EKIP;
  o.yuk = true; o.err = "";
  try { const r = await erpc("app_ekip_liste"); o.v = r && typeof r === "object" ? r : null; if (!o.v) throw new Error("gecersiz_yanit"); }
  catch (e) { o.v = null; o.err = ekErr(e, "Ekip bilgisi yüklenemedi. Biraz sonra tekrar deneyin."); }
  o.yuk = false;
  if (o === EKIP) ekipCiz();
}
function ekipCiz() {
  const el = document.getElementById("ekip-bolum");
  if (!el) return;
  const inp = document.getElementById("ekip-em"), yazi = inp ? inp.value : "", odak = document.activeElement === inp;
  htmlYaz(el, ekipBolum(), "dis");
  const yeni = document.getElementById("ekip-em");
  if (yeni && yazi) { yeni.value = yazi; if (odak) yeni.focus(); }
}
async function ekipCikar(id, btn) {
  const o = EKIP;
  busy(btn, true, "Lütfen bekleyin…");
  let r;
  try { r = await erpc("app_ekip_cikar", { p_id: ekNum(id) }); }
  catch (e) { if (o !== EKIP) return; busy(btn, false); return setMsg("ekm", "err", esc(ekErr(e))); }
  if (o !== EKIP) return;
  EKIP = ekipBos();
  EKIP.not = r && r.ok ? ["ok", "Güncellendi."] : ["info", "Bu kayıt zaten kaldırılmış; liste yenilendi."];
  KLASOR = klasorBos();
  ekipCiz();
}
async function ekipAyril(btn) {
  const o = EKIP;
  busy(btn, true, "Ayrılıyorsunuz…");
  let r;
  try { r = await erpc("app_ekip_ayril"); }
  catch (e) { if (o !== EKIP) return; busy(btn, false); return setMsg("ekm", "err", esc(ekErr(e))); }
  if (o !== EKIP) return;
  EKIP = ekipBos(); KLASOR = klasorBos();
  EKIP.not = r && r.ok ? ["ok", "Ekipten ayrıldınız. Artık kendi planınız geçerli."] : ["info", "Zaten bir ekipte değilsiniz."];
  const not = EKIP.not;
  await loadBen();
  if (!S.ben) return render();
  EKIP.not = not;
  if (route === "hesap") render();
}
const EPOSTA_RX = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/;
const epostaAnahtar = s => String(s || "").trim().toLowerCase(); // lint-izin: e-posta ASCII anahtar; Türkçe küçük harf "I"yı "ı" yapıp eşleşmeyi bozar
async function ekipDavet(f) {
  const inp = f.querySelector("#ekip-em"), btn = f.querySelector("[type=submit]");
  const email = epostaAnahtar(inp.value);
  if (!EPOSTA_RX.test(email) || email.length > 254) return setMsg("ekm", "err", "Geçerli bir e-posta adresi girin.");
  if (email === epostaAnahtar(S.ben?.email)) return setMsg("ekm", "err", "Kendinizi davet edemezsiniz.");
  setMsg("ekm", "", "");
  busy(btn, true, "Davet gönderiliyor…");
  const o = EKIP;
  const r = await api("/api/app/ekip-davet", { email });
  if (o !== EKIP) return;
  if (!r.success) { busy(btn, false); return setMsg("ekm", "err", esc(r.message || "Davet gönderilemedi.")); }
  EKIP = ekipBos();
  EKIP.not = r.mail === "gonderildi" ? ["ok", `Davet ${email} adresine gönderildi. Bağlantı 14 gün geçerli.`]
    : ["warn", "Davet oluşturuldu ancak e-posta şu an gönderilemedi. Daveti iptal edip biraz sonra yeniden gönderin."];
  ekipCiz();
}
document.addEventListener("submit", e => {
  if (e.target && e.target.id === "ekip-f") { e.preventDefault(); ekipDavet(e.target); }
});
document.addEventListener("click", e => {
  const t = e.target.closest("[data-klasor],[data-klasor-ac],[data-klasor-sor],[data-klasor-sil],[data-klasor-vazgec],[data-klasor-yenile],[data-ekip-sor],[data-ekip-cikar],[data-ekip-vazgec],[data-ekip-ayril-sor],[data-ekip-ayril],[data-ekip-yenile],[data-davet-kabul],[data-davet-red]");
  if (!t) return;
  const d = t.dataset;
  if (d.klasor) klasorKaydet(d.klasor, t);
  else if (d.klasorAc) klasorAc(d.klasorAc);
  else if (d.klasorSor) klasorSil(d.klasorSor, t);
  else if (d.klasorSil) klasorSil(d.klasorSil, t);
  else if (t.hasAttribute("data-klasor-vazgec")) { KLASOR.sil = ""; klasorCiz(); }
  else if (t.hasAttribute("data-klasor-yenile")) { KLASOR = klasorBos(); klasorCiz(); }
  else if (d.ekipSor) { EKIP.sor = d.ekipSor; EKIP.not = null; ekipCiz(); }
  else if (d.ekipCikar) ekipCikar(d.ekipCikar, t);
  else if (t.hasAttribute("data-ekip-vazgec")) { EKIP.sor = ""; EKIP.ayril = false; ekipCiz(); }
  else if (t.hasAttribute("data-ekip-ayril-sor")) { EKIP.ayril = true; EKIP.not = null; ekipCiz(); }
  else if (t.hasAttribute("data-ekip-ayril")) ekipAyril(t);
  else if (t.hasAttribute("data-ekip-yenile")) { EKIP = ekipBos(); ekipCiz(); }
  else if (t.hasAttribute("data-davet-kabul")) davetKabul(t);
  else if (t.hasAttribute("data-davet-red")) { store.set("davet", null); go("panel"); }
});

// ---------- Sekans ----------
function pageSekans() {
  const b = S.ben, fp = FIRMA.v || {};
  firmaIste("sekans");
  let src = "website";
  toolShell("sekans", `<form id="f" data-sk-noform>
    <fieldset class="fgrp"><legend>Firmanız</legend>
      <div class="f"><label for="cn">Firma adı</label><input class="in" id="cn" required maxlength="150" autocomplete="organization" placeholder="Firmanızın adı" value="${esc(fp.firma_adi || b.sirket || "")}"></div>
      <div class="f"><label for="wn">İmzada görünecek ad</label><input class="in" id="wn" maxlength="100" autocomplete="name" value="${esc(b.ad || "")}" required></div>
    </fieldset>
    <fieldset class="fgrp"><legend>Kaynak</legend>
      <div class="f"><div class="seg" role="tablist" aria-label="Kaynak türü"><button type="button" role="tab" aria-selected="true" aria-controls="pn-website" id="src-website" data-src="website">Web sitesi</button><button type="button" role="tab" aria-selected="false" aria-controls="pn-pdf" id="src-pdf" data-src="pdf">Metin / doküman</button></div></div>
      <div class="f" data-pane="website" id="pn-website" role="tabpanel" aria-labelledby="src-website"><label for="dm">Firmanızın web sitesi</label><input class="in" id="dm" inputmode="url" placeholder="firmaniz.com" value="${esc(fp.web || "")}"></div>
      <div class="f" data-pane="pdf" id="pn-pdf" role="tabpanel" aria-labelledby="src-pdf" hidden><label for="tx">Doküman metni</label><textarea class="in" id="tx" maxlength="6000" aria-describedby="txn-h" placeholder="Sunum, teklif ya da PDF metnini buraya yapıştırın"></textarea><span class="hint cnt" id="txn-h"><span id="txn">0</span> / 6000 karakter</span></div>
      <div class="f"><label for="nt">Notlar <span class="hint">(isteğe bağlı)</span></label><textarea class="in" id="nt" maxlength="3000" placeholder="Ne satıyorsunuz, kime ulaşmak istiyorsunuz, ton tercihi…"></textarea><span class="hint"><a href="#/hesap" data-hs="firma">Firma profilinizdeki</a> bilgiler otomatik eklenir.</span></div>
    </fieldset>
    <fieldset class="fgrp"><legend>Teslim</legend>
      <label class="chk"><input type="checkbox" id="mail" checked><span>Sonucu e-postama da gönder</span></label>
    </fieldset>
    <div id="m"></div>
    ${formAlt("sekans", `<button class="btn btn-p btn-w" type="submit">Sekansı yaz</button>`)}
  </form>`);
  const f = document.getElementById("f");
  f.querySelectorAll("[data-src]").forEach(t => (t.onclick = () => {
    src = t.dataset.src;
    f.querySelectorAll("[data-src]").forEach(x => x.setAttribute("aria-selected", String(x === t)));
    f.querySelectorAll("[data-pane]").forEach(p => (p.hidden = p.dataset.pane !== src));
    sekmeKlavye(f);
  }));
  f.tx.oninput = () => (document.getElementById("txn").textContent = f.tx.value.length);
  f.onsubmit = async e => {
    e.preventDefault();
    const body = { company_name: f.cn.value.trim(), source_type: src, source_notes: f.nt.value.trim(), writer_name: f.wn.value.trim(), eposta: f.mail.checked };
    if (src === "website") { body.domain = normUrl(f.dm.value); if (!body.domain) return setMsg("m", "err", "Firmanızın web sitesini girin (ör. firmaniz.com)."); }
    else { body.pdf_text = f.tx.value.trim(); if (body.pdf_text.length < 80) return setMsg("m", "err", "Doküman metni çok kısa; en az birkaç paragraf yapıştırın."); }
    const btn = f.querySelector("[type=submit]");
    busy(btn, true, "Başlatılıyor…"); setMsg("m");
    const res = await startAsync("sekans", body, body.company_name);
    if (!res.success) { busy(btn, false); return setMsg("m", "err", esc(res.message) + (res.neden ? ` <a href="#/fiyatlar">Planlar →</a>` : "")); }
    render();
  };
}

// ---------- Sekans dışa aktarma (tamamı tarayıcıda; sunucuya istek yok, hak düşmez) ----------
// Sekans verisi rapor bağlantısının # kısmında taşınır: base64url(JSON {t, s, d, sl:[{b başlık, m maddeler, n metin}]})
function skData(r) {
  const u = String((r && (r.presentationUrl || r.presentationViewUrl || r.publicUrl)) || ""), i = u.indexOf("#");
  if (i < 0 || !/\/api\/rapor/.test(u.slice(0, i))) return null;
  try {
    const bin = atob(u.slice(i + 1).replace(/-/g, "+").replace(/_/g, "/"));
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
    return o && Array.isArray(o.sl) ? o : null;
  } catch { return null; }
}
const SK_KANAL = { email: "E-posta", linkedin: "LinkedIn", call: "Telefon", diger: "Adım" };
const skTrim = s => String(s ?? "").replace(/\r\n?/g, "\n").trim();
const skUnq = s => skTrim(s).replace(/^["“”'‘’«]+|["“”'‘’»]+$/g, "").trim();
function skSteps(rep) {
  const out = [];
  for (const x of (rep && rep.sl) || []) {
    const b = skTrim(x && x.b), m = Array.isArray(x && x.m) ? x.m.map(skTrim).filter(Boolean) : [];
    let metin = skTrim(x && x.n);
    const gm = b.match(/g[üu]n\s*(\d{1,2})/i);
    const kanal = /linked\s*in/i.test(b) ? "linkedin" : /cold\s*call|arama|telefon|çağrı/i.test(b) ? "call" : /e-?\s?posta|e-?mail|\bmail\b/i.test(b) ? "email" : "diger";
    if (!gm && (kanal === "diger" || !metin)) continue; // analiz/değer önerisi slaytları adım değildir
    let konu = "", amac = "";
    const rest = [];
    for (const it of m) {
      const k = it.match(/^(?:konu(?:\s*satırı)?|subject)\s*[:：–-]\s*(.+)$/is), a = it.match(/^(?:amaç|amac|hedef)\s*[:：–-]\s*(.+)$/is);
      if (k && !konu) konu = skUnq(k[1]); else if (a && !amac) amac = skTrim(a[1]); else rest.push(it);
    }
    const ilk = metin.match(/^(?:konu(?:\s*satırı)?|subject)\s*[:：]\s*(.+)\n+/i);
    if (ilk) { if (!konu) konu = skUnq(ilk[1]); metin = metin.slice(ilk[0].length).trim(); }
    if (kanal === "email" && !konu && rest.length) konu = skUnq(rest.shift());
    out.push({ gun: gm ? Number(gm[1]) : null, kanal, baslik: b, konu, amac, metin: metin || rest.join("\n") });
  }
  return out;
}
// Kişiselleştirme yer tutucuları: [Ad], {{ad}}, {Firma Adı}, {{first_name}}… → hedef aracın sözdizimi
const skFold = s => String(s).toLocaleLowerCase("tr").replace(/ı/g, "i").replace(/ş/g, "s").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ö/g, "o").replace(/ç/g, "c").replace(/â/g, "a").replace(/[^a-z0-9]/g, "");
const SK_ALIAS = {};
for (const [t, ks] of Object.entries({
  first: "ad adi isim ismi firstname name kisiadi kisininadi aliciadi alici ilgilikisi yetkili yetkiliadi contactfirstname",
  full: "adsoyad adisoyadi adsoyadi isimsoyisim isimsoyad fullname kisiadisoyadi aliciadisoyadi",
  last: "soyad soyadi soyisim lastname contactlastname",
  company: "firma firmaadi firmaismi firmaniz sirket sirketadi sirketismi company companyname organization organizationname kurum kurumadi accountname",
  title: "unvan unvani pozisyon pozisyonu title jobtitle gorev gorevi rol",
  sender: "gonderen gonderenadi adiniz adinizsoyadiniz sizinadiniz imza sendername senderfirstname isminiz",
})) for (const k of ks.split(" ")) SK_ALIAS[k] = t;
const SK_TOK = {
  apollo: { first: "{{first_name}}", last: "{{last_name}}", company: "{{company}}", title: "{{title}}" },
  lemlist: { first: "{{firstName}}", last: "{{lastName}}", company: "{{companyName}}", title: "{{jobTitle}}" },
  csv: { first: "{{first_name}}", last: "{{last_name}}", company: "{{company}}", title: "{{title}}" },
  insan: { first: "[Ad]", last: "[Soyad]", company: "[Firma]", title: "[Unvan]" },
};
function skPh(text, arac, ctx = {}) {
  const T = SK_TOK[arac];
  return String(text ?? "").replace(/\{\{\s*([^{}\n]{1,40}?)\s*\}\}|\{\s*([^{}\n]{1,40}?)\s*\}|\[\s*([^\[\]\n]{1,40}?)\s*\]/g, (all, a, b, c) => {
    const t = SK_ALIAS[skFold(a || b || c)];
    if (!t) return all;
    if (t === "full") return `${T.first} ${T.last}`;
    if (t === "sender") return ctx.yazar || all;
    if (t === "company" && arac === "insan" && ctx.firma) return ctx.firma;
    return T[t];
  });
}
function skCtx(r, rep) {
  const yazar = (String(rep.s || "").match(/^Hazırlayan:\s*(.+)$/) || [])[1] || "";
  return { firma: String(r.company || "").trim(), yazar: yazar.trim() };
}
const skSlug = s => skFold(String(s || "").replace(/\s+/g, "-").replace(/[^\p{L}\p{N}-]/gu, "")).slice(0, 40) || "sekans";
// CSV: RFC 4180 kaçışlama, UTF-8 BOM (Excel'de Türkçe karakterler bozulmasın), formül enjeksiyonuna karşı koruma
const csvCell = v => {
  let s = String(v ?? "").replace(/\r\n?/g, "\n");
  // "-2+3+cmd|…" gibi DDE yükleri de yakalanır; yalnız düz sayı ("-1", "-1,5") ve "- madde" dokunulmaz
  if (/^[=+@\t\r]/.test(s) || (/^-/.test(s) && !/^-\s/.test(s) && !/^-?\d+(?:[.,]\d+)?$/.test(s))) s = "'" + s;
  return /[",\n]|^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const toCsv = rows => "\uFEFF" + rows.map(r => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
function skLeadCsv(arac, r, rep, steps) {
  const ctx = skCtx(r, rep);
  const bas = arac === "apollo" ? ["First Name", "Last Name", "Email", "Title", "Company"] : ["email", "firstName", "lastName", "companyName", "jobTitle"];
  const ornek = arac === "apollo" ? ["", "", "", "", ctx.firma] : ["", "", "", ctx.firma, ""];
  steps.forEach((s, i) => { bas.push(`step${i + 1}_subject`, `step${i + 1}_body`); ornek.push(skPh(s.konu, arac, ctx), skPh(s.metin, arac, ctx)); });
  return toCsv([bas, ornek]);
}
function skStepCsv(r, rep, steps) {
  const ctx = skCtx(r, rep);
  return toCsv([["Adım", "Gün", "Kanal", "Başlık", "Konu", "Amaç", "Metin"], ...steps.map((s, i) => [i + 1, s.gun ?? "", SK_KANAL[s.kanal], s.baslik, skPh(s.konu, "csv", ctx), s.amac, skPh(s.metin, "csv", ctx)])]);
}
// .eml: gönderilmemiş taslak (X-Unsent: 1), konu RFC 2047 encoded-word, gövde UTF-8 base64
const b64Bytes = u8 => { let bin = ""; for (let i = 0; i < u8.length; i += 8192) bin += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(bin); };
function rfc2047(s) {
  s = String(s || "").replace(/[\r\n]+/g, " ").trim();
  if (/^[\x20-\x7e]*$/.test(s) && s.length <= 66 && !/=\?/.test(s)) return s;
  const enc = new TextEncoder(), parts = [];
  let cur = [];
  for (const ch of s) {
    const b = enc.encode(ch);
    if (cur.length + b.length > 39) { parts.push(cur); cur = []; }
    cur.push(...b);
  }
  if (cur.length) parts.push(cur);
  return parts.map(p => `=?UTF-8?B?${b64Bytes(Uint8Array.from(p))}?=`).join("\r\n ");
}
function skEml(r, rep, s) {
  const ctx = skCtx(r, rep);
  const konu = skPh(s.konu || s.baslik, "insan", ctx);
  const govde = skPh(s.metin, "insan", ctx).replace(/\r\n?/g, "\n").replace(/\n/g, "\r\n");
  const b64 = b64Bytes(new TextEncoder().encode(govde)).replace(/.{1,76}/g, "$&\r\n");
  return ["X-Unsent: 1", `Subject: ${rfc2047(konu)}`, "MIME-Version: 1.0", "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", b64].join("\r\n");
}
const skHead = s => s.gun && !/g[üu]n\s*\d/i.test(s.baslik) ? `Gün ${s.gun} · ${s.baslik}` : s.baslik;
function skText(r, rep, list) {
  const ctx = skCtx(r, rep);
  return list.map(s => [skHead(s), s.konu ? `Konu: ${skPh(s.konu, "insan", ctx)}` : "", "", skPh(s.metin, "insan", ctx)].filter((x, i) => i !== 1 || x).join("\n")).join("\n\n———\n\n");
}
function dlFile(name, data, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name; a.hidden = true;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function skExportHtml(r) {
  const rep = skData(r), steps = rep ? skSteps(rep) : [];
  if (!steps.length) return "";
  const mails = steps.map((s, i) => [s, i]).filter(([s]) => s.kanal === "email");
  const ctx = skCtx(r, rep);
  const dl = ic("down", 16);
  return `<div class="sec sk-exp"><h4>Dışa aktar</h4><div class="act sk-act">
      <button class="btn btn-g btn-s" data-exp="kopya">${ic("copy", 16)}Tümünü kopyala</button><div class="act-r"><button class="btn btn-g btn-s" data-exp="apollo">${dl}Apollo CSV</button><button class="btn btn-g btn-s" data-exp="lemlist">${dl}Lemlist CSV</button><button class="btn btn-g btn-s" data-exp="csv">${dl}CSV</button>${mails.length ? `<button class="btn btn-g btn-s" data-exp="eml:${mails[0][1]}">${dl}E-posta taslağı (.eml)</button>` : ""}</div></div>
    <details class="sk-how"><summary>Nasıl içe aktarılır?</summary>
      <p>Apollo ve Lemlist sekans adımlarını CSV'den almaz; bu dosyalar <b>kişi içe aktarma şablonudur</b>. Örnek satırı kendi alıcılarınızla çoğaltın (e-posta zorunlu). Her adımın metni <code>step1_subject</code>, <code>step1_body</code>… sütunlarındadır.</p>
      <p><b>Apollo:</b> kişiler için bu sütun adlarıyla çok satırlı özel alanlar oluşturun, CSV'yi kişi olarak içe aktarırken sütunları bu alanlara eşleyin, sekans adımlarında alanı <code>{ }</code> değişken menüsünden ekleyin.</p>
      <p><b>Lemlist:</b> kampanyaya CSV ile lead ekleyin; email, firstName, lastName, companyName varsayılan alanlara, diğer sütunlar aynı adla özel değişkene dönüşür. Adımlarda <code>{{step1_subject}}</code> gibi kullanın (büyük/küçük harf duyarlı).</p>
      <p>Metinlerdeki ad, firma gibi yer tutucular aracın sözdizimine çevrildi (Apollo <code>{{first_name}}</code>, Lemlist <code>{{firstName}}</code>). Bir değişkenin içindeki değişkeni her araç işlemeyebilir; emin değilseniz metni adım düzenleyicisine doğrudan yapıştırın. <b>.eml</b> dosyası Outlook'ta gönderilmemiş taslak olarak açılır; diğer programlarda metni kopyalayın.</p>
    </details></div>
    <div class="sec"><h4>Sekans adımları (${steps.length})</h4><ol class="sk-ol">${steps.map((s, i) => `<li class="box sk-st"><div class="sk-h"><span class="sk-no" aria-hidden="true">${i + 1}</span><b>${esc(skHead(s))}</b><span class="pill">${esc(SK_KANAL[s.kanal] || "Adım")}</span><span class="sk-b">${s.kanal === "email" ? `<button class="iconbtn" data-exp="eml:${i}" aria-label="${i + 1}. adımı .eml taslağı olarak indir" title=".eml indir">${ic("down", 16)}</button>` : ""}<button class="iconbtn" data-exp="kopya:${i}" aria-label="${i + 1}. adımı kopyala" title="Kopyala">${ic("copy", 16)}</button></span></div>
      ${s.konu ? `<p class="sk-k"><span>Konu:</span> ${esc(skPh(s.konu, "insan", ctx))}</p>` : ""}${s.amac ? `<p class="sk-a">${esc(s.amac)}</p>` : ""}
      ${s.metin ? `<details><summary>Metni göster</summary><div class="pre sk-m">${esc(skPh(s.metin, "insan", ctx))}</div></details>` : ""}</li>`).join("")}</ol></div>`;
}
async function skExport(act) {
  const r = JOBS.sekans?.res, rep = skData(r), steps = rep ? skSteps(rep) : [];
  if (!steps.length) return toast("Sekans adımları okunamadı. Çıktıyı yeniden oluşturup tekrar deneyin.", "err");
  const [k, n] = act.split(":"), slug = skSlug(r.company || rep.t);
  if (k === "apollo" || k === "lemlist") { dlFile(`sekans-${slug}-${k}.csv`, skLeadCsv(k, r, rep, steps), "text/csv;charset=utf-8"); toast(`${k === "apollo" ? "Apollo" : "Lemlist"} CSV indirildi`); }
  else if (k === "csv") { dlFile(`sekans-${slug}.csv`, skStepCsv(r, rep, steps), "text/csv;charset=utf-8"); toast("CSV indirildi"); }
  else if (k === "eml") { const s = steps[Number(n)]; if (!s) return; dlFile(`sekans-${slug}-adim${Number(n) + 1}.eml`, skEml(r, rep, s), "message/rfc822"); toast("E-posta taslağı indirildi"); }
  else if (k === "kopya") {
    const list = n === undefined ? steps : [steps[Number(n)]].filter(Boolean);
    try { await navigator.clipboard.writeText(skText(r, rep, list)); toast("Kopyalandı ✓"); } catch { toast("Kopyalanamadı; metni seçip kopyalayın."); }
  }
}

// ---------- SEO ----------
// [m/seo.js] pageSeo, seoResult — rotaya girince yüklenir; burada yalnız vekiller
function pageSeo() { return modSayfa("seo", "pageSeo"); }
function seoResult(...a) { return M.seo ? M.seo.seoResult(...a) : ""; }
const asText = v => (v == null ? "" : typeof v === "string" || typeof v === "number" ? String(v) : v.message || v.issue || v.title || v.text || v.description || JSON.stringify(v));
// SEO aracında hacim kaynağı yok; yapay zekâ bilinmeyen alanlara "N/A", "-" vb. yazıyor. Bu değerler boş sayılır,
// boş alan/satır/sütun gösterilmez. Asıl veri (j.res) değiştirilmez; temizlenmiş kopya döner.
const seoBos = v => v == null || (typeof v === "string" && /^\s*(n\/?a|-+|—|–|null|undefined)?\s*$/i.test(v));
function seoTemiz(v, d = 0) {
  if (seoBos(v)) return undefined;
  if (d > 8 || typeof v !== "object") return v;
  if (Array.isArray(v)) return v.map(x => seoTemiz(x, d + 1)).filter(x => x !== undefined && !(x && typeof x === "object" && !Array.isArray(x) && !Object.keys(x).length));
  const o = {};
  for (const [k, x] of Object.entries(v)) { const y = seoTemiz(x, d + 1); if (y !== undefined) o[k] = y; }
  return o;
}
const seoKw = kw => (Array.isArray(kw && kw.table) ? kw.table : []).filter(t => t && typeof t === "object" && !seoBos(t.keyword) && String(t.keyword).trim()).slice(0, 25);
// SEO puan halkası: toplam 0–100 (sunucunun verdiği seo_score.total); renk eşiği üstteki rozetle aynı (70 / 45).
// [m/briefing.js] pageBriefing, tbCiz, tbSifirla — rotaya girince yüklenir; burada yalnız vekiller
function pageBriefing() { return modSayfa("briefing", "pageBriefing"); }
function tbCiz() { if (M.briefing) M.briefing.tbCiz(); }
// Toplu kuyruk modülü yüklenmemişse bellekte durum yoktur; çıkışta yalnız kayıtlı kuyruk silinir
function tbSifirla(sil) { if (M.briefing) M.briefing.tbSifirla(sil); else if (sil) store.set("toplu", null); }
let BRF_SEKME = store.get("brf_sekme", "tek") === "toplu" ? "toplu" : "tek";
// ---------- Fireflies ----------
let FF = { list: null, err: "", sel: "" };
function ffConnect(inline, mesajYok) {
  const adim = `<ol class="ff-adim">
      <li><a href="${FF_AYAR}" target="_blank" rel="noopener">Fireflies Settings${ic("ext", 16)}<span class="sr"> (yeni sekmede açılır)</span></a> sayfasını açın.</li>
      <li><b>Developer settings</b> bölümündeki <b>API key</b>'i kopyalayın.</li>
      <li>Aşağıya yapıştırıp kaydedin. Anahtar yalnızca sizin hesabınızın toplantılarını okumak için kullanılır.</li>
    </ol>`;
  const form = `<form id="ffk" data-sk-noform><div class="f"><label for="fk">Fireflies API anahtarı</label><input class="in" id="fk" type="password" autocomplete="off" spellcheck="false" required minlength="10" maxlength="300"></div>
    ${mesajYok ? "" : `<div id="fkm"></div>`}<button class="btn btn-p${inline ? " btn-s" : ""}" type="submit">Bağla</button></form>`;
  if (inline) return `<div class="ff-in">${adim}${form}</div>`;
  return `<div class="card pad ff-bag"><div class="ff-tile" aria-hidden="true">${ic("mic", 20)}</div><h3>Fireflies hesabınızı bağlayın</h3>${adim}${form}</div>`;
}
function bindFfKey(after) {
  const f = document.getElementById("ffk");
  if (!f) return;
  f.onsubmit = async e => {
    e.preventDefault();
    const btn = f.querySelector("[type=submit]");
    busy(btn, true, "Kaydediliyor…");
    try {
      await rpc("app_fireflies_kaydet", { p_key: f.fk.value.trim() });
      f.fk.value = "";
      await loadBen(); FF = { list: null, err: "", sel: "" };
      toast("Fireflies bağlandı ✓"); after();
    } catch (err) { busy(btn, false); setMsg("fkm", "err", esc(trErr(err))); }
  };
}
// [m/fireflies.js] pageFireflies — rotaya girince yüklenir; burada yalnız vekiller
function pageFireflies() { return modSayfa("fireflies", "pageFireflies"); }
function ffResult(j) {
  const a = (j.res && j.res.analiz) || {}, meta = (j.res && j.res.meta) || {};
  const skor = Number(a.skor);
  const list = (arr, ik, ton) => (Array.isArray(arr) && arr.length ? `<ul class="ff-ul">${arr.map(x => `<li><span class="ff-i ${ton}" aria-hidden="true">${ic(ik, 16)}</span><span>${esc(asText(x))}</span></li>`).join("")}</ul>` : `<p class="hint">Belirtilmedi.</p>`);
  const oran = Array.isArray(meta.oranlar) ? meta.oranlar : [];
  const bant = a.bant || {};
  const itr = Array.isArray(a.itirazlar) ? a.itirazlar : [];
  const adim = Array.isArray(a.sonraki_adimlar) ? a.sonraki_adimlar : [];
  const pay = o => Math.max(0, Math.min(100, Number(o.pay) || 0));
  return `${resHead(mad("fireflies"), Number.isFinite(skor) ? `<span class="pill ${skor >= 70 ? "ok" : skor >= 45 ? "warn" : "bad"}">${skor}/100</span>` : "")}
  <div class="res-b">
    ${kv([["Toplantı", meta.title || j.title], ["Tarih", meta.date ? fmtDT(meta.date) : ""], ["Süre", meta.duration ? Math.round(meta.duration) + " dk" : ""], ["Satış aşaması", a.asama]], "ozet")}
    <div class="act res-act"></div>
    ${a.ozet ? `<div class="sec"><h4>Özet</h4><div class="md"><p>${esc(a.ozet)}</p>${a.skor_gerekce ? `<p class="hint">${esc(a.skor_gerekce)}</p>` : ""}</div></div>` : ""}
    ${oran.length ? `<div class="sec"><h4>Konuşma oranı</h4><div class="ff-or">${oran.map(o => `<div class="ff-or-r"><span class="ff-or-a">${esc(o.ad)}</span><div class="meter" role="img" aria-label="${esc(o.ad)}: yüzde ${Math.round(pay(o))}"><i data-pct="${pay(o)}"></i></div><b class="num">%${Math.round(Number(o.pay) || 0)}</b></div>`).join("")}</div></div>` : ""}
    <div class="sec grid2 ff-g2"><div><h4>Güçlü yönler</h4>${list(a.guclu, "check", "ok")}</div><div><h4>Gelişim alanları</h4>${list(a.gelisim, "up", "acc")}</div></div>
    ${itr.length ? `<div class="sec"><h4>İtirazlar</h4>${itr.map(i => `<div class="box"><h5>“${esc(i.itiraz)}”</h5>${i.nasil_yanitlandi ? `<p class="hint">Verilen yanıt: ${esc(i.nasil_yanitlandi)}</p>` : ""}${i.oneri ? `<p class="ff-on"><b>Öneri:</b> ${esc(i.oneri)}</p>` : ""}</div>`).join("")}</div>` : ""}
    ${Object.keys(bant).length ? `<div class="sec"><h4>BANT</h4>${kv([["Bütçe", bant.butce], ["Yetki", bant.yetki], ["İhtiyaç", bant.ihtiyac], ["Zamanlama", bant.zamanlama]], "sat")}</div>` : ""}
    ${adim.length ? `<div class="sec"><h4>Sonraki adımlar</h4><ul class="ff-ul ff-adm">${adim.map(x => { const m = [x.sorumlu, x.tarih].filter(Boolean).map(esc).join(" · "); return `<li><span class="ff-i acc" aria-hidden="true">${ic("arrow", 16)}</span><span>${esc(asText(x.adim || x))}${m ? `<span class="hint">${m}</span>` : ""}</span></li>`; }).join("")}</ul></div>` : ""}
    ${Array.isArray(a.riskler) && a.riskler.length ? `<div class="sec"><h4>Riskler</h4>${list(a.riskler, "alert", "warn")}</div>` : ""}
    ${a.takip_epostasi ? `<div class="sec"><div class="row ff-mh"><h4>Takip e-postası taslağı</h4><button class="btn btn-g btn-s" type="button" data-copy-el="ff-mail">${ic("copy", 16)}Kopyala</button></div><div id="ff-mail" class="box pre">${esc(a.takip_epostasi)}</div></div>` : ""}
  </div>`;
}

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
  if (b.left < r.left + 16 || b.right > r.right - 24) s.scrollLeft += b.left - r.left - (r.width - b.width) / 2;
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
  PAY_MD,
  PLAN_FALLBACK,
  PLAN_META,
  S,
  abonelikBolum,
  abonelikVar,
  addHist,
  api,
  applyKota,
  asText,
  bindFfKey,
  bindOdeme,
  busy,
  daysLeft,
  durum,
  ekErr,
  ekipBolum,
  erpc,
  esc,
  estDk,
  ffConnect,
  firmaEksik,
  firmaIste,
  fmtD,
  fmtDT,
  fmtN,
  formAlt,
  gate,
  gecmisKaydet,
  gecmisKutu,
  gecmisYukle,
  hataKutu,
  ic,
  klasorAd,
  klasorBos,
  klasorEkip,
  kucuk,
  kv,
  loadBen,
  loadPlanlar,
  mad,
  planEylem,
  mdJoin,
  mdLine,
  mdT,
  msg,
  normUrl,
  odemeAcik,
  odemeForm,
  odemeYukle,
  ozLink,
  payBolum,
  ph,
  planAdi,
  planCta,
  pwField,
  quota,
  redirectTo,
  render,
  resHead,
  rpc,
  safeUrl,
  sayacBoya,
  sb,
  sekmeKlavye,
  seoAdres,
  seoKw,
  seoTemiz,
  seritGoster,
  setMsg,
  shell,
  sk,
  startSync,
  store,
  teklifLink,
  temaSeg,
  yogunlukSeg,
  toast,
  today,
  toolShell,
  trErr,
  trKaynak,
  hataKodIleti,
  htmlEkle,
  htmlYaz,
  hataBildir,
  hataMetni,
  geriAlBildir,
  acilRpc,
  alanHatalari,
  wait,
  yillikToplam,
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
function modYukle(ad) {
  if (M[ad]) return Promise.resolve(M[ad]);
  const q = modQ(ad);
  return M_SOZ[ad] || (M_SOZ[ad] = import(`./m/${ad}.js${q ? "?" + q : ""}`)
    .then(m => (M[ad] = m.default(cekirdek())))
    .catch(err => { delete M_SOZ[ad]; M_HATA[ad] = (M_HATA[ad] || 0) + 1; throw err; }));
}
// Bağlantı üzerine gelince ya da klavyeyle odaklanınca modül dosyası önceden indirilir; aynı adres olduğu için rotaya girince önbellekten gelir. Kurulum (default) yine rotada yapılır.
const ROTA_MOD = { seo: "seo", briefing: "briefing", fireflies: "fireflies", takip: "takip", fiyatlar: "fiyatlar", hesap: "hesap", admin: "yonetim" };
const ISINAN = new Set();
function modIsit(e) {
  const a = e.target.closest?.('a[href^="#/"]'), ad = a && ROTA_MOD[a.getAttribute("href").slice(2)];
  if (!ad || M[ad] || M_SOZ[ad] || ISINAN.has(ad)) return;
  ISINAN.add(ad);
  const q = modQ(ad);
  import(`./m/${ad}.js${q ? "?" + q : ""}`).catch(() => ISINAN.delete(ad));
}
document.addEventListener("pointerover", modIsit, { passive: true });
document.addEventListener("focusin", modIsit);
function modSifirla() { for (const m of Object.values(M)) if (m.sifirla) m.sifirla(); }
// Modül yüklenene kadar kabuk + kısa iskelet; yüklenince sayfa ilk girişteki gibi çizilir. Yüklenemezse kabuk içinde dostça hata.
function modSayfa(ad, fn) {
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
    const b = $app.querySelector("[data-mod-yenile]");
    if (b) b.onclick = () => { busy(b, true, "Yükleniyor…"); modSayfa(ad, fn); };
  });
}
const PAGES = { giris: pageGiris, kayit: pageKayit, sifre: pageSifre, "yeni-sifre": pageYeniSifre, panel: pagePanel, rakip: pageRakip, sekans: pageSekans, seo: pageSeo, briefing: pageBriefing, fireflies: pageFireflies, takip: pageTakip, fiyatlar: pageFiyatlar, hesap: pageHesap, admin: pageAdmin, ozel: pageOzel, davet: pageDavet, klasor: pageKlasor };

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
  const t = e.target.closest("[data-yukselt],[data-pal],[data-go],[data-eye],[data-side],[data-dar],[data-menu]:not(html),[data-atla],[data-logout],[data-firma-yenile],[data-copy],[data-copy-el],[data-reset],[data-tekrar],[data-exp],[data-paylas],[data-pay-kapat],[data-pay-yenile],[data-gecmis-ac],[data-gecmis-yenile],[data-gecmis-kapat],[data-git],.nav a,#seo-show,#seo-dl");
  if (!t) return;
  if (t.dataset.yukselt) { e.preventDefault(); yukselt(t.dataset.yukselt, t); }
  else if (t.hasAttribute("data-pal")) palAc();
  else if (t.dataset.go) { e.preventDefault(); go(t.dataset.go); }
  else if (t.dataset.eye) { const i = document.getElementById(t.dataset.eye); const show = i.type === "password"; i.type = show ? "text" : "password"; t.textContent = show ? "Gizle" : "Göster"; t.setAttribute("aria-label", show ? "Şifreyi gizle" : "Şifreyi göster"); }
  else if (t.hasAttribute("data-side")) cekmece(false);
  else if (t.hasAttribute("data-dar")) menuDarAyarla(!menuDar());
  else if (t.hasAttribute("data-menu")) { CEK_KLAVYE = e.detail === 0; cekmece(!document.getElementById("shell")?.classList.contains("open")); }
  else if (t.hasAttribute("data-atla")) { cekmece(false); document.querySelector("main.main")?.focus(); }
  else if (t.hasAttribute("data-logout")) { geriAlBitir(true); hataKapat(); tbSifirla(true); await sb.auth.signOut(); S.session = null; S.ben = null; FIRMA = { v: undefined, yuk: false, err: "" }; FF = { list: null, err: "", sel: "" }; modSifirla(); PAY = { list: null, err: "", yuk: false }; EKIP = ekipBos(); KLASOR = klasorBos(); DAVET = { sonuc: null }; gecmisSifirla(); go("giris"); }
  else if (t.hasAttribute("data-firma-yenile")) { FIRMA = { v: undefined, yuk: false, err: "" }; render(); }
  else if (t.dataset.paylas) paylas(t.dataset.paylas, t);
  else if (t.dataset.payKapat) payKapat(t.dataset.payKapat, t);
  else if (t.hasAttribute("data-pay-yenile")) { PAY = { list: null, err: "", yuk: false }; payCiz(); }
  else if (t.dataset.copy || t.dataset.copyEl) {
    const txt = t.dataset.copy || document.getElementById(t.dataset.copyEl)?.innerText || "";
    try { await navigator.clipboard.writeText(txt); toast("Kopyalandı ✓"); } catch { toast("Kopyalanamadı; metni seçip kopyalayın."); }
  }
  else if (t.dataset.exp) skExport(t.dataset.exp);
  else if (t.dataset.reset) { const k = t.dataset.reset; delete JOBS[k]; GM_OTO[k] = true; saveJobs(); render(); }
  else if (t.dataset.tekrar) { const k = t.dataset.tekrar, v = FORM_SON[k]; delete JOBS[k]; GM_OTO[k] = true; saveJobs(); render(); if (v) formDoldur(k, v); }
  else if (t.dataset.gecmisAc) gecmisAc(t.dataset.gecmisMod, t.dataset.gecmisAc, { btn: t });
  else if (t.dataset.gecmisYenile) { const k = t.dataset.gecmisYenile; delete GECMIS[k]; if (k === "*") panelGecmis(); else { const el = document.querySelector("#gecmis [data-gm-list]"); if (el) htmlYaz(el, gmListeHtml(k)); gecmisYukle(k); } }
  else if (t.hasAttribute("data-gecmis-kapat")) { GM_TK = null; render(); }
  else if (t.dataset.git) {
    // Sonucun üstündeki "Klasöre kaydet / Paylaş": alttaki kutuya götürür, kutudaki ilk düğmeye odaklanır
    const s = document.getElementById(t.dataset.git);
    // T16 P3: hedef formsa (boş Son çalışmalar → "İlk çalışmayı başlat") ilk doldurulacak alana odaklanır
    if (s) { s.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); s.querySelector(s.tagName === "FORM" ? "input:not([type=hidden]):not([type=checkbox]), textarea, select" : "button, a")?.focus({ preventScroll: true }); }
  }
  else if (t.matches(".nav a")) cekmece(false);
  else if (t.id === "seo-show" || t.id === "seo-dl") {
    const html = JOBS.seo?.res?.sonuc?.html_report;
    if (!html) return;
    if (t.id === "seo-dl") {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
      a.download = "seo-raporu.html"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } else {
      const box = document.getElementById("seo-frame");
      if (box.firstChild) { box.replaceChildren(); t.textContent = "Raporu göster"; return; }
      // T16: allow-same-origin + importNode yolu Berkay onayı bekliyor (DURUM.md); onaya kadar eski srcdoc yolu
      const fr = document.createElement("iframe");
      fr.setAttribute("sandbox", "allow-popups allow-popups-to-escape-sandbox");
      fr.setAttribute("title", mad("seo"));
      fr.srcdoc = html;
      box.appendChild(fr); t.textContent = "Raporu gizle";
    }
  }
});
// Sekme dizileri (role=tablist): yalnız seçili sekme Tab sırasında; ok tuşları/Home/End aşağıdaki keydown'da
function sekmeKlavye(kok) {
  if (!kok) return;
  kok.querySelectorAll('[role="tablist"]').forEach(tl => {
    const ts = [...tl.querySelectorAll('[role="tab"]')];
    const sec = ts.find(t => t.getAttribute("aria-selected") === "true") || ts[0];
    ts.forEach(t => (t.tabIndex = t === sec ? 0 : -1));
  });
}
const SEKME_TUS = ["ArrowLeft", "ArrowRight", "Home", "End"];
const RADYO_TUS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"];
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
    if (!window.__scMenu || !document.getElementById("shell") || !matchMedia(DAR_GENIS).matches) return;
    e.preventDefault();
    menuDarAyarla(!menuDar());
    return;
  }
  if (e.key !== "Escape") return;
  // Kit Esc sırası (tek basış, tek iş): görünen ipucu → iletişim kutusu → açılır menü → çekmece → kalıcı bildirim
  const ip = [...document.querySelectorAll(".nav a, .side-dar, [data-ipucu]")].find(x => (x.matches(":hover") || x.matches(":focus-visible")) && !x.hasAttribute("data-gizle") && (ps => ps.display !== "none" && ps.content !== "none" && ps.content !== "normal")(getComputedStyle(x, "::after")));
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
  if (document.querySelector("#toast-hata.on") && !document.querySelector("dialog[open], .shell.open")) { hataKapat(); return; }
  cekmece(false);
});
// Çekmece açıkken ekran 860 px üstüne genişlerse kapat (inert takılı kalmasın)
matchMedia("(min-width:861px)").addEventListener("change", e => { if (e.matches) cekmece(false); });

// ---------- Başlangıç ----------
sb.auth.onAuthStateChange((ev, session) => {
  S.session = session;
  if (ev === "PASSWORD_RECOVERY") { S.recovery = true; setTimeout(() => go("yeni-sifre"), 0); }
  if (ev === "SIGNED_OUT") { tbSifirla(false); S.ben = null; S.odeme = null; S.abonelik = null; ODM = { sec: "", hata: "", iptal: false, sonuc: "", v: {} }; HP = { degis: "" }; FIRMA = { v: undefined, yuk: false, err: "" }; M.hesap?.sifirla(); PAY = { list: null, err: "", yuk: false }; EKIP = ekipBos(); KLASOR = klasorBos(); DAVET = { sonuc: null }; gecmisSifirla(); if (route &&!AUTH_ROUTES.has(route)) setTimeout(render, 0); }
});
{
  const { data } = await sb.auth.getSession();
  S.session = data.session;
  if (S.session) await loadBen();
  if (/access_token|error_description|[?#&]type=/.test(initialHash))
    history.replaceState(null, "", location.pathname + location.search + "#/" + (S.recovery && S.session ? "yeni-sifre" : S.session ? sonraki() : "giris"));
  window.addEventListener("hashchange", render);
  if (S.session) odemeSonucYakala();
  render();
  for (const k of Object.keys(JOBS)) if (JOBS[k].state === "run") poll(k); else if (S.session && JOBS[k].state === "err" && !JOBS[k].iade) iade(k, JOBS[k]);
}
