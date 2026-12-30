// node --test src/aivideo-pro-devam.test.mjs — vpux215 (GX1.1, GX5.2, GX5.3): Viral Pro sonucu › "Bu videoyla devam et" + Kütüphane'ye kaydet
// (assets/aivideo-pro-devam.js). Saf uyarlayıcı (Pro sahneleri → Editör filmi, kare aralıkları, ad), editorJson + sunucu projeDogrula uyumu;
// küçük sahte DOM'da GERÇEK aivideo-editore.js kur() (vm, içi değişmez): açık / kilitli ("Pro" rozetli fiyat bağlantısı) / erişim yok (grup
// gizli), sahte uçlarla aktarım (hazırlık → Kütüphane yüklemesi → POST /app/editor → /editor?proje=), klip sayısı ve süreleri = sahneler;
// Kütüphane'ye kaydet (aria-busy, ad + "Viral Pro" etiketi, toast + Aç, aynı video ikinci kez yüklenmez, kota dolu = Kütüphane'nin kendi metni
// ck-uyari'da, ağ hatasında Yeniden dene, öğe yalnız Kütüphane açıkken görünür). Gerçek ağ, LLM ya da kredi yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire, registerHooks } from "node:module";
import { readFileSync } from "node:fs";
import vm from "node:vm";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
await import("./platform.js");   // editor.js ↔ editor-ai.js döngüsü: diğer editör testleri gibi önce platform
const { projeDogrula } = await import("./editor.js");

const require = createRequire(import.meta.url);
const KOK = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = p => readFileSync(new URL(p, KOK), "utf8");
const DV = require(new URL("assets/aivideo-pro-devam.js", KOK).pathname);
const VAR = require(new URL("assets/varlik.js", KOK).pathname);
const EDA_SRC = oku("assets/aivideo-editore.js");
const EDA_A = require(new URL("assets/aivideo-editore.js", KOK).pathname);

/* Pro sonucu: sahneler (çizim kodu + süre) ve proje sahneleri (metinler) kimlikle eşleşir; sıra farklı olabilir */
const L = [{ id: "kapak", sure: 4, kod: "k" }, { id: "c1", sure: 5, kod: "k" }, { id: "c2", sure: 5.5, kod: "k" }, { id: "kapanis", sure: 3.5, kod: "k" }];
const PROJE = { baslik: "Kahve mi çay mı", bicim: "ikili_sec", sahneler: [
  { id: "kapanis", metinler: [{ rol: "cta", metin: "Takip et" }] },
  { id: "kapak", metinler: [{ rol: "baslik", metin: "Kahve mi,  çay mı?" }, { rol: "not", metin: "iç not" }] },
  { id: "c1", metinler: [{ rol: "secenek", metin: "Kahve" }, { rol: "cevap", metin: "Enerjik" }] },
  { id: "c2", metinler: [] },
] };
const TOPLAM = 18, SURE = Math.round(TOPLAM * 30) / 30;

/* ---------- küçük sahte DOM: EDA kur() ve devam modülünün kullandığı yüzey ---------- */
function domYap() {
  const dinle = {};
  const doc = { activeElement: null, _dinle: dinle };
  function dugum(tag) {
    const n = {
      tag: String(tag).toUpperCase(), children: [], parentNode: null, attrs: {}, _d: {}, _t: "", hidden: false, id: "", type: "", title: "", href: "",
      get className() { return this.attrs.class || ""; }, set className(v) { this.attrs.class = String(v); },
      get textContent() { return this._t + this.children.map(c => c.textContent).join(""); },
      set textContent(v) { this._t = String(v); this.children.forEach(c => { c.parentNode = null; }); this.children = []; },
      get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return x === doc.body; },
      get nextSibling() { const p = this.parentNode; if (!p) return null; return p.children[p.children.indexOf(this) + 1] || null; },
      appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; },
      insertBefore(c, ref) { if (!ref) return this.appendChild(c); if (c.parentNode) c.parentNode.removeChild(c); const i = this.children.indexOf(ref); c.parentNode = this; this.children.splice(i < 0 ? this.children.length : i, 0, c); return c; },
      removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; },
      remove() { if (this.parentNode) this.parentNode.removeChild(this); },
      setAttribute(k, v) { if (k === "class") this.className = v; else this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
      hasAttribute(k) { return k in this.attrs; }, removeAttribute(k) { delete this.attrs[k]; },
      addEventListener(t, fn) { (this._d[t] = this._d[t] || []).push(fn); },
      click() { for (const fn of this._d.click || []) fn({ preventDefault() {}, target: this }); },
      focus() { doc.activeElement = this; },
    };
    return n;
  }
  doc.createElement = dugum;
  doc.createTextNode = t => { const n = dugum("#text"); n._t = String(t); return n; };
  doc.body = dugum("body");
  doc.addEventListener = (t, fn) => { (dinle[t] = dinle[t] || []).push(fn); };
  doc.removeEventListener = (t, fn) => { const l = dinle[t] || []; const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); };
  doc.querySelector = s => (s === 'meta[name="api-base"]' ? { getAttribute: () => "https://api.test" } : null);
  doc.yay = (t, detail) => (dinle[t] || []).slice().forEach(fn => fn({ type: t, detail }));
  return doc;
}
const bul = (n, f, out = []) => { if (f(n)) out.push(n); for (const c of n.children || []) bul(c, f, out); return out; };
const sinifli = (n, s) => bul(n, x => (" " + x.className + " ").includes(" " + s + " "));
const bekle = (n = 6) => new Promise(r => { let i = 0; const t = () => (++i >= n ? r() : setImmediate(t)); t(); });

