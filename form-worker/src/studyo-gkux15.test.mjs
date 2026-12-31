// node --test src/studyo-gkux15.test.mjs — 26.12 Görsel ve karusel gkux15 [ortak: KU (+ K, MD tek satır)] (gkux YOL §1 gkux15; DG-A4-3, DG-A4-4,
// D8 istemci kısmı). Kayıt bütünlüğü: bu tarayıcıdaki son kayıt küçültmesiz (medyaAl(true) → S.medya.sonAl → kabuk studyo-son-<kind>), küçültme
// yalnız sunucuya giden kopyada (POST /app/drafts/:id/media gövdesi ≤ 8192 bayt, sunucu mediaIn aynen geçer); kendi yüklenen görselin slayt/sahne
// numarası m.yerel.sahne'de, geri yüklemede not; açıklama sunucu kopyasından uzunsa ipucu (gkux16 K3: sınır 2200); alan dolunca kayıp sessiz kalmaz (küçük kopya → medyasız → bildirim).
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
    kes(KURGU, "function altTemiz(a)"), kes(KURGU, "function ackKes(m)"), kes(KURGU, "function medyaAl(tam)")].join("\n"), c);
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
  assert.ok(kuc.caption.length <= 2200, "sunucu kopyasında açıklama ≤ 2200 (gkux16 K3)");
  assert.doesNotThrow(() => mediaIn(JSON.parse(JSON.stringify(kuc))), "sunucu sözleşmesi");
  assert.ok(kuc.photos.every((f) => !("alt" in f)), "küçültme sırası: önce alt");
});

test("1b) 13 Pexels fotoğrafı: tam kopyada 13, sunucu kopyasında ≤ 12 (MEDIA_PHOTOS); küçük örnekte iki kopya aynı", () => {
  const c = medyaAlKur(); c.st = st11(13);
  assert.equal(c.medyaAl(true).photos.length, 13);
  assert.ok(c.medyaAl().photos.length <= 12);
  const k = medyaAlKur(); k.st = st11(3); k.st.aciklama = "kısa açıklama";
  const kt = duz(k.medyaAl(true));
  assert.equal(kt.tam, 1, "tam kopya işaretli (inceleme B7)");
  delete kt.tam;
  assert.equal(JSON.stringify(kt), JSON.stringify(k.medyaAl()), "küçültme gerekmezse tam = küçük (yalnız tam:1 farkı)");
  assert.equal(c.medyaAl().tam, undefined, "sunucuya giden kopyada tam yok");
});

test("1c) sunucu sınırları: MEDIA_BYTES 8192, MEDIA_LIM.str 2200 (gkux16 K3), 3 gün; istemci MEDYA_STR aynı ölçü", () => {
  assert.match(PLATFORM, /const MEDIA_BYTES = 8192, MEDIA_PHOTOS = 12, MEDIA_VIDEOS = 12, MEDIA_SCENES = 30;/);
  assert.match(PLATFORM, /const MEDIA_LIM = \{ depth: 4, arr: 40, keys: 30, str: 2200, key: 40 \};/);
  assert.match(KURGU, /MB_HEDEF=7000,MEDYA_STR=2200;/);
  assert.match(KABUK, /var SON_GUN=3\*864e5,/);
  assert.match(KURGU, /caption:tam\?String\(st\.aciklama==null\?'':st\.aciklama\):kirp\(st\.aciklama,MEDYA_STR\)/);
  assert.match(KURGU, /if\(tam\)\{m\.tam=1;return m\}\n  \/\* küçültme sırası/);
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
  // sonVer notu GERI_NOT ile izlenir, tek otoNot'ta yazılır ve metni kabuğa döner (inceleme B3)
  const sv = SONVER;
  assert.match(sv, /var my=m\.yerel&&typeof m\.yerel==='object'\?m\.yerel:\{\},ys=yerelSahne\(my\.sahne\);/);
  assert.match(sv, /GERI_NOT=\{sah:ys\.map\(function\(n\)\{return st\.sahneler\[n-1\]\}\),logo:!!my\.logo,arka:!!my\.arka,metin:''\};/);
  assert.match(sv, /ackSinir\(ackOlc\(\),false\);\n  return geriNotYaz\(\);\n\}\n\/\* gkux15 inceleme B3/);
  // "Medyayı değiştir" düğmesinin adı notla aynı
  assert.match(KURGU, /T\('Medyayı değiştir','Swap media'\)/);
});

