// node --test src/studyo-gkux15.test.mjs — 26.12 Görsel ve karusel gkux15 [ortak: KU (+ K, MD tek satır)] (gkux YOL §1 gkux15; DG-A4-3, DG-A4-4,
// D8 istemci kısmı). Kayıt bütünlüğü: bu tarayıcıdaki son kayıt küçültmesiz (medyaAl(true) → S.medya.sonAl → kabuk studyo-son-<kind>), küçültme
// yalnız sunucuya giden kopyada (POST /app/drafts/:id/media gövdesi ≤ 8192 bayt, sunucu mediaIn aynen geçer); kendi yüklenen görselin slayt/sahne
// numarası m.yerel.sahne'de, geri yüklemede not; açıklama 2000'i geçince ipucu; alan dolunca kayıp sessiz kalmaz (küçük kopya → medyasız → bildirim).
// Sunucu, MEDIA_BYTES ve 3 gün değişmez. Fonksiyonlar kaynaktan kesilip vm'de çalışır (smc-kutuphane-k3-istemci / studyo-gkux14 deseni).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import vm from "node:vm";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };
const { mediaIn } = await import("./platform.js");

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const KURGU = oku("assets/studyo-kurgu.js");
const KABUK = oku("assets/studyo-kabuk.js");
const MEDYA = oku("assets/studyo-medya.js");
const PLATFORM = readFileSync(new URL("./platform.js", import.meta.url), "utf8");

/* süslü parantez eşlemesiyle fonksiyon gövdesi (k3 deseni) */
function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  let j = src.indexOf("{", i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue } if (c === q) q = null; continue }
    if (c === "'" || c === '"' || c === "`") { q = c; continue }
    if (c === "/" && src[j + 1] === "^") { let s = false; for (j++; j < src.length; j++) { const r = src[j]; if (r === "\\") { j++; continue } if (r === "[") s = true; else if (r === "]") s = false; else if (r === "/" && !s) break } continue }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + bas);
}
const satir = (src, bas) => { const i = src.indexOf(bas); assert.ok(i >= 0, "bulunamadı: " + bas); return src.slice(i, src.indexOf("\n", i)) };
const utf8 = (s) => Buffer.byteLength(s, "utf8");
const duz = (x) => JSON.parse(JSON.stringify(x)); // vm alanından gelen nesne/dizi (başka realm) deepEqual için
/* sonVer gövdesinde düz tırnaklı yorumlar var: sonraki fonksiyona kadar kesilir */
const SONVER = KURGU.slice(KURGU.indexOf("function sonVer(m)"), KURGU.indexOf("\nfunction yerelSahne(a)"));

/* ---------- medyaAl: gerçek boyutB (TextEncoder), gerçek MB_HEDEF 7000, MAXS 30 ---------- */
function medyaAlKur({ vid = false } = {}) {
  const c = { window: { smcHak: { kutuphane: { acik: false } } }, VID: vid, GS: false, PX: "https://www.pexels.com", MAXS: 30, marka: {},
    pxVid: () => false, paletId: () => "p1", sesVarsayilan: () => "a", ridGecerli: () => false, JSON, Number, String, TextEncoder, Math };
  vm.createContext(c);
  vm.runInContext([satir(KURGU, "var VR_RE="), satir(KURGU, "var KAYIT_T=null"), kes(KURGU, "function kirp(x,n)"), kes(KURGU, "function pxSrc(u)"), kes(KURGU, "function pxSayfa(u)"),
    kes(KURGU, "function boyutB(o)"), kes(KURGU, "function kutAcik()"), kes(KURGU, "function kutDurum()"), kes(KURGU, "function varlikId(v)"), kes(KURGU, "function varlikRef(r)"),
    kes(KURGU, "function altTemiz(a)"), kes(KURGU, "function medyaAl(tam)")].join("\n"), c);
  return c;
}
const PXF = (n) => ({ id: 3000000 + n, src: `https://images.pexels.com/photos/${3000000 + n}/pexels-photo-${3000000 + n}.jpeg?auto=compress&cs=tinysrgb&h=650&w=940`, w: 600, h: 800,
  alt: "Ödeme sayfasında güven rozetleri ve kısa iade politikası gösteren bir dizüstü ekranı " + n, photographer: "Ayşe Demir", photographer_url: "https://www.pexels.com/@kisi" + n, url: `https://www.pexels.com/photo/${3000000 + n}/` });
