// node --test src/studyo-kvux4.test.mjs — 26.12 Kısa video kvux4 [ortak-VID: KD + KE + KU:220 + YY:36 + KS:86/214] (kvux YOL §1 kvux4).
// Dışa aktarma sonuç sözleşmesi (tek karar tablosu):
//   başarı → bildirim "MP4 indirmesi başladı." (biçim kaydın biçimi; WebM düğmedeki gibi), S.durum yok, notta "Paylaşmaya hazır · Yayınla / Paylaş";
//   ses açıkken n sahnenin sesi hazır değilse "(n sahne sessiz)" eki; tarayıcı sesi almadıysa (r.audio===false) ya da kayıt sırasında sekme
//   gizlendiyse bildirim yok, kit ck-uyari--uyari kutusu + "Yeniden indir" (S.durum bir kez); hata → kartta tek kutu "Video kaydedilemedi." +
//   neden + kod (video_unsupported / empty_video / kodek / tuval / kayit_hata) + "Yeniden dene", odak İndir'de.
// AK-D5: Video'da meşgul nedeni "Dışa aktarma sürüyor; bitince ya da İptal edince açılır." (GENEL kipte İptal yok: "bitince açılır").
// AK-D6(a): biçim WebM ise İndir satırının altında kalıcı uyarı (İndir'in açıklaması). DG-B5: ses metinleri biçimsiz.
// Gizli sekme işareti tek yardımcıda (KE.gizliIzle). Dosyalar vm'de küçük sahte DOM ile çalışır (studyo-gkux7.test.mjs deseni).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KD = oku("assets/kurgu-degis.js");
const KE = oku("assets/studyo-kurgu-ek.js");
const KU = oku("assets/studyo-kurgu.js");
const YY = oku("assets/studyo-kurgu-yayin.js");
const KS = oku("assets/studyo-kurgu-ses.js");
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const T = (tr, en) => tr;
const TEN = (tr, en) => en;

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

/* ---------- kurgu-degis: videoAktar ---------- */
function kdOrtam({ en = false, ext = "mp4", red = null, audio = true, sesli = false, eksik = [], sesAcik = false, gizli = false, format = true, iptalOdak = false, esZamanliAt = false, sonraAt = false, pngRed = false } = {}) {
  const doc = belge(), K = { bildir: [], toast: [], durum: [], not: [], hata: [], uyari: [], hazir: 0, indir: [], mesgul: [], gizliCagri: 0 };
  const st = { mesgul: false, iptal: null, oynat: null, toplam: 7.5, ses: { acik: sesAcik }, sahneler: Array.from({ length: 5 }, (_, i) => ({ text: "s" + i })) };
  const kayit = new E("div", doc, "kr-kayit"); kayit.hidden = true; const iptalB = kayit.appendChild(new E("button", doc)); doc.body.appendChild(kayit);
  const videoB = new E("button", doc, "kr-indir-d"); doc.body.appendChild(videoB);
  let coz, redF;
  const M = { videoFormat: () => (format ? { ext } : null), exportVideo: () => { if (esZamanliAt) throw new Error("x"); return new Promise((a, b) => { coz = a; redF = b; }); },
    exportPng: () => (pngRed ? Promise.reject(new Error("png_fail")) : Promise.resolve("p")) };
  const KEapi = {
    aktarNot: (m, tur) => K.not.push([m || "", tur || ""]),
    aktarHata: (b, m, kod, fn, odak) => K.hata.push({ b: b || "", m, kod, fn, odak }),
    aktarUyari: (b, m, fn, odak) => K.uyari.push({ b: b || "", m, fn, odak }),
    aktarHazir: (w) => { K.hazir++; K.hazirWebm = !!w; }, bildir: (m) => { K.bildir.push(m); if (sonraAt) throw new Error("bildir"); },
    gizliIzle: () => { K.gizliCagri++; return { bitir: () => gizli }; },
    mesgul: (x, kisa) => { st.mesgul = x; K.mesgul.push(x); K.kisa = (K.kisa || []).concat([!!kisa]); }, hataMetni: (e) => "neden:" + (e && e.message), ilerleYaz() {}, sure() {}, yerelBirak() {}, vidSekmeVar() {},
  };
  const ctx = { T: en ? TEN : T, EN: en, VID: true, MOD: "video", d: doc, st, M, KE: KEapi, R: { kayit, videoB, sesAc: { checked: sesAcik } }, oynatYaz() {},
    KS: { sesEksik: () => eksik.slice() }, sesTampon: () => (sesli ? {} : null), sesCtx() {},
    S: { toast: (m) => K.toast.push(m), durum: (m) => K.durum.push(m) },
    proje: () => ({}), slug: () => "sepet", iki: (x) => ("0" + x).slice(-2), indir: (b, ad) => K.indir.push(ad), bekle: () => Promise.resolve(), sahneNo: () => 0,
    sureSoz: (t) => t + " saniye", tekil: (i) => (i + 1) + ". sahne" };
  const window = {};
  vm.runInNewContext(KD, { window, Promise, AbortController, setTimeout, clearTimeout, document: doc });
  const api = window.ckModul["kurgu-degis"].kur(ctx);
  return { api, K, st, doc, videoB, kayit, iptalB, bitir: (r) => coz(Object.assign({ blob: "b", ext, audio }, r)), dus: (e) => redF(e), basla: () => { api.videoAktar(); if (iptalOdak) iptalB.focus(); } };
}

