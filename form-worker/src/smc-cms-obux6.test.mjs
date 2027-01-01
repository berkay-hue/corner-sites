// node --test src/smc-cms-obux6.test.mjs — Otomatik blog obux6: tek "Sıradaki yazılar" + "Gönderilenler", satır anatomisi, satır eylemleri
// (obux YOL §obux6, §2 O5/O7/O8). assets/cms.js IIFE sarmalı atılarak vm'de (küçük sahte DOM, sahte api ve kit; ağ yok) yüklenir.
// 1) A4.3 / G3.2 / E2.3 (O7): çip şeridi + Yaklaşan tek listede; sıra: elle istenen (publish_at null) yazı, gerçek yazılar (publish_at'a
//    göre), planlı boş slotlar (soluk, eylemsiz); en çok 5 satır; kilitte ve duraklatılmış sitede planlı slot yok. Açıklama tek satır.
// 2) Gönderilenler: gonderildi, yayinlandi, basarisiz, kota, iptal, gonderiliyor; hazir ve uretiliyor yok (aynı başlık sayfada bir kez).
// 3) G4.1 (O8): ul.rows > li.rw; div role=list ve sheet yok; başlık .rw-t, meta .rw-m, rozet satırın ucunda.
// 4) G4.3: Sıradaki: "Önizle" + "Diğer" (Düzenle, Ertele, Şimdi paylaş, ayraç, Atla); Gönderilenler: "Sitede aç" + "Diğer" (LinkedIn'e /
//    Instagram'a uyarla) + "Tekrar gönder" (O5 adı; kurtarma eylemi menüye gizlenmez). Menü adı "Diğer işlemler: {başlık}". ≤2 düğme + Diğer.
// 5) E3.3 istemci yarısı: keep_until varsa "Tekrar göndermek için son an: … (İstanbul)" (obux9 saatli), alan yoksa satır yok.
// 6) G4.5 + E3.7: "Son 30 yazı" notu; ilk 10 satır, sonra "Daha fazla göster (n)"; tık hepsini gösterir, odak ilk yeni satırda.
// 7) G4.6: satırlarda aria-live / role=status yok; duyuru sayfanın tek durum satırından (#cms-durum).
// 8) Paneller: Önizle (aria-expanded) / Düzenle / Ertele açılır; açık panel ya da odak listedeyken yoklama listeyi çizmez (koru).
//    Onay tetikleyicisi Diğer'in aria-expanded'ına dokunmaz. Liste adları öteki metinlerde (kart, elle yazı notu, tekrar gönder notu).
// 9) CSS: satır kuralları .bo-sayfa altında; liste kartı overflow kırpmaz (menü paneli); ölü çip kuralları kalktı. 10) ?v pinleri.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const JS = oku("assets/cms.js");
const SB = oku("assets/studyo-blog.css");
const CC = oku("assets/cms.css");
const GOVDE = JS.slice(JS.indexOf("(function(){\n'use strict';") + "(function(){\n'use strict';".length, JS.lastIndexOf("})();"));
const govde = (ad) => { const i = JS.indexOf("function " + ad + "("); assert.ok(i >= 0, ad); const j = JS.indexOf("\nfunction ", i + 1); return JS.slice(i, j < 0 ? JS.length : j); };

/* sabit zaman: 25 Aralık 2026 Cuma 14:00 İstanbul (11:00 UTC) */
const T0 = Date.UTC(2026, 11, 25, 11, 0, 0);
const SA = 36e5, GUN = 864e5;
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
  focus() { this.odak = true; this.ctx && (this.ctx.document.activeElement = this); }
  contains(x) { for (let e = x; e; e = e.parentNode) if (e === this) return true; return false; }
  get textContent() { return this.tagName === "#text" ? this._t : this._t + this.childNodes.map((c) => c.textContent).join(""); }
  set textContent(v) { this.childNodes = []; this._t = v == null ? "" : String(v); }
  get classList() { const s = this; return { contains: (c) => s.className.split(/\s+/).includes(c), toggle() {}, 0: s.className.split(/\s+/)[0] }; }
  tumu(f, out = []) { for (const c of this.childNodes) { if (c.tagName !== "#text") { if (f(c)) out.push(c); c.tumu(f, out); } } return out; }
  sinifli(...k) { return this.tumu((e) => k.every((x) => e.className.split(/\s+/).includes(x))); }
  /* ".sinif", ".sinif:not([hidden])" ve '[ad="değer"]' seçicileri */
  querySelector(sec) { let m = /^\.([\w-]+):not\(\[hidden\]\)$/.exec(sec); if (m) return this.sinifli(m[1]).filter((x) => !x.hidden)[0] || null;
    m = /^\.([\w-]+)$/.exec(sec); if (m) return this.sinifli(m[1])[0] || null;
    const a = /^\[([\w-]+)="([^"]*)"\]$/.exec(sec); return a ? this.tumu((e) => e.getAttribute(a[1]) === a[2])[0] || null : null; }
  querySelectorAll(sec) { const m = /^\.([\w-]+)$/.exec(sec); return m ? this.sinifli(m[1]) : []; }
  dugme(re) { return this.tumu((e) => (e.tagName === "BUTTON" || e.tagName === "A") && re.test(e.textContent))[0] || null; }
}
const DURUM = new Dugum("p"); /* #cms-durum */
function yukle({ en = false, t0 = T0, onay = null, kit = true, aciklik = false } = {}) {
  const document = { documentElement: { getAttribute: (k) => (k === "lang" ? (en ? "en" : "tr") : null) }, createElement: (t) => { const x = new Dugum(t); x.ctx = ctx; return x; }, createTextNode: (t) => new Dugum(null, t), body: null, activeElement: null,
    querySelector: (s) => (s === "#cms-durum" ? DURUM : (ctx.K && [ctx.K.sira, ctx.K.yazilar].map((k) => k && k.querySelector(s)).find(Boolean)) || null) };
  const zaman = [];
  const window = { sessionStorage: { getItem: () => null, setItem() {} } };
  window.crypto = globalThis.crypto;
  const ctx = { document, window, crypto: globalThis.crypto, Intl, Date: sahteDate(t0), URL, Math, JSON, Promise, console, setTimeout: (f, ms) => { zaman.push({ f, ms }); return zaman.length; }, clearTimeout: () => {}, requestAnimationFrame: () => {} };
  vm.runInNewContext(GOVDE + "\n;this.kur=function(v){veri=v;hataYardim={}};", ctx);
  ctx.istekler = []; ctx.yanit = () => ({ _s: 200, ok: true });
  ctx.api = { istek: (yol, yontem, govde) => { ctx.istekler.push(yontem + " " + yol); return Promise.resolve(ctx.yanit(yol, yontem, govde)); }, bosMu: (b) => b.getAttribute("aria-busy") === "true" || b.getAttribute("aria-disabled") === "true", mesgul: () => () => {}, genelHata() {} };
  ctx.onaylar = []; ctx.acikliklar = [];
  if (kit) { window.ck = { onayla() {} }; window.ckOdak = { onayDialog: (o) => { ctx.onaylar.push(o); return Promise.resolve(onay ? onay(o) : false); } };
    if (aciklik) window.ckOdak.aciklik = (t, p, o) => { ctx.acikliklar.push({ t, p, o }); return () => { ctx.acikliklar = ctx.acikliklar.filter((x) => x.p !== p); }; }; }
  ctx.zaman = zaman;
  return ctx;
}
const bosalt = () => new Promise((r) => setImmediate(r));
const site = (o = {}) => ({ id: 1, platform: "wordpress", provider: "wordpress", label: "Kuzey Blog", base_url: "https://blog.kuzey.com", hint: "x7Qa", state: "aktif", last_error: null, auto_publish: 0, per_week: 7, days: [1, 2, 3, 4, 5, 6, 7], hour: 10, lang: "tr", length: "medium", tone: "samimi", next_run_at: sql(ist10(2026, 11, 27)), ...o });
const yazi = (o = {}) => ({ id: 1, cms_site_id: 1, title: "Başlık", state: "hazir", mode: "draft", remote_url: null, last_error: null, created_at: sql(T0 - SA), slot: null, publish_at: null, has_content: true, send_now: 0, content_deleted: false, ...o });
function hazirla(ctx, siteler, yazilar, { kota = {}, lim = {} } = {}) {
  ctx.kur({ providers: [{ id: "wordpress", name: "WordPress" }], sites: siteler.slice(), posts: yazilar.slice(), limits: { sites: 1, used: 1, per_week_max: 7, kilit: false, sinirsiz: false, ...lim }, quota: { lb_used: 2, lb_limit: 20, lb_ek: 0, sinirsiz: false, ...kota } });
}
function kokKur(c) { c.K = { siteler: new Dugum("div"), sitelerB: new Dugum("h3"), sira: new Dugum("div"), ozet: new Dugum("div"), yazilar: new Dugum("div"), not: new Dugum("div") }; return c.K; }
const satirlar = (k) => k.sinifli("cms-yazi");
const gorunen = (li) => { const a = li.childNodes.find((x) => x.className === "rw-a"); return a ? a.childNodes.map((x) => (x.className.includes("cms-diger") ? "Diğer" : x.textContent)) : []; };
const menu = (li) => li.sinifli("ck-acilir__oge").map((x) => x.getAttribute("data-menu") + (x.className.includes("--tehlike") ? "!" : ""));
const digerAc = (li) => li.sinifli("cms-diger-ac")[0];
const menuOge = (li, ad) => li.sinifli("ck-acilir__oge").find((x) => x.getAttribute("data-menu") === ad);

