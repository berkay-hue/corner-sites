// node --test src/studyo-byux12a.test.mjs — 27.12 Blog yazısı byux12a (byux YOL "Koşullu fazlar" byux12a, §4 B7 onayı 27.12): Blog kompakt kipe
// katılır (ORTAK kabuk). Yalnız istemci: studyo-kabuk.js, studyo-blog.js, studyo-blog.css, blog.html + en/blog.html; sunucu, istem, kredi,
// DUVAR/HATA/hak/fiyat/yasal metinleri değişmez. byux12b (brif metni + adım şeridi) ayrı fazdır.
// K1  VK'ye blog eklenir: body[data-studyo=blog] (TR + EN); Otomatik blog data-studyo taşımaz (kabuk yüklemez, SB kuralları ona değmez).
// K2  Özet şeridi (brif): bölge adı "Yazı özeti" / "Post brief"; çipleri sayfa verebilir (cfg.brifCip); Blog vermediği sürece yalnız konu
//     (Video çipleri "Süre/Oran" blogda yanlış ad olurdu). Video ve Görsel çipleri aynen.
// A3-2 (Z) üretim sürerken form kilitli: cfg.yukAcik veren sayfada formun öbür çocukları inert + .ck-kilitli; çekmece başlığı, gönder bandı
//     (Turnstile burada) ve KVKK açık. Blog: Görselli istendiyse görsel seçimi açık (Görselsiz'e dönüş yolu); yuk bitince yalnız bu işin
//     inert'leri geri alınır. cfg.yukAcik vermeyen sayfalar aynen.
// O1  İlk üretimde (tam → kompakt) odak formdaysa özetteki "Konu ve ayarlar"a geçer (gövdeye düşmez); yalnız Blog (Video/Görsel aynen).
// T   Turnstile canlı: kapalı çekmece visibility:hidden (display:none değil); etkileşimli doğrulamada çekmece açılır (VK artık blog'u kapsar).
// C   CSS (studyo-blog.css): kompakt kurallar body[data-studyo=blog] + .bl-sayfa altında; .bo-* yok; !important yok; ≤860 alttan sayfa;
//     çekmecede gönder bandı alta yapışık; tam kipteki ≤768 bant kuralı yalnız tam kipte; azaltılmış harekette geçiş yok.
// ?v  studyo-kabuk.js f62 (20 sayfa), studyo-blog.js f36 (TR + EN), studyo-blog.css f44 (4 sayfa); eski sürüm yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const SITE = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, SITE), "utf8");
const K = oku("assets/studyo-kabuk.js"), BJ = oku("assets/studyo-blog.js"), SB = oku("assets/studyo-blog.css");
const TR = oku("blog.html"), EN = oku("en/blog.html");

function kes(src, bas) {
  const i = src.indexOf("\n" + bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  const re = /\n(?=function |var |\/\*)/g;
  re.lastIndex = i + 1;
  const m = re.exec(src);
  return src.slice(i + 1, m ? m.index : src.length);
}

/* ---- küçük sahte DOM (studyo-kvux2 oge deseni + matches) ---- */
function oge(tag, id, cls) {
  const o = {
    tagName: String(tag).toUpperCase(), id: id || "", hidden: false, children: [], attrs: {}, _t: "", parentNode: null, dinle: {}, odak: [],
    classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); } },
    set className(v) { this.classList._s = new Set(String(v).split(/\s+/).filter(Boolean)); }, get className() { return [...this.classList._s].join(" "); },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }, hasAttribute(k) { return k in this.attrs; }, removeAttribute(k) { delete this.attrs[k]; },
    addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); },
    appendChild(c) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); this.children.push(c); c.parentNode = this; return c; },
    insertBefore(c, ref) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); c.parentNode = this; return c; },
    get firstChild() { return this.children[0] || null; },
    get nextSibling() { const p = this.parentNode; return p ? p.children[p.children.indexOf(this) + 1] || null : null; },
    contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; },
    matches(s) { return s.startsWith("#") ? o.id === s.slice(1) : s.startsWith(".") ? o.classList.contains(s.slice(1)) : o.tagName === s.toUpperCase(); },
    querySelector(sel) { const ara = (x) => { for (const y of x.children) { if (y.matches(sel)) return y; const r = ara(y); if (r) return r; } return null; }; return ara(o); },
    get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); }, set textContent(v) { this._t = String(v); this.children = []; },
    focus(x) { o.odak.push(x || null); },
  };
  if (cls) o.className = cls;
  return o;
}

