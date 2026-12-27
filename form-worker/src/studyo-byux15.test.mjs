// node --test src/studyo-byux15.test.mjs — 27.12 Blog yazısı byux15 (byux YOL §1 koşullu byux15, Berkay B2 onayı 27.12): siteye gerçek meta.
// a) worker (cms.js + göç 0060): POST /app/cms/:id/push gövdesinde isteğe bağlı meta (byux14 draftDesc süzgeci: kontrol / yön / görünmez
//    karakterler boşluk, tek satır, ≤ 160 kod noktası; dize değilse 400 meta) → cms_posts.meta. Gönderimde excerpt = meta || excerptOf(markdown):
//    meta'sız ya da boş meta'lı yazı bugünkü gibi ilk paragraftan özetlenir. Otomatik blog üretimi modelin meta'sını (d.meta) da yazar.
//    Uçtan uca (sahte CMS, gerçek sağlayıcı adaptörü, gerçek ağ yok): WordPress, WordPress.com, Ghost, Webflow, Shopify, HubSpot, Wix,
//    GitHub (statik), IdeaSoft isteğinde meta doğru alana gider. Göç yalnız sütun ekler (eski satır NULL). Dışa aktarmada meta var.
//    İnceleme: saklama (3 gün / 90 gün) meta'yı da boşaltır; panelde başlık/gövde düzenlenince eskiyen meta NULL; WP/WP.com özeti plainText.
// b) studyo-blog-yayin.js (vm + byux9 sahte DOM): push gövdesinde meta (boşsa alan yok); rid anahtarı metayı içerir (aynı meta + ağ hatası →
//    aynı rid; farklı meta → yeni rid); byux4 "Gönderildi" kalıcılığı ve byux7 "Önceki sürüm gönderildi" notu meta değişimini de kapsar; önerilen
//    meta düzenlenmediyse içerik özeti eskisiyle bayt bayt aynı (meta gitmeden önce yazılmış kayıtlar "Gönderildi" kalır); byux9 ara ipucu kalktı,
//    yerinde yalnız kapak notu. studyo-blog.js köprüsü kimlikMeta (üretimin önerdiği meta) verir.
// c) ?v: studyo-blog.js güncel sürüm (byux15 f29, byux16 f30), studyo-blog-yayin.js f16 (Blog TR + EN); eski sürüm hiçbir HTML'de yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { createHash } from "node:crypto";
import vm from "node:vm";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };

const { platform } = await import("./platform.js");
const { cmsTick } = await import("./cms.js");
const { PROVIDERS } = await import("./cms-providers.js");
const { draftDesc } = await import("./generate.js");
const { encrypt } = await import("./oauth.js");

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans"].map((n) => read(`../migrations/${n}.sql`));
const MIG = read("../migrations/0060_cms_posts_meta.sql");
const CMS = ["0019_cms", "0021_cms_send_now"].map((n) => read(`../migrations/${n}.sql`)).join("\n");
const bekle = (ms = 0) => new Promise((r) => setTimeout(r, ms));

