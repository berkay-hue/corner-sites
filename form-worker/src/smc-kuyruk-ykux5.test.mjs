// node --test src/smc-kuyruk-ykux5.test.mjs — Yayın kuyruğu ykux5: liste canlı, yayınlanan yerinde, saat ipucu (YOL ykux5, §2-O4/O9,
// D-5.2, D-5.3, D-5.4, G-1.5, G-1.6, Y-1; B4 a).
// Gerçek studyo-kuyruk.js küçük bir DOM saplaması ve SAHTE SAATLE vm'de; /publish/jobs sahte (liste her istekte db'nin o anki hâli).
// 1) Canlı liste: geçişte iş varsa 30 sn'de bir GET /publish/jobs; yayınlanan iş satırı yerinde değişir (öteki satırlar aynı öğe),
//    bugünün grubunda kalır, soluk + "Yayınlandı", odak yerinde, tek duyuru "LinkedIn gönderisi yayınlandı."; Planlananlar adedi düşer.
//    Bölüm değişirse (başarısız → İlgini bekleyenler) sessiz yeniden çizim, odak aynı işe; terminalde istek durur; gizli sekmede 0
//    istek, görünür olunca tek okuma; iş başına 10 dk pencere; uzak işte saatin 1 dk öncesine kadar istek yok; hata sessiz; takvim kartı
//    yerinde; birden çok bitiş tek duyuru; açılır bölüm ve kaldırma notu yerinde kalır.
// 2) Saf kurallar: listeGecikme (30 sn, uzak zamanlayıcı, pencere anahtarı iş + etkin saat), tazeleGecikme ayrıntıda 20 sn (değişmedi).
// 3) Liste düzeni: son 24 saatte yayınlanan gün grubunda (updated_at), eskisi "Yayınlanan ve iptal edilenler"de; 14 günden ötesi
//    "Sonraki haftalar (N)" kapalı (yakında iş yoksa açık); LIST_LIMIT ipucu; tek saat ipucu.
// 4) Saat dilimi matrisi (İstanbul, UTC, New York, Şanghay + Kalküta): satır saatleri aynı; fark satırı yalnız İstanbul dışında (TR + EN).
// 5) Kaynak: rota liste tazelemesini durdurur, görünürlük dinleyicileri, CSS bloğu, satır içi stil / HTML dizesi yok, LIST_LIMIT
//    publish.js ile aynı, ?v.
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
function kur({ hash = "#liste", isler = [], en = false, cihaz = { bolge: "Europe/Istanbul", ofset: 180 }, yanitBoz = null, ckKesik = false } = {}) {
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
    fetch: (u, o) => { const [st, g] = yanit(o.method, u.replace("https://api.ornek.test", "")); return Promise.resolve({ status: st, ok: st < 400, text: () => Promise.resolve(JSON.stringify(g)) }); },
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
// tas2-kuyruk: sıradaki gönderi listede satır değil, sahnede kart (a.tq-kart); aynı data-kq-is kabı ve odak anahtarı
const satirA = (k, id) => k.kok.querySelector(`a.kq-satir[href="#is=${id}"]`) || k.kok.querySelector(`a.tq-kart[href="#is=${id}"]`);
const rozet = (a) => a && a.querySelector(".rozet[data-durum]").textContent;
const metinler = (kap, sec) => kap.querySelectorAll(sec).map((x) => x.textContent);
const yayinla = (k, id, ek = {}) => Object.assign(k.db.find((x) => x.id === id), { state: "yayinlandi", updated_at: Z(k.simdi()), remote_id: "urn:li:share:1", ...ek });
// Bugün 12:00 (İstanbul): canlı iş saatinde (Sırada), planlı iş akşam, yarın, onay bekleyen, uzak iş
const temel = () => [
  is(1, "planlandi", { dk: -1, body: "Öğlen duyurusu" }), is(2, "planlandi", { dk: 360, platform: "instagram", media_url: "https://cdn.ornek.com/a.jpg" }), is(3, "planlandi", { dk: 1500 }),
  is(4, "onay_bekliyor", { dk: 2000 }), is(5, "planlandi", { dk: 60 * 24 * 20 }),
];

/* ---------- 1 · canlı liste ---------- */
// tas2-kuyruk: yayınlanan iş sahneden panele ("Yeni yayınlananlar") geçer, sıradaki gönderi bir sonraki işe ilerler; yeniden çizim sessiz
test("1a liste: iş yayınlanınca ≤ 35 sn'de panele geçer, sıradaki ilerler, odak aynı işte, tek duyuru (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ isler: temel(), en, ckKesik: true }); await k.bekle();
    assert.equal(k.listeIstek(), 1, "ilk yükleme");
    assert.equal(rozet(satirA(k, 1)), en ? "Queued" : "Sırada");
    const odak = satirA(k, 3); odak.focus();
    assert.ok(satirA(k, 1).classList.contains("tq-kart"), "sıradaki gönderi sahnede");
    assert.equal(k.kok.querySelector("#kq-plan-b .kq-bolum-say").textContent, "3", "sıradaki sayılmaz (altta tekrar yok)");
    await k.ilerle(5000);
    yayinla(k, 1); // sunucu işi 5. saniyede yayınladı
    await k.ilerle(24999);
    assert.equal(k.listeIstek(), 1, "30 sn dolmadan istek yok");
    assert.equal(rozet(satirA(k, 1)), en ? "Queued" : "Sırada");
    await k.ilerle(1);
    assert.equal(k.listeIstek(), 2, "30. saniyede tek sessiz okuma");
    const a = satirA(k, 1);
    assert.equal(rozet(a), en ? "Published" : "Yayınlandı", "satır değişti (≤ 35 sn)");
    assert.equal(k.kok.querySelectorAll('a[href="#is=1"]').length, 1);
    assert.ok(a.parentNode.classList.contains("kq-satir-yayinda"), "soluk satır");
    assert.equal(a.closest("details"), null, "kapalı bölüme inmedi");
    assert.equal(a.closest("section.kq-bolum").getAttribute("aria-labelledby"), "kq-yeni-b", "panelde Yeni yayınlananlar");
    assert.ok(satirA(k, 2).classList.contains("tq-kart"), "sıradaki bir sonraki işe geçti");
    assert.match(k.kok.querySelector("#kq-sira-b").textContent, en ? /^Next post: Today 18:00$/ : /^Sıradaki gönderi: Bugün 18:00$/, "özet bayat kalmadı");
    assert.equal(BELGE.aktif, satirA(k, 3), "odak aynı işte");
    assert.equal(BELGE.aktif.getAttribute("href"), odak.getAttribute("href"));
    assert.equal(k.kok.querySelector("#kq-plan-b .kq-bolum-say").textContent, "2", "açık iş adedi düştü");
    assert.deepEqual(k.duyuru, [en ? "LinkedIn post published." : "LinkedIn gönderisi yayınlandı."], "tek duyuru");
    // terminal: geçişte iş kalmadı → istek durur (iş 2 akşam: saatinin 1 dk öncesine kadar istek yok)
    await k.ilerle(5 * 60000);
    assert.equal(k.listeIstek(), 2, "geçişte iş yok: istek yok");
    assert.deepEqual(k.duyuru.length, 1, "imza aynı: yeni duyuru yok");
  }
});

