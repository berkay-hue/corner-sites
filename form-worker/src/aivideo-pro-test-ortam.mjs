// AI Video Pro testleri için ortak düzenek (F19-5..7). Test dosyası değildir (*.test.mjs değil): aivideo-pro-is/-sayfa testleri içe aktarır.
// D1 yerine node:sqlite, cloudflare:* modülleri saplanır, gerçek ağ yasak; kayıtlı biçimli SSE (Opus/Sonnet 5.5) ile sahte fetch.
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { createHash } from "node:crypto";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };

export const { generate } = await import("./generate.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const M = n => read(`../migrations/${n}.sql`);
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0025_user_disable"].map(M);

export function d1(db) {
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })), success: true }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; },
  });
  const batch = async list => {
    db.exec("BEGIN");
    try {
      const out = list.map(s => {
        const p = db.prepare(s.sql);
        if (p.columns().length) return { results: p.all(...s.args).map(r => ({ ...r })), success: true, meta: {} };
        const i = p.run(...s.args);
        return { results: [], success: true, meta: { changes: Number(i.changes) } };
      });
      db.exec("COMMIT");
      return out;
    } catch (e) { db.exec("ROLLBACK"); throw e; }
  };
  return { prepare: sql => stmt(sql), batch };
}

export const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co";
export const sha = t => createHash("sha256").update(t).digest("hex");
export const tok = ch => ch.repeat(43);
export const IP = "203.0.113.7";

// Kullanıcılar: A=1 basic, B=2 basic + admin, P=3 pro. is: 0047+0048 (iş tabloları) uygulanır mı
export function freshDb({ is = true, arka = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of BASE) db.exec(m);
  db.exec(M("0036_llm_usage"));
  db.exec(M("0045_llm_usage_dusunme"));
  db.exec(M("0046_aivideo_pro_rezerv"));
  if (is) { db.exec(M("0047_aivideo_pro_is")); db.exec(M("0048_aivideo_pro_geri")); if (arka) db.exec(M("0059_avpro_arka")); }
  const u = (ch, plan) => {
    const id = Number(db.prepare("INSERT INTO users (site, email, name, role, pass, plan, plan_limits, created_at) VALUES (?, ?, 'Ad', 'brand', 'x', ?, NULL, datetime('now'))")
      .run(SMC, `${ch.toLowerCase()}@ornek.test`, plan).lastInsertRowid);
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(sha(tok(ch)), id);
    return id;
  };
  u("A", "basic"); u("B", "basic"); u("P", "pro");
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (2, 'admin')").run();
  return db;
}

// ---- kayıtlı biçimli SSE (düşünme gösterimi kapalı: yalnız ping + metin) ----
export const olay = (ad, veri) => `event: ${ad}\ndata: ${JSON.stringify(veri)}\n\n`;
export const BASLA = (model = "claude-opus-5-5") => olay("message_start", { type: "message_start", message: { id: "msg_01Pro", type: "message", role: "assistant", model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 900, cache_creation_input_tokens: 0, cache_read_input_tokens: 5200, output_tokens: 1 } } });
export const PING = "event: ping\ndata: {\"type\": \"ping\"}\n\n";
export const MET_BAS = olay("content_block_start", { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } });
export const MET = t => olay("content_block_delta", { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: t } });
export const DUR = olay("content_block_stop", { type: "content_block_stop", index: 0 });
export const SON = olay("message_delta", { type: "message_delta", delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 6200, output_tokens_details: { thinking_tokens: 4300 } } });
export const BITTI = olay("message_stop", { type: "message_stop" });
// Opus: 900×4 + 6200×20 + 5200×0,2 = 128640 µUSD; Sonnet: 900×2 + 6200×10 + 5200×0,1 = 64320 µUSD
export const OPUS_MUSD = 128640, SONNET_MUSD = 64320;
export const RED = (model = "claude-opus-5-5") => [BASLA(model), MET_BAS, DUR,
  olay("message_delta", { type: "message_delta", delta: { stop_reason: "refusal", stop_sequence: null }, usage: { output_tokens: 40 } }), BITTI];

