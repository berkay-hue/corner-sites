// dalga3e · Video ve Görsel küçük kalanlar (YALNIZ istemci): Yayınla'nın hesap denetimi kanal bazında, Video'da yinelenen uzun metin uyarısı
// listenin üstünde bir kez, kullanılmayan .kr-yy-hz-baslik kuralları silindi, EN arayüzde tek yazım "color".
// Dosyalar vm'de küçük sahte DOM ile çalışır (dalga3c deseni). Gerçek AI/ağ/yayın yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const YY = oku("assets/studyo-kurgu-yayin.js"), KU = oku("assets/studyo-kurgu.js");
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
    if (/^#[\w-]+$/.test(sel)) return this.id === sel.slice(1);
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
  const pencere = []; ctx.addEventListener = (t, f, y) => { if (t === "click" && y === true) pencere.push(f); }; ctx.removeEventListener = (t, f) => { const i = pencere.indexOf(f); if (i >= 0) pencere.splice(i, 1); };
  vm.runInNewContext(YY, ctx, { filename: "studyo-kurgu-yayin.js" });
  const kart = panel.querySelector(".kr-yayin");
  return { d, kart, duy, istek, isler, ekler, inen, pano, uretim, location, kopru, kok, pencere };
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
const hes = (k) => k.querySelector(".kr-yy-hesap");
const pasif = (b) => b.getAttribute("aria-disabled") === "true";
const dby = (b) => (b.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean);
async function bitene(f, n = 60) { for (let i = 0; i < n; i++) { await bekle(2); if (f()) return true; } return false; }
const IG = (vid) => (vid ? "ig_reels" : "ig_post");
const BAGLI = [{ platform: "instagram", status: "connected" }];
/* yalnız Instagram seçili kalır */
async function yalnizIg(o, vid = true) {
  assert.ok(await bitene(() => kanal(o.kart, IG(vid))), "kanallar geldi");
  o.kart.querySelectorAll("input").filter((i) => i.type === "checkbox" && i.checked && /^(ig_|tiktok|youtube|linkedin|x$)/.test(i.value) && i.value !== IG(vid)).forEach((i) => sec(o.kart, i.value, false));
  if (!kanal(o.kart, IG(vid)).checked) sec(o.kart, IG(vid), true);
}
const elleKanal = (k) => k.querySelector(".kr-yy-kanal-hz").querySelectorAll("input").find((i) => i.type === "checkbox");
const yazma = (o) => o.istek.filter((x) => x.yontem !== "GET").length;
const donus = (o) => { o.d.visibilityState = "visible"; o.d.dinle.visibilitychange.forEach((f) => f()); };
/* yalnız verilen otomatik kanallar seçili kalır; elle kanallar kapanır */
async function yalniz(o, adlar) {
  assert.ok(await bitene(() => kanal(o.kart, adlar[0])), "kanallar geldi");
  o.kart.querySelectorAll("input").filter((i) => i.type === "checkbox" && /^(ig_|tiktok|tt_|youtube|yt_|linkedin|x$)/.test(i.value) && !!i.checked !== adlar.includes(i.value)).forEach((i) => sec(o.kart, i.value, !i.checked));
}
const YT = [{ platform: "youtube", status: "connected" }];
const nedenler = (o) => dby(gonderD(o.kart)).map((id) => o.d.getElementById(id)).filter((x) => x && !x.hidden).map((x) => x.textContent).join(" | ");

/* ---------- 1) Yayınla'nın hesap denetimi kanal bazında ---------- */
test("1) başka platformun hesabı bağlıyken yalnız hesapsız kanal seçili: Yayınla pasif, istek gitmez, hangi kanal olduğu okunur (TR + EN)", async () => {
  for (const [dil, m] of [["tr", "YouTube Shorts için bağlı hesabın yok. Hesap bağla"], ["en", "You have no connected account for YouTube Shorts. Connect account"]]) {
    const o = kopruKur({ dil, sahne: { bag: BAGLI } }); await yalniz(o, ["youtube"]);
    assert.ok(await bitene(() => pasif(gonderD(o.kart))), dil); assert.equal(hes(o.kart).hidden, false); assert.equal(hes(o.kart).textContent, m);
    assert.ok(nedenler(o).includes(m), "düğme nedeni okur"); assert.ok(neden(o.kart).hidden || !neden(o.kart).textContent, "ikinci neden cümlesi yok");
    assert.ok(dby(kanal(o.kart, "youtube")).includes(hes(o.kart).id)); assert.ok(!dby(kanal(o.kart, "ig_reels")).includes(hes(o.kart).id), "hesaplı kanal nedeni okumaz");
    assert.ok(giris(o.kart).hidden, "'otomatik paylaşılır' denmez");
    gonderD(o.kart).click(); await bekle(20); assert.equal(yazma(o), 0); assert.equal(o.uretim.n, 0);
  }
});
test("1) hesaplı kanal da seçilince Yayınla açılır; eksik kanal tek satırda kalır, kaldırılınca satır gider", async () => {
  const o = kopruKur({ sahne: { bag: BAGLI } }); await yalniz(o, ["youtube"]); assert.ok(await bitene(() => pasif(gonderD(o.kart))));
  sec(o.kart, "ig_reels", true); assert.equal(pasif(gonderD(o.kart)), false); assert.equal(hes(o.kart).textContent, "YouTube Shorts için bağlı hesabın yok. Hesap bağla"); assert.equal(hes(o.kart).hidden, false);
  assert.ok(!dby(gonderD(o.kart)).includes(hes(o.kart).id), "açık düğmenin nedeni yok"); assert.equal(giris(o.kart).hidden, false);
  sec(o.kart, "youtube", false); assert.equal(hes(o.kart).hidden, true); assert.equal(pasif(gonderD(o.kart)), false); assert.ok(!dby(kanal(o.kart, "youtube")).includes(hes(o.kart).id));
});
test("1) iki hesapsız kanal tek satırda; hangi platformun bağlı olduğu fark etmez; elle kanal seçiliyse düğme açık", async () => {
  const o = kopruKur({ sahne: { bag: YT } }); await yalniz(o, ["ig_reels", "tiktok"]); assert.ok(await bitene(() => pasif(gonderD(o.kart))));
  assert.match(hes(o.kart).textContent, /^(Instagram ve TikTok|TikTok ve Instagram) için bağlı hesabın yok\. Hesap bağla$/);
  sec(o.kart, elleKanal(o.kart).value, true); assert.equal(pasif(gonderD(o.kart)), false); assert.equal(hes(o.kart).hidden, false);
});
test("1) hesap bağlanınca düğme açılır, satır kalkar, odak kaybolmaz; hiç hesap yokken cümle eskisi gibi", async () => {
  const sahne = { bag: BAGLI }, o = kopruKur({ sahne }); await yalniz(o, ["youtube"]); assert.ok(await bitene(() => pasif(gonderD(o.kart))));
  const a = hes(o.kart).querySelector("a"); a.focus(); sahne.bag = [...BAGLI, ...YT]; donus(o);
  assert.ok(await bitene(() => !pasif(gonderD(o.kart)))); assert.equal(hes(o.kart).hidden, true); assert.notEqual(o.d.activeElement, a);
  sahne.bag = []; donus(o); assert.ok(await bitene(() => pasif(gonderD(o.kart)))); assert.equal(hes(o.kart).textContent, "Otomatik paylaşım için bağlı hesabın yok. Hesap bağla"); assert.equal(hes(o.kart).querySelectorAll("a").length, 1);
});
test("1) hesap sorgusu hata verirse ya da sürerken düğme kilitli kalmaz", async () => {
  const o = kopruKur({}); await yalniz(o, ["youtube"]); await bekle(30); assert.equal(pasif(gonderD(o.kart)), false); assert.equal(hes(o.kart).hidden, true);
  const sahne = { bag: BAGLI }, h = kopruKur({ sahne }); await yalniz(h, ["youtube"]); assert.ok(await bitene(() => pasif(gonderD(h.kart))));
  sahne.bag = undefined; donus(h); assert.ok(await bitene(() => !pasif(gonderD(h.kart))), "sorgu hatası → açık"); assert.equal(hes(h.kart).hidden, true);
  let coz; const s = kopruKur({ sahne: { bagBekle: new Promise((r) => { coz = r; }) } }); await yalniz(s, ["youtube"]); await bekle(20); assert.equal(pasif(gonderD(s.kart)), false);
  coz(BAGLI); assert.ok(await bitene(() => pasif(gonderD(s.kart))));
});
test("1) hesap satırı kanal işaretlenince bir kez duyurulur; ilk yüklemede, kaldırınca ve söz aynıyken duyurulmaz", async () => {
  const o = kopruKur({ sahne: { bag: BAGLI } }), say = () => o.duy.filter((x) => /bağlı hesabın yok/.test(x)); await yalniz(o, ["ig_reels"]); await bekle(30); assert.deepEqual(say(), []);
  sec(o.kart, "youtube", true); assert.deepEqual(say(), ["YouTube Shorts için bağlı hesabın yok."]); sec(o.kart, "ig_reels", false); sec(o.kart, "ig_reels", true); assert.equal(say().length, 1, "satır aynı");
  sec(o.kart, "tiktok", true); assert.equal(say().length, 2, "yeni eksik kanal"); sec(o.kart, "tiktok", false); assert.equal(say().length, 2, "kaldırınca susar");
  const h = kopruKur({ sahne: { bag: [] } }); await yalniz(h, ["ig_reels"]); assert.ok(await bitene(() => pasif(gonderD(h.kart)))); sec(h.kart, "youtube", true); assert.ok(!h.duy.some((x) => /bağlı hesabın yok/.test(x)), "genel cümle zaten ekranda");
});
test("1) AI Video ve Editör'ün yayın kartı aynı: hesap satırı yok, düğme açık", async () => {
  const g = genelKur({ sahne: { bag: BAGLI } }); await yalniz(g, ["youtube"]); await bekle(20);
  assert.equal(pasif(gonderD(g.kart)), false); assert.equal(hes(g.kart).hidden, true); assert.ok(!g.istek.some((x) => x.yol === "/app/connections"));
});

/* ---------- 2) yinelenen uyarı bir kez ---------- */
const islev = (ad) => { const a = KU.indexOf("function " + ad + "("); assert.ok(a >= 0, ad); const s = KU.indexOf("\n", a), ilk = KU.slice(a, s); return ilk.endsWith("}") ? ilk : KU.slice(a, KU.indexOf("\n}", a) + 2); };
const U = "u".repeat(71), A = "a".repeat(121);
function ozetKur(sahneler, en) {
  const d = belge(en ? "en" : "tr"), duy = [], el = (t, c, m) => { const x = d.createElement(t); if (c) x.className = c; if (m != null) x.textContent = m; return x; };
  const c = { VID: true, GENIS: { matches: true }, MOD: "video", UZ_MET: 70, UZ_ALT: 120, d, el, dugme: (s, _i, m) => el("button", "btn " + s, m), T: (a, b) => (en ? b : a), S: { durum: (m) => duy.push(m) }, R: {}, dby() {}, yerTut: (_o, f) => f(), Math, String,
    st: { tek: false, sahneler: sahneler.map((s) => ({ text: "", sub: "", ...s })) } };
  vm.runInNewContext(["uzunNot", "oneriSayac", "uzunOzetKur", "uzunlar", "uzunToplu", "noDiz", "uzunOzetVid", "uzunOzetYaz", "katli", "kartAc"].map(islev).join("\n"), c);
  d.body.appendChild(c.uzunOzetKur()); c.R.liste = el("ol"); c.alan = [];
  c.st.sahneler.forEach((s, i) => { const li = el("li"); li.setAttribute("data-i", i); c.R.liste.appendChild(li); c.alan.push({});
    for (const [t, deger, max] of [["m", s.text, 70], ["a", s.sub, 120]]) { const ta = el("textarea"), say = el("span"), n = el("p", null, c.uzunNot(t)); ta.value = deger; ta.id = "kr-video-" + t + "-" + i; n.id = ta.id + "-not"; n.hidden = true; [ta, say, n].forEach((x) => li.appendChild(x));
      c.oneriSayac(ta, say, n, max, "Alan", false); c.alan[i][t] = { ta, say, n }; } });
  c.uzunOzetYaz(); /* ilk çizimde liste henüz belgede değil: notlar yine bulunur */ d.body.appendChild(c.R.liste); c.duy = duy; c.kutu = c.R.uzunOzet; c.not = (t) => c.alan.filter((x) => !x[t].n.hidden).length;
  c.yaz = (i, t, v) => { const x = c.alan[i][t]; x.ta.value = v; c.st.sahneler[i][t === "m" ? "text" : "sub"] = v; c.oneriSayac(x.ta, x.say, x.n, t === "m" ? 70 : 120, "Alan", true); c.uzunOzetYaz(); };
  return c;
}
/* sahte DOM birleşik seçici bilmez: 'kart alan' seçicisi kimlikle çözülür */
const d0 = (c, id) => { for (const x of c.alan) for (const t of ["m", "a"]) if (x[t].ta.id === id) return x[t].ta; return null; };
const dizi = (n, s) => Array.from({ length: n }, () => ({ ...s }));

test("2) 12 sahnede aynı uyarı bir kez, sahne numaralarıyla; karttaki tekrarlar gizli, sayaçlar turuncu (TR + EN)", () => {
  for (const [en, m, a] of [[false, "Ekran metni biraz uzun; sahnede yazı küçülebilir. Sahne 1–12.", "Alt satır biraz uzun; sahnede yazı küçülebilir, sığmazsa sonu “…” ile kesilir. Sahne 1–12."],
    [true, "Screen text is a bit long; it may get smaller in the scene. Scenes 1–12.", "Sub line is a bit long; it may get smaller in the scene and is cut off with “…” if it still doesn’t fit. Scenes 1–12."]]) {
    const c = ozetKur(dizi(12, { text: U, sub: A }), en); assert.equal(c.kutu.hidden, false); assert.equal(c.R.uzunMetin.textContent, m); assert.equal(c.R.uzunAlt.textContent, a);
    assert.equal(c.not("m") + c.not("a"), 0); assert.ok(c.alan.every((x) => x.m.say.classList.contains("kr-sayac-uzun")));
  }
});
test("2) tek sahnedeki uyarı kartında kalır; başka alanın yinelenen uyarısı onu taşımaz", () => {
  const c = ozetKur([{ text: U }, {}, {}]); assert.equal(c.kutu.hidden, true); assert.equal(c.not("m"), 1); assert.equal(c.alan[0].m.n.textContent, "Biraz uzun; sahnede yazı küçülebilir.");
  const k = ozetKur([{ text: U, sub: A }, { text: U }, {}, { text: U }]); assert.equal(k.R.uzunMetin.textContent, "Ekran metni biraz uzun; sahnede yazı küçülebilir. Sahne 1, 2, 4."); assert.equal(k.R.uzunAlt.hidden, true);
  assert.equal(k.not("m"), 0); assert.equal(k.not("a"), 1, "sahneye özgü uyarı kartında"); assert.equal(k.alan[0].a.n.hidden, false);
});
test("2) yazarken: ikinci sahne uzayınca toplanır, kısalınca karta döner; duyuru eşik başına bir kez", () => {
  const c = ozetKur([{ text: U }, {}, {}]); c.yaz(2, "m", U); assert.equal(c.kutu.hidden, false); assert.equal(c.not("m"), 0); assert.deepEqual(c.duy, ["Alan: Biraz uzun; sahnede yazı küçülebilir."]);
  c.yaz(2, "m", U + "x"); assert.equal(c.duy.length, 1, "toplanmışken yazdıkça yinelenmez"); c.yaz(2, "m", "kısa"); assert.equal(c.kutu.hidden, true); assert.equal(c.not("m"), 1); assert.equal(c.alan[0].m.n.hidden, false);
});
test("2) 'İlkine git' toplanan ilk alanı açar; numara dizisi aralıkları kısaltır; Görsel'in özeti aynı", () => {
  const c = ozetKur([{ sub: A }, { text: U }, { text: U }]); let odak = null; for (const x of c.alan) for (const t of ["m", "a"]) { x[t].ta.focus = () => { odak = x[t].ta.id; }; x[t].ta.scrollIntoView = () => {}; }
  c.R.liste.querySelector = (q) => { const m = q.match(/^\[data-i="(\d+)"\] #(\S+)$/); assert.ok(m, q); assert.ok(m[2].endsWith("-" + m[1])); return d0(c, m[2]); };
  c.R.uzunB.click(); assert.equal(odak, "kr-video-m-1", "tek sahnelik alt satır uyarısı kartında, toplanana gidilir");
  assert.equal(c.noDiz([0, 1, 2, 4]), "1–3, 5"); assert.equal(c.noDiz([0, 1]), "1, 2"); assert.equal(c.noDiz([3]), "4");
  assert.ok(islev("uzunOzetYaz").includes("if(VID){uzunOzetVid();return}"));
  const VC = oku("assets/studyo-video.css"); assert.match(VC, /\.ck-uyari\.kr-uzun-ozet:not\(\[hidden\]\)\{/, "gizli kutu gizli kalır");
});

/* ---------- 3) kullanılmayan kural ---------- */
test("3) .kr-yy-hz-baslik iki dosyadan birlikte silindi; sınıfı yalnız AI Video ve Editör kullanır, onların kuralı durur", () => {
  for (const f of ["studyo-gorsel.css", "studyo-video.css", "studyo-kurgu.css"]) assert.ok(!oku("assets/" + f).includes("kr-yy-hz-baslik"), f);
  for (const f of ["aivideo.css", "editor.css"]) assert.ok(oku("assets/" + f).includes("kr-yy-hz-baslik"), f);
  assert.ok(YY.includes("GENEL?'kr-yy-hz-baslik':'sr'"));
});

/* ---------- 4) tek yazım ---------- */
test("4) EN arayüz metninde 'colour' yok; eşleşme sözcükleri ve sohbet paketinin kayıtlı cevapları aynı", () => {
  for (const f of ["chatbot.js", "aivideo.js"]) assert.doesNotMatch(oku("assets/" + f), /colour/i, f);
  const kalan = oku("assets/editor-ai-panel.js").split("\n").filter((s) => /colour/i.test(s)); assert.equal(kalan.length, 1); assert.match(kalan[0], /BAGLAM_TAM/);
  const P = oku("assets/chatbot-paket.js"); assert.ok(P.includes("'different color', 'different colour'"));
});

/* ---------- ?v ---------- */
test("?v: değişen dosyalar yükleyen her sayfada tek ve yeni sürümle", () => {
  const VG = ["video", "gorsel", "en/video", "en/visual"], AE = ["ai-video", "editor", "en/ai-video", "en/editor"];
  for (const [f, v, sayfa] of [["studyo-kurgu-yayin.js", "f55", [...VG, ...AE]], ["studyo-kurgu.js", "f102", VG], ["studyo-gorsel.css", "f58", ["gorsel", "en/visual"]], ["studyo-video.css", "f58", ["video", "en/video"]],
    ["chatbot.js", "f66", ["chatbot", "en/chatbot"]], ["aivideo.js", "f102", ["ai-video", "en/ai-video"]], ["editor-ai-panel.js", "f14", ["editor", "en/editor"]]])
    for (const p of sayfa) assert.deepEqual([...new Set(oku(p + ".html").match(new RegExp("/" + f.replace(".", "\\.") + "\\?v=\\w+", "g")))], [`/${f}?v=${v}`], p);
});