/* örnek: elle yazı (publish_at null), hazır yazı, yazılan yazı, gönderilenler */
const ELLE = yazi({ id: 99, state: "uretiliyor", title: null, send_now: 1, publish_at: null, slot: null, created_at: sql(T0 - 60e3) });
const HAZIR = yazi({ id: 30, title: "Nakit akışı rehberi", publish_at: sql(ist10(2026, 11, 26)), slot: sql(ist10(2026, 11, 26)) });
const YAZILIYOR = yazi({ id: 31, state: "uretiliyor", title: null, publish_at: sql(ist10(2026, 11, 27)), slot: sql(ist10(2026, 11, 27)) });
const GIDEN = [
  yazi({ id: 29, state: "gonderildi", title: "Muhasebe otomasyonu", remote_url: "https://blog.kuzey.com/?p=29" }),
  yazi({ id: 28, state: "yayinlandi", title: "E-fatura hataları", mode: "publish", remote_url: "https://blog.kuzey.com/e-fatura" }),
  yazi({ id: 27, state: "basarisiz", title: "Zaman aşımı", last_error: "timeout" }),
  yazi({ id: 26, state: "kota", title: null, last_error: "quota", has_content: false }),
  yazi({ id: 25, state: "iptal", title: "Atlanan", last_error: "skipped" }),
  yazi({ id: 24, state: "gonderiliyor", title: "Yolda" }),
];

test("1 O7 siraListe: elle (publish_at null) önce, sonra gerçek yazılar publish_at'a göre, en sonda planlı slotlar; en çok 5; kilit/duraklatılmışta slot yok", () => {
  const c = yukle();
  const s = site();
  const P = [YAZILIYOR, HAZIR, ELLE, ...GIDEN];
  hazirla(c, [s], P);
  const l = c.siraListe([s], P, 5);
  assert.deepEqual(l.map((o) => (o.p ? o.p.id : "slot")), [99, 30, 31, "slot", "slot"]);
  /* planlı slot: yazının slot'u planlıdan düşer (27 Aralık yazılıyor, 28 ve 29 boş) */
  assert.deepEqual(l.slice(3).map((o) => o.t), [ist10(2026, 11, 28), ist10(2026, 11, 29)]);
  assert.equal(c.siraListe([s], P, 9).length, 9);
  /* kilit: yalnız yazılar; duraklatılmış / hatalı / kaldırılmış sitede planlı slot yok */
  assert.deepEqual(c.siraListe([s], P, 5, true).map((o) => o.p.id), [99, 30, 31]);
  for (const st of ["duraklatildi", "hata", "kaldirildi"]) assert.equal(c.siraListe([site({ state: st })], [], 5).length, 0, st);
  /* iki etkin site: slotlar zamana göre karışık, satırlar siteyi bilir */
  const s2 = site({ id: 2, label: "Güney", hour: 11, next_run_at: sql(ist10(2026, 11, 27) + SA) });
  const l2 = c.siraListe([s, s2], [], 4);
  assert.deepEqual(l2.map((o) => [o.t, o.s.id]), [[ist10(2026, 11, 27), 1], [ist10(2026, 11, 27) + SA, 2], [ist10(2026, 11, 28), 1], [ist10(2026, 11, 28) + SA, 2]]);
  /* elle yazının zamanı: "hazır olunca hemen" (kip yazıdan) */
  assert.equal(c.gorunenDurum(ELLE, s).zaman, "Hazır olunca hemen sitene taslak olarak gönderilecek");
  assert.equal(c.gorunenDurum({ ...ELLE, mode: "publish" }, s).zaman, "Hazır olunca hemen sitende yayınlanacak");
  const e = yukle({ en: true });
  hazirla(e, [s], [ELLE]);
  assert.equal(e.gorunenDurum(ELLE, s).zaman, "Goes out as a draft as soon as it’s ready");
});

