// node --test src/studyo-kv2ux2.test.mjs — 29.12 Kısa video kv2ux2 [YY]: yayınlama sürerken ilerleme kartta, dosya kaybolmaz, çift gönderim yok.
// 1) İlerleme ve İptal kartın içinde (.kr-yy-ilerle); üstteki kayıt bloğu açılmaz, ekran kaymaz. 2) Adımlar: Kaydediliyor → Yükleniyor → Planlanıyor.
// 3) Yükleme/planlama hatasında "Videoyu indir"; yeniden denemede hazır dosya kullanılır. 4) Y1: kısmi hatadan sonra başarılı kanala ikinci istek yok.
// 5) Y2: 25 MB sınırı kayıt sürerken söylenir, aşan dosya indirilebilir. 6) Başarıda eylem satırının yerini sonuç alır. 7) Tek canlı bölge.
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
    if (yol === "/publish/tiktok/creator") return cevap(200, { ok: false, error: "not_connected" });
    if (yol === "/app/profile") return cevap(200, { ok: true, user: { profile: { ai_etiket: "ac" } } });
    return cevap(404, { ok: false, error: "not_found" });
  };
  return { fetch, istek, isler };
}

/* ---------- kurulum: köprülü kip (Video / Görsel) ---------- */
function kopruKur({ dil = "tr", vid = true, liste = "medya", fmt = "mp4", aspect = null, ek = true, gizli = null, n = 5, KS = null, sahne = {}, uret = null, blob = null, toplam = 12 } = {}) {
  const d = belge(dil), en = dil === "en", T = (tr, e) => (en ? e : tr);
  const el = (t, c, m) => { const x = d.createElement(t); if (c) x.className = c; if (m != null) x.textContent = m; return x; };
  const kok = el("div", "st-kok"); d.body.appendChild(kok);
  const kr = el("div", "kr"), panel = el("div", "kr-panel"); kr.appendChild(panel); kok.appendChild(kr);
  const duy = [], ekler = [], inen = [], uretim = { n: 0 };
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
    Studyo: { kurguKopru: kopru, durum: (m) => duy.push(m), kopyala() {}, dil: () => dil } };
  ctx.window = ctx;
  vm.runInNewContext(YY, ctx, { filename: "studyo-kurgu-yayin.js" });
  const kart = panel.querySelector(".kr-yayin");
  return { d, kart, duy, istek, isler, ekler, inen, uretim, location, kopru, kok };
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

test("Y1) iki kanaldan biri başarısız: başarılının seçimi kalkar, düğme 'Yalnız kalanları dene'; ikinci denemede başarılı kanala istek 0", async () => {
  for (const [dil, ad] of [["tr", "Yalnız kalanları dene"], ["en", "Try only the remaining ones"]]) {
    const o = kopruKur({ dil, sahne: { ac: { youtube: [SUNUCU] } } });
    await hazirKart(o); await yayinla(o);
    assert.equal(kanalIstek(o.istek, "instagram"), 1);
    assert.equal(kanal(o.kart, "ig_reels").checked, false);
    assert.equal(kanal(o.kart, "youtube").checked, true);
    assert.equal(etiket(gonderD(o.kart)), ad);
    const bas = o.istek.length;
    await yayinla(o);
    assert.equal(kanalIstek(o.istek, "instagram", bas), 0, "başarılı kanala ikinci istek yok");
    assert.equal(kanalIstek(o.istek, "youtube", bas), 1);
    assert.deepEqual(o.isler.map((x) => [x.platform, x.state]), [["instagram", "planlandi"], ["youtube", "planlandi"]]);
    assert.notEqual(etiket(gonderD(o.kart)), ad, "iş bitince düğme adı eski hâline döner");
  }
});

test("Y1) onay cevabı yolda kaybolursa yeniden deneme aynı rid ile gider: sunucuda ikinci iş açılmaz", async () => {
  const o = kopruKur({ sahne: { approve: { youtube: ["kopuk"] } } });
  await hazirKart(o); await yayinla(o);
  assert.match(cikti(o.kart).textContent, /YouTube/);
  await yayinla(o);
  assert.equal(o.isler.filter((x) => x.platform === "youtube").length, 1, "tek iş");
  assert.equal(o.isler.find((x) => x.platform === "youtube").state, "planlandi");
  assert.match(cikti(o.kart).textContent, /^Sırada: /);
});

