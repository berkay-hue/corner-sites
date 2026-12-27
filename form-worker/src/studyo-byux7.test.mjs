// node --test src/studyo-byux7.test.mjs — 27.12 Blog yazısı byux7 (byux YOL §1 byux7): başlık ve meta düzenleme, meta kalıcılığı. Yalnız istemci.
// a) blog.html + en/blog.html: SEO kartında "Başlık" (textarea.st-girdi rows 1, maxlength 90; inceleme 3) ve "Meta açıklama" (textarea rows 2, maxlength 160); etiket for=,
//    ölçer sayısı + öğüt aria-describedby; "Önerilen başlığa dön" / "Önerilen açıklamaya dön" btn-metin, gizli; satır içi stil yok.
//    ?v studyo-blog.js, studyo-blog-yayin.js, studyo-blog.css (Blog TR + EN, Otomatik blog TR + EN) güncel sürümde (sonraki fazlar yükseltir); eski sürüm hiçbir HTML'de yok.
// b) studyo-blog.js (vm + küçük sahte DOM, tüm dosya çalışır): alan → st (tek kaynak) → kâğıt başı, önizleme, ölçer, Markdown/HTML ilk satır, köprü
//    (baslik/meta; kimlik = önerilen başlık), kayıt (sonGuncelle + medyaKaydet). Boş başlık/meta öğüdü; byux1 nötr ölçer (kayıtta meta yok) korunur.
//    "Önerilene dön" + kit Geri al (yeni yazımda bildirim kapanır; başka taslakta Geri al etkisiz). Meta'da Enter satır açmaz.
//    Yol A: sonAl görselsizde de döner (blog.title/meta); yeni taslakta bir kez medyaKaydet; sonVer kayıttaki başlık/metayı kurar (eski kayıt dokunulmaz);
//    12 foto + uzun başlık/meta ≤ 8192 bayt; temizle alanları boşaltır.
// c) studyo-blog-yayin.js: gönderim kaydının anahtarı önerilen başlık (köprü kimlik): başlık düzenlenince "Gönderildi" kalkar ama kayıt kaybolmaz,
//    gönderimde "yeniden gönderilsin mi?" sorulur, push başlığı düzenlenmiş başlık; başlık geri alınınca yine "Gönderildi". Düzenlenmemiş yazıda içerik
//    özeti eskisiyle aynı. Başlık değişince bayat LinkedIn kutusu kalkar.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const SITE = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, SITE), "utf8");
const H = oku("blog.html"), HE = oku("en/blog.html");
const B = oku("assets/studyo-blog.js"), Y = oku("assets/studyo-blog-yayin.js"), SB = oku("assets/studyo-blog.css");
const bekle = (ms = 0) => new Promise((r) => setTimeout(r, ms));

/* ---------- küçük sahte DOM (byux1/byux4 ile aynı; olay nesnesi özellikleri taşır, preventDefault işaretlenir) ---------- */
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

/* ---------- a) HTML ---------- */
test("a1) SEO kartı alanları: etiket for=, başlık textarea rows 1 maxlength 90, textarea rows 2 / maxlength 160, describedby sayı + öğüt, gizli 'Önerilene dön' (TR + EN)", () => {
  for (const [h, en] of [[H, false], [HE, true]]) {
    const i = h.indexOf('<section class="bl-snip"'), j = h.indexOf("</section>", i), k = h.slice(i, j);
    assert.ok(k.includes(`<label for="bl-baslik-girdi">${en ? "Title" : "Başlık"}</label><span class="bl-olc-sayi" id="bl-baslik-sayi"></span>`));
    assert.ok(k.includes(`<textarea class="st-girdi bl-alan bl-alan-tek" id="bl-baslik-girdi" rows="1" maxlength="90" autocomplete="off" placeholder="${en ? "The post’s title" : "Yazının başlığı"}" aria-describedby="bl-baslik-sayi bl-baslik-durum"></textarea>`));
    assert.ok(!k.includes('<input class="st-girdi bl-alan"'), "başlık tek satırlık input değil (dar ekranda kesilirdi)");
    assert.ok(k.includes(`<label for="bl-meta-girdi">${en ? "Meta description" : "Meta açıklama"}</label><span class="bl-olc-sayi" id="bl-meta-sayi"></span>`));
    assert.ok(k.includes(`<textarea class="st-girdi bl-alan" id="bl-meta-girdi" rows="2" maxlength="160" placeholder="${en ? "1–2 sentences shown under the title in search results" : "Arama sonucunda başlığın altında görünen 1–2 cümle"}" aria-describedby="bl-meta-sayi bl-meta-durum"></textarea>`));
    assert.ok(k.includes('<p class="bl-olc-durum" id="bl-baslik-durum"></p>') && k.includes('<p class="bl-olc-durum" id="bl-meta-durum"></p>'));
    for (const [id, t] of [["bl-baslik-oneri", en ? "Back to the suggested title" : "Önerilen başlığa dön"], ["bl-meta-oneri", en ? "Back to the suggested description" : "Önerilen açıklamaya dön"]]) {
      const m = k.match(new RegExp(`<button type="button" class="btn btn-metin bl-oneri" id="${id}" hidden><svg class="ikon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">.*?</svg><span>${t}</span></button>`));
      assert.ok(m, id);
    }
    assert.ok(!/style=/.test(k), "satır içi stil yok");
    /* sıra: önizleme, sonra alanlar (yazdıkça yukarıdaki önizleme değişir) */
    assert.ok(k.indexOf('id="bl-snip-meta"') < k.indexOf('id="bl-baslik-girdi"') && k.indexOf('id="bl-baslik-girdi"') < k.indexOf('id="bl-meta-girdi"'));
  }
});

