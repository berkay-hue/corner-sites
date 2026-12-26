// node --test src/chatbot-botcfg.test.mjs — botcfg (26.12 log izleyici): GET /bot/w/:key/config canlıda 2–11 ms CPU (ücretsiz plan 10 ms),
// 403 ve OPTIONS bile 3–6 ms. Kök neden (yerel workerd V8 profili): her widget isteği botun bütün satırını (b.*: niyetler + dizin + bilgi,
// canlıda ≈ 60 KB) D1'den taşıyıp JSON'dan çözüyordu; ayrıca index.js route() /bot/* için kullanılmayan allowedOrigin'i hesaplıyordu.
// Düzeltme: satır uca göre okunur (OPTIONS yalnız web_alanlar; config/yeni/puan kapı + config sütunları; yalnız POST mesaj/lead b.*),
// /bot/* yönlendirmesi allowedOrigin'den önce. Testler: SQL seçimi, kullanılan her alanın seçilmiş olması (Proxy), taşınan boyut,
// davranış eşdeğerliği (eski b.* okumasıyla her durumda aynı durum kodu + başlıklar + gövde + D1 durumu), göç öncesi düşüş, hata yolu,
// index.js sırası. D1 yerine node:sqlite; ağ yok.
import { test } from "node:test";
import assert from "node:assert/strict";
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

const { chatbot, wBotSql, _wYeniSifirla, _wKisaSifirla } = await import("./chatbot.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const GOC = ["0001_metrics", "0002_oauth", "0018_plans", "0022_chatbot", "0032_chatbot_bildirim"].map(n => read(`../migrations/${n}.sql`));
const GORULME = read("../migrations/0057_chatbot_gorulme.sql");
const INDEX = read("./index.js");

const W_BOT_SEC = wBotSql("POST", "mesaj");
const W_BOT_KISA = wBotSql("GET", "config");
const W_BOT_ON = wBotSql("OPTIONS", "config");
const widgetOkuma = sql => /^SELECT b\.[\s\S]*WHERE b\.web_anahtar = \?$/.test(sql);

// o.eski: widget satır okuması eski koddaki gibi W_BOT_SEC (b.*) ile yapılır → eşdeğerlik referansı
// o.log: [sql, satırın JSON boyutu]; o.eksik: kısa satırda olmayan ama okunan alanlar; o.boz: SQL'i bu düzenli ifadeye uyan çağrı hata atar
function d1(db, o = {}) {
  o.log = []; o.eksik = new Set();
  const izle = (sql, x) => {
    if (!widgetOkuma(sql) || sql === W_BOT_SEC) return x;
    return new Proxy(x, { get(t, k) { if (typeof k === "string" && k !== "then" && !(k in t)) o.eksik.add(k); return t[k]; } });
  };
  const stmt = (sql0, args = []) => {
    const sql = o.eski && widgetOkuma(sql0) ? W_BOT_SEC : sql0;
    const kontrol = () => { if (o.boz && o.boz.test(sql)) throw new Error(o.bozMesaj || "D1_ERROR: boz"); };
    return {
      bind: (...a) => stmt(sql0, a),
      all: async () => { kontrol(); return { results: db.prepare(sql).all(...args).map(r => ({ ...r })) }; },
      first: async () => {
        kontrol();
        const r = db.prepare(sql).get(...args);
        o.log.push([sql, r ? JSON.stringify(r).length : 0]);
        return r ? izle(sql, { ...r }) : null;
      },
      run: async () => {
        kontrol();
        const i = db.prepare(sql).run(...args);
        return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } };
      },
      _b: () => {
        const results = db.prepare(sql).all(...args).map(r => ({ ...r }));
        return { success: true, results, meta: { changes: Number(db.prepare("SELECT changes() AS c").get().c) } };
      },
    };
  };
  const batch = async ss => {
    db.exec("BEGIN");
    try { const out = []; for (const s of ss) out.push(s._b()); db.exec("COMMIT"); return out; }
    catch (e) { db.exec("ROLLBACK"); throw e; }
  };
  return { prepare: sql => stmt(sql), batch };
}

const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co", SITE = "https://ornek.com";
const NOW = Date.UTC(2026, 11, 26, 9, 0, 0);
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);
const ENV = { ACCOUNTS_ENABLED: "1", BOT_ENABLED: "1", GEN_SALT: "salt", PBKDF2_ITER: "10000" };
const BUYUK = "Bilgi metni. ".repeat(1538).slice(0, 20000); // BOT_LIM.BILGI (canlıda niyetler + dizin ≈ 60 KB; burada bilgi ile şişirilir)

