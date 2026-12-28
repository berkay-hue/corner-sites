// vparcpu: llm.js akış (SSE) ayrıştırıcısının çağrı başına CPU ölçümü; eski (test/llm-akis-eski.mjs) ve yeni (src/llm.js) yan yana.
// İki modül de esbuild ile paketlenir (wrangler'ın paketi gibi: esm, es2022, küçültme yok); ölçüm paketlerden koşar. Gerçek ağ/LLM
// çağrısı yok: fetch sahte, akış test/sse-fikstur.mjs'in kayıtlı biçimli parçaları (bellekte hazır; zamanlayıcı yok).
// CPU = process.cpuUsage() farkı (kullanıcı + sistem), çağrı başına. Çıktı: p50/p95 ms ve p50 ms / 1000 çıktı token'ı. İki ölçüm:
//   akis  uçtan uca llmJsonAkis (sahte fetch + Node ReadableStream okuma + zamanlayıcılar dahil)
//   saf   yalnız ayrıştırıcı: parça çözme (TextDecoder) + olay işleme + son metnin JSON.parse'ı
// Kullanım:
//   node form-worker/test/llm-akis-cpu.mjs [--n 200] [--isinma 30] [--kip olay,kucuk] [--senaryo sonnet_1400,opus_3800,arama_3] [--esbuild <yol>]
import { execFileSync } from "node:child_process";
import { mkdtempSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { sseOlaylar, sseParcala, SENARYOLAR } from "./sse-fikstur.mjs";

const BURASI = dirname(fileURLToPath(import.meta.url));
const arg = (ad, v) => { const i = process.argv.indexOf("--" + ad); return i < 0 ? v : process.argv[i + 1]; };
const N = Number(arg("n", 200)), ISINMA = Number(arg("isinma", 30));
const KIPLER = arg("kip", "olay,kucuk").split(",");
const SEN = arg("senaryo", "sonnet_1400,opus_3800,opus_omitted,arama_3").split(",");

function esbuildBul() {
  const aday = [arg("esbuild"), join(BURASI, "../../tools/node_modules/esbuild/bin/esbuild"),
    join(process.env.HOME || "", "corner-sites/tools/node_modules/esbuild/bin/esbuild")].filter(Boolean);
  const y = aday.find(p => existsSync(p));
  if (!y) { console.error("esbuild yok: --esbuild <yol> ver"); process.exit(2); }
  return y;
}
const ES = esbuildBul();
const cikis = mkdtempSync(join(process.env.TMPDIR || tmpdir(), "llm-akis-cpu-"));
const paketle = (giris, ad) => {
  const out = join(cikis, ad + ".mjs");
  execFileSync(ES, [giris, "--bundle", "--format=esm", "--platform=neutral", "--target=es2022", "--outfile=" + out, "--log-level=warning"]);
  return import(pathToFileURL(out).href);
};
const yeni = await paketle(join(BURASI, "../src/llm.js"), "yeni");
const eski = await paketle(join(BURASI, "llm-akis-eski.mjs"), "eski");

console.log = (() => { const asil = console.log; return (...a) => { if (typeof a[0] === "string" && a[0].startsWith("gen ")) return; asil(...a); }; })();
const ENV = { GEN_MODEL: "claude-sonnet-5-5", ANTHROPIC_API_KEY: "k" };
const OPT = { system: "s", user: "u", schema: { type: "object" }, maxTokens: 16000, effort: "low", ilerle: () => {} };

const yanit = parcalar => {
  let i = 0;
  return new Response(new ReadableStream({ pull(c) { if (i < parcalar.length) c.enqueue(parcalar[i++]); else c.close(); } }), { status: 200 });
};
async function kos(fn, parcalar) {
  const f = async () => yanit(parcalar);
  const a = process.cpuUsage();
  try { await fn(ENV, f, OPT); } catch {}
  const b = process.cpuUsage(a);
  return (b.user + b.system) / 1000;
}
const yuzde = (xs, p) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };

// saf: yalnız ayrıştırıcı (ağ akışı yok): parçaları çöz + olayları işle + metni JSON.parse et. eski = sseBol + sseDurum döngüsü
// (llm.js'in eski llmJsonAkis gövdesi), yeni = sseOkuyucu.
function safEski(parcalar) {
  const dec = new TextDecoder(), d = eski.sseDurumEski();
  let t = "";
  for (const v of parcalar) {
    t += dec.decode(v, { stream: true });
    const { olaylar, kalan } = eski.sseBolEski(t);
    t = kalan;
    for (const [o, x] of olaylar) if (d.besle(o, x) === "error") break;
    if (d.hata || d.bitti) break;
  }
  try { JSON.parse(d.metin()); } catch {}
}
function safYeni(parcalar) {
  const dec = new TextDecoder(), d = yeni.sseDurum(), oku = yeni.sseOkuyucu(d);
  for (const v of parcalar) { oku.ekle(dec.decode(v, { stream: true })); if (d.hata || d.bitti) break; }
  try { JSON.parse(d.metin()); } catch {}
}
const safKos = (fn, parcalar) => { const a = process.cpuUsage(); fn(parcalar); const b = process.cpuUsage(a); return (b.user + b.system) / 1000; };

// eski ve yeni sırayla dönüşümlü koşar (makine yükü ikisine eşit dağılsın)
async function olc(parcalar, akisEski, akisYeni) {
  const xs = { eski: [], yeni: [] };
  for (let i = 0; i < ISINMA + N; i++) {
    const e = await akisEski(parcalar), y = await akisYeni(parcalar);
    if (i >= ISINMA) { xs.eski.push(e); xs.yeni.push(y); }
  }
  return { eski: { p50: yuzde(xs.eski, 0.5), p95: yuzde(xs.eski, 0.95) }, yeni: { p50: yuzde(xs.yeni, 0.5), p95: yuzde(xs.yeni, 0.95) } };
}

const satirlar = [];
for (const olcum of ["akis", "saf"]) {
  for (const sen of SEN) {
    const o = SENARYOLAR[sen];
    for (const kip of KIPLER) {
      const parcalar = sseParcala(sseOlaylar(o), kip);
      const sonuc = olcum === "akis"
        ? await olc(parcalar, p => kos(eski.llmJsonAkisEski, p), p => kos(yeni.llmJsonAkis, p))
        : await olc(parcalar, p => safKos(safEski, p), p => safKos(safYeni, p));
      const tok = o.cikti / 1000;
      satirlar.push({ olcum, senaryo: sen, kip, parca: parcalar.length,
        eski_p50: +sonuc.eski.p50.toFixed(3), eski_p95: +sonuc.eski.p95.toFixed(3), eski_ms_1k: +(sonuc.eski.p50 / tok).toFixed(3),
        yeni_p50: +sonuc.yeni.p50.toFixed(3), yeni_p95: +sonuc.yeni.p95.toFixed(3), yeni_ms_1k: +(sonuc.yeni.p50 / tok).toFixed(3),
        dusus: Math.round((1 - sonuc.yeni.p50 / sonuc.eski.p50) * 100) + "%" });
    }
  }
}
console.table(satirlar);
console.log(JSON.stringify({ n: N, isinma: ISINMA, node: process.version, satirlar }));
