// node --test src/studyo-gk2ux2.test.mjs — 29.12 Görsel gk2ux2 (gk2ux YOL, K4): ≥1024'te sonuç iki sütun. Solda yapışkan slayt + kontrol + şerit + İndir,
// sağda kartlar ve Tasarım. Nokta dizisi yok, tek görselde Tam ekran "Önizleme" satırında. Kısa video ve <1024 düzeni aynı kalır.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KU = oku("assets/studyo-kurgu.js"), GC = oku("assets/studyo-gorsel.css"), KC = oku("assets/studyo-kurgu.css");
const BOLUM = GC.slice(GC.indexOf("/* ---------- 6) gk2ux2"), GC.indexOf("/* ---------- 7) gk2ux6"));
const G = "body[data-studyo=gorsel] ";

function kes(src, bas, son) {
  const i = src.indexOf(bas); assert.ok(i >= 0, "bulunamadı: " + bas);
  const j = src.indexOf(son, i + bas.length); assert.ok(j > i, "son bulunamadı: " + son);
  return src.slice(i, j);
}
/* parantez sayarak @media gövdesi */
function ortam(sorgu) {
  const i = BOLUM.indexOf(sorgu + "{"); assert.ok(i >= 0, "yok: " + sorgu);
  let n = 0, j = i + sorgu.length;
  for (; j < BOLUM.length; j++) { if (BOLUM[j] === "{") n++; else if (BOLUM[j] === "}" && !--n) break; }
  return BOLUM.slice(i + sorgu.length + 1, j);
}

/* küçük DOM: kardeş sırası ve odak (taşınan öğe tarayıcıda odağı yitirir) */
class E {
  constructor(sinif) { this.sinif = sinif; this.cocuk = []; this.ust = null; this.scrollLeft = 0; this.hidden = false; }
  contains(x) { return x === this || this.cocuk.some((c) => c.contains(x)); }
  insertBefore(c, o) {
    if (c.ust) c.ust.cocuk = c.ust.cocuk.filter((x) => x !== c);
    if (c.contains(D.activeElement)) D.activeElement = D.body;
    c.ust = this; c.scrollLeft = 0; if (o) this.cocuk.splice(this.cocuk.indexOf(o), 0, c); else this.cocuk.push(c); this.tasima = (this.tasima || 0) + 1; return c;
  }
  appendChild(c) { return this.insertBefore(c, null); }
  get nextElementSibling() { const l = this.ust.cocuk; return l[l.indexOf(this) + 1] || null; }
  querySelector(s) { return this.cocuk.find((c) => "." + c.sinif === s) || null; }
  focus(o) { D.activeElement = this; this.odakSec = o; }
}
const D = { activeElement: null, body: null };
function sahne({ genis = true, vid = false, tek = false, mm = true } = {}) {
  D.body = new E("body"); D.activeElement = D.body;
  const k = new E("kr-sahne-k"), ust = new E("kr-sahne-ust"), sar = new E("kr-oyn-sar"), kontrol = new E("kr-kontrol"), b = new E("kr-buyut-d"), eylem = new E("kr-eylem"), not = new E("kr-kirp"), sr = new E("kr-serit"), kare = new E("kr-kare");
  for (const x of [ust, sar, eylem, not, sr]) k.appendChild(x);
  sar.appendChild(kontrol); kontrol.appendChild(b); sr.appendChild(kare); k.tasima = 0;
  const mq = { matches: genis, dinle: [], addEventListener(t, f) { this.dinle.push([t, f]); } };
  const g = { d: D, canliEsik() {} /* gk2ux6 */, VID: vid, st: { tek, slayt: 0 }, R: { sahneK: k, sahneUst: ust, kontrol, buyutB: b, serit: sr, kareler: [kare] }, window: mm ? { matchMedia: (q) => { mq.q = q; return mq; } } : {} };
  vm.runInNewContext(kes(KU, "var GENIS=", "/* oynatıcının hemen altındaki ana eylemler."), g);
  return { g, mq, k, ust, kontrol, b, sr, kare, sira: () => k.cocuk.map((c) => c.sinif) };
}

