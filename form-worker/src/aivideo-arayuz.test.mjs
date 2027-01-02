// aivideo-arayuz.js (SmcAvArayuz, F8d) — yerel radio seçiciler (segment/kart/palet), değer sözleşmesi, palet noktaları,
// tema değişkenleri (temaUygula) ve palet vurgusunun tema mürekkebiyle karışımının kontrast testi. Ağ yok; DOM taklit.
import { test } from "node:test";
import assert from "node:assert/strict";
import { butce, blok } from "./test-sure.mjs";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const KOK = "../../sites/app.socialmediacorner.co/assets/";
const YOL = new URL(KOK + "aivideo-arayuz.js", import.meta.url);
const KAYNAK = readFileSync(YOL, "utf8");
const CSS = readFileSync(new URL(KOK + "aivideo.css", import.meta.url), "utf8");
const TOKENS = readFileSync(new URL(KOK + "tokens.css", import.meta.url), "utf8");
const PL = req(new URL(KOK + "aivideo-palet.js", import.meta.url).pathname);

globalThis.fetch = () => { throw new Error("gerçek ağ isteği yasak"); };

/* ---- küçük DOM taklidi (yalnız bu dosya) ---- */
class Olay { constructor(tip) { this.type = tip; this.target = null; this.durdu = false; this.engel = false; } stopPropagation() { this.durdu = true; } preventDefault() { this.engel = true; } }
class Dugum {
  constructor(ad) {
    this.tagName = ad.toUpperCase(); this.children = []; this.parentNode = null; this.className = ""; this.id = "";
    this._yazi = ""; this.attrs = {}; this.dinle = {}; this.hidden = false; this.checked = false; this.type = ""; this.name = ""; this.value = "";
    const st = {}; this.style = { setProperty: (k, v) => { st[k] = v; }, getPropertyValue: (k) => st[k] || "", _st: st };
  }
  appendChild(c) { const e = c.parentNode; if (e) e.children = e.children.filter(x => x !== c); c.parentNode = this; this.children.push(c); return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  removeAttribute(k) { delete this.attrs[k]; }
  get isConnected() { for (let n = this; n; n = n.parentNode) if (n._belge) return true; return false; }
  getContext() { return { taklit: true }; }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  dispatchEvent(e) { if (!e.target) e.target = this; for (let n = this; n && !e.durdu; n = n.parentNode) (n.dinle[e.type] || []).forEach(f => f.call(n, e)); return true; }
  contains(x) { for (let n = x; n; n = n.parentNode) if (n === this) return true; return false; }
  focus() { globalThis.document.activeElement = this; }
  click() { this.dispatchEvent(new Olay("click")); }
  get textContent() { return this._yazi + this.children.map(c => c.textContent).join(""); }
  set textContent(v) { this._yazi = String(v); this.children = []; }
  hepsi(f, o = []) { this.children.forEach(c => { if (f(c)) o.push(c); c.hepsi(f, o); }); return o; }
  sinifli(s) { return this.hepsi(c => (" " + c.className + " ").includes(" " + s + " ")); }
}
globalThis.document = { createElement: (ad) => new Dugum(ad), createElementNS: (ns, ad) => { const d = new Dugum(ad); d.ns = ns; return d; }, activeElement: null };
const AR = req(YOL.pathname);
const TLM = req(new URL(KOK + "aivideo-taslak-liste.js", import.meta.url).pathname);
const isaretle = (r) => { r.checked = true; r.dispatchEvent(new Olay("change")); };

const LISTE = [["15", "15 sn"], ["30", "30 sn"], ["45", "45 sn"], ["60", "60 sn"]];

test("segment: fieldset+legend, ortak name, değer get/set (set olay tetiklemez), change fieldset'e kabarır", () => {
  const fs = AR.segment({ baslik: "Süre", liste: LISTE, deger: 30, alt: "sure" });
  assert.equal(fs.tagName, "FIELDSET");
  assert.match(fs.className, /cipler av-secici av-segment/);
  assert.equal(fs.children[0].tagName, "LEGEND");
  assert.equal(fs.children[0].textContent, "Süre");
  const r = fs.radyolar;
  assert.equal(r.length, 4);
  assert.ok(r.every(x => x.type === "radio" && x.name === r[0].name && x.name));
  assert.equal(fs.value, "30");
  let olay = 0; fs.addEventListener("change", () => olay++);
  fs.value = "60";
  assert.equal(fs.value, "60"); assert.equal(olay, 0);
  assert.deepEqual(r.map(x => x.checked), [false, false, false, true]);
  isaretle(r[0]); r[3].checked = false;
  assert.equal(olay, 1); assert.equal(fs.value, "15");
  fs.value = "yok"; assert.equal(fs.value, "15", "eşleşmeyen değer ilk seçeneğe düşer (seçimsiz grup kalmaz)");
  assert.equal(r.filter(x => x.checked).length, 1);
  /* radyoda Enter örtük form gönderimini tetiklemez; başka tuş engellenmez */
  const ent = new Olay("keydown"); ent.key = "Enter"; r[1].dispatchEvent(ent); assert.equal(ent.engel, true);
  const bos = new Olay("keydown"); bos.key = " "; r[1].dispatchEvent(bos); assert.equal(bos.engel, false);
  /* etiket for=id ile bağlı; satır sayısı data-n */
  const sira = fs.children[1];
  assert.equal(sira.getAttribute("data-n"), "4");
  sira.children.forEach(c => assert.equal(c.children[1].getAttribute("for"), c.children[0].id));
});

test("segment: alt satır TR/EN (ALT.sure), eşleşme yoksa ilk seçenek seçili, ipucu aria-describedby", () => {
  const tr = AR.segment({ baslik: "Süre", liste: LISTE, deger: 99, alt: "sure", ipucu: "Kısa daha iyi" });
  assert.equal(tr.value, "15");
  assert.equal(tr.sinifli("cip")[0].children[1].children[1].textContent, "kısa kanca");
  const p = tr.sinifli("ipucu")[0];
  assert.equal(tr.getAttribute("aria-describedby"), p.id);
  const en = AR.segment({ baslik: "Length", liste: LISTE, deger: 15, alt: "sure", EN: true });
  assert.equal(en.sinifli("cip")[1].children[1].children[1].textContent, "most topics");
  const tarz = AR.segment({ baslik: "Stil", liste: [["kinetik", "Kinetik"], ["veri", "Veri"]], deger: "veri", alt: "tarz", EN: true });
  assert.equal(tarz.value, "veri");
  assert.equal(tarz.sinifli("cip")[0].children[1].children[1].textContent, "Bold moving type");
  /* üçüncü öğe alt satırı ezer */
  const oz = AR.segment({ baslik: "X", liste: [["a", "A", "özel"]], deger: "a", alt: "sure" });
  assert.equal(oz.sinifli("cip")[0].children[1].children[1].textContent, "özel");
});

test("kart: data-oran ve oran adı + açıklama satırı", () => {
  const fs = AR.kart({ baslik: "Oran", liste: [["9:16", "9:16 dikey"], ["1:1", "1:1 kare"], ["4:5", "Akış"]], deger: "1:1", ust: true });
  assert.match(fs.className, /av-oran-kartlar/);
  assert.equal(fs.children[0].className, "av-grup-baslik");
  const c = fs.sinifli("cip");
  assert.deepEqual(c.map(x => x.getAttribute("data-oran")), ["9:16", "1:1", "4:5"]);
  assert.equal(c[0].sinifli("av-oran-ad")[0].textContent, "9:16");
  assert.equal(c[0].hepsi(x => x.tagName === "SMALL")[0].textContent, "dikey");
  assert.equal(c[2].sinifli("av-oran-ad")[0].textContent, "Akış");
  assert.equal(fs.value, "1:1");
});

test("palet: üç nokta yalnız geçerli renkle boyanır; yenile(k) tek paleti, yenile() hepsini tazeler", () => {
  const renk = { a: { zemin: "#000000", metin: "#ffffff", vurgu: "#ff0000" }, b: { zemin: "kötü", metin: "#111111", vurgu: "#222222" } };
  const fs = AR.palet({ baslik: "Palet", liste: [["a", "A"], ["b", "B"]], deger: "b", cozum: k => renk[k] });
  assert.match(fs.className, /av-paletler/);
  const c = fs.sinifli("av-pcip");
  assert.equal(c.length, 2);
  assert.equal(c[0].getAttribute("data-palet"), "a");
  const n = c[0].sinifli("av-noktalar")[0];
  assert.equal(n.getAttribute("aria-hidden"), "true");
  assert.deepEqual(c[0].sinifli("av-nokta").map(x => x.style._st["--p-renk"]), ["#000000", "#ffffff", "#ff0000"]);
  assert.equal(c[1].sinifli("av-nokta")[0].style._st["--p-renk"], undefined);
  assert.equal(fs.value, "b");
  renk.a.vurgu = "#00ff00"; fs.yenile("a");
  assert.equal(c[0].sinifli("av-nokta")[2].style._st["--p-renk"], "#00ff00");
  renk.b.zemin = "#123456"; fs.yenile();
  assert.equal(c[1].sinifli("av-nokta")[0].style._st["--p-renk"], "#123456");
});

test("grup: role=group + aria-labelledby başlığa bağlı", () => {
  const g = AR.grup("Görünüm");
  assert.equal(g.getAttribute("role"), "group");
  assert.equal(g.getAttribute("aria-labelledby"), g.children[0].id);
  assert.equal(g.children[0].tagName, "H3");
  assert.equal(g.children[0].textContent, "Görünüm");
});

test("temaUygula: geçerli palette değişkenleri yazar, aynı palette tekrar yazmaz, geçersizde dokunmaz", () => {
  const k = new Dugum("div");
  assert.equal(AR.temaUygula(k, { vurgu: "#ffb71b", zemin: "#101014" }), true);
  assert.equal(k.style._st["--av-vurgu"], "#ffb71b");
  assert.equal(k.style._st["--av-onizleme-zemin"], "#101014");
  let n = 0; const sp = k.style.setProperty; k.style.setProperty = (a, b) => { n++; sp(a, b); };
  assert.equal(AR.temaUygula(k, { vurgu: "#ffb71b", zemin: "#101014" }), false);
  assert.equal(n, 0);
  assert.equal(AR.temaUygula(k, { vurgu: "url(x)", zemin: "#101014" }), false);
  assert.equal(AR.temaUygula(null, { vurgu: "#ffb71b", zemin: "#101014" }), false);
  assert.equal(n, 0);
  assert.equal(AR.temaUygula(k, PL.paletCoz({ palet: "smc-amber" })), true);
});

test("VARS: sahne türü yer tutucuları (TR/EN)", () => {
  const T = (tr) => tr, S = { metin: (x, n) => String(x).slice(0, n) };
  const V = AR.VARS(T, S);
  const d = V.data({});
  assert.equal(d.grafik.noktalar.length, 3);
  assert.deepEqual(d.satirlar, ["Başlık"]);
  const dg = V.diagram({ satirlar: ["Bir"] });
  assert.equal(dg.dugumler.length, 3);
  assert.deepEqual(dg.baglar, [[0, 1], [1, 2]]);
  assert.equal(V.grid({}).kartlar.length, 2);
  const EN = AR.VARS((tr, en) => en, S);
  assert.deepEqual(EN.data({}).satirlar, ["Title"]);
});

/* ---- kontrast: --av-isaret = color-mix(vurgu P%, ink), --av-zemin-soft = color-mix(vurgu Q%, surface) ---- */
const hex = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const oran = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const karis = (a, b, p) => a.map((v, i) => v * p + b[i] * (1 - p));
function tema(blok) {
  const al = (ad) => { const m = blok.match(new RegExp("--" + ad + ":(#[0-9a-f]{6})", "i")); assert.ok(m, ad); return hex(m[1]); };
  return { surface: al("surface"), ink: al("ink") };
}
const ACIK = tema(TOKENS.slice(0, TOKENS.indexOf("--accent-isaret")));
const KOYU = tema(TOKENS.slice(TOKENS.indexOf("--bg:#0c0c0e")));

test("kontrast: 6 palet + marka × açık/koyu — işaret yüzeyde ≥3:1, mürekkep yumuşak zeminde ≥4.5:1 (oranlar aivideo.css'ten)", () => {
  const m1 = CSS.match(/--av-isaret:color-mix\(in srgb,var\(--av-vurgu[^)]*\)\) (\d+)%,var\(--ink\)\)/);
  const m2 = CSS.match(/--av-zemin-soft:color-mix\(in srgb,var\(--av-vurgu[^)]*\)\) (\d+)%,var\(--surface\)\)/);
  assert.ok(m1 && m2, "aivideo.css karışım kuralları bulunamadı");
  const P = Number(m1[1]) / 100, Q = Number(m2[1]) / 100;
  const adlar = Object.keys(PL.PALETLER);
  assert.ok(adlar.length >= 6);
  /* 6 hazır palet + "marka" (kullanıcı renkleri): en uç vurgular beyaz, siyah, sarı */
  const durumlar = adlar.map(ad => [ad, { palet: ad }])
    .concat([["#ffffff", "#000000"], ["#000000", "#ffffff"], ["#ffff00", "#000080"]].map(r => ["marka " + r[0], { palet: "marka", renkler: r }]));
  let enAz = Infinity;
  for (const [ad, film] of durumlar) {
    const v = hex(PL.paletCoz(film).vurgu);
    for (const t of [ACIK, KOYU]) {
      const isaret = karis(v, t.ink, P), zemin = karis(v, t.surface, Q);
      const k1 = oran(isaret, t.surface), k2 = oran(t.ink, zemin);
      if (film.palet !== "marka") enAz = Math.min(enAz, k1);
      assert.ok(k1 >= 3, `${ad}: işaret/yüzey ${k1.toFixed(2)}`);
      assert.ok(k2 >= 4.5, `${ad}: mürekkep/yumuşak zemin ${k2.toFixed(2)}`);
    }
  }
  assert.ok(enAz >= 3.9, "hazır paletlerde en düşük işaret kontrastı " + enAz.toFixed(2));
});

