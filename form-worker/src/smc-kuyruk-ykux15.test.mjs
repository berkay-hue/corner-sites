// node --test src/smc-kuyruk-ykux15.test.mjs — Yayın kuyruğu ykux15: Medya seç modalı (YOL ykux15; A-2.2). Gerçek
// studyo-medya-sec.js (m4) vm'de, küçük sahte DOM (kit yok: yedek sekme yolu) ve isteğe bağlı sahte IndexedDB ile.
// 1) Seçim yokken "Ekle" aria-disabled, sayaç her kipte görünür ("0 seçili"; Ekle'nin aria-describedby'ı); seçince açılır, yükleme
//    sürerken yine pasif. 2) Boş sekme kit ck-durum: ikon dairesi, h3 başlık, cümle, tek ikincil eylem "Bilgisayarından yükle"
//    (sekmeyi değiştirir, odak dosya alanında); dolgulu düğme yok; yükleme kapalıyken eylem yok. 3) İlk açılış: Stüdyo boşsa ilk dolu
//    sekme (geçmiş, sonra Kütüphanem) seçilir; Stüdyo doluysa, açılış başka sekmeyle istendiyse ya da kullanıcı sekme değiştirdiyse
//    dokunulmaz. 4) 390: sekme listesi kit ck-sekmeler (yatay kaydırma + taşan kenarda solma), seçilen sekme görünür alana kaydırılır,
//    sekme adı kırpılmaz. 5) Kaynak kuralları ve ?v m4 (TR + EN).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const MS_SRC = oku("assets/studyo-medya-sec.js");
const KIT_CSS = readFileSync(new URL("../../kit/panel/bilesenler.css", import.meta.url), "utf8");
const SAYFA = { tr: oku("yayin-kuyrugu.html"), en: oku("en/publish-queue.html") };
const bekle = (ms = 10) => new Promise((r) => setTimeout(r, ms));

