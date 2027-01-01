// node --test src/smc-cms-obux12.test.mjs — Otomatik blog obux12: obux1–11 sonrası kalanlar (obux11 PR.md "Sonraki iş", Berkay kararı olmayanlar).
// assets/cms.js IIFE sarmalı atılarak vm'de (küçük sahte DOM, sahte api ve kit; ağ yok) yüklenir.
// 1) Kart: tek kart yenilenince (başka kartta ayar formu açık) durum birincili tek kaynaktan (oncelikliSorun) öteki karta geçer; form kapanınca
//    açık formlu kart birincili yalnız en öncelikliyse geri alır (sayfada 0 ya da 2 data-birincil olmaz).
// 2) Sıradaki tarih: ana yer durum şeridi; kartın "Sonraki yazı" satırı tek etkin sitede yok, birden çok etkin sitede aynı kaynaktan (siradaki).
// 3) Liste: dar ekranda kırpılan başlık (içeriği silinmiş, adressiz yazı dahil) dokununca / Enter / Boşluk ile tamamını gösterir (role=button,
//    tabindex 0, aria-expanded); sığan başlık ve geniş ekran düz metin; açık başlık yeniden çizimde açık kalır.
// 4) 320 px Gönderilenler: düğmeli satırda rozet + düğmeler sarılan tek sıra (rozet düğmenin altına girmez). 5) Form: "Bilgileri değiştir"
//    ≤ 520 px'te "Bağlantı çalışıyor." ile üst satırda. 6) Kilitli segmentin kesik kenarı görünür (--edge). 7) cms.css ölü .cms-kaldir yok.
// 8) Değişmeyenler, ?v pinleri. İnceleme: form açıkken amber kart sırasından bağımsız formun Kaydet'i (1d).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const JS = oku("assets/cms.js");
const SB = oku("assets/studyo-blog.css");
const CC = oku("assets/cms.css");
const GOVDE = JS.slice(JS.indexOf("(function(){\n'use strict';") + "(function(){\n'use strict';".length, JS.lastIndexOf("})();"));
const govde = (ad) => { const i = JS.indexOf("function " + ad + "("); assert.ok(i >= 0, ad); const j = JS.indexOf("\nfunction ", i + 1); return JS.slice(i, j < 0 ? JS.length : j); };

/* 25 Aralık 2026 14:00 İstanbul (11:00 UTC) */
const T0 = Date.UTC(2026, 11, 25, 11, 0, 0);
const SA = 36e5, GN = 864e5;
const sql = (ms) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
const ist10 = (y, m, g) => Date.UTC(y, m, g, 7, 0, 0);

