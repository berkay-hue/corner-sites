// node --test src/chatbot-bildirim.test.mjs — chatbot e-posta bildirimi (0032 chatbots.bildirim_eposta):
// doğrulama, panel gidiş-dönüş, göç uygulanmamış worker, yeni lead / devir bildirimi (web + IG), çift gönderim yok,
// günlük sınır, ctx.waitUntil, gönderim hatası. D1 yerine node:sqlite; e-posta io.mail sahtesiyle; ağ yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { createHash, createHmac } from "node:crypto";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };

const { chatbot, BOT_PANEL_URL, botBildirimPlanla } = await import("./chatbot.js");
const { botDogrula, BOT_HIZ, BOT_LIM } = await import("./chatbot-kural.js");
const ig = await import("./chatbot-ig.js");
const { encrypt } = await import("./oauth.js");
const { keyOf, genDay } = await import("./generate.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0018_plans", "0024_ipban_maillog", "0025_user_disable"].map(n => read(`../migrations/${n}.sql`));
const BOT = read("../migrations/0022_chatbot.sql");
const BILDIRIM = read("../migrations/0032_chatbot_bildirim.sql");

function d1(db) {
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })) }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; },
    _b: () => {
      const results = db.prepare(sql).all(...args).map(r => ({ ...r }));
      const c = Number(db.prepare("SELECT changes() AS c").get().c);
      const last = Number(db.prepare("SELECT last_insert_rowid() AS r").get().r);
      return { success: true, results, meta: { changes: c, last_row_id: last } };
    },
  });
  const batch = async ss => {
    db.exec("BEGIN");
    try { const out = []; for (const s of ss) out.push(s._b()); db.exec("COMMIT"); return out; }
    catch (e) { db.exec("ROLLBACK"); throw e; }
  };
  return { prepare: sql => stmt(sql), batch };
}

const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co", SITE = "https://ornek.com";
const NOW = Date.UTC(2026, 10, 27, 9, 0, 0);
const IGID = "17841400000000001", IGSID = "990011223344", SECRET = "test-app-secret";
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);
const imza = body => "sha256=" + createHmac("sha256", SECRET).update(body).digest("hex");
const ENV = {
  ACCOUNTS_ENABLED: "1", BOT_ENABLED: "1", BOT_IG_ENABLED: "1", GEN_SALT: "salt", PBKDF2_ITER: "10000",
  OAUTH_TOKEN_KEY: Buffer.alloc(32, 7).toString("base64url"), BOT_IG_APP_SECRET: SECRET, BOT_IG_VERIFY_TOKEN: "v",
  SMTP_FROM: "noreply@socialmediacorner.co",
};
const NIYET = [{ k: "kargo", ad: "Kargo", ornekler: ["kargom nerede", "kargo takip"], cevap: "Kargonuz 2 günde gelir." }];

