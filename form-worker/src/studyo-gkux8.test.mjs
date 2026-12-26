// node --test src/studyo-gkux8.test.mjs — 26.12 Görsel ve karusel gkux8 [ortak: studyo-kurgu-yayin.js] Yayınla kartında söz ile eylem
// tutarlı (DG-A5-4, AK-A5-3'ün geçerli kısmı).
// a) taslakMi() (kanal listesinde media_upload yok/false) iken "Ne zaman?" altındaki Hemen ipucu "Taslak kuyruğa eklenir; görselleri onay
//    adımında eklersin." (Video, AI Video ve Editör'de "videoyu"); medya yükleme açıkken eski "Hemen: yaklaşık 2 dakika içinde
//    paylaşılır."; 503 not_ready yedek yoluna geçince ipucu da taslak metnine döner. EN eşleri.
// b) Karusel öğesiz (taslak yolu) gidince sonuç satırı başında "Karusel yerine tek gönderi taslağı açıldı." der (kanal adının ardına
//    gömülmez); yükleme yolunda (karusel 2+ öğeyle gider) ve karusel seçili değilken not yok, metin eski.
// c) Değişmeyenler: gönderim yükü (format:'post', items yok, media_url yok), KARUSEL_EN, 10+ slayt uyarısı (YY:605), kanal mantığı,
//    düğme metni ("Kuyruğa taslak ekle"); not yokken sonuç metni bayt bayt eski.
// d) ?v: studyo-kurgu-yayin.js f16 (Görsel, Video, AI Video, Editör; TR + EN); eski f14/f15 yok.
// Dosya vm'de küçük sahte DOM ve sahte köprüyle (S.kurguKopru) çalışır; ağ sahte fetch, gerçek AI/ağ yok.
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
  return d;
}

