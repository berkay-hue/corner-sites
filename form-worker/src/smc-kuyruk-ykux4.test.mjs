// node --test src/smc-kuyruk-ykux4.test.mjs — Yayın kuyruğu ykux4: "Kuyruktan kaldır" ve "İlgini bekleyenler" (YOL ykux4, §2-O5/O7,
// B1 a, B8, Ç2, Ç3, Y-3, A-7.2, D-4.3, D-5.1, G-1.3, H-5; ykux3 PR "Sonraki iş" 1–4).
// Gerçek studyo-kuyruk.js (+ studyo-kuyruk-ornek.js) küçük bir DOM saplamasıyla vm'de; /publish/* sahte ama worker (ykux3) gibi davranır:
// başarısız işte cancel 200 → iptal + olay "dismissed" + last_error "dismissed:<kod>", kontrol'de 409, öteki iptaller "cancelled".
// 1) Başarısız ayrıntı: "Kuyruktan kaldır" satır içi onayla (modal yok), Vazgeç odağı geri verir; Kaldır → 200 → liste, not listede ve
//    odakta; iş "Yayınlanan ve iptal edilenler"e iner, sayfada bir kez görünür. kontrol işinde düğme yok. Kilitliyken de açık (O7).
// 2) sonHata yalnız ilk "dismissed:" önekini soyar; kodsuz kaldırmada "Son hata" satırı yok. Geçmiş'te "Kuyruktan kaldırıldı",
//    iptal dalında "Kuyruktan kaldırıldı; yayınlanamamıştı.", düz iptal aynen. Sayfa eskiyken "Planı iptal et" kaldırma olursa anlatılır.
// 3) "Bu metinle yeni gönderi": iptal ve düzenlenemeyen başarısız işte; form metin + medya (+ öğeler, biçim) dolu açılır, geri bağlantısı
//    işe; doğrudan #yeni boş; kilitliyken yok. Boş metinde "Metni kopyala" ve bu düğme yok (90 gün temizliği), boş düğme sırası çizilmez.
// 4) stale işte "Bağlı hesaplar" adımı.
// 5) Liste: dikkat notu yok; "İlgini bekleyenler" (başarısız + kontrol + onay bekliyor, en yeni üstte) + "Planlananlar" gün grupları;
//    her iş bir kez; TR + EN; boş durumlar.
// 6) Örnek kip simülatörü başarısız işte kaldırmayı kabul eder (dismissed, updated_at yerinde), kontrol 409.
// 7) Kaynak: CSS bloğu, satır içi stil / HTML dizesi yok, ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const K = oku("assets/studyo-kuyruk.js"), KC = oku("assets/studyo-kuyruk.css"), ORN = oku("assets/studyo-kuyruk-ornek.js");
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

/* ---------- sahte API (worker ykux3 kuralları) ---------- */
const AN = Date.parse("2026-12-25T09:00:00Z");
const Z = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, "Z");
const dk = (n) => AN + n * 60000;
const is = (id, state, ek = {}) => ({ id, rid: "r" + id, platform: "linkedin", state, body: "Gönderi #" + id, media_url: null, media_type: "image", run_at: Z(dk(ek.dk ?? 600)), approved_at: null, attempts: 0, next_try_at: null, last_error: null, remote_id: null, created_at: Z(dk(-3000)), updated_at: Z(dk(ek.upd ?? -30)), platform_opts: null, ...ek });
const temel = () => [
  is(30, "onay_bekliyor", { upd: -20 }), is(40, "taslak", { dk: 1500 }), is(41, "planlandi", { dk: 900 }), is(44, "planlandi", { dk: 120 }),
  is(23, "basarisiz", { dk: -200, upd: -190, last_error: "li_forbidden", attempts: 1, body: "Kış kampanyası duyurusu\n\nİlk 100 siparişte kargo bedava." }),
  is(25, "kontrol", { dk: -400, upd: -390, last_error: "lease_expired" }), is(42, "iptal", { dk: -3000 }), is(43, "yayinlandi", { dk: -4000, upd: -3990 }), // ykux5: yayın anı (updated_at) 24 saatten eski
];
const olaylar = (j) => {
  const o = [{ at: j.created_at, from_state: null, to_state: "taslak", note: "created", by: "user" }];
  if (j.state === "basarisiz") o.unshift({ at: j.updated_at, from_state: "yayinlaniyor", to_state: "basarisiz", note: j.last_error, by: "system" });
  if (j.state === "iptal") o.unshift({ at: j.updated_at, from_state: /^dismissed:/.test(j.last_error || "") ? "basarisiz" : "planlandi", to_state: "iptal", note: /^dismissed:/.test(j.last_error || "") ? "dismissed" : "cancelled", by: "user" });
  return o;
};

