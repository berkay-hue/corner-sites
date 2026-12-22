// node --test src/smc-kutuphane-k5-istemci.test.mjs — SMC Kütüphane K5 istemci (21.12): AI Video'da kütüphane varlığı.
// Yalnız ön yüz (assets/aivideo-klip.js f7 + assets/aivideo-klip-arayuz.js f5 + _headers img-src); sunucu (aivideo*.js, varlik.js) değişmez.
// h) İnceleme bulguları: kayıtsız özel sahnede seçenek yok (sunucu opak çizer), sayı değişen revizyonda kilit kod_id ile gider,
//    video imzası dolmadan önden yenilenir (stalled/waiting/klipCiz/tekHazir), boş kütüphanede fazladan klip_oku yok.
// a) Bayrak kapalı / bilinmiyor / kutu işaretsiz → plan gövdesi, klip_oku gövdesi, form DOM'u ve kart düğmeleri aynen; depo yazılmaz.
//    Bayrak açık + hazır varlık → "Kütüphanemden görsel/video kullan" kutusu; işaretli → kutuphane:true.
// b) Plan yanıtındaki {kaynak:"varlik"} kaydı özel sahnesine bağlanır (imzalı /v/ adresi, blob değil); özel olmayan sahne bağlanmaz.
// c) İmza yenileme (sahte imza): süresi dolan → yeni URL, yüklemeye dek tek yenileme (sonsuz döngü yok), kayıt başına YENILE_AZAMI.
// d) crossOrigin="anonymous" (görsel + video); görsel cover kırpılır; F14-6 kilidi (disaBasla/disaBitir/disaCiz) varlıkta da geçerli.
// e) "Kütüphaneden değiştir": kutuphane-secici seçimi elle kilit (smc-av-kv), revizyon/taşıma/yeniden açılış/Geliştir'de korunur;
//    sunucuya klip_degistir gitmez; Pexels "Klibi değiştir" akışı bozulmaz.
// f) klip_oku bayrak açıkken kutuphane:true; silinmiş varlık (yanıtta yok ya da imza 404) sessizce düşer + kısa not (TR/EN).
// g) Pexels yolu (kayıt, atıf, kisi, durum biçimi) aynen; ?v sabitleri + CSP img-src.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const A = req("../../sites/app.socialmediacorner.co/assets/aivideo-klip-arayuz.js");
const KL = req("../../sites/app.socialmediacorner.co/assets/aivideo-klip.js");
const oku = yol => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + yol, import.meta.url), "utf8");
const bekle = async (n = 3) => { for (let k = 0; k < n; k++) await new Promise(r => setImmediate(r)); };

/* ---------- sahte DOM (createElement/createElementNS/createTextNode; innerHTML yok) ---------- */
class Dugum {
  constructor(ad) { this.tagName = ad; this.childNodes = []; this.attr = {}; this.className = ""; this.hidden = false; this.d = {}; this._t = ""; this.parentNode = null; }
  get firstChild() { return this.childNodes[0] || null; }
  get nextSibling() { const p = this.parentNode; if (!p) return null; const i = p.childNodes.indexOf(this); return p.childNodes[i + 1] || null; }
  appendChild(x) { if (x.parentNode) x.parentNode.removeChild(x); this.childNodes.push(x); x.parentNode = this; return x; }
  insertBefore(x, ref) {
    if (x.parentNode) x.parentNode.removeChild(x);
    const i = ref ? this.childNodes.indexOf(ref) : -1;
    if (i < 0) this.childNodes.push(x); else this.childNodes.splice(i, 0, x);
    x.parentNode = this; return x;
  }
  removeChild(x) { this.childNodes = this.childNodes.filter(y => y !== x); x.parentNode = null; return x; }
  set textContent(v) { this.childNodes = []; this._t = String(v); }
  get textContent() { return this._t + this.childNodes.map(x => x.textContent).join(""); }
  setAttribute(a, v) { this.attr[a] = String(v); }
  getAttribute(a) { return Object.hasOwn(this.attr, a) ? this.attr[a] : null; }
  removeAttribute(a) { delete this.attr[a]; }
  addEventListener(a, f) { (this.d[a] ||= []).push(f); }
  click() { for (const f of this.d.click || []) f({ type: "click" }); }
  bul(fn) { if (fn(this)) return this; for (const c of this.childNodes) { const r = c.bul && c.bul(fn); if (r) return r; } return null; }
}
const ser = n => !n ? "null" : n.nodeType === 3 ? JSON.stringify(n.textContent)
  : `<${n.tagName}${n.className ? "." + n.className : ""}${n.hidden ? " hidden" : ""}${n.type ? " type=" + n.type : ""}${n.checked ? " checked" : ""}`
    + `${Object.keys(n.attr).sort().map(k => ` ${k}=${n.attr[k]}`).join("")}>${n._t ? JSON.stringify(n._t) : ""}${n.childNodes.map(ser).join("")}</${n.tagName}>`;
function belge() {
  const head = new Dugum("head"), dinle = {};
  return {
    head, dinle,
    createElement: ad => new Dugum(ad),
    createElementNS: (ns, ad) => new Dugum(ad),
    createTextNode: t => ({ nodeType: 3, textContent: String(t) }),
    querySelector: s => { const m = /^link\[href="(.+)"\]$/.exec(s); return m ? head.childNodes.find(x => x.href === m[1]) || null : null; },
    addEventListener: (a, f) => (dinle[a] ||= []).push(f),
    removeEventListener: (a, f) => { dinle[a] = (dinle[a] || []).filter(g => g !== f); },
    olay(a, detail) { for (const f of [...(dinle[a] || [])]) f({ type: a, detail }); },
  };
}
function depo(ilk) {
  const s = { m: ilk ? { ...ilk } : {}, yaz: 0 };
  s.getItem = k => Object.hasOwn(s.m, k) ? s.m[k] : null;
  s.setItem = (k, v) => { s.yaz++; s.m[k] = String(v); };
  return s;
}
const kvAl = w => JSON.parse(w.localStorage.getItem("smc-av-kv") || "{}");

/* ---------- veriler ---------- */
const VU = (id, s = "a") => `https://api.socialmediacorner.co/v/${id}?s=${s}&h=x`;
const PURL = n => `https://videos.pexels.com/video-files/${n}/${n}-hd_1280_720_30fps.mp4`;
const pex = (i, n = 1000 + i) => ({ sahne_i: i, id: n, url: PURL(n), w: 1280, h: 720, sure: 3, yazar: "Ad " + i, yazar_url: "https://www.pexels.com/@ad" + i, pexels_url: "https://www.pexels.com/video/" + n + "/" });
const vk = (i, id, tur = "gorsel") => ({ sahne_i: i, kaynak: "varlik", id, tur });
/* 4 sahne: 0–2 özel (2'de Pexels sorgusu "ocean"), 3 kapanış (özel değil) */
const filmYap = () => ({ bpm: 120, sahneler: [{ tur: "ozel", vurus: 8 }, { tur: "ozel", vurus: 8 }, { tur: "ozel", vurus: 8, klip: "ocean" }, { tur: "kapanis", vurus: 8 }] });

/* sahte varlik.js (window.smcVarlik): liste / imza (404 → {_s:404}) / imzaYenile */
function Vyap({ liste = [{ id: 1, tur: "gorsel", durum: "hazir" }], sonraki = null, turde = {}, yok = [] } = {}) {
  const V = { cagri: [] };
  V.liste = f => { V.cagri.push(["liste", f]); return Promise.resolve(f && f.tur ? { varliklar: turde[f.tur] || [], sonraki: null } : { varliklar: liste, sonraki }); };
  V.imza = id => { V.cagri.push(["imza", id]); return yok.includes(id) ? Promise.reject({ ok: false, _s: 404 }) : Promise.resolve({ url: VU(id), son: 9e12, alindi: 0 }); };
  V.imzaYenile = id => { V.cagri.push(["yenile", id]); return Promise.resolve({ url: VU(id, "b"), son: 9e12, alindi: 0 }); };
  return V;
}