test("başarı: tek duyuru (bildirim 'MP4 indirmesi başladı.'), S.durum yalnız başlangıç, not sonraki adım (aktarHazir), uyarı/hata kutusu yok; dosya adı aynı", async () => {
  const o = kdOrtam(); o.basla(); await bekle(1);
  assert.deepEqual(o.K.durum, ["Video kaydı başladı. Yaklaşık 7.5 saniye sürer."]); assert.equal(o.kayit.hidden, false); assert.deepEqual(o.K.mesgul, [true]);
  assert.equal(o.K.gizliCagri, 1, "gizli sekme izi kayıt başında başlar");
  o.bitir(); await bekle(5);
  assert.deepEqual(o.K.indir, ["smc-sepet.mp4"]); assert.deepEqual(o.K.bildir, ["MP4 indirmesi başladı."]); assert.deepEqual(o.K.toast, [], "kabuk bildirimi doğrudan çağrılmaz (bildir)");
  assert.deepEqual(o.K.durum.length, 1, "#durum başarıda boş kalır"); assert.equal(o.K.hazir, 1);
  assert.deepEqual(o.K.uyari.map((x) => x.b), [""]); assert.deepEqual(o.K.hata.map((x) => x.b), [""]);
  assert.ok(!o.K.not.some((x) => /indirildi/.test(x[0])), "'indirildi' denmez"); assert.equal(o.kayit.hidden, true); assert.deepEqual(o.K.mesgul, [true, false]);
  const e = kdOrtam({ en: true }); e.basla(); e.bitir(); await bekle(5); assert.deepEqual(e.K.bildir, ["MP4 download started."]);
  const w = kdOrtam({ ext: "webm" }); w.basla(); w.bitir(); await bekle(5); assert.deepEqual(w.K.bildir, ["WebM indirmesi başladı."]); assert.deepEqual(w.K.indir, ["smc-sepet.webm"]);
  assert.equal(o.K.hazirWebm, false); assert.equal(w.K.hazirWebm, true, "WebM'de not uyarıyla çelişmez (aktarHazir(true))");
});

test("başarı, n sahne sessiz: ses kutusu açıkken sesi hazır olmayan sahne sayısı ekte (TR + EN, tekil/çoğul); ses kapalıyken ek yok", async () => {
  const o = kdOrtam({ sesAcik: true, eksik: [1, 3] }); o.basla(); o.bitir(); await bekle(5);
  assert.deepEqual(o.K.bildir, ["MP4 indirmesi başladı (2 sahne sessiz)."]); assert.equal(o.K.hazir, 1); assert.equal(o.K.durum.length, 1);
  const e1 = kdOrtam({ en: true, sesAcik: true, eksik: [4] }); e1.basla(); e1.bitir(); await bekle(5); assert.deepEqual(e1.K.bildir, ["MP4 download started (1 scene silent)."]);
  const e2 = kdOrtam({ en: true, sesAcik: true, eksik: [0, 1, 2] }); e2.basla(); e2.bitir(); await bekle(5); assert.deepEqual(e2.K.bildir, ["MP4 download started (3 scenes silent)."]);
  const k = kdOrtam({ sesAcik: false, eksik: [1, 3] }); k.basla(); k.bitir(); await bekle(5); assert.deepEqual(k.K.bildir, ["MP4 indirmesi başladı."], "ses kapalı: ek yok");
  const t = kdOrtam({ sesAcik: true, eksik: [] }); t.basla(); t.bitir(); await bekle(5); assert.deepEqual(t.K.bildir, ["MP4 indirmesi başladı."], "ses tam: ek yok");
});

test("tarayıcı sesi almadı (seslendirme vardı, r.audio===false): bildirim yok, uyarı kutusu + Yeniden indir (videoAktar, odak İndir); dosya yine iner", async () => {
  const o = kdOrtam({ sesli: true, audio: false }); o.basla(); o.bitir(); await bekle(5);
  assert.deepEqual(o.K.bildir, []); assert.equal(o.K.hazir, 0); assert.deepEqual(o.K.indir, ["smc-sepet.mp4"]);
  const u = o.K.uyari.at(-1); assert.equal(u.b, "Video sessiz kaydedildi."); assert.equal(u.m, "Tarayıcı seslendirmeyi kayda almadı. Önizlemeyi bir kez oynatıp yeniden indir.");
  assert.equal(u.fn, o.api.videoAktar); assert.equal(u.odak, o.videoB); assert.equal(o.K.durum.length, 1, "duyuru aktarUyari'da (bir kez)");
  const s = kdOrtam({ sesli: false, audio: false }); s.basla(); s.bitir(); await bekle(5); assert.deepEqual(s.K.bildir, ["MP4 indirmesi başladı."], "seslendirme yoksa audio:false uyarı değil");
  const e = kdOrtam({ en: true, sesli: true, audio: false }); e.basla(); e.bitir(); await bekle(5); assert.equal(e.K.uyari.at(-1).b, "The video was recorded without sound.");
});

