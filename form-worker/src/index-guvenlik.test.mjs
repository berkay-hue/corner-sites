// node --test src/index-guvenlik.test.mjs — index.js güvenlik düzeltmeleri: #12 Pages origin listesi, origin https şartı,
// #14 /submit (IP öneki sınırı, atomik sayma+yazma, site başına günlük e-posta tavanı), her yanıtta CSP + nosniff. Ağ yok; D1 yerine node:sqlite + schema.sql.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{constructor(f,t,r){this.from=f;this.to=t;this.raw=r}}", shortCircuit: true };
    return next(spec, ctx);
  },
});

const worker = (await import("./index.js")).default;
const SCHEMA = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");

// D1 benzeri: batch tek işlem, her ifade için RETURNING satırları results'ta döner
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
    try { const out = list.map(s => ({ results: db.prepare(s.sql).all(...s.args).map(r => ({ ...r })), success: true, meta: {} })); db.exec("COMMIT"); return out; }
    catch (e) { db.exec("ROLLBACK"); throw e; }
  };
  return { prepare: sql => stmt(sql), batch };
}

const HOSTS = "saascorner.co,cornergroup.co,socialmediacorner.co,salescorner.co,app.salescorner.co,yalcinberkay.com.tr,brandcorner.co,wishceo.com,app.socialmediacorner.co";
function setup(extra = {}) {
  const raw = new DatabaseSync(":memory:");
  raw.exec(SCHEMA);
  const sent = [];
  const env = { DB: d1(raw), ALLOWED_HOSTS: HOSTS, GEN_SALT: "test-salt", MAIL_FROM: "form@example.test", MAIL_TO: "to@example.test",
    MAIL: { send: async m => { sent.push(m); } }, ...extra };
  return { raw, env, sent };
}

const acao = async (env, origin) => (await worker.fetch(new Request("https://forms.example/submit", { method: "OPTIONS", headers: { origin } }), env, {})).headers.get("access-control-allow-origin");
const submit = (env, { origin = "https://socialmediacorner.co", ip = "203.0.113.7", fields = [["email", "a@b.co"], ["mesaj", "merhaba"]] } = {}) =>
  worker.fetch(new Request("https://forms.example/submit", { method: "POST", headers: { origin, "content-type": "application/json", "cf-connecting-ip": ip }, body: JSON.stringify({ page: "/iletisim", fields }) }), env, {});

// #12 ---------------------------------------------------------------------------------------------------------------

test("#12 Pages: yalnız bizim projelerimiz ve tek etiketli dal önizlemeleri izinli", async () => {
  const { env } = setup();
  for (const o of ["https://web-brandcorner.pages.dev", "https://pr-7.web-brandcorner.pages.dev", "https://web-saascorner.pages.dev",
    "https://abc123.web-socialmediacorner.pages.dev", "https://web-smcapp.pages.dev", "https://abc123.web-smcapp.pages.dev", "https://web-wishceo.pages.dev"])
    assert.equal(await acao(env, o), o, o);
  for (const o of ["https://web-evilx.pages.dev", "https://x.web-evilx.pages.dev", "https://a.b.web-brandcorner.pages.dev", "https://web-app.pages.dev",
    "https://web-smc-app.pages.dev", "https://x.web-smcapp-1a2.pages.dev", "https://evilweb-brandcorner.pages.dev", "https://web-brandcorner.pages.dev.evil.example",
    "https://_x.web-brandcorner.pages.dev", "https://pages.dev"])
    assert.equal(await acao(env, o), null, o);
});

