// node --test src/smc-kuyruk-ykux2.test.mjs — Yayın kuyruğu ykux2: plan kilidi (Basic/deneme; YOL ykux2, §2-O6/O7, Ç8, Y-6, D-6.1/6.2, A-1.1, G-4.1, H-4).
// Gerçek studyo-kuyruk.js + studyo-kuyruk-ornek.js küçük bir DOM saplamasıyla vm'de çalıştırılır; /publish/* sahte (fetch).
// 1) destekYaz plan_required'ı saklar (null = kapı yok, 'pro' = kilitli, alan yoksa son bilinen); 403 plan_required da kilitler.
// 2) Liste boşken kilit görünümü: kit ck-kilitli > [inert] soluk örnek liste (ornek.js satırları) + ck-kilit-kart ck-durum ck-durum--kilit;
//    "Gönderi ekle" / "Geçmişten seç" yok. İşi olan kilitli hesap listesini görür (kilit kutusu üstte, yeni iş düğmesi yok).
// 3) #yeni, #gecmis, ?taslak, ?ek, ?kutuphane: form yerine aynı kilit kartı; düzenleme (#duzenle) açık.
// 4) Ayrıntı: taslak / onay_bekliyor / basarisiz / kontrol işlerinde gönderme, onay ve yeniden deneme yerine kilit kutusu; Düzenle,
//    iptal / reddet, "Yayında, işaretle" ve kopyala açık. Doğrudan ayrıntıya gelince plan bir kez liste yanıtından öğrenilir.
// 5) Form 403 plan_required: "Tekrar dene" yok, "Planları gör" var; metin HATA.plan_required aynen. Onay 403'ünde de bağlantı.
// 6) Metinler bayt bayt var olan dizelerden (smc-hesap.js, studyo-kurgu-yayin.js PRO_BAG); hak / fiyat metinleri değişmedi.
// 7) Pro hesapta (plan_required null) görünüm eskisiyle aynı; CSS bloğu; ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const K = oku("assets/studyo-kuyruk.js"), KC = oku("assets/studyo-kuyruk.css"), ORN = oku("assets/studyo-kuyruk-ornek.js");
const SAYFA = { tr: oku("yayin-kuyrugu.html"), en: oku("en/publish-queue.html") };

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

/* ---------- sahte API ---------- */
const AN = Date.parse("2026-12-25T09:00:00Z");
const Z = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, "Z");
const dk = (n) => AN + n * 60000;
const is = (id, state, ek = {}) => ({ id, rid: "r" + id, platform: "linkedin", state, body: "Gönderi #" + id, media_url: null, media_type: "image", run_at: Z(dk(ek.dk ?? 600)), approved_at: null, attempts: 0, next_try_at: null, last_error: null, remote_id: null, created_at: Z(dk(-120)), updated_at: Z(dk(-30)), platform_opts: null, ...ek });
const ISLER = [is(30, "onay_bekliyor"), is(31, "onay_bekliyor", { last_error: "plan_required" }), is(40, "taslak"), is(23, "basarisiz", { dk: -1500, last_error: "reconnect", attempts: 1 }),
  is(25, "kontrol", { dk: -1400, last_error: "lease_expired" }), is(42, "iptal", { dk: -3000 }), is(43, "yayinlandi", { dk: -4000 })];