/* pencere: gerçek aivideo-editore.js vm'de bu pencereye kurulur (Node'da kur() yalnız window varken bağlanır) */
function pencere({ EN = false, editor = { acik: true, kilit: false }, kutuphane = { acik: true, kilit: false }, oturum = {}, yukle, fetchYanit } = {}) {
  const doc = domYap();
  const D = { yuklenen: [], istek: [], git: [], toast: [], duyur: [], durumYaz: [], durumlar: [], hazirla: 0 };
  const W = {
    document: doc,
    sessionStorage: { getItem: k => (k in oturum ? oturum[k] : null) }, localStorage: { getItem: () => null },
    smcHak: { editor, kutuphane },
    location: { assign: u => D.git.push(u) },
    ckModulAl: () => Promise.resolve(),
    smcVarlik: {
      hataMesaj: VAR.hataMesaj, metin: VAR.metin,
      yukle: (file, opts, ilerle) => { D.yuklenen.push({ file, opts }); if (ilerle) { ilerle("hazirlik", 0); ilerle("dosya", 0.3); ilerle("dosya", 0.6); ilerle("dosya", 1); } return Promise.resolve(yukle ? yukle(file, opts) : { ok: true, id: 9 }); },
    },
    ck: { toast: o => { D.toast.push(o); return { kapat() {} }; } },
  };
  const ctx = vm.createContext({ window: W, setTimeout, clearTimeout, AbortController, TextEncoder, Blob, console,
    fetch: (u, o) => { D.istek.push({ u, o, govde: o && o.body ? JSON.parse(o.body) : null }); const y = fetchYanit ? fetchYanit(u, o) : { status: 200, j: { ok: true, proje: { id: 77 } } }; return Promise.resolve({ status: y.status, json: async () => y.j }); } });
  vm.runInContext(EDA_SRC, ctx);
  let uid = 0;
  const el = (t, c, x) => { const e = doc.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const dugme = (x, c, fn) => { const b = el("button", "btn " + c, x); b.type = "button"; if (fn) b.addEventListener("click", fn); return b; };
  /* AR durum() kopyası (yalnız yapı): uyarı = ck-uyari + p başlık + p metin + eylemler (href → bağlantı); rolsuz → role yok */
  const durum = (tur, m, kod, eylem, rolsuz) => {
    D.durumlar.push({ tur, m, eylem, rolsuz });
    const k = el("div", "ck-uyari ck-uyari--uyari avp-uyari"), ic = el("div", "ck-uyari__govde");
    if (!rolsuz) ic.setAttribute("role", "status");
    ic.appendChild(el("p", "ck-uyari__baslik", m.baslik)); if (m.metin) ic.appendChild(el("p", "ck-uyari__metin", m.metin)); k.appendChild(ic);
    const ey = el("div", "ck-uyari__eylem");
    (eylem || []).forEach(a => { let b; if (a.href) { b = el("a", "btn " + (a.sinif || "btn-cizgi"), a.x); b.href = a.href; } else b = dugme(a.x, a.sinif || "btn-cizgi", a.fn); ey.appendChild(b); });
    k.appendChild(ey);
    return k;
  };
  const X = DV.kur({ w: W, d: doc, EN, el, dugme, kimlik: on => "avp-" + on + "-" + (++uid), durum, duyur: x => D.duyur.push(x) });
  return { W, doc, D, X, el, M: DV.METIN[EN ? "en" : "tr"], E: EDA_A.METIN[EN ? "en" : "tr"] };
}
const blob = (tur = "video/mp4") => new Blob([new Uint8Array(64)], { type: tur });
/* sonuç ekranının sağ sütunu + grubu kurar; hazirla sayılır, istenen videoyu verir */
function grupKur(P, { video = () => ({ blob: blob(), uzanti: "mp4", sure: SURE, fps: 30 }) } = {}) {
  const sag = P.el("div", "avp-sonuc-sag");
  P.doc.body.appendChild(sag);
  const g = P.X.grup({ is_id: "is-1" }, { hazirla: () => { P.D.hazirla++; return Promise.resolve(video()); }, L, proje: PROJE, ad: PROJE.baslik });
  if (g) sag.appendChild(g.kok);
  return g;
}

test("saf: filmYap sahneyi kimlikle eşler (sıra L'den), 'not' rolü ve boşluklar atılır, eşleşmezse sıra yedeği; başlık yoksa yedek ad", () => {
  const f = DV.filmYap(PROJE, L, "yedek");
  assert.equal(f.baslik, "Kahve mi çay mı");
  assert.deepEqual(f.sahneler, [{ satirlar: ["Kahve mi, çay mı?"] }, { satirlar: ["Kahve Enerjik"] }, { satirlar: [] }, { satirlar: ["Takip et"] }]);
  const s = DV.filmYap({ sahneler: [{ metinler: [{ rol: "baslik", metin: "A" }] }, { metinler: [{ rol: "cta", metin: "B" }] }] }, [{ sure: 2 }, { sure: 2 }], "Viral Pro videosu");
  assert.deepEqual(s, { baslik: "Viral Pro videosu", sahneler: [{ satirlar: ["A"] }, { satirlar: ["B"] }] }, "kimliksiz: sıra yedeği");
  assert.deepEqual(DV.filmYap(null, [{ id: "x", sure: 1 }], "").sahneler, [{ satirlar: [] }], "proje yoksa boş satır, sahne sayısı korunur");
  assert.equal(DV.sahneMetni({ metinler: [{ rol: "not", metin: "x" }, { rol: "alt", metin: 5 }, { rol: "alt", metin: "  y\n z " }] }), "y z");
});

test("saf: kareler sonuç ekranının zamanla() kuralıyla (süre yoksa 3 sn, en az 0,1 sn), bitişik ve toplamı videonun kare sayısı", () => {
  const k = DV.kareler(L, 30);
  assert.deepEqual(k, [{ bas: 0, kare: 120 }, { bas: 120, kare: 150 }, { bas: 270, kare: 165 }, { bas: 435, kare: 105 }]);
  assert.equal(k.at(-1).bas + k.at(-1).kare, Math.round(TOPLAM * 30));
  assert.equal(DV.toplamSn(L), TOPLAM);
  const y = DV.kareler([{ sure: 0 }, { sure: "x" }, { sure: 0.01 }, { sure: 1.016 }], 30);
  assert.deepEqual(y.map(x => x.bas), [0, 90, 180, 183], "0/NaN → 3 sn, 0,01 → 0,1 sn");
  for (let i = 1; i < y.length; i++) assert.equal(y[i].bas, y[i - 1].bas + y[i - 1].kare, "boşluksuz");
  assert.ok(y.every(x => x.kare >= 1));
  assert.equal(DV.toplamSn([{ sure: 0 }, { sure: 0.01 }]), 3.1);
});

test("saf: Kütüphane adı başlıktan (80 karakter, uzantılı), webm yedeği; kota kodları; MIME sadeleşir", () => {
  assert.equal(DV.kutuphaneAd("Kahve mi çay mı", "mp4", "x"), "Kahve mi çay mı.mp4");
  assert.equal(DV.kutuphaneAd("  ", "webm", "Viral Pro videosu"), "Viral Pro videosu.webm");
  const u = DV.kutuphaneAd("ş".repeat(120), "mp4", "x");
  assert.equal([...u.replace(/\.mp4$/, "")].length, 80); assert.ok(u.endsWith("….mp4"));
  assert.equal(DV.kotaMi({ _s: 413, error: "kota_adet" }), true);
  assert.equal(DV.kotaMi({ _s: 413, error: "kota_boyut" }), true);
  assert.equal(DV.kotaMi({ _s: 413, error: "size" }), false, "dosya sınırı kota değil (Kütüphane'nin size metni)");
  assert.equal(DV.kotaMi({ _s: 0, error: "network" }), false);
  assert.equal(DV.kayitDosya(blob("video/mp4"), "mp4").type, "video/mp4");
  assert.equal(DV.kayitDosya(blob("video/webm;codecs=vp9"), "webm").type, "video/webm");
  assert.equal(DV.ORAN, "9:16"); assert.equal(DV.FPS, 30);
});

test("GX5.2 uyarlayıcı: editorJson klip sayısı ve süreleri = sahneler (bitişik, son klip videonun sonunda), etiket = sahne metni; sunucu projeDogrula'dan geçer", () => {
  const j = EDA_A.editorJson(DV.filmYap(PROJE, L, "x"), DV.ORAN, 501, SURE, DV.kareler(L, DV.FPS), DV.FPS);
  assert.equal(j.klipler.length, L.length, "klip sayısı = sahne sayısı");
  assert.deepEqual(j.klipler.map(k => [k.sahne, k.bas, k.bit]), [[1, 0, 4], [2, 4, 9], [3, 9, 14.5], [4, 14.5, 18]], "aralık = sahne süresi");
  assert.deepEqual(j.klipler.map(k => k.etiket || ""), ["Kahve mi, çay mı?", "Kahve Enerjik", "", "Takip et"]);
  assert.equal(j.oran, "9:16"); assert.equal(j.kaynak, "aivideo", "Editör listesinde AI Video rozeti (Viral Pro AI Video'nun alt sekmesi)");
  assert.ok(j.klipler.every(k => k.kaynak === "varlik:501" && k.tur === "video" && k.sure === SURE));
  projeDogrula(j);
});

test("GX1.1 grup: Editör açıkken h3 'Bu videoyla devam et' + 'Editör’de düzenle' (btn-cizgi, AI Video'nun düğmesi) + tek satır açıklama; amber yok (TR/EN)", () => {
  for (const EN of [false, true]) {
    const P = pencere({ EN });
    const g = grupKur(P);
    assert.ok(g, "grup " + EN);
    const k = g.kok;
    assert.equal(k.tag, "SECTION"); assert.equal(k.hidden, false);
    const h = bul(k, x => x.tag === "H3")[0];
    assert.equal(h.textContent, P.M.devamBaslik);
    assert.equal(k.attrs["aria-labelledby"], h.id, "bölümün adı başlıktan");
    const b = sinifli(k, "av-ed-dugme")[0];
    assert.equal(b.textContent, P.E.dugme); assert.equal(b.hidden, false);
    assert.ok(/\bbtn-cizgi\b/.test(b.className) && !/btn-ana|data-birincil/.test(b.className) && !("data-birincil" in b.attrs), "çizgili; amber yalnız İndir");
    assert.equal(sinifli(k, "av-ed-kilit")[0].hidden, true);
    const ac = sinifli(k, "av-ed-aciklama")[0];
    assert.equal(ac.textContent, P.E.aciklama); assert.equal(ac.hidden, false);
    assert.equal(sinifli(k, "av-ed-durum").length, 1, "Editör durum satırı bölümün içinde");
    assert.equal(sinifli(k, "av-ed-durum")[0].parentNode, k);
  }
});

test("GX5.2 kilit: smcHak.editor kilit → 'Pro' rozetli fiyat bağlantısı + kilit notu, grup görünür; erişim yoksa bütün grup gizli; smc:editor olayıyla güncellenir; birak dinleyiciyi kaldırır", () => {
  for (const EN of [false, true]) {
    const P = pencere({ EN, editor: { acik: false, kilit: true } });
    const g = grupKur(P);
    const kl = sinifli(g.kok, "av-ed-kilit")[0];
    assert.equal(g.kok.hidden, false);
    assert.equal(kl.hidden, false); assert.equal(sinifli(g.kok, "av-ed-dugme")[0].hidden, true);
    assert.equal(kl.href, EN ? "/en/pricing#pl-pro" : "/fiyatlar#pl-pro");
    assert.equal(bul(kl, x => "data-pro-rozet" in x.attrs)[0].textContent, "Pro");
    assert.equal(sinifli(g.kok, "av-ed-aciklama")[0].textContent, P.E.kilitNot);
    P.W.smcHak.editor = { acik: false, kilit: false }; P.doc.yay("smc:editor", P.W.smcHak.editor);
    assert.equal(g.kok.hidden, true, "erişim yok: grup gizli " + EN);
    P.W.smcHak.editor = { acik: true, kilit: false }; P.doc.yay("smc:editor", P.W.smcHak.editor);
    assert.equal(g.kok.hidden, false); assert.equal(sinifli(g.kok, "av-ed-dugme")[0].hidden, false);
    g.birak();
    P.W.smcHak.editor = { acik: false, kilit: false }; P.doc.yay("smc:editor", P.W.smcHak.editor);
    assert.equal(g.kok.hidden, false, "bırakılan grup olay dinlemez");
  }
  const Y = pencere({ editor: { acik: false, kilit: false } });
  assert.equal(grupKur(Y).kok.hidden, true, "başta erişim yok");
  const O = pencere({ editor: null, oturum: { "smc-editor": "k" } });
  O.W.smcHak.editor = null;
  const go = grupKur(O);
  assert.equal(go.kok.hidden, false, "hak yanıtı yokken son bilinen durum (sessionStorage 'k')");
  assert.equal(sinifli(go.kok, "av-ed-kilit")[0].hidden, false);
  const N = pencere(); delete N.W.SmcAvEditore;
  assert.equal(grupKur(N), null, "Editör modülü yoksa grup yok");
});

test("GX5.2 aktarım (sahte uçlar): onay → İndir'in hazırlığı (bir kez) → Kütüphane yüklemesi (MP4) → POST /app/editor (klip = sahne) → /editor?proje= (TR/EN)", async () => {
  for (const EN of [false, true]) {
    const P = pencere({ EN });
    const g = grupKur(P);
    const b = sinifli(g.kok, "av-ed-dugme")[0];
    b.click();
    await bekle(20);
    assert.equal(P.D.hazirla, 1, "video İndir'in hazırlık yolundan " + EN);
    assert.equal(P.D.yuklenen.length, 1);
    const y = P.D.yuklenen[0];
    assert.equal(y.file.type, "video/mp4");
    assert.equal(y.opts.ad, "Kahve mi çay mı.mp4");
    const ed = P.D.istek.find(x => /\/app\/editor$/.test(x.u));
    assert.ok(ed, "Editör projesi açıldı");
    assert.equal(ed.u, "https://api.test/app/editor"); assert.equal(ed.o.method, "POST");
    assert.equal(ed.govde.ad, "Kahve mi çay mı");
    const kl = ed.govde.json.klipler;
    assert.equal(kl.length, L.length, "klip sayısı = sahne sayısı");
    assert.deepEqual(kl.map(k => Math.round((k.bit - k.bas) * 1000) / 1000), L.map(s => s.sure), "klip süreleri = sahne süreleri");
    assert.ok(kl.every(k => k.kaynak === "varlik:9"), "yüklenen videonun kimliği");
    assert.equal(ed.govde.json.oran, "9:16");
    assert.deepEqual(P.D.git, [(EN ? "/en/editor" : "/editor") + "?proje=77"]);
    assert.equal(b.attrs["aria-busy"], "true", "sayfa değişene dek meşgul");
  }
});

test("GX5.2 aktarım: hazırlık iptal/hata (null) → Editör'ün kendi 'aktarım yapılmadı' cümlesi, yükleme ve proje yok; Editör hatası Editör'ün metniyle", async () => {
  const P = pencere();
  const g = grupKur(P, { video: () => null });
  const b = sinifli(g.kok, "av-ed-dugme")[0];
  b.click(); await bekle(20);
  assert.equal(P.D.yuklenen.length, 0); assert.equal(P.D.istek.length, 0); assert.equal(P.D.git.length, 0);
  const dur = sinifli(g.kok, "av-ed-durum")[0];
  assert.equal(dur.hidden, false); assert.equal(dur.textContent, P.E.vazgecti);
  assert.equal(b.attrs["aria-busy"], undefined, "düğme yeniden kullanılabilir");
  const H = pencere({ fetchYanit: () => ({ status: 429, j: { error: "limit", max: 50 } }) });
  const gh = grupKur(H);
  sinifli(gh.kok, "av-ed-dugme")[0].click(); await bekle(20);
  assert.ok(sinifli(gh.kok, "av-ed-durum")[0].textContent.startsWith(EDA_A.hataMetni({ _s: 429, error: "limit", max: 50 }, "tr").metin));
  assert.equal(H.D.git.length, 0);
});

/* Diğer menüsü öğesi: AR digerMenu yapısı (li > button.ck-acilir__oge) */
const HAZIR_VIDEO = { blob: blob(), uzanti: "mp4", sure: SURE };   // AR hazır videoyu (dis.sonuc) aynı nesneyle döndürür
function kutKur(P, { video = () => HAZIR_VIDEO, hazir = () => false, neden } = {}) {
  const ul = P.el("ul", "ck-acilir__liste"), yer = P.el("div", "avp-kut-uyari"), tetik = P.el("button", "btn btn-cizgi avp-sonuc-diger-ac");
  P.doc.body.appendChild(tetik); P.doc.body.appendChild(ul); P.doc.body.appendChild(yer);
  const ks = P.X.kutuphane({ is_id: "is-1" }, { hazirla: () => { P.D.hazirla++; return Promise.resolve(video()); }, hazir, neden, ad: PROJE.baslik, yer, durumYaz: x => P.D.durumYaz.push(x) });
  const li = P.el("li"), o = P.el("button", "ck-acilir__oge " + ks.sinif);
  o.appendChild(P.el("span", "avp-diger-ad", ks.x)); o.addEventListener("click", () => ks.fn(tetik));
  li.appendChild(o); ul.appendChild(li); ks.oge = o; ks.bagla();
  return { ks, li, o, yer, tetik };
}

test("GX5.3 Kütüphane'ye kaydet: sürerken aria-busy; MP4 + ad + 'Viral Pro' etiketi; durum satırı hazırlık → %25 adımları → boş; toast 'Kütüphane’ye kaydedildi.' + Aç; ikinci basış yüklemez (TR/EN)", async () => {
  for (const EN of [false, true]) {
    const P = pencere({ EN });
    const K = kutKur(P);
    assert.equal(K.ks.x, P.M.kutuphane); assert.equal(K.li.hidden, false);
    const p = K.ks.kaydet(K.tetik);
    assert.equal(K.o.attrs["aria-busy"], "true"); assert.equal(K.o.attrs["aria-disabled"], "true", "kit aria-disabled ikinci tıkı durdurur");
    assert.equal(P.doc.activeElement, K.tetik, "odak Diğer tetikleyicisinde (menü kapanır)");
    assert.equal(await p, true);
    assert.equal(K.o.attrs["aria-busy"], undefined); assert.equal(K.o.attrs["aria-disabled"], undefined);
    assert.equal(P.D.yuklenen.length, 1);
    assert.equal(P.D.yuklenen[0].file.type, "video/mp4");
    assert.deepEqual(P.D.yuklenen[0].opts, { ad: "Kahve mi çay mı.mp4", etiket: "Viral Pro" }, "ad proje.baslik; kaynak rozeti etiketten");
    const pct = n => DV.METIN[EN ? "en" : "tr"].kutYukle.replace("{y}", n);
    assert.deepEqual(P.D.durumYaz, [P.M.kutHazirla, pct(0), pct(25), pct(50), pct(100), ""], "durum satırı " + EN);
    assert.equal(P.D.toast.length, 1);
    const t = P.D.toast[0];
    assert.equal(t.metin, P.M.kutTamam); assert.equal(t.tur, "basari"); assert.equal(t.eylem, P.M.ac);
    t.eylemFn();
    assert.deepEqual(P.D.git, [EN ? "/en/library" : "/kutuphane"]);
    assert.equal(K.yer.children.length, 0, "uyarı yok");
    assert.equal(await K.ks.kaydet(K.tetik), true);
    assert.equal(P.D.yuklenen.length, 1, "aynı video ikinci kez yüklenmez");
    assert.equal(P.D.toast[1].metin, P.M.kutZaten); assert.equal(P.D.toast[1].eylem, P.M.ac);
  }
});

test("GX5.3 hazır video: hazırlık cümlesi yazılmaz; sürerken ikinci basış yeni iş başlatmaz; kit toast yoksa duyuru", async () => {
  const P = pencere();
  const K = kutKur(P, { hazir: () => true });
  const p1 = K.ks.kaydet(K.tetik), p2 = K.ks.kaydet(K.tetik);
  assert.equal(await p2, false, "meşgulken ikinci çağrı iş yapmaz");
  await p1;
  assert.equal(P.D.hazirla, 1); assert.equal(P.D.yuklenen.length, 1);
  assert.equal(P.D.durumYaz.includes(P.M.kutHazirla), false, "video hazırdı: hazırlık cümlesi yok");
  const Q = pencere(); delete Q.W.ck;
  const K2 = kutKur(Q); await K2.ks.kaydet(K2.tetik);
  assert.deepEqual(Q.D.duyur, [Q.M.kutTamam]);
});

test("GX5.3 kota dolu: ck-uyari 'Kütüphane’ye kaydedilemedi' + altında Kütüphane'nin kendi metni (aynen) + 'Kütüphane’yi aç'; ağ hatasında samimi ağ cümlesi + Yeniden dene (yeniden yükler); hazırlık yoksa 'kaydedilmedi' (TR/EN)", async () => {
  for (const EN of [false, true]) {
    const dil = EN ? "en" : "tr";
    for (const [hata, beklenen] of [[{ _s: 413, error: "kota_adet", max: 250 }, VAR.HATA[dil].kota_adet.replace("{max}", "250")], [{ _s: 413, error: "kota_boyut", max: 5e8 }, VAR.HATA[dil].kota_boyut.replace("{max}", "500 MB")]]) {
      const P = pencere({ EN, yukle: () => ({ ok: false, hata }) });
      const K = kutKur(P);
      assert.equal(await K.ks.kaydet(K.tetik), false);
      assert.equal(P.D.toast.length, 0);
      const k = K.yer.children[0];
      assert.ok(k && /\bck-uyari\b/.test(k.className) && /\bavp-kut-kutu\b/.test(k.className));
      assert.equal(sinifli(k, "ck-uyari__baslik")[0].textContent, P.M.kutHata, "bağlam başlığı " + dil);
      assert.equal(sinifli(k, "ck-uyari__metin")[0].textContent, beklenen, "Kütüphane'nin kota metni aynen " + dil);
      assert.equal(sinifli(k, "ck-uyari__govde")[0].attrs.role, undefined, "kutu rolsüz (inceleme 5)");
      assert.deepEqual(P.D.duyur, [P.M.kutHataDuyur.replace("{m}", beklenen)], "panelin canlı bölgesinden bir kez");
      const a = bul(k, x => x.tag === "A")[0];
      assert.equal(a.textContent, P.M.kutAc); assert.equal(a.href, EN ? "/en/library" : "/kutuphane");
      assert.equal(P.D.durumYaz.at(-1), "", "durum satırı boş");
    }
    let n = 0;
    const N = pencere({ EN, yukle: () => (++n === 1 ? { ok: false, hata: { _s: 0, error: "network" } } : { ok: true, id: 12 }) });
    const K = kutKur(N);
    await K.ks.kaydet(K.tetik);
    const k = K.yer.children[0];
    assert.equal(sinifli(k, "ck-uyari__baslik")[0].textContent, N.M.kutHata);
    assert.equal(sinifli(k, "ck-uyari__metin")[0].textContent, N.M.ag, "ağ hatası modülün samimi cümlesi (Kütüphane sözlüğü 'siz' der)");
    const yd = bul(k, x => x.tag === "BUTTON")[0];
    assert.equal(yd.textContent, N.M.yenidenDene);
    yd.click(); await bekle(20);
    assert.equal(N.D.yuklenen.length, 2, "Yeniden dene yeniden yükler");
    assert.equal(K.yer.children.length, 0, "uyarı kalktı");
    assert.equal(N.D.toast[0].metin, N.M.kutTamam);
    assert.equal(N.doc.activeElement, K.tetik, "kalkan Yeniden dene'nin odağı Diğer tetikleyicisine");
    const Z = pencere({ EN });
    const KZ = kutKur(Z, { video: () => null });
    assert.equal(await KZ.ks.kaydet(KZ.tetik), false);
    assert.equal(Z.D.yuklenen.length, 0); assert.equal(Z.D.durumYaz.at(-1), Z.M.kutVazgecti);
    assert.equal(KZ.o.attrs["aria-busy"], undefined);
  }
});

test("GX5.3 inceleme 1/7/8: dosya sınırı (413 size) Kütüphane'nin metniyle, Yeniden dene yok; genel hata samimi; arayüz nedeni yazdıysa 'kaydedilmedi' üstüne yazılmaz (TR/EN)", async () => {
  for (const EN of [false, true]) {
    const dil = EN ? "en" : "tr";
    const P = pencere({ EN, yukle: () => ({ ok: false, hata: { _s: 413, error: "size", max: 50 * 1024 * 1024 } }) });
    const K = kutKur(P);
    assert.equal(await K.ks.kaydet(K.tetik), false);
    const k = K.yer.children[0];
    assert.equal(sinifli(k, "ck-uyari__baslik")[0].textContent, P.M.kutHata);
    assert.equal(sinifli(k, "ck-uyari__metin")[0].textContent, VAR.hataMesaj({ _s: 413, error: "size", max: 50 * 1024 * 1024 }, dil), "Kütüphane'nin dosya sınırı metni aynen");
    assert.equal(bul(k, x => x.tag === "BUTTON" || x.tag === "A").length, 0, "aynı dosya yine aşar: eylem yok");
    assert.equal(DV.boyutMu({ _s: 413, error: "size" }), true); assert.equal(DV.boyutMu({ _s: 413, error: "kota_adet" }), false); assert.equal(DV.boyutMu({ _s: 0 }), false);
    const G = pencere({ EN, yukle: () => ({ ok: false, hata: { _s: 500, error: "x" } }) });
    const KG = kutKur(G);
    await KG.ks.kaydet(KG.tetik);
    assert.equal(sinifli(KG.yer.children[0], "ck-uyari__metin")[0].textContent, G.M.genel);
    assert.equal(bul(KG.yer.children[0], x => x.tag === "BUTTON")[0].textContent, G.M.yenidenDene);
    const Z = pencere({ EN });
    const KZ = kutKur(Z, { video: () => null, neden: () => "Bu tarayıcı videoyu dışa aktaramıyor." });
    assert.equal(await KZ.ks.kaydet(KZ.tetik), false);
    assert.equal(Z.D.durumYaz.includes(Z.M.kutVazgecti), false, "nedeni söyleyen cümle ezilmez");
  }
});

test("GX5.3 inceleme 6: birak() smc:kutuphane dinleyicisini hemen kaldırır (ekran değişince hazır video tutulmaz); ikinci bagla tek dinleyici", () => {
  const P = pencere();
  const K = kutKur(P);
  assert.equal((P.doc._dinle["smc:kutuphane"] || []).length, 1);
  K.ks.bagla();
  assert.equal((P.doc._dinle["smc:kutuphane"] || []).length, 1, "yeniden bağlama dinleyici biriktirmez");
  K.ks.birak();
  assert.equal((P.doc._dinle["smc:kutuphane"] || []).length, 0);
});

test("GX5.3 görünürlük: öğe yalnız Kütüphane açıkken (smcHak.kutuphane / smc-kutuphane '1'); kilitli ya da kapalıyken gizli; smc:kutuphane olayıyla güncellenir", () => {
  const A1 = pencere({ kutuphane: { acik: false, kilit: true } });
  const K1 = kutKur(A1);
  assert.equal(K1.li.hidden, true, "kilitli: gizli");
  A1.W.smcHak.kutuphane = { acik: true, kilit: false }; A1.doc.yay("smc:kutuphane", A1.W.smcHak.kutuphane);
  assert.equal(K1.li.hidden, false);
  const A2 = pencere({ kutuphane: null, oturum: { "smc-kutuphane": "1" } }); A2.W.smcHak.kutuphane = null;
  assert.equal(kutKur(A2).li.hidden, false, "son bilinen açık durum");
  const A3 = pencere({ kutuphane: null, oturum: { "smc-kutuphane": "k" } }); A3.W.smcHak.kutuphane = null;
  assert.equal(kutKur(A3).li.hidden, true);
  const A4 = pencere({ kutuphane: { acik: true } });
  const K4 = kutKur(A4);
  K4.li.parentNode.removeChild(K4.li);   // sonuç ekranından çıkıldı
  A4.doc.yay("smc:kutuphane", { acik: false });
  assert.equal((A4.doc._dinle["smc:kutuphane"] || []).length, 0, "bağlantısı kopan öğe dinleyiciyi bırakır");
});

test("dosya: satır içi stil/olay özniteliği/innerHTML yok; TR/EN anahtarları eşli, görünür metinde düz kesme yok; Kütüphane kota metni modülde yazılmaz; aivideo-editore.js aynı ?v", () => {
  const s = oku("assets/aivideo-pro-devam.js");
  assert.equal(/style\s*=\s*["']|\.style\.|innerHTML|insertAdjacentHTML|document\.write|\son[a-z]+\s*=\s*["']/.test(s), false);
  assert.deepEqual(Object.keys(DV.METIN.tr).sort(), Object.keys(DV.METIN.en).sort());
  for (const d of ["tr", "en"]) for (const [k, v] of Object.entries(DV.METIN[d])) assert.equal(v.includes("'"), false, d + "." + k);
  assert.equal(/kota_adet|kota_boyut|Kütüphane dolu|quota is full/i.test(JSON.stringify(DV.METIN)), false, "kota metni Kütüphane'den (varlik.js hataMesaj)");
  assert.ok(s.includes("V.hataMesaj(j || {}, dil)"));
  for (const h of ["ai-video.html", "en/ai-video.html"]) assert.equal(oku(h).split('<script src="/assets/aivideo-editore.js?v=f6" defer></script>').length - 1, 1, h);
  assert.ok(EDA_SRC.startsWith("/* aivideo-editore.js?v=f6 "), "Editör aktarım modülü değişmedi");
  assert.equal(/kilitliMi|viral_?bayrak|aivideo_viral/i.test(s.replace(/\/\*[^]*?\*\//g, "")), false, "Viral bayrağı / kilitliMi'ye dokunulmaz");
});

/* ---------- vpux216 (GX3.4): "Metni düzelt · Ücretsiz" ---------- */
const { proSahneVeri } = await import("./aivideo-pro-sahne.js");
const { metinSinir: sunucuSinir, metinAlan } = await import("./aivideo-pro-metin.js");
/* kayıtlı örnek proje (İkili seç): sahneler sunucunun proSahneVeri'si ile; kapanış kodu y.veri okumaz (GX0 pasif) */
function mdProje() {
  const sec = ["k1", "k2"];
  return { sema: "pro1", bicim: "ikili_sec", dil: "tr", baslik: "1–2 arası bir kutu seç", sure_ms: 12000, tohum: 3, palet: {}, karakterler: [{ id: "anlatici", ad: "Ece", rol: "", ifade: "" }],
    secenekler: sec.map((id, i) => ({ id, etiket: `Kutu ${i + 1}`, karakter: "" })),
    sahneler: [
      { id: "kapak", duzen: "kapak", sure_ms: 3000, metinler: [{ rol: "baslik", metin: "Bir kutu seç" }, { rol: "secenek", metin: "1" }, { rol: "secenek", metin: "2" }], karakterler: ["anlatici"], secenekler: [...sec], yonerge: "", seslendirme: "" },
      { id: "cevap_1", duzen: "cevap", sure_ms: 4000, metinler: [{ rol: "baslik", metin: "Kutu 1" }, { rol: "cevap", metin: "Bugün bir müşteriye teşekkür et." }], karakterler: [], secenekler: ["k1"], yonerge: "", seslendirme: "" },
      { id: "kapanis", duzen: "kapanis", sure_ms: 5000, metinler: [{ rol: "cta", metin: "Takip et" }], karakterler: [], secenekler: [], yonerge: "", seslendirme: "" },
    ], kapanis: "", aciklama: "", etiketler: [] };
}
const KOD_OKUR = "const v = y.veri || {}; ctx.fillText((v.metinler || [])[0] || '', 10, 10); (v.etiketler || []).forEach(x => x); (v.pro && v.pro.karakterler || []).forEach(k => k.ad);";
const KOD_SABIT = "ctx.fillText('Takip et', 10, 10);";
function mdL(p) {
  return p.sahneler.map(s => ({ id: s.id, duzen: s.duzen, sure: s.sure_ms / 1000, kod: s.id === "kapanis" ? KOD_SABIT : KOD_OKUR, veri: proSahneVeri(p, s.id).veri }));
}
/* sonuç kartının revize bölümü + not yeri; kaydet/önizle sahte; dar = kit ck-modal (sahte showModal/close + close olayı) */
function mdKur(P, { dar = false, kaydet, onizle, ozgun } = {}) {
  const proje = mdProje(), L0 = mdL(proje), r = { is_id: "is-md-" + Math.random().toString(36).slice(2), durum: "bitti", proje, sahneler: L0 };
  const D = { kaydet: [], onizle: [], yenile: [] };
  P.W.ck.modal = {
    ac(dlg, t) { dlg.open = true; P.D.modalAc = (P.D.modalAc || 0) + 1; P.D.modalTetik = t; const g = bul(dlg, n => n.tag === "INPUT" || n.tag === "TEXTAREA")[0]; if (g) g.focus(); },
    kapat(dlg) { dlg.open = false; (dlg._d.close || []).splice(0).forEach(fn => fn({})); },
  };
  const notYer = P.el("div", "avp-metin-not-yer"), rb = P.el("section", "avp-revize-bolum");
  P.doc.body.appendChild(rb); P.doc.body.appendChild(notYer);
  const md = P.X.duzelt(r, { L: L0, proje, ozgun, notYer, dar,
    kaydet: l => { D.kaydet.push(l); return kaydet ? kaydet(l) : Promise.resolve({ duzenlendi: true, metin_duzen: { ozgun: Object.fromEntries(l.map(x => [x.yol, 5])) } }); },
    onizle: (L2, t) => { D.onizle.push({ L2, t }); return Promise.resolve(onizle ? onizle(L2, t) : true); },
    yenile: (p2, L2, m2) => { D.yenile.push({ p2, L2, m2 }); r.proje = p2; r.sahneler = L2; const b = P.el("button", "btn yeni-tetik"); P.doc.body.appendChild(b); return b; },
  });
  if (md) rb.appendChild(md.kok);
  return { md, r, D, proje, L0, notYer, rb };
}
const girdiler = md => md.alanlar.map(o => o.g);
const yaz = (o, v) => { o.g.value = v; for (const fn of o.g._d.input || []) fn({ target: o.g }); };
const alan = (md, yol) => md.alanlar.find(o => o.a.yol === yol);

test("vpux216 saf: metinSinir sunucuyla aynı (⌈n × 1,15⌉, şema tavanı); yol okuma/yazma sunucu metinAlan ile aynı yollar", () => {
  for (const [n, max] of [[1, 120], [5, 120], [6, 120], [7, 40], [20, 120], [100, 120], [110, 120], [35, 40], [70, 80]]) assert.equal(DV.metinSinir(n, max), sunucuSinir(n, max), n + "/" + max);
  assert.equal(DV.metinSinir(6, 120), 7); assert.equal(DV.metinSinir(110, 120), 120);
  const p = mdProje();
  for (const y of ["baslik", "secenekler.1.etiket", "karakterler.0.ad", "sahneler.1.metinler.1.metin"]) assert.equal(DV.yolOku(p, y), metinAlan(y).oku(p), y);
  for (const y of ["sahneler.1.metinler.9.metin", "sahneler.1.duzen", "kod", "sahneler.x.metinler.0.metin"]) assert.equal(DV.yolOku(p, y), undefined, y);
  assert.deepEqual(DV.MD_MAX, { baslik: 80, metin: 120, etiket: 40, ad: 40, ust: 24 }, "vpux43: rol ust (saat/etiket hapı) sunucu UST_MAX");
});

test("vpux216 GX0 kodOkur: kod y.veri'den metinler/etiketler/karakterler okuyorsa açık; sabit yazılı kod pasif; kod yoksa (yedek çizim) açık", () => {
  assert.deepEqual(DV.kodOkur(KOD_OKUR), { metin: true, secenek: true, karakter: true });
  assert.deepEqual(DV.kodOkur(KOD_SABIT), { metin: false, secenek: false, karakter: false });
  assert.deepEqual(DV.kodOkur("const m = metinler[0];"), { metin: false, secenek: false, karakter: false }, "veri erişimi yoksa okumaz");
  assert.deepEqual(DV.kodOkur("const v = y.veri; v.metinler;"), { metin: true, secenek: false, karakter: false });
  assert.deepEqual(DV.kodOkur(""), { metin: true, secenek: true, karakter: true });
  assert.deepEqual(DV.kodOkur(null), { metin: true, secenek: true, karakter: true });
});

test("vpux216 metinAlanlar: video adı + sahne başına rol etiketli alanlar (tekrarlanan rol numaralı) + seçenek/karakter adları; sınır = özgün × 1,15; pasif sahne (TR/EN)", () => {
  for (const EN of [false, true]) {
    const p = mdProje(), G = DV.metinAlanlar(p, mdL(p), null, EN), M = DV.METIN[EN ? "en" : "tr"], A = DV.AD[EN ? "en" : "tr"];
    assert.deepEqual(G.map(g => g.tur), ["ad", "sahne", "sahne", "sahne", "secenek", "karakter"]);
    assert.equal(G[0].alanlar[0].yol, "baslik"); assert.equal(G[0].alanlar[0].max, DV.metinSinir(Array.from(p.baslik).length, 80));
    assert.equal(G[1].baslik, M.mdSahne.replace("{n}", 1).replace("{d}", A.duzen.kapak));
    assert.deepEqual(G[1].alanlar.map(a => a.etiket), [A.rol.baslik, A.rol.secenek + " 1", A.rol.secenek + " 2"]);
    assert.deepEqual(G[2].alanlar.map(a => [a.yol, a.etiket, a.max, a.cok]), [["sahneler.1.metinler.0.metin", A.rol.baslik, 7, false], ["sahneler.1.metinler.1.metin", A.rol.cevap, DV.metinSinir(32, 120), false]]);
    assert.equal(G[3].okunur, false, "kapanış kodu sabit yazılı");
    assert.equal(G[1].okunur && G[2].okunur, true);
    assert.deepEqual(G[4].alanlar.map(a => [a.yol, a.max]), [["secenekler.0.etiket", 7], ["secenekler.1.etiket", 7]]);
    assert.deepEqual(G[5].alanlar.map(a => a.yol), ["karakterler.0.ad"]);
    const G2 = DV.metinAlanlar(p, mdL(p), { "sahneler.1.metinler.0.metin": 20 }, EN);
    assert.equal(G2[2].alanlar[0].max, 23, "düzeltilmiş işte sınır ilk özgün uzunluktan (metin_duzen.ozgun)");
    const G3 = DV.metinAlanlar(p, mdL(p), { "sahneler.1.metinler.1.metin": 100 }, EN);
    assert.equal(G3[2].alanlar[1].cok, true, "uzun sınırlı sahne metni çok satırlı (textarea)");
  }
});

test("vpux216 uygula: düzeltilen veri sunucu proSahneVeri ile birebir (5 alan türü); kod ve öbür alanlar aynı; önizleme anı ilk değişen sahnenin ortası", () => {
  const p = mdProje(), L = mdL(p);
  const deg = { baslik: "Bir kutu seç!", "sahneler.1.metinler.1.metin": "Bugün iki müşteriye teşekkür et.", "secenekler.0.etiket": "Kutu A", "karakterler.0.ad": "Ela", "sahneler.0.metinler.0.metin": "Bir kutu seç" };
  const u = DV.uygula(p, L, deg);
  assert.equal(u.n, 4, "değişmeyen alan sayılmaz");
  const bek = JSON.parse(JSON.stringify(p));
  bek.baslik = "Bir kutu seç!"; bek.sahneler[1].metinler[1].metin = "Bugün iki müşteriye teşekkür et."; bek.secenekler[0].etiket = "Kutu A"; bek.karakterler[0].ad = "Ela";
  assert.deepEqual(u.proje, bek);
  for (const s of u.L) assert.deepEqual(s.veri, proSahneVeri(bek, s.id).veri, s.id);
  u.L.forEach((s, i) => { assert.equal(s.kod, L[i].kod); assert.equal(s.sure, L[i].sure); });
  assert.equal(p.baslik, "1–2 arası bir kutu seç", "girdi proje değişmez");
  assert.equal(DV.uygula(p, L, { "sahneler.1.metinler.1.metin": "Bugün x." }).t, 3 + 2, "cevap_1 ortası");
  assert.equal(DV.uygula(p, L, { "secenekler.1.etiket": "B" }).t, 1.5, "seçenek: onu taşıyan ilk sahne (kapak)");
  assert.equal(DV.uygula(p, L, { "sahneler.1.metinler.1.metin": "a\nb" }).L[1].veri.metinler[1], "a b", "satır sonu sunucudaki gibi boşluk");
  assert.deepEqual(DV.farklar(p, { baslik: p.baslik, "kod": "x", "sahneler.1.metinler.0.metin": "Kutu 1" }), []);
});

test("vpux216 panel (1280): 'Metni düzelt' satır içi st-acilir + 'Ücretsiz'; sahne grupları legend'lı, girdiler etiketli st-girdi, sayaç 'n / m'; pasif sahne cümlesi; amber yok (TR/EN)", () => {
  for (const EN of [false, true]) {
    const P = pencere({ EN }), K = mdKur(P), M = P.M;
    const k = K.md.kok;
    assert.equal(k.tag, "DETAILS"); assert.ok(k.className.includes("st-acilir"));
    const sm = k.children[0];
    assert.equal(sm.tag, "SUMMARY"); assert.equal(sm.textContent, M.mdAc + M.mdOzet);
    const fs = bul(k, n => n.tag === "FIELDSET");
    assert.equal(fs.length, 5, "video adı tek alan: fieldset/legend yok (etiket tekrar etmez)");
    assert.equal(bul(k, n => n.tag === "LEGEND").some(n => n.textContent === M.mdAd), false);
    const pasif = sinifli(k, "avp-metin-pasif");
    assert.equal(pasif.length, 1); assert.equal(pasif[0].textContent, M.mdPasif);
    assert.equal(K.md.alanlar.some(o => o.a.yol.startsWith("sahneler.2.")), false, "pasif sahnenin girdisi yok");
    for (const o of K.md.alanlar) {
      assert.ok(o.g.className.includes("st-girdi"));
      const lb = bul(k, n => n.tag === "LABEL" && n.htmlFor === o.g.id);
      assert.equal(lb.length, 1, o.a.yol);
      assert.ok(o.g.getAttribute("aria-describedby").includes(o.sy.id));
      assert.equal(o.sy.textContent, Array.from(o.a.deger).length + " / " + o.a.max);
    }
    assert.equal(sinifli(k, "btn-ana").length, 0, "amber yalnız İndir");
    assert.deepEqual(sinifli(k, "btn").map(b => b.textContent), [M.mdOnizle, M.mdKaydet, M.mdVazgec]);
    const o = alan(K.md, "sahneler.1.metinler.0.metin");
    yaz(o, "Kutu 12345");
    assert.equal(o.sy.textContent, "10 / 7"); assert.equal(o.sy.hasAttribute("data-asim"), true);
    assert.equal(sm.textContent, M.mdAc + M.mdOzetTaslak, "değişiklik varken özet 'Kaydedilmedi'");
  }
});

test("vpux216 Önizlemede gör: düzeltilmiş L ile önizleme kancası (veri = proSahneVeri), an = değişen sahnenin ortası; altta not + Kaydet / Düzeltmeye dön; hatalı alanda önizleme yok (TR/EN)", async () => {
  for (const EN of [false, true]) {
    const P = pencere({ EN }), K = mdKur(P), M = P.M;
    const o = alan(K.md, "sahneler.1.metinler.1.metin");
    assert.equal(await K.md.onizle(), false); assert.equal(K.D.onizle.length, 0, "değişiklik yoksa önizleme kurulmaz");
    yaz(o, "Bugün iki müşteriye teşekkür et.");
    const t0 = performance.now();
    assert.equal(await K.md.onizle(), true);
    assert.ok(performance.now() - t0 < 300);
    assert.equal(K.D.onizle.length, 1); assert.equal(K.D.onizle[0].t, 5);
    const bek = mdProje(); bek.sahneler[1].metinler[1].metin = "Bugün iki müşteriye teşekkür et.";
    assert.deepEqual(K.D.onizle[0].L2[1].veri, proSahneVeri(bek, "cevap_1").veri);
    const not = sinifli(K.notYer, "avp-metin-not");
    assert.equal(not.length, 1); assert.ok(not[0].className.includes("ck-uyari"));
    assert.equal(sinifli(not[0], "ck-uyari__metin")[0].textContent, M.mdNot);
    assert.deepEqual(sinifli(not[0], "btn").map(b => b.textContent), [M.mdKaydet, M.mdDon]);
    assert.equal(P.D.duyur.at(-1), M.mdOnizlendi);
    assert.equal(K.D.kaydet.length, 0, "önizleme kaydetmez");
    yaz(o, "");
    assert.equal(await K.md.onizle(), false);
    assert.equal(o.g.getAttribute("aria-invalid"), "true"); assert.equal(o.hp.textContent, M.mdBos); assert.equal(o.hp.hidden, false);
    assert.equal(P.doc.activeElement, o.g, "odak hatalı alanda");
    assert.equal(K.D.onizle.length, 1);
    K.md.vazgec();
    assert.equal(K.D.onizle.at(-1).L2, null, "Vazgeç önizlemeyi kayıtlı hâline döndürür");
    assert.equal(K.notYer.children.length, 0); assert.equal(o.g.value, o.a.deger);
  }
});

test("vpux216 Kaydet: yalnız değişen yollar { yol, metin } (NFC); başarıda kart yenilenir (proje + L), toast 'Metin güncellendi.' + 'Geri al' (önceki metinler aynı uçla); taslak silinir (TR/EN)", async () => {
  for (const EN of [false, true]) {
    const P = pencere({ EN }), K = mdKur(P), M = P.M;
    yaz(alan(K.md, "baslik"), "Bir kutu seç");
    yaz(alan(K.md, "secenekler.0.etiket"), "Kutu A");
    assert.equal(await K.md.kaydet(), true);
    assert.deepEqual(K.D.kaydet[0], [{ yol: "baslik", metin: "Bir kutu seç" }, { yol: "secenekler.0.etiket", metin: "Kutu A" }]);
    assert.equal(K.D.yenile.length, 1);
    assert.equal(K.D.yenile[0].p2.baslik, "Bir kutu seç");
    for (const s of K.D.yenile[0].L2) assert.deepEqual(s.veri, proSahneVeri(K.D.yenile[0].p2, s.id).veri, s.id);
    assert.deepEqual(K.D.yenile[0].m2, { ozgun: { baslik: 5, "secenekler.0.etiket": 5 } });
    const t = P.D.toast.at(-1);
    assert.equal(t.metin, M.mdTamam); assert.equal(t.tur, "basari"); assert.equal(t.eylem, M.mdGeriAl); assert.ok(t.odakGeri.className.includes("yeni-tetik"));
    await t.eylemFn();
    assert.deepEqual(K.D.kaydet[1], [{ yol: "baslik", metin: "1–2 arası bir kutu seç" }, { yol: "secenekler.0.etiket", metin: "Kutu 1" }]);
    assert.equal(K.D.yenile[1].p2.baslik, "1–2 arası bir kutu seç");
    assert.equal(P.D.duyur.at(-1), M.mdGeriAlindi);
    assert.equal(await K.md.kaydet(), false, "değişiklik yokken istek yok");
    assert.equal(K.D.kaydet.length, 2);
    const nfd = "Kutu C\u0327";   // "Kutu Ç" ayrışık
    const K2 = mdKur(pencere({ EN }));
    yaz(alan(K2.md, "secenekler.1.etiket"), nfd);
    await K2.md.kaydet();
    assert.equal(K2.D.kaydet[0][0].metin, "Kutu Ç");
  }
});

test("vpux216 sunucu reddi: bağlantı/kod/biçim kuralı ilgili alanın altında insan diliyle (sahne düzeyi kural ilk değişen alana); ağ hatası formun altında ck-durum + Yeniden dene; uzunluk yerelde (TR/EN)", async () => {
  for (const EN of [false, true]) {
    const red = ek => Promise.reject(Object.assign(new Error("x"), { kod: "bad_input", http: 400, ek }));
    let sira = [];
    const P = pencere({ EN }), M = P.M;
    const K = mdKur(P, { kaydet: () => sira.shift()() });
    const o = alan(K.md, "sahneler.1.metinler.1.metin");
    yaz(o, "Bak: x.co");
    sira = [() => red({ field: "metin", yol: "sahneler.1.metinler.1.metin", kod: "baglanti" })];
    assert.equal(await K.md.kaydet(), false);
    assert.equal(o.hp.textContent, M.mdBaglanti); assert.equal(o.g.getAttribute("aria-invalid"), "true"); assert.equal(P.doc.activeElement, o.g);
    assert.ok(o.g.getAttribute("aria-describedby").includes(o.hp.id));
    yaz(o, "Bak: <b>");
    sira = [() => red({ field: "metin", yol: "sahneler.1", kod: "sonraki_video_cta" })];
    await K.md.kaydet();
    assert.equal(o.hp.textContent, M.mdSonraki, "sahne düzeyi kural değişen alana yazılır");
    for (const [kod, m] of [["kod", M.mdKod], ["etiket", M.mdKod], ["kontrol", M.mdKontrol], ["burc_isaret", M.mdBurc], ["bos", M.mdBos], ["bilinmez", M.mdKural]]) assert.equal(DV.hataKod(kod, 7, M), m, kod);
    assert.equal(DV.hataKod("uzun", 7, M), M.mdUzun.replace("{m}", 7));
    sira = [() => Promise.reject(Object.assign(new Error("ag"), { kod: "ag", http: 0 }))];
    yaz(o, "Bugün bir müşteriyi ara.");
    assert.equal(o.hp.hidden, true, "yazınca hata kalkar");
    await K.md.kaydet();
    const kutu = sinifli(K.md.kok, "avp-metin-hata");
    assert.equal(kutu.length, 1);
    assert.equal(P.D.durumlar.at(-1).tur, "hata"); assert.equal(P.D.durumlar.at(-1).m.baslik, M.mdHata); assert.equal(P.D.durumlar.at(-1).m.metin, M.ag);
    assert.equal(P.D.durumlar.at(-1).eylem[0].x, M.yenidenDene);
    sira = [() => Promise.resolve({ duzenlendi: true, metin_duzen: { ozgun: {} } })];
    P.D.durumlar.at(-1).eylem[0].fn();
    await bekle();
    assert.equal(K.D.kaydet.length, 4); assert.equal(K.D.yenile.length, 1);
    const K3 = mdKur(pencere({ EN }));
    yaz(alan(K3.md, "sahneler.1.metinler.0.metin"), "Kutu 12345");
    assert.equal(await K3.md.kaydet(), false); assert.equal(K3.D.kaydet.length, 0, "sınır aşımı sunucuya gitmez");
    assert.equal(alan(K3.md, "sahneler.1.metinler.0.metin").hp.textContent, DV.METIN[EN ? "en" : "tr"].mdUzun.replace("{m}", 7));
  }
});

test("vpux216 dar (≤860): satır düğmesi (btn-cizgi, aria-haspopup=dialog) kit ck-modal açar (alttan sayfa); Önizlemede gör sayfayı kapatır, odak nottaki cümlede; reddedilince sayfa yeniden açılır; taslak kart yenilense de kalır (TR/EN)", async () => {
  for (const EN of [false, true]) {
    const P = pencere({ EN }), M = P.M;
    let red = false;
    const K = mdKur(P, { dar: true, kaydet: () => (red ? Promise.reject(Object.assign(new Error("x"), { kod: "bad_input", http: 400, ek: { field: "metin", yol: "baslik", kod: "kod" } })) : Promise.resolve({ duzenlendi: true, metin_duzen: { ozgun: {} } })) });
    const k = K.md.kok, tet = K.md.tetik;
    assert.equal(tet.tag, "BUTTON"); assert.ok(tet.className.includes("btn-cizgi")); assert.equal(tet.getAttribute("aria-haspopup"), "dialog");
    assert.equal(tet.textContent, M.mdAc + M.mdOzet);
    const dlg = bul(k, n => n.tag === "DIALOG")[0];
    assert.ok(dlg.className.includes("ck-modal") && dlg.className.includes("avp-metin-dlg"));
    assert.ok(sinifli(dlg, "ck-modal__bas").length && sinifli(dlg, "ck-modal__govde").length && sinifli(dlg, "ck-modal__ayak").length);
    assert.equal(dlg.getAttribute("data-ck-disari-kapat"), "hayir", "zemin tıklaması yazılanı kaybettirmez");
    assert.deepEqual(sinifli(sinifli(dlg, "ck-modal__ayak")[0], "btn").map(b => b.textContent), [M.mdVazgec, M.mdOnizle, M.mdKaydet]);
    tet.click();
    assert.equal(dlg.open, true); assert.equal(P.D.modalTetik, tet); assert.equal(P.doc.activeElement, girdiler(K.md)[0]);
    yaz(alan(K.md, "baslik"), "Yeni ad");
    await K.md.onizle();
    assert.equal(dlg.open, false);
    assert.equal(P.doc.activeElement, sinifli(K.notYer, "ck-uyari__metin")[0], "odak önizlemenin altındaki notta");
    red = true;
    await K.md.kaydet();
    assert.equal(dlg.open, true, "ret sayfayı yeniden açar");
    assert.equal(alan(K.md, "baslik").hp.textContent, M.mdKod);
    /* kart yeniden kurulur (ör. sürüm geçişi): yazılan taslak iş başına bellekte */
    const md2 = P.X.duzelt(K.r, { L: K.L0, proje: K.proje, notYer: K.notYer, dar: true, kaydet: () => Promise.resolve({}), onizle: () => Promise.resolve(true), yenile: () => null });
    assert.equal(alan(md2, "baslik").g.value, "Yeni ad");
    assert.equal(sinifli(K.notYer, "avp-metin-not").length, 1, "önizlenen taslağın notu da geri gelir");
    md2.birak(); K.md.birak();
  }
});

test("vpux216 kapsam: düzenlenecek alan yoksa (proje yok, is_id yok, hepsi pasif) satır yok; dosya ve kurallar (satır içi stil yok, amber yok, revize/ücret metnine dokunulmaz)", () => {
  const P = pencere({});
  assert.equal(P.X.duzelt({ is_id: "a" }, { L: [], proje: null }), null);
  assert.equal(P.X.duzelt({}, { L: mdL(mdProje()), proje: mdProje() }), null);
  const p = mdProje(), L = mdL(p).map(s => Object.assign({}, s, { kod: KOD_SABIT }));
  const g = P.X.duzelt({ is_id: "b" }, { L, proje: p, notYer: P.el("div"), kaydet() {}, onizle() {}, yenile() {} });
  assert.ok(g, "video adı her zaman düzenlenir (Projeler ve paylaşım)");
  assert.deepEqual(g.alanlar.map(o => o.a.yol), ["baslik"]);
  const s = oku("assets/aivideo-pro-devam.js");
  assert.equal(/btn-ana/.test(s.slice(s.indexOf("vpux216 (GX3.4): Metni düzelt ----------"))), false);
  assert.equal(/kredi|credit|₺|\$/.test(JSON.stringify(Object.fromEntries(Object.entries(DV.METIN.tr).filter(([k]) => k.startsWith("md"))))), false, "ücret metni yok (ücretsiz)");
  assert.deepEqual(Object.keys(DV.AD.tr.rol), ["baslik", "alt", "balon", "secenek", "cevap", "gelen", "giden", "cta", "not", "ust"]);   // vpux42: ust (sunucu vpux41)
  assert.deepEqual(Object.keys(DV.AD.tr.rol), Object.keys(DV.AD.en.rol)); assert.deepEqual(Object.keys(DV.AD.tr.duzen), Object.keys(DV.AD.en.duzen));
});

test("vpux216 inceleme 1/2/5/6: kayıt sürerken alanlar salt okunur, Önizle/Değişiklikleri at/nottaki düğmeler pasif (Kaydet meşgul); kart gönderilen metinle kurulur; yeni kayıt önceki Geri al toast'unu kapatır; Geri al açık taslağı silmez (TR/EN)", async () => {
  for (const EN of [false, true]) {
    const P = pencere({ EN }), M = P.M;
    let coz;
    const kapanan = [];
    P.W.ck.toast = o => { P.D.toast.push(o); const t = { kapat() { kapanan.push(o); } }; return t; };
    const K = mdKur(P, { kaydet: l => new Promise(r => { coz = () => r({ duzenlendi: true, metin_duzen: { ozgun: Object.fromEntries(l.map(x => [x.yol, 5])) } }); }) });
    const b = alan(K.md, "baslik");
    yaz(b, "Bir: kaydedilen metin");
    await K.md.onizle();   // not açık: nottaki düğmeler de meşgul/pasif olmalı
    const p = K.md.kaydet();
    await bekle();
    assert.ok(K.md.alanlar.every(o => o.g.readOnly === true), "kayıt sürerken alanlar salt okunur " + EN);
    const btn = sinifli(K.rb, "btn"), nb = sinifli(K.notYer, "btn");
    const kyB = btn.find(x => x.className.includes("avp-metin-kaydet")), onB = btn.find(x => x.className.includes("avp-metin-onizle")), vzB = btn.find(x => x.className.includes("avp-metin-vazgec"));
    assert.equal(kyB.getAttribute("aria-busy"), "true");
    for (const x of [onB, vzB, nb[1]]) { assert.equal(x.getAttribute("aria-disabled"), "true"); assert.equal(x.getAttribute("aria-busy"), null); }
    assert.equal(nb[0].getAttribute("aria-busy"), "true", "nottaki Kaydet de meşgul");
    yaz(b, "Iki: kayıt sürerken yazılan");   // readOnly'yi atlatan betik/eklenti: kart yine gönderilenle kurulur
    K.md.vazgec();
    assert.equal(K.D.onizle.filter(x => x.L2 === null).length, 0, "kayıt sürerken Değişiklikleri at çalışmaz");
    const n0 = K.D.onizle.length;
    await K.md.onizle();
    assert.equal(K.D.onizle.length, n0, "kayıt sürerken önizleme yok");
    coz(); assert.equal(await p, true);
    assert.equal(K.D.kaydet[0][0].metin, "Bir: kaydedilen metin");
    assert.equal(K.D.yenile.at(-1).p2.baslik, "Bir: kaydedilen metin", "kart sunucuya gidenle kurulur " + EN);
    assert.ok(K.md.alanlar.every(o => o.g.readOnly === false), "kayıt bitince salt okunur kalkar");
    /* ikinci kayıt (kart yeniden kuruldu: yeni panel aynı iş kimliğiyle) → önceki Geri al toast'u kapanır */
    const md2 = P.X.duzelt(K.r, { L: K.r.sahneler, proje: K.r.proje, notYer: K.notYer, kaydet: l => { K.D.kaydet.push(l); return Promise.resolve({ duzenlendi: true }); },
      onizle: () => Promise.resolve(true), yenile: (p2, L2) => { K.r.proje = p2; K.r.sahneler = L2; return P.el("button", "btn"); } });
    yaz(alan(md2, "secenekler.0.etiket"), "Kutu A");
    assert.equal(await md2.kaydet(), true);
    assert.equal(kapanan.length, 1, "önceki Geri al toast'u kapandı " + EN);
    assert.equal(kapanan[0].metin, M.mdTamam);
    /* Geri al sırasında yeni panelde yazılmış taslak kalır */
    const md3 = P.X.duzelt(K.r, { L: K.r.sahneler, proje: K.r.proje, notYer: K.notYer, kaydet: l => { K.D.kaydet.push(l); return Promise.resolve({}); },
      onizle: () => Promise.resolve(true), yenile: (p2, L2) => { K.r.proje = p2; K.r.sahneler = L2; return P.el("button", "btn"); } });
    yaz(alan(md3, "karakterler.0.ad"), "Deniz");
    await P.D.toast.at(-1).eylemFn();
    const md4 = P.X.duzelt(K.r, { L: K.r.sahneler, proje: K.r.proje, notYer: K.notYer, kaydet: () => Promise.resolve({}), onizle: () => Promise.resolve(true), yenile: () => null });
    assert.equal(alan(md4, "karakterler.0.ad").g.value, "Deniz", "açık taslak Geri al ile silinmez " + EN);
  }
});

test("vpux216 inceleme 4/7/12: aynı yazı birden çok alanda → her alanda 'şurada da geçiyor' yardımı (aria-describedby); tek harfli işaretler sayılmaz; seçenek adı etiketi yerini söyler; satır sonlu metin textarea; TR 'Değişiklikleri at' (TR/EN)", () => {
  for (const EN of [false, true]) {
    const P = pencere({ EN }), M = P.M, K = mdKur(P);
    const sb = alan(K.md, "sahneler.1.metinler.0.metin"), se = alan(K.md, "secenekler.0.etiket");
    assert.deepEqual(sb.a.esler, [M.mdSecenek.replace("{n}", "1")]);
    assert.deepEqual(se.a.esler, [M.mdSahneKisa.replace("{n}", "2") + " · " + DV.AD[EN ? "en" : "tr"].rol.baslik]);
    const yd = sinifli(K.rb, "avp-metin-ayni");
    assert.equal(yd.length, 2);
    assert.ok(se.g.getAttribute("aria-describedby").split(" ").includes(bul(K.rb, n => n.textContent === M.mdAyni.replace("{l}", se.a.esler[0]) && n.tag === "P")[0].id));
    assert.deepEqual(alan(K.md, "sahneler.0.metinler.1.metin").a.esler, [], "tek harfli işaret yardım almaz");
    const pj = mdProje();
    pj.sahneler[1].metinler[1].metin = "Bugün\nteşekkür et";
    pj.sahneler[1].metinler[0].metin = "Kısa\nbaşlık";
    const G = DV.metinAlanlar(pj, mdL(pj), null, EN);
    const a = G.flatMap(g => g.alanlar).find(x => x.yol === "sahneler.1.metinler.0.metin");
    assert.ok(a.max <= 40 && a.cok, "satır sonlu kısa metin de textarea " + EN);
  }
  assert.equal(DV.METIN.tr.mdVazgec, "Değişiklikleri at");
  assert.equal(DV.METIN.en.mdVazgec, "Discard changes");
});

test("vpux33 DV: Metni düzelt'te konu biçiminin madde sahneleri sırayla numaralı ('Sahne 3 · Madde 1' / 'Scene 3 · Point 1'); kapak, sorun ve kapanış numarasız; öteki biçimlerde numara yok (TR/EN)", () => {
  const sh = (id, duzen, metin) => ({ id, duzen, sure_ms: 4000, metinler: [{ rol: "baslik", metin }, { rol: "alt", metin: metin + " alt" }], karakterler: [], secenekler: [], yonerge: "", seslendirme: "" });
  const p = Object.assign(mdProje(), { bicim: "konu", baslik: "Satış ekibinin pazartesi hataları", karakterler: [], secenekler: [],
    sahneler: [sh("kapak", "kapak", "Pazartesi"), sh("sorun", "metin", "Toplantı uzuyor"), sh("m1", "madde", "Gündemsiz başlamak"), sh("m2", "madde", "Herkesi çağırmak"), sh("m3", "madde", "Kararı yazmamak"), sh("kapanis", "kapanis", "Takip et")] });
  for (const EN of [false, true]) {
    const M = DV.METIN[EN ? "en" : "tr"], A = DV.AD[EN ? "en" : "tr"];
    const G = DV.metinAlanlar(p, mdL(p), null, EN).filter(g => g.tur === "sahne");
    assert.deepEqual(G.map(g => g.baslik), [
      M.mdSahne.replace("{n}", 1).replace("{d}", A.duzen.kapak), M.mdSahne.replace("{n}", 2).replace("{d}", A.duzen.metin),
      ...[1, 2, 3].map(i => M.mdSahne.replace("{n}", i + 2).replace("{d}", A.duzen.madde + " " + i)), M.mdSahne.replace("{n}", 6).replace("{d}", A.duzen.kapanis)]);
    assert.equal(G[2].baslik, EN ? "Scene 3 · Point 1" : "Sahne 3 · Madde 1");
    const o = Object.assign(mdProje(), { sahneler: mdProje().sahneler.map(x => Object.assign({}, x, { duzen: x.id === "cevap_1" ? "madde" : x.duzen })) });
    assert.ok(!/\d$/.test(DV.metinAlanlar(o, mdL(o), null, EN).filter(g => g.tur === "sahne")[1].baslik), "konu dışı biçimde madde numarasız " + EN);
  }
});

test("vpux31a DV: madde düzeninin adı (TR 'Madde', EN 'Point'); düzen anahtarları TR/EN eş", () => {
  assert.equal(DV.AD.tr.duzen.madde, "Madde");
  assert.equal(DV.AD.en.duzen.madde, "Point");
  assert.deepEqual(Object.keys(DV.AD.tr.duzen), Object.keys(DV.AD.en.duzen));
});

test("vpux42 DV: Metni düzelt'te gün akışı projesinin an sahneleri sırayla numaralı ('Sahne 2 · An 1' / 'Scene 2 · Moment 1'), madde ve an birlikte sayılır (sunucu proSahneVeri no); rol ust 'Saat ya da etiket' / 'Time or label'; ham ad yok; öteki biçimlerde numara yok; sunucunun her rol ve düzeninin adı var (TR/EN)", async () => {
  const sh = (id, duzen, ...m) => ({ id, duzen, sure_ms: 4000, metinler: m.map(([rol, metin]) => ({ rol, metin })), karakterler: [], secenekler: [], yonerge: "", seslendirme: "" });
  const p = Object.assign(mdProje(), { bicim: "konu", yapi: "gun_akisi", baslik: "Bir day traderın günü", karakterler: [], secenekler: [],
    sahneler: [sh("kapak", "kapak", ["baslik", "Bir günü"]), sh("a1", "an", ["ust", "06:30"], ["baslik", "Haberler"]), sh("a2", "an", ["ust", "12:30"], ["baslik", "Öğle"], ["alt", "Risk"]),
      sh("a3", "an", ["ust", "18:30"], ["baslik", "Notlar"]), sh("kapanis", "kapanis", ["cta", "Takip et"])] });
  for (const EN of [false, true]) {
    const M = DV.METIN[EN ? "en" : "tr"], A = DV.AD[EN ? "en" : "tr"];
    const G = DV.metinAlanlar(p, mdL(p), null, EN).filter(g => g.tur === "sahne");
    assert.deepEqual(G.map(g => g.baslik), [M.mdSahne.replace("{n}", 1).replace("{d}", A.duzen.kapak),
      ...[1, 2, 3].map(i => M.mdSahne.replace("{n}", i + 1).replace("{d}", A.duzen.an + " " + i)), M.mdSahne.replace("{n}", 5).replace("{d}", A.duzen.kapanis)]);
    assert.equal(G[1].baslik, EN ? "Scene 2 · Moment 1" : "Sahne 2 · An 1");
    assert.deepEqual(G[2].alanlar.map(a => a.etiket), [A.rol.ust, A.rol.baslik, A.rol.alt]);
    assert.equal(A.rol.ust, EN ? "Time or label" : "Saat ya da etiket");
    assert.equal(G.some(g => /\b(?:an|ust)\b/.test(g.baslik) && !/ An \d/.test(g.baslik)), false, "ham ad yok " + EN);
    const k = Object.assign(mdProje(), { sahneler: mdProje().sahneler.map(x => Object.assign({}, x, { duzen: x.id === "cevap_1" ? "an" : x.duzen })) });
    assert.ok(!/\d$/.test(DV.metinAlanlar(k, mdL(k), null, EN).filter(g => g.tur === "sahne")[1].baslik), "konu dışı biçimde an numarasız " + EN);
    // karışık: madde ve an birlikte sayılır
    const q = Object.assign({}, p, { sahneler: [p.sahneler[0], Object.assign({}, p.sahneler[1], { duzen: "madde" }), p.sahneler[2], p.sahneler[4]] });
    assert.deepEqual(DV.metinAlanlar(q, mdL(q), null, EN).filter(g => g.tur === "sahne").slice(1, 3).map(g => g.baslik),
      [M.mdSahne.replace("{n}", 2).replace("{d}", A.duzen.madde + " 1"), M.mdSahne.replace("{n}", 3).replace("{d}", A.duzen.an + " 2")]);
  }
  assert.deepEqual(Object.keys(DV.AD.tr.rol).sort(), Object.keys(DV.AD.en.rol).sort());
  assert.deepEqual(Object.keys(DV.AD.tr.duzen).sort(), Object.keys(DV.AD.en.duzen).sort());
  const { PRO_METIN_ROL, PRO_DUZEN } = await import("./aivideo-pro-sema.js");
  for (const r of PRO_METIN_ROL) assert.ok(DV.AD.tr.rol[r] && DV.AD.en.rol[r], "sunucu rolünün adı var: " + r);
  for (const d of PRO_DUZEN) assert.ok(DV.AD.tr.duzen[d] && DV.AD.en.duzen[d], "sunucu düzeninin adı var: " + d);
});
