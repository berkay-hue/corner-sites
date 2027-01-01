// node --test src/smc-cms-obux5.test.mjs — Otomatik blog obux5: site kartı eylemleri, durum başına tek birincil, ton (obux YOL §obux5, §2 O4/O6/O12/O13).
// assets/cms.js IIFE sarmalı atılarak vm'de (küçük sahte DOM, sahte api ve kit; ağ yok) yüklenir; gerçek fonksiyonlar çağrılır.
// 1) A5.3 / G5.3 / G5.1: siteSorun tablosu; her sorunlu durumda kartta tam 1 data-birincil (uyarının __eylem'inde), etkin kartta 0;
//    ton: elle duraklatma ve plan açıldı/plana uygun nötr, plan düştü + e-posta uyarı, bağlantı hatası hata. Uyarı role=status (O6).
//    A5.1 ara çözümü: auth/forbidden hatasında "kaldırıp yeniden bağla" ipucu (B1 bekliyor). plan_frequency kaydı sonrası "Şimdi devam ettir".
// 2) G3.4 / G3.5: "Diğer" menüsü (kit ck-acilir + data-ck-acilir-liste): Durumu yenile, (etkinse) Duraklat, ayraç, Kaldır (tehlike, son);
//    durumun birincili menüde yok; kit yoksa tetikleyici paneli kendisi açar; ck.baslat varsa kartla çağrılır.
// 3) E1.3 / A5.2: e-posta doğrulanmadı → "Ayarları düzenle" aria-disabled (neden uyarının metni), tık istek atmaz ve form açmaz;
//    birincil Hesap bağlantısı; "Doğruladım, devam ettir" açık (doğrulamadan sonraki tek yol).
// 4) A4.4: "Şimdi bir yazı yaz" ikincil (data-birincil / data-birincil-yedek yok), önce ck.onayla: Vazgeç → istek yok, onay → tek POST run;
//    metin kipe göre, hak cümlesi yok (B3). Kit yoksa satır içi onay (ilk tık göndermez).
// 5) A4.5: kartta onay kutusu yok (otoDegis/ayarGovde kalktı); salt okunur "Yayın biçimi" satırı + Değiştir; taslaktan yayına geçiş onaysız
//    kaydedilmez (Vazgeç → POST yok), yayından taslağa ya da kip aynıysa onay yok.
// 6) A5.4: Duraklat başarılı → kit toast (bilgi, "Geri al", kendiliğinden kapanmaz), Geri al → POST resume; kit yoksa aynı cümle kart notunda.
// 7) A4.6 / G5.4: sınır doluyken "Site bağla" başlığı ve platform kartları gizli, açıklama bağlı sitelerin altında ince satır (metin aynen).
// 8) E6.1: kaldırma diyaloğunda hazırlanmış (hazir) yazı sayısı; hak yan cümlesi yok (B3).
// 9) G6.3 / G3.x CSS: kilit kartı site kartıyla aynı genişlik, kart overflow kırpmaz (menü paneli), eylem satırı tek satır; .bo-sayfa altında.
// 10) Değişmeyenler + ?v pinleri.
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

const T0 = Date.UTC(2026, 11, 25, 11, 0, 0);
const SA = 36e5;
const sql = (ms) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
const ist10 = (y, m, g) => Date.UTC(y, m, g, 7, 0, 0);
function sahteDate(t0) { const D = class extends Date { static now() { return t0; } }; return D; }

