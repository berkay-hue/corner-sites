// node --test src/smc-cms-obux7.test.mjs — Otomatik blog obux7: sayfa düzeni (boş durum, durum şeridi, başlık hiyerarşisi) + tek canlı bölge
// (obux YOL §obux7, §2 O3/O6/O9/O10; EK: obux6 PR.md "Sonraki iş" 1). assets/cms.js IIFE sarmalı atılarak vm'de (küçük sahte DOM, sahte api
// ve kit; ağ yok) yüklenir.
// 1) A1.1 bağlı site yokken: kit ck-durum (başlık + 3 adımlık ol), "Platformunu seç" + ızgara, plan cümlesi ızgaranın altında ince satır;
//    Sıradaki yazılar ve Gönderilenler DOM'da yok (kaldırılmış siteden gönderilmiş yazı varsa yalnız Gönderilenler).
// 2) A4.2 / G3.1 / G1.4 / N2: site varken özet kartının yerine dl.ck-kpi-grup (Sıradaki · Son gönderim · Durum); "Bağlı siteler · 1 / 1" başlıkta.
// 3) Durum hücresi: site sorunu (hata > uyarı > duraklatıldı) > tekrar gönderilebilen başarısız yazı ("1 yazı gönderilemedi" → satır) > "Sorun yok".
// 4) Sıradaki hücresi: siradaki() (O9 tek kaynak) en erkeni; etkin site yoksa neden; "Önizle" satıra kaydırır ve paneli açar (ikinci tık kapatmaz).
// 5) "Gönderilenler’de gör": satır ilk 10'un dışındaysa liste açılır, odak satır başlığında. 6) G9.1 başlık sırası h1 → h2 → h3 → h4.
// 7) A1.4 giriş cümlesi TR/EN; güvenlik cümlesi bağlanma formunun notunda. 8) EK: kart notu ve kart uyarısı canlı bölge değil; duyuru #cms-durum.
// 9) Düzen değişince (boş ↔ site) sayfa baştan çizilir. 10) CSS .bo-sayfa altında, amber yok; eski özet kuralları kalktı. 11) ?v pinleri.
// 14) İnceleme: Son gönderim tarih uydurmaz, tek birincil, Durum → kart yolu, Kaldırılan siteler, duyuru, OAuth notu, iskelet boyu.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const JS = oku("assets/cms.js");
const SB = oku("assets/studyo-blog.css");
const GOVDE = JS.slice(JS.indexOf("(function(){\n'use strict';") + "(function(){\n'use strict';".length, JS.lastIndexOf("})();"));
const govde = (ad) => { const i = JS.indexOf("function " + ad + "("); assert.ok(i >= 0, ad); const j = JS.indexOf("\nfunction ", i + 1); return JS.slice(i, j < 0 ? JS.length : j); };

/* sabit zaman: 25 Aralık 2026 Cuma 14:00 İstanbul (11:00 UTC) */
const T0 = Date.UTC(2026, 11, 25, 11, 0, 0);
const SA = 36e5;
const sql = (ms) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
const ist10 = (y, m, g) => Date.UTC(y, m, g, 7, 0, 0);
function sahteDate(t0) { const D = class extends Date { static now() { return t0; } }; return D; }