/* ---------- küçük sahte DOM (olaylı, basit seçicili) ---------- */
function uyar(n, sel) {
  if (!n || !n.attrs) return false;
  let m;
  if ((m = /^\.([\w-]+)$/.exec(sel))) return String(n.className || "").split(/\s+/).includes(m[1]);
  if ((m = /^\[([\w-]+)="([^"]*)"\]$/.exec(sel))) return n.getAttribute(m[1]) === m[2];
  if ((m = /^\[([\w-]+)\]$/.exec(sel))) return n.getAttribute(m[1]) != null;
  return n.tagName === sel.toUpperCase();
}
class E {
  constructor(tag, doc) { this.tagName = String(tag).toUpperCase(); this.children = []; this.attrs = {}; this.className = ""; this._t = ""; this.parentNode = null; this.id = ""; this._l = {}; this._doc = doc; this.kaydir = [] }
  get hidden() { return "hidden" in this.attrs }
  set hidden(v) { if (v) this.attrs.hidden = ""; else delete this.attrs.hidden }
  get tabIndex() { return "tabindex" in this.attrs ? Number(this.attrs.tabindex) : 0 }
  set tabIndex(v) { this.attrs.tabindex = String(v) }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join("") }
  set textContent(v) { this._t = String(v); this.children = [] }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c }
  replaceChild(n, o) { const i = this.children.indexOf(o); if (n.parentNode) n.parentNode.removeChild(n); this.children[i] = n; n.parentNode = this; o.parentNode = null; return o }
  get firstChild() { return this.children[0] || null }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "id") this.id = String(v) }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null }
  hasAttribute(k) { return k in this.attrs }
  removeAttribute(k) { delete this.attrs[k] }
  addEventListener(t, f) { (this._l[t] = this._l[t] || []).push(f) }
  dispatchEvent(e) { if (!e.target) e.target = this; (this._l[e.type] || []).slice().forEach((f) => f.call(this, e)); if (e.bubbles && this.parentNode) this.parentNode.dispatchEvent(e); return true }
  click() { this.dispatchEvent({ type: "click", bubbles: true }) }
  focus() { if (this._doc) this._doc.activeElement = this }
  scrollIntoView(o) { this.kaydir.push(o) }
  close(v) { this.returnValue = v; this.dispatchEvent({ type: "close" }) }
  matches(s) { return uyar(this, s) }
  closest(s) { let n = this; while (n && n.attrs) { if (uyar(n, s)) return n; n = n.parentNode } return null }
  contains(x) { while (x) { if (x === this) return true; x = x.parentNode } return false }
  querySelectorAll(s) { const o = []; const gez = (n) => n.children.forEach((c) => { if (uyar(c, s)) o.push(c); gez(c) }); gez(this); return o }
  querySelector(s) { return this.querySelectorAll(s)[0] || null }
}
function belge(lang) {
  const d = {};
  d.createElement = (t) => new E(t, d);
  d.createElementNS = (ns, t) => new E(t, d);
  d.createTextNode = (s) => { const e = new E("#text", d); e._t = String(s); return e };
  d.body = new E("body", d);
  d.activeElement = d.body;
  d.documentElement = { getAttribute: (k) => (k === "lang" ? lang : null) };
  d.getElementById = (id) => d.body.querySelector('[id="' + id + '"]');
  return d;
}
/* Sahte IndexedDB 'smc-ek' (yalnız getAll/get okunur) */
function sahteIdb(kayitlar) {
  const tx = () => {
    const t = {};
    t.objectStore = () => ({
      getAll() { const q = {}; setTimeout(() => { q.result = kayitlar; if (q.onsuccess) q.onsuccess(); if (t.oncomplete) t.oncomplete(); }); return q; },
      get(id) { const q = {}; setTimeout(() => { q.result = kayitlar.find((k) => k.id === id); if (q.onsuccess) q.onsuccess(); if (t.oncomplete) t.oncomplete(); }); return q; },
    });
    return t;
  };
  return { open() { const r = {}; setTimeout(() => { r.result = { objectStoreNames: { contains: () => true }, transaction: tx, close() {} }; r.onsuccess(); }); return r; } };
}
function kur(lang = "tr", idb = null) {
  const d = belge(lang);
  const win = {};
  const ctx = { window: win, document: d, URL: { createObjectURL: () => "blob:x", revokeObjectURL() {} }, Blob, Image: class {}, Promise, setTimeout, console };
  if (idb) { win.indexedDB = idb; ctx.indexedDB = idb; }
  vm.runInNewContext(MS_SRC, ctx);
  return { d, MS: win.Studyo.medyaSec };
}
const sekmeler = (dlg) => dlg.querySelectorAll('[role="tab"]');
const seciliAd = (dlg) => { const t = sekmeler(dlg).find((x) => x.getAttribute("aria-selected") === "true"); return t ? t.id.replace(/^ms-[0-9a-z]+-t-/, "") : null; };
const panelAd = (dlg, ad) => dlg.querySelectorAll('[role="tabpanel"]').find((p) => p.id.endsWith("-p-" + ad));
const acikPanel = (dlg) => dlg.querySelectorAll('[role="tabpanel"]').filter((p) => !p.hidden);
const GECMIS = [{ url: "https://images.pexels.com/photos/1/a.jpeg", type: "image", ad: "Yıl sonu" }, { url: "https://cdn.ornek.test/m/v.mp4", type: "video", ad: "Tanıtım" }];
const KUT_LISTE = { ok: true, varliklar: [{ id: 5, ad: "Logo", tur: "logo", mime: "image/jpeg", boyut: 1000, durum: "hazir" }] };
const VY = { durum: () => "uygun", neden: () => "" };
const kayit = (id, ad) => ({ id, ts: Date.now(), tur: "gorsel", ad, dosya: new Blob(["x"], { type: "image/png" }), boyut: 1 });