function freshDb({ goc = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(SCHEMA);
  for (const m of BASE) db.exec(m);
  db.exec(BOT);
  if (goc) db.exec(BILDIRIM);
  return db;
}

// s.posta: io.mail ile gönderilen iletiler; s.mailHata atılırsa gönderim başarısız; ctx verilirse waitUntil vaatleri s.bekle'de
function setup({ goc = true, ctx = false } = {}) {
  const db = freshDb({ goc });
  const A = Number(db.prepare("INSERT INTO users (site, email, name, role, pass, plan) VALUES (?, 'a@x.co', 'a', 'brand', 'x', 'basic')").run(SMC).lastInsertRowid);
  db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(tok("A")), A);
  const env = { DB: d1(db), ...ENV };
  const s = { db, env, A, posta: [], bekle: [], gonderim: [], mailHata: null };
  s.mail = async (e, m) => { s.posta.push({ env: e, m }); if (s.mailHata) throw s.mailHata; };
  s.fetch = async (url, init) => {
    if (url.startsWith(`${ig.IG_API}/`) && url.endsWith("/messages")) {
      s.gonderim.push(JSON.parse(init.body));
      return new Response(JSON.stringify({ recipient_id: IGSID, message_id: "m_ok" }), { status: 200 });
    }
    throw new Error("beklenmeyen fetch " + url);
  };
  const io = () => ({ rotaAcik: () => true, now: NOW, ip: "203.0.113.7", fetch: s.fetch, mail: s.mail });
  const ctxNe = () => ctx ? { waitUntil: p => s.bekle.push(p) } : {};
  s.call = async (method, path, { body } = {}) => {
    const headers = { "content-type": "application/json", authorization: `Bearer ${tok("A")}` };
    const text = body === undefined ? undefined : JSON.stringify(body);
    if (text !== undefined) headers["content-length"] = String(Buffer.byteLength(text));
    const req = new Request(`https://forms.test${path}`, { method, headers, body: text });
    const res = await chatbot(req, new URL(req.url), env, APP, ctxNe(), io());
    return { status: res.status, body: await res.json() };
  };
  s.w = async (key, uc, body) => {
    const text = JSON.stringify(body);
    const headers = { origin: SITE, "content-type": "text/plain;charset=UTF-8", "content-length": String(Buffer.byteLength(text)) };
    const req = new Request(`https://forms.test/bot/w/${key}/${uc}`, { method: "POST", headers, body: text });
    const res = await chatbot(req, new URL(req.url), env, null, ctxNe(), io());
    return { status: res.status, body: await res.json() };
  };
  s.hook = async govde => {
    const text = JSON.stringify(govde);
    const headers = { "content-type": "application/json", "content-length": String(Buffer.byteLength(text)), "x-hub-signature-256": imza(text) };
    const req = new Request("https://forms.test/bot/ig/webhook", { method: "POST", headers, body: text });
    const bekle = [];
    const res = await chatbot(req, new URL(req.url), env, null, { waitUntil: p => bekle.push(p) }, io());
    while (bekle.length) await Promise.all(bekle.splice(0)); // iç içe waitUntil (IG işi → bildirim) da beklensin
    return res.status;
  };
  s.bitir = async () => { await Promise.all(s.bekle.splice(0)); };
  return s;
}

async function botKur(s, ek = {}) {
  const b = (await s.call("POST", "/gen/bot", { body: { ad: "Mağaza <Bot>", sablon: "bos" } })).body.bot;
  const u = await s.call("POST", `/gen/bot/${b.id}`, { body: { surum: b.surum ?? 1, niyetler: NIYET, bulunamazsa: "ikisi", ...ek } });
  assert.equal(u.status, 200, JSON.stringify(u.body));
  s.db.prepare("UPDATE chatbots SET aktif = 1, web_aktif = 1, web_alanlar = ? WHERE id = ?").run(JSON.stringify(["ornek.com"]), b.id);
  const key = s.db.prepare("SELECT web_anahtar AS k FROM chatbots WHERE id = ?").get(b.id).k;
  return { id: b.id, key, bot: u.body.bot };
}
const oturumAc = async (s, key) => (await s.w(key, "mesaj", { metin: "zzzz qqqq" })).body.oturum;
const LEAD = { ad: "Ayşe <b>Yılmaz</b>", eposta: "ayse@ornek.com", telefon: "+90 555 111 22 33", notu: "Fiyat & teslimat?", onay: true };

