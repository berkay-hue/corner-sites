// node --test src/aivideo-puan.test.mjs — F13-1 AI Video puanlama (src/aivideo-puan.js puan, puanlar; platform.js GET /app/admin/puan):
// doğrulama, sahiplik, sahne yıldız kısıtı, silme, upsert, günlük sınır + yönetim muafiyeti, göç öncesi 503, not temizliği,
// etiket/hedef uyumu, sürüm, yönetim özeti, istemci kopyası eşliği, hesap silme ve export.
// D1 yerine node:sqlite; gerçek ağ yok (puan LLM, Turnstile ve kredi kullanmaz).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { registerHooks, createRequire } from "node:module";
import { createHash, pbkdf2Sync } from "node:crypto";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };

const AVM = await import("./aivideo.js");
const { AV } = AVM;
const { generate } = await import("./generate.js");
const { platform } = await import("./platform.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const M0036 = read("../migrations/0036_llm_usage.sql");
const M0037 = read("../migrations/0037_aivideo_sonuc.sql");
const M0039 = read("../migrations/0039_aivideo_sahne.sql");
const M0040 = read("../migrations/0040_aivideo_turev.sql");
const M0041 = read("../migrations/0041_aivideo_puan.sql");
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0025_user_disable"].map(n => read(`../migrations/${n}.sql`));

function d1(db, c = { n: 0 }) {
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    all: async () => { c.n++; return { results: db.prepare(sql).all(...args).map(r => ({ ...r })), success: true }; },
    first: async () => { c.n++; const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { c.n++; const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; },
    raw: () => ({ sql, args }),
  });
  const batch = async list => {
    c.n += list.length;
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

const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co";
const sha = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);

// Kullanıcılar: A=1 basic, B=2 basic + admin, E=3 enterprise (vg 30), D=4 demo (deneme sürüyor), T=5 demo (deneme bitti), P=6 pro
function freshDb({ llm = true, av = true, yar = true, turev = true, puan = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of BASE) db.exec(m);
  if (llm) db.exec(M0036);
  else for (const t of ["llm_usage", "llm_price", "llm_ayar", "llm_ayar_log"]) db.exec(`DROP TABLE IF EXISTS ${t}`);
  if (av) db.exec(M0037);
  else for (const t of ["aivideo_sonuc", "aivideo_proje"]) db.exec(`DROP TABLE IF EXISTS ${t}`);
  if (yar) db.exec(M0039);  // F11 yaratıcı kip tabloları (0039); yar:false = göç öncesi
  if (yar && turev) db.exec(M0040);  // F11b türev + beğeni tabloları (0040); turev:false = göç öncesi
  if (yar && turev && puan) db.exec(M0041);  // F13-1 puan tablosu (0041); puan:false = göç öncesi
  const u = (ch, plan, lim = null, created = "datetime('now')") => {
    const id = Number(db.prepare(`INSERT INTO users (site, email, name, role, pass, plan, plan_limits, created_at) VALUES (?, ?, 'Ad', 'brand', 'x', ?, ?, ${created})`)
      .run(SMC, `${ch.toLowerCase()}@ornek.test`, plan, lim).lastInsertRowid);
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(sha(tok(ch)), id);
    return id;
  };
  u("A", "basic"); u("B", "basic"); u("E", "enterprise", '{"linkedin_blog":5,"video_gorsel":30}'); u("D", "demo");
  u("T", "demo", null, "datetime('now', '-20 days')"); u("P", "pro");
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (2, 'admin')").run();
  return db;
}
const one = (db, sql, ...a) => db.prepare(sql).get(...a);
const n = (db, sql, ...a) => Number(one(db, sql, ...a)?.n ?? 0);

const USAGE = { input_tokens: 900, output_tokens: 1500, cache_read_input_tokens: 2400, cache_creation_input_tokens: 0 };
const llmOk = (obj, extra = {}) => ({ status: 200, body: { id: "msg_av", model: "claude-sonnet-5-5-20261201", stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(obj) }], usage: USAGE, ...extra } });
const BUSY = { status: 529, body: { type: "error", error: { type: "overloaded_error" } }, headers: { "retry-after": "0" } };

// fetch sahtesi: Turnstile sonucu + LLM yanıt kuyruğu; giden gövdeler kayıtlı
function fakeFetch(q = [], { bot = true } = {}) {
  const f = async (url, init) => {
    if (url.startsWith("https://challenges.cloudflare.com/")) { f.ts++; return Response.json({ success: bot }); }
    if (url === "https://api.anthropic.com/v1/messages") {
      f.llm++;
      f.bodies.push(JSON.parse(init.body));
      f.signals.push(init.signal);
      const r = q.shift();
      if (!r) throw new Error("LLM kuyruğu boş");
      if (r.icerde) r.icerde();  // eşzamanlılık testi: istek LLM çağrısında, bekle sözü çözülene dek bekletilir
      if (r.bekle) await r.bekle;
      if (r.throw) throw r.throw;
      return new Response(JSON.stringify(r.body), { status: r.status, headers: r.headers || {} });
    }
    throw new Error("beklenmeyen fetch " + url);
  };
  f.llm = 0; f.ts = 0; f.bodies = []; f.signals = [];
  return f;
}

function ortam(db, extra = {}, c = { n: 0 }) {
  return {
    DB: d1(db, c), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "s", TURNSTILE_SECRET: "t",
    GEN_MODEL: "claude-sonnet-5-5", GEN_PER_DAY: "3", GEN_IP_PER_DAY: "10", GEN_DAILY_CAP: "300", AIVIDEO_ENABLED: "1", ...extra,
  };
}