/* ---------- 1) Ekle + sayaç ---------- */
test("1a) tek seçim: Ekle seçim yokken aria-disabled, sayaç görünür '0 seçili' ve Ekle'yi açıklar; seçince açılır, bırakınca kapanır (TR + EN)", async () => {
  for (const [lang, sifir, bir] of [["tr", "0 seçili", "1 seçili"], ["en", "0 selected", "1 selected"]]) {
    const { MS } = kur(lang);
    const dlg = MS.ac({ sekme: "gecmis", gecmis: () => Promise.resolve(GECMIS) });
    const ekle = dlg.querySelector(".ms-ekle"), say = dlg.querySelector(".ms-sayac");
    assert.equal(ekle.getAttribute("aria-disabled"), "true", lang + " seçim yok → pasif");
    assert.equal(say.hidden, false, "sayaç tek seçimde de görünür");
    assert.equal(say.textContent, sifir);
    assert.ok(say.id && ekle.getAttribute("aria-describedby") === say.id, "Ekle'nin nedeni sayaçta");
    assert.match(ekle.className, /ck-btn--birincil/, "Ekle modalın tek birincili kalır");
    await bekle();
    const og = dlg.querySelectorAll(".ms-oge");
    og[0].click();
    assert.equal(ekle.getAttribute("aria-disabled"), null, "seçince açılır");
    assert.equal(say.textContent, bir);
    og[0].click();
    assert.equal(ekle.getAttribute("aria-disabled"), "true", "seçim bırakılınca yine pasif");
    assert.equal(say.textContent, sifir);
    // kit yokken (yedek yol) tıklama yine açıklar
    ekle.click();
    assert.equal(dlg.querySelector(".ms-uyari").textContent, lang === "en" ? "Pick an item first." : "Önce bir öğe seç.");
  }
});

test("1b) çoklu: sayaç '0 seçili · 2–10 öğe' + Ekle pasif; 1 öğe seçilince açılır (alt sınır uyarısı tıklamada); yükleme sürerken pasif", async () => {
  const { MS } = kur("tr");
  let coz;
  const dlg = MS.ac({ coklu: true, sekme: "yukle", yukle: () => new Promise((r) => { coz = r; }) });
  const ekle = dlg.querySelector(".ms-ekle"), say = dlg.querySelector(".ms-sayac");
  assert.equal(say.textContent, "0 seçili · 2–10 öğe");
  assert.equal(ekle.getAttribute("aria-disabled"), "true");
  const inp = dlg.querySelector(".ms-dosya");
  inp.files = [new Blob(["a"], { type: "image/jpeg" }), new Blob(["b"], { type: "image/jpeg" })].map((b, i) => Object.assign(b, { name: "g" + i + ".jpg" }));
  inp.dispatchEvent({ type: "change" });
  assert.equal(say.textContent, "2 seçili · 2–10 öğe");
  assert.equal(ekle.getAttribute("aria-disabled"), null);
  dlg.querySelectorAll(".ms-oge")[1].click();
  assert.equal(say.textContent, "1 seçili · 2–10 öğe");
  assert.equal(ekle.getAttribute("aria-disabled"), null, "seçim var: açık");
  ekle.click();
  assert.equal(dlg.querySelector(".ms-uyari").textContent, "2–10 öğe seç; şu an 1 seçili.", "alt sınır tıklamada söylenir");
  dlg.querySelectorAll(".ms-oge")[1].click();
  ekle.click();
  await bekle();
  assert.equal(ekle.getAttribute("aria-disabled"), "true", "yükleme sürerken pasif");
  assert.equal(dlg.getAttribute("aria-busy"), "true");
  coz({ status: 500, data: { ok: false, error: "server" } });
  await bekle();
  assert.equal(ekle.getAttribute("aria-disabled"), null, "hata sonrası seçim durduğu için yeniden açık");
  assert.equal(dlg.getAttribute("aria-busy"), null);
});

