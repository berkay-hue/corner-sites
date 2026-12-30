// SMC Kütüphane K6 (21.12): kütüphaneden yayınla — yalnız ön yüz (varlik-yayin.js + varlik-sayfa.js + studyo-medya-sec.js +
// studyo-kuyruk.js); sunucu kodu değişmez (sözleşme form-worker/src/varlik.js "K6"). studyo-kurgu-yayin.js K4 tabanında kalır.
// a) Saf işlevler (varlik-yayin.js): uygunluk (tür/mime/boyut), hata metinleri TR+EN (403/404/400/413/415/429/503), tek uçuş, url aynen.
// b) Kapı: kutDurum false/null (404/503 → bayrak kapalı/bilinmiyor) iken ızgarada Yayınla yok, medya seçici eski 3 sekme AYNEN.
// c) Izgara: uygun türde Yayınla; webp/quicktime/25 MB üstü pasif + neden; pdf'te yok; çift tıklamada tek istek; url sessionStorage'a aynen.
// d) Medya seçici 4. sekme "Kütüphanem": rol/aria-selected/ok tuşları; seçilen varlık yayin url'si o.sec'e (→ media_url) aynen.
// e) Kuyruk ?kutuphane=<id>: kutOn media_url = yayin url'si aynen; kurgu-yayin'de kütüphane yolu YOK (ölü yol kaldırıldı); ?v sabitleri.
// Düzeltme turu: Kütüphanem sayfalı (d5); /yayin ya da liste 404'ü bayrak kapalıysa nötr metin + kapı kapanır (a5, c4, d6).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const VY_SRC = oku("assets/varlik-yayin.js");
const SAYFA = oku("assets/varlik-sayfa.js");
const MS_SRC = oku("assets/studyo-medya-sec.js");
const KUY = oku("assets/studyo-kuyruk.js");
const KY = oku("assets/studyo-kurgu-yayin.js");
const VY = createRequire(import.meta.url)("../../sites/app.socialmediacorner.co/assets/varlik-yayin.js");

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  let j = src.indexOf("{", i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue } if (c === q) q = null; continue }
    if (c === "'" || c === '"' || c === "`") { q = c; continue }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + bas);
}
const bekle = (ms = 5) => new Promise((r) => setTimeout(r, ms));
const URL_Y = "https://medya.ornek.test/m/abc123.png?imza=1";

/* ---------- küçük sahte DOM (olaylı, basit seçicili) ---------- */
function uyar(n, sel) {
  if (!n || !n.attrs) return false;
  let m;
  if ((m = /^\.([\w-]+)$/.exec(sel))) return String(n.className || "").split(/\s+/).includes(m[1]);
  if ((m = /^\[([\w-]+)="([^"]*)"\]$/.exec(sel))) return n.getAttribute(m[1]) === m[2];
  if ((m = /^\[([\w-]+)\]$/.exec(sel))) return n.getAttribute(m[1]) != null;
  return n.tagName === sel.toUpperCase();
}
class E {
  constructor(tag, doc) { this.tagName = String(tag).toUpperCase(); this.children = []; this.attrs = {}; this.className = ""; this._t = ""; this.parentNode = null; this.id = ""; this._l = {}; this._doc = doc }
  // hidden / tabIndex gerçek DOM gibi özniteliği yansıtır
  get hidden() { return "hidden" in this.attrs }
  set hidden(v) { if (v) this.attrs.hidden = ""; else delete this.attrs.hidden }
  get tabIndex() { return "tabindex" in this.attrs ? Number(this.attrs.tabindex) : 0 }
  set tabIndex(v) { this.attrs.tabindex = String(v) }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join("") }
  set textContent(v) { this._t = String(v); this.children = [] }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c }
  insertBefore(c, r) { if (r == null) return this.appendChild(c); if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.splice(this.children.indexOf(r), 0, c); return c }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c }
  replaceChild(n, o) { const i = this.children.indexOf(o); if (n.parentNode) n.parentNode.removeChild(n); this.children[i] = n; n.parentNode = this; o.parentNode = null; return o }
  get firstChild() { return this.children[0] || null }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "id") this.id = String(v) }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null }
  removeAttribute(k) { delete this.attrs[k] }
  addEventListener(t, f) { (this._l[t] = this._l[t] || []).push(f) }
  dispatchEvent(e) { if (!e.target) e.target = this; (this._l[e.type] || []).slice().forEach((f) => f.call(this, e)); if (e.bubbles && this.parentNode) this.parentNode.dispatchEvent(e); return true }
  click() { this.dispatchEvent({ type: "click", bubbles: true }) }
  focus() { if (this._doc) this._doc.activeElement = this }
  close(v) { this.returnValue = v; this.dispatchEvent({ type: "close" }) }
  matches(s) { return uyar(this, s) }
  closest(s) { let n = this; while (n && n.attrs) { if (uyar(n, s)) return n; n = n.parentNode } return null }
  contains(x) { while (x) { if (x === this) return true; x = x.parentNode } return false }
  querySelectorAll(s) { const o = []; const gez = (n) => n.children.forEach((c) => { if (uyar(c, s)) o.push(c); gez(c) }); gez(this); return o }
  querySelector(s) { return this.querySelectorAll(s)[0] || null }
  tum(sinif) { return this.querySelectorAll("." + sinif) }
}
class Depo { constructor(o) { this.m = Object.assign({}, o || {}) } getItem(k) { return k in this.m ? this.m[k] : null } setItem(k, v) { this.m[k] = String(v) } removeItem(k) { delete this.m[k] } }
function belge(lang) {
  const d = {};
  d.createElement = (t) => new E(t, d);
  d.createElementNS = (ns, t) => new E(t, d);
  d.createTextNode = (s) => { const e = new E("#text", d); e._t = String(s); return e };
  d.body = new E("body", d);
  d.activeElement = d.body;
  d.documentElement = { getAttribute: (k) => (k === "lang" ? lang : null) };
  d.getElementById = (id) => d.body.querySelector('[id="' + id + '"]');
  return d;
}
/* Yapı imzası: etiket + öznitelikler (oturuma bağlı ms-<n> öneki ayıklanır) + metin; iki DOM'un aynı olduğunu karşılaştırmak için */
function imza(n) {
  if (n.tagName === "#TEXT") return JSON.stringify(n._t);
  const a = Object.keys(n.attrs).sort().map((k) => k + "=" + String(n.attrs[k]).replace(/ms-[0-9a-z]+-/g, "ms-X-")).join(",");
  return n.tagName + "." + n.className + "[" + a + "]" + JSON.stringify(n._t) + "(" + n.children.map(imza).join("") + ")";
}