/* 11 slayt + Pexels + 2100 karakter açıklama (YOL gkux15 ölçümü) */
const ACK = ("Sepete ürün ekleyip çıkan her 10 ziyaretçiden 7’si geri dönmüyor; çoğu zaman sorun fiyat değil, ödeme yolundaki küçük engeller. ").repeat(20).slice(0, 2100);
function st11(n = 11, ek = {}) {
  return { t: { template: "kart", aspect: "4:5", ad: "Corner Mağaza", kulp: "cornermagaza", vurgu: "" }, aciklama: ACK,
    sahneler: Array.from({ length: n }, (_, i) => ({ text: `Sepet terkini *${i + 1}. adımda* azalt ve her seferinde ölç`, sub: "Her ek form alanı yeni bir vazgeçme noktası; ödeme adımlarını sade tut ve kısa yaz " + i, secs: 0, q: "online shopping cart",
      gorsel: ek[i + 1] === "yerel" ? { yerel: true, src: "blob:http://127.0.0.1/x" + i, w: 10, h: 10 } : PXF(i) })) };
}

test("1) son kayıt tam: 11 slayt + Pexels + 2100 karakter küçültmesiz; sunucu kopyası ≤ 7000 bayt, POST gövdesi ≤ 8192, mediaIn geçer", () => {
  const c = medyaAlKur(); c.st = st11();
  const tam = c.medyaAl(true), kuc = c.medyaAl();
  assert.equal(tam.caption.length, 2100, "açıklama tam");
  assert.equal(tam.caption, ACK);
  assert.equal(tam.scenes.length, 11);
  assert.ok(tam.scenes.every((s, i) => s.sub.endsWith(" " + i) && s.foto), "alt satırlar ve fotoğraflar duruyor");
  assert.equal(tam.photos.length, 11);
  assert.ok(tam.photos.every((f) => f.alt && f.alt.length > 10), "fotoğraf açıklamaları duruyor");
  assert.ok(utf8(JSON.stringify(tam)) > 7000, "bu örnek küçültme bütçesini aşıyor (ölçüm anlamlı)");
  // sunucuya giden kopya: eski küçültme aynen
  const gov = JSON.stringify({ media: kuc });
  assert.ok(utf8(JSON.stringify(kuc)) <= 7000, "küçük kopya MB_HEDEF altında");
  assert.ok(utf8(gov) <= 8192, "POST gövdesi ≤ 8192 bayt: " + utf8(gov));
  assert.ok(kuc.caption.length <= 2000, "sunucu kopyasında açıklama ≤ 2000");
  assert.doesNotThrow(() => mediaIn(JSON.parse(JSON.stringify(kuc))), "sunucu sözleşmesi");
  assert.ok(kuc.photos.every((f) => !("alt" in f)), "küçültme sırası: önce alt");
});

test("1b) 13 Pexels fotoğrafı: tam kopyada 13, sunucu kopyasında ≤ 12 (MEDIA_PHOTOS); küçük örnekte iki kopya aynı", () => {
  const c = medyaAlKur(); c.st = st11(13);
  assert.equal(c.medyaAl(true).photos.length, 13);
  assert.ok(c.medyaAl().photos.length <= 12);
  const k = medyaAlKur(); k.st = st11(3); k.st.aciklama = "kısa açıklama";
  assert.equal(JSON.stringify(k.medyaAl(true)), JSON.stringify(k.medyaAl()), "küçültme gerekmezse tam = küçük (Geçmiş açılışında yanlış 'Geri al' çıkmaz)");
});

