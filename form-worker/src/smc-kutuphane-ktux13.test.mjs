// node --test src/smc-kutuphane-ktux13.test.mjs — Kütüphane ktux13 (28.12): çöp görünümü. Yalnız istemci (varlik-sayfa.js f39, varlik.css f34,
// varlik-cop.js f7; VCSS eşi aivideo-klip-arayuz.js f33; ktux10 #1280 üstüne). Sunucu (W), varlik.js (V), çöp kotası metni, "Kalıcı sil" ve "Boşalt" onay metinleri
// değişmez. 1 UX-13 tek başlık + "← Kütüphane" + tek açıklama satırı · 2 H-8 satırda küçük resim (blobUrl önbelleği, satır başına ≤1 /kucuk)
// · 3 VE-12a aciliyet rozeti, "24 saatten az kaldı" · 4 VE-12b "dün silindi" (Europe/Istanbul takvim günü) · 5 VE-6 boşaltma kısmi sonucu
// · 6 VE-11 "En son silinen" · 7 değişmeyen metinler + yeni dizeler · 8 ?v zinciri
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const SAYFA = oku("assets/varlik-sayfa.js"), COP = oku("assets/varlik-cop.js"), VSRC = oku("assets/varlik.js");
const KOD = SAYFA.replace(/\/\*[\s\S]*?\*\//g, "");
const CSS = oku("assets/varlik.css").replace(/\/\*[\s\S]*?\*\//g, "");
const Lf = (en) => (tr, e) => (en ? e : tr);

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
function medya(css, sorgu) {
  const i = css.indexOf("@media " + sorgu + "{");
  assert.ok(i >= 0, "medya yok: " + sorgu);
  let der = 0;
  for (let j = css.indexOf("{", i); j < css.length; j++) { if (css[j] === "{") der++; else if (css[j] === "}" && --der === 0) return css.slice(i, j + 1); }
  throw new Error("kapanmadı");
}

/* ---------- küçük sahte DOM ---------- */
function belgeKur() {
  const d = { activeElement: null, title: "Kütüphane · Social Media Corner" };
  function oge(tag) {
    const o = { tagName: String(tag).toUpperCase(), hidden: false, ozn: {}, cocuk: [], ust: null, _t: "", dinle: {}, sinif: new Set(),
      setAttribute(k, v) { if (k === "class") o.className = v; else o.ozn[k] = String(v); }, getAttribute(k) { return k === "class" ? o.className : (k in o.ozn ? o.ozn[k] : null); },
      removeAttribute(k) { delete o.ozn[k]; }, hasAttribute(k) { return k in o.ozn; },
      appendChild(x) { if (x.ust) x.remove(); x.ust = o; o.cocuk.push(x); return x; },
      insertBefore(x, ref) { if (x.ust) x.remove(); x.ust = o; const i = ref ? o.cocuk.indexOf(ref) : -1; if (i < 0) o.cocuk.push(x); else o.cocuk.splice(i, 0, x); return x; },
      remove() { if (o.ust) { const p = o.ust; p.cocuk = p.cocuk.filter((c) => c !== o); o.ust = null; } },
      get parentNode() { return o.ust; }, get firstChild() { return o.cocuk[0] || null; },
      addEventListener(t, f) { (o.dinle[t] = o.dinle[t] || []).push(f); }, focus() { d.activeElement = o; } };
    Object.defineProperty(o, "className", { get() { return [...o.sinif].join(" "); }, set(v) { o.sinif = new Set(String(v).split(/\s+/).filter(Boolean)); } });
    Object.defineProperty(o, "textContent", { get() { return o._t + o.cocuk.map((c) => c.textContent).join(""); }, set(v) { o._t = String(v); o.cocuk.forEach((c) => (c.ust = null)); o.cocuk = []; } });
    return o;
  }
  d.createElement = (t) => oge(t);
  d.createElementNS = (ns, t) => oge(t);
  return d;
}
const ara = (o, f) => { const r = []; (function g(x) { if (f(x)) r.push(x); (x.cocuk || []).forEach(g); })(o); return r; };
const sinifli = (o, s) => ara(o, (x) => x.sinif && x.sinif.has(s));

/* Modül düzeyi yardımcılar (zamanMs, gün hesapları) + seçili iç işlevler tek bağlamda */
const MODUL = ["function zamanMs(", "function istGun(", "function copKalanGun(", "function copGecenGun("].map((b) => kes(KOD, b)).join("\n");
function yardimci(en = false, ek = {}) {
  const c = vm.createContext({ L: Lf(en), EN: en, str: (x) => (x == null ? "" : String(x)), Intl, Date, Math, isFinite, ...ek });
  vm.runInContext("var COP_GUN=30,IST_GUN=null;" + MODUL + kes(KOD, "function kalanYaz(") + kes(KOD, "function oncesiYaz(") +
    ";this.kalanYaz=kalanYaz;this.oncesiYaz=oncesiYaz;this.copGecenGun=copGecenGun;this.copKalanGun=copKalanGun;this.istGun=istGun", c);
  return c;
}
const SIMDI = Date.parse("2026-12-28T07:00:00Z"); /* bugün 10:00 İstanbul */
/* 29.12: copCiz Date.now() kullanıyor; test bugünün saatine bağlı kalmasın diye bağlamda saat SIMDI'de sabit */
const SAAT = class extends Date { constructor(...a) { super(...(a.length ? a : [SIMDI])); } static now() { return SIMDI; } };
const sql = (iso) => new Date(iso).toISOString().slice(0, 19).replace("T", " ");

/* copCiz bağlamı: sahte DOM + yakalanan küçük resim istekleri */
function copCizKur({ en = false, ogeler = [], ornek = false, gozcu = true, kota = { adet: 5, adet_max: 250, bayt: 1200000, bayt_max: 500000000 } } = {}) {
  const d = belgeKur(), gozlenen = [], yuklenen = [], koru = [];
  const c = vm.createContext({ d, document: d, L: Lf(en), EN: en, DIL: en ? "en" : "tr", Intl, Date: SAAT, Math, isFinite, Set, String,
    str: (x) => (x == null ? "" : String(x)), S: { ara: "", araHam: "", gorunum: "cop", ogeler: [] }, a: { ORNEK: ornek },
    V: { boyutYaz: (b) => Math.round(b / 1000) + " KB" }, VC: { copKota: () => kota }, suz: (l) => l, sonucMetni: (n) => n + " sonuç",
    gozcu: gozcu ? { observe: (i) => gozlenen.push(i.getAttribute("data-id")) } : null, resimYukle: (i) => yuklenen.push(i.getAttribute("data-id")), kucukGozle: (i) => (gozcu ? gozlenen : yuklenen).push(i.getAttribute("data-id")), kucukEle() {},
    kucukKoru: () => koru.push(1), copSonraki: null });
  vm.runInContext("var COP_GUN=30,IST_GUN=null;var SVG='x';" + kes(KOD, "function el(") + kes(KOD, "function ekle(") + "var IKON={logo:['M'],gorsel:['M'],video:['M'],pdf:['M']};" +
    kes(KOD, "function ikon(") + "var TUR_AD={logo:L('Logo','Logo'),gorsel:L('Görsel','Image'),video:L('Video','Video'),pdf:L('PDF','PDF')};" + MODUL +
    kes(KOD, "function kalanYaz(") + kes(KOD, "function oncesiYaz(") + kes(KOD, "function copCiz(") +
    ";var copListe=el('ul'),copBos=el('p'),copBosT=el('button'),copBosalt=el('button'),copDaha=el('button'),copKotaM=el('span'),durum=el('p');var copOgeler=[];" +
    "this.ciz=function(l){copOgeler=l;copCiz();return {copListe:copListe,copKotaM:copKotaM,durum:durum}}", c);
  const r = c.ciz(ogeler);
  return { ...r, gozlenen, yuklenen, koru };
}
const COP5 = [
  { id: 500, tur: "gorsel", boyut: 1200000, ad: "eski-kapak.jpg", kucuk: true, silindi_at: sql("2026-12-27T20:00:00Z"), kalan_gun: 30 },
  { id: 499, tur: "video", boyut: 18000000, ad: "deneme-çekim.mp4", kucuk: true, silindi_at: sql("2026-12-26T00:00:00Z"), kalan_gun: 28 },
  { id: 498, tur: "pdf", boyut: 650000, ad: "broşür.pdf", kucuk: false, silindi_at: sql("2026-12-01T02:00:00Z"), kalan_gun: 3 },
  { id: 497, tur: "logo", boyut: 31000, ad: "logo-eski.png", kucuk: true, silindi_at: sql("2026-11-30T00:00:00Z"), kalan_gun: 2 },
  { id: 496, tur: "gorsel", boyut: 820000, ad: "banner.png", kucuk: true, silindi_at: sql("2026-11-28T08:00:00Z"), kalan_gun: 0 },
];

/* ---------- 1 UX-13: tek başlık ---------- */
function baslikKur(en = false) {
  const d = belgeKur(), bas = d.createElement("div"), h1 = d.createElement("h1"), giris = d.createElement("p");
  h1.textContent = en ? "Library" : "Kütüphane"; bas.appendChild(h1); bas.appendChild(giris);
  const copGeri = d.createElement("p"), kilitK = { hidden: true }, kapaliK = { hidden: true }, hataK = { hidden: true };
  const c = vm.createContext({ L: Lf(en), d, S: { gorunum: "ana" }, sayfaH1: h1, sayfaGiris: giris, h1Metin: h1.textContent, belgeAd: d.title, copGeri, kilitK, kapaliK, hataK, bosKip: "" });
  vm.runInContext(kes(KOD, "function baslikAyarla(") + ";this.f=baslikAyarla", c);
  return { c, d, h1, giris, copGeri, kilitK, kapaliK, hataK };
}
test("1 UX-13: çöpte sayfa h1'i 'Çöp kutusu' (EN 'Trash'), giriş cümlesi gizli, geri bağlantısı görünür, belge başlığı aynı ad; kilit/kapalı kartta ve ana görünümde eski hâli", () => {
  for (const en of [false, true]) {
    const k = baslikKur(en);
    k.c.S.gorunum = "cop"; k.c.f();
    assert.equal(k.h1.textContent, en ? "Trash" : "Çöp kutusu");
    assert.equal(k.giris.hidden, true); assert.equal(k.copGeri.hidden, false);
    assert.equal(k.d.title, (en ? "Trash" : "Çöp kutusu") + " · Kütüphane · Social Media Corner");
    k.kilitK.hidden = false; k.c.f();
    assert.equal(k.h1.textContent, en ? "Library" : "Kütüphane", "kilit kartında Kütüphane başlığı");
    assert.equal(k.giris.hidden, true, "kt2ux2: kilit kartında giriş cümlesi yok"); assert.equal(k.copGeri.hidden, true); assert.equal(k.d.title, "Kütüphane · Social Media Corner");
    k.kilitK.hidden = true; k.kapaliK.hidden = false; k.c.f();
    assert.equal(k.h1.textContent, en ? "Library" : "Kütüphane", "kapalı kartta Kütüphane başlığı");
    k.kapaliK.hidden = true; k.c.f(); assert.equal(k.h1.textContent, en ? "Trash" : "Çöp kutusu");
    k.c.S.gorunum = "ana"; k.c.f();
    assert.equal(k.h1.textContent, en ? "Library" : "Kütüphane"); assert.equal(k.giris.hidden, false); assert.equal(k.copGeri.hidden, true);
  }
  /* çağrı yerleri: görünüm değişimi, liste başarısı, kilit ve kapalı (404) */
  assert.ok(KOD.includes("ana.hidden=cop;copK.hidden=!cop;hataK.hidden=true;\n    baslikAyarla();siraGuncelle();"));
  assert.ok(KOD.includes("copK.hidden=S.gorunum!=='cop';baslikAyarla();"));
  assert.ok(KOD.includes("ana.hidden=true;copK.hidden=true;baslikAyarla();if(odak)kilitBas.focus()}"));
  assert.ok(KOD.includes("kapaliK.hidden=false;kilitK.hidden=true;hataK.hidden=true;ana.hidden=true;copK.hidden=true;baslikAyarla();return}"));
});

test("1 UX-13: h2 'Kütüphane › Çöp kutusu' ve '← Kütüphaneye dön' düğmesi yok; '← Kütüphane' gerçek bağlantı h1'in üstünde; görünüm h1 ile etiketli", () => {
  for (const s of ["Kütüphane › Çöp kutusu", "Library › Trash", "Kütüphaneye dön", "Back to library"]) assert.ok(!KOD.includes(s), s);
  assert.ok(KOD.includes("var sayfaH1=$('#h-kutuphane'),sayfaGiris=sayfaH1&&sayfaH1.parentNode?$('.giris-p',sayfaH1.parentNode):null;"));
  assert.ok(KOD.includes("var copK=el('section','vk-copk',null,{id:'vk-copk','aria-labelledby':copBas.id});"), "görünüm h1 ile etiketli");
  /* inceleme 4: görünen metin "← Kütüphane"; ok aria-hidden süs, bağlantının erişilebilir adı yalnız "Kütüphane" / "Library" */
  assert.ok(KOD.includes("var copDon=ekle(el('a',null,null,{href:EN?'/en/library':'/kutuphane',id:'vk-cop-don'}),el('span','vk-cop-geri__ok','←',{'aria-hidden':'true'}),el('span',null,L('Kütüphane','Library')));"));
  for (const en of [false, true]) {
    const d = belgeKur(), c = vm.createContext({ d, L: Lf(en), EN: en });
    vm.runInContext(kes(KOD, "function el(") + kes(KOD, "function ekle(") + KOD.match(/var copDon=ekle\([^\n]*\n/)[0] + ";this.a=copDon", c);
    const ok = c.a.cocuk[0], ad = c.a.cocuk.filter((x) => x.getAttribute("aria-hidden") !== "true").map((x) => x.textContent).join("");
    assert.equal(c.a.textContent, en ? "←Library" : "←Kütüphane", "görünen ok + ad (boşluk CSS gap)");
    assert.equal(ok.getAttribute("aria-hidden"), "true"); assert.equal(ad, en ? "Library" : "Kütüphane", "erişilebilir ad oksuz");
    assert.equal(c.a.getAttribute("href"), en ? "/en/library" : "/kutuphane");
  }
  assert.ok(KOD.includes("if(sayfaH1)sayfaH1.parentNode.insertBefore(copGeri,sayfaH1);"), "bağlantı başlığın üstünde");
  /* düz tıklama sayfa içinde ana görünüm; değiştirici tuş ya da orta tuş tarayıcıya */
  const h = vm.createContext({ gecis: [] });
  vm.runInContext("var copDon={addEventListener:function(t,f){this.f=f}};function gorunumGec(g){gecis.push(g)};" +
    kes(KOD, "copDon.addEventListener('click',function(e){") + ");this.f=copDon.f", h);
  const olay = (o) => { const e = { button: 0, ...o, preventDefault() { e.dp = true; } }; h.f(e); return e; };
  assert.equal(olay({}).dp, true); assert.deepEqual([...h.gecis], ["ana"]);
  for (const k of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) assert.equal(olay(k).dp, undefined, JSON.stringify(k));
  assert.equal(h.gecis.length, 1);
  /* odak: görünüme geçişte başlığa (h1), hata kartındaki Yeniden dene sonrası da */
  assert.ok(KOD.includes("copYukle(false);if(odak)copBas.focus()}"));
});

test("1 UX-13: açıklama tek satır — 30 gün cümlesi + çöp kotası aynı paragrafta ince ek; kota metni bayt bayt aynı [hak/ödeme]", () => {
  assert.ok(KOD.includes("ekle(el('p','ince vk-copk__not'),el('span',null,L('Çöp kutusundaki dosyalar 30 gün sonra kalıcı olarak silinir.','Files in the trash are deleted permanently after 30 days.')),copKotaM)"));
  assert.ok(KOD.includes("var copKotaM=el('span','vk-copk__kota',null,{id:'vk-cop-kota'});copKotaM.hidden=true;"));
  assert.equal(KOD.split("Çöp kutusundaki dosyalar 30 gün sonra kalıcı olarak silinir.").length - 1, 1, "cümle tek yerde");
  for (const en of [false, true]) {
    const r = copCizKur({ en, ogeler: COP5.slice(0, 1) });
    assert.equal(r.copKotaM.hidden, false);
    assert.equal(r.copKotaM.textContent, en ? "Trash: 5 / 250 files, 1200 KB / 500000 KB. When it is full, the oldest files are deleted permanently."
      : "Çöp kutusu: 5 / 250 dosya, 1200 KB / 500000 KB. Dolunca en eski dosyalar kalıcı olarak silinir.");
  }
  assert.ok(CSS.includes(".vk-copk__kota{margin-inline-start:var(--s1);color:var(--ink3)}"));
  assert.ok(CSS.includes(".vk-cop-geri>a{display:inline-flex;align-items:center;gap:var(--s1);min-height:var(--kontrol-k);"), "ok ile ad arası gap (inceleme 4)");
  assert.ok(medya(CSS, "(pointer:coarse),(max-width:560px)").includes(".vk-cop-geri>a{min-height:var(--dokunma)}"), "dokunmatikte 44 px");
  assert.ok(!/\.vk-cop-geri[^{]*\{[^}]*--accent/.test(CSS), "bağlantı amber değil");
});

/* ---------- 2 H-8: küçük resim ---------- */
test("2 H-8: her satırın başında 48 px küçük resim kabı (aria-hidden, tür ikonu); kucuk:true satırda img gözcüye verilir, PDF/ÖRNEK'te img yok; çizim kucukKoru çağırır", () => {
  const r = copCizKur({ ogeler: COP5 });
  const li = r.copListe.cocuk;
  assert.equal(li.length, 5);
  for (const x of li) {
    const kk = x.cocuk[0];
    assert.ok(kk.sinif.has("vk-cop-oge__kucuk") && kk.sinif.has("vk-kucuk"), "ilk çocuk küçük resim kabı");
    assert.equal(kk.getAttribute("aria-hidden"), "true");
    assert.equal(ara(kk, (y) => y.tagName === "SVG").length, 1, "tür ikonu yedek");
  }
  assert.deepEqual(r.gozlenen, ["500", "499", "497", "496"], "PDF (kucuk:false) hariç her satır bir kez");
  for (const img of ara(r.copListe, (y) => y.tagName === "IMG")) { assert.equal(img.getAttribute("alt"), ""); assert.equal(img.getAttribute("width"), "48"); }
  assert.equal(r.koru.length, 1);
  assert.deepEqual(copCizKur({ ogeler: COP5, gozcu: false }).yuklenen, ["500", "499", "497", "496"], "IntersectionObserver yoksa hemen");
  assert.equal(ara(copCizKur({ ogeler: COP5, ornek: true }).copListe, (y) => y.tagName === "IMG").length, 0, "ÖRNEK kipte istek yok");
  assert.ok(CSS.includes(".vk-cop-oge__kucuk{flex:none;width:var(--ck-s48);height:var(--ck-s48);border:1px solid var(--line);border-radius:var(--ck-r-sm);background:var(--surface)}"));
  assert.ok(medya(CSS, "(forced-colors:active)").includes(".vk-cop-oge__kucuk,.vk-cop-oge__kalan>.ck-rozet{border:1px solid CanvasText}"), "forced-colors: küçük resim kabı ve aciliyet rozeti kenarlı");
  assert.ok(medya(CSS, "(max-width:560px)").includes(".vk-cop-oge__eylem{margin-inline-start:calc(var(--ck-s48) + var(--s3))}"));
});

test("2 H-8: kucukKoru — çöp görünümünde ana liste + çöp id'leri korunur (ana liste çizimi çöp küçük resimlerini bırakmaz); ana görünümde yalnız ana liste", () => {
  /* ktux11 (HI-6a): bırakma yalnız 200 sınırında; korunan küme ana liste (+ çöp görünümünde çöp) + en son kullanılanlar (toplam 200) */
  const cagri = [], iz = () => new Map(Array.from({ length: 205 }, (_, i) => ["k" + i, 1]));
  const c = vm.createContext({ S: { gorunum: "cop", ogeler: [{ id: 1 }, { id: 2 }] }, a: { ORNEK: false }, str: (x) => String(x), V: { kucukBirakHaric: (l) => cagri.push(l) }, copOgeler: [{ id: 9 }, { id: 8 }],
    KUCUK_SINIR: 200, kucukIz: iz(), Array, Set });
  vm.runInContext(kes(KOD, "function copIdler(") + kes(KOD, "function kucukKoru(") + ";this.f=kucukKoru", c);
  c.f(); c.S.gorunum = "ana"; c.kucukIz = iz(); c.f(); c.a.ORNEK = true; c.kucukIz = iz(); c.f();
  assert.equal(cagri.length, 2, "ÖRNEK kipte çağrı yok");
  assert.deepEqual([...cagri[0]].slice(0, 4), ["1", "2", "9", "8"]); assert.equal(cagri[0].length, 200);
  assert.deepEqual([...cagri[1]].slice(0, 3), ["1", "2", "k204"], "ana görünümde çöp id'leri yok; sonra en yeni izlenen");
  assert.match(kes(KOD, "function izgaraSonra("), /kucukKoru\(\);/);
  assert.match(kes(KOD, "function copCiz("), /kucukKoru\(\);/);
});

test("2 H-8: satır başına en çok bir /kucuk isteği — V.blobUrl önbelleği yeniden çizimde istek atmaz; korunan id bırakılmaz (varlik.js değişmeden)", async () => {
  const istek = [];
  const c = { document: { querySelector: (s) => (s === 'meta[name="api-base"]' ? { getAttribute: () => "https://api.test" } : null) },
    sessionStorage: { getItem: () => null }, localStorage: { getItem: () => null }, setTimeout, clearTimeout,
    URL: { createObjectURL: () => "blob:x", revokeObjectURL: () => {} },
    fetch: (u) => { istek.push(u); return Promise.resolve({ ok: true, status: 200, blob: () => Promise.resolve({}), json: () => Promise.resolve({}) }); } };
  c.window = c; vm.createContext(c); vm.runInContext(VSRC, c);
  const V = c.smcVarlik;
  for (const id of ["500", "499"]) await V.blobUrl(id, true);
  V.kucukBirakHaric(["1", "500", "499"]);              /* kucukKoru: ana + çöp */
  for (const id of ["500", "499"]) await V.blobUrl(id, true);
  assert.equal(istek.filter((u) => /\/kucuk$/.test(u)).length, 2, "yeniden çizim yeni istek atmaz");
  V.kucukBirakHaric(["1"]);                             /* eski davranış: yalnız ana liste → çöp küçük resmi bırakılır */
  await V.blobUrl("500", true);
  assert.equal(istek.filter((u) => /\/kucuk$/.test(u)).length, 3, "korunmayan id yeniden istenirdi (kucukKoru bu yüzden)");
});

/* ---------- 3 VE-12a: aciliyet ---------- */
test("3 VE-12a: ≤3 gün uyarı rozeti, son gün '24 saatten az kaldı' (kalan_gun 1 ve 0), diğerleri nötr metin; silindi_at'ten aynı hesap (TR/EN)", () => {
  for (const en of [false, true]) {
    const c = yardimci(en);
    const k = (g) => { const r = c.kalanYaz({ kalan_gun: g }, SIMDI); return [r.metin, r.acil]; };
    assert.deepEqual(k(28), [en ? "28 days left" : "28 gün kaldı", false]);
    assert.deepEqual(k(4), [en ? "4 days left" : "4 gün kaldı", false]);
    assert.deepEqual(k(3), [en ? "3 days left" : "3 gün kaldı", true]);
    assert.deepEqual(k(2), [en ? "2 days left" : "2 gün kaldı", true]);
    assert.deepEqual(k(1), [en ? "Less than a day left" : "24 saatten az kaldı", true]);
    assert.deepEqual(k(0), [en ? "Less than a day left" : "24 saatten az kaldı", true]);
    /* kalan_gun yoksa silindi_at: 30 − geçen tam gün (W KALAN_GUN ile aynı) */
    assert.equal(c.kalanYaz({ silindi_at: sql("2026-12-26T06:00:00Z") }, SIMDI).metin, en ? "28 days left" : "28 gün kaldı");
    assert.equal(c.kalanYaz({ silindi_at: sql("2026-11-28T08:00:00Z") }, SIMDI).metin, en ? "Less than a day left" : "24 saatten az kaldı");
    assert.equal(c.kalanYaz({}, SIMDI), null);
  }
  const r = copCizKur({ ogeler: COP5 }), li = r.copListe.cocuk;
  const kalan = (x) => sinifli(x, "vk-cop-oge__kalan")[0];
  assert.equal(sinifli(kalan(li[1]), "ck-rozet").length, 0, "28 gün nötr"); assert.equal(kalan(li[1]).textContent, "28 gün kaldı");
  for (const [i, m] of [[2, "3 gün kaldı"], [3, "2 gün kaldı"], [4, "24 saatten az kaldı"]]) {
    const z = sinifli(kalan(li[i]), "ck-rozet");
    assert.equal(z.length, 1); assert.ok(z[0].sinif.has("ck-rozet--uyari"), "uyarı rozeti"); assert.equal(z[0].textContent, m);
  }
  assert.ok(!KOD.includes("Bugün silinecek") && !KOD.includes("'Deleted today');"), "ölü 'Bugün silinecek' / 'Deleted today' dalı kalktı (EN 'Deleted today' artık yalnız bugün silinen için)");
});

/* ---------- 4 VE-12b: geçen gün ---------- */
test("4 VE-12b: dün 23:00 (İstanbul) silinen bugün 10:00'da 'dün silindi'; takvim günü sınırı Europe/Istanbul (UTC 21:00); 'n gün önce silindi' (TR/EN)", () => {
  for (const en of [false, true]) {
    const c = yardimci(en), o = (iso, simdi = SIMDI) => c.oncesiYaz({ silindi_at: sql(iso) }, simdi);
    assert.equal(o("2026-12-27T20:00:00Z"), en ? "Deleted yesterday" : "dün silindi", "dün 23:00 → bugün 10:00");
    assert.equal(o("2026-12-27T20:59:59Z"), en ? "Deleted yesterday" : "dün silindi", "dün 23:59:59");
    assert.equal(o("2026-12-27T21:00:00Z"), en ? "Deleted today" : "bugün silindi", "bugün 00:00 İstanbul (UTC'de hâlâ dün)");
    assert.equal(o("2026-12-26T00:00:00Z"), en ? "Deleted 2 days ago" : "2 gün önce silindi");
    /* inceleme 3: takvim günü 30'u bulsa da en çok 29 ("30 gün önce silindi · 24 saatten az kaldı" çelişkisi yok) */
    assert.equal(o("2026-11-28T08:00:00Z"), en ? "Deleted 29 days ago" : "29 gün önce silindi");
    assert.equal(o("2026-11-28T07:30:00Z"), en ? "Deleted 29 days ago" : "29 gün önce silindi");
    assert.equal(c.oncesiYaz({ kalan_gun: 0 }, SIMDI), en ? "Deleted 29 days ago" : "29 gün önce silindi", "silindi_at yoksa da en çok 29");
    /* gece yarısı: 23:59:59 İst hâlâ bugün, 00:00 İst ertesi gün */
    assert.equal(o("2026-12-27T21:00:00Z", Date.parse("2026-12-28T20:59:59Z")), en ? "Deleted today" : "bugün silindi");
    assert.equal(o("2026-12-27T21:00:00Z", Date.parse("2026-12-28T21:00:00Z")), en ? "Deleted yesterday" : "dün silindi");
    /* silindi_at okunamazsa 30 − kalan_gun */
    assert.equal(c.oncesiYaz({ kalan_gun: 28 }, SIMDI), en ? "Deleted 2 days ago" : "2 gün önce silindi");
    assert.equal(c.oncesiYaz({}, SIMDI), "");
  }
  /* sabit +3 yok: Intl timeZone; yerel saat dilimi farklı olsa da sonuç aynı (bağlamın Date'i UTC dışı gösterse bile Intl belirler) */
  const gun = kes(KOD, "function istGun(");
  assert.ok(gun.includes("timeZone:'Europe/Istanbul'"));
  assert.doesNotMatch(KOD, /10800000|3\*36e5|3\*3600000|\+03:00'/);
  const meta = copCizKur({ ogeler: COP5 }).copListe.cocuk.map((x) => sinifli(x, "vk-meta")[0].textContent);
  assert.equal(meta[0], "Görsel · 1200 KB · dün silindi");
  assert.equal(meta[1], "Video · 18000 KB · 2 gün önce silindi");
});

/* ---------- 5 VE-6: boşaltma kısmi sonucu ---------- */
function bosaltKur({ en = false, sonuc, n = 60 }) {
  const mesaj = [], onay = [];
  const c = vm.createContext({ L: Lf(en), DIL: en ? "en" : "tr", S: { gorunum: "cop" }, copOgeler: new Array(50), Math,
    a: { ORNEK: false, bosMu: () => false, mesgul: () => () => {} }, VC: { adet: () => n, bosalt: () => Promise.resolve(sonuc) },
    CK: { onayla: (o) => { onay.push(o); return Promise.resolve(true); } }, copMesajYaz: (m) => mesaj.push(m), copSonra: () => {}, onaySiz: () => Promise.resolve(false),
    V: { hataMesaj: (j) => "HATA:" + (j._s || "") }, ornekMi: () => {} });
  vm.runInContext("var copBosalt={addEventListener:function(t,f){this.f=f},isConnected:true,focus:function(){}};" +
    kes(KOD, "copBosalt.addEventListener('click',function(){") + ");this.f=copBosalt.f", c);
  return { c, mesaj, onay };
}
const bitir = () => new Promise((r) => setTimeout(r, 5));
test("5 VE-6: boşaltma 40 dosyadan sonra bağlantı koparsa özet cümle (TR/EN); başka hatada sayı + hata metni; hiç silinmediyse yalnız hata; başarı metinleri aynı", async () => {
  for (const en of [false, true]) {
    let k = bosaltKur({ en, sonuc: { ok: false, silinen: 40, kalan: true, j: { error: "network", _s: 0 } } }); k.c.f(); await bitir();
    assert.equal(k.mesaj.at(-1), en ? "40 files deleted, then the connection dropped. Empty the trash again for the rest." : "40 dosya silindi, sonra bağlantı koptu. Kalanlar için yeniden boşalt.");
    k = bosaltKur({ en, sonuc: { ok: false, silinen: 1, kalan: true, j: { error: "network", _s: 0 } } }); k.c.f(); await bitir();
    assert.equal(k.mesaj.at(-1), en ? "1 file deleted, then the connection dropped. Empty the trash again for the rest." : "1 dosya silindi, sonra bağlantı koptu. Kalanlar için yeniden boşalt.");
    k = bosaltKur({ en, sonuc: { ok: false, silinen: 40, kalan: true, j: { ok: false, _s: 500 } } }); k.c.f(); await bitir();
    assert.equal(k.mesaj.at(-1), (en ? "40 files permanently deleted." : "40 dosya kalıcı olarak silindi.") + " HATA:500");
    k = bosaltKur({ en, sonuc: { ok: false, silinen: 0, kalan: true, j: { error: "network", _s: 0 } } }); k.c.f(); await bitir();
    assert.equal(k.mesaj.at(-1), "HATA:");
    k = bosaltKur({ en, sonuc: { ok: true, silinen: 60, kalan: false, j: {} } }); k.c.f(); await bitir();
    assert.equal(k.mesaj.at(-1), en ? "60 files permanently deleted." : "60 dosya kalıcı olarak silindi.");
  }
});

test("5 VE-6: varlik-cop.js bosalt — ağ hatası (_s 0) başarı sayılmaz: {ok:false, silinen:40}, çöp sayacı sıfırlanmaz, silinenler düşer (eskiden 'ok' + sayaç 0)", async () => {
  let n = 0;
  const depo = { getItem: (k) => (k === "smc-oturum" ? "A".repeat(43) : null) };
  const ctx = { window: {}, document: { querySelector: (s) => (s === 'meta[name="api-base"]' ? { getAttribute: () => "https://api.ornek.test" } : null) },
    sessionStorage: depo, localStorage: depo, AbortController, setTimeout, clearTimeout, Promise, JSON, encodeURIComponent, String, Array,
    fetch: (url) => {
      if (/cop=1/.test(url)) return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ varliklar: [], cop_kota: { adet: 60 } }) });
      n++; if (n === 1) return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true, silinen: 40, kalan: true }) });
      return Promise.reject(new TypeError("Failed to fetch"));
    } };
  vm.createContext(ctx); vm.runInContext(COP, ctx);
  const VC = ctx.window.smcVarlikCop;
  await VC.durumAl(); assert.equal(VC.adet(), 60);
  const r = await VC.bosalt();
  assert.equal(r.ok, false); assert.equal(r.silinen, 40); assert.equal(r.j._s, 0);
  assert.equal(VC.adet(), 20, "inceleme 1: silinen 40 sayaçtan düşer (sıfırlanmaz; sonraki liste sunucudan tazeler)");
  assert.equal(n, 2, "hata sonrası yeni tur yok");
});

