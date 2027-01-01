// node --test src/studyo-byux3.test.mjs — 27.12 Blog yazısı byux3 (byux YOL §1 byux3): doğrulanmalı işaretleri ve yayın onayı. Yalnız istemci.
// a) studyo-blog.js (vm + küçük sahte DOM, tüm dosya çalışır): [doğrulanmalı: …] / [verify: …] kâğıtta mark.bl-isaret (tabindex -1; kalın ve listede de,
//    kodda değil); başlık satırında #bl-bilgi'den ayrı "N yer doğrulanmalı" düğmesi (ck-rozet--uyari; tıklayınca odak ilk işarette); işaretsiz yazıda
//    ve temizlikte gizli; köprü isaret() sayıyı verir; Markdown / HTML / .md çıktıları bayt bayt eskisi gibi (işaret düz metin, <mark> yok);
//    Google önizlemesi adresi title'da tam (byux11 sonraki iş). TR + EN.
// b) studyo-blog-yayin.js (vm + sahte DOM + sahte fetch + sahte ck.onayla): Yayın + Şimdi her zaman sorar (başlık, site adı, geri alma cümlesi,
//    "Sitende yayınla" / "Vazgeç"); işaret varsa ek cümle; Vazgeç'te POST 0, onayda 1 POST; Yayın + Planla yalnız işaret varsa sorar ("Yayını planla");
//    taslak ve işaretsiz planlı gönderim sormaz; işaretli taslakta başarı satırının ardında uyarı notu; pencere açıkken ikinci tık yeni pencere açmaz;
//    kit yoksa eski davranış. TR + EN.
// c) studyo-blog.css: işaret (--warn-soft, odak halkası, fc Mark/MarkText), rozet (hedef --kontrol / 44, geniş kapta satır içi), taslak notu,
//    adres tek satır + üç nokta (taşmaz); yalnız .bl-* kapsamı.
// d) ?v: studyo-blog.js f20, studyo-blog-yayin.js f10 (2 sayfa, byux4), studyo-blog.css f30 (4 sayfa); eski yok. Kaynak: innerHTML / satır içi stil / confirm yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const SITE = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, SITE), "utf8");
const B = oku("assets/studyo-blog.js"), Y = oku("assets/studyo-blog-yayin.js"), SB = oku("assets/studyo-blog.css");
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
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

