// node --test src/smc-kuyruk-ykux7.test.mjs — Yayın kuyruğu ykux7 (istemci yarısı; YOL ykux7 + ykux9 son madde, D-1.4, D-4.3, Y-1).
// Sunucu yarısı publish.test.mjs (held, stale_not_connected) ve publish-ozet.test.mjs'te (açık işlerin hepsi + done_limit).
// Gerçek studyo-kuyruk.js küçük bir DOM saplamasıyla vm'de (ykux9 düzeni); /publish/* sahte.
// 1) held (planlı işin kira engeli): not_connected / no_scope / breaker → uyarı kutusu nedeni ve eylemi söyler (Planlandı, Sırada, saati geçmiş,
//    Yeniden denenecek), "Sıradaki adım"; busy → saati gelmiş işte bilgi cümlesi. Bağlı hesaplar bağlantısı. TR + EN. Engel varken Bilgiler'de
//    "Sıradaki deneme … (bekletiliyor)"; engel gelince/kalkınca duyuru neden metniyle (Yenile ve canlı yoklama aynı anahtar).
// 2) Eski sunucu (held yok / null; done_limit yok): metinler ve ipucu ykux9/ykux5'teki gibi.
// 3) stale_not_connected: neden metni + "Hesabını yeniden bağla" adımı + ayrı kod satırı; kaldırılan (dismissed:) işte de neden okunur.
// 4) done_limit: "Son N yayınlanan ve iptal edilen gönderin gösteriliyor." bitmişler sınıra gelince o bölümün içinde.
// 5) imza: held doluyken imzaya girer (değişince yerinde çizim), boşken eski biçim. Kaynak: satır içi stil / HTML dizesi yok, ?v f50.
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
const is = (id, state, ek = {}) => ({ id, rid: "r" + id, platform: "linkedin", state, body: "Gönderi #" + id, media_url: null, media_type: "image", run_at: Z(dk(ek.dk ?? 600)), approved_at: state === "planlandi" || state === "yayinlandi" ? Z(dk(-60)) : null, attempts: 0, next_try_at: null, last_error: null, remote_id: null, created_at: Z(dk(-3000)), updated_at: Z(dk(ek.upd ?? -30)), platform_opts: null, ...ek });
// liste: yanıta eklenecek alanlar (done_limit); held: yalnız ayrıntı yanıtında (sunucu gibi), iş başına
function kur({ hash = "#liste", isler = [], en = false, liste = {}, held = {} } = {}) {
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
  const yanit = (yontem, yol) => {
    istek.push(yontem + " " + yol);
    if (yol === "/publish/jobs" && yontem === "GET") return [200, { ok: true, jobs: db, enabled: true, media_types: ["image", "video"], li_formats: ["image", "multi_image", "video", "document"], platforms: ["linkedin", "instagram", "tiktok"], media_upload: true, plan_required: null, ...liste }];
    const m = /^\/publish\/jobs\/(\d+)$/.exec(yol);
    const j = m && db.find((x) => x.id === +m[1]);
    if (m && !j) return [404, { ok: false, error: "not_found" }];
    if (m && yontem === "GET") return [200, { ok: true, job: { ...j, ...(j.id in held && { held: held[j.id] }) }, events: [{ at: j.created_at, from_state: null, to_state: "taslak", note: "created", by: "user" }] }];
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
    fetch: (u, o) => { const [st, g] = yanit(o.method, u.replace("https://api.ornek.test", "")); return Promise.resolve({ status: st, ok: st < 400, text: () => Promise.resolve(JSON.stringify(g)) }); },
    setTimeout: (f, ms) => { if (!(ms > 1000)) zaman.push(f); return zaman.length; }, clearTimeout() {}, requestAnimationFrame: (f) => { zaman.push(f); return 1; },
    getComputedStyle: () => ({ paddingLeft: "0" }), Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(AN); } static now() { return AN; } getTimezoneOffset() { return -180; } },
    Intl: { ...Intl, DateTimeFormat: function () { return { resolvedOptions: () => ({ timeZone: "Europe/Istanbul" }) }; } }, Promise, Map, Set, URL, JSON, Math, Array, Object, String, Number, RegExp, Uint8Array, TextEncoder, btoa: (s) => Buffer.from(s, "binary").toString("base64"), console,
  };
  win.document = document; win.location = loc;
  vm.createContext(ctx);
  vm.runInContext(K, ctx);
  const bekle = async () => { for (let i = 0; i < 40; i++) { await new Promise((r) => setImmediate(r)); while (zaman.length) zaman.shift()(); } };
  return { kok: kokEl, istek, bekle, db };
}
const eylem = (k) => k.kok.querySelector(".kq-eylem");
const kutular = (k) => eylem(k).querySelectorAll(".ck-uyari").filter((u) => !u.closest("[hidden]")); // gizli iptal onayı sayılmaz
const bagli = (kap) => kap.querySelectorAll("a").filter((a) => a.getAttribute("href") === "/hesap/baglantilar" || a.getAttribute("href") === "/en/hesap/connections");

