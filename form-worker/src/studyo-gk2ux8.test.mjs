// node --test src/studyo-gk2ux8.test.mjs — 30.12 Görsel ve karusel gk2ux8: LinkedIn'e PDF, tek açıklama, görsel kaynakları açıklamaya eklenir.
// 1) sonuçtaki "Gönderi açıklaması" (gerçek KU aciklamaKur + ackYaz) ile Yayınla kartının alanı iki yönde eşit; Geçmiş'e giden durum son metin; döngü ve gereksiz yazma yok.
// 2) LinkedIn + 2+ slayt PDF indirir; tek görsel, TikTok ve Video bugünkü gibi; PDF kurulamazsa görseller iner ve nedeni yazar.
// 3) "Açıklamaya ekle" + Geri al, 2200 sınırı, "Eklendi"; yalnız Görsel. 4) CSS ve ?v. Sahte DOM ve sahte ağ; gerçek AI/yayın çağrısı yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KOK = process.env.GK2UX8_KOK, js = (f) => (KOK ? readFileSync(KOK + "/" + f, "utf8") : oku("assets/" + f)); /* taban denemesi: GK2UX8_KOK=<eski assets klasörü> */
const YY = js("studyo-kurgu-yayin.js"), KE = js("studyo-kurgu-ek.js"), GC = oku("assets/studyo-gorsel.css"), KU = js("studyo-kurgu.js"), KD = oku("assets/kurgu-degis.js");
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
    if (yol === "/publish/jobs" && yontem === "POST") return cevap(200, { ok: true, job: { id: istek.length } });
    if (/\/publish\/jobs\/\d+\/(submit|approve)$/.test(yol)) return cevap(200, { ok: true });
    if (yol === "/app/profile") return cevap(200, { ok: true, user: { profile: { ai_etiket: "kapali" } } });
    return cevap(404, { ok: false, error: "not_found" });
  };
  return { fetch, istek };
}

/* ---------- kurulum: köprülü kip (Görsel / Video) ---------- */
function kopruKur({ dil = "tr", vid = false, n = 7, medya = false, medya503 = false, png = null, kopru: ek = null, oran = "4:5", buyuk = 0, motor = true } = {}) {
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
  const { fetch, istek } = ag({ medya, medya503 });
  let jn = 0;
  const ilk = d.createElement; d.createElement = (t) => { const x = ilk(t); if (t === "canvas" && buyuk) x.toBlob = (cb, tur) => { const i = ++jn; setTimeout(() => cb({ size: i === buyuk ? 26 * 1024 * 1024 : 1000, type: tur }), 0); }; return x; };
  const ctx = { document: d, navigator: {}, location: { pathname: vid ? "/video" : "/gorsel" }, fetch, setTimeout, clearTimeout, Promise, URL, TextEncoder, console,
    Event: class { constructor(t, o) { this.type = t; Object.assign(this, o); } }, AbortController, btoa, crypto: globalThis.crypto,
    createImageBitmap: () => Promise.resolve({ width: 1080, height: 1350, close() {} }),
    sessionStorage: { getItem: (k) => (k === "smc-oturum" ? TOK : null) }, localStorage: { getItem: () => null },
    Studyo: { kurguKopru: kopru, durum: (m) => duy.push(m), kopyala: (m, ok) => { kop.push(m); if (ok) ok(); }, dil: () => dil } };
  ctx.window = ctx;
  vm.runInNewContext(YY, ctx, { filename: "studyo-kurgu-yayin.js" });
  const kart = panel.querySelector(".kr-yayin");
  return { d, kart, duy, istek, indir, git, kopru, bl, kop };
}const kanal = (k, ad) => k.querySelectorAll("input").find((i) => i.type === "checkbox" && i.value === ad);
function sec(k, ad, v) { const i = kanal(k, ad); if (i.checked === v) return; i.checked = v; i.dispatchEvent({ type: "change" }); }
const secili = async (k, l) => { await bekle(5); for (const i of k.querySelectorAll("input")) if (i.type === "checkbox" && /^(ig_|linkedin|tiktok|tt_|youtube|yt_)/.test(String(i.value))) sec(k, i.value, l.includes(i.value)); };
const gonderD = (k) => k.querySelector(".kr-yy-gonder"), hizli = (k) => k.querySelector(".kr-yy-hizli");
async function gonder(k) { gonderD(k).click(); for (let i = 0; i < 60; i++) { await bekle(2); if (hizli(k) && !hizli(k).hidden && hizli(k).textContent) break; } await bekle(20); }
const yaz = (ta, v) => { ta.value = v; ta.dispatchEvent({ type: "input", bubbles: true }); };
const adimlar = (k) => hizli(k).querySelectorAll("p").filter((p) => p.sinifVar("kr-yy-hz-adim") || p.sinifVar("kr-yy-hz-yer")).map((p) => p.textContent);
const dugmeler = (k) => hizli(k).querySelector(".kr-yy-hz-sira").querySelectorAll("button").map((b) => b.textContent);