test("Y1) onaya gönderilen ama onaylanmayan iş yeniden denemede kaldığı yerden sürer; metin değişirse yeni iş açılır", async () => {
  const o = kopruKur({ sahne: { approve: { youtube: [SUNUCU, SUNUCU] } } });
  await hazirKart(o, ["youtube"]); await yayinla(o); await yayinla(o);
  assert.equal(o.isler.length, 1);
  assert.equal(o.istek.filter((x) => /submit$/.test(x.yol)).length, 1, "onay bekleyen iş yeniden onaya gönderilmez");
  const ta = o.kart.querySelector("textarea"); ta.value = "Başka metin"; ta.dispatchEvent({ type: "input", target: ta });
  await yayinla(o);
  assert.equal(o.isler.length, 2, "değişen metin eski işe yapışmaz");
});

test("Y1) kanal seçimi elle değişince düğme olağan adına döner", async () => {
  const o = kopruKur({ sahne: { ac: { youtube: [SUNUCU] } } });
  await hazirKart(o); await yayinla(o);
  sec(o.kart, "youtube", false); sec(o.kart, "ig_reels", true);
  assert.equal(etiket(gonderD(o.kart)), "Yayınla");
});

test("1.1 + 1.2) ilerleme ve İptal kartın içinde; üstteki kayıt bloğu açılmaz; adımlar sırayla", async () => {
  for (const dil of ["tr", "en"]) {
    let bitir; const o = kopruKur({ dil, uret: () => new Promise((r) => { bitir = r; }) });
    let yukleBirak; await hazirKart(o);
    const acik = []; const eskiMesgul = o.kopru.KE.mesgul; o.kopru.KE.mesgul = (x) => { if (x) acik.push(o.kopru.R.kayit.hidden); eskiMesgul(x); };
    gonderD(o.kart).click();
    assert.deepEqual(acik, [true], "KE.mesgul kayıt bloğu gizliyken çağrılır: ekran kaymaz (kayitGor)");
    assert.equal(o.kopru.R.kayit.hidden, true);
    assert.equal(ilerle(o.kart).hidden, false);
    assert.ok(o.kart.contains(ilerle(o.kart)));
    assert.equal(etiket(gonderD(o.kart)), dil === "tr" ? "Yayınla" : "Publish", "düğme yazısı değişmez");
    o.uretim.o.onProgress(0.43);
    assert.equal(adim(o.kart).textContent, dil === "tr" ? "Kaydediliyor · %43" : "Recording · 43%");
    const cubuk = ilerle(o.kart).querySelector("progress");
    assert.equal(cubuk.value, 43); assert.equal(cubuk.hidden, false); assert.ok(cubuk.getAttribute("aria-label"));
    assert.equal(ilerle(o.kart).getAttribute("role"), null); assert.equal(ilerle(o.kart).getAttribute("aria-live"), null);
    const gor = []; let son = "";
    const izle = setInterval(() => { const m = adim(o.kart).textContent; if (!ilerle(o.kart).hidden && m !== son) gor.push(son = m); }, 0);
    const f = o.kopru; bitir({ blob: { size: 5000, type: "video/mp4" }, ext: "mp4" });
    await bekle(0);
    await bosta(o); clearInterval(izle);
    const d = o.duy.join("|");
    assert.match(d, dil === "tr" ? /Video yükleniyor…\|Planlanıyor…/ : /Uploading the video…\|Scheduling…/);
    assert.equal(ilerle(o.kart).hidden, true);
  }
});

test("1.1) karttaki İptal kaydı durdurur; form geri gelir, odak Yayınla'ya döner, cümle bir kez okunur", async () => {
  const o = kopruKur({ uret: (x) => new Promise((_, red) => x.signal.addEventListener("abort", () => { const e = new Error("iptal"); e.name = "AbortError"; red(e); })) });
  await hazirKart(o); gonderD(o.kart).click();
  const b = ilerle(o.kart).querySelector(".kr-yy-iptal"); assert.equal(b.textContent, "İptal"); b.focus(); b.click();
  await bosta(o);
  assert.equal(cikti(o.kart).textContent, "Kayıt iptal edildi.");
  assert.equal(o.duy.filter((x) => x === "Kayıt iptal edildi.").length, 0, "sonuç yalnız kartın canlı bölgesinde");
  assert.equal(o.d.activeElement, gonderD(o.kart));
  assert.equal(o.istek.filter((x) => x.yol === "/publish/media").length, 0);
});

