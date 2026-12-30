// node --test src/smc-ka-hata1-kuyruk.test.mjs — açık hatalar Paket 1, yayın kuyruğu ekranı. Gerçek studyo-kuyruk.js, ykux14'teki DOM
// saplamasıyla vm'de; sahte API publish.js gibi davranır (rid ile dup, gorulen denetimi, ozet). Sunucu tarafı: publish.test.mjs.
// hesap-2: onay ve yeniden dene ekrandaki işin özetini taşır; 409 changed → güncel hâl, boş kutu, odak notta. İçerik değişimi uyarılır.
// hesap-1: ilk yanıt düşüp metin düzeltilince var olan iş güncellenir, sonra onaya gider; olmazsa açıkça söylenir. Tek iş.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const K = oku("assets/studyo-kuyruk.js");
function kes(src, bas) {
  const i = src.indexOf(bas); assert.ok(i >= 0, bas);
  let d = 0, j = src.indexOf("{", i);
  for (let k = j; k < src.length; k++) { if (src[k] === "{") d++; else if (src[k] === "}" && --d === 0) return src.slice(i, k + 1); }
  return src.slice(i);
}

/* ---------- küçük DOM saplaması (yalnız bu dosyanın kullandığı seçiciler) ---------- */
function eslesBasit(el, s) {
  if (!el || !el.tagName) return false;
  if (/:checked$/.test(s)) { if (!el.checked) return false; s = s.slice(0, -8); }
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
function kur({ hash = "#yeni", isler = temel(), en = false, creator = CREATOR, cihaz = { bolge: "Europe/Istanbul", ofset: 180 }, eskiSunucu = false, dusur = {}, putHata = null } = {}) {
  SIMDI = AN;
  const kokEl = new Dugum("div"); kokEl.setAttribute("id", "kq-kok"); kokEl.className = "kq-kok";
  const belgeKok = new Dugum("html"); BELGE.kok = belgeKok; BELGE.aktif = null;
  const main = new Dugum("main"); main.setAttribute("id", "icerik"); belgeKok.appendChild(main);
  for (const id of ["kq-yakinda", "kq-acik", "kq-canli", "kq-yakinda-b"]) { const d = new Dugum(id === "kq-canli" ? "p" : "section"); d.setAttribute("id", id); main.appendChild(d); }
  main.querySelector("#kq-acik").appendChild(kokEl);
  const meta = new Dugum("meta"); meta.setAttribute("name", "api-base"); meta.setAttribute("content", "https://api.ornek.test"); belgeKok.appendChild(meta);
  const istek = [], govde = [], db = isler.map((j) => ({ ...j })), zaman = [], dinle = {}, gidilen = [];
  let h = hash;
  const loc = { search: "", hostname: "app.socialmediacorner.co", pathname: en ? "/en/publish-queue" : "/yayin-kuyrugu", replace() {}, set href(v) { gidilen.push(v); },
    get hash() { return h; }, set hash(v) { const y = v[0] === "#" ? v : "#" + v; if (y === h) return; h = y; zaman.push(() => (dinle.hashchange || []).forEach((f) => f())); } };
  // ozet = body_hash (publish.js view); eski sunucuda alan yok
  const ozet = (j) => JSON.stringify([j.platform, j.body, j.media_url, j.media_type, j.platform_opts]);
  const gorun = (j) => (eskiSunucu ? { ...j } : { ...j, ozet: ozet(j) });
  const duyuru = [], ddinle = {}; let gizli = false;
  const yanit = (yontem, yol, g) => {
    istek.push(yontem + " " + yol);
    if (g) govde.push([yontem + " " + yol, JSON.parse(g)]);
    if (yol === "/publish/jobs" && yontem === "GET") return [200, { ok: true, jobs: db.map(gorun), enabled: true, media_types: ["image", "video"], li_formats: ["image", "multi_image", "video", "document"], platforms: ["linkedin", "instagram", "tiktok", "youtube"], media_upload: true, plan_required: null }];
    // Gerçek sunucu gibi: aynı rid ikinci kez gelirse var olan iş dup:true ile döner (publish.js create)
    if (yol === "/publish/jobs" && yontem === "POST") {
      const y = JSON.parse(g), eski = db.find((x) => x.rid === y.rid);
      if (eski) return [200, { ok: true, dup: true, job: gorun(eski) }];
      const j = { ...is(99 + db.filter((x) => x.id >= 99).length, "taslak"), ...y, run_at: y.run_at ? Z(Date.parse(y.run_at)) : null }; db.push(j);
      return [201, { ok: true, job: gorun(j) }];
    }
    if (yol === "/publish/tiktok/creator") return creator ? [200, creator] : [500, { ok: false, error: "server" }];
    const m = /^\/publish\/jobs\/(\d+)(?:\/(submit|approve|retry))?$/.exec(yol);
    const j = m && db.find((x) => x.id === +m[1]), b = JSON.parse(g || "{}");
    if (m && !j) return [404, { ok: false, error: "not_found" }];
    if (m && !m[2] && yontem === "GET") return [200, { ok: true, job: gorun(j), events: [] }];
    if (m && m[2] === "submit") { j.state = "onay_bekliyor"; return [200, { ok: true, job: gorun(j) }]; }
    if (m && m[2]) { // approve | retry
      if (b.gorulen && !eskiSunucu && (b.gorulen.ozet !== ozet(j) || b.gorulen.run_at !== j.run_at)) return [409, { ok: false, error: "changed", job: gorun(j) }];
      if (b.run_at) j.run_at = Z(Date.parse(b.run_at));
      j.state = "planlandi"; return [200, { ok: true, job: gorun(j) }];
    }
    if (m && yontem === "PUT") {
      if (putHata) return putHata;
      if (!["taslak", "onay_bekliyor", "planlandi"].includes(j.state)) return [409, { ok: false, error: "state" }];
      Object.assign(j, b, "run_at" in b ? { run_at: b.run_at ? Z(Date.parse(b.run_at)) : null } : {}, { media_url: (b.media_url ?? j.media_url) || null, updated_at: Z(SIMDI) });
      if (j.state === "planlandi") j.state = "onay_bekliyor";
      return [200, { ok: true, job: gorun(j) }];
    }
    return [404, { ok: false, error: "not_found" }];
  };
  const win = {
    addEventListener: (t, f) => { (dinle[t] = dinle[t] || []).push(f); }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    localStorage: { getItem: (k) => (k === "smc-oturum" ? "a".repeat(43) : null) }, crypto: { getRandomValues: (b) => b }, Studyo: {}, ckDuyur: (m) => duyuru.push(m), scrollY: 0, scrollTo() {},
  };
  const document = {
    documentElement: { getAttribute: (k) => (k === "lang" ? (en ? "en" : "tr") : null) }, body: new Dugum("body"),
    get activeElement() { return BELGE.aktif || this.body; },
    createElement: (t) => new Dugum(t), createElementNS: (ns, t) => new Dugum(t, ns), createTextNode: yazi, createDocumentFragment: () => new Dugum("#frag"),
    querySelector: (s) => belgeKok.querySelector(s), querySelectorAll: (s) => belgeKok.querySelectorAll(s), getElementById: (id) => belgeKok.querySelector("#" + id),
    addEventListener: (t, f) => { (ddinle[t] = ddinle[t] || []).push(f); }, get visibilityState() { return gizli ? "hidden" : "visible"; },
  };
  const ctx = {
    window: win, document, location: loc, crypto: win.crypto, history: { replaceState() {} }, navigator: {},
    // dusur["POST /publish/jobs"] = n: istek sunucuya ulaşır, ilk n yanıt yolda kaybolur; { once: n }: istek hiç ulaşmaz
    fetch: (u, o) => { const yol = u.replace("https://api.ornek.test", ""), an = o.method + " " + yol, d = dusur[an];
      if (d && d.once > 0) { d.once--; istek.push(an); return Promise.reject(new TypeError("ağ")); }
      const [st, g] = yanit(o.method, yol, o.body);
      if (d > 0) { dusur[an]--; return Promise.reject(new TypeError("ağ")); }
      return Promise.resolve({ status: st, ok: st < 400, text: () => Promise.resolve(JSON.stringify(g)) }); },
    setTimeout: (f, ms) => { if (!(ms > 1000)) zaman.push(f); return zaman.length; }, clearTimeout() {}, requestAnimationFrame: (f) => { zaman.push(f); return 1; },
    getComputedStyle: () => ({ paddingLeft: "0" }),
    Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(SIMDI); } static now() { return SIMDI; } getTimezoneOffset() { return -cihaz.ofset; } },
    Intl: { ...Intl, DateTimeFormat: function () { return { resolvedOptions: () => ({ timeZone: cihaz.bolge }) }; } },
    Promise, Map, Set, URL, JSON, Math, Array, Object, String, Number, RegExp, Uint8Array, TextEncoder, btoa: (s) => Buffer.from(s, "binary").toString("base64"), console,
  };
  win.document = document; win.location = loc;
  vm.createContext(ctx);
  vm.runInContext(K, ctx);
  const bekle = async () => { for (let i = 0; i < 40; i++) { await new Promise((r) => setImmediate(r)); while (zaman.length) zaman.shift()(); } };
  const git = async (y) => { loc.hash = y; await bekle(); };
  // sekme dönüşü: gizlen, 10 sn geç, görün (tek sessiz okuma)
  const don = async () => { gizli = true; (ddinle.visibilitychange || []).forEach((f) => f()); SIMDI += 10000; gizli = false; (ddinle.visibilitychange || []).forEach((f) => f()); await bekle(); };
  return { kok: kokEl, main, istek, govde, bekle, git, loc, db, duyuru, don };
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
const hatalar = (k) => form(k).querySelectorAll(".alan-hata").map((e) => e.textContent).filter(Boolean);

