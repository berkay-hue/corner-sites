// node --test src/smc-kutuphane-kt2ux7.test.mjs — Kütüphane kt2ux7 (29.12): önizleme penceresi. Yalnız istemci (varlik-sayfa.js f56, varlik.css f47).
// 1 UX-8 iskelet, CSS, sıra, kaydırma · 2 VE-8 sayfa sınırında Sonraki · 3 VE-3 hata nedeni, 404'te listeden düşme · ?v
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const KOD = oku("assets/varlik-sayfa.js").replace(/\/\*[\s\S]*?\*\//g, "");
const CSS = oku("assets/varlik.css").replace(/\/\*[\s\S]*?\*\//g, "");
const H = { tr: oku("kutuphane.html"), en: oku("en/library.html") };
const bekle = () => new Promise((r) => setImmediate(r));
const str = (x) => (x == null ? "" : String(x));

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  let j = src.indexOf("{", i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue } if (c === q) q = null; continue }
    if (c === "'" || c === '"' || c === "`") { q = c; continue }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + bas);
}

/* ---------- küçük DOM ---------- */
function dom() {
  const KOK = { cocuk: [], ust: null };
  const D = { aktif: null, KOK };
  function dugum(tag) {
    const o = { tagName: String(tag).toUpperCase(), cocuk: [], ust: null, ozn: {}, sinif: new Set(), _t: "", odak: 0, dinle: {},
      classList: { add: (...k) => k.forEach((x) => o.sinif.add(x)), remove: (...k) => k.forEach((x) => o.sinif.delete(x)), contains: (k) => o.sinif.has(k), toggle(k, on) { if (on) o.sinif.add(k); else o.sinif.delete(k); } },
      setAttribute(k, v) { o.ozn[k] = String(v); }, getAttribute(k) { return k in o.ozn ? o.ozn[k] : null; }, removeAttribute(k) { delete o.ozn[k]; }, hasAttribute(k) { return k in o.ozn; },
      appendChild(x) { if (x.ust) x.remove(); x.ust = o; o.cocuk.push(x); return x; },
      remove() { if (o.ust) { o.ust.cocuk = o.ust.cocuk.filter((c) => c !== o); o.ust = null; } },
      contains(x) { for (let y = x; y; y = y.ust) if (y === o) return true; return false; },
      focus() { D.aktif = o; o.odak++; },
      addEventListener(t, f) { (o.dinle[t] ||= []).push(f); }, tikla() { (o.dinle.click || []).forEach((f) => f({})); } };
    Object.defineProperty(o, "className", { get() { return [...o.sinif].join(" "); }, set(v) { o.sinif = new Set(String(v).split(/\s+/).filter(Boolean)); } });
    Object.defineProperty(o, "textContent", { get() { return o._t + o.cocuk.map((c) => c.textContent).join(""); }, set(v) { o.cocuk.forEach((c) => { c.ust = null; }); o.cocuk = []; o._t = String(v); } });
    Object.defineProperty(o, "hidden", { get() { return "hidden" in o.ozn; }, set(v) { if (v) o.ozn.hidden = ""; else delete o.ozn.hidden; } });
    Object.defineProperty(o, "isConnected", { get() { let y = o; while (y.ust) y = y.ust; return y === KOK; } });
    return o;
  }
  D.dugum = dugum;
  D.bagla = (x) => { x.ust = KOK; KOK.cocuk.push(x); return x; };
  D.el = (tag, cls, txt, ozn) => { const o = dugum(tag); if (cls) o.className = cls; if (txt != null) o.textContent = txt; if (ozn) for (const k of Object.keys(ozn)) o.setAttribute(k, ozn[k]); return o; };
  D.d = { get activeElement() { return D.aktif; } };
  return D;
}

const f = (...a) => a.map((x) => kes(KOD, "function " + x + "(")).join("\n");