let kurlar, istekler, cevap, duyular;
const KLs = { ...KL, kur: (l, o) => { kurlar.push((Array.isArray(l) ? l : []).map(x => x.sahne_i + ":" + x.id)); return KL.kur(l, o); } };
/* hak: "yok" (smcHak tanımsız) | null (henüz bilinmiyor) | true | false */
function ortam({ hak = true, pexAcik = true, EN = false, V = Vyap(), kv, secici = true } = {}) {
  const d = belge();
  const w = { localStorage: depo(kv ? { "smc-av-kv": JSON.stringify(kv) } : null), ckModul: {} };
  if (hak !== "yok") w.smcHak = { kutuphane: hak === null ? null : { acik: hak } };
  const sec = { acilis: [], cb: null, ctx: null, kapandi: 0 };
  if (secici) w.ckModul["kutuphane-secici"] = { kur: ctx => { sec.ctx = ctx; return { ac: (o, cb) => { sec.acilis.push(o); sec.cb = cb; }, kapat: () => { sec.kapandi++; } }; } };
  const OZ = { K: () => ({ klip: pexAcik }), istek: (g, ms) => { istekler.push([g, ms]); return cevap(g); } };
  const U = A.kur({ w, d, EN, OZ, KL: KLs, V, duyur: m => duyular.push(m), hataYazi: e => "genel:" + (e && e.kod) });
  return { U, w, d, V, sec };
}
/* form: anahtar bir kaba konur (aivideo.js akış formu gibi), Yaratıcı kip gösterilir */
function form(U) { const kap = new Dugum("div"); kap.appendChild(U.anahtar()); U.goster(true); return kap; }

/* sahte <img> ve <video> (aivideo-klip ayarla({ resim, olustur })) */
let gorseller, videolar, log;
class SahteResim {
  constructor() { this.no = "img" + gorseller.length; this.d = {}; this.src = ""; this.naturalWidth = 0; this.naturalHeight = 0; this.crossOrigin = null; }
  addEventListener(a, f) { (this.d[a] ||= []).push(f); }
  removeEventListener(a, f) { this.d[a] = (this.d[a] || []).filter(g => g !== f); }
  removeAttribute(a) { if (a === "src") this.src = ""; }
  yay(a) { for (const f of [...(this.d[a] || [])]) f({ type: a }); }
  yukle(w = 1000, h = 1000) { this.naturalWidth = w; this.naturalHeight = h; this.yay("load"); }
}
class SahteVideo {
  constructor() { this.no = "vid" + videolar.length; this.readyState = 0; this._ct = 0; this.seeking = false; this.duration = NaN; this.videoWidth = 0; this.videoHeight = 0; this.d = {}; this.attr = {}; this.src = ""; this.crossOrigin = null; }
  get currentTime() { return this._ct; }
  set currentTime(x) { this._ct = x; this.seeking = true; log.push(["seek", this.no, x]); }
  addEventListener(a, f) { (this.d[a] ||= []).push(f); }
  removeEventListener(a, f) { this.d[a] = (this.d[a] || []).filter(g => g !== f); }
  yay(a) { for (const f of [...(this.d[a] || [])]) f({ type: a }); }
  setAttribute(a, v) { this.attr[a] = v; }
  removeAttribute() { this.src = ""; }
  load() {}
  pause() {}
  metadata(D = 12) { this.duration = D; this.videoWidth = 1280; this.videoHeight = 720; this.readyState = 1; this.yay("loadedmetadata"); }
  veri() { this.readyState = 4; this.yay("loadeddata"); }
  seekBitir() { this.seeking = false; this.readyState = Math.max(this.readyState, 2); this.yay("seeked"); }
}
function ctxYap() {
  const c = { cagri: [], globalAlpha: 1, fillStyle: "#000", yigin: [] };
  c.save = () => c.yigin.push([c.globalAlpha, c.fillStyle]);
  c.restore = () => { [c.globalAlpha, c.fillStyle] = c.yigin.pop(); };
  c.fillRect = (...a) => c.cagri.push(["fillRect", ...a]);
  c.drawImage = (img, ...a) => c.cagri.push(["drawImage", img.no, ...a]);
  return c;
}
const cYap = film => ({ ctx: ctxYap(), film, P: { zemin: "#fff" }, w: 1080, h: 1920 });
const cizim = c => c.ctx.cagri.filter(x => x[0] === "drawImage");

beforeEach(() => {
  while (KL.disaMi()) KL.disaBitir();
  gorseller = []; videolar = []; log = [];
  KL.kur([], {
    kirli: null, tuval: null, imza: null, simdi: null,
    resim: () => { const r = new SahteResim(); gorseller.push(r); return r; },
    olustur: () => { const v = new SahteVideo(); videolar.push(v); return v; },
  });
  kurlar = []; istekler = []; duyular = [];
  cevap = () => Promise.resolve({ ok: false, durum: "yok" });
});

/* ================= a) bayrak kapalı → aynen; açık → kutu ================= */
test("bayrak kapalı/tanımsız/bilinmiyor: form DOM'u, plan gövdesi, kart düğmeleri ve klip_oku gövdesi aynen; varlık modülü çağrılmaz, depo yazılmaz", async () => {
  const sonuc = [];
  for (const hak of ["yok", false, null]) {
    kurlar = []; istekler = [];
    cevap = g => Promise.resolve(g.mod === "klip_oku" ? { ok: true, klip: [pex(2), vk(1, 7)], sorgu: { 2: "ocean" } } : { ok: false });
    const { U, w, V } = ortam({ hak });
    const kap = form(U);
    await bekle();
    const an = kap.bul(x => x.tagName === "input");
    an.checked = true;
    const g1 = U.govde({ mod: "plan", kip: "yaratici" }, true), g2 = U.govde({ mod: "plan", kip: "yaratici" }, false);
    const P = { id: "p1", film: filmYap() };
    U.yanit({ film: filmYap(), klip: [vk(1, 7), pex(2)] }, "p1"); // bayrak kapalıyken varlık kaydı yok sayılır
    U.ac(P, null);
    await bekle();
    const dug = [0, 1, 2, 3].map(i => ser(U.dugme(i)));
    U.kapat();
    U.ac({ id: "p9", film: filmYap() }, null);
    await bekle();
    sonuc.push({ dom: ser(kap), g1, g2, dug, kur: kurlar.slice(), istek: istekler.map(x => x[0]) });
    assert.deepEqual(V.cagri, [], "liste/imza çağrılmaz");
    assert.equal(w.localStorage.yaz, 0, "depo yazılmaz");
    assert.equal(kap.childNodes.length, 1, "kütüphane kutusu eklenmez");
    assert.equal(KL.kaynak(1), null);
  }
  assert.deepEqual(sonuc[1], sonuc[0]);
  assert.deepEqual(sonuc[2], sonuc[0]);
  const s = sonuc[0];
  assert.deepEqual(s.g1, { mod: "plan", kip: "yaratici", klip: true });
  assert.deepEqual(s.g2, { mod: "plan", kip: "yaratici" });
  assert.deepEqual(s.istek, [{ mod: "klip_oku", klip: true, proje_id: "p9" }], "kutuphane anahtarı yok");
  assert.deepEqual(s.kur, [["2:1002"], [], [], ["2:1002"]], "plan yanıtında yalnız Pexels; klip_oku yanıtındaki varlık da yok sayılır");
  assert.equal(s.dug[1], "null");
  assert.match(s.dug[2], /^<div\.av-klip-deg>/);
  assert.doesNotMatch(s.dug.join(""), /av-kut|Kütüphane/);
});

test("bayrak bilinmiyorken smc:kutuphane olayı (acik:true) gelince kutu belirir; olay tek dinleyici", async () => {
  const { U, w, d } = ortam({ hak: null });
  const kap = form(U);
  U.goster(true);
  assert.equal((d.dinle["smc:kutuphane"] || []).length, 1, "bir kez dinlenir");
  w.smcHak.kutuphane = { acik: true };
  d.olay("smc:kutuphane", { acik: true });
  await bekle();
  assert.equal(kap.childNodes.length, 2);
  assert.equal(kap.childNodes[1].className, "av-kut-anahtar");
  assert.equal(kap.childNodes[1].hidden, false);
  assert.equal((d.dinle["smc:kutuphane"] || []).length, 0, "dinleyici kalkar");
});

