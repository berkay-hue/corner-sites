// node --test src/aivideo-pro-genis.test.mjs — vpux40 (Berkay 26.12, ekran görüntüsü: "sağ taraf bomboş kalmış… yay o tarafa doğru").
// Geniş ekranda (≥861) Viral Pro gövdesi ana alanı doldurur: form iki sütun (panel ≥48rem), sonuç üç bölge ve bekleme ekranında geniş plan
// kartı (panel ≥58rem); şerit iki sekmede içerik kenarıyla hizalı. ≤860 ve 390 kuralları değişmez (yalnız ≥861 bloğu eklendi). Sekme
// paneline Tab'la gelinmediyse (boş yere tık, programla odak, ardından tuş) büyük mavi halka çıkmaz; Tab / Shift+Tab ile gelince görünür.
// DOM değişmez: form çocuklarının sırası, sonuç sağ sütununun sırası ve Ayrıntılar'ın son öğe olması (aivideo-pro-arayuz testleri) korunur.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const SITE = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = p => readFileSync(new URL(p, SITE), "utf8");
const PRO = oku("assets/aivideo-pro.css"), AV = oku("assets/aivideo.css"), KAPI = oku("assets/aivideo-vp-kapi.js");
const BOL = PRO.slice(PRO.indexOf("/* ---------- vpux40"));

test("vpux40 CSS: bölüm dosya sonunda, panel kapsayıcı sorgusu (dar menüde ana alan büyür), kurallar yalnız ≥861 bloğunda", () => {
  assert.ok(BOL.length > 0 && PRO.indexOf("/* ---------- vpux40") > PRO.indexOf("/* ---------- vpux37"), "son bölüm");
  assert.ok(BOL.includes("#avp-panel{container:avp-panel/inline-size}"));
  const m = BOL.indexOf("@media (min-width:861px){");
  assert.ok(m > 0, "≥861 bloğu");
  assert.ok(!/max-width:\s*860px/.test(BOL), "≤860 kuralına dokunulmaz (yapışkan çubuklar ve 390 düzeni aynı)");
  /* panel 800–860 px ekranda da ≥48rem olabilir: kapsayıcı sorguları ≥861 medya bloğunun içinde */
  assert.ok(BOL.indexOf("@container avp-panel (min-width:48rem)") > m && BOL.indexOf("@container avp-panel (min-width:58rem)") > m, "kapsayıcı sorguları medya bloğunun içinde");
  assert.ok(PRO.includes("#avp-panel>.avp-govde{width:100%;max-width:var(--olcu)}"), "AX3 tek ölçü kuralı ≤860 için yerinde");
});

test("vpux40: ≥861 gövde ve sonuç kartı --olcu'ya sıkışmaz; okunur satır form/bekleme cümlelerinde ve paylaşım kartında korunur", () => {
  const md = BOL.slice(BOL.indexOf("@media (min-width:861px){"));
  assert.ok(md.includes("#avp-panel>.avp-govde,.avp-govde>.avp-sonuc{max-width:none}"));
  assert.ok(md.includes(".avp-form>p,.avp-bekle-sag>p{max-inline-size:var(--olcu)}"));
  assert.ok(md.includes(".avp-sonuc>.avp-yayin{max-inline-size:var(--olcu)}"));
  assert.ok(AV.includes(".av-yazi{max-width:var(--olcu)"), "açıklama satırı 70ch");
  assert.ok(PRO.includes(".avp-ara-not{margin:0;max-width:var(--olcu)}"), "tur notu 70ch");
});