/* ---------- 1) tek açıklama: KU'nun gerçek alanı ve ackYaz'ı köprüye bağlı ---------- */
function esitKur(o = {}) {
  const K = { kayit: [], yazim: 0 };
  const r = kopruKur({ ...o, kopru: (kopru, { d, el, kr }) => {
    const c = vm.createContext({ MOD: "gorsel", UZ_ACK: 2200, T: kopru.T, EN: kopru.EN, st: kopru.st, el, d, String, Array, Math, KE: kopru.KE, setTimeout: () => 0, clearTimeout() {},
      Event: class { constructor(t, x) { this.type = t; Object.assign(this, x); } }, senkron() {}, ozetYaz() {}, kayitZamanla() { K.kayit.push(kopru.st.aciklama); }, sayacYaz() {}, ackZamanla() {}, ackOlc: () => null, ackSinir() {} });
    vm.runInContext(["var AK=null;", fn(KU, "aciklamaKur"), ...(/\nfunction ackYaz\(/.test(KU) ? [fn(KU, "ackYaz"), fn(KU, "kaynakBak")] : [])].join("\n"), c);
    kr.appendChild(c.aciklamaKur(null)); if (c.ackYaz) kopru.ackYaz = c.ackYaz;
  } });
  const ku = r.d.body.querySelectorAll("textarea").find((x) => x.sinifVar("kr-ack")), yy = r.kart.querySelectorAll("textarea").find((x) => !x.sinifVar("kr-ack"));
  for (const x of [ku, yy]) { let v = x.value; Object.defineProperty(x, "value", { get: () => v, set: (n) => { v = n; if (K.izle) K.yaz.push(x === ku ? "ku" : "yy"); } }); }
  return { ...r, K, ku, yy };
}
for (const vid of [false, true]) for (const dil of ["tr", "en"]) test(`1a) ${vid ? "Video" : "Görsel"} ${dil}: sırayla yazılan son metin iki alanda da durur ve Geçmiş durumuna o gider`, () => {
  const { ku, yy, K, kopru } = esitKur({ vid, dil });
  assert.equal(yy.value, ku.value, "açılışta aynı");
  for (const [ta, m] of [[ku, "AAA"], [yy, "BBB"], [ku, "CCC"], [yy, "DDD"], [yy, ""], [ku, "EEE\n#son"]]) {
    yaz(ta, m); assert.equal(ku.value, m); assert.equal(yy.value, m); assert.equal(kopru.st.aciklama, m); assert.equal(K.kayit.at(-1), m, "Geçmiş");
  }
});
test("1b) yazılan alanın değeri programla yeniden yazılmaz (imleç zıplamaz); aynı değerde kayıt tetiklenmez", () => {
  const { ku, yy, K, kopru } = esitKur();
  ku.value = "bir"; K.izle = true; K.yaz = []; ku.dispatchEvent({ type: "input", bubbles: true }); assert.deepEqual(K.yaz, ["yy"], "yalnız karşı alan yazılır");
  K.izle = false; yy.value = "iki"; K.izle = true; K.yaz = []; const n = K.kayit.length; yy.dispatchEvent({ type: "input", bubbles: true });
  assert.deepEqual(K.yaz, ["ku"]); assert.equal(K.kayit.length, n + 1, "bir yazış bir kayıt");
  kopru.ackYaz("iki"); assert.equal(K.kayit.length, n + 1); assert.deepEqual(K.yaz, ["ku"]);
});
test("1c) açıklama alanı ekranda yoksa ackYaz durumu ve Geçmiş kaydını yine günceller", () => {
  const { ku, kopru, K } = esitKur(); ku.remove(); kopru.ackYaz("dışarıdan"); assert.equal(kopru.st.aciklama, "dışarıdan"); assert.equal(K.kayit.at(-1), "dışarıdan");
});

/* ---------- 2) LinkedIn PDF ---------- */
const PDF = { size: 4096, type: "application/pdf" };
const pdfli = (o = {}) => { const al = []; return { al, r: kopruKur({ ...o, kopru: (k) => { k.pdfYap = (l) => { al.push(l); return o.pdfHata ? Promise.reject(new Error("x")) : Promise.resolve(o.pdfBos ? null : PDF); }; } }) }; };
test("2a) yalnız LinkedIn + 7 slayt: tek PDF iner, adım LinkedIn'deki düğmenin adını söyler, ikinci eylem 'Görselleri indir'; TR + EN", async () => {
  for (const [dil, dugme, adim, yer, sira, duyuru] of [
    ["tr", "PDF’i indir ve paylaş", /^PDF indirmesi başladı\. LinkedIn’de Belge ekle’yi seç, PDF’i yükle\./, /“Daha fazla” \(\+\).*“Belge”.*başlık/, ["PDF’i yeniden indir", "Görselleri indir", "Yalnız kopyala"], /PDF indirmesi başladı/],
    ["en", "Download and share PDF", /^PDF download started\. On LinkedIn, choose Add a document and upload the PDF\./, /“More” \(\+\).*“Document”.*title/, ["Download the PDF again", "Download the images", "Copy only"], /PDF download started/]]) {
    const { al, r } = pdfli({ dil }); await secili(r.kart, ["linkedin"]); assert.equal(gonderD(r.kart).textContent, dugme);
    await gonder(r.kart);
    assert.deepEqual(r.indir, ["smc-sepet.pdf"]); assert.equal(r.bl[0], PDF); assert.equal(al.length, 1); assert.equal(al[0].length, 7); assert.equal(al[0][0].type, "image/jpeg", "hazır JPEG'lerden kurulur");
    const a = adimlar(r.kart); assert.equal(a.length, 2); assert.match(a[0], adim); assert.match(a[1], yer); assert.deepEqual(dugmeler(r.kart), sira);
    assert.ok(r.duy.some((m) => duyuru.test(m)), r.duy.join(" | ")); assert.ok(!/indirildi|downloaded/i.test(hizli(r.kart).textContent));
    hizli(r.kart).querySelector(".kr-yy-indir").click(); await bekle(20); assert.equal(r.indir.length, 8); assert.equal(r.indir[1], "smc-sepet-01.jpg");
    hizli(r.kart).querySelector(".kr-yy-pdf").click(); await bekle(20); assert.equal(r.indir.at(-1), "smc-sepet.pdf"); assert.equal(al.length, 1, "PDF bir kez kurulur");
    assert.equal(r.istek.filter((x) => x.yontem === "POST").length, 0, "yayın ucu çağrılmaz");
  }
});
test("2b) LinkedIn + TikTok: önce PDF, sonra görseller; kutu ikisini ayrı söyler", async () => {
  const { r } = pdfli(); await secili(r.kart, ["linkedin", "tt_elle"]); assert.equal(gonderD(r.kart).textContent, "Dosyaları indir ve paylaş"); await gonder(r.kart);
  assert.equal(r.indir[0], "smc-sepet.pdf"); assert.equal(r.indir.length, 8);
  const a = adimlar(r.kart); assert.equal(a.length, 3); assert.match(a[2], /^TikTok için 7 görselin indirmesi de başladı\./); assert.deepEqual(dugmeler(r.kart), ["PDF’i yeniden indir", "Görselleri yeniden indir", "Yalnız kopyala"]);
});
test("2c) tek görsel, yalnız TikTok ve köprüde pdfYap yoksa bugünkü gibi görsel iner", async () => {
  const t = pdfli({ n: 1 }); await secili(t.r.kart, ["linkedin"]); assert.equal(gonderD(t.r.kart).textContent, "Görseli indir ve paylaş"); await gonder(t.r.kart);
  assert.equal(t.al.length, 0); assert.equal(t.r.indir.length, 1); assert.match(t.r.indir[0], /\.jpg$/); assert.match(adimlar(t.r.kart)[0], /^Görselin indirmesi başladı/);
  const k = pdfli(); await secili(k.r.kart, ["tt_elle"]); assert.equal(gonderD(k.r.kart).textContent, "Görselleri indir ve paylaş"); await gonder(k.r.kart); assert.equal(k.al.length, 0); assert.equal(k.r.indir.length, 7); assert.deepEqual(dugmeler(k.r.kart), ["Görselleri yeniden indir", "Yalnız kopyala"]);
  const e = kopruKur(); await secili(e.kart, ["linkedin"]); await gonder(e.kart); assert.equal(e.indir.length, 7);
});
test("2d) PDF kurulamazsa iş durmaz: görseller iner, neden ve kod yazar; PDF düğmesi yok; TR + EN", async () => {
  for (const o of [{ pdfHata: true }, { pdfBos: true }, { pdfHata: true, dil: "en" }]) {
    const { r } = pdfli(o), en = o.dil === "en"; await secili(r.kart, ["linkedin"]); await gonder(r.kart);
    assert.equal(r.indir.length, 7); assert.ok(r.indir.every((x) => /\.jpg$/.test(x))); const a = adimlar(r.kart); assert.equal(a.length, 1);
    assert.match(a[0], en ? /^Couldn’t prepare the PDF\. The download of 7 images started instead;.*Code: pdf_hata$/ : /^PDF hazırlanamadı\. Bunun yerine 7 görselin indirmesi başladı;.*Kod: pdf_hata$/);
    assert.equal(hizli(r.kart).querySelector(".ck-durum__kod").textContent, en ? "Code: pdf_hata" : "Kod: pdf_hata"); assert.equal(hizli(r.kart).querySelector(".kr-yy-pdf"), null);
  }
});
test("2e) Video kartı: PDF yolu yok, düğme ve kutu aynı", async () => {
  const { al, r } = pdfli({ vid: true }); await secili(r.kart, ["linkedin"]); assert.equal(gonderD(r.kart).textContent, "Videoyu indir ve paylaş"); await gonder(r.kart);
  assert.equal(al.length, 0); assert.equal(r.indir.length, 1); assert.match(r.indir[0], /\.mp4$/); assert.deepEqual(dugmeler(r.kart), ["Videoyu yeniden indir", "Yalnız kopyala"]);
});
test("2f) kutu açıkken açıklama değişirse 'Yalnız kopyala' alandaki son metni kopyalar", async () => {
  const { r } = pdfli(); await secili(r.kart, ["linkedin"]); await gonder(r.kart); yaz(r.kart.querySelectorAll("textarea")[0], "son metin");
  hizli(r.kart).querySelector(".kr-yy-kopya").click(); assert.equal(r.kop.at(-1), "son metin");
});
test("2h) kutu açıkken açıklama boşalırsa eski metin kopyalanmaz: adım, bağlantı ve 'Yalnız kopyala' yenilenir; yazınca geri gelir; düğümler ve odak yerinde; TR + EN", async () => {
  for (const o of [{}, { dil: "en" }, { vid: true }, { pdfHata: true }, { n: 1 }]) {
    const { r } = pdfli(o), en = o.dil === "en"; await secili(r.kart, ["linkedin"]); await gonder(r.kart);
    const ta = r.kart.querySelectorAll("textarea")[0], kutu = hizli(r.kart), a = kutu.querySelector(".kr-yy-ac"), ib = kutu.querySelector(".kr-yy-indir"), ilk = kutu.textContent, ilkD = dugmeler(r.kart), duy = r.duy.length;
    const yap = en ? /paste the caption/ : /açıklamayı yapıştır/, kop = en ? "Copy only" : "Yalnız kopyala";
    assert.match(adimlar(r.kart)[0], yap); assert.match(a.textContent, en ? /^Copy and open/ : /^Kopyala ve /);
    ta.focus(); yaz(ta, "  "); a.click(); assert.deepEqual(r.kop, [], "boş açıklama kopyalanmaz");
    assert.ok(!yap.test(kutu.textContent), kutu.textContent); assert.ok(!dugmeler(r.kart).includes(kop)); assert.match(a.textContent, en ? /^Open/ : /^LinkedIn/); assert.equal(a.querySelector("svg"), null);
    yaz(ta, "yeni"); assert.equal(kutu.textContent, ilk); assert.deepEqual(dugmeler(r.kart), ilkD); a.click(); kutu.querySelector(".kr-yy-kopya").click(); assert.deepEqual(r.kop, ["yeni", "yeni"]);
    assert.equal(kutu.querySelector(".kr-yy-ac"), a); assert.equal(kutu.querySelector(".kr-yy-indir"), ib); assert.equal(r.d.activeElement, ta); assert.equal(r.duy.length, duy, "yeniden duyurulmaz");
  }
});
test("2i) açıklama boşken açılan kutu, sonuçtaki 'Gönderi açıklaması' yazılınca kopyalama eylemlerini alır", async () => {
  const { r } = pdfli(); r.kopru.st.aciklama = ""; const ta = r.kart.querySelectorAll("textarea")[0]; yaz(ta, ""); await secili(r.kart, ["linkedin"]); await gonder(r.kart);
  assert.deepEqual(dugmeler(r.kart), ["PDF’i yeniden indir", "Görselleri indir"]);
  const e = esitKur(); await secili(e.kart, ["linkedin"]); yaz(e.ku, ""); await gonder(e.kart); assert.ok(!dugmeler(e.kart).includes("Yalnız kopyala"));
  yaz(e.ku, "sonuçtan"); assert.equal(e.yy.value, "sonuçtan"); assert.ok(dugmeler(e.kart).includes("Yalnız kopyala")); hizli(e.kart).querySelector(".kr-yy-ac").click(); assert.equal(e.kop.at(-1), "sonuçtan");
});
test("2g) KU pdfYap: gerçek kurgu-degis üreticisiyle geçerli PDF (sayfa sayısı = slayt); bozuk JPEG'de reddeder", async () => {
  const jpg = (w, h) => new Blob([new Uint8Array([0xFF, 0xD8, 0xFF, 0xC0, 0, 17, 8, h >> 8, h & 255, w >> 8, w & 255, 3, 1, 17, 0, 2, 17, 0, 3, 17, 0, 0xFF, 0xD9])], { type: "image/jpeg" });
  const kd = vm.createContext({ Blob, Uint8Array, Math, String }); vm.runInContext(KD.match(/^var [^\n]*PDF_PT=[^\n]*/m)[0] + "\n" + ["pdfBayt", "pdfSayi", "jpegBilgi", "pdfYap"].map((a) => fn(KD, a)).join("\n"), kd);
  const w = { ckModul: { "kurgu-degis": { kur: () => kd } } }, c = vm.createContext({ window: w, MV: { "kurgu-degis.js": "f29" }, LZ: {}, ctx: {}, Promise, Uint8Array, Error });
  const cag = []; w.ckModulAl = (a, v) => { cag.push(a + "?v=" + v); return Promise.resolve(); };
  vm.runInContext(fn(KU, "pdfYap") + "\n" + fn(KU, "jpegBas"), c);
  const b = await c.pdfYap([jpg(1080, 1350), jpg(1080, 1350), jpg(1080, 1350)]), s = Buffer.from(await b.arrayBuffer()).toString("latin1");
  assert.match(s, /^%PDF-1\./); assert.match(s, /%%EOF\s*$/); assert.match(s, /\/Count 3\b/); assert.equal((s.match(/\/Type ?\/Page\b(?!s)/g) || []).length, 3); assert.deepEqual(cag, ["kurgu-degis.js?v=f29"]);
  await assert.rejects(() => c.pdfYap([new Blob(["x"])]));
});

/* ---------- 3) Açıklamaya ekle ---------- */
function ekKur({ en = false, vid = false, ack = "Metin", kaynak = null, kit = true } = {}) {
  const d = belge(en ? "en" : "tr"), T = en ? (a, b) => b : (a) => a, K = { durum: [], yaz: [], toast: [], m: kaynak || (en ? "Photo by Ann on Pexels" : "Fotoğraf: Ann (Pexels)") };
  const el = (t, c, m) => { const x = d.createElement(t); if (c) x.className = c; if (m != null) x.textContent = m; return x; };
  const dugme = (c, ik, m, ad) => { const b = el("button", "btn " + c); if (ik) b.appendChild(el("svg", "ikon")); if (m) b.appendChild(el("span", null, m)); if (ad) b.setAttribute("aria-label", ad); return b; };
  const window = { addEventListener() {}, Studyo: {} };
  if (kit) window.ck = { baslat() {}, toast: (o) => { const e = d.body.appendChild(d.createElement("div")), t = { o, el: e, acik: true, kapat() { t.acik = false; e.remove(); } }; K.toast.push(t); return t; } };
  const st = { aciklama: ack, sahneler: [{}, {}], t: {} };
  const ctx = { T, EN: en, VID: vid, MOD: vid ? "video" : "gorsel", d, st, el, dugme, ikon: () => el("svg", "ikon"), R: {}, pasif: (b, x) => { x ? b.setAttribute("aria-disabled", "true") : b.removeAttribute("aria-disabled"); }, pasifMi: (b) => b.getAttribute("aria-disabled") === "true",
    dby: (b, id, on) => { on ? b.setAttribute("aria-describedby", id) : b.removeAttribute("aria-describedby"); }, S: { toast() {}, durum: (m) => K.durum.push(m), kopyala: (m, ok) => ok() }, kaynakMetni: () => K.m, ackYaz: (v) => { ctx.st.aciklama = v; K.yaz.push(v); }, marka: {}, $: () => null, nedenP() {}, tekMi: () => false, stokVar: () => true, denemeDurum: () => "" };
  vm.runInNewContext(KE, { window, document: d, MutationObserver: class { observe() {} disconnect() {} }, URL, Promise, setTimeout, clearTimeout });
  const api = ctx.KE = window.Studyo.kurguEk(ctx), blok = d.body.appendChild(api.kaynakKur()); if (api.kaynakDurum) api.kaynakDurum();
  return { K, ctx, api, blok, b: blok.querySelector(".kr-kaynak-ekle"), u: blok.querySelector(".kr-kaynak-sigmaz"), kopya: blok.querySelector(".kr-kaynak-kopya") };
}
test("3a) künye ayrı satırda eklenir, düğme 'Eklendi' olur, Geri al eski metni aynen getirir; TR + EN", () => {
  for (const en of [false, true]) {
    const { K, ctx, b, api } = ekKur({ en, ack: "Metin\n" }); assert.equal(b.textContent, en ? "Add to caption" : "Açıklamaya ekle"); b.click();
    assert.equal(ctx.st.aciklama, "Metin\n\n" + K.m); assert.equal(b.textContent, en ? "Added" : "Eklendi"); assert.equal(b.getAttribute("aria-disabled"), "true"); assert.ok(b.sinifVar("kr-kaynak-var"));
    b.click(); assert.equal(K.yaz.length, 1, "ikinci tık bir şey yapmaz");
    const t = K.toast[0].o; assert.equal(t.eylem, en ? "Undo" : "Geri al"); assert.equal(t.odakGeri, b); t.eylemFn(); api.kaynakDurum();
    assert.equal(ctx.st.aciklama, "Metin\n"); assert.equal(b.textContent, en ? "Add to caption" : "Açıklamaya ekle"); assert.equal(b.getAttribute("aria-disabled"), null);
  }
});
test("3b) 2200'ü aşacaksa eklenmez: fazlası sayıyla yazılır, düğmeye bağlanır; tam 2200 sığar; metin kısalınca uyarı kalkar", () => {
  for (const en of [false, true]) {
    const m = en ? "Photo by Ann on Pexels" : "Fotoğraf: Ann (Pexels)", yer = 2200 - m.length - 2;
    const o = ekKur({ en, ack: "x".repeat(yer + 5) }); o.b.click(); assert.equal(o.K.yaz.length, 0); assert.equal(o.u.hidden, false); assert.match(o.u.textContent, en ? /^Not added: the caption would be 5 characters over the 2,200 limit\./ : /^Eklenmedi: açıklama 2200 karakter sınırını 5 karakter aşardı\./);
    assert.equal(o.b.getAttribute("aria-describedby"), o.u.id); assert.deepEqual(o.K.durum, [o.u.textContent]); assert.equal(o.K.toast.length, 0);
    o.ctx.st.aciklama = "x".repeat(yer); o.api.kaynakDurum(); assert.equal(o.u.hidden, true); assert.equal(o.b.getAttribute("aria-describedby"), null); o.b.click(); assert.equal(o.ctx.st.aciklama.length, 2200);
  }
});
test("3c) künye metinde zaten varsa düğme baştan 'Eklendi'; fotoğraf değişince eski satırın yerine yenisi yazılır", () => {
  const o = ekKur({ ack: "Metin\n\nFotoğraf: Ann (Pexels)\n#etiket" }); assert.equal(o.b.textContent, "Eklendi");
  o.K.m = "Fotoğraflar: Ann, Bob (Pexels)"; o.api.kaynakDurum(); assert.equal(o.b.textContent, "Açıklamaya ekle"); o.b.click(); assert.equal(o.ctx.st.aciklama, "Metin\n\nFotoğraflar: Ann, Bob (Pexels)\n#etiket");
});
test("3d) Geri al'dan önce yazılan metin kaybolmaz; kullanıcı künyeyi silerse ya da taslak değişirse bildirim kapanır", () => {
  let o = ekKur(); o.b.click(); o.ctx.st.aciklama += "\nyeni satır"; o.K.toast[0].o.eylemFn(); assert.equal(o.ctx.st.aciklama, "Metin\n\nyeni satır");
  o = ekKur({ ack: "Metin\n\nFotoğraf: Eski (Pexels)\n#etiket" }); o.b.click(); o.ctx.st.aciklama += "\nson"; o.K.toast[0].o.eylemFn(); assert.equal(o.ctx.st.aciklama, "Metin\n\nFotoğraf: Eski (Pexels)\n#etiket\nson", "yerine yazılan eski künye geri gelir");
  o = ekKur(); o.b.click(); o.ctx.st.aciklama = "Metin"; o.api.kaynakDurum(); assert.equal(o.K.toast[0].acik, false);
  o = ekKur(); o.b.click(); o.ctx.st = { ...o.ctx.st, aciklama: "Başka" }; o.api.kaynakDurum(); assert.equal(o.K.toast[0].acik, false); o.K.toast[0].o.eylemFn(); assert.equal(o.ctx.st.aciklama, "Başka");
});
test("3e) kit bildirimi yoksa durum satırı söyler; Kopyala metin düğmesi olarak kalır; Video bloğu eskisi gibi (yalnız Kopyala, üst satırda)", () => {
  const o = ekKur({ kit: false }); o.b.click(); assert.deepEqual(o.K.durum, ["Görsel kaynakları açıklamaya eklendi."]); assert.ok(o.kopya.sinifVar("btn-metin")); assert.ok(!o.kopya.sinifVar("btn-cizgi"));
  const v = ekKur({ vid: true }); assert.equal(v.b, null); assert.equal(v.u, null); assert.ok(v.kopya.sinifVar("btn-cizgi")); assert.ok(v.kopya.parentNode.sinifVar("kr-kaynak-ust")); assert.equal(v.blok.querySelectorAll("button").length, 1);
});

/* ---------- 4) CSS ve sürüm ---------- */
test("4) GC gk2ux8 bölümü yalnız Görsel'de; ?v: KU f87, KE f42, YY f45, GC f48; tembel kurgu-degis f25", () => {
  const b = GC.slice(GC.indexOf("9) gk2ux8"), GC.indexOf("/* ---- 10) dalga2a")).replace(/\/\*[\s\S]*?\*\//g, ""); assert.ok(GC.includes("9) gk2ux8"));
  for (const l of b.split("\n").filter((x) => x.includes("{"))) assert.ok(l.startsWith("body[data-studyo=gorsel] "), l);
  assert.match(b, /\.kr-kaynak-eylem \.btn\{min-height:var\(--dokunma\)\}/);
  const say = (p, a) => assert.deepEqual([...new Set(oku(p).match(new RegExp("/assets/" + a.replace(/[.?]/g, "\\$&") + "\\?v=\\w+", "g")))].length, 1, p + " " + a);
  for (const p of ["video.html", "gorsel.html", "en/video.html", "en/visual.html"]) for (const a of ["studyo-kurgu.js?v=f108", "studyo-kurgu-ek.js?v=f54"]) { assert.ok(oku(p).includes("/assets/" + a + '"'), p + a); say(p, a.split("?")[0]); }
  for (const p of ["video.html", "gorsel.html", "ai-video.html", "editor.html", "en/video.html", "en/visual.html", "en/ai-video.html", "en/editor.html"]) { assert.ok(oku(p).includes('/assets/studyo-kurgu-yayin.js?v=f55"'), p); say(p, "studyo-kurgu-yayin.js"); }
  for (const p of ["gorsel.html", "en/visual.html"]) assert.ok(oku(p).includes("/assets/studyo-gorsel.css?v=f65"), p);
  assert.ok(KU.includes("var MV={'kurgu-degis.js':'f29',"));
});
