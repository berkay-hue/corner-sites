// node --test src/smc-gecmis-igux9.test.mjs — İçerik geçmişi igux9: silinecekler görünür ve kesin an yazılı (YOL igux9, madde 1–2). Ağ yok.
// 1) Kesin silinme anı (saklama 1.5): silinmeBilgi — takvim günüyle "Bugün 15:19’da silinir" / "Yarın 00:20’de silinir" (EN "Expires today at …" /
//    "Expires tomorrow at …"), sonrası "Silinmesine N gün"; Math.ceil yanıltması yok (13 saat kalan "1 gün" demez, 25 saat kalan "2 gün" demez).
//    Tam an <time datetime title>; yalnız bugün silinecek data-sil-bugun. TR bulunma eki saatin okunuşundan (saatEk). Genel bakış aynı hesabı
//    (kalanGun, bugunSilinir) kullanır; şerit eşleşmesi bugunSilinir.
// 2) Silinecekler uyarısı (saklama 1.2): süzgeç satırının altında ck-uyari--uyari "{n} taslak bugün silinecek" + "Göster" (istemci süzgeci, odak ilk
//    satırda); süzgeçte "Tüm taslakları göster". Adres ?bitiyor=1 (EN ?expiring=1); Genel bakış şeridi derin bağlanır. igux10 worker'ı yokken sayı
//    "Yüklenen {m} taslağa göre" notuyla sınırlı; worker ?bitiyor=1'i tanırsa (id ASC) liste yeniden yeniye çevrilir, eski worker yok sayarsa bozulmaz.
// + HTML, CSS, EN, kapsam, ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const HESAP = oku("assets/smc-hesap.js"), CSS = oku("assets/smc-hesap.css");
const SAYFA = { tr: oku("hesap/gecmis.html"), en: oku("en/hesap/history.html") };
const GENEL = { tr: oku("genel-bakis.html"), en: oku("en/overview.html") };

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  let j = src.indexOf("{", i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue } if (c === q) q = null; continue }
    if (c === "/" && src[j - 1] !== "\\" && src[j + 1] === "/") { const n = src.indexOf("\n", j); j = n < 0 ? src.length : n; continue }
    if (c === "/" && src[j - 1] !== "\\" && src[j + 1] === "*") { const n = src.indexOf("*/", j + 2); j = n < 0 ? src.length : n + 1; continue }
    if (c === "'" || c === '"' || c === "`") { q = c; continue }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + bas);
}
const kesVar = (bas) => kes(HESAP, bas).slice(bas.length);
const EN = JSON.parse(kesVar("var EN="));
const F = (...adlar) => adlar.map((a) => kes(HESAP, "function " + a + "(")).join("\n");
const PAD_SRC = kes(HESAP, "var PAD=") + ";\n";
const SAAT_EK_SRC = HESAP.match(/var SAAT_EK_BIR=[^;]*;/)[0] + "\n";

/* sabit saat: 25 Aralık 2026 09:51 (yerel). Sunucu biçimi "YYYY-MM-DD HH:MM:SS" UTC; silinme = oluşturma + 72 s */
const SIMDI = new Date(2026, 11, 25, 9, 51, 0).getTime();
class FD extends Date { constructor(...a) { if (a.length) super(...a); else super(SIMDI); } static now() { return SIMDI; } }
const sq = (kalanSaat) => new Date(SIMDI - (72 - kalanSaat) * 36e5).toISOString().replace("T", " ").slice(0, 19);
const saat = (kalanSaat, L = "tr-TR") => new Intl.DateTimeFormat(L, { hour: "2-digit", minute: "2-digit" }).format(new Date(SIMDI + kalanSaat * 36e5));
function silApi(dil = "tr") {
  return new Function("Date", "dil", "EN", "var SAKLA_GUN=3;\n" + SAAT_EK_SRC + F("t", "LOC", "tarihNesne", "silinmeBilgi", "saatEk", "kalanGun", "bugunSilinir") +
    "\nreturn {bilgi:silinmeBilgi,ek:saatEk,kalan:kalanGun,bugun:bugunSilinir};")(FD, dil, EN);
}