function kur({ hash = "#liste", search = "", plan = null, isler = temel(), en = false, ornek = true, host = "app.socialmediacorner.co", iptalDegis = null } = {}) {
  const kokEl = new Dugum("div"); kokEl.setAttribute("id", "kq-kok"); kokEl.className = "kq-kok";
  const belgeKok = new Dugum("html"); BELGE.kok = belgeKok; BELGE.aktif = null;
  const main = new Dugum("main"); main.setAttribute("id", "icerik"); belgeKok.appendChild(main);
  for (const id of ["kq-yakinda", "kq-acik", "kq-canli", "kq-ornek", "kq-yakinda-b"]) { const d = new Dugum(id === "kq-canli" ? "p" : "section"); d.setAttribute("id", id); main.appendChild(d); }
  main.querySelector("#kq-acik").appendChild(kokEl);
  const meta = new Dugum("meta"); meta.setAttribute("name", "api-base"); meta.setAttribute("content", "https://api.ornek.test"); belgeKok.appendChild(meta);
  const istek = [], db = isler.map((j) => ({ ...j })), olay = {};
  db.forEach((j) => { olay[j.id] = olaylar(j); });
  const dinle = {}, zaman = [];
  let h = hash;
  const loc = { search, hostname: host, pathname: en ? "/en/publish-queue" : "/yayin-kuyrugu", replace() {},
    get hash() { return h; }, set hash(v) { const y = v[0] === "#" ? v : "#" + v; if (y === h) return; h = y; zaman.push(() => (dinle.hashchange || []).forEach((f) => f())); } };
  const yanit = (yontem, yol) => {
    istek.push(yontem + " " + yol);
    if (yol === "/publish/jobs" && yontem === "GET") return [200, { ok: true, jobs: db, enabled: true, media_types: ["image", "video"], li_formats: ["image", "multi_image", "video", "document"], platforms: ["linkedin", "instagram"], media_upload: true, plan_required: plan }];
    const m = /^\/publish\/jobs\/(\d+)(?:\/(cancel))?$/.exec(yol);
    const j = m && db.find((x) => x.id === +m[1]);
    if (m && !j) return [404, { ok: false, error: "not_found" }];
    if (m && !m[2] && yontem === "GET") return [200, { ok: true, job: j, events: olay[j.id] }];
    if (m && m[2] === "cancel" && yontem === "POST") {
      if (iptalDegis) iptalDegis(j); // sayfa eskiyken iş arka planda değişti
      if (j.state === "basarisiz") { j.state = "iptal"; j.last_error = "dismissed:" + (j.last_error || ""); olay[j.id].unshift({ at: Z(AN), from_state: "basarisiz", to_state: "iptal", note: "dismissed", by: "user" }); }
      else if (["taslak", "onay_bekliyor", "planlandi"].includes(j.state)) { olay[j.id].unshift({ at: Z(AN), from_state: j.state, to_state: "iptal", note: "cancelled", by: "user" }); j.state = "iptal"; j.updated_at = Z(AN); }
      else return [409, { ok: false, error: "state" }];
      return [200, { ok: true, job: j }];
    }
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
    // yalnız kısa zamanlayıcılar (duyuru, çizim) koşar; tazeleme / süre ölçümü gibi uzun olanlar sahte saatte sonsuz dönmesin diye atlanır
    setTimeout: (f, ms) => { if (!(ms > 1000)) zaman.push(f); return zaman.length; }, clearTimeout() {}, requestAnimationFrame: (f) => { zaman.push(f); return 1; },
    getComputedStyle: () => ({ paddingLeft: "0" }), Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(AN); } static now() { return AN; } },
    Intl, Promise, Map, Set, URL, JSON, Math, Array, Object, String, Number, RegExp, Uint8Array, TextEncoder, btoa: (s) => Buffer.from(s, "binary").toString("base64"), console,
  };
  win.document = document; win.location = loc;
  vm.createContext(ctx);
  if (ornek) vm.runInContext(ORN, ctx);
  vm.runInContext(K, ctx);
  const bekle = async () => { for (let i = 0; i < 40; i++) { await new Promise((r) => setImmediate(r)); while (zaman.length) zaman.shift()(); } };
  const git = async (y) => { loc.hash = y; await bekle(); };
  const canli = () => main.querySelector("#kq-canli").textContent;
  return { kok: kokEl, main, istek, bekle, git, loc, db, olay, canli };
}
const metinler = (kap, sec) => kap.querySelectorAll(sec).map((x) => x.textContent);
const gorunur = (x) => !x.closest("[hidden]") && !x.closest("[inert]");
const dugmeler = (kap) => kap.querySelectorAll("button, a.btn").filter(gorunur).map((x) => x.textContent);
const bul = (kap, metin) => kap.querySelectorAll("button, a").find((x) => x.textContent === metin && gorunur(x));
const bilgi = (k, dt) => { const r = k.kok.querySelectorAll(".kq-bilgi .dokum > div").find((d) => d.querySelector("dt").textContent === dt); return r ? r.querySelector("dd").textContent : null; };

