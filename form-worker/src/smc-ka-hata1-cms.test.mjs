// node --test src/smc-ka-hata1-cms.test.mjs — hesap-3 (ACIK-HATALAR-2912 Paket 1): kartın "Ayarları düzenle" formu yalnız kullanıcının
// değiştirdiği alanları gönderir. assets/cms.js IIFE sarmalı atılarak vm'de (küçük sahte DOM, sahte api; ağ yok) yüklenir, form gerçekten
// açılır, doldurulur ve gönderilir. Sahte sunucu gerçek uç gibi kısmi gövdeyi satırın üstüne uygular (cms.test.mjs "hesap-3" bunu
// gerçek worker'da gösterir).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const JS = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/cms.js", import.meta.url), "utf8");
const GOVDE = JS.slice(JS.indexOf("(function(){\n'use strict';") + "(function(){\n'use strict';".length, JS.lastIndexOf("})();"));

/* sabit zaman: 25 Aralık 2026 Cuma 14:00 İstanbul (11:00 UTC) */
const T0 = Date.UTC(2026, 11, 25, 11, 0, 0);
function sahteDate(t0) { const D = class extends Date { static now() { return t0; } }; return D; }
const sql = (ms) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");

/* ---- küçük sahte DOM (obux7 ile aynı; input/change olayı, value, readOnly, select eklendi) ---- */
class Dugum {
  constructor(tag, text) { this.tagName = tag ? tag.toUpperCase() : "#text"; this.localName = tag || "#text"; this.childNodes = []; this.at = {}; this.className = ""; this._t = text == null ? "" : String(text); this.hidden = false; this.parentNode = null; this.dinle = {}; this.isConnected = true; this.value = ""; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.childNodes.push(c); return c; }
  insertBefore(c, ref) { c.parentNode = this; const i = this.childNodes.indexOf(ref); if (i < 0) this.childNodes.push(c); else this.childNodes.splice(i, 0, c); return c; }
  removeChild(c) { this.childNodes = this.childNodes.filter((x) => x !== c); c.parentNode = null; return c; }
  get firstChild() { return this.childNodes[0] || null; }
  get id() { return this.at.id; }
  setAttribute(k, v) { this.at[k] = String(v); if (k === "hidden") this.hidden = true; if (k === "value" && this.localName === "input") this.value = String(v); }
  getAttribute(k) { return k in this.at ? this.at[k] : null; }
  hasAttribute(k) { return k in this.at; }
  removeAttribute(k) { delete this.at[k]; }
  addEventListener(t, f) { (this.dinle[t] ||= []).push(f); }
  ates(t) { for (const f of this.dinle[t] || []) f({ preventDefault() {}, target: this }); }
  click() { this.ates("click"); }
  scrollIntoView(o) { this.kaydi = o || true; }
  select() { this.secildi = true; }
  focus() { this.odak = true; this.ctx && (this.ctx.document.activeElement = this); }
  contains(x) { for (let e = x; e; e = e.parentNode) if (e === this) return true; return false; }
  closest() { return null; }
  get textContent() { return this.tagName === "#text" ? this._t : this._t + this.childNodes.map((c) => c.textContent).join(""); }
  set textContent(v) { this.childNodes = []; this._t = v == null ? "" : String(v); }
  get classList() { const s = this; return { contains: (c) => s.className.split(/\s+/).includes(c), toggle() {}, add() {}, 0: s.className.split(/\s+/)[0] }; }
  tumu(f, out = []) { for (const c of this.childNodes) { if (c.tagName !== "#text") { if (f(c)) out.push(c); c.tumu(f, out); } } return out; }
  sinifli(...k) { return this.tumu((e) => k.every((x) => e.className.split(/\s+/).includes(x))); }
  etiketli(t) { return this.tumu((e) => e.localName === t); }
  querySelector(sec) { let m = /^\.([\w-]+)$/.exec(sec); if (m) return this.sinifli(m[1])[0] || null;
    m = /^([a-z0-9]+)$/.exec(sec); if (m) return this.tumu((e) => e.localName === m[1])[0] || null;
    const a = /^\[([\w-]+)="([^"]*)"\]$/.exec(sec); if (a) return this.tumu((e) => e.getAttribute(a[1]) === a[2])[0] || null;
    if (sec === "select:not([disabled]),input") return this.tumu((e) => e.localName === "select" || e.localName === "input")[0] || null;
    const r = /^input\[name="([^"]+)"\]:checked$/.exec(sec); if (r) return this.tumu((e) => e.localName === "input" && e.at.name === r[1] && e.checked)[0] || null;
    return null; }
  querySelectorAll(sec) { const m = /^\.([\w-]+)$/.exec(sec); return m ? this.sinifli(m[1]) : []; }
  dugme(re) { return this.tumu((e) => (e.tagName === "BUTTON" || e.tagName === "A") && re.test(e.textContent))[0] || null; }
}
function yukle({ en = false, arama = "", pano = "ok" } = {}) {
  const GV = new Dugum("div"), DURUM = new Dugum("p"), NOT = new Dugum("div");
  const document = { documentElement: { getAttribute: (k) => (k === "lang" ? (en ? "en" : "tr") : null) }, createElement: (t) => { const x = new Dugum(t); x.ctx = ctx; return x; }, createTextNode: (t) => new Dugum(null, t), body: null, activeElement: null,
    querySelector: (s) => (s === "#cms-durum" ? DURUM : s === "#cms-govde" ? GV : s === "#not" ? NOT : null), contains: () => true };
  const zaman = [], toastlar = [], yazilan = [];
  const clipboard = { writeText: (v) => { yazilan.push(v); return pano === "ok" ? Promise.resolve() : Promise.reject(new Error("izin yok")); } };
  const window = { sessionStorage: { getItem: () => null, setItem() {} }, scrollY: 0, scrollTo() {}, navigator: pano === "yok" ? {} : { clipboard } };
  window.crypto = globalThis.crypto;
  const location = { search: arama, pathname: en ? "/en/blog-autopilot" : "/blog-otomatik", hash: "" };
  const ctx = { document, window, location, history: { state: null, replaceState(_s, _t, u) { location.search = String(u).includes("?") ? "?" + String(u).split("?")[1] : ""; } }, URLSearchParams,
    crypto: globalThis.crypto, Intl, Date: sahteDate(T0), URL, Math, JSON, Promise, console, setTimeout: (f, ms) => { zaman.push({ f, ms }); return zaman.length; }, clearTimeout: () => {}, requestAnimationFrame: () => {} };
  vm.runInNewContext(GOVDE + "\n;this.kur=function(v){veri=v;hataYardim={}};this.Kal=function(){return K};this.Akis=function(){return akis};", ctx);
  ctx.GV = GV; ctx.DURUM = DURUM; ctx.NOT = NOT; ctx.istekler = []; ctx.yanit = () => ({ _s: 200, ok: true });
  ctx.bildirimler = [];
  ctx.api = { istek: (yol, yontem, g) => { ctx.istekler.push([yontem + " " + yol, g]); return Promise.resolve(ctx.yanit(yol, yontem, g)); }, bosMu: () => false, mesgul: () => () => {}, genelHata() {},
    bildir: (m, tur) => { ctx.bildirimler.push([m, tur]); NOT.textContent = ""; NOT.appendChild(new Dugum("p", m)); } };
  window.ckOdak = { onayDialog: (o) => { ctx.onaylar.push(o); return Promise.resolve(true); } };
  ctx.onaylar = [];
  window.ck = { onayla() {}, toast: (o) => { toastlar.push(o); return { kapat() {} }; } };
  Object.assign(ctx, { zaman, toastlar, yazilan });
  return ctx;
}
const bosalt = () => new Promise((r) => setImmediate(r));
/* sunucudaki satır (öteki sekmenin değiştirdiği hâl) + bayat sekmenin gördüğü site */
const ILK = { id: 1, platform: "wordpress", provider: "wordpress", label: "Kuzey Blog", base_url: "https://blog.kuzey.com", state: "aktif", last_error: null, auto_publish: 1, per_week: 2, days: [2, 4], hour: 10, lang: "tr", length: "medium", tone: "samimi", brief: "Eski brif", topics: ["a", "b"], next_run_at: sql(T0 + 864e5) };
function kur({ en, site = {}, sunucu = {}, max = 7 } = {}) {
  const c = yukle({ en }), db = { ...ILK, ...site, ...sunucu }, ekran = { ...ILK, ...site };
  c.yanit = (yol, y, g) => { if (y !== "POST") return { _s: 200, ok: true }; Object.assign(db, JSON.parse(JSON.stringify(g))); db.auto_publish = db.auto_publish ? 1 : 0; return { _s: 200, ok: true, site: { ...db } }; };
  c.kur({ providers: [{ id: "wordpress", name: "WordPress" }], unsupported: [], sites: [ekran], posts: [], limits: { sites: 1, used: 1, per_week_max: max, kilit: false, sinirsiz: false }, quota: { lb_used: 0, lb_limit: 20, lb_ek: 0, sinirsiz: false } });
  c.ciz(); c.istekler.length = 0;
  const k = c.siteKart(ekran);
  k.tumu((e) => e.getAttribute("data-eylem") === "ayar")[0].click();
  const f = k._duz, metin = f.etiketli("textarea");
  assert.equal(f.hidden, false, "form açık");
  return { c, db, f, saat: f.etiketli("select")[0], ad: f.tumu((e) => e.at.type === "text")[0], brif: metin[0], konu: metin[1],
    oto: f.tumu((e) => e.at.type === "checkbox" && !e.at.value).pop(),
    sec: (v) => { const g = f.sinifli("cms-siklik")[0].parentNode, i = g.tumu((e) => e.at.type === "radio"); i.forEach((x) => { x.checked = x.at.value === String(v); }); g.ates("change"); },
    gonder: async () => { f.onsubmit({ preventDefault() {} }); await bosalt(); await bosalt(); return c.istekler.filter((x) => /settings$/.test(x[0])).map((x) => JSON.parse(JSON.stringify(x[1]))); } };
}

