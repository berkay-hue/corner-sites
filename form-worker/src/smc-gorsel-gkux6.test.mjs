// node --test src/smc-gorsel-gkux6.test.mjs — Görsel ve karusel gkux6: hata ve duvar ilk ekranda, tek birincil, açma notu ve odak payı (YOL gkux6).
// Ağ yok; gorsel.html, en/visual.html, studyo-gorsel.css, studyo-kabuk.js (aktarimDuyur) + değişmediği doğrulanan panel.js / duvar metinleri.
// AK-A6-1 / AK-A1-6 / GR-A6-2: <1024'te görünür hata ya da duvar kartı formun üstünde (order:-1, O8'in tek istisnası); #hata-tekrar çizgili,
//   birincil formun yapışkan "Karusel yaz"ı. gkux5 inceleme #4: kapasite duvarında "Teklif al" (kabuk yalnız orada data-birincil-yedek verir)
//   tek birincil; günlük sınır ve genel kapasite duvarında teklif amber olmaz; duvarın kendi eylemi ([data-birincil]) varken o seçilir.
//   Duvar görünürken (<1024) formun bandı akışta kalır (yapışkan bant alt çubuğun altında yarım kalmaz).
// AK-A6-2 / GR-A6-3: duvarın çıkışları çerçevesiz, üst çizgiyle ayrılan bölüm. DG-A4-1 notu: #aktarim-not kit bilgi uyarısı, duyuru #durum'dan tek.
// GR-A3-6: kompakt kipte kaydırma payı üst çubuk + brif (--brif-h).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const TR = oku("gorsel.html"), EN = oku("en/visual.html"), GC = oku("assets/studyo-gorsel.css");
const K = oku("assets/studyo-kabuk.js"), PJ = oku("assets/panel.js");
const SAYFA = [["tr", TR], ["en", EN]];

