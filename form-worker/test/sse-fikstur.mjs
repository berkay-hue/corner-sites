// vparcpu: Anthropic Messages SSE akışının kayıtlı biçimli, gerçekçi fikstürleri (llm.js llmJsonAkis CPU ölçümü ve eski/yeni
// ayrıştırıcı karşılaştırma testi). Gerçek ağ çağrısı yok; içerik tohumlu sözde rastgele (her koşuda bayt bayt aynı).
// Biçim: platform.claude.com Streaming Messages (message_start, content_block_start/delta/stop, ping, message_delta, message_stop,
// error); thinking_delta + signature_delta, server_tool_use + input_json_delta, web_search_tool_result (tek büyük olay), text_delta
// + citations_delta. Parçalama kipleri:
//   olay   çoğu olay kendi parçasında, bir kısmı birleşik, bir kısmı olay ortasından bölünmüş (kenar ağının tipik teslimi)
//   kucuk  40–300 baytlık küçük TCP parçaları (UTF-8 çok baytlı harfler de ortadan bölünür)
//   crlf   olay kipi, satır sonları \r\n
// Belirteç: ≈3,5 karakter/token; metin olayı 1–6 token (ortalama ≈3).

export function tohumlu(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

const olay = (ad, veri) => `event: ${ad}\ndata: ${JSON.stringify(veri)}\n\n`;
const PING = 'event: ping\ndata: {"type": "ping"}\n\n';
const KELIME = ["sahne", "metin", "çizgi", "y.palet.fg", "ışık", "görünür", "const", "x", "=", "y.w", "*", "0.5;", "if", "(t", ">", "1.2)",
  "c.fillText(", "'Müşteri", "kaybı", "%42'", ",", "ilerleme", "y.ikon(c,", "\"grafik\"", "ağırlık", "ölçü", "\n", "\t", "return", "{", "}",
  "Şubat", "çalışan", "verimlilik", "\\", "emoji 🚀", "satış", "y.pro.karakter(c,", "{renk:", "y.palet.vurgu}", "</kod>"];

function metinUret(r, kar) {
  let s = "";
  while (s.length < kar) s += KELIME[Math.floor(r() * KELIME.length)] + (r() < 0.8 ? " " : "");
  return s.slice(0, kar);
}

// Modelin yazdığı JSON (yönetmen/sahne çıktısı biçimi): kod alanı kaçışlı tırnak ve \n taşır
function jsonCikti(r, tokenHedef) {
  const kod = metinUret(r, Math.round(tokenHedef * 3.5 * 0.8));
  return JSON.stringify({ sema: "pro1", baslik: "Kedi mi köpek mi? Ölçülü bir karşılaştırma", sahneler: [{ id: "s0", kod, not: metinUret(r, Math.round(tokenHedef * 3.5 * 0.1)) }] });
}

// Bir metni karakter sayısı ≈ token×3,5 olan parçalara böler (vekil çiftleri bölmez: API de bölmez)
function tokenParcala(r, s, minTok, maxTok) {
  const out = [];
  let i = 0;
  while (i < s.length) {
    const tok = minTok + Math.floor(r() * (maxTok - minTok + 1));
    let j = Math.min(s.length, i + Math.max(1, Math.round(tok * 3.5)));
    if (j < s.length && s.charCodeAt(j - 1) >= 0xd800 && s.charCodeAt(j - 1) <= 0xdbff) j++;
    out.push(s.slice(i, j));
    i = j;
  }
  return out;
}

const BASLA = (model, input, cacheRead) => olay("message_start", { type: "message_start", message: { model, id: "msg_01VparCpuKayit", type: "message", role: "assistant",
  content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: input, cache_creation_input_tokens: 0, cache_read_input_tokens: cacheRead,
    cache_creation: { ephemeral_5m_input_tokens: 0, ephemeral_1h_input_tokens: 0 }, output_tokens: 1, service_tier: "standard" } } });