/* ---------- a) studyo-blog.js ---------- */
function kurB({ en = false, kaynak = B } = {}) {
  const doc = belge(en), el = yap(doc), b = doc.body;
  ekle(doc, b, "button#uret", ["span"]);
  ekle(doc, b, "textarea#konu"); ekle(doc, b, "p#aktarim-not.not").hidden = true;
  ekle(doc, b, "div.st-sonuc", [["div.st-sonuc-ust", ["h2#sonuc-baslik", "p#bl-bilgi.bl-bilgi", "button#yeni-taslak"]], ["div.bl-ana", [["article.bl-okur", ["div#bl-makale.bl-makale"]], ["div.bl-dok", [
    "p#cubuk-not.st-cubuk-not.not", ["div.st-arac", [["button#bl-kopya-md", ["span"]], ["button#bl-kopya-html", ["span"]], ["button#bl-indir", ["span"]], ["button#bl-video", ["span"]]]]]]]],
  ["aside.bl-yan", ["p#bl-snip-baslik", "p#bl-snip-meta", "span#bl-snip-url", "i#bl-snip-harf",
    ["div#bl-olc-baslik.bl-olc", [["div.bl-olc-ust", ["span", "span.bl-olc-sayi"]], ["div.bl-cubuk", ["span"]], "p.bl-olc-durum"]],
    ["div#bl-olc-meta.bl-olc", [["div.bl-olc-ust", ["span", "span.bl-olc-sayi"]], ["div.bl-cubuk", ["span"]], "p.bl-olc-durum"]]]]]);
  const k = { toast: [], durum: [], pano: [], ind: [] }; let cfg = null;
  const S = {
    T: (tr, e) => (en ? e : tr), $: (s, r) => (r || b).querySelector(s), el, dil: () => (en ? "en" : "tr"), kaydet(c) { cfg = c; },
    cp: (s) => Array.from(String(s || "")).length, mesgulAyar() {}, sonGuncelle() {}, medyaKaydet() {}, olay() {},
    depo() { return null; }, toast(m) { k.toast.push(m); }, durum(m) { k.durum.push(m); }, kopyala(t, ok) { k.pano.push(t); ok(); },
    oturumJeton: () => null, al() { return new Promise(() => {}); }, taslakAc() {}, stokSrc: () => "", stokDurum: () => "kapali",
  };
  const URLs = { createObjectURL: (x) => { k.ind.push(x); return "blob:x"; }, revokeObjectURL() {} };
  const ctx = { Studyo: S, document: doc, Event: class { constructor(t) { this.type = t; } }, Blob, URL: URLs, setTimeout, clearTimeout, Promise, Array, Math, String, Number, JSON, Date, Object, RegExp, Error };
  ctx.window = ctx;
  vm.createContext(ctx); vm.runInContext(kaynak, ctx);
  cfg.basla();
  const cikti = async () => {
    b.querySelector("#bl-kopya-md").click(); const md = k.pano.pop();
    b.querySelector("#bl-kopya-html").click(); const html = k.pano.pop();
    b.querySelector("#bl-indir").click(); const ind = await k.ind.pop().text();
    return { md, html, ind };
  };
  return { doc, S, k, cfg: () => cfg, $: (s) => b.querySelector(s), cikti };
}
/* istem en çok 2 işaret koyar (GP:302); burada 3: düz paragraf, kalın içinde (listede), eğik içinde; kodun içindeki sayılmaz */
const METIN = {
  tr: "## Giriş\n\nKurulumu sadeleştiren ekipler ilk başarıyı [doğrulanmalı: kaç günde] görüyor. Ayrıntı [araştırmada](https://example.com/a?b=1&c=2).\n\n- Hesap sahibini **[doğrulanmalı: kaç saat]** içinde ara.\n- Kodda `[doğrulanmalı: x]` işaret sayılmaz.\n\n## Sonuç\n\n*[Doğrulanmalı: eğik içinde]* ve <b>ham</b> metin.",
  en: "## Intro\n\nTeams that simplify setup see the first win within [verify: number of days]. See the [study](https://example.com/a?b=1&c=2).\n\n- Call the owner within **[verify: response time]**.\n- In code `[verify: x]` is not a mark.\n\n## Conclusion\n\n*[Verify: inside italics]* and <b>raw</b> text.",
};
const TASLAK = (en, o = {}) => ({ drafts: [{ angle: "blog", title: en ? "Reduce churn" : "Müşteri kaybını azalt", meta: en ? "A short guide." : "Kısa bir rehber.", text: METIN[en ? "en" : "tr"], ...o }], draft_ids: [9] });
/* origin/main (byux3 öncesi, studyo-blog.js f17) ile aynı girdinin çıktıları: bayt bayt aynı kalmalı */
const ESKI = {
  tr: { md: "# Müşteri kaybını azalt\n\n## Giriş\n\nKurulumu sadeleştiren ekipler ilk başarıyı [doğrulanmalı: kaç günde] görüyor. Ayrıntı [araştırmada](https://example.com/a?b=1&c=2).\n\n- Hesap sahibini **[doğrulanmalı: kaç saat]** içinde ara.\n- Kodda `[doğrulanmalı: x]` işaret sayılmaz.\n\n## Sonuç\n\n*[Doğrulanmalı: eğik içinde]* ve <b>ham</b> metin.\n", html: "<h1>Müşteri kaybını azalt</h1>\n<h2>Giriş</h2>\n<p>Kurulumu sadeleştiren ekipler ilk başarıyı [doğrulanmalı: kaç günde] görüyor. Ayrıntı <a href=\"https://example.com/a?b=1&amp;c=2\" rel=\"nofollow noopener\">araştırmada</a>.</p>\n<ul>\n  <li>Hesap sahibini <strong>[doğrulanmalı: kaç saat]</strong> içinde ara.</li>\n  <li>Kodda <code>[doğrulanmalı: x]</code> işaret sayılmaz.</li>\n</ul>\n<h2>Sonuç</h2>\n<p><em>[Doğrulanmalı: eğik içinde]</em> ve &lt;b&gt;ham&lt;/b&gt; metin.</p>\n" },
  en: { md: "# Reduce churn\n\n## Intro\n\nTeams that simplify setup see the first win within [verify: number of days]. See the [study](https://example.com/a?b=1&c=2).\n\n- Call the owner within **[verify: response time]**.\n- In code `[verify: x]` is not a mark.\n\n## Conclusion\n\n*[Verify: inside italics]* and <b>raw</b> text.\n", html: "<h1>Reduce churn</h1>\n<h2>Intro</h2>\n<p>Teams that simplify setup see the first win within [verify: number of days]. See the <a href=\"https://example.com/a?b=1&amp;c=2\" rel=\"nofollow noopener\">study</a>.</p>\n<ul>\n  <li>Call the owner within <strong>[verify: response time]</strong>.</li>\n  <li>In code <code>[verify: x]</code> is not a mark.</li>\n</ul>\n<h2>Conclusion</h2>\n<p><em>[Verify: inside italics]</em> and &lt;b&gt;raw&lt;/b&gt; text.</p>\n" },
};

