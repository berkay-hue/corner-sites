// node --test src/studyo-byux1.test.mjs — 26.12 Blog yazısı byux1 (byux YOL §1 byux1): kırıklar ve doğru metinler. Yalnız istemci.
// a) blog.html + en/blog.html: iskelet çocukları "isk isk-*" (kapsayıcı div.bl-isk.isk-kart aria-hidden, kendisi parlamaz; başlık + 2 meta + 3 × (H2 + 2 satır));
//    "Yeni taslak" simgesi "+"; ?v studyo-blog.js f14, studyo-blog-yayin.js f2 (eski yok).
// b) studyo-blog.js (vm + küçük sahte DOM, tüm dosya çalışır): cfg.uretSonuc "Yeniden üret"; kelime sayımı parantez içini sayar, bağlantı adresini saymaz;
//    HTML çıktısında yalnız http(s) bağlantıları <a rel="nofollow noopener">, javascript:/mailto: metin; önizlemede bağlantı sınıfsız span;
//    Markdown çıktısı aynı; kopyala / .md indir / MP4 başarısı yalnız toast (#cubuk-not boş, S.durum yok); meta yokken ölçer nötr
//    (data-d="yok", çubuk gizli, "Bu kayıtta meta açıklama yok; …" — byux7 inceleme 4) ve önizlemede soluk "—"; yarıda kalan taslak notu + "Aynı konuyla yeniden yaz"
//    (konuyu yazar, üretim yok). TR + EN.
// c) studyo-blog-yayin.js (vm + sahte DOM + sahte fetch): S.durum hiç çağrılmaz (kart tek canlı bölge); başarı tonu not-ok; taslak / yayın
//    metni kipe göre; "Otomatik blog" adları; künye seçili sitenin dilinde; site dili yazının dilinden farklıysa engellemeyen ck-uyari. TR + EN.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const SITE = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, SITE), "utf8");
const H = oku("blog.html"), HE = oku("en/blog.html");
const B = oku("assets/studyo-blog.js"), Y = oku("assets/studyo-blog-yayin.js");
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

/* ---------- a) HTML ---------- */
test("a) iskelet: kapsayıcı div.bl-isk.isk-kart aria-hidden (isk sınıfı yok), 12 parlayan blok (başlık + 2 meta, 3 × H2 + 2 satır); Yeni taslak '+'; TR + EN", () => {
  for (const [h, ad] of [[H, "blog.html"], [HE, "en/blog.html"]]) {
    const i = h.indexOf('<div class="st-yuzey st-yuk" id="d-yuk"'), j = h.indexOf('<div class="st-sonuc" id="d-sonuc"');
    const yuk = h.slice(i, j);
    assert.ok(!/<div class="isk">/.test(yuk), ad + ": eski parlayan kapsayıcı yok");
    assert.ok(!/class="isk-(bas|sat|kutu)[" ]/.test(yuk), ad + ": isk-* sınıfı isk'siz kalmadı");
    // byux6: Vazgeç .st-yuk-ust satırına taşındı; iskelet artık #d-yuk'un son çocuğu (ardından #d-yuk'un kapanışı gelir)
    const k = yuk.match(/<div class="bl-isk isk-kart" aria-hidden="true">([\s\S]*)<\/div>\s*<\/div>\s*$/);
    assert.ok(k, ad + ": kapsayıcı");
    const bloklar = k[1].match(/<span class="isk isk-[a-z]+(?: [ok])?"><\/span>/g) || [];
    assert.equal(bloklar.length, 12, ad);
    assert.equal(bloklar.filter((x) => x.includes("isk-bas")).length, 4, ad + ": başlık + 3 ara başlık");
    assert.equal((k[1].match(/<div class="isk-satir"><div>/g) || []).length, 4, ad + ": 4 grup");
    const y = h.match(/id="yeni-taslak"><svg class="ikon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">(.*?)<\/svg>/);
    assert.equal(y[1], '<path d="M12 5v14M5 12h14"/>', ad + ": + simgesi");
    assert.ok(h.includes('<script src="/assets/studyo-blog.js?v=f41" defer></script>') && h.includes('<script src="/assets/studyo-blog-yayin.js?v=f20" defer></script>'), ad + " ?v");
    assert.ok(!/studyo-blog\.js\?v=f(1[3-9]|20)"|studyo-blog-yayin\.js\?v=f[1-9]"/.test(h), ad + ": eski ?v yok");
  }
});