/* ---- küçük sahte DOM (obux6 ile aynı; click ve scrollIntoView eklendi) ---- */
class Dugum {
  constructor(tag, text) { this.tagName = tag ? tag.toUpperCase() : "#text"; this.localName = tag || "#text"; this.childNodes = []; this.at = {}; this.className = ""; this._t = text == null ? "" : String(text); this.hidden = false; this.parentNode = null; this.dinle = {}; this.isConnected = true; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.childNodes.push(c); return c; }
  insertBefore(c, ref) { c.parentNode = this; const i = this.childNodes.indexOf(ref); if (i < 0) this.childNodes.push(c); else this.childNodes.splice(i, 0, c); return c; }
  replaceChild(n, o) { const i = this.childNodes.indexOf(o); n.parentNode = this; this.childNodes[i] = n; o.parentNode = null; return o; }
  removeChild(c) { this.childNodes = this.childNodes.filter((x) => x !== c); c.parentNode = null; return c; }
  get firstChild() { return this.childNodes[0] || null; }
  setAttribute(k, v) { this.at[k] = String(v); if (k === "hidden") this.hidden = true; }
  getAttribute(k) { return k in this.at ? this.at[k] : null; }
  hasAttribute(k) { return k in this.at; }
  removeAttribute(k) { delete this.at[k]; }
  addEventListener(t, f) { (this.dinle[t] ||= []).push(f); }
  tikla() { for (const f of this.dinle.click || []) f({ preventDefault() { this.engel = true; }, target: this }); }
  click() { this.tikla(); }
  scrollIntoView(o) { this.kaydi = o || true; }
  focus() { this.odak = true; this.ctx && (this.ctx.document.activeElement = this); }
  contains(x) { for (let e = x; e; e = e.parentNode) if (e === this) return true; return false; }
  closest() { return null; }
  get textContent() { return this.tagName === "#text" ? this._t : this._t + this.childNodes.map((c) => c.textContent).join(""); }
  set textContent(v) { this.childNodes = []; this._t = v == null ? "" : String(v); }
  get classList() { const s = this; return { contains: (c) => s.className.split(/\s+/).includes(c), toggle() {}, 0: s.className.split(/\s+/)[0] }; }
  tumu(f, out = []) { for (const c of this.childNodes) { if (c.tagName !== "#text") { if (f(c)) out.push(c); c.tumu(f, out); } } return out; }
  sinifli(...k) { return this.tumu((e) => k.every((x) => e.className.split(/\s+/).includes(x))); }
  querySelector(sec) { let m = /^\.([\w-]+):not\(\[hidden\]\)$/.exec(sec); if (m) return this.sinifli(m[1]).filter((x) => !x.hidden)[0] || null;
    m = /^\.([\w-]+)$/.exec(sec); if (m) return this.sinifli(m[1])[0] || null;
    m = /^([a-z0-9]+)$/.exec(sec); if (m) return this.tumu((e) => e.localName === m[1])[0] || null;
    const a = /^\[([\w-]+)="([^"]*)"\]$/.exec(sec); if (a) return this.tumu((e) => e.getAttribute(a[1]) === a[2])[0] || null;
    const b = /^\[([\w-]+)="([^"]*)"\] (.+)$/.exec(sec); if (b) { const x = this.tumu((e) => e.getAttribute(b[1]) === b[2])[0]; return x ? x.querySelector(b[3]) : null; }
    return null; }
  querySelectorAll(sec) { const m = /^\.([\w-]+)$/.exec(sec); return m ? this.sinifli(m[1]) : []; }
  dugme(re) { return this.tumu((e) => (e.tagName === "BUTTON" || e.tagName === "A") && re.test(e.textContent))[0] || null; }
}
const DURUM = new Dugum("p"); /* #cms-durum */
function yukle({ en = false, t0 = T0, kit = true } = {}) {
  const GV = new Dugum("div");
  const document = { documentElement: { getAttribute: (k) => (k === "lang" ? (en ? "en" : "tr") : null) }, createElement: (t) => { const x = new Dugum(t); x.ctx = ctx; return x; }, createElementNS: (ns, t) => new Dugum(t), createTextNode: (t) => new Dugum(null, t), body: null, activeElement: null,
    querySelector: (s) => (s === "#cms-durum" ? DURUM : s === "#cms-govde" ? GV : null), contains: () => true };
  const zaman = [];
  const window = { sessionStorage: { getItem: () => null, setItem() {} }, scrollY: 0, scrollTo() {} };
  window.crypto = globalThis.crypto;
  const ctx = { document, window, crypto: globalThis.crypto, Intl, Date: sahteDate(t0), URL, Math, JSON, Promise, console, setTimeout: (f, ms) => { zaman.push({ f, ms }); return zaman.length; }, clearTimeout: () => {}, requestAnimationFrame: () => {} };
  vm.runInNewContext(GOVDE + "\n;this.kur=function(v){veri=v;hataYardim={}};this.Kal=function(){return K};this.gTum=function(){return gonderilenTum};", ctx);
  ctx.GV = GV; ctx.istekler = []; ctx.yanit = () => ({ _s: 200, ok: true });
  ctx.api = { istek: (yol, yontem, g) => { ctx.istekler.push(yontem + " " + yol); return Promise.resolve(ctx.yanit(yol, yontem, g)); }, bosMu: (b) => b.getAttribute("aria-busy") === "true" || b.getAttribute("aria-disabled") === "true", mesgul: () => () => {}, genelHata() {} };
  ctx.onaylar = [];
  if (kit) { window.ck = { onayla() {} }; window.ckOdak = { onayDialog: (o) => { ctx.onaylar.push(o); return Promise.resolve(false); } }; }
  ctx.zaman = zaman;
  return ctx;
}
const bosalt = () => new Promise((r) => setImmediate(r));
const site = (o = {}) => ({ id: 1, platform: "wordpress", provider: "wordpress", label: "Kuzey Blog", base_url: "https://blog.kuzey.com", hint: "x7Qa", state: "aktif", last_error: null, auto_publish: 0, per_week: 7, days: [1, 2, 3, 4, 5, 6, 7], hour: 10, lang: "tr", length: "medium", tone: "samimi", next_run_at: sql(ist10(2026, 11, 27)), ...o });
const yazi = (o = {}) => ({ id: 1, cms_site_id: 1, title: "Başlık", state: "hazir", mode: "draft", remote_url: null, last_error: null, created_at: sql(T0 - SA), slot: null, publish_at: null, has_content: true, send_now: 0, content_deleted: false, ...o });
const PROV = [{ id: "wordpress", name: "WordPress", auth: "key", ready: true, fields: [] }, { id: "ghost", name: "Ghost", auth: "key", ready: true, fields: [] }];
function hazirla(ctx, siteler, yazilar, { kota = {}, lim = {} } = {}) {
  ctx.kur({ providers: PROV, unsupported: [], sites: siteler.slice(), posts: yazilar.slice(), limits: { sites: 1, used: siteler.filter((s) => s.state !== "kaldirildi").length, per_week_max: 7, kilit: false, sinirsiz: false, ...lim }, quota: { lb_used: 2, lb_limit: 20, lb_ek: 0, sinirsiz: false, ...kota } });
}
const HAZIR = yazi({ id: 30, title: "Nakit akışı rehberi", publish_at: sql(ist10(2026, 11, 26)), slot: sql(ist10(2026, 11, 26)) });
const GIDEN = yazi({ id: 29, state: "gonderildi", title: "Muhasebe otomasyonu", remote_url: "https://blog.kuzey.com/?p=29", slot: sql(ist10(2026, 11, 23)) });
const ESKI = yazi({ id: 26, state: "yayinlandi", title: "Eski yazı", mode: "publish", remote_url: "https://blog.kuzey.com/eski", slot: sql(ist10(2026, 11, 2)) });
const HATALI = yazi({ id: 27, state: "basarisiz", title: "Zaman aşımı", last_error: "timeout" });
const kpi = (c) => c.Kal().ozet.sinifli("ck-kpi").map((k) => ({ et: k.childNodes[0].textContent, deger: k.childNodes[1].textContent, alt: k.childNodes[2] ? k.childNodes[2].textContent : "", k }));
/* tas2-otoblog: kap ikiye ayrıldı; .to-sahne (boş durum kartı ya da sıradaki yazı) + .to-panel (şerit, liste, siteler). Sıra kuralları panelde sürer */
const ust = (c) => c.Kal().panel.childNodes.map((x) => x.tagName.toLowerCase() + (x.className ? "." + x.className.split(" ").join(".") : ""));

