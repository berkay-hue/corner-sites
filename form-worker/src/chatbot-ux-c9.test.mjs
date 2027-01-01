// node --test src/chatbot-ux-c9.test.mjs — Chatbot UX C9 sihirbaz akışı (cbux YOL §1 C9): yalnız dosya okur, ağ/gerçek DOM yok.
// Her madde bir test: A-03/1 ayrı tanıtım kartı yok, tek satır kartın içinde (--ink-2) ve kart h1 hizasında; A-03/2 ≤768 yapışkan
// Geri/İleri çubuğu (alt sekme çubuğu + safe-area + çerez bandı üstü, 44 px, tek birincil) ve toast/odak payı; A-03/6 AI modunda
// önce Bilgi tabanı, sonra kapalı "Yedek hazır cevaplar"; A-08/2 (K7) S.igAcik yanlışken giriş ve kanal notu "web siten" +
// Instagram "yakında" (TR/EN), doğruyken metin aynı. Değişmeyenler: mod varsayılanı Karma, 3 adım, POST gövdesi; C4 notu (tek yapışkan çubuk).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const oku = p => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const CSS = oku("assets/chatbot.css");
const JS = oku("assets/chatbot.js");
const TR = oku("chatbot.html");
const EN = oku("en/chatbot.html");
const KURAL = CSS.replace(/\/\*[\s\S]*?\*\//g, "");
// chatbot.js içinden tek fonksiyon (2 boşluk girintili, sonraki "\n  function " / "\n  /*" / "\n  var "a kadar) — c1…c7 deseni
const fonk = (ad) => {
  const m = JS.match(new RegExp(`\\n  function ${ad}\\([\\s\\S]*?\\n  (?=function |/\\*|window\\.|var )`));
  assert.ok(m, ad + " bulunamadı");
  return m[0];
};
// @media bloğunun gövdesi (iç içe süslü parantez sayılarak)
const medya = (kosul) => {
  const out = []; let i = 0;
  while ((i = KURAL.indexOf(`@media ${kosul}{`, i)) >= 0) {
    let j = i + `@media ${kosul}{`.length, d = 1; const bas = j;
    while (d && j < KURAL.length) { if (KURAL[j] === "{") d++; else if (KURAL[j] === "}") d--; j++; }
    out.push(KURAL.slice(bas, j - 1)); i = j;
  }
  return out.join("\n");
};

/* ---------- küçük sahte DOM: sihirbaz gerçek kaynaktan çalışır, form parçaları saplanır ---------- */
class El {
  constructor(tag) { this.tagName = tag; this.attrs = new Map(); this.children = []; this.l = {}; this._text = ""; this.className = ""; this.hidden = false; this.open = false; }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  removeAttribute(k) { this.attrs.delete(k); }
  hasAttribute(k) { return this.attrs.has(k); }
  appendChild(c) { this.children.push(c); c.parent = this; return c; }
  addEventListener(t, fn) { (this.l[t] = this.l[t] || []).push(fn); }
  yay(t) { (this.l[t] || []).forEach((fn) => fn({ preventDefault() {} })); }
  focus() { DOC.odak = this; }
  set textContent(v) { this.children = []; this._text = String(v); }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(""); }
  get classList() { const e = this; return { add(x) { e.className = (e.className + " " + x).trim(); }, contains(x) { return e.className.split(" ").includes(x); }, toggle() {} }; }
  hepsi(f, out = []) { for (const c of this.children) if (c instanceof El) { if (f(c)) out.push(c); c.hepsi(f, out); } return out; }
  sinif(x) { return this.hepsi((c) => c.className.split(" ").includes(x)); }
  etiket(t) { return this.hepsi((c) => c.tagName === t); }
}
class Metin { constructor(t) { this.textContent = String(t); } }
const DOC = { createElement: (t) => new El(t), createTextNode: (t) => new Metin(t), odak: null };

