// node --test src/studyo-fiyat-uyum.test.mjs — Faz 4 "Durumlar", yalnız ön yüz; statik denetim.
// Kilitli bloklardaki tek yükseltme çağrısı (PRO_CAGRI) plan adı ve fiyatı taşır. Fiyat uydurulmaz: /fiyatlar ve
// /en/pricing sayfalarındaki Pro aylık tutarı ile aynı olmalı; bağlantı #pl-pro başlığına gider.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const APP = fileURLToPath(new URL("../../sites/app.socialmediacorner.co/", import.meta.url));
const oku = (p) => readFileSync(join(APP, p), "utf8");
const TR = oku("fiyatlar.html");
const EN = oku("en/pricing.html");
const DOSYA = ["assets/cms.js", "assets/studyo-kurgu.js", "assets/studyo-kabuk.js"];

const proTutar = (html) => {
  const i = html.indexOf('id="pl-pro"');
  assert.ok(i > 0, "fiyat sayfasında #pl-pro yok");
  const m = /<p class="pl-tutar" data-donem="ay"><strong>([^<]+)<\/strong>/.exec(html.slice(i));
  assert.ok(m, "Pro aylık tutarı bulunamadı");
  return m[1].trim();
};

test("fiyat sayfaları KDV dahil diyor", () => {
  assert.match(TR, /KDV dahil/);
  assert.match(EN, /VAT included/);
});

for (const f of DOSYA) {
  test(`${f}: PRO_CAGRI fiyatı fiyat sayfasıyla aynı`, () => {
    const s = oku(f);
    const m = /var PRO_CAGRI=[LT]\('([^']+)','([^']+)'\)/.exec(s);
    assert.ok(m, "PRO_CAGRI tanımı yok");
    const [, tr, en] = m;
    assert.ok(tr.includes("Pro") && tr.includes(proTutar(TR) + "/ay") && tr.includes("KDV dahil"), tr);
    assert.ok(en.includes("Pro") && en.includes(proTutar(EN) + "/mo") && en.includes("VAT included"), en);
    assert.match(s, /#pl-pro/);
  });
}

test("kilitli bloklarda fiyatsız 'Planları gör' kalmadı (Stüdyo görsel kilidi, otomatik blog kilidi)", () => {
  assert.doesNotMatch(oku("assets/studyo-kurgu.js"), /'Planları gör'/);
  assert.doesNotMatch(oku("assets/studyo-kabuk.js"), /'Planları gör'/);
  assert.doesNotMatch(oku("assets/cms.js"), /L\('Pro’ya yükselt','Upgrade to Pro'\)/);
});

// S fazı: Kütüphane + Video editörü yalnız Pro/Enterprise (plans.js kutuphane/editor) — karşılaştırma tablosunda
// Basic "Yok/No", Pro ve Enterprise "Var/Yes"; TR/EN aynı satır sayısı.
test("S fazı: fiyat tablosunda Kütüphane ve Video editörü satırı Basic yok, Pro + Enterprise var (TR/EN eşit)", () => {
  const satir = (html, ad) => {
    const m = new RegExp(`<tr><th scope="row">${ad.replace(/[()]/g, "\\$&")}</th>(.*?)</tr>`).exec(html);
    assert.ok(m, `satır yok: ${ad}`);
    return m[1];
  };
  for (const [html, adlar, yok, varr] of [
    [TR, ["Kütüphane (firma görselleri, logolar, videolar)", "Video editörü"], "Yok", "Var"],
    [EN, ["Library (company images, logos, videos)", "Video editor"], "No", "Yes"],
  ]) {
    for (const ad of adlar) {
      const s = satir(html, ad);
      assert.match(s, new RegExp(`<td data-etiket="Basic"><span class="pl-h pl-yok">.*?</svg>${yok}</span></td>`));
      assert.match(s, new RegExp(`<td data-etiket="Pro" class="pl-sutun-one"><span class="pl-h pl-var">.*?</svg>${varr}</span></td>`));
      assert.match(s, new RegExp(`<td data-etiket="Enterprise"><span class="pl-h pl-var">.*?</svg>${varr}</span></td>`));
    }
  }
  const say = (h) => (h.match(/<tr><th scope="row">/g) || []).length;
  assert.equal(say(TR), say(EN), "TR/EN tablo satır sayısı");
});
