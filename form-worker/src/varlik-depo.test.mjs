// Kütüphane deposu tek kapı: env.VARLIK'e (R2, kova smc-varlik) doğrudan put/get/delete/head/list yalnız varlik-depo.js'te olabilir.
// Başka dosyada doğrudan çağrı şifreleme anahtarını (SSE-C) atlayıp düz nesne yazabilir ya da şifreli nesneyi okuyamaz.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const kok = dirname(fileURLToPath(import.meta.url));
const dosyalar = d => readdirSync(d, { withFileTypes: true }).flatMap(e => {
  const p = join(d, e.name);
  if (e.isDirectory()) return dosyalar(p);
  return /\.(m?js)$/.test(e.name) && !/\.test\.mjs$/.test(e.name) ? [p] : [];
});

test("env.VARLIK'e doğrudan erişim yalnız varlik-depo.js'te", () => {
  const ihlal = [];
  for (const f of dosyalar(kok)) {
    if (f.endsWith("/varlik-depo.js")) continue;
    const s = readFileSync(f, "utf8");
    // env.VARLIK.put(…), c.env.VARLIK.get(…), env["VARLIK"].delete(…), const { VARLIK } = env; VARLIK.head(…) gibi biçimler
    const re = /VARLIK["'\]]*\s*\??\.\s*(put|get|delete|head|list|createMultipartUpload|resumeMultipartUpload)\b/g;
    for (const m of s.matchAll(re)) ihlal.push(`${f.slice(kok.length + 1)}:${s.slice(0, m.index).split("\n").length} ${m[0]}`);
    if (/=\s*\{[^}]*\bVARLIK\b[^}]*\}\s*=\s*(c\.)?env\b/.test(s)) ihlal.push(`${f.slice(kok.length + 1)}: VARLIK bağlaması ayrıştırılmış`);
  }
  assert.deepEqual(ihlal, []);
});

test("varlik-depo.js anahtarı kayda ya da yanıta yazmaz", () => {
  const s = readFileSync(join(kok, "varlik-depo.js"), "utf8");
  assert.doesNotMatch(s, /console\.\w+\(/);
  assert.doesNotMatch(s, /new Response|Response\.json/);
});