test("1b odak değişen satırdaysa aynı bağlantı kalır (yeniden odak yok); yalnız imza değişince DOM'a dokunulmaz; açılır bölüm ve kaldırma notu yerinde", async () => {
  // tas2-kuyruk: yerinde değişim aynı bölümde kalan durum değişimidir (Sırada → Yayınlanıyor); sahnedeki kart ve listedeki satır aynı kural
  for (const sahnede of [true, false]) {
  const k = kur({ isler: [is(1, "planlandi", { dk: -1, platform: "instagram" }), ...(sahnede ? [] : [is(7, "planlandi", { dk: -3 })]), ...temel().slice(1), is(9, "yayinlandi", { dk: -4000, upd: -3990 })] }); await k.bekle();
  const a0 = satirA(k, 1), kap0 = a0.parentNode;
  assert.equal(a0.classList.contains("tq-kart"), sahnede);
  a0.focus();
  k.kok.querySelector('details[data-kq-bolum="bitti"]').setAttribute("open", "");
  // yalnız imza (updated_at, attempts) değişir: görünen aynı → satırın çocukları bile aynı öğe
  const cocuk0 = a0.children[0];
  Object.assign(k.db[0], { updated_at: Z(dk(0)), attempts: 1 });
  let odakSay = 0; const odakAsil = Dugum.prototype.focus; Dugum.prototype.focus = function () { odakSay++; return odakAsil.call(this); };
  await k.ilerle(30000);
  assert.equal(k.listeIstek(), 2);
  assert.equal(a0.children[0], cocuk0, "yalnız imza: DOM'a dokunulmadı");
  const baslik0 = k.kok.querySelector("#kq-sira-b");
  Object.assign(k.db[0], { last_error: "ig_in_progress", updated_at: Z(dk(1)) }); await k.ilerle(30000);
  Dugum.prototype.focus = odakAsil;
  assert.equal(k.kok.querySelector("#kq-sira-b"), baslik0, "görünüm yeniden çizilmedi");
  assert.equal(satirA(k, 1), a0, "aynı bağlantı öğesi");
  assert.equal(a0.parentNode, kap0, "aynı satır kabı");
  assert.equal(BELGE.aktif, a0, "odak aynı öğede");
  assert.equal(odakSay, 0, "yeniden odak verilmedi (ekran okuyucu satırı yeniden okumaz)");
  assert.equal(rozet(BELGE.aktif), "Yayınlanıyor");
  assert.deepEqual(k.duyuru, [], "ara durum duyurulmaz");
  assert.equal(k.kok.querySelector('details[data-kq-bolum="bitti"]').getAttribute("open"), "", "kullanıcının açtığı bölüm açık");
  }
  // ykux4 kaldırma notu: listede sessiz yeniden çizimde aynı öğe olarak kalır, odak notta kalır
  const n = kur({ hash: "#is=8", isler: [is(1, "planlandi", { dk: -1 }), is(8, "basarisiz", { dk: -200, upd: -190, last_error: "li_forbidden" })] }); await n.bekle();
  const tik = (m) => n.kok.querySelectorAll("button").find((b) => b.textContent === m && !b.closest("[hidden]")).click();
  tik("Kuyruktan kaldır"); tik("Kaldır"); await n.bekle();
  const not = n.kok.querySelector(".kq-liste-not");
  assert.equal(BELGE.aktif, not, "not odakta (ykux4)");
  assert.match(n.duyuru.join("|"), /Kuyruktan kaldırıldı\./);
  assert.equal(n.kok.querySelector('details[data-kq-bolum="bitti"]').getAttribute("open"), "", "not bölümü gösterir");
  Object.assign(n.db[0], { state: "basarisiz", last_error: "li_forbidden", updated_at: Z(dk(1)) }); // bölüm değişir → yeniden çizim
  await n.ilerle(30000);
  assert.equal(n.kok.querySelector(".kq-liste-not"), not, "not aynı öğe");
  assert.equal(BELGE.aktif, not, "odak notta");
  assert.equal(n.kok.querySelector('details[data-kq-bolum="bitti"]').getAttribute("open"), "", "bölüm açık kaldı");
  assert.equal(n.duyuru[n.duyuru.length - 1], "LinkedIn gönderisi yayınlanamadı.");
});

