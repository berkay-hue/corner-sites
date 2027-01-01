// node --test src/smc-kuyruk-ykux10.test.mjs — Yayın kuyruğu ykux10: durum ekranları (YOL ykux10; §2-O5/O6, Ç9, G-3.1–3.3, G-5.1, G-6.1–6.2).
// Gerçek studyo-kuyruk.js küçük bir DOM saplamasıyla vm'de (ykux9 düzeni). Bu dosyada istekler elle bırakılabilir (yanıt gecikmesi) ve
// zamanlayıcılar süreleriyle tutulur: bekle() 300 ms'den kısa olanları, ilerlet() hepsini çalıştırır.
// 1) Yükleniyor: araç çubuğu önde + kit ck-iskelet (liste 1 grup başlığı + 4 satır, takvim 7 gün, öteki sayfa kartı); aria-busy;
//    görünür metin ve .bildirim yok; ilk açılışta statik iskelet hemen çevrilir ve duyurulmaz.
// 2) Sayfa içi geçiş: 300 ms'den kısa yanıtta iskelet hiç çizilmez; uzunda çizilir, #kq-canli'ye tek duyuru, odak iskelette.
// 3) Hata: ck-durum ck-durum--hata (ikon, başlık, metin, ikincil Tekrar dene, ayrı ck-durum__kod); role=alert yalnız Tekrar dene'den
//    sonra; cümle "tekrar dene"; araç çubuğu yerinde (düğmesiz); bulunamadıda Tekrar dene yok.
// 4) Boş: ck-durum + takvim ikonu; araç çubuğunda yeni iş düğmesi yok; #yeni'ye tek ad ("Gönderi yaz" / "Write a post").
// 5) HTML: statik iskelet (TR + EN, satır içi stil yok), 503 kartında rozet yok ve metin aynen, kuyrukta .bildirim yok.
// 6) Kaynak: CSS bloğu (token, ≤ 560 dikey 48 px, gradyan yok), ?v.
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

