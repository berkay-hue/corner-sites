// Faz 13 Rakip Radarı (app.socialmediacorner.co): kullanıcının takip ettiği rakip firmaların blog/RSS/site haritası
// taraması + elle eklenen Instagram/LinkedIn gönderi kayıtları. Uçlar platform() → acct() üzerinden (SMC_EXTRA; başka
// hostta 404), saatlik radarTick index.js cron'unda syncDue'dan kalan bütçeyle çalışır. Tablolar: migrations/0029_radar.sql.
// MALİYET: ücretli servis, arama API'si, LLM ya da yeni secret YOK; LinkedIn ve Instagram sunucudan kazınmaz (yalnız
// kullanıcının yapıştırdığı bağlantı saklanır). Tarama Sales rtRakip akışının (sites/salescorner.co/_worker.js) uyarlaması;
// ayrıştırıcılar ReDoS'a karşı doğrusal ([^<>] sınırlı, indexOf/lastIndex) yazıldı. SSRF: rdUrlOk her istek ve her
// yönlendirme adımında; redirect:"manual"; alt istek (RD_ALT), süre (RD_SURE), gövde (RD_MAX), toplam bayt (RD_BAYT /
// RD_TICK_BAYT; CPU) sınırları.
import { planLimits, PLANS } from "./plans.js";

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
  if (!cand || !cand.p.items.length) {
    const error = !anyOk ? e0 || "bos" : son === "istek" || son === "zaman" ? son : "bos";
    return { ok: false, error, feed_url: "", kaynak: "", items: [] };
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
    items: items.slice(0, RD_TUT).map(i => ({ link: i.link, baslik: i.baslik, tarih: i.t ? istDay(i.t) : "" })),
  };
}

// Tarama sonucunu yazar (tek batch): içerik ekle + 50'ye buda + durum (kilit açılır). ilk: henüz başarılı tarama yok.
async function rdYaz(DB, f, s, now, ilk) {
  const basari = !!s.ok, hs = basari ? 0 : (Number(f.hata_say) || 0) + 1;
  const sonraki = now + (basari || hs >= 3 ? RD_ARALIK : RD_GUN), stm = [];
  if (basari && s.items.length) {
    stm.push(DB.prepare(
      "INSERT OR IGNORE INTO radar_blog (firma_id, link, baslik, tarih, ilk_gorulme, ilk_tur) SELECT ?1, json_extract(j.value, '$.l'), "
      + "json_extract(j.value, '$.b'), json_extract(j.value, '$.t'), ?2, ?3 FROM json_each(?4) j",
    ).bind(f.id, now, ilk ? 1 : 0, JSON.stringify(s.items.map(i => ({ l: i.link, b: i.baslik, t: i.tarih })))));
    stm.push(DB.prepare(
      "DELETE FROM radar_blog WHERE firma_id = ?1 AND id NOT IN (SELECT id FROM radar_blog WHERE firma_id = ?1 "
      + "ORDER BY tarih DESC, ilk_gorulme DESC, id DESC LIMIT ?2)",
    ).bind(f.id, RD_TUT));
  }
  stm.push(DB.prepare(
    "UPDATE radar_durum SET son_tarama = ?1, sonraki = ?2, son_hata = ?3, hata_say = ?4, feed_url = CASE WHEN ?5 = 1 THEN ?6 ELSE feed_url END, "
    + "kaynak = CASE WHEN ?5 = 1 THEN ?7 ELSE kaynak END, kilit = 0 WHERE firma_id = ?8",
  ).bind(now, sonraki, basari ? "" : String(s.error || "bos").slice(0, 20), hs, basari ? 1 : 0, s.feed_url || "", s.kaynak || "", f.id));
  await DB.batch(stm);
}

// ---- çıktı ----
const FD = "f.*, COALESCE(d.son_tarama, 0) AS son_tarama, COALESCE(d.sonraki, 0) AS sonraki, COALESCE(d.son_hata, '') AS son_hata, "
  + "COALESCE(d.hata_say, 0) AS hata_say, COALESCE(d.feed_url, '') AS feed_url, COALESCE(d.kaynak, '') AS kaynak, COALESCE(d.kilit, 0) AS kilit, "
  + "(SELECT COUNT(*) FROM radar_firma x WHERE x.user_id = f.user_id AND x.site = f.site AND x.id <= f.id) AS sira";
