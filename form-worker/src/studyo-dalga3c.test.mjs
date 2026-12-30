// dalga3c · Video ve Görsel son küçük işler (YALNIZ istemci): bağlı hesap yokken Yayınla pasif, "Hızlı paylaş" bir kez,
// Görsel'de ölçü yalnız önizlemenin üstünde, örnek etiketi Video ile aynı, EN'de tek yazım "color".
// Dosya vm'de küçük sahte DOM ile çalışır (kv2ux5 deseni). Gerçek AI/ağ/yayın yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const YY = oku("assets/studyo-kurgu-yayin.js"), KU = oku("assets/studyo-kurgu.js"), KD = oku("assets/kurgu-degis.js"), GC = oku("assets/studyo-gorsel.css");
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

/* ---------- 1) bağlı hesap yokken Yayınla ---------- */
test("1) hesap yok: Yayınla pasif, basınca istek gitmez, nedeni mevcut satır okur; ikinci cümle yok; kuyruk düğmesi aynı (TR + EN, Video + Görsel)", async () => {
  for (const [dil, m] of [["tr", "Otomatik paylaşım için bağlı hesabın yok. Hesap bağla"], ["en", "You have no connected account for auto-posting. Connect account"]])
    for (const vid of [true, false]) {
      const o = kopruKur({ dil, vid, sahne: { bag: [] } }); await yalnizIg(o, vid); assert.ok(await bitene(() => !hes(o.kart).hidden));
      const gb = gonderD(o.kart); assert.equal(pasif(gb), true, `${dil} ${vid}`);
      assert.ok(dby(gb).includes(hes(o.kart).id)); assert.equal(hes(o.kart).textContent, m);
      assert.ok(neden(o.kart).hidden || !neden(o.kart).textContent, "ikinci neden cümlesi yok");
      gb.click(); await bekle(20); assert.equal(yazma(o), 0, "yayın isteği yok"); assert.equal(o.uretim.n, 0, "boşuna üretim yok");
      assert.equal(pasif(planlaD(o.kart)), false, "Yayın kuyruğunda aç etkilenmez"); assert.ok(!dby(planlaD(o.kart)).includes(hes(o.kart).id));
    }
});
test("1) hızlı paylaş etkilenmez: hesapsızken elle kanal seçiliyse Yayınla açık, kaldırılınca yine pasif", async () => {
  for (const vid of [true, false]) {
    const o = kopruKur({ vid, sahne: { bag: [] } }); await yalnizIg(o, vid); assert.ok(await bitene(() => pasif(gonderD(o.kart))));
    const e = elleKanal(o.kart).value; sec(o.kart, e, true); assert.equal(pasif(gonderD(o.kart)), false); assert.ok(!dby(gonderD(o.kart)).includes(hes(o.kart).id));
    sec(o.kart, IG(vid), false); assert.equal(pasif(gonderD(o.kart)), false, "yalnız elle kanal");
    sec(o.kart, IG(vid), true); sec(o.kart, e, false); assert.equal(pasif(gonderD(o.kart)), true);
  }
});
test("1) hesapsızken pasif Yayınla'ya basınca odak 'Hesap bağla'ya geçer; öteki durumlarda odak oynamaz, kart gidince dinleyici düşer", async () => {
  for (const vid of [true, false]) {
    const o = kopruKur({ vid, sahne: { bag: [] } }); await yalnizIg(o, vid); assert.ok(await bitene(() => pasif(gonderD(o.kart))));
    const gb = gonderD(o.kart), bas = (x) => { gb.focus(); [...o.pencere].forEach((f) => f({ target: x })); return o.d.activeElement; };
    const a = hes(o.kart).querySelector("a");
    assert.equal(bas(gb.querySelector("span")), a, "düğmenin içine basış"); assert.equal(yazma(o), 0);
    assert.equal(bas(planlaD(o.kart)), gb, "başka düğme etkilemez");
    const e = elleKanal(o.kart).value; sec(o.kart, e, true); assert.equal(bas(gb), gb, "düğme açıkken odak oynamaz");
    sec(o.kart, e, false); sec(o.kart, IG(vid), false); assert.equal(bas(gb), gb, "kanal yok nedeni düğmenin altında");
    o.kart.remove(); [...o.pencere].forEach((f) => f({ target: gb })); assert.equal(o.pencere.length, 0);
  }
});
test("1) hesap başka sekmede bağlanınca düğme kendiliğinden açılır; istek o ana dek gitmez", async () => {
  const sahne = { bag: [] }, o = kopruKur({ sahne }); await yalnizIg(o); assert.ok(await bitene(() => pasif(gonderD(o.kart))));
  sahne.bag = BAGLI; donus(o);
  assert.ok(await bitene(() => !pasif(gonderD(o.kart)))); assert.equal(hes(o.kart).hidden, true); assert.ok(!dby(gonderD(o.kart)).includes(hes(o.kart).id));
});
test("1) hesap sorgusu sürerken ve hata verirse düğme kilitli kalmaz; sonuç gelince işlenir", async () => {
  const o = kopruKur({}); await yalnizIg(o); await bekle(30); assert.equal(pasif(gonderD(o.kart)), false, "okunamadı → açık");
  let coz; const s = kopruKur({ sahne: { bagBekle: new Promise((r) => { coz = r; }) } }); await yalnizIg(s); await bekle(20);
  assert.equal(pasif(gonderD(s.kart)), false, "beklerken açık"); coz([]); assert.ok(await bitene(() => pasif(gonderD(s.kart))), "cevap 'hesap yok' → pasif");
  /* hesapsızken dönüşteki sorgu hata verirse kilit kalkar */
  const sahne = { bag: [] }, h = kopruKur({ sahne }); await yalnizIg(h); assert.ok(await bitene(() => pasif(gonderD(h.kart))));
  sahne.bag = undefined; donus(h); assert.ok(await bitene(() => !pasif(gonderD(h.kart))), "sorgu hatası → açık");
});
test("1) hiç kanal seçili değilken neden aynı kalır (kanal seç); AI Video ve Editör kartı değişmez", async () => {
  const o = kopruKur({ sahne: { bag: [] } }); await yalnizIg(o); assert.ok(await bitene(() => !hes(o.kart).hidden)); sec(o.kart, "ig_reels", false);
  assert.equal(pasif(gonderD(o.kart)), true); assert.equal(neden(o.kart).textContent, "Önce en az bir kanal seç."); assert.ok(dby(gonderD(o.kart)).some((id) => o.d.getElementById(id).textContent === "Önce en az bir kanal seç.")); assert.ok(!dby(gonderD(o.kart)).includes(hes(o.kart).id), "tek neden okunur");
  const g = genelKur({ sahne: { bag: [] } }); await yalnizIg(g); await bekle(20); assert.equal(pasif(gonderD(g.kart)), false); assert.equal(hes(g.kart).hidden, true);
});

