// node --test src/smc-kuyruk-ykux14.test.mjs — Yayın kuyruğu ykux14: form koruması, hızlı saat, medya alanı (YOL ykux14; A-1.7, A-9.3,
// A-5.4, A-5.1 geçici adım, A-2.1 kısıtlı). Gerçek studyo-kuyruk.js ykux13'teki DOM saplamasıyla vm'de; /publish/* sahte, gövdeler kayıtlı.
// 1) Hızlı çipler (nötr): "Bugün 18:00" (geçtiyse gizli), "Yarın 10:00", "Başka zaman"; alanları doldurur, basılı durum alanı izler.
// 2) Onay bloğunda çip cümleyi kesin zamanla yeniden yazar, kutu boşalır. 3) ykux13 Sonraki iş: gün+saat düzelince hata metni silinir.
// 4) Kirli form: Vazgeç / "←" bağlantısı onay penceresi açar (temiz formda açmaz); "Düzenlemeye dön" kalır, "Çık" gider; beforeunload.
// 5) Tarihsiz taslak: başlık "Taslak · tarih seçilmedi", eylem kartında gün/saat; Onaya gönder = PUT run_at + submit.
// 6) Onaya gönderince not eylem kartında onay bloğunun üstünde, odak notta. 7) Medya satırı Değiştir / Kaldır; "Bağlantı yapıştır"
//    yalnız yükleme açık ve kanal Instagram değilken kapalı; IG'de ve yükleme kapalıyken bağlantı alanı açık. 8) Kaynak, CSS, ?v.
// 9) İnceleme: biçim kuralları kutunun dışında, boş medya hatası seçme düğmesinde, Kaldır süre hatasını siler, kalan alanın metni,
//    süresi geçen çip duyurusu, grup adı etiketten, beforeunload ilk formda, yarım kayıtta başlık.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const K = oku("assets/studyo-kuyruk.js"), KC = oku("assets/studyo-kuyruk.css");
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
const is = (id, state, ek = {}) => ({ id, rid: "r" + id, platform: "linkedin", state, body: "Gönderi #" + id, media_url: null, media_type: "image", run_at: Z(dk(ek.dk ?? 600)), approved_at: state === "planlandi" ? Z(dk(-60)) : null, attempts: 0, next_try_at: null, last_error: null, remote_id: null, created_at: Z(dk(-3000)), updated_at: Z(dk(-30)), platform_opts: null, ...ek });
const temel = () => [
  is(30, "onay_bekliyor", { platform: "instagram", media_url: "https://x.test/a.jpg" }), is(41, "planlandi", { dk: 900 }), is(40, "taslak", { dk: 1500 }),
];
const CREATOR = { ok: true, creator: { username: "deniz", nickname: "Deniz" }, privacy_options: ["PUBLIC_TO_EVERYONE", "SELF_ONLY"], max_duration_sec: 600 };
let SIMDI = AN;
function kur({ hash = "#yeni", isler = temel(), en = false, creator = CREATOR, cihaz = { bolge: "Europe/Istanbul", ofset: 180 }, mq = null, simdi = AN, yukleme = true, studyo = false, ck = false, submitHata = null } = {}) {
  SIMDI = simdi;
  const kokEl = new Dugum("div"); kokEl.setAttribute("id", "kq-kok"); kokEl.className = "kq-kok";
  const belgeKok = new Dugum("html"); BELGE.kok = belgeKok; BELGE.aktif = null;
  const main = new Dugum("main"); main.setAttribute("id", "icerik"); belgeKok.appendChild(main);
  for (const id of ["kq-yakinda", "kq-acik", "kq-canli", "kq-yakinda-b"]) { const d = new Dugum(id === "kq-canli" ? "p" : "section"); d.setAttribute("id", id); main.appendChild(d); }
  main.querySelector("#kq-acik").appendChild(kokEl);
  const meta = new Dugum("meta"); meta.setAttribute("name", "api-base"); meta.setAttribute("content", "https://api.ornek.test"); belgeKok.appendChild(meta);
  const istek = [], govde = [], db = isler.map((j) => ({ ...j })), zaman = [], dinle = {}, acilan = [], onaylar = [], gidilen = [];
  let h = hash;
  const loc = { search: "", hostname: "app.socialmediacorner.co", pathname: en ? "/en/publish-queue" : "/yayin-kuyrugu", replace() {}, set href(v) { gidilen.push(v); },
    get hash() { return h; }, set hash(v) { const y = v[0] === "#" ? v : "#" + v; if (y === h) return; h = y; zaman.push(() => (dinle.hashchange || []).forEach((f) => f())); } };
  const yanit = (yontem, yol, g) => {
    istek.push(yontem + " " + yol);
    if (g) govde.push([yontem + " " + yol, JSON.parse(g)]);
    if (yol === "/publish/jobs" && yontem === "GET") return [200, { ok: true, jobs: db, enabled: true, media_types: ["image", "video"], li_formats: ["image", "multi_image", "video", "document"], platforms: ["linkedin", "instagram", "tiktok", "youtube"], media_upload: yukleme, plan_required: null }];
    if (yol === "/publish/jobs" && yontem === "POST") { const j = { ...is(99, "taslak"), ...JSON.parse(g) }; db.push(j); return [200, { ok: true, job: j }]; }
    if (yol === "/publish/tiktok/creator") return creator ? [200, creator] : [500, { ok: false, error: "server" }];
    const m = /^\/publish\/jobs\/(\d+)(?:\/(submit|approve))?$/.exec(yol);
    const j = m && db.find((x) => x.id === +m[1]);
    if (m && !j) return [404, { ok: false, error: "not_found" }];
    if (m && !m[2] && yontem === "GET") return [200, { ok: true, job: j, events: [] }];
    if (m && m[2] === "submit" && submitHata) return [409, { ok: false, error: submitHata }];
    if (m && m[2] === "submit") { j.state = "onay_bekliyor"; return [200, { ok: true, job: j }]; }
    if (m && !m[2] && yontem === "PUT") { Object.assign(j, JSON.parse(g || "{}")); return [200, { ok: true, job: j }]; }
    return [404, { ok: false, error: "not_found" }];
  };
  const win = {
    addEventListener: (t, f) => { (dinle[t] = dinle[t] || []).push(f); }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    localStorage: { getItem: (k) => (k === "smc-oturum" ? "a".repeat(43) : null) }, crypto: { getRandomValues: (b) => b }, Studyo: studyo ? { medyaSec: { ac: (o) => { acilan.push(o); } } } : {},
    ck: ck ? { onayla: (o) => new Promise((r) => onaylar.push({ o, r })) } : undefined,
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
    getComputedStyle: () => ({ paddingLeft: "0" }),
    Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(SIMDI); } static now() { return SIMDI; } getTimezoneOffset() { return -cihaz.ofset; } },
    Intl: { ...Intl, DateTimeFormat: function () { return { resolvedOptions: () => ({ timeZone: cihaz.bolge }) }; } },
    Promise, Map, Set, URL, JSON, Math, Array, Object, String, Number, RegExp, Uint8Array, TextEncoder, btoa: (s) => Buffer.from(s, "binary").toString("base64"), console,
  };
  win.document = document; win.location = loc;
  if (mq) win.matchMedia = (q) => { mq.sorgu = q; return mq; };
  vm.createContext(ctx);
  vm.runInContext(K, ctx);
  const bekle = async () => { for (let i = 0; i < 40; i++) { await new Promise((r) => setImmediate(r)); while (zaman.length) zaman.shift()(); } };
  const git = async (y) => { loc.hash = y; await bekle(); };
  return { kok: kokEl, main, istek, govde, bekle, git, loc, db, dinle, acilan, onaylar, gidilen };
}
const gorunur = (x) => !x.closest("[hidden]") && !x.closest("[inert]");
const form = (k) => k.kok.querySelector("form");
// saplama kabarcıklanmaz ve radyo grubunu bilmez: kanal seçimi değer + işaret elle, olay kanal sırasına
const kanal = async (k, p) => {
  const hep = form(k).querySelectorAll('input[name="kanal"]'); hep.forEach((x) => { x.checked = false; });
  const r = k.kok.querySelector("#kq-kanal-" + p); r.checked = true; r.value = p; r.name = "kanal";
  r.parentNode.parentNode.dispatchEvent({ type: "change", target: r }); await k.bekle();
};
const yaz = (k, sec, v) => { const e = k.kok.querySelector(sec); e.value = v; e.dispatchEvent({ type: "input", target: e }); form(k).dispatchEvent({ type: "input", target: e }); };
const gonder = async (k, eylem = "onaya") => { const f = form(k); f.querySelector(`button[data-eylem="${eylem}"]`).click(); f.dispatchEvent({ type: "submit", preventDefault() {}, target: f }); await k.bekle(); };
const gecersiz = (k) => form(k).querySelectorAll('[aria-invalid="true"]').map((e) => e.getAttribute("id"));
const hatalar = (k) => form(k).querySelectorAll(".alan-hata").map((e) => e.textContent).filter(Boolean);

