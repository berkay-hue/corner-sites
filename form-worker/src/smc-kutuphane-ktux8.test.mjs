// node --test src/smc-kutuphane-ktux8.test.mjs — Kütüphane ktux8 (28.12): üst bölge ve araç satırı (390 ilk ekran), kota dolu görünümü.
// Yalnız istemci (varlik-sayfa.js f33 + varlik.css f28 + VCSS eşi aivideo-klip-arayuz.js f27; kutuphane.html / en/library.html / ai-video
// TR+EN yalnız ?v); sunucu, varlik.js, hak-cip.js, kabuk ve "/" kısayolunun kabuk istisnası değişmez.
// 1 UX-9: arama kutusunda büyüteç + yer tutucu "Ad ya da etiket ara", görünür etiket ck-gizli, "/" ck-kbd yalnız fiziksel klavyede;
//   araç satırı ortalı tek hiza · 2 Ç3: ≤560'ta satır 1 arama + Sırala ikon (44 × 44, ad "Sırala: En yeni") + ⋯ "Diğer" (Seç, Çöp kutusu (n)),
//   satır 2 tür süzgeci; ≥561'de bugünkü düzen · 3 UX-12 [hak/ödeme]: kota doluyken Yükle btn-cizgi (pasif değil, panelde aynı kota
//   metni), birincil "Büyük dosyaları göster", çubuk --ck-warn; metinler bayt bayt aynı, plan bağlantısı / günlük sınır yok (K4/K5)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const SAYFA = oku("assets/varlik-sayfa.js");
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
const medya = (css, sorgu) => kes(css, "@media " + sorgu + "{");
const Lf = (en) => (tr, e) => (en ? e : tr);
function oge(ad, belge) {
  const o = { ad, hidden: false, ozn: {}, cocuk: [], sinif: new Set(), odak: 0, ust: null, _t: "", gorunur: true,
    classList: { add: (...k) => k.forEach((x) => o.sinif.add(x)), remove: (...k) => k.forEach((x) => o.sinif.delete(x)), toggle(k, on) { if (on === undefined) on = !o.sinif.has(k); if (on) o.sinif.add(k); else o.sinif.delete(k); }, contains: (k) => o.sinif.has(k) },
    setAttribute(k, v) { o.ozn[k] = String(v); }, getAttribute(k) { return k in o.ozn ? o.ozn[k] : null; }, removeAttribute(k) { delete o.ozn[k]; }, hasAttribute(k) { return k in o.ozn; },
    appendChild(x) { if (x.ust) x.ust.cocuk.splice(x.ust.cocuk.indexOf(x), 1); x.ust = o; o.cocuk.push(x); return x; },
    insertBefore(x, ref) { if (x.ust) x.ust.cocuk.splice(x.ust.cocuk.indexOf(x), 1); x.ust = o; const i = o.cocuk.indexOf(ref); o.cocuk.splice(i < 0 ? o.cocuk.length : i, 0, x); return x; },
    contains(x) { for (let y = x; y; y = y.ust) if (y === o) return true; return false; },
    getClientRects() { return o.gorunur && !o.hidden ? [1] : []; },
    focus() { o.odak++; if (belge) belge.activeElement = o; } };
  Object.defineProperty(o, "firstChild", { get() { return o.cocuk[0] || null; } });
  Object.defineProperty(o, "lastChild", { get() { return o.cocuk[o.cocuk.length - 1] || null; } });
  Object.defineProperty(o, "className", { get() { return [...o.sinif].join(" "); }, set(v) { o.sinif = new Set(String(v).split(/\s+/).filter(Boolean)); } });
  Object.defineProperty(o, "textContent", { get() { return o._t; }, set(v) { o._t = String(v); } });
  return o;
}

