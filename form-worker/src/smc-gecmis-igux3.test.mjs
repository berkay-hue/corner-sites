// node --test src/smc-gecmis-igux3.test.mjs — İçerik geçmişi igux3: boş durumlar ve bağlama duyarlı saklama cümlesi (YOL igux3, madde 1–5)
// + igux1 incelemesinden ertelenen madde 8 (erişimsiz ve projesiz hesapta AI Video süzgeç seçeneği gizli).
// 1) #gecmis-bos ve #bulunamadi kit ck-durum ailesinde (ikon, başlık, metin, eylem); metin aynı; tek amber adayı ilk kullanım boşundaki "Stüdyo’yu aç".
// 2) Bulunamadı iki dizede: arama → "“{q}” için sonuç yok" + "Süzgeçleri temizle"; yalnız tür → "Bu türde içerik yok" + "Tüm türleri göster".
//    Durum görünürken sayaç görsel olarak gizli (ck-gizli) ama başlığı duyurur.
// 3) Saklama cümlesi süzgecin altındaki sonuç satırında (#sonuc-say'ın yanında, 13 px --ink2), her durumda görünür; AI Video süzgecinde görünmez.
// İnceleme: istek sürerken bulunamadı durumu yazılmaz (1); cümle "Stüdyo taslakları…" (2); sonuç satırı yapışkan formun dışında (3);
// ≤600 iki sabit satır, satır başında "·" yok (4); form adı "İçerikleri süz" (5).
// 4) Taslak yok + AI projesi var: AI listesinin altında tek satırlık ince not + alt çizgili "Stüdyo’yu aç" (amber değil).
// 5) Arama etiketi "İçeriklerde ara" / "Başlık ya da metin" (EN "Search content" / "Title or text").
// 8) AI Video süzgeç seçeneği yeni proje açamayan ve projesi olmayan hesapta gizli; seçiliyken elden alınmaz.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const TY = req("../../sites/app.socialmediacorner.co/assets/aivideo-taslak-yaz.js");
const HESAP = oku("assets/smc-hesap.js"), CSS = oku("assets/smc-hesap.css");
const SAYFA = { tr: oku("hesap/gecmis.html"), en: oku("en/hesap/history.html") };

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  let j = src.indexOf("{", i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue } if (c === q) q = null; continue }
    if (c === "/" && src[j - 1] !== "\\" && src[j + 1] === "/") { const n = src.indexOf("\n", j); j = n < 0 ? src.length : n; continue }
    if (c === "/" && src[j - 1] !== "\\" && src[j + 1] === "*") { const n = src.indexOf("*/", j + 2); j = n < 0 ? src.length : n + 1; continue }
    if (c === "'" || c === '"' || c === "`") { q = c; continue }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + bas);
}
const EN = JSON.parse(kes(HESAP, "var EN=").slice("var EN=".length));
const F = (...adlar) => adlar.map((a) => kes(HESAP, "function " + a + "(")).join("\n");
const parca = (h, id) => { const i = h.indexOf(`id="${id}"`); assert.ok(i >= 0, id); const b = h.lastIndexOf("<div", i); return h.slice(b, h.indexOf("\n      </div>", i) + 13); };

/* sahte DOM */
class E {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.attrs = {}; this.hidden = false; this.className = ""; this._t = ""; const st = {}; st.setProperty = (k, v) => { st[k] = v; }; this.style = st; this.parentNode = null; }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k); }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener() {}
  focus() { E.odak = this; }
  set textContent(v) { this._t = String(v); this.children = []; this.yazim = (this.yazim || 0) + 1; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); }
}
const AV_ON = "var SVGNS='http://www.w3.org/2000/svg',AV_ID=/^[A-Za-z0-9_-]{8,64}$/,AV_HEX=/^#[0-9a-f]{6}$/,AV_ORAN=/^\\d{1,2}:\\d{1,2}$/,AV_SINIR=10,bitiyor=false;\n";
const SEC = ["#av-projeler", "#avp-liste", "#avp-bos", "#avp-yeni", "#avp-olustur", "#kayitlar", "#sonuc-say", "#bulunamadi", "#bul-b", "#bul-m", "#temizle", "#daha", "#f-suzgec",
  "#gecmis-bos", ".saklama", "#taslak-yok", "#tur-aivideo", "#avp-sayac", "#avp-not", "#avp-dolu", "#h-avp", "#h-gecmis"];
