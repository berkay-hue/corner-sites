// node --test src/smc-cms-obux9.test.mjs — Otomatik blog obux9: kurulum 2. adım (takvim, canlı özet, kısa form) (obux YOL §obux9, §2 O3/O9/O10/O11/O13).
// assets/cms.js IIFE sarmalı atılarak vm'de (küçük sahte DOM, sahte api; ağ yok) yüklenir; sunucu tarafı gerçek kodla (W nextRunAt, gerçek GET /app/cms).
// 1) A3.3 / A3.2(a) / G2.6: 2. adımda 1. adımın alanları, kurulum notu ve "yalnız okuma" notu gizli; tek bağlantı satırı ck-uyari--ok
//    ("Bağlantı çalışıyor. WordPress · blog… · kullanıcı"; gizli alan yazılmaz), Bilgileri değiştir __eylem içinde hayalet düğme, hepsini geri açar.
// 2) A3.2(b) / G2.2b / G2.3: takvim + Doğrudan yayınla + Kategori görünür; dil/uzunluk/ton/kısa bilgi/konular "Yazı tarzı (isteğe bağlı)" details,
//    özet satırı seçili değerler; hata tarz içindeyse açılır. Kategori ayrı başlıksız "Yazı ayarları"nda; form grup başlıkları 16/600 + ayraç.
// 3) A3.4 / G2.4: segmentler .cms-seg--2/--3 (≤ 520 px eşit sütun: Ton/Sıklık 2×2, Uzunluk 3, Dil 2), günler 7 sütun; seçili nötr (amber yok).
// 4) A3.1 / A3.5: ilk slot W nextRunAt ile birebir (gerçek fonksiyon içe aktarılır): 3 saat dilimi × 4 sıklık × 24 saat içi/dışı + 3 saat.
// 5) Canlı özet: ck-uyari, aria-live polite + aria-atomic, 300 ms gecikmeli tek yazım; hazırlanır / gönderilir (yayınlanır) ayrı; 24 saat içi
//    "birkaç dakika içinde"; "Ayda yaklaşık N yazı"; gün sayısı tutmazsa yol gösterir; OAuth'ta da. Kaydet sonucu aynı ayrımla.
// 6) G2.2d: ayak .cms-ayak dar ekranda yapışkan (alt çubuğun üstünde), birincil tam genişlik --ck-h-lg. 7) Sayaç canlı bölge değil.
// 8) obux2 sonraki işler: keep_until saatli son an (İstanbul), an geçince satır yok; IdeaSoft adresi dar ekranda kırılan salt okunur textarea.
// 9) Canlı biçim: gerçek GET /app/cms yanıtı (obux2 sunucusu) istemcide redirect_uri kutusunu ve saatli son anı çizer.
// 10) Kapsam: CSS .bo-sayfa altında, kit sınıfları belgelerde var, innerHTML/satır içi stil yok; değişmeyenler; ?v pinleri.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { createHash } from "node:crypto";
import vm from "node:vm";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };
const { nextRunAt } = await import("./cms.js");
const { platform } = await import("./platform.js");

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const JS = oku("assets/cms.js");
const SB = oku("assets/studyo-blog.css");
const CC = oku("assets/cms.css");
const KIT = readFileSync(new URL("../../kit/panel/bilesenler.css", import.meta.url), "utf8");
const KITMD = readFileSync(new URL("../../kit/panel/bilesenler.md", import.meta.url), "utf8");
const GOVDE = JS.slice(JS.indexOf("(function(){\n'use strict';") + "(function(){\n'use strict';".length, JS.lastIndexOf("})();"));
const govde = (ad) => { const i = JS.indexOf("function " + ad + "("); assert.ok(i >= 0, ad); const j = JS.indexOf("\nfunction ", i + 1); return JS.slice(i, j < 0 ? JS.length : j); };

/* sabit zaman: 25 Aralık 2026 Cuma 14:00 İstanbul (11:00 UTC) */
const T0 = Date.UTC(2026, 11, 25, 11, 0, 0);
function sahteDate(t0) { const D = class extends Date { static now() { return t0; } }; return D; }
const sql = (ms) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");