const metinler = (k, sec) => k.kok.querySelectorAll(sec).map((e) => e.textContent);
const kutu = (k) => k.kok.querySelector(".kq-onay-kutu");
const isaretle = (k) => { const c = kutu(k); c.checked = true; c.dispatchEvent({ type: "change", target: c }); };
const onayla = async (k) => { const b = k.kok.querySelectorAll("button").find((x) => gorunur(x) && /^(Onayla ve|Approve and)/.test(x.textContent)); b.click(); await k.bekle(); };
const istekler = (k, an) => k.govde.filter((x) => x[0] === an).map((x) => x[1]);

/* ---------- hesap-2 · onay ekrandaki işi onaylar ---------- */
test("hesap-2: onay isteği ekrandaki özeti ve saati taşır; değişmemiş iş eskisi gibi planlanır", async () => {
  const k = kur({ hash: "#is=30" }); await k.bekle();
  isaretle(k); await onayla(k);
  const [g] = istekler(k, "POST /publish/jobs/30/approve");
  assert.ok(g.gorulen && g.gorulen.ozet, "özet gitti"); assert.equal(g.gorulen.run_at, k.db[0].run_at);
  assert.equal(k.db[0].state, "planlandi");
  assert.match(metinler(k, ".ck-uyari").join(" "), /^Onaylandı\./);
});
for (const [ad, degis, en] of [["metin", { body: "Görmediğim yeni metin" }, false], ["saat", { run_at: Z(dk(1200)) }, true]]) {
  test(`hesap-2: başka ekranda değişen ${ad} onaylanmaz; güncel hâl çizilir, kutu boş, tek cümlelik not odakta (${en ? "EN" : "TR"})`, async () => {
    const k = kur({ hash: "#is=30", en }); await k.bekle();
    isaretle(k); Object.assign(k.db[0], degis);
    await onayla(k);
    assert.equal(k.db[0].state, "onay_bekliyor", "planlanmadı");
    assert.equal(kutu(k).checked, false, "onay kutusu boş");
    if (degis.body) assert.match(k.kok.textContent, /Görmediğim yeni metin/);
    const n = BELGE.aktif;
    assert.match(n.className, /ck-uyari/); assert.equal(n.getAttribute("tabindex"), "-1");
    assert.match(n.textContent, en ? /^This post was changed on another screen\..*approve/ : /^Bu gönderi başka bir ekranda değişti\..*onayla/);
    // yeniden bakıp onaylayınca geçer
    isaretle(k); await onayla(k);
    assert.equal(k.db[0].state, "planlandi");
  });
}
test("hesap-2: yeniden dene de ekrandaki işi taşır; değiştiyse kuyruğa alınmaz", async () => {
  const k = kur({ hash: "#is=50", isler: [is(50, "basarisiz", { last_error: "network" })] }); await k.bekle();
  isaretle(k); k.db[0].body = "Başka metin";
  await onayla(k);
  assert.ok(istekler(k, "POST /publish/jobs/50/retry")[0].gorulen);
  assert.equal(k.db[0].state, "basarisiz");
  assert.match(BELGE.aktif.textContent, /başka bir ekranda değişti/);
  assert.equal(kutu(k).checked, false);
});
test("hesap-2: eski worker + yeni ekran: ozet yoksa alan gönderilmez, onay çalışır", async () => {
  const k = kur({ hash: "#is=30", eskiSunucu: true }); await k.bekle();
  isaretle(k); await onayla(k);
  assert.deepEqual(istekler(k, "POST /publish/jobs/30/approve"), [{}]);
  assert.equal(k.db[0].state, "planlandi");
});

