// node --test src/aivideo-projeler.test.mjs — AI Video F8b: "son proje açık + Yeni oluştur + içerik geçmişinde AI Video projeleri".
// Saf: aivideo-projeler.js ozet/sirala (güvenilmez kayıt, sahip, sınırlar, marka renkleri, sıralama + 10 sınırı, tekilleştirme),
// DB adı/sürüm/depo aivideo.js ile aynı, palet özeti aivideo-palet.js ile aynı.
// Statik: aivideo.js açılış (otoAc/otoParam, ?taslak|draft|yeni|new, replaceState, "Yeni oluştur"), gecmis TR/EN iskeleti
// (bölüm, başlık, liste, boş durum, bağlantılar, betik sırası), smc-hesap.js avCiz yalnız DOM API ile + fetch'siz.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const YOL = "../../sites/app.socialmediacorner.co/assets/aivideo-projeler.js";
const P = req(YOL);
const PALET = req("../../sites/app.socialmediacorner.co/assets/aivideo-palet.js");
const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const KAYNAK = oku("assets/aivideo-projeler.js");
const AV = oku("assets/aivideo.js");
/* AX2: taslak deposu (IndexedDB), kayıt okuma/yazma ve otomatik kayıt zamanlayıcısı aivideo-taslak-db.js'te */
const TDB = oku("assets/aivideo-taslak-db.js");
const HESAP = oku("assets/smc-hesap.js");
const HESAP_CSS = oku("assets/smc-hesap.css");
const SAYFA = { tr: oku("hesap/gecmis.html"), en: oku("en/hesap/history.html") };

const kayit = (o = {}) => ({
  id: "abcdefgh1234", ad: "Ad", sahip: "s1", oran: "9:16", sure: 30, tarih: 1000,
  film: { baslik: "Kampanya", dil: "tr", palet: "gece", sahneler: [{}, {}, {}] }, ...o,
});

/* AX2: yorumAtla — yorumdaki tek kesme işareti (ör. "E3'") dizge sanılmaz; aivideo-taslak-db.js için (kesY) */
function kes(src, bas, yorumAtla) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  let j = src.indexOf("{", i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue } if (c === q) q = null; continue }
    if (yorumAtla && c === "/" && src[j + 1] === "*") { const e = src.indexOf("*/", j + 2); j = e < 0 ? src.length : e + 1; continue }
    if (c === "'" || c === '"' || c === "`") { q = c; continue }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + bas);
}
const kesY = (src, bas) => kes(src, bas, true);

test("ozet: geçerli kayıt özetlenir", () => {
  const o = P.ozet(kayit(), "s1");
  assert.deepEqual(o, { id: "abcdefgh1234", baslik: "Kampanya", sahne: 3, oran: "9:16", sure: 30, tarih: 1000, renkler: ["#0b1020", "#8aa6ff", "#eef2ff"], dil: "tr" });
});

test("ozet: güvenilmez kayıtlar reddedilir", () => {
  for (const id of ["kisa", "a".repeat(65), "abc def ghij", "<img src=x>", "abcdefgh/123", 12345678, null]) assert.equal(P.ozet(kayit({ id }), "s1"), null, String(id));
  assert.equal(P.ozet(kayit(), "baska"), null, "yanlış sahip");
  assert.equal(P.ozet(kayit({ sahip: undefined }), "s1"), null, "sahipsiz kayıt");
  assert.equal(P.ozet(kayit({ film: null }), "s1"), null);
  assert.equal(P.ozet(kayit({ film: [] }), "s1"), null);
  assert.equal(P.ozet(null, "s1"), null);
  assert.equal(P.ozet("x", "s1"), null);
  // sahipsiz cihaz: boş sahip boş sahiple eşleşir (aivideo.js kayitOku ile aynı kural)
  assert.ok(P.ozet(kayit({ sahip: "" }), ""));
});