/* ---------- 1 ---------- */
test("1a başarısız ayrıntı: 'Kuyruktan kaldır' satır içi onayla (modal yok), Vazgeç odağı geri verir; kontrol işinde yok (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ hash: "#is=23", en }); await k.bekle();
    const e = k.kok.querySelector(".kq-eylem");
    const ad = en ? "Remove from queue" : "Kuyruktan kaldır";
    assert.deepEqual(dugmeler(e), en ? ["Approve and retry", "Copy text", ad] : ["Onayla ve yeniden dene", "Metni kopyala", ad], "kaldır en sonda, ikincil");
    const ac = bul(e, ad);
    assert.equal(ac.tagName, "BUTTON");
    assert.equal(ac.className, "btn btn-cizgi kq-tehlike-cizgi", "amber değil; tehlike çizgisi (O3)");
    assert.equal(ac.getAttribute("aria-expanded"), "false");
    const grup = ac.parentNode.querySelector('[role="group"]');
    assert.equal(grup.hidden, true);
    ac.click();
    assert.equal(grup.hidden, false); assert.equal(ac.getAttribute("aria-expanded"), "true");
    assert.equal(grup.getAttribute("aria-label"), ad);
    assert.equal(grup.querySelector("p").textContent, en ? "Remove this post from the queue? It was not published; you can copy the text and add it again." : "Bu gönderi kuyruktan kaldırılsın mı? Yayınlanmadı; metni kopyalayıp yeniden ekleyebilirsin.");
    const [evet, vazgec] = grup.querySelectorAll(".kq-dugmeler button");
    assert.deepEqual([evet.textContent, evet.className, vazgec.textContent], en ? ["Remove", "btn btn-tehlike", "Keep it"] : ["Kaldır", "btn btn-tehlike", "Vazgeç"]);
    assert.equal(k.kok.querySelectorAll(".ck-modal, dialog").length, 0, "modal yok (Ç2)");
    vazgec.click();
    assert.equal(grup.hidden, true); assert.equal(BELGE.aktif, ac, "odak açan düğmeye döner");
    assert.ok(!k.istek.some((x) => x.startsWith("POST")), "Vazgeç istek atmaz");
  }
  const kn = kur({ hash: "#is=25" }); await kn.bekle();
  assert.deepEqual(dugmeler(kn.kok.querySelector(".kq-eylem")), ["Yayında, işaretle", "Yayında değil, yeniden dene"], "kontrol: kaldırma yok (iş yayınlanmış olabilir)");
  assert.doesNotMatch(kn.kok.querySelector(".kq-eylem").textContent, /kaldır/i);
  assert.equal(kes(K, "function ayrintiGoster(").split("L('Kuyruktan kaldır', 'Remove from queue')").length - 1, 1, "yalnız başarısız dalında");
});

test("1b Kaldır → POST cancel 200 → liste: not başta ve odakta, tek duyuru; iş 'Yayınlanan ve iptal edilenler'de, sayfada bir kez", async () => {
  for (const en of [false, true]) {
    const k = kur({ hash: "#is=23", en }); await k.bekle();
    const once = k.kok;
    bul(k.kok, en ? "Remove from queue" : "Kuyruktan kaldır").click();
    bul(k.kok, en ? "Remove" : "Kaldır").click();
    await k.bekle();
    assert.deepEqual(k.istek.filter((x) => x.startsWith("POST")), ["POST /publish/jobs/23/cancel"]);
    assert.equal(k.loc.hash, "#liste", "listeye dönülür");
    const not = k.kok.querySelector(".ck-uyari.ck-uyari--ok");
    const m = en ? "Removed from the queue. You can still find its text under “Published and cancelled”." : "Kuyruktan kaldırıldı. Metnine “Yayınlanan ve iptal edilenler” bölümünden ulaşabilirsin.";
    assert.equal(not.textContent, m);
    assert.equal(k.kok.querySelector(".tq-sahne").children.indexOf(not), 0, "tas2-kuyruk: sahnenin başında, şeridin hemen altında");
    assert.equal(BELGE.aktif, not, "odak nota");
    assert.equal(k.canli(), m, "tek duyuru");
    assert.equal(once, k.kok);
    const a = k.kok.querySelectorAll('a[href="#is=23"]');
    assert.equal(a.length, 1, "çift kayıt yok");
    assert.ok(a[0].closest("details.kq-bitti"), "Yayınlanan ve iptal edilenler'de");
    assert.equal(k.kok.querySelector("details.kq-bitti").getAttribute("open"), "", "not o bölümü gösterir: açık çizilir");
    assert.equal(k.kok.querySelector("details.kq-bitti summary").textContent, (en ? "Published and cancelled" : "Yayınlanan ve iptal edilenler") + " (3)");
    assert.equal(a[0].querySelector(".rozet[data-durum]").textContent, en ? "Cancelled" : "İptal edildi");
    assert.equal(k.kok.querySelector(".kq-dikkat").querySelectorAll("a.kq-satir").length, 2, "İlgini bekleyenler 3 → 2");
    assert.equal(k.db.find((x) => x.id === 23).last_error, "dismissed:li_forbidden");
    // not bir kez: sonraki ayrıntıda yok; listeye yeniden gelince bölüm yine kapalı
    await k.git("#is=23");
    assert.equal(k.kok.querySelector(".ck-uyari--ok"), null);
    await k.git("#liste");
    assert.equal(k.kok.querySelector("details.kq-bitti").getAttribute("open"), null);
  }
});

test("1d sayfa eskiyken iş yeniden planlandıysa 'Kaldır' düz iptal olur: 'kaldırıldı' denmez, uyarı ayrıntıda (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ hash: "#is=23", en, iptalDegis: (j) => { j.state = "planlandi"; j.last_error = null; } }); await k.bekle();
    bul(k.kok, en ? "Remove from queue" : "Kuyruktan kaldır").click(); bul(k.kok, en ? "Remove" : "Kaldır").click(); await k.bekle();
    assert.equal(k.loc.hash, "#is=23", "ayrıntıda kalınır");
    const not = k.kok.querySelector(".ck-uyari--uyari");
    assert.equal(not.textContent, en ? "This post had been scheduled again in the meantime; its schedule was cancelled and it will not be published." : "Bu gönderi bu arada yeniden planlanmıştı; planı iptal edildi, yayınlanmayacak.");
    assert.equal(BELGE.aktif, not);
    assert.equal(k.kok.querySelector(".ck-uyari--ok"), null);
    assert.doesNotMatch(k.kok.textContent, /Kuyruktan kaldırıldı|Removed from the queue/);
    assert.equal(k.olay[23][0].note, "cancelled");
  }
});

