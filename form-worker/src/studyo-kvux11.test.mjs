// node --test src/studyo-kvux11.test.mjs — 26.12 Kısa video kvux11 [kabuk + ortak-VID: K + KU + KS + KD + YY] (kvux YOL §kvux11).
// Ses ve yerel dosya kaybı güvenliği:
//   AK-C3: KU S.kurguKayip() (şu anki sahnelerin ses tamponu, süren seslendirme, sahneye yüklenen dosya); kabuk uret() istekten önce cfg
//          kancası / S.kurguKayip ile kit onayı sorar ("Yeniden üret" / "Vazgeç"); kayıp yoksa soru yok. LinkedIn/IG/Reels/Blog'da okuyucu yok.
//   DG-C1: İndir'de ses açık ve sesEksik()>0 ise onay (tek yardımcı KS.sesHazirMi; KD videoAktar, YY planla, KU LinkedIn'e ekle):
//          "Ses kartına git" Ses grubunu açar, odak mevcut "Seslendir (1 hak)" düğmesinde (seslendirme başlamaz); "Sessiz indir" kaydı başlatır,
//          bildirim kvux4'teki "(n sahne sessiz)" ekini alır; Esc hiçbir şey başlatmaz. Seslendirme sürerken İndir pasif, neden satırı.
//   AK-G1: kartın hızlı "Dinle"si yalnız ses açıkken görünür.
// Dosyalar vm'de küçük sahte DOM ile çalışır (kvux4 / kvux6 deseni).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KSK = oku("assets/studyo-kurgu-ses.js");
const KD = oku("assets/kurgu-degis.js");
const KU = oku("assets/studyo-kurgu.js");
const YY = oku("assets/studyo-kurgu-yayin.js");
const K = oku("assets/studyo-kabuk.js");
const KSU = oku("assets/kurgu-ses-ui.js");
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const T = (tr, en) => tr;
const TEN = (tr, en) => en;
const KAYIP_TR = "Yeni taslak ekrandakinin yerine geçer. Düzenlemelerin Geçmiş’te kalır; seslendirme ve yüklediğin dosyalar bu sekmeden silinir.";
const KAYIP_EN = "The new draft replaces the one on screen. Your edits stay in History; the voiceover and the files you uploaded are removed from this tab.";
const KAYIP_GORSEL_TR = "Yeni taslak ekrandakinin yerine geçer. Düzenlemelerin Geçmiş’te kalır; yüklediğin dosyalar bu sekmeden silinir.";
const SURUYOR_TR = "Seslendirme sürüyor; bitince sesli iner.";
const SURUYOR_EN = "The voiceover is still being created; your download will have sound once it finishes.";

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
    const bv = /^button\[value="(\w+)"\]$/.exec(sel); if (bv) return this.hepsi().filter((e) => e.tagName === "BUTTON" && e.attrs.value === bv[1]);
    const k = sel.replace(/^\./, ""); return this.hepsi().filter((e) => e.sinifVar(k));
  }
}
function belge() {
  const doc = { activeElement: null, hidden: false, dinle: {} };
  doc.body = new E("body", doc); doc.activeElement = doc.body;
  doc.createElement = (t) => new E(t, doc);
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
function ksOrtam({ en = false, sesAcik = true, hazir = 3, n = 5, kit = true, format = true } = {}) {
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
    dk: (x) => String(x), girisYol: () => "/giris", hesapYolu: () => "/hesap", tekil: (i) => i + 1 + ". sahne", sesOlustur() { K.olustur = (K.olustur || 0) + 1; },
    S: { durum: (m) => K.durum.push(m), azHareket: () => true, hak: () => ({}) }, M: { audioContext: () => ({ state: "running" }), videoFormat: () => (format ? { ext: "mp4" } : null) },
    get st() { return st; }, get R() { return R; } };
  vm.runInNewContext(KSK, { window, Promise, setTimeout, clearTimeout, Date, Array, Object, JSON, String, Math });
  const ks = window.Studyo.kurguSes(ctx); ctx.KS = ks;
  ks.SES.durum = "acik";
  const kart = doc.body.appendChild(ks.sesKartKur()); R.sesGrup = kart;
  for (let i = 0; i < hazir; i++) ks.SES.tampon[st.ses.id + "|s" + i] = { duration: 2 };
  ks.sesYaz();
  return { ks, ctx, st, R, doc, K, videoB, cevap: (v) => cevap(v), window };
}

test("AK-G1: hızlı 'Dinle' yalnız seslendirme açıkken görünür (kapalıyken gizli; özellik kapalıyken de gizli)", () => {
  const a = ksOrtam({ sesAcik: true });
  assert.equal(a.R.sesHizli.hidden, false);
  const k = ksOrtam({ sesAcik: false });
  assert.equal(k.R.sesHizli.hidden, true, "ses kapalı: Dinle görünmez");
  k.st.ses.acik = true; k.ks.sesYaz(); assert.equal(k.R.sesHizli.hidden, false, "açılınca görünür");
  k.ks.SES.durum = "kapali"; k.ks.sesYaz(); assert.equal(k.R.sesHizli.hidden, true, "özellik kapalı (yakında)");
  assert.ok(KSK.includes("if(ctx.R.sesHizli){ctx.R.sesHizli.hidden=!(acik&&ctx.st.ses.acik);pasif(ctx.R.sesHizli,is||!acik)}"));
});

