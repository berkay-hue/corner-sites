// node --test src/smc-kabuk-ktux15.test.mjs — ktux15: zorunlu renkler (forced-colors) + çerez düğmesinin dili. Ağ yok; CSS, JS ve HTML kaynağı okunur.
// 1) Tehlike düğmesi: zorunlu renklerde sistem düğme çifti (ButtonFace/ButtonText); devre dışı GrayText, meşgul devre dışıyla karışmaz; sıra doğru.
// 2) Kit segmentinde seçili düğme her sayfada Highlight/HighlightText; yalnız menüye özgü eski kural kalmadı.
// 3) footer'a eklenen "Çerez tercihleri" düğmesi sayfa dilini taşır; metin ve footer aynı.
// 4) ?v: studyo.css f58 (53), panel.js f28 (59 + theme.js yedeği), theme.js f28 (59) TR + EN.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const yorumsuz = (c) => c.replace(/\/\*[\s\S]*?\*\//g, "");
const SC = yorumsuz(oku("assets/studyo.css")), PJ = oku("assets/panel.js"), TM = oku("assets/theme.js"), TOK = oku("assets/tokens.css");
const HTML = [];
(function gez(d) { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) HTML.push(p); } })("");
const bloklar = (c) => { const out = []; let i = 0;
  while ((i = c.indexOf("@media (forced-colors:active){", i)) >= 0) { let j = c.indexOf("{", i) + 1, d = 1; const b = j; for (; j < c.length && d; j++) { if (c[j] === "{") d++; else if (c[j] === "}") d--; } out.push({ bas: i, son: j, govde: c.slice(b, j - 1) }); i = j; }
  return out; };
const FB = bloklar(SC);
const kacKez = (s, k) => s.split(k).length - 1;

test("1 tehlike düğmesi: zorunlu renklerde ButtonFace/ButtonText, taban kuralından sonra; hover, devre dışı ve meşgul sırası doğru", () => {
  assert.match(TOK, /--danger:CanvasText/); /* sebep: iki değişken de tuval çiftine eşlenir */
  const T = ".btn-tehlike{background:ButtonFace;border-color:ButtonText;color:ButtonText}";
  const H = ".btn-tehlike:hover{border-color:Highlight;color:ButtonText;filter:none}";
  const D = '.btn-tehlike:disabled,.btn-tehlike[aria-disabled="true"]:not([aria-busy="true"]){background:ButtonFace;border-color:GrayText;color:GrayText}';
  const b = FB.find((x) => x.govde.includes(T));
  assert.ok(b, "kural forced-colors bloğunda");
  for (const k of [T, H, D]) { assert.equal(kacKez(SC, k), 1, k); assert.ok(b.govde.includes(k), k); }
  assert.ok(b.govde.indexOf(T) < b.govde.indexOf(H) && b.govde.indexOf(H) < b.govde.indexOf(D), "devre dışı en sonda: hover onu ezmez");
  /* blok dışındaki bütün .btn-tehlike renk kurallarından sonra gelir */
  let i = -1;
  while ((i = SC.indexOf(".btn-tehlike", i + 1)) >= 0) assert.ok(i < b.son, "forced bloğundan sonra .btn-tehlike kuralı var: " + SC.slice(i, i + 60));
  assert.ok(SC.indexOf(".btn-tehlike{background:var(--danger)") >= 0, "normal görünüm kuralı yerinde");
  assert.ok(b.bas > SC.indexOf('.btn:disabled,.btn[aria-disabled="true"]:not([aria-busy="true"]){'), "aynı özgüllükteki .btn:disabled'dan sonra");
});

test("2 kit segmenti: seçili düğme zorunlu renklerde Highlight/HighlightText, tek genel kural; .st-menu kopyası yok", () => {
  const K = '.ck-seg>[role="radio"][aria-checked="true"]{forced-color-adjust:none;background:Highlight;color:HighlightText;border-color:Highlight}';
  assert.equal(kacKez(SC, K), 1);
  const b = FB.find((x) => x.govde.includes(K));
  assert.ok(b);
  assert.ok(b.bas > SC.indexOf("button,input,select,textarea{font:inherit;color:inherit}"), "katmansız tabandan sonra");
  assert.ok(!SC.includes('.st-menu [role="radio"][aria-checked="true"]'));
  const O = '.ck-seg>[role="radio"][aria-checked="true"]:focus-visible{outline-color:HighlightText;outline-offset:calc(-2 * var(--odak-kalin))}';
  assert.ok(b.govde.indexOf(O) > b.govde.indexOf(K), "odak halkası Highlight dolgunun içinde HighlightText");
  /* .ck-seg taşıyan her sayfa studyo.css'i yükler; segment düğmeleri role=radio */
  const segli = HTML.filter((p) => /class="[^"]*\bck-seg\b/.test(oku(p)));
  assert.ok(segli.length > 0 && segli.some((p) => p.startsWith("en/")));
  for (const p of segli) assert.ok(oku(p).includes("/assets/studyo.css?v="), p);
});

test("3 footer'daki çerez düğmesi sayfa dilini taşır (EN en, TR tr); metin aynı", () => {
  assert.ok(PJ.includes("var EN=/^en/i.test(r.getAttribute('lang')||'');"));
  assert.match(PJ, /var o=el\('button','ckb-ac',CT\.open\);o\.type='button';o\.lang=EN\?'en':'tr';/);
  for (const p of HTML) assert.match(oku(p), p.startsWith("en/") ? /<html[^>]* lang="en"/ : /<html[^>]* lang="tr"/, p);
});

test("4 ?v: studyo.css f58 (53), panel.js f28 (59), theme.js f28 (59); theme.js yedeği aynı panel.js sürümü", () => {
  for (const [ad, v, n] of [["studyo.css", "f58", 53], ["panel.js", "f28", 59], ["theme.js", "f28", 59]]) {
    const re = new RegExp(`/assets/${ad.replace(".", "\\.")}\\?v=([a-z0-9]+)`, "g");
    let say = 0;
    for (const p of HTML) for (const m of oku(p).matchAll(re)) { assert.equal(m[1], v, p + " " + ad); say++; }
    assert.equal(say, n, ad);
  }
  assert.deepEqual(TM.match(/\/assets\/panel\.js\?v=[a-z0-9]+/g), ["/assets/panel.js?v=f28"]);
});
