// node --test src/studyo-kvux11b.test.mjs — 26.12 Kısa video kvux11b [ortak-VID: YY + KS] (kvux11 PR "Sonraki iş").
// 1) Yayınla gönderimi (YY gonder) video kaydından önce ses kapısından geçer: KS.sesHazirMi(function(){gonder(true)}, gb, sesBekle, 'gonder',
//    sessizEtiket(s)). Seslendirme sürerken kayıt başlamaz; neden Yayın kartının ortak satırında ("Seslendirme sürüyor; bitince sesli
//    paylaşabilirsin.", iki düğmeye bağlı, bitince kalkar), S.durum ile duyurulur, kırmızı hata satırı yazılmaz; bazı sahneler sessizse kvux11
//    onayı: "Ses kartına git" / "Sessiz yayınla" (Planla → "Sessiz planla", taslak → "Sessiz ekle", yalnız hızlı paylaş → "Sessiz indir"; metnin
//    fiili de yola uyar); metin "{n} sahne sessiz paylaşılır." / hepsi sessizse "Video sessiz paylaşılır."; seslendirme başlamaz, hak metni yok.
// 2) Sonuç başlığındaki "Yeni taslak" kurguyu kaybettirmez (yalnız formu açar, konuyu seçer); yeni üretim yine uretOnay sorusundan geçer. Kod
//    değişmedi: bu dosya davranışı sabitler (kabuk ortak, tüm sayfalarda aynı).
// 3) Seslendirme sürerken "Yayın kuyruğunda aç" ve LinkedIn köprüsünün "LinkedIn gönderisine ekle"si (eylem satırı + sayfa başı şeridi) İndir
//    gibi pasif, neden aria-describedby; kvux9 nedenleriyle (biçim yok / kanal yok) tek satırda. Yayınla pasif olmaz (kapı söyler).
// İnceleme: sözler kendiliğinden bir şey olacağını düşündürmez ("bitince … -abilirsin").
// Dosyalar vm'de küçük sahte DOM ile çalışır (kvux9 / kvux11 deseni); gerçek AI/ağ yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const YY = oku("assets/studyo-kurgu-yayin.js");
const KSK = oku("assets/studyo-kurgu-ses.js");
const K = oku("assets/studyo-kabuk.js");
const KSU = oku("assets/kurgu-ses-ui.js");
const bekle = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const TOK = "a".repeat(43);
const T = (tr, en) => tr;
const TEN = (tr, en) => en;

/* ========== KS (studyo-kurgu-ses.js) harness: studyo-kvux11.test.mjs ksOrtam (ayrı kapsamda) ========== */
const KSH = (() => {
/* ---------- sahte DOM (kvux6 deseni + details/summary, dialog) ---------- */
class E {
  constructor(tag, doc, cls) { this.tagName = String(tag).toUpperCase(); this.doc = doc; this.className = cls || ""; this.cocuk = []; this.attrs = {}; this.hidden = false; this.parentNode = null; this.dinle = {}; this._t = ""; this.style = { setProperty() {} }; }
  get textContent() { return this._t + this.cocuk.map((c) => c.textContent).join(""); }
  set textContent(v) { this._t = String(v == null ? "" : v); this.cocuk = []; }
  get id() { return this.attrs.id || ""; }
  set id(v) { this.attrs.id = String(v); }
  get children() { return this.cocuk.filter((c) => c.tagName !== "#TEXT"); }
  get firstChild() { return this.cocuk[0] || null; }
  get nextSibling() { const p = this.parentNode; if (!p) return null; return p.cocuk[p.cocuk.indexOf(this) + 1] || null; }
  get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return x === this.doc.body; }
  get classList() { const e = this; return { add: (...c) => { for (const k of c) if (!e.sinifVar(k)) e.className = (e.className + " " + k).trim(); }, remove: (...c) => { e.className = e.className.split(/\s+/).filter((x) => !c.includes(x)).join(" "); }, toggle: (k, v) => { if (v === undefined ? !e.sinifVar(k) : v) e.classList.add(k); else e.classList.remove(k); }, contains: (k) => e.sinifVar(k) }; }
  sinifVar(k) { return this.className.split(/\s+/).includes(k); }
  appendChild(c) { if (c.parentNode) c.parentNode.cocuk = c.parentNode.cocuk.filter((x) => x !== c); c.parentNode = this; this.cocuk.push(c); return c; }
  insertBefore(c, ref) { if (!ref) return this.appendChild(c); if (c.parentNode) c.parentNode.cocuk = c.parentNode.cocuk.filter((x) => x !== c); c.parentNode = this; this.cocuk.splice(this.cocuk.indexOf(ref), 0, c); return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  click() { const ev = { target: this, preventDefault() {} }; (this.dinle.click || []).forEach((f) => f(ev)); return ev; }
  focus() { this.doc.activeElement = this; }
  scrollIntoView() { this.kaydi = (this.kaydi || 0) + 1; }
  contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; }
  hepsi() { return this.cocuk.flatMap((c) => [c, ...c.hepsi()]); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) {
    if (sel === "details" || sel === "summary") return this.hepsi().filter((e) => e.tagName === sel.toUpperCase());
    if (sel === "a:not([hidden])") return this.hepsi().filter((e) => e.tagName === "A" && !e.hidden);
    const bv = /^button\[value="(\w+)"\]$/.exec(sel); if (bv) return this.hepsi().filter((e) => e.tagName === "BUTTON" && e.attrs.value === bv[1]);
    const k = sel.replace(/^\./, ""); return this.hepsi().filter((e) => e.sinifVar(k));
  }
}
function belge() {
  const doc = { activeElement: null, hidden: false, dinle: {} };
  doc.body = new E("body", doc); doc.activeElement = doc.body;
  doc.createElement = (t) => new E(t, doc);
  doc.createTextNode = (t) => { const x = new E("#text", doc); x._t = String(t); return x; };
  doc.getElementById = (id) => doc.body.hepsi().find((e) => e.id === id) || null;
  doc.querySelector = () => null;
  doc.querySelectorAll = (sel) => (sel === "dialog.ck-modal" ? doc.body.hepsi().filter((e) => e.tagName === "DIALOG" && e.sinifVar("ck-modal")) : []);
  doc.addEventListener = (t, f) => { (doc.dinle[t] = doc.dinle[t] || []).push(f); };
  doc.removeEventListener = () => {};
  return doc;
}
const el = (doc) => (tag, cls, metin) => { const e = new E(tag, doc, cls); if (metin != null) e.textContent = metin; return e; };
const dugmeF = (doc) => (cls, ik, metin, etiket) => { const b = new E("button", doc, "btn " + cls); if (metin) b.appendChild(new E("span", doc)).textContent = metin; if (etiket) b.setAttribute("aria-label", etiket); return b; };
const pasif = (b, x) => { if (!b) return; if (x) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled"); };
const pasifMi = (b) => b.getAttribute("aria-disabled") === "true";
const dby = (b, id, on) => { if (!b || !id) return; const l = (b.getAttribute("aria-describedby") || "").split(/\s+/).filter((x) => x && x !== id); if (on) l.push(id); if (l.length) b.setAttribute("aria-describedby", l.join(" ")); else b.removeAttribute("aria-describedby"); };

/* ---------- KS (studyo-kurgu-ses.js) gerçek sesKartKur + sesYaz + sesHazirMi; ck dialogu sahte (returnValue ile) ---------- */
function ksOrtam({ en = false, sesAcik = true, hazir = 3, n = 5, kit = true, format = true } = {}) {
  const doc = belge(), K = { durum: [], dialog: [], ctxUyan: 0 };
  const st = { mesgul: false, iptal: null, ses: { acik: sesAcik, id: en ? "en-US-Kadin" : "tr-TR-Kadin", rid: "", ridSon: 0 }, sahneler: Array.from({ length: n }, (_, i) => ({ text: "s" + i, secs: 3 })) };
  const R = {};
  const eylem = doc.body.appendChild(new E("div", doc, "kr-eylem"));
  const videoB = eylem.appendChild(new E("button", doc, "btn kr-indir-d")); R.videoB = videoB; R.eylem = eylem;
  const ok = eylem.appendChild(new E("div", doc, "kr-oran-k")); R.oranSel = ok.appendChild(new E("select", doc, "kr-oran-sec"));
  const nedenP = (id, sonra, m, on) => { let p = doc.getElementById(id); if (!p) { if (!on || !sonra || !sonra.parentNode) return null; p = new E("p", doc, "ipucu st-neden"); p.id = id; sonra.parentNode.insertBefore(p, sonra.nextSibling); } if (p.textContent !== m) p.textContent = m; p.hidden = !on; return p; };
  const grup = (ad, baslik, ic) => { const g = new E("details", doc, "st-acilir kr-grup"); g.open = false; g.setAttribute("data-grup", ad); const s = g.appendChild(new E("summary", doc)); s.textContent = baslik; R["oz_" + ad] = s.appendChild(new E("span", doc, "st-ozet")); g.appendChild(ic); return g; };
  let cevap = null;
  const window = { Studyo: {} };
  if (kit) {
    window.ck = { onayla: () => Promise.resolve(false) };
    /* kit gibi: Vazgeç (iptal) ve Onayla (tamam) düğmeleri; zemin tıkı returnValue 'iptal' verir ama düğmeye basılmaz */
    window.ckOdak = { onayDialog: (o) => { K.dialog.push(o); const dl = doc.body.appendChild(new E("dialog", doc, "ck-modal")); dl.returnValue = "";
      const ib = dl.appendChild(new E("button", doc, "ck-btn ck-btn--ikincil")); ib.setAttribute("value", "iptal"); const tb = dl.appendChild(new E("button", doc, "ck-btn ck-btn--birincil")); tb.setAttribute("value", "tamam");
      return new Promise((r) => { cevap = (v) => { if (v === "iptal") ib.click(); if (v === "tamam") tb.click(); dl.returnValue = v === "zemin" ? "iptal" : v; r(v === "tamam"); }; }); } };
  }
  const ctx = { EN: en, MOD: "video", VID: true, T: en ? TEN : T, d: doc, el: el(doc), dugme: dugmeF(doc), ikon: () => new E("svg", doc), pasif, pasifMi, dby, nedenP, grup, ipucuVer() {}, guncelle() {}, bul: (l, id) => l.find((x) => x.id === id) || null,
    dk: (x) => String(x), girisYol: () => "/giris", hesapYolu: () => "/hesap", tekil: (i) => i + 1 + ". sahne", sesOlustur() { K.olustur = (K.olustur || 0) + 1; },
    S: { durum: (m) => K.durum.push(m), azHareket: () => true, hak: () => ({}) }, M: { audioContext: () => ({ state: "running" }), videoFormat: () => (format ? { ext: "mp4" } : null) },
    get st() { return st; }, get R() { return R; } };
  vm.runInNewContext(KSK, { window, Promise, setTimeout, clearTimeout, Date, Array, Object, JSON, String, Math });
  const ks = window.Studyo.kurguSes(ctx); ctx.KS = ks;
  ks.SES.durum = "acik";
  const kart = doc.body.appendChild(ks.sesKartKur()); R.sesGrup = kart;
  for (let i = 0; i < hazir; i++) ks.SES.tampon[st.ses.id + "|s" + i] = { duration: 2 };
  ks.sesYaz();
  return { ks, ctx, st, R, doc, K, videoB, cevap: (v) => cevap(v), window };
}
return { ksOrtam, pasifMi, pasif, E };
})();

