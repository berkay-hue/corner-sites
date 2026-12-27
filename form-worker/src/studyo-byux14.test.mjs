// node --test src/studyo-byux14.test.mjs — 27.12 Blog yazısı byux14 (byux YOL §1 koşullu byux14, Berkay B1 onayı 27.12): meta açıklama Geçmiş'te sunucuda.
// a) worker (generate.js): oturumlu /gen/blog satırının meta JSON'una desc (modelin meta açıklaması; draftDesc: ≤160 kod noktası, C0/C1 kontrol,
//    satır/paragraf ayırıcı ve yön biçimlendirme karakterleri boşluk, tek satır). Öteki alanlar, gövde, yanıt, LinkedIn/IG/video satırları aynen; boş desc yazılmaz.
//    Göç yok (JSON sütunu). İstek CPU'su: draftDesc en kötü girdide mikro saniyeler (10 ms CPU sınırı).
// b) studyo-blog.js (vm + byux7 sahte DOM): cfg.taslakCevir Geçmiş satırını taslağa çevirir; meta = meta.desc (dize ya da nesne meta), yoksa ''.
//    Geçmiş'ten / bekleyen yoklamasından açılan yazıda ölçer, önizleme, kâğıt özeti, alan ve köprü desc'i taşır; byux7 düzenlemesi (medya blog.meta,
//    boş bırakılmış dahil) her zaman önceliklidir ve "Önerilen açıklamaya dön" desc'e döndürür. desc'siz eski satırda byux1 nötr ölçeri kalır.
//    İnceleme 1: istemci meta'yı sunucunun draftDesc'iyle aynı sınıfla süzer (metaSuz/metaSade); yön/görünmez karakterli düzenlenmemiş taslak "düzenleme" sayılmaz.
// c) kabuk taslakAc cfg.taslakCevir'i kullanır (kabuk değişmedi); ?v studyo-blog.js f27 (TR + EN; inceleme sonrası son artış), eski f26 ve öncesi hiçbir HTML'de yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { createHash } from "node:crypto";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});

const { generate, draftDesc } = await import("./generate.js");
const { ANGLES, SYSTEM_BLOG, SYSTEM_VIDEO } = await import("./gen-prompt.js");

const SITE = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, SITE), "utf8");
const B = oku("assets/studyo-blog.js"), K = oku("assets/studyo-kabuk.js");
const SCHEMA = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");

/* ---------- a) worker ---------- */
function d1(db) {
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })), success: true }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes) } }; },
  });
  const batch = async list => {
    db.exec("BEGIN");
    try {
      const out = list.map(s => ({ results: db.prepare(s.sql).all(...s.args).map(r => ({ ...r })), success: true, meta: {} }));
      db.exec("COMMIT");
      return out;
    } catch (e) { db.exec("ROLLBACK"); throw e; }
  };
  return { prepare: sql => stmt(sql), batch };
}