async function call(db, path, body, { who = "A", q = [], bot = true, env = {}, raw = null, c = { n: 0 } } = {}) {
  const e = ortam(db, env, c), f = fakeFetch(q, { bot });
  const pending = [], ctx = { waitUntil: p => pending.push(p) };
  const text = raw ?? JSON.stringify(body);
  const headers = { "content-type": "application/json", "cf-connecting-ip": "203.0.113.7", "content-length": String(Buffer.byteLength(text)) };
  if (who) headers.authorization = `Bearer ${tok(who)}`;
  const req = new Request(`https://forms.test${path}`, { method: "POST", headers, body: text });
  const res = await generate(req, new URL(req.url), e, APP, ctx, { fetch: f });
  await Promise.all(pending.splice(0));
  return { status: res.status, body: await res.json(), f, d1: c.n };
}

let pN = 0;
const proje = () => `puan-proje-${String(++pN).padStart(6, "0")}`;
const { PUAN_ETIKET, PUAN_HEDEF, etiketUyar } = await import("./aivideo-puan-etiket.js");
const { puanGirdi, PUAN_NOT_MAX } = await import("./aivideo-puan.js");
const { YAR_SURUM } = AVM;
const { ISTEM_SURUM, ISTEM_FIKIR_SURUM, GELISTIR_SURUM } = await import("./aivideo-istem.js");
const { SAHNE_YAR_SURUM } = await import("./aivideo-sahne-istem.js");

const gorsel = (db, uid, p, gd = "hy", kip = "yaratici") =>
  db.prepare("INSERT INTO aivideo_gorsel (user_id, proje_id, gorsel_dil, kip, tohum, imza, konu_iz, ebeveyn_id, created_at) VALUES (?, ?, ?, ?, 7, NULL, 'abcd', NULL, ?)")
    .run(uid, p, gd, kip, Date.now());
const kod = (db, uid, p, sahne_i, durum = "cizildi") =>
  Number(db.prepare(`INSERT INTO aivideo_sahne_kod (user_id, proje_id, sahne_i, teknik, kaynak, kutuphane_id, kod, boyut, durum, created_at)
    VALUES (?, ?, ?, 'par', 'llm', NULL, 'y.kod()', 7, ?, ?)`).run(uid, p, sahne_i, durum, Date.now()).lastInsertRowid);
const pu = (db, o, opt = {}) => call(db, "/gen/aivideo", { mod: "puan", ...o }, { who: "A", ...opt });
const pl = (db, p, opt = {}) => call(db, "/gen/aivideo", { mod: "puanlar", proje_id: p }, { who: "A", ...opt });
const satir = (db, uid, p, hedef, sahne_i = -1) =>
  one(db, "SELECT * FROM aivideo_puan WHERE user_id = ? AND proje_id = ? AND hedef = ? AND sahne_i = ?", uid, p, hedef, sahne_i);
const sayac = db => n(db, "SELECT COALESCE(SUM(n), 0) n FROM gen_usage WHERE kind = 'avpu'");
const gecersiz = r => [r.status, r.body.error, r.body.field];

test("puanGirdi doğrulama: alan sırası ve sınırlar (saf, DB yok)", () => {
  const P = "proje-000001", f = b => puanGirdi(b).field ?? null;
  assert.equal(f({ hedef: "film", yildiz: 3 }), "proje_id");
  assert.equal(f({ proje_id: "kısa", hedef: "film", yildiz: 3 }), "proje_id");
  assert.equal(f({ proje_id: P, hedef: "video", yildiz: 3 }), "hedef");
  assert.equal(f({ proje_id: P, yildiz: 3 }), "hedef");
  for (const s of [undefined, -1, 64, 1.5, "2", null]) assert.equal(f({ proje_id: P, hedef: "sahne", sahne_i: s, yildiz: 5 }), "sahne_i", String(s));
  assert.equal(f({ proje_id: P, hedef: "sahne", sahne_i: 63, yildiz: 5 }), null);
  assert.equal(f({ proje_id: P, hedef: "film", sahne_i: 0, yildiz: 3 }), "sahne_i");  // sahne_i yalnız sahnede
  assert.equal(f({ proje_id: P, hedef: "film", sahne_i: null, yildiz: 3 }), null);
  for (const y of [-1, 6, 2.5, "3", null, undefined, true]) assert.equal(f({ proje_id: P, hedef: "film", yildiz: y }), "yildiz", String(y));
  for (const y of [0, 1, 2, 3, 4, 5]) assert.equal(f({ proje_id: P, hedef: "istem", yildiz: y }), null);
  // sahne yalnız 0 / 1 / 5 (beğenmedim / beğendim; 0 siler)
  for (const y of [2, 3, 4]) assert.equal(f({ proje_id: P, hedef: "sahne", sahne_i: 0, yildiz: y }), "yildiz");
  for (const y of [0, 1, 5]) assert.equal(f({ proje_id: P, hedef: "sahne", sahne_i: 0, yildiz: y }), null);
  // etiketler
  const fe = (hedef, etiketler) => f({ proje_id: P, hedef, ...(hedef === "sahne" ? { sahne_i: 1, yildiz: 1 } : { yildiz: 3 }), etiketler });
  assert.equal(fe("film", "renk_guzel"), "etiketler");
  assert.equal(fe("film", ["yok_boyle"]), "etiketler");
  assert.equal(fe("film", [7]), "etiketler");
  assert.equal(fe("film", ["renk_guzel", "hareket_iyi", "metin_net", "sekil_guzel", "fikir_yaratici", "mesaj_guclu", "bos_kare"]), "etiketler");  // 7 > 6
  assert.equal(fe("sahne", ["sure_uyumsuz"]), "etiketler");  // yalnız film
  assert.equal(fe("film", ["sure_uyumsuz"]), null);
  assert.equal(fe("film", ["brif_iyi"]), "etiketler");  // istem etiketi filmde yok
  assert.equal(fe("istem", ["renk_guzel"]), "etiketler");
  assert.equal(fe("istem", ["brif_iyi", "kitle_yanlis"]), null);
  assert.equal(fe("istem", ["__proto__"]), "etiketler");
  assert.deepEqual(puanGirdi({ proje_id: P, hedef: "film", yildiz: 4, etiketler: ["renk_guzel", "renk_guzel", "bos_kare"] }).v.etiketler, ["renk_guzel", "bos_kare"]);
  // not
  assert.equal(f({ proje_id: P, hedef: "film", yildiz: 3, not: 5 }), "not");
  assert.equal(f({ proje_id: P, hedef: "sahne", sahne_i: 0, yildiz: 1, not: "kötü" }), "not");  // sahnede not yok
  assert.equal(puanGirdi({ proje_id: P, hedef: "sahne", sahne_i: 0, yildiz: 1, not: "  \n " }).v.not, null);  // boş not sahnede de olur
  assert.equal(puanGirdi({ proje_id: P, hedef: "film", yildiz: 3, not: "a".repeat(PUAN_NOT_MAX) }).v.not.length, 280);
  assert.equal(f({ proje_id: P, hedef: "film", yildiz: 3, not: "a".repeat(281) }), "not");
  // sınır kod noktası: 280 emoji (560 UTF-16 birimi) geçer, 281 geçmez
  assert.equal([...puanGirdi({ proje_id: P, hedef: "istem", yildiz: 3, not: "😀".repeat(280) }).v.not].length, 280);
  assert.equal(f({ proje_id: P, hedef: "istem", yildiz: 3, not: "😀".repeat(281) }), "not");
  // kontrol karakterleri boşluğa, görünmezler silinir, boşluk sıkışır; temizlik sınırdan önce
  assert.equal(puanGirdi({ proje_id: P, hedef: "film", yildiz: 3, not: " a\u0000b\n\nc​d e‮ " }).v.not, "a b cd e");
  assert.equal(puanGirdi({ proje_id: P, hedef: "film", yildiz: 3, not: "a" + "​".repeat(500) }).v.not, "a");
});