/* ---------- a) worker ---------- */
function d1(db) {
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map((r) => ({ ...r })) }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; },
    raw: () => ({ sql, args }),
  });
  const batch = async (list) => {
    db.exec("BEGIN");
    try {
      const out = list.map((s) => {
        const { sql, args } = s.raw(), p = db.prepare(sql);
        if (p.columns().length) return { results: p.all(...args).map((r) => ({ ...r })), meta: {} };
        const i = p.run(...args);
        return { results: [], meta: { changes: Number(i.changes) } };
      });
      db.exec("COMMIT");
      return out;
    } catch (e) { db.exec("ROLLBACK"); throw e; }
  };
  return { prepare: (sql) => stmt(sql), batch };
}
const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co";
const hash = (t) => createHash("sha256").update(t).digest("hex");
const tok = (ch) => ch.repeat(43);
function freshDb({ gocu = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of BASE) db.exec(m);
  db.exec(CMS);
  if (gocu) db.exec(MIG);
  const uid = Number(db.prepare("INSERT INTO users (site, email, name, role, pass, plan) VALUES (?, 'a@ornek.test', 'a', 'brand', 'x', 'pro')").run(SMC).lastInsertRowid);
  db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(tok("A")), uid);
  return db;
}
const ENV = {
  PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1", CMS_ENABLED: "1", OAUTH_TOKEN_KEY: Buffer.alloc(32, 7).toString("base64"),
  GEN_ENABLED: "1", ANTHROPIC_API_KEY: "test", GEN_SALT: "salt", TURNSTILE_SECRET: "t", GEN_MODEL: "m", CMS_LEAD_HOURS: "0",
};
function setup(db = freshDb()) {
  const env = { DB: d1(db), ...ENV };
  const call = async (method, path, { body } = {}) => {
    const headers = { "cf-connecting-ip": "10.0.0.1", "content-type": "application/json", authorization: `Bearer ${tok("A")}` };
    const req = new Request(`https://forms.test${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await platform(req, new URL(req.url), env, APP, async () => {});
    return { status: res.status, body: await res.json() };
  };
  return { db, env, call };
}
/* Sahte CMS: sitesi doğrudan yazılır (probe yok), anahtarlar gerçek şifrelemeyle */
async function siteEkle(env, db, platform, config, creds, extra = {}) {
  return Number(db.prepare(`INSERT INTO cms_sites (user_id, site, platform, label, base_url, config, secret_box, state, lang, days, hour, next_run_at)
    VALUES (1, ?, ?, ?, 'https://ornek.com', ?, ?, 'aktif', ?, '[2]', 10, NULL)`)
    .run(SMC, platform, platform, JSON.stringify(config), await encrypt(env, JSON.stringify(creds)), extra.lang || "tr").lastInsertRowid);
}
let ridN = 0;
const rid = () => `00000000-0000-4000-8000-${String(++ridN).padStart(12, "0")}`;
const MD = "## Giriş\n\nİlk paragraf **kalın** ve [bağlantılı](https://ornek.com/a) bir cümle.\n\n## Bölüm\n\nİkinci paragraf.";
const ILK_PARAGRAF = "İlk paragraf kalın ve bağlantılı bir cümle.";
const META = "B2B şirketler için içerik stratejisi: hedef kitle, kanal ve ölçüm adımlarıyla uygulanabilir bir yol haritası.";
const NO_NET = async () => { throw new Error("ağ yok"); };
/* hubspot.push yakalanır (cms.test.mjs stubPush deseni); asıl adaptör bir kez saklanır (aynı testte birden çok yakalama da onu geri koyar) */
const HS_PUSH = PROVIDERS.hubspot.push;
function yakala(t) {
  const got = [];
  PROVIDERS.hubspot.push = async (post, opt) => { got.push({ post, mode: opt.mode }); return { ok: true, remote_id: "9", url: "https://ornek.com/yazi" }; };
  t.after(() => { PROVIDERS.hubspot.push = HS_PUSH; });
  return got;
}
const HS = { blog_paths: { 111: "blog" }, blog: "111", author: "222" };

test("a1) push meta → cms_posts.meta; gönderimde sağlayıcıya özet (excerpt) = meta (ilk paragraf değil); hak harcanmaz", async (t) => {
  const got = yakala(t);
  const { db, env, call } = setup();
  const s = await siteEkle(env, db, "hubspot", HS, { api_key: "k" });
  const r = await call("POST", `/app/cms/${s}/push`, { body: { rid: rid(), title: "Başlık", markdown: MD, meta: `  ${META}  ` } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(db.prepare("SELECT meta FROM cms_posts WHERE id = ?").get(r.body.post.id).meta, META);
  assert.ok(!("meta" in r.body.post), "postOut alanları aynen (meta yanıtta yok)");
  const out = await cmsTick({ ...env, GEN_ENABLED: "0" }, NO_NET, { log: () => {} });
  assert.equal(out.pushed, 1, JSON.stringify(out));
  assert.equal(got[0].post.excerpt, META);
  assert.equal(got[0].post.markdown, MD);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM gen_month").get().n, 0);
});

test("a2) meta yok / boş / yalnız boşluk / null / görünmez karakterler → NULL; özet bugünkü gibi ilk paragraftan (excerptOf)", async (t) => {
  for (const meta of [undefined, "", "   ", null, "\u200b\u2066\n\t"]) {
    const got = yakala(t);
    const { db, env, call } = setup();
    const s = await siteEkle(env, db, "hubspot", HS, { api_key: "k" });
    const body = { rid: rid(), title: "Başlık", markdown: MD };
    if (meta !== undefined) body.meta = meta;
    const r = await call("POST", `/app/cms/${s}/push`, { body });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(db.prepare("SELECT meta FROM cms_posts").get().meta, null, JSON.stringify(meta));
    await cmsTick({ ...env, GEN_ENABLED: "0" }, NO_NET, { log: () => {} });
    assert.equal(got.at(-1).post.excerpt, ILK_PARAGRAF, JSON.stringify(meta));
  }
});

test("a3) süzgeç draftDesc ile aynı: kontrol / satır ayırıcı / yön karakterleri boşluk, tek satır; > 160 kod noktası kesilir (emoji bölünmez)", async () => {
  const { db, env, call } = setup();
  const s = await siteEkle(env, db, "hubspot", HS, { api_key: "k" });
  const ham = "Satır\nbir\u2028iki\u202e ters\u0007 zil  \t sekme \u200bgörünmez";
  const r1 = await call("POST", `/app/cms/${s}/push`, { body: { rid: rid(), title: "A", markdown: MD, meta: ham } });
  assert.equal(db.prepare("SELECT meta FROM cms_posts WHERE id = ?").get(r1.body.post.id).meta, "Satır bir iki ters zil sekme görünmez");
  assert.equal(db.prepare("SELECT meta FROM cms_posts WHERE id = ?").get(r1.body.post.id).meta, draftDesc(ham));
  const uzun = "😀".repeat(170);
  const r2 = await call("POST", `/app/cms/${s}/push`, { body: { rid: rid(), title: "B", markdown: MD, meta: uzun } });
  const m = db.prepare("SELECT meta FROM cms_posts WHERE id = ?").get(r2.body.post.id).meta;
  assert.equal(Array.from(m).length, 160); assert.equal(m, "😀".repeat(160));
  /* istemcinin maxlength 160 (UTF-16) metni her zaman sığar: kesilmez */
  const tam = "a".repeat(160);
  const r3 = await call("POST", `/app/cms/${s}/push`, { body: { rid: rid(), title: "C", markdown: MD, meta: tam } });
  assert.equal(db.prepare("SELECT meta FROM cms_posts WHERE id = ?").get(r3.body.post.id).meta, tam);
});

test("a4) meta dize değilse 400 bad_input {field: meta}; satır ve günlük gönderim sayacı yazılmaz", async () => {
  const { db, env, call } = setup();
  const s = await siteEkle(env, db, "hubspot", HS, { api_key: "k" });
  for (const meta of [5, true, {}, ["a"]]) {
    const r = await call("POST", `/app/cms/${s}/push`, { body: { rid: rid(), title: "A", markdown: MD, meta } });
    assert.deepEqual([r.status, r.body.error, r.body.field], [400, "bad_input", "meta"], JSON.stringify(meta));
  }
  assert.equal(db.prepare("SELECT COUNT(*) n FROM cms_posts").get().n, 0);
  assert.equal(db.prepare("SELECT COALESCE(SUM(n), 0) n FROM gen_usage WHERE kind = 'cs'").get().n, 0);
});

test("a5) aynı rid farklı meta ile gelirse ilk satır döner (idempotent; meta değişmez, ikinci satır yok)", async () => {
  const { db, env, call } = setup();
  const s = await siteEkle(env, db, "hubspot", HS, { api_key: "k" });
  const r0 = rid();
  const a = await call("POST", `/app/cms/${s}/push`, { body: { rid: r0, title: "A", markdown: MD, meta: "Birinci." } });
  const b = await call("POST", `/app/cms/${s}/push`, { body: { rid: r0, title: "A", markdown: MD, meta: "İkinci." } });
  assert.equal(b.body.post.id, a.body.post.id);
  assert.deepEqual(db.prepare("SELECT meta FROM cms_posts").all().map((x) => x.meta), ["Birinci."]);
});

const llm = (draft) => async () => new Response(JSON.stringify({
  stop_reason: "end_turn", model: "m", usage: {}, content: [{ type: "text", text: JSON.stringify({ drafts: [draft] }) }],
}), { status: 200, headers: { "content-type": "application/json" } });

test("a6) Otomatik blog üretimi modelin meta'sını yazar (draftDesc); sonraki tikte sağlayıcıya özet = meta. Süzgeçten boş çıkan meta NULL → ilk paragraf", async (t) => {
  /* llm.js SPECS.blog meta alanını zorunlu tutar (meta'sız yanıt llm_fail); boş kalabilen tek yol yalnız görünmez karakterli meta */
  for (const [ham, beklenen] of [[`  ${META}\u2066 `, META], ["\u200b\u2066\u200b", null]]) {
    const got = yakala(t);
    const { db, env, call } = setup();
    const s = await siteEkle(env, db, "hubspot", HS, { api_key: "k" });
    const r = await call("POST", `/app/cms/${s}/run`, { body: { rid: rid() } });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    const d = { angle: "blog", title: "Üretilen Başlık", meta: ham, text: MD };
    const o1 = await cmsTick(env, llm(d), { log: () => {} });
    assert.equal(o1.produced, 1, JSON.stringify(ham) + " " + JSON.stringify(db.prepare("SELECT state, last_error FROM cms_posts").all()));
    const p = db.prepare("SELECT state, meta FROM cms_posts WHERE id = ?").get(r.body.post.id);
    assert.deepEqual({ ...p }, { state: "hazir", meta: beklenen === null ? null : beklenen.trim() }, JSON.stringify(ham));
    const o2 = await cmsTick({ ...env, GEN_ENABLED: "0" }, NO_NET, { log: () => {} });
    assert.equal(o2.pushed, 1, JSON.stringify(o2));
    assert.equal(got.at(-1).post.excerpt, beklenen ?? ILK_PARAGRAF);
  }
});

test("a7) göç 0060 yalnız sütun ekler: eski satır (meta NULL) bugünkü gibi; göçten önce yazılmış satır göçten sonra da gönderilir", async (t) => {
  assert.match(MIG, /^ALTER TABLE cms_posts ADD COLUMN meta TEXT;$/m);
  assert.equal(MIG.split("\n").filter((l) => l.trim() && !l.startsWith("--")).length, 1, "tek deyim");
  assert.match(MIG, /npx wrangler d1 migrations apply corner-forms --remote/);
  const got = yakala(t);
  const db = freshDb({ gocu: false });
  const { env } = setup(db);
  const s = await siteEkle(env, db, "hubspot", HS, { api_key: "k" });
  db.prepare("INSERT INTO cms_posts (cms_site_id, user_id, slot, state, title, markdown, mode, send_now, next_try_at) VALUES (?, 1, 'manual:x', 'hazir', 'Eski', ?, 'draft', 1, datetime('now'))").run(s, MD);
  db.exec(MIG);
  assert.equal(db.prepare("SELECT meta FROM cms_posts").get().meta, null);
  const o = await cmsTick({ ...env, GEN_ENABLED: "0" }, NO_NET, { log: () => {} });
  assert.equal(o.pushed, 1, JSON.stringify(o));
  assert.equal(got[0].post.excerpt, ILK_PARAGRAF);
});

test("a8) dışa aktarma (/app/export) cms_posts satırında meta'yı verir", async () => {
  const { db, env, call } = setup();
  const s = await siteEkle(env, db, "hubspot", HS, { api_key: "k" });
  await call("POST", `/app/cms/${s}/push`, { body: { rid: rid(), title: "A", markdown: MD, meta: META } });
  const e = await call("GET", "/app/export");
  assert.equal(e.status, 200, JSON.stringify(e.body).slice(0, 200));
  assert.equal(e.body.cms_posts[0].meta, META);
});

/* Sahte CMS uçtan uca: gerçek adaptör, sahte ağ. Her istek yakalanır; yanıtlar yayın akışının sonuna dek gitmesine yetecek kadar */
const GHOST_KEY = "6489a1b2c3d4e5f6a7b8c9d0:" + "0123456789abcdef".repeat(4);
const SAGLAYICI = [
  ["wordpress", { site_url: "https://ornek.com/", api_root: "https://ornek.com/wp-json/", username: "editor" }, { app_password: "p" },
    (b) => b.excerpt],
  ["wpcom", { blog_id: "555" }, { access_token: "wptok" }, (b) => b.excerpt],
  ["ghost", { admin_url: "https://blog.ornek.com", accept_version: "v6.0" }, { admin_key: GHOST_KEY }, (b) => b.posts?.[0]?.custom_excerpt],
  ["webflow", { site_id: "site1", collection: "col1", body_field: "post-body", summary_field: "ozet" }, { api_token: "wf" }, (b) => b.fieldData?.ozet ?? b.items?.[0]?.fieldData?.ozet],
  ["shopify", { shop: "magaza.myshopify.com", mode: "legacy", author_name: "Ayşe", blog: "gid://shopify/Blog/1" }, { access_token: "shpat" },
    (b) => (b.variables?.article?.summary || "").replace(/^<p>|<\/p>$/g, "")],
  ["hubspot", HS, { api_key: "k" }, (b) => b.metaDescription],
  ["wix", { site_id: "12345678-1234-1234-1234-123456789abc", author: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee" }, { api_key: "IST.x" }, (b) => b.draftPost?.excerpt],
  ["github", { owner: "acme", repo: "site", branch: "main", ssg: "hugo", path_template: "content/posts/{slug}.md" }, { token: "ghp_x" },
    (b) => { const c = b.content && Buffer.from(b.content, "base64").toString("utf8"); const m = c && /^description: (".*")$/m.exec(c); return m ? JSON.parse(m[1]) : undefined; }],
  ["ideasoft", { store: "magaza.com", client_id: "cid9", category: "3", category_titles: { 3: "Haberler" } },
    { client_secret: "s", access_token: "a", refresh_token: "r", token_exp: Date.now() + 3600e3 }, (b) => b.metaDescription],
];
function sahteCms() {
  const calls = [];
  const f = async (url, init = {}) => {
    const u = String(url), m = (init.method || "GET").toUpperCase();
    let body = null;
    try { body = init.body == null ? null : JSON.parse(typeof init.body === "string" ? init.body : new TextDecoder().decode(init.body)); } catch { body = null; }
    calls.push({ u, m, body });
    const j = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });
    if (/graphql/.test(u)) return j({ data: { articleCreate: { article: { id: "gid://shopify/Article/9", handle: "h", isPublished: false }, userErrors: [] } } });
    if (/api\.github\.com/.test(u) && m === "GET") return j({ object: { sha: "abc" } });
    if (/api\.github\.com/.test(u)) return j({ content: { html_url: "https://github.com/acme/site/blob/main/x.md", sha: "1" }, commit: { sha: "2" } }, 201);
    if (/wix/.test(u)) return j({ draftPost: { id: "d1", url: { base: "https://ornek.com", path: "/post/x" } } });
    if (/webflow/.test(u)) return j({ id: "it1", items: [{ id: "it1" }] });
    if (/ghost/.test(u)) return j({ posts: [{ id: "g1", url: "https://blog.ornek.com/x/" }] }, 201);
    return j({ id: 9, ID: 9, link: "https://ornek.com/x", URL: "https://ornek.com/x", url: "https://ornek.com/x", absolute_url: "https://ornek.com/x" }, 201);
  };
  f.calls = calls;
  return f;
}

test("a9) sahte CMS uçtan uca: push meta → cmsTick → gerçek adaptör; meta her sağlayıcının özet / meta alanına gider (ilk paragraf değil)", async () => {
  for (const [ad, config, creds, alan] of SAGLAYICI) {
    const { db, env, call } = setup();
    const s = await siteEkle(env, db, ad, config, creds);
    const r = await call("POST", `/app/cms/${s}/push`, { body: { rid: rid(), title: "İçerik Stratejisi", markdown: MD, meta: META } });
    assert.equal(r.status, 200, ad + " " + JSON.stringify(r.body));
    const f = sahteCms();
    await cmsTick({ ...env, GEN_ENABLED: "0" }, f, { log: () => {} });
    const degerler = f.calls.map((c) => c.body && alan(c.body)).filter((x) => x != null && x !== "");
    assert.ok(degerler.length >= 1, `${ad}: istek yakalanmadı ${JSON.stringify(f.calls.map((c) => c.m + " " + c.u))}`);
    assert.ok(degerler.includes(META), `${ad}: ${JSON.stringify(degerler)}`);
    assert.ok(!f.calls.some((c) => c.body && JSON.stringify(c.body).includes("İlk paragraf kalın ve bağlantılı bir cümle.")) || ad === "github",
      `${ad}: özet ilk paragraftan türetilmedi`);
  }
});

test("a10) HubSpot metaDescription 155'te keser (sağlayıcı kuralı, değişmedi); IdeaSoft 160; özet alanları (postSummary, excerpt) meta'nın tamamı", async () => {
  const uzun = ("Kurumsal içerik stratejisi ".repeat(8)).trim().slice(0, 158);
  for (const [ad, beklenen] of [["hubspot", (m) => m.length <= 155 && m.endsWith("…")], ["ideasoft", (m) => m === uzun]]) {
    const [, config, creds, alan] = SAGLAYICI.find((x) => x[0] === ad);
    const { db, env, call } = setup();
    const s = await siteEkle(env, db, ad, config, creds);
    await call("POST", `/app/cms/${s}/push`, { body: { rid: rid(), title: "Başlık", markdown: MD, meta: uzun } });
    const f = sahteCms();
    await cmsTick({ ...env, GEN_ENABLED: "0" }, f, { log: () => {} });
    const b = f.calls.map((c) => c.body).find((x) => x && alan(x));
    assert.ok(beklenen(alan(b)), `${ad}: ${alan(b)}`);
    if (ad === "hubspot") assert.equal(b.postSummary, `<p>${uzun}</p>`);
    if (ad === "ideasoft") assert.equal(b.excerpt, uzun);
  }
});

test("a12) saklama (KVKK 3 gün sözü): keepDays (3 gün) ve cmsPurge (90 gün) gövdeyle birlikte meta'yı da boşaltır; süren iş ve yeni satır dokunulmaz", async () => {
  const { keepDays } = await import("./platform.js");
  const { cmsPurge } = await import("./cms.js");
  const { db, env } = setup();
  const s = await siteEkle(env, db, "hubspot", HS, { api_key: "k" });
  const ekle = (slot, state, created, updated) => Number(db.prepare(`INSERT INTO cms_posts (cms_site_id, user_id, slot, state, title, markdown, meta, mode, created_at, updated_at)
    VALUES (?, 1, ?, ?, 'T', ?, ?, 'draft', datetime('now', ?), datetime('now', ?))`).run(s, slot, state, MD, META, created, updated).lastInsertRowid);
  const eski = ekle("a", "yayinlandi", "-5 days", "-4 days"), yeni = ekle("b", "yayinlandi", "-1 days", "-1 days");
  const suren = ekle("c", "gonderiliyor", "-5 days", "-4 days"), cokEski = ekle("d", "hazir", "-100 days", "-1 days");
  const oku = (id) => ({ ...db.prepare("SELECT markdown, meta FROM cms_posts WHERE id = ?").get(id) });
  db.exec("CREATE TABLE IF NOT EXISTS drafts (id INTEGER PRIMARY KEY, created_at TEXT)");
  await keepDays(env);
  assert.deepEqual(oku(eski), { markdown: null, meta: null });
  assert.deepEqual(oku(yeni), { markdown: MD, meta: META });
  assert.deepEqual(oku(suren), { markdown: MD, meta: META });
  assert.equal(await cmsPurge(env), 1);
  assert.deepEqual(oku(cokEski), { markdown: null, meta: null });
  assert.deepEqual(oku(yeni), { markdown: MD, meta: META });
});

test("a13) Otomatik blog panelinde başlık ya da gövde düzenlenince eskiyen meta NULL olur (özet düzenlenen ilk paragraftan); ikisi aynı kalırsa meta korunur", async (t) => {
  const YENI_MD = "## Giriş\n\nDüzeltilmiş ilk paragraf.";
  for (const [ad, body, beklenenMeta, beklenenOzet] of [
    ["aynı", { title: "Başlık", markdown: MD }, META, META],
    ["gövde", { title: "Başlık", markdown: YENI_MD }, null, "Düzeltilmiş ilk paragraf."],
    ["başlık", { title: "Yeni başlık", markdown: MD }, null, ILK_PARAGRAF],
  ]) {
    const got = yakala(t);
    const { db, env, call } = setup();
    const s = await siteEkle(env, db, "hubspot", HS, { api_key: "k" });
    const r = await call("POST", `/app/cms/${s}/push`, { body: { rid: rid(), title: "Başlık", markdown: MD, meta: META } });
    const e = await call("POST", `/app/cmsposts/${r.body.post.id}/edit`, { body });
    assert.equal(e.status, 200, ad + " " + JSON.stringify(e.body));
    assert.equal(db.prepare("SELECT meta FROM cms_posts WHERE id = ?").get(r.body.post.id).meta, beklenenMeta, ad);
    await cmsTick({ ...env, GEN_ENABLED: "0" }, NO_NET, { log: () => {} });
    assert.equal(got.at(-1).post.excerpt, beklenenOzet, ad);
  }
});

test("a14) WordPress ve WordPress.com özetinde meta düz metin (öteki sağlayıcılar gibi plainText): etiket gitmez; ilk paragraf özeti aynen", async () => {
  const etiketli = "Kısa <b>kalın</b> özet <script>x</script> & A < B";
  for (const ad of ["wordpress", "wpcom"]) {
    const [, config, creds, alan] = SAGLAYICI.find((x) => x[0] === ad);
    for (const [meta, beklenen] of [[etiketli, "Kısa kalın özet x & A < B"], [undefined, ILK_PARAGRAF]]) {
      const { db, env, call } = setup();
      const s = await siteEkle(env, db, ad, config, creds);
      const body = { rid: rid(), title: "Başlık", markdown: MD };
      if (meta !== undefined) body.meta = meta;
      await call("POST", `/app/cms/${s}/push`, { body });
      const f = sahteCms();
      await cmsTick({ ...env, GEN_ENABLED: "0" }, f, { log: () => {} });
      const b = f.calls.map((c) => c.body).find((x) => x && alan(x));
      assert.equal(alan(b), beklenen, ad);
    }
  }
});

test("a11) CPU: push gövdesi meta süzgeci ve gönderimde özet seçimi en kötü girdide mikro saniyeler (istek sınırı 10 ms)", () => {
  const kotu = ("\u0007a\u202e\u200b".repeat(400)).slice(0, 1600);
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 1000; i++) draftDesc(kotu);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 1000;
  assert.ok(ms < 0.5, `draftDesc ortalama ${ms.toFixed(4)} ms`);
});

/* ---------- b) istemci (studyo-blog-yayin.js) ---------- */
const SITE = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, SITE), "utf8");
const Y = oku("assets/studyo-blog-yayin.js"), BJ = oku("assets/studyo-blog.js");
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");

function bilesik(s) {
  const m = { etiket: null, id: null, sinif: [], oz: [] };
  const re = /([a-zA-Z][\w-]*)|#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/g;
  let x; while ((x = re.exec(s))) { if (x[1]) m.etiket = x[1].toUpperCase(); else if (x[2]) m.id = x[2]; else if (x[3]) m.sinif.push(x[3]); else m.oz.push([x[4], x[5]]); }
  return m;
}
function uyar(e, m) {
  if (e.tagName === "#TEXT") return false;
  if (m.etiket && e.tagName !== m.etiket) return false;
  if (m.id && e.id !== m.id) return false;
  for (const c of m.sinif) if (!e.sinifVar(c)) return false;
  for (const [k, v] of m.oz) { const a = e.getAttribute(k); if (a == null || (v != null && a !== v)) return false; }
  return true;
}
class E {
  constructor(tag, doc) { this.tagName = String(tag).toUpperCase(); this.doc = doc; this.className = ""; this.cocuk = []; this.attrs = {}; this.hidden = false; this.parentNode = null; this.dinle = {}; this._t = ""; this.id = ""; this.value = ""; this.checked = false; this.style = { setProperty() {} }; }
  get textContent() { return this._t + this.cocuk.map((c) => c.textContent).join(""); }
  set textContent(v) { this._t = String(v == null ? "" : v); this.cocuk.forEach((c) => { c.parentNode = null; }); this.cocuk = []; }
  get firstChild() { return this.cocuk[0] || null; }
  get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return x === this.doc.body; }
  get classList() { const e = this; return { add: (k) => { if (!e.sinifVar(k)) e.className = (e.className + " " + k).trim(); }, remove: (k) => { e.className = e.className.split(/\s+/).filter((x) => x !== k).join(" "); }, toggle: (k, v) => { (v ?? !e.sinifVar(k)) ? e.classList.add(k) : e.classList.remove(k); }, contains: (k) => e.sinifVar(k) }; }
  sinifVar(k) { return String(this.className).split(/\s+/).includes(k); }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.cocuk.push(c); return c; }
  insertBefore(c, ref) { if (!ref) return this.appendChild(c); if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.cocuk.splice(this.cocuk.indexOf(ref), 0, c); return c; }
  removeChild(c) { this.cocuk = this.cocuk.filter((x) => x !== c); c.parentNode = null; return c; }
  get nextSibling() { const p = this.parentNode; if (!p) return null; return p.cocuk[p.cocuk.indexOf(this) + 1] || null; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "id") this.id = String(v); }
  getAttribute(k) { if (k === "id") return this.id || null; if (k === "class") return this.className; return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return this.getAttribute(k) != null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  dispatchEvent(ev) { const o = { type: ev.type, target: this, preventDefault() {} }; (this.dinle[ev.type] || []).forEach((f) => f(o)); return true; }
  click() { this.dispatchEvent({ type: "click" }); }
  focus() { this.doc.activeElement = this; }
  contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; }
  closest(sel) { const m = bilesik(sel); for (let x = this; x && x.tagName; x = x.parentNode) if (uyar(x, m)) return x; return null; }
  hepsi() { return this.cocuk.flatMap((c) => [c, ...c.hepsi()]); }
  querySelectorAll(sel) {
    const parca = sel.trim().split(/\s+/).map(bilesik);
    return this.hepsi().filter((e) => {
      if (!uyar(e, parca[parca.length - 1])) return false;
      let i = parca.length - 2;
      for (let x = e.parentNode; x && i >= 0 && x !== this.parentNode; x = x.parentNode) if (x.tagName && uyar(x, parca[i])) i--;
      return i < 0;
    });
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}
function belge(en) {
  const doc = { activeElement: null };
  doc.body = new E("body", doc);
  doc.documentElement = new E("html", doc); doc.documentElement.setAttribute("lang", en ? "en" : "tr");
  doc.createElement = (t) => new E(t, doc);
  doc.createElementNS = (_ns, t) => new E(t, doc);
  doc.createTextNode = (t) => { const x = new E("#text", doc); x._t = String(t); return x; };
  doc.getElementById = (id) => doc.body.querySelector("#" + id);
  doc.querySelector = (s) => doc.body.querySelector(s);
  doc.querySelectorAll = (s) => doc.body.querySelectorAll(s);
  doc.addEventListener = () => {}; doc.removeEventListener = () => {};
  return doc;
}
const yap = (doc) => (tag, cls, metin) => { const e = new E(tag, doc); if (cls) e.className = cls; if (metin != null) e.textContent = metin; return e; };
function ekle(doc, ana, tanim, cocuklar = []) {
  const m = /^(\w+)(?:#([\w-]+))?((?:\.[\w-]+)*)$/.exec(tanim);
  const e = new E(m[1], doc); if (m[2]) e.id = m[2]; if (m[3]) e.className = m[3].slice(1).replace(/\./g, " ");
  ana.appendChild(e); cocuklar.forEach((c) => (typeof c === "string" ? ekle(doc, e, c) : ekle(doc, e, c[0], c[1]))); return e;
}
function depoYap() {
  const m = new Map();
  return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => m.delete(k) };
}
const KAYIT = "studyo-blog-gonderim";
function yanit(status, data) { return Promise.resolve({ ok: status < 400, status, text: async () => JSON.stringify(data) }); }
const SITE1 = (en) => ({ id: 1, platform: "wordpress", provider: "wordpress", label: "Kuzey", base_url: "https://kuzey.com", state: "aktif", lang: en ? "en" : "tr" });
/* kopru.kimlikMeta: undefined → köprüde yok (eski studyo-blog.js) */
async function kurY({ en = false, push = [], kopru = {}, ls, ck = true, kimlikYok = false } = {}) {
  const doc = belge(en), el = yap(doc), b = doc.body;
  const meta = ekle(doc, b, "meta"); meta.setAttribute("name", "api-base"); meta.setAttribute("content", "https://api.test");
  const ana = ekle(doc, b, "div.bl-sayfa", [["div.bl-ana", ["div.bl-okur", "div.bl-dok"]]]).querySelector(".bl-ana");
  const k = { durum: [], istek: [], onay: [], pano: [] };
  const durum = { id: 5, baslik: "Başlık", meta: "Önerilen açıklama.", ilkMeta: "Önerilen açıklama.", govde: "Metin", kapak: null, ...kopru };
  const blogKopru = { hazir: () => true, baslik: () => durum.baslik, kimlik: () => "Başlık", meta: () => durum.meta, md: () => "# " + durum.baslik + "\n\n" + durum.govde,
    govde: () => durum.govde, kapak: () => durum.kapak, taslakId: () => durum.id, isaret: () => 0, yenile: null };
  if (!kimlikYok) blogKopru.kimlikMeta = () => durum.ilkMeta;
  const S = { T: (tr, e) => (en ? e : tr), el, oturumJeton: () => "t".repeat(43), durum: (m) => k.durum.push(m),
    kopyala: (t, ok) => { k.pano.push(t); ok(); }, blogKopru };
  const pq = push.slice();
  const fetch = (u, o) => {
    k.istek.push({ u, o, govde: o.body ? JSON.parse(o.body) : null });
    if (o.method === "GET") return yanit(200, { ok: true, providers: [{ id: "wordpress", name: "WordPress" }], sites: [SITE1(en)], posts: [] });
    const r = pq.length ? pq.shift() : [200, { ok: true }];
    if (r === "ag") return Promise.reject(new TypeError("Failed to fetch"));
    return yanit(r[0], r[1]);
  };
  const ctx = { Studyo: S, document: doc, fetch, setTimeout, clearTimeout, Promise, Date, JSON, Array, Math, String, Number, Object, RegExp, URL, encodeURIComponent, Uint8Array, crypto: globalThis.crypto };
  ctx.window = ctx; ctx.open = () => null; ctx.HTMLDialogElement = class { showModal() {} };
  if (ls) ctx.localStorage = ls;
  if (ck) ctx.ck = { onayla(o) { k.onay.push(o.baslik); return Promise.resolve(true); } };
  vm.createContext(ctx); vm.runInContext(Y, ctx); await bekle(5);
  const kart = ana.querySelector("#bl-yayin");
  const $ = (s) => kart.querySelector(s);
  const gb = () => $("button.bl-yy-gonder");
  const gonder = async () => { gb().click(); await bekle(50); };
  const post = () => k.istek.filter((x) => x.o.method === "POST");
  const yenile = async (o) => { Object.assign(durum, o); S.blogKopru.yenile(); await bekle(5); };
  return { k, kart, $, gb, gonder, post, yenile, durum, cikti: () => $(".bl-yy-cikti") };
}
const etiket = (y) => y.gb().querySelector("span").textContent;
const pasifMi = (y) => y.gb().getAttribute("aria-disabled") === "true";
const fark = (y) => y.cikti().querySelector(".bl-yy-cikti-fark");

test("b1) push gövdesinde meta (boşluklar teke, uçlar kırpılır); meta boşsa alan hiç gitmez (sunucu özeti ilk paragraftan yapar) (TR + EN)", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en, kopru: { meta: "  Önerilen   açıklama. " } });
    await y.gonder();
    assert.deepEqual(y.post()[0].govde.meta, "Önerilen açıklama.");
    assert.deepEqual(Object.keys(y.post()[0].govde).sort(), ["markdown", "meta", "mode", "rid", "title"]);
    const z = await kurY({ en, kopru: { meta: "", ilkMeta: "" } });
    await z.gonder();
    assert.ok(!("meta" in z.post()[0].govde), "boş meta gönderilmez");
    const w = await kurY({ en, kopru: { meta: "   " } });
    await w.gonder();
    assert.ok(!("meta" in w.post()[0].govde), "yalnız boşluk da gönderilmez");
  }
});

test("b2) rid anahtarı metayı içerir: ağ hatasından sonra aynı meta → aynı rid; meta değişince yeni rid (ikinci yazı)", async () => {
  const y = await kurY({ push: ["ag", "ag", [200, { ok: true }]] });
  await y.gonder();
  const r1 = y.post()[0].govde.rid;
  await y.gonder();
  assert.equal(y.post()[1].govde.rid, r1, "aynı içerik + aynı meta: aynı rid");
  await y.yenile({ meta: "Düzenlenmiş açıklama." });
  await y.gonder();
  assert.notEqual(y.post()[2].govde.rid, r1, "farklı meta: yeni rid");
  assert.equal(y.post()[2].govde.meta, "Düzenlenmiş açıklama.");
  assert.match(yorumsuz(Y), /var an=\[si\.s\.id,mode,at\|\|'',baslik,md\.length,basit\(md\),govde\.cover_url\|\|'',ic\.m\.length,basit\(ic\.m\)\]\.join\('\|'\);/);
});

test("b3) 'Gönderildi' meta değişimini kapsar: meta düzenlenince düğme açılır + 'Önceki sürüm gönderildi' notu; tıklayınca yeniden gönderim sorulur ve yeni meta gider; gönderilen metaya dönünce yine 'Gönderildi' (TR + EN)", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en, ls: depoYap() });
    await y.gonder();
    assert.equal(etiket(y), en ? "Sent" : "Gönderildi"); assert.equal(pasifMi(y), true);
    await y.yenile({ meta: "Daha iyi bir açıklama." });
    assert.equal(pasifMi(y), false); assert.equal(etiket(y), en ? "Send as draft" : "Taslak olarak gönder");
    assert.ok(fark(y), "fark notu");
    assert.equal(fark(y).textContent, en ? "The earlier version was sent; your changes haven’t gone yet." : "Önceki sürüm gönderildi; değişikliklerin henüz gitmedi.");
    await y.gonder();
    assert.deepEqual(y.k.onay, [en ? "Send the post again?" : "Yazı yeniden gönderilsin mi?"]);
    assert.equal(y.post().length, 2); assert.equal(y.post()[1].govde.meta, "Daha iyi bir açıklama.");
    assert.equal(etiket(y), en ? "Sent" : "Gönderildi"); assert.equal(fark(y), null);
    /* ilk gönderilen (önerilen) metaya dönünce: o da gönderilmişti ama son kayıt yeni meta; düğme açılır, fark notu çıkar */
    await y.yenile({ meta: "Önerilen açıklama." });
    assert.equal(pasifMi(y), false); assert.ok(fark(y));
    await y.yenile({ meta: "Daha iyi bir açıklama." });
    assert.equal(pasifMi(y), true); assert.equal(fark(y), null);
  }
});

test("b4) kalıcılık: yenilemede kayıt metayla eşleşir; önerilen meta düzenlenmediyse içerik özeti eskisiyle bayt bayt aynı (meta gitmeden yazılmış kayıt 'Gönderildi' kalır)", async () => {
  const ls = depoYap();
  const y = await kurY({ ls });
  await y.gonder();
  const kayit = JSON.parse(ls.getItem(KAYIT))[0];
  /* byux14 formülü (meta yok): o.length + ':' + basit(o) + ':' + kapak */
  const basit = (s) => { let x = 0; for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) | 0; return x; };
  assert.equal(kayit.h, "Metin".length + ":" + basit("Metin") + ":", "düzenlenmemiş meta özete girmez");
  assert.ok(!JSON.stringify(kayit).includes("açıklama"), "meta metni tarayıcıya yazılmaz");
  /* aynı depo, yeni sayfa: Gönderildi */
  const z = await kurY({ ls });
  assert.equal(etiket(z), "Gönderildi"); assert.equal(pasifMi(z), true);
  /* düzenlenmiş meta ile gönderilen kayıt: özetinde ':m' parçası; yenilemede (yerel düzenleme kalıcı, byux7) yine Gönderildi */
  const ls2 = depoYap();
  const a = await kurY({ ls: ls2, kopru: { meta: "Elle yazılmış açıklama." } });
  await a.gonder();
  assert.match(JSON.parse(ls2.getItem(KAYIT))[0].h, /:m-?\d+$/);
  const b = await kurY({ ls: ls2, kopru: { meta: "Elle yazılmış açıklama." } });
  assert.equal(etiket(b), "Gönderildi");
  const c = await kurY({ ls: ls2, kopru: { meta: "Önerilen açıklama." } });
  assert.equal(pasifMi(c), false, "önerilene dönülmüş: gönderilenden farklı");
});

test("b5) köprüde kimlikMeta yoksa (önbellekte eski studyo-blog.js) meta yine gider, özet eskisi gibi (meta sayılmaz), hata yok", async () => {
  const ls = depoYap();
  const y = await kurY({ ls, kimlikYok: true, kopru: { meta: "Elle yazılmış." } });
  await y.gonder();
  assert.equal(y.post()[0].govde.meta, "Elle yazılmış.");
  assert.doesNotMatch(JSON.parse(ls.getItem(KAYIT))[0].h, /:m/);
  await y.yenile({ meta: "Başka." });
  assert.equal(pasifMi(y), true, "eski köprüde meta değişimi bilinmez (bugünkü davranış)");
});

test("b6) byux9 ara ipucu kalktı ('ilk paragraf' cümlesi yok); kapak varsa yalnız kapak notu; hata ya da site yokken gizli (TR + EN)", async () => {
  for (const en of [false, true]) {
    const y = await kurY({ en });
    assert.equal(y.$(".bl-yy-ara"), null);
    assert.ok(!/ilk paragraf|first paragraph/.test(y.kart.textContent));
    assert.equal(y.$(".bl-yy-kapak").hidden, true);
    await y.yenile({ kapak: { url: "https://images.pexels.com/photos/1/a.jpeg", credit: "Ayşe" } });
    assert.equal(y.$(".bl-yy-kapak").hidden, false);
    assert.equal(y.$(".bl-yy-kapak").textContent, en ? "The cover image and photographer credit are sent too." : "Kapak görseli ve fotoğrafçı adı da gönderilir.");
    assert.equal(y.$(".bl-yy-kapak").className, "ipucu bl-yy-kapak");
  }
  assert.ok(!/ilk paragrafından|first paragraph/.test(Y), "kaynakta ara ipucu metni yok");
});

test("b7) studyo-blog.js köprüsü kimlikMeta = ilk.meta (üretimin önerdiği meta; Geçmiş'te desc); öteki köprü alanları aynen", () => {
  assert.match(BJ, /\n  kimlik:function\(\)\{return ilk\.baslik\},\n[^\n]*\n  kimlikMeta:function\(\)\{return ilk\.meta\},\n/);
  assert.match(BJ, /\n  meta:function\(\)\{return st\.meta\},\n/);
});

test("b8) kaynak kuralları: innerHTML / satır içi stil yok; meta yalnız push gövdesine ve özet karmasına girer (depoya ham metin yazılmaz)", () => {
  const y = yorumsuz(Y);
  assert.ok(!/innerHTML|\.style\.|setAttribute\('style'/.test(y));
  assert.match(y, /if\(ic\.m\)govde\.meta=ic\.m;/);
  assert.match(y, /\(m!==metaIlk\(\)\?':m'\+basit\(m\):''\)/);
});

/* ---------- c) ?v ---------- */
test("c1) ?v: studyo-blog.js güncel (f30) ve studyo-blog-yayin.js f16 Blog TR + EN'de; eski sürüm hiçbir HTML'de yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, SITE))) { const p = d + a; if (statSync(new URL(p, SITE)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  let bj = 0, yy = 0;
  for (const p of html) {
    const h = oku(p);
    assert.doesNotMatch(h, /\/assets\/studyo-blog\.js\?v=f([1-9]|1[0-9]|2[0-8])"/, p);
    assert.doesNotMatch(h, /\/assets\/studyo-blog-yayin\.js\?v=f([1-9]|1[0-7])"/, p);
    bj += (h.match(/\/assets\/studyo-blog\.js\?v=f35"/g) || []).length; yy += (h.match(/\/assets\/studyo-blog-yayin\.js\?v=f18"/g) || []).length;
  }
  assert.equal(bj, 2); assert.equal(yy, 2);
  for (const p of ["blog.html", "en/blog.html"]) {
    const h = oku(p);
    assert.ok(h.includes('<script src="/assets/studyo-blog.js?v=f35" defer></script>') && h.includes('<script src="/assets/studyo-blog-yayin.js?v=f18" defer></script>'), p);
  }
});