/* sahte DOM: başlık (strong) 60 karakteri aşınca dar ekranda iki satıra sığmıyor sayılır (scrollHeight > clientHeight) */
class Dugum {
  constructor(tag, text) { this.tagName = tag ? tag.toUpperCase() : "#text"; this.localName = tag || "#text"; this.childNodes = []; this.at = {}; this.className = ""; this._t = text == null ? "" : String(text); this.hidden = false; this.parentNode = null; this.dinle = {}; this.isConnected = true; this.value = ""; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.childNodes.push(c); return c; }
  insertBefore(c, ref) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; const i = this.childNodes.indexOf(ref); if (i < 0) this.childNodes.push(c); else this.childNodes.splice(i, 0, c); return c; }
  removeChild(c) { this.childNodes = this.childNodes.filter((x) => x !== c); c.parentNode = null; return c; }
  replaceChild(n, o) { const i = this.childNodes.indexOf(o); if (i >= 0) { this.childNodes[i] = n; n.parentNode = this; o.parentNode = null; } return o; }
  get firstChild() { return this.childNodes[0] || null; }
  get id() { return this.at.id; }
  get scrollHeight() { return this.localName === "strong" && this.ctx && this.ctx.dar && this.getAttribute("aria-expanded") !== "true" && this.textContent.length > 60 ? 40 : 20; }
  get clientHeight() { return 20; }
  setAttribute(k, v) { this.at[k] = String(v); if (k === "hidden") this.hidden = true; }
  getAttribute(k) { return k in this.at ? this.at[k] : null; }
  hasAttribute(k) { return k in this.at; }
  removeAttribute(k) { delete this.at[k]; }
  addEventListener(t, f) { (this.dinle[t] ||= []).push(f); }
  ates(t, e = {}) { const o = { preventDefault() { o.defaultPrevented = true; }, target: this, ...e }; for (const f of this.dinle[t] || []) f(o); return o; }
  tikla() { this.ates("click"); }
  click() { this.ates("click"); }
  scrollIntoView() { this.kaydi = true; }
  focus() { this.odak = true; this.ctx && (this.ctx.document.activeElement = this); }
  contains(x) { for (let e = x; e; e = e.parentNode) if (e === this) return true; return false; }
  closest() { return null; }
  getClientRects() { return [1]; }
  get textContent() { return this.tagName === "#text" ? this._t : this._t + this.childNodes.map((c) => c.textContent).join(""); }
  set textContent(v) { this.childNodes = []; this._t = v == null ? "" : String(v); }
  get classList() { const s = this; return { contains: (c) => s.className.split(/\s+/).includes(c), toggle: (c, f) => { const l = s.className.split(/\s+/).filter(Boolean), v = l.includes(c), on = f === undefined ? !v : !!f; if (on && !v) l.push(c); if (!on && v) l.splice(l.indexOf(c), 1); s.className = l.join(" "); return on; }, add() {}, 0: s.className.split(/\s+/)[0] }; }
  tumu(f, out = []) { for (const c of this.childNodes) { if (c.tagName !== "#text") { if (f(c)) out.push(c); c.tumu(f, out); } } return out; }
  sinifli(...k) { return this.tumu((e) => k.every((x) => e.className.split(/\s+/).includes(x))); }
  querySelector(sec) { let m = /^\.([\w-]+):not\(\[hidden\]\)$/.exec(sec); if (m) return this.sinifli(m[1]).filter((x) => !x.hidden)[0] || null;
    m = /^\.([\w-]+)$/.exec(sec); if (m) return this.sinifli(m[1])[0] || null;
    m = /^([a-z0-9]+)$/.exec(sec); if (m) return this.tumu((e) => e.localName === m[1])[0] || null;
    const a = /^\[([\w-]+)="([^"]*)"\]$/.exec(sec); return a ? this.tumu((e) => e.getAttribute(a[1]) === a[2])[0] || null : null; }
  querySelectorAll(sec) { const m = /^\.([\w-]+)$/.exec(sec); return m ? this.sinifli(m[1]) : []; }
  dugme(re) { return this.tumu((e) => (e.tagName === "BUTTON" || e.tagName === "A") && re.test(e.textContent))[0] || null; }
}