function kur({ hash = "#liste", search = "", plan = "pro", isler = ISLER, en = false, yazma403 = false, ornek = true, medya = false, platformlar = ["linkedin", "instagram"] } = {}) {
  const kokEl = new Dugum("div"); kokEl.setAttribute("id", "kq-kok"); kokEl.className = "kq-kok";
  const belgeKok = new Dugum("html"); BELGE.kok = belgeKok; BELGE.aktif = null;
  const main = new Dugum("main"); main.setAttribute("id", "icerik"); belgeKok.appendChild(main);
  for (const id of ["kq-yakinda", "kq-acik", "kq-canli", "kq-ornek", "kq-yakinda-b"]) { const d = new Dugum(id === "kq-canli" ? "p" : "section"); d.setAttribute("id", id); main.appendChild(d); }
  main.querySelector("#kq-acik").appendChild(kokEl);
  const meta = new Dugum("meta"); meta.setAttribute("name", "api-base"); meta.setAttribute("content", "https://api.ornek.test"); belgeKok.appendChild(meta);
  const istek = [];
  const loc = { hash, search, hostname: "app.socialmediacorner.co", pathname: en ? "/en/publish-queue" : "/yayin-kuyrugu", replace() {} };
  const yanit = (yontem, yol) => {
    istek.push(yontem + " " + yol);
    const liste = { ok: true, jobs: isler, enabled: true, media_types: ["image", "video"], li_formats: ["image"], platforms: platformlar, media_upload: true, ...(plan === "alan-yok" ? {} : { plan_required: plan }) };
    if (yol === "/publish/jobs" && yontem === "GET") return [200, liste];
    if (((yontem !== "GET" && (yol === "/publish/jobs" || yol === "/publish/media" || /\/(submit|approve|retry)$/.test(yol))) || yol.startsWith("/publish/tiktok/creator")) && ((plan && plan !== "alan-yok") || yazma403)) return [403, { ok: false, error: "plan_required", plan: "pro" }];
    const m = /^\/publish\/jobs\/(\d+)$/.exec(yol);
    if (m && yontem === "GET") { const j = isler.find((x) => x.id === +m[1]); return j ? [200, { ok: true, job: j, events: [] }] : [404, { ok: false, error: "not_found" }]; }
    if (yol.startsWith("/app/drafts")) return [200, { ok: true, drafts: [{ id: 501, kind: "linkedin", body: "Taslak", created_at: Z(dk(-200)) }] }];
    return [404, { ok: false, error: "not_found" }];
  };
  const dinle = {}, win = {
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
  const zaman = [];
  const ctx = {
    window: win, document, location: loc, crypto: win.crypto, history: { replaceState() {} }, navigator: {},
    fetch: (u, o) => { const [st, g] = yanit(o.method, u.replace("https://api.ornek.test", "")); return Promise.resolve({ status: st, ok: st < 400, text: () => Promise.resolve(JSON.stringify(g)) }); },
    setTimeout: (f, ms) => { zaman.push(f); return zaman.length; }, clearTimeout() {}, requestAnimationFrame: (f) => { zaman.push(f); return 1; },
    getComputedStyle: () => ({ paddingLeft: "0" }), Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(AN); } static now() { return AN; } },
    Intl, Promise, Map, Set, URL, JSON, Math, Array, Object, String, Number, RegExp, Uint8Array, btoa: (s) => Buffer.from(s, "binary").toString("base64"), console,
  };
  win.document = document; win.location = loc;
  vm.createContext(ctx);
  ctx.window.Studyo = {};
  // ?ek: Stüdyo medya seçici saplaması; hazırla çağrılırsa yükleyiciyi (POST /publish/media) gerçekten çalıştırır
  const ms = { oku: 0, hazirla: 0 };
  if (medya) ctx.window.Studyo.medyaSec = {
    ekOku: () => { ms.oku++; return Promise.resolve({ tur: "gorsel", ad: "a.jpg", dosyalar: [] }); },
    hazirla: (k, o) => { ms.hazirla++; return Promise.resolve(o.yukle({}, 0)).then(() => ({ ok: false, kod: "server" })); },
  };
  if (ornek) vm.runInContext(ORN.replace("var S = window.Studyo;", "var S = window.Studyo;"), ctx);
  vm.runInContext(K, ctx);
  // mikro görevleri ve setTimeout/rAF kuyruğunu boşalt
  const bekle = async () => { for (let i = 0; i < 30; i++) { await new Promise((r) => setImmediate(r)); while (zaman.length) zaman.shift()(); } };
  const git = async (h) => { loc.hash = h; (dinle.hashchange || []).forEach((f) => f()); await bekle(); };
  return { kok: kokEl, main, istek, bekle, git, loc, ms };
}
const metinler = (kap, sec) => kap.querySelectorAll(sec).map((x) => x.textContent);
const gorunurDugmeler = (kok) => kok.querySelectorAll("button, a.btn").filter((x) => !x.closest("[inert]") && !x.closest("[hidden]")).map((x) => x.textContent);

/* ---------- 1 ---------- */
test("1 destekYaz: plan_required saklanır; null açık, 'pro' kilitli; alan yoksa kilit yok (brandcorner / eski worker)", async () => {
  for (const [plan, kilit] of [["pro", true], [null, false], ["alan-yok", false]]) {
    const k = kur({ plan }); await k.bekle();
    assert.equal(!!k.kok.querySelector(".kq-plan-kilit"), kilit, String(plan));
    assert.equal(!!k.kok.querySelector('a.btn[href="#yeni"]'), !kilit, String(plan) + " Gönderi ekle");
  }
  assert.match(K, /if \(d && sahip\(d, 'plan_required'\)\) planGerek = d\.plan_required \? String\(d\.plan_required\) : null;/);
});