/* ---------- b) studyo-blog.js ---------- */
function kurB({ en = false, depo = {}, oturum = null, motor = null } = {}) {
  const doc = belge(en), el = yap(doc), b = doc.body;
  const uret = ekle(doc, b, "button#uret", ["span"]);
  ekle(doc, b, "textarea#konu"); ekle(doc, b, "p#aktarim-not.not").hidden = true;
  ekle(doc, b, "div.st-sonuc", [["p#bl-bilgi.bl-bilgi"], ["div.bl-ana", [["article.bl-okur", ["div#bl-makale.bl-makale"]], ["div.bl-dok", [
    "p#cubuk-not.st-cubuk-not.not", ["div.st-arac", [["button#bl-kopya-md", ["span"]], ["button#bl-kopya-html", ["span"]], ["button#bl-indir", ["span"]], ["button#bl-video", ["span"]]]]]]]],
  ["aside.bl-yan", ["p#bl-snip-baslik", "p#bl-snip-meta", "span#bl-snip-url", "i#bl-snip-harf",
    ["div#bl-olc-baslik.bl-olc", [["div.bl-olc-ust", ["span", "span.bl-olc-sayi"]], ["div.bl-cubuk", ["span"]], "p.bl-olc-durum"]],
    ["div#bl-olc-meta.bl-olc", [["div.bl-olc-ust", ["span", "span.bl-olc-sayi"]], ["div.bl-cubuk", ["span"]], "p.bl-olc-durum"]]]]]);
  const k = { toast: [], durum: [], pano: [], ind: [], al: 0 }; let cfg = null;
  const S = {
    T: (tr, e) => (en ? e : tr), $: (s, r) => (r || b).querySelector(s), el, dil: () => (en ? "en" : "tr"), kaydet(c) { cfg = c; },
    cp: (s) => Array.from(String(s || "")).length, mesgulAyar() {}, sonGuncelle() {}, medyaKaydet() {}, olay() {},
    depo(a, v) { if (arguments.length > 1) { if (v == null) delete depo[a]; else depo[a] = v; return; } return depo[a] ?? null; },
    toast(m) { k.toast.push(m); }, durum(m) { k.durum.push(m); }, kopyala(t, ok) { k.pano.push(t); ok(); },
    oturumJeton: () => oturum, al() { k.al++; return new Promise(() => {}); }, taslakAc() {},
    /* kabuğun notu (gerçeği studyo-kv2ux9.test.mjs'te): metin + sayfanın düğmesi */
    aktarimNot(m, giris, ek) { const n = b.querySelector("#aktarim-not"); k.not = ek; n.textContent = m; if (ek.eylem) { const y = el("button", "btn btn-cizgi btn-kucuk", ek.eylem.metin); y.type = "button"; y.addEventListener("click", ek.eylem.tikla); n.appendChild(y); } n.hidden = false; }, stokSrc: () => "", stokDurum: () => "kapali",
  };
  const URLs = { createObjectURL: (x) => { k.ind.push(x); return "blob:x"; }, revokeObjectURL() {} };
  const ctx = { Studyo: S, document: doc, Event: class { constructor(t) { this.type = t; } }, Blob, URL: URLs, setTimeout, clearTimeout, Promise, Array, Math, String, Number, JSON, Date, Object, RegExp, Error };
  ctx.window = ctx; if (motor) ctx.SmcMotor = motor;
  vm.createContext(ctx); vm.runInContext(B, ctx);
  /* a.click() sahte E'de indirme yapmaz: indirme yalnız createObjectURL ile görülür */
  return { doc, S, k, cfg: () => cfg, uret, $: (s) => b.querySelector(s), basla() { cfg.basla(); } };
}
const TASLAK = (o = {}) => ({ drafts: [{ angle: "blog", title: "Müşteri kaybını azaltmanın yolları", meta: "Kısa bir rehber.", text: "## Giriş\n\nCRM (müşteri ilişkileri yönetimi) önemli. Ayrıntı için [araştırmaya](https://example.com/a?b=1&c=2) bak.\n\nŞunu [tıkla](javascript:void%200) ve [yaz](mailto:a@b.co) ya da [BÜYÜK](HTTPS://Example.com/X).", ...o }], draft_ids: [9] });

