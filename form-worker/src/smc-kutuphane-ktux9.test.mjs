// node --test src/smc-kutuphane-ktux9.test.mjs — Kütüphane ktux9 (28.12): marka kiti durumu, logo yolu ve tazelik. Yalnız istemci
// (varlik-kit.js f3, kutuphane-secici.js f3, varlik-sayfa.js f35, varlik.css f30; yükleyici sabitleri: editor-ses.js f6, studyo-kurgu-ek.js f25,
// studyo-kurgu.js f58, aivideo.js f92, aivideo-klip-arayuz.js f29 — f2/f2/f34/f29 ilk sürüm, inceleme düzeltmeleri + son ?v artışıyla bir adım); sunucu (W: kit uçları, KIT_LOGO_VAR), varlik.js (V), kit veri biçimi,
// hak/kota/ödeme/yasal metinler değişmez.
// 1 OZ-4/UX-8 özet satırı durum söyler (logo + renk noktaları + "Logo · 3 renk · Sans" / "Ayarlanmadı" / "Kaydedilmedi") · 2 UX-8 kirli kit:
//   Kaydet data-birincil + "Kaydedilmemiş değişiklik var" + beforeunload (ktux6 tek işleyici) · 3 UX-8 ilk "Renk ekle" iki satır ·
//   4 OZ-2a seçici logo yoksa bir kez Görsel'e geçer + not · 5 OZ-2b "Logo yükle" (smcVarlik.yukle logo:true) · 6 OZ-4 seçicide yükleme
//   bağlantısı Kütüphane'de sayfayı yenilemez · 7 YENİ-1 seçici yalnız kendi küçük resimlerini bırakır · 8 VE-3 tazelik: çöpe taşı / geri al
//   sonrası kit tazelenir, kart rozeti, toast cümlesi, bayat id 403'te BİR KEZ yeniden deneme · 9 OZ-9.4 giriş cümlesi · 10 ?v zinciri
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import vm from "node:vm";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const VK = oku("assets/varlik-kit.js"), KS = oku("assets/kutuphane-secici.js"), SAYFA = oku("assets/varlik-sayfa.js");
const KOD = SAYFA.replace(/\/\*[\s\S]*?\*\//g, ""), VKKOD = VK.replace(/\/\*[\s\S]*?\*\//g, ""), KSKOD = KS.replace(/\/\*[\s\S]*?\*\//g, "");
const CSS = oku("assets/varlik.css").replace(/\/\*[\s\S]*?\*\//g, "");
const bekle = async (n = 12) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };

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

/* ---------- küçük sahte DOM (createElement / NS, olaylar, öznitelikler, ağaç) ---------- */
function belgeKur(en = false) {
  const d = { activeElement: null };
  function oge(tag) {
    const o = { tagName: String(tag).toUpperCase(), nodeType: 1, hidden: false, ozn: {}, cocuk: [], ust: null, _t: "", dinle: {}, value: "", files: null, tabIndex: 0, odak: 0, sinif: new Set(),
      classList: { add: (...k) => k.forEach((x) => o.sinif.add(x)), remove: (...k) => k.forEach((x) => o.sinif.delete(x)), toggle(k, on) { if (on === undefined) on = !o.sinif.has(k); if (on) o.sinif.add(k); else o.sinif.delete(k); return on; }, contains: (k) => o.sinif.has(k) },
      contains(x) { while (x && x !== o) x = x.ust; return !!x; },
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

/* VK'yı sahte pencerede çalıştırır. api(yontem, yol, govde) → {s, j} (yanıt sırası test belirler) */
function vkKur({ en = false, api, kit = null, varlik = {}, secici = null } = {}) {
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
    korunan: () => ["7", "8"], yukleAc: () => {}, listeTazele: () => tazeleListe.push(1) });
  d.body.appendChild(kk.kok);
  return { d, win, kk, ozet, istek, toast, bildir, kirliler, kitDeg, tazeleListe };
}
const KIT = { logo_id: 1000, logo_koyu_id: null, renkler: ["#FFB71B", "#1B1F24", "#2F6FED"], font_baslik: "sans", font_govde: "sans", updated_at: "2026-12-28 10:00:00" };
const fontSel = (t) => ara(t.kk.kok, (x) => x.tagName === "SELECT");

/* ---------- 1 özet satırı ---------- */
test("1 OZ-4: özet — kit yok nötr 'Ayarlanmadı' (EN 'Not set'); kurulu 24 px logo + SVG renk noktası (fill) + 'Logo · 3 renk · Sans'; satır içi stil yok", async () => {
  for (const en of [false, true]) {
    const yok = vkKur({ en }); await bekle();
    assert.equal(yok.kk.kok.hidden, false);
    const r = sinifli(yok.ozet, "ck-rozet");
    assert.equal(r.length, 1); assert.equal(r[0].textContent, en ? "Not set" : "Ayarlanmadı"); assert.ok(!r[0].sinif.has("ck-rozet--uyari") && !r[0].sinif.has("ck-rozet--bilgi"), "nötr");
    const var_ = vkKur({ en, kit: KIT }); await bekle();
    const im = sinifli(var_.ozet, "vk-kit-ac__logo")[0];
    assert.ok(im && im.tagName === "IMG" && im.getAttribute("width") === "24" && im.getAttribute("height") === "24" && im.getAttribute("alt") === "");
    assert.equal(im.src, "blob:x/1000", "kit logosu küçük resmi");
    const sv = ara(var_.ozet, (x) => x.tagName === "SVG")[0];
    assert.equal(sv.getAttribute("aria-hidden"), "true");
    assert.equal(JSON.stringify(sv.cocuk.map((c) => c.getAttribute("fill"))), JSON.stringify(KIT.renkler));
    assert.equal(sinifli(var_.ozet, "vk-kit-ac__metin")[0].textContent, en ? "Logo · 3 colors · Sans" : "Logo · 3 renk · Sans");
    assert.equal(sinifli(var_.ozet, "ck-rozet").length, 0, "kurulu kitte rozet yok");
  }
  assert.ok(!/\.style\b|innerHTML|insertAdjacentHTML/.test(VKKOD + KSKOD), "satır içi stil / HTML dizesi yok");
  /* CSS: öğeler ≤24 px, tek satır, başlık daralmaz */
  for (const s of [".vk-kit-ac__ipucu{display:flex;align-items:center;gap:var(--s2);min-width:0;overflow:hidden;white-space:nowrap;", ".vk-kit-ac__baslik{flex:none}",
    ".vk-kit-ac__logo{flex:none;display:block;width:24px;height:24px;object-fit:contain;", ".vk-kit-ac__metin{min-width:0;overflow:hidden;text-overflow:ellipsis}",
    ".vk-kit-ac__ipucu>.ck-rozet{flex:none}"]) assert.ok(CSS.includes(s), s);
  assert.ok(/forced-colors:active\)\{[\s\S]*\.vk-kit-ac__renk circle\{stroke:CanvasText\}/.test(CSS));
  /* sayfa: ipucu kabı kartKur'a a.ozet olarak verilir (kit yüklenene dek eski metin) */
  assert.ok(KOD.includes("var kitOzet=el('span','vk-kit-ac__ipucu',L('logo, renk, yazı tipi','logo, colors, fonts'));"));
  assert.ok(KOD.includes("ozet:kitOzet,acik:function(){return kitAc.open},kirliDegisti:kitKirliDegisti,kitDegisti:kitRozetGuncelle,"));
});

/* ---------- 2 kirli kit ---------- */
test("2 UX-8: değişiklik → data-kirli + 'Kaydedilmemiş değişiklik var' + Kaydet data-birincil + özet 'Kaydedilmedi'; kayıt → toast 'Marka kiti kaydedildi.', işaretler kalkar", async () => {
  for (const en of [false, true]) {
    const t = vkKur({ en, kit: KIT }); await bekle();
    const kaydet = metinli(t.kk.kok, en ? "Save" : "Kaydet"), not = sinifli(t.kk.kok, "vk-kit-kirli")[0];
    assert.equal(not.hidden, true); assert.ok(!kaydet.hasAttribute("data-birincil"), "temizken işaretsiz (nötr btn-ana)"); assert.deepEqual(t.kirliler, []);
    const [fb] = fontSel(t); fb.value = "serif"; fb.yay("change");
    assert.ok(t.kk.kok.hasAttribute("data-kirli")); assert.equal(not.hidden, false); assert.equal(not.textContent, en ? "You have unsaved changes" : "Kaydedilmemiş değişiklik var");
    assert.ok(kaydet.hasAttribute("data-birincil")); assert.deepEqual(t.kirliler, [true]);
    const uy = sinifli(t.ozet, "ck-rozet--uyari"); assert.equal(uy.length, 1); assert.equal(uy[0].textContent, en ? "Not saved" : "Kaydedilmedi");
    fb.yay("change"); assert.deepEqual(t.kirliler, [true], "durum değişmeden tekrar bildirilmez");
    kaydet.click(); await bekle();
    const put = t.istek.filter((i) => i.y === "PUT"); assert.equal(put.length, 1); assert.equal(put[0].g.font_baslik, "serif");
    assert.deepEqual(t.toast.map((x) => [x.metin, x.tur]), [[en ? "Brand kit saved." : "Marka kiti kaydedildi.", "basari"]]);
    assert.ok(!t.kk.kok.hasAttribute("data-kirli") && !kaydet.hasAttribute("data-birincil") && not.hidden); assert.deepEqual(t.kirliler, [true, false]);
  }
  /* sayfa: kirli kitte kota / panel birincil olmaz, beforeunload ktux6'nın tek işleyicisiyle */
  assert.ok(kes(KOD, "function kitKirliDegisti(").includes("S.kitKirli=!!v;kotaDoluSon=null;kotaDoluKip();panelBirincil();cikisKoru()"));
  assert.ok(kes(KOD, "function kotaDoluKip(").includes("if(dolu&&!kitOnde())kotaYonB.setAttribute('data-birincil','')"));
  assert.ok(kes(KOD, "function kotaDoluKip(").includes("var ac=!dolu&&!kitOnde()&&kuyrukL.hidden&&yukB.getAttribute('aria-expanded')==='true';"));
  assert.ok(kes(KOD, "function panelBirincil(").includes("if(kotaDolu()||kitOnde()||!kuyrukL.hidden)ac=false;"));
  /* inceleme (5): birincil yalnız kit alanı açıkken; <details> toggle'ında sıra yeniden */
  assert.ok(kes(KOD, "function kitOnde(").includes("return !!S.kitKirli&&kitAc.open"));
  assert.ok(KOD.includes("kitAc.addEventListener('toggle',function(){if(kitK&&typeof kitK.birincil==='function')kitK.birincil();kotaDoluSon=null;kotaDoluKip();panelBirincil()});"));
  assert.ok(KOD.includes("ozet:kitOzet,acik:function(){return kitAc.open},"));
  assert.ok(kes(KOD, "function cikisKoru(").includes("S.calisiyor||S.kuyruk.length||S.kitKirli"));
  assert.equal(KOD.split("addEventListener('beforeunload'").length - 1, 1, "tek beforeunload işleyicisi");
  /* sayfanın tek amberi: Kaydet btn-ana, kirliyken data-birincil (kabuk sırası: [data-birincil] > .btn-ana) */
  assert.ok(VKKOD.includes("if(v)kaydetB.setAttribute('data-birincil','');else kaydetB.removeAttribute('data-birincil')"));
});
test("2 sayfa bağı: kitKirliDegisti(true) kota/panel data-birincil'i kaldırır, false geri verir; cikisKoru dinleyiciyi ekler/kaldırır", () => {
  const isaret = () => { const o = { a: {}, setAttribute(k) { o.a[k] = 1; }, removeAttribute(k) { delete o.a[k]; }, hasAttribute(k) { return k in o.a; }, getAttribute(k) { return k === "aria-expanded" ? "true" : null; },
    classList: { toggle() {} } }; return o; };
  const yukB = isaret(), kotaYonB = isaret(), sec = isaret(), dinle = [];
  const kitAc = { open: true };
  const ctx = vm.createContext({ S: { kuyruk: [], calisiyor: false }, kitAc, yukB, kotaYonB, sec, kuyrukL: { hidden: true }, basOzetSil() {}, kotaYon: { hidden: true }, yukKota: { hidden: true, textContent: "" }, yukP: { hidden: false },
    window: { smcBirincil() {}, addEventListener: (t) => dinle.push("+" + t), removeEventListener: (t) => dinle.push("-" + t) }, cikisUyari() {}, yukDurumYaz() {}, logoYer() {} });
  vm.runInContext("var kotaDoluSon=null,cikisDinle=false;" + ["function kotaDolu(", "function kotaDoluKip(", "function panelBirincil(", "function cikisKoru(", "function kitKirliDegisti(", "function kitOnde("].map((b) => kes(KOD, b)).join("\n") + ";this.k=kitKirliDegisti;this.p=panelBirincil", ctx);
  ctx.p(); assert.ok(sec.hasAttribute("data-birincil"), "panel açıkken Dosya seç birincil");
  ctx.k(true); assert.ok(!sec.hasAttribute("data-birincil") && !kotaYonB.hasAttribute("data-birincil")); assert.deepEqual(dinle, ["+beforeunload"]);
  ctx.k(false); assert.ok(sec.hasAttribute("data-birincil")); assert.deepEqual(dinle, ["+beforeunload", "-beforeunload"]);
  /* inceleme (5): kit kapalıyken kirli kit öne geçmez (panel birincili kalır), çıkış uyarısı yine kurulur */
  kitAc.open = false; ctx.k(true); assert.ok(sec.hasAttribute("data-birincil"), "kit kapalı → Dosya seç birincil kalır"); assert.deepEqual(dinle.at(-1), "+beforeunload");
});
test("2b inceleme (5): kirli Kaydet data-birincil yalnız a.acik() true iken; birincil() yeniden yazar", async () => {
  let acik = false;
  const d = belgeKur(), win = { document: d, sessionStorage: { getItem: () => "tok" }, localStorage: { getItem: () => null, setItem() {} }, location: { hash: "" }, setTimeout, clearTimeout, smcBirincil() {},
    fetch: () => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ kit: KIT, fontlar: ["sans", "serif"] }) }) };
  win.window = win; vm.createContext(win); vm.runInContext(VK, win);
  const kk = win.smcKit.kartKur({ acik: () => acik }); d.body.appendChild(kk.kok); await bekle();
  const kaydet = metinli(kk.kok, "Kaydet"), fb = ara(kk.kok, (x) => x.tagName === "SELECT")[0];
  fb.value = "serif"; fb.yay("change");
  assert.ok(kk.kok.hasAttribute("data-kirli") && !kaydet.hasAttribute("data-birincil"), "kapalı alanda işaretsiz");
  acik = true; kk.birincil(); assert.ok(kaydet.hasAttribute("data-birincil"), "açılınca birincil");
  acik = false; kk.birincil(); assert.ok(!kaydet.hasAttribute("data-birincil"), "kapanınca bırakır");
});

