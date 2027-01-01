// node --test src/smc-cms-obux10.test.mjs — Otomatik blog obux10: kilit ve sayfa durumları (ck-durum sözleşmesi) (obux YOL §obux10, §2 O3/O5/O6;
// EK: obux9 #1 seçenek a). assets/cms.js IIFE sarmalı atılarak vm'de (küçük sahte DOM, sahte api; ağ yok) yüklenir.
// 1) A6.2 / G7.1 / E7.2: yüklenemedi → ck-durum--hata: ikon + h2 "Otomatik blog yüklenemedi" + kodsuz metin + tek "Tekrar dene" + ayrı Kod satırı
//    (kabuk biçimi "HTTP · iç kod"; ağda yalnız "network"). TR + EN.
// 2) G7.2 (+ inceleme #6): ilk yüklemede kart canlı bölge değil, başlık + metin kalıcı #cms-durum'dan (role=status) duyurulur; alert yok;
//    "Tekrar dene"den sonra gelen hata role=alert ve odak yeni "Tekrar dene"de; 403 / yakında gelirse odak kart başlığında (inceleme #5).
// 3) 403 forbidden → ck-durum--izin, eylem yok; 503 not_ready ve 404 → nötr ck-durum, kod yok, tek "Stüdyo’yu aç".
// 4) E7.1: sayfadaki data-ekran="yakinda" bölümü cms.js ile aynı başlık ve metni taşır (TR + EN, tek "yakında" metni).
// 5) G7.3: iskelet kit ck-iskelet: bölüm başlığı + 3 satır, aria-hidden, durum duyurusu #cms-durum'da.
// 6) A6.1 / G6.2: kilit (bağlı site yok): section > ck-kilitli ("Örnek önizleme" etiketi + [inert] örnek: site kartı + 3 satır Sıradaki yazılar,
//    gerçek çiziciler, TR/EN örnek adlar) + KARDEŞ ck-kilit-kart ck-durum--kilit (inceleme #1: çağrı .ck-kilitli dışında, birincil adayı); başlık, metin ve PRO_CAGRI bayt bayt aynı; çizimden sonra veri ve kart notları geri gelir.
//    Bağlı site varken örnek yok, kart tek başına (çağrı birincil adayı kalır).
// 7) G9.6: sıklık kilidi satırındaki "Planlar" en az --ck-hit. 8) EK: kurulum formu açıkken boş durum kartı gizli, kapanınca geri gelir.
// 9) Kapsam: CSS .bo-sayfa altında, amber / !important yok, kit sınıfları bilesenler.css'te; innerHTML / satır içi stil yok; değişmeyenler; ?v pinleri.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const JS = oku("assets/cms.js");
const SB = oku("assets/studyo-blog.css");
const KIT = readFileSync(new URL("../../kit/panel/bilesenler.css", import.meta.url), "utf8");
const GOVDE = JS.slice(JS.indexOf("(function(){\n'use strict';") + "(function(){\n'use strict';".length, JS.lastIndexOf("})();"));
const govde = (ad) => { const i = JS.indexOf("function " + ad + "("); assert.ok(i >= 0, ad); const j = JS.indexOf("\nfunction ", i + 1); return JS.slice(i, j < 0 ? JS.length : j); };

const T0 = Date.UTC(2026, 11, 25, 11, 0, 0);
function sahteDate(t0) { const D = class extends Date { static now() { return t0; } }; return D; }

