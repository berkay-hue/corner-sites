// node --test src/studyo-gk2ux3.test.mjs — 30.12 Görsel ve karusel gk2ux3: Yayınla kartı neyin gideceğini söyler.
// a) 1/2/10/12 slayt × Gönderi/Karusel/Hikâye × 4 oran: küçük resim sırasında parlak duran slayt sayısı = yüklenen dosya = işteki öğe
//    (tek kaynak SmcYayin._giden.say). Her engelde tam bir eylem; engelliyken sıra gizli ve hiçbir şey yüklenmez.
// b) Birden çok slaytta ilk çip Karusel, tek görselde Gönderi; Gönderi/Hikâye notu; TR + EN.
// c) Engel düğmesi işi çözer ("Oranı 4:5 yap", "Gönderi’yi seç", "Karusel’i bırak"). d) 25 MB sözü slaytı söyler, düğme oraya götürür.
// e) Tek görselde tekil söz ve numarasız dosya adı (YY, KD, KU). f) Hazırlanamazsa neden + Kod + Yeniden dene.
// g) Görsel'e özgü: Video kartında ve GENEL kipte yeni öğe yok. h) CSS ve ?v.
// Sahte DOM ve sahte ağ; gerçek AI/yayın çağrısı yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const YY = oku("assets/studyo-kurgu-yayin.js"), GC = oku("assets/studyo-gorsel.css"), KU = oku("assets/studyo-kurgu.js"), KD = oku("assets/kurgu-degis.js");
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
  dispatchEvent(ev) { (this.dinle[ev.type] || []).forEach((f) => f(ev)); return true; }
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
    if (yol === "/publish/jobs" && yontem === "GET") return cevap(200, { ok: true, platforms: ["instagram", "linkedin", "tiktok"], media_types: ["image", "video"], jobs: [], ...(senaryo.medya ? { media_upload: true } : {}) });
    if (yol === "/publish/media") return senaryo.medya503 ? cevap(503, { ok: false, error: "not_ready" }) : cevap(200, { ok: true, url: "https://m.test/" + istek.length + ".jpg" });
    if (yol === "/publish/jobs" && yontem === "POST") return cevap(200, { ok: true, job: { id: istek.length } });
    if (/\/publish\/jobs\/\d+\/(submit|approve)$/.test(yol)) return cevap(200, { ok: true });
    if (yol === "/app/profile") return cevap(200, { ok: true, user: { profile: { ai_etiket: "kapali" } } });
    return cevap(404, { ok: false, error: "not_found" });
  };
  return { fetch, istek };
}