test("2 O7 çizim: tek liste (çip şeridi ve Yaklaşan yok), açıklama tek satır, planlı satır soluk ve eylemsiz; aynı başlık sayfada bir kez", () => {
  const c = yukle();
  const P = [HAZIR, YAZILIYOR, ELLE, ...GIDEN];
  hazirla(c, [site()], P);
  kokKur(c);
  c.siraCiz0(); c.yazilarCiz0();
  const k = c.K.sira;
  assert.equal(k.sinifli("cms-sira-o").length + k.sinifli("cms-sira-k").length + k.sinifli("cms-sira-liste").length, 0, "çip şeridi yok");
  const ac = k.sinifli("cms-liste-acik");
  assert.equal(ac.length, 1);
  assert.equal(ac[0].textContent, "Saatler İstanbul saati; hazır olan yazı için e-posta gelir.");
  const sat = satirlar(k);
  assert.equal(sat.length, 5);
  assert.deepEqual(sat.map((x) => x.getAttribute("data-yazi")), ["99", "30", "31", null, null]);
  /* elle yazı: Yazılıyor · hazır olunca hemen gönderilir */
  assert.equal(sat[0].sinifli("rw-t")[0].textContent, "Yeni yazı");
  assert.equal(sat[0].sinifli("rozet")[0].textContent, "Yazılıyor");
  assert.equal(sat[0].sinifli("cms-yakin-zaman")[0].textContent, "Hazır olunca hemen sitene taslak olarak gönderilecek");
  /* planlı slot */
  const sl = sat[3];
  assert.ok(sl.className.includes("cms-sira-slot"));
  assert.deepEqual([sl.sinifli("rw-t")[0].textContent, sl.sinifli("rw-m")[0].textContent], ["28 Aralık 10:00", "Planlandı · bir gün önce hazırlanır"]);
  assert.equal(sl.tumu((x) => x.tagName === "BUTTON" || x.tagName === "A").length, 0, "eylemsiz");
  assert.equal(sl.sinifli("rozet").length, 0);
  /* yarınki slot "Yarın saat"; saati geçmiş slot "Birkaç dakika içinde"; hazırlanma 24 saatten azsa "yakında hazırlanır" */
  assert.equal(c.slotBaslik(ist10(2026, 11, 26)), "Yarın saat 10:00");
  assert.equal(c.slotBaslik(T0 + SA), "Bugün saat 15:00");
  assert.equal(c.slotBaslik(T0 - 60e3), "Birkaç dakika içinde");
  assert.equal(c.siraSlot({ t: T0 + SA, s: site() }).sinifli("rw-m")[0].textContent, "Planlandı · yakında hazırlanır");
  /* aynı başlık bir kez: hazır yazı Gönderilenler'de yok */
  const tum = c.K.sira.textContent + c.K.yazilar.textContent;
  assert.equal(tum.split("Nakit akışı rehberi").length - 1, 1);
  /* EN */
  const e = yukle({ en: true });
  hazirla(e, [site()], P);
  kokKur(e); e.siraCiz0();
  assert.equal(e.K.sira.sinifli("cms-liste-acik")[0].textContent, "Times are Istanbul time; you get an email when a post is ready.");
  const es = satirlar(e.K.sira);
  assert.deepEqual([es[0].sinifli("rw-t")[0].textContent, es[3].sinifli("rw-m")[0].textContent], ["New post", "Scheduled · prepared a day before"]);
  assert.match(es[3].sinifli("rw-t")[0].textContent, /^28 December (at )?10:00$/);
  /* EN "draft" yalnız taslak kipindeki yazı satırlarında (slot ve açıklamada yok) */
  for (const x of [e.K.sira.sinifli("cms-liste-acik")[0], es[3], es[4]]) assert.doesNotMatch(x.textContent, /draft/i);
  hazirla(e, [site()], [{ ...HAZIR, mode: "publish" }]);
  e.siraCiz0();
  assert.doesNotMatch(e.K.sira.textContent, /draft/i);
  /* başlıklar: Sıradaki yazılar / Up next, Gönderilenler / Sent posts; eski liste adları yok */
  assert.ok(JS.includes("K.siraB=el('h2','cms-h3',L('Sıradaki yazılar','Up next'));"));
  assert.ok(JS.includes("K.yazilarB=el('h2','cms-h3',L('Gönderilenler','Sent posts'));"));
  assert.doesNotMatch(JS, /Yaklaşan yazılar|Upcoming drafts|Upcoming posts|Hazırlanan ve gönderilen|Prepared and sent posts|K\.yakin\b|function yakinCiz|function yakinOge/);
});

test("2b O7 boş durumlar: N4 metinleri aynen; etkin sitede liste boşsa 'hesaplanıyor'; kilitte slot ve eylem yok", () => {
  const c = yukle();
  hazirla(c, [site({ state: "duraklatildi" })], []);
  kokKur(c); c.siraCiz0();
  assert.equal(c.K.sira.textContent, "Etkin site yok. Duraklatılmış bir siteyi devam ettirince sıradaki yazılar burada görünür.");
  hazirla(c, [], []);
  c.siraCiz0();
  assert.equal(c.K.sira.textContent, "Site bağladığında sıradaki yazıların tarihi ve saati burada görünür.");
  hazirla(c, [site({ next_run_at: null })], []);
  c.siraCiz0();
  assert.equal(c.K.sira.textContent, "Sonraki yazı zamanı hesaplanıyor.");
  /* kilit: yazı satırı eylemsiz, planlı slot yok */
  hazirla(c, [site({ state: "duraklatildi", last_error: "plan_required" })], [HAZIR], { lim: { kilit: true, sites: 0 } });
  c.siraCiz0();
  const sat = satirlar(c.K.sira);
  assert.deepEqual(sat.map((x) => x.getAttribute("data-yazi")), ["30"]);
  assert.equal(sat[0].tumu((x) => x.tagName === "BUTTON").length, 0);
  /* kilit dalında Sıradaki yalnız bekleyen yazı varken eklenir */
  assert.match(govde("ciz"), /if\(siraListe\(veri\.sites,veri\.posts,1,true\)\.length\)ekle\(g,K\.siraB,K\.sira\);/);
});

