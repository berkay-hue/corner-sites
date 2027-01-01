// node --test src/studyo-kvux6.test.mjs — 26.12 Kısa video kvux6 [ortak-VID: KE + KD + KSU + KU(R.panel, Oran) + kabuk] (kvux YOL §kvux6).
// Kayıt ve seslendirme sürerken kilit + çıkış onayı:
//   DG-B1: video kaydında (Video'da KE.mesgul(true), kisa değil) panelin kartları inert + aria-busy (Yayınla kartı hariç), "Medyayı değiştir" ve
//          Oran pasif, eylem satırında tek neden "Video kaydediliyor; bitince ya da İptal edince düzenleyebilirsin.", İptal açık; KD degisAc meşgulken açılmaz.
//   DG-B2: kurgu kabuğa S.mesgulAyar('kayit'|'ses') bildirir; çıkış onayı nedene göre (kayıt > ses > eski metin), ck.onayla yolu aynı.
//   Y4: brif "Yeniden üret" ve uret() başı kilidi okur: kayıtta Yeniden üret + "Konu ve ayarlar" pasif, seste yalnız Yeniden üret; neden #brif-mesgul.
// Görsel (PNG/PDF), Blog mesgulAyar('mp4'), LinkedIn/IG/Reels üretim çıkış onayı aynı kalır. Dosyalar vm'de küçük sahte DOM ile çalışır (kvux4 deseni).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KD = oku("assets/kurgu-degis.js");
const KE = oku("assets/studyo-kurgu-ek.js");
const KU = oku("assets/studyo-kurgu.js");
const KSU = oku("assets/kurgu-ses-ui.js");
const K = oku("assets/studyo-kabuk.js");
const CSS = oku("assets/studyo-kurgu.css");
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const T = (tr, en) => tr;
const TEN = (tr, en) => en;
const KAYIT_TR = "Video kaydediliyor; bitince ya da İptal edince düzenleyebilirsin.";
const KAYIT_EN = "Your video is recording; you can edit again when it finishes or you press Cancel.";
/* inceleme #7: brif sözü "Yeniden üret"e bağlı: üretmeyi söyler; iki kayıtta da düğmenin adı "İptal" */
const BRIF_KAYIT_TR = "Video kaydediliyor; bitince ya da İptal edince yeniden üretebilirsin.";
const BRIF_KAYIT_EN = "Your video is recording; you can regenerate when it finishes or you press Cancel.";
const SES_TR = "Seslendirme sürüyor; bitince ya da İptal edince yeniden üretebilirsin.";
const SES_EN = "The voiceover is still being created; you can regenerate when it finishes or you press Cancel.";
const KISA_TR = "Dışa aktarma sürüyor; bitince açılır.";
const CIKIS_ESKI = "Taslak hâlâ hazırlanıyor. Sayfadan çıkarsan bu sekmede yarıda kalabilir. Yine de çıkılsın mı?";
const CIKIS_KAYIT = "Video kaydı sürüyor. Sayfadan çıkarsan kayıt yarıda kalır. Yine de çıkılsın mı?";
const CIKIS_SES = "Seslendirme sürüyor. Sayfadan çıkarsan seslendirme yarıda kalır. Yine de çıkılsın mı?";

