// kaux9 — /en/ altında olmayan adreste İngilizce öncelikli 404 (Cloudflare Pages en yakın üst klasördeki 404.html'i sunar).
// en/404.html, 404.html'in aynı iki bloğunu ters sırada taşır; metinler, alt bilgi ve ?v'ler birebir aynı kalır.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const oku = (p) => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const TR = oku("404.html"), EN = oku("en/404.html");
const bloklar = (h) => h.match(/<section [^>]*class="e404"[\s\S]*?<\/section>/g);
const metin = (h) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const al = (h, re) => { const m = h.match(re); assert.ok(m, String(re)); return m[0]; };
const ALT = /<footer class="alt">[\s\S]*?<\/footer>/;

test("1) İngilizce blok üstte: lang=en, h1 İngilizce, Türkçe blok altta lang=tr; metinler 404.html ile aynı", () => {
  assert.match(EN, /<html lang="en">/);
  const [e, t] = bloklar(EN), [t0, e0] = bloklar(TR);
  assert.equal(bloklar(EN).length, 2);
  assert.equal(EN.match(/<h1\b/g).length, 1);
  assert.match(e, /<h1 [^>]*>This page doesn’t exist\.<\/h1>/);
  assert.match(t, /^<section class="e404" lang="tr"[\s\S]*<h2 /);
  assert.equal(metin(e), metin(e0)); assert.equal(metin(t), metin(t0));
  assert.match(EN, /<title>This page doesn’t exist · Social Media Corner<\/title>/);
});

test("2) tek dolu düğme İngilizce blokta (/en/overview); Türkçe düğme çizgi", () => {
  const [e, t] = bloklar(EN);
  assert.equal(EN.match(/\bbtn-ana\b/g).length, 1);
  assert.match(e, /<a class="btn btn-ana" href="\/en\/overview"/);
  assert.match(t, /<a class="btn btn-cizgi" href="\/genel-bakis" hreflang="tr"/);
});

test("3) yasal alt bilgi 404.html ile bayt bayt aynı, Türkçe olarak işaretli", () => {
  assert.equal(al(EN, ALT), al(TR, ALT));
  assert.match(EN, /<div lang="tr"><footer class="alt">/);
});

test("4) çerez bandı İngilizce sayfalardakiyle aynı", () => {
  const B = /<section class="ckb"[\s\S]*?<\/section>/;
  assert.equal(al(EN, B), al(oku("en/terms.html"), B));
});

test("5) varlıklar ve ?v'ler 404.html ile aynı; her adres kökten (iç içe adreste de çalışır); noindex", () => {
  const v = (h) => [...h.matchAll(/(?:src|href)="([^"]+\?v=[^"]+)"/g)].map((m) => m[1]);
  assert.ok(v(EN).length > 10);
  assert.deepEqual(v(EN), v(TR));
  for (const m of EN.matchAll(/\b(?:src|href)="([^"]+)"/g)) assert.match(m[1], /^(\/(?!\/)|https:\/\/|#icerik$)/, m[1]);
  assert.match(EN, /<meta name="robots" content="noindex">/);
  assert.match(EN, /<link rel="canonical" href="\/en\/404">/);
});