test("1c) sunucu sınırları değişmedi: MEDIA_BYTES 8192, MEDIA_LIM.str 2000, 3 gün; istemci MEDYA_STR aynı ölçü", () => {
  assert.match(PLATFORM, /const MEDIA_BYTES = 8192, MEDIA_PHOTOS = 12, MEDIA_VIDEOS = 12, MEDIA_SCENES = 30;/);
  assert.match(PLATFORM, /const MEDIA_LIM = \{ depth: 4, arr: 40, keys: 30, str: 2000, key: 40 \};/);
  assert.match(KURGU, /MB_HEDEF=7000,MEDYA_STR=2000;/);
  assert.match(KABUK, /var SON_GUN=3\*864e5,/);
  assert.match(KURGU, /caption:tam\?String\(st\.aciklama==null\?'':st\.aciklama\):kirp\(st\.aciklama,MEDYA_STR\)/);
  assert.match(KURGU, /if\(tam\)return m;\n  \/\* küçültme sırası/);
});

test("2) kendi yüklenen görsel: m.yerel.sahne = slayt numaraları (iki kopyada); blob adresi kayda girmez; sunucu kabul eder; küçültmede taşan numara düşer", () => {
  const c = medyaAlKur(); c.st = st11(11, { 3: "yerel", 5: "yerel" });
  const tam = c.medyaAl(true), kuc = c.medyaAl();
  assert.deepEqual(duz(tam.yerel), { logo: false, arka: false, sahne: [3, 5] });
  assert.deepEqual(duz(kuc.yerel.sahne), [3, 5]);
  assert.doesNotMatch(JSON.stringify(tam) + JSON.stringify(kuc), /blob:/);
  assert.equal(tam.scenes[2].foto, undefined);
  assert.doesNotThrow(() => mediaIn(JSON.parse(JSON.stringify(kuc))));
  // yüklenen görsel yoksa eski biçim: yerel anahtarı yok
  const y = medyaAlKur(); y.st = st11(4);
  assert.equal(y.medyaAl(true).yerel, undefined);
  // küçültme sondaki sahneleri atarsa o sahnelerin numarası da düşer
  const z = medyaAlKur(); z.st = st11(30, { 2: "yerel", 30: "yerel" }); z.st.sahneler.forEach((s) => { s.text = s.text.repeat(3); s.sub = s.sub.repeat(4); });
  const zk = z.medyaAl();
  assert.ok(zk.scenes.length < 30, "sahne atıldı");
  assert.deepEqual(duz(zk.yerel.sahne), [2]);
  assert.ok(utf8(JSON.stringify({ media: zk })) <= 8192);
});

