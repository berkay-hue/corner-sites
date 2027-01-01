// node --test src/smc-kuyruk-ykux13.test.mjs — Yayın kuyruğu ykux13: form düzeni ve doğrulama (YOL ykux13; A-1.2, A-1.4, A-1.5, A-1.6,
// A-3.1, A-9.2; TikTok ≥ 44 px). Gerçek studyo-kuyruk.js küçük bir DOM saplamasıyla vm'de (ykux8 düzeni); /publish/* sahte, gövdeler kayıtlı.
// 1) Birincil sıra: birincil + Taslak + tek satır dipnot bir grup (≤860 yapışkan, alt sekme çubuğunun üstünde, 48 px); Vazgeç grubun dışında.
// 2) Toplu doğrulama: boş gönderimde bütün hatalı alanlar aria-invalid + alan altı metin; odak ilk hatalı alanda; 2+ hatada bağlantılı
//    ck-uyari--hata özeti; alan düzeldikçe özet küçülür; geçerli Instagram gövdesi önceki biçimle aynı.
// 3) Düzen: kanal → metin → sağ sütun (Biçim / Medya türü → Medya → Kanal ayarları → Zaman); metin kutusu ≥1024'te uzamaz.
// 4) TikTok / YouTube'da Medya türü grubu yok, yinelenen ipucu yok; TikTok rıza ve izin dizeleri bayt bayt aynı.
// 5) Düzenlemede kanal salt okunur dt/dd. 6) Saat etiketi "Saat" + "İstanbul saati (GMT+3)"; cihaz farklıysa canlı "Senin saatinle …".
// 7) TikTok izin satırları ve rıza bağlantısı ≥ 44 px (CSS). 8) Kaynak: satır içi stil / HTML dizesi yok, Viral / plan dokunulmadı, ?v.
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
const is = (id, state, ek = {}) => ({ id, rid: "r" + id, platform: "linkedin", state, body: "Gönderi #" + id, media_url: null, media_type: "image", run_at: Z(dk(ek.dk ?? 600)), approved_at: state === "planlandi" ? Z(dk(-60)) : null, attempts: 0, next_try_at: null, last_error: null, remote_id: null, created_at: Z(dk(-3000)), updated_at: Z(dk(-30)), platform_opts: null, ...ek });
const temel = () => [
  is(30, "onay_bekliyor", { platform: "instagram", media_url: "https://x.test/a.jpg" }), is(41, "planlandi", { dk: 900 }), is(40, "taslak", { dk: 1500 }),
];
const CREATOR = { ok: true, creator: { username: "deniz", nickname: "Deniz" }, privacy_options: ["PUBLIC_TO_EVERYONE", "SELF_ONLY"], max_duration_sec: 600 };
function kur({ hash = "#yeni", isler = temel(), en = false, creator = CREATOR, cihaz = { bolge: "Europe/Istanbul", ofset: 180 }, mq = null } = {}) {
  const kokEl = new Dugum("div"); kokEl.setAttribute("id", "kq-kok"); kokEl.className = "kq-kok";
  const belgeKok = new Dugum("html"); BELGE.kok = belgeKok; BELGE.aktif = null;
  const main = new Dugum("main"); main.setAttribute("id", "icerik"); belgeKok.appendChild(main);
  for (const id of ["kq-yakinda", "kq-acik", "kq-canli", "kq-yakinda-b"]) { const d = new Dugum(id === "kq-canli" ? "p" : "section"); d.setAttribute("id", id); main.appendChild(d); }
  main.querySelector("#kq-acik").appendChild(kokEl);
  const meta = new Dugum("meta"); meta.setAttribute("name", "api-base"); meta.setAttribute("content", "https://api.ornek.test"); belgeKok.appendChild(meta);
  const istek = [], govde = [], db = isler.map((j) => ({ ...j })), zaman = [], dinle = {};
  let h = hash;
  const loc = { search: "", hostname: "app.socialmediacorner.co", pathname: en ? "/en/publish-queue" : "/yayin-kuyrugu", replace() {},
    get hash() { return h; }, set hash(v) { const y = v[0] === "#" ? v : "#" + v; if (y === h) return; h = y; zaman.push(() => (dinle.hashchange || []).forEach((f) => f())); } };
  const yanit = (yontem, yol, g) => {
    istek.push(yontem + " " + yol);
    if (g) govde.push([yontem + " " + yol, JSON.parse(g)]);
    if (yol === "/publish/jobs" && yontem === "GET") return [200, { ok: true, jobs: db, enabled: true, media_types: ["image", "video"], li_formats: ["image", "multi_image", "video", "document"], platforms: ["linkedin", "instagram", "tiktok", "youtube"], media_upload: true, plan_required: null }];
    if (yol === "/publish/jobs" && yontem === "POST") { const j = { ...is(99, "taslak"), ...JSON.parse(g) }; db.push(j); return [200, { ok: true, job: j }]; }
    if (yol === "/publish/tiktok/creator") return creator ? [200, creator] : [500, { ok: false, error: "server" }];
    const m = /^\/publish\/jobs\/(\d+)(?:\/(submit|approve))?$/.exec(yol);
    const j = m && db.find((x) => x.id === +m[1]);
    if (m && !j) return [404, { ok: false, error: "not_found" }];
    if (m && !m[2] && yontem === "GET") return [200, { ok: true, job: j, events: [] }];
    if (m && m[2] === "submit") { j.state = "onay_bekliyor"; return [200, { ok: true, job: j }]; }
    if (m && !m[2] && yontem === "PUT") { Object.assign(j, JSON.parse(g || "{}")); return [200, { ok: true, job: j }]; }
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
    getComputedStyle: () => ({ paddingLeft: "0" }),
    Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(AN); } static now() { return AN; } getTimezoneOffset() { return -cihaz.ofset; } },
    Intl: { ...Intl, DateTimeFormat: function () { return { resolvedOptions: () => ({ timeZone: cihaz.bolge }) }; } },
    Promise, Map, Set, URL, JSON, Math, Array, Object, String, Number, RegExp, Uint8Array, TextEncoder, btoa: (s) => Buffer.from(s, "binary").toString("base64"), console,
  };
  win.document = document; win.location = loc;
  if (mq) win.matchMedia = (q) => { mq.sorgu = q; return mq; };
  vm.createContext(ctx);
  vm.runInContext(K, ctx);
  const bekle = async () => { for (let i = 0; i < 40; i++) { await new Promise((r) => setImmediate(r)); while (zaman.length) zaman.shift()(); } };
  const git = async (y) => { loc.hash = y; await bekle(); };
  return { kok: kokEl, main, istek, govde, bekle, git, loc, db };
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