/* ---- küçük sahte DOM ---- */
class Dugum {
  constructor(tag, text) { this.tagName = tag ? tag.toUpperCase() : "#text"; this.localName = tag || "#text"; this.childNodes = []; this.at = {}; this.className = ""; this._t = text == null ? "" : String(text); this.hidden = false; this.parentNode = null; this.dinle = {}; this.isConnected = true; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.childNodes.push(c); return c; }
  insertBefore(c, ref) { c.parentNode = this; const i = this.childNodes.indexOf(ref); if (i < 0) this.childNodes.push(c); else this.childNodes.splice(i, 0, c); return c; }
  removeChild(c) { this.childNodes = this.childNodes.filter((x) => x !== c); c.parentNode = null; return c; }
  get firstChild() { return this.childNodes[0] || null; }
  setAttribute(k, v) { this.at[k] = String(v); if (k === "hidden") this.hidden = true; }
  getAttribute(k) { return k in this.at ? this.at[k] : null; }
  hasAttribute(k) { return k in this.at; }
  removeAttribute(k) { delete this.at[k]; }
  addEventListener(t, f) { (this.dinle[t] ||= []).push(f); }
  tikla() { for (const f of this.dinle.click || []) f({ preventDefault() {}, target: this }); }
  focus() { this.odak = true; }
  contains(x) { for (let e = x; e; e = e.parentNode) if (e === this) return true; return false; }
  get textContent() { return this.tagName === "#text" ? this._t : this._t + this.childNodes.map((c) => c.textContent).join(""); }
  set textContent(v) { this.childNodes = []; this._t = v == null ? "" : String(v); }
  get classList() { const s = this; return { contains: (c) => s.className.split(/\s+/).includes(c), toggle() {}, 0: s.className.split(/\s+/)[0] }; }
  tumu(f, out = []) { for (const c of this.childNodes) { if (c.tagName !== "#text") { if (f(c)) out.push(c); c.tumu(f, out); } } return out; }
  sinifli(...k) { return this.tumu((e) => k.every((x) => e.className.split(/\s+/).includes(x))); }
  /* yalnız ".sinif" ve '[ad="değer"]' seçicileri (yenidenGonder: li.querySelector('.bildirim'); tekrarGit: [data-yazi="…"], [data-eylem="tekrar"]) */
  querySelector(sec) { const m = /^\.([\w-]+)$/.exec(sec); if (m) return this.sinifli(m[1])[0] || null;
    if (/^[a-z][a-z0-9]*$/.test(sec)) return this.tumu((e) => e.localName === sec)[0] || null;
    const a = /^\[([\w-]+)="([^"]*)"\]$/.exec(sec); return a ? this.tumu((e) => e.getAttribute(a[1]) === a[2])[0] || null : null; }
  dugme(re) { return this.tumu((e) => e.tagName === "BUTTON" && re.test(e.textContent))[0] || null; }
}
const DURUM = new Dugum("p"); /* #cms-durum (sayfanın kalıcı durum satırı) */
const DLG = new Dugum("dialog"), DLG_A = new Dugum("p"), DLG_EV = new Dugum("button");
function yukle({ en = false, t0 = T0, oturum = null, onay = null, kit = true, toast = true, baslat = false } = {}) {
  const SEC = { "#cms-durum": DURUM, "#dlg-cms-kaldir": DLG, "#dlg-cms-kaldir-a": DLG_A, "#cms-kaldir-evet": DLG_EV };
  const document = { documentElement: { getAttribute: (k) => (k === "lang" ? (en ? "en" : "tr") : null) }, createElement: (t) => new Dugum(t), createTextNode: (t) => new Dugum(null, t), body: null, activeElement: null,
    querySelector: (s) => SEC[s] || null };
  const zaman = [];
  const depo = oturum || new Map();
  const window = { sessionStorage: { getItem: (k) => (depo.has(k) ? depo.get(k) : null), setItem: (k, v) => depo.set(k, String(v)) } };
  window.crypto = globalThis.crypto;
  const ctx = { document, window, crypto: globalThis.crypto, Intl, Date: sahteDate(t0), URL, Math, JSON, Promise, console, setTimeout: (f, ms) => { zaman.push({ f, ms }); return zaman.length; }, clearTimeout: () => {} };
  vm.runInNewContext(GOVDE + "\n;this.kur=function(v){veri=v;hataYardim={}};", ctx);
  ctx.istekler = []; ctx.yanit = () => ({ _s: 200, ok: true });
  ctx.api = { istek: (yol, yontem, govde) => { ctx.istekler.push(yontem + " " + yol); ctx.govdeler.push(govde); return Promise.resolve(ctx.yanit(yol, yontem, govde)); }, bosMu: (b) => b.getAttribute("aria-busy") === "true" || b.getAttribute("aria-disabled") === "true", mesgul: () => () => {}, genelHata() {}, dlgAc: (x, t) => { ctx.dlg.push([x, t]); } };
  ctx.onaylar = []; ctx.toastlar = []; ctx.baslatilan = []; ctx.dlg = []; ctx.govdeler = [];
  if (kit) { window.ck = { onayla() {} }; window.ckOdak = { onayDialog: (o) => { ctx.onaylar.push(o); return Promise.resolve(onay ? onay(o) : false); } };
    if (toast) window.ck.toast = (o) => { ctx.toastlar.push(o); };
    if (baslat) window.ck.baslat = (k) => { ctx.baslatilan.push(k); }; }
  ctx.zaman = zaman; ctx.depo = depo;
  return ctx;
}
const bosalt = () => new Promise((r) => setImmediate(r));
const site = (o = {}) => ({ id: 1, platform: "wordpress", provider: "wordpress", label: "Kuzey Blog", base_url: "https://blog.kuzey.com", hint: "x7Qa", state: "aktif", last_error: null, auto_publish: 0, per_week: 2, days: [2, 4], hour: 10, lang: "tr", length: "medium", tone: "samimi", next_run_at: sql(ist10(2026, 11, 29)), ...o });
const yazi = (o = {}) => ({ id: 1, cms_site_id: 1, title: "Başlık", state: "hazir", mode: "draft", remote_url: null, last_error: null, created_at: sql(T0 - SA), slot: null, publish_at: null, has_content: true, send_now: 0, content_deleted: false, ...o });
function hazirla(ctx, siteler, yazilar, { kota = {}, lim = {} } = {}) {
  ctx.kur({ providers: [{ id: "wordpress", name: "WordPress" }], sites: siteler.slice(), posts: yazilar.slice(), limits: { sites: 1, used: 1, per_week_max: 7, kilit: false, sinirsiz: false, ...lim }, quota: { lb_used: 2, lb_limit: 20, lb_ek: 0, sinirsiz: false, ...kota } });
}
/* sayfa kökü: sitelerCiz / siraCiz / kartBul için en küçük K */
function kokKur(c) { c.K = { siteler: new Dugum("div"), sitelerB: new Dugum("h3"), sira: new Dugum("div"), yakin: null, ozet: new Dugum("div"), yazilar: new Dugum("div"), not: new Dugum("div") }; return c.K; }
const birincil = (k) => k.tumu((x) => x.hasAttribute("data-birincil"));
const uyari = (k) => k.sinifli("cms-durum-k")[0] || null;
const menu = (k) => k.sinifli("ck-acilir__oge").map((x) => x.getAttribute("data-menu") + (x.className.includes("--tehlike") ? "!" : ""));
const gorunen = (k) => (k.sinifli("eylemler")[0] || new Dugum("div")).childNodes.filter((x) => x.tagName !== "#text").map((x) => x.className.includes("cms-diger") ? "Diğer" : x.textContent);

/* ---- 1) durum tablosu + tek birincil ---- */
const DURUMLAR = [
  /* [ad, site, limits, beklenen sınıf, başlık TR, birincil TR, data-eylem, görünen eylemler TR, ipucu] */
  ["duraklatildi", { state: "duraklatildi" }, {}, "ck-uyari cms-durum-k", "Duraklatıldı: yeni yazı hazırlanmaz.", "Devam ettir", "devam", ["Ayarları düzenle", "Diğer"], ""],
  ["hata-auth", { state: "hata", last_error: "auth" }, {}, "ck-uyari ck-uyari--hata cms-durum-k", "Siteye gönderilemiyor", "Yeniden dene", "devam", ["Ayarları düzenle", "Diğer"], "Anahtar değiştiyse siteyi kaldırıp yeni anahtarla bağlaman gerekir."],
  ["hata-timeout", { state: "hata", last_error: "timeout" }, {}, "ck-uyari ck-uyari--hata cms-durum-k", "Siteye gönderilemiyor", "Yeniden dene", "devam", ["Ayarları düzenle", "Diğer"], ""],
  ["eposta", { state: "duraklatildi", last_error: "email_unverified" }, {}, "ck-uyari ck-uyari--uyari cms-durum-k", "E-posta adresin doğrulanmadı", "Ayarlar sayfasına git", "hesap", ["Doğruladım, devam ettir", "Ayarları düzenle", "Diğer"], ""],
  ["plan-dustu", { state: "duraklatildi", last_error: "plan_frequency", per_week: 3, days: [1, 3, 5] }, { per_week_max: 2 }, "ck-uyari ck-uyari--uyari cms-durum-k", "Sıklığı düşürüp devam ettir", "Ayarları düzenle", "ayar", ["Diğer"], ""],
  ["plan-uygun", { state: "duraklatildi", last_error: "plan_frequency", per_week: 2 }, { per_week_max: 2 }, "ck-uyari cms-durum-k", "Sıklık artık planına uygun", "Şimdi devam ettir", "devam", ["Ayarları düzenle", "Diğer"], ""],
  ["plan-acildi", { state: "duraklatildi", last_error: "plan_required" }, {}, "ck-uyari cms-durum-k", "Devam ettirmeye hazır", "Devam ettir", "devam", ["Ayarları düzenle", "Diğer"], ""],
];
test("1a A5.3/G5.3/G5.1: her sorunlu durumda tam 1 birincil (uyarının __eylem'inde), ton durumdan; uyarı role=status; menüde birincil yok", () => {
  for (const [ad, so, lim, sinif, baslik, bir, eylem, gor, ipucu] of DURUMLAR) {
    const c = yukle(), s = site(so);
    hazirla(c, [s], [], { lim });
    const k = c.siteKart(s), u = uyari(k), b = birincil(k);
    assert.ok(u, ad + ": uyarı var");
    assert.equal(u.className, sinif, ad);
    assert.equal(u.getAttribute("role"), null, ad + ": obux7 EK: kart uyarısı canlı bölge değil (sayfada ≤ 3 canlı bölge)");
    assert.equal(u.sinifli("ck-uyari__baslik")[0].textContent, baslik, ad);
    assert.equal(b.length, 1, ad + ": tam 1 birincil");
    assert.equal(b[0].textContent, bir, ad);
    assert.equal(b[0].getAttribute("data-eylem"), eylem, ad);
    assert.ok(u.sinifli("ck-uyari__eylem")[0].contains(b[0]), ad + ": birincil uyarının eylem alanında");
    assert.ok(/\bbtn-ana\b/.test(b[0].className), ad + ": SMC btn-ana");
    assert.deepEqual(gorunen(k), gor, ad);
    assert.ok(!menu(k).includes(eylem), ad + ": durumun birincili Diğer menüsünde değil");
    const ip = u.sinifli("ipucu")[0];
    assert.equal(ip ? ip.textContent : "", ipucu, ad);
    /* eski kutular (bildirim-uyari/hata) ve eski ince "Duraklatıldı" satırı kalmadı */
    assert.equal(k.sinifli("bildirim-uyari").length + k.sinifli("bildirim-hata").length, 0, ad);
  }
});