test("3 Gönderilenler: hazir/uretiliyor yok; durumlar gonderildi/yayinlandi/basarisiz/kota/iptal/gonderiliyor; 'Son 30 yazı'; boş metinler", () => {
  const c = yukle();
  const P = [HAZIR, YAZILIYOR, ELLE, ...GIDEN];
  hazirla(c, [site()], P);
  kokKur(c); c.yazilarCiz0();
  const k = c.K.yazilar;
  assert.deepEqual(satirlar(k).map((x) => x.getAttribute("data-yazi")), ["29", "28", "27", "26", "25", "24"]);
  assert.equal(k.sinifli("cms-liste-acik")[0].textContent, "Son 30 yazı");
  assert.deepEqual(c.gonderilenler(P).map((p) => p.state), ["gonderildi", "yayinlandi", "basarisiz", "kota", "iptal", "gonderiliyor"]);
  /* yalnız sıradaki yazılar varsa */
  hazirla(c, [site()], [HAZIR]);
  c.yazilarCiz0();
  assert.equal(k.textContent, "Henüz gönderilen yazı yok. Sitene giden yazılar burada görünür.");
  /* tas2-otoblog: site bağlıyken "site bağladığında" denmez */
  hazirla(c, [site()], []);
  c.yazilarCiz0();
  assert.equal(k.textContent, "Henüz gönderilen yazı yok. Sitene giden yazılar burada görünür.");
  hazirla(c, [], []);
  c.yazilarCiz0();
  assert.equal(k.textContent, "Henüz yazı yok. Site bağladığında yazılar burada görünür.");
  const e = yukle({ en: true });
  hazirla(e, [site()], GIDEN);
  kokKur(e); e.yazilarCiz0();
  assert.equal(e.K.yazilar.sinifli("cms-liste-acik")[0].textContent, "Last 30 posts");
});

test("4 G4.1 (O8) anatomi: ul.rows > li.rw; role=list / listitem / sheet yok; .rw-b içinde .rw-t + .rw-m; rozet .rw-b'den sonra, .rw-a en sonda", () => {
  const c = yukle();
  hazirla(c, [site(), site({ id: 2, label: "Güney Blog" })], [HAZIR, YAZILIYOR, ...GIDEN]);
  kokKur(c); c.siraCiz0(); c.yazilarCiz0();
  for (const k of [c.K.sira, c.K.yazilar]) {
    const ul = k.tumu((x) => x.tagName === "UL" && x.className.startsWith("rows"));
    assert.equal(ul.length, 1);
    assert.equal(ul[0].className, "rows cms-yazi-liste");
    assert.equal(k.tumu((x) => x.getAttribute("role") === "list" || x.getAttribute("role") === "listitem").length, 0);
    for (const li of satirlar(k)) {
      assert.equal(li.tagName, "LI");
      assert.ok(/^rw cms-yazi( cms-sira-slot)?$/.test(li.className), li.className);
      assert.ok(!li.className.includes("sheet"));
      const ad = li.childNodes.map((x) => x.className.split(" ")[0]);
      assert.equal(ad[0], "rw-b");
      assert.equal(li.childNodes[0].childNodes[0].className.split(" ")[0], "rw-t");
      if (!li.className.includes("cms-sira-slot")) {
        assert.equal(ad[1], "rozet", "rozet .rw-b'den hemen sonra");
        const i = ad.indexOf("rw-a");
        if (i >= 0) assert.equal(i, 2);
      }
    }
  }
  /* iki sitede meta site adını taşır; tek sitede taşımaz */
  const m = satirlar(c.K.yazilar)[0].sinifli("rw-m")[0].textContent;
  assert.match(m, /^Kuzey Blog · Hazırlandı: /);
  assert.match(satirlar(c.K.sira)[0].sinifli("cms-yakin-zaman")[0].textContent, / · Kuzey Blog$/);
  hazirla(c, [site()], GIDEN);
  c.yazilarCiz0();
  assert.match(satirlar(c.K.yazilar)[0].sinifli("rw-m")[0].textContent, /^Hazırlandı: /);
});

test("5 G4.3 satır eylemleri: Sıradaki Önizle + Diğer (Düzenle, Ertele, Şimdi paylaş, ayraç, Atla); Gönderilenler Sitede aç / Tekrar gönder + Diğer (uyarla); ≤2 + Diğer", () => {
  const c = yukle();
  hazirla(c, [site()], [HAZIR, YAZILIYOR, ELLE, ...GIDEN]);
  kokKur(c); c.siraCiz0(); c.yazilarCiz0();
  const bul = (k, id) => satirlar(k).find((x) => x.getAttribute("data-yazi") === String(id));
  const h = bul(c.K.sira, 30);
  assert.deepEqual(gorunen(h), ["Önizle", "Diğer"]);
  assert.deepEqual(menu(h), ["duzenle", "ertele", "simdi", "atla!"]);
  assert.equal(h.sinifli("ck-acilir__ayrac").length, 1, "Atla'dan önce ayraç");
  const d = digerAc(h);
  assert.deepEqual([d.getAttribute("aria-label"), d.getAttribute("data-ck-acilir-liste"), d.getAttribute("aria-expanded"), d.getAttribute("data-odak-anahtar")], ["Diğer işlemler: Nakit akışı rehberi", "", "false", "y30-diger"]);
  assert.equal(h.sinifli("ck-acilir__panel")[0].getAttribute("id"), d.getAttribute("aria-controls"));
  /* yazılan yazı: yalnız Atla (hak geri verilir) */
  /* inceleme: başlıksız iki "Yeni yazı" satırı menü adında planlı zamanla ayrılır (elle istenende zaman yok) */
  for (const [id, ad] of [[31, "Diğer işlemler: Yeni yazı, 27 Aralık 10:00"], [99, "Diğer işlemler: Yeni yazı"]]) { const y = bul(c.K.sira, id); assert.deepEqual(gorunen(y), ["Diğer"]); assert.deepEqual(menu(y), ["atla!"]); assert.equal(digerAc(y).getAttribute("aria-label"), ad); }
  /* hemen gönderilecek (send_now) hazır yazıda Şimdi paylaş yok */
  assert.deepEqual(menu(c.siraOge({ ...HAZIR, send_now: 1 })), ["duzenle", "ertele", "atla!"]);
  /* Gönderilenler */
  const g29 = bul(c.K.yazilar, 29);
  assert.deepEqual(gorunen(g29), ["Sitede aç", "Diğer"]);
  assert.deepEqual(menu(g29), ["linkedin", "instagram"]);
  assert.ok(g29.sinifli("ck-acilir__oge").every((x) => x.tagName === "A"), "uyarla bağlantı");
  assert.equal(digerAc(g29).getAttribute("aria-label"), "Diğer işlemler: Muhasebe otomasyonu");
  const sa = g29.dugme(/^Sitede aç$/);
  assert.deepEqual([sa.tagName, sa.getAttribute("href"), sa.getAttribute("target"), sa.getAttribute("rel")], ["A", "https://blog.kuzey.com/?p=29", "_blank", "noopener noreferrer"]);
  assert.match(menuOge(g29, "linkedin").getAttribute("href"), /^\/\?konu=/);
  assert.match(menuOge(g29, "instagram").getAttribute("href"), /^\/gorsel\?konu=/);
  assert.deepEqual(gorunen(bul(c.K.yazilar, 27)), ["Tekrar gönder"]);
  assert.equal(bul(c.K.yazilar, 27).dugme(/^Tekrar gönder$/).getAttribute("data-eylem"), "tekrar");
  for (const id of [26, 25, 24]) assert.deepEqual(gorunen(bul(c.K.yazilar, id)), [], String(id));
  /* her satırda en çok 2 görünür düğme + Diğer */
  for (const li of [...satirlar(c.K.sira), ...satirlar(c.K.yazilar)]) assert.ok(gorunen(li).filter((x) => x !== "Diğer").length <= 2, li.getAttribute("data-yazi"));
  assert.doesNotMatch(JS, /'Yeniden gönder'/, "O5: düğme adı Tekrar gönder");
  /* EN */
  const e = yukle({ en: true });
  hazirla(e, [site()], [HAZIR, ...GIDEN]);
  kokKur(e); e.siraCiz0(); e.yazilarCiz0();
  assert.deepEqual(gorunen(bul(e.K.sira, 30)), ["Preview", "More"].map((x) => (x === "More" ? "Diğer" : x)));
  assert.equal(digerAc(bul(e.K.sira, 30)).getAttribute("aria-label"), "More actions: Nakit akışı rehberi");
  assert.deepEqual(gorunen(bul(e.K.yazilar, 29)), ["Open on site", "Diğer"]);
  assert.deepEqual(gorunen(bul(e.K.yazilar, 27)), ["Send again"]);
});

