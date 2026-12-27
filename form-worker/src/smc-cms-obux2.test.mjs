// node --test src/smc-cms-obux2.test.mjs — Otomatik blog obux2: sunucunun yeni salt okuma alanları ile istemcinin (assets/cms.js, obux6/obux8
// istemci yarıları) ad ve biçim uyumu. GERÇEK GET /app/cms yanıtı (platform.js → cms.js list, D1 yerine node:sqlite, ağ yok) istemcinin
// normal() süzgecinden geçirilir ve istemcinin kendi işlevleriyle çizilir (vm, küçük sahte DOM; obux6 test deseni).
// 1) E4.1 / A2.1: providers[].redirect_uri → IdeaSoft formunda salt okunur adres (oauth start'ın gönderdiği adresle aynı); wpcom'da kutu yok.
// 2) E3.3: posts[].keep_until → tekrar gönderilebilen başarısız satırda "Tekrar göndermek için son an: <İstanbul günü ve saati> (İstanbul)" (updated_at + 3 gün; obux9 saatli).
// 3) E3.1: başlıksız llm_fail yazıda content_deleted false; satır "Yazılamadı", "İçerik … silindi" yok.
// 4) E3.7: son 30'un dışında kalan hazır yazı "Sıradaki yazılar"da; Gönderilenler yine en çok 30.
// 5) E4.4: "Platformun listede yok mu?" içinde iç not yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { createHash } from "node:crypto";
import vm from "node:vm";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };
const { platform } = await import("./platform.js");

/* ---- sunucu: gerçek GET /app/cms ---- */
const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const MIG = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0019_cms", "0021_cms_send_now", "0060_cms_posts_meta"];
const TOK = "A".repeat(43), APP = "https://app.socialmediacorner.co", BASE = "https://corner-forms.ornek.workers.dev";
function d1(db) {
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })) }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes) } }; },
  });
  return { prepare: sql => stmt(sql) };
}
async function sunucu() {
  const db = new DatabaseSync(":memory:");
  db.exec(read("../schema.sql"));
  for (const m of MIG) db.exec(read(`../migrations/${m}.sql`));
  db.prepare("INSERT INTO users (site, email, name, role, pass, plan) VALUES ('app.socialmediacorner.co', 'a@ornek.test', 'a', 'brand', 'x', 'pro')").run();
  db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, 1, datetime('now', '+30 days'))").run(createHash("sha256").update(TOK).digest("hex"));
  db.prepare(`INSERT INTO cms_sites (user_id, site, platform, label, base_url, config, secret_box, hint, state, per_week, days, hour, next_run_at)
    VALUES (1, 'app.socialmediacorner.co', 'wordpress', 'Kuzey Blog', 'https://blog.kuzey.com', '{}', 'kutu', 'x7Qa', 'aktif', 2, '[2,4]', 10, datetime('now', '+3 days'))`).run();
  const ekle = (o) => Number(db.prepare(`INSERT INTO cms_posts (cms_site_id, user_id, slot, title, markdown, state, last_error, next_try_at, send_now, created_at, updated_at)
    VALUES (1, 1, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?), datetime('now', ?))`).run(o.slot, o.title ?? null, o.md ?? null, o.state, o.err ?? null, o.next ?? null, o.send_now ?? 0, o.yas, o.yas).lastInsertRowid);
  const id = {};
  id.eskiHazir = ekle({ slot: "manual:push", title: "Yıl sonu kontrol listesi", md: "# g", state: "hazir", next: "2099-01-01 07:00:00", send_now: 1, yas: "-20 days" });
  for (let i = 0; i < 31; i++) ekle({ slot: "g" + i, title: "Giden yazı " + i, md: i > 28 ? "# g" : null, state: "gonderildi", yas: `-${19 * 24 - i * 12} hours` });
  id.zamanAsimi = ekle({ slot: "z", title: "Zaman aşımına uğrayan yazı", md: "# g", state: "basarisiz", err: "timeout", yas: "-2 hours" });
  id.yazilamadi = ekle({ slot: "y", state: "basarisiz", err: "llm_fail", yas: "-1 hours" });
  const env = { DB: d1(db), CMS_ENABLED: "1", ACCOUNTS_ENABLED: "1", OAUTH_REDIRECT_BASE: BASE };
  const req = new Request("https://api.socialmediacorner.co/app/cms", { headers: { authorization: `Bearer ${TOK}`, "cf-connecting-ip": "10.0.0.1" } });
  const res = await platform(req, new URL(req.url), env, APP, async () => {});
  assert.equal(res.status, 200);
  const updated = db.prepare("SELECT updated_at FROM cms_posts WHERE id = ?").get(id.zamanAsimi).updated_at;
  return { j: await res.json(), id, updated };
}