/* ---------- sahte DOM (kvux4 deseni + children) ---------- */
class E {
  constructor(tag, doc, cls) { this.tagName = String(tag).toUpperCase(); this.doc = doc; this.className = cls || ""; this.cocuk = []; this.attrs = {}; this.hidden = false; this.parentNode = null; this.dinle = {}; this._t = ""; }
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
  click() { const ev = { target: this, varsayilan: false, preventDefault() { this.varsayilan = true; } }; (this.dinle.click || []).forEach((f) => f(ev)); return ev; }
  focus() { this.doc.activeElement = this; }
  contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; }
  hepsi() { return this.cocuk.flatMap((c) => [c, ...c.hepsi()]); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) { const k = sel.replace(/^\./, ""); return this.hepsi().filter((e) => e.sinifVar(k)); }
}
function belge() {
  const doc = { activeElement: null, hidden: false, dinle: {} };
  doc.body = new E("body", doc); doc.activeElement = doc.body;
  doc.createElement = (t) => new E(t, doc);
  doc.createTextNode = (t) => { const x = new E("#text", doc); x._t = String(t); return x; };
  doc.getElementById = (id) => doc.body.hepsi().find((e) => e.id === id) || null;
  doc.addEventListener = (t, f) => { (doc.dinle[t] = doc.dinle[t] || []).push(f); };
  doc.removeEventListener = (t, f) => { doc.dinle[t] = (doc.dinle[t] || []).filter((x) => x !== f); };
  return doc;
}
const el = (doc) => (tag, cls, metin) => { const e = new E(tag, doc, cls); if (metin != null) e.textContent = metin; return e; };
const dugmeF = (doc) => (cls, ik, metin, etiket) => { const b = new E("button", doc, "btn " + cls); if (metin) b.appendChild(new E("span", doc)).textContent = metin; if (etiket) b.setAttribute("aria-label", etiket); return b; };
const pasif = (b, x) => { if (!b) return; if (x) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled"); };
const pasifMi = (b) => b.getAttribute("aria-disabled") === "true";
const dby = (b, id, on) => { if (!b || !id) return; const l = (b.getAttribute("aria-describedby") || "").split(/\s+/).filter((x) => x && x !== id); if (on) l.push(id); if (l.length) b.setAttribute("aria-describedby", l.join(" ")); else b.removeAttribute("aria-describedby"); };

/* ---------- studyo-kurgu-ek: kayıt kilidi ---------- */
function keOrtam({ vid = true, en = false, mesgulAyar = true } = {}) {
  const doc = belge(), K = { durum: [], toast: [], isaret: [] };
  const window = { addEventListener() {}, Studyo: {} };
  const kr = doc.body.appendChild(new E("div", doc, "kr"));
  const sahneK = kr.appendChild(new E("div", doc, "kr-sahne-k"));
  const eylem = sahneK.appendChild(new E("div", doc, "kr-eylem"));
  const yayinB = eylem.appendChild(new E("button", doc, "btn kr-yayin-git"));
  const degisB = eylem.appendChild(new E("button", doc, "btn kr-degis-ac"));
  const ok = eylem.appendChild(new E("div", doc, "kr-oran-k")); const oranSel = ok.appendChild(new E("select", doc, "st-girdi kr-oran-sec"));
  const panel = kr.appendChild(new E("div", doc, "kr-panel"));
  const kartlar = ["kr-grup sahne", "kr-ses-kart", "kr-grup tasarim", "kr-grup marka", "kr-grup aciklama", "kr-yayin"].map((c) => panel.appendChild(new E("div", doc, c)));
  const metin = kartlar[0].appendChild(new E("textarea", doc));
  const st = { mesgul: false, iptal: null, sahneler: [{ text: "a" }, { text: "b" }] };
  /* nedenP: studyo-kurgu.js'teki gibi (yoksa sonra'nın arkasına p; metin + hidden) */
  const nedenP = (id, sonra, m, on) => { let p = doc.getElementById(id); if (!p) { if (!on || !sonra || !sonra.parentNode) return null; p = new E("p", doc, "ipucu st-neden"); p.id = id; sonra.parentNode.insertBefore(p, sonra.nextSibling); } if (p.textContent !== m) p.textContent = m; p.hidden = !on; return p; };
  const R = { kr, eylem, yayinB, degisB, oranSel, panel };
  const Sx = { toast: (m) => K.toast.push(m), durum: (m) => K.durum.push(m) };
  if (mesgulAyar) Sx.mesgulAyar = (a, v) => K.isaret.push(a + ":" + (v ? 1 : 0));
  const ctx = { T: en ? TEN : T, EN: en, VID: vid, MOD: vid ? "video" : "gorsel", d: doc, st, el: el(doc), dugme: dugmeF(doc), ikon: () => new E("svg", doc), pasif, pasifMi, dby, nedenP,
    S: Sx, M: { videoFormat: () => ({ ext: "mp4" }) }, R, listeKur() {}, guncelle() {}, oynatYaz() {}, tekil: (i) => (i + 1) + ". sahne", kaynakMetni: () => "", AZ: true,
    vidBirak() {}, varlikBirak() {}, stokVar: () => true, denemeDurum: () => "", MESGUL_NEDEN: vid ? "Dışa aktarma sürüyor; bitince ya da İptal edince açılır." : "Önceki istek sürüyor.", kutDurum: () => false, marka: {}, $: () => null, aktar() {} };
  vm.runInNewContext(KE, { window, document: doc, URL: { revokeObjectURL() {} }, Promise, setTimeout, clearTimeout });
  const ham = window.Studyo.kurguEk(ctx);
  /* kvux13: KU sahneKur sırası — Video'da İndir ▾ eylemKur'da (indirKur, satırın başı), durum bloğu (aktarKur) ondan sonra; İndir bilgi satırını açıklama olarak okur */
  const api = Object.assign({}, ham, { aktarKur: () => { if (vid && !R.indirG) eylem.insertBefore(ham.indirKur(), eylem.firstChild); return ham.aktarKur(); } });
  return { api, K, ctx, doc, R, kartlar, metin, ok, st };
}
const inertMi = (e) => e.hasAttribute("inert");

test("DG-B1: video kaydında panel kartları inert + aria-busy (Yayınla kartı hariç), Medyayı değiştir + Oran pasif, tek neden Oran'dan sonra; İptal açık; bitince hepsi geri", () => {
  const o = keOrtam(); const k = o.api.aktarKur(); o.doc.body.appendChild(k);
  o.api.mesgul(true);
  o.kartlar.slice(0, 5).forEach((c) => { assert.ok(inertMi(c), c.className); assert.equal(c.getAttribute("aria-busy"), "true"); });
  assert.ok(!inertMi(o.kartlar[5]) && o.kartlar[5].getAttribute("aria-busy") === null, "Yayınla kartı kendi kaydını yürütür, durumunu duyurur: kilitlenmez");
  assert.ok(!inertMi(o.R.panel), "panelin kendisi değil kartları");
  for (const b of [o.R.degisB, o.R.oranSel]) { assert.ok(pasifMi(b)); assert.match(b.getAttribute("aria-describedby"), /\bkr-video-kayit-neden\b/); }
  assert.ok(!pasifMi(o.R.yayinB), "Yayınla / Paylaş kartına götürür; kart açık");
  const p = o.doc.getElementById("kr-video-kayit-neden");
  assert.equal(p.textContent, KAYIT_TR); assert.equal(p.hidden, false); assert.equal(p.parentNode, o.R.eylem, "eylem satırının içinde");
  assert.equal(o.R.eylem.cocuk[o.R.eylem.cocuk.indexOf(o.ok) + 1], p, "Oran'dan hemen sonra");
  assert.equal(p.getAttribute("role"), null, "neden canlı bölge değil (kayıt başlangıcı S.durum ile duyurulur)");
  const ip = o.ctx.R.kayitIptal; assert.ok(ip && !pasifMi(ip) && !k.hasAttribute("inert"), "İptal açık"); assert.equal(ip.textContent, "İptal");
  assert.deepEqual(o.K.isaret, ["kayit:1"]);
  o.api.mesgul(true); assert.deepEqual(o.K.isaret, ["kayit:1"], "ikinci çağrı yeni işaret yazmaz");
  o.api.mesgul(false);
  o.kartlar.forEach((c) => { assert.ok(!inertMi(c)); assert.equal(c.getAttribute("aria-busy"), null); });
  for (const b of [o.R.degisB, o.R.oranSel]) { assert.ok(!pasifMi(b)); assert.equal(b.getAttribute("aria-describedby"), null); }
  assert.equal(p.hidden, true); assert.deepEqual(o.K.isaret, ["kayit:1", "kayit:0"]);
  /* EN */
  const e = keOrtam({ en: true }); e.api.aktarKur(); e.api.mesgul(true); assert.equal(e.doc.getElementById("kr-video-kayit-neden").textContent, KAYIT_EN);
});

test("DG-B1: kilit yalnız video kaydında — Video'da kısa iş (Bu kareyi PNG indir) ve Görsel'in PNG/PDF işleri kilitlemez, kabuğa işaret yazmaz", () => {
  const o = keOrtam(); o.api.aktarKur(); o.api.mesgul(true, true);
  assert.ok(o.kartlar.every((c) => !inertMi(c))); assert.ok(!pasifMi(o.R.degisB) && !pasifMi(o.R.oranSel)); assert.equal(o.doc.getElementById("kr-video-kayit-neden"), null); assert.deepEqual(o.K.isaret, []);
  o.api.mesgul(false); assert.deepEqual(o.K.isaret, []);
  const g = keOrtam({ vid: false }); g.api.aktarKur(); g.api.mesgul(true);
  assert.ok(g.kartlar.every((c) => !inertMi(c)), "Görsel: kart kilidi yok"); assert.ok(!pasifMi(g.R.degisB) && !pasifMi(g.R.oranSel)); assert.deepEqual(g.K.isaret, []);
  assert.equal(g.doc.getElementById("kr-gorsel-kayit-neden"), null); g.api.mesgul(false);
  /* kabuk yoksa (S.mesgulAyar yok) kilit yine çalışır */
  const y = keOrtam({ mesgulAyar: false }); y.api.aktarKur(); y.api.mesgul(true); assert.ok(inertMi(y.kartlar[0])); y.api.mesgul(false); assert.ok(!inertMi(y.kartlar[0]));
});

test("DG-B1: önceden inert kart (ör. çekmece) dokunulmadan kalır; kilit odağı taşımaz (bitişte odağı kayıt işi verir: inceleme #6); kurgu yeniden kurulursa işaret sıfırlanır", () => {
  const o = keOrtam(); o.api.aktarKur(); o.kartlar[3].setAttribute("inert", "");
  o.metin.focus(); o.api.mesgul(true); o.doc.activeElement = o.doc.body; /* tarayıcı inert alandaki odağı gövdeye düşürür */
  o.api.mesgul(false);
  assert.ok(inertMi(o.kartlar[3]), "kilidin koymadığı inert kalkmaz"); assert.equal(o.doc.activeElement, o.doc.body, "kilit odak taşımaz; bitir İndir'e verir");
  assert.ok(!/KL\.odak|od\.focus/.test(KE), "eski odak dönüşü kalktı");
  assert.ok(KD.includes("st0.iptal=null;R.kayit.hidden=true;mesgul(false);\n    if(R.videoB&&R.videoB.isConnected!==false&&(!a||a===d.body||kd)&&R.videoB.focus)R.videoB.focus();"), "kvux4 odak kuralı aynı");
  /* kayıt sürerken kurgu yeniden kurulursa (aktarKur): eski kaydın bitişi gelmez, işaret burada kalkar */
  const r = keOrtam(); r.api.aktarKur(); r.api.mesgul(true); r.api.aktarKur(); assert.deepEqual(r.K.isaret, ["kayit:1", "kayit:0"]);
  r.api.mesgul(false); assert.deepEqual(r.K.isaret, ["kayit:1", "kayit:0"], "fazladan kapanış yok");
});

test("inceleme #4: kayıt kilidinde tek neden — kartın meşgul sözü gizli, İndir düğmeleri eylem satırındaki kayıt nedenine bağlı; kısa işte ve Görsel'de kvux4 sözü aynı", () => {
  const o = keOrtam(); o.doc.body.appendChild(o.api.aktarKur()); const R = o.ctx.R; o.api.mesgul(true);
  const kart = o.doc.getElementById("kr-video-mesgul"), kn = o.doc.getElementById("kr-video-kayit-neden");
  assert.ok(!kart || kart.hidden, "kart sözü görünmez"); assert.equal(kn.hidden, false);
  assert.ok(R.videoB, "İndir düğmesi kuruldu");
  assert.ok(pasifMi(R.videoB)); assert.equal(R.videoB.getAttribute("aria-describedby"), "kr-video-aktar-bilgi kr-video-kayit-neden", "kvux13: bilgi satırı + tek kayıt nedeni");
  o.api.mesgul(false); assert.equal(R.videoB.getAttribute("aria-describedby"), "kr-video-aktar-bilgi"); assert.equal(kn.hidden, true);
  /* kısa iş (Bu kareyi PNG indir): kvux4 kısa sözü kartta */
  const k = keOrtam(); k.doc.body.appendChild(k.api.aktarKur()); k.api.mesgul(true, true); const kk = k.doc.getElementById("kr-video-mesgul");
  assert.equal(kk.textContent, KISA_TR); assert.equal(kk.hidden, false); assert.equal(k.ctx.R.videoB.getAttribute("aria-describedby"), "kr-video-aktar-bilgi kr-video-mesgul");
  /* Görsel: ctx.MESGUL_NEDEN kartta, kayıt nedeni yok */
  const g = keOrtam({ vid: false }); g.doc.body.appendChild(g.api.aktarKur()); g.api.mesgul(true); const gk = g.doc.getElementById("kr-gorsel-mesgul");
  assert.equal(gk.textContent, "Önceki istek sürüyor."); assert.equal(gk.hidden, false); assert.equal(g.doc.getElementById("kr-gorsel-kayit-neden"), null);
});

test("inceleme #1/#2: kayitBitti — kayıt bitip iş sürerken (yükleme, kuyruğa/LinkedIn'e kayıt) kilit ve kabuk işareti hemen kalkar, kart sözü İptal'siz kısa söz olur; yönlendirmede sayfa meşgul değil", () => {
  /* KE ile kabuğun gerçek mesgulAyar/sayfaMesgul kodu birlikte */
  const c = { T, mesgulNeden: {}, D: { mesgul: false }, Object, brifYaz() {}, formNotEl: null, formNot() {} };
  vm.createContext(c); vm.runInContext(KABUK_KOD + "\nthis.f={mesgulAyar:mesgulAyar,sayfaMesgul:sayfaMesgul};", c);
  const o = keOrtam(); o.ctx.S.mesgulAyar = (a, v) => { o.K.isaret.push(a + ":" + (v ? 1 : 0)); c.f.mesgulAyar(a, v); };
  o.doc.body.appendChild(o.api.aktarKur()); const R = o.ctx.R; o.api.mesgul(true);
  assert.equal(o.api.kayitKilitli(), true); assert.equal(c.f.sayfaMesgul(), true, "kayıt sürerken çıkış sorulur");
  o.api.kayitBitti();
  assert.equal(o.api.kayitKilitli(), false); assert.equal(c.f.sayfaMesgul(), false, "location.href öncesi: tarayıcı 'Siteden ayrılsın mı?' demez");
  assert.ok(o.kartlar.every((k) => !inertMi(k))); assert.ok(!pasifMi(R.degisB) && !pasifMi(R.oranSel));
  assert.equal(o.doc.getElementById("kr-video-kayit-neden").hidden, true);
  const kart = o.doc.getElementById("kr-video-mesgul"); assert.equal(kart.textContent, KISA_TR, "İptal yokken 'İptal edince' denmez"); assert.equal(kart.hidden, false);
  assert.ok(pasifMi(R.videoB), "iş sürüyor: İndir hâlâ pasif"); assert.equal(R.videoB.getAttribute("aria-describedby"), "kr-video-aktar-bilgi kr-video-mesgul");
  assert.equal(o.st.mesgul, true);
  o.api.mesgul(false); assert.deepEqual(o.K.isaret, ["kayit:1", "kayit:0"], "fazladan kapanış yok"); assert.equal(kart.hidden, true);
  /* kilit yokken (kısa iş, Görsel) bir şey yapmaz */
  const k = keOrtam(); k.doc.body.appendChild(k.api.aktarKur()); k.api.mesgul(true, true); k.api.kayitBitti(); assert.equal(k.doc.getElementById("kr-video-mesgul").textContent, KISA_TR); assert.deepEqual(k.K.isaret, []);
  const g = keOrtam({ vid: false }); g.doc.body.appendChild(g.api.aktarKur()); g.api.mesgul(true); g.api.kayitBitti(); assert.equal(g.doc.getElementById("kr-gorsel-mesgul").textContent, "Önceki istek sürüyor."); assert.deepEqual(g.K.isaret, []);
});

test("inceleme #1/#2: kaynak — LinkedIn'e ekle ve Kuyrukta planla yönlendirmeden önce, Yayınla gönderimi yüklemeden önce KE.kayitBitti çağırır (Görsel ve KE'siz sayfalar korumalı)", () => {
  const Y = oku("assets/studyo-kurgu-yayin.js");
  const li = KU.slice(KU.indexOf("function liEkle(b,gecti){")); const liT = li.indexOf("KE.kayitBitti()"), liH = li.indexOf("location.href=");
  assert.ok(liT > 0 && liT < liH, "liEkle: kayitBitti yönlendirmeden önce");
  assert.ok(li.includes("    if(VID){if(ac&&st&&st.iptal===ac)st.iptal=null;if(R.kayit)R.kayit.hidden=true;KE.kayitBitti()}\n    var k=ekDoldur(c.k,j.taslak);"));
  const pl = Y.slice(Y.indexOf("  function planla(gecti){")); const plT = pl.indexOf("KE.kayitBitti()"), plH = pl.indexOf("location.href=KUYRUK");
  assert.ok(plT > 0 && plT < plH, "planla: kayitBitti yönlendirmeden önce");
  assert.ok(pl.includes("if(!GORSEL){if(st0.iptal===ac)st0.iptal=null;if(typeof KE.kayitBitti==='function')KE.kayitBitti()}"));
  assert.ok(Y.includes("if(c.st===st0){if(st0.iptal===ac)st0.iptal=null;if(typeof KE.kayitBitti==='function')KE.kayitBitti()}\n      var blob=r.blob"), "gönderim: yükleme öncesi");
  assert.ok(KE.includes("kayitBitti:kayitBitti,kayitKilitli:function(){return !!KL}"));
});

/* ---------- kurgu-degis: degisAc meşgul koruması ---------- */
test("DG-B1 + inceleme #3: KD degisAc yalnız video kaydı kilidinde açılmaz; st.mesgul tek başına (Görsel PNG/PDF/Yayınla, kayıttan sonraki yükleme) engellemez", () => {
  const kos = (mesgul, kilit, KEyok) => {
    const doc = belge(), st = { mesgul, oynat: null, sahneler: [{ text: "a" }] };
    const ctx = { T, EN: false, VID: true, MOD: "video", d: doc, st, M: {}, KE: KEyok ? { aktarNot() {}, mesgul() {} } : { aktarNot() {}, mesgul() {}, kayitKilitli: () => kilit }, R: {}, S: { durum() {}, toast() {} } };
    const window = {}; vm.runInNewContext(KD, { window, Promise, AbortController, setTimeout, clearTimeout, document: doc, history: { pushState() {} }, requestAnimationFrame() {} });
    const api = window.ckModul["kurgu-degis"].kur(ctx);
    try { api.degisAc(0, null); } catch (e) { return "acmaya-calisti"; } /* sahte DOM'da pencere kurulumu atar */
    return ctx.DG === undefined ? "acilmadi" : "acti";
  };
  assert.equal(kos(true, true), "acilmadi", "kayıt sürüyor");
  assert.equal(kos(true, false), "acmaya-calisti", "Görsel / kısa iş / yükleme: eskisi gibi açılır");
  assert.equal(kos(false, false), "acmaya-calisti");
  assert.equal(kos(true, false, true), "acmaya-calisti", "KE'de kilit bilgisi yoksa (eski sayfa) engel yok");
  assert.ok(KD.includes("function degisAc(i,tetik){\n  if(!ctx.st||kayitKilitli()||!ctx.M||!ctx.st.sahneler.length)return;var x=degisKur();"));
});

/* ---------- kurgu-ses-ui: seslendirme işareti ---------- */
function ksuOrtam({ tutun = true } = {}) {
  const K = { isaret: [], durum: [], istek: 0 }, bekleyen = [];
  const SES = { iptal: null, durum: "acik", tampon: {}, oto: 0 };
  const sahneler = [{ text: "a", secs: 3 }, { text: "b", secs: 3 }];
  const st = { ses: { acik: true, id: "tr-TR-Kadin", rid: "", ridSon: 0 }, sahneler, oynat: null };
  const KS = { SES, API_T: "https://api", RID_RE: /^.+\..{22}$/, RID_OM: 1000, ridGecerli: () => false, sesBag: () => false, sesBuda() {}, sesBul: () => ({}), sesCtx() {}, sesDili: () => "tr", sesDur2() {},
    sesEksik: () => [0, 1], sesHakYaz() {}, sesHata: () => "hata", sesHizKaydet() {}, sesIlerle() {}, sesKalanYaz() {}, sesMetni: (s) => s.text, sesNot() {}, sesOto() {}, sesTasma: () => "", sesYaz() {}, dinleYaz() {} };
  const ctx = { S: { oturumJeton: () => "tok", durum: (m) => K.durum.push(m), toast() {}, mesgulAyar: (a, v) => K.isaret.push(a + ":" + (v ? 1 : 0)) }, T, MOD: "video", KS, guncelle() {}, oynatYaz() {}, tekil: (i) => i + 1 + ". sahne", sn: (x) => x,
    vidSureBak() {}, zamanda() {}, ozetYaz() {}, kayitZamanla() {}, sesSureUzat() {}, get st() { return st; }, R: {}, M: { audioContext: () => ({ decodeAudioData: (ab, ok) => { ok({ duration: 1 }); } }) } };
  const yanit = () => ({ ok: true, headers: { get: (h) => (h === "content-type" ? "audio/mpeg" : h === "x-ses-rid" ? "abcdefgh." + "A".repeat(22) : null) }, arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) });
  const fetch = (u, o) => { K.istek++; if (!tutun) return Promise.resolve(yanit()); return new Promise((ok, red) => { bekleyen.push({ ok: () => ok(yanit()), red }); if (o.signal) o.signal.addEventListener("abort", () => red(new Error("abort"))); }); };
  const window = {}; const zam = (f, ms) => { const t = setTimeout(f, ms); if (t.unref) t.unref(); return t; }; /* ttsIste'nin 30 sn zaman aşımı testi bekletmesin */
  vm.runInNewContext(KSU, { window, Promise, AbortController, setTimeout: zam, clearTimeout, fetch, Math, Float32Array, AudioBuffer: undefined });
  const api = window.ckModul["kurgu-ses-ui"].kur(ctx);
  return { api, K, SES, bekleyen, st };
}