const APP = "https://app.socialmediacorner.co";
const ANON = "11111111-2222-4333-8444-555555555555";
const IP = "203.0.113.7";
const TOKEN = "A".repeat(42) + "b";
const hash = (t) => createHash("sha256").update(t).digest("hex");
let ridN = 0;
const rid = () => `00000000-0000-4000-8000-${String(++ridN).padStart(12, "0")}`;
const llmBody = (drafts) => ({ id: "msg_x", model: "claude-sonnet-5-5", stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({ drafts }) }], usage: { input_tokens: 100, output_tokens: 200 } });
let blogMeta = "Açıklama";
function fakeFetch() {
  return async (url, init) => {
    if (url.startsWith("https://challenges.cloudflare.com/")) return Response.json({ success: true });
    if (url === "https://api.anthropic.com/v1/messages") {
      const body = JSON.parse(init.body);
      const drafts = body.system.startsWith(SYSTEM_BLOG) ? [{ angle: "blog", title: "Başlık", meta: blogMeta, text: "## Bölüm\n\nParagraf." }]
        : body.system.startsWith(SYSTEM_VIDEO) ? [{ angle: "video", title: "Başlık", scenes: Array.from({ length: 6 }, (_, i) => ({ text: `Sahne ${i}`, sub: "", secs: 5 })), caption: "Açıklama" }]
        : ANGLES.map((a) => ({ angle: a, text: `Taslak ${a}` }));
      return new Response(JSON.stringify(llmBody(drafts)), { status: 200 });
    }
    throw new Error("beklenmeyen fetch " + url);
  };
}
function setup() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  const uid = Number(db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES ('app.socialmediacorner.co', 'marka@ornek.test', 'Ad', 'brand', 'x')").run().lastInsertRowid);
  db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(TOKEN), uid);
  const env = { DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "test-key", GEN_SALT: "test-salt", TURNSTILE_SECRET: "test-secret", GEN_MODEL: "claude-sonnet-5-5", GEN_PER_DAY: "9", GEN_IP_PER_DAY: "20", GEN_DAILY_CAP: "300" };
  const pending = [], ctx = { waitUntil: (p) => pending.push(p) }, f = fakeFetch();
  const call = async (path, body, auth = `Bearer ${TOKEN}`) => {
    const s = JSON.stringify(body);
    const headers = { "content-type": "application/json", "cf-connecting-ip": IP, "content-length": String(Buffer.byteLength(s)) };
    if (auth) headers.authorization = auth;
    const req = new Request(`https://forms.test${path}`, { method: "POST", headers, body: s });
    const res = await generate(req, new URL(req.url), env, APP, ctx, { fetch: f });
    await Promise.all(pending.splice(0));
    return { status: res.status, body: await res.text() };
  };
  const rows = () => db.prepare("SELECT * FROM drafts ORDER BY id").all().map((r) => ({ ...r }));
  return { call, rows };
}
const ortak = () => ({ anon: ANON, topic: "Yeni ürün", sector: "Yazılım", tone: "samimi", lang: "tr", t: 4000, ts: "tok", hp: "", rid: rid() });

test("a1) oturumlu /gen/blog: meta JSON'una desc = modelin meta açıklaması; öteki alanlar, gövde ve yanıt aynen; anonim akışta satır yok", async () => {
  blogMeta = "B2B ekipleri için müşteri kaybını azaltmanın yolları; ilk 30 gün, kullanım verisi ve erken temas.";
  const s = setup();
  const r = await s.call("/gen/blog", { ...ortak(), length: "short" });
  assert.equal(r.status, 200);
  const b = JSON.parse(r.body), [x] = s.rows();
  assert.deepEqual(b.draft_ids, [x.id]);
  assert.equal(b.drafts[0].meta, blogMeta, "yanıt değişmez");
  assert.equal(x.body, "Başlık\n\n## Bölüm\n\nParagraf.", "gövde değişmez");
  assert.deepEqual(JSON.parse(x.meta), { kind: "blog", tone: "samimi", sector: "Yazılım", lang: "tr", length: "short", angle: "blog", desc: blogMeta });
  assert.ok(!x.meta.includes("Yeni ürün"), "konu meta'ya girmez");
  const a = setup();
  const ra = await a.call("/gen/blog", { ...ortak(), length: "short" }, null);
  assert.equal(ra.status, 200); assert.equal(JSON.parse(ra.body).draft_ids, undefined); assert.equal(a.rows().length, 0);
  blogMeta = "Açıklama";
});

test("a2) uçtan uca temizlik: modelin meta'sındaki kontrol / yön karakterleri desc'te boşluk; tümü temizlenip boş kalırsa desc yazılmaz", async () => {
  const s = setup();
  blogMeta = "Kısa\u0007 açıklama\u202e ve\u2028 \u200fdevamı\u0085.";
  await s.call("/gen/blog", { ...ortak(), length: "short" });
  blogMeta = "\u0000\u200e \u2066\u2069";
  await s.call("/gen/blog", { ...ortak(), length: "short" });
  const [x, y] = s.rows();
  assert.equal(JSON.parse(x.meta).desc, "Kısa açıklama ve devamı .");
  assert.ok(!("desc" in JSON.parse(y.meta)), y.meta);
  blogMeta = "Açıklama";
});

