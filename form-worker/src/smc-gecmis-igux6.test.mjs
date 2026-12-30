// node --test src/smc-gecmis-igux6.test.mjs — İçerik geçmişi igux6: satır ailesi + Önizle (YOL igux6, madde 1–5).
// 1) Taslak ve AI satırları studyo.css .rows > .rw: .rw-i (20 px tür ikonu, 32 px kutu; görselli video/karuselde ilk kare kapağı; AI'da renk şeridi
//    küçük kapak), .rw-t en çok 2 satır --t-14-o, .rw-m "Tür · göreli tarih · silinme süresi" (<time datetime title>), .rw-a igux4 eylemleri.
//    DOM'da başlık önce, meta sonra; başlık bağlantısının aria-describedby'ı meta. Ayraç content:"·" / "" (okunmaz). Görünmez h2 "Stüdyo taslakları".
// 2) Gövde satırda yok: Diğer › "Önizle" (etiket değişir; menü öğesinde aria-expanded yok — inceleme 2; Esc ckOdak.aciklik) tam düz metin;
//    "## Başlık" kalın satır, işaret soluk span'da seçilebilir (inceleme 4); en üstte tam başlık (≤480, inceleme 1); seritCiz; ton + karakter
//    sayısı önizlemede. Faz 11 kırpma istisnası, kisaOlc ve resize dinleyicisi kalktı. Alan çevresi satır bağlantısını açmaz (inceleme 8).
// inceleme 1/5/6: ≤360 Kopyala yalnız ikon, Aç gizli; menü hover kit zemini; Aç ipucu ikincil mürekkep + ok.
// 3) "Bugün silinecek" data-sil-bugun + --warn + --t-13-o; forced-colors'ta CanvasText.
// 4) Konusuz düzenleme (refine) satırı: meta.op varsa "Düzenlenmiş taslak · Kısaltıldı/Uzatıldı/Ton değişti" (TR + EN).
// 5) AI kapağı (renk şeridi) forced-colors'ta gizli. + iskelet yeni satır boyunda, kapsam, ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const HESAP = oku("assets/smc-hesap.js"), CSS = oku("assets/smc-hesap.css"), ST = oku("assets/studyo.css");
const SAYFA = { tr: oku("hesap/gecmis.html"), en: oku("en/hesap/history.html") };

/* igux7: tarih grubu adları ve kimlik sayacı (satirEkle) */
const GC_ON = HESAP.match(/var GC_GRUP=[^;]*;/)[0] + "\n";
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
const kural = (sec) => { const m = CSS.match(new RegExp(sec.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\{([^}]*)\\}")); assert.ok(m, sec); return m[1]; };

/* sahte DOM */
class E {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.attrs = {}; this.hidden = false; this.className = ""; this._t = ""; this.dinle = {}; const st = {}; st.setProperty = (k, v) => { st[k] = v; }; this.style = st; this.parentNode = null; this.isConnected = true; }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c; }
  removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; return c; }
  contains(x) { return x === this || this.children.some((c) => c.contains(x)); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k); }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  tikla() { (this.dinle.click || []).forEach((f) => f({})); }
  ates(t) { (this.dinle[t] || []).forEach((f) => f({})); }
  focus() { E.odak = this; }
  set textContent(v) { this._t = String(v); this.children = []; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); }
  hepsi() { return this.children.flatMap((c) => [c, ...c.hepsi()]); }
}
const sinif = (e, c) => new RegExp("(^| )" + c + "( |$)").test(e.className);
const bul = (k, c) => k.hepsi().find((e) => sinif(e, c)) || null;

const simdi = Date.now(), saat = (h) => new Date(simdi - h * 36e5).toISOString().replace("T", " ").slice(0, 19);
const LISTE = [
  { id: "9", p: "linkedin", tur: "li", op: "", konu: "Kış kampanyası", metin: "## Kış geldi\nİlk satır\nikinci satır\n\nSon paragraf", ton: "samimi", tarih: saat(2) },
  { id: "8", p: "video", tur: "video", op: "", konu: "Yeni şube", metin: "Sahne 1\nSahne 2\n\nCumartesi gel, ilk kahve bizden.", ton: "", tarih: saat(66),
    medya: { kar: [{ t: "y", metin: "Kapak yazısı" }, { t: "f", src: "https://images.pexels.com/photos/1/a.jpeg?w=200" }, { t: "v", src: "https://images.pexels.com/videos/2/b.jpeg" }] } },
  { id: "7", p: "linkedin", tur: "li", op: "shorten", konu: "", metin: "Kısa metin", ton: "", tarih: saat(30) },
  { id: "6", p: "instagram", tur: "reels", op: "tone", konu: "", metin: "Kanca", ton: "", tarih: saat(30) },
  { id: "5", p: "instagram", tur: "caption", op: "bilinmez", konu: "", metin: "Açıklama", ton: "", tarih: saat(30) },
  { id: "4", p: "blog", tur: "blog", op: "", konu: "", metin: "Gövde", ton: "", tarih: saat(30) },
  { id: "3", p: "video", tur: "carousel", op: "", konu: "Kış menüsü", metin: "Kare 1\n\nKaydır.", ton: "", tarih: saat(30), medya: { kar: [{ t: "y", metin: "Yalnız yazı" }] } },
].map((x) => ({ medya: null, ...x }));

