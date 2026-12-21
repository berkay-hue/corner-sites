// node --test src/smc-ai-etiket.test.mjs — "AI ile üretildi" etiketi hesap tercihi (Berkay 21.12): users.profile.ai_etiket ("ac" | "kapali";
// yoksa sorulmadı). Sunucu: POST /app/profile anahtarı doğrular, gönderilmezse eskisini korur, yalnız {ai_etiket} gönderen kısmi istek öbür
// alanlara dokunmaz; öbür sitelerde yok sayılır. İstemci: yayın kartının saf varsayılan çözümü (SmcYayin._aiVarsayilan), kartın soru
// bloğu ve Ayarlar'daki seçim (hesap-ayar.js) metin/bağlantı denetimi. Yeni D1 sütunu/göç yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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

const { platform } = await import("./platform.js");
const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0023_email_verify"];
const APP = "https://app.socialmediacorner.co", BC = "https://brandcorner.co";
const hash = t => createHash("sha256").update(t).digest("hex");

function d1(db) {
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })) }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; },
  });
  const batch = async list => { db.exec("BEGIN"); try { const out = []; for (const s of list) out.push(await s.run()); db.exec("COMMIT"); return out; } catch (e) { db.exec("ROLLBACK"); throw e; } };
  return { prepare: sql => stmt(sql), batch };
}

function setup() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const n of BASE) db.exec(read(`../migrations/${n}.sql`));
  const env = { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1" };
  const call = async (method, path, { token, body, origin = APP } = {}) => {
    const headers = { "cf-connecting-ip": "10.0.0.1", "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const req = new Request(`https://forms.test${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await platform(req, new URL(req.url), env, origin, async () => {});
    return { status: res.status, body: await res.json() };
  };
  const add = (site, email, profile, t) => {
    const id = Number(db.prepare("INSERT INTO users (site, email, name, role, pass, email_verified, profile) VALUES (?, ?, 'Ad', 'brand', 'x', 1, ?)")
      .run(site, email, JSON.stringify(profile)).lastInsertRowid);
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(t), id);
    return id;
  };
  const row = id => JSON.parse(db.prepare("SELECT profile FROM users WHERE id = ?").get(id).profile);
  return { db, call, add, row };
}
const fails = (r, status, error) => { assert.equal(r.status, status, JSON.stringify(r.body)); assert.deepEqual(r.body, { ok: false, error }); };

test("ai_etiket (smc): tercih yokken GET'te alan yok; kısmi {ai_etiket} kaydeder, öbür alanlara ve ada dokunmaz", async () => {
  const { call, add, row } = setup();
  const t = "a".repeat(43);
  const id = add("app.socialmediacorner.co", "ai@ornek.test", { company: "Acme", industry: "gıda", niches: ["moda"], bio: "b" }, t);
  const g = await call("GET", "/app/profile", { token: t });
  assert.equal(g.status, 200);
  assert.equal("ai_etiket" in g.body.user.profile, false);
  for (const v of ["kapali", "ac"]) {
    const r = await call("POST", "/app/profile", { token: t, body: { ai_etiket: v } });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.user.profile.ai_etiket, v);
    assert.equal(r.body.user.name, "Ad");
    assert.deepEqual(row(id), { company: "Acme", industry: "gıda", niches: ["moda"], bio: "b", ai_etiket: v });
  }
  assert.equal((await call("GET", "/auth/me", { token: t })).body.user.profile.ai_etiket, "ac");
});

