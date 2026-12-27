// node --test src/studyo-tk1.test.mjs — 24.12 Stüdyo takip TK1 (L16 inceleme bulgusu #4 + #6, AX2 kalanı).
// (1) Blog / Görsel / Video (TR + EN) marka sesi satırı LinkedIn ile aynı yapı: .st-alan.ses-secim > label.st-etiket (üstte) +
//     kit .ck-secim > select.ck-girdi.st-girdi (tam genişlik, 16 px .st-girdi'den); "Tarayıcı profili: <ad> · Düzenle" satırında ayraç
//     görünür, "Düzenle" sola yaslı. Kurallar paylaşılan studyo.css'te; studyo-video.css'teki satır içi (etiket solda, 13 px) kurallar kalktı.
//     IG/Reels (seçici yok) etkilenmez: profil satırı kuralları .ses-secim~ ile sınırlı. smc-ses.js davranışı DEĞİŞMEZ.
// (2) aivideo-ses.js görünür TR metinlerinde kalan iki düz kesme işareti (YouTube'da, MB'tan) → ’; EN metinler aynı.
// ?v: studyo.css f40 (tüm sayfalar), studyo-video.css f33 (video TR + EN), aivideo-ses.js f5 (ai-video + editor TR + EN).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const ST = oku("assets/studyo.css"), VD = oku("assets/studyo-video.css"), LI = oku("assets/studyo-linkedin.css"), SES = oku("assets/smc-ses.js");
const SAYFA = [["blog.html", "tr"], ["gorsel.html", "tr"], ["video.html", "tr"], ["en/blog.html", "en"], ["en/visual.html", "en"], ["en/video.html", "en"]];
const satirAl = (h) => { const i = h.indexOf('<div class="ses-satir" id="ses-satir">'); assert.ok(i >= 0); return h.slice(i, h.indexOf("</div>", h.indexOf('id="ses-not"', i)) + 6); };
const yapi = (lab, yok) => `<div class="st-alan ses-secim"><label class="st-etiket" for="ses-sec">${lab}</label><span class="ck-secim"><select class="ck-girdi st-girdi" id="ses-sec" aria-describedby="ses-sec-ozet"><option value="yok:">${yok}</option></select></span><span class="ses-sec-ozet" id="ses-sec-ozet" aria-live="polite"></span></div>`;

