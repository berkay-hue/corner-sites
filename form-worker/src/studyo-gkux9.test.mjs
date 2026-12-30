// node --test src/studyo-gkux9.test.mjs — 26.12 Görsel ve karusel gkux9 [ortak: studyo-kurgu.js + studyo-kurgu-ek.js + studyo-kurgu.css + studyo-kabuk.js:279]
// Sonuç hiyerarşisi: önizlemenin altında tek birincil "İndir ▾" (AK-A3-1, AK-A5-1, GR-A5-1, GR-A3-2 birincil kısmı; YOL O4).
// a) KE indirKur: bölünmüş düğme — ana parça btn-ana + data-birincil, ▾ çizgili kit açılırı (data-ck-acilir + -liste, değersiz; aria-controls panel).
//    Seçenekler tek listede (INDIR): ana = ilk, menü = geri kalanı. gkux17 (K2) güncellemesi: ana "İndir" + "PDF" (ad "İndir, tüm slaytlar: PDF, 7 sayfa",
//    pdfAktar), menüde "Tüm slaytlar (PNG)" (hepsiAktar) ve "Bu slayt (PNG)" (pngAktar); öğe seçilince odak ▾'ya. PDF ayrıntıları studyo-gkux17.
// b) aktarKur: Görsel'de "Diğer indirmeler" kartı yok, durum bloğu (bilgi + ilerleme + hata) satırın altında; Görsel kaynakları kaynakKur'da.
//    kvux13: Video da aynı sözleşmede (bölünmüş İndir ▾: ana video, ▾ "Bu kare (PNG)"; kart yok).
// c) mesgul: birincil aria-busy (panel.js birincili taşımaz, dolgu kalır), ▾ ve öğe pasif; Video'da kayıt desteklenmiyorsa busy yok.
// d) aktarHata: iş düğmesi menü öğesiyse (gizli panel) Yeniden dene odağı ▾'ya verir. gkux7 kodları ve tek duyuru aynı.
// e) KU: satır sırası İndir ▾ → Yayınla / Paylaş (çizgili) → Medyayı değiştir (çizgili) → Oran; durum bloğu satırın hemen altında,
//    panelin başında kaynak; ck.baslat yalnız İndir grubunu bağlar; "Yayınla / Paylaş" karta kaydırır ve odağı kart başlığına verir.
// f) K: #brif-yeniden btn-cizgi (bedel çipi ve metni aynı). g) KC: bölünmüş düğme, ▾ amber değil, ≥861'de önizleme payı. h) ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KE = oku("assets/studyo-kurgu-ek.js");
const KU = oku("assets/studyo-kurgu.js");
const KC = oku("assets/studyo-kurgu.css");
const K = oku("assets/studyo-kabuk.js");
const T = (tr) => tr;
const TEN = (tr, en) => en;

