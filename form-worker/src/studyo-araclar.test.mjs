// node --test src/studyo-araclar.test.mjs — 06.12: Instagram açıklaması + Reels kancası sayfaları Stüdyo v2 kabuğuna geçti.
// Statik denetim: sunucu sözleşmesi (form name değerleri, /gen/instagram gövdesi), kabuk + araç dosyaları, CSP, dil, yan menü.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const APP = fileURLToPath(new URL("../../sites/app.socialmediacorner.co/", import.meta.url));
const oku = (p) => readFileSync(join(APP, p), "utf8");
const JS = oku("assets/studyo-araclar.js");
const KABUK = oku("assets/studyo-kabuk.js");
const SAYFALAR = [
  { f: "instagram-aciklama-uretici.html", arac: "ig", en: false },
  { f: "reels-kanca-uretici.html", arac: "reels", en: false },
  { f: "en/instagram-caption-generator.html", arac: "ig", en: true },
  { f: "en/reels-hook-generator.html", arac: "reels", en: true },
];
const say = (s, alt) => s.split(alt).length - 1;

test("4 sayfa: body[data-arac], kabuk + araç dosyaları yüklü; eski smc-app ve LinkedIn dosyaları yok", () => {
  for (const { f, arac } of SAYFALAR) {
    const h = oku(f);
    assert.match(h, new RegExp(`<body data-arac="${arac}">`), f);
    for (const d of ["/assets/studyo.css?v=", "/assets/studyo-kabuk.js?v=", "/assets/studyo-araclar.js?v=", "/assets/studyo-araclar.css?v=", "/assets/smc-ses.js?v=", "/assets/smc-ses-hazir.js?v="])
      assert.equal(say(h, d), 1, `${f}: ${d}`);
    for (const d of ["smc-app.js", "smc-app.css", "/assets/bilesenler.css", "studyo-linkedin"]) assert.equal(say(h, d), 0, `${f}: ${d} yüklenmemeli`);
    // kabuk araç betiğinden önce yüklenir (araç S.kaydet ile kabuğa bağlanır)
    assert.ok(h.indexOf("/assets/studyo-kabuk.js") < h.indexOf("/assets/studyo-araclar.js"), f + ": sıra");
  }
});

