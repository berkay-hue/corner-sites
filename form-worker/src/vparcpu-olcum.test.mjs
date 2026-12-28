// node --test src/vparcpu-olcum.test.mjs — vparcpu (2) araştırma yanıtı işleme ve (3) /pro/imza kapısının istek yolundaki LLM adımı:
// ölçüm kapıları. (2) 76 KB'lık kayıtlı biçimli web_search yanıtı (test/arastir-cpu.mjs) aynı olguları verir ve işleme ucuz kalır;
// (3) kapının sahne yazımı (sahneIstem → llmJsonAkis → sahneOnar) yeni ayrıştırıcıyla eskisiyle aynı kodu üretir, akış CPU'su düşer.
// Gerçek ağ/LLM/arama çağrısı yok.
import { test } from "node:test";
import assert from "node:assert/strict";
await import("./aivideo-pro-test-ortam.mjs");   // cloudflare:* saplamaları + gerçek ağ yasak
await import("./aivideo.js");                    // döngüsel içe aktarma sırası (testlerdeki gibi)
console.log = () => {};

const { arastirAyikla, arastirMusd, ARAMA_MUSD } = await import("./aivideo-pro-arastir.js");
const { proSahneVeri, sahneIstem, sahneOnar, SAHNE_KOD_SEMA, SAHNE_MAX_TOKENS } = await import("./aivideo-pro-sahne.js");
const { sahteKod } = await import("./aivideo-sahne-istem.js");
const { llmJsonAkis } = await import("./llm.js");
const { llmJsonAkisEski } = await import("../test/llm-akis-eski.mjs");
const { arastirYanit } = await import("../test/arastir-cpu.mjs");
const { sseMetinOlaylar, sseParcala } = await import("../test/sse-fikstur.mjs");

const cpu = fn => { const a = process.cpuUsage(); fn(); const b = process.cpuUsage(a); return (b.user + b.system) / 1000; };
const med = xs => [...xs].sort((a, b) => a - b)[xs.length >> 1];

test("(2) araştırma: 76 KB yanıt (3 arama × 10 sonuç) → 5 olgu; uydurma kaynak elenir, ölçek ve URL biçimi doğru", () => {
  const metin = arastirYanit();
  assert.ok(metin.length > 75000 && metin.length < 80000, String(metin.length));
  const data = JSON.parse(metin);
  const a = arastirAyikla(data);
  assert.equal(a.ok, true);
  assert.equal(a.aramaUrl, 30);
  assert.equal(a.olgular.length, 5);
  assert.ok(!a.olgular.some(o => o.kaynak_url.includes("uydurma")), "arama sonuçlarında olmayan kaynak yazılmaz");
  const milyon = a.olgular.find(o => o.metin.includes("1,5 milyon"));
  assert.equal(milyon.sayi, 1.5, "model ölçeği açsa da metindeki yazılış");
  assert.equal(milyon.kaynak_ad, "B2B satış ekipleri raporu 0.3: CRM benimseme ve verimlilik", "ad yoksa arama sonucunun başlığı");
  assert.ok(a.olgular.every(o => !o.kaynak_url.endsWith("/") && !o.kaynak_url.includes("#")));
  assert.equal(arastirMusd(data.usage).arama, 3 * ARAMA_MUSD);
});

test("(2) araştırma: yanıt işleme (JSON.parse + ayıklama) sıcakta 5 ms altında (yerel ölçüm ≈ 0,2 ms; canlı 201/350 ms'nin kaynağı değil)", () => {
  const metin = arastirYanit();
  const xs = [];
  for (let i = 0; i < 60; i++) { const ms = cpu(() => arastirAyikla(JSON.parse(metin))); if (i >= 10) xs.push(ms); }
  assert.ok(med(xs) < 5, `${med(xs)} ms`);
});

