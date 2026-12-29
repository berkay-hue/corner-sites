// node --test src/smc-kutuphane-ktux10.test.mjs — Kütüphane ktux10 (28.12): önizleme ve Düzenle diyalogları. Yalnız istemci
// (varlik-sayfa.js f37, varlik.css f32, VCSS eşi aivideo-klip-arayuz.js f31; kutuphane.html / en/library.html diyalog iskeleti + ?v,
// ai-video TR+EN yalnız ?v); sunucu, varlik.js (V), imzalı video yolu (videoKoru), kabuk diyalog kuralları ve hak/kota/ödeme/yasal metinler değişmez.
// 1 UX-2 iskelet: başlık satırı (ad h2 + meta + pasif yayın nedeni + ×), alt satır İndir (diyalog birincili) · Düzenle · Kapat, önceki/sonraki
//   ikon düğmeleri · 2 UX-2 C: dış dialog ≥861 min(64rem, 100% − s6) (inceleme: 769–860 kabuk levhası), #vk-oniz-govde ortalı zemin (ölü .vk-oniz__govde kalktı), medya
//   min(70vh, 40rem) + yer tutma · 3 UX-2 gezinme: görünen listede yalnız önizlenebilenler, döngü yok, uçta aria-disabled, ←/→ · 4 UX-2
//   başlık: meta (metaYaz) + pasif yayın nedeni · 5 UX-2 yükleme: medya baştan yer tutar, hata + Yeniden dene, odak · 6 İndir/Düzenle tek
//   dokunuş, kapanışta odak · 7 UX-7 diyalog birincili (Ayarlar kalıbı) + ≤560 alttan levha · 8 korunan metinler/işlevler · 9 ?v zinciri
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import vm from "node:vm";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const SAYFA = oku("assets/varlik-sayfa.js");
const KOD = SAYFA.replace(/\/\*[\s\S]*?\*\//g, "");
const CSS_HAM = oku("assets/varlik.css");
const CSS = CSS_HAM.replace(/\/\*[\s\S]*?\*\//g, "");
const H = { tr: oku("kutuphane.html"), en: oku("en/library.html") };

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
const dlg = (h, id) => { const m = h.match(new RegExp(`<dialog[^>]*id="${id}"[\\s\\S]*?</dialog>`)); assert.ok(m, id); return m[0]; };
const hsh = (s) => createHash("sha256").update(s).digest("hex").slice(0, 16);

/* ---------- küçük DOM ---------- */
function dom() {
  const KOK = { cocuk: [], ust: null };
  const D = { aktif: null, KOK };
  function dugum(tag) {
    const o = { tagName: String(tag).toUpperCase(), cocuk: [], ust: null, ozn: {}, sinif: new Set(), _t: "", odak: 0, dinle: {},
      classList: { add: (...k) => k.forEach((x) => o.sinif.add(x)), remove: (...k) => k.forEach((x) => o.sinif.delete(x)), contains: (k) => o.sinif.has(k), toggle(k, on) { if (on) o.sinif.add(k); else o.sinif.delete(k); } },
      setAttribute(k, v) { o.ozn[k] = String(v); }, getAttribute(k) { return k in o.ozn ? o.ozn[k] : null; }, removeAttribute(k) { delete o.ozn[k]; }, hasAttribute(k) { return k in o.ozn; },
      appendChild(x) { if (x.ust) x.remove(); x.ust = o; o.cocuk.push(x); return x; },
      remove() { if (o.ust) { o.ust.cocuk = o.ust.cocuk.filter((c) => c !== o); o.ust = null; } },
      contains(x) { for (let y = x; y; y = y.ust) if (y === o) return true; return false; },
      focus() { D.aktif = o; o.odak++; },
      addEventListener(t, f) { (o.dinle[t] ||= []).push(f); }, tikla() { (o.dinle.click || []).forEach((f) => f({})); } };
    Object.defineProperty(o, "className", { get() { return [...o.sinif].join(" "); }, set(v) { o.sinif = new Set(String(v).split(/\s+/).filter(Boolean)); } });
    Object.defineProperty(o, "textContent", { get() { return o._t + o.cocuk.map((c) => c.textContent).join(""); }, set(v) { o.cocuk.forEach((c) => { c.ust = null; }); o.cocuk = []; o._t = String(v); } });
    Object.defineProperty(o, "hidden", { get() { return "hidden" in o.ozn; }, set(v) { if (v) o.ozn.hidden = ""; else delete o.ozn.hidden; } });
    Object.defineProperty(o, "isConnected", { get() { let y = o; while (y.ust) y = y.ust; return y === KOK; } });
    return o;
  }
  D.dugum = dugum;
  D.bagla = (x) => { x.ust = KOK; KOK.cocuk.push(x); return x; };
  D.el = (tag, cls, txt, ozn) => { const o = dugum(tag); if (cls) o.className = cls; if (txt != null) o.textContent = txt; if (ozn) for (const k of Object.keys(ozn)) o.setAttribute(k, ozn[k]); return o; };
  D.d = { get activeElement() { return D.aktif; } };
  return D;
}
const ara = (o, f) => { const r = []; (function g(x) { if (f(x)) r.push(x); (x.cocuk || []).forEach(g); })(o); return r; };
const bekle = () => new Promise((r) => setImmediate(r));

const GORSEL = { id: "7", tur: "gorsel", mime: "image/png", boyut: 2400000, ad: "Ürün kapağı.png", etiket: "", en: 1080, boy: 1350, durum: "hazir" };
const VIDEO = { id: "8", tur: "video", mime: "video/mp4", boyut: 18000000, ad: "Tanıtım.mp4", etiket: "", en: 640, boy: 360, sure: 15, durum: "hazir" };

/* ---------- 1 iskelet ---------- */
test("1 HTML TR/EN: önizleme başlık satırı (h2 + meta + gizli yayın nedeni + × data-kapat), alt satır İndir btn-ana · Düzenle (kt2ux7: tek kapatma ×), önceki/sonraki medyanın kenarında; Düzenle başlığında ×", () => {
  const A = { tr: ["Kapat", "İndir", "Düzenle", "Önceki dosya", "Sonraki dosya", "Önizleme", "Dosyayı düzenle", "Kaydet", "Vazgeç"],
    en: ["Close", "Download", "Edit", "Previous file", "Next file", "Preview", "Edit file", "Save", "Cancel"] };
  for (const dil of ["tr", "en"]) {
    const [kapat, indir, duz, once, sonra, onizB, duzB, kaydet, vazgec] = A[dil];
    const o = dlg(H[dil], "dlg-vk-oniz");
    assert.ok(o.startsWith('<dialog class="dlg-k vk-oniz-dlg" id="dlg-vk-oniz" aria-labelledby="vk-oniz-b" aria-describedby="vk-oniz-sira vk-oniz-meta vk-oniz-yayin">'), dil);
    for (const s of [
      '<div class="vk-dlg-bas">', '<div class="vk-dlg-bas__metin">',
      `<h2 class="dlg-baslik" id="vk-oniz-b" tabindex="-1">${onizB}</h2>`,
      '<p class="vk-meta"><span id="vk-oniz-sira"></span><span id="vk-oniz-meta"></span></p>', '<p class="vk-meta" id="vk-oniz-yayin" hidden></p>',
      `<button type="button" class="btn btn-hafif vk-dlg-x" data-kapat aria-label="${kapat}"><svg class="ikon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`,
      '<div class="vk-oniz-sahne" id="vk-oniz-sahne">', '<div class="vk-oniz" id="vk-oniz-govde"></div>', '<p class="vk-oniz-not" id="vk-oniz-not" hidden></p>', '<p class="ck-gizli" id="vk-oniz-duyuru" aria-live="polite"></p>',
      '<div class="dlg-alt vk-oniz-alt">',
      `<button type="button" class="btn btn-ana" id="vk-oniz-indir">${indir}</button>`,
      `<button type="button" class="btn btn-cizgi" id="vk-oniz-duz">${duz}</button>`,
      '<div class="vk-oniz-gez" id="vk-oniz-gez">',
      `<button type="button" class="btn btn-cizgi vk-oniz-gec" id="vk-oniz-onceki" aria-label="${once}" aria-keyshortcuts="ArrowLeft">`,
      `<button type="button" class="btn btn-cizgi vk-oniz-gec" id="vk-oniz-sonraki" aria-label="${sonra}" aria-keyshortcuts="ArrowRight">`]) assert.ok(o.includes(s), dil + ": " + s);
    /* sıra: başlık, gövde, gezinme, alt satır (Tab sırası görünen sırayla aynı); kapatma yalnız × */
    const sira = ['id="vk-oniz-b"', 'id="vk-oniz-sira"', 'id="vk-oniz-meta"', 'vk-dlg-x', 'id="vk-oniz-govde"', 'id="vk-oniz-onceki"', 'id="vk-oniz-sonraki"', 'id="vk-oniz-indir"', 'id="vk-oniz-duz"'].map((s) => o.indexOf(s));
    assert.deepEqual([...sira].sort((a, b) => a - b), sira, dil + " sıra");
    assert.equal((o.match(/data-kapat/g) || []).length, 1, dil + " tek kapatma");
    /* ilk [data-kapat] başlıktaki × (kabuk dlgAc açılışta ona odaklanır) */
    assert.ok(o.indexOf("data-kapat") === o.indexOf('vk-dlg-x" data-kapat') + 'vk-dlg-x" '.length, dil);
    assert.equal((o.match(/btn-ana/g) || []).length, 1, dil + " tek birincil");
    const d = dlg(H[dil], "dlg-vk-duz");
    assert.ok(d.includes(`<div class="vk-dlg-bas">\n      <h2 class="dlg-baslik" id="vk-duz-b" tabindex="-1">${duzB}</h2>\n      <button type="button" class="btn btn-hafif vk-dlg-x" data-kapat aria-label="${kapat}">`), dil + " Düzenle ×");
    assert.ok(d.indexOf(`>${kaydet}</button>`) < d.indexOf(`>${vazgec}</button>`), dil + " Kaydet üstte/önde");
    assert.ok(!/style=/.test(o + d), dil + " satır içi stil yok");
  }
  /* TR ve EN iskeleti aynı (yalnız metinler farklı) */
  const iskelet = (h) => (dlg(h, "dlg-vk-oniz") + dlg(h, "dlg-vk-duz")).replace(/>[^<]*</g, "><").replace(/aria-label="[^"]*"/g, "").replace(/placeholder="[^"]*"/g, "");
  assert.equal(iskelet(H.tr), iskelet(H.en));
  /* silme diyaloğu değişmedi */
  assert.ok(dlg(H.tr, "dlg-vk-sil").includes('<h2 class="dlg-baslik" id="vk-sil-b" tabindex="-1">Silinsin mi?</h2>'));
});

/* ---------- 2 C: genişlik, gövde, medya ---------- */
test("2 CSS: dış dialog ≥861 min(64rem, 100% − s6) (≤860 kabuk levhası ortalı kalır); #vk-oniz-govde ortalı zemin, sütunda küçülmez; ölü kurallar kalktı; medya min(70vh, 40rem) + yer tutma (contain, gizli bekleme)", () => {
  assert.ok(CSS.includes("@media (min-width:769px){#vk-oniz-govde{min-block-size:min(70vh,40rem)}}"));
  /* inceleme 2: 769–860'ta kabuğun ≤860 levhası (margin:auto 0 0) genişliği 100% ister; daha özgül genişlik kuralı orada levhayı sola yaslıyordu */
  assert.ok(CSS.includes("@media (min-width:861px){dialog.vk-oniz-dlg{width:min(64rem,calc(100% - var(--s6)))}}"));
  assert.equal(CSS.split("dialog.vk-oniz-dlg{width:").length - 1, 1, "genişlik kuralı tek, yalnız ≥861");
  /* inceleme 1: gövde flex-shrink 0 — kısa ekranda .dlg sütununda min-block-size'a kadar küçülüp medyayı kırpmaz, levha kaydırır */
  assert.ok(CSS.includes("#vk-oniz-govde{display:grid;place-items:center;flex-shrink:0;min-width:0;min-block-size:16rem;border-radius:var(--ck-r-md);background:var(--yuzey-2);overflow:hidden}"));
  /* sabit yükseklik kuralı taban kuraldan SONRA (aynı özgüllük) */
  assert.ok(CSS.indexOf("#vk-oniz-govde{display:grid") < CSS.indexOf("#vk-oniz-govde{min-block-size:min(70vh,40rem)}"));
  assert.ok(!CSS.includes(".vk-oniz-dlg .sheet") && !CSS.includes(".vk-oniz__govde"), "ölü kurallar yok");
  assert.ok(CSS.includes("#vk-oniz-govde>*{grid-area:1/1}"));
  assert.ok(CSS.includes(".vk-oniz__medya{display:block;max-width:100%;max-height:min(70vh,40rem);height:auto;object-fit:contain;border-radius:var(--ck-r-md);background:var(--yuzey-2)}"));
  assert.ok(CSS.includes(".vk-oniz__medya--bekle{visibility:hidden}"));
  assert.ok(CSS.includes(".vk-dlg-bas{display:flex;align-items:flex-start;justify-content:space-between;gap:var(--s3);min-width:0}"));
  assert.ok(CSS.includes(".vk-dlg-bas .dlg-baslik{margin:0;overflow-wrap:anywhere}"), "uzun ad kırılır");
  assert.ok(CSS.includes(".vk-dlg-x{flex:none;min-width:var(--kontrol);padding-inline:0}"));
  assert.ok(CSS.includes('#dlg-vk-oniz .vk-oniz-gec[aria-disabled="true"]{border-style:dashed;background:var(--surface);color:var(--ink2)}'));
  assert.ok(CSS.includes(".vk-oniz-gez[hidden]{display:none}"));
  /* kabuk dosyaları değişmedi: kurallar yalnız C'de, Kütüphane öğelerine/kapsamına bağlı */
  for (const s of CSS.match(/[^{}]+\{/g).filter((s) => /vk-oniz|vk-dlg|dlg-vk-/.test(s))) assert.ok(/vk-|kutuphane/.test(s), s);
});

/* ---------- 3 gezinme ---------- */
function gezKur(liste) {
  const ctx = vm.createContext({ S: {}, gorunen: () => liste, str: (x) => (x == null ? "" : String(x)) });
  vm.runInContext([kes(KOD, "function onizlenir("), kes(KOD, "function onizKomsu(")].join("\n") + ";this.k=onizKomsu;this.o=onizlenir", ctx);
  return ctx;
}
test("3 gezinme: görünen listede yalnız hazır ve PDF olmayan dosyalar; döngü yok; uçta null", () => {
  const l = [{ id: 1, tur: "gorsel", durum: "hazir" }, { id: 2, tur: "pdf", durum: "hazir" }, { id: 3, tur: "video", durum: "yukleniyor" }, { id: 4, tur: "video", durum: "hazir" }, { id: 5, tur: "logo", durum: "hazir" }];
  const c = gezKur(l);
  assert.equal(c.k("1", 1), "4", "PDF ve yarım atlanır");
  assert.equal(c.k("4", -1), "1");
  assert.equal(c.k("5", 1), null, "sonda döngü yok");
  assert.equal(c.k("1", -1), null, "başta döngü yok");
  assert.equal(c.k("2", 1), null, "PDF listede değil");
  assert.equal(c.o({ tur: "pdf", durum: "hazir" }), false);
  assert.equal(c.o(null), false);
  /* ←/→: video/girdi dışında varsayılan her zaman engellenir (uçta da; Chrome'da engellenmemiş oktan sonra Esc close olayını atlıyordu),
     değiştirici tuşla dokunulmaz; düğmeler aynı işlev */
  assert.ok(KOD.includes("if((e.key!=='ArrowLeft'&&e.key!=='ArrowRight')||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.defaultPrevented)return;"));
  assert.ok(KOD.includes("t.closest('video,audio,input,textarea,select,[contenteditable]'))return;"));
  assert.ok(KOD.includes("e.preventDefault();onizGec(e.key==='ArrowLeft'?-1:1);"));
  assert.ok(KOD.includes("if(onOnceki)onOnceki.addEventListener('click',function(){onizGec(-1)});") && KOD.includes("if(onSonraki)onSonraki.addEventListener('click',function(){onizGec(1)});"));
});
test("3b onizGec: uçta false (önizleme değişmez); geçişte onizAc(n), onGez=true, gizli canlı satır ad + meta", () => {
  const D = dom();
  const acilan = [], ogeler = { 1: { id: 1, ad: "a.png" }, 2: { id: 2, ad: "b.png" } };
  const onYayin = D.el("p"); onYayin.hidden = true;
  const ctx = vm.createContext({ dOn: { open: true }, onId: "1", onDuyuru: D.el("p"), onBas: { textContent: "b.png" }, onYayin, onSira: D.el("p"), onizDaha: () => false, onizDevam: () => { throw new Error("sayfa istenmez"); }, onizKomsu: (id, y) => (id === "1" && y === 1 ? "2" : null),
    onizAc: (n) => acilan.push(n), bul: (id) => ogeler[id], metaYaz: () => "Görsel · 2 MB" });
  vm.runInContext("var onGez=false;" + kes(KOD, "function onizGec(") + ";this.g=onizGec;this.gez=function(){return onGez}", ctx);
  assert.equal(ctx.g(-1), false); assert.deepEqual(acilan, []); assert.equal(ctx.gez(), false);
  assert.equal(ctx.g(1), true); assert.deepEqual(acilan, ["2"]); assert.equal(ctx.gez(), true);
  assert.equal(ctx.onDuyuru.textContent, "b.png. Görsel · 2 MB");
  /* kt2ux7: sıra bilgisi duyuruda ad ile meta arasında */
  ctx.onSira.textContent = "2 / 70"; ctx.g(1); assert.equal(ctx.onDuyuru.textContent, "b.png. 2 / 70. Görsel · 2 MB"); ctx.onSira.textContent = "";
  /* inceleme 5: pasif yayın nedeni görünüyorsa duyuruya da eklenir (aynı satır, yeni dize yok) */
  onYayin.textContent = "NEDEN"; onYayin.hidden = false; ctx.g(1);
  assert.equal(ctx.onDuyuru.textContent, "b.png. Görsel · 2 MB. NEDEN");
  ctx.dOn.open = false; assert.equal(ctx.g(1), false, "kapalıyken yok");
});

/* ---------- 4 başlık satırı ---------- */
function basKur({ en = false, yayin = "uygun", once = null, sonra = null } = {}) {
  const D = dom();
  const ctx = vm.createContext({ L: (tr, e) => (en ? e : tr), str: (x) => (x == null ? "" : String(x)), DIL: en ? "en" : "tr", d: D.d,
    onBas: D.el("h2"), onMeta: D.el("p"), onYayin: D.el("p"), onSira: D.el("span"), onizSira: () => "3 / 70", onizDaha: () => false, onOnceki: D.el("button"), onSonraki: D.el("button"), onGezK: D.el("div"),
    metaYaz: (v) => "META:" + v.ad, onizKomsu: (id, y) => (y < 0 ? once : sonra),
    window: { smcVarlikYayin: { kutDurum: () => true, durum: () => yayin, neden: (st) => "NEDEN:" + st } } });
  ctx.onYayin.hidden = true;
  vm.runInContext(kes(KOD, "function gecAyarla(") + "\n" + kes(KOD, "function onizBas(") + ";this.b=onizBas", ctx);
  return ctx;
}
test("4 başlık: ad (boşsa Adsız dosya), kartla aynı meta, pasif yayın nedeni yalnız pasifken; önceki/sonraki aria-disabled; hiç komşu yoksa grup gizli", () => {
  let c = basKur({ yayin: "mime", once: null, sonra: "9" });
  c.b(GORSEL);
  assert.equal(c.onBas.textContent, "Ürün kapağı.png");
  assert.equal(c.onMeta.textContent, "META:Ürün kapağı.png"); assert.equal(c.onSira.textContent, "3 / 70");
  assert.equal(c.onYayin.textContent, "NEDEN:mime"); assert.equal(c.onYayin.hidden, false);
  assert.equal(c.onOnceki.getAttribute("aria-disabled"), "true"); assert.equal(c.onSonraki.getAttribute("aria-disabled"), null);
  assert.equal(c.onGezK.hidden, false);
  c = basKur({ yayin: "uygun", once: "3", sonra: null });
  c.b({ ...GORSEL, ad: "" });
  assert.equal(c.onBas.textContent, "Adsız dosya");
  assert.equal(c.onYayin.textContent, ""); assert.equal(c.onYayin.hidden, true, "uygunsa neden yok");
  assert.equal(c.onOnceki.getAttribute("aria-disabled"), null); assert.equal(c.onSonraki.getAttribute("aria-disabled"), "true");
  c = basKur({ en: true }); c.b({ ...GORSEL, ad: "" });
  assert.equal(c.onBas.textContent, "Untitled file"); assert.equal(c.onGezK.hidden, true, "tek dosya: gezinme yok");
  /* yayın kapısı kapalı (kutDurum !== true) ya da PDF/null durum: neden yazılmaz */
  assert.ok(kes(KOD, "function onizBas(").includes("st=VY&&VY.kutDurum()===true?VY.durum(v):null,nd=st&&st!=='uygun'?VY.neden(st,v,DIL):''"));
});

/* ---------- 5 yükleme ---------- */
function yukKur({ en = false, blob, imza } = {}) {
  const D = dom();
  const govde = D.bagla(D.el("div", "vk-oniz")), bas = D.bagla(D.el("h2"));
  const koru = [];
  const ctx = vm.createContext({ L: (tr, e) => (en ? e : tr), str: (x) => (x == null ? "" : String(x)), DIL: en ? "en" : "tr", d: D.d, el: D.el,
    ekle: (p, ...c) => { c.forEach((x) => x && p.appendChild(x)); return p; }, onGovde: govde, onBas: bas, onDuyuru: D.el("p"), dOn: { open: true },
    a: { genelHata() {} }, $: (s, k) => (k.cocuk || []).find((x) => x.sinif.has(s.slice(1))) || null, onSira: D.el("span"), onIndir: null, onDuz: null, dosyaYok() {}, medyaBirak() { govde.textContent = ""; },
    onizNot() {}, V: { blobUrl: blob, imza: imza || (() => Promise.resolve({ url: "x" })), imzaYenile: imza || (() => Promise.resolve({ url: "x" })), hataMesaj: (j) => "HATA:" + j._s, metin: (k) => "METIN:" + k }, videoKoru: (m, id) => koru.push([m.src || null, id]),
    Object, Math, Number, isFinite, String });
  ctx.bul = (id) => ctx.__liste[id];
  vm.runInContext("var onId=null,onYukNo=0;" + kes(KOD, "function gorselNeden(") + kes(KOD, "function medyaGizle(") + kes(KOD, "function onizYok(") + kes(KOD, "function onizYukle(") + ";this.y=onizYukle;this.idAyarla=function(x){onId=x}", ctx);
  return { ctx, D, govde, bas, koru };
}
test("5 yükleme: medya öğesi baştan en × boy ile yer tutar ve yüklenene kadar görünmez; sonra 'hazırlanıyor' kalkar", async () => {
  let coz; const { ctx, govde } = yukKur({ blob: () => new Promise((r) => { coz = r; }) });
  ctx.idAyarla("7"); ctx.y(GORSEL);
  const img = govde.cocuk[0];
  assert.equal(img.tagName, "IMG");
  assert.equal(img.getAttribute("width"), "1080"); assert.equal(img.getAttribute("height"), "1350");
  assert.ok(img.sinif.has("vk-oniz__medya--bekle")); assert.equal(img.getAttribute("alt"), "", "beklerken boş alt");
  assert.equal(govde.cocuk[1].textContent, "Önizleme hazırlanıyor…"); assert.equal(govde.cocuk[1].getAttribute("role"), null, "tek canlı bölge #vk-oniz-duyuru");
  assert.equal(govde.getAttribute("aria-busy"), "true");
  coz("blob:x"); await bekle();
  assert.equal(govde.cocuk.length, 1); assert.equal(img.src, "blob:x"); assert.equal(img.getAttribute("alt"), "Ürün kapağı.png");
  assert.ok(!img.sinif.has("vk-oniz__medya--bekle")); assert.equal(govde.getAttribute("aria-busy"), null);
  /* en/boy yoksa öznitelik yok */
  const b = yukKur({ blob: () => Promise.resolve("blob:y") }); b.ctx.idAyarla("7"); b.ctx.y({ ...GORSEL, en: null, boy: undefined });
  assert.equal(b.govde.cocuk[0].getAttribute("width"), null);
});
test("5b video: imza → videoKoru → src sırası aynı (imzalı video yolu); controls/preload/playsinline; en × boy yer tutar", async () => {
  const { ctx, govde, koru } = yukKur({ imza: () => Promise.resolve({ url: "https://imza/v.mp4" }) });
  ctx.idAyarla("8"); ctx.y(VIDEO);
  const v = govde.cocuk[0];
  assert.equal(v.tagName, "VIDEO");
  for (const [k, d] of [["controls", ""], ["preload", "metadata"], ["playsinline", ""], ["width", "640"], ["height", "360"]]) assert.equal(v.getAttribute(k), d, k);
  await bekle();
  assert.deepEqual(koru, [[null, "8"]], "videoKoru src'den önce");
  assert.equal(v.src, "https://imza/v.mp4");
  assert.ok(kes(KOD, "function onizYukle(").includes("V.imza(id).then(function(r){if(!vd.isConnected)return vd;videoKoru(vd,id);vd.src=r.url;return vd})"));
});
test("5c başka dosyaya geçildiyse ya da kapandıysa eski yanıt gövdeye yazılmaz; sökülmüş öğeye adres verilmez", async () => {
  let coz; const { ctx, govde, koru } = yukKur({ imza: () => new Promise((r) => { coz = r; }) });
  ctx.idAyarla("8"); ctx.y(VIDEO);
  const v = govde.cocuk[0];
  govde.textContent = ""; ctx.idAyarla("9");
  coz({ url: "https://imza/eski.mp4" }); await bekle();
  assert.equal(v.src, undefined); assert.deepEqual(koru, []); assert.equal(govde.cocuk.length, 0);
});
test("5d hata: mesaj + Yeniden dene (TR/EN, aria-describedby); Yeniden dene giderken odak başlığa, yine hatada yeni düğmeye; başarıda başlıkta kalır", async () => {
  for (const en of [false, true]) {
    let n = 0, sonuc = [false, false, true];
    const { ctx, govde, bas, D } = yukKur({ en, blob: () => { const ok = sonuc[n++]; return ok ? Promise.resolve("blob:ok") : Promise.reject(new Error("durum")); } });
    ctx.__liste = { 7: GORSEL }; ctx.idAyarla("7");
    ctx.y(GORSEL); await bekle();
    const hata = govde.cocuk[1]; assert.ok(govde.cocuk[0].sinif.has("vk-oniz__medya--bekle"), "kt2ux7: gizli medya yer tutar");
    assert.ok(hata.sinif.has("vk-oniz-hata"));
    const [m, b] = hata.cocuk;
    assert.equal(m.textContent, "METIN:kucuk"); assert.equal(m.getAttribute("id"), "vk-oniz-hata-m");
    assert.equal(b.textContent, en ? "Try again" : "Yeniden dene"); assert.equal(b.getAttribute("aria-describedby"), "vk-oniz-hata-m");
    assert.equal(b.className, "btn btn-cizgi"); assert.equal(D.aktif, null, "ilk hatada odak taşınmaz");
    assert.equal(govde.getAttribute("aria-busy"), null);
    /* Yeniden dene (odak düğmede) → odak başlık; yine hata → yeni Yeniden dene */
    b.focus(); b.tikla();
    assert.equal(D.aktif, bas, "düğme giderken başlık");
    await bekle();
    const b2 = ara(govde, (x) => x.tagName === "BUTTON")[0];
    assert.ok(b2 && b2 !== b); assert.equal(D.aktif, b2);
    b2.tikla(); await bekle();
    assert.equal(govde.cocuk[0].tagName, "IMG"); assert.equal(D.aktif, bas, "başarıda odak başlıkta");
  }
  /* sunucu hatası kodlu mesajı V.hataMesaj'dan (video: imza reddi; görselde neden kt2ux7: imzadan sorulur) */
  const { ctx, govde } = yukKur({ imza: () => Promise.reject({ _s: 500 }) }); ctx.idAyarla("8"); ctx.y(VIDEO); await bekle();
  assert.equal(govde.cocuk[1].cocuk[0].textContent, "HATA:500");
});

test("5e inceleme 4–5: A → B → A hızlı geçişte A'nın eski yanıtı (başarı ya da hata) yeni A'ya yazılmaz; hata metni kalıcı canlı satıra da yazılır", async () => {
  for (const ilkHata of [false, true]) {
    const cozler = [];
    const { ctx, govde } = yukKur({ blob: () => new Promise((r, x) => cozler.push({ r, x })) });
    ctx.__liste = { 7: GORSEL }; ctx.idAyarla("7");
    ctx.y(GORSEL); /* A (1. çağrı) */
    ctx.idAyarla("9"); govde.textContent = ""; ctx.idAyarla("7"); /* B'ye geçip A'ya dön */
    ctx.y(GORSEL); /* A (2. çağrı) */
    const img2 = govde.cocuk[0];
    if (ilkHata) cozler[0].x(new Error("eski")); else cozler[0].r("blob:eski");
    await bekle();
    assert.equal(govde.cocuk[0], img2, "eski yanıt gövdeye dokunmaz"); assert.equal(govde.getAttribute("aria-busy"), "true", "aria-busy erken kalkmaz");
    assert.equal(ctx.onDuyuru.textContent, "", "eski hata duyurulmaz");
    cozler[1].r("blob:yeni"); await bekle();
    assert.equal(img2.src, "blob:yeni"); assert.equal(govde.getAttribute("aria-busy"), null);
  }
  const { ctx, govde } = yukKur({ blob: () => Promise.reject(new Error("x")) }); ctx.idAyarla("7"); ctx.y(GORSEL); await bekle();
  const m = govde.cocuk[1].cocuk[0];
  assert.equal(m.getAttribute("role"), null, "gövdedeki hata satırı canlı bölge değil");
  assert.equal(ctx.onDuyuru.textContent, "METIN:kucuk", "hata kalıcı #vk-oniz-duyuru'da");
  assert.ok(kes(KOD, "function onizYukle(").includes("var id=str(v.id),no=++onYukNo,"));
  assert.ok(kes(KOD, "function onizYukle(").includes("function eski(){return !dOn.open||onId!==id||no!==onYukNo||!vd.isConnected}"));
});

/* ---------- 6 İndir / Düzenle / kapanış ---------- */
test("6 İndir ve Düzenle diyalogdan tek dokunuş; kapanışta medya bırakılır, Düzenle o dosya için açılır, gezinildiyse odak o dosyanın kartına", () => {
  assert.ok(KOD.includes("if(onIndir)onIndir.addEventListener('click',function(){if(onId)indir(onId,onIndir)});"));
  assert.ok(KOD.includes("if(onDuz)onDuz.addEventListener('click',function(){if(!onId)return;onDuzBekle=onId;dOn.close()});"));
  const k = KOD.slice(KOD.indexOf("if(dOn)dOn.addEventListener('close',"), KOD.indexOf("function indir("));
  assert.ok(k.includes("medyaBirak();onizNot('');yokKartlar();if(onDuyuru)onDuyuru.textContent='';"));
  assert.ok(k.includes("if(onId){V.tamBirak(onId);onId=null}"), "tam boy bırakılır (eski davranış)");
  assert.ok(k.includes("if(duz){duzAc(duz,kartHedef(duz));return}"));
  assert.ok(k.includes("if(gez&&son){var b=kartHedef(son);if(b)b.focus()}"));
  /* kartHedef: kartın görünen birincil hedefi (dar ekranda küçük resim, genişte Önizle) */
  assert.ok(kes(KOD, "function kartHedef(").includes("b=k&&birincil(k);return b&&!b.closest('[hidden]')?b:null"));
  /* medyaBirak: video duraklatılır, adres sökülür, gövde boşalır (eski close işleyicisiyle aynı) */
  assert.equal(kes(KOD, "function medyaBirak("), "function medyaBirak(){var m=$('video',onGovde);if(m){try{m.pause()}catch(e){}m.removeAttribute('src');try{m.load()}catch(e){}}onGovde.textContent=''}");
  /* onizAc: açıkken yeniden dlgAc yok (tetik ilk açılıştaki kalır), önceki tam boy bırakılır, örnek kip aynı */
  const a = kes(KOD, "function onizAc(");
  assert.ok(a.includes("var acik=dOn.open;if(onId&&onId!==id)V.tamBirak(onId);medyaBirak();onId=id;onizNot('');"));
  assert.ok(a.includes("if(!acik)a.dlgAc(dOn,tetik);\n    onizYukle(v);") || a.includes("if(!acik)a.dlgAc(dOn,tetik);onizYukle(v);") || /if\(!acik\)a\.dlgAc\(dOn,tetik\);\s*onizYukle\(v\);/.test(a));
  assert.ok(a.includes("L('Örnek kipte önizleme yok.','No preview in sample mode.')"));
});

/* ---------- 7 diyalog birincili + ≤560 levha ---------- */
test("7 UX-7: açık diyalogda .btn-ana amber, sayfanın birincili nötr, forced Highlight (Ayarlar kalıbı, Kütüphane kapsamı); ≤560 Düzenle + önizleme alttan levha", () => {
  for (const s of [
    'body[data-sayfa="kutuphane"] dialog.dlg-k[open] .btn-ana{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}',
    '@media (hover:hover) and (pointer:fine){body[data-sayfa="kutuphane"] dialog.dlg-k[open] .btn-ana:hover{background:var(--accent-hover);border-color:var(--accent-hover);color:var(--on-accent)}}',
    'body[data-sayfa="kutuphane"] dialog.dlg-k[open] .btn-ana:is(:disabled,[aria-disabled="true"]:not([aria-busy="true"])){background:var(--sunken);border-color:var(--line);border-style:dashed;color:var(--ink2)}',
    'body[data-sayfa="kutuphane"]:has(dialog.dlg-k[open]) #icerik [data-ck-birincil]{background:transparent;border-color:var(--line);color:var(--ink)}']) assert.ok(CSS.includes(s), s);
  const f = CSS.slice(CSS.indexOf('body[data-sayfa="kutuphane"]:has(dialog.dlg-k[open]) #icerik [data-ck-birincil]{background:transparent'));
  const fb = f.slice(f.indexOf("@media (forced-colors:active){"));
  for (const s of ['body[data-sayfa="kutuphane"] dialog.dlg-k[open] .btn-ana{forced-color-adjust:none;background:Highlight;border-color:Highlight;color:HighlightText}',
    'body[data-sayfa="kutuphane"]:has(dialog.dlg-k[open]) #icerik [data-ck-birincil]{forced-color-adjust:auto;background:Canvas;border-color:CanvasText;color:CanvasText}',
    '#dlg-vk-oniz .vk-oniz-gec[aria-disabled="true"]{border-color:GrayText;color:GrayText}', ":is(#dlg-vk-oniz,#dlg-vk-duz)>.dlg{border:1px solid CanvasText}"]) assert.ok(fb.includes(s), s);
  const m = CSS.match(/@media \(max-width:560px\)\{\s*body\[data-sayfa="kutuphane"\] dialog\.dlg-k:is\(#dlg-vk-duz,#dlg-vk-oniz\)[\s\S]*?\n\}/);
  assert.ok(m, "≤560 levha bloğu");
  for (const s of [
    'body[data-sayfa="kutuphane"] dialog.dlg-k:is(#dlg-vk-duz,#dlg-vk-oniz){width:100%;max-width:none;height:fit-content;max-height:calc(100dvh - var(--s5));margin:auto 0 0;border-radius:var(--r-xl) var(--r-xl) 0 0}',
    'body[data-sayfa="kutuphane"] dialog.dlg-k:is(#dlg-vk-duz,#dlg-vk-oniz)>.dlg{min-height:0;height:auto;max-height:inherit;padding-bottom:calc(var(--s5) + env(safe-area-inset-bottom,0px));border-radius:var(--r-xl) var(--r-xl) 0 0}',
    'body[data-sayfa="kutuphane"] #dlg-vk-duz .dlg-alt{flex-direction:column;align-items:stretch}',
    'body[data-sayfa="kutuphane"] #dlg-vk-duz .dlg-alt>.btn{width:100%;min-height:var(--dokunma-satir)}',
    'body[data-sayfa="kutuphane"] #dlg-vk-oniz .dlg-alt{flex-wrap:nowrap}', ".vk-dlg-x{min-width:var(--dokunma);min-height:var(--dokunma)}",
    "#dlg-vk-oniz .vk-dlg-bas .dlg-baslik{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;overflow:hidden}",
    ".vk-oniz__medya{max-height:min(60dvh,40rem)}"]) assert.ok(m[0].includes(s), s);
  /* inceleme 3: ≤560'ta önceki/sonraki görsel sırası DOM sırasıyla aynı (order yok; kt2ux7: Tab ‹ › → İndir → Düzenle) */
  assert.ok(!/\.vk-oniz-gez\{[^}]*order:/.test(CSS), "order yok");
  for (const h of [H.tr, H.en]) { const o = dlg(h, "dlg-vk-oniz"); assert.ok(o.indexOf('id="vk-oniz-gez"') < o.indexOf('id="vk-oniz-indir"') && !o.includes("data-kapat>"), "‹ › İndir'den önce; altta Kapat yok"); }
  assert.ok(CSS.includes('@media (max-width:560px) and (prefers-reduced-motion:no-preference){body[data-sayfa="kutuphane"] dialog:is(#dlg-vk-duz,#dlg-vk-oniz)[open]{animation:st-alttan var(--sure-orta,.2s) var(--egri,ease-out)}}'), "hareket yalnız azaltılmamışken");
  /* amber yalnız birincilde: C'de --accent kenarlık/metin yalnız dolgu kuralında */
  for (const r of CSS.match(/[^{}]+\{[^{}]*var\(--accent\)[^{}]*\}/g) || []) if (/vk-oniz|vk-dlg|dlg-k\[open\]/.test(r)) assert.ok(/background:var\(--accent\)/.test(r), r);
});

/* ---------- 8 korunanlar ---------- */
test("8 korunan: kota/kilit metinleri, video imza yenileme, indir, Düzenle açma/kaydetme, meta ve yayın düğmesi işlevleri bayt bayt aynı; yeni kod hak/fiyat/viral alanına girmez", () => {
  const kd = KOD.slice(KOD.indexOf("var KOTA_DOLU_M="), KOD.indexOf(";", KOD.indexOf("var KOTA_DOLU_M=")) + 1);
  const bek = { "function kotaCiz(": "98ba86e7b27e2604", "function kilitGoster(": "410a1d54c5fa2c5c" /* ktux13: kilit kartında başlık "Kütüphane"ye döner (baslikAyarla) + geri bağlantısı odağı; kilit metni aynı */, "function videoKoru(": "9c1a0d289f89b52a", "function indir(": "ecdf9e38e5b8153b" /* kt2ux7: hata nedeni gorselNeden + indirHata; önizlemedeki eski not yeni denemede kalkar */,
    "function duzAc(": "ebb59b97912df549", "function metaYaz(": "e75aa2793d126a8f" /* kt2ux5: boyut her genişlikte en×boydan önce */, "function yayinDugme(": "bf8406a56d4da0c2" };
  for (const [b, h] of Object.entries(bek)) assert.equal(hsh(kes(KOD, b)), h, b);
  assert.equal(hsh(kd), "26f412e1ffe6fbad", "KOTA_DOLU_M");
  const yeni = KOD.slice(KOD.indexOf("function onizlenir("), KOD.indexOf("function indir("));
  assert.ok(!/viral|kilitliMi|fiyat|odeme|kota|plan|hak/i.test(yeni.replace(/onizYukle|yukle/gi, "")), "yeni kod korunan alanlara girmez");
  /* yeni dize yok: J'de yalnız var olan dizeler (Yeniden dene, Önizleme hazırlanıyor…, Adsız dosya) */
  const diz = new Set((yeni.match(/L\('[^']*','[^']*'\)/g) || []));
  for (const s of diz) assert.ok(["L('Önizleme hazırlanıyor…','Preparing preview…')", "L('Yeniden dene','Try again')", "L('Adsız dosya','Untitled file')", "L('Örnek kipte önizleme yok.','No preview in sample mode.')",
    /* kt2ux7 */ "L('Sıradaki dosyalar yükleniyor…','Loading more files…')", "L('Önizlenecek başka dosya yok.','No more files to preview.')", "L('Bu dosya artık kütüphanende yok, listeden çıkardık.','This file is no longer in your library, so we removed it from the list.')"].includes(s), s);
  for (const s of diz) assert.ok(KOD.split(s).length - 1 >= 1);
  assert.ok(KOD.indexOf("L('Yeniden dene','Try again')") < KOD.indexOf("function onizlenir("), "Yeniden dene önceden de vardı");
});

/* ---------- 9 ?v ---------- */
test("9 ?v: varlik-sayfa f37, varlik.css f32 (TR/EN), aivideo-klip-arayuz f31 + VCSS f32 (ai-video TR/EN); başlıklar; eski (main ve ara) sürüm yok", () => {
  for (const h of [H.tr, H.en]) {
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/varlik.css?v=f48">') && h.includes('<script src="/assets/varlik-sayfa.js?v=f57" defer></script>'));
    for (const e of ["varlik.css?v=f30", "varlik.css?v=f31", "varlik-sayfa.js?v=f35", "varlik-sayfa.js?v=f36"]) assert.ok(!h.includes(e), e);
  }
  for (const p of ["ai-video.html", "en/ai-video.html"]) {
    const h = oku(p);
    assert.ok(h.includes('<script src="/assets/aivideo-klip-arayuz.js?v=f47" defer></script>') && !h.includes("aivideo-klip-arayuz.js?v=f29") && !h.includes("aivideo-klip-arayuz.js?v=f30"), p);
  }
  assert.ok(oku("assets/aivideo-klip-arayuz.js").includes("VCSS = '/assets/varlik.css?v=f48'"));
  assert.ok(SAYFA.startsWith("/* varlik-sayfa.js?v=f57 ") && CSS_HAM.startsWith("/* varlik.css?v=f48 "));
  assert.ok(SAYFA.includes("   f36 (ktux10, UX-2/UX-7):") && CSS_HAM.includes("   f31 (ktux10, UX-2/UX-7):"));
  assert.ok(SAYFA.includes("   f37 (ktux10 inceleme + son ?v artışı):") && CSS_HAM.includes("   f32 (ktux10 inceleme + son ?v artışı):"));
  assert.ok(oku("assets/aivideo-klip-arayuz.js").includes("   ?v=f31: VCSS varlik.css f32'ye eş"));
});