test("DG-B2 + Y4: seslendirme döngüsü başında S.mesgulAyar('ses',true), sonunda false; durdurulunca (sesDur → SES.iptal boş) da kalkar; yeni tur sürerken eskisinin sonu kaldırmaz", async () => {
  const o = ksuOrtam(); o.api.sesOlustur();
  assert.deepEqual(o.K.isaret, ["ses:1"], "işaret döngü kurulurken (ilk istekten önce)"); await bekle(1); assert.equal(o.K.istek, 1);
  o.bekleyen.shift().ok(); await bekle(5); assert.deepEqual(o.K.isaret, ["ses:1"], "sahneler sürerken kalır"); o.bekleyen.shift().ok(); await bekle(5);
  assert.deepEqual(o.K.isaret, ["ses:1", "ses:0"]); assert.equal(o.SES.iptal, null);
  /* kurgu yeniden kurulurken sesDur: SES.iptal=null + abort */
  const d = ksuOrtam(); d.api.sesOlustur(); const ac = d.SES.iptal; d.SES.iptal = null; ac.abort(); await bekle(5);
  assert.deepEqual(d.K.isaret, ["ses:1", "ses:0"]);
  /* eski turun sonu gelmeden yeni tur başladı: işaret kalır */
  const y = ksuOrtam(); y.api.sesOlustur(); const eski = y.SES.iptal; y.SES.iptal = new AbortController(); eski.abort(); await bekle(5);
  assert.deepEqual(y.K.isaret, ["ses:1"], "yeni tur sürüyor");
  /* hata da kaldırır */
  const h = ksuOrtam(); h.api.sesOlustur(); await bekle(1); h.bekleyen.shift().red(new Error("x")); await bekle(5); assert.deepEqual(h.K.isaret, ["ses:1", "ses:0"]);
  assert.ok(KSU.includes("KS.SES.iptal=ac;sesIsaret(true);") && KSU.includes("if(KS.SES.iptal===ac)KS.SES.iptal=null;\n    if(!KS.SES.iptal)sesIsaret(false);"));
});

