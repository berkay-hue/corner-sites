// node --test src/llm-akis.test.mjs — F19-2: llm.js çağrı başına effort (mevcut gövdeler bayt bayt aynı), SSE akış yolu
// (llmJsonAkis, sseBol, sseDurum) ve llm_usage düşünme sütunu (0045, kaydet dusunme). Yalnız kayıtlı biçimli SSE örnekleri ve sahte
// fetch; gerçek ağ/LLM çağrısı yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { setTimeout as uyu } from "node:timers/promises";

globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };
console.log = () => {};   // llm.js günlük satırları test çıktısını boğmasın

const { llmJson, llmJsonAkis, sseBol, sseDurum, makeLlm, LlmError, SPECS } = await import("./llm.js");
const { kaydet } = await import("./llm-usage.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const M = n => read(`../migrations/${n}.sql`);
const ENV = { GEN_MODEL: "claude-sonnet-5-5", ANTHROPIC_API_KEY: "k" };

// ---- effort: mevcut çağıranların gövdesi bayt bayt aynı ----
function jsonYakala(obj = { a: 1 }) {
  const govdeler = [];
  const f = async (u, i) => {
    govdeler.push(i.body);
    return new Response(JSON.stringify({ stop_reason: "end_turn", model: "m", usage: { input_tokens: 3, output_tokens: 2 }, content: [{ type: "text", text: JSON.stringify(obj) }] }), { status: 200 });
  };
  return { govdeler, f };
}
// F19-2 öncesi send() gövdesinin anahtar sırası ve değerleri (origin/main 4790c7b0 ile elle karşılaştırıldı)
const ESKI = ({ model, max_tokens, system, user, schema }) => JSON.stringify({
  model, max_tokens, system, messages: [{ role: "user", content: user }],
  output_config: { effort: "low", format: { type: "json_schema", schema } }, stream: false,
});

test("llmJson: effort verilmezse gövde F19-2 öncesiyle bayt bayt aynı (effort low, stream false, anahtar sırası)", async () => {
  const { govdeler, f } = jsonYakala();
  const opt = { system: [{ type: "text", text: "sistem" }], user: "kullanıcı ğüşiöç", schema: { type: "object", properties: {} }, maxTokens: 321 };
  await llmJson(ENV, f, opt);
  await llmJson(ENV, f, { ...opt, model: "claude-opus-5-5", tekDeneme: true });
  await llmJson(ENV, f, { ...opt, effort: undefined });
  assert.equal(govdeler[0], ESKI({ model: "claude-sonnet-5-5", max_tokens: 321, ...opt }));
  assert.equal(govdeler[1], ESKI({ model: "claude-opus-5-5", max_tokens: 321, ...opt }));
  assert.equal(govdeler[2], govdeler[0]);
});

test("llmJson: effort verilirse yalnız output_config.effort değişir", async () => {
  const { govdeler, f } = jsonYakala();
  const opt = { system: "s", user: "u", schema: { type: "object" }, maxTokens: 10 };
  await llmJson(ENV, f, { ...opt, effort: "high" });
  const b = JSON.parse(govdeler[0]);
  assert.equal(b.output_config.effort, "high");
  assert.equal(govdeler[0], ESKI({ model: "claude-sonnet-5-5", max_tokens: 10, ...opt }).replace('"effort":"low"', '"effort":"high"'));
});

test("makeLlm().generate (call yolu): gövde effort low, stream false — mevcut üretim çağrıları değişmedi", async () => {
  const govdeler = [];
  const f = async (u, i) => {
    govdeler.push(i.body);
    const taslak = { drafts: [{ angle: SPECS.li.angles[0], text: "Örnek taslak metni yeterince uzun olsun diye birkaç kelime daha." }] };
    return new Response(JSON.stringify({ stop_reason: "end_turn", model: "m", usage: {}, content: [{ type: "text", text: JSON.stringify(taslak) }] }), { status: 200 });
  };
  try { await makeLlm(ENV, f).generate({ system: "s", user: "u", schema: { type: "object" }, maxTokens: 50, count: 1, angle: SPECS.li.angles[0], spec: SPECS.li }); } catch {}
  assert.equal(govdeler.length, 1);
  const b = JSON.parse(govdeler[0]);
  assert.deepEqual(Object.keys(b), ["model", "max_tokens", "system", "messages", "output_config", "stream"]);
  assert.deepEqual(b.output_config.effort, "low");
  assert.equal(b.stream, false);
});

// ---- SSE kayıtlı biçimli örnekler ----
const olay = (ad, veri) => `event: ${ad}\ndata: ${JSON.stringify(veri)}\n\n`;
const BASLA = (u = {}) => olay("message_start", { type: "message_start", message: { id: "msg_01Xyz", type: "message", role: "assistant", model: "claude-opus-5-5", content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 2100, cache_creation_input_tokens: 0, cache_read_input_tokens: 6900, output_tokens: 1, ...u } } });
const PING = "event: ping\ndata: {\"type\": \"ping\"}\n\n";
const DUS_BAS = olay("content_block_start", { type: "content_block_start", index: 0, content_block: { type: "thinking", thinking: "", signature: "" } });
const DUS = t => olay("content_block_delta", { type: "content_block_delta", index: 0, delta: { type: "thinking_delta", thinking: t } });
const IMZA = olay("content_block_delta", { type: "content_block_delta", index: 0, delta: { type: "signature_delta", signature: "EqQBCkgIARABGAIiQL" } });
const DUR = i => olay("content_block_stop", { type: "content_block_stop", index: i });
const MET_BAS = i => olay("content_block_start", { type: "content_block_start", index: i, content_block: { type: "text", text: "" } });
const MET = (i, t) => olay("content_block_delta", { type: "content_block_delta", index: i, delta: { type: "text_delta", text: t } });
const SON = (stop = "end_turn", u = { output_tokens: 5400, output_tokens_details: { thinking_tokens: 4100 } }) =>
  olay("message_delta", { type: "message_delta", delta: { stop_reason: stop, stop_sequence: null }, usage: u });
