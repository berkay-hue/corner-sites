// node --test src/chatbot-ekip.test.mjs — "Ekiple görüş" akışı: web "insan" (buton + yazıyla istek) → önce e-posta: lead_iste + lead_mod "ekip"
// (devir yok); devir /lead { ekip: true } + e-postayla açılır (sistem mesajı + tek "devir" e-postası);
// IG'de form yok → e-posta isteyen metin + lead beklemesi (devirde de); /lead notu kaydı + panel konuşma ayrıntısı; panel test sohbeti
// lead_mod döner ama DB/e-posta yok; geriye uyum (lead_mod yalnız gerektiğinde). D1 yerine node:sqlite; ağ yok.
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

const { chatbot } = await import("./chatbot.js");
const { botInsanIstek, METIN } = await import("./chatbot-kural.js");
const ig = await import("./chatbot-ig.js");
const { encrypt } = await import("./oauth.js");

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

const konusmaW = (s, o) => s.db.prepare("SELECT * FROM bot_conversations WHERE kanal = 'web' AND dis_id = ?").get(o);
// web devri: önce "insan" (e-posta formu), sonra ekip formu { ekip: true } → devir açılır
const devirAcW = async (s, key, o, ek = {}) => {
  await s.w(key, "mesaj", { buton: "insan", oturum: o });
  return s.w(key, "lead", { eposta: "ekip@ornek.com", onay: true, ekip: true, oturum: o, ...ek });
};
const sistemler = (s, kid) => s.db.prepare("SELECT metin FROM bot_messages WHERE konusma_id = ? AND rol = 'sistem' ORDER BY id").all(kid).map(r => r.metin);

// ---------- algılayıcı ----------
test("botInsanIstek: tr/en insan istekleri yakalanır; destek/görüşme/ekip planı gibi olağan sorular yakalanmaz", () => {
  for (const m of ["Bir insanla görüşmek istiyorum", "ekibinizle görüşebilir miyim?", "Yetkili biriyle konuşmak istiyorum", "temsilciye bağlanmak istiyorum",
    "canlı destek", "Müşteri temsilcisi", "gerçek bir insan lütfen", "biriyle konuşabilir miyim", "insan istiyorum", "operatöre bağlar mısınız", "beni bir yetkiliye bağlayın",
    "Direkt ekiple görüşmek istiyorum", "talk to a human", "Can I speak with someone?", "live agent please", "connect me to your team",
    "I want a real person", "customer service representative"])
    assert.equal(botInsanIstek(m), true, m);
  for (const m of ["", "destek", "Destek almak istiyorum", "keşif görüşmesi", "görüşme ayarlamak istiyorum", "ekip planı ne kadar", "team plan pricing",
    "kargom nerede", "insan kaynakları ile ilgili", "Ekip üyesi ekleyebilir miyim", "temsilcilik başvurusu", "canlı sohbet var mı", "canlı görüşme ayarlayalım", "how much does it cost",
    "bir insanla görüşmek istiyorum ".repeat(20)])
    assert.equal(botInsanIstek(m), false, m);
});

test("botInsanIstek: niyet sorusu olan cümleler (ücret/randevu/özellik/alım/aktarım, 'insan mısın', uygulama içi) istek sayılmaz; kısa istekler yakalanır", () => {
  for (const m of ["Uzman ile görüşme ücreti ne kadar?", "Danışmanla görüşme ücretli mi?", "Vize danışmanı ile görüşme randevusu", "Ekip ile yazışma özelliği var mı?",
    "Müşteri temsilcisi alımı yapıyor musunuz?", "Çalışan aktarımı nasıl yapılır", "gerçek bir insan mısın?", "are you a real person?", "connect me with Instagram",
    "I want an agent that replies to DMs", "Can I chat with the team inside the app?", "Do you offer live support?", "ekiple görüşme ayarla", "Uzmanla görüşme"])
    assert.equal(botInsanIstek(m), false, m);
  for (const m of ["human please", "agent", "Human", "I'd like to talk to sales", "insan", "temsilci", "canlı desteğe bağlanmak istiyorum",
    "satış ekibiyle görüşmek istiyorum", "yetkiliyle konuşmam lazım", "operatöre bağla", "Can I talk to someone from your team?"])
    assert.equal(botInsanIstek(m), true, m);
});