/* ---------- sahte API: elle bırakılabilen yanıtlar, süreli zamanlayıcılar ---------- */
const AN = Date.parse("2026-12-25T09:00:00Z"); // İstanbul 12:00
const Z = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, "Z");
const dk = (n) => AN + n * 60000;
const is = (id, state, ek = {}) => ({ id, rid: "r" + id, platform: "linkedin", state, body: "Gönderi #" + id, media_url: null, media_type: "image", run_at: Z(dk(ek.dk ?? 600)), approved_at: state === "planlandi" ? Z(dk(-60)) : null, attempts: 0, next_try_at: null, last_error: null, remote_id: null, created_at: Z(dk(-3000)), updated_at: Z(dk(-30)), platform_opts: null, ...ek });
const temel = () => [is(40, "taslak", { dk: 1500 }), is(41, "planlandi", { dk: 900 }), is(23, "basarisiz", { dk: -200, last_error: "li_forbidden", attempts: 1 })];
// liste: { hata: null | 'server' | 'network' | 'forbidden' } ; elle: yanıtlar bekle() ile değil birak() ile gelir
function kur({ hash = "#liste", isler = temel(), en = false, elle = false, boot = true, plan = null, listeHata = null, ag = false, isHata = false } = {}) {
  const kokEl = new Dugum("div"); kokEl.setAttribute("id", "kq-kok"); kokEl.className = "kq-kok"; kokEl.setAttribute("aria-busy", "true");
  const belgeKok = new Dugum("html"); BELGE.kok = belgeKok; BELGE.aktif = null;
  const main = new Dugum("main"); main.setAttribute("id", "icerik"); belgeKok.appendChild(main);
  for (const id of ["kq-yakinda", "kq-acik", "kq-canli", "kq-yakinda-b", "kq-taslak-not", "kq-taslak-no"]) { const d = new Dugum(id === "kq-canli" ? "p" : "section"); d.setAttribute("id", id); main.appendChild(d); }
  main.querySelector("#kq-acik").appendChild(kokEl);
  // HTML'deki statik iskelet: üç [data-boot] öğesi; iskelet kabı liste biçiminde (data-kq-yuk="liste", JS'in liste iskeletiyle aynı)
  if (boot) for (const c of ["sr", "kq-ust", "kq-yuk"]) { const b = new Dugum(c === "sr" ? "p" : "div"); b.className = c; b.setAttribute("data-boot", ""); if (c === "kq-yuk") b.setAttribute("data-kq-yuk", "liste"); kokEl.appendChild(b); }
  const meta = new Dugum("meta"); meta.setAttribute("name", "api-base"); meta.setAttribute("content", "https://api.ornek.test"); belgeKok.appendChild(meta);
  const istek = [], db = isler.map((j) => ({ ...j })), zaman = [], dinle = {}, bekleyen = [], ayar = { listeHata, isHata, ag };
  let h = hash;
  const loc = { search: "", hostname: "app.socialmediacorner.co", pathname: en ? "/en/publish-queue" : "/yayin-kuyrugu", replace() {},
    get hash() { return h; }, set hash(v) { const y = v[0] === "#" ? v : "#" + v; if (y === h) return; h = y; zaman.push({ f: () => (dinle.hashchange || []).forEach((f) => f()), ms: 0 }); } };
  const yanit = (yontem, yol) => {
    istek.push(yontem + " " + yol);
    if (yol === "/publish/jobs" && yontem === "GET") {
      if (ayar.listeHata === "server") return [500, { ok: false, error: "server" }];
      if (ayar.listeHata === "forbidden") return [403, { ok: false, error: "forbidden" }];
      return [200, { ok: true, jobs: db, enabled: true, media_types: ["image", "video"], li_formats: ["image", "multi_image", "video", "document"], platforms: ["linkedin", "instagram"], media_upload: true, plan_required: plan }];
    }
    const m = /^\/publish\/jobs\/(\d+)$/.exec(yol);
    const j = m && db.find((x) => x.id === +m[1]);
    if (m && ayar.isHata) return [500, { ok: false, error: "server" }];
    if (m && !j) return [404, { ok: false, error: "not_found" }];
    if (m) return [200, { ok: true, job: j, events: [{ at: j.created_at, from_state: null, to_state: "taslak", note: "created", by: "user" }] }];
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
    fetch: (u, o) => {
      const yol = u.replace("https://api.ornek.test", "");
      const ver = () => { if (ayar.ag && o.method === "GET") return Promise.reject(new TypeError("Failed to fetch")); const [st, g] = yanit(o.method, yol); return Promise.resolve({ status: st, ok: st < 400, text: () => Promise.resolve(JSON.stringify(g)) }); };
      if (!elle) return ver();
      return new Promise((ok, red) => bekleyen.push(() => ver().then(ok, red)));
    },
    // süre tutulur; iptal edilen (clearTimeout) zamanlayıcı çalışmaz
    setTimeout: (f, ms) => { const z = { f, ms: ms || 0 }; zaman.push(z); return z; }, clearTimeout: (z) => { if (z && typeof z === "object") z.iptal = true; },
    requestAnimationFrame: (f) => { zaman.push({ f, ms: 0 }); return 1; },
    getComputedStyle: () => ({ paddingLeft: "0" }), Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(AN); } static now() { return AN; } getTimezoneOffset() { return -180; } },
    Intl: { ...Intl, DateTimeFormat: function () { return { resolvedOptions: () => ({ timeZone: "Europe/Istanbul" }) }; } }, Promise, Map, Set, URL, JSON, Math, Array, Object, String, Number, RegExp, Uint8Array, TextEncoder, btoa: (s) => Buffer.from(s, "binary").toString("base64"), console,
  };
  win.document = document; win.location = loc;
  vm.createContext(ctx);
  vm.runInContext(K, ctx);
  const surele = async (sinir) => {
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setImmediate(r));
      for (let n = 0; n < 200; n++) { const k = zaman.findIndex((z) => z.ms < sinir); if (k < 0) break; const [z] = zaman.splice(k, 1); if (!z.iptal) z.f(); }
    }
  };
  const bekle = () => surele(300); // 300 ms'den kısa zamanlayıcılar (rAF, duyuru); iskeletin 300 ms'si beklemede kalır
  const ilerlet = () => surele(1001); // ≥ 300 ms geçti
  const birak = async () => { while (bekleyen.length) bekleyen.shift()(); await bekle(); };
  const git = async (y) => { loc.hash = y; await bekle(); };
  const canli = () => main.querySelector("#kq-canli").textContent;
  return { kok: kokEl, main, istek, bekle, ilerlet, birak, git, loc, db, ayar, canli, bekleyen };
}
const gorunur = (x) => !x.closest("[hidden]") && !x.closest("[inert]") && !x.closest('[aria-hidden="true"]');
const dugmeler = (kap) => kap.querySelectorAll("button, a.btn").filter(gorunur);
const adlar = (kap) => dugmeler(kap).map((x) => x.textContent);
const bul = (kap, metin) => kap.querySelectorAll("button, a").find((x) => x.textContent === metin && gorunur(x));
const ust = (k) => k.kok.children.find((c) => c.classList.contains("kq-ust"));
const yuk = (k) => k.kok.querySelector(".kq-yuk");

