// node --test src/studyo-gk2ux5.test.mjs — Görsel ve karusel gk2ux5: İndir menüsü ve indirme hatasından çıkış [ortak: studyo-kurgu.js + studyo-kurgu-ek.js + kurgu-degis.js]
// 1) menü iki satırlı (ad + ne indiği), üç ayrı simge; slayt değişince tazelenir; Video menüsü aynı. 2) hazırlanırken not satırının yeri sabit, düğme etiketi aynı.
// 3) yeni aktarma başlarken önceki bildirim kapanır. 4) hata kutusunda başka biçime tek tık. 5) kırpma notu ck-uyari + gözden geçir. 6) bilgi satırı kısa. 7) ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const oku = (p) => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const KE = oku("assets/studyo-kurgu-ek.js"), KD = oku("assets/kurgu-degis.js"), KU = oku("assets/studyo-kurgu.js"), GC = oku("assets/studyo-gorsel.css"), KC = oku("assets/studyo-kurgu.css");
const BOLUM = GC.slice(GC.indexOf("8) gk2ux5"), GC.indexOf("/* ---- 10) dalga2a"));
const TR = (a) => a, EN = (a, b) => b;
/* işlev kaynağı: tek satırlıksa o satır, değilse satır başı "}"e kadar */
const fn = (S, ad) => { const i = S.indexOf("\nfunction " + ad + "(") + 1; assert.ok(i > 0, ad); const e = S.indexOf("\n", i); return /[}]$/.test(S.slice(i, e)) && !/^ /.test(S.slice(e + 1, e + 2)) ? S.slice(i, e) : S.slice(i, S.indexOf("\n}", i) + 2); };

class E {
  constructor(tag, doc, cls) { this.tagName = String(tag).toUpperCase(); this.doc = doc; this.className = cls || ""; this.cocuk = []; this.attrs = {}; this.hidden = false; this.parentNode = null; this.dinle = {}; this._t = ""; this.id = ""; }
  get textContent() { return this._t + this.cocuk.map((c) => c.textContent).join(""); }
  set textContent(v) { this._t = String(v == null ? "" : v); this.cocuk = []; }
  get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return x === this.doc.body; }
  get classList() { const e = this; return { add: (...c) => { for (const k of c) if (!e.var_(k)) e.className = (e.className + " " + k).trim(); }, remove: (...c) => { e.className = e.className.split(/\s+/).filter((x) => !c.includes(x)).join(" "); }, toggle: (k, v) => { if (v === undefined ? !e.var_(k) : v) e.classList.add(k); else e.classList.remove(k); }, contains: (k) => e.var_(k) }; }
  var_(k) { return this.className.split(/\s+/).includes(k); }
  appendChild(c) { c.parentNode = this; this.cocuk.push(c); return c; }
  insertBefore(c, r) { c.parentNode = this; this.cocuk.splice(r ? this.cocuk.indexOf(r) : this.cocuk.length, 0, c); return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; } hasAttribute(k) { return k in this.attrs; } removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); } click() { (this.dinle.click || []).forEach((f) => f({ target: this })); }
  focus() { this.doc.activeElement = this; } contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; }
  closest(s) { let x = this; while (x) { if (x.var_(s.replace(/^\./, ""))) return x; x = x.parentNode; } return null; }
  hepsi() { return this.cocuk.flatMap((c) => [c, ...c.hepsi()]); }
  querySelectorAll(s) { return this.hepsi().filter((e) => e.var_(s.replace(/^\./, ""))); } querySelector(s) { return this.querySelectorAll(s)[0] || null; }
}
const arac = (doc) => ({
  el: (t, c, m) => { const e = new E(t, doc, c); if (m != null) e.textContent = m; return e; },
  ikon: (ad, c) => { const s = new E("svg", doc, c || "ikon"); s.ad = ad; return s; },
  dugme: (c, ik, m, ad) => { const b = new E("button", doc, "btn " + c); if (ik) b.appendChild(new E("svg", doc)).ad = ik; if (m) b.appendChild(new E("span", doc)).textContent = m; if (ad) b.setAttribute("aria-label", ad); return b; }
});
const belge = () => { const d = { activeElement: null }; d.body = new E("body", d); d.createElement = (t) => new E(t, d); d.createElementNS = (n, t) => new E(t, d); d.createTextNode = (t) => { const x = new E("#text", d); x._t = String(t); return x; }; return d; };

