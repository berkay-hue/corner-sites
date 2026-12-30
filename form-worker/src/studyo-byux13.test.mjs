// node --test src/studyo-byux13.test.mjs — 27.12 Blog yazısı byux13 (B5, YOL byux13; Berkay onayı 27.12): gövde düzenleme.
// a) blog.html + en/blog.html: kâğıt kartı (#bl-kagit) üstte kit sekmeleri "Önizleme | Markdown" (role tab/tabpanel, aria-controls, gezici tabindex);
//    Markdown panelinde etiketli textarea (#bl-md-girdi, maxlength 16000 = üretim sınırı, ipucu + uyarı aria-describedby); kayıt satırının altında
//    gizli dürüst not "Düzenlemen bu tarayıcıda; Geçmiş’teki kopya ilk hâli." + "İlk hâline dön" (btn-metin, amber yok).
//    ?v studyo-blog.js f38 (TR + EN), studyo-blog.css f49 (Blog + Otomatik blog TR + EN); eski f37 / f45 hiçbir HTML'de yok; kabuk f62 aynen.
// b) studyo-blog.js (vm + byux8/byux16 sahte DOM): yazınca st.md → ayristir → HTML hemen (köprü govde/md, mdTam), kâğıt + SEO listesi + bilgi
//    satırı + yerel kayıt (kabuk sonMetin, ilk hâli 'sunucu') 250 ms sonra ya da odak çıkınca / sekme değişince / kopyalamada; boş alan uygulanmaz;
//    not yalnız düzenlenmişken; İlk hâline dön + Geri al; geri gelen kayıtta 'sunucu' ilk hâldir; Geçmiş'e giden medya kaydı gövde işareti taşımaz
//    (yerel kayıtta blog.gd = 1); SEO uyarılarında "Metni düzenle"; isaretGit / altGit önizlemeyi açar; ara başlığı silinen bölüm görseli sayılmaz.
// c) studyo-blog.css: kurallar .bl-sayfa altında, amber/!important yok; Otomatik blog (.bo-*) kuralı yok; basılı sayfada yalnız önizleme.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";

const SITE = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, SITE), "utf8");
const H = oku("blog.html"), HE = oku("en/blog.html");
const B = oku("assets/studyo-blog.js"), C = oku("assets/studyo-blog.css");
const KABUK = oku("assets/studyo-kabuk.js");
const kes = (s, bas) => { const i = s.indexOf(bas); assert.ok(i >= 0, bas); let j = s.indexOf("\nfunction ", i + 1); const k = s.indexOf("\n/*", i + 1); if (k > 0 && (j < 0 || k < j)) j = k; return s.slice(i, j < 0 ? undefined : j); };
const bolum = (h, bas, son) => { const i = h.indexOf(bas); assert.ok(i >= 0, bas); return h.slice(i, h.indexOf(son, i)); };