/* ---------- a) saf işlevler ---------- */
test("a1) durum: gorsel/logo/video + png/jpeg/mp4/webm uygun; webp/quicktime pasif (mime); 25 MB üstü pasif (boyut); pdf ve yarım kalan → null", () => {
  const v = (tur, mime, ek) => Object.assign({ id: 7, tur, mime, boyut: 1000, durum: "hazir" }, ek || {});
  assert.equal(VY.durum(v("gorsel", "image/png")), "uygun");
  assert.equal(VY.durum(v("gorsel", "image/jpeg")), "uygun");
  assert.equal(VY.durum(v("logo", "image/png")), "uygun");
  assert.equal(VY.durum(v("video", "video/mp4")), "uygun");
  assert.equal(VY.durum(v("video", "video/webm")), "uygun");
  assert.equal(VY.durum(v("gorsel", "image/webp")), "mime");
  assert.equal(VY.durum(v("video", "video/quicktime")), "mime");
  assert.equal(VY.durum(v("logo", "image/svg+xml")), "mime");
  assert.equal(VY.durum(v("video", "video/mp4", { boyut: 25000001 })), "boyut");
  assert.equal(VY.durum(v("video", "video/mp4", { boyut: 25000000 })), "uygun", "sınır dahil (publish-media MEDIA_MAX)");
  assert.equal(VY.durum(v("pdf", "application/pdf")), null);
  assert.equal(VY.durum(v("gorsel", "image/png", { durum: "yukleniyor" })), null);
  assert.equal(VY.durum(null), null);
  assert.equal(VY.MAX, 25000000);
  assert.match(VY.neden("mime", v("gorsel", "image/webp"), "tr"), /WebP\/MOV/);
  assert.equal(VY.neden("boyut", v("video", "video/mp4"), "tr"), "Bu video yayın sınırını aşıyor (25 MB).");
  assert.equal(VY.neden("boyut", v("gorsel", "image/png"), "en"), "This file exceeds the publishing limit (25 MB).");
});

test("a2) hataMesaj TR+EN: 403 plan_required, 404 sahiplik, 400 varlik_tur, 413 video/dosya, 415, 429, 503, ağ; sunucu metni ekrana çıkmaz", () => {
  const r = (status, error, ek) => ({ status, data: Object.assign({ ok: false, error }, ek || {}) });
  const H = (res, dil, tur) => VY.hataMesaj(res, dil, tur);
  assert.equal(H(r(403, "plan_required"), "tr"), "Kütüphaneden yayınlama Pro planda. Planını yükselttikten sonra yeniden dene.");
  assert.equal(H(r(403, "plan_required"), "en"), "Publishing from the library is on the Pro plan. Upgrade your plan, then try again.");
  assert.ok(VY.proMu(r(403, "plan_required")) && !VY.proMu(r(404, "not_found")));
  assert.equal(H(r(404, "not_found"), "tr"), "Bu dosya bulunamadı ya da başka bir hesaba ait. Listeyi yenileyip yeniden dene.");
  assert.equal(H(r(404, "not_found"), "en"), "This file was not found or belongs to another account. Refresh the list and try again.");
  assert.equal(H(r(400, "varlik_tur"), "tr"), "Yalnız görsel, logo ve video yayınlanabilir; PDF yayınlanamaz.");
  assert.equal(H(r(413, "size", { max: 25000000 }), "tr", "video"), "Bu video yayın sınırını aşıyor (25 MB).");
  assert.equal(H(r(413, "size", { max: 25000000 }), "en", "video"), "This video exceeds the publishing limit (25 MB).");
  assert.equal(H(r(413, "size"), "tr", "gorsel"), "Bu dosya yayın sınırını aşıyor (25 MB).");
  assert.equal(H(r(413, "size"), "en", "logo"), "This file exceeds the publishing limit (25 MB).");
  assert.match(H(r(415, "media_type", { mime: "image/webp" }), "tr"), /^Bu biçim \(WebP\/MOV\) yayınlanamaz/);
  assert.match(H(r(415, "media_type", { mime: "video/quicktime" }), "en"), /^This format \(WebP\/MOV\) can’t be published/);
  assert.match(H(r(429, "rate"), "tr"), /^Bugünkü yayın yükleme hakkın doldu \(kütüphane ve dosya yükleme ortak sayılır\)/);
  assert.match(H(r(429, "rate"), "en"), /^You have used today’s publishing uploads \(library and file uploads count together\)/);
  assert.match(H(r(503, "not_ready"), "tr"), /şu an kullanılamıyor/);
  assert.match(H({ status: 0, data: { ok: false, error: "network" } }, "en"), /Could not connect/);
  assert.equal(H({ _s: 429, error: "rate" }, "tr"), H(r(429, "rate"), "tr"), "varlik.js / smc-hesap biçimi (_s) de okunur");
  assert.equal(H(r(500, "<b>sunucu</b>"), "tr"), "Bir sorun oldu. Biraz sonra yeniden dene.", "bilinmeyen kod genel metin");
  assert.deepEqual(Object.keys(VY.METIN.tr).sort(), Object.keys(VY.METIN.en).sort(), "TR/EN aynı anahtarlar");
  assert.equal(VY.PRO_YOL.tr, "/fiyatlar#pl-pro"); assert.equal(VY.PRO_YOL.en, "/en/pricing#pl-pro");
});

test("a3) yayinla: aynı id için uçuşta tek istek; url aynen döner; geçersiz id istek atmaz; https olmayan url / 200 bozuk → başarısız", async () => {
  const istekler = [];
  let coz;
  const istek = (yol) => { istekler.push(yol); return new Promise((r) => { coz = r }) };
  const p1 = VY.yayinla("42", istek), p2 = VY.yayinla(42, istek);
  assert.equal(p1, p2, "ikinci çağrı aynı sözü alır");
  await bekle();
  assert.equal(VY.mesgulMu(42), true);
  assert.deepEqual(istekler, ["/app/varlik/42/yayin"]);
  coz({ status: 200, data: { ok: true, url: URL_Y, type: "image/png", size: 1234 } });
  assert.deepEqual(await p1, { ok: true, url: URL_Y, type: "image/png", size: 1234 });
  assert.equal(VY.mesgulMu(42), false, "bitince kilit açılır");
  for (const id of ["0", "-1", "1e3", "abc", "", null, "1234567890123456"]) {
    const r = await VY.yayinla(id, () => { throw new Error("istek atılmamalı") });
    assert.equal(r.ok, false); assert.equal(r.res.status, 404, String(id));
  }
  const kotu = await VY.yayinla(5, () => Promise.resolve({ status: 200, data: { ok: true, url: "javascript:alert(1)" } }));
  assert.equal(kotu.ok, false); assert.equal(kotu.res.status, 502);
  const ag = await VY.yayinla(6, () => Promise.reject(new Error("x")));
  assert.deepEqual(ag, { ok: false, res: { status: 0, data: { ok: false, error: "network" } } });
  const h403 = await VY.yayinla(8, () => Promise.resolve({ _s: 403, ok: false, error: "plan_required" }));
  assert.equal(h403.ok, false); assert.ok(VY.proMu(h403.res));
});