test("vpux40: panel ≥48rem form iki sütun — çok sütunlu akış, ikinci sütun Biçim satırında (Biçim yoksa Süre'de) başlar; DOM sırası aynı", () => {
  const c = BOL.slice(BOL.indexOf("@container avp-panel (min-width:48rem){"), BOL.indexOf("@container avp-panel (min-width:58rem){"));
  assert.ok(c.includes(".avp-form{display:block;column-count:2;column-gap:var(--g3)}"));
  assert.ok(c.includes(".avp-form>*{break-inside:avoid;margin-block:0 var(--s3)}"), "öğe sütunlar arasında bölünmez; ızgara aralığı üst-alt boşlukla");
  assert.ok(c.includes(".avp-form>:last-child{margin-block-end:0}"));
  assert.ok(c.includes(".avp-form>.avp-bicim-ac,.avp-form>.avp-sure-ac:not(.avp-bicim-ac~*){break-before:column;border-top:0;padding-top:0}"), "tek zorunlu kırılma: üçüncü sütun açılmaz");
  /* inceleme 7: tek biçim + boş süre listesinde (Biçim ve Süre satırı DOM'da yok) kırılma Ayrıntılar'da, o da yoksa açıklama satırında */
  assert.ok(c.includes(".avp-form>.avp-marka-ac:not(.avp-bicim-ac~*):not(.avp-sure-ac~*),.avp-form>.avp-form-bilgi:not(.avp-bicim-ac~*):not(.avp-sure-ac~*):not(.avp-marka-ac~*){break-before:column;border-top:0;padding-top:0}"), "yedek kırılma");
  /* inceleme 2: Projeler satırları 1280 px boyunca uzamaz: ≤~28rem kart ızgarası */
  assert.ok(c.includes(".avp-projeler-liste{grid-template-columns:repeat(auto-fill,minmax(min(100%,28rem),1fr))}"), "Projeler ızgarası");
  assert.ok(c.includes(".avp-ornek-cipler:not([hidden]){flex-wrap:wrap;overflow:visible}"), "Dene çipleri sarar (yatay tekerleksiz fare son çipe ulaşır)");
  /* ızgara aralığına göre yazılmış eksi paylar blok akışta komşu boşlukla aynı sonucu verir (s3 − s2 = s1; s3 − s3 = 0) */
  assert.ok(PRO.includes(".avp-bicim-ac+.avp-bicim-yardim{margin-block-start:calc(0px - var(--s2))}"));
  assert.ok(PRO.includes(".avp-sure-ac+.avp-marka-ac{margin-block-start:calc(0px - var(--s3))}"));
});

test("vpux40: panel ≥58rem sonuç üç bölge — Ayrıntılar sağ sütunun ikinci sütununda satırları kapsar, orta sütun öğeleri aralanmaz; bekleme plan kartı ≤32rem", () => {
  const c = BOL.slice(BOL.indexOf("@container avp-panel (min-width:58rem){"));
  assert.ok(c.includes(".avp-sonuc-sag{grid-template-columns:minmax(15rem,1fr) minmax(16rem,1fr);grid-template-rows:repeat(10,auto) 1fr;column-gap:var(--g3);row-gap:0}"));
  assert.ok(c.includes(".avp-sonuc-sag>*{grid-column:1}"));
  assert.ok(c.includes(".avp-sonuc-sag>*+*{margin-block-start:var(--s3)}"), "satır aralığı yerine üst boşluk: boş satırlar yer tutmaz");
  assert.ok(c.includes(".avp-sonuc-sag>.avp-ayrinti{grid-column:2;grid-row:1/-1;margin-block-start:0;border-top:0;padding-top:0}"), "son 1fr satırın boyunu yalnız Ayrıntılar taşır");
  assert.ok(c.includes(".avp-bekle-izgara{grid-template-columns:minmax(0,32rem) minmax(16rem,1fr)}"), "60 harflik plan satırı kesilmeden sığar");
  assert.ok(PRO.includes("@media (min-width:861px){.avp-sonuc-izgara{grid-template-columns:minmax(0,calc(min(70vh,36rem) * 9 / 16)) minmax(15rem,1fr)}}"), "önizleme sütunu aynı genişlikte");
});

test("vpux40 aivideo.css: ≥861 şerit (ve iskelet şerit) ana alanın tamamı; iskelet kuralı temel kuraldan sonra (aynı özgüllük); ≤860 değişmez", () => {
  assert.ok(AV.includes("@media (min-width:861px){.av-serit{max-width:none}}"));
  assert.ok(AV.includes(".av-serit{min-width:0;max-width:var(--olcu);margin-bottom:var(--g2)}"), "dar ekranda şerit eski ölçüde");
  const t = AV.indexOf(".av-isk-serit{display:none;"), g = AV.indexOf("@media (min-width:861px){.av-isk-serit{max-width:none}}");
  assert.ok(t > 0 && g > t, "iskelet şeridin geniş kuralı temel kuralı ezer");
});

