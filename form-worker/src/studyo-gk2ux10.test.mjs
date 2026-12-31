// node --test src/studyo-gk2ux10.test.mjs — 30.12 Görsel ve karusel gk2ux10: devreden küçük hatalar ve koyu tema.
// 1) kanal değişince eski "Hızlı paylaş" kutusu kapanır, odak seçimde kalır. 2) hata yazılınca bekleyen ilerleme duyurusu iptal olur (gerçek S.durum).
// 3) ilk4 kelimeyi yazıldığı gibi bırakır. 4) CSS: "Önizleme" tek satır, "Ne zaman?" seçimi çizgili, ölen kurallar geri gelmez. 5) ?v.
// Sahte DOM ve sahte ağ; gerçek AI/yayın çağrısı yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KOK = process.env.GK2UX10_KOK, js = (f) => (KOK ? readFileSync(KOK + "/" + f, "utf8") : oku("assets/" + f)); /* taban denemesi: GK2UX10_KOK=<eski assets klasörü> */
const YY = js("studyo-kurgu-yayin.js"), KU = js("studyo-kurgu.js"), K = js("studyo-kabuk.js"), GC = js("studyo-gorsel.css");
/* işlev kaynağı: tek satırlıksa o satır, değilse satır başı "}"e kadar */
const fn = (S, ad) => { const i = S.indexOf("\nfunction " + ad + "(") + 1; assert.ok(i > 0, ad + " yok"); const e = S.indexOf("\n", i); return /[}]$/.test(S.slice(i, e)) && !/^ /.test(S.slice(e + 1, e + 2)) ? S.slice(i, e) : S.slice(i, S.indexOf("\n}", i) + 2); };
const bekle = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const TOK = "a".repeat(43);