test("kayıt sırasında sekme gizlendi: bildirim yok, uyarı 'Kayıt sırasında sekmeden çıktın…' + Yeniden indir; ses de yoksa tek kutuda ikisi", async () => {
  const o = kdOrtam({ gizli: true }); o.basla(); o.bitir(); await bekle(5);
  assert.deepEqual(o.K.bildir, []); assert.equal(o.K.hazir, 0); assert.deepEqual(o.K.indir, ["smc-sepet.mp4"]);
  const u = o.K.uyari.at(-1); assert.equal(u.b, "Kayıt sırasında sekmeden çıktın; videoda takılma olabilir."); assert.equal(u.m, "Önizlemeyi izleyip gerekirse yeniden indir."); assert.equal(u.fn, o.api.videoAktar);
  const e = kdOrtam({ en: true, gizli: true }); e.basla(); e.bitir(); await bekle(5);
  assert.equal(e.K.uyari.at(-1).b, "You left this tab during recording; the video may stutter."); assert.equal(e.K.uyari.at(-1).m, "Watch the preview and download again if needed.");
  const ik = kdOrtam({ gizli: true, sesli: true, audio: false }); ik.basla(); ik.bitir(); await bekle(5);
  assert.equal(ik.K.uyari.filter((x) => x.b).length, 1, "tek kutu"); assert.equal(ik.K.uyari.at(-1).b, "Video sessiz kaydedildi."); assert.match(ik.K.uyari.at(-1).m, /sekmeden de çıktın/);
});

test("hata: 'Video kaydedilemedi.' + neden + kod (kodek / tuval / empty_video / kayit_hata) + Yeniden dene (videoAktar), toast yok; odak kayıt bloğundan İndir'e", async () => {
  const durum = [[new DOMException("x", "NotSupportedError"), "kodek"], [new DOMException("x", "SecurityError"), "tuval"], [new Error("empty_video"), "empty_video"], [new Error("recorder_error"), "kayit_hata"], [new Error("Bir <b>şey</b>"), "kayit_hata"]];
  for (const [e, kod] of durum) {
    const o = kdOrtam({ iptalOdak: true }); o.basla(); o.dus(e); await bekle(5);
    const h = o.K.hata.at(-1);
    assert.equal(h.b, "Video kaydedilemedi.", kod); assert.equal(h.kod, kod); assert.equal(h.m, "neden:" + kod, "neden KE.hataMetni({message:kod}) (ham metin yok)");
    assert.equal(h.fn, o.api.videoAktar); assert.equal(h.odak, o.videoB); assert.deepEqual(o.K.bildir, []); assert.deepEqual(o.K.toast, []);
    assert.equal(o.kayit.hidden, true); assert.deepEqual(o.K.mesgul, [true, false]); assert.equal(o.doc.activeElement, o.videoB, "odak gizlenen İptal'den İndir'e");
    assert.ok(!o.K.not.some((x) => x[1] === "hata"), "eski not-hata satırı yok");
  }
  const en = kdOrtam({ en: true }); en.basla(); en.dus(new Error("x")); await bekle(5); assert.equal(en.K.hata.at(-1).b, "Couldn’t record the video.");
  /* odak başka yerdeyse (ör. kullanıcı metin alanına geçti) çekilmez */
  const b = kdOrtam(); b.basla(); const ta = new E("textarea", b.doc); b.doc.body.appendChild(ta); ta.focus(); b.dus(new Error("x")); await bekle(5); assert.equal(b.doc.activeElement, ta);
});

test("kayıt desteklenmiyor (video_unsupported): kutu, kod, yeniden deneme yok; iptal: eski not + tek duyuru, odak İndir'e", async () => {
  const o = kdOrtam({ format: false }); o.api.videoAktar(); await bekle(5);
  const h = o.K.hata.at(-1); assert.equal(h.b, "Video kaydedilemedi."); assert.equal(h.kod, "video_unsupported"); assert.equal(h.fn, null, "yeniden denemek işe yaramaz"); assert.deepEqual(o.K.mesgul, []);
  const r = kdOrtam({ iptalOdak: true }); r.basla(); r.dus(new DOMException("Aborted", "AbortError")); await bekle(5);
  assert.deepEqual(r.K.not.at(-1), ["Kayıt iptal edildi.", ""]); assert.equal(r.K.durum.at(-1), "Kayıt iptal edildi."); assert.equal(r.K.hata.filter((x) => x.b).length, 0); assert.equal(r.doc.activeElement, r.videoB);
});

test("başlarken eski hata ve uyarı kutuları kapanır; meşgulken ikinci tık yok sayılır; bitiş yeni kurguya dokunmaz", async () => {
  const o = kdOrtam(); o.basla(); assert.equal(o.K.hata[0].b, ""); assert.equal(o.K.uyari[0].b, "");
  o.api.videoAktar(); assert.equal(o.K.gizliCagri, 1, "meşgulken yeni kayıt başlamaz");
  const y = kdOrtam(); y.basla(); const yeni = { mesgul: false, iptal: null }; y.st.iptal = { baska: 1 }; y.bitir(); await bekle(5);
  assert.equal(y.kayit.hidden, false, "iptal nesnesi değiştiyse (yeni kurgu) bitiş kayıt bloğuna dokunmaz"); void yeni;
});