/* ---------- kabuk: kaynaktan kesip çalıştırma (studyo-l13 deseni) ---------- */
function kes(src, bas) {
  const i = src.indexOf("\n" + bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  const re = /\n(?=function |var |\/\*)/g;
  re.lastIndex = i + 1;
  const m = re.exec(src);
  return src.slice(i + 1, m ? m.index : src.length);
}
function oge(id) {
  return { id, hidden: false, _t: "", attrs: {}, get textContent() { return this._t; }, set textContent(v) { this._t = String(v); },
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }, setAttribute(k, v) { this.attrs[k] = String(v); }, removeAttribute(k) { delete this.attrs[k]; } };
}
const KABUK_KOD = ["var KILIT_SOZ=", "function kilitNeden(", "function mesgulAyar(", "function sayfaMesgul(", "var CIKIS=", "var CIKIS_NEDEN=", "function cikisMetni("].map((b) => kes(K, b)).join("\n");

function brifOrtam({ en = false, neden = {}, hakHata = "", mesgul = false } = {}) {
  const ids = {}; ["#brif-konu", "#brif-cip", "#brif-degisti", "#brif-kota", "#brif-mesgul", "#brif-yeniden", "#brif-duzenle"].forEach((s) => { ids[s] = oge(s.slice(1)); });
  ids["#brif-cip"].appendChild = () => {}; ids["#brif-mesgul"].hidden = true; ids["#brif-kota"].hidden = true;
  const ctx = { T: en ? TEN : T, D: { view: "sonuc", kartVar: true, son: { q: { topic: "Konu" } }, sonGovde: null, hakHata, mesgul }, VG: false, VB: false, cfg: null, /* byux12a: Blog değil, cfg.brifCip yok */ mesgulNeden: { ...neden }, brifEl: {}, Array, String,
    $: (s) => ids[s] || null, el: () => ({ appendChild() {}, setAttribute() {} }), d: { createTextNode: () => ({}) }, konuDeger: () => "Konu", secili: () => "", brifEtiket: () => "", kurguOzet: () => null,
    gorselOzet: () => "", gorselDegisti: () => false, tekBicim: () => false, brifAd() {}, kotaBaslik: () => "Plan bilgisi alınamadı", window: {} };
  vm.createContext(ctx);
  vm.runInContext([kes(K, "var KILIT_SOZ="), kes(K, "function kilitNeden("), kes(K, "function brifYaz0(")].join("\n") + "\nthis.f={brifYaz0:brifYaz0};", ctx);
  ctx.f.brifYaz0();
  const at = (s) => ({ pasif: ids[s].getAttribute("aria-disabled") === "true", dby: ids[s].getAttribute("aria-describedby") });
  return { yeniden: at("#brif-yeniden"), duzenle: at("#brif-duzenle"), mesgulMetin: ids["#brif-mesgul"].hidden ? null : ids["#brif-mesgul"].textContent, kota: !ids["#brif-kota"].hidden };
}