const pencere = now => ({ d7: istDay(now - 7 * RD_GUN), t7: now - 7 * RD_GUN });
const yeniMi = (r, w) => (r.tarih ? r.tarih >= w.d7 : !r.ilk_tur && Number(r.ilk_gorulme) >= w.t7);
const icerikOut = (r, w) => ({ id: r.id, kanal: "blog", baslik: r.baslik || "", link: r.link, tarih: r.tarih || "", ilk_gorulme: Number(r.ilk_gorulme) || 0, yeni: yeniMi(r, w) });
const kayitOut = r => ({ id: r.id, firma_id: r.firma_id, kanal: r.kanal, link: r.link, metin: r.metin || "", tarih: r.tarih, begeni: !!r.begeni, created_at: Number(r.created_at) || 0 });
function durumOut(r, now) {
  const st = Number(r.son_tarama) || 0, nz = st ? st + RD_ERKEN : 0;
  return { son_tarama: st, sonraki: Number(r.sonraki) || 0, son_hata: r.son_hata || "", feed_url: r.feed_url || "", kaynak: r.kaynak || "", tara_ne_zaman: nz > now ? nz : 0 };
}
function firmaOut(r, icerik, kayitlar, yeni7, now) {
  return { id: r.id, ad: r.ad, site: r.web, feed: r.feed || "", ig: r.ig || "", li: r.li || "", created_at: Number(r.created_at) || 0, durum: durumOut(r, now), icerik, kayitlar, yeni7 };
}
function limitsOf(c, used) {
  const P = planLimits(c.user), max = P?.rakip_radar ?? PLANS.basic.rakip_radar;
  return { max, used, plan: P?.plan || "basic", plan_required: max < 5 ? "pro" : null };
}
const sayi = async c => Number((await c.env.DB.prepare("SELECT COUNT(*) AS n FROM radar_firma WHERE user_id = ? AND site = ?").bind(c.user.id, c.site).first())?.n) || 0;
const planHata = L => fail("plan", 403, { neden: "plan", limit: L.max, used: L.used, plan_required: L.plan_required });
// Deneme bitmiş demo hesap: yazan uçlar kapalı (gatedPath yalnız e-posta doğrulamasına bakar); okuma/silme açık
function kapali(c) {
  const P = planLimits(c.user);
  if (P?.trial_ended) fail("trial_ended", 403, { plan: P.plan, trial_ends_at: P.trial_ends_at, trial_ended: true });
}
const sahip = (c, id) => c.env.DB.prepare(`SELECT ${FD} FROM radar_firma f LEFT JOIN radar_durum d ON d.firma_id = f.id WHERE f.id = ? AND f.user_id = ? AND f.site = ?`)
  .bind(id, c.user.id, c.site).first();
async function sahipOl(c, id) { const f = Number.isSafeInteger(id) && id > 0 ? await sahip(c, id) : null; if (!f) fail("not_found", 404); return f; }

// Tek firma tam çıktısı (add/edit/run)
async function firmaTek(c, f, now = Date.now()) {
  const DB = c.env.DB, w = pencere(now);
  const [{ results: bl }, { results: ky }, yk] = await Promise.all([
    DB.prepare("SELECT * FROM radar_blog WHERE firma_id = ? ORDER BY tarih DESC, ilk_gorulme DESC, id DESC LIMIT ?").bind(f.id, RD_TUT).all(),
    DB.prepare("SELECT * FROM radar_kayit WHERE firma_id = ? ORDER BY tarih DESC, id DESC LIMIT ?").bind(f.id, RD_TUT).all(),
    DB.prepare("SELECT COUNT(*) AS n FROM radar_kayit WHERE firma_id = ? AND created_at >= ?").bind(f.id, w.t7).first(),
  ]);
  const icerik = (bl || []).map(r => icerikOut(r, w));
  return firmaOut(f, icerik, (ky || []).map(kayitOut), icerik.filter(i => i.yeni).length + (Number(yk?.n) || 0), now);
}