test("#12 PAGES_PROJECTS sabit listenin yerine geçer; sites.js önizlemeleri her zaman izinli", async () => {
  const { env } = setup({ PAGES_PROJECTS: " web-yeni , web-iki" });
  assert.equal(await acao(env, "https://web-yeni.pages.dev"), "https://web-yeni.pages.dev");
  assert.equal(await acao(env, "https://dal.web-iki.pages.dev"), "https://dal.web-iki.pages.dev");
  assert.equal(await acao(env, "https://web-saascorner.pages.dev"), null);
  assert.equal(await acao(env, "https://web-smcapp.pages.dev"), "https://web-smcapp.pages.dev");
  assert.equal(await acao(env, "https://web-brandcorner.pages.dev"), "https://web-brandcorner.pages.dev");
});

test("#12 ALLOWED_HOSTS ve www. eşleşmesi aynen; alt alan adı sızmaz", async () => {
  const { env } = setup();
  assert.equal(await acao(env, "https://socialmediacorner.co"), "https://socialmediacorner.co");
  assert.equal(await acao(env, "https://www.saascorner.co"), "https://www.saascorner.co");
  assert.equal(await acao(env, "https://evil.socialmediacorner.co"), null);
  assert.equal(await acao(env, "https://socialmediacorner.co.evil.example"), null);
  const { env: bos } = setup({ ALLOWED_HOSTS: undefined });
  assert.equal(await acao(bos, "https://socialmediacorner.co"), null);
  assert.equal(await acao(bos, "https://web-saascorner.pages.dev"), "https://web-saascorner.pages.dev");
});

// Origin şeması -----------------------------------------------------------------------------------------------------

test("origin: yerel olmayan her origin https olmalı", async () => {
  const { env } = setup();
  for (const o of ["http://socialmediacorner.co", "http://www.saascorner.co", "http://web-smcapp.pages.dev", "http://pr-1.web-brandcorner.pages.dev", "ftp://socialmediacorner.co", "null"])
    assert.equal(await acao(env, o), null, o);
  const r = await submit(env, { origin: "http://socialmediacorner.co" });
  assert.equal(r.status, 403);
  assert.equal((await r.json()).error, "origin");
});

test("origin: http yalnız DEV_ORIGINS'te yazılı localhost/127.0.0.1 için", async () => {
  const { env } = setup({ DEV_ORIGINS: "http://localhost:8788,http://127.0.0.1:5173,http://evil.example" });
  assert.equal(await acao(env, "http://localhost:8788"), "http://localhost:8788");
  assert.equal(await acao(env, "http://127.0.0.1:5173"), "http://127.0.0.1:5173");
  assert.equal(await acao(env, "http://evil.example"), null);
  assert.equal(await acao(env, "http://localhost:9999"), null);
  const { env: yok } = setup();
  assert.equal(await acao(yok, "http://localhost:8788"), null);
});

// Güvenlik başlıkları (madde 8) ------------------------------------------------------------------------------------

const CSP = "default-src 'none'; frame-ancestors 'none'";
const sec = r => [r.headers.get("content-security-policy"), r.headers.get("x-content-type-options")];

test("başlıklar: /submit JSON, OAuth düz metin hatası, OPTIONS 204/403 ve 404 yanıtlarında CSP + nosniff", async () => {
  const { env } = setup();
  const ok = await submit(env);
  assert.equal(ok.status, 200);
  assert.deepEqual(sec(ok), [CSP, "nosniff"]);
  assert.equal(ok.headers.get("access-control-allow-origin"), "https://socialmediacorner.co");
  const red = await submit(env, { origin: "https://evil.example" });
  assert.equal(red.status, 403);
  assert.deepEqual(sec(red), [CSP, "nosniff"]);
  const get = (path, init) => worker.fetch(new Request(`https://forms.example${path}`, init), env, {});
  for (const path of ["/oauth/nope/callback", "/oauth/youtube/callback", "/oauth/youtube/callback?state=x"]) {
    const r = await get(path);
    assert.match(r.headers.get("content-type"), /^text\/plain/, path);
    assert.ok(r.status >= 400, path);
    assert.deepEqual(sec(r), [CSP, "nosniff"], path);
  }
  const pre = await get("/submit", { method: "OPTIONS", headers: { origin: "https://socialmediacorner.co" } });
  assert.equal(pre.status, 204);
  assert.deepEqual(sec(pre), [CSP, "nosniff"]);
  assert.equal(pre.headers.get("access-control-allow-methods"), "GET, POST, PUT");
  const preRed = await get("/submit", { method: "OPTIONS", headers: { origin: "https://evil.example" } });
  assert.equal(preRed.status, 403);
  assert.deepEqual(sec(preRed), [CSP, "nosniff"]);
  for (const [path, init] of [["/yok"], ["/submit"], ["/rakip/yok", { headers: { origin: "https://socialmediacorner.co" } }]]) {
    const r = await get(path, init);
    assert.equal(r.status, 404, path);
    assert.deepEqual(sec(r), [CSP, "nosniff"], path);
    assert.deepEqual(await r.json(), { ok: false }, path);
  }
});

