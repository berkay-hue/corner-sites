// node --test src/smc-kutuphane-kt2ux8b.test.mjs — Kütüphane kt2ux8b (29.12): seçicide seçili dosya işareti + logo daması. Yalnız istemci;
// taslak/son sonuç kaydı, istek gövdeleri, hak ve yasal metinler değişmez.
// 1 kutAc seçiliyi m.ac'a geçirir · 2 kutSec sahnenin varlık kimliğini verir · 3 marka logosu/arka planı: seçilince kimlik, Kaldır ve
//   cihazdan yüklemede 0 · 4 dama üç kuralda aynı, belirteçlerden, kontrast sınırları · 5 forced-colors'ta desen yok
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8"), sade = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const KURGU = oku("assets/studyo-kurgu.js"), EK = oku("assets/studyo-kurgu-ek.js");
const VCSS = sade(oku("assets/varlik.css")), KCSS = sade(oku("assets/studyo-kurgu.css")), TOK = sade(oku("assets/tokens.css"));
/* "function ad(" gövdesi: süslü ayraç sayarak */
function kes(s, bas) { const i = s.indexOf(bas); assert.ok(i >= 0, bas); let n = 0, j = s.indexOf("{", i); for (; j < s.length; j++) { if (s[j] === "{") n++; else if (s[j] === "}" && !--n) break; } return s.slice(i, j + 1); }

function kurguKur(st, acik = true) {
  const ac = [], g = { st, kutAcik: () => acik, kapOf: (b) => b, tembel: (ad, kap, f) => f({ ac: (o, cb) => ac.push({ ad, o, cb }) }), koy: [] };
  g.varlikKoy = (...a) => g.koy.push(a);
  vm.runInNewContext(["varlikId", "varlikRef", "kutAc", "kutSec"].map((a) => kes(KURGU, "function " + a + "(")).join("\n"), g);
  return { g, ac };
}

test("1 kutAc: seçili kimlik seçiciye geçer, verilmezse 0; Kütüphane kapalıyken seçici açılmaz", () => {
  const { g, ac } = kurguKur(null), cb = () => {};
  g.kutAc("logo", "b", cb, 42); g.kutAc("gorsel", "b", cb); g.kutAc("logo", "b", cb, undefined);
  assert.deepEqual(ac.map((x) => [x.ad, x.o.tur, x.o.acan, x.o.secili, x.cb === cb]), [["kutuphane-secici.js", "logo", "b", 42, true], ["kutuphane-secici.js", "gorsel", "b", 0, true], ["kutuphane-secici.js", "logo", "b", 0, true]]);
  const k = kurguKur(null, false); k.g.kutAc("logo", "b", cb, 42); assert.equal(k.ac.length, 0);
});

test("2 kutSec: sahnedeki kütüphane görseli işaretli açılır; stok, cihaz, boş sahne ve olmayan sahnede 0", () => {
  const st = { sahneler: [{ gorsel: { kaynak: "varlik", varlik: 7 } }, { gorsel: { kaynak: "pexels", id: 7 } }, { gorsel: { kaynak: "yerel" } }, { gorsel: null }] }, once = JSON.stringify(st);
  const { g, ac } = kurguKur(st);
  for (let i = 0; i < 5; i++) g.kutSec(i, "b");
  assert.deepEqual(ac.map((x) => x.o.secili), [7, 0, 0, 0, 0]);
  assert.ok(ac.every((x) => x.o.tur === "gorsel"));
  ac[0].cb({ id: 9, ad: "a.png" }); assert.deepEqual(JSON.parse(JSON.stringify(g.koy)), [[0, 9, "a.png", { sec: true }]]);
  assert.equal(JSON.stringify(st), once, "seçici açmak sahneyi değiştirmez");
  const bos = kurguKur(null); bos.g.kutSec(0, "b"); assert.equal(bos.ac[0].o.secili, 0, "taslak yokken de açılır");
});

