// node --test src/smc-kuyruk-ykux11.test.mjs — Yayın kuyruğu ykux11: liste satırı ve forced-colors (YOL ykux11, G-1.2a tarih kısmı,
// G-1.4, G-1.6, G-1.7; 27.12 EK).
// Gerçek studyo-kuyruk.js küçük bir DOM saplaması ve SAHTE SAATLE vm'de (ykux5 düzeneği); /publish/jobs sahte.
// 1) Satır ailesi: saat · .rw-i kanal ikonu (20 px kit ck-ikon, SVG) · .rw-b (.rw-t + .rw-m "LinkedIn · Video · AI Video") · .rw-x yalnız
//    durum rozeti; satır başına ≤ 1 rozet; kanal çizimleri raydaki / Bağlı hesaplar'daki çizimlerle aynı, YouTube ≠ LinkedIn.
// 2) Gün başlığı tek biçim: "Bugün · Cuma, 25 Aralık" / "Today · Friday 25 December".
// 3) Uzun kuyruk: Planlananlar satır bütçesiyle katlanır (YAKIN_SATIR), gün bölünmez, bugün/yarın hep açık; "Sonraki günler (N)";
//    14 gün kuralı ("Sonraki haftalar") korunur; canlı tazeleme aynı sınırla (yerinde güncelleme bozulmaz).
// 4) EN çoğul: "(s)" yok; "1 post has no date" / "2 posts have no date".
// 5) Kaynak: CSS bloğu (satır ailesi kuyruk kapsamında, 390'da 2 satır başlık, forced-colors CanvasText kenar), SC .rw* aynen, ?v.
// 6) İnceleme (dar ekran): meta parçaları bölünmez span, kırılma yalnız parça sınırında; meta en az en geniş parçası kadar, rozet
//    sığmayınca kendi satırına; tarihsiz satırda "— · LinkedIn" yok (tarihli listede "Tarih yok", gün grubunda "—" okunmaz + dar gizli).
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
// tas2-kuyruk: sıradaki gönderi satır değil, sahnedeki karttır (a.tq-kart); aynı bağlantı, aynı canlı tazeleme
const satirA = (k, id) => k.kok.querySelector(`a.kq-satir[href="#is=${id}"]`) || k.kok.querySelector(`a.tq-kart[href="#is=${id}"]`);
const rozet = (a) => a && a.querySelector(".rozet[data-durum]").textContent;
const metinler = (kap, sec) => kap.querySelectorAll(sec).map((x) => x.textContent);
const yayinla = (k, id, ek = {}) => Object.assign(k.db.find((x) => x.id === id), { state: "yayinlandi", updated_at: Z(k.simdi()), remote_id: "urn:li:share:1", ...ek });
const SC = oku("assets/studyo.css"), SH_JS = oku("assets/smc-hesap.js");
const cocukSinif = (a) => a.children.map((x) => x.className);
const gun = (n, saat) => { const [h, m] = saat.split(":").map(Number); return Date.UTC(2026, 11, 25 + n, h - 3, m); }; // İstanbul gün + saat → ms
const gunIs = (id, n, saat, ek = {}) => is(id, "planlandi", { run_at: Z(gun(n, saat)), ...ek });