/* ---------- 1 · yükleniyor ---------- */
test("1a ilk açılış (liste): araç çubuğu önde (sekmeler, düğme yerinde iskelet), altında 1 gün başlığı + 4 satır iskelet; aria-busy; metin ve .bildirim yok; duyuru yok (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ en, elle: true }); await k.bekle();
    assert.equal(k.kok.getAttribute("aria-busy"), "true");
    assert.equal(k.kok.querySelectorAll("[data-boot]").length, 0, "statik iskelet (bütün [data-boot] öğeleri) kalktı; aynı biçimde olsa da JS iskeletiyle değişir");
    assert.deepEqual(k.kok.children.map((c) => c.className), ["kq-ust", "kq-yuk"], "araç çubuğu önde, iskelet altında");
    const u = ust(k);
    assert.deepEqual(u.querySelectorAll(".kq-sekme").map((a) => a.textContent + (a.getAttribute("aria-current") ? "*" : "")), en ? ["List*", "Calendar"] : ["Liste*", "Takvim"]);
    assert.equal(u.querySelectorAll(".btn").length, 0, "sonuç bilinmeden yeni iş düğmesi çizilmez");
    const ey = u.querySelector(".kq-ust-eylem");
    assert.equal(ey.getAttribute("aria-hidden"), "true");
    assert.deepEqual(ey.children.map((c) => c.className), ["ck-iskelet kq-isk-dugme kq-isk-gecmis", "ck-iskelet kq-isk-dugme kq-isk-ekle"], "inceleme 5: iki düğmenin yerinde iki blok");
    const y = yuk(k);
    assert.equal(y.getAttribute("data-kq-yuk"), "liste"); assert.equal(y.getAttribute("tabindex"), "-1");
    assert.equal(y.getAttribute("role"), "group"); assert.equal(y.getAttribute("aria-label"), en ? "Loading" : "Yükleniyor", "inceleme 2: odak düşerse kabın adı var");
    assert.equal(y.children[0].getAttribute("aria-hidden"), "true", "iskelet okunmaz");
    // tas2-kuyruk: iskelet yeni kuruluşta; sahnede sıradaki kartı + 3 satır, panelde 2 satır
    assert.equal(y.querySelectorAll(".tq-sahne .tq-isk-kart").length, 1); assert.equal(y.querySelectorAll(".tq-sahne .kq-isk-satir").length, 3); assert.equal(y.querySelectorAll(".tq-panel .kq-isk-satir").length, 2);
    assert.ok(y.querySelectorAll(".kq-isk-satir").every((s) => s.children.length === 4 && s.children.every((c) => c.classList.contains("ck-iskelet"))));
    assert.equal(y.textContent, "", "görünür metin yok");
    assert.equal(k.kok.querySelectorAll(".bildirim").length, 0);
    await k.ilerlet(); assert.equal(k.canli(), "", "ilk açılış duyurulmaz");
    await k.birak();
    assert.equal(k.kok.getAttribute("aria-busy"), null); assert.equal(yuk(k), null);
    assert.deepEqual(adlar(ust(k)), en ? ["Pick from history", "Add a post"] : ["Geçmişten seç", "Gönderi ekle"], "son hâlde düğmeler iskeletin yerinde");
  }
});

test("1b ilk açılış takvim: 7 gün iskeleti (dar ekranda ilk 3, CSS); ayrıntıda araç çubuğu yok, geri + başlık + kart iskeleti", async () => {
  const t = kur({ hash: "#takvim", elle: true }); await t.bekle();
  assert.equal(yuk(t).getAttribute("data-kq-yuk"), "takvim");
  assert.equal(ust(t).querySelector('[aria-current="page"]').textContent, "Takvim");
  assert.equal(yuk(t).querySelectorAll(".kq-isk-hafta > .kq-gun").length, 7);
  assert.ok(yuk(t).querySelector(".kq-hafta-bar"));
  assert.match(KC, /@media \(max-width:1079px\)\{\.kq-isk-hafta>\.kq-gun:nth-child\(n\+4\)\{display:none\}\}/, "dar ekranda 3 gün");
  await t.birak(); assert.ok(t.kok.querySelector("ol.kq-hafta")); assert.equal(yuk(t), null);
  const a = kur({ hash: "#is=41", elle: true }); await a.bekle();
  assert.equal(ust(a), undefined, "ayrıntıda araç çubuğu yok");
  assert.equal(yuk(a).getAttribute("data-kq-yuk"), "sayfa");
  assert.ok(yuk(a).querySelector(".kq-isk-geri")); assert.ok(yuk(a).querySelector(".sheet.kq-isk-kart"));
  await a.birak(); assert.ok(a.kok.querySelector(".kq-ayrinti")); assert.equal(a.kok.getAttribute("aria-busy"), null);
});