test("1.1) sonuç yerleşimi ortak sahnede (tas2): sahne solda, ayar paneli sağda; bu bölümde ızgara, order ve öteki stüdyo yok", () => {
  const ts = oku("assets/tasarim-sahne.css");
  assert.ok(ts.includes("body[data-studyo] #icerik#icerik #d-sonuc:not([hidden]):has(.kr-sahne-k){position:relative;display:grid;"), "sonuç ızgarası"); // slayt şeridi | sahne | ayar paneli
  assert.ok(ts.includes("grid-template:auto auto minmax(0,1fr) auto/calc(112px + var(--s6)) minmax(0,1fr) var(--ts-panel)}"));
  assert.ok(ts.includes("body[data-studyo] #icerik#icerik #d-sonuc .kr-sahne-k>.kr-oyn-sar:not(.kr-tam){grid-area:1/2/-1/3;display:grid;grid-template-rows:minmax(0,1fr) 60px;"), "sahne sütunu boydan boya");
  assert.doesNotMatch(BOLUM, /grid-template-columns|position:sticky/);
  for (const l of BOLUM.split("\n").filter((x) => x.includes("{") && !/^\s*(\/\*|@)/.test(x))) for (const s of l.slice(0, l.indexOf("{")).split(/,(?![^(]*\))/)) assert.ok(s.trim().startsWith("body[data-studyo=gorsel] "), s);
  assert.doesNotMatch(BOLUM, /[{;]order:/, "görsel sıra DOM'da kurulur");
  assert.doesNotMatch(KC, /gk2ux2/); assert.doesNotMatch(oku("assets/studyo-video.css"), /gk2ux2/);
});
test("1.1) önizleme sayfayla kaymaz (tas2): pencere boyunu ortak sahne tutar, çerez bandı düşülür; bu bölümde iç kaydırma yok", () => {
  const ts = oku("assets/tasarim-sahne.css");
  assert.ok(ts.includes("height:calc(100dvh - var(--st-ust) - var(--cerez-h,0px));min-height:560px;margin:0;padding:0;overflow:clip}"), "pencere sabit");
  assert.match(ts, /#d-sonuc \.kr-izgara>\.kr-panel\{grid-area:3\/3;[^}]*overflow-y:auto;overscroll-behavior:contain/); // yalnız panel kayar
  assert.doesNotMatch(BOLUM, /overflow|max-height/);
});
test("1.1) sütun uzayınca (not, hata, çerez bandı) altı ekranda kalır: boyu --kr-boy'a yazılır; Video'da ve eski tarayıcıda yazılmaz", () => {
  for (const [o, ro, n] of [[{}, true, 1], [{ vid: true }, true, 0], [{}, false, 0]]) {
    const a = sahne(o), yaz = [], kur = []; a.k.offsetHeight = 661; a.k.style = { setProperty: (...x) => yaz.push(x.join(" ")) };
    if (ro) a.g.window.ResizeObserver = a.g.ResizeObserver = class { constructor(f) { this.f = f; kur.push(this); } observe(k) { this.k = k; this.f(); } };
    a.g.boyIzle(); assert.equal(kur.length, n);
    if (!n) { assert.deepEqual(yaz, []); continue; }
    assert.equal(kur[0].k, a.k); assert.equal(a.g.R.boyRo, kur[0]); a.k.offsetHeight = 789; kur[0].f(); assert.deepEqual(yaz, ["--kr-boy 661px", "--kr-boy 789px"]);
  }
  assert.match(KU, /R\.ro\.observe\(R\.cerceve\);boyIzle\(\);/); assert.match(KU, /R\.boyRo\.disconnect\(\)/);
});
test("1.1) İndir ilk ekranda: slayt sahnenin kalan yüksekliğine sığar, eylemler yanındaki panelde", () => {
  assert.match(GC, /\.kr-cerceve\{grid-area:1\/1;width:min\(100cqw,\(100cqh - 60px\)\*var\(--kr-oran,\.8\)\)\}/);
  assert.match(GC, /#d-sonuc \.kr-eylem>\.kr-oran-k\{display:flex/);
  assert.ok(oku("assets/tasarim-sahne.css").includes("body[data-studyo] #icerik#icerik #d-sonuc .kr-sahne-k>.kr-eylem{grid-area:2/3;"), "eylemler panelin üst satırında, kaymaz");
});
test("1.2) kontrol satırı slaytın altında ortalı; oran sarmala yalnız Görsel'de yazılır, tam ekran kuralına karışmaz", () => {
  assert.match(GC, /\.kr-oyn-sar:not\(\.kr-tam\)>\.kr-kontrol:not\(\[hidden\]\)\{grid-area:2\/1;display:flex;align-items:center;align-self:end;justify-self:center;width:min\(100%,560px\)\}/); // tas2: slaytın altında, ortada tek satır
  const kos = (VID) => {
    const yaz = [], hedef = (ad) => ({ style: { setProperty: (k, v) => yaz.push([ad, k, v]) }, setAttribute() {} });
    vm.runInNewContext(kes(KU, "function oranYaz(){", "\nfunction tuvalEtiket(){") + "\noranYaz();", { VID, M: { aspects: { "4:5": [1080, 1350] } }, st: { t: { aspect: "4:5" } }, R: { cerceve: hedef("cerceve"), serit: hedef("serit"), sar: hedef("sar") } });
    return yaz;
  };
  assert.deepEqual(kos(false).map((x) => x.join(" ")), ["cerceve --kr-oran 0.8", "serit --kr-oran 0.8", "sar --kr-oran 0.8"]);
  assert.deepEqual(kos(true).map((x) => x[0]), ["cerceve", "serit"]);
});
test("1.3, 1.4) nokta dizisi hiçbir genişlikte kurulmaz; ‹ › sayaç, şerit ve ok tuşları kalır; şeritte aktif kare görünür tutulur", () => {
  assert.doesNotMatch(KU, /kr-nokta|noktaKur|noktaCiz/);
  assert.match(BOLUM, /\.kr-kontrol>\.kr-saat\{flex:1;text-align:center\}/);
  assert.match(KU, /'ArrowRight'/);
  const git = (GENIS, kare) => {
    const R = { serit: { scrollLeft: 100, getBoundingClientRect: () => ({ left: 0, right: 370, width: 370 }) }, seritI: -1, kareler: [{ getBoundingClientRect: () => ({ width: 50, ...kare }) }] };
    vm.runInNewContext(kes(KU, "function seritGoster(){", "\nvar kucukT=0;") + "\nseritGoster();", { R, st: { slayt: 0 }, GENIS }); return R.serit.scrollLeft;
  };
  const m = { matches: true };
  assert.equal(git(m, { left: 390, right: 440 }), 170); assert.equal(git(m, { left: -30, right: 20 }), 70); assert.equal(git(m, { left: 50, right: 100 }), 100);
  assert.equal(git({ matches: false }, { left: 390, right: 440 }), 100, "<1024 aynı"); assert.equal(git(null, { left: 390, right: 440 }), 100, "Video aynı");
});
test("1.4) yazmak elle kaydırılan şeridi geri atlatmaz; slayt değişince ve şerit yeniden kurulunca kare görünür olur", () => {
  let w = 0; const st = { slayt: 0 }, kare = (l) => ({ getBoundingClientRect: () => ({ left: l, right: l + 50, width: 50 }) });
  const R = { seritI: -1, serit: { scrollLeft: 0, getBoundingClientRect: () => ({ left: 0, right: 370, width: w }) }, kareler: [kare(-80), kare(400)] }, g = { R, st, GENIS: { matches: true } };
  vm.runInNewContext(kes(KU, "function seritGoster(){", "\nvar kucukT=0;"), g);
  g.seritGoster(); assert.equal(R.seritI, -1, "gizliyken sayılmaz");
  w = 370; g.seritGoster(); assert.equal(R.seritI, 0); R.serit.scrollLeft = 200; g.seritGoster(); assert.equal(R.serit.scrollLeft, 200);
  st.slayt = 1; g.seritGoster(); assert.equal(R.serit.scrollLeft, 280);
  R.seritI = -1; R.serit.scrollLeft = 0; g.seritGoster(); assert.equal(R.serit.scrollLeft, 80);
  assert.match(KU, /sonI=-1;R\.seritI=-1;aktifKare\(/);
});
test("1.5) ≥1024: slayt → kontrol → şerit → eylemler DOM'da; <1024'te ve Video'da şerit sonda", () => {
  const a = sahne(); a.g.seritYer(); assert.equal(a.mq.q, "(min-width: 1024px)");
  assert.deepEqual(a.sira(), ["kr-sahne-ust", "kr-oyn-sar", "kr-serit", "kr-eylem", "kr-kirp"]);
  const ESKI = ["kr-sahne-ust", "kr-oyn-sar", "kr-eylem", "kr-kirp", "kr-serit"];
  for (const o of [{ genis: false }, { vid: true }, { mm: false }]) { const b = sahne(o); b.g.seritYer(); assert.deepEqual(b.sira(), ESKI, JSON.stringify(o)); assert.equal(b.k.tasima, 0); assert.equal(b.mq.dinle.length, o.genis === false ? 2 : 0, "seritYer + canliEsik (gk2ux6)"); }
  assert.match(kes(KU, "function sahneKur(){", "\n}\n"), /k\.appendChild\(sr\);\n  seritYer\(\);seritKur\(\);/);
});
test("1.5) eşik geçilince şerit taşınır; odak ve şerit kaydırması korunur, gereksiz taşıma yok", () => {
  const a = sahne({ genis: false }), don = a.mq.dinle[0]; a.g.seritYer(); assert.equal(don[0], "change");
  a.kare.focus(); a.sr.scrollLeft = 64; a.mq.matches = true; don[1]();
  assert.equal(a.sira()[2], "kr-serit"); assert.equal(D.activeElement, a.kare); assert.equal(a.kare.odakSec.preventScroll, true); assert.equal(a.sr.scrollLeft, 64);
  don[1](); assert.equal(a.k.tasima, 1);
  a.mq.matches = false; don[1](); assert.equal(a.sira()[4], "kr-serit"); assert.equal(D.activeElement, a.kare);
  D.activeElement = a.b; a.mq.matches = true; don[1](); assert.equal(D.activeElement, a.b, "şerit dışındaki odağa dokunulmaz");
  a.g.R = {}; don[1](); /* kurgu kapalıyken hata yok */
});
test("4.3) ≥1024: açık Tasarım grubunda alt pay var", () => {
  assert.ok(GC.includes(G + ".kr-panel>.kr-grup[open]{padding-block-end:var(--s4)}"));
});
test("9.2) tek görsel: Tam ekran 'Önizleme' satırında, tam ekrandayken kontrolde; odak düğmede kalır. Karusel ve Video aynı", () => {
  const a = sahne({ tek: true }); a.g.buyutYer(false);
  assert.equal(a.b.ust, a.ust); assert.equal(a.kontrol.hidden, true);
  a.b.focus(); a.g.buyutYer(true); assert.equal(a.b.ust, a.kontrol); assert.equal(a.kontrol.hidden, false); assert.equal(D.activeElement, a.b);
  a.g.buyutYer(false); assert.equal(a.b.ust, a.ust); assert.equal(D.activeElement, a.b);
  for (const o of [{ tek: false }, { tek: true, vid: true }]) { const b = sahne(o); b.g.buyutYer(false); assert.equal(b.b.ust, b.kontrol); assert.equal(b.kontrol.hidden, false); }
  assert.match(kes(KU, "function tamYaz(on){", "\n}\n"), /classList\.toggle\('kr-tam',on\);\n  buyutYer\(on\);/);
  assert.ok(KU.includes("T('Görsel önizlemesi · tam ekran','Image preview · full screen')"), "tek görselde pencere adı karusel demez");
  assert.ok(BOLUM.includes(G + ".kr-kontrol>.kr-saat[hidden]~.kr-buyut-d{margin-inline-start:auto}"), "çıkış düğmesi giriş gibi sağda");
  assert.match(BOLUM, /\.kr-sahne-ust:has\(>\.kr-buyut-d\)>\.kr-meta\{margin-inline-start:auto;white-space:normal;text-align:end\}/);
});
test("kart: dar ayar panelinde etiket üstte, sayaç etiketin yanında; sayaç hiçbir yerde etiketin üstüne binmez (WCAG 1.4.12)", () => {
  assert.doesNotMatch(GC, /\.kr-yazi\{[^}]*grid-template-columns/);
  assert.ok(GC.split("}").some((x) => /\.kr-yazi-ust[^{]*\{/.test(x)), "etiket satırının kuralı var");
  for (const r of GC.split("}").filter((x) => /\.kr-yazi-ust[^{]*\{/.test(x))) assert.doesNotMatch(r, /position:absolute/);
});
test("?v: studyo-gorsel.css f37, studyo-kurgu.js f71 (Görsel + Video, TR + EN)", () => {
  for (const p of ["gorsel.html", "en/visual.html"]) assert.ok(oku(p).includes("/assets/studyo-gorsel.css?v=f60\""), p);
  for (const p of ["gorsel.html", "en/visual.html", "video.html", "en/video.html"]) assert.ok(oku(p).includes("/assets/studyo-kurgu.js?v=f104\""), p);
});