// ---------- web ----------
test("web 'insan' butonu → önce e-posta: lead_iste + lead_mod 'ekip', metin ekip_once; devir/sistem mesajı/e-posta YOK", async () => {
  const s = setup();
  const { key } = await botKur(s, { bildirim_eposta: "sahip@marka.com" });
  const o = await oturumAc(s, key);
  const r = await s.w(key, "mesaj", { buton: "insan", oturum: o });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.devir, false);
  assert.equal(r.body.lead_iste, true);
  assert.equal(r.body.lead_mod, "ekip");
  assert.equal(r.body.cevaplar.at(-1).metin, METIN.tr.ekip_once);
  assert.match(METIN.tr.ekip_once, /e-posta adresinizi/);
  assert.match(METIN.en.ekip_once, /email/);
  const k = konusmaW(s, o);
  assert.equal(Number(k.devir), 0);
  assert.deepEqual(sistemler(s, k.id), []);
  assert.equal(s.posta.length, 0, "e-posta gelmeden bildirim yok");
});

test("web /lead { ekip: true } + e-posta → devir açılır: sistem devir_acildi + lead_alindi, devir=1, son_rol kullanici, tek 'devir' e-postası lead'li; yanıt devir:true", async () => {
  const s = setup();
  const { id, key } = await botKur(s, { bildirim_eposta: "sahip@marka.com" });
  const o = await oturumAc(s, key);
  await s.w(key, "mesaj", { buton: "insan", oturum: o });
  const r = await s.w(key, "lead", { eposta: "ziyaretci@ornek.com", notu: "Kurumsal paket", onay: true, ekip: true, oturum: o });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.devir, true);
  assert.equal(r.body.cevap.metin, METIN.tr.lead_tesekkur_ekip.replace("{eposta}", "ziyaretci@ornek.com"));
  const k = konusmaW(s, o);
  assert.equal(Number(k.devir), 1);
  assert.equal(k.son_rol, "kullanici");
  assert.deepEqual(sistemler(s, k.id), ["devir_acildi", "lead_alindi"]);
  assert.equal(Number(s.db.prepare("SELECT COUNT(*) AS n FROM bot_leads WHERE bot_id = ?").get(id).n), 1);
  assert.equal(s.posta.length, 1, "tek bildirim");
  const { m } = s.posta[0];
  assert.match(m.subject, /Bir insanla görüşmek istiyor/);
  assert.equal(m.replyTo, "ziyaretci@ornek.com");
  assert.ok(m.text.includes("ziyaretci@ornek.com") && m.text.includes("Kurumsal paket"), m.text);
  // devir açıldıktan sonra bot susar
  const y = await s.w(key, "mesaj", { metin: "orada mısınız?", oturum: o });
  assert.equal(y.body.devir, true);
  assert.equal(y.body.cevaplar.length, 0);
});

test("web /lead: ekip bayrağı yoksa (eski widget) olağan lead; e-postasız ekip formu devir açmaz", async () => {
  const s = setup();
  const { key } = await botKur(s, { bildirim_eposta: "sahip@marka.com" });
  const o = await oturumAc(s, key);
  await s.w(key, "mesaj", { buton: "insan", oturum: o });
  const r = await s.w(key, "lead", { eposta: "a@ornek.com", onay: true, oturum: o });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.ok(!("devir" in r.body));
  assert.equal(r.body.cevap.metin, METIN.tr.lead_tesekkur);
  assert.equal(Number(konusmaW(s, o).devir), 0);
  assert.match(s.posta[0].m.subject, /\]/);
  assert.doesNotMatch(s.posta[0].m.subject, /Bir insanla/);
  const o2 = await oturumAc(s, key);
  const t = await s.w(key, "lead", { telefon: "+90 555 111 22 33", onay: true, ekip: true, oturum: o2 });
  assert.equal(t.status, 200, JSON.stringify(t.body));
  assert.ok(!("devir" in t.body));
  assert.equal(Number(konusmaW(s, o2).devir), 0);
});