test("1c bölüm değişirse (başarısız → İlgini bekleyenler) sessiz yeniden çizim: odak aynı işe, duyuru 'yayınlanamadı', sayfa odağı başlığa kaçmaz", async () => {
  const k = kur({ isler: temel() }); await k.bekle();
  satirA(k, 1).focus();
  Object.assign(k.db[0], { state: "basarisiz", last_error: "li_forbidden", attempts: 1, updated_at: Z(dk(1)) });
  await k.ilerle(30000);
  const a = satirA(k, 1);
  assert.equal(a.closest("section.kq-bolum").getAttribute("aria-labelledby"), "kq-dikkat-b", "İlgini bekleyenler'e taşındı");
  assert.equal(k.kok.querySelectorAll('a[href="#is=1"]').length, 1);
  assert.equal(BELGE.aktif, a, "odak aynı işin yeni satırında");
  assert.deepEqual(metinler(k.kok, "section.kq-bolum > h2"), ["Ardından 2", "İlgini bekleyenler 2"]);
  assert.deepEqual(k.duyuru, ["LinkedIn gönderisi yayınlanamadı."]);
  assert.equal(k.kok.getAttribute("aria-busy"), null);
  // kapalı bölüme inen işte odak bölüm özetine
  const k2 = kur({ isler: [is(7, "planlandi", { dk: -2 }), is(8, "planlandi", { dk: 120 })] }); await k2.bekle();
  satirA(k2, 7).focus();
  Object.assign(k2.db[0], { state: "iptal", updated_at: Z(dk(1)) });
  await k2.ilerle(30000);
  assert.equal(BELGE.aktif, k2.kok.querySelector('details[data-kq-bolum="bitti"] > summary'), "kapalı bölümün özeti");
  assert.deepEqual(k2.duyuru, [], "iptal kullanıcının işi: duyuru yok");
});

test("1c2 anahtarsız öğede odak yerinde: sekme, bölüm başlığı, Gönderi ekle (liste ve takvim); takvimde canlı bölge yeniden eklenmez", async () => {
  const durum = (k, id, ek) => Object.assign(k.db.find((x) => x.id === id), { updated_at: Z(dk(1)), ...ek });
  // liste: odak Takvim sekmesinde, iş İlgini bekleyenler'e taşınır
  const k = kur({ isler: temel() }); await k.bekle();
  const sekme = () => k.kok.querySelector('a.kq-sekme[href="#takvim"]');
  const s0 = sekme(); s0.focus();
  durum(k, 1, { state: "basarisiz", last_error: "li_forbidden" });
  await k.ilerle(30000);
  assert.notEqual(sekme(), s0, "yeniden çizildi");
  assert.equal(BELGE.aktif, sekme(), "odak Takvim sekmesinde kaldı");
  // liste: odak Ardından başlığında, panelde İlgini bekleyenler büyür
  const p = kur({ isler: temel() }); await p.bekle();
  p.kok.querySelector("#kq-plan-b").focus();
  durum(p, 1, { state: "basarisiz", last_error: "li_forbidden" });
  await p.ilerle(30000);
  assert.equal(BELGE.aktif, p.kok.querySelector("#kq-plan-b"), "odak Ardından başlığında");
  assert.equal(BELGE.aktif.textContent, "Ardından 2");
  // takvim: odak Gönderi ekle'de, başka sekmeden iş eklendi
  const t = kur({ hash: "#takvim", isler: temel() }); await t.bekle();
  const ekle = () => t.kok.querySelectorAll("a").find((a) => a.textContent === "Gönderi ekle");
  const e0 = ekle(); e0.focus();
  // ykux12 (G-2.5): hafta aralığında canlı bölge hiç yok (h2 aralığı söyler; oklarda tek duyuru)
  assert.equal(t.kok.querySelector("[role=\"status\"]"), null, "ilk çizimde de canlı bölge yok");
  t.db.push(is(6, "planlandi", { dk: 30 })); yayinla(t, 1);
  await t.ilerle(30000);
  assert.notEqual(ekle(), e0, "yeniden çizildi");
  assert.equal(BELGE.aktif, ekle(), "odak Gönderi ekle'de kaldı");
  assert.equal(t.kok.querySelector("[role=\"status\"]"), null, "sessiz çizimde canlı bölge eklenmedi");
  assert.deepEqual(t.duyuru, ["LinkedIn gönderisi yayınlandı."]);
  // takvim: odak Haftalık takvim başlığında (id ve bağlantı yok: etiket + metin)
  const b = kur({ hash: "#takvim", isler: temel() }); await b.bekle();
  b.kok.querySelector("h2").focus();
  b.db.push(is(6, "planlandi", { dk: 30 }));
  await b.ilerle(30000);
  assert.equal(BELGE.aktif, b.kok.querySelector("h2"));
  assert.equal(BELGE.aktif.textContent, "Haftalık takvim, 21–27 Aralık 2026");
});

