/* tas4: Kısa video SONUÇ ekranının telefon ve tablet kuruluşu (<1024). Üstte tek ince satır, büyük tuval, kayan sahne şeridi,
   menü çubuğunun üstünde yapışık İndir / Paylaş. Ölçü ve ekran kanıtı tarayıcıda; burada kuruluşu taşıyan sözleşme sabitlenir. */
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
const KOK = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (y) => readFileSync(new URL(y, KOK), "utf8");
const VC = oku("assets/studyo-video.css"), JS = oku("assets/tasarim-sahne.js"), KU = ["studyo-kurgu", "studyo-kurgu-ek", "studyo-kurgu-yayin"].map((x) => oku(`assets/${x}.js`)).join("\n");
const HTML = [["tr", oku("video.html")], ["en", oku("en/video.html")]];
const V = 'body[data-studyo="video"] #icerik ';
const B9 = VC.slice(VC.indexOf("9 · tas4")), J4 = JS.slice(JS.indexOf("/* tas4:"));
const DAR = B9.slice(B9.indexOf("@media (max-width:1023px){"), B9.indexOf("\n}", B9.indexOf("@media (max-width:1023px){")));

/* küçük DOM: yalnız tas4'ün kullandığı kadarı */
class Dugum {
  constructor(tag, id = "", cls = "") { Object.assign(this, { tag, id, className: cls, ch: [], parentNode: null, attrs: {}, scrollLeft: 0, title: "", hidden: false, dataset: {}, nodeType: 1 }); }
  _cik() { if (this.parentNode) { const c = this.parentNode.ch; c.splice(c.indexOf(this), 1); this.parentNode = null; } }
  insertBefore(n, r) { n._cik(); const i = r ? this.ch.indexOf(r) : this.ch.length; assert.ok(i >= 0, "referans çocuk değil"); this.ch.splice(i, 0, n); n.parentNode = this; if (Dugum.odak && n.contains(Dugum.odak)) Dugum.odak = null; n.scrollLeft = 0; return n; }
  appendChild(n) { return this.insertBefore(n, null); }
  removeChild(n) { n._cik(); }
  contains(n) { for (; n; n = n.parentNode) if (n === this) return true; return false; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "class") this.className = v; }
  hasAttribute(k) { return k in this.attrs; }
  get firstChild() { return this.ch[0] || null; }
  get lastElementChild() { return this.ch.filter((x) => x.nodeType === 1).at(-1) || null; }
  get nextElementSibling() { const c = this.parentNode.ch.filter((x) => x.nodeType === 1); return c[c.indexOf(this) + 1] || null; }
  get textContent() { return this.nodeType === 3 ? this.metin : this.ch.map((x) => x.textContent).join(""); }
  hepsi() { return [this, ...this.ch.flatMap((x) => x.hepsi())]; }
  querySelector(s) {
    if (s.startsWith(":scope>.")) return this.ch.find((x) => x.className.split(" ").includes(s.slice(8))) || null;
    if (s === "#son-menu[data-grup]") return this.hepsi().find((x) => x.id === "son-menu") || null;
    return this.hepsi().find((x) => x !== this && x.className.split(" ").includes(s.slice(1))) || null;
  }
  focus() { Dugum.odak = this; }
}
function kur({ dar = true, en = false, menu = false } = {}) {
  Dugum.odak = null;
  const D = (t, i, c, ...k) => { const n = new Dugum(t, i, c); k.forEach((x) => n.appendChild(x)); return n; };
  const M = (m) => { const n = new Dugum("#", "", ""); n.nodeType = 3; n.metin = m; return n; };
  const yeni = D("button", "yeni-taslak", "btn", M(en ? "New draft" : "Yeni taslak"));
  const ust = D("div", "", "st-sonuc-ust", D("h2", "sonuc-baslik", ""), menu ? D("div", "son-menu", "son-menu", yeni) : yeni, D("div", "", "st-sonuc-meta"));
  const eylem = D("div", "", "kr-eylem", D("button", "kr-indir", "btn")), serit = D("ul", "", "kr-serit", D("button", "kare2", "kr-kare"));
  const k = D("div", "", "kr-sahne-k", D("div", "", "kr-oyn-sar"), eylem, D("div", "", "kr-aktar-durum"), serit);
  const medya = D("div", "studyo-medya", "", k), sonuc = D("div", "d-sonuc", "", ust, medya);
  const brif = D("div", "", "st-brif-eylem", D("button", "brif-duzenle", "btn", M(en ? "Edit" : "Düzenle")), D("button", "brif-yeniden", "btn", M(en ? "Regenerate" : "Yeniden üret"), D("span", "", "st-brif-bedel", M("1 hak"))));
  const b = D("body", "", "", brif, sonuc); b.dataset = { studyo: "video", kip: "kompakt" };
  const mq = { matches: dar, addEventListener: (_, f) => (mq.f = f) }, izle = [];
  const ctx = { document: { body: b, documentElement: { lang: en ? "en" : "tr" }, getElementById: (i) => b.hepsi().find((x) => x.id === i) || null, querySelector: (s) => b.querySelector(s),
    createElement: (t) => new Dugum(t), createElementNS: (_, t) => new Dugum(t), createComment: () => { const n = new Dugum("!"); n.nodeType = 8; return n; }, get activeElement() { return Dugum.odak || b; } } };
  ctx.window = { MutationObserver: true, matchMedia: () => mq }; ctx.MutationObserver = class { constructor(f) { izle.push(f); } observe() {} };
  vm.createContext(ctx); vm.runInContext(J4, ctx);
  return { b, brif, ust, yeni, k, serit, eylem, sonuc, mq, bak: () => izle.forEach((f) => f()), genislik: (d) => { mq.matches = d; mq.f(); }, D };
}
const sira = (n) => n.ch.filter((x) => x.nodeType === 1).map((x) => x.id || x.className);