test("web /lead { ekip: true }: 10 dk içinde önceki olağan lead aynı adresle olsa da devir açılır (güncelleme kısayolu atlanır)", async () => {
  const s = setup();
  const { id, key } = await botKur(s, { bildirim_eposta: "sahip@marka.com" });
  const o = await oturumAc(s, key);
  await s.w(key, "lead", { eposta: "ayni@ornek.com", onay: true, oturum: o });
  assert.equal(s.posta.length, 1);
  const r = await s.w(key, "lead", { eposta: "ayni@ornek.com", onay: true, ekip: true, oturum: o });
  assert.equal(r.body.devir, true);
  assert.equal(Number(konusmaW(s, o).devir), 1);
  assert.equal(Number(s.db.prepare("SELECT COUNT(*) AS n FROM bot_leads WHERE bot_id = ?").get(id).n), 2);
  assert.equal(s.posta.length, 2);
  assert.match(s.posta[1].m.subject, /Bir insanla görüşmek istiyor/);
  // çift tık: devir açık, aynı içerik → yalnız güncelleme, yeni e-posta yok
  const r2 = await s.w(key, "lead", { eposta: "ayni@ornek.com", onay: true, ekip: true, oturum: o });
  assert.equal(r2.body.devir, true);
  assert.equal(s.posta.length, 2);
  assert.deepEqual(sistemler(s, konusmaW(s, o).id).filter(x => x === "devir_acildi"), ["devir_acildi"]);
});

test("web: özel devir_mesaji web'de kullanılmaz (henüz iletilmedi); lead_mod yine 'ekip'", async () => {
  const s = setup();
  const { key } = await botKur(s, { devir_mesaji: "Ekibimiz birazdan burada." });
  const r = await s.w(key, "mesaj", { buton: "insan", oturum: await oturumAc(s, key) });
  assert.equal(r.body.cevaplar.at(-1).metin, METIN.tr.ekip_once);
  assert.equal(r.body.lead_mod, "ekip");
});

test("web: yazıyla insan isteği (tr + en) → e-posta formu (lead_mod 'ekip', devir yok), kota harcamaz; olağan soru formu açmaz", async () => {
  const s = setup();
  const { key } = await botKur(s);
  for (const metin of ["Bir insanla görüşmek istiyorum", "talk to a human please"]) {
    const o = await oturumAc(s, key);
    const r = await s.w(key, "mesaj", { metin, oturum: o });
    assert.equal(r.body.devir, false, metin);
    assert.equal(r.body.lead_iste, true, metin);
    assert.equal(r.body.lead_mod, "ekip", metin);
    assert.equal(Number(konusmaW(s, o).devir), 0, metin);
  }
  const o = await oturumAc(s, key);
  const n = await s.w(key, "mesaj", { metin: "kargom nerede", oturum: o });
  assert.equal(n.body.devir, false);
  assert.equal(n.body.cevaplar.at(-1).metin, "Kargonuz 2 günde gelir.");
  assert.ok(!("lead_mod" in n.body));
});

test("web: bulunamazsa 'lead' → yazıyla insan isteği lead formunu açar (lead_mod yok, devir yok); 'yok' → olağan akış", async () => {
  const s = setup();
  const a = await botKur(s, { bulunamazsa: "lead", menu: [] });
  const o = await oturumAc(s, a.key);
  const r = await s.w(a.key, "mesaj", { metin: "bir insanla görüşmek istiyorum", oturum: o });
  assert.equal(r.body.devir, false);
  assert.equal(r.body.lead_iste, true);
  assert.ok(!("lead_mod" in r.body));
  assert.equal(r.body.cevaplar.at(-1).metin, METIN.tr.lead_istek);
  assert.equal(Number(konusmaW(s, o).devir), 0);

  const s2 = setup();
  const b = await botKur(s2, { bulunamazsa: "yok", menu: [] });
  const o2 = await oturumAc(s2, b.key);
  const y = await s2.w(b.key, "mesaj", { metin: "bir insanla görüşmek istiyorum", oturum: o2 });
  assert.equal(y.body.devir, false);
  assert.equal(y.body.lead_iste, false);
  assert.ok(!("lead_mod" in y.body));
});