test("1d gizli sekmede 0 istek; görünür olunca tek okuma; rota değişince liste tazelemesi biter", async () => {
  const k = kur({ isler: temel() }); await k.bekle();
  await k.gorunurluk(true);
  await k.ilerle(5 * 60000);
  assert.equal(k.listeIstek(), 1, "gizli: 0 istek");
  yayinla(k, 1);
  await k.gorunurluk(false);
  assert.equal(k.listeIstek(), 2, "dönüşte tek okuma");
  assert.equal(rozet(satirA(k, 1)), "Yayınlandı");
  assert.deepEqual(k.duyuru, ["LinkedIn gönderisi yayınlandı."]);
  // sayfa değişince (ayrıntı) liste isteği yok
  const k2 = kur({ isler: temel() }); await k2.bekle();
  await k2.git("#is=4");
  await k2.ilerle(5 * 60000);
  assert.equal(k2.listeIstek(), 1, "ayrıntıda liste okunmaz");
});

test("1e pencere iş başına 10 dk; uzak işte saatin 1 dk öncesine kadar istek yok; hata sessiz; birden çok bitiş tek duyuru", async () => {
  // saati geçmiş ama yayınlanmayan iş: 10 dk boyunca 30 sn'de bir, sonra durur
  const k = kur({ isler: [is(1, "planlandi", { dk: -30 })] }); await k.bekle();
  await k.ilerle(30 * 60000);
  assert.equal(k.listeIstek(), 1 + 21, "10 dk boyunca 30 sn'de bir (ilk ve son dahil 21 okuma), sonra durur");
  // takılı iş: sekme dönüşünde tek okuma, yeni 10 dk pencere yok
  await k.gorunurluk(true); await k.gorunurluk(false);
  assert.equal(k.listeIstek(), 1 + 21 + 1, "dönüşte tek okuma");
  await k.ilerle(10 * 60000);
  assert.equal(k.listeIstek(), 1 + 21 + 1, "pencere yenilenmedi");
  // tavan pencere başına: 80 dk boyunca art arda geçişe giren işler izlenmeye devam eder (görünüm başına 120'de durmaz)
  const ard = kur({ isler: Array.from({ length: 8 }, (_, i) => is(20 + i, "planlandi", { dk: 10 * (i + 1) })) }); await ard.bekle();
  await ard.ilerle(85 * 60000);
  assert.ok(ard.listeIstek() > 121, "sonradan geçişe giren iş yine okunur: " + ard.listeIstek());
  // uzak iş: saatin 1 dk öncesine tek zamanlayıcı, sonra 30 sn'de bir
  const u = kur({ isler: [is(2, "planlandi", { dk: 120 })] }); await u.bekle();
  await u.ilerle(118 * 60000);
  assert.equal(u.listeIstek(), 1, "saatinden 2 dk önce: istek yok");
  await u.ilerle(60000 + 1);
  assert.equal(u.listeIstek(), 2, "saatinin 1 dk öncesinde ilk okuma");
  assert.equal(rozet(satirA(u, 2)), "Planlandı");
  await u.ilerle(60000);
  assert.equal(rozet(satirA(u, 2)), "Sırada", "saat gelince rozet yerinde (istek beklemeden)");
  // hata sessiz: sayfa bozulmaz, sonraki tur yine okur
  let boz = false;
  const h = kur({ isler: temel(), yanitBoz: () => boz }); await h.bekle();
  boz = true; await h.ilerle(30000);
  assert.equal(h.listeIstek(), 2); assert.ok(satirA(h, 1), "liste yerinde"); assert.equal(h.kok.querySelector(".kq-durum-kutu"), null, "hata sayfası yok");
  assert.deepEqual(h.duyuru, []);
  boz = false; yayinla(h, 1); await h.ilerle(30000);
  assert.equal(rozet(satirA(h, 1)), "Yayınlandı");
  // iki iş aynı turda biter: tek duyuru
  const c = kur({ isler: [is(1, "planlandi", { dk: -1 }), is(2, "planlandi", { dk: -2, platform: "instagram", last_error: "ig_in_progress" })] }); await c.bekle();
  yayinla(c, 1); Object.assign(c.db[1], { state: "kontrol", last_error: "lease_expired", updated_at: Z(dk(1)) });
  await c.ilerle(30000);
  assert.deepEqual(c.duyuru, ["2 gönderinin durumu değişti."]);
  const t = kur({ isler: [is(2, "planlandi", { dk: -2, platform: "instagram", last_error: "ig_in_progress" })], en: true }); await t.bekle();
  Object.assign(t.db[0], { state: "kontrol", last_error: "lease_expired", updated_at: Z(dk(1)) });
  await t.ilerle(30000);
  assert.deepEqual(t.duyuru, ["The result of the Instagram post is unclear; please check."]);
});

test("1f takvim: kart yerinde değişir, odak yerinde, tek duyuru; hafta görünümü korunur", async () => {
  const k = kur({ hash: "#takvim", isler: temel() }); await k.bekle();
  const kart = (id) => k.kok.querySelector(`a.kq-cip[href="#is=${id}"]`);
  const diger = kart(2); diger.focus();
  yayinla(k, 1); await k.ilerle(30000);
  assert.equal(k.listeIstek(), 2);
  assert.equal(rozet(kart(1)), "Yayınlandı");
  assert.equal(kart(2), diger, "öteki kart aynı öğe");
  assert.equal(BELGE.aktif, diger);
  assert.deepEqual(k.duyuru, ["LinkedIn gönderisi yayınlandı."]);
  assert.ok(k.kok.querySelector(".kq-hafta"), "takvim görünümü");
  await k.ilerle(5 * 60000);
  assert.equal(k.listeIstek(), 2, "geçişte iş yok: istek yok");
  // bu arada başka sekmeden iş eklendiyse: sessiz yeniden çizim, odak aynı işin yeni kartına, hafta aynı
  const y = kur({ hash: "#takvim&hafta=0", isler: temel() }); await y.bekle();
  const kart2 = (id) => y.kok.querySelector(`a.kq-cip[href="#is=${id}"]`);
  const once = kart2(2); once.focus();
  y.db.push(is(6, "planlandi", { dk: 30 })); yayinla(y, 1);
  await y.ilerle(30000);
  assert.notEqual(kart2(2), once, "yeniden çizildi");
  assert.equal(BELGE.aktif, kart2(2), "odak aynı işin kartında");
  assert.ok(kart2(6), "yeni iş görünür");
  assert.deepEqual(y.duyuru, ["LinkedIn gönderisi yayınlandı."]);
});