/* ---------- 1) kesin silinme anı ---------- */
test("igux9 #1: 13 saat kalan taslak 'Bugün 22:51’de silinir' der, '1 gün' demez; 25 saat kalan 'Yarın …' der, '2 gün' demez; yeni taslak 3 gün", () => {
  const A = silApi("tr");
  const r13 = A.bilgi(sq(13));
  assert.equal(r13.metin, "Bugün " + saat(13) + "’de silinir"); assert.equal(saat(13), "22:51");
  assert.equal(r13.bugun, true);
  assert.doesNotMatch(r13.metin, /gün$/);
  const r25 = A.bilgi(sq(25));
  assert.equal(r25.metin, "Yarın " + saat(25) + "’de silinir", "takvimde yarın: kesin an (eski Math.ceil '2 gün' diyordu)");
  assert.equal(r25.bugun, false);
  assert.equal(A.bilgi(sq(72 - 0.3)).metin, "Silinmesine 3 gün", "yeni taslak: 3 gün saklanır cümlesiyle aynı");
  assert.equal(A.bilgi(sq(40)).metin, "Silinmesine 2 gün");
  assert.equal(A.bilgi(sq(1)).metin, "Bugün 10:51’de silinir");
  /* süresi dolmuş / okunamayan tarih: yazılmaz */
  assert.equal(A.bilgi(sq(-0.1)), null); assert.equal(A.bilgi("bozuk"), null); assert.equal(A.kalan(sq(-1)), "");
  assert.equal(A.kalan(sq(13)), r13.metin, "kalanGun aynı hesap (Genel bakış)");
  assert.equal(A.bugun(sq(13)), true); assert.equal(A.bugun(sq(25)), false); assert.equal(A.bugun(sq(-1)), false);
});
test("igux9 #1: bugün/yarın sınırı takvim günüyle (gece yarısı); tam an title'da, makine biçimi datetime (ISO)", () => {
  const A = silApi("tr");
  /* 09:51 + 14 s 9 dk = 00:00 yarın; bir dakika önce bugün */
  const gece = 14 + 9 / 60;
  assert.match(A.bilgi(sq(gece - 1 / 60)).metin, /^Bugün 23:59’da silinir$/);
  assert.equal(A.bilgi(sq(gece)).metin, "Yarın 00:00’da silinir");
  assert.equal(A.bilgi(sq(gece + 20 / 60)).metin, "Yarın 00:20’de silinir");
  /* yarının sonu → öbür gün "Silinmesine 2 gün" */
  assert.equal(A.bilgi(sq(gece + 24 - 1 / 60)).metin, "Yarın 23:59’da silinir");
  assert.equal(A.bilgi(sq(gece + 24)).metin, "Silinmesine 2 gün");
  const b = A.bilgi(sq(13));
  assert.equal(b.iso, new Date(SIMDI + 13 * 36e5).toISOString());
  assert.equal(b.tam, "25 Aralık 2026 22:51");
  assert.equal(silApi("en").bilgi(sq(13)).tam, "25 December 2026 22:51");
});
test("igux9 #1 en: 'Expires today at 22:51' / 'Expires tomorrow at 10:51' / 'Expires in 3 days' (ek yok)", () => {
  const A = silApi("en");
  assert.equal(A.bilgi(sq(13)).metin, "Expires today at " + saat(13, "en-GB"));
  assert.equal(A.bilgi(sq(25)).metin, "Expires tomorrow at " + saat(25, "en-GB"));
  assert.equal(A.bilgi(sq(71)).metin, "Expires in 3 days");
  assert.equal(EN["Bugün {s} silinir"], "Expires today at {s}"); assert.equal(EN["Yarın {s} silinir"], "Expires tomorrow at {s}");
});
test("igux9 #1: TR bulunma eki saatin okunuşundan (son okunan sayı dakika, 00 ise saat)", () => {
  const A = silApi("tr");
  const ek = (h, m) => A.ek(new Date(2026, 11, 25, h, m));
  for (const [h, m, e] of [[15, 19, "da"], [14, 20, "de"], [12, 5, "te"], [9, 40, "ta"], [13, 0, "te"], [0, 0, "da"], [10, 0, "da"], [20, 0, "de"], [16, 0, "da"], [11, 50, "de"],
    [8, 30, "da"], [7, 1, "de"], [17, 2, "de"], [18, 3, "te"], [19, 4, "te"], [21, 6, "da"], [22, 7, "de"], [23, 8, "de"], [6, 9, "da"], [5, 10, "da"], [4, 0, "te"], [1, 0, "de"], [2, 0, "de"], [3, 0, "te"]])
    assert.equal(ek(h, m), e, h + ":" + m);
});

/* sahte DOM */
class E {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.attrs = {}; this.hidden = false; this.className = ""; this._t = ""; this.parentNode = null; this.dinle = {}; }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k); }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  set textContent(v) { this._t = String(v); this.children = []; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); }
}
test("igux9 #1: taslakMeta silinme süresini <time class=gc-sil datetime title> olarak yazar; yalnız bugün silinecek data-sil-bugun; ÖRNEK'te yok", () => {
  const meta = (x, ornek = false, dil = "tr") => new Function("Date", "d", "dil", "EN", "ORNEK", "PAD", "var SAKLA_GUN=3,GC_GRUP=['Bugün','Dün','Önceki günler'];\n" + SAAT_EK_SRC +
    F("el", "t", "LOC", "tarihNesne", "goreTarih", "silinmeBilgi", "saatEk", "padAnahtar", "padAd", "gunFark", "grupNo", "saatYaz", "taslakMeta") + "\nreturn taslakMeta;")(
    FD, { createElement: (t) => new E(t) }, dil, EN, ornek, new Function(PAD_SRC + "return PAD;")())(x, "km-1");
  const m = meta({ p: "linkedin", tarih: sq(13) }), s = m.children[2];
  assert.deepEqual([s.tagName, s.className, s.textContent, s.getAttribute("datetime"), s.getAttribute("title"), s.hasAttribute("data-sil-bugun")],
    ["TIME", "gc-sil", "Bugün 22:51’de silinir", new Date(SIMDI + 13 * 36e5).toISOString(), "25 Aralık 2026 22:51", true]);
  const y = meta({ p: "blog", tarih: sq(25) }).children[2];
  assert.equal(y.textContent, "Yarın " + saat(25) + "’de silinir"); assert.equal(y.hasAttribute("data-sil-bugun"), false, "yarın işaretli değil");
  assert.equal(meta({ p: "blog", tarih: sq(70) }).children[2].hasAttribute("data-sil-bugun"), false);
  assert.equal(meta({ p: "blog", tarih: sq(13) }, true).children.length, 2, "ÖRNEK (eski tarihler) silinme yazmaz");
  assert.equal(meta({ p: "blog", tarih: sq(-2) }).children.length, 2, "süresi dolmuş: yazılmaz");
  assert.equal(meta({ p: "linkedin", tarih: sq(13) }, false, "en").children[2].textContent, "Expires today at " + saat(13, "en-GB"));
  /* eski karşılaştırma kalıbı (dize eşitliği) kalmadı */
  assert.doesNotMatch(HESAP, /===t\('Bugün silinecek'\)|kalanGun\(z\.tarih\)===/);
  assert.doesNotMatch(HESAP, /Math\.ceil\(ms\/864e5\)/);
});
test("igux9 #1: Genel bakış satırı ve şeridi aynı hesap — data-gb-bugun bugunSilinir ile; şerit eşleşmesi bugunSilinir, tek taslakta başlık kesin an", () => {
  const g = kes(HESAP, "function gbTaslakCiz(");
  assert.ok(g.includes("kg=ORNEK?null:silinmeBilgi(x.tarih)"));
  /* inceleme B8: Genel bakış satırında da <time datetime title> (Geçmiş ile aynı) */
  assert.ok(g.includes("if(kg){var ks=el('time','gb-sil',kg.metin,{datetime:kg.iso,title:kg.tam});if(kg.bugun)ks.setAttribute('data-gb-bugun','');m.appendChild(ks)}"));
  const s = kes(HESAP, "function gbAdimSec(");
  assert.ok(s.includes("xs=liste.filter(function(z){return bugunSilinir(z.tarih)})"));
  assert.ok(s.includes("gy=yol('gecmis')+(dil==='en'?'?expiring=1':'?bitiyor=1')"));
  /* inceleme B9: eylem varılan görünümü söyler */
  assert.ok(s.includes("if(xs.length>1)return {tur:'sil',baslik:t('{n} taslak bugün silinecek',{n:xs.length}),eylem:t('Silinecekleri göster'),href:gy};"));
  assert.ok(s.includes("eylem:hr?t('Stüdyo’da aç'):t('Geçmiş’te göster')"));
  assert.doesNotMatch(s, /t\('İçerik geçmişi'\)/);
  assert.ok(s.includes("baslik:kalanGun(x.tarih),metin:konu"));
  assert.ok(s.includes("href:hr||gy}"), "Stüdyo'da açılamayan tek taslak da süzgece gider");
});

