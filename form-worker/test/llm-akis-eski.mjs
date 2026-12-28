// vparcpu: llm.js akış ayrıştırıcısının ESKİ hâli (origin/main af2b5a8f, llm.js 227–385 satırları AYNEN; yalnız içe aktarma ve
// dışa aktarma adları farklı). Yalnız karşılaştırma testi (src/llm-akis-cpu.test.mjs) ve CPU ölçümü (test/llm-akis-cpu.mjs) içindir;
// worker paketine girmez. Yeni ayrıştırıcının çıktısı (nesne, usage, stop, düşünme, hata türü/nedeni/kısmi usage, ilerle sayaçları)
// bununla bayt bayt aynı olmalıdır.
import { usageNorm } from "../src/llm-usage.js";
import { LlmError } from "../src/llm.js";

const API = "https://api.anthropic.com/v1/messages";
const isTimeout = e => e?.name === "TimeoutError" || e?.name === "AbortError";
const AKIS_TOPLAM = 240000;
const AKIS_BOSTA = 60000;
const say0 = v => (typeof v === "number" && v > 0 ? v : 0);

// SSE durum makinesi (saf; testte kayıtlı olay biçimleriyle beslenir). besle(olay, veri) her olayı işler.
export function sseDurumEski() {
  const d = { basladi: false, bitti: false, hata: "", stop: null, stopDetay: null, model: "", usage: {}, bloklar: [], dusunmeKar: 0, metinKar: 0 };
  const birlestir = (u) => {
    if (!u || typeof u !== "object") return;
    for (const [k, v] of Object.entries(u)) {
      if (v == null) continue;
      if (typeof v === "object" && !Array.isArray(v)) d.usage[k] = { ...(d.usage[k] || {}), ...Object.fromEntries(Object.entries(v).filter(([, x]) => x != null)) };
      else d.usage[k] = v;
    }
  };
  d.besle = (olay, v) => {
    const tur = v?.type || olay;
    if (tur === "message_start") { d.basladi = true; d.model = String(v?.message?.model || ""); birlestir(v?.message?.usage); }
    else if (tur === "content_block_start") { const b = v?.content_block || {}; d.bloklar[v.index] = { type: b.type, text: typeof b.text === "string" ? b.text : "" }; }
    else if (tur === "content_block_delta") {
      const x = v?.delta || {};
      if (x.type === "thinking_delta") d.dusunmeKar += typeof x.thinking === "string" ? x.thinking.length : say0(x.kar); // düşünme metni tutulmaz
      else if (x.type === "text_delta" && typeof x.text === "string" && Number.isInteger(v.index) && v.index >= 0) {
        const b = d.bloklar[v.index] || (d.bloklar[v.index] = { type: "text", text: "" });
        b.text += x.text; d.metinKar += x.text.length;
      }
    }
    else if (tur === "message_delta") { if (v?.delta?.stop_reason) d.stop = v.delta.stop_reason; if (v?.delta?.stop_details) d.stopDetay = v.delta.stop_details; birlestir(v?.usage); }
    else if (tur === "message_stop") d.bitti = true;
    else if (tur === "error") d.hata = String(v?.error?.type || "error").slice(0, 40);
    return tur;
  };
  d.metin = () => d.bloklar.filter(b => b?.type === "text").map(b => b.text).join("");
  d.dusunme = () => { const t = d.usage?.output_tokens_details?.thinking_tokens; return typeof t === "number" && t >= 0 ? Math.trunc(t) : null; };
  return d;
}

// Ham SSE metnini olaylara böler; tamamlanmamış son parça "kalan" olarak döner. \r\n ve \n ayraçlarının ikisi de geçerli.
export function sseBolEski(tampon) {
  const t = tampon.replace(/\r\n/g, "\n");
  const parcalar = t.split("\n\n");
  const kalan = parcalar.pop();
  const olaylar = [];
  for (const p of parcalar) {
    let olay = "", veri = "";
    for (const satir of p.split("\n")) {
      if (satir.startsWith("event:")) olay = satir.slice(6).trim();
      else if (satir.startsWith("data:")) veri += (veri ? "\n" : "") + satir.slice(5).replace(/^ /, "");
    }
    if (!olay && !veri) continue;
    let v = null;
    // CPU (ücretsiz plan 10 ms): düşünme/imza parçaları ve ping JSON.parse edilmez, yalnız uzunluğu sayılır
    if (olay === "ping") v = { type: "ping" };
    else if (olay === "content_block_delta" && (veri.includes('"thinking_delta"') || veri.includes('"signature_delta"')))
      v = { type: "content_block_delta", delta: veri.includes('"thinking_delta"') ? { type: "thinking_delta", kar: veri.length } : { type: "signature_delta" } };
    else { try { v = veri ? JSON.parse(veri) : null; } catch { v = { type: "_bozuk" }; } }
    olaylar.push([olay, v]);
  }
  return { olaylar, kalan };
}