/* ---------- 2 · sayfa içi geçiş ---------- */
test("2a hızlı yanıt (< 300 ms): iskelet hiç çizilmez; eski görünüm aria-busy ile bekler; duyuru yok", async () => {
  const kk = kur({ elle: true }); await kk.birak();
  kk.kok.querySelector(".kq-sekme").focus();
  await kk.git("#takvim");
  assert.equal(kk.kok.getAttribute("aria-busy"), "true");
  assert.equal(yuk(kk), null, "300 ms dolmadan iskelet yok");
  assert.ok(kk.kok.querySelector(".kq-tablo"), "eski liste yerinde");
  await kk.birak(); // yanıt 300 ms'den önce
  await kk.ilerlet(); // zamanlayıcı süresi dolsa da çizim olmaz
  assert.equal(yuk(kk), null); assert.ok(kk.kok.querySelector("ol.kq-hafta"));
  assert.equal(kk.canli(), "", "duyuru yok");
});

test("2b yavaş yanıt (≥ 300 ms): iskelet çizilir, #kq-canli'ye tek duyuru 'Yükleniyor…', odak kökteyse iskelete; yanıtla iskelet kalkar (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ en, elle: true }); await k.birak();
    const duy = [];
    const c = k.main.querySelector("#kq-canli"), es = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(c), "textContent");
    Object.defineProperty(c, "textContent", { get() { return es.get.call(this); }, set(v) { if (v) duy.push(v); es.set.call(this, v); } });
    k.kok.querySelector("a.kq-satir").focus();
    await k.git("#takvim"); await k.ilerlet();
    assert.equal(yuk(k).getAttribute("data-kq-yuk"), "takvim");
    assert.equal(BELGE.aktif, yuk(k), "odak body'ye düşmez");
    assert.deepEqual(duy, [en ? "Loading…" : "Yükleniyor…"], "tek duyuru");
    assert.equal(k.kok.querySelectorAll(".bildirim").length, 0);
    await k.birak();
    assert.equal(yuk(k), null); assert.equal(k.kok.getAttribute("aria-busy"), null);
    assert.deepEqual(duy, [en ? "Loading…" : "Yükleniyor…"], "yanıtla ikinci yükleniyor duyurusu yok");
  }
});

test("2c inceleme 2: sekmeden geçişte odak yükleme araç çubuğundaki aynı sekmede kalır (iskelete sıçramaz), yanıtla sekmede", async () => {
  const k = kur({ elle: true }); await k.birak();
  const tk = k.kok.querySelectorAll(".kq-sekme").find((a) => a.getAttribute("href") === "#takvim");
  tk.focus();
  await k.git("#takvim"); await k.ilerlet();
  assert.equal(yuk(k).getAttribute("data-kq-yuk"), "takvim");
  assert.ok(BELGE.aktif !== yuk(k), "adsız kaba düşmedi");
  assert.equal(BELGE.aktif.className, "kq-sekme"); assert.equal(BELGE.aktif.getAttribute("href"), "#takvim");
  assert.ok(ust(k).contains(BELGE.aktif), "yükleme araç çubuğundaki sekme");
  await k.birak();
  assert.equal(BELGE.aktif.getAttribute("href"), "#takvim"); assert.ok(ust(k).contains(BELGE.aktif));
});

