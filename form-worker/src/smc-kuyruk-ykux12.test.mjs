// node --test src/smc-kuyruk-ykux12.test.mjs — Yayın kuyruğu ykux12: haftalık takvim (YOL ykux12, G-2.1–2.5; ykux5 Sonraki iş 2 saat
// ipucu; ykux11 Sonraki iş: kartta saat + kanal ikonu).
// Gerçek studyo-kuyruk.js küçük bir DOM saplaması ve SAHTE SAATLE vm'de (ykux5/ykux11 düzeneği; şimdi Cuma 25 Aralık 2026 12:00 İstanbul).
// 1) Hafta aralığı tek kalıp (ay ve yıl bir kez; ay/yıl değişince iki taraf, tireden önce bölünmez boşluk); h2 aralığı içerir; canlı bölge yok.
// 2) Gün başlığı: görünen "Cum 25 Ara" (aria-hidden) + okunan "Bugün, Cuma, 25 Aralık"; rozet yok; bugün sınıfı; yarın yalnız okunur.
// 3) Başlıkta "+ Ekle": aria-label "Ekle: Cuma, 25 Aralık" görünen adla başlar (Label in Name); geçmiş günde yok; DOM sırası başlık → Ekle → kartlar.
// 4) Boş hafta: ck-durum "Bu hafta plan yok", günlerde "Plan yok" yok, saat ipucu yok; dolu haftada boş günde "Plan yok" ve tek saat ipucu.
// 5) Hafta çubuğu: ‹ aralık › (ikon düğme, aria-label = ipucu metni); "Bu haftaya dön" yalnız başka haftada, aralığın altında.
// 6) Oklarla gezinme: odak okta kalır (yükleme iskeleti çizilse de), aralık bir kez duyurulur (boş haftada "Bu hafta plan yok" ile);
//    başka yoldan gelince duyuru yok; yükleme sırasında art arda basış sonraki haftaya geçer.
// 7) Kart: üst satır saat + kanal ikonu + meta (liste satırıyla aynı kaynak ve parçalar; 7 sütunda kendi satırında görünür), özet,
//    tek durum rozeti; canlı tazelemede yerinde (ykux5).
// 8) Kaynak: CSS (nowrap başlık, eş boy, --ink daire, amber yok, rozet sarar, 3 satır, dar ekranda 44 px satır, forced-colors), iskelet, ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const K = oku("assets/studyo-kuyruk.js"), KC = oku("assets/studyo-kuyruk.css");
const P = readFileSync(new URL("./publish.js", import.meta.url), "utf8");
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
  click() { this.dispatchEvent({ type: "click", target: this, preventDefault() {}, stopPropagation() {} }); }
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