async function setup({ on0057 = false, eski = false, plan = "pro" } = {}) {
  _wYeniSifirla();
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(SCHEMA);
  for (const m of GOC) db.exec(m);
  if (!on0057) db.exec(GORULME);
  const uid = Number(db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, 'a@x.co', 'a', 'brand', 'x')").run(SMC).lastInsertRowid);
  db.prepare("UPDATE users SET plan = ? WHERE id = ?").run(plan, uid);
  db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(tok("A")), uid);
  const o = { eski };
  const env = { DB: d1(db, o), ...ENV };
  const s = { db, env, o, now: NOW, uid };
  s.panel = async (method, path, body) => {
    const text = body === undefined ? undefined : JSON.stringify(body);
    const headers = { "content-type": "application/json", authorization: `Bearer ${tok("A")}` };
    if (text !== undefined) headers["content-length"] = String(Buffer.byteLength(text));
    const req = new Request(`https://forms.test${path}`, { method, headers, body: text });
    const res = await chatbot(req, new URL(req.url), env, APP, {}, { rotaAcik: () => true, now: s.now });
    return { status: res.status, body: await res.json() };
  };
  // widget isteği: yanıt (durum, sıralı başlıklar, gövde metni) — oturum kimliği rastgele olduğundan gövdede s_X'e çevrilir
  s.w = async (key, uc, { method = "GET", origin = SITE, body } = {}) => {
    const headers = {};
    if (origin) headers.origin = origin;
    const text = body === undefined ? undefined : JSON.stringify(body);
    if (text !== undefined) { headers["content-type"] = "application/json"; headers["content-length"] = String(Buffer.byteLength(text)); }
    const req = new Request(`https://forms.test/bot/w/${key}/${uc}`, { method, headers, body: text });
    const res = await chatbot(req, new URL(req.url), env, null, {}, { now: s.now, ip: "203.0.113.7" });
    const t = await res.text();
    const oturum = /"oturum":"(s_[A-Za-z0-9_-]{22})"/.exec(t)?.[1];
    return { status: res.status, headers: [...res.headers.entries()].sort(), text: t.replace(/s_[A-Za-z0-9_-]{22}/g, "s_X"), oturum };
  };
  return s;
}
async function botKur(s) {
  const b = (await s.panel("POST", "/gen/bot", { ad: "Mağaza", sablon: "genel" })).body.bot;
  s.db.prepare("UPDATE chatbots SET web_aktif = 1, web_alanlar = ?, bilgi = ?, persona = ?, web_gorunum = ? WHERE id = ?")
    .run(JSON.stringify(["ornek.com", "*.magaza.com"]), BUYUK, "Samimi ve kısa.", JSON.stringify({ renk: "#123456", baslik: "Destek" }), b.id);
  return { id: b.id, key: s.db.prepare("SELECT web_anahtar AS k FROM chatbots WHERE id = ?").get(b.id).k };
}
// D1 durumu (zaman damgaları ve rastgele oturum kimliği hariç)
const durum = db => ({
  bot: db.prepare("SELECT id, aktif, web_aktif, web_son_gorulme IS NOT NULL AS g FROM chatbots ORDER BY id").all().map(r => ({ ...r })),
  konusma: db.prepare("SELECT bot_id, kanal, dil, devir, okunmadi, mesaj_sayisi, son_mesaj, puan FROM bot_conversations ORDER BY id").all().map(r => ({ ...r })),
  mesaj: db.prepare("SELECT rol, metin, kaynak, niyet FROM bot_messages ORDER BY id").all().map(r => ({ ...r })),
  lead: db.prepare("SELECT ad, eposta, notu FROM bot_leads ORDER BY id").all().map(r => ({ ...r })),
});