/* ---------- kurulum: köprülü kip (Görsel / Video) ---------- */
function kopruKur({ dil = "tr", vid = false, n = 7, medya = false, medya503 = false, png = null, oran = "4:5", buyuk = 0, motor = true } = {}) {
  const d = belge(dil), en = dil === "en", T = (tr, e) => (en ? e : tr);
  const el = (t, c, m) => { const x = d.createElement(t); if (c) x.className = c; if (m != null) x.textContent = m; return x; };
  const kok = el("div", "st-kok"); d.body.appendChild(kok);
  const kr = el("div", "kr"), panel = el("div", "kr-panel"); kr.appendChild(panel); kok.appendChild(kr);
  const duy = [], indir = [], git = [];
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
    slug: () => "sepet", indir: (b, ad) => indir.push(ad), bekle: () => Promise.resolve(), sesTampon: () => null, sesCtx() {}, proje: () => ({}) };
  kopru.R.kareler = sahneler.map(() => { const b = el("button"); b.appendChild(el("canvas")); kr.appendChild(b); return b; });
  kopru.R.oranSel = el("select", "kr-oran-sec"); kopru.R.oranSel.value = oran;
  kopru.R.oranSel.addEventListener("change", () => { kopru.st.t.aspect = kopru.R.oranSel.value; if (kopru.gidenCiz) kopru.gidenCiz(); });
  if (!motor) delete kopru.M.exportAllPng;
  const { fetch, istek } = ag({ medya, medya503 });
  let jn = 0;
  const ilk = d.createElement; d.createElement = (t) => { const x = ilk(t); if (t === "canvas" && buyuk) x.toBlob = (cb, tur) => { const i = ++jn; setTimeout(() => cb({ size: i === buyuk ? 26 * 1024 * 1024 : 1000, type: tur }), 0); }; return x; };
  const ctx = { document: d, navigator: {}, location: { pathname: vid ? "/video" : "/gorsel" }, fetch, setTimeout, clearTimeout, Promise, URL, TextEncoder, console,
    Event: class { constructor(t, o) { this.type = t; Object.assign(this, o); } }, AbortController, btoa, crypto: globalThis.crypto,
    createImageBitmap: () => Promise.resolve({ width: 1080, height: 1350, close() {} }),
    sessionStorage: { getItem: (k) => (k === "smc-oturum" ? TOK : null) }, localStorage: { getItem: () => null },
    Studyo: { kurguKopru: kopru, durum: (m) => duy.push(m), kopyala() {}, dil: () => dil } };
  ctx.window = ctx;
  vm.runInNewContext(YY, ctx, { filename: "studyo-kurgu-yayin.js" });
  const kart = panel.querySelector(".kr-yayin");
  return { d, kart, duy, istek, indir, git, kopru };
}
/* GENEL kip (AI Video / Editör): window.SmcYayin.ac */
function genelKur({ dil = "tr", medya = false } = {}) {
  const d = belge(dil), duy = [];
  const { fetch, istek } = ag({ medya });
  const ctx = { document: d, navigator: {}, location: { pathname: "/ai-video" }, fetch, setTimeout, clearTimeout, Promise, URL, TextEncoder, console,
    Event: class { constructor(t, o) { this.type = t; Object.assign(this, o); } }, AbortController, btoa, crypto: globalThis.crypto,
    sessionStorage: { getItem: (k) => (k === "smc-oturum" ? TOK : null) }, localStorage: { getItem: () => null }, ckDuyur: (m) => duy.push(m) };
  ctx.window = ctx;
  vm.runInNewContext(YY, ctx, { filename: "studyo-kurgu-yayin.js" });
  const host = d.createElement("div"); d.body.appendChild(host);
  const r = ctx.SmcYayin.ac({ blob: { size: 5000, type: "video/mp4" }, mime: "video/mp4", sureSn: 12, caption: "Film", kok: host, kaynak: "aivideo" });
  return { d, kart: r.kok, duy, istek, api: ctx.SmcYayin };
}
const zaman = (k) => k.querySelector(".kr-yy-zaman");
const kanal = (k, ad) => k.querySelectorAll("input").find((i) => i.type === "checkbox" && i.value === ad);
function sec(k, ad, v) { const i = kanal(k, ad); i.checked = v; i.dispatchEvent({ type: "change", target: i }); }
function radyo(k, ad) { const l = k.querySelectorAll("input").filter((x) => x.type === "radio" && /zaman$/.test(x.name)); const i = l.find((x) => x.value === ad); l.forEach((x) => { x.checked = x === i; }); i.dispatchEvent({ type: "change", target: i }); }
const gonderD = (k) => k.querySelector(".kr-yy-gonder");
const cikti = (k) => k.querySelector(".kr-yy-cikti");
async function gonder(k) { gonderD(k).click(); for (let i = 0; i < 40; i++) { await bekle(2); if (cikti(k).textContent) break; } await bekle(5); }

const yalniz = (k, l) => { for (const x of ["ig_carousel", "ig_post", "ig_story"]) { const i = kanal(k, x); if (i.checked !== l.includes(x)) sec(k, x, l.includes(x)); } };
const engel = (k) => k.querySelector(".kr-yy-engel");
const giden = (k) => k.querySelector(".kr-yy-giden");
const not = (k) => { const p = k.querySelector(".kr-yy-oto-ip"); return p.hidden ? "" : p.textContent; };
const cipler = (k) => k.querySelectorAll(".cip").map((x) => x.textContent.trim());
const kucuk = (k) => k.querySelectorAll(".kr-yy-kucuk");
const isler = (l) => l.filter((x) => x.yol === "/publish/jobs" && x.yontem === "POST");
const yuk = (l) => l.filter((x) => x.yol === "/publish/media");

