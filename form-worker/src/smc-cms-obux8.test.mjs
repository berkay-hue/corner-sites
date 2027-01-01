// node --test src/smc-cms-obux8.test.mjs — Otomatik blog obux8: kurulum 1. adım (platform seçimi, 1. adım formu, OAuth dönüşü)
// (obux YOL §obux8, §2 O3/O11/O13). assets/cms.js IIFE sarmalı atılarak vm'de (küçük sahte DOM, sahte api, kit ve pano; ağ yok) yüklenir.
// 1) A1.3 / G1.2 / E4.4: ızgarada yalnız bağlanabilen ve "Yakında" platformlar; ikas/Ticimax details "Platformun listede yok mu? (2)"
//    içinde nedenleri ve ILETISIM bağlantısıyla; "Yakında" kartında rozeti tekrar eden cümle yok; kart 64 px / 16 px / ad 14/600.
// 2) N5: API istemcisi isteyen OAuth (secret ya da Client ID alanı) kartı "Mağaza panelinde API istemcisi oluşturarak bağlan".
// 3) A2.3 / G2.1 (O3 tek amber): seçili kart ve gün çipi nötr, kurulum notu kit ck-uyari, "Nereden bulurum?" etiketin yanında nötr düğme.
// 4) A2.2 / G2.2a: "1 Bağlantı · 2 Takvim ve ton" (aria-current="step"); adım değişince form başlığı odakta, tek duyuru; OAuth'ta satır yok.
// 5) A2.4: probe auth → gizli alan, not_found/ssrf → adres alanı aria-invalid + kısa metin + odak; düzeltince işaret kalkar.
// 6) G2.7: form açıkken ızgara "WordPress · Değiştir" satırına iner; Değiştir ızgarayı açar, odak seçili kartta, form yerinde.
// 7) A2.1: redirect_uri (https, OAuth) varsa salt okunur adres + Kopyala (pano + CK toast "Adres kopyalandı."); yoksa kutu yok.
// 8) E4.5: ?cms=denied kendi cümlesi; öteki kodlar hataMetni metni + ayrı satırda "Kod: …". 9) E4.7 bağlandı cümlesi (iki yer).
// ?v (byux12a #1212 sonrası tabana alındı): cms.js f30, studyo-blog.css f42. 10) CSS kapsamı (.bo-sayfa, amber yok, kit sınıfları var), değişmeyenler, ?v pinleri.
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

/* ---- küçük sahte DOM (obux7 ile aynı; input/change olayı, value, readOnly, select eklendi) ---- */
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
  vm.runInNewContext(GOVDE + "\n;this.kur=function(v){veri=v;hataYardim={}};this.Kal=function(){return K};this.Akis=function(){return akis};", ctx);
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
const ad = (x) => x.tagName.toLowerCase() + (x.className ? "." + x.className.split(" ").join(".") : "");
/* kural gövdesi: seçici satırının { } içi */
/* tas2-otoblog: platform seçimi kutu ızgarasından kutusuz satırlara indi, kuralları tasarim-otoblog.css'te */
const TO = oku("assets/tasarim-otoblog.css");
const kuralTo = (sec) => { const i = TO.indexOf(sec + "{"); assert.ok(i >= 0, sec); return TO.slice(i + sec.length + 1, TO.indexOf("}", i)); };
const kural = (sec) => { const i = SB.indexOf(sec + "{"); assert.ok(i >= 0, sec); return SB.slice(i + sec.length + 1, SB.indexOf("}", i)); };

const doldur = (a, v = { url: "https://blog.kuzey.com", text: "deniz", secret: "abcd efgh ijkl mnop" }) => a.alanlar.forEach((x) => { x.g.value = v[x.f.type] || "x"; });
const PROBE_OK = { _s: 200, ok: true, account: { name: "Kuzey Blog", url: "https://blog.kuzey.com" }, options: {} };

