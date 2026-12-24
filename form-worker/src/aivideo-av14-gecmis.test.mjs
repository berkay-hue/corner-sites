// node --test src/aivideo-av14-gecmis.test.mjs — AI Video UX bölüm 14: Geçmiş › AI Video projeleri (B15; O6, O13, O15).
// 1) Saklama metni: Geçmiş'teki AI Video cümlesi AI Video sayfasındakiyle (aivideo-taslak-liste.js M.sakla) birebir aynı (TR + EN);
//    3 günlük kural "Stüdyo taslakları" diye bölümünü söyler; süzgeç değişince gizlenip açılmaz (dar ekranda şerit parmağın altında kaymaz).
// 2) Satır tıklaması: smc-hesap.js avCiz sahte DOM'da çalıştırılır (silme kapalıyken; AX18 Sil düğmesi: aivideo-ax18-gecmis-sil.test.mjs) — satırda tek etkileşimli öğe (başlık bağlantısı), iç içe yok,
//    "Aç" yalnız görsel (aria-hidden span), ayrıntı aria-describedby ile; CSS ::after satırı kaplar.
// 3) 390 filtre: ≤768 px'te tür segmenti tek satır + yatay kaydırma (eski 6/3 sütunlu ızgarayı ezer), seçili tür nötr.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const TL = req("../../sites/app.socialmediacorner.co/assets/aivideo-taslak-liste.js");
const HESAP = oku("assets/smc-hesap.js");
const CSS = oku("assets/smc-hesap.css");
const SAYFA = { tr: oku("hesap/gecmis.html"), en: oku("en/hesap/history.html") };

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  let j = src.indexOf("{", i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue } if (c === q) q = null; continue }
    if (c === "'" || c === '"' || c === "`") { q = c; continue }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + bas);
}
/* igux3: Stüdyo saklama cümlesi süzgeç satırında (p.saklama#gc-saklama, #sonuc-say'ın yanında) */
const metinAl = (H, sinif) => { const m = H.match(new RegExp(`<p class="${sinif}" id="gc-saklama">([^<]+)`)); assert.ok(m, sinif); return m[1]; };
/* igux1: AI Video saklama cümlesi kit bilgi kutusunda (div.ck-uyari.avp-not > .ck-uyari__govde > p.ck-uyari__metin) */
const avNotAl = (H) => { const m = H.match(/<div class="ck-uyari avp-not" id="avp-not"><div class="ck-uyari__govde"><p class="ck-uyari__baslik" id="avp-dolu" hidden><\/p><p class="ck-uyari__metin">([^<]+)<\/p><\/div><\/div>/); assert.ok(m, "avp-not kutusu"); return m[1]; };

/* ---------- 1) saklama metni ---------- */
for (const [d, H] of Object.entries(SAYFA)) {
  test(`AV 14 saklama ${d}: AI Video cümlesi AI Video sayfasıyla birebir aynı, 3 gün yalnız Stüdyo'da`, () => {
    const av = TL.M[d].sakla;
    assert.ok(av && av.length > 20);
    assert.equal(avNotAl(H), av, "Geçmiş › AI Video projeleri = aivideo-taslak-liste.js M." + d + ".sakla");
    const st = metinAl(H, "saklama");
    assert.equal(st, d === "tr" ? "Stüdyo taslakları 3 gün saklanır." : "Studio drafts are kept for 3 days.", "3 günlük kural Stüdyo taslaklarına ait (igux3: süzgecin altındaki sonuç satırında kısa cümle; AI projeleri kapsamaz)");
    /* AI Video bölümünde 3 gün / sunucu ifadesi yok; 3 gün yalnız süzgeç satırı (.saklama), "taslak yok + AI var" notu ve Stüdyo boş durumunda */
    const bolum = H.slice(H.indexOf('<section class="av-projeler"'), H.indexOf('id="kayitlar"'));
    assert.ok(!/3 gün|3 days|sunucu|server/.test(bolum), "AI Video bölümü çelişkili saklama metni içermez");
    const uc = (H.match(/3 gün|3 days/g) || []).length;
    assert.equal(uc, 3, "3 gün: .saklama + #taslak-yok notu + Stüdyo boş durumu");
    assert.ok(H.slice(H.indexOf('id="gecmis-bos"')).match(d === "tr" ? /Stüdyo’da ürettiğin her taslak[^<]*3 gün/ : /in Studio[^<]*3 days/));
  });
}
test("AV 14 saklama (igux3): Stüdyo saklama cümlesini yalnız avCiz yönetir — AI Video süzgecinde gizli, öteki her durumda görünür (satır yüksekliği ayrılı)", () => {
  assert.ok(kes(HESAP, "function avCiz(").includes("$('.saklama').hidden=yalniz;"));
  assert.equal((HESAP.match(/\$\('\.saklama'\)/g) || []).length, 1, ".saklama tek yerde yönetilir");
  assert.ok(!HESAP.includes("$('.saklama').hidden=bos;"), "sunucu boşken artık gizlenmez");
  assert.match(CSS, /\.st-icerik \.sonuc-satir\{[^}]*min-height:var\(--ck-lh-13\)/, "saklama gizliyken de sonuç satırı yüksekliği ayrılı");
});