/* ========== YY (studyo-kurgu-yayin.js) harness: studyo-kvux9.test.mjs kopruKur (+ KS) ========== */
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
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  dispatchEvent(ev) { (this.dinle[ev.type] || []).forEach((f) => f(ev)); return true; }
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
  d.dinle = {};
  d.addEventListener = (t, f) => { (d.dinle[t] = d.dinle[t] || []).push(f); };
  return d;
}

/* ---------- sahte ağ ---------- */
const LISTE = {
  medya: { platforms: ["instagram", "tiktok", "youtube", "linkedin"], media_upload: true },
  taslak: { platforms: ["instagram", "tiktok", "youtube", "linkedin"] },
  yok: { platforms: [] },
  pro: { platforms: ["instagram", "tiktok"], plan_required: true },
};
function ag(liste) {
  const istek = [];
  const cevap = (status, g) => Promise.resolve({ status, ok: status < 400, text: () => Promise.resolve(JSON.stringify(g)) });
  const fetch = (url, o = {}) => {
    const yol = String(url).replace("https://api.test", ""), yontem = o.method || "GET";
    istek.push({ yol, yontem });
    /* "hata": ilk liste okuması 500 (Tekrar dene yolu), sonrakiler medya listesi */
    if (yol === "/publish/jobs" && yontem === "GET" && liste === "hata" && !istek.some((x, i) => i < istek.length - 1 && x.yol === yol && x.yontem === "GET")) return cevap(500, { ok: false, error: "server" });
    if (yol === "/publish/jobs" && yontem === "GET" && liste === "hata") return cevap(200, { ok: true, media_types: ["image", "video"], jobs: [], ...LISTE.medya });
    if (yol === "/publish/jobs" && yontem === "GET") return cevap(200, { ok: true, media_types: ["image", "video"], jobs: [], ...LISTE[liste] });
    if (yol === "/publish/media") return cevap(200, { ok: true, url: "https://m.test/" + istek.length + ".mp4" });
    if (yol === "/publish/jobs" && yontem === "POST") return cevap(200, { ok: true, job: { id: istek.length } });
    if (/\/publish\/jobs\/\d+\/(submit|approve)$/.test(yol)) return cevap(200, { ok: true });
    if (yol === "/publish/tiktok/creator") return cevap(200, { ok: false, error: "not_connected" });
    if (yol === "/app/profile") return cevap(200, { ok: true, user: { profile: { ai_etiket: "ac" } } });
    return cevap(404, { ok: false, error: "not_found" });
  };
  return { fetch, istek };
}

