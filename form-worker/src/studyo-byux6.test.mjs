// node --test src/studyo-byux6.test.mjs — 27.12 Blog yazısı byux6 (byux YOL §1 byux6): tuval durumları (boş, bekleme, kota hatası, hata, duvar).
// Yalnız istemci (blog.html + en/blog.html, studyo-blog.css, studyo-blog.js). Kabuk (studyo-kabuk.js, studyo.css), DUVAR/HATA metinleri ve
// kota uyarısının yeri değişmedi.
// a) Boş durumun vaadi (A1-5): üçüncü öğe "Sitene gönder" (Markdown ve HTML ikincil metinde); kâğıdın altında nötr Otomatik blog bağlantısı
//    (ray adıyla aynı); kâğıt metni yön söylemez ("Soldan" 390'da yanlıştı; byux5 sonraki iş). Dar kapta adı sıkıştırmayan satır düzeni.
// b) Vazgeç (A3-3 / G2-3): .st-yuk-ust satırının sağında, btn-cizgi btn-kucuk (ince ≥ 32, kaba 44).
// c) Kota hatasında örnekler (A2-2): studyo:hak geldiğinde S.D.hakHata doluysa kâğıttaki örnekler ve formdaki çipler hidden, kâğıt metni
//    "Plan bilgisi gelince yazabilirsin"; hak gelince geri döner; gizlenen örnekte odak varsa konuya geçer.
// d) ≤768 duvar ve hata önde (A2-1 / G6-2, sayfa kısmı): order:-1.
// e) Kardeş kart (A7-1 / G6-1): hata ve duvar sola hizalı, ≤ 560 px, aynı üst boşluk (--s4); Kod satırı ayrı ve overflow-wrap:anywhere;
//    duvarın çıkış bölümleri tek sütun (Ekipten teklif al tam genişlik).
// f) Kapsam: yeni kurallar .bl-sayfa altında (.bo-* yok), !important yok; ?v studyo-blog.css f31 (4 sayfa), studyo-blog.js f21 (2 sayfa), eski yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const SITE = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, SITE), "utf8");
const SB = oku("assets/studyo-blog.css"), BJ = oku("assets/studyo-blog.js"), K = oku("assets/studyo-kabuk.js");
const TR = oku("blog.html"), EN = oku("en/blog.html");
const SBy = SB.replace(/\/\*[\s\S]*?\*\//g, "");
const blok = (css, bas) => { const i = css.indexOf(bas); assert.ok(i >= 0, "blok yok: " + bas); let d = 0; for (let j = css.indexOf("{", i); j < css.length; j++) { if (css[j] === "{") d++; else if (css[j] === "}" && !--d) return css.slice(i, j + 1); } throw new Error("kapanmadı: " + bas); };
const kural = (css, sec) => { const i = css.indexOf(sec + "{"); assert.ok(i >= 0, "kural yok: " + sec); return css.slice(i + sec.length + 1, css.indexOf("}", i)); };
const dar = blok(SBy, "@media (max-width:768px){\n  #icerik.bl-sayfa");
const kr560 = blok(SBy, "@container kr (max-width:560px){\n");
const bol = (h, a, b) => { const i = h.indexOf(a), j = h.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return h.slice(i, j); };
const bos = (h) => bol(h, '<div class="st-yuzey st-durum-k bl-bos" id="d-bos">', '<div class="st-yuzey st-yuk" id="d-yuk"');
const yuk = (h) => bol(h, '<div class="st-yuzey st-yuk" id="d-yuk"', '<div class="st-sonuc" id="d-sonuc"');
const SAYFA = [[TR, "blog.html", "tr"], [EN, "en/blog.html", "en"]];

/* ---------- a) boş durumun vaadi ---------- */
const VAAT = {
  tr: { li: "<li><b>Sitene gönder</b><span>bağlı siteye taslak ya da yayın; Markdown ve HTML de hazır</span></li>", eski: "<li><b>Markdown ve HTML</b>",
    oto: '<p class="bl-bos-oto">Her hafta kendiliğinden yazılsın mı? <a href="/blog-otomatik">Otomatik blog</a></p>', ray: 'href="/blog-otomatik" data-ipucu="Otomatik blog"',
    alt: '<p class="bl-bos-alt">Yazın bu kâğıtta okuma görünümünde açılır.</p>', yon: "Soldan", bas: "Konunu yaz;" },
  en: { li: "<li><b>Send to your site</b><span>a draft or live post on your connected site; Markdown and HTML too</span></li>", eski: "<li><b>Markdown and HTML</b>",
    oto: '<p class="bl-bos-oto">Want a post written for you every week? <a href="/en/blog-autopilot">Blog autopilot</a></p>', ray: 'href="/en/blog-autopilot" data-ipucu="Blog autopilot"',
    alt: '<p class="bl-bos-alt">Your post opens on this sheet in a reading view.</p>', yon: "on the left", bas: "Describe your topic" },
};
test("a) üçüncü vaat 'Sitene gönder' (Markdown ve HTML ikincil metinde), ilk iki öğe aynen; TR + EN", () => {
  for (const [h, ad, dil] of SAYFA) {
    const b = bos(h), v = VAAT[dil];
    const ul = b.match(/<ul class="bl-bos-ne" aria-label="[^"]+">(.*?)<\/ul>/);
    assert.ok(ul, ad);
    const li = ul[1].match(/<li>.*?<\/li>/g);
    assert.equal(li.length, 3, ad + ": üç öğe");
    assert.equal(li[2], v.li, ad);
    assert.ok(!b.includes(v.eski), ad + ": eski üçüncü öğe kalmadı");
    assert.ok(li[0].includes(dil === "tr" ? "Başlık ve meta açıklama" : "Title and meta description") && li[1].includes(dil === "tr" ? "Google önizlemesi" : "Google preview"), ad);
  }
  // sağlayıcı adı yazılmadı (CP listesine bağlı kalmasın): vaat genel "bağlı site"
  for (const n of ["WordPress", "Webflow", "Ghost", "Shopify"]) assert.ok(!bos(TR).includes(n) && !bos(EN).includes(n), n);
});

test("a) kâğıdın altında nötr Otomatik blog bağlantısı (ray adı ve adresiyle aynı); kâğıt metni yön söylemez", () => {
  for (const [h, ad, dil] of SAYFA) {
    const b = bos(h), v = VAAT[dil];
    assert.ok(b.includes('</div>\n          ' + v.oto + '\n        </div>'), ad + ": kâğıdın ardında, #d-bos içinde");
    assert.ok(h.includes(v.ray), ad + ": ray bağlantısıyla aynı ad ve adres");
    assert.ok(b.includes(v.alt), ad);
    assert.ok(!b.includes(v.yon), ad + ": yön sözcüğü yok");
    // inceleme #5: sayfa alt yazısı konuyu yazmayı zaten söylüyor; kâğıt aynı açılışı tekrarlamaz
    assert.ok(h.includes('<h1 id="h-blog" tabindex="-1">') && !b.includes(v.bas), ad + ": kâğıt metni alt yazıyı tekrar etmez");
  }
  const o = kural(SBy, ".bl-sayfa .bl-bos-oto"), a = kural(SBy, ".bl-sayfa .bl-bos-oto a");
  assert.ok(o.includes("font:var(--t-13)") && o.includes("color:var(--ink2)"), "13 px, --ink2");
  assert.ok(a.includes("color:var(--ink)") && a.includes("text-decoration:underline"), "nötr bağlantı");
  assert.ok(!/accent|amber|--warn/.test(o + a), "amber yok");
  assert.ok(a.includes("padding-block:max(0px,calc(0px - var(--hedef-pay,0px)))") && a.includes("margin-block:min(0px,var(--hedef-pay,0px))"), "hedef ≥ --hedef (O11)");
  // inceleme #4: .st-durum-k>p 56ch sınırı kalkar, satır kâğıt genişliğinde ortada
  assert.ok(o.startsWith("max-width:none;") && o.includes("text-align:center"), "her genişlikte kâğıdın altında ortada");
  // inceleme #3: dar kapta ad üstte, açıklama altında, sola yaslı (geniş ekrandaki ızgara; sağa yaslı açıklama yok)
  assert.equal(kural(kr560, "  .bl-bos-ne li"), "padding:var(--s2) var(--s4);border-left:0;border-top:1px solid var(--line)", "dar kapta tek sütun, sağa yaslı yok");
  assert.ok(!/\.bl-bos-ne span\{text-align:right\}/.test(kr560), "açıklama sağa yaslı değil");
});

/* ---------- b) Vazgeç ---------- */
test("b) Vazgeç .st-yuk-ust satırının sağında, btn-cizgi btn-kucuk; tek ve eski btn-hafif yok; TR + EN", () => {
  for (const [h, ad, dil] of SAYFA) {
    const y = yuk(h), lab = dil === "tr" ? "Vazgeç" : "Cancel";
    assert.ok(y.includes(`<div class="st-yuk-ust"><span class="st-cark" aria-hidden="true"></span><p id="yuk-metin" role="status">${dil === "tr" ? "Konunu okuyoruz…" : "Reading your topic…"}</p><button type="button" class="btn btn-cizgi btn-kucuk" id="yuk-vazgec">${lab}</button></div>`), ad);
    assert.equal(h.split('id="yuk-vazgec"').length - 1, 1, ad + ": tek Vazgeç");
    assert.ok(!h.includes('btn-hafif btn-kucuk" id="yuk-vazgec"'), ad);
  }
  assert.equal(kural(SBy, ".bl-sayfa #d-yuk .st-yuk-ust>p"), "flex:1 1 0;min-width:0");
  assert.equal(kural(SBy, ".bl-sayfa #d-yuk .st-yuk-ust>#yuk-vazgec"), "flex:none;margin-inline-start:auto;min-height:max(var(--ck-h-sm),var(--kontrol-k))", "ince ≥ 32, kaba 44");
  assert.match(K, /var vz=\$\('#yuk-vazgec'\);if\(vz\)vz\.addEventListener\('click',vazgec\)/, "kabuk bağlaması id ile (yer değişimi etkilemez)");
});

/* ---------- c) kota hatasında örnekler ---------- */
const fonk = (src, bas) => { const i = src.indexOf(bas); assert.ok(i >= 0, bas); let d = 0; for (let j = src.indexOf("{", i); j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}" && !--d) return src.slice(i, j + 1); } throw new Error(bas); };
function kur(hakHata, odakCipte) {
  const el = (ad) => ({ ad, hidden: false, ic: [], contains(x) { return x === this || this.ic.includes(x); } });
  const orn = el("ornekler"), cip = el("cip"), cipD = { ad: "cip-dugme" }, alt = el("alt"), kota = el("kota"), konu = { odak: 0, focus() { this.odak++; } };
  kota.hidden = true; cip.ic.push(cipD);
  const sec = [];
  const d = { activeElement: odakCipte ? cipD : null, querySelectorAll(s) { sec.push(s); return [orn, cip]; } };
  const $ = (s) => ({ "#d-bos .bl-bos-alt": alt, "#d-bos .bl-bos-kota": kota, "#konu": konu })[s] || null;
  const S = { D: { hakHata: hakHata } };
  const f = new Function("S", "d", "$", fonk(BJ, "function kotaOrnek(){") + "\nreturn kotaOrnek;")(S, d, $);
  return { f, S, orn, cip, alt, kota, konu, sec };
}
test("c) kotaOrnek: hakHata doluyken örnekler + çipler hidden, kâğıt metni plan cümlesi; hak gelince geri; odak örnekteyse konuya", () => {
  const x = kur("server", false); x.f();
  assert.deepEqual(x.sec, ["#d-bos .st-ornekler,#form .bl-ornek-cip"]);
  assert.ok(x.orn.hidden && x.cip.hidden, "örnekler gizli");
  assert.ok(x.alt.hidden && !x.kota.hidden, "plan cümlesi görünür");
  assert.equal(x.konu.odak, 0, "odak örnekte değilken konuya geçmez");
  x.S.D.hakHata = ""; x.f();
  assert.ok(!x.orn.hidden && !x.cip.hidden && !x.alt.hidden && x.kota.hidden, "hak gelince geri döner");
  const y = kur("ag", true); y.f();
  assert.equal(y.konu.odak, 1, "gizlenen çipteki odak konuya geçer");
  const z = kur("", true); z.f();
  assert.ok(!z.orn.hidden && z.kota.hidden && z.konu.odak === 0, "hata yokken dokunulmaz");
});

test("c) bağlama: kur() studyo:hak dinler ve açılışta bir kez çizer; kabuk D.hakHata'yı olaydan önce yazar ve D'yi açar", () => {
  assert.ok(fonk(BJ, "function kur(){").includes("d.addEventListener('studyo:hak',kotaOrnek);kotaOrnek();"));
  assert.ok(K.includes("if(!(h&&h.kod==='not_ready')){D.hakHata=(h&&h.kod)||'genel';D.hakKod=h&&h.status||0;try{d.dispatchEvent(new CustomEvent('studyo:hak',{detail:{kaynak:'hata'}}))}catch(e){}"), "hata yolu");
  assert.match(K, /D\.hakSoruluyor=false;D\.hakHata='';\n\s*D\.acik=true;[^\n]*\n\s*try\{d\.dispatchEvent\(new CustomEvent\('studyo:hak'\)\)\}/, "başarı yolu: hakHata boşaltılır, sonra olay");
  assert.match(K, /D:D,el:el,\$:\$/, "S.D açık");
  for (const [h, ad, dil] of SAYFA) {
    const b = bos(h);
    assert.ok(b.includes(dil === "tr" ? '<p class="bl-bos-kota" hidden>Plan bilgisi gelince yazabilirsin.</p>' : '<p class="bl-bos-kota" hidden>You can write once we have your plan details.</p>'), ad);
    assert.ok(b.includes('<div class="st-ornekler">'), ad + ": kâğıttaki örnekler #d-bos içinde");
    assert.ok(bol(h, '<form class="st-yaz" id="form"', "</form>").includes('<div class="bl-ornek-cip" role="group"'), ad + ": çipler #form içinde");
  }
  assert.equal(kural(SBy, ".bl-sayfa .bl-bos .st-ornekler[hidden],.bl-sayfa .bl-ornek-cip[hidden]"), "display:none", "display kuralları hidden'ı ezmez");
  assert.equal(kural(SBy, ".bl-sayfa .bl-bos-ne:has(+.st-ornekler[hidden])"), "border-bottom:0");
  assert.ok(dar.includes(".bl-sayfa .bl-bos-ne{border-bottom:0}"), "≤768'de liste kâğıdın son öğesi: çift çizgi yok");
  // innerHTML / satır içi stil yok; metinler HTML'de (JS dizesi yok)
  const f = fonk(BJ, "function kotaOrnek(){");
  assert.ok(!/innerHTML|\.style\b|textContent|T\(/.test(f));
});

/* ---------- d) ≤768 duvar ve hata önde ---------- */
test("d) ≤768'de duvar ya da hata görünümünde tuval formun önünde (order:-1); kart üst boşluğu tuvalin payı", () => {
  assert.ok(dar.includes('.bl-sayfa .st-izgara:has(>.st-onizle:is([data-gorunum="duvar"],[data-gorunum="hata"]))>.st-onizle{order:-1}'));
  assert.ok(dar.includes(".bl-sayfa .st-onizle>:is(#d-hata,#d-duvar){margin-top:0;padding:var(--s4)}"));
  assert.ok(!/order:-1/.test(SBy.replace(dar, "")), "yalnız dar ekranda");
  for (const [h, ad] of SAYFA) assert.ok(/<div class="st-izgara">\s*<form class="st-yaz" id="form"/.test(h) && h.includes('<div class="st-onizle" aria-label='), ad + ": form ve tuval ızgaranın doğrudan çocukları (DOM sırası aynı)");
});

/* ---------- e) kardeş kart ---------- */
test("e) hata ve duvar: sola hizalı, ≤ 560 px, aynı üst boşluk --s4; Kod ayrı satırda ve sarar; duvar çıkışları tek sütun", () => {
  const k = kural(SBy, ".bl-sayfa .st-onizle>:is(#d-hata,#d-duvar)");
  for (const p of ["max-width:560px", "margin:var(--s4) 0 0", "padding:var(--s6)", "align-items:flex-start", "border:1px solid var(--line)", "text-align:left"]) assert.ok(k.includes(p), p);
  assert.equal(kural(SBy, ".bl-sayfa .st-onizle>:is(#d-hata,#d-duvar) .st-hata-alt"), "justify-content:flex-start;align-items:center");
  assert.equal(kural(SBy, ".bl-sayfa #d-hata .st-kod"), "flex:1 1 100%;min-width:0;overflow-wrap:anywhere");
  assert.equal(kural(SBy, ".bl-sayfa #d-hata .st-kod:empty"), "display:none", "inceleme #6: boş Kod satırı yer tutmaz");
  assert.equal(kural(SBy, ".bl-sayfa #d-duvar .st-duvar-ic"), "grid-template-columns:minmax(0,1fr)");
  assert.ok(!/#d-hata\{max-width:480px|#d-duvar\{max-width:880px|#d-duvar:not\(:has\(\.st-duvar-ic\)\)/.test(SBy), "eski ortalı 480/880 kuralları kalktı");
  assert.ok(!SBy.includes("clamp(0px,var(--s-vh8),var(--s11))") || SBy.indexOf("clamp(0px,var(--s-vh8),var(--s11))") > SBy.indexOf(".bo-sayfa"), "blogda değişken üst boşluk yok (yalnız .bo-*)");
});

test("e) hata ve duvar iskeleti ve sabit metinleri aynen (metinler kabukta); Yeniden dene ile Kod aynı .st-hata-alt içinde", () => {
  for (const [h, ad, dil] of SAYFA) {
    assert.ok(h.includes('<h2 id="hata-baslik" tabindex="-1"></h2>\n          <p id="hata-metin"></p>\n          <p class="ipucu" id="hata-hak"></p>\n          <div class="st-hata-alt"><button type="button" class="btn btn-ana" id="hata-tekrar">' + (dil === "tr" ? "Yeniden dene" : "Try again") + '</button><p class="st-kod" id="hata-kod"></p></div>'), ad);
    assert.ok(h.includes(dil === "tr" ? '<p class="ipucu" id="duvar-taslak" hidden>Bugün ürettiğin taslaklar duruyor. Kopyalamak hak istemez.</p>' : '<p class="ipucu" id="duvar-taslak" hidden>'), ad);
    assert.ok(h.includes('<dl class="st-dokum" id="duvar-dokum" hidden></dl>'), ad);
  }
});

/* ---------- f) kapsam ve ?v ---------- */
test("f) byux6 kuralları .bl-sayfa altında (.bo-* yok), !important yok", () => {
  const SEC = [".bl-sayfa .bl-bos .st-ornekler[hidden],.bl-sayfa .bl-ornek-cip[hidden]", ".bl-sayfa .bl-bos-ne:has(+.st-ornekler[hidden])", ".bl-sayfa .bl-bos-oto", ".bl-sayfa .bl-bos-oto a",
    ".bl-sayfa #d-yuk .st-yuk-ust>p", ".bl-sayfa #d-yuk .st-yuk-ust>#yuk-vazgec", ".bl-sayfa .st-onizle>:is(#d-hata,#d-duvar)", ".bl-sayfa .st-onizle>:is(#d-hata,#d-duvar) .st-hata-alt",
    ".bl-sayfa #d-hata .st-kod", ".bl-sayfa #d-duvar .st-duvar-ic"];
  for (const s of SEC) assert.ok(SBy.includes(s + "{"), "tanım: " + s);
  const byux6 = (SB.match(/byux6[^*]*\*\/\n[^\n]+/g) || []).map((x) => x.split("\n").pop());
  assert.ok(byux6.length >= 6, "byux6 yorumlu kural satırları: " + byux6.length);
  for (const l of byux6) { assert.ok(/\.bl-sayfa|\.bl-bos-ne/.test(l), l); assert.ok(!/\.bo-/.test(l), l); }
  assert.ok(!/!important/.test(SBy));
});

test("f) ?v: studyo-blog.css f31 (blog TR + EN, Otomatik blog TR + EN), studyo-blog.js f21 (TR + EN); eski yok", () => {
  for (const p of ["blog.html", "en/blog.html", "blog-otomatik.html", "en/blog-autopilot.html"]) {
    const h = oku(p);
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/studyo-blog.css?v=f56">'), p);
    assert.doesNotMatch(h, /studyo-blog\.css\?v=f(1[0-9]|2[0-9]|30)"/, p);
  }
  for (const [h, ad] of SAYFA) {
    assert.ok(h.includes('<script src="/assets/studyo-blog.js?v=f42" defer></script>'), ad);
    assert.doesNotMatch(h, /studyo-blog\.js\?v=f(1[0-9]|20)"/, ad);
  }
});