/* ---------- 3 · hata ---------- */
const kutu = (k) => k.kok.querySelector(".kq-durum-kutu");
test("3a liste yüklenemedi: ck-durum--hata (ikon, başlık, metin, ikincil Yeniden dene, ayrı kod satırı); araç çubuğu yerinde ve düğmesiz; vurgulu düğme yok (TR + EN)", async () => {
  for (const en of [false, true]) for (const hs of ["#liste", "#takvim"]) {
    const k = kur({ en, hash: hs, listeHata: "server" }); await k.bekle();
    const b = kutu(k);
    assert.equal(b.className, "sheet kq-durum-kutu ck-durum ck-durum--hata");
    assert.equal(b.getAttribute("role"), null, "ilk açılışta alert yok");
    assert.deepEqual(b.children.map((c) => c.className), ["ck-durum__ikon", "ck-durum__baslik", "ck-durum__metin", "ck-durum__eylem kq-dugmeler", "ck-durum__kod"]);
    assert.equal(b.children[0].getAttribute("aria-hidden"), "true"); assert.equal(b.children[0].children[0].tagName, "SVG");
    assert.equal(b.children[1].tagName, "H2"); assert.equal(b.children[1].textContent, en ? "The queue could not be loaded" : "Kuyruk yüklenemedi");
    assert.equal(b.children[2].textContent, en ? "There was a problem on the server. Try again in a moment." : "Sunucuda bir sorun oldu. Biraz sonra yeniden dene.", "cümle düğme adıyla aynı");
    assert.equal(b.children[4].textContent, en ? "Code: server" : "Kod: server");
    assert.doesNotMatch(b.children[2].textContent, /Kod|Code|\(/, "kod metinde değil, ayrı satırda");
    const t = dugmeler(b);
    assert.deepEqual(t.map((x) => x.textContent), [en ? "Try again" : "Yeniden dene"]);
    assert.equal(t[0].className, "btn btn-cizgi", "Yeniden dene ikincil");
    assert.equal(k.kok.querySelectorAll(".btn-ana").length, 0, "sayfada dolgulu (vurgulu) düğme yok");
    const u = ust(k);
    assert.equal(k.kok.children[0], u, "araç çubuğu yerinde");
    assert.equal(u.querySelector('[aria-current="page"]').getAttribute("href"), hs);
    assert.equal(u.querySelectorAll(".btn, .ck-iskelet").length, 0);
    assert.equal(k.kok.querySelectorAll(".bildirim").length, 0);
  }
});

test("3b role=alert yalnız Yeniden dene'den sonra: yine olmazsa alert, düzelince liste; sonraki ilk hata yine sessiz", async () => {
  const k = kur({ listeHata: "server" }); await k.bekle();
  assert.equal(kutu(k).getAttribute("role"), null);
  bul(k.kok, "Yeniden dene").click(); await k.ilerlet();
  assert.equal(kutu(k).getAttribute("role"), "alert", "eylemden sonra");
  assert.equal(k.kok.querySelectorAll('[role="alert"]').length, 1);
  k.ayar.listeHata = null; bul(k.kok, "Yeniden dene").click(); await k.bekle();
  assert.equal(kutu(k), null); assert.ok(k.kok.querySelector(".kq-tablo"));
  k.ayar.listeHata = "server"; await k.git("#takvim");
  assert.equal(kutu(k).getAttribute("role"), null, "gezinmeyle gelen hata sessiz");
  assert.ok(/role: uyar \? 'alert' : null/.test(kes(K, "function sayfaHata(")));
});

test("3b2 inceleme 1: Yeniden dene'ye basınca düğme hemen 'Deneniyor…' + aria-busy; hızlı gelen hata eski kutuyu en az 400 ms tutar (iskelet çizilmez), sonra alert + 'Son deneme' + odak yeni Yeniden dene'de (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ en, listeHata: "server" }); await k.bekle();
    const eski = kutu(k), dg = bul(k.kok, en ? "Try again" : "Yeniden dene");
    assert.equal(eski.querySelector(".kq-son-deneme"), null, "ilk hatada son deneme satırı yok");
    dg.focus(); dg.click();
    assert.equal(dg.textContent, en ? "Retrying…" : "Deneniyor…"); assert.equal(dg.getAttribute("aria-busy"), "true");
    await k.bekle();
    assert.equal(kutu(k), eski, "yanıt 400 ms'den önce geldi: eski kutu düğme meşgulken yerinde"); assert.equal(yuk(k), null, "iskelet çizilmedi");
    dg.click(); assert.equal(k.istek.filter((x) => x === "GET /publish/jobs").length, 2, "meşgul düğme ikinci istek atmaz");
    await k.ilerlet();
    const yeni = kutu(k);
    assert.notEqual(yeni, eski); assert.equal(yeni.getAttribute("role"), "alert");
    assert.equal(yuk(k), null, "bekleyen iskelet çizimi iptal");
    assert.equal(yeni.querySelector(".kq-son-deneme").textContent, en ? "Last attempt: 12:00" : "Son deneme: 12:00");
    assert.deepEqual(yeni.children.map((c) => c.className).slice(-2), ["ck-durum__kod", "kq-son-deneme"]);
    assert.equal(BELGE.aktif.textContent, en ? "Try again" : "Yeniden dene", "odak başlığa atlamaz, yeni Yeniden dene'de");
    assert.equal(BELGE.aktif.getAttribute("aria-busy"), null);
  }
});

test("3b3 inceleme 4: başarılı Yeniden dene izi siler — aynı turda sonradan gelen ilk hata alert almaz", async () => {
  const k = kur({ listeHata: "server" }); await k.bekle();
  k.ayar.listeHata = null; bul(k.kok, "Yeniden dene").click(); await k.ilerlet();
  assert.ok(k.kok.querySelector(".kq-tablo"));
  assert.match(kes(K, "function bitti("), /tekrar = null;/);
  k.ayar.listeHata = "server"; await k.git("#takvim");
  assert.equal(kutu(k).getAttribute("role"), null);
});

