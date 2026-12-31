// kv2ux10 · Bekleme iskeleti ve iç temizlik (video.html + en/video.html + studyo-video.css; JS ve sunucu değişmez):
// iskelet sonuca benzer (seçilen oranda bir kare + dört sahne satırı, aşama listesi yok); konu hatası görünürken ipucu gizli, sayaç sağda;
// tekrar eden kurallar birleşti; dosya boyunun tavanı temizlik testinde. ?v: studyo-video.css f61.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const HAM = oku("assets/studyo-video.css"), VC = HAM.replace(/\/\*[\s\S]*?\*\//g, ""), SC = oku("assets/studyo.css");
const HTML = [["video.html", oku("video.html")], ["en/video.html", oku("en/video.html")]];
const V = 'body[data-studyo="video"]', Y = " #icerik #d-yuk ";
const say = (h, x) => h.split(x).length - 1;

test("4.2 bekleme (tas8): seçilen oranda çerçeve + sahne şeridi; HTML'de uydurma içerik, aşama listesi ve satır içi stil yok; TR ile EN aynı", () => {
  const govde = HTML.map(([ad, h]) => {
    const kart = h.slice(h.indexOf('id="d-yuk"'), h.indexOf('id="d-sonuc"')), i = kart.indexOf('<div class="bk-sahne">'), b = kart.slice(i, kart.indexOf("\n", i));
    assert.ok(i > 0, ad);
    assert.equal(b.replace(/<[^>]*>/g, "").trim(), "", ad + ": metin yok");
    assert.ok(!/<li\b|✓|style=/.test(kart), ad + ": aşama listesi yok");
    assert.ok(!/isk-izgara|yuk-isk|isk-satir/.test(kart), ad + ": eski iskeletler kalktı");
    return b;
  });
  assert.equal(govde[0], govde[1]);
});

test("4.2 oran (tas8): çerçeve seçilen orana uyar, oran motorun tablosundan gelir; küçük sahneler sonuçtaki gibi 9:16", () => {
  const KE = oku("assets/studyo-kurgu-ek.js"), TS = oku("assets/tasarim-sahne.css");
  for (const id of ["o-11", "o-45", "o-169"]) for (const [ad, h] of HTML) assert.ok(h.includes(`id="${id}"`), ad + " " + id);
  assert.ok(KE.includes("var oran=secili('kr_oran')||tr.aspect;if(!M.aspects[oran])oran=VID?'9:16':'4:5';"));
  assert.ok(KE.includes("var a=M.aspects[oran];y.style.setProperty('--bk-oran',a[0]/a[1])"));
  assert.ok(TS.includes("#d-yuk .bk-cerceve{position:relative;flex:none;aspect-ratio:var(--bk-oran,.5625);"));
  assert.ok(VC.includes(`${V}${Y}.bk-serit>li{aspect-ratio:9/16}`));
});

test("4.2 azaltılmış harekette aydınlanma yok; yüksek karşıtlıkta çerçeve ve kareler çizgili", () => {
  const TS = oku("assets/tasarim-sahne.css");
  assert.ok(TS.includes("@media (prefers-reduced-motion:reduce){#d-yuk .bk-serit>li+li canvas{animation:none;opacity:.5}}"));
  assert.ok(!/\.bk-[a-z]+[^{}]*\{[^}]*animation/.test(VC), "Video kendi hareketini eklemez");
  assert.ok(TS.includes("#d-yuk :is(.bk-cerceve,.bk-serit>li){outline:1px solid CanvasText}"));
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
  for (const s of ["#d-hata>h2", "#d-duvar>h2", "#d-hata .st-hata-alt", "#form :is(.st-ornek-acik,.st-kvkk)"]) assert.equal(say(VC, `\n${V} #icerik ${s}{`), 1, s);
  assert.equal(say(VC, `\n${V} #icerik #d-yuk .bk-sahne{`), 1);
  assert.equal(say(VC, `\n${V} #icerik #d-sonuc .st-sonuc-ust{`), 1);
  assert.ok(!VC.includes("--kr-sutun"), "tas1: sarmalı şerit ızgarası kalktı (şerit tasarim-sahne.css'te tek sütun)");
  assert.match(VC, /#d-sonuc \.st-sonuc-ust\{display:flex;flex-flow:row wrap;[^}]*gap:var\(--s1\) var\(--s3\);--ck-focus:var\(--sahne-odak\);--focus:var\(--ck-focus\);/);
});

test("?v: studyo-video.css f61 TR + EN; eski sürüm yok", () => {
  for (const [ad, h] of HTML) assert.deepEqual(h.match(/studyo-video\.css\?v=f\d+/g), ["studyo-video.css?v=f63"], ad);
});