// ---------- SQL seçimi ----------
test("satır seçimi uca göre: OPTIONS yalnız web_alanlar; config/yeni/puan/uyuşmayan uç kısa; yalnız POST mesaj ve lead b.*", () => {
  assert.equal(W_BOT_ON, "SELECT b.web_alanlar FROM chatbots b JOIN users u ON u.id = b.user_id WHERE b.web_anahtar = ?");
  for (const uc of ["config", "mesaj", "lead", "yeni", "puan", "yok"]) assert.equal(wBotSql("OPTIONS", uc), W_BOT_ON, uc);
  for (const [m, uc] of [["GET", "config"], ["POST", "yeni"], ["POST", "puan"], ["POST", "config"], ["GET", "mesaj"], ["GET", "lead"], ["GET", "yok"], ["PUT", "mesaj"], ["DELETE", "lead"]])
    assert.equal(wBotSql(m, uc), W_BOT_KISA, `${m} ${uc}`);
  assert.equal(wBotSql("POST", "mesaj"), W_BOT_SEC);
  assert.equal(wBotSql("POST", "lead"), W_BOT_SEC);
  assert.match(W_BOT_SEC, /^SELECT b\.\*,/);
  // kısa okumada ağır metinler yok; satır seçimi (JOIN + anahtar) ve sira_no alt sorgusu b.* ile birebir
  assert.doesNotMatch(W_BOT_KISA, /b\.\*|niyetler|dizin|bilgi|persona|geri_donus|devir_mesaji|bildirim_eposta/);
  const kuyruk = q => q.slice(q.indexOf("u.plan AS u_plan"));
  assert.equal(kuyruk(W_BOT_KISA), kuyruk(W_BOT_SEC));
});

test("her widget okuması gerçek şemada derlenir (0057 sonrası); kısa okuma satırı aynı satırın alt kümesi", async () => {
  const s = await setup();
  const { key } = await botKur(s);
  const tam = { ...s.db.prepare(W_BOT_SEC).get(key) }, kisa = { ...s.db.prepare(W_BOT_KISA).get(key) }, on = { ...s.db.prepare(W_BOT_ON).get(key) };
  for (const [k, v] of Object.entries(kisa)) assert.deepEqual(v, tam[k], k);
  assert.deepEqual(on, { web_alanlar: tam.web_alanlar });
});

// ---------- kullanılan alanlar seçilmiş mi + taşınan boyut ----------
test("OPTIONS/config/yeni/puan ve hata yolları seçilmemiş hiçbir bot alanını okumaz; taşınan satır ≤ 2 KB (eski b.* > 20 KB)", async () => {
  const s = await setup();
  const { key } = await botKur(s);
  const m = await s.w(key, "mesaj", { method: "POST", body: { metin: "Fiyatlarınız nedir?" } }); // oturum açmak için (b.*)
  assert.equal(m.status, 200, m.text);
  s.o.log.length = 0;
  const istekler = [
    ["config", { method: "OPTIONS" }], ["mesaj", { method: "OPTIONS" }], ["config", { method: "OPTIONS", origin: "https://kotu.com" }],
    ["config", {}], ["config", { origin: "https://kotu.com" }], ["config", { origin: null }], ["config", { method: "POST" }], ["yok", {}], ["mesaj", {}],
    ["yeni", { method: "POST", body: { oturum: m.oturum, son_id: 0 } }], ["puan", { method: "POST", body: { oturum: m.oturum, puan: 5 } }],
    ["yeni", { method: "POST", body: {} }], ["puan", { method: "POST", body: { oturum: m.oturum, puan: 9 } }],
  ];
  for (const [uc, o] of istekler) await s.w(key, uc, o);
  assert.deepEqual([...s.o.eksik], [], "kısa satırda olmayan alan okundu");
  const okuma = s.o.log.filter(([q]) => widgetOkuma(q));
  assert.equal(okuma.length, istekler.length);
  for (const [q, boy] of okuma) { assert.notEqual(q, W_BOT_SEC); assert.ok(boy > 0 && boy <= 2000, `${boy} B: ${q.slice(0, 40)}`); }
  // aynı satır b.* ile > 20 KB taşırdı (canlıda ≈ 60 KB)
  assert.ok(JSON.stringify(s.db.prepare(W_BOT_SEC).get(key)).length > 20000);
  // mesaj/lead: b.* (cevap motoru niyetler/dizin/bilgi kullanır)
  s.o.log.length = 0;
  await s.w(key, "mesaj", { method: "POST", body: { metin: "Çalışma saatleriniz nedir?", oturum: m.oturum } });
  await s.w(key, "lead", { method: "POST", body: { oturum: m.oturum, onay: true, ad: "Ali", eposta: "ali@ornek.com" } });
  assert.deepEqual(s.o.log.filter(([q]) => widgetOkuma(q)).map(([q]) => q), [W_BOT_SEC, W_BOT_SEC]);
});