/* ---------- 2 · saf kurallar ---------- */
test("2 listeGecikme: geçişte 30 sn, uzakta saatin 1 dk öncesi, pencere iş + etkin saat; ayrıntı 20 sn aynen", () => {
  const ad = ["msAl", "isleniyor", "gorunenDurum", "hedefMs", "gecisteMi", "tazeleGecikme", "saatSiniri", "pencereAnahtar", "yayinAni", "yeniYayinMi", "listeGecikme"];
  const kod = "function L(tr, en) { return tr; }\nvar TZ = 3 * 3600000, GUN_MS = 86400000;\n" + ["ISLEME_KOD", "DURUM_AD", "GORUNEN_AD", "DURUM_TON", "DK_MS", "TAZE_MS", "LISTE_MS"].map((v) => new RegExp("var " + v + " = (\\{[\\s\\S]*?\\}|[^;]*);").exec(K)[0]).join("\n") +
    "\nvar TAZE_SURE = 10 * DK_MS, TAZE_N = 30, ZAMAN_TAVAN = 2147483647;\n" + ad.map((a) => kes(K, "function " + a + "(")).join("\n") + "\nthis.f = { " + ad.join(", ") + " };";
  const c = {}; vm.runInNewContext(kod, c); const f = c.f;
  const j = (ek) => is(1, "planlandi", ek);
  assert.equal(f.tazeleGecikme(j({ dk: -1 }), AN0, 0, 0), 20000, "ayrıntı aralığı değişmedi");
  assert.equal(f.tazeleGecikme(j({ dk: -1 }), AN0, 0, 0, 30000), 30000);
  const G = (isler, bas = {}) => f.listeGecikme(isler, AN0, bas);
  assert.equal(G([j({ dk: -1 }), j({ dk: 120 })]).ms, 30000);
  assert.equal(G([is(1, "planlandi", { dk: 120 }), is(2, "planlandi", { dk: 60 })]).ms, 59 * 60000, "en yakın saatin 1 dk öncesi");
  assert.equal(G([is(1, "yayinlandi", { dk: -1 }), is(2, "iptal"), is(3, "taslak", { run_at: null })]).ms, -1, "terminal / taslak: yok");
  assert.equal(G([is(1, "yayinlaniyor")]).ms, 30000);
  assert.equal(G([is(1, "planlandi", { dk: -3, last_error: "ig_in_progress" })]).ms, 30000);
  const k1 = f.pencereAnahtar(j({ dk: -30 }));
  assert.equal(G([j({ dk: -30 })], { [k1]: AN0 - 600000 }).ms, -1, "pencere doldu");
  assert.equal(G([j({ dk: -30 })], { [k1]: AN0 - 599999 }).ms, 30000);
  assert.notEqual(f.pencereAnahtar(j({ dk: -30, attempts: 1, last_error: "error", next_try_at: Z(dk(5)) })), k1, "yeniden deneme saati yeni pencere");
  assert.equal(G([j({ dk: 30 })]).sn, 30 * 60000, "Planlandı → Sırada anı (istek yok)");
  const y24 = G([is(1, "yayinlandi", { dk: -1500, upd: -1400 })]);
  assert.equal(y24.ms, -1, "yayınlanan: istek yok"); assert.equal(y24.sn, 40 * 60000, "yayınlananın 24 saat sınırı");
  assert.equal(G([is(1, "yayinlandi", { dk: -1500, upd: -1400 }), j({ dk: 30 })]).sn, 30 * 60000, "en yakın sınır");
  assert.match(K, /var LISTE_MS = 30000, LISTE_N = 120/);
});