test("a1) kâğıt: işaretler mark.bl-isaret (tabindex -1, metin aynen); kalın ve eğik içinde de; kodda değil; bağlantı span kalır (TR + EN)", () => {
  for (const en of [false, true]) {
    const b = kurB({ en }); b.cfg().goster(TASLAK(en), { topic: "x" }, { geri: true });
    const m = b.$("#bl-makale").querySelectorAll("mark");
    assert.deepEqual(m.map((x) => x.textContent), en ? ["[verify: number of days]", "[verify: response time]", "[Verify: inside italics]"] : ["[doğrulanmalı: kaç günde]", "[doğrulanmalı: kaç saat]", "[Doğrulanmalı: eğik içinde]"]);
    for (const x of m) { assert.equal(x.className, "bl-isaret"); assert.equal(x.tabIndex, -1); }
    assert.equal(m[1].parentNode.tagName, "STRONG"); assert.equal(m[1].parentNode.parentNode.tagName, "LI");
    assert.equal(m[2].parentNode.tagName, "EM");
    const kod = b.$("#bl-makale").querySelector("code"); assert.equal(kod.textContent, en ? "[verify: x]" : "[doğrulanmalı: x]"); assert.equal(kod.cocuk.length, 0);
    assert.equal(b.$("#bl-makale").querySelectorAll("span").filter((s) => s.textContent === (en ? "study" : "araştırmada")).length, 1, "bağlantı eskisi gibi span");
  }
});

test("a2) rozet: #bl-bilgi'den ayrı düğme (ardında), 'N yer doğrulanmalı' / 'N places to verify', ck-rozet--uyari; işaretsiz yazıda ve temizlikte gizli", () => {
  for (const en of [false, true]) {
    const b = kurB({ en }); b.cfg().goster(TASLAK(en), { topic: "x" }, { geri: true });
    const r = b.$("#bl-isaret-rozet"), bi = b.$("#bl-bilgi");
    assert.equal(r.tagName, "BUTTON"); assert.equal(r.type, "button"); assert.equal(r.hidden, false);
    /* tas2-blog: <1024'te rozet satırın altına iner; Tab sırası görünene uysun diye başlık satırının DOM'da son öğesi */
    assert.equal(r.parentNode, bi.parentNode, "meta ile aynı başlık satırında, ayrı öğe"); assert.equal(r.nextSibling || null, null, "satırın sonunda (bilgiden sonra)"); assert.ok(!bi.contains(r));
    assert.equal(r.className, "btn btn-kucuk ck-rozet ck-rozet--uyari bl-isaret-rozet");
    assert.equal(r.querySelector(".bl-isaret-sayi").textContent, en ? "3 places to verify" : "3 yer doğrulanmalı");
    assert.equal(r.querySelector("span.sr").textContent, en ? ": go to the first one" : ": ilk yere git");
    assert.equal(r.querySelector("svg").getAttribute("aria-hidden"), "true");
    b.cfg().goster(TASLAK(en, { text: "## A\n\nTek [" + (en ? "verify" : "doğrulanmalı") + ": oran] var." }), { topic: "x" }, { geri: true });
    assert.equal(b.$("#bl-isaret-rozet"), r, "aynı düğme yeniden kullanılır");
    assert.equal(r.querySelector(".bl-isaret-sayi").textContent, en ? "1 place to verify" : "1 yer doğrulanmalı");
    b.cfg().goster(TASLAK(en, { text: "## A\n\nİşaretsiz [bağlantı](https://example.com) ve [köşeli] metin." }), { topic: "x" }, { geri: true });
    assert.equal(r.hidden, true, "işaretsiz yazıda gizli");
    b.cfg().goster(TASLAK(en), { topic: "x" }, { geri: true }); assert.equal(r.hidden, false);
    b.cfg().temizle(); assert.equal(r.hidden, true, "temizlikte gizli");
  }
  /* işaretsiz ilk yazı: düğme hiç kurulmaz */
  const b = kurB(); b.cfg().goster(TASLAK(false, { text: "## A\n\nDüz metin." }), { topic: "x" }, { geri: true });
  assert.equal(b.$("#bl-isaret-rozet"), null);
});