test("1.1) 'Yayın kuyruğunda aç' kaydı da ilerlemesini kartta gösterir", async () => {
  const o = kopruKur({ uret: () => new Promise(() => {}) });
  await hazirKart(o); planlaD(o.kart).click();
  assert.equal(o.kopru.R.kayit.hidden, true); assert.equal(ilerle(o.kart).hidden, false);
  o.uretim.o.onProgress(0.1); assert.equal(adim(o.kart).textContent, "Kaydediliyor · %10");
});

test("2.1) yükleme hatası: 'Videoyu indir' çıkar; yeniden denemede kayıt işlevi çağrılmaz", async () => {
  for (const [dil, ad, h] of [["tr", "Videoyu indir", SUNUCU], ["en", "Download the video", "kopuk"]]) {
    const o = kopruKur({ dil, sahne: { yukle: [h] } });
    await hazirKart(o); await yayinla(o);
    assert.equal(o.uretim.n, 1);
    assert.ok(indirD(o.kart)); assert.equal(etiket(indirD(o.kart)), ad);
    assert.match(cikti(o.kart).textContent, dil === "tr" ? /bir daha kaydedilmez/ : /won’t be recorded again/);
    indirD(o.kart).click(); await bekle(20); assert.equal(o.inen.length, 1); assert.match(o.inen[0].ad, /\.mp4$/);
    await yayinla(o);
    assert.equal(o.uretim.n, 1, "kayıt baştan yapılmaz");
    assert.equal(o.istek.filter((x) => x.yol === "/publish/media").length, 2);
    assert.ok(o.isler.every((x) => x.state === "planlandi") && o.isler.length === 2);
  }
});

test("2.1) planlama hatasında da indirme var; yeniden denemede yükleme de tekrarlanmaz; video değişirse yeniden kaydedilir", async () => {
  const o = kopruKur({ sahne: { ac: { youtube: [SUNUCU, SUNUCU] } } });
  await hazirKart(o); await yayinla(o);
  assert.ok(indirD(o.kart));
  await yayinla(o);
  assert.equal(o.uretim.n, 1); assert.equal(o.istek.filter((x) => x.yol === "/publish/media").length, 1);
  o.kopru.st.sahneler[0].metin = "Değişti";
  await yayinla(o);
  assert.equal(o.uretim.n, 2, "değişen video eski dosyayla gitmez"); assert.equal(o.istek.filter((x) => x.yol === "/publish/media").length, 2);
});

test("2.1) Görsel: yükleme hatasında 'Görselleri indir'; yeniden denemede slaytlar baştan hazırlanmaz", async () => {
  const o = kopruKur({ vid: false, sahne: { yukle: [SUNUCU] } });
  await hazirKart(o, ["ig_post"]); await yayinla(o);
  assert.equal(etiket(indirD(o.kart)), "Görselleri indir"); indirD(o.kart).click(); await bekle(20);
  assert.equal(o.inen.length, 5);
  await yayinla(o); assert.equal(o.uretim.n, 1);
  assert.match(cikti(o.kart).textContent, /^Sırada: /);
});

test("2.1) GENEL (AI Video, Editör): hazır videoda kayıt adımı ve İptal yok; hata sonrası indirme var", async () => {
  const o = genelKur({ sahne: { yukle: [SUNUCU] } });
  await hazirKart(o); gonderD(o.kart).click();
  assert.doesNotMatch(adim(o.kart).textContent, /Kaydediliyor/);
  assert.equal(ilerle(o.kart).querySelector(".kr-yy-iptal").parentNode.hidden, true);
  await bosta(o); assert.ok(indirD(o.kart));
  assert.doesNotMatch(cikti(o.kart).textContent, /kaydedilmez/);
});

