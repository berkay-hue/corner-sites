// node --test src/studyo-kv2ux8.test.mjs — 30.12 Kısa video kv2ux8 · İndirme ve ses durumları [KE + KS].
//   1 [cikis 6.1]  ilerlemede kalan süre: "%16 · yaklaşık 13 sn kaldı" (yalnız görünür); meşgul düğmenin etiketi değişmez.
//   2 [cikis 7.1]  tarayıcı video kaydedemiyorsa neden İndir'in hemen altında ck-uyari; düğme "Bu kareyi indir (PNG)".
//   3 [cikis 7.2]  kayıt hatasında ikinci eylem "Bu kareyi indir (PNG)"; metinler tek kareden söz eder (Görsel'de çoğul kalır).
//   4 [sahne 10.1] ses hatası kutuda: aynı metin + "Kod:" + "Yeniden dene"; yeniden deneme bugünkü hak onayından geçer.
//   5 [sahne 10.3] "▶ ile dinle" yerine "Sesli önizlemeyi aç": baştan, sesli oynatır ve önizlemeye kaydırır.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KE = oku("assets/studyo-kurgu-ek.js");
const KSK = oku("assets/studyo-kurgu-ses.js");
const T = (tr, en) => tr;
const TEN = (tr, en) => en;
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- sahte DOM (kvux6 deseni + details/summary, dialog) ---------- */
class E {
  constructor(tag, doc, cls) { this.tagName = String(tag).toUpperCase(); this.doc = doc; this.className = cls || ""; this.cocuk = []; this.attrs = {}; this.hidden = false; this.parentNode = null; this.dinle = {}; this._t = ""; this.style = { setProperty() {} }; }
  get textContent() { return this._t + this.cocuk.map((c) => c.textContent).join(""); }
  set textContent(v) { this._t = String(v == null ? "" : v); this.cocuk = []; }
  get id() { return this.attrs.id || ""; }
  set id(v) { this.attrs.id = String(v); }
  get children() { return this.cocuk.filter((c) => c.tagName !== "#TEXT"); }
  get firstChild() { return this.cocuk[0] || null; }
  get nextSibling() { const p = this.parentNode; if (!p) return null; return p.cocuk[p.cocuk.indexOf(this) + 1] || null; }
  get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return x === this.doc.body; }
  get classList() { const e = this; return { add: (...c) => { for (const k of c) if (!e.sinifVar(k)) e.className = (e.className + " " + k).trim(); }, remove: (...c) => { e.className = e.className.split(/\s+/).filter((x) => !c.includes(x)).join(" "); }, toggle: (k, v) => { if (v === undefined ? !e.sinifVar(k) : v) e.classList.add(k); else e.classList.remove(k); }, contains: (k) => e.sinifVar(k) }; }
  sinifVar(k) { return this.className.split(/\s+/).includes(k); }
  appendChild(c) { if (c.parentNode) c.parentNode.cocuk = c.parentNode.cocuk.filter((x) => x !== c); c.parentNode = this; this.cocuk.push(c); return c; }
  insertBefore(c, ref) { if (!ref) return this.appendChild(c); if (c.parentNode) c.parentNode.cocuk = c.parentNode.cocuk.filter((x) => x !== c); c.parentNode = this; this.cocuk.splice(this.cocuk.indexOf(ref), 0, c); return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  click() { const ev = { target: this, preventDefault() {} }; (this.dinle.click || []).forEach((f) => f(ev)); return ev; }
  focus() { this.doc.activeElement = this; }
  scrollIntoView() { this.kaydi = (this.kaydi || 0) + 1; }
  contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; }
  hepsi() { return this.cocuk.flatMap((c) => [c, ...c.hepsi()]); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) {
    if (sel === "details" || sel === "summary") return this.hepsi().filter((e) => e.tagName === sel.toUpperCase());
    if (sel === "a:not([hidden])") return this.hepsi().filter((e) => e.tagName === "A" && !e.hidden);
    if (sel === "button") return this.hepsi().filter((e) => e.tagName === "BUTTON");
    const bv = /^button\[value="(\w+)"\]$/.exec(sel); if (bv) return this.hepsi().filter((e) => e.tagName === "BUTTON" && e.attrs.value === bv[1]);
    const k = sel.replace(/^\./, ""); return this.hepsi().filter((e) => e.sinifVar(k));
  }
}
function belge() {
  const doc = { activeElement: null, hidden: false, dinle: {} };
  doc.body = new E("body", doc); doc.activeElement = doc.body;
  doc.createElement = (t) => new E(t, doc);
  doc.createElementNS = (ns, t) => new E(t, doc);
  doc.createTextNode = (t) => { const x = new E("#text", doc); x._t = String(t); return x; };
  doc.getElementById = (id) => doc.body.hepsi().find((e) => e.id === id) || null;
  doc.querySelector = () => null;
  doc.querySelectorAll = (sel) => (sel === "dialog.ck-modal" ? doc.body.hepsi().filter((e) => e.tagName === "DIALOG" && e.sinifVar("ck-modal")) : []);
  doc.addEventListener = (t, f) => { (doc.dinle[t] = doc.dinle[t] || []).push(f); };
  doc.removeEventListener = () => {};
  return doc;
}
const el = (doc) => (tag, cls, metin) => { const e = new E(tag, doc, cls); if (metin != null) e.textContent = metin; return e; };
const dugmeF = (doc) => (cls, ik, metin, etiket) => { const b = new E("button", doc, "btn " + cls); if (metin) b.appendChild(new E("span", doc)).textContent = metin; if (etiket) b.setAttribute("aria-label", etiket); return b; };
const pasif = (b, x) => { if (!b) return; if (x) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled"); };
const pasifMi = (b) => b.getAttribute("aria-disabled") === "true";
const dby = (b, id, on) => { if (!b || !id) return; const l = (b.getAttribute("aria-describedby") || "").split(/\s+/).filter((x) => x && x !== id); if (on) l.push(id); if (l.length) b.setAttribute("aria-describedby", l.join(" ")); else b.removeAttribute("aria-describedby"); };

/* ---------- KS (studyo-kurgu-ses.js) gerçek sesKartKur + sesYaz + sesHazirMi; ck dialogu sahte (returnValue ile) ---------- */
function ksOrtam({ en = false, sesAcik = true, hazir = 3, n = 5, kit = true, format = true, hak = {} } = {}) {
  const doc = belge(), K = { durum: [], dialog: [], ctxUyan: 0 };
  const st = { mesgul: false, iptal: null, ses: { acik: sesAcik, id: en ? "en-US-Kadin" : "tr-TR-Kadin", rid: "", ridSon: 0 }, sahneler: Array.from({ length: n }, (_, i) => ({ text: "s" + i, secs: 3 })) };
  const R = {};
  const eylem = doc.body.appendChild(new E("div", doc, "kr-eylem"));
  const videoB = eylem.appendChild(new E("button", doc, "btn kr-indir-d")); R.videoB = videoB; R.eylem = eylem;
  const ok = eylem.appendChild(new E("div", doc, "kr-oran-k")); R.oranSel = ok.appendChild(new E("select", doc, "kr-oran-sec"));
  const nedenP = (id, sonra, m, on) => { let p = doc.getElementById(id); if (!p) { if (!on || !sonra || !sonra.parentNode) return null; p = new E("p", doc, "ipucu st-neden"); p.id = id; sonra.parentNode.insertBefore(p, sonra.nextSibling); } if (p.textContent !== m) p.textContent = m; p.hidden = !on; return p; };
  const grup = (ad, baslik, ic) => { const g = new E("details", doc, "st-acilir kr-grup"); g.open = false; g.setAttribute("data-grup", ad); const s = g.appendChild(new E("summary", doc)); s.textContent = baslik; R["oz_" + ad] = s.appendChild(new E("span", doc, "st-ozet")); g.appendChild(ic); return g; };
  let cevap = null;
  const window = { Studyo: {} };
  if (kit) {
    window.ck = { onayla: () => Promise.resolve(false) };
    /* kit gibi: Vazgeç (iptal) ve Onayla (tamam) düğmeleri; zemin tıkı returnValue 'iptal' verir ama düğmeye basılmaz */
    window.ckOdak = { onayDialog: (o) => { K.dialog.push(o); const dl = doc.body.appendChild(new E("dialog", doc, "ck-modal")); dl.returnValue = "";
      const ib = dl.appendChild(new E("button", doc, "ck-btn ck-btn--ikincil")); ib.setAttribute("value", "iptal"); const tb = dl.appendChild(new E("button", doc, "ck-btn ck-btn--birincil")); tb.setAttribute("value", "tamam");
      return new Promise((r) => { cevap = (v) => { if (v === "iptal") ib.click(); if (v === "tamam") tb.click(); dl.returnValue = v === "zemin" ? "iptal" : v; r(v === "tamam"); }; }); } };
  }
  const ctx = { EN: en, MOD: "video", VID: true, T: en ? TEN : T, d: doc, el: el(doc), dugme: dugmeF(doc), ikon: () => new E("svg", doc), pasif, pasifMi, dby, nedenP, grup, ipucuVer() {}, guncelle() {}, bul: (l, id) => l.find((x) => x.id === id) || null,
    dk: (x) => String(x), girisYol: () => "/giris", hesapYolu: () => "/hesap", tekil: (i) => i + 1 + ". sahne", sesOlustur() { K.olustur = (K.olustur || 0) + 1; if (K.basla) K.basla(); },
    S: { durum: (m) => K.durum.push(m), azHareket: () => true, hak: () => hak }, M: { audioContext: () => ({ state: "running" }), videoFormat: () => (format ? { ext: "mp4" } : null) },
    get st() { return st; }, get R() { return R; } };
  vm.runInNewContext(KSK, { window, Promise, setTimeout, clearTimeout, Date, Array, Object, JSON, String, Math });
  const ks = window.Studyo.kurguSes(ctx); ctx.KS = ks;
  ks.SES.durum = "acik";
  const kart = doc.body.appendChild(ks.sesKartKur()); R.sesGrup = kart;
  for (let i = 0; i < hazir; i++) ks.SES.tampon[st.ses.id + "|s" + i] = { duration: 2 };
  ks.sesYaz();
  return { ks, ctx, st, R, doc, K, videoB, cevap: (v) => cevap(v), window };
}
/* ---------- KE (studyo-kurgu-ek.js) ---------- */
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
const eylemSira = (e) => e.cocuk.map((c) => c.className.split(" ").find((x) => /^kr-/.test(x)));

test("1) ilerleme: yüzde + kalan süre (TR + EN); süre bilinmiyorsa ve biterken yalnız yüzde; duyurulmaz, İndir'in adı değişmez", () => {
  const o = keOrtam(); const { ana, k } = o.kur(); o.ctx.st.toplam = 15;
  const y = o.ctx.R.yuzde, c = o.ctx.R.cubuk, ad = ana.textContent;
  o.api.mesgul(true, true);
  o.api.ilerleYaz(0.16); assert.equal(y.textContent, "%16 · yaklaşık 13 sn kaldı"); assert.equal(c.getAttribute("aria-valuenow"), "16");
  assert.equal(ana.textContent, ad, "meşgul düğmenin etiketi değişmez");
  o.api.ilerleYaz(0); assert.equal(y.textContent, "%0 · yaklaşık 15 sn kaldı");
  o.api.ilerleYaz(0.97); assert.equal(y.textContent, "%97 · yaklaşık 1 sn kaldı");
  o.api.ilerleYaz(1); assert.equal(y.textContent, "%100");
  o.api.ilerleYaz(7); assert.equal(y.textContent, "%100"); o.api.ilerleYaz(undefined); assert.equal(c.getAttribute("aria-valuenow"), "0");
  delete o.ctx.st.toplam; o.api.ilerleYaz(0.5); assert.equal(y.textContent, "%50");
  assert.deepEqual(o.K.durum, [], "kalan süre duyurulmaz");
  let x = y; while (x && x !== k.parentNode) { assert.ok(!["status", "alert"].includes(x.getAttribute("role")) && !x.getAttribute("aria-live"), "kalan süre canlı bölgede değil"); x = x.parentNode; }
  const e = keOrtam({ en: true }); e.kur(); e.ctx.st.toplam = 15; e.api.ilerleYaz(0.16); assert.equal(e.ctx.R.yuzde.textContent, "16% · about 13 s left");
});

test("2) kayıt desteklenmiyor: neden İndir'in hemen altındaki kit uyarısında, düğme 'Bu kareyi indir (PNG)' (TR + EN); destek varsa ve Görsel'de eskisi gibi", () => {
  const o = keOrtam({ ext: null }); const son = o.eylem.appendChild(new E("button", o.doc, "btn kr-yayinla")); o.eylem.cocuk = []; son.parentNode = null;
  const { g, ana, k } = (() => { const g = o.api.indirKur(); o.eylem.appendChild(g); o.eylem.appendChild(son); const k = o.api.aktarKur(); o.doc.body.appendChild(k); return { g, ana: g.cocuk[0], k }; })();
  assert.deepEqual(eylemSira(o.eylem), [g.className.split(" ").find((x) => /^kr-/.test(x)), "kr-kayit-yok", "kr-yayinla"], "neden İndir'in hemen ardında, Yayınla'dan önce");
  const n = o.eylem.querySelector(".kr-kayit-yok");
  assert.ok(n.sinifVar("ck-uyari") && n.sinifVar("ck-uyari--uyari")); assert.equal(n.querySelector(".ck-uyari__baslik").textContent, "Bu tarayıcı video kaydedemiyor.");
  assert.equal(n.querySelector(".ck-uyari__metin").textContent, "Ekrandaki kareyi PNG olarak indirebilirsin. Video için Chrome ya da Safari’nin güncel sürümünü kullan.");
  assert.equal(n.getAttribute("role"), null); assert.equal(ana.getAttribute("aria-describedby"), n.id);
  assert.equal(ana.textContent, "Bu kareyi indir (PNG)"); assert.equal(ana.getAttribute("aria-label"), null, "görünen metin = ad"); assert.equal(o.ctx.R.indirEk.hidden, true);
  assert.equal(k.querySelector(".kr-kayit-yok"), null, "neden iki yerde değil"); ana.click(); assert.deepEqual(o.K.aktar, ["pngAktar"]);
  const e = keOrtam({ ext: null, en: true }); const ee = e.kur(); assert.equal(ee.ana.textContent, "Download this frame (PNG)");
  assert.equal(e.eylem.querySelector(".kr-kayit-yok").textContent, "This browser can’t record video.You can download the frame on screen as PNG. For video, use an up-to-date Chrome or Safari.");
  const v = keOrtam(); const vv = v.kur(); assert.equal(vv.ana.textContent, "İndirMP4"); assert.equal(v.eylem.querySelector(".kr-kayit-yok"), null);
  const gr = keOrtam({ vid: false, ext: null }); const gg = gr.kur(); assert.ok(gg.ana.textContent.startsWith("İndir") && !/kareyi/i.test(gg.ana.textContent)); assert.equal(gr.eylem.querySelector(".kr-kayit-yok"), null);
});

test("3) kayıt hatası: ikinci eylem 'Bu kareyi indir (PNG)' yalnız kayıt kodlarında; basınca pngAktar, odak İndir'e; metinler tekil, Görsel çoğul", () => {
  const o = keOrtam(); const { ana, k } = o.kur(); const kare = () => k.querySelector(".kr-aktar-kare"), kutu = k.querySelector(".kr-aktar-hata");
  for (const kod of ["video_unsupported", "empty_video", "kodek", "tuval", "kayit_hata"]) {
    o.api.aktarHata("Video kaydedilemedi.", o.api.hataMetni({ message: kod }), kod, null, ana); assert.equal(kutu.hidden, false, kod); assert.equal(kare().hidden, false, kod);
    assert.equal(k.querySelector(".ck-uyari__eylem").hidden, false, kod + ": Yeniden dene olmasa da eylem satırı açık");
    assert.ok(!/kareleri/.test(kutu.textContent), kod + ": tekil");
  }
  assert.equal(kare().textContent, "Bu kareyi indir (PNG)"); assert.ok(kare().sinifVar("btn-cizgi") && kare().sinifVar("btn-kucuk"));
  kare().click(); assert.deepEqual(o.K.aktar, ["pngAktar"]); assert.equal(kutu.hidden, true); assert.equal(o.doc.activeElement, ana);
  o.api.aktarHata("x", "", "png_hata", () => {}, ana); assert.equal(kare().hidden, true, "PNG hatasında aynı işi önermez");
  assert.match(o.api.hataMetni(new Error("bilinmeyen")), /olmazsa bu kareyi PNG olarak indir\.$/);
  const e = keOrtam({ en: true }); const ee = e.kur(); assert.equal(ee.k.querySelector(".kr-aktar-kare").textContent, "Download this frame (PNG)");
  assert.match(e.api.hataMetni({ message: "kayit_hata" }), /download this frame as PNG\.$/);
  const g = keOrtam({ vid: false }); const gg = g.kur(); assert.equal(gg.k.querySelector(".kr-aktar-kare"), null); assert.match(g.api.hataMetni(new Error("bilinmeyen")), /kareleri PNG/);
});

/* ---------- 4 · ses hatası ---------- */
/* kurgu-degis/kurgu sesOlustur'un hata yolu: üretim sürerken sesNot(sesHata(e),tur,giris) + tek duyuru, sonra SES.iptal kapanır + sesYaz */
function hataVer(o, e, tur = "hata", giris) { o.ks.SES.iptal = {}; o.ks.sesYaz(); const m = o.ks.sesHata(e); o.ks.sesNot(m, tur, giris); o.ctx.S.durum(m); o.ks.SES.iptal = null; o.ks.sesYaz(); return m; }
const kutu = (o) => o.doc.body.querySelector(".kr-ses-hata");
const yeniden = (o) => o.doc.body.querySelector(".kr-ses-yeniden");
const HAK_TR = "2 sahne, 4 karakter seslendirilecek. Bu video için 1 seslendirme hakkı kullanılır; 24 saat içindeki değişiklikler ek hak harcamaz. Kalan hakkın: 3.";

test("4) ses hatası kutuda: metin aynen, 'Kod:' ayrı satırda, 'Yeniden dene'; not satırı gizli, tek duyuru, ses açma anahtarının açıklaması (TR + EN)", () => {
  const o = ksOrtam(); assert.equal(kutu(o).hidden, true);
  const m = hataVer(o, { kod: "ag" }); assert.equal(m, "Seslendirme sunucusuna ulaşılamadı. Bağlantını kontrol edip yeniden dene.");
  const k = kutu(o); assert.equal(k.hidden, false); assert.ok(k.sinifVar("ck-uyari") && k.sinifVar("ck-uyari--hata"));
  assert.equal(k.querySelector(".ck-uyari__metin").textContent, m); assert.equal(k.querySelector(".ck-durum__kod").textContent, "Kod: ag");
  assert.equal(yeniden(o).textContent, "Yeniden dene"); assert.equal(yeniden(o).hidden, false); assert.ok(yeniden(o).sinifVar("btn-cizgi"));
  assert.equal(o.R.sesNot.hidden, true); assert.equal(o.R.sesNot.textContent, ""); assert.deepEqual(o.K.durum, [m]); assert.equal(k.getAttribute("role"), null); assert.equal(k.getAttribute("aria-live"), null);
  assert.ok((o.R.sesAc.getAttribute("aria-describedby") || "").includes("kr-video-ses-hata"));
  /* kısmi sonuç: uyarı tonunda */
  hataVer(o, { kod: "ag" }, "uyari"); assert.ok(k.sinifVar("ck-uyari--uyari") && !k.sinifVar("ck-uyari--hata"));
  /* not temizlenince kutu ve açıklama kalkar */
  o.ks.sesNot(""); assert.equal(k.hidden, true); assert.ok(!(o.R.sesAc.getAttribute("aria-describedby") || "").includes("ses-hata"));
  const e = ksOrtam({ en: true }); hataVer(e, { kod: "ag" }); assert.equal(kutu(e).querySelector(".ck-durum__kod").textContent, "Code: ag"); assert.equal(yeniden(e).textContent, "Try again");
});

test("4) 'Yeniden dene' onaysız ücretli çağrı yapmaz: önce hak onayı, 'Vazgeç'te çağrı yok, onayda tek çağrı ve odak İptal'de (TR + EN)", async () => {
  const o = ksOrtam({ hak: { ses: { kalan: 3, limit: 6 } } }); hataVer(o, { kod: "ag" });
  yeniden(o).click(); yeniden(o).click(); assert.equal(o.K.dialog.length, 1, "çift tık tek pencere"); assert.equal(o.K.olustur || 0, 0);
  const d = o.K.dialog[0]; assert.equal(d.baslik, "Seslendirme 1 hak kullanır."); assert.equal(d.metin, HAK_TR); assert.equal(d.tamam, "Onayla · 1 hak"); assert.equal(d.iptal, "Vazgeç"); assert.equal(d.donus[0], yeniden(o));
  o.cevap("iptal"); await bekle(0); assert.equal(o.K.olustur || 0, 0); assert.equal(kutu(o).hidden, false, "vazgeçince hata durur");
  o.K.basla = () => uretim(o); yeniden(o).click(); o.cevap("tamam"); await bekle(0); assert.equal(o.K.olustur, 1);
  assert.equal(o.doc.activeElement, iptalB(o)); assert.equal(o.ks.SES.odakIptal, false);
  const e = ksOrtam({ en: true, hak: { ses: { kalan: 3, limit: 6 } } }); hataVer(e, { kod: "ag" }); yeniden(e).click();
  assert.equal(e.K.dialog[0].metin, "2 scenes, 4 characters will be voiced. This uses 1 voiceover credit for this video; changes within 24 hours use no extra credit. Credits left: 3."); assert.equal(e.K.dialog[0].tamam, "Confirm · 1 credit");
});

/* gerçek sesOlustur gibi: iptal işareti kurulur ve sesYaz aynı anda çağrılır */
function uretim(o) { o.ks.SES.iptal = {}; o.ks.sesNot(""); o.ks.sesYaz(); }
const iptalB = (o) => o.R.sesIl.querySelector("button");
test("4) seslendirme bitince odak 'İptal'le birlikte kaybolmaz: hata → 'Yeniden dene', başarı → 'Sesli önizlemeyi aç', iptal → 'Seslendir', hak bitti → görünen bağlantı", () => {
  const bitir = (o, f) => { uretim(o); iptalB(o).focus(); if (f) f(); o.ks.SES.iptal = null; o.ks.sesYaz(); return o.doc.activeElement; };
  const hata = (o, e) => () => { const m = o.ks.sesHata(e); o.ks.sesNot(m, "hata"); };
  const h = ksOrtam(); assert.equal(bitir(h, hata(h, { kod: "ag" })), yeniden(h));
  const b = ksOrtam({ hazir: 5 }); assert.equal(bitir(b), b.R.sesOnizleB);
  const i = ksOrtam(); assert.equal(bitir(i), i.R.sesOlustur, "iptal");
  const s = ksOrtam(); assert.equal(bitir(s, hata(s, { kod: "metin_uzun" })), s.R.sesOlustur, "yeniden denemenin işe yaramadığı kod");
  const p = ksOrtam({ hak: { plan: "basic", ses: { kalan: 0, limit: 1 } } }); assert.equal(bitir(p), p.R.sesPro);
  const r = ksOrtam({ hak: { plan: "pro", ses: { kalan: 0, limit: 6 } } }); assert.equal(bitir(r), r.R.sesEk);
  const k = ksOrtam({ hazir: 5 }); assert.equal(bitir(k, () => { k.st.ses.acik = false; }), k.R.sesAc, "hiçbiri görünmüyorsa anahtar");
  /* odak başka yerdeyse dokunulmaz */
  const m = ksOrtam({ hazir: 5 }); uretim(m); const alan = m.doc.body.appendChild(new E("textarea", m.doc)); alan.focus(); m.ks.SES.iptal = null; m.ks.sesYaz(); assert.equal(m.doc.activeElement, alan);
});

test("4) 'Yeniden dene' üretimi başlatamazsa odak isteği açık kalmaz: sonraki kendiliğinden seslendirme odağı çalmaz", () => {
  const o = ksOrtam(); o.st.ses.rid = "r1"; o.st.ses.ridSon = Date.now() + 6e4; hataVer(o, { kod: "ag" });
  yeniden(o).click(); assert.equal(o.K.olustur, 1);
  const alan = o.doc.body.appendChild(new E("textarea", o.doc)); alan.focus(); uretim(o); assert.equal(o.doc.activeElement, alan);
});

test("4) oturum açıksa ve yöneticide doğrudan dener; onay penceresi yoksa çağrı yapmaz", async () => {
  const o = ksOrtam({ hak: { ses: { kalan: 3, limit: 6 } } }); o.st.ses.rid = "r1"; o.st.ses.ridSon = Date.now() + 6e4; hataVer(o, { kod: "ag" });
  yeniden(o).click(); await bekle(0); assert.equal(o.K.dialog.length, 0); assert.equal(o.K.olustur, 1);
  const y = ksOrtam({ hak: { ses: { kalan: 0, limit: null, sinirsiz: true } } });
  y.ctx.S.hak().ses.kalan = 1; hataVer(y, { kod: "ag" }); yeniden(y).click(); assert.equal(y.K.dialog.length, 0); assert.equal(y.K.olustur, 1);
  const k = ksOrtam({ kit: false }); hataVer(k, { kod: "ag" }); yeniden(k).click(); await bekle(0); assert.equal(k.K.olustur || 0, 0); assert.equal(k.doc.activeElement, k.R.sesOlustur, "odak 'Seslendir (1 hak)' düğmesinde");
});

test("4) yeniden denemenin işe yaramadığı kodlarda düğme yok; giriş bağlantılı not ve ses örneği hatası eskisi gibi satırda", () => {
  for (const e of [{ kod: "tts_limit", scope: "user" }, { kod: "metin_uzun" }, { kod: "ses_gecersiz" }, { kod: "tts_hata", neden: "ses_yok" }, { kod: "tts_hata", neden: "kredi" }]) {
    const o = ksOrtam(); hataVer(o, e); assert.equal(kutu(o).hidden, false, e.kod); assert.equal(yeniden(o).hidden, true, e.kod); assert.equal(kutu(o).querySelector(".ck-uyari__eylem").hidden, true, e.kod);
  }
  const y = ksOrtam(); hataVer(y, { kod: "tts_hata", neden: "yogun" }); assert.equal(yeniden(y).hidden, false);
  const g = ksOrtam(); hataVer(g, { kod: "login_required" }, "uyari", "giris"); assert.equal(kutu(g).hidden, true); assert.equal(g.R.sesNot.hidden, false); assert.equal(g.R.sesNot.textContent, "Seslendirme için giriş yap. Giriş yap");
  const d = ksOrtam(); const m = d.ks.sesHata({ kod: "ag" }); d.ks.sesNot(m, "hata"); assert.equal(kutu(d).hidden, true, "örnek hatası (üretim yok)"); assert.equal(d.R.sesNot.textContent, m);
});

/* ---------- dalga1c · Seslendir'de odak ---------- */
test("dalga1c 1) 'Seslendir' gizlenince odak kaybolmaz: İptal'e geçer, bitince görünen eyleme; Safari'de (tık odaklamaz) de öyle (TR + EN)", () => {
  for (const en of [false, true]) for (const odakli of [true, false]) {
    const o = ksOrtam({ en }), b = o.R.sesOlustur; o.st.ses.rid = "r1"; o.st.ses.ridSon = Date.now() + 6e4;
    o.K.basla = () => { o.ks.SES.iptal = {}; o.ks.sesYaz(); };
    if (odakli) b.focus(); b.click();
    assert.equal(o.K.olustur, 1); assert.equal(b.hidden, true); assert.equal(o.doc.activeElement, iptalB(o), "sürerken İptal'de");
    for (let i = 0; i < 5; i++) o.ks.SES.tampon[o.st.ses.id + "|s" + i] = { duration: 2 };
    o.ks.SES.iptal = null; o.ks.sesYaz(); assert.equal(o.doc.activeElement, o.R.sesOnizleB, "bitince Sesli önizlemeyi aç'ta");
  }
});
test("dalga1c 1) modül geç yüklenir: kullanıcı beklerken başka alana geçtiyse odak çalınmaz, geçmediyse İptal'e taşınır", async () => {
  for (const gecti of [true, false]) {
    const o = ksOrtam(), b = o.R.sesOlustur; o.st.ses.rid = "r1"; o.st.ses.ridSon = Date.now() + 6e4;
    o.K.basla = () => setTimeout(() => { o.ks.SES.iptal = {}; o.ks.sesYaz(); }, 5);
    b.click(); assert.equal(o.doc.activeElement, b); const alan = o.doc.body.appendChild(new E("textarea", o.doc)); if (gecti) alan.focus();
    await bekle(15); assert.equal(b.hidden, true); assert.equal(o.doc.activeElement, gecti ? alan : iptalB(o));
  }
});

/* ---------- dalga1c · kayıt satırı ---------- */
test("dalga1c 4) kayıt satırı: ad ve kalan süre tek sarmalayıcıda (kendi içinde kırılmaz, bütün iner), İptal yanında; Görsel'de kayıt satırı yok", () => {
  assert.equal(keOrtam({ vid: false }).kur().k.querySelector(".kr-kayit"), null);
  { const o = keOrtam(); const { k } = o.kur(), ust = k.querySelector(".kr-kayit-ust"), yazi = ust.querySelector(".kr-kayit-yazi");
    assert.equal(ust.cocuk[0], yazi); assert.deepEqual(yazi.cocuk.map((c) => c.className), ["kr-kayit-ad", "kr-yuzde"]); assert.equal(ust.cocuk.length, 2); assert.equal(ust.cocuk[1].tagName, "BUTTON"); assert.equal(o.ctx.R.yuzde, yazi.cocuk[1]); }
  const css = oku("assets/studyo-kurgu.css"), kural = (s) => (new RegExp("(?:^|\\n)\\" + s + "\\{([^}]*)\\}").exec(css) || [])[1] || "";
  assert.match(kural(".kr-kayit-yazi"), /min-width:0;display:flex;flex-wrap:wrap/); for (const s of [".kr-kayit-ad", ".kr-yuzde"]) assert.match(kural(s), /white-space:nowrap/, s);
});

/* ---------- 5 · sesli önizleme ---------- */
test("5) ses hazır: metinde ▶ yok, 'Sesli önizlemeyi aç' yalnız tüm sesler hazırken; tıkta baştan, sesli oynar, önizlemeye kayar (TR + EN)", () => {
  const o = ksOrtam({ hazir: 5 }); const b = o.doc.body.querySelector(".kr-ses-dinle-ac"); assert.ok(b.sinifVar("kr-ses-yeniden"), "içerik genişliği: sütunda esnemez");
  assert.equal(b.hidden, false); assert.equal(b.textContent, "Sesli önizlemeyi aç"); assert.equal(o.R.sesNot.textContent, "Sesli önizleme hazır. İndirdiğin video da sesli olur.");
  const iz = []; const oy = { playing: true, muted: true, pause() { iz.push("dur"); this.playing = false; }, seek(t) { iz.push("seek" + t); } };
  o.st.oynat = oy; o.st.toplam = 15; o.ctx.zamanda = (t, top) => iz.push("zaman" + t + "/" + top);
  o.R.sesB = new E("button", o.doc); o.R.sesB.addEventListener("click", () => { iz.push("ses-ac"); oy.muted = false; });
  o.R.oyn = new E("button", o.doc); o.R.oyn.addEventListener("click", () => iz.push("oynat"));
  o.R.cerceve = o.doc.body.appendChild(new E("div", o.doc)); o.R.tuval = o.doc.body.appendChild(new E("canvas", o.doc));
  b.click(); assert.deepEqual(iz, ["dur", "seek0", "zaman0/15", "ses-ac", "oynat"]); assert.equal(o.R.cerceve.kaydi, 1); assert.equal(o.doc.activeElement, o.R.tuval);
  iz.length = 0; oy.muted = false; b.click(); assert.ok(!iz.includes("ses-ac"), "ses açıksa kapatmaz");
  iz.length = 0; o.st.mesgul = true; b.click(); assert.deepEqual(iz, [], "kayıt sürerken oynatmaz"); o.st.mesgul = false;
  o.ks.SES.iptal = {}; o.ks.sesYaz(); assert.equal(b.hidden, true); o.ks.SES.iptal = null;
  o.st.ses.acik = false; o.ks.sesYaz(); assert.equal(b.hidden, true);
  assert.equal(ksOrtam({ hazir: 3 }).doc.body.querySelector(".kr-ses-dinle-ac").hidden, true);
  const e = ksOrtam({ hazir: 5, en: true }); assert.equal(e.doc.body.querySelector(".kr-ses-dinle-ac").textContent, "Open voiced preview"); assert.equal(e.R.sesNot.textContent, "Voiced preview is ready. Your downloaded video has sound too.");
  assert.ok(!/▶ ile dinle|press ▶/.test(KSK.replace(/\/\*[\s\S]*?\*\//g, "")));
});

test("kaynak: CSP uyumu ve ?v (ses f14, ek f37) dört sayfada", () => {
  for (const s of [KE, KSK]) assert.ok(!/innerHTML|\.style\.(?!setProperty)|\balert\(/.test(s.replace(/\/\*[\s\S]*?\*\//g, "")));
  for (const p of ["video.html", "gorsel.html", "en/video.html", "en/visual.html"]) { const h = oku(p);
    for (const [f, v] of [["studyo-kurgu-ses.js", "f21"], ["studyo-kurgu-ek.js", "f51"]]) { const x = [...h.matchAll(new RegExp(f.replace(".", "\\.") + "\\?v=(\\w+)", "g"))].map((m) => m[1]); assert.ok(x.length && x.every((q) => q === v), p + " " + f); } }
  for (const p of [...readdirSync(S), ...readdirSync(new URL("en/", S)).map((x) => "en/" + x)].filter((x) => x.endsWith(".html"))) assert.ok(!/studyo-kurgu-ses\.js\?v=f1[345]\b|studyo-kurgu-ek\.js\?v=(f3[67]|f42)\b/.test(oku(p)), p);
});