test("1 A1.1 boş durum: ck-durum (başlık + 3 adım), Platformunu seç + ızgara, plan cümlesi altta; Sıradaki ve Gönderilenler DOM'da yok", () => {
  for (const en of [false, true]) {
    const c = yukle({ en });
    hazirla(c, [], [], { lim: { used: 0 } });
    c.ciz();
    const K = c.Kal();
    assert.equal(K.duzen, "bos");
    /* obux8 G2.7 / A1.3: ızgaranın önünde gizli tek satır (form açıkken), arkasında desteklenmeyenler açılır satırı */
    assert.deepEqual(c.GV.childNodes.map((x) => x.className), ["to-sahne", "to-panel"]);
    assert.deepEqual(ust(c), ["div.bildirim", "h2.cms-h3", "div.cms-pl-secili", "div.cms-pl-izgara", "details.acilir.cms-pl-yok", "p.ince.cms-dolu", "p.ince.cms-tam", "div.cms-form-k"]);
    const b = K.sahne.childNodes[0];
    assert.equal(b.className, "ck-durum cms-bos");
    assert.deepEqual([b.childNodes[0].tagName, b.childNodes[0].className, b.childNodes[0].textContent], ["H2", "ck-durum__baslik", en ? "Let your blog write itself" : "Blogun kendi kendine yazılsın"]);
    const ol = b.childNodes[1];
    assert.equal(ol.tagName, "OL");
    assert.deepEqual(ol.childNodes.map((x) => x.textContent), en
      ? ["Connect your site", "Pick the days and time", "Each post is prepared a day early and you get an email; you can preview, edit or skip it if you like"]
      : ["Siteni bağla", "Gün ve saati seç", "Yazı bir gün önce hazırlanır, e-postayla haber verilir; istersen önizler, düzenler ya da atlarsın"]);
    /* tas2-otoblog: telefonda seçim sahnenin altında kaldığı için tek düğme platform seçimine götürür; ızgaranın yanda olduğu ≥1024'te css gizler (ikinci eylem görünmez) */
    const yol = b.tumu((x) => x.tagName === "BUTTON" || x.tagName === "A");
    assert.deepEqual(yol.map((x) => [x.className, x.textContent]), [["btn btn-ana to-git", en ? "Choose your platform" : "Platformunu seç"]]);
    assert.match(oku("assets/tasarim-otoblog.css"), /@media \(min-width:1024px\)\{[\s\S]*\.to-git\{display:none\}/);
    assert.equal(K.ekleB.textContent, en ? "Choose your platform" : "Platformunu seç");
    assert.equal(K.platform.sinifli("cms-pl-sec").length, 2);
    /* "Planında 1 site…" cümlesi değişmeden ızgaranın altında, ince */
    assert.equal(K.tam.hidden, false);
    assert.equal(K.tam.textContent, en ? "Your plan includes 1 site. Need more sites? Contact us." : "Planında 1 site bağlanabilir. Ek site için bizimle iletişime geç.");
    assert.equal(c.GV.sinifli("cms-sira").length + c.GV.sinifli("cms-yazilar").length + c.GV.sinifli("ck-kpi-grup").length, 0);
  }
  /* kaldırılmış site + gönderilmiş yazı: yine boş durum; Sıradaki yok, Gönderilenler var (geçmiş kaybolmaz) */
  const c = yukle();
  hazirla(c, [site({ state: "kaldirildi", next_run_at: null })], [GIDEN], { lim: { used: 0 } });
  c.ciz();
  assert.equal(c.Kal().duzen, "bos");
  assert.equal(c.Kal().sahne.childNodes[0].className, "ck-durum cms-bos");
  assert.equal(c.GV.sinifli("cms-sira").length, 0);
  assert.equal(c.GV.sinifli("cms-yazilar").length, 1);
  assert.equal(c.GV.sinifli("cms-site").length, 1, "kaldırılmış kart ızgaranın altında");
});

test("2 A4.2 site varken durum şeridi: dl.ck-kpi-grup, 3 hücre (Sıradaki · Son gönderim · Durum), sayı başlıkta; eski özet kartı yok", () => {
  const c = yukle();
  hazirla(c, [site()], [HAZIR, GIDEN, ESKI, HATALI]);
  c.ciz();
  const K = c.Kal();
  assert.equal(K.duzen, "site");
  assert.equal(ust(c)[0], "dl.ck-kpi-grup.cms-kpi");
  assert.equal(c.GV.sinifli("cms-ozet").length + c.GV.sinifli("cms-ozet-k").length, 0);
  const h = kpi(c);
  assert.deepEqual(h.map((x) => x.et), ["Sıradaki", "Son gönderim", "Durum"]);
  for (const x of h) { assert.equal(x.k.tagName, "DIV"); assert.deepEqual(x.k.childNodes.slice(0, 2).map((y) => y.tagName), ["DT", "DD"]); }
  /* Sıradaki: siradaki() ile aynı (yarın 10:00, hazır yazı) + rozet + Önizle */
  assert.equal(h[0].deger, "Yarın saat 10:00");
  assert.equal(h[0].deger, c.slotBaslik(c.siradaki(site()).t));
  assert.equal(h[0].k.sinifli("rozet")[0].textContent, "Hazır");
  const on = h[0].k.dugme(/^Önizle$/);
  assert.deepEqual([on.tagName, on.getAttribute("aria-label"), on.className], ["BUTTON", "Sıradaki yazıyı önizle", "bag cms-kpi-eylem"]);
  /* Son gönderim: en yeni gönderilmiş yazının slot'u + Sitede aç (adı yazının başlığıyla) */
  assert.equal(h[1].deger, c.ist(GIDEN.slot));
  const a = h[1].k.dugme(/^Sitede aç$/);
  assert.deepEqual([a.getAttribute("href"), a.getAttribute("aria-label"), a.getAttribute("rel")], ["https://blog.kuzey.com/?p=29", "Sitede aç: Muhasebe otomasyonu", "noopener noreferrer"]);
  assert.match(h[1].alt, /^Sitene gönderildi \(taslak\)/);
  /* Durum: tekrar gönderilebilen başarısız yazı → Gönderilenler'deki satır */
  assert.equal(h[2].deger, "1 yazı gönderilemedi");
  assert.ok(h[2].k.className.includes("cms-kpi-h--hata"));
  const g = h[2].k.dugme(/^Gönderilenler’de gör$/);
  assert.equal(g.getAttribute("href"), "#cms-g-27");
  assert.ok(K.yazilar.querySelector('[id="cms-g-27"]'), "hedef satırın id'si var");
  /* "Bağlı siteler · 1 / 1" başlıkta; plan cümlesi doluyken yok */
  assert.equal(K.sitelerB.textContent, "Bağlı siteler · 1 / 1");
  assert.equal(K.tam.hidden, true);
  /* ilk ekranda birincil yok (sorunsuz site), amber yok: şeritte btn yok */
  assert.equal(K.ozet.tumu((x) => /\bbtn\b/.test(x.className) || x.hasAttribute("data-birincil")).length, 0);
  /* EN */
  const e = yukle({ en: true });
  hazirla(e, [site()], [HAZIR, GIDEN, HATALI, { ...HATALI, id: 25 }]);
  e.ciz();
  const eh = kpi(e);
  assert.deepEqual(eh.map((x) => [x.et, x.deger]), [["Up next", "Tomorrow at 10:00"], ["Last sent", e.ist(GIDEN.slot)], ["Status", "2 posts failed to send"]]);
  assert.equal(e.Kal().sitelerB.textContent, "Connected sites · 1 / 1");
  assert.equal(eh[0].k.dugme(/^Preview$/).getAttribute("aria-label"), "Preview the next post");
  /* iki site hakkı, biri kullanılmış: plan cümlesi ızgaranın altında (şeritte değil) */
  const i = yukle();
  hazirla(i, [site()], [], { lim: { sites: 2, used: 1 } });
  i.ciz();
  assert.equal(i.Kal().sitelerB.textContent, "Bağlı siteler · 1 / 2");
  assert.deepEqual([i.Kal().tam.hidden, i.Kal().tam.textContent], [false, "Planında 2 site bağlanabilir. Ek site için bizimle iletişime geç."]);
  assert.ok(ust(i).indexOf("p.ince.cms-tam") === ust(i).indexOf("details.acilir.cms-pl-yok") + 1 && ust(i).indexOf("details.acilir.cms-pl-yok") === ust(i).indexOf("div.cms-pl-izgara") + 1, "obux8: ızgara → desteklenmeyenler → plan cümlesi");
  /* yönetici (sınırsız) */
  const y = yukle();
  hazirla(y, [site()], [], { lim: { sites: 1e6, sinirsiz: true } });
  y.ciz();
  assert.equal(y.Kal().sitelerB.textContent, "Bağlı siteler · 1 · Sınırsız · yönetici");
});

test("3 Durum hücresi: site hatası > uyarı > duraklatıldı > başarısız yazı > Sorun yok; belirsiz sonuç; hak/kota cümlesi yok", () => {
  /* tas2-ek: bağlantı/düğme önündeki ayraç "·" değil uzun boşluk; satır kırılınca sonda tek başına nokta kalıyordu. Metinler aynı */
  const d = (siteler, yazilar, en = false) => { const c = yukle({ en }); hazirla(c, siteler, yazilar); c.ciz(); return kpi(c)[2]; };
  let x = d([site({ state: "hata", last_error: "auth" })], [HATALI]);
  assert.deepEqual([x.deger, x.alt], ["Siteye gönderilemiyor", "Anahtar ya da kullanıcı bilgisi kabul edilmedi. Yeniden kopyalayıp dene.\u2003Bağlı sitelerde gör"]);
  assert.ok(x.k.className.includes("cms-kpi-h--hata"));
  x = d([site({ state: "duraklatildi", last_error: "email_unverified", next_run_at: null })], [HATALI]);
  assert.deepEqual([x.deger, x.alt, x.k.className.includes("--hata")], ["E-posta adresin doğrulanmadı", "Bağlı sitelerde gör", false]);
  x = d([site({ state: "duraklatildi", last_error: "plan_frequency", per_week: 7, next_run_at: null })], []);
  assert.equal(x.deger, "Sıklık artık planına uygun");
  x = d([site({ state: "duraklatildi", next_run_at: null })], [HATALI]);
  assert.equal(x.deger, "1 yazı gönderilemedi", "elle duraklatma sorun değil: başarısız yazı önce");
  x = d([site({ state: "duraklatildi", next_run_at: null })], []);
  assert.deepEqual([x.deger, x.alt], ["Duraklatıldı", "Bağlı sitelerde gör"]);
  x = d([site()], [GIDEN]);
  assert.deepEqual([x.deger, x.alt], ["Sorun yok", ""]);
  /* içeriği silinmiş (tekrar gönderilemez) ya da yazılamamış yazı sayılmaz */
  x = d([site()], [{ ...HATALI, content_deleted: true }, yazi({ id: 63, state: "basarisiz", last_error: "llm_fail", title: null, has_content: false })]);
  assert.equal(x.deger, "Sorun yok");
  x = d([site()], [yazi({ id: 68, state: "basarisiz", title: "Belirsiz", last_error: "unknown_result" })]);
  assert.deepEqual([x.deger, x.k.dugme(/Gönderilenler/).getAttribute("href")], ["1 yazının sonucu belirsiz", "#cms-g-68"]);
  x = d([site()], [yazi({ id: 68, state: "basarisiz", title: "Belirsiz", last_error: "unknown_result" })], true);
  assert.equal(x.deger, "1 post unconfirmed");
  x = d([site({ state: "hata", last_error: "auth" })], [], true);
  assert.deepEqual([x.et, x.deger], ["Status", "We can’t send to your site"]);
  /* çok site: sorunlu sitenin adı alt satırda */
  x = d([site({ state: "hata", last_error: "auth" }), site({ id: 2, label: "Güney" })], []);
  assert.equal(x.alt, "Anahtar ya da kullanıcı bilgisi kabul edilmedi. Yeniden kopyalayıp dene. · Kuzey Blog\u2003Bağlı sitelerde gör");
  /* B3: kota bitse de Durum'a hak/kota cümlesi eklenmez (kota uyarısı Sıradaki yazılar'da) */
  const c = yukle(); hazirla(c, [site()], [], { kota: { lb_used: 20, lb_limit: 20 } }); c.ciz();
  assert.doesNotMatch(c.Kal().ozet.textContent, /hak|kota|Kota/);
  assert.doesNotMatch(govde("kpiDurum") + govde("kpiSiradaki") + govde("kpiSon"), /quota|lbKalan|kotaBitti/);
});

test("4 Sıradaki hücresi: siradaki() en erkeni; planlı slot; etkin site yoksa neden; çok sitede site adı", () => {
  const s = (siteler, yazilar = [], en = false) => { const c = yukle({ en }); hazirla(c, siteler, yazilar, { lim: { sites: 3 } }); c.ciz(); return kpi(c)[0]; };
  let x = s([site()]);
  assert.deepEqual([x.deger, x.alt], ["27 Aralık 10:00", "Planlandı · bir gün önce hazırlanır"]);
  assert.equal(x.k.dugme(/Önizle/), null, "planlı slotta önizleme yok");
  x = s([site()], [yazi({ id: 31, state: "uretiliyor", title: null, publish_at: sql(ist10(2026, 11, 26)), slot: sql(ist10(2026, 11, 26)) })]);
  assert.deepEqual([x.deger, x.k.sinifli("rozet")[0].textContent, x.k.dugme(/Önizle/)], ["Yarın saat 10:00", "Yazılıyor", null]);
  /* inceleme: duraklatılmış sitede bekleyen hazır yazı listede görünüyorsa şerit de söyler (çelişmez) + Önizle */
  x = s([site({ state: "duraklatildi", next_run_at: null })], [HAZIR]);
  assert.deepEqual([x.deger, x.alt], ["1 yazı bekliyor", "BekliyorÖnizle"], "tek sitede rozet + Önizle (etkin sitedeki gibi ayraçsız)");
  assert.equal(x.k.dugme(/^Önizle$/).getAttribute("aria-label"), "Sıradaki yazıyı önizle");
  x = s([site({ state: "duraklatildi", next_run_at: null })], [HAZIR, yazi({ id: 31, state: "uretiliyor", title: null })], true);
  assert.equal(x.deger, "2 posts waiting");
  x = s([site({ state: "duraklatildi", next_run_at: null })], []);
  assert.deepEqual([x.deger, x.alt], ["Planlı yazı yok", "Site duraklatıldı; devam ettirince yazılar yeniden planlanır."]);
  x = s([site({ state: "hata", last_error: "auth" })]);
  assert.deepEqual([x.deger, x.alt], ["Planlı yazı yok", "Bağlantı düzelince yazılar yeniden planlanır."]);
  x = s([site({ next_run_at: null })]);
  assert.deepEqual([x.deger, x.alt], ["Hesaplanıyor", ""]);
  /* iki etkin site: en erken slot ve sitenin adı */
  x = s([site({ next_run_at: sql(ist10(2026, 11, 28)) }), site({ id: 2, label: "Güney", next_run_at: sql(ist10(2026, 11, 26) + SA), hour: 11 })]);
  assert.deepEqual([x.deger, x.alt], ["Yarın saat 11:00", "Planlandı · yakında hazırlanır · Güney"]);
  x = s([site()], [], true);
  assert.deepEqual([x.deger, x.alt], [s([site()], [], true).deger, "Scheduled · prepared a day before"]);
  assert.match(x.deger, /^27 December (at )?10:00$/);
});

test("5 Önizle (şerit): satıra kaydırır, satırın Önizle'sine odak, panel açılır; açıksa ikinci tık kapatmaz; satır yoksa liste başlığı", async () => {
  const c = yukle();
  hazirla(c, [site()], [HAZIR, GIDEN]);
  c.yanit = (yol) => (yol.endsWith("/view") ? { _s: 200, ok: true, title: "Nakit akışı rehberi", markdown: "## Merhaba" } : { _s: 200, ok: true });
  c.ciz();
  const K = c.Kal(), on = kpi(c)[0].k.dugme(/^Önizle$/), li = K.sira.querySelector('[data-yazi="30"]'), rb = li.querySelector('[data-odak-anahtar="y30-onizle"]');
  on.tikla(); await bosalt();
  assert.ok(li.kaydi, "satır görünüme kaydı");
  assert.equal(c.document.activeElement, rb, "odak satırın Önizle düğmesinde");
  assert.equal(rb.getAttribute("aria-expanded"), "true");
  const pn = li.sinifli("cms-yakin-panel")[0];
  assert.equal(pn.hidden, false);
  assert.deepEqual(c.istekler, ["POST /app/cmsposts/30/view"]);
  /* önizleme başlığı h3 (liste satırı başlık değil; h2 → h3) */
  assert.equal(pn.tumu((x) => /^H[1-6]$/.test(x.tagName)).map((x) => x.tagName).join(), "H3,H4", "obux11 G8.1: yazının ## başlığı önizleme başlığının (h3) altında h4");
  on.tikla(); await bosalt();
  assert.deepEqual([rb.getAttribute("aria-expanded"), pn.hidden, c.istekler.length], ["true", false, 1], "ikinci tık paneli kapatmaz, yeniden istemez");
  /* satır listede yoksa (yeniden çizim arası) Sıradaki yazılar başlığına gider */
  K.sira.textContent = "";
  on.tikla();
  assert.deepEqual([c.document.activeElement, K.siraB.getAttribute("tabindex")], [K.siraB, "-1"]);
});

test("6 Gönderilenler’de gör: satır ilk 10'un dışındaysa liste açılır; satıra kayar, odak satır başlığında (tabindex -1)", () => {
  const c = yukle();
  const P = Array.from({ length: 14 }, (_, i) => yazi({ id: 100 + i, state: "gonderildi", title: "Yazı " + i, remote_url: "https://blog.kuzey.com/" + i, slot: sql(ist10(2026, 11, 20) - i * 864e5) }));
  P.push(yazi({ id: 200, state: "basarisiz", title: "On birinciden sonra", last_error: "timeout" }));
  hazirla(c, [site()], P);
  c.ciz();
  const K = c.Kal();
  assert.equal(K.yazilar.querySelector('[data-yazi="200"]'), null, "ilk 10'da değil");
  const a = kpi(c)[2].k.dugme(/^Gönderilenler’de gör$/);
  assert.equal(a.getAttribute("href"), "#cms-g-200");
  a.tikla();
  assert.equal(c.gTum(), true);
  const li = K.yazilar.querySelector('[data-yazi="200"]'), t = li.querySelector(".rw-t");
  assert.deepEqual([c.document.activeElement, t.getAttribute("tabindex"), li.kaydi.block], [t, "-1", "center"]);
  assert.match(govde("kpiDurum"), /e\.preventDefault\(\);gonderilenGit\(hedef\)/, "bağlantı adresi değişmez (geri tuşu sayfada kalır)");
});

test("7 G9.1 başlık sırası: h1 → bölüm h2 → kart adı h3 → kart içi form h4; h5 yok; çizimde atlama yok", () => {
  for (const k of ["K.sitelerB=ekle(el('h2','cms-h3',K.duzen==='bos'?L('Kaldırılan siteler','Disconnected sites'):L('Bağlı siteler','Connected sites')),K.sitelerSay);", "K.siraB=el('h2','cms-h3',", "K.yazilarB=el('h2','cms-h3',",
    "el('h2','ck-durum__baslik',L('Otomatik blog Pro ve Enterprise planlarda'", "el('h3','bag-ad',str(s.label||sitePlat(s)),{tabindex:'-1'})", "el('h4','cms-h4',L('Yazı ayarları','Post settings'),{tabindex:'-1'})",
    "pn.appendChild(el('h3','cms-h4',str(j.title)", "duz.querySelector('h4').focus()"]) assert.ok(JS.includes(k), k);
  assert.doesNotMatch(JS, /el\('h5'|el\('h3','cms-h3'|el\('h4','bag-ad'/);
  const seviye = (c) => c.GV.tumu((x) => /^H[1-6]$/.test(x.tagName) && !x.hidden && !(x.parentNode && x.parentNode.hidden)).map((x) => +x.tagName[1]);
  const kontrol = (sv) => { let o = 1; for (const v of sv) { assert.ok(v <= o + 1, sv.join(",")); o = v; } };
  for (const [siteler, yazilar, lim] of [[[], [], { used: 0 }], [[site()], [HAZIR, GIDEN]], [[site({ state: "hata", last_error: "auth" })], [HATALI]], [[site({ state: "duraklatildi", last_error: "plan_required" })], [GIDEN], { kilit: true, sites: 0 }]]) {
    const c = yukle(); hazirla(c, siteler, yazilar, { lim: lim || {} }); c.ciz();
    const sv = seviye(c); assert.ok(sv.length >= 2); assert.equal(sv[0], 2); kontrol(sv);
  }
  /* bölüm başlığı 16/600 (O10), sayı soluk */
  assert.match(SB, /\n\.bo-sayfa \.cms-h3\{[^}]*font:var\(--t-16-k\);/);
  assert.match(SB, /\n\.bo-sayfa \.cms-h-sayi\{font-weight:var\(--ck-fw-normal\);[^}]*color:var\(--ck-mute\)\}/);
});

test("8 A1.4 giriş cümlesi TR/EN değişti; güvenlik cümlesi bağlanma formunun notunda", () => {
  assert.ok(oku("blog-otomatik.html").includes('<p class="giris-p">Sitene düzenli blog yazısı hazırlanır. Her yazıyı yayından bir gün önce görürsün; dokunmazsan seçtiğin saatte taslak olarak gider.</p>'));
  assert.ok(oku("en/blog-autopilot.html").includes('<p class="giris-p">Regular blog posts are prepared for your site. You see each post a day before it goes out; if you leave it, it goes to your site as a draft at the time you picked.</p>'));
  for (const p of ["blog-otomatik.html", "en/blog-autopilot.html"]) assert.doesNotMatch(oku(p).match(/<p class="giris-p">[^<]*<\/p>/)[0], /şifreli|encrypted/);
  assert.ok(govde("formAc").includes("L('Anahtarın şifreli saklanır. Bağlanırken yalnız okuma denemesi yaparız; sitende hiçbir şey değişmez.','Your key is stored encrypted. When connecting we only run a read-only check; nothing changes on your site.')"));
});

test("9 EK: kart notu ve kart uyarısı canlı bölge değil; site her durumda sayfada ≤ 3 canlı bölge; kart notu #cms-durum'dan bir kez duyurulur", () => {
  const canli = (k) => k.tumu((x) => x.getAttribute("role") === "status" || x.getAttribute("role") === "alert" || (x.hasAttribute("aria-live") && x.getAttribute("aria-live") !== "off"));
  const durumlar = [[site()], [site({ state: "hata", last_error: "auth" })], [site({ state: "duraklatildi", next_run_at: null })], [site({ state: "duraklatildi", last_error: "email_unverified", next_run_at: null })],
    [site({ state: "hata", last_error: "auth" }), site({ id: 2, label: "Güney", state: "duraklatildi", next_run_at: null }), site({ id: 3, label: "Batı", state: "duraklatildi", last_error: "plan_frequency", per_week: 7, next_run_at: null })]];
  for (const ss of durumlar) for (const lim of [{ sites: 3 }, { kilit: true, sites: 0 }]) {
    const c = yukle(); hazirla(c, ss, [HAZIR, HATALI], { lim }); c.ciz();
    /* #cms-govde içinde yalnız sayfa notu; #cms-durum kardeş (sayfada toplam 2) */
    assert.deepEqual(canli(c.GV).map((x) => x === c.Kal().not), [true], ss.map((s) => s.state).join("+") + (lim.kilit ? " kilit" : ""));
  }
  assert.doesNotMatch(govde("uyariKutu"), /role:'status'/);
  assert.doesNotMatch(govde("siteKart"), /aria-live|role:'status'/);
  /* kart notu görünür; duyuru #cms-durum'dan; aynı not 3 sn içinde yeniden yazılırsa ikinci kez okunmaz */
  const c = yukle(); hazirla(c, [site()], []); c.ciz();
  const kart = c.Kal().siteler.childNodes[0];
  DURUM.textContent = ""; c.zaman.length = 0;
  c.kartNotu(1, "Durum güncellendi.", "ok");
  assert.equal(kart._not.textContent, "Durum güncellendi.");
  assert.equal(c.zaman.filter((z) => z.ms === 50).length, 1);
  c.zaman.forEach((z) => z.ms === 50 && z.f());
  assert.equal(DURUM.textContent, "Durum güncellendi.");
  c.kartNotu(1, "Durum güncellendi.", "ok");
  assert.equal(c.zaman.filter((z) => z.ms === 50).length, 1, "aynı not hemen yeniden okunmaz");
  c.kartNotu(1, "Yeniden etkin.", "ok");
  assert.equal(c.zaman.filter((z) => z.ms === 50).length, 2);
  c.kartNotu(1, "");
  assert.equal(c.zaman.filter((z) => z.ms === 50).length, 2, "not silmek duyurmaz");
});

test("10 düzen değişince sayfa baştan çizilir (bağlanınca boştan siteye, kaldırınca siteden boşa, yenilemede ve yoklamada)", () => {
  assert.equal(govde("duzen").trim(), "function duzen(){return kilitli()?'kilit':kullanilan()?'site':'bos'}");
  assert.match(govde("kaydet"), /formKapat\(\);var yeni=duzen\(\)!==K\.duzen;if\(yeni\)ciz\(\);else\{ozetCiz\(\);sitelerCiz\(\);doluCiz\(\)\}/);
  assert.match(govde("kaldirKur"), /if\(duzen\(\)!==K\.duzen\)ciz\(\);else\{ozetCiz\(\);sitelerCiz\(\);if\(K\.dolu\)doluCiz\(\)\}not\(K\.not,/);
  assert.match(govde("durumTazele"), /if\(duzen\(\)!==K\.duzen\)ciz\(\);/);
  assert.match(govde("yenile"), /if\(duzen\(\)!==K\.duzen\)\{var o=odakAl\(\);ciz\(\);odakVer\(o\);/, "inceleme: düzen değişiminde odak korunur (durumTazele gibi)");
  /* yoklama: site kaldırılmış (başka sekme) → boş düzen */
  const c = yukle(); hazirla(c, [site()], [GIDEN]); c.ciz();
  assert.equal(c.Kal().duzen, "site");
  hazirla(c, [site({ state: "kaldirildi", next_run_at: null })], [GIDEN], { lim: { used: 0 } });
  c.yenile();
  assert.equal(c.Kal().duzen, "bos");
  assert.equal(c.Kal().sahne.childNodes[0].className, "ck-durum cms-bos");
});

test("11 CSS: yeni kurallar .bo-sayfa altında, amber yok, ol numarası korunur; eski özet kuralları kalktı; dar ekranda tek sütun", () => {
  const i = SB.indexOf("/* --- obux7 A4.2"), j = SB.indexOf("/* --- bağlı site:");
  assert.ok(i > 0 && j > i);
  const blok = SB.slice(i, j);
  for (const r of blok.split("\n").filter((x) => /\{/.test(x) && !/^\s*(@media|\/\*)/.test(x))) assert.match(r.trim(), /^\.bo-sayfa /, r);
  assert.doesNotMatch(blok, /--accent|amber|!important|list-style:none/);
  assert.doesNotMatch(SB, /cms-ozet/, "eski özet kartı kuralları kalktı");
  /* tas2-otoblog: üç kutuluk ızgara panelde üç ince satıra indi; düzen ve yazı boyu tasarim-otoblog.css'te, eskisi studyo-blog.css'ten silindi */
  const TO = oku("assets/tasarim-otoblog.css");
  assert.match(TO, /#icerik \.cms-kpi[^{]*\{[^}]*\}/);
  assert.doesNotMatch(TO.replace(/\/\*[\s\S]*?\*\//g, ""), /--accent|!important/);
  assert.doesNotMatch(SB, /\.cms-kpi\{grid-template-columns|\.cms-kpi \.ck-kpi__deger\{font/, "eski ızgara kuralları kalktı");
  assert.match(SB, /\n\.bo-sayfa \.cms-kpi-eylem\{display:inline-flex;align-items:center;min-height:var\(--hedef\);margin-block:var\(--hedef-pay\);/);
  const fc = SB.slice(SB.lastIndexOf("@media (forced-colors:active){"));
  assert.match(fc, /\.bo-sayfa \.cms-yazi-liste(,\.bo-sayfa \.cms-kilit-kart)?\{border-color:CanvasText\}/);
  /* kit dosyaları değişmedi: kit sınıfları belgede */
  const kitMd = readFileSync(new URL("../../kit/panel/bilesenler.md", import.meta.url), "utf8");
  for (const k of ["ck-kpi-grup", "ck-kpi__etiket", "ck-kpi__deger", "ck-kpi__degisim", "ck-durum", "ck-durum__baslik"]) assert.ok(kitMd.includes(k), k);
});

test("12 ?v: cms.js f35 (2 sayfa), studyo-blog.css f49 (4 sayfa), cms.css f21; eski sürümler hiçbir HTML'de yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  let js = 0, cc = 0, sb = 0;
  for (const p of html) {
    const h = oku(p);
    assert.doesNotMatch(h, /\/assets\/cms\.js\?v=f(19|2[0-7])"/, p);
    assert.doesNotMatch(h, /\/assets\/studyo-blog\.css\?v=f(1[0-9]|2[0-9]|30)"/, p);
    js += (h.match(/\/assets\/cms\.js\?v=f48"/g) || []).length;
    cc += (h.match(/\/assets\/cms\.css\?v=f24"/g) || []).length;
    sb += (h.match(/\/assets\/studyo-blog\.css\?v=f58"/g) || []).length;
  }
  assert.deepEqual([js, cc, sb], [2, 2, 4]);
  for (const p of ["blog.html", "en/blog.html"]) assert.ok(oku(p).includes('<link rel="stylesheet" href="/assets/studyo-blog.css?v=f58">'), p);
});

test("13 değişmeyenler: PRO_CAGRI, plan/hak cümleleri ve kilit kutusu metni aynen; site kartı 'Sonraki yazı' satırı aynı kaynaktan", () => {
  assert.ok(JS.includes("var PRO_CAGRI=L('Pro’ya geç · 3.299 TL/ay, KDV dahil','Upgrade to Pro · $79/mo, VAT included');"));
  assert.ok(govde("ozetCiz0").includes("L('Planında '+siteSayisi(lim.sites)+' bağlanabilir. Ek site için ','Your plan includes '+siteSayisi(lim.sites)+'. Need more sites? ')"));
  assert.ok(govde("kilitKutu").includes("'Web sitene bağlan, blog yazıları planladığın gün ve saatte otomatik hazırlanıp gönderilsin. Pro planda 1 site bağlar, haftada 3 yazıya kadar seçersin; ek site için bizimle iletişime geç.'"));
  assert.match(govde("siteKart"), /var sr=siradaki\(s\);kart\.appendChild\(el\('p','bag-kim',sr\?L\('Sonraki yazı: ','Next post: '\)\+siraMetni\(sr,s,true\)/);
});

test("14 inceleme: Son gönderim tarih uydurmaz; birden çok sorunlu kartta tek birincil; Durum'dan karta yol; kaldırılan siteler başlığı; duyuru; OAuth notu; iskelet", () => {
  /* erken gönderim (slot ileride) ve elle yazı (slot yok): değer durum adı, alt satır satırdaki etiketle aynı ("Hazırlandı: …") */
  const ERKEN = yazi({ id: 40, state: "gonderildi", title: "Erken giden", remote_url: "https://blog.kuzey.com/?p=40", slot: sql(ist10(2026, 11, 29)), created_at: sql(T0 - 2 * SA) });
  let c = yukle(); hazirla(c, [site()], [GIDEN, ERKEN]); c.ciz();
  let h = kpi(c)[1];
  assert.deepEqual([h.deger, h.alt], ["Sitene gönderildi (taslak)", "Hazırlandı: 25 Aralık 12:00\u2003Sitede aç"]);
  assert.doesNotMatch(h.deger + h.alt, /29 Aralık/, "ileri slot gönderim zamanı diye yazılmaz");
  const satir = c.Kal().yazilar.querySelector('[data-yazi="40"]');
  assert.equal(satir.sinifli("rw-m")[0].textContent, "Hazırlandı: 25 Aralık 12:00", "satır ile şerit aynı etiket");
  c = yukle(); hazirla(c, [site()], [yazi({ id: 41, state: "gonderildi", title: "Elle", slot: null })]); c.ciz();
  h = kpi(c)[1];
  assert.deepEqual([h.deger, h.alt], ["Sitene gönderildi (taslak)", "Hazırlandı: 25 Aralık 13:00"]);
  c = yukle({ en: true }); hazirla(c, [site()], [GIDEN]); c.ciz();
  assert.deepEqual(kpi(c)[1].deger, c.ist(GIDEN.slot), "geçmiş slot: tarih");

  /* tek birincil: hata > uyarı > öteki; eşitlikte listedeki ilk kart. Öteki kartların eylemi çizgi düğme, data-birincil yok */
  const UC = [site({ id: 1, label: "Kuzey", state: "duraklatildi", next_run_at: null }), site({ id: 2, label: "Güney", state: "hata", last_error: "auth" }),
    site({ id: 3, label: "Batı", state: "duraklatildi", last_error: "email_unverified", next_run_at: null })];
  c = yukle(); hazirla(c, UC, [], { lim: { sites: 3 } }); c.ciz();
  const K = c.Kal(), bir = K.siteler.tumu((x) => x.hasAttribute("data-birincil"));
  assert.equal(bir.length, 1);
  assert.equal(bir[0].className, "btn btn-ana btn-kucuk");
  assert.equal(c.kartBul(2).contains(bir[0]), true, "en öncelikli (hata) kart");
  for (const id of [1, 3]) {
    const e = c.kartBul(id).sinifli("ck-uyari__eylem")[0].childNodes[0];
    assert.deepEqual([e.className, e.hasAttribute("data-birincil")], ["btn btn-cizgi btn-kucuk", false], "kart " + id);
  }
  assert.equal(c.oncelikliSorun().ss.id, 2);
  /* Durum hücresi aynı siteyi adlandırır; "Bağlı sitelerde gör" karta kaydırır, odak kartın adında */
  const d = kpi(c)[2], g = d.k.dugme(/^Bağlı sitelerde gör$/);
  assert.match(d.alt, /Güney\u2003Bağlı sitelerde gör$/);
  assert.equal(g.getAttribute("aria-label"), "Bağlı sitelerde gör: Güney");
  g.tikla();
  assert.ok(c.kartBul(2).kaydi);
  assert.equal(c.document.activeElement, c.kartBul(2).querySelector(".bag-ad"));
  /* obux12: form açılıp kapanınca ve tek kart yenilenince birincil tek kaynaktan (birincilEsitle → oncelikliSorun); ikincil karta geri yazılmaz */
  assert.ok(govde("siteKart").includes("birincilEsitle(kart)"), "form kapanınca ikincil karta data-birincil geri yazılmaz");
  /* eşit öncelik: ilk kart */
  c = yukle(); hazirla(c, [UC[0], site({ id: 4, label: "Doğu", state: "duraklatildi", next_run_at: null })], [], { lim: { sites: 3 } }); c.ciz();
  assert.equal(c.Kal().siteler.tumu((x) => x.hasAttribute("data-birincil")).length, 1);
  assert.equal(c.kartBul(1).tumu((x) => x.hasAttribute("data-birincil")).length, 1);
  /* plan kilidinde oncelikliSorun boş (kilit kartı ayrı tablo) */
  c = yukle(); hazirla(c, UC, [], { lim: { kilit: true, sites: 0 } }); c.ciz();
  assert.equal(c.oncelikliSorun().ss, null);

  /* boş düzende kaldırılmış site: başlık "Kaldırılan siteler", sayı yok */
  for (const en of [false, true]) {
    c = yukle({ en }); hazirla(c, [site({ state: "kaldirildi", next_run_at: null })], [GIDEN], { lim: { used: 0 } }); c.ciz();
    assert.equal(c.Kal().sitelerB.textContent, en ? "Disconnected sites" : "Kaldırılan siteler");
  }
  /* bağlanınca sayfa baştan çizildiyse duyuru kalıcı #cms-durum'dan (yeni eklenen K.not okunmayabilir) */
  assert.match(govde("kaydet"), /not\(K\.not,bm,'ok'\);if\(yeni\)duyur\(bm\);/);
  /* OAuth formunda da güvenlik cümlesi */
  assert.ok(govde("formAc").includes("el('p','ipucu',L('Bağlantı bilgin şifreli saklanır.','Your connection details are stored encrypted.'))"));
  /* obux10 G7.3: iskelet kit ck-iskelet (bölüm başlığı + 3 satır); şerit boyundaki özet iskeleti kalktı */
  assert.doesNotMatch(SB, /cms-isk-ozet/);
  assert.ok(govde("iskeletGecikmeli").includes("el('span','ck-iskelet ck-iskelet--baslik ck-iskelet--w40')"));
});
