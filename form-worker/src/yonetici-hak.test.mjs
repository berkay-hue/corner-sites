// node --test src/yonetici-hak.test.mjs — 23.12 yönetim paneli: (1) yönetici hesabı (user_perms 'admin') kullanıcı başı hak
// sınırlarından muaf (sunucuda, oturum sorgusundan; istemci bayrağı muafiyet vermez), GENEL tavanlar kalır; (2) ek hak bakiyesi
// (hak-ek.js; gen_usage lb_ek/vg_ek): önce plan hakkı, sonra ek; iade, ay dönümü, demo kilidi.
// Gerçek Anthropic/Turnstile çağrısı yok: fetch sahte (Workers gibi nesne metodu olarak çağrılırsa Illegal invocation).
// D1 yerine node:sqlite; şema schema.sql + migrations/0018_plans.sql.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});

const { generate, genCleanup, genDay, sesDurum, planQuota, reserve, decr } = await import("./generate.js");
const { planLimits, PLANS, SINIRSIZ, yoneticiMi } = await import("./plans.js");
const { hakKalemleri, hakIade, ayKalan, EK_GUN } = await import("./hak-ek.js");
const { kilitli } = await import("./aivideo-viral-kota.js");
const { ANGLES, SYSTEM_REFINE, SYSTEM_BLOG, SYSTEM_VIDEO } = await import("./gen-prompt.js");

const SCHEMA = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
const MIG18 = readFileSync(new URL("../migrations/0018_plans.sql", import.meta.url), "utf8");

function d1(db) {
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })), success: true }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes) } }; },
  });
  const batch = async list => {
    db.exec("BEGIN");
    try {
      const out = list.map(s => ({ results: db.prepare(s.sql).all(...s.args).map(r => ({ ...r })), success: true, meta: {} }));
      db.exec("COMMIT");
      return out;
    } catch (e) { db.exec("ROLLBACK"); throw e; }
  };
  return { prepare: sql => stmt(sql), batch };
}

const APP = "https://app.socialmediacorner.co";
const ANON = "11111111-2222-4333-8444-555555555555";
const ANON2 = "66666666-7777-4888-8999-aaaaaaaaaaaa";
const IP = "203.0.113.7";
const hash = t => createHash("sha256").update(t).digest("hex");
// kullanıcılar (id sırasıyla): 1 basic, 2 pro, 3 enterprise (sözleşme 5/2), 4 enterprise (plan_limits bozuk → pro sayıları)
const TOK = { yon: "Y".repeat(43), ent: "E".repeat(43), pro: "P".repeat(43), demoY: "D".repeat(43), demo: "d".repeat(43), basic: "B".repeat(43) };
const auth = who => ({ auth: `Bearer ${TOK[who]}` });
let ridN = 0;
const rid = () => `00000000-0000-4000-8000-${String(++ridN).padStart(12, "0")}`;

const llmBody = drafts => ({ id: "msg_x", model: "claude-sonnet-5-5", stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({ drafts }) }], usage: { input_tokens: 100, output_tokens: 200 } });
const drafts = system => system === SYSTEM_REFINE ? [{ angle: ANGLES[0], text: "Kısa hali" }]
  : system.startsWith(SYSTEM_BLOG) ? [{ angle: "blog", title: "Başlık", meta: "Açıklama", text: "## Bölüm\n\nParagraf." }]
  : system.startsWith(SYSTEM_VIDEO) ? [{ angle: "video", title: "Başlık", scenes: Array.from({ length: 6 }, (_, i) => ({ text: `Sahne ${i}`, sub: "", secs: 5 })), caption: "Açıklama" }]
  : ANGLES.map(a => ({ angle: a, text: `Taslak ${a}` }));

// llm(n, body) → {status, body, headers?}; varsayılan başarılı yanıt
function fakeFetch({ bot = true, llm } = {}) {
  const calls = { verify: 0, llm: 0 };
  const f = async function (url, init) {
    if (this !== undefined) throw new TypeError("Illegal invocation");
    if (url.startsWith("https://challenges.cloudflare.com/")) { calls.verify++; return Response.json({ success: bot }); }
    if (url === "https://api.anthropic.com/v1/messages") {
      const body = JSON.parse(init.body);
      calls.llm++;
      const r = llm ? llm(calls.llm, body) : { status: 200, body: llmBody(drafts(body.system)) };
      return new Response(typeof r.body === "string" ? r.body : JSON.stringify(r.body), { status: r.status, headers: r.headers || {} });
    }
    throw new Error("beklenmeyen fetch " + url);
  };
  return { f, calls };
}


