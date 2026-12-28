// Anthropic Messages API çağrısı (ISTEM §5): ham fetch, stream:false, tek JSON yanıt. fetch parametre olarak
// verilir (testlerde sahte). Hata türleri LlmError.kind ile döner; HTTP kodu ve iade kararı generate.js'te:
//   busy    faturalanmamış (bağlantı kurulamadı, denenmez; HTTP 429/5xx/529, 1 yeniden denemeden sonra) → tam iade
//   limit   Console harcama sınırı (429 enforced spend limit) → tam iade, yeniden deneme yok
//   fail    zaman aşımı, max_tokens, diğer 4xx, JSON/şema/sayı hatası → faturalanmış olabilir (4xx ret faturasız: faturasiz=true)
//   refusal stop_reason "refusal" ya da bütün text alanları boş (ret işareti) → faturalanmış olabilir
// Sağlayıcının ham hata metni kullanıcıya gitmez; yalnız kısaltılmış log.
// F1 ölçümü: başarılı yanıt ve LlmError tam usage (önbellek okuma/yazma 5m/1h dahil, usageNorm), model ve ms taşır;
// kayıt çağıranda (llm-usage.js kaydet). 200 gelip gövdesi okunamayan yanıt fail (faturalı) sayılır, usage'ı 0.
import { ANGLES, REELS_ANGLES, STUDIO_MAX } from "./gen-prompt.js";
import { usageNorm } from "./llm-usage.js";

const API = "https://api.anthropic.com/v1/messages";
const TIMEOUT = 30000; // iki denemenin toplamı dahil; istek timeout verirse o geçerli (A8 blog/video)
const RETRY_IF_UNDER = 10000; // ilk deneme bundan uzun sürdüyse yeniden denenmez
const RETRY_BUDGET = 15000; // geçen süre + bekleme bunu aşarsa yeniden denenmez