const cipler = (kap) => kap.querySelector(".kq-hizli").children;
const cip = (kap, ad) => kap.querySelector(`button[data-kq-hizli="${ad}"]`);
const tikla = (k, a) => { const e = { type: "click", target: a, button: 0, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } }; k.kok.dispatchEvent(e); return e; };
const cik = (k) => { const e = { type: "beforeunload", onlendi: false, returnValue: undefined, preventDefault() { this.onlendi = true; } }; (k.dinle.beforeunload || []).forEach((f) => f(e)); return e; };
const eylem = (k) => k.kok.querySelector(".kq-eylem");
const tarihsiz = (id, ek = {}) => is(id, "taslak", { run_at: null, ...ek });

/* ---------- 1 · hızlı saat çipleri (A-9.3) ---------- */
test("1a formda üç nötr çip alanların üstünde (TR + EN); Yarın / Bugün alanları doldurur, basılı durum alanı izler; Başka zaman gün alanına geçer", async () => {
  for (const en of [false, true]) {
    const k = kur({ en }); await k.bekle();
    const z = form(k).querySelector(".kq-zaman-grup .kq-zaman");
    const h = z.querySelector(".kq-hizli");
    assert.equal(z.children[0], h, "alanların üstünde");
    assert.equal(h.getAttribute("role"), "group"); assert.equal(h.getAttribute("aria-label"), en ? "Quick pick" : "Hızlı seçim");
    assert.deepEqual(cipler(z).map((b) => b.textContent), en ? ["Today 18:00", "Tomorrow 10:00", "Another time"] : ["Bugün 18:00", "Yarın 10:00", "Başka zaman"]);
    for (const b of cipler(z)) {
      assert.equal(b.getAttribute("type"), "button"); assert.equal(b.className, "btn btn-cizgi", "nötr, amber yok");
      assert.equal(b.getAttribute("data-ck-birincil"), null); assert.equal(b.hidden, false);
    }
    const gun = k.kok.querySelector("#kq-form-gun"), saat = k.kok.querySelector("#kq-form-saat");
    cip(z, "yarin").click(); await k.bekle();
    assert.equal(gun.value, "2026-12-26"); assert.equal(saat.value, "10:00");
    assert.equal(cip(z, "yarin").getAttribute("aria-pressed"), "true"); assert.equal(cip(z, "bugun").getAttribute("aria-pressed"), "false");
    cip(z, "bugun").click(); await k.bekle();
    assert.equal(gun.value, "2026-12-25"); assert.equal(saat.value, "18:00");
    assert.equal(cip(z, "bugun").getAttribute("aria-pressed"), "true"); assert.equal(cip(z, "yarin").getAttribute("aria-pressed"), "false");
    yaz(k, "#kq-form-saat", "18:05"); saat.dispatchEvent({ type: "change", target: saat });
    assert.equal(cip(z, "bugun").getAttribute("aria-pressed"), "false", "elle değişince basılı kalkar");
    assert.equal(cip(z, "baska").getAttribute("aria-pressed"), null, "Başka zaman basılı durum taşımaz");
    cip(z, "baska").click();
    assert.equal(BELGE.aktif, gun, "Başka zaman gün alanına geçer");
    // gönderim çipin yazdığı zamanı yollar
    cip(z, "yarin").click(); yaz(k, "#kq-metin", "Merhaba"); await gonder(k);
    assert.equal(k.govde[0][1].run_at, "2026-12-26T10:00:00+03:00");
  }
});