// ---------- doğrulama ----------
test("botDogrula bildirim_eposta: boş = kapalı, tek geçerli adres (kırpılır), ≤254, aksi bicim/uzun", () => {
  const g = v => botDogrula({ surum: 1, bildirim_eposta: v });
  assert.equal(BOT_LIM.BILDIRIM_EPOSTA, 254);
  assert.deepEqual(g("").deger.bildirim_eposta, "");
  assert.equal(g("a@b.co").deger.bildirim_eposta, "a@b.co");
  assert.equal(g("  x.y+z@alt.ornek.com.tr ").deger.bildirim_eposta, "x.y+z@alt.ornek.com.tr");
  for (const v of ["a@b", "a b@c.com", "a@b.com,c@d.com", "a@b.com; c@d.com", "a@@b.com", "<a@b.com>", "Ali <a@b.com>", "a@b.com\nBcc: x@y.co", "a@-b.com", "@b.com"]) {
    const r = g(v);
    assert.equal(r.ok, false, v);
    assert.deepEqual([r.alan, r.neden], ["bildirim_eposta", "bicim"], v);
  }
  const uzun = g("a".repeat(60) + "@" + ["b", "c", "d", "e"].map(x => x.repeat(60)).join(".") + ".com");
  assert.deepEqual([uzun.ok, uzun.alan, uzun.neden], [false, "bildirim_eposta", "uzun"]);
  const sayi = g(5);
  assert.deepEqual([sayi.ok, sayi.alan], [false, "bildirim_eposta"]);
});

test("panel: GET bildirim_eposta döner ('' varsayılan), güncelle kaydeder, geçersiz 400 ve DB değişmez", async () => {
  const s = setup();
  const { id } = await botKur(s);
  const g0 = await s.call("GET", `/gen/bot/${id}`);
  assert.equal(g0.body.bot.bildirim_eposta, "");
  const u = await s.call("POST", `/gen/bot/${id}`, { body: { surum: g0.body.bot.surum, bildirim_eposta: " sahip@marka.com " } });
  assert.equal(u.status, 200, JSON.stringify(u.body));
  assert.equal(u.body.bot.bildirim_eposta, "sahip@marka.com");
  assert.equal(s.db.prepare("SELECT bildirim_eposta AS e FROM chatbots WHERE id = ?").get(id).e, "sahip@marka.com");
  const k = await s.call("POST", `/gen/bot/${id}`, { body: { surum: u.body.bot.surum, bildirim_eposta: "kotu adres" } });
  assert.deepEqual([k.status, k.body.alan, k.body.neden], [400, "bildirim_eposta", "bicim"]);
  assert.equal(s.db.prepare("SELECT bildirim_eposta AS e FROM chatbots WHERE id = ?").get(id).e, "sahip@marka.com");
  const kapat = await s.call("POST", `/gen/bot/${id}`, { body: { surum: u.body.bot.surum, bildirim_eposta: "" } });
  assert.equal(kapat.body.bot.bildirim_eposta, "");
  const liste = await s.call("GET", "/gen/bot");
  assert.equal(liste.status, 200);
});

test("0032 uygulanmamış: alan panelde yok, gönderilen alan yok sayılır (503 değil), lead yine kaydedilir, e-posta yok", async () => {
  const s = setup({ goc: false });
  const { id, key } = await botKur(s);
  const g0 = await s.call("GET", `/gen/bot/${id}`);
  assert.equal(g0.status, 200);
  assert.equal("bildirim_eposta" in g0.body.bot, false);
  const u = await s.call("POST", `/gen/bot/${id}`, { body: { surum: g0.body.bot.surum, bildirim_eposta: "sahip@marka.com", karsilama: "Merhaba" } });
  assert.equal(u.status, 200, JSON.stringify(u.body));
  assert.equal(u.body.bot.karsilama, "Merhaba");
  assert.equal("bildirim_eposta" in u.body.bot, false);
  const o = await oturumAc(s, key);
  assert.equal((await s.w(key, "lead", { ...LEAD, oturum: o })).status, 200);
  assert.equal(s.posta.length, 0);
});