test("a) tablo: gösterilen slaytlar = yüklenen dosyalar = işteki öğeler; her engelde tam bir eylem", async () => {
  let satir = 0; const { say, engel: tur, ad: dosya } = genelKur().api._giden;
  for (const n of [1, 2, 10, 12]) for (const kn of ["ig_post", "ig_carousel", "ig_story"]) for (const oran of ["1:1", "4:5", "9:16", "16:9"]) {
    const ad = n + " × " + kn + " × " + oran; satir++;
    const { kart, istek } = kopruKur({ n, oran, medya: true }); await bekle(3);
    yalniz(kart, [kn]);
    const f = kn.slice(3), eng = (kn === "ig_carousel" && n < 2) || (oran === "9:16" && kn !== "ig_story");
    const bekl = eng ? 0 : kn === "ig_carousel" ? Math.min(n, 10) : 1;
    assert.equal(say(n, oran, [{ f }], false), bekl, ad); assert.equal(!!tur(n, oran, [{ f }]), eng, ad);
    assert.equal(engel(kart).hidden, !eng, "engel " + ad);
    assert.equal(giden(kart).hidden, eng, "sıra " + ad);
    if (eng) {
      assert.equal(engel(kart).querySelectorAll("button").length, 1, "tek eylem " + ad);
      assert.equal(not(kart), "", "aynı söz iki yerde yok " + ad);
      gonderD(kart).click(); await bekle(5);
      assert.equal(yuk(istek).length + isler(istek).length, 0, "engelliyken gitmez " + ad);
      continue;
    }
    const kl = kucuk(kart), parlak = kl.map((x) => !x.sinifVar("kr-yy-kucuk-yok"));
    assert.equal(kl.length, n, ad);
    assert.deepEqual(parlak, kl.map((_, i) => i < bekl), "parlak olanlar baştan " + ad);
    assert.equal(giden(kart).querySelector(".kr-yy-giden-soz").textContent, (n > 1 ? n + " slayt" : "1 görsel") + " · " + oran);
    await gonder(kart);
    assert.equal(yuk(istek).length, bekl, "yüklenen " + ad);
    const g = isler(istek), urller = yuk(istek).map((x) => "https://m.test/" + (istek.indexOf(x) + 1) + ".jpg"); assert.equal(g.length, 1, ad);
    if (kn === "ig_carousel") assert.deepEqual(g[0].govde.platform_opts.items, urller, "öğe " + ad);
    else assert.ok(!g[0].govde.platform_opts.items, ad);
    assert.equal(g[0].govde.media_url, urller[0], ad);
  }
  assert.equal(satir, 48);
  assert.equal(dosya("x", "01", 1), "smc-x.jpg"); assert.equal(dosya("x", "01", 2), "smc-x-01.jpg");
});

test("b1) çok slaytta ilk çip Karusel, tek görselde Gönderi; adlar aynı", async () => {
  const cok = kopruKur({ n: 7, medya: true }); await bekle(3);
  const c1 = cipler(cok.kart), i1 = c1.indexOf("Instagram Karusel"), p1 = c1.indexOf("Instagram Gönderi");
  assert.ok(i1 === 0 && p1 === 1, c1.join("|"));
  const tek = kopruKur({ n: 1, medya: true }); await bekle(3);
  const c2 = cipler(tek.kart); assert.ok(c2[0] === "Instagram Gönderi" && c2.includes("Instagram Karusel"), c2.join("|"));
});