/* ---- küçük sahte DOM (obux8 ile aynı; createElementNS SVG için) ---- */
class Dugum {
  constructor(tag, text) { this.tagName = tag ? tag.toUpperCase() : "#text"; this.localName = tag || "#text"; this.childNodes = []; this.at = {}; this.className = ""; this._t = text == null ? "" : String(text); this.hidden = false; this.parentNode = null; this.dinle = {}; this.isConnected = true; this.value = ""; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.childNodes.push(c); return c; }
  insertBefore(c, ref) { c.parentNode = this; const i = this.childNodes.indexOf(ref); if (i < 0) this.childNodes.push(c); else this.childNodes.splice(i, 0, c); return c; }
  removeChild(c) { this.childNodes = this.childNodes.filter((x) => x !== c); c.parentNode = null; return c; }
  get firstChild() { return this.childNodes[0] || null; }
  get id() { return this.at.id; }
  setAttribute(k, v) { this.at[k] = String(v); if (k === "hidden") this.hidden = true; }
  getAttribute(k) { return k in this.at ? this.at[k] : null; }
  hasAttribute(k) { return k in this.at; }
  removeAttribute(k) { delete this.at[k]; }
  addEventListener(t, f) { (this.dinle[t] ||= []).push(f); }
  ates(t) { for (const f of this.dinle[t] || []) f({ preventDefault() {}, target: this }); }
  click() { this.ates("click"); }
  scrollIntoView(o) { this.kaydi = o || true; }
  select() { this.secildi = true; }
  focus() { this.odak = true; this.ctx && (this.ctx.document.activeElement = this); }
  contains(x) { for (let e = x; e; e = e.parentNode) if (e === this) return true; return false; }
  closest() { return null; }
  get textContent() { return this.tagName === "#text" ? this._t : this._t + this.childNodes.map((c) => c.textContent).join(""); }
  set textContent(v) { this.childNodes = []; this._t = v == null ? "" : String(v); }
  get classList() { const s = this; return { contains: (c) => s.className.split(/\s+/).includes(c), toggle() {}, add() {}, 0: s.className.split(/\s+/)[0] }; }
  tumu(f, out = []) { for (const c of this.childNodes) { if (c.tagName !== "#text") { if (f(c)) out.push(c); c.tumu(f, out); } } return out; }
  sinifli(...k) { return this.tumu((e) => k.every((x) => e.className.split(/\s+/).includes(x))); }
  etiketli(t) { return this.tumu((e) => e.localName === t); }
  querySelector(sec) { let m = /^\.([\w-]+)$/.exec(sec); if (m) return this.sinifli(m[1])[0] || null;
    m = /^([a-z0-9]+)$/.exec(sec); if (m) return this.tumu((e) => e.localName === m[1])[0] || null;
    const a = /^\[([\w-]+)="([^"]*)"\]$/.exec(sec); if (a) return this.tumu((e) => e.getAttribute(a[1]) === a[2])[0] || null;
    if (sec === "select:not([disabled]),input") return this.tumu((e) => e.localName === "select" || e.localName === "input")[0] || null;
    return null; }
  querySelectorAll(sec) { const m = /^\.([\w-]+)$/.exec(sec); return m ? this.sinifli(m[1]) : []; }
  dugme(re) { return this.tumu((e) => (e.tagName === "BUTTON" || e.tagName === "A") && re.test(e.textContent))[0] || null; }
}
function yukle({ en = false, arama = "", pano = "ok" } = {}) {
  const GV = new Dugum("div"), DURUM = new Dugum("p"), NOT = new Dugum("div");
  const document = { documentElement: { getAttribute: (k) => (k === "lang" ? (en ? "en" : "tr") : null) }, createElement: (t) => { const x = new Dugum(t); x.ctx = ctx; return x; }, createElementNS: (ns, t) => new Dugum(t), createTextNode: (t) => new Dugum(null, t), body: null, activeElement: null,
    querySelector: (s) => (s === "#cms-durum" ? DURUM : s === "#cms-govde" ? GV : s === "#not" ? NOT : null), contains: () => true };
  const zaman = [], toastlar = [], yazilan = [];
  const clipboard = { writeText: (v) => { yazilan.push(v); return pano === "ok" ? Promise.resolve() : Promise.reject(new Error("izin yok")); } };
  const window = { sessionStorage: { getItem: () => null, setItem() {} }, scrollY: 0, scrollTo() {}, navigator: pano === "yok" ? {} : { clipboard } };
  window.crypto = globalThis.crypto;
  const location = { search: arama, pathname: en ? "/en/blog-autopilot" : "/blog-otomatik", hash: "" };
  const ctx = { document, window, location, history: { state: null, replaceState(_s, _t, u) { location.search = String(u).includes("?") ? "?" + String(u).split("?")[1] : ""; } }, URLSearchParams,
    crypto: globalThis.crypto, Intl, Date: sahteDate(T0), URL, Math, JSON, Promise, console, setTimeout: (f, ms) => { zaman.push({ f, ms }); return zaman.length; }, clearTimeout: () => {}, requestAnimationFrame: () => {} };
  vm.runInNewContext(GOVDE + "\n;this.kur=function(v){veri=v;hataYardim={}};this.Kal=function(){return K};this.Akis=function(){return akis};this.Veri=function(){return veri};this.KN=function(){return kartNot};", ctx);
  ctx.GV = GV; ctx.DURUM = DURUM; ctx.NOT = NOT; ctx.istekler = []; ctx.yanit = () => ({ _s: 200, ok: true });
  ctx.bildirimler = [];
  ctx.api = { istek: (yol, yontem, g) => { ctx.istekler.push(yontem + " " + yol); return Promise.resolve(ctx.yanit(yol, yontem, g)); }, bosMu: () => false, mesgul: () => () => {}, genelHata() {},
    bildir: (m, tur) => { ctx.bildirimler.push([m, tur]); NOT.textContent = ""; NOT.appendChild(new Dugum("p", m)); } };
  window.ck = { onayla() {}, toast: (o) => { toastlar.push(o); return { kapat() {} }; } };
  Object.assign(ctx, { zaman, toastlar, yazilan });
  return ctx;
}
const bosalt = () => new Promise((r) => setImmediate(r));
const alan = (key, type, required = true) => ({ key, type, required, label_tr: key, label_en: key, help_tr: "Panel > Ayarlar\nAnahtar oluştur", help_en: "Panel > Settings\nCreate a key" });
const WP = { id: "wordpress", name: "WordPress", auth: "key", ready: true, notes_tr: "WordPress 5.6+ gerekir.", notes_en: "Requires WordPress 5.6+.", fields: [alan("site_url", "url"), alan("username", "text"), alan("app_password", "secret")] };
const GHOST = { id: "ghost", name: "Ghost", auth: "key", ready: true, fields: [alan("api_url", "url"), alan("admin_key", "secret")] };
const REDIR = "https://api.socialmediacorner.co/oauth/cms/ideasoft/callback";
const IDEA = { id: "ideasoft", name: "IdeaSoft", auth: "oauth", ready: true, notes_tr: "API istemcisini yalnız ID'si 1 olan yönetici oluşturabilir.", notes_en: "Only the admin with ID 1 can create the API client.", fields: [alan("store", "url"), alan("client_id", "text"), alan("client_secret", "secret")], redirect_uri: REDIR };
const WPCOM = { id: "wpcom", name: "WordPress.com", auth: "oauth", ready: false, reason: "not_ready", fields: [] };
const CF = { id: "cloudflare", name: "Cloudflare Pages", auth: "key", ready: true, fields: [alan("repo", "text"), alan("token", "secret")] };
const UNSUP = [{ id: "ikas", name: "ikas", reason_tr: "ikas Admin API'de blog uç noktası yok.", reason_en: "The ikas Admin API has no blog endpoint." }, { id: "ticimax", name: "Ticimax", reason_tr: "Ticimax SOAP servislerinde blog işlemi yok.", reason_en: "Ticimax SOAP services have no blog operation." }];
function hazirla(ctx, { providers = [WP, GHOST, CF, IDEA, WPCOM], unsupported = UNSUP, sites = [], lim = {} } = {}) {
  ctx.kur({ providers, unsupported, sites, posts: [], limits: { sites: 1, used: sites.length, per_week_max: 3, kilit: false, sinirsiz: false, ...lim }, quota: { lb_used: 0, lb_limit: 20, lb_ek: 0, sinirsiz: false } });
  ctx.ciz();
  return ctx.Kal();
}
const kart = (K, id) => K.platform.tumu((e) => e.getAttribute("data-pl") === id)[0] || null;
const kural = (sec) => { const i = SB.indexOf(sec + "{"); assert.ok(i >= 0, sec); return SB.slice(i + sec.length + 1, SB.indexOf("}", i)); };
/* tas2-otoblog: site/boş/kilit düzeninde kartın kabı solda .to-sahne, liste ve siteler sağda .to-panel; yüklenemedi kartı kabın doğrudan çocuğu */
const KAPI = (c) => { const k = c.GV.childNodes[0]; return k && k.className === "to-sahne" ? k.childNodes[0] : k; };
const dugmeler = (k) => k.tumu((e) => e.tagName === "BUTTON" || e.tagName === "A");
const metinOf = (k, sinif) => (k.sinifli(sinif)[0] || { textContent: null }).textContent;
const PRO_TR = "Pro’ya geç · 3.299 TL/ay, KDV dahil", PRO_EN = "Upgrade to Pro · $79/mo, VAT included";
const KILIT_B = ["Otomatik blog Pro ve Enterprise planlarda", "Blog autopilot is on the Pro and Enterprise plans"];
const KILIT_M = ["Web sitene bağlan, blog yazıları planladığın gün ve saatte otomatik hazırlanıp gönderilsin. Pro planda 1 site bağlar, haftada 3 yazıya kadar seçersin; ek site için bizimle iletişime geç.",
  "Connect your website and have blog posts written and sent on the days and times you pick. The Pro plan covers 1 site and up to 3 posts a week; need more sites? Contact us."];