test("a3) desc yalnız blog satırında: LinkedIn, Instagram ve video satırlarının meta'sı eskisi gibi", async () => {
  const s = setup();
  for (const [p, o] of [["/gen/linkedin", {}], ["/gen/instagram", { kind: "caption", format: "post", sector: "E-ticaret" }], ["/gen/video", { kind: "video", length: "30" }]]) {
    const r = await s.call(p, { ...ortak(), ...o }); assert.equal(r.status, 200, p + " " + r.body);
  }
  const rows = s.rows();
  assert.ok(rows.length >= 7);
  for (const x of rows) assert.ok(!("desc" in JSON.parse(x.meta)), x.platform + " " + x.meta);
});

test("a4) draftDesc: ≤160 kod noktası (emoji bölünmez), tek satır, kontrol/ayırıcı/yön karakterleri boşluk; dize değilse boş", () => {
  assert.equal(draftDesc("  Bir\n\niki\tüç  "), "Bir iki üç");
  assert.equal(draftDesc("a\u0000b\u001fc\u007fd\u009fe\u2028f\u2029g"), "a b c d e f g");
  assert.equal(draftDesc("x\u200ey\u200fz\u202aq\u202ew\u2066v\u2069"), "x y z q w v");
  assert.equal(draftDesc("Emoji 👍🏽 ve birleşik 👩‍💻 kalır"), "Emoji 👍🏽 ve birleşik 👩‍💻 kalır", "ZWJ (U+200D) yön karakteri değil, kalır");
  /* inceleme 3: görünmez biçim karakterleri (ZWSP, ALM, U+2060–2064) de boşluk; ZWNJ (Farsça yazım) ve BOM (\s) */
  assert.equal(draftDesc("g\u200bh\u061ci\u2060j\u2061k\u2064l"), "g h i j k l");
  assert.equal(draftDesc("می\u200cخواهم"), "می\u200cخواهم", "ZWNJ kalır");
  assert.equal(draftDesc("\ufeffa"), "a");
  const uzun = "😀".repeat(200);
  assert.equal(draftDesc(uzun), "😀".repeat(160), "160 kod noktası, son emoji bütün");
  assert.equal(draftDesc("a".repeat(159) + " b"), "a".repeat(159), "kesimden sonra sondaki boşluk atılır");
  for (const v of [undefined, null, 5, {}, ["a"]]) assert.equal(draftDesc(v), "");
});

test("a5) CPU: en kötü girdide (160+ karakter, her biri temizlenecek) draftDesc ortalaması 0,5 ms altında (istek sınırı 10 ms)", () => {
  const kotu = "\u202e\u0007ş".repeat(400);
  for (let i = 0; i < 200; i++) draftDesc(kotu);
  const n = 2000, t = process.hrtime.bigint();
  for (let i = 0; i < n; i++) draftDesc(kotu);
  const ms = Number(process.hrtime.bigint() - t) / 1e6 / n;
  assert.ok(ms < 0.5, "ortalama " + ms.toFixed(4) + " ms");
});