// ---------- web lead ----------
test("web lead: tek e-posta — konu, alıcı, gönderen, Reply-To, metin + kaçışlı HTML, son mesajlar, panel bağlantısı, mail_log", async () => {
  const s = setup();
  const { id, key } = await botKur(s, { bildirim_eposta: "sahip@marka.com" });
  const o = await oturumAc(s, key);
  assert.equal(s.posta.length, 0, "yalnız mesaj → e-posta yok");
  const r = await s.w(key, "lead", { ...LEAD, oturum: o });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(s.posta.length, 1);
  const { m } = s.posta[0];
  assert.equal(m.to, "sahip@marka.com");
  assert.deepEqual(m.from, { email: "noreply@socialmediacorner.co", name: "Social Media Corner" });
  assert.equal(m.subject, "[Mağaza <Bot>] Yeni iletişim talebi");
  assert.equal(m.replyTo, "ayse@ornek.com");
  for (const p of ["Bot: Mağaza <Bot>", "Tür: Yeni iletişim talebi (lead)", "Kanal: Web sitesi", `Sayfa: ${SITE}`, "Ad: Ayşe <b>Yılmaz</b>",
    "E-posta: ayse@ornek.com", "Telefon: +90 555 111 22 33", "Not: Fiyat & teslimat?", "Ziyaretçi: zzzz qqqq",
    "Sistem: İletişim bilgisi bırakıldı", `Panelde aç: ${BOT_PANEL_URL.tr}`]) assert.ok(m.text.includes(p), p + "\n" + m.text);
  assert.ok(m.html.includes("Ayşe &lt;b&gt;Yılmaz&lt;/b&gt;"), m.html);
  assert.ok(m.html.includes("Mağaza &lt;Bot&gt;"));
  assert.ok(m.html.includes("Fiyat &amp; teslimat?"));
  assert.ok(!m.html.includes("<b>Yılmaz"), "ham HTML sızmaz");
  assert.ok(m.html.includes(`href="${BOT_PANEL_URL.tr}"`));
  const log = s.db.prepare("SELECT user_id, kind, ok, error FROM mail_log").all().map(x => ({ ...x }));
  assert.deepEqual(log, [{ user_id: s.A, kind: "bot", ok: 1, error: null }]);
  // aynı konuşmada 10 dk içinde yeniden gönderim yalnız günceller → ikinci e-posta yok
  const tekrar = await s.w(key, "lead", { ...LEAD, notu: "düzeltme", oturum: o });
  assert.equal(tekrar.status, 200);
  assert.equal(s.posta.length, 1);
  assert.equal(Number(s.db.prepare("SELECT COUNT(*) AS n FROM bot_leads WHERE bot_id = ?").get(id).n), 1);
});

test("web lead: e-postasız (yalnız telefon) lead → Reply-To yok; EN bot → İngilizce konu ve EN panel bağlantısı", async () => {
  const s = setup();
  const { key } = await botKur(s, { bildirim_eposta: "owner@brand.com", dil: "en" });
  const o = await oturumAc(s, key);
  await s.w(key, "lead", { ...LEAD, eposta: "", oturum: o });
  assert.equal(s.posta.length, 1);
  const { m } = s.posta[0];
  assert.equal(m.subject, "[Mağaza <Bot>] New contact request");
  assert.equal(m.replyTo, undefined);
  assert.ok(m.text.includes(`Open in panel: ${BOT_PANEL_URL.en}`));
  assert.ok(!m.text.includes("Email:"));
});

// ---------- devir ----------
test("devir: 'insan' butonu e-posta göndermez; e-postalı ekip formu → bir e-posta 'Bir insanla görüşmek istiyor'; devirdeyken yeni mesaj/tık e-posta göndermez", async () => {
  const s = setup();
  const { key } = await botKur(s, { bildirim_eposta: "sahip@marka.com" });
  const a = await s.w(key, "mesaj", { buton: "n:kargo" });
  const o = a.body.oturum;
  const i = await s.w(key, "mesaj", { buton: "insan", oturum: o });
  assert.equal(i.body.devir, false);
  assert.equal(s.posta.length, 0);
  const l = await s.w(key, "lead", { eposta: "ziy@ornek.com", onay: true, ekip: true, oturum: o });
  assert.equal(l.body.devir, true);
  assert.equal(s.posta.length, 1);
  const { m } = s.posta[0];
  assert.equal(m.subject, "[Mağaza <Bot>] Bir insanla görüşmek istiyor");
  assert.equal(m.replyTo, "ziy@ornek.com");
  assert.ok(m.text.includes("E-posta: ziy@ornek.com") || m.text.includes("ziy@ornek.com"), m.text);
  assert.ok(m.text.includes("Tür: İnsanla görüşme isteği (devir)"));
  assert.ok(m.text.includes("Sistem: Ziyaretçi bir insanla görüşmek istedi"), m.text);
  assert.ok(m.text.includes("Bot: Kargonuz 2 günde gelir."), m.text);
  await s.w(key, "mesaj", { buton: "insan", oturum: o });
  await s.w(key, "mesaj", { metin: "orada mısınız?", oturum: o });
  assert.equal(s.posta.length, 1, "devir açıkken tekrar yok");
});