/* ---- küçük sahte DOM (obux7 ile aynı; input/change olayı, value, readOnly, select eklendi) ---- */
class Dugum {
  constructor(tag, text) { this.tagName = tag ? tag.toUpperCase() : "#text"; this.localName = tag || "#text"; this.childNodes = []; this.at = {}; this.className = ""; this._t = text == null ? "" : String(text); this.hidden = false; this.parentNode = null; this.dinle = {}; this.isConnected = true; this.value = ""; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.childNodes.push(c); return c; }
  insertBefore(c, ref) { c.parentNode = this; const i = this.childNodes.indexOf(ref); if (i < 0) this.childNodes.push(c); else this.childNodes.splice(i, 0, c); return c; }
  removeChild(c) { this.childNodes = this.childNodes.filter((x) => x !== c); c.parentNode = null; return c; }
  get firstChild() { return this.childNodes[0] || null; }
  get id() { return this.at.id; }
  setAttribute(k, v) { this.at[k] = String(v); if (k === "hidden") this.hidden = true; if (k === "value" && this.localName === "input") this.value = String(v); }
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
    const r = /^input\[name="([^"]+)"\]:checked$/.exec(sec); if (r) return this.tumu((e) => e.localName === "input" && e.at.name === r[1] && e.checked)[0] || null;
    return null; }
  querySelectorAll(sec) { const m = /^\.([\w-]+)$/.exec(sec); return m ? this.sinifli(m[1]) : []; }
  dugme(re) { return this.tumu((e) => (e.tagName === "BUTTON" || e.tagName === "A") && re.test(e.textContent))[0] || null; }
}
function yukle({ en = false, arama = "", pano = "ok" } = {}) {
  const GV = new Dugum("div"), DURUM = new Dugum("p"), NOT = new Dugum("div");
  const document = { documentElement: { getAttribute: (k) => (k === "lang" ? (en ? "en" : "tr") : null) }, createElement: (t) => { const x = new Dugum(t); x.ctx = ctx; return x; }, createTextNode: (t) => new Dugum(null, t), body: null, activeElement: null,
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
const kural = (sec, k = SB) => { const i = k.indexOf(sec + "{"); assert.ok(i >= 0, sec); return k.slice(i + sec.length + 1, k.indexOf("}", i)); };
const doldur = (a, v = { url: "https://blog.kuzey.com/", text: "deniz", secret: "abcd efgh ijkl mnop" }) => a.alanlar.forEach((x) => { x.g.value = v[x.f.type] || "x"; });
const PROBE_OK = { _s: 200, ok: true, account: { name: "Kuzey Blog", url: "https://blog.kuzey.com" }, options: { category: { label_tr: "Kategori", label_en: "Category", required: false, items: [{ id: "1", label: "Genel" }, { id: "5", label: "Finans" }] } } };
async function adim2(c, en = false) {
  const K = hazirla(c);
  c.formAc(WP); const a = c.Akis(); doldur(a); c.yanit = () => PROBE_OK;
  c.probe(a.bb); await bosalt();
  return { K, a, fr: K.form.childNodes[0] };
}
const ozetEl = (k) => k.sinifli("cms-takvim-ozet")[0];
const satirlar = (oz) => oz.childNodes[0].childNodes.map((p) => p.textContent);
/* İstanbul görünümü (testte ist() ile aynı biçimlendirici) */
const istF = (ms, en) => new Intl.DateTimeFormat(en ? "en-GB" : "tr-TR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" }).format(new Date(ms));
const msOf = (s) => Date.parse(s.replace(" ", "T") + "Z");

test("1 A3.3 / A3.2(a) / G2.6: 2. adımda 1. adım alanları, kurulum notu ve 'yalnız okuma' notu gizli; tek bağlantı satırı ck-uyari--ok; Bilgileri değiştir geri açar", async () => {
  for (const en of [false, true]) {
    const c = yukle({ en }), { a, fr } = await adim2(c, en);
    assert.equal(a.adim, "secim");
    assert.equal(a.akap.hidden, true, "alanlar gizli"); assert.equal(a.notlar.hidden, true, "kurulum notu gizli"); assert.equal(a.okuma.hidden, true, "A3.3 yalnız okuma notu gizli");
    assert.match(a.okuma.textContent, en ? /read-only check/ : /yalnız okuma denemesi/);
    assert.ok(a.alanlar.every((x) => !x.g.readOnly && !x.g.disabled && !(x.g.getAttribute("aria-describedby") || "").includes("kn")), "alanKilit kalktı: readOnly / kilit açıklaması yok");
    assert.equal(a.bb.hidden, true); assert.equal(a.bb.parentNode.hidden, true, "boş 1. adım ayağı boşluk bırakmaz");
    const hb = a.adim2.sinifli("cms-hesap")[0];
    assert.equal(hb.className, "ck-uyari ck-uyari--ok cms-hesap");
    assert.deepEqual(hb.childNodes.map(ad), ["div.ck-uyari__govde", "div.ck-uyari__eylem"]);
    assert.equal(hb.childNodes[0].textContent, en ? "Connection works. WordPress · blog.kuzey.com · deniz" : "Bağlantı çalışıyor. WordPress · blog.kuzey.com · deniz");
    assert.doesNotMatch(hb.textContent, /abcd/, "gizli alan yazılmaz");
    const b = hb.childNodes[1].childNodes[0];
    assert.equal(b.className, "btn btn-hafif btn-kucuk", "hayalet düğme (SMC btn-*)"); assert.equal(b.getAttribute("type"), "button");
    assert.equal(b.textContent, en ? "Change details" : "Bilgileri değiştir");
    assert.equal(a.adim2.sinifli("bildirim-ok").length, 0, "eski bildirim kutusu yok");
    b.click();
    assert.equal(a.adim, "giris");
    assert.deepEqual([a.akap.hidden, a.notlar.hidden, a.okuma.hidden, a.bb.hidden, a.bb.parentNode.hidden, a.adim2.hidden], [false, false, false, false, false, true]);
    assert.equal(a.alanlar[1].g.value, "deniz", "girilenler yerinde");
    assert.equal(c.document.activeElement, a.alanlar[0].g);
  }
  /* bağlantı satırı: adres yoksa hesabın adresi, metin alanı yoksa hesap adı; Ghost (adres + anahtar) */
  const c = yukle(); hazirla(c); c.formAc(GHOST); const a = c.Akis();
  a.alanlar[0].g.value = "https://ghost.kuzey.com/blog/"; a.alanlar[1].g.value = "gizli:anahtar";
  assert.equal(c.baglantiOzet(a, { name: "Kuzey Ghost", url: "https://x.com" }), "Ghost · ghost.kuzey.com/blog · Kuzey Ghost");
  a.alanlar[0].g.value = "";
  assert.equal(c.baglantiOzet(a, { url: "https://hesap.kuzey.com" }), "Ghost · hesap.kuzey.com");
  assert.ok(!JS.includes("function alanKilit("), "eski alan kilidi kalktı");
  /* CSS: gizli öğeler grid/flex ile görünmez; bağlantı satırı sarar, düğme kit eylem boşluğunu almaz */
  assert.ok(CC.includes(".cms-alanlar[hidden],.cms-notlar[hidden],.cms-form>.ipucu[hidden],.cms-form>.eylemler[hidden]{display:none}"));
  assert.equal(kural(".cms-hesap", CC), "flex-wrap:wrap;align-items:center;row-gap:var(--s1)");
  /* inceleme #6: alta inen hayalet düğmenin yazısı bağlantı metniyle hizalı; aynı satırda aradaki boşluk korunur */
  assert.equal(kural(".cms-hesap>.ck-uyari__govde", CC), "flex:1 1 14rem;margin-inline-end:var(--s3)");
  assert.equal(kural(".cms-hesap>.ck-uyari__eylem", CC), "margin-top:0;margin-inline-start:calc(0px - var(--s3))");
  assert.match(oku("assets/bilesenler.css"), /\.btn-kucuk\{min-height:var\(--dokunma\);padding:0 var\(--s3\)/, "kaydırma düğmenin iç boşluğu kadar");
  /* obux12: taban kural flex kalır; ızgara yalnız ≤ 520 px medya kuralında (düğme ve "Bağlantı çalışıyor." üst satırda) */
  assert.doesNotMatch(CC, /^\.cms-hesap\{display:grid/m);
});

test("2 A3.2(b) / G2.2b / G2.3: takvim, Doğrudan yayınla, Kategori görünür; dil/uzunluk/ton/kısa bilgi/konular 'Yazı tarzı (isteğe bağlı)' içinde, özet satırı canlı", async () => {
  for (const en of [false, true]) {
    const c = yukle({ en }), { a } = await adim2(c, en);
    const k = a.adim2, ayk = k.sinifli("cms-ayar-k")[0];
    /* "Seçimler" başlığı yok; Kategori "Yazı ayarları" grubunun başında */
    assert.deepEqual(ayk.childNodes.map(ad), ["h4.cms-h4", "div.cms-secimler", "div.cms-ayar"]);
    assert.equal(ayk.childNodes[0].textContent, en ? "Post settings" : "Yazı ayarları");
    assert.equal(k.etiketli("h4").length, 1, "Seçimler başlığı kalktı");
    assert.ok(!JS.includes("L('Seçimler','Choices')"));
    const ayar = a.ayar.kok;
    assert.deepEqual(ayar.childNodes.map(ad), ["div.alan-k", "fieldset.secim-grup", "fieldset.secim-grup.cms-gunler", "div.alan-k.cms-saat-k", "div.onay-k", "details.cms-tarz"]);
    const tarz = ayar.childNodes[5];
    assert.equal(a.ayar.tarz, tarz);
    assert.equal(tarz.open, undefined, "kapalı başlar");
    const sm = tarz.childNodes[0];
    assert.equal(sm.localName, "summary");
    assert.equal(sm.childNodes[0].textContent, en ? "Writing style (optional)" : "Yazı tarzı (isteğe bağlı)");
    const toz = sm.sinifli("cms-tarz-ozet")[0];
    assert.equal(toz.textContent, en ? "English · Medium · Friendly" : "Türkçe · Orta · Samimi");
    const ic = tarz.childNodes[1];
    assert.deepEqual(ic.childNodes.map((x) => (x.localName === "fieldset" ? x.childNodes[0].textContent : x.etiketli("label")[0].textContent.split(" (")[0])),
      en ? ["Post language", "Length", "Tone", "A short note about your site and readers", "Topics"] : ["Yazı dili", "Uzunluk", "Ton", "Siten ve okurun hakkında kısa bilgi", "Konular"]);
    /* değişince özet güncellenir (radyo değişimi kapsayıcıya kabarcıklanır; konu sayısı input'ta) */
    const r = (ad2, v) => ayar.tumu((e) => e.localName === "input" && e.at.type === "radio" && e.at.name && e.at.name.endsWith(ad2) && e.at.value === v)[0];
    for (const x of ayar.tumu((e) => e.localName === "input" && e.at.type === "radio" && e.at.name.endsWith("-ton"))) x.checked = false;
    r("-ton", "cesur").checked = true;
    ayar.ates("change");
    assert.equal(toz.textContent, en ? "English · Medium · Bold" : "Türkçe · Orta · Cesur");
    const ta = ic.childNodes[4].etiketli("textarea")[0];
    ta.value = "e-fatura\nnakit akışı"; ta.ates("input");
    assert.equal(toz.textContent, en ? "English · Medium · Bold · 2 topics" : "Türkçe · Orta · Cesur · 2 konu");
    /* hata tarz içindeyse açılır ve odak alanda */
    ta.value = Array.from({ length: 31 }, (_, i) => "k" + i).join("\n");
    const o = a.ayar.oku();
    assert.equal(o.ok, false); assert.equal(tarz.open, true); assert.equal(c.document.activeElement, ta);
  }
  /* inceleme #3 (YOL: kart değişmez): kart "Ayarları düzenle" formu ayarBlok'u seçeneksiz çağırır; açılır yok, alanlar eski düz sırada */
  const c = yukle(); hazirla(c);
  const S0 = { per_week: 2, days: [2, 4], hour: 9, lang: "en", length: "long", tone: "ogretici", brief: "B2B", topics: ["a", "b", "c"], auto_publish: 1 };
  const kb = c.ayarBlok(S0, "");
  assert.equal(kb.tarz, null);
  assert.equal(kb.kok.sinifli("cms-tarz").length, 0, "kart formunda Yazı tarzı açılırı yok");
  assert.deepEqual(kb.kok.childNodes.map(ad), ["div.alan-k", "fieldset.secim-grup", "fieldset.secim-grup.cms-gunler", "div.alan-k.cms-saat-k", "fieldset.secim-grup", "fieldset.secim-grup", "fieldset.secim-grup", "div.alan-k", "div.alan-k", "div.onay-k"]);
  assert.ok(JS.includes("duz.textContent='';var ab=ayarBlok(s,'');"), "kart çağrısı seçeneksiz");
  assert.equal((JS.match(/ayarBlok\(\{\},(?:''|str\(hesap\.name\)),\{tarz:true\}\)/g) || []).length, 2, "yalnız kurulum formları (2. adım ve OAuth) açılırlı");
  /* kart hatası açılırsız da odaklanır */
  kb.kok.tumu((e) => e.localName === "textarea")[1].value = Array.from({ length: 31 }, (_, i) => "k" + i).join("\n");
  assert.equal(kb.oku().ok, false);
  kb.kok.tumu((e) => e.localName === "textarea")[1].value = "a\nb\nc";
  /* kurulum formunda (tarz) aynı ayarlar değişmeden okunur, özet seçili değerler */
  const ab = c.ayarBlok(S0, "", { tarz: true });
  assert.equal(ab.tarz.childNodes[0].sinifli("cms-tarz-ozet")[0].textContent, "İngilizce · Uzun · Öğretici · 3 konu");
  for (const b of [ab, kb]) {
    const st = b.oku().settings;
    assert.equal(JSON.stringify([st.per_week, st.days, st.hour, st.lang, st.length, st.tone, st.brief, st.topics, st.auto_publish]), JSON.stringify([2, [2, 4], 9, "en", "long", "ogretici", "B2B", ["a", "b", "c"], true]));
  }
  /* G2.3 CSS: formdaki grup başlıkları 16/600 + ayraç + 24 px; kart formu ve önizleme başlığının .cms-h4 kuralı aynen */
  assert.equal(kural(".bo-sayfa .cms-form .cms-h4"), "padding-top:var(--s6);border-top:1px solid var(--line);font:var(--t-16-k);letter-spacing:0");
  assert.equal(kural(".bo-sayfa .cms-h4"), "margin:0;font:var(--w-600) var(--ck-fs-13)/var(--ck-lh-13) var(--govde);letter-spacing:0;color:var(--ink)");
  assert.equal(kural(".bo-sayfa .cms-tarz"), "border-top:1px solid var(--line)");
  assert.match(kural(".bo-sayfa .cms-tarz>summary"), /min-height:var\(--dokunma\);padding:var\(--s6\) var\(--s7\) 0 0;list-style:none/);
  assert.equal(kural(".bo-sayfa .cms-tarz-ad"), "font:var(--t-16-k);letter-spacing:0;color:var(--ink)");
  assert.match(kural(".bo-sayfa .cms-tarz-ozet"), /font-size:var\(--ck-fs-13\).*color:var\(--ck-mute\)/);
  assert.ok(SB.includes(".bo-sayfa .cms-tarz>summary:focus-visible{outline:var(--odak-kalin) solid var(--focus)"), "özet odak halkası");
  /* geniş ekranda günler ve saat yan yana; Günde 1'de saat tam satır */
  assert.ok(SB.includes(".bo-sayfa .cms-form .cms-ayar>.cms-gunler[hidden]+.cms-saat-k{grid-column:1/-1}"));
});

test("3 A3.4 / G2.4 (O3): segmentler .cms-seg--2/--3; ≤ 520 px eşit sütunlu ızgara (Ton 2×2, Uzunluk 3, günler 7); seçili segment nötr, amber yok", () => {
  const c = yukle(); hazirla(c);
  const ab = c.ayarBlok({}, "");
  const seg = ab.kok.tumu((e) => /\bsegment\b/.test(e.className));
  assert.deepEqual(seg.map((e) => [e.parentNode.childNodes[0].textContent, e.className, e.childNodes.length]), [
    ["Ne sıklıkla yazılsın?", "segment cms-siklik cms-seg cms-seg--2", 4], ["Yazı dili", "segment cms-seg cms-seg--2", 2], ["Uzunluk", "segment cms-seg cms-seg--3", 3], ["Ton", "segment cms-seg cms-seg--2", 4]]);
  /* sütun sayısı seçenek sayısını tam böler: tek başına kalan seçenek olmaz */
  for (const e of seg) { const n = /cms-seg--3/.test(e.className) ? 3 : 2; assert.equal(e.childNodes.length % n, 0, e.className); }
  const m = CC.slice(CC.indexOf("@media (max-width:520px){\n  .cms-seg{"));
  assert.ok(m.startsWith("@media (max-width:520px){\n  .cms-seg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}\n  .cms-seg--3{grid-template-columns:repeat(3,minmax(0,1fr))}"));
  assert.ok(m.includes(".cms-ayar .secim-sira{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:var(--s0)}"), "günler 7 sütun");
  /* inceleme #4: 375–389 px'te 7 sütun 42 px'e düşüyordu; 389 ve altında 4 sütun (iki satır), her gün ≥ 44 px */
  assert.ok(CC.includes("@media (max-width:389px){.cms-ayar .secim-sira{grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--s1)}}"), "dar ekranda 44 px'in altına inmez");
  assert.doesNotMatch(CC, /max-width:374px/);
  /* inceleme #7: kilitli seçenek dolgusuz (dolu hücre seçili sanılmaz); kesik kenar + üstü çizili */
  /* obux12: kesik kenar segmentte saydamdı; alan kenarı rengi (--edge) */
  assert.ok(CC.includes(".cms-siklik .secim input:disabled+label{border-color:var(--edge);background:transparent;border-style:dashed;color:var(--ink2);cursor:not-allowed;text-decoration:line-through}"));
  assert.doesNotMatch(CC, /\.cms-siklik\{display:flex\}/, "eski yalnız-sıklık kuralı kalktı");
  /* seçili: yüzey + 2 px --ink (1 px kenar + 1 px iç çizgi) + 600; amber belirteci yok; Doğrudan yayınla onay kutusu da nötr */
  assert.equal(kural(".bo-sayfa .cms-ayar .segment .secim input:checked+label"), "border-color:var(--ink);background:var(--surface);box-shadow:inset 0 0 0 1px var(--ink);color:var(--ink);font-weight:var(--w-600)");
  assert.equal(kural(".bo-sayfa .cms-ayar .onay input"), "accent-color:var(--ink)");
});

test("4 A3.1 / A3.5: ilk slot W nextRunAt ile birebir (gerçek fonksiyon): 3 saat dilimi × 4 sıklık × 24 saat içi / dışı × 3 saat", () => {
  const eskiTZ = process.env.TZ, VG = { 1: [2], 2: [2, 4], 3: [1, 3, 5], 7: [1, 2, 3, 4, 5, 6, 7] };
  try {
    for (const tz of ["Europe/Istanbul", "America/New_York", "Asia/Tokyo"]) {
      process.env.TZ = tz;
      const c = yukle();
      assert.ok(JS.includes("var VARSAYILAN_GUN={1:[2],2:[2,4],3:[1,3,5],7:[1,2,3,4,5,6,7]};"));
      for (const per of [1, 2, 3, 7]) for (const saat of [0, 10, 23]) {
        const kap = { ici: 0, disi: 0 };
        /* iki hafta boyunca her 37 dakikada bir "şimdi" (slot sınırları ve gece yarısı dahil) */
        for (let t = T0; t < T0 + 14 * 864e5; t += 37 * 60e3) {
          const w = nextRunAt(VG[per], saat, t), m = c.ilkSlot(VG[per], saat, t);
          assert.equal(m == null ? null : sql(m), w, `${tz} per=${per} saat=${saat} t=${sql(t)}`);
          const sat = c.ozetSatirlari({ per, days: VG[per], hour: saat, auto: false }, t);
          const ici = msOf(w) - t < 24 * 36e5;
          kap[ici ? "ici" : "disi"]++;
          assert.equal(sat[0], ici ? "İlk yazı birkaç dakika içinde hazırlanmaya başlar." : "İlk yazı hazırlanır: " + istF(msOf(w) - 24 * 36e5) + " (İstanbul).");
          assert.equal(sat[1], "Sitene taslak olarak gönderilir: " + istF(msOf(w)) + " (İstanbul).");
        }
        /* günde 1'de sıradaki slot hep 24 saatten yakın: "dışı" durumu yok (O9 doğru: her gün ilk tur hemen hazırlar) */
        assert.ok(kap.ici > 0 && (per === 7 ? kap.disi === 0 : kap.disi > 0), `${tz} per=${per} saat=${saat}: ${JSON.stringify(kap)}`);
      }
      /* geçersiz girdi W ile aynı: gün yok ya da saat tam sayı değil → null */
      for (const [g, s] of [[[], 10], [[1], 10.5], [[1], NaN]]) assert.equal(c.ilkSlot(g, s, T0), nextRunAt(g, s, T0));
    }
  } finally { if (eskiTZ === undefined) delete process.env.TZ; else process.env.TZ = eskiTZ; }
  /* sınır: tam 24 saat sonrası slot "içi" değil (hazırlık anı şimdi = cron bu turda hazırlar → birkaç dakika) */
  const c = yukle(), w = msOf(nextRunAt([5], 14, T0));
  assert.equal(w - T0, 7 * 864e5, "Cuma 14:00'te Cuma 14:00 bir hafta sonra");
  assert.equal(c.ilkYaziSatirlari(T0 + 864e5, false, T0)[0], "İlk yazı birkaç dakika içinde hazırlanmaya başlar.");
  assert.equal(c.ilkYaziSatirlari(T0 + 864e5 + 60e3, false, T0)[0], "İlk yazı hazırlanır: " + istF(T0 + 60e3) + " (İstanbul).");
  /* A3.5: ayda yaklaşık N (haftalık × 52 / 12) */
  assert.deepEqual([1, 2, 3, 7].map((n) => c.aydaYazi(n)), ["Ayda yaklaşık 4 yazı.", "Ayda yaklaşık 9 yazı.", "Ayda yaklaşık 13 yazı.", "Ayda yaklaşık 30 yazı."]);
  const e = yukle({ en: true });
  assert.deepEqual([1, 7].map((n) => e.aydaYazi(n)), ["About 4 posts a month.", "About 30 posts a month."]);
  /* tek saat kaynağı: ist() (Europe/Istanbul) ve IST_MS; kalan hakla karşılaştırma yok (B3) */
  for (const f of ["ilkSlot", "ilkYaziSatirlari", "ozetSatirlari", "ozetKur", "aydaYazi"]) assert.doesNotMatch(govde(f), /DateTimeFormat|toLocale|getHours|getDay\(|lb_|quota|kalan|hak/, f);
});

test("5 A3.1 / G2.2c (O9, O11): canlı özet 'Kaydet ve bağla'nın üstünde; ck-uyari + aria-live polite + atomic; 300 ms gecikmeli tek yazım; kip, 24 saat, gün eksikliği", async () => {
  for (const en of [false, true]) {
    const c = yukle({ en }), { a } = await adim2(c, en);
    const k = a.adim2, son = k.childNodes.slice(-2);
    assert.deepEqual(son.map(ad), ["div.ck-uyari.cms-takvim-ozet", "div.eylemler.cms-ayak"], "özet birincil düğmenin hemen üstünde");
    const oz = son[0];
    assert.deepEqual([oz.getAttribute("aria-live"), oz.getAttribute("aria-atomic"), oz.getAttribute("role")], ["polite", "true", null]);
    assert.ok(/(^|\n)Türler: varsayılan \(bilgi, nötr\)/.test(KITMD) && KIT.includes(".ck-uyari__metin"), "kit ck-uyari (nötr bilgi)");
    /* varsayılan: Haftada 1, Salı 10:00 → T0 (Cuma) sonrası ilk Salı 29 Aralık 10:00; hazırlanır 28 Aralık 10:00 */
    const w = msOf(nextRunAt([2], 10, T0));
    assert.deepEqual(satirlar(oz), en
      ? [`First post prepared: ${istF(w - 864e5, true)} (Istanbul).`, `Sent to your site as a draft: ${istF(w, true)} (Istanbul).`, "About 4 posts a month."]
      : [`İlk yazı hazırlanır: ${istF(w - 864e5)} (İstanbul).`, `Sitene taslak olarak gönderilir: ${istF(w)} (İstanbul).`, "Ayda yaklaşık 4 yazı."]);
    assert.equal(satirlar(oz)[1], en ? "Sent to your site as a draft: 29 December at 10:00 (Istanbul)." : "Sitene taslak olarak gönderilir: 29 Aralık 10:00 (İstanbul).");
    /* Doğrudan yayınla + Cuma 15:00 (24 saat içi) — üç değişiklik, tek gecikmeli yazım */
    const ayar = a.ayar.kok, z0 = c.zaman.length;
    a.ayar.oi.checked = true; ayar.ates("change");
    const gun = ayar.tumu((e) => e.localName === "input" && e.at.type === "checkbox" && e.at.value);
    gun.forEach((g) => { g.checked = g.at.value === "5"; }); ayar.ates("change");
    const ss = ayar.sinifli("cms-saat")[0]; ss.value = "15"; ayar.ates("change");
    const yeni = c.zaman.slice(z0);
    assert.deepEqual(yeni.map((z) => z.ms), [300, 300, 300], "her değişiklik 300 ms erteler");
    assert.equal(satirlar(oz)[1], en ? "Sent to your site as a draft: 29 December at 10:00 (Istanbul)." : "Sitene taslak olarak gönderilir: 29 Aralık 10:00 (İstanbul).", "gecikme dolmadan yazılmaz");
    yeni[2].f();
    assert.deepEqual(satirlar(oz), en
      ? ["The first post starts being prepared within a few minutes.", "Goes live on your site: 25 December at 15:00 (Istanbul).", "About 4 posts a month."]
      : ["İlk yazı birkaç dakika içinde hazırlanmaya başlar.", "Sitende yayınlanır: 25 Aralık 15:00 (İstanbul).", "Ayda yaklaşık 4 yazı."]);
    /* inceleme #2 (tek duyuru): takvim dışı değişiklik (ton, site adı) metni değiştirmez; bölgenin DOM'una dokunulmaz, ekran okuyucu yeniden okumaz */
    const g0 = oz.childNodes[0], z1 = c.zaman.length;
    for (const x of ayar.tumu((e) => e.localName === "input" && e.at.type === "radio" && e.at.name.endsWith("-ton"))) x.checked = x.at.value === "cesur";
    ayar.ates("change");
    c.zaman.slice(z1).forEach((z) => z.f());
    assert.equal(oz.childNodes.length, 1); assert.equal(oz.childNodes[0], g0, "aynı metinde düğüm yeniden yazılmaz");
    /* takvim değişince yeniden yazılır */
    const z2 = c.zaman.length; ss.value = "16"; ayar.ates("change"); c.zaman.slice(z2).forEach((z) => z.f());
    assert.notEqual(oz.childNodes[0], g0);
    assert.match(satirlar(oz)[1], /16:00/);
    ss.value = "15"; ayar.ates("change"); c.zaman.slice(-1)[0].f();
    /* gün sayısı sıklıkla tutmazsa yol gösterir */
    gun.forEach((g) => { g.checked = g.at.value === "1"; });
    const r2 = ayar.tumu((e) => e.localName === "input" && e.at.type === "radio" && e.at.name.endsWith("-pw"));
    r2.forEach((x) => { x.checked = x.at.value === "2"; });
    const o = a.ayar.anlik();
    assert.equal(JSON.stringify([o.per, o.days, o.hour, o.auto]), JSON.stringify([2, [1], 15, true]));
    assert.deepEqual([...c.ozetSatirlari(o, T0)], [en ? "Pick 2 days to see when the first post goes out." : "Haftada 2 yazı için 2 gün seçince ilk yazının tarihini burada görürsün."]);
    /* Günde 1: bütün günler (gün kutuları gizli) */
    r2.forEach((x) => { x.checked = x.at.value === "7"; });
    assert.equal(a.ayar.anlik().days.join(), "1,2,3,4,5,6,7");
  }
  /* OAuth formunda da birincilin üstünde (O11: varsayılanlar kaydetmeden önce özetlenir) */
  const c = yukle(), K = hazirla(c); c.formAc(IDEA);
  const fr = K.form.childNodes[0], i = fr.childNodes.findIndex((x) => /cms-takvim-ozet/.test(x.className));
  assert.ok(i > 0); assert.equal(ad(fr.childNodes[i + 1]), "div.eylemler.cms-ayak"); assert.match(fr.childNodes[i + 1].textContent, /IdeaSoft ile devam et/);
  /* canlı bölge sayısı: form içinde hata kutusu (alert) + özet; sayaç canlı değil */
  const { a } = await adim2(yukle());
  const canli = a.fr.tumu((x) => x.hasAttribute("aria-live") || x.getAttribute("role") === "alert" || x.getAttribute("role") === "status");
  assert.deepEqual(canli.map((x) => x.className), ["bildirim", "ck-uyari cms-takvim-ozet"]);
  /* CSS: özet 14 px, satır aralığı 4 px; boşken yer kaplamaz */
  assert.match(kural(".bo-sayfa .cms-takvim-ozet .ck-uyari__metin"), /font-size:var\(--ck-fs-14\)/);
  assert.equal(kural(".bo-sayfa .cms-takvim-ozet:empty"), "display:none");
});

test("6 (C:722) kaydet sonucu özetle aynı ayrım: '… bağlandı. İlk yazı hazırlanır: … Sitene taslak olarak gönderilir: …' (sunucunun next_run_at'ı)", async () => {
  for (const [en, oto, beklenen] of [
    [false, 0, "Kuzey Blog bağlandı. İlk yazı hazırlanır: 28 Aralık 10:00 (İstanbul). Sitene taslak olarak gönderilir: 29 Aralık 10:00 (İstanbul)."],
    [true, 1, "Kuzey Blog is connected. First post prepared: 28 December at 10:00 (Istanbul). Goes live on your site: 29 December at 10:00 (Istanbul)."]]) {
    const c = yukle({ en }), { a } = await adim2(c, en);
    a.ayar.oi.checked = !!oto;
    const site = { id: 9, platform: "wordpress", provider: "wordpress", label: "Kuzey Blog", state: "aktif", per_week: 1, days: [2], hour: 10, auto_publish: oto, next_run_at: nextRunAt([2], 10, T0) };
    c.yanit = (yol) => (yol === "/app/cms/connect" ? { _s: 200, ok: true, site } : { _s: 200, ok: true });
    c.kaydet(a.kb); await bosalt();
    assert.equal(c.Kal().not.textContent, beklenen);
  }
  assert.ok(!JS.includes("L('İlk yazı: ','First post: ')"), "eski tek tarihli sonuç kalktı");
});

test("7 G2.2d: ayak .cms-ayak dar ekranda yapışkan (alt sekme çubuğu + çerez bandı üstünde), çok satırlı alan odaktayken değil; birincil ≤ 520 tam genişlik --ck-h-lg", async () => {
  const { a } = await adim2(yukle());
  const ay = a.adim2.childNodes.at(-1);
  assert.equal(ay.className, "eylemler cms-ayak"); assert.equal(ay.childNodes[0], a.kb); assert.equal(a.kb.getAttribute("data-birincil-yedek"), "");
  const m = SB.slice(SB.indexOf("@media (max-width:860px){\n  .bo-sayfa .cms-form:not(:has(textarea:focus)) .cms-ayak{"));
  assert.ok(m.length > 0);
  assert.match(m, /^@media \(max-width:860px\)\{\n  \.bo-sayfa \.cms-form:not\(:has\(textarea:focus\)\) \.cms-ayak\{position:sticky;bottom:calc\(var\(--alt-bar\) \+ env\(safe-area-inset-bottom,0px\) \+ var\(--cerez-h,0px\)\);z-index:var\(--ck-z-ust\);[^}]*border-top:1px solid var\(--line\);background:var\(--surface\)\}/);
  assert.match(m, /html:has\(\.bo-sayfa \.cms-form \.cms-ayak\)\{scroll-padding-bottom:calc\(var\(--alt-bar\) \+ env\(safe-area-inset-bottom,0px\) \+ var\(--cerez-h,0px\) \+ var\(--ck-h-lg\) \+ var\(--s7\)\)\}/);
  assert.ok(SB.includes("@media (max-width:520px){\n  .bo-sayfa .cms-form .cms-ayak>.btn{flex:1 1 100%;min-height:var(--ck-h-lg);justify-content:center}"));
  assert.match(oku("../../kit/panel/tokens.css"), /--ck-h-lg: 48px/);
  assert.match(oku("assets/studyo.css"), /\.st-sekme\{position:fixed;left:0;right:0;bottom:0;[^}]*height:calc\(var\(--alt-bar\) \+ env\(safe-area-inset-bottom\)\)/, "alt çubuk boyu aynı belirteç");
});

test("8 sayaç canlı bölge değil (her tuşta okunmaz); kısa bilgi alanının açıklamasına bağlı", () => {
  const c = yukle(); hazirla(c);
  const ab = c.ayarBlok({ brief: "abc" }, "");
  const say = ab.kok.sinifli("sayac");
  assert.equal(say.length, 2);
  assert.ok(say.every((x) => !x.hasAttribute("aria-live")), "aria-live yok");
  const bt = ab.kok.tumu((e) => e.localName === "textarea")[0];
  assert.equal(say[0].textContent, "3 / 1000");
  assert.deepEqual(bt.getAttribute("aria-describedby").split(" "), [say[0].getAttribute("id").replace(/-s$/, "-i"), say[0].getAttribute("id")]);
});

test("9 obux2 sonraki işler: keep_until saatli son an (İstanbul), an geçince satır yok; IdeaSoft adresi salt okunur, dar ekranda kırılan textarea", () => {
  const site = { id: 1, platform: "wordpress", provider: "wordpress", label: "Kuzey Blog", state: "aktif", per_week: 1, days: [2], hour: 10, next_run_at: nextRunAt([2], 10, T0) };
  const p = (o) => ({ id: 1, cms_site_id: 1, title: "Gitmeyen yazı", state: "basarisiz", last_error: "timeout", created_at: sql(T0 - 864e5), has_content: true, ...o });
  for (const en of [false, true]) {
    const c = yukle({ en }); hazirla(c, { sites: [site] });
    const li = c.gonderilenOge(p({ keep_until: "2026-12-28 13:45:00" }));
    assert.equal(li.sinifli("cms-yazi-son")[0].textContent, en ? "Send again by: 28 December at 16:45 (Istanbul)" : "Tekrar göndermek için son an: 28 Aralık 16:45 (İstanbul)");
    assert.equal(c.gonderilenOge(p({ keep_until: sql(T0 - 60e3) })).sinifli("cms-yazi-son").length, 0, "an geçti");
    assert.equal(c.gonderilenOge(p({ keep_until: null })).sinifli("cms-yazi-son").length, 0, "alan yok");
    assert.equal(c.gonderilenOge(p({ state: "gonderildi", last_error: null, keep_until: "2026-12-28 13:45:00" })).sinifli("cms-yazi-son").length, 0, "tekrar gönderilemeyen satır");
  }
  assert.ok(!JS.includes("function gunAd("), "günlük biçimlendirici kalktı (tek saat kaynağı ist)");
  const c = yukle(); hazirla(c);
  const k = c.geriAdresKutu(IDEA), i = k.childNodes[1].childNodes[0];
  assert.equal(i.localName, "textarea"); assert.equal(i.className, "kutu cms-geri-adres-deger");
  assert.deepEqual([i.getAttribute("rows"), i.hasAttribute("readonly"), i.value], ["1", true, REDIR]);
  assert.match(kural(".bo-sayfa .cms-kopya-sira>textarea.kutu[readonly]"), /min-width:0;min-height:var\(--kontrol\);max-height:none;.*resize:none;overflow:hidden;overflow-wrap:anywhere;word-break:break-all/);
  assert.ok(SB.includes("  .bo-sayfa .cms-kopya-sira{flex-wrap:wrap}\n  .bo-sayfa .cms-kopya-sira>textarea.kutu[readonly]{flex-basis:100%}"), "≤ 520 adres tam satır, Kopyala altında");
  assert.match(oku("assets/studyo-hesap.css"), /textarea\.kutu\{[^}]*field-sizing:content/, "içerik boyu (kabuk)");
});

/* ---- 10: canlı biçim — gerçek GET /app/cms (obux2 sunucusu; D1 yerine node:sqlite) ---- */
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
async function gercekListe() {
  const db = new DatabaseSync(":memory:");
  db.exec(read("../schema.sql"));
  for (const m of ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0019_cms", "0021_cms_send_now", "0060_cms_posts_meta"]) db.exec(read(`../migrations/${m}.sql`));
  const TOK = "B".repeat(43), BASE = "https://corner-forms.ornek.workers.dev";
  db.prepare("INSERT INTO users (site, email, name, role, pass, plan) VALUES ('app.socialmediacorner.co', 'a@ornek.test', 'a', 'brand', 'x', 'pro')").run();
  db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, 1, datetime('now', '+30 days'))").run(createHash("sha256").update(TOK).digest("hex"));
  db.prepare(`INSERT INTO cms_sites (user_id, site, platform, label, base_url, config, secret_box, hint, state, per_week, days, hour, next_run_at)
    VALUES (1, 'app.socialmediacorner.co', 'wordpress', 'Kuzey Blog', 'https://blog.kuzey.com', '{}', 'kutu', 'x7Qa', 'aktif', 1, '[2]', 10, datetime('now', '+3 days'))`).run();
  db.prepare(`INSERT INTO cms_posts (cms_site_id, user_id, slot, title, markdown, state, last_error, created_at, updated_at)
    VALUES (1, 1, 'z', 'Zaman aşımına uğrayan yazı', '# g', 'basarisiz', 'timeout', datetime('now', '-2 hours'), datetime('now', '-2 hours'))`).run();
  const st = { prepare: (s) => { const f = (a = []) => ({ bind: (...x) => f(x), all: async () => ({ results: db.prepare(s).all(...a).map((r) => ({ ...r })) }), first: async () => { const r = db.prepare(s).get(...a); return r ? { ...r } : null; }, run: async () => ({ success: true, meta: { changes: Number(db.prepare(s).run(...a).changes) } }) }); return f(); } };
  const req = new Request("https://api.socialmediacorner.co/app/cms", { headers: { authorization: `Bearer ${TOK}`, "cf-connecting-ip": "10.0.0.2" } });
  const res = await platform(req, new URL(req.url), { DB: st, CMS_ENABLED: "1", ACCOUNTS_ENABLED: "1", OAUTH_REDIRECT_BASE: BASE }, "https://app.socialmediacorner.co", async () => {});
  assert.equal(res.status, 200);
  return { j: await res.json(), BASE };
}
test("10 canlı biçim: gerçek GET /app/cms yanıtıyla IdeaSoft formunda adres + takvim özeti, Gönderilenler'de saatli son an (gerçek saatle)", async () => {
  const { j, BASE } = await gercekListe();
  const idea = j.providers.find((p) => p.id === "ideasoft"), giden = j.posts.find((p) => p.state === "basarisiz");
  assert.equal(idea.redirect_uri, `${BASE}/oauth/cms/ideasoft/callback`);
  assert.ok(giden.keep_until && msOf(giden.keep_until) > Date.now(), "keep_until gelecekte");
  for (const en of [false, true]) {
    /* gerçek saatle (keep_until gerçek updated_at'tan) */
    const c = yukle({ en }); c.Date = Date; /* vm küresel nesnesi: gerçek saat */
    c.kur(c.normal(j)); c.ciz(); /* istemcinin kendi süzgeci (obux2 deseni) */
    const pi = c.Kal().platform.tumu((e) => e.getAttribute("data-pl") === "ideasoft")[0];
    assert.ok(pi, "IdeaSoft kartı"); pi.click();
    const fr = c.Kal().form.childNodes[0];
    assert.equal(fr.sinifli("cms-geri-adres")[0].childNodes[1].childNodes[0].value, idea.redirect_uri);
    assert.equal(fr.sinifli("cms-takvim-ozet").length, 1);
    const li = c.gonderilenOge(giden);
    assert.equal(li.sinifli("cms-yazi-son")[0].textContent, (en ? "Send again by: " : "Tekrar göndermek için son an: ") + istF(msOf(giden.keep_until), en) + (en ? " (Istanbul)" : " (İstanbul)"));
  }
});

test("11 kapsam: CSS .bo-sayfa altında (cms.css yalnız bu sayfalarda), kit sınıfları belgede; innerHTML / satır içi stil yok; ölü cms.css kuralları kalktı", () => {
  const i = SB.indexOf("/* --- obux9: kurulum 2. adım"), j = SB.indexOf("/* obux1 G2.5");
  assert.ok(i > 0 && j > i);
  const blok = SB.slice(i, j).replace(/\/\*[\s\S]*?\*\//g, "");
  for (const r of blok.split("\n").filter((x) => /\{/.test(x) && !/^\s*(@media|\/\*)/.test(x))) assert.match(r.trim(), /^\.bo-sayfa /, r);
  assert.doesNotMatch(blok, /--accent|--ck-brand|amber|!important/);
  const k = SB.indexOf("/* obux9 A3.2(c) / G2.2d"), m = SB.slice(k, SB.indexOf("@media (max-width:768px){\n  .bo-sayfa .cms-site>.eylemler{flex-wrap:wrap}")).replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(k > 0);
  for (const r of m.split("\n").filter((x) => /\{/.test(x) && !/^\s*(@media|\/\*|\})/.test(x))) assert.match(r.trim(), /^(\.bo-sayfa |html:has\(\.bo-sayfa )/, r);
  assert.doesNotMatch(m, /--accent|!important/);
  for (const s of ["ck-uyari", "ck-uyari--ok", "ck-uyari__govde", "ck-uyari__metin", "ck-uyari__eylem"]) assert.ok(KIT.includes("." + s + " ") || KIT.includes("." + s + "{"), s);
  assert.ok(KITMD.includes('<div class="ck-uyari__eylem">'), "eylem kitte belgeli");
  for (const f of ["ilkSlot", "ilkYaziSatirlari", "ozetSatirlari", "ozetKur", "aydaYazi", "adim1Goster", "baglantiOzet", "adresKisa", "ayarBlok", "radyoGrup", "adim2Ciz", "geriAdresKutu", "gonderilenOge"]) assert.doesNotMatch(govde(f), /innerHTML|insertAdjacentHTML|\.style\.|style=/, f);
  /* obux8 sonraki iş: cms.css'teki etkisiz .cms-pl-gri ve .cms-yardim kuralları kalktı (görünüm studyo-blog.css .bo-sayfa'da) */
  assert.doesNotMatch(CC, /\.cms-pl-gri|\.cms-yardim\b/);
  assert.ok(!JS.includes("cms-pl-gri"));
  const html = [];
  (function gez(d) { for (const f of readdirSync(new URL(d, S))) { const y = d + f; if (statSync(new URL(y, S)).isDirectory()) gez(y + "/"); else if (f.endsWith(".html")) html.push(y); } })("");
  assert.deepEqual(html.filter((p) => oku(p).includes("/assets/cms.css")).sort(), ["blog-otomatik.html", "en/blog-autopilot.html"], "cms.css yalnız Otomatik blog");
});

test("12 değişmeyenler: hak/fiyat/plan metinleri, PRO_CAGRI, Enterprise kilit cümlesi, BAGLANDI, Doğrudan yayınla açıklaması, W nextRunAt", () => {
  assert.ok(JS.includes("var PRO_CAGRI=L('Pro’ya geç · 3.299 TL/ay, KDV dahil','Upgrade to Pro · $79/mo, VAT included');"));
  assert.ok(govde("ayarBlok").includes("d.createTextNode(L('Günde 1 yazı yalnız Enterprise planda. ','Daily posts are on the Enterprise plan only. '))"));
  assert.ok(govde("ayarBlok").includes("L('Planında haftada en çok {n} yazı var. ','Your plan allows up to {n} posts a week. ')"));
  assert.ok(govde("ayarBlok").includes("L('Kapalıyken (önerilen) yazılar sitene taslak olarak gider; sen okuyup yayınlarsın. Açıkken yazı hazır olur olmaz sitende yayınlanır.'"));
  assert.ok(JS.includes("function BAGLANDI(){return L('Siten bağlandı. İlk yazı, planladığın saatten bir gün önce hazırlanır; önizleyip onaylayabilirsin.'"));
  assert.ok(JS.includes("plan_frequency:['Bu sıklık planında yok. Günde 1 yazı yalnız Enterprise planda; diğer planlarda haftada en çok 3 yazı seçebilirsin.'"));
  assert.ok(JS.includes("quota:['Bu ayki blog yazısı hakkın bitti. Hakkın gelecek ay yenilenir.'"));
  /* W zamanlaması değişmedi (istemci aynısını uygular) */
  const W = read("./cms.js");
  assert.ok(W.includes("const IST = 3 * 3600 * 1000, DAY = 86400 * 1000;"));
  assert.ok(W.includes("    if (set.has(iso) && at - IST > from) return sqlTime(at - IST);"));
  assert.ok(JS.includes("var IST_MS=3*36e5;"));
});

test("13 ?v: cms.js f35, cms.css f21 (Otomatik blog TR + EN), studyo-blog.css f49 (Blog + Otomatik blog TR + EN); eski f31 / f18 / f43 hiçbir HTML'de yok; pinler", () => {
  const html = [];
  (function gez(d) { for (const f of readdirSync(new URL(d, S))) { const y = d + f; if (statSync(new URL(y, S)).isDirectory()) gez(y + "/"); else if (f.endsWith(".html")) html.push(y); } })("");
  let js = 0, cc = 0, sb = 0;
  for (const p of html) {
    const h = oku(p);
    assert.doesNotMatch(h, /\/assets\/cms\.js\?v=f(1\d|2\d|3[01])"/, p); assert.doesNotMatch(h, /\/assets\/cms\.css\?v=f(1[0-8])"/, p); assert.doesNotMatch(h, /\/assets\/studyo-blog\.css\?v=f([1-3]\d|4[0-3])"/, p);
    js += (h.match(/\/assets\/cms\.js\?v=f48"/g) || []).length; cc += (h.match(/\/assets\/cms\.css\?v=f24"/g) || []).length; sb += (h.match(/\/assets\/studyo-blog\.css\?v=f58"/g) || []).length;
  }
  assert.deepEqual([js, cc, sb], [2, 2, 4]);
  for (const p of ["blog-otomatik.html", "en/blog-autopilot.html"]) {
    assert.ok(oku(p).includes('<script src="/assets/cms.js?v=f48" defer></script>'), p);
    assert.ok(oku(p).includes('<link rel="stylesheet" href="/assets/cms.css?v=f24">'), p);
  }
  for (const p of ["blog.html", "en/blog.html", "blog-otomatik.html", "en/blog-autopilot.html"]) assert.ok(oku(p).includes('<link rel="stylesheet" href="/assets/studyo-blog.css?v=f58">'), p);
  assert.match(read("./hak-yonetici-istemci.test.mjs"), /"cms\.js": \["f48", "f47", "f46", "f45", "f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34", "f33", "f32", /);
  assert.match(read("./studyo-deneme-kilit.test.mjs"), /"cms\.js": "f48"[\s\S]*"cms\.css": "f24"[\s\S]*"studyo-blog\.css": "f58"/);
});
