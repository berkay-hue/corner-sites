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
    // örnek konular kabuğun bağladığı düğmeler: tuvaldeki liste + dtux1 konu altı çip satırı (aynı üç örnek; ekranda biri görünür)
    assert.equal(say(h, '<button type="button" class="st-ornek" data-konu="'), 6, f);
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
  assert.match(KABUK, /refine:function\(q\)\{var no=D\.sonNo;return post\('\/gen\/refine',q,30000\)\.then\(function\(r\)\{[^\n]*say:a&&typeof a\.say==='string'\?a\.say:null,flags:a&&Array\.isArray\(a\.flags\)\?a\.flags\.slice\(0,5\):\[\]\}/);
  // marka sesi hatası hata kartı yerine ses satırına gider (kabuk kancası)
  assert.match(KABUK, /if\(cfg&&typeof cfg\.hataIsle==='function'&&cfg\.hataIsle\(h\)\)return;/);
  assert.match(JS, /hataIsle:function\(h\)\{\n\s*if\(h&&h\.kod==='bad_input'&&\/\^voice\/\.test\(h\.field\|\|''\)\)/);
});

test("studyo-araclar.js / .css: yorumlarda sunucu iç dosya adları geçmez", () => {
  const CSS = oku("assets/studyo-araclar.css");
  for (const kaynak of [JS, CSS]) for (const yasak of ["form-worker/", "fw/", "generate.js", "platform.js", "gen-prompt"]) assert.ok(!kaynak.includes(yasak), yasak);
});

/* ---------------- dtux3: düzenleme akışı (gün kilidi, yerel son kayıt, draft_id, yasak işareti, sınır bandı, tek duyuru) ---------------- */
import vm from "node:vm";
const CSS3 = oku("assets/studyo-araclar.css");
const KIT_BIL = readFileSync(new URL("../../kit/panel/js/bilesenler.js", import.meta.url), "utf8");
/* `function ad(` ile başlayan bildirimi dengeli süslü parantezle kes; yorum, dize ve düzenli ifade (karakter sınıfı dahil) içi atlanır */
function fnKes(src, ad) {
  const bas = `function ${ad}(`, i = src.indexOf(bas);
  assert.ok(i >= 0, `bulunamadı: ${ad}`);
  assert.equal(src.indexOf(bas, i + 1), -1, `tek tanım: ${ad}`);
  let j = src.indexOf("{", i), der = 0;
  for (; j < src.length; j++) {
    const c = src[j];
    if (c === "/" && src[j + 1] === "*") { j = src.indexOf("*/", j + 2) + 1; continue; }
    if (c === "/" && src[j + 1] === "/" && src[j - 1] !== "\\") { j = src.indexOf("\n", j); continue; }
    if (c === "'" || c === '"' || c === "`") { for (j++; j < src.length && src[j] !== c; j++) if (src[j] === "\\") j++; continue; }
    if (c === "/" && /[(,=:!&|?;{}[]\s*$/.test(src.slice(Math.max(0, j - 3), j)) && src[j + 1] !== "/" && src[j + 1] !== "*") {
      let sinif = false;
      for (j++; j < src.length; j++) { const k = src[j]; if (k === "\\") { j++; continue; } if (k === "[") sinif = true; else if (k === "]") sinif = false; else if (k === "/" && !sinif) break; }
      continue;
    }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + ad);
}
const gunYaz = (ms) => { const p = {}; new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(ms)).forEach((x) => { p[x.type] = x.value; }); return `${p.year}-${p.month}-${p.day}`; };
const BUGUN = gunYaz(Date.now()), DUN = gunYaz(Date.now() - 864e5);
const SINIR_TR = "Bugünkü 9 düzenleme hakkın doldu; gece yarısı yenilenir.";

test("dtux3 gün kilidi (VE-1): bugün üretim yoksa ya da sınır dolduysa Kısalt/Uzat/Ton kilitli; neden metni var olan cümle", () => {
  const ctx = { st: {}, depo: {}, S: { SINIR: SINIR_TR, depo: (k) => ctx.depo[k] ?? null }, T: (a) => a };
  vm.runInNewContext(["gunTR", "kilitAl", "kilitNeden"].map((f) => fnKes(JS, f)).join("\n") + "\nvar GUN_NEDEN='Düzenleme için önce bugün bir taslak üret.';this.al=kilitAl;this.neden=kilitNeden;this.gun=gunTR;", ctx);
  assert.equal(ctx.gun(), BUGUN, "İstanbul takvim günü (kabuğun smc-son biçimi)");
  const dene = (st, son) => { ctx.st = st; ctx.depo = { "smc-son": son }; vm.runInNewContext("this.k=al()", ctx); return ctx.k; };
  assert.equal(dene({}, BUGUN), null, "bugün üretildi: açık");
  assert.equal(dene({}, DUN), "gun", "dünkü taslak: kilitli");
  assert.equal(dene({}, null), "gun", "bu tarayıcıda hiç üretim yok: kilitli");
  assert.equal(dene({ gunRed: true }, BUGUN), "gun", "sunucu 'önce bugün üret' dedi: yeni üretime kadar kilitli");
  assert.equal(dene({ sinirGun: BUGUN }, BUGUN), "sinir", "bugünkü sınır: gece yarısına kadar kilitli");
  assert.equal(dene({ sinirGun: DUN }, BUGUN), null, "dünkü sınır gün dönünce kalkar");
  assert.equal(dene({ sinirGun: DUN }, DUN), "gun", "gün döndü, bugün üretim yok: gün kilidi");
  vm.runInNewContext("this.n1=neden('sinir');this.n2=neden('gun');this.n3=neden(null)", ctx);
  assert.equal(ctx.n1, SINIR_TR, "sınır metni S.SINIR (hak metni bayt bayt aynı)");
  assert.equal(ctx.n2, "Düzenleme için önce bugün bir taslak üret.");
  assert.equal(ctx.n3, "");
  // gün nedeni J:170 cümlesinin aynısı (yeni metin yok); kabuktaki sınır metni değişmedi
  assert.ok(JS.includes("GUN_NEDEN=T('Düzenleme için önce bugün bir taslak üret.','Write a draft today before editing.')"));
  assert.ok(JS.includes("if(k==='bad_input'&&f==='anon')return GUN_NEDEN;"), "sunucunun 'önce bugün üret' yanıtı aynı dize (tek duyuru karşılaştırması)");
  assert.equal((JS.match(/Düzenleme için önce bugün bir taslak üret\./g) || []).length, 1, "cümlenin tek kopyası");
  assert.ok(KABUK.includes("SINIR:T('Bugünkü 9 düzenleme hakkın doldu; gece yarısı yenilenir.','You’ve used today’s 9 edits; they renew at midnight.')"));
});

test("dtux3 kilit görünümü: aracYaz düğmeleri aria-disabled + aria-describedby ile nedene bağlar; Kopyala ve Düzenle dokunulmaz", () => {
  const a = fnKes(JS, "aracYaz"), s = fnKes(JS, "kilitSatir");
  assert.match(a, /\$\$\('#ar-arac \[data-op\]'\)\.forEach\(function\(b\)\{if\(m\|\|k\)b\.setAttribute\('aria-disabled','true'\);else b\.removeAttribute\('aria-disabled'\);dby\(b,mid,m\);dby\(b,KILIT_ID,!!k\);/);
  assert.match(a, /if\(m\|\|k\)sm\.setAttribute\('aria-disabled','true'\);else sm\.removeAttribute\('aria-disabled'\)/, "Ton özeti de meşgulken ve kilitliyken pasif");
  assert.match(a, /if\(k&&tm&&tm\.open\)tm\.open=false/, "açık Ton menüsü kapanır");
  assert.ok(!/ar-kopya|ar-duzenle/.test(a), "Kopyala ve Düzenle açık kalır");
  // neden satırı çubuğun içinde (son satır), kimlik describedby ile aynı; metin yalnız textContent
  assert.match(JS, /var KILIT_ID='ar-kilit-neden'/);
  assert.match(s, /p=el\('p'\);p\.id=KILIT_ID;p\.appendChild\(el\('span'\)\);a\.appendChild\(p\)/);
  assert.match(s, /p\.hidden=!k;p\.setAttribute\('data-tur',k\|\|''\);p\.firstChild\.textContent=kilitNeden\(k\)/);
  // meşgul kilidi aynı yoldan (arMesgul → aracYaz); üretim ve geri yükleme sonrası kilit yeniden hesaplanır
  assert.match(fnKes(JS, "arMesgul"), /st\.mesgul=m;aracYaz\(\);/);
  assert.match(JS, /medyaYaz\(\);kartBas\(\);sekmeYaz\(\);ciz\(\);geriYaz\(\);tonYaz\(\);not\(''\);aracYaz\(\);/);
  assert.match(JS, /q=q\|\|\{\};st\.q=q;st\.ton=q\.tone\|\|null;st\.gunRed=false;/, "yeni üretim sunucu kaynaklı gün kilidini kaldırır");
  // gün sekme açıkken dönerse: tıklamada yeniden denetlenir, istek gitmez, neden bir kez duyurulur
  assert.match(fnKes(JS, "refine"), /^function refine\(op,ton,btn\)\{\n\s*if\(st\.mesgul\|\|!aktif\(\)\)return;\n[^\n]*\n\s*if\(kilitTazele\(\)\)return;/);
  // pasif düğme tıklaması da kilidi yeniden denetler (gece yarısı geçtiyse sınır kalkar, neden değiştiyse duyurulur); meşgulken hiçbir şey.
  // Kit pasif düğmenin tıklamasını document yakalamasında durdurur: denetim ondan önce, window yakalamasında
  assert.match(JS, /window\.addEventListener\('click',function\(e\)\{var b=e\.target&&e\.target\.closest&&e\.target\.closest\('#ar-arac \[data-op\]'\);\n\s*if\(b&&!b\.hasAttribute\('data-ton'\)&&!st\.mesgul&&st\.ds\.length&&b\.getAttribute\('aria-disabled'\)==='true'\)kilitTazele\(\)\},true\);/);
  assert.match(KIT_BIL, /d\.addEventListener\('click', function \(e\) \{\n\s*var hedef = e\.target\.closest && e\.target\.closest\(ETKILESIMLI\);\n\s*if \(pasifMi\(hedef\)\) \{ e\.preventDefault\(\); e\.stopImmediatePropagation\(\); \}\n\s*\}, true\);/, "kitin yakalaması document'ta (window'dan sonra)");
  // Ton özeti kitin pasif düğme yakalamasında değil: kilitliyken ve meşgulken açılmaz
  assert.match(JS, /tms\.addEventListener\('click',function\(e\)\{if\(tm\.open\)return;if\(st\.mesgul\|\|kilitTazele\(\)\)e\.preventDefault\(\)\}\);/);
  // başka sekmede üretim / sekmeye dönüş kilidi tazeler; bugünkü üretim sunucu kaynaklı gün kilidini kaldırır; istek sürerken dokunulmaz
  assert.match(JS, /window\.addEventListener\('storage',function\(e\)\{if\(e\.key!=='smc-son'\)return;if\(e\.newValue&&e\.newValue===gunTR\(\)\)st\.gunRed=false;if\(st\.ds\.length&&!st\.mesgul\)aracYaz\(\)\}\);/);
  assert.match(JS, /d\.addEventListener\('visibilitychange',function\(\)\{if\(!d\.hidden&&st\.ds\.length&&!st\.mesgul\)aracYaz\(\)\}\);/);
  // süren düğmenin aria-busy'si yalnız istek bitince kalkar
  assert.match(a, /dby\(b,KILIT_ID,!!k\);if\(!m\)b\.removeAttribute\('aria-busy'\)\}\);/);
});

test("dtux3 sınır bandı (UX-9): 429 limit gece yarısına kadar kilitler, bant uyarı tonu ve çubuk genişliğinde; global kapasite kilitlemez", () => {
  const r = fnKes(JS, "refine");
  assert.match(r, /if\(h\.kod==='limit'&&h\.scope!=='global'\)st\.sinirGun=gunTR\(\)\|\|null;else if\(h\.kod==='bad_input'&&h\.field==='anon'&&st\.rfI!==null\)st\.gunRed=true;/);
  assert.match(r, /arMesgul\(false\);if\(bayat\)return;var m=refineHata\(h\),k=kilitAl\(\);\n\s*if\(k&&kilitNeden\(k\)===m\)\{not\(''\);S\.durum\(m\)\}else not\(adOn\(n\)\+m,h\.kod==='limit'\?'uyari':'hata'\)\}\);/);
  // CSS: neden satırı çubuğun son satırı (tam satır), metni çubuğu genişletmez; sınır uyarı bandı; pasif düğme kesik çizgili
  assert.match(CSS3, /#ar-kilit-neden\{flex:1 1 100%;min-width:0;margin:0;border-radius:var\(--ck-r-md\);contain:inline-size\}/);
  assert.match(CSS3, /#ar-kilit-neden\[data-tur="sinir"\]\{background:var\(--warn-soft\)\}/);
  assert.match(CSS3, /#ar-kilit-neden\[data-tur="sinir"\]>span\{padding:var\(--s2\) var\(--s3\);font:var\(--t-14-o\);color:var\(--warn\)\}/);
  assert.match(CSS3, /#ar-arac \.btn\.st-rf\[aria-disabled="true"\]:not\(\[aria-busy="true"\]\),#ar-arac \.btn\.st-rf\[aria-disabled="true"\]:not\(\[aria-busy="true"\]\):hover\{border-style:dashed;/);
  const fc = CSS3.slice(CSS3.indexOf("@media (forced-colors:active){\n  #form.st-yaz"));
  assert.match(fc.slice(0, fc.indexOf("\n}")), /#ar-kilit-neden\[data-tur="sinir"\]\{border:1px solid CanvasText\}/);
});

test("dtux3 draft_id (VE-3): refine isteği düzeltilen taslağın kimliğini taşır; yalnız pozitif güvenli tam sayı", () => {
  const satir = JS.match(/\n\s*(var tid=Number\(st\.tids\[st\.i\]\);if\(tid>0&&Number\.isSafeInteger\(tid\)\)q\.draft_id=tid;)/);
  assert.ok(satir, "draft_id satırı");
  const r = fnKes(JS, "refine");
  assert.ok(r.indexOf("q.draft_id=tid") > r.indexOf("var q={anon:S.D.anon||'',op:op,kind:REELS?'reels':'caption',text:t,lang:S.dil()};"), "gövde kurulduktan sonra");
  assert.ok(r.indexOf("q.draft_id=tid") < r.indexOf("S.refine(q)"), "istekten önce");
  for (const [id, bek] of [[901, 901], ["902", 902], [0, undefined], [-3, undefined], [1.5, undefined], [null, undefined], [undefined, undefined], ["abc", undefined], [2 ** 53, undefined]]) {
    const ctx = { st: { tids: [id], i: 0 }, q: {} };
    vm.runInNewContext(satir[1], ctx);
    assert.equal(ctx.q.draft_id, bek, `id ${String(id)}`);
  }
});

test("dtux3 yerel son kayıt (VE-2): elle düzenleme, Kısalt/Uzat/Ton, geri al ve kanca son kaydı günceller; Reels'te 5. değer konuşma satırı", () => {
  assert.match(fnKes(JS, "kalici"), /S\.sonMetin\(n,x\.text,st\.tids\[n\],null,REELS\?x\.say:undefined\)/);
  assert.match(fnKes(JS, "duzenBitir"), /st\.acik=true;ciz\(\);if\(!kayitsiz\)kalici\(st\.i\);\n\}$/);
  assert.match(fnKes(JS, "refine"), /tonYaz\(\);kalici\(n\);[\s\S]*st\.acik=true;ciz\(\);geriYaz\(\);/, "hata2: isteğin başladığı taslağa (n) yazar; refine başarısı (kimlik kabukta taslakId ile önce yenilenir)");
  assert.match(JS, /sec\(i,false\);kalici\(i\);not\(T\('Geri alındı\.','Undone\.'\),'ok'\);/);
  assert.match(JS, /x\.text=y;bayrakTazele\(x\);st\.acik=true;ciz\(\);geriYaz\(\);kalici\(st\.i\);/);
  // kabuk refine yanıtında önce kayıt notunu (taslakId → yeni kimlik), sonra sayfanın then'ini çalıştırır
  assert.match(KABUK, /refine:function\(q\)\{var no=D\.sonNo;return post\('\/gen\/refine',q,30000\)\.then\(function\(r\)\{hakAl\(r\);hakYaz\(\);if\(no===D\.sonNo\)kayitNot\(r,true\);/);
  assert.match(KABUK, /function sonMetin\(i,text,id,sunucu\)\{/);
  // yeni sonuç gelirken açık düzenleme önce (eski taslaklarla) kapanır ve kayda yazılmaz: eski metin yeni ilk taslağın üstüne geçmez
  const g = JS.slice(JS.indexOf("goster:function(r,q,o){"), JS.indexOf("/* sunucu sözleşmesi: caption"));
  assert.ok(g.indexOf("if(st.duzen)duzenBitir(true);") >= 0 && g.indexOf("if(st.duzen)duzenBitir(true);") < g.indexOf("st.ds="), "goster: düzenleme st.ds'den önce kapanır");
  assert.equal((g.match(/duzenBitir\(/g) || []).length, 1, "goster'da tek kapanış");
  // vm: kalici sekmenin metnini, kimliğini ve (Reels) konuşma satırını kabuğa verir
  const SON4 = function (i, text, id, sunucu) { SON4.c.push([...arguments]); }, SON5 = function (i, text, id, sunucu, say) { SON5.c.push([...arguments]); };
  const kal = (reels, sonMetin, kSay, say = "söz") => {
    sonMetin.c = [];
    const ctx = { REELS: reels, st: { ds: [{ text: "a" }, { text: "ELLE", say }], tids: [901, 904], kSay }, S: { sonMetin } };
    vm.runInNewContext(fnKes(JS, "kalici") + "\nkalici(1);kalici(5);", ctx);
    return sonMetin.c;
  };
  assert.deepEqual(kal(false, SON4, []), [[1, "ELLE", 904, null, undefined]], "IG");
  assert.deepEqual(kal(true, SON4, [undefined, "söz"]), [[1, "ELLE", 904, null, "söz"]], "Reels, konuşma satırı kayıttakiyle aynı (kanca, elle ekran metni, geri al)");
  // Reels, konuşma satırı değişti (Kısalt/Ton ya da elle): kabuk onu saklayamadığı için kayıt yazılmaz (karışık çift + başka taslağa giden kimlik olmaz)
  assert.deepEqual(kal(true, SON4, [undefined, "eski söz"]), [], "Reels, 4 değerli kabuk: yazılmaz");
  assert.deepEqual(kal(true, SON5, [undefined, "eski söz"]), [[1, "ELLE", 904, null, "söz"]], "kabuk 5. değeri sakladığında (dtux10) kural kalkar");
  assert.match(KABUK, /function sonMetin\(i,text,id,sunucu\)\{/, "bugünkü kabuk 4 değerli: Reels kuralı etkin (dtux10 bu testi günceller)");
  // kayıttaki konuşma satırı: yeni sonuç ve geri yüklemede sekmelerle birlikte alınır, Temizle'de boşalır
  assert.match(JS, /st\.tids=\[\];st\.oncekiId=null;st\.kSay=st\.ds\.map\(function\(x\)\{return x\.say\}\);/);
  assert.match(JS, /temizle:function\(\)\{if\(st\.duzen\)duzenBitir\(\);st\.ds=\[\];st\.i=0;st\.onceki=\[\];st\.rfI=null;st\.tids=\[\];st\.oncekiId=null;st\.kSay=\[\];/);
});

test("dtux3 yasak ifade işareti (VE-4): elle düzenlemede yerelde yeniden hesaplanır; liste yoksa sunucunun işareti kalır", () => {
  const sabit = (ad) => `var ${ad}=` + JS.match(new RegExp(`var ${ad}=(\\{[^}]*\\}|/.*?/u);\\n`))[1] + ";\n";
  const kod = sabit("HARF") + sabit("BENZER") + sabit("GORUNMEZ") + ["yasakHarf", "yasakKatla", "yasakVar", "yasakListe", "bayrakli", "bayrakTazele"].map((f) => fnKes(JS, f)).join("\n");
  const kur = (banned, reels = false) => { const ctx = { REELS: reels, window: {}, SMCSes: null }; ctx.SMCSes = { voice: () => (banned ? { banned } : null) }; ctx.window.SMCSes = ctx.SMCSes; vm.runInNewContext(kod, ctx); return ctx; };
  const c = kur(["sabır", "Bedava"]);
  const x = { text: "Bir Sabır sorunu.", flags: ["banned"] };
  assert.equal(c.bayrakTazele(x), false, "sözcük duruyor: işaret aynı");
  assert.deepEqual([...x.flags], ["banned"]);
  x.text = "Bir zaman sorunu.";
  assert.equal(c.bayrakTazele(x), true, "sözcük silindi: işaret kalkar");
  assert.deepEqual([...x.flags], []);
  x.text = "Şimdi BEDAVAYA deneyin";
  assert.equal(c.bayrakTazele(x), true, "yeni yasak sözcük (Türkçe harf + ek) işareti geri getirir");
  assert.deepEqual([...x.flags], ["banned"]);
  // sunucunun eşlemesiyle aynı (alt dize + görünmez karakter atma): kelime metinde durdukça işaret kalkmaz
  assert.equal(c.yasakVar("kargoücretsiz", ["ücretsiz"]), true, "bitişik yazım");
  assert.equal(c.yasakVar("%100ücretsiz", ["ücretsiz"]), true, "rakamdan sonra");
  assert.equal(c.yasakVar("üc\u200bretsiz", ["ücretsiz"]), true, "araya görünmez karakter");
  assert.equal(c.yasakVar("ｂｅｄａｖａ", ["bedava"]), true, "tam genişlik");
  assert.equal(c.yasakVar("bеdava", ["bedava"]), true, "Kiril benzer harf");
  assert.equal(c.yasakVar("SABIR", ["sabır"]), true, "ı/I katlanır");
  assert.equal(c.yasakVar("İzle", ["izle"]), true, "İ/i katlanır");
  // Reels: ekran metni + konuşma satırı birlikte; long_hook işareti korunur ve uyarı göstermez
  const r = kur(["izle"], true), y = { text: "Kanca", say: "Sonuna kadar izle.", flags: ["long_hook", "banned"] };
  y.say = "Sonuna kadar bak.";
  assert.equal(r.bayrakTazele(y), true);
  assert.deepEqual([...y.flags], ["long_hook"]);
  assert.equal(r.bayrakli(y), false);
  // liste yok (marka sesi boş ya da yasak kelime yok): sunucunun işareti olduğu gibi kalır
  for (const l of [null, [], ["  "]]) {
    const z = { text: "temiz metin", flags: ["banned"] };
    assert.equal(kur(l).bayrakTazele(z), false);
    assert.deepEqual([...z.flags], ["banned"]);
  }
  // bağlantılar: girdi her tuşta tazeler (görünür değişince çizer), kanca da tazeler; bayrakYaz aynı kuralla gösterir
  assert.match(JS, /if\(REELS\)reelsYaz\(\);olcuYaz\(\);if\(bayrakTazele\(x\)\)bayrakYaz\(\)\}\);/);
  assert.match(fnKes(JS, "bayrakYaz"), /var var_=bayrakli\(aktif\(\)\);/);
  // bayrak metni değişmedi (yeni cümle K6 kararına bağlı)
  assert.ok(JS.includes("T('Bu taslakta kaçınman gereken bir ifade olabilir; paylaşmadan önce kontrol et.','This draft may contain a phrase you should avoid; check it before posting.')"));
});

test("dtux3 yasak ifade işareti: yerel eşleme sunucunun banMatch kuralıyla birebir (yerel hesap sunucunun işaretini haksız kaldırmaz)", async () => {
  const { banMatch } = await import("./gen-prompt.js");
  const sabit = (ad) => `var ${ad}=` + JS.match(new RegExp(`var ${ad}=(\\{[^}]*\\}|/.*?/u);\\n`))[1] + ";\n";
  const ctx = {};
  vm.runInNewContext(sabit("HARF") + sabit("BENZER") + sabit("GORUNMEZ") + ["yasakHarf", "yasakKatla", "yasakVar"].map((f) => fnKes(JS, f)).join("\n"), ctx);
  const listeler = [["ücretsiz"], ["bedava", "Garanti"], ["SABIR"], ["izle"], ["kâr"], [" "], ["ｓｏｎ"], ["c\uFE0Fok"], ["%100"]];
  const metinler = ["kargoücretsiz", "%100ücretsiz", "üc\u200bretsiz", "Ücret\u00ADsiz", "Şimdi BEDAVAYA", "abedava", "GARANTİLİ", "sabır", "Sabir", "İzle",
    "kar", "KÂR", "ｓｏｎ dakika", "son", "çok", "c\uFE0Fok", "c\u200dok", "temiz metin", "", "%100 memnun", "\u{E0041}izle", "bеdava", "ızle"];
  for (const l of listeler) for (const t of metinler) assert.equal(ctx.yasakVar(t, l), banMatch(t, l), JSON.stringify([t, l]));
});

test("dtux3 kilitTazele: pasif düğmede kilit yeniden hesaplanır; gece yarısı sınır kalkar, neden değişirse bir kez duyurulur", () => {
  const durum = [];
  const ctx = { S: { durum: (m) => durum.push(m) }, KILIT_ID: "ar-kilit-neden", satir: null, yeni: null, document: { getElementById: () => ctx.satir },
    aracYaz: () => ctx.yeni, kilitNeden: (k) => "N:" + k };
  vm.runInNewContext(fnKes(JS, "kilitTazele") + "\nthis.tz=kilitTazele;", ctx);
  const dene = (once, yeni) => { ctx.satir = once === undefined ? null : { hidden: !once, getAttribute: () => once || "" }; ctx.yeni = yeni; durum.length = 0; return [ctx.tz(), [...durum]]; };
  assert.deepEqual(dene("sinir", null), [false, []], "gece yarısı geçti, bugün üretim var: kilit kalkar, istek sürer");
  assert.deepEqual(dene("sinir", "gun"), [true, ["N:gun"]], "gece yarısı geçti, bugün üretim yok: yeni neden bir kez duyurulur");
  assert.deepEqual(dene("sinir", "sinir"), [true, []], "aynı neden: ikinci duyuru yok");
  assert.deepEqual(dene(undefined, "gun"), [true, ["N:gun"]], "ilk kilit: neden duyurulur");
  assert.deepEqual(dene(null, null), [false, []], "kilit yok");
});

test("dtux3 tek duyuru (HI-7): refine ilerleme/sonuç/hata yalnız görünür #cubuk-not'ta; S.durum yalnız kilit nedeninde", () => {
  const r = fnKes(JS, "refine");
  assert.ok(!r.includes("S.durum(RMESAJ"), "ilerleme ve sonuç ikinci kez duyurulmaz");
  assert.match(r, /arMesgul\(true,btn\);not\(RMESAJ\[op\]\[0\]\);\n/);
  assert.match(r, /not\(RMESAJ\[op\]\[1\]\+' '\+T\('İstersen geri alabilirsin\.','You can undo it if you like\.'\),'ok'\);\n/);
  const durumlar = r.match(/S\.durum\([^)]*\)+/g) || [];
  assert.deepEqual(durumlar, ["S.durum(m)"], "yalnız kilit nedeni (görünür satır canlı bölge değil)");
  assert.match(fnKes(JS, "kilitTazele"), /k=aracYaz\(\);\n\s*if\(k&&k!==o\)S\.durum\(kilitNeden\(k\)\);return !!k\}/, "kilit nedeni yalnız değişince bir kez");
  for (const id of ["instagram-aciklama-uretici", "reels-kanca-uretici", "en/instagram-caption-generator", "en/reels-hook-generator"])
    assert.match(oku(id + ".html"), /<p class="st-cubuk-not not" id="cubuk-not" role="status"><\/p>/, id);
});

/* ---------------- dtux1: 390 ilk ekranı (duvar önde, örnek çipleri konunun altında, iskelet sınıfı, boş durum hizası) ---------------- */
/* `@media (...)` bloğunu dengeli süslü parantezle kes (ilk eşleşen `bas` dizesinden) */
function blokKes(src, bas) {
  const i = src.indexOf(bas); assert.ok(i >= 0, "blok yok: " + bas);
  let j = src.indexOf("{", i), der = 0;
  for (; j < src.length; j++) { if (src[j] === "{") der++; else if (src[j] === "}" && --der === 0) return src.slice(i, j + 1); }
  throw new Error("kapanmadı: " + bas);
}
const DAR1 = blokKes(CSS3, "@media (max-width:768px){\n  /* çerez şeridinin");
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");

test("dtux1 duvar önde (OZ-7, UX-2; Ç2): ≤768'de duvar görünümünde tuval formun önüne geçer; DOM sırası ve geniş ekran aynı", () => {
  // kabuk görünümü .st-onizle[data-gorunum] olarak yazıyor (K değişmez)
  assert.match(KABUK, /var p=\$\('\.st-onizle'\);if\(p\)p\.setAttribute\('data-gorunum',v\);/);
  // ≤768: ızgara tek sütunlu grid (blok akışta order çalışmaz), tuval order:-1, duvar kartı üstte boşluksuz, iç boşluk blog kalıbı
  assert.ok(DAR1.includes('#icerik>.st-izgara:has(>.st-onizle[data-gorunum="duvar"]){display:grid;grid-template-columns:minmax(0,1fr);gap:0;align-items:stretch}'));
  assert.ok(DAR1.includes('#icerik .st-izgara>.st-onizle[data-gorunum="duvar"]{order:-1}'));
  assert.ok(DAR1.includes('#icerik .st-onizle[data-gorunum="duvar"]>#d-duvar{margin-top:0;padding:var(--s4)}'));
  // yalnız dar ekranda: blok dışında data-gorunum="duvar" kuralı yok (≥769 düzeni aynı)
  assert.equal(yorumsuz(CSS3.replace(DAR1, "")).includes('data-gorunum="duvar"'), false);
  for (const { f } of SAYFALAR) {
    const h = oku(f);
    // DOM sırası: form (h1 içinde) önce, tuval sonra; duvar kartı tuvalde, metinleri kabuk yazar (HTML'de boş başlık)
    assert.ok(h.indexOf('id="form"') < h.indexOf('class="st-onizle"'), f);
    assert.ok(h.indexOf('class="st-onizle"') < h.indexOf('id="d-duvar"'), f);
    assert.match(h, /<h2 id="duvar-baslik" tabindex="-1"><\/h2>/, f);
  }
});

test("dtux1 örnek çipleri (OZ-1, UX-7): konunun altında tuvaldeki üç örnekle aynı data-konu; yalnız ≤768; tuval listesi ≤768'de gizli; konu doluyken satır kalkar", () => {
  for (const { f, en } of SAYFALAR) {
    const h = oku(f);
    const alan = h.slice(h.indexOf('<div class="st-alan">'), h.indexOf('<fieldset', h.indexOf('<div class="st-alan">')));
    const m = alan.match(/<div class="ar-ornek-cip" role="group" aria-labelledby="ar-ornek-ad"><span class="ar-ornek-ad" id="ar-ornek-ad">([^<]+)<\/span>(.*?)<\/div>/);
    assert.ok(m, f + ": çip satırı konu alanında");
    assert.ok(alan.indexOf('id="konu"') < alan.indexOf("ar-ornek-cip") && alan.indexOf('id="aktarim-not"') < alan.indexOf("ar-ornek-cip"), f + ": konu ve notlardan sonra");
    // başlık var olan dize ("Bir örnekle dene" / "Try an example"), tuvaldeki listenin başlığıyla aynı
    assert.equal(m[1], en ? "Try an example" : "Bir örnekle dene", f);
    assert.match(h, new RegExp(`<p class="st-ornekler-ad">${m[1]}</p>`), f);
    const cip = [...m[2].matchAll(/<button type="button" class="st-ornek" data-konu="([^"]+)">.*?<span>([^<]+)<\/span><\/button>/g)].map((x) => [x[1], x[2]]);
    const liste = h.slice(h.indexOf('<div class="st-ornekler">'), h.indexOf('id="d-yuk"'));
    const tuval = [...liste.matchAll(/<button type="button" class="st-ornek" data-konu="([^"]+)">.*?<span>([^<]+)<\/span><\/button>/g)].map((x) => [x[1], x[2]]);
    assert.equal(cip.length, 3, f);
    assert.deepEqual(cip, tuval, f + ": aynı üç örnek, aynı metin");
    // :placeholder-shown için konu alanında yer tutucu şart
    assert.match(h, /id="konu" name="topic"[^>]* placeholder="[^"]+"/, f);
  }
  // kabuk sayfadaki her [data-konu]'yu bağlar; dokunuşta tek duyuru, odak konuya taşınmaz (J değişmez)
  assert.match(KABUK, /\$\$\('\[data-konu\]'\)\.forEach\(cipBagla\);/);
  const cb = fnKes(KABUK, "cipBagla");
  assert.equal((cb.match(/durum\(/g) || []).length, 1, "dokunuşta tek duyuru");
  assert.match(cb, /if\(t\)\{durum\(T\('Konu yazıldı; istersen düzenle\.','Topic added; edit it if you like\.'\)\);konuGoster\(\);/);
  assert.equal(JS.includes("ar-ornek-cip"), false, "J çip satırını bilmez");
  // CSS: geniş ekranda yok; ≤768'de yatay kayan satır, ≥44 px hedef, odak halkası kırpılmaz; tuval listesi gizli; konu doluyken satır gizli
  assert.match(yorumsuz(CSS3.replace(DAR1, "")), /\n\.ar-ornek-cip\{display:none\}/);
  assert.ok(DAR1.includes(".ar-ornek-cip{display:flex;align-items:center;"));
  assert.ok(DAR1.includes("padding:calc(var(--odak-kalin) + var(--odak-aralik)) var(--ar-k);overflow-x:auto;"));
  assert.match(DAR1, /\.ar-ornek-cip \.st-ornek\{flex:none;width:auto;min-height:var\(--dokunma\);/);
  assert.ok(DAR1.includes("#form:has(#konu:not(:placeholder-shown)) .ar-ornek-cip{display:none}"));
  assert.ok(DAR1.includes("#d-bos .st-ornekler{display:none}"));
  assert.ok(DAR1.indexOf("#d-bos .st-ornekler{display:none}") > 0 && CSS3.indexOf("#d-bos .st-ornekler{display:grid") < CSS3.indexOf(DAR1), "gizleme kuralı genel kuraldan sonra");
  // 673–768: form iç boşluğu 16 px'ten geniş; çip satırı taşmaz, sarar (kesik çip yok)
  const ORTA = blokKes(CSS3, "@media (min-width:673px) and (max-width:768px){");
  assert.ok(ORTA.includes(".ar-ornek-cip{flex-wrap:wrap;margin-inline:0;padding-inline:0;overflow:visible}"));
  assert.ok(CSS3.indexOf(ORTA) > CSS3.indexOf(DAR1), "dar bloktan sonra");
  const fc = CSS3.slice(CSS3.indexOf("@media (forced-colors:active){\n  #form.st-yaz"));
  assert.ok(fc.slice(0, fc.indexOf("\n}")).includes("#d-bos .st-ornek:focus-visible,.ar-ornek-cip .st-ornek:focus-visible{outline-color:Highlight}"));
});

test("dtux1 iskelet (HI-8): kapsayıcıda .isk yok (forced-colors'ta dolu kutu olmaz); satırlar isk isk-sat, avatar isk isk-yuv (blog kalıbı)", () => {
  for (const { f } of SAYFALAR) {
    const h = oku(f);
    const yuk = h.slice(h.indexOf('id="d-yuk"'), h.indexOf('id="yuk-vazgec"'));
    assert.equal(yuk.includes('class="isk isk-kart"'), false, f);
    assert.equal(/class="isk"/.test(yuk), false, f + ": düz .isk sarmalayıcı yok");
    assert.match(yuk, /<div class="isk-kart" aria-hidden="true"><div class="isk-satir"><span class="isk isk-yuv"><\/span><div><span class="isk isk-sat o"><\/span><span class="isk isk-sat k"><\/span><\/div><\/div>/, f);
    assert.equal(say(yuk, 'class="isk isk-sat'), 7, f);
    assert.equal((yuk.match(/isk-sat[ "]/g) || []).length, 7, f + ": .isk'siz satır kalmadı");
  }
  // parıltı ve forced-colors zemini .isk'te (ST değişmez)
  const ST = oku("assets/studyo.css");
  assert.match(ST, /\n\.isk\{display:block;border-radius:var\(--r-s\);background:linear-gradient/);
  assert.match(ST, /\.isk\{background:GrayText\}/);
});

test("dtux1 boş durum hizası (UX-14): hayalet ve örnek listesi aynı genişlik (IG 470, Reels 360); hayalet sekmelerde etkin sekme görünümü yok", () => {
  assert.match(CSS3, /\n\.ar-hayalet\{width:100%;max-width:470px;/);
  assert.match(CSS3, /\n#d-bos \.st-ornekler\{display:grid;gap:0;width:100%;max-width:470px;/);
  // Reels: sonuç dar 9:16 çerçeve; sekme şeridi ve liste 360'ta birlikte (sol kenar yine aynı)
  assert.match(CSS3, /\nbody\[data-arac="reels"\] \.ar-hayalet,body\[data-arac="reels"\] #d-bos \.st-ornekler\{max-width:360px\}/);
  assert.match(CSS3, /\n#d-bos\{max-width:520px;/, "kap ikisinden geniş: ikisi de ortalı, sol kenar aynı");
  assert.equal(CSS3.includes(".ar-h-sekme span:first-child"), false);
  assert.match(CSS3, /\n\.ar-h-sekme\{[^}]*color:var\(--ink3\)/);
});