const BITTI = olay("message_stop", { type: "message_stop" });
const HATA = olay("error", { type: "error", error: { type: "overloaded_error", message: "Overloaded" } });

const NESNE = { sema: "pro1", baslik: "Kedi mi köpek mi?", sahneler: [{ id: "s0" }] };
const metinParca = s => [s.slice(0, 7), s.slice(7, 20), s.slice(20)];
const TAM = [BASLA(), PING, DUS_BAS, DUS("Önce biçimi seçeyim…"), DUS(" ikili seç uygun."), IMZA, DUR(0), MET_BAS(1),
  ...metinParca(JSON.stringify(NESNE)).map(t => MET(1, t)), DUR(1), SON(), BITTI];

// Sahte akış yanıtı: parçalar sırayla; signal kesilince akış hata verir (gerçek fetch gibi). asili: son parçadan sonra kapanmaz.
function akisYanit(parcalar, { signal, gecikme = 0, asili = false, status = 200 } = {}) {
  const enc = new TextEncoder();
  let i = 0;
  const rs = new ReadableStream({
    start(ctrl) {
      signal?.addEventListener("abort", () => { try { ctrl.error(new DOMException("aborted", "AbortError")); } catch {} });
    },
    async pull(ctrl) {
      if (i < parcalar.length) {
        if (gecikme) await uyu(gecikme);
        try { ctrl.enqueue(enc.encode(parcalar[i++])); } catch {}
        return;
      }
      if (asili) return new Promise(() => {});
      ctrl.close();
    },
  });
  return new Response(rs, { status, headers: { "content-type": "text/event-stream" } });
}
const sahteAkis = (parcalar, o = {}) => {
  const istekler = [];
  const f = async (u, i) => { istekler.push({ u, i, body: JSON.parse(i.body) }); return akisYanit(parcalar, { signal: i.signal, ...o }); };
  return { istekler, f };
};
const AOPT = { system: [{ type: "text", text: "s", cache_control: { type: "ephemeral" } }], user: "u", schema: { type: "object" }, maxTokens: 16000, model: "claude-opus-5-5", effort: "medium" };
async function hataBekle(p) {
  try { await p; } catch (e) { assert.ok(e instanceof LlmError, String(e)); return e; }
  assert.fail("hata bekleniyordu");
}

