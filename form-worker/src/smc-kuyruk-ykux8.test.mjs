// node --test src/smc-kuyruk-ykux8.test.mjs — Yayın kuyruğu ykux8: durum dili ve tek vurgu (YOL ykux8, §2-O1/O3/O5; A-1.3, A-3.2, A-4.3, A-5.2,
// A-5.3, A-6.2, A-8.4, D-4.5) + ykux4 inceleme 8 (iki grup kartında sütun hizası).
// Gerçek studyo-kuyruk.js küçük bir DOM saplamasıyla vm'de; /publish/* sahte (worker kuralları: PUT planlandi → onay_bekliyor, approve → planlandi).
// 1) Eylem kartı: başlık eylem isteyen durumda "Sıradaki adım", bekleyen / biten durumda "Durum"; biten işte kart vurgusuz (kq-eylem-sakin).
//    Kutular kit ck-uyari tonlarında (§2-O1): planlandi nötr satır, Yayınlanıyor bilgi, yayınlandı ok, başarısız hata (+ başlık), kontrol
//    uyarı (+ başlık), iptal sessiz satır, hesap değişti uyarı. Kuyrukta dolgulu .bildirim yok (yalnız hata kutuları ve yükleniyor kalır).
// 2) Onay: kutu işaretlenmeden düğme aria-disabled + aria-describedby kutu cümlesine; satır kit ck-onay (label, tam satır). Zaman seçimi
//    değişince kutu düşer, düğme yine pasif. Pasifken nedeni düğmenin altında ipucu (aria-describedby); kit pasif tıklamayı durdurur
//    (sahte DOM click() bunu taklit eder), istek yok. TikTok hesabı okunamazsa kutu işaretli olsa da pasif; neden TikTok bilgi alanında.
// 3) Düzenleme: "Düzenle (onay düşer)" → "Düzenle"; planlı işin formunda bilgi tonunda yeni cümle + "Kaydet ve onaya gönder"; onay
//    bekleyen işte "Kaydet" ve not yok; kayıt notu jargonsuz.
// 4) Liste: kaldırma notu ck-uyari--ok, "Açık gönderi yok" dolgusuz satır; iki grup kartında sütun hizası (CSS).
// 5) Kaynak: seçili çip nötr (.kq-kok kapsamı, SH:96 aynen), TikTok rıza cümleleri bayt bayt, CSS bloğu, satır içi stil / HTML dizesi yok,
//    hak / Viral dokunulmadı, ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const TK = oku("assets/tasarim-kuyruk.css"); // tas2-kuyruk: yerleşim kuralları sayfanın kendi dosyasında
const K = oku("assets/studyo-kuyruk.js"), KC = oku("assets/studyo-kuyruk.css"), SH = oku("assets/studyo-hesap.css");
const SAYFA = { tr: oku("yayin-kuyrugu.html"), en: oku("en/publish-queue.html") };
function kes(src, bas) {
  const i = src.indexOf(bas); assert.ok(i >= 0, bas);
  let d = 0, j = src.indexOf("{", i);
  for (let k = j; k < src.length; k++) { if (src[k] === "{") d++; else if (src[k] === "}" && --d === 0) return src.slice(i, k + 1); }
  return src.slice(i);
}

