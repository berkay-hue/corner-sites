// node --test src/studyo-kv2ux7.test.mjs — 30.12 Kısa video 2. tur kv2ux7: medya penceresi, stok hatası, Marka özeti
// (kurgu-degis.js + studyo-kurgu.js + studyo-kurgu.css; Video ile Görsel ortak)
// a) Medya durumu bir kez: görselsizken üstteki "Görselsiz · renk" yazısı gizli, basılı düğme söyler; "Beğendim" seçenek listesinden çıktı,
//    sahne başlığının yanında ayrı geçiş düğmesi (tam ad aria-label'da, "Şeritte işaretlenir" notu bağlı).
// b) Arama sorgusu "Stok ara"nın altında ikinci satırda, kısaltılmadan (60 harf).
// c) Stok hatası kitin ck-durum'u: neden + "Kod:" + tek eylem. "Yeniden dene" tek istek atar (takılan sayfaya), kendiliğinden tekrar yok, odak kaybolmaz.
// d) Marka özeti boşken "Eklenmedi" / "Not added". e) "indirildi" dili. f) ?v.
// Sahte DOM: studyo-gkux10.test.mjs deseni + stok ucu saplaması.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KD = oku("assets/kurgu-degis.js");
const KU = oku("assets/studyo-kurgu.js");
const KC = oku("assets/studyo-kurgu.css");
const bekle = (ms = 5) => new Promise((r) => setTimeout(r, ms));
const kural = (sec) => { const i = KC.indexOf("\n" + sec + "{"); assert.ok(i >= 0, "kural yok: " + sec); return KC.slice(i + sec.length + 2, KC.indexOf("}", i)); };

