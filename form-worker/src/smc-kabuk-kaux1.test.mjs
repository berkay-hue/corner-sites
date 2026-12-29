// node --test src/smc-kabuk-kaux1.test.mjs — kaux1 (kaux/YOL.md '### kaux1' madde 1–6; HI-1a, HR-1/HI-6/UX-18, UX-21, OZ-5/UX-6a, UX-6c, UX-16).
// Ağ yok; HTML ve CSS kaynağı okunur.
// 1) preconnect (HI-1a) YAPILMADI, Berkay kararı bekliyor: kit lint §0 'dis-kaynak' kuralı <link href> dış adresini (preconnect dahil)
//    yasaklar ve izin kabul etmez; kit değişmez. Seçenekler: kit lint istisnası ya da _headers'ta Link başlığı. Test iki yolu da kapatmaz:
//    yalnız zemini sabitler (53 sayfada meta api-base tam https://api.socialmediacorner.co, statik 6 sayfada yok, CSP connect-src bu alanı
//    içerir); preconnect testi karar gelene kadar skip.
// 2) forced-colors: çekmecede (html.pn-cekmece) bulunduğun sayfa Highlight/HighlightText; ≤860 surface zemini (0,3,1) kuralından sonra gelir;
//    klavye odağında dışta --odak-halka (zorunlu renklerde 3px Highlight).
// 3) forced-colors: menüdeki Tema ve Yoğunluk segmentinde seçili düğme Highlight/HighlightText (katmansız button{color:inherit} kiti eziyordu).
// 4) Dokunmatikte ve ≤560'ta menüdeki "Komut paleti" satırında kısayol (ck-kbd) gizli; satır adı ve aria-keyshortcuts aynı.
// 5) "Çıkış yap" (#cikis, [data-cikis]) menüde --danger metin, zemin yok; açık ve koyu temada ≥4,5:1 (yüzey ve hover zemini); çıkış sürerken
//    (aria-busy) de --danger, imleç progress; zorunlu renklerde --danger CanvasText. Menüde amber yok.
// 6) Yasal "Kısaca" kartı (.belge-ozet) başlığı margin-top:0; 4 yasal sayfa, metin aynı.
// 7) ?v: panel.css f22 (59), studyo.css f52 (53), smc-app.css f7 (6) TR + EN; eski sürüm yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const PC = oku("assets/panel.css"), SC = oku("assets/studyo.css"), SA = oku("assets/smc-app.css"), TOK = oku("assets/tokens.css"), UH = oku("assets/ust-hesap.js");
const HTML = [];
(function gez(d) { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) HTML.push(p); } })("");
const yorumsuz = (c) => c.replace(/\/\*[\s\S]*?\*\//g, "");
/* @media (forced-colors:active){...} bloklarının gövdeleri (iç içe parantez sayılır) */
const forcedBloklar = (css) => { const c = yorumsuz(css), out = []; let i = 0;
  while ((i = c.indexOf("@media (forced-colors:active){", i)) >= 0) { let j = c.indexOf("{", i) + 1, d = 1; const b = j; for (; j < c.length && d; j++) { if (c[j] === "{") d++; else if (c[j] === "}") d--; } out.push({ bas: i, govde: c.slice(b, j - 1) }); i = j; }
  return out; };
const hex = (h) => { const x = h.replace("#", ""); return [0, 2, 4].map((k) => parseInt(x.slice(k, k + 2), 16)); };
const L = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const oran = (a, b) => { const x = L(hex(a)), y = L(hex(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/* tokens.css'te bir değişkenin sırasıyla tanımları (açık, koyu, sistem koyu, forced) */
const tanim = (ad) => [...TOK.matchAll(new RegExp(`--${ad}:([^;}]+)`, "g"))].map((m) => m[1].trim());

/* ---------- 1) preconnect: karar bekliyor ---------- */
const API = "https://api.socialmediacorner.co";
const STATIK = ["kosullar.html", "kvkk.html", "en/terms.html", "en/privacy.html", "404.html", "en/404.html"];
test("1 preconnect zemini: 53 sayfada (TR + EN) meta api-base tam API alanı, statik 6 sayfada yok; CSP connect-src API alanını içerir", () => {
  assert.equal(HTML.length, 59);
  let say = 0;
  for (const p of HTML) {
    const m = [...oku(p).matchAll(/<meta name="api-base" content="([^"]*)">/g)].map((x) => x[1]);
    if (STATIK.includes(p)) { assert.equal(m.length, 0, p); continue; }
    assert.deepEqual(m, [API], p);
    say++;
  }
  assert.equal(say, 53);
  assert.ok(HTML.some((p) => p.startsWith("en/") && !STATIK.includes(p)), "EN sayfalar dahil");
  const csp = [...oku("_headers").matchAll(/Content-Security-Policy: (.+)/g)].map((m) => m[1]);
  assert.ok(csp.length >= 1);
  for (const c of csp) assert.ok(c.split(";").some((d) => /^\s*connect-src /.test(d) && d.split(/\s+/).includes(API)), c.slice(0, 60));
});
test.skip("1 preconnect (HI-1a): 53 sayfada <link rel=preconnect href=API crossorigin>, statikte yok — Berkay kararı bekliyor (kit lint istisnası ya da _headers Link)", () => {});

/* ---------- 2) forced-colors çekmece ---------- */
test("2 forced-colors: çekmecede bulunduğun sayfa Highlight/HighlightText, gölge yok; ≤860 surface kuralından sonra; 1280 ray kuralı aynı", () => {
  const c = yorumsuz(PC), K = 'html.pn-cekmece .st-link[aria-current="page"]{background:Highlight;color:HighlightText;box-shadow:none}';
  const fb = forcedBloklar(PC).find((b) => b.govde.includes(K));
  assert.ok(fb, "kural forced-colors bloğunda");
  const yuzey = c.indexOf('html.pn-cekmece .st-link[aria-current="page"]{border:0;background:var(--surface)');
  assert.ok(yuzey > 0 && fb.bas > yuzey, "aynı özgüllükte (0,3,1), sonra gelir");
  assert.equal(c.split(K).length - 1, 1);
  /* odakta dış halka: forced bloğunda, zorunlu renklerde --odak-halka 3px Highlight */
  assert.ok(fb.govde.includes('html.pn-cekmece .st-link[aria-current="page"]:focus-visible{box-shadow:var(--odak-halka)}'));
  assert.match(TOK, /--odak-halka:0 0 0 3px Highlight;/);
  /* forced-color-adjust:none studyo.css'ten gelir (1280 rayda değişiklik yok) */
  assert.ok(forcedBloklar(SC).some((b) => b.govde.includes('.st-link[aria-current="page"],.st-sekmeler [role="tab"][aria-selected="true"]{forced-color-adjust:none;background:Highlight;color:HighlightText;border-color:Highlight}')));
});

/* ---------- 3) forced-colors menü segmenti ---------- */
test("3 forced-colors: menüde seçili Tema ve Yoğunluk düğmesi Highlight/HighlightText (katmansız button{color:inherit} kiti eziyordu)", () => {
  const K = '.st-menu [role="radio"][aria-checked="true"]{forced-color-adjust:none;background:Highlight;color:HighlightText;border-color:Highlight}';
  assert.ok(forcedBloklar(SC).some((b) => b.govde.includes(K)));
  assert.ok(yorumsuz(SC).includes("button,input,select,textarea{font:inherit;color:inherit}"), "sebep: katmansız taban");
  /* menüde iki segment: Tema (HTML) ve Yoğunluk (ust-hesap.js) — ikisi de role=radio */
  const h = oku("genel-bakis.html");
  assert.match(h, /<div class="ck-seg ck-seg--tam" role="radiogroup" aria-label="Tema" data-ck-tema><button type="button" role="radio"/);
  assert.ok(UH.includes("k.className='st-menu-tema st-menu-yogunluk';"));
});

/* ---------- 4) dokunmatikte kısayol ---------- */
test("4 menü Komut paleti: ≤560 ve dokunmatikte ck-kbd gizli (Ara düğmesiyle aynı kalıp); satır adı ve aria-keyshortcuts aynı", () => {
  const c = yorumsuz(PC), K = '@media (max-width:560px),(pointer:coarse){.st-menu .st-menu-palet .ck-kbd{display:none}}';
  assert.equal(c.split(K).length - 1, 1);
  assert.ok(c.indexOf(K) > c.indexOf(".st-menu .st-menu-palet .ck-kbd{margin-left:auto;color:var(--ink3)}"));
  assert.ok(yorumsuz(SC).includes("@media (max-width:560px),(pointer:coarse){.st-ara .ck-kbd{display:none}}"), "aynı kalıp");
  assert.ok(UH.includes("sp.textContent=T('Komut paleti','Command palette');kb.className='ck-kbd';kb.setAttribute('aria-hidden','true');"));
  assert.ok(UH.includes("pb.setAttribute('aria-keyshortcuts',MAC?'Meta+K':'Control+K');"));
});

/* ---------- 5) Çıkış yap ---------- */
test("5 Çıkış yap: menüde --danger metin, zemin yok, çıkış sürerken de --danger (imleç progress); özgüllük hover ve taban kurallarını geçer", () => {
  const c = yorumsuz(SC), K = '.st-menu :is(#cikis,[data-cikis]){color:var(--danger)}';
  assert.ok(!/:is\(#cikis,\[data-cikis\]\):not\(\[aria-busy/.test(c), "meşgulde renk sıçraması yok");
  assert.equal(c.split(K).length - 1, 1);
  assert.ok(c.indexOf(K) > c.indexOf('.st-menu [aria-busy="true"]{cursor:progress;color:var(--ink3)}'));
  assert.ok(c.indexOf(K) > c.indexOf('.st-menu a:hover,.st-menu button:not([role="radio"]):hover{background:var(--yuzey-hover);color:var(--ink)}'));
  assert.ok(!/#cikis[^{]*\{[^}]*background/.test(c), "Çıkış'a ayrı zemin yok");
  /* zorunlu renklerde --danger CanvasText (tokens forced bloğu) */
  assert.equal(tanim("danger").at(-1), "CanvasText");
});
test("5 Çıkış yap kontrastı: --danger açık #fff ve hover zemininde, koyu yüzey ve hover zemininde ≥4,5:1", () => {
  const D = tanim("danger"), Y = tanim("surface"), H = tanim("yuzey-hover");
  assert.ok(oran(D[0], Y[0]) >= 4.5 && oran(D[0], H[0]) >= 4.5, `açık ${oran(D[0], Y[0]).toFixed(2)} / ${oran(D[0], H[0]).toFixed(2)}`);
  assert.ok(oran(D[1], Y[1]) >= 4.5 && oran(D[1], H[1]) >= 4.5, `koyu ${oran(D[1], Y[1]).toFixed(2)} / ${oran(D[1], H[1]).toFixed(2)}`);
  assert.ok(oran(D[2], Y[2]) >= 4.5, "sistem koyu");
});
test("5 Çıkış yap: menüsü olan 43 sayfada menüde tek Çıkış (#cikis ya da [data-cikis]), metin aynı, menüde amber yok", () => {
  let say = 0;
  for (const p of HTML) {
    const h = oku(p), i = h.indexOf('<div class="st-menu" id="hesap-menu"');
    if (i < 0) continue;
    const m = h.slice(i, h.indexOf('<p class="st-menu-yasal">', i));
    const c = m.match(/<button type="button" (?:id="cikis"|data-m="uye" data-cikis)>([^<]+)<\/button>/g) || [];
    assert.equal(c.length, 1, p);
    assert.match(c[0], p.startsWith("en/") ? />Log out</ : />Çıkış yap</, p);
    assert.ok(!/data-ck-birincil/.test(m), p);
    say++;
  }
  assert.equal(say, 43);
});

/* ---------- 6) yasal Kısaca ---------- */
test("6 yasal Kısaca kartı: başlık margin-top:0, .belge h2 kuralından sonra; 4 yasal sayfa kartı taşır", () => {
  const c = yorumsuz(SA), K = ".belge .belge-ozet h2{margin-top:0}";
  assert.equal(c.split(K).length - 1, 1);
  assert.ok(c.indexOf(K) > c.indexOf(".belge h2{margin-top:var(--s7);scroll-margin-top:var(--s4)}"));
  for (const p of ["kosullar.html", "kvkk.html", "en/terms.html", "en/privacy.html"]) assert.match(oku(p), /<section class="belge-ozet" aria-labelledby="ozet">\s*<h2 id="ozet">/, p);
});

/* ---------- 7) ?v ---------- */
test("7 ?v: panel.css f22 (59), studyo.css f52 (53), smc-app.css f7 (6) TR + EN; eski sürüm yok", () => {
  const V = { "panel.css": ["f22", 59], "studyo.css": ["f52", 53], "smc-app.css": ["f7", 6] };
  for (const [f, [v, n]] of Object.entries(V)) {
    const re = new RegExp(`"/assets/${f.replace(".", "\\.")}\\?v=([a-z0-9]+)"`, "g");
    let say = 0;
    for (const p of HTML) for (const m of oku(p).matchAll(re)) { assert.equal(m[1], v, p + " " + f); say++; }
    assert.equal(say, n, f);
  }
  /* kabukek1: kaux1'deki geçici sabitleme kalktı, eşlik geri geldi: panel.js'teki panel.css yedeği HTML'lerin bağladığı sürümle aynı
     (yedek yalnız panel.css bağlantısı olmayan sayfada çalışır; bağlı sayfa yine hep aynı sürümü taşır) */
  assert.deepEqual(oku("assets/panel.js").match(/\/assets\/panel\.css\?v=[a-z0-9]+/g), ["/assets/panel.css?v=" + V["panel.css"][0]]);
  for (const p of HTML) assert.ok(oku(p).includes(`<link rel="stylesheet" href="/assets/panel.css?v=${V["panel.css"][0]}">`), p);
});