// Planlandı (yarın), Sırada (2 dk önce), saati geçmiş Sırada (30 dk önce), Yeniden denenecek (bir deneme olmadı, sıradaki 20 dk sonra)
const ISLER = () => [
  is(1, "planlandi", { dk: 900 }), is(2, "planlandi", { dk: -2 }), is(3, "planlandi", { dk: -30 }),
  is(4, "planlandi", { dk: -60, attempts: 1, last_error: "li_500", next_try_at: Z(dk(20)) }),
];
const NEDEN = {
  // not_connected: hesap yok, hata durumunda ya da başka kimlik bağlı (sunucu üçünde de bu kodu verir); cümle üçüne de uyar
  not_connected: ["bu kanalda çalışan bir hesap bağlantın yok.", "there is no working account connection for this channel.", "Hesabını bağla ya da yeniden bağla: Bağlı hesaplar.", "Connect or reconnect your account: Connected accounts."],
  no_scope: ["bağlı hesabın paylaşım izni yok.", "the connected account has no posting permission.", "Hesabı yeniden bağlayıp paylaşım izni ver: Bağlı hesaplar.", "Reconnect it and allow posting: Connected accounts."],
  breaker: ["bu hesaptaki son 3 gönderi üst üste yayınlanamadı, sonrakiler bu yüzden bekletiliyor.", "the last 3 posts on this account failed in a row, so the next ones are on hold.",
    "Hesap bağlantını kontrol et (Bağlı hesaplar), sonra bu gönderiyi düzenleyip yeniden onayla.", "Check your account connection (Bağlı hesaplar), then edit this post and approve it again.".replace("Bağlı hesaplar", "Connected accounts")],
};
const ON = {
  1: ["Şu hâliyle saatinde yayınlanmaz: ", "As things stand, it won't be published on time: "],
  2: ["Saati geldi ama şu hâliyle yayınlanamaz: ", "It's time to post, but it can't be published as things stand: "],
  3: ["Saati geçti ama henüz yayınlanmadı: ", "The time has passed but it has not been published yet: "],
  4: ["Bir deneme olmadı: LinkedIn geçici bir hata verdi. Sıradaki deneme yapılamaz: ", "One attempt did not go through: LinkedIn returned a temporary error. The next attempt can't run: "],
};
const AD = { 1: ["Planlandı", "Scheduled"], 2: ["Sırada", "Queued"], 3: ["Sırada", "Queued"], 4: ["Yeniden denenecek", "Retrying"] };