/* ---------- 2 ---------- */
test("2a liste boş + kilitli: ck-kilitli > [inert] örnek liste (≤5, yarından) + ck-kilit-kart; yeni iş düğmesi yok (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ plan: "pro", isler: [], en }); await k.bekle();
    const kilit = k.kok.querySelector("section.ck-kilitli.kq-kilit");
    assert.ok(kilit, "kilit kabı");
    const [ornek, kart] = kilit.children;
    assert.equal(ornek.inert, true, "örnek inert");
    assert.ok(ornek.classList.contains("kq-kilit-ornek"));
    assert.deepEqual(kart.className.split(" ").slice(0, 3), ["ck-kilit-kart", "ck-durum", "ck-durum--kilit"]);
    const satirlar = ornek.querySelectorAll("a.kq-satir");
    assert.ok(satirlar.length >= 1 && satirlar.length <= 5, "örnek satır sayısı " + satirlar.length);
    assert.equal(metinler(ornek, ".kq-gun-baslik")[0].split(" · ")[0], en ? "Tomorrow" : "Yarın", "örnek yarından başlar");
    const b = kart.querySelector("h2.ck-durum__baslik");
    assert.equal(b.textContent, en ? "Auto-sharing is on the Pro plan." : "Otomatik paylaşım Pro planda.");
    assert.equal(b.getAttribute("id"), "kq-kilit-b");
    assert.equal(kilit.getAttribute("aria-labelledby"), "kq-kilit-b");
    const ik = kart.querySelector(".ck-durum__ikon");
    assert.equal(ik.getAttribute("aria-hidden"), "true");
    assert.equal(ik.children[0].ns, "http://www.w3.org/2000/svg");
    const a = kart.querySelector(".ck-durum__eylem a");
    assert.deepEqual([a.textContent, a.getAttribute("href"), a.className], [en ? "See plans" : "Planları gör", en ? "/en/pricing#pl-pro" : "/fiyatlar#pl-pro", "btn btn-cizgi"]);
    // örnek satırlar "örnek" işaretiyle (kullanıcının kendi işi sanılmaz); ornekRozet dizesi aynen. ykux11 (G-1.4): satırda tek rozet
    // (durum); "örnek" meta satırının sonunda metin
    assert.equal(ornek.querySelectorAll(".rozet").filter((x) => !x.hasAttribute("data-durum")).length, 0, "satırda durum dışı rozet yok");
    const orMeta = ornek.querySelectorAll("a.kq-satir .rw-m").map((x) => x.textContent);
    assert.equal(orMeta.length, satirlar.length, "her örnek satırda meta");
    assert.ok(orMeta.every((x) => x.endsWith(" · " + (en ? "sample" : "örnek"))), orMeta.join(" | "));
    assert.deepEqual(gorunurDugmeler(k.kok), [en ? "See plans" : "Planları gör"], "Gönderi ekle / Geçmişten seç / Kendim yazacağım çizilmez");
    assert.equal(k.kok.querySelector(".kq-ust-eylem"), null);
    assert.deepEqual(metinler(k.kok, "a.kq-sekme"), en ? ["List", "Calendar"] : ["Liste", "Takvim"], "sekmeler kalır");
    assert.equal(k.kok.querySelector(".kq-bos"), null, "boş kuyruk kartı yerine kilit");
  }
});

test("2b kilit örneği: ornek.js yoksa yalnız kart (sheet); örnek seçimi yalnız taslak/onay/planlı, sıralı, tam gün kaydırılır", async () => {
  const k = kur({ plan: "pro", isler: [], ornek: false }); await k.bekle();
  assert.equal(k.kok.querySelector(".ck-kilitli"), null);
  const y = k.kok.querySelector("section.sheet.kq-kilit.kq-kilit-yalniz");
  assert.ok(y && y.querySelector(".ck-kilit-kart.ck-durum.ck-durum--kilit"));
  assert.equal(y.querySelector(".ck-durum__eylem a").className, "btn btn-cizgi", "iki kolda aynı düğme (örneksiz kolda amber yok)");
  // gerçek ornek.js satırlarıyla: saatler korunur, durumlar süzülür
  const k2 = kur({ plan: "pro", isler: [] }); await k2.bekle();
  const satir = k2.kok.querySelectorAll(".kq-kilit-ornek a.kq-satir");
  assert.equal(satir.length, 5);
  const durumlar = satir.map((a) => a.querySelector(".rozet[data-durum]") ? a.querySelector(".rozet[data-durum]").getAttribute("data-durum") : a.textContent);
  for (const d of durumlar) assert.ok(["taslak", "onay_bekliyor", "planlandi"].includes(d), d);
  assert.deepEqual(metinler(k2.kok, ".kq-kilit-ornek .kq-saat"), ["09:30", "18:00", "12:15", "10:00", "19:30"], "ornek.js saatleri aynen");
  assert.match(K, /var KILIT_ORNEK_DURUM = \{ taslak: 1, onay_bekliyor: 1, planlandi: 1 \}, KILIT_ORNEK_N = 5;/);
  assert.doesNotMatch(ORN, /ykux2|plan_required/, "studyo-kuyruk-ornek.js ykux2'de kilit kuralı taşımaz (plan_required yok)");
});