/* ---------- 1 · birincil sıra (A-1.2) ---------- */
test("1a birincil sıra: birincil + Taslak + tek satır dipnot bir grupta, Vazgeç grubun dışında; birincil dipnota bağlı; planlı düzenlemede dipnot yok (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ en }); await k.bekle();
    const d = form(k).querySelector(".kq-dugmeler");
    assert.equal(d.parentNode, form(k)); assert.equal(form(k).children.at(-1), d, "formun son öğesi");
    const ana = d.querySelector(".kq-dugmeler-ana");
    assert.deepEqual(ana.children.map((x) => x.tagName + ":" + x.textContent), en ? ["BUTTON:Send for approval", "BUTTON:Save as draft", "P:Nothing is published until you approve it."]
      : ["BUTTON:Onaya gönder", "BUTTON:Taslak olarak kaydet", "P:Onaylamadan hiçbir şey yayınlanmaz."]);
    assert.deepEqual(d.children.map((x) => x.className), ["kq-dugmeler-ana", "btn btn-metin"], "Vazgeç yapışkan grubun dışında");
    assert.equal(d.children[1].textContent, en ? "Cancel" : "Vazgeç");
    const dip = ana.querySelector("p.kq-dipnot");
    assert.ok(dip.classList.contains("ipucu")); assert.equal(dip.getAttribute("id"), "kq-dipnot");
    assert.equal(ana.querySelector('button[data-eylem="onaya"]').getAttribute("aria-describedby"), "kq-dipnot");
    assert.equal(form(k).querySelectorAll(".ipucu").filter((p) => /hiçbir şey yayınlanmaz|Nothing is published/.test(p.textContent)).length, 1, "dipnot bir kez");
    const p = kur({ hash: "#duzenle=41", en }); await p.bekle();
    assert.equal(form(p).querySelector(".kq-dipnot"), null, "planlı: bilgi notu aynı şeyi söylüyor");
    assert.equal(form(p).querySelector('button[data-eylem="kaydet"]').getAttribute("aria-describedby"), "kq-duzenle-not");
    const o = kur({ hash: "#duzenle=30", en }); await o.bekle();
    assert.deepEqual(form(o).querySelector(".kq-dugmeler-ana").children.map((x) => x.textContent), en ? ["Save", "Nothing is published until you approve it."] : ["Kaydet", "Onaylamadan hiçbir şey yayınlanmaz."]);
  }
  assert.doesNotMatch(K, /Gönder dediğinde gönderi önce onayına düşer|When you send it, the post first waits/, "iki cümlelik eski dipnot yok");
});