test("Y4: brif — kayıtta Yeniden üret + 'Konu ve ayarlar' pasif, seste yalnız Yeniden üret; tek neden #brif-mesgul (aria-describedby); iş yokken eskisi gibi", () => {
  const bos = brifOrtam();
  assert.deepEqual(bos, { yeniden: { pasif: false, dby: null }, duzenle: { pasif: false, dby: null }, mesgulMetin: null, kota: false });
  const ky = brifOrtam({ neden: { kayit: 1 } });
  assert.deepEqual(ky, { yeniden: { pasif: true, dby: "brif-mesgul" }, duzenle: { pasif: true, dby: "brif-mesgul" }, mesgulMetin: BRIF_KAYIT_TR, kota: false });
  const ss = brifOrtam({ neden: { ses: 1 } });
  assert.deepEqual(ss, { yeniden: { pasif: true, dby: "brif-mesgul" }, duzenle: { pasif: false, dby: null }, mesgulMetin: SES_TR, kota: false });
  assert.equal(brifOrtam({ neden: { kayit: 1, ses: 1 } }).mesgulMetin, BRIF_KAYIT_TR, "kayıt önce");
  assert.equal(brifOrtam({ en: true, neden: { kayit: 1 } }).mesgulMetin, BRIF_KAYIT_EN); assert.equal(brifOrtam({ en: true, neden: { ses: 1 } }).mesgulMetin, SES_EN);
  /* Blog'un işaretleri brifi kilitlemez */
  assert.deepEqual(brifOrtam({ neden: { mp4: 1, gorsel: 1 } }), bos);
  /* kota hatası: eskisi gibi #brif-kota; kilit varken kilidin nedeni (çekmece açılamaz ya da sorun iş bitince yine görünür) */
  assert.deepEqual(brifOrtam({ hakHata: "genel" }), { yeniden: { pasif: true, dby: "brif-kota" }, duzenle: { pasif: false, dby: null }, mesgulMetin: null, kota: true });
  assert.deepEqual(brifOrtam({ hakHata: "genel", neden: { kayit: 1 } }).yeniden, { pasif: true, dby: "brif-mesgul" }); assert.equal(brifOrtam({ hakHata: "genel", neden: { kayit: 1 } }).kota, false);
  assert.deepEqual(brifOrtam({ mesgul: true }).yeniden, { pasif: true, dby: null }, "üretim sürerken eskisi gibi");
  /* kaynak: neden paragrafı brifte, tetik tıkı pasifken açmaz */
  const bk = kes(K, "function brifKur(");
  assert.ok(bk.includes("var km=el('p','st-brif-degisti');km.id='brif-mesgul';km.hidden=true;") && bk.includes("bil.appendChild(kt);bil.appendChild(km);"));
  assert.ok(bk.includes("du.addEventListener('click',function(){if(du.getAttribute('aria-disabled')==='true')return;if(cek.acik)cekKapat();else formAc($('#cek-baslik'),du)});"));
});