test("2c kilitli ama işi var: liste görünür (görüntüleme açık), üstte kilit kutusu; takvimde 'Bu güne ekle' yok; iptal işinde 'Yeni gönderi ekle' yok", async () => {
  const k = kur({ plan: "pro" }); await k.bekle();
  const u = k.kok.querySelector(".ck-uyari.kq-plan-kilit");
  assert.equal(u.querySelector(".ck-uyari__metin").textContent, "Otomatik paylaşım Pro planda.");
  const a = u.querySelector(".ck-uyari__eylem a");
  assert.deepEqual([a.textContent, a.getAttribute("href"), a.className], ["Planları gör", "/fiyatlar#pl-pro", "btn btn-cizgi btn-kucuk"]);
  assert.ok(k.kok.querySelectorAll("a.kq-satir").length >= 5, "işler listede, tıklanabilir");
  assert.equal(k.kok.querySelector("[inert]"), null);
  assert.ok(!metinler(k.kok, ".rozet").includes("örnek"), "gerçek işlerde örnek rozeti yok");
  // tas2-kuyruk: "sahne önde" — kutu başlık şeridinin altındaki sahnenin ilk öğesi, sıradaki gönderinin hemen üstünde
  const iki = k.kok.querySelector(".tq-iki"), sahne = k.kok.querySelector(".tq-sahne");
  assert.equal(k.kok.children.indexOf(iki), k.kok.children.indexOf(k.kok.querySelector(".kq-ust")) + 1, "sahne başlık şeridinin hemen altında");
  assert.equal(iki.children.indexOf(sahne), 0); assert.equal(sahne.children.indexOf(u), 0, "kutu sahnenin başında");
  assert.ok(sahne.children[1].classList.contains("tq-sira"), "kutunun altında sıradaki gönderi");
  await k.git("#takvim");
  assert.ok(k.kok.querySelector(".kq-plan-kilit"));
  assert.equal(k.kok.querySelector(".kq-gune-ekle"), null);
  // ykux12: hafta okları ikon düğme (ad aria-label'da)
  assert.deepEqual(k.kok.querySelectorAll("button, a.btn").filter((x) => !x.closest("[inert]")).map((x) => x.getAttribute("aria-label") || x.textContent).filter((x) => /hafta|Planları/.test(x)), ["Planları gör", "Önceki hafta", "Sonraki hafta"]);
  await k.git("#is=42");
  assert.deepEqual(gorunurDugmeler(k.kok.querySelector(".kq-eylem")), ["Metni kopyala"]);
});