test("1b 'Bugün 18:00' o saate 5 dakikadan az kaldıysa gizli; sayfa açıkken saat geçerse tıklama alanları değiştirmez, çip gizlenir, odak Yarın'da", async () => {
  const k = kur({ simdi: Date.parse("2026-12-25T14:56:00Z") }); await k.bekle(); // İstanbul 17:56
  assert.equal(cip(form(k), "bugun").hidden, true);
  assert.equal(cip(form(k), "yarin").hidden, false);
  const k2 = kur({ simdi: Date.parse("2026-12-25T14:50:00Z") }); await k2.bekle(); // 17:50
  const b = cip(form(k2), "bugun"); assert.equal(b.hidden, false);
  SIMDI = Date.parse("2026-12-25T14:58:00Z");
  b.click(); await k2.bekle();
  assert.equal(b.hidden, true);
  assert.equal(k2.kok.querySelector("#kq-form-gun").value, ""); assert.equal(k2.kok.querySelector("#kq-form-saat").value, "");
  assert.equal(BELGE.aktif, cip(form(k2), "yarin"));
  assert.equal(k2.main.querySelector("#kq-canli").textContent, "Bugün 18:00 artık seçilemiyor; başka bir zaman seç.", "inceleme 6: neden duyurulur");
  // gece yarısından sonra "Yarın" İstanbul takviminin ertesi günü
  const k3 = kur({ simdi: Date.parse("2026-12-25T21:30:00Z") }); await k3.bekle(); // İstanbul 26.12 00:30
  cip(form(k3), "yarin").click();
  assert.equal(k3.kok.querySelector("#kq-form-gun").value, "2026-12-27");
  assert.equal(cip(form(k3), "bugun").hidden, false, "26.12 18:00 henüz gelmedi");
});

test("1c onay bloğu: çip alanları doldurur, onay cümlesi kesin zamanı yazar, işaretli kutu boşalır (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ hash: "#is=51", en, isler: [is(51, "onay_bekliyor", { run_at: null })] }); await k.bekle();
    const o = eylem(k).querySelector(".kq-onay"), cumle = o.querySelector(".kq-cumle"), kutu = o.querySelector(".kq-onay-kutu");
    assert.match(cumle.textContent, en ? /on the day and time I pick/ : /seçeceğim gün ve saatte/);
    kutu.checked = true;
    cip(o, "yarin").click(); await k.bekle();
    assert.equal(o.querySelector('input[type="date"]').value, "2026-12-26"); assert.equal(o.querySelector('input[type="time"]').value, "10:00");
    assert.equal(kutu.checked, false, "zaman değişince onay yeniden istenir");
    assert.doesNotMatch(cumle.textContent, /seçeceğim|I pick/);
    assert.match(cumle.textContent, /10:00/, "kesin saat");
    assert.match(cumle.textContent, en ? /26/ : /26 Aralık/, "kesin gün");
  }
});

test("1d ykux13 Sonraki iş: 'Gün ve saat seç.' iki alan da düzelince silinir (elle ve çiple); biri eksikken kalır", async () => {
  const k = kur(); await k.bekle();
  yaz(k, "#kq-metin", "Metin"); await gonder(k);
  const h = k.kok.querySelector("#kq-form-zh");
  assert.equal(h.textContent, "Gün ve saat seç.");
  yaz(k, "#kq-form-gun", "2026-12-26");
  assert.equal(h.textContent, "Bir saat seç.", "inceleme 5: gün düzeldi, metin kalan alanı söyler");
  assert.deepEqual(gecersiz(k), ["kq-form-saat"]);
  yaz(k, "#kq-form-saat", "11:00");
  assert.equal(h.textContent, "", "ikisi de düzeldi");
  const k2 = kur(); await k2.bekle();
  yaz(k2, "#kq-metin", "Metin"); await gonder(k2);
  cip(form(k2), "yarin").click();
  assert.equal(k2.kok.querySelector("#kq-form-zh").textContent, "");
  assert.deepEqual(gecersiz(k2), []);
  // önce saat düzelirse "Bir gün seç."; başka bir metin (ör. geçmiş saat) yeniden yazılmaz
  const k3 = kur({ en: true }); await k3.bekle();
  yaz(k3, "#kq-metin", "Text"); await gonder(k3);
  yaz(k3, "#kq-form-saat", "11:00");
  assert.equal(k3.kok.querySelector("#kq-form-zh").textContent, "Pick a day.");
});

/* ---------- 2 · kirli form koruması (A-1.7) ---------- */
test("2a temiz formda Vazgeç ve '←' bağlantısı doğrudan gider; kirli formda kit onay penceresi açılır, 'Düzenlemeye dön' kalır, 'Çık' gider (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ ck: true, en }); await k.bekle();
    const vazgec = () => form(k).querySelector(".kq-dugmeler > a.btn-metin"), geri = () => k.kok.querySelector(".kq-geri a");
    assert.equal(tikla(k, vazgec()).defaultPrevented, false, "temiz: pencere yok");
    assert.equal(k.onaylar.length, 0);
    yaz(k, "#kq-metin", "a"); yaz(k, "#kq-metin", "");
    assert.equal(tikla(k, geri()).defaultPrevented, false, "eski değere dönen form temiz");
    yaz(k, "#kq-metin", "Yarım kalan metin");
    const e = tikla(k, vazgec());
    assert.equal(e.defaultPrevented, true);
    assert.equal(k.onaylar.length, 1);
    assert.deepEqual(JSON.parse(JSON.stringify(k.onaylar[0].o)), en
      ? { baslik: "Unsaved changes", metin: "If you leave, the changes in this form are lost. To keep them, go back and save as a draft.", tamam: "Leave", iptal: "Keep editing", tehlike: true }
      : { baslik: "Değişiklikler kaydedilmedi", metin: "Çıkarsan bu formdaki değişiklikler kaybolur. Saklamak için düzenlemeye dön ve taslak olarak kaydet.", tamam: "Çık", iptal: "Düzenlemeye dön", tehlike: true });
    k.onaylar[0].r(false); await k.bekle();
    assert.equal(k.loc.hash, "#yeni", "Düzenlemeye dön: form yerinde");
    assert.equal(k.kok.querySelector("#kq-metin").value, "Yarım kalan metin");
    tikla(k, geri());
    k.onaylar[1].r(true); await k.bekle();
    assert.equal(k.loc.hash, "#liste", "Çık: bağlantının yerine");
    assert.equal(form(k), null);
    assert.equal(cik(k).onlendi, false, "form gitti, koruma kalktı");
  }
});

