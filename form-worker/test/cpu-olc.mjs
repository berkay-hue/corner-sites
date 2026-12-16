// CPU ölçümü (F11b §6): paketli worker'ı (wrangler deploy --dry-run --outdir <dir>) yerelde koşar, /gen/aivideo yollarının
// istek başına CPU süresini (ms) p50/p99 verir. Ücretli çağrı yok: GEN_PROVIDER "fake" + DEV_ORIGINS (sahteMi), fetch sahte
// (Turnstile {success:true}, öbür her istek hata). D1 yerine node:sqlite; D1 süresi (Workers'ta uzak G/Ç) CPU'dan düşülür.
// Kullanım:
//   (cd form-worker && npx wrangler deploy --dry-run --outdir /private/tmp/claude-501/f11b-dry)
//   node form-worker/test/cpu-olc.mjs --cpu --paket /private/tmp/claude-501/f11b-dry --yollar plan,sahne,sahne_sonuc --n 200
//   node form-worker/test/cpu-olc.mjs --cpu --paket <dir> --yollar plan,sahne,sahne_sonuc --kip yaratici --sure 60 --n 200   (F11c §7)
// --kip yaratici: plan yolu da yaratıcı kipte ölçülür (tüm sahneler özel); --sure: plan/sahne kurulumunun video süresi (varsayılan 30).
// Yollar: plan (standart), sahne, sahne_sonuc, gelistir, benzer, begen, begeniler. Uygulanmamış yol (404/501 ya da 400 field "mod") "uygulanmadı" yazılır.
import { readFileSync, existsSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async url => {
  if (String(url).startsWith("https://challenges.cloudflare.com/")) return Response.json({ success: true });
  throw new Error("gerçek ağ çağrısı yasak: " + url);
};

const arg = (ad, vars) => { const i = process.argv.indexOf("--" + ad); return i < 0 ? vars : process.argv[i + 1]; };
const PAKET = arg("paket", "/private/tmp/claude-501/f11b-dry");
const YOLLAR = arg("yollar", "plan,sahne,sahne_sonuc").split(",").filter(Boolean);
const N = Number(arg("n", "200"));
const ISINMA = Number(arg("isinma", "20"));
const KIP = arg("kip", "standart");
const SURE = Number(arg("sure", "30"));
if (!["standart", "yaratici"].includes(KIP) || ![15, 30, 45, 60].includes(SURE)) { console.error("--kip standart|yaratici, --sure 15|30|45|60"); process.exit(2); }
const giris = ["index.js", "worker.js"].map(f => `${PAKET}/${f}`).find(existsSync);
if (!giris) { console.error(`paket yok: ${PAKET} (önce wrangler deploy --dry-run --outdir)`); process.exit(2); }
const W = (await import(pathToFileURL(giris).href)).default;

const kok = new URL("../", import.meta.url);
const oku = p => readFileSync(new URL(p, kok), "utf8");
const GOC = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0025_user_disable",
  "0036_llm_usage", "0037_aivideo_sonuc", "0039_aivideo_sahne", "0040_aivideo_turev"]
  .filter(n => existsSync(new URL(`migrations/${n}.sql`, kok))).map(n => oku(`migrations/${n}.sql`));
const SEMA = oku("schema.sql");

const cpu = () => { const u = process.threadCpuUsage(); return (u.user + u.system) / 1000; };  // ms
let dbMs = 0;  // D1 sahtesinde geçen CPU (düşülür)
const olc = f => { const t = cpu(); try { return f(); } finally { dbMs += cpu() - t; } };
function d1(db) {
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    all: async () => olc(() => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })), success: true })),
    first: async () => olc(() => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; }),
    run: async () => olc(() => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; }),
    raw: async () => olc(() => db.prepare(sql).all(...args).map(r => Object.values(r))),
  });
  const batch = async list => olc(() => {
    db.exec("BEGIN");
    try {
      const out = list.map(s => {
        const p = db.prepare(s.sql);
        if (p.columns().length) return { results: p.all(...s.args).map(r => ({ ...r })), success: true, meta: {} };
        const i = p.run(...s.args);
        return { results: [], success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } };
      });
      db.exec("COMMIT");
      return out;
    } catch (e) { db.exec("ROLLBACK"); throw e; }
  });
  return { prepare: sql => stmt(sql), batch, exec: async s => olc(() => db.exec(s)) };
}