function yukle({ en = false, dar = false } = {}) {
  const D = class extends Date { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } };
  const GV = new Dugum("div"), DURUM = new Dugum("p"), NOT = new Dugum("div");
  const document = { documentElement: { getAttribute: (k) => (k === "lang" ? (en ? "en" : "tr") : null) }, createElement: (t) => { const x = new Dugum(t); x.ctx = ctx; return x; }, createTextNode: (t) => new Dugum(null, t), body: null, activeElement: null,
    addEventListener() {}, querySelector: (s) => (s === "#cms-durum" ? DURUM : s === "#cms-govde" ? GV : s === "#not" ? NOT : s === "#cms" ? GV : null), contains: () => true };
  const window = { sessionStorage: { getItem: () => null, setItem() {} }, scrollY: 0, scrollTo() {}, matchMedia: (q) => ({ matches: q === "(max-width:768px)" && ctx.dar }), requestAnimationFrame: (f) => f(), addEventListener() {} };
  window.crypto = globalThis.crypto;
  const ctx = { document, window, location: { search: "", pathname: "/blog-otomatik", hash: "" }, history: { state: null, replaceState() {} }, URLSearchParams, crypto: globalThis.crypto, Intl, Date: D, URL, Math, JSON, Promise, console, RegExp,
    setTimeout: () => 0, clearTimeout() {}, requestAnimationFrame: (f) => f(), dar };
  vm.runInNewContext(GOVDE + "\n;this.kur=function(v){veri=v;hataYardim={}};this.Kal=function(){return K};", ctx);
  Object.assign(ctx, { GV, DURUM, istekler: [] });
  ctx.api = { istek: (yol, yontem) => { ctx.istekler.push(yontem + " " + yol); return Promise.resolve({ _s: 200, ok: true }); }, bosMu: () => false, mesgul: () => () => {}, genelHata() {}, bildir() {} };
  window.ck = { onayla() {}, baslat() {} };
  return ctx;
}
const site = (o = {}) => ({ id: 1, platform: "wordpress", provider: "wordpress", label: "Kuzey Blog", base_url: "https://blog.kuzey.com", hint: "x7Qa", state: "aktif", last_error: null, auto_publish: 0, per_week: 2, days: [2, 4], hour: 10, lang: "tr", length: "medium", tone: "samimi", next_run_at: sql(ist10(2026, 11, 29)), ...o });
const yazi = (o = {}) => ({ id: 1, cms_site_id: 1, title: "Başlık", state: "hazir", mode: "draft", remote_url: null, last_error: null, created_at: sql(T0 - SA), slot: null, publish_at: null, has_content: true, send_now: 0, content_deleted: false, ...o });
function hazirla(c, sites, posts = [], lim = {}) {
  c.kur({ providers: [{ id: "wordpress", name: "WordPress", auth: "key", ready: true, fields: [] }], unsupported: [], sites, posts, limits: { sites: Math.max(1, sites.length), used: sites.length, per_week_max: 7, kilit: false, sinirsiz: false, ...lim }, quota: { lb_used: 2, lb_limit: 20, lb_ek: 0, sinirsiz: false } });
  c.ciz(); return c.Kal();
}
const birincilSay = (c) => c.Kal().siteler.tumu((x) => x.hasAttribute("data-birincil")).length;
const durumB = (c, id) => c.kartBul(id).sinifli("ck-uyari__eylem")[0].childNodes[0];
/* sınıf sırası classList.toggle ile değişebilir: küme olarak karşılaştır */
const sinif = (b) => b.className.split(/\s+/).filter(Boolean).sort().join(" ");
const ANA = "btn btn-ana btn-kucuk", CIZGI = "btn btn-cizgi btn-kucuk";
const formAcik = (c, id) => !c.kartBul(id).sinifli("cms-duzen")[0].hidden;
const ayarDugme = (c, id) => c.kartBul(id).sinifli("eylemler")[0].childNodes.find((x) => x.getAttribute("data-eylem") === "ayar");
const vazgec = (c, id) => c.kartBul(id).sinifli("cms-duzen")[0].dugme(/^(Vazgeç|Cancel)$/);

test("1a tek kart yenilenince birincil öteki karta geçer: A (hata) düzelir, B'nin formu açık → B btn-ana (form açıkken data-birincil formda), kapanınca B'de", () => {
  const c = yukle();
  hazirla(c, [site({ id: 1, label: "Kuzey", state: "hata", last_error: "auth" }), site({ id: 2, label: "Güney", state: "duraklatildi", next_run_at: null })]);
  assert.deepEqual([sinif(durumB(c, 1)), durumB(c, 1).hasAttribute("data-birincil")], [ANA, true]);
  assert.deepEqual([sinif(durumB(c, 2)), durumB(c, 2).hasAttribute("data-birincil")], [CIZGI, false]);
  ayarDugme(c, 2).tikla();
  assert.ok(formAcik(c, 2));
  /* A düzeldi; açık form yüzünden yalnız A yeniden çizilir (kartYenile) */
  c.siteKoy(site({ id: 1, label: "Kuzey", state: "aktif" }));
  c.kartYenile(1);
  assert.ok(formAcik(c, 2), "B'nin formu ve girilenler yerinde");
  assert.equal(c.kartBul(1).sinifli("cms-durum-k").length, 0, "A'da sorun kutusu yok");
  assert.equal(sinif(durumB(c, 2)), ANA, "en öncelikli artık B");
  assert.equal(durumB(c, 2).hasAttribute("data-birincil"), false, "form açıkken amber formun Kaydet'inde");
  const kay = c.kartBul(2).sinifli("cms-duzen")[0].dugme(/^Ayarları kaydet$/);
  assert.ok(kay.hasAttribute("data-birincil"));
  vazgec(c, 2).tikla();
  assert.equal(formAcik(c, 2), false);
  assert.equal(durumB(c, 2).hasAttribute("data-birincil"), true, "önce: 0 birincil kalıyordu");
  assert.equal(birincilSay(c), 1);
});