test("5: kalıcı silmede ağ hatası 'silindi' sayılmaz (VC.kaliciSil sayacıyla aynı koşul)", () => {
  assert.ok(KOD.includes("if(j&&j.ok!==false&&j.silindi){copMesajYaz(L('“'+ad+'” kalıcı olarak silindi.','“'+ad+'” permanently deleted.'));copSonra();return}"));
});

/* inceleme 1: boşaltmanın 2. turunda ağ düşer ve sonraki TÜM istekler de _s:0 — özet ekranda kalır, çöp görünümü gizlenmez */
test("5 inceleme 1: boşaltmadan sonra tüm istekler _s:0 — özet cümle ezilmez, 'Dosyalar yüklenemedi' kartı açılmaz (çöp tazelemesi + arka plan ana liste)", async () => {
  /* boşalt işleyicisi: başarısız sonuçta copSonra özet koruma kipinde, başarıda düz */
  let k = bosaltKur({ sonuc: { ok: false, silinen: 40, kalan: true, j: { error: "network", _s: 0 } } });
  const arg = []; k.c.copSonra = (x) => arg.push(x); k.c.f(); await bitir();
  assert.deepEqual(arg, [true]);
  k = bosaltKur({ sonuc: { ok: true, silinen: 60, kalan: false, j: {} } }); const arg2 = []; k.c.copSonra = (x) => arg2.push(x); k.c.f(); await bitir();
  assert.deepEqual(arg2, [false]);
  assert.ok(KOD.includes("function copSonra(ozetKoru){copYukle(false,ozetKoru).then("));
  /* copYukle: ağ hatası + ozetKoru → mesaj yazılmaz, hata kartı yok; ozetKoru yokken eski davranış (mesaj ya da kart) */
  const yap = (ozetKoru, ogeler) => {
    const mesaj = [], hata = [];
    const nesne = () => ({ hidden: false, o: {}, setAttribute(a, v) { this.o[a] = v; }, removeAttribute(a) { delete this.o[a]; }, classList: { toggle() {} } });
    const c = vm.createContext({ copAc: null, yeniAc: () => null, copNo: 0, copListe: nesne(), copBos: nesne(), copBosT: nesne(), copDaha: nesne(), copBosalt: nesne(), hataK: { hidden: true }, copK: { hidden: false },
      copOgeler: ogeler, copSonraki: null, S: { gorunum: "cop", araHam: "", sirala: "yeni" }, DIL: "tr", a: { ORNEK: false }, L: Lf(false),
      VC: { destek: () => true }, listeIste: () => Promise.resolve({ j: { error: "network", _s: 0 } }), siraGuncelle() {}, proMu: () => false,
      copMesajYaz: (m) => mesaj.push(m), kodluMesaj: () => "Bağlantı kurulamadı.", listeHata: (j, ne) => hata.push(ne), copCiz() {}, copSayac() {}, ornekCop: () => [] });
    vm.runInContext(kes(KOD, "function copYukle(") + ";this.f=copYukle", c);
    return c.f(false, ozetKoru).then(() => ({ mesaj, hata, copK: c.copK.hidden }));
  };
  let r = await yap(true, new Array(60)); assert.deepEqual([r.mesaj, r.hata, r.copK], [[], [], false], "özet korunur");
  r = await yap(true, []); assert.deepEqual([r.mesaj, r.hata], [[], []], "liste boşken de kart yok");
  r = await yap(undefined, new Array(60)); assert.deepEqual(r.mesaj, ["Bağlantı kurulamadı."], "eylem dışı tazelemede hata yazılır (eski davranış)");
  r = await yap(undefined, []); assert.deepEqual(r.hata, ["cop"], "ilk yüklemede hata kartı (eski davranış)");
  /* yukleListe: çöp görünümündeyken arka plan hatası listeHata('ana') çağırmaz; ana görünümde çağırır */
  const liste = (gorunum) => {
    const hata = [], nesne = () => ({ setAttribute() {}, removeAttribute() {}, classList: { toggle() {} } });
    const c = vm.createContext({ ana: { hidden: gorunum === "cop" }, kotaNo: 0, yavasKur() {}, yavasBitir() {}, listeToastKapat() {}, tazeleHata: () => hata.push("toast"), listeAc: null, yeniAc: () => null, istekNo: 0, izgara: nesne(), dahaB: nesne(), S: { gorunum, ogeler: [1], tur: "", araHam: "", sirala: "yeni", sonraki: null }, a: { ORNEK: false, bildir() {} },
      listeYuklendi: true, VC: {}, DIL: "tr", L: Lf(false), listeIste: () => Promise.resolve({ j: { error: "network", _s: 0 } }), siraGuncelle() {}, proMu: () => false,
      listeHata: (j, ne) => hata.push(ne), iskeletCiz() {}, kodluMesaj: () => "", durum: {} });
    vm.runInContext(kes(KOD, "function yukleListe(") + ";this.f=yukleListe", c);
    return c.f(false).then(() => hata);
  };
  assert.deepEqual(await liste("cop"), [], "çöpteyken kart yok");
  assert.deepEqual(await liste("ana"), ["toast"], "kt2ux2: liste ekrandayken bildirim, kart değil");
  /* ana görünüme dönüşte liste yeniden istenir: hata orada görünür */
  assert.ok(KOD.includes("if(gor==='ana')yukleListe(false);") && KOD.includes("if(S.gorunum==='ana')yukleListe(false);"));
});