/* ---------- sahte saat + sahte API ---------- */
const AN0 = Date.parse("2026-12-25T09:00:00Z"); // İstanbul 12:00, Cuma
const Z = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, "Z");
const dk = (n) => AN0 + n * 60000;
const is = (id, state, ek = {}) => ({ id, rid: "r" + id, platform: "linkedin", state, body: "Gönderi #" + id, media_url: null, media_type: "image", run_at: Z(dk(ek.dk ?? 600)), approved_at: null, attempts: 0, next_try_at: null, last_error: null, remote_id: null, created_at: Z(dk(-3000)), updated_at: Z(dk(ek.upd ?? -30)), platform_opts: null, ...ek });
// cihaz: { bolge: Intl bölgesi, ofset: dakika (UTC'den ileri +) }
// yavas: API yanıtı sahte saatte bu kadar ms sonra gelir (yavaş ağ; ilerle() ile)
function kur({ hash = "#liste", isler = [], en = false, cihaz = { bolge: "Europe/Istanbul", ofset: 180 }, yanitBoz = null, ckKesik = false, yavas = 0 } = {}) {
  const kokEl = new Dugum("div"); kokEl.setAttribute("id", "kq-kok"); kokEl.className = "kq-kok";
  const belgeKok = new Dugum("html"); BELGE.kok = belgeKok; BELGE.aktif = null;
  const main = new Dugum("main"); main.setAttribute("id", "icerik"); belgeKok.appendChild(main);
  for (const id of ["kq-yakinda", "kq-acik", "kq-canli", "kq-yakinda-b"]) { const d = new Dugum(id === "kq-canli" ? "p" : "section"); d.setAttribute("id", id); main.appendChild(d); }
  main.querySelector("#kq-acik").appendChild(kokEl);
  const meta = new Dugum("meta"); meta.setAttribute("name", "api-base"); meta.setAttribute("content", "https://api.ornek.test"); belgeKok.appendChild(meta);
  const istek = [], db = isler.map((j) => ({ ...j })), duyuru = [];
  const dinle = {}, ddinle = {};
  let saat = AN0, sira = 1, gizli = false;
  const zam = new Map(); // id → { fn, t }
  const hemen = [];
  let h = hash;
  const loc = { search: "", hostname: "app.socialmediacorner.co", pathname: en ? "/en/publish-queue" : "/yayin-kuyrugu", replace() {},
    get hash() { return h; }, set hash(v) { const y = v[0] === "#" ? v : "#" + v; if (y === h) return; h = y; hemen.push(() => (dinle.hashchange || []).forEach((f) => f())); } };
  const yanit = (yontem, yol) => {
    istek.push({ yol: yontem + " " + yol, t: saat });
    if (yanitBoz && yanitBoz()) return [500, { ok: false, error: "server" }];
    if (yol === "/publish/jobs" && yontem === "GET") return [200, { ok: true, jobs: db.map((j) => ({ ...j })), enabled: true, media_types: ["image", "video"], platforms: ["linkedin", "instagram"], media_upload: true, plan_required: null }];
    const m = /^\/publish\/jobs\/(\d+)(\/cancel)?$/.exec(yol), j = m && db.find((x) => x.id === +m[1]);
    if (j && m[2] && yontem === "POST" && j.state === "basarisiz") { Object.assign(j, { state: "iptal", last_error: "dismissed:" + (j.last_error || "") }); return [200, { ok: true, job: { ...j } }]; }
    if (j) return [200, { ok: true, job: { ...j }, events: [] }];
    return [404, { ok: false, error: "not_found" }];
  };
  const win = {
    addEventListener: (t, f) => { (dinle[t] = dinle[t] || []).push(f); }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    localStorage: { getItem: (k) => (k === "smc-oturum" ? "a".repeat(43) : null) }, crypto: { getRandomValues: (b) => b }, Studyo: {},
    ckDuyur: (m) => duyuru.push(m), get scrollY() { return 0; }, scrollTo() {},
  };
  if (ckKesik) win.ckKesik = () => 0;
  const document = {
    documentElement: { getAttribute: (k) => (k === "lang" ? (en ? "en" : "tr") : null) }, body: new Dugum("body"),
    get activeElement() { return BELGE.aktif || this.body; },
    createElement: (t) => new Dugum(t), createElementNS: (ns, t) => new Dugum(t, ns), createTextNode: yazi, createDocumentFragment: () => new Dugum("#frag"),
    querySelector: (s) => belgeKok.querySelector(s), querySelectorAll: (s) => belgeKok.querySelectorAll(s), getElementById: (id) => belgeKok.querySelector("#" + id),
    addEventListener: (t, f) => { (ddinle[t] = ddinle[t] || []).push(f); }, get visibilityState() { return gizli ? "hidden" : "visible"; },
  };
  // Date: argümansız ve Date.now sahte saat; getTimezoneOffset cihaz ofsetinden (UTC'den ileri + → JS işareti −)
  class SDate extends Date {
    constructor(...a) { if (a.length) super(...a); else super(saat); }
    static now() { return saat; }
    getTimezoneOffset() { return -cihaz.ofset; }
  }
  const SIntl = { ...Intl, DateTimeFormat: function () { return { resolvedOptions: () => ({ timeZone: cihaz.bolge }) }; } };
  const ctx = {
    window: win, document, location: loc, crypto: win.crypto, history: { replaceState() {} }, navigator: {},
    fetch: (u, o) => {
      const [st, g] = yanit(o.method, u.replace("https://api.ornek.test", "")), r = { status: st, ok: st < 400, text: () => Promise.resolve(JSON.stringify(g)) };
      return yavas ? new Promise((ok) => { zam.set(sira++, { fn: () => ok(r), t: saat + yavas }); }) : Promise.resolve(r);
    },
    // zamanlayıcılar sahte saatte: kısa olanlar (çizim, duyuru) hemen; uzunlar ilerle() ile
    // (1 sn ve üstü sahte saatte beklenir: saat sınırı zamanlayıcısı +1 sn ile kurulur, hemen koşarsa saat ilerlemeden döner)
    setTimeout: (f, ms) => { const id = sira++; if (!(ms >= 1000)) hemen.push(f); else zam.set(id, { fn: f, t: saat + ms }); return id; },
    clearTimeout: (id) => { zam.delete(id); }, requestAnimationFrame: (f) => { hemen.push(f); return 1; },
    getComputedStyle: () => ({ paddingLeft: "0" }), Date: SDate, Intl: SIntl,
    Promise, Map, Set, URL, JSON, Math, Array, Object, String, Number, RegExp, Uint8Array, TextEncoder, btoa: (s) => Buffer.from(s, "binary").toString("base64"), console,
  };
  win.document = document; win.location = loc;
  vm.createContext(ctx);
  vm.runInContext(K, ctx);
  const bekle = async () => { for (let i = 0; i < 30; i++) { await new Promise((r) => setImmediate(r)); while (hemen.length) hemen.shift()(); } };
  // sahte saati ilerlet: süresi gelen zamanlayıcılar sırayla, her birinden sonra söz zinciri boşaltılır
  const ilerle = async (ms) => {
    const son = saat + ms;
    for (;;) {
      let en = null;
      for (const [id, z] of zam) if (z.t <= son && (!en || z.t < en[1].t)) en = [id, z];
      if (!en) break;
      zam.delete(en[0]); saat = en[1].t; en[1].fn(); await bekle();
    }
    saat = son; await bekle();
  };
  const git = async (y) => { loc.hash = y; await bekle(); };
  const gorunurluk = async (g) => { gizli = g; (ddinle.visibilitychange || []).forEach((f) => f()); await bekle(); };
  const listeIstek = () => istek.filter((x) => x.yol === "GET /publish/jobs").length;
  return { kok: kokEl, main, istek, listeIstek, bekle, ilerle, git, gorunurluk, loc, db, duyuru, zam, simdi: () => saat };
}
const satirA = (k, id) => k.kok.querySelector(`a.kq-satir[href="#is=${id}"]`);
const rozet = (a) => a && a.querySelector(".rozet[data-durum]").textContent;
const metinler = (kap, sec) => kap.querySelectorAll(sec).map((x) => x.textContent);
const yayinla = (k, id, ek = {}) => Object.assign(k.db.find((x) => x.id === id), { state: "yayinlandi", updated_at: Z(k.simdi()), remote_id: "urn:li:share:1", ...ek });
const SC = oku("assets/studyo.css"), SH_JS = oku("assets/smc-hesap.js");
const cocukSinif = (a) => a.children.map((x) => x.className);
const gun = (n, saat) => { const [h, m] = saat.split(":").map(Number); return Date.UTC(2026, 11, 25 + n, h - 3, m); }; // İstanbul gün + saat → ms
const gunIs = (id, n, saat, ek = {}) => is(id, "planlandi", { run_at: Z(gun(n, saat)), ...ek });