// kullanıcılar (id sırasıyla): 1 yönetici enterprise 100/100 (admin), 2 enterprise 100/100, 3 pro, 4 demo yönetici (deneme bitmiş),
// 5 demo (deneme bitmiş), 6 basic
const ID = { yon: 1, ent: 2, pro: 3, demoY: 4, demo: 5, basic: 6 };
function freshDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  db.exec(MIG18);
  const eski = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 19).replace("T", " ");
  const users = [["yon", "enterprise", '{"linkedin_blog":100,"video_gorsel":100}'], ["ent", "enterprise", '{"linkedin_blog":100,"video_gorsel":100}'],
    ["pro", "pro", null], ["demoY", "demo", null], ["demo", "demo", null], ["basic", "basic", null]];
  for (const [who, plan, lim] of users) {
    const uid = Number(db.prepare("INSERT INTO users (site, email, name, role, pass, plan, plan_limits, created_at) VALUES ('app.socialmediacorner.co', ?, 'Ad', 'brand', 'x', ?, ?, ?)")
      .run(`${who}@ornek.test`, plan, lim, plan === "demo" ? eski : new Date().toISOString().slice(0, 19).replace("T", " ")).lastInsertRowid);
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(TOK[who]), uid);
  }
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (1, 'admin'), (4, 'admin'), (2, 'edit_metrics')").run();
  return db;
}

function setup({ db = freshDb(), env: extra = {}, fetch: ff = fakeFetch() } = {}) {
  const env = { DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "test-key", GEN_SALT: "test-salt", TURNSTILE_SECRET: "test-secret", GEN_MODEL: "claude-sonnet-5-5", GEN_PER_DAY: "3", GEN_IP_PER_DAY: "10", GEN_DAILY_CAP: "3000", GEN_USER_PER_DAY: "1000", ...extra };
  const pending = [];
  const ctx = { waitUntil: p => pending.push(p) };
  const call = async (path, body, { auth: a, ip = IP, headers: hx = {} } = {}) => {
    const s = JSON.stringify(body);
    const headers = { "content-type": "application/json", "cf-connecting-ip": ip, "content-length": String(Buffer.byteLength(s)), ...hx };
    if (a) headers.authorization = a;
    const req = new Request(`https://forms.test${path}`, { method: "POST", headers, body: s });
    const res = await generate(req, new URL(req.url), env, APP, ctx, { fetch: ff.f });
    await Promise.all(pending.splice(0));
    return { status: res.status, body: JSON.parse(await res.text()) };
  };
  const month = (uid, kind, m = genDay().slice(0, 7)) => Number(db.prepare("SELECT n FROM gen_month WHERE month = ? AND user_id = ? AND kind = ?").get(m, uid, kind)?.n ?? 0);
  const usage = kind => db.prepare("SELECT n FROM gen_usage WHERE kind = ? ORDER BY n").all(kind).map(r => Number(r.n));
  const seed = (uid, kind, n, m = genDay().slice(0, 7)) => db.prepare("INSERT INTO gen_month (month, user_id, kind, n) VALUES (?, ?, ?, ?) ON CONFLICT(month, user_id, kind) DO UPDATE SET n = excluded.n").run(m, uid, kind, n);
  const ek = (uid, tur) => db.prepare("SELECT n FROM gen_usage WHERE day = ? AND key = ?").get(EK_GUN[tur], "u:" + uid)?.n ?? null;
  const ekVer = (uid, tur, n) => db.prepare("INSERT INTO gen_usage (day, key, kind, n) VALUES (?, ?, ?, ?)").run(EK_GUN[tur], "u:" + uid, tur + "e", n);
  return { db, env, call, month, usage, seed, ek, ekVer, calls: ff.calls };
}