test("DG-C1: 5 sahnenin 3'ü seslendirilmişken onay — başlık, '4. ve 5. sahne sessiz iner.', 'Ses kartına git' / 'Sessiz indir'; hak metni yok; açılış odağı 'Ses kartına git'", async () => {
  const o = ksOrtam(); let devam = 0;
  assert.equal(o.ks.sesHazirMi(() => devam++, o.videoB), false, "soruldu: çağıran sürdürmez");
  assert.equal(o.K.dialog.length, 1);
  const dg = o.K.dialog[0];
  assert.deepEqual({ b: dg.baslik, m: dg.metin, t: dg.tamam, i: dg.iptal }, { b: "Bazı sahnelerin sesi hazır değil", m: "4. ve 5. sahne sessiz iner.", t: "Ses kartına git", i: "Sessiz indir" });
  /* inceleme #4: kit iptal yuvasına (burada sesi kaybettiren "Sessiz indir") autofocus verir; açılış odağı "Ses kartına git"e taşınır */
  assert.equal(o.doc.activeElement.getAttribute("value"), "tamam", "ikinci Enter sessiz indirmez");
  assert.equal(dg.donus.length, 1); assert.equal(dg.donus[0], o.videoB, "Esc'te odak İndir'e döner"); assert.ok(!dg.tehlike);
  for (const x of [dg.baslik, dg.metin, dg.tamam, dg.iptal]) assert.ok(!/\bhak\b|kredi|credit|TL|ücret/.test(x), x);
  assert.equal(o.ks.sesHazirMi(() => devam++, o.videoB), false); assert.equal(o.K.dialog.length, 1, "soru açıkken ikinci soru yok");
  o.cevap("iptal"); await bekle(1);
  assert.equal(devam, 1, "'Sessiz indir' işi başlatır"); assert.equal(o.K.olustur, undefined, "seslendirme başlamaz");
  /* EN, tekil */
  const e = ksOrtam({ en: true, hazir: 4 }); e.ks.sesHazirMi(() => {}, e.videoB);
  assert.deepEqual([e.K.dialog[0].baslik, e.K.dialog[0].metin, e.K.dialog[0].tamam, e.K.dialog[0].iptal], ["Some scenes don’t have audio yet", "Scene 5 will download without sound.", "Go to the Voice card", "Download anyway"]);
  const e2 = ksOrtam({ en: true, hazir: 1 }); e2.ks.sesHazirMi(() => {}, e2.videoB); assert.equal(e2.K.dialog[0].metin, "4 scenes will download without sound.");
  /* inceleme #5: en çok 3 sahne numarayla; hepsi sessizse başlık "Bazı" demez */
  const u = ksOrtam({ hazir: 2 }); u.ks.sesHazirMi(() => {}, u.videoB); assert.equal(u.K.dialog[0].metin, "3., 4. ve 5. sahne sessiz iner.");
  const ue = ksOrtam({ en: true, hazir: 2 }); ue.ks.sesHazirMi(() => {}, ue.videoB); assert.equal(ue.K.dialog[0].metin, "Scenes 3, 4 and 5 will download without sound.");
  const h4 = ksOrtam({ hazir: 4 }); h4.ks.sesHazirMi(() => {}, h4.videoB); assert.equal(h4.K.dialog[0].metin, "5. sahne sessiz iner.");
  const y = ksOrtam({ hazir: 0 }); y.ks.sesHazirMi(() => {}, y.videoB);
  assert.deepEqual([y.K.dialog[0].baslik, y.K.dialog[0].metin], ["Sahnelerin sesi henüz hazır değil", "Video sessiz iner."]);
  const ye = ksOrtam({ en: true, hazir: 0 }); ye.ks.sesHazirMi(() => {}, ye.videoB);
  assert.deepEqual([ye.K.dialog[0].baslik, ye.K.dialog[0].metin], ["None of the scenes have audio yet", "The video will download without sound."]);
});

test("inceleme #2: kuyruk ve LinkedIn yolları indirme sözü kullanmaz (kip); İndir sözü varsayılan", async () => {
  const q = ksOrtam(); let dq = 0; q.ks.sesHazirMi(() => dq++, q.videoB, null, "kuyruk");
  assert.deepEqual([q.K.dialog[0].baslik, q.K.dialog[0].metin, q.K.dialog[0].tamam, q.K.dialog[0].iptal], ["Bazı sahnelerin sesi hazır değil", "4. ve 5. sahne kuyruğa sessiz gider.", "Ses kartına git", "Sessiz aç"]);
  q.cevap("iptal"); await bekle(1); assert.equal(dq, 1, "'Sessiz aç' sürdürür");
  const qe = ksOrtam({ en: true }); qe.ks.sesHazirMi(() => {}, qe.videoB, null, "kuyruk");
  assert.deepEqual([qe.K.dialog[0].metin, qe.K.dialog[0].iptal], ["Scenes 4 and 5 will go to the queue without sound.", "Open anyway"]);
  const l = ksOrtam({ hazir: 0 }); l.ks.sesHazirMi(() => {}, l.videoB, null, "linkedin");
  assert.deepEqual([l.K.dialog[0].metin, l.K.dialog[0].iptal], ["Video LinkedIn’e sessiz eklenir.", "Sessiz ekle"]);
  const le = ksOrtam({ en: true, hazir: 4 }); le.ks.sesHazirMi(() => {}, le.videoB, null, "linkedin");
  assert.deepEqual([le.K.dialog[0].metin, le.K.dialog[0].iptal], ["Scene 5 will be added to LinkedIn without sound.", "Add anyway"]);
  /* seslendirme sürerken yolun nedeni */
  const s = ksOrtam({ hazir: 1 }); s.ks.SES.iptal = {}; s.ks.sesYaz(); const m = [];
  s.ks.sesHazirMi(() => {}, s.videoB, (x) => m.push(x), "kuyruk"); s.ks.sesHazirMi(() => {}, s.videoB, (x) => m.push(x), "linkedin"); s.ks.sesHazirMi(() => {}, s.videoB, (x) => m.push(x));
  assert.deepEqual(m, ["Seslendirme sürüyor; bitince kuyrukta sesli açabilirsin.", "Seslendirme sürüyor; bitince LinkedIn’e sesli ekleyebilirsin.", SURUYOR_TR]);
  const se = ksOrtam({ en: true, hazir: 1 }); se.ks.SES.iptal = {}; se.ks.sesYaz(); const me = [];
  se.ks.sesHazirMi(() => {}, se.videoB, (x) => me.push(x), "kuyruk"); se.ks.sesHazirMi(() => {}, se.videoB, (x) => me.push(x), "linkedin");
  assert.deepEqual(me, ["The voiceover is still being created; once it finishes, you can open the video in the queue with sound.", "The voiceover is still being created; once it finishes, you can attach the video to LinkedIn with sound."]);
  for (const x of [...m, ...me]) assert.ok(!/\bhak\b|kredi|credit|TL|ücret/.test(x), x);
});