/* ---------- kurulum: köprülü kip (Video / Görsel) ---------- */
function kopruKur({ dil = "tr", vid = true, liste = "medya", fmt = "mp4", aspect = null, ek = true, gizli = null, n = 5, KS = null } = {}) {
  const d = belge(dil), en = dil === "en", T = (tr, e) => (en ? e : tr);
  const el = (t, c, m) => { const x = d.createElement(t); if (c) x.className = c; if (m != null) x.textContent = m; return x; };
  const kok = el("div", "st-kok"); d.body.appendChild(kok);
  const kr = el("div", "kr"), panel = el("div", "kr-panel"); kr.appendChild(panel); kok.appendChild(kr);
  const duy = [], ekler = [], uretim = { n: 0 };
  const ikon = () => el("svg", "ikon");
  const dugme = (cls, ik, m) => { const b = el("button", "btn " + cls); b.type = "button"; if (ik) b.appendChild(ikon()); if (m) b.appendChild(el("span", null, m)); return b; };
  const sahneler = Array.from({ length: n }, (_, i) => ({ metin: "Sahne " + (i + 1) }));
  const KE = { mesgul() {}, ilerleYaz() {}, kayitBitti() {},
    hataMetni: (e) => (e && e.message === "video_unsupported" ? T("Bu tarayıcı video kaydını desteklemiyor; kareleri PNG olarak indirebilirsin.", "This browser can’t record video; you can still download frames as PNG.") : "x") };
  if (gizli !== null) KE.gizliIzle = () => ({ bitir: () => gizli });
  const kopru = { kok, VID: vid, d, EN: en, T, el, R: { kr, kayit: { hidden: true } },
    st: { sahneler, aciklama: en ? "Five steps." : "Beş adım.", t: { aspect: aspect || (vid ? "9:16" : "4:5") }, mesgul: false, toplam: 12 },
    M: { aspects: { "9:16": [1080, 1920], "1:1": [1080, 1080], "4:5": [1080, 1350], "16:9": [1920, 1080] },
      exportAllPng: () => Promise.resolve(sahneler.map(() => ({ size: 900, type: "image/png" }))), videoFormat: () => (fmt ? { ext: fmt } : null),
      exportVideo: () => { uretim.n++; return Promise.resolve({ blob: { size: 5000, type: "video/" + (fmt || "mp4") }, ext: fmt || "mp4" }); } },
    KE, DOGRULA: "doğrula", MESGUL_NEDEN: "meşgul", hesapYolu: () => "/hesap", girisYol: () => "/giris",
    ikon, dugme, pasif: (b, v) => { if (v) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled"); },
    pasifMi: (b) => b.getAttribute("aria-disabled") === "true", sureSoz: (s) => s + " sn", iki: (x) => (x < 10 ? "0" : "") + x,
    slug: () => "sepet", indir() {}, bekle: () => Promise.resolve(), sesTampon: () => null, sesCtx() {}, proje: () => ({}) };
  if (ek) kopru.ekKaydet = (k, tid) => { ekler.push({ k, tid }); return Promise.resolve("ek" + ekler.length); };
  if (KS) kopru.KS = KS; /* kvux11b: Stüdyo kurgusunun ses yardımcıları (sahte) */
  const { fetch, istek } = ag(liste);
  const location = { pathname: vid ? "/video" : "/gorsel", href: vid ? "/video" : "/gorsel" };
  const ctx = { document: d, navigator: {}, location, fetch, setTimeout, clearTimeout, Promise, URL, TextEncoder, console,
    Event: class { constructor(t) { this.type = t; } }, AbortController, btoa, crypto: globalThis.crypto, indexedDB: {},
    createImageBitmap: () => Promise.resolve({ width: 1080, height: 1350, close() {} }),
    sessionStorage: { getItem: (k) => (k === "smc-oturum" ? TOK : null) }, localStorage: { getItem: () => null },
    Studyo: { kurguKopru: kopru, durum: (m) => duy.push(m), kopyala() {}, dil: () => dil } };
  ctx.window = ctx;
  vm.runInNewContext(YY, ctx, { filename: "studyo-kurgu-yayin.js" });
  const kart = panel.querySelector(".kr-yayin");
  return { d, kart, duy, istek, ekler, uretim, location, kopru };
}
/* GENEL kip (AI Video / Editör): window.SmcYayin.ac */
function genelKur({ dil = "tr", liste = "medya" } = {}) {
  const d = belge(dil), duy = [];
  const { fetch, istek } = ag(liste);
  const ctx = { document: d, navigator: {}, location: { pathname: "/ai-video" }, fetch, setTimeout, clearTimeout, Promise, URL, TextEncoder, console,
    Event: class { constructor(t) { this.type = t; } }, AbortController, btoa, crypto: globalThis.crypto,
    sessionStorage: { getItem: (k) => (k === "smc-oturum" ? TOK : null) }, localStorage: { getItem: () => null }, ckDuyur: (m) => duy.push(m) };
  ctx.window = ctx;
  vm.runInNewContext(YY, ctx, { filename: "studyo-kurgu-yayin.js" });
  const host = d.createElement("div"); d.body.appendChild(host);
  const r = ctx.SmcYayin.ac({ blob: { size: 5000, type: "video/mp4" }, mime: "video/mp4", sureSn: 12, caption: "Film", kok: host, kaynak: "aivideo", aiEtiketi: true });
  return { d, kart: r.kok, duy, istek, SmcYayin: ctx.SmcYayin };
}
const giris = (k) => k.querySelector(".kr-yy-giris");
const kanal = (k, ad) => k.querySelectorAll("input").find((i) => i.type === "checkbox" && i.value === ad);
function sec(k, ad, v) { const i = kanal(k, ad); i.checked = v; i.dispatchEvent({ type: "change", target: i }); }
const gonderD = (k) => k.querySelector(".kr-yy-gonder");
const planlaD = (k) => k.querySelector(".kr-yy-planla");
const neden = (k) => k.querySelector(".kr-yy-neden");
const oranP = (k) => k.querySelector(".kr-yy-oran");
const cikti = (k) => k.querySelector(".kr-yy-cikti");
const dbyMetin = (d, b) => (b.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean).map((id) => (d.getElementById(id) || {}).textContent);
async function bitene(f, n = 60) { for (let i = 0; i < n; i++) { await bekle(2); if (f()) return true; } return false; }

/* ---------- ortak ---------- */
/* inceleme #1: sözler kendiliğinden bir şey olacağını düşündürmez ("bitince … -abilirsin"); gönder sözü Yayın kartının ortak satırında iki düğmeyi kapsar */
const GONDER_SURUYOR_TR = "Seslendirme sürüyor; bitince sesli paylaşabilirsin.";
const GONDER_SURUYOR_EN = "The voiceover is still being created; once it finishes, you can share the video with sound.";
const KUYRUK_SURUYOR_TR = "Seslendirme sürüyor; bitince kuyrukta sesli açabilirsin.";
const KUYRUK_SURUYOR_EN = "The voiceover is still being created; once it finishes, you can open the video in the queue with sound.";
const SURUYOR_TR = "Seslendirme sürüyor; bitince sesli iner.";
const SURUYOR_LI_TR = "Seslendirme sürüyor; bitince sesli indirip LinkedIn’e ekleyebilirsin.";
const SURUYOR_LI_EN = "The voiceover is still being created; once it finishes, you can download the video and attach it to LinkedIn with sound.";
const ESKI_SOZ = /bitince sesli paylaşılır|kuyruğa sesli gider|LinkedIn’e sesli eklenir|is shared with sound|goes to the queue with sound/;
const HAK_YOK = /\bhak\b|kredi|credit|TL|ücret/;
/* gerçek KS (ksOrtam) + YY kartı (kopruKur): Stüdyo Video sayfasının iki parçası birlikte */
async function ikili({ dil = "tr", hazir = 3, sesAcik = true, liste = "medya", fmt = "mp4", ek = true } = {}) {
  const o = KSH.ksOrtam({ en: dil === "en", hazir, sesAcik });
  const y = kopruKur({ dil, liste, fmt, ek, KS: o.ks });
  await bekle(5);
  return { o, y, gb: gonderD(y.kart), pb: planlaD(y.kart), hata: () => y.kart.querySelector(".kr-yy-hata") };
}

/* ---------- 1) Yayınla ses kapısı ---------- */
test("1a) Yayınla: 5 sahnenin 3'ü sesliyken kayıt başlamaz, kvux11 onayı — '4. ve 5. sahne sessiz paylaşılır.', 'Ses kartına git' / 'Sessiz yayınla'; Esc'te odak Yayınla'ya; hak metni yok", async () => {
  const { o, y, gb } = await ikili();
  gb.click(); await bekle(5);
  assert.equal(y.uretim.n, 0, "kayıt yok"); assert.ok(!y.istek.some((x) => x.yol === "/publish/media"), "yükleme yok");
  assert.equal(o.K.dialog.length, 1);
  const dg = o.K.dialog[0];
  assert.deepEqual({ b: dg.baslik, m: dg.metin, t: dg.tamam, i: dg.iptal }, { b: "Bazı sahnelerin sesi hazır değil", m: "4. ve 5. sahne sessiz paylaşılır.", t: "Ses kartına git", i: "Sessiz yayınla" });
  assert.equal(dg.donus[0], gb, "Esc / Vazgeç'te odak Yayınla'ya döner"); assert.ok(!dg.tehlike);
  for (const x of [dg.baslik, dg.metin, dg.tamam, dg.iptal]) assert.ok(!HAK_YOK.test(x), x);
  /* "Sessiz yayınla": aynı gönderim kayıtla sürer, yükleme ve kanal işi yapılır */
  o.cevap("iptal");
  assert.ok(await bitene(() => cikti(y.kart).textContent));
  assert.equal(y.uretim.n, 1); assert.ok(y.istek.some((x) => x.yol === "/publish/media")); assert.ok(y.istek.some((x) => x.yol === "/publish/jobs" && x.yontem === "POST"));
  assert.match(cikti(y.kart).textContent, /^Sırada: /);
});

test("1b) Yayınla: 'Ses kartına git' ses grubunu açar, kayıt yok, seslendirme başlamaz; Esc ve zemin tıkı hiçbir şey başlatmaz", async () => {
  const g = await ikili(); g.gb.click(); g.o.cevap("tamam"); await bekle(10);
  assert.equal(g.y.uretim.n, 0); assert.equal(g.o.R.sesGrup.querySelector("details").open, true); assert.equal(g.o.doc.activeElement, g.o.R.sesOlustur); assert.equal(g.o.K.olustur, undefined);
  const e = await ikili(); e.gb.click(); e.o.cevap(""); await bekle(10); assert.equal(e.y.uretim.n, 0); assert.equal(e.o.R.sesGrup.querySelector("details").open, false);
  const z = await ikili(); z.gb.click(); z.o.cevap("zemin"); await bekle(10); assert.equal(z.y.uretim.n, 0);
  /* soru açıkken ikinci tık ikinci soru açmaz */
  const c = await ikili(); c.gb.click(); c.gb.click(); assert.equal(c.o.K.dialog.length, 1);
});

test("1c) metinler: hepsi sessizse 'Video sessiz paylaşılır.' (başlık 'Bazı' demez); 3'ten fazla eksik sayıyla; en çok 3 numara; EN eşleri", async () => {
  const m = async (o) => { const x = await ikili(o); x.gb.click(); await bekle(2); return x.o.K.dialog[0]; };
  assert.deepEqual([(await m({ hazir: 0 })).baslik, (await m({ hazir: 0 })).metin], ["Sahnelerin sesi henüz hazır değil", "Video sessiz paylaşılır."]);
  assert.equal((await m({ hazir: 1 })).metin, "4 sahne sessiz paylaşılır.");
  assert.equal((await m({ hazir: 2 })).metin, "3., 4. ve 5. sahne sessiz paylaşılır.");
  assert.equal((await m({ hazir: 4 })).metin, "5. sahne sessiz paylaşılır.");
  const e = await m({ dil: "en" }); assert.deepEqual([e.baslik, e.metin, e.tamam, e.iptal], ["Some scenes don’t have audio yet", "Scenes 4 and 5 will be shared without sound.", "Go to the Voice card", "Publish anyway"]);
  const e0 = await m({ dil: "en", hazir: 0 }); assert.deepEqual([e0.baslik, e0.metin], ["None of the scenes have audio yet", "The video will be shared without sound."]);
  assert.equal((await m({ dil: "en", hazir: 1 })).metin, "4 scenes will be shared without sound.");
  assert.equal((await m({ dil: "en", hazir: 4 })).metin, "Scene 5 will be shared without sound.");
});

test("1d) ikincil düğme ve metnin fiili Yayınla'nın adına uyar: Planla → 'Sessiz planla' / 'sessiz planlanır', taslak → 'Sessiz ekle' / 'kuyruğa sessiz eklenir', yalnız hızlı paylaş → 'Sessiz indir' / 'sessiz iner'; TR + EN", async () => {
  const B = {
    tr: [["Sessiz planla", "4. ve 5. sahne sessiz planlanır.", "Video sessiz planlanır."], ["Sessiz ekle", "4. ve 5. sahne kuyruğa sessiz eklenir.", "Video kuyruğa sessiz eklenir."], ["Sessiz indir", "4. ve 5. sahne sessiz iner.", "Video sessiz iner."]],
    en: [["Schedule anyway", "Scenes 4 and 5 will be scheduled without sound.", "The video will be scheduled without sound."], ["Add anyway", "Scenes 4 and 5 will be added to the queue without sound.", "The video will be added to the queue without sound."], ["Download anyway", "Scenes 4 and 5 will download without sound.", "The video will download without sound."]]
  };
  for (const [dil, beklenen] of Object.entries(B)) {
    for (const hazir of [3, 0]) {
      const x = (b) => (hazir ? b[1] : b[2]);
      const p = await ikili({ dil, hazir }); const zp = p.y.kart.querySelectorAll("input").find((i) => i.type === "radio" && i.value === "plan");
      zp.checked = true; zp.dispatchEvent({ type: "change", target: zp }); p.gb.click(); await bekle(2);
      assert.deepEqual([p.o.K.dialog[0].iptal, p.o.K.dialog[0].metin], [beklenen[0][0], x(beklenen[0])], dil + " planla");
      const t = await ikili({ dil, hazir, liste: "taslak" }); t.gb.click(); await bekle(2);
      assert.deepEqual([t.o.K.dialog[0].iptal, t.o.K.dialog[0].metin], [beklenen[1][0], x(beklenen[1])], dil + " taslak");
      const h = await ikili({ dil, hazir }); sec(h.y.kart, "ig_reels", false); sec(h.y.kart, "linkedin", true); h.gb.click(); await bekle(2);
      assert.deepEqual([h.o.K.dialog[0].iptal, h.o.K.dialog[0].metin], [beklenen[2][0], x(beklenen[2])], dil + " hızlı paylaş");
    }
    for (const b of beklenen) for (const x of b) assert.ok(!HAK_YOK.test(x), x);
  }
  /* etiketYaz ile aynı sıra */
  assert.ok(YY.includes("return yalnizElle(s)?{iptal:T('Sessiz indir','Download anyway'),fiil:['sessiz iner','will download without sound']}"));
  assert.ok(YY.includes(":taslakMi()?{iptal:T('Sessiz ekle','Add anyway'),fiil:['kuyruğa sessiz eklenir','will be added to the queue without sound']}"));
  assert.ok(YY.includes(":zPlan.checked?{iptal:T('Sessiz planla','Schedule anyway'),fiil:['sessiz planlanır','will be scheduled without sound']}"));
  assert.ok(YY.includes(":T('Sessiz yayınla','Publish anyway');"));
  assert.ok(YY.includes("var m=yalnizElle(s)?(GORSEL?(gorselTek()?T('Görseli indir ve paylaş','Download and share image'):T('Görselleri indir ve paylaş','Download and share images')):T('Videoyu indir ve paylaş','Download and share video')):kalan&&s.length?T('Yalnız kalanları dene','Try only the remaining ones'):taslakMi()?T('Kuyruğa taslak ekle','Add draft to queue'):zPlan.checked?T('Planla','Schedule'):T('Yayınla','Publish');"));
});

test("1e) seslendirme sürerken Yayınla kayıt başlatmaz; kırmızı hata satırı yok, neden ortak satırda (iki düğmeye bağlı) ve S.durum ile duyurulur; bitince kalkar; Yayınla pasif olmaz", async () => {
  for (const [dil, m] of [["tr", GONDER_SURUYOR_TR], ["en", GONDER_SURUYOR_EN]]) {
    const { o, y, gb, pb, hata } = await ikili({ dil, hazir: 1 });
    o.ks.SES.iptal = { abort() {} }; o.ks.sesYaz();
    assert.equal(gb.getAttribute("aria-disabled"), null, "Yayınla açık");
    const d0 = y.duy.length; gb.click(); await bekle(5);
    assert.equal(y.uretim.n, 0); assert.equal(o.K.dialog.length, 0);
    assert.equal(hata().hidden, true, "bekleme hata değil: role=alert satırı yazılmaz"); assert.equal(hata().textContent, "");
    assert.equal(neden(y.kart).hidden, false); assert.equal(neden(y.kart).textContent, m, "tek söz, tekrar yok");
    assert.deepEqual(dbyMetin(y.d, gb), [m]); assert.deepEqual(dbyMetin(y.d, pb), [m]);
    assert.deepEqual(y.duy.slice(d0), [m], "S.durum ile bir kez");
    assert.ok(!HAK_YOK.test(m)); assert.ok(!ESKI_SOZ.test(m));
    o.ks.SES.iptal = null; o.ks.sesYaz();
    assert.equal(neden(y.kart).hidden, true, "bitince kalkar"); assert.equal(gb.getAttribute("aria-describedby"), null);
  }
  /* kuyruk düğmesi yoksa (IndexedDB yok: ortak satır yok) kvux11 yolu: neden hata satırında, bitince silinir; başka hata silinmez */
  const { o, y, gb, hata } = await ikili({ hazir: 1, ek: false }); assert.equal(planlaD(y.kart), null);
  o.ks.SES.iptal = {}; o.ks.sesYaz(); gb.click(); await bekle(2);
  assert.equal(y.uretim.n, 0); assert.equal(hata().hidden, false); assert.equal(hata().textContent, GONDER_SURUYOR_TR);
  o.ks.SES.iptal = null; o.ks.sesYaz(); assert.equal(hata().hidden, true);
  const b = await ikili({ hazir: 1, ek: false }); b.o.ks.SES.iptal = {}; b.o.ks.sesYaz(); b.gb.click(); await bekle(2);
  b.hata().textContent = "başka"; b.o.ks.SES.iptal = null; b.o.ks.sesYaz(); assert.equal(b.hata().textContent, "başka");
});

test("1f) sesler hazırsa / seslendirme kapalıysa soru yok, kayıt hemen; Görsel ve KS'siz köprü (AI Video / Editör) kapısız", async () => {
  const t = await ikili({ hazir: 5 }); t.gb.click(); await bekle(2); assert.equal(t.o.K.dialog.length, 0); assert.equal(t.y.uretim.n, 1);
  const k = await ikili({ sesAcik: false, hazir: 0 }); k.gb.click(); await bekle(2); assert.equal(k.o.K.dialog.length, 0); assert.equal(k.y.uretim.n, 1);
  const n = kopruKur({}); await bekle(5); gonderD(n.kart).click(); await bekle(2); assert.equal(n.uretim.n, 1, "KS yok: eski akış");
  /* kapı tüm denetimlerden sonra, kayıttan önce; Görsel kapıdan önce ayrılır */
  const g = YY.slice(YY.indexOf("  function gonder(gecti){"), YY.indexOf("  /* Yayın kuyruğunda aç: video"));
  const kap = "if(gecti!==true&&c.KS&&typeof c.KS.sesHazirMi==='function'&&!c.KS.sesHazirMi(function(){gonder(true)},gb,sesBekle,'gonder',sessizEtiket(s)))return;";
  assert.ok(g.includes(kap));
  assert.ok(g.indexOf("if(GORSEL){gonderGorsel(") < g.indexOf(kap));
  assert.ok(g.indexOf("hataYaz(T('YouTube için videonun çocuklara özel olup olmadığını seç.'") < g.indexOf(kap), "YouTube/TikTok denetimleri önce");
  assert.ok(g.indexOf(kap) < g.indexOf("var sesli=st0.sahneler.some("), "kayıttan önce");
  assert.ok(g.indexOf(kap) < g.indexOf("is=true;pasifYap(true)"));
  assert.ok(YY.includes("gb.addEventListener('click',function(){if(!c.pasifMi(gb))gonder()});"), "tık argümansız: kapı çalışır");
});

test("1g) KS kip 'gonder': sözler ve etiket; varsayılan 'Sessiz yayınla'; kvux11 yolları (indir / kuyruk / linkedin) aynı", async () => {
  const o = KSH.ksOrtam(); o.ks.sesHazirMi(() => {}, o.videoB, null, "gonder");
  assert.deepEqual([o.K.dialog[0].metin, o.K.dialog[0].iptal], ["4. ve 5. sahne sessiz paylaşılır.", "Sessiz yayınla"]);
  const e = KSH.ksOrtam({ en: true }); e.ks.sesHazirMi(() => {}, e.videoB, null, "gonder", "Schedule anyway"); assert.equal(e.K.dialog[0].iptal, "Schedule anyway");
  const b = KSH.ksOrtam(); b.ks.sesHazirMi(() => {}, b.videoB, null, "kuyruk", ""); assert.equal(b.K.dialog[0].iptal, "Sessiz aç", "boş etiket varsayılanı bozmaz");
  const i = KSH.ksOrtam(); i.ks.sesHazirMi(() => {}, i.videoB); assert.deepEqual([i.K.dialog[0].metin, i.K.dialog[0].iptal], ["4. ve 5. sahne sessiz iner.", "Sessiz indir"]);
  assert.equal(o.ks.sesNeden("gonder"), GONDER_SURUYOR_TR); assert.equal(o.ks.sesNeden("kuyruk"), KUYRUK_SURUYOR_TR); assert.equal(o.ks.sesNeden("yok"), SURUYOR_TR);
  assert.equal(e.ks.sesNeden("gonder"), GONDER_SURUYOR_EN);
});

/* ---------- 2) Yeni taslak ---------- */
function kes(src, bas) {
  const i = src.indexOf("\n" + bas); assert.ok(i >= 0, "bulunamadı: " + bas);
  const re = /\n(?=function |var |\/\*)/g; re.lastIndex = i + 1; const m = re.exec(src);
  return src.slice(i + 1, m ? m.index : src.length);
}
test("2) 'Yeni taslak' kurguyu kaybettirmez: yalnız formu açar (kompakt kipte çekmece) ve konuyu seçer; istek, kurgu kurulumu, temizlik yok; yeni üretim uretOnay'dan geçer (kabuk ortak)", () => {
  /* tek bağlama yeri: kabuk formKur; tüm sayfalarda aynı */
  const yer = K.match(/var yd=\$\('#yeni-taslak'\);[^\n]*/g); assert.equal(yer.length, 1);
  assert.equal(yer[0], "var yd=$('#yeni-taslak');if(yd)yd.addEventListener('click',function(){gecBekBitir();formAc(konu,yd);konu.select()});");
  /* formAc yan etkisiz: çekmece + details + odak; kurguyu yeniden kuran / temizleyen / istek atan çağrı yok */
  const fa = kes(K, "function formAc(");
  for (const y of ["yukle(", "uret(", "cfg.goster", "goster(", "temizle", "sonSil", "D.son=", "post("]) assert.ok(!fa.includes(y), y);
  const olay = []; const konu = { focus: (o) => olay.push(["odak", o]), closest: () => null, select() {} };
  const c = { VK: true, kip: "kompakt", cek: { acik: false }, konu, yukNotEl: null /* byux12a: neden satırı yalnız Blog kilidinde */, cekAc: (t) => olay.push(["cekAc", t]), alanGoster: (a) => assert.equal(a, konu) /* dalga2b: yalnız kaydırır */ };
  vm.createContext(c); vm.runInContext(fa + "\nthis.f=formAc;", c);
  c.f(konu, "yd"); assert.deepEqual(olay.map((x) => x[0]), ["cekAc", "odak"]);
  const c2 = { VK: false, kip: "tam", cek: { acik: false }, konu, yukNotEl: null, cekAc: () => olay.push(["cekAc2"]), alanGoster() {} }; vm.createContext(c2); vm.runInContext(fa + "\nthis.f=formAc;", c2);
  olay.length = 0; c2.f(konu, "yd"); assert.deepEqual(olay.map((x) => x[0]), ["odak"], "tam kipte yalnız odak");
  /* gecBekBitir yalnız Geçmiş "Geri al" bildirimini kapatır */
  assert.equal(kes(K, "function gecBekBitir(").trim(), "function gecBekBitir(){var b=gecBek;if(!b)return;gecBek=null;if(b.api&&b.api.kapat&&b.api.el&&b.api.el.isConnected)try{b.api.kapat()}catch(e){}}");
  /* sonraki gönderim uret() → uretOnay (kvux11 S.kurguKayip sorusu) */
  assert.ok(kes(K, "function uret(").includes("uretOnay(function(){yukle(q)});"));
  /* düğme Video / Görsel / LinkedIn / IG / Reels / Blog sonuç başlığında; hepsi kabuğu yükler */
  const html = []; const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } }; gez("");
  const yd = html.filter((p) => oku(p).includes('id="yeni-taslak"'));
  assert.ok(yd.length >= 4, String(yd.length));
  for (const p of yd) assert.ok(oku(p).includes("/assets/studyo-kabuk.js?v="), p);
});