/* ---------- geri yükleme notu ---------- */
function notKur({ vid = false, en = false, n = 11 } = {}) {
  const c = { VID: vid, T: (tr, e) => (en ? e : tr), st: { sahneler: Array.from({ length: n }, () => ({})) }, Array, Math, String };
  vm.createContext(c);
  vm.runInContext([kes(KURGU, "function yerelSahne(a)"), kes(KURGU, "function yerelNot(ys)")].join("\n"), c);
  return c;
}
test("3) geri yüklemede not: TR/EN, tekil/çoğul, Görsel slayt / Video sahne; bozuk kayıt süzülür", () => {
  const tr = notKur();
  assert.equal(tr.yerelNot(tr.yerelSahne([3])), "3. slayttaki yüklediğin görsel yalnız o sekmedeydi; “Medyayı değiştir”den yeniden ekle.");
  assert.equal(tr.yerelNot(tr.yerelSahne([5, 3])), "3. ve 5. slayttaki yüklediğin görseller yalnız o sekmedeydi; “Medyayı değiştir”den yeniden ekle.");
  assert.equal(tr.yerelNot(tr.yerelSahne([2, 3, 5])), "2., 3. ve 5. slayttaki yüklediğin görseller yalnız o sekmedeydi; “Medyayı değiştir”den yeniden ekle.");
  const en = notKur({ en: true });
  assert.equal(en.yerelNot([3]), "The image you uploaded to slide 3 was only kept in that tab; add it again from “Swap media”.");
  assert.equal(en.yerelNot([2, 3, 5]), "The images you uploaded to slides 2, 3 and 5 were only kept in that tab; add them again from “Swap media”.");
  const v = notKur({ vid: true });
  assert.equal(v.yerelNot([2]), "2. sahnedeki yüklediğin görsel yalnız o sekmedeydi; “Medyayı değiştir”den yeniden ekle.");
  assert.equal(notKur({ vid: true, en: true }).yerelNot([2, 4]), "The images you uploaded to scenes 2 and 4 were only kept in that tab; add them again from “Swap media”.");
  // süzme: sayı değil, kesirli, 0, sahne sayısından büyük, tekrar
  assert.deepEqual([...tr.yerelSahne([3, "4", 2.5, 0, 12, 3, -1, 1])], [1, 3]);
  assert.deepEqual([...tr.yerelSahne(null)], []);
  assert.deepEqual([...tr.yerelSahne({ 0: 3 })], []);
  // sonVer notu tek otoNot'ta (logo notuyla birlikte)
  const sv = SONVER;
  assert.match(sv, /ys=m\.yerel&&typeof m\.yerel==='object'\?yerelSahne\(m\.yerel\.sahne\):\[\]/);
  assert.match(sv, /if\(ys\.length\)yn\.push\(yerelNot\(ys\)\);\n  if\(yn\.length\)otoNot\('',yn\.join\(' '\)\);/);
  // "Medyayı değiştir" düğmesinin adı notla aynı
  assert.match(KURGU, /T\('Medyayı değiştir','Swap media'\)/);
});

test("3b) geri yüklemede açıklama: tam kopya (2000'den uzun ya da bütçe üstü) olduğu gibi geçer; eski kırpma tahmini yalnız küçük kopyada", () => {
  const sv = SONVER;
  assert.match(sv, /if\(m\.caption\.length>MEDYA_STR\|\|boyutB\(m\)>MB_HEDEF\|\|!\(dc\.length>m\.caption\.length&&dc\.indexOf\(m\.caption\)===0&&boyutB\(m\)>MB_HEDEF-400\)\)dr\.caption=m\.caption/);
  // davranış: sonVer'in açıklama satırı ayrı çalıştırılır
  const satirK = sv.slice(sv.indexOf("if(typeof m.caption==='string')"), sv.indexOf("\n", sv.indexOf("if(typeof m.caption==='string')")));
  const calis = (m, dc) => { const c = { m, dr: { caption: dc }, MEDYA_STR: 2000, MB_HEDEF: 7000, boyutB: (o) => utf8(JSON.stringify(o)), String }; vm.createContext(c); vm.runInContext(satirK, c); return c.dr.caption; };
  const uzun = "a".repeat(2400), kisa = uzun.slice(0, 2100);
  assert.equal(calis({ caption: kisa, pad: "x".repeat(6700) }, uzun), kisa, "kullanıcının kısalttığı tam kopya korunur");
  assert.equal(calis({ caption: uzun.slice(0, 1500), pad: "x".repeat(5300) }, uzun), uzun, "küçük kopya sınıra yakın + taslağın başı → taslaktaki tam metin (eski davranış)");
  assert.equal(calis({ caption: "yeni metin" }, uzun), "yeni metin");
});