test("a3) rozete tıklayınca odak ilk işarette (kaydırma kâğıtta); köprü isaret() sayıyı verir, yazı yokken 0", () => {
  for (const en of [false, true]) {
    const b = kurB({ en }); b.cfg().goster(TASLAK(en), { topic: "x" }, { geri: true });
    let kay = null; const ilk = b.$("#bl-makale mark.bl-isaret"); ilk.scrollIntoView = (o) => { kay = o; };
    b.$("#bl-isaret-rozet").click();
    assert.equal(b.doc.activeElement, ilk); assert.equal(JSON.stringify(kay), "{\"block\":\"center\"}");
    assert.equal(ilk.getAttribute("data-git"), "", "rozetle gelince halka işareti"); ilk.dispatchEvent({ type: "blur" }); assert.equal(ilk.getAttribute("data-git"), null, "odak gidince kalkar");
    assert.equal(b.S.blogKopru.isaret(), 3);
    b.cfg().temizle(); assert.equal(b.S.blogKopru.isaret(), 0);
  }
  assert.ok(B.includes("m.focus({preventScroll:true});"));
});

test("a4) dışa aktarma bayt bayt aynı: Markdown, HTML ve .md origin/main çıktısıyla eş (işaret düz metin, <mark> yok; bağlantı ve kaçış aynı)", async () => {
  for (const en of [false, true]) {
    const b = kurB({ en }); b.cfg().goster(TASLAK(en), { topic: "x" }, { geri: true });
    const c = await b.cikti(), e = ESKI[en ? "en" : "tr"];
    assert.equal(c.md, e.md); assert.equal(c.ind, e.md, ".md dosyası Markdown ile aynı"); assert.equal(c.html, e.html);
    assert.ok(!/<mark/.test(c.html));
    assert.equal((c.html.match(/\[(doğrulanmalı|verify|Doğrulanmalı|Verify):/g) || []).length, 4, "3 işaret + koddaki metin olarak kalır");
  }
});

test("a5) Google önizlemesi adresi: tam adres title'da (dar alanda tek satır + üç nokta)", () => {
  const b = kurB(); b.cfg().goster(TASLAK(false), { topic: "x" }, { geri: true });
  const u = b.$("#bl-snip-url");
  assert.equal(u.textContent, "alanadin.com › blog › musteri-kaybini-azalt"); assert.equal(u.getAttribute("title"), u.textContent);
  b.S.blogKopru.alanAdi = "kuzey.com"; b.S.blogKopru.alanAdiYenile();
  assert.equal(u.getAttribute("title"), "kuzey.com › blog › musteri-kaybini-azalt");
});

test("a6) inceleme: büyük harfli işaret (DOĞRULANMALI / VERIFY) de işaretlenir; işaretin içi biçimli çizilir, içinde yeniden işaret aranmaz; çıktılar eski ayrıştırıcıyla", async () => {
  const metin = { tr: "## A\n\nOran [DOĞRULANMALI: tarih] ve [doğrulanmalı: **yüzde** oranı] metin.", en: "## A\n\nRate [VERIFY: date] and [verify: **percent** rate] text." };
  for (const en of [false, true]) {
    const b = kurB({ en }); b.cfg().goster(TASLAK(en, { text: metin[en ? "en" : "tr"] }), { topic: "x" }, { geri: true });
    const m = b.$("#bl-makale").querySelectorAll("mark");
    assert.deepEqual(m.map((x) => x.textContent), en ? ["[VERIFY: date]", "[verify: percent rate]"] : ["[DOĞRULANMALI: tarih]", "[doğrulanmalı: yüzde oranı]"]);
    assert.equal(m[1].querySelector("strong").textContent, en ? "percent" : "yüzde", "işaret içinde kalın, çıplak ** yok");
    assert.equal(m[1].querySelectorAll("mark").length, 0);
    assert.equal(b.S.blogKopru.isaret(), 2);
    const c = await b.cikti();
    assert.ok(!/<mark/.test(c.html));
    assert.ok(c.html.includes(en ? "[verify: <strong>percent</strong> rate]" : "[doğrulanmalı: <strong>yüzde</strong> oranı]"), "HTML eski ayrıştırıcıyla");
    assert.ok(c.md.includes(metin[en ? "en" : "tr"].slice(6)), "Markdown aynen");
  }
});

/* ---------- b) studyo-blog-yayin.js ---------- */
function yanit(status, data) { return Promise.resolve({ ok: status < 400, status, text: async () => JSON.stringify(data) }); }
async function kurY({ en = false, isaret = 0, cevap = false, ck = true, siteler, dialog = true } = {}) {
  const doc = belge(en), el = yap(doc), b = doc.body;
  const meta = ekle(doc, b, "meta"); meta.setAttribute("name", "api-base"); meta.setAttribute("content", "https://api.test");
  const ana = ekle(doc, b, "div.bl-sayfa", [["div.bl-ana", ["div.bl-okur", "div.bl-dok"]]]).querySelector(".bl-ana");
  const k = { durum: [], istek: [], onay: [], bekleyen: [] };
  const kopru = { hazir: () => true, baslik: () => "Başlık", meta: () => "Açıklama", md: () => "# Başlık\n\nMetin", govde: () => "Metin", kapak: () => null, taslakId: () => 5, isaret: () => isaret, yenile: null };
  const S = { T: (tr, e) => (en ? e : tr), el, blogKopru: kopru, oturumJeton: () => "t".repeat(43), durum: (m) => k.durum.push(m), kopyala: (t, ok) => ok() };
  const fetch = (u, o) => {
    k.istek.push({ u, o, govde: o.body ? JSON.parse(o.body) : null });
    if (o.method === "GET") return yanit(200, { ok: true, providers: [{ id: "wordpress", name: "WordPress" }], sites: siteler || [{ id: 1, platform: "wordpress", provider: "wordpress", label: "Kuzey TR", base_url: "https://kuzey.com", state: "aktif", lang: en ? "en" : "tr" }], posts: [] });
    return yanit(200, { ok: true });
  };
  const ctx = { Studyo: S, document: doc, fetch, setTimeout, clearTimeout, Promise, Date, JSON, Array, Math, String, Number, Object, RegExp, URL, encodeURIComponent, Uint8Array, crypto: globalThis.crypto };
  ctx.window = ctx; ctx.open = () => null;
  if (dialog) ctx.HTMLDialogElement = class { showModal() {} };
  k.odak = [];
  if (ck) ctx.ck = { onayla(o) { k.onay.push(o); k.odak.push(doc.activeElement); return new Promise((coz) => { if (cevap === "bekle") k.bekleyen.push(coz); else coz(cevap); }); } };
  vm.createContext(ctx); vm.runInContext(Y, ctx); await bekle(5);
  const kart = ana.querySelector("#bl-yayin");
  const radyo = (ad, deger) => kart.querySelectorAll("input").find((i) => i.name === "bl-yy-" + ad && i.value === String(deger));
  const sec = (i) => { kart.querySelectorAll("input").filter((x) => x.name === i.name).forEach((x) => { x.checked = false; }); i.checked = true; i.dispatchEvent({ type: "change" }); };
  const gonder = async () => { kart.querySelector(".bl-yy-gonder").click(); await bekle(5); };
  const post = () => k.istek.filter((x) => x.o.method === "POST");
  return { k, kart, radyo, sec, gonder, post, cikti: () => kart.querySelector(".bl-yy-cikti") };
}
const onayJ = (o) => JSON.parse(JSON.stringify(o));

test("b1) Yayın + Şimdi: her zaman ck.onayla (başlık, site adı, geri alma; 'Sitende yayınla' / 'Vazgeç'); Vazgeç'te POST 0, onayda 1 POST (TR + EN)", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en, cevap: false });
    y.sec(y.radyo("bicim", "publish")); await y.gonder();
    assert.equal(y.k.onay.length, 1);
    assert.deepEqual(onayJ(y.k.onay[0]), en
      ? { baslik: "Publish the post on your site right away?", metin: "It goes public on “Kuzey TR”. To undo it, you’ll need to remove it from your site.", tamam: "Publish on your site", iptal: "Cancel" }
      : { baslik: "Yazı sitende hemen yayınlansın mı?", metin: "“Kuzey TR” sitesinde herkese açık olur. Geri almak için sitenden kaldırman gerekir.", tamam: "Sitende yayınla", iptal: "Vazgeç" });
    assert.equal(y.post().length, 0, "Vazgeç: istek yok"); assert.equal(y.cikti().textContent, "");
    const z = await kurY({ en, cevap: true });
    z.sec(z.radyo("bicim", "publish")); await z.gonder();
    assert.equal(z.post().length, 1); assert.equal(z.post()[0].govde.mode, "publish"); assert.equal(z.post()[0].govde.at, undefined);
    assert.ok(z.cikti().textContent.startsWith(en ? "Queued: it goes live on your site" : "Sıraya alındı: birkaç dakika içinde sitende yayında olur."));
  }
});