// (3) kapı: konu biçiminde 6 sahnelik proje, ≈ 1400 token'lık sahne kodu (sahteKod gövdesi çoğaltılır)
const proje = {
  sema: "pro1", bicim: "konu", dil: "tr", baslik: "Satış ekibinin CRM'e harcadığı zaman", sure_ms: 30000, tohum: 999,
  palet: { zemin: "#fff7e6", metin: "#1a1a1a", vurgu: "#ffb71b", ikincil: "#3a6ea5" }, karakterler: [], secenekler: [], brif: { aci: "Veri girişi satışı yavaşlatıyor" },
  sahneler: ["kapak", "madde_1", "madde_2", "madde_3", "madde_4", "kapanis"].map((id, i) => ({ id, duzen: i === 0 ? "kapak" : i === 5 ? "kapanis" : "madde", sure_ms: 5000,
    metinler: [{ rol: i === 5 ? "cta" : "baslik", metin: `Sahne ${i + 1}: temsilciler haftada 5 saatini veri girişine harcıyor` }], karakterler: [], secenekler: [],
    yonerge: "Grafik çubukları sırayla yükselir.", seslendirme: "" })),
  kapanis: "Takip et.", aciklama: "CRM.\n#satis", etiketler: ["satis"],
};
const govde = sahteKod.slice("sahne(function(c,t,y){".length, -2);
let kod = "sahne(function(c,t,y){";
for (let i = 0; kod.length < 4600; i++) kod += govde.replace(/\bvar n=12;/, `var n=${12 + (i % 5)};`) + "\n";
kod += "})";
const cikti = JSON.stringify({ kod, teknik: "pro", aciklama: "Çubuklar sırayla yükselir." });
const parcalar = sseParcala(sseMetinOlaylar({ model: "claude-sonnet-5-5", metin: cikti, cikti: 1405 }), "olay");
const yanit = () => { let i = 0; return new Response(new ReadableStream({ pull(c) { if (i < parcalar.length) c.enqueue(parcalar[i++]); else c.close(); } }), { status: 200 }); };
const ENV = { GEN_MODEL: "claude-sonnet-5-5", ANTHROPIC_API_KEY: "k" };
const ist = sahneIstem(proje, "madde_2", proSahneVeri(proje, "madde_2").veri, "", { neden: "kod tarayıcıda derlenemedi", kod });
const opt = { ...ist, schema: SAHNE_KOD_SEMA, maxTokens: SAHNE_MAX_TOKENS, model: "claude-sonnet-5-5", effort: "low", ilerle: () => {} };

test("(3) kapı sahne yazımı: yeni ayrıştırıcı eskisiyle aynı kodu çıkarır, kod denetimden geçer", async () => {
  const govdeler = [];
  const f = async (u, i) => { govdeler.push(i.body); return yanit(); };
  const y = await llmJsonAkis(ENV, f, opt), e = await llmJsonAkisEski(ENV, f, opt);
  assert.equal(JSON.stringify(y.obj), JSON.stringify(e.obj));
  assert.deepEqual([y.usage, y.stop, y.dusunme, y.model], [e.usage, e.stop, e.dusunme, e.model]);
  assert.equal(y.obj.kod, kod);
  assert.equal(govdeler[0], govdeler[1], "istek gövdesi (istem, model, token bütçesi) bayt bayt aynı");
  assert.equal(JSON.parse(govdeler[0]).max_tokens, SAHNE_MAX_TOKENS);
  assert.equal(sahneOnar(y.obj.kod).ok, true);
});

test("(3) kapı sahne yazımı: istek yolundaki akış CPU'su eskisinin en çok %70'i (yerel ölçüm ≈ %35)", async () => {
  const f = async () => yanit();
  const sure = async fn => { const a = process.cpuUsage(); await fn(ENV, f, opt); const b = process.cpuUsage(a); return (b.user + b.system) / 1000; };
  const e = [], y = [];
  for (let i = 0; i < 70; i++) { const a = await sure(llmJsonAkisEski), b = await sure(llmJsonAkis); if (i >= 15) { e.push(a); y.push(b); } }
  assert.ok(med(y) <= 0.7 * med(e), `yeni ${med(y)} ms, eski ${med(e)} ms`);
});