/* ---------- 3 ---------- */
test("3 #yeni, #gecmis, ?taslak, ?ek, ?kutuphane: form yerine aynı kilit kartı; #duzenle açık", async () => {
  for (const [hash, search] of [["#yeni", ""], ["#gecmis", ""], ["", "?taslak=501"], ["", "?ek=ek-abcdef12"], ["", "?kutuphane=12"], ["#yeni&gun=2026-12-30", ""]]) {
    const k = kur({ plan: "pro", hash, search }); await k.bekle();
    assert.equal(k.kok.querySelector("form"), null, hash + search + " form açılmaz");
    const kap = k.kok.querySelector("section.ck-kilitli.kq-kilit");
    assert.ok(kap && kap.children[0].inert && kap.children[1].className.startsWith("ck-kilit-kart ck-durum ck-durum--kilit"), hash + search + " kilit kartı");
    assert.equal(k.kok.querySelector(".kq-geri a").getAttribute("href"), "#liste");
    assert.deepEqual(gorunurDugmeler(k.kok), ["Planları gör"], hash + search);
    assert.ok(!k.istek.some((x) => x.startsWith("POST")), "yazma isteği yok");
  }
  // ?ek: dosya okunmaz / POST /publish/media'ya gönderilmez (o da 403); ?taslak: /app/drafts sorulmaz
  const e = kur({ plan: "pro", search: "?ek=ek-abcdef12", medya: true }); await e.bekle();
  assert.ok(e.kok.querySelector("section.ck-kilitli.kq-kilit"));
  assert.deepEqual([e.ms.oku, e.ms.hazirla], [0, 0], "ek dosyası okunmaz, yüklenmez");
  assert.ok(!e.istek.includes("POST /publish/media"), "POST /publish/media yok");
  const ep = kur({ plan: null, search: "?ek=ek-abcdef12", medya: true }); await ep.bekle();
  assert.ok(ep.istek.includes("POST /publish/media") && ep.ms.hazirla === 1, "Pro'da ?ek eskisi gibi yüklenir (saplama doğru)");
  const t = kur({ plan: "pro", search: "?taslak=501&ek=ek-abcdef12", medya: true }); await t.bekle();
  assert.ok(t.kok.querySelector("section.ck-kilitli.kq-kilit"));
  assert.ok(!t.istek.some((x) => x.includes("/app/drafts")), "taslak okunmaz");
  assert.deepEqual([t.ms.oku, t.ms.hazirla], [0, 0]);
  await t.git("#liste");
  assert.ok(t.kok.querySelector(".kq-plan-kilit") && !t.kok.querySelector(".ck-kilitli"), "bekleyen taslak/ek tüketildi, liste açılır");
  const d = kur({ plan: "pro", hash: "#duzenle=30" }); await d.bekle();
  assert.ok(d.kok.querySelector("form"), "düzenleme açık (P:31-33)");
  assert.equal(d.kok.querySelector(".ck-kilitli"), null);
  const yukleBtn = (k) => k.kok.querySelectorAll("button").find((x) => x.textContent === "Dosya yükle");
  assert.equal(yukleBtn(d).hidden, true, "kilitliyken Dosya yükle gizli (POST /publish/media plana bağlı)");
  const dp = kur({ plan: null, hash: "#duzenle=30" }); await dp.bekle();
  assert.equal(yukleBtn(dp).hidden, false, "Pro'da Dosya yükle var");
  // TikTok işini düzenleme: creator isteği atılmaz, "Tekrar dene" yerine kilit + Planları gör
  const ttIs = [is(45, "onay_bekliyor", { platform: "tiktok", media_type: "video", media_url: "https://x.test/v.mp4" })];
  const tt = kur({ plan: "pro", hash: "#duzenle=45", isler: ttIs, platformlar: ["linkedin", "instagram", "tiktok"] }); await tt.bekle();
  assert.ok(tt.kok.querySelector("form"), "TikTok düzenleme açık");
  assert.ok(!tt.istek.some((x) => x.includes("/publish/tiktok/creator")), "creator isteği yok");
  const ttNot = tt.kok.querySelectorAll(".ck-uyari--uyari").find((x) => x.textContent.startsWith("Otomatik paylaşım Pro planda."));
  assert.ok(ttNot && ttNot.textContent === "Otomatik paylaşım Pro planda. Planları gör", "TikTok kilit notu");
  assert.ok(!gorunurDugmeler(tt.kok).includes("Yeniden dene"));
  // plan bu arada düştüyse (creator 403): aynı not, Tekrar dene yok
  const tt2 = kur({ plan: null, yazma403: true, hash: "#duzenle=45", isler: ttIs, platformlar: ["linkedin", "instagram", "tiktok"] }); await tt2.bekle();
  assert.ok(tt2.istek.some((x) => x.includes("/publish/tiktok/creator")));
  assert.ok(tt2.kok.querySelectorAll(".ck-uyari--uyari").some((x) => x.textContent === "Otomatik paylaşım Pro planda. Planları gör"), "creator 403 → kilit notu");
  assert.ok(!gorunurDugmeler(tt2.kok).includes("Yeniden dene"));
  // Pro: form açılır (değişmedi)
  const p = kur({ plan: null, hash: "#yeni" }); await p.bekle();
  assert.ok(p.kok.querySelector("form"));
});