test("Y2) 25 MB sınırı kayıt sürerken söylenir; aşan dosya atılmaz, indirilir", async () => {
  const uzun = kopruKur({ toplam: 60, uret: () => new Promise(() => {}) });
  await hazirKart(uzun); gonderD(uzun.kart).click();
  assert.match(ilerle(uzun.kart).textContent, /25 MB/);
  const kisa = kopruKur({ toplam: 12, uret: () => new Promise(() => {}) });
  await hazirKart(kisa); gonderD(kisa.kart).click();
  assert.doesNotMatch(ilerle(kisa.kart).innerText, /25 MB/);
  const buyuk = { size: 26 * 1024 * 1024, type: "video/mp4" };
  const o = kopruKur({ blob: buyuk }); await hazirKart(o); await yayinla(o);
  assert.match(cikti(o.kart).textContent, /25 MB/);
  assert.equal(o.istek.filter((x) => x.yol === "/publish/media").length, 0);
  indirD(o.kart).click(); await bekle(20); assert.equal(o.inen.length, 1); assert.equal(o.inen[0].b, buyuk);
});

test("5.3) başarıda eylem satırının yerini sonuç alır: 'Kuyrukta gör' + 'Başka kanala paylaş'", async () => {
  for (const [dil, gor, baska] of [["tr", "Kuyrukta gör", "Başka kanala paylaş"], ["en", "See in the queue", "Share to another channel"]]) {
    const o = kopruKur({ dil }); await hazirKart(o); gonderD(o.kart).focus(); await yayinla(o);
    assert.equal(eylem(o.kart).hidden, true); assert.equal(neden(o.kart).hidden, true);
    const a = cikti(o.kart).querySelector("a"); assert.equal(a.textContent, gor); assert.equal(o.d.activeElement, a);
    assert.equal(baskaD(o.kart).textContent, baska);
    baskaD(o.kart).click();
    assert.equal(eylem(o.kart).hidden, false); assert.equal(baskaD(o.kart), null);
    assert.match(cikti(o.kart).textContent, dil === "tr" ? /^Sırada: / : /^Queued: /, "sonuç cümlesi kalır");
    assert.equal(kanal(o.kart, "ig_reels").checked, false); assert.equal(kanal(o.kart, "youtube").checked, false);
    assert.equal(o.d.activeElement.type, "checkbox");
    sec(o.kart, "ig_story", true); const bas = o.istek.length; await yayinla(o);
    assert.equal(o.uretim.n, 1, "aynı video yeniden kaydedilmez"); assert.equal(kanalIstek(o.istek, "youtube", bas), 0);
  }
});

test("5.3) kanal, saat ya da video değişince form geri gelir; gönderilmiş kanal kendiliğinden yeniden gitmez", async () => {
  const basla = async () => { const o = kopruKur(); await hazirKart(o); await yayinla(o); assert.equal(eylem(o.kart).hidden, true); return o; };
  let o = await basla(); sec(o.kart, "ig_story", true);
  assert.equal(eylem(o.kart).hidden, false); assert.equal(kanal(o.kart, "ig_reels").checked, false); assert.equal(kanal(o.kart, "ig_story").checked, true);
  o = await basla(); const pl = o.kart.querySelectorAll("input").filter((i) => i.type === "radio")[1]; pl.checked = true; pl.dispatchEvent({ type: "change", target: pl });
  assert.equal(eylem(o.kart).hidden, false);
  o = await basla(); o.kopru.st.sahneler[1].metin = "Yeni"; o.kok.dispatchEvent({ type: "input", target: o.kok }); await bekle(20);
  assert.equal(eylem(o.kart).hidden, false);
  o = await basla(); o.kok.dispatchEvent({ type: "input", target: o.kok }); await bekle(20);
  assert.equal(eylem(o.kart).hidden, true, "video aynıysa sonuç yerinde kalır");
});

test("9.1) tek canlı bölge: sonuç ya da hata cümlesi S.durum ile ikinci kez okunmaz", async () => {
  for (const ayar of [{}, { sahne: { yukle: [SUNUCU] } }, { sahne: { ac: { youtube: [SUNUCU] } } }, { uret: () => Promise.resolve({ blob: { size: 5000, type: "video/webm" }, ext: "webm" }), kan: ["ig_reels"] }, { liste: "taslak" }, { vid: false, kan: ["ig_post"], sahne: { yukle: [SUNUCU] } }, { gizli: true, pl: true }]) {
    const o = kopruKur(ayar); await hazirKart(o, ayar.kan);
    if (ayar.pl) { planlaD(o.kart).click(); await bitene(() => cikti(o.kart).textContent); } else await yayinla(o);
    const c = cikti(o.kart).textContent; assert.ok(c, JSON.stringify(ayar));
    // gk2ux10: sondaki boş duyuru söz değil, sırada bekleyen adım duyurusunu siler
    assert.ok(o.duy.filter((x) => x.trim()).every((x) => !c.includes(x.trim())), JSON.stringify(ayar) + " → " + o.duy.join(" | "));
    assert.equal(new Set(o.duy).size, o.duy.length, "adım da bir kez");
    assert.equal(o.kart.querySelectorAll("div").filter((x) => x.getAttribute("aria-live") || x.getAttribute("role") === "status").length, 1);
    assert.notEqual(o.d.activeElement, cikti(o.kart), "kutu odaklanıp ikinci kez okunmaz");
  }
});