test("bayrak açık: kutu yalnız hazır görsel/logo/video varken, Pexels anahtarının hemen altında; işaretsiz → gövde aynen, işaretli → kutuphane:true, Standart kip → yok", async () => {
  const { U, V } = ortam({ hak: true, pexAcik: false });
  const kap = form(U);
  await bekle();
  assert.equal(kap.childNodes.length, 2);
  const kb = kap.childNodes[1], i = kb.bul(x => x.tagName === "input");
  assert.equal(kap.childNodes[0].className, "av-klip-anahtar");
  assert.equal(kap.childNodes[0].hidden, true, "Pexels bayrağı kapalı: Pexels anahtarı gizli, kütüphane kutusu yine görünür");
  assert.equal(kb.hidden, false);
  assert.equal(i.type, "checkbox"); assert.equal(i.checked, false, "varsayılan kapalı");
  assert.match(kb.textContent, /^Kütüphanemden görsel\/video kullanUygun sahnelerin arkasına/);
  assert.deepEqual(U.govde({ mod: "plan", kip: "yaratici" }, true), { mod: "plan", kip: "yaratici" }, "işaretsiz → aynen");
  i.checked = true;
  assert.deepEqual(U.govde({ mod: "plan", kip: "yaratici" }, true), { mod: "plan", kip: "yaratici", kutuphane: true });
  assert.deepEqual(U.govde({ mod: "plan" }, false), { mod: "plan" }, "Standart kip → yok");
  U.goster(false);
  assert.equal(kb.hidden, true);
  assert.deepEqual(U.govde({ mod: "plan" }, true), { mod: "plan" }, "gizli kutu → yok");
  U.goster(true);
  assert.equal(kap.childNodes.length, 2, "ikinci kez eklenmez");
  assert.deepEqual(V.cagri.filter(x => x[0] === "liste").length, 1, "hazır bilgisi bir kez sorulur");
});

test("bayrak açık ama kütüphane boş / yalnız işlenen dosya → kutu yok; ilk sayfada yoksa ve devamı varsa türe göre sorulur", async () => {
  const bos = ortam({ hak: true, V: Vyap({ liste: [{ id: 3, tur: "gorsel", durum: "isleniyor" }, { id: 4, tur: "pdf", durum: "hazir" }] }) });
  const k1 = form(bos.U);
  await bekle();
  assert.equal(k1.childNodes.length, 1);
  assert.deepEqual(bos.U.govde({ mod: "plan" }, true), { mod: "plan" });
  const sayfa = ortam({ hak: true, V: Vyap({ liste: [], sonraki: "c1", turde: { video: [{ id: 8, tur: "video", durum: "hazir" }] } }) });
  const k2 = form(sayfa.U);
  await bekle(6);
  assert.deepEqual(sayfa.V.cagri, [["liste", {}], ["liste", { tur: "gorsel" }], ["liste", { tur: "logo" }], ["liste", { tur: "video" }]]);
  assert.equal(k2.childNodes.length, 2);
});

/* ================= b) plan yanıtı → sahne ================= */
test("plan yanıtındaki varlık kaydı özel sahnesine bağlanır (imzalı /v/ adresi); özel olmayan sahne bağlanmaz; Pexels sahnesi aynen; atıf yalnız Pexels", async () => {
  const { U, w, V } = ortam({ hak: true });
  const film = filmYap();
  U.yanit({ film, klip: [vk(1, 7, "gorsel"), vk(3, 8, "video"), pex(2), { sahne_i: 0, kaynak: "varlik", id: -1, tur: "gorsel" }, vk(0, 9, "pdf")] }, "p1");
  const P = { id: "p1", film: { bpm: 120, sahneler: film.sahneler.map(s => ({ ...s })) } };
  const at = U.ac(P, null);
  assert.deepEqual(kurlar[0], ["2:1002"], "ilk kur: varlığın adresi henüz yok");
  await bekle();
  assert.deepEqual(V.cagri.filter(x => x[0] === "imza"), [["imza", 7]], "yalnız geçerli + özel sahnedeki varlık imzalanır");
  assert.deepEqual(kurlar.at(-1), ["1:7", "2:1002"]);
  assert.equal(KL.kaynak(1), "varlik");
  assert.deepEqual(KL.varlik(1), { id: 7, tur: "gorsel" });
  assert.equal(KL.kaynak(2), "pexels");
  assert.equal(KL.kaynak(3), null);
  assert.equal(KL.atif(1), null, "varlıkta atıf yok");
  assert.equal(at.textContent, "Video: Ad 2 / Pexels");
  assert.equal(U.metin(), "Video: Ad 2 / Pexels");
  assert.deepEqual(istekler, [], "plan yanıtıyla açılışta klip_oku yok");
  assert.deepEqual(kvAl(w), { p1: { 1: { id: 7, tur: "gorsel", e: 0 } } }, "sunucu varlığı hatırlanır (e:0)");
});

test("varlık sahnesinde Pexels kaydı gizlenir ve Pexels 'Klibi değiştir' görünmez (sunucu orada 400 döner)", async () => {
  const { U } = ortam({ hak: true });
  const film = filmYap();
  U.yanit({ film, klip: [vk(2, 7), pex(2)] }, "p1");
  U.ac({ id: "p1", film: { sahneler: film.sahneler.map(s => ({ ...s })) } }, null);
  await bekle();
  assert.deepEqual(kurlar.at(-1), ["2:7"]);
  const k = U.dugme(2);
  assert.equal(k.className, "av-klip-deg av-kut-deg", "yalnız Kütüphaneden değiştir");
  assert.equal(U.metin(), "");
});

/* ================= c) imza yenileme ================= */
test("istemci kaydı: yalnız imzalı https /v/<id>? adresi ve aynı id; blob/http/başka id/geçersiz tür düşer; varlık Pexels video sınırına sayılmaz", () => {
  assert.equal(KL.kur([{ ...vk(0, 5), url: "blob:https://app.socialmediacorner.co/x" }]), 0);
  assert.equal(KL.kur([{ ...vk(0, 5), url: "http://api.socialmediacorner.co/v/5?s=1" }]), 0);
  assert.equal(KL.kur([{ ...vk(0, 5), url: VU(6) }]), 0, "URL'deki no kayıttakiyle aynı olmalı");
  assert.equal(KL.kur([{ ...vk(0, 5, "pdf"), url: VU(5) }]), 0);
  assert.equal(KL.kur([{ ...vk(0, 5), url: VU(5) }]), 1);
  const L = [0, 1, 2, 3].map(i => pex(i, 5000 + i)).concat([{ ...vk(4, 5), url: VU(5) }, { ...vk(5, 6, "video"), url: VU(6) }]);
  assert.equal(KL.kur(L), KL.AZAMI_KLIP + 2, "Pexels sınırı (AZAMI_KLIP) dolu olsa da varlıklar kurulur");
  assert.deepEqual(KL.VARLIK_TUR, ["gorsel", "logo", "video"]);
});

test("görsel varlık: crossOrigin=anonymous, cover kırpma; süresi dolan imza (error) → tek yenileme, yeni URL; yüklemeye dek ikinci yenileme yok → bozuk (döngü yok)", async () => {
  const istenen = [];
  KL.ayarla({ imza: no => { istenen.push(no); return Promise.resolve({ url: VU(no, "b" + istenen.length) }); } });
  const film = filmYap();
  KL.kur([{ ...vk(1, 5), url: VU(5) }]);
  const c = cYap(film);
  assert.equal(KL.klipCiz(c, 1, 0.5), false, "görsel henüz yüklenmedi → zemin");
  assert.equal(gorseller.length, 1);
  const g = gorseller[0];
  assert.equal(g.crossOrigin, "anonymous");
  assert.equal(g.src, VU(5));
  assert.deepEqual(KL.resimDurum(), [1]);
  g.yay("error"); // /v/ 403: imza süresi doldu
  await bekle();
  assert.deepEqual(istenen, [5]);
  assert.equal(g.src, VU(5, "b1"), "aynı öğe yeni URL'ye geçer");
  assert.deepEqual(KL.durum().bozuk, []);
  g.yay("error"); // yeni adres de düştü (yükleme olmadan)
  await bekle();
  assert.deepEqual(istenen, [5], "ikinci yenileme yok");
  assert.deepEqual(KL.durum().bozuk, [1], "bozuk → zemin");
  assert.equal(KL.klipCiz(c, 1, 0.5), false);
  assert.equal(gorseller.length, 1, "bozuk varlık yeniden açılmaz");

  // başarılı yükleme sonrası yenileme hakkı yeniden açılır; çizim cover
  KL.kur([{ ...vk(1, 6), url: VU(6) }]);
  KL.klipCiz(c, 1, 0.5);
  const g2 = gorseller[1];
  g2.yukle(1000, 1000);
  assert.equal(KL.klipCiz(c, 1, 0.5), true);
  const r = KL.kapak(1000, 1000, 1080, 1920);
  assert.deepEqual(cizim(c).at(-1), ["drawImage", g2.no, r.sx, r.sy, r.sw, r.sh, 0, 0, 1080, 1920]);
  g2.yay("error"); await bekle();
  g2.yukle(); g2.yay("error"); await bekle();
  assert.deepEqual(istenen, [5, 6, 6], "her başarılı yüklemeden sonra bir yenileme");
  assert.equal(g2.src, VU(6, "b3"));
});