test("3c ağ hatası ve ayrıntı hatası: metin 'yeniden dene'; ayrıntıda Yeniden dene + Kuyruğa dön (ikisi ikincil), araç çubuğu yok (TR + EN)", async () => {
  for (const en of [false, true]) {
    const yk = kur({ en, ag: true }); await yk.bekle();
    assert.equal(kutu(yk).children[2].textContent, en ? "Could not connect. Check your connection and try again." : "Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.");
    assert.equal(kutu(yk).querySelector(".ck-durum__kod").textContent, en ? "Code: network" : "Kod: network");
    const a = kur({ en, hash: "#is=41", isHata: true }); await a.bekle();
    assert.equal(kutu(a).querySelector("h2").textContent, en ? "The post could not be loaded" : "Gönderi yüklenemedi");
    assert.deepEqual(dugmeler(kutu(a)).map((x) => x.textContent + "|" + x.className), en ? ["Try again|btn btn-cizgi", "Back to the queue|btn btn-cizgi"] : ["Yeniden dene|btn btn-cizgi", "Kuyruğa dön|btn btn-cizgi"]);
    assert.equal(ust(a), undefined);
  }
  // HATA tablosu (form ve plan metinleri) değişmedi: yalnız sayfa hatası cümlesi düğme adına eşlendi
  assert.ok(K.includes("network: L('Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.', 'Could not connect. Check your connection and try again.')"));
  assert.ok(K.includes("plan_required: L('Otomatik paylaşım Pro planda. Planını yükselttikten sonra yeniden dene.', 'Auto-sharing is on the Pro plan. Upgrade your plan, then try again.')"));
});

test("3d bulunamadı: ck-durum--hata, Yeniden dene yok (sonuç değişmez), ikincil Kuyruğa dön, kod satırı (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ en, hash: "#is=999" }); await k.bekle();
    const b = kutu(k);
    assert.equal(b.className, "sheet kq-durum-kutu ck-durum ck-durum--hata");
    assert.equal(b.querySelector("h2").textContent, en ? "Post not found" : "Gönderi bulunamadı");
    assert.equal(b.querySelector(".ck-durum__metin").textContent, en ? "This post was not found. It may have been removed or belong to another account." : "Bu gönderi bulunamadı. Silinmiş ya da başka bir hesaba ait olabilir.");
    assert.deepEqual(dugmeler(b).map((x) => x.textContent + "|" + x.className), [en ? "Back to the queue|btn btn-cizgi" : "Kuyruğa dön|btn btn-cizgi"]);
    assert.equal(b.querySelector(".ck-durum__kod").textContent, en ? "Code: not_found" : "Kod: not_found");
    assert.equal(b.getAttribute("role"), null);
  }
});

test("3e kalıntı hata (ykux9 inceleme 5): olağan Planlandı'da last_error var, yeniden deneme saati yok → uyarı kutusu bir kez, kod ayrı satırda, Son hata tekrar etmez; temiz plan ve Yeniden denenecek'te yok (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ en, hash: "#is=50", isler: [is(50, "planlandi", { platform: "instagram", media_url: "https://ornek.test/a.jpg", last_error: "ig_quota" }), is(51, "planlandi"), is(52, "planlandi", { attempts: 1, last_error: "li_5xx", next_try_at: Z(dk(30)) })] });
    await k.bekle();
    const kal = k.kok.querySelectorAll("[data-kq-kalinti]");
    assert.equal(kal.length, 1, "kalıntı kutusu tek");
    assert.equal(kal[0].className, "ck-uyari ck-uyari--uyari kq-gecis");
    assert.equal(kal[0].querySelector(".ck-uyari__metin").textContent, en ? "One attempt did not go through: The Instagram daily posting limit is reached." : "Bir deneme olmadı: Instagram günlük paylaşım sınırı doldu.", "inceleme 3: yeniden deneme saati yok, 'yeniden denenir' sözü yok");
    assert.equal(kal[0].querySelector(".ck-durum__kod").textContent, en ? "Code: ig_quota" : "Kod: ig_quota");
    assert.ok(!k.kok.querySelectorAll("dt").some((x) => /^(Son hata|Last error)$/.test(x.textContent)), "Teknik ayrıntılar'da Son hata tekrar yok");
    assert.equal(k.kok.querySelectorAll(".bildirim").length, 0);
    await k.git("#is=51");
    assert.equal(k.kok.querySelectorAll("[data-kq-kalinti]").length, 0, "temiz planda kutu yok");
    await k.git("#is=52");
    assert.equal(k.kok.querySelectorAll("[data-kq-kalinti]").length, 0, "Yeniden denenecek'te geçiş kutusu yeter");
    assert.equal(k.kok.querySelectorAll(".kq-gecis").length, 1);
  }
});