test("1b CSS: ≤860'ta grup alt sekme çubuğunun (ve çerez bandının) üstüne yapışır, düğmeler 48 px; yazı alanı odaktayken akışa döner; geniş ekranda dipnot sırada sona", () => {
  const i = KC.indexOf("ykux13 (A-1.2)"), blok = KC.slice(i, KC.indexOf("/* ---------- 11 ·"));
  assert.ok(i > KC.indexOf("10 · Form") && i < KC.indexOf("11 · Ayrıntı"), "form bölümünde");
  assert.match(blok, /\.kq-dugmeler-ana\{display:contents\}/);
  assert.match(blok, /\.kq-dipnot\{order:1;flex:1 0 100%;max-width:none;margin:0\}/, "geniş ekranda yalnız metin görsel olarak sona; odak sırası aynı");
  assert.match(blok, /@media \(max-width:860px\)\{\n  \.kq-form>\.kq-dugmeler\{display:contents\}/, "grup formun ızgarasına çıkar (yapışkanlık formun boyunca)");
  assert.match(blok, /\.kq-dugmeler-ana\{[^}]*position:sticky;bottom:calc\(var\(--alt-bar\) \+ env\(safe-area-inset-bottom,0px\) \+ var\(--cerez-h,0px\)\);z-index:var\(--ck-z-yapiskan\);/);
  assert.match(blok, /\.kq-dugmeler-ana>\.btn\{flex:1 1 auto;min-height:var\(--ck-h-lg\)\}/, "48 px");
  assert.match(blok, /\.kq-form :is\(input,select,textarea,summary,button,a,\[tabindex\]\):not\(\.kq-dugmeler-ana \*\)\{scroll-margin-bottom:/, "odaktaki alan grubun altında kalmaz");
  assert.match(blok, /\.kq-form:has\(:is\(input:not\(\[type="checkbox"\],\[type="radio"\],\[type="date"\],\[type="time"\]\),textarea\):focus\) \.kq-dugmeler-ana\{position:static;box-shadow:none\}/);
  assert.doesNotMatch(blok, /#[0-9a-f]{3,8}\b|!important|--accent|amber|linear-gradient/i);
});

test("1c < 360 px: Taslak yapışkan sıranın dışında, Vazgeç'in yanında (DOM = görsel = Tab sırası); genişleyince geri döner, odak korunur; CSS 48 px", async () => {
  for (const en of [false, true]) {
    const mq = { matches: true, dinle: [], addEventListener(t, f) { this.dinle.push(f); }, removeEventListener(t, f) { this.dinle = this.dinle.filter((g) => g !== f); } };
    const k = kur({ en, mq }); await k.bekle();
    assert.equal(mq.sorgu, "(width < 360px)");
    const d = form(k).querySelector(".kq-dugmeler"), ana = d.querySelector(".kq-dugmeler-ana");
    assert.deepEqual(ana.children.map((x) => x.tagName), ["BUTTON", "P"], "yapışkan: birincil + dipnot");
    assert.equal(ana.children[0].getAttribute("data-eylem"), "onaya");
    assert.deepEqual(d.children.map((x) => x.className), ["kq-dugmeler-ana", "btn btn-cizgi", "btn btn-metin"], "Taslak Vazgeç'ten önce, yapışkan sıranın dışında");
    const taslak = d.children[1]; taslak.focus();
    mq.matches = false; mq.dinle.forEach((f) => f());
    assert.deepEqual(ana.children.map((x) => x.textContent), en ? ["Send for approval", "Save as draft", "Nothing is published until you approve it."]
      : ["Onaya gönder", "Taslak olarak kaydet", "Onaylamadan hiçbir şey yayınlanmaz."]);
    assert.equal(BELGE.aktif, taslak, "odak korunur");
    // Taslak hâlâ kendi eylemiyle gönderir
    yaz(k, "#kq-metin", "Taslak"); await gonder(k, "taslak");
    assert.deepEqual(k.govde.map((x) => x[0]), ["POST /publish/jobs"]);
    // düzenlemede Taslak yok: dinleyici kurulmaz
    const mq2 = { matches: true, addEventListener() { throw new Error("kurulmamalı"); } };
    const o = kur({ hash: "#duzenle=30", en, mq: mq2 }); await o.bekle();
    assert.equal(mq2.sorgu, undefined);
  }
  assert.match(KC, /@media \(width<360px\)\{\.kq-form>\.kq-dugmeler>\.btn-cizgi\{min-height:var\(--ck-h-lg\)\}\}/);
  assert.match(KC, /@media \(max-width:860px\) and \(forced-colors:active\)\{\.kq-dugmeler-ana\{border-top:1px solid CanvasText\}\}/, "fc'de üst ayıraç");
  assert.match(kes(K, "function taslakYerlestir("), /if \(!form\.isConnected\) \{ if \(darMq\.removeEventListener\) darMq\.removeEventListener\('change', taslakYerlestir\); return; \}/, "eski form dinleyiciyi bırakır");
});

/* ---------- 2 · toplu doğrulama (A-1.4) ---------- */
test("2a boş gönderim: bütün hatalı alanlar işaretli (LinkedIn, Instagram, TikTok, YouTube); odak ilk hatalı alanda; istek yok", async () => {
  const bek = {
    linkedin: [["kq-metin", "kq-form-gun", "kq-form-saat"], ["Gönderi metnini yaz.", "Gün ve saat seç."]],
    instagram: [["kq-metin", "kq-gorsel", "kq-form-gun", "kq-form-saat"], ["Gönderi metnini yaz.", "Instagram için görsel ya da video bağlantısı gerekli.", "Gün ve saat seç."]],
    tiktok: [["kq-metin", "kq-gorsel", "kq-tt-gizlilik", "kq-form-gun", "kq-form-saat"], ["Gönderi metnini yaz.", "TikTok için video bağlantısı gerekli.", "Bu videoyu kimlerin görebileceğini seç.", "Gün ve saat seç."]],
    youtube: [["kq-metin", "kq-gorsel", "kq-yt-baslik", "kq-yt-cocuk-evet", "kq-form-gun", "kq-form-saat"], ["Gönderi metnini yaz.", "YouTube için video bağlantısı gerekli.", "Video başlığını yaz.", "Gün ve saat seç."]],
  };
  for (const [p, [inv, met]] of Object.entries(bek)) {
    const k = kur(); await k.bekle();
    if (p !== "linkedin") await kanal(k, p);
    if (p === "linkedin") { const r = k.kok.querySelector("#kq-li-yok"); assert.equal(r.checked, true, "LinkedIn varsayılanı Yok"); }
    const once = k.istek.length;
    await gonder(k);
    // ykux13 inceleme: ayar grubundaki bütün hatalı alanlar işaretli (YouTube başlık + çocuk beyanı); ortak satırda ilk mesaj
    assert.deepEqual(gecersiz(k), inv, p);
    assert.deepEqual(hatalar(k), met, p);
    assert.equal(BELGE.aktif, k.kok.querySelector("#kq-metin"), p + ": odak ilk hatalı alanda");
    assert.deepEqual(k.istek.slice(once).filter((x) => !x.startsWith("GET")), [], p + ": istek yok");
  }
});

test("2b 2+ hatada formun başında bağlantılı özet (kit ck-uyari--hata, role=alert); bağlantı alana odak verir, adres değişmez; tek hatada özet yok (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ en }); await k.bekle();
    await kanal(k, "instagram");
    await gonder(k);
    const kap = form(k).children[0];
    assert.equal(kap.className, "kq-hata-ozet-kap", "formun ilk öğesi");
    const oz = kap.querySelector(".kq-hata-ozet");
    assert.ok(oz.classList.contains("ck-uyari") && oz.classList.contains("ck-uyari--hata"));
    assert.equal(oz.getAttribute("role"), "alert");
    assert.equal(oz.querySelector(".ck-uyari__baslik").textContent, en ? "Fix 3 fields" : "Düzeltmen gereken 3 alan var");
    const a = oz.querySelectorAll("ul.kq-hata-ozet-liste > li > a");
    assert.deepEqual(a.map((x) => x.getAttribute("href") + " " + x.textContent), en ? ["#kq-metin Post text", "#kq-gorsel Image link", "#kq-form-gun Day and time"]
      : ["#kq-metin Gönderi metni", "#kq-gorsel Görsel bağlantısı", "#kq-form-gun Gün ve saat"]);
    let durdu = false; const hash = k.loc.hash;
    a[1].dispatchEvent({ type: "click", target: a[1], preventDefault() { durdu = true; } });
    assert.ok(durdu, "rota değişmez"); assert.equal(k.loc.hash, hash);
    assert.equal(BELGE.aktif, k.kok.querySelector("#kq-gorsel"));
    // alan düzeldikçe satırı kalkar; başlık sayıyı izler; hiç kalmayınca özet kalkar
    yaz(k, "#kq-metin", en ? "Winter campaign" : "Kış kampanyası");
    assert.deepEqual(oz.querySelectorAll("li").map((x) => x.textContent), en ? ["Image link", "Day and time"] : ["Görsel bağlantısı", "Gün ve saat"]);
    assert.equal(oz.querySelector(".ck-uyari__baslik").textContent, en ? "Fix 2 fields" : "Düzeltmen gereken 2 alan var");
    yaz(k, "#kq-gorsel", "https://x.test/b.jpg");
    assert.equal(oz.querySelector(".ck-uyari__baslik").textContent, en ? "Fix 1 field" : "Düzeltmen gereken 1 alan var");
    // gün ve saat tek satır: yalnız gün dolunca saat hâlâ hatalı, satır kalır (inceleme 4)
    yaz(k, "#kq-form-gun", "2026-12-26");
    assert.deepEqual(oz.querySelectorAll("li").map((x) => x.textContent), en ? ["Day and time"] : ["Gün ve saat"]);
    assert.equal(oz.querySelector("li").getAttribute("data-kq-alan"), "kq-form-gun kq-form-saat");
    yaz(k, "#kq-form-saat", "10:00");
    assert.equal(kap.children.length, 0, "özet kalktı");
    // tek hata: özet yok, odak alanda
    const t = kur({ en }); await t.bekle();
    yaz(t, "#kq-metin", "Metin"); await gonder(t);
    assert.deepEqual(gecersiz(t), ["kq-form-gun", "kq-form-saat"]);
    assert.equal(form(t).querySelector(".kq-hata-ozet"), null);
    assert.equal(BELGE.aktif, t.kok.querySelector("#kq-form-gun"));
    // taslakta gün/saat ve Instagram medyası gerekmez: hata yok, istek gider
    const d = kur({ en }); await d.bekle();
    await kanal(d, "instagram"); yaz(d, "#kq-metin", "Taslak"); await gonder(d, "taslak");
    assert.deepEqual(d.govde.map((x) => x[0]), ["POST /publish/jobs"], "taslak hatasız gider");
    assert.equal(d.loc.hash, "#is=99");
  }
});

test("2c geçerli Instagram gönderimi aynı gövdeyle gider (platform_opts yok, +03:00) ve onaya düşer; kaynakta ilk hatada dönen eski akış yok", async () => {
  const k = kur(); await k.bekle();
  await kanal(k, "instagram");
  yaz(k, "#kq-metin", "Kış kampanyası başladı."); yaz(k, "#kq-gorsel", "https://x.test/b.jpg"); yaz(k, "#kq-form-gun", "2026-12-26"); yaz(k, "#kq-form-saat", "10:00");
  await gonder(k);
  const [ilk, ikinci] = k.govde;
  assert.equal(ilk[0], "POST /publish/jobs");
  const g = { ...ilk[1] }; assert.match(g.rid, /^[\w-]+$/); delete g.rid;
  assert.deepEqual(g, { platform: "instagram", body: "Kış kampanyası başladı.", media_url: "https://x.test/b.jpg", media_type: "image", run_at: "2026-12-26T10:00:00+03:00" });
  assert.equal(ikinci[0], "POST /publish/jobs/99/submit");
  assert.equal(k.loc.hash, "#is=99");
  const f = kes(K, "function formGoster(");
  assert.doesNotMatch(f, /Doğrulama: ilk yanlış alan/);
  assert.match(f, /var ms = zamanDogrula\(z\.gun, z\.saat, z\.hata, eylem === 'onaya', true\);/);
  assert.match(kes(K, "function zamanDogrula("), /if \(!odaksiz\) el\.focus\(\);/, "onay bloğu (odaksiz yok) eski davranışta");
  assert.match(K, /var ms = zamanDogrula\(z\.gun, z\.saat, z\.hata, true\);/, "onay bloğu çağrısı aynen");
});

test("2d ayar gruplarında bütün hatalar: TikTok görünürlük + marka alt seçeneği, YouTube başlık + çocuk beyanı; düzelen alanın işareti kalkar, satır kalan hatayı söyler (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ en }); await k.bekle();
    await kanal(k, "tiktok");
    const sec = k.kok.querySelector("#kq-tt-gizlilik"), marka = k.kok.querySelector("#kq-tt-marka"), panel = sec.closest(".kq-tt-panel");
    marka.checked = true;
    await gonder(k);
    assert.deepEqual(gecersiz(k), ["kq-metin", "kq-gorsel", "kq-tt-gizlilik", "kq-tt-kendi", "kq-form-gun", "kq-form-saat"]);
    const ttH = k.kok.querySelector("#kq-tt-h");
    assert.equal(ttH.textContent, en ? "Choose who can view this video." : "Bu videoyu kimlerin görebileceğini seç.", "ortak satırda ilk mesaj");
    const li = () => form(k).querySelectorAll(".kq-hata-ozet li").map((x) => x.textContent);
    assert.deepEqual(li().slice(2, 4), en ? ["TikTok visibility", "Content disclosure"] : ["TikTok görünürlüğü", "İçerik açıklaması"]);
    sec.value = "PUBLIC_TO_EVERYONE";
    panel.dispatchEvent({ type: "change", target: sec }); form(k).dispatchEvent({ type: "change", target: sec });
    assert.equal(sec.getAttribute("aria-invalid"), null);
    assert.equal(k.kok.querySelector("#kq-tt-kendi").getAttribute("aria-invalid"), "true", "marka hâlâ eksik");
    assert.equal(ttH.textContent, en ? "Tick at least one disclosure option, or untick the box." : "Marka açıklaması için seçeneklerden en az birini işaretle ya da kutuyu kaldır.");
    assert.ok(li().includes(en ? "Content disclosure" : "İçerik açıklaması"));
    marka.checked = false;
    panel.dispatchEvent({ type: "change", target: marka });
    assert.equal(k.kok.querySelector("#kq-tt-kendi").getAttribute("aria-invalid"), null);
    assert.equal(ttH.textContent, "");

    const y = kur({ en }); await y.bekle();
    await kanal(y, "youtube");
    await gonder(y);
    const ytH = y.kok.querySelector("#kq-yt-h"), evet = y.kok.querySelector("#kq-yt-cocuk-evet");
    assert.equal(ytH.textContent, en ? "Enter the video title." : "Video başlığını yaz.");
    assert.ok(form(y).querySelectorAll(".kq-hata-ozet li").map((x) => x.textContent).includes(en ? "Made for kids?" : "Çocuklara özel mi?"));
    yaz(y, "#kq-yt-baslik", "Kış");
    assert.equal(y.kok.querySelector("#kq-yt-baslik").getAttribute("aria-invalid"), null);
    assert.equal(evet.getAttribute("aria-invalid"), "true");
    assert.equal(ytH.textContent, en ? "Choose whether the video is made for kids." : "Videonun çocuklara özel olup olmadığını seç.", "satır kalan hatayı söyler");
    evet.checked = true;
    evet.closest(".kq-yt-panel").dispatchEvent({ type: "change", target: evet });
    assert.equal(evet.getAttribute("aria-invalid"), null);
    assert.equal(ytH.textContent, "");
  }
});