test("DG-B2: çıkış onayı nedene göre — kayıt > seslendirme > eski metin (üretim, Blog mp4/görsel); TR + EN", () => {
  const kos = (en, neden, mesgul = false) => { const c = { T: en ? TEN : T, mesgulNeden: { ...neden }, D: { mesgul }, Object, brifYaz() {}, formNotEl: null, formNot() {} }; vm.createContext(c); vm.runInContext(KABUK_KOD + "\nthis.f={cikisMetni:cikisMetni,sayfaMesgul:sayfaMesgul};", c); return [c.f.cikisMetni(), c.f.sayfaMesgul()]; };
  assert.deepEqual(kos(false, {}, true), [CIKIS_ESKI, true], "üretim (LinkedIn/IG/Reels/Blog/Görsel/Video)");
  assert.deepEqual(kos(false, { mp4: 1 }), [CIKIS_ESKI, true], "Blog MP4 aynı");
  assert.deepEqual(kos(false, { gorsel: 1 }), [CIKIS_ESKI, true]);
  assert.deepEqual(kos(false, { kayit: 1 }), [CIKIS_KAYIT, true]);
  assert.deepEqual(kos(false, { ses: 1 }), [CIKIS_SES, true]);
  assert.deepEqual(kos(false, { ses: 1, kayit: 1 }, true), [CIKIS_KAYIT, true]);
  assert.deepEqual(kos(false, {}), [CIKIS_ESKI, false], "iş yok: onay sorulmaz");
  assert.deepEqual(kos(true, { kayit: 1 }), ["Your video is still recording. If you leave, the recording stops halfway. Leave anyway?", true]);
  assert.deepEqual(kos(true, { ses: 1 }), ["The voiceover is still being created. If you leave, it stops halfway. Leave anyway?", true]);
  assert.equal(kos(true, {}, true)[0], "Your draft is still being prepared. If you leave, it may stop halfway in this tab. Leave anyway?");
});

test("DG-B2: bağlantı tıkında onay mevcut ck.onayla / ckOdak.onayDialog yolundan geçer, metin nedene göre; Vazgeç'te gidilmez, Onayla'da gidilir", async () => {
  const kur = (neden, mesgul, cevap, dialog = false) => {
    const dinle = {}, gidilen = [], metin = [];
    const a = { closest: (q) => (q === "a[href]" ? a : null), hasAttribute: () => false, getAttribute: (k) => (k === "href" ? "/gorsel" : null), href: "https://app.example/gorsel" };
    const c = { T, mesgulNeden: { ...neden }, D: { mesgul }, Object, URL, Date, brifYaz() {}, formNotEl: null, formNot() {}, ORNEK_KIP: true, cikisOnay: 0, cikisSoruluyor: false, liKopruBitir() {}, medyaHepsi() {},
      location: { href: "https://app.example/video", origin: "https://app.example", pathname: "/video", search: "" },
      d: { addEventListener: (t, f) => { dinle[t] = f; } }, window: { addEventListener() {}, ck: { onayla: (o) => { metin.push(["onayla", o.metin]); return Promise.resolve(cevap); } } } };
    if (dialog) c.window.ckOdak = { onayDialog: (o) => { metin.push(["dialog", o.metin]); return Promise.resolve(cevap); } };
    vm.createContext(c); vm.runInContext(KABUK_KOD + "\n" + kes(K, "function cikisKur(") + "\ncikisKur();", c);
    Object.defineProperty(c.location, "href", { set: (v) => gidilen.push(v), get: () => "https://app.example/video" });
    const ev = { target: a, button: 0, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } };
    dinle.click(ev); return { ev, metin, gidilen };
  };
  const v = kur({ kayit: 1 }, false, false); await bekle(1);
  assert.deepEqual(v.metin, [["onayla", CIKIS_KAYIT]]); assert.equal(v.ev.defaultPrevented, true); assert.deepEqual(v.gidilen, [], "Vazgeç: sayfada kalınır (kayıt sürer)");
  const o = kur({ ses: 1 }, false, true, true); await bekle(1);
  assert.deepEqual(o.metin, [["dialog", CIKIS_SES]]); assert.deepEqual(o.gidilen, ["https://app.example/gorsel"]);
  const b = kur({ mp4: 1 }, false, false); await bekle(1); assert.deepEqual(b.metin, [["onayla", CIKIS_ESKI]], "Blog MP4 eski metin");
  const u = kur({}, true, false); await bekle(1); assert.deepEqual(u.metin, [["onayla", CIKIS_ESKI]], "üretim eski metin");
  const y = kur({}, false, false); await bekle(1); assert.deepEqual(y.metin, []); assert.equal(y.ev.defaultPrevented, false, "iş yokken bağlantı serbest");
});