/* ---------- studyo-kurgu-ek ---------- */
function keOrtam({ vid = true, en = false, ext = "mp4", yayinaGit = true } = {}) {
  const doc = belge(), K = { toast: [], durum: [], git: 0 };
  const window = { addEventListener() {}, Studyo: {} };
  const eylem = new E("div", doc, "kr-eylem"); doc.body.appendChild(eylem); eylem.appendChild(new E("button", doc, "btn kr-yayin-git"));
  const st = { mesgul: false, sahneler: [{ text: "a" }, { text: "b" }] };
  const ctx = { T: en ? TEN : T, EN: en, VID: vid, MOD: vid ? "video" : "gorsel", d: doc, st, el: el(doc), dugme: dugmeF(doc), ikon: () => new E("svg", doc), pasif, pasifMi, dby, nedenP() {},
    S: { toast: (m) => K.toast.push(m), durum: (m) => K.durum.push(m) },
    M: { videoFormat: () => (ext ? { ext } : null) }, R: { eylem }, listeKur() {}, guncelle() {}, oynatYaz() {}, tekil: (i) => (i + 1) + ". sahne", kaynakMetni: () => "", AZ: true,
    vidBirak() {}, varlikBirak() {}, stokVar: () => true, denemeDurum: () => "", MESGUL_NEDEN: "", kutDurum: () => false, marka: {}, $: () => null, aktar() {} };
  if (yayinaGit) ctx.yayinaGit = () => { K.git++; };
  vm.runInNewContext(KE, { window, document: doc, URL: { revokeObjectURL() {} }, Promise, setTimeout, clearTimeout });
  const ham = window.Studyo.kurguEk(ctx);
  /* kvux13: KU sahneKur sırası — Video'da İndir ▾ eylemKur'da (indirKur, satırın başı), durum bloğu (aktarKur) ondan sonra kurulur */
  const api = Object.assign({}, ham, { aktarKur: () => { if (vid && !ctx.R.indirG) eylem.insertBefore(ham.indirKur(), eylem.firstChild); return ham.aktarKur(); } });
  return { api, K, ctx, doc, eylem };
}

test("AK-D6(a): WebM'de kalıcı kit uyarısı (ck-uyari--uyari, rolsüz), İndir'in açıklaması (kvux13: durum bloğunun son öğesi); MP4'te ve Görsel'de yok", () => {
  const o = keOrtam({ ext: "webm" }); const k = o.api.aktarKur(); o.doc.body.appendChild(k);
  const vb = o.ctx.R.videoB, wu = k.cocuk.at(-1);
  assert.equal(o.eylem.cocuk[0].cocuk[0], vb, "İndir satırın başında (gkux9; kvux13: bölünmüş İndir'in ana parçası)");
  assert.ok(!o.eylem.hepsi().some((x) => x.sinifVar("kr-webm-uyari")), "kvux13: eylem satırında değil");
  assert.ok(wu.sinifVar("kr-webm-uyari") && wu.sinifVar("ck-uyari") && wu.sinifVar("ck-uyari--uyari"), wu.className); assert.equal(wu.getAttribute("role"), null);
  assert.equal(wu.cocuk[0].tagName, "SVG", "kit ikon gövdeden önce");
  assert.equal(wu.querySelector("ck-uyari__baslik").textContent, "Video WebM olarak iner.");
  assert.match(wu.querySelector("ck-uyari__metin").textContent, /^Tarayıcın MP4 üretemiyor\. Instagram bu biçimi kabul etmez, TikTok reddedebilir; Chrome ya da Safari’nin güncel sürümüyle indir\.$/);
  assert.equal(wu.id, "kr-video-webm"); assert.match(vb.getAttribute("aria-describedby"), /\bkr-video-webm\b/);
  const e = keOrtam({ ext: "webm", en: true }); assert.equal(e.api.aktarKur().cocuk.at(-1).querySelector("ck-uyari__baslik").textContent, "The video downloads as WebM.");
  const m = keOrtam({ ext: "mp4" }); const mk = m.api.aktarKur(); assert.ok(!m.eylem.hepsi().some((x) => x.sinifVar("kr-webm-uyari")) && !mk.querySelector("kr-webm-uyari"));
  const g = keOrtam({ vid: false, ext: "webm" }); const gk = g.api.aktarKur(); assert.ok(!g.eylem.hepsi().some((x) => x.sinifVar("kr-webm-uyari")) && !gk.querySelector("kr-aktar-uyari"), "Görsel değişmez");
  /* YY'nin WEBM sözüyle aynı söz: MP4 yok, Instagram kabul etmez, TikTok reddedebilir, güncel Chrome/Safari */
  assert.ok(YY.includes("Instagram bu biçimi kabul etmez, TikTok reddedebilir; Chrome ya da Safari’nin güncel sürümüyle"));
});