test("puan akışı: yaz → puanlar; aynı hedefe ikinci puan upsert (created_at korunur); 0 siler; sahne kod_id, sürüm ve bayraklar", async () => {
  const db = freshDb(), p = proje();
  gorsel(db, 1, p, "ne", "yaratici");
  const k2eski = kod(db, 1, p, 2, "cizildi"), k2yeni = kod(db, 1, p, 2, "hata");  // çizilmiş olan önce
  let r = await pu(db, { proje_id: p, hedef: "film", yildiz: 4, etiketler: ["renk_guzel", "sure_uyumsuz", "renk_guzel"], not: "  Güzel\tfilm  " });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body, { ok: true, puan: { hedef: "film", sahne_i: null, yildiz: 4, etiketler: ["renk_guzel", "sure_uyumsuz"], not: "Güzel film" } });
  assert.equal(r.f.llm + r.f.ts, 0);
  let s = satir(db, 1, p, "film");
  assert.deepEqual([s.yildiz, s.etiketler, s.not_metin, s.kip, s.gorsel_dil, s.kod_id, s.yonetim, s.uygun], [4, '["renk_guzel","sure_uyumsuz"]', "Güzel film", "yaratici", "ne", null, 0, 1]);
  // F13-2a: surum sonunda kabuk (istemci göndermedikçe null) + kol (h16(proje) % 100 < 20 → k)
  const kolB = BigInt("0x" + createHash("sha256").update(p).digest("hex").slice(0, 16)) % 100n < 20n ? "k" : "o";
  assert.deepEqual(JSON.parse(s.surum), { ISTEM_SURUM, ISTEM_FIKIR_SURUM, YAR_SURUM, SAHNE_YAR_SURUM, GELISTIR_SURUM, kabuk: null, kol: kolB });
  assert.deepEqual(Object.keys(JSON.parse(s.surum)).slice(-2), ["kabuk", "kol"]);
  for (const v of Object.values(JSON.parse(s.surum)).slice(0, 5)) assert.ok(typeof v === "string" && v.length > 0);
  assert.match(s.day, /^\d{4}-\d{2}-\d{2}$/);
  const ilk = s.created_at;
  db.prepare("UPDATE aivideo_puan SET created_at = created_at - 5000, updated_at = updated_at - 5000").run();
  r = await pu(db, { proje_id: p, hedef: "film", yildiz: 2, etiketler: [] });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.puan, { hedef: "film", sahne_i: null, yildiz: 2, etiketler: [], not: null });
  s = satir(db, 1, p, "film");
  assert.deepEqual([s.yildiz, s.etiketler, s.not_metin, s.created_at], [2, "[]", null, ilk - 5000]);
  assert.ok(s.updated_at > s.created_at);
  assert.equal(n(db, "SELECT COUNT(*) n FROM aivideo_puan"), 1);
  // sahne: kod_id çizilmiş kod; kodu olmayan sahne NULL ile yine yazılır
  r = await pu(db, { proje_id: p, hedef: "sahne", sahne_i: 2, yildiz: 1, etiketler: ["metin_binmis", "bos_kare"] });
  assert.deepEqual(r.body.puan, { hedef: "sahne", sahne_i: 2, yildiz: 1, etiketler: ["metin_binmis", "bos_kare"], not: null });
  assert.equal(satir(db, 1, p, "sahne", 2).kod_id, k2eski);
  assert.notEqual(k2eski, k2yeni);
  r = await pu(db, { proje_id: p, hedef: "sahne", sahne_i: 0, yildiz: 5 });
  assert.equal(r.status, 200);
  assert.equal(satir(db, 1, p, "sahne", 0).kod_id, null);
  // inceleme (F12-3): sahne sürümü puanlanan kodun damgası (k2 istemci kodu av-sahne6-y); damgasız/standart kodda sabit
  assert.equal(JSON.parse(satir(db, 1, p, "sahne", 2).surum).SAHNE_YAR_SURUM, SAHNE_YAR_SURUM, "damgasız kod → sabit");
  db.prepare("UPDATE aivideo_sahne_kod SET istem_surum = 'av-sahne6-y' WHERE id = ?").run(k2eski);
  r = await pu(db, { proje_id: p, hedef: "sahne", sahne_i: 2, yildiz: 5 });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(JSON.parse(satir(db, 1, p, "sahne", 2).surum), { ISTEM_SURUM, ISTEM_FIKIR_SURUM, YAR_SURUM, SAHNE_YAR_SURUM: "av-sahne6-y", GELISTIR_SURUM, kabuk: null, kol: kolB });
  db.prepare("UPDATE aivideo_sahne_kod SET istem_surum = 'av-sahne3' WHERE id = ?").run(k2eski);
  await pu(db, { proje_id: p, hedef: "sahne", sahne_i: 2, yildiz: 1, etiketler: ["metin_binmis", "bos_kare"] });
  assert.equal(JSON.parse(satir(db, 1, p, "sahne", 2).surum).SAHNE_YAR_SURUM, SAHNE_YAR_SURUM, "standart damga → sabit");
  r = await pu(db, { proje_id: p, hedef: "istem", yildiz: 5, etiketler: ["brif_iyi"], not: "net" });
  assert.equal(r.status, 200);
  // puanlar: istem, film, sahneler sırayla; yalnız çağıranın satırları
  gorsel(db, 6, p);  // aynı proje_id başka hesapta (P=6) — puanlar karışmaz
  await pu(db, { proje_id: p, hedef: "film", yildiz: 5 }, { who: "P" });
  r = await pl(db, p);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.puanlar, [
    { hedef: "istem", sahne_i: null, yildiz: 5, etiketler: ["brif_iyi"], not: "net" },
    { hedef: "film", sahne_i: null, yildiz: 2, etiketler: [], not: null },
    { hedef: "sahne", sahne_i: 0, yildiz: 5, etiketler: [], not: null },
    { hedef: "sahne", sahne_i: 2, yildiz: 1, etiketler: ["metin_binmis", "bos_kare"], not: null },
  ]);
  assert.equal((await pl(db, p, { who: "P" })).body.puanlar.length, 1);
  assert.deepEqual((await pl(db, proje())).body, { ok: true, puanlar: [] });
  assert.deepEqual(gecersiz(await pl(db, "x")), [400, "invalid", "proje_id"]);
  // 0 siler; olmayan satırı silmek de 200
  r = await pu(db, { proje_id: p, hedef: "sahne", sahne_i: 2, yildiz: 0 });
  assert.deepEqual([r.status, r.body], [200, { ok: true, silindi: true }]);
  assert.equal(satir(db, 1, p, "sahne", 2), undefined);
  r = await pu(db, { proje_id: p, hedef: "sahne", sahne_i: 9, yildiz: 0 });
  assert.deepEqual([r.status, r.body.silindi], [200, true]);
  assert.equal(n(db, "SELECT COUNT(*) n FROM aivideo_puan WHERE user_id = 1"), 3);
  assert.equal(n(db, "SELECT COUNT(*) n FROM aivideo_puan WHERE user_id = 6"), 1);
});