test("ozet: başlık temizliği, uzunluk ve yedekler", () => {
  const uzun = P.ozet(kayit({ film: { baslik: "x".repeat(200), sahneler: [] } }), "s1");
  assert.equal(uzun.baslik.length, 60);
  assert.ok(uzun.baslik.endsWith("…"));
  const kirli = P.ozet(kayit({ film: { baslik: "a\u0000b‮c⁦d\n\te", sahneler: [] } }), "s1");
  assert.equal(kirli.baslik, "a b c d e");
  assert.equal(P.ozet(kayit({ film: { baslik: "  ", sahneler: [] } }), "s1").baslik, "Ad");
  assert.equal(P.ozet(kayit({ ad: 5, film: { sahneler: [] } }), "s1").baslik, "AI video");
  // HTML olduğu gibi metin kalır (yazım yalnız textContent ile)
  assert.equal(P.ozet(kayit({ film: { baslik: "<b>x</b>", sahneler: [] } }), "s1").baslik, "<b>x</b>");
});

test("ozet: sayı sınırları ve izinli oranlar", () => {
  const o = (x) => P.ozet(kayit(x), "s1");
  assert.equal(o({ film: { sahneler: new Array(50).fill({}) } }).sahne, 16);
  assert.equal(o({ film: { sahneler: "çok" } }).sahne, 0);
  // düzenleyicinin kayitOku varsayılanı: izinli süreler 15/30/45/60, gerisi 30
  for (const sure of [15, 30, 45, 60]) assert.equal(o({ sure }).sure, sure);
  for (const sure of [1e9, -5, NaN, "30", 20, null]) assert.equal(o({ sure }).sure, 30);
  assert.equal(o({ tarih: -1 }).tarih, 0);
  assert.equal(o({ tarih: 9e15 }).tarih, 0);
  assert.equal(o({ tarih: Infinity }).tarih, 0);
  for (const oran of ["9:16", "4:5", "1:1", "16:9"]) assert.equal(o({ oran }).oran, oran);
  for (const oran of ["2:1", "<x>", 916, null]) assert.equal(o({ oran }).oran, "9:16");
  assert.equal(o({ film: { dil: "en", sahneler: [] } }).dil, "en");
  assert.equal(o({ film: { dil: "de", sahneler: [] } }).dil, "tr");
});

test("F11c 14 sahne taslak", () => {
  // F11c: 60 sn yaratıcı video 14 sahne; özet sayımı 12'de kesmez, üst sınır 16
  const sahneler = Array.from({ length: 14 }, (_, i) => ({ tur: "ozel", sure: 4 + (i % 2), yedek_tur: i === 13 ? "kapanis" : "baslik" }));
  const o = P.ozet(kayit({ sure: 60, film: { baslik: "Yaratıcı", dil: "tr", palet: "gece", sahneler } }), "s1");
  assert.equal(o.sahne, 14);
  assert.equal(o.sure, 60);
  assert.equal(P.ozet(kayit({ film: { sahneler: new Array(16).fill({}) } }), "s1").sahne, 16);
  assert.equal(P.ozet(kayit({ film: { sahneler: new Array(17).fill({}) } }), "s1").sahne, 16);
  assert.ok(/SAHNE_MAX=16;/.test(KAYNAK), "üst sınır 16");
});

test("ozet: renk şeridi (marka renkleri doğrulanır, yoksa palet, en çok 3)", () => {
  const r = (film) => P.ozet(kayit({ film: { sahneler: [], ...film } }), "s1").renkler;
  assert.deepEqual(r({ palet: "marka", renkler: ["#AABBCC", "red", "#112233", "url(x)", "#445566", "#778899"] }), ["#aabbcc", "#112233", "#445566"]);
  assert.deepEqual(r({ palet: "marka", renkler: ["javascript:x", 5] }), ["#15120e", "#ffb71b", "#fbf6ee"]);
  assert.deepEqual(r({ palet: "yok" }), ["#15120e", "#ffb71b", "#fbf6ee"]);
  assert.deepEqual(r({ palet: "__proto__" }), ["#15120e", "#ffb71b", "#fbf6ee"]);
  for (const ad of ["smc-amber", "gece", "kagit", "okyanus", "orman", "mono"]) {
    const p = PALET.PALETLER[ad];
    assert.ok(p, ad);
    assert.deepEqual(r({ palet: ad }), [p.zemin, p.vurgu, p.metin], "aivideo-palet.js ile aynı: " + ad);
  }
});