const gunler = (k) => k.kok.querySelectorAll("li.kq-gun");
const okunan = (li) => li.querySelector("h3.kq-gun-ad .ck-gizli").textContent;
const ekleA = (k) => k.kok.querySelectorAll("a.kq-gune-ekle");
// tireden önceki boşluk bölünmez (U+00A0): dar ekranda tire ikinci satırın başına düşmez (inceleme 5)
const AR_TR = ["21–27 Aralık 2026", "28 Aralık 2026\u00a0– 3 Ocak 2027", "4–10 Ocak 2027"];

/* ---------- 1 · hafta aralığı, h2, canlı bölge ---------- */
test("1 hafta aralığı tek kalıp: '21–27 Aralık 2026', ay/yıl değişince iki taraf; h2 aralığı içerir; role=status yok (TR + EN)", async () => {
  const bekle = {
    tr: { 0: "21–27 Aralık 2026", 1: "28 Aralık 2026\u00a0– 3 Ocak 2027", 2: "4–10 Ocak 2027", "-3": "30 Kasım\u00a0– 6 Aralık 2026" },
    en: { 0: "21–27 December 2026", 1: "28 December 2026\u00a0– 3 January 2027", 2: "4–10 January 2027", "-3": "30 November\u00a0– 6 December 2026" },
  };
  for (const en of [false, true]) for (const [hf, ar] of Object.entries(bekle[en ? "en" : "tr"])) {
    const k = kur({ hash: "#takvim&hafta=" + hf, isler: [gunIs(1, 0, "18:00")], en }); await k.bekle();
    assert.equal(k.kok.querySelector(".kq-hafta-ad").textContent, ar, hf);
    const h2 = k.kok.querySelector("h2");
    assert.equal(h2.textContent, (en ? "Weekly calendar" : "Haftalık takvim") + ", " + ar);
    assert.equal(h2.querySelector(".ck-gizli").textContent, ", " + ar, "aralık h2'de yalnız okunur (görünen aralık çubukta)");
    assert.equal(k.kok.querySelector('[role="status"]'), null, "canlı bölge yok");
  }
  assert.doesNotMatch(kes(K, "function takvimGoster("), /role:|'status'/);
  assert.doesNotMatch(kes(K, "function haftaAraligi("), /' – '/, "tireden önce sıradan boşluk yok");
});

/* ---------- 2 · gün başlığı ---------- */
test("2 gün başlığı: görünen kısa ad (aria-hidden) + okunan 'Bugün, Cuma, 25 Aralık'; rozet yok; yarın yalnız okunur (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ hash: "#takvim", isler: [gunIs(1, 0, "18:00")], en }); await k.bekle();
    const l = gunler(k);
    assert.equal(l.length, 7);
    assert.deepEqual(l.map(okunan), en
      ? ["Monday 21 December", "Tuesday 22 December", "Wednesday 23 December", "Thursday 24 December", "Today, Friday 25 December", "Tomorrow, Saturday 26 December", "Sunday 27 December"]
      : ["Pazartesi, 21 Aralık", "Salı, 22 Aralık", "Çarşamba, 23 Aralık", "Perşembe, 24 Aralık", "Bugün, Cuma, 25 Aralık", "Yarın, Cumartesi, 26 Aralık", "Pazar, 27 Aralık"]);
    const h3 = l[4].querySelector("h3");
    assert.deepEqual(cocukSinif(h3), ["kq-gun-hg", "kq-gun-tarih", "ck-gizli"]);
    assert.equal(h3.children[0].getAttribute("aria-hidden"), "true"); assert.equal(h3.children[1].getAttribute("aria-hidden"), "true");
    assert.deepEqual([h3.children[0].textContent, h3.querySelector(".kq-gun-no").textContent, h3.querySelector(".kq-gun-ay").textContent], en ? ["Fri", "25", "Dec"] : ["Cum", "25", "Ara"]);
    assert.equal(k.kok.querySelectorAll("h3 .rozet").length, 0, "Bugün/Yarın rozeti yok");
    assert.deepEqual(l.map((x) => x.classList.contains("kq-gun-bugun")), [false, false, false, false, true, false, false]);
  }
  // ayın 1'i: ay adı 7 sütunda da görünür (kq-gun-ay--yeni)
  const y = kur({ hash: "#takvim&hafta=1", isler: [] }); await y.bekle();
  assert.deepEqual(gunler(y).map((x) => x.querySelector(".kq-gun-ay").className), ["kq-gun-ay", "kq-gun-ay", "kq-gun-ay", "kq-gun-ay", "kq-gun-ay kq-gun-ay--yeni", "kq-gun-ay", "kq-gun-ay"]);
});

