// node --test src/smc-kuyruk-ykux9.test.mjs — Yayın kuyruğu ykux9: ayrıntı iskeleti (YOL ykux9; A-4.1/4.2/4.4/4.5, A-8.2, A-9.2, D-3.1,
// §2-O1/O4/O8) + ykux8 inceleme 6 (saati geçmiş işte "Sıradaki adım").
// Gerçek studyo-kuyruk.js küçük bir DOM saplamasıyla vm'de (ykux8 düzeni); /publish/* sahte, olaylar iş başına verilebilir; cihaz saat
// dilimi Date.getTimezoneOffset + Intl.DateTimeFormat saplamasıyla (ykux5 düzeni).
// 1) DOM sırası: eylem → önizleme → bilgiler → geçmiş (kq-sol / kq-sag yok); ≥1024 önizleme ızgara alanıyla solda (CSS order yok).
// 2) Durum tek yerde: eylem kartının başında ikon + ad + cümle; Bilgiler'de Durum yok; başlık rozeti yalnız dar ekranda (kq-bas-rozet).
//    Durum adı ≤ 2 (başlık rozeti + kart), hata cümlesi ≤ 2 (kutu + Geçmiş); kod ck-durum__kod satırında.
// 3) Bilgiler: yalnız önizlemede olmayanlar; Teknik ayrıntılar (details) içinde kimlik, iş no, deneme, oluşturuldu; Son hata yalnız
//    başka yerde okunmadıysa.
// 4) Zaman: plan uzun, olaylar göreli kısa (Bugün / Dün), <time datetime title>; cihaz İstanbul değilse "Senin saatinle …".
// 5) Yayın anı olaylardan (to_state yayinlandi); user_done ise "Elle işaretlendi".
// 6) Ayrıntı yüklenemezse "Gönderi yüklenemedi" + Tekrar dene + Kuyruğa dön.
// 7) Kaynak: CSS bloğu, satır içi stil / HTML dizesi yok, ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const TK = oku("assets/tasarim-kuyruk.css"); // tas2-kuyruk: yerleşim kuralları sayfanın kendi dosyasında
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
const is = (id, state, ek = {}) => ({ id, rid: "r" + id, platform: "linkedin", state, body: "Gönderi #" + id, media_url: null, media_type: "image", run_at: Z(dk(ek.dk ?? 600)), approved_at: state === "planlandi" || state === "yayinlandi" ? Z(dk(-60)) : null, attempts: 0, next_try_at: null, last_error: null, remote_id: null, created_at: Z(dk(-3000)), updated_at: Z(dk(ek.upd ?? -30)), platform_opts: null, ...ek });
const temel = () => [
  is(40, "taslak", { dk: 1500 }), is(30, "onay_bekliyor", { upd: -20 }), is(41, "planlandi", { dk: 900 }), is(46, "yayinlaniyor", { dk: -2 }),
  is(43, "yayinlandi", { dk: -200, upd: -190 }), is(23, "basarisiz", { dk: -200, upd: -190, last_error: "li_forbidden", attempts: 1 }),
  is(25, "kontrol", { dk: -400, upd: -390, last_error: "lease_expired" }), is(42, "iptal", { dk: -3000 }),
  is(32, "onay_bekliyor", { last_error: "account_changed", dk: 1200 }), is(47, "planlandi", { dk: -30 }),
];
function kur({ hash = "#liste", isler = temel(), en = false, creator = null, olaylar = {}, hataGet = false, cihaz = { bolge: "Europe/Istanbul", ofset: 180 } } = {}) {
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
    if (m && !m[2] && yontem === "GET" && hataGet) return [500, { ok: false, error: "server" }];
    if (m && !j) return [404, { ok: false, error: "not_found" }];
    if (m && !m[2] && yontem === "GET") return [200, { ok: true, job: j, events: olaylar[j.id] || [{ at: j.created_at, from_state: null, to_state: "taslak", note: "created", by: "user" }] }];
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
    getComputedStyle: () => ({ paddingLeft: "0" }), Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(AN); } static now() { return AN; } getTimezoneOffset() { return -cihaz.ofset; } },
    Intl: { ...Intl, DateTimeFormat: function () { return { resolvedOptions: () => ({ timeZone: cihaz.bolge }) }; } }, Promise, Map, Set, URL, JSON, Math, Array, Object, String, Number, RegExp, Uint8Array, TextEncoder, btoa: (s) => Buffer.from(s, "binary").toString("base64"), console,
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