/* ---------- hesap-2 · durum aynı, içerik değişti ---------- */
test("hesap-2: kutu işaretliyken yalnız içerik değişirse uyarı + tek duyuru; Göster güncel hâli çizer", async () => {
  const k = kur({ hash: "#is=30" }); await k.bekle();
  isaretle(k); k.db[0].body = "Yeni metin"; k.db[0].updated_at = Z(dk(1));
  await k.don(); await k.don();
  const u = k.kok.querySelector(".kq-degisti");
  assert.ok(u, "uyarı çizildi"); assert.match(u.textContent, /başka bir ekranda değişti/);
  assert.equal(kutu(k).checked, true, "uğraşı bölünmez");
  assert.equal(k.duyuru.filter((m) => /başka bir ekranda/.test(m)).length, 1, "aynı değişiklik bir kez duyurulur");
  u.querySelector("button").click(); await k.bekle();
  assert.match(k.kok.textContent, /Yeni metin/); assert.equal(kutu(k).checked, false);
  assert.equal(k.kok.querySelector(".kq-degisti"), null);
});
test("hesap-2: uğraşı yokken içerik ya da saat değişirse yerinde çizilir ve duyurulur; içerik aynıysa sessiz (EN)", async () => {
  const k = kur({ hash: "#is=30", en: true }); await k.bekle(); BELGE.aktif = null;
  k.db[0].updated_at = Z(dk(1)); await k.don();
  assert.deepEqual(k.duyuru.filter((m) => /another screen/.test(m)), []);
  k.db[0].run_at = Z(dk(1300)); await k.don();
  assert.equal(k.duyuru.filter((m) => /changed on another screen/.test(m)).length, 1);
  assert.equal(k.kok.querySelector(".kq-degisti"), null);
});

