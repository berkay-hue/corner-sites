// Faz 13 Rakip Radarı (app.socialmediacorner.co): kullanıcının takip ettiği rakip firmaların blog/RSS/site haritası
// taraması + elle eklenen Instagram/LinkedIn gönderi kayıtları. Uçlar platform() → acct() üzerinden (SMC_EXTRA; başka
// hostta 404), saatlik radarTick index.js cron'unda syncDue'dan kalan bütçeyle çalışır. Tablolar: migrations/0029_radar.sql +
// 0030_radar_takip.sql (Faz 14: firma takibi = radar_takip, her takipte 1–RD_RAKIP rakip = radar_firma.takip_id; plan sınırı
// rakip_radar takip sayar). RR2 (0058_radar_sosyal.sql): LinkedIn şirket sayfası gönderileri radar_blog'a kanal 'linkedin' ile.
// MALİYET: ücretli servis, arama API'si, LLM ya da yeni secret YOK. Instagram sunucudan okunmaz (elle kayıt). LinkedIn yalnız
// RADAR_LI bayrağı açıkken ve yalnız şirket sayfasının herkese açık JSON-LD'si okunur (aşağıda "LinkedIn şirket sayfası"). Tarama Sales rtRakip akışının (sites/salescorner.co/_worker.js) uyarlaması;
// ayrıştırıcılar ReDoS'a karşı doğrusal ([^<>] sınırlı, indexOf/lastIndex) yazıldı. SSRF: rdUrlOk her istek ve her
// yönlendirme adımında; redirect:"manual"; alt istek (RD_ALT), süre (RD_SURE), gövde (RD_MAX), toplam bayt (RD_BAYT /
// RD_TICK_BAYT; CPU) sınırları.
import { planLimits, PLANS, YONETICI_SUTUN } from "./plans.js";

export const RD_MAX = 200000; // gövde baytı (Sales FY_MAX 400 KB'ın yarısı; CPU)
// CPU (ücretsiz plan 10 ms): ayrıştırma okunan bayta doğrusal → bir taramada ve bir cron koşusunda okunan toplam gövde sınırlı.
// Ölçüm (esbuild paketi, en kötü kurgu): 8 × 200 KB = 1,6 MB ≈ 12 ms; 600 KB ≈ 4,6 ms; gerçekçi tarama ≈ 1,5 ms.
export const RD_BAYT = 600000; // bir taramada okunan toplam gövde
export const RD_TICK_BAYT = 800000; // bir cron koşusunda (tüm firmalar) okunan toplam gövde
export const RD_TICK_MIN = 250000; // kalan cron bayt bütçesi bunun altındaysa yeni firma başlamaz (sonraki saate)
export const RD_SURE = 10000; // bir taramanın toplam süresi (ms)
export const RD_YON = 4; // en çok yönlendirme
export const RD_ALT = 8; // bir taramada en çok alt istek
export const RD_TUT = 50; // firma başına saklanan içerik / elle kayıt
export const RD_ARALIK = 7 * 864e5; // başarılı taramadan sonra sonraki tarama
export const RD_GUN = 864e5; // hatalı taramadan / uygun olmayan firmadan sonra
export const RD_ERKEN = 20 * 36e5; // "Şimdi tara" için son taramadan bu yana en az
export const RD_KILIT = 60000; // tarama kilidi
const RD_UA = "Mozilla/5.0 (compatible; SocialMediaCornerRadar/1.0; +https://socialmediacorner.co)";
const RD_ACCEPT = "application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.9, text/html;q=0.8, */*;q=0.5";

// ---- hata / yanıt (cms.js kalıbı; ENABLED bayrağı yok, tablo yoksa 503) ----
export class RadarError extends Error {
  constructor(code, status = 400, extra = null) { super(code); this.code = code; this.status = status; this.extra = extra; }
}
const fail = (code, status = 400, extra = null) => { throw new RadarError(code, status, extra); };
function reply(body, status, origin) {
  const h = { "content-type": "application/json", "cache-control": "no-store" };
  if (origin) { h["access-control-allow-origin"] = origin; h.vary = "Origin"; }
  return new Response(JSON.stringify(body), { status, headers: h });
}
const ok = (c, body, status = 200) => reply({ ok: true, ...body }, status, c.origin);
const NO_TABLE = /no such (table|column)/i;
const gate = fn => async (c, id) => {
  if (id !== undefined && id !== 0 && !Number.isSafeInteger(id)) return reply({ ok: false, error: "not_found" }, 404, c.origin);
  try {
    return await fn(c, id);
  } catch (e) {
    if (e instanceof RadarError) return reply({ ok: false, error: e.code, ...(e.extra || {}) }, e.status, c.origin);
    if (NO_TABLE.test(String(e?.message || ""))) return reply({ ok: false, error: "not_ready" }, 503, c.origin);
    throw e;
  }
};

// İstanbul günü (sabit UTC+3, generate.js genDay ile aynı)
const istDay = t => new Date(t + 3 * 36e5).toISOString().slice(0, 10);

// ---- adres doğrulama ----
// SSRF: yalnız http/https, port boş/80/443, kullanıcı/şifre yok, IP biçimli host yok (IPv4, [IPv6], ondalık/onaltılık tek
// sayı), yerel/iç ad uzayları yok, son etiket harfli (xn-- serbest), toplam ≤500. DNS çözümü Workers'ta görülemez; özel
// adrese çözülen herkese açık ad Cloudflare'in kendi korumasına kalır.
export function rdUrlOk(u) {
  if (typeof u !== "string" || u.length > 500) return false;
  let x;
  try { x = new URL(u); } catch { return false; }
  if (!/^https?:$/.test(x.protocol) || x.username || x.password || (x.port && x.port !== "80" && x.port !== "443")) return false;
  const h = x.hostname.toLowerCase();
  if (!h || h.length > 253 || /[:[\]]/.test(h) || /^[\d.]+$/.test(h) || /^0x/i.test(h)) return false;
  if (/(^|\.)(localhost|localdomain|local|internal|lan|home|corp|intranet|arpa)$/.test(h)) return false;
  if (/(^|\.)socialmediacorner\.co$/.test(h)) return false;
  return /^[a-z0-9-]+(\.[a-z0-9-]+)*\.([a-z]{2,63}|xn--[a-z0-9-]{1,59})$/.test(h);
}
// Kullanıcının yazdığı adresi düzeltir: şema yoksa https, yalnız http/https, # atılır; olmazsa ""
export function rdNorm(s) {
  s = typeof s === "string" ? s.trim() : "";
  if (!s || s.length > 500 || /\s/.test(s)) return "";
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = "https://" + s.replace(/^\/+/, "");
  let x;
  try { x = new URL(s); } catch { return ""; }
  if (!/^https?:$/.test(x.protocol)) return "";
  x.hash = "";
  return x.href;
}

// ---- getir ----
const rdErr = kod => Object.assign(new Error(kod), { kod });
const zamanMi = e => e?.name === "TimeoutError" || e?.name === "AbortError";
const CT_OK = /^(text\/[a-z0-9.+-]+|application\/((x-)?(rss|atom|xhtml)\+)?xml)$/;