// ilerle(d): olay içeren her parçadan sonra çağrılır (ping dahil; d.metinKar, d.dusunmeKar); seyreltme çağıranda. Hata fırlatırsa yutulur.
export async function llmJsonAkisEski(env, f, { system, user, schema, maxTokens, model: secilen, effort, toplam, bosta, ilerle }) {
  const M = secilen || env.GEN_MODEL;
  const body = JSON.stringify({
    model: M,
    max_tokens: maxTokens,
    system,
    messages: [{ role: "user", content: user }],
    output_config: { effort: effort || "low", format: { type: "json_schema", schema } },
    stream: true,
  });
  const t0 = Date.now(), T = toplam || AKIS_TOPLAM, B = bosta || AKIS_BOSTA;
  const ac = new AbortController();
  let neden = "";
  const kes = why => { if (!neden) neden = why; try { ac.abort(); } catch {} };
  const tToplam = setTimeout(() => kes("timeout"), T);
  let tBos = setTimeout(() => kes("idle"), B);
  const canli = () => { clearTimeout(tBos); tBos = setTimeout(() => kes("idle"), B); };
  const bitir = () => { clearTimeout(tToplam); clearTimeout(tBos); };
  const d = sseDurumEski();
  const meta = () => ({ model: d.model || M, ms: Date.now() - t0 });
  // Yarıda kalan akış (zaman aşımı/boşta/kesilme/eof): message_start usage'ı output_tokens≈1 taşır. Görülen metin + düşünme karakterinden
  // tahmin (≈3 karakter/token, yukarı yuvarlanır) daha büyükse o yazılır ve LlmError.eksik işaretlenir (çağıran rezervi tam tutar).
  // Düşünme gösterimi kapalıysa düşünme karakteri görünmez; bu yüzden tahmin alt sınırdır, üst sınır çağıranın rezervidir.
  const kismi = () => { const u = usageNorm(d.usage); const t = Math.ceil((d.metinKar + d.dusunmeKar) / 3); if (t > u.output_tokens) u.output_tokens = t; return u; };
  const hata = (kind, why, ek) => {
    bitir(); console.log("gen llm akis", kind, why, Date.now() - t0);
    return new LlmError(kind, why, d.basladi ? kismi() : null, { ...meta(), eksik: d.basladi && !d.bitti, ...ek });
  };
  let r;
  try {
    r = await f(API, {
      method: "POST",
      headers: { "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body,
      signal: ac.signal,
    });
  } catch (e) {
    throw neden || isTimeout(e) ? hata("fail", neden || "timeout") : hata("busy", "conn");
  }
  if (r.status !== 200) {
    let text = "";
    try { text = (await r.text()).slice(0, 2000); } catch {}
    if (r.status === 429 && /spend_limit|spend limit/i.test(text)) throw hata("limit", "spend_limit");
    if (r.status === 429 || r.status >= 500) throw hata("busy", `http ${r.status}`);
    console.log("gen llm alarm", r.status, text.replace(/\s+/g, " ").slice(0, 200));
    throw hata("fail", `http ${r.status}`, { faturasiz: true });
  }
  if (!r.body?.getReader) throw hata("fail", "body");
  const okur = r.body.getReader(), dec = new TextDecoder();
  // cancel() söz döndürür; hatalı akışta reddedilir → yakalanmazsa unhandledRejection
  const iptal = () => { try { okur.cancel().catch(() => {}); } catch {} };
  let tampon = "";
  try {
    for (;;) {
      const { done, value } = await okur.read();
      if (done) break;
      canli();
      tampon += dec.decode(value, { stream: true });
      const { olaylar, kalan } = sseBolEski(tampon);
      tampon = kalan;
      for (const [olay, v] of olaylar) if (d.besle(olay, v) === "error") break;
      if (d.hata || d.bitti) break;
      if (ilerle && olaylar.length) { try { ilerle(d); } catch {} }
    }
  } catch (e) {
    iptal();
    throw hata("fail", neden || (isTimeout(e) ? "timeout" : "stream_read"));
  }
  if (d.hata) {
    iptal();
    // başlamadan gelen overloaded/api hatası faturasız; başladıktan sonra kısmi çıktı faturalanmış olabilir
    throw d.basladi ? hata("fail", "stream_error") : hata("busy", `sse ${d.hata}`);
  }
  if (!d.bitti) { iptal(); throw hata(d.basladi ? "fail" : "busy", d.basladi ? "eof" : "eof_bos"); }
  bitir();
  const usage = usageNorm(d.usage), m = meta(), dusunme = d.dusunme();
  if (d.stop === "refusal") {
    console.log("gen refusal", String(d.stopDetay?.category || "-").slice(0, 40));
    throw new LlmError("refusal", "stop_reason", usage, m);
  }
  if (d.stop !== "end_turn") throw new LlmError("fail", `stop ${String(d.stop).slice(0, 30)}`, usage, m);
  let obj;
  try { obj = JSON.parse(d.metin()); } catch { throw new LlmError("fail", "json", usage, m); }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) throw new LlmError("fail", "shape", usage, m);
  console.log("gen llm akis ok", m.model, m.ms, usage.input_tokens, usage.output_tokens, dusunme ?? "-");
  return { obj, usage, model: m.model, ms: m.ms, stop: d.stop, dusunme };
}