/* ---------- 2) silinecekler uyarısı ---------- */
function uyariKur({ dil = "tr", liste, plat = "hepsi", bitiyor = false, dahaVar = false, ornek = false, durum = null }) {
  const D = {}; for (const id of ["#gc-bitiyor", "#gc-bitiyor-b", "#gc-bitiyor-m", "#gc-bitiyor-git", "#kayitlar"]) D[id] = new E(id === "#gc-bitiyor-git" ? "button" : "div");
  D["#gc-bitiyor"].hidden = true; D["#gc-bitiyor-m"].hidden = true;
  if (durum) D["#kayitlar"].setAttribute("data-durum", durum);
  const api = new Function("$", "EN", "dil", "ORNEK", "liste", "plat", "bitiyor", "dahaVar", PAD_SRC + "var q='';function bugunSilinir(s){return s==='B'}\n" +
    F("t", "LOC", "padAnahtar", "platUyar", "gcUyar", "suzulmus", "bitiyorYaz") + "\nreturn {yaz:bitiyorYaz,suz:suzulmus};")((s) => D[s], EN, dil, ornek, liste, plat, bitiyor, dahaVar);
  api.yaz();
  return { D, api, gor: () => (D["#gc-bitiyor"].hidden ? null : [D["#gc-bitiyor-b"].textContent, D["#gc-bitiyor-m"].hidden ? null : D["#gc-bitiyor-m"].textContent, D["#gc-bitiyor-git"].textContent, D["#gc-bitiyor-git"].getAttribute("aria-describedby")]) };
}
const L = [{ id: "9", p: "linkedin", tarih: "x" }, { id: "8", p: "blog", tarih: "B" }, { id: "7", p: "video", tur: "video", tarih: "B" }, { id: "6", p: "linkedin", tarih: "B" }, { id: "5", p: "blog", tarih: "y" }];
test("igux9 #2: uyarı — '{n} taslak bugün silinecek' + 'Göster' (TR + EN, tekil); süzgeçte 'Tüm taslakları göster'; tür süzgecindeki satırlardan sayar", () => {
  assert.deepEqual(uyariKur({ liste: L }).gor(), ["3 taslak bugün silinecek", null, "Göster", "gc-bitiyor-b"]);
  assert.deepEqual(uyariKur({ dil: "en", liste: L }).gor(), ["3 drafts expire today", null, "Show", "gc-bitiyor-b"]);
  assert.deepEqual(uyariKur({ liste: L, plat: "linkedin" }).gor(), ["1 taslak bugün silinecek", null, "Göster", "gc-bitiyor-b"]);
  assert.deepEqual(uyariKur({ dil: "en", liste: L, plat: "linkedin" }).gor()[0], "1 draft expires today");
  assert.deepEqual(uyariKur({ liste: L, bitiyor: true }).gor(), ["3 taslak bugün silinecek", null, "Tüm taslakları göster", "gc-bitiyor-b"]);
  assert.deepEqual(uyariKur({ dil: "en", liste: L, bitiyor: true }).gor()[2], "Show all drafts");
  /* süzgeçte yalnız bugün silinecekler */
  assert.deepEqual(uyariKur({ liste: L, bitiyor: true }).api.suz().map((x) => x.id), ["8", "7", "6"]);
  assert.deepEqual(uyariKur({ liste: L, bitiyor: true, plat: "blog" }).api.suz().map((x) => x.id), ["8"]);
});
test("igux9 #2: igux10 yokken sayı ilk sayfayla sınırlı — daha eski sayfa varken (dahaVar) 'Yüklenen {m} taslağa göre…' notu, düğme notu da okur", () => {
  const u = uyariKur({ liste: L, dahaVar: true }).gor();
  assert.deepEqual(u, ["3 taslak bugün silinecek", "Yüklenen 5 taslağa göre. Daha eski taslaklarda başkaları da olabilir.", "Göster", "gc-bitiyor-b gc-bitiyor-m"]);
  assert.equal(uyariKur({ dil: "en", liste: L, dahaVar: true }).gor()[1], "Based on the 5 drafts loaded. Older drafts may include more.");
  /* ötesi vaat edilmez: "tümü", "hepsi" gibi bir kesinlik yok */
  assert.doesNotMatch(u.join(" "), /tümü|hepsi|toplam/i);
});
test("igux9 #2: uyarı gizli — bugün silinecek yoksa, ÖRNEK'te, AI Video süzgecinde, liste hatasındayken", () => {
  assert.equal(uyariKur({ liste: L.filter((x) => x.tarih !== "B") }).gor(), null);
  assert.equal(uyariKur({ liste: L, ornek: true }).gor(), null);
  assert.equal(uyariKur({ liste: L, plat: "aivideo" }).gor(), null);
  assert.equal(uyariKur({ liste: L, durum: "hata" }).gor(), null);
  assert.equal(uyariKur({ liste: [] }).gor(), null);
});
test("igux9 #2: uyarı gecmisCiz ve 'Daha eski' eklemesinde güncellenir; liste hatasında gizlenir; süzgeç boşken bulunamadı (ilk kullanım boşu değil)", () => {
  const c = kes(HESAP, "function gecmisCiz(");
  assert.ok(c.includes("suz=!!q||plat!=='hepsi'||bitiyor"), "süzgeçte sonuç yoksa 'Henüz taslak yok' değil bulunamadı");
  assert.ok(c.includes("digerBagla(kap);bitiyorYaz(f);"));
  assert.ok(c.includes("||listeBit;"), "sunucuda süzülmüş liste 'before' ile sayfalanamaz: Daha eski gizli");
  const e = kes(HESAP, "function gecmisEkle(");
  assert.ok(e.includes("g=(gelen||[]).filter(gcUyar)") && e.includes("sayacYaz();bitiyorYaz();"));
  const h = kes(HESAP, "function listeHata(");
  assert.ok(h.includes("listeBit=false") && h.includes("k.setAttribute('data-durum','hata');bitiyorYaz();"));
  /* AI Video bölümü ve "taslak yok" notu süzgeçte görünmez */
  const a = kes(HESAP, "function avCiz(");
  assert.ok(a.includes("s.hidden=!(yalniz||(plat==='hepsi'&&!bitiyor&&(!qq||l.length>0)));"));
  assert.ok(a.includes("plat==='hepsi'&&!q&&!bitiyor&&Array.isArray(avListe)"));
});
function bulKur({ dil = "tr", q = "", plat = "hepsi", bitiyor = false, dahaVar = false, n = 0 }) {
  const D = {}; for (const id of ["#bulunamadi", "#sonuc-say", "#bul-b", "#bul-m", "#temizle", "#kayitlar"]) D[id] = new E("div");
  new Function("$", "EN", "dil", "q", "plat", "bitiyor", "dahaVar", "liste", F("t", "bulYaz") + "\nbulYaz('x');")((s) => D[s], EN, dil, q, plat, bitiyor, dahaVar, Array(n).fill({}));
  return [D["#bul-b"].textContent, D["#bul-m"].hidden, D["#temizle"].textContent];
}
test("igux9 #2: süzgeçte sonuç yok — 'Bugün silinecek taslak yok' + 'Tüm taslakları göster'; daha eski sayfa varken yüklenenlerle sınırlı; arama önce", () => {
  assert.deepEqual(bulKur({ bitiyor: true }), ["Bugün silinecek taslak yok", true, "Tüm taslakları göster"]);
  assert.deepEqual(bulKur({ dil: "en", bitiyor: true }), ["No drafts expire today", true, "Show all drafts"]);
  assert.deepEqual(bulKur({ bitiyor: true, dahaVar: true, n: 50 }), ["Yüklenen 50 taslakta bugün silinecek yok", true, "Tüm taslakları göster"]);
  assert.deepEqual(bulKur({ dil: "en", bitiyor: true, dahaVar: true, n: 50 })[0], "None of the 50 loaded drafts expire today");
  assert.deepEqual(bulKur({ bitiyor: true, plat: "blog" }), ["Bugün silinecek taslak yok", true, "Süzgeçleri temizle"]);
  assert.deepEqual(bulKur({ bitiyor: true, q: "kahve" }), ["“kahve” için sonuç yok", false, "Süzgeçleri temizle"]);
  assert.deepEqual(bulKur({ plat: "blog" }), ["Bu türde içerik yok", true, "Tüm türleri göster"], "igux3 davranışı değişmedi");
});