/* ---------- 1 · satır ailesi ---------- */
test("1a satır: saat · .rw-i ikon · .rw-b (.rw-t + .rw-m) · .rw-x tek durum rozeti; meta tür/biçim/kaynak metni (TR + EN)", async () => {
  const isler = [
    gunIs(99, 0, "12:30", { body: "Sıradaki" }), // tas2-kuyruk: kart bu iş; 1–7 satır
    gunIs(1, 0, "18:00", { body: "LinkedIn metni" }),
    gunIs(2, 0, "18:30", { platform: "instagram", media_url: "https://cdn.ornek.com/r.mp4", media_type: "video", body: "Reels" }),
    gunIs(3, 1, "10:00", { platform: "instagram", media_url: "https://cdn.ornek.com/a.jpg", platform_opts: { format: "carousel", items: [{ url: "https://cdn.ornek.com/a.jpg" }, { url: "https://cdn.ornek.com/b.jpg" }] }, body: "Karusel" }),
    gunIs(4, 1, "11:00", { platform: "instagram", media_url: "https://cdn.ornek.com/s.jpg", platform_opts: { format: "story" }, body: "" }),
    gunIs(5, 1, "19:00", { platform: "youtube", media_url: "https://cdn.ornek.com/y.mp4", media_type: "video", kaynak: "aivideo", body: "YouTube Shorts" }),
    gunIs(6, 1, "20:00", { platform: "tiktok", media_url: "https://cdn.ornek.com/t.mp4", media_type: "video", body: "TikTok" }),
    is(7, "basarisiz", { dk: -200, upd: -190, last_error: "li_forbidden" }),
  ];
  for (const en of [false, true]) {
    const k = kur({ isler, en }); await k.bekle();
    const satirlar = k.kok.querySelectorAll("a.kq-satir");
    assert.equal(satirlar.length, 7);
    for (const a of satirlar) {
      assert.deepEqual(cocukSinif(a), ["kq-saat", "ck-ikon rw-i kq-kanal-ikon", "rw-b kq-satir-b", "kq-satir-son rw-x"], a.getAttribute("href"));
      const ik = a.children[1];
      assert.equal(ik.ns, "http://www.w3.org/2000/svg"); assert.equal(ik.getAttribute("aria-hidden"), "true"); assert.equal(ik.getAttribute("focusable"), "false");
      assert.deepEqual(cocukSinif(a.children[2]), ["kq-ozet rw-t", "rw-m kq-meta"]);
      assert.equal(a.querySelectorAll(".rozet").length, 1, "satır başına tek rozet");
      assert.ok(a.children[3].children[0].hasAttribute("data-durum"), "rozet durum rozeti");
      assert.equal(a.querySelector(".kq-kanal"), null, "eski kanal yazısı/şekli yok");
    }
    const meta = (id) => satirA(k, id).querySelector(".rw-m").textContent;
    assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map(meta), en
      ? ["LinkedIn", "Instagram · Video", "Instagram · Carousel", "Instagram · Story", "YouTube · Video · AI Video", "TikTok · Video", "LinkedIn"]
      : ["LinkedIn", "Instagram · Video", "Instagram · Karusel", "Instagram · Hikâye", "YouTube · Video · AI Video", "TikTok · Video", "LinkedIn"]);
    assert.deepEqual([1, 2, 3, 5, 6].map((id) => satirA(k, id).children[1].getAttribute("data-kanal")), ["linkedin", "instagram", "instagram", "youtube", "tiktok"]);
    // bağlantının adı (DOM sırası): saat, başlık, meta, durum — iki genişlikte aynı
    assert.equal(satirA(k, 5).textContent, "19:00" + "YouTube Shorts" + "YouTube · Video · AI Video" + (en ? "Scheduled" : "Planlandı"));
    assert.equal(satirA(k, 7).querySelector(".kq-saat").textContent, en ? "25 Dec, 08:40" : "25 Ara 08:40", "tarihli satır");
    assert.equal(satirA(k, 4).querySelector(".rw-t").textContent, en ? "Story (no text)" : "Hikâye (metinsiz)");
  }
});