/* ---------- 2) Boş sekme: ck-durum + tek ikincil eylem ---------- */
test("2a) boş Stüdyo ve geçmiş: kit ck-durum (ikon dairesi aria-hidden, h3, cümle), tek ikincil 'Bilgisayarından yükle'; dolgulu düğme 0 (TR + EN)", async () => {
  for (const [lang, bas, gbas, eylem] of [["tr", "Bu tarayıcıda Stüdyo dosyası yok", "İçerik geçmişinde medya yok", "Bilgisayarından yükle"], ["en", "No Studio files in this browser", "No media in your content history", "Upload from device"]]) {
    const { MS } = kur(lang);
    const dlg = MS.ac({ gecmis: () => Promise.resolve([]) });
    await bekle();
    for (const [ad, b] of [["studyo", bas], ["gecmis", gbas]]) {
      const p = panelAd(dlg, ad), du = p.querySelector(".ck-durum");
      assert.ok(du, lang + " " + ad + " ck-durum");
      assert.equal(du.children[0].className, "ck-durum__ikon");
      assert.equal(du.children[0].getAttribute("aria-hidden"), "true");
      assert.equal(du.children[1].tagName, "H3");
      assert.equal(du.children[1].className, "ck-durum__baslik");
      assert.equal(du.children[1].textContent, b);
      assert.match(du.children[2].className, /ck-durum__metin/);
      assert.ok(du.children[2].textContent.length > 20, "kısa açıklama cümlesi");
      const dg = p.querySelectorAll("button");
      assert.equal(dg.length, 1, "tek eylem");
      assert.equal(dg[0].textContent, eylem);
      assert.equal(dg[0].getAttribute("type"), "button");
      assert.match(dg[0].className, /ck-btn--ikincil/);
      assert.doesNotMatch(dg[0].className, /birincil|btn-ana/, "boş sekmede dolgulu düğme yok");
      assert.equal(dg[0].parentNode.className, "ck-durum__eylem");
    }
    assert.equal(sekmeler(dlg)[2].textContent, eylem, "eylem adı sekmenin adıyla aynı");
  }
});

test("2b) eylem: 'Bilgisayarından yükle' sekmeyi değiştirir (aria-selected, tabindex, panel), sekmeyi görünür alana kaydırır, odak dosya alanında", async () => {
  const { d, MS } = kur("tr");
  const dlg = MS.ac({});
  await bekle();
  panelAd(dlg, "studyo").querySelector(".ms-bos-eylem").click();
  const ts = sekmeler(dlg);
  assert.equal(seciliAd(dlg), "yukle");
  assert.deepEqual(ts.map((t) => t.getAttribute("tabindex")), ["-1", "-1", "0"]);
  assert.deepEqual(acikPanel(dlg).map((p) => p.id.replace(/^ms-[0-9a-z]+-p-/, "")), ["yukle"]);
  assert.deepEqual(JSON.parse(JSON.stringify(ts[2].kaydir)), [{ block: "nearest", inline: "nearest" }], "390'da yatay listede sekme görünür alana gelir");
  assert.equal(d.activeElement, dlg.querySelector(".ms-dosya"), "odak dosya alanında");
});

test("2c) yükleme kapalıyken (o.yukleAcik false) boş sekmede eylem yok; Kütüphanem boşken de ck-durum (+ eylem)", async () => {
  const { MS } = kur("tr");
  const dlg = MS.ac({ yukleAcik: false, gecmis: () => Promise.resolve([]) });
  await bekle();
  for (const ad of ["studyo", "gecmis"]) {
    const p = panelAd(dlg, ad);
    assert.ok(p.querySelector(".ck-durum"), ad);
    assert.equal(p.querySelectorAll("button").length, 0, ad + ": yükleme kapalı → eylem yok");
  }
  // Kütüphanem (kapı açık, varlik-yayin yüklü) boş
  const d2 = belge("tr");
  const win = { smcVarlikYayin: VY };
  vm.runInNewContext(MS_SRC, { window: win, document: d2, URL: { createObjectURL: () => "blob:x", revokeObjectURL() {} }, Blob, Image: class {}, Promise, setTimeout, console });
  const dk2 = win.Studyo.medyaSec.ac({ sekme: "kutuphane", kutuphane: true, varlikListe: () => Promise.resolve({ ok: true, varliklar: [] }), yayinVarlik: () => Promise.resolve({}) });
  await bekle();
  const kp = panelAd(dk2, "kutuphane"), du = kp.querySelector(".ck-durum");
  assert.ok(du, "boş Kütüphanem ck-durum");
  assert.equal(du.querySelector(".ck-durum__baslik").textContent, "Kütüphanende yayınlanabilir dosya yok");
  assert.equal(kp.querySelectorAll("button").filter((b) => !b.hidden).length, 1, "tek eylem");
});