/* ---------- K1: VK + body[data-studyo=blog] ---------- */
test("K1 VK blog'u kapsar (VB); Blog TR + EN body[data-studyo=blog]; Otomatik blog ve öbür sayfalar data-studyo almaz", () => {
  assert.ok(K.includes("var SM=d.body&&d.body.getAttribute('data-studyo'),VB=SM==='blog',VK=SM==='video'||SM==='gorsel'||VB,VG=SM==='gorsel',"));
  for (const h of [TR, EN]) { assert.equal((h.match(/<body\b[^>]*>/g) || []).length, 1); assert.ok(h.includes('<body data-studyo="blog" data-masa="blog">'), "tas2-blog: sahne + panel yüzeyi data-masa ile açılır"); }
  for (const p of ["blog-otomatik.html", "en/blog-autopilot.html"]) assert.doesNotMatch(oku(p), /<body[^>]*data-studyo/, p);
  for (const p of ["index.html", "en/index.html", "instagram-aciklama-uretici.html", "reels-kanca-uretici.html", "seo-analizi.html", "yayin-kuyrugu.html"]) assert.doesNotMatch(oku(p), /<body[^>]*data-studyo=/, p);
  assert.ok(oku("gorsel.html").includes('<body data-studyo="gorsel">') && oku("video.html").includes('<body data-studyo="video">'), "Görsel/Video aynen");
  // Blog sayfasında Turnstile kutusu gönder bandının içinde (kilitte açık kalan YUK_ACIK .st-gonder onu kapsar)
  for (const h of [TR, EN]) assert.match(h, /<div class="st-gonder">[\s\S]*?<div id="turnstile"><\/div>[\s\S]*?<\/div>/);
});

/* ---------- K2: brif adı + çip kancası ---------- */
function brifKurOrtam({ vb = false, vg = false, en = false }) {
  const govde = oge("body"), iz = oge("div", "", "st-izgara"), kap = oge("main"), form = oge("form", "form"), konu = oge("textarea", "konu");
  kap.appendChild(iz); govde.appendChild(kap); kap.appendChild(form);
  const d = { body: govde, createTextNode: (t) => { const n = oge("#text"); n._t = String(t); return n; }, addEventListener() {} };
  const ctx = {
    VK: true, VB: vb, VG: vg, form, konu, d, root: { style: { setProperty() {} } }, brifEl: null, cek: { acik: false }, T: (tr, e) => (en ? e : tr), window: { addEventListener() {} },
    $: (s) => (s === ".st-izgara" ? iz : null), el: (t, c, i) => { const e = oge(t); if (c) e.className = c; if (i != null) e.textContent = i; return e; },
    brifYaz() {}, cekKapat() {}, formAc() {}, uret() {}, geriYut() {}, D: {},
  };
  vm.createContext(ctx);
  vm.runInContext(kes(K, "function brifKur(") + "\nthis.f=brifKur;this.b=function(){return brifEl};", ctx);
  ctx.f();
  return ctx.b();
}
test("K2 brif bölge adı: Blog 'Yazı özeti' / 'Post brief'; Görsel 'Karusel özeti', Video 'Video özeti' aynen; tetik ve başlık 'Konu ve ayarlar'", () => {
  assert.equal(brifKurOrtam({ vb: true }).getAttribute("aria-label"), "Yazı özeti");
  assert.equal(brifKurOrtam({ vb: true, en: true }).getAttribute("aria-label"), "Post brief");
  assert.equal(brifKurOrtam({ vg: true }).getAttribute("aria-label"), "Karusel özeti");
  assert.equal(brifKurOrtam({}).getAttribute("aria-label"), "Video özeti");
  assert.equal(brifKurOrtam({ vb: true, en: true }).getAttribute("aria-label"), "Post brief");
  assert.ok(K.includes("var du=el('button','btn btn-cizgi st-brif-d',T('Konu ve ayarlar','Topic & settings'))"));
});