test("web: 'yok' ama menüde 'insan' butonu varsa yazıyla istek yine ekip formunu açar", async () => {
  const s = setup();
  const { key } = await botKur(s, { bulunamazsa: "yok", menu: [{ etiket: "Bir insanla görüş", hedef: "insan" }] });
  const r = await s.w(key, "mesaj", { metin: "canlı destek", oturum: await oturumAc(s, key) });
  assert.equal(r.body.lead_iste, true);
  assert.equal(r.body.lead_mod, "ekip");
});

test("geriye uyum: lead_mod gerekmeyen yanıtlarda anahtar yok; 'lead' butonu yalnız lead_iste döner", async () => {
  const s = setup();
  const { key } = await botKur(s);
  const a = await s.w(key, "mesaj", { buton: "n:kargo" });
  assert.deepEqual(Object.keys(a.body).sort(), ["cevaplar", "devir", "lead_iste", "ok", "oturum"]);
  const l = await s.w(key, "mesaj", { buton: "lead", oturum: a.body.oturum });
  assert.equal(l.body.lead_iste, true);
  assert.deepEqual(Object.keys(l.body).sort(), ["cevaplar", "devir", "lead_iste", "ok", "oturum"]);
});

test("devirdeyken bot susar: yeni mesaj cevapsız, lead_mod/lead_iste tekrar gelmez", async () => {
  const s = setup();
  const { key } = await botKur(s);
  const o = await oturumAc(s, key);
  await devirAcW(s, key, o);
  const r = await s.w(key, "mesaj", { metin: "bir insanla görüşmek istiyorum", oturum: o });
  assert.equal(r.body.devir, true);
  assert.equal(r.body.lead_iste, false);
  assert.ok(!("lead_mod" in r.body));
  assert.equal(r.body.cevaplar.length, 0);
});

test("/lead (ekip formu): notu kaydedilir, konuşmaya bağlanır, teşekkür e-postayı anar; panel konuşma ayrıntısında görünür; devir + lead tek e-postada", async () => {
  const s = setup();
  const { id, key } = await botKur(s, { bildirim_eposta: "sahip@marka.com" });
  const o = await oturumAc(s, key);
  await s.w(key, "mesaj", { buton: "insan", oturum: o });
  assert.equal(s.posta.length, 0, "e-posta gelmeden bildirim yok");
  const r = await s.w(key, "lead", { eposta: "a$&b@ornek.com", ad: "", notu: "Kurumsal paket için arayın", onay: true, ekip: true, oturum: o });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.cevap.metin, METIN.tr.lead_tesekkur_ekip.replace("{eposta}", () => "a$&b@ornek.com"));
  assert.ok(r.body.cevap.metin.includes("a$&b@ornek.com"));
  const k = konusmaW(s, o);
  const lead = s.db.prepare("SELECT * FROM bot_leads WHERE bot_id = ?").get(id);
  assert.equal(lead.notu, "Kurumsal paket için arayın");
  assert.equal(lead.eposta, "a$&b@ornek.com");
  assert.equal(Number(lead.konusma_id), Number(k.id));
  assert.equal(s.posta.length, 1, "tek devir e-postası (lead bilgileriyle)");
  assert.equal(s.posta[0].m.replyTo, "a$&b@ornek.com");
  const p = await s.call("GET", `/gen/bot/${id}/konusma/${k.id}`);
  assert.equal(p.status, 200, JSON.stringify(p.body));
  assert.equal(p.body.lead.eposta, "a$&b@ornek.com");
  assert.equal(p.body.lead.notu, "Kurumsal paket için arayın");
  assert.ok(p.body.mesajlar.some(m => m.metin === r.body.cevap.metin));
  // devir yokken (olağan lead formu) eski teşekkür metni
  const o2 = await oturumAc(s, key);
  const r2 = await s.w(key, "lead", { eposta: "b@ornek.com", onay: true, oturum: o2 });
  assert.equal(r2.body.cevap.metin, METIN.tr.lead_tesekkur);
});