/* ---------- 3 · liste düzeni ---------- */
test("3a son 24 saatte yayınlanan panelde 'Yeni yayınlananlar'da (tas2-kuyruk; önce gün grubundaydı; soluk + Yayınlandı); eskisi 'Yayınlanan ve iptal edilenler'de (yayın anı updated_at)", async () => {
  for (const en of [false, true]) {
    const k = kur({ en, isler: [is(1, "planlandi", { dk: 120 }), is(6, "planlandi", { dk: 90 }), is(2, "yayinlandi", { dk: -180, upd: -175 }), is(3, "yayinlandi", { dk: -1500, upd: -1441 }),
      is(4, "yayinlandi", { dk: -3000, upd: -60 }), is(5, "iptal", { dk: -100, upd: -90 })] }); await k.bekle();
    const yer = (id) => { const a = satirA(k, id); const d = a.closest("details"); return d ? d.getAttribute("data-kq-bolum") : a.closest("section.kq-bolum").getAttribute("aria-labelledby"); };
    assert.deepEqual([1, 2, 3, 4, 5].map(yer), ["kq-plan-b", "kq-yeni-b", "bitti", "kq-yeni-b", "bitti"], "24 saat sınırı updated_at ile; iptal hep aşağıda");
    assert.ok(satirA(k, 2).parentNode.classList.contains("kq-satir-yayinda"));
    assert.ok(!satirA(k, 1).parentNode.classList.contains("kq-satir-yayinda"));
    assert.equal(rozet(satirA(k, 2)), en ? "Published" : "Yayınlandı");
    assert.equal(satirA(k, 2).querySelector(".kq-saat").textContent, en ? "25 Dec, 09:00" : "25 Ara 09:00", "panel satırında tarih + saat");
    assert.deepEqual(metinler(k.kok, "section.kq-bolum > h2"), en ? ["After that 1", "Just published 2"] : ["Ardından 1", "Yeni yayınlananlar 2"], "adet açık işleri sayar, sıradaki hariç");
    assert.equal(k.kok.querySelector("details.kq-bitti summary").textContent, (en ? "Published and cancelled" : "Yayınlanan ve iptal edilenler") + " (2)");
    assert.deepEqual(k.kok.querySelector("section.tq-yeni").querySelectorAll("a.kq-satir").map((a) => a.getAttribute("href")), ["#is=2", "#is=4"], "en yeni üstte");
  }
  // açık iş yokken bugün yayınlanan: not + satır
  const k = kur({ isler: [is(2, "yayinlandi", { dk: -180, upd: -175 })] }); await k.bekle();
  assert.deepEqual(metinler(k.kok, "h2"), ["Planlı gönderi yok", "Yeni yayınlananlar 1"]);
  assert.equal(k.kok.querySelector("section.tq-sira-yok p.kq-acik-yok").textContent, "Açık gönderi yok. Yeni bir gönderi ekleyebilirsin.");
  assert.ok(satirA(k, 2).closest("section.kq-bolum"));
  // 24 saat dolunca canlı turda aşağı iner (sessiz yeniden çizim, duyurusuz)
  const g = kur({ isler: [is(1, "planlandi", { dk: -1 }), is(2, "yayinlandi", { dk: -1440, upd: -1439.9 })] }); await g.bekle();
  assert.equal(satirA(g, 2).closest("details"), null);
  await g.ilerle(30000);
  assert.equal(satirA(g, 2).closest("details").getAttribute("data-kq-bolum"), "bitti");
  assert.deepEqual(g.duyuru, []);
  // geçişte iş yokken de 24 saat dolunca aşağı iner: zamanlayıcıyla, istek atmadan
  const z = kur({ isler: [is(1, "planlandi", { dk: 300 }), is(2, "yayinlandi", { dk: -1440, upd: -1439 })] }); await z.bekle();
  assert.equal(satirA(z, 2).closest("details"), null);
  await z.ilerle(59000);
  assert.equal(satirA(z, 2).closest("details"), null, "24 saat dolmadı");
  await z.ilerle(2000);
  assert.equal(satirA(z, 2).closest("details").getAttribute("data-kq-bolum"), "bitti", "24 saat doldu");
  assert.equal(z.listeIstek(), 1, "istek yok");
  assert.deepEqual(z.duyuru, []);
});

test("3b 14 günden ötesi 'Sonraki haftalar (N)' kapalı; yakında iş yoksa açık; tarihsiz taslak görünür kalır", async () => {
  for (const en of [false, true]) {
    const k = kur({ en, isler: [is(1, "planlandi", { dk: 60 }), is(2, "planlandi", { dk: 60 * 24 * 13 }), is(3, "planlandi", { dk: 60 * 24 * 14 }), is(4, "planlandi", { dk: 60 * 24 * 40 }),
      is(5, "taslak", { run_at: null }), is(6, "basarisiz", { dk: 60 * 24 * 30 })] }); await k.bekle();
    const d = k.kok.querySelector('details[data-kq-bolum="uzak"]');
    assert.ok(d.classList.contains("kq-uzak"));
    assert.equal(d.getAttribute("open"), null, "kapalı");
    assert.equal(d.querySelector("summary").textContent, (en ? "Later weeks" : "Sonraki haftalar") + " (2)");
    assert.equal(d.querySelector("summary").getAttribute("data-odak-anahtar"), "ozet-uzak");
    assert.deepEqual(d.querySelectorAll("a.kq-satir").map((a) => a.getAttribute("href")), ["#is=3", "#is=4"], "14. gün (İstanbul günü 00:00 sonrası) ve ötesi");
    assert.ok(d.querySelectorAll("h3.kq-gun-baslik").length === 2, "gün başlıklarıyla");
    assert.equal(d.closest("section.kq-bolum").getAttribute("aria-labelledby"), "kq-plan-b", "planlı listenin içinde");
    assert.equal(satirA(k, 5).closest("details"), null, "tarihsiz taslak görünür");
    assert.equal(satirA(k, 2).closest("details"), null, "13. gün görünür");
    assert.equal(satirA(k, 6).closest("section.kq-bolum").getAttribute("aria-labelledby"), "kq-dikkat-b", "uzak başarısız iş İlgini bekleyenler'de");
    assert.deepEqual(metinler(k.kok, "section.kq-bolum > h2"), en ? ["Other posts 4", "Needs your attention 1"] : ["Diğer gönderiler 4", "İlgini bekleyenler 1"]);
  }
  // tas2-kuyruk: tek uzak iş sahnede sıradaki gönderidir; ikinci uzak iş "Sonraki haftalar"da, yakında iş yok: açık
  const tek = kur({ isler: [is(4, "planlandi", { dk: 60 * 24 * 40 })] }); await tek.bekle();
  assert.ok(satirA(tek, 4).classList.contains("tq-kart")); assert.equal(tek.kok.querySelector('details[data-kq-bolum="uzak"]'), null);
  const k = kur({ isler: [is(4, "planlandi", { dk: 60 * 24 * 40 }), is(8, "planlandi", { dk: 60 * 24 * 41 })] }); await k.bekle();
  assert.equal(k.kok.querySelector('details[data-kq-bolum="uzak"]').getAttribute("open"), "", "yakında iş yok: açık");
  // canlı turda ilk kez beliren bölüm olağan kuralla çizilir (iş başka sekmeden 40 gün sonraya alındı → yakında iş kalmadı: açık)
  const c = kur({ isler: [is(1, "planlandi", { dk: -1 }), is(9, "yayinlandi", { dk: -4000, upd: -3990 }), is(8, "planlandi", { dk: 60 * 24 * 13 })] }); await c.bekle();
  c.kok.querySelector('details[data-kq-bolum="bitti"]').setAttribute("open", "");
  Object.assign(c.db[0], { run_at: Z(dk(60 * 24 * 40)), updated_at: Z(dk(0)) });
  await c.ilerle(30000);
  assert.equal(c.kok.querySelector('details[data-kq-bolum="uzak"]').getAttribute("open"), "", "yeni bölüm: yakında iş yok → açık");
  assert.equal(c.kok.querySelector('details[data-kq-bolum="bitti"]').getAttribute("open"), "", "var olan bölüm kullanıcının bıraktığı gibi");
  assert.deepEqual(c.duyuru, [], "yeniden planlama duyurulmaz");
});