test("b1) cfg.uretSonuc ['Yeniden üret','Regenerate'] (kabuk uretEtiket sonuçta kullanır)", () => {
  const b = kurB(); assert.deepEqual(JSON.parse(JSON.stringify(b.cfg().uretSonuc)), ["Yeniden üret", "Regenerate"]);
});

test("b2) kelime sayımı: parantez içi kalır, bağlantı adresi sayılmaz (CRM (müşteri ilişkileri yönetimi) = 4)", () => {
  for (const [en, kel] of [[false, "kelime"], [true, "words"]]) {
    const b = kurB({ en });
    b.cfg().goster({ drafts: [{ title: "T", meta: "M", text: "CRM (müşteri ilişkileri yönetimi)" }], draft_ids: [1] }, { topic: "x" }, { geri: true });
    assert.equal(b.$("#bl-bilgi").cocuk[0].textContent, "4 " + kel);
    b.cfg().goster({ drafts: [{ title: "T", meta: "M", text: "Bak [araştırmaya](https://example.com/uzun-bir-adres-yolu) şimdi." }], draft_ids: [1] }, { topic: "x" }, { geri: true });
    assert.equal(b.$("#bl-bilgi").cocuk[0].textContent, "3 " + kel, "adres sayılmaz");
  }
});

test("b2b) yan etki: MP4 sahne metni (kes) de sade() kullanır; parantez içi artık kalır, bağlantı adresi düşer", () => {
  const kaynak = ["sade", "kes"].map((ad) => B.match(new RegExp("^function " + ad + "\\(.*$", "m"))[0]).join("\n");
  const kes = vm.runInNewContext(kaynak + "\nkes", { String, Array });
  assert.equal(kes("CRM (müşteri ilişkileri yönetimi) önemli.", 120), "CRM (müşteri ilişkileri yönetimi) önemli.");
  assert.equal(kes("Bak [araştırmaya](https://example.com/uzun-adres) **şimdi**.", 120), "Bak araştırmaya şimdi.");
  assert.equal(kes("CRM (müşteri ilişkileri yönetimi) ekibin ortak hafızasıdır", 40), "CRM (müşteri ilişkileri yönetimi)…");
});

test("b3) HTML: yalnız http(s) bağlantı <a rel=nofollow noopener> (adres kaçışlı); javascript:/mailto: metin; Markdown aynı; önizlemede sınıfsız span", () => {
  const b = kurB(); b.basla();
  b.cfg().goster(TASLAK(), { topic: "x" }, { geri: true });
  b.$("#bl-kopya-html").click(); const html = b.k.pano.pop();
  assert.ok(html.includes('Ayrıntı için <a href="https://example.com/a?b=1&amp;c=2" rel="nofollow noopener">araştırmaya</a> bak.'), html);
  assert.ok(html.includes('<a href="HTTPS://Example.com/X" rel="nofollow noopener">BÜYÜK</a>'));
  assert.ok(html.includes("Şunu tıkla ve yaz ya da"), "javascript: ve mailto: düz metin");
  assert.equal((html.match(/<a /g) || []).length, 2); assert.ok(!/javascript:|mailto:/.test(html));
  b.$("#bl-kopya-md").click(); const md = b.k.pano.pop();
  assert.equal(md, "# Müşteri kaybını azaltmanın yolları\n\n" + TASLAK().drafts[0].text + "\n", "Markdown değişmez");
  const sp = b.$("#bl-makale").querySelectorAll("span").filter((s) => s.textContent === "araştırmaya");
  assert.equal(sp.length, 1); assert.equal(sp[0].className, "", "bl-link sınıfı yok (alt çizgi yok)");
  assert.ok(!b.$("#bl-makale").querySelector("a"), "önizlemede tıklanır bağlantı yok");
  assert.ok(B.includes("var WEB_RE=/^https?:\\/\\/[^\\s\"'<>]+$/i;"));
});