/* ---------- 3) İlk açılış: ilk dolu sekme ---------- */
test("3a) Stüdyo boş + geçmiş dolu → İçerik geçmişi seçilir, panel görünür, kısa not; Stüdyo paneli boş durumda kalır (TR + EN)", async () => {
  for (const [lang, not] of [["tr", "Stüdyo’da dosya yok; İçerik geçmişi sekmesi açıldı."], ["en", "Nothing in Studio yet; showing Content history."]]) {
    const { MS } = kur(lang);
    const dlg = MS.ac({ sekme: "studyo", gecmis: () => Promise.resolve(GECMIS) });
    assert.equal(seciliAd(dlg), "studyo", "açılışta Stüdyo (karar yüklemeden sonra)");
    await bekle(20);
    assert.equal(seciliAd(dlg), "gecmis");
    assert.deepEqual(acikPanel(dlg).map((p) => p.id.replace(/^ms-[0-9a-z]+-p-/, "")), ["gecmis"]);
    assert.equal(dlg.querySelectorAll(".ms-oge").length, 2);
    assert.equal(dlg.querySelector(".ms-durum").textContent, not);
    assert.ok(panelAd(dlg, "studyo").querySelector(".ck-durum"), "Stüdyo'ya dönünce boş durum hazır");
    // kullanıcı sekme değiştirince not silinir
    sekmeler(dlg)[0].click();
    assert.equal(dlg.querySelector(".ms-durum").textContent, "");
  }
});

test("3b) Stüdyo ve geçmiş boş, Kütüphanem (kapı açık) dolu → Kütüphanem; hepsi boş → Stüdyo kalır", async () => {
  const d = belge("tr");
  const win = { smcVarlikYayin: VY };
  vm.runInNewContext(MS_SRC, { window: win, document: d, URL: { createObjectURL: () => "blob:x", revokeObjectURL() {} }, Blob, Image: class {}, Promise, setTimeout, console });
  let liste = 0;
  const dlg = win.Studyo.medyaSec.ac({ gecmis: () => Promise.resolve([]), kutuphane: true, varlikListe: () => { liste++; return Promise.resolve(KUT_LISTE); }, yayinVarlik: () => Promise.resolve({}) });
  await bekle(20);
  assert.equal(seciliAd(dlg), "kutuphane");
  assert.equal(liste, 1, "tek liste isteği");
  sekmeler(dlg)[3].click();
  await bekle();
  assert.equal(liste, 1, "sekmeye dönünce yeniden istenmez");
  const bos = win.Studyo.medyaSec.ac({ gecmis: () => Promise.resolve([]), kutuphane: true, varlikListe: () => Promise.resolve({ ok: true, varliklar: [] }), yayinVarlik: () => Promise.resolve({}) });
  await bekle(20);
  assert.equal(seciliAd(bos), "studyo", "hepsi boş: Stüdyo boş durumu");
  assert.equal(bos.querySelector(".ms-durum").textContent, "");
});

test("3c) Stüdyo dolu → Stüdyo kalır, geçmiş istenmez; açılış 'yukle' ile istendiyse dokunulmaz; kullanıcı sekme değiştirdiyse dokunulmaz", async () => {
  let gc = 0;
  const g = () => { gc++; return Promise.resolve(GECMIS); };
  const a = kur("tr", sahteIdb([kayit("ek-abcdef1", "Kapak")]));
  const dlg = a.MS.ac({ gecmis: g });
  await bekle(30);
  assert.equal(seciliAd(dlg), "studyo");
  assert.equal(dlg.querySelectorAll(".ms-oge").length, 1);
  assert.equal(gc, 0, "Stüdyo doluyken geçmiş istenmez");

  const b = kur("tr");
  const y = b.MS.ac({ sekme: "yukle", gecmis: g });
  await bekle(20);
  assert.equal(seciliAd(y), "yukle");
  assert.equal(gc, 0, "Dosya yükle ile açılışta geçmiş istenmez");
  assert.ok(panelAd(y, "studyo").querySelector(".ck-durum"), "Stüdyo boş durumu hazır");

  const c = kur("tr");
  let coz;
  const el = c.MS.ac({ gecmis: () => new Promise((r) => { coz = r; }) });
  await bekle();
  sekmeler(el)[2].click(); // kullanıcı Bilgisayarından yükle'ye geçti
  coz(GECMIS);
  await bekle(20);
  assert.equal(seciliAd(el), "yukle", "elle seçim korunur");
});

