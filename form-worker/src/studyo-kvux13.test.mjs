// node --test src/studyo-kvux13.test.mjs — 26.12 Kısa video kvux13 [ortak-VID: KU + KE; VC temizliği] (kvux YOL §1 kvux13).
// Sonuç eylem satırı Görsel'le aynı sözleşmede: bölünmüş birincil "İndir ▾" (KE indirKur; ana tık "Video (MP4/WebM)", menüde "Bu kare (PNG)"),
// "Diğer indirmeler" kartı yok; durum bloğu (kr-aktar-durum: bilgi, kayıt ilerlemesi, not, uyarı, hata, WebM uyarısı) eylem satırının hemen
// altında; "Görsel kaynakları" panelde Gönderi açıklamasının önünde. Bilgi satırı tekrarsız: "Kayıt videonun süresi kadar sürer (15 sn) ·
// sesli/sessiz"; ≤600'de meta "5 sahne · 15 sn". Tarayıcı video kaydedemiyorsa ana tık kare PNG, ▾ yok, "kayıt süresi" bilgisi yok.
// LinkedIn köprüsü (KU liEkle) kvux4'ün tek gizli sekme yardımcısını (KE.gizliIzle) kullanır: gizlendiyse yönlendirme yok, uyarı + "Yeniden kaydet" /
// "Bu hâliyle ekle". Dosyalar vm'de küçük sahte DOM ile çalışır (studyo-kvux4.test.mjs deseni).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KE = oku("assets/studyo-kurgu-ek.js");
const KU = oku("assets/studyo-kurgu.js");
const KS = oku("assets/studyo-kurgu-ses.js");
const KD = oku("assets/kurgu-degis.js");
const VC = oku("assets/studyo-video.css");
const KC = oku("assets/studyo-kurgu.css");
const T = (tr, en) => tr;
const TEN = (tr, en) => en;
/* kaynak işlevini olduğu gibi keser (gövdede dize içinde süslü ayraç yok) */
function islev(src, ad) {
  const i = src.indexOf("function " + ad + "("); assert.ok(i >= 0, ad);
  let d = 0; for (let j = src.indexOf("{", i); j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) return src.slice(i, j + 1); }
  throw new Error(ad);
}