/* ---------- sahte DOM (basit seçiciler: .sinif, [nit], [nit="v"], etiket; virgülle birden çok) ---------- */
class E {
  constructor(tag, doc, cls) { this.tagName = String(tag).toUpperCase(); this.doc = doc; this.className = cls || ""; this.cocuk = []; this.attrs = {}; this.hidden = false; this.parentNode = null; this.dinle = {}; this._t = ""; this.style = { setProperty() {} }; }
  get textContent() { return this._t + this.cocuk.map((c) => c.textContent).join(""); }
  set textContent(v) { this._t = String(v == null ? "" : v); this.cocuk.forEach((c) => { c.parentNode = null; }); this.cocuk = []; }
  get firstChild() { return this.cocuk[0] || null; }
  get lastChild() { return this.cocuk[this.cocuk.length - 1] || null; }
  get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return x === this.doc.body; }
  get classList() { const e = this; return { add: (...c) => { for (const k of c) if (!e.sinifVar(k)) e.className = (e.className + " " + k).trim(); }, remove: (...c) => { e.className = e.className.split(/\s+/).filter((x) => !c.includes(x)).join(" "); }, toggle: (k, v) => { if (v === undefined ? !e.sinifVar(k) : v) e.classList.add(k); else e.classList.remove(k); }, contains: (k) => e.sinifVar(k) }; }
  sinifVar(k) { return this.className.split(/\s+/).includes(k); }
  appendChild(c) { if (c.parentNode) c.parentNode.cocuk = c.parentNode.cocuk.filter((x) => x !== c); c.parentNode = this; this.cocuk.push(c); return c; }
  insertBefore(c, ref) { if (!ref) return this.appendChild(c); if (c.parentNode) c.parentNode.cocuk = c.parentNode.cocuk.filter((x) => x !== c); c.parentNode = this; this.cocuk.splice(this.cocuk.indexOf(ref), 0, c); return c; }
  remove() { if (this.parentNode) { this.parentNode.cocuk = this.parentNode.cocuk.filter((x) => x !== this); this.parentNode = null; } }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  yay(t, ek = {}) { const e = { target: this, key: ek.key, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() {}, ...ek }; (this.dinle[t] || []).forEach((f) => f(e)); return e; }
  click() { this.yay("click"); }
  focus() { this.doc.activeElement = this; }
  scrollIntoView() { this.kaydi = (this.kaydi || 0) + 1; }
  select() {}
  getContext() { return {}; }
  getClientRects() { return [1]; }
  closest(sel) { let x = this; while (x) { if (x.uyar && x.uyar(sel)) return x; x = x.parentNode; } return null; }
  contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; }
  hepsi() { return this.cocuk.flatMap((c) => [c, ...c.hepsi()]); }
  uyar(sel) {
    return sel.split(",").some((s) => {
      s = s.trim(); const m = s.match(/^([a-z]*)((?:\.[\w-]+)*)((?:\[[^\]]+\])*)$/i); if (!m) throw new Error("seçici: " + s);
      if (m[1] && this.tagName !== m[1].toUpperCase()) return false;
      for (const c of (m[2].match(/\.[\w-]+/g) || [])) if (!this.sinifVar(c.slice(1))) return false;
      for (const a of (m[3].match(/\[[^\]]+\]/g) || [])) { const q = a.slice(1, -1).match(/^([\w-]+)(?:="([^"]*)")?$/); if (!q) throw new Error("nitelik: " + a); if (q[2] === undefined ? !this.hasAttribute(q[1]) : this.getAttribute(q[1]) !== q[2]) return false; }
      return true;
    });
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) { return this.hepsi().filter((e) => e.uyar(sel)); }
}
/* gk2ux7: Görsel aramayı ilk4 ile kısaltır; gerçek işlev KU'dan okunur (sahte "Metin N" slaytları anlamsız sayılır, konuya düşer) */
const ILK4 = (() => { const c = { EN: false, r: null }, d = KU.match(/var DURAK=[^\n]*(?:\n(?!function)[^\n]*)*/)[0], i = KU.indexOf("function ilk4("); vm.runInNewContext(d + "\n" + KU.slice(i, KU.indexOf("\n}", i) + 2) + "\nr=ilk4;", c); return c.r; })();
class Dlg extends E {
  constructor(doc, cls) { super("dialog", doc, cls); this.open = false; }
  showModal() { this.open = true; }
  close() { if (!this.open) return; this.open = false; this.yay("close"); }
}
function belge() {
  const doc = { activeElement: null };
  doc.body = new E("body", doc); doc.documentElement = new E("html", doc);
  doc.createElement = (t) => (t === "dialog" ? new Dlg(doc) : new E(t, doc));
  doc.createElementNS = (ns, t) => new E(t, doc);
  doc.createTextNode = (t) => { const x = new E("#text", doc); x._t = String(t); return x; };
  return doc;
}

