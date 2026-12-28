// vparcpu: llm.js akış ayrıştırıcısının Workers çalışma zamanında (workerd, Miniflare) CPU ölçümü; eski (test/llm-akis-eski.mjs) ve
// yeni (src/llm.js) aynı esbuild paketinde; taban = aynı akışı yalnız okuyup çözen döngü (ayrıştırıcı payı = çağrı − taban). CPU = workerd sürecinin (ps -o time) farkı / çağrı sayısı: isolate dışındaki iş (çekirdek,
// HTTP) de dahildir, Cloudflare'in faturaladığı CPU'dan büyük ya da eşit; karşılaştırma için kullanılır. Gerçek ağ/LLM yok.
// Kaynaklar:
//   bellek  fetch sahte: akış JS ReadableStream'den (kayıtlı biçimli parçalar, test/sse-fikstur.mjs) → ayrıştırıcının kendi maliyeti
//   http    fetch gerçek: yerel Node HTTP sunucusu aynı parçaları ayrı TCP yazımlarıyla gönderir → ağ akışı okuma maliyeti dahil
// Kullanım (Miniflare wrangler'la gelir; yolu ver):
//   node form-worker/test/llm-akis-workerd.mjs --miniflare <.../node_modules/miniflare> [--n 60] [--kaynak bellek,http] [--senaryo sonnet_1400,opus_3800,opus_omitted]
import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { mkdtempSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { sseOlaylar, sseParcala, SENARYOLAR } from "./sse-fikstur.mjs";

const BURASI = dirname(fileURLToPath(import.meta.url));
const arg = (ad, v) => { const i = process.argv.indexOf("--" + ad); return i < 0 ? v : process.argv[i + 1]; };
const N = Number(arg("n", 60));
const KAYNAK = arg("kaynak", "bellek,http").split(",");
const SEN = arg("senaryo", "sonnet_1400,opus_3800,opus_omitted").split(",");
const MF = arg("miniflare", join(process.env.HOME || "", "corner-sites/tools/node_modules/miniflare"));
const aday = [arg("esbuild"), join(BURASI, "../../tools/node_modules/esbuild/bin/esbuild"), join(process.env.HOME || "", "corner-sites/tools/node_modules/esbuild/bin/esbuild")].filter(Boolean);
const ES = aday.find(p => existsSync(p));
if (!ES || !existsSync(join(MF, "dist/src/index.js"))) { console.error("esbuild ya da miniflare yok: --esbuild / --miniflare ver"); process.exit(2); }
const { Miniflare } = await import(pathToFileURL(join(MF, "dist/src/index.js")).href);

const cikis = mkdtempSync(join(process.env.TMPDIR || tmpdir(), "llm-akis-workerd-"));
const yol = p => JSON.stringify(join(BURASI, p));
writeFileSync(join(cikis, "worker.mjs"), `
import { llmJsonAkis } from ${yol("../src/llm.js")};
import { llmJsonAkisEski } from ${yol("llm-akis-eski.mjs")};
import { sseOlaylar, sseParcala, SENARYOLAR } from ${yol("sse-fikstur.mjs")};
console.log = () => {};
const hazir = new Map();
// taban: aynı akışı yalnız okuyup çözen döngü (ayrıştırma yok) → ayrıştırıcı payı = çağrı − taban
async function taban(env, f) {
  const r = await f("u", { signal: new AbortController().signal });
  const okur = r.body.getReader(), dec = new TextDecoder();
  let n = 0;
  for (;;) { const { done, value } = await okur.read(); if (done) break; n += dec.decode(value, { stream: true }).length; }
  return n;
}
export default { async fetch(req) {
  const u = new URL(req.url), q = k => u.searchParams.get(k);
  const fn = q("impl") === "eski" ? llmJsonAkisEski : q("impl") === "taban" ? taban : llmJsonAkis, n = +q("n"), src = q("src"), sen = q("sen");
  if (!hazir.has(sen)) hazir.set(sen, sseParcala(sseOlaylar(SENARYOLAR[sen]), "olay"));
  const p = hazir.get(sen);
  const f = src === "bellek" ? async () => { let i = 0; return new Response(new ReadableStream({ pull(c) { if (i < p.length) c.enqueue(p[i++]); else c.close(); } })); }
    : async (url, init) => fetch(src + "?sen=" + sen, { signal: init.signal });
  let ok = 0, son = "";
  for (let i = 0; i < n; i++) { try { await fn({ GEN_MODEL: "m", ANTHROPIC_API_KEY: "k" }, f, { system: "s", user: "u", schema: {}, maxTokens: 10, ilerle: () => {} }); ok++; } catch (e) { son = String(e.message); } }
  return new Response(ok + " " + son);
} };`);
const paket = join(cikis, "paket.mjs");
execFileSync(ES, [join(cikis, "worker.mjs"), "--bundle", "--format=esm", "--platform=neutral", "--target=es2022", "--outfile=" + paket, "--log-level=error"]);

const srv = createServer(async (req, res) => {
  const p = sseParcala(sseOlaylar(SENARYOLAR[new URL(req.url, "http://x").searchParams.get("sen")]), "olay");
  res.socket.setNoDelay(true);
  res.writeHead(200, { "content-type": "text/event-stream" });
  for (const c of p) { res.write(c); await new Promise(r => setImmediate(r)); }
  res.end();
});
await new Promise(r => srv.listen(0, "127.0.0.1", r));
// Miniflare sürümüne göre iki seçenek biçimi (klasik script / yeni workers[].config.manifest)
const kod = readFileSync(paket, "utf8");
let mf;
try { mf = new Miniflare({ modules: true, script: kod, compatibilityDate: "2026-09-01" }); }
catch { mf = new Miniflare({ workers: [{ config: { name: "w", compatibilityDate: "2026-09-01", manifest: { mainModule: "paket.mjs", modules: { "paket.mjs": { type: "esm", contents: kod } } } } }] }); }
await mf.ready;
const cocuklar = () => execFileSync("pgrep", ["-P", String(process.pid)]).toString().trim().split("\n").map(Number);
const cpuMs = pids => pids.reduce((a, pid) => { try { const [dk, sn] = execFileSync("ps", ["-o", "time=", "-p", String(pid)]).toString().trim().split(":"); return a + (+dk * 60 + +sn) * 1000; } catch { return a; } }, 0);
const satirlar = [];
for (const kaynak of KAYNAK) {
  const src = kaynak === "bellek" ? "bellek" : `http://127.0.0.1:${srv.address().port}/sse`;
  for (const sen of SEN) {
    const r = { eski: [], yeni: [], taban: [] };
    for (const impl of ["taban", "eski", "yeni", "taban", "eski", "yeni", "taban", "eski", "yeni"]) {
      const url = n => `http://w/?impl=${impl}&n=${n}&src=${encodeURIComponent(src)}&sen=${sen}`;
      await (await mf.dispatchFetch(url(5))).text();   // ısınma
      const pids = cocuklar(), a = cpuMs(pids);
      const t = await (await mf.dispatchFetch(url(N))).text();
      r[impl].push((cpuMs(pids) - a) / N);
      if (!t.startsWith(String(N))) console.error("hata", impl, t);
    }
    const en = x => Math.min(...x), tok = SENARYOLAR[sen].cikti / 1000;
    const t = en(r.taban), ae = Math.max(0, en(r.eski) - t), ay = Math.max(0, en(r.yeni) - t);
    satirlar.push({ kaynak, senaryo: sen, taban_ms: +t.toFixed(2), eski_ms: +en(r.eski).toFixed(2), yeni_ms: +en(r.yeni).toFixed(2),
      dusus: Math.round((1 - en(r.yeni) / en(r.eski)) * 100) + "%",
      ayristirici_eski_ms_1k: +(ae / tok).toFixed(2), ayristirici_yeni_ms_1k: +(ay / tok).toFixed(2), ayristirici_dusus: ae ? Math.round((1 - ay / ae) * 100) + "%" : "-" });
  }
}
console.table(satirlar);
console.log(JSON.stringify({ n: N, satirlar }));
await mf.dispose();
srv.close();