test("3d) odak: kendiliğinden geçişte odak Stüdyo sekmesindeyse yeni sekmeye taşınır; başka yerdeyse (×) yerinde kalır", async () => {
  const a = kur("tr");
  const dlg = a.MS.ac({ gecmis: () => Promise.resolve(GECMIS) });
  sekmeler(dlg)[0].focus();
  await bekle(20);
  assert.equal(a.d.activeElement, sekmeler(dlg)[1]);
  const b = kur("tr");
  const dlg2 = b.MS.ac({ gecmis: () => Promise.resolve(GECMIS) });
  const x = dlg2.querySelector(".ms-kapat");
  x.focus();
  await bekle(20);
  assert.equal(seciliAd(dlg2), "gecmis");
  assert.equal(b.d.activeElement, x, "odak kapatma düğmesinde kalır");
});

test("3e) geçmiş hatası kendiliğinden geçişi durdurur (Stüdyo boş durumu), sekme açılınca yeniden dener", async () => {
  const { MS } = kur("tr");
  let n = 0;
  const dlg = MS.ac({ gecmis: () => (n++ ? Promise.resolve(GECMIS) : Promise.reject(new Error("ag"))) });
  await bekle(20);
  assert.equal(seciliAd(dlg), "studyo");
  assert.ok(panelAd(dlg, "studyo").querySelector(".ck-durum"));
  assert.match(panelAd(dlg, "gecmis").textContent, /İçerik geçmişi yüklenemedi/);
  sekmeler(dlg)[1].click();
  await bekle(20);
  assert.equal(n, 2, "yeniden dener");
  assert.equal(dlg.querySelectorAll(".ms-oge").length, 2);
});

/* ---------- 4) 390: kit ck-sekmeler ---------- */
test("4) sekme listesi kit ck-sekmeler içinde (yatay kaydırma + taşan kenarda solma); sekme adı kırpılmaz; ok tuşları seçili sekmeyi kaydırır", async () => {
  const { MS } = kur("tr");
  const dlg = MS.ac({});
  const L = dlg.querySelector('[role="tablist"]');
  assert.equal(L.className, "ck-sekmeler__liste");
  assert.match(L.parentNode.className, /(^| )ck-sekmeler( |$)/);
  assert.match(KIT_CSS, /\.ck-sekmeler__liste \{\s*display: flex; gap: var\(--ck-s4\); overflow-x: auto;/, "kit: liste yatay kayar");
  assert.match(KIT_CSS, /\.ck-sekmeler\[data-tasma="sag"\] \.ck-sekmeler__liste \{ mask-image: linear-gradient\(to right/, "kit: sağda solma");
  assert.match(KIT_CSS, /\.ck-sekme \{[^}]*flex: none;[^}]*white-space: nowrap;/, "kit: sekme adı tek satır, daralmaz (kırpılmaz)");
  const ts = sekmeler(dlg);
  ts[0].dispatchEvent({ type: "keydown", key: "End", bubbles: true, preventDefault() {} });
  assert.equal(seciliAd(dlg), "yukle");
  assert.equal(ts[2].kaydir.length, 1, "seçilen sekme görünür alana kaydırılır");
  for (const t of ts) assert.equal(t.getAttribute("aria-label"), null, "erişilebilir ad görünen tam addır");
});

/* ---------- 5) kaynak + ?v ---------- */
test("5) kaynak: satır içi stil / HTML dizesi yok; Viral, kilitliMi, plan metni yok; ?v m4 TR + EN'de bir kez, eski m3 yok", () => {
  assert.doesNotMatch(MS_SRC, /innerHTML|insertAdjacentHTML|outerHTML|\.style\.|style:/);
  assert.doesNotMatch(MS_SRC, /kilitliMi|Viral|plan_required|IG_ONIZLEME|TT_ONIZLEME|YT_ONIZLEME|PUBLISH_/);
  assert.match(MS_SRC, /^\/\* studyo-medya-sec\.js — Yayın kuyruğu medya seçici \(m4\)\./);
  for (const [d, h] of Object.entries(SAYFA)) {
    assert.equal(h.split('/assets/studyo-medya-sec.js?v=m4"').length - 1, 1, d);
    assert.doesNotMatch(h, /studyo-medya-sec\.js\?v=m3"/, d);
  }
});
