// node --test src/aivideo-pro-yama.test.mjs — F19-7: sunucu tarafı yama uygulaması (tam bir kez eşleşme, sınırlar, denetim geri alma).
import { test } from "node:test";
import assert from "node:assert/strict";
import { yamaUygula, utf8, KOD_MAX, TOPLAM_MAX, YAMA_BOY, YAMA_MAX } from "./aivideo-pro-yama.js";
import { sahteKod } from "./aivideo-sahne-istem.js";

const S = () => [{ id: "a", kod: sahteKod }, { id: "b", kod: sahteKod.replace("var n=12", "var n=8") }, { id: "y", kod: null, yedek: true }];

test("tam bir kez geçen eski uygulanır; girdi değişmez (kopya)", () => {
  const girdi = S();
  const r = yamaUygula(girdi, [{ sahne: "a", eski: "var n=12", yeni: "var n=16" }]);
  assert.deepEqual(r.uygulanan, [0]);
  assert.deepEqual(r.hatalar, []);
  assert.ok(r.sahneler[0].kod.includes("var n=16"));
  assert.equal(girdi[0].kod, sahteKod);
  assert.equal(r.sahneler[1].kod, girdi[1].kod);
});

test("yok / cok / sahne / bicim / boyut / sinir hata kodları", () => {
  const r = yamaUygula(S(), [
    { sahne: "a", eski: "BURADA_YOK", yeni: "x" },
    { sahne: "a", eski: "y.w", yeni: "y.h" },                 // birden çok geçer
    { sahne: "z", eski: "var", yeni: "var" },                 // sahne yok
    { sahne: "y", eski: "var", yeni: "var" },                 // yedek sahne (kod null) yamalanamaz
    { sahne: "a", eski: "", yeni: "x" },                      // boş eski
    { sahne: "a", eski: "var n=12", yeni: 5 },                // yeni dizgi değil
    { sahne: "a", eski: "var n=12", yeni: "x".repeat(YAMA_BOY) },
    "bozuk",
    { sahne: "a", eski: "var n=12", yeni: "var n=10" },       // 9. yama: sinir
  ]);
  assert.deepEqual(r.uygulanan, []);
  assert.deepEqual(r.hatalar.map(h => h.hata), ["yok", "cok", "sahne", "sahne", "bicim", "bicim", "boyut", "bicim", "sinir"]);
  assert.equal(r.hatalar[8].i, YAMA_MAX);
});

test("denetim: yamalı kod yasak kelime / biçim bozarsa geri alınır, sonraki yama yine uygulanır", () => {
  const r = yamaUygula(S(), [
    { sahne: "a", eski: "var n=12", yeni: "var n=window.x" },
    { sahne: "a", eski: "sahne(function", yeni: "foo(function" },
    { sahne: "a", eski: "var n=12", yeni: "var n=`1`" },
    { sahne: "a", eski: "var n=12", yeni: "var n=6" },
  ]);
  assert.deepEqual(r.uygulanan, [3]);
  assert.deepEqual(r.hatalar.map(h => h.hata), ["denetim:yasak:window", "denetim:bicim", "denetim:yasak:`"]);
  assert.ok(r.sahneler[0].kod.includes("var n=6"));
  assert.ok(!r.sahneler[0].kod.includes("window"));
});

test("kod_boyut: sahne ≤12 KB ve toplam ≤40 KB; aşan yama geri alınır", () => {
  const yorum = "/*" + "x".repeat(KOD_MAX - sahteKod.length - 10) + "*/";
  const buyuk = sahteKod.replace("var n=12;", "var n=12;" + yorum);
  assert.ok(utf8(buyuk) <= KOD_MAX);
  const r1 = yamaUygula([{ id: "a", kod: buyuk }], [{ sahne: "a", eski: "var n=12;", yeni: "var n=12;/*" + "y".repeat(100) + "*/" }]);
  assert.deepEqual(r1.hatalar.map(h => h.hata), ["kod_boyut"]);
  assert.equal(r1.sahneler[0].kod, buyuk);
  // toplam: 4 büyük sahne ≈ 4 × 11,9 KB > 40 KB olmaz (39,x); biri büyüyünce toplam aşılır
  const dort = ["a", "b", "c", "d"].map(id => ({ id, kod: sahteKod.replace("var n=12;", "var n=12;/*" + "x".repeat(Math.floor(TOPLAM_MAX / 4) - sahteKod.length - 50) + "*/") }));
  const r2 = yamaUygula(dort, [{ sahne: "a", eski: "var n=12;", yeni: "var n=12;/*" + "y".repeat(200) + "*/" }]);
  assert.deepEqual(r2.hatalar.map(h => h.hata), ["kod_boyut"]);
});

test("utf8: istemciyle aynı sayım (vekil çift 4, yalnız vekil 3 bayt)", () => {
  assert.equal(utf8("aç😀"), 1 + 2 + 4);
  assert.equal(utf8("\ud800"), 3);
  assert.equal(utf8("ğüş"), 6);
});