// ---------- davranış eşdeğerliği ----------
// Aynı istek dizisi iki ayrı ama eş D1'de: biri eski okuma (her widget okuması W_BOT_SEC), biri yeni. Her yanıt (durum, bütün başlıklar,
// gövde) ve son D1 durumu birebir aynı olmalı.
async function dizi(s) {
  const out = [];
  const kaydet = async (ad, p) => { const r = await p; out.push([ad, r.status, r.headers, r.text]); return r; };
  const { id, key } = await botKur(s);
  const yokKey = "wk_" + "Z".repeat(24);
  await kaydet("opt ok", s.w(key, "config", { method: "OPTIONS" }));
  await kaydet("opt mesaj ok", s.w(key, "mesaj", { method: "OPTIONS", origin: "https://shop.magaza.com" }));
  await kaydet("opt 403", s.w(key, "mesaj", { method: "OPTIONS", origin: "https://kotu.com" }));
  await kaydet("opt origin yok", s.w(key, "config", { method: "OPTIONS", origin: null }));
  await kaydet("opt 404", s.w(yokKey, "config", { method: "OPTIONS" }));
  await kaydet("opt biçimsiz", s.w("wk_kisa", "config", { method: "OPTIONS" }));
  await kaydet("config ok", s.w(key, "config"));
  await kaydet("config www", s.w(key, "config", { origin: "https://www.ornek.com" }));
  await kaydet("config 403", s.w(key, "config", { origin: "https://kotu.com" }));
  await kaydet("config http", s.w(key, "config", { origin: "http://ornek.com" }));
  await kaydet("config origin yok", s.w(key, "config", { origin: null }));
  await kaydet("config 404", s.w(yokKey, "config"));
  await kaydet("config POST 405", s.w(key, "config", { method: "POST", body: {} }));
  await kaydet("mesaj GET 405", s.w(key, "mesaj"));
  await kaydet("bilinmeyen uç", s.w(key, "yok"));
  const m = await kaydet("mesaj", s.w(key, "mesaj", { method: "POST", body: { metin: "Fiyatlarınız nedir?" } }));
  await kaydet("mesaj 403", s.w(key, "mesaj", { method: "POST", origin: "https://kotu.com", body: { metin: "x" } }));
  await kaydet("yeni", s.w(key, "yeni", { method: "POST", body: { oturum: m.oturum, son_id: 0 } }));
  await kaydet("yeni oturumsuz", s.w(key, "yeni", { method: "POST", body: {} }));
  await kaydet("yeni yabancı", s.w(key, "yeni", { method: "POST", body: { oturum: "s_" + "Q".repeat(22) } }));
  await kaydet("yeni son_id", s.w(key, "yeni", { method: "POST", body: { oturum: m.oturum, son_id: -1 } }));
  await kaydet("yeni 403", s.w(key, "yeni", { method: "POST", origin: "https://kotu.com", body: { oturum: m.oturum } }));
  await kaydet("puan", s.w(key, "puan", { method: "POST", body: { oturum: m.oturum, puan: 4 } }));
  await kaydet("puan geçersiz", s.w(key, "puan", { method: "POST", body: { oturum: m.oturum, puan: 0 } }));
  await kaydet("puan yabancı", s.w(key, "puan", { method: "POST", body: { oturum: "s_" + "Q".repeat(22), puan: 3 } }));
  await kaydet("lead", s.w(key, "lead", { method: "POST", body: { oturum: m.oturum, onay: true, ad: "Ali", eposta: "ali@ornek.com" } }));
  await kaydet("lead onaysız", s.w(key, "lead", { method: "POST", body: { oturum: m.oturum, ad: "Ali" } }));
  // bot kapalı / web kapalı: config aktif:false, yeni/puan/mesaj 409, OPTIONS yine 204
  s.db.prepare("UPDATE chatbots SET aktif = 0 WHERE id = ?").run(id);
  await kaydet("kapalı config", s.w(key, "config"));
  await kaydet("kapalı opt", s.w(key, "config", { method: "OPTIONS" }));
  await kaydet("kapalı yeni", s.w(key, "yeni", { method: "POST", body: { oturum: m.oturum } }));
  await kaydet("kapalı puan", s.w(key, "puan", { method: "POST", body: { oturum: m.oturum, puan: 5 } }));
  await kaydet("kapalı mesaj", s.w(key, "mesaj", { method: "POST", body: { metin: "x" } }));
  s.db.prepare("UPDATE chatbots SET aktif = 1, web_aktif = 0 WHERE id = ?").run(id);
  await kaydet("web kapalı config", s.w(key, "config"));
  await kaydet("web kapalı yeni", s.w(key, "yeni", { method: "POST", body: { oturum: m.oturum } }));
  s.db.prepare("UPDATE chatbots SET web_aktif = 1 WHERE id = ?").run(id);
  // plan sınırı: pro 5 bot; 6. bot (sira_no 5) kapalı, 1. bot açık
  const ekKey = [];
  for (let i = 0; i < 5; i++) {
    const k = "wk_" + String(i).repeat(24);
    s.db.prepare("INSERT INTO chatbots (user_id, ad, web_aktif, web_anahtar, web_alanlar) VALUES (?, ?, 1, ?, ?)").run(s.uid, "Ek " + i, k, JSON.stringify(["ornek.com"]));
    ekKey.push(k);
  }
  await kaydet("plan 1. bot", s.w(key, "config"));
  await kaydet("plan 6. bot config", s.w(ekKey[4], "config"));
  await kaydet("plan 6. bot yeni", s.w(ekKey[4], "yeni", { method: "POST", body: { oturum: m.oturum } }));
  await kaydet("plan 6. bot opt", s.w(ekKey[4], "config", { method: "OPTIONS" }));
  // deneme bitti (demo, 30 gün önce açılmış hesap)
  s.db.prepare("UPDATE users SET plan = 'demo', created_at = datetime(?, 'unixepoch') WHERE id = ?").run(Math.floor((NOW - 40 * 864e5) / 1000), s.uid);
  await kaydet("deneme bitti config", s.w(key, "config"));
  await kaydet("deneme bitti puan", s.w(key, "puan", { method: "POST", body: { oturum: m.oturum, puan: 2 } }));
  // servis kapalı
  const env0 = s.env; s.env.BOT_ENABLED = "0";
  await kaydet("servis kapalı opt", s.w(key, "config", { method: "OPTIONS" }));
  await kaydet("servis kapalı config", s.w(key, "config"));
  env0.BOT_ENABLED = "1";
  return out;
}