/* ---- istemci: assets/cms.js IIFE gövdesi vm'de (obux6 deseni) ---- */
const JS = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/cms.js", import.meta.url), "utf8");
const GOVDE = JS.slice(JS.indexOf("(function(){\n'use strict';") + "(function(){\n'use strict';".length, JS.lastIndexOf("})();"));
class Dugum {
  constructor(tag, text) { this.tagName = tag ? tag.toUpperCase() : "#text"; this.localName = tag || "#text"; this.childNodes = []; this.at = {}; this.className = ""; this._t = text == null ? "" : String(text); this.hidden = false; this.parentNode = null; this.dinle = {}; this.isConnected = true; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.childNodes.push(c); return c; }
  insertBefore(c, ref) { c.parentNode = this; const i = this.childNodes.indexOf(ref); if (i < 0) this.childNodes.push(c); else this.childNodes.splice(i, 0, c); return c; }
  removeChild(c) { this.childNodes = this.childNodes.filter(x => x !== c); c.parentNode = null; return c; }
  get firstChild() { return this.childNodes[0] || null; }
  setAttribute(k, v) { this.at[k] = String(v); if (k === "hidden") this.hidden = true; }
  getAttribute(k) { return k in this.at ? this.at[k] : null; }
  hasAttribute(k) { return k in this.at; }
  removeAttribute(k) { delete this.at[k]; }
  addEventListener(t, f) { (this.dinle[t] ||= []).push(f); }
  focus() {}
  contains(x) { for (let e = x; e; e = e.parentNode) if (e === this) return true; return false; }
  get textContent() { return this.tagName === "#text" ? this._t : this._t + this.childNodes.map(c => c.textContent).join(""); }
  set textContent(v) { this.childNodes = []; this._t = v == null ? "" : String(v); }
  get classList() { const s = this; return { contains: c => s.className.split(/\s+/).includes(c), toggle() {}, 0: s.className.split(/\s+/)[0] }; }
  tumu(f, out = []) { for (const c of this.childNodes) { if (c.tagName !== "#text") { if (f(c)) out.push(c); c.tumu(f, out); } } return out; }
  sinifli(...k) { return this.tumu(e => k.every(x => e.className.split(/\s+/).includes(x))); }
  querySelector(sec) { const m = /^\.([\w-]+)$/.exec(sec); return m ? this.sinifli(m[1])[0] || null : null; }
  querySelectorAll(sec) { const m = /^\.([\w-]+)$/.exec(sec); return m ? this.sinifli(m[1]) : []; }
}
function yukle({ en = false } = {}) {
  const document = { documentElement: { getAttribute: k => (k === "lang" ? (en ? "en" : "tr") : null) }, createElement: t => new Dugum(t), createTextNode: t => new Dugum(null, t), body: null, activeElement: null, querySelector: () => null };
  const window = { sessionStorage: { getItem: () => null, setItem() {} }, crypto: globalThis.crypto, ck: { onayla() {} } };
  const ctx = { document, window, crypto: globalThis.crypto, Intl, Date, URL, Math, JSON, Promise, console, setTimeout: () => 0, clearTimeout: () => {}, requestAnimationFrame: () => {} };
  vm.runInNewContext(GOVDE + "\n;this.al=function(j){hataYardim=j.error_help||{};veri=normal(j)};", ctx);
  ctx.api = { istek: () => Promise.resolve({ _s: 200, ok: true }), bosMu: () => false, mesgul: () => () => {}, genelHata() {} };
  ctx.K = { siteler: new Dugum("div"), sira: new Dugum("div"), ozet: new Dugum("div"), yazilar: new Dugum("div"), not: new Dugum("div"), platform: new Dugum("div"), plYok: new Dugum("details") };
  return ctx;
}
const S = await sunucu();
const istAn = (sqlUtc, en) => new Intl.DateTimeFormat(en ? "en-GB" : "tr-TR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" }).format(new Date(sqlUtc.replace(" ", "T") + "Z"));