test("vpux40 inceleme 3 (aivideo.css): ≥861 bekleme iskeleti form genişliğinde ve ≥48rem panelde iki sütun; kapı hata kutusu gövdedeki gibi tam genişlik; ≤860 değişmez", () => {
  assert.ok(AV.includes(".avp-yukle{display:grid;gap:var(--s3);width:100%;max-width:var(--olcu);min-width:0;padding-block:var(--s2)}"), "dar ekranda iskelet eski ölçüde");
  assert.ok(AV.includes("#avp-panel>.avp-durum-kutu{width:100%;max-width:var(--olcu)}"), "dar ekranda kapı hatası eski ölçüde");
  const t = AV.indexOf("#avp-panel>.avp-durum-kutu{width:100%;max-width:var(--olcu)}"), m = AV.indexOf("@media (min-width:861px){\n#avp-panel{container:avp-panel/inline-size}\n.avp-yukle,#avp-panel>.avp-durum-kutu{max-width:none}\n");
  assert.ok(m > t, "geniş kural temel kurallardan sonra (aynı özgüllük)");
  const b = AV.slice(m, AV.indexOf("}}}", m) + 3);
  assert.ok(b.includes("@container avp-panel (min-width:48rem){"), "eşik formla aynı (Pro stili yüklenmeden de kapsayıcı tanımlı)");
  assert.ok(b.includes(".avp-yukle>.av-bas-sol{grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-flow:row dense;column-gap:var(--g3)}"));
  assert.ok(b.includes(".avp-yukle>.av-bas-sol>:nth-child(-n+2){grid-column:1}") && b.includes(".avp-yukle>.av-bas-sol>:nth-child(n+3){grid-column:2}"), "solda etiket + istem, sağda satırlar + Başlat");
  assert.ok(KAPI.includes("['metin ck-iskelet--w60', 'metin av-isk-alan', 'satir ck-iskelet--w80', 'satir ck-iskelet--w40', 'satir av-isk-dugme']"), "iskelet çocukları beş (ikisi sol sütun)");
  assert.ok(PRO.includes(".avp-durum-kutu{justify-self:stretch}"), "gövdedeki hata kutusu tam genişlik: iki hata aynı hizada");
});

test("vpux40 aivideo.css: panel data-odak-sessiz taşıyınca :focus-visible halkası yok (iki sekme paneli); kit dosyası değişmez", () => {
  assert.ok(AV.includes("#aivideo-kok[data-odak-sessiz]:focus-visible,#avp-panel[data-odak-sessiz]:focus-visible{outline:none}"));
  assert.ok(AV.includes('#aivideo-kok[role="tabpanel"]:focus-visible{outline-offset:var(--ck-s4);border-radius:var(--ck-r)}'), "Tab'la gelince kit halkası");
  const kit = readFileSync(new URL("../../kit/panel/bilesenler.css", import.meta.url), "utf8");
  assert.ok(kit.includes(".ck-sekme-panel:focus-visible { outline-offset: var(--ck-s4); border-radius: var(--ck-r); }"), "kit kuralı yerinde");
  assert.ok(!kit.includes("odak-sessiz"));
});

/* vp-kapi vm'de: belge dinleyicileri toplanır, olaylar elle verilir */
function kapiOrtam() {
  const dinle = {};
  const el = id => ({ id, attrs: {}, setAttribute(k, v) { this.attrs[k] = String(v); }, removeAttribute(k) { delete this.attrs[k]; }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; } });
  const panel = el("avp-panel"), kok = el("aivideo-kok"), dugme = el("x");
  const document = {
    documentElement: { getAttribute: () => "tr" }, title: "AI Video",
    getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
    addEventListener: (ad, fn, yakala) => { (dinle[ad] ||= []).push({ fn, yakala: !!yakala }); },
  };
  const window = { sessionStorage: { getItem: () => null }, localStorage: { getItem: () => null }, addEventListener() {} };
  vm.runInContext(KAPI, vm.createContext({ window, document, setTimeout, clearTimeout, JSON, Object, Array }));
  const ver = (ad, e) => { for (const x of dinle[ad] || []) x.fn(e); };
  return { dinle, panel, kok, dugme, ver };
}

