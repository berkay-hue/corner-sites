// node --test src/smc-cms-obux11.test.mjs — Otomatik blog obux11: paneller ve yoklama (obux YOL §obux11, §2 O4/O6/O10/O12/O13).
// assets/cms.js IIFE sarmalı atılarak vm'de (küçük sahte DOM, sahte api ve kit, elle ilerleyen saat ve zamanlayıcılar; ağ yok) yüklenir.
// 1) G8.1: önizleme işlenmiş metin: pre yok; # / ## / ### başlıklar h4'ten başlar, düzey atlanmaz, sayı Markdown'dakine eşit; paragraf p,
//    - / 1. listeler ul / ol, > alıntı, ``` kod (pre değil), ---; **kalın** / *eğik* / `kod`; bağlantı metin kalır; snake_case eğik olmaz.
//    Ham HTML (<img onerror>) düz metin kalır (IMG öğesi yok). Kutu klavyeyle odaklanır, adlı bölge. TR + EN.
// 2) G8.1: düzenleme alanı "Yazı" (EN "Post"), altında ipucu "Başlıklar için satır başına ## yaz." (aria-describedby).
// 3) G8.2: ayakta Kaydet (birincil) + Vazgeç (btn-cizgi). Temiz formda Vazgeç / Esc soru sormadan kapatır (odak açan düğmede);
//    kirli formda kit onayı (tehlike, "Değişiklikleri at" / "Düzenlemeye dön"): dönüşte form açık + odak alanda, kabulde kapanır.
//    Esc zinciri (ckOdak.aciklik) ve kitsiz Esc de aynı yoldan; kirli formda başka panel ya da menü eylemi de önce sorar.
// 4) E2.5: yoklama 30 → 60 → 120 sn, en çok 15 GET (30 dakikada ≤ 15); gizli sekmede 0 GET, görünür olunca aralığın kalanı;
//    yoklama hatası sıradaki aralıkla sürer; bütçe bitince "Hâlâ yazılıyor; sitene gönderilince e-posta gelir.".
// 5) E2.5: "Son kontrol HH:MM · Yenile" Sıradaki yazılar'ın altında (yalnız site düzeninde); Yenile aynı uçtan okur, sayacı sıfırlar,
//    başarısızsa saat değişmez ve neden altında. 6) CSS .bo-sayfa altında, amber / !important yok. 7) Değişmeyenler, ?v pinleri.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { mdSpans } from "./cms-providers.js";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const JS = oku("assets/cms.js");
const SB = oku("assets/studyo-blog.css");
const GOVDE = JS.slice(JS.indexOf("(function(){\n'use strict';") + "(function(){\n'use strict';".length, JS.lastIndexOf("})();"));

/* 25 Aralık 2026 14:00 İstanbul (11:00 UTC) */
const T0 = Date.UTC(2026, 11, 25, 11, 0, 0);
const SA = 36e5, DK = 60e3;
const sql = (ms) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
const ist10 = (y, m, g) => Date.UTC(y, m, g, 7, 0, 0);

class Dugum {
  constructor(tag, text) { this.tagName = tag ? tag.toUpperCase() : "#text"; this.localName = tag || "#text"; this.childNodes = []; this.at = {}; this.className = ""; this._t = text == null ? "" : String(text); this.hidden = false; this.parentNode = null; this.dinle = {}; this.isConnected = true; this.value = ""; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.childNodes.push(c); return c; }
  insertBefore(c, ref) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; const i = this.childNodes.indexOf(ref); if (i < 0) this.childNodes.push(c); else this.childNodes.splice(i, 0, c); return c; }
  removeChild(c) { this.childNodes = this.childNodes.filter((x) => x !== c); c.parentNode = null; return c; }
  replaceChild(n, o) { const i = this.childNodes.indexOf(o); if (i >= 0) { this.childNodes[i] = n; n.parentNode = this; o.parentNode = null; } return o; }
  get firstChild() { return this.childNodes[0] || null; }
  get id() { return this.at.id; }
  setAttribute(k, v) { this.at[k] = String(v); if (k === "hidden") this.hidden = true; }
  getAttribute(k) { return k in this.at ? this.at[k] : null; }
  hasAttribute(k) { return k in this.at; }
  removeAttribute(k) { delete this.at[k]; }
  addEventListener(t, f) { (this.dinle[t] ||= []).push(f); }
  ates(t, e = {}) { for (const f of this.dinle[t] || []) f({ preventDefault() { this.defaultPrevented = true; }, target: this, ...e }); }
  tikla() { this.ates("click"); }
  scrollIntoView() {}
  focus() { this.odak = true; this.ctx && (this.ctx.document.activeElement = this); }
  contains(x) { for (let e = x; e; e = e.parentNode) if (e === this) return true; return false; }
  closest() { return null; }
  getClientRects() { return [1]; }
  get textContent() { return this.tagName === "#text" ? this._t : this._t + this.childNodes.map((c) => c.textContent).join(""); }
  set textContent(v) { this.childNodes = []; this._t = v == null ? "" : String(v); }
  get classList() { const s = this; return { contains: (c) => s.className.split(/\s+/).includes(c), toggle() {}, add() {}, 0: s.className.split(/\s+/)[0] }; }
  tumu(f, out = []) { for (const c of this.childNodes) { if (c.tagName !== "#text") { if (f(c)) out.push(c); c.tumu(f, out); } } return out; }
  sinifli(...k) { return this.tumu((e) => k.every((x) => e.className.split(/\s+/).includes(x))); }
  etiketli(t) { return this.tumu((e) => e.localName === t); }
  querySelector(sec) { let m = /^\.([\w-]+):not\(\[hidden\]\)$/.exec(sec); if (m) return this.sinifli(m[1]).filter((x) => !x.hidden)[0] || null;
    m = /^\.([\w-]+)$/.exec(sec); if (m) return this.sinifli(m[1])[0] || null;
    m = /^([a-z0-9]+)$/.exec(sec); if (m) return this.etiketli(m[1])[0] || null;
    const a = /^\[([\w-]+)="([^"]*)"\]$/.exec(sec); return a ? this.tumu((e) => e.getAttribute(a[1]) === a[2])[0] || null : null; }
  querySelectorAll(sec) { const m = /^\.([\w-]+)$/.exec(sec); return m ? this.sinifli(m[1]) : []; }
  dugme(re) { return this.tumu((e) => (e.tagName === "BUTTON" || e.tagName === "A") && re.test(e.textContent))[0] || null; }
}