test("başlıklar: n8n aktarımı (rakip) da başlık alır; gövde ve tür aynen", async () => {
  const { env } = setup({ RAKIP_STATUS: "https://n8n.example/status" });
  const eski = globalThis.fetch;
  globalThis.fetch = async () => new Response("<b>x</b>", { status: 200, headers: { "content-type": "text/html" } });
  try {
    const r = await worker.fetch(new Request("https://forms.example/rakip/status?executionId=1", { headers: { origin: "https://socialmediacorner.co" } }), env, {});
    assert.equal(r.status, 200);
    assert.equal(r.headers.get("content-type"), "text/html");
    assert.deepEqual(sec(r), [CSP, "nosniff"]);
    assert.equal(await r.text(), "<b>x</b>");
  } finally { globalThis.fetch = eski; }
});

// #14 /submit -------------------------------------------------------------------------------------------------------

test("#14 aynı IP'den eşzamanlı 12 gönderim: tam olarak RATE (5) kayıt", async () => {
  const { raw, env, sent } = setup();
  const res = await Promise.all(Array.from({ length: 12 }, () => submit(env)));
  const codes = res.map(r => r.status);
  assert.equal(codes.filter(c => c === 200).length, 5, codes.join(","));
  assert.equal(codes.filter(c => c === 429).length, 7);
  assert.equal(raw.prepare("SELECT count(*) n FROM submissions").get().n, 5);
  assert.equal(sent.length, 5);
});

test("#14 IPv4 /24 öneki 10 dakikada en çok 10 gönderim; başka /24 etkilenmez; reddedilen IP öneki tüketmez", async () => {
  const { raw, env } = setup();
  // aynı IP'den 6. gönderim tam-IP sınırına takılır; önek sayacı geri alınır
  for (let i = 0; i < 5; i++) assert.equal((await submit(env, { ip: "198.51.100.1" })).status, 200);
  assert.equal((await submit(env, { ip: "198.51.100.1" })).status, 429);
  for (let i = 2; i <= 6; i++) assert.equal((await submit(env, { ip: `198.51.100.${i}` })).status, 200, `198.51.100.${i}`);
  assert.equal((await submit(env, { ip: "198.51.100.200" })).status, 429);
  assert.equal((await submit(env, { ip: "::ffff:198.51.100.201" })).status, 429);
  assert.equal((await submit(env, { ip: "198.51.101.1" })).status, 200);
  assert.equal(raw.prepare("SELECT count(*) n FROM submissions").get().n, 11);
});

test("#14 IPv6 /48 öneki 10 gönderimden sonra 429; başka /48 izinli", async () => {
  const { env } = setup();
  for (let i = 1; i <= 10; i++) assert.equal((await submit(env, { ip: `2001:db8:aa:${i.toString(16)}::1` })).status, 200, String(i));
  assert.equal((await submit(env, { ip: "2001:db8:aa:ffff::9" })).status, 429);
  assert.equal((await submit(env, { ip: "2001:db8:ab::1" })).status, 200);
});