test("1e liste notu boş kuyrukta da odakta ve duyurulur; hata sayfasından sonra eski not başka işe düşmez", async () => {
  const k = kur({ hash: "#is=23", isler: [is(23, "basarisiz", { last_error: "li_forbidden" })] }); await k.bekle();
  bul(k.kok, "Kuyruktan kaldır").click(); bul(k.kok, "Kaldır").click();
  assert.deepEqual(k.istek.filter((x) => x.startsWith("POST")), ["POST /publish/jobs/23/cancel"]);
  k.db.length = 0; // kaldırılan iş listeden çıkmış gibi: liste boş döner
  await k.bekle();
  assert.ok(k.kok.querySelector(".kq-bos"), "boş kuyruk kartı");
  const not = k.kok.querySelector(".ck-uyari--ok");
  assert.ok(not, "not boş kartın üstünde");
  assert.equal(BELGE.aktif, not, "odak nota");
  assert.match(k.canli(), /^Kuyruktan kaldırıldı\./, "duyuru");
  assert.match(K, /function sayfaHata\(res, my, yeniden, o\) \{\n    if \(my !== tur\) return;\n    bekleyenNot = null;/);
});

test("1f 'Bu metinle yeni gönderi' Ctrl / ⌘ / Shift / orta tıkla içerik taşımaz; sonraki #yeni boş", async () => {
  const li = is(60, "iptal", { body: "Duyuru metni" });
  for (const ek of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { button: 1 }]) {
    const k = kur({ hash: "#is=60", isler: [li] }); await k.bekle();
    const a = bul(k.kok, "Bu metinle yeni gönderi");
    a.dispatchEvent({ type: "click", target: a, preventDefault() {}, stopPropagation() {}, ...ek });
    await k.git("#yeni");
    assert.equal(k.kok.querySelector("#kq-metin").value, "", JSON.stringify(ek));
  }
});

test("1c kilitliyken (Basic/deneme) kaldırma açık (O7); yeniden deneme yok; hata 409 satır içinde", async () => {
  const k = kur({ hash: "#is=23", plan: "pro" }); await k.bekle();
  assert.deepEqual(dugmeler(k.kok.querySelector(".kq-eylem")), ["Planları gör", "Metni kopyala", "Kuyruktan kaldır"]);
  // iş bu arada kontrol'e geçtiyse (409 state) grup açık kalır, hata satır içinde
  const k2 = kur({ hash: "#is=23", iptalDegis: (j) => { j.state = "kontrol"; } }); await k2.bekle();
  bul(k2.kok, "Kuyruktan kaldır").click(); bul(k2.kok, "Kaldır").click(); await k2.bekle();
  assert.equal(k2.loc.hash, "#is=23");
  assert.match(k2.kok.querySelector('.kq-iptal [role="group"] .alan-hata').textContent, /durumu bu arada değişti/);
});

