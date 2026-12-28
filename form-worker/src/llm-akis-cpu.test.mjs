// node --test src/llm-akis-cpu.test.mjs — vparcpu: llm.js akış ayrıştırıcısı (sseOkuyucu + hızlı yol) eski ayrıştırıcıyla
// (test/llm-akis-eski.mjs: origin/main af2b5a8f'deki llm.js akış bölümü AYNEN) bayt bayt aynı mı. Aynı kayıtlı biçimli akışlar
// (test/sse-fikstur.mjs) iki ayrıştırıcıdan da geçer: nesne, usage, model, stop, düşünme, hata türü/nedeni/kısmi usage/eksik ve her
// parçadaki ilerle sayaçları (metinKar, dusunmeKar) eşit olmalı. Ayrıca tohumlu bulanık (fuzz) olay dizileri: bozuk JSON, kaçış
// hataları, ham satır sonu, "thinking_delta" metni, baştaki 0'lı index, çok satırlı data, \r\n, olay ortasından ve UTF-8 harf
// ortasından bölünen parçalar. Gerçek ağ/LLM çağrısı yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { setTimeout as uyu } from "node:timers/promises";

globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };
console.log = () => {};

const { llmJsonAkis, sseDurum, sseOkuyucu, sseBol, LlmError } = await import("./llm.js");
const { llmJsonAkisEski, sseDurumEski, sseBolEski } = await import("../test/llm-akis-eski.mjs");
const { sseOlaylar, sseParcala, SENARYOLAR, tohumlu } = await import("../test/sse-fikstur.mjs");

const ENV = { GEN_MODEL: "claude-sonnet-5-5", ANTHROPIC_API_KEY: "k" };
const OPT = { system: "s", user: "u", schema: { type: "object" }, maxTokens: 16000, model: "claude-opus-5-5", effort: "low" };

function yanit(parcalar, signal) {
  let i = 0;
  const rs = new ReadableStream({
    start(c) { signal?.addEventListener("abort", () => { try { c.error(new DOMException("aborted", "AbortError")); } catch {} }); },
    pull(c) { if (i < parcalar.length) c.enqueue(parcalar[i++]); else c.close(); },
  });
  return new Response(rs, { status: 200 });
}
// ms (duvar saati) dışındaki her şey
async function kos(fn, parcalar) {
  const ilerleme = [];
  const ilerle = d => ilerleme.push([d.metinKar, d.dusunmeKar]);
  try {
    const r = await fn(ENV, async (u, i) => yanit(parcalar, i.signal), { ...OPT, ilerle });
    return { ok: JSON.stringify(r.obj), usage: r.usage, model: r.model, stop: r.stop, dusunme: r.dusunme, ilerleme };
  } catch (e) {
    assert.ok(e instanceof Error, String(e));
    return { hata: [e.kind, e.why, e.usage, e.model, e.eksik, e.faturasiz], ilerleme };
  }
}

for (const [ad, o] of Object.entries(SENARYOLAR)) {
  test(`kayıtlı akış ${ad}: yeni ayrıştırıcı eskisiyle bayt bayt aynı (olay / küçük TCP / \\r\\n parçaları)`, async () => {
    for (const kip of ["olay", "kucuk", "crlf"]) {
      const parcalar = sseParcala(sseOlaylar(o), kip);
      const eski = await kos(llmJsonAkisEski, parcalar), yeni = await kos(llmJsonAkis, parcalar);
      assert.deepEqual(yeni, eski, `${ad} ${kip}`);
      assert.ok(eski.ilerleme.length > 0 || eski.hata, "ilerle en az bir kez");
    }
  });
}