/* KE + KD'nin aktarma işlevleri birlikte: gerçek düğmeler, sahte motor */
function kur({ vid = false, en = false, n = 7, tek = false, M = {} } = {}) {
  const doc = belge(), T = en ? EN : TR, K = { aktar: [], durum: [], acik: [], cok: 0, indir: [] };
  const goster = (m) => { const t = { m, kapat() { K.acik = K.acik.filter((x) => x !== t); } }; K.acik.push(t); K.cok = Math.max(K.cok, K.acik.length); return t; };
  let kabuk = null; const toast = (m) => { if (kabuk) kabuk.kapat(); kabuk = m ? goster(m) : null; };
  const window = { addEventListener() {}, Studyo: {}, ck: { baslat() {}, toast: (o) => goster(o.metin) } };
  const st = { mesgul: false, slayt: 0, tek, oynat: null, t: { aspect: "4:5" }, sahneler: Array.from({ length: n }, () => ({})) };
  const eylem = doc.body.appendChild(new E("div", doc, "kr-eylem"));
  const pasif = (b, x) => { if (b) x ? b.setAttribute("aria-disabled", "true") : b.removeAttribute("aria-disabled"); };
  const ctx = { T, EN: en, VID: vid, MOD: vid ? "video" : "gorsel", d: doc, st, ...arac(doc), pasif, pasifMi: (b) => b.getAttribute("aria-disabled") === "true", dby() {}, nedenP() {}, tekMi: () => tek,
    S: { toast, durum: (m) => K.durum.push(m), kopyala() {} }, M: { videoFormat: () => (vid ? { ext: "mp4" } : null), ...M }, R: { eylem, liste: new E("ol", doc), ekle: new E("button", doc) },
    aktar: (f) => { K.aktar.push(f); kd[f](); }, listeKur() {}, guncelle() {}, oynatYaz() {}, slaytGit() {}, sahneyeGit() {}, tekil: (i) => i + 1 + ". slayt", kaynakMetni: () => "", vidBirak() {}, varlikBirak() {}, stokVar: () => true, denemeDurum: () => "", MESGUL_NEDEN: "", kutDurum: () => false, marka: {}, $: () => null };
  vm.runInNewContext(KE, { window, document: doc, MutationObserver: class { observe() {} disconnect() {} }, URL: { revokeObjectURL() {} }, Promise, setTimeout, clearTimeout });
  const api = ctx.KE = window.Studyo.kurguEk(ctx);
  const kd = vm.createContext({ ctx, VID: vid, EN: en, T, S: ctx.S, Promise, tekMi: () => !!st.tek, proje: () => ({ aspect: "4:5" }), slug: () => "x", iki: (i) => String(i).padStart(2, "0"), bekle: () => null, indir: (b, ad) => { if (b && b.patla) throw Error("indir"); K.indir.push(ad); }, pngKod: () => "png_fail", pdfHata: () => Error("pdf"), pdfSlayt: () => ({}), pdfYap: () => ({ size: 2048 }),
    sahneNo: () => 0, aktarNot: api.aktarNot, aktarHata: api.aktarHata, bildir: api.bildir, bildirKapat: api.bildirKapat, mesgul: api.mesgul });
  vm.runInContext(["bizimTek", "pngYolu", "pdfYolu", "slaytYolu", "pngAktar", "hepsiAktar", "pdfAktar"].map((a) => fn(KD, a)).join("\n"), kd);
  const g = eylem.appendChild(api.indirKur()), durum = doc.body.appendChild(api.aktarKur());
  return { api, ctx, st, doc, K, kd, g, durum, R: ctx.R, oge: () => g.querySelectorAll("ck-acilir__oge"), baska: () => durum.querySelector("kr-aktar-baska"), yeniden: () => durum.querySelector("kr-aktar-yeniden") };
}
const bekle = () => new Promise((r) => setTimeout(r, 20));
const satir = (x) => [x.querySelector("kr-indir-oad").textContent, x.querySelector("kr-indir-alt").textContent, x.cocuk[0].ad];
const MOTOR = { aspects: { "4:5": [1080, 1350] }, drawSlide() {} };