test("2b kirli işaretleri: hızlı çip, medya seçimi ve Kaldır formu kirletir; düzenlemede metin 'kaydet' der; yeni sekme bağlantısı geçer", async () => {
  const k = kur({ ck: true }); await k.bekle();
  cip(form(k), "yarin").click();
  assert.equal(tikla(k, form(k).querySelector(".kq-dugmeler > a.btn-metin")).defaultPrevented, true, "çip kirletir");
  const d = kur({ ck: true, studyo: true, hash: "#duzenle=52", isler: [is(52, "taslak", { media_url: "https://x.test/foto.jpg", platform_opts: { format: "image" } })] }); await d.bekle();
  assert.equal(tikla(d, d.kok.querySelector(".kq-geri a")).defaultPrevented, false, "açılışta temiz");
  d.kok.querySelector(".kq-medya-oge--tek .kq-medya-eylem").children[1].click(); await d.bekle();
  tikla(d, d.kok.querySelector(".kq-geri a"));
  assert.equal(d.onaylar.at(-1).o.metin, "Çıkarsan bu formdaki değişiklikler kaybolur. Saklamak için düzenlemeye dön ve kaydet.");
  const m = kur({ ck: true, studyo: true, isler: [] }); await m.bekle();
  m.kok.querySelector(".kq-medya-dugmeler").children[0].click();
  m.acilan[0].sec([{ url: "https://x.test/b.jpg", type: "image" }]); await m.bekle();
  assert.equal(tikla(m, m.kok.querySelector(".kq-geri a")).defaultPrevented, true, "medya seçimi kirletir");
  const a = m.kok.querySelector(".kq-geri a"); a.setAttribute("target", "_blank");
  const n = m.onaylar.length;
  assert.equal(tikla(m, a).defaultPrevented, false); assert.equal(m.onaylar.length, n);
});

test("2c beforeunload yalnız kirli formda; kaydedince koruma kalkar; ayrıntı sayfasında dinleyici sessiz", async () => {
  const k = kur({ ck: true }); await k.bekle();
  assert.equal(cik(k).onlendi, false, "temiz");
  yaz(k, "#kq-metin", "Taslak metni");
  const e = cik(k); assert.equal(e.onlendi, true); assert.equal(e.returnValue, "");
  await gonder(k, "taslak");
  assert.equal(k.loc.hash, "#is=99");
  assert.equal(cik(k).onlendi, false, "kaydedildi");
  assert.equal(k.onaylar.length, 0, "kayıt sonrası yönlendirme pencere açmaz");
  const d = kur({ hash: "#is=40" }); await d.bekle();
  assert.equal(cik(d).onlendi, false);
  assert.equal((d.dinle.beforeunload || []).length, 0, "inceleme 8: form açılmadan dinleyici yok");
  assert.equal(k.dinle.beforeunload.length, 1, "bir kez kurulur");
});

/* ---------- 3 · tarihsiz taslak (A-5.4) ---------- */
test("3a tarihsiz taslak: başlık 'Taslak · tarih seçilmedi', dar ekran rozeti yok; eylem kartında gün/saat + çipler (TR + EN); tarihli taslakta yok", async () => {
  for (const en of [false, true]) {
    const k = kur({ hash: "#is=50", en, isler: [tarihsiz(50)] }); await k.bekle();
    const h2 = k.kok.querySelector("h2.kq-h2");
    assert.equal(h2.textContent, en ? "LinkedIn post · Draft · no date chosen" : "LinkedIn gönderisi · Taslak · tarih seçilmedi");
    assert.equal(k.kok.querySelector(".kq-bas-rozet"), null);
    const f = eylem(k).querySelector("fieldset.kq-gonder-zaman");
    assert.ok(f, "gün/saat kartta");
    assert.equal(f.querySelector("legend").textContent, en ? "When should it be published?" : "Ne zaman yayınlansın?");
    assert.ok(f.querySelector("#kq-gonder-gun") && f.querySelector("#kq-gonder-saat") && f.querySelector(".kq-hizli"));
    const ana = eylem(k).querySelector(".kq-dugmeler");
    assert.ok(eylem(k).children.indexOf(f) < eylem(k).children.indexOf(ana), "alanlar düğmenin üstünde");
    assert.equal(eylem(k).querySelectorAll(".btn-ana").length, 1, "tek birincil");
  }
  const t = kur({ hash: "#is=40" }); await t.bekle();
  assert.equal(eylem(t).querySelector(".kq-gonder-zaman"), null);
  assert.ok(t.kok.querySelector(".kq-bas-rozet"));
  assert.doesNotMatch(t.kok.querySelector("h2.kq-h2").textContent, /tarih seçilmedi/);
  const ig = kur({ hash: "#is=53", isler: [tarihsiz(53, { platform: "instagram" })] }); await ig.bekle();
  assert.equal(eylem(ig).querySelector(".kq-gonder-zaman"), null, "medyası eksik: önce Düzenle");
});