test("puan HTTP doğrulama: 400 invalid + field; başkasının / olmayan proje 404; hiçbir hata sayaç harcamaz", async () => {
  const db = freshDb(), p = proje();
  gorsel(db, 1, p); gorsel(db, 6, proje());
  const durum = [
    [{ hedef: "film", yildiz: 3 }, "proje_id"],
    [{ proje_id: p, hedef: "x", yildiz: 3 }, "hedef"],
    [{ proje_id: p, hedef: "sahne", sahne_i: 64, yildiz: 5 }, "sahne_i"],
    [{ proje_id: p, hedef: "sahne", sahne_i: 1, yildiz: 3 }, "yildiz"],
    [{ proje_id: p, hedef: "film", yildiz: 7 }, "yildiz"],
    [{ proje_id: p, hedef: "film", yildiz: 3, etiketler: ["bilinmeyen"] }, "etiketler"],
    [{ proje_id: p, hedef: "sahne", sahne_i: 1, yildiz: 1, etiketler: ["sure_uyumsuz"] }, "etiketler"],
    [{ proje_id: p, hedef: "istem", yildiz: 3, etiketler: ["renk_guzel"] }, "etiketler"],
    [{ proje_id: p, hedef: "film", yildiz: 3, not: "x".repeat(281) }, "not"],
    [{ proje_id: p, hedef: "sahne", sahne_i: 1, yildiz: 5, not: "güzel" }, "not"],
  ];
  for (const [b, field] of durum) assert.deepEqual(gecersiz(await pu(db, b)), [400, "invalid", field], JSON.stringify(b));
  // sahiplik: P'nin projesi A için 404; proje_id biçimi doğru ama satır yok 404
  const pP = proje(); gorsel(db, 6, pP);
  let r = await pu(db, { proje_id: pP, hedef: "film", yildiz: 4 });
  assert.deepEqual([r.status, r.body.error], [404, "not_found"]);
  r = await pu(db, { proje_id: proje(), hedef: "film", yildiz: 0 });
  assert.deepEqual([r.status, r.body.error], [404, "not_found"]);
  assert.equal(sayac(db), 0);
  assert.equal(n(db, "SELECT COUNT(*) n FROM aivideo_puan"), 0);
  // 413: gövde AV.PUAN_BODY üstü
  const raw = JSON.stringify({ mod: "puan", proje_id: p, hedef: "film", yildiz: 3, dolgu: "x".repeat(AV.PUAN_BODY) });
  r = await call(db, "/gen/aivideo", null, { who: "A", raw });
  assert.deepEqual([r.status, r.body.error], [413, "too_large"]);
  r = await call(db, "/gen/aivideo", null, { who: "A", raw: JSON.stringify({ mod: "puanlar", proje_id: p, dolgu: "x".repeat(AV.PUAN_BODY) }) });
  assert.deepEqual([r.status, r.body.error], [413, "too_large"]);
  // oturumsuz 401; bayrak kapalı 404
  r = await pu(db, { proje_id: p, hedef: "film", yildiz: 3 }, { who: null });
  assert.equal(r.status, 401);
  r = await pu(db, { proje_id: p, hedef: "film", yildiz: 3 }, { env: { AIVIDEO_ENABLED: "" } });
  assert.equal(r.status, 404);
  assert.equal(n(db, "SELECT COUNT(*) n FROM aivideo_puan"), 0);
});