const satirlar = (kap, sec) => kap.querySelectorAll(sec).map((d) => d.querySelector("dt").textContent);
const ustBilgi = (k) => satirlar(k.kok, ".kq-bilgi > dl > div");
const teknik = (k) => satirlar(k.kok, ".kq-teknik > dl > div");
const dd = (k, sec, dt) => { const r = k.kok.querySelectorAll(sec).find((d) => d.querySelector("dt").textContent === dt); return r ? r.querySelector("dd") : null; };
const harf = (c) => !!c && c.toLowerCase() !== c.toUpperCase();
// tam sözcük sayımı (Sırada ≠ Sıradaki); önizleme ve Geçmiş hariç tutulabilir
function say(metin, s) { let n = 0, i = metin.indexOf(s); while (i >= 0) { if (!harf(metin[i - 1]) && !harf(metin[i + s.length])) n++; i = metin.indexOf(s, i + 1); } return n; }
const ustMetin = (k) => k.kok.children.filter((c) => !c.classList.contains("kq-ayrinti")).map((c) => c.textContent).join(" ") + " " +
  k.kok.querySelector(".kq-ayrinti").children.filter((c) => !c.classList.contains("kq-onizleme-kap") && !c.classList.contains("kq-gecmis-kap")).map((c) => c.textContent).join(" ");
const BASARISIZ_OLAY = (id) => [
  { at: Z(dk(-190)), from_state: "yayinlaniyor", to_state: "basarisiz", note: "li_forbidden", by: "system" },
  { at: Z(dk(-195)), from_state: "planlandi", to_state: "yayinlaniyor", note: "claimed", by: "system" },
  { at: Z(dk(-3000)), from_state: null, to_state: "taslak", note: "created", by: "user" },
];

/* ---------- 1 · DOM sırası ---------- */
test("1 DOM sırası: eylem → önizleme → bilgiler → geçmiş; durum başlığı kartın başında; kq-sol / kq-sag yok (TR + EN)", async () => {
  for (const en of [false, true]) for (const id of [40, 30, 41, 46, 43, 23, 25, 42, 32, 47]) {
    const k = kur({ hash: "#is=" + id, en }); await k.bekle();
    const ay = k.kok.querySelector(".kq-ayrinti");
    assert.deepEqual(ay.children.map((c) => c.className.split(" ").find((x) => /^kq-(eylem|onizleme-kap|bilgi|gecmis-kap)$/.test(x))), ["kq-eylem", "kq-onizleme-kap", "kq-bilgi", "kq-gecmis-kap"], "#" + id);
    assert.equal(k.kok.querySelector(".kq-sol, .kq-sag"), null);
    const e = eylem(k);
    assert.equal(e.children[0].tagName, "H3");
    assert.ok(e.children[1].classList.contains("kq-durum-bas"), "#" + id + " durum başlığı h3'ün hemen altında");
  }
  assert.doesNotMatch(K + KC, /kq-sol|kq-sag/);
  const ay = kes(K, "function ayrintiGoster(");
  assert.match(ay, /kok\.appendChild\(h\('div', \{ class: 'kq-ayrinti' \}, \[eylem, onizleme\(j\), bilgi, gecmisKap\]\)\);/);
});