function kur({ en = false, botlar = [], igAcik = false } = {}) {
  const T = (tr, enM) => (en ? enM : tr);
  const kayit = { istek: [], radyo: [], mod: null, kutu: [] };
  const kok = new El("div");
  const S = { botlar, igAcik, bot: botlar[0] || null, kota: null };
  const R = {};
  const govde = [
    "function f(s,p){return String(s).replace(/\\{(\\w+)\\}/g,function(m,k){return p&&p[k]!=null?String(p[k]):m})}",
    fonk("h"), fonk("ekle"), fonk("dugme"), fonk("ornekSohbet"), fonk("sihirbaz"),
    "return sihirbaz;"].join("\n");
  const ikon = (ad) => { const s = new El("svg"); s.className = "cb-ikon"; s.setAttribute("data-ikon", ad); return s; };
  const bosalt = (e) => { e.children = []; e._text = ""; return e; };
  const alanKutu = (o) => { const k = new El("div"); k.className = "alan-k"; k.setAttribute("data-etiket", o.etiket); const inp = new El(o.tur === "textarea" ? "textarea" : "input"); k.appendChild(inp); const hata = new El("p"); kayit.kutu.push(o); return { kok: k, inp, hata }; };
  const modSecici = (sec, fn) => { kayit.mod = { sec, fn }; const e = new El("div"); e.className = "cb-mod-sec"; e.setAttribute("data-secili", sec); return e; };
  const radyoKart = (ad, deger, baslik, acik, secili, fn) => { const e = new El("div"); e.className = "cb-radyo-kart"; e.setAttribute("data-d", deger); e.setAttribute("data-secili", String(!!secili)); kayit.radyo.push({ deger, baslik, fn }); return e; };
  const paketForm = () => { const e = new El("div"); e.className = "cb-paket-form"; return e; };
  const cipAlan = (o) => { o.yaz(["ornek.com"]); const k = new El("div"); k.className = "cb-cip-alan"; return { kok: k, inp: new El("input"), hata: new El("p"), ekleIt: () => true }; };
  const anahtar = (etiket) => { const e = new El("label"); e.className = "cb-anahtar"; e.setAttribute("data-etiket", etiket); return e; };
  const PK = () => ({ doldur: () => ({ niyetler: new Array(17).fill(0), karsilama: "", menu: [] }) });
  const istek = (yol, yontem, g) => { kayit.istek.push({ yol, yontem, g }); return { then() {} }; };
  const api = { bosMu: () => false, mesgul: () => () => {} };
  const fn = new Function("d", "T", "EN", "ikon", "bosalt", "api", "S", "R", "kok", "SN", "alanKutu", "modSecici", "radyoKart", "paketVar", "PK", "paketForm",
    "cipAlan", "anahtar", "istek", "alanHata", "nedenMetni", "botYukle", "geriBildir", "eylemHata", "listeGuncelle", "botYukleHazir", "sr", govde);
  const sihirbaz = fn(DOC, T, en, ikon, bosalt, api, S, R, kok, { AD: 60, BILGI: 20000, ALAN: 10 }, alanKutu, modSecici, radyoKart, () => true, PK, paketForm,
    cipAlan, anahtar, istek, () => { kayit.alanHata = true; }, (n, a) => n + ":" + a, () => {}, () => {}, () => {}, () => {}, () => {}, (m) => { const e = new El("span"); e.className = "sr"; e.textContent = m; return e; });
  // tas2-chatbot: kökte tek sarmalayıcı (.cb-sih-duzen); önce "Örnek" sohbet sahnesi, sonra sihirbaz kartı
  const kutu = () => kok.children[0].children[1];
  const ileri = () => kutu().sinif("cb-sih-alt")[0].children.find((b) => b.hasAttribute("data-birincil")).yay("click");
  const geri = () => kutu().sinif("cb-sih-alt")[0].children[0].yay("click");
  const adAyarla = (v) => kayit.kutu.find((o) => o.etiket === T("Bot adı", "Bot name")).giris(v);
  return { sihirbaz, kok, kutu, kayit, S, R, ileri, geri, adAyarla, T };
}
const cocukSinif = (e) => e.children.filter((c) => c instanceof El).map((c) => c.tagName + (c.className ? "." + c.className.split(" ")[0] : ""));