test("inceleme #1 + #6: engelin kartta bıraktığı neden seslendirme bitince silinir; kısa iş bitince İndir'in ses kilidi geri kurulur", () => {
  const o = ksOrtam({ hazir: 1 }); o.ks.SES.iptal = {}; o.ks.sesYaz();
  let kart = "", sil = 0;
  const engel = (m) => { kart = m; return () => { sil++; if (kart === m) kart = ""; }; };
  o.ks.sesHazirMi(() => {}, o.videoB, engel, "kuyruk"); assert.equal(kart, "Seslendirme sürüyor; bitince kuyrukta sesli açabilirsin.");
  o.ks.sesYaz(); assert.equal(sil, 0, "seslendirme sürerken silinmez");
  o.ks.SES.iptal = null; o.ks.sesYaz(); assert.equal(sil, 1); assert.equal(kart, "");
  o.ks.sesYaz(); assert.equal(sil, 1, "bir kez");
  /* engel işlev döndürmezse (KD) bir şey kurulmaz */
  const z = ksOrtam({ hazir: 1 }); z.ks.SES.iptal = {}; z.ks.sesYaz(); z.ks.sesHazirMi(() => {}, z.videoB, () => undefined); z.ks.SES.iptal = null; z.ks.sesYaz(); assert.ok(!z.ks.SES.bitince);
  /* YY ve KU temizleyicileri yalnız hâlâ kendi metinleri duruyorsa siler */
  assert.ok(YY.includes("function sesEngel(m){hataYaz(m);return function(){if(hata.textContent===m)hataYaz('')}}"));
  assert.ok(KU.includes("function(m){aktarNot(m,'uyari');S.durum(m);return function(){if(R.aktarNot&&R.aktarNot.textContent===m)aktarNot('')}}"));
  /* #6: KE.mesgul(false) seslendirme sürüyorsa kilidi yeniden uygular (KS.sesIndirYaz dışa açık, idempotent) */
  const k = ksOrtam({ hazir: 1 }); k.ks.SES.iptal = {}; k.ks.sesYaz(); pasif(k.videoB, false); assert.equal(pasifMi(k.videoB), false);
  k.ks.sesIndirYaz(true); assert.equal(pasifMi(k.videoB), true); assert.ok(!k.doc.getElementById("kr-video-ses-neden").hidden);
  const KEK = oku("assets/studyo-kurgu-ek.js");
  const mg = KEK.slice(KEK.indexOf("function mesgul(x,kisa){"), KEK.indexOf("/* kvux6 (DG-B1): kayıt kilidi."));
  assert.ok(mg.includes("var KS=ctx.KS;if(!x&&KS&&KS.SES&&KS.SES.iptal&&typeof KS.sesIndirYaz==='function')KS.sesIndirYaz(true);"));
  assert.ok(mg.indexOf("aktarDugmeler().forEach(function(b){pasif(b,x)});") < mg.indexOf("KS.sesIndirYaz(true)"), "düğmeler açıldıktan sonra");
});

test("DG-C1: 'Ses kartına git' Ses grubunu açar, odak mevcut 'Seslendir (1 hak)' düğmesinde; seslendirme başlamaz, iş başlamaz; Esc hiçbir şey yapmaz", async () => {
  const o = ksOrtam(); let devam = 0;
  const g = o.R.sesGrup.querySelector("details"); assert.equal(g.open, false);
  assert.ok(!o.R.sesOlustur.hidden); assert.equal(o.R.sesOlustur.textContent, "Seslendir (1 hak)", "mevcut düğme ve metni aynen");
  o.ks.sesHazirMi(() => devam++, o.videoB); o.cevap("tamam"); await bekle(5);
  assert.equal(g.open, true); assert.equal(o.doc.activeElement, o.R.sesOlustur); assert.equal(devam, 0); assert.equal(o.K.olustur, undefined);
  assert.ok(o.R.sesOlustur.kaydi >= 1, "görünür alana gelir");
  /* Esc (returnValue boş) ve zemin tıkı (kit: returnValue 'iptal', düğmeye basılmadı) → ne iner ne karta gidilir */
  const x = ksOrtam(); let d2 = 0; const g2 = x.R.sesGrup.querySelector("details");
  x.ks.sesHazirMi(() => d2++, x.videoB); x.cevap(""); await bekle(1);
  assert.equal(d2, 0); assert.equal(g2.open, false);
  const z = ksOrtam(); let d3 = 0; z.ks.sesHazirMi(() => d3++, z.videoB); z.cevap("zemin"); await bekle(1);
  assert.equal(d3, 0, "zemin tıkı indirmeyi başlatmaz"); assert.equal(z.R.sesGrup.querySelector("details").open, false);
  /* hak bitti (düğme gizli, panel açık): odak panelin ilk görünür bağlantısında */
  const h = ksOrtam(); h.ks.SES.hakYok = true; h.ks.sesYaz(); assert.ok(h.R.sesOlustur.hidden); assert.ok(!h.R.sesPanel.hidden);
  h.ks.sesHazirMi(() => {}, h.videoB); h.cevap("tamam"); await bekle(5);
  assert.equal(h.doc.activeElement.tagName, "A"); assert.ok(h.R.sesPanel.contains(h.doc.activeElement));
});