test("3b tarihsiz taslakta Onaya gönder: zaman yoksa alan altında hata, istek yok; çiple PUT run_at + submit, not kartta onay bloğunun üstünde, odak notta", async () => {
  const k = kur({ hash: "#is=50", isler: [tarihsiz(50)] }); await k.bekle();
  const gonderBtn = () => eylem(k).querySelector(".kq-dugmeler .btn-ana");
  const once = k.istek.length;
  gonderBtn().click(); await k.bekle();
  assert.equal(k.kok.querySelector("#kq-gonder-zh").textContent, "Gün ve saat seç.");
  assert.deepEqual(k.istek.slice(once).filter((x) => !x.startsWith("GET")), []);
  cip(eylem(k), "yarin").click();
  assert.equal(k.kok.querySelector("#kq-gonder-zh").textContent, "");
  gonderBtn().click(); await k.bekle();
  assert.deepEqual(k.govde.map((x) => x[0]), ["PUT /publish/jobs/50", "POST /publish/jobs/50/submit"]);
  assert.deepEqual(k.govde[0][1], { run_at: "2026-12-26T10:00:00+03:00" });
  const e = eylem(k), not = e.querySelector(".ck-uyari");
  assert.ok(not, "not eylem kartında");
  assert.match(not.textContent, /Onaya gönderildi\. Aşağıdan onaylayabilirsin\./);
  assert.equal(not.nextSibling, e.querySelector(".kq-onay"), "onay bloğunun hemen üstünde");
  assert.equal(BELGE.aktif, not);
  assert.equal(k.kok.children.filter((c) => c.classList.contains("ck-uyari")).length, 0, "kartın dışında not yok");
});

test("3c inceleme 9: zaman kaydedilip gönderim düşerse başlık yerinde kayıtlı zamanı yazar, hata metni kalır, yeniden deneme yine PUT ile başlar", async () => {
  const k = kur({ hash: "#is=50", isler: [tarihsiz(50)], submitHata: "not_connected" }); await k.bekle();
  cip(eylem(k), "yarin").click();
  eylem(k).querySelector(".kq-dugmeler .btn-ana").click(); await k.bekle();
  assert.deepEqual(k.govde.map((x) => x[0]), ["PUT /publish/jobs/50", "POST /publish/jobs/50/submit"]);
  const h2 = k.kok.querySelector("h2.kq-h2");
  assert.doesNotMatch(h2.textContent, /tarih seçilmedi/);
  assert.ok(h2.querySelector("time"), "kayıtlı zaman başlıkta");
  assert.match(h2.querySelector("time").getAttribute("datetime"), /^2026-12-26T10:00/);
  assert.ok(k.kok.querySelector(".kq-bas-rozet"), "dar ekran rozeti döner");
  assert.ok(k.kok.querySelector("#kq-gonder-h").textContent, "hata metni yerinde");
  eylem(k).querySelector(".kq-dugmeler .btn-ana").click(); await k.bekle();
  assert.deepEqual(k.govde.map((x) => x[0]).slice(2), ["PUT /publish/jobs/50", "POST /publish/jobs/50/submit"]);
  assert.equal(k.kok.querySelectorAll(".kq-bas-rozet").length, 1, "rozet bir kez");
});

/* ---------- 4 · onaya gönderince not kartta (A-5.1 geçici) ---------- */
test("4a formdan onaya gönder ve planlı düzenlemeyi kaydet: not eylem kartında onay bloğunun üstünde; düz 'Kaydedildi.' notu eski yerinde", async () => {
  const k = kur(); await k.bekle();
  yaz(k, "#kq-metin", "Yeni gönderi"); cip(form(k), "yarin").click(); await gonder(k);
  assert.equal(k.loc.hash, "#is=99");
  const not = eylem(k).querySelector(".ck-uyari");
  assert.match(not.textContent, /Onaya gönderildi\. Şimdi aşağıdan onaylarsan/);
  assert.equal(not.nextSibling, eylem(k).querySelector(".kq-onay"));
  assert.equal(BELGE.aktif, not);
  // planlı işi kaydetmek onayı kaldırır (sunucu onay_bekliyor'a düşürür; saplamada PUT'tan sonra durum okunur)
  const p = kur({ hash: "#duzenle=41", isler: [is(41, "planlandi", { dk: 900 })] }); await p.bekle();
  Object.defineProperty(p.db[0], "state", { get: () => (p.govde.some((x) => x[0].startsWith("PUT")) ? "onay_bekliyor" : "planlandi"), enumerable: true });
  yaz(p, "#kq-metin", "Düzeltilmiş metin");
  await gonder(p, "kaydet");
  assert.equal(p.loc.hash, "#is=41");
  const pn = eylem(p).querySelector(".ck-uyari");
  assert.match(pn.textContent, /Kaydedildi ve onaya gönderildi\./);
  assert.equal(pn.nextSibling, eylem(p).querySelector(".kq-onay"));
  assert.equal(BELGE.aktif, pn);
  const o = kur({ hash: "#duzenle=30" }); await o.bekle();
  await gonder(o, "kaydet");
  const n = o.kok.querySelector(".ck-uyari");
  assert.match(n.textContent, /^Kaydedildi\.$/);
  assert.ok(!eylem(o).contains(n), "onaya gitmeyen kayıt notu kartın dışında");
});

