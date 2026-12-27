// node --test src/studyo-byux11.test.mjs — 26.12 Blog yazısı byux11 (byux YOL §1 byux11): ORTAK sunucu, slug uyumu.
// a) Sunucu cms-providers.js slugify: 80 sınırı aynı, sınırı aşan slug sözcük sınırında kesilir (tek sözcükse sert kesim); 90+ karakterlik TR başlık
//    sözcük ortasında kesilmez. Eski yazılar: kayıtlı slug (eski algoritma, ≤ 80) sağlayıcıların yeniden slugify'ında (80/100/190/200) değişmez.
// b) İstemci studyo-blog.js slug(): 20 başlıklık ortak tabloda (+ 400 rastgele başlık) sunucuyla bayt bayt aynı; boş başlıkta önizleme 'yazi' (sunucu), dosya adı 'blog-taslagi'.
// c) Köprü: studyo-blog-yayin.js seçili sitenin host(base_url)'unu S.blogKopru.alanAdi'ye yazar, önizleme "host › blog › slug" olur; site yoksa / liste
//    hazır değilse / Web sitesi kapalıysa örnek alan adı (TR alanadin.com, EN yourdomain.com). Eski eşle (alanAdiYenile yok / alanAdi yok) hatasız.
// d) ?v: studyo-blog.js f17, studyo-blog-yayin.js f6 (byux2 f4/f5 ile çakışmasın) (TR + EN, eski yok); /gen/* istemi ve push sözleşmesi değişmedi (cms.js slugify(title) aynı).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { slugify } from "./cms-providers.js";

const SITE = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, SITE), "utf8");
const H = oku("blog.html"), HE = oku("en/blog.html");
const B = oku("assets/studyo-blog.js"), Y = oku("assets/studyo-blog-yayin.js");
const CP = readFileSync(new URL("./cms-providers.js", import.meta.url), "utf8"), WC = readFileSync(new URL("./cms.js", import.meta.url), "utf8");
const bekle = (ms = 0) => new Promise((r) => setTimeout(r, ms));