test("3b) geri yüklemede açıklama: tam kopya (2000'den uzun ya da bütçe üstü) olduğu gibi geçer; eski kırpma tahmini yalnız küçük kopyada", () => {
  const sv = SONVER;
  assert.match(sv, /if\(m\.tam===1\|\|m\.caption\.length>MEDYA_STR\|\|boyutB\(m\)>MB_HEDEF\|\|!\(dc\.length>m\.caption\.length&&dc\.indexOf\(m\.caption\)===0&&boyutB\(m\)>MB_HEDEF-400\)\)dr\.caption=m\.caption/);
  // davranış: sonVer'in açıklama satırı ayrı çalıştırılır
  const satirK = sv.slice(sv.indexOf("if(typeof m.caption==='string')"), sv.indexOf("\n", sv.indexOf("if(typeof m.caption==='string')")));
  const calis = (m, dc) => { const c = { m, dr: { caption: dc }, MEDYA_STR: 2200, MB_HEDEF: 7000, boyutB: (o) => utf8(JSON.stringify(o)), String }; vm.createContext(c); vm.runInContext(satirK, c); return c.dr.caption; };
  const uzun = "a".repeat(2400), kisa = uzun.slice(0, 2100);
  assert.equal(calis({ caption: kisa, pad: "x".repeat(6700) }, uzun), kisa, "kullanıcının kısalttığı tam kopya korunur");
  assert.equal(calis({ caption: uzun.slice(0, 1500), pad: "x".repeat(5300) }, uzun), uzun, "küçük kopya sınıra yakın + taslağın başı → taslaktaki tam metin (eski davranış)");
  assert.equal(calis({ caption: "yeni metin" }, uzun), "yeni metin");
  // inceleme B7: tam kopya (tam:1) ≤ 2000 ve bütçeye yakın olsa da kullanıcının kısalttığı metin geri gelir (eski tahmin taslağı geri getirirdi)
  assert.equal(calis({ caption: uzun.slice(0, 1500), pad: "x".repeat(5300), tam: 1 }, uzun), uzun.slice(0, 1500));
  assert.equal(calis({ caption: uzun.slice(0, 1500), pad: "x".repeat(5300) }, uzun), uzun, "tam işareti yoksa eski davranış");
});