test("imza yenileme kayıt başına en çok YENILE_AZAMI; geçersiz yeni URL (başka id) ya da red → bozuk", async () => {
  let n = 0;
  KL.ayarla({ imza: no => { n++; return { url: VU(no, "y" + n) }; } });
  const film = filmYap();
  KL.kur([{ ...vk(0, 5), url: VU(5) }]);
  KL.klipCiz(cYap(film), 0, 0.5);
  const g = gorseller[0];
  for (let k = 0; k < KL.YENILE_AZAMI; k++) { g.yay("error"); await bekle(); g.yukle(); }
  assert.equal(n, KL.YENILE_AZAMI);
  g.yay("error"); await bekle();
  assert.equal(n, KL.YENILE_AZAMI, "sınırdan sonra yenileme yok");
  assert.deepEqual(KL.durum().bozuk, [0]);

  KL.ayarla({ imza: () => Promise.resolve({ url: VU(99) }) });
  KL.kur([{ ...vk(0, 7), url: VU(7) }]);
  KL.klipCiz(cYap(film), 0, 0.5);
  gorseller.at(-1).yay("error"); await bekle();
  assert.deepEqual(KL.durum().bozuk, [0], "başka id'li adres kabul edilmez");

  KL.ayarla({ imza: () => Promise.reject(new Error("ag")) });
  KL.kur([{ ...vk(0, 8), url: VU(8) }]);
  KL.klipCiz(cYap(film), 0, 0.5);
  gorseller.at(-1).yay("error"); await bekle();
  assert.deepEqual(KL.durum().bozuk, [0]);

  KL.ayarla({ imza: null });
  KL.kur([{ ...vk(0, 9), url: VU(9) }]);
  KL.klipCiz(cYap(film), 0, 0.5);
  gorseller.at(-1).yay("error"); await bekle();
  assert.deepEqual(KL.durum().bozuk, [0], "yenileyici yoksa doğrudan bozuk");
});

test("video varlık: crossOrigin=anonymous, Pexels ile aynı seek; 403 → yeni src, seek aynı hedefe kaldığı yerden; tekHazir yenileme sırasında düşmez", async () => {
  const istenen = [];
  KL.ayarla({ imza: no => { istenen.push(no); return Promise.resolve(VU(no, "b")); } });
  const film = filmYap();
  KL.kur([{ ...vk(1, 6, "video"), url: VU(6) }]);
  const c = cYap(film);
  KL.klipCiz(c, 1, 2.0);
  assert.equal(videolar.length, 1);
  const v = videolar[0];
  assert.equal(v.crossOrigin, "anonymous");
  assert.equal(v.src, VU(6));
  assert.deepEqual(KL.durum().video, ["v6"]);
  v.metadata(12); v.veri();
  KL.klipCiz(c, 1, 2.0);
  const hedef = log.at(-1)[2];
  v.seekBitir();
  const bek = KL.klipHazir(film, 4 + 2.5, { motor: { ozelKareler: () => [{ i: 1, t: 2.5 }] }, sure: 1000 });
  v.yay("error"); // süresi doldu
  await bekle();
  assert.deepEqual(istenen, [6]);
  assert.equal(v.src, VU(6, "b"));
  assert.deepEqual(KL.durum().bozuk, []);
  v.readyState = 1; v.seeking = false; v.yay("loadedmetadata");
  v.seekBitir();
  assert.equal(await bek, 1, "dışa aktarma beklemesi yeni src ile tamamlanır");
  log = [];
  v._ct = 0;
  KL.klipCiz(c, 1, 2.0);
  assert.deepEqual(log, [], "yenileme sürerken (yeni src verisi gelmeden) önizleme seek etmez");
  v.veri(); // yeni src'nin verisi geldi → yenileme bitti
  KL.klipCiz(c, 1, 2.0);
  assert.equal(log.at(-1)[2], hedef, "seek aynı hedefe (kaldığı yer)");
  v.yay("error"); await bekle();
  assert.deepEqual(istenen, [6, 6], "başarılı yüklemeden sonra yeni bir yenileme hakkı");
});

/* ================= d) F14-6 kilidi ================= */
test("F14-6 kilidi varlıkta: dışa aktarma sürerken önizleme çizmez, disaCiz çizer; kur ertelenir, disaBitir'de uygulanır", async () => {
  const film = filmYap();
  KL.kur([{ ...vk(0, 5), url: VU(5) }]);
  const c = cYap(film);
  KL.klipCiz(c, 0, 0.5);
  gorseller[0].yukle(800, 600);
  assert.equal(KL.disaBasla(), 1);
  assert.equal(KL.klipCiz(c, 0, 0.5), false, "kilitte önizleme yok");
  assert.equal(KL.disaCiz(() => KL.klipCiz(c, 0, 0.5)), true, "dışa aktarmanın kendi karesi çizilir");
  assert.equal(cizim(c).length, 1);
  let uyg = 0;
  KL.kur([{ ...vk(1, 6), url: VU(6) }], { uygulandi: () => uyg++ });
  assert.deepEqual(KL.varlik(0), { id: 5, tur: "gorsel" }, "kur ertelendi: eski kayıt");
  assert.equal(await KL.klipHazir(film, 0.2, { motor: { ozelKareler: () => [{ i: 0, t: 0.2 }] }, sure: 50 }), 1, "yüklü görsel hazır");
  KL.disaBitir();
  assert.equal(uyg, 1);
  assert.equal(KL.varlik(0), null);
  assert.deepEqual(KL.varlik(1), { id: 6, tur: "gorsel" });
});