const common = o => ({ anon: ANON, topic: "Yeni ürün lansmanı", sector: "Yazılım", tone: "samimi", lang: "tr", rid: rid(), t: 4000, ts: "tok", hp: "", ...o });
const GEN = {
  linkedin: () => ["/gen/linkedin", common()],
  blog: () => ["/gen/blog", common({ length: "short" })],
  video: () => ["/gen/video", common({ kind: "video", length: "30" })],
  instagram: () => ["/gen/instagram", common({ kind: "caption", sector: "E-ticaret", format: "post" })],
};
const gen = (s, platform, opt, ek = {}) => { const [p, b] = GEN[platform](); return s.call(p, { ...b, ...ek }, opt); };
const quota = (s, who) => s.call("/gen/quota", { anon: ANON }, auth(who));

// ---------- plans.js ----------
test("planLimits: yönetici satırı (_yonetici 1) → kullanıcı sınırları SINIRSIZ + yonetici, demo kilidi yok; PLANS ve Viral kilidi değişmez", () => {
  const ent = { plan: "enterprise", plan_limits: '{"linkedin_blog":100,"video_gorsel":100}', created_at: "2026-11-01 00:00:00" };
  assert.equal(planLimits(ent).yonetici, undefined, "yönetici değil → alan yok (yanıt eskisiyle aynı)");
  assert.equal(planLimits(ent).video_gorsel, 100);
  const y = planLimits({ ...ent, _yonetici: 1 });
  assert.deepEqual([y.yonetici, y.linkedin_blog, y.video_gorsel, y.seslendirme, y.rakip_radar, y.cms_sites, y.stock, y.plan], [true, SINIRSIZ, SINIRSIZ, SINIRSIZ, SINIRSIZ, SINIRSIZ, true, "enterprise"]);
  const d = planLimits({ plan: "demo", created_at: "2020-01-01 00:00:00", _yonetici: 1 });
  assert.deepEqual([d.trial_ended, d.stock, d.stock_trial], [false, true, 0]);
  assert.equal(planLimits({ plan: "demo", created_at: "2020-01-01 00:00:00", _yonetici: 0 }).trial_ended, true);
  assert.equal(kilitli(d), true, "Viral kilidi (demo) aynen: kilitliMi kuralına dokunulmadı");
  assert.deepEqual(PLANS.demo.linkedin_blog, 4);
  // istemciden gelebilecek benzer alanlar yönetici yapmaz
  for (const sahte of [{ yonetici: true }, { admin: true }, { _yonetici: "1" }, { _yonetici: 2 }, { unlimited: true }]) {
    assert.equal(yoneticiMi({ ...ent, ...sahte }), false, JSON.stringify(sahte));
    assert.equal(planLimits({ ...ent, ...sahte }).yonetici, undefined);
  }
});

test("sesDurum: yöneticide limit null + sinirsiz (kalan sayı kalır); yönetici olmayanda aynen", async () => {
  const db = freshDb();
  const D = d1(db);
  assert.deepEqual(Object.keys(await sesDurum(D, 1, { plan: "pro", seslendirme: 6 })).sort(), ["ek", "kalan", "limit", "reset_at", "used"]);
  const y = await sesDurum(D, 1, { plan: "enterprise", seslendirme: SINIRSIZ, yonetici: true });
  assert.deepEqual([y.limit, y.sinirsiz, y.kalan], [null, true, SINIRSIZ]);
});

// ---------- yönetici muafiyeti (sunucu) ----------
test("kök neden: yönetici vg 338/100 → /gen/video 200 (charged, sayaç 339); aynı durumda yönetici olmayan → 429 plan video_gorsel", async () => {
  const s = setup();
  s.seed(ID.yon, "vg", 338); s.seed(ID.ent, "vg", 338);
  const y = await gen(s, "video", auth("yon"));
  assert.equal(y.status, 200, JSON.stringify(y.body));
  assert.equal(y.body.charged, true);
  assert.equal(s.month(ID.yon, "vg"), 339, "sayaç yine yazılır (ölçüm / yönetim 'bu ay üretim')");
  assert.deepEqual([y.body.unlimited, y.body.yonetici, y.body.scope], [true, true, "yonetici"]);
  assert.deepEqual(y.body.month.video_gorsel, { used: 339, limit: null, ek: 0, sinirsiz: true });
  const e = await gen(s, "video", auth("ent"));
  assert.deepEqual([e.status, e.body.error, e.body.scope, e.body.kind], [429, "limit", "plan", "video_gorsel"]);
  assert.equal(e.body.unlimited, undefined);
  assert.equal(s.month(ID.ent, "vg"), 338);
  // LinkedIn de aynı
  s.seed(ID.yon, "lb", 500);
  assert.equal((await gen(s, "linkedin", auth("yon"))).status, 200);
});