test("DG-C1: soru yalnız ses açık ve eksik varken; hazırsa / ses kapalıysa / kit yoksa çağıran hemen sürdürür (eşzamanlı, dialog yok)", () => {
  const tam = ksOrtam({ hazir: 5 }); assert.equal(tam.ks.sesHazirMi(() => { throw new Error("çağrılmaz"); }), true); assert.equal(tam.K.dialog.length, 0);
  const kap = ksOrtam({ sesAcik: false, hazir: 0 }); assert.equal(kap.ks.sesHazirMi(() => {}), true); assert.equal(kap.K.dialog.length, 0);
  /* kutu işaretsiz görünüyorsa (özellik kapalı) soru yok */
  const yk = ksOrtam({ hazir: 0 }); yk.ks.SES.durum = "kapali"; assert.equal(yk.ks.sesHazirMi(() => {}), true);
  const nk = ksOrtam({ hazir: 2, kit: false }); assert.equal(nk.ks.sesHazirMi(() => {}), true, "kit yoksa eski akış");
  /* metni olmayan sahne eksik sayılmaz (sesEksik aynı) */
  const bos = ksOrtam({ hazir: 3 }); bos.st.sahneler[3].text = ""; bos.st.sahneler[4].text = ""; assert.equal(bos.ks.sesHazirMi(() => {}), true);
});

test("DG-C1: seslendirme sürerken İndir pasif, neden 'Seslendirme sürüyor; bitince sesli iner.' eylem satırında (aria-describedby); bitince açılır; kapı işi başlatmaz", () => {
  const o = ksOrtam({ hazir: 1 });
  o.ks.SES.iptal = { abort() {} }; o.ks.sesYaz();
  const p = o.doc.getElementById("kr-video-ses-neden");
  assert.ok(p && !p.hidden); assert.equal(p.textContent, SURUYOR_TR); assert.equal(p.parentNode, o.R.eylem, "kayıt nedeninin yerinde (eylem satırı)");
  assert.equal(p.className, "ipucu st-neden");
  assert.equal(pasifMi(o.videoB), true); assert.match(o.videoB.getAttribute("aria-describedby"), /kr-video-ses-neden/);
  let devam = 0, engel = [];
  assert.equal(o.ks.sesHazirMi(() => devam++, o.videoB, (m) => engel.push(m)), false); assert.deepEqual(engel, [SURUYOR_TR]); assert.equal(o.K.dialog.length, 0); assert.equal(devam, 0);
  assert.equal(o.ks.sesHazirMi(() => devam++, o.videoB), false); assert.deepEqual(o.K.durum, [SURUYOR_TR], "engel yoksa #durum");
  o.ks.SES.iptal = null; o.ks.sesYaz();
  assert.equal(p.hidden, true); assert.equal(pasifMi(o.videoB), false); assert.equal(o.videoB.getAttribute("aria-describedby"), null);
  /* kayıt sürüyorken (KE kilidi) ses kilidi düğmeyi açmaz; tarayıcı kaydedemiyorsa pasif kalır */
  const m = ksOrtam({ hazir: 1 }); m.ks.SES.iptal = {}; m.ks.sesYaz(); m.st.mesgul = true; m.ks.SES.iptal = null; m.ks.sesYaz(); assert.equal(pasifMi(m.videoB), true);
  const f = ksOrtam({ hazir: 1, format: false }); f.ks.SES.iptal = {}; f.ks.sesYaz(); f.ks.SES.iptal = null; f.ks.sesYaz(); assert.equal(pasifMi(f.videoB), true);
  /* ses kilidi hiç kurulmadıysa düğmeye dokunulmaz */
  const t = ksOrtam({ hazir: 1 }); pasif(t.videoB, true); t.ks.sesYaz(); assert.equal(pasifMi(t.videoB), true);
  const e = ksOrtam({ en: true, hazir: 1 }); e.ks.SES.iptal = {}; e.ks.sesYaz(); assert.equal(e.doc.getElementById("kr-video-ses-neden").textContent, SURUYOR_EN);
});

/* ---------- KD videoAktar + gerçek KS kapısı (kvux4 kdOrtam'ın sadesi) ---------- */
function kdOrtam(o, { ext = "mp4" } = {}) {
  const K = { bildir: [], indir: [], durum: [], hata: [], uyari: [] }; let coz;
  const st = o.st; st.toplam = 15; st.oynat = null;
  const kayit = new E("div", o.doc, "kr-kayit"); kayit.hidden = true; o.doc.body.appendChild(kayit); o.R.kayit = kayit;
  const M = { videoFormat: () => ({ ext }), exportVideo: () => { K.export = (K.export || 0) + 1; return new Promise((a) => { coz = a; }); } };
  const KE = { aktarNot() {}, aktarHata: (b) => K.hata.push(b || ""), aktarUyari: (b) => K.uyari.push(b || ""), aktarHazir() {}, bildir: (m) => K.bildir.push(m), gizliIzle: () => ({ bitir: () => false }),
    mesgul: (x) => { st.mesgul = x; }, hataMetni: () => "", ilerleYaz() {}, sure() {}, yerelBirak() {}, vidSekmeVar() {} };
  const ctx = { T, EN: false, VID: true, MOD: "video", d: o.doc, st, M, KE, R: o.R, KS: o.ks, oynatYaz() {}, sesTampon: (s) => o.ks.sesTampon(s), sesCtx() {},
    S: { toast() {}, durum: (m) => K.durum.push(m) }, proje: () => ({}), slug: () => "sepet", iki: (x) => x, indir: (b, ad) => K.indir.push(ad), bekle: () => Promise.resolve(), sahneNo: () => 0,
    sureSoz: (t) => t + " saniye", tekil: (i) => i + 1 + ". sahne" };
  const window = {};
  vm.runInNewContext(KD, { window, Promise, AbortController, setTimeout, clearTimeout, document: o.doc });
  const api = window.ckModul["kurgu-degis"].kur(ctx);
  return { api, K, bitir: () => coz({ blob: "b", ext, audio: true }) };
}