/* ---------- 2 · durum tek yerde ---------- */
test("2a durum başlığı: ikon (aria-hidden svg) + ad + cümle, ton sınıfı ve data-durum; Bilgiler'de Durum yok; başlık rozeti kq-bas-rozet (TR + EN)", async () => {
  const bek = {
    40: ["taslak", "notr", "Taslak", "Henüz onaya gönderilmedi. Gönderdiğinde onayını bekler; onaylamadan yayınlanmaz."],
    30: ["onay_bekliyor", "uyari", "Onay bekliyor", "Onaylarsan seçilen saatte yayınlanır; onaylamazsan hiçbir şey yayınlanmaz."],
    41: ["planlandi", "notr", "Planlandı", "Saati gelince kendiliğinden yayınlanır."],
    46: ["yayinlaniyor", "bilgi", "Yayınlanıyor", "Sonuç birkaç dakika içinde burada görünür."],
    23: ["basarisiz", "hata", "Başarısız", undefined],
    25: ["kontrol", "uyari", "Kontrol et", "Sonuç belirsiz: gönderi yayınlanmış olabilir."],
    42: ["iptal", "sessiz", "İptal edildi", "Bu gönderi yayınlanmayacak."],
  };
  for (const [id, [kod, tonu, ad, cumle]] of Object.entries(bek)) {
    const k = kur({ hash: "#is=" + id }); await k.bekle();
    const b = eylem(k).querySelector(".kq-durum-bas");
    assert.equal(b.getAttribute("data-durum"), kod, "#" + id);
    assert.ok(b.classList.contains("kq-durum-bas--" + tonu), "#" + id + " " + b.className);
    const ik = b.querySelector(".kq-durum-ikon");
    assert.equal(ik.getAttribute("aria-hidden"), "true");
    assert.equal(ik.children[0].tagName, "SVG");
    assert.equal(b.querySelector(".kq-durum-ad").textContent, ad);
    assert.equal((b.querySelector(".kq-durum-metin") || {}).textContent, cumle, "#" + id);
    assert.ok(!ustBilgi(k).includes("Durum") && !teknik(k).includes("Durum"), "#" + id + " Bilgiler'de Durum yok");
    const r = k.kok.querySelector(".kq-ayrinti-bas .kq-bas-rozet");
    assert.ok(r, "başlık rozeti dar ekran sınıfıyla");
    assert.equal(k.kok.querySelectorAll(".kq-bilgi .rozet, .kq-bilgi .kq-rozet").length, 0);
  }
  const en = kur({ hash: "#is=30", en: true }); await en.bekle();
  assert.equal(eylem(en).querySelector(".kq-durum-ad").textContent, "Awaiting approval");
  assert.equal(eylem(en).querySelector(".kq-durum-metin").textContent, "If you approve, it is published at the chosen time; otherwise nothing is published.");
  assert.equal(eylem(en).querySelectorAll(".kq-durum-bas").length, 1);
});

test("2b durum adı ≤ 2 (başlık rozeti + kart), hata cümlesi ≤ 2 (kutu + Geçmiş); kod yalnız ck-durum__kod satırında (TR + EN)", async () => {
  for (const en of [false, true]) {
    for (const id of [40, 30, 41, 46, 43, 23, 25, 42, 32, 47]) {
      const k = kur({ hash: "#is=" + id, en, olaylar: { 23: BASARISIZ_OLAY(23) } }); await k.bekle();
      const ad = eylem(k).querySelector(".kq-durum-ad").textContent;
      assert.ok(say(ustMetin(k), ad) <= 2, "#" + id + " " + ad + " " + say(ustMetin(k), ad));
    }
    const k = kur({ hash: "#is=23", en, olaylar: { 23: BASARISIZ_OLAY(23) } }); await k.bekle();
    const hm = en ? "LinkedIn did not allow this post; check the account permissions." : "LinkedIn bu gönderi için izin vermedi; hesap izinlerini kontrol et.";
    assert.equal(k.kok.textContent.split(hm).length - 1, 2, "kutu + Geçmiş");
    assert.equal(k.kok.querySelector(".kq-gecmis-kap").textContent.split(hm).length - 1, 1);
    const hk = eylem(k).querySelector(".ck-uyari--hata");
    assert.equal(hk.querySelector(".ck-uyari__metin").textContent, hm);
    assert.equal(hk.querySelector(".ck-durum__kod").textContent, (en ? "Code: " : "Kod: ") + "li_forbidden");
    assert.equal(teknik(k).includes(en ? "Last error" : "Son hata"), false);
    const kk = kur({ hash: "#is=25", en }); await kk.bekle();
    assert.equal(eylem(kk).querySelector(".ck-uyari--uyari .ck-durum__kod").textContent, (en ? "Code: " : "Kod: ") + "lease_expired");
    assert.doesNotMatch(eylem(kk).querySelectorAll(".ck-uyari__metin").map((x) => x.textContent).join(" "), /lease_expired/);
  }
  // kaldırılan işin öneki kod satırında görünmez; tanınmayan biçim satır çizmez
  const ks = kes(K, "function kodGecerli(");
  assert.match(ks, /k\.indexOf\(KALDIR_ONEK\) === 0/);
  assert.match(ks, /\/\^\[a-z0-9_:\]\{1,80\}\$\/i\.test\(k\)/);
  assert.match(kes(K, "function kodSatiri("), /var k = kodGecerli\(kod\);/);
});