/* ---------- 6 VE-11: sıra etiketi ---------- */
test("6 VE-11: çöpte Sırala 'En yeni' → 'En son silinen' (EN 'Recently deleted'); düğme, erişilebilir ad ve menü öğesi; ana görünümde 'En yeni'", () => {
  for (const en of [false, true]) {
    const SIRA = [["yeni", en ? "Newest" : "En yeni"], ["eski", en ? "Oldest" : "En eski"], ["ad", "A"], ["boyut", "B"]];
    const dug = (k) => ({ k, t: SIRA.find((s) => s[0] === k)[1], o: {}, getAttribute(x) { return x === "data-sirala" ? this.k : null; }, setAttribute(a, v) { this.o[a] = v; },
      set textContent(v) { this.t = v; }, get textContent() { return this.t; } });
    const menu = SIRA.map((s) => dug(s[0]));
    const oz = () => ({ o: {}, setAttribute(a, v) { this.o[a] = v; }, getAttribute(a) { return this.o[a]; }, textContent: "", contains: () => false, hidden: false });
    const ctx = vm.createContext({ L: Lf(en), S: { sirala: "yeni", gorunum: "cop" }, SIRA, siraBul: (x) => SIRA.find((s) => s[0] === x) || null, siraB: oz(), siraMetin: oz(),
      siraA: oz(), kotaYonB: oz(), siraL: {}, $$: () => menu, VC: { arama: () => true }, a: {}, d: { activeElement: null }, araI: oz(), urlYaz() {} });
    vm.runInContext(kes(KOD, "function siraAd(") + kes(KOD, "function siraGuncelle(") + ";this.f=siraGuncelle", ctx);
    ctx.f();
    const beklenen = (en ? "Sort: " : "Sırala: ") + (en ? "Recently deleted" : "En son silinen");
    assert.equal(ctx.siraMetin.textContent, beklenen); assert.equal(ctx.siraB.getAttribute("aria-label"), beklenen);
    assert.deepEqual(menu.map((b) => b.textContent), [en ? "Recently deleted" : "En son silinen", en ? "Oldest" : "En eski", "A", "B"]);
    assert.equal(menu[0].o["aria-pressed"], "true");
    ctx.S.gorunum = "ana"; ctx.f();
    assert.equal(ctx.siraMetin.textContent, (en ? "Sort: " : "Sırala: ") + (en ? "Newest" : "En yeni"));
    assert.equal(menu[0].textContent, en ? "Newest" : "En yeni");
  }
  assert.ok(KOD.includes("baslikAyarla();siraGuncelle();"), "görünüm değişince etiket yenilenir");
});