/* ---------- b) studyo-blog.js ---------- */
/* ---------- küçük sahte DOM (byux1/byux4 ile aynı; olay nesnesi özellikleri taşır, preventDefault işaretlenir) ---------- */
function bilesik(s) {
  const m = { etiket: null, id: null, sinif: [], oz: [] };
  const re = /([a-zA-Z][\w-]*)|#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/g;
  let x; while ((x = re.exec(s))) { if (x[1]) m.etiket = x[1].toUpperCase(); else if (x[2]) m.id = x[2]; else if (x[3]) m.sinif.push(x[3]); else m.oz.push([x[4], x[5]]); }
  return m;
}
function uyar(e, m) {
  if (e.tagName === "#TEXT") return false;
  if (m.etiket && e.tagName !== m.etiket) return false;
  if (m.id && e.id !== m.id) return false;
  for (const c of m.sinif) if (!e.sinifVar(c)) return false;
  for (const [k, v] of m.oz) { const a = e.getAttribute(k); if (a == null || (v != null && a !== v)) return false; }
  return true;
}
class E {
  constructor(tag, doc) { this.tagName = String(tag).toUpperCase(); this.doc = doc; this.className = ""; this.cocuk = []; this.attrs = {}; this.hidden = false; this.parentNode = null; this.dinle = {}; this._t = ""; this.id = ""; this.value = ""; this.checked = false; this.style = { setProperty() {} }; }
  get textContent() { return this._t + this.cocuk.map((c) => c.textContent).join(""); }
  set textContent(v) { this._t = String(v == null ? "" : v); this.cocuk.forEach((c) => { c.parentNode = null; }); this.cocuk = []; }
  get firstChild() { return this.cocuk[0] || null; }
  get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return x === this.doc.body; }
  get classList() { const e = this; return { add: (k) => { if (!e.sinifVar(k)) e.className = (e.className + " " + k).trim(); }, remove: (k) => { e.className = e.className.split(/\s+/).filter((x) => x !== k).join(" "); }, toggle: (k, v) => { (v ?? !e.sinifVar(k)) ? e.classList.add(k) : e.classList.remove(k); }, contains: (k) => e.sinifVar(k) }; }
  sinifVar(k) { return String(this.className).split(/\s+/).includes(k); }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.cocuk.push(c); return c; }
  insertBefore(c, ref) { if (!ref) return this.appendChild(c); if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.cocuk.splice(this.cocuk.indexOf(ref), 0, c); return c; }
  removeChild(c) { this.cocuk = this.cocuk.filter((x) => x !== c); c.parentNode = null; return c; }
  get nextSibling() { const p = this.parentNode; if (!p) return null; return p.cocuk[p.cocuk.indexOf(this) + 1] || null; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "id") this.id = String(v); }
  getAttribute(k) { if (k === "id") return this.id || null; if (k === "class") return this.className; return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return this.getAttribute(k) != null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  dispatchEvent(ev) { const o = { ...ev, target: this, defaultPrevented: false, preventDefault() { o.defaultPrevented = true; } }; (this.dinle[ev.type] || []).forEach((f) => f(o)); return o; }
  click() { this.dispatchEvent({ type: "click" }); }
  focus() { this.doc.activeElement = this; }
  contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; }
  closest(sel) { const m = bilesik(sel); for (let x = this; x && x.tagName; x = x.parentNode) if (uyar(x, m)) return x; return null; }
  hepsi() { return this.cocuk.flatMap((c) => [c, ...c.hepsi()]); }
  querySelectorAll(sel) {
    const parca = sel.trim().split(/\s+/).map(bilesik);
    return this.hepsi().filter((e) => {
      if (!uyar(e, parca[parca.length - 1])) return false;
      let i = parca.length - 2;
      for (let x = e.parentNode; x && i >= 0 && x !== this.parentNode; x = x.parentNode) if (x.tagName && uyar(x, parca[i])) i--;
      return i < 0;
    });
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}
function belge(en) {
  const doc = { activeElement: null };
  doc.body = new E("body", doc);
  doc.documentElement = new E("html", doc); doc.documentElement.setAttribute("lang", en ? "en" : "tr");
  doc.createElement = (t) => new E(t, doc);
  doc.createElementNS = (_ns, t) => new E(t, doc);
  doc.createTextNode = (t) => { const x = new E("#text", doc); x._t = String(t); return x; };
  doc.getElementById = (id) => doc.body.querySelector("#" + id);
  doc.querySelector = (s) => doc.body.querySelector(s);
  doc.querySelectorAll = (s) => doc.body.querySelectorAll(s);
  doc.addEventListener = () => {}; doc.removeEventListener = () => {};
  return doc;
}
const yap = (doc) => (tag, cls, metin) => { const e = new E(tag, doc); if (cls) e.className = cls; if (metin != null) e.textContent = metin; return e; };
function ekle(doc, ana, tanim, cocuklar = []) {
  const m = /^(\w+)(?:#([\w-]+))?((?:\.[\w-]+)*)$/.exec(tanim);
  const e = new E(m[1], doc); if (m[2]) e.id = m[2]; if (m[3]) e.className = m[3].slice(1).replace(/\./g, " ");
  ana.appendChild(e); cocuklar.forEach((c) => (typeof c === "string" ? ekle(doc, e, c) : ekle(doc, e, c[0], c[1]))); return e;
}

function kurB({ en = false, ck = true } = {}) {
  const doc = belge(en), el = yap(doc), b = doc.body;
  ekle(doc, b, "button#uret", ["span"]); ekle(doc, b, "textarea#konu"); ekle(doc, b, "p#aktarim-not.not").hidden = true;
  const olc = (ad, alan) => [`div#bl-olc-${ad}.bl-olc`, [["div.bl-olc-ust", ["label", `span#bl-${ad}-sayi.bl-olc-sayi`]], `${alan}#bl-${ad}-girdi.st-girdi.bl-alan`, ["div.bl-cubuk", ["span"]], `p#bl-${ad}-durum.bl-olc-durum`, [`button#bl-${ad}-oneri.btn.btn-metin.bl-oneri`, ["span"]]]];
  ekle(doc, b, "div.st-sonuc", [["p#bl-bilgi.bl-bilgi"], ["div.bl-ana", [["article.bl-okur", ["div#bl-makale.bl-makale"]], ["div.bl-dok", [
    "p#cubuk-not.st-cubuk-not.not", ["div.st-arac", [["button#bl-kopya-md", ["span"]], ["button#bl-kopya-html", ["span"]], ["button#bl-indir", ["span"]], ["button#bl-video", ["span"]]]]]]]],
  ["aside.bl-yan", [["section.bl-snip", ["p#bl-snip-baslik", "p#bl-snip-meta", "span#bl-snip-url", "i#bl-snip-harf", ["div.bl-olcer", [olc("baslik", "textarea"), olc("meta", "textarea")]]]]]]]);
  for (const id of ["#bl-baslik-oneri", "#bl-meta-oneri"]) b.querySelector(id).hidden = true;
  const k = { toast: [], ckToast: [], durum: [], pano: [], son: 0, medya: [] }; let cfg = null;
  const S = {
    T: (tr, e) => (en ? e : tr), $: (s, r) => (r || b).querySelector(s), el, dil: () => (en ? "en" : "tr"), kaydet(c) { cfg = c; },
    cp: (s) => Array.from(String(s || "")).length, mesgulAyar() {}, sonGuncelle() { k.son++; }, medyaKaydet(id, m) { k.medya.push([id, JSON.parse(JSON.stringify(m))]); }, olay() {},
    depo: () => null, toast(m) { k.toast.push(m); }, durum(m) { k.durum.push(m); }, kopyala(t, ok) { k.pano.push(t); ok(); },
    oturumJeton: () => null, al() { return new Promise(() => {}); }, taslakAc() {}, stokSrc: (f) => (f && f.src && f.src.medium) || "", stokDurum: () => "kapali", stokKunye: () => el("span", null, "Pexels"), stokKunyeHtml: () => "Pexels", stokKunyeMd: () => "Pexels",
  };
  const ctx = { Studyo: S, document: doc, Event: class { constructor(t) { this.type = t; } }, Blob, URL: { createObjectURL: () => "blob:x", revokeObjectURL() {} }, TextEncoder,
    setTimeout, clearTimeout, Promise, Array, Math, String, Number, JSON, Date, Object, RegExp, Error };
  ctx.window = ctx;
  if (ck) ctx.ck = { toast(o) { const t = { o, kapali: false, el: { isConnected: true }, kapat() { t.kapali = true; t.el.isConnected = false; } }; k.ckToast.push(t); return t; } };
  vm.createContext(ctx); vm.runInContext(B, ctx);
  const $ = (s) => b.querySelector(s);
  const yaz = (sec, v) => { const g = $(sec); g.value = v; g.dispatchEvent({ type: "input" }); };
  return { doc, S, k, cfg: () => cfg, $, yaz, basla() { cfg.basla(); } };
}
const TASLAK = (o = {}) => ({ drafts: [{ angle: "blog", title: "Müşteri kaybını azaltmanın yolları", meta: "B2B ekipleri için kısa, uygulanabilir bir müşteri kaybı rehberi; ilk 30 gün, kullanım verisi ve erken temas.", text: "## Giriş\n\nİlk paragraf.\n\n## Sonuç\n\nSon.", ...o }], draft_ids: [9] });
const md1 = (b) => { b.$("#bl-kopya-md").click(); return b.k.pano.pop().split("\n")[0]; };
const html1 = (b) => { b.$("#bl-kopya-html").click(); return b.k.pano.pop().split("\n")[0]; };

const DESC = "B2B SaaS ekipleri için müşteri kaybının nedenleri, ölçümü ve ilk 30 günden erken temasa uzanan yedi uygulanabilir adım.";
const SATIR = (meta, o = {}) => ({ id: 555, platform: "blog", topic: "x", body: "Müşteri kaybını azaltmanın yolları\n\n## Giriş\n\nİlk paragraf.\n\n## Sonuç\n\nSon.", created_at: "2026-12-27 08:00:00", meta, ...o });
const META = (ek = {}) => ({ kind: "blog", tone: "profesyonel", sector: "Yazılım", lang: "tr", length: "medium", angle: "blog", ...ek });
/* kabuk taslakAc'ın yaptığı: dr = cfg.taslakCevir(x) → r.drafts[0], goster(r, q, {geri:true}), sonra sonVer(media) */
const ac = (b, x, media) => { const dr = b.cfg().taslakCevir(x); b.cfg().goster({ drafts: [dr], draft_ids: [Number(x.id)] }, { topic: x.topic }, { geri: true }); if (media !== undefined) b.cfg().sonVer(media); return dr; };
const MED = (blog) => ({ photos: [], blog: { ist: false, tek: false, yuklu: false, harcandi: false, sira: 0, yer: [], title: "Müşteri kaybını azaltmanın yolları", ...blog } });

test("b1) taslakCevir: meta = meta.desc (nesne ya da JSON dizesi); desc yok / bozuk JSON / dize değil → ''; tek satır + 160 kod noktası; başka platform null", () => {
  const b = kurB(); b.basla(); const tc = b.cfg().taslakCevir;
  assert.equal(typeof tc, "function", "cfg.taslakCevir tanımlı");
  const bek = (meta) => ({ title: "Müşteri kaybını azaltmanın yolları", meta, text: "## Giriş\n\nİlk paragraf.\n\n## Sonuç\n\nSon." });
  assert.deepEqual({ ...tc(SATIR(META({ desc: DESC }))) }, bek(DESC));
  assert.deepEqual({ ...tc(SATIR(JSON.stringify(META({ desc: DESC })))) }, bek(DESC), "meta JSON dizesi");
  assert.deepEqual({ ...tc(SATIR(META())) }, bek(""), "eski satır");
  assert.deepEqual({ ...tc(SATIR("{bozuk")) }, bek(""));
  assert.deepEqual({ ...tc(SATIR(null)) }, bek(""));
  assert.deepEqual({ ...tc(SATIR(META({ desc: 42 }))) }, bek(""));
  assert.equal(tc(SATIR(META({ desc: "  bir\n\niki  " }))).meta, "bir iki");
  assert.equal(Array.from(tc(SATIR(META({ desc: "😀".repeat(170) }))).meta).length, 160);
  assert.deepEqual({ ...tc(SATIR(META(), { body: "# Başlık\n\nMetin" })) }, { title: "Başlık", meta: "", text: "Metin" }, "baştaki # düşer (kabuğun eski yolu)");
  assert.deepEqual({ ...tc(SATIR(META({ desc: DESC }), { body: "Tek parça" })) }, { title: "", meta: DESC, text: "Tek parça" });
  assert.equal(tc(SATIR(META(), { platform: "linkedin" })), null);
  assert.equal(tc(SATIR(META(), { body: 5 })), null);
  assert.equal(tc(null), null);
});

test("b2) Geçmiş'ten açılan yazı (desc var): alan, önizleme, kâğıt özeti, ölçer ve köprü desc'i taşır; nötr ölçer yok; 'Önerilen açıklamaya dön' gizli (TR + EN)", () => {
  for (const en of [false, true]) {
    const b = kurB({ en }); b.basla(); ac(b, SATIR(META({ desc: DESC })));
    const n = Array.from(DESC).length;
    assert.equal(b.$("#bl-meta-girdi").value, DESC); assert.equal(b.$("#bl-snip-meta").textContent, DESC); assert.equal(b.$("#bl-makale .bl-ozet").textContent, DESC);
    assert.equal(b.$("#bl-olc-meta .bl-olc-sayi").textContent, n + " / 160"); assert.equal(b.$("#bl-olc-meta").getAttribute("data-d"), "ok");
    assert.equal(b.$("#bl-olc-meta .bl-olc-durum").textContent, en ? "A good length." : "Uygun uzunlukta.");
    assert.equal(b.$("#bl-meta-oneri").hidden, true); assert.equal(b.S.blogKopru.meta(), DESC);
    assert.equal(b.k.medya.length, 0, "geri açılışta medya kaydı yazılmaz");
  }
});

test("b3) yerel düzenleme önceliklidir: medya blog.meta desc'in üstüne yazar; 'Önerilen açıklamaya dön' görünür ve desc'e döndürür", () => {
  for (const en of [false, true]) {
    const b = kurB({ en }); b.basla();
    ac(b, SATIR(META({ desc: DESC })), MED({ meta: "Elle düzenlenmiş açıklama." }));
    assert.equal(b.$("#bl-meta-girdi").value, "Elle düzenlenmiş açıklama."); assert.equal(b.$("#bl-makale .bl-ozet").textContent, "Elle düzenlenmiş açıklama.");
    assert.equal(b.S.blogKopru.meta(), "Elle düzenlenmiş açıklama."); assert.equal(b.$("#bl-meta-oneri").hidden, false);
    b.$("#bl-meta-oneri").click();
    assert.equal(b.S.blogKopru.meta(), DESC); assert.equal(b.$("#bl-meta-girdi").value, DESC);
    assert.equal(b.k.ckToast.at(-1).o.metin, en ? "The suggested description is back." : "Önerilen açıklama geri geldi.");
  }
});

test("b4) boş bırakılmış düzenleme de önceliklidir: medya blog.meta '' → alan boş, 'boş' öğüdü (nötr 'yok' değil), dönüş görünür", () => {
  const b = kurB(); b.basla();
  ac(b, SATIR(META({ desc: DESC })), MED({ meta: "" }));
  assert.equal(b.$("#bl-meta-girdi").value, ""); assert.equal(b.$("#bl-makale .bl-ozet"), null);
  assert.equal(b.$("#bl-olc-meta").getAttribute("data-d"), "bos"); assert.equal(b.$("#bl-meta-oneri").hidden, false);
  /* medya kaydında meta alanı yoksa (eski byux7 öncesi kayıt) desc kalır */
  const c = kurB(); c.basla(); ac(c, SATIR(META({ desc: DESC })), { photos: [], blog: { ist: false, yer: [] } });
  assert.equal(c.S.blogKopru.meta(), DESC); assert.equal(c.$("#bl-meta-oneri").hidden, true);
});

test("b5) desc'siz eski satır: byux1 nötr ölçeri ve davet metni aynen (TR + EN); dönüş gizli", () => {
  for (const en of [false, true]) {
    const b = kurB({ en }); b.basla(); ac(b, SATIR(META()));
    assert.equal(b.$("#bl-olc-meta").getAttribute("data-d"), "yok");
    assert.equal(b.$("#bl-olc-meta .bl-olc-durum").textContent, en ? "No meta description in this record; you can write 1–2 sentences." : "Bu kayıtta meta açıklama yok; 1–2 cümle yazabilirsin.");
    assert.equal(b.$("#bl-meta-girdi").value, ""); assert.equal(b.$("#bl-meta-oneri").hidden, true);
  }
});

test("b6) bekleyen yolu: yoklama S.taslakAc(id, zorla) çağırır; kabuk cfg.taslakCevir ile açar, desc gelir (aynı çevirici)", async () => {
  const b = kurB(); let acilan = null;
  b.S.oturumJeton = () => "tok"; b.S.D = { mesgul: false, son: null };
  b.S.depo = (k, v) => (v === undefined ? (k === "studyo-bekleyen-blog" ? JSON.stringify({ ts: Date.now() - 60e3, topic: "x", ist: false }) : null) : null);
  b.S.al = () => Promise.resolve({ drafts: [{ id: 555, topic: "x", platform: "blog", created_at: new Date(Date.now() - 30e3).toISOString().slice(0, 19).replace("T", " ") }] });
  b.S.taslakAc = (id, zorla) => { acilan = [id, zorla]; ac(b, SATIR(META({ desc: DESC }))); };
  b.basla(); await new Promise((r) => setTimeout(r, 20));
  assert.deepEqual(acilan, [555, true]);
  assert.equal(b.S.blogKopru.meta(), DESC); assert.equal(b.$("#bl-olc-meta").getAttribute("data-d"), "ok");
});

test("b7) inceleme 1: modelin meta'sında yön / görünmez karakter varken düzenlenmemiş taslak 'yerel düzenleme' sayılmaz (yeni ve eski medya kaydı, TR + EN)", () => {
  const ham = "\u200e" + DESC.replace("müşteri", "müşteri\u200b") + "\u2066";
  for (const en of [false, true]) {
    /* üretim anında: alan, önizleme ve medya kaydı süzülmüş değeri taşır (sunucunun desc'iyle aynı) */
    const u = kurB({ en }); u.basla(); u.cfg().goster(TASLAK({ meta: ham }), { topic: "x" });
    assert.equal(u.S.blogKopru.meta(), draftDesc(ham)); assert.equal(u.$("#bl-meta-girdi").value, draftDesc(ham));
    assert.equal(u.k.medya.at(-1)[1].blog.meta, draftDesc(ham), "medya kaydı süzülmüş meta");
    /* Geçmiş'ten açılış: sunucu desc = draftDesc(ham); medya kaydı yeni (süzülmüş) ya da eski istemcinin ham değeri — ikisinde de dönüş gizli */
    for (const med of [u.k.medya.at(-1)[1], MED({ meta: ham })]) {
      const b = kurB({ en }); b.basla(); ac(b, SATIR(META({ desc: draftDesc(ham) })), med);
      assert.equal(b.S.blogKopru.meta(), draftDesc(ham)); assert.equal(b.$("#bl-meta-girdi").value, draftDesc(ham));
      assert.equal(b.$("#bl-meta-oneri").hidden, true, "düzenlenmemiş taslakta 'Önerilen açıklamaya dön' gizli");
      assert.equal(b.$("#bl-olc-meta .bl-olc-sayi").textContent, Array.from(draftDesc(ham)).length + " / 160");
    }
  }
  /* istemci süzgeci sunucununkiyle aynı karakter sınıfı (ikisi birlikte değişir) */
  const sinif = (t, re) => (re.exec(t) || [])[1];
  const sv = sinif(readFileSync(new URL("./generate.js", import.meta.url), "utf8"), /draftDesc = x => [^\n]*\n\s*: Array\.from\(x\.replace\(\/(\[[^\]]+\])\/g/);
  const cv = sinif(B, /var META_GIZLI=\/(\[[^\]]+\])\/g;/);
  assert.ok(sv && cv, "iki sınıf bulundu"); assert.equal(cv, sv);
});

/* ---------- c) kabuk + ?v ---------- */
test("c1) kabuk taslakAc önce cfg.taslakCevir'i kullanır (kabuk değişmedi); studyo-blog.js onu cfg'ye verir", () => {
  assert.ok(K.includes("var dr=null;if(typeof cfg.taslakCevir==='function'){try{dr=cfg.taslakCevir(x)}catch(e){dr=null}}"));
  assert.ok(B.includes("sonAl:sonAl,sonVer:sonVer,temizle:temizle,taslakCevir:taslakCevir,"));
});

test("c2) ?v: studyo-blog.js f28 (byux15) Blog TR + EN'de; eski f27 ve öncesi hiçbir HTML'de yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, SITE))) { const p = d + a; if (statSync(new URL(p, SITE)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  let n = 0;
  for (const p of html) { const h = oku(p); assert.doesNotMatch(h, /\/assets\/studyo-blog\.js\?v=f([1-9]|1[0-9]|2[0-8])"/, p); n += (h.match(/\/assets\/studyo-blog\.js\?v=f35"/g) || []).length; }
  assert.equal(n, 2);
  for (const p of ["blog.html", "en/blog.html"]) assert.ok(oku(p).includes('<script src="/assets/studyo-blog.js?v=f35" defer></script>'), p);
});