test("DG-C1 ölçüt: İndir — 5 sahnenin 3'ü seslendirilmişken onay; 'Sessiz indir' kaydı başlatır, bildirim '(2 sahne sessiz)' (kvux4); Vazgeç yolları kayıt başlatmaz", async () => {
  const o = ksOrtam(), k = kdOrtam(o);
  k.api.videoAktar(); assert.equal(k.K.export, undefined, "onay beklenir, kayıt yok"); assert.equal(o.K.dialog.length, 1);
  o.cevap("iptal"); await bekle(1);
  assert.equal(k.K.export, 1, "Sessiz indir → kayıt"); assert.deepEqual(k.K.durum, ["Video kaydı başladı. Yaklaşık 15 saniye sürer."]);
  k.bitir(); await bekle(5);
  assert.deepEqual(k.K.indir, ["smc-sepet.mp4"]); assert.deepEqual(k.K.bildir, ["MP4 indirmesi başladı (2 sahne sessiz)."]);
  /* Ses kartına git: kayıt yok */
  const g = ksOrtam(), kg = kdOrtam(g); kg.api.videoAktar(); g.cevap("tamam"); await bekle(5); assert.equal(kg.K.export, undefined); assert.equal(g.R.sesGrup.querySelector("details").open, true);
  /* sesler tamsa soru yok, kayıt hemen (eşzamanlı) */
  const t = ksOrtam({ hazir: 5 }), kt = kdOrtam(t); kt.api.videoAktar(); assert.equal(kt.K.export, 1); assert.equal(t.K.dialog.length, 0);
  /* ses kapalı: soru yok, ek yok */
  const z = ksOrtam({ sesAcik: false, hazir: 0 }), kz = kdOrtam(z); kz.api.videoAktar(); assert.equal(kz.K.export, 1); kz.bitir(); await bekle(5); assert.deepEqual(kz.K.bildir, ["MP4 indirmesi başladı."]);
  /* Yeniden indir / Yeniden dene (argümansız ya da olay nesnesiyle) kapıdan yine geçer */
  const r = ksOrtam(), kr = kdOrtam(r); kr.api.videoAktar({ type: "click" }); assert.equal(kr.K.export, undefined); assert.equal(r.K.dialog.length, 1);
  /* kaynak: kapı eski kutuları kapattıktan ve biçim denetiminden sonra */
  assert.ok(KD.includes("function videoAktar(gecti){\n  if(ctx.st.mesgul)return;\n  aktarHata('');aktarUyari('');\n  if(!ctx.M.videoFormat()){vidHata({message:'video_unsupported'});return}\n  var KS=ctx.KS;if(gecti!==true&&KS&&typeof KS.sesHazirMi==='function'&&!KS.sesHazirMi(function(){videoAktar(true)},ctx.R.videoB))return;\n"));
});

test("DG-C1: YY planla (video yolu) ve KU LinkedIn'e ekle aynı kapıdan geçer; Görsel ve KS'siz köprü (AI Video / Editör) korunur", () => {
  const pl = YY.slice(YY.indexOf("  function planla(gecti){"), YY.indexOf("  function gizliUyar("));
  const kap = "if(!GORSEL&&gecti!==true&&c.KS&&typeof c.KS.sesHazirMi==='function'&&!c.KS.sesHazirMi(function(){planla(true)},pb,sesEngel,'kuyruk'))return;";
  assert.ok(pl.includes(kap)); assert.ok(pl.indexOf(kap) < pl.indexOf("ac=new AbortController();st0.iptal=ac;"), "kayıttan önce");
  assert.ok(pl.indexOf("if(st0.mesgul){hataYaz(c.MESGUL_NEDEN);return}") < pl.indexOf(kap));
  assert.ok(YY.includes("pb.addEventListener('click',function(){if(!c.pasifMi(pb))planla()});"), "tık argümansız: kapı çalışır");
  /* kvux11b: Yayınla gönderimi de aynı kapıdan geçer (ayrıntı studyo-kvux11b.test.mjs) */
  const g = YY.slice(YY.indexOf("  function gonder(gecti){"), YY.indexOf("  /* kvux11 (DG-C1): video kaydından önce ses kapısı")); assert.ok(g.includes("c.KS.sesHazirMi(function(){gonder(true)},gb,sesBekle,'gonder',sessizEtiket(s))"));
  const li = KU.slice(KU.indexOf("function liEkle(b,gecti){"));
  const lk = "if(gecti!==true&&!KS.sesHazirMi(function(){liEkle(b,true)},b,function(m){aktarNot(m,'uyari');S.durum(m);return function(){if(R.aktarNot&&R.aktarNot.textContent===m)aktarNot('')}},'linkedin'))return;";
  assert.ok(li.includes(lk)); assert.ok(li.indexOf("if(!M.videoFormat()){aktarNot(hataMetni({message:'video_unsupported'}),'uyari');return}") < li.indexOf(lk));
  assert.ok(li.indexOf(lk) < li.indexOf("sesli=st.sahneler.some("));
  /* kurgu-ses-ui ücret yolu ve sunucu ucu aynı */
  assert.ok(!KSU.includes("sesHazirMi")); assert.ok(KSU.includes("fetch(API_T+'/gen/tts',"));
});