test("2e toplu gönderimde alan altı hatalar sessiz (role=alert yalnız özette); metni boşalan alanın rolü döner; tek hatada alan duyurur", async () => {
  const k = kur(); await k.bekle();
  await kanal(k, "instagram");
  await gonder(k);
  const roller = () => ["#kq-metin-h", "#kq-gorsel-h", "#kq-form-zh"].map((s) => k.kok.querySelector(s).getAttribute("role"));
  assert.deepEqual(roller(), [null, null, null], "özet konuşur, alanlar sessiz");
  assert.equal(form(k).querySelectorAll('[role="alert"]').filter((x) => x.textContent).length, 1);
  assert.equal(form(k).querySelector(".kq-hata-ozet").getAttribute("role"), "alert");
  assert.ok(hatalar(k).length >= 3, "metinler yine görünür");
  yaz(k, "#kq-metin", "Kış kampanyası");
  assert.deepEqual(roller(), ["alert", null, null], "metni boşalan alanın rolü döner");
  // bir sonraki gönderimde hepsi geri gelir; tek hata kalırsa alan duyurur (özet yok)
  yaz(k, "#kq-gorsel", "https://x.test/b.jpg"); yaz(k, "#kq-form-gun", "2026-12-26");
  await gonder(k);
  assert.deepEqual(gecersiz(k), ["kq-form-saat"]);
  assert.equal(form(k).querySelector(".kq-hata-ozet"), null);
  assert.equal(k.kok.querySelector("#kq-form-zh").getAttribute("role"), "alert");
  assert.equal(form(k).querySelectorAll("[data-kq-sessiz]").length, 0);
});