function cipOrtam({ vb = true, vg = false, cfg = null, view = "sonuc" }) {
  const ids = {}; ["#brif-konu", "#brif-cip", "#brif-degisti", "#brif-kota", "#brif-mesgul", "#brif-yeniden", "#brif-duzenle"].forEach((s) => { ids[s] = oge("p", s.slice(1)); });
  const ctx = { T: (tr) => tr, D: { view, kartVar: view !== "yuk", son: { q: { topic: "B2B SaaS rehberi", length: "medium" } }, sonGovde: { topic: "B2B SaaS rehberi", length: "medium" }, hakHata: "", mesgul: false },
    VB: vb, VG: vg, cfg, Array, String, brifEl: {}, KILIT_SOZ: {}, kilitNeden: () => "",
    $: (s) => ids[s] || null, el: (t, c, i) => { const e = oge(t); if (c) e.className = c; if (i != null) e.textContent = i; return e; }, d: { createTextNode: (t) => { const n = oge("#text"); n._t = String(t); return n; } },
    konuDeger: () => "B2B SaaS rehberi", secili: () => "", brifEtiket: (ad) => (ad === "length" ? "Orta" : ""), kurguOzet: () => null, gorselOzet: () => "", gorselDegisti: () => false, tekBicim: () => false, brifAd() {}, kotaBaslik: () => "" };
  vm.createContext(ctx);
  vm.runInContext([kes(K, "function brifCipAl("), kes(K, "function brifYaz0(")].join("\n") + "\nthis.f=brifYaz0;", ctx);
  ctx.f();
  return { konu: ids["#brif-konu"].textContent, cip: ids["#brif-cip"].children.map((li) => li.textContent) };
}
test("K2 çipler: Blog kanca vermezse yalnız konu (Video'nun 'Süre: Orta'sı yok); cfg.brifCip verirse onun listesi (yuk bayrağıyla); kanca hata atarsa boş; Video aynen", () => {
  assert.deepEqual(cipOrtam({}), { konu: "B2B SaaS rehberi", cip: [] });
  let arg = null;
  const cfg = { brifCip: (q, yuk) => { arg = [q && q.length, yuk]; return [["Uzunluk", "Orta"], ["Görsel", ["Görselsiz", "Görselsiz, yalnız metin"]], ["Ton", ""]]; } };
  assert.deepEqual(cipOrtam({ cfg }).cip, ["Uzunluk: Orta", "Görsel: Görselsiz, yalnız metinGörselsiz"], "boş değerli çip çizilmez; [görünen, okunan] biçimi kabuktaki gibi");
  assert.deepEqual(arg, ["medium", false]);
  cipOrtam({ cfg, view: "yuk" }); assert.deepEqual(arg, ["medium", true], "üretim sürerken istek + yuk:true");
  assert.deepEqual(cipOrtam({ cfg: { brifCip: () => { throw new Error("x"); } } }).cip, [], "kanca hatası özet şeridini bozmaz");
  assert.deepEqual(cipOrtam({ cfg: { brifCip: () => "x" } }).cip, [], "dizi olmayan dönüş yok sayılır");
  // Video (VB false, kanca yok): eski çipler
  assert.deepEqual(cipOrtam({ vb: false }).cip, ["Süre: Orta"], "Video: Süre çipi aynen (Oran ve Görsel boşsa çizilmez)");
  // kaynak: kanca yalnız cfg verirse; Blog'da kanca yoksa []
  assert.ok(K.includes("(cfg&&typeof cfg.brifCip==='function'?brifCipAl(q,yuk):VB?[]:VG?["));
  assert.ok(BJ.includes("  brifCip:brifCip,"), "byux12b'den beri Blog çiplerini verir (studyo-byux12b.test.mjs)");
});