test("6 E3.3 istemci yarısı: keep_until varsa tekrar gönderilebilen satırda saatli son an (obux9); alan yoksa ya da tekrar gönderilemezse satır yok", () => {
  const c = yukle();
  const ku = sql(Date.UTC(2026, 11, 28, 20, 59, 0));
  hazirla(c, [site()], [yazi({ id: 1, state: "basarisiz", last_error: "timeout", keep_until: ku }), yazi({ id: 2, state: "basarisiz", last_error: "timeout" }), yazi({ id: 3, state: "gonderildi", keep_until: ku })]);
  kokKur(c); c.yazilarCiz0();
  const [a, b, g] = satirlar(c.K.yazilar);
  /* obux9: son an saatli (İstanbul), keep_until UTC 20:59 → 23:59 */
  assert.equal(a.sinifli("cms-yazi-son")[0].textContent, "Tekrar göndermek için son an: 28 Aralık 23:59 (İstanbul)");
  assert.equal(b.sinifli("cms-yazi-son").length, 0);
  assert.equal(g.sinifli("cms-yazi-son").length, 0);
  const e = yukle({ en: true });
  hazirla(e, [site()], [yazi({ id: 1, state: "basarisiz", last_error: "timeout", keep_until: ku })]);
  kokKur(e); e.yazilarCiz0();
  assert.equal(satirlar(e.K.yazilar)[0].sinifli("cms-yazi-son")[0].textContent, "Send again by: 28 December at 23:59 (Istanbul)");
});

test("7 G4.5 + E3.7: ilk 10 satır, 'Daha fazla göster (n)' ikincil düğme; tık hepsini gösterir, odak ilk yeni satırın başlığında", () => {
  const c = yukle();
  const P = Array.from({ length: 30 }, (_, i) => yazi({ id: 200 + i, state: "gonderildi", title: "Yazı " + i }));
  hazirla(c, [site()], P);
  kokKur(c); c.yazilarCiz0();
  assert.equal(satirlar(c.K.yazilar).length, 10);
  const d = c.K.yazilar.dugme(/^Daha fazla göster/);
  assert.equal(d.textContent, "Daha fazla göster (20)");
  assert.equal(d.className, "btn btn-cizgi btn-kucuk cms-daha");
  assert.equal(d.hasAttribute("data-birincil"), false);
  d.tikla();
  assert.equal(satirlar(c.K.yazilar).length, 30);
  assert.equal(c.K.yazilar.dugme(/^Daha fazla göster/), null);
  const ilk = satirlar(c.K.yazilar)[10].sinifli("rw-t")[0];
  assert.deepEqual([ilk.odak, ilk.getAttribute("tabindex")], [true, "-1"]);
  /* 10 ve altı: düğme yok */
  hazirla(c, [site()], P.slice(0, 10));
  const c2 = yukle(); hazirla(c2, [site()], P.slice(0, 10)); kokKur(c2); c2.yazilarCiz0();
  assert.equal(c2.K.yazilar.dugme(/^Daha fazla göster/), null);
  const e = yukle({ en: true });
  hazirla(e, [site()], P);
  kokKur(e); e.yazilarCiz0();
  assert.equal(e.K.yazilar.dugme(/^Show more/).textContent, "Show more (20)");
});

test("8 G4.6: satırlarda ve listelerde aria-live / role=status yok; satır notu görünür, duyuru #cms-durum'dan", async () => {
  const c = yukle({ kit: false });
  hazirla(c, [site()], [HAZIR, YAZILIYOR, yazi({ id: 68, state: "basarisiz", title: "Belirsiz", last_error: "unknown_result" }), ...GIDEN]);
  kokKur(c); c.siraCiz0(); c.yazilarCiz0();
  const canli = (k) => k.tumu((x) => x.getAttribute("role") === "status" || x.hasAttribute("aria-live") || x.getAttribute("role") === "alert");
  assert.equal(canli(c.K.sira).length + canli(c.K.yazilar).length, 0);
  /* kit yoksa satır içi onay notu: görünür, canlı değil; duyuru sayfanın durum satırında */
  DURUM.textContent = "";
  const li = satirlar(c.K.yazilar).find((x) => x.getAttribute("data-yazi") === "68");
  li.dugme(/^Tekrar gönder$/).tikla();
  for (const z of c.zaman.filter((x) => x.ms <= 50)) z.f();
  assert.match(li.sinifli("bildirim")[0].textContent, /^Sitende bu yazı yoksa yeniden gönder\./);
  assert.equal(canli(c.K.yazilar).length, 0);
  assert.match(DURUM.textContent, /^Sitende bu yazı yoksa yeniden gönder\./);
  /* kaynakta satır başına canlı bölge kalmadı */
  for (const f of ["siraOge", "gonderilenOge", "satirNot", "listeNot", "yakinBitti", "yakinYenile", "yenidenGonder"]) assert.doesNotMatch(govde(f), /aria-live|role:'status'/, f);
});