/* ---------- 5 · medya alanı (A-2.1 kısıtlı) ---------- */
const liGorsel = (ek = {}) => [is(52, "taslak", { media_url: "https://x.test/foto.jpg", platform_opts: { format: "image" }, ...ek })];
test("5a düzenlemede tek medya kendi satırında Değiştir / Kaldır ile; ekleme düğmeleri gizli; bağlantı kapalı 'Bağlantı yapıştır' içinde; etiket görünür (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ studyo: true, en, hash: "#duzenle=52", isler: liGorsel() }); await k.bekle();
    const alan = k.kok.querySelector(".kq-medya-alan");
    assert.equal(alan.hidden, false);
    assert.equal(alan.querySelector(".kq-medya-dugmeler").hidden, true, "çift gösterim yok");
    const oge = alan.querySelectorAll(".kq-medya-oge");
    assert.equal(oge.length, 1); assert.ok(oge[0].classList.contains("kq-medya-oge--tek"));
    assert.equal(oge[0].querySelector("#kq-medya-ad").textContent, "foto.jpg");
    const ey = oge[0].querySelector(".kq-medya-eylem").children;
    assert.deepEqual(ey.map((b) => b.textContent), en ? ["Change", "Remove"] : ["Değiştir", "Kaldır"]);
    for (const b of ey) { assert.equal(b.className, "btn btn-metin"); assert.equal(b.getAttribute("aria-describedby"), "kq-medya-ad"); }
    const et = alan.querySelector(".kq-medya-etiket");
    assert.equal(et.hidden, false); assert.equal(et.textContent, en ? "Image (required)" : "Görsel (gerekli)");
    const d = k.kok.querySelector("details.kq-bag");
    assert.ok(d && !d.open, "kapalı");
    assert.equal(d.children[0].tagName, "SUMMARY"); assert.equal(d.children[0].textContent, en ? "Paste a link" : "Bağlantı yapıştır");
    assert.equal(k.kok.querySelector("#kq-gorsel").closest("details"), d);
    assert.equal(k.kok.querySelector("#kq-gorsel").value, "https://x.test/foto.jpg");
    // Değiştir seçiciyi kendisi tetik olarak açar; seçim satırı günceller, değer media_url alanına aynen
    ey[0].click();
    assert.equal(k.acilan.length, 1); assert.equal(k.acilan[0].tetik, ey[0]); assert.equal(k.acilan[0].sekme, "studyo");
    k.acilan[0].sec([{ url: "https://x.test/klip.mp4", type: "video" }]); await k.bekle();
    assert.equal(k.kok.querySelector("#kq-gorsel").value, "https://x.test/klip.mp4");
    assert.equal(k.kok.querySelector("#kq-medya-ad").textContent, "klip.mp4");
    assert.equal(alan.querySelector(".kq-medya-etiket").textContent, en ? "Video (required)" : "Video (gerekli)");
    // Kaldır: alan boşalır, ekleme düğmeleri döner, odak "Stüdyodan ya da geçmişten seç"te (tabindex eklenmez)
    k.kok.querySelector(".kq-medya-eylem").children[1].click(); await k.bekle();
    assert.equal(k.kok.querySelector("#kq-gorsel").value, "");
    assert.equal(alan.querySelectorAll(".kq-medya-oge").length, 0);
    assert.equal(alan.querySelector(".kq-medya-dugmeler").hidden, false);
    const sec = alan.querySelector(".kq-medya-dugmeler").children[0];
    assert.equal(BELGE.aktif, sec); assert.equal(sec.getAttribute("tabindex"), null);
  }
});

test("5b bağlantı alanı açık: Instagram'da, yükleme kapalıyken ve seçici yokken; kapalı kipte https olmayan değer ya da hata details'i açar", async () => {
  const ig = kur({ studyo: true, hash: "#duzenle=30" }); await ig.bekle();
  assert.equal(ig.kok.querySelector("details.kq-bag"), null, "Instagram: bağlantı alanı açık (App Review akışı)");
  assert.equal(ig.kok.querySelector("#kq-gorsel").closest("details"), null);
  assert.equal(ig.kok.querySelector(".kq-medya-etiket").hidden, true);
  assert.ok(ig.kok.querySelector("label[for=kq-gorsel]"));
  const kapali = kur({ studyo: true, yukleme: false, hash: "#duzenle=52", isler: liGorsel() }); await kapali.bekle();
  assert.equal(kapali.kok.querySelector("details.kq-bag"), null, "yükleme kapalı: açık");
  assert.equal(kapali.kok.querySelector(".kq-medya-etiket").hidden, true);
  const yok = kur({ hash: "#duzenle=52", isler: liGorsel() }); await yok.bekle();
  assert.equal(yok.kok.querySelector("details.kq-bag"), null, "seçici yok: açık");
  // LinkedIn → Instagram geçişinde alan details'ten çıkar, geri dönünce girer
  const y = kur({ studyo: true }); await y.bekle();
  await kanal(y, "tiktok");
  assert.ok(y.kok.querySelector("#kq-gorsel").closest("details"), "TikTok: kapalı");
  await kanal(y, "instagram");
  assert.equal(y.kok.querySelector("#kq-gorsel").closest("details"), null, "Instagram: açık");
  // https olmayan değer
  const h = kur({ studyo: true, hash: "#duzenle=52", isler: liGorsel({ media_url: "http://x.test/eski.jpg" }) }); await h.bekle();
  assert.equal(h.kok.querySelector("details.kq-bag").open, true);
  // inceleme 3: boş görselle kaydet → kutu kapalı kalır, hata düğmelerin altında, odak "Stüdyodan ya da geçmişten seç"te
  const b = kur({ studyo: true, hash: "#duzenle=52", isler: liGorsel({ media_url: null }) }); await b.bekle();
  assert.ok(!b.kok.querySelector("details.kq-bag").open);
  await gonder(b, "kaydet");
  assert.ok(!b.kok.querySelector("details.kq-bag").open, "boş medya kutuyu açmaz");
  assert.equal(b.kok.querySelector("#kq-medya-h").textContent, "Görsel seç ya da bağlantı yapıştır. Medyasız paylaşmak için Medya türü'nde Yok'u seç.");
  assert.equal(b.kok.querySelector("#kq-gorsel-h").textContent, "");
  assert.equal(BELGE.aktif, b.kok.querySelector("#kq-medya-sec"));
  // bağlantı yazınca ya da seçince hata kalkar
  b.kok.querySelector(".kq-medya-dugmeler").children[0].click();
  b.acilan[0].sec([{ url: "https://x.test/y.jpg", type: "image" }]); await b.bekle();
  assert.equal(b.kok.querySelector("#kq-medya-h").textContent, "");
  assert.deepEqual(gecersiz(b), []);
  // bağlantının kendi hatası (https olmayan değer) kutuyu açar, odak alanda
  const c = kur({ studyo: true, hash: "#duzenle=52", isler: liGorsel({ media_url: null }) }); await c.bekle();
  c.kok.querySelector("details.kq-bag").open = true; yaz(c, "#kq-gorsel", "ftp://x.test/a.jpg"); c.kok.querySelector("details.kq-bag").open = false;
  await gonder(c, "kaydet");
  assert.equal(c.kok.querySelector("details.kq-bag").open, true);
  assert.equal(BELGE.aktif, c.kok.querySelector("#kq-gorsel"));
});