/* ---------- 4 · boş ---------- */
test("4 boş kuyruk: ck-durum + takvim ikonu; araç çubuğunda düğme yok; #yeni'ye tek ad 'Gönderi yaz' / 'Write a post'; tek birincil (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ en, isler: [] }); await k.bekle();
    assert.equal(ust(k).querySelectorAll(".btn").length, 0, "Gönderi ekle kalktı");
    const b = k.kok.querySelector(".kq-bos");
    assert.equal(b.className, "sheet kq-bos ck-durum");
    assert.deepEqual(b.children.map((c) => c.className), ["ck-durum__ikon", "ck-durum__baslik", "ck-durum__metin", "ck-durum__eylem kq-dugmeler"]);
    assert.deepEqual(b.children[0].children[0].children.map((p) => p.getAttribute("d")), ["M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z", "M3 10h18M8 3v4M16 3v4"], "raydaki Yayın kuyruğu ikonu");
    assert.equal(b.children[1].textContent, en ? "The queue is empty" : "Kuyruk boş");
    assert.deepEqual(dugmeler(k.kok).map((x) => x.textContent + "|" + x.className),
      en ? ["Pick from history|btn btn-ana", "Write a post|btn btn-cizgi", "Write a draft in Studio|btn btn-cizgi"] : ["Geçmişten seç|btn btn-ana", "Gönderi yaz|btn btn-cizgi", "Stüdyo'da taslak üret|btn btn-cizgi"]);
    const yeni = k.kok.querySelectorAll("a").filter((a) => /#yeni$/.test(a.getAttribute("href") || ""));
    assert.deepEqual(yeni.map((a) => a.textContent), [en ? "Write a post" : "Gönderi yaz"], "#yeni'ye tek ad");
    assert.equal(k.kok.querySelectorAll(".bildirim").length, 0);
  }
  assert.doesNotMatch(kes(K, "function bosGoster("), /Kendim yazacağım|I will write it/);
});