test("#14 SUBMIT_MAIL_DAY tavanı: aşan kayıt saklanır, e-posta gitmez; site sayacı ayrı; cron mail_cap satırını denemez", async () => {
  const { raw, env, sent } = setup({ SUBMIT_MAIL_DAY: "2" });
  for (const ip of ["192.0.2.1", "192.0.2.2", "192.0.2.3"]) assert.equal((await submit(env, { ip })).status, 200);
  assert.equal(sent.length, 2);
  const rows = raw.prepare("SELECT site, emailed, error FROM submissions ORDER BY id").all().map(r => ({ ...r }));
  assert.deepEqual(rows.map(r => [r.emailed, r.error]), [[1, null], [1, null], [0, "mail_cap"]]);
  assert.equal((await submit(env, { ip: "192.0.2.4", origin: "https://saascorner.co" })).status, 200);
  assert.equal(sent.length, 3);
  await worker.scheduled({ cron: "0 * * * *" }, env, {});
  assert.equal(sent.length, 3);
  assert.equal(raw.prepare("SELECT count(*) n FROM submissions WHERE error = 'mail_cap' AND emailed = 0").get().n, 1);
});

test("#14 e-posta tavanı: Pages dal etiketi (sahte Origin) değiştirmek tavanı çoğaltmaz; site sütunu ham kalır", async () => {
  const { raw, env, sent } = setup({ SUBMIT_MAIL_DAY: "2" });
  const os = ["https://x1.web-brandcorner.pages.dev", "https://x2.web-brandcorner.pages.dev", "https://x3.web-smcapp.pages.dev", "https://web-saascorner.pages.dev"];
  for (const [i, origin] of os.entries()) assert.equal((await submit(env, { ip: `192.0.2.${20 + i}`, origin })).status, 200, origin);
  assert.equal(sent.length, 2);
  assert.deepEqual(raw.prepare("SELECT site, error FROM submissions ORDER BY id").all().map(r => [r.site, r.error]),
    [["x1.web-brandcorner.pages.dev", null], ["x2.web-brandcorner.pages.dev", null], ["x3.web-smcapp.pages.dev", "mail_cap"], ["web-saascorner.pages.dev", "mail_cap"]]);
  // gerçek alan adının kendi kovası etkilenmez
  assert.equal((await submit(env, { ip: "192.0.2.30", origin: "https://brandcorner.co" })).status, 200);
  assert.equal(sent.length, 3);
});

test("#14 SUBMIT_MAIL_DAY=0 hiç e-posta göndermez; tanımsız/boş varsayılan 200", async () => {
  const z = setup({ SUBMIT_MAIL_DAY: "0" });
  assert.equal((await submit(z.env)).status, 200);
  assert.equal(z.sent.length, 0);
  assert.equal(z.raw.prepare("SELECT error FROM submissions").get().error, "mail_cap");

  for (const v of [undefined, ""]) {
    const d = setup({ SUBMIT_MAIL_DAY: v });
    // 199 hak önceden harcanmış say: 200. e-posta gider, 201. gitmez
    const { genDay, keyOf } = await import("./generate.js");
    const day = genDay(), key = await keyOf(d.env, day, "sm", "socialmediacorner.co");
    d.raw.prepare("INSERT INTO gen_usage (day, key, kind, n) VALUES (?, ?, 'sm', 199)").run(day, key);
    assert.equal((await submit(d.env, { ip: "192.0.2.10" })).status, 200);
    assert.equal((await submit(d.env, { ip: "192.0.2.11" })).status, 200);
    assert.equal(d.sent.length, 1, String(v));
  }
});

test("#14 gen_usage tablosu yoksa sayaçlar atlanır, tam-IP sınırı ve e-posta sürer", async () => {
  const { raw, env, sent } = setup();
  raw.exec("DROP TABLE gen_usage");
  for (let i = 0; i < 5; i++) assert.equal((await submit(env)).status, 200);
  assert.equal((await submit(env)).status, 429);
  assert.equal(sent.length, 5);
});
