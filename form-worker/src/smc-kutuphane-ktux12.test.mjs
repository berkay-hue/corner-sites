// node --test src/smc-kutuphane-ktux12.test.mjs — Kütüphane ktux12 (28.12): Seç kipi ve toplu işlem. Yalnız istemci (varlik-sayfa.js f40,
// varlik-cop.js f8, varlik.css f35 + VCSS eşi aivideo-klip-arayuz.js f34; ktux13 #1281 üstüne; kutuphane.html / en/library.html / ai-video TR+EN yalnız ?v).
// Sunucu (W: POST /app/varlik/cop-tasi ktux3, /sil yarim/budanan ktux2) ve varlik.js (V) değişmez; hak/kota/ödeme/yasal metinler bayt bayt aynı.
// 1 UX-11 seçim rozeti + 390 tek satır çubuk · 2 HI-7 tek istek (50'lik parça, 404 → sıralı) + "Taşınıyor…" · 3 VE-5 "Görünen n dosyayı seç"
// 4 VE-6 kısmi sonuç tek cümle (taşıma + geri alma kota) · 5 VE-2 budama cümlesi + sayaç · 6 VE-1 yarım satır "“ad” kaldırıldı." · 7 ?v
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const SAYFA = oku("assets/varlik-sayfa.js"), COP = oku("assets/varlik-cop.js"), CSS_HAM = oku("assets/varlik.css");
const KOD = SAYFA.replace(/\/\*[\s\S]*?\*\//g, ""), CSS = CSS_HAM.replace(/\/\*[\s\S]*?\*\//g, "");
const bekle = async (n = 20) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };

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
const Lf = (en) => (tr, e) => (en ? e : tr);
/* süslü parantez sayarak (CSS'te tırnak sayımı gerekmez) */
const blok = (css, i) => { let der = 0; for (let j = css.indexOf("{", i); j < css.length; j++) { if (css[j] === "{") der++; else if (css[j] === "}" && --der === 0) return css.slice(i, j + 1); } throw new Error("kapanmadı"); };
const medyaBloklari = (css, sorgu) => { const r = []; let i = -1; while ((i = css.indexOf("@media " + sorgu + "{", i + 1)) >= 0) r.push(blok(css, i)); return r; };
const js = (x) => JSON.parse(JSON.stringify(x));

/* ---------- varlik-cop.js sahte fetch ile ---------- */
function copKur(yanit) {
  const cagri = [];
  const fetch = (url, o) => {
    cagri.push({ url: url.replace("https://api.ornek.test", ""), method: o.method, body: o.body ? JSON.parse(o.body) : null });
    const r = yanit(cagri.at(-1), cagri.length);
    if (r === "AG") return Promise.reject(new Error("ag"));
    return Promise.resolve({ ok: r.s >= 200 && r.s < 300, status: r.s, json: () => Promise.resolve(r.j) });
  };
  const depo = { getItem: (k) => (k === "smc-oturum" ? "A".repeat(43) : null) };
  const ctx = { window: {}, document: { querySelector: (s) => (s === 'meta[name="api-base"]' ? { getAttribute: () => "https://api.ornek.test" } : null) },
    sessionStorage: depo, localStorage: depo, fetch, AbortController, setTimeout, clearTimeout, Promise, JSON, encodeURIComponent, String, Array, Number, Math };
  vm.createContext(ctx);
  vm.runInContext(COP, ctx);
  return { VC: ctx.window.smcVarlikCop, cagri, ctx };
}
const ids = (n, bas = 1000) => Array.from({ length: n }, (_, i) => String(bas - i));
/* sunucu ikizi (W copTasi): yarim id'ler kalıcı silinir, diğerleri taşınır; budanan/kalici isteğe göre */
const copTasiYanit = ({ yarim = [], budanan = 0, kalici = [] } = {}) => (c) => {
  const g = c.body.ids, y = g.filter((i) => yarim.includes(i)), t = g.filter((i) => !yarim.includes(i));
  return { s: 200, j: { ok: true, tasinan: t, yarim: y, kalici: kalici.filter((i) => t.includes(i)), budanan, kalan_gun: 30 } };
};