test("aktarUyari: kit uyarı kutusu (rolsüz), bir kez duyurur, Yeniden indir işi başlatır ve odak işin düğmesine; boş çağrı gizler; meşgulken çalışmaz", () => {
  const o = keOrtam(); const k = o.api.aktarKur(); o.doc.body.appendChild(k);
  const uk = k.querySelector("kr-aktar-uyari"); assert.ok(uk.sinifVar("ck-uyari") && uk.sinifVar("ck-uyari--uyari")); assert.equal(uk.hidden, true); assert.equal(uk.getAttribute("role"), null);
  assert.ok(k.cocuk.indexOf(uk) < k.cocuk.indexOf(k.querySelector("kr-aktar-hata")), "uyarı hata kutusundan önce, notun altında");
  let n = 0; const vb = o.ctx.R.videoB;
  o.api.aktarUyari("Kayıt sırasında sekmeden çıktın; videoda takılma olabilir.", "Önizlemeyi izleyip gerekirse yeniden indir.", () => n++, vb);
  assert.equal(uk.hidden, false); assert.deepEqual(o.K.durum, ["Kayıt sırasında sekmeden çıktın; videoda takılma olabilir. Önizlemeyi izleyip gerekirse yeniden indir."]); assert.deepEqual(o.K.toast, []);
  const d = uk.querySelector("kr-aktar-uyari-d"); assert.ok(d.sinifVar("btn-cizgi") && d.sinifVar("btn-kucuk"), "çizgili küçük düğme (amber değil)"); assert.equal(d.textContent, "Yeniden indir");
  o.ctx.st.mesgul = true; d.click(); assert.equal(n, 0); o.ctx.st.mesgul = false;
  d.focus(); d.click(); assert.equal(n, 1); assert.equal(uk.hidden, true); assert.equal(o.doc.activeElement, vb);
  o.api.aktarUyari("X", "", null); assert.equal(uk.querySelector("ck-uyari__metin").hidden, true); assert.equal(uk.querySelector("ck-uyari__eylem").hidden, true, "iş yoksa düğme gizli");
  const e = keOrtam({ en: true }); const ek = e.api.aktarKur(); assert.equal(ek.querySelector("kr-aktar-uyari-d").textContent, "Download again");
  /* koyu sahnede kitin açık yüzeyindeki kutu: düğme kitin metin/kenar/odak rengini alır (açık temada beyaz metin okunmuyordu); kvux13: durum bloğunda (studyo-video.css) */
  assert.ok(oku("assets/studyo-video.css").includes('body[data-studyo="video"] #icerik .st-onizle .kr-sahne-k .kr-aktar-durum>:is(.kr-aktar-uyari,.kr-webm-uyari){--ink:var(--ck-fg);--ink2:var(--ck-fg-2);--line:var(--ck-line-strong);--yuzey-hover:var(--ck-hover);--ck-focus:var(--ck-fg);--focus:var(--ck-focus)}'));
});

test("aktarHazir: not 'Paylaşmaya hazır · Yayınla / Paylaş', bağlantı #kr-yayin ve tıkta yayinaGit (sayfa kaymaz); yayinaGit yoksa düz bağlantı; EN", () => {
  const o = keOrtam(); const k = o.api.aktarKur(); o.doc.body.appendChild(k); const n = o.ctx.R.aktarNot;
  o.api.aktarHazir();
  assert.equal(n.textContent, "Paylaşmaya hazır · Yayınla / Paylaş"); assert.ok(n.sinifVar("not-ok")); assert.equal(n.getAttribute("role"), null, "not canlı bölge değil");
  const a = n.querySelector("kr-aktar-yayin"); assert.equal(a.tagName, "A"); assert.equal(a.href, "#kr-yayin");
  const ev = a.click(); assert.equal(o.K.git, 1); assert.equal(ev.varsayilan, true);
  assert.deepEqual(o.K.durum, [], "#durum yazılmaz");
  o.api.aktarNot(""); assert.equal(n.textContent, ""); assert.ok(!n.sinifVar("not-ok"));
  const y = keOrtam({ yayinaGit: false }); y.api.aktarKur(); y.api.aktarHazir(); const ev2 = y.ctx.R.aktarNot.querySelector("kr-aktar-yayin").click(); assert.equal(ev2.varsayilan, false);
  const e = keOrtam({ en: true }); e.api.aktarKur(); e.api.aktarHazir(); assert.equal(e.ctx.R.aktarNot.textContent, "Ready to share · Publish / Share");
  assert.ok(KU.includes("ozetYaz:ozetYaz,tekMi:tekMi,yayinaGit:yayinaGit,"), "KU ctx yayinaGit'i verir");
  assert.ok(oku("assets/studyo-kurgu.css").includes(".kr-aktar-not a{color:inherit;font-weight:var(--w-600);text-underline-offset:2px;text-decoration-color:currentColor}"), "bağlantı ve alt çizgisi notun rengini alır (amber değil)");
  /* WebM: üstteki kalıcı kutu "Instagram kabul etmez" der; not çelişmez */
  const w = keOrtam({ ext: "webm" }); w.api.aktarKur(); w.api.aktarHazir(true); assert.equal(w.ctx.R.aktarNot.textContent, "Instagram dışında paylaşmaya hazır · Yayınla / Paylaş");
  const we = keOrtam({ ext: "webm", en: true }); we.api.aktarKur(); we.api.aktarHazir(true); assert.equal(we.ctx.R.aktarNot.textContent, "Ready to share outside Instagram · Publish / Share");
});