test("b2) Gönderi/Hikâye: yalnız 1. slayt notu; karma seçimde hangi kanala gittiği; TR + EN", async () => {
  for (const [dil, m, km] of [["tr", "Yalnız 1. slayt gider. Hepsi için Instagram Karusel’i seç.", "Gönderi ve Hikâye’ye yalnız 1. slayt gider."],
    ["en", "Only slide 1 will be sent. To send them all, choose Instagram Carousel.", "Post and Story get slide 1 only."]]) {
    const { kart } = kopruKur({ dil, medya: true }); await bekle(3);
    for (const l of [["ig_post"], ["ig_story"], ["ig_post", "ig_story"]]) { yalniz(kart, l); assert.equal(not(kart), m, l.join()); }
    yalniz(kart, ["ig_carousel"]); assert.equal(not(kart), "");
    yalniz(kart, ["ig_carousel", "ig_post", "ig_story"]); assert.equal(not(kart), km);
  }
  const tek = kopruKur({ n: 1, medya: true }); await bekle(3); assert.equal(not(tek.kart), "", "tek görselde not yok");
});

test("b3) 10'dan çok slaytta not 'Hepsi' demez: Karusel ilk 10'u alır; TR + EN", async () => {
  for (const [dil, m] of [["tr", "Yalnız 1. slayt gider. İlk 10 slayt için Instagram Karusel’i seç."], ["en", "Only slide 1 will be sent. To send the first 10, choose Instagram Carousel."]]) {
    const { kart } = kopruKur({ dil, n: 12, medya: true }); await bekle(3); yalniz(kart, ["ig_post"]); assert.equal(not(kart), m);
  }
});

test("b4) taslak: hepsi iner, Gönderi/Hikâye'ye yalnız 1. slayt eklenir; erişilebilir adda da; TR + EN", async () => {
  const tr = (k) => "Hepsi iner. " + k + " yalnız 1. slaydı ekle.", en = (k) => "All slides download. Add only slide 1 to " + k + ".";
  for (const [dil, f, po, hi, iki] of [["tr", tr, "Gönderi’ye", "Hikâye’ye", "Gönderi ve Hikâye’ye"], ["en", en, "the post", "the story", "the post and the story"]]) {
    const { kart } = kopruKur({ dil }); await bekle(3);
    const ad = () => giden(kart).hepsi().map((x) => x.getAttribute && x.getAttribute("aria-label")).find(Boolean);
    for (const [l, k] of [[["ig_post"], po], [["ig_story"], hi], [["ig_carousel", "ig_post"], po], [["ig_carousel", "ig_post", "ig_story"], iki]]) {
      yalniz(kart, l); assert.equal(not(kart), f(k), l.join()); assert.ok(ad().endsWith(f(k)), ad());
    }
    yalniz(kart, ["ig_carousel"]); assert.equal(not(kart), "");
  }
  const t = kopruKur({ n: 1 }); await bekle(3); yalniz(t.kart, ["ig_post"]); assert.equal(not(t.kart), "", "tek görselde not yok");
});

test("b5) sıra odak çipteyken bekler, klavyeyle çıkınca yazılır; fareyle basmada (hedef yok) oynamaz", async () => {
  const { kart, d, kopru } = kopruKur({ n: 1, medya: true }); await bekle(3);
  const ks = kart.querySelector(".cip-sira"), ilk = () => ks.querySelectorAll(".cip")[0].textContent.trim();
  assert.equal(ilk(), "Instagram Gönderi");
  kanal(kart, "ig_post").focus(); kopru.st.sahneler.push({ metin: "2" }, { metin: "3" }); kopru.gidenCiz();
  assert.equal(ilk(), "Instagram Gönderi", "odak çipte");
  d.activeElement = null; ks.dispatchEvent({ type: "focusout", relatedTarget: null }); await bekle(5);
  assert.equal(ilk(), "Instagram Gönderi", "hedefsiz odak çıkışı");
  d.activeElement = gonderD(kart); ks.dispatchEvent({ type: "focusout", relatedTarget: gonderD(kart) }); await bekle(5);
  assert.equal(ilk(), "Instagram Karusel");
});