test("1b etkin kart: uyarı yok, birincil yok (≤1: sayfadaki tek amber başka yerde); etkin + not varsa uyarı tonlu, eylemsiz", () => {
  const c = yukle();
  hazirla(c, [site()], []);
  let k = c.siteKart(site());
  assert.equal(uyari(k), null);
  assert.equal(birincil(k).length, 0);
  assert.equal(k.tumu((x) => x.hasAttribute("data-birincil-yedek")).length, 0);
  assert.deepEqual(gorunen(k), ["Şimdi bir yazı yaz", "Ayarları düzenle", "Diğer"]);
  k = c.siteKart(site({ last_error: "timeout" }));
  assert.equal(uyari(k).className, "ck-uyari ck-uyari--uyari cms-durum-k");
  assert.equal(uyari(k).sinifli("ck-uyari__eylem").length, 0);
  assert.equal(birincil(k).length, 0);
  /* plan_required + etkin (plan açıldı, henüz durmamış) uyarı göstermez */
  assert.equal(uyari(c.siteKart(site({ last_error: "plan_required" }))), null);
});

test("1c EN: başlıklar, birincil adları ve ipucu", () => {
  const e = yukle({ en: true });
  const bek = { duraklatildi: ["Paused: no new posts are prepared.", "Resume"], "hata-auth": ["We can’t send to your site", "Try again"], eposta: ["Your email isn’t verified", "Go to Settings"], "plan-dustu": ["Lower the frequency to resume", "Edit settings"], "plan-uygun": ["The frequency now fits your plan", "Resume now"], "plan-acildi": ["Ready to resume", "Resume"] };
  for (const [ad, so, lim] of DURUMLAR) {
    if (!bek[ad]) continue;
    const s = site(so); hazirla(e, [s], [], { lim });
    const k = e.siteKart(s);
    assert.equal(uyari(k).sinifli("ck-uyari__baslik")[0].textContent, bek[ad][0], ad);
    assert.equal(birincil(k)[0].textContent, bek[ad][1], ad);
  }
  const s = site({ state: "hata", last_error: "forbidden" }); hazirla(e, [s], []);
  assert.equal(uyari(e.siteKart(s)).sinifli("ipucu")[0].textContent, "If the key changed, you’ll need to remove the site and connect it again with the new key.");
});

test("1d metinler kaynaktan: plan düştü metni planDustuMetni + Planları gör, plan açıldı PLAN_ACILDI_SITE aynen, hata metni kaynakMetni", () => {
  const c = yukle();
  let s = site({ state: "duraklatildi", last_error: "plan_frequency", per_week: 3 }); hazirla(c, [s], [], { lim: { per_week_max: 2 } });
  let m = uyari(c.siteKart(s)).sinifli("ck-uyari__metin")[0];
  assert.equal(m.textContent, c.planDustuMetni() + " Planları gör");
  assert.equal(m.tumu((x) => x.tagName === "A")[0].getAttribute("href"), "/fiyatlar");
  s = site({ state: "duraklatildi", last_error: "plan_required" }); hazirla(c, [s], []);
  assert.equal(uyari(c.siteKart(s)).sinifli("ck-uyari__metin")[0].textContent, "Planın artık otomatik blogu içeriyor. Yeniden yazı göndermek için Devam ettir’e bas.");
  s = site({ state: "hata", last_error: "auth" }); hazirla(c, [s], []);
  assert.equal(uyari(c.siteKart(s)).sinifli("ck-uyari__metin")[0].textContent, c.kaynakMetni("auth"));
  /* birincil Devam ettir / Tekrar dene → POST resume */
  const b = birincil(c.siteKart(s))[0]; b.tikla();
  assert.deepEqual(c.istekler, ["POST /app/cms/1/resume"]);
});

test("1e plan kilidi: kart uyarısı kit uyarı kutusu (metin aynen, eylemsiz), kartta birincil yok; Duraklat görünür, menüde yok", () => {
  const c = yukle();
  const s = site(); hazirla(c, [s], [], { lim: { kilit: true } });
  const k = c.siteKart(s);
  const u = uyari(k);
  assert.equal(u.className, "ck-uyari ck-uyari--uyari cms-durum-k");
  assert.equal(u.sinifli("ck-uyari__metin")[0].textContent, c.PLAN_KILIT_AKTIF[0]);
  assert.equal(birincil(k).length, 0, "kilitte sayfanın tek çağrısı üstteki kilitKutu");
  assert.deepEqual(gorunen(k), ["Duraklat", "Diğer"]);
  assert.deepEqual(menu(k), ["tazele", "kaldir!"]);
  assert.equal(k.sinifli("cms-yayin").length, 0, "kilitte yayın satırı yok");
});

