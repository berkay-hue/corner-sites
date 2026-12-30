// node --test src/smc-kutuphane-kt2ux4.test.mjs — Kütüphane kt2ux4 (29.12): marka kiti gelişi ve logo. Yalnız istemci (varlik-kit.js f7,
// varlik-sayfa.js f50, varlik.css f41 + VCSS eşi aivideo-klip-arayuz.js f40; yükleyici sabitleri studyo-kurgu-ek.js f30, aivideo.js f96,
// editor-ses.js f10). 1 Ç2: #marka-kit gelişi · 2 OZ-5: partideki tek logo "Marka kitine ekle" · 3 OZ-6: yuva zemini temadan bağımsız ·
// 4 OZ-2: boş kütüphanede "Logo yükle" önce · 5 metin: "yeniden dene" · 6 seçiciye secili
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const VK = oku("assets/varlik-kit.js"), VKKOD = VK.replace(/\/\*[\s\S]*?\*\//g, ""), SAYFA = oku("assets/varlik-sayfa.js");
const KOD = SAYFA.replace(/\/\*[\s\S]*?\*\//g, "");
const CSS = oku("assets/varlik.css").replace(/\/\*[\s\S]*?\*\//g, "");

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  let j = src.indexOf("{", i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue } if (c === q) q = null; continue }
    if (c === "'" || c === '"' || c === "`") { q = c; continue }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + bas);
}
function medya(css, kosul) { let c = ""; for (let i = css.indexOf("@media " + kosul); i >= 0; i = css.indexOf("@media " + kosul, i + 1)) c += kes(css.slice(i), "@media "); return c; }
const bekle = async (n = 40) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };

/* sahte öğe: textContent alt öğelerin metnini de toplar */
function oge(ad, belge = null) {
  const o = { ad, hidden: false, ozn: {}, cocuk: [], sinif: new Set(), odak: 0, tik: 0, kaydir: [], dinle: {}, ust: null, _t: "", belge,
    classList: { add: (...k) => k.forEach((x) => o.sinif.add(x)), remove: (...k) => k.forEach((x) => o.sinif.delete(x)), toggle(k, on) { if (on) o.sinif.add(k); else o.sinif.delete(k); }, contains: (k) => o.sinif.has(k) },
    setAttribute(k, v) { o.ozn[k] = String(v); }, getAttribute(k) { return k in o.ozn ? o.ozn[k] : null; }, removeAttribute(k) { delete o.ozn[k]; }, hasAttribute(k) { return k in o.ozn; },
    appendChild(x) { return o.insertBefore(x, null); },
    insertBefore(x, ref) { if (x.ust) x.ust.cocuk = x.ust.cocuk.filter((c) => c !== x); x.ust = o; const i = o.cocuk.indexOf(ref); o.cocuk.splice(i < 0 ? o.cocuk.length : i, 0, x); return x; },
    removeChild(x) { o.cocuk = o.cocuk.filter((c) => c !== x); x.ust = null; return x; },
    contains(x) { for (let y = x; y; y = y.ust) if (y === o) return true; return false; },
    get parentNode() { return o.ust; }, get firstChild() { return o.cocuk[0] || null; }, get lastChild() { return o.cocuk.at(-1) || null; },
    addEventListener(t, f) { (o.dinle[t] = o.dinle[t] || []).push(f); }, ates(t) { (o.dinle[t] || []).forEach((f) => f({ preventDefault() {} })); },
    click() { o.tik++; o.ates("click"); }, scrollIntoView(s) { o.kaydir.push({ ...s }); }, kutu: [100, 700], getBoundingClientRect() { return { top: o.kutu[0], bottom: o.kutu[1], height: o.kutu[1] - o.kutu[0] }; },
    focus() { o.odak++; if (o.belge) o.belge.activeElement = o; } };
  Object.defineProperty(o, "className", { get() { return [...o.sinif].join(" "); }, set(v) { o.sinif = new Set(String(v).split(/\s+/).filter(Boolean)); } });
  Object.defineProperty(o, "textContent", { get() { return o.cocuk.length ? o.cocuk.map((c) => c.textContent).join("") : o._t; }, set(v) { o._t = String(v); o.cocuk = []; } });
  return o;
}
const ISLEV = ["partiSonu", "sirayiIsle", "yuzde", "tekrarMi", "satirBitti", "yenidenDene", "temizleGuncelle", "cikisUyari", "cikisKoru", "bitisMetni", "yeniIsaretle", "bitisBildir",
  "yukDurumYaz", "kuyrugaEkle", "kuyrukKip", "gorunurYap", "ozetKoy", "gorusteMi", "uzakBitir", "ozetGoster", "ozetYaz", "basOzetSil", "ozetSil", "ozetSuz", "logoMu", "kitLogoYok", "panelBirincil", "logoYer", "ozetKitGizle", "kitKoyMesgul", "kitLogoKoy"].map((f) => kes(KOD, "function " + f + "(")).join("\n");

