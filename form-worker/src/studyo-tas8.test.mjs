// node --test src/studyo-tas8.test.mjs — tas8 (tasarim1): Kısa video ile Görsel ve karusel'in üretim anı. Sonucun yeri, oranı ve şeridi beklemede de durur;
// içinde kullanıcının konusu vardır, uydurma içerik yoktur. Piksel, CLS ve kayma kanıtı tarayıcıda ölçülür; burada kuruluşu taşıyan sözleşme sabitlenir.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const KOK = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (y) => readFileSync(new URL(y, KOK), "utf8"), temiz = (c) => c.replace(/\/\*[\s\S]*?\*\//g, "");
const HTML = { "video.html": oku("video.html"), "en/video.html": oku("en/video.html"), "gorsel.html": oku("gorsel.html"), "en/visual.html": oku("en/visual.html") };
const TS = temiz(oku("assets/tasarim-sahne.css")), VC = temiz(oku("assets/studyo-video.css")), GC = temiz(oku("assets/studyo-gorsel.css"));
const KE = oku("assets/studyo-kurgu-ek.js"), BET = KE.slice(KE.indexOf("(function(){", KE.indexOf("/* tas8: üretim anı")));
const yuk = (h) => h.slice(h.indexOf('id="d-yuk"'), h.indexOf('id="d-sonuc"'));
const DAR = TS.slice(TS.indexOf("@media (max-width:1023px)", TS.indexOf(".bk-cubuk>#yuk-vazgec"))), GENIS = TS.slice(TS.indexOf("@media (min-width:1024px)", TS.indexOf(".bk-cubuk>#yuk-vazgec")));

/* betiği sahte DOM'da koşar: seçimler ve kayıtlı tercih verilir, motorun çağrıları toplanır */
function kos({ video = true, en = false, secim = {}, konu = "Yeni müşteri nasıl bulunur?", depo = "{}", cip = [], tek = false, en_px = 390, sy = 0 } = {}) {
  const saat = { t: 5000 }, cizim = [], gz = [], stil = {}, kay = [], olay = {}, durum = { sonuc: false };
  const el = (ad) => ({ ad, kids: [], className: "", hidden: false, style: { setProperty(k, v) { this[k] = v; } }, clientWidth: 100, getContext() { return this; }, appendChild(x) { this.kids.push(x); return x; }, set textContent(v) { this.t = v; this.kids = []; }, get textContent() { return this.t || ""; } });
  const cer = el("cer"), bil = el("bilgi"), ser = el("serit"), ko = { value: konu };
  ser.querySelectorAll = () => ser.kids.map((li) => li.kids[0]);
  const y = { hidden: true, yine: false, toggleAttribute(a, v) { assert.equal(a, "data-yine"); this.yine = v; }, offsetWidth: 300, dataset: {}, style: { setProperty(k, v) { stil[k] = v; } }, querySelector: (s) => ({ ".bk-cerceve": cer, ".bk-serit": ser, ".bk-bilgi": bil })[s] };
  const aspects = { "9:16": [1080, 1920], "1:1": [1080, 1080], "4:5": [1080, 1350], "16:9": [1920, 1080] };
  const M = { aspects, templates: [{ id: "kinetik", palette: "a" }, { id: "kart", palette: "a" }], palettes: [{ id: "a" }, { id: "b" }], draw: (c, p, t) => cizim.push(["draw", c, p, t]), drawSlide: (c, p, i) => cizim.push(["slide", c, p, i]), ready: () => null };
  const document = {
    body: { dataset: { studyo: video ? "video" : "gorsel" } }, documentElement: { lang: en ? "en" : "tr" }, createElement: el,
    getElementById: (id) => ({ "d-yuk": y, konu: ko })[id] || null,
    querySelector: (s) => { if (s === "#d-sonuc .kr") return durum.sonuc ? {} : null; if (s === "#gs-uzunluk input") return video ? null : { name: "uz" }; if (s.startsWith("#gs-bicim")) return tek ? {} : null; const m = s.match(/name="([^"]+)"\]:checked/); return m && secim[m[1]] ? { value: secim[m[1]] } : null; },
    querySelectorAll: () => cip.map((x) => ({ lastChild: { textContent: x } })),
  };
  class MO { constructor(f) { gz.push(f); } observe() {} }
  const window = { Studyo: { depo: () => depo }, SmcMotor: M, MutationObserver: MO, devicePixelRatio: 2, innerWidth: en_px, scrollY: sy, scrollTo: (o) => kay.push(o), addEventListener: (t, f) => { olay[t] = f; } };
  vm.runInNewContext(BET, { window, document, MutationObserver: MO, Math, JSON, Date: { now: () => saat.t }, requestAnimationFrame: (f) => f() });
  const bas = () => { y.hidden = false; gz[0](); };
  return { y, ser, bil, cer, stil, cizim, bas, ko, secim, kay, durum, olay, saat };
}