/* ---- 2) Diğer menüsü ---- */
test("2a G3.4/G3.5: Diğer menüsü kit yapısında; Kaldır ayraçtan sonra, tehlike; etkin kartta Duraklat menüde", () => {
  const c = yukle({ baslat: true });
  hazirla(c, [site()], []);
  const k = c.siteKart(site());
  const t = k.sinifli("cms-diger-ac")[0], kap = k.sinifli("cms-diger")[0], p = kap.sinifli("ck-acilir__panel")[0];
  assert.ok(kap.className.split(" ").includes("ck-acilir"));
  for (const a of ["data-ck-acilir", "data-ck-acilir-liste"]) assert.equal(t.getAttribute(a), "", a);
  assert.equal(t.getAttribute("aria-controls"), p.getAttribute("id"));
  assert.equal(t.getAttribute("aria-expanded"), "false");
  assert.equal(t.getAttribute("aria-label"), "Diğer eylemler: Kuzey Blog");
  assert.equal(t.getAttribute("type"), "button");
  assert.equal(t.className, "btn btn-cizgi btn-kucuk cms-diger-ac");
  assert.equal(p.hidden, true);
  assert.deepEqual(menu(k), ["tazele", "duraklat", "kaldir!"]);
  const cocuk = p.childNodes.map((x) => x.className);
  assert.deepEqual(cocuk, ["ck-acilir__liste", "ck-acilir__ayrac", "ck-acilir__liste"], "tehlikeli öğe ayraçtan sonra ayrı listede");
  for (const o of k.sinifli("ck-acilir__oge")) { assert.equal(o.parentNode.tagName, "LI"); assert.equal(o.getAttribute("type"), "button"); }
  assert.deepEqual(k.sinifli("ck-acilir__oge").map((x) => x.textContent), ["Durumu yenile", "Duraklat", "Kaldır"]);
  assert.deepEqual(c.baslatilan, [k], "kit ck.baslat kartla çağrılır (klavye: ilk öğe, oklar, Esc)");
  assert.ok(govde("odakAl").includes("e:a.getAttribute('data-eylem')||(a.closest('.cms-diger')?'diger':null)"), "yeniden çizimde menü öğesindeki odak tetikleyiciye döner");
  /* kit tıkı yönetir: yedek dinleyici bağlanmaz */
  t.tikla(); assert.equal(p.hidden, true);
  const e = yukle({ en: true }); hazirla(e, [site()], []);
  const ke = e.siteKart(site());
  assert.equal(ke.sinifli("cms-diger-ac")[0].textContent, "More");
  assert.deepEqual(ke.sinifli("ck-acilir__oge").map((x) => x.textContent), ["Refresh status", "Pause", "Remove"]);
});

test("2b menü öğeleri: Duraklat → POST pause, Durumu yenile → GET, Kaldır → diyalog (tetik Diğer); kit yoksa tetik paneli açar", async () => {
  const c = yukle({ kit: false });
  const K = kokKur(c); hazirla(c, [site()], []);
  c.sitelerCiz0();
  let k = K.siteler.childNodes[0];
  const t = k.sinifli("cms-diger-ac")[0], p = k.sinifli("ck-acilir__panel")[0];
  t.tikla(); assert.equal(p.hidden, false); assert.equal(t.getAttribute("aria-expanded"), "true");
  t.tikla(); assert.equal(p.hidden, true);
  const oge = (k, ad) => k.tumu((x) => x.getAttribute("data-menu") === ad)[0];
  c.yanit = () => ({ _s: 200, ok: true, site: site({ state: "duraklatildi" }) });
  oge(k, "duraklat").tikla(); await bosalt();
  assert.deepEqual(c.istekler, ["POST /app/cms/1/pause"]);
  assert.ok(t.odak, "öğe odağı tetikleyiciye verir");
  k = K.siteler.childNodes[0];
  assert.equal(c.kartNot["1"].m, "Duraklatıldı. Hazır yazılar bekletilir; devam ettirince sıradaki boş güne kayar.", "kit yoksa A5.4 cümlesi kart notunda");
  c.istekler.length = 0;
  oge(k, "kaldir").tikla();
  assert.equal(c.dlg.length, 1); assert.equal(c.dlg[0][1].getAttribute("data-eylem"), "diger");
  assert.deepEqual(c.istekler, [], "Kaldır yalnız diyalog açar");
});

/* ---- 3) e-posta ---- */
test("3 E1.3/A5.2: e-posta doğrulanmadı → Ayarları düzenle pasif (neden uyarı metni), tık istek atmaz ve form açmaz; Doğruladım, devam ettir → POST resume", async () => {
  for (const en of [false, true]) {
    const c = yukle({ en }); const s = site({ state: "duraklatildi", last_error: "email_unverified" }); hazirla(c, [s], []);
    const k = c.siteKart(s);
    const db = k.tumu((x) => x.getAttribute("data-eylem") === "ayar")[0];
    assert.equal(db.getAttribute("aria-disabled"), "true");
    assert.equal(db.getAttribute("aria-describedby"), uyari(k).sinifli("ck-uyari__metin")[0].getAttribute("id"));
    db.tikla(); await bosalt();
    assert.deepEqual(c.istekler, [], "pasif düğme istek atmaz");
    assert.equal(k.sinifli("cms-duzen")[0].hidden, true, "form açılmaz");
    assert.equal(db.getAttribute("aria-expanded"), "false");
    const h = birincil(k)[0];
    assert.equal(h.tagName, "A"); assert.equal(h.getAttribute("href"), en ? "/en/hesap/settings" : "/hesap/ayarlar");
    const dv = k.tumu((x) => x.getAttribute("data-eylem") === "devam")[0];
    assert.equal(dv.textContent, en ? "I’ve verified, resume" : "Doğruladım, devam ettir");
    assert.equal(dv.hasAttribute("data-birincil"), false);
    assert.equal(dv.getAttribute("aria-disabled"), null, "doğrulamadan sonraki tek yol açık kalır");
    c.yanit = () => ({ _s: 403, ok: false, error: "email_unverified" });
    dv.tikla(); await bosalt();
    assert.deepEqual(c.istekler, ["POST /app/cms/1/resume"]);
  }
});