/* ---------- küçük DOM saplaması (yalnız bu dosyanın kullandığı seçiciler) ---------- */
function eslesBasit(el, s) {
  if (!el || !el.tagName) return false;
  const re = /([#.]?[\w-]+|\[[^\]]+\]|\*)/g; let m, any = false;
  while ((m = re.exec(s))) {
    any = true; const t = m[1];
    if (t === "*") continue;
    if (t[0] === "#") { if (el.getAttribute("id") !== t.slice(1)) return false; }
    else if (t[0] === ".") { if (!el.classList.contains(t.slice(1))) return false; }
    else if (t[0] === "[") {
      const a = /^\[([\w-]+)(?:([\^$*]?=)"?([^"\]]*)"?)?\]$/.exec(t); if (!a) return false;
      const v = a[1] === "hidden" ? (el.hidden ? "" : null) : a[1] === "inert" && el.inert ? "" : el.getAttribute(a[1]);
      if (v == null) return false;
      if (a[2] === "=" && v !== a[3]) return false;
      if (a[2] === "^=" && !v.startsWith(a[3])) return false;
      if (a[2] === "$=" && !v.endsWith(a[3])) return false;
      if (a[2] === "*=" && !v.includes(a[3])) return false;
    } else if (el.tagName !== t.toUpperCase()) return false;
  }
  return any;
}
function esles(el, sec) {
  return sec.split(",").some((tek) => {
    const p = tek.trim().split(/\s*(>)\s*|\s+/).filter(Boolean);
    let i = p.length - 1;
    if (!eslesBasit(el, p[i])) return false;
    let cur = el; i--;
    while (i >= 0) {
      if (p[i] === ">") { i--; cur = cur.parentNode; if (!eslesBasit(cur, p[i])) return false; i--; continue; }
      cur = cur.parentNode;
      while (cur && !eslesBasit(cur, p[i])) cur = cur.parentNode;
      if (!cur) return false;
      i--;
    }
    return true;
  });
}
class Dugum {
  constructor(tag, ns) { this.tagName = String(tag || "div").toUpperCase(); this.ns = ns || null; this.children = []; this.parentNode = null; this.attr = {}; this.dinle = {}; this.hidden = false; this._text = ""; this.className = ""; this.style = { setProperty() {}, removeProperty() {} }; this.value = ""; this.checked = false; this.disabled = false; }
  get childNodes() { return this.children; }
  get firstChild() { return this.children[0] || null; }
  get nextSibling() { const p = this.parentNode; return p ? p.children[p.children.indexOf(this) + 1] || null : null; }
  get isConnected() { let c = this; while (c.parentNode) c = c.parentNode; return c === BELGE.kok; }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(""); }
  set textContent(v) { this._text = String(v); this.children.forEach((c) => { c.parentNode = null; }); this.children = []; }
  get classList() {
    const o = this, l = () => o.className.split(/\s+/).filter(Boolean);
    return { add: (...k) => { o.className = [...new Set([...l(), ...k])].join(" "); }, remove: (...k) => { o.className = l().filter((x) => !k.includes(x)).join(" "); },
      toggle: (k, z) => { const v = z === undefined ? !l().includes(k) : !!z; if (v) o.classList.add(k); else o.classList.remove(k); return v; }, contains: (k) => l().includes(k) };
  }
  setAttribute(k, v) { this.attr[k] = String(v); if (k === "class") this.className = String(v); if (k === "hidden") this.hidden = true; if (k === "inert") this.inert = true; }
  getAttribute(k) { if (k === "class") return this.className || null; return Object.prototype.hasOwnProperty.call(this.attr, k) ? this.attr[k] : null; }
  hasAttribute(k) { return this.getAttribute(k) != null; }
  removeAttribute(k) { delete this.attr[k]; if (k === "hidden") this.hidden = false; }
  appendChild(c) { if (c.tagName === "#FRAG") { c.children.slice().forEach((x) => this.appendChild(x)); c.children = []; return c; } if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
  insertBefore(c, ref) { if (!ref) return this.appendChild(c); if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.splice(this.children.indexOf(ref), 0, c); return c; }
  removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; return c; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  removeEventListener(t, f) { this.dinle[t] = (this.dinle[t] || []).filter((g) => g !== f); }
  dispatchEvent(e) { (this.dinle[e.type] || []).forEach((f) => f.call(this, e)); return true; }
  // kit bilesenler.js (bilesenler.md "aria-disabled"): aria-disabled / aria-busy düğmede tıklama yakalama aşamasında durur, işleyici çalışmaz
  click() { if (this.tagName === "BUTTON" && (this.attr["aria-disabled"] === "true" || this.attr["aria-busy"] === "true")) return; this.dispatchEvent({ type: "click", target: this, preventDefault() {}, stopPropagation() {} }); }
  focus() { BELGE.aktif = this; }
  blur() {}
  closest(sec) { let c = this; while (c && c.tagName) { if (esles(c, sec)) return c; c = c.parentNode; } return null; }
  getBoundingClientRect() { return { width: 0, height: 0, top: 0, bottom: 0, left: 0, right: 0 }; }
  getClientRects() { return []; }
  get offsetHeight() { return 0; }
  hepsi() { return [this, ...this.children.flatMap((c) => (c.hepsi ? c.hepsi() : []))]; }
  querySelectorAll(sec) { return this.hepsi().slice(1).filter((x) => x.tagName && esles(x, sec)); }
  querySelector(sec) { return this.querySelectorAll(sec)[0] || null; }
  get innerText() { return this.textContent; }
  get options() { return this.querySelectorAll("option"); }
  get files() { return []; }
}
const BELGE = { kok: null, aktif: null };
const yazi = (t) => ({ tagName: null, textContent: String(t), parentNode: null, hepsi: () => [] });

/* ---------- sahte API ---------- */
const AN = Date.parse("2026-12-25T09:00:00Z"); // İstanbul 12:00
const Z = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, "Z");
const dk = (n) => AN + n * 60000;
const is = (id, state, ek = {}) => ({ id, rid: "r" + id, platform: "linkedin", state, body: "Gönderi #" + id, media_url: null, media_type: "image", run_at: Z(dk(ek.dk ?? 600)), approved_at: state === "planlandi" || state === "yayinlandi" ? Z(dk(-60)) : null, attempts: 0, next_try_at: null, last_error: null, remote_id: null, created_at: Z(dk(-3000)), updated_at: Z(dk(ek.upd ?? -30)), platform_opts: null, ...ek });
const temel = () => [
  is(40, "taslak", { dk: 1500 }), is(30, "onay_bekliyor", { upd: -20 }), is(41, "planlandi", { dk: 900 }), is(46, "yayinlaniyor", { dk: -2 }),
  is(43, "yayinlandi", { dk: -200, upd: -190 }), is(23, "basarisiz", { dk: -200, upd: -190, last_error: "li_forbidden", attempts: 1 }),
  is(25, "kontrol", { dk: -400, upd: -390, last_error: "lease_expired" }), is(42, "iptal", { dk: -3000 }),
  is(32, "onay_bekliyor", { last_error: "account_changed", dk: 1200 }), is(47, "planlandi", { dk: -30 }),
];
function kur({ hash = "#liste", isler = temel(), en = false, creator = null } = {}) {
  const kokEl = new Dugum("div"); kokEl.setAttribute("id", "kq-kok"); kokEl.className = "kq-kok";
  const belgeKok = new Dugum("html"); BELGE.kok = belgeKok; BELGE.aktif = null;
  const main = new Dugum("main"); main.setAttribute("id", "icerik"); belgeKok.appendChild(main);
  for (const id of ["kq-yakinda", "kq-acik", "kq-canli", "kq-yakinda-b"]) { const d = new Dugum(id === "kq-canli" ? "p" : "section"); d.setAttribute("id", id); main.appendChild(d); }
  main.querySelector("#kq-acik").appendChild(kokEl);
  const meta = new Dugum("meta"); meta.setAttribute("name", "api-base"); meta.setAttribute("content", "https://api.ornek.test"); belgeKok.appendChild(meta);
  const istek = [], db = isler.map((j) => ({ ...j })), zaman = [], dinle = {};
  let h = hash;
  const loc = { search: "", hostname: "app.socialmediacorner.co", pathname: en ? "/en/publish-queue" : "/yayin-kuyrugu", replace() {},
    get hash() { return h; }, set hash(v) { const y = v[0] === "#" ? v : "#" + v; if (y === h) return; h = y; zaman.push(() => (dinle.hashchange || []).forEach((f) => f())); } };
  const yanit = (yontem, yol, govde) => {
    istek.push(yontem + " " + yol);
    if (yol === "/publish/jobs" && yontem === "GET") return [200, { ok: true, jobs: db, enabled: true, media_types: ["image", "video"], li_formats: ["image", "multi_image", "video", "document"], platforms: ["linkedin", "instagram", "tiktok"], media_upload: true, plan_required: null }];
    if (yol === "/publish/tiktok/creator") return creator ? [200, creator] : [500, { ok: false, error: "server" }];
    const m = /^\/publish\/jobs\/(\d+)(?:\/(approve|retry|cancel))?$/.exec(yol);
    const j = m && db.find((x) => x.id === +m[1]);
    if (m && !j) return [404, { ok: false, error: "not_found" }];
    if (m && !m[2] && yontem === "GET") return [200, { ok: true, job: j, events: [{ at: j.created_at, from_state: null, to_state: "taslak", note: "created", by: "user" }] }];
    if (m && !m[2] && yontem === "PUT") { Object.assign(j, JSON.parse(govde || "{}")); if (j.state === "planlandi") { j.state = "onay_bekliyor"; j.approved_at = null; } return [200, { ok: true, job: j }]; }
    if (m && m[2] === "cancel" && yontem === "POST" && j.state === "basarisiz") { j.state = "iptal"; j.last_error = "dismissed:" + (j.last_error || ""); return [200, { ok: true, job: j }]; }
    if (m && (m[2] === "approve" || m[2] === "retry") && yontem === "POST") { j.state = "planlandi"; j.approved_at = Z(AN); return [200, { ok: true, job: j }]; }
    return [404, { ok: false, error: "not_found" }];
  };
  const win = {
    addEventListener: (t, f) => { (dinle[t] = dinle[t] || []).push(f); }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    localStorage: { getItem: (k) => (k === "smc-oturum" ? "a".repeat(43) : null) }, crypto: { getRandomValues: (b) => b }, Studyo: {},
  };
  const document = {
    documentElement: { getAttribute: (k) => (k === "lang" ? (en ? "en" : "tr") : null) }, body: new Dugum("body"),
    get activeElement() { return BELGE.aktif || this.body; },
    createElement: (t) => new Dugum(t), createElementNS: (ns, t) => new Dugum(t, ns), createTextNode: yazi, createDocumentFragment: () => new Dugum("#frag"),
    querySelector: (s) => belgeKok.querySelector(s), querySelectorAll: (s) => belgeKok.querySelectorAll(s), getElementById: (id) => belgeKok.querySelector("#" + id),
    addEventListener() {}, visibilityState: "visible", hidden: false,
  };
  const ctx = {
    window: win, document, location: loc, crypto: win.crypto, history: { replaceState() {} }, navigator: {},
    fetch: (u, o) => { const [st, g] = yanit(o.method, u.replace("https://api.ornek.test", ""), o.body); return Promise.resolve({ status: st, ok: st < 400, text: () => Promise.resolve(JSON.stringify(g)) }); },
    setTimeout: (f, ms) => { if (!(ms > 1000)) zaman.push(f); return zaman.length; }, clearTimeout() {}, requestAnimationFrame: (f) => { zaman.push(f); return 1; },
    getComputedStyle: () => ({ paddingLeft: "0" }), Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(AN); } static now() { return AN; } },
    Intl, Promise, Map, Set, URL, JSON, Math, Array, Object, String, Number, RegExp, Uint8Array, TextEncoder, btoa: (s) => Buffer.from(s, "binary").toString("base64"), console,
  };
  win.document = document; win.location = loc;
  vm.createContext(ctx);
  vm.runInContext(K, ctx);
  const bekle = async () => { for (let i = 0; i < 40; i++) { await new Promise((r) => setImmediate(r)); while (zaman.length) zaman.shift()(); } };
  const git = async (y) => { loc.hash = y; await bekle(); };
  return { kok: kokEl, main, istek, bekle, git, loc, db };
}
const metinler = (kap, sec) => kap.querySelectorAll(sec).map((x) => x.textContent);
const gorunur = (x) => !x.closest("[hidden]") && !x.closest("[inert]");
const dugmeler = (kap) => kap.querySelectorAll("button, a.btn").filter(gorunur).map((x) => x.textContent);
const bul = (kap, metin) => kap.querySelectorAll("button, a").find((x) => x.textContent === metin && gorunur(x));
const bilgi = (k, dt) => { const r = k.kok.querySelectorAll(".kq-bilgi .dokum > div").find((d) => d.querySelector("dt").textContent === dt); return r ? r.querySelector("dd").textContent : null; };