/* ---------- ortam: pencere modülü + paylaşılan durum ---------- */
function ortam({ vid = false, en = false, n = 7, begen = [], stok = null, konu = "sepet", deneme = null } = {}) {
  const doc = belge(), K = { istek: [], git: [], durum: [], toast: [], geri: 0, saat: 1e6 };
  const T = en ? (tr, e) => e : (tr) => tr;
  const el = (tag, cls, metin) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (metin != null) e.textContent = metin; return e; };
  const ikon = (ad) => { const s = new E("svg", doc, "ikon"); s.setAttribute("data-ikon", ad); s.setAttribute("aria-hidden", "true"); return s; };
  const dugme = (cls, ik, metin, etiket) => { const b = el("button", "btn " + cls); b.type = "button"; if (ik) b.appendChild(ikon(ik)); if (metin) b.appendChild(el("span", null, metin)); if (etiket) { b.setAttribute("aria-label", etiket); b.setAttribute("data-ipucu", etiket); } return b; };
  const pasif = (b, x) => { if (!b) return; if (x) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled"); };
  const dby = (b, id, on) => { const l = (b.getAttribute("aria-describedby") || "").split(/\s+/).filter((x) => x && x !== id); if (on) l.push(id); if (l.length) b.setAttribute("aria-describedby", l.join(" ")); else b.removeAttribute("aria-describedby"); };
  const st = { mesgul: false, slayt: 0, oynat: null, t: { aspect: "4:5" }, q: "", konu,
    sahneler: Array.from({ length: n }, (_, i) => ({ text: "Metin " + (i + 1), sub: "", begen: begen.includes(i) })) };
  const opener = el("button", "btn btn-cizgi kr-degis-ac"); doc.body.appendChild(opener);
  const ctx = { T, EN: en, VID: vid, MOD: vid ? "video" : "gorsel", d: doc, el, ikon, dugme, pasif, dby, pasifMi: (b) => b.getAttribute("aria-disabled") === "true",
    st, M: { aspects: { "4:5": [4, 5], "9:16": [9, 16] }, drawSlide() {} }, S: { toast: (m) => K.toast.push(m), durum: (m) => K.durum.push(m) },
    KE: { aktarNot() {}, hataMetni: () => "x", ilerleYaz() {}, mesgul() {}, sure() {}, yerelBirak() {}, vidSekmeVar: () => false },
    R: { liste: null, degisB: opener }, TURLER: ["image/png", "image/jpeg", "image/webp"], MAXB: 5e6, YEREL_N: 0,
    boyut() {}, proje: () => ({}), medyaTur: (s) => (s.gorsel ? "foto" : "yok"), medyaAd: (t) => (t === "foto" ? T("Fotoğraf", "Photo") : T("Görselsiz · renk", "No media · colour")),
    kunye: () => el("p"), vidKunye: () => el("p"), stokVar: () => !!stok, stokKilit: () => false, ilk4: (t) => (vid || /^Metin \d/.test(t || "") ? "" : ILK4(t)), tekil: (i) => (vid ? T((i + 1) + ". sahne", "Scene " + (i + 1)) : T((i + 1) + ". slayt", "Slide " + (i + 1))), tekilK: (i) => (vid ? T((i + 1) + ". sahne", "Scene " + (i + 1)) : T((i + 1) + ". slayt", "Slide " + (i + 1))).toLocaleLowerCase("en-US"),
    sahneyeGit: (i) => K.git.push(i), slaytGit() {}, oynatYaz() {}, gorselYenile() {}, guncelle() {}, vidBirak() {} };
  /* stok ucu: yanıt sırayla `stok` dizisinden; her istek K.istek'e yazılır */
  if (stok) {
    ctx.S.stok = (qs) => { K.istek.push(qs); const y = stok[Math.min(K.istek.length, stok.length) - 1]; return y.kod ? Promise.reject(y) : Promise.resolve(y); };
    ctx.S.D = { stock: true }; ctx.S.stokYayin = () => {}; ctx.STOK_ONB = {}; ctx.PX = "https://www.pexels.com/"; ctx.dis = (a) => a;
    ctx.stokIstek = (x, q, sayfa, lg) => ({ qs: q + "|" + sayfa, an: q + "|" + sayfa + "|" + lg }); ctx.stokYonu = () => "dik"; ctx.stokYayin = () => {};
    ctx.izgaraYaz = () => {}; ctx.denemeDurum = () => ""; ctx.denemeKalan = () => 0; ctx.gTercih = () => ""; ctx.vidSekmeVar = () => false; ctx.girisYol = () => "/giris"; ctx.aramaMetni = (t) => t || "";
    ctx.stokHata = (e) => "Hata metni " + e.kod;
  }
  /* deneme: harcama ucu bu hatayla döner; resim() yüklemeyi tamamlar */
  if (deneme) { ctx.denemeDurum = () => "var"; ctx.denemeKalan = () => 1; ctx.S.stokKullan = () => Promise.reject(deneme); }
  const resimler = []; class Image { constructor() { this.naturalWidth = 10; resimler.push(this); } }
  const window = { addEventListener() {}, smcGeri: 0 };
  const history = { state: null, pushState(s) { this.state = s; }, back() { K.geri++; this.state = null; } };
  vm.runInNewContext(KD, { window, document: doc, history, Date: { now: () => K.saat }, Promise, setTimeout, clearTimeout, requestAnimationFrame: (f) => setTimeout(f, 0), URL, Image });
  ctx.odakHedef = () => (ctx.DG ? ctx.DG.dlg.querySelector('[data-dg="stok"]') : null);
  const api = window.ckModul["kurgu-degis"].kur(ctx);
  const dlg = () => doc.body.querySelector("dialog.kr-degis");
  const q = (s) => dlg().querySelector(s);
  /* pencerenin tüm metni: görünür + aria-label + sr (gizli sr dahil; ekran okuyucu da duyar) */
  const tumMetin = () => { const d = dlg(); return [d.textContent, ...d.querySelectorAll("[aria-label]").map((e) => e.getAttribute("aria-label")), ...d.querySelectorAll("[data-ipucu]").map((e) => e.getAttribute("data-ipucu"))].join(" | "); };
  const konum = () => q(".kr-degis-serit").querySelectorAll(".kr-degis-kare").findIndex((b) => b.hasAttribute("aria-current"));
  return { resim: () => resimler.at(-1).onload(), api, ctx, st, doc, K, opener, dlg, q, tumMetin, konum, ilerle: (ms = 500) => { K.saat += ms; }, ac: (i = 0) => { opener.focus(); api.degisAc(i, opener); } };
}