test("a2) ?v: studyo-blog.js + studyo-blog-yayin.js (TR + EN), studyo-blog.css (4 sayfa) güncel sürümde; eski sürüm hiçbir HTML'de yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, SITE))) { const p = d + a; if (statSync(new URL(p, SITE)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  let sb = 0, bj = 0, yy = 0;
  for (const p of html) {
    const h = oku(p);
    assert.doesNotMatch(h, /\/assets\/studyo-blog\.css\?v=f(1[0-9]|2[0-9]|3[0-3])"|\/assets\/studyo-blog\.js\?v=f(1[0-9]|2[0-3])"|\/assets\/studyo-blog-yayin\.js\?v=f([1-9]|1[01])"/, p);
    sb += (h.match(/\/assets\/studyo-blog\.css\?v=f47"/g) || []).length; bj += (h.match(/\/assets\/studyo-blog\.js\?v=f38"/g) || []).length; yy += (h.match(/\/assets\/studyo-blog-yayin\.js\?v=f18"/g) || []).length;
  }
  assert.deepEqual([sb, bj, yy], [4, 2, 2]);
  for (const p of ["blog.html", "en/blog.html"]) { const h = oku(p); assert.ok(h.includes('<script src="/assets/studyo-blog.js?v=f38" defer></script>') && h.includes('<script src="/assets/studyo-blog-yayin.js?v=f18" defer></script>'), p); }
  for (const p of ["blog.html", "en/blog.html", "blog-otomatik.html", "en/blog-autopilot.html"]) assert.ok(oku(p).includes('<link rel="stylesheet" href="/assets/studyo-blog.css?v=f47">'), p);
});

test("a3) CSS: kurallar .bl-sayfa altında (.bo-* yok); ölçer tek sütun; meta alanı 2 satırdan 6 satıra (field-sizing); ad etiketi label; --accent yok", () => {
  const i = SB.indexOf("/* byux7 (A4-1a)"), b = SB.slice(i, SB.indexOf("\n\n", i));
  assert.ok(i > 0);
  for (const s of b.split("\n").filter((x) => x.includes("{"))) assert.ok(/^\.bl-sayfa /.test(s) && !/\.bo-/.test(s), s);
  assert.ok(b.includes(".bl-sayfa .bl-olcer{grid-template-columns:minmax(0,1fr);row-gap:var(--s4)}"));
  assert.ok(b.includes(".bl-sayfa textarea.bl-alan{min-height:calc(var(--ck-lh-16) * 2 + var(--s2) * 2 + 2px);max-height:calc(var(--ck-lh-16) * 6 + var(--s2) * 2 + 2px);field-sizing:content;resize:vertical}"));
  assert.ok(b.includes(".bl-sayfa textarea.bl-alan-tek{min-height:var(--kontrol);max-height:calc(var(--ck-lh-16) * 3 + var(--s2) * 2 + 2px);resize:none}"));
  assert.ok(b.indexOf("textarea.bl-alan{") < b.indexOf("textarea.bl-alan-tek{"), "başlık kuralı meta kuralından sonra (min-height ezer)");
  assert.ok(SB.includes(".bl-sayfa .bl-snip-ad b,.bl-sayfa .bl-olc-ust>label{"));
  assert.doesNotMatch(b, /var\(--(accent|on-accent)/);
});

/* ---------- b) studyo-blog.js ---------- */
function kurB({ en = false, ck = true } = {}) {
  const doc = belge(en), el = yap(doc), b = doc.body;
  ekle(doc, b, "button#uret", ["span"]); ekle(doc, b, "textarea#konu"); ekle(doc, b, "p#aktarim-not.not").hidden = true;
  const olc = (ad, alan) => [`div#bl-olc-${ad}.bl-olc`, [["div.bl-olc-ust", ["label", `span#bl-${ad}-sayi.bl-olc-sayi`]], `${alan}#bl-${ad}-girdi.st-girdi.bl-alan`, ["div.bl-cubuk", ["span"]], `p#bl-${ad}-durum.bl-olc-durum`, [`button#bl-${ad}-oneri.btn.btn-metin.bl-oneri`, ["span"]]]];
  ekle(doc, b, "div.st-sonuc", [["p#bl-bilgi.bl-bilgi"], ["div.bl-ana", [["article.bl-okur", ["div#bl-makale.bl-makale"]], ["div.bl-dok", [
    "p#cubuk-not.st-cubuk-not.not", ["div.st-arac", [["button#bl-kopya-md", ["span"]], ["button#bl-kopya-html", ["span"]], ["button#bl-indir", ["span"]], ["button#bl-video", ["span"]]]]]]]],
  ["aside.bl-yan", [["section.bl-snip", ["p#bl-snip-baslik", "p#bl-snip-meta", "span#bl-snip-url", "i#bl-snip-harf", ["div.bl-olcer", [olc("baslik", "textarea"), olc("meta", "textarea")]]]]]]]);
  for (const id of ["#bl-baslik-oneri", "#bl-meta-oneri"]) b.querySelector(id).hidden = true;
  const k = { toast: [], ckToast: [], durum: [], pano: [], son: 0, medya: [] }; let cfg = null;
  const S = {
    T: (tr, e) => (en ? e : tr), $: (s, r) => (r || b).querySelector(s), el, dil: () => (en ? "en" : "tr"), kaydet(c) { cfg = c; },
    cp: (s) => Array.from(String(s || "")).length, mesgulAyar() {}, sonGuncelle() { k.son++; }, medyaKaydet(id, m) { k.medya.push([id, JSON.parse(JSON.stringify(m))]); }, olay() {},
    depo: () => null, toast(m) { k.toast.push(m); }, durum(m) { k.durum.push(m); }, kopyala(t, ok) { k.pano.push(t); ok(); },
    oturumJeton: () => null, al() { return new Promise(() => {}); }, taslakAc() {}, stokSrc: (f) => (f && f.src && f.src.medium) || "", stokDurum: () => "kapali", stokKunye: () => el("span", null, "Pexels"), stokKunyeHtml: () => "Pexels", stokKunyeMd: () => "Pexels",
  };
  const ctx = { Studyo: S, document: doc, Event: class { constructor(t) { this.type = t; } }, Blob, URL: { createObjectURL: () => "blob:x", revokeObjectURL() {} }, TextEncoder,
    setTimeout, clearTimeout, Promise, Array, Math, String, Number, JSON, Date, Object, RegExp, Error };
  ctx.window = ctx;
  if (ck) ctx.ck = { toast(o) { const t = { o, kapali: false, el: { isConnected: true }, kapat() { t.kapali = true; t.el.isConnected = false; } }; k.ckToast.push(t); return t; } };
  vm.createContext(ctx); vm.runInContext(B, ctx);
  const $ = (s) => b.querySelector(s);
  const yaz = (sec, v) => { const g = $(sec); g.value = v; g.dispatchEvent({ type: "input" }); };
  return { doc, S, k, cfg: () => cfg, $, yaz, basla() { cfg.basla(); } };
}
const TASLAK = (o = {}) => ({ drafts: [{ angle: "blog", title: "Müşteri kaybını azaltmanın yolları", meta: "B2B ekipleri için kısa, uygulanabilir bir müşteri kaybı rehberi; ilk 30 gün, kullanım verisi ve erken temas.", text: "## Giriş\n\nİlk paragraf.\n\n## Sonuç\n\nSon.", ...o }], draft_ids: [9] });
const md1 = (b) => { b.$("#bl-kopya-md").click(); return b.k.pano.pop().split("\n")[0]; };
const html1 = (b) => { b.$("#bl-kopya-html").click(); return b.k.pano.pop().split("\n")[0]; };

test("b1) sonuç gelince alanlar dolar (başlık + meta), 'Önerilene dön' gizli; köprü kimlik = önerilen başlık", () => {
  for (const en of [false, true]) {
    const b = kurB({ en }); b.basla(); b.cfg().goster(TASLAK(), { topic: "x" }, { geri: true });
    assert.equal(b.$("#bl-baslik-girdi").value, "Müşteri kaybını azaltmanın yolları"); assert.equal(b.$("#bl-meta-girdi").value, TASLAK().drafts[0].meta);
    assert.equal(b.$("#bl-baslik-oneri").hidden, true); assert.equal(b.$("#bl-meta-oneri").hidden, true);
    assert.equal(b.S.blogKopru.kimlik(), "Müşteri kaybını azaltmanın yolları");
  }
});

test("b2) başlık yazınca: kâğıt, önizleme, ölçer, Markdown/HTML ilk satırı, köprü ve kayıt aynı değeri taşır; kimlik değişmez; 'Önerilen başlığa dön' görünür", () => {
  const b = kurB(); b.basla(); b.cfg().goster(TASLAK(), { topic: "x" }, { geri: true });
  const son0 = b.k.son;
  b.yaz("#bl-baslik-girdi", "  Müşteri  kaybını yarıya indiren 7 adım ");
  const y = "Müşteri kaybını yarıya indiren 7 adım";
  assert.equal(b.$("#bl-makale .bl-baslik").textContent, y); assert.equal(b.$("#bl-snip-baslik").textContent, y);
  assert.equal(b.$("#bl-olc-baslik .bl-olc-sayi").textContent, "37 / 60"); assert.equal(b.$("#bl-olc-baslik").getAttribute("data-d"), "ok");
  assert.equal(md1(b), "# " + y); assert.equal(html1(b), "<h1>" + y + "</h1>");
  assert.equal(b.S.blogKopru.baslik(), y); assert.equal(b.S.blogKopru.kimlik(), "Müşteri kaybını azaltmanın yolları");
  assert.ok(b.$("#bl-snip-url").textContent.endsWith(" › blog › musteri-kaybini-yariya-indiren-7-adim"));
  assert.ok(b.k.son > son0, "son kayıt güncellendi");
  const m = b.k.medya.pop(); assert.equal(m[0], 9); assert.equal(m[1].blog.title, y);
  assert.equal(b.$("#bl-baslik-girdi").value, "  Müşteri  kaybını yarıya indiren 7 adım ", "alan değeri yazarken yeniden yazılmaz (imleç)");
  assert.equal(b.$("#bl-baslik-oneri").hidden, false); assert.equal(b.$("#bl-meta-oneri").hidden, true);
  /* kâğıt başı yeniden yazılır, gövde yeniden çizilmez (aynı düğümler) */
  const h2 = b.$("#bl-makale").querySelectorAll("h2").find((x) => x.textContent === "Giriş");
  b.yaz("#bl-baslik-girdi", "Yeni");
  assert.equal(b.$("#bl-makale").querySelectorAll("h2").find((x) => x.textContent === "Giriş"), h2);
  assert.equal(b.$("#bl-makale").cocuk[0].className, "bl-baslik");
});

test("b3) meta yazınca: kâğıt özeti, önizleme, ölçer, köprü; boş başlık ve boş meta öğüdü (alan var: O12), kâğıtta boş başlık/özet çizilmez (TR + EN)", () => {
  for (const en of [false, true]) {
    const b = kurB({ en }); b.basla(); b.cfg().goster(TASLAK(), { topic: "x" }, { geri: true });
    b.yaz("#bl-meta-girdi", "Kısa\nmeta");
    assert.equal(b.$("#bl-makale .bl-ozet").textContent, "Kısa meta"); assert.equal(b.$("#bl-snip-meta").textContent, "Kısa meta");
    assert.equal(b.$("#bl-olc-meta .bl-olc-sayi").textContent, "9 / 160"); assert.equal(b.$("#bl-olc-meta").getAttribute("data-d"), "kisa");
    assert.equal(b.S.blogKopru.meta(), "Kısa meta"); assert.equal(b.$("#bl-meta-oneri").hidden, false);
    b.yaz("#bl-meta-girdi", " ");
    assert.equal(b.$("#bl-makale .bl-ozet"), null); assert.equal(b.$("#bl-olc-meta").getAttribute("data-d"), "bos");
    assert.equal(b.$("#bl-olc-meta .bl-olc-durum").textContent, en ? "Empty; write 1–2 sentences to show under the title in search results." : "Boş; arama sonucunda başlığın altında görünecek 1–2 cümle yaz.");
    b.yaz("#bl-baslik-girdi", "");
    assert.equal(b.$("#bl-makale .bl-baslik"), null); assert.equal(b.$("#bl-olc-baslik").getAttribute("data-d"), "bos");
    assert.equal(b.$("#bl-olc-baslik .bl-olc-durum").textContent, en ? "The title is empty; give the post a title." : "Başlık boş; yazıya bir başlık yaz.");
    assert.equal(md1(b), "## Giriş", "başlıksız Markdown");
    b.yaz("#bl-baslik-girdi", "Geri geldi");
    assert.equal(b.$("#bl-makale").cocuk[0].textContent, "Geri geldi"); assert.equal(b.$("#bl-makale").cocuk[0].id, "bl-baslik");
  }
});

test("b4) byux1 nötr ölçer korunur: kayıtta meta yoksa (Geçmiş) nötr metin + davet (inceleme 4), alan boş; meta yazılınca normal ölçer, silinince yine nötr", () => {
  for (const en of [false, true]) {
    const b = kurB({ en }); b.basla(); b.cfg().goster(TASLAK({ meta: "" }), { topic: "x" }, { geri: true });
    assert.equal(b.$("#bl-olc-meta").getAttribute("data-d"), "yok"); assert.equal(b.$("#bl-olc-meta .bl-olc-durum").textContent, en ? "No meta description in this record; you can write 1–2 sentences." : "Bu kayıtta meta açıklama yok; 1–2 cümle yazabilirsin.");
    assert.equal(b.$("#bl-meta-girdi").value, ""); assert.equal(b.$("#bl-meta-oneri").hidden, true, "önerilen meta bilinmiyor: dönüş yok");
    b.yaz("#bl-meta-girdi", "Yeni açıklama");
    assert.equal(b.$("#bl-olc-meta .bl-olc-sayi").textContent, "13 / 160"); assert.equal(b.$("#bl-meta-oneri").hidden, true);
    b.yaz("#bl-meta-girdi", "");
    assert.equal(b.$("#bl-olc-meta").getAttribute("data-d"), "yok"); assert.match(b.$("#bl-olc-meta .bl-olc-durum").textContent, en ? /you can write 1–2 sentences\.$/ : /1–2 cümle yazabilirsin\.$/);
  }
});

test("b5) 'Önerilen başlığa dön': ilk değer geri gelir, odak alanda, tek duyuru kit Geri al bildirimi; Geri al düzenlemeyi döndürür (TR + EN)", () => {
  for (const en of [false, true]) {
    const b = kurB({ en }); b.basla(); b.cfg().goster(TASLAK(), { topic: "x" }, { geri: true });
    b.yaz("#bl-baslik-girdi", "Benim başlığım");
    b.$("#bl-baslik-oneri").click();
    assert.equal(b.$("#bl-baslik-girdi").value, "Müşteri kaybını azaltmanın yolları"); assert.equal(b.$("#bl-makale .bl-baslik").textContent, "Müşteri kaybını azaltmanın yolları");
    assert.equal(b.$("#bl-baslik-oneri").hidden, true); assert.equal(b.doc.activeElement, b.$("#bl-baslik-girdi"));
    assert.equal(b.k.ckToast.length, 1); const t = b.k.ckToast[0];
    assert.equal(t.o.metin, en ? "The suggested title is back." : "Önerilen başlık geri geldi."); assert.equal(t.o.eylem, en ? "Undo" : "Geri al"); assert.equal(t.o.odakGeri, b.$("#bl-baslik-girdi"));
    assert.deepEqual(b.k.durum, [], "S.durum yazılmaz"); assert.deepEqual(b.k.toast, []);
    t.o.eylemFn();
    assert.equal(b.$("#bl-baslik-girdi").value, "Benim başlığım"); assert.equal(b.S.blogKopru.baslik(), "Benim başlığım"); assert.equal(b.$("#bl-snip-baslik").textContent, "Benim başlığım");
    /* meta için de aynı */
    b.yaz("#bl-meta-girdi", "Benim açıklamam"); b.$("#bl-meta-oneri").click();
    assert.equal(b.S.blogKopru.meta(), TASLAK().drafts[0].meta); assert.equal(b.k.ckToast[1].o.metin, en ? "The suggested description is back." : "Önerilen açıklama geri geldi.");
  }
});

test("b6) Geri al bildirimi: alana yeniden yazınca kapanır (eylem etkisiz); başka taslak gelince Geri al bir şey yapmaz; kit yoksa kabuk bildirimi", () => {
  const b = kurB(); b.basla(); b.cfg().goster(TASLAK(), { topic: "x" }, { geri: true });
  b.yaz("#bl-baslik-girdi", "A"); b.$("#bl-baslik-oneri").click();
  const t = b.k.ckToast[0]; b.yaz("#bl-baslik-girdi", "B");
  assert.equal(t.kapali, true); t.o.eylemFn(); assert.equal(b.S.blogKopru.baslik(), "B");
  b.yaz("#bl-baslik-girdi", "C"); b.$("#bl-baslik-oneri").click(); const t2 = b.k.ckToast[1];
  b.cfg().goster(TASLAK({ title: "Başka yazı" }), { topic: "y" }, { geri: true });
  assert.equal(t2.kapali, true); t2.o.eylemFn(); assert.equal(b.S.blogKopru.baslik(), "Başka yazı");
  const c = kurB({ ck: false }); c.basla(); c.cfg().goster(TASLAK(), { topic: "x" }, { geri: true });
  c.yaz("#bl-baslik-girdi", "A"); c.$("#bl-baslik-oneri").click(); assert.deepEqual(c.k.toast, ["Önerilen başlık geri geldi."]);
});

test("b7) başlık ve meta alanında Enter satır açmaz (IME bileşimi hariç)", () => {
  const b = kurB(); b.basla();
  for (const id of ["#bl-baslik-girdi", "#bl-meta-girdi"]) {
    const m = b.$(id);
    assert.equal(m.dispatchEvent({ type: "keydown", key: "Enter" }).defaultPrevented, true, id);
    assert.equal(m.dispatchEvent({ type: "keydown", key: "Enter", isComposing: true }).defaultPrevented, false, id);
    assert.equal(m.dispatchEvent({ type: "keydown", key: "a" }).defaultPrevented, false, id);
  }
});

test("b8) Yol A: sonAl görselsizde de döner (blog.title/meta); sonuç yokken null; yeni taslakta bir kez medyaKaydet, geri yüklemede yok", () => {
  const b = kurB(); b.basla();
  assert.equal(b.cfg().sonAl(), null);
  b.cfg().goster(TASLAK(), { topic: "x" }, { geri: true });
  assert.equal(b.k.medya.length, 0, "geri yüklemede medya kaydı yok (sonVer önce okur)");
  const m = JSON.parse(JSON.stringify(b.cfg().sonAl())); assert.deepEqual(m.photos, []); assert.equal(m.blog.title, "Müşteri kaybını azaltmanın yolları"); assert.equal(m.blog.meta, TASLAK().drafts[0].meta); assert.equal(m.blog.ist, false);
  b.cfg().goster(TASLAK(), { topic: "x" });
  assert.equal(b.k.medya.length, 1); assert.equal(b.k.medya[0][0], 9); assert.equal(b.k.medya[0][1].blog.title, "Müşteri kaybını azaltmanın yolları");
  const c = kurB(); c.basla(); c.cfg().goster({ drafts: TASLAK().drafts, draft_ids: [] }, { topic: "x" }); assert.equal(c.k.medya.length, 0, "taslak no yoksa sunucu kaydı yok");
});

test("b9) sonVer: kayıttaki düzenlenmiş başlık + meta kâğıda, önizlemeye, alanlara ve çıktıya geçer; Geçmiş'te (meta '') meta 137/160; eski kayıt (alan yok) dokunulmaz", () => {
  const M137 = "B2B SaaS şirketlerinde müşteri kaybı neden olur, nasıl ölçülür ve hangi adımlarla azaltılır? Ekipler için uygulanabilir, kısa bir rehber.";
  assert.equal(Array.from(M137).length, 137);
  const b = kurB(); b.basla(); b.cfg().goster(TASLAK({ meta: "" }), { topic: "x" }, { geri: true });
  b.cfg().sonVer({ photos: [], blog: { ist: false, tek: false, yuklu: false, harcandi: false, sira: 0, yer: [], title: "Düzenlenmiş başlık", meta: M137 } });
  assert.equal(b.$("#bl-makale .bl-baslik").textContent, "Düzenlenmiş başlık"); assert.equal(b.$("#bl-makale .bl-ozet").textContent, M137);
  assert.equal(b.$("#bl-olc-meta .bl-olc-sayi").textContent, "137 / 160"); assert.equal(b.$("#bl-olc-meta").getAttribute("data-d"), "ok");
  assert.equal(b.$("#bl-baslik-girdi").value, "Düzenlenmiş başlık"); assert.equal(b.$("#bl-meta-girdi").value, M137);
  assert.equal(md1(b), "# Düzenlenmiş başlık"); assert.equal(b.S.blogKopru.kimlik(), "Müşteri kaybını azaltmanın yolları", "kimlik önerilen başlık");
  assert.equal(b.$("#bl-baslik-oneri").hidden, false, "önerilen başlık biliniyor (Geçmiş gövdesinin ilk satırı)"); assert.equal(b.$("#bl-meta-oneri").hidden, true, "önerilen meta bilinmiyor");
  const c = kurB(); c.basla(); c.cfg().goster(TASLAK(), { topic: "x" }, { geri: true });
  c.cfg().sonVer({ photos: [], blog: { ist: false, yer: [] } });
  assert.equal(c.$("#bl-makale .bl-baslik").textContent, "Müşteri kaybını azaltmanın yolları"); assert.equal(c.S.blogKopru.meta(), TASLAK().drafts[0].meta);
  c.cfg().sonVer({ photos: [], blog: { ist: false, yer: [], title: "", meta: "" } });
  assert.equal(c.$("#bl-makale .bl-baslik"), null, "boş bırakılmış başlık da geri gelir"); assert.equal(c.$("#bl-olc-meta").getAttribute("data-d"), "bos");
});

test("b10) 12 fotoğraf + en uzun başlık/meta: medya gövdesi ≤ 8192 bayt (UTF-8), başlık ve meta kayıtta kalır", () => {
  const b = kurB(); b.basla(); b.cfg().goster(TASLAK(), { topic: "x" }, { geri: true });
  const foto = (i) => ({ id: 3100000 + i, src: `https://images.pexels.com/photos/${3100000 + i}/pexels-photo-${3100000 + i}.jpeg?auto=compress&cs=tinysrgb&w=940`, width: 1200, height: 800, alt: "Ş".repeat(120), photographer: "Ğ".repeat(80),
    url: `https://www.pexels.com/photo/uzun-bir-fotograf-adi-${3100000 + i}/`, photographer_url: `https://www.pexels.com/@uzun-bir-fotografci-adi-${i}` });
  b.cfg().sonVer({ photos: Array.from({ length: 12 }, (_, i) => ({ id: 3100000 + i, src: foto(i).src, w: 1200, h: 800, alt: foto(i).alt, photographer: foto(i).photographer, url: foto(i).url, photographer_url: foto(i).photographer_url })),
    blog: { ist: true, tek: false, yuklu: true, harcandi: true, sira: 4, yer: [{ k: -1, f: 3100000 }, { k: 0, f: 3100001 }, { k: 1, f: 3100002 }, { k: 2, f: 3100003 }] } });
  b.yaz("#bl-baslik-girdi", "𝕏".repeat(90)); b.yaz("#bl-meta-girdi", "ğ".repeat(160));
  const m = b.cfg().sonAl(), n = new TextEncoder().encode(JSON.stringify(m)).length;
  assert.ok(n <= 8192, String(n)); assert.equal(m.blog.title, "𝕏".repeat(90)); assert.equal(m.blog.meta, "ğ".repeat(160)); assert.ok(m.photos.length >= 4);
});

test("b11) temizle: alanlar boşalır, Geri al bildirimi kapanır, kimlik boş", () => {
  const b = kurB(); b.basla(); b.cfg().goster(TASLAK(), { topic: "x" }, { geri: true });
  b.yaz("#bl-baslik-girdi", "A"); b.$("#bl-baslik-oneri").click();
  b.cfg().temizle();
  assert.equal(b.$("#bl-baslik-girdi").value, ""); assert.equal(b.$("#bl-meta-girdi").value, ""); assert.equal(b.k.ckToast[0].kapali, true);
  assert.equal(b.S.blogKopru.kimlik(), ""); assert.equal(b.$("#bl-baslik-oneri").hidden, true);
  b.yaz("#bl-baslik-girdi", "Sonuçsuz"); assert.equal(b.S.blogKopru.baslik(), "", "sonuç yokken alan st'yi değiştirmez");
});

/* ---------- c) studyo-blog-yayin.js ---------- */
function depoYap() { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; }
function yanit(status, data) { return Promise.resolve({ ok: status < 400, status, text: async () => JSON.stringify(data) }); }
async function kurY({ en = false, ls, kimlikVar = true, cevap = false } = {}) {
  const doc = belge(en), el = yap(doc), b = doc.body;
  const meta = ekle(doc, b, "meta"); meta.setAttribute("name", "api-base"); meta.setAttribute("content", "https://api.test");
  const ana = ekle(doc, b, "div.bl-sayfa", [["div.bl-ana", ["div.bl-okur", "div.bl-dok"]]]).querySelector(".bl-ana");
  const k = { istek: [], onay: [], pano: [] };
  const durum = { id: 5, baslik: "Önerilen başlık", kimlik: "Önerilen başlık", meta: "Açıklama", govde: "Metin" };
  const kopru = { hazir: () => true, baslik: () => durum.baslik, meta: () => durum.meta, md: () => "# " + durum.baslik + "\n\n" + durum.govde, govde: () => durum.govde, kapak: () => null, taslakId: () => durum.id, isaret: () => 0, yenile: null };
  if (kimlikVar) kopru.kimlik = () => durum.kimlik;
  const S = { T: (tr, e) => (en ? e : tr), el, oturumJeton: () => "t".repeat(43), durum: () => {}, kopyala: (t, ok) => { k.pano.push(t); ok(); }, blogKopru: kopru };
  const fetch = (u, o) => {
    k.istek.push({ u, o, govde: o.body ? JSON.parse(o.body) : null });
    if (o.method === "GET") return yanit(200, { ok: true, providers: [{ id: "wordpress", name: "WordPress" }], sites: [{ id: 1, platform: "wordpress", provider: "wordpress", label: "Kuzey TR", base_url: "https://kuzey.com", state: "aktif", lang: en ? "en" : "tr" }], posts: [] });
    return yanit(200, { ok: true });
  };
  const ctx = { Studyo: S, document: doc, fetch, setTimeout, clearTimeout, Promise, Date, JSON, Array, Math, String, Number, Object, RegExp, URL, encodeURIComponent, Uint8Array, crypto: globalThis.crypto };
  ctx.window = ctx; ctx.open = () => null; ctx.HTMLDialogElement = class { showModal() {} };
  if (ls) ctx.localStorage = ls;
  ctx.ck = { onayla(o) { k.onay.push(o.baslik); return Promise.resolve(cevap); } };
  vm.createContext(ctx); vm.runInContext(Y, ctx); await bekle(5);
  const kart = ana.querySelector("#bl-yayin"), gb = () => kart.querySelector("button.bl-yy-gonder");
  /* byux9: kanal artık sekme (role=tab, tıklama); site / kip / zaman radyo */
  const radyo = (ad, deger) => ad === "kanal" ? kart.querySelector("#bl-yy-kanal-" + deger) : kart.querySelectorAll("input").find((i) => i.name === "bl-yy-" + ad && i.value === String(deger));
  const sec = (i) => { if (i.getAttribute("role") === "tab") { i.click(); return; } kart.querySelectorAll("input").filter((x) => x.name === i.name).forEach((x) => { x.checked = false; }); i.checked = true; i.dispatchEvent({ type: "change" }); };
  return { k, kart, gb, sec, radyo, durum, kopru, etiket: () => gb().querySelector("span").textContent, gonder: async () => { gb().click(); await bekle(5); },
    post: () => k.istek.filter((x) => x.o.method === "POST"), yenile: async (o) => { Object.assign(durum, o); kopru.yenile(); await bekle(5); } };
}
const basit = (s) => { let x = 0; for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) | 0; return x; };

test("c1) başlık düzenlenince 'Gönderildi' kalkar ama kayıt durur: gönderim 'yeniden gönderilsin mi?' sorar, push başlığı düzenlenmiş; geri alınınca yine 'Gönderildi' (TR + EN)", async () => {
  for (const en of [false, true]) {
    const ls = depoYap(), y = await kurY({ en, ls });
    await y.gonder(); assert.equal(y.etiket(), en ? "Sent" : "Gönderildi");
    const kayit = JSON.parse(ls.getItem("studyo-blog-gonderim"))[0];
    assert.equal(kayit.k, "5|" + basit("Önerilen başlık")); assert.match(kayit.h, /^5:-?\d+:$/, "düzenlenmemiş: özet eski biçimde");
    await y.yenile({ baslik: "Düzenlenmiş başlık" });
    assert.equal(y.etiket(), en ? "Send as draft" : "Taslak olarak gönder"); assert.equal(y.gb().getAttribute("aria-disabled"), null);
    assert.ok(y.kart.querySelector(".bl-yy-cikti").textContent.length > 0, "gönderim sonucu durur");
    await y.gonder();
    assert.deepEqual(y.k.onay, [en ? "Send the post again?" : "Yazı yeniden gönderilsin mi?"]); assert.equal(y.post().length, 1, "Vazgeç: istek yok");
    await y.yenile({ baslik: "Önerilen başlık" });
    assert.equal(y.etiket(), en ? "Sent" : "Gönderildi");
  }
});

test("c2) onaylanınca düzenlenmiş başlıkla gönderilir; kayıt aynı anahtarda, özet başlığı da taşır; yenilemede (aynı depo) 'Gönderildi'", async () => {
  const ls = depoYap(), y = await kurY({ ls, cevap: true });
  await y.yenile({ baslik: "Düzenlenmiş başlık" }); await y.gonder();
  assert.equal(y.post()[0].govde.title, "Düzenlenmiş başlık"); assert.equal(y.k.onay.length, 0, "ilk gönderim sormaz");
  const l = JSON.parse(ls.getItem("studyo-blog-gonderim")); assert.equal(l.length, 1); assert.equal(l[0].k, "5|" + basit("Önerilen başlık"));
  assert.ok(l[0].h.endsWith(":b" + basit("Düzenlenmiş başlık")), l[0].h); assert.ok(!ls.getItem("studyo-blog-gonderim").includes("Düzenlenmiş"), "başlığın kendisi depoda yok");
  const z = await kurY({ ls }); await z.yenile({ baslik: "Düzenlenmiş başlık" }); assert.equal(z.etiket(), "Gönderildi");
});

test("c3) köprüde kimlik yoksa (eski sayfa) eski davranış: anahtar başlık; başlık değişince başka taslak sayılır", async () => {
  const ls = depoYap(), y = await kurY({ ls, kimlikVar: false });
  await y.gonder(); assert.equal(y.etiket(), "Gönderildi");
  await y.yenile({ baslik: "Başka" }); assert.equal(y.etiket(), "Taslak olarak gönder"); await y.gonder(); assert.equal(y.k.onay.length, 0);
});

test("c4) LinkedIn kutusu: başlık ya da açıklama değişince bayat kutu kalkar; değişmeden yenilemede durur", async () => {
  const y = await kurY({});
  y.sec(y.radyo("kanal", "linkedin")); await y.gonder();
  const hz = y.kart.querySelector(".bl-yy-hizli"); assert.equal(hz.hidden, false); assert.equal(y.k.pano[0], "Önerilen başlık\n\nAçıklama");
  await y.yenile({}); assert.equal(hz.hidden, false, "aynı metin: kutu durur");
  await y.yenile({ meta: "Yeni açıklama" }); assert.equal(hz.hidden, true);
  await y.gonder(); assert.equal(y.k.pano.pop(), "Önerilen başlık\n\nYeni açıklama");
  await y.yenile({ baslik: "Yeni başlık" }); assert.equal(hz.hidden, true);
});

/* ---------- d) inceleme düzeltmeleri ---------- */
test("d1) inceleme 2: yapıştırılan satır sonu / sekme alanda da boşluğa döner, uzunluk ve imleç aynı; önizleme ile alan aynı metni gösterir", () => {
  const b = kurB(); b.basla(); b.cfg().goster(TASLAK(), { topic: "x" }, { geri: true });
  const m = b.$("#bl-meta-girdi"); let sec = null;
  m.selectionStart = 6; m.selectionEnd = 6; m.setSelectionRange = (a, z) => { sec = [a, z]; };
  b.yaz("#bl-meta-girdi", "satır\nyeni\n\nüç\tdört");
  assert.equal(m.value, "satır yeni  üç dört"); assert.deepEqual(sec, [6, 6]);
  assert.equal(b.$("#bl-snip-meta").textContent, "satır yeni üç dört"); assert.equal(b.S.blogKopru.meta(), "satır yeni üç dört");
  sec = null; b.yaz("#bl-meta-girdi", "düz metin"); assert.equal(sec, null, "satır sonu yoksa imlece dokunulmaz");
  b.yaz("#bl-baslik-girdi", "Başlık\nikinci"); assert.equal(b.$("#bl-baslik-girdi").value, "Başlık ikinci");
});

test("d2) inceleme 3: field-sizing yoksa metin alanı rows ile uzar (başlık 1→3, meta 2→6); stil yazılmaz", () => {
  const b = kurB(); b.basla(); b.cfg().goster(TASLAK(), { topic: "x" }, { geri: true });
  const g = b.$("#bl-baslik-girdi"), m = b.$("#bl-meta-girdi");
  const sahte = (x, satir) => { Object.defineProperty(x, "scrollHeight", { configurable: true, get: () => satir * 24 }); Object.defineProperty(x, "clientHeight", { configurable: true, get: () => x.rows * 24 }); };
  sahte(g, 5); b.yaz("#bl-baslik-girdi", "uzun"); assert.equal(g.rows, 3);
  sahte(g, 2); b.yaz("#bl-baslik-girdi", "orta"); assert.equal(g.rows, 2);
  sahte(g, 1); b.yaz("#bl-baslik-girdi", "kısa"); assert.equal(g.rows, 1);
  sahte(m, 9); b.yaz("#bl-meta-girdi", "uzun"); assert.equal(m.rows, 6);
  sahte(m, 1); b.yaz("#bl-meta-girdi", "kısa"); assert.equal(m.rows, 2);
  assert.ok(!/\.style\.(height|cssText)|setProperty\(/.test(B.slice(B.indexOf("function boyYaz"), B.indexOf("function alanSade"))));
});

test("d3) inceleme 5: başlık boşken önizlemede '—' + ekran okuyucuya 'Başlık yok' (TR + EN); başlık gelince kalkar", () => {
  for (const en of [false, true]) {
    const b = kurB({ en }); b.basla(); b.cfg().goster(TASLAK(), { topic: "x" }, { geri: true });
    b.yaz("#bl-baslik-girdi", "");
    const s = b.$("#bl-snip-baslik"), cz = s.querySelector(".ipucu"), sr = s.querySelector(".sr");
    assert.equal(cz.textContent, "—"); assert.equal(cz.getAttribute("aria-hidden"), "true"); assert.equal(sr.textContent, en ? "No title" : "Başlık yok");
    b.yaz("#bl-baslik-girdi", "Var"); assert.equal(s.textContent, "Var"); assert.equal(s.querySelector(".sr"), null);
  }
});

test("d4) inceleme 6: 'varlik:' ile başlayan başlık / meta kayda yazılmaz (sunucu kaydın tamamını reddederdi); görsel düzeni gider", () => {
  const b = kurB(); b.basla(); b.cfg().goster(TASLAK(), { topic: "x" }, { geri: true });
  b.yaz("#bl-baslik-girdi", "Varlik: yeni kütüphane"); b.yaz("#bl-meta-girdi", " varlik :12");
  const m = JSON.parse(JSON.stringify(b.cfg().sonAl()));
  assert.equal("title" in m.blog, false); assert.equal("meta" in m.blog, false); assert.ok(Array.isArray(m.blog.yer));
  b.yaz("#bl-baslik-girdi", "Varlık yönetimi: rehber"); b.yaz("#bl-meta-girdi", "Kütüphane varlik: kısa");
  const n = b.cfg().sonAl(); assert.equal(n.blog.title, "Varlık yönetimi: rehber"); assert.equal(n.blog.meta, "Kütüphane varlik: kısa");
  assert.equal(b.S.blogKopru.baslik(), "Varlık yönetimi: rehber", "ekrandaki başlık etkilenmez");
});

test("d5) inceleme 7: geri yüklemede kesme kod noktasıyla; emojili 160 karakterlik meta kesilmez, 'Önerilene dön' görünmez", () => {
  const M = "🙂".repeat(10) + "a".repeat(150);
  const b = kurB(); b.basla(); b.cfg().goster(TASLAK({ meta: M }), { topic: "x" }, { geri: true });
  b.cfg().sonVer({ photos: [], blog: { ist: false, yer: [], title: "Müşteri kaybını azaltmanın yolları", meta: M } });
  assert.equal(b.S.blogKopru.meta(), M); assert.equal(b.$("#bl-meta-oneri").hidden, true);
  b.cfg().sonVer({ photos: [], blog: { ist: false, yer: [], meta: "🙂".repeat(170) } });
  assert.equal(b.S.blogKopru.meta(), "🙂".repeat(160), "fazlası kod noktasıyla kesilir, yarım emoji yok");
});

test("d6) inceleme 1: boş başlıkla gönderimde kendi cümlesi, odak başlık alanına, istek yok; sunucunun 'title' kodu eski metinle kalır (TR + EN)", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en }); const alan = { focus() { alan.odak = true; } };
    y.kopru.baslikAlani = () => alan;
    await y.yenile({ baslik: "  " }); await y.gonder();
    assert.equal(y.post().length, 0);
    const h = y.kart.querySelector(".bl-yy-hata"); assert.equal(h.hidden, false);
    /* byux9 (byux8 sonraki iş): kart adı "SEO kontrolü" */
    assert.equal(h.textContent, en ? "The title is empty; add one in the Title field of the SEO check." : "Başlık boş; SEO kontrolündeki Başlık alanına yaz.");
    assert.equal(alan.odak, true);
  }
  assert.ok(Y.includes("title:T('Yazının başlığı boş ya da 300 karakterden uzun.'"), "sunucu hata metni aynı");
});

