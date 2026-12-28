// vparcpu (3): /gen/aivideo/pro/imza kapısının (aivideo-pro-kapi.js kapiIsle → yenidenYaz → llmAdim → llmJsonAkis) İSTEK YOLUNDAKİ CPU'su,
// yalnız ölçüm (davranış değişmez). Canlı (28.12 11:36:21): istek /gen/aivideo/pro/imza cpu 65 ms, tek Sonnet akışı (girdi 2362, çıktı
// 1405). Bileşenler paketli (esbuild) modülden ayrı ayrı ölçülür; D1 G/Ç'si ve ağ yok (sahte fetch, kayıtlı biçimli SSE):
//   istem   sahneIstem (sistem blokları sabit; kullanıcı mesajı: yönerge + veri + düzeltme nedeni + eski kod)
//   akis    llmJsonAkis: gövde JSON'u + akış ayrıştırma (eski: test/llm-akis-eski.mjs, yeni: src/llm.js) + son JSON.parse
//   onar    sahneOnar (sahne kodu denetimi + ücretsiz yerel onarım)
// Soğuk ölçüm (--soguk): her bileşen ayrı bir süreçte İLK kez çağrılır (tembel derleme + yorumlayıcı; Workers'ta yeni isolate'e en yakın yerel
// karşılık). Kullanım: node form-worker/test/kapi-cpu.mjs [--n 200] [--isinma 30] [--soguk] [--esbuild <yol>]
import { execFileSync } from "node:child_process";
import { mkdtempSync, existsSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { registerHooks } from "node:module";
import { sseMetinOlaylar, sseParcala } from "./sse-fikstur.mjs";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
const BURASI = dirname(fileURLToPath(import.meta.url));
const arg = (ad, v) => { const i = process.argv.indexOf("--" + ad); return i < 0 ? v : process.argv[i + 1]; };
const N = Number(arg("n", 200)), ISINMA = Number(arg("isinma", 30)), SOGUK = process.argv.includes("--soguk");
const aday = [arg("esbuild"), join(BURASI, "../../tools/node_modules/esbuild/bin/esbuild"), join(process.env.HOME || "", "corner-sites/tools/node_modules/esbuild/bin/esbuild")].filter(Boolean);
const ES = aday.find(p => existsSync(p));
if (!ES) { console.error("esbuild yok: --esbuild <yol> ver"); process.exit(2); }

const cikis = mkdtempSync(join(process.env.TMPDIR || tmpdir(), "kapi-cpu-"));
const src = p => JSON.stringify(join(BURASI, p));
writeFileSync(join(cikis, "giris.mjs"), [
  `import "${JSON.parse(src("../src/aivideo.js"))}";`,   // döngüsel içe aktarma sırası (testlerdeki gibi)
  `export { proSahneVeri, sahneIstem, sahneOnar, SAHNE_KOD_SEMA, SAHNE_MAX_TOKENS } from ${src("../src/aivideo-pro-sahne.js")};`,
  `export { llmJsonAkis } from ${src("../src/llm.js")};`,
  `export { llmJsonAkisEski } from ${src("llm-akis-eski.mjs")};`,
  `export { sahteKod } from ${src("../src/aivideo-sahne-istem.js")};`,
].join("\n"));
const out = join(cikis, "kapi.mjs");
execFileSync(ES, [join(cikis, "giris.mjs"), "--bundle", "--format=esm", "--platform=neutral", "--target=es2022", "--outfile=" + out, "--log-level=error",
  "--external:cloudflare:*", "--external:node:*"]);
const m = await import(pathToFileURL(out).href);
console.log = (() => { const asil = console.log; return (...a) => { if (typeof a[0] === "string" && a[0].startsWith("gen ")) return; asil(...a); }; })();

// proje: konu biçimi, 6 sahne (test ortamındaki ikili() kalıbının konu karşılığı)
const proje = {
  sema: "pro1", bicim: "konu", dil: "tr", baslik: "Satış ekibinin CRM'e harcadığı zaman", sure_ms: 30000, tohum: 999,
  palet: { zemin: "#fff7e6", metin: "#1a1a1a", vurgu: "#ffb71b", ikincil: "#3a6ea5" }, karakterler: [], secenekler: [],
  brif: { aci: "Veri girişi satışı yavaşlatıyor" },
  sahneler: ["kapak", "madde_1", "madde_2", "madde_3", "madde_4", "kapanis"].map((id, i) => ({ id, duzen: i === 0 ? "kapak" : i === 5 ? "kapanis" : "madde", sure_ms: 5000,
    metinler: [{ rol: i === 5 ? "cta" : "baslik", metin: `Sahne ${i + 1}: temsilciler haftada 5 saatini veri girişine harcıyor` }, { rol: "alt", metin: "Kaynak: örnek rapor, 2026" }],
    karakterler: [], secenekler: [], yonerge: "Grafik çubukları sırayla yükselir; saat ikonu ve rakam vurgulanır.", seslendirme: "" })),
  kapanis: "Takip et.", aciklama: "CRM verimliliği.\n#satis #b2b", etiketler: ["satis", "b2b"],
};
// ≈ 1400 token'lık sahne kodu (sahteKod gövdesi çoğaltılır; denetimden geçer)
const govde = m.sahteKod.slice("sahne(function(c,t,y){".length, -2);
let kod = "sahne(function(c,t,y){";
for (let i = 0; kod.length < 4600; i++) kod += govde.replace(/\bvar n=12;/, `var n=${12 + (i % 5)};`) + "\n";
kod += "})";
const ok0 = SOGUK && arg("tek", "") ? { ok: true } : m.sahneOnar(kod);   // alt süreçte bileşen ısınmasın
if (!ok0.ok) { console.error("örnek kod denetimden geçmedi", ok0); process.exit(1); }
const cikti = JSON.stringify({ kod, teknik: "pro", aciklama: "Çubuklar sırayla yükselir, saat ikonu vurgulanır." });
const parcalar = sseParcala(sseMetinOlaylar({ model: "claude-sonnet-5-5", metin: cikti, cikti: 1405 }), "olay");
const id = "madde_2", v = m.proSahneVeri(proje, id);
const neden = "bir metin alanına sığmadı ve gizlendi (metni kısaltma, kutuyu büyüt ya da yazı boyunu y.w'ye göreli küçült)";
const ENV = { GEN_MODEL: "claude-sonnet-5-5", ANTHROPIC_API_KEY: "k" };
const yanit = () => { let i = 0; return new Response(new ReadableStream({ pull(c) { if (i < parcalar.length) c.enqueue(parcalar[i++]); else c.close(); } }), { status: 200 }); };
const istemKur = () => m.sahneIstem(proje, id, v.veri, "", { neden, kod });
const ist = SOGUK && arg("tek", "") === "istem" ? null : istemKur();
const akisOpt = { ...(ist || {}), schema: m.SAHNE_KOD_SEMA, maxTokens: m.SAHNE_MAX_TOKENS, model: "claude-sonnet-5-5", effort: "low", ilerle: () => {} };
const BILESEN = {
  istem: () => istemKur(),
  akis_eski: () => m.llmJsonAkisEski(ENV, async () => yanit(), akisOpt),
  akis_yeni: () => m.llmJsonAkis(ENV, async () => yanit(), akisOpt),
  onar: () => m.sahneOnar(kod),
};
const cpu = async fn => { const a = process.cpuUsage(); await fn(); const b = process.cpuUsage(a); return (b.user + b.system) / 1000; };
const yuzde = (xs, p) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const satirlar = [];
const TEK = arg("tek", "");
if (SOGUK && TEK) {
  // alt süreç: yalnız bu bileşenin ilk çağrısı (paket yüklü, bileşen hiç çalışmamış)
  console.info(JSON.stringify({ ms: await cpu(BILESEN[TEK]) }));
  process.exit(0);
}
if (SOGUK) {
  // her bileşen ayrı süreçte bir kez (R tekrar, p50): tembel derleme + yorumlayıcı + akış makinesinin ilk kurulumu dahil
  const R = Number(arg("r", 7));
  for (const ad of Object.keys(BILESEN)) {
    const xs = [];
    for (let i = 0; i < R; i++) {
      const o = execFileSync(process.execPath, [fileURLToPath(import.meta.url), "--soguk", "--tek", ad, ...(arg("esbuild") ? ["--esbuild", arg("esbuild")] : [])]).toString();
      xs.push(JSON.parse(o.trim().split("\n").pop()).ms);
    }
    satirlar.push({ bilesen: ad, ilk_cagri_p50: +yuzde(xs, 0.5).toFixed(3), ilk_cagri_max: +Math.max(...xs).toFixed(3) });
  }
} else {
  for (const [ad, fn] of Object.entries(BILESEN)) {
    for (let i = 0; i < ISINMA; i++) await cpu(fn);
    const xs = [];
    for (let i = 0; i < N; i++) xs.push(await cpu(fn));
    satirlar.push({ bilesen: ad, p50: +yuzde(xs, 0.5).toFixed(3), p95: +yuzde(xs, 0.95).toFixed(3) });
  }
}
console.table(satirlar);
console.log(JSON.stringify({ kod_kar: kod.length, cikti_kar: cikti.length, parca: parcalar.length, istem_kar: JSON.stringify(ist || istemKur()).length, soguk: SOGUK, n: N, node: process.version, satirlar }));