const eylem = (k) => k.kok.querySelector(".kq-eylem");
const ton = (el) => (/ck-uyari--(\w+)/.exec(el.className) || [null, "bilgi"])[1];
const kutular = (kap) => kap.querySelectorAll(".ck-uyari").filter(gorunur).map((x) => ton(x) + ": " + x.textContent);
const amberBildirim = (kap) => kap.querySelectorAll(".bildirim").filter((x) => !x.classList.contains("bildirim-hata"));

/* ---------- 1 · eylem kartı ---------- */
test("1a başlık: eylem isteyen durumda 'Sıradaki adım', bekleyen ve biten durumda 'Durum'; biten işte kart vurgusuz (TR + EN)", async () => {
  // ykux9 (ykux8 inceleme 6): saati geçmiş planlı iş (#47) bağlantı kontrolü istediği için "Sıradaki adım"
  const bek = { 40: "adim", 30: "adim", 23: "adim", 25: "adim", 41: "durum", 46: "durum", 47: "adim", 43: "sakin", 42: "sakin" };
  for (const en of [false, true]) for (const [id, tur] of Object.entries(bek)) {
    const k = kur({ hash: "#is=" + id, en }); await k.bekle();
    const e = eylem(k);
    assert.equal(e.querySelector("#kq-eylem-b").textContent, tur === "adim" ? (en ? "Next step" : "Sıradaki adım") : (en ? "Status" : "Durum"), "#" + id);
    assert.equal(e.classList.contains("kq-eylem-sakin"), tur === "sakin", "#" + id + " vurgu");
    assert.equal(e.getAttribute("aria-labelledby"), "kq-eylem-b");
    assert.doesNotMatch(k.kok.textContent, /Ne yapmalı\?|What next\?/);
  }
});