/* gecmisCiz sahte DOM'da (Önizle, Esc kaydı ve kopyalama dahil) */
function ciz({ dil = "tr", liste = LISTE, ornek = false } = {}) {
  const D = {}; for (const k of ["#kayitlar", "#f-suzgec", "#gecmis-bos", ".saklama", "#sonuc-say", "#bulunamadi", "#daha", "#daha-not", "#h-gecmis", "#h-taslak"]) D[k] = new E("div");
  D["#h-taslak"] = new E("h2");
  const kok = D["#kayitlar"];
  const d = { createElement: (t) => new E(t), createElementNS: (n, t) => new E(t), querySelector: () => kok.hepsi().find((e) => e.hasAttribute("data-birincil")) || null };
  const $ = (s, k) => { if (k) { const c = s.match(/^\.([\w-]+)$/), a = s.match(/^\[([\w-]+)\]$/); return k.hepsi().find((e) => (c ? sinif(e, c[1]) : a ? e.hasAttribute(a[1]) : false)) || null; } return D[s]; };
  const $$ = (s) => (s === "#kayitlar [data-planla]" ? kok.hepsi().filter((e) => e.hasAttribute("data-planla")) : []);
  const kayit = { serit: [], kopya: [], toast: [], aciklik: [], kayitSil: 0 };
  const ckOdak = { aciklik: (tetik, panel, o) => { const k = { tetik, panel, ...o }; kayit.aciklik.push(k); return () => { kayit.kayitSil++; const i = kayit.aciklik.indexOf(k); if (i >= 0) kayit.aciklik.splice(i, 1); }; } };
  const navigator = { clipboard: { writeText: (m) => { kayit.kopya.push(m); return { then: (ok) => ok() }; } } };
  const window = { smcHak: { avpt: () => true }, ck: { toast: (o) => { kayit.toast.push(o); return { kapat() {} }; } }, ckOdak, getSelection: () => null };
  const f = new Function("d", "$", "$$", "EN", "dil", "ORNEK", "MOCKHOST", "window", "liste", "navigator", "kayit",
    GC_ON + "var SVGNS='http://www.w3.org/2000/svg',PLAN_K='smc-gecmis-plan',q='',plat='hepsi',bitiyor=false,listeBit=false,gcBitOdak=false,secKip=false,secili={},secKayit=null,sonSay='',sunucuBos=false,dahaVar=false,gecmisPlan='pro',planGeldi=true,SAHIP_ID=null,KIMLIK=/^[1-9]\\d{0,14}$/,SAKLA_GUN=3," + HESAP.match(/var (SAAT_EK_BIR=[^;]*);/)[1] + ",PAD=" + kesVar("var PAD=").replace(/;$/, "") +
    ",KUYRUK_PLAN=/^(pro|enterprise)$/,TON=" + kesVar("var TON=").replace(/;$/, "") + ";var STUDYO=" + kesVar("var STUDYO=").replace(/,SERIT_EN=6;?$/, "") + ";\n" +
    "var OP_AD=" + kesVar("var OP_AD=") + ",TIKON=" + kesVar("var TIKON=") + ";\n" +
    "function btn(c,tr,p,f){var b=el('button','btn '+c,t(tr,p),{type:'button'});if(f)b.addEventListener('click',function(){f(b)});return b}function avCiz(){}function seritCiz(m){kayit.serit.push(m);return el('div','gc-serit')}function yol(k){return k==='kuyruk'?'/yayin-kuyrugu':k==='aivideo'?'/ai-video':'/'}" +
    "function silAc(){}function odakVer(){}function mesgulDuyur(){}var kopyaT=null;var sessionStorage={getItem:function(){return null},setItem:function(){}};\n" +
    F("el", "t", "LOC", "padAd", "padAnahtar", "studyoHref", "planlaTur", "planOnbellek", "planlaAcik", "planlaYaz", "platUyar", "gcUyar", "bitiyorYaz", "bitiyorOdak", "bugunSilinir", "silinmeBilgi", "saatEk", "suzulmus", "gecmisCiz", "suzgecGoster", "secAyikla", "secDurum", "secKapat", "secSay",
      /* igux7: tarih grupları ve satır kurucu */
      "sayacMetin", "satirEkle", "satirKur", "gunFark", "gunAnahtar", "grupNo", "saatYaz", "ikonYap", "aciklama", "benzerHref",
      "digerOge", "digerKur", "digerMenu", "digerBagla", "kopyala", "kopyaBildir", "metinSec", "taslakAd", "taslakMeta", "satirIkon", "turAnahtar", "kapakSrc", "tarihNesne", "goreTarih",
      "kalanGun", "tonAd", "sayi", "govdeCiz", "onizleKur", "onizleAc") + "\ngecmisCiz();return {onizleAc:onizleAc,govdeCiz:govdeCiz};");
  const api = f(d, $, $$, EN, dil, ornek, ornek, window, liste, navigator, kayit);
  /* igux7: #kayitlar > (h3.gc-grup + ul.rows) × tarih grubu; satırlar bütün listelerden */
  const uls = kok.children.filter((c) => c.tagName === "UL"), ul = { children: uls.flatMap((u) => u.children) };
  const satir = (id) => {
    const li = ul.children.find((x) => bul(x, "kayit-ad").getAttribute("id") === "kt-" + id);
    const diger = bul(li, "ck-acilir__panel");
    return { li, ikon: li.children[0], govde: li.children[1], ey: li.children[2], onizle: li.children[3], h: bul(li, "kayit-ad"), m: bul(li, "kayit-ust"), bag: bul(li, "kayit-bag"),
      tetik: bul(li, "kayit-diger-ac"), on: diger.hepsi().find((e) => e.hasAttribute("data-onizle")), ogeler: diger.hepsi().filter((e) => sinif(e, "ck-acilir__oge")) };
  };
  return { D, kok, ul, uls, satir, kayit, api };
}