/* gerçek yükleme akışı (kuyruğa ekleme → özet), sahte V.yukle. sonuc[ad]: sırayla dönen yanıtlar; yoksa ok */
function kur({ en = false, acik = true, sonuc = {}, gorunenIds = null, S: s0 = {}, azHareket = false, liste = () => Promise.resolve(true), yukle = null, odak = null, kitK = null, kitGizli = false } = {}) {
  const belge = { activeElement: null }, e = {}, toast = [], suz = [], yukl = [];
  for (const k of ["bos", "bosEylem", "yukBolum", "kuyrukBas", "kuyrukL", "kuyrukD", "kuyrukO", "kuyrukTem", "kuyrukSuz", "kuyrukKit", "basKit", "logoK", "logoI", "birak", "sec", "secenek", "etI", "yukB", "yukDurum", "basOzet", "basSuz", "izgara", "yukP", "bas"]) e[k] = oge(k, belge);
  for (const k of ["kuyrukBas", "kuyrukL", "logoK", "birak", "secenek"]) e.yukBolum.appendChild(e[k]);
  e.bos.appendChild(e.bosEylem); e.logoK.appendChild(e.logoI); e.logoI.checked = false; e.etI.value = "";
  for (const k of ["kuyrukBas", "kuyrukL", "kuyrukTem", "kuyrukSuz", "kuyrukKit", "basKit", "basSuz", "yukDurum"]) e[k].hidden = true;
  e.sec.className = "btn btn-ana"; if (acik) e.sec.setAttribute("data-birincil", "");
  const S = { kuyruk: [], calisiyor: false, ogeler: [], gorunum: "ana", tur: "", ara: "", araHam: "", sirala: "yeni", ...s0 };
  const el = (tag, cls, txt, ozn) => { const o = oge(tag, belge); if (cls) o.className = cls; if (txt != null) o.textContent = txt; for (const k of Object.keys(ozn || {})) o.setAttribute(k, ozn[k]); return o; };
  const bul = (o, s) => { for (const c of o.cocuk) { if (c.sinif.has(s)) return c; const a = bul(c, s); if (a) return a; } return null; };
  const ctx = vm.createContext({ ...e, S, EN: en, DIL: en ? "en" : "tr", L: (tr, x) => (en ? x : tr), d: belge, el, str: (x) => (x == null ? "" : String(x)),
    ekle: (p, ...c) => { c.forEach((x) => p.appendChild(x)); return p; }, ikon: (ad) => { const o = oge("svg"); o.ikon = ad; return o; },
    V: { etiketAyir: () => ({ liste: [] }), turBul: (t, ad, logo) => (/^logo/.test(ad) || logo ? { tur: "logo" } : { tur: "gorsel" }), hataMesaj: (j) => "hata:" + j._s, metin: (k) => "metin:" + k,
      yukle(f, o, il) { yukl.push(f.name); il("dosya", 0.5); if (yukle) { const b = yukle(f, api); if (b) return b; } return Promise.resolve((sonuc[f.name] || []).shift() || { ok: true, id: "y-" + f.name }); } },
    a: { genelHata() {}, bildir() {} }, proMu: () => false, kilitGoster() {}, ornekMi: () => false, bosKip: "", kotaDolu: () => false, kitOnde: () => false, kitK, kitAc: { hidden: kitGizli || !kitK }, secimSifirla() {},
    yukSonuTazele: () => liste(api), gorunen: () => (gorunenIds || yukl.map((x) => "y-" + x)).map((id) => ({ id })), suzgecTemizle: (ids) => suz.push([...ids]),
    CK: { toast: (o) => { toast.push(o); return { kapat() { o.kapandi = true; } }; } }, setTimeout, clearTimeout,
    window: { innerHeight: 844, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: azHareket }) },
    $: (s, k) => bul(k, s.slice(1)), $$: (s, k) => k.cocuk.filter((x) => x.sinif.has(s.slice(1))) });
  vm.runInContext("var cikisDinle=false,yeniZ=0,bitisT=null,partiNo=0,gidNo=0,ozetIds=null,ozetUzak=false,ozetLogo=null,dusen=new Set(),kitKoyan=false;" + ISLEV + ";this.kuyrugaEkle=kuyrugaEkle;this.panelBirincil=panelBirincil;this.ozetSuz=ozetSuz", ctx);
  const panel = (on) => { e.yukB.setAttribute("aria-expanded", on ? "true" : "false"); ctx.panelBirincil(); };
  e.yukB.setAttribute("aria-expanded", acik ? "true" : "false");
  e.yukB.click = () => panel(e.yukB.getAttribute("aria-expanded") !== "true");
  if (odak) e[odak].focus();
  const api = { ...e, S, ctx, belge, toast, suz, yukl, panel, at: (...ad) => ctx.kuyrugaEkle(ad.map((name) => ({ name, type: "image/png" }))), bul, satir: (ad) => e.kuyrukL.cocuk.find((l) => l.cocuk.some((c) => c.sinif.has("vk-is__ad") && c.textContent === ad)) };
  return api;
}
/* ---------- küçük sahte DOM (createElement / NS, olaylar, öznitelikler, ağaç) ---------- */
function belgeKur(en = false) {
  const d = { activeElement: null };
  function oge(tag) {
    const o = { tagName: String(tag).toUpperCase(), nodeType: 1, hidden: false, ozn: {}, cocuk: [], ust: null, _t: "", dinle: {}, value: "", files: null, tabIndex: 0, odak: 0, sinif: new Set(),
      classList: { add: (...k) => k.forEach((x) => o.sinif.add(x)), remove: (...k) => k.forEach((x) => o.sinif.delete(x)), toggle(k, on) { if (on === undefined) on = !o.sinif.has(k); if (on) o.sinif.add(k); else o.sinif.delete(k); return on; }, contains: (k) => o.sinif.has(k) },
      setAttribute(k, v) { if (k === "class") o.className = v; else o.ozn[k] = String(v); }, getAttribute(k) { return k === "class" ? o.className : (k in o.ozn ? o.ozn[k] : null); },
      removeAttribute(k) { delete o.ozn[k]; }, hasAttribute(k) { return k in o.ozn; },
      toggleAttribute(k, v) { if (v === undefined) v = !(k in o.ozn); if (v) o.ozn[k] = ""; else delete o.ozn[k]; return v; },
      appendChild(x) { if (x.ust) x.remove(); x.ust = o; o.cocuk.push(x); return x; },
      insertBefore(x, ref) { if (x.ust) x.remove(); x.ust = o; const i = ref ? o.cocuk.indexOf(ref) : -1; if (i < 0) o.cocuk.push(x); else o.cocuk.splice(i, 0, x); return x; },
      remove() { if (o.ust) { const p = o.ust; p.cocuk = p.cocuk.filter((c) => c !== o); o.ust = null; } },
      get isConnected() { let x = o; while (x.ust) x = x.ust; return x === d.body; },
      get firstChild() { return o.cocuk[0] || null; },
      get nextSibling() { if (!o.ust) return null; const s = o.ust.cocuk; return s[s.indexOf(o) + 1] || null; },
      addEventListener(t, f) { (o.dinle[t] = o.dinle[t] || []).push(f); },
      removeEventListener(t, f) { o.dinle[t] = (o.dinle[t] || []).filter((x) => x !== f); },
      yay(t, e = {}) { const ev = { type: t, target: o, preventDefault() { ev.dp = true; }, stopPropagation() {}, ...e }; (o.dinle[t] || []).slice().forEach((f) => f(ev)); return ev; },
      replaceChild(x, eski) { const i = o.cocuk.indexOf(eski); if (x.ust) x.remove(); x.ust = o; if (i >= 0) { o.cocuk[i] = x; eski.ust = null; } else o.cocuk.push(x); return eski; },
      click() { return o.yay("click"); }, focus() { o.odak++; d.activeElement = o; }, scrollIntoView() {} };
    Object.defineProperty(o, "className", { get() { return [...o.sinif].join(" "); }, set(v) { o.sinif = new Set(String(v).split(/\s+/).filter(Boolean)); } });
    Object.defineProperty(o, "textContent", { get() { return o._t + o.cocuk.map((c) => c.textContent).join(""); }, set(v) { o._t = String(v); o.cocuk.forEach((c) => (c.ust = null)); o.cocuk = []; } });
    return o;
  }
  d.createElement = (t) => oge(t);
  d.createElementNS = (ns, t) => { const o = oge(t); o.ns = ns; return o; };
  d.body = oge("body");
  d.documentElement = { getAttribute: (k) => (k === "lang" ? (en ? "en" : "tr") : null) };
  d.querySelector = (s) => (s === 'meta[name="api-base"]' ? { getAttribute: () => "https://api.test" } : null);
  d.addEventListener = () => {}; d.removeEventListener = () => {};
  return d;
}
const ara = (o, f) => { const r = []; (function g(x) { if (f(x)) r.push(x); (x.cocuk || []).forEach(g); })(o); return r; };
const sinifli = (o, s) => ara(o, (x) => x.sinif && x.sinif.has(s));
const metinli = (o, t) => ara(o, (x) => x.tagName === "BUTTON" && x._t === t)[0];