/* ---------- 2) satır tıklaması: avCiz sahte DOM'da ---------- */
class E {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.attrs = {}; this.hidden = false; this.className = ""; this._t = ""; const st = {}; st.setProperty = (k, v) => { st[k] = v; }; this.style = st; }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  set textContent(v) { this._t = String(v); this.children = []; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); }
  hepsi() { return this.children.flatMap((c) => [c, ...c.hepsi()]); }
}
function calistir({ plat = "aivideo", dil = "tr", liste }) {
  const d = { createElement: (t) => new E(t), createElementNS: (n, t) => new E(t) };
  const S = {};
  for (const k of ["#av-projeler", "#avp-liste", "#avp-bos", "#avp-yeni", "#avp-olustur", "#kayitlar", "#sonuc-say", "#bulunamadi", "#daha", "#f-suzgec", "#gecmis-bos", ".saklama"]) S[k] = new E("div");
  const $ = (s) => S[s];
  const EN = JSON.parse(kes(HESAP, "var EN=").slice("var EN=".length));
  const kaynak = [kes(HESAP, "function el("), kes(HESAP, "function t("), kes(HESAP, "function LOC("), kes(HESAP, "function avModul("), kes(HESAP, "function avHref("),
    kes(HESAP, "function avSayi("), kes(HESAP, "function tarihNesne("), kes(HESAP, "function goreTarih("), kes(HESAP, "var TIKON="), kes(HESAP, "function avCiz("), kes(HESAP, "function avYeniAcik("), kes(HESAP, "function avYeniYaz("), kes(HESAP, "function avSayacCiz("), kes(HESAP, "function avSilinir("), kes(HESAP, "function bulYaz("),
    /* igux4: Diğer menüsü yardımcıları (silme kapalıyken menü kurulmaz) */
    kes(HESAP, "function ikonYap("), kes(HESAP, "function digerOge("), kes(HESAP, "function digerKur("), kes(HESAP, "function digerBagla(")].join("\n");
  const f = new Function("d", "$", "EN", "dil", "plat", "q", "avListe", "sonSay", "sunucuBos", "ORNEK", "MOCKHOST", "yol", "window",
    "var SVGNS='http://www.w3.org/2000/svg',AV_ID=/^[A-Za-z0-9_-]{8,64}$/,AV_HEX=/^#[0-9a-f]{6}$/,AV_ORAN=/^\\d{1,2}:\\d{1,2}$/,AV_SINIR=10;\n" + kaynak + "\navCiz();");
  const window = { SmcAvProjeler: { liste() {} }, indexedDB: {} };
  f(d, $, EN, dil, plat, "", liste, "", false, false, false, (a) => (a === "aivideo" ? (dil === "en" ? "/en/ai-video" : "/ai-video") : "/"), window);
  return S;
}
const LISTE = [
  { id: "avtest0001", baslik: "Haftalık rapor tek ekranda", sahne: 7, oran: "9:16", sure: 30, tarih: 1766400000000, renkler: ["#15120e", "#ffb71b", "#fbf6ee"] },
  { id: "avtest0002", baslik: "Kampanya", sahne: 1, oran: "1:1", sure: 15, tarih: 1766300000000, renkler: ["#062a33"] },
];
const ETKILESIMLI = new Set(["A", "BUTTON", "INPUT", "SELECT", "TEXTAREA", "SUMMARY"]);
for (const dil of ["tr", "en"]) {
  test(`AV 14 satır ${dil}: tek etkileşimli öğe = başlık bağlantısı; Aç görsel; ayrıntı describedby`, () => {
    const S = calistir({ dil, liste: LISTE });
    const ul = S["#avp-liste"]; assert.equal(ul.children.length, 2);
    ul.children.forEach((li, i) => {
      const x = LISTE[i], tum = li.hepsi();
      const etk = tum.filter((e) => ETKILESIMLI.has(e.tagName) || (e.getAttribute("tabindex") != null && e.getAttribute("tabindex") !== "-1"));
      assert.equal(etk.length, 1, "satırda tek etkileşimli öğe");
      const a = etk[0];
      assert.equal(a.tagName, "A"); assert.equal(a.className, "avp-bag");
      assert.equal(a.parentNode.tagName, "H3", "bağlantı başlığın içinde");
      assert.equal(a.textContent, x.baslik, "görünür ad = başlık");
      assert.equal(a.getAttribute("href"), (dil === "en" ? "/en/ai-video?draft=" : "/ai-video?taslak=") + x.id);
      assert.equal(a.getAttribute("aria-label"), (dil === "en" ? "Open: " : "Aç: ") + x.baslik, "ad 'Aç' ile başlar, görünür başlığı içerir");
      assert.ok(!a.hepsi().some((e) => ETKILESIMLI.has(e.tagName)), "iç içe etkileşim yok");
      const u = tum.find((e) => /\bavp-ust\b/.test(e.className));
      assert.match(u.className, /\brw-m\b/, "igux6: meta satır ailesinin .rw-m'i");
      assert.equal(a.getAttribute("aria-describedby"), u.getAttribute("id"));
      assert.equal(u.getAttribute("id"), "avp-u-" + x.id);
      const ac = tum.find((e) => /\bavp-ac\b/.test(e.className));
      assert.equal(ac.tagName, "SPAN"); assert.equal(ac.getAttribute("aria-hidden"), "true");
      assert.equal(ac.textContent, dil === "en" ? "Open" : "Aç");
      assert.match(ac.className, /\bbtn-cizgi\b/, "Aç amber değil (çok satırda tek amber kuralı)");
      assert.ok(!/btn-ana|data-birincil/.test(ac.className + JSON.stringify(ac.attrs)));
      /* igux6: renk şeridi .rw-i kutusunda AI Video ikonunun üstünde küçük kapak; kutu dekoratif */
      const ic = li.children[0]; assert.equal(ic.className, "rw-i gc-tur gc-av"); assert.equal(ic.getAttribute("aria-hidden"), "true");
      assert.equal(ic.children[0].tagName, "SVG", "ikon önce (kapak yoksa ya da forced-colors'ta görünen)");
      const sr = ic.children[1]; assert.equal(sr.className, "avp-serit gc-renk"); assert.equal(sr.children.length, x.renkler.length);
    });
    assert.equal(S[".saklama"].hidden, true, "igux3: AI Video süzgecinde Stüdyo saklama cümlesi görünmez (yalnız bölümün kendi saklama kutusu)");
  });
}
test("AV 14 satır: Tümü süzgecinde Stüdyo saklama cümlesi görünür (igux3)", () => {
  const S = calistir({ plat: "hepsi", liste: LISTE });
  assert.equal(S[".saklama"].hidden, false);
  assert.equal(S["#avp-liste"].children.length, 2);
});
test("AV 14 satır: güvenilmez id'li kayıt çizilmez, describedby id'si yalnız doğrulanmış id'den", () => {
  const S = calistir({ liste: [{ id: 'x" onclick="1', baslik: "Kötü" }, LISTE[0]] });
  assert.equal(S["#avp-liste"].children.length, 1);
  assert.ok(!/innerHTML|insertAdjacentHTML/.test(kes(HESAP, "function avCiz(")));
});
test("AV 14 satır CSS: başlık bağlantısının ::after'ı satırı kaplar, odak halkası satır içinde, Aç tıklamayı geçirir", () => {
  const k = (s) => { const i = CSS.indexOf(s); assert.ok(i >= 0, s); return CSS.slice(i, CSS.indexOf("}", i) + 1); };
  const bolum = CSS.slice(CSS.indexOf("AV 14 — Geçmiş › AI Video projeleri"));
  assert.ok(bolum.length > 200, "AV 14 bölümü dosya sonunda");
  assert.match(k('body[data-sayfa="gecmis"] .st-icerik .gc-rows>.rw{'), /position:relative/, "igux6: satır ailesi (AI listesi de .gc-rows)");
  assert.match(k('body[data-sayfa="gecmis"] .st-icerik .avp-bag::after{'), /content:"";position:absolute;inset:0/);
  assert.match(k('body[data-sayfa="gecmis"] .st-icerik .avp-bag:focus-visible::after{'), /outline:var\(--odak-kalin\) solid var\(--focus\);outline-offset:calc\(var\(--odak-kalin\) \* -1\)/);
  assert.match(k('body[data-sayfa="gecmis"] .st-icerik .avp-ac{'), /pointer-events:none/);
  assert.ok(!/z-index/.test(bolum), "katman sırası gerekmez");
  assert.match(bolum, /@media \(hover:hover\) and \(pointer:fine\)\{\nbody\[data-sayfa="gecmis"\] \.st-icerik \.avp-liste>\.rw:hover\{background:var\(--yuzey-hover\)\}/);
  /* dokunmatikte basılma geri bildirimi: satır zemini (bağlantı ::after satırı kapladığı için :active bağlantıda) */
  assert.match(bolum, /@media \(pointer:coarse\)\{\nbody\[data-sayfa="gecmis"\] \.st-icerik \.avp-liste>\.rw:has\(\.avp-bag:active\)\{background:var\(--yuzey-hover\)\}/);
});

/* ---------- 3) 390 filtre ---------- */
test("AV 14 filtre CSS: ≤768 px tek satır + yatay kaydırma, eski 6/3 sütun ızgarasını ezer; seçili nötr", () => {
  const bolum = CSS.slice(CSS.indexOf("AV 14 — Geçmiş › AI Video projeleri"));
  const m = bolum.match(/@media \(max-width:768px\)\{([\s\S]*?)\n\}/);
  assert.ok(m, "AV 14 ≤768 bloğu");
  const seg = m[1].match(/\.suzgec \.segment\{([^}]*)\}/)[1];
  for (const p of ["display:flex", "flex-wrap:nowrap", "overflow-x:auto", "scrollbar-width:none", "width:100%"]) assert.ok(seg.includes(p), p);
  /* kaydırma ipucu: sağ kenar solar; sondaki boşluk solma payına eşit → kaydırma sonunda son seçenek ("AI Video") solmaz */
  assert.ok(seg.includes("padding-inline-end:var(--s6)") && seg.includes("mask-image:linear-gradient(to right,var(--ink) calc(100% - var(--s6)),transparent)"));
  assert.match(m[1], /\.suzgec \.secim label\{[^}]*flex:none[^}]*white-space:nowrap/);
  /* kaydırmalı şerit (overflow-x:auto) taşanı kırpar: odak halkası seçeneğin içine çizilir, dört kenarı da şerit içinde kalır */
  assert.match(m[1], /\.suzgec \.secim input:focus-visible\+label\{outline-offset:calc\(var\(--odak-kalin\) \* -1\)\}/);
  /* sıra: AV 14 bloğu eski ≤768/≤600 ızgara kurallarından sonra (aynı özgüllük, sonraki kazanır) */
  assert.ok(CSS.indexOf("grid-template-columns:repeat(3,minmax(0,1fr))") < CSS.indexOf("AV 14 — Geçmiş"));
  assert.ok(CSS.indexOf("grid-template-columns:repeat(6,minmax(0,1fr))") < CSS.indexOf("AV 14 — Geçmiş"));
  /* O6: seçili tür nötr — mürekkep çerçeve, amber/vurgu yok; zorunlu renklerde Highlight korunur */
  const secili = [...CSS.matchAll(/\.suzgec \.secim input:checked\+label\{([^}]*)\}/g)].map((x) => x[1]);
  assert.ok(secili.some((x) => x === "border-color:var(--ink)"));
  assert.ok(!secili.some((x) => /accent|amber|marka|brand|--ck-brand/.test(x)), "seçili durumda amber yok");
  const fc = bolum.match(/@media \(forced-colors:active\)\{([\s\S]*?)\n\}/)[1];
  assert.ok(fc.includes(".suzgec .secim input:checked+label{border-color:Highlight}"));
  assert.ok(bolum.indexOf("checked+label{border-color:var(--ink)}") < bolum.indexOf("@media (forced-colors:active)"), "Highlight sonra gelir");
});
for (const [d, H] of Object.entries(SAYFA)) {
  test(`AV 14 filtre ${d}: yedi tür yerel radyo olarak kalır (klavye okları, tek sekme durağı)`, () => {
    const seg = H.slice(H.indexOf('<div class="segment">'), H.indexOf("</fieldset>"));
    assert.equal((seg.match(/<input type="radio" id="p-[a-z]+" name="plat"/g) || []).length, 7);
    assert.ok(H.includes('/assets/smc-hesap.css?v=f51"') && H.includes('/assets/smc-hesap.js?v=f70" defer'));
  });
}