test("3 marka alanı: düğme o anki kimliği okur; markaBirak (Kaldır ve cihazdan yükleme) kimliği sıfırlar", () => {
  const yuk = kes(EK, "function yukleAlani("), satir = yuk.match(/kb\.addEventListener\('click',(function\(\)\{.*\})\);/);
  assert.ok(satir, "düğme bağı");
  for (const tur of ["logo", "arka"]) {
    const ac = [], birak = [], marka = { [tur + "Varlik"]: 31 };
    const g = { tur, kb: "kb", hata() {}, KN: null, URL: { revokeObjectURL() {} }, markaVarlik() {}, ctx: { marka, varlikId: (x) => x, varlikBirak: (i) => birak.push(i), kutAc: (...a) => ac.push([a[0], a[3]]) } };
    vm.runInNewContext(kes(EK, "function markaBirak(") + "\nthis.tikla=" + satir[1], g);
    g.tikla(); g.markaBirak(tur); g.tikla();
    assert.deepEqual(ac.map((x) => x[1] || 0), [31, 0], tur); assert.equal(ac[0][0], tur === "logo" ? "logo" : "gorsel"); assert.deepEqual(birak, [31]);
  }
  assert.equal((yuk.match(/markaBirak\(tur\)/g) || []).length, 2, "Kaldır + cihazdan yükleme");
});

/* ---------- dama ---------- */
const kural = (css, s) => { const i = css.indexOf("\n" + s + "{"); assert.ok(i >= 0, s); return css.slice(i + s.length + 2, css.indexOf("}", i)); };
const IZGARA = ".vk-kart .vk-kucuk--logo.vk-kucuk--resim", KARE = ".kr-kut-kare--dama";
const lin = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const isik = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const oran = (a, b) => { const [x, y] = [isik(a), isik(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const hex = (h) => { h = h.slice(1); if (h.length === 3) h = [...h].map((x) => x + x).join(""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };

test("4 dama: ızgara ve iki seçici kuralı aynı desen, sabit renk yok; açık temada beyaz ile koyu ton >= 3:1, iki temada siyah da beyaz da seçilir", () => {
  const b = kural(VCSS, IZGARA);
  assert.equal(kural(VCSS, KARE), b); assert.equal(kural(KCSS, KARE), b);
  assert.ok(!/#[0-9a-f]{3,8}|rgb\(|hsl/i.test(b), "yalnız belirteç"); assert.ok(b.endsWith("background-size:var(--s4) var(--s4)"));
  const yuz = [...b.matchAll(/var\(--edge\) (\d+)%,var\(--surface\)/g)].map((m) => +m[1] / 100);
  assert.equal(yuz.length, 4); assert.deepEqual(yuz.slice(0, 2), yuz.slice(2)); const [koyu, acik] = yuz; assert.ok(koyu > acik);
  /* tokens.css'teki ilk --edge/--surface açık tema; koyu tema bloğu [data-theme/ck_tema] sonraki değerler */
  const deg = (ad) => [...new Set([...TOK.matchAll(new RegExp("--" + ad + ":\\s*(#[0-9a-f]{3,6})\\b", "gi"))].map((m) => m[1].toLowerCase()))];
  const kar = (e, s, y) => hex(e).map((v, i) => v * y + hex(s)[i] * (1 - y)), W = [255, 255, 255], K = [0, 0, 0];
  const [eA, eK] = deg("edge"), [sA, sK] = deg("surface");
  assert.ok(isik(hex(sA)) > 0.9 && isik(hex(sK)) < 0.05, "açık, koyu sırası");
  assert.ok(oran(W, kar(eA, sA, koyu)) >= 3, "açık: beyaz " + oran(W, kar(eA, sA, koyu)));
  assert.ok(oran(K, kar(eA, sA, koyu)) >= 3, "açık: siyah");
  assert.ok(oran(W, kar(eK, sK, koyu)) >= 3 && oran(K, kar(eK, sK, koyu)) >= 3, "koyu tema: beyaz " + oran(W, kar(eK, sK, koyu)) + " siyah " + oran(K, kar(eK, sK, koyu)));
  assert.ok(oran(kar(eA, sA, koyu), kar(eA, sA, acik)) < 2, "iki kare birbirine yakın: gürültüsüz");
});

test("5 forced-colors: ızgarada ve iki seçici kuralında desen kalkar; Marka kiti yuvasında dama yok", () => {
  const k = "@media (forced-colors:active){.kr-kut-onay{forced-color-adjust:none;background:CanvasText}.kr-kut-onay .ikon{stroke:Canvas}.kr-kut-kare--dama{background-image:none}}";
  for (const c of [VCSS, KCSS]) { assert.ok(c.includes(k)); assert.ok(c.indexOf(k) > c.indexOf("\n" + KARE + "{"), "temel kuraldan sonra"); }
  assert.ok(VCSS.includes("  " + IZGARA + "{background-image:none}"));
  assert.ok(![...VCSS.matchAll(/([^{}]+)\{[^{}]*conic-gradient/g)].some((m) => /kit/.test(m[1])));
});