test("TK1 (1) Blog/Görsel/Video TR + EN: marka sesi seçimi LinkedIn ile aynı yapı (etiket üstte, kit .ck-secim, .st-girdi); profil satırı aynı", () => {
  const liTr = satirAl(oku("index.html")), liEn = satirAl(oku("en/index.html"));
  for (const [p, dil] of SAYFA) {
    const h = oku(p), s = satirAl(h);
    const [lab, yok] = dil === "en" ? ["Brand voice", "None"] : ["Marka sesi", "Yok"];
    assert.ok(s.includes(yapi(lab, yok)), p + ": LinkedIn yapısı");
    assert.equal(s, dil === "en" ? liEn : liTr, p + ": satır LinkedIn'deki ile birebir aynı");
    assert.ok(!h.includes('<p class="ses-secim">') && !h.includes('class="ses-sec"'), p + ": eski satır içi yapı kalmadı");
    assert.ok(!/ style="/.test(s), p + ": satır içi stil yok");
    assert.equal(h.split('id="ses-sec"').length - 1, 1, p);
  }
  // IG/Reels seçicisiz kalır (L16: eski satır)
  for (const p of ["instagram-aciklama-uretici.html", "reels-kanca-uretici.html", "en/instagram-caption-generator.html", "en/reels-hook-generator.html"]) {
    const h = oku(p);
    assert.ok(!h.includes('id="ses-sec"') && !h.includes("ses-secim"), p);
  }
});

test("TK1 (1) studyo.css: sütun düzeni, tam genişlik, ok için dolgu; profil satırı LinkedIn ile eş ve .ses-secim~ ile sınırlı; 13/14 px yazılmaz", () => {
  const i = ST.indexOf("/* marka sesi satırı */"), j = ST.indexOf("/* üret düğmesi");
  assert.ok(i > 0 && j > i);
  const b = ST.slice(i, j);
  for (const k of [
    ".ses-satir:has(>.ses-secim){gap:var(--s1b)}",
    ".ses-secim{display:flex;flex-direction:column;align-items:stretch;gap:var(--etiket-ara);margin:0}",
    ".ses-secim .ck-secim>select{width:100%;padding-inline-end:var(--s8)}",
    ".ses-secim~.ses-durum{flex-wrap:nowrap;gap:var(--s1b);min-width:0}",
    ".ses-secim~.ses-durum .ses-ad{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".ses-secim~.ses-durum #ses-etiket{flex:none;white-space:nowrap}", // inceleme 1: uzun adda "Tarayıcı profili:" iki satıra kırılmaz
    ".ses-secim~.ses-durum #ses-ac{flex:none}",
    ".ses-secim~.ses-durum #ses-ac.btn-metin{margin-inline-start:calc(0px - var(--s2b) - 1px)}",
    "@media (max-width:768px){\n  .ses-secim~.ses-durum{flex-wrap:wrap}\n  .ses-secim~.ses-durum .ses-ad{overflow:visible;text-overflow:clip;white-space:normal;overflow-wrap:anywhere}\n}",
  ]) assert.ok(b.includes(k), k);
  // LinkedIn'deki (#ses-satir, li.css) değerlerle aynı: tek kaynak farklı, sonuç eş
  for (const k of ["{flex-wrap:nowrap;gap:var(--s1b);min-width:0}", "{width:100%;padding-inline-end:var(--s8)}", "{margin-inline-start:calc(0px - var(--s2b) - 1px)}", "{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"])
    assert.ok(LI.includes(k) && b.includes(k), "LinkedIn ile eş: " + k);
  // ayraç gizlenmez, Düzenle sağa itilmez
  assert.ok(!/ses-durum>\[aria-hidden="true"\]\{display:none\}/.test(b));
  assert.ok(!/#ses-ac\{[^}]*margin-left:auto/.test(b));
  // eski satır içi kurallar ve küçük yazı yok
  assert.ok(!/\.ses-secim label\{/.test(ST), "etiket .st-etiket'ten");
  assert.ok(!/\.ses-sec[{:,]/.test(ST), "eski .ses-sec kuralları kalktı");
  assert.ok(!/font-size|--ck-fs-1[34]|--fs-1[34]/.test(b.slice(b.indexOf(".ses-satir:has"))), "seçim/etiket için 13–14 px yazılmaz");
  // 16 px kaynağı .st-girdi (her genişlikte)
  assert.match(ST, /\.st-girdi,\.alan-k input:not\(\[type="radio"\]\):not\(\[type="checkbox"\]\),\.alan-k select,\.alan-k textarea,\.st-yaz select\{min-height:var\(--kontrol\);padding:0 var\(--s2b\);border-radius:var\(--r-girdi\);font:var\(--t-16\)\}/);
});

test("TK1 (1) studyo-video.css: etiketi sola alan ve 13 px yazan seçim kuralları kalktı; denetçi çizgisi ve profil satırı kalır", () => {
  assert.ok(!/\.ses-secim/.test(VD), "video .ses-secim kuralı yok");
  assert.ok(!/\.ses-sec[{ ,:]/.test(VD), "video .ses-sec kuralı yok");
  assert.ok(VD.includes('body[data-studyo="video"] #icerik #form .ses-satir{gap:var(--s1b);margin:calc(0px - var(--s3b)) calc((0 - var(--k-1)) * var(--vd-ic)) 0;padding:var(--s3) var(--vd-ic) 0;border-top:1px solid var(--line)}'));
  assert.ok(VD.includes('body[data-studyo="video"] #icerik #form .ses-durum{font-size:var(--ck-fs-12);line-height:var(--ck-lh-12);color:var(--ink3)}'));
});

test("TK1 (1) smc-ses.js davranışı değişmez: .ses-secim kabı (div) bulunur, Yeni… Enter bekler, profil satırı başta gizli", () => {
  assert.ok(SES.includes("var sc=secEl.closest('.ses-secim')||secEl.parentNode,dr=ac.closest('.ses-durum')"));
  assert.ok(SES.includes("if(!yerelVar())secEl.appendChild(secenek('yeni:',yeniEtiket()));"));
  assert.ok(SES.includes("T('Pencereyi açmak için Enter’a bas.','Press Enter to open the form.')"));
  for (const [p] of SAYFA) assert.ok(oku(p).includes('<p class="ses-durum" hidden>'), p);
});

test("TK1 (2) aivideo-ses.js: görünür TR metinlerde düz kesme işareti yok (’), anlam aynı; EN metinler aynı", () => {
  const A = createRequire(import.meta.url)(new URL("assets/aivideo-ses.js", S).pathname);
  const duz = (o, p = "", a = []) => { for (const [k, v] of Object.entries(o)) { if (typeof v === "string") a.push([p + k, v]); else if (v && typeof v === "object") duz(v, p + k + ".", a); } return a; };
  const tr = duz(A.METIN.tr), en = duz(A.METIN.en);
  assert.ok(tr.length >= 16 && en.length === tr.length);
  for (const [k, v] of tr) assert.ok(!v.includes("'"), "TR düz kesme: " + k);
  assert.equal(A.METIN.tr.telif, "Yalnızca kullanma hakkına sahip olduğun müziği yükle. Telifli parçalar Instagram, TikTok ve YouTube’da sesin kapatılmasına ya da videonun kaldırılmasına yol açabilir. Dosya cihazında işlenir, sunucuya gönderilmez.");
  assert.equal(A.METIN.tr.hata.boyut, "Dosya 15 MB’tan büyük.");
  const SRC = oku("assets/aivideo-ses.js");
  assert.ok(!SRC.includes("YouTube\\'da") && !SRC.includes("MB\\'tan"));
  for (const [k, v] of en) assert.ok(!v.includes("’"), "EN değişmedi: " + k);
});

test("TK1 ?v: studyo.css f42 (gbux12) tüm sayfalarda, studyo-video.css f33 video TR + EN, aivideo-ses.js f5 ai-video + editor TR + EN; eski sürüm yok", () => {
  const html = [];
  const gez = (d) => { for (const f of readdirSync(d)) { const p = d + "/" + f; if (statSync(p).isDirectory()) { if (!/^(assets|kit|_)/.test(f)) gez(p); } else if (f.endsWith(".html")) html.push(p); } };
  gez(new URL(".", S).pathname.replace(/\/$/, ""));
  const say = { st: 0, vd: 0, av: 0 };
  for (const p of html) {
    const h = readFileSync(p, "utf8");
    for (const [d, v, a] of [["studyo.css", "f42", "st"], ["studyo-video.css", "f35", "vd"], ["aivideo-ses.js", "f5", "av"]]) {
      const m = h.match(new RegExp(`/assets/${d.replace(/\./g, "\\.")}\\?v=[a-z0-9]+`, "g")) || [];
      if (!m.length) continue;
      assert.deepEqual(m, [`/assets/${d}?v=${v}`], p + " " + d);
      say[a]++;
    }
  }
  assert.ok(say.st >= 53, "studyo.css " + say.st);
  assert.equal(say.vd, 2);
  assert.equal(say.av, 4);
  for (const p of ["ai-video.html", "en/ai-video.html", "editor.html", "en/editor.html"]) assert.ok(oku(p).includes('/assets/aivideo-ses.js?v=f5" defer'), p);
  for (const p of ["video.html", "en/video.html"]) assert.ok(oku(p).includes('/assets/studyo-video.css?v=f35"'), p);
});