test("1b ters yön: A (duraklatıldı, birincil) formu açıkken B hataya düşer → A çizgi düğme, B btn-ana ama amber formun Kaydet'inde; form kapanınca B'de (2 olmaz)", () => {
  for (const en of [false, true]) {
    const c = yukle({ en });
    hazirla(c, [site({ id: 1, label: "Kuzey", state: "duraklatildi", next_run_at: null }), site({ id: 2, label: "Güney" })]);
    assert.equal(durumB(c, 1).hasAttribute("data-birincil"), true);
    ayarDugme(c, 1).tikla();
    assert.equal(durumB(c, 1).hasAttribute("data-birincil"), false);
    c.siteKoy(site({ id: 2, label: "Güney", state: "hata", last_error: "forbidden" }));
    c.kartYenile(2);
    assert.deepEqual([sinif(durumB(c, 2)), durumB(c, 2).hasAttribute("data-birincil")], [ANA, false], "A'nın formu açık: amber formun Kaydet'i (O4)");
    assert.equal(sinif(durumB(c, 1)), CIZGI, "A artık ikincil");
    assert.equal(birincilSay(c), 1, "yalnız A'nın Kaydet'i");
    vazgec(c, 1).tikla();
    assert.equal(durumB(c, 1).hasAttribute("data-birincil"), false, "önce: kapanınca A'ya geri yazılıyordu (2 birincil)");
    assert.equal(durumB(c, 2).hasAttribute("data-birincil"), true, "form kapanınca birincil en öncelikli karta (B) döner");
    assert.equal(birincilSay(c), 1);
  }
});

test("1d inceleme: form açıkken amber kart sırasından bağımsız formun Kaydet'i (hata kartı önde ya da arkada); kapanınca hata kartında; panel.js sınıfı silinmez", () => {
  for (const en of [false, true]) for (const hataOnde of [true, false]) {
    const c = yukle({ en });
    const H = site({ id: 1, label: "Kuzey", state: "hata", last_error: "auth" }), P = site({ id: 2, label: "Güney", state: "duraklatildi", next_run_at: null });
    hazirla(c, hataOnde ? [H, P] : [P, H]);
    assert.deepEqual([durumB(c, 1).hasAttribute("data-birincil"), durumB(c, 2).hasAttribute("data-birincil")], [true, false]);
    /* panel.js amber düğmeye ck-btn--birincil ekler; eşitleme onu silmemeli */
    durumB(c, 1).className += " ck-btn--birincil";
    ayarDugme(c, 2).tikla();
    assert.ok(formAcik(c, 2));
    const kay = c.kartBul(2).sinifli("cms-duzen")[0].dugme(en ? /^Save settings$/ : /^Ayarları kaydet$/);
    assert.ok(kay.hasAttribute("data-birincil"), "Kaydet amber adayı");
    assert.equal(durumB(c, 1).hasAttribute("data-birincil"), false, "önce: hata kartı öndeyse amber onun Yeniden dene'sinde kalıyordu");
    assert.equal(birincilSay(c), 1, hataOnde ? "hata önde" : "hata arkada");
    assert.equal(sinif(durumB(c, 1)), "btn btn-ana btn-kucuk ck-btn--birincil", "classList: panel.js sınıfı yerinde");
    vazgec(c, 2).tikla();
    assert.deepEqual([durumB(c, 1).hasAttribute("data-birincil"), durumB(c, 2).hasAttribute("data-birincil")], [true, false]);
    assert.equal(birincilSay(c), 1);
  }
});