test("9 paneller: Önizle (aria-expanded) / Düzenle / Ertele açılır, ikinci tık kapatır; açık panel ya da odak listedeyken yoklama listeyi çizmez", async () => {
  let kabul = false;
  const c = yukle({ aciklik: true, onay: () => kabul });
  hazirla(c, [site()], [HAZIR, YAZILIYOR]);
  kokKur(c);
  c.yanit = (yol) => (yol.endsWith("/view") ? { _s: 200, ok: true, title: "Nakit akışı rehberi", markdown: "## Giriş\nMetin" } : { _s: 200, ok: true });
  c.siraCiz0();
  let li = satirlar(c.K.sira)[0];
  const pn = li.sinifli("cms-yakin-panel")[0], on = li.dugme(/^Önizle$/);
  assert.equal(on.getAttribute("aria-controls"), pn.getAttribute("id"));
  on.tikla(); await bosalt();
  assert.deepEqual([pn.hidden, on.getAttribute("aria-expanded"), c.istekler], [false, "true", ["POST /app/cmsposts/30/view"]]);
  /* obux11 G8.1: önizleme işlenmiş metin (pre yok): ## başlık h4, satır paragraf */
  assert.deepEqual(pn.sinifli("cms-yakin-metin")[0].childNodes.map((x) => x.tagName + ":" + x.textContent), ["H4:Giriş", "P:Metin"]);
  assert.equal(c.acikliklar.length, 1, "Esc zinciri kaydı");
  assert.equal(c.acikliklar[0].o.acikMi(), true);
  /* yoklama: panel açıkken liste yeniden çizilmez (aynı düğüm kalır) */
  c.siraTazele();
  assert.equal(satirlar(c.K.sira)[0], li);
  /* ikinci tık kapatır, odak Önizle'de, kayıt silinir */
  on.tikla(); await bosalt();
  assert.deepEqual([pn.hidden, on.getAttribute("aria-expanded"), on.odak, c.acikliklar.length], [true, "false", true, 0]);
  /* menüden Düzenle: panel açılır, başlık alanına odak; Diğer'in aria-expanded'ına dokunulmaz */
  const d = digerAc(li);
  menuOge(li, "duzenle").tikla(); await bosalt();
  assert.equal(pn.hidden, false);
  const bi = pn.tumu((x) => x.tagName === "INPUT")[0];
  assert.deepEqual([bi.value, bi.odak, d.getAttribute("aria-expanded"), on.getAttribute("aria-expanded")], ["Nakit akışı rehberi", true, "false", "false"]);
  /* alan hatası alanın altında (aria-describedby), satır notunda değil */
  bi.value = " "; pn.dugme(/^Kaydet$/).tikla();
  const hid = bi.getAttribute("aria-describedby");
  assert.equal(pn.tumu((x) => x.getAttribute("id") === hid)[0].textContent, "Başlık boş olamaz ve en çok 300 karakter olabilir.");
  assert.equal(bi.getAttribute("aria-invalid"), "true");
  /* obux11 G8.2: başlık değişti (kirli): Ertele önce onay sorar; "Düzenlemeye dön"de düzenleme açık kalır */
  menuOge(li, "ertele").tikla(); await bosalt();
  assert.deepEqual([c.onaylar.length, c.onaylar[0].tamam, c.onaylar[0].iptal, pn.tumu((x) => x.tagName === "TEXTAREA").length], [1, "Değişiklikleri at", "Düzenlemeye dön", 1]);
  /* Ertele: değişiklikler atılınca Düzenle'nin yerine açılır, girdiye odak */
  kabul = true;
  menuOge(li, "ertele").tikla(); await bosalt();
  /* obux11 inceleme #1: onaydan sonraki adım kitin odak geri vermesinden sonra (setTimeout 0) */
  for (const z of c.zaman.filter((x) => !x.ms && !x.bitti)) { z.bitti = true; z.f(); }
  const g = pn.tumu((x) => x.tagName === "INPUT")[0];
  assert.deepEqual([g.getAttribute("type"), g.odak, pn.tumu((x) => x.tagName === "TEXTAREA").length], ["datetime-local", true, 0]);
  /* odak listedeyken de çizilmez; panel kapalı ve odak dışarıdaysa çizilir */
  c.siraTazele();
  assert.equal(satirlar(c.K.sira)[0], li);
  menuOge(li, "ertele").tikla();
  assert.equal(pn.hidden, true);
  c.document.activeElement = null;
  c.siraTazele();
  assert.notEqual(satirlar(c.K.sira)[0], li, "panel kapalı, odak dışarıda: yeniden çizildi");
  /* onay (Şimdi paylaş / Atla) tetikleyiciyi değiştirmez; onay sürerken liste yeniden çizildiyse yeni satırdaki Diğer ile gider */
  assert.doesNotMatch(govde("yakinOnay"), /setAttribute|removeAttribute/);
  const r = yukle({ onay: () => { eski.isConnected = false; r.siraCiz0(); return true; } });
  hazirla(r, [site()], [HAZIR]);
  kokKur(r);
  r.yanit = () => ({ _s: 200, ok: true, post: { ...HAZIR, state: "iptal", last_error: "skipped" } });
  r.siraCiz0();
  li = satirlar(r.K.sira)[0];
  const eski = digerAc(li);
  menuOge(li, "atla").tikla(); await bosalt(); await bosalt();
  assert.equal(r.onaylar[0].donus, eski);
  assert.deepEqual(r.istekler, ["POST /app/cmsposts/30/skip"]);
  /* atlanan yazı listeden çıkar; not listenin başında (görünür), duyuru durum satırında */
  assert.equal(satirlar(r.K.sira).filter((x) => x.getAttribute("data-yazi") === "30").length, 0);
  assert.equal(r.K.sira.childNodes.find((x) => x.className === "bildirim bildirim-ok" || /bildirim/.test(x.className)).textContent, "Yazı atlandı.");
});

test("10 liste adları öteki metinlerde: kart (kaldırıldı), elle yazı notu, tekrar gönder notu; hak/fiyat dizeleri aynen", () => {
  for (const s of [
    "L('Bağlantı kaldırıldı; anahtar silindi. Eski yazıların Gönderilenler listesinde kalır.','Connection removed; the key was deleted. Earlier posts stay under Sent posts.')",
    "durumunu Sıradaki yazılar listesinde görebilirsin.",
    "you can follow it under Up next.",
    "L('Yazı tekrar gönderim sırasına alındı; Sıradaki yazılar listesinde görebilirsin.','The post is queued to send again; you can follow it under Up next.')",
    /* onay metinleri değişmedi */
    "baslik:L('Yazı yeniden gönderilsin mi?','Send this post again?')",
    "tamam:L('Sitede kontrol ettim, gönder','I checked my site, send it')",
    /* hak / fiyat */
    "quota:['Bu ayki blog yazısı hakkın bitti. Hakkın gelecek ay yenilenir.','You’ve used this month’s blog posts. Your allowance renews next month.']",
    "var PRO_CAGRI=L('Pro’ya geç · 3.299 TL/ay, KDV dahil','Upgrade to Pro · $79/mo, VAT included');",
    "if(q.lb_limit>0&&lbKalan(q)===0){",
  ]) assert.ok(JS.includes(s), s.slice(0, 60));
  assert.doesNotMatch(JS, /durumu aşağıda görebilirsin|you can follow its status below|Eski yazıların aşağıda kalır|stay listed below/);
  assert.doesNotMatch(JS, /\.innerHTML\s*=|\.style\./);
});