/* avCiz sahte DOM'da: bul = gecmisCiz'in #bulunamadi için verdiği karar (true = görünür); ray = raydaki AI Video bağlantısı; modul = IndexedDB/modül var */
function calistir({ dil = "tr", plat = "hepsi", q = "", liste = [], sunucuBos = false, sonSay = "", bul = false, ray = { hidden: false }, modul = true, api = null, mesgul = false, eskiB = null, eskiSay = null }) {
  const D = {}; for (const k of SEC) D[k] = new E(k === "#tur-aivideo" ? "button" : "div");
  D["#avp-not"].className = "ck-uyari avp-not"; D["#avp-dolu"].hidden = true; D["#avp-sayac"].hidden = true; D["#sonuc-say"].className = "sonuc-say";
  D["#bulunamadi"].hidden = !bul; D["#taslak-yok"].hidden = true; D["#bul-b"].textContent = "Aramana uyan taslak yok";
  if (mesgul) D["#kayitlar"].setAttribute("aria-busy", "true");
  if (eskiB) { D["#bul-b"].textContent = eskiB; D["#temizle"].textContent = "Süzgeçleri temizle"; }
  if (eskiSay !== null) D["#sonuc-say"].textContent = eskiSay;
  const cip = new E("span"); cip.appendChild(D["#tur-aivideo"]); D.cip = cip;
  const d = { createElement: (t) => new E(t), createElementNS: (n, t) => new E(t), querySelector: (s) => (s === ".st-rail a.st-link[data-aivideo]" ? ray : null) };
  const $ = (s) => D[s];
  const window = modul ? { SmcAvProjeler: { liste() {}, silinebilir: () => false }, indexedDB: {}, SmcAvTaslakYaz: TY } : { SmcAvTaslakYaz: TY };
  const f = new Function("d", "$", "EN", "dil", "plat", "q", "avListe", "sonSay", "sunucuBos", "ORNEK", "MOCKHOST", "yol", "window",
    AV_ON + "var TIKON=" + kes(HESAP, "var TIKON=").slice(10) + ";\n" + F("el", "t", "LOC", "avModul", "avHref", "avSayi", "tarihNesne", "goreTarih", "avCiz", "suzgecGoster", "avYeniAcik", "avYeniYaz", "avSayacCiz", "avSilinir", "bulYaz", "ikonYap", "digerOge", "digerKur", "digerBagla", "avEdDurum", "avEdOge") +
    "\navCiz();return {avYeniYaz:avYeniYaz,plat:function(p){plat=p},liste:function(l){avListe=l}};");
  const r = f(d, $, EN, dil, plat, q, liste, sonSay, sunucuBos, false, false, (a) => (a === "aivideo" ? (dil === "en" ? "/en/ai-video" : "/ai-video") : "/"), window);
  if (api) Object.assign(api, r);
  return D;
}
const proje = (i) => ({ id: "avtest" + String(i).padStart(4, "0"), baslik: "Proje " + i, sahne: 3, oran: "9:16", sure: 30, tarih: 1766400000000 - i * 1000, renkler: ["#15120e"] });
const projeler = (n) => Array.from({ length: n }, (_, i) => proje(i + 1));