test("1c tek kaynak: birincilEsitle oncelikliSorun'dan okur; kart düğmesi ve formu kartta saklanır; kartYenile sonunda çağrılır", () => {
  assert.match(govde("birincilEsitle"), /var os=oncelikliSorun\(\)\.ss/);
  assert.match(govde("birincilEsitle"), /var formAcik=l\.some\(/);
  assert.match(govde("birincilEsitle"), /b\.classList\.toggle\('btn-ana',bas\);b\.classList\.toggle\('btn-cizgi',!bas\);/);
  assert.doesNotMatch(govde("birincilEsitle"), /b\.className=/);
  assert.match(govde("kartYenile"), /replaceChild\(siteKart\(s\),eski\);else K\.siteler\.removeChild\(eski\);[\s\S]*birincilEsitle\(\);/);
  assert.match(govde("siteKart"), /kart\._durumB=birincil;/);
  assert.match(govde("siteKart"), /kart\._not=sn;kart\._duz=duz;/);
  assert.doesNotMatch(govde("siteKart"), /if\(!bas\)birincil=null/);
});

test("2 sıradaki tarih: tek etkin sitede kartta 'Sonraki yazı' yok (şerit ana yer); birden çok etkin sitede kartta aynı kaynaktan; TR + EN", () => {
  const P = [yazi({ id: 30, title: "Nakit akışı", publish_at: sql(ist10(2026, 11, 26)), slot: sql(ist10(2026, 11, 26)) })];
  for (const en of [false, true]) {
    const c = yukle({ en });
    let K = hazirla(c, [site()], P);
    assert.equal(K.siteler.sinifli("bag-kim").length, 0, "tek site: kart satırı yok");
    const kpi = K.ozet.sinifli("ck-kpi")[0];
    assert.equal(kpi.sinifli("ck-kpi__etiket")[0].textContent, en ? "Up next" : "Sıradaki");
    assert.match(kpi.sinifli("ck-kpi__deger")[0].textContent, en ? /^Tomorrow at 10:00$/ : /^Yarın saat 10:00$/, "şerit sıradaki zamanı söyler");
    /* ikinci site duraklatılmış: etkin site yine tek */
    K = hazirla(c, [site(), site({ id: 2, label: "Güney", state: "duraklatildi", next_run_at: null })], P);
    assert.equal(K.siteler.sinifli("bag-kim").length, 0, "duraklatılmış ikinci site: kart satırı yok");
    /* iki etkin site: her kartta kendi sıradakisi (siradaki, O9) */
    K = hazirla(c, [site(), site({ id: 2, label: "Güney", next_run_at: sql(ist10(2026, 11, 30)) })], P);
    const kb = K.siteler.sinifli("bag-kim").map((x) => x.textContent);
    assert.equal(kb.length, 2);
    assert.equal(kb[0], (en ? "Next post: " : "Sonraki yazı: ") + c.siraMetni(c.siradaki(c.siteBul(1)), c.siteBul(1), true));
    assert.match(kb[0], en ? /26 December (at )?10:00 \(Istanbul\) · Ready$/ : /26 Aralık 10:00 \(İstanbul\) · Hazır$/);
    assert.match(kb[1], en ? /30 December (at )?10:00 \(Istanbul\) · Scheduled$/ : /30 Aralık 10:00 \(İstanbul\) · Planlı$/);
  }
  assert.match(govde("cokEtkin"), /s\.state==='aktif'/);
});

const UZUN = "B2B finans ekiplerinin e-fatura, e-arşiv ve e-defter geçişinde dikkat etmesi gereken yirmi kritik nokta";
const LISTE = () => [
  yazi({ id: 30, title: UZUN + " (hazır)", publish_at: sql(ist10(2026, 11, 26)), slot: sql(ist10(2026, 11, 26)) }),
  yazi({ id: 71, state: "gonderildi", title: UZUN + " (silinmiş)", remote_url: null, content_deleted: true, created_at: sql(T0 - 6 * GN), slot: sql(T0 - 5 * GN) }),
  yazi({ id: 74, state: "gonderildi", title: "Kısa başlık", remote_url: "https://blog.kuzey.com/?p=5", created_at: sql(T0 - 9 * GN), slot: sql(T0 - 8 * GN) }),
];
const baslik = (c, liste, id) => c.Kal()[liste].querySelector('[data-yazi="' + id + '"]').sinifli("rw-t")[0];

test("3a dar ekran: kırpılan başlık (içeriği silinmiş, adressiz dahil) düğme olur; dokununca, Enter ve Boşluk ile açılır/kapanır; sığan başlık düz metin", () => {
  for (const en of [false, true]) {
    const c = yukle({ en, dar: true });
    hazirla(c, [site()], LISTE());
    const s = baslik(c, "yazilar", 71), h = baslik(c, "sira", 30), k = baslik(c, "yazilar", 74);
    assert.equal(c.guvenliUrl(LISTE()[1].remote_url), "", "silinmiş yazının sitede adresi yok (Sitede aç yok)");
    for (const t of [s, h]) assert.deepEqual([t.getAttribute("role"), t.getAttribute("tabindex"), t.getAttribute("aria-expanded"), t.localName], ["button", "0", "false", "strong"]);
    assert.deepEqual([k.getAttribute("role"), k.getAttribute("tabindex"), k.getAttribute("aria-expanded")], [null, null, null], "sığan başlık düğme değil");
    assert.equal(s.textContent, UZUN + " (silinmiş)", "erişilebilir ad tam başlık");
    /* dokunma (liste kabındaki tek dinleyici, olay başlıktan kabarcıklanır) */
    c.Kal().yazilar.ates("click", { target: s });
    assert.equal(s.getAttribute("aria-expanded"), "true");
    c.Kal().yazilar.ates("click", { target: s });
    assert.equal(s.getAttribute("aria-expanded"), "false");
    /* klavye: Enter ve Boşluk açar/kapatır, varsayılan (kaydırma) engellenir; öteki tuş bir şey yapmaz */
    let o = c.Kal().sira.ates("keydown", { target: h, key: "Enter" });
    assert.equal(h.getAttribute("aria-expanded"), "true"); assert.equal(o.defaultPrevented, true);
    o = c.Kal().sira.ates("keydown", { target: h, key: " " });
    assert.equal(h.getAttribute("aria-expanded"), "false"); assert.equal(o.defaultPrevented, true);
    o = c.Kal().sira.ates("keydown", { target: h, key: "a" });
    assert.equal(h.getAttribute("aria-expanded"), "false"); assert.notEqual(o.defaultPrevented, true);
    /* düğme olmayan başlığa tık bir şey yapmaz; satırdaki başka öğeye tık başlığı açmaz */
    c.Kal().yazilar.ates("click", { target: k });
    assert.equal(k.getAttribute("aria-expanded"), null);
    c.Kal().yazilar.ates("click", { target: c.Kal().yazilar.querySelector('[data-yazi="71"]').sinifli("rozet")[0] });
    assert.equal(s.getAttribute("aria-expanded"), "false");
  }
});

test("3b açık başlık yeniden çizimde açık kalır; geniş ekranda düğme değil; Gönderilenler'de gör odağı tabindex 0'ı bozmaz", () => {
  const c = yukle({ dar: true });
  hazirla(c, [site()], LISTE());
  c.Kal().yazilar.ates("click", { target: baslik(c, "yazilar", 71) });
  c.yazilarCiz0();
  const t = baslik(c, "yazilar", 71);
  assert.equal(t.getAttribute("aria-expanded"), "true", "yoklama / yeniden çizim açığı kapatmaz");
  c.gonderilenGit("71");
  assert.equal(t.getAttribute("tabindex"), "0", "odak için -1'e çekilmez (klavyeyle yine ulaşılır)");
  assert.equal(c.document.activeElement, t);
  /* geniş ekran: kırpma yok, düğme değil */
  c.dar = false; c.baslikKirp(c.Kal().yazilar); c.baslikKirp(c.Kal().sira);
  for (const x of [baslik(c, "yazilar", 71), baslik(c, "sira", 30)]) assert.deepEqual([x.getAttribute("role"), x.getAttribute("tabindex"), x.getAttribute("aria-expanded")], [null, null, null]);
  const g = yukle();
  hazirla(g, [site()], LISTE());
  assert.equal(g.Kal().yazilar.tumu((x) => x.getAttribute("role") === "button").length + g.Kal().sira.tumu((x) => x.getAttribute("role") === "button").length, 0, "geniş ekranda düğme başlık yok");
  /* yeniden boyutlandırma ve yazı tipi yüklenince yeniden ölçülür (tek kare) */
  assert.match(JS, /window\.addEventListener\('resize',baslikKirpSonra\)/);
  assert.match(JS, /d\.fonts\.ready\.then\(baslikKirpSonra\)/);
});

test("3c CSS: ≤ 768 px kırpma iki satır; düğme başlıkta imleç + odak halkası; açıkken kırpma yok; .bo-sayfa altında, !important yok", () => {
  const i = SB.indexOf("  .bo-sayfa .cms-yazi .rw-t{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;overflow:hidden}");
  assert.ok(i > 0);
  const m = SB.lastIndexOf("@media (max-width:768px){", i);
  const blok = SB.slice(m, SB.indexOf("\n}\n", i));
  assert.ok(blok.includes('.bo-sayfa .cms-yazi .rw-t[role="button"]{border-radius:var(--r-s);cursor:pointer}'));
  assert.ok(blok.includes('.bo-sayfa .cms-yazi .rw-t[role="button"]:focus-visible{outline:var(--odak-kalin) solid var(--focus);outline-offset:var(--odak-aralik)}'));
  assert.ok(blok.includes('.bo-sayfa .cms-yazi .rw-t[aria-expanded="true"]{display:block;-webkit-line-clamp:none;line-clamp:none;overflow:visible}'));
  assert.equal(JS.includes("var DAR_EKRAN='(max-width:768px)'"), true, "JS eşiği CSS ile aynı");
});

test("4 320 px Gönderilenler: düğmeli satır ≤ 768 px'te sarılan tek sıra (rozet + düğmeler); başlık/not/panel tam satır; satır anatomisi aynı", () => {
  const i = SB.indexOf(".bo-sayfa .cms-yazi-liste>.cms-yazi:has(>.rw-a){display:flex;flex-wrap:wrap;align-items:center;column-gap:var(--s3)}");
  assert.ok(i > 0);
  const m = SB.lastIndexOf("@media (max-width:768px){", i);
  assert.ok(m > 0 && SB.indexOf("\n}\n", m) > i, "kural dar ekran bloğunda (geniş ekran ızgarası değişmez)");
  for (const r of [".bo-sayfa .cms-yazi:has(>.rw-a)>:is(.rw-b,.bildirim,.cms-yakin-panel){flex:1 1 100%}", ".bo-sayfa .cms-yazi:has(>.rw-a)>.rozet{flex:0 1 auto}",
    ".bo-sayfa .cms-yazi:has(>.rw-a)>.rw-a{flex:0 1 auto;margin-inline-start:auto}"]) assert.ok(SB.indexOf(r, m) > 0, r);
  /* geniş ekran alt ızgarası aynen */
  assert.ok(SB.includes("  .bo-sayfa .cms-yazi-liste>.cms-yazi{grid-column:1/-1;grid-template-columns:subgrid;align-items:center;column-gap:var(--s4)}"));
  const c = yukle();
  hazirla(c, [site()], LISTE());
  const li = c.Kal().yazilar.querySelector('[data-yazi="74"]');
  assert.deepEqual(li.childNodes.map((x) => x.className.split(" ")[0]), ["rw-b", "rozet", "rw-a"]);
  assert.equal(li.sinifli("rozet")[0].textContent, "Sitene gönderildi (taslak)");
});

test("5 form: bağlantı ayrıntısı ayrı span; ≤ 520 px'te başlık + Bilgileri değiştir üst satırda, ayrıntı altta; geniş ekran flex aynen", () => {
  assert.match(govde("adim2Ciz"), /el\('strong',null,L\('Bağlantı çalışıyor\.','Connection works\.'\)\),d\.createTextNode\(' '\),el\('span','cms-hesap-ayrinti',baglantiOzet\(a,hesap\)\)/);
  assert.match(govde("adim2Ciz"), /var degis=el\('button','btn btn-hafif btn-kucuk',L\('Bilgileri değiştir','Change details'\),\{type:'button'\}\)/, "düğme metni aynen");
  const m = CC.indexOf("@media (max-width:520px){\n  .cms-hesap{");
  assert.ok(m > 0);
  const blok = CC.slice(m, CC.indexOf("\n}\n", m));
  for (const r of [".cms-hesap{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:var(--s1) var(--s2)}",
    ".cms-hesap>.ck-uyari__govde,.cms-hesap .cms-hesap-ozet{display:contents}", ".cms-hesap .cms-hesap-ozet>strong{grid-column:1;grid-row:1}",
    ".cms-hesap .cms-hesap-ayrinti{grid-column:1/-1;grid-row:2}", ".cms-hesap>.ck-uyari__eylem{grid-column:2;grid-row:1;margin:0;justify-self:end}"]) assert.ok(blok.includes(r), r);
  assert.ok(CC.includes("\n.cms-hesap{flex-wrap:wrap;align-items:center;row-gap:var(--s1)}\n"), "taban kural aynen");
});

test("6 kilitli segment: kesik kenar --edge (segmentte saydamdı); dolgusuz, üstü çizili; forced-colors GrayText aynen", () => {
  assert.ok(CC.includes(".cms-siklik .secim input:disabled+label{border-color:var(--edge);background:transparent;border-style:dashed;color:var(--ink2);cursor:not-allowed;text-decoration:line-through}"));
  /* özgüllük: .segment .secim label (kenar saydam) ve seçili segment kuralından yüksek değilse kenar yine görünmez */
  assert.match(oku("assets/studyo-hesap.css"), /\.segment \.secim label\{border-color:transparent;/);
  assert.ok(CC.includes("  .cms-siklik .secim input:disabled+label{color:GrayText;border-color:GrayText}"));
  for (const t of [/--edge:#85858f/, /--edge:#72727c/]) assert.match(oku("assets/tokens.css"), t, "açık ve koyu temada alan kenarı belirteci");
});

test("7 cms.css ölü .cms-kaldir kuralı yok; kaldırma diyaloğu id'leri yerinde", () => {
  assert.doesNotMatch(CC, /\.cms-kaldir\{/);
  assert.match(JS, /\$\('#dlg-cms-kaldir'\)/);
  for (const p of ["blog-otomatik.html", "en/blog-autopilot.html"]) assert.match(oku(p), /id="cms-kaldir-evet"/);
});

test("8 değişmeyenler + ?v: cms.js f38, cms.css f23 (Otomatik blog TR + EN), studyo-blog.css f52 (4 sayfa); eski f36–f37 / f21–f22 / f50–f51 hiçbir HTML'de yok; pinler", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  let js = 0, cc = 0, sb = 0;
  for (const p of html) {
    const h = oku(p);
    assert.doesNotMatch(h, /\/assets\/cms\.js\?v=(?!f48")/, p); assert.doesNotMatch(h, /\/assets\/cms\.css\?v=(?!f24")/, p); assert.doesNotMatch(h, /\/assets\/studyo-blog\.css\?v=(?!f58")/, p);
    js += (h.match(/\/assets\/cms\.js\?v=f48"/g) || []).length; cc += (h.match(/\/assets\/cms\.css\?v=f24"/g) || []).length; sb += (h.match(/\/assets\/studyo-blog\.css\?v=f58"/g) || []).length;
  }
  assert.deepEqual([js, cc, sb], [2, 2, 4]);
  assert.match(read("./hak-yonetici-istemci.test.mjs"), /"cms\.js": \["f48", "f47", "f46", "f45", "f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", /);
  assert.match(read("./studyo-deneme-kilit.test.mjs"), /"cms\.js": "f48"[\s\S]*"cms\.css": "f24"[\s\S]*"studyo-blog\.css": "f58"/);
  /* değişmeyenler: hak/plan/kilit dizeleri ve PRO_CAGRI, satır içi stil / innerHTML yok, yeni kurallarda amber ve !important yok */
  for (const x of ["PLAN_KILIT_AKTIF", "PLAN_DUSTU", "PRO_CAGRI"]) assert.ok(JS.includes(x), x);
  assert.doesNotMatch(JS.replace(/\/\*[\s\S]*?\*\//g, ""), /innerHTML|\.style\.|setAttribute\('style'/);
  const yeni = [SB.slice(SB.indexOf("/* obux12 (obux6 7b)"), SB.indexOf(".bo-sayfa .cms-yazi:has(>.rw-a)>.rw-a{") + 80), CC.slice(CC.indexOf("/* obux12 (obux9 kalanı): dar"), CC.indexOf("justify-self:end}") + 20)].join("\n");
  assert.doesNotMatch(yeni, /!important|--accent|amber/);
});