const BLOK_BAS = (i, cb) => olay("content_block_start", { type: "content_block_start", index: i, content_block: cb });
const DELTA = (i, d) => olay("content_block_delta", { type: "content_block_delta", index: i, delta: d });
const BLOK_SON = i => olay("content_block_stop", { type: "content_block_stop", index: i });
const MSG_DELTA = (stop, usage) => olay("message_delta", { type: "message_delta", delta: { stop_reason: stop, stop_sequence: null }, usage });
const MSG_SON = olay("message_stop", { type: "message_stop" });

// Olay dizisi (her öğe tam bir SSE olayı). o: { model, cikti (toplam çıktı token), dusunme (düşünme token; gösterim summarized),
// dusunmeOmitted (düşünme metni yok, yalnız imza), arama (web_search sayısı), stop, kes ("eof" | "hata" | "bozuk"), girdi, onbellek, tohum }
export function sseOlaylar(o) {
  const r = tohumlu(o.tohum ?? 7);
  const model = o.model || "claude-sonnet-5-5";
  const dus = o.dusunme || 0, metinTok = Math.max(1, (o.cikti || 1400) - dus);
  const ev = [BASLA(model, o.girdi ?? 900, o.onbellek ?? 0)];
  let idx = 0;
  if (dus > 0) {
    ev.push(BLOK_BAS(idx, { type: "thinking", thinking: "", signature: "" }));
    if (!o.dusunmeOmitted) {
      for (const p of tokenParcala(r, metinUret(r, Math.round(dus * 3.5)), 2, 10)) {
        ev.push(DELTA(idx, { type: "thinking_delta", thinking: p }));
        if (r() < 0.02) ev.push(PING);
      }
    }
    ev.push(DELTA(idx, { type: "signature_delta", signature: "Eq" + "QBCkgIARABGAIiQL".repeat(24) }));
    ev.push(BLOK_SON(idx++));
  }
  for (let a = 0; a < (o.arama || 0); a++) {
    const id = `srvtoolu_01Arama${a}`;
    ev.push(BLOK_BAS(idx, { type: "server_tool_use", id, name: "web_search", input: {} }));
    for (const p of tokenParcala(r, JSON.stringify({ query: `b2b satış istatistik 2026 ${a}` }), 1, 3)) ev.push(DELTA(idx, { type: "input_json_delta", partial_json: p }));
    ev.push(BLOK_SON(idx++));
    ev.push(BLOK_BAS(idx, { type: "web_search_tool_result", tool_use_id: id, content: Array.from({ length: 8 }, (_, k) => ({
      type: "web_search_result", title: `Rapor ${a}.${k}: B2B satış eğilimleri`, url: `https://ornek${k}.com/rapor/${a}`,
      encrypted_content: "EqgfCioIARgBIiQ3YTAwMjY1Mi1".repeat(110), page_age: "2026-11-02" })) }));
    ev.push(BLOK_SON(idx++));
    if (r() < 0.5) ev.push(PING);
  }
  ev.push(BLOK_BAS(idx, { type: "text", text: "" }));
  const metin = jsonCikti(r, metinTok);
  const parcalar = tokenParcala(r, metin, 1, 6);
  const kesAt = o.kes ? Math.floor(parcalar.length * 0.6) : -1;
  for (let k = 0; k < parcalar.length; k++) {
    if (k === kesAt) {
      if (o.kes === "hata") ev.push(olay("error", { type: "error", error: { type: "overloaded_error", message: "Overloaded" } }));
      if (o.kes === "bozuk") ev.push("event: content_block_delta\ndata: {\"type\":\"content_block_delta\",\"index\":" + idx + ",\"delta\":{\"type\":\"text_de\n\n");
      if (o.kes !== "bozuk") return ev;
    }
    ev.push(DELTA(idx, { type: "text_delta", text: parcalar[k] }));
    if (o.arama && k === 3) ev.push(DELTA(idx, { type: "citations_delta", citation: { type: "web_search_result_location", url: "https://ornek0.com/rapor/0", title: "Rapor", encrypted_index: "Eo8BCioIAhgBIiQyYjQ4", cited_text: "B2B satış %42" } }));
    if (r() < 0.015) ev.push(PING);
  }
  ev.push(BLOK_SON(idx));
  ev.push(MSG_DELTA(o.stop || "end_turn", { output_tokens: o.cikti || 1400, ...(dus && !o.dusunmeYok && { output_tokens_details: { thinking_tokens: dus } }),
    ...(o.arama && { server_tool_use: { web_search_requests: o.arama } }) }));
  ev.push(MSG_SON);
  return ev;
}