const APP = "https://app.socialmediacorner.co", SITE = "app.socialmediacorner.co";
const TOK = "E".repeat(43);
function tazeDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(SEMA);
  for (const m of GOC) db.exec(m);
  const id = Number(db.prepare("INSERT INTO users (site, email, name, role, pass, plan, plan_limits, created_at) VALUES (?, 'e@ornek.test', 'Ad', 'brand', 'x', 'enterprise', ?, datetime('now', '-30 days'))")
    .run(SITE, '{"linkedin_blog":5,"video_gorsel":30}').lastInsertRowid);
  db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(createHash("sha256").update(TOK).digest("hex"), id);
  return db;
}
const ortam = db => ({
  DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "s", TURNSTILE_SECRET: "t",
  GEN_MODEL: "claude-sonnet-5-5", GEN_PER_DAY: "3", GEN_IP_PER_DAY: "1000", GEN_DAILY_CAP: "100000",
  AIVIDEO_ENABLED: "1", AIVIDEO_YARATICI: "1", GEN_PROVIDER: "fake", DEV_ORIGINS: "http://localhost:8787", ALLOWED_HOSTS: "socialmediacorner.co,app.socialmediacorner.co",
});

async function istek(env, body) {
  const text = JSON.stringify(body);
  const req = new Request("https://forms.test/gen/aivideo", { method: "POST", body: text, headers: {
    "content-type": "application/json", origin: APP, authorization: `Bearer ${TOK}`, "cf-connecting-ip": "203.0.113.7", "content-length": String(Buffer.byteLength(text)) } });
  const bekleyen = [];
  dbMs = 0;
  const t = cpu();
  const res = await W.fetch(req, env, { waitUntil: p => bekleyen.push(p), passThroughOnException() {} });
  const out = await res.text();
  await Promise.all(bekleyen);
  const ms = cpu() - t - dbMs;
  let j = null; try { j = JSON.parse(out); } catch {}
  return { status: res.status, body: j, ms };
}

let pN = 0;
const proje = () => `cpu-proje-${String(++pN).padStart(6, "0")}`;
const planBody = (o = {}) => ({ mod: "plan", proje_id: proje(), konu: "Haftalık raporlama özelliği tek ekranda", sure: SURE, ts: "tok", ...(KIP === "yaratici" ? { kip: "yaratici" } : {}), ...o });