test("kayıtlı akışlar: beklenen sonuçlar (metin JSON'u, düşünme, hata türleri)", async () => {
  const s = async ad => kos(llmJsonAkis, sseParcala(sseOlaylar(SENARYOLAR[ad]), "olay"));
  const so = await s("sonnet_1400");
  assert.equal(JSON.parse(so.ok).sema, "pro1");
  assert.equal(so.usage.output_tokens, 1400);
  assert.equal(so.dusunme, null);
  const op = await s("opus_3800");
  assert.equal(op.dusunme, 2500);
  assert.ok(op.ilerleme.at(-1)[1] > 0, "düşünme karakteri sayıldı");
  assert.equal((await s("opus_omitted")).ilerleme.at(-1)[1], 0, "omitted: düşünme metni yok");
  assert.equal(JSON.parse((await s("arama_3")).ok).sema, "pro1");
  assert.deepEqual((await s("hata_orta")).hata.slice(0, 2), ["fail", "stream_error"]);
  const eof = await s("eof_orta");
  assert.deepEqual(eof.hata.slice(0, 2), ["fail", "eof"]);
  assert.equal(eof.hata[4], true, "eksik");
  assert.ok(eof.hata[2].output_tokens > 1, "kısmi usage karakterden tahmin");
  assert.ok((await s("bozuk_orta")).ok, "bozuk olay atlanır");
  assert.deepEqual((await s("max_tokens")).hata.slice(0, 2), ["fail", "stop max_tokens"]);
  assert.deepEqual((await s("refusal")).hata.slice(0, 2), ["refusal", "stop_reason"]);
});

// ---- eş zamanlı sürücü: parça parça iki ayrıştırıcı; her parçada olay sayısı (ilerle kararı) ve sayaçlar eşit ----
function eskiSur(parcalar) {
  const dec = new TextDecoder(), d = sseDurumEski(), iz = [];
  let t = "";
  for (const v of parcalar) {
    t += dec.decode(v, { stream: true });
    const { olaylar, kalan } = sseBolEski(t);
    t = kalan;
    for (const [o, x] of olaylar) if (d.besle(o, x) === "error") break;
    iz.push([olaylar.length > 0, d.metinKar, d.dusunmeKar, d.hata, d.bitti]);
    if (d.hata || d.bitti) break;
  }
  return { d, iz };
}
function yeniSur(parcalar) {
  const dec = new TextDecoder(), d = sseDurum(), oku = sseOkuyucu(d), iz = [];
  for (const v of parcalar) {
    const { n } = oku.ekle(dec.decode(v, { stream: true }));
    iz.push([n > 0, d.metinKar, d.dusunmeKar, d.hata, d.bitti]);
    if (d.hata || d.bitti) break;
  }
  return { d, iz };
}
const durumOzet = d => ({ metin: d.metin(), metinKar: d.metinKar, dusunmeKar: d.dusunmeKar, basladi: d.basladi, bitti: d.bitti, hata: d.hata,
  stop: d.stop, stopDetay: d.stopDetay, model: d.model, usage: d.usage, dusunme: d.dusunme(), turler: Object.keys(d.bloklar).map(k => [k, d.bloklar[k]?.type]) });
function esit(parcalar, ne) {
  const e = eskiSur(parcalar), y = yeniSur(parcalar);
  // ilerle yalnız hata/bitti olmayan parçada çağrılır: o parçalarda "olay var mı" eşit olmalı
  assert.deepEqual(y.iz.map(x => (x[3] || x[4] ? [x[3], x[4]] : x)), e.iz.map(x => (x[3] || x[4] ? [x[3], x[4]] : x)), ne + " parça izi");
  assert.deepEqual(durumOzet(y.d), durumOzet(e.d), ne + " son durum");
}

const enc = new TextEncoder();
const ol = (ad, veri) => `event: ${ad}\ndata: ${typeof veri === "string" ? veri : JSON.stringify(veri)}\n\n`;
const met = (i, t) => ol("content_block_delta", { type: "content_block_delta", index: i, delta: { type: "text_delta", text: t } });
const hamMet = (i, govde) => `event: content_block_delta\ndata: {"type":"content_block_delta","index":${i},"delta":{"type":"text_delta","text":"${govde}"}}\n\n`;
const BASLA = ol("message_start", { type: "message_start", message: { model: "claude-sonnet-5-5", usage: { input_tokens: 10, output_tokens: 1 } } });
const MBAS = i => ol("content_block_start", { type: "content_block_start", index: i, content_block: { type: "text", text: "" } });
const SON = ol("message_delta", { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 99 } }) + ol("message_stop", { type: "message_stop" });