test("sirala: sahip süzgeci, tekilleştirme, yeniden eskiye, en çok 10", () => {
  const a = [];
  for (let i = 0; i < 15; i++) a.push(kayit({ id: "proje" + String(i).padStart(4, "0"), tarih: i * 10 }));
  a.push(kayit({ id: "proje0014", tarih: 1 }), kayit({ id: "yabanci01", sahip: "x", tarih: 1e6 }), null, 7, kayit({ id: "bozuk" }));
  const l = P.sirala(a, "s1");
  assert.equal(l.length, 10);
  assert.equal(l[0].id, "proje0014");
  assert.equal(l[0].tarih, 140, "ilk görülen kayıt kalır");
  assert.ok(l.every((x, i) => i === 0 || l[i - 1].tarih >= x.tarih));
  assert.ok(!l.some((x) => x.id === "yabanci01"));
  assert.equal(P.sirala(a, "s1", 500).length, 15);
  assert.deepEqual(P.sirala("x", "s1"), []);
  assert.equal(P.SAKLA, 10);
});

test("liste/al/enSon: IndexedDB yoksa sessizce boş", async () => {
  assert.deepEqual(await P.liste(), []);
  assert.equal(await P.enSon(), null);
  assert.equal(await P.al("abcdefgh1234"), null);
  assert.equal(await P.al("../x"), null);
  assert.equal(P.destek(), false);
});