/* ---------- 2 ---------- */
test("2a sonHata yalnız ilk 'dismissed:' önekini soyar; kodsuz kaldırmada 'Son hata' satırı yok", async () => {
  const isler = [
    is(51, "iptal", { last_error: "dismissed:li_forbidden" }), is(52, "iptal", { last_error: "dismissed:max_attempts:li_500" }),
    is(53, "iptal", { last_error: "dismissed:dismissed:x" }), is(54, "iptal", { last_error: "dismissed:" }), is(55, "iptal", { last_error: "dismissed:stale" }),
  ];
  const bek = { 51: "LinkedIn bu gönderi için izin vermedi; hesap izinlerini kontrol et.", 52: "Birkaç deneme başarısız oldu (LinkedIn geçici bir hata verdi (500)).",
    53: "Bilinmeyen hata (dismissed:x).", 54: null, 55: "Planlanan saatten sonraki 24 saat içinde yayınlanamadı; süre doldu." };
  for (const [id, m] of Object.entries(bek)) {
    const k = kur({ hash: "#is=" + id, isler }); await k.bekle();
    assert.equal(bilgi(k, "Son hata"), m, "#" + id);
    assert.doesNotMatch(k.kok.querySelector(".kq-bilgi").textContent, /Bilinmeyen hata \(dismissed:(li|max|stale)/);
  }
  const k = kur({ hash: "#is=51", isler, en: true }); await k.bekle();
  assert.equal(bilgi(k, "Last error"), "LinkedIn did not allow this post; check the account permissions.");
  assert.match(kes(K, "function sonHata("), /if \(k\.indexOf\(KALDIR_ONEK\) === 0\) k = k\.slice\(KALDIR_ONEK\.length\);\n    if \(!k\) return '';/);
});

test("2b kaldırılan iş: iptal dalı 'Kuyruktan kaldırıldı; yayınlanamamıştı.', Geçmiş'te 'Kuyruktan kaldırıldı'; düz iptal aynen (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ hash: "#is=23", en }); await k.bekle();
    bul(k.kok, en ? "Remove from queue" : "Kuyruktan kaldır").click(); bul(k.kok, en ? "Remove" : "Kaldır").click(); await k.bekle();
    await k.git("#is=23");
    const e = k.kok.querySelector(".kq-eylem");
    assert.equal(e.querySelector("p.kq-durum-metin").textContent, en ? "Removed from the queue; it had not been published." : "Kuyruktan kaldırıldı; yayınlanamamıştı.");
    const g = metinler(k.kok, ".kq-gecmis li");
    assert.match(g[0], en ? /Removed from the queue$/ : /Kuyruktan kaldırıldı$/, "son olay");
    assert.match(g[1], en ? /LinkedIn did not allow this post/ : /LinkedIn bu gönderi için izin vermedi/, "başarısızlık olayı okunur");
    assert.ok(!g.some((x) => /Bilinmeyen hata|Unknown error/.test(x)));
    // ykux9 (A-8.2): neden Geçmiş'te okunuyor; Bilgiler / Teknik ayrıntılar'da tekrar yazılmaz
    assert.equal(bilgi(k, en ? "Last error" : "Son hata"), null);
    const d = kur({ hash: "#is=42", en }); await d.bekle();
    // ykux9 (A-4.2): "İptal edildi" durum başlığının adı, cümle altında
    assert.equal(d.kok.querySelector(".kq-eylem .kq-durum-ad").textContent, en ? "Cancelled" : "İptal edildi");
    assert.equal(d.kok.querySelector(".kq-eylem p.kq-durum-metin").textContent, en ? "This post will not be published." : "Bu gönderi yayınlanmayacak.");
    assert.match(metinler(d.kok, ".kq-gecmis li")[0], en ? /Cancelled$/ : /İptal edildi$/);
  }
  // son olay dismissed ise önek yoksa da (eski kayıt) kaldırma sayılır
  assert.match(kes(K, "function kaldirildiMi("), /events\[0\]\.note === 'dismissed'/);
});

test("2c sayfa eskiyken 'Planı iptal et' başarısız işi kaldırırsa düz 'İptal edildi' denmez; neden anlatılır", async () => {
  const k = kur({ hash: "#is=44", iptalDegis: (j) => { j.state = "basarisiz"; j.last_error = "li_forbidden"; } }); await k.bekle();
  bul(k.kok, "Planı iptal et").click(); bul(k.kok, "İptal et").click(); await k.bekle();
  assert.equal(k.loc.hash, "#is=44", "ayrıntıda kalınır");
  const not = k.kok.querySelector(".ck-uyari--uyari");
  assert.equal(not.textContent, "Bu gönderi bu arada yayınlanamamıştı; kuyruktan kaldırıldı. Nedeni: LinkedIn bu gönderi için izin vermedi; hesap izinlerini kontrol et.");
  assert.equal(BELGE.aktif, not);
  assert.equal(k.kok.querySelector(".ck-uyari--ok"), null);
  const en = kur({ hash: "#is=44", en: true, iptalDegis: (j) => { j.state = "basarisiz"; j.last_error = null; } }); await en.bekle();
  bul(en.kok, "Cancel schedule").click(); bul(en.kok, "Cancel schedule").parentNode; en.kok.querySelectorAll('.kq-iptal [role="group"] button')[0].click(); await en.bekle();
  assert.equal(en.kok.querySelector(".ck-uyari--uyari").textContent, "This post had failed to publish in the meantime; it was removed from the queue.", "kodsuz: neden yok");
  // olağan iptal aynen
  const o = kur({ hash: "#is=44" }); await o.bekle();
  bul(o.kok, "Planı iptal et").click(); bul(o.kok, "İptal et").click(); await o.bekle();
  assert.equal(o.kok.querySelector(".ck-uyari--ok").textContent, "İptal edildi. Bu gönderi yayınlanmayacak.");
});