/* ---------- a) durum bir kez, Beğendim ayrı ---------- */
test("a1) görselsiz sahne: üstteki 'Görselsiz · renk' yazısı gizli, durumu basılı düğme söyler; fotoğraflı sahnede yazı görünür", () => {
  for (const vid of [true, false]) {
    const o = ortam({ vid }); o.ac(0);
    assert.equal(o.q(".kr-degis-bilgi").hidden, true); assert.equal(o.q(".kr-degis-renk").getAttribute("aria-pressed"), "true");
    o.st.sahneler[0].gorsel = { id: "p1" }; o.api.degisYaz();
    assert.equal(o.q(".kr-degis-bilgi").hidden, false); assert.equal(o.q(".kr-degis-bilgi").querySelector(".kr-medya-tur").textContent, "Fotoğraf");
    assert.equal(o.q(".kr-degis-renk").getAttribute("aria-pressed"), "false");
  }
  assert.ok(KC.includes(".kr-stok-hata[hidden],.kr-degis-bilgi[hidden]{display:none}"));
});

test("a2) Beğendim seçenek listesinde değil, sahne başlığının yanında; tam ad aria-label'da ve görünen metni içerir; not bağlı", () => {
  for (const [vid, en, ad, gor, not] of [[true, false, "Bu sahneyi beğendim", "Beğendim", "Şeritte işaretlenir"], [false, false, "Bu slaytı beğendim", "Beğendim", "Şeritte işaretlenir"],
    [true, true, "Keep this scene", "Keep", "Marked in the strip"], [false, true, "Keep this slide", "Keep", "Marked in the strip"]]) {
    const o = ortam({ vid, en }); o.ac(1);
    const ust = o.q(".kr-degis-ust"), b = ust.querySelector(".kr-degis-begen");
    assert.ok(b && ust.querySelector(".kr-degis-no"), "başlıkla aynı satırda");
    assert.equal(o.dlg().querySelectorAll(".kr-degis-begen").length, 1);
    assert.equal(b.closest(".kr-degis-ust"), ust); assert.ok(!o.q(".kr-degis-sec-h").parentNode.querySelectorAll("[data-dg]").filter((z) => !ust.contains(z)).includes(b));
    assert.equal(b.querySelectorAll("span").find((z) => !z.sinifVar("kr-degis-begen-tik")).textContent, gor);
    assert.equal(b.getAttribute("aria-label"), ad); assert.ok(ad.toLowerCase().includes(gor.toLowerCase()), "WCAG 2.5.3");
    const n = ust.querySelector(".kr-degis-begen-not"); assert.equal(n.textContent, not); assert.equal(n.hidden, false); assert.equal(b.getAttribute("aria-describedby"), n.id);
  }
});