/* ---------- 1) menü ---------- */
test("1a) karusel menüsü: üç satır, her birinde ad + ne indiği; simgeler farklı ve ikon sözlüğünde var; TR + EN", () => {
  const o = kur();
  assert.deepEqual(o.oge().map(satir), [["PDF", "tek dosya, LinkedIn belgesi için", "belge"], ["Tüm slaytlar (PNG)", "7 dosya, Instagram için", "resimler"], ["Bu slayt (PNG)", "1. slayt", "resim"]]);
  assert.deepEqual(kur({ en: true }).oge().map(satir).map((x) => x.slice(0, 2)), [["PDF", "one file, for a LinkedIn document"], ["All slides (PNG)", "7 files, for Instagram"], ["This slide (PNG)", "slide 1"]]);
  for (const ad of ["belge", "resimler", "resim"]) assert.match(KU, new RegExp("\\n  " + ad + ":'M"), ad + " çizimi var");
  o.oge()[0].click(); assert.deepEqual(o.K.aktar, ["pdfAktar"], "menüdeki PDF de PDF indirir");
});
test("1b) ana tık PDF kalır ve işin düğmesi ana parçadır; menü satırı mesgulde birlikte pasifleşir", () => {
  const o = kur(); assert.equal(o.R.pdfB, o.R.indirB); assert.ok(o.R.indirB.var_("btn-ana")); assert.equal(o.R.anaOge, o.oge()[0]);
  const once = o.R.indirB.textContent; o.api.mesgul(true);
  for (const x of o.oge()) assert.equal(x.getAttribute("aria-disabled"), "true"); assert.equal(o.R.indirB.textContent, once, "düğme etiketi hazırlanırken değişmez");
  o.api.mesgul(false); for (const x of o.oge()) assert.equal(x.getAttribute("aria-disabled"), null);
});
test("1c) ekrandaki slayt ve slayt sayısı değişince ikinci satır tazelenir", () => {
  const o = kur(); o.st.slayt = 2; o.api.ogeYaz(); assert.equal(satir(o.oge()[2])[1], "3. slayt");
  o.st.sahneler.pop(); o.api.indirYaz(); assert.equal(satir(o.oge()[1])[1], "6 dosya, Instagram için");
  assert.ok(fn(KU, "slaytGit").includes("if(KE.ogeYaz)KE.ogeYaz()"), "slaytGit tazeler");
});
test("1d) tek görselde yalnız PNG ve PDF", () => {
  const o = kur({ tek: true, n: 1 }); assert.deepEqual(o.oge().map(satir), [["PNG", "tek görsel", "resim"], ["PDF", "tek sayfa", "belge"]]);
  assert.deepEqual(kur({ tek: true, n: 1, en: true }).oge().map(satir).map((x) => x.slice(0, 2)), [["PNG", "single image"], ["PDF", "one page"]]);
});
test("1f) tek slayda inmiş karusel: 'Tüm slaytlar' satırı gizli, slayt eklenince geri gelir; PDF bildirimi sayfa saymaz ('1 pages' yok)", async () => {
  for (const en of [false, true]) {
    const o = kur({ en, n: 2, M: MOTOR }), gor = () => [...o.R.ogeler].filter((x) => !x.li.hidden).map((x) => x.id); assert.deepEqual(gor(), ["pdf", "hepsi", "tek"]);
    const s = o.st.sahneler.pop(); o.api.indirYaz(1); assert.deepEqual(gor(), ["pdf", "tek"]);
    o.kd.pdfAktar(); await bekle(); assert.deepEqual(o.K.acik.map((x) => x.m), [en ? "PDF download started (2 KB)." : "PDF indirmesi başladı (2 KB)."]);
    o.st.sahneler.push(s); o.api.indirYaz(2); assert.deepEqual(gor(), ["pdf", "hepsi", "tek"]);
  }
});
test("1e) Video menüsü aynı: tek satırlı 'Bu kare (PNG)', ikinci satır ve ek düğme yok", () => {
  const o = kur({ vid: true }); assert.deepEqual(o.oge().map((x) => x.textContent), ["Bu kare (PNG)"]);
  assert.equal(o.g.querySelectorAll("kr-indir-alt").length, 0); assert.equal(o.baska(), null); assert.equal(o.R.ogeler, null); assert.equal(o.R.anaOge, null); o.api.ogeYaz();
});