test("1b kutu tonları §2-O1: planlandi nötr satır, Yayınlanıyor bilgi, yayınlandı ok, başarısız hata, kontrol uyarı, iptal sessiz; kuyrukta dolgulu .bildirim yok", async () => {
  // ykux9 (A-4.2): durum adı ve cümlesi eylem kartının başındaki durum başlığında (ton ikonda); kutular yalnız neden / uyarı için
  const bas = (k) => { const d = eylem(k).querySelector(".kq-durum-bas"); return [/kq-durum-bas--(\w+)/.exec(d.className)[1], d.querySelector(".kq-durum-ad").textContent, (d.querySelector(".kq-durum-metin") || {}).textContent]; };
  const k41 = kur({ hash: "#is=41" }); await k41.bekle();
  assert.deepEqual(kutular(eylem(k41)), [], "planlandi: kutu yok");
  assert.deepEqual(bas(k41), ["notr", "Planlandı", "Saati gelince kendiliğinden yayınlanır."]);
  assert.equal(eylem(k41).querySelector("p.kq-durum-metin").classList.contains("kq-durum-sessiz"), false);
  const k46 = kur({ hash: "#is=46" }); await k46.bekle();
  assert.deepEqual(kutular(eylem(k46)), []);
  assert.deepEqual(bas(k46), ["bilgi", "Yayınlanıyor", "Sonuç birkaç dakika içinde burada görünür."]);
  const k43 = kur({ hash: "#is=43", en: true }); await k43.bekle();
  assert.deepEqual(kutular(eylem(k43)), []);
  assert.equal(bas(k43)[0] + " " + bas(k43)[1], "ok Published");
  assert.match(bas(k43)[2], /^Went live on LinkedIn: .+\.$/);
  const k23 = kur({ hash: "#is=23" }); await k23.bekle();
  assert.deepEqual(bas(k23), ["hata", "Başarısız", undefined], "cümle yok: neden hemen altındaki kutuda");
  const hk = eylem(k23).querySelector(".ck-uyari--hata");
  assert.equal(hk.querySelector(".ck-uyari__baslik"), null, "başlık durum başlığında");
  assert.equal(hk.querySelector(".ck-uyari__metin").textContent, "LinkedIn bu gönderi için izin vermedi; hesap izinlerini kontrol et.");
  assert.equal(hk.querySelector(".ck-durum__kod").textContent, "Kod: li_forbidden");
  const k25 = kur({ hash: "#is=25", en: true }); await k25.bekle();
  assert.deepEqual(bas(k25), ["uyari", "Needs check", "Result unclear: the post may have been published."]);
  const uk = eylem(k25).querySelector(".ck-uyari--uyari");
  assert.equal(uk.querySelector(".ck-uyari__baslik"), null);
  assert.equal(uk.querySelectorAll(".ck-uyari__metin").length, 2, "neden + kontrol cümlesi");
  const k42 = kur({ hash: "#is=42" }); await k42.bekle();
  const s = eylem(k42).querySelector("p.kq-durum-metin.kq-durum-sessiz");
  assert.equal(s.textContent, "Bu gönderi yayınlanmayacak.");
  assert.deepEqual(bas(k42).slice(0, 2), ["sessiz", "İptal edildi"]);
  const k32 = kur({ hash: "#is=32" }); await k32.bekle();
  assert.match(kutular(eylem(k32))[0], /^uyari: .+ Yeniden onayla\.$/, "hesap değişti uyarı tonu");
  const k47 = kur({ hash: "#is=47" }); await k47.bekle();
  assert.equal(eylem(k47).querySelector(".kq-gecis").classList.contains("ck-uyari--uyari"), true, "saati geçmiş: ykux1 uyarı kutusu aynen");
  for (const k of [k41, k46, k43, k23, k25, k42, k32, k47]) assert.deepEqual(amberBildirim(k.kok), [], "dolgulu .bildirim yok");
});