test("2c inceleme 1: kod satırı çizilen kutuda metin kodu parantezle bir daha yazmaz (başarısız, kontrol, yeniden); Geçmiş aynen (TR + EN)", async () => {
  const isler = [
    is(60, "basarisiz", { platform: "instagram", dk: -200, upd: -190, last_error: "ig_container_error:2207026", attempts: 1 }),
    is(61, "basarisiz", { dk: -200, upd: -190, last_error: "garip_kod", attempts: 1 }),
    is(62, "basarisiz", { dk: -200, upd: -190, last_error: "max_attempts:li_500", attempts: 5 }),
    is(63, "kontrol", { dk: -400, upd: -390, last_error: "li_422:FIELD_LENGTH_TOO_LONG" }),
    is(64, "planlandi", { dk: -20, last_error: "li_503", attempts: 1, next_try_at: Z(dk(30)) }),
    is(65, "basarisiz", { dk: -200, upd: -190, last_error: "tuhaf kod!", attempts: 1 }),
  ];
  const bek = {
    60: [["Instagram medyayı işleyemedi; dosya biçimini, süresini ve boyutunu kontrol et.", "ig_container_error:2207026"],
      ["Instagram could not process the media; check the file format, length and size.", "ig_container_error:2207026"]],
    61: [["Bilinmeyen hata.", "garip_kod"], ["Unknown error.", "garip_kod"]],
    62: [["Birkaç deneme başarısız oldu (LinkedIn geçici bir hata verdi).", "max_attempts:li_500"], ["Several attempts failed (LinkedIn returned a temporary error).", "max_attempts:li_500"]],
    63: [["LinkedIn gönderiyi kabul etmedi; metni ve medyayı kontrol et.", "li_422:FIELD_LENGTH_TOO_LONG"], ["LinkedIn did not accept the post; check the text and media.", "li_422:FIELD_LENGTH_TOO_LONG"]],
  };
  for (const en of [false, true]) {
    for (const [id, d] of Object.entries(bek)) {
      const [metin, kod] = d[en ? 1 : 0];
      const k = kur({ hash: "#is=" + id, isler, en }); await k.bekle();
      const kutu = eylem(k).querySelector(".ck-uyari");
      assert.equal(kutu.querySelector(".ck-uyari__metin").textContent, metin, "#" + id);
      assert.equal(kutu.querySelector(".ck-durum__kod").textContent, (en ? "Code: " : "Kod: ") + kod, "#" + id);
      assert.equal(kutu.textContent.split(kod).length - 1, 1, "#" + id + " kod kutuda bir kez");
    }
    // yeniden denenecek (ykux1 geçiş kutusu): metinde "(503)" yok, kod satırında var
    const y = kur({ hash: "#is=64", isler, en }); await y.bekle();
    const g = eylem(y).querySelector(".kq-gecis");
    assert.match(g.querySelector(".ck-uyari__metin").textContent, en ? /One attempt did not go through: LinkedIn returned a temporary error\. / : /Bir deneme olmadı: LinkedIn geçici bir hata verdi\. /);
    assert.doesNotMatch(g.querySelector(".ck-uyari__metin").textContent, /503/);
    assert.equal(g.querySelector(".ck-durum__kod").textContent, (en ? "Code: " : "Kod: ") + "li_503");
    // tanınmayan biçim kod satırı çizmez; kod metinde kalır
    const t = kur({ hash: "#is=65", isler, en }); await t.bekle();
    const tk = eylem(t).querySelector(".ck-uyari--hata");
    assert.equal(tk.querySelector(".ck-durum__kod"), null);
    assert.equal(tk.querySelector(".ck-uyari__metin").textContent, (en ? "Unknown error" : "Bilinmeyen hata") + " (tuhaf kod!).");
  }
  // Geçmiş ve "Son hata" sonHata'nın kodlu metnini kullanır (değişmedi)
  const k = kur({ hash: "#is=60", isler, olaylar: { 60: [{ at: Z(dk(-190)), from_state: "yayinlaniyor", to_state: "basarisiz", note: "ig_container_error:2207026", by: "system" }] } }); await k.bekle();
  assert.match(k.kok.querySelector(".kq-gecmis-kap").textContent, /\(Instagram kodu 2207026\)/);
});