/* ---------- KU: S.kurguKayip ---------- */
function kes(src, bas) {
  const i = src.indexOf("\n" + bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  const re = /\n(?=function |var |\/\*|S\.)/g;
  re.lastIndex = i + 1;
  const m = re.exec(src);
  return src.slice(i + 1, m ? m.index : src.length);
}
function kayipOrtam({ vid = true, tampon = {}, iptal = null, yerel = false, logo = false } = {}) {
  const st = { sahneler: [{ text: "a" }, { text: "b", gorsel: yerel ? { yerel: true, src: "blob:x" } : { src: "https://images.pexels.com/1.jpg" } }] };
  const SES = { tampon, iptal, liste: [{ id: "tr-TR-Kadin" }, { id: "tr-TR-Erkek" }] };
  const c = { st, VID: vid, marka: { logo: logo ? {} : null }, KS: { SES, sesMetni: (s) => s.text || "" }, S: {} };
  vm.createContext(c);
  vm.runInContext([kes(KU, "function yerelVar("), kes(KU, "function sesTamponVar("), kes(KU, "S.kurguKayip=")].join("\n"), c);
  return c.S.kurguKayip;
}

test("AK-C3: S.kurguKayip — şu anki sahnenin ses tamponu, süren seslendirme ya da sahneye yüklenen dosya; örnek ses, eski metnin sesi ve marka logosu sayılmaz", () => {
  assert.equal(kayipOrtam()(), false, "kayıp yok");
  assert.equal(kayipOrtam({ tampon: { "tr-TR-Kadin|a": {} } })(), true, "ses tamponu");
  assert.equal(kayipOrtam({ tampon: { "tr-TR-Erkek|b": {} } })(), true, "öteki sesin tamponu da (geri seçilince hak harcamadan gelir)");
  assert.equal(kayipOrtam({ tampon: { "ornek|tr-TR-Kadin": {} } })(), false, "Dinle örneği kullanıcının işi değil");
  assert.equal(kayipOrtam({ tampon: { "tr-TR-Kadin|eski metin": {} } })(), false, "metni değişmiş sahnenin eski sesi zaten geçersiz");
  assert.equal(kayipOrtam({ iptal: {} })(), true, "seslendirme sürüyor");
  assert.equal(kayipOrtam({ yerel: true })(), true, "sahneye yüklenen dosya");
  assert.equal(kayipOrtam({ logo: true })(), false, "marka logosu / arka planı yeni kurguya geçer (modül düzeyi), sorulmaz");
  /* Görsel: yalnız yerel dosya */
  assert.equal(kayipOrtam({ vid: false, tampon: { "tr-TR-Kadin|a": {} }, iptal: {} })(), false);
  assert.equal(kayipOrtam({ vid: false, yerel: true })(), true);
  assert.ok(KU.includes("var marka={logo:null,logoUrl:'',logoAd:'',arka:null,arkaUrl:'',arkaAd:''};"), "marka kurguyla sıfırlanmaz (dayanak)");
});

/* ---------- kabuk: uret() → uretOnay ---------- */
function kabukOrtam({ en = false, kind = "video", kayip = null, cfgKayip = null, kit = true, dialogVar = true, neden = {}, mesgulSonra = false } = {}) {
  const olay = []; let coz = null;
  const window = {};
  if (kayip) window.Studyo = { kurguKayip: kayip };
  if (kit) window.ck = { onayla: (o) => { olay.push(["onayla", o]); return new Promise((r) => { coz = r; }); } };
  if (kit && dialogVar) window.ckOdak = { onayDialog: (o) => { olay.push(["dialog", o]); return new Promise((r) => { coz = r; }); } };
  const cfg = { yol: "/gen/video", kind }; if (cfgKayip) cfg.kayip = cfgKayip;
  const c = { T: en ? TEN : T, window, cfg, D: { mesgul: false, hakHata: "", left: 3, hakBilinmez: false }, mesgulNeden: { ...neden }, Promise, Object, JSON, Blob, GOVDE_MAX: 12288, stil: null, konu: {},
    dogrula: () => true, istekKur: () => ({ topic: "Konu" }), formNot: (m, t) => olay.push(["formNot", m, t]), kotaOdak() {}, hakYok() {}, alanHata() {}, formAc() {}, $: () => null,
    yukle: (q) => olay.push(["yukle", q.topic]) };
  vm.createContext(c);
  vm.runInContext([kes(K, "var KILIT_SOZ="), kes(K, "function kilitNeden("), kes(K, "function uret("), kes(K, "var uretSoruluyor="), kes(K, "function uretKayip("), kes(K, "function uretOnay(")].join("\n") + "\nthis.f={uret:uret};", c);
  return { c, olay, uret: () => c.f.uret(), cevap: (v) => { if (mesgulSonra) c.D.mesgul = true; coz(v); } };
}

test("AK-C3 ölçüt: tamponlu senaryoda Yeniden üret onay sorar, Vazgeç'te istek atılmaz, Yeniden üret'te atılır; tamponsuz senaryoda doğrudan üretir", async () => {
  const v = kabukOrtam({ kayip: () => true }); v.uret();
  assert.equal(v.olay.length, 1); const [tur, o] = v.olay[0];
  assert.equal(tur, "dialog", "ckOdak.onayDialog (odak geri dönüşü)");
  assert.deepEqual({ b: o.baslik, m: o.metin, t: o.tamam, i: o.iptal, h: o.tehlike }, { b: "Yeni taslak üretilsin mi?", m: KAYIP_TR, t: "Yeniden üret", i: "Vazgeç", h: true });
  v.uret(); assert.equal(v.olay.length, 1, "soru açıkken ikinci gönderim yeni soru açmaz");
  v.cevap(false); await bekle(1); assert.deepEqual(v.olay.map((x) => x[0]), ["dialog"], "Vazgeç: istek yok");
  v.uret(); v.cevap(true); await bekle(1); assert.deepEqual(v.olay.map((x) => x[0]), ["dialog", "dialog", "yukle"], "Yeniden üret: istek");
  const y = kabukOrtam({ kayip: () => false }); y.uret(); assert.deepEqual(y.olay, [["yukle", "Konu"]], "kayıp yok: soru yok, eşzamanlı");
  /* cfg kancası önce gelir */
  const ck = kabukOrtam({ kayip: () => true, cfgKayip: () => false }); ck.uret(); assert.deepEqual(ck.olay, [["yukle", "Konu"]]);
  /* EN; kit yoksa eski akış; ckOdak yoksa ck.onayla */
  const e = kabukOrtam({ en: true, kayip: () => true }); e.uret(); assert.deepEqual([e.olay[0][1].baslik, e.olay[0][1].metin, e.olay[0][1].tamam, e.olay[0][1].iptal], ["Generate a new draft?", KAYIP_EN, "Regenerate", "Cancel"]);
  const nk = kabukOrtam({ kayip: () => true, kit: false }); nk.uret(); assert.deepEqual(nk.olay, [["yukle", "Konu"]]);
  const ok = kabukOrtam({ kayip: () => true, dialogVar: false }); ok.uret(); assert.equal(ok.olay[0][0], "onayla");
  /* onay beklerken iş başladıysa (kayıt / seslendirme / üretim) istek atılmaz */
  const m = kabukOrtam({ kayip: () => true, mesgulSonra: true }); m.uret(); m.cevap(true); await bekle(1); assert.deepEqual(m.olay.map((x) => x[0]), ["dialog"]);
  /* okuyucu hata atarsa akış bozulmaz */
  const h = kabukOrtam({ kayip: () => { throw new Error("x"); } }); h.uret(); assert.deepEqual(h.olay, [["yukle", "Konu"]]);
});

test("AK-C3 ölçüt: Görsel'de onay yalnız yerel dosya varken; metin seslendirmeden söz etmez", async () => {
  const g = kabukOrtam({ kind: "carousel", kayip: () => true }); g.uret();
  assert.equal(g.olay[0][1].metin, KAYIP_GORSEL_TR); assert.ok(!/seslendirme/.test(g.olay[0][1].metin));
  assert.equal(kabukOrtam({ kind: "carousel", kayip: () => false }).uret(), undefined);
  const yok = kabukOrtam({ kind: "carousel", kayip: () => false }); yok.uret(); assert.deepEqual(yok.olay, [["yukle", "Konu"]]);
  /* kurguKayip Görsel'de yalnız yerel dosyaya bakar (VID değilse ses dalı yok) */
  assert.ok(KU.includes("S.kurguKayip=function(){if(!st)return false;if(VID&&(KS.SES.iptal||sesTamponVar()))return true;return yerelVar()};"));
  const ge = kabukOrtam({ en: true, kind: "carousel", kayip: () => true }); ge.uret(); assert.equal(ge.olay[0][1].metin, "The new draft replaces the one on screen. Your edits stay in History; the files you uploaded are removed from this tab.");
});

test("Kabuk ORTAK: LinkedIn / IG / Reels / Blog'da Yeniden üret aynı — okuyucu yalnız Video/Görsel kurgusunda; kilit (kvux6) ve sıra korunur", () => {
  /* okuyucu yok (studyo-kurgu.js yüklenmeyen sayfa): soru yok, istek eşzamanlı */
  for (const kind of ["linkedin", "instagram", "reels", "blog"]) { const o = kabukOrtam({ kind }); o.uret(); assert.deepEqual(o.olay, [["yukle", "Konu"]], kind); }
  /* kilit (kvux6) önce: kayıt/seslendirme sürerken soru da istek de yok */
  const k = kabukOrtam({ kayip: () => true, neden: { ses: 1 } }); k.uret(); assert.equal(k.olay.length, 1); assert.equal(k.olay[0][0], "formNot");
  /* S.kurguKayip yalnız studyo-kurgu.js'te; o dosya yalnız Video/Görsel sayfalarında */
  const assets = readdirSync(new URL("assets/", S)).filter((f) => f.endsWith(".js"));
  const tanim = assets.filter((f) => /\.kurguKayip=function/.test(oku("assets/" + f))); assert.deepEqual(tanim, ["studyo-kurgu.js"]);
  for (const f of ["studyo-linkedin.js", "studyo-blog.js", "studyo-araclar.js", "studyo-medya.js"]) assert.ok(!/\bkayip\s*:/.test(oku("assets/" + f)), f + " cfg.kayip yok");
  const html = []; const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } }; gez("");
  const kurgulu = html.filter((p) => oku(p).includes("/assets/studyo-kurgu.js?v=")).sort();
  assert.deepEqual(kurgulu, ["en/video.html", "en/visual.html", "gorsel.html", "video.html"]);
  /* sıra: doğrulama, hak ve boyut denetimleri sorudan önce (boş konu için soru çıkmaz) */
  const u = kes(K, "function uret(");
  assert.ok(u.indexOf("if(!dogrula())return;") < u.indexOf("uretOnay(function(){yukle(q)});"));
  assert.ok(u.indexOf("if(boy>GOVDE_MAX)") < u.indexOf("uretOnay("));
});