test("herkese açık: deneme bitmiş (T) ve demo (D) hesap da puanlar; yaratıcı bayrağı sorulmaz; uygun bayrağı hesaba göre", async () => {
  const db = freshDb();
  for (const [who, uid, uygunMu] of [["D", 4, 0], ["T", 5, 1], ["E", 3, 1], ["P", 6, 1], ["A", 1, 1]]) {
    const p = proje();
    gorsel(db, uid, p, "hy", "standart");
    const r = await pu(db, { proje_id: p, hedef: "film", yildiz: 3 }, { who, env: { AIVIDEO_YARATICI: "" } });
    assert.equal(r.status, 200, `${who} ${JSON.stringify(r.body)}`);
    const s = satir(db, uid, p, "film");
    assert.deepEqual([who, s.uygun, s.yonetim, s.kip], [who, uygunMu, 0, "standart"]);
    assert.equal((await pl(db, p, { who })).body.puanlar.length, 1);
  }
});

test("standart plan (aivideo_gorsel yok): sahiplik aivideo_sonuc / aivideo_proje / önceki puandan; kip standart; başkasının satırı sayılmaz", async () => {
  const db = freshDb(), env = { AIVIDEO_YARATICI: "" }, t = Date.now();
  const sonuc = (uid, p, mod = "plan") => db.prepare("INSERT INTO aivideo_sonuc (user_id, proje_id, istem_hash, mod, sonuc, created_at) VALUES (?, ?, 'h', ?, '{}', ?)").run(uid, p, mod, t);
  const prj = (uid, p) => db.prepare("INSERT INTO aivideo_proje (user_id, proje_id, revize, created_at, updated_at) VALUES (?, ?, 1, ?, ?)").run(uid, p, t, t);
  // plan önbelleği (1 gün)
  const p1 = proje(); sonuc(1, p1);
  let r = await pu(db, { proje_id: p1, hedef: "film", yildiz: 4, not: "Standart film" }, { env });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  let s = satir(db, 1, p1, "film");
  assert.deepEqual([s.kip, s.gorsel_dil, s.yildiz], ["standart", null, 4]);
  r = await pu(db, { proje_id: p1, hedef: "sahne", sahne_i: 0, yildiz: 5 }, { env });
  assert.equal(r.status, 200);
  // önbellek silindikten sonra önceki puan sahipliği sürdürür
  db.prepare("DELETE FROM aivideo_sonuc").run();
  r = await pu(db, { proje_id: p1, hedef: "film", yildiz: 2 }, { env });
  assert.equal(r.status, 200);
  assert.equal(satir(db, 1, p1, "film").yildiz, 2);
  // revize sayacı (30 gün)
  const p2 = proje(); prj(1, p2);
  r = await pu(db, { proje_id: p2, hedef: "istem", yildiz: 3 }, { env });
  assert.equal(r.status, 200);
  // başkasının (P, uid 6) önbellek / revize / puan satırı A'ya sahiplik vermez; sayaç harcanmaz
  const p3 = proje(); sonuc(6, p3); prj(6, p3);
  const once = sayac(db);
  r = await pu(db, { proje_id: p3, hedef: "film", yildiz: 4 }, { env });
  assert.deepEqual([r.status, r.body.error], [404, "not_found"]);
  r = await pu(db, { proje_id: p3, hedef: "film", yildiz: 4 }, { who: "P", env });
  assert.equal(r.status, 200);
  r = await pu(db, { proje_id: p3, hedef: "film", yildiz: 4 }, { env });
  assert.deepEqual([r.status, r.body.error], [404, "not_found"]);
  assert.equal(sayac(db), once + 1);
});