/* ---------- 3 · düzen (A-1.5) ---------- */
test("3 düzen: kanal → metin → sağ sütun (Biçim, Medya türü, LinkedIn türü, Medya, bağlantı, liste, başlık, TikTok, YouTube, Zaman); CSS metin kutusu uzamaz", async () => {
  const k = kur(); await k.bekle();
  const ad = (x) => x.className.split(" ").find((c) => /^kq-/.test(c)) || (x.querySelector("#kq-gorsel") ? "gorsel" : x.className);
  assert.deepEqual(form(k).children.map(ad), ["kq-hata-ozet-kap", "secim-grup", "kq-metin-alan", "kq-form-sag", "kq-form-hata", "kq-dugmeler"]);
  assert.ok(form(k).children[1].querySelector('input[name="kanal"]'), "yeni gönderide kanal seçimi");
  const sag = form(k).querySelector(".kq-form-sag");
  assert.deepEqual(sag.children.map((x) => x.className.split(" ").filter((c) => /^kq-/.test(c))[0] || (x.querySelector("#kq-gorsel") ? "gorsel" : "?")),
    ["kq-bicim-grup", "kq-tur-grup", "kq-li-grup", "kq-medya-alan", "gorsel", "kq-ogeler-alan", "kq-li-baslik-alan", "kq-tt-panel", "kq-tt-panel", "kq-zaman-grup"]);
  assert.equal(sag.querySelector("#kq-gorsel").parentNode.querySelector(".kq-tur-grup"), null, "Medya türü bağlantı alanının içinde değil");
  const b = KC.slice(KC.indexOf("ykux13 (A-1.5)"), KC.indexOf("ykux13 (A-1.4)"));
  assert.match(b, /\.kq-form-sag\{display:grid;grid-template-columns:minmax\(0,1fr\);align-content:start;gap:var\(--s4\);min-width:0\}/);
  // tas2-kuyruk: ≥1024'te metin sahnede kâğıt (kalan yükseklik), ayarlar panelde; dar ekranda içerik kadar uzar
  assert.match(TK, /\.kq-form>\.kq-metin-alan\{grid-area:3 \/ 1 \/ span 3;/);
  assert.match(TK, /\.kq-form>\.kq-form-sag\{grid-area:1 \/ 2 \/ span 3;/);
  assert.match(TK, /\.kq-kok \.kq-metin-alan #kq-metin\{flex:1;min-height:8rem;max-height:none;field-sizing:fixed;resize:none\}/);
  assert.match(KC, /\.kq-metin-kutu\{min-height:11rem;[^}]*resize:vertical/, "dar ekran: taban yükseklik + elle büyütme");
  assert.doesNotMatch(KC, /alan-k:has\(#kq-metin\)|kq-metin[^{]*\{[^}]*align-self:stretch|grid-row:2 \/ span/, "eski uzayan metin kutusu kuralları kalktı");
});

/* ---------- 4 · TikTok / YouTube (A-1.6) ---------- */
test("4a TikTok ve YouTube'da Medya türü grubu yok, kural bağlantı ipucunda bir kez; Instagram Hikâye'de grup görünür; LinkedIn/Gönderi'de yok (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ en }); await k.bekle();
    const tur = () => form(k).querySelector(".kq-tur-grup");
    assert.equal(gorunur(tur()), false, "LinkedIn");
    for (const p of ["tiktok", "youtube"]) {
      await kanal(k, p);
      assert.equal(gorunur(tur()), false, p);
      const tx = form(k).querySelectorAll(".ipucu").filter(gorunur).map((x) => x.textContent).join(" | ");
      assert.equal((tx.match(p === "tiktok" ? /yalnız video|Only video|videoyla yayınlanır|goes out with a video/g : /Shorts videosu olarak|uploaded as a Shorts video/g) || []).length, 1, p + ": tek ipucu");
    }
    await kanal(k, "instagram");
    assert.equal(gorunur(tur()), false, "Instagram Gönderi");
    const st = form(k).querySelector("#kq-bicim-story"); st.checked = true; st.name = "ig_bicim"; st.value = "story"; st.parentNode.parentNode.dispatchEvent({ type: "change", target: st });
    assert.equal(gorunur(tur()), true, "Hikâye");
    assert.deepEqual(tur().querySelectorAll("label").map((x) => x.textContent), en ? ["Image", "Video"] : ["Görsel", "Video"]);
    assert.equal(tur().querySelector("#kq-tur-image").disabled, false);
  }
  for (const d of ["kq-tur-not", "TikTok\\'ta yalnız video yayınlanır.", "YouTube\\'da yalnız video (Shorts) yayınlanır.", "turRadyo.image.disabled"]) assert.ok(!K.includes(d), d);
  assert.doesNotMatch(KC, /\.kq-tur-grup \.secim input:disabled|line-through/, "üstü çizili Görsel kuralı kalktı");
});

test("4b TikTok rıza, izin ve hesap öğeleri aynen: rıza cümlesi (markalı içerikte genişler), izin etiketleri, onay bekleniyor kutusu (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ en }); await k.bekle();
    await kanal(k, "tiktok");
    const p = form(k).querySelector(".kq-tt-panel");
    assert.equal(p.querySelector(".kq-tt-riza").textContent, en ? "By approving the post, you agree to TikTok's Music Usage Confirmation." : "Gönderiyi onaylayarak TikTok'un Müzik Kullanım Onayı koşullarını kabul edersin.");
    assert.deepEqual(p.querySelectorAll("label.ck-onay .kq-cumle").map((x) => x.textContent), en
      ? ["Allow comments", "Allow Duet", "Allow Stitch", "This video promotes a brand, product or service", "Your brand: the video is labeled \"Promotional content\"", "Branded content: the video is labeled \"Paid partnership\"", "Made with AI (TikTok adds an \"AI-generated\" label)"]
      : ["Yorumlara izin ver", "Duet'e izin ver", "Stitch'e izin ver", "Bu video bir markayı, ürünü ya da hizmeti tanıtıyor", "Kendi markam: video \"Tanıtım içeriği\" etiketiyle yayınlanır", "Markalı içerik: video \"Ücretli ortaklık\" etiketiyle yayınlanır", "Yapay zekâyla üretildi (TikTok \"Yapay zekâ ile üretildi\" etiketi ekler)"]);
    assert.match(p.querySelector(".kq-tt-hesap").textContent, /Deniz/);
    const m = p.querySelector("#kq-tt-marka"), u = p.querySelector("#kq-tt-ucretli");
    m.checked = true; u.checked = true; p.dispatchEvent({ type: "change", target: u });
    assert.equal(p.querySelector(".kq-tt-riza").textContent, en ? "By approving the post, you agree to TikTok's Branded Content Policy and Music Usage Confirmation." : "Gönderiyi onaylayarak TikTok'un Markalı İçerik Politikası ve Müzik Kullanım Onayı koşullarını kabul edersin.");
  }
  for (const c of ["'Gönderiyi onaylayarak TikTok\\'un ', bc, bc ? ' ve ' : null, muzik, ' koşullarını kabul edersin.'", "['By approving the post, you agree to TikTok\\'s ', bc, bc ? ' and ' : null, muzik, '.']",
    "'Onaylayarak TikTok\\'un ', bc, bc ? ' ve ' : null, muzik, ' koşullarını kabul edersin.'", "'Bu videonun TikTok hesabında' + hs + ' ' + zm + ' paylaşılmasını onaylıyorum.'",
    "TikTok onayı bekleniyor: şimdilik yalnız \"Sadece ben\" paylaşılabilir; TikTok hesabı gizli olmalı."]) assert.ok(K.includes(c), c);
});

/* ---------- 5 · düzenlemede kanal (A-3.1) ---------- */
test("5 düzenlemede kanal salt okunur dt/dd (ikon + ad) ve tek satır ipucu; kanal radyosu yok; yeni gönderide seçim grubu aynen (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ hash: "#duzenle=30", en }); await k.bekle();
    const s = form(k).querySelector(".kq-kanal-salt");
    assert.equal(form(k).children[1], s);
    const dl = s.querySelector("dl.dokum");
    assert.equal(dl.querySelector("dt").textContent, en ? "Channel" : "Kanal");
    const dd = dl.querySelector("dd");
    assert.equal(dd.textContent, "Instagram");
    assert.equal(dd.querySelector("svg").getAttribute("aria-hidden"), "true");
    assert.equal(s.querySelector("p.ipucu").textContent, en ? "The channel cannot change later; add a new post for another channel." : "Kanal sonradan değişmez; başka kanal için yeni gönderi ekle.");
    assert.equal(form(k).querySelectorAll('input[name="kanal"]').length, 0);
    assert.equal(form(k).querySelectorAll("fieldset legend").filter((x) => x.textContent === (en ? "Channel" : "Kanal")).length, 0);
  }
  assert.match(KC, /\.kq-kanal-salt \.dokum\{padding:0;border-top:0\}/);
});