test("1b kanal çizimleri: LinkedIn/Instagram raydaki, TikTok/YouTube Bağlı hesaplar'daki çizim; dördü birbirinden farklı", async () => {
  const k = kur({ isler: [gunIs(99, 0, "12:30")].concat(["linkedin", "instagram", "tiktok", "youtube"].map((p, i) => gunIs(i + 1, 1, "10:0" + i, { platform: p, media_url: p === "linkedin" ? null : "https://cdn.ornek.com/x.mp4", media_type: p === "linkedin" ? "image" : "video" }))) });
  await k.bekle();
  const ciz = (id) => satirA(k, id).children[1].children.map((e) => e.tagName.toLowerCase() + JSON.stringify(Object.fromEntries(Object.entries(e.attr).filter(([a]) => a !== "class"))));
  const [li, ig, tt, yt] = [1, 2, 3, 4].map(ciz);
  assert.equal(new Set([li, ig, tt, yt].map(String)).size, 4, "dört farklı işaret (YouTube ≠ LinkedIn)");
  assert.notDeepEqual(yt, li);
  const svgMetin = (l) => l.map((x) => { const [t, j] = [x.slice(0, x.indexOf("{")), JSON.parse(x.slice(x.indexOf("{")))]; return "<" + t + Object.entries(j).map(([a, v]) => " " + a + '="' + v + '"').join("") + "/>"; }).join("");
  for (const h of Object.values(SAYFA)) {
    assert.ok(h.includes(svgMetin(li) + '</svg><span class="st-link-ad ck-yan__metin">' + (h === SAYFA.en ? "LinkedIn post" : "LinkedIn gönderisi")), "LinkedIn raydaki çizim");
    assert.ok(h.includes(svgMetin(ig) + "</svg>"), "Instagram raydaki çizim");
  }
  assert.ok(SH_JS.includes("tiktok:[['path',{d:'M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5'}],['path',{d:'M14 4c.5 2.5 2.5 4 5 4'}]]"), "TikTok Bağlı hesaplar");
  assert.ok(SH_JS.includes("youtube:[['rect',{x:2.5,y:5.5,width:19,height:13,rx:4}],['path',{d:'M10 9.5v5l4.5-2.5z'}]]"), "YouTube Bağlı hesaplar");
  assert.deepEqual(tt, ['path{"d":"M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5"}', 'path{"d":"M14 4c.5 2.5 2.5 4 5 4"}']);
  assert.deepEqual(yt, ['rect{"x":"2.5","y":"5.5","width":"19","height":"13","rx":"4"}', 'path{"d":"M10 9.5v5l4.5-2.5z"}']);
  // tanınmayan kanal: boş .rw-i yer tutucu (sütun hizası bozulmaz)
  const k2 = kur({ isler: [gunIs(99, 0, "12:30"), gunIs(9, 1, "10:00", { platform: "x" })] }); await k2.bekle();
  assert.deepEqual(cocukSinif(satirA(k2, 9)), ["kq-saat", "rw-i kq-kanal-ikon", "rw-b kq-satir-b", "kq-satir-son rw-x"]);
});