test("b2) işaret varsa onayda ek cümle; site etiketi yoksa okunur alan adı", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en, isaret: 2, siteler: [{ id: 3, platform: "wordpress", provider: "wordpress", label: "", base_url: "https://küz.com/blog", state: "aktif", lang: en ? "en" : "tr" }] });
    y.sec(y.radyo("bicim", "publish")); await y.gonder();
    assert.equal(y.k.onay[0].metin, en ? "It goes public on “küz.com”. To undo it, you’ll need to remove it from your site. The post has 2 places to verify; the square brackets will show on your site."
      : "“küz.com” sitesinde herkese açık olur. Geri almak için sitenden kaldırman gerekir. Yazıda 2 doğrulanmalı yer var; köşeli parantezler sitende görünür.");
    assert.equal(y.post().length, 0);
  }
  const t = await kurY({ en: true, isaret: 1 }); t.sec(t.radyo("bicim", "publish")); await t.gonder();
  assert.ok(t.k.onay[0].metin.endsWith("The post has 1 place to verify; the square brackets will show on your site."));
});

test("b3) Yayın + Planla: yalnız işaret varsa sorar (planlı metin, 'Yayını planla'); işaretsiz planlı yayın sormadan 1 POST", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en, isaret: 2, cevap: true });
    y.sec(y.radyo("bicim", "publish")); y.sec(y.radyo("zaman", "plan")); await y.gonder();
    assert.equal(y.k.onay.length, 1);
    const o = onayJ(y.k.onay[0]);
    assert.equal(o.baslik, en ? "Publish the post on your site at the scheduled time?" : "Yazı planladığın saatte sitende yayınlansın mı?");
    assert.equal(o.tamam, en ? "Schedule publishing" : "Yayını planla");
    assert.ok(o.metin.startsWith(en ? "It goes public on “Kuzey TR” at the time you scheduled. Once it’s live, you’ll need to remove it from your site to undo it." : "Planladığın saatte “Kuzey TR” sitesinde herkese açık olur. Yayından sonra geri almak için sitenden kaldırman gerekir."), o.metin);
    assert.equal(y.post().length, 1); assert.ok(y.post()[0].govde.at, "planlı");
    const z = await kurY({ en, isaret: 0 });
    z.sec(z.radyo("bicim", "publish")); z.sec(z.radyo("zaman", "plan")); await z.gonder();
    assert.equal(z.k.onay.length, 0, "işaretsiz planlı yayın sormaz"); assert.equal(z.post().length, 1);
  }
});