/* ---------- 6 · saat (A-9.2) ---------- */
test("6a saat etiketi 'Saat' + 'İstanbul saati (GMT+3)' ipucu (bir kez); grup ipucunda İstanbul yok; onay bloğunda da aynı alanlar (TR + EN)", async () => {
  for (const en of [false, true]) {
    const k = kur({ en }); await k.bekle();
    const f = form(k);
    assert.equal(f.querySelector('label[for="kq-form-saat"]').textContent, en ? "Time" : "Saat");
    const si = f.querySelector("#kq-form-si");
    assert.equal(si.textContent, en ? "Istanbul time (GMT+3)" : "İstanbul saati (GMT+3)");
    assert.deepEqual(f.querySelector("#kq-form-saat").getAttribute("aria-describedby").split(" "), ["kq-form-si", "kq-form-zh", "kq-form-cs"]);
    assert.deepEqual(f.querySelector("#kq-form-gun").getAttribute("aria-describedby").split(" "), ["kq-form-zh", "kq-form-cs"]);
    assert.equal(f.querySelector(".kq-zaman-grup .ipucu").textContent, en ? "A day and time are needed to send for approval; a draft can leave them empty." : "Onaya göndermek için gün ve saat gerekli; taslakta boş kalabilir.");
    assert.equal((f.textContent.match(/İstanbul|Istanbul/g) || []).length, 1, "İstanbul bir kez");
    assert.equal(f.querySelector(".kq-zaman-cihaz").hidden, true, "cihaz İstanbul: satır yok");
    yaz(k, "#kq-form-gun", "2026-12-26"); yaz(k, "#kq-form-saat", "10:00");
    assert.equal(f.querySelector(".kq-zaman-cihaz").hidden, true);
    const o = kur({ hash: "#is=30", en }); await o.bekle();
    assert.equal(o.kok.querySelector('.kq-onay label[for$="-saat"]').textContent, en ? "Time" : "Saat");
  }
  for (const d of ["Saat (İstanbul)", "Time (Istanbul)", "İstanbul saati. Onaya göndermek", "Istanbul time. A day and time"]) assert.ok(!K.includes(d), d);
});