const temiz = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
function kural(css, secici) {
  const c = temiz(css), i = c.indexOf(secici + "{");
  assert.ok(i >= 0, "kural yok: " + secici);
  return c.slice(i + secici.length + 1, c.indexOf("}", i));
}
/* @media bloklarının iç gövdeleri (aynı başlıklı bütün bloklar) */
function medya(css, bas) {
  const c = temiz(css), sonuc = [];
  for (let k = c.indexOf(bas); k >= 0; k = c.indexOf(bas, k + 1)) {
    let j = c.indexOf("{", k), der = 0;
    for (let m = j; m < c.length; m++) { if (c[m] === "{") der++; else if (c[m] === "}" && --der === 0) { sonuc.push(c.slice(j + 1, m)); break; } }
  }
  return sonuc.join("\n");
}
function kes(src, bas) {
  const i = src.indexOf("\n" + bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  const re = /\n(?=function |var |\/\*)/g;
  re.lastIndex = i + 1;
  const m = re.exec(src);
  return src.slice(i + 1, m ? m.index : src.length);
}

/* ---------- 1) hata ve duvar kartı ilk ekranda ---------- */
test("AK-A6-1 / AK-A1-6: <1024 ilk ekranda görünür hata ya da duvar kartı formun üstüne çıkar (order:-1); kompakt ve ≥1024 etkilenmez; DOM sırası aynı", () => {
  const ist = "body[data-studyo=gorsel]:not([data-kip=kompakt]) main#icerik .st-izgara>.st-onizle:has(>:is(#d-hata,#d-duvar):not([hidden])){order:-1}";
  assert.ok(medya(GC, "@media (max-width:1023px){").includes(ist), "<1024 bloğunda");
  const disari = temiz(GC).replace(/@media \(max-width:1023px\)\{[\s\S]*?\n\}/g, "");
  assert.ok(!disari.includes("{order:-1}"), "≥1024 ya da koşulsuz kural yok");
  /* kaux8f: duvar gelmeden yerini tutan kural aynı blokta değil ama yine <1024'te ve yalnız data-gs-duvar varken */
  const yer = "html[data-gs-duvar] body[data-studyo=gorsel]:not([data-kip=kompakt]) main#icerik .st-izgara>.st-onizle:has(>#d-duvar[hidden]){order:-1;";
  assert.ok(temiz(GC).includes(yer), "kaux8f yer tutucusu");
  /* tas2: hak yanıtı beklenirken sahnenin yerini tutan boş kutu (yalnız <1024 ve uzun ekran) */
  const bekle = '::before{content:"";display:block;flex:none;order:-1;height:calc(96px + clamp(212px,30dvh,340px) + var(--s1));';
  assert.equal(temiz(GC).split(bekle).length, 2, "tas2 yer tutucusu");
  assert.ok(GC.includes("@media (max-width:1023px) and (min-height:761px){:is(html[data-gs-bekle] body[data-studyo=gorsel]:not([data-kip=kompakt])"), "tas2 yalnız <1024");
  assert.equal((temiz(GC).replace(yer, "").replace(bekle, "").match(/order:-1/g) || []).length, 1, "tek istisna");
  for (const [ad, h] of SAYFA) {
    const f = h.indexOf('<form class="st-yaz" id="form"'), o = h.indexOf('<div class="st-onizle"'), e = h.indexOf('id="d-hata"'), dv = h.indexOf('id="d-duvar"');
    assert.ok(f > 0 && f < o && o < e && e < dv, ad + ": form → önizleme → hata → duvar (DOM sırası değişmedi)");
  }
  /* odak kart başlığına: kabuk goster() aynen (sunucu ve duvar mantığı değişmez) */
  assert.match(K, /var h=\{sonuc:'#sonuc-baslik',hata:'#hata-baslik',duvar:'#duvar-baslik'\}\[v\]/);
});

test("AK-A1-6: plan bilgisi alınamadı uyarısı bantta, pasif 'Karusel yaz'ın hemen üstünde kalır (ilk ekranda); pasif düğmenin nedeni uyarı ya da duvar başlığı", () => {
  assert.ok(K.includes("var yer=uretB.parentNode!==form&&uretB.parentNode.children.length===1?uretB.parentNode:uretB;"));
  assert.ok(K.includes("var IDS=['st-form-alt','duvar-baslik','st-kota-uyari-b'];"));
  assert.ok(medya(GC, "@media (max-width:1023px) and (min-height:501px){").includes("#form .gs-bant{position:sticky;"));
});

test("inceleme #1: <1024 duvar görünürken formun bandı akışta (uzun duvar kartında yapışkan bant alt çubuğun altında yarım kalmaz); hata kartında yapışkan kalır", () => {
  const st = "body[data-studyo=gorsel]:not([data-kip=kompakt]) main#icerik .st-izgara:has(>.st-onizle>#d-duvar:not([hidden])) #form .gs-bant{position:static}";
  const blok = medya(GC, "@media (max-width:1023px){");
  assert.ok(blok.includes(st), "<1024 bloğunda");
  assert.ok(temiz(GC).indexOf(st) > temiz(GC).indexOf("#form .gs-bant{position:sticky;"), "yapışkan kuraldan sonra (daha özgül ve sonra)");
  assert.ok(!/#d-hata[^{]*\)[^{]*#form \.gs-bant\{position:static\}/.test(temiz(GC)), "hata kartında bant yapışkan kalır");
  for (const [ad, h] of SAYFA) assert.ok(h.indexOf('<div class="gs-bant">') > h.indexOf('<form class="st-yaz" id="form"') && h.indexOf('<div class="gs-bant">') < h.indexOf('<div class="st-onizle"'), ad + ": bant formun içinde");
});

test("GR-A6-2 (O4): hata kartında 'Yeniden dene' çizgili (btn-cizgi), birincil formun 'Karusel yaz'ı; metin ve bedel etiketi kabukta aynen (TR + EN)", () => {
  for (const [ad, h, m] of [["tr", TR, "Yeniden dene"], ["en", EN, "Try again"]]) {
    assert.ok(h.includes(`<div class="st-hata-alt"><button type="button" class="btn btn-cizgi" id="hata-tekrar">${m}</button><p class="st-kod" id="hata-kod"></p></div>`), ad);
    const kart = h.slice(h.indexOf('id="d-hata"'), h.indexOf('id="d-duvar"'));
    assert.ok(!/btn-ana|data-birincil/.test(kart), ad + ": hata kartında birincil aday yok");
  }
  assert.ok(K.includes("b.textContent=T('Yeniden dene · 1 hak','Try again · 1 credit');b.setAttribute('aria-label',T('Yeniden dene, 1 hak','Try again, 1 credit'))"), "bedel etiketi aynen");
});

/* ---------- 2) tek birincil: panel.js'in gerçek işaretleyicisiyle ---------- */
class E {
  constructor(cls, a = {}, o = {}) { this.className = cls; this.a = { ...a }; this.gorunur = o.gorunur !== false; this.formda = !!o.formda; this.ad = o.ad || cls; this.disabled = false; }
  get classList() { const s = this; return { contains: (c) => s.className.split(/\s+/).includes(c), add: (c) => { if (!s.className.split(/\s+/).includes(c)) s.className += " " + c; }, remove: (c) => { s.className = s.className.split(/\s+/).filter((x) => x !== c).join(" "); } }; }
  hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.a, k); }
  getAttribute(k) { return this.hasAttribute(k) ? this.a[k] : null; }
  setAttribute(k, v) { this.a[k] = String(v); }
  removeAttribute(k) { delete this.a[k]; }
  closest(s) { return !this.gorunur && /\[hidden\]/.test(s) ? {} : null; }
  getClientRects() { return this.gorunur ? [{}] : []; }
}
function panelIsaretle(ogeler) {
  const bas = PJ.indexOf("(function(){\n  'use strict';\n  if(window.smcBirincil)return;");
  assert.ok(bas > 0, "panel.js işaretleyici bloğu");
  const eslesir = (x, s) => {
    if (s === ".st-uret") return x.classList.contains("st-uret");
    if (s === ".btn-ana") return x.classList.contains("btn-ana");
    if (s === "[data-birincil]") return x.hasAttribute("data-birincil");
    if (s === "[data-birincil-yedek]") return x.hasAttribute("data-birincil-yedek");
    if (s === "[data-ck-birincil]") return x.hasAttribute("data-ck-birincil");
    if (s === 'form [type="submit"]') return x.getAttribute("type") === "submit" && x.formda;
    throw new Error("seçici: " + s);
  };
  const ic = { querySelectorAll: (s) => ogeler.filter((x) => eslesir(x, s)) };
  const w = { addEventListener() {} };
  const d = { readyState: "complete", hidden: false, querySelector: (s) => (s === "main#icerik" ? ic : null), addEventListener() {} };
  vm.runInNewContext(PJ.slice(bas), { window: w, document: d });
  return () => { const b = w.smcBirincil(); return { b: b && b.ad, n: ogeler.filter((x) => x.hasAttribute("data-ck-birincil")).length }; };
}
/* Görsel sayfasının aday düğmeleri: HTML'deki sınıf ve özniteliklerle */
function sayfaDugmeleri({ gorunum, uretPasif = false, eylem = null, teklif = true, yedek = false, bekleme = false, riza = false }) {
  const uret = new E("st-uret", { type: "submit", ...(uretPasif ? { "aria-disabled": "true" } : {}) }, { formda: true, ad: "Karusel yaz" });
  const tekrar = new E("btn btn-cizgi", {}, { gorunur: gorunum === "hata", ad: "Yeniden dene" });
  const planlar = new E("btn btn-ana", { "data-birincil": "" }, { gorunur: gorunum === "duvar" && eylem === "planlar", ad: "Planları karşılaştır" });
  const listeye = new E("btn btn-ana", { type: "submit", ...(riza ? {} : { "aria-disabled": "true" }) }, { formda: true, gorunur: gorunum === "duvar" && bekleme, ad: "Listeye ekle" });
  const teklifB = new E("btn btn-cizgi", { "data-teklif": "limit", ...(yedek ? { "data-birincil-yedek": "" } : {}) }, { gorunur: gorunum === "duvar" && teklif, ad: "Teklif al" });
  const kopya = new E("btn btn-ana", {}, { gorunur: gorunum === "sonuc", ad: "Açıklamayı kopyala" });
  return [uret, kopya, tekrar, planlar, listeye, teklifB];
}
test("O4 + gkux5 inceleme #4: tek birincil — hata: Karusel yaz; plan/deneme duvarı: Planları karşılaştır; kapasite duvarı: Teklif al; günlük sınır/genel kapasite: teklif amber değil", () => {
  const h = HTML_TEKLIF();
  for (const [ad, s] of SAYFA) assert.ok(s.includes(h[ad]), ad + ": Teklif al çizgili, HTML'de yedek işareti yok (kabuk verir)");
  /* kabuk: yedek işareti yalnız Görsel'de ve yalnız kapasite duvarında; öbür duvarlarda kaldırılır */
  assert.ok(K.includes("if(tb&&VG)tb.toggleAttribute('data-birincil-yedek',sc==='kapasite');"));
  assert.ok(K.includes("VG=SM==='gorsel'"));
  const d = (o) => panelIsaretle(sayfaDugmeleri(o))();
  assert.deepEqual(d({ gorunum: "hata" }), { b: "Karusel yaz", n: 1 }, "hata ekranında birincil formun düğmesi (çizgili Yeniden dene aday değil)");
  assert.deepEqual(d({ gorunum: "duvar", uretPasif: true, eylem: "planlar" }), { b: "Planları karşılaştır", n: 1 }, "duvarın eylemi Teklif al'dan önce");
  assert.deepEqual(d({ gorunum: "duvar", uretPasif: true, yedek: true }), { b: "Teklif al", n: 1 }, "kapasite duvarı birincilsiz kalmaz");
  assert.deepEqual(d({ gorunum: "duvar", uretPasif: true }), { b: null, n: 0 }, "günlük sınır / genel kapasite: satış teklifi amber olmaz (\"Senden istenen: hiçbir şey\")");
  assert.deepEqual(d({ gorunum: "duvar", uretPasif: true, yedek: true, bekleme: true }), { b: "Teklif al", n: 1 }, "misafir kapasite: rıza yokken Listeye ekle pasif");
  assert.deepEqual(d({ gorunum: "duvar", uretPasif: true, yedek: true, bekleme: true, riza: true }), { b: "Listeye ekle", n: 1 }, "rızayla bekleme listesi birincil, amber tek");
  assert.deepEqual(d({ gorunum: "duvar", uretPasif: true, teklif: false, yedek: true }), { b: null, n: 0 }, "giriş/çok yakında: teklif bölümü gizli (kabuk) — yedek görünmez");
  assert.deepEqual(d({ gorunum: "bos" }), { b: "Karusel yaz", n: 1 }, "boş: yedek gizli duvarda, aday değil");
  /* panel.js sırası ve duvarEylem/duvarHazirla mantığı değişmedi */
  assert.ok(PJ.includes("var SIRA=['.st-uret','[data-birincil]','.btn-ana','form [type=\"submit\"]','[data-birincil-yedek]'];"));
  assert.ok(K.includes("l.forEach(function(x){var a=el('a','btn '+(x[2]?'btn-ana':'btn-cizgi'),x[0]);a.href=x[1];if(x[2])a.setAttribute('data-birincil','');s.appendChild(a)})"));
  assert.ok(K.includes("var cz=$('#c-biz'),czs=cz&&cz.closest('section');if(czs)czs.hidden=D.yakinda||sc==='giris';"));
});
function HTML_TEKLIF() {
  return { tr: '<p><button type="button" class="btn btn-cizgi" data-teklif="limit">Teklif al</button></p>', en: '<p><button type="button" class="btn btn-cizgi" data-teklif="limit">Get a quote</button></p>' };
}