test("vpux40 vp-kapi: odak panele Tab'la gelmediyse data-odak-sessiz; Tab / Shift+Tab ile gelince yok; odak gidince kalkar; başka öğeye dokunulmaz", () => {
  const O = kapiOrtam();
  assert.ok(O.dinle.keydown.some(x => x.yakala) && O.dinle.pointerdown.some(x => x.yakala) && O.dinle.mousedown.some(x => x.yakala), "yakalama evresinde (bileşen durdursa da)");
  for (const p of [O.panel, O.kok]) {
    O.ver("pointerdown", {}); O.ver("focusin", { target: p });   // boş yere fareyle tık
    assert.equal(p.getAttribute("data-odak-sessiz"), "", p.id + " fareyle");
    O.ver("keydown", { key: "ArrowDown" });   // ardından ok tuşu: Chrome :focus-visible açar, öznitelik kalır
    assert.equal(p.getAttribute("data-odak-sessiz"), "", p.id + " tuştan sonra da sessiz");
    O.ver("focusout", { target: p });
    assert.equal(p.getAttribute("data-odak-sessiz"), null, p.id + " odak gidince kalkar");
    O.ver("keydown", { key: "Tab", shiftKey: true }); O.ver("focusin", { target: p });   // Shift+Tab ile geri gelindi
    assert.equal(p.getAttribute("data-odak-sessiz"), null, p.id + " Tab ile halka görünür");
    O.ver("focusout", { target: p });
    O.ver("keydown", { key: "Enter" }); O.ver("focusin", { target: p });   // sekmede Enter → programla odak
    assert.equal(p.getAttribute("data-odak-sessiz"), "", p.id + " programla odak sessiz");
    O.ver("keydown", { key: "Tab" }); O.ver("focusin", { target: p });   // panel odaktayken yeniden Tab'la gelinirse öznitelik kalkar
    assert.equal(p.getAttribute("data-odak-sessiz"), null, p.id + " Tab sonrası");
    /* inceleme 6: Cmd+Tab ile uygulama değiştirip dönen klavye kullanıcısı halkayı kaybetmez (değiştirici tuş bayrağı düşürmez) */
    O.ver("focusout", { target: p }); O.ver("keydown", { key: "Meta" }); O.ver("focusin", { target: p });
    assert.equal(p.getAttribute("data-odak-sessiz"), null, p.id + " Meta sonrası halka kalır");
    for (const k of ["Shift", "Control", "Alt"]) { O.ver("focusout", { target: p }); O.ver("keydown", { key: k }); O.ver("focusin", { target: p }); assert.equal(p.getAttribute("data-odak-sessiz"), null, p.id + " " + k); }
    O.ver("focusout", { target: p }); O.ver("keydown", { key: "Escape" }); O.ver("focusin", { target: p });
    assert.equal(p.getAttribute("data-odak-sessiz"), "", p.id + " değiştirici olmayan tuş bayrağı düşürür");
  }
  O.ver("pointerdown", {}); O.ver("focusin", { target: O.dugme });
  assert.equal(O.dugme.getAttribute("data-odak-sessiz"), null, "panel dışındaki öğe");
  O.ver("focusin", { target: null }); O.ver("focusout", {});   // hedefsiz olay hata vermez
});

test("vpux42 ?v: vp-kapi p88 (VC p58) ai-video TR + EN; aivideo.css f71; eski sürümler yok", () => {
  assert.ok(KAPI.includes("var V = 'p54', VC = 'p58', VA = 'p80'"));
  assert.ok(KAPI.includes("vpux40 (p84→p86"));
  for (const h of ["ai-video.html", "en/ai-video.html"]) {
    const H = oku(h);
    assert.equal(H.split('<script src="/assets/aivideo-vp-kapi.js?v=p105" defer></script>').length - 1, 1, h);
    assert.equal(H.split('<link rel="stylesheet" href="/assets/aivideo.css?v=f74">').length - 1, 1, h);
    for (const e of ["aivideo-vp-kapi.js?v=p93", "aivideo-vp-kapi.js?v=p92", "aivideo-vp-kapi.js?v=p91", "aivideo-vp-kapi.js?v=p90", "aivideo-vp-kapi.js?v=p89", "aivideo-vp-kapi.js?v=p88", "aivideo-vp-kapi.js?v=p87", "aivideo-vp-kapi.js?v=p86", "aivideo-vp-kapi.js?v=p85", "aivideo-vp-kapi.js?v=p84", "aivideo.css?v=f68", "aivideo.css?v=f67"]) assert.ok(!H.includes(e + '"'), h + " " + e);
  }
});