/* ---------- 1 UX-11 ---------- */
test("1 UX-11: kartta gerçek onay kutusu (ad 'Seç: {ad}') + aria-hidden 24 px rozet (✓ ikonu); C: halka / --ink zemin, görünmez input alanı kaplar, forced Highlight", () => {
  /* ktux11b: onay kutusu kartla kurulur (kip dışında işaretsiz, C gizler) */
  assert.ok(KOD.includes("cb.checked=S.secKip&&S.secili.has(id);ekle(cs,cb,ekle(el('span','vk-sec__rozet',null,{'aria-hidden':'true'}),ikon('tik')));"));
  assert.ok(KOD.includes("'aria-label':L('Seç: ','Select: ')+ad"), "erişilebilir ad aynen");
  assert.ok(KOD.includes("tik:['M5.5 12.5l4 4 9-9']"));
  for (const s of [".vk-sec>input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}",
    ".vk-sec__rozet{display:grid;place-items:center;width:24px;height:24px;border:2px solid var(--ink2);border-radius:var(--ck-r-full);background:var(--surface);pointer-events:none}",
    "#vk-kok .vk-sec__rozet>.ikon{width:16px;height:16px;stroke:var(--surface);stroke-width:2.5;visibility:hidden}",
    ".vk-sec>input:checked+.vk-sec__rozet{border-color:var(--ink);background:var(--ink)}",
    "#vk-kok .vk-sec>input:checked+.vk-sec__rozet>.ikon{visibility:inherit}",
    ".vk-sec>input:focus-visible+.vk-sec__rozet{outline:var(--odak-kalin) solid var(--focus);outline-offset:var(--odak-aralik)}"]) assert.ok(CSS.includes(s), s);
  assert.ok(!/\.vk-sec\{[^}]*background/.test(CSS), "beyaz kare zemin kalktı (rozet kendi zeminini taşır)");
  const f = medyaBloklari(CSS, "(forced-colors:active)").join("\n");
  for (const s of [".vk-sec__rozet{forced-color-adjust:none;border-color:CanvasText;background:Canvas}", ".vk-sec>input:checked+.vk-sec__rozet{border-color:Highlight;background:Highlight}",
    "#vk-kok .vk-sec__rozet>.ikon{stroke:HighlightText}", ".vk-toplu-sil{forced-color-adjust:none}", "#vk-kok .btn.vk-toplu-sil>.ikon{stroke:currentColor}"]) assert.ok(f.includes(s), "forced " + s);
  /* açık temada amber kenar/halka yok (STD:189): rozet ve çubuk --accent kullanmaz */
  assert.ok(!/vk-sec[^{]*\{[^}]*--accent/.test(CSS) && !/vk-secbar[^{]*\{[^}]*--accent/.test(CSS) && !/vk-toplu-sil[^{]*\{[^}]*--accent/.test(CSS));
});

test("1 UX-11: Seç çubuğu — 'n seçildi', çöp ikonu + sayı (ad 'Çöp kutusuna taşı (n)'), ⋯ (Tümünü seç / Seçimi temizle; kit liste, yukarı açılır), × (ad 'Vazgeç'); DOM sırası", () => {
  assert.ok(KOD.includes("ekle(secBar,secSayi,ekle(el('div','vk-secbar__eylem'),tumB,topluSil,secDigerA,secVaz));"));
  assert.ok(KOD.includes("ekle(topluSil,ikon('cop'),topluUzun,topluKisa);"));
  assert.ok(KOD.includes("var secVaz=el('button','btn btn-cizgi btn-kucuk vk-secbar__vaz',null,{type:'button',id:'vk-sec-vaz','aria-label':L('Vazgeç','Cancel')});"));
  assert.ok(KOD.includes("ekle(secVaz,ikon('kapat'),el('span','vk-secbar__vaz-metin',L('Vazgeç','Cancel')));"));
  assert.ok(KOD.includes("'data-ck-acilir':'','data-ck-acilir-liste':'','aria-controls':'vk-sec-diger-panel','aria-expanded':'false','aria-label':L('Diğer','More')"));
  assert.ok(KOD.includes("var secTumOge=el('button','ck-acilir__oge',L('Tümünü seç','Select all'),{type:'button','data-sec':'tum'});"));
  assert.ok(KOD.includes("var secTemizOge=el('button','ck-acilir__oge',L('Seçimi temizle','Clear selection'),{type:'button','data-sec':'temizle'});"));
  /* ≥561: ⋯ ve sayı gizli, Vazgeç'te × yok; panel yukarı */
  for (const s of [".vk-secbar__diger,.vk-toplu-sil__kisa{display:none}", ".vk-secbar__diger[hidden]{display:none}", "#vk-kok .vk-secbar__vaz>.ikon{display:none}",
    ".vk-secbar__panel{top:auto;bottom:calc(100% + var(--s1));transform-origin:bottom right}", '#vk-kok .vk-toplu-sil[aria-busy="true"]>.ikon{display:none}']) assert.ok(CSS.includes(s), s);
  /* ≤560: tek satır (nowrap), dolgu --s2 (44 + 2 × 8 + kenarlık ≤ 64), metinler gizli, sayı ve ikonlar görünür, meşgulken uzun metin */
  const m = medyaBloklari(CSS, "(max-width:560px)").find((b) => b.includes(".vk-secbar{"));
  assert.ok(m, "≤560 Seç çubuğu bloğu");
  for (const s of [".vk-secbar{flex-wrap:nowrap;gap:var(--s2);padding:var(--s2) var(--s2) var(--s2) var(--s3)}", ".vk-secbar__sayi{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".vk-secbar__eylem{flex:none;flex-wrap:nowrap}", ".vk-secbar__tum,.vk-toplu-sil__uzun,.vk-secbar__vaz-metin{display:none}", ".vk-secbar__diger{display:inline-flex}", ".vk-toplu-sil__kisa{display:inline}",
    ".vk-toplu-sil--mesgul .vk-toplu-sil__uzun{display:inline}", ".vk-toplu-sil--mesgul .vk-toplu-sil__kisa{display:none}",
    ".vk-secbar__vaz,.vk-secbar__diger .btn{min-width:var(--dokunma);padding-inline:0;justify-content:center}"]) assert.ok(m.includes(s), "≤560 " + s);
  /* dokunmatik/dar 44 px kuralı aynen (çubuktaki düğmeler) */
  assert.ok(CSS.includes(".vk-secbar .btn"));
});

/* seciliGuncelle düzeneği: gerçek işlev + tumMetin */
function guncelKur({ en = false, ogeler = 3, secili = [], sonraki = null, copVar = true } = {}) {
  const o = (ad) => ({ ad, hidden: false, ozn: {}, textContent: "", odak: 0, setAttribute(k, v) { this.ozn[k] = String(v); }, getAttribute(k) { return k in this.ozn ? this.ozn[k] : null; }, removeAttribute(k) { delete this.ozn[k]; }, contains: () => false, focus() { this.odak++; } });
  const g = Array.from({ length: ogeler }, (_, i) => ({ id: String(i + 1) }));
  const ctx = vm.createContext({ L: Lf(en), d: { activeElement: null }, S: { secili: new Set(secili), secKip: true, ogeler: g, sonraki }, str: (x) => (x == null ? "" : String(x)),
    gorunen: () => g, kalir: () => true, secilir: () => true, copVar: () => copVar, digerEsle() {},
    secSayi: o("secSayi"), tumB: o("tumB"), secTumOge: o("secTumOge"), secTumLi: o("secTumLi"), secTemizLi: o("secTemizLi"), secDigerA: o("secDigerA"), secDigerB: o("secDigerB"), secDigerP: { ...o("secDigerP"), hidden: true },
    secVaz: o("secVaz"), topluUzun: o("topluUzun"), topluKisa: o("topluKisa"), topluSil: o("topluSil"), secBar: { ...o("secBar"), classList: { toggle() {} } }, secKipB: o("secKipB") });
  vm.runInContext(kes(KOD, "function tumMetin(") + "var topluMesgul=false;" + kes(KOD, "function seciliGuncelle(") + ";this.f=seciliGuncelle;this.m=function(v){topluMesgul=v}", ctx);
  return ctx;
}
test("1 UX-11 + 3 VE-5: sayı 'n seçildi' (EN 'n selected'); toplu düğmenin adı ve görünen sayı; ⋯ öğeleri seçime göre; S.sonraki varken 'Görünen n dosyayı seç' / 'Select the n shown'", () => {
  for (const en of [false, true]) {
    const c = guncelKur({ en, secili: ["1", "2"] }); c.f();
    assert.equal(c.secSayi.textContent, en ? "2 selected" : "2 seçildi");
    assert.equal(c.topluSil.getAttribute("aria-label"), en ? "Move to trash (2)" : "Çöp kutusuna taşı (2)");
    assert.equal(c.topluUzun.textContent, en ? "Move to trash (2)" : "Çöp kutusuna taşı (2)"); assert.equal(c.topluKisa.textContent, "2");
    assert.equal(c.tumB.textContent, en ? "Select all" : "Tümünü seç"); assert.equal(c.secTumLi.hidden, false); assert.equal(c.secTemizLi.hidden, false); assert.equal(c.secDigerA.hidden, false);
    const h = guncelKur({ en, secili: ["1", "2", "3"] }); h.f();
    assert.equal(h.tumB.textContent, en ? "Clear selection" : "Seçimi temizle"); assert.equal(h.secTumLi.hidden, true, "hepsi seçiliyken Tümünü seç yok");
    const s = guncelKur({ en, ogeler: 50, sonraki: "950" }); s.f();
    assert.equal(s.tumB.textContent, en ? "Select the 50 shown" : "Görünen 50 dosyayı seç"); assert.equal(s.secTumOge.textContent, s.tumB.textContent);
    assert.equal(s.secTemizLi.hidden, true, "seçim yokken Seçimi temizle yok"); assert.ok("disabled" in s.topluSil.ozn);
    const e = guncelKur({ en, copVar: false, secili: ["1"] }); e.f(); assert.equal(e.topluSil.getAttribute("aria-label"), en ? "Delete (1)" : "Sil (1)", "eski worker metni aynen");
    /* meşgulken metin ve ad ezilmez */
    const b = guncelKur({ en, secili: ["1"] }); b.m(true); b.topluUzun.textContent = "X"; b.f(); assert.equal(b.topluUzun.textContent, "X");
  }
});
test("1 odak: Seç ⋯'ten açılınca çubuğun ilk görünen seçim denetimine (≥561 Tümünü seç, ≤560 çubuk ⋯); ⋯ öğeleri seçer/temizler, odak ⋯'e; genişleyince açık panel kapanır", () => {
  assert.ok(KOD.includes("function secIlk(){return gorunurMu(tumB)?tumB:gorunurMu(secDigerB)?secDigerB:secVaz}"));
  assert.ok(KOD.includes("secTumOge.addEventListener('click',function(){tumSec('tum');secDigerB.focus()});"));
  assert.ok(KOD.includes("secTemizOge.addEventListener('click',function(){tumSec('temizle');secDigerB.focus()});"));
  const t = kes(KOD, "function tumSec(");
  assert.ok(t.includes("if(kip==='temizle')S.secili.clear();") && t.includes("if(hepsi&&kip!=='tum')S.secili.delete(str(v.id));else S.secili.add(str(v.id))"));
  const k = kes(KOD, "function digerKapat(");
  assert.ok(k.includes("if(dar()){if(d.activeElement===tumB&&gorunurMu(secDigerB))secDigerB.focus()}"));
  assert.ok(k.includes("if(!secDigerP.hidden){secDigerB.click();if(!secDigerP.hidden){secDigerP.hidden=true;secDigerB.setAttribute('aria-expanded','false')}}if(so&&gorunurMu(tumB))tumB.focus()"));
  assert.ok(KOD.includes("if(!CK){secDigerB.addEventListener('click',"), "kit yoksa yedek");
});

/* ---------- 2 HI-7 + 5 VE-2 + 6 VE-1: varlik-cop.js ---------- */
test("2 HI-7: 10 dosya tek POST /app/varlik/cop-tasi {ids:[sayı]}; 70 dosya 50 + 20 (iki istek, sırayla); toplu() true; sayaç + tasinan", async () => {
  const { VC, cagri } = copKur(copTasiYanit());
  const r = await VC.copeTasiToplu(ids(10));
  assert.equal(cagri.length, 1); assert.equal(cagri[0].url, "/app/varlik/cop-tasi"); assert.equal(cagri[0].method, "POST");
  assert.deepEqual(cagri[0].body, { ids: ids(10).map(Number) });
  assert.equal(r.uc, true); assert.deepEqual(js(r.tasinan), ids(10)); assert.equal(VC.toplu(), true); assert.equal(VC.destek(), true); assert.equal(VC.adet(), 10);
  const b = copKur(copTasiYanit());
  const r2 = await b.VC.copeTasiToplu(ids(70));
  assert.equal(b.cagri.length, 2); assert.equal(b.cagri[0].body.ids.length, 50); assert.equal(b.cagri[1].body.ids.length, 20);
  assert.deepEqual(b.cagri[1].body.ids, ids(70).slice(50).map(Number)); assert.equal(r2.tasinan.length, 70); assert.equal(b.VC.adet(), 70);
});
test("2 HI-7: uç 404 → {uc:false}, toplu() false ve oturumda bir daha denenmez; sayı olmayan id (örnek kip) istek atmaz", async () => {
  const { VC, cagri } = copKur(() => ({ s: 404, j: { ok: false, error: "not_found" } }));
  assert.deepEqual(JSON.parse(JSON.stringify(await VC.copeTasiToplu(ids(70)))), { uc: false });
  assert.equal(cagri.length, 1, "ilk parça 404 → ikinci parça gitmez"); assert.equal(VC.toplu(), false); assert.equal(VC.adet(), 0);
  assert.deepEqual(JSON.parse(JSON.stringify(await VC.copeTasiToplu(ids(3)))), { uc: false }); assert.equal(cagri.length, 1, "404 sonrası istek yok");
  const o = copKur(copTasiYanit());
  assert.equal((await o.VC.copeTasiToplu(["o1", "o2"])).uc, false); assert.equal((await o.VC.copeTasiToplu(["12", "007"])).uc, false); assert.equal(o.cagri.length, 0);
});
test("4 VE-6: parça hatası (500 / ağ) → o parça basarisiz, diğerleri taşınır; ilk hata döner", async () => {
  const { VC } = copKur((c, n) => (n === 2 ? { s: 500, j: { ok: false, error: "server" } } : copTasiYanit()(c)));
  const r = await VC.copeTasiToplu(ids(70));
  assert.equal(r.tasinan.length, 50); assert.deepEqual(js(r.basarisiz), ids(70).slice(50)); assert.equal(r.hata._s, 500); assert.equal(VC.adet(), 50);
  const a = copKur((c, n) => (n === 1 ? "AG" : copTasiYanit()(c)));
  const r2 = await a.VC.copeTasiToplu(ids(60));
  assert.equal(r2.uc, true); assert.equal(r2.basarisiz.length, 50); assert.equal(r2.tasinan.length, 10); assert.equal(r2.hata.error, "network");
});
test("5 VE-2: budanan sayaçtan düşer — toplu max(0, sayi + tasinan − budanan), kalici ⊂ tasinan; tekil /sil max(0, sayi + 1 − budanan)", async () => {
  const { VC } = copKur(copTasiYanit({ budanan: 2, kalici: [1000, 999, 5] }));
  const r = await VC.copeTasiToplu(ids(4));
  assert.equal(r.budanan, 2); assert.deepEqual(js(r.kalici), ["1000", "999"], "yalnız taşınanlar (istekteki sırayla, dize)"); assert.equal(VC.adet(), 2);
  const t = copKur(() => ({ s: 200, j: { ok: true, id: 1, silindi: true, cop: true, kalan_gun: 30, budanan: 3 } }));
  await t.VC.copeTasi("1"); assert.equal(t.VC.adet(), 0, "max(0, 0 + 1 − 3)");
  const u = copKur(() => ({ s: 200, j: { ok: true, id: 1, silindi: true, cop: true, kalan_gun: 30, budanan: 0 } }));
  await u.VC.copeTasi("1"); await u.VC.copeTasi("2"); assert.equal(u.VC.adet(), 2, "budanan 0 → +1");
  assert.ok(COP.includes("sayi=Math.max(0,sayi+1-budananAl(j))") && COP.includes("sayi=Math.max(0,sayi+t.length-b);"));
});
test("6 VE-1: tekil yarim:true → kalici false + yarim, sayaç artmaz, destek true; toplu yarim[] sayılmaz", async () => {
  const { VC } = copKur(() => ({ s: 200, j: { ok: true, id: 7, silindi: true, cop: true, yarim: true, kalan_gun: 0, budanan: 0 } }));
  const j = await VC.copeTasi("7");
  assert.equal(j.kalici, false); assert.equal(j.yarim, true); assert.equal(VC.adet(), 0); assert.equal(VC.destek(), true);
  const b = copKur(copTasiYanit({ yarim: [995] }));
  const r = await b.VC.copeTasiToplu(ids(6));
  assert.deepEqual(js(r.yarim), ["995"]); assert.equal(r.tasinan.length, 5); assert.equal(b.VC.adet(), 5);
});

/* ---------- sayfa: copeTasiCalis + copOzet + geriAlCalis ---------- */
/* kt2ux2: iyimser silmenin gerçek yardımcıları (islem kaydı, sıra, hata bildirimi) */
const SIRA_KOD = "var islem=new Map(),kotaNo=0,copSira=Promise.resolve();" + ["gizliMi", "kalir", "gorunurKartlar", "sonrakiKart", "ogeGizle", "geriGoster", "siraya", "kotaYeni", "erkenBitir", "ondenIste"]
  .map((x) => kes(KOD, "function " + x + "(")).join("\n");
function calisKur({ en = false, vc, ogeler = 10, kitIds = [], geri = null } = {}) {
  const ol = Array.from({ length: ogeler }, (_, i) => ({ id: String(1000 - i), ad: "dosya-" + (i + 1) + ".png", durum: i === 5 ? "yukleniyor" : "hazir" }));
  const kayit = { toast: [], bildir: [], hata: [], kit: [], liste: 0, sil: [], mesgul: [], sayac: 0, geri: [] };
  const o = (ad) => ({ ad, ozn: {}, sinif: new Set(), textContent: "", setAttribute(k, v) { this.ozn[k] = String(v); }, getAttribute(k) { return k in this.ozn ? this.ozn[k] : null; }, removeAttribute(k) { delete this.ozn[k]; },
    classList: { add(k) { kayit.sinif = (kayit.sinif || new Set()).add(k); }, remove(k) { kayit.sinif && kayit.sinif.delete(k); } }, focus() { kayit.odak = ad; } });
  const topluSil = o("topluSil"), topluUzun = o("topluUzun"), h = o("h");
  const ctx = vm.createContext({
    L: Lf(en), DIL: en ? "en" : "tr", str: (x) => (x == null ? "" : String(x)), d: { activeElement: null, body: { contains: () => true } },
    S: { secili: new Set(ol.map((v) => v.id)), secKip: true, ogeler: ol, kitIds }, VC: vc, V: { metin: (k) => "metin:" + k, blobBirak: (id) => kayit.kit.push("blob:" + id) },
    a: { bosMu: () => false, mesgul: (b, m) => { kayit.mesgul.push(m); return () => kayit.mesgul.push("bitti"); }, bildir: (m, t) => kayit.bildir.push([m, t]) },
    CK: { toast: (x) => kayit.toast.push(x) }, $: (s) => (s === "#h-kutuphane" ? h : null), $$: () => [], izgara: {},
    gorunen: () => ol.filter((v) => ctx.kalir(v)), yerinde: () => true, kartBul: () => null, kartTak() {}, kart: () => ({}), izgaraSonra() {}, durumSessiz() {}, ciz() {}, istekNo: 1, Map, bul: (id) => ol.find((v) => v.id === id) || null, birincil: () => null, secDonus: () => null,
    hataYaz: (j) => kayit.hata.push(j), tasiHataYaz: (j) => kayit.hata.push(j), kotaCiz() {}, silSor: (x) => kayit.sil.push(x), copSayac: () => kayit.sayac++, kitTazele: (x) => kayit.kit.push(x),
    yukleListe: () => { kayit.liste++; return Promise.resolve(true); }, secKipAyarla: (v) => { kayit.secKip = v; }, seciliGuncelle: () => {},
    geriAlCalis: (x) => kayit.geri.push(x), topluSil, topluUzun, topluMesgul: false, gorunurMu: (x) => !!x,
    proMu: (j) => !!j && j._s === 403, kilitGoster() {}, geriHata: (j) => kayit.hata.push(["geri", j]),
    /* ktux11 (HI-2): yerinde güncelleme — ayrıntı smc-kutuphane-ktux11 */
    ogeCikar: (x) => { kayit.cikar = (kayit.cikar || []).concat(x); }, ogeEkle: (x) => { kayit.ekle = (kayit.ekle || []).concat(x); return true; }, kotaTazele: () => { kayit.kota = (kayit.kota || 0) + 1; }, donusOdak: () => {},
  });
  vm.runInContext("var KIT_COP_M=L('Marka kitinden de kalktı; geri alırsan döner.','It was also removed from your brand kit; undo to bring it back.');" + SIRA_KOD +
    kes(KOD, "function copOzet(") + kes(KOD, "function copeTasiCalis(") + ";this.f=copeTasiCalis;this.ozet=copOzet;this.toast=function(){return 0}", ctx);
  if (geri) vm.runInContext(kes(KOD, "function geriAlCalis(") + ";this.g=geriAlCalis", ctx);
  return { ctx, kayit, ol, topluSil, topluUzun };
}
const sahteVC = ({ toplu = null, topluYanit, tekil = () => ({ ok: true, silindi: true, cop: true, kalici: false, budanan: 0 }) } = {}) => {
  const c = { toplu: 0, tekil: [] };
  return { c, toplu: () => toplu, copeTasiToplu: (x) => { c.toplu++; return Promise.resolve(topluYanit(x)); }, copeTasi: (id) => { c.tekil.push(id); return Promise.resolve(tekil(id)); }, destek: () => true };
};
test("2 HI-7: sayfa — birden çok dosyada tek toplu çağrı, meşgul 'Taşınıyor…' (görünen + ad + duyuru), bitince geri; tek dosya /sil; 404 → sıralı", async () => {
  for (const en of [false, true]) {
    const v = sahteVC({ topluYanit: (x) => ({ uc: true, tasinan: x, yarim: [], kalici: [], budanan: 0, basarisiz: [], hata: null }) });
    const t = calisKur({ en, vc: v }), sec = t.ol.map((x) => x.id);
    t.ctx.f(sec, t.topluSil);
    assert.equal(t.topluUzun.textContent, en ? "Moving…" : "Taşınıyor…"); assert.equal(t.topluSil.getAttribute("aria-label"), en ? "Moving…" : "Taşınıyor…");
    assert.equal(t.kayit.mesgul[0], en ? "Moving…" : "Taşınıyor…"); assert.ok(t.kayit.sinif.has("vk-toplu-sil--mesgul"));
    await bekle();
    assert.equal(v.c.toplu, 1); assert.equal(v.c.tekil.length, 0, "tekil istek yok");
    assert.ok(!t.kayit.sinif.has("vk-toplu-sil--mesgul")); assert.equal(t.kayit.mesgul.at(-1), "bitti");
    assert.equal(t.kayit.toast[0].metin, en ? "10 files moved to trash." : "10 dosya çöp kutusuna taşındı."); assert.equal(t.kayit.toast[0].eylem, en ? "Undo" : "Geri al");
    t.kayit.toast[0].eylemFn(); assert.deepEqual(js(t.kayit.geri[0]), sec);
  }
  const y = sahteVC({ topluYanit: () => ({ uc: false }) }), t = calisKur({ vc: y });
  t.ctx.f(t.ol.map((x) => x.id), t.topluSil); await bekle(60);
  assert.equal(y.c.toplu, 1); assert.equal(y.c.tekil.length, 10, "uç yok → sıralı /sil");
  const z = sahteVC({ toplu: false, topluYanit: () => { throw new Error("çağrılmamalı"); } }), u = calisKur({ vc: z });
  u.ctx.f(u.ol.map((x) => x.id), u.topluSil); await bekle(60); assert.equal(z.c.toplu, 0, "toplu() false → doğrudan sıralı");
  const w = sahteVC({ topluYanit: () => { throw new Error("tek dosyada toplu yok"); } }), q = calisKur({ vc: w });
  q.ctx.f(["1000"], {}); await bekle(); assert.deepEqual(js(w.c.tekil), ["1000"]);
  assert.equal(q.kayit.toast[0].metin, "“dosya-1.png” çöp kutusuna taşındı.");
});
test("4 VE-6: kısmi taşıma tek cümle (TR/EN) — Geri al yalnız taşınanlar için, taşınamayanlar seçili kalır, ayrı hata yok", async () => {
  for (const en of [false, true]) {
    const v = sahteVC({ topluYanit: (x) => ({ uc: true, tasinan: x.slice(0, 3), yarim: [], kalici: [], budanan: 0, basarisiz: x.slice(3, 5), hata: { _s: 500 } }) });
    const t = calisKur({ en, vc: v, ogeler: 5 });
    t.ctx.f(t.ol.map((x) => x.id), t.topluSil); await bekle();
    assert.equal(t.kayit.toast.length, 1); assert.equal(t.kayit.hata.length, 0, "ayrı hata kartı yok");
    assert.equal(t.kayit.toast[0].metin, en ? "3 files moved to trash, 2 files could not be moved." : "3 dosya çöp kutusuna taşındı, 2 dosya taşınamadı.");
    assert.equal(t.kayit.toast[0].tur, "bilgi"); t.kayit.toast[0].eylemFn(); assert.deepEqual(js(t.kayit.geri[0]), ["1000", "999", "998"]);
    assert.deepEqual([...t.ctx.S.secili], ["997", "996"], "taşınamayanlar seçili");
    /* inceleme (#1): yeniden denemek için odak (ve bildirim kapanınca dönüş) başlık değil Seç çubuğundaki çöp düğmesi */
    assert.equal(t.kayit.odak, "topluSil"); assert.equal(t.kayit.toast[0].odakGeri, t.topluSil);
  }
  /* hiçbiri taşınamadıysa bugünkü hata yolu */
  const h = sahteVC({ topluYanit: (x) => ({ uc: true, tasinan: [], yarim: [], kalici: [], budanan: 0, basarisiz: x, hata: { _s: 500 } }) }), t = calisKur({ vc: h, ogeler: 3 });
  t.ctx.f(t.ol.map((x) => x.id), t.topluSil); await bekle(); assert.equal(t.kayit.hata.length, 1); assert.equal(t.kayit.toast.length, 0);
  assert.ok(kes(KOD, "function copOzet(").includes("L(g+' dosya çöp kutusuna taşındı, '+f+' dosya taşınamadı.'"));
});
test("5 VE-2 + kalici: budama ikinci cümle (TR/EN, tekil/çoğul); aynı istekte budananlar için Geri al yok, sayıdan düşer", async () => {
  for (const en of [false, true]) {
    const v = sahteVC({ topluYanit: (x) => ({ uc: true, tasinan: x.slice(0, 4), yarim: [], kalici: x.slice(0, 2), budanan: 3, basarisiz: [], hata: null }) });
    const t = calisKur({ en, vc: v, ogeler: 4 });
    t.ctx.f(t.ol.map((x) => x.id), t.topluSil); await bekle();
    assert.equal(t.kayit.toast[0].metin, en ? "2 files moved to trash. The trash was full, so 3 files were permanently deleted." : "2 dosya çöp kutusuna taşındı. Çöp kutusu dolu olduğu için 3 dosya kalıcı olarak silindi.");
    t.kayit.toast[0].eylemFn(); assert.deepEqual(js(t.kayit.geri[0]), ["998", "997"], "geri alınabilir = tasinan − kalici");
    /* hepsi budandıysa: yalnız budama cümlesi, Geri al yok */
    const b = sahteVC({ topluYanit: (x) => ({ uc: true, tasinan: x.slice(0, 2), yarim: [], kalici: x.slice(0, 2), budanan: 1, basarisiz: [], hata: null }) });
    const u = calisKur({ en, vc: b, ogeler: 2 }); u.ctx.f(u.ol.map((x) => x.id), u.topluSil); await bekle();
    assert.equal(u.kayit.toast[0].metin, en ? "The trash was full, so 1 file was permanently deleted." : "Çöp kutusu dolu olduğu için 1 dosya kalıcı olarak silindi.");
    assert.equal(u.kayit.toast[0].eylem, undefined);
    /* inceleme (#2): budama (kalıcı silme) varken bilgi tonu; hepsi taşınınca odak başlığa */
    assert.equal(t.kayit.toast[0].tur, "bilgi"); assert.equal(u.kayit.toast[0].tur, "bilgi"); assert.equal(u.kayit.odak, "h");
  }
  /* tekil /sil budanan da söylenir */
  const s = sahteVC({ tekil: () => ({ ok: true, silindi: true, cop: true, kalici: false, budanan: 2 }) }), t = calisKur({ vc: s });
  t.ctx.f(["1000"], {}); await bekle(); assert.equal(t.kayit.toast[0].metin, "“dosya-1.png” çöp kutusuna taşındı. Çöp kutusu dolu olduğu için 2 dosya kalıcı olarak silindi.");
});
test("6 VE-1: yarım satır — tekil '“{ad}” kaldırıldı.' (EN 'removed'), Geri al yok; toplu yarim[] ayrı cümle, Geri al yalnız taşınanlara; ad metin olarak", async () => {
  for (const en of [false, true]) {
    const s = sahteVC({ tekil: () => ({ ok: true, silindi: true, cop: true, yarim: true, kalici: false, budanan: 0 }) }), t = calisKur({ en, vc: s });
    t.ctx.f(["995"], {}); await bekle();
    assert.equal(t.kayit.toast[0].metin, en ? "“dosya-6.png” removed." : "“dosya-6.png” kaldırıldı."); assert.equal(t.kayit.toast[0].eylem, undefined); assert.equal(t.kayit.toast[0].eylemFn, undefined);
    const v = sahteVC({ topluYanit: (x) => ({ uc: true, tasinan: x.filter((i) => i !== "995"), yarim: ["995"], kalici: [], budanan: 0, basarisiz: [], hata: null }) });
    const u = calisKur({ en, vc: v, ogeler: 7 }); u.ctx.f(u.ol.map((x) => x.id), u.topluSil); await bekle();
    assert.equal(u.kayit.toast[0].metin, en ? "6 files moved to trash. “dosya-6.png” removed." : "6 dosya çöp kutusuna taşındı. “dosya-6.png” kaldırıldı.");
    u.kayit.toast[0].eylemFn(); assert.ok(!u.kayit.geri[0].includes("995"));
  }
  /* inceleme (#3): birden çok yarım da aynı fiil — "n dosya kaldırıldı." / "n files removed." */
  const t = calisKur({ vc: sahteVC() });
  assert.equal(t.ctx.ozet({ geri: [], yarim: ["1", "2"], basarisiz: 0, budanan: 0 }, {}, new Set()), "2 dosya kaldırıldı.");
  assert.equal(calisKur({ en: true, vc: sahteVC() }).ctx.ozet({ geri: [], yarim: ["1", "2"], basarisiz: 0, budanan: 0 }, {}, new Set()), "2 files removed.");
  /* eski onaylı yol (destek bilinmezken): yarım yanıt Geri al listesine girmez */
  assert.ok(KOD.includes("if(VC&&j.kalici===false&&j.yarim!==true)copa.push(id)"));
  assert.ok(!/\.innerHTML|insertAdjacentHTML|\.style\b/.test(KOD), "ad textContent ile (toast metni), HTML dizesi / satır içi stil yok");
});
test("4 VE-6 [hak/ödeme]: geri alma kota dolunca '3 dosya geri alındı. 2 dosya kota dolu olduğu için çöp kutusunda kaldı.' (EN); hiç dönmezse var olan kota metni aynen", async () => {
  const kurGeri = (en, sonuclar) => {
    let i = 0;
    const vc = { geriAl: () => Promise.resolve(sonuclar[i++] || { ok: true, varlik: {} }) };
    const t = calisKur({ en, vc: sahteVC(), geri: true }); t.ctx.VC = vc; return t;
  };
  for (const en of [false, true]) {
    const k = { ok: false, _s: 409, error: "kota", neden: "adet", max: 250 };
    const t = kurGeri(en, [{ ok: true, varlik: {} }, { ok: true, varlik: {} }, { ok: true, varlik: {} }, k]);
    assert.equal(await t.ctx.g(["1", "2", "3", "4", "5"]), 3);
    assert.deepEqual(js(t.kayit.bildir), [[en ? "3 files restored. 2 files stayed in the trash because storage is full." : "3 dosya geri alındı. 2 dosya kota dolu olduğu için çöp kutusunda kaldı.", "hata"]]);
    assert.ok(!/250|500/.test(t.kayit.bildir[0][0]), "sınır sayısı yazılmaz");
    const s = kurGeri(en, [k]); await s.ctx.g(["1", "2"]); assert.deepEqual(js(s.kayit.hata), [["geri", k]], "hiç dönmediyse geriHata (var olan kota metni)");
  }
  /* var olan kota metinleri bayt bayt aynı */
  assert.ok(KOD.includes("if(j&&j._s===409&&j.error==='kota'){a.bildir(L('Kota dolu: geri yüklemek için önce kütüphaneden dosya silerek yer aç.','Storage is full: delete files from the library first to make room.'),'hata');return}"));
  assert.ok(KOD.includes("var KOTA_DOLU_M=L('Kota dolu: kullanmadığın dosyaları silerek yer aç. Silinen dosyalar kotaya sayılmaz.',"));
});
test("yeni dizeler yalnız plandakiler (TR+EN çifti); hak/fiyat/viral alanına girilmez", () => {
  for (const s of ["L(n+' seçildi',n+' selected')", "L('Görünen '+gor.length+' dosyayı seç','Select the '+gor.length+' shown')", "L('Taşınıyor…','Moving…')",
    "L('Çöp kutusu dolu olduğu için '+b+' dosya kalıcı olarak silindi.'", "L('“'+adlar[r.yarim[0]]+'” kaldırıldı.','“'+adlar[r.yarim[0]]+'” removed.')", "L(y+' dosya kaldırıldı.',y+' files removed.')",
    "L(donen+' dosya geri alındı. '+kalan+' dosya kota dolu olduğu için çöp kutusunda kaldı.'"]) assert.ok(KOD.includes(s), s);
  assert.ok(!/kilitliMi|viral|fiyat|odeme|ödeme/i.test(kes(KOD, "function copOzet(") + kes(KOD, "function copeTasiCalis(") + COP.slice(COP.indexOf("function copeTasiToplu("))));
});

/* ---------- 7 ?v ---------- */
test("7 ?v: varlik-sayfa f40, varlik-cop f8, varlik.css f35 (TR/EN), aivideo-klip-arayuz f34 + VCSS f35 (ai-video TR/EN); başlıklar; eski sürüm yok", () => {
  for (const p of ["kutuphane.html", "en/library.html"]) {
    const h = oku(p);
    for (const s of ['<link rel="stylesheet" href="/assets/varlik.css?v=f46">', '<script src="/assets/varlik-cop.js?v=f10" defer></script>', '<script src="/assets/varlik-sayfa.js?v=f55" defer></script>']) assert.ok(h.includes(s), p + " " + s);
    for (const e of ["varlik.css?v=f32", "varlik.css?v=f33", "varlik.css?v=f34", "varlik-cop.js?v=f5", "varlik-cop.js?v=f6", "varlik-cop.js?v=f7", "varlik-sayfa.js?v=f37", "varlik-sayfa.js?v=f38", "varlik-sayfa.js?v=f39"]) assert.ok(!h.includes(e), p + " eski " + e);
  }
  for (const p of ["ai-video.html", "en/ai-video.html"]) { const h = oku(p); assert.ok(h.includes('<script src="/assets/aivideo-klip-arayuz.js?v=f45" defer></script>') && !h.includes("aivideo-klip-arayuz.js?v=f31") && !h.includes("aivideo-klip-arayuz.js?v=f32") && !h.includes("aivideo-klip-arayuz.js?v=f33"), p); }
  assert.ok(oku("assets/aivideo-klip-arayuz.js").includes("VCSS = '/assets/varlik.css?v=f46'"));
  assert.ok(SAYFA.startsWith("/* varlik-sayfa.js?v=f55 ") && CSS_HAM.startsWith("/* varlik.css?v=f46 ") && COP.startsWith("/* varlik-cop.js?v=f10 "));
});
test("inceleme: Seç çubuğu bildirim yığınının üstünde; forced'ta pasif toplu düğme GrayText; 320'de meşgulken sayı; ⋯ paneli çubuğun sağ iç kenarında; ⋯ kitle kapanır", () => {
  const C = CSS_HAM;
  assert.ok(C.includes(".vk-secbar{inset-block-end:calc(var(--ck-toast-pay,0px) + clamp(0px,var(--ck-toast-pay,0px) * 1000,var(--s6)))}"));
  assert.ok(C.includes("html.ckb-acik:not(.pn-cekmece) .vk-secbar{inset-block-end:calc(var(--cerez-h,0px) + var(--s2) + var(--ck-toast-pay,0px) + clamp(0px,var(--ck-toast-pay,0px) * 1000,var(--s4)))}"));
  assert.ok(C.includes(".vk-secbar{inset-block-end:calc(var(--alt-bar) + env(safe-area-inset-bottom) + var(--cerez-h,0px) + var(--s2) + var(--ck-toast-pay,0px))}"));
  assert.ok(C.includes(".vk-toplu-sil:disabled{color:GrayText;border-color:GrayText}"));
  assert.ok(C.includes(".vk-secbar__panel{inset-inline-end:calc(-1 * (var(--dokunma) + var(--s2)))}"));
  const d360 = C.slice(C.lastIndexOf("@media (max-width:360px){"));
  assert.ok(d360.includes(".vk-toplu-sil--mesgul .vk-toplu-sil__uzun{display:none}") && d360.includes(".vk-toplu-sil--mesgul .vk-toplu-sil__kisa{display:inline}"));
  assert.ok(KOD.includes("if(secYok&&!secDigerP.hidden){if(secDigerA.contains(d.activeElement))secVaz.focus();if(!secDigerP.hidden){secDigerB.click();"));
});