test("istemci bayrağı muafiyet vermez: gövde/başlıkta yonetici/admin/unlimited → yönetici olmayan yine 429; /gen/quota'da unlimited yok", async () => {
  const s = setup();
  s.seed(ID.ent, "vg", 100);
  const sahte = { yonetici: true, admin: true, unlimited: true, sinirsiz: true, _yonetici: 1 };
  const r = await gen(s, "video", { ...auth("ent"), headers: { "x-yonetici": "1", "x-admin": "true" } }, sahte);
  assert.deepEqual([r.status, r.body.scope], [429, "plan"]);
  const q = await s.call("/gen/quota", { anon: ANON, ...sahte }, auth("ent"));
  assert.equal(q.status, 200);
  assert.deepEqual([q.body.unlimited, q.body.yonetici, q.body.month.video_gorsel.limit], [undefined, undefined, 100]);
});

test("demo deneme bitmiş: yönetici demo üretir (kilit yok); yönetici olmayan demo 403 trial_ended", async () => {
  const s = setup();
  const y = await gen(s, "linkedin", auth("demoY"));
  assert.equal(y.status, 200, JSON.stringify(y.body));
  assert.equal(y.body.trial_ended, undefined, "yönetici yanıtında deneme alanları yok");
  const d = await gen(s, "linkedin", auth("demo"));
  assert.deepEqual([d.status, d.body.error], [403, "trial_ended"]);
});

test("kullanıcı günlük tavanı ('u') yöneticide yok; GENEL tavan (GEN_DAILY_CAP 'all') yöneticide de 429 global", async () => {
  const s = setup({ env: { GEN_USER_PER_DAY: "2", GEN_DAILY_CAP: "12" } });
  for (let i = 0; i < 3; i++) assert.equal((await gen(s, "linkedin", auth("yon"))).status, 200, `yönetici ${i}`);
  assert.equal((await gen(s, "linkedin", auth("pro"))).status, 200);
  const g = await gen(s, "linkedin", auth("yon"));
  assert.deepEqual([g.status, g.body.scope], [429, "global"], "genel kapasite yöneticide de geçerli");
  const q = await quota(s, "yon");
  assert.deepEqual([q.body.left, q.body.scope], [0, "global"]);
  const s2 = setup({ env: { GEN_USER_PER_DAY: "2" } });
  for (let i = 0; i < 2; i++) assert.equal((await gen(s2, "linkedin", auth("pro"))).status, 200);
  assert.deepEqual([(await gen(s2, "linkedin", auth("pro"))).body.scope], ["user"], "yönetici olmayan: kullanıcı günlük tavanı aynen");
});

test("refine: kullanıcı günlük düzenleme ('ra') yöneticide yok; yönetici olmayanda aynen 429 user", async () => {
  const s = setup({ env: { GEN_REFINE_PER_DAY: "1" } });
  const ref = { anon: ANON2, op: "shorten", text: "Uzun bir taslak metni", lang: "tr", angle: ANGLES[0] };
  for (const who of ["yon", "pro"]) assert.equal((await gen(s, "linkedin", auth(who))).status, 200);
  for (let i = 0; i < 3; i++) assert.equal((await s.call("/gen/refine", ref, auth("yon"))).status, 200, `yönetici refine ${i}`);
  assert.equal((await s.call("/gen/refine", ref, auth("pro"))).status, 200);
  const p = await s.call("/gen/refine", ref, auth("pro"));
  assert.deepEqual([p.status, p.body.scope], [429, "user"]);
});

test("/gen/quota yönetici biçimi: unlimited/yonetici, month.X {used, limit:null, ek, sinirsiz}, left sayı (SINIRSIZ), cap SINIRSIZ, stock true", async () => {
  const s = setup({ env: { PEXELS_API_KEY: "k" } });
  s.seed(ID.yon, "vg", 338); s.seed(ID.yon, "lb", 4);
  const q = (await quota(s, "yon")).body;
  assert.deepEqual([q.unlimited, q.yonetici, q.left, q.cap, q.scope, q.plan, q.stock], [true, true, SINIRSIZ, SINIRSIZ, "yonetici", "enterprise", true]);
  assert.deepEqual(q.month, { linkedin_blog: { used: 4, limit: null, ek: 0, sinirsiz: true }, video_gorsel: { used: 338, limit: null, ek: 0, sinirsiz: true } });
  assert.equal(typeof q.left, "number", "null değil: eski istemci null'u 'bitti' sanmasın");
  const d = (await quota(s, "demoY")).body;
  assert.deepEqual([d.plan, d.unlimited, d.trial_ended, d.trial_ends_at, d.stock_trial], ["demo", true, undefined, undefined, undefined]);
  const n = (await quota(s, "demo")).body;
  assert.deepEqual([n.unlimited, n.trial_ended, n.left], [undefined, true, 0]);
});