test("bildirim kapalı ('' adres) → e-posta yok; panel test sohbeti → e-posta yok", async () => {
  const s = setup();
  const { id, key } = await botKur(s);
  const o = await oturumAc(s, key);
  await s.w(key, "mesaj", { buton: "insan", oturum: o });
  await s.w(key, "lead", { ...LEAD, oturum: await oturumAc(s, key) });
  assert.equal(s.posta.length, 0);
  const s2 = setup();
  const b2 = await botKur(s2, { bildirim_eposta: "sahip@marka.com" });
  const t = await s2.call("POST", `/gen/bot/${b2.id}/test`, { body: { buton: "insan" } });
  assert.equal(t.status, 200, JSON.stringify(t.body));
  assert.equal(s2.posta.length, 0);
  assert.ok(id);
});

// ---------- IG ----------
test("IG: lead metni → 'Instagram DM' kanallı tek e-posta (waitUntil ile), IG cevabı yine gider", async () => {
  const s = setup();
  s.db.prepare("INSERT INTO social_accounts (user_id, platform, handle, external_id, status) VALUES (?, 'instagram', 'ornekmarka', ?, 'connected')").run(s.A, IGID);
  s.db.prepare("INSERT INTO oauth_tokens (user_id, platform, access_token, scope) VALUES (?, 'instagram', ?, ?)")
    .run(s.A, await encrypt(s.env, "IGAA-sahte"), "instagram_business_basic,instagram_business_manage_messages");
  const { id } = await botKur(s, { bildirim_eposta: "sahip@marka.com" });
  s.db.prepare("UPDATE chatbots SET ig_aktif = 1, ig_hesap = ? WHERE id = ?").run(IGID, id);
  const olay = ev => ({ object: "instagram", entry: [{ id: IGID, time: NOW, messaging: [ev] }] });
  assert.equal(await s.hook(olay({ sender: { id: IGSID }, recipient: { id: IGID }, timestamp: NOW, postback: { mid: "pb.1", payload: "lead", title: "İletişim" } })), 200);
  assert.equal(s.posta.length, 0);
  assert.equal(await s.hook(olay({ sender: { id: IGSID }, recipient: { id: IGID }, timestamp: NOW - 1000, message: { mid: "mid.l2", text: "Ali Veli ali@ornek.com" } })), 200);
  assert.equal(s.posta.length, 1);
  const { m } = s.posta[0];
  assert.equal(m.subject, "[Mağaza <Bot>] Yeni iletişim talebi");
  assert.equal(m.replyTo, "ali@ornek.com");
  assert.ok(m.text.includes("Kanal: Instagram DM"), m.text);
  assert.ok(!m.text.includes("Sayfa:"));
  assert.equal(s.gonderim.length, 2);
});

// ---------- sınır / waitUntil / hata ----------
test("günlük sınır: bot başına günde BILDIRIM_GUN (50) e-posta; dolunca sessizce atlanır, lead yine kaydedilir", async () => {
  const s = setup();
  const { id, key } = await botKur(s, { bildirim_eposta: "sahip@marka.com" });
  assert.equal(BOT_HIZ.BILDIRIM_GUN, 50);
  const day = genDay(NOW), k = await keyOf(s.env, day, "bbm", String(id));
  s.db.prepare("INSERT INTO gen_usage (day, key, kind, n) VALUES (?, ?, 'bm', ?)").run(day, k, 49);
  await s.w(key, "lead", { ...LEAD, oturum: await oturumAc(s, key) });
  assert.equal(s.posta.length, 1, "50. gider");
  await s.w(key, "lead", { ...LEAD, oturum: await oturumAc(s, key) });
  assert.equal(s.posta.length, 1, "51. gitmez");
  assert.equal(Number(s.db.prepare("SELECT n FROM gen_usage WHERE key = ?").get(k).n), 50);
  assert.equal(Number(s.db.prepare("SELECT COUNT(*) AS n FROM bot_leads").get().n), 2);
});