test("1 A1.3 / G1.2 / E4.4: ızgarada desteklenmeyen yok; 'Platformun listede yok mu? (2)' nedenler + iletişim; 'Yakında' rozetli, tekrar cümlesi yok", () => {
  for (const en of [false, true]) {
    const c = yukle({ en }), K = hazirla(c);
    const kartlar = K.platform.childNodes;
    assert.deepEqual(kartlar.map((x) => x.childNodes[0].textContent.replace(/(Yakında|Soon)$/, "")), ["WordPress", "Ghost", "Cloudflare Pages", "IdeaSoft", "WordPress.com"]);
    assert.equal(K.platform.sinifli("cms-pl-gri").length, 0, "desteklenmeyen kart ızgarada yok");
    assert.ok(!/ikas|Ticimax/.test(K.platform.textContent));
    const y = K.platform.sinifli("cms-pl-kapali")[0];
    assert.deepEqual(y.childNodes.map(ad), ["div.cms-pl-bas"], "Yakında kartında rozeti tekrar eden cümle yok");
    assert.equal(y.sinifli("rozet")[0].textContent, en ? "Soon" : "Yakında");
    /* details: özet sayılı, nedenler, ILETISIM */
    const d = K.plYok;
    assert.equal(d.localName, "details"); assert.equal(d.hidden, false);
    assert.equal(d.childNodes[0].localName, "summary");
    assert.equal(d.childNodes[0].textContent, en ? "Don’t see your platform? (2)" : "Platformun listede yok mu? (2)");
    assert.deepEqual(d.etiketli("li").map((x) => x.textContent), en
      ? ["ikas: The ikas Admin API has no blog endpoint.", "Ticimax: Ticimax SOAP services have no blog operation."]
      : ["ikas: ikas Admin API'de blog uç noktası yok.", "Ticimax: Ticimax SOAP servislerinde blog işlemi yok."]);
    const a = d.etiketli("a")[0];
    assert.equal(a.getAttribute("href"), en ? "https://socialmediacorner.co/en/contact#form" : "https://socialmediacorner.co/iletisim#form");
    assert.ok(JS.includes("var ILETISIM=EN?'https://socialmediacorner.co/en/contact#form':'https://socialmediacorner.co/iletisim#form';"), "bağlantı var olan sabitten");
    assert.equal(d.etiketli("p")[0].textContent, en ? "Using another platform? Let us know." : "Başka bir platform kullanıyorsan bize yaz.");
  }
  /* sunucu nedeni metin ya da başka kodsa (not_ready değil) kartta kalır; desteklenmeyen yoksa details gizli ve boş */
  const c = yukle(), K = hazirla(c, { providers: [WP, { ...WPCOM, reason: "Yakında WordPress.com uygulaması onaylanınca açılır." }], unsupported: [] });
  assert.equal(K.platform.sinifli("cms-pl-kapali")[0].etiketli("p")[0].textContent, "Yakında WordPress.com uygulaması onaylanınca açılır.");
  assert.equal(K.plYok.hidden, true); assert.equal(K.plYok.childNodes.length, 0);
  const c2 = yukle(), K2 = hazirla(c2, { providers: [WP, { ...WPCOM, reason: "" }] });
  assert.equal(K2.platform.sinifli("cms-pl-kapali")[0].etiketli("p").length, 0, "boş neden de yazılmaz");
  /* CSS: tas2-otoblog satırı ≥ 56 px, tam genişlik (kutu değil); ad 14/600 (13 px ezmesi ve dar ekran 44 px kuralı kalktı) */
  assert.match(kuralTo("#icerik .cms-pl"), /width:100%;min-height:56px;padding:var\(--s2\) 0;/);
  assert.ok(!SB.includes(".bo-sayfa .cms-pl{"), "eski kutu kuralı kalktı");
  assert.equal(kural(".bo-sayfa .cms-pl-ad"), "font:var(--w-600) var(--ck-fs-14)/var(--ck-lh-14) var(--govde)");
  assert.ok(!SB.includes(".bo-sayfa .cms-pl{min-height:44px}") && !SB.includes(".bo-sayfa .cms-pl-ad{font:var(--w-600) var(--ck-fs-13)"));
  assert.match(kural(".bo-sayfa .cms .ince"), /font-size:var\(--ck-fs-13\).*color:var\(--ck-mute\)/, "alt satır 13 px --ck-mute");
});

test("2 N5: API istemcisi isteyen OAuth kartı 'API istemcisi oluşturarak bağlan'; giriş OAuth'u, anahtar ve Cloudflare aynı", () => {
  for (const en of [false, true]) {
    const c = yukle({ en });
    hazirla(c);
    const alt = (p) => c.plAltMetin(p);
    assert.equal(alt(IDEA), en ? "Connect by creating an API client in your store panel" : "Mağaza panelinde API istemcisi oluşturarak bağlan");
    assert.equal(alt({ ...IDEA, fields: [alan("store", "url"), alan("client_id", "text")] }), alt(IDEA), "yalnız Client ID de yeter");
    assert.equal(alt({ ...WPCOM, ready: true }), en ? "Connect by signing in" : "Hesabınla giriş yaparak bağlan");
    assert.equal(alt(WP), en ? "Connect with your key" : "Anahtarınla bağlan");
    assert.equal(alt(CF), en ? "Connect through its GitHub repo" : "Bağlı GitHub deposuyla bağlan");
    assert.equal(kart(c.Kal(), "ideasoft").childNodes[1].textContent, alt(IDEA));
  }
});