/* ================= e) Kütüphaneden değiştir ================= */
test("Kütüphaneden değiştir: seçici (f1) açılır, seçim elle kilit olur (sunucuya klip_degistir yok); Pexels 'Klibi değiştir' aynen çalışır", async () => {
  const { U, w, d, V, sec } = ortam({ hak: true });
  const film = filmYap();
  U.yanit({ film, klip: [pex(2), vk(1, 7)] }, "p1");
  const P = { id: "p1", film: { bpm: 120, sahneler: film.sahneler.map(s => ({ ...s })) } };
  U.ac(P, null);
  await bekle();
  assert.equal(U.dugme(3), null, "özel olmayan sahnede yok");
  assert.equal(U.dugme(0), null, "sunucu kaydı olmayan özel sahnede yok (sunucu orayı opak çizer)");
  const k1 = U.dugme(1);
  assert.equal(k1.className, "av-klip-deg av-kut-deg");
  const b = k1.bul(x => x.tagName === "button");
  assert.equal(b.textContent, "Kütüphaneden değiştir");
  assert.equal(b.type, "button");
  const k2 = U.dugme(2);
  assert.equal(k2.className, "av-klip-dugmeler");
  assert.equal(k2.childNodes[0].className, "av-klip-deg");
  assert.equal(k2.childNodes[0].bul(x => x.tagName === "button").textContent, "Klibi değiştir");
  assert.equal(k2.childNodes[1].className, "av-klip-deg av-kut-deg");

  b.click();
  await bekle();
  assert.equal(sec.acilis.length, 1);
  assert.equal(sec.acilis[0].tur, "gorsel");
  assert.equal(sec.acilis[0].acan, b);
  for (const a of ["T", "el", "d", "EN", "ikon", "dugme", "varlikAl"]) assert.ok(a in sec.ctx, a);
  assert.equal(sec.ctx.ikon("kapat").tagName, "svg");
  assert.equal(d.head.childNodes.filter(x => x.href === "/assets/varlik.css?v=f12").length, 1, "seçici CSS bir kez");
  sec.cb({ id: "42", tur: "gorsel", ad: "Logo" });
  await bekle();
  assert.deepEqual(V.cagri.filter(x => x[0] === "imza").map(x => x[1]), [7, 42]);
  assert.deepEqual(KL.varlik(1), { id: 42, tur: "gorsel" });
  assert.equal(k1.childNodes[1].textContent, "Sahne arka planı kütüphaneden değiştirildi.");
  assert.equal(k1.childNodes[1].getAttribute("role"), "status");
  assert.ok(duyular.includes("Sahne arka planı kütüphaneden değiştirildi."));
  assert.deepEqual(kvAl(w), { p1: { 1: { id: 42, tur: "gorsel", e: 1, z: 1 } } });
  assert.deepEqual(istekler.map(x => x[0].mod), [], "sunucu klip kaydı değişmez");

  // Pexels akışı: istek gövdesi ve yanıt aynen
  cevap = g => Promise.resolve(g.mod === "klip_degistir" ? { ok: true, klip: [pex(2, 2222)], ucretsiz_kalan: 1 } : { ok: false });
  k2.childNodes[0].bul(x => x.tagName === "button").click();
  await bekle();
  assert.deepEqual(istekler.map(x => x[0]), [{ mod: "klip_degistir", klip: true, proje_id: "p1", sahne_i: 2 }]);
  assert.deepEqual(kurlar.at(-1), ["1:42", "2:2222"]);
  assert.equal(k2.childNodes[0].childNodes[1].textContent, "Klip değiştirildi.");

  // aynı sahnede elle değişim: Pexels kartı gizlenir, varlık Pexels'in önüne geçer
  k2.childNodes[1].bul(x => x.tagName === "button").click();
  await bekle();
  sec.cb({ id: 43, tur: "logo" });
  await bekle();
  assert.equal(k2.childNodes[0].hidden, true);
  assert.deepEqual(kurlar.at(-1), ["1:42", "2:43"]);
  assert.equal(U.metin(), "", "atıf satırı Pexels kalmayınca boş");
  // geçersiz seçim yok sayılır
  sec.cb({ id: "0", tur: "gorsel" }); sec.cb({ id: 5, tur: "pdf" }); sec.cb(null);
  await bekle();
  assert.deepEqual(kvAl(w).p1, { 1: { id: 42, tur: "gorsel", e: 1, z: 1 }, 2: { id: 43, tur: "logo", e: 1, z: 1 } });
  U.kapat();
  assert.equal(sec.kapandi, 1, "kapatınca seçici kapanır");
});

test("elle kilit: revizyon (tüm sahne nesneleri yenilenir) ve taşıma sonrası sahneyle gider; yeniden açılışta sunucu varlığının önüne geçer", async () => {
  const { U, w, sec } = ortam({ hak: true });
  cevap = g => Promise.resolve(g.mod === "klip_oku" ? { ok: true, klip: [vk(1, 7)] } : { ok: false });
  const P = { id: "p1", film: filmYap() };
  U.ac(P, null);
  await bekle(6);
  U.dugme(1).bul(x => x.tagName === "button").click();
  await bekle();
  sec.cb({ id: 42, tur: "gorsel" });
  await bekle();
  assert.deepEqual(KL.varlik(1), { id: 42, tur: "gorsel" });
  // revizyon: AK.filmTasi gibi tüm sahneler yeni nesne, sayı aynı
  P.film.sahneler = P.film.sahneler.map(s => ({ ...s }));
  U.esitle();
  assert.deepEqual(KL.varlik(1), { id: 42, tur: "gorsel" }, "revizyondan sonra da kilitli");
  // taşıma: sahne 1 başa
  const S = P.film.sahneler;
  P.film.sahneler = [S[1], S[0], S[2], S[3]];
  assert.equal(U.esitle(), true);
  assert.deepEqual(KL.varlik(0), { id: 42, tur: "gorsel" });
  assert.equal(KL.varlik(1), null);
  assert.deepEqual(kvAl(w).p1, { 0: { id: 42, tur: "gorsel", e: 1, z: 1 } }, "depo yeni dizinle");
  // yeniden açılış: sunucu aynı sahneye başka varlık (9) dönse de elle seçim kalır
  U.kapat();
  istekler = [];
  cevap = g => Promise.resolve(g.mod === "klip_oku" ? { ok: true, klip: [vk(0, 9), pex(2)], sorgu: { 2: "ocean" } } : { ok: false });
  U.ac({ id: "p1", film: { bpm: 120, sahneler: P.film.sahneler.map(s => ({ ...s })) } }, null);
  await bekle(5);
  assert.deepEqual(istekler.map(x => x[0]), [{ mod: "klip_oku", klip: true, proje_id: "p1", kutuphane: true }]);
  assert.deepEqual(KL.varlik(0), { id: 42, tur: "gorsel" });
  assert.equal(KL.kaynak(2), "pexels");
});

test("Geliştir çocuğu (tv.ebeveyn_id): kendi kaydı yoksa ebeveynin elle seçimleri kopyalanır (sunucudan hatırlananlar değil)", async () => {
  const { U, w } = ortam({ hak: true, kv: { p1: { 1: { id: 42, tur: "gorsel", e: 1 }, 0: { id: 9, tur: "video", e: 0 } } } });
  cevap = () => Promise.resolve({ ok: true, klip: [vk(1, 7)] }); // Geliştir çocuğu ebeveynin klip_<i> kayıtlarını devralır
  U.ac({ id: "p2", tv: { tur: "gelistir", ebeveyn_id: "p1" }, film: filmYap() }, null);
  await bekle(5);
  assert.deepEqual(istekler.map(x => x[0]), [{ mod: "klip_oku", klip: true, proje_id: "p2", kutuphane: true }]);
  assert.deepEqual(KL.varlik(1), { id: 42, tur: "gorsel" });
  assert.equal(KL.varlik(0), null);
  assert.deepEqual(kvAl(w).p2, { 1: { id: 42, tur: "gorsel", e: 1, z: 1 } });
  assert.ok(kvAl(w).p1, "ebeveyn kaydı kalır");
});

/* ================= f) klip_oku + silinmiş varlık ================= */
test("klip_oku kutuphane:true; depoda hatırlanan varlık yanıtta yoksa (silinmiş) sessizce düşer + kısa not; imza 404 de düşer", async () => {
  const { U, w } = ortam({ hak: true, V: Vyap({ yok: [11] }), kv: { p1: { 0: { id: 9, tur: "gorsel", e: 0 } } } });
  cevap = g => Promise.resolve(g.mod === "klip_oku" ? { ok: true, klip: [vk(1, 11, "video"), pex(2)], sorgu: { 2: "ocean" } } : { ok: false });
  const kap = new Dugum("div");
  const at = U.ac({ id: "p1", film: filmYap() }, null);
  kap.appendChild(at);
  await bekle(6);
  assert.deepEqual(istekler.map(x => x[0]), [{ mod: "klip_oku", klip: true, proje_id: "p1", kutuphane: true }]);
  assert.equal(KL.kaynak(0), null, "silinmiş: zemin");
  assert.equal(KL.kaynak(1), null, "imza 404: zemin");
  assert.equal(KL.kaynak(2), "pexels", "Pexels sahnesi etkilenmez");
  const not = kap.childNodes[1];
  assert.equal(not.className, "ipucu av-kut-not");
  assert.equal(not.getAttribute("role"), "status");
  assert.equal(not.textContent, "Kütüphanedeki bir dosya bulunamadı; sahne varsayılan arka planla gösteriliyor.");
  assert.equal(kap.childNodes.length, 2, "not bir kez");
  assert.ok(duyular.includes(not.textContent));
  assert.deepEqual(kvAl(w).p1 || {}, {}, "düşen varlık depodan da silinir");
});