test("eşdeğerlik: OPTIONS/config/yeni/puan/mesaj/lead + kapalı/plan/deneme/servis durumlarında yanıtlar ve D1 durumu eski b.* okumasıyla birebir", async () => {
  const eski = await setup({ eski: true }), yeni = await setup();
  const a = await dizi(eski), b = await dizi(yeni);
  assert.equal(a.length, b.length);
  for (let i = 0; i < a.length; i++) assert.deepEqual(b[i], a[i], a[i][0]);
  assert.deepEqual(durum(yeni.db), durum(eski.db));
  // dizi gerçekten her dalı geziyor (durum kodları sırayla)
  assert.deepEqual(b.map(x => x[1]), [204, 204, 403, 403, 404, 404, 200, 200, 403, 403, 403, 404, 405, 405, 404, 200, 403, 200, 404, 404, 400, 403,
    200, 400, 404, 200, 400, 200, 204, 409, 409, 409, 200, 409, 200, 200, 409, 204, 200, 409, 503, 503]);
  assert.equal(durum(yeni.db).lead.length, 1);
  assert.equal(durum(yeni.db).konusma[0].puan, 4);
  // referans gerçekten eski okumayı kullandı, yenisi kullanmadı (OPTIONS/config/yeni/puan)
  assert.ok(eski.o.log.filter(([q]) => widgetOkuma(q)).every(([q]) => q === W_BOT_SEC));
  assert.ok(yeni.o.log.some(([q]) => q === W_BOT_KISA) && yeni.o.log.some(([q]) => q === W_BOT_ON));
  // CORS sözleşmesi örnekleri (eşdeğerliğin yanında açıkça): izinli OPTIONS ACAO + vary, izinsiz OPTIONS ACAO yok, izinsiz GET "*"
  const bul = ad => Object.fromEntries(b.find(x => x[0] === ad)[2]);
  assert.equal(bul("opt ok")["access-control-allow-origin"], SITE);
  assert.equal(bul("opt ok")["access-control-allow-methods"], "GET, POST");
  assert.equal(bul("opt 403")["access-control-allow-origin"], undefined);
  assert.equal(bul("config 403")["access-control-allow-origin"], "*");
  assert.equal(b.find(x => x[0] === "opt 403")[1], 403);
  assert.equal(b.find(x => x[0] === "plan 6. bot config")[3], '{"ok":true,"aktif":false}');
});