test("a3) Beğendim: yeniden çizimde tek düğme kalır, odak ve basılı durum korunur; tıkla şeritteki ✓ değişir", () => {
  const o = ortam({ vid: true }); o.ac(2); let b = o.q(".kr-degis-begen"); b.focus(); b.click();
  b = o.q(".kr-degis-begen"); assert.equal(b.getAttribute("aria-pressed"), "true"); assert.equal(o.doc.activeElement, b);
  assert.equal(o.dlg().querySelectorAll(".kr-degis-begen").length, 1);
  assert.ok(o.q(".kr-degis-serit").querySelectorAll(".kr-degis-kare")[2].querySelector(".kr-degis-tik"));
  assert.match(kural(".kr-degis-begen"), /min-height:var\(--dokunma\)/);
});

/* ---------- b) sorgu ---------- */
const UZUN = "yağmurlu bir günde tahta masada kahve ve dizüstü bilgisayar x"; /* 60+ harf */
test("b1) arama sorgusu ikinci satırda ve gösterimde kısaltılmadan (Video konunun tamamı, Görsel en çok 4 anlamlı kelime: gk2ux7)", () => {
  assert.ok(UZUN.length >= 60);
  const g = ortam({ stok: [{ photos: [] }], konu: UZUN }); g.ac(0);
  assert.equal(g.q(".kr-degis-stok").querySelector(".kr-degis-stok-m").cocuk[1].textContent, "“yağmurlu günde tahta masada”");
  const o = ortam({ vid: true, stok: [{ photos: [] }], konu: UZUN }); o.ac(0);
  const m = o.q(".kr-degis-stok").querySelector(".kr-degis-stok-m");
  assert.deepEqual(m.cocuk.map((c) => c.textContent), ["Stok ara", "“" + UZUN + "”"]); assert.ok(m.cocuk[1].sinifVar("kr-degis-q"));
  assert.match(kural(".kr-degis-stok-m"), /flex-direction:column/);
  const q = kural(".kr-degis-q"); assert.match(q, /white-space:normal/); assert.match(q, /overflow-wrap:anywhere/); assert.doesNotMatch(q, /ellipsis|max-width|nowrap|line-clamp/);
});

/* ---------- c) stok hatası ---------- */
const HATA = { kod: "stock_fail" };
async function hatali(o) { o.ac(0); await bekle(); o.q(".kr-degis-stok").click(); await bekle(); return o.doc.body.querySelector("dialog.kr-stok-dlg"); }
test("c1) hata kutusu ck-durum: ikon + ne oldu + neden + Kod + tek eylem; ayrı rol yok (duyuru status satırında)", async () => {
  for (const [en, bas, kod, dugme] of [[false, "Arama yapılamadı", "Kod: stok_fail", "Yeniden dene"], [true, "Search didn’t work", "Code: stok_fail", "Try again"]]) {
    const o = ortam({ vid: true, en, stok: [HATA] }), d = await hatali(o), k = d.querySelector(".kr-stok-hata");
    assert.equal(k.hidden, false); assert.ok(k.sinifVar("ck-durum") && k.sinifVar("ck-durum--hata"));
    assert.equal(k.querySelector("svg").getAttribute("data-ikon"), "uyari"); assert.equal(k.querySelector(".ck-durum__baslik").textContent, bas);
    assert.equal(k.querySelector(".ck-durum__metin").textContent, "Hata metni stock_fail", "neden metni stokHata'dan, değişmeden");
    assert.equal(k.querySelector(".ck-durum__kod").textContent, kod);
    const gor = k.querySelector(".ck-durum__eylem").cocuk.filter((z) => !z.hidden); assert.equal(gor.length, 1); assert.equal(gor[0].textContent, dugme);
    assert.equal(k.hasAttribute("role"), false); assert.ok(d.querySelector(".sr[role=\"status\"]").textContent.includes("Hata metni stock_fail"));
  }
});