// Bir tur: yolların her biri taze veritabanında bir kez ölçülür (kurulum ölçülmez)
async function tur(yol) {
  const db = tazeDb(), env = ortam(db);
  if (yol === "plan") return istek(env, planBody());
  if (yol === "sahne" || yol === "sahne_sonuc") {
    const p = await istek(env, planBody({ kip: "yaratici" }));
    if (p.status !== 200) return { status: p.status, body: p.body, ms: 0, kurulum: true };
    const sahne_i = p.body.ozel?.[0]?.sahne_i;
    const s = await istek(env, { mod: "sahne", proje_id: p.body.proje_id ?? db.prepare("SELECT proje_id FROM aivideo_yaratici").get().proje_id, sahne_i });
    if (yol === "sahne") return s;
    if (s.status !== 200 || !s.body?.kod_id) return { status: s.status, body: s.body, ms: 0, kurulum: true };
    return istek(env, { mod: "sahne_sonuc", kod_id: s.body.kod_id, ok: true });
  }
  if (yol === "gelistir" || yol === "benzer") {
    const p = await istek(env, planBody({ kip: "yaratici" }));
    if (p.status !== 200) return { status: p.status, body: p.body, ms: 0, kurulum: true };
    const ebeveyn = db.prepare("SELECT proje_id FROM aivideo_yaratici").get()?.proje_id;
    if (yol === "gelistir") {  // gövde aivideo-turev.js gelistirGirdi biçiminde: 2 sahne (biri özel → yenile, biri çevir), film özeti plan yanıtından
      const f = p.body.film, S = f.sahneler;
      const sec = [1, 2].filter(i => S[i] && S[i].tur !== "kapanis");
      const film_ozet = { baslik: f.baslik, bpm: f.bpm, sure: SURE, dil: f.dil, palet: f.palet, tarz: f.tarz, sahne_sayisi: S.length };
      return istek(env, { mod: "gelistir", ebeveyn_id: ebeveyn, sahneler: sec, istek: "Daha hızlı ve daha zengin olsun", film_ozet,
        secili: sec.map(i => ({ i, sahne: S[i] })), ts: "tok" });
    }
    // benzer beğeni şartı: önce ♥ (imza kartı aivideo_gorsel.gorsel_dil ile aynı)
    const gd = db.prepare("SELECT gorsel_dil FROM aivideo_gorsel WHERE proje_id = ?").get(ebeveyn)?.gorsel_dil;
    const b = await istek(env, { mod: "begen", proje_id: ebeveyn, begen: true, imza: `kdr|cf|ko|orta|soru|cta|-|g:${gd}`, tarz: "kinetik", baslik: "Rapor" });
    if (b.status !== 200) return { status: b.status, body: b.body, ms: 0, kurulum: true };
    return istek(env, { mod: "benzer", ebeveyn_id: ebeveyn, konu: "Aylık müşteri bülteni tek tıkla", sure: SURE, ts: "tok" });
  }
  if (yol === "begen" || yol === "begeniler") {
    await istek(env, planBody({ kip: "yaratici" }));
    const ebeveyn = db.prepare("SELECT proje_id FROM aivideo_yaratici").get()?.proje_id;
    return istek(env, yol === "begen" ? { mod: "begen", proje_id: ebeveyn, begen: true } : { mod: "begeniler" });
  }
  throw new Error("bilinmeyen yol " + yol);
}

const yuzde = (a, q) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.ceil(q * s.length) - 1)]; };
const sonuc = {};
for (const yol of YOLLAR) {
  const ilk = await tur(yol);
  if (ilk.status === 404 || ilk.status === 501 || (ilk.status === 400 && ilk.body?.field === "mod")) { sonuc[yol] = { durum: "uygulanmadı", status: ilk.status }; continue; }
  if (ilk.status !== 200) { sonuc[yol] = { durum: "hata", status: ilk.status, body: ilk.body }; continue; }
  for (let i = 0; i < ISINMA; i++) await tur(yol);
  const ms = [];
  for (let i = 0; i < N; i++) {
    const r = await tur(yol);
    if (r.status !== 200) { sonuc[yol] = { durum: "hata", status: r.status, body: r.body, tur: i }; break; }
    ms.push(r.ms);
  }
  if (!sonuc[yol]) sonuc[yol] = { n: ms.length, p50: +yuzde(ms, 0.5).toFixed(2), p99: +yuzde(ms, 0.99).toFixed(2), max: +Math.max(...ms).toFixed(2) };
}
for (const [yol, s] of Object.entries(sonuc)) console.log(yol.padEnd(12), s.durum ? `${s.durum} (${s.status})${s.body ? " " + JSON.stringify(s.body).slice(0, 200) : ""}` : `p50 ${s.p50} ms  p99 ${s.p99} ms  max ${s.max} ms  (n=${s.n})`);
if (process.argv.includes("--json")) console.log(JSON.stringify(sonuc));
