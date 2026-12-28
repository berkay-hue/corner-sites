// node --test src/smc-gecmis-igux8.test.mjs — İçerik geçmişi igux8: tür süzgeci, "/" kısayolu, adres durumu, yapışkan süzgeç (YOL igux8, madde 1–4).
// 1) 7 radyolu şerit yerine tek "Tür" açılır listesi (kit ck-acilir + data-ck-acilir-liste): "Tümü", ayraç, Yazı / Video / Görsel grupları; adlar tek
//    sözlükten (PAD, raydaki adlar). Instagram açıklaması ile Reels kancası ayrı (platform=instagram&kind=caption|reels).
// 2) "/" arama kutusuna odaklar (aria-keyshortcuts="/", ince imleçte kutuda kbd "/"); metin alanında yazı, diyalogda yok, Ctrl/Meta/Alt ile yok;
//    açık menü önce kapanır (Kütüphane #981 kuralı).
// 3) Adres ?q=&tur= (EN ?q=&type=, gorsel → visual): tür seçimi pushState, yazarken replaceState; popstate geri getirir.
// 4) Süzgeç çubuğu her genişlikte yapışkan, tek satır.
// + EN, kapsam, ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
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
const kesVar = (bas) => kes(HESAP, bas).slice(bas.length);
const EN = JSON.parse(kesVar("var EN="));
const F = (...adlar) => adlar.map((a) => kes(HESAP, "function " + a + "(")).join("\n");
const PAD_SRC = kes(HESAP, "var PAD=") + ";\n" + HESAP.match(/var PAD_GRUP=[^;]*;/)[0] + "\n";
const PAD = new Function(PAD_SRC + "return PAD;")();

/* sahte DOM */
class E {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.attrs = {}; this.hidden = false; this.className = ""; this._t = ""; this.parentNode = null; this.dinle = {}; this.id = ""; }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k); }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f, c) { (this.dinle[t] = this.dinle[t] || []).push([f, !!c]); }
  focus() { E.odak = this; }
  set textContent(v) { this._t = String(v); this.children = []; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); }
  hepsi() { return this.children.flatMap((c) => [c, ...c.hepsi()]); }
}
const dE = { createElement: (t) => new E(t) };

/* ---------- 1) tek tür sözlüğü ---------- */
test("igux8 #1: tek tür sözlüğü — 7 anahtar, raydaki TR/EN adlar, grup, platform + kind, EN adres değeri", () => {
  assert.deepEqual(Object.keys(PAD), ["linkedin", "instagram", "reels", "blog", "video", "aivideo", "gorsel"]);
  assert.deepEqual(Object.fromEntries(Object.entries(PAD).map(([k, r]) => [k, r.slice(0, 6)])), {
    linkedin: ["LinkedIn", "LinkedIn", "yazi", "linkedin", "", "linkedin"],
    instagram: ["Instagram açıklaması", "Instagram caption", "yazi", "instagram", "caption", "instagram"],
    reels: ["Reels kancası", "Reels hook", "yazi", "instagram", "reels", "reels"],
    blog: ["Blog", "Blog", "yazi", "blog", "", "blog"],
    video: ["Kısa video", "Short video", "video", "video", "video", "video"],
    aivideo: ["AI Video", "AI Video", "video", "", "", "aivideo"],
    gorsel: ["Görsel ve karusel", "Images & carousels", "gorsel", "video", "carousel", "visual"],
  });
  /* adlar raydaki bağlantı adlarıyla aynı (LinkedIn ve Blog kısa biçimde) */
  for (const k of ["instagram", "reels", "video", "aivideo", "gorsel"]) {
    assert.ok(SAYFA.tr.includes(">" + PAD[k][0] + "<"), "TR ray: " + PAD[k][0]);
    assert.ok(SAYFA.en.includes(">" + PAD[k][1].replace("&", "&amp;") + "<"), "EN ray: " + PAD[k][1]);
  }
  /* tek sözlük: eski ayrı ad tabloları yok */
  assert.doesNotMatch(HESAP, /plat==='gorsel'\?'video':plat/);
});