test("klip_oku: bayrak kapalıyken kutuphane gönderilmez, depo okunmaz/yazılmaz; yalnız özel sahneli (klip sorgusuz) filmde bayrak açıkken istek atılır", async () => {
  const kv = { p1: { 1: { id: 42, tur: "gorsel", e: 1 } } };
  const kapali = ortam({ hak: false, kv });
  const once = kapali.w.localStorage.m["smc-av-kv"];
  cevap = () => Promise.resolve({ ok: true, klip: [vk(1, 42)] });
  const sorgusuz = { id: "p1", film: { sahneler: [{ tur: "ozel" }, { tur: "ozel" }] } };
  kapali.U.ac(sorgusuz, null);
  await bekle();
  assert.deepEqual(istekler, [], "klip sorgusu yok + bayrak kapalı → istek yok (eski davranış)");
  assert.equal(KL.kaynak(1), null);
  assert.equal(kapali.w.localStorage.m["smc-av-kv"], once);
  assert.equal(kapali.w.localStorage.yaz, 0);
  const acik = ortam({ hak: true });
  acik.U.ac({ id: "p3", film: { sahneler: [{ tur: "ozel" }, { tur: "ozel" }] } }, null);
  await bekle(5);
  assert.deepEqual(istekler.map(x => x[0]), [{ mod: "klip_oku", klip: true, proje_id: "p3", kutuphane: true }]);
  assert.deepEqual(KL.varlik(1), { id: 42, tur: "gorsel" });
});

test("ağ hatası (imza 5xx) varlığı düşürmez: not yok, sahne o an zemin; sonraki açılışta yeniden denenir", async () => {
  const V = Vyap();
  let hata = true;
  V.imza = id => { V.cagri.push(["imza", id]); return hata ? Promise.reject({ ok: false, _s: 503 }) : Promise.resolve({ url: VU(id) }); };
  const { U, w } = ortam({ hak: true, V });
  const film = filmYap();
  U.yanit({ film, klip: [vk(1, 7)] }, "p1");
  U.ac({ id: "p1", film: { sahneler: film.sahneler.map(s => ({ ...s })) } }, null);
  await bekle();
  assert.equal(KL.kaynak(1), null);
  assert.deepEqual(duyular, []);
  assert.deepEqual(kvAl(w).p1, { 1: { id: 7, tur: "gorsel", e: 0 } }, "hatırlanır");
  hata = false;
  cevap = () => Promise.resolve({ ok: true, klip: [vk(1, 7)] });
  U.kapat();
  U.ac({ id: "p1", film: filmYap() }, null);
  await bekle(5);
  assert.deepEqual(KL.varlik(1), { id: 7, tur: "gorsel" });
});

test("imza yenileme arayüzden: SmcAvKlip süresi dolan varlık için varlik.js imzaYenile çağırır; eşleşme yeni adresi tutar (yeniden kur yok)", async () => {
  const { U, V } = ortam({ hak: true });
  const film = filmYap();
  U.yanit({ film, klip: [vk(1, 7)] }, "p1");
  const P = { id: "p1", film: { bpm: 120, sahneler: film.sahneler.map(s => ({ ...s })) } };
  U.ac(P, null);
  await bekle();
  KL.klipCiz(cYap(P.film), 1, 0.5);
  const g = gorseller.at(-1);
  assert.equal(g.src, VU(7));
  const n = kurlar.length;
  g.yay("error");
  await bekle();
  assert.deepEqual(V.cagri.filter(x => x[0] === "yenile"), [["yenile", 7]]);
  assert.equal(g.src, VU(7, "b"));
  assert.equal(U.esitle(), false, "adres değişti ama video yeniden kurulmaz");
  assert.equal(kurlar.length, n);
});

/* ================= g) Pexels aynen + TR/EN + ?v ================= */
test("Pexels yolu aynen: bayrak açık/kapalı aynı kur, atıf, metin ve Pexels kartı; istemci kaydı kaynak 'pexels', atif/kisi/durum biçimi değişmez", async () => {
  const sonuc = [];
  for (const hak of [false, true]) {
    kurlar = [];
    const { U } = ortam({ hak });
    const film = filmYap();
    U.yanit({ film, klip: [pex(2)] }, "p1");
    const at = U.ac({ id: "p1", film: { sahneler: film.sahneler.map(s => ({ ...s })) } }, null);
    await bekle();
    const k = U.dugme(2);
    sonuc.push({ kur: kurlar.slice(), at: ser(at), metin: U.metin(), pexKart: ser(hak ? k.childNodes[0] : k) });
  }
  assert.deepEqual(sonuc[1], sonuc[0]);
  assert.deepEqual(KL.atif(2), { sahne_i: 2, yazar: "Ad 2", yazar_url: "https://www.pexels.com/@ad2", pexels_url: "https://www.pexels.com/video/1002/" });
  assert.equal(KL.kaynak(2), "pexels");
  assert.equal(KL.varlik(2), null);
  assert.equal(KL.kisi(2), false);
  assert.deepEqual(Object.keys(KL.durum()), ["kayit", "havuz", "bozuk", "video"]);
  KL.kur([{ ...vk(0, 5), url: VU(5) }]);
  assert.equal(KL.kisi(0), null, "varlıkta insan etiketi ölçülmez");
  assert.deepEqual(KL.atiflar(), [], "varlık atıf listesine girmez");
});

test("TR/EN metinler: kutu, ipucu, düğme, başarı, açılamadı, kütüphane açılamadı, silinmiş not", async () => {
  for (const EN of [false, true]) {
    const T = (tr, en) => EN ? en : tr;
    cevap = g => Promise.resolve(g.mod === "klip_oku" ? { ok: true, klip: [vk(0, 5)] } : { ok: false });
    const { U, sec } = ortam({ hak: true, EN, V: Vyap({ yok: [13] }) });
    const kap = form(U);
    await bekle();
    assert.equal(kap.childNodes[1].childNodes[0].textContent, T("Kütüphanemden görsel/video kullan", "Use my library"));
    assert.equal(kap.childNodes[1].childNodes[1].textContent, T("Uygun sahnelerin arkasına kütüphanendeki görsel ve videolar konur; yazılar okunur kalır.", "Puts images and videos from your library behind suitable scenes; text stays readable."));
    const at = U.ac({ id: "p1", film: filmYap() }, null);
    const dis = new Dugum("div"); dis.appendChild(at);
    await bekle(6);
    const k = U.dugme(0), b = k.bul(x => x.tagName === "button");
    assert.equal(b.textContent, T("Kütüphaneden değiştir", "Replace from library"));
    b.click(); await bekle(); sec.cb({ id: 12, tur: "gorsel" }); await bekle();
    assert.equal(k.childNodes[1].textContent, T("Sahne arka planı kütüphaneden değiştirildi.", "Scene background replaced from your library."));
    b.click(); await bekle(); sec.cb({ id: 13, tur: "gorsel" }); await bekle();
    assert.equal(k.childNodes[1].textContent, T("Seçilen dosya şu an açılamadı; sahne varsayılan arka planla kaldı.", "The selected file couldn't be opened right now; the scene keeps its default background."));
    assert.equal(dis.childNodes[1].textContent, T("Kütüphanedeki bir dosya bulunamadı; sahne varsayılan arka planla gösteriliyor.", "A library file wasn't found; the scene uses the default background."));
    // seçici modülü yüklenemezse
    const y = ortam({ hak: true, EN, secici: false });
    y.U.ac({ id: "p1", film: filmYap() }, null);
    await bekle(6);
    const k2 = y.U.dugme(0);
    k2.bul(x => x.tagName === "button").click();
    await bekle();
    assert.equal(k2.childNodes[1].textContent, T("Kütüphane açılamadı; biraz sonra yeniden dene.", "Your library couldn't be opened; try again shortly."));
  }
});

