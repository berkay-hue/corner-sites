// node --test src/studyo-gkux5.test.mjs — 25.12 Görsel ve karusel gkux5 [kabuk: studyo-kabuk.js (+ studyo.css tek kural)] konu sayacı tek ölçü
// ve küçük kabuk doğrulukları.
// D4 / DG-A1-1 / O9: konu sayacı, doğrulama ve sunucu aynı ölçüyü kullanır: konuDeger() (NFC, kontrol/görünmez karakter atılır, boşluk
//     sıkıştırılır) ve UTF-16 .length (Array.from değil). konuDeger() sunucu temizliğinin (gen-prompt.js clean) sabit noktasıdır.
// AK-A1-4: 280'den sonra sayaç uyarı tonu (.sayac-yakin), 300 aşılınca hata tonu (.sayac-uyari) + aria-invalid + #konu-hata
//     "N karakter fazla; kısalt."; metin durum değişince yazılır, aşım sürerken her tuşta değil (ara verince); 300'e inince temizlenir.
//     maxlength 350 yapıştırma payı kalır.
//     İnceleme #2: aşım sürerken görünen sayı her tuşta sayaçla aynı (aria-hidden span); okunan .sr span ara verince tek güncelleme.
// AK-A2-4: yükleme başında ilk adımı yalnız #yuk-metin (role=status) duyurur; ortak duyuru boşaltılır (bölge yoksa eski yol).
//     İnceleme #1: #yuk-metin önce boşalır, ilk adım 60 ms sonra yazılır (aynı metni yeniden yazmak okunmaz); durdur bekleyeni iptal eder.
// DG-A6-2: bad_input + field konu/amaç/örnek dışında → hata ekranında "Sayfayı yenile" (yenile yolu), kod bad_input.
// DG-A6-1: girişliyken global ve kapasite duvarında bekleme listesi gizli; oturumsuz misafirde aynen.
// Fonksiyonlar kaynaktan kesilip küçük sahte ortamda çalıştırılır (studyo-gkux3.test.mjs deseni).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";
import { clean, MAX } from "./gen-prompt.js";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KABUK = oku("assets/studyo-kabuk.js");
const GEN = readFileSync(new URL("./generate.js", import.meta.url), "utf8");