/* ---------- 3 ilk Renk ekle ---------- */
test("3 UX-8: kit renksizken ilk 'Renk ekle' iki satır açar (#FFB71B, #1B1F24) → geçerli; sonraki tık bir satır", async () => {
  const t = vkKur({ kit: { ...KIT, renkler: [] } }); await bekle();
  const ekle = metinli(t.kk.kok, "Renk ekle"), hex = () => sinifli(t.kk.kok, "vk-kit-hex").map((x) => x.value);
  ekle.click(); assert.deepEqual(hex(), ["#FFB71B", "#1B1F24"]);
  assert.equal(t.win.smcKit.renkDenetle(hex()).ok, true, "iki renk kurala uyar");
  ekle.click(); assert.equal(hex().length, 3);
});

/* ---------- 4 + 6 + 7 seçici ---------- */
function ksKur({ en = false, liste, blobBirak = [] } = {}) {
  const d = belgeKur(en), bekleyen = [];
  const V = { liste: (o) => Promise.resolve(liste(o)), blobUrl: (id) => Promise.resolve("blob:k/" + id), hataMesaj: () => "hata", blobBirak: (id, kip) => blobBirak.push(id + ":" + kip) };
  /* kt2ux8: liste artık KS'nin kendi GET'iyle (ad + etiket araması); sorgu eski liste(o) biçimine çevrilir */
  const fetchS = (u) => { const p = new URL(u).searchParams; const j = liste({ tur: p.get("tur"), q: p.get("q"), once: p.get("once") }); return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(j) }); };
  const win = { document: d, smcVarlik: V, fetch: fetchS, URLSearchParams, AbortController, setTimeout, clearTimeout, localStorage: { getItem: () => null } };
  win.window = win; vm.createContext(win); vm.runInContext(KS, win);
  const el = (tag, cls, txt) => { const e = d.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const s = win.ckModul["kutuphane-secici"].kur({ T: (a, b) => (en ? b : a), el, d, EN: en, varlikAl: () => Promise.resolve(V), ikon: () => el("svg"),
    dugme: (cls, ik, txt, aria) => { const x = el("button", "btn " + cls); if (txt) x.appendChild(el("span", null, txt)); if (aria) x.setAttribute("aria-label", aria); return x; } });
  /* <dialog> yok: kapat() open özniteliğini kaldırıp kapandi() çağırır */
  return { d, s, V, bekleyen };
}
const dlg = (t) => t.d.body.cocuk[0];
test("4 OZ-2a: logo istenip logo yoksa bir kez Görsel sekmesine geçer, not 'Logo türünde dosya yok; …' görünür; elle sekme seçince not gider", async () => {
  for (const en of [false, true]) {
    const sorgu = [], t = ksKur({ en, liste: (o) => { sorgu.push(o.tur); return o.tur === "logo" ? { varliklar: [] } : { varliklar: [{ id: 5, tur: "gorsel", durum: "hazir", ad: "a.png", kucuk: true }] }; } });
    t.s.ac({ tur: "logo" }); await bekle();
    assert.deepEqual(sorgu, ["logo", "gorsel"], "bir kez geçiş");
    const not = sinifli(dlg(t), "kr-kut-not")[0];
    assert.equal(not.hidden, false); assert.equal(not.textContent, en ? "There are no logo files; you can pick your images as a logo too." : "Logo türünde dosya yok; görsellerini de logo olarak seçebilirsin.");
    assert.equal(sinifli(dlg(t), "kr-kut-foto").length, 1, "görseller listelenir");
    const [sG, sL] = sinifli(dlg(t), "kr-kut-tur")[0].cocuk;
    assert.equal(sG.getAttribute("aria-checked"), "true");
    sL.click(); await bekle(); assert.equal(not.hidden, true); assert.deepEqual(sorgu, ["logo", "gorsel", "logo"], "elle Logo'da geçiş yok");
    const bos = sinifli(dlg(t), "kr-stok-bos-b")[0]; assert.equal(bos.textContent, not.textContent, "Logo sekmesinin boş metni de aynı");
  }
  /* görsel ile açılınca hiç geçiş yok */
  const sorgu = [], t = ksKur({ liste: (o) => { sorgu.push(o.tur); return { varliklar: [] }; } });
  t.s.ac({ tur: "gorsel" }); await bekle(); assert.deepEqual(sorgu, ["gorsel"]);
});
test("6 OZ-4: o.yukleAc verilince 'Kütüphaneye dosya yükle' gezinmez (preventDefault), seçici kapanır, odak döndükten sonra yukleAc; verilmezse bağlantı aynen", async () => {
  const t = ksKur({ liste: () => ({ varliklar: [] }) }), sira = [];
  const acan = { isConnected: true, focus: () => sira.push("odak") };
  t.s.ac({ tur: "logo", acan, yukleAc: () => sira.push("yukleAc") }); await bekle();
  const a = ara(dlg(t), (x) => x.tagName === "A")[0];
  assert.equal(a.href, "/kutuphane");
  const ev = a.click(); assert.equal(ev.dp, true, "sayfa yenilenmez"); assert.deepEqual(sira, ["odak", "yukleAc"]);
  t.s.ac({ tur: "logo", acan }); await bekle();
  assert.notEqual(a.click().dp, true, "yukleAc yoksa bağlantı /kutuphane'ye gider");
  /* sayfa: yukleAc Yükle panelini açar, odak Dosya seç */
  const y = kes(KOD, "function kitYukleAc(");
  assert.ok(y.includes("if(yukB.getAttribute('aria-expanded')!=='true')yukB.click();") && y.includes("sec.focus()"));
  assert.ok(KOD.includes("yukleAc:kitYukleAc,listeTazele:function(){yukleListe(false,true)}"));
});
test("7 YENİ-1: seçici kapanınca yalnız kendi istediği küçük resimleri bırakır — korunan (ızgara + kit) ve seçilen hariç; kucukBirakHaric çağrılmaz", async () => {
  const birak = [], t = ksKur({ blobBirak: birak, liste: () => ({ varliklar: [3, 7, 8, 9].map((id) => ({ id, tur: "gorsel", durum: "hazir", ad: "f" + id, kucuk: true })) }) });
  let secilen = null;
  t.s.ac({ tur: "gorsel", korunan: ["7", 8] }, (r) => (secilen = r)); await bekle();
  sinifli(dlg(t), "kr-kut-foto").find((b) => b.getAttribute("aria-label") === "f9").click(); await bekle();
  assert.equal(secilen.id, 9);
  assert.deepEqual(birak, ["3:kucuk"], "7, 8 korunan; 9 seçilen");
  assert.ok(!KSKOD.includes("kucukBirakHaric"), "varlik.js'in görünür kümesi ezilmez");
  /* ikinci açılış: önceki korunan küme taşınmaz */
  birak.length = 0; t.s.ac({ tur: "gorsel" }); await bekle(); t.s.kapat(); await bekle();
  assert.deepEqual(birak.sort(), ["3:kucuk", "7:kucuk", "8:kucuk", "9:kucuk"]);
  /* VK: korunan = sayfanın verdiği + kit yuvaları; sayfa: yüklü dosya id'leri */
  assert.ok(VKKOD.includes("secici.ac({tur:'logo',secili:S[alan],acan:sec,korunan:korunan(),yukleAc:typeof a.yukleAc==='function'?a.yukleAc:null}"));
  assert.ok(KOD.includes("korunan:function(){return S.ogeler.map(function(v){return str(v.id)}).concat(Array.from(kucukIz.keys()))}")) /* ktux11: sayfanın izlediği küçük resimler de korunur */;
});