test("kaynak denetimi: DOM yalnız createElement/textContent/setAttribute; ağ, diyalog, eval, renk sabiti yok", () => {
  const kod = KAYNAK.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(kod));
  assert.ok(!/\b(confirm|alert|prompt)\s*\(|\beval\s*\(|new Function/.test(kod));
  assert.ok(!/fetch\s*\(|XMLHttpRequest|https?:\/\//.test(kod));
  assert.ok(!/#[0-9a-f]{3,8}\b/i.test(kod), "renk sabiti");
  assert.ok(!/\.style\.(?!setProperty\('--)/.test(kod.replace(/s\[i\]\.style\.setProperty\('--p-renk'/g, "")), "yalnız --değişken yazılır");
  assert.ok(!/\.style\s*=|cssText|setAttribute\(\s*'style'/.test(kod));
});

/* ---- F8d adım 6–8: ikon, sahne başlığı, ilerleme şeridi, yapışkan çubuk, başlangıç örneği ---- */
const govdeYap = () => { const g = new Dugum("body"); g._belge = true; return g; };

test("ikon: createElementNS ile aria-hidden SVG, çizgi currentColor; bilinmeyen ad yedek yola düşer", () => {
  const s = AR.ikon("data", "av-sahne-ikon");
  assert.equal(s.tagName, "SVG"); assert.match(s.ns, /w3\.org\/2000\/svg$/);
  assert.equal(s.getAttribute("aria-hidden"), "true"); assert.equal(s.getAttribute("focusable"), "false");
  assert.equal(s.getAttribute("class"), "av-sahne-ikon");
  assert.equal(s.children[0].getAttribute("stroke"), "currentColor");
  assert.equal(AR.ikon("yok").children[0].getAttribute("d"), AR.ikon("kinetic").children[0].getAttribute("d"));
  assert.equal(AR.ikon("yok").getAttribute("class"), "av-ikon");
});

test("acikIlk: ≤4 sahnede hepsi açık; fazlaysa 1. sahne + önizlemedeki sahne", () => {
  assert.deepEqual([...AR.acikIlk(3, -1)], [0, 1, 2]);
  assert.deepEqual([...AR.acikIlk(4, 2)], [0, 1, 2, 3]);
  assert.deepEqual([...AR.acikIlk(10, 6)], [0, 6]);
  assert.deepEqual([...AR.acikIlk(10, -1)], [0]);
  assert.deepEqual([...AR.acikIlk(10, 99)], [0]);
});

test("acikKaydir/acikTakas: sil, çoğalt ve taşı sonrası açık sahne kümesi yeni sıraya uyar", () => {
  const A = new Set([0, 2, 5]);
  assert.deepEqual([...AR.acikKaydir(A, 2, -1)].sort((a, b) => a - b), [0, 4], "2 silindi: 5 → 4");
  assert.deepEqual([...AR.acikKaydir(new Set([0, 2, 5]), 3, 1)].sort((a, b) => a - b), [0, 2, 6], "3'e kopya eklendi: ≥3 kayar, kopya kapalı");
  assert.deepEqual([...AR.acikTakas(new Set([0, 3]), 3, 4)].sort((a, b) => a - b), [0, 4], "açık sahne aşağı taşındı");
  assert.deepEqual([...AR.acikTakas(new Set([3, 4]), 3, 4)].sort((a, b) => a - b), [3, 4], "ikisi de açık: değişmez");
  assert.deepEqual([...AR.acikTakas(new Set([1]), 3, 4)], [1]);
  assert.equal(AR.acikKaydir(null, 0, 1), null); assert.equal(AR.acikTakas(null, 0, 1), null);
});

test("sahneUst: rozet + ikon + h3 + hap + katla (aria-expanded/aria-controls); kapalıyken ilk satır özeti; data-bolum", () => {
  const kart = new Dugum("li"), govde = new Dugum("div"), h = new Dugum("h3"); h.id = "sh1"; h.textContent = "Sahne 2 · Kanca";
  const deg = [];
  const su = AR.sahneUst({ no: 2, h, tur: "data", kart, govde, acik: true, hap: "4 vuruş", ozet: "İlk satır", bolum: "hook", degis: v => deg.push(v) });
  const u = su.kok;
  assert.equal(u.className, "av-sahne-ust");
  assert.equal(u.children[0].className, "av-no"); assert.equal(u.children[0].textContent, "2"); assert.equal(u.children[0].getAttribute("aria-hidden"), "true");
  assert.equal(u.children[1].tagName, "SVG"); assert.equal(u.children[2], h);
  assert.equal(u.sinifli("av-sahne-hap")[0].textContent, "4 vuruş");
  const b = u.sinifli("av-sahne-katla")[0], oz = u.sinifli("av-sahne-ozet")[0];
  assert.equal(b.tagName, "BUTTON"); assert.equal(b.type, "button");
  assert.ok(govde.id); assert.equal(b.getAttribute("aria-controls"), govde.id);
  assert.equal(b.getAttribute("aria-label"), "Sahne 2 ayrıntıları");
  assert.equal(b.getAttribute("aria-expanded"), "true"); assert.equal(govde.hidden, false); assert.equal(oz.hidden, true);
  assert.equal(kart.getAttribute("data-bolum"), "hook"); assert.equal(kart.getAttribute("data-acik"), "true");
  b.click();
  assert.equal(b.getAttribute("aria-expanded"), "false"); assert.equal(govde.hidden, true);
  assert.equal(oz.hidden, false); assert.equal(oz.textContent, "İlk satır"); assert.deepEqual(deg, [false]);
  su.yaz({ bolum: "peak", hap: "6 vuruş", ozet: "" });
  assert.equal(kart.getAttribute("data-bolum"), "peak"); assert.equal(oz.hidden, true, "boş özet gizli");
  su.ac(true); assert.equal(su.acik(), true); assert.equal(govde.hidden, false); assert.deepEqual(deg, [false], "ac() degis çağırmaz");
  const en = AR.sahneUst({ EN: true, no: 1, h: new Dugum("h3"), kart: new Dugum("li"), govde: new Dugum("div"), acik: false });
  assert.equal(en.kok.sinifli("av-sahne-katla")[0].getAttribute("aria-label"), "Scene 1 details");
  assert.equal(en.acik(), false);
});

test("ilerle: sahne başına düğme, --av-pay pay, tıklama git(i), oklar odak taşır; sec yalnız sahne değişince yazar", () => {
  const git = [];
  const il = AR.ilerle({ git: i => git.push(i) });
  assert.equal(il.kok.tagName, "OL"); assert.equal(il.kok.getAttribute("aria-label"), "Sahne ilerlemesi");
  il.kur([{ bas: 0, kare: 30 }, { bas: 30, kare: 60 }, { bas: 90, kare: 30 }], 120, i => "Sahne " + (i + 1));
  const li = il.kok.children, D = li.map(x => x.children[0]);
  assert.equal(li.length, 3);
  assert.deepEqual(li.map(x => x.style._st["--av-pay"]), ["0.25", "0.5", "0.25"]);
  assert.deepEqual(D.map(x => x.tabIndex), [0, -1, -1]);
  assert.equal(D[1].getAttribute("aria-label"), "Sahne 2");
  D[2].click(); assert.deepEqual(git, [2]);
  const ok = new Olay("keydown"); ok.key = "ArrowRight"; D[0].dispatchEvent(ok);
  assert.equal(globalThis.document.activeElement, D[1]);
  const son = new Olay("keydown"); son.key = "End"; D[0].dispatchEvent(son);
  assert.equal(globalThis.document.activeElement, D[2]);
  /* yazım sayacı: aynı sahne tekrar seçilince DOM'a dokunulmaz */
  let yaz = 0; D.forEach(d => { const sa = d.setAttribute.bind(d), ra = d.removeAttribute.bind(d); d.setAttribute = (k, v) => { yaz++; sa(k, v); }; d.removeAttribute = k => { yaz++; ra(k); }; });
  assert.equal(il.sec(1), true); assert.equal(D[1].getAttribute("aria-current"), "step"); assert.equal(D[1].tabIndex, 0);
  const y1 = yaz;
  for (let k = 0; k < 500; k++) assert.equal(il.sec(1), false);
  assert.equal(yaz, y1, "değişmeyen sahne yazmaz");
  assert.equal(il.sec(2), true);
  assert.equal(D[1].getAttribute("aria-current"), null); assert.equal(D[1].tabIndex, -1); assert.equal(D[2].getAttribute("aria-current"), "step");
  /* yeniden kurulunca aktif sıfırlanır; toplam yoksa kare toplamı */
  il.kur([{ kare: 10 }, { kare: 30 }], 0);
  assert.deepEqual(il.kok.children.map(x => x.style._st["--av-pay"]), ["0.25", "0.75"]);
  assert.equal(il.sec(2), true);
  /* kur sonrası ilk sec: tek sekme durağı kalır (D[0] + seçilen iki durak olmaz) */
  il.kur([{ kare: 10 }, { kare: 10 }, { kare: 10 }], 30); assert.equal(il.sec(2), true);
  assert.deepEqual(il.kok.children.map(x => x.children[0].tabIndex), [-1, -1, 0]);
  assert.equal(AR.ilerle({ EN: true }).kok.getAttribute("aria-label"), "Scene progress");
});

test("cubuk: kd role=status; Oynat aria-controls; dışa aktar düğmesi KOPYALANMAZ, aynı düğüm taşınır", () => {
  const panel = new Dugum("div"), E = new Dugum("div"), git = new Dugum("button"), iptal = new Dugum("button"), kd = new Dugum("p");
  kd.className = "ipucu"; E.appendChild(git); E.appendChild(iptal); panel.appendChild(E);
  let dok = 0;
  const cb = AR.cubuk({ kd, hedef: "avr-oy1", dokun: () => dok++, git, iptal });
  assert.equal(cb.kok.className, "av-cubuk"); assert.equal(cb.kok.getAttribute("role"), "group");
  assert.equal(cb.kok.getAttribute("aria-label"), "Hızlı işlemler");
  assert.equal(kd.getAttribute("role"), "status"); assert.equal(kd.className, "ipucu av-cubuk-durum");
  assert.equal(cb.oynat.getAttribute("aria-controls"), "avr-oy1"); assert.equal(cb.oynat.textContent, "Oynat");
  cb.oynat.click(); assert.equal(dok, 1);
  const ey = cb.kok.sinifli("av-cubuk-eylem")[0];
  assert.equal(git.parentNode, ey); assert.equal(iptal.parentNode, ey);
  assert.equal(E.children.length, 0); assert.equal(E.hidden, true, "boşalan eski kapsayıcı gizlenir");
  assert.equal(cb.kok.hepsi(c => c === git).length, 1, "tek git düğümü");
  /* eski kapsayıcıda başka öğe kalırsa gizlenmez */
  const E2 = new Dugum("div"), g2 = new Dugum("button"); E2.appendChild(g2); E2.appendChild(new Dugum("a"));
  AR.cubuk({ EN: true, git: g2 }); assert.equal(E2.hidden, false);
  assert.equal(AR.cubuk({ EN: true }).oynat.textContent, "Play");
});

test("cubuk: dışa aktarma bileşeni yoksa (hata) devre dışı düğme hata metnine bağlanır ve odağı oraya taşır", () => {
  const hata = new Dugum("p"); hata.className = "not not-hata"; let kay = 0; hata.scrollIntoView = () => { kay++; };
  const cb = AR.cubuk({ hata });
  const ey = cb.kok.sinifli("av-cubuk-eylem")[0]; assert.ok(ey, "eylem alanı boş kalmaz");
  const b = ey.children[0];
  assert.equal(b.tagName, "BUTTON"); assert.equal(b.type, "button"); assert.equal(b.className, "btn btn-ana");
  assert.equal(b.textContent, "Videoyu dışa aktar"); assert.equal(b.getAttribute("aria-disabled"), "true");
  assert.ok(hata.id); assert.equal(b.getAttribute("aria-describedby"), hata.id);
  b.click(); assert.equal(kay, 1); assert.equal(hata.tabIndex, -1); assert.equal(globalThis.document.activeElement, hata);
  assert.equal(AR.cubuk({ EN: true, hata: new Dugum("p") }).kok.sinifli("btn-ana")[0].textContent, "Export video");
  assert.equal(AR.cubuk({}).kok.sinifli("av-cubuk-eylem").length, 0, "git de hata da yoksa eylem alanı yok");
});

test("ornekler: üç button.av-ornek[data-konu], tıklama konuyu verir (TR/EN)", () => {
  const sec = [];
  const k = AR.ornekler({ sec: x => sec.push(x) });
  const B = k.sinifli("av-ornek");
  assert.equal(k.getAttribute("role"), "group"); assert.equal(k.getAttribute("aria-labelledby"), k.children[0].id);
  assert.equal(k.children[0].textContent, "Bir örnekle dene", "UX bölüm 4 (O7): cümle düzeni");
  assert.equal(B.length, 3);
  B.forEach((b, i) => { assert.equal(b.tagName, "BUTTON"); assert.equal(b.type, "button"); assert.equal(b.getAttribute("data-konu"), AR.ORNEKLER[i][1]); assert.equal(b.children[0].tagName, "SVG");
    assert.equal(b.sinifli("av-ornek-ad")[0].textContent, AR.ORNEKLER[i][3]); assert.equal(b.sinifli("av-ornek-ozet")[0].textContent, AR.ORNEKLER[i][5], "ikinci satır: hangi iş için"); });
  B[1].click(); assert.deepEqual(sec, [AR.ORNEKLER[1][1]]);
  const en = AR.ornekler({ EN: true });
  assert.equal(en.children[0].textContent, "Try an example");
  assert.equal(en.sinifli("av-ornek")[0].getAttribute("data-konu"), AR.ORNEKLER[0][2]);
  assert.equal(en.sinifli("av-ornek-ozet")[0].textContent, AR.ORNEKLER[0][6]);
});

function ornekOrtam(ek = {}) {
  const ciz = [], kuyruk = [], iptal = [], dinle = {};
  const belge = { hidden: false, addEventListener: (t, f) => { dinle[t] = f; }, removeEventListener: (t, f) => { if (dinle[t] === f) delete dinle[t]; } };
  const S = { SABLONLAR: [{ id: "kanca-3-madde" }], sablonUret: (id, v, o) => ({ ok: true, film: { id, dil: o.dil, sure: o.sure } }), sahneKareleri: () => [{ bas: 0, kare: 30 }, { bas: 30, kare: 60 }] };
  const M = { olcuSec: () => ({ w: 1080, h: 1920 }), ciz: (ctx, film, t) => ciz.push(t) };
  const raf = f => { kuyruk.push(f); return kuyruk.length; }, caf = id => iptal.push(id);
  const o = AR.ornek(Object.assign({ M, S, raf, caf, belge, genis: true }, ek));
  return { o, ciz, kuyruk, iptal, dinle, belge, adim: (an) => kuyruk.shift()(an) };
}

test("ornek: önce/sonra şablonundan film, Örnek rozeti, tuval --av-oran; geniş ekranda oynar, sonraki kareyi ister", () => {
  const r = ornekOrtam(), g = govdeYap(); g.appendChild(r.o.kok);
  const f = r.o.kok;
  assert.equal(f.tagName, "FIGURE");
  assert.equal(f.sinifli("av-rozet")[0].textContent, "Örnek");
  const cer = f.sinifli("av-ornek-cerceve")[0]; assert.equal(cer.getAttribute("data-oran"), "9:16");
  assert.equal(cer.style._st["--av-oran"], "1080 / 1920");
  const cv = f.sinifli("av-tuval")[0]; assert.equal(cv.width, 270); assert.equal(cv.height, 480); assert.equal(cv.getAttribute("role"), "img");
  assert.equal(r.ciz.length, 1, "ilk duran kare çizilir"); assert.ok(Math.abs(r.ciz[0] - 0.7) < 1e-9);
  assert.equal(r.kuyruk.length, 1); assert.equal(r.o.calisiyor(), true);
  r.adim(16); assert.equal(r.kuyruk.length, 1, "görünürken döngü sürer"); assert.equal(r.ciz.length, 2);
  const tg = f.sinifli("av-ornek-dugme")[0];
  assert.equal(tg.getAttribute("aria-label"), "Örneği duraklat");
  tg.click(); assert.equal(tg.getAttribute("aria-label"), "Örneği oynat"); assert.equal(r.o.calisiyor(), false); assert.ok(r.iptal.length >= 1);
  tg.click(); assert.equal(r.o.calisiyor(), true);
  r.o.kapat(); assert.equal(r.dinle.visibilitychange, undefined);
});

test("ornek: azaltılmış hareket ve dar ekranda rAF hiç istenmez (duran kare)", () => {
  for (const ek of [{ AZ: true }, { genis: false }]) {
    const r = ornekOrtam(ek), g = govdeYap(); g.appendChild(r.o.kok);
    assert.equal(r.kuyruk.length, 0, JSON.stringify(ek)); assert.equal(r.o.calisiyor(), false);
    assert.equal(r.ciz.length, 1);
    assert.equal(r.o.kok.sinifli("av-ornek-dugme")[0].getAttribute("aria-label"), "Örneği oynat");
    r.belge.hidden = true; r.dinle.visibilitychange(); r.belge.hidden = false; r.dinle.visibilitychange();
    assert.equal(r.kuyruk.length, 0, "görünürlük değişince de başlamaz");
  }
});

test("ornek: sekme gizlenince ya da kök gizlenince durur, dönünce sürer; DOM'dan çıkınca kendini kapatır", () => {
  const kap = new Dugum("div"), r = ornekOrtam({ kap }), g = govdeYap(); g.appendChild(r.o.kok);
  r.belge.hidden = true; r.dinle.visibilitychange();
  assert.equal(r.o.calisiyor(), false); assert.ok(r.iptal.length >= 1);
  r.kuyruk.length = 0;
  r.belge.hidden = false; r.dinle.visibilitychange(); assert.equal(r.kuyruk.length, 1);
  kap.hidden = true; r.adim(16); assert.equal(r.kuyruk.length, 0, "gizli kökte kare istenmez");
  kap.hidden = false; r.o.gizDegisti(); assert.equal(r.kuyruk.length, 1);
  /* başlangıç ekranı kapandı: figür DOM'dan çıktı → sonraki karede kapanır, dinleyici kalkar */
  g.children = []; r.o.kok.parentNode = null;
  r.adim(32); assert.equal(r.kuyruk.length, 0); assert.equal(r.dinle.visibilitychange, undefined);
  r.o.kok.sinifli("av-ornek-dugme")[0].click(); assert.equal(r.kuyruk.length, 0, "kapandıktan sonra yeniden başlamaz");
});

test("ornek: yeni örnek ya da ornekKapat öncekinin dinleyicisini ve döngüsünü kapatır (sızıntı yok)", () => {
  const a = ornekOrtam(), g = govdeYap(); g.appendChild(a.o.kok);
  assert.equal(typeof a.dinle.visibilitychange, "function");
  const b = ornekOrtam(); g.appendChild(b.o.kok);
  assert.equal(a.dinle.visibilitychange, undefined, "ilk örneğin dinleyicisi kalktı");
  assert.equal(a.o.calisiyor(), false);
  assert.equal(typeof b.dinle.visibilitychange, "function");
  AR.ornekKapat(); assert.equal(b.dinle.visibilitychange, undefined); assert.equal(b.o.calisiyor(), false);
  AR.ornekKapat(); /* tekrar çağrı zararsız */
});

test("ornek: şablon üretilemezse figür gizli, boş API", () => {
  const S = { SABLONLAR: [], sablonUret: () => null, sahneKareleri: () => [] };
  const o = AR.ornek({ S, M: { olcuSec: () => ({ w: 1, h: 1 }), ciz() {} }, raf: () => 1, belge: {} });
  assert.equal(o.kok.hidden, true); assert.equal(o.calisiyor(), false); o.kapat();
});

test("basIzgara: h2 yerinde, kalanlar + örnekler solda, önizleme sağda", () => {
  const s = new Dugum("section"), h = new Dugum("h2"), p = new Dugum("p"), g = new Dugum("div");
  s.appendChild(h); s.appendChild(p); s.appendChild(g);
  const sol = new Dugum("div"), sag = new Dugum("figure");
  const iz = AR.basIzgara(s, sol, sag);
  assert.deepEqual(s.children, [h, iz]);
  assert.equal(iz.className, "av-bas-izgara");
  assert.deepEqual(iz.children[0].children, [p, g, sol]); assert.equal(iz.children[0].className, "av-bas-sol");
  assert.equal(iz.children[1].className, "av-bas-sag"); assert.equal(iz.children[1].children[0], sag);
});

test("bütçe: 40 sahnelik düzenleyici başlığı + ilerleme şeridi hızlı kurulur; oynatma döngüsünde sec ucuz", async () => {
  // ana iş parçacığı CPU saati; bütçe aşılırsa en çok 3 yeniden ölçüm (test-sure.mjs)
  let il;
  const { kurma, dongu } = await butce(async () => ({
    kurma: await blok(() => {
      il = AR.ilerle({});
      for (let tur = 0; tur < 5; tur++) {
        for (let i = 0; i < 40; i++) AR.sahneUst({ no: i + 1, h: new Dugum("h3"), tur: "kinetic", kart: new Dugum("li"), govde: new Dugum("div"), acik: AR.acikIlk(40, 7).has(i), hap: "4 vuruş", ozet: "Satır " + i, bolum: "body" });
        il.kur(Array.from({ length: 40 }, (_, i) => ({ bas: i * 30, kare: 30 })), 1200, i => "Sahne " + (i + 1));
      }
    }),
    dongu: await blok(() => { for (let k = 0; k < 30 * 60; k++) il.sec(Math.floor(k / 45)); }),
  }), { turlar: 1, kosul: s => s.kurma < 400 && s.dongu < 50 });
  assert.equal(il.kok.children.length, 40);
  assert.ok(kurma < 400, "5 × 40 sahne kurulumu " + kurma.toFixed(1) + " ms");
  assert.ok(dongu < 50, "1800 kare sec " + dongu.toFixed(1) + " ms");
});

test("aivideo.css F8d: sahnelik noktalı tuval, çerçeveler data-oran'dan, çubuk yapışkan ve z-index'siz, şerit yedekli", () => {
  const css = CSS.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.match(css, /\.av-sahnelik\{[^}]*background:var\(--tuval-bg\) radial-gradient\(var\(--tuval-nokta\) 1px,transparent 1px\) 0 0\/16px 16px/);
  assert.match(css, /\.av-sahnelik>\.av-oynatici:is\(\[data-oran="9:16"\],\[data-oran="4:5"\]\)\{border:6px solid var\(--sahne-cizgi\);border-radius:var\(--r-xl\);box-shadow:var\(--yuk-2\)\}/);
  assert.match(css, /background:var\(--av-onizleme-zemin,var\(--sahne-bg\)\)/);
  assert.match(css, /\[data-oran="16:9"\]\{[^}]*border-bottom-width/);
  const cb = css.match(/\.av-cubuk\{[^}]*\}/)[0];
  assert.match(cb, /grid-column:1\/-1;position:sticky;bottom:var\(--cerez-h,0px\)/);
  assert.match(cb, /env\(safe-area-inset-bottom/); assert.match(cb, /background:var\(--surface\)/); assert.match(cb, /border-top:1px solid var\(--line\)/);
  assert.ok(!/z-index/.test(css), "z-index yok");
  assert.match(css, /\.av-sahne\{border-inline-start:3px solid var\(--line\)\}/, "color-mix desteksiz yedek");
  assert.match(css, /@supports \(color:color-mix[^{]*\)\{\.av-sahne\{border-inline-start-color:color-mix\(in srgb,var\(--av-isaret\) 45%,var\(--line\)\)\}\}/);
  assert.match(css, /\.av-sahne:is\(\[data-bolum="hook"\],\[data-bolum="peak"\]\)\{border-inline-start-color:var\(--av-isaret\)\}/);
  assert.match(css, /\.av-ilerle-dugme\[aria-current\]::before\{background:var\(--av-isaret\)\}/);
  // UX bölüm 10: Sil "Diğer" menüsünde (kit tehlike rengi), Yeniden yaz nötr (amber/işaret zemini yok); Diğer satır sonunda
  assert.ok(!/\.btn\.av-sil\{/.test(css) && !/\.btn\.av-ai\{background/.test(css));
  assert.match(css, /\.av-sahne-eylem>\.av-sahne-diger\{flex:none;margin-inline-start:auto\}/);
  const fc = css.slice(css.indexOf("@media (forced-colors:active)"));
  assert.match(fc, /\.av-ilerle-dugme\[aria-current\]::before\{background:Highlight\}/);
  assert.match(css, /prefers-reduced-motion:reduce\)\{[^}]*\.av-ilerle-dugme::before,\.av-katla-ikon,\.av-ornek\{transition:none\}/);
});

test("aivideo.css F8d düzeltmeleri: alan içi kaydıraç, katla üst satırda, dar ekranda tek satır çubuk, nokta kenarı, forced-colors seçim", () => {
  const css = CSS.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.match(css, /\.alan-k \.av-kaydirac\{flex:none;margin-inline:0\}/, "sütun .alan-k içinde 10rem yükseklik olmaz");
  assert.match(css, /\.av-sahne-ust\{display:grid;grid-template-columns:auto auto minmax\(0,1fr\) auto auto;/, "başlık satırı ızgara: kap ölçüsünden bağımsız");
  assert.match(css, /\.av-sahne-ust \.av-alt-baslik\{grid-column:3;min-width:0;overflow-wrap:break-word/, "başlık harf harf değil sözcükten kırılır");
  assert.doesNotMatch(css, /\.av-alt-baslik\{[^}]*anywhere/);
  assert.match(css, /\.av-sahne-hap\{grid-column:4;/);
  assert.match(css, /\.btn\.av-sahne-katla\{grid-column:5;/, "katla düğmesi üst satırda");
  assert.match(css, /\.av-sahne-ozet\{grid-column:1\/-1;/, "özet kendi satırında");
  const m = css.match(/@media \(max-width:640px\)\{\s*\.av-cubuk\{gap:[^}]*\}[\s\S]*?\n\}/);
  assert.ok(m, "≤640 px çubuk kuralı");
  /* puan turu 2: 390 px'te durum metni kesiliyordu — artık kendi satırında tam görünür, düğmeler altta tek satır */
  assert.match(m[0], /\.av-cubuk \.av-cubuk-durum\{flex:1 1 100%\}/);
  assert.doesNotMatch(m[0], /ellipsis|white-space:nowrap;overflow-wrap:normal/, "durum metni üç noktayla kesilmez");
  assert.match(m[0], /\.av-cubuk-eylem\{flex:1 1 auto;flex-wrap:nowrap\}/);
  assert.match(css, /\.av-nokta\{[^}]*border:1px solid var\(--edge\)/, "açık zeminde görünür nokta kenarı");
  const fc = css.slice(css.indexOf("@media (forced-colors:active)"));
  assert.match(fc, /\.av-secici \.cip input:checked\+label\{forced-color-adjust:none;border-color:Highlight;background:Highlight;color:HighlightText\}/);
});

/* ---- F9D3: tarz kartları (tarzSec) ---- */
function tarzOrtam(ek = {}) {
  const cizler = [], uretim = [], kuyruk = [], iptal = [], gozlenen = [];
  let io = null;
  const S = {
    TARZ: ["kinetik", "veri", "neon"], SABLONLAR: [{ id: "x" }],
    sablonUret: (id, g, opt) => { uretim.push(opt); if (opt.palet === "kotu") return { ok: false }; return { ok: true, film: { tarz: opt.tarz, palet: opt.palet } }; },
    sahneKareleri: () => [{ bas: 0, kare: 60 }, { bas: 60, kare: 300 }],
  };
  const M = { ciz: (ctx, film, t, olcu) => cizler.push([film.tarz, t, olcu.w, olcu.h, film.palet]) };
  class IO { constructor(f, o) { this.f = f; this.o = o; this.kapali = false; io = this; } observe(e) { gozlenen.push(e); } disconnect() { this.kapali = true; } }
  const fs = AR.tarzSec(Object.assign({
    EN: false, baslik: "Stil", liste: [["oto", "Otomatik (önerilen)"], ["kinetik", "Kinetik"], ["veri", "Veri"], ["neon", "Neon"]],
    deger: "veri", M, S, IO, raf: (f) => { kuyruk.push(f); return kuyruk.length; }, caf: (i) => iptal.push(i),
  }, ek));
  const g = govdeYap(); g.appendChild(fs);
  const kart = (d) => fs.sinifli("cip").find((c) => c.getAttribute("data-tarz") === d);
  const gor = (d, var_ = true) => io.f([{ target: kart(d), isIntersecting: var_ }]);
  const adim = (an) => { const f = kuyruk.shift(); if (f) f(an); };
  return { fs, cizler, uretim, kuyruk, iptal, gozlenen, kart, gor, adim, io: () => io };
}
const olay = (d, tip) => d.dispatchEvent(new Olay(tip));

test("tarzSec: radio grubu, kartta aria-hidden tuval + ad + TR/EN açıklama, oto'da AI rozeti; değer sözleşmesi segment ile aynı", () => {
  const r = tarzOrtam(), fs = r.fs;
  assert.equal(fs.tagName, "FIELDSET");
  assert.match(fs.className, /cipler av-secici av-tarzlar/);
  assert.equal(fs.children[0].textContent, "Stil");
  assert.equal(fs.radyolar.length, 4);
  assert.ok(fs.radyolar.every((x) => x.type === "radio" && x.name === fs.radyolar[0].name));
  assert.equal(fs.value, "veri");
  fs.sinifli("cip").forEach((c) => {
    const lb = c.children[1];
    assert.equal(lb.getAttribute("for"), c.children[0].id);
    const cv = lb.children[0];
    assert.equal(cv.tagName, "CANVAS"); assert.equal(cv.getAttribute("aria-hidden"), "true");
    assert.equal(cv.width, 320); assert.equal(cv.height, 180);
  });
  const oto = r.kart("oto").children[1];
  assert.equal(oto.sinifli("av-tarz-ai")[0].getAttribute("aria-hidden"), "true");
  assert.equal(oto.sinifli("av-tarz-ad")[0].textContent, "Otomatik (önerilen)");
  assert.equal(r.kart("neon").children[1].hepsi((x) => x.tagName === "SMALL")[0].textContent, "Parlayan, hızlı");
  assert.equal(r.kart("kinetik").sinifli("av-tarz-ai").length, 0);
  let n = 0; fs.addEventListener("change", () => n++);
  fs.value = "neon"; assert.equal(fs.value, "neon"); assert.equal(n, 0, "set olay tetiklemez");
  isaretle(fs.radyolar[1]); fs.radyolar[3].checked = false; assert.equal(n, 1); assert.equal(fs.value, "kinetik");
  fs.value = "yok"; assert.equal(fs.value, "oto");
  const en = tarzOrtam({ EN: true });
  assert.equal(en.kart("oto").children[1].hepsi((x) => x.tagName === "SMALL")[0].textContent, "AI picks for the topic");
  assert.equal(en.uretim.length, 0, "görünmeden film üretilmez");
});

test("tarzSec: tembel çizim — görünür olunca tek duran kare; üstüne gelince yalnız o kart oynar, ayrılınca duran kareye döner", () => {
  const r = tarzOrtam();
  assert.equal(r.gozlenen.length, 4); assert.equal(r.cizler.length, 0, "görünmeden çizim yok");
  r.gor("veri");
  assert.equal(r.cizler.length, 1);
  assert.deepEqual(r.cizler[0].slice(0, 4), ["veri", 1.5, 320, 180], "ilk sahnenin %75'i, tuval ölçüsü");
  assert.equal(r.uretim[0].sure, 15); assert.equal(r.uretim[0].tarz, "veri"); assert.equal(r.uretim[0].dil, "tr");
  r.gor("veri"); assert.equal(r.cizler.length, 1, "ikinci kesişmede yeniden çizmez");
  assert.equal(r.kuyruk.length, 0, "hover olmadan rAF yok");
  olay(r.kart("veri"), "mouseenter");
  assert.equal(r.kuyruk.length, 1);
  r.adim(performance.now() + 500); assert.equal(r.cizler.length, 2); assert.equal(r.fs.oynayan(), "veri");
  assert.equal(r.kuyruk.length, 1, "döngü sürer");
  /* başka karta odak: önceki durur (duran kare), yeni kart oynar; aynı anda tek döngü */
  olay(r.kart("neon"), "focusin");
  assert.ok(r.iptal.length >= 1);
  assert.equal(r.cizler.at(-1)[0], "veri", "bırakılan kart duran kareye döner");
  assert.equal(r.fs.oynayan(), "neon");
  olay(r.kart("neon"), "focusout");
  assert.equal(r.fs.oynayan(), ""); assert.equal(r.cizler.at(-1)[0], "neon");
  /* aynı 30 fps karesinde ikinci çizim yok */
  olay(r.kart("kinetik"), "mouseenter"); const t0 = performance.now() + 100;
  r.adim(t0); const c = r.cizler.length; r.adim(t0 + 5); assert.equal(r.cizler.length, c, "aynı karede yeniden çizmez");
  /* görünümden çıkan oynayan kart durur */
  r.gor("kinetik", false); assert.equal(r.fs.oynayan(), "");
  r.fs.kapat(); assert.equal(r.io().kapali, true);
  olay(r.kart("veri"), "mouseenter"); assert.equal(r.fs.oynayan(), "", "kapandıktan sonra oynamaz");
});

test("tarzSec: azaltılmış hareket ve rAF'siz ortamda döngü yok; IO yoksa hepsi hemen duran kare", () => {
  const az = tarzOrtam({ AZ: true });
  az.gor("veri"); olay(az.kart("veri"), "mouseenter"); olay(az.kart("veri"), "focusin");
  assert.equal(az.kuyruk.length, 0); assert.equal(az.fs.oynayan(), ""); assert.equal(az.cizler.length, 1);
  const eskiIO = globalThis.IntersectionObserver; delete globalThis.IntersectionObserver;
  const r = tarzOrtam({ IO: null });
  assert.equal(r.cizler.length, 4, "gözlemci yoksa dört kart da çizilir");
  if (eskiIO) globalThis.IntersectionObserver = eskiIO;
});

test("tarzSec: oto kartı oynarken paketler sırayla döner; DOM'dan çıkınca döngü kapanır", () => {
  const r = tarzOrtam();
  r.gor("oto"); assert.equal(r.cizler[0][0], "kinetik", "oto'nun duran karesi ilk paket");
  olay(r.kart("oto"), "mouseenter"); const b = performance.now();
  r.adim(b + 100); r.adim(b + 1700); r.adim(b + 3300); r.adim(b + 4900);
  assert.deepEqual(r.cizler.slice(1).map((x) => x[0]), ["kinetik", "veri", "neon", "kinetik"]);
  /* bölüm kapandı: fieldset DOM'dan çıktı → sonraki karede kendini kapatır */
  r.fs.parentNode.children = []; r.fs.parentNode = null;
  r.adim(b + 5000); assert.equal(r.kuyruk.length, 0); assert.equal(r.io().kapali, true);
});

test("tarzSec: önizleme seçili paleti kullanır, geçersizse varsayılana düşer; yenile() çizilmiş kartları tazeler", () => {
  let pal = { palet: "gece", renkler: [] };
  const r = tarzOrtam({ palet: () => pal });
  r.gor("veri"); assert.equal(r.uretim[0].palet, "gece"); assert.equal(r.cizler[0][4], "gece");
  pal = { palet: "marka", renkler: ["#112233", "#445566", "#778899", "#aabbcc"] };
  r.fs.yenile();
  assert.equal(r.cizler.length, 2, "yalnız çizilmiş kart tazelenir");
  assert.deepEqual(r.uretim.at(-1).renkler, ["#112233", "#445566", "#778899"]);
  pal = { palet: "kotu", renkler: [] }; r.fs.yenile();
  assert.equal(r.uretim.at(-1).palet, undefined, "geçersiz palette varsayılanla yeniden üretilir");
  assert.equal(r.cizler.length, 3);
  r.fs.yenile(); assert.equal(r.uretim.filter((x) => x.palet === "kotu").length, 1, "film önbellekte");
});

test("aivideo.css F9D3: tarz kart ızgarası, tam satır, seçili kart işaret rengi, forced-colors açıklama", () => {
  assert.match(CSS, /\.av-ayar-izgara>\.av-tarzlar\{grid-column:1\/-1\}/);
  assert.match(CSS, /\.av-tarz-izgara\{display:grid;grid-template-columns:repeat\(auto-fill,minmax\(min\(100%,9rem\),1fr\)\)/);
  assert.match(CSS, /\.av-tarz-tuval\{[^}]*aspect-ratio:16\/9/);
  assert.match(CSS, /\.av-tarzlar \.cip input:checked\+label\{border-color:var\(--av-secili\);background:var\(--av-secili-zemin\)/); /* AX10: seçili kart nötr (L11) */
  assert.match(CSS, /\.av-tarzlar \.cip input:checked\+label small\{color:HighlightText\}/);
});

/* F9 düzeltme: ayrılmış seçici gözlemcide kapanır; tarzKapat açık seçicileri kapatır; dokunmatikte seçili kart oynar */
test("tarzSec F9: oynamayan kart varken DOM'dan çıkınca gözlemci kapanır; tarzKapat hepsini kapatır, sonra çizim yok", () => {
  const r = tarzOrtam();
  r.gor("veri"); assert.equal(r.cizler.length, 1);
  r.fs.parentNode.children = []; r.fs.parentNode = null;
  r.gor("neon"); assert.equal(r.io().kapali, true, "ayrılmış seçicide gözlemci bırakılır");
  assert.equal(r.cizler.length, 1, "ayrıldıktan sonra çizim yok");
  const a = tarzOrtam(), b = tarzOrtam();
  a.gor("veri"); olay(a.kart("veri"), "mouseenter"); assert.equal(a.kuyruk.length, 1);
  AR.tarzKapat();
  assert.equal(a.io().kapali, true); assert.equal(b.io().kapali, true);
  assert.equal(a.fs.oynayan(), ""); assert.ok(a.iptal.length >= 1, "döngü iptal");
  const n = a.cizler.length; a.fs.yenile(); assert.equal(a.cizler.length, n, "kapandıktan sonra yenile çizmez");
  AR.tarzKapat(); /* ikinci çağrı zararsız */
});

test("tarzSec F9: dokunmatikte (hover:none) seçili kart görünürken kendiliğinden oynar, seçim değişince yenisi; AZ'de oynamaz", () => {
  const eski = globalThis.matchMedia;
  globalThis.matchMedia = (q) => ({ matches: q === "(hover: none)" });
  try {
    const r = tarzOrtam();
    r.gor("kinetik"); assert.equal(r.fs.oynayan(), "", "seçili olmayan kart oynamaz");
    r.gor("veri"); assert.equal(r.kuyruk.length, 1); r.adim(performance.now() + 200); assert.equal(r.fs.oynayan(), "veri");
    olay(r.kart("veri"), "focusout"); assert.equal(r.fs.oynayan(), "veri", "dokunmatikte odak kaybı seçili kartı durdurmaz");
    fsSec(r.fs, "kinetik"); r.adim(performance.now() + 300); assert.equal(r.fs.oynayan(), "kinetik");
    r.gor("kinetik", false); assert.equal(r.fs.oynayan(), "", "görünmez olunca durur");
    const az = tarzOrtam({ AZ: true }); az.gor("veri"); assert.equal(az.kuyruk.length, 0);
    r.fs.kapat(); az.fs.kapat();
  } finally { if (eski) globalThis.matchMedia = eski; else delete globalThis.matchMedia; }
  const m = tarzOrtam(); m.gor("veri"); assert.equal(m.kuyruk.length, 0, "fareli cihazda seçili kart da kendiliğinden oynamaz"); m.fs.kapat();
});
function fsSec(fs, d) { const r = fs.radyolar.find((x) => x.value === d); isaretle(r); fs.radyolar.forEach((x) => { if (x !== r) x.checked = false; }); }

/* ---- F11b C1: ♥ Beğen + Beğendiklerim sekmesi (türev arayüzü; istek sahte, ağ yok) ---- */
const bekle = () => new Promise(r => setImmediate(r));
function turevKur(yanitlar, ek = {}) {
  const giden = [], duyuru = [];
  const istek = (g) => { giden.push(JSON.parse(JSON.stringify(g))); const y = yanitlar.shift(); return y instanceof Error ? Promise.reject({ kod: y.message, durum: y.durum }) : Promise.resolve(y); };
  const V = AR.turev({ EN: false, istek, duyur: m => duyuru.push(m), fiyat: () => ({ gelistir: 10, benzer: 20, kalan: 50 }), kap: govdeYap(), ...ek });
  /* AX16 (A 11.2): Beğendiklerim satırı Tüm projeler ile aynı bileşen (SmcAvTaslakListe satir); liste p.satir ile çağrılır */
  const satir = TLM.kur({ d: globalThis.document, EN: !!ek.EN }).satir;
  return { V, giden, duyuru, satir };
}

test("begen düğmesi ve sekme: aria-pressed iyimser, hata geri alır; Benzerini yap beğenmeden kapalı; fiyat aivideo_kredi'den; sekmeler ok tuşlu; Beğendiklerim 'Bu cihazda yok'", async () => {
  const { V, giden, duyuru } = turevKur([{ ok: true }, new Error("begeni_dolu")]);
  const degisen = [];
  const b = V.bar({ id: "abcDEF0123456789", baslik: "Kahve " + "x".repeat(100), imza: "imza-1", begeni: false, degis: v => degisen.push(v), gelistir: () => {}, benzer: () => {} });
  const dg = b.kok.sinifli("av-begen")[0], bz = b.kok.sinifli("av-benzer-ac")[0], gl = b.kok.sinifli("av-gelistir-ac")[0];
  assert.equal(b.kok.getAttribute("role"), "group");
  assert.equal(dg.getAttribute("aria-pressed"), "false");
  /* AX14: Beğen yalnız ikon; ad sabit aria-label, görünür ad kit ipucusu (durum yalnız aria-pressed) */
  assert.equal(dg.getAttribute("aria-label"), "Beğen"); assert.equal(dg.textContent, "", "düğmede görünür yazı yok");
  assert.equal(dg.parentNode.className, "ck-ipucu-kap av-begen-kap"); assert.equal(dg.parentNode.sinifli("ck-ipucu")[0].textContent, "Beğen");
  assert.equal(dg.hepsi(c => c.tagName === "SVG").length, 1, "kalp ikonu");
  assert.equal(gl.textContent, "Geliştir · 10 kredi");
  assert.equal(bz.textContent, "Benzerini yap · 20 kredi");
  assert.equal(bz.disabled, true, "beğenilmeden Benzerini yap kapalı");
  const ip = b.kok.sinifli("av-begen-ipucu")[0];
  assert.equal(ip.textContent, "Önce beğen"); assert.equal(bz.getAttribute("aria-describedby"), ip.id); assert.equal(ip.hidden, false);
  dg.click();
  assert.equal(dg.getAttribute("aria-pressed"), "true", "iyimser: yanıt beklemeden basılı");
  assert.equal(dg.getAttribute("aria-busy"), "true");
  dg.click(); // meşgulken ikinci tık yok sayılır
  await Promise.resolve(); assert.equal(giden.length, 1);
  assert.deepEqual(giden[0], { mod: "begen", proje_id: "abcDEF0123456789", begen: true, baslik: ("Kahve " + "x".repeat(100)).slice(0, 80), imza: "imza-1" });
  await bekle();
  assert.deepEqual(degisen, [true]); assert.equal(dg.getAttribute("aria-busy"), null);
  assert.equal(dg.getAttribute("aria-label"), "Beğen", "ad durumla değişmez");
  assert.equal(bz.disabled, false); assert.equal(bz.getAttribute("aria-describedby"), null); assert.equal(ip.hidden, true);
  dg.click(); // kaldır → sunucu reddeder → geri alınır
  assert.equal(dg.getAttribute("aria-pressed"), "false");
  await Promise.resolve(); assert.deepEqual(giden[1], { mod: "begen", proje_id: "abcDEF0123456789", begen: false }, "kaldırmada başlık/imza gitmez");
  await bekle(); await bekle();
  assert.equal(dg.getAttribute("aria-pressed"), "true", "hata: geri alındı");
  assert.deepEqual(degisen, [true]);
  assert.ok(duyuru.some(m => m.startsWith("Beğeni kaydedilemedi") && m.includes("en eskisinin")), duyuru.join(" | "));
  const not = b.kok.sinifli("av-turev-not")[0]; assert.equal(not.hidden, false); assert.match(not.textContent, /^Beğeni kaydedilemedi: /);

  // fiyat yoksa kredi sayısı uydurulmaz; EN etiketleri
  const E = AR.turev({ EN: true, istek: () => Promise.resolve({ ok: true }), fiyat: () => null, kap: govdeYap() });
  assert.equal(E.etiket("gelistir"), "Improve"); assert.equal(E.etiket("benzer"), "Make one like this");
  const E2 = AR.turev({ EN: true, istek: () => Promise.resolve({ ok: true }), fiyat: () => ({ gelistir: 1, benzer: 4 }), kap: govdeYap() });
  assert.equal(E2.etiket("gelistir"), "Improve · 1 credit"); assert.equal(E2.etiket("benzer"), "Make one like this · 4 credits");
  const eb = E2.bar({ id: "abcDEF0123456789", baslik: "x", begeni: true, benzer: () => {} });
  assert.equal(eb.kok.sinifli("av-begen")[0].getAttribute("aria-label"), "Like"); assert.equal(eb.kok.sinifli("av-begen")[0].getAttribute("aria-pressed"), "true");
  // 402 → Planlar bağlantısı (dile göre)
  const p402 = V.hataYaz(new Dugum("p"), { kod: "kredi_yetersiz", gerek: 20, kalanKredi: 5, durum: 402 });
  assert.match(p402.textContent, /20 kredi/); assert.equal(p402.sinifli("bag")[0].getAttribute("href"), "/fiyatlar");
  assert.equal(E2.hataYaz(new Dugum("p"), { durum: 402 }).sinifli("bag")[0].getAttribute("href"), "/en/pricing");
  // E3' (f8): o.hataEk(r, kapat) bir öğe dönerse metnin ardına eklenir (10/10 taslak reddinde "Bir taslak sil")
  const ekCagri = [];
  const E3 = AR.turev({ EN: false, istek: () => Promise.resolve({ ok: true }), fiyat: () => null, kap: govdeYap(),
    hataYazi: (r) => r.kod === "taslak_dolu" ? "Cihazda 10/10 taslak var." : "",
    hataEk: (r, kapat) => { ekCagri.push([r.kod, kapat]); return r.kod === "taslak_dolu" ? new Dugum("button") : null; } });
  const kapatFn = () => {};
  const pDolu = E3.hataYaz(new Dugum("p"), { kod: "taslak_dolu" }, "", kapatFn);
  assert.equal(pDolu.children[pDolu.children.length - 1].tagName, "BUTTON", "ek düğme metnin ardında");
  assert.match(pDolu.textContent, /^Cihazda 10\/10 taslak var\. /);
  assert.deepEqual(ekCagri[0], ["taslak_dolu", kapatFn], "kapatıcı kancaya geçer");
  const pDiger = E3.hataYaz(new Dugum("p"), { kod: "baska" });
  assert.equal(pDiger.children.length, 0, "ek dönmezse hiçbir şey eklenmez");
  assert.equal(V.hataYaz(new Dugum("p"), { kod: "taslak_dolu" }).children.length, 0, "hataEk verilmezse eski davranış");
  assert.equal((KAYNAK.match(/hataYaz\(hata, r, '', \(\) => d\.kapat\(\)\)/g) || []).length, 2, "Geliştir + Benzerini yap paneli kapatıcıyı geçer");

  // sekmeler: tablist, aria-selected + roving tabindex, ok tuşları otomatik etkinleştirir
  const tum = new Dugum("div"), beg = new Dugum("div"), secilen = [];
  const sk = V.sekmeler(tum, beg, i => secilen.push(i));
  const tl = sk.kok.children[0]; assert.equal(tl.getAttribute("role"), "tablist");
  const [s0, s1] = sk.sekmeler;
  assert.equal(s0.textContent, "Tüm projeler"); assert.equal(s1.textContent, "Beğendiklerim");
  assert.equal(s0.getAttribute("role"), "tab"); assert.equal(s0.getAttribute("aria-controls"), tum.id);
  assert.equal(tum.getAttribute("role"), "tabpanel"); assert.equal(beg.getAttribute("aria-labelledby"), s1.id);
  assert.equal(s0.getAttribute("aria-selected"), "true"); assert.equal(s1.getAttribute("tabindex"), "-1");
  assert.equal(tum.hidden, false); assert.equal(beg.hidden, true); assert.deepEqual(secilen, [0]);
  const tus = (k) => { const e = new Olay("keydown"); e.key = k; s0.dispatchEvent(e); return e; };
  const e1 = tus("ArrowRight"); assert.equal(e1.engel, true);
  assert.equal(s1.getAttribute("aria-selected"), "true"); assert.equal(s1.getAttribute("tabindex"), "0"); assert.equal(s0.getAttribute("tabindex"), "-1");
  assert.equal(globalThis.document.activeElement, s1); assert.equal(tum.hidden, true); assert.equal(beg.hidden, false);
  assert.deepEqual(secilen, [0, 1]);
  const e2 = new Olay("keydown"); e2.key = "Home"; s1.dispatchEvent(e2); assert.equal(s0.getAttribute("aria-selected"), "true");
  s1.click(); assert.deepEqual(secilen, [0, 1, 0, 1]);

  // Beğendiklerim: yerelde olmayan satır yalnız Benzerini yap; geçersiz proje_id atlanır; sayfalama 'once' ile
  const L = turevKur([
    { ok: true, liste: [
      { proje_id: "yerelProje000001", baslik: "Yerel", gorsel_dil: { kod: "gd1", ad: "Kâğıt kesik" }, tarz: "kinetik" },
      { proje_id: "uzakProje0000002", baslik: "Uzak", gorsel_dil: { kod: "gd2", ad: "Neon" } },
      { proje_id: "<kotu>", baslik: "X" },
    ], sonraki: 1734 },
    { ok: true, liste: [], sonraki: null },
  ]);
  const gelistirilen = [], benzeyen = [];
  const li = L.V.liste({ satir: L.satir, yerel: id => id === "yerelProje000001", gelistir: x => gelistirilen.push(x.proje_id), benzer: x => benzeyen.push(x.proje_id) });
  await li.yukle(false);
  assert.deepEqual(L.giden[0], { mod: "begeniler", dil: "tr" });
  const satirlar = li.kok.sinifli("av-begeni");
  assert.equal(satirlar.length, 2, "geçersiz kimlik atlandı");
  const [yr, uz] = satirlar;
  assert.equal(yr.getAttribute("data-proje"), "yerelProje000001");
  assert.equal(yr.sinifli("av-gd-rozet")[0].textContent, "Kâğıt kesik");
  assert.equal(yr.sinifli("av-yok").length, 0); assert.equal(yr.sinifli("av-gelistir-ac")[0].textContent, "Geliştir · 10 kredi");
  assert.equal(uz.sinifli("av-yok")[0].textContent, "Bu cihazda kayıtlı değil. Başka cihazda açtıysan orada düzenleyebilirsin; buradan benzerini yapabilirsin.", "UX bölüm 7 (B12-1): ne yapılacağını söyler");
  assert.equal(li.kok.sinifli("av-begeni-bos")[0].hidden, true, "dolu listede boş durum gizli");
  assert.equal(uz.sinifli("av-gelistir-ac").length, 0, "yerelde yoksa Geliştir yok");
  assert.equal(uz.sinifli("av-benzer-ac")[0].textContent, "Benzerini yap · 20 kredi");
  uz.sinifli("av-benzer-ac")[0].click(); yr.sinifli("av-gelistir-ac")[0].click();
  assert.deepEqual(benzeyen, ["uzakProje0000002"]); assert.deepEqual(gelistirilen, ["yerelProje000001"]);
  const daha = li.kok.sinifli("av-begeni-daha")[0]; assert.equal(daha.hidden, false);
  daha.click(); await bekle(); await bekle();
  assert.deepEqual(L.giden[1], { mod: "begeniler", dil: "tr", once: 1734 });
  assert.equal(daha.hidden, true);
  // boş liste metni
  const B = turevKur([{ ok: true, liste: [] }]); const bl = B.V.liste({ satir: B.satir, yerel: () => false }); await bl.yukle(false);
  /* UX bölüm 7 (O3): boş liste kit ck-durum'u (başlık + neden), durum satırı gizli */
  const bk = bl.kok.sinifli("av-begeni-bos")[0];
  assert.equal(bk.className, "ck-durum av-begeni-bos"); assert.equal(bk.hidden, false);
  assert.equal(bk.sinifli("ck-durum__baslik")[0].textContent, "Henüz beğendiğin proje yok");
  assert.match(bk.sinifli("ck-durum__metin")[0].textContent, /Beğen’e bastığın projeler burada toplanır/);
  assert.equal(bl.kok.sinifli("av-begeni-durum")[0].hidden, true);
  // EN: aynı yapı, İngilizce metin
  const BE = turevKur([{ ok: true, liste: [] }], { EN: true }); const ble = BE.V.liste({ satir: BE.satir, yerel: () => false }); await ble.yukle(false);
  assert.equal(ble.kok.sinifli("av-begeni-bos")[0].sinifli("ck-durum__baslik")[0].textContent, "No liked projects yet");
});

test("F11b bağlama: türev arayüzü yalnız aiAcik + Yaratıcı açıkken (bayrak kapalıyken F11 birebir); beğeni taslağa tv olarak yazılır", () => {
  const AV = readFileSync(new URL(KOK + "aivideo.js", import.meta.url), "utf8");
  const AK = req(new URL(KOK + "aivideo-akis.js", import.meta.url).pathname);
  assert.match(AV, /function tvAl\(fn\)\{if\(!aiAcik\(\)\)return;OZ\.oku\(\)\.then\(function\(K\)\{if\(!K\|\|K\.acik!==true\)return;/);
  assert.ok(AV.includes("fiyat:OZ.K"), "fiyat yalnız aivideo_kredi (SmcAvOzel)");
  /* AX2: taslak okuma/yazma aivideo-taslak-db.js'te */
  const TDB = readFileSync(new URL(KOK + "aivideo-taslak-db.js", import.meta.url), "utf8");
  assert.ok(TDB.includes("kilit:AK.kilitAl(x.kilit),tv:AK.tvAl(x.tv)}}") && TDB.includes("kilit:P.vr?P.vr.kilit():null,tv:AK.tvAl(P.tv)}") && AV.includes("tv:AK.tvAl(o.tv)}"));
  assert.equal((AV.match(/fetch\(/g) || []).length, 1, "yeni ağ çağrısı yok");
  assert.equal(AK.tvAl(null), null); assert.equal(AK.tvAl({ begeni: false }), null);
  assert.deepEqual(AK.tvAl({ begeni: true, tur: "benzer", ebeveyn_id: "<x>" }), { begeni: true, tur: null, ebeveyn_id: null, ebeveyn_ad: "" });
  assert.deepEqual(AK.tvAl({ tur: "gelistir", ebeveyn_id: "t0123456789abcdef0123456789abcde", ebeveyn_ad: " Ad ".padEnd(120, "y") }).ebeveyn_ad.length, 80);
  const OZ = readFileSync(new URL(KOK + "aivideo-ozel.js", import.meta.url), "utf8");
  assert.ok(OZ.includes("['birim', 'standart', 'yaratici', 'gelistir', 'benzer', 'kalan']"), "gelistir/benzer fiyatı /gen/quota'dan");
});

/* ---- F11b C2: Geliştir paneli (en çok 3 sahne, yalnız metin → Revize, 402 → Planlar; istek sahte) ---- */
test("gelistirPanel: en çok 3 sahne (4. devre dışı + açıklama), yalnız metin rozeti, ücretsiz Revize yönlendirmesi, 409/402 hata metni, fiyat aivideo_kredi'den", async () => {
  const AK = req(new URL(KOK + "aivideo-akis.js", import.meta.url).pathname);
  const sh = (tur, yazi, ozel) => ({ tur, satirlar: [yazi], ...(ozel ? { ozel: { teknik: "cv", yedek_tur: "kinetic" } } : {}) });
  const film = { sahneler: [sh("kinetic", "Kanca"), sh("ozel", "Özel bir", true), sh("kinetic", "İki"), sh("kinetic", "Üç"), sh("grid", "Dört"), sh("kapanis", "Son")] };
  const { V, duyuru } = turevKur([]);
  const cagri = [], revize = [];
  let cevap = () => Promise.resolve();
  const tetik = new Dugum("button");
  const P = V.gelistirPanel({ film, adaylar: AK.gelistirAdaylar(film), durum: s => AK.gelistirDurum(film, s), revize: (s, t) => revize.push([s, t]), gonder: (s, t, ilerle) => { cagri.push([s, t]); ilerle("Özel sahneler çiziliyor (1/1)…"); return cevap(); } }, tetik);
  const { d, kutular, metin, gonder, onay, hata } = P;
  assert.equal(d.dlg.tagName, "DIALOG"); assert.equal(d.acik(), true); assert.equal(d.dlg.getAttribute("aria-labelledby"), d.baslik.id);
  assert.equal(d.baslik.textContent, "Geliştir");
  assert.deepEqual(kutular.map(k => k.i), [1, 2, 3, 4], "açılış ve kapanış seçilemez");
  const lb = d.dlg.sinifli("av-turev-sec");
  for (const [n, k] of kutular.entries()) { assert.equal(k.cb.type, "checkbox"); assert.equal(lb[n].getAttribute("for"), k.cb.id); }
  assert.equal(d.dlg.sinifli("av-turev-rozet")[0].hidden, false, "özel sahne rozetli");
  assert.equal(d.dlg.sinifli("av-turev-ad")[0].textContent, "Sahne 2");
  assert.equal(metin.getAttribute("maxlength"), "300");
  assert.equal(gonder.textContent, "Geliştir · 10 kredi");
  assert.match(onay.textContent, /^10 kredi düşülecek\. Seçmediğin sahneler aynen kalır\.$/);
  // seçim yok / kısa istek
  gonder.click(); assert.equal(hata.hidden, false); assert.equal(hata.textContent, "En az 1 sahne seç."); assert.equal(cagri.length, 0);
  // 3 seçilince 4. devre dışı, aria-describedby sınır ipucu
  const sec = (k, v = true) => { k.cb.checked = v; k.cb.dispatchEvent(new Olay("change")); };
  sec(kutular[0]); sec(kutular[1]); sec(kutular[2]);
  const sinir = d.dlg.sinifli("av-turev-sinir")[0];
  assert.equal(kutular[3].cb.disabled, true); assert.equal(kutular[3].cb.getAttribute("aria-describedby"), sinir.id); assert.equal(sinir.hidden, false);
  assert.equal(kutular[0].cb.disabled, false);
  assert.equal(kutular[3].ym.hidden, false, "ebeveynde 1 özel + 2 çevrim = 3: 4. sahne yalnız metin olurdu");
  assert.ok(kutular.slice(0, 3).every(k => k.ym.hidden));
  sec(kutular[2], false); assert.equal(kutular[3].cb.disabled, false); assert.equal(sinir.hidden, true); assert.equal(kutular[3].cb.getAttribute("aria-describedby"), null);
  metin.value = "ab"; gonder.click(); assert.equal(hata.textContent, "Ne değişeceğini en az 3 karakterle yaz."); assert.equal(cagri.length, 0);
  // 402: kredi metni + Planlar; düğme yeniden kullanılabilir
  metin.value = "  daha hızlı  ";
  cevap = () => Promise.reject({ kod: "kredi_yetersiz", durum: 402, gerek: 10, kalanKredi: 4 });
  gonder.click();
  assert.equal(gonder.getAttribute("aria-busy"), "true"); assert.ok(kutular.every(k => k.cb.disabled), "gönderirken seçim kilitli");
  gonder.click(); await bekle(); await bekle();
  assert.equal(cagri.length, 1, "meşgulken ikinci gönderim yok");
  assert.deepEqual(cagri[0], [[1, 2], "daha hızlı"]);
  assert.ok(duyuru.includes("Özel sahneler çiziliyor (1/1)…"));
  assert.equal(gonder.getAttribute("aria-busy"), null); assert.equal(d.acik(), true);
  assert.match(hata.textContent, /^Kredin yetmiyor: bu işlem 10 kredi ister, kalan 4\./);
  assert.equal(hata.sinifli("bag")[0].getAttribute("href"), "/fiyatlar");
  // 409 yalniz_metin_revize → düğme ücretsiz Revize'ye döner; basınca kapanır ve revize çağrılır (kredi isteği yok)
  cevap = () => Promise.reject({ kod: "yalniz_metin_revize", durum: 409 });
  gonder.click(); await bekle(); await bekle();
  assert.equal(hata.textContent, "Seçtiğin sahnelerde yalnız metin değişir; bunu ücretsiz Revize ile yap.");
  assert.equal(gonder.textContent, "Bunu ücretsiz Revize ile yap");
  assert.match(onay.textContent, /Revize kredi harcamaz/);
  gonder.click();
  assert.equal(cagri.length, 2); assert.deepEqual(revize, [[[1, 2], "daha hızlı"]]); assert.equal(d.acik(), false);
  assert.equal(globalThis.document.activeElement, tetik, "odak tetikleyiciye döner");

  // hepsi yalnız metin (ebeveynde 3 özel): baştan Revize düğmesi
  const f3 = { sahneler: [sh("kinetic", "a"), sh("ozel", "b", true), sh("ozel", "c", true), sh("ozel", "d", true), sh("kinetic", "e"), sh("kapanis", "f")] };
  const Q = V.gelistirPanel({ film: f3, adaylar: AK.gelistirAdaylar(f3), durum: s => AK.gelistirDurum(f3, s), revize: () => {}, gonder: () => Promise.resolve() });
  Q.kutular[3].cb.checked = true; Q.kutular[3].cb.dispatchEvent(new Olay("change"));
  assert.equal(Q.kutular[3].ym.hidden, false); assert.equal(Q.gonder.textContent, "Bunu ücretsiz Revize ile yap");
  Q.kutular[0].cb.checked = true; Q.kutular[0].cb.dispatchEvent(new Olay("change"));
  assert.equal(Q.gonder.textContent, "Geliştir · 10 kredi", "özel sahne de seçilince Geliştir");
  // başarı: kapanır
  Q.metin.value = "daha net"; Q.gonder.click(); await bekle(); await bekle(); assert.equal(Q.d.acik(), false);

  // EN + fiyatsız: kredi uydurulmaz
  const E = AR.turev({ EN: true, istek: () => Promise.resolve({ ok: true }), fiyat: () => null, kap: govdeYap() });
  const R = E.gelistirPanel({ film, adaylar: AK.gelistirAdaylar(film), durum: s => AK.gelistirDurum(film, s), gonder: () => Promise.resolve() });
  assert.equal(R.d.baslik.textContent, "Improve"); assert.equal(R.gonder.textContent, "Improve");
  assert.equal(R.onay.textContent, "Scenes you did not select stay the same.");
  assert.equal(R.d.dlg.sinifli("av-turev-ad")[0].textContent, "Scene 2");
  assert.ok(!/—/.test(R.d.dlg.textContent + P.d.dlg.textContent), "uzun tire yok");
});

/* ---- F11d §9: yaratıcı filmde Geliştir paneli p.max ile (sahne 0 + kapanış dahil), metin sınıfı yok; standartta 3 ---- */
test("F11d gelistirPanel max: yaratıcı film tüm sahneler aday, sınır p.max, metin MAX'tan; geçersiz max → 3 (standart metin aynı)", () => {
  const AK = req(new URL(KOK + "aivideo-akis.js", import.meta.url).pathname);
  const oz = (yazi, son) => ({ tur: "ozel", satirlar: [yazi], ozel: { teknik: "cv", yedek_tur: son ? "kapanis" : "kinetic" } });
  const film = { sahneler: [oz("Açılış"), { tur: "kinetic", satirlar: ["Düz"] }, oz("Orta"), oz("Dört"), oz("Beş"), oz("Son", true)] };
  assert.equal(AK.yaraticiMi(film), true);
  const { V } = turevKur([]);
  const P = V.gelistirPanel({ film, max: 4, adaylar: AK.gelistirAdaylar(film), durum: s => AK.gelistirDurum(film, s), revize: () => {}, gonder: () => Promise.resolve() });
  assert.deepEqual(P.kutular.map(k => k.i), [0, 1, 2, 3, 4, 5], "yaratıcıda açılış ve kapanış da seçilir");
  const ipucu = P.d.dlg.sinifli("ipucu").map(x => x.textContent);
  assert.ok(ipucu.includes("En çok 4 sahne seç ve ne değişsin yaz. Yeni bir proje oluşur; bu proje olduğu gibi kalır."), ipucu.join(" | "));
  const sinir = P.d.dlg.sinifli("av-turev-sinir")[0];
  assert.equal(sinir.textContent, "En çok 4 sahne seçebilirsin. Başka bir sahne için önce birinin seçimini kaldır.");
  const sec = k => { k.cb.checked = true; k.cb.dispatchEvent(new Olay("change")); };
  for (const k of P.kutular.slice(0, 3)) sec(k);
  assert.ok(P.kutular.every(k => !k.cb.disabled), "3 seçimde sınır yok");
  sec(P.kutular[5]);
  assert.equal(P.kutular[4].cb.disabled, true, "4 seçilince 5. kapalı"); assert.equal(sinir.hidden, false);
  assert.ok(P.kutular.every(k => k.ym.hidden), "yaratıcıda yalnız metin rozeti yok (düz sahne özele çevrilir)");
  assert.equal(P.gonder.textContent, "Geliştir · 10 kredi");
  // geçersiz max → 3; standart metin birebir eski
  for (const max of [undefined, 0, 41, "5", 2.5]) {
    const Q = V.gelistirPanel({ film, max, adaylar: AK.gelistirAdaylar(film), durum: s => AK.gelistirDurum(film, s), gonder: () => Promise.resolve() });
    assert.equal(Q.d.dlg.sinifli("av-turev-sinir")[0].textContent, "En çok 3 sahne seçebilirsin. Başka bir sahne için önce birinin seçimini kaldır.", String(max));
    for (const k of Q.kutular.slice(0, 3)) sec(k);
    assert.equal(Q.kutular[3].cb.disabled, true, String(max));
  }
  const E = AR.turev({ EN: true, istek: () => Promise.resolve({ ok: true }), fiyat: () => null, kap: govdeYap() });
  const R = E.gelistirPanel({ film, max: 40, adaylar: AK.gelistirAdaylar(film), durum: s => AK.gelistirDurum(film, s), gonder: () => Promise.resolve() });
  assert.equal(R.d.dlg.sinifli("av-turev-sinir")[0].textContent, "You can pick up to 40 scenes. To pick another, clear one first.");
  const S = E.gelistirPanel({ film, adaylar: AK.gelistirAdaylar(film), durum: s => AK.gelistirDurum(film, s), gonder: () => Promise.resolve() });
  assert.ok(S.d.dlg.sinifli("ipucu").some(x => x.textContent === "Pick up to 3 scenes and say what should change. A new project is created; this one stays as it is."));
});

/* ---- F11b C3: Benzerini yap (Beğendiklerim + çubuk → panel → benzer gövdesi ebeveyn_id ile; istek sahte) ---- */
test("begeniler eylemleri ebeveyn_id: Beğendiklerim satırı benzer/gelistir doğru proje_id ile; benzerPanel aynı konu onayı, kısa konu, 402 Planlar; gövde ebeveyn_id = proje_id", async () => {
  const AK = req(new URL(KOK + "aivideo-akis.js", import.meta.url).pathname);
  const L = turevKur([{ ok: true, liste: [
    { proje_id: "yerelProje000001", baslik: "Yerel", gorsel_dil: { kod: "gd1", ad: "Kâğıt kesik" } },
    { proje_id: "uzakProje0000002", baslik: "Uzak", gorsel_dil: { kod: "gd2", ad: "Neon" } },
  ], sonraki: null }]);
  const olaylar = [];
  const li = L.V.liste({ satir: L.satir, yerel: id => id === "yerelProje000001", gelistir: x => olaylar.push(["gelistir", x.proje_id]), benzer: (x, b) => olaylar.push(["benzer", x.proje_id, x.baslik, b && b.tagName]) });
  await li.yukle(false);
  const [yr, uz] = li.kok.sinifli("av-begeni");
  assert.equal(uz.sinifli("av-gelistir-ac").length, 0, "Geliştir yalnız yerel satırda");
  uz.sinifli("av-benzer-ac")[0].click(); yr.sinifli("av-benzer-ac")[0].click(); yr.sinifli("av-gelistir-ac")[0].click();
  assert.deepEqual(olaylar, [["benzer", "uzakProje0000002", "Uzak", "BUTTON"], ["benzer", "yerelProje000001", "Yerel", "BUTTON"], ["gelistir", "yerelProje000001"]]);
  // çubukta beğenilmeden Benzerini yap kapalı
  const cb = L.V.bar({ id: "abcDEF0123456789", baslik: "x", begeni: false, benzer: () => olaylar.push(["cubuk"]) });
  const cbz = cb.kok.sinifli("av-benzer-ac")[0]; assert.equal(cbz.disabled, true); cbz.click(); assert.equal(olaylar.length, 3);

  // panel: fiyat aivideo_kredi'den (sahte 20), aynı konu onayı
  const { V, duyuru } = turevKur([]);
  const x = { proje_id: "uzakProje0000002", baslik: "Uzak" };
  const giden = []; let cevap = () => Promise.resolve();
  const tetik = new Dugum("button");
  const P = V.benzerPanel({ ad: x.baslik, gd: { kod: "gd2", ad: "Neon" }, ayniKonu: k => AK.ayniKonu(k, "Kahve: 3 fayda!"),
    gonder: (al, ilerle) => { const g = AK.benzerGovde(al, x.proje_id, { sure: 45, oran: "4:5", dil: "tr" }); giden.push(g); ilerle("Sahneler kuruluyor…"); return cevap(); } }, tetik);
  const { d, konu, kitle, gonder, onay, hata } = P;
  assert.equal(d.baslik.textContent, "Benzerini yap"); assert.equal(d.acik(), true);
  assert.equal(d.dlg.sinifli("av-taslak-ad")[0].textContent, "Uzak"); assert.equal(d.dlg.sinifli("av-gd-rozet")[0].textContent, "Neon");
  assert.equal(konu.getAttribute("maxlength"), "300"); assert.equal(kitle.getAttribute("maxlength"), "120");
  assert.equal(gonder.textContent, "Benzerini yap · 20 kredi"); assert.equal(onay.textContent, "20 kredi düşülecek.");
  // kısa konu
  konu.value = "ab"; gonder.click(); assert.equal(hata.hidden, false); assert.equal(hata.textContent, "Konuyu en az 3 karakterle yaz."); assert.equal(giden.length, 0);
  // aynı konu (büyük/küçük harf + noktalama farkı): ilk basış uyarır, göndermez
  konu.value = "kahve 3 FAYDA"; konu.dispatchEvent(new Olay("input"));
  gonder.click(); await bekle();
  assert.equal(giden.length, 0, "ilk basışta gönderim yok");
  assert.equal(onay.textContent, "Konu öncekiyle aynı; yine de 20 kredi düşülecek."); assert.equal(gonder.textContent, "Yine de oluştur");
  assert.ok(duyuru.includes(onay.textContent));
  // konu değişince onay sıfırlanır
  konu.value = "kahve 3 fayda."; konu.dispatchEvent(new Olay("input"));
  assert.equal(gonder.textContent, "Benzerini yap · 20 kredi"); assert.equal(onay.textContent, "20 kredi düşülecek.");
  gonder.click(); assert.equal(giden.length, 0, "yeniden sorulur");
  // ikinci basış gönderir; 402 → Planlar, düğme yeniden kullanılabilir
  cevap = () => Promise.reject({ kod: "kredi_yetersiz", durum: 402, gerek: 20, kalanKredi: 4 });
  kitle.value = "  kafe sahipleri  ";
  gonder.click(); assert.equal(gonder.getAttribute("aria-busy"), "true"); assert.equal(konu.readOnly, true);
  gonder.click(); await bekle(); await bekle();
  assert.equal(giden.length, 1, "meşgulken ikinci gönderim yok");
  assert.equal(giden[0].ebeveyn_id, x.proje_id, "gövde ebeveyn_id = beğenilen proje");
  assert.equal(giden[0].mod, "benzer"); assert.equal(giden[0].kip, "yaratici"); assert.equal(giden[0].proje_id, undefined);
  assert.equal(giden[0].konu, "kahve 3 fayda."); assert.equal(giden[0].kitle, "kafe sahipleri"); assert.equal(giden[0].oran, "9:16"); assert.equal(giden[0].sure, 45);
  assert.ok(duyuru.includes("Sahneler kuruluyor…"));
  assert.equal(gonder.getAttribute("aria-busy"), null); assert.equal(konu.readOnly, false); assert.equal(d.acik(), true);
  assert.match(hata.textContent, /^Kredin yetmiyor: bu işlem 20 kredi ister, kalan 4\./); assert.equal(hata.sinifli("bag")[0].getAttribute("href"), "/fiyatlar");
  // başarı: kapanır, odak tetikleyiciye döner
  cevap = () => Promise.resolve();
  gonder.click(); await bekle(); await bekle();
  assert.equal(giden.length, 2); assert.equal(d.acik(), false); assert.equal(globalThis.document.activeElement, tetik);

  // EN + fiyatsız: kredi uydurulmaz; 402 → /en/pricing
  const E = AR.turev({ EN: true, istek: () => Promise.resolve({ ok: true }), duyur: () => {}, fiyat: () => null, kap: govdeYap() });
  const R = E.benzerPanel({ ad: "", gd: null, ayniKonu: () => true, gonder: () => Promise.reject({ durum: 402 }) });
  assert.equal(R.d.baslik.textContent, "Make one like this"); assert.equal(R.gonder.textContent, "Make one like this"); assert.equal(R.onay.hidden, true);
  assert.equal(R.d.dlg.sinifli("av-benzer-kaynak")[0].hidden, true);
  R.konu.value = "ab"; R.gonder.click(); assert.equal(R.hata.textContent, "Write the topic in at least 3 characters.");
  R.konu.value = "coffee"; R.gonder.click(); assert.equal(R.gonder.textContent, "Create anyway"); assert.equal(R.onay.textContent, "Same topic as before; credits will still be used.");
  R.gonder.click(); await bekle(); await bekle();
  assert.equal(R.hata.sinifli("bag")[0].getAttribute("href"), "/en/pricing");
  assert.ok(!/—/.test(R.d.dlg.textContent + d.dlg.textContent), "uzun tire yok");

  // aivideo.js bağı: liste ve çubuk aynı bzAc'ye proje_id'yi ebeveyn olarak verir
  const AV = readFileSync(new URL(KOK + "aivideo.js", import.meta.url), "utf8");
  assert.ok(AV.includes("AK.benzerGovde(al,x.proje_id,"), "gövde ebeveyni beğenilen satırın proje_id'si");
  assert.ok(AV.includes("benzer:function(x,b){sonTaslaklar().then(function(l){bzAc(V,x,l.filter(function(z){return z.id===x.proje_id})[0]||null,b)}"));
  assert.ok(AV.includes("benzer:function(b){bzAc(V,{proje_id:pp.id,baslik:pp.film.baslik},pp,b)}"));
  assert.ok(AV.includes("tv:{tur:'benzer',ebeveyn_id:x.proje_id,ebeveyn_ad:x.baslik,konu:al.konu}"));
});

test("yönetim sahne beğeni sütunu: begeni (ücretli/deneme), en çok beğenen sektör, görsel dil adı; Beğeni sıralaması sira=begeni; alan yoksa F11 kartı birebir", () => {
  const ADM = readFileSync(new URL(KOK + "smc-admin.js", import.meta.url), "utf8");
  const HTML = readFileSync(new URL(KOK + "../hesap/admin.html", import.meta.url), "utf8");
  const dilim = (ad, son) => { const b = ADM.indexOf("function " + ad + "("), e = ADM.indexOf(son, b); assert.ok(b > 0 && e > b, ad); return ADM.slice(b, e); };
  const kodB = dilim("sahneBegeni", "\n  function sahneHata(");
  const kodS = dilim("sahneSorgu", "\n  /* F11b beğeni");
  const sayi = n => (n == null || n === "") ? "—" : Number(n).toLocaleString("tr-TR");
  const kur = (pencere, alanlar) => new Function("window", "sayi", "$", kodB + kodS + "\nreturn {sahneBegeni, sahneSorgu};")(pencere, sayi, s => alanlar[s] || null);
  // katalog (A'nın aivideo-gorsel-dil.js) yalnız bul(kod) → {kod, ad_tr} sözleşmesiyle kullanılır; burada saplama
  const G = { bul: k => (k === "ng" ? { kod: "ng", ad_tr: "Neon / Gece", ad_en: "Neon / Night" } : null) };
  const alan = { "#ad-sahne-durum": { value: "onayli" }, "#ad-sahne-teknik": { value: " PRT " }, "#ad-sahne-sira": { value: "yeni" } };
  let F = kur({ SmcAvGorselDil: G }, alan);
  // F11 yanıtı (begeni/gorsel_dil yok): ek satır yok, kart F11 ile aynı
  assert.deepEqual(F.sahneBegeni({ id: 1, teknik: "prt" }), []);
  assert.deepEqual(F.sahneBegeni(null), []);
  assert.deepEqual(F.sahneBegeni({ id: 2, begeni: 1234, begeni_ucretli: 1000, begeni_deneme: 234, begeni_sektor: "e-ticaret", gorsel_dil: "ng" }), [
    ["Beğeni", "1.234 hesap (1.000 ücretli · 234 deneme)"], ["En çok beğenen sektör", "e-ticaret"], ["Görsel dil", "Neon / Gece (ng)"]]);
  assert.deepEqual(F.sahneBegeni({ id: 3, begeni: 0, gorsel_dil: null }), [["Beğeni", "0 hesap (0 ücretli · 0 deneme)"], ["En çok beğenen sektör", "—"], ["Görsel dil", "—"]]);
  // bilinmeyen kod ve katalog yüklenmemişse kod yazılır (metin olarak; textContent ile çizilir)
  assert.deepEqual(F.sahneBegeni({ id: 4, begeni: 2, gorsel_dil: "zz" }).at(-1), ["Görsel dil", "zz"]);
  assert.deepEqual(kur({}, alan).sahneBegeni({ id: 5, gorsel_dil: "hy" }), [["Görsel dil", "hy"]]);
  // sıralama: varsayılan (En yeni) sorguya girmez → F11 sorgusu birebir; Beğeni → sira=begeni
  assert.equal(F.sahneSorgu(), "?durum=onayli&teknik=prt");
  alan["#ad-sahne-sira"].value = "begeni";
  assert.equal(F.sahneSorgu(), "?durum=onayli&teknik=prt&sira=begeni");
  alan["#ad-sahne-sira"].value = "puan"; // F13-2c
  assert.equal(F.sahneSorgu(), "?durum=onayli&teknik=prt&sira=puan");
  assert.deepEqual(F.sahneBegeni({ id: 6, begeni: 0, puan_p: 2, puan_carpan: 1.3, puan_kara: 0 }).at(-1), ["Puan", "p +2 · çarpan 1,30"]);
  assert.deepEqual(F.sahneBegeni({ id: 7, begeni: 0, puan_p: -3, puan_carpan: 0.7, puan_kara: 1 }).at(-1), ["Puan", "p -3 · çarpan 0,70 · Beğenmedim (havuz dışı)"]);
  delete alan["#ad-sahne-sira"];
  assert.equal(F.sahneSorgu(), "?durum=onayli&teknik=prt", "seçim yoksa (eski HTML) eski sorgu");
  // kart bağlantısı, değişince yeniden yükleme, yalnız textContent
  assert.ok(ADM.includes("['Karar',sahneTarih(r.karar_at)]].concat(sahneBegeni(r)).forEach("));
  assert.ok(ADM.includes("var si=$('#ad-sahne-sira');if(si)si.addEventListener('change',function(){sahneYukle(null,false)});"));
  assert.ok(!/innerHTML/.test(kodB));
  // admin.html: Sıralama seçimi etiketli, katalog smc-admin.js'ten önce
  assert.match(HTML, /<label class="etiket" for="ad-sahne-sira">Sıralama<\/label>\s*<select class="kutu" id="ad-sahne-sira">\s*<option value="yeni">En yeni<\/option>\s*<option value="begeni">Beğeni<\/option>\s*<option value="puan">Puan<\/option>\s*<\/select>/);
  const g = HTML.indexOf('/assets/aivideo-gorsel-dil.js?v=f1" defer'), a = HTML.indexOf('/assets/smc-admin.js?v=a49" defer');
  assert.ok(g > 0 && a > g, "görsel dil kataloğu smc-admin.js'ten önce");
});

/* ---- F12-6: Geliştir panelinde Şekil yönergesi (segment; "ayni" varsayılan, değer gonder'in 4. bağımsız değişkeni) ---- */
test("F12-6 gelistirPanel Şekil: 5 seçenek TR/EN, varsayılan Otomatik (inceleme G1), seçilen değer gonder'e gider, gönderirken kilitli", async () => {
  const AK = req(new URL(KOK + "aivideo-akis.js", import.meta.url).pathname);
  const sh = (tur, yazi) => ({ tur, satirlar: [yazi] });
  const film = { sahneler: [sh("kinetic", "Kanca"), sh("kinetic", "Bir"), sh("kinetic", "İki"), sh("kapanis", "Son")] };
  const kur = (EN) => {
    const cagri = [];
    let coz;
    const V = AR.turev({ EN, istek: () => Promise.resolve({ ok: true }), duyur() {}, fiyat: () => ({ gelistir: 10, benzer: 20 }), kap: govdeYap() });
    const P = V.gelistirPanel({ film, adaylar: AK.gelistirAdaylar(film), durum: s => AK.gelistirDurum(film, s),
      gonder: (...a) => { cagri.push(a); return new Promise(r => { coz = r; }); } }, new Dugum("button"));
    return { P, cagri, coz: () => coz() };
  };
  const { P, cagri, coz } = kur(false);
  const sk = P.sekil;
  assert.equal(sk.tagName, "FIELDSET"); assert.match(sk.className, /av-segment av-turev-sekil/);
  assert.equal(sk.children[0].textContent, "Şekil");
  assert.deepEqual(sk.radyolar.map(r => r.value), ["ayni", "yumusak", "ikon", "organik", "keskin"]);
  assert.deepEqual(sk.children[1].children.map(c => c.children[1].children[0].textContent), ["Otomatik", "Daha yumuşak", "İkonlu", "Organik", "Keskin"]);
  assert.equal(sk.value, "ayni", "varsayılan: Otomatik (gövdeye şekil girmez)");
  assert.ok(sk.textContent.includes("Seçtiğin şekil yalnız yeniden çizilen sahnelere uygulanır."), "ipucu: kapsam (inceleme D2)");
  assert.ok(P.d.govde.children.includes(sk), "panelde");
  assert.ok(P.d.govde.children.indexOf(sk) > P.d.govde.children.indexOf(P.metin) && P.d.govde.children.indexOf(sk) < P.d.govde.children.indexOf(P.onay), "istek alanından sonra, onaydan önce");
  fsSec(sk, "organik"); assert.equal(sk.value, "organik");
  P.kutular[0].cb.checked = true; P.kutular[0].cb.dispatchEvent(new Olay("change"));
  P.metin.value = "daha sade"; P.gonder.click();
  await bekle();
  assert.equal(cagri.length, 1);
  assert.deepEqual(cagri[0][0], [1]); assert.equal(cagri[0][1], "daha sade"); assert.equal(typeof cagri[0][2], "function");
  assert.equal(cagri[0][3], "organik", "şekil 4. bağımsız değişken");
  assert.equal(sk.disabled, true, "gönderirken şekil seçimi kilitli");
  coz(); await bekle(); await bekle();
  // EN etiketleri
  const E = kur(true).P.sekil;
  assert.equal(E.children[0].textContent, "Shape");
  assert.deepEqual(E.children[1].children.map(c => c.children[1].children[0].textContent), ["Auto", "Softer", "Icons", "Organic", "Sharp"]);
  assert.ok(E.textContent.includes("The shape you pick applies only to scenes that are redrawn."));
});

/* inceleme D3: Revize'ye yönlendirmede Şekil seçimi devre dışı + notta kullanılmayacağı yazar */
test("F12-6 gelistirPanel Şekil: hepsi metin / 409 yalniz_metin_revize → segment kapalı, not şeklin Revize'de kullanılmadığını söyler", async () => {
  const AK = req(new URL(KOK + "aivideo-akis.js", import.meta.url).pathname);
  const sh = (tur, yazi, ozel) => ({ tur, satirlar: [yazi], ...(ozel ? { ozel: { teknik: "cv", yedek_tur: "kinetic" } } : {}) });
  const film = { sahneler: [sh("kinetic", "Kanca"), sh("kinetic", "Bir"), sh("kinetic", "İki"), sh("kapanis", "Son")] };
  let cevap = () => Promise.reject({ kod: "yalniz_metin_revize", durum: 409 });
  const revize = [];
  const V = AR.turev({ EN: false, istek: () => Promise.resolve({ ok: true }), duyur() {}, fiyat: () => ({ gelistir: 10, benzer: 20 }), kap: govdeYap() });
  const P = V.gelistirPanel({ film, adaylar: AK.gelistirAdaylar(film), durum: s => AK.gelistirDurum(film, s), revize: (s, t) => revize.push([s, t]),
    gonder: () => cevap() }, new Dugum("button"));
  const sk = P.sekil;
  assert.equal(sk.disabled, false, "kod sahnesi seçiliyken açık");
  fsSec(sk, "keskin");
  P.kutular[0].cb.checked = true; P.kutular[0].cb.dispatchEvent(new Olay("change"));
  assert.doesNotMatch(P.onay.textContent, /Revize/);
  P.metin.value = "daha sade"; P.gonder.click(); await bekle(); await bekle();
  assert.equal(sk.disabled, true, "Revize'ye dönünce şekil kapalı");
  assert.match(P.onay.textContent, /Revize kredi harcamaz\. Şekil seçimi Revize’de kullanılmaz\.$/);
  fsSec(sk, "ayni"); P.guncelle();
  assert.doesNotMatch(P.onay.textContent, /Şekil seçimi/, "Otomatik'te ek not yok");
  // hepsi metin film (ebeveynde 3 özel çevrim): baştan kapalı
  const f3 = { sahneler: [sh("kinetic", "a"), sh("ozel", "b", true), sh("ozel", "c", true), sh("ozel", "d", true), sh("kinetic", "e"), sh("kapanis", "f")] };
  const P3 = V.gelistirPanel({ film: f3, adaylar: AK.gelistirAdaylar(f3), durum: s => AK.gelistirDurum(f3, s), revize() {}, gonder: () => Promise.resolve() }, new Dugum("button"));
  const m = P3.kutular.find(k => !k.ym.hidden);
  assert.ok(m, "yalnız metin rozetli aday var");
  m.cb.checked = true; m.cb.dispatchEvent(new Olay("change")); assert.equal(P3.sekil.disabled, true, "yalnız metin seçimde baştan kapalı");
});

/* ---- AX14 (A 7.4c, yalnız görsel): geri bildirim grupları ----
   "Bu projeden yeni video" başlıklı grup (h3 + aria-labelledby); ♥ Beğen ikon düğmesi film puan kartının yıldız satırındaki yuvaya
   (aivideo-puan.js .av-puan-yan) bar eklendikten sonraki görevde taşınır, hata notu da onunla; yuva yoksa grupta kalır. Beğen ↔ Benzerini yap bağı aynı. */
test("AX14 bar: başlıklı 'Bu projeden yeni video' grubu; Beğen yuvaya taşınır (hata notu dahil), ipucu yönü söyler; yuva yoksa yerinde; bağ aynı", async () => {
  const { V, giden } = turevKur([{ ok: true }]);
  const on = new Dugum("div"), film = new Dugum("section"), yan = new Dugum("span");
  film.className = "av-puan"; film.setAttribute("data-hedef", "film"); yan.className = "av-puan-yan"; film.appendChild(yan); on.appendChild(film);
  const secici = [];
  on.querySelector = (s) => { secici.push(s); return s === '.av-puan[data-hedef="film"] .av-puan-yan' ? yan : null; };
  const b = V.bar({ id: "abcDEF0123456789", baslik: "Kahve", begeni: false, gelistir: () => {}, benzer: () => {} });
  on.appendChild(b.kok);   // aivideo.js: on.appendChild(pp.tb.kok) aynı görevde
  const bs = b.kok.children[0], h = b.kok.children[1], sira = b.kok.sinifli("av-turev-sira")[0], bk = b.dugme.parentNode, ip = b.kok.sinifli("av-begen-ipucu")[0], not = b.kok.sinifli("av-turev-not")[0];
  assert.equal(h.tagName, "H3"); assert.equal(h.className, "av-alt-baslik av-turev-baslik"); assert.equal(h.textContent, "Bu projeden yeni video");
  assert.equal(b.kok.getAttribute("role"), "group"); assert.equal(b.kok.getAttribute("aria-labelledby"), h.id); assert.equal(b.kok.getAttribute("aria-label"), null, "ad başlıktan");
  /* inceleme #5: taşınmadan önce (ya da yuva yoksa) kalp başlığın üstünde kendi satırında; yeni video eylemlerine karışmaz */
  assert.equal(bs.className, "av-turev-begen"); assert.deepEqual(bs.children, [bk]); assert.equal(bs.hidden, false);
  assert.deepEqual(sira.children.map((c) => c.className), ["btn btn-cizgi btn-kucuk av-gelistir-ac", "btn btn-cizgi btn-kucuk av-benzer-ac", "ipucu av-begen-ipucu"], "taşınmadan önce");
  /* inceleme #3: ipucu kit bağlamasından bağımsız role=tooltip; ad aria-label ile aynı, ikinci kez okunmaz */
  assert.equal(bk.sinifli("ck-ipucu")[0].getAttribute("role"), "tooltip"); assert.equal(b.dugme.getAttribute("aria-describedby"), null);
  assert.equal(b.gelistir.textContent, "Geliştir · 10 kredi"); assert.equal(b.benzer.textContent, "Benzerini yap · 20 kredi", "kredi sayısı aivideo_kredi'den, aynen");
  assert.equal(b.dugme.className, "btn btn-hafif av-begen", "ikon düğmesi, tek amber değil");
  await Promise.resolve(); await Promise.resolve();
  assert.deepEqual(secici, ['.av-puan[data-hedef="film"] .av-puan-yan']);
  assert.deepEqual(yan.children, [bk, not], "Beğen ve hata notu yıldız satırında");
  assert.deepEqual(sira.children.map((c) => c.className), ["btn btn-cizgi btn-kucuk av-gelistir-ac", "btn btn-cizgi btn-kucuk av-benzer-ac", "ipucu av-begen-ipucu"]);
  assert.equal(b.kok.getAttribute("data-yuva"), ""); assert.equal(ip.textContent, "Önce yukarıdaki kalple beğen");
  assert.equal(bs.hidden, true, "boş kalan kalp satırı gizli"); assert.equal(b.kok.hidden, false, "türev düğmeleri var: grup görünür");
  assert.equal(b.yuvala(), false, "ikinci kez taşımaz");
  /* bağ aynı: beğenmeden Benzerini yap kapalı ve ipucuya bağlı; beğenince açılır */
  assert.equal(b.benzer.disabled, true); assert.equal(b.benzer.getAttribute("aria-describedby"), ip.id);
  b.dugme.click(); await bekle();
  assert.equal(giden[0].mod, "begen"); assert.equal(b.dugme.getAttribute("aria-pressed"), "true"); assert.equal(b.benzer.disabled, false); assert.equal(ip.hidden, true);
  /* yuva yok (puan modülü yüklenmedi): Beğen grupta kalır, ipucu kısa */
  const y2 = V.bar({ id: "abcDEF0123456789", baslik: "x", begeni: false, benzer: () => {} }); const on2 = new Dugum("div"); on2.querySelector = () => null; on2.appendChild(y2.kok);
  await Promise.resolve(); await Promise.resolve();
  assert.equal(y2.dugme.parentNode.parentNode.className, "av-turev-begen"); assert.equal(y2.kok.children[0], y2.dugme.parentNode.parentNode, "başlığın üstünde");
  assert.equal(y2.kok.children[1].tagName, "H3"); assert.equal(y2.kok.getAttribute("data-yuva"), null); assert.equal(y2.dugme.parentNode.parentNode.hidden, false);
  assert.equal(y2.kok.sinifli("av-begen-ipucu")[0].textContent, "Önce beğen");
  /* EN */
  const E = AR.turev({ EN: true, istek: () => Promise.resolve({ ok: true }), fiyat: () => ({ gelistir: 15, benzer: 20 }), kap: govdeYap() });
  const eb = E.bar({ id: "abcDEF0123456789", baslik: "x", begeni: false, gelistir: () => {}, benzer: () => {} }); const yanE = new Dugum("span");
  assert.equal(eb.kok.children[1].textContent, "New video from this project"); assert.equal(eb.dugme.getAttribute("aria-label"), "Like");
  assert.equal(eb.yuvala(yanE), true); assert.equal(eb.kok.sinifli("av-begen-ipucu")[0].textContent, "Like it with the heart above first");
  /* yalnız Beğen (türev düğmesi yok): başlık yok, grup adı Beğen */
  const yb = V.bar({ id: "abcDEF0123456789", baslik: "x", begeni: false });
  assert.equal(yb.kok.sinifli("av-turev-baslik").length, 0); assert.equal(yb.kok.getAttribute("aria-label"), "Beğen");
  assert.equal(yb.kok.sinifli("av-turev-sira")[0].hidden, true, "boş eylem satırı gizli");
  /* inceleme #6: türev düğmesi yokken kalp taşınınca boş grup kalmaz */
  assert.equal(yb.yuvala(new Dugum("span")), true); assert.equal(yb.kok.hidden, true);
});

test("AX14 CSS: yıldız satırı + yuva (display:contents, ayraç), Beğen 44 px yuvarlak ikon, grup ızgarası; zorunlu renklerde basılı kalp Highlight", () => {
  const i = CSS.indexOf("/* ---------- AX14 (A 7.4c, 9.1): geri bildirim grupları ----------");
  assert.ok(i > 0, "AX14 bölümü dosyanın sonunda");
  const B = CSS.slice(i);
  for (const r of [
    ".av-puan-satir{display:flex;flex-wrap:wrap;align-items:center;gap:var(--s1) var(--s2);min-width:0}",
    ".av-puan-yan{display:contents}",
    ".av-puan-yan>.av-begen-kap{padding-inline-start:var(--s2);border-inline-start:1px solid var(--line)}",
    ".btn.av-begen{inline-size:var(--dokunma);min-inline-size:var(--dokunma);min-height:var(--dokunma);padding:0;border-radius:var(--ck-r-full)}",
    ".av-turev-cubuk{display:grid;gap:var(--s2);align-items:start;margin-top:var(--s3)}",
    ".av-turev-sira{display:flex;flex-wrap:wrap;align-items:center;gap:var(--s2);min-width:0}",
    '.av-puan-yan .btn.av-begen[aria-pressed="true"]{border-color:transparent;box-shadow:none}',
    '@media (forced-colors:active){.av-begen[aria-pressed="true"],.av-puan-yan .btn.av-begen[aria-pressed="true"]{border-color:Highlight;color:Highlight}.av-puan-yan>.av-begen-kap{border-inline-start-color:CanvasText}}',
    ".av-puan-satir{container:av-puan-satir/inline-size}",
    "@container av-puan-satir (max-width:288px){.av-puan-yan>.av-begen-kap{border-inline-start:0;padding-inline-start:0}}",   // inceleme #2: dar satırda kalp alta iner, ayraç boşta kalmaz
  ]) assert.ok(B.includes(r), r);
  assert.ok(!/#[0-9a-f]{3,8}\b|\d+px(?!\))/i.test(B.replace(/\/\*[\s\S]*?\*\//g, "").replace(/1px solid/g, "")), "yalnız token");
  assert.ok(CSS.includes('.av-begen[aria-pressed="true"] .av-begen-ikon path{fill:currentColor}'), "basılıyken dolu kalp (biçim farkı)");
});
