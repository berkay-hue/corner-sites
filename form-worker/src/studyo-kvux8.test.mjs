// node --test src/studyo-kvux8.test.mjs — 26.12 Kısa video kvux8 [ortak: KU + MD + K] (kvux YOL §kvux8; DG-D1, DENETIM çekincesiyle).
// Geçmiş kopyası tam: sunucuya giden medya kopyası (POST /app/drafts/:id/media, sunucu MEDIA_BYTES 8192 aynen; istemci MB_HEDEF 7000) küçülürken
// önce yeniden kurulabilir klip künyesi (poster, user_url; künye user + url ile kalır), sonra foto alt, sonra açıklama (bayt hesabıyla), sonra alt
// satırlar, en son sondaki sahneler düşer. Alt satır ya da sahne düşerse kayda m.kesik yazılır; ?taslak= açılışında (studyo-medya.js taslakCevir)
// ve geri yüklemede (studyo-kurgu.js sonVer) eksikler yalnız bu işaret varken ve yalnız sahne metni birebir eşleşen sahnelerden tamamlanır (inceleme #1:
// konuma güvenilmez); kullanıcının boşalttığı alt satır boş kalır. Kabuk kayıt satırı eksik kopyayı bilgi parçasının yanında söyler (ck-uyari--uyari),
// eksik kopya açılınca da (kesikAcilis). Görsel karusel kaydı (≤ 10 slayt) ve açılışı aynı. Fonksiyonlar kaynaktan kesilip vm'de çalışır.
process.env.TZ = "Europe/Istanbul";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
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
const { draftBody } = await import("./generate.js");

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KURGU = oku("assets/studyo-kurgu.js");
const KABUK = oku("assets/studyo-kabuk.js");
const MEDYA = oku("assets/studyo-medya.js");
const PLATFORM = readFileSync(new URL("./platform.js", import.meta.url), "utf8");
const utf8 = (s) => Buffer.byteLength(s, "utf8");
const duz = (x) => JSON.parse(JSON.stringify(x));

/* süslü parantez eşlemesiyle fonksiyon gövdesi (gkux15 deseni) */
function kesP(src, bas) {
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
/* bir sonraki üst düzey function / var / yorum başına kadar (gkux14 deseni; kabuk) */
function kes(src, bas) {
  const i = src.indexOf("\n" + bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  const re = /\n(?=function |var |\/\*)/g;
  re.lastIndex = i + 1;
  const m = re.exec(src);
  return src.slice(i + 1, m ? m.index : src.length);
}

/* ---------- medyaAl: gerçek boyutB, MB_HEDEF 7000, pxVid, ackKes ---------- */
function medyaAlKur({ vid = true } = {}) {
  const c = { window: { smcHak: { kutuphane: { acik: false } } }, VID: vid, GS: vid, gBek: "", gTercih: () => "video", PX: "https://www.pexels.com", MAXS: 30, marka: {},
    paletId: () => "p1", sesVarsayilan: () => "a", ridGecerli: () => false, JSON, Number, String, TextEncoder, Math };
  vm.createContext(c);
  vm.runInContext([satir(KURGU, "var VR_RE="), satir(KURGU, "var KAYIT_T=null"), kesP(KURGU, "function kirp(x,n)"), kesP(KURGU, "function pxSrc(u)"), kesP(KURGU, "function pxSayfa(u)"),
    satir(KURGU, "function pxVid(u)"), kesP(KURGU, "function boyutB(o)"), kesP(KURGU, "function kutAcik()"), kesP(KURGU, "function kutDurum()"), kesP(KURGU, "function varlikId(v)"),
    kesP(KURGU, "function varlikRef(r)"), kesP(KURGU, "function altTemiz(a)"), kesP(KURGU, "function ackKes(m)"), kesP(KURGU, "function medyaAl(tam)")].join("\n"), c);
  return c;
}
/* DG-D1 senaryosu: 60 sn · 14 sahne · 12 Pexels klibi (gerçekçi adresler) · 300 karakter açıklama → tam kopya ≈ 9,2 KB (klipler ≈ 5,1 KB) */
const ADLAR = ["Ekaterina Bolovtsova", "Tima Miroshnichenko", "Mikhail Nilov", "Kampus Production", "Pavel Danilyuk", "Anna Shvets", "Cottonbro Studio", "Ron Lach", "Yan Krukau", "Karolina Grabowska", "Rodnae Productions", "Artem Podrez"];
const SLUG = ["a-woman-shopping-online-with-a-credit-card", "close-up-video-of-a-person-typing-on-a-laptop", "a-man-checking-his-phone-at-a-coffee-shop", "people-working-together-in-a-modern-office", "hands-holding-a-smartphone-with-an-online-store", "a-delivery-box-on-a-doorstep", "woman-unboxing-a-package-at-home", "a-shopping-cart-icon-on-a-screen", "a-person-paying-with-a-smartphone", "close-up-of-a-credit-card-payment", "a-team-reviewing-sales-charts", "a-happy-customer-receiving-a-parcel"];
const klip = (i) => { const id = 5900000 + i * 7919; return { hazir: true, id, src: `https://videos.pexels.com/video-files/${id}/${id}-hd_1080_1920_25fps.mp4`, w: 1080, h: 1920, dur: 12.4 + i,
  user: ADLAR[i % 12], user_url: `https://www.pexels.com/@${ADLAR[i % 12].toLowerCase().replace(/ /g, "-")}`, url: `https://www.pexels.com/video/${SLUG[i % 12]}-${id}/`,
  poster: `https://images.pexels.com/videos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1200&w=630` } };
const TXT = ["Sepetini yarıda bırakan *her 10 kişiden 7'si*", "Sorun çoğu zaman *fiyat değil*", "Kargo ücretini *baştan* göster", "Misafir *ödeme* seçeneği sun", "Formdaki alanları *yarıya* indir",
  "Güven rozetlerini *görünür* yap", "İade politikasını *tek cümleyle* yaz", "Ödeme adımlarını *üçe* indir", "Mobilde *tek elle* ödenebilsin", "Hatalı alanı *anında* göster",
  "Sepet hatırlatma e-postası *1 saat* sonra", "Küçük bir *teşekkür* indirimi ekle", "Sonuçları *her hafta* ölç", "Bu listeyi *kaydet*, ekibinle paylaş"];
const SUB = ["Ödeme sayfasında vazgeçen ziyaretçinin çoğu geri dönmez; neden ayrıldığını bilmek ilk adım.", "Beklenmedik ek ücretler ve uzun formlar en sık nedenler arasında yer alıyor.",
  "Son adımda çıkan sürpriz kargo bedeli güveni sarsar; ürün sayfasında net yaz.", "Üyelik zorunluluğu ilk alışverişte ciddi bir engel; misafir ödeme hızlı ve rahat.",
  "Her ek alan yeni bir vazgeçme noktası; yalnızca gerçekten gerekenleri sor.", "Güvenli ödeme ve tanınmış kart logoları ödeme düğmesinin hemen yanında dursun.",
  "Kolay iade sözü, kararsız müşteriyi ikna eden en güçlü cümlelerden biri olur.", "Adres, ödeme, onay: daha fazlası her adımda biraz daha müşteri kaybettirir.",
  "Ziyaretçilerin çoğu telefondan geliyor; düğmeler büyük, alanlar kısa olmalı.", "Hata mesajını formun sonunda değil, alanın hemen altında ve anlaşılır göster.",
  "İlk hatırlatma bir saat içinde giderse geri dönüş oranı belirgin biçimde artar.", "Yüzde beşlik küçük bir indirim bile sepetteki son tereddüdü giderebilir.",
  "Terk oranını, ödeme süresini ve hata sayısını haftalık bir tabloda izle.", "Bu adımları sırayla uygula; her değişiklikten sonra sonucu karşılaştır."].map((s) => (s + " Küçük adımlar büyük fark yaratır, dene ve ölç.").slice(0, 120).trim());
const ACK300 = "Sepet terkini azaltmanın en hızlı yolu ödeme yolundaki küçük engelleri kaldırmak. Kargo ücretini baştan göster, misafir ödeme sun, formu kısalt ve güven rozetlerini görünür yap. 🛒✨ Kaydet, ekibinle paylaş! #eticaret #sepetterki #dönüşüm #eticaretipuçları"
  .padEnd(300, " Ödeme yolunu sadeleştir.").slice(0, 300);
const SURE = [5, 4.5, 4.5, 4.5, 4, 4, 4, 4, 4, 4, 4.5, 4.5, 4, 4];
function stVideo({ n = 14, ack = ACK300, klipSay = 12, uzun = false } = {}) {
  return { t: { template: "kart", aspect: "9:16", ad: "Corner Mağaza", kulp: "cornermagaza", vurgu: "" }, aciklama: ack, ses: { acik: false, id: "a" },
    sahneler: Array.from({ length: n }, (_, i) => ({ text: uzun ? (TXT[i % 14] + " ve sonucu ölç, her hafta tekrarla, ekibinle").slice(0, 70) : TXT[i % 14], sub: SUB[i % 14], secs: SURE[i % 14] || 4,
      q: "online shopping checkout on a phone", video: i < klipSay ? klip(i) : null })) };
}
/* ---- sahte DOM (studyo-l14 domOge + firstChild + dinleyici çağırma) ---- */
function domOge(tag, id) {
  const o = {
    tagName: tag.toUpperCase(), id: id || "", hidden: false, children: [], attrs: {}, _t: "", parentNode: null, type: "", dinle: {}, jc: "", href: "",
    classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); } },
    set className(v) { this.classList._s = new Set(String(v).split(/\s+/).filter(Boolean)); }, get className() { return [...this.classList._s].join(" "); },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; }, hasAttribute(k) { return k in this.attrs; }, removeAttribute(k) { delete this.attrs[k]; },
    addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }, tikla() { (this.dinle.click || []).forEach((f) => f()); },
    appendChild(c) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); this.children.push(c); c.parentNode = this; return c; },
    insertBefore(c, ref) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); c.parentNode = this; return c; },
    /* li2ux10: kayitSimge kutunun simgesini böyle arar */
    querySelector(s) { const c = s.slice(1); return this.children.find((x) => x.classList.contains(c) || (x.attrs.class || "").split(" ").includes(c)) || null; },
    removeChild(c) { this.children.splice(this.children.indexOf(c), 1); c.parentNode = null; return c; },
    get nextSibling() { const p = this.parentNode; return p ? p.children[p.children.indexOf(this) + 1] || null : null; },
    get firstChild() { return this.children[0] || null; },
    contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; },
    get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); }, set textContent(v) { this._t = String(v); this.children = []; },
  };
  return o;
}
/* görünen metin: gizli parçalar sayılmaz */
const gorunen = (e) => (e.hidden ? "" : e._t + e.children.map(gorunen).join(""));