/* ---------- 2) istek: ?bitiyor=1, eski/yeni worker ayrımı ---------- */
test("igux9 #2: sunucuBitiyor — id ASC (igux10) süzülmüş, DESC (eski worker parametreyi yok saydı) değil; tek satır ve boşta ayrım gerekmez", () => {
  const f = new Function(F("sunucuBitiyor") + "\nreturn sunucuBitiyor;")();
  const l = (...ids) => ids.map((id) => ({ id: String(id) }));
  assert.equal(f(l(3, 7, 9)), true); assert.equal(f(l(9, 7, 3)), false);
  assert.equal(f(l(5)), false); assert.equal(f([]), false); assert.equal(f(l(5, 5, 8)), true); assert.equal(f(l(5, 5, 2)), false);
  assert.equal(f(l(9, 10)), true, "sayısal karşılaştırma (dize değil)");
});
function getirKur({ bitiyor = false, yanit }) {
  const istekler = [];
  const api = new Function("istek", "bitiyor0", PAD_SRC + "var q='',plat='hepsi',bitiyor=bitiyor0,listeBit=false,listeBitIstek=false,liste=[],dahaVar=false,gecmisIstek=0,bekleyen=[],gidenler=[],silNesil=0;\n" +
    "function taslakCevir(x){return {id:String(x.id),tarih:x.created_at}}\n" + F("bekleyenMi", "sunucuBitiyor", "taslakGetir") +
    "\nreturn {getir:taslakGetir,durum:function(){return {liste:liste.map(function(x){return x.id}),listeBit:listeBit,dahaVar:dahaVar}},istekBit:function(){return listeBitIstek},kapat:function(){bitiyor=false}};")(
    (u) => { istekler.push(u); return Promise.resolve({ _s: 200, ...yanit }); }, bitiyor);
  return { api, istekler };
}
test("igux9 #2: süzgeç açıkken istek ?bitiyor=1 taşır; eski worker (DESC, tüm taslaklar) bozulmaz; igux10 (ASC) yanıtı yeniden yeniye çevrilir", async () => {
  const eski = getirKur({ bitiyor: true, yanit: { drafts: [{ id: 9 }, { id: 8 }, { id: 7 }], next: 7 } });
  await eski.api.getir(false);
  assert.deepEqual(eski.istekler, ["/app/drafts?bitiyor=1"]);
  assert.deepEqual(eski.api.durum(), { liste: ["9", "8", "7"], listeBit: false, dahaVar: true }, "eski worker: liste olduğu gibi, istemci süzgeci uygular, Daha eski açık");
  const yeni = getirKur({ bitiyor: true, yanit: { drafts: [{ id: 3 }, { id: 5 }, { id: 6 }], next: null } });
  await yeni.api.getir(false);
  assert.deepEqual(yeni.api.durum(), { liste: ["6", "5", "3"], listeBit: true, dahaVar: false }, "igux10: sıra DESC'e döner, listeBit");
  const kapali = getirKur({ yanit: { drafts: [{ id: 3 }, { id: 5 }], next: null } });
  await kapali.api.getir(false);
  assert.deepEqual(kapali.istekler, ["/app/drafts"], "süzgeç kapalıyken parametre yok");
  assert.equal(kapali.api.durum().listeBit, false, "süzgeç kapalıyken sıra yorumlanmaz");
});
test("igux9 inceleme B1: ilk sayfa ?bitiyor=1 ile istendiyse listeBitIstek (0–1 satırda da); 'Daha eski' isteği parametresiz (iki worker'da da sıradan eski sayfa)", async () => {
  /* igux10 tek silinecek döndürdü: sıra sezgisi karar veremez, ama liste süzülmüş olabilir → çıkışta yeniden istenir */
  const tek = getirKur({ bitiyor: true, yanit: { drafts: [{ id: 4 }], next: null } });
  await tek.api.getir(false);
  assert.deepEqual([tek.api.durum().listeBit, tek.api.istekBit()], [false, true]);
  const bos = getirKur({ bitiyor: true, yanit: { drafts: [], next: null } });
  await bos.api.getir(false); assert.equal(bos.api.istekBit(), true);
  /* Daha eski: before var, bitiyor yok; listeBitIstek ilk sayfanınki kalır */
  const e = getirKur({ bitiyor: true, yanit: { drafts: [{ id: 9 }, { id: 8 }], next: 8 } });
  await e.api.getir(false); await e.api.getir(true);
  assert.deepEqual(e.istekler, ["/app/drafts?bitiyor=1", "/app/drafts?before=8"]);
  assert.equal(e.api.istekBit(), true);
  /* süzgeç kapalıyken istenen liste yeniden istek gerektirmez */
  const k = getirKur({ yanit: { drafts: [{ id: 9 }], next: null } });
  await k.api.getir(false); assert.equal(k.api.istekBit(), false);
  /* çıkış kararı: listeBitIstek ya da liste hatası; listeHata bayrağı sıfırlar */
  const g = kes(HESAP, "function gecmisKur(");
  assert.ok(g.includes("function bitYeniden(){var k=$('#kayitlar');return (listeBitIstek&&!bitiyor)||(!!k&&k.getAttribute('data-durum')==='hata')}"));
  assert.ok(kes(HESAP, "function listeHata(").includes("listeBit=false;listeBitIstek=false;"));
});