/* ---------- A3-2: üretimde form kilidi ---------- */
function yukOrtam({ yukAcik, yukNot, onceInert = [] } = {}) {
  const form = oge("form", "form");
  const c = [oge("div", "", "st-cek-bas"), oge("div", "", "st-alan"), oge("div", "", "st-alan"), oge("fieldset", "", "cipler"), oge("fieldset", "gorsel-secim", "cipler st-gorsel"),
    oge("details", "", "st-acilir"), oge("details", "stil-acilir", "st-acilir"), oge("div", "ses-satir", "ses-satir"), oge("div", "", "sr"), oge("p", "", "st-kvkk"), oge("div", "", "st-gonder")];
  c.forEach((x) => form.appendChild(x));
  onceInert.forEach((i) => c[i].setAttribute("inert", ""));
  const cfg = yukAcik === undefined ? {} : { yukAcik };
  if (yukNot) cfg.yukNot = yukNot;
  const ctx = { form, cfg, D: { view: "bos" }, Array, String, $: (s, k) => (k || form).querySelector(s), el: (t, c, i) => { const e = oge(t); if (c) e.className = c; if (i != null) e.textContent = i; return e; } };
  vm.createContext(ctx);
  vm.runInContext(kes(K, "var YUK_ACIK=") + kes(K, "function yukNotYaz(") + kes(K, "function formYuk(") + "\nthis.f=formYuk;", ctx);
  const ad = (x) => x.id || x.className.split(" ")[0];
  const inert = () => c.filter((x) => x.hasAttribute("inert")).map(ad);
  const git = (v) => { ctx.D.view = v; ctx.f(); return inert(); };
  return { form, c, ctx, git, inert };
}
test("A3-2 Blog, Görselli istendi: yuk'ta konu/anahtar/uzunluk/sektör-ton/örnek/marka sesi inert + .ck-kilitli; görsel seçimi, çekmece başlığı, gönder bandı, KVKK açık; çıkınca geri", () => {
  let istGorsel = true;
  const o = yukOrtam({ yukAcik: () => (istGorsel ? ["#gorsel-secim"] : []) });
  assert.deepEqual(o.git("yuk"), ["st-alan", "st-alan", "cipler", "st-acilir", "stil-acilir", "ses-satir", "sr"]);
  assert.ok(o.form.classList.contains("ck-kilitli"), "kit kilitli kalıbı: .ck-kilitli > [inert] soluk");
  assert.ok(!o.form.hasAttribute("inert"), "formun kendisine dokunulmaz (kapalı çekmecenin inert'i kipYaz'ın)");
  assert.deepEqual(o.git("yuk"), ["st-alan", "st-alan", "cipler", "st-acilir", "stil-acilir", "ses-satir", "sr"], "ikinci çağrı aynı (çift kayıt yok)");
  for (const v of ["sonuc", "hata", "bos", "duvar"]) {
    const p = yukOrtam({ yukAcik: () => ["#gorsel-secim"] }); p.git("yuk");
    assert.deepEqual(p.git(v), [], v + ": kilit kalkar"); assert.ok(!p.form.classList.contains("ck-kilitli"), v);
  }
  // Görselsiz istendi: dönülecek yol yok, görsel seçimi de kilitli
  istGorsel = false;
  const g = yukOrtam({ yukAcik: () => (istGorsel ? ["#gorsel-secim"] : []) });
  assert.deepEqual(g.git("yuk"), ["st-alan", "st-alan", "cipler", "gorsel-secim", "st-acilir", "stil-acilir", "ses-satir", "sr"]);
});
test("A3-2 kenarlar: cfg.yukAcik yoksa hiçbir şey olmaz (Video, Görsel, LinkedIn…); dizi de olur; işlev hata atarsa yalnız sabit açıklar; önceden inert olana dokunulmaz", () => {
  const y = yukOrtam(); assert.deepEqual(y.git("yuk"), []); assert.ok(!y.form.classList.contains("ck-kilitli"));
  const a = yukOrtam({ yukAcik: ["#gorsel-secim"] }); assert.ok(!a.git("yuk").includes("gorsel-secim"));
  const h = yukOrtam({ yukAcik: () => { throw new Error("x"); } }); assert.ok(h.git("yuk").includes("gorsel-secim"));
  assert.ok(!h.inert().includes("st-gonder") && !h.inert().includes("st-cek-bas") && !h.inert().includes("st-kvkk"));
  // başkasının inert'i (ör. duvar) kalır; sınıf başkasınınsa kaldırılmaz
  const b = yukOrtam({ yukAcik: [], onceInert: [1] }); b.form.classList.add("ck-kilitli");
  b.git("yuk"); b.git("sonuc");
  assert.deepEqual(b.inert(), ["st-alan"], "önceden inert olan çocuk açılmaz");
  assert.ok(b.form.classList.contains("ck-kilitli"), "sınıf bu işin değilse kalır");
  assert.ok(K.includes("var YUK_ACIK=['.st-cek-bas','.st-gonder','.st-kvkk','#yuk-not'],yukNotEl=null;"));
  // yukNot vermeyen sayfada not öğesi hiç eklenmez
  const n = yukOrtam({ yukAcik: [] }); n.git("yuk"); assert.ok(!n.form.children.some((x) => x.id === "yuk-not"));
});
test("A3-2 sıra: goster kipYaz → formYuk → formDuvar (yuk → duvar geçişinde önce kilit kalkar, sonra duvar kilidi); Blog yukAcik istGorsel'e bağlı", () => {
  assert.ok(kes(K, "function goster(").includes("uretEtiket();uretEsitle();hakYaz();kipYaz();formYuk();formDuvar();"));
  assert.ok(BJ.includes("yukAcik:function(){return istGorsel?['#gorsel-secim']:[]},"));
  // Görselsiz'e dönüş yolu (kur() degis) aynen: yazılırken seçilen Görselsiz bu taslakta aramayı durdurur
  assert.ok(BJ.includes("if(t!=='yok')return;") && BJ.includes("istGorsel=false;bekleyenGorselsiz();"));
  // istGorsel govde'de (üretim başında, goster('yuk')'tan önce) yazılır
  assert.ok(BJ.indexOf("govde:function(q){istGorsel=!!(secim&&secim.tercih&&secim.tercih()==='stok');") > 0);
  assert.ok(K.indexOf("if(cfg.govde)cfg.govde(q);") < K.indexOf("goster('yuk',false)"));
});