/* ---------- hesap-1 · ilk yanıt düştü, metin düzeltildi ---------- */
const DUS = () => ({ "POST /publish/jobs": 1 });
const yazGonder = async (k, metin, ne) => { yaz(k, "#kq-metin", metin); await gonder(k, ne); };
async function dusmus(ek = {}, ne = "onaya") {
  const k = kur({ isler: [], dusur: { ...DUS(), ...(ek.dusur || {}) }, en: ek.en, putHata: ek.putHata }); await k.bekle();
  await kanal(k, "linkedin");
  yaz(k, "#kq-form-gun", "2026-12-26"); yaz(k, "#kq-form-saat", "10:00");
  await yazGonder(k, "Eski metin", ne);
  assert.equal(k.db.length, 1, "ilk istek kaydoldu"); assert.ok(form(k), "form açık kaldı");
  return k;
}
test("hesap-1: ikinci gönderimde tek iş vardır, yeni metni taşır ve onaya öyle gider", async () => {
  const k = await dusmus();
  await yazGonder(k, "Düzeltilmiş metin");
  assert.equal(k.db.length, 1); assert.equal(k.db[0].body, "Düzeltilmiş metin"); assert.equal(k.db[0].state, "onay_bekliyor");
  const s = k.istek.filter((x) => /^(PUT|POST)/.test(x));
  assert.deepEqual(s, ["POST /publish/jobs", "POST /publish/jobs", "PUT /publish/jobs/99", "POST /publish/jobs/99/submit"]);
});
test("hesap-1: yalnız saat değişse de güncellenir; hiçbir şey değişmediyse PUT atılmaz", async () => {
  const k = await dusmus(); yaz(k, "#kq-form-saat", "15:30"); await gonder(k);
  assert.equal(k.db[0].run_at, "2026-12-26T12:30:00Z"); assert.equal(k.db[0].state, "onay_bekliyor");
  const a = await dusmus(); await gonder(a);
  assert.equal(a.istek.some((x) => /^PUT/.test(x)), false); assert.equal(a.db[0].state, "onay_bekliyor");
});
test("hesap-1: taslak yolu da güncellenir, onaya gitmez (EN not)", async () => {
  const k = await dusmus({ en: true }, "taslak");
  await yazGonder(k, "Düzeltilmiş metin", "taslak");
  assert.equal(k.db.length, 1); assert.equal(k.db[0].body, "Düzeltilmiş metin"); assert.equal(k.db[0].state, "taslak");
  assert.match(k.kok.querySelector(".ck-uyari").textContent, /already saved.*latest changes/);
});
test("hesap-1: güncelleme olmazsa açıkça söylenir, onaya gitmez, metin formda kalır; Yeniden dene tamamlar", async () => {
  const k = await dusmus({ dusur: { "PUT /publish/jobs/99": { once: 1 } } });
  await yazGonder(k, "Düzeltilmiş metin");
  assert.equal(k.db[0].state, "taslak"); assert.equal(k.istek.some((x) => /submit/.test(x)), false);
  assert.equal(k.kok.querySelector("#kq-metin").value, "Düzeltilmiş metin");
  const b = k.kok.querySelector(".bildirim-hata");
  assert.match(b.textContent, /kaydedilip kaydedilmediği doğrulanamadı.*onaya gönderilmedi/);
  assert.equal(b.querySelector("a").getAttribute("href"), "#is=99");
  assert.ok(b.contains(BELGE.aktif) || BELGE.aktif === b.parentNode, "odak hatada");
  await gonder(k);
  assert.equal(k.db.length, 1); assert.equal(k.db[0].body, "Düzeltilmiş metin"); assert.equal(k.db[0].state, "onay_bekliyor");
});
test("hesap-1: iş bu arada düzenlenemez duruma geçtiyse söylenir, ikinci iş açılmaz", async () => {
  const k = await dusmus(); k.db[0].state = "iptal";
  await yazGonder(k, "Düzeltilmiş metin");
  assert.equal(k.db.length, 1); assert.equal(k.db[0].body, "Eski metin");
  assert.match(k.kok.querySelector(".bildirim-hata").textContent, /iptal edilmişti.*onaya gönderilmedi/);
  assert.doesNotMatch(k.kok.querySelector(".bildirim-hata").textContent, /yenile|Kod:/); // yanındaki bağlantı güncel hâli açar; yenilemek formdaki metni silerdi
});
test("hesap-1: kanal değiştiyse eski kanaldaki iş onaya gitmez; kayıtlı gönderi gösterilir, kendiliğinden ikinci iş açılmaz", async () => {
  const k = await dusmus();
  await kanal(k, "instagram");
  const r = k.kok.querySelectorAll('input[value="post"]')[0]; if (r) r.checked = true;
  yaz(k, "#kq-gorsel", "https://x.test/a.jpg");
  await gonder(k);
  assert.equal(k.db.length, 1); assert.equal(k.db[0].state, "taslak"); assert.equal(k.db[0].platform, "linkedin");
  assert.equal(k.istek.some((x) => /^PUT|submit/.test(x)), false);
  const b = k.kok.querySelector(".bildirim-hata");
  assert.ok(b, hatalar(k).join("|")); assert.match(b.textContent, /LinkedIn için kaydedilmişti/);
  assert.equal(b.querySelector("a").getAttribute("href"), "#is=99");
});