test("b4) taslak: soru yok; işaret varsa başarı satırının ardında simgeli uyarı notu (aynı canlı bölge, ton not-ok); işaretsizde not yok", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en, isaret: 2 });
    await y.gonder();
    assert.equal(y.k.onay.length, 0); assert.equal(y.post().length, 1); assert.equal(y.post()[0].govde.mode, "draft");
    const n = y.cikti().querySelector(".bl-yy-cikti-not");
    assert.ok(n, "not var"); assert.equal(n.parentNode, y.cikti()); assert.equal(n.tagName, "SPAN");
    assert.equal(n.querySelector("svg").getAttribute("aria-hidden"), "true");
    assert.equal(n.textContent, en ? "2 places to verify; fix them on your site before publishing." : "2 doğrulanmalı yer var; yayınlamadan önce sitende düzelt.");
    assert.equal(y.cikti().className, "not bl-yy-cikti not-ok"); assert.deepEqual(y.k.durum, []);
    assert.ok(y.cikti().textContent.startsWith(en ? "Queued: it shows up as a draft" : "Sıraya alındı: birkaç dakika içinde sitenin yönetim panelinde taslak olarak görünür."));
    /* planlı taslak da sormaz, not gelir */
    const p = await kurY({ en, isaret: 1 }); p.sec(p.radyo("zaman", "plan")); await p.gonder();
    assert.equal(p.k.onay.length, 0); assert.equal(p.post().length, 1);
    assert.equal(p.cikti().querySelector(".bl-yy-cikti-not").textContent, en ? "1 place to verify; fix it on your site before publishing." : "1 doğrulanmalı yer var; yayınlamadan önce sitende düzelt.");
    const z = await kurY({ en, isaret: 0 }); await z.gonder();
    assert.equal(z.k.onay.length, 0); assert.equal(z.cikti().querySelector(".bl-yy-cikti-not"), null);
  }
});