/* ---------- inceleme #1: kilidin nedeni görünür (cfg.yukNot → #yuk-not) ---------- */
test("İnceleme #1 yuk'ta çekmece başlığının hemen altında açık kalan neden satırı (.not#yuk-not); yuk bitince boş ve gizli; ikinci yuk'ta aynı öğe yeniden yazılır", () => {
  let istGorsel = true;
  const o = yukOrtam({ yukAcik: () => (istGorsel ? ["#gorsel-secim"] : []), yukNot: () => "NEDEN" + (istGorsel ? " +G" : "") });
  o.git("yuk");
  const not = o.form.children[1];
  assert.equal(not.id, "yuk-not"); assert.ok(not.classList.contains("not")); assert.equal(not.textContent, "NEDEN +G"); assert.equal(not.hidden, false);
  assert.ok(!not.hasAttribute("inert"), "neden satırı kilitlenmez (ekran okuyucu da okur)");
  assert.equal(o.form.children[0].className, "st-cek-bas");
  o.git("sonuc"); assert.equal(not.hidden, true); assert.equal(not.textContent, "");
  istGorsel = false; o.git("yuk");
  assert.equal(o.form.children.filter((x) => x.id === "yuk-not").length, 1, "tek öğe"); assert.equal(not.textContent, "NEDEN"); assert.equal(not.hidden, false);
  // kanca hata atarsa ya da boş dönerse satır yok
  const h = yukOrtam({ yukAcik: [], yukNot: () => { throw new Error("x"); } }); h.git("yuk"); assert.ok(!h.form.children.some((x) => x.id === "yuk-not"));
});
test("İnceleme #1 Blog metni: TR 'sen', EN; Görselli istendiyse açık kalan seçimin işi yazılır; hak/fiyat sözcüğü yok", () => {
  const m = BJ.slice(BJ.indexOf("yukNot:function(){"), BJ.indexOf("/* Faz 13: Rakip Radarı"));
  assert.ok(m.includes("T('Yazın hazırlanıyor; konu ve ayarları bitince ya da Vazgeç’ten sonra değiştirebilirsin.','Your post is being written; you can change the topic and settings when it’s done or after you cancel.')"));
  assert.ok(m.includes("(istGorsel?' '+T('Görsel seçimi açık: Görselsiz’e geçersen bu yazıya görsel aranmaz.','The image choice stays open: switch to No images and we won’t search images for this post.'):'')"));
  assert.doesNotMatch(m, /hak|credit|plan|fiyat|price/i);
  for (const h of [TR, EN]) assert.match(h, /<p class="not" id="form-not"/, ".not sınıfı sayfada zaten var");
  assert.ok(SB.includes("body[data-studyo=blog] .bl-sayfa form.st-yaz>.st-cek-bas+.not{margin:var(--s3) 0 0}"));
  assert.ok(SB.includes(".bl-sayfa form.st-yaz>.st-cek-bas+.st-alan,body[data-studyo=blog] .bl-sayfa form.st-yaz>.st-cek-bas+.not+.st-alan{border-top:0}"), "gizli notta da konu alanının üst çizgisi çıkmaz");
});

test("İnceleme #1 'Konu ve ayarlar' kilit sürerken çekmeceyi baştan açar (neden satırı yapışkan başlığın arkasında kalmaz); neden satırı yoksa (Video/Görsel) kaydırmaya dokunulmaz", () => {
  const f = kes(K, "function formAc(");
  assert.ok(f.includes("if(yukNotEl&&!yukNotEl.hidden&&odak&&odak.id==='cek-baslik')form.scrollTop=0;"));
  assert.ok(f.indexOf("cekAc(tetik);") < f.indexOf("form.scrollTop=0") && f.indexOf("form.scrollTop=0") < f.indexOf("odak.focus("));
});

/* ---------- inceleme #2: Görselsiz → Görselli dönüşü geri alınır ---------- */
function degisOrtam({ mesgul = true, view = "yuk", ist = false, bek = { ts: 1, topic: "x", ist: false, kw: "" } } = {}) {
  let depo = bek ? JSON.stringify(bek) : null, degis = null;
  const ctx = {
    S: { D: { mesgul, view }, gorselSecim: (_e, o) => { degis = o.degis; return {}; }, depo: (k, v) => { if (v === undefined) return depo; depo = v; } },
    $: () => null, T: (a) => a, JSON, istGorsel: ist, BEK: "studyo-bekleyen-blog", g: { is: 0, harciyor: false }, secim: null,
    alanKur() {}, kwSayac() {}, kopyaKur() {}, indirKur() {}, kotaOrnek() {}, bekleyenYokla() {}, setTimeout() {}, d: { addEventListener() {} },
    mdTam() {}, htmlTam() {}, gorselTik() {}, vidEtiket() {}, mp4Yap() {}, digerOdak() {}, alanOdak() {}, not() {}, kaydet() {}, gNot() {},
    adimKur() {}, brifTazele() {}, gSay: () => 0, st: {}, /* byux12b: kur adım şeridini kurar, seçim değişince özet yenilenir */
    mdKur() {}, /* byux13: kur Markdown sekmesini ve alanını kurar */
  };
  vm.createContext(ctx);
  vm.runInContext([kes(BJ, "function bekleyenGorselsiz("), kes(BJ, "function kur(")].join("\n") + "\nkur();this.ist=function(){return istGorsel};", ctx);
  return { degis, ist: () => ctx.ist(), bek: () => depo && JSON.parse(depo) };
}
test("İnceleme #2 yazı yazılırken Görselsiz → Görselli geri alınır (istGorsel + bekleyen kaydı); taslak geldikten sonra ya da meşgul değilken seçim yalnız sonrakini etkiler", () => {
  const a = degisOrtam({ ist: true, bek: { ts: 1, topic: "x", ist: true, kw: "" } });
  a.degis("yok"); assert.equal(a.ist(), false); assert.equal(a.bek().ist, false);
  a.degis("stok"); assert.equal(a.ist(), true, "dönüş geri alındı: taslak gelince arama başlar (goster g.ist)"); assert.equal(a.bek().ist, true);
  assert.deepEqual(Object.keys(a.bek()), ["ts", "topic", "ist", "kw"], "kayıt biçimi aynen");
  const b = degisOrtam({ mesgul: false, view: "sonuc" }); b.degis("stok"); assert.equal(b.ist(), false, "sonuç ekranında eski davranış"); assert.equal(b.bek().ist, false);
  const c = degisOrtam({ bek: null }); c.degis("stok"); assert.equal(c.ist(), true); assert.equal(c.bek(), null, "kayıt yoksa yazılmaz");
  assert.ok(BJ.includes("if(t==='stok'){if(S.D&&S.D.mesgul&&S.D.view==='yuk'&&!istGorsel){istGorsel=true;bekleyenGorselsiz(true);brifTazele()}return}"));
});