/* ---------- küçük sahte DOM: basit seçiciler (etiket, #id, .sınıf, [öz], [öz="d"]) + boşlukla soy ---------- */
function bilesik(s) {
  const m = { etiket: null, id: null, sinif: [], oz: [] };
  const re = /([a-zA-Z][\w-]*)|#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/g;
  let x; while ((x = re.exec(s))) { if (x[1]) m.etiket = x[1].toUpperCase(); else if (x[2]) m.id = x[2]; else if (x[3]) m.sinif.push(x[3]); else m.oz.push([x[4], x[5]]); }
  return m;
}
function uyar(e, m) {
  if (e.tagName === "#TEXT") return false;
  if (m.etiket && e.tagName !== m.etiket) return false;
  if (m.id && e.id !== m.id) return false;
  for (const c of m.sinif) if (!e.sinifVar(c)) return false;
  for (const [k, v] of m.oz) { const a = e.getAttribute(k); if (a == null || (v != null && a !== v)) return false; }
  return true;
}
class E {
  constructor(tag, doc) { this.tagName = String(tag).toUpperCase(); this.doc = doc; this.className = ""; this.cocuk = []; this.attrs = {}; this.hidden = false; this.parentNode = null; this.dinle = {}; this._t = ""; this.id = ""; this.value = ""; this.checked = false; this.style = { setProperty() {} }; }
  get textContent() { return this._t + this.cocuk.map((c) => c.textContent).join(""); }
  set textContent(v) { this._t = String(v == null ? "" : v); this.cocuk.forEach((c) => { c.parentNode = null; }); this.cocuk = []; }
  get firstChild() { return this.cocuk[0] || null; }
  get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return x === this.doc.body; }
  get classList() { const e = this; return { add: (k) => { if (!e.sinifVar(k)) e.className = (e.className + " " + k).trim(); }, remove: (k) => { e.className = e.className.split(/\s+/).filter((x) => x !== k).join(" "); }, toggle: (k, v) => { (v ?? !e.sinifVar(k)) ? e.classList.add(k) : e.classList.remove(k); }, contains: (k) => e.sinifVar(k) }; }
  sinifVar(k) { return String(this.className).split(/\s+/).includes(k); }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.cocuk.push(c); return c; }
  insertBefore(c, ref) { if (!ref) return this.appendChild(c); if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.cocuk.splice(this.cocuk.indexOf(ref), 0, c); return c; }
  removeChild(c) { this.cocuk = this.cocuk.filter((x) => x !== c); c.parentNode = null; return c; }
  get nextSibling() { const p = this.parentNode; if (!p) return null; return p.cocuk[p.cocuk.indexOf(this) + 1] || null; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "id") this.id = String(v); }
  getAttribute(k) { if (k === "id") return this.id || null; if (k === "class") return this.className; return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return this.getAttribute(k) != null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  dispatchEvent(ev) { const o = { type: ev.type, target: this, preventDefault() {} }; (this.dinle[ev.type] || []).forEach((f) => f(o)); return true; }
  click() { this.dispatchEvent({ type: "click" }); }
  focus() { this.doc.activeElement = this; }
  contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; }
  closest(sel) { const m = bilesik(sel); for (let x = this; x && x.tagName; x = x.parentNode) if (uyar(x, m)) return x; return null; }
  hepsi() { return this.cocuk.flatMap((c) => [c, ...c.hepsi()]); }
  querySelectorAll(sel) {
    const parca = sel.trim().split(/\s+/).map(bilesik);
    return this.hepsi().filter((e) => {
      if (!uyar(e, parca[parca.length - 1])) return false;
      let i = parca.length - 2;
      for (let x = e.parentNode; x && i >= 0 && x !== this.parentNode; x = x.parentNode) if (x.tagName && uyar(x, parca[i])) i--;
      return i < 0;
    });
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}
function belge(en) {
  const doc = { activeElement: null };
  doc.body = new E("body", doc);
  doc.documentElement = new E("html", doc); doc.documentElement.setAttribute("lang", en ? "en" : "tr");
  doc.createElement = (t) => new E(t, doc);
  doc.createElementNS = (_ns, t) => new E(t, doc);
  doc.createTextNode = (t) => { const x = new E("#text", doc); x._t = String(t); return x; };
  doc.getElementById = (id) => doc.body.querySelector("#" + id);
  doc.querySelector = (s) => doc.body.querySelector(s);
  doc.querySelectorAll = (s) => doc.body.querySelectorAll(s);
  doc.addEventListener = () => {}; doc.removeEventListener = () => {};
  return doc;
}
const yap = (doc) => (tag, cls, metin) => { const e = new E(tag, doc); if (cls) e.className = cls; if (metin != null) e.textContent = metin; return e; };
/* "etiket#id.sınıf" kısa yazımıyla ağaç */
function ekle(doc, ana, tanim, cocuklar = []) {
  const m = /^(\w+)(?:#([\w-]+))?((?:\.[\w-]+)*)$/.exec(tanim);
  const e = new E(m[1], doc); if (m[2]) e.id = m[2]; if (m[3]) e.className = m[3].slice(1).replace(/\./g, " ");
  ana.appendChild(e); cocuklar.forEach((c) => (typeof c === "string" ? ekle(doc, e, c) : ekle(doc, e, c[0], c[1]))); return e;
}

/* ---------- ortak tablo (20 başlık) ---------- */
const TABLO = [
  "Şirketler İçin Güçlü Öneriler: Çağ!",
  "B2B SaaS’ta müşteri kaybını azaltmanın 7 yolu",
  "E-dönüşüm rehberi: KOBİ finans ekipleri için e-fatura, e-arşiv ve e-defter geçişinin tüm adımları",
  "B2B SaaS şirketlerinde müşteri kaybını azaltmak için uygulanabilir yedi yöntem ve örnekler",
  "Küçük işletmeler için LinkedIn içerik takvimi: haftalık plan, örnek gönderiler ve ölçüm yöntemleri",
  "7 ways to reduce churn in B2B SaaS",
  "How to build a B2B content strategy that sales teams actually use, with templates and real examples",
  "İSTANBUL’DA KAFE AÇMAK: MALİYETLER, İZİNLER VE İLK 90 GÜN",
  "Iğdır ve Ilgaz’da ısı yalıtımı: ışık, ıslak hacim ve ılık sular",
  "Kâr marjı, hâlâ ve millî üretim: âşık olunan ürün nasıl satılır?",
  "Café, naïve façade & résumé tips — Ñandú edition",
  "Straße und Größe: Übersicht für Ärzte",
  "2026’da e-ticaret: %40 büyüme, 3 kanal, 1 strateji",
  "Yapay zekâ (YZ) ile içerik üretimi — artılar/eksiler; neyi, ne zaman?",
  "🚀 Büyüme hackleri 🚀 ve gerçekler",
  "   Boşluklu   başlık   ---   tireli   ",
  "Muhasebeciler için dijital dönüşüm: e-fatura e-arşiv e-defter e-irsaliye e-müstahsil e-serbest meslek makbuzu",
  "Pazarlamaotomasyonuyazılımlarıkarşılaştırmasıvekapsamlıseçimrehberibirarada2026yılıiçingüncellenmişsürüm",
  "Satış ekipleri için CRM seçimi: Pipedrive, HubSpot, Salesforce ve Zoho karşılaştırması (2026)",
  "Neden müşteri deneyimi önemli? Ölçümden iyileştirmeye adım adım uygulanabilir bir yol haritası hazırlamak",
];
/* eski sunucu algoritması (byux11 öncesi): 80'de sözcük ortasından keser — yalnız "eski slug değişmez" kanıtı için */
function eskiSlug(s, max = 80) {
  const TR = { ı: "i", İ: "i", ş: "s", Ş: "s", ğ: "g", Ğ: "g", ü: "u", Ü: "u", ö: "o", Ö: "o", ç: "c", Ç: "c" };
  const t = String(s ?? "").replace(/[ıİşŞğĞüÜöÖçÇ]/g, (c) => TR[c]).normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return t.slice(0, max).replace(/-+$/g, "") || "yazi";
}
const tam = (s) => slugify(s, 100000);

/* ---------- a) sunucu ---------- */
test("a1) slugify: 80 sınırı, sözcük sınırında kesim; 90+ karakterlik TR başlık sözcük ortasında kesilmez", () => {
  const b = "E-dönüşüm rehberi: KOBİ finans ekipleri için e-fatura, e-arşiv ve e-defter geçişinin tüm adımları";
  assert.ok(Array.from(b).length >= 90);
  assert.equal(slugify(b), "e-donusum-rehberi-kobi-finans-ekipleri-icin-e-fatura-e-arsiv-ve-e-defter");
  assert.equal(eskiSlug(b), "e-donusum-rehberi-kobi-finans-ekipleri-icin-e-fatura-e-arsiv-ve-e-defter-gecisin", "eski: sözcük ortası");
  for (const t of TABLO) {
    const s = slugify(t), f = tam(t);
    assert.ok(s.length <= 80, t);
    assert.ok(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s), t + " → " + s);
    if (f.length <= 80) assert.equal(s, f, t + ": sığan slug aynen");
    else if (f.slice(0, 81).includes("-")) assert.ok(f.startsWith(s) && f[s.length] === "-", t + ": sözcük sınırı → " + s);
  }
  /* tek sözcük sınırı aşıyorsa sert kesim (80); sınır tam tirede ise ilk 80 */
  assert.equal(slugify("a".repeat(120)), "a".repeat(80));
  assert.equal(slugify("b".repeat(80) + " cc"), "b".repeat(80));
  assert.equal(slugify("x".repeat(79) + " yy"), "x".repeat(79));
  assert.equal(slugify("ab cd", 4), "ab");
  assert.equal(slugify("!!!"), "yazi"); assert.equal(slugify(""), "yazi"); assert.equal(slugify(null), "yazi");
  assert.equal(slugify("Şirketler İçin Güçlü Öneriler: Çağ!"), "sirketler-icin-guclu-oneriler-cag", "mevcut test aynı");
});