test("1c örnek kip ve kilit örneği: 'örnek' meta metninde, satırda tek rozet; ayrıntı başlığındaki örnek rozeti aynen", async () => {
  assert.match(kes(K, "function metaParcalar("), /if \(ORNEK \|\| kilitOrnekCiz\) l\.push\(L\('örnek', 'sample'\)\);/);
  assert.match(K, /function ornekRozet\(\) \{ return ORNEK \|\| kilitOrnekCiz \? h\('span', \{ class: 'rozet rozet-sessiz', text: L\('örnek', 'sample'\) \}\) : null; \}/);
  assert.match(K, /h\('span', \{ class: 'kq-satir-son' \}, \[ornekRozet\(\), basRozet\]\)/, "ayrıntı başlığı değişmedi");
  assert.match(kes(K, "function satir("), /h\('span', \{ class: 'kq-satir-son rw-x' \}, durumRozet\(j\)\)/);
  assert.doesNotMatch(kes(K, "function satir("), /aiRozet|videoRozet|ornekRozet/);
  // ykux12: takvim kartı da meta metnine geçti (tür/kaynak rozetleri kalktı; liste satırıyla aynı parçalar)
  assert.match(kes(K, "function cip("), /var m = metaEl\(metaParcalar\(j\)\);/);
  assert.doesNotMatch(K, /function (aiRozet|videoRozet)\(/);
});

test("1d canlı tazeleme yeni satırda: yalnız imza değişince DOM'a dokunulmaz (ikon aynı öğe); yayınlanınca odak bağlantısında kalır, tek rozet, ikon kalır", async () => {
  const k = kur({ isler: [is(1, "planlandi", { dk: -1, body: "Öğlen" }), is(6, "planlandi", { dk: -2 }), gunIs(2, 1, "10:00")] }); await k.bekle();
  assert.ok(satirA(k, 6).classList.contains("tq-kart"), "tas2-kuyruk: en erken iş kartta, 1 satırda");
  const a = satirA(k, 1), ik = a.children[1], b = a.children[2];
  a.focus();
  Object.assign(k.db[0], { updated_at: Z(dk(0)), attempts: 1 });
  await k.ilerle(30000);
  assert.equal(a.children[1], ik, "yalnız imza: ikon aynı öğe");
  assert.equal(a.children[2], b);
  yayinla(k, 1); await k.ilerle(30000);
  // tas2-kuyruk: yayınlanan iş sahneden panele ("Yeni yayınlananlar") geçer; odak aynı işin bağlantısını izler
  const y = satirA(k, 1);
  assert.equal(k.kok.querySelectorAll('a[href="#is=1"]').length, 1, "tek bağlantı");
  assert.ok(y.closest(".tq-yeni"), "panelde Yeni yayınlananlar");
  assert.equal(BELGE.aktif, y, "odak aynı işte");
  assert.equal(y.querySelectorAll(".rozet").length, 1);
  assert.equal(rozet(y), "Yayınlandı");
  assert.equal(y.children[1].getAttribute("data-kanal"), "linkedin");
  assert.deepEqual(k.duyuru, ["LinkedIn gönderisi yayınlandı."]);
  assert.match(kes(K, "function gorunus("), /el\.getAttribute \? el\.getAttribute\('class'\) \|\| '' : ''/, "SVG sınıfı öznitelikten (SVGAnimatedString değil)");
});

/* ---------- 2 · gün başlığı ---------- */
test("2 gün başlığı tek biçim: 'Bugün · Cuma, 25 Aralık', 'Yarın · …', öteki gün 'Pazar, 27 Aralık'; tarihsiz 'Tarihi yok' (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ isler: [gunIs(99, 0, "12:30"), gunIs(1, 0, "18:00"), gunIs(2, 1, "10:00"), gunIs(3, 2, "10:00"), gunIs(4, 8, "09:00"), is(5, "taslak", { run_at: null })], en }); await k.bekle();
    assert.deepEqual(metinler(k.kok, "h3.kq-gun-baslik"), en
      ? ["Today · Friday 25 December", "Tomorrow · Saturday 26 December", "Sunday 27 December", "Saturday 2 January", "No date"]
      : ["Bugün · Cuma, 25 Aralık", "Yarın · Cumartesi, 26 Aralık", "Pazar, 27 Aralık", "Cumartesi, 2 Ocak", "Tarihi yok"]);
  }
  assert.match(KC, /\.kq-gun-baslik\{[^}]*font:var\(--f-ust\);[^}]*text-transform:uppercase;/, "tipografi token'ı değişmedi");
});

/* ---------- 3 · uzun kuyruk ---------- */
test("3a satır bütçesi: bugün + yarın hep açık, bütçe dolunca sonraki günler 'Sonraki günler (N)' kapalı; gün bölünmez; dikkat işleri katlanmaz (TR + EN)", async () => {
  // bugün 3, yarın 4 (7 < 8) → 2. gün (3 iş) de açık (gün bölünmez: 10 satır), 3.–6. gün katlanır; 1 başarısız + 1 onay bekleyen İlgini bekleyenler'de
  const isler = [gunIs(1, 0, "13:00"), gunIs(2, 0, "15:00"), gunIs(3, 0, "18:00")];
  for (let i = 0; i < 4; i++) isler.push(gunIs(10 + i, 1, "1" + i + ":00"));
  for (let i = 0; i < 3; i++) isler.push(gunIs(20 + i, 2, "1" + i + ":00"));
  for (let g = 3; g <= 6; g++) for (let i = 0; i < 2; i++) isler.push(gunIs(30 + g * 2 + i, g, "1" + i + ":00"));
  isler.push(is(90, "basarisiz", { dk: -200, upd: -190, last_error: "li_forbidden" }), is(91, "onay_bekliyor", { run_at: Z(gun(5, "09:00")) }), is(92, "taslak", { run_at: null }));
  for (const en of [false, true]) {
    const k = kur({ isler, en }); await k.bekle();
    const d = k.kok.querySelector('details[data-kq-bolum="uzak"]');
    assert.ok(d && !d.hasAttribute("open"), "kapalı");
    assert.equal(d.querySelector("summary").textContent, (en ? "Coming up later" : "Sonraki günler") + " (8)");
    assert.equal(d.querySelectorAll("a.kq-satir").length, 8);
    assert.deepEqual(metinler(d, "h3.kq-gun-baslik"), en ? ["Monday 28 December", "Tuesday 29 December", "Wednesday 30 December", "Thursday 31 December"] : ["Pazartesi, 28 Aralık", "Salı, 29 Aralık", "Çarşamba, 30 Aralık", "Perşembe, 31 Aralık"]);
    const plan = k.kok.querySelector('section.kq-bolum[aria-labelledby="kq-plan-b"]');
    const acikSatir = plan.querySelectorAll("a.kq-satir").filter((a) => !a.closest("details"));
    assert.equal(k.kok.querySelectorAll("a.tq-kart").length, 1, "tas2-kuyruk: bugünün ilki kartta, listede tekrar edilmez");
    assert.equal(acikSatir.length, 10, "bugün 2 (+1 kart) + yarın 4 + 2. gün 3 + tarihsiz 1");
    assert.equal(plan.querySelector(".kq-bolum-say").textContent, "18", "adet katlananları da sayar");
    assert.equal(k.kok.querySelector('section.kq-dikkat').querySelectorAll("a.kq-satir").length, 2, "dikkat işleri katlanmaz");
    assert.ok(!satirA(k, 91).closest("details"));
  }
});