test("1c satır içi iptal / kaldırma onayı kit uyarı kutusunda (O5 deseni aynı: role=group, Vazgeç odağı geri verir)", async () => {
  const k = kur({ hash: "#is=41" }); await k.bekle();
  const ac = bul(k.kok, "Planı iptal et"); ac.click();
  const g = k.kok.querySelector(".kq-iptal [role=group]");
  assert.ok(g.classList.contains("ck-uyari") && g.classList.contains("ck-uyari--uyari") && g.classList.contains("kq-iptal-onay"));
  assert.equal(g.hidden, false);
  assert.equal(g.querySelector(".ck-uyari__metin").textContent, "Bu plan iptal edilsin mi? Gönderi yayınlanmaz; yeniden planlamak için yeni gönderi eklemen gerekir.");
  assert.deepEqual(dugmeler(g), ["İptal et", "Vazgeç"]);
  bul(g, "Vazgeç").click();
  assert.equal(g.hidden, true); assert.equal(BELGE.aktif, ac);
});

/* ---------- 2 · onay kutusu ---------- */
test("2a onay: kutu işaretlenmeden düğme aria-disabled ve cümleye bağlı; satır kit ck-onay (label, tam satır); işaretleyince açılır (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ hash: "#is=30", en }); await k.bekle();
    const kap = k.kok.querySelector(".kq-onay");
    const kutu = kap.querySelector(".kq-onay-kutu"), satir = kap.querySelector(".kq-onay-sira");
    assert.equal(satir.tagName, "LABEL"); assert.ok(satir.classList.contains("ck-onay"));
    assert.equal(satir.getAttribute("for"), kutu.getAttribute("id")); assert.equal(kutu.parentNode, satir, "kutu etiketin içinde: satırın tamamı tıklanır");
    const cumle = satir.querySelector(".kq-cumle");
    assert.equal(cumle.tagName, "SPAN");
    const btn = kap.querySelectorAll("button").find((b) => b.textContent === (en ? "Approve and schedule" : "Onayla ve planla"));
    assert.equal(btn.getAttribute("aria-disabled"), "true");
    // inceleme 1: pasifliğin nedeni düğmenin altında görünür ipucu; düğmenin açıklaması cümle + neden
    const neden = kap.querySelector(".kq-onay-neden");
    assert.equal(neden.tagName, "P"); assert.ok(neden.classList.contains("ipucu")); assert.equal(neden.hidden, false);
    assert.equal(neden.textContent, en ? "Tick the box above to approve." : "Onaylamak için önce kutuyu işaretle.");
    assert.equal(neden.getAttribute("role"), null, "her işaret değişiminde duyurulmaz");
    assert.equal(kap.children.indexOf(neden), kap.children.indexOf(btn.parentNode) + 1, "düğme satırının hemen altında");
    assert.deepEqual(btn.getAttribute("aria-describedby").split(" "), [cumle.getAttribute("id"), neden.getAttribute("id")], "cümle + neden");
    assert.equal(kutu.getAttribute("aria-describedby"), null, "boş hata alanına bağ yok");
    assert.deepEqual(kap.querySelectorAll(".alan-hata").map((x) => x.getAttribute("id")), [cumle.getAttribute("id").replace(/-c$/, "-zh")], "kullanılmayan kutu hata alanı kalktı; yalnız tarih hatası (zaman bloğu)");
    assert.match(cumle.textContent, en ? /^I approve publishing this text on the LinkedIn account / : /^Bu metnin LinkedIn hesabında .+ yayınlanmasını onaylıyorum\.$/);
    kutu.checked = true; kutu.dispatchEvent({ type: "change", target: kutu });
    assert.equal(btn.getAttribute("aria-disabled"), null, "işaretli → açık");
    assert.equal(neden.hidden, true, "işaretliyken ipucu gizli");
    assert.equal(btn.getAttribute("aria-describedby"), cumle.getAttribute("id"));
    kutu.checked = false; kutu.dispatchEvent({ type: "change", target: kutu });
    assert.equal(btn.getAttribute("aria-disabled"), "true", "işaret kalkınca yine pasif");
    assert.equal(neden.hidden, false);
  }
});