/* ---------- 2) "Hızlı paylaş" bir kez ---------- */
test("2) sonuç kutusunun başlığı Video ve Görsel'de yalnız okuyucuda; AI Video ve Editör'de görünür kalır", () => {
  assert.ok(YY.includes("el('h4',GENEL?'kr-yy-hz-baslik':'sr',T('Hızlı paylaş','Quick share'))"));
  assert.match(oku("assets/studyo.css"), /\.sr[,{][^}]*position:absolute/);
});

/* ---------- 3) ölçü bir kez ---------- */
test("3) Görsel'de alttaki satır boş ve gizli, İndir ona bağlanmaz; Video'nun süre satırı aynı", () => {
  const i = KU.indexOf("function aktarBilgiYaz("), ab = KU.slice(i, KU.indexOf("\n}", i) + 2);
  const yaz = (VID, tek) => {
    const bagli = [], c = { VID, st: { tek, toplam: 15, t: { aspect: "4:5" } }, M: { aspects: { "4:5": [1080, 1350] }, videoFormat: () => ({ ext: "mp4" }) },
      R: { indirB: {}, aktarBilgi: { id: "ab", textContent: "eski", hidden: false } }, sn: (x) => x + " sn", sesBilgi: () => "sessiz", dby: (b, id, on) => bagli.push([id, on]), T: (a) => a, tekMi: () => tek };
    vm.runInNewContext(ab + "\naktarBilgiYaz();", c); return { ...c.R.aktarBilgi, bagli };
  };
  for (const tek of [false, true]) { const g = yaz(false, tek); assert.equal(g.textContent, ""); assert.equal(g.hidden, true); assert.deepEqual(g.bagli, [["ab", false]]); }
  const v = yaz(true, false); assert.equal(v.textContent, "Kayıt videonun süresi kadar sürer (15 sn) · sessiz"); assert.equal(v.hidden, false);
});

/* ---------- 4) örnek etiketi ---------- */
test("4) Görsel örnek etiketleri Video ile aynı biçimde: büyük harf ve mono yok", () => {
  const kural = (s) => { const i = GC.indexOf(s + "{"); assert.ok(i >= 0, s); return GC.slice(i, GC.indexOf("}", i)); };
  assert.ok(kural("#form .gs-ornek-ad").includes("font:var(--t-13-o)"));
  const b = kural("#d-bos .st-ornekler-ad"); assert.ok(b.includes("var(--govde)") && b.includes("text-transform:none") && b.includes("letter-spacing:0"));
  assert.doesNotMatch(GC, /(gs-ornek-ad|st-ornekler-ad)[^{}]*\{[^}]*(uppercase|--mono)/);
});

/* ---------- 5) tek yazım ---------- */
test("5) EN metinlerde tek yazım 'color'", () => {
  for (const [ad, s] of [["KU", KU], ["KD", KD], ["YY", YY], ["en/video", oku("en/video.html")], ["en/visual", oku("en/visual.html")]]) assert.doesNotMatch(s, /colour/i, ad);
});

/* ---------- ?v ---------- */
test("?v: değişen dosyalar yükleyen her sayfada tek ve yeni sürümle", () => {
  for (const [f, v, sayfa] of [["studyo-kurgu-yayin.js", "f55", ["gorsel", "video", "editor", "ai-video", "en/visual", "en/video", "en/editor", "en/ai-video"]], ["studyo-kurgu.js", "f101", ["gorsel", "video", "en/visual", "en/video"]], ["studyo-gorsel.css", "f57", ["gorsel", "en/visual"]]])
    for (const p of sayfa) { const l = oku(p + ".html").match(new RegExp("/" + f.replace(".", "\\.") + "\\?v=\\w+", "g")); assert.deepEqual([...new Set(l)], [`/${f}?v=${v}`], p); }
  assert.match(KU, /'kurgu-degis\.js':'f28'/);
});