test("3b hash geçişi (liste → #yeni / #gecmis): kilit kartı gelene dek eski görünüm aria-busy'siz kalmaz", async () => {
  const k = kur({ plan: "pro" }); await k.bekle();
  for (const h of ["#yeni", "#gecmis"]) {
    await k.git(h);
    assert.ok(k.kok.querySelector("section.ck-kilitli.kq-kilit"), h);
    assert.equal(k.kok.getAttribute("aria-busy"), null, h + " bitti() aria-busy'yi kaldırır");
    await k.git("#liste");
  }
  assert.match(K, /function kilitSayfa\(my, ust\) \{\n    if \(kok\.getAttribute\('aria-busy'\) !== 'true'\) yukleniyor\(\);/);
});

/* ---------- 4 ---------- */
test("4 ayrıntı (kilitli): onay / gönderme / yeniden deneme yerine kilit kutusu; Düzenle, iptal, işaretle açık", async () => {
  const bek = {
    30: ["Planları gör", "Düzenle", "Reddet"], 40: ["Planları gör", "Düzenle", "Taslağı iptal et"], 23: ["Planları gör", "Metni kopyala", "Kuyruktan kaldır"],
    25: ["Yayında, işaretle", "Planları gör"], 31: ["Düzenle", "Reddet"],
  };
  for (const [id, d] of Object.entries(bek)) {
    const k = kur({ plan: "pro", hash: "#is=" + id }); await k.bekle();
    const e = k.kok.querySelector(".kq-eylem");
    assert.ok(e, "eylem kartı " + id);
    assert.deepEqual(gorunurDugmeler(e).filter((x) => x !== "Metni kopyala" || id === "23"), d, "#" + id);
    assert.equal(e.querySelector(".kq-onay"), null, "#" + id + " onay bloğu yok");
    assert.equal(e.querySelectorAll(".kq-onay-kutu").length, 0);
    assert.ok(!gorunurDugmeler(e).some((x) => /Onayla|Onaya gönder|yeniden dene/.test(x)), "#" + id);
    assert.equal(e.querySelectorAll("a").filter((a) => a.getAttribute("href") === "/fiyatlar#pl-pro").length, 1, "#" + id + " tek Planları gör");
  }
  // kilitliyken kapalı eylemi öneren cümleler çizilmez; kontrol işinde yalnız "kontrol et + işaretle" kısmı kalır
  const metinOku = async (id, plan) => { const k = kur({ plan, hash: "#is=" + id }); await k.bekle(); return k.kok.querySelector(".kq-eylem").textContent; };
  for (const id of [30, 31, 40, 25]) assert.doesNotMatch(await metinOku(id, "pro"), /Onaylarsan|Gönderdiğinde|yeniden dene|Yeniden onayla\./, "#" + id);
  assert.match(await metinOku(25, "pro"), /Önce LinkedIn hesabını kontrol et\. Gönderi oradaysa işaretle\.(?!;)/);
  // ykux9 (A-4.2): "Onay bekliyor" durum başlığında, cümle altında
  assert.match(await metinOku(30, null), /Onay bekliyorOnaylarsan seçilen saatte yayınlanır/, "Pro'da cümle (durum adı başlıkta)");
  assert.match(await metinOku(40, null), /Gönderdiğinde onayını bekler/);
  assert.match(await metinOku(25, null), /Gönderi oradaysa işaretle; yoksa yeniden dene\. Kontrol etmeden yeniden denersen/);
  const ac = [is(32, "onay_bekliyor", { last_error: "account_changed" })];
  const acK = kur({ plan: "pro", hash: "#is=32", isler: ac }); await acK.bekle();
  assert.doesNotMatch(acK.kok.querySelector(".kq-eylem").textContent, /Yeniden onayla/, "hesap değişti notu kilitliyken onay istemez");
  const acP = kur({ plan: null, hash: "#is=32", isler: ac }); await acP.bekle();
  assert.match(acP.kok.querySelector(".kq-eylem .ck-uyari--uyari").textContent, / Yeniden onayla\.$/);
  // cron'un düşürdüğü işte not aynı + Planları gör, ayrı kutu yok (tek mesaj)
  const k = kur({ plan: "pro", hash: "#is=31" }); await k.bekle();
  const not = k.kok.querySelector(".kq-eylem .ck-uyari--uyari"); // ykux8: kit uyarı tonu
  assert.equal(not.textContent, "Planın Pro olmadığı için onay düştü ve gönderi yayınlanmadı; otomatik paylaşım Pro planda. Pro plana geçince yeniden onayla. Planları gör");
  assert.equal(k.kok.querySelector(".kq-eylem .kq-plan-kilit"), null);
  // başarısız: hata kutusu kalır, adımlar ("Yeniden onayla") yok
  const b = kur({ plan: "pro", hash: "#is=23" }); await b.bekle();
  assert.ok(b.kok.querySelector(".kq-eylem .ck-uyari--hata"));
  assert.equal(b.kok.querySelector(".kq-adimlar"), null);
});

test("4b doğrudan ayrıntı: plan bir kez liste yanıtından öğrenilir (paralel); Pro'da ayrıntı eskisiyle aynı", async () => {
  const k = kur({ plan: "pro", hash: "#is=30" }); await k.bekle();
  assert.deepEqual(k.istek.filter((x) => x.startsWith("GET /publish/jobs")).sort(), ["GET /publish/jobs", "GET /publish/jobs/30"]);
  await k.git("#is=40");
  assert.equal(k.istek.filter((x) => x === "GET /publish/jobs").length, 1, "ikinci ayrıntıda liste yeniden sorulmaz");
  for (const [id, d] of [[30, ["Onayla ve planla", "Düzenle", "Reddet"]], [23, ["Onayla ve yeniden dene", "Metni kopyala", "Kuyruktan kaldır"]], [25, ["Yayında, işaretle", "Yayında değil, yeniden dene"]], [40, ["Onaya gönder", "Düzenle", "Taslağı iptal et"]], [42, ["Metni kopyala", "Bu metinle yeni gönderi"]]]) {
    const p = kur({ plan: null, hash: "#is=" + id }); await p.bekle();
    assert.deepEqual(gorunurDugmeler(p.kok.querySelector(".kq-eylem")), d, "Pro #" + id);
    assert.equal(p.kok.querySelector(".kq-plan-kilit"), null);
  }
  const p = kur({ plan: null }); await p.bekle();
  assert.deepEqual(gorunurDugmeler(p.kok), ["Geçmişten seç", "Gönderi ekle", "4 gönderi ilgini bekliyor"], "Pro liste üst çubuğu aynı; tas2-kuyruk: dar ekranda ilgi bekleyenlere götüren düğme");
  const bos = kur({ plan: null, isler: [] }); await bos.bekle();
  assert.ok(bos.kok.querySelector(".kq-bos"));
  assert.equal(bos.kok.querySelector(".ck-kilitli"), null);
});

/* ---------- 5 ---------- */
test("5 403 plan_required: formda 'Yeniden dene' yok + Planları gör (metin aynen); onayda bağlantı; sonra kilit oturumda kalır", async () => {
  const k = kur({ plan: null, yazma403: true, hash: "#yeni" }); await k.bekle();
  const form = k.kok.querySelector("form");
  const metin = form.querySelector("#kq-metin"); metin.value = "Plan bu arada düştü.";
  const taslak = form.querySelector('button[data-eylem="taslak"]'); taslak.click();
  form.dispatchEvent({ type: "submit", preventDefault() {}, target: form });
  await k.bekle();
  const kutu = k.kok.querySelector(".bildirim-hata");
  assert.ok(kutu, "hata kutusu");
  assert.equal(kutu.textContent, "Otomatik paylaşım Pro planda. Planını yükselttikten sonra yeniden dene. (Kod: plan_required) Planları gör");
  assert.equal(kutu.querySelectorAll("button").length, 0, "Yeniden dene yok");
  assert.equal(kutu.querySelector("a").getAttribute("href"), "/fiyatlar#pl-pro");
  // düğmeler pasif (aria-disabled + nedeni kutu); yeniden basınca istek atılmaz, mesaj yerinde kalır
  assert.equal(kutu.getAttribute("id"), "kq-form-plan");
  for (const bt of form.querySelectorAll("button[data-eylem]")) assert.deepEqual([bt.getAttribute("aria-disabled"), bt.getAttribute("aria-describedby")], ["true", "kq-form-plan"], bt.textContent);
  const n = k.istek.filter((x) => x.startsWith("POST")).length;
  form.querySelector('button[data-eylem="onaya"]').click();
  form.dispatchEvent({ type: "submit", preventDefault() {}, target: form });
  await k.bekle();
  assert.equal(k.istek.filter((x) => x.startsWith("POST")).length, n, "ikinci basışta istek yok");
  assert.equal(k.kok.querySelector("#kq-form-plan"), kutu, "mesaj yerinde");
  await k.git("#yeni");
  assert.equal(k.kok.querySelector("form"), null, "403'ten sonra yeni form kilitli");
  // onay 403'ü
  const o = kur({ plan: null, yazma403: true, hash: "#is=30" }); await o.bekle();
  const kutucuk = o.kok.querySelector(".kq-onay-kutu"); kutucuk.checked = true;
  o.kok.querySelectorAll(".kq-onay button").find((x) => x.textContent === "Onayla ve planla").click();
  await o.bekle();
  const p = o.kok.querySelector(".kq-onay-sonuc .ck-uyari--hata");
  assert.equal(p.textContent, "Otomatik paylaşım Pro planda. Planını yükselttikten sonra yeniden dene. Planları gör");
  // forbidden'da (yetki) davranış aynı: Tekrar dene yok, bağlantı yok
  assert.match(K, /var izinsiz = son && son\.status === 403 && \(kod === 'forbidden' \|\| plan\);/);
});

/* ---------- 6 ---------- */
test("6 metinler bayt bayt var olan dizelerden; hak / fiyat metinleri değişmedi", () => {
  const HESAP = oku("assets/smc-hesap.js"), KURGU = oku("assets/studyo-kurgu-yayin.js");
  assert.ok(HESAP.includes('"Otomatik paylaşım Pro planda.":"Auto-sharing is on the Pro plan.",'));
  assert.ok(HESAP.includes('"Planları gör":"See plans",'));
  assert.ok(K.includes("var PLAN_KILIT = L('Otomatik paylaşım Pro planda.', 'Auto-sharing is on the Pro plan.');"));
  assert.ok(K.includes("var PLAN_BAG_AD = L('Planları gör', 'See plans'), PRO_BAG = (EN ? '/en/pricing' : '/fiyatlar') + '#pl-pro';"));
  assert.ok(KURGU.includes("var PRO_BAG=(EN?'/en/pricing':'/fiyatlar')+'#pl-pro'"), "hedef kurgu-yayin PRO_BAG ile aynı");
  assert.ok(oku("fiyatlar.html").includes('id="pl-pro"') && oku("en/pricing.html").includes('id="pl-pro"'));
  // HATA.plan_required ve sonHata plan_required aynen (yalnız form 403 kutusunda)
  assert.ok(K.includes("plan_required: L('Otomatik paylaşım Pro planda. Planını yükselttikten sonra yeniden dene.', 'Auto-sharing is on the Pro plan. Upgrade your plan, then try again.'),"));
  assert.ok(K.includes("plan_required: L('Planın Pro olmadığı için onay düştü ve gönderi yayınlanmadı; otomatik paylaşım Pro planda.', 'The approval was removed and the post was not published because your plan is no longer Pro; auto-sharing is on the Pro plan.'),"));
  assert.ok(K.includes("L('Pro plana geçince yeniden onayla.', 'Approve again after you move to Pro.')"));
  // fiyat yok, Viral / kilitliMi yok
  const ek = K.slice(K.indexOf("ykux2 (§2-O7)"), K.indexOf("var medyaYukle = false;"));
  assert.doesNotMatch(ek, /TL|\$\d|KDV|Viral|kilitliMi/);
  assert.doesNotMatch(K, /kilitliMi/);
});

/* ---------- 7 ---------- */
test("7 CSS bloğu (kit sınıfları, satır içi stil yok) ve ?v", () => {
  const blok = KC.slice(KC.indexOf("17 · ykux2"), KC.indexOf("E5 · boş kuyruk"));
  assert.ok(KC.indexOf("17 · ykux2") > 0 && KC.indexOf("17 · ykux2") < KC.indexOf("E5 · boş kuyruk"), "E5 bölümü sonda kalır");
  assert.match(blok, /\.ck-kilitli\.kq-kilit\{min-height:var\(--s-px320\)\}/);
  assert.match(blok, /\.kq-kilit-yalniz\{justify-self:center;max-width:35rem;padding:0\}/);
  assert.match(blok, /\.kq-plan-kilit \.ck-uyari__eylem\{margin-top:0\}/);
  assert.doesNotMatch(blok, /#[0-9a-f]{3,6}\b|!important|z-index/i, "renk ve katman token'dan");
  assert.doesNotMatch(K.slice(K.indexOf("ykux2: plan kilidi görünümü"), K.indexOf("function listeGoster(")), /style|innerHTML/);
  for (const [d, h] of Object.entries(SAYFA)) {
    assert.equal(h.split('/assets/studyo-kuyruk.js?v=f55"').length - 1, 1, d);
    assert.equal(h.split('/assets/studyo-kuyruk.css?v=f46"').length - 1, 1, d);
    assert.doesNotMatch(h, /studyo-kuyruk\.js\?v=f(1\d|2\d)"|studyo-kuyruk\.css\?v=f(1\d|2[0-6])"/, d);
    assert.ok(h.includes('/assets/studyo-kuyruk-ornek.js?v=f7"'), d + " örnek dosyası ?v (ykux4: kaldırma simülasyonu)");
  }
});