/* ---------- açıklama ipucu ---------- */
class E {
  constructor(t) { this.tagName = String(t).toUpperCase(); this.children = []; this.attrs = {}; this.className = ""; this._t = ""; this.hidden = false; this.id = ""; this.value = ""; this.dinle = {} }
  set textContent(v) { this._t = String(v); this.children = [] } get textContent() { return this._t + this.children.map((c) => c.textContent).join("") }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c }
  setAttribute(k, v) { this.attrs[k] = String(v) } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null } removeAttribute(k) { delete this.attrs[k] }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f) } yaz(v) { this.value = v; (this.dinle.input || []).forEach((f) => f()) }
  get classList() { const s = this; return { add(c) { s.className = (s.className + " " + c).trim() } } }
}
function ackKur({ en = false, taslak = "555", deger = "" } = {}) {
  const k = { durum: [], kayit: 0 };
  const c = { MOD: "gorsel", UZ_ACK: 2200, MEDYA_STR: 2000, T: (tr, e) => (en ? e : tr), st: { aciklama: deger }, String, Array,
    el: (t, cl, m) => { const e = new E(t); if (cl) e.className = cl; if (m != null) e.textContent = m; return e },
    sayacYaz: (ta, say, max) => { say.textContent = Array.from(ta.value).length + " / " + max }, senkron() {}, ozetYaz() {}, kayitZamanla() { k.kayit++ }, taslakNo: () => taslak,
    S: { durum: (m) => k.durum.push(m) } };
  vm.createContext(c);
  vm.runInContext([kes(KURGU, "function dby(b,id,on)"), kes(KURGU, "function aciklamaKur(arac)")].join("\n"), c);
  const ic = c.aciklamaKur(null), ta = ic.children.find((x) => x.tagName === "TEXTAREA"), not = ic.children.find((x) => x.id === "kr-gorsel-aciklama-kayit");
  return { c, k, ic, ta, not };
}
test("4) açıklama 2000'i geçince ipucu: alanın altında, aria-describedby, eşikte bir kez duyuru; metin kesilmez; geri inince kalkar", () => {
  const a = ackKur();
  assert.ok(a.not, "ipucu öğesi var");
  assert.equal(a.not.className, "kr-yazi-not", "O9 yumuşak sınır: gkux13 uyarı tonu notu");
  assert.equal(a.ic.children.indexOf(a.not), a.ic.children.indexOf(a.ta) + 1, "alanın hemen altında");
  assert.equal(a.not.hidden, true);
  a.ta.yaz("x".repeat(2000)); assert.equal(a.not.hidden, true, "2000'de yok");
  a.ta.yaz("x".repeat(2001));
  assert.equal(a.not.hidden, false, "2001'de çıkar");
  assert.equal(a.not.textContent, "Geçmiş’e ilk 2000 karakter kaydedilir; bu tarayıcıda tamamı durur.");
  assert.match(a.ta.getAttribute("aria-describedby"), /kr-gorsel-aciklama-say kr-gorsel-aciklama-kayit/);
  assert.equal(a.c.st.aciklama.length, 2001, "metin kesilmez");
  a.ta.yaz("x".repeat(2100));
  assert.deepEqual(a.k.durum, ["Geçmiş’e ilk 2000 karakter kaydedilir; bu tarayıcıda tamamı durur."], "eşikte bir kez");
  a.ta.yaz("x".repeat(1990));
  assert.equal(a.not.hidden, true); assert.doesNotMatch(a.ta.getAttribute("aria-describedby"), /-kayit/);
  // ölçü sunucununki: UTF-16 .length (emoji 2)
  a.ta.yaz("😀".repeat(1001)); assert.equal(a.not.hidden, false, "2002 UTF-16 birimi");
  // EN
  const e = ackKur({ en: true, deger: "y".repeat(2050) });
  assert.equal(e.not.hidden, false, "açılışta da (geri yüklenen uzun açıklama), duyurusuz");
  assert.equal(e.not.textContent, "History keeps the first 2,000 characters; the full text stays in this browser.");
  assert.equal(e.k.durum.length, 0);
  // Geçmiş'e kaydedilmeyen taslakta (taslak no yok) ipucu yok
  const t = ackKur({ taslak: "", deger: "z".repeat(2100) }); assert.equal(t.not.hidden, true);
});