/* ---------- 3 ---------- */
test("3a 'Bu metinle yeni gönderi': iptal işinde; form metin + medya dolu, geri bağlantısı işe; doğrudan #yeni boş (TR + EN)", async () => {
  const li = is(60, "iptal", { body: "Çoklu görselli duyuru\n\nİki kare.", media_url: "https://cdn.ornek.test/a.jpg", platform_opts: { format: "multi_image", items: ["https://cdn.ornek.test/a.jpg", "https://cdn.ornek.test/b.jpg"] } });
  const ig = is(61, "iptal", { platform: "instagram", body: "Reels metni", media_url: "https://cdn.ornek.test/v.mp4", media_type: "video" });
  const hk = is(62, "iptal", { platform: "instagram", body: "Hikâye notu", media_url: "https://cdn.ornek.test/h.jpg", platform_opts: { format: "story" } });
  for (const en of [false, true]) {
    const k = kur({ hash: "#is=60", en, isler: [li, ig, hk] }); await k.bekle();
    const ad = en ? "New post with this text" : "Bu metinle yeni gönderi";
    assert.deepEqual(dugmeler(k.kok.querySelector(".kq-eylem")), [en ? "Copy text" : "Metni kopyala", ad], "Yeni gönderi ekle yerine");
    const a = bul(k.kok, ad);
    assert.deepEqual([a.tagName, a.className, a.getAttribute("href")], ["A", "btn btn-cizgi", "#yeni"]);
    a.click(); await k.git("#yeni");
    const f = k.kok.querySelector("form");
    assert.equal(f.querySelector("#kq-metin").value, li.body);
    assert.equal(f.querySelector("#kq-ogeler").value, li.platform_opts.items.join("\n"));
    assert.equal(f.querySelector("#kq-li-multi_image").checked, true);
    assert.equal(f.querySelector("#kq-kanal-linkedin").checked, true);
    assert.equal(k.kok.querySelector(".kq-geri a").getAttribute("href"), "#is=60");
    assert.equal(k.kok.querySelector(".kq-geri a").textContent, en ? "← Back to the post" : "← Gönderiye dön");
    assert.equal(k.kok.querySelectorAll("div.ck-uyari").filter((x) => !/ck-uyari--/.test(x.className)).filter(gorunur)[0].textContent, en ? "Filled from post #60. Review it, pick a day and time, and send it for approval." : "#60 gönderisinden dolduruldu. Gözden geçir, gün ve saat seç, onaya gönder.");
    // aynı oturumda doğrudan #yeni (yeniden): boş form
    await k.git("#liste"); await k.git("#yeni");
    assert.equal(k.kok.querySelector("#kq-metin").value, "");
    assert.equal(k.kok.querySelectorAll("div.ck-uyari").filter((x) => !/ck-uyari--/.test(x.className)).filter(gorunur).filter((x) => /dolduruldu|Filled from post/.test(x.textContent)).length, 0);
  }
  const k = kur({ hash: "#is=61", isler: [li, ig, hk] }); await k.bekle();
  bul(k.kok, "Bu metinle yeni gönderi").click(); await k.git("#yeni");
  assert.equal(k.kok.querySelector("#kq-kanal-instagram").checked, true);
  assert.equal(k.kok.querySelector("#kq-gorsel").value, "https://cdn.ornek.test/v.mp4");
  assert.equal(k.kok.querySelector("#kq-bicim-reels").checked, true);
  const s = kur({ hash: "#is=62", isler: [li, ig, hk] }); await s.bekle();
  bul(s.kok, "Bu metinle yeni gönderi").click(); await s.git("#yeni");
  assert.equal(s.kok.querySelector("#kq-bicim-story").checked, true, "Hikâye biçimi korunur");
  // başka bir yere gidildiyse taşınan içerik düşer
  const d = kur({ hash: "#is=60", isler: [li] }); await d.bekle();
  bul(d.kok, "Bu metinle yeni gönderi").click(); await d.git("#takvim"); await d.git("#yeni");
  assert.equal(d.kok.querySelector("#kq-metin").value, "");
});

test("3b düzenlenemeyen başarısız işte düğme; olağan başarısız ve kilitliyken yok", async () => {
  const isler = [is(70, "basarisiz", { platform: "instagram", body: "Görselsiz IG", last_error: "ig_no_media" }), ...temel()];
  const k = kur({ hash: "#is=70", isler }); await k.bekle();
  const e = k.kok.querySelector(".kq-eylem");
  assert.match(e.textContent, /bu gönderi düzenlenemez, yeni gönderi ekle\./);
  assert.deepEqual(dugmeler(e), ["Metni kopyala", "Bu metinle yeni gönderi", "Kuyruktan kaldır"]);
  const o = kur({ hash: "#is=23" }); await o.bekle();
  assert.equal(bul(o.kok, "Bu metinle yeni gönderi"), undefined, "yeniden denenebilen işte yok");
  for (const id of [70, 42]) {
    const kl = kur({ hash: "#is=" + id, isler, plan: "pro" }); await kl.bekle();
    assert.equal(bul(kl.kok, "Bu metinle yeni gönderi"), undefined, "kilitli #" + id);
    assert.equal(bul(kl.kok, "Yeni gönderi ekle"), undefined, "kilitli #" + id);
  }
});

test("3c boş metin (90 gün temizliği): 'Metni kopyala' ve 'Bu metinle yeni gönderi' yok, boş düğme sırası çizilmez", async () => {
  const isler = [is(80, "iptal", { body: "", last_error: "dismissed:li_forbidden" }), is(81, "yayinlandi", { body: "" }), is(82, "iptal", { body: "   " })];
  const k = kur({ hash: "#is=80", isler }); await k.bekle();
  assert.deepEqual(dugmeler(k.kok.querySelector(".kq-eylem")), ["Yeni gönderi ekle"]);
  const y = kur({ hash: "#is=81", isler }); await y.bekle();
  const e = y.kok.querySelector(".kq-eylem");
  assert.deepEqual(dugmeler(e), []);
  assert.equal(e.querySelectorAll(".kq-dugmeler").length, 0, "boş sıra yok");
  assert.equal(e.querySelectorAll(".kq-kopya").length, 0);
  const b = kur({ hash: "#is=82", isler }); await b.bekle();
  assert.equal(bul(b.kok, "Metni kopyala"), undefined, "yalnız boşluk da boş");
  assert.match(kes(K, "function kopyalaDugmesi("), /if \(!metinVar\(j\)\) return null;/);
});

