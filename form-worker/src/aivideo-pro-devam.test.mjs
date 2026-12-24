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
  for (const h of ["ai-video.html", "en/ai-video.html"]) assert.equal(oku(h).split('<script src="/assets/aivideo-editore.js?v=f5" defer></script>').length - 1, 1, h);
  assert.ok(EDA_SRC.startsWith("/* aivideo-editore.js?v=f5 "), "Editör aktarım modülü değişmedi");
  assert.equal(/kilitliMi|viral_?bayrak|aivideo_viral/i.test(s.replace(/\/\*[^]*?\*\//g, "")), false, "Viral bayrağı / kilitliMi'ye dokunulmaz");
});