test("panel 'Test et': insan butonu ve yazıyla istek lead_mod 'ekip' döner; konuşma/lead/e-posta yazılmaz", async () => {
  const s = setup();
  const { id } = await botKur(s, { bildirim_eposta: "sahip@marka.com" });
  const once = n => Number(s.db.prepare(`SELECT COUNT(*) AS n FROM ${n}`).get().n);
  const t = await s.call("POST", `/gen/bot/${id}/test`, { body: { buton: "insan" } });
  assert.equal(t.status, 200, JSON.stringify(t.body));
  assert.equal(t.body.devir, false, "web'de devir e-postadan sonra açılır");
  assert.equal(t.body.lead_iste, true);
  assert.equal(t.body.lead_mod, "ekip");
  const y = await s.call("POST", `/gen/bot/${id}/test`, { body: { metin: "ekibinizle görüşmek istiyorum" } });
  assert.equal(y.body.lead_mod, "ekip");
  const n = await s.call("POST", `/gen/bot/${id}/test`, { body: { buton: "n:kargo" } });
  assert.ok(!("lead_mod" in n.body));
  assert.equal(once("bot_conversations"), 0);
  assert.equal(once("bot_messages"), 0);
  assert.equal(once("bot_leads"), 0);
  assert.equal(s.posta.length, 0);
});

// ---------- IG ----------
function igKur(s, id) {
  s.db.prepare("UPDATE chatbots SET ig_aktif = 1, ig_hesap = ? WHERE id = ?").run(IGID, id);
}
async function igHazirla(s, ek = {}) {
  s.db.prepare("INSERT INTO social_accounts (user_id, platform, handle, external_id, status) VALUES (?, 'instagram', 'ornekmarka', ?, 'connected')").run(s.A, IGID);
  s.db.prepare("INSERT INTO oauth_tokens (user_id, platform, access_token, scope) VALUES (?, 'instagram', ?, ?)")
    .run(s.A, await encrypt(s.env, "IGAA-sahte"), "instagram_business_basic,instagram_business_manage_messages");
  const b = await botKur(s, ek);
  igKur(s, b.id);
  return b;
}
const olay = ev => ({ object: "instagram", entry: [{ id: IGID, time: NOW, messaging: [ev] }] });
const igMesaj = (mid, text, ts = NOW) => olay({ sender: { id: IGSID }, recipient: { id: IGID }, timestamp: ts, message: { mid, text } });
const igKonusma = s => s.db.prepare("SELECT * FROM bot_conversations WHERE kanal = 'ig'").get();

