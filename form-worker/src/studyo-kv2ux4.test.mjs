// kv2ux4 · Yayın sonucu, hızlı paylaş ve hata dili (studyo-kurgu-yayin.js, YALNIZ istemci): hata tek biçimde (kit ck-uyari: neden, "Kod:", TEK eylem);
// not_found kuyruğa götürür; "Hemen" sonucu "Sırada: …"; hızlı paylaşta asıl eylem en üstte; "indirildi" yerine "indirmesi başladı".
// Dosya vm'de küçük sahte DOM ile çalışır (kv2ux2 deseni). Gerçek AI/ağ/yayın yok.

// Dosya vm'de küçük sahte DOM ile çalışır (kvux11b deseni); sahte sunucu rid tekrarını publish.js gibi yanıtlar. Gerçek AI/ağ/yayın yok.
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

/* ---------- 1) hata kutusu: kod → tek neden + tek eylem ---------- */
const TABLO = { /* kod: [TR, EN, sınıf] */
  plan_required: ["Pro’ya geç", "Upgrade to Pro", "kr-yy-bag"], not_connected: ["Hesap bağla", "Connect account", "kr-yy-bag"], reconnect_required: ["Hesap bağla", "Connect account", "kr-yy-bag"],
  email_unverified: ["Ayarlar sayfasına git", "Go to Settings", "kr-yy-bag"], auth: ["Giriş yap", "Sign in", "kr-yy-bag"],
  ...Object.fromEntries(["not_found", "changed", "state", "limit", "duplicate"].map((k) => [k, ["Kuyrukta aç", "Open the queue", "kr-yy-bag"]])),
  ...Object.fromEntries(["size", "rate", "media_type", "media_url", "not_ready"].map((k) => [k, ["Videoyu indir", "Download the video", "kr-yy-dosya"]])),
  ...Object.fromEntries(["body", "too_long", "yt_description"].map((k) => [k, ["Metni düzelt", "Edit the text", "kr-yy-duzelt"]])),
  yt_opts: ["YouTube ayarlarına git", "Go to the YouTube settings", "kr-yy-duzelt"], yt_title: ["YouTube ayarlarına git", "Go to the YouTube settings", "kr-yy-duzelt"],
  tt_opts: ["TikTok ayarlarına git", "Go to the TikTok settings", "kr-yy-duzelt"], tt_branded_private: ["TikTok ayarlarına git", "Go to the TikTok settings", "kr-yy-duzelt"],
  ...Object.fromEntries(["platform", "platform_opts", "ig_items", "ig_opts", "ai_uretim_dogrudan"].map((k) => [k, ["Kanal seç", "Choose a channel", "kr-yy-duzelt"]])),
  run_at: ["Saati seç", "Pick a time", "kr-yy-duzelt"], run_at_media: ["Saati seç", "Pick a time", "kr-yy-duzelt"],
  ...Object.fromEntries(["network", "server", "unknown", "rid", "empty", "length", "tt_cannot_post_now"].map((k) => [k, ["Yeniden dene", "Try again", "kr-yy-tekrar"]])),
};
test("1) tablo: HATA sözlüğündeki her kodun tek nedeni ve tek eylemi var; bilinmeyen kod 'Yeniden dene'", async () => {
  const govde = /var HATA=\{[\s\S]*?\n\};/.exec(YY)[0];
  const kodlar = [...govde.matchAll(/(?:^|[,{\n])\s*([a-z][a-z_]+):(?:T\(|\[|function|GORSEL|')/g)].map((m) => m[1]);
  assert.ok(kodlar.length > 20, kodlar.join());
  assert.deepEqual(kodlar.filter((k) => !TABLO[k]), [], "tabloda olmayan kod");
  for (const [i, dil] of ["tr", "en"].entries()) for (const kod of [...Object.keys(TABLO), "yepyeni_kod"]) {
    const o = kopruKur({ dil, sahne: { [kod === "not_found" ? "approve" : "ac"]: { instagram: kod === "rid" ? [[400, kod], [400, kod]] : [[400, kod]] } } }); await hazirKart(o, ["ig_reels"]); /* rid bir kez kendiliğinden yenilenir; iş açarken gelen not_found "bağlı hesap yok" demektir (ayrı satır, aşağıda) */
    if (/^run_at/.test(kod)) { const pl = o.kart.querySelectorAll("input").filter((x) => x.type === "radio")[1]; pl.checked = true; pl.dispatchEvent({ type: "change", target: pl });
      o.kart.querySelectorAll("input").find((x) => x.type === "datetime-local").value = new Date(Date.now() + 2 * 86400e3).toISOString().slice(0, 16); }
    await yayinla(o);
    const x = kutu(o.kart), [tr, en, sinif] = TABLO[kod] || TABLO.unknown, ad = [tr, en][i], ne = dil + " " + kod;
    assert.ok(x.c.sinifVar("ck-uyari") && x.c.sinifVar("ck-uyari--hata") && x.c.sinifVar("kr-yy-cikti"), ne);
    assert.ok(x.c.cocuk[0].sinifVar("ck-ikon") && x.c.cocuk[1].sinifVar("ck-uyari__govde"), ne + ": simge + gövde");
    assert.equal(x.metin.length, 1, ne + ": tek neden → " + x.metin.join("|"));
    assert.ok(x.metin[0].startsWith("Instagram Reels: ") && (x.metin[0].length > 25 || kod === "email_unverified"), ne + ": " + x.metin[0]);
    assert.doesNotMatch(x.metin[0], /Kod:|Code:/, ne);
    if (kod === "plan_required") assert.deepEqual(x.kod, []); else { assert.equal(x.kod.length, 1, ne); assert.ok(x.kod[0].startsWith(i ? "Code: " : "Kod: "), ne); }
    const cz = cerceveli(x.eylem); assert.equal(cz.length, 1, ne + ": tek eylem");
    assert.equal(cz[0].textContent, ad, ne); assert.ok(cz[0].sinifVar(sinif), ne);
    assert.ok(x.eylem.length <= 2 && x.eylem.every((b) => b === cz[0] || (b.sinifVar("btn-metin") && b.sinifVar("kr-yy-dosya"))), ne + ": yanında yalnız dosyayı indirme");
    assert.equal(x.c.querySelectorAll(".btn-ana").length, 0);
    assert.equal(!!x.c.querySelector(".kr-yy-hazir"), !["kr-yy-dosya"].includes(sinif) && !/^Kuyrukta|^Open the queue/.test(ad), ne + ": 'yeniden denersen' sözü yalnız yeniden denenecek hatada");
  }
});

test("1) sunucu hatasında kod HTTP durumudur, metinde '(Kod: …)' kalmaz; 'Yeniden dene' yayını yeniden başlatır ve kaydı tekrarlamaz", async () => {
  for (const [dil, kod] of [["tr", "Kod: 502"], ["en", "Code: 502"]]) {
    const o = kopruKur({ dil, sahne: { yukle: [[502, "server"]] } }); await hazirKart(o, ["ig_reels"]); await yayinla(o);
    const x = kutu(o.kart); assert.deepEqual(x.kod, [kod]); assert.doesNotMatch(x.metin.join(), /\(/);
    const b = x.c.querySelector(".kr-yy-tekrar"); b.focus(); b.click(); await bosta(o); await bekle(4);
    assert.equal(o.uretim.n, 1); assert.equal(o.isler.length, 1); assert.equal(o.isler[0].state, "planlandi");
    assert.ok(!cikti(o.kart).sinifVar("ck-uyari"), "başarıda kutu kalkar");
  }
});

test("1) alana götüren eylem odağı o alana taşır; not_found 'Hesap bağla' demez", async () => {
  let o = kopruKur({ sahne: { ac: { instagram: [[400, "too_long"]] } } }); await hazirKart(o, ["ig_reels"]); await yayinla(o);
  cikti(o.kart).querySelector(".kr-yy-duzelt").click(); assert.equal(o.d.activeElement, o.kart.querySelector("textarea"));
  o = kopruKur({ sahne: { approve: { instagram: [[404, "not_found"]] } } }); await hazirKart(o, ["ig_reels"]); await yayinla(o);
  const a = cikti(o.kart).querySelector("a"); assert.equal(a.textContent, "Kuyrukta aç"); assert.match(a.href, /yayin-kuyrugu/); assert.doesNotMatch(cikti(o.kart).textContent, /Hesap bağla/);
  o = kopruKur({ sahne: { ac: { instagram: [[404, "not_found"]] } } }); await hazirKart(o, ["ig_reels"]); await yayinla(o); /* sunucu iş açarken: bağlı hesap yok */
  assert.deepEqual(kutu(o.kart).kod, ["Kod: not_connected"]); assert.equal(cikti(o.kart).querySelector("a").textContent, "Hesap bağla");
});

test("1) kuyruğa girmiş işte alan düzeltme eylemi yok: yol kuyruk", async () => {
  const o = kopruKur({ sahne: { approve: { instagram: [[400, "too_long"]] } } }); await hazirKart(o, ["ig_reels"]); await yayinla(o);
  assert.equal(cerceveli(kutu(o.kart).eylem)[0].textContent, "Kuyrukta aç");
});

test("1) kısmi sonuç: başarı cümlesi üstte, her satırda kendi kodu; eylemler aynıysa bir kez, ayrıysa satırında", async () => {
  let o = kopruKur({ sahne: { ac: { youtube: [SUNUCU] } } }); await hazirKart(o); await yayinla(o);
  let x = kutu(o.kart); assert.ok(x.c.sinifVar("ck-uyari--uyari")); assert.match(x.metin[0], /^Sırada: .*Instagram Reels$/); assert.match(x.metin[1], /^YouTube/); assert.deepEqual(x.kod, ["Kod: 500"]);
  assert.equal(cerceveli(x.eylem).length, 1); assert.ok(x.eylem.some((b) => b.tagName === "A" && b.sinifVar("btn-metin") && b.textContent === "Yayın kuyruğunda gör"));
  o = kopruKur({ sahne: { ac: { youtube: [SUNUCU], instagram: [SUNUCU] } } }); await hazirKart(o); await yayinla(o);
  x = kutu(o.kart); assert.equal(x.c.querySelectorAll("li").length, 2); assert.equal(x.kod.length, 2); assert.equal(x.c.querySelectorAll(".kr-yy-tekrar").length, 1); assert.ok(x.c.sinifVar("ck-uyari--hata"));
  o = kopruKur({ sahne: { ac: { youtube: [SUNUCU], instagram: [[400, "not_connected"]] } } }); await hazirKart(o); await yayinla(o);
  x = kutu(o.kart); assert.equal(x.c.querySelectorAll(".kr-yy-tekrar").length, 1);
  assert.deepEqual(x.c.querySelectorAll("li").flatMap((l) => l.querySelectorAll("a, button")).map((a) => a.textContent), ["Hesap bağla"]);
});

test("1) liste hatası: neden + 'Kod:' + 'Yeniden dene'; ikinci okuma listeyi getirir", async () => {
  for (const [dil, ad, kod] of [["tr", "Yeniden dene", "Kod: 500"], ["en", "Try again", "Code: 500"]]) {
    const o = kopruKur({ dil, liste: "hata" }); assert.ok(await bitene(() => yer(o.kart).querySelector(".kr-yy-tekrar")));
    const x = kutu(o.kart, yer(o.kart)); assert.deepEqual(x.kod, [kod]); assert.deepEqual(x.eylem.map((b) => b.textContent), [ad]);
    x.eylem[0].click(); assert.ok(await bitene(() => !gonderD(o.kart).hidden && !yer(o.kart).querySelector(".kr-yy-tekrar")));
  }
});

test("1) kayıt hatası (motor): neden + kod + 'Yeniden dene'", async () => {
  const o = kopruKur({ uret: () => Promise.reject(new Error("video_unsupported")) }); await hazirKart(o, ["ig_reels"]); await yayinla(o);
  const x = kutu(o.kart); assert.match(x.metin[0], /video kaydını desteklemiyor/); assert.deepEqual(x.kod, ["Kod: video_unsupported"]); assert.deepEqual(x.eylem.map((b) => b.textContent), ["Yeniden dene"]);
});

test("1) GENEL kip (AI Video, Editör): aynı kutu", async () => {
  const o = genelKur({ sahne: { yukle: [SUNUCU] } }); await hazirKart(o); await yayinla(o);
  const x = kutu(o.kart); assert.ok(x.c.sinifVar("ck-uyari--hata")); assert.deepEqual(x.kod, ["Kod: 500"]); assert.deepEqual(x.eylem.map((b) => b.textContent), ["Yeniden dene", "Videoyu indir"]);
});

/* ---------- 1b) inceleme bulguları ---------- */
const gorunur = (x) => { for (; x; x = x.parentNode) if (x.hidden) return false; return true; };
test("1b) alan gizliyse eylem odağı görünür bir yere taşır: kanal kapandıysa çipine, 'Hemen' seçildiyse 'Planla'ya", async () => {
  let o = kopruKur({ sahne: { ac: { youtube: [[400, "yt_title"]] } } }); await hazirKart(o, ["youtube"]); await yayinla(o);
  let b = cikti(o.kart).querySelector(".kr-yy-duzelt"); b.click(); assert.equal(o.d.activeElement.tagName, "INPUT"); assert.ok(o.kart.querySelector(".kr-yy-yt").contains(o.d.activeElement), "alan görünürken eskisi gibi");
  sec(o.kart, "youtube", false); b.focus(); b.click(); assert.ok(gorunur(o.d.activeElement)); assert.equal(o.d.activeElement, kanal(o.kart, "youtube"));
  o = kopruKur({ sahne: { ac: { instagram: [[400, "run_at"]] } } }); await hazirKart(o, ["ig_reels"]);
  const rd = o.kart.querySelectorAll("input").filter((x) => x.type === "radio"), don = (i) => { rd.forEach((r, j) => { if (j < 2) r.checked = j === i; }); rd[i].dispatchEvent({ type: "change", target: rd[i] }); };
  don(1); o.kart.querySelectorAll("input").find((x) => x.type === "datetime-local").value = new Date(Date.now() + 2 * 86400e3).toISOString().slice(0, 16);
  await yayinla(o); b = cikti(o.kart).querySelector(".kr-yy-duzelt"); assert.equal(b.textContent, "Saati seç"); don(0); b.focus(); b.click();
  assert.ok(gorunur(o.d.activeElement)); assert.equal(o.d.activeElement, rd[1]);
});

test("1b) liste hatası neyin yüklenmediğini söyler; 'Yeniden dene' odağı kaybetmez", async () => {
  for (const [dil, m] of [["tr", "Kanalların yüklenemedi."], ["en", "Your channels could not be loaded."]]) {
    const o = kopruKur({ dil, liste: "hata" }); assert.ok(await bitene(() => yer(o.kart).querySelector(".kr-yy-tekrar")));
    assert.equal(kutu(o.kart, yer(o.kart)).metin[0], m);
    const b = yer(o.kart).querySelector(".kr-yy-tekrar"); b.focus(); b.click();
    assert.ok(await bitene(() => kanal(o.kart, "ig_reels") && !yer(o.kart).querySelector(".kr-yy-tekrar"))); await bekle(4);
    assert.ok(o.d.activeElement.isConnected && gorunur(o.d.activeElement), "odak kartta"); assert.equal(o.d.activeElement, o.kart.querySelectorAll("input").find((x) => x.type === "checkbox" && /-k-/.test(x.id) && !x.disabled));
  }
  /* ilk yüklemede odak çalınmaz */
  const o = kopruKur({ liste: "hata" }); assert.ok(await bitene(() => yer(o.kart).querySelector(".kr-yy-tekrar"))); assert.equal(o.d.activeElement, null);
});

test("1b) TikTok hesap hatası aynı kutuda: neden + 'Kod:' + tek düğme; yeniden deneyince odak kaybolmaz", async () => {
  for (const [dil, hata, kod, ad] of [["tr", SUNUCU, "Kod: 500", "Yeniden dene"], ["en", SUNUCU, "Code: 500", "Try again"], ["tr", [404, "not_found"], "Kod: not_connected", "Bağlı hesaplar"], ["en", [400, "reconnect_required"], "Code: reconnect_required", "Connected accounts"], ["tr", [402, "plan_required"], null, "Pro’ya geç"]]) {
    const o = kopruKur({ dil, sahne: { tt: [hata, SUNUCU] } }); await hazirKart(o, ["tiktok"]);
    assert.ok(await bitene(() => o.kart.querySelector(".kr-yy-tt-hata")));
    let x = o.kart.querySelector(".kr-yy-tt-hata"); const ne = dil + " " + hata[1];
    assert.ok(x.sinifVar("ck-uyari") && x.sinifVar("ck-uyari--uyari") && x.cocuk[0].sinifVar("ck-ikon"), ne);
    assert.deepEqual(x.querySelectorAll(".ck-durum__kod").map((y) => y.textContent), kod ? [kod] : [], ne);
    const l = x.querySelectorAll("a, button"); assert.deepEqual(l.map((y) => y.textContent), [ad], ne); assert.ok(l[0].sinifVar("btn-cizgi") && l[0].sinifVar("btn-kucuk"), ne);
    if (hata !== SUNUCU) continue;
    l[0].focus(); l[0].click(); assert.ok(await bitene(() => { const y = o.kart.querySelector(".kr-yy-tt-hata"); return y && y !== x; }));
    x = o.kart.querySelector(".kr-yy-tt-hata"); assert.equal(o.d.activeElement, x.querySelector("button"), ne + ": odak yeni düğmede");
  }
});

/* ---------- 2) Hemen → "Sırada" ---------- */
test("2) hemen yayında 'Sırada: yaklaşık 2 dakika içinde paylaşılır'; planlıda saat yazılır", async () => {
  for (const [dil, s, p] of [["tr", "Sırada: yaklaşık 2 dakika içinde paylaşılır · Instagram Reels", /^Planlandı: .+ \(İstanbul\) · Instagram Reels/], ["en", "Queued: will be shared in about 2 minutes · Instagram Reels", /^Scheduled: .+ · Instagram Reels/]]) {
    let o = kopruKur({ dil }); await hazirKart(o, ["ig_reels"]); await yayinla(o); assert.ok(cikti(o.kart).textContent.startsWith(s), cikti(o.kart).textContent);
    o = kopruKur({ dil }); await hazirKart(o, ["ig_reels"]);
    const pl = o.kart.querySelectorAll("input").filter((i) => i.type === "radio")[1]; pl.checked = true; pl.dispatchEvent({ type: "change", target: pl });
    o.kart.querySelectorAll("input").find((i) => i.type === "datetime-local").value = new Date(Date.now() + 2 * 86400e3).toISOString().slice(0, 16);
    await yayinla(o); assert.match(cikti(o.kart).textContent, p);
  }
});

/* ---------- 3) hızlı paylaş ---------- */
async function hizliAc(ayar = {}) {
  const o = kopruKur({ liste: "yok", ...ayar }); assert.ok(await bitene(() => o.kart.querySelectorAll("input").some((x) => x.type === "checkbox" && !x.disabled && x.value)), "liste");
  const l = o.kart.querySelectorAll("input").filter((x) => x.type === "checkbox" && /linkedin/i.test(x.value)); assert.ok(l.length, "LinkedIn hızlı kanalı");
  o.kart.querySelectorAll("input").filter((x) => x.type === "checkbox" && x.checked && x !== l[0] && /^(ig_|tt_|yt_|tiktok|youtube)/.test(x.value)).forEach((x) => { x.checked = false; x.dispatchEvent({ type: "change", target: x }); }); /* yalnız LinkedIn */
  if (!l[0].checked) { l[0].checked = true; l[0].dispatchEvent({ type: "change", target: l[0] }); }
  await yayinla(o); return { o, hz: o.kart.querySelector(".kr-yy-hizli") || o.kart.querySelector(".kr-yy-hz-bag").parentNode };
}
test("3) hızlı paylaş: asıl eylem en üstte 'Kopyala ve LinkedIn’i aç'; altında 'Videoyu yeniden indir' ve 'Yalnız kopyala' metin düğmesi", async () => {
  for (const [dil, ac, ind, kop, kd] of [["tr", "Kopyala ve LinkedIn’i aç", "Videoyu yeniden indir", "Yalnız kopyala", "Kopyalandı"], ["en", "Copy and open LinkedIn", "Download the video again", "Copy only", "Copied"]]) {
    const { o, hz } = await hizliAc({ dil });
    const l = hz.querySelectorAll("a, button"); assert.equal(l.length, 3);
    assert.ok(l[0].tagName === "A" && l[0].textContent.startsWith(ac), l[0].textContent); assert.ok(l[0].sinifVar("btn-ink") && l[0].sinifVar("kr-yy-ac")); assert.equal(l[0].target, "_blank"); assert.match(l[0].href, /linkedin\.com/);
    assert.deepEqual([l[1], l[2]].map((b) => b.textContent), [ind, kop]); assert.ok(l[1].sinifVar("btn-metin") && l[2].sinifVar("btn-metin"));
    assert.equal(l[2].querySelector("path").getAttribute("d"), "M8 8h12v12H8zM4 16V4h12", "kopyala simgesi");
    assert.match(hz.querySelector(".kr-yy-hz-adim").textContent, dil === "tr" ? /^Video indirmesi başladı/ : /^The video download started/);
    l[0].click(); assert.equal(o.pano.length, 1); assert.equal(o.pano[0], o.kart.querySelector("textarea").value, "kopyalanan metin açıklamanın kendisi");
    assert.equal(l[2].textContent, kop); l[2].click(); assert.equal(o.pano.length, 2); assert.equal(l[2].textContent, kd);
    const n = o.inen.length; l[1].click(); await bekle(20); assert.equal(o.inen.length, n + 1);
  }
});
test("3) kopyalama reddedilirse yedek yol GÖRÜNÜR yazılır; bağlantı yine açılır", async () => {
  for (const [dil, m] of [["tr", "Kopyalanamadı; açıklamayı kutudan seçip kopyala."], ["en", "Could not copy; select the caption in the box and copy it."]]) {
    const { hz } = await hizliAc({ dil, kopya: false }); const s = hz.querySelector(".kr-yy-hz-ses");
    assert.ok(s.sinifVar("sr")); hz.querySelector("a").click(); await bekle(50);
    assert.equal(s.textContent, m); assert.ok(!s.sinifVar("sr") && s.sinifVar("not-uyari")); assert.equal(s.getAttribute("role"), "status");
  }
});

test("3) açıklama boşken duyuru kopyalamadan söz etmez; doluyken eder", async () => {
  for (const vid of [true, false]) for (const [dil, bos, dolu] of [["tr", vid ? "Video indirmesi başladı. Paylaşım sayfasını açıp yükle." : "Görsellerin indirmesi başladı. Paylaşım sayfasını açıp yükle.", /Açıklamayı kopyalayıp/], ["en", vid ? "The video download started. Open the share page and upload it." : "The image download started. Open the share page and upload them.", /Copy the caption/]]) {
    const o = kopruKur({ dil, vid, liste: "yok" }); assert.ok(await bitene(() => o.kart.querySelectorAll("input").some((x) => x.type === "checkbox" && /linkedin/i.test(x.value))));
    o.kart.querySelectorAll("input").filter((x) => x.type === "checkbox" && /-k-/.test(x.id) && x.checked !== /linkedin/i.test(x.value)).forEach((x) => sec(o.kart, x.value, !x.checked));
    const ta = o.kart.querySelector("textarea"); ta.value = "  "; o.duy.length = 0; await yayinla(o); await bekle(20);
    assert.ok(o.duy.includes(bos), dil + vid + ": " + o.duy.join(" | ")); assert.ok(!o.duy.some((m) => dolu.test(m)));
    ta.value = "Metin"; o.duy.length = 0; await yayinla(o); await bekle(20); assert.ok(o.duy.some((m) => dolu.test(m)), o.duy.join(" | "));
  }
});

/* ---------- 4) Y3 + sürüm ---------- */
test("4) 'indirildi' / 'downloaded' kalmadı; medya kapalıyken 'indirmesi başladı' yazar", async () => {
  assert.doesNotMatch(YY, /indirildi|downloaded/i);
  for (const [dil, re] of [["tr", /videonun indirmesi başladı ve taslak kuyruğa eklendi/], ["en", /the video download started and the draft/]]) {
    const o = kopruKur({ dil, liste: "taslak" }); await hazirKart(o, ["ig_reels"]); await yayinla(o); assert.match(cikti(o.kart).textContent, re);
  }
});
test("4) satır içi stil ve HTML dizesi yok", () => { assert.doesNotMatch(YY.replace(/\/\*[\s\S]*?\*\//g, ""), /innerHTML|insertAdjacentHTML|\.style\.|setAttribute\('style'/); });