/* ---------- 3) duvarda kart içinde kart yok ---------- */
test("AK-A6-2 / GR-A6-3: duvar çıkışları çerçevesiz bölüm (üst çizgi + üst boşluk); eski çerçeve ve gri zemin kuralı yok; metin ve fiyat aynen", () => {
  assert.equal(kural(GC, "body[data-studyo=gorsel] #d-duvar .cikis"), "padding:var(--s3) 0 0;border:0;border-top:1px solid var(--line);border-radius:0;background:transparent;box-shadow:none");
  assert.ok(!GC.includes("#d-duvar .cikis{border:1px solid var(--line);background:var(--yuzey-2)"));
  for (const [ad, h, b, m] of [["tr", TR, "Ekipten teklif al", "Strateji, görsel üretim ve hesap yönetimi Social Media Corner ekibinde. E-postanı bırak, markana göre teklif hazırlayalım."], ["en", EN, null, null]]) {
    assert.ok(h.includes('<section class="cikis sheet" aria-labelledby="c-biz">'), ad);
    if (b) { assert.ok(h.includes(`<h3 class="cikis-baslik" id="c-biz" tabindex="-1">${b}</h3>`)); assert.ok(h.includes(`<p>${m}</p>`)); }
  }
  /* duvar metinleri değişmedi (hak/fiyat metni kısıtı) */
  assert.ok(K.includes("plan:{h:T('Bu ayki hakkın doldu','This month’s allowance is used up')"));
  assert.ok(K.includes("kapasite:{h:T('Kapasite doldu','Capacity is full'),b:T('Kapasite doldu.','Capacity is full.'),"));
});