/* ---------- A-03/1 ---------- */
test("A-03/1: ilk botta ayrı tanıtım kartı (.cb-bos) yok; tek satır 1. adım başlığının altında, kartın içinde (TR/EN)", () => {
  for (const en of [false, true]) {
    const s = kur({ en }); s.sihirbaz(false);
    assert.equal(s.kok.children.length, 1, "kökte yalnız sihirbaz düzeni");
    assert.equal(s.kok.children[0].className, "cb-sih-duzen");
    assert.equal(s.kok.children[0].children.length, 2, "örnek sohbet sahnesi + sihirbaz kartı");
    assert.equal(s.kok.sinif("cb-tel-log").length, 0, "örnek, test günlüğü sınıfını kullanmaz");
    assert.equal(s.kutu().className, "cb-sihirbaz sheet");
    assert.equal(s.kok.sinif("cb-bos").length, 0);
    const bas = s.kutu().sinif("cb-sih-bas")[0];
    assert.ok(bas, "başlık grubu");
    assert.deepEqual(cocukSinif(bas), ["h2.cb-sih-baslik", "p.cb-sih-not"]);
    assert.equal(bas.children[1].textContent, en ? "Three short steps; you can change everything later." : "Üç kısa adım; sonra her şeyi değiştirebilirsin.");
    assert.deepEqual(cocukSinif(s.kutu()).slice(0, 2), ["ol.cb-adimlar", "div.cb-sih-bas"]);
  }
  // eski metin (Instagram vaadi) ve sınıf kaynakta yok
  assert.doesNotMatch(JS, /class:'bos cb-bos'/);
  assert.doesNotMatch(JS, /Üç kısa adımda sitene ve Instagram/);
  assert.doesNotMatch(KURAL, /\.cb-bos[{ ,.]/);
});

test("A-03/1: satır yalnız ilk botun 1. adımında; 'Yeni bot' (vazgeçilir) ve sonraki adımlarda başlık tek", () => {
  const s = kur({ botlar: [{ id: 1 }] }); s.sihirbaz(true);
  assert.equal(s.kutu().sinif("cb-sih-not").length, 0);
  assert.equal(s.kutu().children[1].tagName, "h2");
  const t = kur(); t.sihirbaz(false); t.adAyarla("Mağaza asistanı"); t.ileri();
  assert.equal(t.kutu().sinif("cb-sih-not").length, 0, "2. adımda yok");
  assert.equal(t.kutu().children[1].tagName, "h2");
  t.geri();
  assert.equal(t.kutu().sinif("cb-sih-not").length, 1, "1. adıma dönünce yeniden");
});

test("A-03/1: kart sayfa başlığıyla aynı sol kenarda (margin-inline:0), satır --ink-2 gövde küçük", () => {
  assert.match(KURAL, /\n\.cb-kok \.cb-sihirbaz\{--cb-sih-p:var\(--s5\);display:grid;gap:var\(--s4\);max-width:720px;margin-inline:0;padding:var\(--cb-sih-p\);border-radius:var\(--ck-r-lg\)\}/);
  assert.doesNotMatch(KURAL, /\.cb-sihirbaz\{[^}]*margin-inline:auto/);
  assert.match(KURAL, /\n\.cb-sih-bas\{display:grid;gap:var\(--s1\)\}/);
  assert.match(KURAL, /\n\.cb-sih-not\{margin:0;color:var\(--ink2\);font:var\(--cb-fk\)\}/);
  // dar ekran iç boşluğu değişkenle (yapışkan çubuk kenara bununla uzanır)
  assert.match(medya("(max-width:520px)"), /\.cb-kok \.cb-sihirbaz\{--cb-sih-p:var\(--s4\)\}/);
  assert.match(medya("(width<360px)"), /\.cb-kok \.cb-sihirbaz\{--cb-sih-p:var\(--s3\)\}\.cb-niyet-govde,\.cb-bos-k\{padding:var\(--s3\)\}/);
});

/* ---------- A-03/2 ---------- */
test("A-03/2: ≤768'de Geri/İleri çubuğu alt sekme çubuğu + safe-area + çerez bandı üstüne yapışır, 44 px, kart kenarına uzanır; alçak ekranda (<500) akışta", () => {
  const m = medya("(max-width:768px) and (min-height:500px)");
  assert.match(m, /\.cb-sihirbaz>\.cb-sih-alt\{position:sticky;bottom:calc\(var\(--alt-bar\) \+ env\(safe-area-inset-bottom,0px\) \+ var\(--cerez-h,0px\)\);z-index:var\(--ck-z-yapiskan\);margin:0 calc\(0px - var\(--cb-sih-p\)\) calc\(0px - var\(--cb-sih-p\)\);padding:var\(--s3\) var\(--cb-sih-p\);border-radius:0 0 var\(--ck-r-lg\) var\(--ck-r-lg\);background:var\(--surface\)\}/);
  // 44 px düğme yatay telefonda da (yükseklik koşulu yok); yapışkanlık yalnız yükseklik ≥500'de
  assert.match(medya("(max-width:768px)"), /^\.cb-sih-alt>\.btn\{min-height:var\(--dokunma\)\}/m);
  assert.doesNotMatch(medya("(max-width:768px)"), /cb-sih-alt\{position:sticky|cb-sih-alt\)\{scroll-padding/);
  assert.match(medya("(max-width:560px)"), /\.cb-sih-alt>\[data-birincil\]\{flex:1 1 auto\}/);
  // geniş ekranda akışta (yapışkan değil)
  assert.match(KURAL, /\n\.cb-sih-alt\{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:var\(--s2\);margin:0;padding-top:var\(--s4\);border-top:1px solid var\(--line\)\}/);
});

test("A-03/2: Geri ikincil (btn-cizgi), İleri tek birincil (data-birincil); 1. adımda vazgeçilirse Vazgeç metin düğmesi; R.sihAlt çubuk", () => {
  const s = kur({ botlar: [{ id: 1 }] }); s.sihirbaz(true);
  let alt = s.kutu().sinif("cb-sih-alt")[0];
  assert.equal(s.R.sihAlt, alt);
  assert.deepEqual(alt.children.map((b) => [b.className, b.textContent, b.hasAttribute("data-birincil")]), [["btn btn-metin", "Vazgeç", false], ["btn btn-ana", "İleri", true]]);
  s.adAyarla("X"); s.ileri();
  alt = s.kutu().sinif("cb-sih-alt")[0];
  assert.equal(s.R.sihAlt, alt, "her çizimde güncel çubuk");
  assert.deepEqual(alt.children.map((b) => [b.className, b.textContent, b.hasAttribute("data-birincil")]), [["btn btn-cizgi", "Geri", false], ["btn btn-ana", "İleri", true]]);
  assert.equal(s.kutu().hepsi((e) => e.hasAttribute("data-birincil")).length, 1, "kartta tek birincil");
  assert.equal(s.kutu().children.at(-1), alt, "çubuk kartın son çocuğu (yapışkan kapsayıcısı kart)");
});

test("A-03/2: toast yapışkan sihirbaz çubuğunu sayar (İleri'yi örtmez); editör çizilince R sıfırlanır", () => {
  assert.match(fonk("altPayYaz"), /\[R\.altCubuk,R\.cevapKap,R\.sihAlt\]\.forEach/);
  assert.match(JS, /ALAN=\{\};CIP=\[\];R=\{durumlar:\[\],kaydetler:\[\]\};/);
  const st = {};
  const doc = { querySelector: (q) => (q === ".ck-toast-bolge .ck-toast" ? {} : null), documentElement: { clientWidth: 390, style: { setProperty: (k, v) => { st[k] = v; }, removeProperty: (k) => { delete st[k]; } } } };
  const el = (r) => ({ isConnected: true, getClientRects: () => [r], getBoundingClientRect: () => r });
  const R = { altCubuk: null, cevapKap: null, sihAlt: el({ top: 719, bottom: 788 }), testYan: null };
  const yaz = new Function("d", "R", "window", "getComputedStyle", "altRaf", "altSon", "mqGenis", `${fonk("altOzellik")}${fonk("altPayYaz")}; return altPayYaz;`)(doc, R, { innerHeight: 844 }, () => ({ position: "sticky" }), 0, "", { matches: false });
  yaz();
  assert.equal(st["--cb-alt-ust"], "125px", "844 - 719: toast bölgesi çubuğun 8 px üstünde");
});

test("A-03/2 (WCAG 2.4.11): ≤768'de odaklanan alan yapışkan çubuğun altında kalmaz; toast kuralı daha özgül kalır", () => {
  assert.match(medya("(max-width:768px) and (min-height:500px)"), /html:has\(\.cb-sihirbaz>\.cb-sih-alt\)\{scroll-padding-bottom:calc\(var\(--alt-bar\) \+ env\(safe-area-inset-bottom,0px\) \+ var\(--cerez-h,0px\) \+ var\(--dokunma\) \+ 2\*var\(--s3\) \+ 1px \+ var\(--s4\)\)\}/);
  assert.ok(KURAL.includes("html:has(#cb-kok):has(.ck-toast-bolge .ck-toast:not([data-cikis])){scroll-padding-bottom:"), "C6 toast payı yerinde");
});

test("C4 notu: sihirbazda editörün kayıt çubuğu yok — ekranda tek yapışkan alt çubuk; C4 ≤430 kuralı aynen", () => {
  const sih = fonk("sihirbaz").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(sih, /cb-alt-cubuk|altCubuk/, "kod (yorum dışı) kayıt çubuğu çizmez");
  assert.match(sih, /bosalt\(kok\);/);
  const s = kur({ botlar: [{ id: 1 }] }); s.sihirbaz(true);
  assert.equal(s.kok.sinif("cb-alt-cubuk").length, 0);
  assert.match(medya("(max-width:430px)"), /\.cb-alt-cubuk \.cb-durum\[data-tur=hata\]\{flex-basis:100%\}/);
  assert.match(medya("(max-width:768px)"), /\.cb-alt-cubuk\{position:sticky;bottom:calc\(var\(--alt-bar\) \+ env\(safe-area-inset-bottom,0px\) \+ var\(--s2\)\);z-index:var\(--ck-z-yapiskan\)\}/);
});

/* ---------- A-03/6 ---------- */
test("A-03/6: AI modunda önce Bilgi tabanı, sonra kapalı 'Yedek hazır cevaplar' (özet: seçili başlangıç); radyo grubunun adı gizli legend 'Başlangıç'", () => {
  for (const en of [false, true]) {
    const s = kur({ en }); s.sihirbaz(false); s.adAyarla("X"); s.kayit.mod.fn("ai"); s.ileri();
    const k = s.kutu();
    assert.deepEqual(cocukSinif(k), ["ol.cb-adimlar", "h2.cb-sih-baslik", "div.alan-k", "details.cb-sih-yedek", "div.cb-sih-alt"]);
    assert.equal(k.children[2].getAttribute("data-etiket"), en ? "Knowledge base" : "Bilgi tabanı");
    const yd = k.children[3];
    assert.equal(yd.open, false, "kapalı gelir");
    const ozet = yd.children[0];
    assert.equal(ozet.tagName, "summary");
    assert.deepEqual(cocukSinif(ozet), ["span.cb-sih-yedek-ad", "span.cb-sih-yedek-sec", "svg.cb-ikon"]);
    assert.equal(ozet.children[0].textContent, en ? "Backup quick replies" : "Yedek hazır cevaplar");
    assert.equal(ozet.children[1].textContent, en ? "Start from a template" : "Hazır şablonla başla");
    assert.deepEqual(cocukSinif(yd), ["summary", "p.ipucu", "fieldset.secim-grup", "div.cb-paket-kap"]);
    const lg = yd.children[2].children[0];
    assert.equal(lg.tagName, "legend"); assert.equal(lg.className, "sr"); assert.equal(lg.textContent, en ? "Starting point" : "Başlangıç", "özet adı ikinci kez okunmaz");
    // seçim özeti günceller
    s.kayit.radyo.find((r) => r.deger === "bos").fn();
    assert.equal(ozet.children[1].textContent, en ? "Start empty" : "Boş başla");
  }
});

test("A-03/6: açık/kapalı durumu ve seçim Geri–İleri'de korunur; POST gövdesi aynı biçim (ad, mod, dil, sablon)", () => {
  const s = kur(); s.sihirbaz(false); s.adAyarla("Mağaza asistanı"); s.kayit.mod.fn("ai"); s.ileri();
  let yd = s.kutu().sinif("cb-sih-yedek")[0];
  yd.open = true; yd.yay("toggle");
  s.kayit.radyo.find((r) => r.deger === "bos").fn();
  s.ileri(); s.geri();
  yd = s.kutu().sinif("cb-sih-yedek")[0];
  assert.equal(yd.open, true);
  assert.equal(yd.children[0].children[1].textContent, "Boş başla");
  s.ileri(); s.ileri();
  assert.deepEqual(s.kayit.istek, [{ yol: "/gen/bot", yontem: "POST", g: { ad: "Mağaza asistanı", mod: "ai", dil: "tr", sablon: "bos" } }]);
});

test("A-03/6: Hazır ve Karma modda sıra aynı (başlangıç → paket → [Karma: bilgi tabanı]); details yok; varsayılan mod Karma, 3 adım", () => {
  const s = kur(); s.sihirbaz(false);
  assert.equal(s.kayit.mod.sec, "karma", "mod varsayılanı Karma");
  assert.equal(s.kutu().children[0].children.length, 3, "3 adım");
  s.adAyarla("X"); s.ileri();
  assert.deepEqual(cocukSinif(s.kutu()), ["ol.cb-adimlar", "h2.cb-sih-baslik", "fieldset.secim-grup", "div.cb-paket-kap", "div.alan-k", "div.cb-sih-alt"]);
  assert.equal(s.kutu().sinif("secim-grup")[0].children[0].className, "", "legend görünür");
  assert.equal(s.kutu().sinif("secim-grup")[0].children[0].textContent, "Başlangıç");
  const h = kur(); h.sihirbaz(false); h.adAyarla("X"); h.kayit.mod.fn("hazir"); h.ileri();
  assert.deepEqual(cocukSinif(h.kutu()), ["ol.cb-adimlar", "h2.cb-sih-baslik", "fieldset.secim-grup", "div.cb-paket-kap", "div.cb-sih-alt"]);
  h.ileri(); h.ileri();
  assert.deepEqual(h.kayit.istek[0].g, { ad: "X", mod: "hazir", dil: "tr", sablon: "genel" });
});

test("A-03/6: yedek details özeti 44 px dokunma (--cb-d), odak halkası, ikon dönüşü; hareket azaltılınca geçiş yok", () => {
  assert.match(KURAL, /\n\.cb-sih-yedek>summary\{display:flex;flex-wrap:wrap;align-items:center;gap:var\(--s1\) var\(--s3\);min-height:var\(--cb-d\);padding:var\(--s2\) var\(--s3\);border-radius:var\(--ck-r-md\);cursor:pointer\}/);
  assert.match(KURAL, /@media \(max-width:768px\),\(pointer:coarse\)\{\.cb-kok,\.cb-cekmece\{--cb-d:var\(--dokunma\)\}\}/);
  assert.match(KURAL, /\n\.cb-sih-yedek>summary:focus-visible\{outline:var\(--odak-kalin\) solid var\(--focus\);outline-offset:var\(--odak-aralik\)\}/);
  assert.match(KURAL, /\n\.cb-sih-yedek\[open\]>summary>\.cb-ikon\{transform:rotate\(180deg\)\}/);
  assert.match(KURAL, /\n\.cb-sih-yedek>summary::-webkit-details-marker\{display:none\}/);
  assert.match(medya("(prefers-reduced-motion:reduce)"), /\.cb-sih-yedek>summary>\.cb-ikon\{transition:none\}/);
  // details içeriği tek kutu (::details-content): aralık çocukların üst boşluğuyla
  assert.match(KURAL, /\n\.cb-sih-yedek>:not\(summary\)\{margin:var\(--s3\) var\(--s3\) 0\}/);
});

/* ---------- A-08/2 (K7) ---------- */
const GIRIS = {
  kapali: ["Web siten için sohbet botu: hazır cevap, AI ya da ikisi birlikte. Instagram DM yakında.", "A chatbot for your website: quick replies, AI, or both. Instagram DMs coming soon."],
  acik: ["Web siten ve Instagram DM’lerin için sohbet botu: hazır cevap, AI ya da ikisi birlikte.", "A chatbot for your website and Instagram DMs: quick replies, AI, or both."],
};
test("A-08/2: durağan giriş metni S.igAcik yanlış dalı (TR/EN); JS Instagram açıkken önceki metni yazar, kapalıyken aynı metni", () => {
  assert.ok(TR.includes(`<p class="giris-p">${GIRIS.kapali[0]}</p>`));
  assert.ok(EN.includes(`<p class="giris-p">${GIRIS.kapali[1]}</p>`));
  for (const [ig, i, en] of [[false, 0, false], [false, 1, true], [true, 0, false], [true, 1, true]]) {
    const p = { textContent: "?" };
    const yaz = new Function("d", "S", "T", fonk("girisYaz") + " return girisYaz;")({ querySelector: (q) => (q === ".cb-bas .giris-p" ? p : null) }, { igAcik: ig }, (a, b) => (en ? b : a));
    yaz();
    assert.equal(p.textContent, GIRIS[ig ? "acik" : "kapali"][i]);
  }
  // bayrak okunduktan hemen sonra yazılır; IG bayrağı ve akışı aynı
  assert.match(JS, /S\.kota=j\.kota\|\|null;S\.igAcik=!!j\.ig_acik;girisYaz\(\);\n      if\(!S\.botlar\.length\)\{sihirbaz\(false\);return\}/);
  // meta açıklaması (pazarlama/SEO) bu fazda değişmedi
  assert.ok(TR.includes('content="Web siten ve Instagram DM’lerin için sohbet botu kur'));
});

test("A-08/2: 3. adım kanal notu — Instagram kapalıyken 'yakında', açıkken önceki metin (TR/EN)", () => {
  const not = (o) => { const s = kur(o); s.sihirbaz(false); s.adAyarla("X"); s.ileri(); s.ileri(); return s.kutu().sinif("cb-not")[0].textContent; };
  assert.equal(not({}), "Instagram DM yakında. Açılınca Kanallar sekmesinden bağlayabilirsin.");
  assert.equal(not({ en: true }), "Instagram DMs are coming soon. Once they’re available, connect them in the Channels tab.");
  assert.equal(not({ igAcik: true }), "Instagram DM bağlantısını bot oluştuktan sonra Kanallar sekmesinden açarsın.");
  assert.equal(not({ igAcik: true, en: true }), "You can turn on Instagram DMs from the Channels tab after the bot is created.");
});

/* ---------- ?v ---------- */
test("?v: chatbot.css f42, chatbot.js f45 ve paket p3 (C14 ile arttı), TR + EN aynı; eski sürüm kalmadı", () => {
  for (const h of [TR, EN]) {
    assert.ok(h.includes('href="/assets/chatbot.css?v=f51"'));
    assert.ok(h.includes('src="/assets/chatbot.js?v=f69"'));
    assert.ok(h.includes('src="/assets/chatbot-paket.js?v=p7"'));
    assert.ok(!/chatbot\.css\?v=f(2\d|3\d|4[01])"/.test(h) && !/chatbot\.js\?v=f(2\d|3\d|4[0-4])"/.test(h) && !/chatbot-paket\.js\?v=p[12]"/.test(h));
  }
});