/* ---------- sahte DOM (gkux7 deseni) ---------- */
class E {
  constructor(tag, doc, cls) { this.tagName = String(tag).toUpperCase(); this.doc = doc; this.className = cls || ""; this.cocuk = []; this.attrs = {}; this.hidden = false; this.parentNode = null; this.dinle = {}; this._t = ""; }
  get textContent() { return this._t + this.cocuk.map((c) => c.textContent).join(""); }
  set textContent(v) { this._t = String(v == null ? "" : v); this.cocuk = []; }
  get id() { return this.attrs.id || ""; }
  set id(v) { this.attrs.id = String(v); }
  get href() { return this.attrs.href || ""; }
  set href(v) { this.attrs.href = String(v); }
  get firstChild() { return this.cocuk[0] || null; }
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
  click() { const ev = { target: this, varsayilan: false, preventDefault() { this.varsayilan = true; } }; (this.dinle.click || []).forEach((f) => f(ev)); return ev; }
  focus() { this.doc.activeElement = this; }
  contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; }
  hepsi() { return this.cocuk.flatMap((c) => [c, ...c.hepsi()]); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) { const k = sel.replace(/^\./, ""); return this.hepsi().filter((e) => e.sinifVar(k)); }
}
function belge() {
  const doc = { activeElement: null, hidden: false, dinle: {} };
  doc.body = new E("body", doc);
  doc.createElement = (t) => new E(t, doc);
  doc.createElementNS = (ns, t) => new E(t, doc);
  doc.createTextNode = (t) => { const x = new E("#text", doc); x._t = String(t); return x; };
  doc.addEventListener = (t, f) => { (doc.dinle[t] = doc.dinle[t] || []).push(f); };
  doc.removeEventListener = (t, f) => { doc.dinle[t] = (doc.dinle[t] || []).filter((x) => x !== f); };
  doc.gizle = (v) => { doc.hidden = v; (doc.dinle.visibilitychange || []).slice().forEach((f) => f()); };
  return doc;
}
const el = (doc) => (tag, cls, metin) => { const e = new E(tag, doc, cls); if (metin != null) e.textContent = metin; return e; };
const dugmeF = (doc) => (cls, ik, metin, etiket) => { const b = new E("button", doc, "btn " + cls); if (metin) b.appendChild(new E("span", doc)).textContent = metin; if (etiket) b.setAttribute("aria-label", etiket); return b; };
const pasif = (b, x) => { if (!b) return; if (x) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled"); };
const pasifMi = (b) => b.getAttribute("aria-disabled") === "true";
const dby = (b, id, on) => { if (!b || !id) return; const l = (b.getAttribute("aria-describedby") || "").split(/\s+/).filter((x) => x && x !== id); if (on) l.push(id); if (l.length) b.setAttribute("aria-describedby", l.join(" ")); else b.removeAttribute("aria-describedby"); };


/* ---------- studyo-kurgu-ek ---------- */
function keOrtam({ vid = true, en = false, ext = "mp4", ck = true } = {}) {
  const doc = belge(), K = { toast: [], durum: [], aktar: [] };
  const window = { addEventListener() {}, Studyo: {} };
  if (ck) window.ck = { baslat() {} };
  const eylem = new E("div", doc, "kr-eylem"); doc.body.appendChild(eylem);
  const st = { mesgul: false, sahneler: [{ text: "a" }, { text: "b" }] };
  const ctx = { T: en ? TEN : T, EN: en, VID: vid, MOD: vid ? "video" : "gorsel", d: doc, st, el: el(doc), dugme: dugmeF(doc), ikon: (ad) => { const x = new E("svg", doc); x.attrs["data-ik"] = ad; return x; }, pasif, pasifMi, dby, nedenP() {},
    S: { toast: (m) => K.toast.push(m), durum: (m) => K.durum.push(m) }, tekMi: () => false,
    M: { videoFormat: () => (ext ? { ext } : null) }, R: { eylem }, listeKur() {}, guncelle() {}, oynatYaz() {}, tekil: (i) => (i + 1) + ". sahne", kaynakMetni: () => "", AZ: true,
    vidBirak() {}, varlikBirak() {}, stokVar: () => true, denemeDurum: () => "", MESGUL_NEDEN: "", kutDurum: () => false, marka: {}, $: () => null, aktar: (fn) => K.aktar.push(fn) };
  vm.runInNewContext(KE, { window, document: doc, URL: { revokeObjectURL() {} }, Promise, setTimeout, clearTimeout });
  const api = window.Studyo.kurguEk(ctx);
  /* KU sahneKur sırası: eylemKur (İndir satırın başı) → aktarKur (durum bloğu) */
  const kur = () => { const g = api.indirKur(); eylem.appendChild(g); const k = api.aktarKur(); doc.body.appendChild(k); return { g, ana: g.cocuk[0], ok: g.cocuk[1], menu: g.cocuk[2], k }; };
  return { api, K, ctx, doc, eylem, kur };
}
const ogeler = (m) => m.querySelectorAll("ck-acilir__oge");

test("İndir ▾ (Video): ana tık video (rozet MP4, ad 'İndir, video: MP4'), data-birincil; ▾ menüsünde yalnız 'Bu kare (PNG)'; seçince odak ▾'da (TR + EN)", () => {
  const o = keOrtam(); const { g, ana, ok, menu } = o.kur();
  assert.ok(g.sinifVar("ck-acilir") && g.sinifVar("kr-indir-g") && !g.sinifVar("kr-indir-g--tek"));
  assert.ok(ana.sinifVar("btn") && ana.sinifVar("btn-ana") && ana.sinifVar("kr-indir-ana")); assert.equal(ana.getAttribute("data-birincil"), "");
  assert.equal(ana.textContent, "İndirMP4"); assert.equal(ana.getAttribute("aria-label"), "İndir, video: MP4");
  assert.equal(ok.hidden, false); assert.equal(ok.getAttribute("data-ck-acilir"), ""); assert.equal(ok.getAttribute("data-ck-acilir-liste"), ""); assert.equal(ok.getAttribute("aria-expanded"), "false");
  assert.equal(ok.getAttribute("aria-controls"), "kr-video-indir-menu"); assert.equal(menu.id, "kr-video-indir-menu"); assert.equal(menu.hidden, true);
  const og = ogeler(menu); assert.deepEqual(og.map((x) => x.textContent), ["Bu kare (PNG)"]); assert.equal(og[0].getAttribute("data-indir"), "kare");
  assert.equal(o.ctx.R.videoB, ana); assert.equal(o.ctx.R.pngB, og[0]); assert.equal(o.ctx.R.indirB, ana);
  ana.click(); og[0].focus(); og[0].click(); assert.deepEqual(o.K.aktar, ["videoAktar", "pngAktar"]); assert.equal(o.doc.activeElement, ok, "Esc / seçim sonrası odak ▾'ya döner");
  /* yalnız bir birincil: ▾ ve menü öğesi birincil değil */
  assert.equal(o.eylem.hepsi().filter((x) => x.hasAttribute("data-birincil") || x.sinifVar("btn-ana")).length, 1);
  /* meşgulken ana tık ve menü pasif (KD aktar kapısı) */
  o.api.mesgul(true, true); assert.ok(pasifMi(ana) && pasifMi(ok) && pasifMi(og[0])); ana.click(); og[0].click(); assert.equal(o.K.aktar.length, 2); o.api.mesgul(false);
  const w = keOrtam({ ext: "webm" }); const ww = w.kur(); assert.equal(ww.ana.textContent, "İndirWebM"); assert.equal(ww.ana.getAttribute("aria-label"), "İndir, video: WebM");
  const e = keOrtam({ en: true }); const ee = e.kur(); assert.equal(ee.ana.getAttribute("aria-label"), "Download, video: MP4"); assert.deepEqual(ogeler(ee.menu).map((x) => x.textContent), ["This frame (PNG)"]);
  assert.equal(ee.ok.getAttribute("aria-label"), "More download options");
});

test("İndir (Video, tarayıcı kaydedemiyor): ana tık kare PNG (kv2ux8: ad 'Bu kareyi indir (PNG)', rozet gizli, neden kit uyarı kutusunda), ▾ yok (tek düğme köşeleri), 'kayıt süresi' bilgisi gizli, neden notu İndir'in açıklaması (TR + EN)", () => {
  const o = keOrtam({ ext: null }); const { g, ana, ok, menu, k } = o.kur();
  assert.equal(ana.textContent, "Bu kareyi indir (PNG)"); assert.equal(ana.getAttribute("aria-label"), null); assert.equal(o.ctx.R.indirEk.hidden, true); assert.equal(ana.getAttribute("data-birincil"), "");
  assert.equal(ok.hidden, true); assert.ok(g.sinifVar("kr-indir-g--tek")); assert.equal(ogeler(menu).length, 0);
  assert.equal(o.ctx.R.videoB, undefined); assert.equal(o.ctx.R.pngB, ana); ana.click(); assert.deepEqual(o.K.aktar, ["pngAktar"]);
  const b = k.querySelector("kr-aktar-bilgi"); assert.equal(b.hidden, true);
  assert.equal(k.querySelector("kr-kayit-yok"), null); const n = o.eylem.querySelector("kr-kayit-yok"); assert.ok(n.sinifVar("ck-uyari") && n.sinifVar("ck-uyari--uyari")); assert.equal(n.id, "kr-video-kayit-yok");
  assert.equal(n.textContent, "Bu tarayıcı video kaydedemiyor.Ekrandaki kareyi PNG olarak indirebilirsin. Video için Chrome ya da Safari’nin güncel sürümünü kullan."); assert.equal(ana.getAttribute("aria-describedby"), "kr-video-kayit-yok");
  assert.equal(k.querySelector("kr-webm-uyari"), null);
  const e = keOrtam({ ext: null, en: true }); const ee = e.kur(); assert.equal(ee.ana.textContent, "Download this frame (PNG)");
  assert.equal(e.eylem.querySelector("kr-kayit-yok").textContent, "This browser can’t record video.You can download the frame on screen as PNG. For video, use an up-to-date Chrome or Safari.");
  /* kit yoksa da ▾ gizli, ana tık çalışır */
  const c = keOrtam({ ck: false }); const cc = c.kur(); assert.equal(cc.ok.hidden, true); assert.ok(cc.g.sinifVar("kr-indir-g--tek")); cc.ana.click(); assert.deepEqual(c.K.aktar, ["videoAktar"]);
});

test("durum bloğu (Video): kart ve 'Diğer indirmeler' başlığı yok; sıra bilgi → kayıt → not → uyarı → hata → [WebM uyarısı]; WebM uyarısı İndir'in açıklaması, eylem satırında değil", () => {
  const o = keOrtam(); const { ana, k } = o.kur();
  assert.ok(k.sinifVar("kr-aktar-durum")); assert.ok(!k.sinifVar("kr-aktar"));
  for (const c of ["kr-aktar-h", "kr-aktar-d", "kr-kaynak", "kr-aktar-png"]) assert.equal(k.querySelector(c), null, c);
  assert.ok(!k.textContent.includes("Diğer indirmeler") && !k.textContent.includes("Bu kareyi PNG indir"));
  const sira = (x) => x.cocuk.map((c) => ["kr-aktar-bilgi", "kr-kayit", "kr-aktar-not", "kr-aktar-uyari", "kr-aktar-hata", "kr-webm-uyari"].find((s) => c.sinifVar(s)));
  assert.deepEqual(sira(k), ["kr-aktar-bilgi", "kr-kayit", "kr-aktar-not", "kr-aktar-uyari", "kr-aktar-hata"]);
  assert.equal(k.querySelector("kr-kayit").hidden, true); assert.equal(ana.getAttribute("aria-describedby"), "kr-video-aktar-bilgi");
  assert.equal(o.eylem.cocuk.length, 1, "aktarKur eylem satırına bir şey eklemez");
  const w = keOrtam({ ext: "webm" }); const ww = w.kur();
  assert.deepEqual(sira(ww.k), ["kr-aktar-bilgi", "kr-kayit", "kr-aktar-not", "kr-aktar-uyari", "kr-aktar-hata", "kr-webm-uyari"]);
  const wu = ww.k.cocuk.at(-1); assert.equal(wu.id, "kr-video-webm"); assert.equal(w.ctx.R.webmU, wu); assert.match(ww.ana.getAttribute("aria-describedby"), /\bkr-video-webm\b/);
  assert.ok(!w.eylem.hepsi().some((x) => x.sinifVar("kr-webm-uyari")));
  /* Görsel aynı: bilgi + not + hata; kayıt, uyarı ve WebM yok */
  const g = keOrtam({ vid: false }); const gg = g.kur(); assert.deepEqual(sira(gg.k), ["kr-aktar-bilgi", "kr-aktar-not", "kr-aktar-hata"]);
});

test("aktarUyari o parametresi: eylem adı (etiket) + ikinci metin eylemi; ikinci tık kutuyu kapatır, odak işin düğmesine; parametresiz çağrı eski 'Yeniden indir' ve tek düğme", () => {
  const o = keOrtam(); const { ana, k } = o.kur(); const uk = k.querySelector("kr-aktar-uyari");
  const d = uk.querySelector("kr-aktar-uyari-d"), d2 = uk.querySelector("kr-aktar-uyari-d2");
  assert.ok(d2.sinifVar("btn-metin") && d2.sinifVar("btn-kucuk"), "ikinci eylem metin düğmesi (amber değil)"); assert.equal(d2.hidden, true);
  let n1 = 0, n2 = 0; const li = new E("button", o.doc, "btn kr-li-ekle"); o.doc.body.appendChild(li);
  o.api.aktarUyari("Kayıt sırasında sekmeden çıktın; videoda takılma olabilir.", "Önizlemeyi izleyip yeniden kaydet ya da bu hâliyle LinkedIn gönderine ekle.", () => n1++, li, { etiket: "Yeniden kaydet", ikinci: { ad: "Bu hâliyle ekle", fn: () => n2++ } });
  assert.equal(uk.hidden, false); assert.equal(d.textContent, "Yeniden kaydet"); assert.equal(d2.hidden, false); assert.equal(d2.textContent, "Bu hâliyle ekle");
  assert.equal(o.K.durum.length, 1, "bir kez duyurur");
  o.ctx.st.mesgul = true; d2.click(); assert.equal(n2, 0); o.ctx.st.mesgul = false;
  d2.focus(); d2.click(); assert.equal(n2, 1); assert.equal(uk.hidden, true); assert.equal(o.doc.activeElement, li);
  o.api.aktarUyari("B", "m", () => n1++, li, { etiket: "Yeniden kaydet", ikinci: { ad: "Bu hâliyle ekle", fn: () => n2++ } }); d.click(); assert.equal(n1, 1); assert.equal(n2, 1);
  /* İndir yolu (kurgu-degis.js videoAktar) parametresiz: eski söz ve tek düğme */
  o.api.aktarUyari("Kayıt sırasında sekmeden çıktın; videoda takılma olabilir.", "Önizlemeyi izleyip gerekirse yeniden indir.", () => n1++, ana);
  assert.equal(d.textContent, "Yeniden indir"); assert.equal(d2.hidden, true); d2.click(); assert.equal(n2, 1, "gizli ikinci eylem çalışmaz");
  o.api.aktarUyari(""); assert.equal(uk.hidden, true);
  const e = keOrtam({ en: true }); const ek = e.kur().k; assert.equal(ek.querySelector("kr-aktar-uyari-d").textContent, "Download again");
});

test("Görsel İndir ▾ değişmedi: seçenek listesi ve ana tık (gkux16/17); Video listesi ayrı (VINDIR)", () => {
  assert.ok(KE.includes("function secenekler(tek){if(VID)return vidFormat()?VINDIR:VINDIR.slice(1);return tek?[INDIR[2],INDIR[0]]:INDIR}"));
  assert.ok(KE.includes("var VINDIR=[\n  {id:'video',fn:'videoAktar',ref:'videoB'},\n  {id:'kare',fn:'pngAktar',ref:'pngB',ikon:'resim',ad:T('Bu kare (PNG)','This frame (PNG)')}\n];"));
  const g = keOrtam({ vid: false }); const gg = g.kur(); gg.ana.click(); assert.deepEqual(g.K.aktar, ["pdfAktar"]);
  assert.deepEqual(ogeler(gg.menu).map((x) => x.textContent), ["PDFtek dosya, LinkedIn belgesi için", "Tüm slaytlar (PNG)2 dosya, Instagram için", "Bu slayt (PNG)1. slayt"]);
  assert.equal(gg.ana.textContent.startsWith("İndir"), true);
});

/* ---------- studyo-kurgu ---------- */
test("KU yerleşim: İndir ▾ iki sayfada eylemKur'da; durum bloğu eylem satırının hemen altında (şeritten önce); 'Diğer indirmeler' kartı yok; kaynak bloğu iki sayfada Gönderi açıklamasının önünde", () => {
  assert.ok(islev(KU, "eylemKur").includes("\n  ey.appendChild(indirKur());\n") && !KU.includes("if(!VID)ey.appendChild(indirKur())"));
  const sk = islev(KU, "sahneKur"), ie = sk.indexOf("k.appendChild(eylemKur());"), ia = sk.indexOf("k.appendChild(aktarKur());"), io = sk.indexOf("k.appendChild(kirpNotKur());"), is = sk.indexOf("var sr=el('ol','kr-serit');");
  assert.ok(ie > 0 && ie < ia && ia < io && io < is, "eylem → durum → oran notu → şerit");
  assert.equal((sk.match(/aktarKur\(\)/g) || []).length, 1); assert.ok(!/if\(VID\)k\.appendChild\(aktarKur/.test(KU) && !/if\(!VID\)k\.appendChild\(aktarKur/.test(KU));
  const ik = KU.indexOf("  pn.appendChild(kaynakKur());"), ia2 = KU.indexOf("pn.appendChild(grup('aciklama'"), iel = KU.lastIndexOf("  }else{", ik);
  assert.ok(ik > 0 && ik < ia2, "kaynak açıklamadan önce"); assert.equal((KU.match(/kaynakKur\(\)/g) || []).length, 1, "tek çağrı (iki dalın dışında)");
  assert.ok(KU.slice(iel, ik).includes("\n  }\n"), "if/else dışında");
  const kod = (x) => x.replace(/\/\*[\s\S]*?\*\//g, ""); /* yorumlar geçmişi anlatır */
  assert.ok(!kod(KU).includes("Diğer indirmeler") && !kod(KE).includes("Diğer indirmeler") && !kod(KE).includes("Other downloads") && !/kr-aktar-h\b/.test(kod(KE)));
});

function bilgiOrtam({ vid = true, en = false, ext = "mp4", ses = {}, sahne = 5 } = {}) {
  const R = { aktarBilgi: { textContent: "", hidden: false }, sesAc: { checked: ses.kutu !== false } };
  const tampon = ses.tampon || [];
  const st = { tek: false, toplam: 15, t: { aspect: vid ? "9:16" : "4:5" }, ses: { acik: !!ses.acik }, sahneler: Array.from({ length: sahne }, (_, i) => ({ i })) };
  const c = { R, st, VID: vid, EN: en, T: en ? TEN : T, sn: (x) => x + (en ? " s" : " sn"), M: { aspects: { "9:16": [1080, 1920], "4:5": [1080, 1350] }, videoFormat: () => (ext ? { ext } : null) },
    KS: { SES: ses.SES === undefined ? { durum: "acik", iptal: null } : ses.SES, sesEksik: () => (ses.eksik || []) }, sesTampon: (s) => (tampon.includes(s.i) ? {} : null) };
  vm.createContext(c); vm.runInContext(islev(KU, "aktarBilgiYaz") + islev(KU, "sesBilgi") + "\nthis.yaz=aktarBilgiYaz;", c);
  c.yaz(); return R.aktarBilgi;
}
test("aktarBilgiYaz (Video): tekrar yok — 'Kayıt videonun süresi kadar sürer (15 sn) · sesli/sessiz'; ses durumu Ses kartından; kayıt yoksa satır gizli; Görsel'de satır yok (TR + EN)", () => {
  assert.equal(bilgiOrtam().textContent, "Kayıt videonun süresi kadar sürer (15 sn) · sessiz", "seslendirme kapalı");
  const hepsi = [0, 1, 2, 3, 4];
  assert.equal(bilgiOrtam({ ses: { acik: true, tampon: hepsi } }).textContent, "Kayıt videonun süresi kadar sürer (15 sn) · sesli");
  assert.equal(bilgiOrtam({ ses: { acik: true, tampon: [0, 1, 2], eksik: [3, 4] } }).textContent, "Kayıt videonun süresi kadar sürer (15 sn) · 2 sahne sessiz");
  assert.equal(bilgiOrtam({ ses: { acik: true, tampon: [], eksik: hepsi } }).textContent, "Kayıt videonun süresi kadar sürer (15 sn) · sessiz", "hiç ses yok");
  assert.equal(bilgiOrtam({ ses: { acik: true, tampon: hepsi, SES: { durum: "acik", iptal: {} } } }).textContent, "Kayıt videonun süresi kadar sürer (15 sn) · ses hazırlanıyor");
  assert.equal(bilgiOrtam({ ses: { acik: true, tampon: hepsi, kutu: false } }).textContent, "Kayıt videonun süresi kadar sürer (15 sn) · sessiz", "Ses kutusu kapalı");
  assert.equal(bilgiOrtam({ ses: { acik: true, tampon: hepsi, SES: { durum: "kapali" } } }).textContent, "Kayıt videonun süresi kadar sürer (15 sn) · sessiz", "ses hizmeti kapalı");
  assert.equal(bilgiOrtam({ en: true, ses: { acik: true, tampon: hepsi } }).textContent, "Recording takes as long as the video (15 s) · with sound");
  assert.equal(bilgiOrtam({ en: true }).textContent, "Recording takes as long as the video (15 s) · silent");
  assert.equal(bilgiOrtam({ en: true, ses: { acik: true, tampon: [0], eksik: [1, 2, 3, 4] } }).textContent, "Recording takes as long as the video (15 s) · 4 scenes silent");
  assert.equal(bilgiOrtam({ en: true, ses: { acik: true, tampon: [0, 1, 2, 3], eksik: [4] } }).textContent, "Recording takes as long as the video (15 s) · 1 scene silent");
  const y = bilgiOrtam({ ext: null }); assert.equal(y.hidden, true); assert.equal(y.textContent, "", "kayıt süresi bilgisi yok");
  for (const b of [bilgiOrtam(), bilgiOrtam({ en: true })]) assert.ok(!/1080|1920|×/.test(b.textContent), "oran/çözünürlük meta satırında, burada tekrar yok");
  const g = bilgiOrtam({ vid: false }); assert.equal(g.textContent, ""); assert.equal(g.hidden, true, "dalga3c: Görsel'de alttaki ölçü satırı yok");
  assert.equal(bilgiOrtam({ vid: false, en: true }).textContent, "");
  /* ozetYaz ve ses listesi geldiğinde tazelenir; KS dokunulmadı (sesOzet dışa açılmadı, SES/sesEksik zaten açık) */
  assert.ok(islev(KU, "ozetYaz").includes("\n  aktarBilgiYaz();\n}"));
  assert.ok(KU.includes("seslerAl().then(function(){if(st&&R.sesGrup===sg){sesYaz();aktarBilgiYaz();"));
  assert.ok(KS.includes("get SES(){return SES}") && KS.includes("sesEksik:sesEksik,"), "KS.SES ve KS.sesEksik zaten dışa açık");
});

test("ozetYaz meta (AK-D1 eki): Video '5 sahne · 15 sn' + .kr-meta-ek (' · 9:16 · 1080×1920', ≤600'de gizli); Görsel satırı aynı", () => {
  const oz = islev(KU, "ozetYaz");
  assert.ok(oz.includes("if(VID){R.meta.textContent=birim(st.sahneler.length)+' · '+sn(st.toplam);R.meta.appendChild(el('span','kr-meta-ek',oe))}else R.meta.textContent=birim(st.sahneler.length)+oe;"));
  assert.ok(oz.includes("var a=M.aspects[st.t.aspect],oe=' · '+st.t.aspect+' · '+a[0]+'×'+a[1];"));
  const m = VC.indexOf("@media (max-width:600px){"), son = VC.indexOf("\n}", m);
  assert.ok(m > 0 && VC.slice(m, son).includes('body[data-studyo="video"] #icerik .st-onizle .kr-sahne-k .kr-meta-ek{display:none}'), "telefonda ek gizli");
  assert.ok(!/kr-meta-ek/.test(oku("assets/studyo-gorsel.css")), "Görsel'de ek yok");
});

function liOrtam({ en = false } = {}) {
  const K = { uyari: [], gonder: 0, mesgul: [], liEkle: 0, pasif: [] };
  const st0 = { mesgul: false };
  let anlik = { j: "{}", r: [1, 2] };
  const c = { T: en ? TEN : T, st: st0, KE: { aktarUyari: (b, m, fn, odak, o) => K.uyari.push({ b, m, fn, odak, o }) }, liEkle: () => K.liEkle++,
    mesgul: (v, kisa) => K.mesgul.push([v, !!kisa]), pasif: (b, v) => K.pasif.push(v), liGonder: () => { K.gonder++; return Promise.resolve(); }, liAnlik: () => anlik };
  vm.createContext(c); vm.runInContext(islev(KU, "liGizliUyar") + islev(KU, "liAyni") + "\nthis.f=liGizliUyar;", c);
  const b = { setAttribute() {}, removeAttribute() {} };
  const bas = () => c.f(b, {}, {}, {}, st0, anlik);
  return { c, K, b, st0, bas, degis: (x) => { anlik = x; } };
}
test("liGizliUyar: gizli sekmede kayıt → yönlendirme yok; uyarı 'Yeniden kaydet' / 'Bu hâliyle ekle'; değişmemişse ekler, kurgu değiştiyse eski kaydı götürmez (TR + EN)", async () => {
  const o = liOrtam(); o.bas();
  const u = o.K.uyari[0]; assert.equal(u.b, "Kayıt sırasında sekmeden çıktın; videoda takılma olabilir."); assert.equal(u.m, "Önizlemeyi izleyip yeniden kaydet ya da bu hâliyle LinkedIn gönderine ekle.");
  assert.equal(u.odak, o.b); assert.equal(u.o.etiket, "Yeniden kaydet"); assert.equal(u.o.ikinci.ad, "Bu hâliyle ekle"); assert.equal(o.K.gonder, 0, "yönlendirme yok");
  u.fn(); assert.equal(o.K.liEkle, 1, "Yeniden kaydet kaydı baştan alır");
  u.o.ikinci.fn(); await Promise.resolve(); assert.equal(o.K.gonder, 1); assert.deepEqual(o.K.mesgul[0], [true, true], "kısa iş (İptal yok)");
  /* kurgu değiştiyse (metin ya da görsel nesnesi) eski kayıt gitmez */
  const d = liOrtam(); d.bas(); d.degis({ j: "{\"x\":1}", r: [1, 2] }); d.K.uyari[0].o.ikinci.fn();
  assert.equal(d.K.gonder, 0); assert.equal(d.K.uyari[1].b, "Kayıttan sonra videoyu değiştirdin; bu kayıt güncel değil."); assert.equal(d.K.uyari[1].m, "Güncel hâli için yeniden kaydet.");
  assert.equal(d.K.uyari[1].o.etiket, "Yeniden kaydet"); assert.equal(d.K.uyari[1].o.ikinci, undefined);
  const r = liOrtam(); r.bas(); r.degis({ j: "{}", r: [1, 3] }); r.K.uyari[0].o.ikinci.fn(); assert.equal(r.K.gonder, 0, "görsel/klip nesnesi değişti");
  /* meşgulken ya da yeni kurguda bir şey yapmaz */
  const m = liOrtam(); m.bas(); m.st0.mesgul = true; m.K.uyari[0].o.ikinci.fn(); assert.equal(m.K.gonder, 0);
  const n = liOrtam(); n.bas(); n.c.st = { mesgul: false }; n.K.uyari[0].o.ikinci.fn(); assert.equal(n.K.gonder, 0);
  const e = liOrtam({ en: true }); e.bas(); const ue = e.K.uyari[0];
  assert.equal(ue.b, "You left this tab during recording; the video may stutter."); assert.equal(ue.o.etiket, "Record again"); assert.equal(ue.o.ikinci.ad, "Attach as it is");
});

test("liEkle: kvux4'ün tek gizli sekme yardımcısı (KE.gizliIzle) kayıtla başlar, her yolda biter; gizlendiyse liGizliUyar, değilse liGonder (eski yönlendirme)", () => {
  const li = islev(KU, "liEkle");
  assert.ok(li.includes("    gz=KE.gizliIzle();an=liAnlik();\n    is=M.exportVideo("), "kayıt başlarken (yalnız Video)");
  assert.ok(li.includes("var gizli=gz?gz.bitir():false;gz=null;"));
  assert.ok(li.includes("    if(gizli&&st===st0){liGizliUyar(b,c,k,j,st0,an);return}\n    return liGonder(c,k,j);"));
  assert.ok(li.includes("if(gz){gz.bitir();gz=null}"), "hata/iptalde dinleyici kalkar");
  assert.ok(li.indexOf("KE.kayitBitti()") < li.indexOf("liGizliUyar("), "kvux6: kilit uyarıdan önce kalkar");
  const lg = islev(KU, "liGonder"); assert.ok(lg.includes("location.href=(j.dil==='en'?'/en/':'/')+'?ek='+encodeURIComponent(k.id);"));
  assert.equal((KD.match(/gizliIzle\(\)/g) || []).length, 1, "KD'de yalnız videoAktar");
  assert.ok(KE.includes("function gizliIzle(") && (KU.match(/KE\.gizliIzle\(\)/g) || []).length === 1);
});

test("liAnlik/liAyni: kurgunun hâli metin + nesne başvurusu; aynı hâl eşit, metin ya da görsel nesnesi değişince farklı", () => {
  const img = {}, img2 = {}; let p;
  const c = { proje: () => JSON.parse(JSON.stringify(p), (k, v) => v) };
  c.proje = () => ({ logo: p.logo, bgImage: p.bgImage, title: p.title, scenes: p.scenes.map((s) => ({ text: s.text, image: s.image, audio: s.audio })) });
  vm.createContext(c); vm.runInContext(islev(KU, "liAnlik") + islev(KU, "liAyni") + "\nthis.a=liAnlik;this.e=liAyni;", c);
  p = { logo: null, bgImage: null, title: "x", scenes: [{ text: "a", image: img, audio: null }] }; const a1 = c.a();
  assert.equal(c.e(a1, c.a()), true);
  p.scenes[0].text = "b"; assert.equal(c.e(a1, c.a()), false); p.scenes[0].text = "a";
  p.scenes[0].image = img2; assert.equal(c.e(a1, c.a()), false); p.scenes[0].image = img;
  assert.equal(c.e(a1, c.a()), true); assert.equal(c.e(null, a1), false);
});

/* ---------- studyo-video.css ---------- */
test("VC: eski .kr-aktar kart kuralı yok; ızgarada durum bloğu 3. satır (eylemin altı), şerit 4.; uyarı/WebM kutusunda kit renkleri; kayıt sürerken süre bilgisi gizli", () => {
  assert.ok(!/\.kr-sahne-k \.kr-aktar\{/.test(VC) && !/\.kr-sahne-k>\.kr-aktar\{/.test(VC), "eski kart kuralı kalktı");
  assert.ok(VC.includes('  body[data-studyo="video"] #icerik .st-onizle .kr-sahne-k>.kr-aktar-durum{grid-row:3}\n'));
  assert.match(VC, /\n  body\[data-studyo="video"\] #icerik \.st-onizle \.kr-sahne-k>\.kr-serit\{[^}]*;grid-row:4\}/);
  assert.ok(!VC.includes(".kr-sahne-k>.kr-serit{grid-row:3}") && !VC.includes(".kr-sahne-k>.kr-aktar{grid-row:4}"));
  assert.ok(VC.includes('body[data-studyo="video"] #icerik .st-onizle .kr-sahne-k .kr-aktar-durum>:is(.kr-aktar-uyari,.kr-webm-uyari){--ink:var(--ck-fg);--ink2:var(--ck-fg-2);--line:var(--ck-line-strong);--yuzey-hover:var(--ck-hover);--ck-focus:var(--ck-fg);--focus:var(--ck-focus)}'));
  assert.ok(VC.includes('body[data-studyo="video"] #icerik .st-onizle .kr-sahne-k .kr-aktar-durum>.kr-aktar-bilgi:has(~.kr-kayit:not([hidden])){display:none}'));
  /* hata kutusu eşlemesi studyo-kurgu.css'te (dokunulmadı) */
  assert.ok(KC.includes(".kr-aktar-durum"));
});

/* ---------- inceleme düzeltmeleri ---------- */
test("inceleme #4: LinkedIn 'Yeniden kaydet' ikonu 'tekrar' (indirme değil); parametresiz çağrıda 'indir' geri gelir; düğmede tek ikon", () => {
  const o = keOrtam(); const { ana, k } = o.kur(); const d = k.querySelector("kr-aktar-uyari").querySelector("kr-aktar-uyari-d");
  const ik = () => d.cocuk.filter((c) => c.tagName === "SVG");
  assert.deepEqual(ik().map((c) => c.attrs["data-ik"]), ["indir"]);
  o.api.aktarUyari("B", "m", () => {}, ana, { etiket: "Yeniden kaydet", ikinci: { ad: "Bu hâliyle ekle", fn() {} } });
  assert.deepEqual(ik().map((c) => c.attrs["data-ik"]), ["tekrar"]); assert.equal(d.cocuk[0], ik()[0], "ikon metnin önünde"); assert.equal(d.textContent, "Yeniden kaydet");
  o.api.aktarUyari("B", "m", () => {}, ana); assert.deepEqual(ik().map((c) => c.attrs["data-ik"]), ["indir"]); assert.equal(d.textContent, "Yeniden indir");
});
test("inceleme #1: kayıt bloğu açılınca görünür alana kaydırılır (mesgul(true) adımı bitince, yalnız kayıt kilidinde); kısa işte ve Görsel'de kaydırma yok; telefonda alt çubuk payı", async () => {
  const o = keOrtam(); o.kur(); const ky = o.ctx.R.kayit; const kay = []; ky.scrollIntoView = (x) => kay.push(x);
  o.api.mesgul(true); ky.hidden = false; await Promise.resolve(); await Promise.resolve();
  assert.equal(kay.length, 1); assert.deepEqual([kay[0].block, kay[0].behavior], ["nearest", "auto"], "AZ: anında");
  ky.hidden = true; o.api.mesgul(false);
  o.api.mesgul(true, true); await Promise.resolve(); await Promise.resolve(); assert.equal(kay.length, 1, "kısa iş (kare PNG) kayıt bloğunu açmaz, kaydırmaz"); o.api.mesgul(false);
  const g = keOrtam({ vid: false }); g.kur(); const gk = g.ctx.R.kayit; let n = 0; if (gk) { gk.scrollIntoView = () => n++; } g.api.mesgul(true); await Promise.resolve(); assert.equal(n, 0, "Görsel");
  assert.ok(islev(KE, "kayitGor").includes("if(!KL||!k||k.hidden||!k.scrollIntoView)return;"));
  assert.ok(VC.includes('  body[data-studyo="video"] #icerik .st-onizle .kr-sahne-k .kr-aktar-durum>.kr-kayit{scroll-margin-bottom:calc(var(--alt-bar) + env(safe-area-inset-bottom,0px) + var(--cerez-h,0px) + var(--s4))}'));
  const kk = VC.indexOf(".kr-aktar-durum>.kr-kayit{scroll-margin-bottom"), m = VC.lastIndexOf("\n@media ", kk); assert.ok(m > 0 && VC.startsWith("\n@media (max-width:600px){\n", m) && !VC.slice(m, kk).includes("\n}"), "≤600 bloğunda");
});
test("inceleme #3: seslendirme başlayınca/bitince bilgi satırı tazelenir (KS.sesIzle → aktarBilgiYaz; KS değişmedi)", () => {
  assert.ok(KU.includes("ctx.KS=KS;ctx.KE=KE;\n/* kvux13 inceleme #3:") && KU.includes("if(typeof KS.sesIzle==='function')KS.sesIzle(function(){aktarBilgiYaz()});"));
  assert.ok(/function sesIzle\(f\)/.test(KS) && KS.includes("if(izSon!==is){izSon=is;sesIzleyenler()}"));
  assert.ok(islev(KU, "aktarBilgiYaz").startsWith("function aktarBilgiYaz(){\n  if(!R.aktarBilgi||!st)return;"), "kurgu yokken (ilk yükleme) erken döner");
});

/* ---------- ?v ---------- */
const HTML = { "video.html": 1, "en/video.html": 1, "gorsel.html": 0, "en/visual.html": 0 };
test("?v: studyo-kurgu.js f56, studyo-kurgu-ek.js f23 (Video + Görsel), studyo-video.css f35 (Video); eski sürüm hiçbir yerde kalmadı", () => {
  for (const [h, vid] of Object.entries(HTML)) {
    const s = oku(h);
    assert.ok(s.includes("/assets/studyo-kurgu.js?v=f100\""), h + " kurgu"); assert.ok(s.includes("/assets/studyo-kurgu-ek.js?v=f48\""), h + " ek");
    if (vid) assert.ok(s.includes("/assets/studyo-video.css?v=f57\""), h + " vc");
  }
  const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url), eski = /studyo-kurgu\.js\?v=f5[0-5]\b|studyo-kurgu-ek\.js\?v=f(1\d|2[012])\b|studyo-video\.css\?v=f(2\d|3[0-4])\b/;
  const gez = (d) => readdirSync(new URL(d, kok), { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? (["assets", "kit", "node_modules"].includes(x.name) ? [] : gez(d + x.name + "/")) : x.name.endsWith(".html") ? [d + x.name] : []));
  for (const f of gez("")) assert.ok(!eski.test(readFileSync(new URL(f, kok), "utf8")), f);
});