/* ---------- sahte DOM (closest + sınıf seçicisi) ---------- */
class E {
  constructor(tag, doc, cls) { this.tagName = String(tag).toUpperCase(); this.doc = doc; this.className = cls || ""; this.cocuk = []; this.attrs = {}; this.hidden = false; this.parentNode = null; this.dinle = {}; this._t = ""; this.id = ""; }
  get textContent() { return this._t + this.cocuk.map((c) => c.textContent).join(""); }
  set textContent(v) { this._t = String(v == null ? "" : v); this.cocuk = []; }
  get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return x === this.doc.body; }
  get classList() { const e = this; return { add: (...c) => { for (const k of c) if (!e.sinifVar(k)) e.className = (e.className + " " + k).trim(); }, remove: (...c) => { e.className = e.className.split(/\s+/).filter((x) => !c.includes(x)).join(" "); }, toggle: (k, v) => { if (v === undefined ? !e.sinifVar(k) : v) e.classList.add(k); else e.classList.remove(k); }, contains: (k) => e.sinifVar(k) }; }
  sinifVar(k) { return this.className.split(/\s+/).includes(k); }
  appendChild(c) { if (c.parentNode) c.parentNode.cocuk = c.parentNode.cocuk.filter((x) => x !== c); c.parentNode = this; this.cocuk.push(c); return c; }
  insertBefore(c, ref) { if (!ref) return this.appendChild(c); if (c.parentNode) c.parentNode.cocuk = c.parentNode.cocuk.filter((x) => x !== c); c.parentNode = this; this.cocuk.splice(this.cocuk.indexOf(ref), 0, c); return c; }
  get firstChild() { return this.cocuk[0] || null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  click() { (this.dinle.click || []).forEach((f) => f({ target: this })); }
  focus(o) { this.doc.activeElement = this; this.odakSecenek = o; }
  contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; }
  closest(sel) { const k = sel.replace(/^\./, ""); let x = this; while (x) { if (x.sinifVar && x.sinifVar(k)) return x; x = x.parentNode; } return null; }
  hepsi() { return this.cocuk.flatMap((c) => [c, ...c.hepsi()]); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) { const k = sel.replace(/^\./, ""); return this.hepsi().filter((e) => e.sinifVar(k)); }
}
function belge() {
  const doc = { activeElement: null };
  doc.body = new E("body", doc);
  doc.createElement = (t) => new E(t, doc);
  doc.createElementNS = (ns, t) => new E(t, doc);
  doc.createTextNode = (t) => { const x = new E("#text", doc); x._t = String(t); return x; };
  return doc;
}
const elF = (doc) => (tag, cls, metin) => { const e = new E(tag, doc, cls); if (metin != null) e.textContent = metin; return e; };
const dugmeF = (doc) => (cls, ik, metin, etiket) => { const b = new E("button", doc, "btn " + cls); if (ik) b.appendChild(new E("svg", doc, "ikon")); if (metin) b.appendChild(new E("span", doc)).textContent = metin; if (etiket) b.setAttribute("aria-label", etiket); return b; };
const pasif = (b, x) => { if (!b) return; if (x) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled"); };
const pasifMi = (b) => b.getAttribute("aria-disabled") === "true";
const dby = (b, id, on) => { if (!b || !id) return; const l = (b.getAttribute("aria-describedby") || "").split(/\s+/).filter((x) => x && x !== id); if (on) l.push(id); if (l.length) b.setAttribute("aria-describedby", l.join(" ")); else b.removeAttribute("aria-describedby"); };

function ortam({ vid = false, en = false, kit = true, vf = true, n = 7 } = {}) {
  const doc = belge(), Kx = { aktar: [], durum: [], toast: [] };
  const window = { addEventListener() {}, Studyo: {} };
  if (kit) window.ck = { baslat() {}, toast() { return { el: new E("div", doc), kapat() {} }; } };
  const st = { mesgul: false, slayt: 0, sahneler: Array.from({ length: n }, (_, i) => ({ text: "s" + i })) };
  const eylem = new E("div", doc, "kr-eylem"); doc.body.appendChild(eylem);
  const ctx = { T: en ? TEN : T, EN: en, VID: vid, MOD: vid ? "video" : "gorsel", d: doc, st, el: elF(doc), dugme: dugmeF(doc), ikon: (ad) => { const s = new E("svg", doc, "ikon"); s.ad = ad; return s; }, pasif, pasifMi, dby,
    nedenP() {}, S: { toast: (m) => Kx.toast.push(m), durum: (m) => Kx.durum.push(m), kopyala() {} }, M: { videoFormat: () => (vid && vf ? { ext: "mp4" } : null) },
    R: { eylem, liste: new E("ol", doc), ekle: new E("button", doc) }, aktar: (fn) => Kx.aktar.push(fn), listeKur() {}, guncelle() {}, oynatYaz() {}, slaytGit() {}, sahneyeGit() {},
    tekil: (i) => (i + 1) + ". slayt", kaynakMetni: () => "", AZ: false, vidBirak() {}, varlikBirak() {}, stokVar: () => true, denemeDurum: () => "", MESGUL_NEDEN: "", kutDurum: () => false, marka: {}, $: () => null };
  class MO { observe() {} disconnect() {} }
  vm.runInNewContext(KE, { window, document: doc, MutationObserver: MO, URL: { revokeObjectURL() {} }, Promise, setTimeout, clearTimeout });
  const api = window.Studyo.kurguEk(ctx);
  return { api, ctx, doc, K: Kx, eylem };
}

/* ---------- a) indirKur ---------- */
test("a1) indirKur: bölünmüş düğme — ana parça tek birincil (btn-ana + data-birincil), ▾ çizgili kit açılırı, menüde 'Tüm slaytlar (PNG)' + 'Bu slayt (PNG)' (gkux17)", () => {
  const o = ortam(); const g = o.api.indirKur(); o.eylem.appendChild(g);
  assert.ok(g.sinifVar("ck-acilir") && g.sinifVar("kr-indir-g"));
  const [ana, ok, p] = g.cocuk;
  assert.ok(ana.sinifVar("btn-ana") && ana.sinifVar("kr-indir-ana")); assert.equal(ana.getAttribute("data-birincil"), "", "panel.js [data-birincil] → data-ck-birincil (tek amber)");
  assert.equal(ana.cocuk[0].ad, "indir"); assert.equal(ana.textContent, "İndirPDF", "görünen: 'İndir' + rozet 'PDF' (gkux17)");
  assert.equal(ana.cocuk.length, 3); assert.equal(ana.cocuk[2].textContent, "PDF"); assert.ok(ana.cocuk[2].sinifVar("kr-indir-ek"));
  assert.equal(ana.getAttribute("aria-label"), "İndir, tüm slaytlar: PDF, 7 sayfa", "inceleme: ad tek metin (fazladan boşluk yok); görünen 'İndir' + 'PDF' adın içinde (WCAG 2.5.3)");
  assert.equal(g.sinifVar("kr-indir-g--tek"), false);
  assert.ok(ok.sinifVar("btn-cizgi") && !ok.sinifVar("btn-ana"), "▾ çizgili (amber değil; panel.js .btn-ana yedeği de değil)");
  assert.equal(ok.getAttribute("data-ck-acilir"), "", "değersiz (kit bağlama işaretiyle çakışmasın)"); assert.equal(ok.getAttribute("data-ck-acilir-liste"), "");
  assert.equal(ok.getAttribute("aria-controls"), "kr-gorsel-indir-menu"); assert.equal(ok.getAttribute("aria-expanded"), "false"); assert.equal(ok.getAttribute("aria-label"), "Diğer indirme seçenekleri");
  assert.equal(ok.cocuk[0].ad, "asagi"); assert.equal(ok.hidden, false);
  assert.ok(p.sinifVar("ck-acilir__panel") && p.sinifVar("ck-acilir__panel--sol")); assert.equal(p.id, "kr-gorsel-indir-menu"); assert.equal(p.hidden, true);
  const ogeler = p.querySelectorAll("ck-acilir__oge"); assert.equal(ogeler.length, 3);
  assert.deepEqual(ogeler.map((x) => x.textContent), ["PDFtek dosya, LinkedIn belgesi için", "Tüm slaytlar (PNG)7 dosya, Instagram için", "Bu slayt (PNG)1. slayt"]); assert.deepEqual(ogeler.map((x) => x.getAttribute("data-indir")), ["pdf", "hepsi", "tek"]);
  assert.equal(ogeler[1].tagName, "BUTTON"); assert.equal(ogeler[1].type, "button"); assert.deepEqual(ogeler.map((x) => x.cocuk[0].ad), ["belge", "resimler", "resim"], "gk2ux5: üç satır üç ayrı simge");
  assert.equal(ogeler[0].getAttribute("aria-haspopup"), null, "seçince kit paneli kapatır");
  assert.equal(o.ctx.R.indirB, ana); assert.equal(o.ctx.R.pdfB, ana); assert.equal(o.ctx.R.hepsiB, ogeler[1]); assert.equal(o.ctx.R.pngB, ogeler[2]); assert.equal(o.ctx.R.indirOk, ok); assert.equal(o.ctx.R.indirG, g);
  const e = ortam({ en: true }); const ge = e.api.indirKur();
  assert.equal(ge.cocuk[0].getAttribute("aria-label"), "Download, all slides: PDF, 7 pages"); assert.equal(ge.cocuk[1].getAttribute("aria-label"), "More download options");
  assert.deepEqual(ge.querySelectorAll("ck-acilir__oge").map((x) => x.textContent), ["PDFone file, for a LinkedIn document", "All slides (PNG)7 files, for Instagram", "This slide (PNG)slide 1"]);
});

test("a2) ana tık Tümü (PDF) (pdfAktar, gkux17); menü öğeleri odağı ▾'ya verir ve PNG'leri / bu slaytı indirir; pasifken bir şey yapmaz", () => {
  const o = ortam(); const g = o.api.indirKur(); o.eylem.appendChild(g); const [ana, ok, p] = g.cocuk; const [, hepsi, oge] = p.querySelectorAll("ck-acilir__oge");
  ana.click(); assert.deepEqual(o.K.aktar, ["pdfAktar"]);
  oge.focus(); oge.click(); assert.deepEqual(o.K.aktar, ["pdfAktar", "pngAktar"]); assert.equal(o.doc.activeElement, ok, "odak gizlenen panelde kalmaz");
  hepsi.focus(); hepsi.click(); assert.deepEqual(o.K.aktar, ["pdfAktar", "pngAktar", "hepsiAktar"]); assert.equal(o.doc.activeElement, ok);
  pasif(ana, true); pasif(oge, true); pasif(hepsi, true); ana.click(); oge.click(); hepsi.click(); assert.equal(o.K.aktar.length, 3);
});

test("a3) seçenekler tek listede: ana = ilk, menü = geri kalanı; gkux17 'Tümü (PDF)' başta; kit yoksa ▾ gizli", () => {
  assert.ok(KE.includes(",tek=tekMi(),sc=secenekler(tek),ana=sc[0];") /* gkux16/17: tek görselde ana tık tek PNG */ && KE.includes("(VID?sc.slice(1):sc).forEach(function(o){") /* gk2ux5: Görsel menüsü ana biçimi de adıyla gösterir */);
  assert.ok(/var INDIR=\[\n  \{id:'pdf',fn:'pdfAktar'/.test(KE) && KE.includes("{id:'hepsi',fn:'hepsiAktar'") && KE.includes("{id:'tek',fn:'pngAktar'"));
  const o = ortam({ kit: false }); const g = o.api.indirKur(); assert.equal(g.cocuk[1].hidden, true); g.cocuk[0].click(); assert.deepEqual(o.K.aktar, ["pdfAktar"]);
  assert.ok(g.sinifVar("kr-indir-g--tek"), "inceleme: ▾ gizliyken ana parça tek düğme gibi yuvarlak köşeli");
});

test("a4) indirYaz: ana parçanın adı sayfa sayısını izler (rozet 'PDF'); ozetYaz çağırır (eski 'Tüm slaytları indir (7)' metni yok)", () => {
  const o = ortam(); o.api.indirKur(); o.api.indirYaz(5); assert.equal(o.ctx.R.indirEk.textContent, "PDF");
  assert.equal(o.ctx.R.indirB.getAttribute("aria-label"), "İndir, tüm slaytlar: PDF, 5 sayfa", "erişilebilir ad sayıyla birlikte tazelenir");
  assert.ok(KU.includes("if(!VID)indirYaz(st.sahneler.length);")); assert.ok(!KU.includes("Tüm slaytları indir") && !KE.includes("Tüm slaytları indir"));
});

/* ---------- b) aktarKur / kaynakKur ---------- */
test("b1) aktarKur (Görsel): kart ve başlık yok; durum bloğu = bilgi + ilerleme + hata kutusu; İndir bilgiyi aria-describedby ile okur", () => {
  const o = ortam(); const g = o.api.indirKur(); o.eylem.appendChild(g); const k = o.api.aktarKur();
  assert.equal(k.tagName, "DIV"); assert.ok(k.sinifVar("kr-aktar-durum") && !k.sinifVar("kr-aktar"));
  assert.equal(k.querySelector("kr-aktar-h"), null, "'Diğer indirmeler' başlığı yok"); assert.equal(k.querySelector("kr-aktar-d"), null); assert.equal(k.querySelector("kr-kaynak"), null);
  assert.ok(!k.textContent.includes("Diğer indirmeler"));
  const bilgi = k.querySelector("kr-aktar-bilgi"); assert.equal(bilgi.id, "kr-gorsel-aktar-bilgi"); assert.ok(bilgi.sinifVar("ipucu"));
  assert.equal(o.ctx.R.indirB.getAttribute("aria-describedby"), "kr-gorsel-aktar-bilgi");
  assert.ok(k.querySelector("kr-aktar-not") && k.querySelector("kr-aktar-hata")); assert.equal(k.querySelector("kr-kayit"), null);
  assert.equal(o.eylem.cocuk.length, 1, "Görsel'de aktarKur satıra düğme eklemez");
});

test("b2) Video (kvux13): Görsel sözleşmesi — bölünmüş İndir ▾ (ana video MP4, ▾ 'Bu kare (PNG)'), kart yok; durum bloğu = bilgi + kayıt + not + uyarı + hata", () => {
  const o = ortam({ vid: true }); const g = o.api.indirKur(); o.eylem.appendChild(g); const k = o.api.aktarKur();
  const [ana, ok, p] = g.cocuk;
  assert.ok(ana.sinifVar("btn-ana") && ana.sinifVar("kr-indir-ana")); assert.equal(ana.getAttribute("data-birincil"), ""); assert.equal(ana.textContent, "İndirMP4");
  assert.equal(ana.getAttribute("aria-label"), "İndir, video: MP4"); assert.equal(ok.hidden, false); assert.equal(g.sinifVar("kr-indir-g--tek"), false);
  assert.equal(ok.getAttribute("aria-controls"), "kr-video-indir-menu"); assert.equal(p.id, "kr-video-indir-menu");
  const ogeler = p.querySelectorAll("ck-acilir__oge"); assert.deepEqual(ogeler.map((x) => x.textContent), ["Bu kare (PNG)"]); assert.equal(ogeler[0].getAttribute("data-indir"), "kare");
  assert.equal(o.ctx.R.videoB, ana); assert.equal(o.ctx.R.indirB, ana); assert.equal(o.ctx.R.pngB, ogeler[0]); assert.equal(o.ctx.R.hepsiB, undefined); assert.equal(o.ctx.R.pdfB, undefined);
  ana.click(); ogeler[0].focus(); ogeler[0].click(); assert.deepEqual(o.K.aktar, ["videoAktar", "pngAktar"]); assert.equal(o.doc.activeElement, ok, "PNG seçilince odak ▾'da");
  assert.ok(k.sinifVar("kr-aktar-durum") && !k.sinifVar("kr-aktar")); assert.equal(k.querySelector("kr-aktar-h"), null, "'Diğer indirmeler' başlığı yok");
  assert.ok(!k.textContent.includes("Diğer indirmeler")); assert.equal(k.querySelector("kr-kaynak"), null, "Görsel kaynakları panelde (studyo-kurgu.js)");
  assert.deepEqual(k.cocuk.map((x) => x.className.split(" ").pop()), ["kr-aktar-bilgi", "kr-kayit", "kr-aktar-not", "kr-aktar-uyari", "kr-aktar-hata"]);
  assert.equal(ana.getAttribute("aria-describedby"), "kr-video-aktar-bilgi"); assert.equal(o.eylem.cocuk.length, 1, "aktarKur satıra düğme eklemez");
  const e = ortam({ vid: true, en: true }); const ge = e.api.indirKur(); assert.equal(ge.cocuk[0].getAttribute("aria-label"), "Download, video: MP4");
  assert.deepEqual(ge.querySelectorAll("ck-acilir__oge").map((x) => x.textContent), ["This frame (PNG)"]);
  /* tarayıcı video kaydedemiyor: ana tık kare PNG, ▾ yok, bilgi (kayıt süresi) gizli, neden notu İndir'in açıklaması */
  const u = ortam({ vid: true, vf: false }); const gu = u.api.indirKur(); u.eylem.appendChild(gu); const ku = u.api.aktarKur();
  assert.equal(gu.cocuk[0].cocuk.find((x) => x.tagName !== "SVG" && x.textContent).textContent, "Bu kareyi indir (PNG)"); assert.equal(gu.cocuk[0].getAttribute("aria-label"), null); assert.equal(gu.cocuk[1].hidden, true); assert.ok(gu.sinifVar("kr-indir-g--tek"));
  assert.equal(u.ctx.R.videoB, undefined); assert.equal(u.ctx.R.pngB, gu.cocuk[0]); gu.cocuk[0].click(); assert.deepEqual(u.K.aktar, ["pngAktar"]);
  assert.equal(ku.querySelector("kr-aktar-bilgi").hidden, true); assert.equal(ku.querySelector("kr-kayit-yok"), null); const ny = u.eylem.querySelector("kr-kayit-yok");
  assert.equal(ny.textContent, "Bu tarayıcı video kaydedemiyor.Ekrandaki kareyi PNG olarak indirebilirsin. Video için Chrome ya da Safari’nin güncel sürümünü kullan."); assert.equal(gu.cocuk[0].getAttribute("aria-describedby"), "kr-video-kayit-yok");
});

test("b3) kaynakKur: Görsel kaynakları panelin başında ayrı blok (Pexels yoksa gizli), kopyalama aynı", () => {
  const o = ortam(); const kn = o.api.kaynakKur();
  assert.ok(kn.sinifVar("kr-kaynak")); assert.equal(kn.hidden, true); assert.equal(o.ctx.R.kaynak, kn); assert.ok(o.ctx.R.kaynakMetin);
  assert.equal(kn.querySelector("st-etiket").textContent, "Görsel kaynakları"); assert.ok(kn.querySelector("kr-kaynak-kopya"));
});

/* ---------- c) mesgul ---------- */
test("c1) mesgul: birincil İndir aria-busy (birincil yerinde kalır), ▾ ve 'Bu slayt' pasif; bitince temizlenir", () => {
  const o = ortam(); const g = o.api.indirKur(); o.eylem.appendChild(g); o.api.aktarKur(); const [ana, ok] = g.cocuk; const oge = o.ctx.R.pngB;
  o.api.mesgul(true);
  assert.equal(ana.getAttribute("aria-busy"), "true"); assert.ok(pasifMi(ana) && pasifMi(ok) && pasifMi(oge));
  o.api.mesgul(false);
  assert.equal(ana.getAttribute("aria-busy"), null); assert.ok(!pasifMi(ana) && !pasifMi(ok) && !pasifMi(oge));
  const v = ortam({ vid: true }); v.api.indirKur(); v.api.aktarKur(); v.api.mesgul(true); assert.equal(v.ctx.R.videoB.getAttribute("aria-busy"), "true"); assert.ok(pasifMi(v.ctx.R.indirOk) && pasifMi(v.ctx.R.pngB));
  v.api.mesgul(false); assert.equal(v.ctx.R.videoB.getAttribute("aria-busy"), null); assert.ok(!pasifMi(v.ctx.R.videoB) && !pasifMi(v.ctx.R.pngB));
  /* kvux13: kayıt desteklenmiyorsa ana tık kare PNG; o iş sürerken meşgul, bitince açık */
  const u = ortam({ vid: true, vf: false }); u.api.indirKur(); u.api.aktarKur(); u.api.mesgul(true, true); assert.equal(u.ctx.R.indirB.getAttribute("aria-busy"), "true"); u.api.mesgul(false); assert.ok(!pasifMi(u.ctx.R.indirB)); assert.equal(u.ctx.R.videoB, undefined);
  const panel = oku("assets/panel.js"); assert.ok(panel.includes("(x.disabled||x.getAttribute('aria-disabled')==='true')&&x.getAttribute('aria-busy')!=='true'"), "panel.js meşgul birincili korur");
});

/* ---------- d) aktarHata odağı ---------- */
test("d1) aktarHata: iş düğmesi menü öğesiyse Yeniden dene odağı ▾'ya verir; ana parçaysa ana parçaya; kod ve tek duyuru aynı", () => {
  const o = ortam(); const g = o.api.indirKur(); o.eylem.appendChild(g); const k = o.api.aktarKur(); o.doc.body.appendChild(k);
  let n = 0; o.api.aktarHata("1. slaytın PNG’si oluşturulamadı.", "Tarayıcı slaytı dosyaya çeviremedi.", "png_fail", () => n++, o.ctx.R.pngB);
  assert.equal(k.querySelector("ck-durum__kod").textContent, "Kod: png_fail"); assert.deepEqual(o.K.durum, ["1. slaytın PNG’si oluşturulamadı. Tarayıcı slaytı dosyaya çeviremedi."]);
  const yd = k.querySelector("kr-aktar-yeniden"); yd.focus(); yd.click();
  assert.equal(n, 1); assert.equal(o.doc.activeElement, o.ctx.R.indirOk, "gizli menü öğesi yerine ▾");
  o.api.aktarHata("PDF oluşturulamadı.", "", "pdf_hata", () => n++, o.ctx.R.pdfB); k.querySelector("kr-aktar-yeniden").click();
  assert.equal(o.doc.activeElement, o.ctx.R.indirB, "gkux17: ana parça (PDF) aynen"); assert.equal(n, 2);
  o.api.aktarHata("PNG dosyaları oluşturulamadı.", "", "png_hata", () => n++, o.ctx.R.hepsiB); k.querySelector("kr-aktar-yeniden").click();
  assert.equal(o.doc.activeElement, o.ctx.R.indirOk, "gkux17: Tüm slaytlar (PNG) menüde → ▾"); assert.equal(n, 3);
  /* ▾ gizliyse (kit yok) öğe aynen kalır */
  const z = ortam({ kit: false }); const gz = z.api.indirKur(); z.eylem.appendChild(gz); z.doc.body.appendChild(z.api.aktarKur());
  z.api.aktarHata("x", "", "png_fail", () => {}, z.ctx.R.pngB); z.doc.body.querySelector("kr-aktar-yeniden").click(); assert.equal(z.doc.activeElement, z.ctx.R.pngB);
  const KD = oku("assets/kurgu-degis.js"); assert.ok(KD.includes("pngKod(e),function(){pngAktar(i)},ctx.R.pngB,") && KD.includes("'indir_hata',hepsiAktar,ctx.R.hepsiB,"), "gkux7 kodları (png_fail/png_hata/indir_hata) aynı");
});

/* ---------- e) KU ---------- */
function eylemKaynak() { const a = KU.indexOf("function eylemKur(){"); return KU.slice(a, KU.indexOf("\n}\n", a)); }
test("e1) KU eylemKur: sıra İndir ▾ → Yayınla / Paylaş (çizgili) → Medyayı değiştir (çizgili) → Oran; iki sayfada aynı (kvux13)", () => {
  const s = eylemKaynak();
  const i1 = s.indexOf("ey.appendChild(indirKur());"), i2 = s.indexOf("dugme('btn-cizgi kr-yayin-git','yukle',T('Yayınla / Paylaş','Publish / Share'))"), i3 = s.indexOf("dugme('btn-cizgi kr-degis-ac','resim',T('Medyayı değiştir','Swap media'))"), i4 = s.indexOf("el('div','kr-oran-k')");
  assert.ok(i1 > 0 && i1 < i2 && i2 < i3 && i3 < i4, [i1, i2, i3, i4].join(","));
  /* kvux2 AK-D2: Yayınla / Paylaş iki dalda da; kvux13: bölünmüş İndir de iki dalda (Video'da ana tık video) */
  assert.ok(s.includes("  ey.appendChild(indirKur());\n  var yb=dugme('btn-cizgi kr-yayin-git'") && !s.includes("if(!VID)ey.appendChild(indirKur())"), "bölünmüş İndir ve Yayınla iki dalda");
  assert.ok(!KU.includes("'btn-ana kr-degis-ac'"), "Medyayı değiştir artık birincil değil");
  assert.ok(!/btn-ana/.test(s), "satırda KU'dan btn-ana yok (birincil KE'de tek)");
});

test("e2) KU sahneKur/kur: durum bloğu satırın hemen altında (şeritten önce; kvux13: Video'da da), kaynak bloğu panelde (gkux11: açıklamanın önünde; kvux13: iki sayfada); kit yalnız İndir grubunu bağlar", () => {
  assert.ok(KU.includes("  k.appendChild(eylemKur());\n  /* gkux9 + kvux13: indirme bilgisi, ilerleme, not, uyarı ve hata eylem satırının hemen altında (kart yok; iki sayfada aynı) */\n  k.appendChild(aktarKur());\n  /* gkux11: oran notu oran satırının altında (Tasarım'daki oran kartları kalktı); Görsel'de durum bloğundan sonra, İndir bilgisi düğmesine yakın kalır */\n  k.appendChild(kirpNotKur());\n\n  var sr=el('ol','kr-serit');"), "durum bloğu eylem satırının hemen altında, oran notu ondan sonra");
  assert.ok(!KU.includes("if(VID)k.appendChild(aktarKur());") && !KU.includes("if(!VID)k.appendChild(aktarKur());"), "kvux13: Video kartı şeridin altında değil");
  assert.ok(/\n  \}\n  \/\* gkux9: "Diğer indirmeler" kartı kalktı[^]*?\*\/\n  pn\.appendChild\(kaynakKur\(\)\);\n/.test(KU), "kaynak bloğu iki dalda da Gönderi açıklamasının önünde");
  assert.ok(!/pn\.appendChild\(aktarKur\(\)\)/.test(KU));
  assert.ok(KU.includes("kok.insertBefore(kr,kok.firstChild);\n  /* gkux9: İndir ▾ kit açılırı (kurgu sayfa açıldıktan sonra kurulur; yalnız bu grup bağlanır) */\n  if(R.indirG&&window.ck&&typeof window.ck.baslat==='function')window.ck.baslat(R.indirG);"));
  /* köprü kipinde (LinkedIn'e ekle) o düğme satırın başına girer: DOM'da İndir'den önce, panel.js ilk [data-birincil]'i seçer */
  assert.ok(KU.includes("R.eylem.insertBefore(b,R.eylem.firstChild);liB=b;"));
});

function yayinOrtam({ kart = true, gizli = false, az = false } = {}) {
  const doc = belge(), K2 = { durum: [], kaydir: [] };
  const kr = new E("div", doc, "kr"); doc.body.appendChild(kr);
  let k = null, h = null;
  if (kart) { k = new E("section", doc, "kr-yayin"); k.hidden = gizli; h = new E("h3", doc, "kr-yy-baslik"); k.appendChild(h); kr.appendChild(k); k.scrollIntoView = (x) => K2.kaydir.push(x); }
  const a = KU.indexOf("function yayinaGit(){"), src = KU.slice(a, KU.indexOf("\n}\n", a) + 2);
  const g = { R: { kr }, S: { durum: (m) => K2.durum.push(m) }, AZ: az, T };
  vm.runInNewContext(src + ";this.f=yayinaGit;", g);
  g.f();
  return { K: K2, doc, h };
}
test("e3) Yayınla / Paylaş: kartı açmaz, ona götürür — odak kart başlığına (kaydırmasız), kart görünür alana; azaltılmış harekette anında; kart yoksa tek satır", () => {
  const o = yayinOrtam();
  assert.equal(o.doc.activeElement, o.h); assert.equal(JSON.stringify(o.h.odakSecenek), JSON.stringify({ preventScroll: true }));
  assert.equal(JSON.stringify(o.K.kaydir), JSON.stringify([{ block: "start", behavior: "smooth" }])); assert.deepEqual(o.K.durum, []);
  assert.equal(JSON.stringify(yayinOrtam({ az: true }).K.kaydir), JSON.stringify([{ block: "start", behavior: "auto" }]));
  for (const x of [yayinOrtam({ kart: false }), yayinOrtam({ gizli: true })]) { assert.deepEqual(x.K.durum, ["Yayınla kartı henüz hazır değil; birazdan yeniden dene."]); assert.equal(x.doc.activeElement, null); }
  assert.ok(KU.includes("T('Yayınla kartı henüz hazır değil; birazdan yeniden dene.','The Publish card isn’t ready yet; try again in a moment.')"));
  const YY = oku("assets/studyo-kurgu-yayin.js"); assert.ok(YY.includes("var h=el('h3','kr-yy-baslik',T('Yayınla / Paylaş','Publish / Share'));h.id=on+'h';h.tabIndex=-1;"), "kart başlığı odak alabilir (YY değişmedi)");
});

/* ---------- f) K ---------- */
test("f1) K: #brif-yeniden çizgili (ücretli eylem en parlak düğme değil); bedel çipi ve metni aynı", () => {
  assert.ok(K.includes("var yu=el('button','btn btn-cizgi st-brif-d');yu.type='button';yu.id='brif-yeniden';"));
  assert.ok(!K.includes("el('button','btn btn-ana st-brif-d')"));
  assert.ok(K.includes("yu.appendChild(d.createTextNode(T('Yeniden üret','Regenerate')));yu.appendChild(el('span','st-brif-bedel',T('1 hak','1 credit')));"));
  assert.ok(K.includes("yu.setAttribute('aria-label',T('Yeniden üret, 1 hak','Regenerate, 1 credit'));"));
  const HC = oku("assets/hak-cip.js"); assert.ok(HC.includes("by.setAttribute('aria-label',yon?T('Yeniden üret','Regenerate'):T('Yeniden üret, 1 hak','Regenerate, 1 credit'))"));
});

/* ---------- g) KC ---------- */
test("g1) KC: bölünmüş düğme bitişik, ▾ amber boyanmaz (dolgu yalnız panel.css [data-ck-birincil]); 390'da İndir kendi satırında; ≥861'de önizleme payı", () => {
  const kur = KC.split("\n").filter((l) => /kr-indir-(g|ana|ok|ek|oge)|kr-yayin-git|kr-aktar-durum/.test(l));
  assert.ok(kur.length >= 10, kur.length);
  for (const l of kur) assert.ok(!/--accent|amber|data-ck-birincil/.test(l), "bu kurallar renk boyamaz: " + l);
  assert.ok(KC.includes("body:is([data-studyo=video],[data-studyo=gorsel]) .kr-indir-ana{flex:1 1 auto;min-width:0;min-height:var(--dokunma)}"));
  assert.ok(KC.includes("body:is([data-studyo=video],[data-studyo=gorsel]) .kr-indir-g:not(.kr-indir-g--tek)>.kr-indir-ana{border-start-end-radius:0;border-end-end-radius:0}"), "köşeler yalnız ▾ varken düz");
  assert.ok(KC.includes(".kr-indir-ok{flex:none;min-width:var(--dokunma);min-height:var(--dokunma);margin-inline-start:-1px;"), "▾ 44 px dokunma hedefi, bitişik");
  assert.ok(KC.includes(".kr-indir-ok[hidden]{display:none}") && KC.includes(".kr-indir-ok[aria-expanded=\"true\"] .ikon{transform:rotate(180deg)}"));
  assert.ok(/@media \(max-width:600px\)\{\n  body:is\(\[data-studyo=video\],\[data-studyo=gorsel\]\) \.kr-indir-g\{flex-basis:100%\}\n\}/.test(KC));
  assert.ok(/@media \(min-width:861px\)\{\n  body\[data-studyo=gorsel\] \.st-onizle \.kr-cerceve\{--kr-pay:var\(--s-px400\)\}\n\}/.test(KC), "1280×800'de İndir ilk ekranda");
  assert.ok(KC.includes(".kr-aktar-durum>.kr-aktar-hata{--ink:var(--ck-fg);--line:var(--ck-line-strong);--yuzey-hover:var(--ck-hover)}"), "koyu sahnede hata kutusundaki düğme okunur");
  assert.ok(!/style=|!important/.test(kur.join("\n")));
});

test("g3) inceleme: açık yüzeydeki menü ve hata kutusunda odak halkası kitin metin rengi (sahnenin açık mavisi beyaz zeminde 3:1'in altında)", () => {
  assert.ok(KC.includes("body:is([data-studyo=video],[data-studyo=gorsel]) .kr-indir-menu{--ck-focus:var(--ck-fg);--focus:var(--ck-focus)}"));
  assert.ok(KC.includes("body:is([data-studyo=video],[data-studyo=gorsel]) .kr-aktar-hata{--ck-focus:var(--ck-fg);--focus:var(--ck-focus)}"), "Görsel + Video hata kutusu");
});

test("g2) kaynak: CSP uyumu (innerHTML/satır içi stil yok), PNG motoru ve adları değişmedi", () => {
  for (const s of [KE, KU]) { const k = s.replace(/\/\*[\s\S]*?\*\//g, ""); assert.ok(!/innerHTML|insertAdjacentHTML|\.style\.(?!setProperty)/.test(k)); }
  const KD = oku("assets/kurgu-degis.js"); assert.ok(KD.includes("indir(b,'smc-'+slug()+(tk?'':'-'+iki(i+1))+'.png')") /* gkux16: tek görselde sırasız ad */ && KD.includes("indir(b,'smc-'+s+(tk?'':'-'+iki(i+1))+'.png')") /* gk2ux3 */);
});

/* ---------- h) ?v ---------- */
test("h1) ?v: studyo-kurgu.js f39 (gkux13), studyo-kurgu-ek.js f11, studyo-kurgu.css f13 (gkux13) (Görsel + Video, TR + EN); studyo-kabuk.js f46 her yükleyen HTML'de; eski yok", () => {
  for (const p of ["gorsel.html", "en/visual.html", "video.html", "en/video.html"]) {
    const h = oku(p);
    assert.deepEqual(h.match(/\/assets\/studyo-kurgu\.js\?v=[a-z0-9]+/g), ["/assets/studyo-kurgu.js?v=f100"], p);
    assert.deepEqual(h.match(/\/assets\/studyo-kurgu-ek\.js\?v=[a-z0-9]+/g), ["/assets/studyo-kurgu-ek.js?v=f48"], p);
    assert.deepEqual(h.match(/\/assets\/studyo-kurgu\.css\?v=[a-z0-9]+/g), ["/assets/studyo-kurgu.css?v=f41"], p);
  }
  let n = 0;
  const gez = (d) => { for (const f of readdirSync(new URL(d, S), { withFileTypes: true })) { const yol = d + f.name; if (f.isDirectory()) { if (!/^(kit|assets|_|\.)/.test(f.name)) gez(yol + "/"); } else if (f.name.endsWith(".html")) { const h = oku(yol); for (const x of h.match(/\/assets\/studyo-kabuk\.js\?v=[a-z0-9]+/g) || []) { assert.equal(x, "/assets/studyo-kabuk.js?v=f80", yol); n++; } } } };
  gez("");
  assert.equal(n, 20, "studyo-kabuk.js yükleyen 20 HTML");
});