// Tek kaynak: yönlendirmeleri elle izler (her adım rdUrlOk + bütçe), gövdeyi RD_MAX'a kadar okur.
// Hata: kod alanlı Error (url | yonlendirme | istek | zaman | baglanti | http_NNN | tur | okuma)
async function rdGet(u, B, fx) {
  for (let i = 0; ; i++) {
    if (!rdUrlOk(u)) throw rdErr(i ? "yonlendirme" : "url");
    if (B.n <= 0 || B.bayt <= 0) throw rdErr("istek");
    const kalan = B.bitis - Date.now();
    if (kalan <= 0) throw rdErr("zaman");
    B.n--;
    let r;
    try {
      r = await fx(u, { redirect: "manual", headers: { "user-agent": RD_UA, accept: RD_ACCEPT }, signal: AbortSignal.timeout(Math.min(RD_SURE, kalan)) });
    } catch (e) { throw rdErr(zamanMi(e) ? "zaman" : "baglanti"); }
    if (r.status >= 300 && r.status < 400) {
      r.body?.cancel?.().catch(() => {});
      const loc = r.headers.get("location");
      if (!loc || i >= RD_YON) throw rdErr("yonlendirme");
      try { u = new URL(loc, u).href; } catch { throw rdErr("yonlendirme"); }
      continue;
    }
    if (!r.ok) { r.body?.cancel?.().catch(() => {}); throw rdErr(`http_${r.status}`); }
    const ct = (r.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (ct && !CT_OK.test(ct)) { r.body?.cancel?.().catch(() => {}); throw rdErr("tur"); }
    const parts = [], tavan = Math.min(RD_MAX, B.bayt ?? RD_MAX);
    let n = 0;
    if (r.body) {
      const rd = r.body.getReader();
      try {
        while (n < tavan) {
          const { done, value } = await rd.read();
          if (done) break;
          const v = value.byteLength > tavan - n ? value.subarray(0, tavan - n) : value;
          parts.push(v);
          n += v.byteLength;
        }
      } catch (e) { throw rdErr(zamanMi(e) ? "zaman" : "okuma"); }
      finally { rd.cancel().catch(() => {}); if (B.bayt != null) B.bayt -= n; }
    }
    const buf = new Uint8Array(n);
    let o = 0;
    for (const p of parts) { buf.set(p, o); o += p.byteLength; }
    return { ok: true, status: r.status, url: u, text: new TextDecoder().decode(buf) };
  }
}

// ---- ayrıştırma (doğrusal) ----
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
function ent(s) {
  return s.replace(/&(#[xX][0-9a-fA-F]{1,6}|#\d{1,7}|[a-zA-Z]{2,8});/g, (m, e) => {
    if (e[0] !== "#") return ENT[e.toLowerCase()] ?? m;
    const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return n > 0 && n < 0x110000 && !(n >= 0xd800 && n < 0xe000) ? String.fromCodePoint(n) : "";
  });
}
const TAG = /<[^<>]*>/g;
// CDATA açılır, etiketler atılır, varlıklar çözülür (kaçışlı etiketler de atılır), boşluk sıkışır
function rdText(s) {
  if (!s) return "";
  if (s.includes("<![CDATA[")) s = s.split("<![CDATA[").join("").split("]]>").join("");
  return ent(s.replace(TAG, " ")).replace(TAG, " ").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
}
const RE_CACHE = new Map();
const re = (src, fl) => { const k = fl + src; let r = RE_CACHE.get(k); if (!r) { r = new RegExp(src, fl); RE_CACHE.set(k, r); } return r; };
const esc = t => t.replace(/[.:]/g, "\\$&");
// <t …>…</t> içeriği (ilk boş olmayan, metne çevrilmiş); kendini kapatan etiket atlanır
function grabRaw(b, t) {
  const op = re(`<${esc(t)}(?:\\s[^<>]*)?>`, "gi");
  op.lastIndex = 0;
  let m;
  while ((m = op.exec(b))) {
    if (m[0].endsWith("/>")) continue;
    const st = m.index + m[0].length, cl = re(`</${esc(t)}\\s*>`, "gi");
    cl.lastIndex = st;
    const e = cl.exec(b);
    if (!e) return "";
    return b.slice(st, e.index);
  }
  return "";
}
function grab(b, tags) {
  for (const t of tags) { const v = rdText(grabRaw(b, t)); if (v) return v; }
  return "";
}
function attr(s, name) {
  const m = re(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"<>]*)"|'([^'<>]*)'|([^\\s"'<>]+))`, "i").exec(s);
  return m ? ent(m[1] ?? m[2] ?? m[3] ?? "").trim() : "";
}
const httpMi = s => /^https?:\/\//i.test(s);
function linkOf(b) {
  const t = grab(b, ["link"]);
  if (httpMi(t)) return t;
  const L = re("<link(\\s[^<>]*)>", "gi");
  L.lastIndex = 0;
  let m, any = "";
  while ((m = L.exec(b))) {
    const href = attr(m[1], "href"), rel = attr(m[1], "rel").toLowerCase();
    if (!href) continue;
    if (!rel || rel === "alternate") return href;
    any ||= href;
  }
  if (any) return any;
  const loc = grab(b, ["loc"]);
  if (loc) return loc;
  const g = grab(b, ["guid", "id"]);
  return httpMi(g) ? g : "";
}
const sonParca = link => {
  try {
    const seg = new URL(link).pathname.split("/").filter(Boolean).pop() || "";
    return decodeURIComponent(seg).replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[-_]+/g, " ").trim();
  } catch { return ""; }
};

// RSS/Atom/site haritası/harita dizini → {kind, items:[{title, link, t}], subs?}; tanınmazsa null
export function rdParse(text) {
  if (typeof text !== "string" || !text) return null;
  const head = text.slice(0, 3000);
  const kind = /<rss[\s>]|<rdf:RDF[\s>]/i.test(head) ? "rss" : /<feed[\s>]/i.test(head) ? "atom"
    : /<urlset[\s>]/i.test(head) ? "sitemap" : /<sitemapindex[\s>]/i.test(head) ? "index" : null;
  if (!kind) return null;
  if (kind === "index") {
    const subs = [], L = /<loc(?:\s[^<>]*)?>([^<]*(?:<!\[CDATA\[[^\]]*\]\]>)?[^<]*)<\/loc\s*>/gi;
    let m;
    while ((m = L.exec(text)) && subs.length < 200) { const v = rdText(m[1]); if (httpMi(v)) subs.push(v); }
    return { kind, items: [], subs };
  }
  const items = [], op = /<(item|entry|url)(?:\s[^<>]*)?>/gi;
  let m;
  while ((m = op.exec(text)) && items.length < 300) {
    const st = m.index + m[0].length, cl = re(`</${m[1]}\\s*>`, "gi");
    cl.lastIndex = st;
    const e = cl.exec(text), end = e ? e.index : text.length;
    const b = text.slice(st, end);
    op.lastIndex = e ? e.index + e[0].length : text.length;
    const link = linkOf(b).trim();
    if (!link) continue;
    const ds = grab(b, ["pubDate", "published", "updated", "lastmod", "dc:date"]);
    const t = ds ? Date.parse(ds) || 0 : 0;
    let title = kind === "sitemap" ? "" : grab(b, ["title"]);
    if (!title) title = sonParca(link);
    items.push({ title: title.slice(0, 220), link, t });
  }
  return { kind, items };
}

const RT_AY = ["ocak", "şubat", "mart", "nisan", "mayıs", "haziran", "temmuz", "ağustos", "eylül", "ekim", "kasım", "aralık",
  "january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const AY_NO = new Map();
RT_AY.forEach((a, i) => { AY_NO.set(a, (i % 12) + 1); if (!AY_NO.has(a.slice(0, 3))) AY_NO.set(a.slice(0, 3), (i % 12) + 1); });
AY_NO.set("sept", 9);
const rtAy = s => { const k = s.toLocaleLowerCase("tr-TR"); return AY_NO.get(k) || AY_NO.get(k.slice(0, 3)) || AY_NO.get(s.toLowerCase()) || AY_NO.get(s.toLowerCase().slice(0, 3)) || 0; };
const gunUtc = (y, a, g) => (a >= 1 && a <= 12 && g >= 1 && g <= 31 ? Date.UTC(y, a - 1, g) : 0);
// Metindeki ilk tarih (ISO / "12 Mart 2025" / "March 12, 2025") → UTC ms; yoksa 0
export function rdDate(s) {
  if (typeof s !== "string" || !s) return 0;
  let m = /datetime=["'](\d{4}-\d{2}-\d{2})|\b(20\d\d-[01]\d-[0-3]\d)\b/.exec(s);
  if (m) { const t = Date.parse((m[1] || m[2]) + "T00:00:00Z"); if (t) return t; }
  m = /\b([0-3]?\d)\.?\s{1,3}([A-Za-zÇĞİÖŞÜçğıöşü]{3,9})\.?,?\s{1,3}(20\d\d)\b/.exec(s);
  if (m) { const t = gunUtc(+m[3], rtAy(m[2]), +m[1]); if (t) return t; }
  m = /\b([A-Za-z]{3,9})\.?\s{1,3}([0-3]?\d)(?:st|nd|rd|th)?,?\s{1,3}(20\d\d)\b/.exec(s);
  if (m) { const t = gunUtc(+m[3], rtAy(m[1]), +m[2]); if (t) return t; }
  return 0;
}

const RT_BLOG = /^\/(?:[a-z]{2}\/)?(blog|yazilar|yazi|makale|makaleler|insights|news|haber|haberler|resources|articles|posts?|icerik|kaynaklar|magazine)\/[^/]+\/?$/i;
const hostEs = h => h.toLowerCase().replace(/^www\./, "");
// Blog liste sayfasındaki yazı bağlantıları → [{title, link, t}] (≤60, sayfa sırası)
// CPU (ücretsiz plan 10 ms): en çok 1500 <a> bakılır; aynı href bir kez çözülür; bağlantı başına ≤3 başlık adayı;
// 60 farklı bağlantıdan sonra durur; tarih yalnız ardışık tekrar dizisinin başında aranır (pencereler örtüşmez → doğrusal).
export const RD_A_MAX = 1500;
export function rdHtmlList(html, base) {
  if (typeof html !== "string" || !html) return [];
  let bu;
  try { bu = new URL(base); } catch { return []; }
  const host = hostEs(bu.hostname), occ = [], A = /<a(\s[^<>]*)>/gi, cozum = new Map(), kac = new Map();
  let m, bak = 0;
  while ((m = A.exec(html)) && ++bak <= RD_A_MAX) {
    const href = attr(m[1], "href");
    if (!href || href[0] === "#") continue;
    let link = cozum.get(href);
    if (link === undefined) {
      link = "";
      if (!/^(mailto|tel|javascript|data):/i.test(href)) {
        try {
          const x = new URL(href, bu);
          if (/^https?:$/.test(x.protocol) && hostEs(x.hostname) === host && RT_BLOG.test(x.pathname)) link = bu.origin + x.pathname;
        } catch { /* geçersiz */ }
      }
      if (cozum.size < 2000) cozum.set(href, link);
    }
    if (!link) continue;
    const k = kac.get(link) || 0;
    if (!k && kac.size >= 60) { occ.push({ pos: m.index, link, title: "" }); break; } // yalnız önceki tarih penceresinin sınırı
    if (k >= 3) continue;
    kac.set(link, k + 1);
    const st = m.index + m[0].length, win = html.slice(st, st + 4000), ci = win.search(/<\/a\s*>/i);
    occ.push({ pos: m.index, link, title: rdText(ci < 0 ? win.slice(0, 600) : win.slice(0, ci)) });
  }
  const by = new Map();
  for (let i = 0; i < occ.length; i++) {
    const o = occ[i];
    let r = by.get(o.link);
    if (!r) { if (by.size >= 60) continue; r = { title: "", link: o.link, t: 0, pos: o.pos }; by.set(o.link, r); }
    if (o.title.length > r.title.length) r.title = o.title;
    if (!r.t && (i === 0 || occ[i - 1].link !== o.link)) {
      let j = i + 1;
      while (j < occ.length && occ[j].link === o.link) j++;
      const end = Math.min(j < occ.length ? occ[j].pos : html.length, o.pos + 4000), raw = html.slice(o.pos, end);
      r.t = rdDate(raw) || rdDate(rdText(raw));
    }
  }
  return [...by.values()].sort((a, b) => a.pos - b.pos).map(r => ({
    title: (r.title.length >= 8 ? r.title : sonParca(r.link) || r.title).slice(0, 220), link: r.link, t: r.t,
  }));
}
const rdIsHtml = r => !!r?.ok && /<html|<!doctype html/i.test(r.text.slice(0, 2000));

// ---- LinkedIn şirket sayfası (RR2, 24.12) ----
// Bayrak RADAR_LI (wrangler [vars]): yok/"" ya da "0" = kapalı (linkedin.com'a hiç istek yok; RR1 elle ekleme), "1" = herkes,
// "6,12" = yalnız bu kullanıcı id'leri (pilot). NEDEN VARSAYILAN KAPALI: linkedin.com/robots.txt "User-agent: * Disallow: /"
// ve otomatik erişimi izne bağlıyor (whitelist-crawl@linkedin.com); açmak Berkay'ın kararı (PR.md).
// Okuma: oturumsuz şirket sayfası, istek başına TEK GET (RD_UA, yönlendirme yalnız aynı /company/<ad> içinde), <head> içindeki
// JSON-LD SocialMediaPosting blokları indexOf ile (doğrusal) ayıklanır; </head> görülünce okuma durur (LI_MAX tavan).
// KİŞİSEL VERİ YOK: yalnız gönderi adresi, metnin ilk LI_METIN karakteri ve yayın günü; yazar, yorum, tepki, görsel saklanmaz;
// yazarı kişi (Person) olan gönderi (paylaşılan çalışan gönderisi) alınmaz.
export const LI_MAX = 200000; // okunacak en çok bayt (JSON-LD <head> içinde; tipik 15–60 KB)
export const LI_SURE = 6000; // LinkedIn isteğinin süresi (ms; blog taramasından ayrı pencere)
// rrux2: LinkedIn penceresi toplam bütçeye bağlı: blog bitişinden (RD_SURE) en çok LI_EK sonra kapanır → rakip başına ≤ 13 sn + D1
// (önceden blog 10 sn + LinkedIn ayrıca 6 sn = 16 sn). Hızlı blogda LinkedIn LI_SURE'nin tamamını alır.
export const LI_EK = 3000;
export const liBitis = (bitis, now = Date.now()) => Math.min(now + LI_SURE, bitis + LI_EK);
export const LI_TUT = 10; // bir okumada en çok gönderi
export const LI_METIN = 280; // saklanan metin
export const LI_YON = 2; // en çok yönlendirme (ör. /company/x/ → /company/x, ülke alt alanı → www); istek = LI_YON + 1
const LI_HOST = /^(?:(?:www|[a-z]{2})\.)?linkedin\.com$/i;
const LI_SLUG = /^[A-Za-z0-9%._~-]{1,150}$/;
export function liListe(env) {
  const v = String(env?.RADAR_LI ?? "").trim();
  if (!v || v === "0") return { hepsi: false, ids: [] };
  if (v === "1") return { hepsi: true, ids: [] };
  return { hepsi: false, ids: v.split(",").map(x => Number(x.trim())).filter(x => Number.isSafeInteger(x) && x > 0) };
}
export const liAcik = (env, uid) => { const L = liListe(env); return L.hepsi || L.ids.includes(Number(uid)); };
// Kayıtlı LinkedIn alanı (liNorm biçimi) ya da sitede bulunan adres → okunacak şirket sayfası; şirket değilse (in/showcase) ""
export function liSirket(li) {
  if (typeof li !== "string" || !li || li.length > 300) return "";
  let x;
  try { x = new URL(li); } catch { return ""; }
  const m = /^\/company\/([^/]+)\/?$/.exec(x.pathname);
  if (x.protocol !== "https:" || x.username || x.password || x.port || !LI_HOST.test(x.hostname) || !m || !LI_SLUG.test(m[1])) return "";
  return `https://www.linkedin.com/company/${m[1]}/`;
}
// Okunacak sayfa: kullanıcı LinkedIn alanını doldurduysa YALNIZ o (kişi/showcase sayfasıysa "" → okunmaz; sitede bulunan başka
// şirket sayfasına geçilmez), boşsa rakibin sitesinde bulunan şirket sayfası (li_bul). rdRakip, durumOut, tara ve cron aynı kural.
export const liHedef = f => (f?.li ? liSirket(f.li) : liSirket(f?.li_bul));
// SSRF: yalnız https linkedin.com (www/ülke alt alanı) /company/<ad> ve altındaki /posts; başka her şey (giriş duvarı dahil) red
export function liUrlOk(u) {
  if (!rdUrlOk(u)) return false;
  const x = new URL(u);
  return x.protocol === "https:" && !x.port && LI_HOST.test(x.hostname) && /^\/company\/[A-Za-z0-9%._~-]{1,150}(?:\/posts)?\/?$/.test(x.pathname);
}
const LI_DUVAR = /^\/(?:authwall|login|checkpoint|uas|signup|m\/login)(?:\/|$)/i;
// Tek LinkedIn sayfası: yönlendirme en çok LI_YON (aynı şirket sayfası içinde; her adım B.n'den bir istek), gövde LI_MAX'a kadar;
// </head>'e kadar SocialMediaPosting görüldüyse orada durur (bloklar <head> içinde), görülmediyse gövdede de aranır.
// Hata kodu: url | yonlendirme | authwall | engel (999/403) | oran (429) | http_NNN | tur | zaman | baglanti | okuma | istek
async function liGet(u, B, fx) {
  for (let i = 0; ; i++) {
    if (!liUrlOk(u)) {
      let duvar = false;
      try { const x = new URL(u); duvar = LI_HOST.test(x.hostname) && LI_DUVAR.test(x.pathname); } catch { /* geçersiz */ }
      throw rdErr(duvar ? "authwall" : i ? "yonlendirme" : "url");
    }
    if (B.n <= 0) throw rdErr("istek");
    const kalan = B.bitis - Date.now();
    if (kalan <= 0) throw rdErr("zaman");
    B.n--;
    let r;
    try {
      r = await fx(u, { redirect: "manual", headers: { "user-agent": RD_UA, accept: "text/html" }, signal: AbortSignal.timeout(Math.min(LI_SURE, kalan)) });
    } catch (e) { throw rdErr(zamanMi(e) ? "zaman" : "baglanti"); }
    if (r.status >= 300 && r.status < 400) {
      r.body?.cancel?.().catch(() => {});
      const loc = r.headers.get("location");
      if (!loc || i >= LI_YON) throw rdErr("yonlendirme");
      try { u = new URL(loc, u).href; } catch { throw rdErr("yonlendirme"); }
      continue;
    }
    if (r.status === 999 || r.status === 403) { r.body?.cancel?.().catch(() => {}); throw rdErr("engel"); }
    if (r.status === 429) { r.body?.cancel?.().catch(() => {}); throw rdErr("oran"); }
    if (!r.ok) { r.body?.cancel?.().catch(() => {}); throw rdErr(`http_${r.status}`); }
    const ct = (r.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (ct && ct !== "text/html") { r.body?.cancel?.().catch(() => {}); throw rdErr("tur"); }
    let text = "", n = 0, bas = 0;
    if (r.body) {
      const rd = r.body.getReader(), dec = new TextDecoder();
      try {
        while (n < LI_MAX) {
          const { done, value } = await rd.read();
          if (done) break;
          const v = value.byteLength > LI_MAX - n ? value.subarray(0, LI_MAX - n) : value;
          text += dec.decode(v, { stream: true });
          n += v.byteLength;
          if (bas >= 0) {
            const h = text.indexOf("</head", Math.max(0, bas - 8));
            if (h < 0) bas = text.length;
            else if (text.lastIndexOf("SocialMediaPosting", h) >= 0) break; // gönderiler <head> içinde: gövdeyi okumaya gerek yok
            else bas = -1; // <head>'de gönderi yok: gövdede aranır (LI_MAX'a kadar)
          }
        }
      } catch (e) { throw rdErr(zamanMi(e) ? "zaman" : "okuma"); }
      finally { rd.cancel().catch(() => {}); B.okunan = (B.okunan || 0) + n; }
    }
    return { url: u, text };
  }
}
const tipMi = (o, t) => !!o && typeof o === "object" && (o["@type"] === t || (Array.isArray(o["@type"]) && o["@type"].includes(t)));
const liMetin = s => {
  // paragraf (\n) korunur (istemci pre-line); öteki denetim karakterleri ve boşluk dizileri tek boşluk, en çok bir boş satır
  s = String(s).replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, " ").replace(/[ \u00a0]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (s.length <= LI_METIN) return s;
  let k = s.slice(0, LI_METIN - 1);
  if (/[\ud800-\udbff]$/.test(k)) k = k.slice(0, -1);
  return k.replace(/\s+\S{0,30}$/, "") + "…";
};
const LI_POST = /^\/(?:posts|feed\/update)\/[^?#\s]{1,400}$/;
// HTML → [{link, baslik, tarih}] (≤LI_TUT; sayfa sırası). Yalnız <script type="application/ld+json"> blokları (en çok 40,
// blok ≤100 KB) indexOf ile; içinde dizi, @graph ya da tek nesne. Kişi yazarlı gönderi atlanır; alanlar yalnız bu üçü.
export function rdLiAyikla(html, now = Date.now()) {
  if (typeof html !== "string" || !html) return [];
  const out = [], gor = new Set(), sinir = now + RD_GUN;
  let i = 0, blok = 0;
  while (out.length < LI_TUT && blok < 40) {
    const s = html.indexOf("<script", i);
    if (s < 0) break;
    const te = html.indexOf(">", s);
    if (te < 0) break;
    const ce = html.indexOf("</script", te);
    if (ce < 0) break;
    i = ce + 8;
    const tag = html.slice(s, te + 1);
    if (!/\stype\s*=\s*["']?application\/ld\+json["'\s>]/i.test(tag)) continue;
    blok++;
    if (ce - te > 100000) continue;
    let j;
    try { j = JSON.parse(html.slice(te + 1, ce)); } catch { continue; }
    const kok = Array.isArray(j) ? j : Array.isArray(j?.["@graph"]) ? j["@graph"] : [j];
    for (const o of kok.slice(0, 50)) {
      if (out.length >= LI_TUT || !tipMi(o, "SocialMediaPosting")) continue;
      const au = Array.isArray(o.author) ? o.author[0] : o.author;
      if (tipMi(au, "Person")) continue;
      const ham = typeof o.url === "string" ? o.url : typeof o.mainEntityOfPage === "string" ? o.mainEntityOfPage : o.mainEntityOfPage?.["@id"];
      let link;
      try {
        const x = new URL(String(ham || ""));
        if (x.protocol !== "https:" || !LI_HOST.test(x.hostname) || !LI_POST.test(x.pathname)) continue;
        link = "https://www.linkedin.com" + x.pathname;
      } catch { continue; }
      if (link.length > 500 || gor.has(link)) continue;
      const metin = liMetin([o.articleBody, o.text, o.headline].find(v => typeof v === "string" && v.trim()) || "");
      if (!metin) continue;
      gor.add(link);
      const t = Date.parse(typeof o.datePublished === "string" ? o.datePublished : "");
      out.push({ link, baslik: metin, tarih: t > 0 && t <= sinir ? istDay(t) : "" });
    }
  }
  return out;
}
// Rakip sitesindeki ilk linkedin.com/company/<ad> bağlantısı (indexOf, en çok 30 aday; JSON içinde kaçışlı "\/" biçimi de) →
// şirket sayfası; yoksa ""
const LI_IZ = ["linkedin.com/company/", "linkedin.com\\/company\\/"];
export function rdLiBul(html) {
  if (typeof html !== "string") return "";
  let i = 0;
  const yer = [-2, -2]; // her iz için sıradaki konum; -2 = henüz aranmadı, -1 = yok
  for (let k = 0; k < 30; k++) {
    let p = -1, L = 0;
    for (let z = 0; z < 2; z++) {
      if (yer[z] === -1) continue;
      if (yer[z] < i) yer[z] = html.indexOf(LI_IZ[z], i);
      if (yer[z] >= 0 && (p < 0 || yer[z] < p)) { p = yer[z]; L = LI_IZ[z].length; }
    }
    if (p < 0) return "";
    i = p + L;
    const m = /^[A-Za-z0-9%._~-]{1,150}/.exec(html.slice(i, i + 151));
    const onu = html.slice(Math.max(0, p - 12), p);
    if (m && /(?:^|[/"'=\s])(?:https?:\/\/)?(?:(?:www|[a-z]{2})\.)?$/i.test(onu) && !/^(?:linkedin|company)$/i.test(m[0])) return `https://www.linkedin.com/company/${m[0]}/`;
  }
  return "";
}
// Şirket sayfasını okur → {ok, error, items}; ağ hataları dönüşe yazılır (atılmaz). Giriş/kayıt sayfası (200) → authwall.
// İstek kanonik adrese gider (sonda "/" yok: 24.12 ön ölçümde /posts/ → /company/<ad>; boşuna yönlendirme adımı harcanmaz).
export async function rdLiTara(li, { fetch: fx = globalThis.fetch, B = { n: LI_YON + 1, bitis: Date.now() + LI_SURE } } = {}) {
  const u = liSirket(li);
  if (!u) return { ok: false, error: "url", items: [] };
  let r;
  try { r = await liGet(u.slice(0, -1), B, fx); } catch (e) { return { ok: false, error: e?.kod || "baglanti", items: [] }; }
  const items = rdLiAyikla(r.text);
  if (items.length) return { ok: true, error: "", items };
  const baslik = /<title[^<>]*>([^<]{0,200})/i.exec(r.text)?.[1] || "";
  return { ok: false, error: /sign ?(in|up)|log ?in|join linkedin|oturum aç|üye ol|giriş/i.test(baslik) || r.text.includes("authwall") ? "authwall" : "bos", items: [] };
}

// ---- tarama ----
const ONCELIK = { url: 9, yonlendirme: 8, zaman: 7, baglanti: 6, tur: 5, okuma: 4, istek: 3 };
const yazi = p => { try { return /\/(blog|blogs|post|posts|article|articles|news|insights|resources|magazine|haber|yazi|yazilar|makale|makaleler)\/[^/]+/i.test(new URL(p.link).pathname); } catch { return false; } };
// Site haritası temizliği: ≥5 öğede aynı gece yarısı olmayan zaman = üretim anı → tarih yok; ≥3 yazı yolu varsa yalnız onlar
function temizle(p) {
  const say = new Map();
  for (const i of p.items) if (i.t) say.set(i.t, (say.get(i.t) || 0) + 1);
  const items = p.items.map(i => (i.t && say.get(i.t) >= 5 && i.t % RD_GUN !== 0 ? { ...i, t: 0 } : i));
  const posts = items.filter(yazi);
  const q = { ...p, items: posts.length >= 3 ? posts : items };
  return { q, iyi: posts.length >= 3 && q.items.some(i => i.t) };
}

// Bir firmanın kaynağını bulur ve içeriklerini döndürür; ağ hataları dönüşe yazılır, atılmaz.
// → {ok, error, feed_url, kaynak:"rss"|"atom"|"sitemap"|"html", items:[{link, baslik, tarih}]}
export async function rdTara(f, { fetch: fx = globalThis.fetch, B = { n: RD_ALT, bitis: Date.now() + RD_SURE } } = {}) {
  if (!(B.bayt >= 0)) B.bayt = RD_BAYT;
  const start = f?.feed || f?.web || "";
  if (!rdUrlOk(start)) return { ok: false, error: "url", feed_url: "", kaynak: "", items: [] };
  let e0 = "", son = "", anyOk = false;
  const get = async u => {
    try { const r = await rdGet(u, B, fx); anyOk = true; return r; }
    catch (e) { const k = e?.kod || "baglanti"; son = k; if (!anyOk && (!e0 || (ONCELIK[k] || 1) > (ONCELIK[e0] || 1))) e0 = k; return null; }
  };
  const live = () => B.n > 0 && B.bayt > 0 && Date.now() < B.bitis;
  const feedOf = r => { const p = r && rdParse(r.text); return p ? { r, p } : null; };
  const origin = new URL(rdUrlOk(f?.web || "") ? f.web : start).origin;
  let cand = null, page = null;
  const r0 = await get(start);
  cand = feedOf(r0);
  if (!cand && rdIsHtml(r0)) page = r0;
  if (!cand && !page && f?.web && f.web !== start && rdUrlOk(f.web) && live()) {
    const r1 = await get(f.web);
    cand = feedOf(r1);
    if (!cand && rdIsHtml(r1)) page = r1;
  }
  if (!cand && page) {
    const L = /<link(\s[^<>]*)>/gi, alt = [];
    const headEnd = page.text.search(/<\/head\s*>/i), headTxt = page.text.slice(0, headEnd < 0 ? 60000 : headEnd);
    let m;
    while ((m = L.exec(headTxt)) && alt.length < 10) {
      const rel = attr(m[1], "rel").toLowerCase(), type = attr(m[1], "type").toLowerCase(), href = attr(m[1], "href");
      if (!href || !/(^|\s)alternate(\s|$)/.test(rel) || !/(rss|atom)\+xml/.test(type)) continue;
      try { alt.push(new URL(href, page.url).href); } catch { /* geçersiz */ }
    }
    alt.sort((a, b) => /comment|yorum/i.test(a) - /comment|yorum/i.test(b));
    for (const u of alt.slice(0, 2)) { if (!live()) break; cand = feedOf(await get(u)); if (cand) break; }
  }
  if (!cand) {
    for (const p of ["/feed", "/rss.xml", "/blog/feed", "/sitemap.xml"]) {
      if (!live()) break;
      cand = feedOf(await get(origin + p));
      if (cand) break;
    }
  }
  const indexAc = async c => {
    if (c?.p.kind !== "index") return c;
    const subs = c.p.subs || [];
    const sub = subs.find(s => /post|blog|magazine|article|news|haber|yazi|makale/i.test(s)) || subs[0];
    if (!sub || !live()) return null;
    const c2 = feedOf(await get(sub));
    return c2 && c2.p.kind !== "index" ? c2 : null;
  };
  cand = await indexAc(cand);
  if (cand?.p.kind === "sitemap") {
    const t1 = temizle(cand.p);
    cand = { r: cand.r, p: t1.q };
    if (!t1.iyi && B.n > 1 && live()) {
      const rb = await get(origin + "/robots.txt");
      const sm = rb ? [...rb.text.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map(x => x[1]).slice(0, 50) : [];
      const sub = sm.find(s => /blog|magazine|post|article/i.test(s)) || sm.find(s => /news|insight|resource|haber|yazi|makale/i.test(s));
      if (sub && sub !== cand.r.url && live()) {
        const c2 = await indexAc(feedOf(await get(sub)));
        if (c2?.p.kind === "sitemap") {
          const t2 = temizle(c2.p);
          if (t2.iyi || t2.q.items.some(i => i.t)) cand = { r: c2.r, p: t2.q };
        } else if (c2) cand = c2;
      }
    }
    if (cand.p.kind === "sitemap" && !cand.p.items.some(i => i.t) && live()) {
      const h = await blogSayfa();
      if (h) cand = h;
    }
  }
  async function blogSayfa() {
    let pg = page && /\/(blog|yazilar|makale|insights|news|haber|resources|articles|magazine)/i.test(new URL(page.url).pathname) ? page : null;
    if (!pg && live()) { const r = await get(origin + "/blog"); if (rdIsHtml(r)) pg = r; }
    if (!pg) return null;
    const items = rdHtmlList(pg.text, pg.url);
    return items.length >= 2 ? { r: pg, p: { kind: "html", items } } : null;
  }
  if (!cand && live()) cand = await blogSayfa();
  // RR2: rakibin sitesindeki LinkedIn şirket sayfası bağlantısı (okunan ana sayfa HTML'inden; yoksa alan yok)
  const lbv = page ? rdLiBul(page.text) : "", lb = lbv ? { li_bul: lbv } : {};
  if (!cand || !cand.p.items.length) {
    const error = !anyOk ? e0 || "bos" : son === "istek" || son === "zaman" ? son : "bos";
    return { ok: false, error, feed_url: "", kaynak: "", items: [], ...lb };
  }
  const sinir = Date.now() + RD_GUN, gor = new Set(), items = [];
  for (const i of cand.p.items) {
    let link;
    try { const x = new URL(i.link, cand.r.url); if (!/^https?:$/.test(x.protocol)) continue; x.hash = ""; link = x.href; } catch { continue; }
    if (link.length > 500 || gor.has(link)) continue;
    gor.add(link);
    const t = i.t > 0 && i.t <= sinir ? i.t : 0;
    items.push({ link, baslik: (i.title || "").slice(0, 220), t, sira: items.length });
  }
  items.sort((a, b) => (b.t - a.t) || (a.sira - b.sira));
  return {
    ok: true, error: "", feed_url: cand.r.url, kaynak: cand.p.kind,
    items: items.slice(0, RD_TUT).map(i => ({ link: i.link, baslik: i.baslik, tarih: i.t ? istDay(i.t) : "" })), ...lb,
  };
}

// Tarama sonucunu yazar (tek batch): içerik ekle + kanal başına RD_TUT'a buda + durum (kilit açılır). ilk: henüz başarılı blog
// taraması yok. s = blog sonucu; site/RSS'siz (yalnız LinkedIn) rakipte null → blog durumu (hata, kaynak) değişmez, sonraki haftalık.
// l = LinkedIn sonucu (okunmadıysa null): başarısızlığı taramayı başarısız saymaz (sonraki/hata_say blog'a göre), yalnız li_hata.
// → bulunan: bu taramada yeni eklenen içerik satırı (INSERT meta.changes toplamı; zaten kayıtlı olan sayılmaz) (rrux2). Sınır durumu:
// kanalda RD_TUT dolu ve gelen satır en eskilerden daha eskiyse aynı batch'teki budama onu hemen siler, yine de sayılır.
async function rdYaz(DB, f, s, now, ilk, l = null) {
  const stm = [], ins = [];
  const icerikYaz = (items, kanal, ilkTur) => {
    ins.push(stm.length);
    stm.push(DB.prepare(
      "INSERT OR IGNORE INTO radar_blog (firma_id, link, baslik, tarih, ilk_gorulme, ilk_tur, kanal) SELECT ?1, json_extract(j.value, '$.l'), "
      + "json_extract(j.value, '$.b'), json_extract(j.value, '$.t'), ?2, ?3, ?5 FROM json_each(?4) j",
    ).bind(f.id, now, ilkTur ? 1 : 0, JSON.stringify(items.map(i => ({ l: i.link, b: i.baslik, t: i.tarih }))), kanal));
    stm.push(DB.prepare(
      "DELETE FROM radar_blog WHERE firma_id = ?1 AND kanal = ?3 AND id NOT IN (SELECT id FROM radar_blog WHERE firma_id = ?1 AND kanal = ?3 "
      + "ORDER BY tarih DESC, ilk_gorulme DESC, id DESC LIMIT ?2)",
    ).bind(f.id, RD_TUT, kanal));
  };
  if (s?.ok && s.items.length) icerikYaz(s.items, "blog", ilk);
  if (l?.ok && l.items.length) icerikYaz(l.items, "linkedin", !(Number(f.li_son) > 0));
  if (s) {
    const basari = !!s.ok, hs = basari ? 0 : (Number(f.hata_say) || 0) + 1;
    const sonraki = now + (basari || hs >= 3 ? RD_ARALIK : RD_GUN);
    stm.push(DB.prepare(
      "UPDATE radar_durum SET son_tarama = ?1, sonraki = ?2, son_hata = ?3, hata_say = ?4, feed_url = CASE WHEN ?5 = 1 THEN ?6 ELSE feed_url END, "
      + "kaynak = CASE WHEN ?5 = 1 THEN ?7 ELSE kaynak END, li_bul = CASE WHEN ?9 <> '' THEN ?9 ELSE li_bul END, kilit = 0 WHERE firma_id = ?8",
    ).bind(now, sonraki, basari ? "" : String(s.error || "bos").slice(0, 20), hs, basari ? 1 : 0, s.feed_url || "", s.kaynak || "", f.id, liSirket(s.li_bul || "")));
  } else {
    stm.push(DB.prepare("UPDATE radar_durum SET son_tarama = ?1, sonraki = ?2, kilit = 0 WHERE firma_id = ?3").bind(now, now + RD_ARALIK, f.id));
  }
  if (l) stm.push(DB.prepare("UPDATE radar_durum SET li_son = ?1, li_hata = ?2 WHERE firma_id = ?3").bind(now, l.ok ? "" : String(l.error || "bos").slice(0, 20), f.id));
  const res = await DB.batch(stm);
  return ins.reduce((a, i) => a + (Number(res?.[i]?.meta?.changes) || 0), 0);
}

// Bir rakibin otomatik kanalları: blog (site/RSS varsa; B bütçesi) + LinkedIn (liOn ve şirket sayfası: kayıtlı alan, yoksa sitede
// bulunan; liHedef). LinkedIn'e blog bütçesinden 1 istek ayrılır, blogdan artan istekle en çok LI_YON + 1 (yönlendirme) olur; rakip
// başına toplam ≤ RD_ALT; kendi LI_SURE penceresi var, ama blog bitişini en çok LI_EK aşar (liBitis, rrux2). Bu taramada sitede
// ilk kez bulunan adres yalnız blog bütçesinden istek arttıysa aynı turda okunur. → {s, l, sub, bayt}
async function rdRakip(f, { fx, liOn, bitis, bayt }) {
  let liAdr = liOn ? liHedef(f) : "";
  const n0 = RD_ALT - (liAdr ? 1 : 0), B = { n: n0, bitis, bayt };
  let s = null, l = null, sub = 0, okunan = 0;
  if (f.web || f.feed) {
    try { s = await rdTara({ web: f.web, feed: f.feed }, { fetch: fx, B }); }
    catch { s = { ok: false, error: "okuma", items: [] }; }
    sub += n0 - Math.max(0, B.n);
    okunan += (bayt ?? RD_BAYT) - Math.max(0, B.bayt ?? 0);
    if (!liAdr && liOn && !f.li && s?.li_bul && B.n > 0) liAdr = liSirket(s.li_bul);
  }
  if (liAdr) {
    const ln = Math.max(1, Math.min(LI_YON + 1, RD_ALT - sub)), Bl = { n: ln, bitis: liBitis(bitis) };
    // Pencere LinkedIn'e hiç sorulmadan kapandıysa (blog bütçeyi bitirdi) "zaman" değil "istek": LinkedIn yanıtsız değil, tarama
    // sınırı doldu (istemci: "bir sonraki turda yeniden denenir"); istek sayılmaz.
    if (Bl.bitis <= Date.now()) l = { ok: false, error: "istek", items: [] };
    else {
      try { l = await rdLiTara(liAdr, { fetch: fx, B: Bl }); }
      catch { l = { ok: false, error: "okuma", items: [] }; }
    }
    sub += ln - Math.max(0, Bl.n);
    okunan += Bl.okunan || 0;
  }
  return { s, l, sub, bayt: okunan };
}

// ---- çıktı ----
// Faz 14 (0030): radar_firma satırı bir RAKİP; takip_id ile radar_takip'e (firma takibi: kullanıcının kendi firması ya da
// müşterisi) bağlı. Plan sınırı (rakip_radar) takip sayar; sira = rakibin takibinin kullanıcının takipleri içindeki id sırası.
// takip_id NULL = yetim rakip (0030 ile yeni kodun deploy'u arasındaki pencerede eski Faz 13 kodunun eklediği satır): hiçbir
// takibe sayılmaz/gösterilmez (id çakışması yok); sira = takip sayısı + 1 (plan sınırına göre en sonda); liste ve radarTick
// onarStm ile kendi adıyla tek rakipli yeni takibe bağlar, plan sayımı (sayi) onarılana dek onu da takip sayar.
const SIRA = "(SELECT COUNT(*) FROM radar_takip x WHERE x.user_id = f.user_id AND x.site = f.site AND x.id <= COALESCE(f.takip_id, 9223372036854775807)) + (f.takip_id IS NULL)";
const FD = `f.*, COALESCE(d.son_tarama, 0) AS son_tarama, COALESCE(d.sonraki, 0) AS sonraki, COALESCE(d.son_hata, '') AS son_hata, `
  + "COALESCE(d.hata_say, 0) AS hata_say, COALESCE(d.feed_url, '') AS feed_url, COALESCE(d.kaynak, '') AS kaynak, COALESCE(d.kilit, 0) AS kilit, "
  + "COALESCE(d.li_son, 0) AS li_son, COALESCE(d.li_hata, '') AS li_hata, COALESCE(d.li_bul, '') AS li_bul, "
  + `${SIRA} AS sira`;
// Rakip süzgeci: ?1 kullanıcı, ?2 site, ?3 takip id (NULL → tüm takipler)
const F_SAHIP = "f.user_id = ?1 AND f.site = ?2 AND (?3 IS NULL OR f.takip_id = ?3)";
const pencere = now => ({ d7: istDay(now - 7 * RD_GUN), t7: now - 7 * RD_GUN });
const yeniMi = (r, w) => (r.tarih ? r.tarih >= w.d7 : !r.ilk_tur && Number(r.ilk_gorulme) >= w.t7);
const icerikOut = (r, w) => ({ id: r.id, kanal: r.kanal === "linkedin" ? "linkedin" : "blog", baslik: r.baslik || "", link: r.link, tarih: r.tarih || "", ilk_gorulme: Number(r.ilk_gorulme) || 0, yeni: yeniMi(r, w) });
// rrux2: elle kayıtta "yeni" = yayın tarihi (tarih) son 7 gün (İstanbul günü), içerikteki tarih kuralıyla aynı; eklenme anı değil
const kayitOut = (r, w) => ({ id: r.id, firma_id: r.firma_id, kanal: r.kanal, link: r.link, metin: r.metin || "", tarih: r.tarih, begeni: !!r.begeni, created_at: Number(r.created_at) || 0, yeni: !!r.tarih && r.tarih >= w.d7 });
// RR2: li_oto = bu rakibin LinkedIn şirket sayfası otomatik okunur (bayrak açık + kayıtlı ya da sitede bulunan /company/ adresi)
function durumOut(r, now, liOn = false) {
  const st = Number(r.son_tarama) || 0, nz = st ? st + RD_ERKEN : 0;
  return {
    son_tarama: st, sonraki: Number(r.sonraki) || 0, son_hata: r.son_hata || "", feed_url: r.feed_url || "", kaynak: r.kaynak || "", tara_ne_zaman: nz > now ? nz : 0,
    li_oto: liOn && !!liHedef(r), li_son: Number(r.li_son) || 0, li_hata: r.li_hata || "", li_bul: r.li ? "" : liSirket(r.li_bul),
  };
}
// Rakip nesnesi (Faz 13 firma nesnesi + takip_id, web; site = web eski istemci için). otomatik: site/RSS (ya da RR2 LinkedIn) → cron tarar.
function firmaOut(r, icerik, kayitlar, yeni7, now, liOn = false) {
  const durum = durumOut(r, now, liOn);
  return {
    id: r.id, takip_id: r.takip_id ?? null, ad: r.ad, site: r.web, web: r.web, feed: r.feed || "", ig: r.ig || "", li: r.li || "",
    otomatik: !!(r.web || r.feed) || durum.li_oto, created_at: Number(r.created_at) || 0, durum, icerik, kayitlar, yeni7,
  };
}
const takipOut = (t, sira, max, rakipler) => ({
  id: t.id, firma: t.firma, created_at: Number(t.created_at) || 0, sira, kapsam_disi: sira > max, rakipler,
  yeni7: rakipler.reduce((a, r) => a + r.yeni7, 0),
});
// 23.12 yönetici (P.yonetici): takip sınırı yok. İçeride max sayı (rakip_radar SINIRSIZ, karşılaştırmalar aynen); yanıtta (limOut)
// max null + sinirsiz: true (istemci null'u 0 saymaz).
function limitsOf(c, used) {
  const P = planLimits(c.user), max = P?.rakip_radar ?? PLANS.basic.rakip_radar;
  if (P?.yonetici) return { max, used, plan: P.plan, plan_required: null, sinirsiz: true };
  return { max, used, plan: P?.plan || "basic", plan_required: max < 5 ? "pro" : null };
}
// limit {max, used} (Faz 14 biçimi) + limits (Faz 13 biçimi, plan/plan_required ile)
const limOut = L => L.sinirsiz ? { limit: { max: null, used: L.used, sinirsiz: true }, limits: { ...L, max: null } } : { limit: { max: L.max, used: L.used }, limits: L };
// Takip sayısı (+ henüz onarılmamış yetim rakipler: her biri bir takip olacak)
const sayi = async c => Number((await c.env.DB.prepare(
  "SELECT (SELECT COUNT(*) FROM radar_takip WHERE user_id = ?1 AND site = ?2) + (SELECT COUNT(*) FROM radar_firma WHERE takip_id IS NULL AND user_id = ?1 AND site = ?2) AS n",
).bind(c.user.id, c.site).first())?.n) || 0;
const planHata = L => fail("plan", 403, { neden: "plan", limit: L.max, used: L.used, plan_required: L.plan_required });
// Deneme bitmiş demo hesap: yazan uçlar kapalı (gatedPath yalnız e-posta doğrulamasına bakar); okuma/silme açık
function kapali(c) {
  const P = planLimits(c.user);
  if (P?.trial_ended) fail("trial_ended", 403, { plan: P.plan, trial_ends_at: P.trial_ends_at, trial_ended: true });
}
const sahip = (c, id) => c.env.DB.prepare(`SELECT ${FD} FROM radar_firma f LEFT JOIN radar_durum d ON d.firma_id = f.id WHERE f.id = ? AND f.user_id = ? AND f.site = ?`)
  .bind(id, c.user.id, c.site).first();
// 404 gövdesinde yok: "takip" | "rakip" | "kayit" → istemci yalnız bunu "zaten silinmiş" sayar (bilinmeyen uç 404'ü yok'suz)
async function sahipOl(c, id) { const f = Number.isSafeInteger(id) && id > 0 ? await sahip(c, id) : null; if (!f) fail("not_found", 404, { yok: "rakip" }); return f; }
async function takipSahipOl(c, id) {
  const t = Number.isSafeInteger(id) && id > 0
    ? await c.env.DB.prepare("SELECT * FROM radar_takip WHERE id = ? AND user_id = ? AND site = ?").bind(id, c.user.id, c.site).first() : null;
  if (!t) fail("not_found", 404, { yok: "takip" });
  return t;
}

// Tek rakip tam çıktısı (eski uçlar: add/edit/run)
async function firmaTek(c, f, now = Date.now()) {
  const DB = c.env.DB, w = pencere(now);
  const [{ results: bl }, { results: ky }, yk] = await Promise.all([
    DB.prepare("SELECT * FROM radar_blog WHERE firma_id = ? ORDER BY tarih DESC, ilk_gorulme DESC, id DESC LIMIT ?").bind(f.id, RD_TUT).all(),
    DB.prepare("SELECT * FROM radar_kayit WHERE firma_id = ? ORDER BY tarih DESC, id DESC LIMIT ?").bind(f.id, RD_TUT).all(),
    DB.prepare("SELECT COUNT(*) AS n FROM radar_kayit WHERE firma_id = ? AND tarih >= ?").bind(f.id, w.d7).first(),
  ]);
  const icerik = (bl || []).map(r => icerikOut(r, w));
  return firmaOut(f, icerik, (ky || []).map(r => kayitOut(r, w)), icerik.filter(i => i.yeni).length + (Number(yk?.n) || 0), now, liAcik(c.env, c.user.id));
}

// Son 7 günün yeni içerik + elle kayıt sayısı, rakip başına (?1 kullanıcı, ?2 site, ?3 takip|NULL, ?4 gün, ?5 ms).
// Elle kayıt: yayın tarihi (tarih) son 7 gün (rrux2; önceden eklenme anı created_at)
const yeniQ = (c, tk, w) => c.env.DB.prepare(
  "SELECT firma_id, SUM(n) AS n FROM (SELECT b.firma_id, COUNT(*) AS n FROM radar_blog b JOIN radar_firma f ON f.id = b.firma_id "
  + `WHERE ${F_SAHIP} AND (b.tarih >= ?4 OR (b.tarih = '' AND b.ilk_tur = 0 AND b.ilk_gorulme >= ?5)) GROUP BY b.firma_id `
  + "UNION ALL SELECT k.firma_id, COUNT(*) AS n FROM radar_kayit k JOIN radar_firma f ON f.id = k.firma_id "
  + `WHERE ${F_SAHIP} AND k.tarih >= ?4 GROUP BY k.firma_id) GROUP BY firma_id`,
).bind(c.user.id, c.site, tk, w.d7, w.t7).all();
const takipQ = c => c.env.DB.prepare("SELECT id, firma, created_at FROM radar_takip WHERE user_id = ? AND site = ? ORDER BY id").bind(c.user.id, c.site).all();
// Rakip satırlarını takiplere dağıtır; takibi olmayan (yetim, takip_id NULL) rakip atlanır (çağıran onarıp yeniden yükler).
function dagit(tr, fr, tk, fn) {
  const tm = new Map();
  (tr || []).forEach((t, i) => tm.set(t.id, { t, sira: i + 1, rakipler: [] }));
  for (const r of fr || []) tm.get(r.takip_id)?.rakipler.push(fn(r));
  return [...tm.values()].filter(g => tk == null || g.t.id === tk).sort((a, b) => a.t.id - b.t.id);
}

// Takipler (tk verilirse yalnız o takip) + rakipleri + son içerik/elle kayıtları → {L, takipler, yetim: takipsiz rakip var}
async function yukle(c, tk = null, now = Date.now()) {
  const DB = c.env.DB, w = pencere(now), uid = c.user.id, site = c.site;
  const [{ results: tr }, { results: fr }, { results: bl }, { results: ky }, { results: yr }] = await Promise.all([
    takipQ(c),
    DB.prepare(`SELECT ${FD} FROM radar_firma f LEFT JOIN radar_durum d ON d.firma_id = f.id WHERE ${F_SAHIP} ORDER BY f.id`).bind(uid, site, tk).all(),
    DB.prepare(
      // İçerik rakip başına RD_TUT (blog + LinkedIn birlikte). rrux2: kanal başına RD_TUT denendi, en kötü veride (5 × 6 rakip ×
      // (50 blog + 50 LinkedIn + 50 kayıt × 2000 karakter)) paketli worker GET CPU'su ≈ 9,9 → ≈ 11,9 ms (> 10 ms) → geri alındı;
      // yanıtı kesme/sayfalama ayrı sunucu fazı (YOL §5 HI-6). radar-rrux2.test.mjs CPU testi bu sınırı bekler.
      "SELECT * FROM (SELECT b.*, ROW_NUMBER() OVER (PARTITION BY b.firma_id ORDER BY b.tarih DESC, b.ilk_gorulme DESC, b.id DESC) AS rn "
      + `FROM radar_blog b JOIN radar_firma f ON f.id = b.firma_id WHERE ${F_SAHIP}) WHERE rn <= ?4 ORDER BY firma_id, rn`,
    ).bind(uid, site, tk, RD_TUT).all(),
    DB.prepare(
      "SELECT * FROM (SELECT k.*, ROW_NUMBER() OVER (PARTITION BY k.firma_id ORDER BY k.tarih DESC, k.id DESC) AS rn "
      + `FROM radar_kayit k JOIN radar_firma f ON f.id = k.firma_id WHERE ${F_SAHIP}) WHERE rn <= ?4 ORDER BY firma_id, rn`,
    ).bind(uid, site, tk, RD_TUT).all(),
    yeniQ(c, tk, w),
  ]);
  const grup = (rows, fn) => { const m = new Map(); for (const r of rows || []) { if (!m.has(r.firma_id)) m.set(r.firma_id, []); m.get(r.firma_id).push(fn(r)); } return m; };
  const bm = grup(bl, r => icerikOut(r, w)), km = grup(ky, r => kayitOut(r, w)), ym = new Map((yr || []).map(r => [r.firma_id, Number(r.n) || 0]));
  const L = limitsOf(c, (tr || []).length), yetim = (fr || []).some(r => r.takip_id == null);
  const liOn = liAcik(c.env, uid);
  const takipler = dagit(tr, fr, tk, r => firmaOut(r, bm.get(r.id) || [], km.get(r.id) || [], ym.get(r.id) || 0, now, liOn))
    .map(g => takipOut(g.t, g.sira, L.max, g.rakipler));
  return { L, takipler, yetim };
}

// ---- alan doğrulama ----
const str = v => (typeof v === "string" ? v : "");
const alanHata = alan => fail("alan", 400, { alan });
const urlHata = alan => fail("url", 400, { alan });
const FEED_YOL = /(\.xml|\.rss|\/feed|\/rss|\/atom)\/?$/i;
export const RD_RAKIP = 6; // takip başına en çok rakip
function igNorm(s) {
  s = str(s).trim();
  if (!s) return "";
  if (s.length > 200) alanHata("ig");
  const ad = /^@?([A-Za-z0-9._]{1,30})$/.exec(s);
  if (ad) return `https://www.instagram.com/${ad[1]}/`;
  const u = rdNorm(s);
  if (!u) urlHata("ig");
  const x = new URL(u), m = /^\/([A-Za-z0-9._]{1,30})\/?$/.exec(x.pathname);
  if (!/^(www\.)?instagram\.com$/i.test(x.hostname) || !m || /^(p|reel|reels|tv|explore|accounts|stories)$/i.test(m[1])) alanHata("ig");
  return `https://www.instagram.com/${m[1]}/`;
}
function liNorm(s) {
  s = str(s).trim();
  if (!s) return "";
  if (s.length > 300) alanHata("li");
  const u = rdNorm(s);
  if (!u) urlHata("li");
  const x = new URL(u), m = /^\/(company|showcase|in)\/([^/?#\s]{1,150})\/?$/.exec(x.pathname);
  if (!/^([a-z]{2,3}\.)?linkedin\.com$/i.test(x.hostname) || !m) alanHata("li");
  return `https://www.linkedin.com/${m[1]}/${m[2]}/`;
}
const adTemiz = v => str(v).replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
const adresAl = (s, alan) => {
  if (s.length > 500) alanHata(alan);
  const u = rdNorm(s);
  if (!u || !rdUrlOk(u)) urlHata(alan);
  return u;
};
// Rakip alanları: ad (≤80), web (eski istemci: site; RSS/Atom/harita yolu verilirse feed olur, web = kök), feed (isteğe bağlı),
// ig, li; web/feed/ig/li'den en az biri (yoksa alan "kaynak"). i verilirse hata gövdesine rakip: i (rakipler dizisindeki sıra).
// idli: rakipler[i].id (düzenleme) okunur; pozitif tam sayı ya da rakam dizisi olmalı.
function rakipAlan(b, i = null, idli = false) {
  try {
    if (!b || typeof b !== "object" || Array.isArray(b)) alanHata("rakip");
    let id = null;
    if (idli && b.id != null && b.id !== "") {
      id = typeof b.id === "string" && /^\d{1,15}$/.test(b.id) ? Number(b.id) : b.id;
      if (!Number.isSafeInteger(id) || id <= 0) alanHata("id");
    }
    const ad = adTemiz(b.ad);
    if (!ad || ad.length > 80) alanHata("ad");
    const anah = str(b.web).trim() || b.site == null ? "web" : "site", s = str(b[anah]).trim();
    let web = "", feed = "";
    if (s) {
      const u = adresAl(s, anah), x = new URL(u);
      if (FEED_YOL.test(x.pathname)) { feed = u; web = x.origin + "/"; } else web = u;
    }
    const fs = str(b.feed).trim();
    if (fs) { feed = adresAl(fs, "feed"); if (!web) web = new URL(feed).origin + "/"; }
    const ig = igNorm(b.ig), li = liNorm(b.li);
    if (!web && !feed && !ig && !li) alanHata("kaynak");
    return { id, ad, web, feed, ig, li };
  } catch (e) {
    if (e instanceof RadarError && i != null) e.extra = { ...(e.extra || {}), rakip: i };
    throw e;
  }
}
// Takip gövdesi: firma (≤80) + rakipler (1–RD_RAKIP); düzenlemede aynı rakip id'si iki kez verilemez
function takipAlan(b, idli = false) {
  const firma = adTemiz(b.firma);
  if (!firma || firma.length > 80) alanHata("firma");
  if (!Array.isArray(b.rakipler) || b.rakipler.length < 1 || b.rakipler.length > RD_RAKIP) fail("alan", 400, { alan: "rakipler", max: RD_RAKIP });
  const rakipler = b.rakipler.map((r, i) => rakipAlan(r, i, idli)), gor = new Set();
  rakipler.forEach((r, i) => { if (r.id != null) { if (gor.has(r.id)) fail("alan", 400, { alan: "id", rakip: i }); gor.add(r.id); } });
  return { firma, rakipler };
}
const IG_GONDERI = /^\/(?:[A-Za-z0-9._]{1,30}\/)?(?:p|reel|tv)\/[A-Za-z0-9_-]{3,80}\/?$/;
const LI_GONDERI = /^\/(?:posts|feed\/update|pulse)\/[^?#\s]{1,400}$/;
function kayitAlan(b, now) {
  const kanal = str(b.kanal);
  if (kanal !== "instagram" && kanal !== "linkedin") alanHata("kanal");
  const s = str(b.link).trim();
  if (!s || s.length > 500) alanHata("link");
  const u = rdNorm(s);
  if (!u || !rdUrlOk(u)) urlHata("link");
  const x = new URL(u);
  if (x.protocol !== "https:") alanHata("link");
  const yer = kanal === "instagram" ? /^(www\.)?instagram\.com$/i.test(x.hostname) && IG_GONDERI.test(x.pathname)
    : /^([a-z]{2,3}\.)?linkedin\.com$/i.test(x.hostname) && LI_GONDERI.test(x.pathname);
  if (!yer) alanHata("link");
  if (b.metin != null && typeof b.metin !== "string") alanHata("metin");
  const metin = str(b.metin).trim();
  if (metin.length > 2000) alanHata("metin");
  let tarih = istDay(now);
  if (b.tarih != null && b.tarih !== "") {
    const t = str(b.tarih);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t) || Number.isNaN(Date.parse(t + "T00:00:00Z")) || new Date(t + "T00:00:00Z").toISOString().slice(0, 10) !== t
      || t > istDay(now + RD_GUN) || t < "2000-01-01") alanHata("tarih");
    tarih = t;
  }
  return { kanal, link: x.origin + x.pathname, metin, tarih };
}
const govde = c => (c.body && typeof c.body === "object" && !Array.isArray(c.body) ? c.body : {});

// ---- yazma adımları (batch parçaları) ----
// Takibe rakip ekleme: takip sahibininse ve takipte RD_RAKIP'ten az rakip varsa (yarışta da aşılmaz) + radar_durum (sonraki = 0:
// ilk saatlik cron'da taranır; site/RSS'siz rakip cron'da seçilmez). Takip id'yle ({id}) ya da aynı batch'te geçici adla
// açılmış yeni takip ({gecici}) seçilir. Her rakip 2 adım: [0] INSERT (meta.changes 0 = sınır doldu, eklenmedi), [1] durum.
function rakipEkleStm(c, { id = null, gecici = null }, rakipler, now) {
  const DB = c.env.DB, out = [], k = id != null ? "t.id" : "t.firma", v = id != null ? id : gecici;
  for (const a of rakipler) {
    out.push(DB.prepare(
      "INSERT INTO radar_firma (user_id, site, takip_id, ad, web, feed, ig, li, created_at) SELECT t.user_id, t.site, t.id, ?1, ?2, ?3, ?4, ?5, ?6 "
      + `FROM radar_takip t WHERE ${k} = ?7 AND t.user_id = ?8 AND t.site = ?9 AND (SELECT COUNT(*) FROM radar_firma x WHERE x.takip_id = t.id) < ?10`,
    ).bind(a.ad, a.web, a.feed, a.ig, a.li, now, v, c.user.id, c.site, RD_RAKIP));
    out.push(DB.prepare(
      "INSERT OR IGNORE INTO radar_durum (firma_id) SELECT f.id FROM radar_firma f JOIN radar_takip t ON t.id = f.takip_id "
      + `WHERE f.id = last_insert_rowid() AND ${k} = ?1 AND t.user_id = ?2 AND t.site = ?3`,
    ).bind(v, c.user.id, c.site));
  }
  return out;
}
// Yetim rakip onarımı (takip_id NULL: 0030 ile yeni kodun deploy'u arasında eski kodun eklediği satır): her biri kendi adıyla
// tek rakipli YENİ takip olur. Açık id verilmez (0030'un id = firma.id takipleriyle çakışmaz); satır, kontrol karakterli geçici
// adla (adTemiz'den geçen gerçek adla eşleşemez) bulunur, sonra adı rakibin adı olur. uid verilmezse tüm kullanıcılar (cron).
function onarStm(DB, uid = null, site = null) {
  const g = "\u0001onar:" + crypto.randomUUID() + ":", tek = uid != null;
  const kf = tek ? " AND user_id = ?2 AND site = ?3" : "", a = tek ? [g, uid, site] : [g];
  return [
    DB.prepare(`INSERT INTO radar_takip (user_id, site, firma, created_at) SELECT user_id, site, ?1 || id, created_at FROM radar_firma WHERE takip_id IS NULL${kf} ORDER BY id`).bind(...a),
    DB.prepare(`UPDATE radar_firma SET takip_id = (SELECT t.id FROM radar_takip t WHERE t.firma = ?1 || radar_firma.id) WHERE takip_id IS NULL${kf}`).bind(...a),
    DB.prepare(`UPDATE radar_takip SET firma = COALESCE((SELECT f.ad FROM radar_firma f WHERE f.takip_id = radar_takip.id ORDER BY f.id LIMIT 1), '-') WHERE substr(firma, 1, length(?1)) = ?1${kf}`).bind(...a),
  ];
}
// Kaynak (web/feed) değişti: durum sıfırlanır (son_tarama kalır → 20 saat kuralı işler), eski blog satırları ve sitede bulunan
// LinkedIn adresi silinir. RR2: LinkedIn adresi değişti (ya da sitede bulunan adres geçersizleşti): LinkedIn satırları ve durumu.
const kaynakSifirla = (DB, id) => [
  DB.prepare("INSERT OR IGNORE INTO radar_durum (firma_id) VALUES (?)").bind(id),
  DB.prepare("UPDATE radar_durum SET sonraki = 0, son_hata = '', hata_say = 0, feed_url = '', kaynak = '', li_bul = '' WHERE firma_id = ?").bind(id),
  DB.prepare("DELETE FROM radar_blog WHERE firma_id = ? AND kanal = 'blog'").bind(id),
];
const liSifirla = (DB, id) => [
  DB.prepare("INSERT OR IGNORE INTO radar_durum (firma_id) VALUES (?)").bind(id),
  DB.prepare("UPDATE radar_durum SET sonraki = 0, li_son = 0, li_hata = '' WHERE firma_id = ?").bind(id),
  DB.prepare("DELETE FROM radar_blog WHERE firma_id = ? AND kanal = 'linkedin'").bind(id),
];
// Düzenlemede değişen kaynağa göre sıfırlama adımları (o: eski satır, r: yeni alanlar)
function degisim(DB, id, o, r) {
  const site = r.web !== o.web || r.feed !== (o.feed || ""), li = r.li !== (o.li || "");
  return [...(site ? kaynakSifirla(DB, id) : []), ...(li || (site && !r.li) ? liSifirla(DB, id) : [])];
}
// Rakipleri (id listesi, JSON) elle kayıt, içerik ve durumuyla siler; yalnız bu takibin ve kullanıcının satırları
function rakipSilStm(c, tid, ids) {
  const DB = c.env.DB, j = JSON.stringify(ids), sec = "(SELECT f.id FROM radar_firma f JOIN json_each(?1) j ON j.value = f.id WHERE f.takip_id = ?2 AND f.user_id = ?3 AND f.site = ?4)";
  return [
    DB.prepare(`DELETE FROM radar_kayit WHERE firma_id IN ${sec}`).bind(j, tid, c.user.id, c.site),
    DB.prepare(`DELETE FROM radar_blog WHERE firma_id IN ${sec}`).bind(j, tid, c.user.id, c.site),
    DB.prepare(`DELETE FROM radar_durum WHERE firma_id IN ${sec}`).bind(j, tid, c.user.id, c.site),
    DB.prepare("DELETE FROM radar_firma WHERE id IN (SELECT value FROM json_each(?1)) AND takip_id = ?2 AND user_id = ?3 AND site = ?4").bind(j, tid, c.user.id, c.site),
  ];
}
// Takibi tüm rakipleri, içerikleri, elle kayıtları ve durumlarıyla siler
function takipSilStm(c, tid) {
  const DB = c.env.DB, sec = "(SELECT id FROM radar_firma WHERE takip_id = ?1 AND user_id = ?2 AND site = ?3)";
  return [
    DB.prepare(`DELETE FROM radar_kayit WHERE firma_id IN ${sec}`).bind(tid, c.user.id, c.site),
    DB.prepare(`DELETE FROM radar_blog WHERE firma_id IN ${sec}`).bind(tid, c.user.id, c.site),
    DB.prepare(`DELETE FROM radar_durum WHERE firma_id IN ${sec}`).bind(tid, c.user.id, c.site),
    DB.prepare("DELETE FROM radar_firma WHERE takip_id = ?1 AND user_id = ?2 AND site = ?3").bind(tid, c.user.id, c.site),
    DB.prepare("DELETE FROM radar_takip WHERE id = ?1 AND user_id = ?2 AND site = ?3").bind(tid, c.user.id, c.site),
  ];
}
// Yeni takip + rakipleri TEK batch'te (D1 batch = tek işlem: ya hepsi ya hiçbiri; rakipsiz takip kalmaz). Önce kullanıcının
// yetimleri onarılır (sayım tam olsun); takip, kontrol karakterli geçici adla açılır (rakipler onu bu adla bulur), son adımda
// gerçek adı yazılıp id döner. Yarış güvenli plan sınırı: sayım koşulu INSERT'in içinde; id dönmezse plan dolu (403).
async function takipYarat(c, firma, rakipler, now) {
  const DB = c.env.DB, uid = c.user.id, site = c.site;
  const L = limitsOf(c, await sayi(c));
  if (L.used >= L.max) planHata(L);
  const gecici = "\u0001yeni:" + crypto.randomUUID();
  const res = await DB.batch([
    ...onarStm(DB, uid, site),
    DB.prepare(
      "INSERT INTO radar_takip (user_id, site, firma, created_at) SELECT ?1, ?2, ?3, ?4 "
      + "WHERE (SELECT COUNT(*) FROM radar_takip WHERE user_id = ?1 AND site = ?2) < ?5",
    ).bind(uid, site, gecici, now, L.max),
    ...rakipEkleStm(c, { gecici }, rakipler, now),
    DB.prepare("UPDATE radar_takip SET firma = ?1 WHERE firma = ?2 AND user_id = ?3 AND site = ?4 RETURNING id").bind(firma, gecici, uid, site),
  ]);
  const tid = res[res.length - 1]?.results?.[0]?.id;
  if (!tid) planHata(limitsOf(c, await sayi(c)));
  return tid;
}

// ---- uçlar ----
// GET radar → {limit, limits, takipler:[{id, firma, created_at, sira, kapsam_disi, yeni7, rakipler:[rakip]}], yeni7}
// GET radar?ozet=1 (genel bakış kartı) → {limit, limits, ozet:{firma: takip sayısı, rakip, yeni7, firmalar:[{id: takip id, ad: firma,
// rakip, yeni7, son_tarama (en yeni), son_hata (ilk hatalı rakibinki), li_hata (rrux2: LinkedIn'i otomatik okunan ilk hatalı rakibin
// kodu, yoksa "")}]}}
// Takipsiz (yetim) rakip görülürse kullanıcının yetimleri onarılır, liste yeniden yüklenir (en çok bir kez).
const onar = c => c.env.DB.batch(onarStm(c.env.DB, c.user.id, c.site));
async function liste(c) {
  const now = Date.now();
  if (c.query?.ozet === "1") {
    const w = pencere(now);
    const oku = () => Promise.all([
      takipQ(c),
      c.env.DB.prepare(
        "SELECT f.id, f.ad, f.created_at, f.takip_id, f.li, COALESCE(d.son_tarama, 0) AS son_tarama, COALESCE(d.son_hata, '') AS son_hata, "
        + "COALESCE(d.li_hata, '') AS li_hata, COALESCE(d.li_bul, '') AS li_bul "
        + `FROM radar_firma f LEFT JOIN radar_durum d ON d.firma_id = f.id WHERE ${F_SAHIP} ORDER BY f.id`,
      ).bind(c.user.id, c.site, null).all(),
      yeniQ(c, null, w),
    ]);
    let [{ results: tr }, { results: fr }, { results: yr }] = await oku();
    if ((fr || []).some(r => r.takip_id == null)) { await onar(c); [{ results: tr }, { results: fr }, { results: yr }] = await oku(); }
    const ym = new Map((yr || []).map(r => [r.firma_id, Number(r.n) || 0])), liOn = liAcik(c.env, c.user.id);
    const firmalar = dagit(tr, fr, null, r => r).map(g => ({
      id: g.t.id, ad: g.t.firma, rakip: g.rakipler.length, yeni7: g.rakipler.reduce((a, r) => a + (ym.get(r.id) || 0), 0),
      son_tarama: g.rakipler.reduce((a, r) => Math.max(a, Number(r.son_tarama) || 0), 0), son_hata: g.rakipler.find(r => r.son_hata)?.son_hata || "",
      li_hata: (liOn && g.rakipler.find(r => r.li_hata && liHedef(r))?.li_hata) || "",
    }));
    return ok(c, {
      ...limOut(limitsOf(c, (tr || []).length)),
      ozet: { firma: firmalar.length, rakip: firmalar.reduce((a, f) => a + f.rakip, 0), yeni7: firmalar.reduce((a, f) => a + f.yeni7, 0), firmalar },
    });
  }
  let y = await yukle(c, null, now);
  if (y.yetim) { await onar(c); y = await yukle(c, null, now); }
  const { L, takipler } = y;
  // RR2 oto: hangi sosyal kanal sunucuda otomatik okunur (istemci metni buna göre; Instagram hiç okunmaz)
  return ok(c, { ...limOut(L), takipler, yeni7: takipler.reduce((a, t) => a + t.yeni7, 0), oto: { li: liAcik(c.env, c.user.id), ig: false } });
}

// POST radartakip/add {firma, rakipler:[{ad, web, feed, ig, li}]} → 201 {takip, limit, limits}
async function takipEkle(c) {
  kapali(c);
  const a = takipAlan(govde(c)), now = Date.now();
  const tid = await takipYarat(c, a.firma, a.rakipler, now);
  const { L, takipler } = await yukle(c, tid, now);
  return ok(c, { takip: takipler[0], ...limOut(L) }, 201);
}

// POST radartakip/:id/edit {firma, rakipler:[{id?, ad, web, feed, ig, li}]}: id'li güncellenir (web/feed değişirse durum ve
// içerik sıfırlanır), id'siz eklenir, listede olmayan rakip elle kayıt/içerik/durumuyla silinir; tek batch. Başka takibin
// (ya da başka kullanıcının) rakip id'si → 404. Yarışta 6 sınırına takılıp eklenemeyen yeni rakip sayısı → eksik.
async function takipDuzenle(c, id) {
  const t = await takipSahipOl(c, id);
  kapali(c);
  const a = takipAlan(govde(c), true), DB = c.env.DB, uid = c.user.id, site = c.site, now = Date.now();
  const { results: mev } = await DB.prepare("SELECT id, web, feed, li FROM radar_firma WHERE takip_id = ? AND user_id = ? AND site = ?").bind(t.id, uid, site).all();
  const mm = new Map((mev || []).map(r => [r.id, r]));
  if (a.rakipler.some(r => r.id != null && !mm.has(r.id))) fail("not_found", 404, { yok: "rakip" });
  const kalan = new Set(a.rakipler.map(r => r.id).filter(x => x != null)), sil = [...mm.keys()].filter(x => !kalan.has(x));
  const stm = [DB.prepare("UPDATE radar_takip SET firma = ? WHERE id = ? AND user_id = ? AND site = ?").bind(a.firma, t.id, uid, site)];
  if (sil.length) stm.push(...rakipSilStm(c, t.id, sil));
  for (const r of a.rakipler) {
    if (r.id == null) continue;
    const o = mm.get(r.id);
    stm.push(DB.prepare("UPDATE radar_firma SET ad = ?, web = ?, feed = ?, ig = ?, li = ? WHERE id = ? AND takip_id = ? AND user_id = ? AND site = ?")
      .bind(r.ad, r.web, r.feed, r.ig, r.li, r.id, t.id, uid, site));
    stm.push(...degisim(DB, r.id, o, r));
  }
  const yeni = a.rakipler.filter(r => r.id == null), e0 = stm.length;
  stm.push(...rakipEkleStm(c, { id: t.id }, yeni, now));
  const res = await DB.batch(stm);
  // Yarış (okuma ile batch arasında başka sekme rakip ekledi): takip 6'yı aşmaz, sığmayan yeni rakip eklenmez → eksik: n
  const eksik = yeni.length - yeni.reduce((s, _, i) => s + (Number(res[e0 + 2 * i]?.meta?.changes) > 0 ? 1 : 0), 0);
  const { L, takipler } = await yukle(c, t.id, now);
  if (!takipler[0]) fail("not_found", 404, { yok: "takip" }); // takip bu arada silindi
  return ok(c, { takip: takipler[0], ...limOut(L), ...(eksik > 0 ? { eksik } : {}) });
}

// POST radartakip/:id/delete → takip + tüm rakipleri + içerik/elle kayıt/durum (tek batch); deneme bitse de serbest
async function takipSil(c, id) {
  const t = await takipSahipOl(c, id);
  await c.env.DB.batch(takipSilStm(c, t.id));
  return ok(c, { id: t.id, ...limOut(limitsOf(c, await sayi(c))) });
}

// Eski uç (Faz 13 istemcisi): POST radar/add {ad, web|site, feed, ig, li} → tek rakipli takip (firma = ad)
async function ekle(c) {
  kapali(c);
  const a = rakipAlan(govde(c)), now = Date.now();
  const tid = await takipYarat(c, a.ad, [a], now);
  const f = await c.env.DB.prepare(`SELECT ${FD} FROM radar_firma f LEFT JOIN radar_durum d ON d.firma_id = f.id WHERE f.takip_id = ? AND f.user_id = ? AND f.site = ? ORDER BY f.id LIMIT 1`)
    .bind(tid, c.user.id, c.site).first();
  return ok(c, { firma: await firmaTek(c, f, now), ...limOut(limitsOf(c, await sayi(c))) }, 201);
}

// Tek rakibi düzenler (takip adı değişmez)
async function duzenle(c, id) {
  const f = await sahipOl(c, id);
  kapali(c);
  const DB = c.env.DB, a = rakipAlan(govde(c));
  const stm = [DB.prepare("UPDATE radar_firma SET ad = ?, web = ?, feed = ?, ig = ?, li = ? WHERE id = ? AND user_id = ? AND site = ?")
    .bind(a.ad, a.web, a.feed, a.ig, a.li, f.id, c.user.id, c.site)];
  stm.push(...degisim(DB, f.id, f, a));
  await DB.batch(stm);
  return ok(c, { firma: await firmaTek(c, await sahip(c, f.id)) });
}

// Tek rakibi siler; takibin son rakibiyse takip de silinir (aynı batch)
async function sil(c, id) {
  const f = await sahipOl(c, id), DB = c.env.DB;
  const stm = [
    DB.prepare("DELETE FROM radar_kayit WHERE firma_id = ?").bind(f.id),
    DB.prepare("DELETE FROM radar_blog WHERE firma_id = ?").bind(f.id),
    DB.prepare("DELETE FROM radar_durum WHERE firma_id = ?").bind(f.id),
    DB.prepare("DELETE FROM radar_firma WHERE id = ? AND user_id = ? AND site = ?").bind(f.id, c.user.id, c.site),
  ];
  if (f.takip_id != null) {
    stm.push(DB.prepare("DELETE FROM radar_takip WHERE id = ?1 AND user_id = ?2 AND site = ?3 AND NOT EXISTS (SELECT 1 FROM radar_firma WHERE takip_id = ?1)")
      .bind(f.takip_id, c.user.id, c.site));
  }
  await DB.batch(stm);
  return ok(c, { id: f.id, takip_id: f.takip_id ?? null, ...limOut(limitsOf(c, await sayi(c))) });
}

// POST radar/:id/run: tek rakibi tarar (firma düzeyinde "Şimdi tara" istemcide rakip rakip bu uçla; CPU 10 ms/istek).
// Takibi plan sınırı üstündeyse 403 plan; site/RSS'i olmayan rakip 409 kaynak_yok. → {firma, bulunan: bu taramada yeni eklenen
// içerik sayısı (rrux2; ilk taramada bulunanların hepsi)}
async function tara(c, id) {
  const f = await sahipOl(c, id);
  kapali(c);
  const DB = c.env.DB, L = limitsOf(c, await sayi(c));
  if (f.sira > L.max) planHata(L); // plan düşürülmüş: sınır üstündeki takiplerin rakipleri taranmaz (silinebilir)
  const liOn = liAcik(c.env, c.user.id);
  if (!f.web && !f.feed && !(liOn && liHedef(f))) fail("kaynak_yok", 409, { neden: "kaynak_yok" });
  const now = Date.now(), st = Number(f.son_tarama) || 0;
  if (st && st + RD_ERKEN > now) fail("erken", 409, { neden: "erken", ne_zaman: st + RD_ERKEN });
  const [, kil] = await DB.batch([
    DB.prepare("INSERT OR IGNORE INTO radar_durum (firma_id) VALUES (?)").bind(f.id),
    DB.prepare("UPDATE radar_durum SET kilit = ?1 WHERE firma_id = ?2 AND kilit < ?3 AND son_tarama <= ?4").bind(now + RD_KILIT, f.id, now, now - RD_ERKEN),
  ]);
  if (!kil?.meta?.changes) {
    const d = await DB.prepare("SELECT son_tarama FROM radar_durum WHERE firma_id = ?").bind(f.id).first();
    const s2 = Number(d?.son_tarama) || 0;
    if (s2 && s2 + RD_ERKEN > now) fail("erken", 409, { neden: "erken", ne_zaman: s2 + RD_ERKEN });
    fail("calisiyor", 409, { neden: "calisiyor" });
  }
  const x = await rdRakip(f, { fx: globalThis.fetch, liOn, bitis: now + RD_SURE });
  const bulunan = await rdYaz(DB, f, x.s, Date.now(), !f.kaynak, x.l);
  return ok(c, { firma: await firmaTek(c, await sahip(c, f.id)), bulunan });
}

const sahipKayit = async (c, id) => {
  const k = Number.isSafeInteger(id) && id > 0 ? await c.env.DB.prepare(
    "SELECT k.* FROM radar_kayit k JOIN radar_firma f ON f.id = k.firma_id WHERE k.id = ? AND f.user_id = ? AND f.site = ?",
  ).bind(id, c.user.id, c.site).first() : null;
  if (!k) fail("not_found", 404, { yok: "kayit" });
  return k;
};

// rrux2 çift kayıt: aynı gönderinin anahtarı (alt alan adı, Instagram kullanıcı adı öneki, sondaki "/" ve reel/tv farkı yok sayılır).
// LinkedIn: yolda gönderi kimliği (activity / ugcPost / share + 15–25 hane; "-", ":" ya da %3A ile) varsa yalnız o: otomatik okunan
// /posts/<slug>-activity-N-xxxx ile akıştan yapıştırılan /feed/update/urn:li:activity:N aynı gönderi. Yoksa /posts/<x>,
// /feed/update/<x>, /pulse/<x> yolu (yüzde kodlaması büyük harfe çevrilir: %c3 = %C3). Instagram: kısa kod. Çözülemezse "".
const LI_KIMLIK = /(activity|ugcpost|share)(?:[-:]|%3a)(\d{15,25})(?!\d)/i;
export function kayitAnahtar(kanal, link) {
  let x;
  try { x = new URL(String(link || "")); } catch { return ""; }
  const yol = x.pathname.replace(/\/+$/, "");
  if (kanal === "instagram") { const m = /\/(?:p|reel|reels|tv)\/([A-Za-z0-9_-]{3,80})$/.exec(yol); return m ? "ig:" + m[1] : ""; }
  const m = LI_KIMLIK.exec(yol);
  if (m) return `li:${m[1].toLowerCase()}:${m[2]}`;
  return yol ? "li:" + yol.replace(/%[0-9a-f]{2}/gi, h => h.toUpperCase()) : "";
}
// Aynı rakipte aynı gönderi var mı: elle kayıtlar + (LinkedIn'de) otomatik okunan LinkedIn satırları. Budama: rakip başına en çok
// RD_TUT elle kayıt + RD_TUT LinkedIn satırı → en çok 2 × RD_TUT kısa adres okunur. UNIQUE dizin yok (eski çift satırlar göçü bozar);
// aynı anda iki istek (çift tık) ikisi de geçebilir: istemci düğmesi istek sürerken meşgul.
async function kayitVar(DB, fid, a) {
  const k = kayitAnahtar(a.kanal, a.link);
  if (!k) return "";
  const sor = [DB.prepare("SELECT link FROM radar_kayit WHERE firma_id = ? AND kanal = ?").bind(fid, a.kanal).all()];
  if (a.kanal === "linkedin") sor.push(DB.prepare("SELECT link FROM radar_blog WHERE firma_id = ? AND kanal = 'linkedin'").bind(fid).all());
  const [ky, bl] = await Promise.all(sor);
  if ((ky?.results || []).some(r => kayitAnahtar(a.kanal, r.link) === k)) return "kayit";
  if ((bl?.results || []).some(r => kayitAnahtar("linkedin", r.link) === k)) return "otomatik";
  return "";
}

// POST radarkayit/add {firma_id, kanal, link, metin?, tarih?} → 201 {kayit}; aynı gönderi zaten varsa 409 zaten (yer: kayit | otomatik)
async function kayitEkle(c) {
  const b = govde(c), fid = typeof b.firma_id === "string" && /^\d{1,15}$/.test(b.firma_id) ? Number(b.firma_id) : b.firma_id;
  if (!Number.isSafeInteger(fid) || fid <= 0) alanHata("firma_id");
  const f = await sahipOl(c, fid);
  kapali(c);
  const now = Date.now(), a = kayitAlan(b, now), DB = c.env.DB;
  const yer = await kayitVar(DB, f.id, a);
  if (yer) fail("zaten", 409, { neden: "zaten", yer });
  const [ins] = await DB.batch([
    DB.prepare("INSERT INTO radar_kayit (firma_id, user_id, kanal, link, metin, tarih, begeni, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?) RETURNING *")
      .bind(f.id, c.user.id, a.kanal, a.link, a.metin, a.tarih, now),
    // Rakip başına 50: fazlası en eski beğenilmemiş kayıtlardan silinir (yeni eklenen hiç silinmez)
    DB.prepare(
      "DELETE FROM radar_kayit WHERE id IN (SELECT id FROM radar_kayit WHERE firma_id = ?1 AND begeni = 0 AND id < (SELECT MAX(id) FROM radar_kayit WHERE firma_id = ?1) "
      + "ORDER BY created_at, id LIMIT max(0, (SELECT COUNT(*) FROM radar_kayit WHERE firma_id = ?1) - ?2))",
    ).bind(f.id, RD_TUT),
  ]);
  return ok(c, { kayit: kayitOut(ins.results[0], pencere(now)) }, 201);
}

async function kayitSil(c, id) {
  const k = await sahipKayit(c, id);
  await c.env.DB.prepare("DELETE FROM radar_kayit WHERE id = ? AND user_id = ?").bind(k.id, k.user_id).run();
  return ok(c, { id: k.id });
}

async function kayitBegen(c, id) {
  const k = await sahipKayit(c, id);
  kapali(c);
  const v = govde(c).begeni, begeni = v === true || v === 1 || v === "1" || v === "true";
  await c.env.DB.prepare("UPDATE radar_kayit SET begeni = ? WHERE id = ?").bind(begeni ? 1 : 0, k.id).run();
  return ok(c, { id: k.id, begeni });
}

// Anahtar platform() APP_RE kalıbında (bölüm/:id/eylem): takip uçları ayrı bölüm "radartakip" (radar/takip/:id/… kalıba girmez)
export const RADAR_ROUTES = {
  "GET radar": gate(liste),
  "POST radartakip/add": gate(takipEkle),
  "POST radartakip/:id/edit": gate(takipDuzenle),
  "POST radartakip/:id/delete": gate(takipSil),
  "POST radar/add": gate(ekle),
  "POST radar/:id/edit": gate(duzenle),
  "POST radar/:id/delete": gate(sil),
  "POST radar/:id/run": gate(tara),
  "POST radarkayit/add": gate(kayitEkle),
  "POST radarkayit/:id/delete": gate(kayitSil),
  "POST radarkayit/:id/like": gate(kayitBegen),
};

// ---- saatlik cron ----
// syncDue'dan kalan bütçeyle (sub = alt istek, d1 = D1 sorgusu) zamanı gelen firmaları tarar: saatte ≤3 firma.
// Uygun olmayan (deneme bitmiş, kapatılmış hesap, plan sınırı üstündeki firma) 1 gün ertelenir. Tablo yoksa sessiz.
// → {sub: harcanan alt istek, d1: harcanan D1, bayt, tarandi, atlandi, hata, gecikme: en eski seçilen işin beklemesi (ms), onar}
export async function radarTick(env, fx = globalThis.fetch, { sub = 0, d1 = 0, now = () => Date.now(), log = console.log } = {}) {
  const out = { sub: 0, d1: 0, bayt: 0, tarandi: 0, atlandi: 0, hata: 0, gecikme: 0, onar: 0 }, li = [0, 0];
  if (!env?.DB || sub < RD_ALT || d1 < 5) return out;
  const DB = env.DB;
  try {
    const t = now();
    out.d1++;
    // 23.12: _yonetici (plans.js YONETICI_SUTUN) → planLimits yönetici muafiyeti (takip sırası sınırı yok); user_perms yoksa 0
    // RR2: RADAR_LI açık kullanıcının (hepsi ya da id listesi) LinkedIn şirket sayfalı rakibi site/RSS'siz de seçilir
    const LL = liListe(env), liOn = uid => LL.hepsi || LL.ids.includes(Number(uid));
    const secim = yon => DB.prepare(
      "SELECT f.id, f.user_id, f.site, f.web, f.feed, f.li, f.takip_id, f.created_at AS fc, d.sonraki, d.son_tarama, d.hata_say, d.kaynak, "
      + `d.li_son, d.li_bul, u.plan, u.plan_limits, u.created_at, u.disabled_at, ${SIRA} AS sira, ${yon} `
      + "FROM radar_durum d JOIN radar_firma f ON f.id = d.firma_id JOIN users u ON u.id = f.user_id "
      // site/RSS'siz (yalnız IG/LinkedIn) rakip cron'da seçilmez (RR2: LinkedIn bayrağı açıksa şirket sayfalı olan seçilir);
      // sira = takibin sırası (plan sınırı takip sayar, Faz 14)
      + "WHERE d.sonraki <= ?1 AND d.kilit < ?1 AND (f.web <> '' OR f.feed <> '' OR ((?2 = 1 OR f.user_id IN (SELECT value FROM json_each(?3))) "
      + "AND (f.li LIKE 'https://www.linkedin.com/company/%' OR (f.li = '' AND d.li_bul <> '')))) ORDER BY d.sonraki, d.firma_id LIMIT 6",
    ).bind(t, LL.hepsi ? 1 : 0, JSON.stringify(LL.ids)).all();
    let results;
    try { ({ results } = await secim(YONETICI_SUTUN)); }
    catch (e) { if (!/no such table: user_perms/i.test(String(e?.message || ""))) throw e; ({ results } = await secim("0 AS _yonetici")); }
    // gecikme = seçilen en eski işin bekleme süresi (sonraki; ilk taramada created_at); kapasite izlemesi (log)
    for (const r of results || []) out.gecikme = Math.max(out.gecikme, t - (Number(r.sonraki) || Number(r.fc) || t));
    // Yetim rakip (eski kodun deploy penceresinde eklediği) → tüm kullanıcılar için onarım; bu turda sira'sı "en son" sayılır
    if ((results || []).some(r => r.takip_id == null)) { out.d1 += 3; const o = await DB.batch(onarStm(DB)); out.onar = Number(o[1]?.meta?.changes) || 0; }
    const uygun = [], atla = [];
    for (const r of results || []) {
      const P = planLimits({ plan: r.plan, plan_limits: r.plan_limits, created_at: r.created_at, _yonetici: r._yonetici }, t);
      if (!P || P.trial_ended || r.disabled_at || r.sira > (P.rakip_radar ?? PLANS.basic.rakip_radar)) atla.push(r.id);
      else uygun.push(r);
    }
    if (atla.length) {
      out.d1++;
      await DB.prepare("UPDATE radar_durum SET sonraki = ?1 WHERE firma_id IN (SELECT value FROM json_each(?2))").bind(t + RD_GUN, JSON.stringify(atla)).run();
      out.atlandi = atla.length;
    }
    for (const f of uygun.slice(0, 3)) {
      // D1: kilit 1 + yazım 3 (LinkedIn okunursa 4); bayrak açık kullanıcıda LinkedIn bu turda sitede de bulunabilir → 5 ayrılır
      if (sub - out.sub < RD_ALT || d1 - out.d1 < (liOn(f.user_id) ? 5 : 4) || RD_TICK_BAYT - out.bayt < RD_TICK_MIN) break;
      out.d1++;
      const t1 = now();
      const kil = await DB.prepare("UPDATE radar_durum SET kilit = ?1 WHERE firma_id = ?2 AND kilit < ?3").bind(t1 + RD_KILIT, f.id, t1).run();
      if (!kil?.meta?.changes) continue;
      const x = await rdRakip(f, { fx, liOn: liOn(f.user_id), bitis: t1 + RD_SURE, bayt: Math.min(RD_BAYT, RD_TICK_BAYT - out.bayt) });
      out.sub += x.sub;
      out.bayt += x.bayt;
      out.d1 += x.l ? 4 : 3;
      await rdYaz(DB, f, x.s, now(), !f.kaynak, x.l);
      if (!x.s || x.s.ok) out.tarandi++; else out.hata++;
      if (x.l) { if (x.l.ok) li[0]++; else li[1]++; }
    }
    const liLog = li[0] || li[1] ? ` li=${li[0]} li_hata=${li[1]}` : "";
    if (out.tarandi || out.hata || out.atlandi || out.onar) log?.(`radar tarandi=${out.tarandi} hata=${out.hata} atlandi=${out.atlandi} sub=${out.sub} gecikme_dk=${Math.round(out.gecikme / 6e4)}${out.onar ? ` onar=${out.onar}` : ""}${liLog}`);
    return out;
  } catch (e) {
    if (NO_TABLE.test(String(e?.message || ""))) return out;
    throw e;
  }
}