function vkKur({ en = false, api, kit = null, varlik = {}, secici = null, sayfa = {} } = {}) {
  const d = belgeKur(en), istek = [], toast = [], bildir = [], kirliler = [], kitDeg = [], tazeleListe = [];
  const cevap = api || ((y, yol) => (y === "GET" ? { s: 200, j: { kit, fontlar: ["sans", "serif"] } } : { s: 200, j: { kit } }));
  const win = { document: d, sessionStorage: { getItem: () => "tok" }, localStorage: { getItem: () => null, setItem() {} }, location: { hash: "" }, setTimeout, clearTimeout,
    ck: { toast: (o) => toast.push(o) }, smcBirincil: () => {}, ckModul: secici ? { "kutuphane-secici": secici } : {},
    smcVarlik: { blobUrl: (id) => Promise.resolve("blob:x/" + id), ...varlik },
    fetch: (url, o) => { const g = o.body ? JSON.parse(o.body) : null; istek.push({ y: o.method, yol: url.replace("https://api.test", ""), g }); const r = cevap(o.method, url.replace("https://api.test", ""), g);
      return Promise.resolve({ ok: r.s >= 200 && r.s < 300, status: r.s, json: () => Promise.resolve(r.j) }); } };
  win.window = win;
  vm.createContext(win);
  vm.runInContext(VK, win);
  const ozet = d.createElement("span"); ozet.className = "vk-kit-ac__ipucu";
  const kk = win.smcKit.kartKur({ ozet, bildir: (m, t) => bildir.push([m, t]), kirliDegisti: (v) => kirliler.push(v), kitDegisti: () => kitDeg.push(1),
    korunan: () => ["7", "8"], yukleAc: () => {}, listeTazele: () => tazeleListe.push(1), ...sayfa });
  d.body.appendChild(kk.kok);
  return { d, win, kk, ozet, istek, toast, bildir, kirliler, kitDeg, tazeleListe };
}
const KIT = { logo_id: null, logo_koyu_id: 992, renkler: ["#FFB71B", "#1B1F24"], font_baslik: "sans", font_govde: "serif", updated_at: "2026-12-28 10:00:00" };
/* ortak kit sunucusu: GET güncel kiti verir, PUT saklar */
function sunucu(kit, o = {}) {
  const s = { kit, put: [] };
  s.api = (y, yol, g) => { if (o.getHata && y === "GET" && s.oku++ >= (o.getHataSonra || 0)) return { s: 500, j: { ok: false, error: "server" } };
    if (y === "PUT") { s.put.push(g); if (o.putHata) return { s: 503, j: { ok: false, error: "server" } }; s.kit = { ...g, updated_at: "x" }; }
    return { s: 200, j: { kit: s.kit, fontlar: ["sans", "serif"] } }; };
  s.oku = 0; return s;
}
const dugme = (t, sinif) => ara(sinifli(t.kk.kok, sinif)[0], (x) => x.tagName === "BUTTON" && !x.hidden).map((x) => x.textContent.trim());
const H500 = () => ({ ok: false, hata: { _s: 500, error: "server" }, kaldirildi: true });
/* özetin kit tarafı: logoYok ve logoKoy taklidi */
const kitS = (yok = true, r = { ok: true }) => { const k = { koy: [], yok, logoYok: () => k.yok, logoKoy: (id) => { k.koy.push(id); return Promise.resolve(r); } }; return k; };