export const PALET = { zemin: "#fff7e6", metin: "#1a1a1a", vurgu: "#ffb71b", ikincil: "#3a6ea5" };
export function ikili() {
  const sec = ["k1", "k2", "k3", "k4"];
  return {
    sema: "pro1", bicim: "ikili_sec", dil: "tr", baslik: "1–4 arası bir kutu seç", sure_ms: 30000, tohum: 999, palet: { ...PALET },
    karakterler: [],
    secenekler: sec.map((id, i) => ({ id, etiket: `Kutu ${i + 1}`, karakter: "" })),
    sahneler: [
      { id: "kapak", duzen: "kapak", sure_ms: 3000, metinler: [{ rol: "baslik", metin: "1–4 arası bir kutu seç, yorumlara yaz" }, ...sec.map((_, i) => ({ rol: "secenek", metin: String(i + 1) }))], karakterler: [], secenekler: [...sec], yonerge: "Dört kutu 2×2 ızgarada.", seslendirme: "" },
      ...sec.map((id, i) => ({ id: `cevap_${i + 1}`, duzen: "cevap", sure_ms: 5000, metinler: [{ rol: "baslik", metin: `Kutu ${i + 1}` }, { rol: "cevap", metin: `Bu hafta ${i + 1}. taktiği dene: müşteri yorumlarını öne çıkar.` }], karakterler: [], secenekler: [id], yonerge: "Kutu açılır.", seslendirme: "" })),
      { id: "kapanis", duzen: "kapanis", sure_ms: 7000, metinler: [{ rol: "cta", metin: "Hangisini seçtin? Yorumlara yaz, kaydet." }], karakterler: [], secenekler: [], yonerge: "", seslendirme: "" },
    ],
    kapanis: "Takip et, yarın yeni kutular.", aciklama: "Bir kutu seç ve yorumlara yaz.\n#pazarlama #b2b", etiketler: ["pazarlama", "b2b"],
  };
}
export const SAHNE_IDLER = ["kapak", "cevap_1", "cevap_2", "cevap_3", "cevap_4", "kapanis"];
export const akis = (obj = ikili(), model = "claude-opus-5-5") => {
  const s = JSON.stringify(obj);
  return [BASLA(model), PING, MET_BAS, MET(s.slice(0, 50)), PING, MET(s.slice(50)), DUR, SON, BITTI];
};
// Geçerli sahne kodu (denetle'den geçer)
export const { sahteKod: KOD } = await import("./aivideo-sahne-istem.js");
export const sahneAkis = (kod = KOD) => akis({ kod, teknik: "pro", aciklama: "halka" }, "claude-sonnet-5-5");

// yanitlar: her çağrı için sıradaki öğe — SSE parça dizisi ya da { status, govde }. Bitince "beklenmeyen fetch".
export function sahteFetch(...yanitlar) {
  const istekler = [];
  const f = async (u, i) => {
    istekler.push({ u, body: JSON.parse(i.body) });
    const y = yanitlar.shift();
    if (!y) throw new Error("beklenmeyen fetch");
    if (!Array.isArray(y)) return new Response(JSON.stringify(y.govde || { type: "error", error: { type: "x", message: "m" } }), { status: y.status });
    const enc = new TextEncoder();
    let k = 0;
    const rs = new ReadableStream({ pull(ctrl) { if (k < y.length) ctrl.enqueue(enc.encode(y[k++])); else ctrl.close(); } });
    return new Response(rs, { status: 200, headers: { "content-type": "text/event-stream" } });
  };
  return { istekler, f };
}
export const HATA_YOK = async () => { throw new Error("beklenmeyen fetch"); };

export const F18 = pro => JSON.stringify({ pro });
const ENV = db => ({ DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "s", TURNSTILE_SECRET: "t", GEN_MODEL: "claude-sonnet-5-5",
  GEN_PER_DAY: "3", GEN_IP_PER_DAY: "10", GEN_DAILY_CAP: "300", AIVIDEO_ENABLED: "1", AIVIDEO_F18: F18({ acik: "" }) });

async function gonder(db, req, env, f, ham) {
  const e = { ...ENV(db), ...env };
  const pending = [], ctx = { waitUntil: p => pending.push(p) };
  const res = await generate(req, new URL(req.url), e, APP, ctx, { fetch: f });
  const metin = await res.text();
  await Promise.all(pending.splice(0));
  if (ham) return { status: res.status, type: res.headers.get("content-type"), metin };
  return { status: res.status, body: JSON.parse(metin) };
}

export async function call(db, body, { who = "B", env = {}, f = HATA_YOK, path = "/gen/aivideo/pro/is", ham = false } = {}) {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  const headers = { "content-type": "application/json", "cf-connecting-ip": IP, "content-length": String(Buffer.byteLength(text)) };
  if (who) headers.authorization = `Bearer ${tok(who)}`;
  return gonder(db, new Request(`https://forms.test${path}`, { method: "POST", headers, body: text }), env, f, ham);
}