test("d7) inceleme 8: gönderimden sonra başlık değişince başarı satırının altında 'henüz gitmedi' notu (duyurusuz); geri alınınca kalkar", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en });
    await y.gonder(); const c = y.kart.querySelector(".bl-yy-cikti");
    assert.equal(c.querySelector(".bl-yy-cikti-fark"), null);
    await y.yenile({ baslik: "Düzenlenmiş başlık" });
    const n = c.querySelector(".bl-yy-cikti-fark"); assert.ok(n);
    assert.equal(n.textContent, en ? "The earlier version was sent; your changes haven’t gone yet." : "Önceki sürüm gönderildi; değişikliklerin henüz gitmedi.");
    assert.equal(c.getAttribute("aria-live"), "off"); assert.ok(c.textContent.startsWith(en ? "Queued" : "Sıraya alındı"), "başarı satırı durur");
    await y.yenile({ baslik: "Başka başlık" }); assert.equal(c.querySelectorAll(".bl-yy-cikti-fark").length, 1, "tek not");
    await y.yenile({ meta: "Yalnız açıklama değişti", baslik: "Önerilen başlık" });
    assert.equal(c.querySelector(".bl-yy-cikti-fark"), null, "meta gönderilmiyor: not yok; aynı içerik: kalkar");
    assert.equal(y.etiket(), en ? "Sent" : "Gönderildi");
  }
});