// ---------- göç öncesi + hata yolu ----------
test("0057 öncesi: kısa okuma 'no such column' → b.* ile yeniden okunur; config yanıtı eskisiyle aynı, görülme yazılmaz", async () => {
  const eski = await setup({ on0057: true, eski: true }), yeni = await setup({ on0057: true });
  const ke = (await botKur(eski)).key, ky = (await botKur(yeni)).key;
  _wKisaSifirla();
  const log = console.log; const satir = []; console.log = (...a) => satir.push(a.join(" "));
  try {
    for (const [uc, o] of [["config", {}], ["config", { method: "OPTIONS" }], ["yeni", { method: "POST", body: { oturum: "s_" + "Q".repeat(22) } }]]) {
      const a = await eski.w(ke, uc, o), b = await yeni.w(ky, uc, o);
      assert.deepEqual([b.status, b.headers, b.text], [a.status, a.headers, a.text], uc);
    }
  } finally { console.log = log; }
  // düşüş görünür: yalıtım başına tek kayıt, yalnız D1 hata metni (iki düşüş → tek satır)
  const dusus = satir.filter(x => x.startsWith("bot w kisa dusus"));
  assert.equal(dusus.length, 1, satir.join(" | "));
  assert.match(dusus[0], /no such column: (b\.)?web_son_gorulme/);
  const c = await yeni.w(ky, "config");
  assert.equal(c.status, 200, c.text);
  assert.equal(JSON.parse(c.text).aktif, true);
  const q = yeni.o.log.filter(([s]) => widgetOkuma(s)).map(([s]) => s);
  assert.ok(q.includes(W_BOT_SEC), "düşüş b.* okudu");
  assert.ok(!("web_son_gorulme" in yeni.db.prepare("SELECT * FROM chatbots LIMIT 1").get()));
});

test("kısa okuma başka bir D1 hatası verirse düşüş yok: eskisi gibi 500 server ('*' ile okunur), not_ready değil", async () => {
  const s = await setup();
  const { key } = await botKur(s);
  s.o.boz = /^SELECT b\.id, b\.user_id/; s.o.bozMesaj = "D1_ERROR: aşırı yük";
  const log = console.log; const satir = []; console.log = (...a) => satir.push(a.join(" "));
  try {
    const r = await s.w(key, "config");
    assert.equal(r.status, 500);
    assert.equal(r.text, '{"ok":false,"error":"server"}');
    assert.equal(Object.fromEntries(r.headers)["access-control-allow-origin"], "*");
  } finally { console.log = log; }
  assert.ok(!s.o.log.some(([q]) => q === W_BOT_SEC), "b.*'a düşülmedi");
  assert.ok(satir.some(x => x.startsWith("bot w config")), "eski hata kaydı aynen");
  // kısa okuma göç öncesi hatası verip b.* de verirse (tablo yok) eskisi gibi 503 not_ready
  s.o.boz = /FROM chatbots b/; s.o.bozMesaj = "D1_ERROR: no such table: chatbots";
  const r2 = await s.w(key, "config");
  assert.equal(r2.status, 503);
  assert.equal(r2.text, '{"ok":false,"error":"not_ready"}');
});

// ---------- index.js yönlendirmesi ----------
test("index.js route(): /bot/* allowedOrigin'den önce yönlenir ve chatbot'a origin null geçer (widget/webhook platform origin'ini kullanmaz)", () => {
  const govde = INDEX.slice(INDEX.indexOf("async function route(req, env, ctx)"));
  const bot = govde.indexOf('if (url.pathname.startsWith("/bot/")) return chatbot(req, url, env, null, ctx);');
  const izin = govde.indexOf("allowedOrigin(env, req.headers.get(\"origin\"))");
  assert.ok(bot > 0, "/bot/ satırı");
  assert.ok(izin > bot, "allowedOrigin /bot/'tan sonra");
  // route() içinde /bot/'tan önce başka iş yok: yalnız URL ayrıştırma
  const once = govde.slice(govde.indexOf("{") + 1, bot).replace(/\/\/[^\n]*/g, "").trim();
  assert.equal(once, "const url = new URL(req.url);");
  // chatbot() /bot/* dallarında origin'i kullanmaz (yalnız /gen/bot dalında)
  const CB = read("./chatbot.js");
  const ch = CB.slice(CB.indexOf("export async function chatbot("), CB.indexOf("const m = req.method;", CB.indexOf("export async function chatbot(")));
  assert.match(ch, /startsWith\("\/bot\/w\/"\)\) return botWidgetRoute\(req, env, ctx, io\)/);
  assert.match(ch, /"\/bot\/ig\/webhook"\) return botIgWebhook\(req, env, ctx, io\)/);
  assert.match(ch, /startsWith\("\/bot\/"\)\) return botFail\(null, 404, "not_found"\)/);
});