const YAK_B = ["Otomatik blog yakında", "Blog autopilot is coming soon"];
const YAK_M = ["Web sitene otomatik blog yazısı gönderme yakında açılıyor. Hesabın hazır; şimdilik Stüdyo’yu kullanmaya devam edebilirsin.", "Automatic blog posts to your website are coming soon. Your account is ready; for now you can keep using Studio."];

test("1 A6.2 / G7.1 / E7.2: yüklenemedi → ck-durum--hata (ikon, h2 başlık, kodsuz metin, tek Yeniden dene, ayrı Kod satırı; kabuk biçimi)", async () => {
  const durumlar = [
    [{ _s: 500, ok: false, error: "server" }, "Sunucuda bir sorun oldu. Biraz sonra yeniden dene.", "Something went wrong on our side. Try again shortly.", "500 · server"],
    [{ _s: 0 }, "Sunucuya ulaşılamadı. Bağlantını kontrol edip yeniden dene.", "Couldn’t reach the server. Check your connection and retry.", "network"],
    [{ _s: 502 }, "Sunucuda bir sorun oldu. Biraz sonra yeniden dene.", "Something went wrong on our side. Try again shortly.", "502 · server"],
    [{ _s: 429, error: "rate" }, "Çok fazla deneme yaptın. Daha sonra yeniden dene.", "Too many attempts. Try again later.", "429 · rate"],
    [{ _s: 500, error: "x<y>" }, "Bir sorun oldu. Biraz sonra yeniden dene.", "Something went wrong. Try again shortly.", "500"],
  ];
  for (const en of [false, true]) for (const [y, tr, enM, kod] of durumlar) {
    const c = yukle({ en }); c.yanit = () => y;
    await c.yukle(false);
    assert.equal(c.GV.childNodes.length, 1);
    const k = KAPI(c);
    assert.equal(k.className, "sheet ck-durum ck-durum--hata cms-sayfa-durum");
    assert.deepEqual(k.childNodes.map((x) => x.className), ["ck-durum__ikon", "ck-durum__baslik", "ck-durum__metin", "ck-durum__eylem", "ck-durum__kod"], "kit sırası: ikon, başlık, metin, eylem, kod");
    assert.equal(k.childNodes[0].getAttribute("aria-hidden"), "true");
    assert.equal(k.childNodes[1].tagName, "H2");
    assert.equal(k.childNodes[1].textContent, en ? "Blog autopilot couldn’t be loaded" : "Otomatik blog yüklenemedi");
    assert.equal(k.childNodes[2].textContent, en ? enM : tr);
    assert.doesNotMatch(k.childNodes[2].textContent, /\((Kod|Code):/, "kod metne gömülmez");
    assert.equal(k.childNodes[4].textContent, (en ? "Code: " : "Kod: ") + kod);
    const d = dugmeler(k);
    assert.equal(d.length, 1, "en çok 1 eylem");
    assert.deepEqual([d[0].tagName, d[0].className, d[0].textContent], ["BUTTON", "btn btn-cizgi", en ? "Try again" : "Yeniden dene"]);
  }
});

test("2 G7.2: ilk yüklemede duyuru #cms-durum'dan (role=status, alert yok); Yeniden dene sonrası hata role=alert + odak yeni Yeniden dene'de; başarıda içerik", async () => {
  const c = yukle();
  c.yanit = () => ({ _s: 500, error: "server" });
  await c.yukle(false);
  /* inceleme #6: içerikle birlikte eklenen canlı bölge çoğu okuyucuda okunmaz; kart rolsüz, duyuru kalıcı durum satırından (50 ms sonra) */
  assert.equal(KAPI(c).getAttribute("role"), null);
  assert.equal(c.GV.tumu((x) => x.getAttribute("role") === "alert").length, 0, "ilk yüklemede alert yok");
  c.zaman.filter((x) => x.ms === 50).forEach((x) => x.f());
  assert.equal(c.DURUM.textContent, "Otomatik blog yüklenemedi. Sunucuda bir sorun oldu. Biraz sonra yeniden dene.");
  dugmeler(KAPI(c))[0].click();
  await bosalt();
  assert.deepEqual(c.istekler, ["GET /app/cms", "GET /app/cms"]);
  const k2 = KAPI(c);
  assert.equal(k2.getAttribute("role"), "alert", "kullanıcı eyleminden sonra alert");
  const t2 = dugmeler(k2)[0];
  assert.equal(c.document.activeElement, t2, "odak yeni Yeniden dene'de");
  /* yine Tekrar dene, bu kez başarı: hata kutusu gider, sayfa çizilir */
  c.yanit = () => ({ _s: 200, ok: true, providers: [WP], unsupported: [], sites: [], posts: [], limits: { sites: 1, used: 0, per_week_max: 3 }, quota: { lb_used: 0, lb_limit: 20 } });
  t2.click(); await bosalt();
  assert.equal(c.GV.sinifli("cms-sayfa-durum").length, 0);
  assert.equal(c.GV.sinifli("cms-bos").length, 1);
});

test("2b inceleme #5: Yeniden dene sonrası 403 → izin kartı role=alert, odak başlıkta; yakında (503) → odak başlıkta; odak gövde kabında kalmaz", async () => {
  for (const [y, sinif, rol] of [[{ _s: 403, error: "forbidden" }, "sheet ck-durum ck-durum--izin cms-sayfa-durum", "alert"], [{ _s: 503, error: "not_ready" }, "sheet ck-durum cms-sayfa-durum", null]]) {
    const c = yukle();
    c.yanit = () => ({ _s: 500, error: "server" });
    await c.yukle(false);
    c.yanit = () => y;
    dugmeler(KAPI(c))[0].click();
    await bosalt();
    const k = KAPI(c);
    assert.equal(k.className, sinif);
    assert.equal(k.getAttribute("role"), rol);
    const b = k.childNodes[1];
    assert.equal(b.tagName, "H2");
    assert.equal(b.getAttribute("tabindex"), "-1");
    assert.equal(c.document.activeElement, b, "odak kart başlığında");
    assert.notEqual(c.document.activeElement, c.GV);
  }
});

test("3 403 forbidden → ck-durum--izin (eylem yok); 503 not_ready ve 404 → nötr ck-durum, kod yok, tek Stüdyo’yu aç; 401 / origin genel akışa", async () => {
  for (const en of [false, true]) {
    let c = yukle({ en }); c.yanit = () => ({ _s: 403, error: "forbidden" });
    await c.yukle(false);
    let k = KAPI(c);
    assert.equal(k.className, "sheet ck-durum ck-durum--izin cms-sayfa-durum");
    assert.equal(k.getAttribute("role"), null, "ilk yüklemede kart canlı bölge değil (duyuru #cms-durum'dan)");
    assert.equal(metinOf(k, "ck-durum__baslik"), en ? "You don’t have access to this section" : "Bu bölümü görme yetkin yok");
    assert.equal(metinOf(k, "ck-durum__metin"), en ? "Ask the account owner or your admin." : "Hesap sahibine ya da yöneticine danış.");
    assert.equal(metinOf(k, "ck-durum__kod"), (en ? "Code: " : "Kod: ") + "403 · forbidden");
    assert.equal(dugmeler(k).length, 0, "izin yok: tekrar etmek sonucu değiştirmez");
    for (const y of [{ _s: 503, error: "not_ready" }, { _s: 404, error: "not_found" }]) {
      c = yukle({ en }); c.yanit = () => y;
      await c.yukle(false);
      k = KAPI(c);
      assert.equal(k.className, "sheet ck-durum cms-sayfa-durum", "nötr");
      assert.equal(metinOf(k, "ck-durum__baslik"), YAK_B[en ? 1 : 0]);
      assert.equal(metinOf(k, "ck-durum__metin"), YAK_M[en ? 1 : 0]);
      assert.equal(k.sinifli("ck-durum__kod").length, 0, "yakında hata değil: kod yok");
      const d = dugmeler(k);
      assert.deepEqual(d.map((x) => [x.tagName, x.className, x.textContent, x.getAttribute("href")]), [["A", "btn btn-ana", en ? "Open Studio" : "Stüdyo’yu aç", en ? "/en/" : "/"]]);
    }
  }
  let genel = 0;
  for (const y of [{ _s: 401 }, { _s: 403, error: "origin" }]) {
    const c = yukle(); c.api.genelHata = () => { genel++; }; c.yanit = () => y;
    await c.yukle(false);
    assert.equal(c.GV.childNodes.length, 0);
  }
  assert.equal(genel, 2);
});

test("4 E7.1: sayfadaki data-ekran=\"yakinda\" bölümü cms.js ile aynı başlık ve metin (TR + EN); eski iki metin yok", () => {
  for (const [p, i] of [["blog-otomatik.html", 0], ["en/blog-autopilot.html", 1]]) {
    const h = oku(p), b = h.slice(h.indexOf('<section data-ekran="yakinda"'), h.indexOf("</section>", h.indexOf('<section data-ekran="yakinda"')));
    assert.ok(b.includes('<h2 id="h-yakinda" tabindex="-1">' + YAK_B[i] + "</h2>"), p);
    assert.ok(b.includes("<p>" + YAK_M[i] + "</p>"), p);
    assert.doesNotMatch(h, /Bu bölüm yakında|Bu bölüm henüz açılmadı|This section is coming soon|This section hasn’t opened yet/, p);
  }
  assert.ok(JS.includes("L('" + YAK_B[0] + "','" + YAK_B[1] + "')") && JS.includes("L('" + YAK_M[0] + "','" + YAK_M[1] + "')"));
  assert.doesNotMatch(JS, /cms-yakinda|Automatic blog posts to your website open soon\.'\)\)/);
});

test("5 G7.3: iskelet kit ck-iskelet — bölüm başlığı + 3 satır, aria-hidden; 300 ms sonra; durum #cms-durum'da (busy bölgenin dışında)", () => {
  const c = yukle();
  c.api.istek = () => new Promise(() => {});
  c.yukle(false);
  assert.equal(c.GV.getAttribute("aria-busy"), "true");
  assert.equal(c.GV.childNodes.length, 0, "300 ms'den önce çizim yok");
  const z = c.zaman.find((x) => x.ms === 300); assert.ok(z); z.f();
  const i = c.GV.childNodes[0];
  assert.equal(i.className, "cms-iskelet");
  assert.equal(i.getAttribute("aria-hidden"), "true");
  assert.deepEqual(i.childNodes.map((x) => x.className), ["ck-iskelet ck-iskelet--baslik ck-iskelet--w40", "ck-iskelet ck-iskelet--satir", "ck-iskelet ck-iskelet--satir ck-iskelet--w80", "ck-iskelet ck-iskelet--satir ck-iskelet--w60"]);
  assert.equal(c.DURUM.textContent, "Yükleniyor…");
  assert.doesNotMatch(JS, /cms-isk-ozet|cms-isk-kart|isk-sat o/);
});

/* tas2-otoblog: soluk site kartı ve satırların yerini okunur örnek yazı aldı; çağrı kartı örneğin üstüne binmiyor, ondan önce geliyor.
   Kilit dizeleri, PRO_CAGRI, kardeşlik, [inert] ve "Örnek önizleme" etiketi aynı */
test("6 A6.1 / G6.2: kilit — kardeş ck-kilit-kart ck-durum--kilit + ck-kilitli > (etiket + [inert] örnek yazı ve hafta); dizeler ve PRO_CAGRI bayt bayt aynı; veri geri gelir", () => {
  for (const en of [false, true]) {
    const c = yukle({ en });
    c.KN()["5"] = { m: "not", tur: "", bag: null, t: T0 };
    hazirla(c, { lim: { kilit: true, sites: 0 } });
    const K = c.Kal();
    assert.equal(K.duzen, "kilit");
    const s = KAPI(c);
    assert.equal(s.tagName, "SECTION");
    assert.equal(s.className, "cms-kilit-alan cms-kilit-alan--ornekli");
    assert.equal(s.getAttribute("aria-labelledby"), "cms-kilit-b");
    assert.equal(s.childNodes.length, 2);
    /* inceleme #1: kart .ck-kilitli'nin kardeşi (içinde değil): panel.js .ck-kilitli içini birincil adayı saymaz, çağrı amber kalır */
    const [kart, kl] = s.childNodes;
    assert.equal(kl.className, "ck-kilitli cms-kilit-onizleme");
    assert.equal(kl.childNodes.length, 2);
    const [et, on] = kl.childNodes;
    /* inceleme #8: görünür "Örnek önizleme" etiketi (inert dışında, soluk değil; aria-hidden) */
    assert.deepEqual([et.tagName, et.className, et.textContent, et.getAttribute("aria-hidden")], ["P", "cms-kilit-etiket", en ? "Sample preview" : "Örnek önizleme", "true"]);
    assert.equal(kart.sinifli("ck-kilitli").length, 0);
    assert.equal(on.className, "cms-kilit-ornek");
    assert.ok(on.hasAttribute("inert"), "örnek inert: Tab ile girilmez, okunmaz");
    assert.equal(on.sinifli("to-kagit").length, 1, "örnek yazı, ilk kullanımdaki kâğıtla aynı");
    assert.ok(on.sinifli("to-kagit")[0].hasAttribute("data-ornek"));
    assert.equal(on.sinifli("to-sonra")[0].childNodes.length, 2, "haftanın iki sonraki yazısı");
    assert.ok(on.textContent.includes(en ? "Sample Coffee" : "Örnek Kahve"));
    assert.equal(on.tumu((x) => /^(A|BUTTON|INPUT)$/.test(x.tagName)).length, 0, "örnekte eylem yok");
    assert.equal(on.sinifli("ty-ornek-ad").length, 0, "etiket bir kez: 'Örnek önizleme'");
    assert.equal(kart.className, "ck-kilit-kart ck-durum ck-durum--kilit cms-kilit-kart");
    assert.deepEqual(kart.childNodes.map((x) => x.className), ["ck-durum__ikon", "ck-durum__baslik", "ck-durum__metin", "ck-durum__eylem"]);
    assert.equal(kart.childNodes[1].tagName, "H2");
    assert.equal(kart.childNodes[1].getAttribute("id"), "cms-kilit-b");
    assert.equal(kart.childNodes[1].textContent, KILIT_B[en ? 1 : 0]);
    assert.equal(kart.childNodes[2].textContent, KILIT_M[en ? 1 : 0]);
    const d = dugmeler(kart);
    assert.equal(d.length, 1);
    assert.deepEqual([d[0].tagName, d[0].className, d[0].textContent, d[0].getAttribute("href")], ["A", "btn btn-ink", en ? PRO_EN : PRO_TR, en ? "/en/pricing#pl-pro" : "/fiyatlar#pl-pro"]);
    /* çizim süresince veri örnekti; sonra gerçek veri ve kart notları yerinde */
    assert.equal(c.Veri().sites.length, 0);
    assert.equal(c.Veri().limits.kilit, true);
    assert.deepEqual(Object.keys(c.KN()), ["5"]);
    /* örnekte site kartı yok: gerçek site kartı aramaları ve elle yazı sayacı karışmaz */
    assert.equal(on.sinifli("cms-site").length, 0);
  }
  /* PRO_CAGRI tanımı ve kilit dizeleri değişmedi (studyo-fiyat-uyum de denetler) */
  assert.ok(JS.includes("var PRO_CAGRI=L('Pro’ya geç · 3.299 TL/ay, KDV dahil','Upgrade to Pro · $79/mo, VAT included');"));
  assert.ok(govde("kilitKutu").includes("L('" + KILIT_B[0] + "','" + KILIT_B[1] + "')"));
  assert.ok(govde("kilitKutu").includes("L('" + KILIT_M[0] + "','" + KILIT_M[1] + "')"));
  assert.ok(govde("kilitKutu").includes("el('a','btn btn-ink',PRO_CAGRI,{href:PLANLAR+'#pl-pro','data-birincil-yedek':''})"));
});

test("6b kilit + bağlı site (plan düştü): örnek yok, kart tek başına (ck-kilitli değil: çağrı birincil adayı); site kartı altta", () => {
  const c = yukle();
  hazirla(c, { sites: [{ id: 1, platform: "wordpress", provider: "wordpress", label: "Kuzey Blog", base_url: "https://blog.kuzey.com", hint: "x7Qa", state: "duraklatildi", last_error: "plan_required", per_week: 2, days: [2, 4], hour: 10, lang: "tr", length: "medium", tone: "samimi", next_run_at: null }], lim: { kilit: true, sites: 0, used: 1 } });
  const s = KAPI(c);
  assert.equal(s.className, "cms-kilit-alan cms-kilit-alan--yalniz");
  assert.equal(s.childNodes.length, 1);
  assert.equal(s.childNodes[0].className, "ck-kilit-kart ck-durum ck-durum--kilit cms-kilit-kart");
  assert.equal(c.GV.tumu((x) => x.hasAttribute("inert")).length, 0);
  assert.equal(c.GV.sinifli("cms-site").length, 1);
  assert.equal(c.GV.sinifli("cms-site")[0].getAttribute("data-site"), "1");
});

test("7 G9.6 + EK: Planlar bağlantısı en az --ck-hit; kurulum formu açıkken boş durum kartı gizli, Vazgeç ile geri gelir (odak platform kartında)", () => {
  assert.equal(kural(".bo-sayfa .cms-kilit>.bag"), "min-height:var(--ck-hit)");
  const c = yukle();
  const K = hazirla(c);
  assert.equal(K.duzen, "bos");
  assert.equal(K.bos, KAPI(c));
  assert.equal(K.bos.hidden, false);
  c.formAc(WP);
  assert.equal(K.bos.hidden, true, "form açıkken kart gizli");
  assert.equal(c.document.activeElement, c.Akis().h3, "odak form başlığında");
  /* Değiştir: ızgara yeniden açılır, form yerinde; kart gizli kalır */
  K.plSecili.dugme(/Değiştir/).click();
  assert.equal(K.bos.hidden, true);
  /* Vazgeç: form kapanır, kart geri gelir, odak seçilen platform kartında */
  const vz = c.Akis().fr.dugme(/^Vazgeç$/);
  vz.click();
  assert.equal(c.Akis(), null);
  assert.equal(K.bos.hidden, false);
  assert.equal(c.document.activeElement, kart(K, "wordpress"));
  /* sayfa baştan çizilirken açık form taşınır: kart yine gizli */
  c.formAc(WP); c.ciz();
  assert.equal(c.Kal().bos.hidden, true);
  assert.ok(c.Kal().bos.parentNode === c.Kal().sahne);
  /* site / kilit düzeninde boş kart yok */
  const c2 = yukle(); hazirla(c2, { lim: { kilit: true, sites: 0 } }); assert.equal(c2.Kal().bos, null);
});

test("8 kapsam: yeni CSS .bo-sayfa altında, amber / !important yok; kit sınıfları bilesenler.css'te; eski kilit/iskelet kuralları kalktı; innerHTML / satır içi stil yok", () => {
  const i = SB.indexOf("/* --- obux10 A6.1"), j = SB.indexOf("/* --- kapalı / yakında / hata");
  assert.ok(i > 0 && j > i);
  const blok = SB.slice(i, j);
  for (const r of blok.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter((x) => /\{/.test(x) && !/^\s*@media/.test(x))) for (const x of r.split("{")[0].split(",")) assert.match(x.trim(), /^\.bo-sayfa /, r);
  assert.doesNotMatch(blok.replace(/\/\*[\s\S]*?\*\//g, ""), /--accent|--ck-brand|amber|!important|position:absolute/);
  assert.match(blok, /\.bo-sayfa \.cms-kilit-kart \.ck-durum__ikon\{background:var\(--ck-surface-3\);color:var\(--ink2\)\}/, "kilit ikonu nötr (O3 tek amber)");
  /* inceleme #2: çağrı kartın içinde kalır (satır kırılır); #8: dar ekranda kart önizleme genişliğinde, etiket amber değil */
  assert.equal(kural(".bo-sayfa .cms-kilit-kart .ck-durum__eylem>.btn"), "max-width:100%;white-space:normal;text-align:center");
  assert.ok(SB.includes("@media (max-width:520px){.bo-sayfa .cms-kilit-alan--ornekli>.cms-kilit-kart{width:calc(100% - 2 * var(--s2))}}"));
  assert.ok(SB.includes("@media (max-width:360px){.bo-sayfa .cms-kilit-onizleme{padding:var(--s2)}.bo-sayfa .cms-kilit-kart{padding:var(--s5) var(--s3)}}"));
  assert.equal(kural(".bo-sayfa .cms-kilit-etiket"), "margin:0;font:var(--t-12-k);color:var(--ink3)");
  for (const k of ["ck-kilitli", "ck-kilit-kart", "ck-durum--kilit", "ck-durum--hata", "ck-durum--izin", "ck-durum__ikon", "ck-durum__baslik", "ck-durum__metin", "ck-durum__eylem", "ck-durum__kod", "ck-iskelet", "ck-iskelet--baslik", "ck-iskelet--satir", "ck-iskelet--w40", "ck-iskelet--w60", "ck-iskelet--w80"])
    assert.ok(KIT.includes("." + k + " ") || KIT.includes("." + k + "{") || KIT.includes("." + k + ","), k);
  const CC = oku("assets/cms.css");
  assert.doesNotMatch(SB + CC, /cms-plan-kilit|cms-isk-ozet|cms-isk-kart|cms-yakinda/);
  assert.match(CC, /\n\.cms-iskelet\{display:grid;gap:var\(--s2\)\}/);
  for (const ad of ["yukle", "durumKutu", "durumIkon", "kilitKutu", "kilitOrnek", "hataSade", "plGorunum"]) assert.doesNotMatch(govde(ad).replace(/\/\*[\s\S]*?\*\//g, ""), /innerHTML|\.style\b|style=|insertAdjacentHTML/, ad);
  assert.doesNotMatch(JS.replace(/\/\*[\s\S]*?\*\//g, ""), /\.innerHTML\s*=/);
});

test("9 değişmeyenler: HATA metinleri, kabuk hata bölümü (Yeniden dene), kapalı bölümü; DUVAR/kilit dizeleri; Viral/kilitliMi yok", () => {
  for (const [p, en] of [["blog-otomatik.html", false], ["en/blog-autopilot.html", true]]) {
    const h = oku(p), b = h.slice(h.indexOf('<section data-ekran="hata"'), h.indexOf("</section>", h.indexOf('<section data-ekran="hata"')));
    assert.ok(b.includes(en ? "Try again" : "Yeniden dene") || b.includes("hata-tekrar"), p);
    assert.ok(b.includes('<p class="kod" id="hata-kod"></p>'), p);
  }
  assert.ok(JS.includes("server:['Sunucuda bir sorun oldu. Biraz sonra yeniden dene.','Something went wrong on our side. Try again shortly.']"));
  assert.ok(JS.includes("network:['Sunucuya ulaşılamadı. Bağlantını kontrol edip yeniden dene.','Couldn’t reach the server. Check your connection and retry.']"));
  assert.ok(JS.includes("var PLAN_KILIT_AKTIF=['Planında otomatik blog yok; bu siteye yeni yazı hazırlanmaz ve site sıradaki yazı zamanında duraklatılır. Devam etmek için Pro’ya yükselt.'"));
  assert.doesNotMatch(JS, /kilitliMi|viral/i);
});

test("10 ?v: cms.js f35, cms.css f21 (Otomatik blog TR + EN), studyo-blog.css f49 (Blog + Otomatik blog TR + EN); eski f33 / f20 / f47 ve öncesi hiçbir HTML'de yok; pinler", () => {
  const html = [];
  (function gez(u) { for (const a of readdirSync(u)) { const x = new URL(a, u); if (statSync(x).isDirectory()) { if (!/^(assets|kit|_)/.test(a)) gez(new URL(a + "/", u)); } else if (a.endsWith(".html")) html.push(x); } })(S);
  let js = 0, cc = 0, sb = 0;
  for (const u of html) {
    const h = readFileSync(u, "utf8");
    assert.doesNotMatch(h, /\/assets\/cms\.js\?v=f(2\d|3[0-3])"|\/assets\/cms\.css\?v=f(1\d|20)"|\/assets\/studyo-blog\.css\?v=f(3\d|4[0-7])"/, String(u));
    js += (h.match(/\/assets\/cms\.js\?v=f48"/g) || []).length; cc += (h.match(/\/assets\/cms\.css\?v=f24"/g) || []).length; sb += (h.match(/\/assets\/studyo-blog\.css\?v=f58"/g) || []).length;
  }
  assert.deepEqual([js, cc, sb], [2, 2, 4]);
  for (const p of ["blog-otomatik.html", "en/blog-autopilot.html"]) assert.ok(oku(p).includes('<script src="/assets/cms.js?v=f48" defer></script>'), p);
  const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
  assert.match(read("./hak-yonetici-istemci.test.mjs"), /"cms\.js": \["f48", "f47", "f46", "f45", "f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34", "f33", "f32", /);
  assert.match(read("./studyo-deneme-kilit.test.mjs"), /"cms\.js": "f48"[\s\S]*"cms\.css": "f24"[\s\S]*"studyo-blog\.css": "f58"/);
});