/* ---------- 1) boş durumlar ck-durum ---------- */
const BOS = {
  tr: { bulB: "Aramana uyan taslak yok", bulM: "Başka bir kelime dene ya da süzgeçleri temizle.", temizle: "Süzgeçleri temizle", bosB: "Henüz taslak yok",
    bosM: "Giriş yapmışken Stüdyo’da ürettiğin her taslak buraya kaydedilir ve 3 gün saklanır.", ac: '<a class="btn btn-ana" href="/">Stüdyo’yu aç</a>' },
  en: { bulB: "No drafts match your search", bulM: "Try another word or clear the filters.", temizle: "Clear filters", bosB: "No drafts yet",
    bosM: "Every draft you create in Studio while logged in is saved here for 3 days.", ac: '<a class="btn btn-ana" href="/en/">Open Studio</a>' },
};
for (const [dil, B] of Object.entries(BOS)) {
  test(`igux3 #1 ${dil}: #bulunamadi ve #gecmis-bos kit ck-durum iskeletinde (ikon, başlık, metin, eylem); metin aynı, eski .bos/.hs-simge yok`, () => {
    const h = SAYFA[dil];
    const bul = parca(h, "bulunamadi"), bos = parca(h, "gecmis-bos");
    for (const [p, ad] of [[bul, "bulunamadi"], [bos, "gecmis-bos"]]) {
      assert.ok(p.startsWith(`<div class="ck-durum gc-bos" id="${ad}" hidden>`), ad);
      assert.match(p, /<span class="ck-durum__ikon" aria-hidden="true"><svg class="ikon"[^>]*aria-hidden="true" focusable="false">/);
      assert.match(p, /<h2 class="ck-durum__baslik"[^>]*>[^<]+<\/h2>/);
      assert.match(p, /<p class="ck-durum__metin"[^>]*>[^<]+<\/p>/);
      assert.match(p, /<div class="ck-durum__eylem">/);
    }
    assert.ok(bul.includes(`<h2 class="ck-durum__baslik" id="bul-b">${B.bulB}</h2>`));
    assert.ok(bul.includes(`<p class="ck-durum__metin" id="bul-m">${B.bulM}</p>`));
    assert.ok(bul.includes(`<div class="ck-durum__eylem"><button type="button" class="btn btn-cizgi" id="temizle">${B.temizle}</button></div>`), "süzme sonucu: ikincil eylem");
    assert.ok(bos.includes(`<h2 class="ck-durum__baslik">${B.bosB}</h2>`) && bos.includes(`<p class="ck-durum__metin">${B.bosM}</p>`));
    assert.ok(bos.includes(`<div class="ck-durum__eylem">${B.ac}</div>`), "ilk kullanım: tek birincil eylem (btn-ana → panel.js tek amber)");
    assert.doesNotMatch(h, /class="bos"|hs-simge/);
    assert.equal((h.match(/class="btn btn-ana"/g) || []).length, 4, "btn-ana yalnız ilk kullanım boşu, kapalı, yakında ve hata kartında (aynı anda biri görünür)");
    assert.doesNotMatch(bul, /btn-ana|data-birincil/, "bulunamadı amber taşımaz");
    assert.doesNotMatch(h, /\sstyle=/);
  });
}
test("igux3 #1 CSS: eski .bos ve .hs-simge kuralları kalktı; ck-durum yalnız boyut/kırılma ile ayarlı, sabit renk yok", () => {
  assert.doesNotMatch(CSS, /\.st-icerik \.bos\b|hs-simge/);
  const r = CSS.match(/body\[data-sayfa="gecmis"\] \.st-icerik \.gc-bos[^{]*\{[^}]*\}/g) || [];
  assert.equal(r.length, 4, "başlık + metin (igux3) ve igux11 'başka yerler' satırı + [hidden]");
  assert.ok(r[0].includes("overflow-wrap:anywhere"), "uzun arama metni başlıkta kırılır");
  for (const x of r) assert.doesNotMatch(x, /#[0-9a-f]{3,6}\b|rgb\(|px/i);
});

/* ---------- 2) bulunamadı iki dize + sayaç ---------- */
for (const dil of ["tr", "en"]) {
  const ar = dil === "en" ? "No results for “kış”" : "“kış” için sonuç yok";
  test(`igux3 #2 ${dil}: arama varken "“{q}” için sonuç yok" + metin + "Süzgeçleri temizle"; sayaç gizli ama başlığı duyurur`, () => {
    const D = calistir({ dil, plat: "hepsi", q: "kış", liste: [], bul: true, sonSay: dil === "en" ? "0 drafts" : "0 taslak" });
    assert.equal(D["#bulunamadi"].hidden, false);
    assert.equal(D["#bul-b"].textContent, ar);
    assert.equal(D["#bul-m"].hidden, false);
    assert.equal(D["#temizle"].textContent, dil === "en" ? "Clear filters" : "Süzgeçleri temizle");
    assert.equal(D["#sonuc-say"].className, "sonuc-say ck-gizli", "boş durumda sayaç görünmez");
    assert.equal(D["#sonuc-say"].textContent, ar, "tek duyuru #sonuc-say durum başlığını söyler ('0 taslak' değil)");
  });
  test(`igux3 #2 ${dil}: yalnız tür seçiliyken "Bu türde içerik yok" + "Tüm türleri göster", metin satırı yok`, () => {
    const D = calistir({ dil, plat: "blog", q: "", liste: projeler(2), bul: true });
    assert.equal(D["#bul-b"].textContent, dil === "en" ? "No content of this type" : "Bu türde içerik yok");
    assert.equal(D["#bul-m"].hidden, true);
    assert.equal(D["#temizle"].textContent, dil === "en" ? "Show all types" : "Tüm türleri göster");
    assert.equal(D["#sonuc-say"].className, "sonuc-say ck-gizli");
    assert.equal(D["#av-projeler"].hidden, true, "tür süzgecinde AI bölümü yok");
  });
  test(`igux3 #2 ${dil}: AI Video süzgecinde aramaya uyan proje yoksa arama dizesi; sonuç varken sayaç görünür`, () => {
    const D = calistir({ dil, plat: "aivideo", q: "kış", liste: projeler(2) });
    assert.equal(D["#bulunamadi"].hidden, false);
    assert.equal(D["#bul-b"].textContent, ar);
    const D2 = calistir({ dil, plat: "aivideo", q: "", liste: projeler(2) });
    assert.equal(D2["#bulunamadi"].hidden, true);
    assert.equal(D2["#sonuc-say"].className, "sonuc-say");
    assert.equal(D2["#sonuc-say"].textContent, dil === "en" ? "2 AI Video projects" : "2 AI Video projesi");
  });
}
test("igux3 #2: bulunamadı gizliyken sayaç yeniden görünür (ck-gizli kalmaz); bulYaz avCiz'in iki çıkışında da çağrılır, yalnız textContent", () => {
  const D = calistir({ plat: "hepsi", q: "", liste: projeler(1), sonSay: "3 taslak" });
  assert.equal(D["#sonuc-say"].className, "sonuc-say");
  assert.equal(D["#sonuc-say"].textContent, "3 taslak · 1 AI Video projesi");
  const c = kes(HESAP, "function avCiz(");
  assert.equal(c.split("bulYaz(sy);").length - 1, 2, "erken dönüş ve son");
  const b = kes(HESAP, "function bulYaz(");
  assert.doesNotMatch(b, /innerHTML|insertAdjacentHTML|outerHTML/);
  /* modül yokken (IndexedDB yok) erken dönüşte de sayaç doğru */
  const D3 = calistir({ plat: "linkedin", q: "", bul: true, modul: false });
  assert.equal(D3["#sonuc-say"].className, "sonuc-say ck-gizli");
  assert.equal(D3["#bul-b"].textContent, "Bu türde içerik yok");
});
test("igux3 #2: EN sözlükte yeni dizeler; Temizle düğmesi aramadan sonra arama kutusuna, tür süzgecinden sonra 'Tür' düğmesine odaklar (igux8)", () => {
  assert.equal(EN["“{q}” için sonuç yok"], "No results for “{q}”");
  assert.equal(EN["Bu türde içerik yok"], "No content of this type");
  assert.equal(EN["Tüm türleri göster"], "Show all types");
  assert.equal(EN["Süzgeçleri temizle"], "Clear filters");
  const k = kes(HESAP, "function gecmisKur(");
  /* igux9: "bugün silinecek" süzgeci de temizlenir; yalnız o açıksa odak arama kutusuna */
  assert.ok(k.includes("$('#temizle').addEventListener('click',function(){var ara=!!q||(bitiyor&&plat==='hepsi');q='';plat='hepsi';bitiyor=false;$('#ara').value='';turYaz();gcAdresYaz(true);yenile(0);$(ara?'#ara':'#gc-tur-ac').focus()});"));
});

test("igux3 inceleme 1: istek sürerken (#kayitlar[aria-busy]) bulunamadı yazılmaz — başlık/düğme eski hâlinde, sayaç boş ve gizli; yanıtta tek yazım", () => {
  for (const [plat, q, eskiB] of [["hepsi", "kahve", "“zqxw” için sonuç yok"], ["linkedin", "", "Bu türde içerik yok"], ["hepsi", "zqxwa", "“zqxw” için sonuç yok"]]) {
    const D = calistir({ plat, q, liste: [], bul: true, mesgul: true, eskiB, sonSay: "" });
    assert.equal(D["#bul-b"].textContent, eskiB, `${plat}/${q}: eski başlık görselde kalır (yeni q/tür yanıt gelmeden duyurulmaz)`);
    assert.equal(D["#temizle"].textContent, "Süzgeçleri temizle", "düğme metni de eski");
    assert.equal(D["#sonuc-say"].textContent, "", "sayaç boş: uçuşta duyuru yok");
    assert.equal(D["#sonuc-say"].className, "sonuc-say ck-gizli");
  }
  /* yanıt geldi (meşgul değil): başlık bir kez yazılır; aynı durum yeniden çizilince sayaca yeniden yazılmaz */
  const D = calistir({ plat: "hepsi", q: "zqxw", liste: [], bul: true, eskiB: "“zqxw” için sonuç yok", eskiSay: "“zqxw” için sonuç yok" });
  assert.equal(D["#sonuc-say"].textContent, "“zqxw” için sonuç yok");
  assert.equal(D["#sonuc-say"].yazim, 1, "yalnız kurulumdaki yazım (avCiz'in [sonSay,ek] yazımı ve bulYaz aynı metni yeniden yazmaz)");
  const b = kes(HESAP, "function bulYaz(");
  assert.ok(b.includes("if(on&&k&&k.getAttribute('aria-busy')==='true')n='';"));
  assert.ok(b.includes("if(typeof n==='string'&&s.textContent!==n)s.textContent=n;"), "aynı metin yeniden yazılmaz (çifte duyuru yok)");
  assert.doesNotMatch(kes(HESAP, "function avCiz("), /\$\('#sonuc-say'\)\.textContent=/, "avCiz sayaca doğrudan yazmaz");
});

/* ---------- 3) saklama cümlesi süzgeç satırında ---------- */
for (const [dil, metin, ad] of [["tr", "Stüdyo taslakları 3 gün saklanır.", "İçerikleri süz"], ["en", "Studio drafts are kept for 3 days.", "Filter content"]]) {
  test(`igux3 #3 ${dil}: saklama cümlesi #sonuc-say'ın yanında, süzgeç formunun hemen altında (yapışkan bölgenin dışında); başlık bloğunda yok; sayı 3 gün`, () => {
    const h = SAYFA[dil];
    assert.ok(h.includes(`</div>\n        </div>\n      </form>\n      <div class="sonuc-satir">\n        <p class="sonuc-say" id="sonuc-say" role="status"></p>\n        <details class="gc-sakla-d" id="gc-sakla-d">\n          <summary class="gc-sakla-ozet"><span class="saklama" id="gc-saklama">${metin}</span>`), "igux11: cümle sayaçtan sonra, saklama açıklamasının özetinde");
    assert.ok(/<\/details>\n      <\/div>\n      <div class="ck-uyari ck-uyari--uyari gc-bitiyor" id="gc-bitiyor" hidden>/.test(h), "igux9: silinecekler uyarısı sonuç satırının hemen altında");
    assert.ok(h.includes(`role="search" aria-label="${ad}" novalidate>`), "form adı arama kapsamını söyler (inceleme 5)");
    assert.doesNotMatch(h, /Taslakları süz|Filter drafts|>Taslaklar 3 gün|>Drafts are kept/);
    const bas = h.slice(h.indexOf('<div class="ekran-bas">'), h.indexOf("</div>", h.indexOf('<div class="ekran-bas">')));
    assert.doesNotMatch(bas, /saklama|3 gün|3 days/, "başlık bloğunda saklama cümlesi kalmadı");
    assert.equal((h.match(/class="[^"]*\bsaklama\b/g) || []).length, 1, "tek saklama cümlesi");
  });
}
test("igux3 #3: saklama AI Video süzgecinde gizli; Tümü, tür süzgeci, bulunamadı ve sunucu boşken görünür", () => {
  assert.equal(calistir({ plat: "aivideo", liste: projeler(2) })[".saklama"].hidden, true);
  assert.equal(calistir({ plat: "aivideo", liste: null })[".saklama"].hidden, true, "AI listesi yüklenirken de");
  assert.equal(calistir({ plat: "hepsi", liste: projeler(2) })[".saklama"].hidden, false);
  assert.equal(calistir({ plat: "blog", liste: [], bul: true })[".saklama"].hidden, false);
  assert.equal(calistir({ plat: "hepsi", liste: projeler(2), sunucuBos: true })[".saklama"].hidden, false, "taslak yok + AI var");
  assert.equal(calistir({ plat: "linkedin", modul: false })[".saklama"].hidden, false);
  assert.ok(!kes(HESAP, "function gecmisCiz(").includes("$('.saklama')"), "gecmisCiz artık saklamayı gizlemez");
});
test("igux3 #3 CSS: sonuç satırı süzgecin altında kendi satırında, saklama 13 px --ink2; ayraç yalnız görsel ve sayaç görünürken", () => {
  const k = (s) => { const i = CSS.indexOf(s); assert.ok(i >= 0, s); return CSS.slice(i, CSS.indexOf("}", i) + 1); };
  assert.match(k('body[data-sayfa="gecmis"] .st-icerik .sonuc-satir{'), /display:flex;[^}]*min-height:var\(--ck-lh-13\);margin:0 0 var\(--s3\)/);
  /* igux11: cümle açıklamanın özetinde (summary > .saklama); ayraç özetin ::before'unda */
  const s = k('body[data-sayfa="gecmis"] .st-icerik .gc-sakla-ozet>.saklama{');
  assert.match(s, /color:var\(--ink2\)/); assert.match(s, /font:var\(--t-13\)/);
  assert.match(k('body[data-sayfa="gecmis"] .st-icerik .sonuc-say:not(:empty):not(.ck-gizli)+.gc-sakla-d>.gc-sakla-ozet::before{'), /content:"·" \/ ""/);
  assert.doesNotMatch(CSS, /\.ekran-bas>\.saklama/, "eski sağ üst yerleşim kalktı");
  assert.doesNotMatch(CSS, /\.suzgec \.(sonuc-satir|sonuc-say|saklama)\b/, "sonuç satırı artık formun içinde değil");
});
test("igux3 inceleme 3: yapışkan çubuk yalnız arama + tür (igux8: her genişlikte); form gizliyken sonuç satırı da gizli", () => {
  assert.match(CSS, /\nbody\[data-sayfa="gecmis"\] \.st-icerik \.suzgec\{position:sticky;top:var\(--st-ust\);z-index:var\(--ck-z-ust\);/);
  assert.ok(!CSS.includes('@media (min-width:769px){\n  body[data-sayfa="gecmis"] .st-icerik .suzgec{position:sticky'), "≥769 sarmalı kalktı");
  assert.doesNotMatch(CSS, /\.sonuc-satir\{[^}]*position:sticky/);
  assert.ok(CSS.includes('body[data-sayfa="gecmis"] .st-icerik .suzgec[hidden]+.sonuc-satir{display:none}'));
  for (const h of Object.values(SAYFA)) assert.doesNotMatch(h.slice(h.indexOf('id="f-suzgec"'), h.indexOf("</form>")), /sonuc-say|saklama/);
});
test("igux3 inceleme 4: ≤600 sayaç ve saklama iki sabit satırda, ayraç çizilmez", () => {
  const i = CSS.indexOf("@media (max-width:600px){\n  /* igux3 inceleme 4"); assert.ok(i >= 0);
  const m = CSS.slice(i, CSS.indexOf("\n}", i));
  assert.ok(m.includes('.sonuc-satir{display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(var(--ck-lh-12),auto) minmax(var(--ck-lh-13),auto);gap:var(--s0) 0}'));
  assert.ok(m.includes('.sonuc-satir>.sonuc-say{grid-row:1;white-space:normal}'));
  /* igux11: cümle açıklamanın (details) özetinde; satır yine iki sabit satır */
  assert.ok(m.includes('.sonuc-satir>.gc-sakla-d{grid-row:2}'), "sayaç gizlense de (ck-gizli) cümle yerinde kalır");
  assert.ok(m.includes('.sonuc-say:not(:empty):not(.ck-gizli)+.gc-sakla-d>.gc-sakla-ozet::before{content:none}'));
});

/* ---------- 4) taslak yok + AI var ---------- */
for (const [dil, metin, href, ac] of [["tr", "Son 3 günde Stüdyo taslağı yok. ", "/", "Stüdyo’yu aç"], ["en", "No Studio drafts in the last 3 days. ", "/en/", "Open Studio"]]) {
  test(`igux3 #4 ${dil}: "taslak yok" notu tek satır ince metin, alt çizgili düz bağlantı (amber/düğme değil), #kayitlar'dan sonra`, () => {
    const h = SAYFA[dil];
    const not = `<p class="ince taslak-yok" id="taslak-yok" hidden>${metin}<a href="${href}">${ac}</a></p>`;
    assert.ok(h.includes(not));
    assert.ok(h.indexOf('id="kayitlar"') < h.indexOf(not) && h.indexOf(not) < h.indexOf('id="bulunamadi"'), "AI listesi ve (boş) taslak listesinden sonra");
    assert.doesNotMatch(not, /btn|data-birincil/);
  });
}
test("igux3 #4: not yalnız Tümü'nde, arama yokken, sunucu listesi boş ve AI projesi varken görünür", () => {
  assert.equal(calistir({ plat: "hepsi", liste: projeler(2), sunucuBos: true })["#taslak-yok"].hidden, false);
  assert.equal(calistir({ plat: "hepsi", liste: [], sunucuBos: true })["#taslak-yok"].hidden, true, "AI de yoksa ilk kullanım boş durumu");
  assert.equal(calistir({ plat: "hepsi", liste: projeler(2), sunucuBos: false })["#taslak-yok"].hidden, true, "taslak varken");
  assert.equal(calistir({ plat: "hepsi", q: "kış", liste: projeler(2), sunucuBos: true })["#taslak-yok"].hidden, true, "arama sürerken");
  assert.equal(calistir({ plat: "aivideo", liste: projeler(2), sunucuBos: true })["#taslak-yok"].hidden, true, "AI Video süzgecinde");
  assert.equal(calistir({ plat: "linkedin", liste: projeler(2), sunucuBos: true })["#taslak-yok"].hidden, true, "tür süzgecinde (bayat sunucuBos)");
  assert.equal(calistir({ plat: "hepsi", liste: null, sunucuBos: true })["#taslak-yok"].hidden, true, "AI listesi okunmadan");
  const D = calistir({ plat: "hepsi", liste: projeler(2), sunucuBos: true });
  assert.equal(D["#gecmis-bos"].hidden, true); assert.equal(D["#f-suzgec"].hidden, false); assert.equal(D["#av-projeler"].hidden, false);
});
test("igux3 #4 CSS: not 13 px --ink2, sabit renk yok", () => {
  const i = CSS.indexOf('body[data-sayfa="gecmis"] .st-icerik .taslak-yok{'); assert.ok(i >= 0);
  const r = CSS.slice(i, CSS.indexOf("}", i) + 1);
  assert.match(r, /color:var\(--ink2\)/); assert.match(r, /font:var\(--t-13\)/); assert.doesNotMatch(r, /#[0-9a-f]{3,6}\b/i);
});

/* ---------- 5) arama etiketi ---------- */
for (const [dil, et, yer] of [["tr", "İçeriklerde ara", "Başlık ya da metin"], ["en", "Search content", "Title or text"]]) {
  test(`igux3 #5 ${dil}: arama etiketi ve yer tutucu kapsamı söyler (taslak + AI Video başlığı)`, () => {
    const h = SAYFA[dil];
    assert.ok(h.includes(`<label class="etiket" for="ara">${et}</label>`));
    assert.ok(h.includes(`placeholder="${yer}"`));
    assert.doesNotMatch(h, /Taslaklarda ara|Konu ya da metin|Search drafts|Topic or text/);
  });
}

/* ---------- 8) AI Video süzgeç seçeneği ---------- */
test("igux3 #8 (igux1 inceleme 8): yeni proje açamayan ve projesi olmayan hesapta AI Video seçeneği gizli", () => {
  assert.equal(calistir({ liste: [], ray: { hidden: true } }).cip.hidden, true, "erişim yok + proje yok");
  assert.equal(calistir({ liste: [], ray: null }).cip.hidden, true, "raydaki bağlantı yok");
  assert.equal(calistir({ liste: null, ray: { hidden: true } }).cip.hidden, true, "AI listesi okunmadan da (erişim yok)");
  assert.equal(calistir({ liste: [], ray: { hidden: false } }).cip.hidden, false, "erişim var");
  assert.equal(calistir({ liste: projeler(2), ray: { hidden: true } }).cip.hidden, false, "erişim yok ama proje var: açma/silme için kalır");
  assert.equal(calistir({ plat: "aivideo", liste: [], ray: { hidden: true } }).cip.hidden, false, "seçiliyken elden alınmaz");
  assert.equal(calistir({ liste: projeler(2), modul: false }).cip.hidden, true, "IndexedDB/modül yoksa hep gizli");
});
test("igux3 #8: bayrak olayı (smc:aivideo → avYeniYaz) seçeneği listeyi çizmeden açar/kapatır; süzgeçten çıkınca gizlenir", () => {
  const ray = { hidden: true }, api = {};
  const D = calistir({ plat: "aivideo", liste: [], ray, api });
  assert.equal(D.cip.hidden, false);
  api.plat("hepsi"); api.avYeniYaz();
  assert.equal(D.cip.hidden, true, "Tümü'ne dönünce gizli");
  ray.hidden = false; api.avYeniYaz();
  assert.equal(D.cip.hidden, false, "erişim gelince görünür");
  ray.hidden = true; api.liste(projeler(1)); api.avYeniYaz();
  assert.equal(D.cip.hidden, false, "proje varken görünür");
  assert.ok(!kes(HESAP, "function avYeniYaz(").includes("avCiz("), "liste yeniden çizilmez (odak korunur)");
  assert.ok(kes(HESAP, "function gecmisKur(").includes("var pa=$('#tur-aivideo');if(pa&&!avModul()&&pa.parentNode)pa.parentNode.hidden=true;"), "modül yokken ilk karede gizli (değişmedi)");
});

/* ---------- kapsam ---------- */
test("igux3 kapsam: Viral bayrağı, kilitliMi, hak/fiyat metni ve hak-cip bu fazın kodunda yok; saklama süreleri değişmedi", () => {
  const js = F("bulYaz", "avYeniYaz") + kes(HESAP, "function avCiz(");
  assert.doesNotMatch(js, /viral|kilitliMi|fiyat|ödeme|iyzico|hak-cip|smcHak/i);
  for (const h of Object.values(SAYFA)) {
    assert.ok(/en çok 10|up to 10/.test(h) && /en geç 30 gün|30 days at most/.test(h), "AI Video saklama cümlesi (igux1) aynı");
    assert.equal((h.match(/3 gün|3 days/g) || []).length, 4, "3 gün: saklama satırı, igux11 açıklamasındaki taslak satırı, taslak-yok notu, ilk kullanım boşu");
  }
});