test("c2) Yeniden dene tek istek atar; kendiliğinden tekrar yok; yine olmazsa odak düğmede, olursa kutu gizli", async () => {
  const o = ortam({ vid: true, stok: [HATA, HATA, { photos: [{ id: 1 }] }] }), d = await hatali(o), t = d.querySelector(".kr-stok-hata").querySelector("button");
  assert.equal(o.K.istek.length, 1); await bekle(60); assert.equal(o.K.istek.length, 1, "kendiliğinden tekrar yok");
  t.focus(); t.click(); assert.ok(o.doc.activeElement.sinifVar("kr-stok-arab"), "beklerken odak Ara'da"); await bekle();
  assert.equal(o.K.istek.length, 2); assert.equal(o.K.istek[1], o.K.istek[0]); assert.equal(o.doc.activeElement, t);
  t.click(); await bekle(); assert.equal(o.K.istek.length, 3); assert.equal(d.querySelector(".kr-stok-hata").hidden, true);
});

test("c3) sonraki sayfa takılırsa Yeniden dene o sayfayı ister (önbellekteki ilk sayfayı değil); sorgu değiştiyse baştan arar", async () => {
  const o = ortam({ stok: [{ photos: [{ id: 1 }], next: true }, HATA, HATA, { photos: [{ id: 2 }] }] }), d = await hatali(o), daha = d.querySelector(".kr-stok-daha"), t = d.querySelector(".kr-stok-hata").querySelector("button");
  assert.equal(daha.hidden, false); daha.click(); await bekle();
  assert.equal(o.K.istek[1], "sepet|2"); assert.equal(daha.hidden, true, "hata varken tek eylem");
  t.click(); await bekle(); assert.deepEqual(o.K.istek.slice(2), ["sepet|2"]);
  d.querySelector(".kr-stok-q").value = "masa"; t.click(); await bekle(); assert.equal(o.K.istek[3], "masa|1");
});

test("c4) işe yaramayacaksa Yeniden dene yok: günlük kişisel hak ve hazır değil; oturum düştüyse yalnız Giriş yap", async () => {
  const gorunen = async (h) => { const o = ortam({ stok: [h] }), d = await hatali(o); return d.querySelector(".ck-durum__eylem").cocuk.filter((z) => !z.hidden).map((z) => z.textContent); };
  assert.deepEqual(await gorunen({ kod: "limit" }), []); assert.deepEqual(await gorunen({ kod: "not_ready" }), []);
  assert.deepEqual(await gorunen({ kod: "email_unverified" }), []); assert.deepEqual(await gorunen({ kod: "bad_input" }), []);
  assert.deepEqual(await gorunen({ kod: "login_required" }), ["Giriş yap"]);
  assert.deepEqual(await gorunen({ kod: "limit", per: "hour" }), ["Yeniden dene"]); assert.deepEqual(await gorunen({ kod: "limit", scope: "global" }), ["Yeniden dene"]);
});

test("c5) stok penceresi kapanınca odak Stok ara düğmesine, medya penceresi kapanınca açan düğmeye döner", async () => {
  const o = ortam({ vid: true, stok: [HATA] }), d = await hatali(o);
  d.querySelector(".kr-stok-kapat").click(); assert.equal(d.open, false); assert.ok(o.doc.activeElement.sinifVar("kr-degis-stok"));
  o.q(".kr-degis-kapat").click(); await bekle(); assert.equal(o.dlg().open, false); assert.equal(o.doc.activeElement, o.opener);
});

test("c6) 'Daha fazla göster' takılırsa: beklerken düğme görünür ve ikinci tık istek atmaz; hatada odak Yeniden dene'de, kutu görünür alana kayar", async () => {
  const o = ortam({ vid: true, stok: [{ photos: [{ id: 1 }], next: true }, HATA] }), d = await hatali(o), daha = d.querySelector(".kr-stok-daha"), k = d.querySelector(".kr-stok-hata");
  daha.focus(); daha.click(); daha.click();
  assert.equal(daha.hidden, false); assert.equal(o.doc.activeElement, daha); assert.equal(daha.getAttribute("aria-busy"), "true"); await bekle();
  assert.equal(o.K.istek.length, 2); assert.equal(k.hidden, false); assert.ok(k.kaydi >= 1);
  assert.equal(o.doc.activeElement, k.querySelector("button")); assert.equal(daha.hidden, true); assert.equal(daha.hasAttribute("aria-busy"), false);
});