/* ---------- 1 UX-9: arama kutusu ---------- */
test("1 UX-9: büyüteç + yer tutucu her cihazda (TR/EN), etiket ck-gizli (label aynen), '/' ck-kbd aria-hidden; 'Kısayol: /' kalktı", () => {
  assert.ok(KOD.includes("'aria-keyshortcuts':'/',placeholder:L('Ad ya da etiket ara','Search name or tag')});"), "yer tutucu öznitelikte, matchMedia koşulu yok");
  assert.ok(!KOD.includes("Kısayol: /") && !KOD.includes("Shortcut: /") && !KOD.includes("araI.placeholder="));
  assert.ok(KOD.includes("ekle(araK,el('label','ck-gizli',L('Ara: ad veya etiket','Search: name or tag'),{'for':'vk-ara'}),ekle(el('div','vk-ara__satir'),araIkon,araI,el('kbd','ck-kbd vk-ara__kbd','/',{'aria-hidden':'true'})));"),
    "label metni ve for aynı; görsel olarak gizli; ikon girdiden önce, kbd sonra");
  assert.ok(KOD.includes("var araIkon=ikon('ara');araIkon.setAttribute('class','ikon vk-ara__ikon');"));
  assert.ok(!/el\('label','etiket',L\('Ara: ad veya etiket'/.test(KOD), "görünür etiket kalktı");
});
test("1 UX-9 CSS: araç satırı ortalı (flex-end yok); ikon kutunun başında, kbd sonunda — kbd yalnız (hover:hover) and (pointer:fine), yazarken/odakta gizli", () => {
  assert.ok(CSS.includes(".vk-arac{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:var(--s3);min-width:0}"));
  assert.ok(!/\.vk-arac\{[^}]*flex-end/.test(CSS));
  assert.ok(CSS.includes(".vk-ara__satir{position:relative;display:flex;gap:var(--s2);min-width:0}"));
  assert.match(CSS, /\.vk-ara__ikon\{position:absolute;inset-inline-start:var\(--s3\);[^}]*pointer-events:none/);
  assert.ok(CSS.includes("#vk-ara{padding-inline-start:calc(var(--s3) + var(--ikon-s) + var(--s2));text-overflow:ellipsis}"), "kimlik özgüllüğü .alan-k input dolgusunu geçer; sığmayan yer tutucu … ile biter");
  assert.match(CSS, /\.vk-ara__kbd\{position:absolute;inset-inline-end:var\(--s2\);[^}]*display:none;pointer-events:none/, "varsayılan gizli (dokunmatik)");
  const ince = medya(CSS, "(hover:hover) and (pointer:fine) and (min-width:361px)");
  assert.ok(ince.includes(".vk-ara__kbd{display:inline-flex}"));
  assert.ok(ince.includes(".vk-ara__satir:not(:focus-within)>#vk-ara:placeholder-shown{padding-inline-end:calc(var(--s4) + var(--ck-s20))}"), "sağ boşluk yalnız ipucu görünürken (inceleme #1)");
  assert.ok(!/#vk-ara\{padding-inline-end:/.test(ince), "yazarken/odakta yazı alanı daralmaz");
  assert.ok(ince.includes(".vk-ara__satir:focus-within>.vk-ara__kbd,#vk-ara:not(:placeholder-shown)~.vk-ara__kbd{display:none}"), "× düğmesiyle çakışmaz");
});
test("1 UX-9: '/' kısayolu ve kabuk istisnası aynen (capture, VK_POP içinde ⋯ Diğer paneli de kapanır)", () => {
  assert.ok(KOD.includes("    vkPopKapat();\n    araI.focus();araI.select();\n  },true);"));
  assert.ok(KOD.includes("var VK_POP='.ck-acilir__panel,[role=\"menu\"],.st-menu';"), "Diğer paneli .ck-acilir__panel");
  assert.ok(KOD.includes("var digerP=el('div','ck-acilir__panel ck-acilir__panel--sol vk-diger__panel',null,{id:'vk-diger-panel'});"));
  assert.equal((KOD.match(/d\.addEventListener\('keydown'/g) || []).length, 1, "tek belge dinleyicisi");
});

/* ---------- 2 Ç3: 390 düzeni ---------- */
test("2 Ç3: ⋯ 'Diğer' menüsü — kit data-ck-acilir + data-ck-acilir-liste, ad 'Diğer'/'More', öğeler ck-acilir__oge (Seç aria-pressed, Çöp kutusu + rozet)", () => {
  assert.ok(KOD.includes("var digerB=el('button','btn btn-cizgi btn-kucuk',null,{type:'button',id:'vk-diger-ac','data-ck-acilir':'','data-ck-acilir-liste':'','aria-controls':'vk-diger-panel','aria-expanded':'false','aria-label':L('Diğer','More')});"));
  assert.ok(KOD.includes("digerB.appendChild(ikon('daha'));"));
  assert.ok(KOD.includes("var digerSec=el('button','ck-acilir__oge',L('Seç','Select'),{type:'button','data-diger':'sec','aria-pressed':'false'});"));
  assert.ok(KOD.includes("var digerCop=el('button','ck-acilir__oge',null,{type:'button','data-diger':'cop'});") && KOD.includes("ekle(digerCop,el('span',null,L('Çöp kutusu','Trash')),digerCopRozet);"));
  assert.ok(KOD.includes("ekle(digerA,digerB,ekle(digerP,ekle(el('ul','ck-acilir__liste',null,{'aria-label':L('Diğer','More')}),digerSecLi,digerCopLi)));"));
  assert.ok(KOD.includes("ekle(arac,turG,araK,siraA,digerA,aracSag);"), "geniş ekranda DOM sırası bugünkü gibi (tür başta)");
  /* Seç: kip değişir, odak ⋯ (kit tıklamada paneli kapatır); Çöp: görünüm başlığına */
  /* ktux12: kip açılınca çubuğun ilk seçim denetimi (≥561 Tümünü seç, ≤560 çubuktaki ⋯), kapanınca araç satırı ⋯ */
  assert.ok(KOD.includes("digerSec.addEventListener('click',function(){secKipAyarla(!S.secKip);(S.secKip?secIlk():digerB).focus()});"), "kip açılınca Tümünü seç / çubuk ⋯, kapanınca ⋯ (inceleme #2)");
  assert.ok(KOD.includes("function secIlk(){return gorunurMu(tumB)?tumB:gorunurMu(secDigerB)?secDigerB:secVaz}"));
  assert.ok(KOD.includes("digerCop.addEventListener('click',function(){gorunumGec('cop')});"));
});
function esleKur({ secGizli = false, basili = "false", copGizli = false, n = 3, bosKip = "", en = false } = {}) {
  const belge = { activeElement: null };
  const e = {}; for (const k of ["secKipB", "copB", "copRozet", "digerSecLi", "digerSec", "digerCopLi", "digerCop", "digerCopRozet", "digerA", "digerB", "digerP"]) e[k] = oge(k, belge);
  e.secKipB.hidden = secGizli; e.secKipB.setAttribute("aria-pressed", basili); e.copB.hidden = copGizli;
  e.copRozet.textContent = n ? String(n) : ""; e.copRozet.hidden = !n;
  if (n) e.copB.setAttribute("aria-label", en ? `Trash (${n})` : `Çöp kutusu (${n})`); else e.copB.setAttribute("aria-label", en ? "Trash" : "Çöp kutusu");
  e.digerA.appendChild(e.digerB); e.digerA.appendChild(e.digerP); e.digerP.hidden = true;
  let yedek = 0;
  const ctx = vm.createContext({ ...e, d: belge, bosKip, odakYedek: () => { yedek++; } });
  vm.runInContext(kes(KOD, "function digerEsle(") + ";this.f=digerEsle", ctx);
  return { ...e, belge, ctx, yedek: () => yedek };
}
test("2 Ç3: digerEsle — öğeler asıl Seç/Çöp düğmelerini aynalar (görünürlük, basılı, sayı, erişilebilir ad); ikisi de yoksa ⋯ gizli, odak yedeğe", () => {
  const t = esleKur({ basili: "true" }); t.ctx.f();
  assert.equal(t.digerA.hidden, false); assert.equal(t.digerSecLi.hidden, false); assert.equal(t.digerSec.getAttribute("aria-pressed"), "true");
  assert.equal(t.digerCopLi.hidden, false); assert.equal(t.digerCopRozet.textContent, "3"); assert.equal(t.digerCop.getAttribute("aria-label"), "Çöp kutusu (3)");
  const b = esleKur({ n: 0, en: true }); b.ctx.f();
  assert.equal(b.digerCopRozet.hidden, true); assert.equal(b.digerCop.getAttribute("aria-label"), "Trash", "çöp boşken sayı yok (ktux1 kuralı)");
  const y = esleKur({ secGizli: true, copGizli: true }); y.digerP.hidden = false; y.digerB.setAttribute("aria-expanded", "true"); y.digerB.focus(); y.ctx.f();
  assert.equal(y.digerA.hidden, true); assert.equal(y.digerP.hidden, true); assert.equal(y.digerB.getAttribute("aria-expanded"), "false");
  assert.equal(y.yedek(), 1, "gizlenen ⋯ odaktaysa odak yedeğe (BODY'ye düşmez)");
  const i = esleKur({ bosKip: "ilk" }); i.ctx.f();
  assert.equal(i.digerCopLi.hidden, true, "ilk kullanımda çöp bağlantısı kartın altında (bosCop), menüde yok");
  /* çağrılar: Seç görünürlüğü (seciliGuncelle) ve çöp sayacı (copSayac) değiştiği her yerde */
  assert.ok(kes(KOD, "function seciliGuncelle(").includes("secKipB.hidden=!S.ogeler.some(kalir)&&!S.secKip;\n    digerEsle();"));
  assert.ok(kes(KOD, "function copSayac(").includes("aracBos();digerEsle();"));
});
test("2 Ç3: Sırala ikon düğmesi — erişilebilir ad görünen 'Sırala: {seçili}' ile aynı (TR/EN, tüm sıralama adları)", () => {
  for (const en of [false, true]) {
    const SIRA = [["yeni", en ? "Newest" : "En yeni"], ["eski", en ? "Oldest" : "En eski"], ["ad", en ? "Name (A-Z)" : "Ada göre (A-Z)"], ["boyut", en ? "Size" : "Boyuta göre"]];
    for (const [k, ad] of SIRA) {
      const siraB = oge("siraB"), siraMetin = oge("m"), siraA = oge("siraA"), kotaYonB = oge("k");
      const ctx = vm.createContext({ L: Lf(en), S: { sirala: k }, SIRA, siraBul: (x) => SIRA.find((s) => s[0] === x) || null, siraB, siraMetin, siraA, kotaYonB,
        siraL: {}, $$: () => [], VC: { arama: () => true }, a: {}, d: { activeElement: null }, araI: oge("a"), urlYaz() {} });
      vm.runInContext(kes(KOD, "function siraAd(") + kes(KOD, "function siraGuncelle(") + ";this.f=siraGuncelle", ctx);
      ctx.f();
      const beklenen = (en ? "Sort: " : "Sırala: ") + ad;
      assert.equal(siraMetin.textContent, beklenen); assert.equal(siraB.getAttribute("aria-label"), beklenen);
    }
  }
  assert.ok(KOD.includes("var siraMetin=el('span','vk-sirala__metin');ekle(siraB,ikon('sirala'),siraMetin);"));
  assert.ok(/sirala:\['M7 4v16','M3 8l4-4 4 4','M17 20V4','M13 16l4 4 4-4'\]/.test(KOD), "ikon IKON tablosunda (yukarı/aşağı oklar)");
});
test("2 Ç3: ⋯ paneli ekranda kalır — sola açılmaya yer yoksa sağ kenar hizası (320/390 sağda), varsa --sol", () => {
  for (const [l, r, vw, sol] of [[260, 304, 320, false], [330, 374, 390, false], [16, 60, 390, true]]) {
    const sinif = new Set(["ck-acilir__panel", "ck-acilir__panel--sol"]);
    const digerP = { hidden: false, offsetWidth: 240, classList: { toggle(c, v) { v ? sinif.add(c) : sinif.delete(c); } } };
    const digerA = { getBoundingClientRect: () => ({ left: l, right: r }) };
    const ctx = vm.createContext({ digerP, digerA, d: { documentElement: { clientWidth: vw } }, window: { innerWidth: vw } });
    vm.runInContext(kes(KOD, "function digerYerlestir(") + ";this.f=digerYerlestir", ctx);
    ctx.f();
    assert.equal(sinif.has("ck-acilir__panel--sol"), sol, `${l}-${r}/${vw}`);
    const x0 = sol ? l : r - 240; assert.ok(x0 >= 8 && x0 + 240 <= vw - 8, "panel ekranda " + x0);
  }
  assert.ok(KOD.includes("digerA.addEventListener('click',digerYerlestir);") && KOD.includes("window.addEventListener('resize',digerYerlestir);"));
});
test("2 Ç3: aracDuzen — ≤560'ta tür süzgeci satırın sonunda (DOM = görünen sıra), ≥561'de başında; odak süzgeçteyse korunur", () => {
  const belge = { activeElement: null };
  const arac = oge("arac", belge), turG = oge("turG", belge), araK = oge("araK", belge), siraA = oge("siraA", belge), digerA = oge("digerA", belge), aracSag = oge("aracSag", belge), r = oge("radio", belge);
  for (const x of [turG, araK, siraA, digerA, aracSag]) arac.appendChild(x);
  turG.appendChild(r);
  let darMi = true;
  const ctx = vm.createContext({ d: belge, arac, turG, dar: () => darMi });
  vm.runInContext(kes(KOD, "function aracDuzen(") + ";this.f=aracDuzen", ctx);
  r.focus(); ctx.f();
  assert.deepEqual(arac.cocuk.map((x) => x.ad), ["araK", "siraA", "digerA", "aracSag", "turG"]);
  assert.equal(belge.activeElement, r);
  darMi = false; ctx.f();
  assert.deepEqual(arac.cocuk.map((x) => x.ad), ["turG", "araK", "siraA", "digerA", "aracSag"]);
  assert.ok(/\n  aracDuzen\(\);\n/.test(KOD) && KOD.includes("  if(darMq){var darDegis=function(){digerKapat();if(!S.secKip)$$('button.vk-kucuk',izgara).forEach(function(b){kucukErisim(b)});aracDuzen()};") /* ktux11: Seç kipinde küçük resim sekme dışı kalır */, "ilk çizimde ve eşik değişince (önce açık ⋯ paneli kapanır)");
  /* çöp görünümünden dönüşte arama ve Sırala ⋯'ten önce yerine döner */
  assert.ok(KOD.includes("else{arac.insertBefore(araK,digerA);arac.insertBefore(siraA,digerA)}"));
});
test("2 Ç3: odak dönüşleri — Seç/Çöp düğmesi ≤560'ta görünmüyorsa ⋯ 'Diğer'e (Vazgeç, çöpten dönüş, toplu silme sorusu)", () => {
  const belge = { activeElement: null };
  const secKipB = oge("secKipB", belge), copB = oge("copB", belge), digerB = oge("digerB", belge);
  let yedek = 0;
  const ctx = vm.createContext({ secKipB, copB, digerB, odakYedek: () => { yedek++; } });
  vm.runInContext(kes(KOD, "function gorunurMu(") + kes(KOD, "function secDonus(") + kes(KOD, "function copOdak(") + ";this.secDonus=secDonus;this.copOdak=copOdak", ctx);
  assert.equal(ctx.secDonus(), secKipB, "geniş ekran: Seç");
  secKipB.gorunur = false; copB.gorunur = false;
  assert.equal(ctx.secDonus(), digerB, "≤560: ⋯");
  ctx.copOdak(); assert.equal(belge.activeElement, digerB);
  digerB.hidden = true; assert.equal(ctx.secDonus(), null); ctx.copOdak(); assert.equal(yedek, 1, "ikisi de yoksa yedek");
  assert.ok(KOD.includes("secVaz.addEventListener('click',function(){secKipAyarla(false);var h=secDonus();if(h)h.focus()});"));
  assert.ok(KOD.includes("if(kalan.length)silSor(kalan,secDonus());"));
  assert.ok(KOD.includes("else if(odak)copOdak();"));
});
test("2 Ç3 CSS: ≤560 satır 1 arama + Sırala ikon + ⋯ (44 × 44), satır 2 tür tam genişlik tek satır (gerekirse yatay kaydırma); ≥561 ⋯ ve ikon gizli", () => {
  const m = medya(CSS, "(max-width:560px)");
  for (const s of [".vk-ana{gap:var(--s3)}", ".vk-arac{gap:var(--s2)}", ".vk-ara{flex:1 1 0;max-inline-size:none}", ".vk-arac__sag{display:none}", ".vk-diger{display:inline-flex}",
    ".vk-sirala__metin{display:none}", ".vk-sirala .btn>.ikon{display:block}", "#vk-kok .vk-sirala .btn>.ikon{margin-inline-end:0}",
    ".vk-sirala .btn,.vk-diger .btn{min-width:var(--dokunma);padding-inline:0;justify-content:center}",
    "#vk-kok .ck-seg.vk-tur{display:grid;flex:1 1 100%;grid-auto-flow:column;grid-auto-columns:minmax(max-content,1fr);overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none}",
    ".vk-tur>[role=\"radio\"]{padding-inline:var(--s2)}", ".vk-tur>[role=\"radio\"]:focus-visible{outline-offset:calc(-1 * var(--odak-kalin))}"]) assert.ok(m.includes(s), s);
  /* geniş ekran varsayılanı (medya dışı, önce) */
  const genis = CSS.slice(0, CSS.indexOf("@media (max-width:560px){"));
  assert.ok(genis.includes(".vk-sirala .btn>.ikon{display:none}") && genis.includes(".vk-diger{display:none}") && genis.includes(".vk-diger[hidden]{display:none}"));
  /* 44 px hedef: dokunmatik/dar kuralına ⋯ eklendi */
  assert.ok(medya(CSS, "(pointer:coarse),(max-width:560px)").includes(".vk-sirala .btn,.vk-diger .btn,.vk-copk .btn,"));
});

/* ---------- 3 UX-12 [hak/ödeme]: kota dolu ---------- */
function kotaKur({ dolu, acik = false, kotaDoluSon = false }) {
  const yukB = oge("yukB"), kotaYonB = oge("kotaYonB"), kotaYon = oge("kotaYon"), yukKota = oge("yukKota"), sec = oge("sec");
  yukB.className = kotaDoluSon ? "btn btn-cizgi" : "btn btn-ana"; kotaYonB.className = kotaDoluSon ? "btn btn-kucuk btn-ana" : "btn btn-cizgi btn-kucuk";
  yukB.setAttribute("aria-expanded", acik ? "true" : "false"); kotaYon.hidden = !dolu; yukKota.hidden = !kotaDoluSon;
  if (acik && !kotaDoluSon) sec.setAttribute("data-birincil", "");
  const birincil = [];
  const ctx = vm.createContext({ S: {}, kitOnde: () => false, yukB, kotaYonB, kotaYon, yukKota, sec, kuyrukL: { hidden: true }, window: { smcBirincil: () => birincil.push(1) } });
  vm.runInContext(`var kotaDoluSon=${kotaDoluSon};` + kes(KOD, "function kotaDolu(") + kes(KOD, "function kotaDoluKip(") + ";this.f=kotaDoluKip", ctx);
  return { yukB, kotaYonB, kotaYon, yukKota, sec, ctx, birincil };
}
test("inceleme #1 CSS: ≤360'ta yer tutucuya yer — büyüteç/kenar boşlukları bir adım dar, sütun aralığı --s1, '/' ipucu gösterilmez", () => {
  const dar = medya(CSS, "(max-width:360px)");
  assert.ok(dar.includes(".vk-arac{gap:var(--s2) var(--s1)}"), "satır aralığı aynı, sütun aralığı --s1");
  assert.ok(dar.includes(".vk-ara__ikon{inset-inline-start:var(--s2)}"));
  assert.ok(dar.includes("#vk-ara{padding-inline:calc(var(--s2) + var(--ikon-s) + var(--s1)) var(--s2)}"));
  assert.ok(!dar.includes("vk-ara__kbd{display:inline-flex}"));
});
test("inceleme #3: digerKapat — ekran 561 üstüne genişleyince açık ⋯ paneli kapanır; odak içindeyse satırdaki Seç/Çöp kutusuna; daralınca Seç/Çöp'teki odak ⋯'e", () => {
  const belge = { activeElement: null };
  const digerA = oge("digerA", belge), digerB = oge("digerB", belge), digerP = oge("digerP", belge), digerSec = oge("digerSec", belge), digerCop = oge("digerCop", belge);
  const secKipB = oge("secKipB", belge), copB = oge("copB", belge);
  /* ktux12: Seç çubuğu ⋯ (kapalı, odak dışarıda: bu testin akışını değiştirmez; kendi davranışı smc-kutuphane-ktux12'de) */
  const tumB = oge("tumB", belge), secDigerA = oge("secDigerA", belge), secDigerB = oge("secDigerB", belge), secDigerP = oge("secDigerP", belge); secDigerP.hidden = true;
  digerA.appendChild(digerB); digerA.appendChild(digerP); digerP.appendChild(digerSec); digerP.appendChild(digerCop);
  let darMi = true, tik = 0, yedek = 0;
  digerB.click = () => { tik++; digerP.hidden = true; digerB.setAttribute("aria-expanded", "false"); };
  const ctx = vm.createContext({ d: belge, digerA, digerB, digerP, digerCop, secKipB, copB, tumB, secDigerA, secDigerB, secDigerP, dar: () => darMi, odakYedek: () => { yedek++; } });
  vm.runInContext(kes(KOD, "function gorunurMu(") + kes(KOD, "function digerKapat(") + ";this.digerKapat=digerKapat", ctx);
  digerP.hidden = false; digerB.setAttribute("aria-expanded", "true"); belge.activeElement = digerCop;
  ctx.digerKapat(); assert.equal(tik, 0, "≤560'ta panele dokunmaz"); assert.equal(digerP.hidden, false); assert.equal(belge.activeElement, digerCop);
  belge.activeElement = copB; ctx.digerKapat(); assert.equal(belge.activeElement, digerB, "daralınca gizlenen Çöp kutusundaki odak ⋯'e");
  belge.activeElement = secKipB; ctx.digerKapat(); assert.equal(belge.activeElement, digerB, "daralınca gizlenen Seç'teki odak ⋯'e");
  belge.activeElement = digerCop;
  darMi = false; ctx.digerKapat();
  assert.equal(tik, 1); assert.equal(digerP.hidden, true); assert.equal(digerB.getAttribute("aria-expanded"), "false");
  assert.equal(belge.activeElement, copB, "Çöp öğesindeyken Çöp kutusu düğmesine");
  digerP.hidden = false; belge.activeElement = digerSec; ctx.digerKapat(); assert.equal(belge.activeElement, secKipB, "Seç öğesindeyken Seç'e");
  belge.activeElement = secKipB; ctx.digerKapat(); assert.equal(tik, 2, "kapalı panelde tık yok"); assert.equal(belge.activeElement, secKipB, "odak dışarıdaysa kalır");
  belge.activeElement = digerB; secKipB.gorunur = false; copB.gorunur = false; ctx.digerKapat(); assert.equal(yedek, 1, "görünür düğme yoksa yedek");
  digerB.click = () => {}; digerP.hidden = false; belge.activeElement = null; ctx.digerKapat();
  assert.equal(digerP.hidden, true, "kit bağlı değilse de kapanır"); assert.equal(digerB.getAttribute("aria-expanded"), "false");
});
test("3 UX-12: kota doluyken Yükle btn-cizgi (pasif değil), birincil 'Büyük dosyaları göster' (data-birincil), panelde kota metni; boşalınca geri", () => {
  for (const acik of [false, true]) {
    const t = kotaKur({ dolu: true, acik }); t.ctx.f();
    assert.ok(t.yukB.classList.contains("btn-cizgi") && !t.yukB.classList.contains("btn-ana"), "Yükle nötr");
    assert.ok(!t.yukB.hasAttribute("disabled") && !t.yukB.hasAttribute("aria-disabled"), "pasif değil");
    assert.ok(t.kotaYonB.classList.contains("btn-ana") && !t.kotaYonB.classList.contains("btn-cizgi") && t.kotaYonB.hasAttribute("data-birincil"));
    assert.equal(t.yukKota.hidden, false); assert.equal(t.sec.getAttribute("aria-describedby"), "vk-yukle-kota");
    assert.equal(t.sec.hasAttribute("data-birincil"), false, "panel açıkken de paneldeki Dosya seç birincil değil (tek amber)");
    assert.equal(t.birincil.length, 1, "kabuk işareti aynı karede");
    t.kotaYon.hidden = true; t.ctx.f();
    assert.ok(t.yukB.classList.contains("btn-ana") && !t.yukB.classList.contains("btn-cizgi"));
    assert.ok(t.kotaYonB.classList.contains("btn-cizgi") && !t.kotaYonB.hasAttribute("data-birincil"));
    assert.equal(t.yukKota.hidden, true); assert.equal(t.sec.hasAttribute("aria-describedby"), false);
    assert.equal(t.sec.hasAttribute("data-birincil"), acik, "panel açıksa Dosya seç birincilliği geri gelir (ktux5 Ç2)");
  }
  const s = kotaKur({ dolu: false }); s.ctx.f();
  assert.equal(s.birincil.length, 0, "durum değişmeyince dokunulmaz");
  /* çağrılar: kotaCiz sonu + 409 kota; panel açılınca da kota doluyken birincil taşınmaz */
  assert.ok(kes(KOD, "function kotaCiz(").includes("kotaYon.hidden=!(oran>=100||(k.adet_max&&k.adet>=k.adet_max))&&!kotaYonZorla;\n    kotaDoluKip();"));
  assert.ok(KOD.includes("if(j._s===409&&j.error==='kota'){kotaYonZorla=true;kotaYon.hidden=false;kotaDoluKip()}"));
  assert.ok(kes(KOD, "function panelBirincil(").includes("if(kotaDolu()||kitOnde()||!kuyrukL.hidden)ac=false;"), "ktux9: kirli kit (alan açıkken) panel birincil değil");
});
test("3 UX-12 [hak/ödeme]: kota metni tek kaynak, bayt bayt aynı (kota kutusu + panel); kota satırı, eşikler ve yönlendirme aynen; plan bağlantısı / günlük sınır eklenmedi", () => {
  assert.ok(KOD.includes("var KOTA_DOLU_M=L('Kota dolu: kullanmadığın dosyaları silerek yer aç. Silinen dosyalar kotaya sayılmaz.',\n    'Storage is full: delete files you no longer use to make room. Deleted files do not count toward storage.');"));
  assert.equal((KOD.match(/Kota dolu: kullanmadığın/g) || []).length, 1, "tek kaynak");
  assert.ok(KOD.includes("ekle(kotaYon,el('p',null,KOTA_DOLU_M),kotaYonB);") && KOD.includes("var yukKota=el('p','vk-yukle-kota',KOTA_DOLU_M,{id:'vk-yukle-kota'});yukKota.hidden=true;"));
  assert.ok(KOD.includes("var kotaYonB=el('button','btn btn-cizgi btn-kucuk',L('Büyük dosyaları göster','Show largest files'),{type:'button',id:'vk-kota-buyuk'});"), "etiket aynı");
  const kc = kes(KOD, "function kotaCiz(");
  assert.ok(kc.includes("kotaMetin.textContent=V.kotaYaz(k,DIL);") && kc.includes("var dolu=oran>=90||!!(k.adet_max&&k.adet>=k.adet_max);"), "kota metni ve eşik aynı");
  assert.equal((KOD.match(/'\/fiyatlar'/g) || []).length, 1, "plan bağlantısı yalnız kilit kartında (K4/K5 kararı bekliyor)");
  assert.ok(!/k\.gun_max|kota\.gun\b|\.gun\/|gun_max\)/.test(kc), "günlük sınır gösterimi yok");
  assert.doesNotMatch(SAYFA, /innerHTML|insertAdjacentHTML|outerHTML|\.style\./);
});
test("3 UX-12 CSS: dolu çubuk --ck-warn (webkit + moz; forced'ta kit Highlight kalır), panel kota metni uyarı yüzeyi", () => {
  const f = medya(CSS, "(forced-colors:none)");
  assert.ok(f.includes(".vk-kota--dolu .vk-kota__cubuk::-webkit-progress-value{background:var(--ck-warn)}") && f.includes(".vk-kota--dolu .vk-kota__cubuk::-moz-progress-bar{background:var(--ck-warn)}"));
  assert.ok(!/progress-value\{background:var\(--ck-warn\)\}/.test(CSS.replace(f, "")), "yalnız forced-colors:none içinde");
  assert.ok(CSS.includes(".vk-yukle-kota{margin:0;padding:var(--s2) var(--s3);border-radius:var(--ck-r-md);background:var(--warn-soft);color:var(--warn-on-soft);overflow-wrap:anywhere}"));
  assert.ok(CSS.includes(".vk-yukle-kota[hidden]{display:none}"));
  assert.ok(KOD.includes("var yukBolum=ekle(el('div','ck-acilir__bolum'),h2,yukKota,kuyrukBas,kuyrukL,logoK,birak,secenek);"));
});

/* ---------- ?v ---------- */
test("?v: varlik-sayfa.js f33 + varlik.css f28 (TR+EN), VCSS eşi aivideo-klip-arayuz.js f27 (ai-video TR+EN); eski sürüm yok", () => {
  for (const p of ["kutuphane.html", "en/library.html"]) {
    const h = oku(p);
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/varlik.css?v=f49">') && h.includes('<script src="/assets/varlik-sayfa.js?v=f58" defer></script>'), p);
    for (const e of ["varlik.css?v=f27", "varlik.css?v=f26", "varlik-sayfa.js?v=f32", "varlik-sayfa.js?v=f31"]) assert.ok(!h.includes(e), p + " eski " + e);
  }
  for (const p of ["ai-video.html", "en/ai-video.html"]) {
    const h = oku(p);
    assert.ok(h.includes('<script src="/assets/aivideo-klip-arayuz.js?v=f48" defer></script>') && !h.includes("aivideo-klip-arayuz.js?v=f26") && !h.includes("aivideo-klip-arayuz.js?v=f25"), p);
  }
  assert.match(oku("assets/aivideo-klip-arayuz.js"), /VCSS = '\/assets\/varlik\.css\?v=f49'/);
  assert.ok(SAYFA.startsWith("/* varlik-sayfa.js?v=f58 ") && oku("assets/varlik.css").startsWith("/* varlik.css?v=f49 "));
});