/* ---------- 3 · + Ekle ---------- */
test("3 başlıkta '+ Ekle': aria-label görünen adla başlar (Label in Name); bugünden ileride; geçmiş günde yok; DOM sırası başlık → Ekle → kartlar (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ hash: "#takvim", isler: [gunIs(1, 0, "18:00"), gunIs(2, 1, "09:00")], en }); await k.bekle();
    const a = ekleA(k);
    assert.equal(a.length, 3, "bugün, yarın, pazar");
    for (const x of a) {
      const gorunen = x.textContent, ad = x.getAttribute("aria-label");
      assert.equal(gorunen, en ? "Add" : "Ekle");
      assert.ok(ad.startsWith(gorunen + ": "), ad);
      assert.equal(x.className, "btn btn-metin btn-kucuk kq-gune-ekle");
      assert.equal(x.children[0].getAttribute("aria-hidden"), "true", "artı ikonu süs");
      const li = x.closest("li.kq-gun");
      assert.deepEqual(cocukSinif(x.parentNode), ["kq-gun-ad", "btn btn-metin btn-kucuk kq-gune-ekle"], "başlık kabında, başlığın ardında");
      assert.equal(li.children[0].className, "kq-gun-bas", "kartlardan önce");
      assert.equal(x.getAttribute("data-odak-anahtar"), "ekle-" + /gun=([\d-]+)/.exec(x.getAttribute("href"))[1]);
    }
    assert.deepEqual(a.map((x) => x.getAttribute("aria-label")), en
      ? ["Add: Friday 25 December", "Add: Saturday 26 December", "Add: Sunday 27 December"]
      : ["Ekle: Cuma, 25 Aralık", "Ekle: Cumartesi, 26 Aralık", "Ekle: Pazar, 27 Aralık"]);
    assert.equal(a[0].getAttribute("href"), "#yeni&gun=2026-12-25");
    assert.equal(k.kok.querySelectorAll("a").filter((x) => /Bu güne ekle|Add to this day/.test(x.textContent)).length, 0, "eski bağlantı yok");
  }
});

/* ---------- 4 · boş hafta ---------- */
test("4 boş hafta: ck-durum 'Bu hafta plan yok' + cümle, günlerde 'Plan yok' yok, saat ipucu yok; dolu haftada boş gün 'Plan yok' (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ hash: "#takvim&hafta=2", isler: [gunIs(1, 0, "18:00")], en }); await k.bekle();
    const d = k.kok.querySelector(".kq-hafta-bos");
    assert.equal(d.className, "ck-durum kq-hafta-bos");
    assert.deepEqual(cocukSinif(d), ["ck-durum__ikon", "ck-durum__baslik", "ck-durum__metin"]);
    assert.equal(d.querySelector(".ck-durum__baslik").textContent, en ? "Nothing planned this week" : "Bu hafta plan yok");
    assert.equal(d.querySelector(".ck-durum__metin").textContent, en ? "To add one, use Add next to a day." : "Eklemek için bir günün yanındaki Ekle'yi kullan.");
    assert.equal(d.nextSibling.tagName, "OL", "takvimin hemen üstünde");
    assert.equal(k.kok.querySelector("ol.kq-hafta").className, "kq-hafta kq-hafta--bos");
    assert.equal(k.kok.querySelectorAll(".kq-bos-gun").length, 0);
    assert.equal(k.kok.querySelector(".kq-saat-ipucu"), null);
    assert.equal(ekleA(k).length, 7);
    // geçmiş boş hafta: Ekle yok, cümle de yok
    const g = kur({ hash: "#takvim&hafta=-3", isler: [], en }); await g.bekle();
    assert.deepEqual(cocukSinif(g.kok.querySelector(".kq-hafta-bos")), ["ck-durum__ikon", "ck-durum__baslik"]);
    assert.equal(ekleA(g).length, 0);
    // dolu hafta
    const t = kur({ hash: "#takvim", isler: [gunIs(1, 0, "18:00")], en }); await t.bekle();
    assert.equal(t.kok.querySelector(".kq-hafta-bos"), null);
    assert.equal(t.kok.querySelectorAll(".kq-bos-gun").length, 6);
    assert.equal(t.kok.querySelector(".kq-bos-gun").textContent, en ? "Nothing planned" : "Plan yok");
    const ip = t.kok.querySelectorAll(".kq-saat-ipucu");
    assert.equal(ip.length, 1, "takvimde de tek saat ipucu (ykux5 Sonraki iş 2)");
    assert.equal(ip[0].textContent, en ? "Times are in Istanbul time." : "Saatler İstanbul saatiyle.");
    assert.equal(ip[0].nextSibling.tagName, "OL", "takvimin hemen üstünde");
  }
});
test("4b saat ipucu takvimde: cihaz bölgesi farklıysa fark eklenir, saatler aynı (UTC, New York, Şanghay)", async () => {
  for (const [bolge, ofset, tr] of [["UTC", 0, " Senin saatin 3 saat geride."], ["America/New_York", -300, " Senin saatin 8 saat geride."], ["Asia/Shanghai", 480, " Senin saatin 5 saat ileride."]]) {
    const k = kur({ hash: "#takvim", isler: [gunIs(1, 0, "18:00")], cihaz: { bolge, ofset } }); await k.bekle();
    assert.equal(k.kok.querySelector(".kq-saat-ipucu").textContent, "Saatler İstanbul saatiyle." + tr);
    assert.equal(k.kok.querySelector(".kq-cip .kq-saat").textContent, "18:00");
  }
});