/* elle ilerleyen saat: Date.now() ve zamanlayıcılar aynı saatte; clearTimeout gerçekten iptal eder */
function yukle({ en = false, onay = null, kit = true, aciklik = false, gizli = false } = {}) {
  const saat = { t: T0 };
  const D = class extends Date { constructor(...a) { if (a.length) super(...a); else super(saat.t); } static now() { return saat.t; } };
  const GV = new Dugum("div"), DURUM = new Dugum("p"), NOT = new Dugum("div");
  const document = { documentElement: { getAttribute: (k) => (k === "lang" ? (en ? "en" : "tr") : null) }, createElement: (t) => { const x = new Dugum(t); x.ctx = ctx; return x; }, createElementNS: (ns, t) => new Dugum(t), createTextNode: (t) => new Dugum(null, t), body: null, activeElement: null, hidden: gizli, dinle: {},
    addEventListener(t, f) { (this.dinle[t] ||= []).push(f); },
    querySelector: (s) => (s === "#cms-durum" ? DURUM : s === "#cms-govde" ? GV : s === "#not" ? NOT : s === "#cms" ? GV : null), contains: () => true };
  const zaman = []; let zid = 0;
  const window = { sessionStorage: { getItem: () => null, setItem() {} }, scrollY: 0, scrollTo() {} };
  window.crypto = globalThis.crypto;
  const ctx = { document, window, location: { search: "", pathname: "/blog-otomatik", hash: "" }, history: { state: null, replaceState() {} }, URLSearchParams, crypto: globalThis.crypto, Intl, Date: D, URL, Math, JSON, Promise, console, RegExp,
    setTimeout: (f, ms) => { const z = { id: ++zid, f, ms: ms || 0, at: saat.t + (ms || 0), iptal: false, bitti: false }; zaman.push(z); return z.id; },
    clearTimeout: (id) => { const z = zaman.find((x) => x.id === id); if (z) z.iptal = true; }, requestAnimationFrame: () => {} };
  vm.runInNewContext(GOVDE + "\n;this.kur=function(v){veri=v;hataYardim={}};this.Kal=function(){return K};this.Durum=function(){return {yoklaSay:yoklaSay,sonKontrol:sonKontrol,yoklaZ:yoklaZ,yoklaBekle:yoklaBekle}};", ctx);
  Object.assign(ctx, { GV, DURUM, saat, zaman, istekler: [], onaylar: [], acikliklar: [] });
  ctx.yanit = () => ({ _s: 200, ok: true });
  ctx.api = { istek: (yol, yontem, g) => { ctx.istekler.push(yontem + " " + yol); return Promise.resolve(ctx.yanit(yol, yontem, g)); }, bosMu: (b) => b.getAttribute("aria-busy") === "true" || b.getAttribute("aria-disabled") === "true",
    mesgul: (b) => { b.setAttribute("aria-busy", "true"); return () => b.removeAttribute("aria-busy"); }, genelHata() {}, bildir() {} };
  if (kit) {
    window.ck = { onayla() {}, baslat() {} };
    window.ckOdak = { onayDialog: (o) => { ctx.onaylar.push(o); return Promise.resolve(onay ? onay(o) : false); } };
    if (aciklik) window.ckOdak.aciklik = (t, p, o) => { ctx.acikliklar.push({ t, p, o }); return () => { ctx.acikliklar = ctx.acikliklar.filter((x) => x.p !== p); }; };
  }
  return ctx;
}
const bosalt = () => new Promise((r) => setImmediate(r));
/* kit onayı kapanınca odak ve devam adımı bir tur sonra (setTimeout 0; inceleme #1): söz zinciri + o anki zamanlayıcılar */
const onayBit = async (c) => { await bosalt(); await bosalt(); await ilerle(c, c.saat.t); await bosalt(); };
/* bekleyen zamanlayıcıları saat sırasıyla çalıştırır (bitis anına kadar); her birinden sonra söz zinciri boşalır */
async function ilerle(c, bitis) {
  for (;;) {
    const z = c.zaman.filter((x) => !x.iptal && !x.bitti && x.at <= bitis).sort((a, b) => a.at - b.at || a.id - b.id)[0];
    if (!z) break;
    c.saat.t = Math.max(c.saat.t, z.at); z.bitti = true; z.f(); await bosalt(); await bosalt();
  }
  c.saat.t = Math.max(c.saat.t, bitis);
}
const site = (o = {}) => ({ id: 1, platform: "wordpress", provider: "wordpress", label: "Kuzey Blog", base_url: "https://blog.kuzey.com", hint: "x7Qa", state: "aktif", last_error: null, auto_publish: 0, per_week: 7, days: [1, 2, 3, 4, 5, 6, 7], hour: 10, lang: "tr", length: "medium", tone: "samimi", next_run_at: sql(ist10(2026, 11, 27)), ...o });
const yazi = (o = {}) => ({ id: 1, cms_site_id: 1, title: "Başlık", state: "hazir", mode: "draft", remote_url: null, last_error: null, created_at: sql(T0 - SA), slot: null, publish_at: null, has_content: true, send_now: 0, content_deleted: false, ...o });
const HAZIR = yazi({ id: 30, title: "Nakit akışı rehberi", publish_at: sql(ist10(2026, 11, 26)), slot: sql(ist10(2026, 11, 26)) });
const YAZILIYOR = yazi({ id: 31, state: "uretiliyor", title: null, publish_at: sql(ist10(2026, 11, 27)), slot: sql(ist10(2026, 11, 27)) });
const cms = (o = {}) => ({ _s: 200, ok: true, providers: [{ id: "wordpress", name: "WordPress", auth: "key", ready: true, fields: [] }], unsupported: [], sites: [site()], posts: [HAZIR, YAZILIYOR], limits: { sites: 1, used: 1, per_week_max: 7 }, quota: { lb_used: 2, lb_limit: 20 }, ...o });
function hazirla(c, o = {}) { const j = cms(o); c.kur({ providers: j.providers, unsupported: [], sites: j.sites, posts: j.posts, limits: { sites: 1, used: 1, per_week_max: 7, kilit: !!o.kilit, sinirsiz: false }, quota: { lb_used: 2, lb_limit: 20, lb_ek: 0, sinirsiz: false } }); c.ciz(); return c.Kal(); }
const satir = (c, id) => c.Kal().sira.querySelector('[data-yazi="' + id + '"]');
const menuOge = (li, ad) => li.sinifli("ck-acilir__oge").find((x) => x.getAttribute("data-menu") === ad);
const GETler = (c) => c.istekler.filter((x) => x === "GET /app/cms").length;