test("2b pasif düğmeye basınca (kit tıklamayı durdurur) istek yok, ipucu görünür; zaman seçimi değişince kutu düşer ve düğme pasif; işaretliyken onay gider", async () => {
  const k = kur({ hash: "#is=30" }); await k.bekle();
  const kap = k.kok.querySelector(".kq-onay"), kutu = kap.querySelector(".kq-onay-kutu"), neden = kap.querySelector(".kq-onay-neden");
  const btn = kap.querySelectorAll("button").find((b) => b.textContent === "Onayla ve planla");
  btn.click(); await k.bekle();
  assert.equal(neden.hidden, false, "neden basmadan önce de görünür");
  assert.equal(k.istek.filter((x) => x.startsWith("POST")).length, 0);
  // kit yüklenmese de işleyici pasif düğmede istek göndermez
  (btn.dinle.click || []).forEach((f) => f.call(btn, { type: "click", target: btn })); await k.bekle();
  assert.equal(k.istek.filter((x) => x.startsWith("POST")).length, 0, "işleyici de kutu boşken istek göndermez");
  assert.doesNotMatch(K, /Önce kutuyu işaretleyerek onayla|ttKilitMetni/, "ölü yol (kitin durdurduğu tık) kalktı");
  kutu.checked = true; kutu.dispatchEvent({ type: "change", target: kutu });
  const sira = kap.querySelector(".secim-sira"), radyo = (v) => sira.querySelectorAll("input").find((x) => x.value === v), baska = radyo("yeni");
  baska.checked = true; sira.dispatchEvent({ type: "change", target: { type: "radio", value: "yeni" } });
  assert.equal(kutu.checked, false, "zaman değişince onay düşer"); assert.equal(btn.getAttribute("aria-disabled"), "true");
  const kayitli = radyo("kayitli"); kayitli.checked = true; baska.checked = false; sira.dispatchEvent({ type: "change", target: { type: "radio", value: "kayitli" } });
  kutu.checked = true; kutu.dispatchEvent({ type: "change", target: kutu });
  btn.click(); await k.bekle();
  assert.deepEqual(k.istek.filter((x) => x.startsWith("POST")), ["POST /publish/jobs/30/approve"]);
  assert.match(k.kok.querySelector(".ck-uyari--ok").textContent, /^Onaylandı\. Gönderi .+ \(İstanbul\) için planlandı\.$/, "not kit ok tonunda");
});

test("2c yeniden deneme (başarısız) aynı kural; TikTok hesabı okunamazsa kutu işaretli olsa da pasif, kilit notu uyarı tonunda (metin aynen)", async () => {
  const k = kur({ hash: "#is=23" }); await k.bekle();
  const btn = k.kok.querySelectorAll(".kq-onay button").find((b) => b.textContent === "Onayla ve yeniden dene");
  assert.equal(btn.getAttribute("aria-disabled"), "true");
  const tt = is(50, "onay_bekliyor", { platform: "tiktok", media_type: "video", media_url: "https://x.test/v.mp4", platform_opts: { privacy_level: "SELF_ONLY", disable_comment: true, disable_duet: true, disable_stitch: true } });
  const t = kur({ hash: "#is=50", isler: [tt] }); await t.bekle();
  const kap = t.kok.querySelector(".kq-onay"), kutu = kap.querySelector(".kq-onay-kutu");
  const tb = kap.querySelectorAll("button").find((b) => b.textContent === "Onayla ve planla");
  assert.deepEqual(kutular(kap.querySelector(".kq-tt-onay")), ["uyari: TikTok hesap bilgisi alınamadı; hesap okunmadan onaylanamaz. Yeniden dene"]);
  kutu.checked = true; kutu.dispatchEvent({ type: "change", target: kutu });
  assert.equal(tb.getAttribute("aria-disabled"), "true", "hesap okunmadan pasif");
  // neden TikTok bilgi alanında (kilit notu): ipucu gizli, düğmenin açıklaması cümle + bilgi alanı
  assert.equal(kap.querySelector(".kq-onay-neden").hidden, true, "kutu ipucu hesap okunmadan gösterilmez");
  assert.deepEqual(tb.getAttribute("aria-describedby").split(" "), [kap.querySelector(".kq-cumle").getAttribute("id"), kap.querySelector(".kq-tt-onay").getAttribute("id")]);
  kutu.checked = false; kutu.dispatchEvent({ type: "change", target: kutu });
  assert.equal(kap.querySelector(".kq-onay-neden").hidden, true);
  const ok = kur({ hash: "#is=50", isler: [tt], creator: { ok: true, creator: { username: "deniz", nickname: "Deniz" }, privacy_options: ["SELF_ONLY"], max_duration_sec: 600 } }); await ok.bekle();
  const kap2 = ok.kok.querySelector(".kq-onay"), k2 = kap2.querySelector(".kq-onay-kutu"), b2 = kap2.querySelectorAll("button").find((b) => b.textContent === "Onayla ve planla");
  assert.equal(b2.getAttribute("aria-disabled"), "true", "hesap okundu ama kutu boş");
  assert.equal(kap2.querySelector(".kq-onay-neden").hidden, false, "hesap okundu: neden kutu");
  k2.checked = true; k2.dispatchEvent({ type: "change", target: k2 });
  assert.equal(b2.getAttribute("aria-disabled"), null);
  assert.match(kap2.querySelector(".kq-tt-riza").textContent, /^Onaylayarak TikTok'un Müzik Kullanım Onayı koşullarını kabul edersin\.$/, "rıza cümlesi aynen");
});

/* ---------- 3 · düzenleme ---------- */
test("3a planlı işte 'Düzenle' (jargon yok); formda bilgi notu + 'Kaydet ve onaya gönder'; onay bekleyende 'Kaydet' ve not yok (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ hash: "#is=41", en }); await k.bekle();
    assert.ok(dugmeler(eylem(k)).includes(en ? "Edit" : "Düzenle"));
    await k.git("#duzenle=41");
    const not = k.kok.querySelector("#kq-duzenle-not");
    assert.equal(ton(not), "bilgi"); assert.ok(not.classList.contains("ck-uyari"));
    assert.equal(not.textContent, en ? "You're editing a scheduled post. Once you save, you need to approve it again; it won't be published until then."
      : "Planlı bir gönderiyi düzenliyorsun. Kaydedince yeniden onaylaman gerekir; o zamana kadar yayınlanmaz.");
    const ana = k.kok.querySelector('button[data-eylem="kaydet"]');
    assert.equal(ana.textContent, en ? "Save and send for approval" : "Kaydet ve onaya gönder");
    assert.equal(ana.getAttribute("aria-describedby"), "kq-duzenle-not");
    assert.deepEqual(amberBildirim(k.kok), []);
    const o = kur({ hash: "#duzenle=30", en }); await o.bekle();
    assert.equal(o.kok.querySelector('button[data-eylem="kaydet"]').textContent, en ? "Save" : "Kaydet");
    assert.equal(o.kok.querySelector("#kq-duzenle-not"), null);
  }
  // A-3.2: düğme ve düzenleme / kayıt dizelerinde jargon yok (sonHata'daki hesap değişti ve plan_required metinleri bu fazın dışında, aynen)
  for (const d of ["Düzenle (onay düşer)", "Edit (removes approval)", "Kaydedersen onay düşer", "Onay düştü; yayınlanması", "The approval was removed; approve again"]) assert.ok(!K.includes(d), d);
  assert.ok(K.includes("plan_required: L('Planın Pro olmadığı için onay düştü ve gönderi yayınlanmadı; otomatik paylaşım Pro planda.'"), "plan metni aynen");
});