test("a2) eski yazıların slug'ı değişmez: kayıtlı eski slug sağlayıcıların sınırlarında (80/100/190/200) yeniden slugify'da aynı kalır", () => {
  for (const t of TABLO) {
    const eski = eskiSlug(t);
    for (const max of [80, 100, 190, 200]) assert.equal(slugify(eski, max), eski, t + " @" + max);
  }
  /* sağlayıcılar post.slug'ı (kayıtlı) önce kullanır; sınırlar değişmedi */
  for (const s of ['slugify(post.slug || post.title, 190)', 'slugify(post.slug, 190)', 'slugify(post.slug || post.title, 100)', 'slugify(post.slug || post.title, 80)', 'slugify(post.slug || post.title, 200)'])
    assert.ok(CP.includes(s), s);
  /* push sözleşmesi aynı: slug yalnız yeni satırda/başlık düzenlemesinde title'dan üretilir, Otomatik blog p.slug'ı korur */
  /* inceleme 7: sayı değil biçim; her title kaynaklı üretim aynı çağrı (slugify(title) || null), başka biçim yok */
  const cagri = WC.match(/slugify\(title[^)]*\)[^,;\n]*/g) || [];
  assert.ok(cagri.length > 0 && cagri.every((c) => c.startsWith("slugify(title) || null")), JSON.stringify(cagri));
  assert.ok(WC.includes("slug: p.slug || slugify(p.title)"));
  /* CPU: sabit zamanlı dize işlemi; döngü/sorgu yok */
  const f = CP.slice(CP.indexOf("function slugKes("), CP.indexOf("}", CP.indexOf("function slugKes(")) + 1);
  assert.ok(f && !/for\s*\(|while\s*\(|DB\./.test(f), f);
});

/* ---------- b) istemci slug() ---------- */
function istemciSlug() {
  const bas = B.indexOf("var SLUG_TR="), son = B.indexOf("\n}\n", B.indexOf("function slug(s,yedek){")) + 3;
  assert.ok(bas > 0 && son > bas, "slug() bulunamadı");
  const ctx = { String }; vm.createContext(ctx); vm.runInContext(B.slice(bas, son), ctx); return ctx.slug;
}
test("b1) ortak tablo: 20 başlıkta istemci slug() = sunucu slugify() (80 sınırı, sözcük sınırı); boşta önizleme 'yazi', dosya adı 'blog-taslagi'", () => {
  const slug = istemciSlug();
  assert.equal(TABLO.length, 20);
  const fark = TABLO.filter((t) => slug(t, "yazi") !== slugify(t)).map((t) => [t, slug(t, "yazi"), slugify(t)]);
  assert.deepEqual(fark, []);
  for (const t of TABLO) assert.equal(slug(t), slugify(t), t + ": dosya adı da aynı slug");
  assert.ok(TABLO.some((t) => tam(t).length > 80) && TABLO.some((t) => tam(t).length <= 80), "tabloda hem kesilen hem sığan başlık var");
  assert.equal(slug("!!!", "yazi"), "yazi"); assert.equal(slug("!!!"), "blog-taslagi"); assert.equal(slug(""), "blog-taslagi");
  /* tablo dışı: sabit tohumlu 400 rastgele başlık (TR/aksanlı/büyük harf/rakam/noktalama/emoji, 0–160 karakter) da aynı */
  const H = Array.from("aAbBcçÇdeEfgğĞhıIiİjklmnoöÖpqrsşŞtuüÜvwxyzâÂîûéÉñßÅæ0123456789 -–—’'.,:;!?()%&/🚀ﬁ½");
  let r = 11; const rnd = (n) => { r = (r * 1103515245 + 12345) % 2147483648; return r % n; };
  for (let i = 0; i < 400; i++) { let t = ""; const n = rnd(161); for (let j = 0; j < n; j++) t += H[rnd(H.length)]; assert.equal(slug(t, "yazi"), slugify(t), JSON.stringify(t)); }
  assert.ok(!/x\.length>60|slice\(0,61\)/.test(B), "eski 60 sınırı kalmadı");
});

/* ---------- c) köprü: önizleme adresi ---------- */
function yanit(status, data) { return Promise.resolve({ ok: status < 400, status, text: async () => JSON.stringify(data) }); }
const ST = (o = {}) => ({ id: 1, platform: "wordpress", provider: "wordpress", label: "Kuzey TR", base_url: "https://blog.kuzey.com/yazilar", state: "aktif", lang: "tr", ...o });
const TASLAK = (o = {}) => ({ drafts: [{ angle: "blog", title: "E-dönüşüm rehberi: KOBİ finans ekipleri için e-fatura, e-arşiv ve e-defter geçişinin tüm adımları", meta: "Kısa bir rehber.", text: "## Giriş\n\nMetin.", ...o }], draft_ids: [9] });
const SLUG90 = "e-donusum-rehberi-kobi-finans-ekipleri-icin-e-fatura-e-arsiv-ve-e-defter";
/* B + Y aynı bağlamda (sayfadaki sıra): B köprüyü kurar, Y kartı .bl-sayfa .bl-ana içine ekler */
async function kur({ en = false, cms = () => [200, { ok: true, providers: [{ id: "wordpress", name: "WordPress" }], sites: [ST(), ST({ id: 2, base_url: "https://kuzey.com.tr", label: "Kuzey 2" })], posts: [] }], yOlmasin = false, kopruEk = null } = {}) {
  const doc = belge(en), el = yap(doc), b = doc.body;
  const meta = ekle(doc, b, "meta"); meta.setAttribute("name", "api-base"); meta.setAttribute("content", "https://api.test");
  ekle(doc, b, "button#uret", ["span"]); ekle(doc, b, "textarea#konu"); ekle(doc, b, "p#aktarim-not.not").hidden = true;
  ekle(doc, b, "div.bl-sayfa", [["div.st-sonuc", [["p#bl-bilgi.bl-bilgi"], ["div.bl-ana", [["article.bl-okur", ["div#bl-makale.bl-makale"]], ["div.bl-dok", [
    "p#cubuk-not.st-cubuk-not.not", ["div.st-arac", [["button#bl-kopya-md", ["span"]], ["button#bl-kopya-html", ["span"]], ["button#bl-indir", ["span"]], ["button#bl-video", ["span"]]]]]]]],
  ["aside.bl-yan", ["p#bl-snip-baslik", "p#bl-snip-meta", "span#bl-snip-url", "i#bl-snip-harf",
    ["div#bl-olc-baslik.bl-olc", [["div.bl-olc-ust", ["span", "span.bl-olc-sayi"]], ["div.bl-cubuk", ["span"]], "p.bl-olc-durum"]],
    ["div#bl-olc-meta.bl-olc", [["div.bl-olc-ust", ["span", "span.bl-olc-sayi"]], ["div.bl-cubuk", ["span"]], "p.bl-olc-durum"]]]]]]]);
  const k = { istek: [] }; let cfg = null;
  const S = {
    T: (tr, e) => (en ? e : tr), $: (s, r) => (r || b).querySelector(s), el, dil: () => (en ? "en" : "tr"), kaydet(c) { cfg = c; },
    cp: (s) => Array.from(String(s || "")).length, mesgulAyar() {}, sonGuncelle() {}, medyaKaydet() {}, olay() {},
    depo() { return null; }, toast() {}, durum() {}, kopyala(t, ok) { ok(); },
    oturumJeton: () => "t".repeat(43), al() { return new Promise(() => {}); }, taslakAc() {}, stokSrc: () => "", stokDurum: () => "kapali",
  };
  const fetch = (u, o) => { k.istek.push({ u, o }); if (o.method === "GET") { const [s, d] = cms(); return yanit(s, d); } return yanit(200, { ok: true }); };
  const ctx = { Studyo: S, document: doc, fetch, Event: class { constructor(t) { this.type = t; } }, Blob, URL, setTimeout, clearTimeout, Promise, Array, Math, String, Number, JSON, Date, Object, RegExp, Error, encodeURIComponent, Uint8Array, crypto: globalThis.crypto };
  ctx.window = ctx; ctx.open = () => null;
  vm.createContext(ctx); vm.runInContext(B, ctx);
  if (kopruEk) kopruEk(S.blogKopru);
  if (!yOlmasin) vm.runInContext(Y, ctx);
  cfg.goster(TASLAK(), { topic: "x" }, { geri: true }); await bekle(10);
  const kart = b.querySelector("#bl-yayin");
  /* byux9: kanal artık sekme (role=tab, tıklama); site / kip / zaman radyo */
  const radyo = (ad, deger) => ad === "kanal" ? kart.querySelector("#bl-yy-kanal-" + deger) : kart.querySelectorAll("input").find((i) => i.name === "bl-yy-" + ad && i.value === String(deger));
  const sec = (i) => { if (i.getAttribute("role") === "tab") { i.click(); return; } kart.querySelectorAll("input").filter((x) => x.name === i.name).forEach((x) => { x.checked = false; }); i.checked = true; i.dispatchEvent({ type: "change" }); };
  return { S, k, kart, radyo, sec, url: () => b.querySelector("#bl-snip-url").textContent, cfg: () => cfg };
}
test("c1) bağlı site seçiliyse önizleme adresi sitenin host'u; site değişince güncellenir; slug sunucuyla aynı (TR + EN)", async () => {
  for (const en of [false, true]) {
    const x = await kur({ en });
    assert.equal(x.S.blogKopru.alanAdi, "blog.kuzey.com", "yol (/yazilar) değil yalnız host");
    assert.equal(x.url(), "blog.kuzey.com › blog › " + SLUG90);
    assert.equal(SLUG90, slugify(TASLAK().drafts[0].title), "önizleme = siteye gidecek slug");
    x.sec(x.radyo("site", 2));
    assert.equal(x.url(), "kuzey.com.tr › blog › " + SLUG90);
    /* kanal değişse de seçili site aynı: adres kalır (yalnız görsel, ağ yok) */
    const n = x.k.istek.length; x.sec(x.radyo("kanal", "linkedin"));
    assert.equal(x.url(), "kuzey.com.tr › blog › " + SLUG90); assert.equal(x.k.istek.length, n, "yeni istek yok");
  }
});

test("c2) site yok / liste hatası / Web sitesi kapalı / bekleyen site: örnek alan adı (TR alanadin.com, EN yourdomain.com)", async () => {
  const durumlar = [
    () => [200, { ok: true, providers: [], sites: [], posts: [] }],
    () => [200, { ok: true, providers: [], sites: [ST({ state: "bekliyor" })], posts: [] }],
    () => [500, { ok: false, error: "server" }],
    () => [503, { ok: false, error: "not_ready" }],
    () => [200, { ok: true, providers: [], sites: [], posts: [], limits: { plan_required: "pro" } }],
    () => [200, { ok: true, providers: [], sites: [ST({ base_url: "" })], posts: [] }],
  ];
  for (const cms of durumlar) for (const en of [false, true]) {
    const x = await kur({ en, cms });
    assert.equal(x.S.blogKopru.alanAdi, null);
    assert.equal(x.url(), (en ? "yourdomain.com" : "alanadin.com") + " › blog › " + SLUG90);
  }
});

test("c3) eski eşlerle uyum: Y yokken (ya da eski B köprüsünde alanAdiYenile yokken) önizleme örnek alan adıyla, hata yok", async () => {
  const a = await kur({ yOlmasin: true });
  assert.equal(a.url(), "alanadin.com › blog › " + SLUG90);
  const b = await kur({ kopruEk: (k) => { delete k.alanAdiYenile; } });
  assert.equal(b.S.blogKopru.alanAdi, "blog.kuzey.com", "Y yazar, yenileme çağrısı atlanır");
  /* B yeniden çizince (yeni üretim) köprüdeki adresi okur */
  b.cfg().goster(TASLAK({ title: "Kısa başlık" }), { topic: "x" }, { geri: true });
  assert.equal(b.url(), "blog.kuzey.com › blog › kisa-baslik");
});

test("c4) inceleme 3: Türkçe karakterli alan adı önizlemede yazıldığı gibi (punycode değil); ham metin tutarsızsa URL host'u", async () => {
  const sites = (u) => () => [200, { ok: true, providers: [], sites: [ST({ base_url: u })], posts: [] }];
  for (const [u, h] of [["https://çiçekçiyazılım.com.tr/blog", "çiçekçiyazılım.com.tr"], ["http://Blog.Şeker.com:8080/?x=1", "blog.şeker.com"],
    ["https://u:p@güzel.com/", "güzel.com"], ["https://xn--eker-o3a.com/", "xn--eker-o3a.com"], ["https://blog.kuzey.com/y", "blog.kuzey.com"]]) {
    const x = await kur({ cms: sites(u) });
    assert.equal(x.S.blogKopru.alanAdi, h, u); assert.equal(x.url(), h + " › blog › " + SLUG90, u);
  }
  assert.ok(Y.includes("host('https://'+r)===h?r:h"), "ham metin yalnız URL'nin çözdüğü host'la aynıysa");
});

/* ---------- d) ?v + kapsam ---------- */
test("d) ?v: studyo-blog.js f20, studyo-blog-yayin.js f10 (byux4) (TR + EN, eski yok); satır içi stil / innerHTML yok", () => {
  for (const [h, ad] of [[H, "blog.html"], [HE, "en/blog.html"]]) {
    assert.ok(h.includes('<script src="/assets/studyo-blog.js?v=f25" defer></script>'), ad);
    assert.ok(h.includes('<script src="/assets/studyo-blog-yayin.js?v=f13" defer></script>'), ad);
    assert.ok(!/studyo-blog\.js\?v=f(1[3-9]|20)"|studyo-blog-yayin\.js\?v=f[123456]"/.test(h), ad + ": eski ?v yok");
  }
  const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const s of [B, Y].map(yorumsuz)) assert.ok(!/innerHTML|insertAdjacentHTML|\.style\.(?!setProperty)/.test(s));
});