test("3b saf kural uzakSinir: ilk dolu gün hep açık; 14 gün tavanı; geçmiş ve bugün sayılır; yayınlanan 24 saat görünür satır sayılır", async () => {
  // uzakSinir kapsamındaki yardımcıları kullanır: kural listenin çiziminde sınanır
  const liste = async (isler) => { const x = kur({ isler }); await x.bekle(); const d = x.kok.querySelector('details[data-kq-bolum="uzak"]'); return d ? [d.querySelector("summary").textContent, d.hasAttribute("open")] : null; };
  // yalnız 4. günde 12 iş: ilk dolu gün açık, katlama yok
  assert.equal(await liste(Array.from({ length: 12 }, (_, i) => gunIs(100 + i, 4, "1" + (i % 10) + ":0" + (i % 6)))), null);
  // bugün 8 iş + yarın 2 + 2. gün 1: yarın hep açık, 2. gün katlanır
  const b = [...Array.from({ length: 8 }, (_, i) => gunIs(200 + i, 0, "2" + (i % 4) + ":0" + i)), gunIs(210, 1, "09:00"), gunIs(211, 1, "10:00"), gunIs(212, 2, "09:00")];
  assert.deepEqual(await liste(b), ["Sonraki günler (1)", false]);
  // az iş + 20 gün ötesi: eski kural, ad "Sonraki haftalar"
  assert.deepEqual(await liste([gunIs(299, 1, "08:00"), gunIs(300, 1, "09:00"), gunIs(301, 20, "09:00")]), ["Sonraki haftalar (1)", false]);
  // tas2-kuyruk: yakın tek iş karttaysa altta yalnız kapalı kutu kalmasın, bölüm açık gelir
  assert.deepEqual(await liste([gunIs(300, 1, "09:00"), gunIs(301, 20, "09:00")]), ["Sonraki haftalar (1)", true]);
  // bütçe 14 günden sonra dolarsa tavan kazanır
  assert.deepEqual(await liste([...Array.from({ length: 7 }, (_, i) => gunIs(400 + i, 1, "1" + i + ":00")), gunIs(410, 15, "09:00"), gunIs(411, 16, "09:00")]), ["Sonraki haftalar (2)", false]);
  // son 24 saatte yayınlanan (bugün) görünür satır: bütçeye girer
  const y = [...Array.from({ length: 6 }, (_, i) => is(500 + i, "yayinlandi", { dk: -60 - i, upd: -50 - i })), gunIs(510, 1, "09:00"), gunIs(511, 1, "10:00"), gunIs(512, 3, "09:00")];
  assert.deepEqual(await liste(y), ["Sonraki günler (1)", false]);
  assert.match(K, /var YAKIN_SATIR = 8;/);
});