/* ---------- 7 değişmeyenler + yeni dizeler ---------- */
test("7 [hak/ödeme]: çöp kotası, 'Kalıcı sil' ve 'Boşalt' onay metinleri bayt bayt aynı; innerHTML yok; satır içi stil yok", async () => {
  for (const s of [
    "copKotaM.textContent=L('Çöp kutusu: '+ckA+' dosya, '+ckB+'. Dolunca en eski dosyalar kalıcı olarak silinir.',\n      'Trash: '+ckA+' files, '+ckB+'. When it is full, the oldest files are deleted permanently.');",
    "CK.onayla({baslik:L('Kalıcı olarak silinsin mi?','Delete permanently?'),\n        metin:L('“'+ad+'” kalıcı olarak silinecek. Bu işlem geri alınamaz.','“'+ad+'” will be permanently deleted. This can’t be undone.'),\n        tamam:L('Kalıcı sil','Delete permanently'),iptal:L('Vazgeç','Cancel'),tehlike:true})",
    "CK.onayla({baslik:L('Çöp kutusu boşaltılsın mı?','Empty the trash?'),\n        metin:L('Çöp kutusundaki '+n+' dosyanın tümü kalıcı olarak silinecek. Bu işlem geri alınamaz.',(n===1?'The 1 file':'All '+n+' files')+' in the trash will be permanently deleted. This can’t be undone.'),\n        tamam:L('Çöp kutusunu boşalt','Empty trash'),iptal:L('Vazgeç','Cancel'),tehlike:true})",
  ]) assert.ok(SAYFA.includes(s), s.slice(0, 60));
  const k = bosaltKur({ sonuc: { ok: true, silinen: 60, kalan: false, j: {} } }); k.c.f(); await bitir();
  assert.deepEqual({ ...k.onay[0] }, { baslik: "Çöp kutusu boşaltılsın mı?", metin: "Çöp kutusundaki 60 dosyanın tümü kalıcı olarak silinecek. Bu işlem geri alınamaz.", tamam: "Çöp kutusunu boşalt", iptal: "Vazgeç", tehlike: true });
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML/.test(KOD));
  assert.doesNotMatch(KOD, /\.style\./);
});