/* ---------- 1 geliş ---------- */
function gelisKur({ hash = "#marka-kit", kok: kokAcik = false, y0 = 0, odak = null } = {}) {
  const win = { dinle: {}, scrollY: y0, addEventListener(t, f) { (win.dinle[t] = win.dinle[t] || []).push(f); } }, s = new Set(), belge = { activeElement: odak };
  const oz = { odak: [], focus(o) { this.odak.push(o); belge.activeElement = oz; } };
  const kitAc = { hidden: false, open: false, kay: [], classList: { add: (k) => s.add(k), remove: (k) => s.delete(k) }, scrollIntoView(o) { this.kay.push(o); }, contains: (x) => x === oz || !!x && x.kitte === true }, saat = [];
  const ctx = vm.createContext({ kitAc, d: belge, kok: { contains: (x) => !!x && x.icerik === true }, window: win, location: { hash }, kitK: kokAcik ? { kok: { hidden: false } } : null, $: () => oz,
    setTimeout: (f, ms) => { saat.push([f, ms]); return saat.length; }, clearTimeout: (n) => { if (saat[n - 1]) saat[n - 1].iptal = true; } });
  const i = KOD.indexOf("  var kitGelis=false,"), j = KOD.indexOf("  if(!(window.smcKit&&typeof window.smcKit.kartKur==='function')){", i);
  assert.ok(i > 0 && j > i, "geliş bölümü");
  vm.runInContext(KOD.slice(i, j) + ";this.kitGeldi=kitGeldi;this.kitBekleAc=kitBekleAc", ctx);
  const yay = (t) => (win.dinle[t] || []).forEach((f) => f({}));
  return { ctx, kitAc, oz, saat, sinif: s, belge, yay, kaydir: (v) => { win.scrollY = v; yay("scroll"); }, git: () => kitAc.kay.length + oz.odak.length };
}
test("1 Ç2: #marka-kit — satır açılır, kart kurulana kadar beklenir, sonra BİR kez kaydırılır ve odak görünür özet satırına gider", () => {
  const t = gelisKur();
  assert.equal(t.kitAc.open, true); assert.ok(t.sinif.has("vk-kit-ac--bekle")); assert.equal(t.kitAc.kay.length, 0, "kart gelmeden kaydırılmaz");
  t.ctx.kitGeldi(); t.ctx.kitGeldi();
  assert.equal(JSON.stringify(t.kitAc.kay), '[{"block":"start"}]'); assert.equal(JSON.stringify(t.oz.odak), '[{"preventScroll":true}]'); assert.ok(!t.sinif.has("vk-kit-ac--bekle"));
  const n = gelisKur({ hash: "" }); n.ctx.kitGeldi(); assert.equal(n.kitAc.open, false); assert.equal(n.kitAc.kay.length + n.oz.odak.length, 0, "bağlantısız açılışta hiçbir şey olmaz");
});
test("1 Ç2: geliş yalnız gerçek kaydırmada ya da içerikte başka denetime geçilince iptal; Tab, dokunma ve birkaç px iptal etmez", () => {
  const t = gelisKur({ y0: 40 }); for (const o of ["wheel", "touchmove", "keydown", "pointerdown"]) assert.ok(!t.ctx.window.dinle[o], o); t.kaydir(45); t.ctx.kitGeldi(); assert.equal(t.git(), 2);
  const k = gelisKur(); k.kaydir(120); k.ctx.kitGeldi(); assert.equal(k.git(), 0, "kaydırdı"); assert.ok(!k.sinif.has("vk-kit-ac--bekle"));
  const ara = { tagName: "INPUT", icerik: true }, o = gelisKur(); o.belge.activeElement = ara; o.ctx.kitGeldi(); assert.equal(o.git(), 0, "arama kutusunda");
  const m = gelisKur(); m.belge.activeElement = { tagName: "A", icerik: false }; m.ctx.kitGeldi(); assert.equal(m.git(), 2, "kenar menüsünde Tab");
  const b = gelisKur({ odak: ara }); b.ctx.kitGeldi(); assert.equal(b.git(), 2, "beklerken zaten oradaydı (tıklanan bağlantı)");
});
test("1 Ç2: kit 2,5 sn'de gelmezse satır kapanır ve ızgara görünür; kit sonra gelince satır kapalı kalır, yalnız gidilir", () => {
  const g = gelisKur(); assert.equal(g.saat[0][1], 2500); g.saat[0][0](); assert.ok(!g.sinif.has("vk-kit-ac--bekle")); assert.equal(g.kitAc.open, false);
  g.ctx.kitGeldi(); assert.equal(g.kitAc.open, false); assert.equal(g.git(), 2);
  const z = gelisKur(); z.ctx.kitGeldi(); assert.equal(z.saat[0].iptal, true, "zamanında geldi: kapatma saati iptal"); assert.equal(z.kitAc.open, true);
  const y = gelisKur(); y.saat[0][0](); y.kaydir(50); y.ctx.kitBekleAc(); assert.equal(y.kitAc.open, true); assert.ok(y.sinif.has("vk-kit-ac--bekle")); y.ctx.kitGeldi(); assert.equal(y.git(), 2, "yeniden deneme gelişi baştan kurar");
  assert.ok(KOD.includes("if(kitGelis&&hataNe!=='cop'&&location.hash==='#marka-kit')kitBekleAc();")); assert.ok(KOD.includes("if(h&&!kitAc.contains(d.activeElement))h.focus({focusVisible:false})"), "başlık odağı özetten almaz");
});
test("1 Ç2: sayfadayken #marka-kit bağlantısı — kart hazırsa hemen, değilse kart gelince; kart eski h2 odağını kendisi vermez", () => {
  const t = gelisKur({ hash: "", kok: true }); t.ctx.location.hash = "#marka-kit"; t.yay("hashchange"); assert.equal(t.kitAc.kay.length, 1); assert.equal(t.oz.odak.length, 1); assert.equal(t.kitAc.open, true); assert.ok(!t.sinif.has("vk-kit-ac--bekle"));
  const b = gelisKur({ hash: "" }); b.ctx.location.hash = "#marka-kit"; b.yay("hashchange"); assert.equal(b.kitAc.kay.length, 0); assert.ok(b.sinif.has("vk-kit-ac--bekle"), "yer tutar"); assert.equal(b.saat[0][1], 2500); b.ctx.kitGeldi(); assert.equal(b.kitAc.kay.length, 1);
  const g = gelisKur({ hash: "" }); g.kitAc.hidden = true; g.ctx.location.hash = "#marka-kit"; g.yay("hashchange"); assert.equal(g.saat.length, 0, "kit kapalıysa beklenmez");
  assert.ok(!/location\.hash/.test(VKKOD), "kaydırma ve odak kararı sayfada");
  assert.match(CSS, /\.vk-kit-ac--bekle::after\{[^}]*min-height:/); assert.match(CSS, /\.vk-kit-ac--bekle~\*\{visibility:hidden\}/);
  assert.match(oku("assets/studyo.css"), /html\{[^}]*scroll-padding-top:calc\(var\(--st-ust,48px\) \+ var\(--s4\)\)/, "üst çubuğun payı");
});