test("3c canlı tazeleme: katlanmış listede iş yayınlanınca sıradaki ilerler, odak işi izler; açılmış 'Sonraki günler' açık kalır; yer izi aynı sınırla", async () => {
  const isler = [is(1, "planlandi", { dk: -1, body: "Öğlen" })];
  for (let i = 0; i < 7; i++) isler.push(gunIs(10 + i, 1, "1" + i + ":00"));
  isler.push(gunIs(30, 2, "09:00"), gunIs(31, 3, "09:00"));
  const k = kur({ isler }); await k.bekle();
  const d = k.kok.querySelector('details[data-kq-bolum="uzak"]');
  assert.equal(d.querySelector("summary").textContent, "Sonraki günler (2)");
  d.setAttribute("open", "");
  const a = satirA(k, 1); a.focus();
  yayinla(k, 1); await k.ilerle(30000);
  // tas2-kuyruk: sıradaki kart yayınlandı → panele geçer, kart bir sonraki işe ilerler (sessiz yeniden çizim); sınır aynı, açık bölüm açık
  assert.ok(a.classList.contains("tq-kart")); assert.ok(satirA(k, 1).closest(".tq-yeni"));
  assert.equal(BELGE.aktif, satirA(k, 1), "odak aynı işte");
  assert.equal(k.kok.querySelector("a.tq-kart").getAttribute("href"), "#is=10", "sıradaki ilerledi");
  const d2 = k.kok.querySelector('details[data-kq-bolum="uzak"]');
  assert.equal(d2.getAttribute("open"), "", "açık kaldı");
  assert.equal(d2.querySelector("summary").textContent, "Sonraki günler (2)", "sınır aynı");
  // yer izi (canlı tazeleme) liste çizimiyle aynı sınırı kullanır
  assert.match(kes(K, "function listeIz("), /sinir = kip === 'takvim' \? null : listeSinir\(jobs, an\)/);
  assert.match(kes(K, "function bolumAl("), /uzakMi\(j, an, sinir\) \? 'uzak'/);
  assert.match(kes(K, "function listeGoster("), /var sinir = listeSinir\(jobs, an\), erken = sinir < gunBasi\(ist\(an\)\.gun\) \+ UZAK_GUN \* GUN_MS;/);
});

test("3d bugüne iş gelince 'Sonraki günler' sınırı öne kayar: iş başka bölüme geçtiği için sessiz yeniden çizim, açılır bölüm durumu korunur", async () => {
  const isler = [is(1, "planlandi", { dk: -1, body: "Öğlen" })];
  for (let i = 0; i < 6; i++) isler.push(gunIs(10 + i, 1, "1" + i + ":00"));
  isler.push(gunIs(30, 2, "09:00"), gunIs(31, 3, "09:00"));
  const k = kur({ isler }); await k.bekle();
  // 1 + 6 = 7 < 8 → 2. gün açık, 3. gün katlı
  assert.equal(k.kok.querySelector('details[data-kq-bolum="uzak"] summary').textContent, "Sonraki günler (1)");
  k.kok.querySelector('details[data-kq-bolum="uzak"]').setAttribute("open", "");
  k.db.push(gunIs(40, 0, "20:00"));
  await k.ilerle(30000);
  assert.equal(k.kok.querySelector('details[data-kq-bolum="uzak"] summary').textContent, "Sonraki günler (2)", "2. gün de katlandı");
  assert.equal(k.kok.querySelector('details[data-kq-bolum="uzak"]').getAttribute("open"), "", "açık kaldı");
  assert.equal(k.kok.querySelectorAll('a[href="#is=40"]').length, 1);
});

/* ---------- 4 · EN çoğul ---------- */
test("4 EN çoğul: takvimde '1 post has no date; see it' / '2 posts have no date; see them'; kuyruk betiğinde '(s)' yok; TR aynen", async () => {
  for (const [n, tr, en] of [[1, "1 gönderinin tarihi yok; ", "1 post has no date; "], [2, "2 gönderinin tarihi yok; ", "2 posts have no date; "]]) {
    for (const dil of [false, true]) {
      const k = kur({ hash: "#takvim", en: dil, isler: [gunIs(1, 1, "10:00"), ...Array.from({ length: n }, (_, i) => is(50 + i, "taslak", { run_at: null }))] }); await k.bekle();
      const p = k.kok.querySelectorAll("p.ipucu").find((x) => /no date|tarihi yok/.test(x.textContent));
      assert.equal(p.textContent, (dil ? en + (n === 1 ? "see it in the list" : "see them in the list") : tr + "listede gör") + ".", "tekilde 'see it'");
      assert.doesNotMatch(k.kok.textContent, /\(s\)/);
    }
  }
  assert.doesNotMatch(K, /'[^'\n]*[a-z]\(s\)[^'\n]*'/, "EN dizelerde (s) yok");
});