test("DB: aivideo.js ile aynı ad/sürüm/depo; sürüm yükseltilmez", () => {
  assert.equal(P.DB_AD, "smc-aivideo-taslak");
  assert.equal(P.DB_SURUM, 1);
  assert.equal(P.DEPO, "taslak");
  assert.ok(TDB.includes("DB_AD='smc-aivideo-taslak',DB_SURUM=1"));
  assert.ok(TDB.includes("indexedDB.open(DB_AD,DB_SURUM)"));
  assert.ok(TDB.includes("createObjectStore('taslak',{keyPath:'id'})"));
  assert.ok(!AV.includes("indexedDB.open(") && !AV.includes("smc-aivideo-taslak"), "aivideo.js depoya kendisi bağlanmaz");
  assert.ok(KAYNAK.includes("createObjectStore(DEPO,{keyPath:'id'})"));
  assert.ok(KAYNAK.includes("'readonly'") && !/'readwrite'|\.put\(|\.delete\(|deleteDatabase/.test(KAYNAK), "modül yalnız okur");
  assert.ok(KAYNAK.includes("getItem('smc-yerel-sahip')"));
});

test("modül: yasak API ve ağ yok", () => {
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|new Function|confirm\(|alert\(|fetch\(|XMLHttpRequest|sendBeacon|import\(/.test(KAYNAK));
  assert.ok(!/[​-‏‪-‮⁦-⁩]/.test(KAYNAK), "kaynakta çıplak bidi karakteri yok");
});

test("aivideo.js: (E1r) açılışta başlangıç formu + son taslaklar listesi; ?taslak ile o proje açılır, Yeni oluştur, URL parametreleri", () => {
  assert.ok(/cipYaz\(kalan\);otoAc\(\);/.test(AV), "studyoKur otoAc ile biter");
  const p = kes(AV, "function otoParam(");
  for (const k of ["'taslak'", "'draft'", "'yeni'", "'new'"]) assert.ok(p.includes(k), k);
  assert.ok(p.includes("history.replaceState("), "parametre adres çubuğundan silinir");
  assert.ok(p.includes("w.location.hash"), "#ornek korunur");
  assert.ok(p.includes("/^[A-Za-z0-9_-]{8,64}$/"), "id deseni");
  const o = kes(AV, "function otoAc(");
  assert.ok(o.includes("if(otoYapildi){baslangic();return}otoYapildi=true"), "sayfa başına bir kez");
  assert.ok(o.includes("r.yeni||!r.var_||!w.indexedDB"), "E1r: parametresiz açılış son projeye atlamaz, başlangıç formu");
  assert.ok(o.includes("setTimeout(") && o.includes("4000"), "takılırsa seçim ekranı");
  assert.ok(o.includes("acTaslak(t,true"), "otomatik açılışta odak zorlanmaz");
  for (const s of ["Proje açıldı · ", "Project opened · ", "İstenen proje bu cihazda bulunamadı. ", "The requested project was not found on this device. ", "aşağıdaki son projelerden", "recent projects below"]) assert.ok(o.includes(s), s);
  assert.ok(!AV.includes("Son projen açıldı") && !AV.includes("Your latest project opened"), "son projeye otomatik atlama kalktı");
  assert.ok(kes(AV, "function otoNot(").includes("duyur(m)"), "aria-live duyurusu");
  assert.ok(/function goster\(fn,sessiz\)/.test(AV));
  const y = kes(AV, "function yeniOlustur(");
  assert.ok(y.indexOf("kayitIptal()") < y.indexOf("taslakKaydet()") && y.indexOf("taslakKaydet()") < y.indexOf("baslangic()"), "önce kaydet, sonra seçim ekranı");
  // kit .btn-ana'yı data-ck-birincil yoksa nötrler; sayfanın birincili Dışa aktar kalır; AX10 (A 7.3): "Yeni oluştur" nötr btn-cizgi, dar ekranda aynı iş "Diğer" menüsünde
  assert.ok(AV.includes("yo=T('Yeni oluştur','Create new')") && AV.includes("dugme(yo,'btn-cizgi btn-kucuk av-yeni av-ust-genis',yeniOlustur)") && AV.includes("ustDiger([[yo,yeniOlustur],[ty,taslaklar]])"), "üst satırda Yeni oluştur + dar ekran menüsü");
  assert.equal((AV.match(/T\('Yeni oluştur','Create new'\)/g) || []).length, 1, "tek Yeni oluştur metni (açılış notu ayrı düğme eklemez)");
  const n = kes(AV, "function otoNot(");
  assert.ok(!n.includes("dugme(") && n.includes(".av-ust > .av-eylem"), "not düzenleyicinin eylem satırının hemen üstüne");
  assert.ok(o.includes("Projelerin kontrol ediliyor…") && !o.includes("Son proje yükleniyor"), "nötr yer tutucu");
  assert.ok(/setTimeout\(function\(\)\{if\(!karar\)alan\.appendChild\(yer\)\},300\)/.test(o) && o.includes("clearTimeout(zYer)"), "yer tutucu gecikmeli, karar verilince iptal");
  // bekleyen otomatik kayıt kaybolmaz: ekran değişimi, yeni düzenleyici, sekme gizlenmesi, sayfadan çıkış
  assert.ok(kesY(TDB, "function kayitBosalt(").includes("clearTimeout(zKayit);zKayit=0;if(ac())taslakKaydet()"));
  assert.ok(kesY(TDB, "function kayitIptal(").includes("clearTimeout(zKayit);zKayit=0") && !kesY(TDB, "function kayitIptal(").includes("taslakKaydet"), "kayitIptal kaydetmez");
  assert.ok(/function goster\(fn,sessiz\)\{\s*kayitBosalt\(\);/.test(AV), "goster önce bekleyen kaydı yazar");
  assert.ok(/function duzenleyici\(o,sessiz\)\{\s*kayitBosalt\(\);var eb=P&&P\.logoBmp;P=\{/.test(AV), "P değişmeden önce yazılır (F10 U1: eski logo bitmap'i kapatılmak üzere tutulur)");
  assert.ok(AV.includes("function gizlen(){if(d.hidden){oynatDur();kayitBosalt()}}"));
  assert.ok(kes(AV, "function studyoKur(").includes("addEventListener('pagehide',kayitBosalt)"));
  assert.ok(!AV.includes("setTimeout(taslakKaydet,800)") && (AV.match(/kayitZamanla\(\)/g) || []).length === 3); // degisti + sesDegisti + F9A logo ayarDegisti
  assert.ok(TDB.includes("KAYIT_MS=800") && kesY(TDB, "function kayitZamanla(").includes("clearTimeout(zKayit);zKayit=setTimeout(kayitZ,KAYIT_MS)"), "800 ms otomatik kayıt");
  assert.ok(AV.includes("clearTimeout(zKalite);kayitIptal();clearTimeout(zSes);"), "düzenleyici kapanınca bekleyen kayıt zamanlayıcısı düşer");
  // eski düzenleyicinin geç gelen kayıt sonucu yeni düzenleyiciye yazılmaz
  const k = kesY(TDB, "function taslakKaydet(");
  assert.ok(k.includes("var P=ac();if(!P||!w.indexedDB)return;var p=P;") && !k.includes("if(P&&P.kayitDurum)") && (k.match(/ac\(\)===p&&p\.kayitDurum/g) || []).length === 2);
  assert.ok(!AV.includes("'Yeni proje'"), "eski 'Yeni proje' düğmesi kalmadı");
  /* E1r §10.1: "Son projeye dön" yerine formun altında en çok 3 son taslak (düğme + tarih) */
  assert.ok(!AV.includes("Son projeye dön: ") && !AV.includes("Back to latest project: "));
  assert.ok(AV.includes("T('Son projeler','Recent projects')") && AV.includes("l.slice(0,3)") && AV.includes("T('Projeyi aç: ','Open project: ')"));   // AX16 (A 11.3): nesnenin adı proje
  assert.ok(AV.includes("s.appendChild(f);s.appendChild(sonL);"), "son taslaklar başlangıç formunun hemen altında");
  assert.ok(AV.split("\n").length <= 900);
});

for (const [d, H] of Object.entries(SAYFA)) {
  const TR = d === "tr";
  test(`gecmis ${d}: AI Video projeleri bölümü iskeleti`, () => {
    const s = H.indexOf('<section class="av-projeler" id="av-projeler" aria-labelledby="h-avp" hidden>');
    assert.ok(s > 0);
    assert.ok(s < H.indexOf('id="kayitlar"'), "sunucu kayıtlarından önce");
    assert.ok(H.includes(`<h2 id="h-avp" aria-describedby="avp-sayac">${TR ? "AI Video projeleri" : "AI Video projects"} <span class="ck-rozet avp-sayac" id="avp-sayac" aria-hidden="true" hidden></span></h2>`), "igux1: başlıkta n / 10 rozeti");
    assert.ok(H.includes('<ul class="rows gc-rows avp-liste" id="avp-liste">'), "igux6: satır ailesi (studyo.css .rows)");
    assert.ok(H.includes(`id="avp-yeni" href="${TR ? "/ai-video?yeni=1" : "/en/ai-video?new=1"}"`));
    assert.ok(H.includes(`id="avp-olustur" href="${TR ? "/ai-video?yeni=1" : "/en/ai-video?new=1"}"`));
    assert.ok(H.includes(TR ? "AI Video projelerin yalnız bu tarayıcıda durur" : "live only in this browser"), "AV 14: saklama cümlesi AI Video sayfasıyla aynı (ayrıntı: aivideo-av14-gecmis.test.mjs)");
    assert.ok(/<div class="avp-bos" id="avp-bos" hidden>/.test(H));
    /* igux8: AI Video seçeneği "Tür" listesinde betikle kurulur (turKur, id tur-aivideo); sayfada yalnız boş panel */
    assert.ok(H.includes('id="gc-tur-p" hidden></div>') && !H.includes('id="p-aivideo"'));
    assert.equal((H.match(/<h1[\s>]/g) || []).length, 1);
    const m = H.indexOf('/assets/aivideo-projeler.js?v=f5" defer'), h = H.indexOf('/assets/smc-hesap.js?v=f100" defer');
    assert.ok(m > 0 && h > m, "modül smc-hesap.js'ten önce (defer)");
    /* AX18 (A 12.1): silme + Geri al sözleşmesi (SmcAvTaslakYaz) projeler modülünden hemen önce yüklenir */
    assert.ok(H.includes('<script src="/assets/aivideo-taslak-yaz.js?v=f5" defer></script>\n<script src="/assets/aivideo-projeler.js?v=f5" defer></script>'), "taslak-yaz → projeler sırası");
    assert.ok(!/\/assets\/aivideo\.js/.test(H), "geçmiş sayfası motoru yüklemez");
    assert.ok(!/style=|<script>(?!<)/.test(H.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "")), "satır içi stil/betik yok");
  });
}

test("smc-hesap.js: AI Video bölümü yalnız DOM API, ağ yok, filtreyle uyumlu", () => {
  const c = kes(HESAP, "function avCiz(");
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|fetch\(|api\(/.test(c));
  assert.ok(c.includes("style.setProperty('--avp-r',h)") && c.includes("AV_HEX.test(h)"), "renk yalnız doğrulanmış hex ile");
  assert.ok(c.includes("'aria-label':t('Aç: {k}',{k:ad})"));
  assert.ok(c.includes("'?draft=':'?taslak='"));
  assert.ok(c.includes("plat==='aivideo'"));
  const y = kes(HESAP, "function yenile(");
  /* igux2: AI Video kipine geçiş liste meşguliyetini de kaldırır (listeMesgul(false)) */
  assert.ok(/if\(ORNEK\|\|plat==='aivideo'\)\{clearTimeout\(araZ\);gecmisIstek\+\+;listeMesgul\(false\);gecmisCiz\(\);return\}[\s\S]*?avCiz\(\);/.test(y), "AI Video süzgeci sunucuya gitmez (uçuştaki yanıt bayat, igux1 inceleme)");
  assert.ok(y.indexOf("plat==='aivideo'") < y.indexOf("taslakGetir("));
  // AI listesi açılışta değil, oturum + sahip etiketi (sahipBak) sonrası gecmisYukle'de okunur
  assert.ok(!kes(HESAP, "function gecmisKur(").includes("avYukle()"), "oturumdan önce yerel liste okunmaz");
  const gy = kes(HESAP, "function gecmisYukle(");
  assert.ok(gy.indexOf("avYukle();") >= 0 && gy.indexOf("avYukle();") < gy.indexOf("if(ORNEK)"));
  // sunucu boşken tek boş durum; sonuç sayısı AI eşleşmelerini de söyler
  /* AX18: son AI projesi silinince sunucu listesi de boşsa tek boş durum geri gelir */
  /* igux8 inceleme 2: süzgeç suzgecGoster ile gizlenir (odak formdaysa boş duruma geçer) */
  assert.ok(c.includes("if(sunucuBos){var avVar=avListe.length>0;$('#gecmis-bos').hidden=avVar;suzgecGoster(avVar);if(!avVar)s.hidden=true}"));
  assert.ok(c.includes("sy=[sonSay,ek].filter(Boolean).join(' · ')") && c.includes("bulYaz(sy);"), "sayacı bulYaz yazar (igux3 inceleme 1)");
  assert.ok(kes(HESAP, "function gecmisCiz(").includes("say.textContent=sonSay;sunucuBos=bos;"));
  assert.ok(y.includes("sonSay='';"), "süzgeç değişince eski sayı taşınmaz");
  assert.ok(kes(HESAP, "function avModul(").includes("window.indexedDB"), "IndexedDB yoksa bölüm gizli");
  assert.ok(kes(HESAP, "function avHref(").includes("#ornek"), "ORNEK modunda #ornek taşınır");
  for (const k of ['"AI Video projeleri"', '"{n} AI Video projesi"', '"Aç: {k}"', '"{n} sahne"']) assert.ok(HESAP.includes(k + ":"), "EN: " + k);
});

test("smc-hesap.css: AI Video bölümü kit belirteçleriyle", () => {
  const satir = HESAP_CSS.split("\n").filter((l) => /\.av-projeler|\.avp/.test(l));
  assert.ok(satir.length >= 10);
  for (const l of satir) {
    /* igux7 inceleme 6: @media bloğu içindeki girintili satırlar da aynı kapsamda */
    assert.ok(l.trimStart().startsWith('body[data-sayfa="gecmis"] .st-icerik '), l);
    assert.ok(!/#[0-9a-f]{3,8}\b|z-index|\d+px(?!\))/i.test(l.replace(/1px solid|1px dashed/g, "")), l);
  }
  assert.ok(HESAP_CSS.includes("background:var(--avp-r)"));
});

/* F9A: taslak kaydı logo ayarını {boyut, konum} logo blob'unun yanında saklar; F9 öncesi (ayarsız) kayıtlar varsayılana düşer */
test("F9A logoAyar: özet ayarlı/ayarsız kayıtta aynı; taslak kaydı yazar, okurken temizler, açınca düzenleyiciye geçer", () => {
  const eski = P.ozet(kayit(), "s1");
  assert.deepEqual(P.ozet(kayit({ logoAyar: { boyut: 35, konum: "sag-ust" } }), "s1"), eski);
  assert.deepEqual(P.ozet(kayit({ logoAyar: "bozuk" }), "s1"), eski);
  assert.ok(!("logoAyar" in eski), "özet logo ayarı sızdırmaz");
  const oku = kesY(TDB, "function kayitOku(");
  assert.ok(oku.includes("logoAyar:logoAyarAl(x.logoAyar)"), "kayitOku logo ayarını temizler");
  const yaz = kesY(TDB, "function taslakKaydet(");
  assert.ok(yaz.includes("logoAyar:logoAyarAl(P.logoAyar)"), "taslakKaydet logo ayarını yazar");
  assert.ok(kes(AV, "function acTaslak(").includes("logoAyar:t.logoAyar"), "acTaslak ayarı düzenleyiciye geçirir");
  assert.ok(kes(AV, "function duzenleyici(").includes("logoAyar:logoAyarAl(o.logoAyar)"), "düzenleyici ayarı temizler");
  assert.ok(kes(AV, "function logoAyarAl(").includes("D.logoAyar(x)"), "temizleme SmcAvDisa.logoAyar ile");
  /* gerçek temizleyici: eski kayıt (alan yok), bozuk ve geçerli değerler */
  const D = req("../../sites/app.socialmediacorner.co/assets/aivideo-disa.js");
  assert.deepEqual(D.logoAyar(kayit().logoAyar), { boyut: 20, konum: "sol-alt" });
  assert.deepEqual(D.logoAyar({ boyut: "35", konum: "<b>" }), { boyut: 20, konum: "sol-alt" });
  assert.deepEqual(D.logoAyar({ boyut: 35, konum: "sag-ust" }), { boyut: 35, konum: "sag-ust" });
});

test("çocuk proje etiketi", () => {
  const eb = kayit(), ebOnce = JSON.stringify(eb);
  const tv = { tur: "gelistir", ebeveyn_id: eb.id, ebeveyn_ad: "  Kampanya  " };
  const cocuk = kayit({ id: "cocukZ9y8x7", tv });
  const o = P.ozet(cocuk, "s1");
  assert.equal(o.tur, "gelistir"); assert.equal(o.ebeveyn_id, eb.id); assert.equal(o.ebeveyn_ad, "Kampanya");
  assert.equal(P.etiket(o, false), "Geliştirilmiş · Kampanya");
  assert.equal(P.etiket(o, true), "Improved · Kampanya");
  assert.equal(P.etiket(cocuk, false), "Geliştirilmiş · Kampanya", "ham kayıt da (tv) okunur");
  assert.equal(P.etiket(kayit({ tv: { tur: "benzer", ebeveyn_id: eb.id } }), true), "Similar");
  assert.equal(P.etiket(kayit({ tv: { tur: "benzer", ebeveyn_id: eb.id, ebeveyn_ad: "A" } }), false), "Benzeri · A");
  /* ebeveyn bozulmaz: düz kaydın özeti F11 ile birebir, etiketi boş */
  assert.deepEqual(P.ozet(eb, "s1"), { id: "abcdefgh1234", baslik: "Kampanya", sahne: 3, oran: "9:16", sure: 30, tarih: 1000, renkler: ["#0b1020", "#8aa6ff", "#eef2ff"], dil: "tr" });
  assert.equal(P.etiket(P.ozet(eb, "s1"), false), "");
  assert.equal(JSON.stringify(eb), ebOnce);
  /* güvenilmez tv yok sayılır */
  for (const t of [null, "x", { tur: "gelistir" }, { tur: "gelistir", ebeveyn_id: "<img src=x>" }, { tur: "sil", ebeveyn_id: eb.id }]) {
    const z = P.ozet(kayit({ tv: t }), "s1");
    assert.equal("tur" in z, false, JSON.stringify(t)); assert.equal(P.etiket(z, false), "");
  }
  assert.equal(P.ozet(kayit({ tv: { tur: "gelistir", ebeveyn_id: eb.id, ebeveyn_ad: "x".repeat(300) } }), "s1").ebeveyn_ad.length <= 80, true);
  /* sıralama çocuk ve ebeveyni ayrı satır tutar */
  assert.deepEqual(P.sirala([eb, cocuk], "s1").map(x => x.id).sort(), ["abcdefgh1234", "cocukZ9y8x7"]);
});