test("gizliIzle (tek yardımcı, ctx.KE): bitir() kayıt boyunca bir kez bile gizlendiyse true, dinleyiciyi kaldırır; başta gizliyse de true", () => {
  const o = keOrtam(); const g = o.api.gizliIzle(); assert.equal(o.doc.dinle.visibilitychange.length, 1);
  assert.equal(g.bitir(), false); assert.equal(o.doc.dinle.visibilitychange.length, 0);
  const g2 = o.api.gizliIzle(); o.doc.gizle(true); o.doc.gizle(false); assert.equal(g2.bitir(), true, "gizlenip geri gelse de iz kalır");
  o.doc.hidden = true; const g3 = o.api.gizliIzle(); o.doc.hidden = false; assert.equal(g3.bitir(), true); o.doc.hidden = false;
  assert.ok(KD.includes("gizliIzle=KE.gizliIzle||") && (KD.match(/gizliIzle\(\)/g) || []).length === 1, "KD'de yalnız videoAktar kullanır (YY planla kvux9, KU liEkle kvux13 aynı yardımcıyı KE'den alır)");
});

test("hataMetniYerel: kodek / tuval / kayit_hata metinleri (TR + EN); kv2ux8: Video'da kare tekil (YY de kullanır)", () => {
  const o = keOrtam(), e = keOrtam({ en: true }), m = (x, k) => x.api.hataMetni({ message: k });
  assert.equal(m(o, "kodek"), "Tarayıcın bu video biçimini kaydedemedi. Chrome ya da Safari’nin güncel sürümüyle yeniden dene.");
  assert.equal(m(o, "tuval"), "Bir sahnedeki görsel ya da klip güvenlik nedeniyle kayda alınamadı. Son eklediğin medyayı “Medyayı değiştir”den değiştirip yeniden dene.");
  assert.equal(m(o, "kayit_hata"), "Tarayıcı kaydı yarıda kesti. Yeniden dene; olmazsa bu kareyi PNG olarak indir.");
  assert.equal(m(e, "kodek"), "Your browser couldn’t record this video format. Try again with an up-to-date Chrome or Safari.");
  assert.equal(m(o, "video_unsupported"), "Bu tarayıcı video kaydını desteklemiyor; ekrandaki kareyi PNG olarak indirebilirsin.");
  assert.equal(m(o, "empty_video"), "Kayıt boş çıktı. Sekmeyi açık tutup yeniden dene.");
  assert.equal(o.api.hataMetni(new DOMException("x", "NotSupportedError")), "Dışa aktarılamadı. Yeniden dene; olmazsa bu kareyi PNG olarak indir.", "ham hata (YY yolu) varsayılanda");
});

test("AK-D5 + DG-B5: Video meşgul nedeni yeni söz, Görsel eski; YY GENEL kipte İptal'siz; ses metinleri biçimsiz, hak metni bayt bayt aynı", () => {
  assert.ok(KU.includes("var MESGUL_NEDEN=VID?T('Dışa aktarma sürüyor; bitince ya da İptal edince açılır.','Export in progress; available again when it finishes or you press Cancel.'):T('Önceki istek sürüyor.','The previous request is still running.');"));
  assert.ok(YY.includes("    MESGUL_NEDEN:t('Dışa aktarma sürüyor; bitince açılır.','Export in progress; available again when it finishes.'),"));
  assert.ok(!YY.includes("Önceki istek sürüyor."));
  /* GENEL kipte meşgul hiç açılmaz (KE.mesgul boş); İptal düğmesi de yok */
  assert.ok(YY.includes("R:{kayit:{hidden:true}}") && YY.includes("KE:{mesgul:function(){},"));
  assert.ok(KS.includes("Bir video 1 hak kullanır; 24 saat içinde ses ve metin değişiklikleri ek hak harcamaz. Ses videoya eklenir, yalnız bu sekmede tutulur.','"));
  assert.ok(KS.includes("One video uses 1 credit; voice and text changes within 24 hours don’t use another. The audio goes into the video and stays only in this tab.')"));
  assert.ok(KS.includes(":T('Sesli önizleme hazır. İndirdiğin video da sesli olur.','Voiced preview is ready. Your downloaded video has sound too.');"));
  assert.ok(!/MP4’e eklenir|MP4 de sesli|into the MP4|The MP4 includes/.test(KS));
});