/* ---------- 5 · hafta çubuğu ---------- */
test("5 hafta çubuğu tek satır: ‹ ikon düğme · aralık · › ikon düğme; ad aria-label, aynı metin ipucunda; 'Bu haftaya dön' yalnız başka haftada (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ hash: "#takvim", isler: [], en }); await k.bekle();
    const bar = k.kok.querySelector(".kq-hafta-bar");
    assert.deepEqual(cocukSinif(bar), ["ck-ipucu-kap kq-hafta-ok-kap", "kq-hafta-orta", "ck-ipucu-kap kq-hafta-ok-kap"]);
    const ok = bar.querySelectorAll("a.kq-hafta-ok");
    assert.deepEqual(ok.map((a) => [a.getAttribute("aria-label"), a.textContent, a.getAttribute("href"), a.getAttribute("data-odak-anahtar")]), [
      [en ? "Previous week" : "Önceki hafta", "", "#takvim&hafta=-1", "hafta-onceki"], [en ? "Next week" : "Sonraki hafta", "", "#takvim&hafta=1", "hafta-sonraki"]]);
    for (const a of ok) {
      assert.equal(a.className, "btn btn-cizgi kq-hafta-ok");
      const ip = a.parentNode.querySelector(".ck-ipucu");
      assert.equal(ip.textContent, a.getAttribute("aria-label")); assert.equal(ip.getAttribute("role"), "tooltip");
      assert.equal(a.children[0].getAttribute("aria-hidden"), "true");
    }
    assert.deepEqual(cocukSinif(bar.children[1]), ["kq-hafta-ad"], "bu haftada dönüş düğmesi yok");
    const s = kur({ hash: "#takvim&hafta=1", isler: [], en }); await s.bekle();
    const orta = s.kok.querySelector(".kq-hafta-orta");
    assert.deepEqual(cocukSinif(orta), ["kq-hafta-ad", "btn btn-metin btn-kucuk kq-bu-hafta"], "aralığın altında");
    assert.deepEqual([orta.children[1].textContent, orta.children[1].getAttribute("href"), orta.children[1].getAttribute("data-odak-anahtar")], [en ? "Back to this week" : "Bu haftaya dön", "#takvim", "hafta-bu"]);
  }
});

