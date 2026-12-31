// kv2ux10 · Bekleme iskeleti ve iç temizlik (video.html + en/video.html + studyo-video.css; JS ve sunucu değişmez):
// iskelet sonuca benzer (seçilen oranda bir kare + dört sahne satırı, aşama listesi yok); konu hatası görünürken ipucu gizli, sayaç sağda;
// tekrar eden kurallar birleşti; dosya boyunun tavanı temizlik testinde. ?v: studyo-video.css f59.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const HAM = oku("assets/studyo-video.css"), VC = HAM.replace(/\/\*[\s\S]*?\*\//g, ""), SC = oku("assets/studyo.css");
const HTML = [["video.html", oku("video.html")], ["en/video.html", oku("en/video.html")]];
const V = 'body[data-studyo="video"]', Y = " #icerik #d-yuk ";
const say = (h, x) => h.split(x).length - 1;

test("4.2 iskelet: bir büyük kare + dört sahne satırı; aşama listesi, metin ve satır içi stil yok; TR ile EN aynı", () => {
  const govde = HTML.map(([ad, h]) => {
    const i = h.indexOf('<div class="yuk-isk" aria-busy="true">'), kart = h.slice(h.indexOf('id="d-yuk"'), h.indexOf('id="d-sonuc"'));
    assert.ok(i > h.indexOf('id="d-yuk"') && i < h.indexOf('id="d-sonuc"'), ad);
    const b = h.slice(i, h.indexOf("\n", i));
    assert.match(b, /^<div class="yuk-isk" aria-busy="true"><span class="isk isk-kutu"><\/span><div><div class="isk-satir">/, ad);
    assert.equal(say(b, 'class="isk-satir"'), 4, ad); assert.equal(say(b, "isk-kutu"), 5, ad); assert.equal(say(b, "isk-sat "), 8, ad);
    assert.equal(b.replace(/<[^>]*>/g, "").trim(), "", ad + ": metin yok");
    assert.ok(!/<(ol|ul|li)\b|✓|style=/.test(kart), ad + ": aşama listesi yok");
    assert.ok(!kart.includes("isk-izgara"), ad + ": eski dörtlü ızgara kalktı");
    return b;
  });
  assert.equal(govde[0], govde[1]);
});

test("4.2 oran: kare ve satır küçükleri seçilen orana uyar; 16:9 dar ekranda kare üstte", () => {
  for (const [id, o] of [["o-11", "1"], ["o-45", "4/5"], ["o-169", "16/9"]]) {
    assert.ok(VC.includes(`${V}:has(#${id}:checked)${Y}.isk-kutu{aspect-ratio:${o}}`), id);
    for (const [ad, h] of HTML) assert.ok(h.includes(`id="${id}"`), ad + " " + id);
  }
  assert.ok(VC.includes(`${V}${Y}.isk-kutu{height:auto;aspect-ratio:9/16;`));
  assert.ok(VC.includes(`${V}${Y}.yuk-isk{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);`));
  // satırlar karenin boyunu paylaşır: küçükler geniş ekranda büyür, araları açılmaz
  assert.ok(VC.includes(`${V}${Y}.yuk-isk>div{display:grid;gap:var(--s2)}`));
  assert.ok(VC.includes(`${V}${Y}.isk-satir .isk-kutu{flex:none;height:100%;min-height:var(--s-px36);`));
  assert.ok(VC.includes(`${V}:not(:has(#o-916:checked))${Y}.yuk-isk{grid-template-columns:repeat(2,minmax(0,1fr))}`));
  assert.ok(VC.includes(`@media (max-width:599px){${V}:has(#o-169:checked)${Y}.yuk-isk{grid-template-columns:minmax(0,1fr)}}`));
});

test("4.2 azaltılmış harekette parıltı yok; yüksek karşıtlıkta bütün iskelet parçaları boş çerçeve", () => {
  assert.match(SC, /@media \(prefers-reduced-motion:reduce\)\{[\s\S]*?\.isk\{animation:none;background:var\(--iskelet\)\}/);
  assert.ok(!/\.(yuk-isk|isk[a-z-]*)[^{}]*\{[^}]*animation/.test(VC), "Video kendi parıltısını eklemez");
  assert.ok(VC.includes(`${V}${Y}.isk{background:Canvas;border:1px solid GrayText}`));
});

test("3.2 konu hatası: ipucu yalnız hata görünürken gizli, sayaç sağda; textarea hatayı aria-describedby ile gösterir", () => {
  assert.ok(VC.includes(`${V} #form .st-alan:has(>#konu-hata:not([hidden])) .ipucu{display:none}`));
  assert.ok(VC.includes(`${V} #konu-sayac{margin-inline-start:auto}`));
  for (const [ad, h] of HTML) {
    const i = h.indexOf('id="konu"'), ta = h.slice(h.lastIndexOf("<textarea", i), h.indexOf(">", i));
    assert.match(ta, /aria-describedby="konu-sayac konu-hata"/, ad);
    // seçicinin dayandığı yapı: ipucu ve sayaç .st-alt içinde, hata .st-alan'ın doğrudan çocuğu
    assert.match(h.slice(i, i + 1600), /<\/textarea>\s*<div class="st-alt"><p class="ipucu">[^\n]*<span class="sayac" id="konu-sayac">[^\n]*<\/span><\/div>\s*<p class="alan-hata" id="konu-hata" role="alert" hidden><\/p>/, ad);
  }
});

test("temizlik: birleşen kurallar tek yerde, dosya boyu 83700 baytı aşmaz (dalga3b: 80786 + tam ekran yedeği, orta genişlik oynatıcı, odak halkası ve çok sahneli şerit)", () => {
  assert.ok(Buffer.byteLength(HAM) <= 83700, String(Buffer.byteLength(HAM)));
  for (const s of ["#d-hata>h2", "#d-duvar>h2", "#d-hata .st-hata-alt", "#d-yuk .st-yuk-ust", "#form :is(.st-ornek-acik,.st-kvkk)"]) assert.equal(say(VC, `\n${V} #icerik ${s}{`), 1, s);
  assert.equal(say(VC, `\n${V} #icerik #d-sonuc .st-sonuc-ust{`), 1);
  assert.ok(!VC.includes("--kr-sutun"), "tas1: sarmalı şerit ızgarası kalktı (şerit tasarim-sahne.css'te tek sütun)");
  assert.match(VC, /#d-sonuc \.st-sonuc-ust\{display:flex;flex-flow:row wrap;[^}]*gap:var\(--s1\) var\(--s3\);--ck-focus:var\(--sahne-odak\);--focus:var\(--ck-focus\);/);
});

test("?v: studyo-video.css f59 TR + EN; eski sürüm yok", () => {
  for (const [ad, h] of HTML) assert.deepEqual(h.match(/studyo-video\.css\?v=f\d+/g), ["studyo-video.css?v=f59"], ad);
});
