// node --test src/aivideo-pro-sahne.test.mjs — F19-6: sahne verisi (deterministik) ve sahne yazarı istemi.
import { test } from "node:test";
import assert from "node:assert/strict";
import { proSahneVeri, sahneIstem, sahneBul, SAHNE_DENEME_MAX, SAHNE_MAX_TOKENS } from "./aivideo-pro-sahne.js";
import { SAHNE_SISTEM_BLOK } from "./aivideo-sahne-istem.js";
import { ikili } from "./aivideo-pro-test-ortam.mjs";

test("proSahneVeri: aynı proje + sahne → aynı veri; seçenek/sıra/süre doğru", () => {
  const p = ikili();
  const a = proSahneVeri(p, "kapak"), b = proSahneVeri(structuredClone(p), "kapak");
  assert.deepEqual(a, b);
  assert.equal(a.sure, 3);
  assert.equal(a.veri.pro.sira, 0);
  assert.equal(a.veri.pro.toplam, 6);
  assert.deepEqual(a.veri.etiketler, ["Kutu 1", "Kutu 2", "Kutu 3", "Kutu 4"]);
  assert.equal(a.veri.metinler[0], "1–4 arası bir kutu seç, yorumlara yaz");
  assert.deepEqual(a.veri.sayilar, []);
  assert.equal(proSahneVeri(p, "yok"), null);
  assert.equal(proSahneVeri(null, "kapak"), null);
  assert.equal(sahneBul(p, "cevap_2").duzen, "cevap");
});

test("proSahneVeri: denetim karakterleri temizlenir, metin 120 ile kesilir", () => {
  const p = ikili();
  p.sahneler[0].metinler[0].metin = "a\u0000b\u0007c" + "x".repeat(300);
  const v = proSahneVeri(p, "kapak");
  assert.ok(v.veri.metinler[0].startsWith("a b c"));
  assert.equal([...v.veri.metinler[0]].length, 120);
});

test("sahneIstem: sabit sistem blokları (son blok 1 sa önbellek), kullanıcı mesajında yönerge+veri; önceki hata yalnız yeniden yazımda", () => {
  const p = ikili(), v = proSahneVeri(p, "cevap_1");
  const i1 = sahneIstem(p, "cevap_1", v.veri), i2 = sahneIstem(p, "cevap_1", v.veri, "yasak:window");
  assert.equal(i1.system[0].text, SAHNE_SISTEM_BLOK);
  assert.ok(i1.system[1].cache_control);
  assert.equal(i1.system, i2.system);
  assert.equal(typeof i1.user, "string");
  assert.ok(i1.user.includes("<yonerge>\nKutu açılır.\n</yonerge>"));
  assert.ok(i1.user.includes(JSON.stringify(v.veri)));
  assert.ok(!i1.user.includes("Önceki yazım"));
  assert.ok(i2.user.includes("Önceki yazım denetimden geçmedi (yasak:window)"));
  assert.equal(SAHNE_DENEME_MAX, 3);
  assert.equal(SAHNE_MAX_TOKENS, 8000);
});