// hızlı yolun sınırlarını zorlayan olaylar (her biri eskisinde ne olursa yenisinde de o olmalı)
const TUHAF = [
  met(0, "thinking_delta"), met(0, "signature_delta"), met(0, 'x"thinking_delta'), met(0, "a_delta"), met(0, 'ön "tırnak" \\ ters'),
  met(0, "satır\nsonu\t\r"), met(0, "\u2028\u2029 emoji 🚀 ğüşiöç"), met(0, ""), met(0, "\u0000\u001f"), met(0, "\ud800 yalnız vekil"),
  hamMet(0, "\\u00e7\\u0041\\uD83D\\uDE80"), hamMet(0, "bozuk \\x kaçış"), hamMet(0, "kısa \\u12"), hamMet(0, "sonda ters \\"),
  hamMet(0, 'kaçışsız " tırnak'), hamMet(0, 'a","x":"b'), hamMet(0, "ham\nsatır"), hamMet(0, "ham\nevent: ping"), hamMet(0, "ham\ndata: ek"),
  hamMet(0, "denetim \u0001 karakteri"), hamMet(0, "\\\\\\\"çift"), hamMet(0, '\\x"thinking_delta"'), hamMet(0, 'a\\\\"b'),
  hamMet("01", "baştaki sıfır"), hamMet("0", "sıfır"), hamMet("1234567", "uzun index"), hamMet("-1", "eksi"), hamMet("1.5", "kesirli"),
  hamMet(3, "boşluklu index yok"), hamMet(7, "blok yok"),
  `event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"fazla alan","x":1}}\n\n`,
  `event: content_block_delta\ndata: {"index":0,"type":"content_block_delta","delta":{"type":"text_delta","text":"sıra farklı"}}\n\n`,
  `event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"çift data"}}\ndata: {"a":1}\n\n`,
  `event:content_block_delta\ndata:{"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"boşluksuz"}}\n\n`,
  `event: content_block_delta\ndata:  {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"iki boşluk"}}\n\n`,
  `event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"thinking_delta","thinking":"düşünce"}}\n\n`,
  `event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"thinking_delta","thinking":"ham\nsatır"}}\n\n`,
  `event: content_block_delta\ndata: {"type":"content_block_delta","index":01,"delta":{"type":"thinking_delta","thinking":"sıfırlı"}}\n\n`,
  `event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"signature_delta","signature":"Eq"}}\n\n`,
  `event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"input_json_delta","partial_json":"{\\"q"}}\n\n`,
  `event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"citations_delta","citation":{}}}\n\n`,
  `: yorum satırı\n\n`, `\n\n`, `event: ping\ndata: {"type": "ping"}\n\n`, `data: {"type":"ping"}\n\n`, `event: bilinmeyen\ndata: {}\n\n`,
  `event: content_block_start\ndata: {"type":"content_block_start","index":0,"content_block":{"type":"text","text":"baş "}}\n\n`,
  `event: content_block_start\ndata: {"type":"content_block_start","index":0,"content_block":{"type":"thinking","thinking":""}}\n\n`,
  `event: content_block_start\ndata: {"type":"content_block_start","index":1,"content_block":{"type":"text","text":""}}\n\n`,
  met(1, "ikinci blok "), `event: content_block_stop\ndata: {"type":"content_block_stop","index":0}\n\n`,
  `event: message_delta\ndata: {"type":"message_delta","delta":{"stop_reason":"end_turn","stop_details":null},"usage":{"output_tokens":5,"output_tokens_details":{"thinking_tokens":3}}}\n\n`,
];
const HATA = ol("error", { type: "error", error: { type: "overloaded_error" } });
const DURDUR = ol("message_stop", { type: "message_stop" });