test("sessionUser: user_perms tablosu yoksa oturum yine çözülür, yönetici sayılmaz (sınırlar uygulanır)", async () => {
  const db = freshDb();
  db.exec("DROP TABLE user_perms");
  const s = setup({ db });
  s.seed(ID.yon, "vg", 100);
  const q = await quota(s, "yon");
  assert.deepEqual([q.status, q.body.plan, q.body.unlimited], [200, "enterprise", undefined]);
  assert.deepEqual([(await gen(s, "video", auth("yon"))).body.scope], ["plan"]);
});

// ---------- ek hak bakiyesi ----------
test("hakKalemleri / hakIade / ayKalan: plan önce, sonra ek; karma bölme; yetmezse null; kısmi iade ek payını önce geri verir", () => {
  const b = { month: "2026-12", uid: 7, kind: "vg", off: 0 };
  assert.deepEqual(hakKalemleri({ ...b, inc: 1, m: 5, mmax: 12, ek: 3 }), { kalemler: [{ name: "mo", month: "2026-12", user: 7, kind: "vg", inc: 1, max: 12, lim: 12 }], kaynak: "plan" });
  const k = hakKalemleri({ ...b, inc: 3, m: 11, mmax: 12, ek: 5 });
  assert.equal(k.kaynak, "karma");
  assert.deepEqual(k.kalemler, [{ name: "mo", month: "2026-12", user: 7, kind: "vg", inc: 3, max: 14, lim: 12 }, { name: "ek", ek: true, day: "vg_ek", key: "u:7", kind: "vge", inc: 2 }]);
  assert.equal(hakKalemleri({ ...b, inc: 1, m: 338, mmax: 100, ek: 1 }).kaynak, "ek");
  assert.equal(hakKalemleri({ ...b, inc: 3, m: 12, mmax: 12, ek: 2 }), null);
  assert.deepEqual(hakKalemleri({ ...b, inc: 0, m: 99, mmax: 1, ek: 0 }), { kalemler: [], kaynak: "yok" });
  assert.deepEqual(hakIade(k.kalemler, 1).map(i => [i.name, i.inc]), [["mo", 1], ["ek", 1]]);
  assert.deepEqual(hakIade(k.kalemler, 3).map(i => [i.name, i.inc]), [["mo", 3], ["ek", 2]]);
  assert.deepEqual([ayKalan(12, 12, 3), ayKalan(100, 338, 2), ayKalan(12, 5, 0)], [3, 2, 7]);
  // demo deneme toplamı: off bu ay dışı pay, mo tavanı ek yolunda okunan değer + inc
  assert.deepEqual(hakKalemleri({ ...b, inc: 1, m: 1, off: 1, mmax: 1, ek: 2 }).kalemler[0].max, 1);
  // lim (taşma iadesi tavanı) = mmax − off; yöneticide (sinirsiz) yok
  assert.equal(hakKalemleri({ ...b, inc: 1, m: 1, off: 1, mmax: 4, ek: 0 }).kalemler[0].lim, 3);
  assert.equal("lim" in hakKalemleri({ ...b, inc: 1, m: 1, mmax: 101, ek: 0, sinirsiz: true }).kalemler[0], false);
});