test("4 sayfa: CSP — satır içi stil/betik, style=, on*= yok; id'ler tekil", () => {
  for (const { f } of SAYFALAR) {
    const h = oku(f);
    assert.doesNotMatch(h, /\sstyle=/i, f);
    assert.doesNotMatch(h, /\son[a-z]+=/i, f);
    assert.doesNotMatch(h, /<style/i, f);
    for (const m of h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) assert.equal(m[2].trim(), "", `${f}: satır içi betik (${m[1]})`);
    const ids = [...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(ids.filter((x, i) => ids.indexOf(x) !== i), [], f + ": çift id");
  }
});

test("form sözleşmesi: topic + IG'de format/cta, Reels'te video radyoları; değerler sunucuyla aynı", () => {
  for (const { f, arac } of SAYFALAR) {
    const h = oku(f);
    assert.match(h, /<textarea class="st-girdi st-konu" id="konu" name="topic" maxlength="350"/, f);
    const degerler = (ad) => [...h.matchAll(new RegExp(`name="${ad}" id="[^"]+" value="([^"]*)"`, "g"))].map((m) => m[1]);
    if (arac === "ig") {
      assert.deepEqual(degerler("format"), ["post", "carousel", "reels"], f);
      assert.deepEqual(degerler("cta"), ["", "save", "comment", "profile", "dm", "link"], f);
      assert.deepEqual(degerler("video"), [], f);
    } else {
      assert.deepEqual(degerler("video"), ["", "talk", "product", "before_after", "howto"], f);
      assert.deepEqual(degerler("format"), [], f);
      assert.deepEqual(degerler("cta"), [], f);
    }
    assert.deepEqual([...h.matchAll(/name="sector" id="[^"]+" value="([^"]*)"/g)].length > 0, true, f + ": sektör");
    assert.deepEqual([...h.matchAll(/data-op="tone" data-ton="([^"]+)"/g)].map((m) => m[1]), ["samimi", "profesyonel", "ogretici", "cesur"], f);
    // LinkedIn'e özgü alanlar bu uçta yok
    for (const yok of ['id="hedef"', 'id="stil"', 'id="gorsel-secim"', 'id="ses-sec"', 'id="li-ek-dlg"']) assert.equal(say(h, yok), 0, `${f}: ${yok}`);
  }
});

test("önizleme: IG akış kartı (uzat var) / Reels 9:16 çerçevesi (uzat yok); #ar-panel data-sabit tabpanel", () => {
  for (const { f, arac } of SAYFALAR) {
    const h = oku(f);
    assert.match(h, /<div class="ar-sahne" id="ar-panel" role="tabpanel" tabindex="-1" data-sabit>/, f);
    assert.match(h, /<div class="st-sekmeler" id="sekmeler" role="tablist"/, f);
    for (const id of ["ar-arac", "ar-kopya", "ar-duzenle", "ar-geri", "ar-tm", "ar-olcu", "ar-bayrak", "cubuk-not", "d-bos", "d-yuk", "d-sonuc", "d-hata", "d-duvar"])
      assert.equal(say(h, `id="${id}"`), 1, `${f}: #${id}`);
    assert.equal(say(h, 'data-op="shorten"'), 1, f);
    if (arac === "ig") {
      assert.equal(say(h, 'data-op="lengthen"'), 1, f);
      for (const id of ["ar-govde", "ar-medya", "ar-medya-ad", "ar-duzen"]) assert.equal(say(h, `id="${id}"`), 1, `${f}: #${id}`);
      assert.match(h, /<article class="ar-ig-kart"/, f);
    } else {
      assert.equal(say(h, 'data-op="lengthen"'), 0, f + ": Reels'te uzat olmamalı");
      for (const id of ["ar-kanca", "ar-soz-metin", "ar-sure", "ar-duzen-k", "ar-duzen-kanca", "ar-duzen-soz"]) assert.equal(say(h, `id="${id}"`), 1, `${f}: #${id}`);
      assert.match(h, /<figure class="ar-reels"/, f);
    }
    // örnek konular kabuğun bağladığı düğmeler
    assert.equal(say(h, '<button type="button" class="st-ornek" data-konu="'), 3, f);
  }
});

test("dil: TR sayfalar lang=tr, EN sayfalar lang=en + smc-en.js; canonical/hreflang ve dil bağlantısı karşı sayfaya", () => {
  const ciftler = [["instagram-aciklama-uretici", "en/instagram-caption-generator"], ["reels-kanca-uretici", "en/reels-hook-generator"]];
  for (const [tr, en] of ciftler) {
    const ht = oku(tr + ".html"), he = oku(en + ".html");
    assert.match(ht, /<html lang="tr">/);
    assert.match(he, /<html lang="en">/);
    assert.equal(say(ht, "/assets/smc-en.js"), 0, tr);
    assert.equal(say(he, "/assets/smc-en.js"), 1, en);
    for (const [h, kendi] of [[ht, tr], [he, en]]) {
      assert.ok(h.includes(`<link rel="canonical" href="/${kendi}">`), kendi + ": canonical");
      assert.ok(h.includes(`<link rel="alternate" hreflang="tr" href="/${tr}">`), kendi);
      assert.ok(h.includes(`<link rel="alternate" hreflang="en" href="/${en}">`), kendi);
    }
    // 08.12: dil bağlantısı üst çubuktan kullanıcı menüsüne geçti (English / Türkçe).
    assert.ok(ht.includes(`<a href="/${en}" hreflang="en" lang="en" data-sabit>English</a>`), tr + ": EN bağlantısı");
    assert.ok(he.includes(`<a href="/${tr}" hreflang="tr" lang="tr" data-sabit>Türkçe</a>`), en + ": TR bağlantısı");
    assert.equal(say(ht, 'class="st-ikon-d st-dil"'), 0, tr + ": üst çubukta ikinci dil bağlantısı yok");
  }
});

test("yan menü: araç sayfasında etkin öğe kendi bağlantısı, konum izi yok (S8); LinkedIn etkin değil", () => {
  const ad = { "instagram-aciklama-uretici": "Instagram açıklaması", "reels-kanca-uretici": "Reels kancası", "en/instagram-caption-generator": "Instagram caption", "en/reels-hook-generator": "Reels hook" };
  for (const [s, a] of Object.entries(ad)) {
    const h = oku(s + ".html");
    assert.equal(say(h, "</ol></nav>"), 0, s + ": konum izi kalktı (başlık aracın adını zaten söylüyor)");
    assert.ok(h.includes(`<a class="st-link" href="/${s}" aria-current="page" data-ipucu="${a}" aria-label="${a}">`), s + ": etkin öğe");
    assert.equal(say(h, 'aria-current="page"'), 1, s + ": yalnız yan menü; alt sekmede LinkedIn işaretli kalmamalı");
    assert.ok(h.includes(`<span class="st-link-ad ck-yan__metin">${a}</span>`), s);
  }
});

test("eski yönlendirme kaldırıldı: 4 sayfa artık /video'ya 301 değil (ürün kararı)", () => {
  const r = join(APP, "_redirects");
  if (!existsSync(r)) return;
  const metin = readFileSync(r, "utf8");
  for (const y of ["/instagram-aciklama-uretici", "/reels-kanca-uretici", "/en/instagram-caption-generator", "/en/reels-hook-generator"])
    assert.ok(!new RegExp(`^${y.replace(/\//g, "\\/")}(\\.html)?\\s`, "m").test(metin), y);
});

test("studyo-araclar.js: /gen/instagram gövdesi — style/goal/length silinir, kind caption|reels; IG format varsayılan post", () => {
  assert.match(JS, /var REELS=!!\(d\.body&&d\.body\.getAttribute\('data-arac'\)==='reels'\);/);
  assert.match(JS, /yol:'\/gen\/instagram'/);
  assert.match(JS, /govde:function\(q\)\{\n\s*delete q\.style;delete q\.goal;delete q\.length;/);
  assert.match(JS, /if\(REELS\)\{q\.kind='reels';delete q\.format;delete q\.cta;/);
  assert.match(JS, /else\{q\.kind='caption';delete q\.video;var f=radyo\('format'\);q\.format=FORMAT\[f\]\?f:'post';/);
  assert.match(JS, /var KAT=125,IG_MAX=2200,/, "Instagram akışı 125 karakterden sonra '… devamı' ile katlanır");
  assert.match(JS, /HOOK_HEDEF=60,HOOK_MAX=80,SAY_HEDEF=140,SAY_MAX=200,HIZ=2\.5;/);
});

test("studyo-araclar.js: /gen/refine — Reels'te uzat yok, say gönderilir; kabuk refine say + flags döndürür", () => {
  assert.match(JS, /if\(REELS&&op==='lengthen'\)return;/);
  assert.match(JS, /var q=\{anon:S\.D\.anon\|\|'',op:op,kind:REELS\?'reels':'caption',text:t,lang:S\.dil\(\)\};/);
  assert.match(JS, /if\(REELS\)q\.say=s;/);
  assert.match(KABUK, /refine:function\(q\)\{return post\('\/gen\/refine',q,30000\)\.then\(function\(r\)\{[^\n]*say:a&&typeof a\.say==='string'\?a\.say:null,flags:a&&Array\.isArray\(a\.flags\)\?a\.flags\.slice\(0,5\):\[\]\}/);
  // marka sesi hatası hata kartı yerine ses satırına gider (kabuk kancası)
  assert.match(KABUK, /if\(cfg&&typeof cfg\.hataIsle==='function'&&cfg\.hataIsle\(h\)\)return;/);
  assert.match(JS, /hataIsle:function\(h\)\{\n\s*if\(h&&h\.kod==='bad_input'&&\/\^voice\/\.test\(h\.field\|\|''\)\)/);
});

test("studyo-araclar.js / .css: yorumlarda sunucu iç dosya adları geçmez", () => {
  const CSS = oku("assets/studyo-araclar.css");
  for (const kaynak of [JS, CSS]) for (const yasak of ["form-worker/", "fw/", "generate.js", "platform.js", "gen-prompt"]) assert.ok(!kaynak.includes(yasak), yasak);
});