test("2d inceleme 6: Sırada / Yayınlanıyor nabız noktası geniş ekranda durum adının yanında (dar ekranda rozette)", async () => {
  const isler = [...temel(), is(66, "planlandi", { dk: -2 })];
  for (const [id, var_] of [[46, true], [66, true], [47, false], [41, false], [23, false]]) {
    const k = kur({ hash: "#is=" + id, isler }); await k.bekle();
    assert.equal(eylem(k).querySelector(".kq-durum-bas").classList.contains("kq-durum-bas--nokta"), var_, "#" + id);
  }
  assert.match(KC, /@media \(min-width:769px\)\{\.kq-durum-bas--nokta \.kq-durum-ad::after\{[^}]*animation:kq-nabiz/);
  assert.match(KC, /@media \(min-width:769px\) and \(prefers-reduced-motion:reduce\)\{\.kq-durum-bas--nokta \.kq-durum-ad::after\{animation:none\}\}/);
  assert.match(KC, /@media \(min-width:769px\) and \(forced-colors:active\)\{\.kq-durum-bas--nokta \.kq-durum-ad::after\{forced-color-adjust:none;background:CanvasText\}\}/);
});

/* ---------- 3 · Bilgiler ---------- */
test("3a Bilgiler yalnız önizlemede olmayanlar; Teknik ayrıntılar (kapalı details) kimlik, iş no, deneme, oluşturuldu (TR + EN)", async () => {
  const isler = [...temel(), is(44, "yayinlandi", { platform: "instagram", media_url: "https://cdn.ornek.com/m/1.jpg", remote_id: "17890000000000001", dk: -300, upd: -250 })];
  const k43 = kur({ hash: "#is=44", isler }); await k43.bekle();
  assert.deepEqual(ustBilgi(k43), ["Gün ve saat", "Onaylandı"]);
  assert.deepEqual(teknik(k43), ["Gönderi kimliği", "İş no", "Oluşturuldu"]);
  const d = k43.kok.querySelector(".kq-bilgi details.kq-teknik");
  assert.equal(d.open, undefined, "kapalı başlar");
  assert.equal(d.querySelector("summary").textContent, "Teknik ayrıntılar");
  assert.equal(dd(k43, ".kq-teknik > dl > div", "Gönderi kimliği").textContent, "17890000000000001");
  for (const yok of ["Kanal", "Biçim", "Medya türü", "Durum", "Son hata", "Gönderi kimliği"]) assert.ok(!ustBilgi(k43).includes(yok), yok);
  const k23 = kur({ hash: "#is=23", en: true }); await k23.bekle();
  assert.deepEqual(ustBilgi(k23), ["Day and time"]);
  assert.deepEqual(teknik(k23), ["Job no.", "Attempts", "Created"]);
  assert.equal(k23.kok.querySelector(".kq-teknik summary").textContent, "Technical details");
  const ay = kes(K, "function ayrintiGoster(");
  assert.doesNotMatch(ay, /'Kanal', 'Channel'|'Medya türü'|'TikTok görünürlüğü'|durumRozet\(j, true\)/);
  assert.match(ay, /var teknikAcik = sessiz && !!kok\.querySelector\('details\.kq-teknik\[open\]'\);/, "yerinde çizimde açık kalır");
  assert.match(ay, /if \(teknikAcik\) teknik\.open = true;/);
});

test("3b Son hata yalnız başka yerde okunmadıysa Teknik ayrıntılar'da (kutu ya da Geçmiş varsa yok)", async () => {
  const kal = is(48, "iptal", { last_error: "dismissed:li_forbidden", dk: -300 });
  const a = kur({ hash: "#is=48", isler: [kal] }); await a.bekle();
  assert.equal(dd(a, ".kq-teknik > dl > div", "Son hata").textContent, "LinkedIn bu gönderi için izin vermedi; hesap izinlerini kontrol et.");
  const b = kur({ hash: "#is=48", isler: [kal], olaylar: { 48: [{ at: Z(dk(-10)), from_state: "basarisiz", to_state: "iptal", note: "dismissed", by: "user" }, ...BASARISIZ_OLAY(48)] } }); await b.bekle();
  assert.equal(dd(b, ".kq-teknik > dl > div", "Son hata"), null, "Geçmiş'te okunuyor");
  for (const id of [23, 25, 32]) {
    const k = kur({ hash: "#is=" + id }); await k.bekle();
    assert.equal(dd(k, ".kq-teknik > dl > div", "Son hata"), null, "#" + id + " kutuda okunuyor");
  }
});

/* ---------- 4 · zaman ---------- */
test("4a zaman: başlık ve Gün ve saat uzun, olaylar göreli kısa (Bugün / Dün); hepsi <time datetime (+03:00) title> (TR + EN)", async () => {
  const ol = [{ at: Z(dk(-1440)), from_state: "taslak", to_state: "onay_bekliyor", note: "submitted", by: "user" }, { at: Z(dk(-3000)), from_state: null, to_state: "taslak", note: "created", by: "user" }];
  for (const en of [false, true]) {
    const k = kur({ hash: "#is=41", en, olaylar: { 41: ol } }); await k.bekle();
    // 41: run_at AN + 900 dk = 26 Aralık Cumartesi 03:00 İstanbul; onay AN − 60 dk = bugün 11:00; oluşturma AN − 3000 dk = 23 Aralık 10:00
    const bt = k.kok.querySelector(".kq-ayrinti-bas h2 time");
    assert.equal(bt.getAttribute("datetime"), "2026-12-26T03:00+03:00");
    assert.equal(bt.getAttribute("title"), en ? "Saturday 26 December 2026, 03:00 (Istanbul)" : "26 Aralık 2026 Cumartesi, 03:00 (İstanbul)");
    assert.equal(bt.textContent, en ? "Saturday 26 December, 03:00" : "26 Aralık Cumartesi, 03:00");
    const gs = dd(k, ".kq-bilgi > dl > div", en ? "Day and time" : "Gün ve saat");
    assert.equal(gs.textContent, en ? "Saturday 26 December, 03:00 (Istanbul)" : "26 Aralık Cumartesi, 03:00 (İstanbul)");
    assert.equal(gs.querySelector("time").getAttribute("datetime"), "2026-12-26T03:00+03:00");
    assert.equal(gs.querySelector(".kq-cihaz-saat"), null, "cihaz İstanbul: ek satır yok");
    const on = dd(k, ".kq-bilgi > dl > div", en ? "Approved" : "Onaylandı").querySelector("time");
    assert.equal(on.textContent, en ? "Today 11:00" : "Bugün 11:00");
    assert.equal(on.getAttribute("datetime"), "2026-12-25T11:00+03:00");
    assert.equal(on.getAttribute("title"), en ? "Friday 25 December 2026, 11:00 (Istanbul)" : "25 Aralık 2026 Cuma, 11:00 (İstanbul)");
    assert.equal(dd(k, ".kq-teknik > dl > div", en ? "Created" : "Oluşturuldu").textContent, en ? "23 Dec, 10:00" : "23 Ara 10:00");
    assert.deepEqual(metinler(k.kok, ".kq-gecmis-zaman"), en ? ["Yesterday 12:00", "23 Dec, 10:00"] : ["Dün 12:00", "23 Ara 10:00"]);
    assert.ok(k.kok.querySelectorAll(".kq-gecmis-zaman").every((s) => s.children[0].tagName === "TIME" && /\+03:00$/.test(s.children[0].getAttribute("datetime"))));
  }
});

test("4b cihaz saati İstanbul değilse plan zamanının altında 'Senin saatinle …' (ykux5 cihazFarkDk; ikinci saat kaynağı yok) (TR + EN)", async () => {
  const sh = { bolge: "Asia/Shanghai", ofset: 480 };
  const k = kur({ hash: "#is=30", cihaz: sh }); await k.bekle();
  // 30: 25 Aralık Cuma 22:00 İstanbul → Şanghay +5 saat: 26 Aralık Cumartesi 03:00
  assert.equal(k.kok.querySelector(".kq-bilgi .kq-cihaz-saat").textContent, "Senin saatinle 26 Aralık Cumartesi, 03:00.");
  assert.equal(k.kok.querySelectorAll(".kq-cihaz-saat").length, 1);
  const e = kur({ hash: "#is=30", cihaz: sh, en: true }); await e.bekle();
  assert.equal(e.kok.querySelector(".kq-bilgi .kq-cihaz-saat").textContent, "Your time: Saturday 26 December, 03:00.");
  const ny = kur({ hash: "#is=30", cihaz: { bolge: "America/New_York", ofset: -300 } }); await ny.bekle();
  assert.equal(ny.kok.querySelector(".kq-cihaz-saat").textContent, "Senin saatinle 25 Aralık Cuma, 14:00.");
  const cs = kes(K, "function cihazSaati(");
  assert.match(cs, /cihazFarkDk\(ms\)/);
  assert.match(cs, /ist\(ms \+ dk \* DK_MS\)/);
  assert.doesNotMatch(cs, /Intl|getTimezoneOffset|toLocale/);
});

/* ---------- 5 · yayın anı ---------- */
test("5 yayın anı olaylardan (to_state yayinlandi, updated_at değil); user_done ise 'Elle işaretlendi' (TR + EN)", async () => {
  const yay = is(43, "yayinlandi", { dk: -200, upd: -5 });
  const ol = [{ at: Z(dk(-185)), from_state: "yayinlaniyor", to_state: "yayinlandi", note: null, by: "system" }, { at: Z(dk(-195)), from_state: "planlandi", to_state: "yayinlaniyor", note: "claimed", by: "system" }];
  for (const en of [false, true]) {
    const k = kur({ hash: "#is=43", en, isler: [yay], olaylar: { 43: ol } }); await k.bekle();
    const m = eylem(k).querySelector(".kq-durum-metin");
    assert.equal(m.textContent, en ? "Went live on LinkedIn: Today 08:55." : "LinkedIn'de yayına girdi: Bugün 08:55.");
    assert.equal(m.querySelector("time").getAttribute("datetime"), "2026-12-25T08:55+03:00");
    const el = kur({ hash: "#is=43", en, isler: [yay], olaylar: { 43: [{ at: Z(dk(-1500)), from_state: "kontrol", to_state: "yayinlandi", note: "user_done", by: "user" }] } }); await el.bekle();
    assert.equal(eylem(el).querySelector(".kq-durum-metin").textContent, en ? "Marked as published by hand: Yesterday 11:00." : "Elle işaretlendi: Dün 11:00.");
  }
  // olay yoksa updated_at yedeği
  const y = kur({ hash: "#is=43", isler: [yay] }); await y.bekle();
  assert.equal(eylem(y).querySelector(".kq-durum-metin").textContent, "LinkedIn'de yayına girdi: Bugün 11:55.");
  const ig = kur({ hash: "#is=45", isler: [is(45, "yayinlandi", { platform: "instagram", media_url: "https://cdn.ornek.com/m/1.jpg", upd: -5 })] }); await ig.bekle();
  assert.match(eylem(ig).querySelector(".kq-durum-metin").textContent, /^Instagram'da yayına girdi: /);
  assert.equal(eylem(ig).querySelectorAll(".ck-uyari--ok").length, 0, "ayrı ok kutusu yok");
});

/* ---------- 6 · yükleme hatası ---------- */
test("6 ayrıntı yüklenemezse 'Gönderi yüklenemedi' + Yeniden dene + Kuyruğa dön (ykux10: ikisi ikincil); liste hatası eski başlıkla (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ hash: "#is=30", en, hataGet: true }); await k.bekle();
    assert.equal(k.kok.querySelector("h2").textContent, en ? "The post could not be loaded" : "Gönderi yüklenemedi");
    assert.deepEqual(dugmeler(k.kok), en ? ["Try again", "Back to the queue"] : ["Yeniden dene", "Kuyruğa dön"]);
    assert.ok(bul(k.kok, en ? "Try again" : "Yeniden dene").classList.contains("btn-cizgi"), "ykux10: Yeniden dene ikincil");
    const geri = bul(k.kok, en ? "Back to the queue" : "Kuyruğa dön");
    assert.ok(geri.classList.contains("btn-cizgi"));
    assert.match(geri.getAttribute("href"), /#liste$/);
    assert.equal(k.kok.querySelectorAll(".btn-ana").length, 0, "ykux10: hata ekranında dolgulu düğme yok");
  }
  assert.equal((K.match(/sayfaHata\(res, my, null, \{ gonderi: true \}\)/g) || []).length, 1, "yalnız ayrıntı yüklemesi");
  assert.match(kes(K, "function sayfaHata("), /gonderi \? L\('Gönderi yüklenemedi', 'The post could not be loaded'\) : L\('Kuyruk yüklenemedi', 'The queue could not be loaded'\)/);
});

/* ---------- 7 · saati geçmiş iş ---------- */
test("7 saati geçmiş planlı iş (ykux8 inceleme 6): başlık 'Sıradaki adım', uyarı kutusu kalır, durum adı başlıkta (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ hash: "#is=47", en }); await k.bekle();
    assert.equal(eylem(k).querySelector("h3").textContent, en ? "Next step" : "Sıradaki adım");
    assert.match(eylem(k).querySelector(".kq-gecis.ck-uyari--uyari").textContent, en ? /^The time has passed but it has not been published yet\./ : /^Saati geçti ama henüz yayınlanmadı\./);
    assert.equal(eylem(k).querySelector(".kq-durum-ad").textContent, en ? "Queued" : "Sırada");
    assert.equal(eylem(k).classList.contains("kq-eylem-sakin"), false);
  }
  const p = kur({ hash: "#is=41" }); await p.bekle();
  assert.equal(eylem(p).querySelector("h3").textContent, "Durum", "saati gelmemiş planlı iş bekler");
});