/* ---------- inceleme düzeltmeleri ---------- */
test("inceleme 1) yükleme sürerken video, açıklama ya da kanal değişirse sonuç yeni hâli 'gönderildi' göstermez: form geri gelir", async () => {
  for (const vid of [true, false]) for (const [ne, yap] of [
    ["video", (o) => { o.kopru.st.sahneler[0].metin = "Yüklenirken değişti"; o.kok.dispatchEvent({ type: "input", target: o.kok }); }],
    ["açıklama", (o) => { const ta = o.kart.querySelector("textarea"); ta.value = "Başka"; ta.dispatchEvent({ type: "input", target: ta }); }],
    ["kanal", (o) => sec(o.kart, "ig_story", true)]]) {
    let birak; const o = kopruKur({ vid, sahne: { yukle: [new Promise((c) => { birak = c; })] } }), kn = vid ? "ig_reels" : "ig_post"; await hazirKart(o, [kn]);
    gonderD(o.kart).click();
    assert.ok(await bitene(() => /^Yükleniyor/.test(adim(o.kart).textContent) ), ne);
    assert.ok(gonderD(o.kart).hasAttribute("aria-busy"), "iş sürüyor"); yap(o); birak(null);
    await bosta(o); await bekle(10);
    assert.match(cikti(o.kart).textContent, /^Sırada: /, ne);
    assert.equal(eylem(o.kart).hidden, false, ne + ": form geri gelir"); assert.equal(baskaD(o.kart), null);
    assert.equal(kanal(o.kart, kn).checked, ne === "video", ne + ": aynı gönderi ikinci kez seçili kalmaz, değişen video seçili kalır");
  }
});

test("inceleme 1) stüdyodaki gönderi açıklaması başarıdan sonra değişirse form geri gelir", async () => {
  const o = kopruKur(); await hazirKart(o, ["ig_reels"]); await yayinla(o); assert.equal(eylem(o.kart).hidden, true);
  const a = o.d.createElement("textarea"); a.className = "kr-ack"; a.value = "Yeni açıklama"; o.kok.dispatchEvent({ type: "input", target: a });
  assert.equal(eylem(o.kart).hidden, false); assert.equal(o.kart.querySelector("textarea").value, "Yeni açıklama");
});

test("inceleme 2) hatadan sonra video değişirse 'yeniden kaydedilmez' sözü kalkar, düğmeler doğru adı alır (hata sırasında değişse de)", async () => {
  for (const [dil, once, ad] of [["tr", "Önceki videoyu indir", "Yayınla"], ["en", "Download the previous video", "Publish"]]) {
    const o = kopruKur({ dil, sahne: { ac: { youtube: [SUNUCU] } } });
    await hazirKart(o); await yayinla(o); assert.ok(cikti(o.kart).querySelector(".kr-yy-hazir"));
    o.kok.dispatchEvent({ type: "input", target: o.kok }); await bekle(10);
    assert.ok(cikti(o.kart).querySelector(".kr-yy-hazir"), "video aynıysa söz yerinde");
    o.kopru.st.sahneler[0].metin = "Değişti"; o.kok.dispatchEvent({ type: "input", target: o.kok }); await bekle(10);
    assert.equal(cikti(o.kart).querySelector(".kr-yy-hazir"), null);
    assert.equal(etiket(indirD(o.kart)), once); assert.equal(etiket(gonderD(o.kart)), ad);
    await yayinla(o); assert.equal(o.uretim.n, 2);
  }
  let birak; const g = kopruKur({ vid: false, sahne: { yukle: [new Promise((c) => { birak = c; })] } }); await hazirKart(g, ["ig_post"]);
  gonderD(g.kart).click(); assert.ok(await bitene(() => g.duy.some((x) => /yükleniyor/.test(x))));
  g.kopru.st.sahneler[0].metin = "Hata gelmeden değişti"; birak(SUNUCU); await bosta(g); await bekle(4);
  assert.equal(cikti(g.kart).querySelector(".kr-yy-hazir"), null); assert.equal(etiket(indirD(g.kart)), "Önceki görselleri indir");
});