/* ---------- 3) kuyruk + LinkedIn pasif ---------- */
test("3a) seslendirme sürerken 'Yayın kuyruğunda aç' pasif, neden iki düğmeyi kapsayan sözle (aria-describedby ikisinde); Yayınla açık; bitince açılır; TR + EN", async () => {
  for (const [dil, m] of [["tr", GONDER_SURUYOR_TR], ["en", GONDER_SURUYOR_EN]]) {
    const { o, y, gb, pb } = await ikili({ dil, hazir: 1 });
    assert.equal(pb.getAttribute("aria-disabled"), null); assert.equal(neden(y.kart).hidden, true);
    o.ks.SES.iptal = {}; o.ks.sesYaz();
    assert.equal(pb.getAttribute("aria-disabled"), "true");
    assert.deepEqual(dbyMetin(y.d, pb), [m]);
    assert.equal(neden(y.kart).hidden, false); assert.equal(neden(y.kart).textContent, m);
    assert.equal(gb.getAttribute("aria-disabled"), null); assert.deepEqual(dbyMetin(y.d, gb), [m], "Yayınla da aynı nedene bağlı (tıklanınca kayıt başlamaz)");
    const once = y.ekler.length; pb.click(); await bekle(5); assert.equal(y.ekler.length, once, "pasif tık kuyruğa götürmez");
    o.ks.SES.iptal = null; o.ks.sesYaz();
    assert.equal(pb.getAttribute("aria-disabled"), null); assert.equal(pb.getAttribute("aria-describedby"), null); assert.equal(neden(y.kart).hidden, true);
    assert.equal(gb.getAttribute("aria-describedby"), null);
  }
});