test("günlük sınır: hesap başına günde BILDIRIM_KULLANICI_GUN (100); dolunca botun kendi kotası boş olsa da gitmez, sayaç geri alınır", async () => {
  const s = setup();
  const { id, key } = await botKur(s, { bildirim_eposta: "sahip@marka.com" });
  assert.equal(BOT_HIZ.BILDIRIM_KULLANICI_GUN, 100);
  const day = genDay(NOW), ku = await keyOf(s.env, day, "bbmu", String(s.A)), kb = await keyOf(s.env, day, "bbm", String(id));
  s.db.prepare("INSERT INTO gen_usage (day, key, kind, n) VALUES (?, ?, 'bm', ?)").run(day, ku, 100);
  await s.w(key, "lead", { ...LEAD, oturum: await oturumAc(s, key) });
  assert.equal(s.posta.length, 0);
  assert.equal(s.db.prepare("SELECT n FROM gen_usage WHERE key = ?").get(kb)?.n ?? 0, 0);
  assert.equal(Number(s.db.prepare("SELECT COUNT(*) AS n FROM bot_leads").get().n), 1);
});

test("ctx.waitUntil: gönderim yanıtı bekletmez, vaat waitUntil'e verilir", async () => {
  const s = setup({ ctx: true });
  const { key } = await botKur(s, { bildirim_eposta: "sahip@marka.com" });
  let birak;
  const kapi = new Promise(r => { birak = r; });
  s.mail = async (e, m) => { await kapi; s.posta.push({ m }); };
  const o = await oturumAc(s, key);
  const r = await s.w(key, "lead", { ...LEAD, oturum: o });
  assert.equal(r.status, 200);
  assert.equal(s.bekle.length, 1);
  assert.equal(s.posta.length, 0, "yanıt döndüğünde e-posta daha bitmedi");
  birak();
  await s.bitir();
  assert.equal(s.posta.length, 1);
});

test("gönderim hatası: yakalanır + loglanır, widget yanıtı 200, mail_log ok=0 ve adres maskeli", async () => {
  const s = setup({ ctx: true });
  const { key } = await botKur(s, { bildirim_eposta: "sahip@marka.com" });
  s.mailHata = new Error("535 auth sahip@marka.com reddedildi");
  const log = console.log, satirlar = [];
  console.log = (...a) => satirlar.push(a.join(" "));
  try {
    const r = await s.w(key, "lead", { ...LEAD, oturum: await oturumAc(s, key) });
    assert.equal(r.status, 200);
    await s.bitir();
  } finally { console.log = log; }
  assert.equal(s.posta.length, 1);
  const l = { ...s.db.prepare("SELECT kind, ok, error FROM mail_log").get() };
  assert.deepEqual([l.kind, l.ok], ["bot", 0]);
  assert.ok(!l.error.includes("sahip@marka.com") && l.error.includes("<adres>"), l.error);
  assert.ok(satirlar.some(x => x.startsWith("bot bildirim")), satirlar.join("\n"));
});

test("botBildirimPlanla: io.mail yok + SMTP/Gmail/CF ayarı yok → sessizce gönderilmez", async () => {
  const s = setup();
  const env = { DB: s.env.DB, GEN_SALT: "salt" };
  const r = botBildirimPlanla({ env, now: NOW, io: {} }, { id: 1, user_id: s.A, ad: "B", bildirim_eposta: "a@b.co" }, { id: 1 }, "lead");
  assert.equal(r, undefined);
});