test("hesap-3: bayat sekmede yalnız saat değişince doğrudan yayın, konu ve brif sunucudaki değerinde kalır", async () => {
  const t = kur({ sunucu: { auto_publish: 0, brief: "Yeni brif", topics: ["c"] } });
  t.saat.value = "14";
  assert.deepEqual(await t.gonder(), [{ hour: 14 }]);
  assert.deepEqual([t.db.auto_publish, t.db.brief, t.db.topics, t.db.hour], [0, "Yeni brif", ["c"], 14]);
  assert.equal(t.c.onaylar.length, 0);
});
test("hesap-3: sıklık ile günler hep birlikte gider (yalnız gün değişse de)", async () => {
  let t = kur(); t.sec(3); t.f.tumu((e) => e.at.type === "checkbox" && e.at.value === "5")[0].checked = true;
  let g = await t.gonder();
  assert.equal(g.length, 1); assert.deepEqual(Object.keys(g[0]).sort(), ["days", "per_week"]);
  assert.equal(g[0].per_week, 3); assert.equal(g[0].days.length, 3);
  t = kur(); const gun = t.f.tumu((e) => e.at.type === "checkbox" && e.at.value);
  gun.find((x) => x.at.value === "4").checked = false; gun.find((x) => x.at.value === "5").checked = true;
  g = await t.gonder();
  assert.deepEqual(g, [{ per_week: 2, days: [2, 5] }]);
});
test("hesap-3: plan düştüyse forma indirilen sıklık kullanıcı dokunmasa da gönderilir", async () => {
  const t = kur({ max: 2, site: { per_week: 3, days: [1, 3, 5], state: "duraklatildi", last_error: "plan_frequency" } });
  const g = await t.gonder();
  assert.deepEqual(Object.keys(g[0]).sort(), ["days", "per_week"]); assert.equal(g[0].per_week, 2); assert.equal(g[0].days.length, 2);
});
test("hesap-3: değişen her alan gider; doğrudan yayın yalnız kullanıcı açınca, onayla", async () => {
  const t = kur({ site: { auto_publish: 0 } });
  t.ad.value = "Yeni ad"; t.brif.value = ""; t.konu.value = "a\nz"; t.oto.checked = true;
  assert.deepEqual(await t.gonder(), [{ label: "Yeni ad", auto_publish: true, brief: "", topics: ["a", "z"] }]);
  assert.equal(t.c.onaylar.length, 1);
  const u = kur(); u.oto.checked = false;
  assert.deepEqual(await u.gonder(), [{ auto_publish: false }]); assert.equal(u.c.onaylar.length, 0);
});
test("hesap-3: hiçbir şey değişmediyse boş gövde gider, kart sunucudaki güncel hâli gösterir (EN)", async () => {
  const t = kur({ en: true, sunucu: { auto_publish: 0, hour: 16 } });
  assert.deepEqual(await t.gonder(), [{}]);
  assert.deepEqual([t.db.auto_publish, t.db.hour], [0, 16]);
  const kart = t.c.Kal().siteler.textContent;
  assert.match(kart, /16:00/); assert.match(kart, /Settings saved\./);
});
test("hesap-3: örnek kipteki sahte uç da kısmi gövdeyi korur; bağlama formları tam ayar göndermeye devam eder", () => {
  assert.ok(JS.includes("if(govde&&'auto_publish' in govde)s2.auto_publish=govde.auto_publish?1:0;"));
  const c = yukle(), st = c.ayarBlok({}, "Ad", { tarz: true }).oku().settings;
  assert.deepEqual(Object.keys(st).sort(), ["auto_publish", "brief", "days", "hour", "label", "lang", "length", "per_week", "tone", "topics"]);
});