/* ---------- 2) adres durumu ---------- */
function adres(dil, href, { modul = true } = {}) {
  const loc = { href }, kayit = [];
  const tasi = (u) => { loc.href = new URL(u, loc.href).href; };
  const history = { pushState: (s, t, u) => { kayit.push(["push", u]); tasi(u); }, replaceState: (s, t, u) => { kayit.push(["replace", u]); tasi(u); } };
  const ara = new E("input"); ara.value = "";
  const api = new Function("location", "history", "dil", "avModul", "$", PAD_SRC + "var q='',plat='hepsi',bitiyor=false;\n" + F("gcAdresOku", "gcAdresYaz") +
    "\nreturn {oku:gcAdresOku,yaz:gcAdresYaz,durum:function(){return [q,plat,bitiyor]},set:function(a,b,c){q=a;plat=b;bitiyor=c}};")(loc, history, dil, () => modul, (s) => (s === "#ara" ? ara : null));
  return { api, loc, kayit };
}
test("igux9 #2: adres ?bitiyor=1 (EN ?expiring=1; iki yazım da okunur); AI Video süzgecinde yok sayılır; yazarken TR bitiyor / EN expiring, kapanınca silinir", () => {
  const ok = (dil, h) => { const a = adres(dil, "https://app.x/hesap/gecmis" + h); a.api.oku(); return a.api.durum(); };
  assert.deepEqual(ok("tr", "?bitiyor=1"), ["", "hepsi", true]);
  assert.deepEqual(ok("en", "?expiring=1"), ["", "hepsi", true]);
  assert.deepEqual(ok("en", "?bitiyor=1"), ["", "hepsi", true]);
  assert.deepEqual(ok("tr", "?bitiyor=0"), ["", "hepsi", false]);
  assert.deepEqual(ok("tr", "?bitiyor=1&tur=blog&q=kahve"), ["kahve", "blog", true]);
  assert.deepEqual(ok("tr", "?bitiyor=1&tur=aivideo"), ["", "aivideo", false], "AI Video projelerinin silinme süresi yok");
  const a = adres("tr", "https://app.x/hesap/gecmis?x=1#ornek");
  a.api.set("", "hepsi", true); a.api.yaz(true);
  a.api.set("", "hepsi", false); a.api.yaz(true);
  assert.deepEqual(a.kayit, [["push", "/hesap/gecmis?x=1&bitiyor=1#ornek"], ["push", "/hesap/gecmis?x=1#ornek"]]);
  const e = adres("en", "https://app.x/en/hesap/history?bitiyor=1&type=blog");
  e.api.set("", "blog", true); e.api.yaz(true);
  assert.deepEqual(e.kayit, [["push", "/en/hesap/history?type=blog&expiring=1"]], "EN yazımı; eski TR yazımı silinir");
});
test("igux9 #2: 'Göster' istemci süzgeci (istek yok) + push + odak ilk satır; 'Tüm taslakları göster' çıkar (sunucuda süzülmüşse yeniden ister); Temizle ve AI Video süzgeci kapatır", () => {
  const k = kes(HESAP, "function gecmisKur(");
  assert.ok(k.includes("turKur();gcAdresOku();turYaz();gcBitOdak=bitiyor;"), "adresten gelince ilk çizimde odak");
  assert.ok(k.includes("$('#gc-bitiyor-git').addEventListener('click',function(){var b=this;if(ilkYuk||bosMu(b))return;\n    if(bitiyor){bitiyor=false;gcAdresYaz(true);if(bitYeniden()){yenile(0);gcSonrakiOdak=[b,'#ara','#h-gecmis']}else{gecmisCiz();odakVer([b,'#ara'])}return}\n    bitiyor=true;gcAdresYaz(true);gecmisCiz();bitiyorOdak()});"));
  assert.ok(k.includes("sonSay='';$('#daha-btn').hidden=false;$('#daha-not').textContent='';gcSonrakiOdak=null;"), "yeni bir yenile() bekleyen odak hedefini siler (yazarken odak çalınmaz)");
  assert.ok(k.includes("plat=v;if(v==='aivideo')bitiyor=false;"));
  assert.ok(k.includes("var ara=!!q||(bitiyor&&plat==='hepsi');q='';plat='hepsi';bitiyor=false;"));
  assert.ok(k.includes("if(q!==q0||plat!==p0||(b0!==bitiyor&&bitYeniden())){var o=b0!==bitiyor&&bitOdakIcte();yenile(0);if(o)gcSonrakiOdak=bitOdakAday()}"), "Geri/İleri: yalnız süzgeç değiştiyse istek yok (çıkışta ?bitiyor=1 listesi ya da hata hariç)");
  assert.ok(k.includes("else if(b0!==bitiyor){var o2=bitOdakIcte();gecmisCiz();if(o2){if(bitiyor)bitiyorOdak();else odakVer(bitOdakAday())}}};"), "Geri/İleri sonrası odak listedeyse gövdeye düşmez");
  assert.ok(k.includes("function bitOdakAday(){return bitiyor?['#kayitlar .kayit .kayit-bag','#kayitlar .kayit .kayit-ad[tabindex]','#h-gecmis']:['#gc-bitiyor-git','#ara','#h-gecmis']}"));
  const s = kes(HESAP, "function gecmisSonuc(");
  assert.ok(s.includes("gecmisCiz();if(gcBitOdak){gcBitOdak=false;if(bitiyor)bitiyorOdak()}if(so)odakVer(so);"));
  const o = kes(HESAP, "function bitiyorOdak(");
  assert.ok(o.includes("odakVer([li&&($('.kayit-bag',li)||$('.kayit-ad[tabindex]',li)),'#h-gecmis'])"), "ilk satırın başlığı; yoksa sayfa başlığı (body'ye düşmez)");
});
test("igux9 #2: bitiyorOdak ilk satırın Stüdyo bağlantısına, bağlantısız satırda odaklanabilir başlığa, satır yoksa sayfa başlığına odaklar", () => {
  const odak = (yapi) => { const verilen = [];
    new Function("$", "odakVer", F("bitiyorOdak") + "\nbitiyorOdak();")((s, k) => yapi(s, k), (l) => verilen.push(l)); return verilen[0]; };
  const li = new E("li"), bag = new E("a"), ad = new E("h4");
  assert.deepEqual(odak((s, k) => (s === "#kayitlar .kayit" ? li : s === ".kayit-bag" && k === li ? bag : null)), [bag, "#h-gecmis"]);
  assert.deepEqual(odak((s, k) => (s === "#kayitlar .kayit" ? li : s === ".kayit-ad[tabindex]" && k === li ? ad : null)), [ad, "#h-gecmis"]);
  assert.deepEqual(odak(() => null), [null, "#h-gecmis"]);
});
test("igux9 inceleme B3: süzgeçten çıkış isteğinden sonra odak bir kez verilir (düğme, kalktıysa arama); hata kartında Yeniden dene'ye; sonraki yanıtta yok", () => {
  const iz = [];
  const api = new Function("oturumBitti", "bolumYok", "ekran", "hataGoster", "gecmisAc", "gecmisCiz", "listeHata", "suzgecKilit", "listeMesgul", "dahaUyariKaldir", "odakVer",
    "var SINIR_KOD=/^(limit)$/,ilkYuk=false,gcAcik=true,gcPopBekle=false,gcPop=null,gcBitOdak=false,secKip=false,secili={},secKayit=null,bitiyor=false,gcSonrakiOdak=null;\n" + F("tamSayfa", "gecmisSonuc") +
    "\nreturn {sonuc:gecmisSonuc,hedef:function(o){gcSonrakiOdak=o}};")(() => {}, () => false, () => {}, () => {}, () => {}, () => iz.push("ciz"), () => iz.push("hata"), () => {}, () => {}, () => {}, (o) => iz.push(o));
  api.hedef(["B", "#ara", "#h-gecmis"]); api.sonuc({ _s: 200 }, 1);
  assert.deepEqual(iz, ["ciz", ["B", "#ara", "#h-gecmis"]]);
  iz.length = 0; api.sonuc({ _s: 200 }, 1); assert.deepEqual(iz, ["ciz"], "bir kez");
  iz.length = 0; api.hedef(["B", "#ara", "#h-gecmis"]); api.sonuc({ _s: 500, error: "internal" }, 1);
  assert.deepEqual(iz, ["hata", ["#kayitlar .gc-uyari .btn", "#ara", "#h-gecmis"]]);
});
test("igux9 inceleme B4: süzgeçte satırlar silinme sırasında (en acil üstte, odak ona); süzgeç dışında liste sırası; 'Daha eski' süzgeçte tam çizer", () => {
  const sirala = new Function(F("tarihNesne", "bitSirala") + "\nreturn bitSirala;")();
  const l = [{ id: "9", tarih: "2026-12-22 13:00:00" }, { id: "7", tarih: "2026-12-22 08:00:00" }, { id: "8", tarih: "2026-12-22 08:00:00" }, { id: "5", tarih: "2026-12-22 06:30:00" }];
  assert.deepEqual(sirala(l).map((x) => x.id), ["5", "7", "8", "9"]);
  assert.deepEqual(l.map((x) => x.id), ["9", "7", "8", "5"], "liste yerinde değişmez");
  assert.ok(kes(HESAP, "function gecmisCiz(").includes("var f=bitiyor?bitSirala(suzulmus()):suzulmus(),"));
  assert.ok(kes(HESAP, "function gecmisEkle(").includes("gcGun!==gunAnahtar()||bitiyor){gecmisCiz();"));
});
test("igux9 inceleme B5: liste yüklenirken (aria-busy) uyarı düğmesi aria-disabled, yanıtla açılır; işleyici bosMu ile durur", () => {
  const k = new E("div"), g = new E("button");
  const m = new Function("$", F("bitiyorKilit", "listeMesgul") + "\nreturn listeMesgul;")((s) => (s === "#kayitlar" ? k : s === "#gc-bitiyor-git" ? g : null));
  m(true); assert.deepEqual([k.getAttribute("aria-busy"), g.getAttribute("aria-disabled")], ["true", "true"]);
  m(false); assert.deepEqual([k.hasAttribute("aria-busy"), g.hasAttribute("aria-disabled")], [false, false]);
});
test("igux9 inceleme B10: süzgeçteyken sayaç '+' kullanmaz (daha eski sayfa varken de); süzgeç dışında '50+ taslak' kalır", () => {
  const say = (bitiyor, dahaVar, n) => new Function("EN", "dil", "ORNEK", "liste", "bitiyor", "dahaVar", F("t", "sayacMetin") + "\nreturn sayacMetin;")(EN, "tr", false, [], bitiyor, dahaVar)(Array(n).fill({}));
  assert.equal(say(true, true, 5), "5 taslak"); assert.equal(say(true, true, 1), "1 taslak"); assert.equal(say(false, true, 50), "50+ taslak");
});