/* ---------- inceleme #3: kayıp odak Blog kompaktta "Konu ve ayarlar"a ---------- */
test("İnceleme #3 goster: odak kaybında kompaktta adaylar [başlık, #brif-duzenle, konu] (Blog; dalga2b ile Video/Görsel de: konu kapalı çekmecede inert); tam kip ve öteki sayfalar [başlık, konu]", () => {
  const g = kes(K, "function goster(");
  assert.ok(g.includes("if((odak||gizlenen)&&O&&O.odakKayip&&O.odakKayip())O.odakVer([h,VK&&kip==='kompakt'&&$('#brif-duzenle'),konu].filter(Boolean));"));
  const aday = (VK, kip, h) => [h, VK && kip === "kompakt" && "BD", "KONU"].filter(Boolean);
  assert.deepEqual(aday(true, "kompakt", undefined), ["BD", "KONU"], "hata → Yeniden dene (yuk): h1'e değil Konu ve ayarlar'a");
  assert.deepEqual(aday(false, "kompakt", undefined), ["KONU"]); assert.deepEqual(aday(true, "tam", "#hata-baslik"), ["#hata-baslik", "KONU"]);
});

/* ---------- inceleme #4–5: yazdırma + dar ekranda konu ---------- */
test("İnceleme #4 yazdırmada özet şeridi yok; #5 ≤860'ta konu en çok iki satır sarar (A8), geniş ekranda tek satır aynen", () => {
  assert.match(SB, /@media print\{\s*body\[data-studyo=blog\]\[data-kip=kompakt\] \.bl-sayfa>\.st-brif\{display:none\}\s*\}/);
  assert.ok(SB.indexOf("@media print{\n  body[data-studyo=blog][data-kip=kompakt] .bl-sayfa>.st-brif{display:none}") > SB.indexOf("body[data-studyo=blog][data-kip=kompakt] .bl-sayfa>.st-brif{display:block;"), "sonra gelir (özgüllük eşit)");
  assert.match(SB, /@media \(max-width:860px\)\{\s*body\[data-studyo=blog\] \.bl-sayfa \.st-brif-konu\{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;white-space:normal;overflow-wrap:anywhere;text-wrap:pretty\}/);
  assert.ok(SB.includes("body[data-studyo=blog] .bl-sayfa .st-brif-konu{flex:0 1 auto;min-width:0;max-width:100%;margin:0;overflow:hidden;color:var(--ink);font:var(--w-600) var(--ck-fs-13)/var(--ck-lh-13) var(--govde);white-space:nowrap;text-overflow:ellipsis}"));
});

/* ---------- O1: kompakta geçişte odak ---------- */
function kipOrtam({ vb, once = "tam", odakFormda = true, view = "yuk" }) {
  const form = oge("form", "form"), uret = oge("button", "uret"), dis = oge("button", "dis"), bd = oge("button", "brif-duzenle"), govde = oge("body");
  form.appendChild(uret);
  const d = { body: govde, activeElement: odakFormda ? uret : dis };
  let kaydir = 0;
  const ctx = { VK: true, VB: vb, form, d, D: { view, kartVar: false }, kip: once, kipGor: "bos", cek: { acik: false }, cekKapat() {}, brifYaz() {}, $: (s) => (s === "#brif-duzenle" ? bd : null), window: { scrollTo() { kaydir++; } } };
  vm.createContext(ctx);
  vm.runInContext(kes(K, "function kipYaz(") + "\nthis.f=kipYaz;", ctx);
  ctx.f();
  return { bd, form, govde, kaydir: () => kaydir };
}
test("O1 Blog: ilk üretimde (tam → kompakt) odak formdaysa 'Konu ve ayarlar'a geçer (preventScroll); dışarıdaysa, geri gelen sonuçta dokunulmaz (dalga2b: Video ve Görsel'de de aynı)", () => {
  const b = kipOrtam({ vb: true });
  assert.equal(JSON.stringify(b.bd.odak), '[{"preventScroll":true}]'); assert.ok(b.form.hasAttribute("inert")); assert.equal(b.govde.getAttribute("data-kip"), "kompakt"); assert.equal(b.kaydir(), 1);
  assert.deepEqual(kipOrtam({ vb: true, odakFormda: false }).bd.odak.length, 0, "odak formda değilse (ör. örnek çipi, brif) dokunulmaz");
  assert.deepEqual(kipOrtam({ vb: true, once: "" }).bd.odak.length, 0, "sayfa açılışında geri gelen sonuç (ilk kip) odak taşımaz");
  assert.equal(JSON.stringify(kipOrtam({ vb: false }).bd.odak), '[{"preventScroll":true}]', "dalga2b: Video/Görsel'de odak gövdeye düşmez");
  assert.deepEqual(kipOrtam({ vb: true, once: "kompakt", view: "yuk" }).bd.odak.length, 0, "kompakt → kompakt (Yeniden üret) odak brifte kalır");
});

/* ---------- T: Turnstile ---------- */
test("T Turnstile canlı: etkileşimli doğrulama kompaktta çekmeceyi açar (VK blog'u kapsar); kapalı çekmece visibility:hidden, display:none değil", () => {
  assert.ok(K.includes("'before-interactive-callback':function(){if(VK&&kip==='kompakt'&&!cek.acik){cekAc();cek.ts=true;"));
  const kural = (SB.match(/body\[data-studyo=blog\]\[data-kip=kompakt\] \.bl-sayfa form\.st-yaz\{[^}]*\}/) || [""])[0];
  assert.match(kural, /position:fixed/); assert.match(kural, /visibility:hidden/); assert.match(kural, /transform:translateX\(100%\)/);
  assert.doesNotMatch(kural, /display:none/);
  assert.match(SB, /body\[data-studyo=blog\]\[data-kip=kompakt\]\[data-cekmece=acik\] \.bl-sayfa form\.st-yaz\{transform:none;visibility:visible;/);
  // form ya da #turnstile kompaktta display:none almaz
  for (const m of SB.matchAll(/([^{}]+)\{[^}]*display:none[^}]*\}/g)) assert.ok(!/form\.st-yaz\s*$|#turnstile|\.st-gonder\s*$/.test(m[1].trim()), m[1]);
});