test("6b cihaz İstanbul değilse gün ve saat seçilince canlı 'Senin saatinle …' (ykux9 cihazSaati, ikinci kaynak yok); alan boşalınca gizlenir (TR + EN)", async () => {
  const sh = { bolge: "Asia/Shanghai", ofset: 480 };
  for (const en of [false, true]) {
    const k = kur({ en, cihaz: sh }); await k.bekle();
    const c = form(k).querySelector(".kq-zaman-cihaz");
    assert.equal(c.hidden, true, "seçim yokken satır yok");
    yaz(k, "#kq-form-gun", "2026-12-26");
    assert.equal(c.hidden, true, "yalnız gün: satır yok");
    yaz(k, "#kq-form-saat", "10:00");
    assert.equal(c.hidden, false);
    assert.equal(c.textContent, en ? "Your time: Saturday 26 December, 15:00." : "Senin saatinle 26 Aralık Cumartesi, 15:00.");
    assert.equal(c.getAttribute("role"), null, "her değişimde duyurulmaz; alanların açıklamasında");
    yaz(k, "#kq-form-saat", "21:30");
    assert.equal(c.textContent, en ? "Your time: Sunday 27 December, 02:30." : "Senin saatinle 27 Aralık Pazar, 02:30.");
    yaz(k, "#kq-form-saat", "");
    assert.equal(c.hidden, true);
  }
  // düzenlemede kayıtlı zaman ilk açılışta da yazılır
  const d = kur({ hash: "#duzenle=30", cihaz: sh }); await d.bekle();
  assert.equal(form(d).querySelector(".kq-zaman-cihaz").hidden, false);
  assert.match(kes(K, "function zamanAlanlari("), /cihazSaati\(an\)/);
  assert.doesNotMatch(kes(K, "function zamanAlanlari("), /Intl|getTimezoneOffset|toLocale/);
});