/* ---------- 4) açma notu ---------- */
test("DG-A4-1 notu: #aktarim-not kit bilgi uyarısı (ck-uyari ck-uyari--bilgi), konu alanının altında; düzen kitten (TR + EN)", () => {
  for (const [ad, h] of SAYFA) {
    assert.ok(h.includes('<p class="ck-uyari ck-uyari--bilgi" id="aktarim-not" hidden></p>'), ad);
    assert.ok(!h.includes('class="not" id="aktarim-not"'), ad + ": eski .not kalmadı");
    assert.ok(h.indexOf('id="aktarim-not"') > h.indexOf('id="konu-hata"'), ad);
  }
  assert.equal(kural(GC, "body[data-studyo=gorsel] #aktarim-not.ck-uyari"), "margin:0;overflow-wrap:anywhere");
  /* kv2ux9: not her araçta kit yapısında (simge + gövde); esnek yatay düzen kitten gelir, blok akış istisnası kalktı */
  assert.ok(!temiz(GC).includes("#aktarim-not.ck-uyari:not(.st-benzer)"));
  /* öbür araç sayfalarında HTML aynı; sınıfı not yazılınca kabuk verir (kv2ux9) */
  for (const f of ["video.html", "index.html", "blog.html"]) assert.ok(oku(f).includes('<p class="not" id="aktarim-not" hidden></p>'), f);
});