/* ---------- açıklama ipucu ---------- */
class E {
  constructor(t) { this.tagName = String(t).toUpperCase(); this.children = []; this.attrs = {}; this.className = ""; this._t = ""; this.hidden = false; this.id = ""; this.value = ""; this.dinle = {} }
  set textContent(v) { this._t = String(v); this.children = [] } get textContent() { return this._t + this.children.map((c) => c.textContent).join("") }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c }
  setAttribute(k, v) { this.attrs[k] = String(v) } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null } removeAttribute(k) { delete this.attrs[k] }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f) } yaz(v) { this.value = v; (this.dinle.input || []).forEach((f) => f()) }
  get classList() { const s = this; return { add(c) { s.className = (s.className + " " + c).trim() }, toggle(c, on) { const l = s.className.split(/\s+/).filter((x) => x && x !== c); if (on) l.push(c); s.className = l.join(" ") } } }
}
function ackKur({ en = false, taslak = "555", deger = "", sinir = 2200 } = {}) {
  const k = { durum: [], kayit: 0, zaman: [] };
  const c = { MOD: "gorsel", UZ_ACK: 2200, MEDYA_STR: 2200, T: (tr, e) => (en ? e : tr), st: { aciklama: deger }, String, Array, k,
    el: (t, cl, m) => { const e = new E(t); if (cl) e.className = cl; if (m != null) e.textContent = m; return e },
    senkron() {}, ozetYaz() {}, kaynakBak() {}, kayitZamanla() { k.kayit++ }, taslakNo: () => taslak,
    /* sunucuya giden kopya: açıklama küçültmeyle `sinir` karaktere iner (11 slayt + Pexels ölçümünde ~939) */
    medyaAl: () => ({ caption: c.st.aciklama.slice(0, Math.min(2200, c.sinir)) }), sinir, Math,
    setTimeout: (f) => { k.zaman.push(f); return k.zaman.length }, clearTimeout: () => { k.zaman.length = 0 },
    S: { durum: (m) => k.durum.push(m) } };
  vm.createContext(c);
  vm.runInContext([satir(KURGU, "var AK=null,AK_T=null;"), kes(KURGU, "function sayacYaz(ta,say,max)"), kes(KURGU, "function dby(b,id,on)"), kes(KURGU, "function ackOlc()"),
    kes(KURGU, "function ackZamanla()"), kes(KURGU, "function ackSinir(m,duyur)"), kes(KURGU, "function aciklamaKur(arac)")].join("\n"), c);
  const ic = c.aciklamaKur(null), ta = ic.children.find((x) => x.tagName === "TEXTAREA"), not = ic.children.find((x) => x.id === "kr-gorsel-aciklama-kayit");
  const say = ic.children[0].children.find((x) => x.className === "sayac");
  /* yaz + 300 ms beklemesi */
  const yaz = (v) => { ta.yaz(v); const z = k.zaman.splice(0); z.forEach((f) => f()) };
  return { c, k, ic, ta, not, say, yaz };
}
test("4) açıklama sunucu kopyasından uzunsa ipucu: alanın altında, aria-describedby, görünür olduğu an bir kez duyuru; metin kesilmez; geri inince kalkar", () => {
  const a = ackKur();
  assert.ok(a.not, "ipucu öğesi var");
  assert.equal(a.not.className, "kr-yazi-not", "O9 yumuşak sınır: gkux13 uyarı tonu notu");
  assert.equal(a.ic.children.indexOf(a.not), a.ic.children.indexOf(a.ta) + 1, "alanın hemen altında");
  assert.equal(a.not.hidden, true);
  /* gkux16 K3: sunucu sınırı 2200 (= UZ_ACK); 2000–2200 arası artık tam kaydedilir, ipucu yalnız 2200'ü aşınca */
  a.yaz("x".repeat(2200)); assert.equal(a.not.hidden, true, "2200'de yok");
  a.ta.yaz("x".repeat(2201)); assert.equal(a.not.hidden, true, "300 ms dolmadan değişmez (her tuşta medyaAl yok)");
  a.k.zaman.splice(0).forEach((f) => f());
  assert.equal(a.not.hidden, false, "2201'de çıkar");
  assert.equal(a.not.textContent, "Geçmiş’e açıklamanın ilk 2200 karakteri kaydedilir; bu tarayıcıda tamamı durur.");
  assert.match(a.ta.getAttribute("aria-describedby"), /kr-gorsel-aciklama-say kr-gorsel-aciklama-kayit/);
  assert.equal(a.c.st.aciklama.length, 2201, "metin kesilmez");
  a.yaz("x".repeat(2300));
  assert.deepEqual(a.k.durum, ["Geçmiş’e açıklamanın ilk 2200 karakteri kaydedilir; bu tarayıcıda tamamı durur."], "görünür olduğu an bir kez");
  a.yaz("x".repeat(1990));
  assert.equal(a.not.hidden, true); assert.doesNotMatch(a.ta.getAttribute("aria-describedby"), /-kayit/);
  // ölçü sunucununki: UTF-16 .length (emoji 2); sayaç da aynı ölçü (O9, inceleme B5)
  a.yaz("😀".repeat(1101)); assert.equal(a.not.hidden, false, "2202 UTF-16 birimi");
  assert.equal(a.say.textContent, "2202 / 2200", "sayaç UTF-16 .length (Array.from değil)");
  // EN
  const e = ackKur({ en: true, deger: "y".repeat(2250) });
  assert.equal(e.not.hidden, false, "açılışta da (geri yüklenen uzun açıklama), duyurusuz");
  assert.equal(e.not.textContent, "History keeps the first 2,200 characters of the caption; the full text stays in this browser.");
  assert.equal(e.k.durum.length, 0);
  // Geçmiş'e kaydedilmeyen taslakta (taslak no yok) ipucu yok
  const t = ackKur({ taslak: "", deger: "z".repeat(2300) }); assert.equal(t.not.hidden, true);
});
test("4b) inceleme B1: küçültme açıklamayı 2000'den önce kırparsa ipucu gerçek sayıyı söyler (1990 karakterde de); sayı değişince yeniden duyurmaz; kayitYap da yeniler", () => {
  const a = ackKur({ sinir: 939 });
  a.yaz("x".repeat(939)); assert.equal(a.not.hidden, true, "tamamı sığıyorsa yok");
  a.yaz("x".repeat(1990));
  assert.equal(a.not.hidden, false, "2000'in altında da: Geçmiş'e 939 gidiyor");
  assert.equal(a.not.textContent, "Geçmiş’e açıklamanın ilk 939 karakteri kaydedilir; bu tarayıcıda tamamı durur.");
  a.c.sinir = 1426; a.yaz("x".repeat(2100));
  assert.equal(a.not.textContent, "Geçmiş’e açıklamanın ilk 1426 karakteri kaydedilir; bu tarayıcıda tamamı durur.");
  assert.equal(a.k.durum.length, 1, "sayı değişti, duyuru yine bir");
  // hiç sığmazsa
  a.c.sinir = 0; a.yaz("x".repeat(2100));
  assert.equal(a.not.textContent, "Açıklama Geçmiş’e kaydedilmiyor; bu tarayıcıda tamamı durur.");
  const e = ackKur({ en: true, sinir: 1426, deger: "y".repeat(2100) });
  assert.equal(e.not.textContent, "History keeps the first 1,426 characters of the caption; the full text stays in this browser.");
  e.c.sinir = 0; e.c.ackSinir({ caption: "" }, false);
  assert.equal(e.not.textContent, "History doesn’t keep this caption; the full text stays in this browser.");
  // kurgu kaydı (slayt ekleme vb.) da sunucu kopyasıyla ipucunu yeniler, duyurmaz; geri yükleme sonunda da
  assert.match(kes(KURGU, "function kayitYap()"), /var m=medyaAl\(\);if\(!m\)return;ackSinir\(m,false\);/);
  assert.match(SONVER, /ackSinir\(ackOlc\(\),false\);\n  return geriNotYaz\(\);/);
  // yeni kurguda eski alan bırakılır
  assert.match(kes(KURGU, "function kur(det)"), /clearTimeout\(AK_T\);AK_T=null;AK=null;GERI_NOT=null;/);
});