/* ---------- C: CSS ---------- */
const BLOK = (() => { const i = SB.indexOf("/* --- byux12a (B7): kompakt kip."), j = SB.indexOf("/* --- byux12b (A4-4)"); assert.ok(i > 0 && j > i); return SB.slice(i, j); })(); /* byux12b'nin adım şeridi kendi testinde */
test("C kapsam: byux12a kuralları body[data-studyo=blog] ve .bl-sayfa'ya bağlı (perde, gövde kaydırması ve kaydırma payı :has(.bl-sayfa)); .bo-* ve !important yok; Otomatik blog bölümü değişmedi", () => {
  const yorumsuz = BLOK.replace(/\/\*[\s\S]*?\*\//g, "");
  let n = 0;
  for (const m of yorumsuz.matchAll(/(^|\})([^{}@]+)\{/g)) {
    const sec = m[2].trim(); if (!sec) continue; n++;
    for (const s of sec.split(/,(?![^(]*\))/)) {
      assert.ok(/\.bl-sayfa|\.bl-|\.st-cek-bas\+\.st-alan/.test(s), "Blog yazısı kapsamı: " + s);
      if (!/^\.bl-sayfa form\.st-yaz>\.st-cek-bas\+\.st-alan$/.test(s.trim())) assert.match(s, /body\[data-studyo=blog\]/, "yalnız Blog yazısı (data-studyo): " + s);
    }
    assert.ok(!sec.includes(".bo-"), sec);
  }
  assert.ok(n >= 30, "kural sayısı " + n);
  assert.ok(!/!important/.test(yorumsuz));
});
test("C düzen: kompaktta tek sütun, başlık yapışkan değil, özet yapışkan (üst çubuğun altında); ≤860 alttan sayfa; çekmecede bant alta yapışık; örnek çipleri gizli; perde; azaltılmış hareket; forced-colors", () => {
  assert.ok(BLOK.includes("body[data-studyo=blog][data-kip=kompakt] .bl-sayfa .st-izgara{grid-template-columns:minmax(0,1fr);min-height:0}"));
  assert.ok(BLOK.includes("body[data-studyo=blog][data-kip=kompakt] .bl-sayfa>.st-bas{position:static;height:auto}"));
  assert.match(BLOK, /body\[data-studyo=blog\]\[data-kip=kompakt\] \.bl-sayfa>\.st-brif\{display:block;position:sticky;top:var\(--st-ust\);z-index:var\(--ck-z-yapiskan\)/);
  assert.ok(BLOK.includes("body[data-studyo=blog] .bl-sayfa .st-brif,body[data-studyo=blog] .bl-sayfa .st-cek-bas,body[data-studyo=blog]:has(.bl-sayfa)>.st-cek-perde{display:none}"), "tam kipte özet, başlık, perde gizli");
  assert.match(BLOK, /@media \(max-width:860px\)\{\s*body\[data-studyo=blog\]\[data-kip=kompakt\] \.bl-sayfa form\.st-yaz\{top:auto;left:0;width:100%;max-height:88vh;max-height:88dvh;[^}]*transform:translateY\(100%\)\}/);
  assert.match(BLOK, /body\[data-studyo=blog\]\[data-kip=kompakt\] \.bl-sayfa \.st-gonder\{position:sticky;bottom:0;/);
  assert.ok(BLOK.includes("body[data-studyo=blog][data-kip=kompakt] .bl-sayfa .bl-ornek-cip{display:none}"));
  assert.match(BLOK, /\[data-cekmece=acik\]:has\(\.bl-sayfa\)>\.st-cek-perde\{display:block;position:fixed;inset:0;z-index:var\(--ck-z-side\);background:var\(--renk-perde-45\)\}/);
  assert.match(BLOK, /@media \(prefers-reduced-motion:reduce\)\{[^}]*\{transition:none\}/);
  assert.match(BLOK, /@media \(forced-colors:active\)\{\s*body\[data-studyo=blog\] \.bl-sayfa \.st-brif-c\{border:1px solid CanvasText\}/);
  assert.match(BLOK, /html:has\(>body\[data-studyo=blog\]\[data-kip=kompakt\] main\.bl-sayfa\)\{scroll-padding-top:calc\(var\(--st-ust,48px\) \+ var\(--brif-h,0px\) \+ var\(--s3\)\)\}/);
  // çekmece başlığı formun ilk çocuğu: konu alanının üst çizgisi tam kipte de yok
  assert.ok(BLOK.includes(".bl-sayfa form.st-yaz>.st-cek-bas+.st-alan,body[data-studyo=blog] .bl-sayfa form.st-yaz>.st-cek-bas+.not+.st-alan{border-top:0}"));
  // ≤768 tam kip bandı ve kaydırma payı kompaktta uygulanmaz (bant çekmecede)
  assert.ok(SB.includes("  body:not([data-kip=kompakt]) .bl-sayfa:not(:has(.st-onizle:is([data-gorunum=\"hata\"],[data-gorunum=\"duvar\"]))) form.st-yaz:not(:has(#st-kota-uyari:not([hidden]),textarea:not(#konu):focus)) .st-gonder{position:sticky;bottom:calc(var(--alt-bar)"));
  assert.ok(SB.includes("#st-kota-uyari:not([hidden]),>body[data-kip=kompakt])){scroll-padding-bottom:"));
  // ücretli eylemde sayfa amberi yok (bedel çipi çizgili; dolgu yalnız panel.js tek birincili)
  assert.match(BLOK, /\.st-brif-bedel\{[^}]*background:transparent/);
  assert.doesNotMatch(BLOK, /--accent\)|#ffb71b|255,\s*183/i);
});

/* ---------- metinler aynen ---------- */
test("metinler: brif düğmeleri ve çekmece başlığı kabuktaki adla; DUVAR/HATA/hak metinlerine yeni metin eklenmedi; satır içi stil / HTML dizesi yok", () => {
  for (const s of ["T('Yeniden üret','Regenerate')", "T('1 hak','1 credit')", "T('Kapat','Close')", "T('Yazı özeti','Post brief')"]) assert.ok(K.includes(s), s);
  const yeni = kes(K, "function formYuk(") + kes(K, "function kipYaz(");
  assert.ok(!/innerHTML|\.style\.|style=/.test(yeni));
  assert.ok(!/T\('/.test(kes(K, "function formYuk(") + kes(K, "function yukNotYaz(")), "kabuk kilide kendi metnini eklemez; neden metni sayfanın (cfg.yukNot)");
  assert.ok(!/innerHTML|\.style\.|style=/.test(kes(K, "function yukNotYaz(")));
});

/* ---------- ?v ---------- */
function htmlGez(dir, l = []) { for (const f of readdirSync(dir)) { const p = new URL(f, dir); if (statSync(p).isDirectory()) { if (!/^(assets|kit|fonts|img)$/.test(f)) htmlGez(new URL(f + "/", dir), l); } else if (f.endsWith(".html")) l.push([p.pathname, readFileSync(p, "utf8")]); } return l; }
test("?v: studyo-kabuk.js f62 (20 sayfa), studyo-blog.js f38 (Blog TR + EN), studyo-blog.css f49 (Blog + Otomatik blog TR + EN); eski sürüm hiçbir HTML'de yok", () => {
  const H = htmlGez(SITE);
  const say = (re) => H.filter(([, h]) => re.test(h)).length;
  assert.equal(say(/\/assets\/studyo-kabuk\.js\?v=f82"/), 20);
  assert.equal(say(/\/assets\/studyo-kabuk\.js\?v=(?!f82")/), 0);
  assert.equal(say(/\/assets\/studyo-blog\.js\?v=f44"/), 2);
  assert.equal(say(/\/assets\/studyo-blog\.js\?v=(?!f44")/), 0);
  assert.equal(say(/\/assets\/studyo-blog\.css\?v=f58"/), 4);
  assert.equal(say(/\/assets\/studyo-blog\.css\?v=(?!f58")/), 0);
  for (const h of [TR, EN]) { assert.ok(h.includes('<script src="/assets/studyo-blog.js?v=f44" defer></script>')); assert.ok(h.includes('<link rel="stylesheet" href="/assets/studyo-blog.css?v=f58">')); }
});