/* ---------- 1 · held ---------- */
test("1a held engeli (not_connected, no_scope, breaker): her görünen durumda tek uyarı kutusu neden + eylem + Bağlı hesaplar; 'Sıradaki adım' (TR + EN)", async () => {
  for (const en of [false, true]) for (const [kod, [ntr, nen, etr, een]] of Object.entries(NEDEN)) for (const id of [1, 2, 3, 4]) {
    const k = kur({ hash: "#is=" + id, en, isler: ISLER(), held: { [id]: kod } }); await k.bekle();
    const e = eylem(k), u = kutular(k), at = `${kod} #${id} ${en ? "en" : "tr"}`;
    assert.equal(u.length, 1, at + " tek kutu (kalıntı kutusu yok)");
    assert.ok(u[0].classList.contains("ck-uyari--uyari") && u[0].classList.contains("kq-gecis"), at);
    assert.equal(u[0].getAttribute("data-held"), kod, at);
    assert.equal(u[0].querySelector(".ck-uyari__metin").textContent, ON[id][en ? 1 : 0] + (en ? nen : ntr) + " " + (en ? een : etr), at);
    assert.equal(bagli(u[0]).length, 1, at + " Bağlı hesaplar bağlantısı");
    assert.equal(e.querySelector("h3").textContent, en ? "Next step" : "Sıradaki adım", at);
    assert.equal(e.querySelector(".kq-durum-ad").textContent, AD[id][en ? 1 : 0], at + " durum adı değişmez");
    // olağan planda "Saati gelince kendiliğinden yayınlanır." yazılmaz (kutuyla çelişirdi)
    assert.equal(e.querySelector(".kq-durum-metin"), null, at);
    // yeniden denemede kod ayrı satırda kalır; öteki kutularda kod yok
    assert.equal((u[0].querySelector(".ck-durum__kod") || {}).textContent, id === 4 ? (en ? "Code: li_500" : "Kod: li_500") : undefined, at);
  }
});

test("1b busy: saati gelmiş işte bilgi cümlesi (kutu yok, 'Durum'); 30 dk geçmişse uyarı kutusu; gelecekteki planda ve yeniden denemede metin aynı (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ hash: "#is=2", en, isler: ISLER(), held: { 2: "busy" } }); await k.bekle();
    assert.equal(kutular(k).length, 0);
    assert.equal(eylem(k).querySelector(".kq-durum-metin").textContent, en ? "It's time to post; another post on this account is being published right now. This one is next." : "Saati geldi; bu hesapta başka bir gönderi şu an yayınlanıyor. O bitince sıra buna gelir.");
    assert.equal(eylem(k).querySelector("h3").textContent, en ? "Status" : "Durum");
    const g = kur({ hash: "#is=3", en, isler: ISLER(), held: { 3: "busy" } }); await g.bekle();
    assert.equal(kutular(g).length, 1);
    assert.ok(kutular(g)[0].classList.contains("ck-uyari--uyari"));
    assert.equal(kutular(g)[0].textContent, en ? "The time has passed; another post on this account is still being published. This one is next." : "Saati geçti; bu hesapta başka bir gönderi hâlâ yayınlanıyor. O bitince sıra buna gelir.");
    for (const id of [1, 4]) {
      const a = kur({ hash: "#is=" + id, en, isler: ISLER(), held: { [id]: "busy" } }); await a.bekle();
      const b = kur({ hash: "#is=" + id, en, isler: ISLER() }); await b.bekle();
      assert.equal(eylem(a).textContent, eylem(b).textContent, "#" + id);
      assert.equal(eylem(a).querySelector("h3").textContent, eylem(b).querySelector("h3").textContent);
    }
  }
});

test("1c planlandi dışındaki durumlar ve platform işlerken held okunmaz; bilinmeyen held kodu yok sayılır", async () => {
  const isler = [is(5, "onay_bekliyor"), is(6, "planlandi", { dk: -2, last_error: "ig_in_progress", platform: "instagram", media_url: "https://cdn.ornek.com/a.jpg" }), is(7, "planlandi", { dk: 900 })];
  for (const [id, kod] of [[5, "not_connected"], [6, "not_connected"], [7, "yeni_kod"]]) {
    const a = kur({ hash: "#is=" + id, isler, held: { [id]: kod } }); await a.bekle();
    const b = kur({ hash: "#is=" + id, isler }); await b.bekle();
    assert.equal(eylem(a).textContent, eylem(b).textContent, "#" + id);
  }
});