test("3b planlı işi kaydedince PUT → onay bekliyor; ayrıntıdaki not ok tonunda ve jargonsuz", async () => {
  const k = kur({ hash: "#duzenle=41" }); await k.bekle();
  const form = k.kok.querySelector("form");
  form.querySelector('button[data-eylem="kaydet"]').click();
  form.dispatchEvent({ type: "submit", preventDefault() {}, target: form });
  await k.bekle();
  assert.deepEqual(k.istek.filter((x) => x.startsWith("PUT")), ["PUT /publish/jobs/41"]);
  assert.equal(k.loc.hash, "#is=41");
  assert.equal(k.kok.querySelector(".ck-uyari--ok").textContent, "Kaydedildi ve onaya gönderildi. Yayınlanması için aşağıdan yeniden onayla.");
  assert.equal(eylem(k).querySelector("#kq-eylem-b").textContent, "Sıradaki adım", "onay bekliyor: adım");
});

/* ---------- 4 · liste ---------- */
test("4a liste: kaldırma notu ck-uyari--ok (odakta); 'Açık gönderi yok' dolgusuz satır; dolgulu .bildirim yok", async () => {
  const k = kur({ hash: "#is=23", isler: [is(23, "basarisiz", { last_error: "li_forbidden" })] }); await k.bekle();
  bul(k.kok, "Kuyruktan kaldır").click(); bul(k.kok, "Kaldır").click(); await k.bekle();
  assert.equal(k.loc.hash, "#liste");
  const not = k.kok.querySelector(".kq-liste-not");
  assert.ok(not.classList.contains("ck-uyari") && not.classList.contains("ck-uyari--ok"));
  assert.equal(not.textContent, "Kuyruktan kaldırıldı. Metnine “Yayınlanan ve iptal edilenler” bölümünden ulaşabilirsin.");
  assert.equal(BELGE.aktif, not, "odak nota"); assert.equal(not.getAttribute("data-odak-anahtar"), "liste-not");
  assert.deepEqual(amberBildirim(k.kok), []);
  const l = kur({ isler: [is(43, "yayinlandi", { dk: -4000, upd: -3990 })] }); await l.bekle();
  const bos = l.kok.querySelector("section.tq-sira-yok p.kq-acik-yok");
  assert.equal(bos.textContent, "Açık gönderi yok. Yeni bir gönderi ekleyebilirsin.");
  assert.deepEqual(amberBildirim(l.kok), []);
});