function bulanikAkis(r) {
  const n = 5 + Math.floor(r() * 60);
  let s = r() < 0.9 ? BASLA : "";
  if (r() < 0.8) s += MBAS(0);
  for (let k = 0; k < n; k++) {
    const x = r();
    if (x < 0.45) s += met(Math.floor(r() * 3), String.fromCodePoint(...Array.from({ length: Math.floor(r() * 12) }, () => [65, 0x131, 0x11f, 92, 34, 10, 0x1f680, 47, 117, 0][Math.floor(r() * 10)])));
    else if (x < 0.93) s += TUHAF[Math.floor(r() * TUHAF.length)];
    else if (x < 0.95) s += HATA;
    else if (x < 0.97) s += DURDUR;
    else s += "event: content_block_delta\ndata: {\"type\":\"content_block_delta\",\"index\":0,\"delta\":{\"type\":\"text_de";   // yarım olay
  }
  if (r() < 0.7) s += SON;
  if (r() < 0.2) s = s.replace(/\n/g, "\r\n");
  else if (r() < 0.1) s = s.replace(/\n\n/g, "\r\n\r\n");
  return s;
}
function bol(r, s) {
  const b = enc.encode(s), out = [];
  for (let i = 0; i < b.length;) { const n = 1 + Math.floor(r() * (r() < 0.3 ? 8 : 400)); out.push(b.subarray(i, i + n)); i += n; }
  return out;
}

test("tuhaf olaylar tek tek: hızlı yol eskisinin her kararını (metin, _bozuk, düşünme, genel yol) aynen verir", () => {
  for (const [k, e] of TUHAF.entries()) {
    for (const govde of [BASLA + MBAS(0) + e + met(0, "son") + SON, e, e.replace(/\n/g, "\r\n")]) {
      esit([enc.encode(govde)], `tuhaf ${k}`);
      esit(bol(tohumlu(k + 1), govde), `tuhaf ${k} bölünmüş`);
    }
  }
});

test("bulanık: 400 tohumlu olay dizisi × rastgele parçalama (1–400 bayt, UTF-8 ortası, \\r\\n) → eskisiyle aynı", () => {
  for (let t = 1; t <= 400; t++) {
    const r = tohumlu(t * 7919);
    const s = bulanikAkis(r);
    esit(bol(r, s), `tohum ${t}`);
  }
});

test("bulanık uçtan uca: 60 dizi llmJsonAkis eski/yeni aynı sonuç ve ilerle izi", async () => {
  for (let t = 1; t <= 60; t++) {
    const r = tohumlu(t * 104729);
    const parcalar = bol(r, bulanikAkis(r));
    assert.deepEqual(await kos(llmJsonAkis, parcalar), await kos(llmJsonAkisEski, parcalar), `tohum ${t}`);
  }
});

test("sseBol (dışa açık) davranışı değişmedi", () => {
  for (let t = 1; t <= 50; t++) {
    const s = bulanikAkis(tohumlu(t));
    const y = sseBol(s), e = sseBolEski(s);
    assert.equal(JSON.stringify(y), JSON.stringify(e));
  }
});

test("metin hızlı yolu: ham parça sonda tek JSON.parse ile çözülür, çözülmüş ekleme sırası korunur", () => {
  const d = sseDurum(), oku = sseOkuyucu(d);
  oku.ekle(BASLA + MBAS(0) + met(0, 'a"\\') + met(0, "ü\n") + `event: content_block_delta\ndata: {"index":0,"type":"content_block_delta","delta":{"type":"text_delta","text":"(genel)"}}\n\n` + met(0, "🚀"));
  assert.equal(d.metin(), 'a"\\ü\n(genel)🚀');
  assert.equal(d.metinKar, 'a"\\ü\n(genel)🚀'.length);
  assert.ok(!JSON.stringify(d.bloklar).includes("thinking"));
});

test("artımlı okuyucu: büyük olay küçük parçalarla gelince tampon yeniden taranmaz (doğrusal; eskisi karesel)", () => {
  const buyuk = ol("content_block_start", { type: "content_block_start", index: 0, content_block: { type: "web_search_tool_result", content: [{ encrypted_content: "x".repeat(400000) }] } });
  const cpu = fn => { const t0 = process.cpuUsage(); fn(); const t = process.cpuUsage(t0); return (t.user + t.system) / 1000; };
  const d = sseDurum(), oku = sseOkuyucu(d);
  const yeni = cpu(() => { for (let i = 0; i < buyuk.length; i += 200) oku.ekle(buyuk.slice(i, i + 200)); });
  assert.equal(d.bloklar[0].type, "web_search_tool_result");
  const eski = cpu(() => { const e = sseDurumEski(); let t = ""; for (let i = 0; i < buyuk.length; i += 200) { t += buyuk.slice(i, i + 200); const r = sseBolEski(t); t = r.kalan; for (const [o, x] of r.olaylar) e.besle(o, x); } });
  // 2000 parça: eskisi her parçada tamponu baştan böler (≈ 400 MB tarama), yenisi parçaları birleştirmeden bekletir
  assert.ok(yeni * 4 < eski, `yeni ${yeni} ms, eski ${eski} ms`);
});