// Çıktı biçimleri. li: A2 (UTF-16, text ≤3000). caption ve reels: ISTEM-IG §1.7, kod noktasıyla
// (Instagram sayacı); reels'te ret işareti ve uzunluk text ile say birlikte. Sınırlar sert (llm_fail);
// reels'in 60/140 hedefi ve long_hook işareti generate.js'te.
const cp = s => [...s].length;
export const SPECS = {
  li: { angles: ANGLES, fields: ["text"], max: { text: 3000 }, len: s => s.length },
  caption: { angles: ANGLES, fields: ["text"], max: { text: 2200 }, len: cp },
  reels: { angles: REELS_ANGLES, fields: ["text", "say"], max: { text: 80, say: 200 }, len: cp },
  // A8 blog: kod noktasıyla. H1 satırı düşürülür (title'ın tekrarı ilk satırdaysa silinir, diğerleri "## " olur);
  // tek satır title ve en az bir "## " ara başlık zorunlu, yoksa llm_fail.
  blog: {
    angles: ["blog"], fields: ["title", "meta", "text"], len: cp,
    max: { title: STUDIO_MAX.title, meta: STUDIO_MAX.meta, text: STUDIO_MAX.blogText },
    check: d => {
      if (/\n/.test(d.title)) return "title_line";
      d.meta = d.meta.replace(/\s*\n\s*/g, " ");
      const lines = d.text.split("\n");
      if (/^#\s/.test(lines[0])) { lines.shift(); while (lines.length && !lines[0].trim()) lines.shift(); }
      d.text = lines.map(l => l.replace(/^#\s+/, "## ")).join("\n").trim();
      if (!d.text) return "partial_empty";
      if (!/^##\s+\S/m.test(d.text)) return "no_heading";
      return null;
    },
  },
};

// A8 video/carousel: sahne sayısı ve secs uzunluğa bağlı olduğu için istek başına üretilir. Video: 15→4-5, 30→6-8,
// 60→10-14 sahne, secs 2..8 tam sayı, toplam uzunluğun ±%25'i içinde. Carousel: slayt sayısı = length, secs 0'a
// sabitlenir. Sahne text'i tek satır ≤70, sub ≤120 kod noktası. Biri tutmazsa llm_fail.
const VIDEO_SCENES = { 15: [4, 5], 30: [6, 8], 60: [10, 14] };
export function videoSpec(kind, length) {
  const L = Number(length);
  const [lo, hi] = kind === "video" ? VIDEO_SCENES[L] : [L, L];
  return {
    angles: [kind], fields: ["title", "caption"], len: cp, scenes: true,
    max: { title: STUDIO_MAX.videoTitle, caption: STUDIO_MAX.caption },
    count: [lo, hi], kind, length: L,
    check: d => {
      if (/\n/.test(d.title)) return "title_line";
      const sc = d.scenes;
      if (sc.length < lo || sc.length > hi) return "scene_count";
      if (sc.some(x => /\n/.test(x.text) || cp(x.text) > STUDIO_MAX.scene || cp(x.sub) > STUDIO_MAX.sub)) return "scene_length";
      if (kind === "carousel") { for (const x of sc) x.secs = 0; return null; }
      if (sc.some(x => x.secs < 2 || x.secs > 8)) return "secs";
      const sum = sc.reduce((a, x) => a + x.secs, 0);
      return Math.abs(sum - L) > Math.ceil(L / 4) ? "secs_sum" : null;
    },
  };
}

// 27.11 E5: sahnenin (ve taslağın yedek) İngilizce stok arama sorgusu q. NFC, boşluklar tekleşir; yalnız ASCII harf/rakam ve
// boşluk , ' & - ile 2–60 karakter, en çok 6 kelime. Geçmezse "" (taslak reddedilmez; istemci taslak q'suna / konuya düşer).
export const qOk = v => {
  if (typeof v !== "string") return "";
  const q = v.normalize("NFC").replace(/\s+/g, " ").trim();
  return /^[A-Za-z0-9 ,'&-]{2,60}$/.test(q) && q.split(" ").length <= 6 ? q : "";
};

export class LlmError extends Error {
  constructor(kind, why, usage, meta) {
    super(`${kind}: ${why}`);
    this.kind = kind;
    this.why = why;
    this.usage = usage || null;
    this.model = meta?.model || "";
    this.ms = meta?.ms || 0;
    this.faturasiz = !!meta?.faturasiz; // HTTP 4xx ret (401/400/404/413…): API faturalamaz, llm_usage'a yazılmaz (iade kararı kind'a göre aynı)
    this.eksik = !!meta?.eksik;         // F19-2 akış yarıda kaldı (zaman aşımı/kesilme): usage kısmi, çıktı karakterden tahmin
  }
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
const isTimeout = e => e?.name === "TimeoutError" || e?.name === "AbortError";

// retry-after saniye ya da HTTP tarihi; yoksa kısa bekleme
function retryAfter(h) {
  if (h == null || h === "") return 500;
  const s = Number(h);
  if (Number.isFinite(s)) return Math.max(0, s * 1000);
  const t = Date.parse(h);
  return Number.isFinite(t) ? Math.max(0, t - Date.now()) : 500;
}

async function attempt(env, f, body, ms) {
  let r;
  try {
    r = await f(API, {
      method: "POST",
      headers: { "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body,
      signal: AbortSignal.timeout(ms),
    });
  } catch (e) {
    // zaman aşımında istek sağlayıcıya ulaşmış olabilir; bağlantı hatası faturalanmaz ama denenmez (çift fatura riski, A0 §7)
    return isTimeout(e) ? { err: "fail", why: "timeout" } : { err: "busy", why: "conn" };
  }
  if (r.status === 200) {
    try { return { data: await r.json() }; } catch (e) { return { err: "fail", why: isTimeout(e) ? "timeout" : "body" }; }
  }
  let text = "";
  try { text = (await r.text()).slice(0, 2000); } catch {}
  if (r.status === 429 && /spend_limit|spend limit/i.test(text)) return { err: "limit", why: "spend_limit" };
  if (r.status === 429 || r.status >= 500) return { retry: true, wait: retryAfter(r.headers.get("retry-after")), why: `http ${r.status}` };
  // parametre hatası: denenmez, alarm logu
  console.log("gen llm alarm", r.status, text.replace(/\s+/g, " ").slice(0, 200));
  return { err: "fail", why: `http ${r.status}`, faturasiz: true };
}

// ISTEM §5.4 adım 2-4: önce stop_reason, sonra text bloğu, JSON, ret işareti, sayı/açı/uzunluk
export function parse(data, count, angle, spec = SPECS.li) {
  const { angles, fields, max, len, scenes } = spec;
  const usage = usageNorm(data?.usage);
  const stop = data?.stop_reason;
  if (stop === "refusal") {
    console.log("gen refusal", String(data?.stop_details?.category || "-").slice(0, 40));
    throw new LlmError("refusal", "stop_reason", usage);
  }
  if (stop !== "end_turn") throw new LlmError("fail", `stop ${String(stop).slice(0, 30)}`, usage);
  const block = Array.isArray(data.content) ? data.content.find(b => b?.type === "text") : null;
  let obj;
  try { obj = JSON.parse(block.text); } catch { throw new LlmError("fail", "json", usage); }
  const d = obj?.drafts;
  const sceneOk = s => s && typeof s.text === "string" && typeof s.sub === "string" && Number.isInteger(s.secs);
  if (!Array.isArray(d) || !d.length || d.some(x => !x || typeof x.angle !== "string" || fields.some(k => typeof x[k] !== "string")
    || (scenes && (!Array.isArray(x.scenes) || !x.scenes.every(sceneOk))))) throw new LlmError("fail", "shape", usage);
  // sahneli çıktıda ret işareti: alanlar boş ve sahne yok (ya da hepsinin text'i boş); sahne text'i boşsa eksik sayılır
  const blank = d.map(x => [...fields.map(k => x[k].trim() === ""), ...(scenes ? [!x.scenes.length || x.scenes.some(s => s.text.trim() === "")] : [])]);
  const allBlank = x => !scenes || x.scenes.every(s => s.text.trim() === "");
  if (blank.every(b => b.every(Boolean)) && d.every(allBlank)) throw new LlmError("refusal", "empty", usage);
  if (blank.some(b => b.some(Boolean))) throw new LlmError("fail", "partial_empty", usage);
  const drafts = d.map(x => {
    const o = { angle: x.angle };
    for (const k of fields) o[k] = x[k].trim();
    if (scenes) {
      // K3: varlik_id yalnız kütüphaneli /gen/video isteğinde (spec.varlik) taşınır; sahiplik süzgeci generate.js'te (varlikIdSuz)
      o.scenes = x.scenes.map(s => ({ text: s.text.trim(), sub: s.sub.trim(), secs: s.secs, q: qOk(s.q), ...(spec.varlik && Number.isSafeInteger(s.varlik_id) && s.varlik_id > 0 && { varlik_id: s.varlik_id }) }));
      o.q = qOk(x.q);
    }
    return o;
  });
  if (drafts.some(x => fields.some(k => len(x[k]) > max[k]) || !angles.includes(x.angle))) throw new LlmError("fail", "length_or_angle", usage);
  if (spec.check) for (const x of drafts) { const why = spec.check(x); if (why) throw new LlmError("fail", why, usage); }
  if (count === 3) {
    if (drafts.length !== 3 || new Set(drafts.map(x => x.angle)).size !== 3) throw new LlmError("fail", "count", usage);
    drafts.sort((a, b) => angles.indexOf(a.angle) - angles.indexOf(b.angle));
  } else {
    if (drafts.length !== 1) throw new LlmError("fail", "count", usage);
    if (angle && drafts[0].angle !== angle) { console.log("gen refine angle", drafts[0].angle, "->", angle); drafts[0].angle = angle; }
  }
  return { drafts, usage, stop, model: String(data.model || "") };
}

// istek + tek yeniden deneme (call ve llmJson ortak); hata LlmError olarak fırlar
// model: çağıran ayrı model seçebilir (F3 llm_ayar.aivideo_model), yoksa GEN_MODEL; tekDeneme: 429/5xx'te yeniden deneme yok (F3)
// effort: F19-2 çağrı başına seçilebilir; verilmezse "low" (mevcut çağıranların gövdesi bayt bayt aynı kalır, testli)
async function send(env, f, { system, user, schema, maxTokens, timeout, model: secilen, tekDeneme, effort }) {
  const T = timeout || TIMEOUT;
  const M = secilen || env.GEN_MODEL;
  const body = JSON.stringify({
    model: M,
    max_tokens: maxTokens,
    system,
    messages: [{ role: "user", content: user }],
    output_config: { effort: effort || "low", format: { type: "json_schema", schema } },
    stream: false,
  });
  const t0 = Date.now();
  let r = await attempt(env, f, body, T);
  if (r.retry && !tekDeneme) {
    const elapsed = Date.now() - t0;
    if (elapsed < RETRY_IF_UNDER && elapsed + r.wait <= RETRY_BUDGET) {
      if (r.wait) await sleep(r.wait);
      r = await attempt(env, f, body, Math.max(1000, T - (Date.now() - t0)));
    }
  }
  const ms = Date.now() - t0;
  if (r.retry) { console.log("gen llm busy", r.why, ms); throw new LlmError("busy", r.why, null, { model: M, ms }); }
  if (r.err) { console.log("gen llm", r.err, r.why, ms); throw new LlmError(r.err, r.why, null, { model: M, ms, faturasiz: r.faturasiz }); }
  return { data: r.data, ms, model: String(r.data?.model || M || "") };
}

async function call(env, f, { system, user, schema, maxTokens, count, angle, spec, timeout }) {
  const { data, ms, model } = await send(env, f, { system, user, schema, maxTokens, timeout });
  let out;
  try { out = parse(data, count, angle, spec); } catch (e) {
    if (e instanceof LlmError) { e.model = model; e.ms = ms; }
    throw e;
  }
  out.model = model;
  out.ms = ms;
  console.log("gen llm ok", out.model, ms, out.usage.input_tokens, out.usage.output_tokens);
  return out;
}

// Genel JSON çağrısı (SEO analizi, seo.js): aynı deneme/yeniden deneme ve hata türleri; alan denetimi çağıranda.
export async function llmJson(env, f, { system, user, schema, maxTokens, timeout, model: secilen, tekDeneme, effort }) {
  const { data, ms, model } = await send(env, f, { system, user, schema, maxTokens, timeout, model: secilen, tekDeneme, effort });
  const usage = usageNorm(data?.usage), meta = { model, ms };
  const stop = data?.stop_reason;
  if (stop === "refusal") throw new LlmError("refusal", "stop_reason", usage, meta);
  if (stop !== "end_turn") throw new LlmError("fail", `stop ${String(stop).slice(0, 30)}`, usage, meta);
  const block = Array.isArray(data.content) ? data.content.find(b => b?.type === "text") : null;
  let obj;
  try { obj = JSON.parse(block.text); } catch { throw new LlmError("fail", "json", usage, meta); }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) throw new LlmError("fail", "shape", usage, meta);
  console.log("gen llm ok", model, ms, usage.input_tokens, usage.output_tokens);
  return { obj, usage, model, ms };
}

// ---- F19-2 akışlı (SSE) JSON çağrısı: yalnız Viral Pro yönetmen ve eleştiri çağrıları (aivideo-pro.js) ----
// Opus 5.5 düşünmeyi kapatamaz; effort medium/high'da yanıt 1–3 dk sürebilir. stream:false + 30 sn TIMEOUT bunu kaldırmaz; akışta
// bağlantı veri geldikçe canlı kalır. Tek deneme (yeniden deneme yok: uzun çağrıyı ikiletmek çift fatura riski). Zamanlayıcılar:
//   toplam  bütün çağrının üst sınırı (varsayılan 240 sn)
//   bosta   iki olay arası en uzun sessizlik (varsayılan 60 sn; sunucu ping olayı da sayılır)
// Hata türleri llmJson ile aynı: bağlantı kurulamadı / 429-5xx → busy (tek deneme), harcama sınırı → limit, diğer 4xx → fail
// faturasiz, akış ortasında error olayı → message_start görülmediyse busy (faturasız), görüldüyse fail "stream_error" (kısmi usage
// ile faturalı sayılır), message_stop gelmeden biten akış → fail "eof", zaman aşımı → fail "timeout" (kısmi usage).
// Düşünme token'ı: usage.output_tokens_details.thinking_tokens API'den gelirse "dusunme" olarak döner (yoksa null; tahmin yazılmaz).
// Düşünme çıktı fiyatıyla output_tokens içinde faturalanır; dusunme ayrı bir maliyet değil, output_tokens'ın alt kümesidir.
const AKIS_TOPLAM = 240000;
const AKIS_BOSTA = 60000;
const say0 = v => (typeof v === "number" && v > 0 ? v : 0);

// SSE durum makinesi (saf; testte kayıtlı olay biçimleriyle beslenir). besle(olay, veri) her olayı işler.
export function sseDurum() {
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
      else if (x.type === "text_delta") d.metinEkle(v.index, x.text);
    }
    else if (tur === "message_delta") { if (v?.delta?.stop_reason) d.stop = v.delta.stop_reason; if (v?.delta?.stop_details) d.stopDetay = v.delta.stop_details; birlestir(v?.usage); }
    else if (tur === "message_stop") d.bitti = true;
    else if (tur === "error") d.hata = String(v?.error?.type || "error").slice(0, 40);
    return tur;
  };
  // vparcpu: hızlı yolun metni bloğa ham (JSON kaçışlı, geçerliliği denetlenmiş) eklenir; ilk çözülmüş eklemede ya da metin()'de tek
  // JSON.parse ile çözülür (sıra korunur). n: çözülünce uzunluk.
  const coz = b => { if (b.ham) { b.text += JSON.parse('"' + b.ham + '"'); b.ham = ""; } };
  d.metinEkle = (i, t) => {
    if (typeof t !== "string" || !Number.isInteger(i) || i < 0) return;
    const b = d.bloklar[i] || (d.bloklar[i] = { type: "text", text: "" });
    coz(b); b.text += t; d.metinKar += t.length;
  };
  d.hamEkle = (i, ham, n) => {
    const b = d.bloklar[i] || (d.bloklar[i] = { type: "text", text: "" });
    b.ham = b.ham ? b.ham + ham : ham; d.metinKar += n;
  };
  d.metin = () => d.bloklar.filter(b => b?.type === "text").map(b => { coz(b); return b.text; }).join("");
  d.dusunme = () => { const t = d.usage?.output_tokens_details?.thinking_tokens; return typeof t === "number" && t >= 0 ? Math.trunc(t) : null; };
  return d;
}

// Tek SSE olayı (ayraçsız blok) → [olay, veri] ya da null (boş blok: olay sayılmaz). Genel yol; sseBol ve akışın hızlı yolu dışındaki olaylar.
function olayCoz(p) {
  let olay = "", veri = "";
  for (const satir of p.split("\n")) {
    if (satir.startsWith("event:")) olay = satir.slice(6).trim();
    else if (satir.startsWith("data:")) veri += (veri ? "\n" : "") + satir.slice(5).replace(/^ /, "");
  }
  if (!olay && !veri) return null;
  let v = null;
  // CPU (ücretsiz plan 10 ms): düşünme/imza parçaları ve ping JSON.parse edilmez, yalnız uzunluğu sayılır
  if (olay === "ping") v = { type: "ping" };
  else if (olay === "content_block_delta" && (veri.includes('"thinking_delta"') || veri.includes('"signature_delta"')))
    v = { type: "content_block_delta", delta: veri.includes('"thinking_delta"') ? { type: "thinking_delta", kar: veri.length } : { type: "signature_delta" } };
  else { try { v = veri ? JSON.parse(veri) : null; } catch { v = { type: "_bozuk" }; } }
  return [olay, v];
}

// Ham SSE metnini olaylara böler; tamamlanmamış son parça "kalan" olarak döner. \r\n ve \n ayraçlarının ikisi de geçerli.
export function sseBol(tampon) {
  const t = tampon.replace(/\r\n/g, "\n");
  const parcalar = t.split("\n\n");
  const kalan = parcalar.pop();
  const olaylar = [];
  for (const p of parcalar) { const o = olayCoz(p); if (o) olaylar.push(o); }
  return { olaylar, kalan };
}

// vparcpu: akışın artımlı ayrıştırıcısı. Canlıda (28.12) LLM akışı başına 58–87 ms CPU ölçüldü; eski döngü her ağ parçasında tamponu
// regex + split ile baştan böler, her olayda iki dizgi araması yapar ve her metin parçasını (olayların ≈ %90'ı) nesne olarak JSON.parse
// eder. Burada:
//   - ayraç ("\n\n") yalnız yeni gelen kısımda aranır, yarım olayın parçaları birleştirilmeden bekler (büyük olay küçük parçalarla
//     gelse de tampon yeniden taranmaz); \r yalnız parçada ya da bekleyenin sonunda \r varken normalize edilir (eskisiyle aynı sonuç);
//   - "event: content_block_delta" + tek data satırı + API'nin sabit alan sırası ({"type":…,"index":N,"delta":{"type":"…_delta",…}}) olan
//     olayda tür önekten okunur: düşünme eskisi gibi JSON'suz sayılır (kar = data uzunluğu); metin parçası (text_delta) çözülmez, ham
//     (kaçışlı) hâli bloğa eklenir, metinKar kaçışlar sayılarak bulunur ve blok metni sonda tek JSON.parse ile çözülür. JSON dizgisi
//     olarak geçersiz ya da kaçışsız tırnak taşıyan parça ve biçimi tutmayan her olay eski sırayla (dizgi aramaları, sonra olayCoz: eski
//     satır satır ayrıştırma) işlenir;
//   - boşta zamanlayıcısı parça başına silinip kurulmaz (llmJsonAkis).
// Çıktı eski ayrıştırıcıyla bayt bayt aynı (metin, usage, stop, düşünme, hata/kesilme, ilerle sayaçları): src/llm-akis-cpu.test.mjs.
const CBD = "event: content_block_delta\ndata: ", CBD_N = CBD.length;
// önek denetimi tek regex testiyle (startsWith zincirinden ucuz); index rakamları ve parça başı ayrıca okunur
const ON_N = CBD_N + '{"type":"content_block_delta","index":'.length;
// y (yapışkan): test sonrası lastIndex eşleşmenin sonu; metin dalı '"text":"' (sondan ikinci ':'), düşünme dalı 'thinking_delta"' ile biter
const DELTA_RE = /event: content_block_delta\ndata: \{"type":"content_block_delta","index":\d{1,6},"delta":\{"type":"(?:text_delta","text":"|thinking_delta")/y;
const KONTROL_KAR = /[\u0000-\u001f]/;
const KACIS = new Uint8Array(128);
for (const c of '"\\/bfnrt') KACIS[c.charCodeAt(0)] = 1;
const hex = c => (c >= 48 && c <= 57) || (c >= 65 && c <= 70) || (c >= 97 && c <= 102);
// f: text değerinin tırnaksız JSON gövdesi → çözülünce kaç UTF-16 birimi olur (≥ 0) | < 0: hızlı yol yok, karar genel yolun
// (-1 JSON.parse'ın reddedeceği dizgi, -2 kaçışsız tırnak: dizgi orada biter)
function metinTara(f) {
  let i = f.indexOf("\\"), q = f.indexOf('"'), kisa = 0;
  while (i >= 0) {
    if (q >= 0 && q < i) return -2;
    const c = f.charCodeAt(i + 1);
    if (c === 117) {
      if (!(hex(f.charCodeAt(i + 2)) && hex(f.charCodeAt(i + 3)) && hex(f.charCodeAt(i + 4)) && hex(f.charCodeAt(i + 5)))) return -1;
      kisa += 5; i += 6;
    } else if (c < 128 && KACIS[c]) { kisa += 1; i += 2; }
    else return -1;
    if (q >= 0 && q < i) q = f.indexOf('"', i);
    i = f.indexOf("\\", i);
  }
  if (q >= 0) return -2;
  if (KONTROL_KAR.test(f)) return -1;
  return f.length - kisa;
}
// p: tek olay bloğu → besle'nin döndürdüğü tür | null (boş blok)
function olayIsle(d, p) {
  const L = p.length;
  DELTA_RE.lastIndex = 0;
  if (DELTA_RE.test(p)) {
    const son = DELTA_RE.lastIndex;
    if (p.charCodeAt(son - 2) !== 58) {
      // düşünme: önek '"thinking_delta"' içerir (eskisinin ilk araması); tek satırsa kar = data uzunluğu
      if (p.indexOf("\n", son) < 0) { d.dusunmeKar += L - CBD_N; return "content_block_delta"; }
    } else if (p.charCodeAt(L - 1) === 125 && p.charCodeAt(L - 2) === 125 && p.charCodeAt(L - 3) === 34 && L - 3 >= son
      && !(p.charCodeAt(L - 4) === 97 && p.endsWith('_delta"}}'))) {
      // metin parçası ('"}}' ile biter). Eski sırada önce '"thinking_delta"' / '"signature_delta"' aranırdı: kaçışsız tırnağı olmayan
      // parçada bu dizgiler ancak parça "_delta" ile bitiyorsa geçer (kapanış tırnağı tek kaçışsız tırnaktır), o parçalar eski sıraya
      // bırakılır. Ham satır sonu yalnız parçada olabilir (önek sabit): denetim karakteri olarak metinTara onu genel yola bırakır. index'te
      // baştaki 0 (01) geçersiz JSON.
      const e = p.indexOf(",", ON_N);
      if (!(e - ON_N > 1 && p.charCodeAt(ON_N) === 48)) {
        // n < 0 (geçersiz ya da kaçışsız tırnaklı parça; API'de görülmez) eski sıraya düşer: sonuç (çoğu _bozuk) bayt bayt eskisi
        const f = p.slice(son, L - 3), n = metinTara(f);
        if (n >= 0) { d.hamEkle(+p.slice(ON_N, e), f, n); return "content_block_delta"; }
      }
    }
  }
  if (p.startsWith(CBD) && p.indexOf("\n", CBD_N) < 0) {
    if (p.includes('"thinking_delta"', CBD_N)) { d.dusunmeKar += L - CBD_N; return "content_block_delta"; }
    if (p.includes('"signature_delta"', CBD_N)) return "content_block_delta";
  }
  const o = olayCoz(p);
  return o ? d.besle(o[0], o[1]) : null;
}
// Artımlı okuyucu: ekle(metin) yeni olayları işler → { n (işlenen olay), hata (error olayında durdu) }. Ayracı henüz gelmemiş olayın
// parçaları dizide bekler (birleştirme yok); ayraç yalnız yeni metinde (ve önceki parça "\n" ile bittiyse sınırda) aranır: büyük olay
// (ör. 25 KB'lık web_search_tool_result) küçük parçalarla gelse de iş doğrusal. Bölme eskisinin split("\n\n") sırasıyla aynı.
export function sseOkuyucu(d) {
  let parca = [], sonNl = false, sonCr = false;
  return {
    ekle(s) {
      let n = 0, i = 0;
      if (!s) return { n, hata: false };
      // \r\n: eskisi her parçada bütün tamponu normalize ederdi; bekleyen kısım zaten normalize, \r ile biterse yeni "\n" onunla eşleşir
      if (sonCr || s.includes("\r")) { s = (parca.join("") + s).replace(/\r\n/g, "\n"); parca = []; sonNl = false; }
      let tur;
      if (sonNl && s.charCodeAt(0) === 10) {
        const p = parca.join("");
        parca = []; i = 1;
        if ((tur = olayIsle(d, p.slice(0, -1))) !== null && (n++, tur === "error")) return { n, hata: true };
      }
      for (let j = s.indexOf("\n\n", i); j >= 0; j = s.indexOf("\n\n", i)) {
        let p = s.slice(i, j);
        if (parca.length) { parca.push(p); p = parca.join(""); parca = []; }
        i = j + 2;
        if ((tur = olayIsle(d, p)) !== null && (n++, tur === "error")) return { n, hata: true };
      }
      if (i < s.length) {
        parca.push(i ? s.slice(i) : s);
        const c = s.charCodeAt(s.length - 1);
        sonNl = c === 10; sonCr = c === 13;
      } else if (!parca.length) sonNl = sonCr = false;
      return { n, hata: false };
    },
  };
}

// ilerle(d): olay içeren her parçadan sonra çağrılır (ping dahil; d.metinKar, d.dusunmeKar); seyreltme çağıranda. Hata fırlatırsa yutulur.
export async function llmJsonAkis(env, f, { system, user, schema, maxTokens, model: secilen, effort, toplam, bosta, ilerle }) {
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
  // vparcpu: boşta zamanlayıcısı her parçada silinip kurulmaz (parça başına iki zamanlayıcı çağrısı); son olay zamanı tutulur, zamanlayıcı
  // dolunca sessizlik B'ye ulaşmadıysa kalan süreyle yeniden kurulur. Kesilme anı eskisiyle aynı: son parça + B.
  let son = t0, tBos;
  const bosKur = ms => { tBos = setTimeout(() => { const g = Date.now() - son; if (g >= B) kes("idle"); else bosKur(B - g); }, ms); };
  bosKur(B);
  const canli = () => { son = Date.now(); };
  const bitir = () => { clearTimeout(tToplam); clearTimeout(tBos); };
  const d = sseDurum();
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
  const oku = sseOkuyucu(d);
  try {
    for (;;) {
      const { done, value } = await okur.read();
      if (done) break;
      canli();
      const { n } = oku.ekle(dec.decode(value, { stream: true }));
      if (d.hata || d.bitti) break;
      if (ilerle && n) { try { ilerle(d); } catch {} }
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

// Yalnız yerel geliştirme: GEN_PROVIDER=fake, DEV_ORIGINS de tanımlıysa (canlıda DEV_ORIGINS yok).
// A8 blog/video: sahte taslak gerçek yanıt gibi parse'tan geçer (sözleşmeye uyduğu denetlenir).
function fakeStudio(spec) {
  if (spec === SPECS.blog) return {
    angle: "blog", title: "ÖRNEK blog başlığı", meta: "Bu açıklama sahte sağlayıcıdan geldi; gerçek model çağrılmadı. Arayüzü ve kaydı denemek için yeterince uzun bir örnek cümle.",
    text: "ÖRNEK giriş paragrafı. Bu metin sahte sağlayıcıdan geldi; gerçek model çağrılmadı.\n\n## Birinci bölüm\n\nBölüm paragrafı.\n\n### Alt başlık\n\n- Birinci madde\n- İkinci madde\n\n## Sonuç\n\nKapanış paragrafı.",
  };
  const n = spec.count[0], L = spec.length, video = spec.kind === "video";
  const secs = i => (video ? Math.floor(L / n) + (i >= n - (L % n) ? 1 : 0) : 0);
  return {
    angle: spec.kind, title: `ÖRNEK ${video ? "video" : "carousel"} taslağı`,
    q: "office desk laptop",
    scenes: Array.from({ length: n }, (_, i) => ({ text: i === 0 ? "ÖRNEK kanca" : i === n - 1 ? "ÖRNEK çağrı" : `ÖRNEK sahne ${i + 1}`, sub: i === 0 ? "" : "Sahte sağlayıcıdan geldi.", secs: secs(i), q: ["hands typing on keyboard", "team meeting whiteboard", "city skyline at night", "coffee cup on desk"][i % 4], ...(spec.varlik && i === 0 && { varlik_id: 1 }) })),
    caption: "ÖRNEK açıklama. Bu metin sahte sağlayıcıdan geldi; gerçek model çağrılmadı.\n\n#örnek #taslak #deneme",
  };
}

const fake = {
  async generate({ count, angle, spec = SPECS.li }) {
    await sleep(600);
    if (spec === SPECS.blog || spec.scenes) {
      const data = { stop_reason: "end_turn", model: "fake", usage: { input_tokens: 0, output_tokens: 0 }, content: [{ type: "text", text: JSON.stringify({ drafts: [fakeStudio(spec)] }) }] };
      return parse(data, count, angle, spec);
    }
    const a = count === 3 ? spec.angles : [angle || spec.angles[0]];
    const one = x => spec.fields.includes("say")
      ? { angle: x, text: `ÖRNEK kanca (${x})`, say: "Bu kanca sahte sağlayıcıdan geldi; gerçek model çağrılmadı." }
      : { angle: x, text: `ÖRNEK taslak (${x}).\n\nBu metin sahte sağlayıcıdan geldi; gerçek model çağrılmadı.` };
    return { drafts: a.map(one), usage: { input_tokens: 0, output_tokens: 0 }, stop: "end_turn", model: "fake" };
  },
};

export function makeLlm(env, f = fetch) {
  if (env?.GEN_PROVIDER === "fake" && env?.DEV_ORIGINS) return fake;
  return { generate: opts => call(env, f, opts) };
}
