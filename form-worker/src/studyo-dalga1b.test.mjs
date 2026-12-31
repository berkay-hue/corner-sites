// dalga1b: video formunda bildirim yapışkan "Üret" bandının üstünde durur; örnek başlığı büyük harf değil; Instagram önizlemesinde "devamı" 44 px.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const oku = (p) => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const VC = oku("assets/studyo-video.css"), AR = oku("assets/studyo-araclar.css"), SC = oku("assets/studyo.css");
const say = (s, x) => s.split(x).length - 1;
/* `bas` ile başlayan medya bloğunun içi (satır başındaki } ile biter) */
const blok = (bas) => { const i = VC.indexOf("\n" + bas + "\n"); assert.ok(i >= 0, bas); return VC.slice(i, VC.indexOf("\n}", i)); };
const DAR = "@media (max-width:1023px) and (min-height:501px){", TEL = "@media (max-width:860px) and (min-height:501px){";
const BILDIRIM = 'body[data-studyo="video"]:not([data-kip="kompakt"]):has(#form:not(.ck-kilitli)):has(#d-duvar[hidden]) :is(.ck-toast-bolge,#toast)';

test("1) bildirim yapışkan bandın üstünde: bant boyu, bandı büyüten uyarı payı, çerez bandı ve güvenli alan toplanır", () => {
  const g = blok(DAR).split(BILDIRIM + "{")[1];
  assert.ok(g, "<1024 bloğunda bildirim kuralı var");
  const alt = g.slice(0, g.indexOf("}"));
  assert.match(alt, /^bottom:calc\(/);
  for (const p of ["var(--vd-alt,0px)", "var(--vd-bant-h)", "var(--vd-ek)", "env(safe-area-inset-bottom,0px)", "var(--cerez-h,0px)", "var(--s2)"]) assert.equal(say(alt, p), 1, p);
  assert.match(blok(TEL), /\n {2}html\{--vd-alt:var\(--alt-bar\)\}/, "≤860 alt sekme çubuğu da eklenir");
  assert.doesNotMatch(blok(DAR), /--vd-alt:/, "861–1023'te alt sekme çubuğu yok");
});

test("1) bandın içinde görünen uyarı ya da not varsa pay büyür (plan uyarısı, #form-not, e-posta doğrulama notu)", () => {
  assert.ok(VC.includes("--vd-ek:calc(var(--vd-ek-u,0px) + var(--vd-ek-d,0px) + var(--vd-ek-n,0px))}"), "paylar toplanır (iki not birlikte görünebilir)");
  for (const k of ["html:has(#st-kota-uyari:not([hidden])){--vd-ek-u:var(--vd-uyari-h)}", "html:has(#st-dogrula-not:not([hidden])){--vd-ek-d:var(--vd-not-h)}", "html:has(#form-not:not(:empty,[hidden])){--vd-ek-n:var(--vd-not-h)}"]) assert.equal(say(VC, "\n" + k), 1, k);
  for (const h of ["video.html", "en/video.html"]) assert.match(oku(h), /class="vd-bant">\s*<button[^>]*id="uret"[\s\S]*?<\/button>\s*<p class="not" id="form-not" role="alert"><\/p>\s*<\/div>/, h);
});

test("1) kaydırma payı bildirimle aynı toplamı okur: not görünürken Tab odağı bandın altında kalmaz (WCAG 2.4.11)", () => {
  const paylar = VC.match(/scroll-padding-bottom:calc\([^;}]*var\(--vd-bant-h\)[^;}]*/g) || [];
  assert.equal(paylar.length, 2, "<1024 ve ≤860 blokları");
  for (const p of paylar) assert.equal(say(p, "var(--vd-ek)"), 1, p);
  assert.doesNotMatch(VC, /#st-kota-uyari[^{}]*\{[^}]*scroll-padding-bottom/, "ayrı uyarı kuralı kalmadı");
});

test("1) eski yer korunur: klavye açıkken (≤500 px), kompakt kipte, kilitli formda ve hak duvarında kural yok", () => {
  /* tas4: sonuçta (kompakt) yapışık çubuğun üstüne kaldıran ikinci kural; o da yalnız min-height:501px'te */
  const TAS4 = '@media screen and (min-height:501px){body[data-studyo="video"][data-kip="kompakt"]:has(#icerik .kr-eylem) :is(.ck-toast-bolge,#toast){';
  assert.equal(say(VC, TAS4), 1, "sonuç kuralı");
  assert.equal(say(VC, ".ck-toast-bolge"), 2, "açılışta tek kural, yalnız min-height:501px bloğunda + sonuç kuralı");
  assert.equal(say(VC, "#toast"), 2);
  for (const x of [':not([data-kip="kompakt"])', ":has(#form:not(.ck-kilitli))", ":has(#d-duvar[hidden])"]) assert.ok(BILDIRIM.includes(x));
  assert.match(SC, /\.st-toast\{[^}]*bottom:calc\(var\(--ck-alt-bar\) \+ var\(--ck-s8\)/, "studyo.css'teki genel yer aynen");
});

test('2) tas1: örnekler konu alanının altında (tek yerde görünür); tuvaldeki listenin metni TR + EN aynen, büyük harfe çeviren kural yok', () => {
  assert.ok(oku("assets/tasarim-sahne.css").includes("#d-bos>:is(.st-simge,.kr-ornek,.st-ornekler){display:none}"));
  assert.doesNotMatch(VC, /st-ornekler-ad[^}]*uppercase/);
  assert.match(oku("video.html"), /st-ornekler-ad"[^>]*>Bir örnekle dene</); assert.match(oku("en/video.html"), /st-ornekler-ad"[^>]*>Try an example</);
});

test('3) "devamı" dokunma alanı 44 px; satır içi kalır, satır boyu değişmez', () => {
  assert.match(AR, /\n\.ar-devam\{position:relative;display:inline;padding:0;border:0;/);
  const a = AR.match(/\n\.ar-devam::after\{([^}]*)\}/)?.[1] || "";
  for (const p of ['content:""', "position:absolute", "top:50%", "left:50%", "width:max(100%,var(--dokunma))", "height:var(--dokunma)", "transform:translate(-50%,-50%)"]) assert.ok(a.includes(p), p);
});

test("?v: studyo-video.css f61, studyo-araclar.css f17 (TR + EN), eskisi kalmadı", () => {
  for (const h of ["video.html", "en/video.html"]) { const t = oku(h); assert.equal(say(t, "/assets/studyo-video.css?v=f64"), 1, h); assert.equal(say(t, "studyo-video.css?v=f53"), 0, h); }
  for (const h of ["reels-kanca-uretici.html", "instagram-aciklama-uretici.html", "en/reels-hook-generator.html", "en/instagram-caption-generator.html"]) { const t = oku(h); assert.equal(say(t, "/assets/studyo-araclar.css?v=f17"), 1, h); assert.equal(say(t, "studyo-araclar.css?v=f16"), 0, h); }
});