test("1d Bilgiler: yeniden denenecek işte engel varken 'Sıradaki deneme' saatin yanında '(bekletiliyor)'; busy ve eski sunucuda yalnız saat (TR + EN)", async () => {
  const dd = (k, en) => k.kok.querySelectorAll("dl.dokum > div").find((d) => d.querySelector("dt").textContent === (en ? "Next attempt" : "Sıradaki deneme")).querySelector("dd").textContent;
  for (const en of [false, true]) {
    const a = kur({ hash: "#is=4", en, isler: ISLER() }); await a.bekle();
    const saat = dd(a, en);
    for (const kod of Object.keys(NEDEN)) {
      const k = kur({ hash: "#is=4", en, isler: ISLER(), held: { 4: kod } }); await k.bekle();
      assert.equal(dd(k, en), saat + (en ? " (on hold)" : " (bekletiliyor)"), kod);
    }
    const b = kur({ hash: "#is=4", en, isler: ISLER(), held: { 4: "busy" } }); await b.bekle();
    assert.equal(dd(b, en), saat);
  }
});

test("1e duyuru: yalnız bekletme nedeni gelince ya da kalkınca da değişiklik duyurulur, neden metniyle; değişmeden Yenile'de 'Durum güncel' + neden (TR + EN)", async () => {
  for (const en of [false, true]) {
    const held = { 2: "busy" };
    const k = kur({ hash: "#is=2", en, isler: ISLER(), held }); await k.bekle();
    const canli = () => k.kok.parentNode.parentNode.querySelector("#kq-canli").textContent;
    const yenile = () => { k.kok.querySelector("[data-kq-yenile]").click(); return k.bekle(); };
    const neden = en ? " On hold: there is no working account connection for this channel." : " Bekletiliyor: bu kanalda çalışan bir hesap bağlantın yok.";
    held[2] = "not_connected"; await yenile();
    assert.equal(canli(), (en ? "Status changed: Queued." : "Durum değişti: Sırada.") + neden, "engel geldi");
    assert.equal(kutular(k)[0].getAttribute("data-held"), "not_connected", "yerinde çizildi");
    await yenile();
    assert.equal(canli(), (en ? "Status is up to date: Queued." : "Durum güncel: Sırada.") + neden, "değişmedi");
    held[2] = null; await yenile();
    assert.equal(canli(), en ? "Status changed: Queued." : "Durum değişti: Sırada.", "engel kalktı");
    // saati geçmiş işte neden "Saati geçti…" duyurusunun sonuna eklenir
    const g = kur({ hash: "#is=3", en, isler: ISLER(), held: { 3: "breaker" } }); await g.bekle();
    g.kok.querySelector("[data-kq-yenile]").click(); await g.bekle();
    assert.match(g.kok.parentNode.parentNode.querySelector("#kq-canli").textContent, en ? /^Status is up to date: Queued\. On hold: the last 3 posts/ : /^Durum güncel: Sırada\. Bekletiliyor: bu hesaptaki son 3 gönderi/);
  }
  // anahtar: held engeli '#kod' eki alır; busy ve eski sunucu eki almaz (liste anahtarı eskisi gibi)
  const ozA = kes(K, "function gorunenAnahtar(");
  assert.match(ozA, /heldEngelKod\(j, g\)/);
  assert.match(kes(K, "function heldEngelKod("), /'not_connected' \|\| k === 'no_scope' \|\| k === 'breaker'/);
});