/* ---------- kabuk: alan dolunca ---------- */
function kotaKur({ sinir = 1e9, en = false, kayitIds = ["555"], medya = () => ({ tam: "x".repeat(5000) }), kucuk = () => ({ kucuk: "y".repeat(100) }), ck = true, donuk = false } = {}) {
  const k = { ls: new Map(), toast: [], ckToast: [], denemeler: [] };
  const ls = { setItem: (a, v) => { k.denemeler.push(v.length); if (v.length > sinir) { const e = new Error("QuotaExceededError"); e.name = "QuotaExceededError"; throw e } k.ls.set(a, v) } };
  const cfg = { kind: "carousel", sonVer() {}, sonAl: (o) => (o && o.kucuk ? kucuk() : medya()) };
  const c = { D: { sonKayit: { v: 1, ts: 1, lang: "tr", r: { drafts: [{}], draft_ids: [555] }, q: {}, media: null }, kayitIds }, cfg, T: (tr, e) => (en ? e : tr), JSON,
    sonAcik: () => true, sonAnah: () => "studyo-son-carousel", sonDonuk: donuk, localStorage: ls, depo: (a, v) => { if (v == null) k.ls.delete(a); else k.ls.set(a, v) },
    toast: (m) => k.toast.push(m), window: ck ? { ck: { toast: (o) => k.ckToast.push(o) } } : {} };
  vm.createContext(c);
  vm.runInContext([kes(KABUK, "function sonMedya(o)"), kes(KABUK, "function sonYaz()"), kes(KABUK, "function kotaNot(tur)")].join("\n"), c);
  return { c, k, oku: () => JSON.parse(k.ls.get("studyo-son-carousel") || "null") };
}
test("5) alan yeterli: tam kayıt, bildirim yok", () => {
  const q = kotaKur();
  q.c.sonYaz();
  assert.equal(q.oku().media.tam.length, 5000);
  assert.equal(q.k.ckToast.length + q.k.toast.length, 0);
});
test("5b) tam sığmaz: küçük kopya yazılır, bir kez 'kısaltılarak' bildirimi (kit toast, bilgi); tekrar yazımda yeni bildirim yok", () => {
  const q = kotaKur({ sinir: 3000 });
  q.k.ls.set("studyo-son-carousel", "eski".repeat(10));
  q.c.sonYaz();
  assert.deepEqual(duz(q.oku().media), { kucuk: "y".repeat(100) });
  assert.equal(q.oku().r.draft_ids[0], 555, "metin ve taslak no duruyor");
  assert.deepEqual(duz(q.k.ckToast), [{ metin: "Bu tarayıcıda yer azaldı; son taslağın burada kısaltılarak saklandı.", tur: "bilgi" }]);
  assert.equal(q.c.D.sonKayit.media.tam.length, 5000, "bellekteki kayıt tam kalır (sonraki yazımda yine tam denenir)");
  q.c.sonYaz(); q.c.sonYaz();
  assert.equal(q.k.ckToast.length, 1, "kayıt başına bir kez");
});
test("5c) küçük kopya da sığmaz: medyasız kayıt + Geçmiş'teki kopya söylenir; hiçbiri sığmazsa 'saklanamadı', eski kayıt kalmaz", () => {
  const q = kotaKur({ sinir: 120 });
  q.c.sonYaz();
  assert.equal(q.oku().media, null);
  assert.equal(q.k.ckToast[0].metin, "Bu tarayıcıda yer kalmadı; son taslağın burada görselleri ve tasarım ayarları olmadan saklandı. Geçmiş’teki kopyası duruyor.");
  const h = kotaKur({ sinir: 10, kayitIds: null, en: true });
  h.k.ls.set("studyo-son-carousel", "eski");
  h.c.sonYaz();
  assert.equal(h.k.ls.has("studyo-son-carousel"), false, "eski (başka sürüm) taslak geri gelmez");
  assert.equal(h.k.ckToast[0].metin, "This browser is out of space; your last draft couldn’t be stored here.", "Geçmiş'e kaydedilmediyse Geçmiş denmez");
  // kötüleşince yeniden, aynı düzeyde bir daha değil
  const g = kotaKur({ sinir: 3000 }); g.c.sonYaz(); g.c.sonYaz();
  g.k.denemeler.length = 0; vm.runInContext("localStorage.setItem=function(a,v){throw new Error('q')}", g.c); g.c.sonYaz(); g.c.sonYaz();
  assert.deepEqual(g.k.ckToast.map((x) => x.metin.split(";")[0]), ["Bu tarayıcıda yer azaldı", "Bu tarayıcıda yer kalmadı"]);
});
test("5d) kit yoksa kabuk toast'u; LinkedIn gibi medyasız sayfada yalnız 'saklanamadı'; Temizle/Geri al (sonDonuk) sayfadan yeniden okumaz", () => {
  const q = kotaKur({ sinir: 10, ck: false, medya: () => null });
  q.c.sonYaz();
  assert.deepEqual(q.k.toast, ["Bu tarayıcıda yer kalmadı; son taslağın burada saklanamadı. Geçmiş’teki kopyası duruyor."]);
  let okundu = 0;
  const d = kotaKur({ sinir: 3000, donuk: true, kucuk: () => { okundu++; return {} } });
  d.c.D.sonKayit.media = { tam: "x".repeat(5000) };
  d.c.sonYaz();
  assert.equal(okundu, 0, "donukken küçük kopya istenmez");
  assert.equal(d.oku().media, null);
});
test("5e) yeni taslak bildirim sayacını sıfırlar; kabuk cfg.sonAl'a seçeneği geçirir, MD iletir, KU {kucuk} ile küçük kopya verir", () => {
  assert.match(KABUK, /D\.kotaNot=0;D\.sonKayit=\{v:1,ts:Date\.now\(\)/);
  assert.match(KABUK, /function sonMedya\(o\)\{if\(!cfg\|\|typeof cfg\.sonAl!=='function'\)return null;try\{var m=cfg\.sonAl\(o\);/);
  assert.match(MEDYA, /sonAl:function\(o\)\{return typeof api\.sonAl==='function'\?api\.sonAl\(o\):null\},/);
  assert.match(KURGU, /S\.medya\.sonAl=function\(o\)\{return st\?medyaAl\(!\(o&&o\.kucuk\)\):null\}/);
  // sunucuya giden yol küçük kopya: kayitYap / pagehide medyaAl() (tam yok)
  assert.match(kes(KURGU, "function kayitYap()"), /var m=medyaAl\(\);if\(!m\)return;/);
  assert.match(KURGU, /var id=taslakNo\(\),m=id&&st\?medyaAl\(\):null;if\(!m\)return;/);
  // kabuksuz eski yedek yolu da tam kopyayı yazar
  assert.match(kes(KURGU, "function sonMedyaYaz(id,m)"), /r\.media=st\?medyaAl\(true\):m;/);
});

test("6) satır içi stil / HTML dizesi yok; ?v artışı (studyo-kurgu f38, studyo-kabuk f45, studyo-medya ap16) Görsel + Video TR/EN", () => {
  const yeni = [kes(KURGU, "function medyaAl(tam)"), kes(KURGU, "function yerelNot(ys)"), kes(KURGU, "function aciklamaKur(arac)"), kes(KABUK, "function sonYaz()"), kes(KABUK, "function kotaNot(tur)")].join("\n");
  assert.doesNotMatch(yeni, /\.style\b|innerHTML|insertAdjacentHTML|setAttribute\('style'|<(p|div|span|a|b|strong|br)[\s>/]/);
  for (const p of ["gorsel.html", "en/visual.html", "video.html", "en/video.html"]) {
    const h = oku(p);
    assert.match(h, /studyo-kurgu\.js\?v=f38"/, p); assert.match(h, /studyo-kabuk\.js\?v=f45"/, p); assert.match(h, /studyo-medya\.js\?v=ap16"/, p);
  }
});