test("Y4: mesgulAyar yalnız 'kayit'/'ses' değişince brifi yazar; kilit kalkınca formda kalan kilit nedeni silinir (başka not kalır)", () => {
  const kos = (onceNot) => {
    const c = { T, mesgulNeden: {}, D: { mesgul: false }, Object, yaz: 0, notlar: [], formNotEl: { textContent: onceNot || "" } };
    c.brifYaz = () => { c.yaz++; }; c.formNot = (m) => { c.notlar.push(m); c.formNotEl.textContent = m; };
    vm.createContext(c); vm.runInContext(KABUK_KOD + "\nthis.f={mesgulAyar:mesgulAyar};", c); return c;
  };
  const c = kos(); c.f.mesgulAyar("mp4", true); c.f.mesgulAyar("gorsel", true); assert.equal(c.yaz, 0);
  c.f.mesgulAyar("kayit", true); c.f.mesgulAyar("kayit", true); assert.equal(c.yaz, 1, "değişmeyen işaret yazmaz"); c.f.mesgulAyar("kayit", false); assert.equal(c.yaz, 2);
  c.f.mesgulAyar("ses", true); c.f.mesgulAyar("ses", false); assert.equal(c.yaz, 4);
  const s = kos(SES_TR); s.f.mesgulAyar("ses", true); s.f.mesgulAyar("ses", false); assert.deepEqual(s.notlar, [""]);
  const ik = kos(SES_TR); ik.f.mesgulAyar("ses", true); ik.f.mesgulAyar("kayit", true); ik.f.mesgulAyar("ses", false); assert.deepEqual(ik.notlar, [], "kayıt sürüyor: not kalır");
  const z = kos("Konu boş."); z.f.mesgulAyar("kayit", true); z.f.mesgulAyar("kayit", false); assert.deepEqual(z.notlar, [], "başka not silinmez");
});

test("Y4: uret() başı kilidi okur — kayıt ya da seslendirme sürerken istek yok, neden bir kez formda (uyarı, role=alert; #durum'a ayrıca yazılmaz); kilit yokken eski akış", () => {
  const kos = (neden) => {
    const c = { T, mesgulNeden: { ...neden }, cfg: { yol: "/gen/video" }, D: { mesgul: false, hakHata: "genel" }, Object, olay: [] };
    c.formNot = (m, t) => c.olay.push(["formNot", m, t]); c.durum = (m) => c.olay.push(["durum", m]); c.kotaOdak = () => c.olay.push(["kotaOdak"]); c.dogrula = () => false; c.yukle = () => c.olay.push(["yukle"]);
    vm.createContext(c); vm.runInContext([kes(K, "var KILIT_SOZ="), kes(K, "function kilitNeden("), kes(K, "function uret(")].join("\n") + "\nuret();", c); return c.olay;
  };
  assert.deepEqual(kos({ kayit: 1 }), [["formNot", BRIF_KAYIT_TR, "uyari"]], "inceleme #5: ekran okuyucu cümleyi iki kez söylemez");
  assert.deepEqual(kos({ ses: 1 }), [["formNot", SES_TR, "uyari"]], "Yeniden üret kurguyu yeniden kurup seslendirmeyi kesmez");
  assert.deepEqual(kos({}), [["kotaOdak"]], "kilit yok: eski sıra (kota)");
  assert.deepEqual(kos({ mp4: 1 }), [["kotaOdak"]]);
});

/* ---------- studyo-kurgu.js: R.panel + Oran seçimi ---------- */
test("KU: R.panel başvurusu; Oran pasifken açılmaz, klavyeyle değişmez (Tab geçer), değişirse geri döner; MV tembel modüller yeni sürümde", () => {
  assert.ok(KU.includes("  var pn=el('div','kr-panel');iz.appendChild(pn);R.panel=pn;\n"));
  assert.ok(KU.includes("se.addEventListener('mousedown',function(e){if(pasifMi(se))e.preventDefault()});"));
  assert.ok(KU.includes("se.addEventListener('keydown',function(e){if(pasifMi(se)&&e.key!=='Tab')e.preventDefault()});"));
  assert.ok(KU.includes("se.value=st.t.aspect;se.addEventListener('change',function(){if(pasifMi(se)){se.value=st.t.aspect;var kn=d.getElementById('kr-'+MOD+'-kayit-neden');if(kn&&!kn.hidden)S.durum(kn.textContent);return}if(se.value!==st.t.aspect){oranSec(se.value);S.durum(oranDuyuru(se.value))}});"));
  /* çalıştır: eylemKur'un seçim dinleyicileri */
  const satirlar = KU.split("\n").filter((x) => /^  se\.addEventListener|^  se\.value=st\.t\.aspect;se\.addEventListener/.test(x)).join("\n");
  const dinle = {}, se = { value: "9:16", attrs: {}, addEventListener: (t, f) => { dinle[t] = f; }, getAttribute(k) { return this.attrs[k] ?? null; } }, sec = [];
  const duy = [], kn = { hidden: false, textContent: KAYIT_TR };
  vm.runInNewContext(satirlar, { se, st: { t: { aspect: "9:16" } }, pasifMi: (b) => b.getAttribute("aria-disabled") === "true", oranSec: (a) => sec.push(a), oranDuyuru: (a) => a, S: { durum: (m) => duy.push(m) },
    MOD: "video", d: { getElementById: (id) => (id === "kr-video-kayit-neden" ? kn : null) } });
  const tus = (key) => { const e = { key, d: false, preventDefault() { this.d = true; } }; dinle.keydown(e); return e.d; };
  se.attrs["aria-disabled"] = "true";
  assert.equal(tus("ArrowDown"), true); assert.equal(tus(" "), true); assert.equal(tus("Tab"), false, "Tab odaktan çıkar");
  const md = { d: false, preventDefault() { this.d = true; } }; dinle.mousedown(md); assert.equal(md.d, true, "liste açılmaz");
  se.value = "1:1"; dinle.change(); assert.equal(se.value, "9:16"); assert.deepEqual(sec, []); assert.deepEqual(duy, [KAYIT_TR], "inceleme #7: iOS seçicisi mousedown'a bakmaz; geri dönüş duyurulur");
  delete se.attrs["aria-disabled"]; assert.equal(tus("ArrowDown"), false); se.value = "1:1"; dinle.change(); assert.deepEqual(sec, ["1:1"]); assert.deepEqual(duy, [KAYIT_TR, "1:1"]);
  assert.ok(KU.includes("var MV={'kurgu-degis.js':'f29','kurgu-ses-ui.js':'f7','varlik.js':'f3','kutuphane-secici.js':'f5'}"));
});