// Verilen metni (ör. sahne yazarının JSON çıktısı) text_delta olaylarıyla taşıyan tam akış (≈ 1–6 token'lık parçalar)
export function sseMetinOlaylar({ model = "claude-sonnet-5-5", metin, cikti, girdi = 2362, tohum = 37 }) {
  const r = tohumlu(tohum);
  const ev = [BASLA(model, girdi, 0), BLOK_BAS(0, { type: "text", text: "" })];
  for (const p of tokenParcala(r, metin, 1, 6)) { ev.push(DELTA(0, { type: "text_delta", text: p })); if (r() < 0.015) ev.push(PING); }
  ev.push(BLOK_SON(0), MSG_DELTA("end_turn", { output_tokens: cikti }), MSG_SON);
  return ev;
}

// Olay dizisini ağ parçalarına (Uint8Array) böler; kip: "olay" | "kucuk" | "crlf"
export function sseParcala(olaylar, kip = "olay", tohum = 11) {
  const r = tohumlu(tohum);
  const enc = new TextEncoder();
  if (kip === "kucuk") {
    const b = enc.encode(olaylar.join(""));
    const out = [];
    for (let i = 0; i < b.length;) { const n = 40 + Math.floor(r() * 261); out.push(b.subarray(i, i + n)); i += n; }
    return out;
  }
  const crlf = kip === "crlf";
  const ham = olaylar.map(e => (crlf ? e.replace(/\n/g, "\r\n") : e));
  const metinler = [];
  let bekleyen = "";
  for (const e of ham) {
    const x = r();
    if (x < 0.25) { bekleyen += e; continue; }                        // sonrakiyle birleşik
    if (x < 0.40) {                                                    // olay ortasından bölünmüş
      const k = 1 + Math.floor(r() * (e.length - 1));
      metinler.push(bekleyen + e.slice(0, k)); bekleyen = e.slice(k); continue;
    }
    metinler.push(bekleyen + e); bekleyen = "";
  }
  if (bekleyen) metinler.push(bekleyen);
  return metinler.map(s => enc.encode(s));
}

// Ölçüm/test senaryoları (canlı loglarla uyumlu boyutlar: canli-akis.txt)
export const SENARYOLAR = Object.freeze({
  sonnet_1400: { model: "claude-sonnet-5-5", cikti: 1400, girdi: 900, tohum: 3 },
  opus_3800: { model: "claude-opus-5-5", cikti: 3800, dusunme: 2500, girdi: 3700, onbellek: 6900, tohum: 5 },
  opus_omitted: { model: "claude-opus-5-5", cikti: 3000, dusunme: 2400, dusunmeOmitted: true, girdi: 3700, tohum: 9 },
  arama_3: { model: "claude-opus-5-6", cikti: 1300, arama: 3, girdi: 37000, tohum: 13 },
  hata_orta: { model: "claude-sonnet-5-5", cikti: 1400, kes: "hata", tohum: 17 },
  eof_orta: { model: "claude-sonnet-5-5", cikti: 1400, kes: "eof", tohum: 19 },
  bozuk_orta: { model: "claude-sonnet-5-5", cikti: 600, kes: "bozuk", tohum: 23 },
  max_tokens: { model: "claude-sonnet-5-5", cikti: 1400, stop: "max_tokens", tohum: 29 },
  refusal: { model: "claude-sonnet-5-5", cikti: 200, stop: "refusal", tohum: 31 },
});