test("llmJsonAkis: tam akış → nesne, usage birleşir, düşünme token'ı, gövde stream:true + effort", async () => {
  const { istekler, f } = sahteAkis(TAM);
  const ilerleme = [];
  const r = await llmJsonAkis(ENV, f, { ...AOPT, ilerle: d => ilerleme.push([d.metinKar, d.dusunmeKar]) });
  assert.deepEqual(r.obj, NESNE);
  assert.equal(r.model, "claude-opus-5-5");
  assert.equal(r.stop, "end_turn");
  assert.equal(r.dusunme, 4100);
  assert.equal(r.usage.input_tokens, 2100);
  assert.equal(r.usage.output_tokens, 5400);
  assert.equal(r.usage.cache_read_input_tokens, 6900);
  const b = istekler[0].body;
  assert.equal(b.stream, true);
  assert.equal(b.output_config.effort, "medium");
  assert.equal(b.model, "claude-opus-5-5");
  assert.ok(!("thinking" in b), "Opus 5.5'e thinking parametresi gönderilmez");
  assert.deepEqual(Object.keys(b), ["model", "max_tokens", "system", "messages", "output_config", "stream"]);
  assert.ok(istekler[0].i.signal instanceof AbortSignal);
  assert.ok(ilerleme.length >= 3, "ping dahil her parçada ilerle");
});

test("llmJsonAkis: \\r\\n ayraçları ve olay ortasından bölünmüş parçalar", async () => {
  const ham = TAM.join("").replace(/\n/g, "\r\n");
  const parca = [];
  for (let i = 0; i < ham.length; i += 37) parca.push(ham.slice(i, i + 37));
  const r = await llmJsonAkis(ENV, sahteAkis(parca).f, AOPT);
  assert.deepEqual(r.obj, NESNE);
  assert.equal(r.dusunme, 4100);
});

test("llmJsonAkis: düşünme gösterimi omitted (yalnız imza) ve thinking_tokens yok → dusunme null", async () => {
  const p = [BASLA(), DUS_BAS, IMZA, DUR(0), PING, PING, MET_BAS(1), MET(1, JSON.stringify(NESNE)), DUR(1), SON("end_turn", { output_tokens: 900 }), BITTI];
  const r = await llmJsonAkis(ENV, sahteAkis(p).f, AOPT);
  assert.deepEqual(r.obj, NESNE);
  assert.equal(r.dusunme, null);
  assert.equal(r.usage.output_tokens, 900);
});

test("sseBol: ping/düşünme/imza JSON.parse edilmez; bozuk JSON _bozuk; eksik son parça kalan", () => {
  const { olaylar, kalan } = sseBol(PING + DUS("uzun düşünce") + IMZA + "event: content_block_delta\ndata: {bozuk\n\n" + "event: message_st");
  assert.deepEqual(olaylar.map(([o, v]) => [o, v.type, v.delta?.type]), [
    ["ping", "ping", undefined], ["content_block_delta", "content_block_delta", "thinking_delta"],
    ["content_block_delta", "content_block_delta", "signature_delta"], ["content_block_delta", "_bozuk", undefined],
  ]);
  assert.ok(olaylar[1][1].delta.kar > 0);
  assert.equal(kalan, "event: message_st");
});

test("sseDurum: metin blokları sıralı birleşir, düşünme metni tutulmaz", () => {
  const d = sseDurum();
  for (const [o, v] of sseBol(TAM.join("")).olaylar) d.besle(o, v);
  assert.equal(d.metin(), JSON.stringify(NESNE));
  assert.ok(d.dusunmeKar > 0);
  assert.ok(!JSON.stringify(d.bloklar).includes("biçimi seçeyim"));
  assert.equal(d.bitti, true);
});

test("llmJsonAkis: başlamadan error olayı → busy (faturasız), başladıktan sonra → fail stream_error (kısmi usage)", async () => {
  let e = await hataBekle(llmJsonAkis(ENV, sahteAkis([HATA]).f, AOPT));
  assert.equal(e.kind, "busy");
  assert.match(e.why, /^sse overloaded_error/);
  assert.equal(e.usage, null);
  e = await hataBekle(llmJsonAkis(ENV, sahteAkis([BASLA(), MET_BAS(0), MET(0, "{\"a\":"), HATA]).f, AOPT));
  assert.equal(e.kind, "fail");
  assert.equal(e.why, "stream_error");
  assert.equal(e.usage.input_tokens, 2100);
  assert.equal(e.model, "claude-opus-5-5");
});