test("10b kota uyarısı: listede tek, açık panel yüzünden liste çizilmese de güncellenir (aria-describedby boşa düşmez)", () => {
  const c = yukle();
  hazirla(c, [site()], [HAZIR], { kota: { lb_used: 20, lb_limit: 20 } });
  kokKur(c); c.siraCiz0();
  const n = () => c.K.sira.tumu((x) => x.getAttribute("id") === "cms-kota-neden");
  assert.equal(n().length, 1);
  c.kotaCiz(c.K.sira); assert.equal(n().length, 1, "tekrar eklenmez");
  hazirla(c, [site()], [HAZIR]);
  c.kotaCiz(c.K.sira); assert.equal(n().length, 0, "hak gelince kalkar");
  hazirla(c, [site({ state: "duraklatildi" })], [], { kota: { lb_used: 20, lb_limit: 20 } });
  c.siraCiz0(); assert.equal(n().length, 0, "etkin site yokken kota cümlesi yok");
});

test("11 CSS: satır kuralları .bo-sayfa altında; liste kartı overflow kırpmaz; dar ekranda rozet + düğmeler ikinci satırda, başlık 2 satır; ölü çip kuralları kalktı", () => {
  assert.doesNotMatch(SB, /\.cms-yazi-liste\{[^}]*overflow:hidden/, "Diğer menü paneli kırpılmaz");
  assert.match(SB, /\n\.bo-sayfa \.cms-yazi-liste\{display:flex;flex-direction:column;[^}]*border:1px solid var\(--line\);border-radius:var\(--ck-r-lg\);background:var\(--surface\)\}/);
  assert.match(SB, /\n\.bo-sayfa \.cms-yazi>\.rozet\{grid-column:1;grid-row:2;/);
  assert.match(SB, /\n\.bo-sayfa \.cms-yazi>\.rw-a\{grid-column:2;grid-row:2;/);
  /* inceleme: geniş ekranda satırlar listenin ızgarasını paylaşır (subgrid): rozet sütunu her satırda aynı yerde */
  assert.match(SB, /@media \(min-width:769px\)\{\n  \.bo-sayfa \.cms-yazi-liste\{display:grid;grid-template-columns:minmax\(0,1fr\) auto auto;column-gap:var\(--s4\)\}\n  \.bo-sayfa \.cms-yazi-liste>\.cms-yazi\{grid-column:1\/-1;grid-template-columns:subgrid;/);
  assert.match(SB, /\n  \.bo-sayfa \.cms-yazi>\.rozet\{grid-column:2;grid-row:1;justify-self:start\}/);
  assert.match(SB, /\.bo-sayfa \.cms-yazi \.rw-t\{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;overflow:hidden\}/);
  assert.match(SB, /\n\.bo-sayfa \.cms-liste-acik\{margin:0 0 var\(--s2\);font-size:var\(--ck-fs-13\);/);
  assert.match(SB, /\n\.bo-sayfa \.cms-sira-slot \.rw-t\{font-weight:var\(--ck-fw-normal\);color:var\(--ink2\)\}/);
  assert.doesNotMatch(SB + CC, /cms-sira-o|cms-sira-k|cms-sira-liste|cms-yazi-bas|bo-sira/, "çip kuralları kalktı");
  assert.doesNotMatch(SB, /\.cms-yazi-liste>\.cms-yazi:hover/, "satırın tamamı tıklanmaz: hover yok");
  /* yeni satır kuralları .bo-sayfa altında (blog.html etkilenmez) */
  const i = SB.indexOf("/* --- obux6 O7/O8"), j = SB.indexOf("/* --- site bağla");
  for (const r of SB.slice(i, j).split("\n").filter((x) => /\{/.test(x) && !/^\s*(@media|\/\*)/.test(x))) assert.match(r.trim(), /^\.bo-sayfa /, r);
  assert.doesNotMatch(SB + CC, /!important/);
});

test("12 ?v: cms.js f35 / cms.css f21 (2 sayfa), studyo-blog.css f49 (4 sayfa); eski sürümler hiçbir HTML'de yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  let js = 0, cc = 0, sb = 0;
  for (const p of html) {
    const h = oku(p);
    assert.doesNotMatch(h, /\/assets\/cms\.js\?v=f(19|2[0-7])"/, p);
    assert.doesNotMatch(h, /\/assets\/cms\.css\?v=f1[0-6]"/, p);
    assert.doesNotMatch(h, /\/assets\/studyo-blog\.css\?v=f(1[0-9]|2[0-9]|30)"/, p);
    js += (h.match(/\/assets\/cms\.js\?v=f47"/g) || []).length;
    cc += (h.match(/\/assets\/cms\.css\?v=f24"/g) || []).length;
    sb += (h.match(/\/assets\/studyo-blog\.css\?v=f58"/g) || []).length;
  }
  assert.deepEqual([js, cc, sb], [2, 2, 4]);
});

test("13 inceleme: kilitte zaman cümlesi devam vaat etmez, boş liste gizli; Tekrar gönder odağı; sunucu alan hatası alanda; Ayrıntılar; CSS", async () => {
  /* kilit: zaman satırında yalnız bekleme nedeni ("devam ettirince/ettirirsen … gönderilir" yok) */
  const c = yukle();
  hazirla(c, [site({ state: "duraklatildi", last_error: "plan_required" })], [HAZIR, YAZILIYOR], { lim: { kilit: true, sites: 0 } });
  const K = kokKur(c); K.siraB = new Dugum("h3"); c.siraCiz0();
  const h = satirlar(K.sira).find((x) => x.getAttribute("data-yazi") === "30");
  assert.equal(h.sinifli("cms-yakin-zaman")[0].textContent, "Site duraklatıldığı için bekliyor.");
  assert.doesNotMatch(K.sira.textContent, /devam ettir/);
  assert.deepEqual([K.sira.hidden, K.siraB.hidden], [false, false]);
  /* kilit + boş liste: başlık ve kap gizli ("devam ettirince" ipucu yok); kilit kalkınca yine görünür */
  hazirla(c, [site({ state: "duraklatildi", last_error: "plan_required" })], [], { lim: { kilit: true, sites: 0 } });
  c.siraCiz0();
  assert.deepEqual([K.sira.hidden, K.siraB.hidden, K.sira.textContent], [true, true, ""]);
  hazirla(c, [site({ state: "duraklatildi" })], []);
  c.siraCiz0();
  assert.deepEqual([K.sira.hidden, K.siraB.hidden], [false, false]);
  /* kilitsiz duraklatılmış sitede zaman cümlesi aynen */
  hazirla(c, [site({ state: "duraklatildi" })], [HAZIR]);
  c.siraCiz0();
  assert.match(K.sira.sinifli("cms-yakin-zaman")[0].textContent, /^Site duraklatıldığı için bekliyor\. Devam ettirirsen /);

  /* Tekrar gönder: satır Gönderilenler'den Sıradaki'ye geçer; odak başka yazının "Sitede aç"ına değil, yazının Sıradaki satırına */
  const r = yukle();
  hazirla(r, [site()], GIDEN);
  const R = kokKur(r); R.siraB = new Dugum("h3");
  r.yanit = (yol) => (yol.endsWith("/retry") ? { _s: 200, ok: true, post: { ...GIDEN[2], state: "hazir", last_error: null, send_now: 1, publish_at: sql(T0) } } : { _s: 200, ok: true });
  r.siraCiz0(); r.yazilarCiz0();
  const tb = satirlar(R.yazilar).find((x) => x.getAttribute("data-yazi") === "27").dugme(/^Tekrar gönder$/);
  tb.focus(); tb.tikla(); await bosalt(); await bosalt();
  const y27 = satirlar(R.sira).find((x) => x.getAttribute("data-yazi") === "27"), t27 = y27.sinifli("rw-t")[0];
  assert.equal(r.document.activeElement, t27);
  assert.equal(t27.getAttribute("tabindex"), "-1");
  assert.equal(satirlar(R.yazilar).filter((x) => x.getAttribute("data-yazi") === "27").length, 0);

  /* sunucunun alan hatası (bad_input + field) panel açıkken alanın altında, aria-invalid, odak alanda; satır notu yok */
  const a = yukle();
  hazirla(a, [site()], [HAZIR]);
  const A = kokKur(a);
  a.yanit = (yol) => (yol.endsWith("/reschedule") ? { _s: 400, error: "bad_input", field: "at" } : { _s: 200, ok: true });
  a.siraCiz0();
  const li = satirlar(A.sira)[0];
  menuOge(li, "ertele").tikla(); await bosalt();
  const pn = li.sinifli("cms-yakin-panel")[0], g = pn.tumu((x) => x.tagName === "INPUT")[0];
  g.odak = false; pn.dugme(/^Zamanı kaydet$/).tikla(); await bosalt(); await bosalt();
  assert.deepEqual(a.istekler, ["POST /app/cmsposts/30/reschedule"]);
  assert.equal(g.getAttribute("aria-invalid"), "true");
  assert.equal(pn.tumu((x) => x.getAttribute("id") === g.getAttribute("aria-describedby"))[0].textContent, "Seçtiğin zaman geçersiz. Şu andan sonra ve en çok 30 gün içinde bir zaman seç.");
  assert.equal(g.odak, true);
  assert.equal(li.childNodes.filter((x) => x._satirNot && x.textContent).length, 0, "satır notu yok");
  /* panel kapalıyken aynı hata satır notunda */
  assert.match(govde("yakinHata"), /satirNot\(li,am,'hata'\)/);

  /* O6: sunucunun uzun yardım metni (komut satırı) Ayrıntılar'da; satırda yerel kısa neden */
  for (const en of [false, true]) {
    const e = yukle({ en });
    hazirla(e, [site()], [yazi({ id: 40, state: "basarisiz", title: "Başlık siliniyor", last_error: "header_stripped" }), GIDEN[2]]);
    e.hataYardim = { header_stripped: { tr: "Sunucunuz Authorization başlığını siliyor. Apache'de: SetEnvIf Authorization", en: "Your server strips the Authorization header. On Apache: SetEnvIf Authorization" } };
    const E = kokKur(e); e.yazilarCiz0();
    const s40 = satirlar(E.yazilar).find((x) => x.getAttribute("data-yazi") === "40");
    assert.equal(s40.sinifli("alan-hata")[0].textContent, en ? "Your server strips the Authorization header. Allow it through in your hosting settings." : "Sunucun Authorization başlığını siliyor. Barındırma ayarlarında bu başlığın geçmesine izin ver.");
    const dt = s40.sinifli("cms-yazi-ayrinti")[0];
    assert.deepEqual([dt.tagName, dt.className, dt.childNodes[0].tagName, dt.childNodes[0].textContent], ["DETAILS", "acilir cms-yazi-ayrinti", "SUMMARY", en ? "Details" : "Ayrıntılar"]);
    assert.match(dt.childNodes[1].textContent, /SetEnvIf/);
    assert.doesNotMatch(s40.sinifli("alan-hata")[0].textContent, /SetEnvIf/);
    /* sunucu metni yerelle aynıysa (timeout) Ayrıntılar yok */
    assert.equal(satirlar(E.yazilar).find((x) => x.getAttribute("data-yazi") === "27").sinifli("cms-yazi-ayrinti").length, 0);
  }

  /* CSS: Ayrıntılar 13 px; forced-colors'ta "Yazılıyor" noktası görünür */
  assert.match(SB, /\n\.bo-sayfa \.cms-yazi \.rw-b>\.cms-yazi-ayrinti\{font-size:var\(--ck-fs-13\);/);
  /* özet görünürde 24 px, dokunma hedefi --kontrol; dar ekranda düğmesiz satırın meta/neden satırları tam genişlik */
  assert.match(SB, /\n\.bo-sayfa \.cms-yazi-ayrinti>summary\{inline-size:fit-content;margin-block:calc\(\(var\(--ck-s24\) - var\(--kontrol\)\) \/ var\(--k-2\)\)\}/);
  assert.match(SB, /\n  \.bo-sayfa \.cms-yazi:not\(:has\(>\.rw-a\)\)>\.rw-b\{display:contents\}\n  \.bo-sayfa \.cms-yazi:not\(:has\(>\.rw-a\)\)>\.rw-b>:not\(\.rw-t\)\{grid-column:1\/-1\}/);
  const fc = SB.slice(SB.lastIndexOf("@media (forced-colors:active){"));
  assert.match(fc, /\.bo-sayfa \.cms-yazi \.ck-rozet__nokta\{forced-color-adjust:none;background:CanvasText\}/);
});