test("ai_etiket (smc): profil bütün olarak kaydedilince gönderilmezse eski değer kalır; profile içinde gönderilirse değişir", async () => {
  const { call, add, row } = setup();
  const t = "b".repeat(43);
  const id = add("app.socialmediacorner.co", "p@ornek.test", { ai_etiket: "kapali" }, t);
  let r = await call("POST", "/app/profile", { token: t, body: { name: "Yeni", profile: { bio: "x" } } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.user.name, "Yeni");
  assert.equal(row(id).ai_etiket, "kapali");
  assert.equal(row(id).bio, "x");
  r = await call("POST", "/app/profile", { token: t, body: { profile: { bio: "y", ai_etiket: "ac" } } });
  assert.equal(r.status, 200);
  assert.equal(row(id).ai_etiket, "ac");
  // Üst düzey anahtar profile içindekinden önce gelir
  r = await call("POST", "/app/profile", { token: t, body: { ai_etiket: "kapali", profile: { bio: "z", ai_etiket: "ac" } } });
  assert.equal(r.status, 200);
  assert.equal(row(id).ai_etiket, "kapali");
  assert.equal(row(id).bio, "z");
});

test("ai_etiket (smc): geçersiz değer 400 ai_etiket, hiçbir şey yazılmaz; bozuk eski değer taşınmaz", async () => {
  const { call, add, row } = setup();
  const t = "c".repeat(43);
  const id = add("app.socialmediacorner.co", "k@ornek.test", { bio: "b", ai_etiket: "ac" }, t);
  for (const v of ["evet", "", null, true, 1, ["ac"], { ac: 1 }, "AC"]) {
    fails(await call("POST", "/app/profile", { token: t, body: { ai_etiket: v } }), 400, "ai_etiket");
    fails(await call("POST", "/app/profile", { token: t, body: { profile: { bio: "q", ai_etiket: v } } }), 400, "ai_etiket");
  }
  assert.deepEqual(row(id), { bio: "b", ai_etiket: "ac" });
  const t2 = "d".repeat(43);
  const id2 = add("app.socialmediacorner.co", "k2@ornek.test", { bio: "b", ai_etiket: "belki" }, t2);
  assert.equal((await call("POST", "/app/profile", { token: t2, body: { profile: { bio: "c" } } })).status, 200);
  assert.equal("ai_etiket" in row(id2), false);
});

test("ai_etiket: öbür sitelerde (brandcorner.co) yok sayılır, profil eskisi gibi", async () => {
  const { call, add, row } = setup();
  const t = "e".repeat(43);
  const id = add("brandcorner.co", "b@ornek.test", { bio: "b" }, t);
  const r = await call("POST", "/app/profile", { origin: BC, token: t, body: { ai_etiket: "ac", profile: { bio: "c", ai_etiket: "evet" } } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal("ai_etiket" in row(id), false);
  assert.equal(row(id).bio, "c");
});

// ---- istemci ----

const SITE = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = f => readFileSync(new URL(f, SITE), "utf8");
const KART = oku("assets/studyo-kurgu-yayin.js");

function kartYukle() {
  const document = { documentElement: { getAttribute: () => "tr" }, querySelector: () => null, querySelectorAll: () => [],
    createElement: () => { throw new Error("yükleme anında DOM kurulmamalı"); } };
  const window = { document };
  vm.runInNewContext(KART, { window, document, navigator: {}, location: { pathname: "/ai-video" }, setTimeout, clearTimeout, Promise, URL, console,
    fetch: () => { throw new Error("ağ isteği yasak"); } }, { filename: "studyo-kurgu-yayin.js" });
  return window.SmcYayin;
}

test("yayın kartı: _aiVarsayilan — tercih yok→sor (işaretli), ac→işaretli, kapali→işaretsiz, AIU→işaretli+kilitli", () => {
  const S = kartYukle();
  const f = (t, ai, aiu) => JSON.parse(JSON.stringify(S._aiVarsayilan(t, ai, aiu)));
  assert.deepEqual(f(undefined, true, false), { sor: true, isaretli: true, kilitli: false });
  assert.deepEqual(f(null, true, false), { sor: true, isaretli: true, kilitli: false });
  assert.deepEqual(f("bilinmez", true, false), { sor: true, isaretli: true, kilitli: false });
  assert.deepEqual(f("ac", true, false), { sor: false, isaretli: true, kilitli: false });
  assert.deepEqual(f("kapali", true, false), { sor: false, isaretli: false, kilitli: false });
  for (const t of [undefined, "ac", "kapali"]) {
    assert.deepEqual(f(t, true, true), { sor: false, isaretli: true, kilitli: true }, String(t));
    assert.deepEqual(f(t, false, true), { sor: false, isaretli: true, kilitli: true }, String(t));
    // AI kaynaklı olmayan paylaşım (Genel, editör elle): soru yok, işaretsiz
    assert.deepEqual(f(t, false, false), { sor: false, isaretli: false, kilitli: false }, String(t));
  }
});

test("yayın kartı: soru metni TR+EN, kayıt tek istek; platform kuralları aynen", () => {
  for (const s of ["AI ile ürettiğin paylaşımlara “AI ile üretildi” etiketi eklensin mi?", "Add the “Made with AI” label to posts you make with AI?",
    "'Evet, ekle'", "'Yes, add it'", "'Hayır, ekleme'", "'No, don’t add it'", "Bunu Ayarlar’dan değiştirebilirsin.", "You can change this in Settings.",
    "api('POST','/app/profile',{ai_etiket:", "api('GET','/app/profile')"]) assert.ok(KART.includes(s), s);
  // Platform zorunluluğu (F18-15) değişmedi
  assert.ok(KART.includes("c.AI=!!o.aiEtiketi;c.AIU=o.aiUretim===true;"));
  assert.ok(KART.includes("if(aiK&&aiK.k.checked)metin=aiEkle(metin,EN);"));
  assert.ok(KART.includes("if(c.AIU){ttYz.k.checked=true;ttYz.k.disabled=true}"));
  assert.ok(KART.includes("ttYz.k.checked=aiK.k.checked;"));
});

test("Ayarlar: AI etiketi seçimi TR+EN aynı kimliklerle; hesap-ayar.js kısmi {ai_etiket} kaydeder", () => {
  const tr = oku("hesap/ayarlar.html"), en = oku("en/hesap/settings.html"), js = oku("assets/hesap-ayar.js");
  for (const [h, s] of [[tr, ["AI etiketi", "Gerçekçi AI görüntü içeren videolarda platform kuralı gereği etiket her zaman eklenir.", ">Açık<", ">Kapalı<"]],
    [en, ["AI label", "On videos with realistic AI imagery, the label is always added because platform rules require it.", ">On<", ">Off<"]]]) {
    for (const x of s) assert.ok(h.includes(x), x);
    for (const id of ['id="h-ay-ai"', 'id="ay-ai-etiket"', 'data-deger="ac"', 'data-deger="kapali"', 'id="ay-ai-durum"']) assert.ok(h.includes(id), id);
  }
  assert.ok(js.includes("istek('/app/profile','POST',{ai_etiket:"));
  assert.ok(js.includes("aiEtiketKur();"));
});