test("modül yükleme: varlik.js ve kutuphane-secici.js k3 ile aynı ?v (f1) ile istenir; varlık modülü yoksa yüklenir", async () => {
  const d = belge(), w = { localStorage: depo(), smcHak: { kutuphane: { acik: true } }, ckModul: {} }, yuk = [];
  const U = A.kur({ w, d, OZ: { K: () => ({ klip: false }), istek: () => Promise.resolve({ ok: true, klip: [vk(0, 5)] }) }, KL: KLs,
    yukle: (a, v) => {
      yuk.push(a + "?v=" + v);
      if (a === "varlik.js") w.smcVarlik = Vyap();
      if (a === "kutuphane-secici.js") w.ckModul["kutuphane-secici"] = { kur: () => ({ ac: () => {}, kapat: () => {} }) };
    } });
  form(U);
  await bekle();
  U.ac({ id: "p1", film: filmYap() }, null);
  await bekle(6);
  U.dugme(0).bul(x => x.tagName === "button").click();
  await bekle();
  assert.deepEqual(yuk, ["varlik.js?v=f1", "kutuphane-secici.js?v=f1"]);
  const src = oku("assets/aivideo-klip-arayuz.js");
  assert.match(src, /SECICI_V = 'f1', VARLIK_V = 'f1', VCSS = '\/assets\/varlik\.css\?v=f12'/);
  /* AI Video inceleme #8: tembel CSS ?v'si Kütüphane sayfalarındaki varlik.css ?v'siyle aynı (eski ?v immutable önbellekte kalır).
     Geçici istisna (Kütüphane inceleme #5 + not 3, varlik.css f13/f14): f13/f14 yalnız .vk-secbar çerez bandı kuralını ve Seç kipi
     açıkken (#vk-secbar görünür) html scroll-padding'ini ekler; AI Video seçicisi (kutuphane-secici.js) .vk-secbar kullanmaz, f12
     önbelleği işlevsel olarak eş. aivideo-* bu PR'da kapsam dışı — VCSS f12→f14 senkronu sonraki aivideo PR'ında; o zaman bu
     istisna kalkar ve eşitlik yeniden zorunlu olur. */
  const vcss = src.match(/VCSS = '([^']+)'/)[1];
  const vcssGecici = { "/assets/varlik.css?v=f12": "/assets/varlik.css?v=f14" };
  for (const p of ["kutuphane.html", "en/library.html"]) assert.ok([vcss, vcssGecici[vcss]].filter(Boolean).some((v) => oku(p).includes('<link rel="stylesheet" href="' + v + '">')), p + " varlik.css ?v = VCSS (ya da geçici f12→f14)");
  assert.ok(!/\.vk-secbar/.test(oku("assets/kutuphane-secici.js")), "seçici .vk-secbar kullanmaz (f12/f14 farkı seçiciyi etkilemez)");
  const kod = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
  assert.doesNotMatch(kod, /innerHTML|insertAdjacentHTML|\.style\./, "sıkı CSP: innerHTML/satır içi stil yok");
  assert.doesNotMatch(src + oku("assets/aivideo-klip.js"), /createObjectURL/, "varlık blob değil, imzalı adres");
});

test("?v + CSP: iki AI Video sayfası aivideo-klip f7 + aivideo-klip-arayuz f8; aivideo.js bütçede (≤889 satır, K5 satırı yok); img-src api alan adı", () => {
  for (const p of ["ai-video.html", "en/ai-video.html"]) {
    const h = oku(p);
    assert.ok(h.includes('<script src="/assets/aivideo-klip.js?v=f7" defer></script>'), p);
    assert.ok(h.includes('<script src="/assets/aivideo-klip-arayuz.js?v=f8" defer></script>'), p);
    assert.ok(!/aivideo-klip\.js\?v=f[0-5]"/.test(h) && !/aivideo-klip-arayuz\.js\?v=f[0-7]"/.test(h), p);
  }
  const av = oku("assets/aivideo.js");
  assert.ok(av.split("\n").length - 1 <= 889, "aivideo.js satır bütçesi");
  const H = oku("_headers").split("\n");
  for (const yol of ["/ai-video*", "/en/ai-video*"]) {
    const i = H.findIndex(x => x.trim() === yol);
    assert.ok(i >= 0, yol);
    const csp = H.slice(i + 1).find(x => x.includes("Content-Security-Policy:"));
    assert.match(csp, /img-src 'self' data: blob: https:\/\/images\.pexels\.com https:\/\/api\.socialmediacorner\.co;/, yol);
    assert.match(csp, /media-src 'self' blob: https:;/, yol);
  }
});

/* ================= h) inceleme bulguları ================= */
test("bulgu 1: sunucu kaydı olmayan özel sahnede 'Kütüphaneden değiştir' yok; klip_oku sürerken gizli yer tutucu yanıtla dolar; başarısız seçim Pexels kartını gizlemez; z:1 yeniden açılışta beklemeden çizer", async () => {
  let coz = null;
  cevap = g => g.mod === "klip_oku" ? new Promise(r => { coz = r; }) : Promise.resolve({ ok: false });
  /* sahne 0'da eski (z'siz) elle kilit: sunucuda klip_0 yok → sunucu opak çizer, istemci de çizmez */
  const { U, w, sec } = ortam({ hak: true, V: Vyap({ yok: [13] }), kv: { p1: { 0: { id: 42, tur: "gorsel", e: 1 } } } });
  const P = { id: "p1", film: filmYap() };
  U.ac(P, null);
  await bekle(6);
  assert.equal(KL.varlik(0), null, "kayıtsız sahnede elle kilit çizilmez");
  const y0 = U.dugme(0), y1 = U.dugme(1);
  assert.equal(y0.className, "av-klip-dugmeler");
  const [p0, k0] = y0.childNodes, [p1, k1] = y1.childNodes;
  for (const x of [p0, k0, p1, k1]) { assert.equal(x.hidden, true); assert.equal(x.childNodes.length, 0); }
  coz({ ok: true, klip: [vk(1, 7), pex(2)], sorgu: { 2: "ocean" } });
  await bekle(8);
  assert.equal(k1.hidden, false, "kaydı gelen sahnede düğme belirir");
  assert.equal(k1.bul(x => x.tagName === "button").textContent, "Kütüphaneden değiştir");
  assert.equal(k0.hidden, true); assert.equal(k0.childNodes.length, 0, "kayıtsız sahnede boş kalır");
  assert.equal(KL.varlik(0), null);
  assert.deepEqual(KL.varlik(1), { id: 7, tur: "gorsel" });
  assert.equal(U.dugme(0), null, "kayıtsız özel sahnede seçenek yok");
  assert.equal(U.dugme(3), null);
  // başarılı seçim (kaydı olan sahne 1) → z:1
  k1.bul(x => x.tagName === "button").click(); await bekle();
  sec.cb({ id: 12, tur: "gorsel" }); await bekle(6);
  assert.deepEqual(KL.varlik(1), { id: 12, tur: "gorsel" });
  assert.deepEqual(kvAl(w).p1[1], { id: 12, tur: "gorsel", e: 1, z: 1 });
  // başarısız seçim (imza 404) Pexels kartını gizlemez, başarı yazmaz
  const y2 = U.dugme(2), [pk2, kk2] = y2.childNodes;
  assert.equal(pk2.hidden, false);
  kk2.bul(x => x.tagName === "button").click(); await bekle();
  sec.cb({ id: 13, tur: "gorsel" }); await bekle(6);
  assert.equal(pk2.hidden, false, "varlık çizilemedi: Pexels kartı görünür kalır");
  assert.equal(kk2.childNodes[1].textContent, "Seçilen dosya şu an açılamadı; sahne varsayılan arka planla kaldı.");
  assert.equal(KL.kaynak(2), "pexels");
  // yeniden açılış: klip_oku hiç dönmese de z:1 kilit çizilir ve düğmesi hemen görünür
  U.kapat();
  coz = null;
  cevap = g => g.mod === "klip_oku" ? new Promise(() => {}) : Promise.resolve({ ok: false });
  U.ac({ id: "p1", film: filmYap() }, null);
  await bekle(6);
  assert.deepEqual(KL.varlik(1), { id: 12, tur: "gorsel" });
  assert.equal(KL.varlik(0), null);
  const k1b = U.dugme(1).childNodes[1];
  assert.equal(k1b.hidden, false);
  assert.equal(k1b.bul(x => x.tagName === "button").textContent, "Kütüphaneden değiştir");
});