test("3c liste başına tek saat ipucu; LIST_LIMIT'e ulaşınca 'Son 100 gönderin gösteriliyor.' (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ en, isler: temel() }); await k.bekle();
    const ip = k.kok.querySelectorAll("p.ipucu");
    assert.deepEqual(ip.map((p) => p.textContent), [en ? "Times are in Istanbul time." : "Saatler İstanbul saatiyle."], "tek ipucu");
    const pn = k.kok.querySelector(".tq-panel");
    assert.equal(pn.children.indexOf(ip[0]), pn.children.length - 1, "tas2-kuyruk: panelin son satırı (sahnede yer kaplamaz)");
    const cok = Array.from({ length: 100 }, (_, i) => is(100 + i, i % 2 ? "yayinlandi" : "iptal", { dk: -5000 - i, upd: -5000 - i }));
    const s = kur({ en, isler: cok }); await s.bekle();
    const sin = s.kok.querySelector(".kq-sinir-ipucu");
    const sp = s.kok.querySelector(".tq-panel"), yer = sp.children.indexOf(sin);
    assert.equal(yer, sp.children.length - 2, "bitenlerin altında, saat ipucunun hemen üstünde");
    assert.equal(sp.children[yer + 1].className, "ipucu kq-saat-ipucu");
    assert.equal(sin.className, "ipucu kq-sinir-ipucu");
    assert.equal(sin.textContent, en ? "Showing your latest 100 posts." : "Son 100 gönderin gösteriliyor.");
    const az = kur({ en, isler: cok.slice(1) }); await az.bekle();
    assert.equal(az.kok.querySelector(".kq-sinir-ipucu"), null, "99 işte yok");
  }
  // ykux7: yeni sunucu "son 100 iş" yerine açık işlerin hepsini + bitmişlerin son BITTI_LIMIT'ini döner ve done_limit'i bildirir; istemcinin
  // LIST_LIMIT'i yalnız done_limit'siz (eski) sunucunun yanıtı için kalır (bu testin sahte yanıtı done_limit vermez)
  assert.match(P, /export const BITTI_LIMIT = \d+;/);
  assert.match(P, /done_limit: BITTI_LIMIT/);
  assert.ok(K.includes("var LIST_LIMIT = 100, bittiSinir = null;"), "eski sunucu sınırı");
  // boş kuyrukta ipucu yok; takvimde (ykux12) hafta işliyse aynı tek ipucu
  const b = kur({ isler: [] }); await b.bekle();
  assert.equal(b.kok.querySelector(".kq-saat-ipucu"), null);
  const t = kur({ hash: "#takvim", isler: temel() }); await t.bekle();
  assert.equal(t.kok.querySelectorAll(".kq-saat-ipucu").length, 1);
});