test("IG 'insan' postback → devir, metin e-posta ister, lead beklemesi; devirde gelen e-posta lead olur + teşekkür adresi anar", async () => {
  const s = setup();
  const { id } = await igHazirla(s, { bildirim_eposta: "sahip@marka.com" });
  assert.equal(await s.hook(olay({ sender: { id: IGSID }, recipient: { id: IGID }, timestamp: NOW, postback: { mid: "pb.1", payload: "insan", title: "İnsan" } })), 200);
  assert.equal(s.gonderim.length, 1);
  assert.equal(s.gonderim[0].message.text, METIN.tr.devir_ig);
  assert.match(METIN.tr.devir_ig, /e-posta adresinizi/);
  assert.ok(!JSON.stringify(s.gonderim[0]).includes("lead_mod"));
  let k = igKonusma(s);
  assert.equal(Number(k.devir), 1);
  assert.equal(k.bekleyen, "lead");
  assert.equal(s.posta.length, 1, "devir e-postası");
  assert.equal(await s.hook(igMesaj("mid.e1", "ali@ornek.com", NOW + 1000)), 200);
  assert.equal(s.gonderim.length, 2);
  assert.equal(s.gonderim[1].message.text, METIN.tr.lead_tesekkur_ekip.replace("{eposta}", "ali@ornek.com"));
  k = igKonusma(s);
  assert.equal(k.bekleyen, null);
  assert.equal(Number(k.devir), 1);
  const lead = s.db.prepare("SELECT * FROM bot_leads WHERE bot_id = ?").get(id);
  assert.equal(lead.eposta, "ali@ornek.com");
  assert.equal(lead.kanal, "ig");
  assert.equal(s.posta.length, 2, "ayrı lead e-postası");
  // sonraki mesaj: devirde bot susar
  assert.equal(await s.hook(igMesaj("mid.e2", "teşekkürler", NOW + 2000)), 200);
  assert.equal(s.gonderim.length, 2);
});

test("IG devirde e-postasız mesaj → bekleme düşer, bot susar; yazıyla insan isteği de devir açar", async () => {
  const s = setup();
  await igHazirla(s);
  assert.equal(await s.hook(igMesaj("mid.h1", "bir insanla görüşmek istiyorum")), 200);
  assert.equal(s.gonderim.length, 1);
  assert.equal(s.gonderim[0].message.text, METIN.tr.devir_ig);
  assert.equal(igKonusma(s).bekleyen, "lead");
  assert.equal(await s.hook(igMesaj("mid.h2", "orada mısınız", NOW + 1000)), 200);
  assert.equal(s.gonderim.length, 1, "devirde cevap yok");
  const k = igKonusma(s);
  assert.equal(k.bekleyen, null);
  assert.equal(Number(k.devir), 1);
});

// ---------- inceleme düzeltmeleri ----------
test("web: hazır niyet eşleşirse yazıyla insan isteğinden önce gelir (site botunun 'ekip' niyeti yazarak ulaşılır)", async () => {
  const s = setup();
  const niyetler = [...NIYET, { k: "ekip", ad: "Ekip", ornekler: ["ekiple görüşmek istiyorum", "ekibinizle görüşmek istiyorum"], cevap: "Ekibimizle tanışın.",
    butonlar: [{ etiket: "Görüşme ayarla", hedef: "n:kargo" }] }];
  const { key } = await botKur(s, { niyetler, bildirim_eposta: "sahip@marka.com" });
  const o = await oturumAc(s, key);
  const r = await s.w(key, "mesaj", { metin: "Ekibinizle görüşmek istiyorum", oturum: o });
  assert.equal(r.body.devir, false);
  assert.equal(r.body.cevaplar.at(-1).metin, "Ekibimizle tanışın.");
  assert.ok(!("lead_mod" in r.body));
  assert.equal(Number(konusmaW(s, o).devir), 0);
  assert.equal(s.posta.length, 0, "devir e-postası yok");
  // eşleşme yoksa aynı akış devri açar
  const y = await s.w(key, "mesaj", { metin: "bir yetkiliye bağlanmak istiyorum", oturum: o });
  assert.equal(y.body.lead_iste, true);
  assert.equal(y.body.lead_mod, "ekip");
});

test("web devirdeyken 'insan'/'lead' butonu formu yeniden açar: cevapsız, devir yeniden açılmaz, sistem mesajı/e-posta yok", async () => {
  const s = setup();
  const { key } = await botKur(s, { bildirim_eposta: "sahip@marka.com" });
  const o = await oturumAc(s, key);
  await devirAcW(s, key, o);
  assert.equal(s.posta.length, 1);
  for (const buton of ["insan", "lead"]) {
    const r = await s.w(key, "mesaj", { buton, oturum: o });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.devir, true, buton);
    assert.equal(r.body.lead_iste, true, buton);
    assert.equal(r.body.lead_mod, "ekip", buton);
    assert.equal(r.body.cevaplar.length, 0, buton);
  }
  const k = konusmaW(s, o);
  assert.deepEqual(sistemler(s, k.id), ["devir_acildi", "lead_alindi"]);
  assert.equal(s.posta.length, 1, "ikinci devir e-postası yok");
});