test("3b) kvux9 nedenleriyle tek satır: kanal yok + seslendirme → iki parça (önce önkoşul), Yayınla iki parçaya, kuyruk yalnız ses parçasına; biçim yok → tek söz iki düğmeye, ses sözü yok", async () => {
  const { o, y, gb, pb } = await ikili({ hazir: 1 });
  o.ks.SES.iptal = {}; o.ks.sesYaz(); sec(y.kart, "ig_reels", false);
  assert.equal(neden(y.kart).textContent, "Önce en az bir kanal seç. " + GONDER_SURUYOR_TR);
  assert.deepEqual(dbyMetin(y.d, gb), ["Önce en az bir kanal seç.", GONDER_SURUYOR_TR]); assert.deepEqual(dbyMetin(y.d, pb), [GONDER_SURUYOR_TR]);
  o.ks.SES.iptal = null; o.ks.sesYaz();
  assert.equal(neden(y.kart).textContent, "Önce en az bir kanal seç.", "ayraç da kalkar"); assert.equal(pb.getAttribute("aria-disabled"), null);
  assert.deepEqual(dbyMetin(y.d, gb), ["Önce en az bir kanal seç."]);
  const f = await ikili({ hazir: 1, fmt: null }); f.o.ks.SES.iptal = {}; f.o.ks.sesYaz();
  const fm = "Bu tarayıcı video kaydını desteklemiyor; kareleri PNG olarak indirebilirsin.";
  assert.equal(neden(f.y.kart).textContent, fm); assert.deepEqual(dbyMetin(f.y.d, f.pb), [fm]); assert.deepEqual(dbyMetin(f.y.d, f.gb), [fm]);
  f.o.ks.SES.iptal = null; f.o.ks.sesYaz(); assert.equal(f.pb.getAttribute("aria-disabled"), "true", "biçim yoksa pasif kalır");
});