test("a4) kutDurum: smcHak yok → false; acik false → false; acik true → true; bilinmiyor → sessionStorage smc-kutuphane '1' ise true, yoksa null", () => {
  const kur = (hak, oturum) => { const win = { smcHak: hak, sessionStorage: oturum || new Depo() }; vm.runInNewContext(VY_SRC, { window: win }); return win.smcVarlikYayin.kutDurum() };
  assert.equal(kur(undefined), false);
  assert.equal(kur({ kutuphane: { acik: false } }), false);
  assert.equal(kur({ kutuphane: { acik: true } }), true);
  assert.equal(kur({}), null);
  assert.equal(kur({}, new Depo({ "smc-kutuphane": "1" })), true);
  assert.equal(kur({ kutuphane: { acik: false } }, new Depo({ "smc-kutuphane": "1" })), false, "bilinen kapalı önbellekten üstündür");
  assert.equal(VY.kutDurum(), false, "pencere yoksa (node) kapalı");
});

test("a5) yayinla + dogrula: /yayin 404 iken liste de 404 → 'kutuphane_kapali' (nötr metin, kapı kapanır); liste 200 → not_found kalır", async () => {
  const kur = (hak) => { const oturum = new Depo({ "smc-kutuphane": "1" }); const win = { smcHak: hak, sessionStorage: oturum }; vm.runInNewContext(VY_SRC, { window: win }); return { vy: win.smcVarlikYayin, oturum } };
  const ku = [];
  const { vy } = kur({ ku: (x) => ku.push(x) });
  let sorgu = 0;
  const r = await vy.yayinla(31, () => Promise.resolve({ status: 404, data: { ok: false, error: "not_found" } }), () => { sorgu++; return Promise.resolve({ _s: 404, ok: false, error: "not_found" }) });
  assert.equal(sorgu, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(r)), { ok: false, res: { status: 404, data: { ok: false, error: "kutuphane_kapali" } } });
  assert.equal(vy.kapaliMu(r.res), true);
  assert.deepEqual(JSON.parse(JSON.stringify(ku)), [{ kutuphane: false }], "smcHak.ku ile kapı kapanır (menü gizlenir, smc:kutuphane olayı)");
  for (const dil of ["tr", "en"]) {
    assert.equal(vy.hataMesaj(r.res, dil, "gorsel"), VY.METIN[dil].kutuphane_kapali);
    assert.doesNotMatch(vy.hataMesaj(r.res, dil), /başka bir hesaba|another account/);
  }
  const s200 = await vy.yayinla(32, () => Promise.resolve({ status: 404, data: { ok: false, error: "not_found" } }), () => Promise.resolve({ _s: 200, ok: true, varliklar: [] }));
  assert.equal(s200.res.data.error, "not_found", "bayrak açık: sahiplik 404'ü");
  assert.equal(vy.hataMesaj(s200.res, "tr"), VY.METIN.tr.not_found);
  const red = await vy.yayinla(33, () => Promise.resolve({ status: 404, data: { ok: false, error: "not_found" } }), () => Promise.reject(new Error("ag")));
  assert.equal(red.res.data.error, "not_found", "doğrulama ağ hatası → özgün yanıt");
  let sorulmadi = true;
  await vy.yayinla(34, () => Promise.resolve({ status: 413, data: { error: "size" } }), () => { sorulmadi = false; return {} });
  await vy.yayinla(35, () => Promise.resolve({ status: 200, data: { ok: true, url: URL_Y } }), () => { sorulmadi = false; return {} });
  assert.ok(sorulmadi, "yalnız 404'te doğrulanır");
  const yok = kur(undefined);
  await yok.vy.yayinla(36, () => Promise.resolve({ status: 404, data: { error: "not_found" } }), () => ({ _s: 404 }));
  assert.equal(yok.oturum.getItem("smc-kutuphane"), null, "smcHak yoksa oturum önbelleği silinir");
  assert.deepEqual(Object.keys(VY.METIN.tr).sort(), Object.keys(VY.METIN.en).sort(), "TR/EN anahtarlar eşit");
});

/* ---------- b+c) ızgara (varlik-sayfa.js yayinDugme/yayinla) ---------- */
function izgaraKur({ lang = "tr", kapi = true, yanit, liste } = {}) {
  const d = belge(lang), istekler = [], bildirim = [], gidis = [], oturum = new Depo(), listeCagri = [];
  d.querySelectorAll = (sel) => d.body.querySelectorAll(sel);
  const notP = new E("p", d);
  const ogeler = [
    { id: 11, ad: "Logo <b>x</b>", tur: "logo", mime: "image/png", boyut: 2000, durum: "hazir" },
    { id: 12, ad: "Tanıtım", tur: "video", mime: "video/mp4", boyut: 9e6, durum: "hazir" },
    { id: 13, ad: "Kapak", tur: "gorsel", mime: "image/webp", boyut: 3000, durum: "hazir" },
    { id: 14, ad: "Klip", tur: "video", mime: "video/quicktime", boyut: 4e6, durum: "hazir" },
    { id: 15, ad: "Katalog", tur: "pdf", mime: "application/pdf", boyut: 5000, durum: "hazir" },
    { id: 16, ad: "Uzun", tur: "video", mime: "video/mp4", boyut: 3e7, durum: "hazir" },
  ];
  const win = { sessionStorage: oturum, location: { assign: (u) => gidis.push(u) } };
  const vy = Object.assign({}, VY, { kutDurum: () => (typeof kapi === "function" ? kapi() : kapi) });
  win.smcVarlikYayin = vy;
  const meşgul = new Set();
  const a = {
    istek: (yol, yontem, govde) => { istekler.push({ yol, yontem, govde }); return Promise.resolve(yanit ? yanit(yol) : { _s: 200, ok: true, url: URL_Y, type: "image/png", size: 2000 }) },
    bildir: (m, t) => { bildirim.push({ m, t }); notP.textContent = m },
    genelHata: (j) => bildirim.push({ m: "genel", t: j._s }),
    bosMu: (b) => meşgul.has(b),
    mesgul: (b) => { meşgul.add(b); b.setAttribute("aria-disabled", "true"); return () => { meşgul.delete(b); b.removeAttribute("aria-disabled") } },
  };
  const EN = lang === "en";
  const ctx = {
    /* K1: kart içi kimlik sayacı (varlik-sayfa.js kapsamındaki var gidNo) */
    gidNo: 0,
    /* ktux11 inceleme (#2): yayinKaldir Seç kipinde saklı ⋯ satırlarını da tarar (boş ızgara) */
    izgara: { firstElementChild: null },
    window: win, d, EN, DIL: EN ? "en" : "tr", KUYRUK: EN ? "/en/publish-queue" : "/yayin-kuyrugu", a, S: { ogeler },
    V: { liste: (f) => { listeCagri.push(f); return Promise.resolve(liste ? liste() : { _s: 200, ok: true, varliklar: [] }) } },
    L: (tr, en) => (EN ? en : tr), str: (x) => (x == null ? "" : String(x)), ornekMi: () => false,
    $: (s) => (s === "#not p" ? notP : null), JSON, Date, encodeURIComponent,
    el: (tag, cls, txt, ozn) => { const e = d.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (ozn) Object.keys(ozn).forEach((k) => e.setAttribute(k, ozn[k])); return e },
  };
  vm.runInNewContext([kes(SAYFA, "function yayinDugme("), kes(SAYFA, "function yayinla("), kes(SAYFA, "function bul("), kes(SAYFA, "function yayinKaldir(")].join("\n") + "\nthis.yayinDugme=yayinDugme;this.yayinla=yayinla;", ctx);
  const dugme = (id) => { const v = ogeler.find((x) => x.id === id); return ctx.yayinDugme(v, String(id), v.ad) };
  return { ctx, dugme, istekler, bildirim, gidis, oturum, notP, d, listeCagri };
}

