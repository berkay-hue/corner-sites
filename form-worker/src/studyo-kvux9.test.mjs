// node --test src/studyo-kvux9.test.mjs — 26.12 Kısa video kvux9 [ortak: studyo-kurgu-yayin.js] Yayınla kartı metin ve durum doğruluğu.
// a) Giriş metni sabit değil: kanal listesi kurulunca kartta duran, kullanılabilir çiplerden yazılır (otomatik + hızlı; otomatik yoksa
//    yalnız hızlı yarı; taslak yolunda "Kuyruğa taslak eklenir; videoyu onay adımında eklersin."). Video, Görsel, AI Video, Editör; TR + EN.
// b) "Kuyrukta planla" → "Yayın kuyruğunda aç" (EN "Open in publish queue"), dış bağlantı simgesi metnin ardında; davranış aynı (?ek=).
// c) Tarayıcı video kaydedemiyorsa (videoFormat yok) gönder ve "Yayın kuyruğunda aç" baştan pasif; neden görünür + aria-describedby
//    (KE.hataMetni video_unsupported). WebM sözü bu durumda gizli.
// d) Kanal seçili değilken gönder pasif ("Önce en az bir kanal seç."), seçilince açılır (kvux7 ertelemesi).
// e) Video'da 16:9 + YouTube seçiliyse ipucu uyarıya döner; 9:16'da sabit ipucu kalır; gönderimi durdurmaz; Oran değişince yenilenir.
// f) "Yayın kuyruğunda aç" video yolunda kayıt sırasında sekme gizlendiyse (KE.gizliIzle) yönlendirmez: uyarı + "Yeniden kaydet" /
//    "Bu hâliyle aç". Gizlenmediyse ya da KE yardımcısı yoksa eskisi gibi yönlendirir.
// g) Değişmeyenler: AI etiketi metinleri, AI Video "siz" notu, sunucu; ?v f23.
// Dosya vm'de küçük sahte DOM ve sahte köprüyle çalışır; ağ sahte fetch, gerçek AI/ağ yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const YY = oku("assets/studyo-kurgu-yayin.js");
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
function kopruKur({ dil = "tr", vid = true, liste = "medya", fmt = "mp4", aspect = null, ek = true, gizli = null, n = 5 } = {}) {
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

const V_TR = "Instagram, TikTok ve YouTube Shorts’a seçtiğin saatte otomatik paylaş; LinkedIn’e hızlı paylaş: video iner, açıklamayı kopyalar, yükleme sayfasını açarsın.";
const V_EN = "Post to Instagram, TikTok and YouTube Shorts automatically at the time you pick; quick-share to LinkedIn: the video downloads, you copy the caption and open the upload page.";
const H_TR = "YouTube Shorts, LinkedIn, Instagram ve TikTok’a hızlı paylaş: video iner, açıklamayı kopyalar, yükleme sayfasını açarsın.";
const H_EN = "Quick-share to YouTube Shorts, LinkedIn, Instagram and TikTok: the video downloads, you copy the caption and open the upload page.";
const TS_TR = "Kuyruğa taslak eklenir; videoyu onay adımında eklersin. LinkedIn’e hızlı paylaş: video iner, açıklamayı kopyalar, yükleme sayfasını açarsın.";
const TS_EN = "The draft is added to the queue; you add the video at the approval step. Quick-share to LinkedIn: the video downloads, you copy the caption and open the upload page.";
const G_TR = "Instagram’a seçtiğin saatte otomatik paylaş (Gönderi, Karusel ya da Hikâye); LinkedIn ve TikTok’a hızlı paylaş: görseller iner, açıklamayı kopyalar, paylaşım sayfasını açarsın.";
const G_EN = "Post to Instagram automatically at the time you pick (Post, Carousel or Story); quick-share to LinkedIn and TikTok: the images download, you copy the caption and open the share page.";
const ORAN_TR = "16:9 video Shorts sayılmaz; Shorts için Oran’ı 9:16 ya da 1:1 yap.", ORAN_EN = "A 16:9 video doesn’t count as a Short; for Shorts, set Ratio to 9:16 or 1:1.";
const YT_IP = "YouTube Shorts için video en çok 3 dakika, dikey ya da kare olmalı.";

/* ---------- a) giriş metni ---------- */
test("a1) Video: liste okunurken giriş gizli; liste gelince gerçek çiplerden (otomatik + hızlı) yazılır; TR + EN", async () => {
  for (const [dil, beklenen] of [["tr", V_TR], ["en", V_EN]]) {
    const { kart } = kopruKur({ dil });
    assert.equal(giris(kart).hidden, true, "liste gelmeden gizli");
    await bekle(5);
    assert.equal(giris(kart).hidden, false);
    assert.equal(giris(kart).textContent, beklenen, dil);
    assert.ok(!/bağlıysa|if connected/.test(giris(kart).textContent));
  }
});

test("a2) Video: otomatik kanal yoksa yalnız hızlı yarı (büyük harfle başlar); Pro gerekli (kapalı çipler) de otomatik sayılmaz", async () => {
  for (const [dil, beklenen] of [["tr", H_TR], ["en", H_EN]]) {
    const { kart } = kopruKur({ dil, liste: "yok" }); await bekle(5);
    assert.equal(giris(kart).textContent, beklenen, dil);
  }
  const { kart } = kopruKur({ liste: "pro" }); await bekle(5);
  assert.equal(kanal(kart, "ig_reels").disabled, true, "Pro: otomatik çip görünür ama kapalı (aynı)");
  assert.equal(giris(kart).textContent, H_TR);
});

test("a3) taslak yolu (media_upload yok): taslak sözü + hızlı yarı; Video ve GENEL (AI Video / Editör) aynı; TR + EN", async () => {
  for (const [dil, beklenen] of [["tr", TS_TR], ["en", TS_EN]]) {
    const v = kopruKur({ dil, liste: "taslak" }); await bekle(5);
    assert.equal(giris(v.kart).textContent, beklenen, "video " + dil);
    const g = genelKur({ dil, liste: "taslak" }); await bekle(5);
    assert.equal(giris(g.kart).textContent, beklenen, "genel " + dil);
  }
});

test("a4) Görsel: varsayılan listede metin eskisiyle bayt bayt aynı; yalnız hızlı ve taslakta gerçek liste; TR + EN", async () => {
  for (const [dil, beklenen] of [["tr", G_TR], ["en", G_EN]]) {
    const { kart } = kopruKur({ dil, vid: false, aspect: "4:5" }); await bekle(5);
    assert.equal(giris(kart).textContent, beklenen, dil);
  }
  const y = kopruKur({ vid: false, liste: "yok" }); await bekle(5);
  assert.equal(giris(y.kart).textContent, "LinkedIn, Instagram ve TikTok’a hızlı paylaş: görseller iner, açıklamayı kopyalar, paylaşım sayfasını açarsın.");
  const t = kopruKur({ vid: false, liste: "taslak", dil: "en" }); await bekle(5);
  assert.equal(giris(t.kart).textContent, "The draft is added to the queue; you add the images at the approval step. Quick-share to LinkedIn and TikTok: the images download, you copy the caption and open the share page.");
});

test("a5) AI Video / Editör (GENEL): medya ve yalnız hızlı listede Video ile aynı cümle; _giris saf", async () => {
  for (const [dil, v, h] of [["tr", V_TR, H_TR], ["en", V_EN, H_EN]]) {
    const g = genelKur({ dil }); await bekle(5);
    assert.equal(giris(g.kart).textContent, v, dil);
    const y = genelKur({ dil, liste: "yok" }); await bekle(5);
    assert.equal(giris(y.kart).textContent, h, dil);
  }
  const { SmcYayin } = genelKur();
  assert.equal(SmcYayin._giris(["Instagram"], ["LinkedIn"], false), "Instagram’a seçtiğin saatte otomatik paylaş; LinkedIn’e hızlı paylaş: video iner, açıklamayı kopyalar, yükleme sayfasını açarsın.");
  assert.equal(SmcYayin._giris(["TikTok"], [], false), "TikTok’a seçtiğin saatte otomatik paylaş.");
  assert.equal(SmcYayin._giris([], ["LinkedIn"], false), "LinkedIn’e hızlı paylaş: video iner, açıklamayı kopyalar, yükleme sayfasını açarsın.");
  assert.equal(SmcYayin._giris(["Instagram"], [], true), "Kuyruğa taslak eklenir; videoyu onay adımında eklersin.");
});

test("a6) WebM: Instagram çipleri kapanır ve girişte de geçmez (kısa WebM nedeni görünür)", async () => {
  const { kart } = kopruKur({ fmt: "webm" }); await bekle(5);
  assert.equal(kanal(kart, "ig_reels").disabled, true);
  assert.equal(giris(kart).textContent, "TikTok ve YouTube Shorts’a seçtiğin saatte otomatik paylaş; LinkedIn’e hızlı paylaş: video iner, açıklamayı kopyalar, yükleme sayfasını açarsın.");
  assert.equal(kart.querySelector(".kr-yy-webm").hidden, false);
});

/* ---------- b) Yayın kuyruğunda aç ---------- */
test("b1) 'Kuyrukta planla' → 'Yayın kuyruğunda aç' / 'Open in publish queue'; dış bağlantı simgesi metnin ardında; davranış aynı (?ek=)", async () => {
  for (const [dil, m, yol] of [["tr", "Yayın kuyruğunda aç", "/yayin-kuyrugu?ek=ek1"], ["en", "Open in publish queue", "/en/publish-queue?ek=ek1"]]) {
    const { kart, ekler, location } = kopruKur({ dil }); await bekle(5);
    const pb = planlaD(kart);
    assert.equal(pb.textContent, m);
    assert.equal(pb.cocuk.at(-1).tagName, "SVG", "simge metnin ardında");
    assert.ok(pb.cocuk.at(-1).sinifVar("kr-yy-dis"));
    assert.equal(pb.cocuk.filter((x) => x.tagName === "SVG").length, 1, "tek simge (eski 'ekle' artısı yok)");
    pb.click();
    assert.ok(await bitene(() => location.href !== "/video"));
    assert.equal(location.href, yol);
    assert.equal(ekler.length, 1);
    assert.equal(ekler[0].k.tur, "video");
  }
  assert.ok(!YY.includes("T('Kuyrukta planla'") && !YY.includes("Schedule in queue"));
});

/* ---------- c) kayıt desteklenmiyor ---------- */
test("c1) videoFormat yok: gönder ve 'Yayın kuyruğunda aç' baştan pasif; neden görünür + aria-describedby; tıklama göndermez; WebM sözü gizli", async () => {
  for (const [dil, m] of [["tr", "Bu tarayıcı video kaydını desteklemiyor; kareleri PNG olarak indirebilirsin."], ["en", "This browser can’t record video; you can still download frames as PNG."]]) {
    const { d, kart, istek, uretim, duy } = kopruKur({ dil, fmt: null }); await bekle(5);
    const gb = gonderD(kart), pb = planlaD(kart);
    assert.equal(gb.getAttribute("aria-disabled"), "true");
    assert.equal(pb.getAttribute("aria-disabled"), "true");
    assert.equal(neden(kart).hidden, false);
    assert.equal(neden(kart).textContent, m);
    assert.deepEqual(dbyMetin(d, gb), [m]);
    assert.deepEqual(dbyMetin(d, pb), [m]);
    assert.equal(kart.querySelector(".kr-yy-webm").hidden, true, "WebM sözü yanlış olurdu");
    const once = istek.length;
    gb.click(); pb.click(); await bekle(10);
    assert.equal(istek.length, once, "ağ isteği yok");
    assert.equal(uretim.n, 0, "dışa aktarma yok");
    /* inceleme #1: pasif tıklamayı kit (bilesenler.js, aria-disabled) yakalama aşamasında keser; kartın tıklama dalı yok */
    assert.ok(!duy.includes(m), "pasif tıklamada ayrı duyuru yok (neden aria-describedby ile okunur)");
    /* inceleme #2: neden formdan önce, giriş metninin yerinde uyarı */
    assert.equal(giris(kart).textContent, m);
    assert.equal(giris(kart).hidden, false);
    assert.ok(giris(kart).sinifVar("not") && giris(kart).sinifVar("not-uyari") && !giris(kart).sinifVar("ipucu"));
  }
  const n = kopruKur({}); await bekle(5);
  assert.ok(giris(n.kart).sinifVar("ipucu") && !giris(n.kart).sinifVar("not-uyari"), "kayıt destekliyken giriş ipucu");
});

test("c2) inceleme #1: gönder/planla tıklama dinleyicisinde pasif dal yok (kit aria-disabled tıklamayı keser)", () => {
  assert.ok(!/else if\(!is&&!nedenP\.hidden\)S\.durum/.test(YY));
  assert.ok(YY.includes("gb.addEventListener('click',function(){if(!c.pasifMi(gb))gonder()});"));
  assert.ok(YY.includes("pb.addEventListener('click',function(){if(!c.pasifMi(pb))planla()});"));
});

test("a7) inceleme #3: liste hatası → Tekrar dene okurken eski giriş metni gizli; liste gelince yeniden yazılır", async () => {
  const { kart, istek } = kopruKur({ liste: "hata" }); await bekle(5);
  assert.equal(giris(kart).hidden, false, "liste yokken hızlı paylaş yarısı görünür");
  const tk = cikti(kart).querySelector("button.kr-yy-tekrar");
  assert.ok(tk, "Tekrar dene var");
  tk.click();
  assert.equal(giris(kart).hidden, true, "okunurken eski metin gizli");
  assert.equal(kart.querySelector(".kr-yy-yukleniyor").hidden, false);
  assert.ok(await bitene(() => !giris(kart).hidden));
  assert.equal(giris(kart).textContent, V_TR);
  assert.equal(istek.filter((x) => x.yol === "/publish/jobs" && x.yontem === "GET").length, 2);
});

/* ---------- d) kanal seçili değil ---------- */
test("d1) kanal seçili değilken gönder pasif ve nedeni okunur; seçilince açılır; 'Yayın kuyruğunda aç' etkilenmez; TR + EN", async () => {
  for (const [dil, m] of [["tr", "Önce en az bir kanal seç."], ["en", "Choose at least one channel first."]]) {
    const { d, kart, istek } = kopruKur({ dil }); await bekle(5);
    const gb = gonderD(kart);
    assert.equal(gb.getAttribute("aria-disabled"), null, "varsayılan seçimle açık");
    assert.equal(neden(kart).hidden, true);
    sec(kart, "ig_reels", false);
    assert.equal(gb.getAttribute("aria-disabled"), "true");
    assert.equal(neden(kart).textContent, m);
    assert.deepEqual(dbyMetin(d, gb), [m]);
    assert.equal(planlaD(kart).getAttribute("aria-disabled"), null);
    const once = istek.length; gb.click(); await bekle(5);
    assert.equal(istek.length, once);
    assert.equal(kart.querySelector(".kr-yy-hata").hidden, true, "eski tıklama hatası yerine baştan neden");
    sec(kart, "linkedin", true);
    assert.equal(gb.getAttribute("aria-disabled"), null);
    assert.equal(gb.getAttribute("aria-describedby"), null);
    assert.equal(neden(kart).hidden, true);
  }
});

test("d2) gönderim bitince düğme yeniden gonderDurum'la açılır (pasif kalmaz); GENEL kipte de çalışır", async () => {
  const { kart, istek } = kopruKur({ liste: "medya" }); await bekle(5);
  gonderD(kart).click();
  assert.ok(await bitene(() => cikti(kart).textContent));
  await bekle(5);
  assert.ok(istek.some((x) => x.yol === "/publish/media"));
  assert.equal(gonderD(kart).getAttribute("aria-disabled"), null);
  const g = genelKur(); await bekle(5);
  sec(g.kart, "ig_reels", false);
  assert.equal(gonderD(g.kart).getAttribute("aria-disabled"), "true");
  assert.equal(neden(g.kart).textContent, "Önce en az bir kanal seç.");
});

/* ---------- e) 16:9 + YouTube ---------- */
test("e1) 16:9 + otomatik YouTube: uyarı görünür, çip nedeni okur, gönder açık; 9:16'da uyarı yok; TR + EN", async () => {
  for (const [dil, m] of [["tr", ORAN_TR], ["en", ORAN_EN]]) {
    const { d, kart } = kopruKur({ dil, aspect: "16:9" }); await bekle(5);
    assert.equal(oranP(kart).hidden, true, "YouTube seçili değil");
    sec(kart, "youtube", true);
    assert.equal(oranP(kart).hidden, false);
    assert.equal(oranP(kart).textContent, m);
    assert.ok(oranP(kart).sinifVar("not-uyari"));
    assert.deepEqual(dbyMetin(d, kanal(kart, "youtube")), [m]);
    assert.equal(gonderD(kart).getAttribute("aria-disabled"), null, "gönderimi durdurmaz");
    sec(kart, "youtube", false);
    assert.equal(oranP(kart).hidden, true);
    assert.equal(kanal(kart, "youtube").getAttribute("aria-describedby"), null);
  }
  const n = kopruKur({ aspect: "9:16" }); await bekle(5); sec(n.kart, "youtube", true);
  assert.equal(oranP(n.kart).hidden, true);
});

test("e2) hızlı YouTube Shorts: 9:16'da sabit ipucu kalır; 16:9'da ipucu yerini uyarıya bırakır; Oran değişince yenilenir", async () => {
  const { d, kart, kopru } = kopruKur({ liste: "yok" }); await bekle(5);
  assert.ok(kanal(kart, "yt_shorts").checked);
  const ip = kart.querySelector(".kr-yy-elle-ip");
  assert.ok(ip.textContent.includes(YT_IP));
  assert.equal(oranP(kart).hidden, true);
  // Oran seçimi kendi dinleyicisinde st.t.aspect'i yazar, olay belgeye kabarır
  kopru.st.t.aspect = "16:9";
  const se = d.createElement("select"); se.className = "st-girdi kr-oran-sec";
  (d.dinle.change || []).forEach((f) => f({ type: "change", target: se }));
  assert.equal(oranP(kart).hidden, false);
  assert.ok(!ip.textContent.includes(YT_IP), "ipucu tekrar edilmez");
  kopru.st.t.aspect = "1:1";
  (d.dinle.change || []).forEach((f) => f({ type: "change", target: { name: "kr_oran" } }));
  assert.equal(oranP(kart).hidden, true);
  assert.ok(ip.textContent.includes(YT_IP));
  // ilgisiz değişiklik dokunmaz
  kopru.st.t.aspect = "16:9";
  (d.dinle.change || []).forEach((f) => f({ type: "change", target: d.createElement("input") }));
  assert.equal(oranP(kart).hidden, true);
});

test("e3) Görsel ve GENEL kipte Shorts uyarısı yok", async () => {
  const g = kopruKur({ vid: false, aspect: "16:9", liste: "yok" }); await bekle(5);
  assert.equal(oranP(g.kart).hidden, true);
  const a = genelKur({ liste: "yok" }); await bekle(5);
  assert.equal(oranP(a.kart).hidden, true);
});

/* ---------- f) gizli sekme ---------- */
test("f1) kayıt sırasında sekme gizlendi: yönlendirme yok, uyarı + Yeniden kaydet / Bu hâliyle aç; Bu hâliyle aç aynı kaydı kuyruğa götürür", async () => {
  for (const [dil, m, yk, ba, yol] of [["tr", "Kayıt sırasında sekmeden çıktın; videoda takılma olabilir. Yeniden kaydet ya da bu hâliyle yayın kuyruğunda aç.", "Yeniden kaydet", "Bu hâliyle aç", "/yayin-kuyrugu?ek=ek1"],
    ["en", "You left this tab during recording; the video may stutter. Record again, or open it in the publish queue as it is.", "Record again", "Open as it is", "/en/publish-queue?ek=ek1"]]) {
    const { kart, ekler, location, uretim, duy } = kopruKur({ dil, gizli: true }); await bekle(5);
    planlaD(kart).click();
    assert.ok(await bitene(() => cikti(kart).textContent));
    assert.equal(location.href, "/video", "yönlendirilmedi");
    assert.equal(ekler.length, 0, "kayıt saklanmadı (karar bekliyor)");
    assert.ok(cikti(kart).textContent.startsWith(m));
    assert.ok(cikti(kart).sinifVar("not-uyari"));
    assert.equal(duy.includes(m), false, "kv2ux2: yalnız kartın canlı bölgesi okur");
    const [yb, db] = cikti(kart).querySelectorAll("button");
    assert.equal(yb.textContent, yk); assert.equal(db.textContent, ba);
    assert.equal(planlaD(kart).getAttribute("aria-disabled"), null, "iş bitti, düğmeler açık");
    db.click();
    assert.ok(await bitene(() => location.href !== "/video"));
    assert.equal(location.href, yol);
    assert.equal(ekler.length, 1); assert.equal(uretim.n, 1, "yeniden kayıt yok");
  }
  const y = kopruKur({ gizli: true }); await bekle(5);
  planlaD(y.kart).click(); assert.ok(await bitene(() => cikti(y.kart).textContent));
  cikti(y.kart).querySelector("button.kr-yy-tekrar").click();
  assert.ok(await bitene(() => y.uretim.n === 2), "Yeniden kaydet yeniden dışa aktarır");
});

test("f4) inceleme #4: uyarıdan sonra kurgu değiştiyse Bu hâliyle aç eski kaydı götürmez, yeniden kaydı önerir; TR + EN", async () => {
  for (const [dil, m] of [["tr", "Kayıttan sonra videoyu değiştirdin; bu kayıt güncel değil. Güncel hâli için yeniden kaydet."],
    ["en", "You changed the video after recording; this recording is out of date. Record again to use the current version."]]) {
    const { kart, kopru, ekler, location, uretim, duy } = kopruKur({ dil, gizli: true });
    let metin = "Sahne 1";
    kopru.proje = () => ({ aspect: "9:16", scenes: [{ text: metin, image: null }] });
    await bekle(5);
    planlaD(kart).click(); assert.ok(await bitene(() => cikti(kart).textContent));
    metin = "Sahne 1 (düzeltildi)";
    cikti(kart).querySelector("button.kr-yy-devam").click(); await bekle(10);
    assert.equal(ekler.length, 0, "eski kayıt saklanmadı");
    assert.equal(location.href.includes("?ek="), false, "yönlendirme yok");
    assert.equal(cikti(kart).textContent.startsWith(m), true);
    assert.equal(duy.includes(m), false, "kv2ux2: yalnız kartın canlı bölgesi okur");
    const bt = cikti(kart).querySelectorAll("button");
    assert.equal(bt.length, 1); assert.ok(bt[0].sinifVar("kr-yy-tekrar"));
    bt[0].click();
    assert.ok(await bitene(() => uretim.n === 2), "Yeniden kaydet yeniden dışa aktarır");
  }
  /* aynı proje (başvurular aynı, nesne yeni) → aynı kayıt kuyruğa gider */
  const img = {}, a = kopruKur({ gizli: true });
  a.kopru.proje = () => ({ aspect: "9:16", logo: img, scenes: [{ text: "x", image: img }] });
  await bekle(5);
  planlaD(a.kart).click(); assert.ok(await bitene(() => cikti(a.kart).textContent));
  cikti(a.kart).querySelector("button.kr-yy-devam").click();
  assert.ok(await bitene(() => a.location.href !== "/video"));
  assert.equal(a.uretim.n, 1);
});

test("f5) inceleme #4: Bu hâliyle aç sürerken iş meşgul: Yayınla ve Yayın kuyruğunda aç pasif; saklama başarısızsa (indirme yolu) yeniden açılır", async () => {
  const { kart, kopru } = kopruKur({ gizli: true }); await bekle(5);
  let bitir; kopru.ekKaydet = () => new Promise((_ok, red) => { bitir = red; });
  planlaD(kart).click(); assert.ok(await bitene(() => cikti(kart).textContent));
  cikti(kart).querySelector("button.kr-yy-devam").click();
  assert.equal(gonderD(kart).getAttribute("aria-disabled"), "true");
  assert.equal(planlaD(kart).getAttribute("aria-disabled"), "true");
  bitir(new Error("depo"));
  assert.ok(await bitene(() => gonderD(kart).getAttribute("aria-disabled") === null));
  assert.equal(planlaD(kart).getAttribute("aria-disabled"), null);
  assert.ok(cikti(kart).textContent.startsWith("Tarayıcı dosyayı saklayamadı"));
});

test("f2) sekme gizlenmediyse ya da KE.gizliIzle yoksa eskisi gibi doğrudan kuyruğa gider", async () => {
  for (const gizli of [false, null]) {
    const { kart, location, ekler } = kopruKur({ gizli }); await bekle(5);
    planlaD(kart).click();
    assert.ok(await bitene(() => location.href !== "/video"), String(gizli));
    assert.equal(location.href, "/yayin-kuyrugu?ek=ek1");
    assert.equal(ekler.length, 1);
  }
});

test("f3) kaynak: gizliIzle yalnız video yolunda, dışa aktarmadan önce başlar; ret yolunda dinleyici kalkar; kvux6 kayitBitti yönlendirmeden önce", () => {
  const pl = YY.slice(YY.indexOf("  function planla(gecti){"), YY.indexOf("  function gizliUyar("));
  const gzI = pl.indexOf("gz=KE.gizliIzle()"), exI = pl.indexOf("M.exportVideo(");
  assert.ok(gzI > 0 && gzI < exI);
  assert.ok(pl.includes("if(typeof KE.gizliIzle==='function')gz=KE.gizliIzle();"));
  assert.ok(pl.includes("if(gz){gz.bitir();gz=null}"), "ret yolunda dinleyici kalkar");
  assert.ok(pl.indexOf("KE.kayitBitti()") < pl.indexOf("if(gizli){ilKapat();gizliUyar(kay,tid,st0,pj);return null}"));
  assert.ok(pl.indexOf("pj=c.proje();") > gzI && pl.indexOf("pj=c.proje();") < exI, "kayıt anının projesi dışa aktarmadan önce alınır");
  assert.ok(YY.indexOf("location.href=KUYRUK") > YY.indexOf("  function kuyrugaGit("));
});

/* ---------- g) değişmeyenler + ?v ---------- */
test("g1) değişmeyenler: AI etiketi metinleri, AI Video 'siz' notu, kanal kuralları; satır içi stil / innerHTML yok", () => {
  assert.ok(YY.includes("tt_opts:T('TikTok paylaşım ayarları eksik: kimlerin görebileceğini seç, sonra onayla.'"));
  assert.ok(YY.includes("form.appendChild(el('p','ipucu kr-yy-ai-ip',T('İşaretliyse paylaşımda açıklamanın sonuna eklenir; TikTok’ta ayrıca “Yapay zekâ ile üretildi” etiketi açılır.'"));
  assert.ok(YY.includes("if(c.MUZIK)form.appendChild(el('p','not not-uyari kr-yy-muzik',T('Kendi müziğinizi kullandınız; yayın hakkınız olduğundan emin olun.'"));
  assert.ok(YY.includes("var aiuP=el('p','ipucu kr-yy-aiu',T('Bu video gerçekçi AI görüntü içerdiği için Instagram ve LinkedIn’e otomatik paylaşım kapalı"));
  assert.ok(YY.includes("if(c.AIU&&(p.p==='instagram'||p.p==='linkedin'))return;"));
  assert.ok(YY.includes("function taslakMi(){return !!liste&&!liste.media_upload}"));
  assert.equal(/\.innerHTML|insertAdjacentHTML\(|\.style\.|setAttribute\('style'/.test(YY), false);
});

test("g2) ?v: studyo-kurgu-yayin.js f23 (Video, Görsel, AI Video, Editör; TR + EN), tek; eski f22 / f21 / f20 yok", () => {
  for (const f of ["gorsel.html", "en/visual.html", "video.html", "en/video.html", "ai-video.html", "en/ai-video.html", "editor.html", "en/editor.html"]) {
    const h = oku(f);
    assert.equal(h.split('/assets/studyo-kurgu-yayin.js?v=f34" defer').length - 1, 1, f);
    assert.equal(/studyo-kurgu-yayin\.js\?v=f2[012]"/.test(h), false, f);
  }
});