function adlar(dil, plat = "hepsi") {
  return new Function("EN", "dil", "plat", PAD_SRC + F("t", "padAnahtar", "padAd", "platUyar") + "\nreturn {padAnahtar:padAnahtar,padAd:padAd,platUyar:platUyar};")(EN, dil, plat);
}
test("igux8 #1: padAnahtar satırı türe eşler; padAd tam ad (Geçmiş meta) ve kısa ad (Genel bakış, değişmedi)", () => {
  const { padAnahtar, padAd } = adlar("tr");
  const X = [["linkedin", "li"], ["instagram", "caption"], ["instagram", "reels"], ["instagram", ""], ["blog", "blog"], ["video", "video"], ["video", "carousel"], ["x", ""]].map(([p, tur]) => ({ p, tur }));
  assert.deepEqual(X.map(padAnahtar), ["linkedin", "instagram", "reels", "instagram", "blog", "video", "gorsel", ""]);
  assert.deepEqual(X.map((x) => padAd(x, true)), ["LinkedIn", "Instagram açıklaması", "Reels kancası", "Instagram açıklaması", "Blog", "Kısa video", "Görsel ve karusel", "x"]);
  assert.deepEqual(X.map((x) => padAd(x)), ["LinkedIn", "Instagram", "Reels", "Instagram", "Blog", "Video", "Karusel", "x"]);
  const en = adlar("en");
  assert.deepEqual(X.slice(0, 7).map((x) => en.padAd(x, true)), ["LinkedIn", "Instagram caption", "Reels hook", "Instagram caption", "Blog", "Short video", "Images & carousels"]);
  assert.equal(en.padAd({ p: "video", tur: "carousel" }), "Carousel");
  assert.ok(kes(HESAP, "function taslakMeta(").includes("padAd(x,true)"), "Geçmiş satırı tam ad");
});
test("igux8 #1: Instagram açıklaması ile Reels kancası ayrı süzülür (istemci); Tümü hepsini geçirir", () => {
  const X = [{ p: "instagram", tur: "caption" }, { p: "instagram", tur: "reels" }, { p: "video", tur: "carousel" }, { p: "video", tur: "video" }, { p: "linkedin", tur: "li" }];
  const gec = (plat) => X.filter(adlar("tr", plat).platUyar).map((x) => x.p + ":" + x.tur);
  assert.deepEqual(gec("instagram"), ["instagram:caption"]);
  assert.deepEqual(gec("reels"), ["instagram:reels"]);
  assert.deepEqual(gec("gorsel"), ["video:carousel"]);
  assert.deepEqual(gec("video"), ["video:video"]);
  assert.equal(gec("hepsi").length, 5);
});
test("igux8 #1: sunucu isteği platform + kind sözlükten; AI Video sunucuya gitmez", () => {
  const istekler = [];
  const getir = (plat, q = "") => new Function("istek", "plat", "q", "liste", PAD_SRC + "var gecmisIstek=0,bekleyen=[],gidenler=[],silNesil=0,bitiyor=false,listeBit=false;\n" + F("bekleyenMi", "taslakGetir", "sunucuBitiyor") + "\nreturn taslakGetir;")(
    (u) => { istekler.push(u); return new Promise(() => {}); }, plat, q, [])(false);
  for (const p of ["hepsi", "linkedin", "instagram", "reels", "blog", "video", "gorsel"]) getir(p);
  getir("reels", "kahve");
  assert.deepEqual(istekler, ["/app/drafts", "/app/drafts?platform=linkedin", "/app/drafts?platform=instagram&kind=caption", "/app/drafts?platform=instagram&kind=reels",
    "/app/drafts?platform=blog", "/app/drafts?platform=video&kind=video", "/app/drafts?platform=video&kind=carousel", "/app/drafts?q=kahve&platform=instagram&kind=reels"]);
  /* AI Video kipi yenile()'de sunucuya gitmez (igux1); taslakGetir'e gelirse platform eklenmez */
  istekler.length = 0; getir("aivideo"); assert.deepEqual(istekler, ["/app/drafts"]);
  assert.ok(kes(HESAP, "function gecmisKur(").includes("if(ORNEK||plat==='aivideo'){clearTimeout(araZ);gecmisIstek++;listeMesgul(false);gecmisCiz();return}"));
});