// Ham ikili gövde (temas sayfası PNG): /gen/aivideo/pro/sayfa?is=&tur=&imza=[&akis=1]
export async function callHam(db, bayt, q, { who = "B", env = {}, f = HATA_YOK, ham = false, cl } = {}) {
  const headers = { "content-type": "image/png", "cf-connecting-ip": IP, "content-length": String(cl ?? bayt.length) };
  if (who) headers.authorization = `Bearer ${tok(who)}`;
  const qs = new URLSearchParams(q).toString();
  return gonder(db, new Request(`https://forms.test/gen/aivideo/pro/sayfa?${qs}`, { method: "POST", headers, body: bayt }), env, f, ham);
}

// Örnek "PNG": 8 baytlık imza + rastgele olmayan dolgu (çözülmez; yalnız imza ve özet önemli)
export function png(n = 4096, tohum = 1) {
  const u = new Uint8Array(n);
  u.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (let i = 8; i < n; i++) u[i] = (i * 31 + tohum * 17) & 0xff;
  return u;
}
export const ozet = u8 => createHash("sha256").update(u8).digest("hex");

// İşi doğrudan yazar (yönetmen çağrısı olmadan). → is_id
let sayac = 0;
export function isEkle(db, { kullanici = 2, durum = "sahne", tur_no = 0, usd = 0, proje = ikili(), kodlar = null, deneme_hak = 0, kaynak_is = null, son_hash = null } = {}) {
  const isId = (++sayac).toString(16).padStart(32, "a");
  db.prepare(`INSERT INTO aivideo_pro_is (is_id, kullanici, durum, tur_no, usd, son_hash, olusturma, girdi, tohum, proje, deneme_hak, kaynak_is)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 7, ?, ?, ?)`)
    .run(isId, kullanici, durum, tur_no, usd, son_hash, Date.now(), JSON.stringify({ istem: "1–4 arası bir kutu seç: pazarlama taktiği", bicim: "oto", dil: "tr", sure_sn: 30 }),
      JSON.stringify(proje), deneme_hak, kaynak_is);
  if (kodlar) for (const [sahne, kod] of Object.entries(kodlar)) {
    db.prepare("INSERT INTO aivideo_pro_sahne (is_id, sahne, kod, deneme, yedek, guncelleme) VALUES (?, ?, ?, 1, ?, ?)")
      .run(isId, sahne, kod, kod === null ? 1 : 0, Date.now());
  }
  return isId;
}
export const isOku = (db, isId) => ({ ...db.prepare("SELECT * FROM aivideo_pro_is WHERE is_id = ?").get(isId) });
export const kullanim = (db, ozellik) => db.prepare("SELECT * FROM llm_usage WHERE feature = ?").all(ozellik).map(r => ({ ...r }));
export const hepsiKod = (kod = KOD) => Object.fromEntries(SAHNE_IDLER.map(id => [id, kod]));

// vpux36: sahte R2 (VARLIK) — put/get/delete/list; SSE-C anahtarı tutmayan okuma R2 gibi hata atar; uploaded saat verilebilir (t()).
// ops: çağrı kaydı. VARLIK_ANAHTAR: 64 hex ana sır (varlik-depo.js sifreHazir)
export const VARLIK_ANAHTAR = "ab".repeat(32);
export function r2Sahte({ t = () => Date.now() } = {}) {
  const m = new Map(), ops = [];
  return {
    m, ops,
    put: async (key, body, o = {}) => { ops.push(["put", key]); m.set(key, { bayt: new Uint8Array(body), o, uploaded: new Date(t()) }); return { key }; },
    get: async (key, o = {}) => {
      ops.push(["get", key]);
      const x = m.get(key);
      if (!x) return null;
      if ((x.o.ssecKey || null) !== (o.ssecKey || null)) throw new Error("get: SSE-C anahtarı tutmuyor");
      return { key, customMetadata: x.o.customMetadata, arrayBuffer: async () => x.bayt.slice().buffer };
    },
    delete: async keys => { for (const k of [].concat(keys)) { ops.push(["delete", k]); m.delete(k); } },
    list: async ({ prefix = "", limit = 1000, cursor } = {}) => {
      ops.push(["list", prefix]);
      // imleç anahtar tabanlı (R2 gibi: araya silme girse de sonraki sayfa atlamaz)
      const l = [...m.keys()].filter(k => k.startsWith(prefix) && (!cursor || k > cursor)).sort();
      const s = l.slice(0, limit);
      return { objects: s.map(key => ({ key, uploaded: m.get(key).uploaded })), truncated: l.length > limit, ...(l.length > limit && { cursor: s.at(-1) }) };
    },
  };
}