/* ---------- sahte DOM ---------- */
class Tx {
  constructor(t) { this.nodeType = 3; this._t = String(t); this.parentNode = null; this.hidden = false; this.cocuk = []; }
  get textContent() { return this._t; }
  set textContent(v) { this._t = String(v); }
  hepsi() { return []; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
}
class E {
  constructor(tag, doc) { this.nodeType = 1; this.tagName = String(tag).toUpperCase(); this.doc = doc; this.className = ""; this.cocuk = []; this.attrs = {}; this.hidden = false; this.parentNode = null; this.dinle = {}; this._t = ""; this.style = {}; }
  get textContent() { return this._t + this.cocuk.map((c) => c.textContent).join(""); }
  set textContent(v) { this._t = String(v == null ? "" : v); this.cocuk.forEach((c) => { c.parentNode = null; }); this.cocuk = []; }
  get firstChild() { return this.cocuk[0] || null; }
  get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return x === this.doc.body; }
  get classList() {
    const e = this;
    return { add: (...c) => { for (const k of c) if (!e.sinifVar(k)) e.className = (e.className + " " + k).trim(); },
      remove: (...c) => { e.className = e.className.split(/\s+/).filter((x) => !c.includes(x)).join(" "); },
      toggle: (k, v) => { if (v === undefined ? !e.sinifVar(k) : v) e.classList.add(k); else e.classList.remove(k); }, contains: (k) => e.sinifVar(k) };
  }
  sinifVar(k) { return this.className.split(/\s+/).includes(k); }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.cocuk.push(c); return c; }
  insertBefore(c, ref) { if (!ref) return this.appendChild(c); if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.cocuk.splice(this.cocuk.indexOf(ref), 0, c); return c; }
  removeChild(c) { this.cocuk = this.cocuk.filter((x) => x !== c); c.parentNode = null; return c; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "class") this.className = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  contains(x) { for (; x; x = x.parentNode) if (x === this) return true; return false; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  dispatchEvent(ev) { ev.target = ev.target || this; let x = this; do { (x.dinle[ev.type] || []).forEach((f) => f(ev)); x = ev.bubbles ? x.parentNode : null; } while (x); return true; }
  get nextSibling() { const p = this.parentNode; return p ? p.cocuk[p.cocuk.indexOf(this) + 1] || null : null; }
  click() { (this.dinle.click || []).forEach((f) => f({ type: "click", target: this })); }
  focus() { this.doc.activeElement = this; }
  getContext() { return { fillRect() {}, drawImage() {} }; }
  toBlob(cb, tur) { setTimeout(() => cb({ size: 1000, type: tur }), 0); }
  hepsi() { return this.cocuk.flatMap((c) => [c, ...c.hepsi()]); }
  esles(sel) {
    const m = /^([a-z0-9]*)((?:\.[\w-]+)*)(?:\[([\w-]+)(?:="([^"]*)")?\])?$/i.exec(sel.trim()); if (!m) throw new Error("seçici: " + sel);
    if (m[1] && this.tagName !== m[1].toUpperCase()) return false;
    for (const k of m[2].split(".").filter(Boolean)) if (!this.sinifVar(k)) return false;
    if (m[3]) { const v = m[3] in this ? this[m[3]] : this.getAttribute(m[3]); if (v == null || (m[4] != null && String(v) !== m[4])) return false; }
    return true;
  }
  querySelectorAll(sel) { const l = sel.split(",").map((s) => s.trim()); return this.hepsi().filter((x) => x.nodeType === 1 && l.some((s) => x.esles(s))); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  get innerText() { return this.hidden ? "" : [this._t, ...this.cocuk.filter((c) => !c.hidden).map((c) => (c.nodeType === 3 ? c.textContent : c.innerText))].join(""); }
}
function belge(dil) {
  const d = { activeElement: null, documentElement: { getAttribute: (a) => (a === "lang" ? dil : null) } };
  d.createElement = (t) => new E(t, d);
  d.createElementNS = (_ns, t) => new E(t, d);
  d.createTextNode = (t) => new Tx(t);
  d.body = new E("body", d);
  d.querySelector = (s) => (s === 'meta[name="api-base"]' ? { getAttribute: () => "https://api.test" } : d.body.querySelector(s));
  d.querySelectorAll = (s) => d.body.querySelectorAll(s);
  d.getElementById = (id) => d.body.hepsi().find((x) => x.id === id) || null;
  return d;
}

/* ---------- sahte ağ ---------- */
function ag(senaryo) {
  const istek = [];
  const cevap = (status, g) => Promise.resolve({ status, ok: status < 400, text: () => Promise.resolve(JSON.stringify(g)) });
  const fetch = (url, o = {}) => {
    const yol = String(url).replace("https://api.test", ""), yontem = o.method || "GET";
    let govde = null; try { govde = typeof o.body === "string" ? JSON.parse(o.body) : null; } catch { govde = null; }
    istek.push({ yol, yontem, govde, ham: o.body });
    if (yol === "/publish/jobs" && yontem === "GET") return cevap(200, { ok: true, platforms: ["instagram", "linkedin", "tt_elle"], media_types: ["image", "video"], jobs: [], ...(senaryo.medya ? { media_upload: true } : {}) });
    if (yol === "/publish/media") return senaryo.medya503 ? cevap(503, { ok: false, error: "not_ready" }) : cevap(200, { ok: true, url: "https://m.test/" + istek.length + ".jpg" });
    if (senaryo.yayin500 && yol === "/publish/jobs" && yontem === "POST") return cevap(500, { ok: false, error: "server_error" });
    if (yol === "/publish/jobs" && yontem === "POST") return cevap(200, { ok: true, job: { id: istek.length } });
    if (/\/publish\/jobs\/\d+\/(submit|approve)$/.test(yol)) return cevap(200, { ok: true });
    if (yol === "/app/profile") return cevap(200, { ok: true, user: { profile: { ai_etiket: "kapali" } } });
    return cevap(404, { ok: false, error: "not_found" });
  };
  return { fetch, istek };
}

/* ---------- kurulum: köprülü kip (Görsel / Video) ---------- */
function kopruKur({ dil = "tr", vid = false, n = 7, medya = false, medya503 = false, png = null, kopru: ek = null, oran = "4:5", buyuk = 0, motor = true, durumFn = null, yayin500 = false } = {}) {
  const d = belge(dil), en = dil === "en", T = (tr, e) => (en ? e : tr);
  const el = (t, c, m) => { const x = d.createElement(t); if (c) x.className = c; if (m != null) x.textContent = m; return x; };
  const kok = el("div", "st-kok"); d.body.appendChild(kok);
  const kr = el("div", "kr"), panel = el("div", "kr-panel"); kr.appendChild(panel); kok.appendChild(kr);
  const duy = [], indir = [], git = [], bl = [], kop = [];
  const ikon = () => el("svg", "ikon");
  const dugme = (cls, _ik, m) => { const b = el("button", "btn " + cls); b.type = "button"; b.appendChild(ikon()); b.appendChild(el("span", null, m)); return b; };
  const sahneler = Array.from({ length: n }, (_, i) => ({ metin: "Slayt " + (i + 1) }));
  const kopru = { kok, VID: vid, d, EN: en, T, el, R: { kr, kayit: { hidden: true }, kareler: [], oranSel: null },
    slaytGit: (i) => { git.push(i); },
    st: { sahneler, aciklama: en ? "Seven steps that cut cart abandonment." : "Sepet terkini azaltan yedi adım.", t: { aspect: oran }, mesgul: false, toplam: 12 },
    M: { exportAllPng: () => Promise.resolve(png ? png() : sahneler.map(() => ({ size: 900, type: "image/png" }))), videoFormat: () => ({ ext: "mp4" }),
      exportVideo: () => Promise.resolve({ blob: { size: 5000, type: "video/mp4" }, ext: "mp4" }) },
    KE: { mesgul() {}, ilerleYaz() {}, hataMetni: () => "x" },
    DOGRULA: "doğrula", MESGUL_NEDEN: "meşgul", hesapYolu: () => "/hesap", girisYol: () => "/giris",
    ikon, dugme, pasif: (b, v) => { if (v) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled"); },
    pasifMi: (b) => b.getAttribute("aria-disabled") === "true", sureSoz: (s) => s + " sn", iki: (x) => (x < 10 ? "0" : "") + x,
    slug: () => "sepet", indir: (b, ad) => { indir.push(ad); bl.push(b); }, bekle: () => Promise.resolve(), sesTampon: () => null, sesCtx() {}, proje: () => ({}) };
  if (ek) ek(kopru, { d, el, kr, kok });
  kopru.R.kareler = sahneler.map(() => { const b = el("button"); b.appendChild(el("canvas")); kr.appendChild(b); return b; });
  kopru.R.oranSel = el("select", "kr-oran-sec"); kopru.R.oranSel.value = oran;
  kopru.R.oranSel.addEventListener("change", () => { kopru.st.t.aspect = kopru.R.oranSel.value; if (kopru.gidenCiz) kopru.gidenCiz(); });
  if (!motor) delete kopru.M.exportAllPng;
  const { fetch, istek } = ag({ medya, medya503, yayin500 });
  let jn = 0;
  const ilk = d.createElement; d.createElement = (t) => { const x = ilk(t); if (t === "canvas" && buyuk) x.toBlob = (cb, tur) => { const i = ++jn; setTimeout(() => cb({ size: i === buyuk ? 26 * 1024 * 1024 : 1000, type: tur }), 0); }; return x; };
  const ctx = { document: d, navigator: {}, location: { pathname: vid ? "/video" : "/gorsel" }, fetch, setTimeout, clearTimeout, Promise, URL, TextEncoder, console,
    Event: class { constructor(t, o) { this.type = t; Object.assign(this, o); } }, AbortController, btoa, crypto: globalThis.crypto,
    createImageBitmap: () => Promise.resolve({ width: 1080, height: 1350, close() {} }),
    sessionStorage: { getItem: (k) => (k === "smc-oturum" ? TOK : null) }, localStorage: { getItem: () => null },
    Studyo: { kurguKopru: kopru, durum: durumFn || ((m) => duy.push(m)), kopyala: (m, ok) => { kop.push(m); if (ok) ok(); }, dil: () => dil } };
  ctx.window = ctx;
  vm.runInNewContext(YY, ctx, { filename: "studyo-kurgu-yayin.js" });
  const kart = panel.querySelector(".kr-yayin");
  return { d, kart, ctx, duy, istek, indir, git, kopru, bl, kop };
}
const kanal = (k, ad) => k.querySelectorAll("input").find((i) => i.type === "checkbox" && i.value === ad);
function sec(k, ad, v) { const i = kanal(k, ad); if (i.checked === v) return; i.checked = v; i.dispatchEvent({ type: "change" }); }
const secili = async (k, l) => { await bekle(5); for (const i of k.querySelectorAll("input")) if (i.type === "checkbox" && /^(ig_|linkedin|tiktok|tt_|youtube|yt_)/.test(String(i.value))) sec(k, i.value, l.includes(i.value)); };
const gonderD = (k) => k.querySelector(".kr-yy-gonder"), hizli = (k) => k.querySelector(".kr-yy-hizli");
async function gonder(k) { gonderD(k).click(); for (let i = 0; i < 60; i++) { await bekle(2); if (hizli(k) && !hizli(k).hidden && hizli(k).textContent) break; } await bekle(20); }
const yaz = (ta, v) => { ta.value = v; ta.dispatchEvent({ type: "input", bubbles: true }); };
const adimlar = (k) => hizli(k).querySelectorAll("p").filter((p) => p.sinifVar("kr-yy-hz-adim") || p.sinifVar("kr-yy-hz-yer")).map((p) => p.textContent);
const dugmeler = (k) => hizli(k).querySelector(".kr-yy-hz-sira").querySelectorAll("button").map((b) => b.textContent);

/* ---------- 1) "Hızlı paylaş" kutusu kanal seçimiyle kapanır ---------- */
for (const vid of [false, true]) for (const dil of ["tr", "en"]) test("1a) başka kanal seçilince eski Hızlı paylaş kutusu kapanır, odak seçilen kanalda kalır (" + (vid ? "Video" : "Görsel") + ", " + dil + ")", async () => {
  const r = kopruKur({ dil, vid, medya: true }), k = r.kart; await secili(k, ["tt_elle"]); await gonder(k);
  assert.ok(!hizli(k).hidden && hizli(k).textContent, "önkoşul: kutu açık");
  const i = kanal(k, vid ? "ig_reels" : "ig_post"); i.focus(); sec(k, i.value, true);
  assert.equal(hizli(k).hidden, true, "kutu kapandı"); assert.equal(hizli(k).cocuk.length, 0); assert.equal(r.d.activeElement, i);
});
/* inceleme 1: gönderim sürerken çipler açık; kutu süren gönderimindir, başka çipe dokununca silinmez, iş bitince de durur */
for (const vid of [false, true]) test("1a2) yükleme sürerken başka kanala dokunmak o gönderimin Hızlı paylaş kutusunu silmez; bitince seçim değişirse kapanır (" + (vid ? "Video" : "Görsel") + ")", async () => {
  const r = kopruKur({ vid, medya: true, n: 2 }), k = r.kart, oto = vid ? "ig_reels" : "ig_carousel", baska = vid ? "ig_story" : "ig_post";
  let birak; const kapi = new Promise((c) => { birak = c; }), asil = r.ctx.fetch;
  r.ctx.fetch = (u, o) => (/\/publish\/media/.test(String(u)) ? kapi.then(() => asil(u, o)) : asil(u, o));
  await secili(k, ["tt_elle", oto]); gonderD(k).click();
  for (let i = 0; i < 200 && hizli(k).hidden; i++) await bekle(2);
  await bekle(20); assert.ok(!hizli(k).hidden && hizli(k).textContent, "önkoşul: kutu yüklemeden önce açık"); assert.equal(gonderD(k).getAttribute("aria-busy"), "true", "önkoşul: iş sürüyor");
  const once = hizli(k).textContent; assert.ok(kanal(k, baska), baska + " çipi var"); sec(k, baska, true);
  assert.equal(hizli(k).hidden, false, "süren gönderimin kutusu durur"); assert.equal(hizli(k).textContent, once);
  birak(); for (let i = 0; i < 400 && gonderD(k).getAttribute("aria-busy"); i++) await bekle(2);
  assert.equal(gonderD(k).getAttribute("aria-busy"), null, "iş bitti"); assert.equal(hizli(k).hidden, false, "iş bitince de duruyor"); assert.ok(hizli(k).textContent);
  sec(k, baska, !kanal(k, baska).checked); assert.equal(hizli(k).hidden, true, "iş yokken seçim değişince kapanır");
});
test("1b) gönderim biterken seçimin koddan kalkması kutuyu kapatmaz; aynı kanal yeniden paylaşılınca kutu yine gelir", async () => {
  const r = kopruKur({ medya: true }), k = r.kart; await secili(k, ["tt_elle"]); await gonder(k);
  await bekle(60); assert.equal(hizli(k).hidden, false, "sonuç duruyor");
  sec(k, "ig_post", true); assert.equal(hizli(k).hidden, true); await secili(k, ["tt_elle"]); await gonder(k); assert.equal(hizli(k).hidden, false);
});
test("1c) Karusel engelindeki düğme de kanalı değiştirir: aynı temizlik onda da var", () => {
  const i = YY.search(/hataYaz\(''\);kalan=false;(hzSil\(\);)?formaDon\('ig_post'\);/), s = YY.slice(i, YY.indexOf("\n", i)); assert.ok(i > 0); assert.ok(s.includes("hzSil();"), s);
});

/* ---------- 2) hata bekleyen ilerleme duyurusunu düşürür (S.durum = kabuğun gerçek işlevi) ---------- */
function bolge() {
  const el = { _t: "", log: [], get textContent() { return this._t; }, set textContent(v) { this._t = v; if (v) this.log.push(v); } };
  const c = { window: {}, $: () => el, setTimeout, clearTimeout }; vm.runInNewContext("var durumZ=0;\n" + fn(K, "durum"), c); return { el, durum: c.durum };
}
for (const dil of ["tr", "en"]) test("2a) yayın 500 dönünce hata yazılır; ondan sonra \"hazırlanıyor/planlanıyor\" okunmaz (" + dil + ")", async () => {
  const b = bolge(), r = kopruKur({ dil, medya: true, yayin500: true, n: 1, durumFn: b.durum }), k = r.kart; await secili(k, ["ig_post"]);
  const c = k.querySelector(".kr-yy-cikti"); gonderD(k).click();
  for (let i = 0; i < 400 && !/server_error/.test(c.textContent); i++) await bekle(1);
  assert.match(c.textContent, /server_error/, "önkoşul: hata kutusu"); const n = b.el.log.length; await bekle(90);
  assert.deepEqual(b.el.log.slice(n), [], "hatadan sonra duyuru yok"); assert.equal(b.el.textContent, "");
});
test("2b) kutuyu yalnız boşaltmak bekleyen duyuruyu düşürmez", () => {
  const i = YY.indexOf("  function ciktiYaz("), s = YY.slice(i, YY.indexOf("\n  }", i) + 4), duy = [], cikti = new E("div", belge("tr"));
  const c = { cikti, S: { durum: (m) => duy.push(m) }, d: { createTextNode: (t) => new Tx(t) } }; vm.runInNewContext(s, c);
  c.ciktiYaz(null); assert.deepEqual(duy, []); c.ciktiYaz(["Bir sorun oldu."], "hata"); assert.deepEqual(duy, [""]); assert.equal(cikti.textContent, "Bir sorun oldu.");
});

/* ---------- 3) stok araması: kelime yazıldığı gibi ---------- */
const DURAK = KU.slice(KU.indexOf("var DURAK={}"), KU.indexOf("function ilk4("));
for (const EN of [false, true]) test("3) ilk4 I/ı ve İ/i harflerine dokunmaz; durak kelime iki yazımda da düşer (" + (EN ? "en" : "tr") + ")", () => {
  const c = { EN }; vm.runInNewContext(DURAK + fn(KU, "ilk4"), c); const f = c.ilk4;
  for (const t of ["Instagram", "INSTAGRAM", "Isı", "ISI", "İstanbul", "İSTANBUL", "LinkedIn", "Influencer"]) assert.equal(f(t), t);
  assert.equal(f("Isı yalıtımı İstanbul'da *Instagram* reklamı"), "Isı yalıtımı İstanbul Instagram");
  assert.equal(f("İLE BİR THIS With İçin kampanya"), "kampanya", "büyük harfli durak kelime de düşer");
  assert.equal(f("5 adımda 2026 planı"), "adımda planı"); assert.equal(f(""), ""); assert.equal(f(null), "");
});

/* ---------- 4) CSS ---------- */
test("4a) \"Önizleme\" etiketi küçülmez ve satır atlamaz; uzun ölçü yazısı kesilmez, alt satıra geçer", () => {
  assert.ok(GC.includes("body[data-studyo=gorsel] .kr-sahne-ust:has(>.kr-buyut-d)>.kr-baslik{flex:none;white-space:nowrap}"));
  assert.ok(GC.includes("body[data-studyo=gorsel] .kr-sahne-ust:has(>.kr-buyut-d)>.kr-meta{margin-inline-start:auto;white-space:normal;text-align:end}"));
});
test("4b) \"Ne zaman?\" seçimi form dilimleriyle aynı çizgiyi taşır; odakta ortak halka, zorlanmış renkte sistem rengi kalır", () => {
  const s = "body[data-studyo=\"gorsel\"] #icerik .kr-panel>.kr-yayin .kr-yy-zaman .cip input:checked:not(:focus-visible)+label{box-shadow:var(--ck-sh-1),var(--ck-seg-ic),inset 0 -2px 0 var(--ink)}", i = GC.indexOf(s);
  assert.ok(i > 0); assert.ok(GC.slice(GC.lastIndexOf("\n}", i), i).includes("@media not (forced-colors:active){")); // dalga2a: aynı blokta sönük/başparmak renkleri de var
});
test("4c) temizlik: kullanılmayan .kr-aktar ve ezilen .st-bas payı geri gelmez; hiçbir sayfa ya da betik kr-aktar kullanmaz", () => {
  assert.ok(!/\.kr-aktar(?![\w-])/.test(GC)); assert.equal((GC.match(/main#icerik \.st-bas\{[^}]*padding/g) || []).length, 1);
  for (const f of ["gorsel.html", "en/visual.html", "assets/studyo-kurgu.js", "assets/studyo-kurgu-ek.js", "assets/kurgu-degis.js", "assets/studyo-medya.js", "assets/studyo-kabuk.js", "assets/studyo-kurgu-yayin.js"]) assert.ok(!/kr-aktar(?![\w-])/.test(oku(f)), f);
});

/* ---------- 5) sürüm ---------- */
test("5) ?v: KU f90, YY f48, GC f50; yükleyen her sayfada tek sürüm (TR + EN)", () => {
  const tek = (p, a, v) => assert.deepEqual([...new Set(oku(p).match(new RegExp("/assets/" + a.replace(/\./g, "\\.") + "\\?v=\\w+", "g")))], ["/assets/" + a + "?v=" + v], p + " " + a);
  for (const p of ["video.html", "gorsel.html", "en/video.html", "en/visual.html"]) tek(p, "studyo-kurgu.js", "f103");
  for (const p of ["video.html", "gorsel.html", "ai-video.html", "editor.html", "en/video.html", "en/visual.html", "en/ai-video.html", "en/editor.html"]) tek(p, "studyo-kurgu-yayin.js", "f55");
  for (const p of ["gorsel.html", "en/visual.html"]) tek(p, "studyo-gorsel.css", "f59");
});