test("CSS: Oran pasif görünümü (kesikli kenar, devre dışı yüzey), neden eylem satırında kendi satırında; dar özet şeridinde neden konunun altına iner", () => {
  assert.ok(CSS.includes('body:is([data-studyo=video],[data-studyo=gorsel]) .kr-oran-sec[aria-disabled="true"]{background:var(--disabled-alan,var(--sunken));border-style:dashed;color:var(--ink2);cursor:not-allowed}'));
  assert.ok(CSS.includes("body:is([data-studyo=video],[data-studyo=gorsel]) .kr-eylem>.st-neden{flex:1 1 100%;margin:0}"));
  assert.ok(CSS.includes('@media (forced-colors:active){body:is([data-studyo=video],[data-studyo=gorsel]) .kr-oran-sec[aria-disabled="true"]{color:GrayText;border-color:GrayText}}'), "inceleme #7: yüksek karşıtlıkta yazı da soluk");
  const m = CSS.slice(CSS.indexOf("@media (max-width:860px){"));
  assert.ok(m.includes("body[data-studyo=video] #icerik .st-brif-bilgi:has(>.st-brif-degisti:not([hidden])){flex-wrap:wrap;row-gap:var(--s0)}"));
  assert.ok(m.includes("body[data-studyo=video] #icerik .st-brif-bilgi>.st-brif-degisti{flex:1 1 100%}"));
  assert.equal(oku("assets/studyo-video.css").split("brif-mesgul").length - 1, 1, "yalnız tas4'ün telefonda notu ekran okuyucuya bırakan kuralı");
});

test("kaynak: CSP uyumu (innerHTML / satır içi stil / yerel onay yok), motor ve Blog mp4 aynı, hak metinleri yeni sözlerde yok", () => {
  const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const s of [KE, KD, KSU, K].map(yorumsuz)) assert.ok(!/innerHTML|\.style\.(?!setProperty)|confirm\(|alert\(/.test(s));
  assert.ok(oku("assets/studyo-motor.js").includes("resolve({ blob: blob, mime: fmt.mime, ext: fmt.ext, audio: !!adest });"));
  const B = oku("assets/studyo-blog.js");
  assert.ok(B.includes("S.mesgulAyar('mp4',true);b.setAttribute('aria-disabled','true');b.setAttribute('aria-busy','true');") && B.includes("function bit(){vid.ac=null;S.mesgulAyar('mp4',false);"));
  for (const m of [KAYIT_TR, KAYIT_EN, BRIF_KAYIT_TR, BRIF_KAYIT_EN, SES_TR, SES_EN, CIKIS_KAYIT, CIKIS_SES]) assert.ok(!/\bhak\b|kredi|credit|TL|ücret/.test(m), m);
  /* sözler: eylem satırı düzenlemeyi, brif üretmeyi söyler; ikisi de "İptal" (düğmenin adı) */
  assert.ok(K.includes("kayit:T('" + BRIF_KAYIT_TR + "','" + BRIF_KAYIT_EN + "')") && K.includes("ses:T('" + SES_TR + "','" + SES_EN + "')") && KE.includes("var KAYIT_NEDEN=T('" + KAYIT_TR + "','" + KAYIT_EN + "')"));
  assert.ok(!K.includes("iptal edince"), "küçük harf iptal kalmadı");
});

/* ---------- ?v ---------- */
test("?v: studyo-kabuk.js f53 (tüm sayfalar), studyo-kurgu.js f50, studyo-kurgu-ek.js f20, studyo-kurgu.css f22 (Video + Görsel, TR + EN), studyo-kurgu-yayin.js f20 (Video, Görsel, AI Video, Editör); tembel kurgu-degis.js f15, kurgu-ses-ui.js f3; eski yok", () => {
  const V = { "studyo-kabuk.js": ["f82", "f81", "f80", "f79", "f78", "f77", "f76", "f75", "f74", "f73", "f72", "f71", "f70", "f69", "f68", "f67", "f66", "f65", "f64", "f63", "f62", "f61", "f60", "f59", "f58", "f57", "f56", "f55", "f54", "f53", "f52", "f51", "f50"], "studyo-kurgu.js": ["f108", "f107", "f106", "f105", "f104", "f103", "f102", "f101", "f100", "f99", "f96", "f95", "f94", "f93", "f92", "f91", "f90", "f89", "f88", "f87", "f86", "f85", "f84", "f83", "f82", "f81", "f80", "f79", "f78", "f77", "f76", "f75", "f74", "f73", "f72", "f71", "f70", "f69", "f68", "f67", "f66", "f65", "f64", "f63", "f60", "f59", "f58", "f57", "f56", "f55", "f54", "f53", "f52", "f51", "f50", "f49", "f48", "f47"], "studyo-kurgu-ek.js": ["f55", "f54", "f53", "f52", "f51", "f50", "f49", "f48", "f47", "f46", "f45", "f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34", "f33", "f32", "f27", "f26", "f25", "f24", "f23", "f22", "f21", "f20", "f19", "f18", "f17"], "studyo-kurgu.css": ["f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34", "f33", "f32", "f31", "f30", "f29", "f28", "f27", "f24", "f23", "f22", "f21", "f20", "f19"], "studyo-kurgu-yayin.js": ["f55", "f54", "f51", "f50", "f49", "f48", "f47", "f46", "f45", "f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34", "f33", "f32", "f31", "f30", "f29", "f28", "f27", "f26", "f25", "f24", "f23", "f22", "f21", "f20", "f19", "f18"] };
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
  assert.ok(say["studyo-kabuk.js"] >= 20, String(say["studyo-kabuk.js"])); assert.equal(say["studyo-kurgu.js"], 4); assert.equal(say["studyo-kurgu-ek.js"], 4); assert.equal(say["studyo-kurgu.css"], 4); assert.equal(say["studyo-kurgu-yayin.js"], 8);
  assert.ok(!/'kurgu-degis\.js':'f1[234]'|'kurgu-ses-ui\.js':'f[12]'/.test(KU));
});