function notOrtam(en = false) {
  const kayit = { durum: [] };
  const eleman = (tag) => { const e = { tagName: tag, cocuk: [], hidden: true, className: "", href: "" };
    Object.defineProperty(e, "textContent", { get() { return e.cocuk.map((c) => (typeof c === "string" ? c : c.textContent)).join(""); }, set(v) { e.cocuk = v === "" ? [] : [String(v)]; } });
    Object.defineProperty(e, "firstChild", { get: () => e.cocuk[0] || null }); e.setAttribute = () => {}; e.appendChild = (c) => { e.cocuk.push(c.metinDugumu != null ? c.metinDugumu : c); return c; }; return e; };
  const not = eleman("p");
  const ctx = { D: {}, NS: "svg", form: null, aktarimSinif: null, d: { createElement: eleman, createElementNS: (n, t) => eleman(t), createTextNode: (t) => ({ metinDugumu: t }) }, T: (tr, e) => (en ? e : tr), hesapYol: () => (en ? "/en/hesap/login" : "/hesap/giris"),
    $: (s) => (s === "#aktarim-not" ? not : null), durum: (m) => kayit.durum.push(m) };
  vm.createContext(ctx);
  vm.runInContext([kes(K, "function el("), kes(K, "function uyariSimge("), kes(K, "function aktarimUst("), kes(K, "function aktarimNot("), kes(K, "function aktarimDuyur(")].join("\n"), ctx);
  return { ctx, not, kayit };
}
test("DG-A4-1 notu: Geçmiş'ten açma notları ekran okuyucuya bir kez söylenir (aktarimDuyur → #durum); not görünür olur, giriş bağlantısı aynen", () => {
  for (const en of [false, true]) {
    const o = notOrtam(en), m = en ? "Sign in to open the draft from your History." : "Geçmiş’teki taslağı açmak için giriş yap.";
    o.ctx.aktarimDuyur(m, true);
    assert.equal(o.not.hidden, false);
    const [simge, govde] = o.not.cocuk;
    assert.equal(simge.tagName, "svg");
    assert.deepEqual(govde.cocuk.map((c) => c.className + "|" + c.textContent), ["ck-uyari__metin|" + m, "ck-uyari__eylem|" + (en ? "Sign in" : "Giriş yap")]);
    assert.deepEqual(o.kayit.durum, [m], "tek duyuru");
  }
  const tA = kes(K, "function taslakAc(");
  for (const m of ["Geçmiş’teki taslağı açmak için giriş yap.", "Oturumun kapanmış; taslağı açmak için yeniden giriş yap.", "Taslak bulunamadı ya da 3 günlük saklama süresi doldu.", "Taslak şu an açılamadı; biraz sonra sayfayı yenile.", "Taslak şu an açılamadı. Bağlantını kontrol edip yeniden dene."])
    assert.ok(tA.includes("aktarimDuyur(T('" + m + "'"), "duyurulur: " + m);
  assert.ok(!/aktarimNot\(/.test(tA), "taslakAc'ta duyurusuz not kalmadı");
  /* başka araç ve 'açılamadı' yolları durum()'u kendisi çağırır: çift duyuru yok */
  const ac = kes(K, "function taslakAcilamadi(");
  assert.equal((ac.match(/aktarimDuyur\(/g) || []).length, 0);
  assert.equal((ac.match(/durum\(/g) || []).length, 2);
  /* not canlı bölge değil (tek duyuru #durum'dan) */
  for (const [ad, h] of SAYFA) assert.ok(!/id="aktarim-not"[^>]*role=/.test(h) && !/role="[^"]+"[^>]*id="aktarim-not"/.test(h), ad);
});

/* ---------- 5) odak payı ---------- */
test("GR-A3-6: kompakt kipte kaydırma payı üst çubuk + brif yüksekliği (--brif-h) + boşluk; kabuk --brif-h'yi ResizeObserver ile yazar", () => {
  assert.equal(kural(GC, ":root:has(>body[data-studyo=gorsel][data-kip=kompakt])"), "scroll-padding-top:calc(var(--st-ust,48px) + var(--brif-h,0px) + var(--s3))");
  assert.ok(K.includes("if(window.ResizeObserver)new ResizeObserver(function(){root.style.setProperty('--brif-h',(brifEl.offsetHeight||0)+'px')}).observe(brifEl);"));
  assert.ok(GC.includes("body[data-studyo=gorsel][data-kip=kompakt] main#icerik .st-brif{display:block;position:sticky;top:var(--st-ust);"), "brif yapışkan (pay bunu karşılar)");
});

/* ---------- 6) kaynak kuralları ve ?v ---------- */
test("kaynak: gkux6 bölümünde satır içi stil ve HTML dizesi yok; sayfaya özel amber dolgu yazılmadı", () => {
  const k = kes(K, "function aktarimDuyur(");
  assert.ok(!/\.style\b|innerHTML|insertAdjacentHTML|<[a-z]+[\s>]/i.test(k));
  for (const [ad, h] of SAYFA) assert.ok(!/id="(aktarim-not|hata-tekrar)"[^>]*style=/.test(h), ad);
  const g = temiz(GC);
  assert.ok(!/#d-duvar[^{]*\{[^}]*var\(--accent\)/.test(g) && !/#d-hata[^{]*\{[^}]*var\(--accent\)/.test(g));
});

test("?v: studyo-gorsel.css f37 (TR + EN), studyo-kabuk.js f46 her stüdyo HTML'sinde (20); eski sürüm yok", () => {
  for (const [ad, h] of SAYFA) assert.ok(h.includes('<link rel="stylesheet" href="/assets/studyo-gorsel.css?v=f65">'), ad);
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  let n = 0;
  for (const p of html) {
    const h = oku(p);
    for (const x of h.match(/\/assets\/studyo-kabuk\.js\?v=[A-Za-z0-9]+/g) || []) { assert.equal(x, "/assets/studyo-kabuk.js?v=f82", p); n++; }
    for (const x of h.match(/\/assets\/studyo-gorsel\.css\?v=[A-Za-z0-9]+/g) || []) assert.equal(x, "/assets/studyo-gorsel.css?v=f65", p);
  }
  assert.equal(n, 20);
});