test("b1) kapı kapalı (kutDurum false / null = 404 bayrak kapalı ya da 503 bilinmiyor): ızgarada hiçbir kartta Yayınla yok", () => {
  for (const kapi of [false, null, () => undefined, () => "1"]) {
    const g = izgaraKur({ kapi });
    for (const id of [11, 12, 13, 14, 15, 16]) assert.equal(g.dugme(id), null, "kapi=" + kapi + " id=" + id);
  }
  const g = izgaraKur({ kapi: true });
  g.ctx.window.smcVarlikYayin = undefined;
  assert.equal(g.dugme(11), null, "modül yoksa düğme yok");
  assert.match(SAYFA, /var yd=yayinDugme\(v,id,ad\);if\(yd\)/, "kart düğmeyi yalnız yayinDugme verirse ekler");
  assert.match(kes(SAYFA.replace(/\/\*[\s\S]*?\*\//g, ""), "function kart("), /if\(hazir\)\{[\s\S]*yayinDugme/, "yarım kalan kartta (hazir değil) düğme yok");
});

test("c1) kapı açık: logo png ve video mp4'te etkin Yayınla; webp/quicktime/25 MB üstü pasif + görünür neden; pdf'te düğme yok (TR+EN)", () => {
  const g = izgaraKur();
  const logo = g.dugme(11);
  assert.equal(logo.b.textContent, "Yayınla");
  assert.equal(logo.b.getAttribute("data-vk"), "yayin");
  assert.equal(logo.b.getAttribute("aria-label"), "Yayınla: Logo <b>x</b>", "ad textContent/öznitelik olarak, HTML yorumlanmaz");
  assert.equal(logo.b.getAttribute("aria-disabled"), null);
  assert.equal(logo.p, undefined);
  assert.equal(g.dugme(12).b.getAttribute("data-pasif"), null);
  for (const id of [13, 14, 16]) {
    const x = g.dugme(id);
    assert.equal(x.b.getAttribute("data-pasif"), "1", "id " + id);
    assert.equal(x.b.getAttribute("aria-disabled"), "true");
    /* K1: kimlik çizim sayacından (id'den türetilmez → "a.b"/"ab" çakışmaz); düğme ↔ neden satırı eşleşir */
    assert.match(x.p.id, /^vk-yn-\d+$/);
    assert.equal(x.b.getAttribute("aria-describedby"), x.p.id);
  }
  assert.match(g.dugme(13).p.textContent, /WebP\/MOV/);
  assert.equal(g.dugme(16).p.textContent, "Bu video yayın sınırını aşıyor (25 MB).");
  assert.equal(g.dugme(15), null, "pdf");
  assert.notEqual(g.dugme(13).p.id, g.dugme(13).p.id, "her çizimde yeni, benzersiz kimlik");
  const en = izgaraKur({ lang: "en" });
  assert.equal(en.dugme(11).b.textContent, "Publish");
  assert.equal(en.dugme(11).b.getAttribute("aria-label"), "Publish: Logo <b>x</b>");
  assert.equal(en.dugme(16).p.textContent, "This video exceeds the publishing limit (25 MB).");
});

test("c2) çift tıklamada tek istek (meşgul kilidi + tek uçuş); yayin url'si sessionStorage'a AYNEN, kuyruk ?kutuphane=<id> açılır", async () => {
  const g = izgaraKur();
  const b = g.dugme(11).b;
  g.ctx.yayinla("11", b); g.ctx.yayinla("11", b);
  await bekle(10);
  assert.deepEqual(JSON.parse(JSON.stringify(g.istekler)), [{ yol: "/app/varlik/11/yayin", yontem: "POST", govde: {} }], "tek POST, gövde {}");
  const x = JSON.parse(g.oturum.getItem("smc-kut-yayin"));
  assert.equal(x.url, URL_Y, "url değişmeden");
  assert.equal(x.id, "11"); assert.equal(x.tur, "logo"); assert.equal(x.mime, "image/png");
  assert.deepEqual(g.gidis, ["/yayin-kuyrugu?kutuphane=11"]);
  const en = izgaraKur({ lang: "en" });
  en.ctx.yayinla("12", en.dugme(12).b);
  await bekle(10);
  assert.deepEqual(en.gidis, ["/en/publish-queue?kutuphane=12"]);
});

test("c3) pasif düğme istek atmaz, nedeni bildirir; hata yanıtları TR+EN metinle (403 Pro bağlantısı, 404 sahiplik, 413 video, 415, 429)", async () => {
  const g = izgaraKur();
  g.ctx.yayinla("13", g.dugme(13).b);
  await bekle();
  assert.equal(g.istekler.length, 0);
  assert.equal(g.bildirim[0].t, "bilgi"); assert.match(g.bildirim[0].m, /WebP\/MOV/);
  const durumlar = [
    [{ _s: 403, ok: false, error: "plan_required" }, "uyari", "Kütüphaneden yayınlama Pro planda. Planını yükselttikten sonra yeniden dene.", "Publishing from the library is on the Pro plan. Upgrade your plan, then try again."],
    [{ _s: 404, ok: false, error: "not_found" }, "hata", "Bu dosya bulunamadı ya da başka bir hesaba ait. Listeyi yenileyip yeniden dene.", "This file was not found or belongs to another account. Refresh the list and try again."],
    [{ _s: 413, ok: false, error: "size", max: 25000000 }, "hata", "Bu video yayın sınırını aşıyor (25 MB).", "This video exceeds the publishing limit (25 MB)."],
    [{ _s: 415, ok: false, error: "media_type", mime: "video/quicktime" }, "hata", VY.METIN.tr.media_type, VY.METIN.en.media_type],
    [{ _s: 429, ok: false, error: "rate" }, "hata", VY.METIN.tr.rate, VY.METIN.en.rate],
  ];
  for (const [yan, tip, tr, en] of durumlar) {
    for (const [lang, beklenen] of [["tr", tr], ["en", en]]) {
      const h = izgaraKur({ lang, yanit: () => yan });
      h.ctx.yayinla("12", h.dugme(12).b);
      await bekle(10);
      assert.equal(h.bildirim[0].m, beklenen, lang + " " + yan._s);
      assert.equal(h.bildirim[0].t, tip);
      assert.equal(h.gidis.length, 0, "hata → kuyruğa gidilmez");
      assert.equal(h.oturum.getItem("smc-kut-yayin"), null);
      if (yan._s === 403) {
        const ba = h.notP.children.find((c) => c.tagName === "A");
        assert.ok(ba, "Pro yükseltme bağlantısı");
        assert.equal(ba.getAttribute("href"), lang === "en" ? "/en/pricing#pl-pro" : "/fiyatlar#pl-pro");
        assert.equal(ba.textContent, lang === "en" ? "Upgrade to Pro" : "Pro’ya geç");
      }
    }
  }
  const o = izgaraKur({ yanit: () => ({ _s: 401, ok: false, error: "auth" }) });
  o.ctx.yayinla("11", o.dugme(11).b);
  await bekle(10);
  assert.deepEqual(o.bildirim, [{ m: "genel", t: 401 }], "401 → oturum akışı (genelHata)");
});

test("c4) ızgara: /yayin 404 + liste 404 (bayrak oturumda kapandı / eski sessionStorage) → tüm Yayınla düğmeleri kalkar, nötr metin (TR+EN)", async () => {
  for (const lang of ["tr", "en"]) {
    const g = izgaraKur({ lang, yanit: () => ({ _s: 404, ok: false, error: "not_found" }), liste: () => ({ _s: 404, ok: false, error: "not_found" }) });
    const kartlar = [11, 12, 13].map((id) => { const x = g.dugme(id); const k = g.d.createElement("div"); k.appendChild(x.b); if (x.p) k.appendChild(x.p); g.d.body.appendChild(k); return x });
    g.ctx.yayinla("11", kartlar[0].b);
    await bekle(10);
    assert.equal(g.listeCagri.length, 1, "404'te liste bir kez sorulur");
    assert.equal(g.bildirim[0].m, VY.METIN[lang].kutuphane_kapali, lang);
    assert.doesNotMatch(g.bildirim[0].m, /başka bir hesaba|another account/);
    assert.equal(g.d.body.querySelectorAll('[data-vk="yayin"]').length, 0, "düğmeler kalkar");
    assert.equal(g.d.body.querySelectorAll('[id="vk-yn-13"]').length, 0, "pasif nedeni de kalkar");
    assert.equal(g.gidis.length, 0);
  }
  const s = izgaraKur({ yanit: () => ({ _s: 404, ok: false, error: "not_found" }) });
  const x = s.dugme(12); s.d.body.appendChild(x.b);
  s.ctx.yayinla("12", x.b);
  await bekle(10);
  assert.equal(s.bildirim[0].m, VY.METIN.tr.not_found, "liste 200 → sahiplik metni");
  assert.equal(s.d.body.querySelectorAll('[data-vk="yayin"]').length, 1, "düğme kalır");
});

/* ---------- d) medya seçici (studyo-medya-sec.js) ---------- */
function seciciKur(lang = "tr") {
  const d = belge(lang);
  const win = { smcVarlikYayin: VY };
  const ctx = { window: win, document: d, URL: { createObjectURL: () => "blob:x", revokeObjectURL() {} }, Blob, Image: class {}, Promise, setTimeout, console };
  vm.runInNewContext(MS_SRC, ctx);
  return { d, MS: win.Studyo.medyaSec };
}
const sekmeler = (dlg) => dlg.querySelectorAll('[role="tab"]');
const LISTE = { ok: true, varliklar: [
  { id: 21, ad: "Logo <i>", tur: "logo", mime: "image/png", boyut: 2000, durum: "hazir", kucuk: false },
  { id: 22, ad: "Kapak", tur: "gorsel", mime: "image/webp", boyut: 3000, durum: "hazir" },
  { id: 23, ad: "Katalog", tur: "pdf", mime: "application/pdf", boyut: 4000, durum: "hazir" },
  { id: 24, ad: "Tanıtım", tur: "video", mime: "video/mp4", boyut: 8e6, durum: "hazir" },
] };

test("d1) kapı kapalı (kutuphane false/yok, ya da işlevler eksik): seçici 3 sekme AYNEN — DOM eski davranışla bire bir", () => {
  const { d, MS } = seciciKur();
  const temel = MS.ac({});
  const im = imza(temel);
  assert.deepEqual(sekmeler(temel).map((t) => t.textContent), ["Stüdyoda üretilenler", "İçerik geçmişi", "Bilgisayarından yükle"]);
  assert.equal(temel.querySelectorAll('[role="tabpanel"]').length, 3);
  assert.equal(temel.querySelector('[id="ms-1-p-kutuphane"]'), null, "panel kurulmaz");
  for (const o of [{ kutuphane: false }, { kutuphane: null }, { kutuphane: "1" }, { kutuphane: true }, { kutuphane: true, varlikListe: () => LISTE }, { kutuphane: false, varlikListe: () => LISTE, yayinVarlik: () => ({}) }]) {
    const dlg = MS.ac(o);
    assert.equal(sekmeler(dlg).length, 3, JSON.stringify(Object.keys(o)));
    assert.equal(imza(dlg), im, "yapı eski üç sekmeyle aynı");
  }
  assert.equal(d.body.querySelectorAll('[role="dialog"]').length, 0);
  assert.match(KUY, /kutuphane: !ORNEK && kutDurum\(\) === true,/, "kuyruk yalnız kutDurum()===true iken açar (false/null → eski üç sekme)");
});

test("d2) kapı açık: 4. sekme Kütüphanem/My library; role=tab + aria-selected + tabindex; ok/Home/End tuşları döngüsel, panel eşlenir", async () => {
  const { d, MS } = seciciKur();
  const o = { kutuphane: true, varlikListe: () => Promise.resolve(LISTE), yayinVarlik: () => Promise.resolve({ ok: false }) };
  const dlg = MS.ac(o);
  const ts = sekmeler(dlg);
  assert.deepEqual(ts.map((t) => t.textContent), ["Stüdyoda üretilenler", "İçerik geçmişi", "Bilgisayarından yükle", "Kütüphanem"]);
  assert.equal(dlg.querySelector('[role="tablist"]').getAttribute("aria-label"), "Medya kaynağı");
  assert.deepEqual(ts.map((t) => t.getAttribute("aria-selected")), ["true", "false", "false", "false"]);
  assert.deepEqual(ts.map((t) => t.getAttribute("tabindex")), ["0", "-1", "-1", "-1"]);
  const kp = d.getElementById(ts[3].getAttribute("aria-controls"));
  assert.equal(kp.getAttribute("role"), "tabpanel"); assert.equal(kp.getAttribute("aria-labelledby"), ts[3].id); assert.equal(kp.hidden, true);
  const tus = (t, key) => { let onle = false; t.dispatchEvent({ type: "keydown", key, bubbles: true, preventDefault: () => { onle = true } }); return onle };
  assert.equal(tus(ts[0], "ArrowLeft"), true);
  assert.equal(d.activeElement, ts[3], "← ilk sekmeden sona döner");
  assert.deepEqual(ts.map((t) => t.getAttribute("aria-selected")), ["false", "false", "false", "true"]);
  assert.equal(ts[3].tabIndex, 0); assert.equal(ts[0].tabIndex, -1);
  assert.equal(kp.hidden, false);
  tus(ts[3], "ArrowRight"); assert.equal(d.activeElement, ts[0], "→ sondan başa");
  tus(ts[0], "End"); assert.equal(d.activeElement, ts[3]);
  tus(ts[3], "Home"); assert.equal(d.activeElement, ts[0]);
  assert.equal(tus(ts[0], "a"), false, "başka tuş yutulmaz");
  const en = seciciKur("en").MS.ac(o);
  assert.equal(sekmeler(en)[3].textContent, "My library");
});

test("d3) Kütüphanem: pdf listelenmez, webp pasif + neden; seçilen varlığın yayin url'si o.sec'e (→ media_url) AYNEN; çift tıklamada tek istek", async () => {
  const { MS } = seciciKur();
  const cagri = [];
  let secilen = null, coz;
  const o = {
    kutuphane: true, sekme: "kutuphane",
    varlikListe: () => Promise.resolve(LISTE),
    yayinVarlik: (id) => { cagri.push(id); return new Promise((r) => { coz = r }) },
    kutHata: (res, tur) => VY.hataMesaj(res, "tr", tur),
    sec: (s) => { secilen = s },
  };
  const dlg = MS.ac(o);
  await bekle(10);
  const og = dlg.querySelectorAll(".ms-oge");
  assert.deepEqual(og.map((b) => b.getAttribute("data-anahtar")), ["vk:21", "vk:22", "vk:24"], "pdf yok");
  assert.equal(og[0].querySelector(".ms-oge-ad").textContent, "Logo <i>", "ad textContent");
  assert.equal(og[1].getAttribute("aria-disabled"), "true");
  assert.match(og[1].querySelector(".ms-oge-neden").textContent, /WebP\/MOV/);
  og[1].click();
  assert.match(dlg.querySelector(".ms-uyari").textContent, /WebP\/MOV/, "pasif öğe seçilmez, nedeni yazılır");
  og[0].click();
  assert.equal(og[0].getAttribute("aria-pressed"), "true");
  const ekle = dlg.querySelector(".ms-ekle");
  ekle.click(); ekle.click();
  await bekle();
  assert.deepEqual(cagri, ["21"], "tek yayin isteği");
  coz({ ok: true, url: URL_Y, type: "image/png", size: 2000 });
  await bekle(10);
  assert.deepEqual(JSON.parse(JSON.stringify(secilen)), [{ url: URL_Y, type: "image", ad: "Logo <i>" }]);
  assert.match(kes(KUY, "function medyaSecildi("), /gorsel\.value = x\.url;/, "kuyruk seçilen url'yi media_url alanına aynen yazar");
});

test("d4) Kütüphanem hata: 403/404/413/415/429 → kutHata metni (TR+EN) uyarı satırında; seçici açık kalır; IG'de PNG pasif (JPEG ister)", async () => {
  for (const lang of ["tr", "en"]) {
    for (const [res, k] of [[{ status: 403, data: { error: "plan_required" } }, "plan_required"], [{ status: 404, data: { error: "not_found" } }, "not_found"], [{ status: 413, data: { error: "size" } }, "size_video"], [{ status: 415, data: { error: "media_type" } }, "media_type"], [{ status: 429, data: { error: "rate" } }, "rate"]]) {
      const { MS } = seciciKur(lang);
      let secildi = false;
      const dlg = MS.ac({ kutuphane: true, sekme: "kutuphane", varlikListe: () => Promise.resolve(LISTE), yayinVarlik: () => Promise.resolve({ ok: false, res }), kutHata: (r, tur) => VY.hataMesaj(r, lang, tur), sec: () => { secildi = true } });
      await bekle(10);
      dlg.querySelector('[data-anahtar="vk:24"]').click();
      dlg.querySelector(".ms-ekle").click();
      await bekle(10);
      assert.equal(dlg.querySelector(".ms-uyari").textContent, VY.METIN[lang][k], lang + " " + res.status);
      assert.equal(secildi, false);
      assert.equal(dlg.returnValue, undefined, "kapanmaz");
    }
  }
  const { MS } = seciciKur();
  const dlg = MS.ac({ kutuphane: true, sekme: "kutuphane", jpeg: true, varlikListe: () => Promise.resolve(LISTE), yayinVarlik: () => Promise.resolve({}) });
  await bekle(10);
  const png = dlg.querySelector('[data-anahtar="vk:21"]');
  assert.equal(png.getAttribute("aria-disabled"), "true");
  assert.match(png.querySelector(".ms-oge-neden").textContent, /Instagram JPEG ister/);
});

const kutP = (dlg) => dlg.querySelectorAll(".ms-panel").find((p) => /-p-kutuphane$/.test(p.getAttribute("id") || ""));

test("d5) Kütüphanem sayfalı: ilk sayfa + 'Daha fazla göster' sonraki sayfayı (once=sonraki) ekler; uygun öğesiz sayfa atlanır; tekrarlar elenir", async () => {
  const v = (id, tur = "gorsel", mime = "image/jpeg") => ({ id, ad: "D" + id, tur, mime, boyut: 1000, durum: "hazir" });
  const pdf = (id) => ({ id, ad: "P" + id, tur: "pdf", mime: "application/pdf", boyut: 1000, durum: "hazir" });
  const SAY = {
    "": { _s: 200, ok: true, varliklar: [v(1), v(2), pdf(3)], sonraki: "c2" },
    c2: { _s: 200, ok: true, varliklar: [pdf(4), pdf(5), { id: 6, ad: "Yarım", tur: "gorsel", mime: "image/png", durum: "bekliyor" }], sonraki: "c3" },
    c3: { _s: 200, ok: true, varliklar: [v(2), v(7, "video", "video/mp4")], sonraki: "c4" },
    c4: { _s: 200, ok: true, varliklar: [v(8)], sonraki: null },
  };
  for (const lang of ["tr", "en"]) {
    const { MS } = seciciKur(lang);
    const cagri = [];
    const dlg = MS.ac({ kutuphane: true, sekme: "kutuphane", varlikListe: (once) => { cagri.push(once == null ? "" : once); return Promise.resolve(SAY[once || ""]) }, yayinVarlik: () => Promise.resolve({}) });
    await bekle(10);
    const anahtar = () => dlg.querySelectorAll(".ms-oge").map((b) => b.getAttribute("data-anahtar"));
    assert.deepEqual(anahtar(), ["vk:1", "vk:2"]);
    const daha = dlg.querySelector(".ms-daha");
    assert.ok(daha, "Daha fazla göster düğmesi");
    assert.equal(daha.hidden, false);
    assert.equal(daha.textContent, lang === "en" ? "Show more" : "Daha fazla göster");
    assert.equal(daha.getAttribute("type"), "button");
    daha.click(); daha.click();
    await bekle(20);
    assert.deepEqual(cagri, ["", "c2", "c3"], "çift tıklama tek istek; PDF/yarım sayfası (c2) kendiliğinden atlanır");
    assert.deepEqual(anahtar(), ["vk:1", "vk:2", "vk:7"], "tekrarlanan 2 elenir, yeni öğe sona eklenir");
    assert.match(dlg.querySelector(".ms-durum").textContent, lang === "en" ? /1 more files listed/ : /1 dosya daha listelendi/);
    daha.click();
    await bekle(20);
    assert.deepEqual(anahtar(), ["vk:1", "vk:2", "vk:7", "vk:8"]);
    assert.equal(daha.hidden, true, "son sayfada gizlenir");
  }
  // İlk sayfada uygun öğe yoksa (yalnız PDF) ikinci sayfa kendiliğinden gelir; hiç yoksa boş metin
  const { MS } = seciciKur();
  const ilk = MS.ac({ kutuphane: true, sekme: "kutuphane", varlikListe: (once) => Promise.resolve(once ? { _s: 200, ok: true, varliklar: [v(9)] } : { _s: 200, ok: true, varliklar: [pdf(1)], sonraki: "x" }), yayinVarlik: () => Promise.resolve({}) });
  await bekle(20);
  assert.deepEqual(ilk.querySelectorAll(".ms-oge").map((b) => b.getAttribute("data-anahtar")), ["vk:9"]);
  const bos = MS.ac({ kutuphane: true, sekme: "kutuphane", varlikListe: () => Promise.resolve({ _s: 200, ok: true, varliklar: [pdf(1)] }), yayinVarlik: () => Promise.resolve({}) });
  await bekle(10);
  // ykux15 (m4): boş Kütüphanem kit ck-durum (başlık + cümle); metin .ms-bos'ta kalır
  assert.equal(kutP(bos).querySelector(".ck-durum__baslik").textContent, "Kütüphanende yayınlanabilir dosya yok");
  assert.match(kutP(bos).querySelector(".ms-bos").textContent, /yüklediğin görsel, logo ve videolar burada listelenir/);
  // "Daha fazla" ağ hatası: eldeki öğeler kalır, uyarı yazılır, düğme yeniden denenebilir
  let n = 0;
  const hata = MS.ac({ kutuphane: true, sekme: "kutuphane", varlikListe: () => (n++ ? Promise.reject(new Error("ag")) : Promise.resolve({ _s: 200, ok: true, varliklar: [v(1)], sonraki: "s" })), yayinVarlik: () => Promise.resolve({}) });
  await bekle(10);
  hata.querySelector(".ms-daha").click();
  await bekle(10);
  assert.equal(hata.querySelectorAll(".ms-oge").length, 1);
  assert.match(hata.querySelector(".ms-uyari").textContent, /Daha fazla dosya yüklenemedi/);
  assert.equal(hata.querySelector(".ms-daha").hidden, false);
  assert.match(KUY, /function kutListe\(once\) \{ return kutModul\(\)\.then\(function \(\) \{ return window\.smcVarlik\.liste\(once \? \{ once: once \} : \{\}\); \}\); \}/, "kuyruk once'ı varlik.js liste'ye geçirir (kutuphane-secici ile aynı)");
});

test("d6) Kütüphanem bayrak kapalı: liste 404 → nötr metin + kapı kapanır; /yayin 'kutuphane_kapali' → kütüphane seçimi düşer, nötr metin", async () => {
  for (const lang of ["tr", "en"]) {
    const { MS } = seciciKur(lang);
    const dlg0 = MS.ac({ kutuphane: true, sekme: "kutuphane", varlikListe: () => Promise.resolve({ _s: 404, ok: false, error: "not_found" }), yayinVarlik: () => Promise.resolve({}) });
    await bekle(10);
    assert.equal(kutP(dlg0).querySelector(".ms-bos").textContent, VY.METIN[lang].kutuphane_kapali, lang);
    assert.equal(dlg0.querySelectorAll(".ms-oge").length, 0);
    const dh = dlg0.querySelector(".ms-daha");
    assert.ok(!dh || dh.hidden, "Daha fazla göster görünmez");
  }
  // /yayin yanıtı bayrak kapalı derse: uyarı nötr, seçim düşer, panel nötr metne döner
  const d = belge("tr");
  let kapali = 0;
  const win = { smcVarlikYayin: Object.assign({}, VY, { kapali: () => { kapali++ } }) };
  const ctx = { window: win, document: d, URL: { createObjectURL: () => "blob:x", revokeObjectURL() {} }, Blob, Image: class {}, Promise, setTimeout, console };
  vm.runInNewContext(MS_SRC, ctx);
  let secildi = false;
  const res = { status: 404, data: { ok: false, error: "kutuphane_kapali" } };
  const dlg = win.Studyo.medyaSec.ac({ kutuphane: true, sekme: "kutuphane", varlikListe: () => Promise.resolve(LISTE), yayinVarlik: () => Promise.resolve({ ok: false, res }), kutHata: (r, tur) => VY.hataMesaj(r, "tr", tur), sec: () => { secildi = true } });
  await bekle(10);
  dlg.querySelector('[data-anahtar="vk:24"]').click();
  dlg.querySelector(".ms-ekle").click();
  await bekle(10);
  assert.equal(dlg.querySelector(".ms-uyari").textContent, VY.METIN.tr.kutuphane_kapali);
  assert.equal(kapali, 1, "kapı kapanır (VY.kapali)");
  assert.equal(dlg.querySelectorAll(".ms-oge").length, 0, "kütüphane öğeleri kalkar");
  assert.equal(kutP(dlg).querySelector(".ms-bos").textContent, VY.METIN.tr.kutuphane_kapali);
  dlg.querySelector(".ms-ekle").click();
  await bekle(10);
  assert.equal(dlg.querySelector(".ms-uyari").textContent, "Önce bir öğe seç.", "seçim düştü");
  assert.equal(secildi, false);
  // liste 404'te de VY.kapali çağrılır
  const dlg2 = win.Studyo.medyaSec.ac({ kutuphane: true, sekme: "kutuphane", varlikListe: () => Promise.resolve({ _s: 404, ok: false }), yayinVarlik: () => Promise.resolve({}) });
  await bekle(10);
  assert.equal(kapali, 2, "liste 404 → VY.kapali");
  assert.equal(kutP(dlg2).querySelector(".ms-bos").textContent, VY.METIN.tr.kutuphane_kapali);
});

/* ---------- e) kuyruk + yayın kartı + ?v ---------- */
test("e1) kuyruk ?kutuphane=<id>: kutOku aynı id/https/10 dk; kutOn media_url = yayin url'si AYNEN; WebM TikTok/YouTube'a geçer", () => {
  const oturum = new Depo();
  const ctx = { window: { sessionStorage: oturum }, JSON, Date, String, Number, MAX_MEDIA: 1000,
    urlYol: (u) => { try { return new URL(u).pathname } catch (e) { return "" } }, URL, ttAcik: () => true, ytAcik: () => false };
  vm.runInNewContext(KUY.slice(KUY.indexOf("function kutOku("), KUY.indexOf("function kutNot(")) + "\nthis.kutOku=kutOku;this.kutOn=kutOn;", ctx);
  oturum.setItem("smc-kut-yayin", JSON.stringify({ id: "11", url: URL_Y, type: "image/png", ad: "Logo", tur: "logo", mime: "image/png", t: Date.now() }));
  const on = ctx.kutOn(ctx.kutOku("11"));
  assert.equal(on.media_url, URL_Y);
  assert.equal(on.media_type, "image"); assert.equal(on.platform, "linkedin");
  assert.equal(oturum.getItem("smc-kut-yayin"), null, "okununca silinir");
  oturum.setItem("smc-kut-yayin", JSON.stringify({ id: "12", url: URL_Y, t: Date.now() }));
  assert.equal(ctx.kutOku("11"), null, "başka id");
  oturum.setItem("smc-kut-yayin", JSON.stringify({ id: "11", url: URL_Y, t: Date.now() - 700000 }));
  assert.equal(ctx.kutOku("11"), null, "10 dakikadan eski");
  assert.equal(ctx.kutOn(null).kutHata, true);
  const webm = ctx.kutOn({ id: "9", url: "https://medya.ornek.test/m/v.webm", tur: "video", mime: "video/webm" });
  assert.equal(webm.media_url, "https://medya.ornek.test/m/v.webm"); assert.equal(webm.platform, "tiktok"); assert.equal(webm.kutWebm, true);
  assert.ok(KUY.includes("return window.smcVarlikYayin.yayinla(id, function (yol) { return api('POST', yol, {}); }, function () { return window.smcVarlik.liste({}); });"), "seçici yolu da tek uçuşlu yayinla + gövde {} + 404 doğrulaması (liste)");
});

test("e2) yayın kartı (studyo-kurgu-yayin.js): kütüphane yolu YOK (ölü kod kaldırıldı, K4 tabanıyla aynı); yükleme yalnız /publish/media", () => {
  assert.doesNotMatch(KY, /\/app\/varlik|VARLIK|medyaKaynak|varlik_yok|varlik_size/, "kartta kütüphane dalı yok (karuselde N kez /yayin riski)");
  assert.equal((KY.match(/medyaYukle\(/g) || []).length, 3, "tanım + video + görsel/karusel çağrısı");
});

test("e3) ?v sabitleri: değişen dosyalar onları yükleyen TÜM sayfalarda; varlik-yayin.js kütüphane sayfasında varlik-sayfa'dan önce; innerHTML yok", () => {
  const bekl = [
    ["kutuphane.html", "varlik-yayin.js", "f2"], ["en/library.html", "varlik-yayin.js", "f2"],
    ["kutuphane.html", "varlik-sayfa.js", "f58"], ["en/library.html", "varlik-sayfa.js", "f58"],
    ["yayin-kuyrugu.html", "studyo-medya-sec.js", "m5"], ["en/publish-queue.html", "studyo-medya-sec.js", "m5"],
    ["yayin-kuyrugu.html", "studyo-kuyruk.js", "f54"], ["en/publish-queue.html", "studyo-kuyruk.js", "f54"],
    ...["ai-video.html", "en/ai-video.html", "video.html", "en/video.html", "gorsel.html", "en/visual.html", "editor.html", "en/editor.html"].map((s) => [s, "studyo-kurgu-yayin.js", "f54"]),
  ];
  for (const [s, dosya, v] of bekl) {
    const h = oku(s);
    const m = h.match(new RegExp("/assets/" + dosya.replace(".", "\\.") + "\\?v=([\\w]+)", "g")) || [];
    assert.ok(m.length >= 1, s + " " + dosya + " yüklenmiyor");
    for (const x of m) assert.equal(x.split("?v=")[1], v, s + " " + dosya);
  }
  for (const s of ["kutuphane.html", "en/library.html"]) {
    const h = oku(s);
    assert.ok(h.indexOf("/assets/varlik-yayin.js?v=f2") < h.indexOf("/assets/varlik-sayfa.js?v=f58"), s);
    assert.match(h, /<script src="\/assets\/varlik-yayin\.js\?v=f2" defer><\/script>/);
  }
  assert.match(KUY, /KUT_MV = \{ 'varlik\.js': 'f3', 'varlik-yayin\.js': 'f2' \}/);
  for (const [ad, src] of [["varlik-yayin.js", VY_SRC], ["medya-sec", MS_SRC], ["varlik-sayfa", SAYFA]]) assert.doesNotMatch(src, /innerHTML|insertAdjacentHTML|outerHTML/, ad);
});