/* ---------- 6 · oklarla gezinme ve tek duyuru ---------- */
test("6 oklarla gezinme: odak okta kalır, aralık bir kez duyurulur (boş haftada 'Bu hafta plan yok' ile); 'Bu hafta' ile odak başlığa, duyuru yok (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ hash: "#takvim", isler: [gunIs(1, 0, "18:00"), gunIs(2, 4, "09:00")], en }); await k.bekle();
    const ar = en ? ["28 December 2026\u00a0– 3 January 2027", "4–10 January 2027. Nothing planned this week."] : [AR_TR[1], "4–10 Ocak 2027. Bu hafta plan yok."];
    const ok = (ad) => k.kok.querySelector(`[data-odak-anahtar="hafta-${ad}"]`);
    const aralikDuyuru = () => k.duyuru.filter((m) => /20\d\d/.test(m));
    // iskelet (300 ms) sahte saatte hemen çizilir: odak hiçbir anda iskelet kabına ya da body'ye gitmez, hep › okunda
    const odaklar = [], f0 = Dugum.prototype.focus;
    Dugum.prototype.focus = function () { odaklar.push(this.getAttribute("data-odak-anahtar")); f0.call(this); };
    ok("sonraki").focus(); k.duyuru.length = 0; odaklar.length = 0;
    try { await k.git("#takvim&hafta=1"); } finally { Dugum.prototype.focus = f0; }
    assert.ok(k.duyuru.includes(en ? "Loading…" : "Yükleniyor…"), "iskelet çizildi");
    assert.ok(odaklar.length >= 1 && odaklar.every((x) => x === "hafta-sonraki"), JSON.stringify(odaklar));
    assert.equal(BELGE.aktif, ok("sonraki"), "odak › okunda");
    assert.deepEqual(aralikDuyuru(), [ar[0]], "tek duyuru");
    ok("sonraki").focus(); k.duyuru.length = 0;
    await k.git("#takvim&hafta=2");
    assert.equal(BELGE.aktif, ok("sonraki"));
    assert.deepEqual(aralikDuyuru(), [ar[1]]);
    ok("onceki").focus(); k.duyuru.length = 0;
    await k.git("#takvim&hafta=1");
    assert.equal(BELGE.aktif, ok("onceki"), "odak ‹ okunda");
    assert.deepEqual(aralikDuyuru(), [ar[0]]);
    // "Bu haftaya dön": düğme yeni haftada yok → odak h2'ye (h2 aralığı söyler), ayrıca duyuru yok
    k.kok.querySelector('[data-odak-anahtar="hafta-bu"]').focus(); k.duyuru.length = 0;
    await k.git("#takvim");
    assert.equal(BELGE.aktif, k.kok.querySelector("h2"));
    assert.deepEqual(aralikDuyuru(), []);
    // sekmeden ya da adres çubuğundan gelince de duyuru yok (odak çubukta değil)
    k.kok.querySelector(".kq-sekme").focus(); k.duyuru.length = 0;
    await k.git("#takvim&hafta=3");
    assert.deepEqual(aralikDuyuru(), []);
    assert.equal(k.kok.querySelector('[role="status"]'), null);
  }
});
test("6b gün başlığındaki Ekle'nin odak anahtarı: canlı yeniden çizimde odak aynı günün Ekle'sine döner", async () => {
  const k = kur({ hash: "#takvim", isler: [gunIs(1, 0, "12:00"), gunIs(2, 1, "09:00")] }); await k.bekle();
  const e = k.kok.querySelector('[data-odak-anahtar="ekle-2026-12-26"]'); e.focus();
  k.db.push(gunIs(3, 1, "10:00")); yayinla(k, 1);
  await k.ilerle(30000);
  assert.notEqual(k.kok.querySelector('[data-odak-anahtar="ekle-2026-12-26"]'), e, "yeniden çizildi");
  assert.equal(BELGE.aktif, k.kok.querySelector('[data-odak-anahtar="ekle-2026-12-26"]'));
  assert.equal(k.kok.querySelector('[role="status"]'), null);
});

test("6c yavaş ağ (inceleme 3): ok basışında başlık + çubuk yeni haftayla gerçek çizilir, iskelet yalnız gövde; odak okta; art arda basış sonraki haftaya geçer; tek aralık duyurusu", async () => {
  const k = kur({ hash: "#takvim", isler: [gunIs(1, 0, "18:00"), gunIs(2, 4, "09:00")], yavas: 1500 }); await k.bekle(); await k.ilerle(1500);
  const ok = (ad) => k.kok.querySelector(`[data-odak-anahtar="hafta-${ad}"]`);
  const aralikDuyuru = () => k.duyuru.filter((m) => /20\d\d/.test(m));
  assert.ok(ok("sonraki") && !k.kok.querySelector(".kq-yuk"), "ilk görünüm çizildi");
  ok("sonraki").focus(); k.duyuru.length = 0;
  await k.git("#takvim&hafta=1");
  const y1 = k.kok.querySelector(".kq-yuk");
  assert.ok(y1, "yanıt gelmedi, iskelet çizili"); assert.equal(y1.getAttribute("data-kq-hafta"), "1");
  assert.equal(y1.querySelector(".kq-hafta-bar"), null, "iskelette sahte çubuk yok");
  assert.equal(y1.querySelectorAll(".kq-isk-hafta").length, 1, "iskelet yalnız hafta gövdesi");
  assert.equal(k.kok.querySelectorAll("h2").length, 1);
  assert.equal(k.kok.querySelector(".kq-hafta-ad").textContent, AR_TR[1], "çubuk yeni haftada");
  assert.equal(BELGE.aktif, ok("sonraki")); assert.equal(ok("sonraki").getAttribute("href"), "#takvim&hafta=2");
  assert.deepEqual(aralikDuyuru(), [], "yükleme sırasında aralık duyurusu yok");
  // yükleme sürerken bir daha ›: çubuk 2. haftaya geçer, odak yine okta
  await k.git("#takvim&hafta=2");
  assert.equal(k.kok.querySelector(".kq-yuk").getAttribute("data-kq-hafta"), "2");
  assert.equal(k.kok.querySelector(".kq-hafta-ad").textContent, AR_TR[2]);
  assert.equal(BELGE.aktif, ok("sonraki")); assert.equal(ok("sonraki").getAttribute("href"), "#takvim&hafta=3");
  await k.ilerle(1500);
  assert.equal(k.kok.querySelector(".kq-yuk"), null, "yanıt geldi");
  assert.equal(k.kok.querySelector(".kq-hafta-ad").textContent, AR_TR[2], "eski yanıt yeni haftayı ezmez");
  assert.equal(BELGE.aktif, ok("sonraki"));
  assert.deepEqual(aralikDuyuru(), ["4–10 Ocak 2027. Bu hafta plan yok."], "tek aralık duyurusu");
  assert.equal(k.duyuru.filter((m) => m === "Yükleniyor…").length, 1, "art arda basışta 'Yükleniyor…' bir kez");
  // sekmeden takvime yavaş geçiş: eski tam iskelet (ykux10) aynen
  k.kok.querySelector(".kq-sekme").focus();
  await k.git("#liste"); await k.ilerle(1500);
  k.kok.querySelector('a.kq-sekme[href="#takvim"]').focus();
  await k.git("#takvim");
  const y2 = k.kok.querySelector(".kq-yuk");
  assert.equal(y2.getAttribute("data-kq-hafta"), null); assert.ok(y2.querySelector(".kq-hafta-bar"), "tam iskelet");
  await k.ilerle(1500);
});