test("5c karusel / çoklu görsel listesi aynen (satır düğmesiz); yükleme kapanınca bağlantı alanı açılır", async () => {
  const k = kur({ studyo: true, hash: "#duzenle=54", isler: [is(54, "taslak", { media_url: null, platform_opts: { format: "multi_image", items: ["https://x.test/1.jpg", "https://x.test/2.jpg"] } })] }); await k.bekle();
  const oz = k.kok.querySelector(".kq-medya-oniz");
  assert.equal(oz.querySelectorAll(".kq-medya-oge").length, 2);
  assert.equal(oz.querySelectorAll(".kq-medya-oge--tek, .kq-medya-eylem").length, 0);
  assert.equal(k.kok.querySelector(".kq-medya-dugmeler").hidden, false);
  const t = kur({ studyo: true, hash: "#duzenle=52", isler: liGorsel() }); await t.bekle();
  t.kok.querySelector(".kq-medya-eylem").children[0].click();
  t.acilan[0].yukleKapandi();
  assert.equal(t.kok.querySelector("#kq-gorsel").closest("details"), null);
});

test("5d inceleme 1, 3, 7: kapalı kipte biçim kuralları kutunun dışında, kutuda yalnız bağlantı cümlesi; grup adı görünen etiketten; boş video hatası seçme düğmesinde (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ studyo: true, en }); await k.bekle();
    await kanal(k, "tiktok");
    const kural = k.kok.querySelector("#kq-medya-k"), grup = k.kok.querySelector(".kq-medya-dugmeler");
    assert.equal(kural.hidden, false);
    assert.equal(kural.closest("details"), null, "kurallar kutunun dışında");
    assert.match(kural.textContent, en ? /^A TikTok post goes out with a video\. MP4 or MOV \(H\.264\), 9:16 recommended, at most 64 MB/ : /^TikTok gönderisi videoyla yayınlanır\. MP4 ya da MOV \(H\.264\), önerilen oran 9:16, en çok 64 MB/);
    assert.equal(k.kok.querySelector("#kq-gorsel-i").textContent, en ? "Paste a public link that starts with https." : "Herkese açık, https ile başlayan bir bağlantı yapıştır.");
    assert.equal(k.kok.querySelector("label[for=kq-gorsel]").textContent, en ? "Video link" : "Video bağlantısı", "kutudaki etiket (gerekli) demez");
    assert.ok(k.kok.querySelector(".kq-bag-ic > label[for=kq-gorsel]"), "parçalar iç kapta");
    assert.equal(grup.getAttribute("aria-labelledby"), "kq-medya-e"); assert.equal(grup.getAttribute("aria-label"), null);
    assert.equal(k.kok.querySelector("#kq-medya-e").textContent, en ? "Video (required)" : "Video (gerekli)");
    for (const b of grup.children) assert.equal(b.getAttribute("aria-describedby"), "kq-medya-k kq-medya-h");
    // boş video + Onaya gönder: kutu kapalı, hata düğmelerin altında, odak seçme düğmesinde, özet satırı "Video" ve düğmeye gider
    yaz(k, "#kq-metin", "Metin");
    await gonder(k);
    assert.ok(!k.kok.querySelector("details.kq-bag").open);
    assert.equal(k.kok.querySelector("#kq-medya-h").textContent, en ? "Pick a video or paste a link." : "Video seç ya da bağlantı yapıştır.");
    assert.equal(BELGE.aktif, k.kok.querySelector("#kq-medya-sec"));
    const oz = k.kok.querySelectorAll(".kq-hata-ozet a").find((a) => a.getAttribute("href") === "#kq-medya-sec");
    assert.ok(oz, "özet bağlantısı seçme düğmesine"); assert.equal(oz.textContent, "Video");
    // Instagram'a geçince tam ipucu alanda, kural boş ve gizli, grup adı "Medya ekle", kutu hatası temiz
    await kanal(k, "instagram");
    assert.equal(kural.hidden, true); assert.equal(kural.textContent, "");
    assert.equal(k.kok.querySelector("#kq-medya-h").textContent, "");
    assert.match(k.kok.querySelector("#kq-gorsel-i").textContent, en ? /^An Instagram post cannot be published/ : /^Instagram gönderisi görsel ya da video olmadan yayınlanamaz/);
    assert.match(k.kok.querySelector("label[for=kq-gorsel]").textContent, en ? /\(required\)$/ : /\(gerekli\)$/);
    assert.equal(grup.getAttribute("aria-label"), en ? "Add media" : "Medya ekle"); assert.equal(grup.getAttribute("aria-labelledby"), null);
  }
  // LinkedIn kapalı kipte kural kısa; seçici yokken ipucu aynen (açık kip)
  const li = kur({ studyo: true, hash: "#duzenle=52", isler: liGorsel() }); await li.bekle();
  assert.equal(li.kok.querySelector("#kq-medya-k").textContent, "JPG, PNG ya da GIF olabilir.");
  assert.equal(li.kok.querySelector("#kq-gorsel-i").textContent, "Herkese açık, https ile başlayan bir JPG, PNG ya da GIF bağlantısı yapıştır.");
  const yok = kur({ hash: "#duzenle=52", isler: liGorsel() }); await yok.bekle();
  assert.equal(yok.kok.querySelector("#kq-gorsel-i").textContent, "Herkese açık, https ile başlayan bir JPG, PNG ya da GIF bağlantısı yapıştır ya da yukarıdan seç.");
  assert.equal(yok.kok.querySelector("label[for=kq-gorsel]").textContent, "Görsel bağlantısı (gerekli)");
});

