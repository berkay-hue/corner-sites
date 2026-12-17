// node --test src/aivideo-f12-8.test.mjs — F12-8a: yaratıcı geçiş örtüsü tepe 0.45; "Sahneye git" geçiş ortasına değil
// geçişin bittiği kareye iner (E18). Motor gecisKare'yi dışa açar; aivideo.js sahneyeGit onu kullanır ve sahne içinde kalır.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const M = req("../../sites/app.socialmediacorner.co/assets/aivideo-motor.js");
const KAYNAK = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/aivideo.js", import.meta.url), "utf8");

test("F12-8a motor: GECIS_NOTR.tepe 0.45, gecisKare dışa açık ve kipe göre kare verir", () => {
  assert.equal(M.GECIS_NOTR.tepe, 0.45);
  assert.equal(M.GECIS_NOTR.kare, 8);
  assert.equal(typeof M.gecisKare, "function");
  const S = [{ gecis: "push" }, { gecis: "push" }, { gecis: "cut" }, { gecis: "flood" }, { gecis: "yok-boyle" }];
  // yaratıcı: cut/bilinmeyen 0, öteki her geçiş nötr 8 kare
  assert.deepEqual(S.map((_, i) => M.gecisKare(S, i, true)), [8, 8, 0, 8, 0]);
  // standart: paket geçişinin kendi süresi
  assert.deepEqual(S.map((_, i) => M.gecisKare(S, i, false)), [M.GECIS_KARE.push, M.GECIS_KARE.push, 0, M.GECIS_KARE.flood, 0]);
  assert.equal(M.gecisKare(S, 99, true), 0, "olmayan sahne");
});

/* sahneyeGit'i kaynaktan çıkarıp sahte bağımla çalıştırır → kareye() hangi kareyle çağrıldı */
function sahneyeGitKos(sahneler, K, n) {
  const m = KAYNAK.match(/function sahneyeGit\(n\)\{[^\n]*\}\}/);
  assert.ok(m, "sahneyeGit bulundu");
  let gidilen = null;
  const odak = [], liste = { children: K.map(() => ({ ac() { odak.push("ac"); }, querySelector: () => null })) };
  const fn = new Function("M", "P", "K", "liste", "oynatDur", "kareye", m[0] + "\nreturn sahneyeGit;")(
    M, { film: { sahneler } }, K, liste, () => {}, k => { gidilen = k; });
  fn(n);
  return { gidilen, odak };
}

test("F12-8a aivideo.js: sahneyeGit geçişin bittiği kareye iner, ilk sahnede 0, kısa sahnede sahne içinde kalır", () => {
  assert.match(KAYNAK, /function sahneyeGit\(n\)\{[^\n]*M\.gecisKare\(P\.film\.sahneler,n,/);
  const yar = [{ tur: "ozel", gecis: "push" }, { tur: "ozel", gecis: "push" }, { tur: "ozel", gecis: "cut" }, { tur: "ozel", gecis: "push" }];
  const K = [{ bas: 0, kare: 90 }, { bas: 90, kare: 90 }, { bas: 180, kare: 90 }, { bas: 270, kare: 5 }];
  assert.equal(sahneyeGitKos(yar, K, 0).gidilen, 0, "ilk sahnede geçiş yok (motor b.i > 0)");
  assert.equal(sahneyeGitKos(yar, K, 1).gidilen, 90 + M.GECIS_NOTR.kare, "yaratıcı: geçiş bitince");
  assert.equal(sahneyeGitKos(yar, K, 2).gidilen, 180, "cut: sahne başı");
  assert.equal(sahneyeGitKos(yar, K, 3).gidilen, 274, "kısa sahne: son karesine kıstırılır");
  // standart film (özel sahne yok): paket geçiş süresi
  const std = yar.map(s => ({ ...s, tur: "kinetic" }));
  assert.equal(sahneyeGitKos(std, K, 1).gidilen, 90 + M.GECIS_KARE.push);
  // tek özel sahne bile motorda yaratıcı kip (c.yaratici = some ozel)
  const karma = [{ tur: "kinetic", gecis: "push" }, { tur: "kinetic", gecis: "flood" }, { tur: "ozel", gecis: "push" }];
  assert.equal(sahneyeGitKos(karma, K, 1).gidilen, 90 + M.GECIS_NOTR.kare);
  // olmayan sahne: 0, hata yok
  assert.equal(sahneyeGitKos(yar, K, 9).gidilen, 0);
});

test("F12-8a ?v: motor f9, aivideo.js f24 (TR+EN)", () => {
  for (const y of ["ai-video.html", "en/ai-video.html"]) {
    const h = readFileSync(new URL("../../sites/app.socialmediacorner.co/" + y, import.meta.url), "utf8");
    assert.ok(h.includes('/assets/aivideo-motor.js?v=f9"'), y);
    assert.ok(h.includes('/assets/aivideo.js?v=f24"'), y);
  }
  assert.ok(KAYNAK.split("\n").length <= 900, "aivideo.js ≤ 900 satır");
});