test("b4) tek duyuru: kopyala ve .md indir başarısı yalnız toast; #cubuk-not boş, S.durum yok; hata #cubuk-not'ta kalır", () => {
  for (const en of [false, true]) {
    const b = kurB({ en }); b.basla(); b.cfg().goster(TASLAK(), { topic: "x" }, { geri: true });
    const not = b.$("#cubuk-not"); not.textContent = "eski"; not.className = "st-cubuk-not not not-hata";
    b.$("#bl-kopya-md").click(); b.$("#bl-kopya-html").click(); b.$("#bl-indir").click();
    assert.deepEqual(b.k.toast, en ? ["Markdown copied.", "HTML copied.", "The .md file has started downloading."] : ["Markdown kopyalandı.", "HTML kopyalandı.", ".md dosyası inmeye başladı."]);
    assert.equal(not.textContent, ""); assert.equal(not.className, "st-cubuk-not not"); assert.deepEqual(b.k.durum, []);
    assert.equal(b.k.ind.length, 1, ".md indirmesi başladı");
    b.S.kopyala = (t, ok, fail) => fail(); b.$("#bl-kopya-md").click();
    assert.equal(not.className, "st-cubuk-not not not-hata"); assert.equal(b.k.toast.length, 3, "hata toast değil");
  }
  assert.ok(!B.includes("indirildi.','.md file downloaded."), "eski metin yok");
});

test("b5) MP4 başarısı yalnız toast (#cubuk-not temizlenir, S.durum yok)", async () => {
  const motor = { videoFormat: () => ({ ext: "mp4", mime: "video/mp4" }), exportVideo: async () => ({ blob: new Blob(["v"]), ext: "mp4" }) };
  const b = kurB({ motor }); b.basla(); b.cfg().goster(TASLAK(), { topic: "x" }, { geri: true });
  b.$("#bl-video").click();
  assert.equal(b.$("#cubuk-not").textContent, "Video hazırlanıyor…");
  await bekle(5);
  assert.equal(b.$("#cubuk-not").textContent, ""); assert.equal(b.$("#cubuk-not").className, "st-cubuk-not not");
  assert.deepEqual(b.k.toast, ["MP4 indirildi: musteri-kaybini-azaltmanin-yollari.mp4"]); assert.deepEqual(b.k.durum, []);
});

test("b6) meta yokken ölçer nötr (data-d=yok, çubuk gizli, sayı boş, 'Bu kayıtta meta açıklama yok; 1–2 cümle yazabilirsin.' — byux7 inceleme 4); önizlemede soluk '—'; meta gelince eski ölçer", () => {
  for (const en of [false, true]) {
    const b = kurB({ en });
    b.cfg().goster(TASLAK({ meta: "" }), { topic: "x" }, { geri: true });
    const o = b.$("#bl-olc-meta");
    assert.equal(o.getAttribute("data-d"), "yok"); assert.equal(o.querySelector(".bl-cubuk").hidden, true);
    assert.equal(o.querySelector(".bl-olc-sayi").textContent, "");
    assert.equal(o.querySelector(".bl-olc-durum").textContent, en ? "No meta description in this record; you can write 1–2 sentences." : "Bu kayıtta meta açıklama yok; 1–2 cümle yazabilirsin.");
    const m = b.$("#bl-snip-meta"), cz = m.querySelector("span.ipucu"), sr = m.querySelector("span.sr");
    assert.equal(cz.textContent, "—"); assert.equal(cz.getAttribute("aria-hidden"), "true"); assert.equal(sr.textContent, en ? "No meta description" : "Meta açıklama yok");
    assert.notEqual(b.$("#bl-olc-baslik").getAttribute("data-d"), "yok", "başlık ölçeri etkilenmez");
    b.cfg().goster(TASLAK(), { topic: "x" }, { geri: true });
    assert.equal(o.getAttribute("data-d"), "kisa"); assert.equal(o.querySelector(".bl-cubuk").hidden, false);
    assert.equal(o.querySelector(".bl-olc-sayi").textContent, "16 / 160"); assert.equal(m.textContent, "Kısa bir rehber."); assert.equal(m.cocuk.length, 0);
  }
});