/* ---------- 7 · TikTok ≥ 44 px ---------- */
test("7 TikTok: izin satırları kaba işaretçide her genişlikte ≥ 44 px (≤768 kuralı aynen); rıza bağlantısının hedefi --hedef, satır akışı korunur", () => {
  assert.match(KC, /@media \(pointer:coarse\)\{\.kq-tt-panel \.ck-onay\.kq-onay-sira\{min-height:var\(--dokunma\)\}\}/);
  assert.match(KC, /@media \(max-width:768px\)\{[\s\S]*?\.kq-onay-sira\{min-height:var\(--dokunma\);padding:var\(--s3\) 0\}/, "dar ekran kuralı aynen");
  assert.match(KC, /\.kq-tt-riza a\{display:inline-block;padding-block:max\(0px,calc\(0px - var\(--hedef-pay,0px\)\)\);margin-block:min\(0px,var\(--hedef-pay,0px\)\);color:var\(--ink\);font-weight:var\(--w-600\);text-decoration:underline;text-underline-offset:2px\}/);
});

/* ---------- 8 · kaynak ---------- */
test("8 kaynak: satır içi stil / HTML dizesi yok; Viral, kilitliMi, plan metni ve önizleme bayrakları dokunulmadı; ?v (TR + EN)", () => {
  for (const f of ["function formGoster(", "function zamanAlanlari(", "function zamanDogrula("]) assert.doesNotMatch(kes(K, f), /innerHTML|insertAdjacentHTML|\.style\.|style:/, f);
  assert.doesNotMatch(K, /kilitliMi|Viral/);
  assert.ok(K.includes("plan_required: L('Planın Pro olmadığı için onay düştü ve gönderi yayınlanmadı; otomatik paylaşım Pro planda.'"), "plan metni aynen");
  assert.doesNotMatch(K, /IG_ONIZLEME|TT_ONIZLEME|YT_ONIZLEME|PUBLISH_/, "platform bayrakları istemcide yok");
  for (const [d, h] of Object.entries(SAYFA)) {
    assert.equal(h.split('/assets/studyo-kuyruk.js?v=f55"').length - 1, 1, d);
    assert.equal(h.split('/assets/studyo-kuyruk.css?v=f46"').length - 1, 1, d);
    assert.doesNotMatch(h, /studyo-kuyruk\.js\?v=f46"|studyo-kuyruk\.css\?v=f43"/, d);
    assert.equal(h.split('/assets/studyo-kuyruk-ornek.js?v=f7"').length - 1, 1, d + " örnek dosyası değişmedi");
    assert.equal(h.split('/assets/studyo-medya-sec.js?v=m5"').length - 1, 1, d + " medya seçici (ykux15 m5)");
  }
});
