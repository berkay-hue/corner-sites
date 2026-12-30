// kv2ux5 · Yayınla kartı düzeni ve kanal durumları (studyo-kurgu-yayin.js + dört CSS kopyası, YALNIZ istemci):
// Otomatik paylaş → Ne zaman? → Hızlı paylaş; Yayınla önce, kuyruk metin düğmesi; liste hatası ve Pro metni çiplerin yerinde; "Hesap bağla"
// yalnız açık platform varken. Dosya vm'de küçük sahte DOM ile çalışır (kv2ux4 deseni). Gerçek AI/ağ/yayın yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const YY = oku("assets/studyo-kurgu-yayin.js");
const bekle = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const TOK = "a".repeat(43);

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
  contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; }
  scrollIntoView() { this.kaydi = (this.kaydi || 0) + 1; }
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
function ag(liste, sahne = {}) {
  const istek = [], isler = [];
  const cevap = (status, g) => Promise.resolve({ status, ok: status < 400, text: () => Promise.resolve(JSON.stringify(g)) });
  const fetch = (url, o = {}) => {
    const yol = String(url).replace("https://api.test", ""), yontem = o.method || "GET";
    const govde = typeof o.body === "string" ? JSON.parse(o.body) : null;
    istek.push({ yol, yontem, govde });
    const kopuk = () => Promise.reject(new TypeError("Failed to fetch"));
    /* "hata": ilk liste okuması 500 (Tekrar dene yolu), sonrakiler medya listesi */
    if (yol === "/publish/jobs" && yontem === "GET" && liste === "hata" && !istek.some((x, i) => i < istek.length - 1 && x.yol === yol && x.yontem === "GET")) return cevap(500, { ok: false, error: "server" });
    if (yol === "/publish/jobs" && yontem === "GET" && liste === "hata") return cevap(200, { ok: true, media_types: ["image", "video"], jobs: [], ...LISTE.medya });
    if (yol === "/publish/jobs" && yontem === "GET") return cevap(200, { ok: true, media_types: ["image", "video"], jobs: [], ...LISTE[liste] });
    if (yol === "/publish/media" && sahne.yukle && sahne.yukle.length) { const h = sahne.yukle.shift(); if (h && h.then) return h.then((x) => (x ? cevap(x[0], { ok: false, error: x[1] }) : cevap(200, { ok: true, url: "https://m.test/gec.mp4" }))); /* söz: cevap testin elinde */ if (h === "kopuk") return kopuk(); if (h) return cevap(h[0], { ok: false, error: h[1] }); }
    if (yol === "/publish/media") return cevap(200, { ok: true, url: "https://m.test/" + istek.length + ".mp4" });
    if (yol === "/publish/jobs" && yontem === "POST") {
      const eski = isler.find((x) => x.rid === govde.rid);
      if (eski) return cevap(200, { ok: true, dup: true, job: { id: eski.id, state: eski.state, run_at: eski.run_at } });
      const h = sahne.ac && sahne.ac[govde.platform] && sahne.ac[govde.platform].shift();
      if (h) return cevap(h[0], { ok: false, error: h[1] });
      const is = { id: isler.length + 1, rid: govde.rid, platform: govde.platform, state: "taslak", run_at: govde.run_at || null };
      isler.push(is);
      return cevap(200, { ok: true, job: { id: is.id, state: is.state, run_at: is.run_at } });
    }
    const m = /\/publish\/jobs\/(\d+)\/(submit|approve)$/.exec(yol);
    if (m) {
      const is = isler.find((x) => x.id === +m[1]), h = sahne[m[2]] && sahne[m[2]][is.platform] && sahne[m[2]][is.platform].shift();
      if (h && h !== "kopuk") return cevap(h[0], { ok: false, error: h[1] });
      const once = m[2] === "submit" ? "taslak" : "onay_bekliyor";
      if (is.state !== once) return cevap(409, { ok: false, error: "state" });
      is.state = m[2] === "submit" ? "onay_bekliyor" : "planlandi";
      return h === "kopuk" ? kopuk() : cevap(200, { ok: true }); /* "kopuk": sunucu işledi, cevap yolda kayboldu */
    }
    if (yol === "/publish/tiktok/creator" && sahne.tt && sahne.tt.length) { const h = sahne.tt.shift(); return cevap(h[0], { ok: false, error: h[1] }); }
    if (yol === "/publish/tiktok/creator") return cevap(200, { ok: false, error: "not_connected" });
    if (yol === "/app/profile") return cevap(200, { ok: true, user: { profile: { ai_etiket: "ac" } } });
    /* kv2ux5: bağlı hesaplar. sahne.bag: dizi | "hata"; verilmezse 404 (okunamadı) */
    if (yol === "/app/connections" && sahne.bagBekle) return sahne.bagBekle.then((l) => cevap(200, { ok: true, connections: l })); /* söz: cevap testin elinde */
    if (yol === "/app/connections" && Array.isArray(sahne.bag)) return cevap(200, { ok: true, connections: sahne.bag });
    return cevap(404, { ok: false, error: "not_found" });
  };
  return { fetch, istek, isler };
}