test("llmJsonAkis: message_stop gelmeden biten akış → fail eof; hiç olay yok → busy eof_bos", async () => {
  let e = await hataBekle(llmJsonAkis(ENV, sahteAkis([BASLA(), MET_BAS(0), MET(0, "{}")]).f, AOPT));
  assert.equal(e.kind, "fail"); assert.equal(e.why, "eof");
  e = await hataBekle(llmJsonAkis(ENV, sahteAkis([]).f, AOPT));
  assert.equal(e.kind, "busy"); assert.equal(e.why, "eof_bos");
});

test("llmJsonAkis: refusal → refusal; max_tokens → fail stop; bozuk JSON → fail json; dizi → fail shape", async () => {
  const kapat = (t, stop = "end_turn") => [BASLA(), MET_BAS(0), MET(0, t), DUR(0), SON(stop, { output_tokens: 40 }), BITTI];
  let e = await hataBekle(llmJsonAkis(ENV, sahteAkis(kapat("", "refusal")).f, AOPT));
  assert.equal(e.kind, "refusal"); assert.equal(e.usage.output_tokens, 40);
  e = await hataBekle(llmJsonAkis(ENV, sahteAkis(kapat("{\"a\":", "max_tokens")).f, AOPT));
  assert.equal(e.kind, "fail"); assert.equal(e.why, "stop max_tokens");
  e = await hataBekle(llmJsonAkis(ENV, sahteAkis(kapat("{bozuk")).f, AOPT));
  assert.equal(e.why, "json");
  e = await hataBekle(llmJsonAkis(ENV, sahteAkis(kapat("[1]")).f, AOPT));
  assert.equal(e.why, "shape");
});

test("llmJsonAkis: HTTP hataları — 429 spend_limit → limit, 429/529 → busy (tek deneme), 400 → fail faturasız; bağlantı → busy", async () => {
  const durum = (status, metin) => { let n = 0; const f = async () => { n++; return new Response(metin, { status }); }; return { f, n: () => n }; };
  let s = durum(429, '{"type":"error","error":{"type":"rate_limit_error","message":"spend_limit reached"}}');
  let e = await hataBekle(llmJsonAkis(ENV, s.f, AOPT));
  assert.equal(e.kind, "limit");
  s = durum(429, '{"type":"error","error":{"type":"rate_limit_error"}}');
  e = await hataBekle(llmJsonAkis(ENV, s.f, AOPT));
  assert.equal(e.kind, "busy"); assert.equal(s.n(), 1, "akışta yeniden deneme yok");
  s = durum(529, '{"type":"error","error":{"type":"overloaded_error"}}');
  e = await hataBekle(llmJsonAkis(ENV, s.f, AOPT));
  assert.equal(e.kind, "busy"); assert.equal(e.why, "http 529");
  s = durum(400, '{"type":"error","error":{"type":"invalid_request_error"}}');
  e = await hataBekle(llmJsonAkis(ENV, s.f, AOPT));
  assert.equal(e.kind, "fail"); assert.equal(e.faturasiz, true);
  e = await hataBekle(llmJsonAkis(ENV, async () => { throw new TypeError("network"); }, AOPT));
  assert.equal(e.kind, "busy"); assert.equal(e.why, "conn");
});

test("llmJsonAkis: boşta zamanlayıcı (bosta) → fail idle, kısmi usage; toplam zamanlayıcı → fail timeout", async () => {
  let e = await hataBekle(llmJsonAkis(ENV, sahteAkis([BASLA(), PING], { asili: true }).f, { ...AOPT, bosta: 60 }));
  assert.equal(e.kind, "fail"); assert.equal(e.why, "idle");
  assert.equal(e.usage.input_tokens, 2100);
  // her parça 30 ms'de gelir (boşta 1 sn aşılmaz) ama toplam 120 ms'yi geçer
  const yavas = Array.from({ length: 20 }, () => PING);
  e = await hataBekle(llmJsonAkis(ENV, sahteAkis([BASLA(), ...yavas, BITTI], { gecikme: 30 }).f, { ...AOPT, bosta: 1000, toplam: 120 }));
  assert.equal(e.kind, "fail"); assert.equal(e.why, "timeout");
});