/* ---------- 5 · kaynak ---------- */
test("5 kaynak: CSS bloğu 23 (satır ailesi kuyruk kapsamında, 390'da 2 satır başlık + saat meta başında, forced-colors CanvasText), SC .rw* aynen, ?v", () => {
  const i = KC.indexOf("/* ---------- 23 · ykux11"), j = KC.indexOf("/* ---------- E5 ·");
  assert.ok(i > KC.indexOf("22 · ykux10") && j > i, "ykux10'dan sonra, E5 sonda");
  const blok = KC.slice(i, j);
  assert.doesNotMatch(blok.replace(/@media \([^)]*\)/g, ""), /#[0-9a-f]{3,8}\b|!important|z-index|--accent|amber|\d+px|linear-gradient/i, "ham değer yok");
  assert.match(blok, /@media \(forced-colors:active\)\{\n  \.kq-sekme\[aria-current="page"\]\{border-block-end:var\(--s0\) solid CanvasText;padding-block-start:var\(--s0\)\}\n  @media \(max-width:1079px\)\{\.kq-gun\.kq-gun-bugun\{border-inline-start:var\(--s0\) solid CanvasText\}\}\n  @media \(min-width:1080px\)\{\.kq-gun\.kq-gun-bugun\{border-block-start:var\(--s0\) solid CanvasText\}\}\n\}/);
  assert.match(blok, /\.kq-satir \.kq-ozet\{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;/, "390'da en çok 2 satır");
  assert.match(blok, /\.kq-satir \.kq-saat::after\{content:"·"\/"";/, "saat meta satırının başında, ayraç okunmaz");
  assert.match(KC, /\.kq-satir\{display:grid;grid-template-columns:3\.25rem var\(--ikon-m\) minmax\(0,1fr\) auto;align-items:center;gap:var\(--s3\);min-height:var\(--yg-satir\);padding:var\(--s2\) var\(--s4\);/);
  assert.match(KC, /\.kq-satir,\.kq-liste-tarihli \.kq-satir\{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:var\(--s0\) var\(--s1\);min-height:var\(--s9\);padding:var\(--s2\) var\(--s3\) var\(--s2\) calc\(var\(--s3\) \+ var\(--ikon-m\) \+ var\(--s3\)\)\}/, "dar ekranda saat · meta · rozet akarak sarılır");
  assert.match(KC, /\.kq-satir>\.rw-b\{display:contents\}/);
  assert.match(KC, /\.kq-satir \.kq-ozet\{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;overflow-wrap:normal\}/, "1280'de tek satır");
  // SC satır ailesi genel kuralları aynen
  for (const r of [".rw{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:var(--s1) var(--s3);min-height:var(--ctl-h);padding-block:var(--s2)}",
    ".rw-b{display:flex;flex-direction:column;gap:var(--s0);min-width:0}", ".rw-t{font:var(--t-14-o);color:var(--ink);overflow-wrap:anywhere}", ".rw-m{font:var(--t-12);color:var(--ink-3)}",
    ".rw-x{justify-self:end;font-variant-numeric:tabular-nums;white-space:nowrap}"]) assert.ok(SC.includes(r), r);
  for (const f of ["satir", "kanalIkon", "metaParcalar", "gunBaslik", "uzakSinir", "listeSinir"]) assert.doesNotMatch(kes(K, "function " + f + "("), /innerHTML|insertAdjacentHTML|\.style\b|style:/, f);
  assert.doesNotMatch(K, /kilitliMi|Viral/);
  for (const [d, h] of Object.entries(SAYFA)) {
    assert.equal(h.split('/assets/studyo-kuyruk.js?v=f55"').length - 1, 1, d);
    assert.equal(h.split('/assets/studyo-kuyruk.css?v=f46"').length - 1, 1, d);
    assert.doesNotMatch(h, /studyo-kuyruk\.js\?v=f43"|studyo-kuyruk\.css\?v=f40"/, d);
    assert.equal(h.split('/assets/studyo-kuyruk-ornek.js?v=f7"').length - 1, 1, d + " örnek dosyası değişmedi");
  }
});

/* ---------- 6 · inceleme: dar ekranda meta ezilmez, kelime bölünmez; tarihsiz satır ---------- */
test("6a meta parçaları bölünmez span ('Instagram ·' + ' ' + 'Story'); metin aynen; dikkat satırında tarihsiz 'Tarih yok', gün grubunda '—' aria-hidden (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ en, isler: [
      gunIs(99, 0, "12:30"), // tas2-kuyruk: kart bu iş
      gunIs(1, 1, "11:00", { platform: "instagram", media_url: "https://cdn.ornek.com/s.jpg", platform_opts: { format: "story" }, body: "" }),
      gunIs(2, 1, "19:00", { platform: "youtube", media_url: "https://cdn.ornek.com/y.mp4", media_type: "video", kaynak: "aivideo", body: "Y" }),
      is(3, "taslak", { run_at: null }),
      is(4, "basarisiz", { run_at: null, last_error: "li_forbidden" }),
    ] }); await k.bekle();
    const m = satirA(k, 2).querySelector(".rw-m");
    assert.deepEqual(m.children.filter((x) => x.tagName).map((x) => [x.getAttribute("class"), x.textContent]), [["kq-meta-p", "YouTube ·"], ["kq-meta-p", "Video ·"], ["kq-meta-p", "AI Video"]]);
    assert.equal(m.textContent, "YouTube · Video · AI Video", "okunan metin aynen");
    assert.equal(satirA(k, 1).querySelector(".rw-m").textContent, en ? "Instagram · Story" : "Instagram · Hikâye");
    const s3 = satirA(k, 3).querySelector(".kq-saat"), s4 = satirA(k, 4).querySelector(".kq-saat");
    assert.equal(s3.getAttribute("class"), "kq-saat kq-saat-yok"); assert.equal(s3.getAttribute("aria-hidden"), "true"); assert.equal(s3.textContent, "—");
    assert.equal(s4.getAttribute("class"), "kq-saat", "dikkat listesinde (tarihli) sütunda yazıyla");
    assert.equal(s4.textContent, en ? "No date" : "Tarih yok");
  }
});