test("7: yeni görünür dizeler yalnız plandakiler (TR+EN çifti)", () => {
  for (const s of ["L('Çöp kutusu','Trash')", "L('Kütüphane','Library')", "L('24 saatten az kaldı','Less than a day left')", "L(g+' gün kaldı',g+' days left')",
    "L('bugün silindi','Deleted today')", "L('dün silindi','Deleted yesterday')", "L(g+' gün önce silindi','Deleted '+g+' days ago')",
    "L('En son silinen','Recently deleted')", "L(n+' dosya silindi, sonra bağlantı koptu. Kalanlar için yeniden boşalt.',(n===1?'1 file':n+' files')+' deleted, then the connection dropped. Empty the trash again for the rest.')"]) assert.ok(KOD.includes(s), s);
  for (const s of ["çöpe: ", "trashed ", "Bugün silinecek"]) assert.ok(!KOD.includes(s), "eski: " + s);
});

/* ---------- 8 ?v ---------- */
test("8 ?v: kutuphane TR/EN varlik-sayfa + varlik.css + varlik-cop; ai-video TR/EN aivideo-klip-arayuz + VCSS; eski (main, dal ve ara) sürüm yok", () => {
  /* güncel sürümler (ktux10 #1280 üstüne, en yüksek +1); eski üç sürüm her yerde yok */
  const G = { "varlik-sayfa.js": 58, "varlik.css": 51, "varlik-cop.js": 10, "aivideo-klip-arayuz.js": 51 }; /* ktux12 rebase: en yüksek +1; ktux11b: sayfa/css/klip +1; ktux11b inceleme: +1 */
  const eski = (ad) => [1, 2, 3].map((k) => ad + "?v=f" + (G[ad] - k) + "\"");
  assert.ok(SAYFA.startsWith("/* varlik-sayfa.js?v=f" + G["varlik-sayfa.js"] + " ") && oku("assets/varlik.css").startsWith("/* varlik.css?v=f" + G["varlik.css"] + " ") && COP.startsWith("/* varlik-cop.js?v=f" + G["varlik-cop.js"] + " "));
  for (const p of ["kutuphane.html", "en/library.html"]) {
    const h = oku(p);
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/varlik.css?v=f' + G["varlik.css"] + '">'), p);
    assert.ok(h.includes('<script src="/assets/varlik-sayfa.js?v=f' + G["varlik-sayfa.js"] + '" defer></script>'), p);
    assert.ok(h.includes('<script src="/assets/varlik-cop.js?v=f' + G["varlik-cop.js"] + '" defer></script>'), p);
    for (const e of [...eski("varlik.css"), ...eski("varlik-sayfa.js"), ...eski("varlik-cop.js")]) assert.ok(!h.includes(e), p + " eski " + e);
  }
  for (const p of ["ai-video.html", "en/ai-video.html"]) {
    const h = oku(p);
    assert.ok(h.includes('<script src="/assets/aivideo-klip-arayuz.js?v=f' + G["aivideo-klip-arayuz.js"] + '" defer></script>'), p);
    for (const e of eski("aivideo-klip-arayuz.js")) assert.ok(!h.includes(e), p + " eski " + e);
  }
  assert.ok(oku("assets/aivideo-klip-arayuz.js").includes("VCSS = '/assets/varlik.css?v=f" + G["varlik.css"] + "'"));
});