const MD = [
  "Giriş paragrafı **kalın** ve *eğik* ve `kod` ve [bağlantı](https://ornek.com) ve dosya_adi_burada.",
  "ikinci satır aynı paragrafta.",
  "",
  "<img src=x onerror=alert(1)>",
  "",
  "## Neden önemli?",
  "",
  "- birinci madde",
  "- ikinci **madde**",
  "",
  "### Alt başlık",
  "",
  "1. bir",
  "2. iki",
  "",
  "> alıntı satırı",
  "",
  "```",
  "<script>x()</script>",
  "  girintili",
  "```",
  "",
  "---",
  "",
  "# Sonuç",
  "Bitiş.",
].join("\n");
const mdBaslikSay = (md) => { let n = 0, kod = false; for (const l of md.split("\n")) { if (/^\s{0,3}(```|~~~)/.test(l)) { kod = !kod; continue; } if (!kod && /^\s{0,3}#{1,6}\s+/.test(l)) n++; } return n; };

test("1 G8.1 önizleme işlenmiş metin: pre yok, başlık sayısı eşit, düzey h4'ten ve atlamasız; liste, alıntı, kod, ayraç; ham HTML düz metin", async () => {
  for (const en of [false, true]) {
    const c = yukle({ en });
    /* tas2-otoblog: sahne aynı yazının metnini ilk çizimde ister, satır önizlemesi aynı yanıtı kullanır → yanıt çizimden önce */
    c.yanit = (yol) => (yol.endsWith("/view") ? { _s: 200, ok: true, title: "Nakit akışı rehberi", markdown: MD } : cms());
    hazirla(c);
    const li = satir(c, 30), pn = li.sinifli("cms-yakin-panel")[0];
    li.dugme(/^(Önizle|Preview)$/).tikla(); await bosalt();
    assert.equal(pn.hidden, false);
    assert.equal(pn.etiketli("pre").length, 0, "pre yok");
    const k = pn.sinifli("cms-yakin-metin")[0];
    assert.equal(k.tagName, "DIV");
    assert.deepEqual([k.getAttribute("tabindex"), k.getAttribute("role"), k.getAttribute("aria-label")], ["0", "region", en ? "Post text" : "Yazının metni"]);
    const bas = k.tumu((x) => /^H[1-6]$/.test(x.tagName));
    assert.equal(bas.length, mdBaslikSay(MD), "başlık sayısı Markdown'dakiyle aynı");
    /* Markdown'daki en üst düzey (#) → h4; ## → h5; ### → h6; ilk başlık h4'ü aşmaz (atlama yok) */
    assert.deepEqual(bas.map((x) => x.tagName + ":" + x.textContent), ["H4:Neden önemli?", "H5:Alt başlık", "H4:Sonuç"]);
    let once = 3;
    for (const h of bas) { const n = +h.tagName[1]; assert.ok(n >= 4 && n <= once + 1, h.tagName + " düzey atlamaz"); once = n; }
    assert.deepEqual(k.childNodes.map((x) => x.tagName), ["P", "P", "H4", "UL", "H5", "OL", "BLOCKQUOTE", "DIV", "HR", "H4", "P"]);
    assert.deepEqual(bas.map((x) => x.textContent), ["Neden önemli?", "Alt başlık", "Sonuç"]);
    /* satır içi */
    const p1 = k.childNodes[0];
    assert.equal(p1.textContent, "Giriş paragrafı kalın ve eğik ve kod ve bağlantı ve dosya_adi_burada. ikinci satır aynı paragrafta.");
    assert.deepEqual(p1.childNodes.filter((x) => x.tagName !== "#text").map((x) => x.tagName + ":" + x.textContent), ["STRONG:kalın", "EM:eğik", "CODE:kod"]);
    assert.equal(k.etiketli("a").length, 0, "bağlantı tıklanmaz, metni kalır");
    /* ham HTML düz metin: IMG / SCRIPT öğesi yok, metin aynen */
    assert.equal(k.etiketli("img").length + k.etiketli("script").length, 0);
    assert.equal(k.childNodes[1].textContent, "<img src=x onerror=alert(1)>");
    assert.equal(k.childNodes[1].childNodes.length, 1);
    assert.equal(k.childNodes[1].childNodes[0].tagName, "#text");
    /* listeler, alıntı, kod bloğu (pre değil; satır sonları korunur) */
    assert.deepEqual(k.childNodes[3].childNodes.map((x) => x.textContent), ["birinci madde", "ikinci madde"]);
    assert.equal(k.childNodes[3].childNodes[1].childNodes[1].tagName, "STRONG");
    assert.deepEqual(k.childNodes[5].childNodes.map((x) => x.textContent), ["bir", "iki"]);
    assert.equal(k.childNodes[6].textContent, "alıntı satırı");
    assert.equal(k.childNodes[7].className, "cms-md-kod");
    assert.deepEqual([k.childNodes[7].childNodes[0].tagName, k.childNodes[7].textContent], ["CODE", "<script>x()</script>\n  girintili"]);
  }
  /* yalnız ## ile başlayan yazı: ## → h4 (ilk düzey), ### → h5 */
  const c = yukle();
  const k = c.mdOnizle("## A\n\nmetin\n\n### B\n\n## C\n\n#### D");
  assert.deepEqual(k.tumu((x) => /^H/.test(x.tagName)).map((x) => x.tagName), ["H4", "H5", "H4", "H5"], "#### ardından ## gelince düzey atlamaz (h6 değil h5)");
  /* kod bloğunun içindeki # başlık değildir; kapanmayan kod bloğu sona kadar sürer */
  assert.equal(c.mdOnizle("```\n# yok\n").tumu((x) => /^H/.test(x.tagName)).length, 0);
  /* boş metin: boş kutu */
  assert.equal(c.mdOnizle("").childNodes.length, 0);
  /* kaynak: innerHTML yok, önizlemede pre çizilmiyor */
  assert.doesNotMatch(JS, /\.innerHTML\s*=|insertAdjacentHTML\(|\.outerHTML\s*=/);
  assert.doesNotMatch(JS, /el\('pre'/);
});

test("2 G8.1 düzenleme: alan adı Yazı / Post, altında ## ipucu (aria-describedby; hata kimliği de bağlı)", async () => {
  for (const en of [false, true]) {
    const c = yukle({ en, aciklik: true });
    hazirla(c);
    c.yanit = (yol) => (yol.endsWith("/view") ? { _s: 200, ok: true, title: "T", markdown: "## A\nb" } : cms());
    const li = satir(c, 30), pn = li.sinifli("cms-yakin-panel")[0];
    menuOge(li, "duzenle").tikla(); await bosalt();
    const mt = pn.etiketli("textarea")[0], et = pn.etiketli("label").find((x) => x.getAttribute("for") === mt.getAttribute("id"));
    assert.equal(et.textContent, en ? "Post" : "Yazı");
    const ip = pn.sinifli("ipucu")[0];
    assert.equal(ip.textContent, en ? "Start a line with ## to make a heading." : "Başlıklar için satır başına ## yaz.");
    const db = mt.getAttribute("aria-describedby").split(" ");
    assert.ok(db.includes(ip.getAttribute("id")), "ipucu alana bağlı");
    assert.equal(db.length, 2, "ipucu + hata satırı");
    /* sıra: etiket, alan, ipucu, hata */
    const i = pn.childNodes.indexOf(mt);
    assert.deepEqual(pn.childNodes.slice(i - 1, i + 3).map((x) => x.tagName + "." + x.className), ["LABEL.etiket", "TEXTAREA.kutu cms-yakin-alan", "P.ipucu", "P.alan-hata"]);
    assert.equal(pn.etiketli("label").find((x) => x.getAttribute("for") === pn.etiketli("input")[0].getAttribute("id")).textContent, en ? "Title" : "Başlık");
  }
});

test("3 G8.2 Kaydet + Vazgeç; temiz formda soru yok, kirli formda kit onayı; Esc (zincir ve kitsiz) aynı yol; başka panel / menü eylemi de sorar", async () => {
  let karar = () => false;
  const c = yukle({ aciklik: true, onay: (o) => karar(o) });
  hazirla(c);
  c.yanit = (yol) => (yol.endsWith("/view") ? { _s: 200, ok: true, title: "Nakit akışı rehberi", markdown: "## Giriş\r\nMetin" } : yol.endsWith("/skip") || yol.endsWith("/now") ? { _s: 200, ok: true, post: { ...HAZIR, state: yol.endsWith("/skip") ? "iptal" : "hazir", send_now: 1 } } : cms());
  const li = satir(c, 30), pn = li.sinifli("cms-yakin-panel")[0], diger = li.sinifli("cms-diger-ac")[0];
  const duzenleAc = async () => { menuOge(li, "duzenle").tikla(); await bosalt(); return { bi: pn.etiketli("input")[0], mt: pn.etiketli("textarea")[0] }; };
  /* ayak: Kaydet (birincil, btn-ana) + Vazgeç (btn-cizgi), bu sırada */
  let { bi, mt } = await duzenleAc();
  const ey = pn.sinifli("eylemler")[0];
  assert.deepEqual(ey.childNodes.map((x) => [x.textContent, x.className, x.getAttribute("type"), x.hasAttribute("data-birincil")]),
    [["Kaydet", "btn btn-ana btn-kucuk", "button", true], ["Vazgeç", "btn btn-cizgi btn-kucuk", "button", false]]);
  /* temiz (textarea \r\n'yi kendisi düzeltse de): Vazgeç soru sormadan kapatır, odak paneli açan düğmeye (Diğer) */
  diger.odak = false; ey.childNodes[1].tikla(); await bosalt();
  assert.deepEqual([pn.hidden, c.onaylar.length, diger.odak], [true, 0, true]);
  /* kirli: Vazgeç onay sorar; "Düzenlemeye dön": form açık, değer aynen, odak yazı alanında (Vazgeç'te değil; inceleme #1) */
  ({ bi, mt } = await duzenleAc());
  mt.value = "## Giriş\nMetin değişti";
  pn.sinifli("eylemler")[0].childNodes[1].focus();
  pn.sinifli("eylemler")[0].childNodes[1].tikla(); await bosalt(); await bosalt();
  assert.equal(c.onaylar.length, 1);
  assert.deepEqual([c.onaylar[0].baslik, c.onaylar[0].metin, c.onaylar[0].tamam, c.onaylar[0].iptal, c.onaylar[0].tehlike],
    ["Değişiklikler kaydedilmedi", "Çıkarsan başlıkta ve yazıda yaptığın değişiklikler kaybolur.", "Değişiklikleri at", "Düzenlemeye dön", true]);
  /* inceleme #1: kit close dinleyicisi odağı pencereyi açana (Vazgeç) geri verir; bizim odak adımı ondan sonra (zamanlayıcıda) */
  assert.notEqual(c.document.activeElement, mt, "odak adımı söz zincirinde değil");
  pn.sinifli("eylemler")[0].childNodes[1].focus();
  await onayBit(c);
  assert.deepEqual([pn.hidden, mt.value], [false, "## Giriş\nMetin değişti"]);
  assert.equal(c.document.activeElement, mt, "dönüşte odak yazı alanında");
  /* başlık alanındayken Esc (kit zinciri): soru, "Düzenlemeye dön"de odak başlık alanına döner */
  bi.focus();
  c.acikliklar[c.acikliklar.length - 1].o.kapat(); await onayBit(c);
  assert.deepEqual([c.onaylar.length, pn.hidden, c.document.activeElement], [2, false, bi], "Esc: soru, form açık, odak başladığı alanda");
  /* Düzenle'ye ikinci tık (aç / kapa) da sorar */
  menuOge(li, "duzenle").tikla(); await onayBit(c);
  assert.deepEqual([c.onaylar.length, pn.hidden], [3, false]);
  /* menü eylemi Atla (inceleme #8): tek soru, Atla'nın kendi onayı; Vazgeç'te düzenleme yerinde kalır, istek yok */
  let once = c.istekler.length;
  menuOge(li, "atla").tikla(); await onayBit(c);
  assert.deepEqual([c.onaylar.length, c.onaylar[3].tamam, pn.hidden, mt.value, c.istekler.length], [4, "Evet, atla", false, "## Giriş\nMetin değişti", once]);
  /* kabul: Önizle'ye geçince değişiklikler atılır, önizleme açılır */
  karar = () => true;
  li.dugme(/^Önizle$/).tikla(); await onayBit(c);
  assert.deepEqual([c.onaylar.length, pn.hidden, pn.sinifli("cms-yakin-metin").length, pn.etiketli("textarea").length], [5, false, 1, 0]);
  /* önizleme panelinde kirli denetimi yok: Önizle'ye ikinci tık soru sormadan kapatır */
  li.dugme(/^Önizle$/).tikla(); await bosalt();
  assert.deepEqual([c.onaylar.length, pn.hidden], [5, true]);
  /* kirli + kabul ile Vazgeç: kapanır, odak açan düğmede, istek yok */
  ({ bi, mt } = await duzenleAc());
  bi.value = "Yeni başlık"; once = c.istekler.length; diger.odak = false;
  pn.sinifli("eylemler")[0].childNodes[1].tikla(); await onayBit(c);
  assert.deepEqual([c.onaylar.length, pn.hidden, diger.odak, c.istekler.length], [6, true, true, once]);
  /* kirli + kabul ile Esc (kit zinciri): kapanır, odak paneli açan düğmeye (alan silindiği için başlığa düşmez) */
  ({ bi, mt } = await duzenleAc());
  const don = pn._don; mt.value = "değişti"; mt.focus();
  c.acikliklar[c.acikliklar.length - 1].o.kapat(); await onayBit(c);
  assert.deepEqual([c.onaylar.length, pn.hidden, c.document.activeElement === don, !!don], [7, true, true, true]);
  /* kirli + Ertele, "Değişiklikleri at" (inceleme #1): Ertele paneli açılır, odak tarih girdisinde (Diğer'e geri verme ezmez) */
  ({ bi, mt } = await duzenleAc());
  mt.value = "yine değişti";
  menuOge(li, "ertele").tikla(); await bosalt(); await bosalt();
  diger.focus(); /* kitin geri vermesi */
  await onayBit(c);
  const tg = pn.etiketli("input")[0];
  assert.deepEqual([c.onaylar.length, pn.hidden, pn._ne, tg.getAttribute("type"), c.document.activeElement === tg], [8, false, "ertele", "datetime-local", true]);
  /* kirli + Şimdi paylaş (inceleme #8): önce değişiklik sorusu; paylaşım onayında Vazgeç → düzenleme yerinde kalır, istek yok */
  ({ bi, mt } = await duzenleAc());
  mt.value = "paylaşmadan önce";
  karar = (o) => o.tamam === "Değişiklikleri at";
  once = c.istekler.length;
  menuOge(li, "simdi").tikla(); await onayBit(c); await onayBit(c);
  assert.deepEqual(c.onaylar.slice(-2).map((o) => o.tamam), ["Değişiklikleri at", "Evet, şimdi paylaş"]);
  assert.deepEqual([pn.hidden, pn._ne, mt.value, c.istekler.length], [false, "duzenle", "paylaşmadan önce", once]);
  /* kirli + Atla kabul: tek soru (Atla), panel kapanır, atlama isteği gider */
  karar = () => true;
  const n0 = c.onaylar.length;
  menuOge(li, "atla").tikla(); await onayBit(c);
  assert.deepEqual([c.onaylar.length - n0, c.onaylar[c.onaylar.length - 1].tamam, pn.hidden], [1, "Evet, atla", true]);
  assert.ok(c.istekler.includes("POST /app/cmsposts/30/skip"));
});

test("3b G8.2 kit zinciri yokken Esc (panel keydown) aynı yol; kit hiç yokken kirli form da kapanır (tarayıcı onay kutusu yok)", async () => {
  const c = yukle({ onay: () => false });
  hazirla(c);
  c.yanit = (yol) => (yol.endsWith("/view") ? { _s: 200, ok: true, title: "T", markdown: "x" } : cms());
  const li = satir(c, 30), pn = li.sinifli("cms-yakin-panel")[0];
  menuOge(li, "duzenle").tikla(); await bosalt();
  pn.etiketli("textarea")[0].value = "değişti";
  pn.ates("keydown", { key: "Escape" }); await bosalt(); await bosalt();
  assert.deepEqual([c.onaylar.length, pn.hidden], [1, false], "kirli: soru, form açık");
  pn.etiketli("textarea")[0].value = "x";
  pn.ates("keydown", { key: "Escape" }); await bosalt();
  assert.deepEqual([c.onaylar.length, pn.hidden], [1, true], "temiz: soru yok, kapandı");
  const k = yukle({ kit: false });
  hazirla(k);
  k.yanit = (yol) => (yol.endsWith("/view") ? { _s: 200, ok: true, title: "T", markdown: "x" } : cms());
  const l2 = satir(k, 30), p2 = l2.sinifli("cms-yakin-panel")[0];
  menuOge(l2, "duzenle").tikla(); await bosalt();
  p2.etiketli("textarea")[0].value = "değişti";
  p2.sinifli("eylemler")[0].childNodes[1].tikla(); await bosalt();
  assert.equal(p2.hidden, true);
  assert.doesNotMatch(JS, /\bconfirm\(/);
});

test("4 E2.5 yoklama: 30 → 60 → 120 sn, en çok 15 GET (30 dakikada ≤ 15), aralık kısalmaz; bütçe bitince 'Hâlâ yazılıyor' notu", async () => {
  const c = yukle();
  c.yanit = () => cms();
  await c.yukle(false); await bosalt();
  assert.equal(GETler(c), 1, "ilk yükleme");
  await ilerle(c, T0 + 30 * DK);
  const yoklama = GETler(c) - 1;
  assert.ok(yoklama <= 15, "30 dakikada ≤ 15 GET: " + yoklama);
  assert.equal(yoklama, 15);
  const aralik = c.zaman.filter((z) => z.ms >= 30000).map((z) => z.ms);
  assert.deepEqual(aralik, [30000, 60000, ...Array(13).fill(120000)]);
  assert.ok(aralik.every((x, i) => i === 0 || x >= aralik[i - 1]), "aralık hiç kısalmaz");
  assert.equal(aralik.reduce((a, b) => a + b, 0), 1650000, "≈ 27,5 dk");
  /* bütçe bitti: zamanlayıcı yok; bir saat sonra da istek yok */
  await ilerle(c, T0 + 90 * DK);
  assert.equal(GETler(c), 16);
  const K = c.Kal();
  assert.deepEqual([K.kontrolNot.hidden, K.kontrolNot.textContent, K.kontrolNot.className], [false, "Hâlâ yazılıyor; sitene gönderilince e-posta gelir.", "cms-kontrol-not"]);
  /* EN */
  const e = yukle({ en: true });
  e.yanit = () => cms();
  await e.yukle(false); await ilerle(e, T0 + 60 * DK);
  assert.equal(e.Kal().kontrolNot.textContent, "Still writing; you’ll get an email once it’s sent to your site.");
  /* yalnız gönderilen yazı varsa gönderim cümlesi; yalnız hazır yazı varsa not yok (saatinde gider) */
  const g = yukle();
  g.yanit = () => cms({ posts: [yazi({ id: 40, state: "gonderiliyor", title: "Yolda" })] });
  await g.yukle(false); await ilerle(g, T0 + 60 * DK);
  assert.equal(g.Kal().kontrolNot.textContent, "Gönderim sürüyor; bitince e-posta gelir.");
  const h = yukle();
  h.yanit = () => cms({ posts: [HAZIR] });
  await h.yukle(false); await ilerle(h, T0 + 60 * DK);
  assert.deepEqual([GETler(h), h.Kal().kontrolNot.hidden], [16, true]);
  /* süren yazı yoksa yoklama hiç kurulmaz */
  const y = yukle();
  y.yanit = () => cms({ posts: [] });
  await y.yukle(false); await ilerle(y, T0 + 30 * DK);
  assert.equal(GETler(y), 1);
  /* yazı bitince (yoklama yanıtında süren yazı yok) yoklama durur */
  const b = yukle(); let n = 0;
  b.yanit = (yol) => (yol.endsWith("/view") ? { _s: 200, ok: true, title: "T", markdown: "x" } : ++n < 3 ? cms() : cms({ posts: [yazi({ id: 31, state: "gonderildi", title: "Bitti" })] }));
  await b.yukle(false); await ilerle(b, T0 + 30 * DK);
  assert.equal(GETler(b), 3);
  assert.equal(b.Kal().kontrolNot.hidden, true);
});

test("4b E2.5 gizli sekmede 0 GET; görünür olunca aralığın kalanı (son kontrolden beri dolduysa hemen); yoklama hatası sıradaki aralıkla sürer", async () => {
  /* baştan gizli: 30 dakikada yoklama isteği yok */
  const c = yukle({ gizli: true });
  c.yanit = () => cms();
  await c.yukle(false);
  await ilerle(c, T0 + 30 * DK);
  assert.equal(GETler(c), 1, "yalnız ilk yükleme");
  assert.equal(c.zaman.filter((z) => z.ms >= 30000).length, 0, "zamanlayıcı kurulmadı");
  assert.equal(c.document.dinle.visibilitychange, undefined, "dinleyici smcCmsBasla'da");
  /* görünür: aralık çoktan doldu, hemen bir istek; sonra 60 sn */
  const v = yukle({ gizli: true });
  v.yanit = () => cms();
  v.window.smcCmsBasla(v.api); await bosalt(); await bosalt();
  assert.equal(v.document.dinle.visibilitychange.length, 1);
  await ilerle(v, T0 + 10 * DK);
  assert.equal(GETler(v), 1);
  v.document.hidden = false; v.document.dinle.visibilitychange[0](); await ilerle(v, v.saat.t);
  assert.equal(GETler(v), 2, "görünür olunca hemen");
  await ilerle(v, v.saat.t + 59000);
  assert.equal(GETler(v), 2);
  await ilerle(v, v.saat.t + 1000);
  assert.equal(GETler(v), 3, "ardından 60 sn");
  /* yoklama sürerken gizlenince bekleyen zamanlayıcı iptal, gizliyken istek yok; 20 sn sonra görünür → kalan 100 sn beklenir */
  v.document.hidden = true; v.document.dinle.visibilitychange[0]();
  await ilerle(v, v.saat.t + 20 * DK);
  assert.equal(GETler(v), 3, "gizliyken 0 GET");
  const t1 = v.saat.t;
  v.document.hidden = false; v.document.dinle.visibilitychange[0]();
  await ilerle(v, t1);
  assert.equal(GETler(v), 4, "son kontrolden beri 20 dk: hemen");
  v.document.hidden = true; v.document.dinle.visibilitychange[0]();
  await ilerle(v, v.saat.t + 20000);
  v.document.hidden = false; v.document.dinle.visibilitychange[0]();
  await ilerle(v, v.saat.t + 99000);
  assert.equal(GETler(v), 4, "aralığın kalanı (120 − 20 sn) dolmadan istek yok");
  await ilerle(v, v.saat.t + 1000);
  assert.equal(GETler(v), 5);
  /* hızlı gizle / göster istek sayısını artırmaz (aralık kısalmaz) */
  for (let i = 0; i < 10; i++) { v.document.hidden = true; v.document.dinle.visibilitychange[0](); v.document.hidden = false; v.document.dinle.visibilitychange[0](); await ilerle(v, v.saat.t + 1000); }
  assert.equal(GETler(v), 5);
  /* yoklama ağ / sunucu hatası: sıradaki aralıkla sürer; oturum hatasında durur */
  const h = yukle(); let n = 0;
  h.yanit = (yol) => (yol.endsWith("/view") ? { _s: 200, ok: true, title: "T", markdown: "x" } : ++n === 2 ? { _s: 0 } : cms());
  await h.yukle(false); await ilerle(h, T0 + 30 * DK);
  assert.equal(GETler(h), 16, "düşen istek de bütçeden sayılır, yoklama sürer");
  const o = yukle(); let m = 0;
  o.yanit = (yol) => (yol.endsWith("/view") ? { _s: 200, ok: true, title: "T", markdown: "x" } : ++m === 2 ? { _s: 401, error: "auth" } : cms());
  await o.yukle(false); await ilerle(o, T0 + 30 * DK);
  assert.equal(GETler(o), 2);
});

test("5 E2.5 'Son kontrol HH:MM · Yenile' Sıradaki yazılar'ın altında; Yenile aynı uç + sayaç sıfır; başarısızlıkta saat aynı, neden altında", async () => {
  const c = yukle();
  c.yanit = () => cms();
  await c.yukle(false);
  const K = c.Kal(), g = K.panel.childNodes;
  const i = g.indexOf(K.sira);
  assert.ok(i >= 0 && g[i + 1] === K.kontrol && g[i + 2] === K.kontrolNot, "liste kabının hemen altında (liste yeniden çizilse de yerinde)");
  assert.deepEqual([K.kontrol.tagName, K.kontrol.className, K.kontrol.hidden], ["P", "cms-kontrol", false]);
  assert.equal(K.kontrol.textContent, "Son kontrol 14:00·Yenile");
  const b = K.kontrol.dugme(/^Yenile$/);
  assert.deepEqual([b.className, b.getAttribute("type"), b.getAttribute("aria-label"), b.hasAttribute("data-birincil")], ["btn btn-metin btn-kucuk cms-kontrol-yenile", "button", "Listeyi yenile", false]);
  assert.equal(K.kontrol.childNodes[1].getAttribute("aria-hidden"), "true", "ayraç okunmaz");
  assert.equal(K.kontrol.getAttribute("role") || K.kontrol.getAttribute("aria-live"), null, "canlı bölge değil");
  /* 5 yoklama sonra Yenile: tek GET, saat güncel, sayaç sıfır (sıradaki aralık 30 sn), duyuru */
  await ilerle(c, T0 + 10 * DK);
  assert.equal(c.Durum().yoklaSay, 6, "30 + 60 + 4 × 120 sn = 9,5 dk");
  c.saat.t = T0 + 12 * DK + 30000;
  const once = GETler(c);
  b.tikla(); await bosalt(); await bosalt();
  assert.equal(GETler(c), once + 1);
  assert.equal(K.kontrolZ.textContent, "Son kontrol 14:12");
  assert.equal(c.Durum().yoklaSay, 0);
  assert.equal(c.zaman.filter((z) => !z.iptal && !z.bitti && z.ms >= 30000).map((z) => z.ms).join(), "30000");
  await ilerle(c, c.saat.t + 100);
  assert.equal(c.DURUM.textContent, "Liste yenilendi.");
  assert.equal(b.getAttribute("aria-busy"), null, "meşgul bitti");
  /* bütçe bittikten sonra Yenile notu kaldırır, yoklamayı baştan başlatır */
  await ilerle(c, c.saat.t + 60 * DK);
  assert.equal(K.kontrolNot.hidden, false);
  b.tikla(); await bosalt(); await bosalt();
  assert.equal(K.kontrolNot.hidden, true);
  /* başarısız: saat değişmez, neden kontrol satırının altında (hata tonu), duyurulur */
  c.saat.t += 5 * DK;
  c.yanit = () => ({ _s: 0 });
  const z0 = K.kontrolZ.textContent;
  b.tikla(); await bosalt(); await bosalt();
  assert.equal(K.kontrolZ.textContent, z0);
  assert.deepEqual([K.kontrolNot.hidden, K.kontrolNot.textContent, K.kontrolNot.className],
    [false, "Yenilenemedi. Sunucuya ulaşılamadı. Bağlantını kontrol edip yeniden dene.", "cms-kontrol-not cms-kontrol-not--hata"]);
  await ilerle(c, c.saat.t + 100);
  assert.equal(c.DURUM.textContent, "Yenilenemedi. Sunucuya ulaşılamadı. Bağlantını kontrol edip yeniden dene.");
  /* sonraki başarılı okuma notu kaldırır */
  c.yanit = () => cms();
  await ilerle(c, c.saat.t + 3 * DK);
  assert.equal(K.kontrolNot.hidden, true);
  /* EN */
  const e = yukle({ en: true });
  e.yanit = () => cms();
  await e.yukle(false);
  assert.equal(e.Kal().kontrol.textContent, "Last checked 14:00·Refresh");
  assert.equal(e.Kal().kontrol.dugme(/^Refresh$/).getAttribute("aria-label"), "Refresh the list");
  /* boş düzen (bağlı site yok) ve plan kilidinde satır yok */
  for (const o of [{ sites: [], posts: [] }, { limits: { sites: 0, used: 0, plan_required: "pro" } }]) {
    const k = yukle();
    k.yanit = () => cms(o);
    await k.yukle(false);
    assert.equal(k.Kal().kontrol, null);
    assert.equal(k.GV.tumu((x) => x.className.includes("cms-kontrol")).length, 0);
  }
});

test("6 CSS: önizleme tipografisi, kontrol satırı .bo-sayfa altında (blog.html etkilenmez); amber / !important / satır içi stil yok", () => {
  const i = SB.indexOf("/* obux11 G8.1"), j = SB.indexOf("/* planlı boş slot", i);
  assert.ok(i > 0 && j > i);
  const blok = SB.slice(i, j);
  const kurallar = blok.replace(/\/\*[\s\S]*?\*\//g, "").split("}").map((x) => x.trim()).filter(Boolean);
  assert.ok(kurallar.length >= 15);
  for (const k of kurallar) assert.match(k, /^\.bo-sayfa /, k);
  assert.doesNotMatch(blok.replace(/\/\*[\s\S]*?\*\//g, ""), /!important|accent|amber|#ffb71b|--marka/i);
  assert.match(blok, /\.bo-sayfa \.cms-yakin-metin\{white-space:normal;/);
  assert.match(blok, /\.bo-sayfa \.cms-yakin-metin>\.cms-md-kod\{[^}]*white-space:pre-wrap/);
  assert.match(blok, /\.bo-sayfa \.cms-yakin-metin li::marker\{color:var\(--ink3\)\}/);
  assert.match(blok, /\.bo-sayfa \.cms-kontrol-not--hata\{color:var\(--danger\)\}/);
  assert.doesNotMatch(JS, /\.style\.|setAttribute\('style'/);
});

test("7 değişmeyenler + ?v: cms.js f36 (Otomatik blog TR + EN), studyo-blog.css f49 (4 sayfa), cms.css f21 aynen; eski f35 / f49 hiçbir HTML'de yok; pinler", () => {
  assert.match(JS, /var PRO_CAGRI=L\('Pro’ya geç · 3\.299 TL\/ay, KDV dahil','Upgrade to Pro · \$79\/mo, VAT included'\);/);
  /* Esc'nin bugünkü davranışı: kit zinciri yoksa panel keydown, varsa ckOdak.aciklik (ikisi de birak üzerinden kapat) */
  assert.match(JS, /panel\.addEventListener\('keydown',function\(e\)\{if\(e\.key!=='Escape'\|\|e\.defaultPrevented\|\|panel\.hidden\|\|\(window\.ckOdak&&window\.ckOdak\.aciklik\)\)return;e\.preventDefault\(\);birak\(/);
  const html = ["blog-otomatik.html", "en/blog-autopilot.html", "blog.html", "en/blog.html"];
  let js = 0, sb = 0, cc = 0;
  for (const p of html) {
    const h = oku(p);
    assert.doesNotMatch(h, /\/assets\/cms\.js\?v=(?!f48")/, p);
    assert.doesNotMatch(h, /\/assets\/studyo-blog\.css\?v=(?!f58")/, p);
    js += (h.match(/\/assets\/cms\.js\?v=f48"/g) || []).length; sb += (h.match(/\/assets\/studyo-blog\.css\?v=f58"/g) || []).length; cc += (h.match(/\/assets\/cms\.css\?v=f24"/g) || []).length;
  }
  assert.deepEqual([js, sb, cc], [2, 4, 2]);
  const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
  assert.match(read("./hak-yonetici-istemci.test.mjs"), /"cms\.js": \["f48", "f47", "f46", "f45", "f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34", "f33", /);
  assert.match(read("./studyo-deneme-kilit.test.mjs"), /"cms\.js": "f48"[\s\S]*"cms\.css": "f24"[\s\S]*"studyo-blog\.css": "f58"/);
});

/* inceleme #2–#6 */
test("8 inceleme #2 Yenile: 401 / köken genel akışa, 403 izin metni (ikisinde yoklama durur); 429 hizMetni, yoklama sürer", async () => {
  const kur = async (hata) => {
    const c = yukle(); const gh = [];
    c.api.genelHata = (j) => gh.push(j._s + ":" + (j.error || ""));
    c.yanit = () => cms();
    await c.yukle(false);
    c.yanit = () => hata;
    c.Kal().kontrol.dugme(/^Yenile$/).tikla(); await bosalt(); await bosalt(); await bosalt();
    const bekleyen = c.zaman.filter((z) => !z.iptal && !z.bitti && z.ms >= 30000).length;
    return { c, gh, K: c.Kal(), bekleyen };
  };
  for (const h of [{ _s: 401, error: "auth" }, { _s: 403, error: "origin" }]) {
    const { gh, K, bekleyen } = await kur(h);
    assert.deepEqual(gh, [h._s + ":" + h.error], "genel oturum / köken akışı");
    assert.deepEqual([K.kontrolNot.hidden, bekleyen], [true, 0], "yerel not yok, yoklama durdu");
  }
  {
    const { c, gh, K, bekleyen } = await kur({ _s: 403, error: "forbidden" });
    assert.deepEqual([gh.length, bekleyen, K.kontrolNot.hidden], [0, 0, false]);
    assert.equal(K.kontrolNot.textContent, "Yenilenemedi. Bu bölümü görme yetkin yok. Hesap sahibine ya da yöneticine danış.");
    assert.doesNotMatch(K.kontrolNot.textContent, /anahtar/);
    /* yoklama durdu: 30 dakikada istek yok */
    const n = GETler(c); await ilerle(c, c.saat.t + 30 * DK);
    assert.equal(GETler(c), n);
  }
  {
    const { c, K, bekleyen } = await kur({ _s: 429, error: "rate" });
    assert.equal(K.kontrolNot.textContent, "Yenilenemedi. Çok fazla deneme yaptın. Daha sonra yeniden dene.");
    assert.equal(bekleyen, 1, "429 geçici: yoklama sıradaki aralıkla sürer");
    assert.equal(c.zaman.filter((z) => !z.iptal && !z.bitti && z.ms >= 30000)[0].ms, 30000);
  }
  /* EN izin metni */
  const e = yukle({ en: true });
  e.yanit = () => cms(); await e.yukle(false);
  e.yanit = () => ({ _s: 403, error: "forbidden" });
  e.Kal().kontrol.dugme(/^Refresh$/).tikla(); await bosalt(); await bosalt(); await bosalt();
  assert.equal(e.Kal().kontrolNot.textContent, "Couldn’t refresh. You don’t have access to this section. Ask the account owner or your admin.");
  /* yoklama isteği 429: sürer; 403: durur */
  for (const [h, beklenen] of [[{ _s: 429, error: "rate" }, 16], [{ _s: 403, error: "forbidden" }, 2]]) {
    const y = yukle(); let m = 0;
    y.yanit = (yol) => (yol.endsWith("/view") ? { _s: 200, ok: true, title: "T", markdown: "x" } : ++m === 2 ? h : cms());
    await y.yukle(false); await ilerle(y, T0 + 30 * DK);
    assert.equal(GETler(y), beklenen, "yoklama " + h._s);
  }
});

test("8b inceleme #3 yanıt yarışı: Yenile yanıtı eski kalsa da yoklama baştan kurulur; #4 görünür olunca kalan süre son istekten", async () => {
  const c = yukle();
  c.yanit = () => cms();
  await c.yukle(false); await ilerle(c, T0 + 60 * DK);
  assert.equal(c.Kal().kontrolNot.hidden, false, "bütçe bitti, not görünür");
  assert.equal(c.zaman.filter((z) => !z.iptal && !z.bitti && z.ms >= 30000).length, 0);
  /* her okuma sırasında yerel bir işlem işleniyor (surum artar): üç okuma da eski, yanıt uygulanmaz */
  c.yanit = () => { c.surum += 1; return cms(); };
  c.Kal().kontrol.dugme(/^Yenile$/).tikla(); await bosalt(); await bosalt(); await bosalt(); await bosalt();
  assert.equal(c.Durum().yoklaSay, 0);
  assert.deepEqual(c.zaman.filter((z) => !z.iptal && !z.bitti && z.ms >= 30000).map((z) => z.ms), [30000], "yoklama baştan kuruldu");
  assert.equal(c.Kal().kontrolNot.hidden, true);
  /* #4: yoklama ağ hatasıyla düşer, hemen gizlenir; 10 sn sonra görünür → kalan süre düşen istekten sayılır (60 − 11 sn) */
  const v = yukle(); let n = 0;
  v.yanit = () => (++n === 2 ? { _s: 0 } : cms());
  v.window.smcCmsBasla(v.api); await bosalt(); await bosalt();
  await ilerle(v, T0 + 30000);
  assert.equal(GETler(v), 2, "ilk yükleme + düşen yoklama");
  v.saat.t = T0 + 31000; v.document.hidden = true; v.document.dinle.visibilitychange[0]();
  v.saat.t = T0 + 41000; v.document.hidden = false; v.document.dinle.visibilitychange[0]();
  await ilerle(v, T0 + 89999);
  assert.equal(GETler(v), 2, "düşen istekten bu yana aralık dolmadan istek yok");
  await ilerle(v, T0 + 90000);
  assert.equal(GETler(v), 3);
});

test("8c inceleme #5 liste işareti (iç içe li'de circle değil) ve #6 satır içi Markdown W mdSpans ile aynı", () => {
  assert.match(SB, /\.bo-sayfa \.cms-yakin-metin>ul\{list-style-type:disc\}/);
  assert.match(SB, /\.bo-sayfa \.cms-yakin-metin>ol\{list-style-type:decimal\}/);
  const c = yukle();
  const duz = (k) => { const out = []; const yur = (n, f) => { for (const x of n.childNodes) { if (x.tagName === "#text") { if (x.textContent) out.push({ t: x.textContent, ...f }); } else yur(x, { ...f, ...(x.localName === "strong" ? { b: 1 } : x.localName === "em" ? { i: 1 } : x.localName === "code" ? { c: 1, t0: x._t } : {}) }); } if (n._t && n.localName === "code") out.push({ t: n._t, ...f }); }; yur(k, {}); return out; };
  const birles = (l) => l.reduce((a, x) => { const k = (x.b ? "b" : "") + (x.i ? "i" : "") + (x.c ? "c" : ""), s = a[a.length - 1]; if (s && s.k === k) s.t += x.t; else a.push({ k, t: x.t }); return a; }, []);
  const istemci = (s) => birles(duz(c.mdSatir(c.document.createElement("p"), s)).map((x) => ({ t: x.t, b: x.b, i: x.i, c: x.c })));
  const sunucu = (s) => birles(mdSpans(s).map((x) => ({ t: x.text, b: x.bold, i: x.italic, c: x.code })));
  for (const s of ["my_var and *bold* x_y", "[t](javascript:alert(1))", "[a **b**](https://x.com/a_b) c", "**kalın** ve *eğik* ve `kod` ve __alt__ ve _eğik_",
    "dosya_adi_burada ve _gerçek_", "[metin](https://ornek.com (parantez))", "a * b * c", "<img src=x onerror=alert(1)>", "**iç *eğik* kalın**", "`a_b_c` _x_"]) {
    assert.deepEqual(istemci(s), sunucu(s), s);
  }
  /* inceleme #6 örnekleri: *bold* snake_case eşleşmesi atlanınca düz kalır; güvensiz / parantezli adres düz metin */
  assert.deepEqual(istemci("my_var and *bold* x_y"), [{ k: "", t: "my_var and *bold* x_y" }]);
  assert.deepEqual(istemci("[t](javascript:alert(1))"), [{ k: "", t: "[t](javascript:alert(1))" }]);
});