test("günlük sınır AV.PUAN_GUN: dolunca 429 daily_limit (satır yazılmaz); silme de sayılır; yönetim hesabı (B) sınırsız ve yonetim=1", async () => {
  assert.equal(AV.PUAN_GUN, 300);
  assert.equal(AV.PUAN_BODY, 1024);
  const db = freshDb(), p = proje(), pB = proje();
  gorsel(db, 1, p); gorsel(db, 2, pB);
  let r = await pu(db, { proje_id: p, hedef: "film", yildiz: 3 });
  assert.equal(r.status, 200);
  r = await pu(db, { proje_id: p, hedef: "film", yildiz: 0 });
  assert.equal(r.status, 200);
  assert.equal(sayac(db), 2);
  db.prepare("UPDATE gen_usage SET n = ? WHERE kind = 'avpu'").run(AV.PUAN_GUN);
  r = await pu(db, { proje_id: p, hedef: "istem", yildiz: 4 });
  assert.deepEqual([r.status, r.body.error, r.body.max], [429, "daily_limit", 300]);
  assert.equal(n(db, "SELECT COUNT(*) n FROM aivideo_puan WHERE user_id = 1"), 0);
  assert.equal(sayac(db), AV.PUAN_GUN);  // başarısız ayırma geri alınır, sayaç taşmaz
  // puanlar (okuma) sayaçtan bağımsız
  assert.equal((await pl(db, p)).status, 200);
  // B (admin 2): sayaç sınırın çok üstünde olsa da yazar; satır yonetim=1
  r = await pu(db, { proje_id: pB, hedef: "film", yildiz: 5 }, { who: "B" });
  assert.equal(r.status, 200);
  db.prepare("UPDATE gen_usage SET n = ? WHERE kind = 'avpu' AND n < ?").run(AV.PUAN_GUN + 50, AV.PUAN_GUN);
  r = await pu(db, { proje_id: pB, hedef: "istem", yildiz: 2, etiketler: ["eksik_bilgi"] }, { who: "B" });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([satir(db, 2, pB, "film").yonetim, satir(db, 2, pB, "istem").yonetim], [1, 1]);
});

test("göç öncesi (0041 yok): puan ve puanlar 503 migration_pending; sayaç harcanmaz; sahiplik önce değil (yoklama batch'te)", async () => {
  const db = freshDb({ puan: false }), p = proje();
  gorsel(db, 1, p);
  kod(db, 1, p, 0);
  for (const b of [{ hedef: "film", yildiz: 4 }, { hedef: "sahne", sahne_i: 0, yildiz: 5 }, { hedef: "istem", yildiz: 0 }]) {
    const r = await pu(db, { proje_id: p, ...b });
    assert.deepEqual([r.status, r.body.error], [503, "migration_pending"], JSON.stringify(b));
  }
  const r = await pl(db, p);
  assert.deepEqual([r.status, r.body.error], [503, "migration_pending"]);
  assert.equal(sayac(db), 0);
});

test("worker ve istemci etiket listeleri eşit (kod, hedef, yön; sıra aynı); her etiket hedefe uyar; adlar dolu", () => {
  const req = createRequire(import.meta.url);
  const I = req("../../sites/app.socialmediacorner.co/assets/aivideo-puan-etiket.js");
  assert.deepEqual([...I.HEDEF], [...PUAN_HEDEF]);
  assert.deepEqual([...I.KOD], PUAN_ETIKET.map(e => e.kod));
  assert.deepEqual(I.ETIKETLER.map(e => ({ kod: e.kod, hedef: [...e.hedef], yon: e.yon })), PUAN_ETIKET.map(e => ({ kod: e.kod, hedef: [...e.hedef], yon: e.yon })));
  for (const e of I.ETIKETLER) {
    assert.ok(e.ad_tr && e.ad_en, e.kod);
    assert.match(e.kod, /^[a-z_]+$/);
    assert.ok(e.yon === "arti" || e.yon === "eksi");
  }
  assert.equal(I.ETIKET_MAX, 6);
  assert.equal(I.NOT_MAX, PUAN_NOT_MAX);
  // görev listesindeki dağılım
  const kods = h => PUAN_ETIKET.filter(e => etiketUyar(e.kod, h)).map(e => e.kod).sort();
  assert.deepEqual(kods("istem"), ["brif_iyi", "eksik_bilgi", "gereksiz_ekleme", "kitle_dogru", "kitle_yanlis", "ton_yanlis"]);
  assert.equal(kods("film").length, 16);
  assert.equal(kods("sahne").length, 15);
  assert.ok(!kods("sahne").includes("sure_uyumsuz"));
  assert.equal(new Set(PUAN_ETIKET.map(e => e.kod)).size, PUAN_ETIKET.length);
});

test("göç 0041: tablo, birincil anahtar ve CHECK kısıtları", () => {
  const db = freshDb();
  const ins = (h, s, y) => () => db.prepare("INSERT INTO aivideo_puan (user_id, proje_id, hedef, sahne_i, yildiz, day, created_at, updated_at) VALUES (1, 'p', ?, ?, ?, 'd', 1, 1)").run(h, s, y);
  assert.throws(ins("video", -1, 3));
  assert.throws(ins("film", -1, 0));
  assert.throws(ins("film", -1, 6));
  ins("film", -1, 3)();
  assert.throws(ins("film", -1, 4));  // aynı anahtar
  ins("sahne", 0, 5)(); ins("sahne", 1, 1)();
  const idx = db.prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'aivideo_puan'").all().map(r => r.name);
  for (const i of ["aivideo_puan_yonetim", "aivideo_puan_gun"]) assert.ok(idx.includes(i), `${i} yok`);
  assert.ok(!/sqlite_sequence/i.test(M0041.replace(/^--.*$/gm, "")));
});