test("ek hak: Pro vg 12/12 + ek 3 → 3 üretim ekten (vg_ek 0, gen_month 15), 4. → 429 plan; plan kaldıkça ek düşmez", async () => {
  const s = setup();
  s.seed(ID.pro, "vg", 5); s.ekVer(ID.pro, "vg", 3);
  const p = await gen(s, "video", auth("pro"));
  assert.equal(p.status, 200);
  assert.deepEqual([s.ek(ID.pro, "vg"), s.month(ID.pro, "vg")], [3, 6], "plan hakkı varken ek düşmez");
  assert.deepEqual(p.body.month.video_gorsel, { used: 6, limit: 12, ek: 3 });
  s.seed(ID.pro, "vg", 12);
  for (let i = 1; i <= 3; i++) {
    const r = await gen(s, i % 2 ? "video" : "instagram", auth("pro"));
    assert.equal(r.status, 200, `ek ${i}`);
    assert.equal(r.body.charged, true);
    assert.equal(s.ek(ID.pro, "vg"), 3 - i);
    assert.equal(r.body.left > 0, i < 3, `left ${i}`);
  }
  assert.equal(s.month(ID.pro, "vg"), 15, "ekten üretim de gen_month'a yazılır");
  const r = await gen(s, "video", auth("pro"));
  assert.deepEqual([r.status, r.body.scope, r.body.kind], [429, "plan", "video_gorsel"]);
  assert.equal(s.month(ID.pro, "lb"), 0, "LinkedIn sayacı ayrı");
  // /gen/quota: aylık kalan = plan kalanı + ek
  s.ekVer(ID.pro, "lb", 0);
  s.db.prepare("UPDATE gen_usage SET n = 4 WHERE day = 'vg_ek'").run();
  const q = (await quota(s, "pro")).body;
  assert.deepEqual(q.month.video_gorsel, { used: 15, limit: 12, ek: 4 });
  assert.equal(q.month.linkedin_blog.ek, undefined, "ek 0 → alan yok (yanıt eskisiyle aynı)");
});

test("ek hak iadesi: llm_busy → aylık sayaç ve ek bakiye geri; faturalı hata günün ilki (rf) ek'i de geri verir", async () => {
  let n = 0;
  const ff = fakeFetch({ llm: () => (++n === 1 ? { status: 529, body: { type: "error", error: { type: "overloaded_error" } } } : { status: 500, body: "x" }) });
  const s = setup({ fetch: ff });
  s.seed(ID.pro, "lb", 40); s.ekVer(ID.pro, "lb", 2);
  const b = await gen(s, "linkedin", auth("pro"));
  assert.equal(b.status, 503, JSON.stringify(b.body));
  assert.equal(b.body.charged, false);
  assert.deepEqual([s.ek(ID.pro, "lb"), s.month(ID.pro, "lb")], [2, 40]);
  assert.deepEqual(b.body.month.linkedin_blog, { used: 40, limit: 40, ek: 2 });
  const f = await gen(s, "linkedin", auth("pro"));
  assert.ok(f.status >= 500, JSON.stringify(f.body));
  assert.deepEqual([s.ek(ID.pro, "lb"), s.month(ID.pro, "lb")], [2, 40], "rf iadesi ek bakiyeyi de geri verdi");
});

test("ek hak ay dönümünde silinmez (genCleanup), yeni ayda önce plan hakkı düşer", async () => {
  const real = Date.now;
  try {
    Date.now = () => Date.parse("2026-11-30T20:00:00Z");
    const s = setup();
    s.seed(ID.basic, "lb", 8, "2026-11"); s.ekVer(ID.basic, "lb", 2);
    assert.equal((await gen(s, "linkedin", auth("basic"))).status, 200);
    assert.equal(s.ek(ID.basic, "lb"), 1);
    Date.now = () => Date.parse("2026-12-05T09:00:00Z");
    await genCleanup({ DB: s.env.DB });
    assert.equal(s.ek(ID.basic, "lb"), 1, "genCleanup ek satırını silmez");
    const r = await gen(s, "linkedin", auth("basic"));
    assert.equal(r.status, 200);
    assert.deepEqual([s.ek(ID.basic, "lb"), s.month(ID.basic, "lb", "2026-12")], [1, 1], "yeni ay: plan hakkı önce");
    assert.deepEqual(r.body.month.linkedin_blog, { used: 1, limit: 8, ek: 1 });
  } finally { Date.now = real; }
});

test("ek hak deneme kilidini açmaz: demo + ek + trial_ended → 403, ek düşmez", async () => {
  const s = setup();
  s.ekVer(ID.demo, "lb", 5);
  const r = await gen(s, "linkedin", auth("demo"));
  assert.deepEqual([r.status, r.body.error], [403, "trial_ended"]);
  assert.equal(s.ek(ID.demo, "lb"), 5);
});

