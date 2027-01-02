// tasarim-yuzey.css: alçak masaüstü ekranında çerçeve ekrana sığar; izinler gerekçeli; her yükleyen sayfa aynı sürümde.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const KOK = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = y => readFileSync(new URL(y, KOK), "utf8");
const YZ = oku("assets/tasarim-yuzey.css"), TO = oku("assets/tasarim-otoblog.css");

test("alçak ekran: 1280×560'ta (üst çubuk 48, çerez bandı 80'e kadar) çerçeve taşmaz, taban yine var", () => {
  const cerceve = [...(YZ + TO).matchAll(/height:calc\(100dvh - var\(--st-ust\) - var\(--cerez-h,0px\)\);min-height:(\d+)px/g)].map(m => +m[1]);
  assert.equal(cerceve.length, 3, "Blog/.ty, data-masa yüzeyleri, Otomatik blog");
  for (const t of cerceve) { assert.ok(t <= 560 - 48 - 80, String(t)); assert.ok(t >= 360, "başlık şeridi + eylem bandı + içerik"); }
});

test("lint izinleri gerekçeli; ham 2px dolgu yok", () => {
  for (const m of YZ.matchAll(/lint-izin([^*]*)\*\//g)) assert.match(m[1], /^: \S.{8,}/);
  assert.doesNotMatch(YZ, /padding:2px/);
});

test("yükleyen on iki sayfa (TR+EN) aynı sürümü ister", () => {
  const html = readdirSync(KOK, { recursive: true }).filter(f => f.endsWith(".html"));
  const s = html.map(f => [f, oku(f).match(/tasarim-yuzey\.css\?v=(f\d+)/)?.[1]]).filter(x => x[1]);
  assert.equal(s.length, 12); assert.equal(s.filter(x => x[0].startsWith("en/")).length, 6);
  assert.deepEqual([...new Set(s.map(x => x[1]))], ["f2"]);
});

test("Chatbot › Gelen: sahne satırı içerikle uzamaz, kırpılmak yerine kendi içinde kayar", () => {
  const c = oku("assets/tasarim-chatbot.css");
  assert.ok(c.includes(".cb-kok .cb-gelen:has(>.cb-gelen-iki){grid-template-rows:minmax(0,1fr)}"));
  assert.match(c, /\.cb-kok \.cb-gelen-detay\{[^}]*min-height:0;[^}]*overflow:auto/);
});
