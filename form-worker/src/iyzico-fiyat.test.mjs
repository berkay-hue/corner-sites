// iyzico kurulum betiğinin fiyat sabitleri = fiyat sayfaları (fiyatlar.html TRY, en/pricing.html USD).
// Sayfada fiyat değişirse betik sabitleri de değişmeli (yoksa iyzico'da eski fiyatlı plan açılır).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { PLAN_FIYAT, FIYAT_SAYFA, fiyatOku, fiyatKarsilastir, gizliSor, istenenPlanlar, mevcutPlanlar } from "../scripts/iyzico-kurulum.mjs";

for (const para of ["TRY", "USD"]) {
  test(`iyzico kurulum: ${para} sabitleri fiyat sayfasıyla aynı`, () => {
    const html = readFileSync(FIYAT_SAYFA[para], "utf8");
    assert.deepEqual(fiyatOku(html), PLAN_FIYAT[para]);
    assert.deepEqual(fiyatKarsilastir(para, html), []);
  });
}

test("iyzico kurulum: yıllık = aylık × 12 × 0,86 (yıllık %14)", () => {
  for (const para of ["TRY", "USD"]) for (const plan of ["basic", "pro"]) {
    assert.equal(PLAN_FIYAT[para][plan].yillik, Math.round(PLAN_FIYAT[para][plan].aylik * 12 * 0.86), `${para} ${plan}`);
  }
});

test("iyzico kurulum: fiyatOku uyuşmazlığı ve okunamayan sayfayı yakalar", () => {
  const html = readFileSync(FIYAT_SAYFA.TRY, "utf8").replace("<strong>3.299 TL</strong>", "<strong>3.499 TL</strong>");
  assert.deepEqual(fiyatKarsilastir("TRY", html), ["TRY pro aylik: sayfa 3499, betik 3299"]);
  assert.equal(fiyatOku("<p>yok</p>"), null);
  assert.equal(fiyatKarsilastir("USD", "").length, 1);
});

// Ödeme sayfasının özet tutarları (assets/odeme.js FIYAT) da aynı sabitler: sayfa yanlış tutar gösterip iyzico başka tutar çekmesin
test("iyzico kurulum: assets/odeme.js FIYAT tablosu betik sabitleriyle aynı (TRY + USD)", () => {
  const js = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/odeme.js", import.meta.url), "utf8");
  const m = /var FIYAT\s*=\s*(\{.*?\});/s.exec(js);
  assert.ok(m, "odeme.js içinde var FIYAT = {...}; yok");
  const f = JSON.parse(m[1]);
  assert.deepEqual(f, { try: PLAN_FIYAT.TRY, usd: PLAN_FIYAT.USD });
});

// Sahte terminal: isTTY + setRawMode; yazılanlar toplanır
function sahteTerminal() {
  const input = Object.assign(new EventEmitter(), { isTTY: true, raw: false, setRawMode(v) { this.raw = v; }, setEncoding() {}, resume() {}, pause() {} });
  let yazilan = "";
  const output = { write: s => { yazilan += s; return true; } };
  return { input, output, yazilan: () => yazilan };
}

test("iyzico kurulum: gizli giriş terminale hiç yansımaz (geri silme, yapıştırma dahil); ham kip sonunda kapanır", async () => {
  const { input, output, yazilan } = sahteTerminal();
  const soru = "iyzico Secret Key (yazdığın görünmez): ";
  const p = gizliSor(soru, { input, output });
  assert.equal(input.raw, true);
  input.emit("data", "sandbox-GIZLI");
  input.emit("data", "x\u007f");             // geri silme
  input.emit("data", "\x1b[200~123\x1b[201~"); // yapıştırma
  input.emit("data", "\r");
  assert.equal(await p, "sandbox-GIZLI123");
  assert.equal(yazilan(), soru + "\n");      // soru bir kez, değer hiç
  assert.equal(input.raw, false);
  assert.equal(input.listenerCount("data"), 0);
});

test("iyzico kurulum: gizli girişte Ctrl-C reddeder; terminal değilse satır yankısız okunur", async () => {
  const t = sahteTerminal();
  const p = gizliSor("Anahtar: ", { input: t.input, output: t.output });
  t.input.emit("data", "abc\u0003");
  await assert.rejects(p, /Ctrl-C/);
  assert.equal(t.yazilan(), "Anahtar: \n");
  const input = new PassThrough();
  let yazilan = "";
  const q = gizliSor("Anahtar: ", { input, output: { write: s => { yazilan += s; return true; } } });
  input.end("boru-degeri\n");
  assert.equal(await q, "boru-degeri");
  assert.equal(yazilan, "Anahtar: \n");
});

test("iyzico kurulum: istenen planlar (TRY 4 + test; --usd ile 8)", () => {
  const p = istenenPlanlar(["TRY"], true);
  assert.deepEqual(p.map(x => x.anahtar), ["basic_aylik_try", "basic_yillik_try", "pro_aylik_try", "pro_yillik_try", "test_aylik_try"]);
  assert.deepEqual(p.map(x => x.name), ["Basic Aylık", "Basic Yıllık", "Pro Aylık", "Pro Yıllık", "Test Aylık"]);
  assert.deepEqual(p.map(x => x.price), [1799, 18566, 3299, 34046, 1]);
  assert.deepEqual(p.map(x => x.paymentInterval), ["MONTHLY", "YEARLY", "MONTHLY", "YEARLY", "MONTHLY"]);
  assert.equal(istenenPlanlar(["TRY"], false).length, 4);
  const u = istenenPlanlar(["TRY", "USD"], false);
  assert.equal(u.length, 8);
  assert.deepEqual(u[4], { ...u[4], anahtar: "basic_aylik_usd", name: "Basic Aylık (USD)", price: 39, currencyCode: "USD" });
});

test("iyzico kurulum: mevcut plan yalnız ad + para + tutar + dönem aynıysa yeniden kullanılır", () => {
  const ist = istenenPlanlar(["TRY"], true)[0]; // Basic Aylık 1799 TRY MONTHLY
  const mevcut = [
    { name: "Basic Aylık", price: 1799.0, currencyCode: "TRY", paymentInterval: "MONTHLY", paymentIntervalCount: 1, referenceCode: "ref-1" },
    { name: "Basic Aylık", price: 1699, currencyCode: "TRY", paymentInterval: "MONTHLY", referenceCode: "eski-fiyat" },
    { name: "Basic Aylık", price: 1799, currencyCode: "USD", paymentInterval: "MONTHLY", referenceCode: "baska-para" },
    { name: "Basic Aylık", price: 1799, currencyCode: "TRY", paymentInterval: "YEARLY", referenceCode: "baska-donem" },
    { name: "Basic Aylık", price: 1799, currencyCode: "TRY", paymentInterval: "MONTHLY", paymentIntervalCount: 3, referenceCode: "3-ayda-bir" },
    { name: "Basic Aylık", price: 1799, currencyCode: "TRY", paymentInterval: "MONTHLY" },
    null,
  ];
  assert.deepEqual(mevcutPlanlar(mevcut, ist).map(p => p.referenceCode), ["ref-1"]);
  assert.deepEqual(mevcutPlanlar([], ist), []);
  assert.deepEqual(mevcutPlanlar(undefined, ist), []);
  assert.equal(mevcutPlanlar([{ ...mevcut[0], price: "1799.0" }], ist).length, 1);
});