test("yarış: plan kalan 1 + ek 1 → iki eşzamanlı üretim de geçer (biri plan, biri ek), üçüncüsü 429 plan", async () => {
  const s = setup();
  s.seed(ID.pro, "vg", 11); s.ekVer(ID.pro, "vg", 1);
  const [a, b] = await Promise.all([gen(s, "video", auth("pro")), gen(s, "video", auth("pro"))]);
  assert.deepEqual([a.status, b.status], [200, 200], JSON.stringify([a.body, b.body]));
  assert.deepEqual([s.month(ID.pro, "vg"), s.ek(ID.pro, "vg")], [13, 0]);
  assert.equal((await gen(s, "video", auth("pro"))).body.scope, "plan");
});

// ---------- inceleme 23.12 #1/#3: taşma iadesi (hak-ek.js EK_TASMA) ----------
test("taşma iadesi: plan yolu A + ek yolu B eşzamanlı, A iade edilince ek birimi kaybolmaz; hangi sırayla iade edilirse edilsin başa döner", async () => {
  for (const sira of ["A", "B"]) {
    const s = setup(), DB = s.env.DB, day = genDay(), month = day.slice(0, 7), b = { month, uid: ID.pro, kind: "vg", mmax: 12 };
    s.seed(ID.pro, "vg", 11); s.ekVer(ID.pro, "vg", 1);
    const A = hakKalemleri({ ...b, inc: 1, m: 11, ek: 1 }), B = hakKalemleri({ ...b, inc: 1, m: 12, ek: 1 });
    assert.deepEqual([A.kaynak, B.kaynak], ["plan", "ek"]);
    assert.ok((await reserve(DB, day, A.kalemler)).ok);
    assert.ok((await reserve(DB, day, B.kalemler)).ok);
    assert.deepEqual([s.month(ID.pro, "vg"), s.ek(ID.pro, "vg")], [13, 0]);
    const [ilk, son] = sira === "A" ? [A, B] : [B, A];
    await DB.batch(decr(DB, day, ilk.kalemler));
    assert.deepEqual([s.month(ID.pro, "vg"), s.ek(ID.pro, "vg")], [12, 1], `${sira} önce: toplam 12 + 1 ek, harcanan 12 → 1 ek kalır`);
    await DB.batch(decr(DB, day, son.kalemler));
    assert.deepEqual([s.month(ID.pro, "vg"), s.ek(ID.pro, "vg")], [11, 1], "ikisi de iade: başlangıç (11/12, ek 1)");
  }
});

test("taşma iadesi: karma kısmi iade (hakIade) = taşma payı; ek kalemi düşen rezervasyonun geri alması ek'e hak yazmaz; yöneticide (lim yok) ek'e dokunulmaz", async () => {
  const s = setup(), DB = s.env.DB, day = genDay(), month = day.slice(0, 7);
  s.seed(ID.pro, "vg", 11); s.ekVer(ID.pro, "vg", 5);
  const k = hakKalemleri({ month, uid: ID.pro, kind: "vg", inc: 3, m: 11, mmax: 12, ek: 5 });
  assert.ok((await reserve(DB, day, k.kalemler)).ok);
  assert.deepEqual([s.month(ID.pro, "vg"), s.ek(ID.pro, "vg")], [14, 3]);
  await DB.batch(decr(DB, day, hakIade(k.kalemler, 1)));
  assert.deepEqual([s.month(ID.pro, "vg"), s.ek(ID.pro, "vg")], [13, 4], "kısmi 1: ek payından");
  await DB.batch(decr(DB, day, hakIade(k.kalemler, 2)));
  assert.deepEqual([s.month(ID.pro, "vg"), s.ek(ID.pro, "vg")], [11, 5], "kalan 2: 1 ek + 1 plan");
  // okunan ek 1 ama bakiye 0 (araya başka ek harcaması girdi): mo kilidi geçer, ek düşer → mo kendi artışını geri alır, ek 0 kalır
  s.seed(ID.basic, "vg", 2); s.ekVer(ID.basic, "vg", 0);
  const e = hakKalemleri({ month, uid: ID.basic, kind: "vg", inc: 1, m: 2, mmax: 2, ek: 1 });
  const r = await reserve(DB, day, e.kalemler);
  assert.deepEqual([r.ok, r.failed], [false, ["ek"]]);
  assert.deepEqual([s.month(ID.basic, "vg"), s.ek(ID.basic, "vg")], [2, 0]);
  // plan yolu + başka kalem düşerse (ör. u) geri alma taşma hesaplı decr ile: araya giren yoksa başa döner, ek'e hak yazılmaz
  s.seed(ID.ent, "vg", 99); s.ekVer(ID.ent, "vg", 1);
  s.db.prepare("INSERT INTO gen_usage (day, key, kind, n) VALUES (?, 'k-dolu', 'u', 1)").run(day);
  const p = hakKalemleri({ month, uid: ID.ent, kind: "vg", inc: 1, m: 99, mmax: 100, ek: 1 });
  const rr = await reserve(DB, day, [...p.kalemler, { name: "u", kind: "u", key: "k-dolu", inc: 1, max: 1 }]);
  assert.deepEqual([rr.ok, rr.failed], [false, ["u"]]);
  assert.deepEqual([s.month(ID.ent, "vg"), s.ek(ID.ent, "vg")], [99, 1]);
  // yönetici: lim yok → düz düşüm, ek satırı oluşmaz
  s.seed(ID.yon, "vg", 500);
  const y = hakKalemleri({ month, uid: ID.yon, kind: "vg", inc: 1, m: 500, mmax: 600, ek: 0, sinirsiz: true });
  assert.ok((await reserve(DB, day, y.kalemler)).ok);
  await DB.batch(decr(DB, day, y.kalemler));
  assert.deepEqual([s.month(ID.yon, "vg"), s.ek(ID.yon, "vg")], [500, null]);
});