test("1 E4.1 / A2.1: sunucunun redirect_uri'si IdeaSoft formunda salt okunur adres olur; wpcom ve anahtar sağlayıcılarında kutu yok", () => {
  const red = S.j.providers.filter(p => p.redirect_uri);
  assert.deepEqual(red.map(p => [p.id, p.redirect_uri]), [["ideasoft", `${BASE}/oauth/cms/ideasoft/callback`]]);
  for (const en of [false, true]) {
    const c = yukle({ en });
    c.al(S.j);
    const idea = c.veri.providers.find(p => p.id === "ideasoft");
    const k = c.geriAdresKutu(idea);
    assert.ok(k, "kutu çizilir");
    const i = k.tumu(e => e.tagName === "INPUT" || e.tagName === "TEXTAREA")[0]; // obux9: dar ekranda kırılan salt okunur textarea
    assert.equal(i.value, `${BASE}/oauth/cms/ideasoft/callback`);
    assert.ok("readonly" in i.at);
    assert.match(k.textContent, en ? /Redirect \(callback\) URL/ : /Yönlendirme \(callback\) adresi/);
    for (const p of c.veri.providers.filter(x => x.id !== "ideasoft")) assert.equal(c.geriAdresKutu(p), null, p.id);
  }
});

test("2 E3.3: keep_until tekrar gönderilebilen başarısız satırda saatli son an olur (updated_at + 3 gün, İstanbul; obux9); gönderilmiş satırda yazmaz", () => {
  const p = S.j.posts.find(x => x.id === S.id.zamanAsimi);
  const beklenen = new Date(Date.parse(S.updated.replace(" ", "T") + "Z") + 3 * 864e5).toISOString().slice(0, 19).replace("T", " ");
  assert.equal(p.keep_until, beklenen);
  for (const [en, on, son] of [[false, "Tekrar göndermek için son an: ", " (İstanbul)"], [true, "Send again by: ", " (Istanbul)"]]) { // obux9: saatli son an
    const c = yukle({ en });
    c.al(S.j);
    const li = c.gonderilenOge(c.veri.posts.find(x => x.id === S.id.zamanAsimi));
    assert.equal(li.sinifli("cms-yazi-son")[0].textContent, on + istAn(beklenen, en) + son);
    const giden = c.veri.posts.find(x => x.state === "gonderildi" && x.keep_until);
    assert.ok(giden, "gövdesi duran gönderilmiş yazıda da alan var");
    assert.equal(c.gonderilenOge(giden).sinifli("cms-yazi-son").length, 0, "tekrar gönderilemeyen satırda son gün yok");
  }
});

test("3 E3.1: başlıksız llm_fail yazı content_deleted false; satır 'Yazılamadı', 'silindi' notu ve Tekrar gönder yok", () => {
  const p = S.j.posts.find(x => x.id === S.id.yazilamadi);
  assert.deepEqual([p.content_deleted, p.has_content, p.keep_until], [false, false, null]);
  const c = yukle();
  c.al(S.j);
  const q = c.veri.posts.find(x => x.id === S.id.yazilamadi), g = c.gorunenDurum(q, c.siteBul(q.cms_site_id));
  assert.equal(g.kod, "yazilamadi");
  const li = c.gonderilenOge(q);
  assert.doesNotMatch(li.textContent, /silindi/);
  assert.equal(li.tumu(e => e.getAttribute("data-eylem") === "tekrar").length, 0);
});

test("4 E3.7: son 30'un dışında kalan hazır yazı Sıradaki yazılar'da; Gönderilenler yine en çok 30 (Son 30 yazı)", () => {
  assert.equal(S.j.posts.length, 31, "30 son yazı + pencere dışındaki hazır yazı");
  const c = yukle();
  c.al(S.j);
  const l = c.siraListe(c.veri.sites, c.veri.posts, 5);
  assert.ok(l.some(o => o.p && o.p.id === S.id.eskiHazir), "eski hazır yazı sırada");
  assert.ok(c.gonderilenler(c.veri.posts).length <= 30);
  assert.ok(!c.gonderilenler(c.veri.posts).some(p => p.id === S.id.eskiHazir), "aynı yazı iki listede değil");
});

test("5 E4.4: desteklenmeyen platform nedenlerinde iç not yok (TR + EN)", () => {
  for (const en of [false, true]) {
    const c = yukle({ en });
    c.al(S.j);
    c.plYokCiz();
    const t = c.K.plYok.sinifli("cms-pl-yok-liste")[0].textContent;
    assert.match(t, en ? /ikas: The ikas Admin API has no blog endpoint or scope\./ : /ikas: ikas Admin API'de blog uç noktası ya da izni yok\./);
    assert.doesNotMatch(t, /canlı şema|live schema|\(/);
  }
});