/* ---------- 5 · HTML ---------- */
test("5 HTML: statik iskelet (TR + EN; liste biçimi, satır içi stil yok, görünür metin yok), 503 kartında rozet yok ve metin aynen, kuyrukta .bildirim yok", () => {
  const M = {
    tr: { sr: "Kuyruk yükleniyor…", sekme: ["Liste", "Takvim"], gor: "Görünüm", h2: "Otomatik paylaşım yakında açılıyor",
      yazi: "LinkedIn ve Instagram yayın izinleri onaylanınca bu sayfadan taslaklarını gün ve saat seçerek planlayabileceksin. O zamana kadar taslaklarını Stüdyo’da üret, İçerik geçmişi’nden kopyalayıp elle paylaş.",
      not: "Planlamak istediğin taslak: <span id=\"kq-taslak-no\"></span>. Yayın açıldığında bu taslağı gün ve saat seçerek kuyruğa alabileceksin; şimdilik İçerik geçmişi’nden kopyalayıp elle paylaşabilirsin.", rozet: "Henüz açık değil" },
    en: { sr: "Loading the queue…", sekme: ["List", "Calendar"], gor: "View", h2: "Automatic publishing is coming soon",
      yazi: "Once LinkedIn and Instagram approve our publishing access, you can schedule your drafts here by picking a day and time. Until then, create drafts in the Studio and copy them from Content history to share yourself.",
      not: "Draft you want to schedule: <span id=\"kq-taslak-no\"></span>. When publishing opens, you can queue this draft by picking a day and time; for now you can copy it from Content history and share it yourself.", rozet: "Not open yet" },
  };
  for (const [d, h] of Object.entries(SAYFA)) {
    const m = M[d];
    const i = h.indexOf('<div id="kq-kok"'), j = h.indexOf("</noscript>", i), kokH = h.slice(i, j);
    assert.ok(kokH.includes('aria-busy="true"'));
    assert.ok(kokH.includes('<p class="sr" data-boot>' + m.sr + "</p>"));
    assert.ok(kokH.includes('<nav class="kq-sekmeler" aria-label="' + m.gor + '"><a class="kq-sekme" href="#liste">' + m.sekme[0] + '</a><a class="kq-sekme" href="#takvim">' + m.sekme[1] + "</a></nav>"));
    assert.equal((kokH.match(/data-boot/g) || []).length, 3, d + " üç boot öğesi");
    assert.equal((kokH.match(/class="kq-isk-satir"/g) || []).length, 5);
    assert.equal((kokH.match(/class="tq-kart tq-isk-kart"/g) || []).length, 1);
    assert.ok(kokH.includes('<div class="kq-yuk-ic tq-iki" aria-hidden="true">'));
    assert.doesNotMatch(kokH, /style=|bildirim|id="kq-yukleniyor"/, d);
    assert.ok(h.includes('<noscript><div class="ck-uyari ck-uyari--uyari"><div class="ck-uyari__govde"><p class="ck-uyari__metin">'), d + " noscript kit uyarısı");
    const y = h.slice(h.indexOf('<section class="sheet kq-panel kq-yakinda"'), h.indexOf("</section>", h.indexOf('id="kq-yakinda"')));
    assert.doesNotMatch(y, /rozet|pl-et/, d + " rozet kalktı");
    assert.ok(!h.includes(m.rozet), d);
    assert.ok(y.includes('<h2 id="kq-yakinda-b" tabindex="-1">' + m.h2 + "</h2>"));
    assert.ok(y.includes('<p class="kq-yk-yazi">' + m.yazi + "</p>"), d + " metin aynen");
    assert.ok(y.includes('<div class="ck-uyari kq-taslak-not" id="kq-taslak-not" hidden><div class="ck-uyari__govde"><p class="ck-uyari__metin">' + m.not + "</p></div></div>"), d + " not metni aynen, kit uyarı");
    assert.doesNotMatch(y, /bildirim/);
  }
  // kuyruk betiğinde dolgulu .bildirim yalnız hata tonunda (form hatası); yükleniyor ve sayfa hatası kit sınıflarında
  assert.deepEqual([...K.matchAll(/class: 'bildirim[^']*'/g)].map((m) => m[0]), ["class: 'bildirim bildirim-hata'", "class: 'bildirim bildirim-hata'", "class: 'bildirim bildirim-hata'"]);
  assert.doesNotMatch(K, /kq-yukleniyor|Loading the queue/);
});

/* ---------- 6 · kaynak ---------- */
test("6 kaynak: CSS bloğu (token, gradyan yok, ≤ 560 dikey 48 px, kod satırı kit yazısında), satır içi stil / HTML dizesi yok, ?v", () => {
  const i = KC.indexOf("/* ---------- 22 · ykux10"), j = KC.indexOf("/* ---------- E5 ·");
  assert.ok(i > KC.indexOf("21 · ykux9") && j > i, "ykux9'dan sonra, E5 sonda");
  const blok = KC.slice(i, j);
  assert.doesNotMatch(blok.replace(/@media \([^)]*\)/g, ""), /#[0-9a-f]{3,8}\b|!important|z-index|--accent|amber|\d+px|linear-gradient|(^|[;{\s])order\s*:/i, "ham px yalnız medya koşulunda");
  assert.match(blok, /@media \(max-width:560px\)\{\n  \.kq-bos>\.kq-dugmeler\{flex-direction:column;align-items:stretch;width:100%\}\n  \.kq-bos>\.kq-dugmeler>\.btn\{min-height:var\(--s-px48\)\}\n\}/);
  assert.match(blok, /\.kq-yakinda>\.ck-uyari\[hidden\]\{display:none\}/);
  assert.doesNotMatch(KC, /\.kq-bos::before|\.kq-durum-kutu>\.bildirim|\.kq-yakinda>\.bildirim|\.kq-panel-ust \.pl-et/, "eski simge ve ölü kurallar kalktı");
  assert.match(KC, /\.kq-bos>p,\.kq-durum-kutu>p:not\(\.ck-durum__kod\)\{/, "kod satırı kit yazısında kalır");
  assert.match(blok, /\.kq-bos>p,\.kq-durum-kutu>p\{text-wrap:pretty\}/, "inceleme 6: tek sözcük alt satıra düşmez");
  for (const ad of ["iskelet", "iskSatirlar", "isk", "yukleniyor", "sayfaHata", "bosGoster", "ustCubuk"]) assert.doesNotMatch(kes(K, "function " + ad + "("), /innerHTML|insertAdjacentHTML|\.style\b|style:/, ad);
  assert.match(kes(K, "function yukleniyor("), /if \(ilk \|\| var0\) ciz\(\); else yukZ = setTimeout\(ciz, YUK_MS\);/);
  assert.match(K, /var YUK_MS = 300,/);
  assert.doesNotMatch(K, /kilitliMi|Viral/);
  for (const [d, h] of Object.entries(SAYFA)) {
    assert.equal(h.split('/assets/studyo-kuyruk.js?v=f55"').length - 1, 1, d);
    assert.equal(h.split('/assets/studyo-kuyruk.css?v=f46"').length - 1, 1, d);
    assert.doesNotMatch(h, /studyo-kuyruk\.js\?v=f3\d"|studyo-kuyruk\.css\?v=f3[0-6]"/, d);
  }
});