/* ---------- 4 · saat dilimi matrisi ---------- */
test("4 saat dilimi matrisi: satır saatleri her bölgede aynı; fark satırı yalnız İstanbul dışında (TR + EN)", async () => {
  const B = [
    [{ bolge: "Europe/Istanbul", ofset: 180 }, "", ""],
    [{ bolge: "UTC", ofset: 0 }, " Senin saatin 3 saat geride.", " Your clock is 3 hours behind."],
    [{ bolge: "America/New_York", ofset: -300 }, " Senin saatin 8 saat geride.", " Your clock is 8 hours behind."],
    [{ bolge: "Asia/Shanghai", ofset: 480 }, " Senin saatin 5 saat ileride.", " Your clock is 5 hours ahead."],
    [{ bolge: "Asia/Kolkata", ofset: 330 }, " Senin saatin 2 saat 30 dakika ileride.", " Your clock is 2 hours 30 minutes ahead."],
    [{ bolge: "Europe/Moscow", ofset: 180 }, "", ""],
    [{ bolge: "Europe/London", ofset: 120 }, " Senin saatin 1 saat geride.", " Your clock is 1 hour behind."],
  ];
  const isler = [is(1, "planlandi", { dk: 60 * 21 }), is(2, "planlandi", { dk: 60 * 12 - 15 }), is(3, "basarisiz", { dk: -60 * 12 + 15 }), is(4, "yayinlandi", { dk: -30, upd: -29 })];
  for (const en of [false, true]) {
    let ilk = null;
    for (const [cihaz, tr, eng] of B) {
      const k = kur({ en, cihaz, isler }); await k.bekle();
      const saatler = k.kok.querySelectorAll("a.kq-satir").map((a) => a.getAttribute("href") + " " + a.querySelector(".kq-saat").textContent);
      const gunler = metinler(k.kok, "h3.kq-gun-baslik");
      assert.equal(k.kok.querySelector("#kq-sira-b").textContent, en ? "Next post: Today 23:45" : "Sıradaki gönderi: Bugün 23:45", cihaz.bolge + " sahne başlığı İstanbul saati");
      if (!ilk) ilk = { saatler, gunler };
      assert.deepEqual({ saatler, gunler }, ilk, cihaz.bolge + " saatler aynı");
      assert.equal(k.kok.querySelector(".kq-saat-ipucu").textContent, (en ? "Times are in Istanbul time." : "Saatler İstanbul saatiyle.") + (en ? eng : tr), cihaz.bolge);
    }
    assert.deepEqual(ilk.saatler, en ? ["#is=1 09:00", "#is=3 25 Dec, 00:15", "#is=4 25 Dec, 11:30"] : ["#is=1 09:00", "#is=3 25 Ara 00:15", "#is=4 25 Ara 11:30"], "İstanbul duvar saati");
    assert.deepEqual(ilk.gunler, en ? ["Tomorrow · Saturday 26 December"] : ["Yarın · Cumartesi, 26 Aralık"], "ykux11: gün başlığı tek biçim");
  }
});

/* ---------- 5 · kaynak ---------- */
test("5 kaynak: rota ve görünürlük bağlantıları, CSS bloğu (token), satır içi stil / HTML dizesi yok, hak / Viral dokunulmadı, ?v", () => {
  assert.match(kes(K, "function rota("), /tazeleDur\(\); listeTazeleDur\(\);[^\n]*\n\s*var my = \+\+tur;/);
  assert.match(K, /document\.addEventListener\('visibilitychange', function \(\) \{ if \(gorunurMu\(\)\) listeDonus\(\); else listeUyut\(\); \}\);/);
  assert.match(K, /window\.addEventListener\('pageshow', function \(e\) \{ if \(e\.persisted\) listeDonus\(\); \}\);/);
  assert.match(kes(K, "function listeYukle("), /listeGoster\(jobs\);\n\s*listeTazeleKur\(jobs, takvim \? 'takvim' : 'liste', hafta\);/);
  assert.match(kes(K, "function listeTazelePlan("), /if \(ORNEK \|\| !gorunurMu\(\)\) return;\n\s*kalanYaz\(t\); kalanPlan\(t\);\n\s*if \(t\.n >= LISTE_N\) return;/, "örnek kipte ve gizliyken istek yok");
  assert.doesNotMatch(kes(K, "function kalanPlan(") + kes(K, "function kalanYaz("), /api\(|duyur\(/, "tas2-kuyruk: kalan süre istek ve duyuru olmadan yenilenir");
  assert.doesNotMatch(kes(K, "function listeOku("), /sayfaHata/, "tazeleme hatası sayfayı bozmaz");
  for (const f of ["listeGoster", "listeUygula", "satirYenile", "listeYerindeCiz", "saatIpucu", "farkMetni", "cihazFarkDk", "acilir", "cip", "listeDuyurusu"])
    assert.doesNotMatch(kes(K, "function " + f + "("), /innerHTML|insertAdjacentHTML|\.style\.|style:/, f);
  assert.doesNotMatch(K, /kilitliMi|Viral/);
  const blok = KC.slice(KC.indexOf("19 · ykux5"), KC.indexOf("E5 · boş kuyruk"));
  assert.ok(KC.indexOf("19 · ykux5") > KC.indexOf("18 · ykux4"));
  assert.match(blok, /\.kq-saat-ipucu,\.kq-sinir-ipucu\{margin:0;color:var\(--ink3\);font:var\(--t-12\)\}/);
  assert.match(blok, /\.kq-satir-yayinda>\.kq-satir,:is\(\.kq-satir-yayinda,\.kq-bitti\) \.kq-satir :is\(\.kq-saat,\.rw-t\)\{color:var\(--ink2\)\}/, "soluk ton saat ve özette de");
  assert.match(blok, /\.kq-uzak>\.kq-tablo\{border:0;border-radius:0\}/);
  assert.doesNotMatch(blok, /#[0-9a-f]{3,6}\b|!important|z-index|--accent|amber/i);
  assert.match(KC, /\.kq-tablo,\.kq-bitti,\.kq-uzak\{border:1px solid var\(--line\)/, "Sonraki haftalar kartı");
  assert.match(KC, /:is\(\.kq-bitti,\.kq-uzak\) summary\{display:flex/);
  assert.match(KC, /:is\(\.kq-bitti,\.kq-uzak\) summary::before,\.kq-gs-satir/, "azaltılmış harekette ok dönmez");
  for (const [d, h] of Object.entries(SAYFA)) {
    assert.equal(h.split('/assets/studyo-kuyruk.js?v=f55"').length - 1, 1, d);
    assert.equal(h.split('/assets/studyo-kuyruk.css?v=f46"').length - 1, 1, d);
    assert.equal(h.split('/assets/studyo-kuyruk-ornek.js?v=f7"').length - 1, 1, d + " örnek dosyası değişmedi");
    assert.doesNotMatch(h, /studyo-kuyruk\.js\?v=f3[0-3]"|studyo-kuyruk\.css\?v=f(2[789]|30)"/, d);
  }
});
