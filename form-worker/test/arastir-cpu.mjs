// vparcpu (2): Viral Pro araştırma adımının (aivideo-pro-arastir.js proArastir) yanıt işleme CPU'su. Canlı ölçü (28.12 11:32, "avpro
// arastir olcu"): kar 76 597, girdi 37 187, çıktı 1 288, arama 3, olgu 5. Burada aynı boyutta kayıtlı biçimli bir web_search yanıtı
// (3 server_tool_use + 3 web_search_tool_result × 10 sonuç, encrypted_content dahil; alıntılı metin blokları; son text bloğunda şemaya
// uyan JSON) sahte fetch'ten döner. Gerçek Anthropic/arama çağrısı yok, kredi harcanmaz. Modül esbuild ile paketlenir (wrangler gibi).
// Ölçülen (p50/p95 ms, process.cpuUsage):
//   yanit   proArastir uçtan uca (kapı, KV anahtarı sha256, sayaç, rezerv, gövde kurma, yanit.text, JSON.parse, ayıklama, log, kaydet, KV yazma)
//   ayikla  JSON.parse(metin) + arastirMusd + arastirAyikla (yanıt işleme)
//   parse   yalnız JSON.parse(metin)
// Kullanım: node form-worker/test/arastir-cpu.mjs [--n 300] [--isinma 30] [--esbuild <yol>]
import { execFileSync } from "node:child_process";
import { mkdtempSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { registerHooks } from "node:module";

// paket cloudflare:* modüllerini dışarıda bırakır (test/cpu-olc.mjs ile aynı saplamalar)
registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});

const BURASI = dirname(fileURLToPath(import.meta.url));
const arg = (ad, v) => { const i = process.argv.indexOf("--" + ad); return i < 0 ? v : process.argv[i + 1]; };
const N = Number(arg("n", 300)), ISINMA = Number(arg("isinma", 30));