/* ---- 4) Şimdi bir yazı yaz onayı ---- */
test("4a A4.4: Şimdi bir yazı yaz ikincil, aria-haspopup=dialog; Vazgeç → istek yok, onay → tek POST run; metin kipe göre, hak cümlesi yok", async () => {
  let c = yukle();
  hazirla(c, [site()], []);
  let k = c.siteKart(site()), b = k.dugme(/^Şimdi bir yazı yaz$/);
  assert.equal(b.className, "btn btn-cizgi btn-kucuk");
  assert.equal(b.getAttribute("aria-haspopup"), "dialog");
  assert.equal(b.hasAttribute("data-birincil") || b.hasAttribute("data-birincil-yedek"), false);
  b.tikla(); await bosalt();
  assert.equal(c.onaylar.length, 1);
  assert.deepEqual(c.istekler, [], "Vazgeç → istek yok");
  const o = c.onaylar[0];
  assert.equal(o.baslik, "Şimdi bir yazı yazılsın mı?");
  assert.equal(o.metin, "Yazı hemen sıraya alınır ve hazır olunca beklemeden sitene taslak olarak gönderilir.");
  assert.equal(o.tamam, "Yazıyı yaz"); assert.equal(o.iptal, "Vazgeç"); assert.equal(o.donus, b);
  assert.doesNotMatch(o.metin, /hak|kredi|allowance/i, "B3: hak cümlesi yok");
  c = yukle({ onay: () => true });
  kokKur(c); hazirla(c, [site({ auto_publish: 1 })], []);
  c.yanit = () => ({ _s: 200, ok: true, post: yazi({ id: 99, state: "uretiliyor", title: null }) });
  k = c.siteKart(site({ auto_publish: 1 })); b = k.dugme(/^Şimdi bir yazı yaz$/);
  b.tikla(); await bosalt(); await bosalt();
  assert.equal(c.onaylar[0].metin, "Yazı hemen sıraya alınır ve hazır olunca beklemeden sitende yayınlanır.");
  assert.deepEqual(c.istekler, ["POST /app/cms/1/run"], "onay → tek POST");
  const e = yukle({ en: true }); hazirla(e, [site()], []);
  e.siteKart(site()).dugme(/^Write a post now$/).tikla(); await bosalt();
  assert.equal(e.onaylar[0].baslik, "Write a post now?");
  assert.equal(e.onaylar[0].metin, "The post is queued right away and sent to your site as a draft as soon as it’s ready.");
  assert.equal(e.onaylar[0].tamam, "Write the post");
});

test("4b A4.4 kit yoksa satır içi onay: ilk tık istek atmaz, onay düğmesi tek POST", async () => {
  const c = yukle({ kit: false });
  const K = kokKur(c); hazirla(c, [site()], []);
  c.sitelerCiz0();
  const k = K.siteler.childNodes[0];
  k.dugme(/^Şimdi bir yazı yaz$/).tikla(); await bosalt();
  assert.deepEqual(c.istekler, []);
  const sn = k._not, ev = sn.dugme(/^Yazıyı yaz$/);
  assert.ok(sn.textContent.startsWith("Yazı hemen sıraya alınır"));
  c.yanit = () => ({ _s: 200, ok: true, post: yazi({ id: 99, state: "uretiliyor", title: null }) });
  ev.tikla(); await bosalt();
  assert.deepEqual(c.istekler, ["POST /app/cms/1/run"]);
});