test("boşta zamanlayıcısı: parçalar gelirken kesmez, son parçadan bosta ms sonra fail idle (kısmi usage)", async () => {
  const p = [BASLA, MBAS(0), ...Array.from({ length: 8 }, () => met(0, "x"))].map(s => enc.encode(s));
  let i = 0, tSon = 0;
  const f = async (u, init) => new Response(new ReadableStream({
    start(c) { init.signal.addEventListener("abort", () => { try { c.error(new DOMException("aborted", "AbortError")); } catch {} }); },
    async pull(c) { if (i < p.length) { await uyu(25); c.enqueue(p[i++]); tSon = Date.now(); } else return new Promise(() => {}); },
  }), { status: 200 });
  let e;
  try { await llmJsonAkis(ENV, f, { ...OPT, bosta: 120, toplam: 5000 }); } catch (x) { e = x; }
  assert.ok(e instanceof LlmError);
  assert.equal(e.kind, "fail"); assert.equal(e.why, "idle"); assert.equal(e.eksik, true);
  assert.equal(i, p.length, "bütün parçalar okundu: parçalar gelirken (25 ms arayla, bosta 120) kesilmedi");
  // son parçadan sonra bosta (120 ms) dolunca kesilir; üst sınır geniş (paralel test yükünde olay döngüsü gecikebilir) ama toplam (5000) çok altında
  const sonrasi = Date.now() - tSon;
  assert.ok(sonrasi >= 100, `son parçadan bosta dolmadan kesilmedi (${sonrasi} ms)`);
  assert.ok(sonrasi < 2500, `son parçadan ≈ bosta sonra kesildi, toplam beklenmedi (${sonrasi} ms)`);
  assert.equal(e.usage.input_tokens, 10);
});

// ---- CPU: yalnız ayrıştırıcı (çöz + olay işle + son JSON.parse), eski/yeni dönüşümlü, medyan oranı ----
test("CPU: yeni ayrıştırıcı aynı akışta eskisinin en çok %60'ı (Sonnet 1400 ve Opus 3800 token; hedef ≥ %60 düşüş, ölçülen ≈ %60–70)", () => {
  const safEski = p => { const dec = new TextDecoder(), d = sseDurumEski(); let t = ""; for (const v of p) { t += dec.decode(v, { stream: true }); const r = sseBolEski(t); t = r.kalan; for (const [o, x] of r.olaylar) if (d.besle(o, x) === "error") break; if (d.hata || d.bitti) break; } return d.metin(); };
  const safYeni = p => { const dec = new TextDecoder(), d = sseDurum(), oku = sseOkuyucu(d); for (const v of p) { oku.ekle(dec.decode(v, { stream: true })); if (d.hata || d.bitti) break; } return d.metin(); };
  const cpu = (fn, p) => { const a = process.cpuUsage(); fn(p); const b = process.cpuUsage(a); return b.user + b.system; };
  const med = xs => xs.sort((a, b) => a - b)[xs.length >> 1];
  for (const ad of ["sonnet_1400", "opus_3800"]) {
    const p = sseParcala(sseOlaylar(SENARYOLAR[ad]), "olay");
    assert.equal(safYeni(p), safEski(p));
    const e = [], y = [];
    for (let i = 0; i < 90; i++) { const a = cpu(safEski, p), b = cpu(safYeni, p); if (i >= 20) { e.push(a); y.push(b); } }
    const oran = med(y) / med(e);
    assert.ok(oran <= 0.6, `${ad}: yeni/eski = ${oran.toFixed(2)} (eski ${med(e)} µs, yeni ${med(y)} µs)`);
  }
});