// ---- platform: yönetim özeti, hesap silme ve export ----
const b64u = b => Buffer.from(b).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function pcall(db, method, path, { who = "B", body, origin = APP } = {}) {
  const headers = { "cf-connecting-ip": "10.0.0.1" };
  if (who) headers.authorization = `Bearer ${tok(who)}`;
  if (body) headers["content-type"] = "application/json";
  const req = new Request(`https://forms.test${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const res = await platform(req, new URL(req.url), { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1" }, origin, async () => {});
  return { status: res.status, body: await res.json() };
}
const istGun = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
const gunOnce = d => new Date(Date.parse(istGun() + "T00:00:00Z") - d * 864e5).toISOString().slice(0, 10);

test("GET /app/admin/puan: yönetici olmayana ve oturumsuza 404; tablo yoksa 503; gun doğrulaması", async () => {
  const db = freshDb();
  for (const who of ["A", "E", "D", null]) {
    const r = await pcall(db, "GET", "/app/admin/puan", { who });
    assert.deepEqual([r.status, r.body.error], [404, "not_found"], String(who));
  }
  for (const g of ["0", "93", "abc", "-1", "1.5", "007", ""]) {
    const r = await pcall(db, "GET", `/app/admin/puan?gun=${g}`);
    assert.deepEqual([r.status, r.body.error], [400, "gun"], g);
  }
  for (const g of ["1", "92"]) assert.equal((await pcall(db, "GET", `/app/admin/puan?gun=${g}`)).status, 200, g);
  const r = await pcall(freshDb({ puan: false }), "GET", "/app/admin/puan");
  assert.deepEqual([r.status, r.body.error], [503, "migration_pending"]);
});

test("GET /app/admin/puan özeti: yönetim / diğer ayrı; hedef ortalaması, sürüm, eksi etiket önce, son notlar, en düşük sahneler, pencere", async () => {
  const db = freshDb();
  const S = JSON.stringify({ ISTEM_SURUM: "av1.4", ISTEM_FIKIR_SURUM: "avf3", YAR_SURUM: "av1.3-y5", SAHNE_YAR_SURUM: "av-sahne6-y", GELISTIR_SURUM: "g" });
  const S_ESKI = JSON.stringify({ ISTEM_SURUM: "av1.3", ISTEM_FIKIR_SURUM: "avf2", YAR_SURUM: "av1.3-y4", SAHNE_YAR_SURUM: "av-sahne5-y", GELISTIR_SURUM: "g" });
  const ins = db.prepare(`INSERT INTO aivideo_puan (user_id, proje_id, hedef, sahne_i, yildiz, etiketler, not_metin, kip, gorsel_dil, kod_id, surum,
    yonetim, uygun, day, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'hy', ?, ?, ?, ?, ?, ?, ?)`);
  const bugun = istGun();
  let t = 1000;
  const yaz = (uid, p, hedef, sahne_i, yildiz, et, not, { kip = "yaratici", kod_id = null, surum = S, yon = 0, uyg = 1, day = bugun } = {}) =>
    ins.run(uid, p, hedef, sahne_i, yildiz, JSON.stringify(et), not, kip, kod_id, surum, yon, uyg, day, ++t, t);
  // yönetim (B=2)
  yaz(2, "p-yon-1", "film", -1, 4, ["renk_guzel", "metin_binmis"], "yönetim notu", { yon: 1 });
  // (aynı anahtar olamaz → eski sürümlü ikinci film puanı ayrı projede)
  yaz(2, "p-yon-2", "film", -1, 2, ["metin_binmis"], null, { yon: 1, surum: S_ESKI });
  yaz(2, "p-yon-1", "sahne", 3, 1, ["bos_kare"], null, { yon: 1, kod_id: 77 });
  yaz(2, "p-yon-1", "istem", -1, 5, ["brif_iyi"], "<b>kaçışla</b>", { yon: 1 });
  // diğer: A=1 uygun, D=4 uygun değil, P=6 standart kip
  yaz(1, "p-a-1", "film", -1, 5, ["renk_guzel"], null);
  yaz(4, "p-d-1", "film", -1, 1, ["konu_disi", "renk_kotu"], "kötü", { uyg: 0 });
  yaz(6, "p-p-1", "film", -1, 3, [], null, { kip: "standart" });
  yaz(1, "p-a-1", "sahne", 0, 5, ["renk_guzel"], null);
  yaz(4, "p-d-1", "sahne", 2, 1, ["metin_kucuk"], null, { uyg: 0, kod_id: 9 });
  // pencere dışı (31 gün önce) — varsayılan 30 günde görünmez, gun=40'ta görünür
  yaz(6, "p-p-eski", "film", -1, 1, ["tekrar_eden"], "eski not", { day: gunOnce(31) });

  let r = await pcall(db, "GET", "/app/admin/puan");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([r.body.ok, r.body.gun, r.body.to, r.body.from], [true, 30, bugun, gunOnce(29)]);
  const { yonetim: Y, diger: D } = r.body.gruplar;
  assert.deepEqual([Y.hesap, Y.uygun_hesap, D.hesap, D.uygun_hesap], [1, 1, 3, 2]);
  assert.deepEqual(Y.hedef, [{ hedef: "istem", n: 1, ort: 5, hesap: 1 }, { hedef: "film", n: 2, ort: 3, hesap: 1 }, { hedef: "sahne", n: 1, ort: 1, hesap: 1 }]);
  assert.deepEqual(D.hedef, [{ hedef: "film", n: 3, ort: 3, hesap: 3 }, { hedef: "sahne", n: 2, ort: 3, hesap: 2 }]);
  // sürüm: film yaratıcıda YAR_SURUM, standartta ISTEM_SURUM; sahne SAHNE_YAR_SURUM; istem ISTEM_FIKIR_SURUM
  const sv = g => g.surum.map(x => `${x.hedef}|${x.kip}|${x.surum}|${x.n}|${x.ort}`).sort();
  assert.deepEqual(sv(Y), ["film|yaratici|av1.3-y4|1|2", "film|yaratici|av1.3-y5|1|4", "istem|yaratici|avf3|1|5", "sahne|yaratici|av-sahne6-y|1|1"]);
  assert.deepEqual(sv(D), ["film|standart|av1.4|1|3", "film|yaratici|av1.3-y5|2|3", "sahne|yaratici|av-sahne6-y|2|3"]);
  // etiketler: önce eksi (çoktan aza), sonra artı
  assert.deepEqual(Y.etiket, [{ kod: "metin_binmis", yon: "eksi", n: 2 }, { kod: "bos_kare", yon: "eksi", n: 1 }, { kod: "brif_iyi", yon: "arti", n: 1 }, { kod: "renk_guzel", yon: "arti", n: 1 }]);
  assert.deepEqual(D.etiket.map(e => `${e.kod}:${e.yon}:${e.n}`), ["konu_disi:eksi:1", "metin_kucuk:eksi:1", "renk_kotu:eksi:1", "renk_guzel:arti:2"]);
  // notlar: son yazılan önce; ham metin (kaçış istemcide)
  assert.deepEqual(Y.notlar.map(x => [x.proje_id, x.hedef, x.yildiz, x.not, x.user_id, x.uygun]), [["p-yon-1", "istem", 5, "<b>kaçışla</b>", 2, true], ["p-yon-1", "film", 4, "yönetim notu", 2, true]]);
  assert.deepEqual(D.notlar.map(x => [x.not, x.user_id, x.uygun]), [["kötü", 4, false]]);
  // en düşük sahneler: yıldız artan
  assert.deepEqual(Y.dusuk_sahneler.map(x => [x.proje_id, x.sahne_i, x.kod_id, x.yildiz, x.etiketler]), [["p-yon-1", 3, 77, 1, ["bos_kare"]]]);
  assert.deepEqual(D.dusuk_sahneler.map(x => [x.proje_id, x.sahne_i, x.kod_id, x.yildiz, x.etiketler, x.uygun]),
    [["p-d-1", 2, 9, 1, ["metin_kucuk"], false], ["p-a-1", 0, null, 5, ["renk_guzel"], true]]);
  // pencere: gun=40 eski satırı katar
  r = await pcall(db, "GET", "/app/admin/puan?gun=40");
  assert.equal(r.body.gruplar.diger.hedef.find(h => h.hedef === "film").n, 4);
  assert.ok(r.body.gruplar.diger.notlar.some(x => x.not === "eski not"));
  assert.ok(r.body.gruplar.diger.etiket.some(x => x.kod === "tekrar_eden"));
  // 20 sınırı
  for (let i = 0; i < 25; i++) yaz(6, `p-cok-${i}`, "sahne", i, 1, [], null);
  for (let i = 0; i < 25; i++) yaz(6, `p-not-${i}`, "film", -1, 2, [], `not ${i}`);
  r = await pcall(db, "GET", "/app/admin/puan");
  assert.equal(r.body.gruplar.diger.dusuk_sahneler.length, 20);
  assert.equal(r.body.gruplar.diger.notlar.length, 20);
  assert.equal(r.body.gruplar.diger.notlar[0].not, "not 24");
  // boş tablo: gruplar sıfır
  r = await pcall(freshDb(), "GET", "/app/admin/puan");
  assert.deepEqual(r.body.gruplar.yonetim, { hesap: 0, uygun_hesap: 0, hedef: [], surum: [], etiket: [], notlar: [], dusuk_sahneler: [] });
});

test("hesap silme aivideo_puan satırlarını siler (öbür hesap kalır); export yalnız kendi puanları, iç alanlar yok", async () => {
  const db = freshDb(), p = proje(), p6 = proje();
  gorsel(db, 3, p); gorsel(db, 6, p6);
  let r = await pu(db, { proje_id: p, hedef: "film", yildiz: 4, etiketler: ["renk_guzel"], not: "iyi" }, { who: "E" });
  assert.equal(r.status, 200);
  r = await pu(db, { proje_id: p, hedef: "sahne", sahne_i: 1, yildiz: 1 }, { who: "E" });
  assert.equal(r.status, 200);
  r = await pu(db, { proje_id: p6, hedef: "film", yildiz: 2 }, { who: "P" });
  assert.equal(r.status, 200);
  r = await pcall(db, "GET", "/app/export", { who: "E" });
  assert.equal(r.status, 200);
  const ex = r.body.aivideo_puan;
  assert.equal(ex.length, 2);
  for (const e of ex) assert.deepEqual(Object.keys(e).sort(), ["created_at", "etiketler", "hedef", "not_metin", "proje_id", "sahne_i", "updated_at", "yildiz"]);
  const f = ex.find(e => e.hedef === "film"), s = ex.find(e => e.hedef === "sahne");
  assert.deepEqual([f.proje_id, f.sahne_i, f.yildiz, f.etiketler, f.not_metin], [p, null, 4, '["renk_guzel"]', "iyi"]);
  assert.deepEqual([s.sahne_i, s.yildiz], [1, 1]);
  const salt = Buffer.alloc(16, 5), pw = "parola-12345";
  db.prepare("UPDATE users SET pass = ? WHERE id = 3").run(`pbkdf2$10000$${b64u(salt)}$${b64u(pbkdf2Sync(pw, salt, 10000, 32, "sha256"))}`);
  r = await pcall(db, "POST", "/app/account/delete", { who: "E", body: { password: pw } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(n(db, "SELECT COUNT(*) n FROM aivideo_puan WHERE user_id = 3"), 0);
  assert.equal(n(db, "SELECT COUNT(*) n FROM aivideo_puan WHERE user_id = 6"), 1);
  // 0041 yokken: export boş dizi
  r = await pcall(freshDb({ puan: false }), "GET", "/app/export", { who: "P" });
  assert.deepEqual([r.status, r.body.aivideo_puan], [200, []]);
});