/* ---------- 2 · eski sunucu ---------- */
test("2 eski sunucu (held yok ya da null): Planlandı / Sırada / saati geçmiş / yeniden denenecek metinleri ykux9'daki gibi", async () => {
  for (const held of [{}, { 1: null, 2: null, 3: null, 4: null }]) {
    const p = kur({ hash: "#is=1", isler: ISLER(), held }); await p.bekle();
    assert.equal(eylem(p).querySelector(".kq-durum-metin").textContent, "Saati gelince kendiliğinden yayınlanır.");
    assert.equal(kutular(p).length, 0);
    assert.equal(eylem(p).querySelector("h3").textContent, "Durum");
    const s = kur({ hash: "#is=2", isler: ISLER(), held }); await s.bekle();
    assert.equal(eylem(s).querySelector(".kq-durum-metin").textContent, "Saati geldi; birkaç dakika içinde yayınlanır.");
    const g = kur({ hash: "#is=3", isler: ISLER(), held }); await g.bekle();
    assert.equal(kutular(g)[0].textContent, "Saati geçti ama henüz yayınlanmadı. Hesap bağlantını kontrol et: Bağlı hesaplar.");
    assert.equal(kutular(g)[0].getAttribute("data-held"), null);
    const y = kur({ hash: "#is=4", isler: ISLER(), held }); await y.bekle();
    assert.match(kutular(y)[0].textContent, /^Bir deneme olmadı: LinkedIn geçici bir hata verdi\. Sıradaki deneme 12:20'de\.Kod: li_500$/);
  }
});

/* ---------- 3 · stale_not_connected ---------- */
test("3 stale_not_connected: neden + 'Hesabını yeniden bağla' adımı + ayrı kod satırı; kaldırılan işte de neden (TR + EN)", async () => {
  for (const en of [false, true]) {
    const isler = [is(8, "basarisiz", { dk: -1600, upd: -100, last_error: "stale_not_connected" }), is(9, "iptal", { dk: -1600, upd: -100, last_error: "dismissed:stale_not_connected" })];
    const k = kur({ hash: "#is=8", en, isler }); await k.bekle();
    const u = eylem(k).querySelector(".ck-uyari--hata");
    assert.equal(u.querySelector(".ck-uyari__metin").textContent, en ? "It could not be published within 24 hours of the scheduled time; there was no working account connection for this channel at the time."
      : "Planlanan saatten sonraki 24 saat içinde yayınlanamadı; o sırada bu kanalda çalışan bir hesap bağlantın yoktu.");
    assert.equal(u.querySelector(".ck-durum__kod").textContent, en ? "Code: stale_not_connected" : "Kod: stale_not_connected");
    const ad = eylem(k).querySelector(".kq-adimlar");
    assert.equal(ad.children[0].textContent, en ? "Reconnect your account: Connected accounts" : "Hesabını yeniden bağla: Bağlı hesaplar");
    assert.doesNotMatch(eylem(k).textContent, /Bilinmeyen hata|Unknown error/);
    const c = kur({ hash: "#is=9", en, isler }); await c.bekle();
    assert.match(k.kok.textContent + c.kok.textContent, en ? /no working account connection for this channel at the time/ : /o sırada bu kanalda çalışan bir hesap bağlantın yoktu/);
    assert.doesNotMatch(c.kok.textContent, /Bilinmeyen hata|Unknown error/);
  }
  assert.match(kes(K, "function yenidenBaglaGerek("), /stale\|stale_not_connected\|/);
});

/* ---------- 4 · done_limit ---------- */
test("4 done_limit: bitmişler sınıra gelince ipucu 'Yayınlanan ve iptal edilenler' bölümünün hemen altında; azsa yok (109 işte eski 100 kuralı uygulanmaz); eski sunucuda ykux5 kuralı (TR + EN)", async () => {
  for (const en of [false, true]) {
    const bitmis = Array.from({ length: 50 }, (_, i) => is(100 + i, i % 2 ? "yayinlandi" : "iptal", { dk: -5000 - i, upd: -5000 - i }));
    const acik = Array.from({ length: 60 }, (_, i) => is(300 + i, "planlandi", { dk: 600 + i }));
    const k = kur({ en, isler: [...acik, ...bitmis], liste: { done_limit: 50 } }); await k.bekle();
    const ip = k.kok.querySelectorAll(".kq-sinir-ipucu");
    assert.equal(ip.length, 1);
    assert.equal(ip[0].textContent, en ? "Showing your latest 50 published and cancelled posts." : "Son 50 yayınlanan ve iptal edilen gönderin gösteriliyor.");
    assert.equal(ip[0].closest("details"), null, "kutunun içinde değil");
    const d = k.kok.querySelector('details[data-kq-bolum="bitti"]');
    // tas2-kuyruk: bölüm sağ panelde; ipucu aynı panelde hemen altında
    assert.ok(d.parentNode.classList.contains("tq-panel"));
    assert.equal(d.parentNode.children[d.parentNode.children.indexOf(d) + 1], ip[0], "'Yayınlanan ve iptal edilenler' bölümünün hemen altında");
    assert.equal(ip[0].className, "ipucu kq-sinir-ipucu");
    const az = kur({ en, isler: [...acik, ...bitmis.slice(1)], liste: { done_limit: 50 } }); await az.bekle();
    assert.equal(az.kok.querySelector(".kq-sinir-ipucu"), null, "49 bitmiş + 60 açık (109 iş): ipucu yok");
    // eski sunucu (done_limit yok): ykux5 kuralı — 100+ işte başta
    const es = kur({ en, isler: [...acik, ...bitmis] }); await es.bekle();
    assert.equal(es.kok.querySelector(".kq-sinir-ipucu").textContent, en ? "Showing your latest 100 posts." : "Son 100 gönderin gösteriliyor.");
    assert.equal(es.kok.querySelector(".kq-sinir-ipucu").closest("details"), null);
  }
  // bitmişlerin hepsi son 24 saatteyse (bölüm yok) ipucu listenin başında
  const yeni = Array.from({ length: 3 }, (_, i) => is(500 + i, "yayinlandi", { dk: -60 - i, upd: -50 - i }));
  const t = kur({ isler: yeni, liste: { done_limit: 3 } }); await t.bekle();
  assert.equal(t.kok.querySelector('details[data-kq-bolum="bitti"]'), null);
  // tas2-kuyruk: bitmişler bölümü yoksa ipucu panelde, saat notundan hemen önce (kutu dışında, bir kez)
  const tp = t.kok.querySelector(".tq-panel"), tIp = t.kok.querySelectorAll(".kq-sinir-ipucu");
  assert.equal(tIp.length, 1); assert.equal(tIp[0].parentNode, tp); assert.equal(tIp[0].closest("details"), null);
  assert.ok(tp.children[tp.children.indexOf(tIp[0]) + 1].classList.contains("kq-saat-ipucu"));
});

/* ---------- 5 · imza + kaynak ---------- */
test("5 imza: held doluyken imzaya girer, boşken eski biçim; kaynak: satır içi stil / HTML dizesi yok, ?v f50", () => {
  const f = new Function("j", kes(K, "function isImza(") + "; return isImza(j);");
  const j = is(1, "planlandi", { attempts: 2, last_error: "error" });
  assert.equal(f(j), "planlandi|error|" + Z(dk(-30)) + "|2");
  assert.equal(f({ ...j, held: null }), f(j));
  assert.equal(f({ ...j, held: "breaker" }), f(j) + "|breaker");
  assert.notEqual(f({ ...j, held: "busy" }), f({ ...j, held: "breaker" }));
  for (const ad of ["heldNeden", "heldEngel", "gecisKutusu"]) assert.doesNotMatch(kes(K, "function " + ad + "("), /innerHTML|insertAdjacentHTML|\.style\b|style:/, ad);
  for (const [d, h] of Object.entries(SAYFA)) {
    assert.equal(h.split('/assets/studyo-kuyruk.js?v=f55"').length - 1, 1, d);
    assert.equal(h.split("studyo-kuyruk.js?v=f51").length - 1, 0, d);
  }
});