// ---------- inceleme 23.12 #7: stok muafiyeti, yonetimMi kısa devresi ----------
test("stok: yönetici kullanıcı başı günlük 'su' ve saatlik 'sk' tavanından muaf; IP 'st' tavanı yöneticide de 429; yönetici olmayan 'su'da 429 user", async () => {
  const s = setup({ env: { PEXELS_API_KEY: "pk", GEN_STOCK_USER_PER_DAY: "1", GEN_STOCK_USER_PER_HOUR: "1", GEN_STOCK_IP_PER_DAY: "3" } });
  const f = async function (url) {
    if (this !== undefined) throw new TypeError("Illegal invocation");
    if (String(url).startsWith("https://api.pexels.com/")) return Response.json({ photos: [], total_results: 0, page: 1, per_page: 15 });
    throw new Error("beklenmeyen fetch " + url);
  };
  const ara = async (who, ip) => {
    const req = new Request("https://forms.test/gen/stock?q=ofis", { method: "GET", headers: { authorization: auth(who).auth, "cf-connecting-ip": ip } });
    const res = await generate(req, new URL(req.url), s.env, APP, { waitUntil: () => {} }, { fetch: f });
    return { status: res.status, body: JSON.parse(await res.text()) };
  };
  for (let i = 0; i < 3; i++) assert.equal((await ara("yon", "198.51.100.1")).status, 200, `yönetici ${i + 1}. arama`);
  const ip = await ara("yon", "198.51.100.1");
  assert.deepEqual([ip.status, ip.body.scope], [429, "ip"], "IP tavanı (kötüye kullanım) yöneticide de geçerli");
  assert.equal((await ara("pro", "198.51.100.2")).status, 200);
  const u = await ara("pro", "198.51.100.2");
  assert.deepEqual([u.status, u.body.scope], [429, "user"]);
});

test("yonetimMi: oturum satırında _yonetici varsa D1 sorgusu yok; başka kullanıcı ya da alan yoksa user_perms sorgusu", async () => {
  const { yonetimMi } = await import("./aivideo.js");
  let q = 0;
  const db = { prepare: () => { q++; return { bind: () => ({ first: async () => null }) }; } };
  assert.equal(await yonetimMi({ db, user: { id: 5, _yonetici: 1 } }, 5), true);
  assert.equal(await yonetimMi({ db, acct: { user: { id: 5, _yonetici: 0 } } }, 5), false);
  assert.equal(q, 0, "kısa devre: sorgu yok");
  assert.equal(await yonetimMi({ db, user: { id: 5, _yonetici: 1 } }, 6), false);
  assert.equal(await yonetimMi({ db, user: { id: 5 } }, 5), false);
  assert.equal(q, 2, "başka kullanıcı / alansız oturum: user_perms sorgusu");
});