const KOD = ["function sonNotKaldir(", "var NS=", "function noktaIkon(", "function sonBas(", "function sonMenu(", "function sonMenuGoster(", "var satirSinif=", "function sonSatir(", "function sonNot(",
  "function kayitNot(", "function kayitNot0(", "function kayitBilgiMetin(", "var SAAT_YON_BIR=", "function saatYon(", "function silinmeAn(", "function kayitBekleniyor(", "function kayitHataMetin(", "var SAYI_EK=", "function sayiEk(", "function kesikMetin(", "function kesikOzet(", "function kayitHataEk(",
  "function uyariSimge(", "function kayitSimge(", "function kayitHataYaz(", "var hasOwn=", "function medyaHata(", "function medyaTamam(", "function kesikAcilis(", "function kayitTekrar(", "function medyaGonder(", "function medyaYerelYaz("];

/* yer: grup (Görsel/LinkedIn/IG/Reels: iki uca yaslı başlık satırı), video (kayıt notu başlık şeridinde), blog (sarmalı satır) */
function sahne({ yer = "grup", en = false, jeton = "tok", ornek = false, cfg = { kind: "carousel", sonVer() {}, taslakId: (ids) => ids[0], kayitPlanla: false }, fetchFn = null } = {}) {
  const kok = domOge("div", "d-sonuc"), ust = domOge("div"), h = domOge("h2", "sonuc-baslik"), yt = domOge("button", "yeni-taslak"), kn = domOge("p", "kayit-not");
  ust.className = "st-sonuc-ust"; ust.jc = yer === "blog" ? "normal" : "space-between"; kn.className = "not not-ok"; kn.hidden = true;
  h.textContent = "Karusel taslağın"; ust.appendChild(h); ust.appendChild(yt);
  kok.appendChild(ust); (yer === "video" ? ust : kok).appendChild(kn);
  const bul = (sec) => { const [a, b] = sec.split(" "); const gez = (x, id) => { for (const c of x.children) { if (c.id === id) return c; const r = gez(c, id); if (r) return r; } return null; };
    const e = gez(kok, a.slice(1)); if (!b) return e; if (!e) return null; const ara = (x) => { for (const c of x.children) { if (c.tagName === b.toUpperCase()) return c; const r = ara(c); if (r) return r; } return null; }; return ara(e); };
  const k = { durum: [], planla: [], avpt: [], hakem: 0, sina: 0, fetch: [], ls: new Map() };
  const belge = { activeElement: null, createElementNS: (ns, t) => domOge(t), createTextNode: (t) => { const n = domOge("#text"); n._t = String(t); return n; } };
  const ctx = {
    d: belge, EN: en, T: (tr, e) => (en ? e : tr), $: bul, String, Number, isFinite, Object, JSON, Array, Date: SahteDate, cfg, D: { plan: "pro" },
    el: (t, c, i) => { const e = domOge(t); if (c) e.className = c; if (i != null) e.textContent = i; return e; },
    getComputedStyle: (u) => ({ justifyContent: u.jc }), window: { ck: { baslat() {} } }, sonTemizle() {},
    koruK: (x, f) => f(), oturumSina() { k.sina++; }, hesapYol: (kayit) => (en ? "/en/hesap/login" : "/hesap/giris") + (kayit ? "#kayit" : "?r=/gorsel"), hakemGizle() { k.hakem++; }, planlaYaz: (id) => k.planla.push(id), avptYaz: (id) => k.avpt.push(id), durum: (m) => k.durum.push(m),
    ORNEK_KIP: ornek, oturumJeton: () => jeton, sonAcik: () => !!(cfg && cfg.sonVer), SON_GUN: 3 * 864e5,
    medyaS: {}, medyaB: {}, medyaT: {}, API: "https://api.example", clearTimeout() {}, setTimeout() { return 1; },
    depo: (a, v) => { if (v == null) k.ls.delete(a); else k.ls.set(a, v); }, localStorage: { setItem: (a, v) => k.ls.set(a, v) },
    fetch: (u, o) => { k.fetch.push({ u, body: o.body, keepalive: o.keepalive }); return fetchFn ? fetchFn(u, o) : Promise.resolve({ ok: true, json: () => Promise.resolve({ ok: true }) }); },
  };
  ctx.window.fetch = ctx.fetch;
  vm.createContext(ctx);
  vm.runInContext(KOD.map((b) => kes(KABUK, b)).join("\n") + "\nthis.f={sonNot:sonNot,sonNotKaldir:sonNotKaldir,kayitNot:kayitNot,silinmeAn:silinmeAn,kayitHataEk:kayitHataEk,medyaGonder:medyaGonder,kayitTekrar:kayitTekrar};", ctx);
  return { f: ctx.f, ctx, kok, ust, h, yt, kn, bul, k, belge };
}
const b0p = (s) => s.bul("#kayit-hata").children[2];
const bekleMikro = async (n = 6) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
const TS = Date.parse("2026-12-26T11:05:00Z"); // İstanbul 26 Aralık 14:05 → silinme 29 Aralık 14:05
/* Testin saati: sahnedeki kod gerçek takvimi değil bunu okur (29 Aralık 14:05'ten sonra da aynı sonuç) */
const SAAT = TS;
class SahteDate extends Date { constructor(...a) { super(...(a.length ? a : [SAAT])); } static now() { return SAAT; } }