/* ---------- 7 · kart ---------- */
test("7a kart: üst satır saat + kanal ikonu + meta (liste satırıyla aynı kaynak), özet, tek durum rozeti; tür/kaynak rozeti yok (TR + EN)", async () => {
  const isler = [
    gunIs(1, 0, "18:00", { body: "LinkedIn metni" }),
    gunIs(5, 1, "19:00", { platform: "youtube", media_url: "https://cdn.ornek.com/y.mp4", media_type: "video", kaynak: "aivideo", body: "YouTube Shorts" }),
    gunIs(4, 1, "11:00", { platform: "instagram", media_url: "https://cdn.ornek.com/s.jpg", platform_opts: { format: "story" }, body: "" }),
    is(6, "onay_bekliyor", { run_at: Z(gun(2, "10:00")), body: "Onay bekleyen" }),
  ];
  for (const en of [false, true]) {
    const k = kur({ hash: "#takvim", isler, en }); await k.bekle();
    const kart = (id) => k.kok.querySelector(`a.kq-cip[href="#is=${id}"]`);
    for (const id of [1, 5, 4, 6]) {
      const a = kart(id);
      assert.deepEqual(cocukSinif(a), ["kq-cip-ust", "kq-ozet", a.children[2].className]);
      assert.ok(a.children[2].hasAttribute("data-durum"), "son öğe durum rozeti");
      assert.equal(a.querySelectorAll(".rozet").length, 1, "tek rozet");
      assert.deepEqual(cocukSinif(a.children[0]), ["kq-saat", "ck-ikon rw-i kq-kanal-ikon", "kq-cip-meta"]);
      assert.equal(a.querySelector(".kq-kanal"), null, "eski kanal şekli yok");
    }
    assert.equal(kart(5).querySelector(".kq-cip-meta").textContent, "YouTube · Video · AI Video");
    // liste satırıyla aynı bölünmez parçalar (7 sütunda satır yalnız parçalar arasında kırılır)
    assert.deepEqual(metinler(kart(5), ".kq-cip-meta>.kq-meta-p"), ["YouTube ·", "Video ·", "AI Video"]);
    assert.equal(kart(5).children[0].children[1].getAttribute("data-kanal"), "youtube");
    assert.equal(kart(4).querySelector(".kq-cip-meta").textContent, en ? "Instagram · Story" : "Instagram · Hikâye");
    assert.equal(kart(4).querySelector(".kq-ozet").textContent, en ? "Story (no text)" : "Hikâye (metinsiz)");
    assert.equal(kart(6).querySelector(".rozet").textContent, en ? "Awaiting approval" : "Onay bekliyor");
    // bağlantının adı: saat, kanal + tür, özet, durum
    assert.equal(kart(1).textContent, "18:00" + "LinkedIn" + "LinkedIn metni" + (en ? "Scheduled" : "Planlandı"));
  }
});
test("7b canlı tazeleme (ykux5) yeni kartta: yayınlanınca kart yerinde, ikon ve meta kalır, tek rozet, tek duyuru, canlı bölge yok", async () => {
  const k = kur({ hash: "#takvim", isler: [is(1, "planlandi", { dk: -1 }), gunIs(2, 1, "09:00")] }); await k.bekle();
  const a = k.kok.querySelector('a.kq-cip[href="#is=1"]'); a.focus();
  yayinla(k, 1); await k.ilerle(30000);
  assert.equal(k.kok.querySelector('a.kq-cip[href="#is=1"]'), a, "aynı öğe");
  assert.equal(BELGE.aktif, a);
  assert.equal(rozet(a), "Yayınlandı");
  assert.equal(a.querySelectorAll(".rozet").length, 1);
  assert.ok(a.querySelector(".kq-kanal-ikon")); assert.equal(a.querySelector(".kq-cip-meta").textContent, "LinkedIn");
  assert.deepEqual(k.duyuru, ["LinkedIn gönderisi yayınlandı."]);
  assert.equal(k.kok.querySelector('[role="status"]'), null);
});