/* ---------- 4 ---------- */
test("4 stale (süresi dolan) başarısız işte 'Bağlı hesaplar' adımı; öteki kodlarda yok", async () => {
  for (const [kod, var_] of [["stale", true], ["reconnect", true], ["max_attempts:reconnect", true], ["li_forbidden", false], ["li_500", false]]) {
    const k = kur({ hash: "#is=23", isler: [is(23, "basarisiz", { last_error: kod })] }); await k.bekle();
    const ol = k.kok.querySelector(".kq-adimlar");
    const a = ol.querySelector("a");
    assert.equal(!!a, var_, kod);
    if (a) { assert.equal(a.getAttribute("href"), "/hesap/baglantilar"); assert.equal(ol.children[0].textContent, "Hesabını yeniden bağla: Bağlı hesaplar"); }
  }
});

/* ---------- 5 ---------- */
// tas2-kuyruk: sahnede sıradaki gönderi (en erken planlı) + "Ardından N"; ilgi bekleyenler panelde. Sıradaki altta tekrar edilmez
test("5a liste: dikkat notu yok; sıradaki gönderi + 'Ardından' gün grupları, 'İlgini bekleyenler' (en yeni üstte); her iş bir kez (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ en }); await k.bekle();
    assert.equal(k.kok.querySelector(".kq-dikkat-liste"), null);
    assert.doesNotMatch(K, /dikkatNotu|kq-dikkat-liste/);
    const bas = k.kok.querySelectorAll("section.kq-bolum > h2.kq-h2");
    assert.deepEqual(bas.map((x) => x.textContent), en ? ["After that 2", "Needs your attention 3"] : ["Ardından 2", "İlgini bekleyenler 3"]);
    assert.deepEqual(bas.map((x) => x.getAttribute("id")), ["kq-plan-b", "kq-dikkat-b"]);
    assert.deepEqual(k.kok.querySelectorAll("section.kq-bolum").map((s) => s.getAttribute("aria-labelledby")), ["kq-plan-b", "kq-dikkat-b"]);
    assert.equal(k.kok.querySelectorAll("h2").length, 3, "sıradaki gönderi + iki grup başlığı");
    assert.match(k.kok.querySelector("section.tq-sira > h2#kq-sira-b").textContent, en ? /^Next post: / : /^Sıradaki gönderi: /);
    const dikkat = k.kok.querySelector("section.kq-dikkat");
    assert.deepEqual(dikkat.querySelectorAll("a.kq-satir").map((a) => a.getAttribute("href")), ["#is=30", "#is=23", "#is=25"], "görünen zaman azalan");
    assert.ok(dikkat.querySelector(".kq-liste-tarihli"), "tarihli satır (karışık günler)");
    const plan = k.kok.querySelector("section.kq-bolum.tq-sonra");
    assert.deepEqual(plan.querySelectorAll("a.kq-satir").map((a) => a.getAttribute("href")), ["#is=41", "#is=40"], "run_at artan");
    assert.equal(k.kok.querySelector(".tq-sira a.tq-kart").getAttribute("href"), "#is=44", "en erken planlı iş sahnede");
    assert.ok(plan.querySelectorAll("h3.kq-gun-baslik").length >= 1, "gün grupları");
    for (const id of [30, 40, 41, 44, 23, 25, 42, 43]) assert.equal(k.kok.querySelectorAll(`a[href="#is=${id}"]`).length, 1, "#" + id + " bir kez");
    assert.deepEqual(k.kok.querySelector("details.kq-bitti").querySelectorAll("a.kq-satir").map((a) => a.getAttribute("href")), ["#is=42", "#is=43"]);
    assert.equal(k.kok.querySelector("details.kq-bitti").getAttribute("open"), null, "notsuz gelişte kapalı");
  }
  // updated_at ile planlanan zaman ayrışınca sıra satırda görünen zamana göre (sütun tek yönde)
  const k = kur({ isler: [is(70, "basarisiz", { dk: -300, upd: -5 }), is(71, "kontrol", { dk: -100, upd: -200 }), is(72, "onay_bekliyor", { dk: 2000, upd: -400 }), is(73, "basarisiz", { dk: -1000, upd: -1 })] }); await k.bekle();
  assert.deepEqual(k.kok.querySelector("section.kq-dikkat").querySelectorAll("a.kq-satir").map((a) => a.getAttribute("href")), ["#is=72", "#is=71", "#is=70", "#is=73"]);
});

test("5b boş durumlar: dikkat yoksa panelde tek satır; planlı yoksa 'Planlı gönderi yok' (uydurma tarih yok); boş kuyrukta eylem kartı", async () => {
  const yalnizPlan = kur({ isler: temel().filter((j) => !["basarisiz", "kontrol", "onay_bekliyor"].includes(j.state)) }); await yalnizPlan.bekle();
  assert.deepEqual(metinler(yalnizPlan.kok, "h2"), ["Sıradaki gönderi: Bugün 14:00", "Ardından 2"]);
  assert.equal(yalnizPlan.kok.querySelector(".tq-panel p.tq-temiz").textContent, "Onay bekleyen ya da takılan gönderi yok.");
  const yalnizDikkat = kur({ isler: temel().filter((j) => !["taslak", "planlandi"].includes(j.state)) }); await yalnizDikkat.bekle();
  assert.deepEqual(metinler(yalnizDikkat.kok, "h2"), ["Planlı gönderi yok", "İlgini bekleyenler 3"]);
  assert.equal(yalnizDikkat.kok.querySelector("[data-kq-kalan]"), null, "tarih uydurulmaz");
  const biten = kur({ isler: temel().filter((j) => ["iptal", "yayinlandi"].includes(j.state)) }); await biten.bekle();
  assert.deepEqual(metinler(biten.kok, "h2"), ["Planlı gönderi yok"]);
  assert.equal(biten.kok.querySelector("section.tq-sira-yok p.kq-acik-yok").textContent, "Açık gönderi yok. Yeni bir gönderi ekleyebilirsin.");
  const bos = kur({ isler: [] }); await bos.bekle();
  assert.ok(bos.kok.querySelector(".kq-bos"), "boş kuyruk kartı aynı");
  // takvim değişmedi: başarısız iş günündeki çipte kalır
  const t = kur({ hash: "#takvim", isler: [is(23, "basarisiz", { dk: 60 }), is(41, "planlandi", { dk: 120 })] }); await t.bekle();
  assert.equal(t.kok.querySelectorAll("a.kq-cip").length, 2);
  assert.equal(t.kok.querySelector("section.kq-bolum"), null);
});