test("c7) sonraki sayfa boş dönüp liste biterse odak gizlenen düğmede kalmaz", async () => {
  for (const foto of [true, false]) {
    const o = ortam({ stok: [{ photos: [{ id: 1 }], next: true }, { photos: [] }] }), d = await hatali(o), daha = d.querySelector(".kr-stok-daha");
    let f = null; if (foto) { f = o.ctx.el("button", "kr-stok-foto"); d.querySelector(".kr-stok-izgara").appendChild(f); }
    daha.focus(); daha.click(); await bekle(); assert.equal(daha.hidden, true);
    if (foto) assert.equal(o.doc.activeElement, f); else assert.ok(o.doc.activeElement.sinifVar("kr-stok-arab"));
  }
});

test("c8) seçerken oturum düşerse başlık ve neden eklemeyi anlatır, eylem Giriş yap (btn sınıfıyla); yeni aramada başlık geri döner", async () => {
  for (const [en, bas, m, ara] of [[false, "Görsel eklenemedi", "Görsel eklemek için giriş yap.", "Arama yapılamadı"], [true, "Couldn’t add the image", "Sign in to add an image.", "Search didn’t work"]]) {
    const o = ortam({ en, stok: [{ photos: [{ id: 1 }] }, HATA], deneme: { kod: "login_required" } }), d = await hatali(o), k = d.querySelector(".kr-stok-hata");
    o.api.sec({ id: 1, src: { large: "x" } }, o.ctx.el("button", "kr-stok-foto")); o.resim(); await bekle();
    assert.equal(k.querySelector(".ck-durum__baslik").textContent, bas); assert.equal(k.querySelector(".ck-durum__metin").textContent, m);
    const g = k.querySelector(".ck-durum__eylem").cocuk.filter((z) => !z.hidden); assert.equal(g.length, 1); assert.equal(g[0].tagName, "A"); assert.ok(g[0].sinifVar("btn") && g[0].sinifVar("btn-cizgi"));
    d.querySelector(".kr-stok-q").value = "masa"; d.querySelector("form").yay("submit"); await bekle(); assert.equal(k.querySelector(".ck-durum__baslik").textContent, ara);
  }
});

test("c9) açan düğme bu arada yeniden çizildiyse odak medya penceresindeki yeni Stok ara'ya döner", async () => {
  const o = ortam({ stok: [HATA] }), d = await hatali(o), eski = o.q(".kr-degis-stok"); eski.remove();
  const yeni = o.ctx.el("button", "btn"); yeni.setAttribute("data-dg", "stok"); o.dlg().appendChild(yeni);
  d.querySelector(".kr-stok-kapat").click(); assert.equal(o.doc.activeElement, yeni);
});

/* ---------- d) + e) metin ---------- */
test("d1) Marka özeti boşken 'Eklenmedi' / 'Not added' (dolu değer gibi okunan 'ad, logo, fotoğraf' yok)", () => {
  assert.ok(KU.includes("R.oz_marka.textContent=mk.length?mk.join(' · '):T('Eklenmedi','Not added');")); assert.ok(!KU.includes("'ad, logo, fotoğraf'"));
});
test("e1) kurgu-degis.js kullanıcıya 'indirildi' / 'downloaded' demez (yorumlar hariç)", () => {
  const kod = KD.replace(/\/\*[\s\S]*?\*\//g, ""); assert.doesNotMatch(kod, /indirildi/i); assert.doesNotMatch(kod, /downloaded/i);
});

/* ---------- f) ?v ---------- */
test("f1) ?v: studyo-kurgu.css f36, studyo-kurgu.js f82 dört sayfada; kurgu-degis.js f24", () => {
  for (const s of ["video.html", "en/video.html", "gorsel.html", "en/visual.html"]) {
    const h = oku(s); assert.deepEqual(h.match(/studyo-kurgu\.(?:css|js)\?v=[a-z0-9]+/g).sort(), ["studyo-kurgu.css?v=f36", "studyo-kurgu.js?v=f82"], s);
  }
  assert.ok(KU.includes("var MV={'kurgu-degis.js':'f24',"));
});