test("b5) pencere açıkken ikinci tık yeni pencere ve istek açmaz; Vazgeç sonrası yeniden sorulur; kit yoksa eski davranış (sormadan gönderir)", async () => {
  const y = await kurY({ cevap: "bekle" });
  y.sec(y.radyo("bicim", "publish")); await y.gonder(); await y.gonder();
  assert.equal(y.k.onay.length, 1, "tek pencere"); assert.equal(y.post().length, 0);
  y.k.bekleyen.shift()(false); await bekle(5);
  await y.gonder(); assert.equal(y.k.onay.length, 2, "Vazgeç'ten sonra yine sorar");
  y.k.bekleyen.shift()(true); await bekle(5);
  assert.equal(y.post().length, 1);
  const z = await kurY({ ck: false }); z.sec(z.radyo("bicim", "publish")); await z.gonder();
  assert.equal(z.post().length, 1, "kit yüklenmediyse eski davranış");
  /* inceleme: <dialog> showModal yoksa kit penceresi açılmaz, söz çözülmezdi; sormadan gönderir, düğme kilitlenmez */
  const w = await kurY({ dialog: false, cevap: "bekle" }); w.sec(w.radyo("bicim", "publish")); await w.gonder();
  assert.equal(w.k.onay.length, 0); assert.equal(w.post().length, 1, "showModal yoksa eski davranış");
});

test("b7) inceleme: pencere açılmadan önce odak gönder düğmesinde (Safari/iOS'ta tık odaklamaz; kit kapanınca odağı oraya döndürür)", async () => {
  const y = await kurY({ cevap: false }); y.sec(y.radyo("bicim", "publish")); await y.gonder();
  assert.equal(y.k.odak[0], y.kart.querySelector(".bl-yy-gonder"));
});