// ---- kayıtlı biçimli yanıt (≈ 76 600 karakter) ----
export function arastirYanit() {
  const sonuclar = a => Array.from({ length: 10 }, (_, k) => ({
    type: "web_search_result", title: `B2B satış ekipleri raporu ${a}.${k}: CRM benimseme ve verimlilik`, url: `https://www.rapor${a}${k}.com/arastirma/b2b-satis-2026?ref=${k}#bolum`,
    encrypted_content: "EpAICioIBhgCIiQ0YjE4ZTg2Ny1hMjU0LTRkNGQtOGRhMy1kMDhkN2Q2Y2E5YjcSDN3".repeat(34), page_age: `2026-0${(k % 9) + 1}-1${k % 9}` }));
  const content = [];
  for (let a = 0; a < 3; a++) {
    content.push({ type: "text", text: a ? "Bir arama daha yapıyorum." : "Konuyu araştırıyorum." });
    content.push({ type: "server_tool_use", id: `srvtoolu_${a}`, name: "web_search", input: { query: `B2B CRM benimseme istatistik 2026 ${a}` } });
    content.push({ type: "web_search_tool_result", tool_use_id: `srvtoolu_${a}`, content: sonuclar(a) });
  }
  const olgular = [
    { metin: "B2B satış ekiplerinin %42'si CRM verisini haftada bir günceller.", sayi: 42, birim: "%", kaynak_url: "https://www.rapor00.com/arastirma/b2b-satis-2026?ref=0", kaynak_ad: "Rapor 0", tarih: "2026" },
    { metin: "Satış temsilcileri zamanlarının 2,5 saatini veri girişine harcıyor.", sayi: 2.5, birim: "saat", kaynak_url: "https://www.rapor11.com/arastirma/b2b-satis-2026?ref=1", kaynak_ad: "Rapor 1", tarih: "2026-03" },
    { metin: "CRM kullanan ekiplerde dönüşüm oranı %29 daha yüksek.", sayi: 29, birim: "%", kaynak_url: "https://www.rapor22.com/arastirma/b2b-satis-2026?ref=2", kaynak_ad: "Rapor 2", tarih: "2025" },
    { metin: "Şirketlerin 1,5 milyon dolarlık satış kaybı veri eksikliğinden doğuyor.", sayi: 1500000, birim: "USD", kaynak_url: "https://www.rapor03.com/arastirma/b2b-satis-2026?ref=3", kaynak_ad: "", tarih: "" },
    { metin: "Yöneticilerin %61'i yapay zekâ destekli tahmine güveniyor.", sayi: 61, birim: "%", kaynak_url: "https://www.rapor14.com/arastirma/b2b-satis-2026?ref=4/", kaynak_ad: "Rapor 4", tarih: "2026-11" },
    { metin: "Kaynağı aramada olmayan uydurma olgu %13 diyor.", sayi: 13, birim: "%", kaynak_url: "https://uydurma.com/x", kaynak_ad: "X", tarih: "" },
  ];
  content.push({ type: "text", text: "Bulduklarımı derliyorum.", citations: [{ type: "web_search_result_location", url: "https://www.rapor00.com/arastirma/b2b-satis-2026?ref=0", title: "R", encrypted_index: "Eo8B", cited_text: "B2B satış ekiplerinin %42'si" }] });
  content.push({ type: "text", text: JSON.stringify({ olgular }) });
  const data = { id: "msg_arastir", type: "message", role: "assistant", model: "claude-opus-5-6", content, stop_reason: "end_turn", stop_sequence: null,
    usage: { input_tokens: 37187, output_tokens: 1288, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, server_tool_use: { web_search_requests: 3 } } };
  return JSON.stringify(data);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const aday = [arg("esbuild"), join(BURASI, "../../tools/node_modules/esbuild/bin/esbuild"), join(process.env.HOME || "", "corner-sites/tools/node_modules/esbuild/bin/esbuild")].filter(Boolean);
  const ES = aday.find(p => existsSync(p));
  if (!ES) { console.error("esbuild yok: --esbuild <yol> ver"); process.exit(2); }
  const cikis = mkdtempSync(join(process.env.TMPDIR || tmpdir(), "arastir-cpu-"));
  const out = join(cikis, "arastir.mjs");
  execFileSync(ES, [join(BURASI, "../src/aivideo-pro-arastir.js"), "--bundle", "--format=esm", "--platform=neutral", "--target=es2022", "--outfile=" + out, "--log-level=error",
    "--external:cloudflare:*", "--external:node:*"]);
  const m = await import(pathToFileURL(out).href);
  console.log = (() => { const asil = console.log; return (...a) => { if (typeof a[0] === "string" && a[0].startsWith("avpro arastir")) return; asil(...a); }; })();

  const METIN = arastirYanit();
  const stmt = { bind: () => stmt, run: async () => ({ success: true, meta: { changes: 1 } }), first: async () => ({ n: 0 }), all: async () => ({ results: [] }) };
  const kv = { get: async () => null, put: async () => {} };
  const c = { env: { ANTHROPIC_API_KEY: "k", MEDYA: kv, DB: { prepare: () => stmt } }, db: { prepare: () => stmt }, origin: "https://app.socialmediacorner.co",
    io: { fetch: async () => new Response(METIN, { status: 200, headers: { "content-type": "application/json" } }) } };
  const o = { uid: 7, istem: "B2B satış ekiplerinde CRM verimliliği: ekipler veriye ne kadar zaman harcıyor?", dil: "tr", bicim: "konu", izinli: null, yapi: "liste",
    rezerv: { al: async musd => ({ id: 1, musd }), kapat: async () => {} } };
  const pro = { arastir: "1" };

  const r0 = await m.proArastir(c, pro, o);
  if (!r0 || r0.kaynak !== "arama" || r0.olgular.length !== 5) { console.error("beklenmeyen sonuç", r0); process.exit(1); }
  const cpu = async fn => { const a = process.cpuUsage(); await fn(); const b = process.cpuUsage(a); return (b.user + b.system) / 1000; };
  const yuzde = (xs, p) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
  const olc = async fn => { for (let i = 0; i < ISINMA; i++) await cpu(fn); const xs = []; for (let i = 0; i < N; i++) xs.push(await cpu(fn)); return { p50: +yuzde(xs, 0.5).toFixed(3), p95: +yuzde(xs, 0.95).toFixed(3) }; };
  const satirlar = [
    { olcum: "yanit (proArastir uçtan uca)", ...(await olc(() => m.proArastir(c, pro, o))) },
    { olcum: "ayikla (parse + musd + ayikla)", ...(await olc(() => { const d = JSON.parse(METIN); m.arastirMusd(d.usage); m.arastirAyikla(d); })) },
    { olcum: "parse (JSON.parse)", ...(await olc(() => JSON.parse(METIN))) },
  ];
  console.table(satirlar);
  console.log(JSON.stringify({ kar: METIN.length, n: N, isinma: ISINMA, node: process.version, olgu: r0.olgular.length, satirlar }));
}