test("bulgu 2: sahne sayısı değişen revizyonda (sahne düşer/eklenir) elle kilit aynı kod_id'li sahneye gider; depo yeni dizinle", async () => {
  const oz = (k, x = {}) => ({ tur: "ozel", vurus: 8, ozel: { kod_id: k }, ...x });
  cevap = g => Promise.resolve(g.mod === "klip_oku" ? { ok: true, klip: [vk(1, 7), vk(2, 8)] } : { ok: false });
  const { U, w, sec } = ortam({ hak: true });
  const P = { id: "p1", film: { bpm: 120, sahneler: [oz(11), oz(12), oz(13, { klip: "ocean" }), { tur: "kapanis", vurus: 8 }] } };
  U.ac(P, null);
  await bekle(6);
  U.dugme(1).bul(x => x.tagName === "button").click(); await bekle();
  sec.cb({ id: 42, tur: "gorsel" }); await bekle(6);
  assert.deepEqual(KL.varlik(1), { id: 42, tur: "gorsel" });
  // revizyon sahne 0'ı düşürür; kalanlar yeni nesne
  P.film.sahneler = P.film.sahneler.slice(1).map(s => ({ ...s }));
  U.esitle();
  assert.deepEqual(KL.varlik(0), { id: 42, tur: "gorsel" }, "kilit kod_id 12 ile gider");
  assert.deepEqual(KL.varlik(1), { id: 8, tur: "gorsel" }, "sunucu varlığı da kod_id ile");
  assert.deepEqual(kvAl(w).p1, { 0: { id: 42, tur: "gorsel", e: 1, z: 1 }, 1: { id: 8, tur: "gorsel", e: 0 } });
  // revizyon başa sahne ekler
  P.film.sahneler = [oz(99), ...P.film.sahneler.map(s => ({ ...s }))];
  U.esitle();
  assert.equal(KL.varlik(0), null, "yeni sahneye geçmez");
  assert.deepEqual(KL.varlik(1), { id: 42, tur: "gorsel" });
  assert.deepEqual(kvAl(w).p1[1], { id: 42, tur: "gorsel", e: 1, z: 1 });
  // kod_id'si olmayan filmde eski kural: sayı değişince taşınmaz (yanlış sahneye binmez)
  assert.deepEqual(istekler.map(x => x[0].mod), ["klip_oku"]);
});

test("bulgu 3: video varlık imzası dolmadan önden yenilenir (stalled/waiting, klipCiz, tekHazir); önden yenileme düşerse bozuk sayılmaz, TAZE_BEKLE sonra yeniden; görsel önden yenilenmez", async () => {
  let T = 1e12, red = false;
  const istenen = [];
  KL.ayarla({ simdi: () => T, imza: no => { istenen.push(no); return red ? Promise.reject(new Error("ag")) : Promise.resolve(VU(no, "t" + istenen.length)); } });
  const film = filmYap();
  KL.kur([{ ...vk(1, 6, "video"), url: VU(6), alindi: T }]);
  const c = cYap(film);
  KL.klipCiz(c, 1, 2.0);
  const v = videolar[0];
  v.metadata(12); v.veri();
  v.yay("stalled"); v.yay("waiting"); await bekle();
  assert.deepEqual(istenen, [], "süre dolmadan yenileme yok");
  T += 780000;
  v.yay("stalled"); await bekle();
  assert.deepEqual(istenen, [6], "stalled + süre doldu → önden yenileme");
  assert.equal(v.src, VU(6, "t1"));
  v.yay("waiting"); await bekle();
  assert.deepEqual(istenen, [6], "yenileme sürerken ikinci istek yok");
  v.veri();
  v.yay("waiting"); await bekle();
  assert.deepEqual(istenen, [6], "yeni imza taze");
  // klipCiz
  T += 780000;
  KL.klipCiz(c, 1, 2.0); await bekle();
  assert.deepEqual(istenen, [6, 6]);
  assert.equal(v.src, VU(6, "t2"));
  v.veri();
  // tekHazir (dışa aktarma): önce yenilenir, sonra yeni src'de konum istenir
  T += 780000;
  v._ct = 0; log = [];
  const bek = KL.klipHazir(film, 4 + 2.5, { motor: { ozelKareler: () => [{ i: 1, t: 2.5 }] }, sure: 1000 });
  await bekle();
  assert.deepEqual(istenen, [6, 6, 6]);
  assert.equal(v.src, VU(6, "t3"));
  assert.ok(log.some(x => x[0] === "seek" && x[1] === v.no), "yeni src'de seek");
  v.seekBitir();
  assert.equal(await bek, 1);
  v.veri();
  assert.deepEqual(KL.durum().bozuk, []);
  // önden yenileme düşerse: bozuk değil, eski adres sürer; TAZE_BEKLE dolmadan yeniden denenmez
  red = true;
  T += 780000;
  v.yay("stalled"); await bekle();
  assert.deepEqual(istenen, [6, 6, 6, 6]);
  assert.deepEqual(KL.durum().bozuk, [], "yumuşak hata bozuk saymaz");
  assert.equal(v.src, VU(6, "t3"));
  v.yay("stalled"); await bekle();
  assert.equal(istenen.length, 4, "TAZE_BEKLE dolmadan yeniden deneme yok");
  T += 30000; red = false;
  v.yay("waiting"); await bekle();
  assert.equal(istenen.length, 5);
  assert.equal(v.src, VU(6, "t5"));
  // alindi yoksa imza 3 dk kısa sayılır
  KL.kur([{ ...vk(1, 9, "video"), url: VU(9) }]);
  KL.klipCiz(c, 1, 2.0);
  const v2 = videolar.at(-1);
  assert.equal(v2.src, VU(9));
  v2.metadata(12); v2.veri();
  T += 179000; v2.yay("stalled"); await bekle();
  assert.equal(istenen.length, 5);
  T += 1000; v2.yay("stalled"); await bekle();
  assert.deepEqual(istenen.slice(5), [9]);
  // görsel varlık önden yenilenmez (yalnız error ile)
  KL.kur([{ ...vk(0, 5), url: VU(5), alindi: T - 9e6 }]);
  KL.klipCiz(c, 0, 0.5);
  gorseller.at(-1).yukle();
  KL.klipCiz(c, 0, 0.5);
  assert.equal(await KL.klipHazir(film, 0.2, { motor: { ozelKareler: () => [{ i: 0, t: 0.2 }] }, sure: 50 }), 1);
  assert.equal(istenen.length, 6);
});

test("bulgu 4: bayrak açık + kütüphane boş biliniyor + depoda kayıt yok → sorgusuz özel sahneli filmde klip_oku atılmaz; depoda kayıt varsa atılır, istek düşerse e:0 kaydı kalır", async () => {
  const sorgusuz = id => ({ id, film: { sahneler: [{ tur: "ozel" }, { tur: "ozel" }] } });
  const bos = ortam({ hak: true, V: Vyap({ liste: [] }) });
  form(bos.U); await bekle(6);
  bos.U.ac(sorgusuz("p3"), null);
  await bekle();
  assert.deepEqual(istekler, [], "kutu hiç kullanılmadı: fazladan istek yok");
  assert.equal(bos.w.localStorage.yaz, 0);
  const kvli = ortam({ hak: true, V: Vyap({ liste: [] }), kv: { p4: { 1: { id: 7, tur: "gorsel", e: 0 } } } });
  form(kvli.U); await bekle(6);
  cevap = () => Promise.reject(new Error("ag"));
  kvli.U.ac(sorgusuz("p4"), null);
  await bekle(6);
  assert.deepEqual(istekler.map(x => x[0]), [{ mod: "klip_oku", klip: true, proje_id: "p4", kutuphane: true }]);
  assert.deepEqual(kvAl(kvli.w).p4, { 1: { id: 7, tur: "gorsel", e: 0 } }, "istek düştü: hatırlanan kayıt silinmez");
  // sorgulu filmde istek eskisi gibi
  istekler = [];
  bos.U.ac({ id: "p5", film: filmYap() }, null);
  await bekle();
  assert.deepEqual(istekler.map(x => x[0].proje_id), ["p5"]);
});