/* ---------- 8 · kaynak ---------- */
test("8 kaynak: CSS (başlık nowrap + eş boy, --ink daire, amber yok, Ekle başlıkta, rozet sarar, 3 satır özet, 44 px ajanda satırı, forced-colors), iskelet, ?v", () => {
  const i = KC.indexOf("/* ---------- 8 · Takvim (ykux12"), j = KC.indexOf("/* ---------- 9 · Boş kuyruk");
  assert.ok(i > 0 && j > i);
  const blok = KC.slice(i, j);
  assert.doesNotMatch(blok.replace(/\/\*[^]*?\*\//g, ""), /accent|amber|#[0-9a-f]{3,8}\b|!important|z-index|box-shadow/i, "takvimde amber ve gölge işareti yok");
  assert.match(blok, /\.kq-gun-ad\{grid-column:1;display:flex;[^}]*white-space:nowrap;/, "başlık tek satır");
  assert.match(blok, /\.kq-gun\{display:grid;grid-template-columns:minmax\(5\.5rem,auto\) minmax\(0,1fr\) auto;grid-template-rows:minmax\(var\(--dokunma\),auto\);/, "ajanda satırı 44 px; 'Plan yok' sütunu satırlar arasında aynı hizada");
  // 7 sütunda meta görünür (yalnız okunur değil), kendi satırında, kesilmeden
  assert.match(blok, /  \.kq-cip-ust\{flex-wrap:wrap;row-gap:var\(--s0\)\}\n  \.kq-cip-meta\{flex:1 1 100%;overflow:visible;text-overflow:clip;white-space:normal\}/);
  assert.doesNotMatch(blok, /\.kq-cip-meta\{position:absolute/, "meta gizlenmez");
  assert.match(blok, /\.kq-gun-bugun \.kq-gun-no\{min-inline-size:var\(--s6\);background:var\(--ink\);color:var\(--bg\)\}/, "bugün --ink dairesi");
  assert.match(blok, /  \.kq-gun-bas\{display:flex;[^}]*min-height:var\(--s9\);/, "7 sütunda başlıklar eş boy");
  assert.match(blok, /\.kq-cip \.rozet\{max-inline-size:100%;height:auto;[^}]*white-space:normal;/, "rozet kartta sarar (EN taşma yok)");
  assert.match(blok, /\.kq-cip \.kq-ozet\{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;/);
  assert.match(blok, /\.kq-hafta-bar\{display:grid;grid-template-columns:auto minmax\(0,18rem\) auto;/, "oklar haftadan haftaya oynamaz");
  assert.match(blok, /@media \(forced-colors:active\)\{\.kq-gun-bugun \.kq-gun-no\{forced-color-adjust:none;background:CanvasText;color:Canvas\}\}/);
  assert.doesNotMatch(KC, /\.kq-gun-bugun\{box-shadow/, "amber bugün çizgisi kalktı");
  assert.doesNotMatch(KC, /\.rozet\.kq-ai|\.kq-gun-ad>\.rozet/);
  assert.match(KC, /@media \(max-width:768px\)\{[^]*?\.kq-hafta-bar\{grid-template-columns:auto minmax\(0,1fr\) auto\}/, "dar ekranda tam genişlik, tek satır");
  assert.match(KC, /@media \(max-width:1079px\)\{\.kq-isk-hafta>\.kq-gun:nth-child\(n\+4\)\{display:none\}\}/, "ykux10 iskelet 390'da 3 gün");
  // iskelet gerçek görünümün ölçüsünde: tek satır çubuk (iki kare ok + aralık), gün başlık kabı
  const isk = kes(K, "function iskelet(");
  assert.match(isk, /h\('div', \{ class: 'kq-hafta-bar' \}, \[isk\('kq-isk-ok'\), h\('div', \{ class: 'kq-hafta-orta' \}, isk\('ck-iskelet--metin kq-isk-aralik'\)\), isk\('kq-isk-ok'\)\]\)/);
  assert.match(isk, /h\('div', \{ class: 'kq-gun-bas' \}, h\('div', \{ class: 'kq-gun-ad' \}/);
  for (const f of ["takvimGoster", "cip", "haftaOk", "yolIkon", "haftaAraligi"]) assert.doesNotMatch(kes(K, "function " + f + "("), /innerHTML|insertAdjacentHTML|\.style\b|style:/, f);
  assert.doesNotMatch(K, /kilitliMi|Viral/);
  for (const [d, h] of Object.entries(SAYFA)) {
    assert.equal(h.split('/assets/studyo-kuyruk.js?v=f50"').length - 1, 1, d);
    assert.equal(h.split('/assets/studyo-kuyruk.css?v=f45"').length - 1, 1, d);
    assert.doesNotMatch(h, /studyo-kuyruk\.js\?v=f43"|studyo-kuyruk\.css\?v=f40"/, d);
    assert.equal(h.split('/assets/studyo-kuyruk-ornek.js?v=f7"').length - 1, 1, d + " örnek dosyası değişmedi");
  }
});