test("tas4 üst satır: Düzenle, Yeniden üret (bedeliyle), Geçmiş ve Yeni taslak tek satırda; düğmelerin adı kalır (TR/EN)", () => {
  for (const en of [false, true]) {
    const o = kur({ en });
    assert.deepEqual(sira(o.brif), ["brif-duzenle", "brif-yeniden", "btn btn-cizgi st-brif-d vd-gecmis", "yeni-taslak"]);
    const [d, y, g, t] = o.brif.ch;
    assert.equal(d.textContent, en ? "Edit" : "Düzenle"); assert.equal(d.title, d.textContent);
    assert.equal(y.textContent, (en ? "Regenerate" : "Yeniden üret") + "1 hak", "bedel düğmenin adında kalır");
    assert.equal(g.href, en ? "/en/hesap/history" : "/hesap/gecmis"); assert.equal(g.attrs["aria-label"], en ? "History" : "Geçmiş"); assert.equal(t.title, en ? "New draft" : "Yeni taslak");
    o.bak(); o.bak(); assert.equal(o.brif.ch.length, 4, "yeniden çizimde ikinci kopya yok");
  }
});
test("tas4 sahne şeridi <1024'te oynatıcının hemen altında (DOM sırası = görünen sıra); ≥1024'te eski yerinde, sonda", () => {
  const o = kur(); assert.deepEqual(sira(o.k), ["kr-oyn-sar", "kr-serit", "kr-eylem", "kr-aktar-durum"]);
  o.genislik(false); assert.deepEqual(sira(o.k), ["kr-oyn-sar", "kr-eylem", "kr-aktar-durum", "kr-serit"]);
  const g = kur({ dar: false }); assert.deepEqual(sira(g.k), ["kr-oyn-sar", "kr-eylem", "kr-aktar-durum", "kr-serit"]); assert.equal(g.yeni.parentNode, g.ust, "masaüstünde Yeni taslak yerinde");
});
test("tas4 geri dönüş: pencere genişleyince ya da sonuç kapanınca Yeni taslak eski yerine, aynı sıraya döner; menülü hâl birlikte taşınır", () => {
  for (const menu of [false, true]) {
    const o = kur({ menu }), ilk = ["sonuc-baslik", menu ? "son-menu" : "yeni-taslak", "st-sonuc-meta"], oge = menu ? "son-menu" : "yeni-taslak";
    assert.equal(sira(o.brif).at(-1), oge); o.genislik(false); assert.deepEqual(sira(o.ust), ilk); assert.equal(o.ust.ch.length, 3, "yer tutucu kalmaz");
    o.genislik(true); assert.equal(sira(o.brif).at(-1), oge); o.sonuc.hidden = true; o.bak(); assert.deepEqual(sira(o.ust), ilk);
  }
});
test("tas4 taşımada klavye odağı ve şeridin kaydırması korunur", () => {
  const o = kur(); o.yeni.focus(); o.serit.scrollLeft = 120; o.genislik(false);
  assert.equal(Dugum.odak, o.yeni); assert.equal(o.serit.scrollLeft, 120);
  o.serit.ch[0].focus(); o.genislik(true); assert.equal(Dugum.odak, o.serit.ch[0]);
});
test("tas4 kapsam: betik ağ, taslak, hak ve HTML dizesi kullanmaz; css yalnız <1024 (ikon öğeleri tabanda gizli), satır içi stil ve !important yok", () => {
  assert.ok(!/fetch|XMLHttp|localStorage|sessionStorage|innerHTML|insertAdjacentHTML|\.style\b|addEventListener\('click'/.test(J4));
  assert.ok(B9.includes('body[data-studyo="video"] .vd-i,body[data-studyo="video"] .vd-gecmis{display:none}\n@media (max-width:1023px){'));
  assert.ok(!/!important|(^|[;{\s])order:/.test(B9), "görsel sıra css order ile değiştirilmez");
  assert.ok(!/min-width:(1024|1[1-9]\d\d)px/.test(B9));
});
test("tas4 tuval: boy ekranda kalan yerden gelir, tam ekran hariç", () => {
  assert.ok(DAR.includes("--vd-yer:calc(var(--vd-boy) - var(--st-ust) - var(--brif-h,49px) - var(--vd-not) - var(--vd-bar) - var(--vd-dip) - var(--vd-bant) - var(--s2))"), "açık çerez bandı da düşülür");
  assert.ok(DAR.includes(".kr-oyn-sar:not(.kr-tam) .kr-cerceve{width:min(100%,max(140px,"));
  assert.ok(DAR.includes("--vd-boy:100vh;") && DAR.includes("@supports (height:1svh){") && DAR.includes("--vd-boy:100svh}"), "svh bilmeyen tarayıcıda vh");
  assert.match(B9, /@media \(max-width:1023px\) and \(min-width:560px\) and \(max-height:500px\)\{/, "yatay telefon: çerçeve solda, eylemler sağda (ayrıntı: studyo-tas10)");
});
test("tas4 yapışık çubuk: İndir ve Paylaş 52 px, alt sekme çubuğu + safe-area + çerez bandı kadar yukarıda; alçak pencerede (≤500, klavye/yatay) akışta", () => {
  assert.ok(DAR.includes("--vd-dip:calc(var(--alt-bar) + env(safe-area-inset-bottom,0px))")); assert.ok(DAR.includes("--vd-kon:calc(var(--vd-dip) + var(--vd-bant))"));
  assert.ok(DAR.includes("--vd-bant:max(0px,var(--cerez-h,0px) - 24px)"), "çubuk bandın tam üstüne oturur"); assert.ok(oku("assets/studyo-kurgu.js").includes("getBoundingClientRect().height+24)"), "--cerez-h banttan 24 px yüksek");
  assert.ok(!B9.includes("100vw"), "klasik kaydırma çubuğu genişliği ortalamayı kaydırmaz");
  assert.ok(DAR.includes("--vd-dip:env(safe-area-inset-bottom,0px);--vd-ray:var(--kb-ray)"), "861–1023: alt çubuk yok, sol ray var");
  const i = DAR.indexOf("@media screen and (min-height:501px){"), f = DAR.indexOf("position:fixed;z-index:var(--ck-z-yapiskan)");
  assert.ok(i > 0 && f > i); assert.ok(!DAR.slice(0, i).includes("position:fixed"));
  assert.ok(DAR.includes(V + ".kr-sahne-k>.kr-eylem>:is(.kr-indir-g,.kr-yayin-git){position:fixed;z-index:var(--ck-z-yapiskan);bottom:calc(var(--vd-kon) + var(--s2));box-sizing:border-box;height:52px;margin:0}"));
  assert.ok(DAR.includes("#icerik:has(.kr-eylem){padding-bottom:calc(var(--vd-kon) + var(--vd-bar) + var(--s4))}"), "sayfa sonu çubuğun altında kalmaz"); assert.ok(DAR.includes("scroll-padding-bottom:"), "odak çubuğun altında kalmaz");
  assert.ok(DAR.includes(".kr-indir-menu{top:auto;bottom:calc(100% + var(--s2))"), "indirme menüsü yukarı açılır");
  for (const c of ["kr-indir-g", "kr-yayin-git", "kr-indir-menu", "kr-eylem", "kr-serit", "kr-sahne-k"]) assert.ok(KU.includes(c), c);
});
test("tas4 ayarlar: kart yerine düz gruplar; 12+ sahnenin katlı düzenine dokunulmaz", () => {
  assert.ok(DAR.includes(":is(details.kr-grup,.kr-ses-kart,.kr-yayin){padding-inline:")); assert.ok(!/\.kr-sahneler\.kr-katli|\.kr-katli[ >]/.test(B9));
  assert.equal((B9.match(/\.kr-sahneler(?!:not\(\.kr-katli\))/g) || []).length, 0);
});
test("tas4 ?v: tasarim-sahne.js f5, studyo-video.css f61 (TR + EN), tasarim-sahne.css değişmedi", () => {
  for (const [d, h] of HTML) for (const [f, v] of [["tasarim-sahne.js", "f6"], ["studyo-video.css", "f64"], ["tasarim-sahne.css", "f4"]]) {
    const b = h.match(new RegExp(f.replace(".", "\\.") + "\\?v=f\\d+", "g")); assert.deepEqual(b, [`${f}?v=${v}`], d);
  }
});

test("tas4 — bildirim yapışık çubuğun üstünde, kayıt sürerken üst satır taşmaz", () => {
  assert.ok(DAR.includes('body[data-studyo="video"][data-kip="kompakt"]:has(#icerik .kr-eylem) :is(.ck-toast-bolge,#toast){bottom:calc(var(--vd-dip) + var(--vd-bant) + var(--vd-bar) + var(--s2))}'));
  assert.match(DAR, /#brif-mesgul\{position:absolute;width:1px;height:1px[^}]*clip-path:inset\(50%\)/);
});

test("tas4: akışta kalan (alçak ekran) eylem satırında Medyayı değiştir ve Oran kesilmeden alt satıra geçer", () => {
  assert.ok(DAR.includes(".kr-eylem>.kr-degis-ac{flex:1 1 140px;") && DAR.includes(".kr-eylem>.kr-oran-k{flex:1 1 120px}"));
});

test("tas4 dar telefon: uzun indirme adı düğmenin içinde iki satıra iner; ≤259'da konu kendi satırında", () => {
  assert.match(DAR, /@media \(max-width:429px\)\{[^@]*\.kr-indir-ad\{min-width:0;line-height:var\(--ck-lh-14\);white-space:normal\}/);
  assert.match(B9, /@media \(max-width:259px\)\{[^@]*\.st-brif-ic\{flex-wrap:wrap\}[^@]*\.st-brif-konu\{flex:1 0 100%;min-width:0\}/);
});