/* ---------- 5 Logo yükle ---------- */
test("5 OZ-2b: 'Logo yükle' gizli dosya girdisini açar; logo türü → smcVarlik.yukle(f,{logo:true}), id yuvaya, kart kirli, liste tazelenir; tür dışı → yükleme yok, hata", async () => {
  for (const en of [false, true]) {
    const yuk = [], t = vkKur({ en, kit: { ...KIT, logo_id: null, renkler: [] }, varlik: {
      turBul: (m, a, logo) => (logo && /^image\//.test(m) ? { tur: "logo" } : { tur: "pdf" }), yukle: (f, o) => { yuk.push([f.name, o]); return Promise.resolve({ ok: true, id: 1234 }); },
      hataMesaj: () => (en ? "This file type isn’t supported." : "Bu dosya türü desteklenmiyor.") } });
    await bekle();
    const yb = ara(t.kk.kok, (x) => x.tagName === "BUTTON" && x._t === (en ? "Upload logo" : "Logo yükle"));
    assert.equal(yb.length, 2, "iki yuvada da");
    const inp = ara(t.kk.kok, (x) => x.tagName === "INPUT" && x.ozn.type === "file");
    assert.equal(inp.length, 2); assert.equal(inp[0].getAttribute("accept"), "image/png,image/jpeg,image/webp,image/svg+xml,.svg"); assert.equal(inp[0].getAttribute("tabindex"), "-1");
    let acildi = 0; inp[0].addEventListener("click", () => acildi++); yb[0].click(); assert.equal(acildi, 1);
    inp[0].files = [{ name: "logo.png", type: "image/png" }]; inp[0].yay("change"); await bekle();
    assert.equal(JSON.stringify(yuk), JSON.stringify([["logo.png", { logo: true }]]));
    assert.ok(t.kk.kok.hasAttribute("data-kirli")); assert.deepEqual(t.tazeleListe, [1]);
    metinli(t.kk.kok, en ? "Save" : "Kaydet").click(); await bekle();
    assert.equal(t.istek.find((i) => i.y === "PUT").g.logo_id, 1234, "kayıtta yeni id");
    inp[1].files = [{ name: "a.pdf", type: "application/pdf" }]; inp[1].yay("change"); await bekle();
    assert.equal(yuk.length, 1, "tür dışı yüklenmez"); assert.deepEqual(t.bildir.at(-1), [en ? "This file type isn’t supported." : "Bu dosya türü desteklenmiyor.", "hata"]);
  }
});

/* ---------- 8 tazelik ---------- */
test("8a VE-3a: tazele(ids) önbelleksiz GET; temiz kart yeniden çizilir (çöpteki logo 'Seçilmedi'), kirli kartta seçilen çöp id'si boşalır, değiştirilmeyen alan sunucudan", async () => {
  let k = KIT;
  const t = vkKur({ api: (y) => (y === "GET" ? { s: 200, j: { kit: k } } : { s: 200, j: { kit: k } }) }); await bekle();
  assert.equal(JSON.stringify(t.kk.idler()), '["1000"]');
  k = { ...KIT, logo_id: null }; await t.kk.tazele(["1000"]); await bekle();
  assert.equal(t.istek.filter((i) => i.y === "GET").length, 2, "önbelleksiz");
  assert.equal(JSON.stringify(t.kk.idler()), "[]"); assert.ok(t.kitDeg.length >= 2, "sayfaya kit değişti bildirilir (rozetler)");
  /* kirli: font değişti, logo değişmedi → logo sunucudan (geri alındı) */
  const [fb] = fontSel(t); fb.value = "serif"; fb.yay("change");
  k = KIT; await t.kk.tazele(); await bekle();
  assert.ok(t.kk.kok.hasAttribute("data-kirli"), "kirli kalır"); assert.equal(fb.value, "serif", "kullanıcının değişikliği korunur");
  metinli(t.kk.kok, "Kaydet").click(); await bekle();
  assert.equal(t.istek.filter((i) => i.y === "PUT").at(-1).g.logo_id, 1000, "değiştirilmeyen logo sunucudan");
  /* sayfa: tazele çöpe taşı / sil-onay / geri al / çöp sonrası */
  assert.ok(kes(KOD, "function copeTasiCalis(").includes("kitTazele(tasinan)") && kes(KOD, "function copeTasiCalis(").includes("kitTazele(ids)"));
  assert.ok(kes(KOD, "function copSonra(").includes("kitTazele()"));
  assert.ok(VKKOD.includes("return {kok:kart,tazele:tazele,idler:idler,birincil:birincilYaz,"));
});
test("8b VE-3b/c: kit logosu kartında nötr 'Marka kiti' rozeti (mutlak); çöpe taşınan kit logosunun toast'una 'Marka kitinden de kalktı; geri alırsan döner.'", () => {
  assert.ok(KOD.includes("var kr=hazir&&(S.kitIds||[]).indexOf(id)>=0?el('span','ck-rozet vk-kit-rozet',L('Marka kiti','Brand kit')):null;"));
  assert.ok(KOD.includes("ekle(li,kk,kr,cs,g,alt);")) /* ktux11b: onay kutusu kartla kurulur, sıra kk, kr, cs, g (kip dışında C gizler) */;
  assert.ok(KOD.includes("var KIT_COP_M=L('Marka kitinden de kalktı; geri alırsan döner.','It was also removed from your brand kit; undo to bring it back.');"));
  /* ktux12: tek toast metni copOzet'te; kit cümlesi geri alınabilen dosyalarda (Geri al varken) */
  assert.ok(kes(KOD, "function copOzet(").includes("if(g&&r.geri.some(function(id){return kitte.has(id)}))c.push(KIT_COP_M);"));
  assert.ok(kes(KOD, "function copeTasiCalis(").includes("copOzet({geri:geri,yarim:yarim,basarisiz:geri.length?basarisiz:0,budanan:budanan},adlar,kitte)"));
  assert.ok(CSS.includes(".vk-kit-rozet{position:absolute;inset-block-start:calc(var(--s3) + var(--s2));inset-inline-start:calc(var(--s3) + var(--s2));pointer-events:none}"));
  assert.ok(/max-width:560px\)\{[^}]*\{[^}]*\}\s*\.vk-kit-rozet\{inset-block-start:calc\(var\(--s2\) \+ var\(--s1\)\)/.test(CSS));
  /* kart oluşturma: rozet kit id'sinde, başka kartta yok */
  const E = (tag, cls, txt) => ({ tag, cls, txt });
  const ctx = vm.createContext({ S: { kitIds: ["7"] }, el: E, L: (a) => a });
  vm.runInContext("var hazir=true;function f(id){var kr=" + KOD.match(/var kr=(hazir&&\(S\.kitIds[^;]*);/)[1] + ";return kr}this.f=f", ctx);
  assert.deepEqual(ctx.f("7"), { tag: "span", cls: "ck-rozet vk-kit-rozet", txt: "Marka kiti" }); assert.equal(ctx.f("8"), null);
  /* rozet güncelleme yerinde: iskelet kartlara dokunmaz */
  assert.ok(kes(KOD, "function kitRozetGuncelle(").includes("if(!li.classList.contains('vk-kart--iskelet'))kitRozet(li,k.has(li.getAttribute('data-id')))"));
});
test("8d VE-3d: kayıt 403 varlik (bayat logo id) → kit bir kez tazelenir, kayıt BİR KEZ yinelenir; sürekli 403'te 2 PUT ve hata metni (döngü yok); başka 403 yinelenmez", async () => {
  /* a) ilk ret, sunucu kiti logo null (çöpte) → ikinci PUT değiştirilmeyen logoyu sunucudan (null) yollar → başarı */
  let n = 0;
  const a = vkKur({ api: (y) => { if (y === "GET") return { s: 200, j: { kit: n ? { ...KIT, logo_id: null } : KIT } }; n++; return n === 1 ? { s: 403, j: { error: "varlik", field: "logo_id" } } : { s: 200, j: { kit: { ...KIT, logo_id: null, font_baslik: "serif" } } }; } });
  await bekle();
  const [fb] = fontSel(a); fb.value = "serif"; fb.yay("change");
  metinli(a.kk.kok, "Kaydet").click(); await bekle(20);
  const pa = a.istek.filter((i) => i.y === "PUT");
  assert.equal(pa.length, 2); assert.equal(pa[0].g.logo_id, 1000); assert.equal(pa[1].g.logo_id, null); assert.equal(pa[1].g.font_baslik, "serif");
  assert.equal(a.istek.filter((i) => i.y === "GET").length, 2, "bir kez tazelendi"); assert.equal(a.toast.length, 1); assert.deepEqual(a.bildir, []);
  /* b) sürekli 403 → tam 2 PUT, metinli hata, kart kirli kalır */
  const b = vkKur({ api: (y) => (y === "GET" ? { s: 200, j: { kit: KIT } } : { s: 403, j: { error: "varlik", field: "logo_id" } }) });
  await bekle(); fontSel(b)[0].value = "serif"; fontSel(b)[0].yay("change");
  metinli(b.kk.kok, "Kaydet").click(); await bekle(30);
  assert.equal(b.istek.filter((i) => i.y === "PUT").length, 2, "tek yeniden deneme");
  assert.deepEqual(b.bildir, [["Seçtiğin logo kütüphanende bulunamadı; başka bir dosya seç.", "hata"]]); assert.ok(b.kk.kok.hasAttribute("data-kirli"));
  /* c) inceleme (3): kullanıcının seçtiği bayat id — yineleme yok (önceki kayıtlı logo silinmez): yuva boşalır, metin, kart kirli */
  let m = 0;
  const c = vkKur({ api: (y, yol, g) => { if (y === "GET") return { s: 200, j: { kit: KIT } }; m++; return m === 1 ? { s: 403, j: { error: "varlik", field: "logo_koyu_id" } } : { s: 200, j: { kit: { ...KIT, ...g } } }; },
    secici: { kur: () => ({ ac: (o, cb) => cb({ id: 77 }) }) } });
  await bekle();
  ara(c.kk.kok, (x) => x.tagName === "BUTTON" && x._t === "Kütüphaneden seç")[1].click(); await bekle();
  metinli(c.kk.kok, "Kaydet").click(); await bekle(20);
  const pc = c.istek.filter((i) => i.y === "PUT"); assert.equal(pc.length, 1, "yinelenmez"); assert.equal(pc[0].g.logo_koyu_id, 77);
  assert.equal(c.istek.filter((i) => i.y === "GET").length, 1, "tazeleme yok");
  assert.deepEqual(c.bildir, [["Seçtiğin logo kütüphanende bulunamadı; başka bir dosya seç.", "hata"]]); assert.ok(c.kk.kok.hasAttribute("data-kirli"));
  assert.equal(sinifli(c.kk.kok, "vk-kit-bos")[1].hidden, false, "koyu yuva boşaldı");
  /* boşalan yuvayla ikinci Kaydet: logo 1000 korunur, koyu null */
  metinli(c.kk.kok, "Kaydet").click(); await bekle(20);
  const pc2 = c.istek.filter((i) => i.y === "PUT"); assert.equal(pc2.length, 2); assert.equal(pc2[1].g.logo_id, 1000); assert.equal(pc2[1].g.logo_koyu_id, null);
  /* d) varlik dışı 403 / alan logo dışı → yineleme yok */
  for (const j of [{ error: "email_unverified" }, { error: "varlik", field: "renkler" }]) {
    const e = vkKur({ api: (y) => (y === "GET" ? { s: 200, j: { kit: KIT } } : { s: 403, j }) }); await bekle();
    fontSel(e)[0].value = "serif"; fontSel(e)[0].yay("change"); metinli(e.kk.kok, "Kaydet").click(); await bekle(20);
    assert.equal(e.istek.filter((i) => i.y === "PUT").length, 1);
  }
  assert.ok(VKKOD.includes("if(!yineledi&&j._s===403&&j.error==='varlik'&&(j.field==='logo_id'||j.field==='logo_koyu_id')){"));
  assert.ok(VKKOD.includes("if(!yineledi&&j._s===403&&j.error==='varlik'&&(j.field==='logo_id'||j.field==='logo_koyu_id')&&degisti[j.field]){"));
});

/* ---------- 9 giriş cümlesi + değişmezler ---------- */
test("9 OZ-9.4: giriş cümlesi araç adlarıyla (TR/EN); hak/kota/ödeme/yasal metinler bayt bayt aynı (HATA tablosu, kota/kilit işlevleri)", async () => {
  for (const en of [false, true]) {
    const t = vkKur({ en }); await bekle();
    assert.equal(sinifli(t.kk.kok, "vk-kit-giris")[0].textContent, en ? "Pick your logo, colors and fonts once; AI Video, Images and Short video fill empty fields with them."
      : "Logonu, renklerini ve yazı tiplerini bir kez seç; AI Video, Görsel ve Kısa video boş alanları bunlarla doldurur.");
  }
  const h = (s) => createHash("sha256").update(s).digest("hex").slice(0, 16);
  /* kt2ux4: TR "tekrar dene" → "yeniden dene"; onun dışında bayt bayt aynı */
  assert.equal(h(VK.slice(VK.indexOf("var HATA={"), VK.indexOf("/* ---- saf")).replaceAll("yeniden dene", "tekrar dene")), "b0474445693fefaa", "kit hata/başarı metinleri");
  const H = { "function kotaCiz(": "", "function kilitGoster(": "" };
  for (const b of Object.keys(H)) assert.ok(!/kit/i.test(kes(KOD, b).replace(/kilit/gi, "")), b + " kit dokunuşu yok");
  /* Viral / kilitliMi / fiyat dokunulmadı */
  assert.ok(!/viral|kilitliMi|fiyat|odeme/i.test(VKKOD + KSKOD), "VK/KS bu alanlara girmez");
});

/* ---------- 10 ?v zinciri ---------- */
test("10 ?v: kutuphane TR/EN varlik.css f30 + varlik-kit f3 + varlik-sayfa f35; yükleyici sabitleri f3 ve yükleyenlerin ?v'si; eski sürüm kalmadı", () => {
  for (const s of ["kutuphane.html", "en/library.html"]) {
    const H = oku(s);
    for (const [f, v] of [["varlik.css", "f51"], ["varlik-kit.js", "f11"], ["varlik-sayfa.js", "f58"]]) {
      const m = H.match(new RegExp("/assets/" + f.replace(/\./g, "\\.") + "\\?v=(\\w+)", "g")) || [];
      assert.equal(m.length, 1, s + " " + f); assert.equal(m[0].split("?v=")[1], v, s + " " + f);
    }
  }
  for (const [s, f, v] of [["editor.html", "editor-ses.js", "f14"], ["en/editor.html", "editor-ses.js", "f14"], ["ai-video.html", "aivideo.js", "f103"], ["en/ai-video.html", "aivideo.js", "f103"],
    ["ai-video.html", "aivideo-klip-arayuz.js", "f52"], ["en/ai-video.html", "aivideo-klip-arayuz.js", "f52"],
    ...["gorsel.html", "video.html", "en/video.html", "en/visual.html"].flatMap((s) => [[s, "studyo-kurgu-ek.js", "f55"], [s, "studyo-kurgu.js", "f108"]])]) {
    const m = oku(s).match(new RegExp("/assets/" + f.replace(/\./g, "\\.") + "\\?v=(\\w+)", "g")) || [];
    assert.equal(m.length, 1, s + " " + f); assert.equal(m[0].split("?v=")[1], v, s + " " + f);
  }
  assert.ok(oku("assets/editor-ses.js").includes("Y('varlik-kit.js','f11')"));
  assert.ok(oku("assets/studyo-kurgu-ek.js").includes("KIT_V='f11'"));
  assert.ok(oku("assets/aivideo.js").includes("var KIT_V='f11';"));
  assert.ok(oku("assets/studyo-kurgu.js").includes("'kutuphane-secici.js':'f5'}"));
  assert.ok(oku("assets/aivideo-klip-arayuz.js").includes("SECICI_V = 'f5', VARLIK_V = 'f3', VCSS = '/assets/varlik.css?v=f51'"));
  assert.ok(VK.includes("seciciAl") && /'kutuphane-secici\.js','f5'|kutuphane-secici\.js',\s*'f4'/.test(kes(VK, "function seciciAl(")));
  for (const [f, v] of [["assets/varlik-kit.js", "f11"], ["assets/kutuphane-secici.js", "f5"], ["assets/varlik-sayfa.js", "f58"], ["assets/varlik.css", "f51"], ["assets/editor-ses.js", "f14"]]) {
    const ad = f.split("/")[1]; assert.ok(oku(f).includes(ad + "?v=" + v), f + " başlığı");
  }
});

/* ---------- 11 inceleme düzeltmeleri (1, 2, 4, 6, 7, 8, 9) ---------- */
test("11 inceleme: Seç kipinde rozet gizli; ≤360 kirli özette renk noktaları gizli; Logo yükle aria-busy + durum duyurusu; gizli girdi aria-hidden", async () => {
  assert.ok(CSS.includes(".vk-izgara--sec .vk-kit-rozet{visibility:hidden}"), "(1) rozet onay kutusunun altında kalmaz (ktux11b: visibility, ızgara yeniden yerleşmez)");
  assert.ok(/@media \(max-width:360px\)\{[^@]*\.vk-kit-ac__ipucu--kirli>\.vk-kit-ac__renk\{display:none\}/.test(CSS), "(2) dar ekranda rozet kırpılmaz");
  /* (2) özet kabı kirliyken sınıf alır, temizken bırakır */
  const t = vkKur({ kit: KIT }); await bekle();
  assert.ok(!t.ozet.sinif.has("vk-kit-ac__ipucu--kirli"));
  const [fb] = fontSel(t); fb.value = "serif"; fb.yay("change");
  assert.ok(t.ozet.sinif.has("vk-kit-ac__ipucu--kirli"));
  /* (4) + (9) */
  let coz;
  const u = vkKur({ kit: { ...KIT, logo_id: null }, varlik: { turBul: () => ({ tur: "logo" }), yukle: () => new Promise((r) => (coz = r)), hataMesaj: () => "x" } }); await bekle();
  const inp = ara(u.kk.kok, (x) => x.tagName === "INPUT" && x.ozn.type === "file");
  assert.ok(inp.every((x) => x.getAttribute("aria-hidden") === "true" && x.getAttribute("aria-label") == null), "(9) yalnız programla tetiklenen girdi ağaçta yok");
  const yuva = sinifli(u.kk.kok, "vk-kit-yuva")[0];
  inp[0].files = [{ name: "l.png", type: "image/png" }]; inp[0].yay("change"); await bekle();
  assert.equal(yuva.getAttribute("aria-busy"), "true", "(4) yükleme sürerken yuva meşgul");
  coz({ ok: true, id: 55 }); await bekle();
  assert.equal(yuva.getAttribute("aria-busy"), null);
  const durum = ara(u.kk.kok, (x) => x.getAttribute && x.getAttribute("role") === "status")[0];
  assert.equal(durum.textContent, "Kaydedilmemiş değişiklik var", "(4) başarı durum bölgesinde (var olan dize)");
});
test("11b inceleme (8): tazele(ids) kitle kesişmeyen ids'de GET yapmaz; kit logosu / seçili logo / ids'siz çağrı GET yapar", async () => {
  const t = vkKur({ kit: KIT }); await bekle();
  const get = () => t.istek.filter((i) => i.y === "GET").length, g0 = get();
  await t.kk.tazele(["5", "6"]); await bekle(); assert.equal(get(), g0, "kit dışı dosya → GET yok");
  await t.kk.tazele([]); await bekle(); assert.equal(get(), g0, "boş liste → GET yok");
  await t.kk.tazele(["1000"]); await bekle(); assert.equal(get(), g0 + 1, "kayıtlı kit logosu → GET");
  await t.kk.tazele(); await bekle(); assert.equal(get(), g0 + 2, "geri al / çöp yolu koşulsuz");
});
test("11c inceleme (6, 7): Ctrl/⌘/Shift/Alt tıklaması tarayıcıya kalır; logo da görsel de yoksa not gizli", async () => {
  const t = ksKur({ liste: () => ({ varliklar: [] }) }), sira = [];
  t.s.ac({ tur: "gorsel", yukleAc: () => sira.push("y") }); await bekle();
  const a = ara(dlg(t), (x) => x.tagName === "A")[0];
  for (const k of ["metaKey", "ctrlKey", "shiftKey", "altKey"]) assert.notEqual(a.yay("click", { [k]: true }).dp, true, k + " → yeni sekme/pencere");
  assert.deepEqual(sira, [], "seçici açık kalır, panel açılmaz");
  for (const en of [false, true]) {
    const sorgu = [], u = ksKur({ en, liste: (o) => { sorgu.push(o.tur); return { varliklar: [] }; } });
    u.s.ac({ tur: "logo" }); await bekle();
    assert.deepEqual(sorgu, ["logo", "gorsel"], "geçiş yine bir kez");
    assert.equal(sinifli(dlg(u), "kr-kut-not")[0].hidden, true, "boş metinle çelişen not gizli");
    assert.equal(sinifli(dlg(u), "kr-stok-bos-b")[0].textContent, en ? "No images in your library yet." : "Kütüphanende henüz görsel yok.");
  }
});