test("kaynak: CSP uyumu (innerHTML/satır içi stil yok), motor ve PNG/PDF yolları aynı, eski 'Video indirildi' metni yok", () => {
  const kd = KD.replace(/\/\*[\s\S]*?\*\//g, ""), ke = KE.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const s of [kd, ke]) assert.ok(!/innerHTML|\.style\.(?!setProperty)|confirm\(|alert\(/.test(s));
  assert.ok(!/Video indirildi|Video downloaded|sessiz indirildi/.test(KD));
  assert.ok(KD.includes("indir(b,'smc-'+slug()+(tk?'':'-'+iki(i+1))+'.png')") && KD.includes("indir(r.blob,ad+r.ext)"));
  const motor = oku("assets/studyo-motor.js"); assert.ok(motor.includes("resolve({ blob: blob, mime: fmt.mime, ext: fmt.ext, audio: !!adest });"));
});

/* ---------- inceleme düzeltmeleri ---------- */
test("inceleme: WebM sözü tek kaynakta (KE.WEBM_SOZ); YY Video kipinde onu kullanır, İndir altındaki kutu görünürken kanal listesinde yalnız kısa neden (KE.WEBM_IG)", () => {
  const o = keOrtam({ ext: "webm" }); o.api.aktarKur();
  assert.equal(o.api.WEBM_SOZ, "Video WebM olarak iner. Tarayıcın MP4 üretemiyor. Instagram bu biçimi kabul etmez, TikTok reddedebilir; Chrome ya da Safari’nin güncel sürümüyle indir.");
  assert.ok(o.ctx.R.webmU && o.ctx.R.webmU.sinifVar("kr-webm-uyari") && o.ctx.R.webmU.parentNode.sinifVar("kr-aktar-durum"), "kutu ctx.R.webmU'da (kvux13: durum bloğunda)");
  const m = keOrtam({ ext: "mp4" }); m.ctx.R.webmU = "eski"; m.api.aktarKur(); assert.equal(m.ctx.R.webmU, null, "MP4'te yeniden kurulumda temizlenir");
  assert.equal(keOrtam({ ext: "webm", en: true }).api.WEBM_SOZ, "The video downloads as WebM. Your browser can’t produce MP4. Instagram doesn’t accept this format and TikTok may reject it; download with an up-to-date Chrome or Safari.");
  assert.ok(YY.includes("function webmSoz(){var K=!GENEL&&!GORSEL&&c.KE;return K&&K.WEBM_SOZ||WEBM}"));
  assert.ok(YY.includes("var webmP=el('p','ipucu kr-yy-webm',webmSoz());"));
  assert.equal(o.api.WEBM_IG, "Instagram kapalı: tarayıcın MP4 üretemiyor, video WebM iner.");
  assert.equal(keOrtam({ en: true }).api.WEBM_IG, "Instagram is off: your browser can’t produce MP4, so the video downloads as WebM.");
  assert.ok(YY.includes("var wu=!GENEL&&c.R&&c.R.webmU,kisa=wu&&wu.isConnected&&!wu.hidden&&c.KE&&c.KE.WEBM_IG;"));
  /* kvux9: kayıt hiç yoksa (fmtYok) WebM sözü gizli kalır; WebM'de eskisi gibi görünür */
  assert.ok(YY.includes("webmP.textContent=kisa||webmSoz();webmP.hidden=fmtYok;"));
  assert.ok(YY.includes("if(!s.length){var wm=webmSoz();ciktiYaz([wm],'uyari');return null}"));
});

test("inceleme: meşgul sözü İptal yokken İptal'den söz etmez (Video PNG: mesgul(true,true)); Görsel'de söz hep MESGUL_NEDEN", async () => {
  const o = kdOrtam(); o.api.pngAktar(0); await bekle(5); assert.deepEqual(o.K.kisa, [true, false]);
  const v = kdOrtam(); v.basla(); assert.deepEqual(v.K.kisa, [false], "video kaydı İptal'li bloğu açar");
  /* nedenP ctx'ten kurulumda okunur: Video ve Görsel için ayrı kurulum */
  const doc = belge(), win = { addEventListener() {}, Studyo: {} }, nl = [];
  const mk = (vid) => ({ T, EN: false, VID: vid, MOD: vid ? "video" : "gorsel", d: doc, st: { mesgul: false, sahneler: [] }, el: el(doc), dugme: dugmeF(doc), ikon: () => new E("svg", doc), pasif, pasifMi, dby,
    nedenP: (id, s, m, on) => { if (/-mesgul$/.test(id)) nl.push([vid, m, on]); } /* kvux6: kayıt kilidinin nedeni ayrı kimlikte (kr-video-kayit-neden) */, S: { toast() {}, durum() {} }, M: { videoFormat: () => ({ ext: "mp4" }) }, R: {}, oynatYaz() {}, MESGUL_NEDEN: vid ? "İPTALLİ" : "GÖRSEL", AZ: true });
  vm.runInNewContext(KE, { window: win, document: doc, URL: { revokeObjectURL() {} }, Promise, setTimeout, clearTimeout });
  const av = win.Studyo.kurguEk(mk(true)); av.mesgul(true, true); av.mesgul(false); av.mesgul(true);
  const ag = win.Studyo.kurguEk(mk(false)); ag.mesgul(true, true);
  /* kvux6 inceleme #4: video kaydında (kilit) kartın sözü gizli; tek neden eylem satırında (kr-video-kayit-neden) */
  assert.deepEqual(nl, [[true, "Dışa aktarma sürüyor; bitince açılır.", true], [true, "İPTALLİ", false], [true, "İPTALLİ", false], [false, "GÖRSEL", true]]);
});

test("inceleme: yeni iş başlarken (mesgul(true): PNG, Planla, LinkedIn'e ekle) eski uyarı kutusu kapanır, odak kutudaysa İndir'e", () => {
  const o = keOrtam(); const k = o.api.aktarKur(); o.doc.body.appendChild(k); const vb = o.ctx.R.videoB;
  o.api.aktarUyari("Kayıt sırasında sekmeden çıktın; videoda takılma olabilir.", "x", () => {}, vb);
  const uk = k.querySelector("kr-aktar-uyari"); assert.equal(uk.hidden, false);
  uk.querySelector("kr-aktar-uyari-d").focus();
  o.api.mesgul(true, true); assert.equal(uk.hidden, true); assert.equal(o.doc.activeElement, vb); o.api.mesgul(false);
  assert.equal(o.K.durum.length, 1, "kapanış duyurulmaz");
});

test("inceleme: dosya indikten sonra bir aksaklık 'kaydedilemedi' demez; motor eşzamanlı atarsa kutu çıkar ve kayıt bloğu kapanır", async () => {
  const o = kdOrtam({ sonraAt: true }); o.basla(); o.bitir(); await bekle(5);
  assert.deepEqual(o.K.indir, ["smc-sepet.mp4"]); assert.equal(o.K.hata.filter((x) => x.b).length, 0, "indi: hata kutusu yok"); assert.equal(o.kayit.hidden, true); assert.deepEqual(o.K.mesgul, [true, false]);
  const z = kdOrtam({ esZamanliAt: true }); z.basla(); await bekle(5);
  const h = z.K.hata.at(-1); assert.equal(h.b, "Video kaydedilemedi."); assert.equal(h.kod, "kayit_hata"); assert.equal(z.kayit.hidden, true); assert.deepEqual(z.K.mesgul, [true, false]);
});

/* ---------- ?v ---------- */
test("?v (inceleme sonrası bir kez daha): studyo-kurgu.js f47, studyo-kurgu-ek.js f17, studyo-kurgu-ses.js f7, studyo-kurgu.css f19 (Video + Görsel, TR + EN), studyo-kurgu-yayin.js f18 (+ AI Video, Editör); tembel kurgu-degis.js f12; eski yok", () => {
  const V = { "studyo-kurgu.js": ["f108", "f107", "f106", "f105", "f104", "f103", "f102", "f101", "f100", "f99", "f96", "f95", "f94", "f93", "f92", "f91", "f90", "f89", "f88", "f87", "f86", "f85", "f84", "f83", "f82", "f81", "f80", "f79", "f78", "f77", "f76", "f75", "f74", "f73", "f72", "f71", "f70", "f69", "f68", "f67", "f66", "f65", "f64", "f63", "f60", "f59", "f58", "f57", "f56", "f55", "f54", "f53", "f52", "f51", "f50", "f49", "f48", "f47", "f46", "f45"], "studyo-kurgu-ek.js": ["f55", "f54", "f53", "f52", "f51", "f50", "f49", "f48", "f47", "f46", "f45", "f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34", "f33", "f32", "f27", "f26", "f25", "f24", "f23", "f22", "f21", "f20", "f19", "f18", "f17", "f16", "f15"], "studyo-kurgu-ses.js": ["f21", "f20", "f19", "f18", "f17", "f16", "f15", "f14", "f13", "f12", "f11", "f10", "f9", "f8", "f7", "f6", "f5"], "studyo-kurgu-yayin.js": ["f55", "f54", "f51", "f50", "f49", "f48", "f47", "f46", "f45", "f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34", "f33", "f32", "f31", "f30", "f29", "f28", "f27", "f26", "f25", "f24", "f23", "f22", "f21", "f20", "f19", "f18", "f17", "f16"], "studyo-kurgu.css": ["f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34", "f33", "f32", "f31", "f30", "f29", "f28", "f27", "f24", "f23", "f22", "f21", "f20", "f19", "f18", "f17"] };
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const say = {};
  for (const p of html) {
    const h = oku(p);
    for (const [f, [y, e]] of Object.entries(V)) {
      const q = f.replace(/\./g, "\\.");
      assert.equal((h.match(new RegExp(`/assets/${q}\\?v=${e}"`, "g")) || []).length, 0, `${p} ${f} eski ${e}`);
      const tum = (h.match(new RegExp(`/assets/${q}\\?v=`, "g")) || []).length, yeni = (h.match(new RegExp(`/assets/${q}\\?v=${y}"`, "g")) || []).length;
      assert.equal(tum, yeni, `${p} ${f}`); say[f] = (say[f] || 0) + yeni;
    }
  }
  assert.equal(say["studyo-kurgu.js"], 4); assert.equal(say["studyo-kurgu-ek.js"], 4); assert.equal(say["studyo-kurgu-ses.js"], 4); assert.equal(say["studyo-kurgu-yayin.js"], 8); assert.equal(say["studyo-kurgu.css"], 4);
  assert.ok(KU.includes("var MV={'kurgu-degis.js':'f29',") && !/'kurgu-degis\.js':'f1[01]'/.test(KU));
});