test("llmJsonAkis: ilerle hata fırlatırsa yutulur", async () => {
  const r = await llmJsonAkis(ENV, sahteAkis(TAM).f, { ...AOPT, ilerle: () => { throw new Error("x"); } });
  assert.deepEqual(r.obj, NESNE);
});

// ---- llm_usage.tok_think (0045) ----
function usageDb(dusunmeSutun) {
  const db = new DatabaseSync(":memory:");
  db.exec(M("0036_llm_usage"));
  if (dusunmeSutun) db.exec(M("0045_llm_usage_dusunme"));
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    run: async () => { db.prepare(sql).run(...args); return { success: true }; },
    first: async () => db.prepare(sql).get(...args) ?? null,
  });
  return { db, env: { DB: { prepare: sql => stmt(sql) }, GEN_MODEL: "claude-sonnet-5-5" } };
}

test("0045: tek ALTER ADD COLUMN tok_think; DROP/UPDATE/DELETE/INSERT/sqlite_sequence yok; var olan satır 0 alır", () => {
  const k = M("0045_llm_usage_dusunme").replace(/--[^\n]*/g, "");
  const deyim = k.split(";").map(s => s.trim().replace(/\s+/g, " ")).filter(Boolean);
  assert.deepEqual(deyim, ["ALTER TABLE llm_usage ADD COLUMN tok_think INTEGER NOT NULL DEFAULT 0"]);
  assert.ok(!/sqlite_sequence|\b(DROP|UPDATE|DELETE|INSERT)\b/i.test(k));
  const db = new DatabaseSync(":memory:");
  db.exec(M("0036_llm_usage"));
  db.prepare("INSERT INTO llm_usage (day, user_id, site, feature, model, n, n_fail, tok_in, tok_out, cache_read, cache_w5m, cache_w1h, ms) VALUES ('2026-12-19', 1, 's', 'f', 'm', 1, 0, 5, 6, 0, 0, 0, 7)").run();
  db.exec(M("0045_llm_usage_dusunme"));
  assert.equal(db.prepare("SELECT tok_think FROM llm_usage").get().tok_think, 0);
});

test("kaydet dusunme: 0045 varsa tok_think birikir (tok_out'u aşmaz); yoksa eski deyime düşer, token yine yazılır", async () => {
  const U = { input_tokens: 100, output_tokens: 5000, cache_read_input_tokens: 7000 };
  const o = { ozellik: "avpro_yonet", kullanici: 2, site: "app.socialmediacorner.co", model: "claude-opus-5-5" };
  let { db, env } = usageDb(true);
  await kaydet(env, null, { ...o, dusunme: 4000 }, U, 1000, true);
  await kaydet(env, null, { ...o, dusunme: 9e9 }, U, 1000, true);   // tok_out ile sınırlanır
  let r = db.prepare("SELECT * FROM llm_usage").get();
  assert.equal(r.n, 2); assert.equal(r.tok_out, 10000); assert.equal(r.tok_think, 9000); assert.equal(r.cache_read, 14000);
  ({ db, env } = usageDb(false));
  await kaydet(env, null, { ...o, dusunme: 4000 }, U, 1000, true);
  r = db.prepare("SELECT * FROM llm_usage").get();
  assert.equal(r.n, 1); assert.equal(r.tok_out, 5000); assert.ok(!("tok_think" in r));
});

test("kaydet dusunme yok/0: eski UPSERT aynen (0045'süz tabloda da sorunsuz)", async () => {
  const { db, env } = usageDb(false);
  for (const dusunme of [undefined, null, 0, -5]) await kaydet(env, null, { ozellik: "gen_linkedin", kullanici: 1, site: "x", model: "m", dusunme }, { input_tokens: 1, output_tokens: 2 }, 3, true);
  const r = db.prepare("SELECT * FROM llm_usage").get();
  assert.equal(r.n, 4); assert.equal(r.tok_out, 8);
});