function turHarness(dil, plat = "hepsi") {
  const p = new E("div"), ad = new E("span");
  p.id = "gc-tur-p";
  const $ = (s) => (s === "#gc-tur-p" ? p : s === "#gc-tur-ad" ? ad : null);
  const $$ = (s) => { assert.equal(s, "#gc-tur-p [data-tur]"); return p.hepsi().filter((e) => e.hasAttribute("data-tur")); };
  const api = new Function("d", "$", "$$", "EN", "dil", "plat0", PAD_SRC + "var plat=plat0;\n" + F("el", "t", "turOge", "turKur", "turAd", "turYaz") +
    "\nreturn {turKur:turKur,turYaz:turYaz,turAd:turAd,plat:function(v){plat=v}};")(dE, $, $$, EN, dil, plat);
  return { p, ad, api, ogeler: () => $$("#gc-tur-p [data-tur]") };
}
for (const dil of ["tr", "en"]) {
  test(`igux8 #1 ${dil}: Tür menüsü — Tümü, ayraç, Yazı / Video / Görsel grupları (p başlık + aria-labelledby'lı ul); öğe düğme, aria-pressed`, () => {
    const { p, ad, api, ogeler } = turHarness(dil);
    api.turKur(); api.turKur();
    const TR = dil === "tr";
    assert.deepEqual(p.children.map((e) => e.tagName + "." + e.className), ["UL.ck-acilir__liste", "HR.ck-acilir__ayrac", "P.gc-tur-g", "UL.ck-acilir__liste", "P.gc-tur-g", "UL.ck-acilir__liste", "P.gc-tur-g", "UL.ck-acilir__liste"], "ikinci çağrı yeniden kurmaz");
    assert.equal(p.children[0].getAttribute("aria-label"), TR ? "Tür" : "Type");
    assert.deepEqual([2, 4, 6].map((i) => p.children[i].textContent), TR ? ["Yazı", "Video", "Görsel"] : ["Text", "Video", "Images"]);
    for (const i of [2, 4, 6]) assert.equal(p.children[i + 1].getAttribute("aria-labelledby"), p.children[i].getAttribute("id"));
    assert.deepEqual([3, 5, 7].map((i) => p.children[i].children.map((li) => li.children[0].getAttribute("data-tur"))), [["linkedin", "instagram", "reels", "blog"], ["video", "aivideo"], ["gorsel"]]);
    const o = ogeler();
    assert.equal(o.length, 8);
    for (const b of o) {
      assert.equal(b.tagName, "BUTTON"); assert.equal(b.className, "ck-acilir__oge gc-tur-oge"); assert.equal(b.getAttribute("type"), "button");
      assert.equal(b.parentNode.tagName, "LI");
      assert.equal(b.children[0].className, "gc-tur-isaret"); assert.equal(b.children[0].getAttribute("aria-hidden"), "true");
    }
    assert.equal(o.find((b) => b.getAttribute("data-tur") === "aivideo").id, "tur-aivideo");
    assert.deepEqual(o.map((b) => b.textContent), TR ? ["Tümü", "LinkedIn", "Instagram açıklaması", "Reels kancası", "Blog", "Kısa video", "AI Video", "Görsel ve karusel"]
      : ["All", "LinkedIn", "Instagram caption", "Reels hook", "Blog", "Short video", "AI Video", "Images & carousels"]);
    api.turYaz();
    assert.equal(ad.textContent, TR ? "Tür: Tümü" : "Type: All");
    assert.deepEqual(o.map((b) => b.getAttribute("aria-pressed")), ["true", "false", "false", "false", "false", "false", "false", "false"]);
    api.plat("reels"); api.turYaz();
    assert.equal(ad.textContent, TR ? "Tür: Reels kancası" : "Type: Reels hook");
    assert.deepEqual(o.filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.getAttribute("data-tur")), ["reels"]);
  });
}
test("igux8 #1: Tür seçimi — menü tıklaması türü değiştirir, adrese yazar (push), listeyi 0 ms yeniler, odağı tetiğe verir; ilk yüklemede yok", () => {
  const k = kes(HESAP, "function gecmisKur(");
  assert.ok(k.includes("$('#gc-tur-p').addEventListener('click',function(e){var o=e.target.closest('[data-tur]'),b=$('#gc-tur-ac');if(!o)return;if(b)b.focus();\n    var v=o.getAttribute('data-tur');if(ilkYuk||v===plat)return;plat=v;if(v==='aivideo')bitiyor=false;turYaz();gcAdresYaz(true);yenile(0)});"));
  /* kit dinleyicisinden SONRA Esc zincirine kayıt (digerBagla sırası) */
  const a = k.indexOf("C.baslat($('#gc-tursec'))"), b = k.indexOf("$('#gc-tur-ac').addEventListener('click',function(){digerEsc(this)});");
  assert.ok(a > 0 && b > a);
  assert.ok(k.indexOf("turKur();gcAdresOku();turYaz();") > 0 && k.indexOf("turKur();gcAdresOku();turYaz();") < a);
  /* radyo dinleyicisi kalmadı */
  assert.doesNotMatch(HESAP, /input\[name=plat\]|#p-hepsi|#p-aivideo/);
});
test("igux8 #1: ilk yükleme kilidi Tür tetiğinde — aria-disabled iken tıklama ve ↓/↑ yakalama evresinde durur; diğer tuşlar geçer", () => {
  const k = new E("div"), b = new E("button");
  const f = new Function("$", F("turKilit") + "\nreturn turKilit;")((s) => (s === "#gc-tursec" ? k : s === "#gc-tur-ac" ? b : null));
  f();
  assert.deepEqual(Object.keys(k.dinle).sort(), ["click", "keydown"]);
  assert.ok(k.dinle.click[0][1] && k.dinle.keydown[0][1], "yakalama evresi");
  const ol = (tur, key, hedef = b) => { const e = { target: hedef, key, dur: 0, preventDefault() { this.dur++ }, stopPropagation() { this.dur++ } }; k.dinle[tur][0][0](e); return e.dur; };
  b.setAttribute("aria-disabled", "true");
  assert.equal(ol("click"), 2); assert.equal(ol("keydown", "ArrowDown"), 2); assert.equal(ol("keydown", "ArrowUp"), 2);
  assert.equal(ol("keydown", "Tab"), 0, "Tab geçer"); assert.equal(ol("click", null, new E("li")), 0, "panel içi tıklama geçer");
  b.removeAttribute("aria-disabled");
  assert.equal(ol("click"), 0); assert.equal(ol("keydown", "ArrowDown"), 0);
  const sk = kes(HESAP, "function suzgecKilit(");
  assert.ok(sk.includes("$$('#f-suzgec input, #gc-tur-ac')"));
});

/* ---------- 3) adres durumu ---------- */
function adres(dil, href, { modul = true } = {}) {
  const loc = { href }, kayit = [];
  const tasi = (u) => { loc.href = new URL(u, loc.href).href; };
  const history = { pushState: (s, t, u) => { kayit.push(["push", u, s]); tasi(u); }, replaceState: (s, t, u) => { kayit.push(["replace", u, s]); tasi(u); } };
  const ara = new E("input"); ara.value = "";
  const api = new Function("location", "history", "dil", "avModul", "$", PAD_SRC + "var q='',plat='hepsi',bitiyor=false;\n" + F("gcAdresOku", "gcAdresYaz") +
    "\nreturn {oku:gcAdresOku,yaz:gcAdresYaz,durum:function(){return [q,plat]},set:function(a,b){q=a;plat=b}};")(loc, history, dil, () => modul, (s) => (s === "#ara" ? ara : null));
  return { api, loc, kayit, ara };
}
test("igux8 #3: adresten okuma — ?q=&tur= (EN ?type=, iki yazım da), EN visual; bilinmeyen tür ve modülsüz AI Video Tümü; q 100 karakter", () => {
  const ok = (dil, h, o) => { const a = adres(dil, "https://app.x/hesap/gecmis" + h, o); a.api.oku(); return [...a.api.durum(), a.ara.value]; };
  assert.deepEqual(ok("tr", "?q=barista&tur=reels"), ["barista", "reels", "barista"]);
  assert.deepEqual(ok("tr", "?tur=gorsel"), ["", "gorsel", ""]);
  assert.deepEqual(ok("tr", "?type=instagram"), ["", "instagram", ""], "TR'de type de okunur");
  assert.deepEqual(ok("en", "?type=visual"), ["", "gorsel", ""]);
  assert.deepEqual(ok("en", "?tur=gorsel"), ["", "gorsel", ""]);
  assert.deepEqual(ok("tr", "?tur=xyz"), ["", "hepsi", ""]);
  assert.deepEqual(ok("tr", "?tur=aivideo"), ["", "aivideo", ""]);
  assert.deepEqual(ok("tr", "?tur=aivideo", { modul: false }), ["", "hepsi", ""]);
  assert.deepEqual(ok("tr", "?q=" + "a".repeat(150)), ["a".repeat(100), "hepsi", "a".repeat(100)]);
  assert.deepEqual(ok("tr", ""), ["", "hepsi", ""]);
});
test("igux8 #3: adrese yazma — tür push, yazarken replace; değişmeyen adres yazılmaz; diğer parametre ve #ornek korunur; EN type=visual", () => {
  const a = adres("tr", "https://app.x/hesap/gecmis?x=1#ornek");
  a.api.set("", "reels"); a.api.yaz(true);
  a.api.set("kahve", "reels"); a.api.yaz(false);
  a.api.yaz(false); a.api.yaz(true);
  a.api.set("", "hepsi"); a.api.yaz(true);
  assert.deepEqual(a.kayit.map((x) => [x[0], x[1]]), [["push", "/hesap/gecmis?x=1&tur=reels#ornek"], ["replace", "/hesap/gecmis?x=1&q=kahve&tur=reels#ornek"], ["push", "/hesap/gecmis?x=1#ornek"]]);
  assert.deepEqual(a.kayit[0][2], { gc: 1 });
  const e = adres("en", "https://app.x/en/hesap/history?tur=blog");
  e.api.set("", "gorsel"); e.api.yaz(true);
  assert.deepEqual(e.kayit.map((x) => x[1]), ["/en/hesap/history?type=visual"], "eski tur yazımı silinir");
  /* gidiş-dönüş: yazılan adres okununca aynı durum */
  const g = adres("en", "https://app.x" + e.kayit[0][1]); g.api.oku(); assert.deepEqual(g.api.durum(), ["", "gorsel"]);
});
test("igux8 #3: arama yazılırken adres gecikmeli (300 ms) replace; temizle push; Geri/İleri (popstate) okur ve değiştiyse listeyi yeniler", () => {
  const k = kes(HESAP, "function gecmisKur(");
  assert.ok(k.includes("$('#ara').addEventListener('input',function(){q=this.value.trim().slice(0,100);yenile(300);clearTimeout(adresZ);adresZ=zaman(function(){gcAdresYaz(false)},300)});"));
  /* inceleme 3: ilk yükleme sürerken gelen Geri/İleri bekletilir (gcPopBekle), ilk yanıt çizilince gecmisSonuc işler */
  /* igux9: yalnız ?bitiyor değiştiyse istek yok (istemci süzgeci); sunucuda süzülmüş listeden çıkılıyorsa yeniden istenir */
  assert.ok(k.includes("gcPop=function(){if(ilkYuk||!gcAcik){gcPopBekle=true;return}gcPopBekle=false;var q0=q,p0=plat,b0=bitiyor;gcAdresOku();turYaz();\n    if(q!==q0||plat!==p0||(b0!==bitiyor&&bitYeniden())){var o=b0!==bitiyor&&bitOdakIcte();yenile(0);if(o)gcSonrakiOdak=bitOdakAday()}\n    else if(b0!==bitiyor){var o2=bitOdakIcte();gecmisCiz();if(o2){if(bitiyor)bitiyorOdak();else odakVer(bitOdakAday())}}};"));
  assert.ok(k.includes("window.addEventListener('popstate',function(){gcPop()});"));
  assert.ok(k.includes("q='';plat='hepsi';bitiyor=false;$('#ara').value='';turYaz();gcAdresYaz(true);yenile(0);$(ara?'#ara':'#gc-tur-ac').focus()"));
});

/* ---------- 2) "/" kısayolu ---------- */
function kisayol({ ara = true, gorunur = true, dialog = false, panelAcik = false } = {}) {
  const dinle = []; const kayit = { odak: null, sec: 0, tik: 0 };
  const a = ara ? { disabled: false, getClientRects: () => (gorunur ? [1] : []), focus() { kayit.odak = "ara"; }, select() { kayit.sec++; } } : null;
  const panel = { hidden: !panelAcik, matches: (s) => s.split(",").includes(".ck-acilir__panel") };
  const tetik = { getAttribute: (k) => (k === "aria-controls" ? "gc-tur-p" : "true"), click() { kayit.tik++; panel.hidden = true; }, focus() { kayit.odak = "tetik"; } };
  const d = {
    addEventListener: (t, f, c) => dinle.push([t, f, c]),
    querySelector: (s) => (dialog && /dialog\[open\]/.test(s) ? {} : null),
    getElementById: (id) => (id === "gc-tur-p" ? panel : null),
  };
  const $$ = (s) => { assert.equal(s, '[aria-controls][aria-expanded="true"]'); return panel.hidden ? [] : [tetik]; };
  new Function("d", "$", "$$", HESAP.match(/var GC_POP=[^;]*;/)[0] + "\n" + F("gcPopKapat", "kisayolKur") + "\nkisayolKur();")(d, (s) => (s === "#ara" ? a : null), $$);
  assert.equal(dinle.length, 1); assert.equal(dinle[0][0], "keydown"); assert.equal(dinle[0][2], true, "yakalama evresi");
  const bas = (o = {}) => {
    const hedef = o.hedef || { nodeType: 1, isContentEditable: false, closest: (s) => (o.icinde && s === kesGP ? {} : o.alan && /input/.test(s) ? {} : null) };
    const e = { key: "/", ctrlKey: false, metaKey: false, altKey: false, defaultPrevented: false, isComposing: false, keyCode: 191, repeat: false, target: hedef, onlendi: false, preventDefault() { this.onlendi = true; }, ...o.e };
    dinle[0][1](e); return e;
  };
  return { bas, kayit, panel };
}
const kesGP = '.ck-acilir__panel,[role="menu"],.st-menu';
test("igux8 #2: '/' arama kutusuna odaklar ve metni seçer; öntanım engellenir (palet açılmaz)", () => {
  const k = kisayol();
  const e = k.bas();
  assert.equal(e.onlendi, true); assert.equal(k.kayit.odak, "ara"); assert.equal(k.kayit.sec, 1);
});
test("igux8 #2: '/' yazı alanında yazıdır; Ctrl/Meta/Alt, IME, tekrar ve önceden engellenmiş olayda çalışmaz; açık diyalogda yok", () => {
  for (const o of [{ alan: true }, { e: { ctrlKey: true } }, { e: { metaKey: true } }, { e: { altKey: true } }, { e: { isComposing: true } }, { e: { keyCode: 229 } }, { e: { repeat: true } }, { e: { defaultPrevented: true } }, { e: { key: "?" } }]) {
    const k = kisayol(); const e = k.bas(o);
    assert.equal(e.onlendi, false, JSON.stringify(o)); assert.equal(k.kayit.odak, null);
  }
  const k = kisayol({ dialog: true }); assert.equal(k.bas().onlendi, false); assert.equal(k.kayit.odak, null);
  const c = kisayol(); assert.equal(c.bas({ hedef: { nodeType: 1, isContentEditable: true, closest: () => null } }).onlendi, false);
});
test("igux8 #2: açık Tür menüsünde '/' önce menüyü kapatır, sonra aramaya odaklanır; kutu görünmüyorsa menü kapanır, odak tetiğe, palet engellenmez", () => {
  const k = kisayol({ panelAcik: true });
  const e = k.bas({ icinde: true });
  assert.equal(k.kayit.tik, 1); assert.equal(k.panel.hidden, true); assert.equal(k.kayit.odak, "ara"); assert.equal(e.onlendi, true);
  const g = kisayol({ gorunur: false, panelAcik: true });
  const e2 = g.bas({ icinde: true });
  assert.equal(g.kayit.tik, 1); assert.equal(g.kayit.odak, "tetik"); assert.equal(e2.onlendi, false);
  const y = kisayol({ ara: false }); assert.equal(y.bas().onlendi, false, "kutu yok: olay kabuğa (palet)");
  assert.ok(kes(HESAP, "function gecmisKur(").includes("kisayolKur();"));
});
for (const [dil, H] of Object.entries(SAYFA)) {
  test(`igux8 #2 ${dil}: kutuda aria-keyshortcuts="/" (sayfada tek) ve kit kbd'si "/" (aria-hidden); palet kısayoluyla çakışma yok`, () => {
    assert.equal((H.match(/aria-keyshortcuts="\/"/g) || []).length, 1);
    /* gbux12: üst çubuktaki Ara düğmesi bu sayfada "/" değil Ctrl/⌘K bildirir (ust-hesap.js data-kisayol="k") */
    assert.equal((H.match(/aria-keyshortcuts=/g) || []).length, 2);
    assert.ok(H.includes('class="ck-ara st-ara" data-palet aria-haspopup="dialog" aria-keyshortcuts="Control+K" data-kisayol="k"'));
    assert.ok(H.includes('maxlength="100" aria-keyshortcuts="/">\n          <kbd class="ck-kbd gc-kbd" aria-hidden="true">/</kbd>'));
  });
}
test("igux8 #2 CSS: kbd yalnız ince imleçte, kutu boş ve odakta değilken; kutu sağda kbd payı", () => {
  assert.match(CSS, /\.suzgec \.gc-kbd\{position:absolute;top:50%;inset-inline-end:var\(--s2\);display:none;transform:translateY\(-50%\);pointer-events:none\}/);
  const i = CSS.indexOf("@media (hover:hover) and (pointer:fine){\n  body[data-sayfa=\"gecmis\"] .st-icerik .suzgec .gc-kbd{display:inline-flex}");
  assert.ok(i > 0);
  const m = CSS.slice(i, CSS.indexOf("\n}", i));
  assert.ok(m.includes(".alan-k .kutu{padding-inline-end:calc(var(--s2) + var(--s6))}"));
  assert.ok(m.includes(".alan-k .kutu:is(:focus,:not(:placeholder-shown))+.gc-kbd{display:none}"));
});

/* ---------- 1/4) HTML + CSS ---------- */
for (const [dil, H] of Object.entries(SAYFA)) {
  const TR = dil === "tr";
  test(`igux8 #1 ${dil}: süzgeç formunda arama + tek Tür tetiği (btn-cizgi, data-ck-acilir-liste, aria-controls); radyo ve fieldset yok`, () => {
    const f = H.slice(H.indexOf('id="f-suzgec"'), H.indexOf("</form>"));
    assert.ok(f.includes(`<div class="ck-acilir gc-tursec" id="gc-tursec">\n          <button type="button" class="btn btn-cizgi gc-tur-ac" id="gc-tur-ac" data-ck-acilir data-ck-acilir-liste aria-controls="gc-tur-p" aria-expanded="false"><span class="gc-tur-ad" id="gc-tur-ad"><span class="gc-tur-on">${TR ? "Tür: " : "Type: "}</span><span>${TR ? "Tümü" : "All"}</span></span><svg class="ikon gc-tur-ok" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg></button>\n          <div class="ck-acilir__panel gc-tur-p" id="gc-tur-p" hidden></div>\n        </div>`));
    assert.doesNotMatch(f, /type="radio"|<fieldset|class="segment"|data-ck-birincil|btn-birincil/);
    assert.equal((H.match(/data-ck-birincil/g) || []).length <= 1, true);
  });
}
test("igux8 #4 CSS: süzgeç her genişlikte yapışkan ve tek satır (nowrap); kaydırmada odak çubuğun altında kalmaz; eski şerit kuralları yok", () => {
  assert.match(CSS, /\nbody\[data-sayfa="gecmis"\] \.st-icerik \.suzgec\{position:sticky;top:var\(--st-ust\);z-index:var\(--ck-z-ust\);display:flex;flex-wrap:nowrap;align-items:center;/);
  assert.ok(CSS.includes('html:has(>body[data-sayfa="gecmis"] .st-icerik .suzgec:not([hidden])){scroll-padding-top:calc(var(--st-ust,48px) + var(--kontrol-b) + var(--s6) + var(--s4))}'));
  assert.ok(CSS.includes('body[data-sayfa="gecmis"] .st-icerik .suzgec .gc-tursec{flex:none}'), "tetik daralmaz (kapsayıcı sınıfı satır ikonu .gc-tur ile çakışmaz)");
  assert.ok(!/\.suzgec \.(segment|secim)/.test(CSS));
  assert.ok(!/\.gc-tursec[^{]*\{[^}]*width:var\(--s7\)/.test(CSS));
  /* menü: dar ekranda sağa yaslı, amber yok, seçili kalın + işaret, forced-colors kilitte GrayText */
  assert.ok(CSS.includes('  body[data-sayfa="gecmis"] .st-icerik .gc-tur-p{inset-inline-start:auto;inset-inline-end:0;transform-origin:top right}'));
  const blok = CSS.slice(CSS.indexOf("/* igux8: \"Tür\""), CSS.indexOf("@media (forced-colors:active){body[data-sayfa=\"gecmis\"] .st-icerik .suzgec .gc-tur-ac"));
  assert.doesNotMatch(blok, /accent|amber|--ck-brand|#[0-9a-f]{3,6}\b|rgb|z-index|!important/i);
  assert.ok(CSS.includes('@media (prefers-reduced-motion:no-preference){body[data-sayfa="gecmis"] .st-icerik .suzgec .gc-tur-ok{transition:transform var(--sure-hizli) var(--egri)}}'));
});

/* ---------- inceleme düzeltmeleri ---------- */
test("igux8 inceleme 1 CSS: Tür paneli pencereye sığmazsa kendi içinde kayar; ≤860'ta alt sekme çubuğu düşülür; kısa pencerede (≤500) çubuk yapışkan değil, panel tam boy", () => {
  const H = "calc(100dvh - var(--st-ust,48px) - var(--kontrol-b) - var(--s6) - var(--s4)";
  assert.ok(CSS.includes(`\nbody[data-sayfa="gecmis"] .st-icerik .gc-tur-p{max-block-size:${H.replace("100dvh", "100vh")});max-block-size:${H});overflow-y:auto;overscroll-behavior:contain}`));
  assert.ok(CSS.includes(`@media (max-width:860px){body[data-sayfa="gecmis"] .st-icerik .gc-tur-p{max-block-size:${H.replace("100dvh", "100vh")} - var(--alt-bar) - env(safe-area-inset-bottom));max-block-size:${H} - var(--alt-bar) - env(safe-area-inset-bottom))}}`));
  const i = CSS.indexOf("@media (max-height:500px){");
  assert.ok(i > CSS.indexOf("overscroll-behavior:contain}"), "kısa pencere kuralı panel kuralından sonra");
  const m = CSS.slice(i, CSS.indexOf("\n}", i));
  assert.ok(m.includes('body[data-sayfa="gecmis"] .st-icerik .suzgec{position:static}'));
  assert.ok(m.includes('html:has(>body[data-sayfa="gecmis"] .st-icerik .suzgec:not([hidden])){scroll-padding-top:calc(var(--st-ust,48px) + var(--s4))}'), "yapışkan değilken kaydırma payı kabuğun payına döner");
  assert.ok(m.includes('body[data-sayfa="gecmis"] .st-icerik .gc-tur-p{max-block-size:none;overflow-y:visible}'));
  /* iki satırlı (≤359) yapışkan çubukta pay ve panel bir satır daha düşer; kısa pencerede bu kural devreye girmez */
  const j = CSS.indexOf("@media (max-width:359px) and (min-height:501px){");
  assert.ok(j > 0 && CSS.slice(j, CSS.indexOf("\n}", j)).includes("var(--kontrol-b) * 2 - var(--s2)"));
});
function goster({ ic = false, gizli = false } = {}) {
  const odak = []; const a = { id: "gc-tur-ac" };
  const f = { hidden: gizli, contains: (x) => ic && x === a };
  const fn = new Function("$", "d", "odakVer", F("suzgecGoster") + "\nreturn suzgecGoster;")((s) => (s === "#f-suzgec" ? f : null), { activeElement: a }, (l) => { odak.push(l); });
  return { f, odak, fn };
}
test("igux8 inceleme 2: süzgeç gizlenirken odak içindeyse boş durumun bağlantısına (yoksa başlığa) geçer; değilse ya da açılırken dokunulmaz", () => {
  let x = goster({ ic: true }); x.fn(false);
  assert.equal(x.f.hidden, true); assert.deepEqual(x.odak, [["#gecmis-bos .ck-durum__eylem .btn", "#h-gecmis"]]);
  x = goster({ ic: false }); x.fn(false); assert.equal(x.f.hidden, true); assert.deepEqual(x.odak, []);
  x = goster({ ic: true }); x.fn(true); assert.equal(x.f.hidden, false); assert.deepEqual(x.odak, [], "açılırken odak taşınmaz");
  x = goster({ ic: true, gizli: true }); x.fn(false); assert.deepEqual(x.odak, [], "zaten gizliyse yeniden taşınmaz");
  /* iki gizleme yeri de bu yoldan; boş durum önce görünür olur ki odakVer onu bulsun */
  assert.ok(kes(HESAP, "function gecmisCiz(").includes("$('#gecmis-bos').hidden=!bos;suzgecGoster(!bos);"));
  assert.ok(kes(HESAP, "function avCiz(").includes("$('#gecmis-bos').hidden=avVar;suzgecGoster(avVar);"));
  assert.doesNotMatch(HESAP, /\$\('#f-suzgec'\)\.hidden=(bos|!avVar)/);
});
test("igux8 inceleme 3: ilk yükleme sürerken gelen Geri/İleri bekletilir; ilk yanıt (başarı ya da liste hatası) çizilince işlenir", () => {
  const kayit = [];
  /* gerçek gecmisAc (gcAcik=true) ile */
  const src = "var SINIR_KOD=/^(limit)$/,ilkYuk=true,gcAcik=false,gcPopBekle=false,gcPop=null,gcBitOdak=false,secKip=false,secili={},secKayit=null,bitiyor=false,gcSonrakiOdak=null;\n" + F("tamSayfa", "gecmisSonuc", "gecmisAc") +
    "\ngcPop=function(){if(ilkYuk||!gcAcik){gcPopBekle=true;return}gcPopBekle=false;kayit.push('pop')};\nreturn {sonuc:gecmisSonuc,pop:function(){gcPop()}};";
  const kur = () => new Function("oturumBitti", "bolumYok", "ekran", "hataGoster", "gecmisCiz", "listeHata", "suzgecKilit", "listeMesgul", "dahaUyariKaldir", "kayit", src)(
    () => {}, () => false, () => {}, () => {}, () => kayit.push("ciz"), () => kayit.push("hata"), () => {}, () => {}, () => {}, kayit);
  let h = kur(); kayit.length = 0;
  h.pop(); assert.deepEqual(kayit, [], "ilk yüklemede işlenmez");
  h.sonuc({ _s: 200 }, 0); assert.deepEqual(kayit, ["ciz", "pop"], "çizimden sonra bekleyen Geri işlenir");
  h.sonuc({ _s: 200 }, 0); assert.deepEqual(kayit, ["ciz", "pop", "ciz"], "bekleyen yoksa yeniden işlenmez");
  h = kur(); kayit.length = 0; h.pop(); h.sonuc({ _s: 500, error: "internal" }, 0); assert.deepEqual(kayit, ["hata", "pop"], "liste hatasında da");
  h = kur(); kayit.length = 0; h.sonuc({ _s: 200 }, 0); h.pop(); assert.deepEqual(kayit, ["ciz", "pop"], "ilk yüklemeden sonra hemen işlenir");
});
for (const dil of ["tr", "en"]) {
  test(`igux8 inceleme 4 ${dil}: tetik metni önek (span.gc-tur-on) + ad; tür seçiliyken gc-tur-ad--secili`, () => {
    const { ad, api } = turHarness(dil);
    const TR = dil === "tr";
    api.turKur(); api.turYaz();
    assert.deepEqual(ad.children.map((c) => [c.className, c.textContent]), [["gc-tur-on", TR ? "Tür: " : "Type: "], ["", TR ? "Tümü" : "All"]]);
    assert.equal(ad.className, "gc-tur-ad");
    api.plat("gorsel"); api.turYaz();
    assert.equal(ad.textContent, TR ? "Tür: Görsel ve karusel" : "Type: Images & carousels", "erişilebilir ad önekli kalır");
    assert.equal(ad.className, "gc-tur-ad gc-tur-ad--secili");
    assert.equal(ad.children.length, 2, "yeniden yazımda eski parçalar kalmaz");
  });
}
test("igux8 inceleme 4 CSS: ≤480 tetik en çok 40vw ve seçiliyken önek görsel gizli; ≤359 arama tek satır, Tür altında", () => {
  const i = CSS.indexOf("@media (max-width:480px){\n  body[data-sayfa=\"gecmis\"] .st-icerik .suzgec .gc-tur-ac{max-inline-size:40vw}");
  assert.ok(i > CSS.indexOf("max-inline-size:55vw"), "768 kuralından sonra");
  assert.ok(CSS.slice(i, CSS.indexOf("\n}", i)).includes(".gc-tur-ad--secili>.gc-tur-on{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0}"));
  const j = CSS.indexOf("@media (max-width:359px){\n  body[data-sayfa=\"gecmis\"] .st-icerik .suzgec{flex-wrap:wrap}");
  assert.ok(j > 0);
  const m = CSS.slice(j, CSS.indexOf("\n}", j));
  assert.ok(m.includes(".suzgec{flex-wrap:wrap}") && m.includes(".suzgec .alan-k{flex:1 1 100%}") && m.includes(".suzgec .gc-tur-ac{max-inline-size:100%}"));
  assert.ok(m.includes(".gc-tur-p{inset-inline-start:0;inset-inline-end:auto;transform-origin:top left}"), "Tür solda: panel sola hizalı");
});

/* ---------- EN + kapsam + ?v ---------- */
test("igux8 EN: yeni dizeler sözlükte", () => {
  assert.equal(EN["Tür"], "Type"); assert.equal(EN["Tür:"], "Type:"); assert.equal(EN["Tür: {t}"], undefined); assert.equal(EN["Tümü"], "All");
  /* grup adları sözlük satırında TR/EN birlikte (PAD_GRUP), t() gerekmez */
  assert.match(HESAP, /var PAD_GRUP=\[\['yazi','Yazı','Text'\],\['video','Video','Video'\],\['gorsel','Görsel','Images'\]\];/);
});
test("igux8 kapsam: yeni kodda Viral bayrağı, kilitliMi, hak/fiyat, innerHTML, satır içi stil yok; sunucu dosyasına dokunulmadı", () => {
  const js = F("padAnahtar", "padAd", "platUyar", "turOge", "turKur", "turAd", "turYaz", "turKilit", "gcAdresOku", "gcAdresYaz", "gcPopKapat", "kisayolKur") +
    kes(HESAP, "function gecmisKur(").split("\n").filter((l) => /tur|Tür|gcAdres|popstate|kisayol|adresZ/.test(l)).join("\n");
  assert.doesNotMatch(js, /viral|kilitliMi|fiyat|iyzico|hak-cip|smcHak|innerHTML|insertAdjacentHTML|\.style\./i);
  for (const H of Object.values(SAYFA)) assert.doesNotMatch(H.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, ""), /style=|<script>(?!<)/);
});
for (const [d, H] of Object.entries(SAYFA)) {
  test(`igux8 ?v ${d}: smc-hesap.js f80, smc-hesap.css f59 (gbux12); eski sürüm yok`, () => {
    assert.ok(H.includes('<script src="/assets/smc-hesap.js?v=f109" defer></script>'));
    assert.ok(H.includes('<link rel="stylesheet" href="/assets/smc-hesap.css?v=f72">'));
    assert.doesNotMatch(H, /smc-hesap\.js\?v=f7[01]"|smc-hesap\.css\?v=f5[12]"/);
  });
}