test("4b sütun hizası: sahnedeki satırlar tek ızgarada, paneldeki satırlar (tarihli dahil) ikinci tek ızgarada", () => {
  // ykux11 (G-1.4): kanal sütunu 20 px ikon (--ikon-m)
  // tas2-kuyruk: tarihli grup ile saatli günler artık yan yana iki sütunda; :has() ile eşleme gereksiz, her kabın kendi tek ızgarası var
  assert.doesNotMatch(KC, /\.kq-kok:has\(\.kq-liste-tarihli\)/);
  assert.match(TK, /\.tq-sahne \.kq-satir,\.tq-sahne \.kq-isk-satir\{grid-template-columns:48px var\(--ikon-m\) minmax\(0,1fr\) auto;/, "sahne: saat, kanal, metin, rozet");
  assert.match(TK, /\.tq-panel \.kq-satir,\.tq-panel \.kq-isk-satir\{grid-template-columns:var\(--ikon-m\) minmax\(0,1fr\) auto;/, "panel: kanal, tarih, rozet; metin altta");
  assert.match(TK, /\.tq-panel :is\(\.kq-satir>\.rw-b,[^)]*\)\{grid-area:2 \/ 1 \/ auto \/ -1\}/);
  assert.match(KC, /\.kq-liste-tarihli \.kq-satir\{grid-template-columns:7\.25rem var\(--ikon-m\) minmax\(0,1fr\) auto\}/, "tarihli grubun ilk sütunu aynı genişlik");
  assert.match(kes(K, "function tarihliListe("), /kq-liste kq-liste-tarihli rows/);
});

/* ---------- 5 · kaynak ---------- */
test("5 kaynak: seçili çip nötr (.kq-kok), SH aynen, kalan .bildirim yalnız hata + yükleniyor, rıza cümleleri, CSS bloğu, ?v", () => {
  assert.match(KC, /\.kq-kok \.secim-sira:not\(\.segment\) \.secim input:checked\+label\{border-color:var\(--ink\);background:var\(--ck-surface-3\);color:var\(--ink\);box-shadow:inset 0 0 0 1px var\(--ink\)\}/);
  assert.doesNotMatch(KC, /input:checked\+label\{[^}]*--accent/, "seçili çipte vurgu rengi yok");
  assert.match(SH, /\.secim input:checked\+label\{background:var\(--accent-soft\);border-color:var\(--accent-isaret\);color:var\(--accent-strong\)\}/, "SH:96 genel kural değişmedi");
  const kalan = [...K.matchAll(/class: 'bildirim[^']*'/g)].map((m) => m[0]);
  // ykux10: yükleniyor kit ck-iskelet, sayfa hatası kit ck-durum--hata oldu; kalan .bildirim yalnız form hata kutuları
  assert.deepEqual(kalan, ["class: 'bildirim bildirim-hata'", "class: 'bildirim bildirim-hata'", "class: 'bildirim bildirim-hata'"], "hata kutuları");
  assert.doesNotMatch(kes(K, "function yukleniyor("), /bildirim/);
  for (const c of ["'Onaylayarak TikTok\\'un ', bc, bc ? ' ve ' : null, muzik, ' koşullarını kabul edersin.'", "'By approving, you agree to TikTok\\'s ', bc, bc ? ' and ' : null, muzik, '.'",
    "'Gönderiyi onaylayarak TikTok\\'un ', bc, bc ? ' ve ' : null, muzik, ' koşullarını kabul edersin.'", "'Bu videonun TikTok hesabında' + hs + ' ' + zm + ' paylaşılmasını onaylıyorum.'",
    "TikTok onayı bekleniyor: şimdilik yalnız \"Sadece ben\" paylaşılabilir; TikTok hesabı gizli olmalı."]) assert.ok(K.includes(c), c);
  assert.match(kes(K, "function ttKutu("), /h\('label', \{ class: 'ck-onay kq-onay-sira', for: id \}, \[k, h\('span', \{ class: 'kq-cumle', text: etiket \}\)\]\)/, "form TikTok satırları da ck-onay");
  for (const f of ["function uyariKutu(", "function durumMetni(", "function onayBlok(", "function iptalAkis("]) assert.doesNotMatch(kes(K, f), /innerHTML|insertAdjacentHTML|\.style\.|style:/, f);
  assert.doesNotMatch(K, /kilitliMi|Viral/);
  const i = KC.indexOf("20 · ykux8"), blok = KC.slice(i, KC.indexOf("E5 · boş kuyruk"));
  assert.ok(i > KC.indexOf("19 · ykux5") && i < KC.indexOf("E5 · boş kuyruk"), "E5 sonda kalır");
  assert.match(blok, /\.kq-eylem\.kq-eylem-sakin\{border-color:var\(--line\);box-shadow:none\}/);
  assert.match(blok, /\.kq-kok \.ck-onay\.kq-onay-sira\{width:100%;cursor:pointer\}/);
  assert.match(blok, /\.kq-kok \.ck-onay \.kq-onay-kutu\{accent-color:var\(--ck-onay-renk\)\}/);
  // inceleme 2–5: fc'de odaklı seçili çip SH odak çizgisini korur; kutu içi paragraf aralığı; pasif izin satırı imleci; satır içi düğmede tek boşluk
  assert.match(blok, /@media \(forced-colors:active\)\{\.kq-kok \.secim-sira:not\(\.segment\) \.secim input:checked:not\(:focus-visible\)\+label\{outline:2px solid Highlight;outline-offset:-2px\}\}/);
  assert.doesNotMatch(KC, /input:checked\+label\{outline/, "fc kuralı odak çizgisini ezmez");
  assert.match(blok, /\.kq-kok \.ck-uyari__metin\+\.ck-uyari__metin\{margin-top:var\(--s1\)\}/);
  assert.match(blok, /\.kq-kok \.ck-onay\.kq-onay-sira:has\(\.kq-onay-kutu:disabled\)\{cursor:not-allowed\}/);
  assert.doesNotMatch(KC, /ck-uyari__metin \.btn\{margin/, "metindeki ' ' ile çift boşluk yok");
  assert.match(blok, /\.kq-onay-neden\[hidden\]\{display:none\}/);
  assert.doesNotMatch(blok, /#[0-9a-f]{3,6}\b|!important|z-index|--accent|amber/i);
  assert.doesNotMatch(KC, /\.kq-iptal>\.bildirim|\.kq-tt-panel \.bildirim|\.kq-kok \.kq-blok/, "ölü kural yok (kabuk ve ykux10 kuralları dışında)");
  for (const [d, h] of Object.entries(SAYFA)) {
    assert.equal(h.split('/assets/studyo-kuyruk.js?v=f55"').length - 1, 1, d);
    assert.equal(h.split('/assets/studyo-kuyruk.css?v=f46"').length - 1, 1, d);
    assert.equal(h.split('/assets/studyo-kuyruk-ornek.js?v=f7"').length - 1, 1, d + " örnek dosyası değişmedi");
    assert.doesNotMatch(h, /studyo-kuyruk\.js\?v=f3[0-5]"|studyo-kuyruk\.css\?v=f(2\d|3[0-2])"/, d);
  }
});