test("b7) yarıda kalan taslak: kısa not + tek eylem 'Aynı konuyla yeniden yaz' (konuyu yazar, input olayı, odak; üretim yok)", async () => {
  for (const en of [false, true]) {
    const depo = { "studyo-bekleyen-blog": JSON.stringify({ ts: Date.now() - 60000, topic: "Kafe sadakat programı", ist: false }) };
    const b = kurB({ en, depo }); b.basla(); await bekle(5);
    const n = b.$("#aktarim-not"), dg = n.querySelector("button");
    assert.equal(n.hidden, false);
    assert.equal(n.textContent, en ? "Your previous draft wasn’t finished (you left the page).Write again on the same topic" : "Önceki taslağın tamamlanmadı (sayfadan ayrılmıştın).Aynı konuyla yeniden yaz");
    assert.equal(b.k.not.gecici, 1, "yeni yazı gelince kalkar"); assert.equal(dg.className, "btn btn-cizgi btn-kucuk"); assert.equal(dg.type, "button");
    const konu = b.$("#konu"); let girdi = 0; konu.addEventListener("input", () => girdi++);
    dg.click();
    assert.equal(konu.value, "Kafe sadakat programı"); assert.equal(girdi, 1); assert.equal(b.doc.activeElement, konu);
    assert.equal(n.hidden, true); assert.equal(b.k.al, 0, "Geçmiş yoklanmadı / üretim yok");
    assert.equal(depo["studyo-bekleyen-blog"], undefined, "kayıt silindi");
  }
  /* konu yoksa yalnız not */
  const b = kurB({ depo: { "studyo-bekleyen-blog": JSON.stringify({ ts: Date.now() - 60000, topic: "", ist: false }) } }); b.basla(); await bekle(5);
  assert.equal(b.$("#aktarim-not").querySelector("button"), null);
  assert.ok(B.includes("if(Date.now()-bas>=3*60000){bekleyenNot(j.topic);return}"), "3 dk yoklama sonu aynı not");
});

/* ---------- c) studyo-blog-yayin.js ---------- */
function yanit(status, data) { return Promise.resolve({ ok: status < 400, status, text: async () => JSON.stringify(data) }); }
async function kurY({ en = false, siteler, push = () => [200, { ok: true }], kapak = { url: "https://images.pexels.com/photos/1/a.jpeg", credit: "Ayşe Demir" } } = {}) {
  const doc = belge(en), el = yap(doc), b = doc.body;
  const meta = ekle(doc, b, "meta"); meta.setAttribute("name", "api-base"); meta.setAttribute("content", "https://api.test");
  const ana = ekle(doc, b, "div.bl-sayfa", [["div.bl-ana", ["div.bl-okur", "div.bl-dok"]]]).querySelector(".bl-ana");
  const k = { durum: [], istek: [], acilan: [] };
  const kopru = { hazir: () => true, baslik: () => "Başlık", meta: () => "Açıklama", md: () => "# Başlık\n\nMetin", govde: () => "Metin", kapak: () => kapak, taslakId: () => 5, yenile: null };
  const S = { T: (tr, e) => (en ? e : tr), el, blogKopru: kopru, oturumJeton: () => "t".repeat(43), durum: (m) => k.durum.push(m), kopyala: (t, ok) => ok() };
  const fetch = (u, o) => {
    k.istek.push({ u, o, govde: o.body ? JSON.parse(o.body) : null });
    if (o.method === "GET") return yanit(200, { ok: true, providers: [{ id: "wordpress", name: "WordPress" }], sites: siteler, posts: [] });
    const [s, d] = push(); return yanit(s, d);
  };
  const ctx = { Studyo: S, document: doc, fetch, setTimeout, clearTimeout, Promise, Date, JSON, Array, Math, String, Number, Object, RegExp, URL, encodeURIComponent, Uint8Array, crypto: globalThis.crypto };
  ctx.window = ctx; ctx.open = (u) => { k.acilan.push(u); return null; };
  vm.createContext(ctx); vm.runInContext(Y, ctx); await bekle(5);
  const kart = ana.querySelector("#bl-yayin");
  /* byux9: kanal artık sekme (role=tab, tıklama); site / kip / zaman radyo */
  const radyo = (ad, deger) => ad === "kanal" ? kart.querySelector("#bl-yy-kanal-" + deger) : kart.querySelectorAll("input").find((i) => i.name === "bl-yy-" + ad && i.value === String(deger));
  const sec = (i) => { if (i.getAttribute("role") === "tab") { i.click(); return; } kart.querySelectorAll("input").filter((x) => x.name === i.name).forEach((x) => { x.checked = false; }); i.checked = true; i.dispatchEvent({ type: "change" }); };
  const gonder = async () => { kart.querySelector(".bl-yy-gonder").click(); await bekle(40); };
  return { k, kart, radyo, sec, gonder, cikti: () => kart.querySelector(".bl-yy-cikti"), uyari: () => kart.querySelector(".bl-yy-dil"), S };
}
const ST = (o = {}) => ({ id: 1, platform: "wordpress", provider: "wordpress", label: "Kuzey TR", base_url: "https://kuzey.com", state: "aktif", lang: "tr", ...o });