/* ---------- kurulum: köprülü kip (Video / Görsel) ---------- */
function kopruKur({ dil = "tr", vid = true, liste = "medya", fmt = "mp4", aspect = null, ek = true, gizli = null, n = 5, KS = null, sahne = {}, uret = null, blob = null, toplam = 12, kopya = true } = {}) {
  const d = belge(dil), en = dil === "en", T = (tr, e) => (en ? e : tr);
  const el = (t, c, m) => { const x = d.createElement(t); if (c) x.className = c; if (m != null) x.textContent = m; return x; };
  const kok = el("div", "st-kok"); d.body.appendChild(kok);
  const kr = el("div", "kr"), panel = el("div", "kr-panel"); kr.appendChild(panel); kok.appendChild(kr);
  const duy = [], ekler = [], inen = [], pano = [], uretim = { n: 0 };
  const ikon = () => el("svg", "ikon");
  const dugme = (cls, ik, m) => { const b = el("button", "btn " + cls); b.type = "button"; if (ik) b.appendChild(ikon()); if (m) b.appendChild(el("span", null, m)); return b; };
  const sahneler = Array.from({ length: n }, (_, i) => ({ metin: "Sahne " + (i + 1) }));
  const KE = { mesgul() {}, ilerleYaz() {}, kayitBitti() {},
    hataMetni: (e) => (e && e.message === "video_unsupported" ? T("Bu tarayıcı video kaydını desteklemiyor; kareleri PNG olarak indirebilirsin.", "This browser can’t record video; you can still download frames as PNG.") : "x") };
  if (gizli !== null) KE.gizliIzle = () => ({ bitir: () => gizli });
  const kopru = { kok, VID: vid, d, EN: en, T, el, R: { kr, kayit: { hidden: true } },
    st: { sahneler, aciklama: en ? "Five steps." : "Beş adım.", t: { aspect: aspect || (vid ? "9:16" : "4:5") }, mesgul: false, toplam },
    M: { aspects: { "9:16": [1080, 1920], "1:1": [1080, 1080], "4:5": [1080, 1350], "16:9": [1920, 1080] },
      exportAllPng: () => (uretim.n++, Promise.resolve(sahneler.map(() => ({ size: 900, type: "image/png" })))), videoFormat: () => (fmt ? { ext: fmt } : null),
      exportVideo: (p, o) => { uretim.n++; uretim.o = o; if (uret) return uret(o); return Promise.resolve({ blob: blob || { size: 5000, type: "video/" + (fmt || "mp4") }, ext: fmt || "mp4" }); } },
    KE, DOGRULA: "doğrula", MESGUL_NEDEN: "meşgul", hesapYolu: () => "/hesap", girisYol: () => "/giris",
    ikon, dugme, pasif: (b, v) => { if (v) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled"); },
    pasifMi: (b) => b.getAttribute("aria-disabled") === "true", sureSoz: (s) => s + " sn", iki: (x) => (x < 10 ? "0" : "") + x,
    slug: () => "sepet", indir: (b, ad) => inen.push({ b, ad }), bekle: () => Promise.resolve(), sesTampon: () => null, sesCtx() {}, proje: () => ({ aspect: kopru.st.t.aspect, metin: kopru.st.sahneler.map((x) => x.metin) }) };
  if (ek) kopru.ekKaydet = (k, tid) => { ekler.push({ k, tid }); return Promise.resolve("ek" + ekler.length); };
  if (KS) kopru.KS = KS; /* kvux11b: Stüdyo kurgusunun ses yardımcıları (sahte) */
  const { fetch, istek, isler } = ag(liste, sahne);
  const location = { pathname: vid ? "/video" : "/gorsel", href: vid ? "/video" : "/gorsel" };
  const ctx = { document: d, navigator: {}, location, fetch, setTimeout, clearTimeout, Promise, URL, TextEncoder, console,
    Event: class { constructor(t) { this.type = t; } }, AbortController, btoa, crypto: globalThis.crypto, indexedDB: {},
    createImageBitmap: () => Promise.resolve({ width: 1080, height: 1350, close() {} }),
    sessionStorage: { getItem: (k) => (k === "smc-oturum" ? TOK : null) }, localStorage: { getItem: () => null },
    Studyo: { kurguKopru: kopru, durum: (m) => duy.push(m), kopyala: (m, ok, red) => { pano.push(m); if (kopya) ok && ok(); else red && red(); }, dil: () => dil } };
  ctx.window = ctx;
  vm.runInNewContext(YY, ctx, { filename: "studyo-kurgu-yayin.js" });
  const kart = panel.querySelector(".kr-yayin");
  return { d, kart, duy, istek, isler, ekler, inen, pano, uretim, location, kopru, kok };
}
/* GENEL kip (AI Video / Editör): window.SmcYayin.ac */
function genelKur({ dil = "tr", liste = "medya", sahne = {} } = {}) {
  const d = belge(dil), duy = [];
  const { fetch, istek, isler } = ag(liste, sahne);
  const ctx = { document: d, navigator: {}, location: { pathname: "/ai-video" }, fetch, setTimeout, clearTimeout, Promise, URL, TextEncoder, console,
    Event: class { constructor(t) { this.type = t; } }, AbortController, btoa, crypto: globalThis.crypto,
    sessionStorage: { getItem: (k) => (k === "smc-oturum" ? TOK : null) }, localStorage: { getItem: () => null }, ckDuyur: (m) => duy.push(m) };
  ctx.window = ctx;
  vm.runInNewContext(YY, ctx, { filename: "studyo-kurgu-yayin.js" });
  const host = d.createElement("div"); d.body.appendChild(host);
  const r = ctx.SmcYayin.ac({ blob: { size: 5000, type: "video/mp4" }, mime: "video/mp4", sureSn: 12, caption: "Film", kok: host, kaynak: "aivideo", aiEtiketi: true });
  return { d, kart: r.kok, kapat: r.kapat, isler, duy, istek, SmcYayin: ctx.SmcYayin };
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

/* ---------- yardımcılar ---------- */
async function bitene(f, n = 60) { for (let i = 0; i < n; i++) { await bekle(2); if (f()) return true; } return false; }
const etiket = (b) => b.querySelector("span").textContent;
const eylem = (k) => k.querySelector(".kr-yy-eylem");
const ilerle = (k) => k.querySelector(".kr-yy-ilerle");
const adim = (k) => k.querySelector(".kr-yy-adim");
const kanalIstek = (istek, ad, bas = 0) => istek.slice(bas).filter((x) => x.yol === "/publish/jobs" && x.yontem === "POST" && x.govde.platform === ad).length;
const indirD = (k) => cikti(k).querySelector(".kr-yy-dosya");
const baskaD = (k) => cikti(k).querySelector(".kr-yy-baska");
const bosta = (o) => bitene(() => !gonderD(o.kart).hasAttribute("aria-busy"));
async function hazirKart(o, kanallar = ["ig_reels", "youtube"]) {
  assert.ok(await bitene(() => kanal(o.kart, "ig_reels") || kanal(o.kart, "ig_post")), "kanallar geldi");
  o.kart.querySelectorAll("input").filter((i) => i.type === "checkbox" && i.checked && kanal(o.kart, i.value) && /^(ig_|tiktok|youtube|linkedin)/.test(i.value)).forEach((i) => sec(o.kart, i.value, false));
  kanallar.forEach((k) => sec(o.kart, k, true));
  /* saplama DOM'unda .value boş gelmez: YouTube başlığı ve zorunlu "çocuklara özel mi" cevabı elle verilir */
  if (kanallar.includes("youtube")) {
    const yf = o.kart.querySelector(".kr-yy-yt"); yf.querySelectorAll("input").filter((i) => i.type === "text").forEach((i) => { i.value = "Başlık"; });
    const h = yf.querySelector(".kr-yy-yt-cocuk").querySelectorAll("input").pop(); h.checked = true; h.dispatchEvent({ type: "change", target: h });
  }
}
async function yayinla(o) { gonderD(o.kart).click(); await bosta(o); await bekle(4); }
const SUNUCU = [500, "server"];

/* kv2ux5: liste hatası çiplerin yerinde (.kr-yy-yer) */
const yer = (k) => k.querySelector(".kr-yy-yer");
const kutu = (k, c = cikti(k)) => { return { c, kod: c.querySelectorAll(".ck-durum__kod").map((x) => x.textContent), metin: c.querySelectorAll(".ck-uyari__metin").map((x) => x.textContent),
  eylem: c.querySelector(".ck-uyari__eylem") ? c.querySelector(".ck-uyari__eylem").cocuk : [] }; };
const cerceveli = (l) => l.filter((x) => x.sinifVar("btn-cizgi"));

const sinifli = (e) => e.cocuk.filter((x) => x.nodeType === 1);
const legend = (f) => f.querySelector("legend").textContent;
const hes = (k) => k.querySelector(".kr-yy-hesap");
const dby = (i) => (i.getAttribute("aria-describedby") || "").split(/\s+/);

/* ---------- 4.1 + 4.3) DOM sırası ---------- */
test("4.3) sıra: Otomatik paylaş → Ne zaman? → Hızlı paylaş, her biri kendi grubunda; TR + EN, Video + Görsel + GENEL", async () => {
  for (const [dil, a, z, h] of [["tr", "Otomatik paylaş", "Ne zaman?", "Hızlı paylaş"], ["en", "Auto-post", "When?", "Quick share"]])
    for (const o of [kopruKur({ dil }), kopruKur({ dil, vid: false }), genelKur({ dil })]) {
      assert.ok(await bitene(() => kanal(o.kart, "ig_reels") || kanal(o.kart, "ig_post")));
      const form = o.kart.querySelector(".kr-yy-form"), g = sinifli(form).filter((x) => x.tagName === "FIELDSET" && /kr-yy-(kanal|zaman)/.test(x.className));
      assert.deepEqual(g.map(legend), [a, z, h], dil);
      assert.ok(g[0].querySelectorAll("input").some((i) => /^ig_/.test(i.value)) && !g[0].querySelectorAll("input").some((i) => /_elle|^x$/.test(i.value)));
      assert.ok(g[2].sinifVar("kr-yy-kanal-hz") && g[2].querySelectorAll("input").length > 0);
      assert.equal(o.kart.querySelectorAll(".kr-yy-grup").length, 0, "grup başlığı artık legend");
      const eb = sinifli(form).findIndex((x) => x.sinifVar("kr-yy-eylem")); assert.ok(eb > sinifli(form).indexOf(g[2]), "eylemler son seçimden sonra");
    }
});

test("4.1) DOM'da Yayınla önce, kuyruk sonra; kuyruk metin düğmesi", async () => {
  for (const vid of [true, false]) {
    const o = kopruKur({ vid }); assert.ok(await bitene(() => kanal(o.kart, vid ? "ig_reels" : "ig_post")));
    const b = eylem(o.kart).querySelectorAll("button");
    assert.deepEqual(b, [gonderD(o.kart), planlaD(o.kart)]);
    assert.ok(planlaD(o.kart).sinifVar("btn-metin") && !planlaD(o.kart).sinifVar("btn-cizgi"));
    assert.equal(planlaD(o.kart).textContent, "Yayın kuyruğunda aç");
  }
});

/* ---------- 4.2) giriş + ipucu ---------- */
test("4.2) ipucu kısa ve cihaz bağımsız; yalnız hızlı kanal seçiliyken görünür", async () => {
  assert.ok(!/bilgisayarına|to your computer/.test(YY));
  for (const [dil, vid, m] of [["tr", true, "Video cihazına iner, açılan sayfada yüklersin."], ["en", true, "The video saves to your device; upload it on the page that opens."],
    ["tr", false, "Görseller cihazına iner, açılan sayfada yüklersin."], ["en", false, "The images save to your device; upload them on the page that opens."]]) {
    const o = kopruKur({ dil, vid }); await hazirKart(o, [vid ? "ig_reels" : "ig_post"]);
    const ip = o.kart.querySelector(".kr-yy-elle-ip"), hz = o.kart.querySelector(".kr-yy-kanal-hz");
    hz.querySelectorAll("input").filter((i) => i.checked).forEach((i) => sec(o.kart, i.value, false));
    assert.ok(hz.contains(ip)); assert.equal(ip.hidden, true, "hızlı kanal yokken ipucu yok");
    const i = hz.querySelectorAll("input")[0]; sec(o.kart, i.value, true);
    assert.equal(ip.hidden, false); assert.equal(ip.textContent, m);
  }
});

/* ---------- 2.4) liste hatası çiplerin yerinde ---------- */
test("2.4) liste hatası otomatik grubunda, sonuç alanı boş; bir kez duyurulur; yeniden denemede odak kaybolmaz", async () => {
  for (const [dil, m] of [["tr", "Kanalların yüklenemedi."], ["en", "Your channels could not be loaded."]]) {
    const o = kopruKur({ dil, liste: "hata" }); assert.ok(await bitene(() => !yer(o.kart).hidden));
    const y = yer(o.kart), x = kutu(o.kart, y), kf = o.kart.querySelector(".kr-yy-kanal");
    assert.ok(kf.contains(y) && !kf.sinifVar("kr-yy-kanal-hz"));
    assert.ok(sinifli(kf).indexOf(y) > 0 && y.sinifVar("ck-uyari"));
    assert.equal(x.metin[0], m); assert.deepEqual(x.eylem.map((b) => b.textContent), [dil === "tr" ? "Yeniden dene" : "Try again"]);
    assert.ok(!cikti(o.kart).sinifVar("ck-uyari") && !cikti(o.kart).textContent, "hata iki yerde yazmaz");
    assert.equal(y.hasAttribute("role") || y.hasAttribute("aria-live"), false, "kartta tek canlı bölge");
    assert.equal(o.duy.filter((t) => t.startsWith(m)).length, 1);
    assert.equal(o.kart.querySelector(".kr-yy-bos").hidden, true);
    x.eylem[0].focus(); x.eylem[0].click();
    assert.ok(await bitene(() => y.hidden && kanal(o.kart, "ig_reels"))); await bekle(4);
    assert.ok(o.d.activeElement.isConnected && o.kart.contains(o.d.activeElement));
  }
});

/* ---------- 3.2) Pro metni ---------- */
test("3.2) Pro metni çiplerin altında, metin aynen; kapalı çipler nedeni okur; gönderince ikinci kutu açılmaz", async () => {
  for (const [dil, ad] of [["tr", "Pro’ya geç"], ["en", "Upgrade to Pro"]]) {
    const o = kopruKur({ dil, liste: "pro" }); assert.ok(await bitene(() => !yer(o.kart).hidden));
    const x = kutu(o.kart, yer(o.kart)), ham = /plan_required:T\('([^']*)','([^']*)'\)/.exec(YY);
    assert.equal(x.metin[0], ham[dil === "tr" ? 1 : 2]); assert.equal(x.eylem[0].textContent, ad);
    assert.ok(x.eylem[0].sinifVar("btn") && x.eylem[0].sinifVar("kr-yy-bag"));
    const ig = kanal(o.kart, "ig_reels"); assert.equal(ig.disabled, true);
    assert.ok(dby(ig).some((id) => { const p = o.d.getElementById(id); return p && p.textContent === x.metin[0]; }));
    assert.equal(hes(o.kart).hidden, true, "Pro gerekliyken 'Hesap bağla' çıkmaz");
    assert.ok(!cikti(o.kart).textContent);
  }
});

/* ---------- dalga1c: açık kanal yokken Bağlı hesaplar ---------- */
test("dalga1c 6) açık kanal yok: metin aynen, ardında eylemiyle Bağlı hesaplar bağlantısı (tek); kanal varken, liste okunamadığında ve AI Video/Editör kartında yok (TR + EN)", async () => {
  const bos = (k) => k.querySelectorAll("p").find((p) => /açık kanal yok|no open channel/.test(p.textContent)), bag = (p) => p.querySelectorAll("a");
  for (const [dil, m, ad] of [["tr", "Bu hesapta otomatik video paylaşımı için açık kanal yok; hızlı paylaşı kullanabilirsin. Hesaplarını gör:", "Bağlı hesaplar"], ["en", "There is no open channel for automatic video posting on this account; you can use quick share. See your accounts:", "Connected accounts"]]) {
    const o = kopruKur({ dil, liste: "yok" }); assert.ok(await bitene(() => { const p = bos(o.kart); return p && !p.hidden; }));
    const p = bos(o.kart), a = bag(p); assert.equal(p.textContent, m + " " + ad + "."); assert.equal(a.length, 1); assert.match(a[0].href, /baglantilar|hesap/);
    assert.ok(hes(o.kart).hidden, "'Hesap bağla' ile çift yönlendirme yok");
    const g = genelKur({ dil, liste: "yok" }); await bekle(30); const q = bos(g.kart); if (q) assert.equal(bag(q).length, 0, "AI Video / Editör kartı değişmez");
  }
  const h = kopruKur({ liste: "hata" }); assert.ok(await bitene(() => !yer(h.kart).hidden)); assert.ok(!h.kart.querySelectorAll("a").some((a) => a.textContent === "Bağlı hesaplar" && !a.parentNode.hidden));
  const v = kopruKur({}); assert.ok(await bitene(() => kanal(v.kart, "ig_reels"))); assert.ok(!v.kart.querySelectorAll("a").some((a) => a.textContent === "Bağlı hesaplar" && !a.parentNode.hidden));
});

/* ---------- 3.1) Hesap bağla ---------- */
test("3.1) açık platform var, bağlı hesap yok: 'Hesap bağla' gönderim beklemeden; TR + EN, Video + Görsel", async () => {
  for (const [dil, m, ad] of [["tr", "Otomatik paylaşım için bağlı hesabın yok. ", "Hesap bağla"], ["en", "You have no connected account for auto-posting. ", "Connect account"]])
    for (const vid of [true, false]) {
      const o = kopruKur({ dil, vid, sahne: { bag: [] } }); assert.ok(await bitene(() => !hes(o.kart).hidden));
      assert.equal(hes(o.kart).textContent, m + ad); const a = hes(o.kart).querySelector("a"); assert.ok(a && a.href);
      assert.ok(dby(kanal(o.kart, vid ? "ig_reels" : "ig_post")).includes(hes(o.kart).id));
      assert.equal(o.istek.filter((x) => x.yol === "/app/connections").length, 1);
    }
});

test("3.1) satır yalnız gerçekten hesap yokken: bağlı, yenilenmesi gereken, okunamayan ve kapalı platformda çıkmaz", async () => {
  const say = async (o) => { assert.ok(await bitene(() => o.kart.querySelector(".kr-yy-bekle") == null || !gonderD(o.kart).hidden)); await bekle(30); return hes(o.kart).hidden; };
  assert.equal(await say(kopruKur({ sahne: { bag: [{ platform: "instagram", status: "connected" }] } })), true, "bağlı");
  /* dalga3e: denetim kanal bazında; hesabı yenilenecek kanal seçiliyken bakılır */
  const y = kopruKur({ sahne: { bag: [{ platform: "tiktok", status: "error" }] } }); assert.ok(await bitene(() => kanal(y.kart, "tiktok")));
  sec(y.kart, "tiktok", true); sec(y.kart, "ig_reels", false); assert.equal(await say(y), true, "yenilenmeli ≠ yok");
  assert.equal(await say(kopruKur({})), true, "okunamadı → iddia yok");
  assert.equal(await say(kopruKur({ liste: "yok", sahne: { bag: [] } })), true, "açık platform yok → bağlansa da paylaşamaz");
  assert.equal(await say(kopruKur({ sahne: { bag: [{ platform: "instagram", status: "revoked" }] } })), false, "bağlantısı kesilmiş = yok");
  assert.equal(await say(kopruKur({ sahne: { bag: [{ platform: "facebook", status: "connected" }] } })), false, "başka platform sayılmaz");
  const g = genelKur({ sahne: { bag: [] } }); assert.equal(await say(g), true, "AI Video ve Editör kendi satırını yazar");
  assert.equal(g.istek.filter((x) => x.yol === "/app/connections").length, 0);
});

test("3.1) hesap başka sekmede bağlanınca satır dönüşte kalkar; odak kaybolmaz", async () => {
  const sahne = { bag: [] }, o = kopruKur({ sahne }); assert.ok(await bitene(() => !hes(o.kart).hidden));
  hes(o.kart).querySelector("a").focus(); sahne.bag = [{ platform: "instagram", status: "connected" }];
  o.d.visibilityState = "visible"; o.d.dinle.visibilitychange.forEach((f) => f());
  assert.ok(await bitene(() => hes(o.kart).hidden)); assert.equal(o.d.activeElement.tagName, "INPUT");
  assert.ok(!dby(kanal(o.kart, "ig_reels")).includes(hes(o.kart).id));
});

/* ---------- inceleme ---------- */
test("inceleme 1) Pro nedeni bir kez duyurulur (kutu artık canlı bölgede değil); Video + Görsel + GENEL, TR + EN", async () => {
  for (const dil of ["tr", "en"]) for (const o of [kopruKur({ dil, liste: "pro" }), kopruKur({ dil, vid: false, liste: "pro" }), genelKur({ dil, liste: "pro" })]) {
    assert.ok(await bitene(() => !yer(o.kart).hidden)); await bekle(4);
    const m = kutu(o.kart, yer(o.kart)).metin[0]; assert.equal(o.duy.filter((t) => t === m).length, 1, dil);
  }
});

test("inceleme 2) sekmeye art arda dönünce geç gelen eski 'hesap yok' cevabı yeni 'bağlı' cevabını ezmez", async () => {
  const sahne = { bag: [] }, o = kopruKur({ sahne }); assert.ok(await bitene(() => !hes(o.kart).hidden));
  const don = () => o.d.dinle.visibilitychange.forEach((f) => f()); o.d.visibilityState = "visible";
  let eski; sahne.bagBekle = new Promise((r) => { eski = r; }); don();
  sahne.bagBekle = null; sahne.bag = [{ platform: "instagram", status: "connected" }]; don();
  assert.ok(await bitene(() => hes(o.kart).hidden));
  eski([]); await bekle(20); assert.equal(hes(o.kart).hidden, true);
  assert.ok(!dby(kanal(o.kart, "ig_reels")).includes(hes(o.kart).id));
});

test("inceleme 3) bağlı hesap yokken giriş 'otomatik paylaş' demez; hesap bağlanınca giriş geri gelir", async () => {
  for (const dil of ["tr", "en"]) {
    const sahne = { bag: [] }, o = kopruKur({ dil, sahne }); assert.ok(await bitene(() => !hes(o.kart).hidden));
    assert.equal(giris(o.kart).hidden, true); assert.equal(giris(o.kart).textContent, "");
    sec(o.kart, "tiktok", true); assert.equal(giris(o.kart).hidden, true, "seçim değişince de geri gelmez");
    sec(o.kart, "tiktok", false); /* dalga3e: hesapsız TikTok seçili kalsa satır onu adıyla söylerdi */
    sahne.bag = [{ platform: "instagram", status: "connected" }]; o.d.visibilityState = "visible"; o.d.dinle.visibilitychange.forEach((f) => f());
    assert.ok(await bitene(() => hes(o.kart).hidden)); assert.equal(giris(o.kart).hidden, false); assert.match(giris(o.kart).textContent, dil === "tr" ? /otomatik paylaş/ : /automatically/);
  }
});

test("inceleme 5) 'Yeniden dene': beklerken odak bekleme satırında, sonra ilk kanalda ve düzeldiği duyurulur", async () => {
  for (const [dil, m] of [["tr", "Kanalların yüklendi."], ["en", "Your channels are loaded."]]) {
    const o = kopruKur({ dil, liste: "hata" }); assert.ok(await bitene(() => !yer(o.kart).hidden));
    assert.equal(o.duy.includes(m), false);
    const b = kutu(o.kart, yer(o.kart)).eylem[0], bk = o.kart.querySelector(".kr-yy-yukleniyor"); b.focus(); b.click();
    assert.ok(o.d.activeElement === bk && bk.tabIndex === -1, "beklerken odak satırda");
    assert.ok(await bitene(() => yer(o.kart).hidden)); await bekle(4);
    assert.ok(o.d.activeElement === o.kart.querySelectorAll("input").find((i) => i.type === "checkbox" && !i.disabled), "ilk kanal"); assert.equal(o.duy.filter((t) => t === m).length, 1);
  }
  const o = kopruKur({}); assert.ok(await bitene(() => kanal(o.kart, "ig_reels"))); await bekle(4);
  assert.equal(o.duy.includes("Kanalların yüklendi."), false, "ilk açılışta duyuru yok");
});

test("inceleme 6) WebM: kapalı Instagram çipleri nedeni okur, diğerleri okumaz", async () => {
  const o = kopruKur({ fmt: "webm" }); assert.ok(await bitene(() => kanal(o.kart, "ig_reels")));
  const w = o.kart.querySelector(".kr-yy-webm"); assert.equal(w.hidden, false); assert.ok(w.id);
  const ig = o.kart.querySelectorAll("input").filter((i) => /^ig_/.test(i.value)); assert.ok(ig.length);
  for (const i of ig) { assert.equal(i.disabled, true); assert.ok(dby(i).includes(w.id), i.value); }
  assert.ok(!dby(kanal(o.kart, "youtube")).includes(w.id));
});

/* ---------- CSS: dört kopya ---------- */
const sade = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const CSS = ["studyo-video.css", "studyo-gorsel.css", "aivideo.css", "editor.css"].map((f) => [f, sade(oku("assets/" + f))]);
/* girintisiz kural listesi: [seçiciler, gövde, sıra] */
const kural = (c) => [...c.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m, i) => ({ s: m[1].trim(), g: m[2], i }));
const KU = (c, son, g) => kural(c).filter((r) => r.s.split(",").some((x) => x.trim().endsWith(son)) && r.g.includes(g));

test("4.1 + B1) dört CSS'te Yayınla ve hızlı paylaşın asıl eylemi nötr dolgulu; pasif kuralı dolguyu ezer; forced-colors'ta da dolu", () => {
  for (const [f, c] of CSS) for (const son of [".btn.kr-yy-gonder", ".kr-yy-hizli .btn.kr-yy-ac.btn-ink"]) {
    const d = KU(c, son, "background:var(--eylem)"); assert.equal(d.length, 1, f + son);
    assert.match(d[0].g, /border-color:var\(--eylem\);color:var\(--eylem-ink\)/);
    assert.equal(KU(c, son + ":hover", "var(--eylem-hover)").length, 1, f + son + " hover");
    const fc = kural(c).filter((r) => r.s.includes(son) && r.g.includes("background:ButtonText")); assert.equal(fc.length, 1, f + son + " forced");
    assert.match(fc[0].g, /forced-color-adjust:none/); assert.match(fc[0].g, /color:ButtonFace/);
  }
  for (const [f, c] of CSS) {
    const h = KU(c, ".btn.kr-yy-gonder:hover", "var(--eylem-hover)")[0], p = KU(c, ".btn.kr-yy-gonder:disabled", "background:var(--sunken)")[0];
    assert.ok(p && p.i > h.i, f + ": pasif, dolgu ve hover'dan sonra"); assert.match(p.g, /border-style:dashed/);
    assert.ok(!/:is\([^)]*kr-yy-gonder/.test(c), f + ": :is() özgüllüğü yükseltir, pasif kuralı ezilir");
    for (const r of kural(c)) if (/kr-yy-(gonder|ac\.btn-ink)/.test(r.s)) assert.ok(!/--accent/.test(r.g), f + ": amber yok → " + r.s);
  }
});

test("B7) düğme biçimindeki bağlantı alt çizgisiz, cümle içindeki alt çizgili", () => {
  for (const [f, c] of CSS) {
    assert.equal(KU(c, ".btn.kr-yy-bag", "text-decoration:none").length, 1, f);
    assert.ok(KU(c, ".kr-yy-bag:not(.btn)", "underline").length >= 1, f);
    assert.equal(kural(c).filter((r) => r.g.includes("underline") && r.s.split(",").some((x) => /\.kr-yy-bag$/.test(x.trim()))).length, 0, f);
  }
});

test("4.4) grup içi aralık --s2 ve gizli grup gizli kalır; eylemler arası --s2, ayırıcı çizgi yok", () => {
  for (const [f, c] of CSS) {
    const g = kural(c).filter((r) => /kr-yy-kanal/.test(r.s) && /kr-yy-zaman/.test(r.s) && r.g.includes("display:flex")); assert.equal(g.length, 1, f);
    assert.match(g[0].g, /flex-direction:column;gap:var\(--s2\)/); assert.match(g[0].s, /:not\(\[hidden\]\)/, f + ": flex [hidden]'ı ezmez");
    assert.ok(KU(c, ">legend", "margin-bottom:0").some((r) => r.s.includes(".kr-yy-zaman")), f + ": float legend esnek öğe olur, gap yeter; pay ikiye katlanmaz");
    const e = KU(c, ".kr-yy-eylem", "display:flex").filter((r) => !/border/.test(r.g)); assert.ok(e.some((r) => r.g.includes("gap:var(--s2)")), f);
  }
});

/* ---------- ?v ---------- */
test("?v: studyo-kurgu-yayin.js f39 (8 sayfa), studyo-video.css f56, studyo-gorsel.css f37, aivideo.css f71, editor.css f29; TR + EN", () => {
  for (const [css, tr, en] of [["studyo-video.css?v=f56", "video", "video"], ["studyo-gorsel.css?v=f55", "gorsel", "visual"], ["aivideo.css?v=f73", "ai-video", "ai-video"], ["editor.css?v=f31", "editor", "editor"]])
    for (const p of [tr + ".html", "en/" + en + ".html"]) for (const v of [css, "studyo-kurgu-yayin.js?v=f54"]) assert.equal(oku(p).split("/assets/" + v + '"').length - 1, 1, p + " " + v);
});