// ---- alan doğrulama ----
const str = v => (typeof v === "string" ? v : "");
const alanHata = alan => fail("alan", 400, { alan });
const urlHata = alan => fail("url", 400, { alan });
const FEED_YOL = /(\.xml|\.rss|\/feed|\/rss|\/atom)\/?$/i;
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
function firmaAlan(b) {
  const ad = str(b.ad).replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
  if (!ad || ad.length > 80) alanHata("ad");
  const s = str(b.site).trim();
  if (!s || s.length > 500) alanHata("site");
  const u = rdNorm(s);
  if (!u || !rdUrlOk(u)) urlHata("site");
  const x = new URL(u);
  const feed = FEED_YOL.test(x.pathname) ? u : "";
  return { ad, web: feed ? x.origin + "/" : u, feed, ig: igNorm(b.ig), li: liNorm(b.li) };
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

// ---- uçlar ----
async function liste(c) {
  const DB = c.env.DB, uid = c.user.id, site = c.site, now = Date.now(), w = pencere(now);
  const firmaQ = DB.prepare(`SELECT ${FD} FROM radar_firma f LEFT JOIN radar_durum d ON d.firma_id = f.id WHERE f.user_id = ? AND f.site = ? ORDER BY f.id`).bind(uid, site).all();
  const yeniQ = DB.prepare(
    "SELECT firma_id, SUM(n) AS n FROM (SELECT b.firma_id, COUNT(*) AS n FROM radar_blog b JOIN radar_firma f ON f.id = b.firma_id "
    + "WHERE f.user_id = ?1 AND f.site = ?2 AND (b.tarih >= ?3 OR (b.tarih = '' AND b.ilk_tur = 0 AND b.ilk_gorulme >= ?4)) GROUP BY b.firma_id "
    + "UNION ALL SELECT k.firma_id, COUNT(*) AS n FROM radar_kayit k JOIN radar_firma f ON f.id = k.firma_id "
    + "WHERE f.user_id = ?1 AND f.site = ?2 AND k.created_at >= ?4 GROUP BY k.firma_id) GROUP BY firma_id",
  ).bind(uid, site, w.d7, w.t7).all();
  if (c.query?.ozet === "1") {
    const [{ results: fr }, { results: yr }] = await Promise.all([firmaQ, yeniQ]);
    const ym = new Map((yr || []).map(r => [r.firma_id, Number(r.n) || 0]));
    const firmalar = (fr || []).map(r => ({ id: r.id, ad: r.ad, yeni7: ym.get(r.id) || 0, son_tarama: Number(r.son_tarama) || 0, son_hata: r.son_hata || "" }));
    return ok(c, { limits: limitsOf(c, firmalar.length), ozet: { firma: firmalar.length, yeni7: firmalar.reduce((a, f) => a + f.yeni7, 0), firmalar } });
  }
  const [{ results: fr }, { results: bl }, { results: ky }, { results: yr }] = await Promise.all([
    firmaQ,
    DB.prepare(
      "SELECT * FROM (SELECT b.*, ROW_NUMBER() OVER (PARTITION BY b.firma_id ORDER BY b.tarih DESC, b.ilk_gorulme DESC, b.id DESC) AS rn "
      + "FROM radar_blog b JOIN radar_firma f ON f.id = b.firma_id WHERE f.user_id = ? AND f.site = ?) WHERE rn <= ? ORDER BY firma_id, rn",
    ).bind(uid, site, RD_TUT).all(),
    DB.prepare(
      "SELECT * FROM (SELECT k.*, ROW_NUMBER() OVER (PARTITION BY k.firma_id ORDER BY k.tarih DESC, k.id DESC) AS rn "
      + "FROM radar_kayit k JOIN radar_firma f ON f.id = k.firma_id WHERE f.user_id = ? AND f.site = ?) WHERE rn <= ? ORDER BY firma_id, rn",
    ).bind(uid, site, RD_TUT).all(),
    yeniQ,
  ]);
  const grup = (rows, fn) => { const m = new Map(); for (const r of rows || []) { if (!m.has(r.firma_id)) m.set(r.firma_id, []); m.get(r.firma_id).push(fn(r)); } return m; };
  const bm = grup(bl, r => icerikOut(r, w)), km = grup(ky, kayitOut), ym = new Map((yr || []).map(r => [r.firma_id, Number(r.n) || 0]));
  const firmalar = (fr || []).map(r => firmaOut(r, bm.get(r.id) || [], km.get(r.id) || [], ym.get(r.id) || 0, now));
  return ok(c, { limits: limitsOf(c, firmalar.length), firmalar, yeni7: firmalar.reduce((a, f) => a + f.yeni7, 0) });
}

async function ekle(c) {
  kapali(c);
  const DB = c.env.DB, uid = c.user.id, site = c.site, a = firmaAlan(govde(c));
  const L = limitsOf(c, await sayi(c));
  if (L.used >= L.max) planHata(L);
  const now = Date.now();
  // Yarış güvenli: sayım koşulu INSERT'in içinde; satır dönmezse plan dolu
  const [ins] = await DB.batch([
    DB.prepare(
      "INSERT INTO radar_firma (user_id, site, ad, web, feed, ig, li, created_at) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8 "
      + "WHERE (SELECT COUNT(*) FROM radar_firma WHERE user_id = ?1 AND site = ?2) < ?9 RETURNING id",
    ).bind(uid, site, a.ad, a.web, a.feed, a.ig, a.li, now, L.max),
    DB.prepare("INSERT OR IGNORE INTO radar_durum (firma_id) SELECT id FROM radar_firma WHERE id = last_insert_rowid() AND user_id = ? AND site = ?").bind(uid, site),
  ]);
  const id = ins?.results?.[0]?.id;
  if (!id) planHata(limitsOf(c, await sayi(c)));
  const f = await sahip(c, id);
  return ok(c, { firma: await firmaTek(c, f, now), limits: limitsOf(c, await sayi(c)) }, 201);
}

async function duzenle(c, id) {
  const f = await sahipOl(c, id);
  kapali(c);
  const DB = c.env.DB, a = firmaAlan(govde(c));
  const stm = [DB.prepare("UPDATE radar_firma SET ad = ?, web = ?, feed = ?, ig = ?, li = ? WHERE id = ? AND user_id = ? AND site = ?")
    .bind(a.ad, a.web, a.feed, a.ig, a.li, f.id, c.user.id, c.site)];
  if (a.web !== f.web || a.feed !== (f.feed || "")) {
    // Kaynak değişti: durum sıfırlanır (son_tarama kalır → 20 saat kuralı işler), eski blog satırları silinir
    stm.push(DB.prepare("INSERT OR IGNORE INTO radar_durum (firma_id) VALUES (?)").bind(f.id));
    stm.push(DB.prepare("UPDATE radar_durum SET sonraki = 0, son_hata = '', hata_say = 0, feed_url = '', kaynak = '' WHERE firma_id = ?").bind(f.id));
    stm.push(DB.prepare("DELETE FROM radar_blog WHERE firma_id = ?").bind(f.id));
  }
  await DB.batch(stm);
  return ok(c, { firma: await firmaTek(c, await sahip(c, f.id)) });
}

async function sil(c, id) {
  const f = await sahipOl(c, id), DB = c.env.DB;
  await DB.batch([
    DB.prepare("DELETE FROM radar_kayit WHERE firma_id = ?").bind(f.id),
    DB.prepare("DELETE FROM radar_blog WHERE firma_id = ?").bind(f.id),
    DB.prepare("DELETE FROM radar_durum WHERE firma_id = ?").bind(f.id),
    DB.prepare("DELETE FROM radar_firma WHERE id = ? AND user_id = ? AND site = ?").bind(f.id, c.user.id, c.site),
  ]);
  return ok(c, { id: f.id, limits: limitsOf(c, await sayi(c)) });
}

async function tara(c, id) {
  const f = await sahipOl(c, id);
  kapali(c);
  const DB = c.env.DB, L = limitsOf(c, await sayi(c));
  if (f.sira > L.max) planHata(L); // plan düşürülmüş: sınır üstündeki firmalar taranmaz (silinebilir)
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
  let s;
  try { s = await rdTara({ web: f.web, feed: f.feed }, { fetch: globalThis.fetch, B: { n: RD_ALT, bitis: now + RD_SURE } }); }
  catch { s = { ok: false, error: "okuma", items: [] }; }
  await rdYaz(DB, f, s, Date.now(), !f.kaynak);
  return ok(c, { firma: await firmaTek(c, await sahip(c, f.id)) });
}

const sahipKayit = async (c, id) => {
  const k = Number.isSafeInteger(id) && id > 0 ? await c.env.DB.prepare(
    "SELECT k.* FROM radar_kayit k JOIN radar_firma f ON f.id = k.firma_id WHERE k.id = ? AND f.user_id = ? AND f.site = ?",
  ).bind(id, c.user.id, c.site).first() : null;
  if (!k) fail("not_found", 404);
  return k;
};

async function kayitEkle(c) {
  const b = govde(c), fid = typeof b.firma_id === "string" && /^\d{1,15}$/.test(b.firma_id) ? Number(b.firma_id) : b.firma_id;
  if (!Number.isSafeInteger(fid) || fid <= 0) alanHata("firma_id");
  const f = await sahipOl(c, fid);
  kapali(c);
  const now = Date.now(), a = kayitAlan(b, now), DB = c.env.DB;
  const [ins] = await DB.batch([
    DB.prepare("INSERT INTO radar_kayit (firma_id, user_id, kanal, link, metin, tarih, begeni, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?) RETURNING *")
      .bind(f.id, c.user.id, a.kanal, a.link, a.metin, a.tarih, now),
    // Firma başına 50: fazlası en eski beğenilmemiş kayıtlardan silinir (yeni eklenen hiç silinmez)
    DB.prepare(
      "DELETE FROM radar_kayit WHERE id IN (SELECT id FROM radar_kayit WHERE firma_id = ?1 AND begeni = 0 AND id < (SELECT MAX(id) FROM radar_kayit WHERE firma_id = ?1) "
      + "ORDER BY created_at, id LIMIT max(0, (SELECT COUNT(*) FROM radar_kayit WHERE firma_id = ?1) - ?2))",
    ).bind(f.id, RD_TUT),
  ]);
  return ok(c, { kayit: kayitOut(ins.results[0]) }, 201);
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

export const RADAR_ROUTES = {
  "GET radar": gate(liste),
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
// → {sub: harcanan alt istek, d1: harcanan D1, tarandi, atlandi, hata}
export async function radarTick(env, fx = globalThis.fetch, { sub = 0, d1 = 0, now = () => Date.now(), log = console.log } = {}) {
  const out = { sub: 0, d1: 0, bayt: 0, tarandi: 0, atlandi: 0, hata: 0 };
  if (!env?.DB || sub < RD_ALT || d1 < 5) return out;
  const DB = env.DB;
  try {
    const t = now();
    out.d1++;
    const { results } = await DB.prepare(
      "SELECT f.id, f.user_id, f.site, f.web, f.feed, d.son_tarama, d.hata_say, d.kaynak, u.plan, u.plan_limits, u.created_at, u.disabled_at, "
      + "(SELECT COUNT(*) FROM radar_firma x WHERE x.user_id = f.user_id AND x.site = f.site AND x.id <= f.id) AS sira "
      + "FROM radar_durum d JOIN radar_firma f ON f.id = d.firma_id JOIN users u ON u.id = f.user_id "
      + "WHERE d.sonraki <= ?1 AND d.kilit < ?1 ORDER BY d.sonraki, d.firma_id LIMIT 6",
    ).bind(t).all();
    const uygun = [], atla = [];
    for (const r of results || []) {
      const P = planLimits({ plan: r.plan, plan_limits: r.plan_limits, created_at: r.created_at }, t);
      if (!P || P.trial_ended || r.disabled_at || r.sira > (P.rakip_radar ?? PLANS.basic.rakip_radar)) atla.push(r.id);
      else uygun.push(r);
    }
    if (atla.length) {
      out.d1++;
      await DB.prepare("UPDATE radar_durum SET sonraki = ?1 WHERE firma_id IN (SELECT value FROM json_each(?2))").bind(t + RD_GUN, JSON.stringify(atla)).run();
      out.atlandi = atla.length;
    }
    for (const f of uygun.slice(0, 3)) {
      if (sub - out.sub < RD_ALT || d1 - out.d1 < 4 || RD_TICK_BAYT - out.bayt < RD_TICK_MIN) break;
      out.d1++;
      const t1 = now();
      const kil = await DB.prepare("UPDATE radar_durum SET kilit = ?1 WHERE firma_id = ?2 AND kilit < ?3").bind(t1 + RD_KILIT, f.id, t1).run();
      if (!kil?.meta?.changes) continue;
      const B = { n: RD_ALT, bitis: t1 + RD_SURE, bayt: Math.min(RD_BAYT, RD_TICK_BAYT - out.bayt) }, b0 = B.bayt;
      let s;
      try { s = await rdTara({ web: f.web, feed: f.feed }, { fetch: fx, B }); }
      catch { s = { ok: false, error: "okuma", items: [] }; }
      out.sub += RD_ALT - Math.max(0, B.n);
      out.bayt += b0 - Math.max(0, B.bayt);
      out.d1 += 3;
      await rdYaz(DB, f, s, now(), !f.kaynak);
      if (s.ok) out.tarandi++; else out.hata++;
    }
    if (out.tarandi || out.hata || out.atlandi) log?.(`radar tarandi=${out.tarandi} hata=${out.hata} atlandi=${out.atlandi} sub=${out.sub}`);
    return out;
  } catch (e) {
    if (NO_TABLE.test(String(e?.message || ""))) return out;
    throw e;
  }
}