/* ---------- sahte ağ ---------- */
function ag(senaryo) {
  const istek = [];
  const cevap = (status, g) => Promise.resolve({ status, ok: status < 400, text: () => Promise.resolve(JSON.stringify(g)) });
  const fetch = (url, o = {}) => {
    const yol = String(url).replace("https://api.test", ""), yontem = o.method || "GET";
    let govde = null; try { govde = typeof o.body === "string" ? JSON.parse(o.body) : null; } catch { govde = null; }
    istek.push({ yol, yontem, govde });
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
function kopruKur({ dil = "tr", vid = false, n = 7, medya = false, medya503 = false, png = null } = {}) {
  const d = belge(dil), en = dil === "en", T = (tr, e) => (en ? e : tr);
  const el = (t, c, m) => { const x = d.createElement(t); if (c) x.className = c; if (m != null) x.textContent = m; return x; };
  const kok = el("div", "st-kok"); d.body.appendChild(kok);
  const kr = el("div", "kr"), panel = el("div", "kr-panel"); kr.appendChild(panel); kok.appendChild(kr);
  const duy = [], indir = [];
  const ikon = () => el("svg", "ikon");
  const dugme = (cls, _ik, m) => { const b = el("button", "btn " + cls); b.type = "button"; b.appendChild(ikon()); b.appendChild(el("span", null, m)); return b; };
  const sahneler = Array.from({ length: n }, (_, i) => ({ metin: "Slayt " + (i + 1) }));
  const kopru = { kok, VID: vid, d, EN: en, T, el, R: { kr, kayit: { hidden: true } },
    st: { sahneler, aciklama: en ? "Seven steps that cut cart abandonment." : "Sepet terkini azaltan yedi adım.", t: { aspect: "4:5" }, mesgul: false, toplam: 12 },
    M: { exportAllPng: () => Promise.resolve(png ? png() : sahneler.map(() => ({ size: 900, type: "image/png" }))), videoFormat: () => ({ ext: "mp4" }),
      exportVideo: () => Promise.resolve({ blob: { size: 5000, type: "video/mp4" }, ext: "mp4" }) },
    KE: { mesgul() {}, ilerleYaz() {}, hataMetni: () => "x" },
    DOGRULA: "doğrula", MESGUL_NEDEN: "meşgul", hesapYolu: () => "/hesap", girisYol: () => "/giris",
    ikon, dugme, pasif: (b, v) => { if (v) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled"); },
    pasifMi: (b) => b.getAttribute("aria-disabled") === "true", sureSoz: (s) => s + " sn", iki: (x) => (x < 10 ? "0" : "") + x,
    slug: () => "sepet", indir: (b, ad) => indir.push(ad), bekle: () => Promise.resolve(), sesTampon: () => null, sesCtx() {}, proje: () => ({}) };
  const { fetch, istek } = ag({ medya, medya503 });
  const ctx = { document: d, navigator: {}, location: { pathname: vid ? "/video" : "/gorsel" }, fetch, setTimeout, clearTimeout, Promise, URL, TextEncoder, console,
    Event: class { constructor(t) { this.type = t; } }, AbortController, btoa, crypto: globalThis.crypto,
    createImageBitmap: () => Promise.resolve({ width: 1080, height: 1350, close() {} }),
    sessionStorage: { getItem: (k) => (k === "smc-oturum" ? TOK : null) }, localStorage: { getItem: () => null },
    Studyo: { kurguKopru: kopru, durum: (m) => duy.push(m), kopyala() {}, dil: () => dil } };
  ctx.window = ctx;
  vm.runInNewContext(YY, ctx, { filename: "studyo-kurgu-yayin.js" });
  const kart = panel.querySelector(".kr-yayin");
  return { d, kart, duy, istek, indir, T };
}
/* GENEL kip (AI Video / Editör): window.SmcYayin.ac */
function genelKur({ dil = "tr", medya = false } = {}) {
  const d = belge(dil), duy = [];
  const { fetch, istek } = ag({ medya });
  const ctx = { document: d, navigator: {}, location: { pathname: "/ai-video" }, fetch, setTimeout, clearTimeout, Promise, URL, TextEncoder, console,
    Event: class { constructor(t) { this.type = t; } }, AbortController, btoa, crypto: globalThis.crypto,
    sessionStorage: { getItem: (k) => (k === "smc-oturum" ? TOK : null) }, localStorage: { getItem: () => null }, ckDuyur: (m) => duy.push(m) };
  ctx.window = ctx;
  vm.runInNewContext(YY, ctx, { filename: "studyo-kurgu-yayin.js" });
  const host = d.createElement("div"); d.body.appendChild(host);
  const r = ctx.SmcYayin.ac({ blob: { size: 5000, type: "video/mp4" }, mime: "video/mp4", sureSn: 12, caption: "Film", kok: host, kaynak: "aivideo" });
  return { d, kart: r.kok, duy, istek };
}
/* "Ne zaman?" fieldset'inin doğrudan çocuğu olan son ipucu (Hemen ipucu; sınıfı eskisiyle aynı, yalnız metin değişir) */
const hemen = (k) => k.querySelector(".kr-yy-zaman").cocuk.filter((x) => x.tagName === "P" && x.className === "ipucu").pop();
const zaman = (k) => k.querySelector(".kr-yy-zaman");
const kanal = (k, ad) => k.querySelectorAll("input").find((i) => i.type === "checkbox" && i.value === ad);
function sec(k, ad, v) { const i = kanal(k, ad); i.checked = v; i.dispatchEvent({ type: "change", target: i }); }
function radyo(k, ad) { const l = k.querySelectorAll("input").filter((x) => x.type === "radio" && /zaman$/.test(x.name)); const i = l.find((x) => x.value === ad); l.forEach((x) => { x.checked = x === i; }); i.dispatchEvent({ type: "change", target: i }); }
const gonderD = (k) => k.querySelector(".kr-yy-gonder");
const cikti = (k) => k.querySelector(".kr-yy-cikti");
async function gonder(k) { gonderD(k).click(); for (let i = 0; i < 40; i++) { await bekle(2); if (cikti(k).textContent) break; } await bekle(5); }

const TASLAK_TR = "Taslak kuyruğa eklenir; görselleri onay adımında eklersin.";
const TASLAK_EN = "The draft is added to the queue; you add the images at the approval step.";
const TASLAK_V_TR = "Taslak kuyruğa eklenir; videoyu onay adımında eklersin.";
const TASLAK_V_EN = "The draft is added to the queue; you add the video at the approval step.";
const HEMEN_TR = "Hemen: yaklaşık 2 dakika içinde paylaşılır.", HEMEN_EN = "Now: posted in about 2 minutes.";
const DUSUS_TR = "Karusel yerine tek gönderi taslağı açıldı.", DUSUS_EN = "A single-post draft was opened instead of a carousel.";

test("a1) Görsel taslak yolu (media_upload yok): Hemen ipucu taslağı anlatır; düğme 'Kuyruğa taslak ekle' (aynı); TR + EN", async () => {
  for (const [dil, beklenen, dugme] of [["tr", TASLAK_TR, "Kuyruğa taslak ekle"], ["en", TASLAK_EN, "Add draft to queue"]]) {
    const { kart } = kopruKur({ dil });
    assert.equal(hemen(kart).textContent, dil === "en" ? HEMEN_EN : HEMEN_TR, "liste gelmeden eski metin (taslakMi false)");
    await bekle(5);
    assert.equal(zaman(kart).hidden, false);
    assert.equal(hemen(kart).hidden, false);
    assert.equal(hemen(kart).textContent, beklenen, dil);
    assert.equal(gonderD(kart).textContent, dugme, dil);
    assert.ok(kanal(kart, "ig_carousel").checked, "7 slaytta karusel varsayılan (kanal mantığı aynı)");
    // Planla seçilince ipucu gizlenir, tarih ipucu taslağın 180 gün sınırını söyler (eski davranış)
    radyo(kart, "plan");
    assert.equal(hemen(kart).hidden, true);
    assert.match(kart.querySelector(".kr-yy-tarih").textContent, dil === "en" ? /at most 180 days/ : /en geç 180 gün/);
    radyo(kart, "hemen");
    assert.equal(hemen(kart).hidden, false);
    assert.equal(hemen(kart).textContent, beklenen);
  }
});

test("a2) Görsel medya yükleme açıkken (media_upload:true) ipucu eski metin; düğme 'Yayınla'", async () => {
  for (const [dil, beklenen, dugme] of [["tr", HEMEN_TR, "Yayınla"], ["en", HEMEN_EN, "Publish"]]) {
    const { kart } = kopruKur({ dil, medya: true }); await bekle(5);
    assert.equal(hemen(kart).textContent, beklenen, dil);
    assert.equal(gonderD(kart).textContent, dugme, dil);
  }
});

test("a3) 503 not_ready yedek yoluna geçince ipucu da taslak metnine döner (söz eylemle aynı)", async () => {
  const { kart } = kopruKur({ medya: true, medya503: true }); await bekle(5);
  assert.equal(hemen(kart).textContent, HEMEN_TR);
  await gonder(kart);
  assert.equal(hemen(kart).textContent, TASLAK_TR);
  assert.equal(gonderD(kart).textContent, "Kuyruğa taslak ekle");
  assert.ok(cikti(kart).textContent.includes(DUSUS_TR), "karusel öğesiz taslağa düştü: not var");
});

test("a4) Video (köprülü) ve AI Video / Editör (GENEL): taslak ipucu 'videoyu'; medya açıkken eski metin; TR + EN", async () => {
  for (const [dil, beklenen, eski] of [["tr", TASLAK_V_TR, HEMEN_TR], ["en", TASLAK_V_EN, HEMEN_EN]]) {
    const v = kopruKur({ dil, vid: true }); await bekle(5);
    assert.equal(hemen(v.kart).textContent, beklenen, "video " + dil);
    const vm2 = kopruKur({ dil, vid: true, medya: true }); await bekle(5);
    assert.equal(hemen(vm2.kart).textContent, eski, "video medya " + dil);
    const g = genelKur({ dil }); await bekle(5);
    assert.equal(hemen(g.kart).textContent, beklenen, "genel " + dil);
    const gm = genelKur({ dil, medya: true }); await bekle(5);
    assert.equal(hemen(gm.kart).textContent, eski, "genel medya " + dil);
  }
});

test("b1) karusel taslak yolunda: sonuç satırı düşüşü söyler; yük aynı (format:'post', items/media_url yok); TR + EN", async () => {
  for (const [dil, not] of [["tr", DUSUS_TR], ["en", DUSUS_EN]]) {
    const { kart, istek, duy } = kopruKur({ dil });
    await bekle(5);
    await gonder(kart);
    const is = istek.filter((x) => x.yol === "/publish/jobs" && x.yontem === "POST");
    assert.equal(is.length, 1);
    assert.deepEqual(is[0].govde.platform_opts, { format: "post" });
    assert.equal(is[0].govde.platform, "instagram");
    assert.equal("media_url" in is[0].govde, false);
    assert.equal("run_at" in is[0].govde, false, "Hemen + taslak: run_at yok (aynı)");
    assert.equal(istek.some((x) => /\/submit|\/approve|\/publish\/media/.test(x.yol)), false, "taslak yolunda onay/yükleme yok (aynı)");
    const m = cikti(kart).textContent;
    assert.ok(m.includes(not), m);
    // sıra: düşüş notu (satır başı) → yedek metni → kanal adı → kuyruk bağlantısı
    const ad = dil === "en" ? "(Instagram Carousel) " : "(Instagram Karusel) ";
    assert.ok(m.startsWith(not + " " + (dil === "en" ? "Direct" : "Doğrudan görsel yükleme")), m);
    assert.ok(m.endsWith(ad + (dil === "en" ? "See it in the publish queue" : "Yayın kuyruğunda gör")), m);
    assert.ok(cikti(kart).sinifVar("not-ok"));
    assert.equal(cikti(kart).querySelector("a.kr-yy-bag").href, dil === "en" ? "/en/publish-queue" : "/yayin-kuyrugu");
    assert.ok(duy.includes(m), "duyuru aynı metin (bir kez)");
  }
});

test("b2) 1 öğeli karusel (yalnız bir JPEG çıktı) yükleme yolunda: eski davranış aynen (yük + metin), ek not yok", async () => {
  const { kart, istek } = kopruKur({ medya: true, png: () => [{ size: 900, type: "image/png" }] });
  await bekle(5); await gonder(kart);
  const is = istek.filter((x) => x.yol === "/publish/jobs" && x.yontem === "POST");
  assert.equal(is.length, 1);
  assert.deepEqual(is[0].govde.platform_opts, { format: "post" });
  assert.equal("media_url" in is[0].govde, false, "yük değişmedi (eski davranış aynen)");
  const m = cikti(kart).textContent;
  assert.match(m, /^Planlandı: .+ \(Instagram Karusel\) · Yayın kuyruğunda gör$/);
  assert.equal(YY.includes("tek gönderi planlandı"), false, "ulaşılmaz 'planlandı' notu yok");
});

test("b3) karusel yüklenince (7 slayt, media_upload) not yok; sonuç metni eski biçimde, items ilk 10 ile sınırlı (KARUSEL_EN)", async () => {
  const { kart, istek } = kopruKur({ medya: true, n: 12 });
  await bekle(5);
  assert.ok(kart.querySelector(".kr-yy-elle-ip").textContent.includes("Karusele ilk 10 slayt girer."), "YY:605 uyarısı aynı");
  await gonder(kart);
  const is = istek.filter((x) => x.yol === "/publish/jobs" && x.yontem === "POST");
  assert.equal(is[0].govde.platform_opts.format, "carousel");
  assert.equal(is[0].govde.platform_opts.items.length, 10);
  assert.equal(istek.filter((x) => x.yol === "/publish/media").length, 10);
  const m = cikti(kart).textContent;
  assert.ok(!/Karusel yerine/.test(m), m);
  assert.match(m, /^Planlandı: .+ \(Instagram Karusel\) · Yayın kuyruğunda gör$/);
});

test("b4) karusel seçili değilken (Gönderi) taslak yolunda not yok; metin bayt bayt eski (yedek + ad + bağlantı)", async () => {
  const { kart } = kopruKur();
  await bekle(5);
  sec(kart, "ig_carousel", false); sec(kart, "ig_post", true);
  await gonder(kart);
  const m = cikti(kart).textContent;
  assert.ok(!/Karusel yerine/.test(m), m);
  assert.ok(m.endsWith("onayla. (Instagram Gönderi) Yayın kuyruğunda gör"), m);
});

test("b5) Gönderi + Karusel birlikte taslak yolunda: not bir kez, iki kanal da listede", async () => {
  const { kart, istek } = kopruKur();
  await bekle(5);
  sec(kart, "ig_post", true);
  await gonder(kart);
  const m = cikti(kart).textContent;
  assert.equal(m.split("Karusel yerine").length - 1, 1, m);
  assert.ok(m.startsWith(DUSUS_TR + " "), m);
  assert.ok(m.includes("(Instagram Gönderi, Instagram Karusel) Yayın kuyruğunda gör"), m);
  assert.deepEqual(istek.filter((x) => x.yol === "/publish/jobs" && x.yontem === "POST").map((x) => x.govde.platform_opts), [{ format: "post" }, { format: "post" }]);
});

test("c1) kaynak: değişmeyenler (KARUSEL_EN, 605 uyarısı, düğme etiketleri, kanal listesi); satır içi stil / innerHTML yok", () => {
  assert.ok(YY.includes("var KARUSEL_EN=10;"));
  assert.ok(YY.includes("ip+=' '+(n<2?T('Karusel için en az 2 slayt gerekli.','A carousel needs at least 2 slides.'):n>KARUSEL_EN?T('Karusele ilk '+KARUSEL_EN+' slayt girer.','Only the first '+KARUSEL_EN+' slides go into the carousel.'):'')}"));
  assert.ok(YY.includes("taslakMi()?T('Kuyruğa taslak ekle','Add draft to queue'):zPlan.checked?T('Planla','Schedule'):T('Yayınla','Publish');"));
  assert.ok(YY.includes("function taslakMi(){return !!liste&&!liste.media_upload}"));
  assert.ok(YY.includes("if(p.f==='carousel'){if(o.urls&&o.urls.length>1){govde.platform_opts={format:'carousel',items:o.urls.slice(0,KARUSEL_EN)};govde.media_url=o.urls[0]}else{govde.platform_opts={format:'post'};tek=true}}"));
  assert.equal(/\.innerHTML|insertAdjacentHTML\(|\.style\./.test(YY), false);
  assert.equal(YY.split("Karusel yerine tek gönderi taslağı açıldı.").length - 1, 1);
  assert.equal(YY.split("Taslak kuyruğa eklenir; görselleri onay adımında eklersin.").length - 1, 1);
});

test("d1) ?v: studyo-kurgu-yayin.js f16 (Görsel, Video, AI Video, Editör; TR + EN), tek; eski f14/f15 yok", () => {
  for (const f of ["gorsel.html", "en/visual.html", "video.html", "en/video.html", "ai-video.html", "en/ai-video.html", "editor.html", "en/editor.html"]) {
    const h = oku(f);
    assert.equal(h.split('/assets/studyo-kurgu-yayin.js?v=f17" defer').length - 1, 1, f);
    assert.equal(/studyo-kurgu-yayin\.js\?v=f1[45]"/.test(h), false, f);
  }
});
