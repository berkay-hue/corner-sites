/* tas10: Kısa video ile Görsel ve karusel — yatay telefon, küçük telefon, slayt duyurusu, çerez bandı payı.
   Ölçü ve ekran kanıtı tarayıcıda; burada kuruluşu taşıyan sözleşme sabitlenir. */
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
const KOK = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (y) => readFileSync(new URL(y, KOK), "utf8");
const VC = oku("assets/studyo-video.css"), GC = oku("assets/studyo-gorsel.css");
const YAT = "@media (max-width:1023px) and (min-width:560px) and (max-height:500px){";
const yatay = (c) => { const i = c.indexOf(YAT); assert.ok(i > 0, "yatay blok var"); assert.equal(c.indexOf(YAT, i + 1), -1, "tek yatay blok"); return c.slice(i, c.indexOf("\n}", i)); };
const IKI = [["video", yatay(VC), "vd", 'body[data-studyo="video"]'], ["görsel", yatay(GC), "gt", "body[data-studyo=gorsel]"]];

test("tas10 yatay telefon: çerçeve solda, kumanda + şerit + eylemler sağ sütunda; eski yatay kurallar silindi", () => {
  for (const [ad, y, p, b] of IKI) {
    assert.ok(y.includes(`#d-sonuc.st-sonuc .kr-sahne-k{display:grid;grid-template:repeat(7,auto) 1fr/minmax(0,auto) var(--yt-sag);`), ad);
    assert.ok(y.includes(".kr-cerceve.kr-cerceve{grid-area:1/1/span 8/2;"), ad);
    assert.match(y, /:is\(\.kr-kontrol,\.kr-eylem,\.kr-aktar-durum,\.kr-kirp-not,\.kr-serit,[^{]*\{grid-column:2;/, ad);
    assert.ok(y.includes(`--yt-yer:calc(var(--${p}-boy) - 97px - var(--${p}-dip) - var(--${p}-bant))`), ad + ": menü ve çerez bandı boydan düşülür");
    assert.ok(y.includes(`${b}[data-kip=kompakt] main#icerik#icerik .st-brif{position:static}`), ad + ": üst satır akışta, sabit öğe yarıyı geçmez");
    assert.ok(!/!important|(^|[;{\s])order:|position:(fixed|sticky)|100vw/.test(y), ad + ": sıra DOM sırası, yapışık öğe yok");
  }
  for (const c of [VC, GC]) assert.ok(!c.includes("@media (max-height:500px) and (min-width:560px)"), "eski yatay kural kalmadı");
});
test("tas10 yatay telefon: tam ekran oynatma kuruluşuna dokunulmaz", () => {
  for (const [ad, y] of IKI) for (const m of y.matchAll(/\.kr-oyn-sar(?!:not\(\.kr-tam\))/g)) assert.fail(ad + ": " + y.slice(m.index, m.index + 60));
});
test("tas10 yatay telefon: bekleme aynı kareyi aynı yerde kurar; durum ve Vazgeç sağda, Vazgeç 44 px", () => {
  for (const [ad, y] of IKI) {
    assert.ok(y.includes("#d-yuk#d-yuk:not([hidden]){display:grid;grid-template:repeat(3,auto) 1fr/minmax(0,auto) var(--yt-sag);"), ad);
    const son = y.match(/\.kr-cerceve\.kr-cerceve\{[^}]*width:(calc\([^;]*);/)[1], bek = y.match(/\.bk-cerceve\{[^}]*width:(calc\([^;]*);/)[1];
    assert.equal(son.replace("--kr-oran", "X"), bek.replace("--bk-oran", "X"), ad + ": iki çerçeve aynı formül");
    assert.ok(y.includes("padding:28px var(--st-kenar)") && /-not:28px;/.test(y), ad + ": kayıt satırının yeri baştan ayrılır");
    assert.ok(y.includes(".bk-bilgi{grid-area:1/2;visibility:visible;"), ad); assert.ok(y.includes(".bk-cubuk{grid-area:3/2;position:static;"), ad);
    assert.ok(y.includes(">#yuk-vazgec{min-height:var(--dokunma)}"), ad);
  }
});

/* ---- madde 2: küçük telefon ---- */
test("tas10 küçük telefon: çerçeve tabanı 140 px, sonuç ve bekleme aynı formül; sığmayan boy yapışık çubuğun altına inmez", () => {
  const v = [...VC.matchAll(/width:min\(100%,(max\(\d+px,var\(--vd-yer\) - 92px[^;}]*)\*var\(--kr-oran\)\)/g)].map((m) => m[1]), b = [...VC.matchAll(/--bk-en:min\(100%,(max\(\d+px,var\(--vd-yer\) - 92px[^;}]*)\*var\(--bk-oran\)\)/g)].map((m) => m[1]);
  assert.equal(v.length, 1); assert.deepEqual(b, v, "video: bekleme sonucun boyunda"); assert.ok(v[0].startsWith("max(140px,"));
  assert.equal(GC.split("--gt-slayt:max(140px,").length, 2, "görsel: iki ekran aynı --gt-slayt"); assert.equal(GC.split("max(140px,var(--gt-yer) - 52px)").length, 3, "tek görsel: bekleme = sonuç");
  for (const c of [VC, GC]) assert.doesNotMatch(c, /max\((360|200)px,var\(--(vd|gt)-yer\)/);
});
test("tas10 küçük telefon: ≤389'da sonuç sayfanın başında açılır (kayıt notu kesilmez), bekleme de kaydırma payı eklemez", () => {
  for (const [ad, c, k] of [["video", VC, 'body[data-studyo="video"]'], ["görsel", GC, "body[data-studyo=gorsel]"]]) {
    const i = c.indexOf(k + " #icerik#icerik #sonuc-baslik{scroll-margin-top:200px}"), j = c.indexOf(k + " #icerik#icerik #d-yuk#d-yuk{--bk-kay:0px}", i);
    assert.ok(i > 0 && j > i && j - i < 220, ad); assert.ok(c.lastIndexOf("@media (max-width:389px){", i) > c.lastIndexOf("@media (max-width:1023px){", i), ad + ": yalnız küçük telefon; 390 değişmez");
  }
});
test("tas10 kayıt satırı: 'Geçmişi aç' her telefonda en az 44 px yüksek hedef, satır boyu değişmez", () => {
  for (const [ad, c] of [["video", VC], ["görsel", GC]]) assert.ok(c.includes("#d-sonuc .st-sonuc-ust a{padding-block:14px;margin-block:-14px}"), ad);
  assert.ok(!VC.includes("--vd-not:40px")); assert.ok(!GC.includes("--gt-not:40px"));
});

/* ---- madde 3: slayt duyurusu ---- */
const KU = oku("assets/studyo-kurgu.js");
const satir = (bas) => { const i = KU.indexOf(bas); assert.ok(i >= 0, bas); assert.equal(KU.indexOf(bas, i + 1), -1); return KU.slice(i, KU.indexOf("\n", i)); };
test("tas10 slayt duyurusu: slayt değişince bir kez 'Slayt 2 / 7' (EN 'Slide 2 / 7'); uçta kalan tuş ve aynı küçük slayt susar", () => {
  const kur = (en) => { const g = { log: [], st: { slayt: 0, sahneler: Array(7).fill({}) }, T: (t, e) => en ? e : t, slaytGit: (i) => { g.st.slayt = Math.max(0, Math.min(6, i)); } }; g.S = { durum: (m) => g.log.push(m) }; vm.runInNewContext(satir("function gez(i,dx){"), g); return g; };
  const t = kur(false); t.gez(1); assert.deepEqual(t.log, ["Slayt 2 / 7"]); t.gez(1); t.gez(0); t.gez(-1); assert.deepEqual(t.log, ["Slayt 2 / 7", "Slayt 1 / 7"]); t.gez(9); t.gez(7); assert.equal(t.log.at(-1), "Slayt 7 / 7"); assert.equal(t.log.length, 3);
  const e = kur(true); e.gez(1); assert.deepEqual(e.log, ["Slide 2 / 7"]);
});
test("tas10 slayt duyurusu: ‹ ›, yandaki slayt, kaydırma, ok tuşu ve küçük slayt duyurur; Kısa video'da ve oynatmada duyuru yok", () => {
  assert.equal(KU.match(/\bgez\(/g).length, 7, "tanım + altı kullanıcı yolu"); assert.ok(!satir("function slaytGit(i,dx){").includes("durum("), "ekleme, kart odağı ve çekmece slaytGit'i doğrudan çağırır: duyuru yok");
  for (const x of ["if(!pasifMi(g))gez(st.slayt-1)", "if(!pasifMi(n))gez(st.slayt+1)", "if(!surdu)gez(st.slayt+y)", "gez(st.slayt+(x<0?1:-1),x)", "else if(!VID)gez(st.slayt+y);", "if(VID)sahneyeGit(i);else gez(i)});"]) assert.equal(KU.split(x).length, 2, x);
  for (const p of ["video.html", "gorsel.html", "en/video.html", "en/visual.html"]) assert.match(oku(p), /id="durum"[^>]*role="status"|role="status"[^>]*id="durum"/, p);
});