test("c) engel düğmesi işi çözer; kutu kapanır, sıra gelir", async () => {
  const a = kopruKur({ oran: "9:16", medya: true }); await bekle(3); yalniz(a.kart, ["ig_carousel"]);
  let b = engel(a.kart).querySelector("button"); assert.equal(b.textContent, "Oranı 4:5 yap"); b.click();
  assert.equal(a.kopru.st.t.aspect, "4:5"); assert.ok(engel(a.kart).hidden); assert.ok(!giden(a.kart).hidden);
  const t = kopruKur({ n: 1, medya: true }); await bekle(3); yalniz(t.kart, ["ig_carousel"]);
  b = engel(t.kart).querySelector("button"); assert.equal(b.textContent, "Gönderi’yi seç"); b.click();
  assert.ok(kanal(t.kart, "ig_post").checked && !kanal(t.kart, "ig_carousel").checked); assert.ok(engel(t.kart).hidden);
  yalniz(t.kart, ["ig_carousel", "ig_post"]); assert.equal(engel(t.kart).querySelector("button").textContent, "Karusel’i bırak");
  const e = kopruKur({ dil: "en", oran: "9:16", medya: true }); await bekle(3); yalniz(e.kart, ["ig_post"]);
  assert.equal(engel(e.kart).querySelector("button").textContent, "Set the ratio to 4:5");
});

test("c2) Yayınla'ya engelle basınca neden ikinci kez yazılmaz, odak kutudaki düğmede", async () => {
  const { kart, d } = kopruKur({ oran: "9:16", medya: true }); await bekle(3); yalniz(kart, ["ig_post"]);
  gonderD(kart).click(); await bekle(3);
  assert.equal(d.activeElement, engel(kart).querySelector("button"));
  assert.equal(kart.innerText.split("9:16 yalnız Hikâye için").length, 2, "neden bir kez");
});

test("d) 25 MB: hangi slayt olduğu ve oraya götüren tek düğme; hiçbir şey yüklenmez", async () => {
  for (const [dil, m, dm] of [["tr", "3. slayt 25 MB’tan büyük. Görselini değiştir ya da sadeleştir.", "3. slayta git"], ["en", "Slide 3 is larger than 25 MB. Change or simplify its image.", "Go to slide 3"]]) {
    const { kart, istek, git, d, kopru } = kopruKur({ dil, medya: true, buyuk: 3 }); await bekle(3); yalniz(kart, ["ig_carousel"]);
    await gonder(kart); const c = cikti(kart);
    assert.ok(c.textContent.includes(m), c.textContent); assert.equal(yuk(istek).length, 0);
    const b = c.querySelectorAll("button"); assert.deepEqual(b.map((x) => x.textContent), [dm]);
    b[0].click(); assert.deepEqual(git, [2]); assert.equal(d.activeElement, kopru.R.kareler[2]);
  }
  const p = kopruKur({ medya: true, buyuk: 3 }); await bekle(3); yalniz(p.kart, ["ig_post"]); await gonder(p.kart);
  assert.equal(yuk(p.istek).length, 1, "gitmeyecek 3. slayt Gönderi'yi engellemez");
});

test("d2) 25 MB kutusu: slayt silinince ya da oran değişince kapanır, değişiklik yoksa durur", async () => {
  for (const degis of [null, (k) => k.st.sahneler.splice(0, 1), (k) => { k.st.t.aspect = "1:1"; }]) {
    const { kart, kopru } = kopruKur({ medya: true, buyuk: 3 }); await bekle(3); yalniz(kart, ["ig_carousel"]);
    kopru.proje = () => ({ aspect: kopru.st.t.aspect, scenes: kopru.st.sahneler.map((s) => ({ text: s.metin })) });
    await gonder(kart); assert.ok(cikti(kart).querySelector(".kr-yy-slayt"));
    if (degis) degis(kopru);
    kopru.kok.dispatchEvent({ type: "change", target: kopru.kok }); await bekle(5);
    assert.equal(!!cikti(kart).querySelector(".kr-yy-slayt"), !degis);
    if (degis) assert.equal(cikti(kart).textContent, "");
    assert.ok(!gonderD(kart).hasAttribute("aria-disabled"));
  }
});