/* ---------- 2 tek logo ---------- */
test("2 OZ-5: partide tam bir logo ve kitte logo yok → bitiş toast'ında tek eylem 'Marka kitine ekle' (EN 'Add to brand kit'); tık kitin yolunu bir kez çağırır", async () => {
  for (const en of [false, true]) {
    const k = kitS(), t = kur({ en, kitK: k }); t.at("logo.png", "a.png"); await bekle();
    assert.equal(t.toast.length, 1); assert.equal(t.toast[0].eylem, en ? "Add to brand kit" : "Marka kitine ekle");
    t.toast[0].eylemFn(); t.toast[0].eylemFn(); await bekle();
    assert.deepEqual(k.koy, ["y-logo.png"], "çift tık tek çağrı"); assert.equal(t.toast.at(-1).metin, en ? "Logo added to your brand kit." : "Logo marka kitine eklendi.");
  }
});
test("2 OZ-5: iki logo, kitte logo var ya da durumu bilinmiyor, kit satırı kapalı, logosuz parti → eylem yok", async () => {
  for (const [ad, o, d] of [["iki logo", { kitK: kitS() }, ["logo.png", "logo2.png"]], ["kitte var", { kitK: kitS(false) }, ["logo.png"]], ["kit yok", {}, ["logo.png"]],
    ["satır gizli", { kitK: kitS(), kitGizli: true }, ["logo.png"]], ["logosuz", { kitK: kitS() }, ["a.png"]]]) {
    const t = kur(o); t.at(...d); await bekle(); assert.equal(t.toast.length, 1, ad); assert.equal(t.toast[0].eylem, undefined, ad); assert.equal(t.kuyrukKit.hidden, true, ad);
  }
});
test("2 OZ-5: süzgeç yeni dosyayı gizliyorsa eylem 'Süzgeci temizle' kalır, ikinci eylem çıkmaz (toast ve özet)", async () => {
  const t = kur({ kitK: kitS(), gorunenIds: [], S: { tur: "video" } }); t.at("logo.png"); await bekle();
  assert.equal(t.toast.length, 1); assert.ok(t.toast[0].eylem && t.toast[0].eylem !== "Marka kitine ekle");
  const h = kur({ kitK: kitS(), gorunenIds: [], S: { tur: "video" }, sonuc: { "b.png": [H500()] } }); h.at("logo.png", "b.png"); await bekle();
  assert.equal(h.kuyrukSuz.hidden, false); assert.equal(h.kuyrukKit.hidden, true);
});
test("2 OZ-5: hatalı parti — panel açıkken kuyruk özetinde, kapalıyken başlık özetinde; başarıda düğme kalkar ve odak yitmez", async () => {
  for (const acik of [true, false]) {
    const k = kitS(), t = kur({ acik, kitK: k, sonuc: { "b.png": [H500()] } }); t.at("logo.png", "b.png"); if (!acik) t.panel(false); await bekle();
    const b = acik ? t.kuyrukKit : t.basKit; assert.equal(b.hidden, false, "acik=" + acik); assert.equal(t.basKit.hidden, acik); assert.equal(t.toast.filter((x) => x.eylem === "Marka kitine ekle").length, 0);
    b.focus(); await vm.runInContext("kitLogoKoy(ozetLogo)", t.ctx);
    assert.deepEqual(k.koy, ["y-logo.png"]); assert.equal(t.kuyrukKit.hidden && t.basKit.hidden, true); assert.equal(t.belge.activeElement, acik ? t.sec : t.yukB); assert.ok(!b.hasAttribute("aria-busy"));
  }
});
test("2 OZ-5: yazılamadı → özet düğmesi durur; toast'tan gelindiyse hata toast'ında 'Yeniden dene'; araya başka logo konduysa değiştirilmedi denir", async () => {
  const k = kitS(true, { ok: false, m: "hata" }), t = kur({ kitK: k }); t.at("logo.png"); await bekle(); t.toast[0].eylemFn(); await bekle();
  assert.deepEqual([t.toast[1].metin, t.toast[1].tur, t.toast[1].eylem], ["hata", "hata", "Yeniden dene"]); t.toast[1].eylemFn(); await bekle(); assert.equal(k.koy.length, 2);
  const h = kur({ kitK: kitS(true, { ok: false, m: "hata" }), sonuc: { "b.png": [H500()] } }); h.at("logo.png", "b.png"); await bekle(); await vm.runInContext("kitLogoKoy(ozetLogo)", h.ctx);
  assert.equal(h.kuyrukKit.hidden, false); assert.equal(h.toast.at(-1).eylem, undefined);
  const d = kur({ kitK: kitS(true, { ok: false, dolu: true }) }); d.at("logo.png"); await bekle(); d.toast[0].eylemFn(); await bekle();
  assert.equal(d.toast.at(-1).metin, "Marka kitinde zaten bir logo var; değiştirilmedi."); assert.ok(d.toast.at(-1).tur !== "basari");
});
test("2 OZ-5: yazılırken düğmede 'Ekleniyor…' (EN 'Adding…'), sonra eski metin; söz reddedilirse de düğme açılır", async () => {
  for (const en of [false, true]) for (const red of [false, true]) {
    let coz; const k = { ...kitS(), logoKoy: () => new Promise((c, r) => { coz = red ? () => r(new Error("x")) : () => c({ ok: false, m: "hata" }); }) };
    const t = kur({ en, kitK: k, sonuc: { "b.png": [H500()] } }); t.at("logo.png", "b.png"); await bekle(); const p = vm.runInContext("kitLogoKoy(ozetLogo)", t.ctx);
    assert.equal(t.kuyrukKit.textContent, en ? "Adding…" : "Ekleniyor…"); assert.equal(t.kuyrukKit.getAttribute("aria-busy"), "true"); coz(); await p;
    assert.equal(t.kuyrukKit.textContent, en ? "Add to brand kit" : "Marka kitine ekle"); assert.ok(!t.kuyrukKit.hasAttribute("aria-busy")); assert.equal(vm.runInContext("kitKoyan", t.ctx), false);
  }
});
test("2 OZ-5: özetteki logo çöpe taşınırsa 'Marka kitine ekle' kalkar; başka dosya taşınırsa durur", async () => {
  const t = kur({ kitK: kitS(), sonuc: { "b.png": [H500()] } }); t.at("logo.png", "b.png"); await bekle(); assert.equal(t.kuyrukKit.hidden, false);
  vm.runInContext("var kucukIz=new Map();S.secili=new Set();S.ogeler=[{id:'q'},{id:'z'}];S.sonraki=null;function yerinde(){return false}function ciz(){}" + kes(KOD, "function ogeCikar(") + ";this.cikar=ogeCikar", t.ctx);
  t.ctx.cikar(["z"]); assert.equal(t.kuyrukKit.hidden, false); t.ctx.cikar(["y-logo.png"]); assert.equal(t.kuyrukKit.hidden && t.basKit.hidden, true); assert.equal(vm.runInContext("ozetLogo", t.ctx), null);
});
test("2 VK logoEkle: güncel kit önbelleksiz okunur, yalnız logo_id eklenir, öteki dört alan aynen; aynı anda iki çağrı tek PUT; kart özeti yerinde güncellenir", async () => {
  const s = sunucu(KIT), t = vkKur({ api: s.api }); await bekle();
  assert.equal(t.kk.logoYok(), true); s.kit = { ...KIT, renkler: ["#112233"] };
  const n = t.istek.length; await Promise.all([t.win.smcKit.logoEkle(1000), t.win.smcKit.logoEkle(1000)]);
  assert.deepEqual(t.istek.slice(n).map((x) => x.y), ["GET", "PUT"]);
  assert.equal(JSON.stringify(s.put), JSON.stringify([{ logo_id: s.put[0].logo_id, logo_koyu_id: s.put[0].logo_koyu_id, renkler: ["#112233"], font_baslik: "sans", font_govde: "serif" }])); assert.equal(String(s.put[0].logo_id), "1000"); assert.equal(String(s.put[0].logo_koyu_id), "992");
  const s2 = sunucu({ ...KIT, logo_koyu_id: null }), k = vkKur({ api: s2.api }); await bekle(); assert.ok(!k.ozet.textContent.includes("Logo"));
  const r = await k.kk.logoKoy(1000); await bekle(); assert.equal(r.ok, true); assert.equal(s2.put.length, 1); assert.ok(k.ozet.textContent.includes("Logo")); assert.equal(k.kk.logoYok(), false);
  const s3 = sunucu(null), b = vkKur({ api: s3.api }); await bekle(); await b.kk.logoKoy(7); assert.equal(JSON.stringify([s3.put[0].renkler, s3.put[0].font_baslik]), "[[],null]", "boş kit");
});
test("2 VK logoEkle: okuma başarısızsa YAZILMAZ; araya başka logo konduysa ezilmez ve kart onu gösterir; kit okunamadıysa logoYok false", async () => {
  const s = sunucu(KIT, { getHata: true, getHataSonra: 1 }), t = vkKur({ api: s.api }); await bekle();
  const r = await t.kk.logoKoy(1000); assert.equal(r.ok, false); assert.ok(r.m); assert.doesNotMatch(r.m, /[İi]nternet/, "sunucu hatası bağlantı hatası gibi anlatılmaz"); assert.equal(s.put.length, 0);
  const d = sunucu(KIT), u = vkKur({ api: d.api }); await bekle(); d.kit = { ...KIT, logo_id: 55 }; const q = await u.kk.logoKoy(1000);
  assert.equal(q.dolu, true); assert.equal(d.put.length, 0); assert.equal(u.kk.logoYok(), false);
  const h = sunucu(KIT, { getHata: true }), v = vkKur({ api: h.api }); await bekle(); assert.equal(v.kk.logoYok(), false);
});
test("2 VK: karttaki kaydedilmemiş düzenleme bozulmaz — yazı tipi seçimi ve kirli işareti durur, PUT kayıtlı değerlerle gider", async () => {
  const s = sunucu(KIT), t = vkKur({ api: s.api }); await bekle();
  const f = ara(t.kk.kok, (x) => x.tagName === "SELECT")[0]; f.value = "serif"; f.yay("change"); assert.ok(t.kk.kok.hasAttribute("data-kirli"));
  await t.kk.logoKoy(1000); await bekle();
  assert.equal(s.put[0].font_baslik, "sans"); assert.equal(f.value, "serif"); assert.ok(t.kk.kok.hasAttribute("data-kirli")); assert.equal(t.kk.logoYok(), false);
});