function kes(src, bas) {
  const i = src.indexOf("\n" + bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  const re = /\n(?=function |var |\/\*)/g;
  re.lastIndex = i + 1;
  const m = re.exec(src);
  return src.slice(i + 1, m ? m.index : src.length);
}

/* ---- sahte öğe: textContent yazımları sayılır; çocuklar (appendChild) textContent'e katılır, textContent yazımı çocukları siler ---- */
function eleman(o = {}) {
  const e = { hidden: false, attrs: {}, sinif: new Set(), yazim: 0, _t: "", cocuk: [], parentNode: null, className: "", ...o };
  Object.defineProperty(e, "textContent", {
    get() { return e._t + e.cocuk.map((c) => c.textContent).join(""); },
    set(v) { e._t = String(v); e.cocuk.forEach((c) => { c.parentNode = null; }); e.cocuk = []; e.yazim++; },
  });
  e.appendChild = (c) => { if (c.parentNode) c.parentNode.cocuk = c.parentNode.cocuk.filter((x) => x !== c); c.parentNode = e; e.cocuk.push(c); return c; };
  e.getAttribute = (k) => (k in e.attrs ? e.attrs[k] : null);
  e.setAttribute = (k, v) => { e.attrs[k] = String(v); };
  e.removeAttribute = (k) => { delete e.attrs[k]; };
  e.classList = { toggle: (c, b) => { if (b) e.sinif.add(c); else e.sinif.delete(c); }, contains: (c) => e.sinif.has(c) };
  return e;
}

/* ---- konu ortamı: konuDeger + sayaç + hata, sahte zamanlayıcı ---- */
const KONU_KOD = ["var KONU_ATILAN", "function konuDeger(", "var KONU_YAKIN", "function konuFazlaMetin(", "function asimGosteriliyor(", "function konuAsimYaz(", "function konuSayacYaz(", "function alanHata("]
  .map((b) => kes(KABUK, b)).join("\n");
function konuOrtam({ en = false } = {}) {
  const konu = eleman({ value: "" }), konuSay = eleman(), konuHataEl = eleman({ hidden: true });
  const zam = [];
  const ctx = {
    konu, konuSay, konuHataEl, KONU_MAX: 300, T: (a, b) => (en ? b : a), Math, String, el: (t, c) => eleman({ tag: t, className: c || "" }),
    setTimeout: (f, ms) => { zam.push({ f, ms }); return zam.length; }, clearTimeout: (n) => { if (n && zam[n - 1]) zam[n - 1].f = null; },
  };
  vm.createContext(ctx);
  vm.runInContext(KONU_KOD + "\nthis.f={konuDeger:konuDeger,konuSayacYaz:konuSayacYaz,konuAsimYaz:konuAsimYaz,asim:function(){return konuAsim}};", ctx);
  const yaz = (v) => { konu.value = v; ctx.f.konuSayacYaz(); };
  const zamanla = () => { const z = zam.filter((x) => x.f); zam.length = 0; z.forEach((x) => x.f()); return z.map((x) => x.ms); };
  return { ctx, f: ctx.f, konu, konuSay, konuHataEl, yaz, zamanla, bekleyen: () => zam.filter((x) => x.f).length };
}
const metin = (n, h = "a") => h.repeat(n);
/* görünen: .sr dışı metin; okunan: aria-hidden dışı metin (ekran okuyucu) */
const gorunen = (e) => e._t + e.cocuk.filter((c) => c.className !== "sr").map((c) => c.textContent).join("");
const okunan = (e) => e._t + e.cocuk.filter((c) => c.getAttribute("aria-hidden") !== "true").map((c) => c.textContent).join("");
const hataMetni = (e) => { const g = gorunen(e); assert.equal(okunan(e), g, "görünen = okunan"); return g; };
const srCocuk = (e) => e.cocuk.find((c) => c.className === "sr");
const sunucuKabul = (v) => { const s = clean(v); return s.length >= 1 && s.length <= MAX.topic; };

test("O9 ölçü: sunucu konuyu temizleyip UTF-16 .length ile 300'e karşı ölçer (değişmedi)", () => {
  assert.equal(MAX.topic, 300);
  assert.ok(GEN.includes("const s = clean(v);\n  return s.length >= min && s.length <= max ? s : null;"), "sunucu ölçüsü UTF-16, temizlikten sonra");
  assert.ok(/if \(topic === null\) return \{ field: "topic" \};/.test(GEN));
});

test("O9 konuDeger: sunucu temizliğinin sabit noktası (emoji, çoklu boşluk, NFD, görünmez, kontrol, \\r, \\t, BOM, etiket karakteri) → aynı sayı", () => {
  const o = konuOrtam();
  const ornek = [
    "Satış  ekibi 🚀   için\t\tkontrol  listesi ✅",
    "  baştaki ve sondaki boşluk  ",
    "cafe\u0301 ve s\u0327ehir", // NFD → NFC kısalır
    "sıfır\u200bgenişlik\u200d ve \ufeffBOM \u00adyumuşak",
    "satır\r\nsonu\rtek CR\nLF\u2028ayraç",
    "kontrol\u0001\u0007\u000b\u000c\u0085karakteri",
    "etiket \u{E0041}\u{E0042} karakteri 🏳️‍🌈 bayrak",
    "👨‍👩‍👧 aile emojisi " + "🚀".repeat(20),
  ];
  for (const x of ornek) {
    o.konu.value = x;
    const k = o.f.konuDeger();
    assert.equal(clean(k), k, "sabit nokta: " + JSON.stringify(x));
    assert.equal(clean(k).length, k.length);
    assert.equal(/\s\s/.test(k) || /^\s|\s$/.test(k), false, "boşluk sıkışık");
  }
  o.konu.value = "cafe\u0301"; assert.equal(o.f.konuDeger(), "café"); assert.equal(o.f.konuDeger().length, 4, "NFC: sunucu da 4 sayar");
  o.konu.value = "a\u200bb"; assert.equal(o.f.konuDeger(), "ab", "görünmez karakter sayılmaz (sunucu atar)");
  o.konu.value = "a\rb"; assert.equal(o.f.konuDeger(), "a b", "tek CR boşluk olur (sunucuda satır sonu, uzunluk aynı)");
  assert.equal(clean("a\rb").length, o.f.konuDeger().length);
});

test("O9 emoji: sayaç UTF-16 sayar (Array.from değil); 150 emoji = 300 geçer, 151 emoji = 302 hata; sunucu aynı kararı verir", () => {
  const o = konuOrtam();
  o.yaz("🚀".repeat(150));
  assert.equal(o.konuSay.textContent, "300 / 300"); assert.equal(o.konuSay.sinif.has("sayac-uyari"), false);
  assert.equal(sunucuKabul(o.f.konuDeger()), true);
  o.yaz("🚀".repeat(151));
  assert.equal(o.konuSay.textContent, "302 / 300"); assert.equal(o.konuSay.sinif.has("sayac-uyari"), true);
  assert.equal(hataMetni(o.konuHataEl), "2 karakter fazla; kısalt.");
  assert.equal(sunucuKabul(o.f.konuDeger()), false, "sunucu da reddeder");
  /* çoklu boşluk: ham 416, sıkıştırılmış 298 → sayaç 298, sunucu kabul */
  let s = ""; while (s.replace(/\s+/g, " ").trim().length < 290) s += "Satış  ekibi 🚀   ";
  s = s.replace(/\s+/g, " ").trim().slice(0, 290) + " sonuç ✅";
  const ham = s.replace(/ /g, "   ");
  o.yaz(ham);
  assert.ok(ham.length > 300);
  assert.equal(o.konuSay.textContent, o.f.konuDeger().length + " / 300");
  assert.equal(o.f.konuDeger().length, clean(o.f.konuDeger()).length);
  assert.equal(o.konuSay.sinif.has("sayac-uyari"), o.f.konuDeger().length > 300);
  assert.equal(sunucuKabul(o.f.konuDeger()), o.f.konuDeger().length <= 300);
  const kod = kes(KABUK, "function konuDeger(") + kes(KABUK, "function konuSayacYaz(");
  assert.equal(/Array\.from|cp\(/.test(kod), false, "kod noktası sayımı yok");
});

test("AK-A1-4 sayaç tonları: ≤280 nötr, 281–300 uyarı (.sayac-yakin), 300 üstü hata (.sayac-uyari) + aria-invalid + alan içi hata", () => {
  const o = konuOrtam();
  o.yaz(metin(280));
  assert.equal(o.konuSay.textContent, "280 / 300"); assert.deepEqual([...o.konuSay.sinif], []);
  o.yaz(metin(285));
  assert.equal(o.konuSay.textContent, "285 / 300"); assert.deepEqual([...o.konuSay.sinif], ["sayac-yakin"]);
  assert.equal(o.konu.getAttribute("aria-invalid"), null); assert.equal(o.konuHataEl.hidden, true);
  o.yaz(metin(300));
  assert.deepEqual([...o.konuSay.sinif], ["sayac-yakin"], "300 sınırda, hata değil");
  o.yaz(metin(320));
  assert.equal(o.konuSay.textContent, "320 / 300");
  assert.equal(o.konuSay.sinif.has("sayac-uyari"), true); assert.equal(o.konuSay.sinif.has("sayac-yakin"), false);
  assert.equal(o.konu.getAttribute("aria-invalid"), "true");
  assert.equal(o.konuHataEl.hidden, false); assert.equal(hataMetni(o.konuHataEl), "20 karakter fazla; kısalt.");
  assert.equal(o.konu.value.length, 320, "metin kesilmez");
});

test("AK-A1-4 duyuru: hata metni durum değişince bir kez okunur; aşım sürerken görünen sayı her tuşta sayaçla aynı, okunan ara verince tek güncelleme; 300'e inince temizlenir", () => {
  const o = konuOrtam();
  o.yaz(metin(320));
  assert.equal(o.konuHataEl.yazim, 1); assert.equal(hataMetni(o.konuHataEl), "20 karakter fazla; kısalt.");
  const sr = srCocuk(o.konuHataEl), gor = o.konuHataEl.cocuk.find((c) => c !== sr);
  assert.ok(sr && gor); assert.equal(gor.getAttribute("aria-hidden"), "true", "görünen span okunmaz"); assert.equal(o.konuHataEl.cocuk.length, 2);
  const srYazim = sr.yazim;
  o.yaz(metin(321)); o.yaz(metin(322)); o.yaz(metin(323));
  assert.equal(o.konuHataEl.yazim, 1, "role=alert bölgesi her tuşta yeniden kurulmaz");
  assert.equal(sr.yazim, srYazim, "okunan metin her tuşta değişmez");
  assert.equal(okunan(o.konuHataEl), "20 karakter fazla; kısalt.");
  assert.equal(gorunen(o.konuHataEl), "23 karakter fazla; kısalt.", "görünen sayı sayaçla aynı (inceleme #2)");
  assert.equal(o.konuSay.textContent, "323 / 300", "sayaç her tuşta güncel (canlı bölge değil)");
  assert.equal(o.bekleyen(), 1, "tek bekleyen güncelleme");
  assert.deepEqual(o.zamanla(), [900]);
  assert.equal(sr.yazim, srYazim + 1); assert.equal(hataMetni(o.konuHataEl), "23 karakter fazla; kısalt."); assert.equal(o.konuHataEl.yazim, 1);
  /* aynı sayıya dönünce yazım yok */
  o.yaz(metin(323)); assert.equal(o.bekleyen(), 0); assert.equal(sr.yazim, srYazim + 1);
  /* geri silerken de görünen sayı hemen, okunan ara verince */
  o.yaz(metin(310)); assert.equal(gorunen(o.konuHataEl), "10 karakter fazla; kısalt."); assert.equal(okunan(o.konuHataEl), "23 karakter fazla; kısalt.");
  o.zamanla(); assert.equal(hataMetni(o.konuHataEl), "10 karakter fazla; kısalt.");
  /* bekleyen güncelleme varken sınıra inerse güncelleme düşer, hata temizlenir */
  o.yaz(metin(330)); assert.equal(o.bekleyen(), 1);
  o.yaz(metin(300));
  assert.equal(o.bekleyen(), 0); assert.equal(o.konuHataEl.hidden, true); assert.equal(o.konuHataEl.textContent, ""); assert.equal(o.konuHataEl.cocuk.length, 0);
  assert.equal(o.konu.getAttribute("aria-invalid"), null); assert.deepEqual([...o.konuSay.sinif], ["sayac-yakin"]);
  /* yeniden aşınca hemen (görünen ve okunan birlikte) */
  o.yaz(metin(301)); assert.equal(hataMetni(o.konuHataEl), "1 karakter fazla; kısalt."); assert.equal(o.konuHataEl.cocuk.length, 2);
  assert.equal(/innerHTML|insertAdjacentHTML/.test(kes(KABUK, "function konuAsimYaz(")), false, "HTML dizesi yok");
});

test("AK-A1-4: başka bir konu hatası görünürken aşım olursa yerine aşım metni gelir; aşım yokken başka hataya dokunmaz", () => {
  const o = konuOrtam();
  vm.runInContext("alanHata(konu,konuHataEl,'Konu boş. Ne hakkında yazacağını bir cümleyle anlat.')", o.ctx);
  o.yaz(metin(10));
  assert.equal(o.konuHataEl.textContent, "Konu boş. Ne hakkında yazacağını bir cümleyle anlat.", "sayaç başka hatayı silmez (input dinleyicisi siler)");
  o.yaz(metin(310));
  assert.equal(hataMetni(o.konuHataEl), "10 karakter fazla; kısalt.");
  /* input dinleyicisi: aşım görünürken silmez, değilse eski davranış (yazınca hata kalkar) */
  assert.ok(KABUK.includes("konu.addEventListener('input',function(){konuSayacYaz();if(!asimGosteriliyor()&&konuHataEl&&!konuHataEl.hidden)alanHata(konu,konuHataEl,'')});"));
});

test("AK-A1-4 EN: \"20 characters too many; shorten it.\" (tekilde character)", () => {
  const o = konuOrtam({ en: true });
  o.yaz(metin(320)); assert.equal(hataMetni(o.konuHataEl), "20 characters too many; shorten it.");
  o.yaz(metin(301)); assert.equal(gorunen(o.konuHataEl), "1 character too many; shorten it.");
  o.zamanla(); assert.equal(hataMetni(o.konuHataEl), "1 character too many; shorten it.");
});

test("AK-A1-4 dogrula: 300 üstünde gönderince aynı metin (tek ölçü), istek gitmez; 300'de geçer", () => {
  const o = konuOrtam();
  const ctx = o.ctx;
  Object.assign(ctx, { hedef: null, stil: null, cfg: {}, formNot() {}, formAc(x) { ctx.acilan = x; }, $: () => null, hedefAd: () => ["", ""], STIL_MAX: 3000 });
  vm.runInContext(kes(KABUK, "function dogrula(") + "\nthis.dogrula=dogrula;", ctx);
  o.konu.value = metin(320);
  assert.equal(ctx.dogrula(), false);
  assert.equal(hataMetni(o.konuHataEl), "20 karakter fazla; kısalt."); assert.equal(ctx.acilan, o.konu);
  o.konu.value = metin(300); assert.equal(ctx.dogrula(), true);
  o.konu.value = "   "; assert.equal(ctx.dogrula(), false); assert.match(o.konuHataEl.textContent, /^Konu boş\./);
  assert.equal(KABUK.includes("Konu en çok '+KONU_MAX"), false, "eski ayrı metin yok");
});

test("AK-A1-4: konuyu programla yazan tüm yollar aynı sayacı kullanır; eski konu sayacı çağrısı yok; maxlength 350 yapıştırma payı (Görsel/Blog/Video TR + EN)", () => {
  assert.equal(KABUK.includes("sayacYaz(konu,konuSay,KONU_MAX)"), false);
  assert.ok((KABUK.match(/konuSayacYaz\(\)/g) || []).length >= 8);
  for (const p of ["gorsel.html", "en/visual.html", "blog.html", "en/blog.html", "video.html", "en/video.html"]) {
    const h = oku(p);
    assert.ok(/<textarea class="st-girdi st-konu" id="konu" name="topic" maxlength="350" /.test(h), p + " maxlength 350");
    assert.ok(h.includes('<span class="sayac" id="konu-sayac">0 / 300</span>'), p);
    assert.ok(h.includes('<p class="alan-hata" id="konu-hata" role="alert" hidden></p>'), p);
  }
});

test("AK-A1-4 CSS: .sayac.sayac-yakin uyarı rengi (--warn), .sayac-uyari hata rengi (--danger) kuralından sonra; satır içi stil yok", () => {
  const css = oku("assets/studyo.css");
  const j = css.indexOf(".sayac.sayac-yakin{color:var(--warn)}");
  const son = css.lastIndexOf(".sayac-uyari,.sayac.sayac-uyari{color:var(--danger)}");
  assert.ok(son > 0 && j > son, "son .sayac kuralından sonra");
  assert.equal((css.match(/sayac-yakin/g) || []).length, 1);
  assert.equal(/style=|\.style\./.test(kes(KABUK, "function konuSayacYaz(")), false);
});

/* ---- yukle: ilk adım tek duyuru ---- */
function yukleOrtam(ym) {
  const kayit = { durum: [] };
  const ctx = {
    D: { istek: 0, mesgul: false, sonGovde: null, kartVar: false, son: null }, T: (a) => a, T0: 0, Date, window: {},
    cfg: { yol: "/gen/video", ms: 1, yuk: [[0, "Konunu okuyoruz…", "Reading your topic…"]] },
    secili: () => "", sonBekBitir() {}, gecBekBitir() {}, uretMesgul() {}, goster() {}, yukGoster() {}, yukBasla() {}, durum: (m) => kayit.durum.push(m), durdur() {},
    $: (s) => (s === "#yuk-metin" ? ym : null),
    tsAl: () => new Promise(() => {}), post: () => new Promise(() => {}), hataIsle() {},
  };
  vm.createContext(ctx);
  vm.runInContext(kes(KABUK, "function yukle(") + "\nthis.yukle=yukle;", ctx);
  ctx.yukle({ topic: "K" });
  return kayit;
}
test("AK-A2-4: yükleme başında #yuk-metin role=status varsa S.durum yazılmaz (ilk adım tek duyuru); bölge yoksa eski genel duyuru", () => {
  const ym = eleman(); ym.attrs.role = "status";
  assert.deepEqual(yukleOrtam(ym).durum, [""], "ilk adım ortak bölgeye yazılmaz; önceki (hata) duyurusu boşaltılır (inceleme #1)");
  assert.deepEqual(yukleOrtam(null).durum, ["Konunu okuyoruz…"]);
  const ymr = eleman(); assert.deepEqual(yukleOrtam(ymr).durum, ["Konunu okuyoruz…"], "role'süz bölge duyurmaz → eski yol");
  for (const p of ["gorsel.html", "en/visual.html", "video.html", "en/video.html", "blog.html", "en/blog.html", "index.html", "en/index.html"])
    assert.ok(oku(p).includes('<p id="yuk-metin" role="status">'), p);
});

/* ---- yukBasla: ilk adım boşaltılmış bölgeye gecikmeyle (inceleme #1) ---- */
function yukBaslaOrtam(liste) {
  const me = eleman({ _t: "Konunu okuyoruz…" }), zam = [];
  const ctx = {
    cfg: { yuk: liste }, T: (a) => a, Date, Math, $: (s) => (s === "#yuk-metin" ? me : null),
    setTimeout: (f, ms) => { zam.push({ f, ms }); return zam.length; }, clearTimeout: (n) => { if (n && zam[n - 1]) zam[n - 1].f = null; },
    setInterval: () => 99, clearInterval() {},
  };
  vm.createContext(ctx);
  vm.runInContext(["var yukT", "function sureYaz(", "function yukBasla(", "function durdur("].map((b) => kes(KABUK, b)).join("\n") + "\nthis.yukBasla=yukBasla;this.durdur=durdur;", ctx);
  const zamanla = () => { const z = zam.filter((x) => x.f); zam.length = 0; z.forEach((x) => x.f()); return z.map((x) => x.ms); };
  return { ctx, me, zamanla, bekleyen: () => zam.filter((x) => x.f).length };
}
test("İnceleme #1: yukBasla #yuk-metin'i önce boşaltır, ilk adımı 60 ms sonra yazar (metin gerçekten değişir); durdur bekleyeni iptal eder", () => {
  const L = [[0, "Konunu okuyoruz…", "Reading your topic…"], [5, "Kart sırası planlanıyor…", "Planning…"]];
  const o = yukBaslaOrtam(L);
  o.ctx.yukBasla();
  assert.equal(o.me.textContent, "", "bölge boşaldı");
  assert.deepEqual(o.zamanla(), [60]);
  assert.equal(o.me.textContent, "Konunu okuyoruz…", "ilk adım boş bölgeye yazıldı: değişim okunur");
  const d = yukBaslaOrtam(L); d.ctx.yukBasla(); d.ctx.durdur();
  assert.equal(d.bekleyen(), 0, "durdur gecikmeli yazımı iptal eder");
  /* ilk adım 0. saniyede değilse html metni silinmez */
  const g = yukBaslaOrtam([[3, "Sonra", "Later"]]); g.ctx.yukBasla();
  assert.equal(g.me.textContent, "Konunu okuyoruz…"); assert.equal(g.bekleyen(), 0);
});

/* ---- hataIsle: bad_input alanı ---- */
function hataOrtam() {
  const kayit = { goster: [], alan: [] };
  const HATA = vm.runInContext("(function(T){" + kes(KABUK, "var HATA=") + ";return HATA})", vm.createContext({}))((a) => a);
  const ctx = {
    D: { kartVar: false }, cfg: {}, HATA, T: (a) => a, hakAl() {}, oturumSina() {}, duvarGoster() {}, depo() {}, goster() {}, durum() {}, formNot() {},
    hedef: { id: "hedef" }, hedefHataEl: {}, stil: { value: "örnek" }, stilHataEl: {}, konu: { id: "konu" }, konuHataEl: {}, hedefAd: () => ["Amaç", "Goal"], $: () => null,
    alanHata: (inp, el, m) => kayit.alan.push([inp && inp.id, m]), formAc() {}, hataGoster: (k) => kayit.goster.push(k),
  };
  vm.createContext(ctx);
  vm.runInContext(kes(KABUK, "function hataCumle(") + "\n" + kes(KABUK, "function hataIsle(") + "\nthis.hataIsle=hataIsle;", ctx);
  return { ctx, kayit, HATA };
}
test("DG-A6-2: bad_input + field konu/amaç/örnek dışında (length, kind, sector, yok) → hata ekranı 'Sayfayı yenile' (bad_input_alan); konu alanı aynen", () => {
  for (const field of ["length", "kind", "sector", "tone", "lang", undefined]) {
    const o = hataOrtam(); o.ctx.hataIsle({ kod: "bad_input", field });
    assert.deepEqual(o.kayit.goster, ["bad_input_alan"], String(field)); assert.deepEqual(o.kayit.alan, []);
  }
  const t = hataOrtam(); t.ctx.hataIsle({ kod: "bad_input", field: "topic" });
  assert.deepEqual(t.kayit.goster, []); assert.deepEqual(t.kayit.alan, [["konu", "Gönderdiğin bilgi kabul edilmedi. Konuyu kontrol edip yeniden dene."]]);
  const g = hataOrtam(); g.ctx.hataIsle({ kod: "bad_input", field: "goal" }); assert.deepEqual(g.kayit.alan, [["hedef", "Amaç kabul edilmedi; kısaltıp yeniden dene."]]);
  const c = hataOrtam(); c.ctx.hataIsle({ kod: "bad_input", field: "length", charged: true }); assert.deepEqual(c.kayit.goster, ["bad_input_alan-charged"]);
  const { HATA } = hataOrtam();
  assert.deepEqual({ ...HATA.bad_input_alan }, { b: "Gönderdiğin bilgi kabul edilmedi", m: "Sayfayı yenileyip yeniden dene.", e: "yenile", kod: "bad_input" });
  assert.deepEqual({ ...HATA.bad_input }, { b: "Gönderdiğin bilgi kabul edilmedi", m: "Konuyu kontrol edip yeniden dene.", e: "duzenle" }, "eski kayıt aynen");
});

test("DG-A6-2 hataGoster: bad_input_alan → düğme 'Sayfayı yenile' (data-e=yenile), kod satırı 'Kod: bad_input · İstek no: …' (LinkedIn ayrıştırıcısı bozulmaz)", () => {
  for (const en of [false, true]) {
    const el = { "#hata-baslik": eleman(), "#hata-metin": eleman(), "#hata-hak": eleman(), "#hata-tekrar": eleman(), "#hata-kod": eleman() };
    const ctx = { D: { rid: "11111111-2222-4333-8444-555555555555", plan: "pro", deneme: 0 }, T: (a, b) => (en ? b : a), $: (s) => el[s] || null, ayBilgi: () => null, goster() {}, durum() {},
      // byux10: kod satırı hataKodYaz(kodAd, kod, rid) ile öğelere bölünür (studyo-byux10.test.mjs); argümanlar eski tek satır biçiminde okunur
      hataKodYaz: (a, k, r) => { el["#hata-kod"].textContent = a + ": " + k + (r ? (en ? " · Request ID: " : " · İstek no: ") + r : ""); } };
    ctx.HATA = vm.runInContext("(function(T){" + kes(KABUK, "var HATA=") + ";return HATA})", vm.createContext({}))(ctx.T);
    vm.createContext(ctx);
    vm.runInContext(kes(KABUK, "function hataGoster(") + "\nthis.hataGoster=hataGoster;", ctx);
    ctx.hataGoster("bad_input_alan", true, false);
    assert.equal(el["#hata-tekrar"].textContent, en ? "Refresh page" : "Sayfayı yenile");
    assert.equal(el["#hata-tekrar"].getAttribute("data-e"), "yenile");
    assert.equal(el["#hata-metin"].textContent, en ? "Refresh the page and try again." : "Sayfayı yenileyip yeniden dene.");
    assert.equal(el["#hata-kod"].textContent, (en ? "Code: bad_input · Request ID: " : "Kod: bad_input · İstek no: ") + ctx.D.rid);
    assert.equal(el["#hata-hak"].textContent, en ? "No credit used." : "Hakkın düşmedi.", "hak metni aynen");
    assert.equal(ctx.D.hata, "bad_input_alan");
  }
});

/* ---- duvarHazirla: bekleme listesi ---- */
function duvarOrtam(sc, girisGerek) {
  const el = {}; const al = (s) => (el[s] = el[s] || eleman({ closest: () => null }));
  ["#duvar-baslik", "#duvar-metin", "#duvar-dokum", "#duvar-taslak", "#c-bekle", "#b-vaat", "#b-riza-yazi", "#bekleme", "#c-biz"].forEach(al);
  const v = { h: "B", b: "B.", m: "M", d: [] };
  const ctx = {
    D: { kartVar: false }, T: (a) => a, $: (s) => el[s] || null, koruK: (k, f) => f(), el: () => eleman({ appendChild() {} }), duvarEylem() {}, duvarHucre: () => "",
    DUVAR: { global: v, kapasite: v, plan: v, user: v, yakinda: v, giris: v, deneme: v, demo: v }, uretB: eleman(), girisGerek: () => girisGerek,
  };
  vm.createContext(ctx);
  vm.runInContext(kes(KABUK, "function duvarHazirla(") + "\nthis.duvarHazirla=duvarHazirla;", ctx);
  ctx.duvarHazirla(sc);
  return el["#bekleme"].hidden;
}
test("DG-A6-1: girişliyken global ve kapasite duvarında bekleme listesi gizli; oturumsuz misafirde açık; diğer duvarlar aynen", () => {
  assert.equal(duvarOrtam("global", false), true); assert.equal(duvarOrtam("kapasite", false), true);
  assert.equal(duvarOrtam("global", true), false, "misafir: aynen"); assert.equal(duvarOrtam("kapasite", true), false);
  for (const sc of ["plan", "user", "giris", "deneme", "demo"]) { assert.equal(duvarOrtam(sc, false), true, sc); assert.equal(duvarOrtam(sc, true), true, sc); }
  assert.equal(duvarOrtam("yakinda", false), false, "çok yakında listesi aynen"); assert.equal(duvarOrtam("yakinda", true), false);
  assert.ok(/function girisGerek\(\)\{return D\.giris===true\|\|D\.scope==='giris'\|\|\(!oturumJeton\(\)&&\(!D\.plan\|\|D\.plan==='anon'\)\)\}/.test(KABUK), "girişli ölçüsü kabukta aynen");
  for (const p of ["gorsel.html", "en/visual.html"]) assert.ok(oku(p).includes('<section class="cikis sheet" id="bekleme" aria-labelledby="c-bekle">'), p);
});

test("?v: studyo-kabuk.js f46 her stüdyo HTML'sinde (20), studyo.css f42 (53; gbux12); eski sürüm yok", () => {
  const say = { kabuk: 0, css: 0 };
  const gez = (dir, rel = "") => {
    for (const ad of readdirSync(new URL(dir, S))) {
      const p = rel + ad, u = new URL(dir + ad, S);
      if (statSync(u).isDirectory()) { if (!ad.startsWith(".")) gez(dir + ad + "/", p + "/"); continue; }
      if (!ad.endsWith(".html")) continue;
      const h = readFileSync(u, "utf8");
      for (const x of h.match(/\/assets\/studyo-kabuk\.js\?v=[A-Za-z0-9]+/g) || []) { assert.equal(x, "/assets/studyo-kabuk.js?v=f81", p); say.kabuk++; }
      for (const x of h.match(/\/assets\/studyo\.css\?v=[A-Za-z0-9]+/g) || []) { assert.equal(x, "/assets/studyo.css?v=f62", p); say.css++; }
    }
  };
  gez("");
  assert.deepEqual(say, { kabuk: 20, css: 53 });
});