/* ---------- 1) satır ailesi ---------- */
for (const dil of ["tr", "en"]) {
  test(`igux6 #1 ${dil}: taslak satırı li.rw.kayit > .rw-i · .rw-b (h4.rw-t + p.rw-m) · .rw-a; başlık önce, describedby meta; listeler görünmez h2'nin altında (igux7: tarih grupları)`, () => {
    const r = ciz({ dil });
    /* igux7: her tarih grubu h3.gc-grup + ul.rows.gc-rows (aria-labelledby = grup başlığı) */
    assert.ok(r.uls.length >= 1);
    for (const u of r.uls) { assert.equal(u.className, "rows gc-rows"); const h = r.kok.children[r.kok.children.indexOf(u) - 1]; assert.equal(h.tagName, "H3"); assert.equal(u.getAttribute("aria-labelledby"), h.getAttribute("id")); }
    assert.equal(r.D["#h-taslak"].hidden, false, "satır varken bölüm başlığı (ekran okuyucu) var");
    assert.equal(r.ul.children.length, LISTE.length);
    for (const x of LISTE) {
      const s = r.satir(x.id);
      assert.equal(s.li.tagName, "LI"); assert.equal(s.li.className, "rw kayit");
      assert.deepEqual(s.li.children.map((e) => e.className), ["rw-i gc-tur", "rw-b", "rw-a eylemler", "kayit-onizle"]);
      assert.equal(s.ikon.tagName, "SPAN"); assert.equal(s.ikon.getAttribute("aria-hidden"), "true", "kutu dekoratif: tür metinde");
      assert.equal(s.ikon.children[0].tagName, "SVG"); assert.equal(s.ikon.children[0].getAttribute("class"), "ikon");
      assert.deepEqual(s.govde.children.map((e) => e.tagName), ["H4", "P"], "başlık önce, meta sonra (igux7: h3 tarih grubu altında h4)");
      assert.equal(s.h.className, "rw-t kayit-ad"); assert.equal(s.m.className, "rw-m kayit-ust"); assert.equal(s.m.getAttribute("id"), "km-" + x.id);
      const odak = s.bag || s.h;
      assert.equal(odak.getAttribute("aria-describedby"), "km-" + x.id, "başlık (bağlantı) metayı ayrıntı olarak okur");
      assert.equal(s.h.getAttribute("title"), s.h.textContent, "2 satırda kırpılan başlığın tamamı title'da");
      /* meta: tür · <time> · silinme süresi; yalnız textContent */
      const [tur, zaman] = s.m.children;
      assert.equal(tur.tagName, "SPAN"); assert.equal(zaman.tagName, "TIME");
      assert.match(zaman.getAttribute("datetime"), /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/); assert.ok(zaman.getAttribute("title").length > 6, "tam tarih ve saat title'da");
      /* eylem kutusu: igux4 iki kontrol */
      assert.deepEqual(s.ey.children.map((e) => e.className), ["btn btn-cizgi btn-kucuk kayit-kopyala", "ck-acilir kayit-diger"]);
      /* inceleme 1: Kopyala = kopyalama ikonu (≤360'ta tek başına) + ad; erişilebilir ad aria-label'da */
      const kb = s.ey.children[0];
      assert.deepEqual(kb.children.map((e) => e.tagName + ":" + (e.getAttribute("class") || e.className)), ["SVG:ikon", "SPAN:kayit-kopyala-ad"]);
      assert.equal(kb.textContent, dil === "en" ? "Copy" : "Kopyala");
      assert.equal(kb.getAttribute("aria-label"), (dil === "en" ? "Copy: " : "Kopyala: ") + s.h.textContent);
    }
    assert.equal(r.satir("9").m.children[0].textContent, "LinkedIn");
    /* igux8: meta tür adı tek sözlükten tam ad (raydaki adlar; padAd(x,true)) */
    assert.equal(r.satir("8").m.children[0].textContent, dil === "en" ? "Short video" : "Kısa video");
    assert.equal(r.satir("3").m.children[0].textContent, dil === "en" ? "Images & carousels" : "Görsel ve karusel");
    /* kayıt 2 saat önce (saat(2)); takvim günüyle sayıldığı için gece yarısından sonraki ilk 2 saatte 2 gün kalır (#3 ile aynı kabul) */
    assert.match(r.satir("9").m.children[2].textContent, dil === "en" ? /^Expires in [23] days$/ : /^Silinmesine [23] gün$/);
    assert.ok(!r.kok.hepsi().some((e) => sinif(e, "metin") || sinif(e, "kayit-ac") || e.tagName === "ARTICLE"), "eski satır içi gövde ve Tamamını göster yok");
  });
}
test("igux6 #1: .rw-i tür ikonu raydaki çizim; görselli video/karuselde ilk görsel kare 32 px kapak (yüklenemezse kalkar), yazı karesi kapak olmaz", () => {
  const r = ciz();
  const ikon = (id) => r.satir(id).ikon.children[0].children.map((c) => c.tagName + JSON.stringify(c.attrs)).join("");
  const ray = (k) => kesVar("var TIKON=").match(new RegExp(k + ":\\[\\[([^\\n]*?)\\]\\](,|\\})"));
  assert.ok(ray("linkedin") && ray("reels") && ray("gorsel") && ray("aivideo"));
  assert.match(ikon("9"), /PATH\{"d":"M8 10v7M8 7v\.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"\}/, "LinkedIn ray ikonu");
  assert.match(ikon("6"), /^RECT\{"x":"6","y":"2","width":"12","height":"20","rx":"3"\}PATH\{"d":"m10\.5 9 4 3-4 3z"\}$/, "Reels ray ikonu");
  /* ray ikonlarıyla birebir: H menüsündeki çizimler */
  for (const [href, k] of [["/video", "video"], ["/gorsel", "gorsel"], ["/blog", "blog"], ["/ai-video", "aivideo"]]) {
    const m = SAYFA.tr.match(new RegExp('href="' + href + '"[^>]*><svg[^>]*>(.*?)</svg>'));
    assert.ok(m, href);
    const say = (m[1].match(/<(rect|path|circle)/g) || []).length;
    assert.equal(say, new Function("return " + kesVar("var TIKON="))()[k].length, href + " parça sayısı");
    for (const [, v] of m[1].matchAll(/ d="([^"]+)"/g)) assert.ok(kesVar("var TIKON=").includes("d:'" + v + "'"), href + " " + v);
  }
  const k8 = r.satir("8").ikon.children;
  assert.equal(k8.length, 2); assert.equal(k8[1].tagName, "IMG"); assert.equal(k8[1].className, "gc-kapak");
  assert.equal(k8[1].getAttribute("src"), "https://images.pexels.com/photos/1/a.jpeg?w=200", "ilk görsel kare (yazı karesi atlanır)");
  assert.equal(k8[1].getAttribute("alt"), ""); assert.equal(k8[1].getAttribute("width"), "32"); assert.equal(k8[1].getAttribute("loading"), "lazy");
  k8[1].ates("error"); assert.equal(r.satir("8").ikon.children.length, 1, "yüklenemeyen kapak kalkar, ikon görünür");
  assert.equal(r.satir("3").ikon.children.length, 1, "yalnız yazı karesi: kapak yok");
  assert.equal(r.satir("9").ikon.children.length, 1);
  const tA = new Function(kes(HESAP, "function turAnahtar(") + "\nreturn turAnahtar;")();
  assert.deepEqual(["linkedin", "instagram:caption", "instagram:reels", "blog", "video:video", "video:carousel"].map((k) => { const [p, tur] = k.split(":"); return tA({ p, tur }); }),
    ["linkedin", "ig", "reels", "blog", "video", "gorsel"]);
});
test("igux6 #1 CSS: satır ailesi studyo.css'te (değişmez); geçmişe özgü ölçü, 2 satır başlık, ayraç okunmaz ve satır başında değil, ≤480 72 px düzeni", () => {
  for (const k of [".rows{", ".rw{", ".rw-t{", ".rw-m{", ".rw-a{"]) assert.ok(ST.includes(k), "studyo.css " + k);
  assert.equal(kural('body[data-sayfa="gecmis"] .st-icerik .gc-rows .rw-t'), "display:-webkit-box;margin:0;overflow:hidden;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;color:var(--ink);font:var(--t-14-o);letter-spacing:0;overflow-wrap:anywhere");
  assert.equal(kural('body[data-sayfa="gecmis"] .st-icerik .gc-rows .rw-m>:not(:last-child,.avp-etiket)::after'), 'content:"·";content:"·" / "";margin-inline:var(--s1);color:var(--ink3)');
  assert.ok(!/body\[data-sayfa="gecmis"\][^\n{]*\.(rw-m|kayit-ust|avp-ust)[^\n{]*::before\{content:"·"/.test(CSS), "geçmişte eski ::before ayraçları kalktı (satır '·' ile başlardı, okunurdu)");
  assert.ok(kural('body[data-sayfa="gecmis"] .st-icerik .gc-rows .rw-m>*').includes("white-space:nowrap"), "parça içinde kırılmaz: ayraç parçasıyla gider");
  assert.equal(kural('body[data-sayfa="gecmis"] .st-icerik .gc-tur'), "position:relative;display:inline-flex;flex:none;align-items:center;justify-content:center;width:var(--s7);height:var(--s7);overflow:hidden;border-radius:var(--ck-r);color:var(--ink2)");
  assert.equal(kural('body[data-sayfa="gecmis"] .st-icerik .gc-tur>.ikon'), "width:var(--s5);height:var(--s5)", "20 px ikon");
  assert.ok(CSS.includes('@media (max-width:480px){\n  body[data-sayfa="gecmis"] .st-icerik .gc-rows>.rw{grid-template-areas:"i t a" "i m m";row-gap:0;padding:var(--s1) var(--s3) var(--s-px3)}'));
  assert.ok(CSS.includes('  body[data-sayfa="gecmis"] .st-icerik .gc-rows>.rw>.rw-b{display:contents}'));
  const blok = CSS.slice(CSS.indexOf("/* igux6 (bul 1.1/1.4"), CSS.indexOf("/* igux3 (bul 4.2, ux 7.2)"));
  assert.ok(blok.length > 1000);
  /* oynat üçgeni (gc-oynat) Faz 8 kuralının taşınmış hâli: üçgen kenarları px kalır */
  const temiz = blok.replace(/1px solid/g, "").replace(/@media \([^)]*\)/g, "").split("\n").filter((l) => !/gc-oynat/.test(l)).join("\n");
  /* yığın sırası yalnız kit belirteciyle (Önizle alanı çevresi: --ck-z-geri, inceleme 8) */
  assert.doesNotMatch(temiz.replace(/z-index:var\(--ck-z-[\w-]+\)/g, ""), /#[0-9a-f]{3,6}\b|rgb|\d+px|z-index|!important/i, "yalnız belirteç");
});
for (const [dil, bas] of [["tr", "Stüdyo taslakları"], ["en", "Studio drafts"]]) {
  test(`igux6 #1 ${dil}: görünmez h2 "${bas}" listenin üstünde (h1 > h2 > h3); AI listesi de satır ailesi; iskelet yeni satır boyunda`, () => {
    const H = SAYFA[dil];
    assert.ok(H.includes(`<h2 class="ck-gizli" id="h-taslak">${bas}</h2>\n      <div class="kayitlar" id="kayitlar" aria-busy="true">`));
    assert.ok(H.indexOf('id="h-avp"') < H.indexOf('id="h-taslak"'), "AI Video projeleri h2 önce (sayfa sırası değişmedi)");
    assert.ok(H.includes('<ul class="rows gc-rows avp-liste" id="avp-liste"></ul>'));
    const isk = H.match(/<div class="kayit-iskelet" aria-hidden="true">.*?<\/div>/g) || [];
    assert.equal(isk.length, 5);
    assert.ok(isk.every((x) => x === isk[0]) && /kayit-iskelet__i.*kayit-iskelet__t.*kayit-iskelet__m.*kayit-iskelet__a/.test(isk[0]));
    assert.doesNotMatch(H, /\sstyle=/);
  });
}
test("igux6 #1: h-taslak yalnız satır varken ya da liste hatasında; AI Video süzgecinde gizli", () => {
  assert.equal(ciz({ liste: [] }).D["#h-taslak"].hidden, true, "satır yok: başlık gizli");
  assert.ok(kes(HESAP, "function avCiz(").includes("var ht=$('#h-taslak');if(ht&&yalniz)ht.hidden=true;"));
  assert.ok(kes(HESAP, "function listeHata(").includes("var ht=$('#h-taslak');if(ht)ht.hidden=false;"), "kart içi hata başlığın altında");
});
test("igux6 #1: AI satırı aynı aile — renk şeridi .rw-i'de AI ikonunun üstünde küçük kapak, meta goreTarih + <time>, Aç + Diğer .rw-a'da", () => {
  const c = kes(HESAP, "function avCiz(");
  assert.ok(c.includes("li=el('li','rw avp'),ic=el('span','rw-i gc-tur gc-av',null,{'aria-hidden':'true'}),sr=el('span','avp-serit gc-renk')"));
  assert.ok(c.includes("ic.appendChild(ikonYap(TIKON.aivideo));"));
  assert.ok(c.includes("hb=el('h3','rw-t avp-ad',null,{title:ad})") && c.includes("u=el('p','rw-m avp-ust',null,{id:uid})"));
  assert.ok(c.includes("u.appendChild(el('time',null,g.metin,{datetime:g.iso,title:g.tam}))"));
  assert.ok(c.includes("ey=el('div','rw-a avp-eylem')"));
  assert.ok(!/function avTarih\(/.test(HESAP), "eski mutlak tarih yardımcısı kalktı (göreli tarih her satırda aynı)");
  assert.equal(kural('body[data-sayfa="gecmis"] .st-icerik .gc-tur>:is(.gc-kapak,.avp-serit)'), "position:absolute;inset:0;box-sizing:border-box;width:100%;height:100%;border:1px solid var(--line);border-radius:inherit");
  /* AI satırında eylem kutusu konumsuz: "Aç" (pointer-events:none) tıklamayı satır bağlantısına geçirir */
  assert.ok(CSS.includes('body[data-sayfa="gecmis"] .st-icerik .gc-rows>.kayit>.rw-a{position:relative}'));
  assert.ok(!/\.gc-rows \.rw-a\{[^}]*position/.test(CSS));
});

/* ---------- 2) Önizle ---------- */
for (const dil of ["tr", "en"]) {
  test(`igux6 #2 ${dil}: Diğer › Önizle (ilk öğe; etiket değişir, aria-expanded yok) satırın altındaki alanı açar/kapatır; içerik ilk açılışta kurulur`, () => {
    const r = ciz({ dil }), s = r.satir("9");
    assert.equal(s.on.tagName, "BUTTON"); assert.equal(s.on.textContent, dil === "en" ? "Preview" : "Önizle");
    assert.equal(s.ogeler[0], s.on, "menünün ilk öğesi");
    /* inceleme 2: menü öğesi kapanınca ağaçta yok sayılır; aria-expanded + "Önizlemeyi kapat" çift sinyal olurdu */
    assert.equal(s.on.hasAttribute("aria-expanded"), false); assert.equal(s.on.hasAttribute("aria-controls"), false);
    assert.equal(s.onizle.getAttribute("id"), "kp-9"); assert.equal(s.onizle.getAttribute("role"), "region");
    assert.equal(s.onizle.getAttribute("aria-label"), (dil === "en" ? "Preview: " : "Önizleme: ") + "Kış kampanyası");
    assert.equal(s.onizle.hidden, true); assert.equal(s.onizle.children.length, 0, "kapalıyken boş (50 satırda DOM şişmez)");
    s.on.tikla();
    assert.equal(s.onizle.hidden, false); assert.equal(s.on.hasAttribute("aria-expanded"), false);
    assert.equal(s.on.textContent, dil === "en" ? "Close preview" : "Önizlemeyi kapat");
    assert.equal(E.odak, s.onizle, "odak alana (bölge adı okunur)");
    assert.equal(s.onizle.getAttribute("tabindex"), "-1");
    assert.deepEqual(s.onizle.children.map((e) => e.className), ["gc-ad", "gc-bilgi", "gc-govde", "btn btn-metin kayit-onizle-kapat"]);
    /* inceleme 1: en üstte tam başlık (satırda 2 satırda kırpılır; dokunmatikte title görünmez) */
    assert.equal(s.onizle.children[0].tagName, "P"); assert.equal(s.onizle.children[0].textContent, "Kış kampanyası");
    /* ton ve karakter sayısı önizlemede (satırda değil) */
    const bilgi = s.onizle.children[1].children.map((e) => e.textContent);
    assert.equal(bilgi.length, 2); assert.ok(bilgi[1].endsWith(dil === "en" ? " characters" : " karakter"));
    assert.ok(!s.m.textContent.includes("karakter") && !s.m.textContent.includes("Ton"), "meta satırında ton/karakter yok");
    /* ikinci tık kapatır; içerik yeniden kurulmaz */
    const ilk = s.onizle.children[2];
    s.on.tikla(); assert.equal(s.onizle.hidden, true); assert.equal(s.on.textContent, dil === "en" ? "Preview" : "Önizle");
    s.on.tikla(); assert.equal(s.onizle.children[2], ilk, "tembel kurulum bir kez");
    /* Önizlemeyi kapat düğmesi: kapatır, odak Diğer tetiğine */
    s.onizle.children[3].tikla(); assert.equal(s.onizle.hidden, true); assert.equal(E.odak, s.tetik);
  });
}
test("igux6 #2: gövde düz metin — boş satır paragraf ayırır, satır sonu korunur, '## Başlık' kalın satır, işaret soluk span'da seçilebilir (textContent); HTML yok", () => {
  const r = ciz(), s = r.satir("9");
  s.on.tikla();
  const g = s.onizle.children[2];
  /* inceleme 4: seçilen metin (kopyalama hatası) ham gövdeyle aynı — "## " kalır */
  assert.deepEqual(g.children.map((p) => [p.className, p.textContent]), [["gc-p gc-p--baslik", "## Kış geldi"], ["gc-p", "İlk satır\nikinci satır"], ["gc-p", "Son paragraf"]]);
  assert.equal(g.children[0].tagName, "P", "başlık p (belge başlık sırası bozulmaz: h1 > h2 > h3)");
  const [md, ad] = g.children[0].children;
  assert.equal(md.className, "gc-md"); assert.equal(md.textContent, "## "); assert.equal(md.getAttribute("aria-hidden"), "true", "işaret ekran okuyucuda okunmaz");
  assert.equal(ad.textContent, "Kış geldi");
  const yap = (m) => { const k = new E("div"); new Function("d", "el", kes(HESAP, "function govdeCiz(") + "\nreturn govdeCiz;")({}, (tag, c, txt) => { const e = new E(tag); e.className = c || ""; if (txt != null) e.textContent = txt; return e; })(k, m); return k.children.map((p) => [p.className, p.textContent]); };
  assert.deepEqual(yap("# Bir\n### Üç ###\nmetin"), [["gc-p gc-p--baslik", "# Bir"], ["gc-p gc-p--baslik", "### Üç ###"], ["gc-p", "metin"]]);
  const ad2 = (m) => { const k = new E("div"); new Function("d", "el", kes(HESAP, "function govdeCiz(") + "\nreturn govdeCiz;")({}, (tag, c, txt) => { const e = new E(tag); e.className = c || ""; if (txt != null) e.textContent = txt; return e; })(k, m); return k.children[0].children.map((e) => [e.className, e.textContent]); };
  assert.deepEqual(ad2("### Üç ###"), [["gc-md", "### "], ["", "Üç"], ["gc-md", " ###"]], "kapanış dizisi de soluk işaret");
  assert.deepEqual(ad2("## C#"), [["gc-md", "## "], ["", "C#"]], "boşluksuz # kapanış dizisi değil: başlığın parçası");
  assert.deepEqual(yap("#etiket değil\n####### yedi"), [["gc-p", "#etiket değil\n####### yedi"]], "boşluksuz # ve 7+ # başlık değil (hashtag korunur)");
  assert.deepEqual(yap("a\r\n\r\n\r\nb"), [["gc-p", "a"], ["gc-p", "b"]]);
  assert.deepEqual(yap("<b>x</b>"), [["gc-p", "<b>x</b>"]], "etiket metin olarak kalır");
  const js = F("govdeCiz", "onizleKur", "onizleAc");
  assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|\.style\b|outerHTML/);
});
test("igux6 #2: video/karuselde sahneler ve açıklama ayrı bloklar; görsel şeridi (seritCiz) önizlemede; Açıklamayı kopyala aynı ayrım", () => {
  const r = ciz(), s = r.satir("8");
  assert.equal(r.kayit.serit.length, 0, "satırda şerit yok");
  s.on.tikla();
  const g = s.onizle.children[2];
  assert.deepEqual(g.children.map((e) => e.className), ["gc-p", "gc-aciklama"]);
  assert.equal(g.children[0].textContent, "Sahne 1\nSahne 2");
  assert.equal(g.children[1].children[0].textContent, "Cumartesi gel, ilk kahve bizden.");
  assert.equal(r.kayit.serit.length, 1, "seritCiz önizlemede bir kez"); assert.equal(r.kayit.serit[0], LISTE[1].medya);
  assert.deepEqual(s.onizle.children.map((e) => e.className), ["gc-ad", "gc-bilgi", "gc-govde", "gc-serit", "btn btn-metin kayit-onizle-kapat"]);
});
test("igux6 #2: Esc ckOdak.aciklik ile — tetik Diğer düğmesi, kapat önizlemeyi kapatır, acikMi alanın durumu; kapanınca kayıt silinir", () => {
  const r = ciz(), s = r.satir("9");
  s.on.tikla();
  assert.equal(r.kayit.aciklik.length, 1);
  const k = r.kayit.aciklik[0];
  assert.equal(k.tetik, s.tetik, "Esc sonrası odak Diğer tetiğine (ust-hesap.js zinciri)"); assert.equal(k.panel, s.onizle);
  assert.equal(k.acikMi(), true);
  k.kapat();
  assert.equal(s.onizle.hidden, true); assert.equal(s.on.textContent, "Önizle");
  assert.equal(r.kayit.aciklik.length, 0, "kapanınca kayıt silinir (zincir şişmez)");
  s.on.tikla(); s.on.tikla(); s.on.tikla();
  assert.equal(r.kayit.aciklik.length, 1, "açık başına tek kayıt");
  s.li.isConnected = false; assert.equal(r.kayit.aciklik[0].acikMi(), false, "yeniden çizimde kopan satır açık sayılmaz");
});
test("igux6 #2: kopyalama hatasında Önizle açılır (kapalıysa) ve kopyalanacak blok seçilir; başarıda açılmaz", () => {
  const r = ciz(), s = r.satir("8");
  s.ey.children[0].tikla();
  assert.equal(s.onizle.hidden, true, "başarı: önizleme kapalı kalır");
  assert.equal(r.kayit.toast[0].metin, "Kopyalandı.");
  const k = kes(HESAP, "function kopyala(");
  assert.ok(k.includes("var p=onizleAc(a,true),m=p&&(okM&&$('.gc-aciklama',p)||$('.gc-govde',p));"));
  assert.ok(kes(HESAP, "function metinSec(").includes("r.selectNodeContents(m)"));
});
test("igux6 #2: Faz 11 kırpma istisnası, kisaOlc, resize ve fonts.ready dinleyicileri, Tamamını göster kalktı", () => {
  assert.ok(!/function kisaOlc\(|kisaOlc\(/.test(HESAP));
  assert.ok(!/addEventListener\('resize'/.test(kes(HESAP, "function gecmisKur(")));
  assert.ok(!/fonts\.ready/.test(kes(HESAP, "function gecmisKur(")));
  assert.ok(!/\.metin\.kisa|kayit-ac\b|\.kayit \.metin/.test(CSS), "C'de kırpma/Tamamını göster kuralı yok");
  assert.ok(!/"Tamamını göster"|"Kısalt"/.test(kesVar("var EN=")), "kullanılmayan EN anahtarları kalktı");
  assert.ok(!HESAP.includes("'Tamamını göster'"));
  assert.equal(EN["Önizle"], "Preview"); assert.equal(EN["Önizlemeyi kapat"], "Close preview"); assert.equal(EN["Önizleme: {k}"], "Preview: {k}");
  /* 1.4.12 kurulum ve bağlı hesaplarda sürer */
  assert.ok(CSS.includes('body:is([data-sayfa="gecmis"],[data-sayfa="kurulum"],[data-sayfa="baglantilar"]) .st-icerik{container:hs/inline-size}'));
});

test("igux6 inceleme 1/5/6/8 CSS: ≤360 Kopyala yalnız ikon + Aç gizli; önizlemede tam başlık ≤480; menü hover kit zemini; Aç ikincil + ok; alan çevresi bağlantıyı açmaz", () => {
  const m360 = CSS.slice(CSS.indexOf("@media (max-width:360px){"), CSS.indexOf("@media (max-width:360px) and (pointer:coarse){"));
  for (const k of ['.kayit-kopyala{width:var(--s-px36);min-width:var(--s-px36);padding:0;justify-content:center}', '.kayit-kopyala>.ikon{display:block}',
    '.kayit-kopyala>.kayit-kopyala-ad{display:none}', '.avp-eylem>.avp-ac{display:none}']) assert.ok(m360.includes('body[data-sayfa="gecmis"] .st-icerik ' + k), k);
  assert.equal(kural('body[data-sayfa="gecmis"] .st-icerik .kayit-kopyala>.ikon'), "display:none", "genişte metin düğmesi");
  assert.ok(CSS.includes('@media (max-width:360px) and (pointer:coarse){\nbody[data-sayfa="gecmis"] .st-icerik .kayit-kopyala{width:var(--dokunma);min-width:var(--dokunma);min-height:var(--dokunma)}'), "dokunmatikte 44 px");
  assert.equal(kural('body[data-sayfa="gecmis"] .st-icerik .gc-ad'), "display:none;margin:0;color:var(--ink);font:var(--t-14-o);overflow-wrap:anywhere");
  assert.ok(CSS.includes('  body[data-sayfa="gecmis"] .st-icerik .gc-ad{display:block}'), "≤480 görünür");
  assert.equal(kural('body[data-sayfa="gecmis"] .st-icerik .gc-md'), "color:var(--ink3);font-weight:var(--ck-fw-normal)");
  assert.match(CSS, /@media \(hover:hover\) and \(pointer:fine\)\{\n[^@]*body\[data-sayfa="gecmis"\] \.st-icerik :is\(\.kayit-diger,\.avp-diger\) \.ck-acilir__oge:hover\{background:var\(--ck-hover-raised\)\}/);
  assert.equal(kural('body[data-sayfa="gecmis"] .st-icerik .avp-eylem>.avp-ac'), "gap:var(--s0);padding-inline-end:var(--s1);color:var(--ink2)");
  assert.ok(HESAP.includes("ai.appendChild(ikonYap(TIKON.ac))"));
  assert.ok(kural('body[data-sayfa="gecmis"] .st-icerik .kayit-onizle').startsWith("position:relative;isolation:isolate;"));
  assert.ok(kural('body[data-sayfa="gecmis"] .st-icerik .kayit-onizle::before').startsWith('content:"";position:absolute;z-index:var(--ck-z-geri);inset:'));
});

/* ---------- 3) Bugün silinecek ---------- */
/* igux9: "Bugün silinecek" yerine kesin an ("Bugün 15:19’da silinir" / "Yarın …"); işaret yalnız bugün silinecekte. Saate bağlı olmamak için
   beklenen etiket satırın tarihinden aynı kuralla hesaplanır (kesin değerler smc-gecmis-igux9'da sabit saatle) */
test("igux6 #3 (igux9): yalnız bugün silinecek data-sil-bugun alır; CSS --warn + --t-13-o, forced-colors'ta CanvasText", () => {
  const r = ciz();
  const s8 = r.satir("8").m.children[2], s9 = r.satir("9").m.children[2];
  const bugun8 = new Date(Date.parse(LISTE.find((x) => x.id === "8").tarih.replace(" ", "T") + "Z") + 72 * 36e5).toDateString() === new Date().toDateString();
  assert.match(s8.textContent, bugun8 ? /^Bugün \d\d:\d\d’(da|de|ta|te) silinir$/ : /^Yarın \d\d:\d\d’(da|de|ta|te) silinir$/); assert.equal(s8.hasAttribute("data-sil-bugun"), bugun8);
  assert.equal(s8.tagName, "TIME");
  assert.match(s9.textContent, /^Silinmesine [23] gün$/); assert.ok(!s9.hasAttribute("data-sil-bugun"));
  assert.ok(!r.satir("7").m.children[2].hasAttribute("data-sil-bugun"));
  assert.match(ciz({ dil: "en" }).satir("8").m.children[2].textContent, bugun8 ? /^Expires today at \d\d:\d\d$/ : /^Expires tomorrow at \d\d:\d\d$/);
  assert.equal(kural('body[data-sayfa="gecmis"] .st-icerik .gc-rows .rw-m>[data-sil-bugun]'), "color:var(--warn);font:var(--t-13-o)");
  assert.match(CSS, /@media \(forced-colors:active\)\{\n[^@]*  body\[data-sayfa="gecmis"\] \.st-icerik \.gc-rows \.rw-m>\[data-sil-bugun\]\{color:CanvasText\}/);
  /* ÖRNEK modunda silinme süresi yazılmaz (eski kural) */
  assert.equal(ciz({ ornek: true }).satir("8").m.children.length, 2);
});

/* ---------- 4) konusuz düzenleme ---------- */
for (const dil of ["tr", "en"]) {
  test(`igux6 #4 ${dil}: konusuz refine satırı "Düzenlenmiş taslak · {işlem}"; bilinmeyen işlemde yalnız ad; işlemsiz konusuz "Başlıksız taslak"`, () => {
    const r = ciz({ dil });
    const ad = (id) => r.satir(id).h.textContent;
    if (dil === "tr") {
      assert.equal(ad("7"), "Düzenlenmiş taslak · Kısaltıldı"); assert.equal(ad("6"), "Düzenlenmiş taslak · Ton değişti");
      assert.equal(ad("5"), "Düzenlenmiş taslak"); assert.equal(ad("4"), "Başlıksız taslak"); assert.equal(ad("9"), "Kış kampanyası");
    } else {
      assert.equal(ad("7"), "Edited draft · Shortened"); assert.equal(ad("6"), "Edited draft · Tone changed");
      assert.equal(ad("5"), "Edited draft"); assert.equal(ad("4"), "Untitled draft");
    }
    assert.equal(r.satir("7").tetik.getAttribute("aria-label"), (dil === "en" ? "More actions: Edited draft · Shortened" : "Diğer işlemler: Düzenlenmiş taslak · Kısaltıldı"));
    assert.ok(!r.satir("7").ogeler.some((o) => /Benzerini|similar/.test(o.textContent)), "konusuz: Benzerini üret yok (igux4 kuralı)");
  });
}
test("igux6 #4: taslakCevir meta.op'u taşır (yalnız dize); OP_AD sunucunun OPS listesiyle eş; Uzatıldı EN", () => {
  const cev = new Function("medyaDuz", "medyaYerel", kes(HESAP, "function taslakCevir(") + "\nreturn taslakCevir;")(() => null, () => null);
  assert.equal(cev({ id: 1, platform: "linkedin", topic: "", body: "x", meta: { kind: "li", op: "lengthen" } }).op, "lengthen");
  assert.equal(cev({ id: 1, platform: "linkedin", topic: "", body: "x", meta: { op: 5 } }).op, "");
  assert.equal(cev({ id: 1, platform: "linkedin", topic: "", body: "x" }).op, "");
  assert.deepEqual(Object.keys(new Function("return " + kesVar("var OP_AD="))()), ["shorten", "lengthen", "tone"]);
  assert.equal(EN["Uzatıldı"], "Lengthened"); assert.equal(EN["Düzenlenmiş taslak"], "Edited draft");
  const ad = new Function("t", "OP_AD", kes(HESAP, "function taslakAd(") + "\nreturn taslakAd;")((s) => s, { shorten: "Kısaltıldı" });
  assert.equal(ad({ konu: "", op: "__proto__" }), "Düzenlenmiş taslak", "yalnız kendi anahtarı (prototip zinciri okunmaz)");
});

/* ---------- 5) forced-colors ---------- */
test("igux6 #5: forced-colors'ta AI kapağı (renk şeridi) gizli, ikon görünür; Önizle alanı çerçeveli", () => {
  const fc = CSS.slice(CSS.indexOf("@media (forced-colors:active){\n  body[data-sayfa=\"gecmis\"] .st-icerik .gc-tur>.gc-renk"));
  assert.ok(fc.startsWith('@media (forced-colors:active){\n  body[data-sayfa="gecmis"] .st-icerik .gc-tur>.gc-renk{display:none}'));
  assert.ok(fc.slice(0, 400).includes('body[data-sayfa="gecmis"] .st-icerik .kayit-onizle{border:1px solid CanvasText}'));
  assert.ok(HESAP.includes("sr=el('span','avp-serit gc-renk')"));
});

/* ---------- kapsam, ?v ---------- */
test("igux6: yeni fonksiyonlarda Viral bayrağı, kilitliMi, fiyat/ödeme, satır içi stil ya da HTML dizesi yok; saklama cümleleri aynen", () => {
  const js = F("gecmisCiz", "taslakMeta", "satirIkon", "turAnahtar", "kapakSrc", "govdeCiz", "onizleKur", "onizleAc", "taslakAd");
  assert.doesNotMatch(js, /viral|kilitliMi|fiyat|ödeme|iyzico|smcHak|innerHTML|insertAdjacentHTML|\.style\b|hak-cip/i);
  for (const [k, v] of [["Stüdyo taslakları 3 gün saklanır, sonra silinir.", "Studio drafts are kept for 3 days, then deleted."], ["Bugün {s} silinir", "Expires today at {s}"], ["Silinmesine {n} gün", "Expires in {n} days"]]) assert.equal(EN[k], v, k);
  assert.ok(SAYFA.tr.includes('<span class="saklama" id="gc-saklama">Stüdyo taslakları 3 gün saklanır.</span>'));
});
for (const [d, H] of Object.entries(SAYFA)) {
  test(`igux6 ?v ${d} (igux11 artırdı): smc-hesap.js f80, smc-hesap.css f55; eski sürüm yok`, () => {
    assert.ok(H.includes('<script src="/assets/smc-hesap.js?v=f121" defer></script>'));
    assert.ok(H.includes('<link rel="stylesheet" href="/assets/smc-hesap.css?v=f75">'));
    assert.doesNotMatch(H, /smc-hesap\.js\?v=(f6[6-9]|f7[01])"|smc-hesap\.css\?v=(f4[7-9]|f5[012])"/);
  });
}