test("6b CSS dar ekran: meta 'flex:1 1 0' (en az min-content), kelime içinde kırılma yok, parça nowrap, rozet sağda sarılır, '—' gizli", () => {
  const dar = KC.slice(KC.indexOf("/* ---------- 13 · Dar ekran"), KC.indexOf("/* ≤374:"));
  assert.match(dar, /\.kq-satir>\.rw-i\{position:absolute;inset-block-start:var\(--s2\);inset-inline-start:var\(--s3\)\}/, "ikon başlığın solunda, üstte");
  assert.match(dar, /\.kq-satir \.kq-ozet\{order:-1;flex:1 0 100%;max-inline-size:none\}/, "başlık tam satır, üstte (768'de ölçü sınırı başlığın yanına saati çekmesin)");
  assert.match(dar, /\.kq-satir \.rw-m\{flex:1 1 0\}/, "meta saatle aynı satırda kalmaya çalışır");
  assert.match(dar, /\.kq-satir \.kq-satir-son\{margin-inline-start:auto\}/, "rozet sağda; sığmayınca alt satırda sağda");
  assert.doesNotMatch(dar, /grid-template-areas:"ikon ozet ozet ozet"/, "eski 4 sütunlu ızgara (meta 6 px'e eziliyordu) kalktı");
  const b23 = KC.slice(KC.indexOf("/* ---------- 23 · ykux11"), KC.indexOf("/* ---------- E5 ·"));
  assert.match(b23, /\.kq-satir \.rw-m\{min-width:min-content;overflow:visible;text-overflow:clip;white-space:normal;overflow-wrap:normal\}/, "en geniş parçasından dar olmaz; 'Instag|ram' yok");
  assert.doesNotMatch(b23, /\.rw-m\{[^}]*overflow-wrap:anywhere/);
  assert.match(b23, /\n\.kq-meta-p\{white-space:nowrap\}/, "'AI / Video' yok");
  assert.match(b23, /\.kq-satir \.kq-saat-yok\{display:none\}/, "dar ekranda '— · LinkedIn' yok");
});