test("/lead: 10 dk içinde önce olağan lead, sonra farklı e-posta/mesajlı ekip formu → yeni lead + bildirim + teşekkür kaydı; aynısı yeniden → yalnız güncelleme", async () => {
  const s = setup();
  const { id, key } = await botKur(s, { bildirim_eposta: "sahip@marka.com" });
  const o = await oturumAc(s, key);
  const l1 = await s.w(key, "lead", { ...LEAD, oturum: o });
  assert.equal(l1.status, 200, JSON.stringify(l1.body));
  assert.equal(s.posta.length, 1, "ilk lead e-postası");
  // devir zaten açık (ör. panelden devralındı): ekip formu ayrı "lead" bildirimi tetikler
  s.db.prepare("UPDATE bot_conversations SET devir = 1 WHERE id = ?").run(konusmaW(s, o).id);
  const ekipLead = { eposta: "is@ornek.com", ad: "", notu: "Ekiple görüşmek istiyorum", onay: true, ekip: true, oturum: o };
  const r = await s.w(key, "lead", ekipLead);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.devir, true);
  assert.equal(r.body.cevap.metin, METIN.tr.lead_tesekkur_ekip.replace("{eposta}", "is@ornek.com"));
  assert.equal(s.posta.length, 2, "ekip formu ayrı bildirim");
  assert.doesNotMatch(s.posta[1].m.subject, /Bir insanla/);
  assert.equal(s.posta[1].m.replyTo, "is@ornek.com");
  assert.deepEqual(sistemler(s, konusmaW(s, o).id).filter(x => x === "devir_acildi"), [], "devir yeniden açılmaz");
  const leadler = s.db.prepare("SELECT eposta, notu FROM bot_leads WHERE bot_id = ? ORDER BY id").all(id);
  assert.equal(leadler.length, 2);
  assert.equal(leadler[1].notu, "Ekiple görüşmek istiyorum");
  const k = konusmaW(s, o);
  assert.ok(s.db.prepare("SELECT 1 FROM bot_messages WHERE konusma_id = ? AND rol = 'bot' AND metin = ?").get(k.id, r.body.cevap.metin));
  // çift tık / aynı içerik: yeni satır ve e-posta yok
  const r2 = await s.w(key, "lead", ekipLead);
  assert.equal(r2.status, 200, JSON.stringify(r2.body));
  assert.equal(s.posta.length, 2);
  assert.equal(Number(s.db.prepare("SELECT COUNT(*) AS n FROM bot_leads WHERE bot_id = ?").get(id).n), 2);
});

test("IG devirde lead beklerken e-postasız numaralı mesaj (sipariş no) lead sayılmaz: bot susar, bekleme düşer", async () => {
  const s = setup();
  const { id } = await igHazirla(s, { bildirim_eposta: "sahip@marka.com" });
  assert.equal(await s.hook(igMesaj("mid.n1", "bir insanla görüşmek istiyorum")), 200);
  assert.equal(s.gonderim.length, 1);
  assert.equal(igKonusma(s).bekleyen, "lead");
  assert.equal(await s.hook(igMesaj("mid.n2", "Sipariş numaram 123456789", NOW + 1000)), 200);
  assert.equal(s.gonderim.length, 1, "otomatik teşekkür yok");
  assert.equal(Number(s.db.prepare("SELECT COUNT(*) AS n FROM bot_leads WHERE bot_id = ?").get(id).n), 0);
  const k = igKonusma(s);
  assert.equal(k.bekleyen, null);
  assert.equal(Number(k.devir), 1);
});