test("3c) kart işi sürerken (is) seslendirme değişimi düğmeleri açmaz; kart DOM'dan çıkınca dinleyici düşer; Görsel'de dinleyici yok", async () => {
  const { o, y, gb, pb } = await ikili({ hazir: 5 });
  let coz; y.kopru.M.exportVideo = () => { y.uretim.n++; return new Promise((r) => { coz = r; }); };
  gb.click(); await bekle(2); assert.equal(y.uretim.n, 1); assert.equal(pb.getAttribute("aria-disabled"), "true");
  o.ks.SES.iptal = {}; o.ks.sesYaz(); o.ks.SES.iptal = null; o.ks.sesYaz();
  assert.equal(pb.getAttribute("aria-disabled"), "true", "iş sürerken pasif kalır"); assert.equal(gb.getAttribute("aria-disabled"), "true");
  coz({ blob: { size: 5000, type: "video/mp4" }, ext: "mp4" }); assert.ok(await bitene(() => cikti(y.kart).textContent)); await bekle(5);
  assert.equal(pb.getAttribute("aria-disabled"), null);
  /* kart kaldırıldı: sonraki değişimde dinleyici false döner, sonra çağrılmaz */
  const x = await ikili({ hazir: 1 }); let say = 0; x.o.ks.sesIzle(() => { say++; });
  x.y.kart.remove(); x.o.ks.SES.iptal = {}; x.o.ks.sesYaz(); x.o.ks.SES.iptal = null; x.o.ks.sesYaz();
  assert.equal(say, 2, "diğer dinleyici iki değişimde çağrılır");
  assert.ok(YY.includes("if(!GORSEL&&pb&&c.KS&&typeof c.KS.sesIzle==='function')c.KS.sesIzle(function(){if(!k.isConnected)return false;gonderDurum()});"));
});