test("e) tek görsel: tekil söz, numarasız ad; çok slaytta eski ad", async () => {
  const t = kopruKur({ n: 1 }); await bekle(3); await gonder(t.kart);
  assert.deepEqual(t.indir, ["smc-sepet.jpg"]);
  assert.ok(t.duy.includes("Görsel hazırlanıyor…"), t.duy.join("|"));
  assert.doesNotMatch(t.kart.innerText, /görseller/i);
  const c = kopruKur({ n: 2 }); await bekle(3); await gonder(c.kart);
  assert.deepEqual(c.indir, ["smc-sepet-01.jpg", "smc-sepet-02.jpg"]); assert.ok(c.duy.includes("2 slayt hazırlanıyor…"));
  assert.match(KD, /function bizimTek\(n\)\{return tekMi\(\)\|\|\(!VID&&n===1\)\}/);
  assert.match(KU, /ad\+\(bl\.length>1\?'-'\+iki\(i\+1\):''\)\+'\.png'/);
});

test("f) hazırlanamazsa neden + Kod + Yeniden dene; tekil/çoğul; motor yoksa da", async () => {
  const bozuk = () => { throw new Error("png_fail"); };
  for (const [o, m] of [[{ n: 7 }, "Tarayıcın slaytları dosyaya çeviremedi."], [{ n: 1 }, "Tarayıcın görseli dosyaya çeviremedi."], [{ n: 1, dil: "en" }, "Your browser couldn’t turn it into a file."], [{ n: 7, motor: false }, "Tarayıcın slaytları dosyaya çeviremedi."]]) {
    const { kart, kopru } = kopruKur({ medya: true, ...o }); await bekle(3);
    if (o.motor !== false) kopru.M.exportAllPng = () => new Promise(() => bozuk());
    await gonder(kart); const c = cikti(kart), b = c.querySelectorAll("button");
    assert.ok(c.textContent.includes(m), c.textContent);
    assert.match(c.querySelector(".ck-durum__kod").textContent, o.motor === false ? /motor_yok/ : /png_fail/);
    assert.deepEqual(b.map((x) => x.textContent), [o.dil === "en" ? "Try again" : "Yeniden dene"]);
    assert.ok(!gonderD(kart).hasAttribute("aria-busy"));
  }
  assert.match(KU, /KE\.aktarHata\(bir\?T\('Görsel hazırlanamadı\.'/);
});

test("g) Video kartı ve GENEL kip: engel kutusu, küçük resim ve kanca yok", async () => {
  const v = kopruKur({ vid: true, medya: true }); await bekle(3);
  assert.equal(engel(v.kart), null); assert.equal(giden(v.kart), null); assert.equal(v.kopru.gidenCiz, undefined);
  const g = genelKur({ medya: true }); await bekle(3); assert.equal(engel(g.kart), null); assert.equal(giden(g.kart), null);
});

test("h) CSS yalnız Görsel'de: 40 px tek satır, gitmeyen soluk ve kesik; ?v", () => {
  const l = GC.split("\n").filter((x) => /kr-yy-(giden|kucuk|engel)/.test(x));
  assert.ok(l.length >= 8 && l.every((x) => x.startsWith('body[data-studyo="gorsel"]')));
  assert.match(GC, /\.kr-yy-giden-sira\{[^}]*flex-wrap:nowrap[^}]*height:40px;overflow:hidden/);
  assert.match(GC, /\.kr-yy-kucuk-yok\{border-style:dashed;opacity:\.35\}/);
  assert.match(GC, /\.kr-yy-engel \.kr-yy-duzelt\{min-height:var\(--dokunma\)\}/);
  assert.match(KU, /var gor=!!R\.serit\.offsetParent;if\(!gor&&!ctx\.gidenCiz\)return;/, "şerit gizliyken de kart çizilir");
  assert.match(KU, /'kurgu-degis\.js':'f27'/);
  for (const h of ["gorsel", "en/visual"]) { const t = oku(h + ".html"); for (const v of ["studyo-kurgu-yayin.js?v=f55", "studyo-kurgu.js?v=f100", "studyo-gorsel.css?v=f56"]) assert.ok(t.includes(v), h + " " + v); }
  for (const h of ["video", "ai-video", "editor", "en/video", "en/ai-video", "en/editor"]) assert.ok(oku(h + ".html").includes("studyo-kurgu-yayin.js?v=f55"), h);
});