/* ---------- 2) yer ---------- */
test("2) hazırlanırken not satırının yeri ayrılı (dalga3c: ölçü satırı kalktı): kutu dolgusu ve en az yüksekliği yok, gizlenen metin ekran okuyucuda kalır; yalnız Görsel", () => {
  assert.match(BOLUM, /body\[data-studyo=gorsel\] \.kr-aktar-durum>\.kr-aktar-not\{min-height:0;padding:0;border:0;/);
  assert.match(BOLUM, /\.kr-aktar-durum\{position:relative;min-height:var\(--ck-lh-12\)\}[\s\S]*:has\(>\.kr-aktar-not:not\(:empty\)\)>\.st-neden\{/); assert.ok(BOLUM.includes("clip-path:inset(50%)"));
  for (const s of BOLUM.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").slice(1).filter((x) => /\{/.test(x))) assert.ok(s.startsWith("body[data-studyo=gorsel] "), s);
  assert.ok(!KC.includes("gk2ux5"), "Video'nun CSS'i değişmez");
});

/* ---------- 3) bildirim ---------- */
test("3) yeni aktarma başlarken önceki bildirim kapanır; aynı anda en çok bir bildirim; Video'da dokunulmaz", async () => {
  const o = kur({ M: { ...MOTOR, exportPng: () => Promise.resolve({}), exportAllPng: () => Promise.resolve([{}, {}]) } });
  for (const f of ["pdfAktar", "hepsiAktar", "pngAktar", "pdfAktar"]) { o.kd[f](); assert.deepEqual(o.K.acik, [], f + " başlarken eski bildirim kalmaz"); await bekle(); assert.equal(o.K.acik.length, 1, f); }
  assert.equal(o.K.cok, 1);
  o.ctx.M.exportAllPng = () => Promise.reject(Error("x")); o.kd.hepsiAktar(); await bekle(); assert.deepEqual(o.K.acik, [], "hata kutusunun yanında eski başarı yok");
  const v = kur({ vid: true }); v.ctx.S.toast("Sahne silindi"); v.api.bildirKapat(); assert.equal(v.K.acik.length, 1);
});

/* ---------- 4) hata çıkışı ---------- */
test("4a) PDF olmadı → 'PNG olarak indir' tek tıkla bütün slaytları indirir; kutu kapanır, odak İndir'e döner", async () => {
  for (const en of [false, true]) {
    const o = kur({ en, n: 2, M: { ...MOTOR, exportAllPng: () => Promise.resolve([{}, {}]) } }); o.kd.pdfSlayt = () => { throw Error("x"); };
    o.kd.pdfAktar(); await bekle();
    assert.equal(o.durum.querySelector("ck-durum__kod").textContent, (en ? "Code" : "Kod") + ": pdf_hata"); assert.equal(o.baska().hidden, false); assert.equal(o.baska().textContent, en ? "Download as PNG" : "PNG olarak indir");
    assert.equal(o.yeniden().hidden, false, "Yeniden dene yerinde"); o.baska().focus(); o.baska().click(); assert.equal(o.doc.activeElement, o.R.indirB); await bekle();
    assert.deepEqual(o.K.indir, ["smc-x-01.png", "smc-x-02.png"]); assert.equal(o.baska().closest("ck-uyari").hidden, true);
  }
});
test("4b) toplu PNG olmadı → 'Yalnız bu slaytı indir' ekrandaki slaytı indirir; o da olmazsa PDF önerilir", async () => {
  for (const en of [false, true]) {
    const o = kur({ en, M: { ...MOTOR, exportAllPng: () => Promise.reject(Error("x")), exportPng: () => Promise.resolve({}) } }); o.st.slayt = 2; o.kd.hepsiAktar(); await bekle();
    assert.equal(o.baska().textContent, en ? "Download only this slide" : "Yalnız bu slaytı indir"); o.baska().click(); await bekle(); assert.deepEqual(o.K.indir, ["smc-x-03.png"]);
    o.ctx.M.exportPng = () => Promise.reject(Error("x")); o.kd.pngAktar(); await bekle(); assert.equal(o.baska().textContent, en ? "Download as PDF" : "PDF olarak indir");
    o.baska().click(); await bekle(); assert.equal(o.K.indir.at(-1), "smc-x.pdf");
  }
});
test("4c) tarayıcı indirmeyi başlatmazsa da çıkış var; tek görselde PNG ↔ PDF", async () => {
  const o = kur({ M: { ...MOTOR, exportAllPng: () => Promise.resolve([{}, { patla: 1 }]) } }); o.kd.hepsiAktar(); await bekle(); assert.equal(o.durum.querySelector("ck-durum__kod").textContent, "Kod: indir_hata"); assert.equal(o.baska().textContent, "Yalnız bu slaytı indir");
  const t = kur({ tek: true, n: 1, M: { ...MOTOR, exportPng: () => Promise.reject(Error("x")) } }); t.kd.pngAktar(); await bekle(); assert.equal(t.baska().textContent, "PDF olarak indir");
  t.kd.pdfSlayt = () => { throw Error("x"); }; t.kd.pdfAktar(); await bekle(); assert.equal(t.baska().textContent, "PNG olarak indir");
  t.ctx.M.exportPng = () => Promise.resolve({}); t.baska().click(); await bekle(); assert.deepEqual(t.K.indir, ["smc-x.png"]);
});
test("4d) ikinci yolu olmayan hata ek düğmeyi göstermez", () => {
  const o = kur(); o.api.aktarHata("a", "", "k", () => {}, o.R.pdfB, { ad: "x", fn() {} }); assert.equal(o.baska().hidden, false); o.api.aktarHata("a", "", "k", () => {}, o.R.pdfB); assert.equal(o.baska().hidden, true);
});

/* ---------- 5) kırpma notu ---------- */
test("5) kırpma notu kit bilgi kutusu + tek eylem; ilk görselli slaytın penceresini açar; oran seçimine yalnız metin bağlanır; duyuru yerinde", () => {
  const k = (sahneler, en) => { const doc = belge(), g = { ...arac(doc), VID: false, MOD: "gorsel", T: en ? EN : TR, R: { oranSel: null }, dby() {}, vidKirpilir: () => false, st: { sahneler, ilkOran: "4:5", t: { aspect: "9:16" } }, ac: [], degisAc(i, b) { g.ac.push([i, b]); } };
    vm.runInNewContext(["kirpGozden", "kirpSoz", "kirpNotKur", "kirpNot", "oranDuyuru"].map((a) => fn(KU, a)).join("\n") + "\nkirpNotKur();kirpNot();", g); return g; };
  const yazi = (g) => [g.R.kirpMetin.textContent, g.R.kirpNot.querySelector("kr-kirp-gozden").textContent, g.oranDuyuru("9:16")];
  const g = k([{}, { gorsel: {} }, { gorsel: {} }]), n = g.R.kirpNot, b = n.querySelector("kr-kirp-gozden");
  assert.ok(n.var_("ck-uyari")); assert.equal(n.cocuk[0].ad, "bilgi"); assert.match(KU, /\n  bilgi:'M/); assert.ok(g.R.kirpMetin.var_("ck-uyari__metin")); assert.ok(!g.R.kirpMetin.contains(b));
  assert.equal(b.textContent, "Fotoğrafları gözden geçir"); assert.ok(b.var_("btn-cizgi") && !b.var_("btn-ana")); b.click(); assert.deepEqual(g.ac, [[1, b]]);
  /* tekil/çoğul fotoğraf sayısından: yedi slaytlı karuselde de tek fotoğraf olabilir; fotoğraf kaldırılınca metin, düğme ve duyuru birlikte değişir */
  g.st.sahneler[2] = {}; g.kirpNot(); assert.deepEqual(yazi(g), ["Oran değişti, fotoğraf kırpıldı.", "Fotoğrafı gözden geçir", "Oran: 9:16. Fotoğraf kırpılır."]);
  g.st.sahneler[2] = { bekleyen: 1 }; g.kirpNot(); assert.equal(yazi(g)[2], "Oran: 9:16. Fotoğraflar kırpılır.");
  assert.deepEqual(yazi(k([{ bekleyen: 1 }], true)), ["Aspect ratio changed; the photo was cropped.", "Review photo", "Aspect ratio: 9:16. The photo is cropped."]);
  assert.deepEqual(yazi(k([{ gorsel: {} }, { gorsel: {} }], true)), ["Aspect ratio changed; photos were cropped.", "Review photos", "Aspect ratio: 9:16. Photos are cropped."]);
  assert.ok(fn(KU, "kirpNot").includes("dby(R.oranSel,(R.kirpMetin||R.kirpNot).id,!R.kirpNot.hidden);"));
});

test("5b) 'Görseli değiştir' kapanınca odak görünür bir düğmeye döner: açan düğme gizlenmişse satırın düğmesi, o da yoksa üstteki düğme", () => {
  const i = KD.indexOf("  function kapandi(){"), src = KD.slice(i, KD.indexOf("\n  }", i) + 4);
  const dene = (acan, satirda) => { const odak = [], b = (ad, gor) => ({ ad, isConnected: true, getClientRects: () => (gor ? [1] : []), focus() { odak.push(ad); } });
    const g = { clearTimeout() {}, d: { documentElement: { classList: { remove() {} } } }, x: { i: 1, acan: b("acan", acan) }, ctx: { R: { degisB: b("ust", true), liste: { querySelector: () => ({ querySelector: () => (satirda == null ? null : b("satir", satirda)) }) } } } };
    vm.runInNewContext(src + "\nkapandi();", g); return odak; };
  assert.deepEqual(dene(true, true), ["acan"]); assert.deepEqual(dene(false, true), ["satir"]); assert.deepEqual(dene(false, false), ["ust"]); assert.deepEqual(dene(false, null), ["ust"]);
});

/* ---------- 6) bilgi satırı ---------- */
test("6) alttaki bilgi satırı Görsel'de yok (dalga3c: ölçü önizlemenin üstünde); PDF alt başlığı (karar 6) aynı", () => {
  const y = (tek) => { const g = { VID: false, T: TR, EN: false, R: { aktarBilgi: {} }, st: { tek, t: { aspect: "4:5" }, sahneler: [{}, {}] }, M: MOTOR, KE: {}, oranYaz() {}, tekMi: () => tek }; vm.runInNewContext(fn(KU, "aktarBilgiYaz") + "\naktarBilgiYaz();", g); return g.R.aktarBilgi.textContent; };
  assert.equal(y(false), ""); assert.equal(y(true), ""); assert.ok(!KU.includes("İndir’in yanındaki menüde"));
  assert.equal(kur().R.indirB.textContent, "İndirPDF"); assert.equal(kur().R.indirB.getAttribute("aria-label"), "İndir, tüm slaytlar: PDF, 7 sayfa");
});

/* ---------- 7) sürüm ---------- */
test("7) ?v: KU f82, KE f40 dört sayfada; GC f43 Görsel'de; tembel kurgu-degis f24", () => {
  for (const p of ["video.html", "gorsel.html", "en/video.html", "en/visual.html"]) for (const a of ["studyo-kurgu.js?v=f105", "studyo-kurgu-ek.js?v=f52"]) assert.ok(oku(p).includes("/assets/" + a), p + " " + a);
  for (const p of ["gorsel.html", "en/visual.html"]) assert.ok(oku(p).includes("/assets/studyo-gorsel.css?v=f61"), p);
  assert.ok(KU.includes("var MV={'kurgu-degis.js':'f29',"));
});