test("b6) kaynak: onay yalnız publish dalında (taslak ve işaretsiz planlı sorulmaz), onayda webGonder(true) yeniden doğrular; yerel confirm yok", () => {
  assert.ok(Y.includes("if(mode==='publish'&&!onayli&&(!at||isaretSay())){yayinOnay(si,!!at,function(){webGonder(true)});return}"));
  assert.ok(Y.includes("if(is||soruyor)return;"));
  assert.ok(!/confirm\(|alert\(/.test(yorumsuz(Y)));
  /* hak / fiyat metni bayt bayt */
  assert.ok(Y.includes("plan_required:T('Web sitesine gönderim Pro planda. Planını yükselttikten sonra yeniden dene.','Sending to your website is on the Pro plan. Upgrade your plan, then try again.')"));
  assert.ok(Y.includes("yazı hazırken kartı .bl-duzen'in ardında (SEO kartından sonra) kurar"), "byux2 sonraki iş: başlık yorumu güncel");
});

/* ---------- c) studyo-blog.css ---------- */
const TB = oku("assets/tasarim-blog.css").replace(/\/\*[\s\S]*?\*\//g, "");
const SBy = yorumsuz(SB);
const kural = (sec) => { const i = SBy.indexOf(sec + "{"); assert.ok(i >= 0, "kural yok: " + sec); return SBy.slice(i + sec.length + 1, SBy.indexOf("}", i)); };
test("c1) işaret: --warn-soft zemin + --warn-on-soft metin, odak halkası rozetle gelince (data-git) her zaman, fareyle tıklayınca yok; fc'de Mark/MarkText", () => {
  assert.match(kural(".bl-sayfa .bl-makale mark.bl-isaret"), /background:var\(--warn-soft\);color:var\(--warn-on-soft\)/);
  assert.equal(kural(".bl-sayfa .bl-makale mark.bl-isaret:focus"), "outline:none");
  assert.equal(kural(".bl-sayfa .bl-makale mark.bl-isaret[data-git]:focus"), "outline:var(--odak-kalin) solid var(--focus);outline-offset:var(--s0)");
  const i = SBy.indexOf("@media (forced-colors:active){"), fc = SBy.slice(i, SBy.indexOf("@media print", i));
  assert.ok(fc.includes(".bl-sayfa .bl-makale mark.bl-isaret{forced-color-adjust:none;background:Mark;color:MarkText}"));
  assert.ok(fc.includes(".bl-sayfa .st-sonuc-ust .bl-isaret-rozet{border-color:ButtonText;color:ButtonText}"));
});

test("c2) rozet: hedef --kontrol (dar ekranda 44), uyarı tonu, hap; <1024 kendi satırında; ≥1024 panelde yok (aynı uyarı listenin ilk satırında, düğmesiyle)", () => {
  assert.match(kural(".bl-sayfa .st-sonuc-ust .bl-isaret-rozet"), /^order:2;min-height:var\(--kontrol\);.*border-radius:var\(--ck-r-full\);background:var\(--warn-soft\);color:var\(--warn-on-soft\)/);
  // tas2-blog: ≥1024'te liste panelde hep görünür ve uyarılar başta; rozet aynı uyarıyı ikinci kez söylerdi. ≥976 kap bloğu ve satır kırıcı ::after kalktı
  assert.ok(TB.includes("#icerik .tb-bas .bl-isaret-rozet{display:none}"));
  assert.ok(TB.indexOf("#icerik .tb-bas .bl-isaret-rozet{display:none}") > TB.indexOf("@media screen and (min-width:1024px){") && TB.indexOf("#icerik .tb-bas .bl-isaret-rozet{display:none}") < TB.indexOf("@media (max-width:1023px){"), "yalnız ≥1024");
  assert.ok(!SBy.includes("@container kr (min-width:976px)") && !/st-sonuc-ust:has\([^{]*::after/.test(SBy));
  const i = SBy.indexOf("@media (max-width:768px){"), dar = SBy.slice(i, SBy.indexOf("@media (prefers-reduced-motion", i));
  assert.ok(dar.includes(".bl-sayfa .st-sonuc-ust .bl-isaret-rozet{order:2;min-height:44px}"));
});

test("c3) taslak notu simgeli ayrı satır; adres tek satır + üç nokta ve kartı genişletmez; kurallar yalnız .bl-* kapsamında", () => {
  assert.match(kural(".bl-sayfa .bl-yayin .bl-yy-cikti-not"), /^display:flex;/);
  assert.match(kural(".bl-sayfa .bl-yayin .bl-yy-cikti-not>.ikon"), /color:var\(--warn\)$/);
  assert.equal(kural(".bl-sayfa .bl-snip-url>#bl-snip-url"), "flex:1 1 0;width:0;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap");
  for (const m of SB.matchAll(/\/\* byux3[\s\S]*?\*\/\n([^\n]*)/g)) assert.ok(!m[1].includes(".bo-"), m[1]);
  for (const s of ["mark.bl-isaret", ".bl-isaret-rozet", ".bl-yy-cikti-not", "#bl-snip-url{"]) for (const satir of SBy.split("\n").filter((x) => x.includes(s))) assert.ok(/\.bl-sayfa/.test(satir) && !/\.bo-/.test(satir), satir);
});

/* ---------- d) ?v + kaynak ---------- */
test("d) ?v: studyo-blog.js f20 ve studyo-blog-yayin.js f10 (TR + EN, byux4), studyo-blog.css f30 (4 sayfa); eski yok; innerHTML / satır içi stil yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, SITE))) { const p = d + a; if (statSync(new URL(p, SITE)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  let sb = 0, bj = 0, yy = 0;
  for (const p of html) {
    const h = oku(p);
    assert.doesNotMatch(h, /\/assets\/studyo-blog\.css\?v=f(1[0-9]|2[0-9]|30)"|\/assets\/studyo-blog\.js\?v=f(1[0-9]|20)"|\/assets\/studyo-blog-yayin\.js\?v=f[1-9]"/, p);
    sb += (h.match(/\/assets\/studyo-blog\.css\?v=f57"/g) || []).length;
    bj += (h.match(/\/assets\/studyo-blog\.js\?v=f44"/g) || []).length;
    yy += (h.match(/\/assets\/studyo-blog-yayin\.js\?v=f23"/g) || []).length;
  }
  assert.deepEqual([sb, bj, yy], [4, 2, 2]);
  for (const p of ["blog.html", "en/blog.html"]) {
    const h = oku(p);
    assert.ok(h.includes('<script src="/assets/studyo-blog.js?v=f44" defer></script>') && h.includes('<script src="/assets/studyo-blog-yayin.js?v=f23" defer></script>'), p);
  }
  for (const s of [B, Y].map(yorumsuz)) assert.ok(!/innerHTML|insertAdjacentHTML|\.style\.(?!setProperty)|confirm\(/.test(s));
});