test("c1) taslak gönderimi: kipe göre metin + Otomatik blog’da izle, ton not-ok, S.durum yok (TR + EN)", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en, siteler: [ST({ lang: en ? "en" : "tr" })] });
    await y.gonder();
    assert.equal(y.cikti().textContent, en ? "Queued: it shows up as a draft in your site’s admin panel within a few minutes. Track it in Blog autopilot"
      : "Sıraya alındı: birkaç dakika içinde sitenin yönetim panelinde taslak olarak görünür. Otomatik blog’da izle");
    assert.equal(y.cikti().className, "not bl-yy-cikti not-ok");
    assert.deepEqual(y.k.durum, [], "tek canlı bölge: kart");
    assert.equal(y.k.istek.at(-1).govde.mode, "draft");
  }
});

test("c2) yayın gönderimi: 'sitende yayında olur'; planlı metin aynı; S.durum yok", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en, siteler: [ST({ lang: en ? "en" : "tr" })] });
    y.sec(y.radyo("bicim", "publish")); await y.gonder();
    assert.ok(y.cikti().textContent.startsWith(en ? "Queued: it goes live on your site within a few minutes." : "Sıraya alındı: birkaç dakika içinde sitende yayında olur."), y.cikti().textContent);
    assert.equal(y.k.istek.at(-1).govde.mode, "publish"); assert.deepEqual(y.k.durum, []);
  }
  assert.ok(Y.includes("T('Planlandı: '+istYaz(Date.parse(at))+' — o saatte '+(mode==='publish'?'sitende yayınlanır.':'sitene taslak olarak gider.')"), "planlı dal değişmedi (ykux6: İstanbul saati + \"(İstanbul)\" eki)");
});