test("3 A2.3 / G2.1 (O3): kurulum notu ck-uyari; 'Nereden bulurum?' etiketin yanında nötr açma düğmesi; seçili kart ve gün çipi nötr (amber yok)", () => {
  const c = yukle(), K = hazirla(c);
  c.formAc(WP);
  const fr = K.form.childNodes[0];
  const nb = fr.sinifli("cms-notlar")[0];
  assert.equal(nb.className, "ck-uyari cms-notlar");
  assert.deepEqual(nb.childNodes.map(ad), ["div.ck-uyari__govde"]);
  assert.deepEqual(nb.childNodes[0].childNodes.map((x) => [ad(x), x.textContent]), [["p.ck-uyari__metin", "WordPress 5.6+ gerekir."]]);
  assert.equal(fr.sinifli("bildirim", "cms-notlar").length, 0);
  /* her alan: etiket satırı (label + düğme), girdi, hata, kapalı yardım paneli; details yok */
  const al = fr.sinifli("cms-alan");
  assert.equal(al.length, 3);
  for (const k of al) {
    assert.deepEqual(k.childNodes.map(ad), ["div.cms-alan-bas", "input.kutu", "p.alan-hata", "div.cms-yardim"]);
    const [lb, b] = k.childNodes[0].childNodes;
    assert.equal(lb.localName, "label"); assert.equal(b.className, "btn btn-metin btn-kucuk cms-yardim-ac", "SMC btn-* düğmesi"); assert.equal(b.getAttribute("type"), "button");
    assert.equal(b.textContent, "Nereden bulurum?");
    const pn = k.childNodes[3];
    assert.equal(b.getAttribute("aria-controls"), pn.getAttribute("id")); assert.equal(pn.hidden, true); assert.equal(b.getAttribute("aria-expanded"), "false");
    b.click(); assert.equal(pn.hidden, false); assert.equal(b.getAttribute("aria-expanded"), "true");
    assert.deepEqual(pn.etiketli("li").map((x) => x.textContent), ["Panel > Ayarlar", "Anahtar oluştur"]);
    b.click(); assert.equal(pn.hidden, true); assert.equal(b.getAttribute("aria-expanded"), "false");
    assert.equal(k.etiketli("details").length, 0);
  }
  const ce = yukle({ en: true }); hazirla(ce); ce.formAc(WP);
  assert.equal(ce.Kal().form.sinifli("cms-yardim-ac")[0].textContent, "Where do I find this?");
  /* CSS: nötr; amber belirteci yok */
  assert.equal(kuralTo('#icerik .cms-pl-sec[aria-pressed="true"]'), "box-shadow:inset 3px 0 0 var(--ink);padding-inline-start:var(--s3)");
  assert.doesNotMatch(TO + SB.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter((x) => x.includes("cms-pl")).join("\n"), /--accent/, "platform satırında amber yok");
  assert.equal(kural(".bo-sayfa .cms-ayar .secim-sira .secim input:checked+label"), "border-color:var(--ink);background:var(--ck-surface-3);box-shadow:inset 0 0 0 1px var(--ink);color:var(--ink)");
  /* btn-metin + btn-kucuk görünümü bu sayfada ezilir (0,4,0 > .bo-sayfa .btn.btn-kucuk ve .btn.btn-metin:hover): bağlantı gibi, zeminsiz */
  const ya = kural(".bo-sayfa .btn.btn-metin.cms-yardim-ac");
  assert.match(ya, /min-height:var\(--hedef\);margin-block:var\(--hedef-pay\);padding:0;border:0;.*background:none;color:var\(--ink2\);.*text-decoration:underline/, "nötr, altı çizili; hedef ≥ 24 / dokunmatik 44");
  assert.ok(SB.includes("{.bo-sayfa .btn.btn-metin.cms-yardim-ac:hover{background:none;color:var(--ink)}}"), "fare üstünde zemin yok, metin koyulaşır");
  assert.ok(!SB.includes(".bo-sayfa .cms-yardim-ac{"), "eski düğme seçicisi kalmadı");
  assert.match(oku("assets/cms.css"), /@media \(forced-colors:active\)\{\n  \.cms-pl-sec\[aria-pressed="true"\]\{outline:2px solid Highlight\}/, "forced-colors Highlight kenarı korunur");
});

test("4 A2.2 / G2.2a (O11): '1 Bağlantı · 2 Takvim ve ton' aria-current; adım 2'de başlık odakta + tek duyuru; Bilgileri değiştir → 1; OAuth'ta satır yok", async () => {
  for (const en of [false, true]) {
    const c = yukle({ en }), K = hazirla(c);
    c.formAc(WP);
    const a = c.Akis(), fr = K.form.childNodes[0];
    const ol = fr.childNodes[1];
    assert.equal(ad(ol), "ol.cms-adimlar.cms-adimlar--form");
    assert.equal(ol.getAttribute("aria-label"), en ? "Connection steps" : "Bağlanma adımları");
    assert.deepEqual(ol.childNodes.map((l) => [l.textContent, l.getAttribute("aria-current")]), en ? [["1Connection", "step"], ["2Schedule and tone", null]] : [["1Bağlantı", "step"], ["2Takvim ve ton", null]]);
    assert.ok(ol.childNodes.every((l) => l.childNodes[0].getAttribute("aria-hidden") === "true"), "numara ol'un kendi sırasını tekrar okutmaz");
    assert.equal(c.document.activeElement, a.h3, "form açılınca başlık odakta");
    doldur(a); c.yanit = () => PROBE_OK;
    c.probe(a.bb); await bosalt();
    assert.deepEqual(ol.childNodes.map((l) => l.getAttribute("aria-current")), [null, "step"]);
    assert.equal(c.document.activeElement, a.h3, "adım değişince form başlığı odakta");
    assert.equal(a.h3.getAttribute("tabindex"), "-1");
    const d = c.zaman.filter((z) => z.ms === 50); assert.equal(d.length, 1, "tek duyuru"); d[0].f();
    assert.equal(c.DURUM.textContent, en ? "Connection works. Step 2: Schedule and tone." : "Bağlantı çalışıyor. 2. adım: Takvim ve ton.");
    a.adim2.dugme(en ? /^Change details$/ : /^Bilgileri değiştir$/).click();
    assert.deepEqual(ol.childNodes.map((l) => l.getAttribute("aria-current")), ["step", null]);
    assert.equal(c.document.activeElement, a.alanlar[0].g);
  }
  const c = yukle(), K = hazirla(c);
  c.formAc(IDEA);
  assert.equal(K.form.sinifli("cms-adimlar--form").length, 0, "OAuth tek ekran: adım satırı yok");
  /* inceleme: 360 px ve altında satır sararsa bağlayıcı çizgi gizli */
  assert.match(SB, /@media \(max-width:360px\)\{\n  \.bo-sayfa \.cms-adimlar--form>li\+li::before\{display:none\}\n  \.bo-sayfa \.cms-adimlar\.cms-adimlar--form\{column-gap:var\(--s4\)\}\n\}/);
  assert.ok(SB.includes(".bo-sayfa .cms-adimlar.cms-adimlar--form{display:flex;"), "boş durumun üç adımlık grid'inden ayrı görünüm");
  assert.match(kural('.bo-sayfa .cms-adimlar--form>[aria-current="step"]>.cms-adim-no'), /background:var\(--ink\)/);
});

test("5 A2.4: probe auth → gizli alan, not_found / ssrf → adres alanı (aria-invalid + kısa metin + odak); başka kodda işaret yok; düzeltince kalkar", async () => {
  /* WordPress'te kullanıcı adı alanı da var: auth metni kullanıcı adını da söyler (işaret yine yalnız gizli alanda) */
  const durumlar = [["auth", "secret", "Kabul edilmedi. Kullanıcı adını kontrol et, şifreyi yeniden kopyalayıp yapıştır.", "Not accepted. Check the username, then copy and paste the password again."],
    ["not_found", "url", "Bu adreste site bulunamadı.", "No site was found at this address."], ["ssrf", "url", "Herkese açık bir https adresi gir.", "Enter a public https address."]];
  for (const en of [false, true]) for (const [kod, tur, tr, enm] of durumlar) {
    const c = yukle({ en }), K = hazirla(c);
    c.formAc(WP); const a = c.Akis(); doldur(a);
    c.yanit = () => ({ _s: 400, ok: false, error: kod });
    c.probe(a.bb); await bosalt();
    const hedef = a.alanlar.find((x) => x.f.type === tur);
    assert.equal(hedef.g.getAttribute("aria-invalid"), "true", kod);
    assert.equal(hedef.h.textContent, en ? enm : tr);
    assert.equal(hedef.g.getAttribute("aria-describedby"), hedef.h.getAttribute("id"));
    assert.equal(c.document.activeElement, hedef.g, "odak işaretli alanda");
    for (const x of a.alanlar) if (x !== hedef) assert.equal(x.g.getAttribute("aria-invalid"), null, x.f.key);
    assert.ok(a.fnot.textContent.length > 0, "formun üstündeki tam hata metni kalır"); assert.equal(a.fnot.getAttribute("role"), "alert");
    hedef.g.ates("input");
    assert.equal(hedef.g.getAttribute("aria-invalid"), null); assert.equal(hedef.h.textContent, "");
    void K;
  }
  /* kullanıcı adı alanı olmayan sağlayıcıda (Ghost) kısa metin */
  for (const en of [false, true]) {
    const c = yukle({ en }); hazirla(c); c.formAc(GHOST); const a = c.Akis(); doldur(a);
    c.yanit = () => ({ _s: 400, ok: false, error: "auth" });
    c.probe(a.bb); await bosalt();
    const g = a.alanlar.find((x) => x.f.type === "secret");
    assert.equal(g.h.textContent, en ? "Not accepted. Copy and paste it again." : "Kabul edilmedi. Yeniden kopyalayıp yapıştır.");
  }
  for (const kod of ["rate", "forbidden", "server"]) {
    const c = yukle(); hazirla(c); c.formAc(WP); const a = c.Akis(); doldur(a);
    c.yanit = () => ({ _s: kod === "rate" ? 429 : 400, ok: false, error: kod });
    c.probe(a.bb); await bosalt();
    assert.ok(a.alanlar.every((x) => x.g.getAttribute("aria-invalid") === null), kod);
  }
  /* odakta da hata kenarı (studyo.css odak kenarı amber) */
  assert.equal(kural('.bo-sayfa .cms-form .alan-k [aria-invalid="true"]:focus-visible'), "border-color:var(--danger)");
});

test("6 G2.7: form açıkken ızgara 'WordPress · Değiştir' satırına iner; Değiştir ızgarayı açar (form yerinde, odak seçili kartta); Vazgeç ve sınır", () => {
  for (const en of [false, true]) {
    const c = yukle({ en }), K = hazirla(c);
    assert.deepEqual([K.platform.hidden, K.plYok.hidden, K.plSecili.hidden], [false, false, true]);
    c.formAc(WP);
    assert.deepEqual([K.platform.hidden, K.plYok.hidden, K.plSecili.hidden], [true, true, false]);
    assert.equal(K.plSecili.textContent, en ? "WordPress·Change" : "WordPress·Değiştir");
    assert.equal(K.plSecili.childNodes[1].getAttribute("aria-hidden"), "true", "ayraç okunmaz");
    const b = K.plSecili.childNodes[2];
    assert.equal(b.className, "btn btn-metin btn-kucuk cms-pl-degis"); assert.equal(b.getAttribute("aria-label"), en ? "Change platform" : "Platformu değiştir");
    b.click();
    assert.deepEqual([K.platform.hidden, K.plYok.hidden, K.plSecili.hidden], [false, false, true]);
    assert.equal(c.document.activeElement, kart(K, "wordpress"), "odak seçili kartta");
    assert.equal(K.form.childNodes.length, 1, "form yerinde");
    kart(K, "wordpress").click();
    assert.deepEqual([K.platform.hidden, K.plSecili.hidden], [true, false], "aynı kart: form kalır, ızgara yine iner");
    assert.equal(c.document.activeElement, c.Akis().h3);
    b.click(); kart(K, "ghost").click();
    assert.equal(c.Akis().p.id, "ghost"); assert.equal(K.plSecili.childNodes[0].textContent, "Ghost"); assert.equal(K.platform.hidden, true);
    K.form.dugme(en ? /^Cancel$/ : /^Vazgeç$/).click();
    assert.deepEqual([K.platform.hidden, K.plYok.hidden, K.plSecili.hidden, K.form.childNodes.length], [false, false, true, 0]);
    assert.equal(c.document.activeElement, kart(K, "ghost"), "Vazgeç odağı karta verir");
  }
  /* sınır doluyken (site düzeni) ızgara, açılır satır ve tek satır gizli */
  const c = yukle(), K = hazirla(c, { sites: [{ id: 1, platform: "wordpress", provider: "wordpress", label: "Kuzey", base_url: "https://k.com", state: "aktif", per_week: 1, days: [2], hour: 10, next_run_at: null }] });
  assert.deepEqual([K.platform.hidden, K.plYok.hidden, K.plSecili.hidden], [true, true, true]);
});

test("7 A2.1: OAuth + https redirect_uri → salt okunur adres + Kopyala (pano + 'Adres kopyalandı.'); alan yoksa kutu yok; pano yoksa seçip söyler", async () => {
  for (const en of [false, true]) {
    const c = yukle({ en }), K = hazirla(c);
    c.formAc(IDEA);
    const fr = K.form.childNodes[0], kutu = fr.sinifli("cms-geri-adres")[0];
    assert.ok(kutu, "kutu var");
    assert.equal(fr.childNodes.indexOf(kutu), fr.childNodes.indexOf(fr.sinifli("cms-notlar")[0]) + 1, "notun hemen altında");
    const [lb, sira, ip] = kutu.childNodes, i = sira.childNodes[0], b = sira.childNodes[1];
    assert.equal(lb.textContent, en ? "Redirect (callback) URL" : "Yönlendirme (callback) adresi");
    assert.equal(lb.getAttribute("for"), i.getAttribute("id"));
    assert.equal(i.value, REDIR); assert.ok(i.hasAttribute("readonly")); assert.equal(i.getAttribute("aria-describedby"), ip.getAttribute("id"));
    assert.equal(ip.textContent, en ? "Paste it into the redirect URL field of your API entry." : "API kaydındaki yönlendirme adresi alanına yapıştır.");
    assert.equal(b.textContent, en ? "Copy" : "Kopyala"); assert.equal(b.getAttribute("type"), "button"); assert.equal(b.className, "btn btn-cizgi btn-kucuk");
    b.click(); await bosalt(); await bosalt();
    assert.deepEqual(c.yazilan, [REDIR]);
    assert.deepEqual(c.toastlar.map((t) => [t.metin, t.tur]), [[en ? "Address copied." : "Adres kopyalandı.", "basari"]]);
  }
  /* pano reddederse ya da yoksa: adres seçili, bilgi toast'u */
  for (const pano of ["red", "yok"]) {
    const c = yukle({ pano }), K = hazirla(c); c.formAc(IDEA);
    const i = K.form.sinifli("cms-geri-adres")[0].childNodes[1].childNodes[0];
    K.form.sinifli("cms-geri-adres")[0].childNodes[1].childNodes[1].click(); await bosalt(); await bosalt();
    assert.ok(i.secildi, pano); assert.deepEqual(c.toastlar.map((t) => t.tur), ["bilgi"]);
    assert.equal(c.toastlar[0].metin, "Kopyalanamadı; adres seçili, kendin kopyalayabilirsin.");
  }
  /* alan yok / https değil / anahtarlı sağlayıcı → kutu yok */
  for (const p of [{ ...IDEA, redirect_uri: undefined }, { ...IDEA, redirect_uri: "http://api.socialmediacorner.co/x" }, { ...IDEA, redirect_uri: "javascript:alert(1)" }, { ...WP, redirect_uri: REDIR }]) {
    const c = yukle(), K = hazirla(c, { providers: [p] }); c.formAc(p);
    assert.equal(K.form.sinifli("cms-geri-adres").length, 0, String(p.redirect_uri) + " " + p.id);
  }
});

test("8 E4.5: ?cms=denied kendi cümlesi (kodsuz); öteki kodlar 'tamamlanamadı' + hataMetni metni, kod ayrı satırda; adres temizlenir", () => {
  const c = yukle(), ce = yukle({ en: true });
  assert.deepEqual({ ...c.donusMetni("denied") }, { m: "İzin verilmedi; bağlanmak için onay ekranında İzin ver’e bas.", tur: "uyari", kod: "" });
  assert.deepEqual({ ...ce.donusMetni("denied") }, { m: "Permission wasn’t granted; to connect, press Allow on the approval screen.", tur: "uyari", kod: "" });
  assert.deepEqual({ ...c.donusMetni("not_found") }, { m: "Site bağlantısı tamamlanamadı. Site ya da API adresi bulunamadı. Adresi kontrol et.", tur: "uyari", kod: "not_found" });
  assert.deepEqual({ ...ce.donusMetni("auth") }, { m: "The site connection couldn’t be completed. The key or user details were not accepted. Copy them again and retry.", tur: "uyari", kod: "auth" });
  assert.deepEqual({ ...c.donusMetni("xyz") }, { m: "Site bağlantısı tamamlanamadı. Bir sorun oldu. Biraz sonra yeniden dene.", tur: "uyari", kod: "xyz" });
  assert.equal(c.donusMetni("<b>x</b>").kod, "", "güvensiz kod yazılmaz");
  /* inceleme: dönüşte not_ready "bölüm yakında açılıyor" demez (bölüm açık; W anahtarı çözemedi): genel metin, kod ayrı satırda */
  assert.deepEqual({ ...c.donusMetni("not_ready") }, { m: "Site bağlantısı tamamlanamadı. Bir sorun oldu. Biraz sonra yeniden dene.", tur: "uyari", kod: "not_ready" });
  assert.deepEqual({ ...ce.donusMetni("not_ready") }, { m: "The site connection couldn’t be completed. Something went wrong. Try again shortly.", tur: "uyari", kod: "not_ready" });
  assert.ok(!/\(Kod:|\(Code:/.test(c.donusMetni("xyz").m), "metinde satır içi kod yok");
  for (const [arama, beklenen, kod] of [["?cms=denied", "İzin verilmedi; bağlanmak için onay ekranında İzin ver’e bas.", null], ["?cms=auth&a=1", "Site bağlantısı tamamlanamadı. Anahtar ya da kullanıcı bilgisi kabul edilmedi. Yeniden kopyalayıp dene.", "Kod: auth"]]) {
    const x = yukle({ arama });
    x.donusNotu();
    assert.deepEqual(x.bildirimler, [[beklenen, "uyari"]]);
    const kp = x.NOT.childNodes[1];
    if (kod) { assert.equal(ad(kp), "p.ck-durum__kod"); assert.equal(kp.textContent, kod); } else assert.equal(kp, undefined);
    assert.ok(!/cms=/.test(x.location.search), "adresten silinir");
  }
  const e = yukle({ en: true, arama: "?cms=server" }); e.donusNotu();
  assert.equal(e.NOT.childNodes[1].textContent, "Code: server");
  assert.equal(kural(".bo-sayfa #not>.ck-durum__kod"), "flex:1 1 100%;max-width:none", "kod ayrı satırda (paragraf okuma genişliği tam satırı kısaltmaz)");
});

test("9 E4.7: bağlandı cümlesi (OAuth dönüşü ve bilet) 'bir gün önce hazırlanır; önizleyip onaylayabilirsin'", async () => {
  const c = yukle({ arama: "?cms=ok" }); c.donusNotu();
  assert.deepEqual(c.bildirimler, [["Siten bağlandı. İlk yazı, planladığın saatten bir gün önce hazırlanır; önizleyip onaylayabilirsin.", "ok"]]);
  const e = yukle({ en: true }); assert.equal(e.BAGLANDI(), "Your site is connected. The first post is prepared a day before the time you picked; you can preview and approve it.");
  assert.ok(!JS.includes("İlk yazı planladığın gün ve saatte hazırlanır"), "eski çelişen cümle kalmadı");
  assert.match(govde("biletBitir"), /if\(j\._s===200\)\{api\.bildir\(BAGLANDI\(\),'ok'\);return\}/);
  const b = yukle(); b.api.cmsBilet = "bilet123"; b.yanit = () => ({ _s: 200, ok: true });
  await b.biletBitir(); assert.deepEqual(b.bildirimler, [[c.BAGLANDI(), "ok"]]);
});

test("10 CSS kapsamı ve kit: obux8 kuralları .bo-sayfa altında, amber belirteci ve !important yok; kullanılan kit sınıfları kitte var", () => {
  const satirlar = SB.split("\n");
  let say = 0;
  for (let i = 0; i < satirlar.length; i++) {
    if (!/obux8/.test(satirlar[i])) continue;
    for (let j = i + 1; j < satirlar.length && !/^\s*\/\*/.test(satirlar[j]); j++) {
      const l = satirlar[j].trim();
      if (!l.includes("{") || l.startsWith("@")) continue; /* yorum devamı, kapanış ve @media satırı */
      say++;
      for (const sec of l.split("{")[0].split(/,(?![^(]*\))/)) assert.match(sec.trim(), /^\.bo-sayfa /, l);
      assert.doesNotMatch(l, /--accent|--ck-brand|!important/, l);
    }
  }
  assert.ok(say >= 30, "obux8 kuralı: " + say);
  for (const k of ["ck-uyari", "ck-uyari__govde", "ck-uyari__metin", "ck-durum__kod"]) assert.match(KIT, new RegExp("\\." + k + " \\{"), k);
  /* satır içi stil ve HTML dizesi yok */
  for (const f of ["donusMetni", "donusNotu", "plYokCiz", "plGorunum", "plSeciliCiz", "platformCiz0", "yardimCiz", "alanCiz", "adimSatir", "geriAdresKutu", "kopyala", "formAc", "alanIsaretle"]) assert.doesNotMatch(govde(f), /innerHTML|insertAdjacentHTML|\.style\.|style=/, f);
});

test("11 değişmeyenler: PRO_CAGRI, kilit kutusu ve plan cümlesi aynen; ayarBlok'a dokunulmadı; hak/fiyat dizeleri cms.js'te aynı", () => {
  assert.ok(JS.includes("var PRO_CAGRI=L('Pro’ya geç · 3.299 TL/ay, KDV dahil','Upgrade to Pro · $79/mo, VAT included');"));
  assert.ok(govde("kilitKutu").includes("'Web sitene bağlan, blog yazıları planladığın gün ve saatte otomatik hazırlanıp gönderilsin. Pro planda 1 site bağlar, haftada 3 yazıya kadar seçersin; ek site için bizimle iletişime geç.'"));
  assert.ok(govde("ozetCiz0").includes("L('Planında '+siteSayisi(lim.sites)+' bağlanabilir. Ek site için ','Your plan includes '+siteSayisi(lim.sites)+'. Need more sites? ')"));
  assert.ok(!/obux8/.test(govde("ayarBlok")), "adım 2 ayar bloğu obux9'un");
  /* obux9 sayacı canlı bölgeden çıkardı (alanın açıklamasına bağlı) */
  assert.ok(govde("ayarBlok").includes("var bsay=el('span','sayac',null,{id:bid+'-s'})"), "sayaç obux9'da canlı bölge değil");
});

test("12 ?v: cms.js f35 (2 sayfa), studyo-blog.css f49 (4 sayfa), cms.css f21; eski cms.js f29 ve studyo-blog.css f43 ve öncesi hiçbir HTML'de yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  let js = 0, cc = 0, sb = 0;
  for (const p of html) {
    const h = oku(p);
    assert.doesNotMatch(h, /\/assets\/cms\.js\?v=f(19|2[0-9])"/, p);
    assert.doesNotMatch(h, /\/assets\/studyo-blog\.css\?v=f(1[0-9]|2[0-9]|3[0-9]|4[0-3])"/, p);
    js += (h.match(/\/assets\/cms\.js\?v=f48"/g) || []).length;
    cc += (h.match(/\/assets\/cms\.css\?v=f24"/g) || []).length;
    sb += (h.match(/\/assets\/studyo-blog\.css\?v=f58"/g) || []).length;
  }
  assert.deepEqual([js, cc, sb], [2, 2, 4]);
  for (const p of ["blog-otomatik.html", "en/blog-autopilot.html"]) assert.ok(oku(p).includes('<script src="/assets/cms.js?v=f48" defer></script>'), p);
  for (const p of ["blog.html", "en/blog.html", "blog-otomatik.html", "en/blog-autopilot.html"]) assert.ok(oku(p).includes('<link rel="stylesheet" href="/assets/studyo-blog.css?v=f58">'), p);
  assert.match(readFileSync(new URL("./hak-yonetici-istemci.test.mjs", import.meta.url), "utf8"), /"cms\.js": \["f48", "f47", "f46", "f45", "f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34", "f33", "f32", /);
  assert.match(readFileSync(new URL("./studyo-deneme-kilit.test.mjs", import.meta.url), "utf8"), /"cms\.js": "f48"[\s\S]*"studyo-blog\.css": "f58"/);
});

test("13 inceleme: form açıkken sayfa baştan çizilince (düzen değişti) form girilenlerle yerinde kalır; aynı kart formu açar; kilitte ve sınır doluyken kapanır", () => {
  const SITE = { id: 1, platform: "wordpress", provider: "wordpress", label: "Kuzey", base_url: "https://k.com", state: "aktif", per_week: 1, days: [2], hour: 10, next_run_at: null };
  for (const en of [false, true]) {
    const c = yukle({ en }), K0 = hazirla(c, { lim: { sites: 2 }, sites: [SITE] });
    c.formAc(WP); const a = c.Akis(); doldur(a);
    const fr = K0.form.childNodes[0];
    /* bağlı site kaldırıldı: düzen site → bos, ciz() */
    c.kur({ providers: [WP, GHOST, CF, IDEA, WPCOM], unsupported: UNSUP, sites: [], posts: [], limits: { sites: 2, used: 0, per_week_max: 3, kilit: false, sinirsiz: false }, quota: { lb_used: 0, lb_limit: 20, lb_ek: 0, sinirsiz: false } });
    c.ciz();
    const K = c.Kal();
    assert.equal(c.Akis(), a, "akış sürer");
    assert.equal(K.form.childNodes[0], fr, "aynı form yeni kapta");
    assert.equal(a.alanlar[0].g.value, "https://blog.kuzey.com", "girilenler kaybolmaz");
    assert.deepEqual([K.platform.hidden, K.plSecili.hidden], [true, false]);
    assert.equal(K.plSecili.childNodes[0].textContent, "WordPress");
    assert.equal(kart(K, "wordpress").getAttribute("aria-pressed"), "true");
    /* Değiştir → aynı kart: ızgara iner, odak form başlığında (BODY'ye düşmez) */
    K.plSecili.childNodes[2].click(); kart(K, "wordpress").click();
    assert.deepEqual([K.platform.hidden, K.plSecili.hidden], [true, false]);
    assert.equal(c.document.activeElement, a.h3);
  }
  /* kaba bağlı olmayan eski akış (savunma): aynı karta tıklamak formu yeniden kurar */
  const c2 = yukle(), K2 = hazirla(c2); c2.formAc(WP);
  const eski = c2.Akis(); K2.form.removeChild(K2.form.childNodes[0]);
  kart(K2, "wordpress").click();
  assert.notEqual(c2.Akis(), eski); assert.equal(K2.form.childNodes.length, 1); assert.equal(c2.document.activeElement, c2.Akis().h3);
  /* kilit düzeninde form kapanır */
  const c3 = yukle(); hazirla(c3); c3.formAc(WP);
  c3.kur({ providers: [WP], unsupported: [], sites: [], posts: [], limits: { sites: 0, used: 0, per_week_max: 0, kilit: true, sinirsiz: false }, quota: { lb_used: 0, lb_limit: 0, lb_ek: 0, sinirsiz: false } });
  c3.ciz(); assert.equal(c3.Akis(), null);
  /* sınır doluyken (site düzenine geçiş, 1/1) form kapanır */
  const c4 = yukle(); hazirla(c4); c4.formAc(WP);
  c4.kur({ providers: [WP], unsupported: [], sites: [SITE], posts: [], limits: { sites: 1, used: 1, per_week_max: 3, kilit: false, sinirsiz: false }, quota: { lb_used: 0, lb_limit: 20, lb_ek: 0, sinirsiz: false } });
  c4.ciz(); assert.equal(c4.Akis(), null); assert.equal(c4.Kal().form.childNodes.length, 0);
});

test("14 inceleme: 2. adıma geçince ilk denetim görünür alanın altındaysa ortaya kayar (odak başlıkta kalır); görünürse kaydırma yok", async () => {
  for (const [alt, beklenen] of [[900, { block: "center" }], [600, undefined]]) {
    const c = yukle(), K = hazirla(c); c.window.innerHeight = 844;
    c.formAc(WP); const a = c.Akis(); doldur(a); c.yanit = () => PROBE_OK;
    const eski = Dugum.prototype.getBoundingClientRect;
    Dugum.prototype.getBoundingClientRect = function () { return { top: alt - 44, bottom: alt }; };
    try { c.probe(a.bb); await bosalt(); } finally { if (eski) Dugum.prototype.getBoundingClientRect = eski; else delete Dugum.prototype.getBoundingClientRect; }
    const ik = a.adim2.tumu((e) => e.localName === "select" || e.localName === "input")[0];
    assert.ok(ik, "2. adımda denetim var");
    assert.deepEqual(ik.kaydi ? { ...ik.kaydi } : ik.kaydi, beklenen, String(alt));
    assert.equal(c.document.activeElement, a.h3, "odak başlıkta");
    void K;
  }
});