/* ---------- geri yükleme notu: izleme (inceleme B3) ---------- */
function geriKur({ en = false, n = 11 } = {}) {
  const k = { not: [] };
  const R = { oto: null };
  const c = { VID: false, T: (tr, e) => (en ? e : tr), marka: {}, Array, Math, String, R,
    st: { sahneler: Array.from({ length: n }, (_, i) => ({ i })) },
    otoNot: (tur, m) => { k.not.push(m); R.oto = m ? { hidden: false, textContent: m } : { hidden: true, textContent: "" }; return R.oto } };
  vm.createContext(c);
  vm.runInContext(["var GERI_NOT=null;", kes(KURGU, "function yerelSahne(a)"), kes(KURGU, "function yerelNot(ys)"), kes(KURGU, "function geriNotMetin(g)"),
    kes(KURGU, "function geriNotYaz()"), kes(KURGU, "function geriNotTazele()")].join("\n"), c);
  return { c, k, R };
}
test("4c) inceleme B3: not metni kabuğa döner (duyuruya eklenir); slayta görsel eklenince kısalır, hepsi tamamlanınca kalkar; başka not gelince izleme biter", () => {
  const g = geriKur();
  vm.runInContext("GERI_NOT={sah:[st.sahneler[2],st.sahneler[4]],logo:true,arka:false,metin:''}", g.c);
  const m = g.c.geriNotYaz();
  assert.equal(m, "Logo / arka plan fotoğrafı yalnız bu tarayıcıda tutuluyordu; Marka bölümünden yeniden ekle. 3. ve 5. slayttaki yüklediğin görseller yalnız o sekmedeydi; “Medyayı değiştir”den yeniden ekle.");
  assert.equal(g.R.oto.textContent, m);
  g.c.st.sahneler[2].gorsel = { src: "blob:x" }; g.c.geriNotTazele();
  assert.match(g.R.oto.textContent, / 5\. slayttaki yüklediğin görsel yalnız o sekmedeydi/);
  // slayt sırası değişince numara izler
  g.c.st.sahneler.splice(0, 1); g.c.geriNotTazele();
  assert.match(g.R.oto.textContent, / 4\. slayttaki /);
  g.c.marka.logo = "data:x"; g.c.geriNotTazele();
  assert.equal(g.R.oto.textContent, "4. slayttaki yüklediğin görsel yalnız o sekmedeydi; “Medyayı değiştir”den yeniden ekle.");
  g.c.st.sahneler[3].video = {}; g.c.geriNotTazele();
  assert.equal(g.R.oto.hidden, true, "hepsi tamamlanınca not kalkar");
  assert.equal(vm.runInContext("GERI_NOT", g.c), null);
  // başka not panelin üstüne geçtiyse dokunulmaz
  const h = geriKur();
  vm.runInContext("GERI_NOT={sah:[st.sahneler[0]],logo:false,arka:false,metin:''}", h.c); h.c.geriNotYaz();
  h.R.oto = { hidden: false, textContent: "Görseller ekleniyor…" }; h.c.st.sahneler[0].gorsel = {}; h.c.geriNotTazele();
  assert.equal(h.R.oto.textContent, "Görseller ekleniyor…"); assert.equal(vm.runInContext("GERI_NOT", h.c), null);
  // not yoksa boş döner, otoNot çağrılmaz
  const b = geriKur(); vm.runInContext("GERI_NOT={sah:[],logo:false,arka:false,metin:''}", b.c);
  assert.equal(b.c.geriNotYaz(), ""); assert.equal(b.k.not.length, 0);
  // kanca: guncelle her kurgu değişiminde tazeler
  assert.match(kes(KURGU, "function guncelle("), /kirpNot\(\);geriNotTazele\(\);/);
  // kabuk: dönen metin "Son taslağın geri getirildi." duyurusuna eklenir; MD dönüşü iletir
  assert.match(KABUK, /var ek='';try\{ek=cfg\.sonVer\(k\.media\|\|null\)\}catch\(e\)\{\}/);
  assert.match(KABUK, /if\(!sessiz\)durum\(T\('Son taslağın geri getirildi\.','Your last draft was restored\.'\)\+\(typeof ek==='string'&&ek\?' '\+ek:''\)\);return true\}/);
  assert.match(MEDYA, /sonVer:function\(m\)\{return typeof api\.sonVer==='function'\?api\.sonVer\(m\):''\},/);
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
  vm.runInContext([kes(KABUK, "function sonMedya(o)"), kes(KABUK, "function sonYaz()"), kes(KABUK, "function kotaNot(tur)"), kes(KABUK, "function kotaHata(e)")].join("\n"), c);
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
  assert.deepEqual(duz(q.k.ckToast[0]), { metin: "Bu tarayıcıda yer kalmadı; son taslağın burada görselleri ve tasarım ayarları olmadan saklandı. Geçmiş’teki kopyası duruyor.", tur: "bilgi", sure: 0 },
    "inceleme B4: gerçek kayıp kapatılana dek durur");
  const h = kotaKur({ sinir: 10, kayitIds: null, en: true });
  h.k.ls.set("studyo-son-carousel", "eski");
  h.c.sonYaz();
  assert.equal(h.k.ls.has("studyo-son-carousel"), false, "eski (başka sürüm) taslak geri gelmez");
  assert.equal(h.k.ckToast[0].metin, "This browser is out of space; your last draft couldn’t be stored here.", "Geçmiş'e kaydedilmediyse Geçmiş denmez");
  assert.equal(h.k.ckToast[0].sure, 0);
  // kötüleşince yeniden, aynı düzeyde bir daha değil
  const g = kotaKur({ sinir: 3000 }); g.c.sonYaz(); g.c.sonYaz();
  g.k.denemeler.length = 0; vm.runInContext("localStorage.setItem=function(a,v){var e=new Error('q');e.name='QuotaExceededError';throw e}", g.c); g.c.sonYaz(); g.c.sonYaz();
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
test("5f) inceleme B8: depolama kapalıysa (SecurityError) bildirim yok; Firefox kota adı ve eski kodlar (22, 1014) kota sayılır", () => {
  const q = kotaKur();
  vm.runInContext("localStorage.setItem=function(){var e=new Error('kapalı');e.name='SecurityError';throw e}", q.c);
  q.c.sonYaz();
  assert.equal(q.k.ckToast.length + q.k.toast.length, 0, "sorun yer değil, erişim: 'yer kalmadı' denmez");
  const h = (o) => q.c.kotaHata(Object.assign(new Error("x"), o));
  assert.equal(h({ name: "QuotaExceededError" }), true);
  assert.equal(h({ name: "NS_ERROR_DOM_QUOTA_REACHED" }), true);
  assert.equal(q.c.kotaHata({ name: "Error", code: 22 }), true);
  assert.equal(q.c.kotaHata({ name: "Error", code: 1014 }), true);
  assert.equal(h({ name: "SecurityError" }), false);
  assert.equal(q.c.kotaHata(null), false);
});

/* ---------- kabuk: Geçmiş'ten aynı taslak (inceleme B2) ---------- */
function kapsarKur() {
  const c = { JSON, String, Array };
  vm.createContext(c);
  vm.runInContext(kes(KABUK, "function medyaKapsar(y,s)"), c);
  return c;
}
test("5g) inceleme B2: aynı taslağın tam yerel kopyası Geçmiş kopyasını kapsıyorsa tam kopya açılır (Geri al yok); başka cihazda düzenlenmişse eski yol", () => {
  const k = kapsarKur(), mk = medyaAlKur(); mk.st = st11();
  const tam = duz(mk.medyaAl(true)), kuc = duz(mk.medyaAl());
  assert.ok(kuc.caption.length < tam.caption.length, "ölçüm örneği: sunucu kopyası kısaltılmış");
  assert.equal(k.medyaKapsar(tam, kuc), true, "11 slayt + Pexels + 2100: küçültülmüş kopya → tam açılır");
  assert.equal(k.medyaKapsar(tam, null), true, "Geçmiş'te medya yoksa yerel tam kopya");
  // küçük örnek: iki kopya aynı içerik
  const ks = medyaAlKur(); ks.st = st11(3); ks.st.aciklama = "kısa";
  assert.equal(k.medyaKapsar(duz(ks.medyaAl(true)), duz(ks.medyaAl())), true);
  // 2200'ü aşmayan küçük kurgu: iki kopya aynı
  const ky = medyaAlKur(); ky.st = st11(2);
  assert.equal(k.medyaKapsar(duz(ky.medyaAl(true)), duz(ky.medyaAl())), true);
  // yalnız sunucu sınırında kırpılmış (küçük kurgu, fotoğraf yok, JSON ≤ 5000): gkux16 K3 sonrası 2200, K3 öncesi kayıtlar 2000
  const kucukTam = { tam: 1, template: "kart", aspect: "4:5", palette: "p", caption: "a".repeat(2400), scenes: [{ text: "Bir" }, { text: "İki" }], photos: [] };
  const kirpik = (n) => ({ template: "kart", aspect: "4:5", palette: "p", caption: "a".repeat(n), scenes: [{ text: "Bir" }, { text: "İki" }], photos: [] });
  assert.equal(k.medyaKapsar(kucukTam, kirpik(2200)), true, "2400 karakterlik tam kopya, sunucu 2200'de kırptı → tam açılır");
  assert.equal(k.medyaKapsar(kucukTam, kirpik(2000)), true, "K3 öncesi 2000'de kırpılmış Geçmiş kopyası → tam açılır");
  assert.equal(k.medyaKapsar(kucukTam, kirpik(2100)), false, "sınır dışı bir uzunlukta kısalmış = başka cihazda düzenlenmiş");
  assert.ok(JSON.stringify(kirpik(2200)).length <= 5000, "örnek bütçe dalına düşmüyor");
  // tam işareti yoksa (eski kayıt) hiçbir şey değişmez
  const eski = { ...tam }; delete eski.tam;
  assert.equal(k.medyaKapsar(eski, kuc), false);
  // başka cihazda değişmiş: şablon, açıklama, sahne metni, fazla sahne
  assert.equal(k.medyaKapsar(tam, { ...kuc, template: "baska" }), false);
  assert.equal(k.medyaKapsar(tam, { ...kuc, caption: "Yeni açıklama" }), false);
  assert.equal(k.medyaKapsar(tam, { ...kuc, scenes: kuc.scenes.map((x, i) => (i === 1 ? { ...x, text: "değişti" } : x)) }), false);
  const ks2 = medyaAlKur(); ks2.st = st11(3); ks2.st.aciklama = "kısa";
  const az = duz(ks2.medyaAl()); az.scenes = az.scenes.slice(0, 2);
  assert.equal(k.medyaKapsar(duz(ks2.medyaAl(true)), az), false, "küçültme imzası yokken eksik sahne = başka cihazda silinmiş");
  assert.equal(k.medyaKapsar({ tam: 1 }, [1]), false);
  // taslakAc: aynı taslak + kapsıyorsa k.media yerel tam kopya olur, sonFarkli 'aynı' der
  assert.match(KABUK, /var y=zorla\?null:sonOku\(\);if\(y&&String\(y\.r\.draft_ids\)===String\(k\.r\.draft_ids\)&&medyaKapsar\(y\.media,k\.media\)\)k\.media=y\.media;/);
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

test("6) satır içi stil / HTML dizesi yok; ?v artışı (studyo-kurgu f39, studyo-kabuk f46, studyo-medya ap17) Görsel + Video TR/EN", () => {
  const yeni = [kes(KURGU, "function medyaAl(tam)"), kes(KURGU, "function yerelNot(ys)"), kes(KURGU, "function aciklamaKur(arac)"), kes(KURGU, "function ackSinir(m,duyur)"), kes(KURGU, "function geriNotMetin(g)"),
    kes(KABUK, "function sonYaz()"), kes(KABUK, "function kotaNot(tur)"), kes(KABUK, "function medyaKapsar(y,s)")].join("\n");
  assert.doesNotMatch(yeni, /\.style\b|innerHTML|insertAdjacentHTML|setAttribute\('style'|<(p|div|span|a|b|strong|br)[\s>/]/);
  for (const p of ["gorsel.html", "en/visual.html", "video.html", "en/video.html"]) {
    const h = oku(p);
    assert.match(h, /studyo-kurgu\.js\?v=f103"/, p); assert.match(h, /studyo-kabuk\.js\?v=f82"/, p); assert.match(h, /studyo-medya\.js\?v=ap29"/, p);
  }
});