/* ---------- a) HTML ---------- */
test("a1) kâğıt kartı: sekmeler (Önizleme seçili, Markdown tabindex -1), iki panel (Markdown gizli), etiketli alan + ipucu + uyarı; TR + EN", () => {
  for (const [h, en] of [[H, false], [HE, true]]) {
    const k = bolum(h, '<div class="bl-kagit" id="bl-kagit">', '<div class="bl-dok">');
    assert.ok(k.includes(`<div class="ck-sekmeler bl-gorunum" id="bl-gorunum"><div class="ck-sekmeler__liste" role="tablist" aria-label="${en ? "Post view" : "Yazının görünümü"}"><button type="button" class="ck-sekme" role="tab" id="bl-sekme-onizle" aria-controls="bl-p-onizle" aria-selected="true">${en ? "Preview" : "Önizleme"}</button><button type="button" class="ck-sekme" role="tab" id="bl-sekme-md" aria-controls="bl-p-md" aria-selected="false" tabindex="-1">Markdown</button></div></div>`));
    assert.ok(k.includes('<div class="ck-sekme-panel bl-panel" id="bl-p-onizle" role="tabpanel" aria-labelledby="bl-sekme-onizle"><article class="bl-okur" id="bl-okur" data-sabit><div class="bl-makale" id="bl-makale"></div></article></div>'), "önizleme paneli kâğıdı (aynı #bl-okur / #bl-makale) taşır");
    assert.ok(k.includes('<div class="ck-sekme-panel bl-panel bl-md" id="bl-p-md" role="tabpanel" aria-labelledby="bl-sekme-md" tabindex="-1" hidden>'), "inceleme 6: panelde fazladan Tab durağı yok (kit tabindex'i korur)");
    assert.ok(k.includes(`<label class="sr" for="bl-md-girdi">${en ? "The post’s text (Markdown)" : "Yazının metni (Markdown)"}</label><textarea class="st-girdi bl-md-girdi" id="bl-md-girdi" rows="16" maxlength="16000" spellcheck="true" autocapitalize="sentences" aria-describedby="bl-md-ipucu bl-md-not"></textarea>`));
    assert.ok(k.includes(en ? '<p class="ipucu" id="bl-md-ipucu">## section · ### subsection · **bold** · - bullet. The title and meta description are in the SEO check.<span id="bl-md-gorsel" hidden> Section images follow the order of the section headings.</span></p>'
      : '<p class="ipucu" id="bl-md-ipucu">## ara başlık · ### alt başlık · **kalın** · - madde. Başlık ve meta açıklama SEO kontrolünde.<span id="bl-md-gorsel" hidden> Bölüm görselleri ara başlık sırasına göre yerleşir.</span></p>'));
    assert.ok(k.includes('<span class="sayac bl-md-sayac" id="bl-md-sayac" hidden></span>') && k.includes('<p class="not not-uyari bl-md-not" id="bl-md-not" hidden></p>'));
    assert.equal((h.match(/id="bl-okur"/g) || []).length, 1); assert.equal((h.match(/role="tab"/g) || []).length, 2, "sayfadaki statik sekmeler yalnız bunlar");
    assert.ok(!/style=|data-ck-birincil/.test(k), "satır içi stil yok; kartta amber yok");
  }
});
test("a2) dürüst not kayıt satırının hemen altında (adım şeridinden önce), gizli; metin aynen; İlk hâline dön btn-metin (TR + EN)", () => {
  for (const [h, en] of [[H, false], [HE, true]]) {
    const n = bolum(h, '<p class="ck-meta bl-govde-not" id="bl-govde-not" hidden>', '<nav class="bl-adim"');
    assert.ok(n.includes(`<span id="bl-govde-not-m">${en ? "Your edits are in this browser; the copy in History is the original." : "Düzenlemen bu tarayıcıda; Geçmiş’teki kopya ilk hâli."}</span>`));
    assert.ok(n.includes(`<button type="button" class="btn btn-metin btn-kucuk bl-govde-ilk" id="bl-govde-ilk">`) && n.includes(`<span>${en ? "Back to the original" : "İlk hâline dön"}</span></button></p>`));
    assert.ok(h.indexOf('id="sonuc-baslik"') < h.indexOf('id="bl-govde-not"') && h.indexOf('id="bl-govde-not"') < h.indexOf('id="bl-adim"'));
    assert.ok(!/style=|data-ck-birincil/.test(n));
  }
});
test("a3) ?v: studyo-blog.js f38 (Blog TR + EN), studyo-blog.css f49 (Blog + Otomatik blog TR + EN); eski sürüm hiçbir HTML'de yok; kabuk f62 aynen", () => {
  const html = [];
  const gez = (d) => { for (const f of readdirSync(new URL(d, SITE), { withFileTypes: true })) { if (f.isDirectory()) { if (d === "" && f.name === "assets") continue; gez(d + f.name + "/"); } else if (f.name.endsWith(".html")) html.push(d + f.name); } };
  gez("");
  let bj = 0, bc = 0;
  for (const p of html) {
    const h = oku(p);
    assert.doesNotMatch(h, /\/assets\/studyo-blog\.js\?v=(?!f43")/, p); assert.doesNotMatch(h, /\/assets\/studyo-blog\.css\?v=(?!f56")/, p);
    bj += (h.match(/\/assets\/studyo-blog\.js\?v=f43"/g) || []).length; bc += (h.match(/\/assets\/studyo-blog\.css\?v=f56"/g) || []).length;
  }
  assert.equal(bj, 2); assert.equal(bc, 4);
  for (const p of ["blog.html", "en/blog.html"]) { const h = oku(p); assert.ok(h.includes('<script src="/assets/studyo-blog.js?v=f43" defer></script>')); assert.ok(h.includes('<link rel="stylesheet" href="/assets/studyo-blog.css?v=f56">')); assert.ok(/\/assets\/studyo-kabuk\.js\?v=f81"/.test(h)); }
  for (const p of ["blog-otomatik.html", "en/blog-autopilot.html"]) assert.ok(oku(p).includes('<link rel="stylesheet" href="/assets/studyo-blog.css?v=f56">'), p);
  assert.match(readFileSync(new URL("./studyo-deneme-kilit.test.mjs", import.meta.url), "utf8"), /"studyo-blog\.js": "f43"[\s\S]*"studyo-blog\.css": "f56"/);
});

/* ---------- b) studyo-blog.js ---------- */
/* ---------- küçük sahte DOM (byux8 / byux16 ile aynı) ---------- */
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
  replaceChild(y, e) { this.insertBefore(y, e); return this.removeChild(e); }
  get nextSibling() { const p = this.parentNode; if (!p) return null; return p.cocuk[p.cocuk.indexOf(this) + 1] || null; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "id") this.id = String(v); }
  getAttribute(k) { if (k === "id") return this.id || null; if (k === "class") return this.className; return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return this.getAttribute(k) != null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  dispatchEvent(ev) { const o = { ...ev, target: this, defaultPrevented: false, preventDefault() { o.defaultPrevented = true; } }; (this.dinle[ev.type] || []).forEach((f) => f(o)); return o; }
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
function ekle(doc, ana, tanim, cocuklar = []) {
  const m = /^(\w+)(?:#([\w-]+))?((?:\.[\w-]+)*)$/.exec(tanim);
  const e = new E(m[1], doc); if (m[2]) e.id = m[2]; if (m[3]) e.className = m[3].slice(1).replace(/\./g, " ");
  ana.appendChild(e); cocuklar.forEach((c) => (typeof c === "string" ? ekle(doc, e, c) : ekle(doc, e, c[0], c[1]))); return e;
}
function kurB({ en = false } = {}) {
  const doc = belge(en), el = yap(doc), b = doc.body;
  ekle(doc, b, "button#uret", ["span"]); ekle(doc, b, "textarea#konu"); ekle(doc, b, "p#aktarim-not.not").hidden = true;
  ekle(doc, b, "input#anahtar.st-girdi"); ekle(doc, b, "span#anahtar-sayac.sayac");
  const olc = (ad) => [`div#bl-olc-${ad}.bl-olc`, [["div.bl-olc-ust", ["label", `span#bl-${ad}-sayi.bl-olc-sayi`]], `textarea#bl-${ad}-girdi.st-girdi.bl-alan`, ["div.bl-cubuk", ["span"]], `p#bl-${ad}-durum.bl-olc-durum`, [`button#bl-${ad}-oneri.btn.btn-metin.bl-oneri`, ["span"]]]];
  ekle(doc, b, "div.st-sonuc", [["div.st-sonuc-ust", ["p#bl-bilgi.bl-bilgi"]], ["p#bl-govde-not.ck-meta.bl-govde-not", ["span#bl-govde-not-m", ["button#bl-govde-ilk.btn.btn-metin.btn-kucuk.bl-govde-ilk", ["span"]]]],
    ["div.bl-ana", [["div#bl-kagit.bl-kagit", [["div#bl-gorunum.ck-sekmeler.bl-gorunum", [["div.ck-sekmeler__liste", ["button#bl-sekme-onizle.ck-sekme", "button#bl-sekme-md.ck-sekme"]]]],
      ["div#bl-p-onizle.ck-sekme-panel.bl-panel", [["article#bl-okur.bl-okur", ["div#bl-makale.bl-makale"]]]],
      ["div#bl-p-md.ck-sekme-panel.bl-panel.bl-md", ["textarea#bl-md-girdi.st-girdi.bl-md-girdi", ["div.bl-md-alt", [["p#bl-md-ipucu.ipucu", ["span#bl-md-gorsel"]], "span#bl-md-sayac.sayac.bl-md-sayac"]], "p#bl-md-not.not.not-uyari.bl-md-not"]]]],
    ["div.bl-dok", ["p#cubuk-not.st-cubuk-not.not", "button#bl-kopya-md", "button#bl-kopya-html"]],
    ["aside.bl-yan", [["section.bl-snip", ["p#bl-snip-baslik", "p#bl-snip-meta", "span#bl-snip-url", "i#bl-snip-harf", ["div.bl-olcer", [olc("baslik"), olc("meta")]], ["div#bl-kontrol.bl-kontrol", ["p#bl-kontrol-ozet.bl-kontrol-ozet", "ul#bl-kontrol-liste.bl-kontrol-liste"]]]]]]]]]);
  const $ = (s) => b.querySelector(s);
  for (const id of ["#bl-baslik-oneri", "#bl-meta-oneri", "#bl-govde-not", "#bl-p-md", "#bl-md-gorsel", "#bl-md-sayac", "#bl-md-not"]) $(id).hidden = true;
  for (const [id, p, s] of [["#bl-sekme-onizle", "bl-p-onizle", "true"], ["#bl-sekme-md", "bl-p-md", "false"]]) { const t = $(id); t.setAttribute("role", "tab"); t.setAttribute("aria-controls", p); t.setAttribute("aria-selected", s); t.tabIndex = s === "true" ? 0 : -1; }
  const k = { toast: [], ckToast: [], durum: [], son: 0, medya: [], depo: {}, sonMetin: [], kopya: [] }; let cfg = null;
  const S = {
    T: (tr, e) => (en ? e : tr), $: (s, r) => (r || b).querySelector(s), el, dil: () => (en ? "en" : "tr"), kaydet(c) { cfg = c; },
    cp: (s) => Array.from(String(s || "")).length, mesgulAyar() {}, sonGuncelle() { k.son++; }, medyaKaydet(id, m) { k.medya.push([id, m]); }, olay() {},
    sonMetin(i, text, id, sunucu) { k.sonMetin.push([i, text, id, sunucu]); return true; }, azHareket: () => true,
    depo: (a, v) => { if (v === undefined) return a in k.depo ? k.depo[a] : null; if (v === null) delete k.depo[a]; else k.depo[a] = v; return null; },
    toast(m) { k.toast.push(m); }, durum(m) { k.durum.push(m); }, kopyala(t, ok) { k.kopya.push(t); ok(); },
    oturumJeton: () => null, al() { return new Promise(() => {}); }, taslakAc() {}, stokSrc: (f) => (f && f.src && f.src.medium) || "", stokDurum: () => "acik",
    stokKunye: () => el("p", "st-stok-kunye", "Fotoğraf: Pexels"), stokKunyeHtml: () => "Pexels", stokKunyeMd: () => "Pexels",
  };
  const zaman = []; /* 250 ms zamanlayıcı elle ilerler (yarış yok) */
  const ctx = { Studyo: S, document: doc, Event: class { constructor(t) { this.type = t; } }, Blob, URL: { createObjectURL: () => "blob:x", revokeObjectURL() {} }, TextEncoder,
    setTimeout: (f, ms) => { zaman.push({ f, ms }); return zaman.length; }, clearTimeout: (n) => { if (n && zaman[n - 1]) zaman[n - 1].f = null; },
    Promise, Array, Math, String, Number, JSON, Date, Object, RegExp, Error };
  ctx.window = ctx;
  ctx.ck = { toast(o) { k.toast.push(o.metin); const t = { o, el: { isConnected: true }, kapandi: false, kapat() { t.kapandi = true; } }; k.ckToast.push(t); return t; } };
  vm.createContext(ctx); vm.runInContext(B, ctx);
  const yaz = (sec, v) => { const g = $(sec); g.value = v; g.dispatchEvent({ type: "input" }); };
  const ilerle = (ms) => { for (const z of zaman.splice(0)) if (z.f && z.ms <= ms) z.f(); };
  const liste = () => b.querySelectorAll("#bl-kontrol-liste li").map((li) => ({ k: li.getAttribute("data-k"), d: li.getAttribute("data-d"), t: li.querySelector(".bl-kontrol-metin").textContent, e: li.querySelector("button") ? li.querySelector("button") : null }));
  const h2 = () => b.querySelectorAll("#bl-makale h2").filter((h) => !h.sinifVar("bl-baslik")).map((h) => h.textContent);
  const sekme = () => b.querySelectorAll("#bl-gorunum [role=\"tab\"]").map((t) => t.getAttribute("aria-selected") + ":" + t.tabIndex);
  return { doc, S, k, ctx, cfg: () => cfg, $, yaz, ilerle, liste, h2, sekme, basla() { cfg.basla(); } };
}
const METIN = "## Müşteri kaybı neden önemli?\n\nYeni müşteri kazanmak pahalıdır; *müşteri kaybını* azaltmak gelire yansır.\n\n## İlk 30 gün\n\nKurulumu sadeleştir.\n\n## Kullanım verisi\n\nHaftalık pano kur.";
const YENI = METIN + "\n\n## Yenileme görüşmesi\n\nSözleşme bitmeden **60 gün** önce konuş.";
const TASLAK = (o = {}) => ({ drafts: [{ angle: "blog", title: "B2B SaaS’ta müşteri kaybını azaltmanın 7 yolu", meta: "Müşteri kaybı neden olur, nasıl ölçülür ve hangi adımlarla azaltılır? B2B SaaS ekipleri için kısa, uygulanabilir bir rehber.", text: METIN, ...o }], draft_ids: [9] });
const hazir = (o = {}) => { const b = kurB(o); b.basla(); b.cfg().goster(TASLAK(), { topic: "x", length: "medium" }); return b; };

test("b1) taslak gelince Önizleme seçili, Markdown paneli gizli; alan taslağın gövdesini taşır (başlık/meta yok); sekme tıklaması paneli değiştirir", () => {
  const b = hazir();
  assert.deepEqual(b.sekme(), ["true:0", "false:-1"]); assert.equal(b.$("#bl-p-md").hidden, true); assert.equal(b.$("#bl-p-onizle").hidden, false);
  assert.equal(b.$("#bl-md-girdi").value, METIN, "gövde: # başlık ve meta SEO kartında");
  b.$("#bl-sekme-md").click();
  assert.deepEqual(b.sekme(), ["false:-1", "true:0"]); assert.equal(b.$("#bl-p-md").hidden, false); assert.equal(b.$("#bl-p-onizle").hidden, true);
  b.$("#bl-sekme-onizle").click(); assert.deepEqual(b.sekme(), ["true:0", "false:-1"]);
  /* kit ok tuşlarıyla geçerse (ck-sekme olayı) alan yine doldurulur */
  b.$("#bl-md-girdi").value = "eski"; b.$("#bl-gorunum").dispatchEvent({ type: "ck-sekme", detail: { sekme: b.$("#bl-sekme-md") } });
  assert.equal(b.$("#bl-md-girdi").value, METIN);
  assert.equal(b.$("#bl-govde-not").hidden, true, "düzenleme yokken not yok");
});

test("b2) yazınca: köprü (Yayınla/LinkedIn/Görsel) ve mdTam hemen yeni gövdeyi verir; kâğıt, bilgi satırı, SEO listesi ve yerel kayıt 250 ms sonra; Geçmiş'e yazılmaz", () => {
  for (const en of [false, true]) {
    const b = hazir({ en }); const medya = b.k.medya.length, son = b.k.sonMetin.length;
    b.$("#bl-sekme-md").click(); b.yaz("#bl-md-girdi", YENI);
    assert.equal(b.S.blogKopru.govde(), YENI); assert.ok(b.S.blogKopru.md().includes(YENI)); assert.ok(b.S.blogKopru.md().startsWith("# B2B SaaS’ta"));
    assert.equal(b.h2().length, 3, "kâğıt henüz çizilmedi (yazarken her tuşta değil)"); assert.equal(b.k.sonMetin.length, son);
    b.ilerle(250);
    assert.deepEqual(b.h2(), ["Müşteri kaybı neden önemli?", "İlk 30 gün", "Kullanım verisi", "Yenileme görüşmesi"]);
    assert.ok(b.$("#bl-makale").textContent.includes("60 gün"));
    assert.ok(b.$("#bl-bilgi").textContent.includes(en ? "4 sections" : "4 ara başlık"));
    assert.equal(b.liste().find((x) => x.k === "h2").t, en ? "4 section headings" : "4 ara başlık var");
    assert.deepEqual(b.k.sonMetin.slice(son), [[0, YENI, null, METIN]], "yerel kayıt: metin + ilk hâli (kabuk sonMetin)");
    assert.equal(b.k.medya.length, medya, "Geçmiş'teki kopyaya ve medya kaydına gövde gitmez (sunucu yok)");
    assert.equal(b.$("#bl-govde-not").hidden, false);
    assert.equal(b.$("#bl-govde-not-m").textContent, en ? "Your edits are in this browser; the copy in History is the original." : "Düzenlemen bu tarayıcıda; Geçmiş’teki kopya ilk hâli.");
  }
});

test("b3) beklemeden uygulanır: odak alandan çıkınca, Önizleme'ye dönünce, kopyalarken (çıktı ekrandakiyle aynı)", () => {
  let b = hazir(); b.$("#bl-sekme-md").click(); b.yaz("#bl-md-girdi", YENI); b.$("#bl-md-girdi").dispatchEvent({ type: "blur" }); assert.equal(b.h2().length, 4, "blur");
  b = hazir(); b.$("#bl-sekme-md").click(); b.yaz("#bl-md-girdi", YENI); b.$("#bl-sekme-onizle").click(); assert.equal(b.h2().length, 4, "sekme");
  b = hazir(); b.$("#bl-sekme-md").click(); b.yaz("#bl-md-girdi", YENI); b.$("#bl-kopya-md").click(); assert.equal(b.h2().length, 4, "kopyala");
  assert.ok(b.k.kopya[0].includes(YENI)); assert.equal(b.k.sonMetin.at(-1)[1], YENI);
  b.$("#bl-kopya-html").click(); assert.ok(b.k.kopya[1].includes("<h2>Yenileme görüşmesi</h2>") && b.k.kopya[1].includes("<strong>60 gün</strong>"));
  for (const f of ["kopyaKur(", "indirKur("]) assert.ok(kes(B, "function " + f).includes("govdeBitir();if(!st.md)return;"), f);
});

test("b4) boş alan uygulanmaz: uyarı + aria-invalid, taslak ve çıktı son dolu hâlde; Önizleme'ye dönünce alan o hâle döner (TR + EN)", () => {
  for (const en of [false, true]) {
    const b = hazir({ en }); b.$("#bl-sekme-md").click(); const son = b.k.sonMetin.length;
    const M = en ? "The post can’t be empty. Copying and sending use the last version that had text." : "Yazı boş kalamaz. Kopyalarken ve gönderirken yazının son hâli kullanılır.";
    b.yaz("#bl-md-girdi", "  \n ");
    assert.equal(b.S.blogKopru.govde(), METIN); assert.equal(b.$("#bl-md-not").hidden, false);
    assert.equal(b.$("#bl-md-not").textContent, M); assert.deepEqual(b.k.durum.filter((x) => x === M), [M], "inceleme 3: boşa geçişte bir kez duyurulur");
    b.yaz("#bl-md-girdi", ""); assert.equal(b.k.durum.filter((x) => x === M).length, 1, "boş kaldıkça yeniden duyurulmaz");
    assert.equal(b.$("#bl-md-girdi").getAttribute("aria-invalid"), "true");
    b.ilerle(250); assert.equal(b.k.sonMetin.length, son); assert.equal(b.h2().length, 3);
    b.$("#bl-sekme-onizle").click(); assert.equal(b.$("#bl-md-girdi").value, METIN); assert.equal(b.$("#bl-md-not").hidden, true); assert.equal(b.$("#bl-md-girdi").getAttribute("aria-invalid"), null);
  }
});

test("b5) İlk hâline dön: gövde ilk hâline, not gizlenir, odak alanda; tek bildirim + Geri al düzenlemeyi geri getirir; yeni taslakta Geri al bir şey yapmaz", () => {
  const b = hazir(); b.$("#bl-sekme-md").click(); b.yaz("#bl-md-girdi", YENI); b.ilerle(250);
  b.$("#bl-govde-ilk").focus(); b.$("#bl-govde-ilk").click();
  assert.equal(b.S.blogKopru.govde(), METIN); assert.equal(b.$("#bl-md-girdi").value, METIN); assert.equal(b.h2().length, 3);
  assert.equal(b.$("#bl-govde-not").hidden, true); assert.equal(b.doc.activeElement, b.$("#bl-md-girdi"), "odak gizlenen düğmede kalmaz");
  assert.equal(b.k.sonMetin.at(-1)[1], METIN);
  const t = b.k.ckToast.at(-1); assert.equal(t.o.metin, "Yazının ilk hâli geri geldi."); assert.equal(t.o.eylem, "Geri al");
  t.o.eylemFn(); assert.equal(b.S.blogKopru.govde(), YENI); assert.equal(b.$("#bl-govde-not").hidden, false); assert.equal(b.h2().length, 4);
  /* yeni taslak geldikten sonra eski Geri al dokunmaz */
  b.$("#bl-govde-ilk").click(); const t2 = b.k.ckToast.at(-1);
  b.cfg().goster(TASLAK({ text: "## Başka\n\nYeni yazı." }), { topic: "y" }); assert.equal(t2.kapandi, true, "yeni taslakta bildirim kapanır");
  t2.o.eylemFn(); assert.equal(b.S.blogKopru.govde(), "## Başka\n\nYeni yazı.");
  const e = hazir({ en: true }); e.$("#bl-sekme-md").click(); e.yaz("#bl-md-girdi", YENI); e.ilerle(250); e.$("#bl-govde-ilk").click();
  assert.deepEqual([e.k.ckToast.at(-1).o.metin, e.k.ckToast.at(-1).o.eylem], ["The original text is back.", "Undo"]);
});

test("b6) geri gelen kayıt (yenileme / aynı tarayıcı): düzenlenmiş metin + kabuğun 'sunucu' alanı → not görünür, İlk hâline dön Geçmiş'teki metne döner", () => {
  const b = kurB(); b.basla();
  b.cfg().goster({ drafts: [{ ...TASLAK().drafts[0], text: YENI, sunucu: METIN }], draft_ids: [9] }, { topic: "x" }, { geri: true });
  assert.equal(b.$("#bl-md-girdi").value, YENI); assert.equal(b.h2().length, 4); assert.equal(b.$("#bl-govde-not").hidden, false);
  b.$("#bl-govde-ilk").click(); assert.equal(b.S.blogKopru.govde(), METIN); assert.equal(b.$("#bl-govde-not").hidden, true);
  /* Geçmiş'e kaydı olmayan taslak (id yok): not yalnız ilk cümle */
  const c = kurB(); c.basla();
  c.cfg().goster({ drafts: [{ ...TASLAK().drafts[0], text: YENI, sunucu: METIN }], draft_ids: [] }, { topic: "x" }, { geri: true });
  assert.equal(c.$("#bl-govde-not-m").textContent, "Düzenlemen bu tarayıcıda.");
  /* 'sunucu' yoksa gelen metin ilk hâldir */
  const d = kurB(); d.basla(); d.cfg().goster(TASLAK(), { topic: "x" }, { geri: true }); assert.equal(d.$("#bl-govde-not").hidden, true);
});

test("b7) medya kaydı: Geçmiş'e giden kopya (sunucu:true) gövde işareti taşımaz; yerel kayıt düzenlenmişse blog.gd = 1 (kabuk sonFarkli 'Geri al' sunar)", () => {
  const b = hazir();
  assert.ok(!("gd" in b.cfg().sonAl().blog));
  b.$("#bl-sekme-md").click(); b.yaz("#bl-md-girdi", YENI); b.ilerle(250);
  assert.equal(b.cfg().sonAl().blog.gd, 1); assert.equal(b.cfg().sonAl({ kucuk: true }).blog.gd, 1); assert.ok(!("gd" in b.cfg().sonAl({ sunucu: true }).blog));
  for (const [, m] of b.k.medya) assert.ok(!("gd" in m.blog));
  assert.ok(B.includes("function kaydet(){S.sonGuncelle();if(st.id!=null)S.medyaKaydet(st.id,sonAl({sunucu:true}));brifTazele()}"));
  assert.equal((B.match(/S\.medyaKaydet\(st\.id,sonAl\(\{sunucu:true\}\)\)/g) || []).length, (B.match(/S\.medyaKaydet\(/g) || []).length, "her medyaKaydet sunucu kopyası");
  /* kabuk: sonFarkli medya JSON'u karşılaştırır; sonMetin metni ve ilk hâli ('sunucu') yazar (kabuk dosyası değişmedi) */
  assert.ok(KABUK.includes("function sonFarkli(y,k){") && KABUK.includes("function sonMetin(i,text,id,sunucu){"));
});

test("b8) SEO kontrolünde ara başlık / anahtar sözcük uyarısı \"Metni düzenle\": Markdown açılır, odak alanda; tamam satırlarda eylem yok", () => {
  for (const en of [false, true]) {
    const b = kurB({ en }); b.basla(); b.cfg().goster(TASLAK({ text: "## Tek bölüm\n\nKısa." }), { topic: "x", keyword: "müşteri kaybı" });
    const l = b.liste(), h2 = l.find((x) => x.k === "h2");
    assert.equal(h2.d, "uyari"); assert.equal(h2.e.textContent, en ? "Edit the text" : "Metni düzenle");
    for (const x of l.filter((x) => x.k === "kw-giris" || x.k === "kw-h2")) assert.equal(x.e && x.e.textContent, en ? "Edit the text" : "Metni düzenle", x.k);
    for (const x of l.filter((x) => x.d === "ok")) assert.equal(x.e, null, x.k);
    h2.e.click(); assert.deepEqual(b.sekme(), ["false:-1", "true:0"]); assert.equal(b.doc.activeElement, b.$("#bl-md-girdi"));
  }
  const t = hazir(); assert.equal(t.liste().find((x) => x.k === "h2").e, null, "3 ara başlık: tamam");
});

test("b9) temizle: alan boş, not gizli, Önizleme seçili; isaretGit ve altGit önce önizlemeyi açar; adım 'Oku ve düzenle' kâğıt kartına, odak seçili sekmeye", () => {
  const b = hazir(); b.$("#bl-sekme-md").click(); b.yaz("#bl-md-girdi", YENI); b.ilerle(250);
  b.cfg().temizle();
  assert.equal(b.$("#bl-md-girdi").value, ""); assert.equal(b.$("#bl-govde-not").hidden, true); assert.deepEqual(b.sekme(), ["true:0", "false:-1"]);
  assert.ok(kes(B, "function isaretGit(").startsWith("function isaretGit(){\n  onizleAc();"));
  assert.ok(kes(B, "function altGit(").includes("onizleAc();"));
  assert.ok(B.includes("function adimHedef(ad){if(ad==='okur')return $('#bl-kagit')||$('#bl-okur');"));
  assert.ok(B.includes("var o=ad==='yayin'&&$('#bl-yy-h')||ad==='okur'&&secSekme()||h;"));
  assert.ok(B.includes("if(o.tagName!=='BUTTON'&&!o.hasAttribute('tabindex'))"), "sekmenin gezici tabindex'i bozulmaz");
});

test("b10) ara başlığı silinen bölümün görseli yazıda yer almaz: alt metin kontrolü ve altGit yalnız yerleşmiş görselleri sayar (g.yer korunur)", () => {
  const ctx = { st: { B: [{ t: "h2" }, { t: "p" }, { t: "h2" }] } };
  vm.createContext(ctx); vm.runInContext(kes(B, "function h2Say(") + "\n" + kes(B, "function yerde("), ctx);
  assert.equal(ctx.yerde({ k: -1 }), true, "kapak"); assert.equal(ctx.yerde({ k: 1 }), true); assert.equal(ctx.yerde({ k: 2 }), false);
  assert.ok(kes(B, "function kontroller(").includes("var fs=g.yer.filter(function(y){return y.f&&yerde(y)})"));
  assert.ok(kes(B, "function altGit(").includes("if(g.yer[i].f&&yerde(g.yer[i])&&!altVar(g.yer[i].f))"));
  assert.ok(B.includes("var gs=$('#bl-md-gorsel');if(gs)gs.hidden=!gSay();"), "inceleme 4: görsel varken ipucu 'Bölüm görselleri ara başlık sırasına göre yerleşir'");
});

test("b12) inceleme 1: Geçmiş'ten açılışta (aynı ya da ileri sunucu saati) aynı taslağın yerel düzenlemesi korunur; başka taslak, başka dil, farklı ilk hâl korunmaz", () => {
  const SATIR = (o = {}) => ({ id: 9, platform: "blog", body: "B2B SaaS’ta müşteri kaybını azaltmanın 7 yolu\n\n" + METIN, meta: JSON.stringify({ desc: "Kısa." }), ...o });
  const KAYIT = (o = {}, d = {}) => JSON.stringify({ v: 1, ts: 1, lang: "tr", r: { drafts: [{ title: "x", meta: "", text: YENI, sunucu: METIN, ...d }], draft_ids: [9] }, q: {}, media: null, ...o });
  for (const en of [false, true]) {
    const b = kurB({ en }); b.basla(); const cv = b.cfg().taslakCevir;
    assert.deepEqual({ ...cv(SATIR()) }, { title: "B2B SaaS’ta müşteri kaybını azaltmanın 7 yolu", meta: "Kısa.", text: METIN }, "yerel kayıt yok: Geçmiş'teki metin");
    b.k.depo["studyo-son-blog"] = KAYIT({ lang: en ? "en" : "tr" });
    const x = cv(SATIR());
    assert.equal(x.text, YENI); assert.equal(x.sunucu, METIN); assert.equal(x.meta, "Kısa.");
    /* sayfa bu kaydı çizince not görünür, İlk hâline dön Geçmiş'teki metne döner */
    b.cfg().goster({ drafts: [x], draft_ids: [9] }, { topic: "x" }, { geri: true });
    assert.equal(b.$("#bl-md-girdi").value, YENI); assert.equal(b.$("#bl-govde-not").hidden, false);
    b.$("#bl-govde-ilk").click(); assert.equal(b.S.blogKopru.govde(), METIN);
    for (const [ad, k] of [["başka taslak", KAYIT({ lang: en ? "en" : "tr", r: { drafts: [{ text: YENI, sunucu: METIN }], draft_ids: [8] } })],
      ["başka dil", KAYIT({ lang: en ? "tr" : "en" })], ["Geçmiş'teki metin değişmiş", KAYIT({ lang: en ? "en" : "tr" }, { sunucu: "## Eski\n\nBaşka." })],
      ["düzenleme yok", KAYIT({ lang: en ? "en" : "tr" }, { text: METIN })], ["bozuk kayıt", "{"]]) {
      b.k.depo["studyo-son-blog"] = k; const y = cv(SATIR()); assert.equal(y.text, METIN, ad); assert.ok(!("sunucu" in y), ad);
    }
    assert.equal(cv({ ...SATIR(), platform: "linkedin" }), null);
  }
  /* kabuk sırası: taslakCevir sonOku'dan önce çağrılır; dr kayda olduğu gibi girer (kabuk dosyası değişmedi) */
  const ta = kes(KABUK, "function taslakAc(");
  assert.ok(ta.indexOf("dr=cfg.taslakCevir(x)") < ta.indexOf("sonOku()") && ta.includes("r:{drafts:[dr],"));
});

test("b13) inceleme 2: görsel notu kâğıt kartının önünde (sekmelerin üstü), Markdown sekmesinde de görünür", () => {
  const b = hazir(); b.$("#bl-sekme-md").click();
  assert.ok(kes(B, "function gKutu(").includes("var ok=$('#bl-kagit')||$('.bl-okur');"));
  const ctx = { $: (s) => (s === "#bl-kagit" ? b.$("#bl-kagit") : s === ".bl-okur" ? b.$(".bl-okur") : b.$(s)), el: (t, c) => { const e = b.doc.createElement(t); if (c) e.className = c; return e; } };
  vm.createContext(ctx); vm.runInContext(kes(B, "function gKutu("), ctx);
  const n = ctx.gKutu(); assert.equal(n.parentNode, b.$("#bl-kagit").parentNode); assert.equal(n.nextSibling, b.$("#bl-kagit"));
  let u = n.parentNode; while (u && u !== b.doc.body) { assert.ok(!u.hidden, "gizli ata yok"); u = u.parentNode; }
});

test("b11) güvenlik ve kapsam: byux13 bölümü makaleCiz ile çizer (innerHTML, satır içi stil, adres değişikliği yok); kabuk değişmedi; ağ çağrısı yok", () => {
  const i = B.indexOf("/* ---- byux13 (B5"), j = B.indexOf("/* ---- görsel yardımcıları ---- */");
  assert.ok(i > 0 && j > i); const s = B.slice(i, j);
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|\.style\.|style=|location\.|history\.|fetch\(|S\.al\(|medyaKaydet/.test(s));
  assert.ok(kes(B, "function govdeUygula(").includes("makaleCiz();"));
  assert.ok(kes(B, "function govdeGirdi(").includes("st.md=v;st.B=ayristir(v);st.html=htmlTam();"));
  assert.ok(!/\.innerHTML\s*=|insertAdjacentHTML/.test(B), "dosyada HTML dizesi yazımı yok");
  assert.ok(B.includes("alanKur();mdKur();"));
});

/* ---------- c) CSS ---------- */
test("c1) studyo-blog.css: byux13 kuralları .bl-sayfa altında; .bo-* / !important / amber yok; alan 16 px; basılı sayfada yalnız önizleme; forced-colors", () => {
  const i = C.indexOf("/* --- byux13 (B5"); assert.ok(i > 0);
  const s = C.slice(i);
  for (const r of s.split("\n").filter((x) => /^\s*[.#a-z]/.test(x) && x.includes("{"))) assert.ok(r.trim().startsWith(".bl-sayfa"), r);
  assert.ok(!/\.bo-|!important|--accent|--amber|#ffb71b/i.test(s));
  assert.ok(s.includes(".bl-sayfa textarea.bl-md-girdi{") && /textarea\.bl-md-girdi\{[^}]*font:var\(--t-16\)/.test(s));
  assert.ok(C.includes(".bl-sayfa :is(.bl-gorunum,.bl-govde-not,#bl-p-md){display:none}") && C.includes(".bl-sayfa #bl-p-onizle{display:block}"));
  assert.ok(C.includes(".bl-sayfa .bl-kagit{border-color:CanvasText}"));
});