/* ---------- 8 · kaynak ---------- */
test("8 kaynak: CSS bloğu (ızgara alanı, yapışkan önizleme, mobil yer tutucu, rozet, durum başlığı, teknik), satır içi stil / HTML dizesi yok, ?v", () => {
  const i = KC.indexOf("/* ---------- 21 · ykux9"), j = KC.indexOf("/* ---------- 22 · ykux10");
  assert.ok(i > 0 && j > i);
  const blok = KC.slice(i, j);
  assert.doesNotMatch(blok, /#[0-9a-f]{3,8}\b|!important|z-index|--accent|(^|[;{\s])order\s*:/i);
  for (const t of ["--ck-warn", "--ck-info", "--ck-ok", "--ck-bad"]) assert.ok(blok.includes("var(" + t + ")"), t);
  assert.match(blok, /@media \(min-width:769px\)\{\.kq-ayrinti-bas \.kq-bas-rozet\{display:none\}\}/);
  // tas2-kuyruk: oynatılamayan medya her genişlikte kısa kutu (önce yalnız telefonda)
  assert.match(TK, /\n\.kq-onizleme \.kq-gorsel:not\(:has\(video\)\)\{[^}]*aspect-ratio:auto;min-height:0;/);
  assert.match(blok, /\.kq-teknik>summary\{[^}]*min-height:var\(--kontrol\)/);
  assert.match(blok, /@media \(max-width:768px\)\{\.kq-teknik>summary\{min-height:var\(--dokunma\)\}\}/);
  // tas2-kuyruk: sayfa değil çerçevenin içi kayar; önizleme sahnede sabit, eylem panelin başında. Sabitleme hareket değil (kaydırma bağlı animasyon yok)
  assert.match(TK, /\.kq-ayrinti>\.kq-onizleme-kap\{grid-area:1 \/ 1 \/ span 3;position:sticky;top:0;/);
  assert.match(TK, /\.kq-ayrinti>\.kq-eylem\{grid-area:1 \/ 2\}/);
  assert.doesNotMatch(TK, /transition|animation/);
  for (const ad of ["durumBasi", "durumIkon", "cihazSaati", "goreliTarih", "zamanEl", "tamZaman", "kodSatiri"]) {
    const f = kes(K, "function " + ad + "(");
    assert.doesNotMatch(f, /innerHTML|insertAdjacentHTML|\.style\b|style:/, ad);
  }
  assert.doesNotMatch(kes(K, "function ayrintiGoster("), /innerHTML|insertAdjacentHTML|\.style\.|'style'|style:/);
  for (const [d, h] of Object.entries(SAYFA)) {
    assert.equal(h.split('/assets/studyo-kuyruk.js?v=f55"').length - 1, 1, d);
    assert.equal(h.split('/assets/studyo-kuyruk.css?v=f46"').length - 1, 1, d);
  }
});