/* ---------- 3 yuva zemini ---------- */
test("3 OZ-6: ana yuva beyaz, koyu yuva neredeyse siyah; tema kuralı yok; forced-colors kuralı durur; sınıflar kartta", async () => {
  assert.ok(CSS.includes(".vk-kit-yuva--ana .vk-kit-onizle{background:var(--renk-beyaz);color:var(--renk-neredeyse-siyah)}"));
  assert.ok(CSS.includes(".vk-kit-yuva--koyu .vk-kit-onizle{background:var(--renk-neredeyse-siyah);color:var(--renk-beyaz)}"));
  assert.ok(!/data-tema[^{]*vk-kit-(yuva|onizle)/.test(CSS)); assert.match(medya(CSS, "(forced-colors:active)"), /\.vk-kit-onizle/);
  const t = vkKur({ api: sunucu(KIT).api }); await bekle(); assert.equal(sinifli(t.kk.kok, "vk-kit-yuva--ana").length, 1); assert.equal(sinifli(t.kk.kok, "vk-kit-yuva--koyu").length, 1);
});

/* ---------- 4 boş kütüphane ---------- */
test("4 OZ-2: kütüphane boşken iki yuvada ilk düğme 'Logo yükle', 'Kütüphaneden seç' gizli; ilk dosyadan sonra eski sıra", async () => {
  for (const en of [false, true]) {
    let bos = true; const t = vkKur({ en, api: sunucu(null).api, secici: { kur: () => ({ ac() {} }) }, varlik: { yukle: () => Promise.resolve({ ok: true, id: 1 }) }, sayfa: { kutBos: () => bos } }); await bekle();
    const yk = en ? "Upload logo" : "Logo yükle", sc = en ? "Choose from library" : "Kütüphaneden seç";
    for (const y of ["vk-kit-yuva--ana", "vk-kit-yuva--koyu"]) { assert.equal(dugme(t, y)[0], yk); assert.ok(!dugme(t, y).includes(sc)); }
    bos = false; t.kk.bosGuncelle(); for (const y of ["vk-kit-yuva--ana", "vk-kit-yuva--koyu"]) assert.deepEqual(dugme(t, y).slice(0, 2), [sc, yk]);
  }
  assert.ok(KOD.includes("kutBos:function(){return bosKip==='ilk'}"));
});

/* ---------- 5 metin, 6 seçici, ?v ---------- */
test("5–6: VK'de 'tekrar dene' yok; seçiciye kayıtlı logo secili olarak gider", async () => {
  assert.ok(!/tekrar dene/i.test(VKKOD)); assert.equal((VKKOD.match(/yeniden dene/g) || []).length >= 4, true);
  const acilan = [], t = vkKur({ api: sunucu(KIT).api, secici: { kur: () => ({ ac: (o) => acilan.push(o) }) } }); await bekle();
  for (const y of ["vk-kit-yuva--ana", "vk-kit-yuva--koyu"]) metinli(sinifli(t.kk.kok, y)[0], "Kütüphaneden seç").click();
  await bekle(); assert.deepEqual(acilan.map((o) => o.secili == null ? null : String(o.secili)), [null, "992"]);
});
test("?v: kt2ux4 dosyaları TR ve EN sayfalarda yeni; yükleyici sabitleri kit f7", () => {
  for (const s of ["kutuphane.html", "en/library.html"]) { const h = oku(s); for (const x of ["varlik.css?v=f51", "varlik-kit.js?v=f10", "varlik-sayfa.js?v=f58"]) assert.ok(h.includes(x), s + " " + x); }
  for (const f of ["studyo-kurgu-ek.js", "aivideo.js"]) assert.ok(oku("assets/" + f).includes("KIT_V='f10'"), f);
  assert.ok(oku("assets/editor-ses.js").includes("Y('varlik-kit.js','f10')"));
});