/* ---------- inceleme bulguları ---------- */
test("hesap-1: YouTube çocuk beyanı boştan Hayır'a geçince de güncellenir (false ile null ayrı)", async () => {
  const src = kes(K, "function gonderiAyni"), ayni = vm.runInNewContext("(function(){var msAl=function(x){return x?Date.parse(x):NaN};" + src + ";return gonderiAyni})()");
  const j = (v) => ({ platform: "youtube", body: "m", media_url: "https://x.test/a.mp4", media_type: "video", run_at: null, platform_opts: { title: "B", privacy_status: "public", made_for_kids: v } });
  assert.equal(ayni(j(null), j(false)), false); assert.equal(ayni(j(false), j(null)), false);
  assert.equal(ayni(j(false), j(false)), true); assert.equal(ayni(j(null), j(null)), true);
  const tt = (v) => ({ ...j(null), platform: "tiktok", platform_opts: { brand: v } });
  assert.equal(ayni(tt(null), tt(false)), true, "TikTok bayraklarında eşitlik kalır");
});
for (const [ne, en] of [["onaya", false], ["taslak", true]]) {
  test(`hesap-1: başka sekmede onaylanmış iş güncellenince onayın yeniden gerektiği yazılır (${ne}, ${en ? "EN" : "TR"})`, async () => {
    const k = await dusmus({ en }, ne); k.db[0].state = "planlandi";
    await yazGonder(k, "Düzeltilmiş metin", ne);
    assert.equal(k.db[0].state, "onay_bekliyor"); assert.equal(k.db[0].body, "Düzeltilmiş metin");
    assert.match(metinler(k, ".ck-uyari").join(" "), en ? /latest changes\. Approve it again below/ : /güncellendi\. Yayınlanması için aşağıdan yeniden onayla\./);
  });
}
for (const [durum, en, bek] of [["yayinlandi", false, /önceki hâliyle yayınlandı; son değişikliklerin eklenmedi/], ["yayinlandi", true, /was published in its earlier version/], ["yayinlaniyor", false, /önceki hâliyle yayınlanıyor/]]) {
  test(`hesap-1: kayıtlı iş ${durum} ise bu söylenir, ikinci iş açılmaz (${en ? "EN" : "TR"})`, async () => {
    const k = await dusmus({ en }); k.db[0].state = durum;
    await yazGonder(k, "Düzeltilmiş metin");
    const b = k.kok.querySelector(".bildirim-hata");
    assert.match(b.textContent, bek); assert.doesNotMatch(b.textContent, /onaya gönderilmedi|sent for approval/);
    assert.equal(b.querySelector("a").getAttribute("href"), "#is=99"); assert.equal(k.db.length, 1);
  });
}
for (const [ad, putHata, odakAlan] of [["alan hatası", [400, { ok: false, error: "body" }], true], ["plan kilidi", [403, { ok: false, error: "plan_required", plan: "pro" }], false]]) {
  test(`hesap-1: güncelleme ${ad} ile dönünce kayıtlı eski sürüm ve bağlantısı da görünür`, async () => {
    const k = await dusmus({ putHata });
    await yazGonder(k, "Düzeltilmiş metin");
    const b = k.kok.querySelectorAll(".bildirim-hata").find((x) => /önceki hâliyle kayıtlı/.test(x.textContent));
    assert.ok(b); assert.equal(b.querySelector("a").getAttribute("href"), "#is=99");
    assert.equal(k.istek.some((x) => /submit/.test(x)), false); assert.equal(k.db[0].body, "Eski metin");
    if (odakAlan) { assert.equal(BELGE.aktif.getAttribute("id"), "kq-metin"); assert.equal(hatalar(k).length, 1); }
  });
}