test("5e inceleme 4: Kaldır TikTok süre hatasını ve ölçümü siler; öteki TikTok hatası kalır", async () => {
  const tt = (ek = {}) => [is(60, "taslak", { platform: "tiktok", media_type: "video", media_url: "https://x.test/uzun.mp4", platform_opts: { privacy_level: "SELF_ONLY", duration_sec: 900, ...ek } })];
  const k = kur({ studyo: true, hash: "#duzenle=60", isler: tt() }); await k.bekle();
  const h = k.kok.querySelector("#kq-tt-h");
  assert.match(h.textContent, /^Video 900 saniye; bu TikTok hesabı en çok 600 saniyelik video paylaşabilir\./);
  k.kok.querySelector(".kq-medya-eylem").children[1].click(); await k.bekle();
  assert.equal(h.textContent, "", "süre hatası gitti");
  assert.equal(k.kok.querySelector("#kq-gorsel").value, "");
  // aynı video yeniden seçilince süre yeniden ölçülür (eski ölçüm kaydedilmez)
  k.kok.querySelector(".kq-medya-dugmeler").children[0].click();
  k.acilan.at(-1).sec([{ url: "https://x.test/uzun.mp4", type: "video" }]); await k.bekle();
  await gonder(k, "kaydet");
  const g = k.govde.find((x) => x[0] === "PUT /publish/jobs/60");
  assert.ok(g); assert.equal(g[1].platform_opts.duration_sec, undefined);
});

/* ---------- 6 · kaynak, CSS, ?v ---------- */
test("6a kaynak: yeni kodda satır içi stil / HTML dizesi yok; tek İstanbul saat kaynağı; yerel confirm yok; dokunulmayanlar yerinde; k6 sözleşmesi", () => {
  for (const f of ["function zamanAlanlari(", "function cikisSor(", "function bagYerlestir(", "function medyaOnizYaz(", "function odakDugme(", "function acikYap("]) {
    assert.doesNotMatch(kes(K, f), /innerHTML|insertAdjacentHTML|\.style\.|style:|confirm\(/, f);
  }
  assert.doesNotMatch(kes(K, "function zamanAlanlari("), /Intl|getTimezoneOffset|toLocale|new Date/, "çipler ist()/yerelMs() ile");
  assert.match(kes(K, "function zamanAlanlari("), /ist\(simdi\(\) \+ c\[1\] \* GUN_MS\)\.gun/);
  assert.match(kes(K, "function medyaSecildi("), /gorsel\.value = x\.url;/);
  assert.match(K, /plan_required/);
  assert.doesNotMatch(kes(K, "function zamanAlanlari("), /btn-ana|data-ck-birincil/);
  assert.match(K, /window\.addEventListener\('beforeunload', function \(e\) \{\n      if \(cikisSerbest \|\| !formKoru \|\| !formKoru\.kirliMi\(\)\) return;/);
  assert.match(kes(K, "function koruDinle("), /if \(koruDinliyor \|\| ORNEK\) return;/);
});

test("6b CSS: basılı çip nötr (mürekkep + surface-3, vurgu rengi yok) + forced-colors; Bağlantı yapıştır oku; medya satırı; onay düğmeleri alt çubuğun altında kalmaz; bölümlerinde", () => {
  const bolum = (a, b) => KC.slice(KC.indexOf("/* ---------- " + a), KC.indexOf("/* ---------- " + b));
  const form10 = bolum("10 · Form", "11 · Ayrıntı"), ayr11 = bolum("11 · Ayrıntı", "12 · TikTok"), medya15 = bolum("15 · Medya", "16 · ykux1");
  assert.match(form10, /\.kq-kok \.kq-hizli \.btn\[aria-pressed="true"\]\{border-color:var\(--ink\);background:var\(--ck-surface-3\);color:var\(--ink\);box-shadow:inset 0 0 0 1px var\(--ink\)\}/);
  assert.match(form10, /@media \(forced-colors:active\)\{\.kq-kok \.kq-hizli \.btn\[aria-pressed="true"\]:not\(:focus-visible\)\{outline:2px solid Highlight;outline-offset:-2px\}\}/);
  assert.match(form10, /\.kq-hizli \.btn\[hidden\]\{display:none\}/);
  assert.match(medya15, /\.kq-bag\[open\]>summary::before\{transform:rotate\(45deg\)\}/);
  assert.match(medya15, /\.kq-bag-ic\{display:grid;gap:var\(--etiket-ara\);min-width:0;padding-top:var\(--s1\)\}/, "inceleme 2: iç kap aralığı");
  assert.match(medya15, /@media \(max-width:768px\)\{\.kq-bag>summary\{min-height:var\(--dokunma\)\}\}/);
  assert.match(medya15, /\.kq-medya-etiket\[hidden\],\.kq-medya-dugmeler\[hidden\]\{display:none\}/);
  assert.match(ayr11, /@media \(max-width:860px\)\{\.kq-onay \.kq-dugmeler\{scroll-margin-bottom:calc\(var\(--alt-bar\)/);
  const yeni = KC.split("\n").filter((x) => /kq-hizli|kq-bag|kq-medya-(etiket|bilgi|eylem|oge--tek)|kq-gonder-zaman|\.kq-onay \.kq-dugmeler/.test(x)).join("\n");
  assert.ok(yeni.length > 500);
  assert.doesNotMatch(yeni, /#[0-9a-f]{3,8}\b|!important|--accent|amber|rgb\(|z-index/i);
  assert.ok(!KC.includes("---------- 24 ·"), "yeni numaralı bölüm yok (E5 sonda, 22/23 bölümleri aynen)");
});

test("6c ?v: studyo-kuyruk.js f48 / .css f45 TR + EN'de bir kez; eski sürüm yok", () => {
  for (const [d, h] of Object.entries(SAYFA)) {
    assert.equal(h.split('/assets/studyo-kuyruk.js?v=f55"').length - 1, 1, d);
    assert.equal(h.split('/assets/studyo-kuyruk.css?v=f46"').length - 1, 1, d);
    assert.doesNotMatch(h, /studyo-kuyruk\.js\?v=f47"|studyo-kuyruk\.css\?v=f44"/, d);
  }
});