test("kaynak: CSP uyumu (innerHTML / satır içi stil / yerel onay yok), hak metinleri bayt bayt aynı, yeni sözlerde hak/ücret yok", () => {
  const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const s of [KSK, KD, KU, YY, K].map(yorumsuz)) assert.ok(!/innerHTML|confirm\(|alert\(/.test(s));
  assert.ok(!/\.style\.(?!setProperty)/.test(yorumsuz(KSK)));
  /* hak metinleri (kurgu-ses-ui ücret yolu dahil) değişmedi */
  for (const m of ["T('Seslendir (1 hak)','Voice it (1 credit)')", "T('Yeniden seslendir (1 hak)','Voice again (1 credit)')", "T('1 hak kullanır','Uses 1 credit')", "T('Seslendirmek için düğmeye bas — 1 hak kullanır.','Press to voice — uses 1 credit.')"])
    assert.ok(KSK.includes(m), m);
  assert.ok(KSU.includes("S.durum(T('Seslendirmek için düğmeye bas — 1 hak kullanır.','Press to voice — uses 1 credit.'))"));
  for (const m of [KAYIP_TR, KAYIP_EN, SURUYOR_TR, SURUYOR_EN, "Bazı sahnelerin sesi hazır değil", "Sahnelerin sesi henüz hazır değil", "Ses kartına git", "Sessiz indir", "Sessiz aç", "Sessiz ekle"]) assert.ok(!/\bhak\b|kredi|credit|TL|ücret/.test(m), m);
  /* kvux6 mesgulNeden sözüyle tutarlı (aynı özne, "bitince") */
  assert.ok(K.includes("ses:T('Seslendirme sürüyor; bitince ya da İptal edince yeniden üretebilirsin.'"));
  /* kvux4 '(n sahne sessiz)' eki, kvux6 kayitBitti, kvux9 gizliUyar korunur */
  assert.ok(KD.includes("bildir(sessiz?T(B+' indirmesi başladı ('+sessiz+' sahne sessiz).'"));
  assert.ok(YY.includes("if(gizli){ilKapat();gizliUyar(kay,tid,st0,pj);return null}") && YY.includes("if(typeof KE.kayitBitti==='function')KE.kayitBitti()"));
});

/* ---------- ?v ---------- */
test("?v: studyo-kabuk.js f57 (tüm sayfalar), studyo-kurgu.js f56 (kvux13), studyo-kurgu-ses.js f11 (kvux11b), studyo-kurgu-ek.js f23 (kvux13; Video + Görsel, TR + EN), studyo-kurgu-yayin.js f27 (kvux11b; Video, Görsel, AI Video, Editör); tembel kurgu-degis.js f17; eski (main ve ara sürüm) yok", () => {
  const V = { "studyo-kabuk.js": ["f82", "f81", "f80", "f79", "f78", "f77", "f76", "f75", "f74", "f73", "f72", "f71", "f70", "f69", "f68", "f67", ["f66", "f65", "f64", "f63", "f62", "f61", "f60", "f59", "f58", "f57", "f56", "f55"]], "studyo-kurgu.js": ["f108", "f107", "f106", "f105", "f104", "f103", "f102", "f101", "f100", "f99", "f96", "f95", "f94", "f93", "f92", "f91", "f90", "f89", "f88", "f87", "f86", "f85", "f84", "f83", "f82", "f81", "f80", "f79", "f78", "f77", "f76", "f75", "f74", "f73", "f72", "f71", "f70", ["f69", "f68", "f67", "f66", "f65", "f64", "f63", "f59", "f58", "f57", "f56", "f55", "f54", "f53", "f52", "f60"]], "studyo-kurgu-ses.js": ["f21", ["f20", "f19", "f16", "f15", "f14", "f13", "f12", "f11", "f10", "f9", "f8", "f7"]], "studyo-kurgu-yayin.js": ["f55", ["f48", "f47", "f46", "f45", "f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34", "f33", "f32", "f31", "f30", "f29", "f28", "f27", "f26", "f25", "f24", "f23"]], "studyo-kurgu-ek.js": ["f55", "f54", "f53", "f52", "f51", "f50", "f49", "f48", "f47", "f46", "f45", "f44", "f43", "f42", "f41", "f40", "f39", "f38", ["f37", "f36", "f35", "f34", "f33", "f32", "f26", "f25", "f24", "f23", "f22", "f21", "f20", "f27"]] };
  const html = []; const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } }; gez("");
  const say = {};
  for (const p of html) {
    const h = oku(p);
    for (const [f, [y, es]] of Object.entries(V)) {
      const q = f.replace(/\./g, "\\.");
      for (const e of es) assert.equal((h.match(new RegExp(`/assets/${q}\\?v=${e}"`, "g")) || []).length, 0, `${p} ${f} eski ${e}`);
      const tum = (h.match(new RegExp(`/assets/${q}\\?v=`, "g")) || []).length, yeni = (h.match(new RegExp(`/assets/${q}\\?v=${y}"`, "g")) || []).length;
      assert.equal(tum, yeni, `${p} ${f}`); say[f] = (say[f] || 0) + yeni;
    }
  }
  assert.ok(say["studyo-kabuk.js"] >= 20, String(say["studyo-kabuk.js"])); assert.equal(say["studyo-kurgu.js"], 4); assert.equal(say["studyo-kurgu-ses.js"], 4); assert.equal(say["studyo-kurgu-ek.js"], 4); assert.equal(say["studyo-kurgu-yayin.js"], 8);
  assert.ok(KU.includes("var MV={'kurgu-degis.js':'f29','kurgu-ses-ui.js':'f7',") && !/'kurgu-degis\.js':'f1[56]'/.test(KU));
});