/* ---------- HTML + CSS ---------- */
for (const [d, H] of Object.entries(SAYFA)) {
  test(`igux9 HTML ${d}: uyarı sonuç satırının hemen altında, AI Video bölümünden önce; gizli; kit ck-uyari--uyari, canlı bölge değil; düğme çizgi (amber değil)`, () => {
    const dugme = d === "tr" ? "Göster" : "Show";
    assert.ok(H.includes('      </div>\n      <div class="ck-uyari ck-uyari--uyari gc-bitiyor" id="gc-bitiyor" hidden>\n        <svg class="ikon ck-ikon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>\n' +
      '        <div class="ck-uyari__govde">\n          <p class="ck-uyari__baslik" id="gc-bitiyor-b"></p>\n          <p class="ck-uyari__metin" id="gc-bitiyor-m" hidden></p>\n        </div>\n' +
      `        <div class="ck-uyari__eylem"><button type="button" class="btn btn-cizgi btn-kucuk" id="gc-bitiyor-git" aria-describedby="gc-bitiyor-b">${dugme}</button></div>\n      </div>\n      <section class="av-projeler"`));
    assert.ok(H.indexOf('class="sonuc-satir"') < H.indexOf('id="gc-bitiyor"') && H.indexOf('id="gc-bitiyor"') < H.indexOf('id="kayitlar"'));
    const blok = H.slice(H.indexOf('id="gc-bitiyor"'), H.indexOf('<section class="av-projeler"'));
    assert.doesNotMatch(blok, /role=|aria-live|btn-ana|data-birincil|style=/);
    /* saklama metni değişmedi */
    assert.ok(H.includes(d === "tr" ? '<span class="saklama" id="gc-saklama">Stüdyo taslakları 3 gün saklanır.</span>' : '<span class="saklama" id="gc-saklama">Studio drafts are kept for 3 days.</span>'));
  });
}
test("igux9 CSS: uyarı Geçmiş kapsamında sıkı biçim; metin en az 12rem, sığmazsa düğme alt satırda sağa; renkler kit belirteçlerinden", () => {
  for (const k of [
    'body[data-sayfa="gecmis"] .st-icerik .gc-bitiyor{flex-wrap:wrap;align-items:center;gap:var(--s2) var(--s3);margin:0 0 var(--s3);padding:var(--s2) var(--s3)}',
    'body[data-sayfa="gecmis"] .st-icerik .gc-bitiyor>.ck-ikon{flex:none;margin-top:0}',
    'body[data-sayfa="gecmis"] .st-icerik .gc-bitiyor .ck-uyari__govde{flex:1 1 12rem;gap:var(--s0)}',
    'body[data-sayfa="gecmis"] .st-icerik .gc-bitiyor .ck-uyari__baslik{font:var(--t-14);font-weight:var(--ck-fw-kalin)}',
    'body[data-sayfa="gecmis"] .st-icerik .gc-bitiyor .ck-uyari__metin{color:var(--ink2);font:var(--t-13)}',
    'body[data-sayfa="gecmis"] .st-icerik .gc-bitiyor .ck-uyari__eylem{flex:none;margin-block:0;margin-inline-start:auto}',
    'body[data-sayfa="gecmis"] .st-icerik .gc-bitiyor .ck-uyari__eylem>.btn{white-space:nowrap}',
  ]) assert.ok(CSS.includes(k), k);
  for (const satir of CSS.split("\n").filter((x) => x.includes(".gc-bitiyor") && x.includes("{"))) {
    assert.match(satir, /^(@media \(forced-colors:active\)\{)?body\[data-sayfa="gecmis"\] \.st-icerik \.gc-bitiyor/, satir);
    assert.doesNotMatch(satir, /#[0-9a-f]{3,6}\b|rgb\(/i, "renk kit belirteçlerinden");
  }
  /* inceleme B5: yüklenirken kilitli düğme (Tür tetiği kalıbı) */
  assert.ok(CSS.includes('body[data-sayfa="gecmis"] .st-icerik .gc-bitiyor .ck-uyari__eylem>.btn[aria-disabled="true"]{color:var(--ink3)}'));
  assert.ok(CSS.includes('@media (forced-colors:active){body[data-sayfa="gecmis"] .st-icerik .gc-bitiyor .ck-uyari__eylem>.btn[aria-disabled="true"]{color:GrayText}}'));
  /* --warn işareti (igux6) değişmedi */
  assert.ok(CSS.includes('body[data-sayfa="gecmis"] .st-icerik .gc-rows .rw-m>[data-sil-bugun]{color:var(--warn);font:var(--t-13-o)}'));
});

/* ---------- EN, kapsam, saklama süresi, ?v ---------- */
test("igux9 EN: yeni dizelerin hepsinin İngilizcesi var", () => {
  for (const [k, v] of [["Bugün {s} silinir", "Expires today at {s}"], ["Yarın {s} silinir", "Expires tomorrow at {s}"], ["1 taslak bugün silinecek", "1 draft expires today"],
    ["{n} taslak bugün silinecek", "{n} drafts expire today"], ["Tüm taslakları göster", "Show all drafts"], ["Göster", "Show"],
    ["Yüklenen {m} taslağa göre. Daha eski taslaklarda başkaları da olabilir.", "Based on the {m} drafts loaded. Older drafts may include more."],
    ["Bugün silinecek taslak yok", "No drafts expire today"], ["Yüklenen {m} taslakta bugün silinecek yok", "None of the {m} loaded drafts expire today"],
    ["Silinmesine {n} gün", "Expires in {n} days"], ["Silinecekleri göster", "Show expiring drafts"], ["Geçmiş’te göster", "Show in History"]]) assert.equal(EN[k], v, k);
  /* inceleme B7: artık üretilmeyen dizeler kalktı */
  assert.equal(EN["Bugün silinecek"], undefined); assert.equal(EN["Silinmesine 1 gün"], undefined);
  assert.doesNotMatch(HESAP, /t\('Bugün silinecek'\)|'Silinmesine 1 gün'/);
});
test("igux9 kapsam: saklama süresi (3 gün) ve sunucu değişmedi; yeni kodda Viral bayrağı, kilitliMi, hak/fiyat, innerHTML, satır içi stil yok", () => {
  assert.ok(HESAP.includes("var SAKLA_GUN=3;"));
  const W = readFileSync(new URL("./platform.js", import.meta.url), "utf8");
  assert.match(W, /DRAFT_KEEP_DAYS/);
  const js = F("silinmeBilgi", "saatEk", "kalanGun", "bugunSilinir", "gcUyar", "bitiyorYaz", "bitiyorOdak", "sunucuBitiyor") +
    kes(HESAP, "function gecmisKur(").split("\n").filter((l) => /bitiyor|Bitiyor/.test(l)).join("\n");
  assert.doesNotMatch(js, /viral|kilitliMi|fiyat|iyzico|hak-cip|smcHak|innerHTML|insertAdjacentHTML|\.style\./i);
  for (const H of Object.values(SAYFA)) assert.doesNotMatch(H.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, ""), /style=|<script>(?!<)/);
});
for (const [d, H] of [...Object.entries(SAYFA), ...Object.entries(GENEL).map(([k, v]) => ["genel-" + k, v])]) {
  test(`igux9 ?v ${d}: smc-hesap.js f80, smc-hesap.css f59 (gbux12 artırdı); eski sürüm (f74 / f55 ve öncesi) yok`, () => {
    assert.ok(H.includes('<script src="/assets/smc-hesap.js?v=f116" defer></script>'));
    assert.ok(H.includes('<link rel="stylesheet" href="/assets/smc-hesap.css?v=f75">'));
    assert.doesNotMatch(H, /smc-hesap\.js\?v=f7[0-4]"|smc-hesap\.css\?v=f5[0-5]"/);
  });
}