/* ---- 5) yayın biçimi ---- */
test("5a A4.5: kartta onay kutusu yok; salt okunur Yayın biçimi satırı + Değiştir (aria-expanded); otoDegis/ayarGovde kalktı", () => {
  assert.doesNotMatch(JS, /function otoDegis|function ayarGovde|otoDegis\(/);
  for (const [en, ap, bek] of [[false, 0, "Yayın biçimi: Taslak olarak gider · Değiştir"], [false, 1, "Yayın biçimi: Doğrudan yayınlanır · Değiştir"], [true, 0, "Publishing: Sent as a draft · Change"], [true, 1, "Publishing: Published directly · Change"]]) {
    const c = yukle({ en }); const s = site({ auto_publish: ap }); hazirla(c, [s], []);
    const k = c.siteKart(s);
    assert.equal(k.tumu((x) => x.localName === "input").length, 0, "kartta kutu yok");
    assert.equal(k.sinifli("onay-k").length, 0);
    const y = k.sinifli("cms-yayin")[0];
    assert.equal(y.textContent, bek);
    const d = y.sinifli("cms-yayin-degis")[0];
    assert.equal(d.tagName, "BUTTON"); assert.equal(d.getAttribute("aria-expanded"), "false");
    assert.equal(d.getAttribute("aria-label"), en ? "Change publishing" : "Yayın biçimini değiştir");
  }
});

test("5b A4.5: taslaktan yayına geçiş onaysız kaydedilmez (Vazgeç → POST yok, onay → tek POST settings); öteki geçişlerde onay yok", async () => {
  const ab = (ap) => ({ oku: () => ({ ok: true, settings: { label: "Kuzey Blog", auto_publish: ap, per_week: 2, days: [2, 4], hour: 10, lang: "tr", length: "medium", tone: "samimi", brief: "", topics: [] } }) });
  let c = yukle(); kokKur(c); hazirla(c, [site()], []);
  c.ayarKaydet(site(), ab(true), new Dugum("button")); await bosalt();
  assert.equal(c.onaylar.length, 1);
  assert.equal(c.onaylar[0].baslik, "Yazılar doğrudan yayınlansın mı?");
  assert.equal(c.onaylar[0].metin, "Yazılar artık sen okumadan sitende yayınlanacak. Emin misin?");
  assert.equal(c.onaylar[0].tamam, "Doğrudan yayınla"); assert.equal(c.onaylar[0].iptal, "Vazgeç");
  assert.deepEqual(c.istekler, [], "Vazgeç → POST yok");
  c = yukle({ onay: () => true }); kokKur(c); hazirla(c, [site()], []);
  c.yanit = (yol, y, g) => ({ _s: 200, ok: true, site: site({ auto_publish: 1 }) });
  c.ayarKaydet(site(), ab(true), new Dugum("button")); await bosalt(); await bosalt();
  assert.deepEqual(c.istekler, ["POST /app/cms/1/settings"]);
  assert.equal(c.govdeler[0].auto_publish, true);
  /* yayından taslağa, taslak→taslak, yayın→yayın: onay yok */
  for (const [eski, yeni] of [[1, false], [0, false], [1, true]]) {
    const d = yukle(); kokKur(d); hazirla(d, [site({ auto_publish: eski })], []);
    d.ayarKaydet(site({ auto_publish: eski }), ab(yeni), new Dugum("button")); await bosalt();
    assert.equal(d.onaylar.length, 0, eski + "→" + yeni);
    assert.deepEqual(d.istekler, ["POST /app/cms/1/settings"]);
  }
  const e = yukle({ en: true }); kokKur(e); hazirla(e, [site()], []);
  e.ayarKaydet(site(), ab(true), new Dugum("button")); await bosalt();
  assert.equal(e.onaylar[0].baslik, "Publish posts directly?");
  assert.equal(e.onaylar[0].tamam, "Publish directly");
});

test("5c A4.5 kit yoksa: taslak→yayın kaydı satır içi onay ister, ilk tık POST atmaz", async () => {
  const c = yukle({ kit: false }); kokKur(c); hazirla(c, [site()], []);
  const f = new Dugum("form"), sat = new Dugum("div"), kay = new Dugum("button"); f.appendChild(sat); sat.appendChild(kay); kay.form = f;
  c.ayarKaydet(site(), { oku: () => ({ ok: true, settings: { auto_publish: true } }) }, kay); await bosalt();
  assert.deepEqual(c.istekler, []);
  const ev = f.dugme(/^Doğrudan yayınla$/);
  assert.ok(ev, "satır içi onay düğmesi");
  c.yanit = () => ({ _s: 200, ok: true, site: site({ auto_publish: 1 }) });
  ev.tikla(); await bosalt();
  assert.deepEqual(c.istekler, ["POST /app/cms/1/settings"]);
});

test("5d form açıkken tek amber kayıt düğmesinde: formun Ayarları kaydet'i data-birincil + data-birincil-yedek (btn-ink panel.js adayı); durum birincili bırakır", () => {
  const sk = govde("siteKart");
  assert.match(sk, /var kay=el\('button','btn btn-ink btn-kucuk',L\('Ayarları kaydet','Save settings'\),\{type:'submit','data-birincil':'','data-birincil-yedek':''\}\)/);
  /* obux12: sayfada herhangi bir ayar formu açıkken durum birincili bırakır (kart sırasından bağımsız), kapanınca en öncelikli kart geri alır
     (birincilEsitle, tek kaynak oncelikliSorun; bağlı kartta tüm kartlar eşitlenir) */
  assert.ok(sk.includes("function acik(v){acanlar.forEach(function(x){x.setAttribute('aria-expanded',v?'true':'false')});birincilEsitle(kart)}"));
  assert.ok(JS.includes("if(tek&&K.siteler&&tek.parentNode===K.siteler)tek=null;"));
  assert.ok(JS.includes("var formAcik=l.some(function(k){return k&&k._duz&&!k._duz.hidden});"));
  assert.ok(JS.includes("if(bas&&!formAcik)b.setAttribute('data-birincil','');else b.removeAttribute('data-birincil');"));
  /* plan düştüğünde kayıt sonrası odak sıradaki adımda (Şimdi devam ettir) */
  assert.match(govde("ayarGit"), /var k=kartBul\(s\.id\),dv=planliydi&&k\?k\.querySelector\('\[data-eylem="devam"\]'\):null;\s*if\(dv\)dv\.focus\(\);else odakSite\(s\.id\);/);
});

/* ---- 6) Duraklat toast + Geri al ---- */
test("6 A5.4: Duraklat → kit toast (bilgi, Geri al, süresiz), kart notu boş; Geri al → POST resume; EN metin", async () => {
  for (const en of [false, true]) {
    const c = yukle({ en }); const K = kokKur(c); hazirla(c, [site()], []);
    c.sitelerCiz0();
    c.yanit = (yol) => ({ _s: 200, ok: true, site: site({ state: /pause$/.test(yol) ? "duraklatildi" : "aktif" }) });
    c.durum(site(), "pause", new Dugum("button")); await bosalt();
    assert.equal(c.toastlar.length, 1);
    const t = c.toastlar[0];
    assert.equal(t.metin, en ? "Paused. Ready posts are held and move to the next free day when you resume." : "Duraklatıldı. Hazır yazılar bekletilir; devam ettirince sıradaki boş güne kayar.");
    assert.equal(t.tur, "bilgi"); assert.equal(t.eylem, en ? "Undo" : "Geri al");
    assert.equal(t.sure, undefined, "eylemli toast kendiliğinden kapanmaz (kit)");
    assert.equal(t.odakGeri, K.siteler.childNodes[0].sinifli("bag-ad")[0]);
    assert.equal(c.kartNot["1"], undefined);
    t.eylemFn(); await bosalt();
    assert.deepEqual(c.istekler, ["POST /app/cms/1/pause", "POST /app/cms/1/resume"]);
    /* zaten etkinse Geri al istek atmaz */
    t.eylemFn(); await bosalt();
    assert.equal(c.istekler.length, 2);
  }
});

/* ---- 7) sınır dolu ---- */
test("7 A4.6/G5.4: sınır doluyken Site bağla başlığı ve platform kartları gizli, açıklama ince satır (metin aynen); boşalınca geri gelir", () => {
  const c = yukle();
  c.K = { ekleB: new Dugum("h3"), dolu: new Dugum("p"), platform: new Dugum("div") };
  hazirla(c, [site()], [], { lim: { sites: 1, used: 1 } });
  c.doluCiz0();
  assert.equal(c.K.ekleB.hidden, true); assert.equal(c.K.platform.hidden, true); assert.equal(c.K.dolu.hidden, false);
  assert.equal(c.K.dolu.textContent, "Planındaki 1 site hakkını kullanıyorsun. Başka bir site bağlamak için bağlı siteyi kaldır ya da ek site için bizimle iletişime geç.");
  assert.equal(c.K.dolu.sinifli("bag")[0].textContent, "bizimle iletişime geç");
  hazirla(c, [], [], { lim: { sites: 1, used: 0 } });
  c.doluCiz0();
  assert.equal(c.K.ekleB.hidden, false); assert.equal(c.K.platform.hidden, false); assert.equal(c.K.dolu.hidden, true);
  const cz = govde("ciz");
  assert.match(cz, /K\.dolu=el\('p','ince cms-dolu',null,\{hidden:''\}\);/);
  /* tas2-otoblog: panelde sıra listesi sitelerin önünde; açıklama yine bağlı sitelerin hemen altında */
  assert.match(cz, /K\.sitelerB,K\.siteler,K\.dolu,K\.ekleB,/, "açıklama bağlı sitelerin hemen altında");
  assert.ok(JS.includes("Your plan’s site allowance ('+siteSayisi(lim.sites)+') is in use. To connect a different site, remove the connected one; for extra sites, "), "EN metin aynen");
});

/* ---- 8) kaldırma sayısı ---- */
test("8 E6.1: kaldırma diyaloğunda yalnız bu sitenin hazır yazı sayısı; yoksa ek cümle yok; hak cümlesi yok", () => {
  const P = [yazi({ id: 1 }), yazi({ id: 2 }), yazi({ id: 3, cms_site_id: 2 }), yazi({ id: 4, state: "gonderildi" }), yazi({ id: 5, state: "uretiliyor" })];
  const c = yukle(); hazirla(c, [site()], P);
  c.kaldirAc(site(), new Dugum("button"));
  assert.equal(DLG_A.textContent, "“Kuzey Blog” bağlantısı kaldırılır ve anahtarı silinir. Sitene gönderilmiş yazılar orada kalır. Hazırlanmış 2 yazı gönderilmeyecek.");
  hazirla(c, [site()], [yazi({ state: "gonderildi" })]);
  c.kaldirAc(site(), new Dugum("button"));
  assert.equal(DLG_A.textContent, "“Kuzey Blog” bağlantısı kaldırılır ve anahtarı silinir. Sitene gönderilmiş yazılar orada kalır.");
  const e = yukle({ en: true });
  hazirla(e, [site()], [yazi()]); e.kaldirAc(site(), new Dugum("button"));
  assert.equal(DLG_A.textContent, "“Kuzey Blog” will be disconnected and its key deleted. Posts already on your site stay there. 1 prepared post won’t be sent.");
  hazirla(e, [site()], P); e.kaldirAc(site(), new Dugum("button"));
  assert.match(DLG_A.textContent, / 2 prepared posts won’t be sent\.$/);
  assert.doesNotMatch(govde("kaldirAc").replace(/\/\*[\s\S]*?\*\//g, ""), /hak|allowance|kredi/i);
});

/* ---- 9) CSS ---- */
test("9 G6.3 / G3.x: kilit kartı tam genişlik, kart overflow kırpmaz, eylem satırı tek satır, Diğer sonda; kurallar .bo-sayfa altında, !important yok", () => {
  const blok = (sec) => { const i = SB.indexOf("\n" + sec + "{"); assert.ok(i >= 0, sec); return SB.slice(i + sec.length + 2, SB.indexOf("}", i)); };
  /* obux10: kilit kit ck-kilitli + ck-kilit-kart (cms-plan-kilit kalktı); bağlı site kartıyla aynı genişlikte ızgara */
  assert.match(blok(".bo-sayfa .cms-kilit-alan"), /^display:grid;grid-template-columns:minmax\(0,1fr\);/);
  assert.doesNotMatch(blok(".bo-sayfa .cms-site"), /overflow/);
  assert.match(blok(".bo-sayfa .cms-site>.cms-duzen"), /border-radius:0 0 var\(--ck-r-lg\) var\(--ck-r-lg\)/);
  assert.match(blok(".bo-sayfa .cms-site>.eylemler"), /^flex-wrap:nowrap;/);
  assert.equal(blok(".bo-sayfa .cms-site>.eylemler>.cms-diger"), "flex:none;margin-left:auto");
  assert.equal(blok(".bo-sayfa .cms-diger .ck-acilir__oge--tehlike"), "color:var(--danger)", "Kaldır tehlike renginde (kit katmanı ezilir)");
  assert.match(blok(".bo-sayfa .cms-site>.cms-durum-k"), /margin:var\(--s2\) var\(--s4\) var\(--s1b\)/);
  /* ek2: dar ekranda düğme metninden dar küçülmez (390'da TR "Doğruladım, devam ettir" kenara dayanıyordu); sığmazsa satır kırılır (11e) */
  assert.match(SB, /\n  \.bo-sayfa \.cms-site>\.eylemler>\.btn\{padding-inline:var\(--s2b\)\}/, "≤768 iç boşluk --s2b");
  assert.doesNotMatch(SB, /\.cms-site>\.eylemler>\.btn\{min-width:0/, "düğme metninden dar küçülmez");
  const yeni = SB.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").map((l) => l.trim()).filter((l) => /cms-diger|cms-durum-k|cms-yayin|cms-dolu/.test(l.split("{")[0]));
  assert.ok(yeni.length >= 6, String(yeni.length));
  for (const l of yeni) for (const x of l.split("{")[0].split(/,(?![^(]*\))/)) assert.ok(x.trim().startsWith(".bo-sayfa "), l);
  assert.doesNotMatch(SB, /!important/);
  assert.doesNotMatch(SB, /cms-site:has\(>\.onay-k\)/, "sağ sütun kalktı");
});

/* ---- 10) değişmeyenler + ?v ---- */
test("10a değişmeyenler: hak/kota/kilit/plan dizeleri ve PRO_CAGRI aynen; B3 dizeleri yok; innerHTML ve satır içi stil yok", () => {
  for (const s of [
    "quota:['Bu ayki blog yazısı hakkın bitti. Hakkın gelecek ay yenilenir.','You’ve used this month’s blog posts. Your allowance renews next month.']",
    "daily_limit:['Bu site için bugünkü elle yazı hakkını kullandın (günde 1).",
    "var PRO_CAGRI=L('Pro’ya geç · 3.299 TL/ay, KDV dahil','Upgrade to Pro · $79/mo, VAT included');",
    "var PLAN_KILIT_AKTIF=['Planında otomatik blog yok; bu siteye yeni yazı hazırlanmaz ve site sıradaki yazı zamanında duraklatılır.",
    "var PLAN_ACILDI_SITE=['Planın artık otomatik blogu içeriyor. Yeniden yazı göndermek için Devam ettir’e bas.','Your plan now includes blog autopilot. Press Resume to start sending posts again.'];",
  ]) assert.ok(JS.includes(s), s.slice(0, 50));
  assert.doesNotMatch(JS, /Hak yenilenene kadar|hakkın iade edildi|Bu ayki blog hakkından 1 yazı düşer|hakkı geri verilmez|O gün yazı sınırına|O ayın blog yazısı hakkı/);
  assert.doesNotMatch(JS, /\.innerHTML\s*=|\.style\./);
});

test("10b ?v: cms.js f35 (2 sayfa) ve studyo-blog.css f49 (4 sayfa); eski sürümler hiçbir HTML'de yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  let js = 0, css = 0;
  for (const p of html) {
    const h = oku(p);
    assert.doesNotMatch(h, /\/assets\/cms\.js\?v=f(19|20|21|22|23|24|25|26|27)"/, p);
    assert.doesNotMatch(h, /\/assets\/studyo-blog\.css\?v=f(1[0-9]|2[0-9]|30)"/, p);
    js += (h.match(/\/assets\/cms\.js\?v=f48"/g) || []).length;
    css += (h.match(/\/assets\/studyo-blog\.css\?v=f58"/g) || []).length;
  }
  assert.equal(js, 2); assert.equal(css, 4);
  for (const p of ["blog-otomatik.html", "en/blog-autopilot.html"]) {
    assert.ok(oku(p).includes('<script src="/assets/cms.js?v=f48" defer></script>'), p);
    assert.ok(oku(p).includes('<link rel="stylesheet" href="/assets/studyo-blog.css?v=f58">'), p);
    assert.ok(oku(p).includes('cms.css?v=f24'), p + ": cms.css (obux6 ölü çip kuralları kalktı)");
  }
});

/* ---- 11) inceleme düzeltmeleri ---- */
test("11a kilitte Duraklat: Geri al'lı toast yok (devam ettirme plan ister), kısa kart notu \"Duraklatıldı.\"; geriAl kilitte istek atmaz", async () => {
  for (const en of [false, true]) {
    const c = yukle({ en }); kokKur(c); hazirla(c, [site()], [], { lim: { kilit: true } });
    c.sitelerCiz0();
    c.yanit = () => ({ _s: 200, ok: true, site: site({ state: "duraklatildi" }) });
    c.durum(site(), "pause", new Dugum("button")); await bosalt();
    assert.equal(c.toastlar.length, 0);
    assert.equal(c.kartNot["1"].m, en ? "Paused." : "Duraklatıldı.");
    c.geriAl(1); await bosalt();
    assert.deepEqual(c.istekler, ["POST /app/cms/1/pause"]);
  }
});

test("11b bayat toast: karttan devam ettirince, site listeden düşünce ya da yeniden çizimde etkin görünce Geri al toast'u kapanır", async () => {
  const kur = () => { const c = yukle(); kokKur(c); hazirla(c, [site()], []); c.sitelerCiz0(); c.kapanan = 0;
    c.window.ck.toast = (o) => { c.toastlar.push(o); return { kapat() { c.kapanan++; } }; };
    c.yanit = (yol) => ({ _s: 200, ok: true, site: site({ state: /pause$/.test(yol) ? "duraklatildi" : "aktif" }) }); return c; };
  let c = kur();
  c.durum(site(), "pause", new Dugum("button")); await bosalt();
  assert.equal(c.toastlar.length, 1); assert.equal(c.kapanan, 0, "duraklatılmış kart çizilince toast kalır");
  c.durum(site({ state: "duraklatildi" }), "resume", new Dugum("button")); await bosalt();
  assert.equal(c.kapanan, 1, "karttaki Devam ettir toast'u kapatır");
  c.sitelerCiz0(); assert.equal(c.kapanan, 1, "kapanmış toast ikinci kez kapatılmaz");
  /* yoklama siteyi etkin getirdi */
  c = kur(); c.durum(site(), "pause", new Dugum("button")); await bosalt();
  c.siteKoy(site({ state: "aktif" })); c.sitelerCiz0(); assert.equal(c.kapanan, 1);
  /* site listeden düştü */
  c = kur(); c.durum(site(), "pause", new Dugum("button")); await bosalt();
  c.veri.sites = []; c.sitelerCiz0(); assert.equal(c.kapanan, 1);
  /* ikinci Duraklat öncekini kapatır (site başına tek toast) */
  c = kur(); c.durum(site(), "pause", new Dugum("button")); await bosalt();
  c.duraklatToast(1); assert.equal(c.kapanan, 1); assert.equal(c.toastlar.length, 2);
});

test("11c e-posta: Değiştir de pasif (neden uyarının metni), tık formu açmaz; Doğruladım 403 → kısa uyarı notu, ikinci Hesap bağlantısı yok", async () => {
  for (const en of [false, true]) {
    const c = yukle({ en }); kokKur(c); const s = site({ state: "duraklatildi", last_error: "email_unverified" }); hazirla(c, [s], []);
    c.sitelerCiz0();
    const k = c.K.siteler.childNodes[0];
    const yd = k.sinifli("cms-yayin-degis")[0];
    assert.equal(yd.getAttribute("aria-disabled"), "true");
    assert.equal(yd.getAttribute("aria-describedby"), uyari(k).sinifli("ck-uyari__metin")[0].getAttribute("id"));
    yd.tikla(); await bosalt();
    assert.equal(k.sinifli("cms-duzen")[0].hidden, true); assert.deepEqual(c.istekler, []);
    c.yanit = () => ({ _s: 403, ok: false, error: "email_unverified" });
    c.durum(s, "resume", new Dugum("button")); await bosalt();
    const n = c.kartNot["1"];
    assert.equal(n.m, en ? "Your email still doesn’t look verified." : "E-posta adresin hâlâ doğrulanmamış görünüyor.");
    assert.equal(n.tur, "uyari"); assert.equal(n.bag, null);
    assert.notEqual(n.m, c.kaynakMetni("email_unverified"));
  }
  /* başka durumda email_unverified (ör. etkin sitede Şimdi yaz değil, devam) eski tam metin + bağlantı kalır */
  const c = yukle(); kokKur(c); hazirla(c, [site({ state: "duraklatildi" })], []);
  c.yanit = () => ({ _s: 403, ok: false, error: "email_unverified" });
  c.durum(site({ state: "duraklatildi" }), "resume", new Dugum("button")); await bosalt();
  assert.ok(c.kartNot["1"].bag, "uyarı kutusu yokken Hesap bağlantısı notta");
});

test("11d A5.1: anahtar hatasında Yeniden dene başarılıysa not yine reddedilirse yapılacağı söyler; öteki hatalarda yalnız \"Yeniden etkin.\"", async () => {
  for (const [le, ek] of [["auth", true], ["forbidden", true], ["timeout", false]]) for (const en of [false, true]) {
    const c = yukle({ en }); kokKur(c); const s = site({ state: "hata", last_error: le }); hazirla(c, [s], []);
    c.yanit = () => ({ _s: 200, ok: true, site: site() });
    c.durum(s, "resume", new Dugum("button")); await bosalt();
    const m = c.kartNot["1"].m;
    assert.equal(m, (en ? "Active again." : "Yeniden etkin.") + (ek ? " " + (en ? "If it’s rejected again, remove the site and connect it with a new key." : "Yine reddedilirse siteyi kaldırıp yeni anahtarla bağla.") : ""), le);
  }
});

test("11e CSS: yayın satırı eylem çizgisine yapışmaz (günlük sınır ipucu sonda olsa da), ≤768 px eylem satırı sığmazsa kırılır (ek2; önce ≤360), forced-colors'ta menü ayracı görünür", () => {
  assert.match(SB, /\n\.bo-sayfa \.cms-site>p:last-of-type,\.bo-sayfa \.cms-site>p:has\(\+\.eylemler\)\{padding-bottom:var\(--s3b\)\}/);
  assert.match(SB, /@media \(max-width:768px\)\{\n  \.bo-sayfa \.cms-site>\.eylemler\{flex-wrap:wrap\}\n  \.bo-sayfa \.cms-site>\.eylemler>\.btn\{min-width:auto\}\n\}/);
  const fc = SB.slice(SB.indexOf("@media (forced-colors:active){"));
  assert.match(fc, /\.bo-sayfa \.cms-diger \.ck-acilir__ayrac\{height:0;border-top:1px solid CanvasText\}/);
  assert.match(SB, /\n\.bo-sayfa \.cms-yayin-degis\[aria-disabled="true"\]\{color:var\(--ck-mute\);text-decoration:none;cursor:not-allowed\}/, "pasif Değiştir etkin bağlantı gibi görünmez");
  /* Değiştir yayın kutusuna odaklar (aria-label "Yayın biçimini değiştir" ile aynı beklenti) */
  assert.ok(govde("siteKart").includes("if(tetik===yd&&ab.oi)ab.oi.focus();else duz.querySelector('h4').focus();"), "obux7 G9.1: kart içi form başlığı h4");
});