/* ---------- 6 ---------- */
test("6 örnek kip: simülatör başarısız işte kaldırmayı kabul eder (dismissed, updated_at yerinde); kontrol düğmesiz", async () => {
  const k = kur({ host: "localhost", hash: "#ornek&is=1039" }); await k.bekle();
  const e = k.kok.querySelector(".kq-eylem");
  assert.ok(bul(e, "Kuyruktan kaldır"), "örnek başarısız işte düğme");
  bul(k.kok, "Kuyruktan kaldır").click(); bul(k.kok, "Kaldır").click(); await k.bekle();
  assert.equal(k.istek.length, 0, "örnek kipte ağ isteği yok");
  assert.equal(k.loc.hash, "#ornek&liste");
  assert.match(k.kok.querySelector(".ck-uyari--ok").textContent, /^Kuyruktan kaldırıldı\./);
  await k.git("#ornek&is=1039");
  assert.equal(k.kok.querySelector(".kq-eylem p.kq-durum-metin").textContent, "Kuyruktan kaldırıldı; yayınlanamamıştı.");
  assert.match(metinler(k.kok, ".kq-gecmis li")[0], /Kuyruktan kaldırıldı$/);
  // ykux9 (A-8.2): neden Geçmiş'te (başarısızlık olayı); Son hata satırı tekrar yazılmaz
  assert.ok(metinler(k.kok, ".kq-gecmis li").some((x) => x.includes("Hesap bağlantısının süresi doldu ya da izin geri alındı; hesabı yeniden bağla.")));
  assert.equal(bilgi(k, "Son hata"), null);
  const c = kur({ host: "localhost", hash: "#ornek&is=1040" }); await c.bekle();
  assert.equal(bul(c.kok, "Kuyruktan kaldır"), undefined);
  const sim = kes(ORN, "else if (act === 'cancel') {");
  assert.match(sim, /if \(j\.state === 'basarisiz'\) \{ var ua = j\.updated_at; olay\(j, 'basarisiz', 'iptal', 'dismissed'\); j\.updated_at = ua; j\.last_error = 'dismissed:' \+ \(j\.last_error \|\| ''\); \}/);
  assert.match(sim, /else if \(!EDITABLE\[j\.state\]\) return hata\(409, 'state'\);/, "kontrol ve öteki durumlar 409");
});

/* ---------- 7 ---------- */
test("7 kaynak: CSS bloğu (token, kit), satır içi stil / HTML dizesi yok, hak / Viral dokunulmadı, ?v", () => {
  const blok = KC.slice(KC.indexOf("18 · ykux4"), KC.indexOf("E5 · boş kuyruk"));
  assert.ok(KC.indexOf("18 · ykux4") > KC.indexOf("17 · ykux2"));
  assert.match(blok, /\.kq-bolum\{display:grid;grid-template-columns:minmax\(0,1fr\);gap:var\(--s2\);min-width:0\}/);
  assert.match(blok, /\.kq-bolum-say\{color:var\(--ink3\);font:var\(--t-13\);font-variant-numeric:tabular-nums\}/);
  assert.doesNotMatch(blok, /#[0-9a-f]{3,6}\b|!important|z-index|--accent|amber/i);
  assert.doesNotMatch(KC, /kq-dikkat-liste/, "ölü kural kalmadı");
  for (const f of ["function listeGoster(", "function yeniMetinle(", "function iptalAkis(", "function kaldirildiMi(", "function dugmeSira("]) assert.doesNotMatch(kes(K, f), /style|innerHTML|insertAdjacentHTML/, f);
  assert.doesNotMatch(K, /kilitliMi|Viral/);
  for (const [d, h] of Object.entries(SAYFA)) {
    assert.equal(h.split('/assets/studyo-kuyruk.js?v=f55"').length - 1, 1, d);
    assert.equal(h.split('/assets/studyo-kuyruk.css?v=f46"').length - 1, 1, d);
    assert.equal(h.split('/assets/studyo-kuyruk-ornek.js?v=f7"').length - 1, 1, d);
    assert.doesNotMatch(h, /studyo-kuyruk\.js\?v=f3[01]"|studyo-kuyruk\.css\?v=f2[78]"|studyo-kuyruk-ornek\.js\?v=f[56]"/, d);
  }
});