test("1) DG-D1 senaryosu (60 sn · 14 sahne · 12 klip · 300 karakter): giden kopya ≤ 7000 bayt, 14 sahne ve bütün alt satırlar duruyor; yalnız poster/user_url düştü; künye user + url ile kalır", () => {
  const c = medyaAlKur(); c.st = stVideo();
  const tam = c.medyaAl(true), kuc = c.medyaAl();
  assert.ok(utf8(JSON.stringify(tam)) > 9000, "tam kopya ≈ 9,2 KB (ölçüm anlamlı): " + utf8(JSON.stringify(tam)));
  assert.ok(utf8(JSON.stringify(kuc)) <= 7000, "küçük kopya MB_HEDEF altında");
  assert.ok(utf8(JSON.stringify({ media: kuc })) <= 8192, "POST gövdesi ≤ 8192");
  assert.equal(kuc.scenes.length, 14, "14 sahne");
  assert.deepEqual(kuc.scenes.map((s) => s.sub), SUB, "bütün alt satırlar aynen");
  assert.deepEqual(kuc.scenes.map((s) => s.text), TXT);
  assert.equal(kuc.kesik, undefined, "alt satır / sahne düşmedi: işaret yok");
  assert.equal(kuc.videos.length, 12);
  for (const [i, v] of kuc.videos.entries()) {
    assert.ok(!("poster" in v) && !("user_url" in v), "poster ve user_url düştü " + i);
    assert.equal(v.user, ADLAR[i], "künye adı kalır"); assert.match(v.url, /^https:\/\/www\.pexels\.com\/video\//, "künye bağlantısı kalır");
    assert.match(v.src, /^https:\/\/videos\.pexels\.com\//); assert.equal(v.w, 1080); assert.equal(v.h, 1920);
  }
  assert.ok(tam.videos.every((v) => v.poster && v.user_url), "bu tarayıcıdaki tam kopyada künye tam");
  assert.ok(ACK300.startsWith(kuc.caption) && kuc.caption.length >= 250, "açıklama alt satırlardan önce kısalır ama yalnız aşan kadar: " + kuc.caption.length);
  assert.doesNotThrow(() => mediaIn(duz(kuc)), "sunucu sözleşmesi aynen");
});

test("1b) küçültme sırası: önce sondaki klipten başa poster, sonra user_url; açıklama ve alt satıra ancak künye bitince dokunulur", () => {
  const a = medyaAlKur(); a.st = stVideo({ n: 12, ack: "" });
  const k = duz(a.medyaAl());
  assert.deepEqual(k.videos.map((v) => !!v.poster), [true, false, false, false, false, false, false, false, false, false, false, false], "poster sondan başa düşer; sığınca durur");
  assert.ok(k.videos.every((v) => v.user_url), "poster yetince user_url'e dokunulmaz");
  const b = medyaAlKur(); b.st = stVideo({ ack: "" });
  const kb = duz(b.medyaAl());
  assert.ok(kb.videos.every((v) => !v.poster), "bütün posterler");
  assert.deepEqual(kb.videos.map((v) => !!v.user_url), [true, true, true, true, true, false, false, false, false, false, false, false], "sonra user_url sondan");
  assert.equal(kb.scenes.filter((s) => s.sub).length, 14);
  // küçültme gerekmiyorsa künye tam (eski davranış)
  const c = medyaAlKur(); c.st = stVideo({ klipSay: 6, ack: "" });
  assert.ok(c.medyaAl().videos.every((v) => v.poster && v.user_url));
  // kaynak sırası: poster → user_url → foto alt → açıklama (ackKes) → alt satır → sahne
  const g = kesP(KURGU, "function medyaAl(tam)"), s = (x) => { const i = g.indexOf(x); assert.ok(i > 0, x); return i };
  assert.ok(s("delete vid[i].poster") < s("delete vid[i].user_url") && s("delete vid[i].user_url") < s("delete f.alt") && s("delete f.alt") < s("ackKes(m)")
    && s("ackKes(m)") < s("sah[i].sub=''") && s("sah[i].sub=''") < s("sah.pop()"));
});

test("2) ackKes: açıklama tam aşan bayt kadar kısalır (emoji ve Türkçe harf fazla kırpılmaz, vekil çift bölünmez, JSON kaçışları doğru sayılır)", () => {
  const c = medyaAlKur(); const boy = (o) => utf8(JSON.stringify(o));
  for (const birim of ["😀", "ğ", "a", "\"", "\n", "\\", "\u0001", "a😀ğ\"\n"]) {
    const m = { pad: "x".repeat(4000), caption: birim.repeat(Math.ceil(5000 / birim.length)) };
    c.ackKes(m);
    assert.ok(boy(m) <= 7000, JSON.stringify(birim));
    const cps = Array.from(birim.repeat(Math.ceil(5000 / birim.length))), n = Array.from(m.caption).length;
    assert.equal(m.caption, cps.slice(0, n).join(""), "baştan kesilmiş önek");
    assert.ok(boy({ pad: m.pad, caption: cps.slice(0, n + 1).join("") }) > 7000, "bir kod noktası daha sığmazdı (en uzun önek): " + JSON.stringify(birim));
    assert.doesNotMatch(m.caption, /[\uD800-\uDBFF]$/, "yarım vekil yok");
  }
  // eski yol (bayt fazlasını karakter olarak kesmek) emojide gerekenden ~4 kat fazla atıyordu; yenisi atılanı bayt kadar tutar
  const m = { pad: "x".repeat(6000), caption: "😀".repeat(400) }, fz = boy(m) - 7000;
  c.ackKes(m);
  assert.ok(Array.from(m.caption).length >= 400 - Math.ceil(fz / 4), "emoji başına 4 bayt");
  const e = { pad: "x".repeat(10), caption: "kısa" }; c.ackKes(e); assert.equal(e.caption, "kısa", "sığıyorsa dokunmaz");
});

test("3) alt satır düşerse m.kesik.sub = küçültmeyle boşalan sahne numaraları; kullanıcının boşalttığı alt satır listede yok; sahne tam; sunucu kabul eder", () => {
  const c = medyaAlKur(); c.st = stVideo({ n: 22 }); c.st.sahneler[20].sub = "";
  const k = duz(c.medyaAl());
  assert.equal(k.scenes.length, 22, "sahne düşmedi");
  assert.ok(utf8(JSON.stringify(k)) <= 7000);
  assert.equal(k.caption, "", "açıklama alt satırlardan önce gider (YOL sırası)");
  assert.ok(Array.isArray(k.kesik.sub) && k.kesik.sub.length > 0 && !("sahne" in k.kesik));
  assert.ok(!k.kesik.sub.includes(21), "zaten boş olan alt satır işaretlenmez");
  for (let i = 0; i < 22; i++) {
    const no = i + 1, liste = k.kesik.sub.includes(no);
    if (liste) assert.equal(k.scenes[i].sub, "", "listedeki boşaldı " + no);
    else if (no !== 21) assert.equal(k.scenes[i].sub, SUB[i % 14], "listede olmayan aynen " + no);
  }
  const ilk = k.kesik.sub[0]; assert.deepEqual(k.kesik.sub, Array.from({ length: 22 - ilk + 1 }, (_, j) => ilk + j).filter((n) => n !== 21), "sondan başa, sıralı");
  assert.doesNotThrow(() => mediaIn(k), "kesik nesnesi sunucu sınırları içinde (derinlik 4, dizi ≤ 40)");
  assert.equal(duz(c.medyaAl(true)).kesik, undefined, "tam kopyada işaret yok");
});

test("4) sahne düşerse m.kesik.sahne = kurgudaki sahne sayısı; atılan sahnelerin numarası alt satır listesinden çıkar; ≤ 7000 bayt; sunucu kabul eder", () => {
  const c = medyaAlKur(); c.st = stVideo({ n: 30, uzun: true });
  const k = duz(c.medyaAl());
  assert.ok(k.scenes.length < 30 && k.scenes.length > 1, "sondaki sahneler en son düştü: " + k.scenes.length);
  assert.equal(k.kesik.sahne, 30);
  assert.ok(k.kesik.sub.every((n) => n >= 1 && n <= k.scenes.length));
  assert.ok(utf8(JSON.stringify(k)) <= 7000 && utf8(JSON.stringify({ media: k })) <= 8192);
  assert.ok(k.videos.every((v) => k.scenes.some((s) => s.video === v.k)), "artık kullanılmayan klip de düşer");
  assert.doesNotThrow(() => mediaIn(k));
  // bütün alt satırlar zaten boşsa sahne atımı yalnız sahne işareti yazar
  const b = medyaAlKur(); b.st = stVideo({ n: 30, uzun: true }); b.st.sahneler.forEach((s) => { s.sub = ""; s.text = s.text.padEnd(70, "x") }); b.st.sahneler.forEach((s, i) => { s.q = "q".repeat(60) + i });
  const kb = duz(b.medyaAl());
  if (kb.scenes.length < 30) assert.deepEqual(kb.kesik, { sahne: 30 });
});

test("5) Görsel karusel (≤ 10 slayt) kaydı aynı: işaret yok, slaytlar ve alt satırlar tam; küçültme gerekmiyorsa iki kopya eş", () => {
  const px = (n) => ({ id: 3000000 + n, src: `https://images.pexels.com/photos/${3000000 + n}/pexels-photo-${3000000 + n}.jpeg?auto=compress&cs=tinysrgb&h=650&w=940`, w: 600, h: 800,
    alt: "Ödeme sayfasında güven rozetleri gösteren bir dizüstü ekranı " + n, photographer: "Ayşe Demir", photographer_url: "https://www.pexels.com/@kisi" + n, url: `https://www.pexels.com/photo/${3000000 + n}/` });
  const kar = (n, ack) => ({ t: { template: "kart", aspect: "4:5", ad: "Corner Mağaza", kulp: "cornermagaza", vurgu: "" }, aciklama: ack,
    sahneler: Array.from({ length: n }, (_, i) => ({ text: `Sepet terkini *${i + 1}. adımda* azalt`, sub: "Her ek form alanı yeni bir vazgeçme noktası " + i, secs: 0, gorsel: px(i) })) });
  const c = medyaAlKur({ vid: false }); c.st = kar(10, "Kısa açıklama #eticaret");
  const t = duz(c.medyaAl(true)); delete t.tam;
  assert.equal(JSON.stringify(c.medyaAl()), JSON.stringify(t), "10 slayt sığıyor: kopya tam kopyayla aynı");
  c.st = kar(10, "Uzun açıklama. ".repeat(160).slice(0, 2200));
  const k = duz(c.medyaAl());
  assert.equal(k.scenes.length, 10); assert.ok(k.scenes.every((s, i) => s.sub === "Her ek form alanı yeni bir vazgeçme noktası " + i));
  assert.equal(k.kesik, undefined); assert.equal(k.videos, undefined);
  assert.ok(utf8(JSON.stringify(k)) <= 7000);
});

/* ---------- studyo-medya.js taslakCevir ---------- */
function medyaCfg(mod = "video") {
  let cfg = null;
  const kok = { getAttribute: (k) => (k === "data-mod" ? mod : null), dispatchEvent: () => true };
  const Studyo = { T: (tr) => tr, $: (s) => (s === "#studyo-medya" ? kok : null), el: () => ({}), dil: () => "tr", depo: () => null, kaydet: (c) => { cfg = c; }, kopyala() {}, toast() {}, olay() {} };
  const ctx = { window: { Studyo }, document: { addEventListener() {} }, JSON, Number, String, Array, Math, Object };
  vm.createContext(ctx); vm.runInContext(MEDYA, ctx);
  return cfg;
}
const GOV = { scenes: TXT.map((t, i) => ({ text: t, sub: SUB[i], secs: SURE[i] })), caption: ACK300 };
const satirV = (media, o = {}) => ({ id: 555, platform: "video", created_at: "2026-12-26 09:00:00", topic: "Sepet terki", body: draftBody(GOV), meta: { kind: "video", length: 60, media }, ...o });
const medyaSahne = (n, bos = []) => TXT.slice(0, n).map((t, i) => ({ text: t, sub: bos.includes(i + 1) ? "" : SUB[i], secs: SURE[i] }));

test("6) taslakCevir: kesik kayıtta sahne sayısı gövdeyle aynı; listedeki alt satırlar gövdeden gelir; kullanıcının boşalttığı (listede olmayan) boş kalır; süre 60 sn'ye tamamlanır", () => {
  const cfg = medyaCfg();
  // kopya: 12 sahne kaldı (13 ve 14 düştü); 9 ve 10'un alt satırı küçültmede boşaldı; 4'ü kullanıcı boşalttı
  const md = { template: "kart", aspect: "9:16", caption: "", scenes: medyaSahne(12, [4, 9, 10]), kesik: { sub: [9, 10], sahne: 14 } };
  const t = cfg.taslakCevir(satirV(md));
  assert.equal(t.scenes.length, 14, "gövdeyle aynı sahne sayısı");
  assert.equal(t.scenes[8].sub, SUB[8]); assert.equal(t.scenes[9].sub, SUB[9]);
  assert.equal(t.scenes[3].sub, "", "kullanıcının boşalttığı alt satır geri gelmez");
  assert.deepEqual(t.scenes.slice(12).map((s) => [s.text, s.sub]), [[TXT[12], SUB[12]], [TXT[13], SUB[13]]], "düşen sahneler gövdeden");
  assert.deepEqual(t.scenes.slice(0, 12).map((s) => s.secs), SURE.slice(0, 12), "kayıttaki süreler aynen");
  const top = t.scenes.reduce((a, s) => a + s.secs, 0);
  assert.equal(top, 60, "gelen sahnelere seçilen sürenin kalanı");
  assert.ok(t.scenes.every((s) => s.secs >= 0.5 && Number.isInteger(s.secs * 2)));
  assert.equal(t.caption, ACK300, "açıklama gövdeden (eski yol)");
});

test("6b) taslakCevir: işaretsiz kayıt aynen (eski davranış: boş alt satır gövdeden gelmez, sahne eklenmez); bozuk işaret yok sayılır", () => {
  const cfg = medyaCfg();
  const md = { scenes: medyaSahne(12, [4, 9]) };
  const t = cfg.taslakCevir(satirV(md));
  assert.equal(t.scenes.length, 12); assert.equal(t.scenes[8].sub, ""); assert.equal(t.scenes[3].sub, "");
  for (const ks of [null, "1", [9], { sub: "9" }, { sahne: "x" }, { sahne: 99 }, { sub: [0, -1, 2.5, 99, "9"] }]) {
    const u = cfg.taslakCevir(satirV({ scenes: medyaSahne(12, [9]), kesik: ks }));
    assert.equal(u.scenes.length, 12, JSON.stringify(ks)); assert.equal(u.scenes[8].sub, "", JSON.stringify(ks));
  }
  // medyasız satır gövdeden (eski yol)
  const g = cfg.taslakCevir(satirV(null));
  assert.equal(g.scenes.length, 14); assert.equal(g.scenes.reduce((a, s) => a + s.secs, 0), 60);
});

test("6c) taslakCevir (inceleme #1): konuma güvenilmez; alt satır yalnız sahne metni gövdedekiyle birebir aynıysa gelir, sondan düşen sahne yalnız gövde aynı sıradaysa", () => {
  const cfg = medyaCfg();
  const sub = (t) => t.scenes.map((x) => x.sub);
  // ortadan silme: kullanıcı 2. sahneyi sildi (13), küçültme sonuncuyu attı ve 12'nin (gövdede 13) alt satırını boşalttı
  let sc = medyaSahne(14).filter((_, i) => i !== 1).slice(0, 12); sc[11].sub = "";
  let t = cfg.taslakCevir(satirV({ scenes: sc, kesik: { sub: [12], sahne: 13 } }));
  assert.equal(t.scenes[11].sub, SUB[12], "12. sahnenin alt satırı metni aynı olan gövde sahnesinden (13.)");
  assert.equal(t.scenes[0].sub, SUB[0], "ilk sahneye silinen sahnenin alt satırı gelmez");
  assert.equal(t.scenes.length, 12, "kaynak gövdeyle aynı sırada değil (bir sahne silinmiş): düşen sahne eklenmez");
  assert.equal(t.scenes[1].text, TXT[2], "silinen sahne geri gelmez");
  // sona 2 sahne eklendi (16), 3–16'nın alt satırları küçültmede boşaldı
  sc = [...medyaSahne(14), { text: "Yeni A", sub: "", secs: 3 }, { text: "Yeni B", sub: "", secs: 3 }].map((x, i) => (i >= 2 ? { ...x, sub: "" } : x));
  t = cfg.taslakCevir(satirV({ scenes: sc, kesik: { sub: Array.from({ length: 14 }, (_, j) => j + 3) } }));
  assert.deepEqual(sub(t).slice(0, 14), SUB, "gövdeyle eşleşen 14 sahnenin alt satırı kendi sahnesinden");
  assert.deepEqual(sub(t).slice(14), ["", ""], "kullanıcının eklediği sahnelere gövde satırı yazılmaz");
  // sona 2 sahne eklendi, ikisi de küçültmede düştü ve 14 sahnenin alt satırları boşaldı: gövde sahneleri tekrar olarak eklenmez
  sc = medyaSahne(14, Array.from({ length: 14 }, (_, j) => j + 1));
  t = cfg.taslakCevir(satirV({ scenes: sc, kesik: { sub: Array.from({ length: 14 }, (_, j) => j + 1), sahne: 16 } }));
  assert.equal(t.scenes.length, 14, "kurgu 16 sahneydi ama gövde 14: eksik sahne bilinmiyor, tekrar yok");
  assert.deepEqual(sub(t), SUB);
  // yer değiştirme: 3 ile 5 yer değiştirdi, ikisinin alt satırı boşaldı
  sc = medyaSahne(14); [sc[2], sc[4]] = [sc[4], sc[2]]; sc[2].sub = ""; sc[4].sub = "";
  t = cfg.taslakCevir(satirV({ scenes: sc, kesik: { sub: [3, 5] } }));
  assert.equal(t.scenes[2].sub, SUB[4]); assert.equal(t.scenes[4].sub, SUB[2]);
  // metni düzenlenmiş sahne eşleşmez: boş kalır; boşluk farkı (kurgu satır kırabilir) eşleşmeye engel değil
  sc = medyaSahne(14, [9, 10]); sc[8].text = "Kendi yazdığım sahne"; sc[9].text = TXT[9].replace(" ", "\n ");
  t = cfg.taslakCevir(satirV({ scenes: sc, kesik: { sub: [9, 10] } }));
  assert.equal(t.scenes[8].sub, "", "düzenlenmiş metin"); assert.equal(t.scenes[9].sub, SUB[9], "boşluklar tek sayılır");
});

test("6c-2) kesikTamamla: aynı metinli sahneler — konum tutarsa o, alt satırları aynıysa ilki, farklıysa ve konum tutmuyorsa boş; iki dosya eş", () => {
  const k = kurguKesik(), d = medyaKesik();
  const kay = [{ text: "Aynı", sub: "bir" }, { text: "Başka", sub: "iki" }, { text: "Aynı", sub: "üç" }];
  for (const f of [(sc, ks) => k.kesikTamamla(sc, kay, ks, 30), (sc, ks) => d.kesikTamamla(sc, kay, ks)]) {
    let sc = [{ text: "Aynı", sub: "" }, { text: "Başka", sub: "iki" }, { text: "Aynı", sub: "" }];
    f(sc, { sub: [1, 3] }); assert.deepEqual(sc.map((x) => x.sub), ["bir", "iki", "üç"], "konum tutuyor");
    sc = [{ text: "Başka", sub: "iki" }, { text: "Aynı", sub: "" }];
    f(sc, { sub: [2] }); assert.equal(sc[1].sub, "", "iki aday, alt satırları farklı, konum tutmuyor: boş");
    sc = [{ text: "", sub: "" }]; assert.equal(f(sc, { sub: [1] }), false, "metinsiz sahne eşleşmez");
  }
  const kay2 = [{ text: "Aynı", sub: "bir" }, { text: "Başka", sub: "iki" }, { text: "Aynı", sub: "bir" }];
  for (const f of [(sc, ks) => k.kesikTamamla(sc, kay2, ks, 30), (sc, ks) => d.kesikTamamla(sc, kay2, ks)]) {
    const sc = [{ text: "Başka", sub: "iki" }, { text: "Aynı", sub: "" }];
    f(sc, { sub: [2] }); assert.equal(sc[1].sub, "bir", "adayların alt satırı aynı: o");
  }
});

test("6d) Görsel ?taslak= açılışı aynı: karusel kaydı (işaretsiz) kayıttaki slaytlarla açılır, gövde birleşmez", () => {
  const cfg = medyaCfg("gorsel");
  const D = { scenes: [{ text: "Bir", sub: "alt bir", secs: 0 }, { text: "İki", sub: "alt iki", secs: 0 }, { text: "Üç", sub: "", secs: 0 }], caption: "Açıklama" };
  const x = { id: 9, platform: "video", body: draftBody(D), meta: { kind: "carousel", length: 7, media: { scenes: [{ text: "Medya 1", sub: "", secs: 0 }, { text: "Medya 2", sub: "m2", secs: 0 }] } } };
  const t = cfg.taslakCevir(x);
  assert.deepEqual(duz(t.scenes), [{ text: "Medya 1", sub: "", secs: 0 }, { text: "Medya 2", sub: "m2", secs: 0 }]);
  assert.equal(cfg.taslakCevir({ ...x, meta: { kind: "carousel", length: 7 } }).scenes.length, 3);
});

/* ---------- studyo-kurgu.js sonVer: kaynak taslaktan tamamlama ---------- */
function kurguKesik() {
  const c = { qOk: (q) => (typeof q === "string" && q ? q : ""), Number, String, Array, Math };
  vm.createContext(c); vm.runInContext(kesP(KURGU, "function kesikTamamla(sc,kay,ks,max)"), c);
  return c;
}
function medyaKesik() {
  const c = { Number, String, Array, Math };
  vm.createContext(c); vm.runInContext(kesP(MEDYA, "function kesikTamamla(sc,kay,ks)"), c);
  return c;
}
test("7) sonVer: kesik kayıtta taslağın sahneleri tamamlar (iki dosyadaki kural eş); işaretsiz kayıtta dokunmaz; kabuk akışı tek yerde", () => {
  const SV = KURGU.slice(KURGU.indexOf("function sonVer(m)"), KURGU.indexOf("\nfunction yerelSahne(a)"));
  assert.match(SV, /if\(m\.kesik\)kesikTamamla\(dr\.scenes,t0\.scenes,m\.kesik,MAXS\)\}/, "yalnız işaret varken, kaynak t0 (taslakCevir ya da üretilen taslak)");
  assert.match(SV, /var dr=\{\};var t0=sonDet\.draft\|\|\{\};/);
  const k = kurguKesik(), d = medyaKesik();
  const durumlar = [
    [medyaSahne(12, [4, 9, 10]), { sub: [9, 10], sahne: 14 }],
    [medyaSahne(14, [4, 13]), { sub: [13] }],
    [medyaSahne(10), { sahne: 14 }],
    [medyaSahne(12, [9]), null],
    [medyaSahne(12, [9]), { sub: [9], sahne: 40 }],
  ];
  const kay = TXT.map((t, i) => ({ text: t, sub: SUB[i], secs: SURE[i], q: "sepet" }));
  for (const [sc, ks] of durumlar) {
    const a = duz(sc), b = duz(sc);
    const ra = k.kesikTamamla(a, kay, ks, 30), rb = d.kesikTamamla(b, kay.map(({ text, sub, secs }) => ({ text, sub, secs })), ks);
    assert.equal(ra, rb, JSON.stringify(ks));
    assert.deepEqual(a.map(({ text, sub }) => [text, sub]), b.map(({ text, sub }) => [text, sub]), "iki kural eş " + JSON.stringify(ks));
  }
  const a = duz(medyaSahne(12, [4, 9])); k.kesikTamamla(a, kay, { sub: [9], sahne: 14 }, 30);
  assert.equal(a.length, 14); assert.equal(a[8].sub, SUB[8]); assert.equal(a[3].sub, ""); assert.equal(a[13].q, "sepet", "kurguda arama sorgusu da gelir");
  assert.equal(a[12].secs, SURE[12], "kaynak taslağın süresi");
  const m = duz(medyaSahne(12)); assert.equal(k.kesikTamamla(m, kay, { sahne: 14 }, 12), false, "MAXS üstü sahne sayısı yok sayılır");
});

/* ---------- kabuk: kayıt satırı ---------- */
const CFG_V = { kind: "video", sonVer() {}, taslakId: (ids) => ids[0], kayitPlanla: false };
test("8) kabuk metni: TR sayı eki okunuştan; Video 'sahne', Görsel 'slayt'; EN eşi; sahne düştüyse alt satır kaybı da söylenir (inceleme #2); yalın dil (#8); açılış notu (#6)", () => {
  const s = sahne({ cfg: CFG_V });
  const EK = { 1: "i", 2: "si", 3: "ü", 4: "ü", 5: "i", 6: "sı", 7: "si", 8: "i", 9: "u", 10: "u", 11: "i", 12: "si", 13: "ü", 14: "ü", 16: "sı", 19: "u", 20: "si", 21: "i", 26: "sı", 29: "u", 30: "u" };
  for (const [n, e] of Object.entries(EK)) assert.equal(s.ctx.sayiEk(Number(n)), e, n);
  const m = (h) => s.ctx.kesikMetin(h);
  assert.equal(m({ n0: 14, n1: 13, sub: 0 }), "Geçmiş’e 14 sahneden 13’ü sığdı; tam hâli yalnız bu tarayıcıda duruyor.", "yalnız sahne (kalanların alt satırı zaten boştu)");
  assert.equal(m({ n0: 14, n1: 12, sub: 3 }), "Geçmiş’e 14 sahneden 12’si sığdı, alt satırları sığmadı; tam hâli yalnız bu tarayıcıda duruyor.", "iki kayıp birlikte");
  assert.equal(m({ n0: 22, n1: 22, sub: 13 }), "Geçmiş’e 13 sahnenin alt satırı sığmadı; tam hâli yalnız bu tarayıcıda duruyor.");
  assert.equal(m({ n0: 14, n1: 12, sub: 3, acilis: true }), "Bu taslak Geçmiş’e eksik kaydedilmişti: 14 sahneden 12’si sığmıştı, alt satırları sığmamıştı. Bulabildiğimiz eksikleri AI’ın ilk yazdığı metinle doldurduk; bir göz at.");
  assert.equal(m({ n0: 22, n1: 22, sub: 13, acilis: true }), "Bu taslak Geçmiş’e eksik kaydedilmişti: 13 sahnenin alt satırı sığmamıştı. Bulabildiğimiz eksikleri AI’ın ilk yazdığı metinle doldurduk; bir göz at.");
  assert.equal(m({ n0: 14, n1: 13, sub: 0, acilis: true }), "Bu taslak Geçmiş’e eksik kaydedilmişti: 14 sahneden 13’ü sığmıştı. Bulabildiğimiz eksikleri AI’ın ilk yazdığı metinle doldurduk; bir göz at.");
  const g = sahne();
  assert.equal(g.ctx.kesikMetin({ n0: 11, n1: 10, sub: 0 }), "Geçmiş’e 11 slayttan 10’u sığdı; tam hâli yalnız bu tarayıcıda duruyor.");
  assert.equal(g.ctx.kesikMetin({ n0: 11, n1: 11, sub: 2 }), "Geçmiş’e 2 slaytın alt satırı sığmadı; tam hâli yalnız bu tarayıcıda duruyor.");
  const e = sahne({ en: true, cfg: CFG_V }), me = (h) => e.ctx.kesikMetin(h);
  assert.equal(me({ n0: 14, n1: 13, sub: 0 }), "Only 13 of 14 scenes fit in History; the full version is only in this browser.");
  assert.equal(me({ n0: 14, n1: 12, sub: 4 }), "Only 12 of 14 scenes fit in History, without their sub lines; the full version is only in this browser.");
  assert.equal(me({ n0: 14, n1: 14, sub: 1 }), "The sub line of 1 scene didn’t fit in History; the full version is only in this browser.");
  assert.equal(me({ n0: 14, n1: 14, sub: 5 }), "The sub lines of 5 scenes didn’t fit in History; the full version is only in this browser.");
  assert.equal(me({ n0: 14, n1: 14, sub: 5, acilis: true }), "This draft was saved to History incomplete: the sub lines of 5 scenes didn’t fit. We filled the gaps we could with the AI’s first version; take a look.");
  assert.equal(me({ n0: 14, n1: 12, sub: 4, acilis: true }), "This draft was saved to History incomplete: only 12 of 14 scenes fit, without their sub lines. We filled the gaps we could with the AI’s first version; take a look.");
  assert.equal(sahne({ en: true }).ctx.kesikMetin({ n0: 11, n1: 10, sub: 0 }), "Only 10 of 11 slides fit in History; the full version is only in this browser.");
  // özet: işaretsiz, bozuk ya da etkisiz işaret → null
  const oz = (m) => duz(s.ctx.kesikOzet(m));
  assert.equal(oz({ scenes: [1, 2] }), null); assert.equal(oz({ scenes: [1], kesik: [] }), null); assert.equal(oz({ scenes: [1, 2], kesik: { sahne: 2 } }), null);
  assert.equal(oz(null), null); assert.equal(oz({ kesik: { sahne: 9 } }), null);
  assert.deepEqual(oz({ scenes: [1, 2, 3], kesik: { sahne: 5, sub: [2, 3] } }), { n0: 5, n1: 3, sub: 2 });
  assert.deepEqual(oz({ scenes: [1, 2, 3], kesik: { sub: [3] } }), { n0: 3, n1: 3, sub: 1 });
});

const K13 = "Geçmiş’e 14 sahneden 13’ü sığdı, alt satırları sığmadı; tam hâli yalnız bu tarayıcıda duruyor.";
test("9) kayıt satırı: kopya eksikse bilgi parçası görünür kalır (inceleme #3), uyarı onun ardından ck-uyari__metin; ck-uyari--uyari; duyuru yalnız geçişte ve sahne sayısı değişince (#4); tam sığan kayıt sessizce geri getirir", async () => {
  for (const yer of ["grup", "video"]) {
    const s = sahne({ yer, cfg: CFG_V });
    s.f.kayitNot({ drafts: [{}], draft_ids: [555] }, false, TS); s.f.sonNot("bugün");
    s.ctx.medyaB["555"] = { scenes: Array(13).fill({}), kesik: { sahne: 14, sub: [10, 11] } };
    s.f.medyaGonder("555", false); await bekleMikro();
    const p = s.bul("#son-not"), kb = s.bul("#kayit-bilgi");
    assert.equal(p.className, "son-not ck-uyari ck-uyari--uyari", yer);
    assert.equal(gorunen(s.bul("#kayit-hata")), K13, "uyarıda eylem yok");
    assert.equal(s.bul("#kayit-hata").className, "ck-uyari__metin");
    assert.equal(p.children.indexOf(s.bul("#kayit-hata")), p.children.indexOf(kb) + 1, "uyarı bilgi parçasının ardından");
    assert.equal(kb.hidden, false, "kayıt bilgisi görünür"); assert.equal(s.bul("#son-not-m"), null, "byux10: yazılma günü bilgi parçasında");
    assert.match(gorunen(kb), /^Bugün yazıldı\u00a0· Geçmiş’te 29 Aralık 14:05’e kadar duruyor\u00a0· Geçmişi aç/);
    assert.equal(s.bul("#kayit-tekrar"), null, "kayıt geçti: Yeniden dene yok");
    assert.deepEqual(s.k.durum, [K13]);
    assert.equal(s.k.ls.has("studyo-medya-555"), false, "kayıt başarılı: yerel yedek silinir");
    const kh = s.bul("#kayit-hata");
    s.ctx.medyaB["555"] = { scenes: Array(13).fill({ x: 1 }), kesik: { sahne: 14, sub: [12] } }; s.f.medyaGonder("555", false); await bekleMikro();
    assert.equal(s.bul("#kayit-hata"), kh, "aynı metin: yeniden çizilmez"); assert.equal(s.k.durum.length, 1, "ve duyurulmaz");
    s.ctx.medyaB["555"] = { scenes: Array(14).fill({}), kesik: { sub: [13, 14] } }; s.f.medyaGonder("555", false); await bekleMikro();
    assert.equal(s.k.durum.at(-1), "Geçmiş’e 2 sahnenin alt satırı sığmadı; tam hâli yalnız bu tarayıcıda duruyor.", "kalan sahne sayısı değişti: duyurulur"); assert.equal(s.k.durum.length, 2);
    s.ctx.medyaB["555"] = { scenes: Array(14).fill({}), kesik: { sub: [12, 13, 14] } }; s.f.medyaGonder("555", false); await bekleMikro();
    assert.equal(gorunen(s.bul("#kayit-hata")), "Geçmiş’e 3 sahnenin alt satırı sığmadı; tam hâli yalnız bu tarayıcıda duruyor.", "alt satır sayısı sessizce güncellenir");
    assert.equal(s.k.durum.length, 2, "yazdıkça değişen alt satır sayısı yeniden okunmaz");
    s.ctx.medyaB["555"] = { scenes: Array(14).fill({}) }; s.f.medyaGonder("555", false); await bekleMikro();
    assert.equal(s.bul("#kayit-hata"), null, "tam sığdı: satır geri"); assert.equal(kb.hidden, false);
    assert.equal(s.bul("#son-not").className, yer === "video" ? "not son-not" : "ck-meta son-not");
    assert.equal(s.k.durum.length, 2, "geri dönüş sessiz");
  }
});

test("9b) kayıt satırı: medya hatasından sonra eksik kopya kaydı uyarıyı değiştirir (odak bilgi parçasının bağlantısına); başka taslak kaydı satırı değiştirmez; eksik kopyadan sonraki hata hatayı gösterir", async () => {
  let cevap = () => Promise.reject(new Error("ag"));
  const s = sahne({ cfg: CFG_V, fetchFn: (u, o) => cevap(u, o) });
  s.f.kayitNot({ drafts: [{}], draft_ids: [555] }, false, TS);
  s.ctx.medyaB["555"] = { scenes: [{}] }; s.f.medyaGonder("555", false); await bekleMikro();
  assert.equal(s.ctx.D.kayitHata.tur, "medya"); assert.equal(s.bul("#kayit-bilgi").hidden, true, "hata: bilgi parçası gizli (eski kalıp)");
  s.belge.activeElement = s.bul("#kayit-tekrar");
  let odak = null; s.ctx.window.ckOdak = { odakVer: (l) => { odak = l.find(Boolean); } };
  cevap = () => Promise.resolve({ ok: true, json: () => Promise.resolve({ ok: true }) });
  s.ctx.medyaB["555"] = { scenes: [{}, {}], kesik: { sahne: 3 } }; s.bul("#kayit-tekrar").tikla(); await bekleMikro();
  assert.equal(s.ctx.D.kayitHata.tur, "kesik");
  assert.equal(gorunen(s.bul("#kayit-hata")), "Geçmiş’e 3 sahneden 2’si sığdı; tam hâli yalnız bu tarayıcıda duruyor.");
  assert.equal(s.bul("#kayit-bilgi").hidden, false);
  assert.equal(odak, s.bul("#kayit-bilgi a"), "Yeniden dene kayboldu: odak bilgi parçasının Geçmişi aç bağlantısına");
  assert.equal(s.bul("#kayit-bilgi a").href, "/hesap/gecmis");
  cevap = () => Promise.resolve({ ok: false, status: 503, json: () => Promise.resolve({}) });
  s.ctx.medyaB["555"] = { scenes: [{}] }; s.f.medyaGonder("555", false); await bekleMikro();
  assert.equal(s.ctx.D.kayitHata.tur, "medya", "hata kesik uyarısının önüne geçer"); assert.ok(s.bul("#kayit-tekrar"));
  assert.equal(s.bul("#kayit-hata").className, "ck-uyari__govde"); assert.equal(s.bul("#kayit-bilgi").hidden, true);
  const b = sahne({ cfg: CFG_V });
  b.f.kayitNot({ drafts: [{}], draft_ids: [555] }, false, TS);
  b.ctx.medyaB["777"] = { scenes: [{}], kesik: { sahne: 2 } }; b.f.medyaGonder("777", false); await bekleMikro();
  assert.equal(b.ctx.D.kayitHata, null, "satırda olmayan taslak");
  // yeni kayıt satırı (yeni üretim) uyarıyı sıfırlar
  b.ctx.medyaB["555"] = { scenes: [{}], kesik: { sahne: 2 } }; b.f.medyaGonder("555", false); await bekleMikro();
  assert.equal(b.ctx.D.kayitHata.tur, "kesik");
  b.f.kayitNot({ drafts: [{}], draft_ids: [556] }, false, TS);
  assert.equal(b.ctx.D.kayitHata, null); assert.equal(b.bul("#kayit-hata"), null);
});

test("9c) açılış (inceleme #6): eksik kopya Geçmiş'ten açılınca satır söyler; aynı sayılarla gelen eksik kayıt notu değiştirmez; tam sığan kayıt notu kaldırmaz; işaretsiz açılışta not yok", async () => {
  const s = sahne({ cfg: CFG_V });
  s.f.kayitNot({ drafts: [{}], draft_ids: [555] }, false, TS);
  const ac = s.ctx.kesikAcilis({ scenes: Array(14).fill({}), kesik: { sub: [9, 10, 11] } });
  const AC = "Bu taslak Geçmiş’e eksik kaydedilmişti: 3 sahnenin alt satırı sığmamıştı. Bulabildiğimiz eksikleri AI’ın ilk yazdığı metinle doldurduk; bir göz at.";
  assert.equal(ac, AC, "duyuru metni sonUygula'ya döner"); s.f.sonNot("bugün");
  assert.equal(gorunen(s.bul("#kayit-hata")), AC); assert.equal(s.bul("#kayit-bilgi").hidden, false);
  assert.equal(s.bul("#son-not-m"), null, "byux10: yazılma günü bilgi parçasında");
  assert.match(gorunen(s.bul("#kayit-bilgi")), /^Bugün yazıldı\u00a0· /, "sonNot eksik kopya uyarısında satırı gizlemez");
  assert.equal(s.bul("#son-not").className, "son-not ck-uyari ck-uyari--uyari");
  s.ctx.medyaB["555"] = { scenes: Array(14).fill({}), kesik: { sub: [9, 10, 11] } }; s.f.medyaGonder("555", false); await bekleMikro();
  assert.equal(gorunen(s.bul("#kayit-hata")), AC, "aynı sayılar: açılış notu kalır"); assert.equal(s.k.durum.length, 0);
  s.ctx.medyaB["555"] = { scenes: Array(14).fill({}) }; s.f.medyaGonder("555", false); await bekleMikro();
  assert.equal(gorunen(s.bul("#kayit-hata")), AC, "tam kayıt açılan kopyayı anlatan notu kaldırmaz");
  s.ctx.medyaB["555"] = { scenes: Array(14).fill({}), kesik: { sub: [11] } }; s.f.medyaGonder("555", false); await bekleMikro();
  assert.equal(gorunen(s.bul("#kayit-hata")), "Geçmiş’e 1 sahnenin alt satırı sığmadı; tam hâli yalnız bu tarayıcıda duruyor.", "yeni eksik kayıt açılış notunun yerine");
  assert.equal(s.k.durum.length, 0, "kalan sahne sayısı aynı: sessiz");
  const b = sahne({ cfg: CFG_V });
  b.f.kayitNot({ drafts: [{}], draft_ids: [555] }, false, TS);
  assert.equal(b.ctx.kesikAcilis({ scenes: Array(14).fill({}), tam: 1 }), ""); assert.equal(b.ctx.kesikAcilis(null), ""); assert.equal(b.bul("#kayit-hata"), null);
  const c = sahne({ cfg: CFG_V }); c.f.kayitNot({ drafts: [{}] }, false, TS);
  assert.equal(c.ctx.kesikAcilis({ scenes: [{}], kesik: { sahne: 3 } }), "", "kayıt satırı yok");
  assert.match(KABUK, /var ke=kesikAcilis\(k\.media\);if\(ke\)ek=\(typeof ek==='string'&&ek\?ek\+' ':''\)\+ke;/, "geri getirildi duyurusuna eklenir (gkux15 B3 ek yolu)");
});

test("10) kaynak: medyaGonder başarıda kaydı medyaTamam'a verir; yeni bloklarda satır içi stil / HTML dizesi yok; sunucu sınırları aynen; açıklama ipucu (gkux15) yerinde", () => {
  assert.match(kes(KABUK, "function medyaGonder("), /medyaYerelYaz\(id,null\);medyaTamam\(id,no,m\)\}/);
  const blok = [kes(KABUK, "var SAYI_EK="), kes(KABUK, "function sayiEk("), kes(KABUK, "function kesikMetin("), kes(KABUK, "function kesikOzet("), kes(KABUK, "function medyaTamam("), kes(KABUK, "function kesikAcilis("),
    kesP(KURGU, "function ackKes(m)"), kesP(KURGU, "function kesikTamamla(sc,kay,ks,max)"), kesP(MEDYA, "function kesikTamamla(sc,kay,ks)"), kesP(MEDYA, "function sureDoldur(sc,len)")].join("\n");
  assert.ok(!/\.style\b|innerHTML|insertAdjacentHTML|cssText|['"]<[a-z]/.test(blok));
  assert.match(PLATFORM, /const MEDIA_BYTES = 8192, MEDIA_PHOTOS = 12, MEDIA_VIDEOS = 12, MEDIA_SCENES = 30;/);
  assert.match(KURGU, /MB_HEDEF=7000,MEDYA_STR=2200;/);
  assert.match(kesP(KURGU, "function kayitYap()"), /var m=medyaAl\(\);if\(!m\)return;ackSinir\(m,false\);/, "açıklama ipucu kayıtta yenilenir");
  assert.match(KURGU, /T\('Geçmiş’e açıklamanın ilk '\+n\+' karakteri kaydedilir; bu tarayıcıda tamamı durur\.'/);
  // Safari: lookbehind yok
  for (const x of [KURGU, MEDYA, KABUK]) assert.doesNotMatch(x, /\(\?<[=!]/);
});

test("11) ?v: studyo-kabuk.js f55 (tüm sayfalar), studyo-kurgu.js f52 ve studyo-medya.js ap23 (Video + Görsel, TR + EN); eski yok", () => {
  const V = { "studyo-kabuk.js": ["f82", "f81", "f80", "f79", "f78", "f77", "f76", "f75", "f74", "f73", "f72", "f71", "f70", "f69", "f68", "f67", "f66", "f65", "f64", "f63", "f62", "f61", "f60", "f59", "f58", "f57", "f56", "f55", "f54", "f53", "f52"], "studyo-kurgu.js": ["f108", "f107", "f106", "f105", "f104", "f103", "f102", "f101", "f100", "f99", "f96", "f95", "f94", "f93", "f92", "f91", "f90", "f89", "f88", "f87", "f86", "f85", "f84", "f83", "f82", "f81", "f80", "f79", "f78", "f77", "f76", "f75", "f74", "f73", "f72", "f71", "f70", "f69", "f68", "f67", "f66", "f65", "f64", "f63", "f60", "f59", "f58", "f57", "f56", "f55", "f54", "f53", "f52", "f51", "f50", "f49"], "studyo-medya.js": ["ap29", "ap28", "ap27", "ap26", "ap25", "ap24", "ap23", "ap22", "ap21", "ap20"] };
  const htm = []; const gez = (u) => { for (const a of readdirSync(u)) { const p = new URL(a, u); if (statSync(p).isDirectory()) { if (!/^(kit|assets|w)$/.test(a)) gez(new URL(a + "/", u)); } else if (a.endsWith(".html")) htm.push(p); } };
  gez(S);
  const say = {};
  for (const p of htm) { const h = readFileSync(p, "utf8");
    for (const [f, [yeni, ...eski]] of Object.entries(V)) { if (!h.includes(f + "?v=")) continue; say[f] = (say[f] || 0) + 1;
      assert.ok(h.includes(f + "?v=" + yeni + '"'), p.pathname + " " + f); for (const e of eski) assert.ok(!h.includes(f + "?v=" + e + '"'), p.pathname + " eski " + f + " " + e); } }
  assert.ok(say["studyo-kabuk.js"] >= 20, "kabuk sayfaları: " + say["studyo-kabuk.js"]);
  assert.equal(say["studyo-kurgu.js"], 4); assert.equal(say["studyo-medya.js"], 4);
  for (const f of ["video.html", "en/video.html", "gorsel.html", "en/visual.html"]) { const h = oku(f);
    assert.ok(h.includes("studyo-kurgu.js?v=f108") && h.includes("studyo-medya.js?v=ap29") && h.includes("studyo-kabuk.js?v=f82"), f); }
});