test("3d) KS.sesIzle yalnız kilit değişince haber verir (her sesYaz'da değil); false dönen düşer; sesSuruyor Video'da SES.iptal", () => {
  const o = KSH.ksOrtam({ hazir: 1 }); let a = 0, b = 0;
  o.ks.sesIzle(() => { a++; }); o.ks.sesIzle(() => { b++; return false; });
  o.ks.sesYaz(); assert.deepEqual([a, b], [0, 0], "değişim yok");
  o.ks.SES.iptal = {}; o.ks.sesYaz(); o.ks.sesYaz(); assert.deepEqual([a, b], [1, 1]); assert.equal(o.ks.sesSuruyor(), true);
  o.ks.SES.iptal = null; o.ks.sesYaz(); assert.deepEqual([a, b], [2, 1], "false dönen düştü"); assert.equal(o.ks.sesSuruyor(), false);
  const f = () => { a += 10; }; o.ks.sesIzle(f); o.ks.sesIzle(f); o.ks.SES.iptal = {}; o.ks.sesYaz(); assert.equal(a, 13, "aynı dinleyici bir kez");
});

function liEkle(o, gizli = false) {
  const li = new KSH.E("button", o.doc, "btn btn-ana kr-li-ekle"); li.hidden = gizli; o.R.eylem.insertBefore(li, o.R.eylem.firstChild); return li;
}
/* sayfa başındaki köprü şeridi (studyo-kurgu.js liSerit: .kr-li-serit içinde ilk button = "LinkedIn gönderisine ekle") */
function liSerit(o) {
  const s = o.doc.body.insertBefore(new KSH.E("div", o.doc, "ck-uyari kr-li-serit"), o.doc.body.firstChild);
  const ey = s.appendChild(new KSH.E("div", o.doc, "ck-uyari__eylem")); const b = ey.appendChild(new KSH.E("button", o.doc, "btn btn-cizgi btn-kucuk"));
  ey.appendChild(new KSH.E("a", o.doc, "btn btn-metin btn-kucuk"));
  o.doc.querySelector = (sel) => (sel === ".kr-li-serit" ? s : null);
  s.querySelector = (sel) => (sel === "button" ? b : null);
  return b;
}
test("3e) LinkedIn köprüsü: seslendirme sürerken 'LinkedIn gönderisine ekle' de pasif; İndir ile tek neden satırı, birleşik söz; bitince açılır; TR + EN", () => {
  for (const [en, m] of [[false, SURUYOR_LI_TR], [true, SURUYOR_LI_EN]]) {
    const o = KSH.ksOrtam({ en, hazir: 1 }); const li = liEkle(o);
    o.ks.SES.iptal = {}; o.ks.sesYaz();
    const p = o.doc.getElementById("kr-video-ses-neden");
    assert.equal(p.textContent, m); assert.equal(p.hidden, false);
    assert.equal(KSH.pasifMi(li), true); assert.equal(li.getAttribute("aria-describedby"), "kr-video-ses-neden");
    assert.equal(KSH.pasifMi(o.videoB), true); assert.equal(o.videoB.getAttribute("aria-describedby"), "kr-video-ses-neden");
    assert.equal(o.doc.body.hepsi().filter((x) => x.id === "kr-video-ses-neden").length, 1, "tek satır");
    assert.ok(!HAK_YOK.test(m));
    o.ks.SES.iptal = null; o.ks.sesYaz();
    assert.equal(KSH.pasifMi(li), false); assert.equal(li.getAttribute("aria-describedby"), null); assert.equal(p.hidden, true);
  }
  /* köprü yoksa (ya da düğme gizliyse) kvux11 sözü aynen */
  const n = KSH.ksOrtam({ hazir: 1 }); n.ks.SES.iptal = {}; n.ks.sesYaz(); assert.equal(n.doc.getElementById("kr-video-ses-neden").textContent, SURUYOR_TR);
  const g = KSH.ksOrtam({ hazir: 1 }); const gl = liEkle(g, true); g.ks.SES.iptal = {}; g.ks.sesYaz();
  assert.equal(g.doc.getElementById("kr-video-ses-neden").textContent, SURUYOR_TR); assert.equal(KSH.pasifMi(gl), false);
  /* kayıt sürüyorsa (mesgul) kilit bitince pasif kalır; kilit kurulmadıysa dokunulmaz */
  const m = KSH.ksOrtam({ hazir: 1 }); const ml = liEkle(m); m.ks.SES.iptal = {}; m.ks.sesYaz(); m.st.mesgul = true; m.ks.SES.iptal = null; m.ks.sesYaz(); assert.equal(KSH.pasifMi(ml), true);
  const t = KSH.ksOrtam({ hazir: 1 }); const tl = liEkle(t); KSH.pasif(tl, true); t.ks.sesYaz(); assert.equal(KSH.pasifMi(tl), true);
  /* inceleme #3: şeritteki "LinkedIn gönderisine ekle" de aynı kilitle pasif + aynı nedene bağlı; bitince açılır (şerit düğmesi mesgulde de
     açık kalır: odağı ilerlemeyi gösteren asıl düğmeye taşır); köprü düğmesi gizliyse şerite dokunulmaz */
  for (const en of [false, true]) {
    const r = KSH.ksOrtam({ en, hazir: 1 }); liEkle(r); const sb = liSerit(r);
    r.ks.SES.iptal = {}; r.ks.sesYaz();
    assert.equal(KSH.pasifMi(sb), true); assert.equal(sb.getAttribute("aria-describedby"), "kr-video-ses-neden");
    assert.equal(r.doc.getElementById("kr-video-ses-neden").textContent, en ? SURUYOR_LI_EN : SURUYOR_LI_TR);
    r.ks.SES.iptal = null; r.ks.sesYaz();
    assert.equal(KSH.pasifMi(sb), false); assert.equal(sb.getAttribute("aria-describedby"), null);
  }
  const rm = KSH.ksOrtam({ hazir: 1 }); liEkle(rm); const rsb = liSerit(rm); rm.ks.SES.iptal = {}; rm.ks.sesYaz(); rm.st.mesgul = true; rm.ks.sesYaz();
  assert.equal(KSH.pasifMi(rsb), false, "kayıt sürerken şerit düğmesi açık (odak taşır)"); rm.st.mesgul = false; rm.ks.SES.iptal = null; rm.ks.sesYaz(); assert.equal(KSH.pasifMi(rsb), false);
  const rg = KSH.ksOrtam({ hazir: 1 }); liEkle(rg, true); const rgb = liSerit(rg); rg.ks.SES.iptal = {}; rg.ks.sesYaz(); assert.equal(KSH.pasifMi(rgb), false);
  /* seslendirme sürerken düğme sonradan eklenirse sonraki sesYaz'da kilitlenir */
  const s = KSH.ksOrtam({ hazir: 1 }); s.ks.SES.iptal = {}; s.ks.sesYaz(); const sl = liEkle(s); s.ks.sesYaz(); assert.equal(KSH.pasifMi(sl), true); assert.equal(s.doc.getElementById("kr-video-ses-neden").textContent, SURUYOR_LI_TR);
});