test("tas8 1) Kısa video: çerçeve seçilen oranda; ilk kare kullanıcının konusu, öteki sahneler boş; şerit seçilen süreye göre", () => {
  for (const [oran, sayi] of [["9:16", 0.5625], ["1:1", 1], ["4:5", 0.8], ["16:9", 16 / 9]]) {
    const h = kos({ secim: { kr_oran: oran, length: "30" } }); h.bas();
    assert.equal(h.stil["--bk-oran"], sayi, oran);
    const [tip, , p] = h.cizim[0]; assert.equal(tip, "draw"); assert.equal(p.aspect, oran); assert.equal(p.scenes[0].text, "Yeni müşteri nasıl bulunur?");
    assert.ok(p.scenes.slice(1).every((s) => s.text === "" && s.sub === ""), "yazılmamış sahne uydurulmaz");
  }
  for (const [sure, n] of [["15", 4], ["30", 6], ["60", 10]]) { const h = kos({ secim: { length: sure } }); h.bas(); assert.equal(h.ser.kids.length, n, sure + " sn"); assert.equal(h.ser.hidden, false); }
});
test("tas8 2) Görsel ve karusel: slayt sayısı kadar küçük kare, sonraki slaydın kenarı görünür; tek görselde şerit ve kenar yok, yeri de ayrılmaz", () => {
  for (const n of [5, 7, 10]) { const h = kos({ video: false, secim: { uz: String(n) } }); h.bas(); assert.equal(h.ser.kids.length, n); assert.equal(h.stil["--bk-oran"], 0.8); assert.equal(h.cer.kids[1].hidden, false); assert.deepEqual(h.cizim.slice(0, 2).map((x) => [x[0], x[3]]), [["slide", 0], ["slide", 1]]); }
  const t = kos({ video: false, tek: true, secim: { uz: "7" } }); t.bas();
  assert.equal(t.ser.hidden, true); assert.equal(t.ser.kids.length, 0); assert.equal(t.cer.kids[1].hidden, true); assert.equal(t.y.dataset.adet, 1); assert.equal(t.cizim[0][2].tek, true);
  assert.ok(TS.includes("#d-yuk .bk-serit[hidden]{display:none}"));
  assert.ok(GC.includes('#d-yuk[data-adet="1"]{--bk-ust:'), "tek görselin çerçevesi kendi sonucunun ölçüsünde");
});
test("tas8 2) kayıtlı şablon, renk, oran ve marka adı kullanılır; bozuk kayıt ve bilinmeyen değer varsayılana düşer", () => {
  const h = kos({ video: false, secim: { uz: "5" }, depo: JSON.stringify({ aspect: "1:1", template: "kinetik", palette: "b", ad: "Atlas", kulp: "@atlas" }) }); h.bas();
  const p = h.cizim[0][2]; assert.deepEqual([p.aspect, p.template, p.palette, p.brand.name, p.brand.handle], ["1:1", "kinetik", "b", "Atlas", "@atlas"]);
  for (const depo of ["{bozuk", "null", JSON.stringify({ aspect: "3:7", template: "yok", palette: "yok" })]) { const k = kos({ video: false, secim: { uz: "5" }, depo }); k.bas(); const q = k.cizim[0][2]; assert.deepEqual([q.aspect, q.template, q.palette], ["4:5", "kart", "a"], depo); }
});
test("tas8 özet satırı: üst satırdaki çiplerin kendi metni; çip yoksa TR ve EN'de seçimden kurulur", () => {
  const a = kos({ secim: { kr_oran: "1:1", length: "30" }, cip: ["30 sn", "1:1", "Görselsiz"] }); a.bas(); assert.equal(a.bil.textContent, "30 sn · 1:1 · Görselsiz");
  const b = kos({ en: true, secim: { length: "15" } }); b.bas(); assert.equal(b.bil.textContent, "≈ 4 scenes · 15 s · 9:16");
  const c = kos({ en: true, video: false, secim: { uz: "7" } }); c.bas(); assert.equal(c.bil.textContent, "7 slides · 4:5");
  const d = kos({ video: false, tek: true }); d.bas(); assert.equal(d.bil.textContent, "Tek görsel · 4:5");
});
test("tas8 5) yeniden üretince çerçeve yeni seçimle baştan kurulur, kareler birikmez; gizliyken hiçbir şey çizilmez", () => {
  const h = kos({ secim: { length: "60", kr_oran: "9:16" } }); assert.equal(h.cizim.length, 0, "açılışta çizim yok"); h.bas(); assert.equal(h.ser.kids.length, 10);
  h.y.hidden = true; h.cizim.length = 0; h.secim.length = "15"; h.secim.kr_oran = "1:1"; h.ko.value = "İkinci *konu*\n burada"; h.bas();
  assert.equal(h.ser.kids.length, 4); assert.equal(h.stil["--bk-oran"], 1); assert.equal(h.cizim[0][2].scenes[0].text, "İkinci konu burada", "vurgu işareti ve satır sonu temizlenir");
  const u = kos({ konu: "a".repeat(200) }); u.bas(); assert.equal(u.cizim[0][2].scenes[0].text.length, 89);
  const e = kos({ konu: "ab ".repeat(28) + "sonu😀cu " + "z".repeat(20) }); e.bas(); assert.equal(e.cizim[0][2].scenes[0].text, "ab ".repeat(28).trim() + "…", "uzun konu sözcük sınırında kesilir");
  const f = kos({ konu: "a".repeat(87) + "😀".repeat(9) }); f.bas(); assert.equal(f.cizim[0][2].scenes[0].text, "a".repeat(87) + "😀…", "simge ortadan bölünmez");
});
test("tas8 5) yeniden üretme: <1024'te kaydırılmış sonuçtan bekleme başa döner, çerçeve sonuçtaki kaydırma payını düşer; ≥1024 ve başta kaydırma yok", () => {
  const a = kos({ sy: 640 }); a.bas(); assert.deepEqual(JSON.parse(JSON.stringify(a.kay)), [{ top: 0, behavior: "instant" }]); assert.equal(a.y.yine, false, "ilk üretim");
  a.y.hidden = true; a.durum.sonuc = true; a.bas(); assert.equal(a.y.yine, true, "sonuç varken yeniden üretme");
  for (const o of [{ sy: 0 }, { sy: 640, en_px: 1024 }]) { const h = kos(o); h.bas(); assert.equal(h.kay.length, 0); }
  assert.equal((BET.match(/scroll\w*\(/g) || []).length, 1);
  a.kay.length = 0; a.olay.popstate(); assert.equal(a.kay.length, 1, "çekmecenin geçmiş kaydı geri alınınca eski kaydırma geri gelmez");
  a.olay.popstate(); assert.equal(a.kay.length, 1, "yalnız ilk geri alma"); a.y.hidden = true; a.bas(); a.kay.length = 0; a.saat.t += 1500; a.olay.popstate(); assert.equal(a.kay.length, 0, "beklerken açılıp kapanan çekmece kaydırmayı bozmaz");
  a.kay.length = 0; a.y.hidden = true; a.bas(); a.kay.length = 0; a.y.hidden = true; a.olay.popstate(); assert.equal(a.kay.length, 0, "bekleme yokken geri tuşuna karışılmaz");
  assert.ok(TS.includes("@media (max-width:767px) and (prefers-reduced-motion:no-preference){#d-yuk[data-yine]{--bk-kay:calc(10px + (var(--bk-ust) + var(--s1))/2)}}"));
  assert.ok(TS.includes("@media (min-width:768px) and (max-width:1023px){body[data-studyo=gorsel] #d-yuk[data-yine]{--bk-kay:0px}}"));
  assert.ok(TS.includes("@media (min-width:861px) and (max-width:1023px) and (prefers-reduced-motion:no-preference){body[data-studyo] #d-yuk:not([data-yine]),body[data-studyo=video] #d-yuk[data-yine]{--bk-kay:2px}}"));
  assert.ok(TS.includes("@media (max-width:389px) and (prefers-reduced-motion:reduce){body[data-studyo=video] #d-yuk{--bk-kay:8px}}") && TS.includes("@media (max-width:359px) and (prefers-reduced-motion:reduce){body[data-studyo=gorsel] #d-yuk{--bk-kay:8px}}"));
});
test("tas8 betik yalnız çizer: ağ, depo yazımı, zamanlayıcı, odak ve durum metnine dokunmaz; motor ya da kap yoksa sessizce durur", () => {
  assert.ok(BET.length > 1000);
  assert.doesNotMatch(BET, /fetch\(|XMLHttp|setItem|setTimeout|setInterval|\.focus\(|innerHTML|yuk-metin|yuk-sure|vazgec/);
  assert.deepEqual(BET.match(/addEventListener\('\w+'/g), ["addEventListener('popstate'"]);
  vm.runInNewContext(BET, { window: { MutationObserver: class {} }, document: {} });
  for (const s of ["index.html", "en/index.html"]) { const h = oku(s); assert.ok(!h.includes("studyo-kurgu-ek.js"), s); assert.ok(!/class="bk-/.test(h), s + ": LinkedIn'in bekleme ekranı aynı"); }
});
test("tas8 3) <1024: durum cümlesi + süre + Vazgeç yapışık çubuğun yerinde; kısa ekranda akışta ve ekranın altına yapışık; ölçüler sonucun değişkenlerinden", () => {
  assert.match(DAR, /@media screen and \(min-height:501px\)\{\s*#d-yuk \.bk-cubuk\{position:fixed;z-index:var\(--ck-z-yapiskan\);inset:auto 0 var\(--bk-kon\) var\(--bk-ray,0px\);min-height:var\(--bk-bar\)\}/);
  assert.match(DAR, /#yuk-vazgec\{min-height:52px;/);
  assert.match(DAR, /#d-yuk \.bk-cubuk\{position:sticky;z-index:var\(--ck-z-yapiskan\);bottom:var\(--bk-kon\);/);
  assert.match(VC, /#d-yuk\{--vd-yer:[^}]*--bk-ust:var\(--vd-not\);--bk-bar:var\(--vd-bar\);--bk-kon:calc\(var\(--vd-dip\) \+ var\(--vd-bant\)\)/);
  assert.match(GC, /#d-yuk\{[^}]*--bk-ust:var\(--gt-not\);--bk-bar:var\(--gt-bar\);--bk-kon:calc\(var\(--gt-dip\) \+ var\(--gt-bant\)\)/);
});
test("tas8 4) ≥1024: çerçeve sonuçla aynı formülden, durum bloğu sonuç panelinin sütununda", () => {
  assert.ok(GENIS.includes("minmax(0,1fr)/calc(112px + var(--s6)) minmax(0,1fr) var(--ts-panel)")); assert.ok(GENIS.includes("#d-yuk .bk-cubuk{grid-area:1/3;"));
  assert.ok(GENIS.includes('#d-yuk[data-adet="10"] .bk-serit>li{height:min(153px,(100% - 9*var(--ts-ara))/10)}'), "on karenin onuncusu kesilmez");
  assert.ok(GENIS.includes("#d-yuk .bk-cerceve{width:min(100cqw,(100cqh - 60px)*var(--bk-oran,.5625))}"));
});
test("tas8 seçimler tek yerde: üst satırda çip varken çerçevenin altındaki yazı görünmez, yeri durur; beklerken Üret amber değil (LinkedIn dışında)", () => {
  assert.ok(TS.includes("@media (min-width:600px) and (max-width:1023px){body[data-studyo=gorsel] #d-yuk .bk-bilgi{visibility:hidden}}"));
  assert.ok(TS.includes("@media (min-width:769px) and (max-width:1023px){body[data-studyo=video] #d-yuk .bk-bilgi{visibility:hidden}}"));
  assert.ok(TS.includes("body:is([data-studyo=video],[data-studyo=gorsel]):has(#d-yuk:not([hidden])) #uret[aria-busy=true]{background:var(--sunken);"));
});
test("tas8 işaretleme: DOM sırası = görünen sıra (sahne, durum, süre, Vazgeç); dört sayfada aynı; order ve satır içi stil yok", () => {
  const y = Object.values(HTML).map((h) => yuk(h).replace(/>[^<]+</g, "><"));
  assert.ok(y[0].indexOf("bk-sahne") < y[0].indexOf("yuk-metin") && y[0].indexOf("yuk-metin") < y[0].indexOf("yuk-sure") && y[0].indexOf("yuk-sure") < y[0].indexOf("yuk-vazgec"));
  for (const x of y) assert.equal(x.slice(0, x.indexOf('id="yuk-vazgec"')), y[0].slice(0, y[0].indexOf('id="yuk-vazgec"')));
  assert.ok(!y.some((x) => / style=|onclick=/.test(x))); assert.doesNotMatch(TS.slice(TS.indexOf("#d-yuk .bk-sahne")), /\.bk-[a-z]+[^{}]*\{[^}]*[;{]order:/);
});
test("tas8 hareket ve görünürlük: tek yavaş hareket, az harekette yok; yüksek karşıtlıkta çizgili; amber kullanılmaz", () => {
  assert.equal((TS.match(/animation:bk-gez/g) || []).length, 1); assert.ok(TS.includes("@media (prefers-reduced-motion:reduce){body[data-studyo=video] #d-yuk{--bk-kay:2px}}")); assert.ok(TS.includes("@media (prefers-reduced-motion:reduce){#d-yuk .bk-serit>li+li canvas{animation:none;opacity:.5}}"));
  assert.ok(TS.includes("#d-yuk :is(.bk-cerceve,.bk-serit>li){outline:1px solid CanvasText}"));
  assert.doesNotMatch(TS.slice(TS.indexOf("#d-yuk .bk-sahne")), /\.bk-[^{}]*\{[^}]*var\(--(accent|marka)/);
});
test("tas8 ?v: değişen dosyaların sürümü TR + EN tek; değişmeyen ortak betik aynı", () => {
  const v = (h, d) => [...new Set(h.match(new RegExp(d.replace(/\./g, "\\.") + "\\?v=\\w+", "g")))];
  for (const [ad, h] of Object.entries(HTML)) {
    const s = ad.includes("video") ? "studyo-video.css" : "studyo-gorsel.css";
    assert.deepEqual([v(h, s), v(h, "studyo-kurgu-ek.js"), v(h, "tasarim-sahne.css"), v(h, "tasarim-sahne.js")], [[s + "?v=f65"], ["studyo-kurgu-ek.js?v=f55"], ["tasarim-sahne.css?v=f4"], ["tasarim-sahne.js?v=f7"]], ad);
  }
  for (const s of ["index.html", "en/index.html"]) assert.deepEqual(v(oku(s), "tasarim-sahne.css"), ["tasarim-sahne.css?v=f4"], s);
});
test("tas8 yanında: Görsel'de ≥1024 indir menüsü açıkken sağ panelin üstünde; kapalıyken katman aynı", () => {
  const ORT = GC.match(/@media \(min-width:1024px\)\{body\[data-studyo=gorsel\] #icerik#icerik #d-sonuc \.kr-sahne-k>\.kr-eylem:has\(\.kr-indir-menu:not\(\[hidden\]\)\)\{z-index:var\(--ck-z-yapiskan\)\}\}/);
  assert.ok(ORT); assert.match(TS, /#d-sonuc \.kr-izgara>\.kr-panel\{[^}]*z-index:var\(--ck-z-ic\)/, "panelin katmanı değişmedi");
});