/* ---------- 1 iskelet ve CSS ---------- */
test("1 iskelet TR/EN: tek kapatma (×), altta yalnız İndir + Düzenle, oklar medya sahnesinde, sıra ve not alanı", () => {
  for (const [dil, h] of Object.entries(H)) {
    const o = h.match(/<dialog[^>]*id="dlg-vk-oniz"[\s\S]*?<\/dialog>/)[0], i = o.indexOf('<div class="dlg-alt vk-oniz-alt">'), alt = o.slice(i, o.indexOf("</div>", i));
    assert.equal((o.match(/data-kapat/g) || []).length, 1, dil);
    assert.deepEqual([...alt.matchAll(/<button[^>]*id="([^"]+)"/g)].map((m) => m[1]), ["vk-oniz-indir", "vk-oniz-duz"], dil);
    const s = o.slice(o.indexOf('id="vk-oniz-sahne"'), i);
    for (const x of ["vk-oniz-govde", "vk-oniz-onceki", "vk-oniz-sonraki", "vk-oniz-not"]) assert.ok(s.includes(`id="${x}"`), dil + " " + x);
    assert.ok(/aria-describedby="vk-oniz-sira /.test(o)); assert.equal((o.match(/btn-ana/g) || []).length, 1); assert.ok(!/style=/.test(o));
  }
});
test("1 CSS: oklar 44 px bindirilmiş; ≤560 medya en çok 60dvh, alt satır sarmaz; dikey kaydırma ve iki parmak tarayıcının; geçiş animasyonu yok", () => {
  const g = CSS.match(/\.vk-oniz-gec\{[^}]*\}/)[0];
  assert.ok(/position:absolute/.test(g) && /44px|var\(--dokun/.test(g), g);
  assert.ok(/\.vk-oniz-sahne\{[^}]*touch-action:pan-y pinch-zoom/.test(CSS));
  assert.ok(CSS.includes("min(60dvh,40rem)")); assert.ok(/#dlg-vk-oniz \.dlg-alt\{[^}]*flex-wrap:nowrap/.test(CSS));
  for (const m of CSS.matchAll(/\.vk-oniz[\w-]*\{[^}]*\}/g)) assert.ok(!/animation|transition/.test(m[0]), m[0]);
});

/* ---------- 1 sıra ---------- */
function siraKur(S, n) {
  const l = Array.from({ length: n }, (_, i) => ({ id: i + 1 }));
  const c = vm.createContext({ str, Number, S: { ara: "", tur: "", ...S }, gorunen: () => l });
  vm.runInContext(f("onizSira") + ";this.s=onizSira", c); return c.s;
}
test("1 sıra: süzgeçsizde kota.adet, aramada/türde yüklenen sayı ve sonraki sayfa varsa '+', hepsi yüklüyse listedeki sayı", () => {
  const K = { kota: { adet: 70 } };
  assert.equal(siraKur({ ...K, sonraki: "x" }, 50)("3"), "3 / 70");
  assert.equal(siraKur({ ...K, sonraki: "x", ara: "ofis" }, 50)("3"), "3 / 50+");
  assert.equal(siraKur({ ...K, sonraki: "x", tur: "video" }, 50)("50"), "50 / 50+");
  assert.equal(siraKur({ ...K, sonraki: null, ara: "ofis" }, 12)("3"), "3 / 12");
  assert.equal(siraKur({ ...K, sonraki: null }, 70)("51"), "51 / 70");
  assert.equal(siraKur({ kota: null, sonraki: "x" }, 50)("3"), "3 / 50+", "kota gelmediyse uydurma toplam yok");
  assert.equal(siraKur({ ...K }, 3)("9"), "", "listede olmayan dosya");
});

/* ---------- 1 kaydırma ---------- */
function kayKur(olcek = 1) {
  const gec = [], c = vm.createContext({ Math, d: { fullscreenElement: null }, window: { visualViewport: { scale: olcek } }, onizGec: (y) => gec.push(y) });
  vm.runInContext("var kay=null;" + f("kayBas", "kayBit") + ";this.b=kayBas;this.e=kayBit", c);
  const video = { getBoundingClientRect: () => ({ bottom: 500, height: 400 }) };
  return { gec, c, at(x, y, { bas = [200, 200], vid = false, dugme = false, parmak = 1 } = {}) {
    const p = { clientX: bas[0], clientY: bas[1] };
    c.b({ touches: Array(parmak).fill(p), target: { closest: (q) => (q === "video" && vid ? video : q === "button" && dugme ? {} : null) } });
    c.e({ touches: [], changedTouches: [{ clientX: bas[0] + x, clientY: bas[1] + y }] });
    return gec.splice(0); } };
}
test("1 kaydırma: ≥48 px yatay → sonraki/önceki; kısa, çapraz ve dikey hareket geçmez", () => {
  const k = kayKur();
  assert.deepEqual(k.at(-48, 0), [1]); assert.deepEqual(k.at(48, 0), [-1]);
  assert.deepEqual(k.at(-47, 0), []); assert.deepEqual(k.at(-60, 50), []); assert.deepEqual(k.at(0, -200), []);
});
test("1 kaydırma: video denetim şeridinde, iki parmakta ve yakınlaştırılmış sayfada çalışmaz; videonun üstünde çalışır", () => {
  const k = kayKur();
  assert.deepEqual(k.at(-120, 0, { vid: true, bas: [200, 450] }), []); assert.deepEqual(k.at(-120, 0, { vid: true, bas: [200, 300] }), [1]);
  assert.deepEqual(k.at(-120, 0, { parmak: 2 }), []); assert.deepEqual(kayKur(2).at(-120, 0), []);
  /* inceleme: ‹ › düğmesinden başlayan parmak (düğme zaten geçirir) ve tam ekran video kaydırma sayılmaz */
  assert.deepEqual(k.at(-120, 0, { dugme: true }), []); k.c.d.fullscreenElement = {}; assert.deepEqual(k.at(-120, 0), []); k.c.d.fullscreenElement = null; assert.deepEqual(k.at(-120, 0), [1]);
  assert.equal((KOD.match(/onSahne\.addEventListener\('touch(start|end|cancel)',[^\n]*\{passive:true\}\)/g) || []).length, 3);
});

/* ---------- 2 sayfa sınırı ---------- */
function devamKur({ sayfalar, liste = ["1", "2"], en = false } = {}) {
  const D = dom(), t = { istek: 0, acilan: [], bildir: [], D };
  const c = vm.createContext({ str, L: (tr, e) => (en ? e : tr), DIL: en ? "en" : "tr", Promise, S: { sonraki: "s1", onizYok: null }, onId: "2", onGez: false,
    dOn: { open: true, close() { this.open = false; } }, ana: { hidden: false }, onSonraki: D.el("button"), onDuyuru: D.el("p"), onNot: D.el("p"), onSira: null, onYayin: null, onBas: D.el("h2"),
    a: { bildir: (m) => t.bildir.push(m) }, V: { metin: () => "GENEL" }, imlecEski: () => false, onizlenir: (v) => v.mime !== "pdf", gorunen: () => c.liste,
    bul: (id) => c.liste.find((v) => v.id === id), metaYaz: () => "META", gecAyarla: () => {}, onizBas: (v) => t.bas = v.id,
    onizAc: (id) => { c.onId = id; t.acilan.push(id); } });
  c.liste = liste.map((id) => ({ id }));
  c.yukleListe = (devam) => { assert.equal(devam, true); t.istek++; return new Promise((r, x) => { t.coz = () => { const s = sayfalar.shift();
    if (s.hata) { c.S.onizHata = s.hata; r(false); } else if (s.at) x(new Error("x")); else { c.liste.push(...s.oge); c.S.sonraki = s.son || null; r(true); } }; }); };
  vm.runInContext("var onBekNo=0;" + f("onizKomsu", "onizDaha", "onizNot", "onizGec", "devamBirak", "onizDevam") + ";this.g=onizGec;this.birak=devamBirak", c);
  t.c = c; return t;
}
test("2 VE-8: son dosyada Sonraki sayfayı getirir ve ilk yeni dosyaya geçer; çift basış tek istek; beklerken aria-busy", async () => {
  const t = devamKur({ sayfalar: [{ oge: [{ id: "3" }] }] });
  assert.equal(t.c.g(1), true); assert.equal(t.c.g(1), true); assert.equal(t.istek, 1);
  assert.equal(t.c.onSonraki.getAttribute("aria-busy"), "true"); assert.equal(t.c.onDuyuru.textContent, "Sıradaki dosyalar yükleniyor…");
  t.coz(); await bekle();
  assert.deepEqual(t.acilan, ["3"]); assert.equal(t.c.onSonraki.getAttribute("aria-busy"), null); assert.equal(t.c.S.onizBekler, false);
});
test("2 VE-8: hata → düğme geri gelir, neden pencerenin içinde, yeniden basınca yeni istek; beklenmeyen hatada genel metin", async () => {
  const t = devamKur({ sayfalar: [{ hata: "HATA" }, { at: 1 }, { oge: [{ id: "3" }] }] });
  t.c.g(1); t.coz(); await bekle();
  assert.equal(t.c.onNot.textContent, "HATA"); assert.equal(t.c.onNot.hidden, false); assert.equal(t.c.onDuyuru.textContent, "HATA");
  assert.equal(t.c.onSonraki.getAttribute("aria-busy"), null); assert.deepEqual(t.acilan, []);
  t.c.g(1); assert.equal(t.c.onNot.hidden, true, "yeni denemede eski neden kalkar"); t.coz(); await bekle(); assert.equal(t.c.onNot.textContent, "GENEL");
  t.c.g(1); t.coz(); await bekle(); assert.equal(t.istek, 3); assert.deepEqual(t.acilan, ["3"]);
});
test("2 VE-8: hep PDF gelen sayfa atlanır; hiç dosya kalmadıysa söylenir (TR/EN)", async () => {
  const t = devamKur({ sayfalar: [{ oge: [{ id: "3", mime: "pdf" }], son: "s2" }, { oge: [{ id: "4" }] }] });
  t.c.g(1); t.coz(); await bekle(); assert.equal(t.istek, 2); t.coz(); await bekle(); assert.deepEqual(t.acilan, ["4"]);
  for (const [en, m] of [[false, "Önizlenecek başka dosya yok."], [true, "No more files to preview."]]) {
    const u = devamKur({ en, sayfalar: [{ oge: [{ id: "3", mime: "pdf" }] }] }); u.c.g(1); u.coz(); await bekle(); assert.equal(u.c.onNot.textContent, m); assert.deepEqual(u.acilan, []); }
});
test("2 VE-8: yüklenirken kapanan ya da başka dosyaya geçilen önizleme ilerlemez; sayfa kalmadıysa Sonraki sessizce false", async () => {
  const t = devamKur({ sayfalar: [{ oge: [{ id: "3" }] }] }); t.c.g(1); t.c.dOn.open = false; t.coz(); await bekle(); assert.deepEqual(t.acilan, []); assert.deepEqual(t.bildir, []);
  const u = devamKur({ sayfalar: [{ oge: [{ id: "3" }] }] }); u.c.g(1); u.c.g(-1); u.coz(); await bekle(); assert.deepEqual(u.acilan, ["1"]); assert.equal(u.bas, "1", "sıra ve oklar tazelenir");
  const s = devamKur({ sayfalar: [] }); s.c.S.sonraki = null; assert.equal(s.c.g(1), false); assert.equal(s.istek, 0);
});

test("2 inceleme: beklerken kapanıp aynı dosya yeniden açılırsa eski yanıt ilerletmez; aria-busy kalkar, Sonraki yeniden basılabilir", async () => {
  assert.ok(KOD.includes("dOn.addEventListener('close',function(){devamBirak();medyaBirak();"));
  const t = devamKur({ sayfalar: [{ oge: [{ id: "3" }] }] }); t.c.g(1); t.c.dOn.open = false; t.c.birak();
  assert.equal(t.c.onSonraki.getAttribute("aria-busy"), null); assert.equal(t.c.S.onizBekler, false);
  t.c.dOn.open = true; t.coz(); await bekle(); assert.deepEqual(t.acilan, []); assert.equal(t.bas, "2", "sıra ve oklar tazelenir"); assert.equal(t.c.onNot.textContent, "");
  /* yeniden açılınca yeni basış: eski yanıt yeni beklemeyi bitirmez */
  const u = devamKur({ sayfalar: [{ hata: "ESKİ" }, { oge: [{ id: "3" }] }] }); u.c.g(1); const eski = u.coz; u.c.birak(); u.c.g(1); const yeni = u.coz; assert.equal(u.istek, 2);
  eski(); await bekle(); assert.equal(u.c.S.onizBekler, true); assert.equal(u.c.onSonraki.getAttribute("aria-busy"), "true"); assert.equal(u.c.onNot.textContent, "");
  yeni(); await bekle(); assert.deepEqual(u.acilan, ["3"]);
  /* kapalıyken beklenmeyen hata sayfada bildirilir; ana görünüm kapandıysa (kilit) yeniden açılan önizleme de kapanır */
  const h = devamKur({ sayfalar: [{ at: 1 }] }); h.c.g(1); h.c.dOn.open = false; h.c.birak(); h.coz(); await bekle(); assert.deepEqual(h.bildir, ["GENEL"]);
  const k = devamKur({ sayfalar: [{ oge: [] }] }); k.c.g(1); k.c.birak(); k.c.ana.hidden = true; k.coz(); await bekle(); assert.equal(k.c.dOn.open, false);
});
test("2 inceleme: ‹ › grubu gizlenirken odak içindeyse başlığa geçer, dışarıdaysa taşınmaz", () => {
  for (const ic of [true, false]) {
    const D = dom(), g = D.el("div"), b = D.el("button"), bas = D.el("h2"), dis = D.el("button"); g.appendChild(b); (ic ? b : dis).focus();
    const c = vm.createContext({ str, L: (tr) => tr, DIL: "tr", d: D.d, window: {}, onBas: bas, onMeta: D.el("p"), onYayin: null, onSira: null, onGezK: g, onOnceki: null, onSonraki: b, onizSira: () => "", onizKomsu: () => null, onizDaha: () => false, metaYaz: () => "", gecAyarla() {} });
    vm.runInContext(f("onizBas") + ";this.b=onizBas", c); c.b({ id: "1", ad: "a" });
    assert.equal(g.hidden, true); assert.equal(D.aktif, ic ? bas : dis);
  }
});

/* ---------- 3 hata nedeni ---------- */
function hataKur({ blob = () => Promise.reject(new Error("durum")), imza }) {
  const D = dom(), t = { imza: 0, oturum: 0, dustu: [], bildir: [], tik: 0, D };
  const govde = D.bagla(D.el("div")), c = vm.createContext({ str, L: (tr) => tr, DIL: "tr", d: D.d, el: D.el, Object, Math, Number, isFinite, String, Promise,
    $: (s, k) => (k.cocuk || []).find((x) => x.sinif.has(s.slice(1))) || null, ekle: (p, ...x) => { x.forEach((y) => y && p.appendChild(y)); return p; }, onGovde: govde, onBas: D.bagla(D.el("h2")), onDuyuru: D.el("p"), onNot: D.el("p"), onSira: D.el("span"),
    onIndir: D.bagla(D.el("button")), onDuz: D.bagla(D.el("button")), dOn: { open: true }, medyaBirak() { govde.textContent = ""; }, dosyaYok: (id, sessiz) => { t.dustu.push(id); t.sessiz = sessiz; }, videoKoru() {}, onId: "7", onYukNo: 0,
    a: { genelHata: () => t.oturum++, bildir: (m) => t.bildir.push(m), mesgul: () => () => {} }, tikla: () => t.tik++, bul: () => G,
    V: { blobUrl: blob, imza: () => { throw new Error("önbellekteki imza sorulmaz"); }, imzaYenile: (id) => { t.imza++; return imza(id); }, hataMesaj: (j) => "HATA:" + j._s, metin: (k) => "METIN:" + k } });
  vm.runInContext(f("onizNot", "medyaGizle", "gorselNeden", "onizYok", "onizYukle", "indirHata") + ";this.y=onizYukle;this.ih=indirHata;this.gn=gorselNeden", c);
  t.c = c; t.govde = govde; t.dugme = () => { const r = []; (function g(x) { if (x.tagName === "BUTTON") r.push(x); x.cocuk.forEach(g); })(govde); return r; };
  return t;
}
const G = { id: "7", tur: "gorsel", mime: "image/png", ad: "Kapak.png", en: 10, boy: 10, durum: "hazir" };
const YOK = "Bu dosya artık kütüphanende yok, listeden çıkardık.";
const red = (s) => () => Promise.reject({ _s: s });
test("3 VE-3: görsel 404 → bir kez imza, neden yazılır, Yeniden dene yok, İndir/Düzenle kapanır, kart düşer", async () => {
  const t = hataKur({ imza: red(404) }); t.c.onIndir.focus(); t.c.y(G); await bekle();
  assert.equal(t.imza, 1); assert.equal(t.govde.textContent, YOK); assert.equal(t.dugme().length, 0); assert.deepEqual(t.dustu, ["7"]); assert.equal(t.sessiz, true, "neden pencerede: arkada toast yok");
  const m = t.govde.cocuk[0]; assert.equal(m.tagName, "IMG"); assert.ok(m.sinif.has("vk-oniz__medya--bekle") && m.getAttribute("width") === "10", "gizli medya yer tutar: pencere küçülmez");
  assert.equal(t.c.onIndir.disabled, true); assert.equal(t.c.onDuz.disabled, true); assert.equal(t.D.aktif, t.c.onBas, "odak kapanan düğmede kalmaz"); assert.equal(t.c.onDuyuru.textContent, YOK);
});
test("3 VE-3: 500 ya da imza sorunsuz → bugünkü metin ve Yeniden dene; 401 → oturum yolu; kart kalır", async () => {
  for (const imza of [red(500), () => Promise.resolve({ url: "x" })]) {
    const t = hataKur({ imza }); t.c.y(G); await bekle();
    assert.equal(t.imza, 1); assert.equal(t.dugme().length, 1); assert.ok(!t.govde.textContent.includes("HATA:")); assert.deepEqual(t.dustu, []); assert.equal(t.oturum, 0); }
  const t = hataKur({ imza: red(401) }); t.c.y(G); await bekle(); assert.equal(t.oturum, 1); assert.deepEqual(t.dustu, []);
});
test("3 VE-3: indirme — 404 pencerede neden, dışarıda yalnız düşme; 500 içeride not, dışarıda bildirim; 401 oturum", () => {
  const t = hataKur({ imza: red(404) }); t.c.ih("7", { _s: 404 }); assert.equal(t.govde.textContent, YOK); assert.deepEqual(t.dustu, ["7"]);
  const u = hataKur({ imza: red(500) }); u.c.ih("7", null); assert.equal(u.c.onNot.textContent, "METIN:genel"); assert.deepEqual(u.bildir, []);
  u.c.dOn.open = false; u.c.ih("7", null); assert.deepEqual(u.bildir, ["METIN:genel"]); u.c.ih("7", { _s: 404 }); assert.deepEqual(u.dustu, ["7"]); assert.ok(!u.sessiz, "pencere dışında toast"); u.c.ih("7", { _s: 401 }); assert.equal(u.oturum, 1);
  assert.ok(/gorselNeden\(id\)\.then\(function\(j\)\{bit\(\);indirHata\(id,j\)\}\)/.test(kes(KOD, "function indir(")));
});

test("3 inceleme: Yeniden dene ve İndir, önceki denemenin notunu kaldırır (pencere dışındaki indirme nota dokunmaz)", () => {
  const t = hataKur({ blob: () => new Promise(() => {}), imza: red(500) }); t.c.ih("7", null); assert.equal(t.c.onNot.hidden, false);
  t.c.y(G); assert.equal(t.c.onNot.textContent, ""); assert.equal(t.c.onNot.hidden, true);
  assert.ok(kes(KOD, "function indir(").includes("if(dOn&&dOn.open&&onId===id)onizNot('');"));
});
test("3 VE-3: dosyaYok kartı düşürür, kotayı tazeler, toast verir; önceki/sonraki saklanan komşuyla sürer; odak yandaki karta", () => {
  const t = { cikan: [], kota: 0, toast: [], odak: [] }, kart = (id) => ({ id, sinif: [], classList: { add(s) { this.k.sinif.push(s); } }, getAttribute() { return this.id; }, removeAttribute() { this.id = null; }, contains: (x) => x === "ic" + id });
  const k = ["1", "2", "3"].map(kart); k.forEach((x, i) => { x.nextElementSibling = k[i + 1] || null; x.previousElementSibling = k[i - 1] || null; x.classList.k = x; });
  const c = vm.createContext({ str, S: { get ogeler() { return c.l; } }, L: (tr) => tr, d: { activeElement: "ic2" }, bul: (id) => c.l.find((v) => v.id === id), kartBul: (id) => k[id - 1], onizlenir: () => true, gorunen: () => c.l,
    ogeCikar: (ids) => { t.cikan.push(...ids); c.l = c.l.filter((v) => !ids.includes(v.id)); }, kotaTazele: () => t.kota++, CK: { toast: (o) => t.toast.push(o) }, a: {},
    kartHedef: (id) => (id ? { focus: () => t.odak.push(id) } : null), odakYedek: () => t.odak.push("yedek") });
  c.l = ["1", "2", "3"].map((id) => ({ id, ad: "Dosya " + id }));
  vm.runInContext(f("onizKomsu", "dosyaYok") + ";this.y=dosyaYok;this.k=onizKomsu", c);
  c.y("2");
  assert.deepEqual(t.cikan, ["2"]); assert.equal(t.kota, 1); assert.equal(t.toast.length, 1); assert.equal(t.toast[0].tur, "hata"); assert.ok(t.toast[0].metin.includes("Dosya 2")); assert.deepEqual(t.odak, ["3"]);
  assert.equal(c.k("2", -1), "1"); assert.equal(c.k("2", 1), "3");
  c.y("2"); assert.equal(t.toast.length, 1, "ikinci kez düşmez");
  c.d.activeElement = "ic3"; c.y("3", true); assert.deepEqual(t.cikan, ["2", "3"]); assert.equal(t.kota, 2); assert.equal(t.toast.length, 1, "sessiz: toast yok"); assert.deepEqual(t.odak, ["3"], "sessiz: odak pencerede kalır");
  /* kt2ux8: sessizde kart yerini görünmez tutar, id'siz olduğu için komşu sayılmaz */
  assert.deepEqual(k[2].sinif, ["vk-kart--yok"]); assert.equal(k[2].id, null); assert.equal(k[2].inert, true); assert.deepEqual(k[1].sinif, []);
  c.y("1", true); assert.equal(c.S.onizYok.kart, "2");
});

test("?v: varlik-sayfa f57, varlik.css f47 (TR/EN), aivideo-klip-arayuz f46 + VCSS f47 (AI Video TR/EN)", () => {
  for (const h of Object.values(H)) { assert.ok(h.includes("/assets/varlik-sayfa.js?v=f58")); assert.ok(h.includes("/assets/varlik.css?v=f51")); }
  assert.ok(oku("assets/varlik-sayfa.js").startsWith("/* varlik-sayfa.js?v=f58")); assert.ok(oku("assets/aivideo-klip-arayuz.js").includes("/assets/varlik.css?v=f51"));
  for (const p of ["ai-video.html", "en/ai-video.html"]) assert.ok(oku(p).includes("/assets/aivideo-klip-arayuz.js?v=f51"));
});