test("inceleme 3) 25 MB uyarısı kayıt başlarken duyurulur (tek duyuru); İptal çerçeveli düğme", async () => {
  for (const [dil, soz] of [["tr", /sürer\. Bu video 25 MB sınırını aşabilir/], ["en", /It takes about .*\. This video may go over the 25 MB/]]) {
    const o = kopruKur({ dil, toplam: 60, uret: () => new Promise(() => {}) }); await hazirKart(o); gonderD(o.kart).click();
    assert.equal(o.duy.filter((x) => soz.test(x)).length, 1); assert.equal(o.duy.filter((x) => /25 MB/.test(x)).length, 1);
    assert.ok(ilerle(o.kart).querySelector(".kr-yy-iptal").sinifVar("btn-cizgi"));
  }
});

test("inceleme 4) cevabı kaybolan iş planlıyken yeni saatle denenirse saatin değişmediği söylenir; 'Hemen' tekrarında söylenmez", async () => {
  for (const planli of [true, false]) {
    const o = kopruKur({ sahne: { approve: { youtube: ["kopuk"] } } }); await hazirKart(o, ["youtube"]); await yayinla(o);
    o.isler[0].run_at = new Date(Date.now() - (planli ? 0 : 180000)).toISOString();
    if (planli) {
      const pl = o.kart.querySelectorAll("input").filter((i) => i.type === "radio")[1]; pl.checked = true; pl.dispatchEvent({ type: "change", target: pl });
      const ti = o.kart.querySelectorAll("input").find((i) => i.type === "datetime-local");
      ti.value = new Date(Date.now() + 3 * 3600e3 + 2 * 86400e3).toISOString().slice(0, 16);
    }
    await yayinla(o); assert.equal(o.isler.length, 1); assert.match(cikti(o.kart).textContent, planli ? /^Planlandı: / : /^Sırada: /);
    assert.equal(!!cikti(o.kart).querySelector(".kr-yy-eski"), planli);
  }
});

test("kapanan kart hazır dosyayı bırakır (AI Video, Editör)", async () => {
  const o = genelKur({ sahne: { yukle: [SUNUCU] } }); await hazirKart(o); await yayinla(o);
  assert.match(YY, /ky\.birak\(\)/); o.kapat(); assert.equal(o.kart.parentNode, null);
});

test("?v: studyo-kurgu-yayin.js f39 (Video, Görsel, AI Video, Editör; TR + EN); eski yok", () => {
  for (const f of ["video", "en/video", "gorsel", "en/visual", "ai-video", "en/ai-video", "editor", "en/editor"]) {
    const h = readFileSync(new URL("../../sites/app.socialmediacorner.co/" + f + ".html", import.meta.url), "utf8");
    assert.deepEqual(h.match(/studyo-kurgu-yayin\.js\?v=\w+/g), ["studyo-kurgu-yayin.js?v=f54"], f);
  }
});

test("ilerleme kutusu alt menünün altında kalmaz: örtülecekse ortaya kaydırılır, yerindeyse sayfa oynamaz", () => {
  const src = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/studyo-kurgu-yayin.js", import.meta.url), "utf8");
  const govde = src.match(/  function gorun\(x\)\{[\s\S]*?\n  \}\n/)[0];
  const gorun = vm.runInNewContext("(function(){" + govde + "return gorun})()", { window: { innerHeight: 844 } });
  const dene = (top, bottom) => { const l = []; gorun({ getBoundingClientRect: () => ({ top, bottom }), scrollIntoView: (o) => l.push(o.block) }); return l; };
  assert.deepEqual(dene(735, 850), ["center"]);
  assert.deepEqual(dene(60, 200), ["center"]);
  assert.deepEqual(dene(400, 520), []);
  assert.match(src, /if\(yeni\)gorun\(il\)/);
});