test("kaynak: CSP uyumu (innerHTML / satır içi stil / yerel onay yok); kurgu-ses-ui ücret yolu, hak metinleri ve sunucu değişmedi", () => {
  const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const s of [KSK, YY].map(yorumsuz)) assert.ok(!/innerHTML|confirm\(|alert\(/.test(s));
  assert.ok(!/\.style\.(?!setProperty)/.test(yorumsuz(KSK)));
  assert.ok(!KSU.includes("sesHazirMi")); assert.ok(KSU.includes("fetch(API_T+'/gen/tts',"));
  for (const m of ["T('Seslendir (1 hak)','Voice it (1 credit)')", "T('Yeniden seslendir (1 hak)','Voice again (1 credit)')", "T('1 hak kullanır','Uses 1 credit')"]) assert.ok(KSK.includes(m), m);
  for (const m of [GONDER_SURUYOR_TR, GONDER_SURUYOR_EN, KUYRUK_SURUYOR_TR, KUYRUK_SURUYOR_EN, SURUYOR_LI_TR, SURUYOR_LI_EN, "Sessiz yayınla", "Sessiz planla", "Sessiz ekle", "Publish anyway", "Schedule anyway"]) assert.ok(!HAK_YOK.test(m), m);
  /* inceleme #1: kendiliğinden olacakmış gibi söz kalmadı */
  for (const s of [KSK, YY]) assert.ok(!ESKI_SOZ.test(s), "eski söz");
  /* kvux11 kapıları korunur */
  assert.ok(YY.includes("!c.KS.sesHazirMi(function(){planla(true)},pb,sesEngel,'kuyruk'))return;"));
  assert.ok(YY.includes("function sesEngel(m){hataYaz(m);return function(){if(hata.textContent===m)hataYaz('')}}"));
  assert.ok(YY.includes("function sesBekle(m){gonderDurum();if(!nedenP.hidden&&nedenK.textContent===m){S.durum(m);return null}return sesEngel(m)}"));
});

/* ---------- ?v ---------- */
test("?v: studyo-kurgu-yayin.js f27 (Video, Görsel, AI Video, Editör; TR + EN), studyo-kurgu-ses.js f11 (Video + Görsel; TR + EN); eski yok", () => {
  const V = { "studyo-kurgu-yayin.js": ["f54", ["f48", "f47", "f46", "f45", "f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f33", "f32", "f31", "f30", "f29", "f28", "f27", "f26", "f25", "f24"]], "studyo-kurgu-ses.js": ["f21", ["f20", "f19", "f16", "f15", "f14", "f13", "f12", "f11", "f10", "f9", "f8"]] };
  const html = []; const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } }; gez("");
  const say = {};
  for (const p of html) {
    const h = oku(p);
    for (const [f, [y, es]] of Object.entries(V)) {
      const q = f.replace(/\./g, "\\.");
      for (const e of es) assert.equal((h.match(new RegExp(`/assets/${q}\\?v=${e}"`, "g")) || []).length, 0, `${p} ${f} eski ${e}`);
      const tum = (h.match(new RegExp(`/assets/${q}\\?v=`, "g")) || []).length, yeni = (h.match(new RegExp(`/assets/${q}\\?v=${y}"`, "g")) || []).length;
      assert.equal(tum, yeni, `${p} ${f}`); say[f] = (say[f] || 0) + yeni;
    }
  }
  assert.equal(say["studyo-kurgu-yayin.js"], 8); assert.equal(say["studyo-kurgu-ses.js"], 4);
});