test("c3) hata: tek bölge (not-hata, S.durum yok), 'Otomatik blog’da …' metni + 'Otomatik blog’u aç'; EN adı değişmez", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en, siteler: [ST()], push: () => [409, { ok: false, error: "site_state" }] });
    await y.gonder();
    assert.equal(y.cikti().className, "not bl-yy-cikti not-hata"); assert.deepEqual(y.k.durum, []);
    /* byux9: ck-durum (neden ayrı satırda, eylem tek bağlantı) */
    assert.ok(y.cikti().querySelector(".ck-durum__metin").textContent.endsWith(en ? "Check the site status in Blog autopilot." : "Otomatik blog’da sitenin durumuna bak."), y.cikti().textContent);
    assert.equal(y.cikti().querySelector(".ck-durum__eylem a").textContent, en ? "Open Blog autopilot" : "Otomatik blog’u aç");
  }
  const y = await kurY({ siteler: [ST({ state: "bekliyor" })] });
  assert.equal(y.kart.querySelector(".bl-yy-site-not").textContent, "Gönderime hazır site yok; sitenin bağlantısını Otomatik blog’da kontrol et. Site bağla");
  assert.ok(!/Blog otomati[gğk]/.test(Y.replace(/\/\*[\s\S]*?\*\//g, "")), "eski ad kalmadı");
  assert.ok(Y.includes("not_found:T('Bu site bulunamadı. Kaldırılmış olabilir; Otomatik blog’da kontrol et.','This site was not found. It may have been removed; check Blog autopilot.')"));
});

test("c4) LinkedIn hızlı paylaş: başarı tek kutuda (byux9), S.durum yok", async () => {
  const y = await kurY({ siteler: [ST()] });
  y.sec(y.radyo("kanal", "linkedin")); await y.gonder();
  assert.equal(y.cikti().textContent, "", "byux9: sonuç alanında ikinci cümle yok");
  assert.equal(y.kart.querySelector(".bl-yy-hz-durum").textContent, "Metin kopyalandı"); assert.equal(y.kart.querySelector(".bl-yy-hizli").className, "bl-yy-hizli");
  assert.deepEqual(y.k.durum, []); assert.equal(y.k.acilan.length, 1);
  assert.ok(!/not-'\+|'basari'/.test(Y.replace(/cikti\.className='not bl-yy-cikti'\+\(tur\?' not-'\+tur:''\)/, "")), "basari tonu kalmadı");
});

test("c5) künye seçili sitenin dilinde; dil farkında engellemeyen ck-uyari (role yok, seçili radyoya aria-describedby), gönderim açık; lang yoksa sayfa dili", async () => {
  /* TR sayfa: TR site → uyarı yok, "Fotoğraf:"; EN siteye geçince uyarı + "Photo:" */
  const y = await kurY({ siteler: [ST(), ST({ id: 2, label: "Kuzey EN", lang: "en" })] });
  assert.equal(y.uyari().hidden, true);
  await y.gonder(); assert.equal(y.k.istek.at(-1).govde.cover_credit, "Fotoğraf: Ayşe Demir / Pexels");
  y.sec(y.radyo("site", 2));
  const u = y.uyari();
  assert.equal(u.hidden, false); assert.equal(u.className, "ck-uyari ck-uyari--uyari bl-yy-dil"); assert.equal(u.getAttribute("role"), null);
  assert.equal(u.querySelector(".ck-uyari__govde .ck-uyari__metin").textContent, "Bu site İngilizce, bu yazı Türkçe. İngilizce yazıyı İngilizce Blog sayfasında üretebilirsin.");
  assert.equal(u.querySelector("a").href, "/en/blog"); assert.equal(u.querySelector("a").textContent, "İngilizce Blog sayfasında");
  assert.equal(y.radyo("site", 2).getAttribute("aria-describedby"), u.id); assert.equal(y.radyo("site", 1).getAttribute("aria-describedby"), null);
  assert.notEqual(y.kart.querySelector(".bl-yy-gonder").getAttribute("aria-disabled"), "true", "engellemez");
  await y.gonder(); assert.equal(y.k.istek.at(-1).govde.cover_credit, "Photo: Ayşe Demir / Pexels");
  y.sec(y.radyo("site", 1)); assert.equal(y.uyari().hidden, true); assert.equal(y.radyo("site", 2).getAttribute("aria-describedby"), null);
  /* EN sayfa: TR site → uyarı + "Fotoğraf:" */
  const e = await kurY({ en: true, siteler: [ST()] });
  assert.equal(e.uyari().hidden, false);
  assert.equal(e.uyari().textContent, "This site is in Turkish, this post is in English. You can generate a Turkish post on the Turkish Blog page.");
  await e.gonder(); assert.equal(e.k.istek.at(-1).govde.cover_credit, "Fotoğraf: Ayşe Demir / Pexels");
  /* lang yok: sayfa dili, uyarı yok */
  const z = await kurY({ en: true, siteler: [ST({ lang: undefined })] });
  assert.equal(z.uyari().hidden, true); await z.gonder(); assert.equal(z.k.istek.at(-1).govde.cover_credit, "Photo: Ayşe Demir / Pexels");
  /* kipe göre başarı (O6): "Sitende görünür" yalnız yayın kipinde; eski tek metin yok */
  assert.ok(!Y.includes("Sıraya alındı — birkaç dakika içinde sitende görünür."));
});

test("d) kaynak: CSP uyumu (innerHTML / satır içi stil yok), hak/fiyat metnine dokunulmadı", () => {
  const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const s of [B, Y].map(yorumsuz)) assert.ok(!/innerHTML|insertAdjacentHTML|\.style\.(?!setProperty)|confirm\(|alert\(/.test(s));
  assert.ok(Y.includes("plan_required:T('Web sitesine gönderim Pro planda. Planını yükselttikten sonra yeniden dene.'"));
});
