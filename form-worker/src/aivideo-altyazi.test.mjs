// node --test src/aivideo-altyazi.test.mjs — F18-1 kelime kelime altyazı (~/smc-ai-video/F18-VIRAL-PLAN.md §2 A3, §2F).
// Sunucu: aivideo-altyazi.js (alignment → kelime zamanları, x-ses-kelime başlığı) + generate.js ttsRoute /with-timestamps yolu
// (AIVIDEO_F18.altyazi bayrağı). İstemci: aivideo-seslendir.js kelimeCoz/ttsIste/calistir, aivideo-altyazi.js (SmcAvAltyazi:
// çizelge, güvenli alan, çizim), aivideo-disa.js kareCiz geri dönüşü. Gerçek ağ yok: ElevenLabs yanıtı belgedeki biçimde fixture.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { registerHooks, createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});

const { kelimeZamanlari, kelimeBaslik, sesB64, zamanliYanit, KELIME_MAX, KELIME_BASLIK_MAX } = await import("./aivideo-altyazi.js");
const { generate, sesAy, TTS_ZAMANLI_MAX } = await import("./generate.js");

const req = createRequire(import.meta.url);
const ASSET = new URL("../../sites/app.socialmediacorner.co/assets/", import.meta.url);
const SV = req(new URL("aivideo-seslendir.js", ASSET).pathname);
const AY = req(new URL("aivideo-altyazi.js", ASSET).pathname);
const SES = req(new URL("aivideo-ses.js", ASSET).pathname);
const D = req(new URL("aivideo-disa.js", ASSET).pathname);
const KAYNAK = f => readFileSync(new URL(f, ASSET), "utf8");

/* ElevenLabs with-timestamps belgesindeki alignment biçimi: karakter başına başlangıç/bitiş (sn) */
function hizala(metin, adim = 0.08, bosluk = 0.04) {
  const characters = [], character_start_times_seconds = [], character_end_times_seconds = [];
  let t = 0;
  for (const c of Array.from(metin)) {
    const d = c.trim() ? adim : bosluk;
    characters.push(c); character_start_times_seconds.push(+t.toFixed(3)); character_end_times_seconds.push(+(t + d).toFixed(3));
    t += d;
  }
  return { characters, character_start_times_seconds, character_end_times_seconds };
}
const MP3 = new Uint8Array([0x49, 0x44, 0x33, 0x04, 0x00, 0x00, 0xff, 0xfb, 0x90, 0x64]);
const b64 = u => Buffer.from(u).toString("base64");

/* ---------- sunucu: saf işlevler ---------- */

test("kelimeZamanlari: Türkçe metin boşlukla bölünür, noktalama kelimede kalır; ms tam sayı, azalmayan başlangıç", () => {
  const k = kelimeZamanlari(hizala("Merhaba, dünya! Şimdi başlıyoruz."));
  assert.deepEqual(k.map(x => x[0]), ["Merhaba,", "dünya!", "Şimdi", "başlıyoruz."]);
  for (let i = 0; i < k.length; i++) {
    assert.ok(Number.isInteger(k[i][1]) && Number.isInteger(k[i][2]));
    assert.ok(k[i][2] >= k[i][1]);
    if (i) assert.ok(k[i][1] >= k[i - 1][1]);
  }
  assert.equal(k[0][1], 0);
  assert.equal(k[0][2], 640); // "Merhaba," 8 karakter × 80 ms
  assert.equal(k[1][1], 680); // + 40 ms boşluk
});

test("kelimeZamanlari: tek başına '—' / '…' önceki kelimeye, baştakiler sonrakine eklenir; satır sonu ve çoklu boşluk ayırır", () => {
  assert.deepEqual(kelimeZamanlari(hizala("Bekle — sonra …")).map(x => x[0]), ["Bekle —", "sonra …"]);
  const bas = kelimeZamanlari(hizala("— Evet dedi"));
  assert.deepEqual(bas.map(x => x[0]), ["— Evet", "dedi"]);
  assert.equal(bas[0][1], 0, "baştaki işaretin başlangıcı korunur");
  assert.deepEqual(kelimeZamanlari(hizala("bir\niki  üç\t4")).map(x => x[0]), ["bir", "iki", "üç", "4"]);
  assert.equal(kelimeZamanlari(hizala("… — !")), null, "harfsiz metin → null");
});

test("kelimeZamanlari: null/uyumsuz/boş dizi, sonlu olmayan, negatif ya da 1 saati aşan zaman → null; boş karakter atlanır", () => {
  const ok = hizala("iki kelime");
  assert.equal(kelimeZamanlari(null), null);
  assert.equal(kelimeZamanlari("x"), null);
  assert.equal(kelimeZamanlari({ characters: [], character_start_times_seconds: [], character_end_times_seconds: [] }), null);
  assert.equal(kelimeZamanlari({ ...ok, character_end_times_seconds: ok.character_end_times_seconds.slice(1) }), null);
  assert.equal(kelimeZamanlari({ ...ok, character_start_times_seconds: ok.character_start_times_seconds.map((v, i) => i === 2 ? NaN : v) }), null);
  assert.equal(kelimeZamanlari({ ...ok, character_start_times_seconds: ok.character_start_times_seconds.map((v, i) => i === 2 ? -1 : v) }), null);
  assert.equal(kelimeZamanlari({ ...ok, character_end_times_seconds: ok.character_end_times_seconds.map((v, i) => i === 2 ? 4000 : v) }), null);
  const bosluklu = { characters: ["a", "", "b"], character_start_times_seconds: [0, 0.1, 0.2], character_end_times_seconds: [0.1, 0.2, 0.3] };
  assert.deepEqual(kelimeZamanlari(bosluklu), [["ab", 0, 300]]);
  // geriye giden zaman: başlangıç azalmaz, bitiş ≥ başlangıç
  const geri = { characters: ["a", " ", "b"], character_start_times_seconds: [0.5, 0.6, 0.2], character_end_times_seconds: [0.6, 0.6, 0.1] };
  assert.deepEqual(kelimeZamanlari(geri), [["a", 500, 600], ["b", 500, 500]]);
});

test("kelimeZamanlari: en çok KELIME_MAX kelime, kelime 64 karaktere kırpılır", () => {
  const k = kelimeZamanlari(hizala(Array.from({ length: KELIME_MAX + 30 }, (_, i) => "k" + i).join(" ") + " " + "u".repeat(80), 0.001, 0.001));
  assert.equal(k.length, KELIME_MAX);
  const u = kelimeZamanlari(hizala("u".repeat(80)));
  assert.equal(u[0][0].length, 64);
});

test("kelimeBaslik ↔ istemci kelimeCoz: Türkçe harfler gidip gelir (sn), sınır aşımı ve bozuk girdi → null", () => {
  const k = kelimeZamanlari(hizala("Çığır açan ölçüm, şöyle: İğde."));
  const x = kelimeBaslik(k);
  assert.match(x, /^[A-Za-z0-9+/=]+$/, "başlık ASCII base64");
  const c = SV.kelimeCoz(x);
  assert.deepEqual(c.map(e => e.k), ["Çığır", "açan", "ölçüm,", "şöyle:", "İğde."]);
  assert.equal(c[1].b, k[1][1] / 1000);
  assert.equal(c[1].s, k[1][2] / 1000);
  assert.equal(kelimeBaslik([]), null);
  assert.equal(kelimeBaslik(null), null);
  const cok = Array.from({ length: 400 }, (_, i) => ["uzunca-bir-kelime-" + i, i * 10, i * 10 + 5]);
  assert.equal(kelimeBaslik(cok), null, "base64 > KELIME_BASLIK_MAX → başlık yok");
  assert.ok(KELIME_BASLIK_MAX === 12000);
  // istemci reddeder: sürüm, boş, sırasız, s < b, bozuk base64/JSON, aşırı uzun
  const yap = o => Buffer.from(JSON.stringify(o), "utf8").toString("base64");
  assert.equal(SV.kelimeCoz(yap({ v: 2, k: [["a", 0, 1]] })), null);
  assert.equal(SV.kelimeCoz(yap({ v: 1, k: [] })), null);
  assert.equal(SV.kelimeCoz(yap({ v: 1, k: [["a", 100, 200], ["b", 50, 60]] })), null);
  assert.equal(SV.kelimeCoz(yap({ v: 1, k: [["a", 100, 50]] })), null);
  assert.equal(SV.kelimeCoz(yap({ v: 1, k: [["  ", 0, 1]] })), null);
  assert.equal(SV.kelimeCoz(yap({ v: 1, k: [[1, 0, 1]] })), null);
  assert.equal(SV.kelimeCoz("%%%"), null);
  assert.equal(SV.kelimeCoz(Buffer.from("{bozuk").toString("base64")), null);
  assert.equal(SV.kelimeCoz("A".repeat(12001)), null);
  assert.equal(SV.kelimeCoz(null), null);
  assert.equal(SV.kelimeCoz(""), null);
});

test("sesB64: fromBase64 yolu ve atob yolu aynı baytları verir; bozuk/boş → null; zamanliYanit ses yoksa null", () => {
  const s = b64(MP3);
  assert.deepEqual(Array.from(sesB64(s)), Array.from(MP3));
  assert.deepEqual(Array.from(sesB64(s, true)), Array.from(MP3));
  assert.equal(sesB64(""), null);
  assert.equal(sesB64(42), null);
  assert.equal(sesB64("@@@", true), null);
  assert.equal(zamanliYanit(null), null);
  assert.equal(zamanliYanit({ alignment: hizala("a") }), null);
  assert.equal(zamanliYanit({ audio_base64: "" }), null);
  const z = zamanliYanit({ audio_base64: s, alignment: hizala("Merhaba dünya"), normalized_alignment: null });
  assert.deepEqual(Array.from(z.audio), Array.from(MP3));
  assert.deepEqual(SV.kelimeCoz(z.kelime).map(e => e.k), ["Merhaba", "dünya"]);
  const y = zamanliYanit({ audio_base64: s, alignment: null, normalized_alignment: null });
  assert.equal(y.kelime, null, "alignment yok → ses var, kelime yok");
  // normalized_alignment kullanılmaz (sayılar yazıya çevrilmiş olabilir)
  assert.equal(zamanliYanit({ audio_base64: s, alignment: null, normalized_alignment: hizala("on iki") }).kelime, null);
});

/* ---------- sunucu: /gen/tts yolu (tts.test.mjs düzeneği, kısaltılmış) ---------- */

const SCHEMA = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
const MIG18 = readFileSync(new URL("../migrations/0018_plans.sql", import.meta.url), "utf8");
const hash = t => createHash("sha256").update(t).digest("hex");
const TOK = { pro: "P".repeat(43), yon: "Y".repeat(43) };
function freshDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  db.exec(MIG18);
  for (const who of Object.keys(TOK)) {
    const uid = Number(db.prepare("INSERT INTO users (site, email, name, role, pass, plan) VALUES ('app.socialmediacorner.co', ?, 'Ad', 'brand', 'x', 'pro')").run(`${who}@ornek.test`).lastInsertRowid);
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(TOK[who]), uid);
  }
  const yon = db.prepare("SELECT id FROM users WHERE email = 'yon@ornek.test'").get().id;
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (?, 'admin')").run(yon);
  return db;
}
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
const EL = "https://api.elevenlabs.io/v1/text-to-speech/";
const VID = "NNn9dv8zq2kUo7d3JSGG"; // tr-TR-Kadin
/* yanıt: zaman yolunda JSON (belgedeki biçim), normal yolda audio/mpeg */
function sahteEL(json = () => ({ audio_base64: b64(MP3), alignment: hizala("Merhaba dünya"), normalized_alignment: hizala("Merhaba dünya") })) {
  const calls = [];
  const f = async function (url, init) {
    if (this !== undefined) throw new TypeError("Illegal invocation");
    if (!String(url).startsWith(EL)) throw new Error("beklenmeyen fetch " + url);
    calls.push({ url: String(url), init, json: JSON.parse(init.body) });
    if (String(url).includes("/with-timestamps")) {
      const j = json();
      return new Response(typeof j === "string" ? j : JSON.stringify(j), { status: 200, headers: { "content-type": "application/json" } });
    }
    return new Response(MP3, { status: 200, headers: { "content-type": "audio/mpeg" } });
  };
  return { f, calls };
}
function kur({ f18, el = sahteEL() } = {}) {
  const db = freshDb();
  const env = { DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "salt", TURNSTILE_SECRET: "t", ELEVENLABS_API_KEY: "el-test-key" };
  if (f18 !== undefined) env.AIVIDEO_F18 = f18;
  const tts = async (body, who = "pro") => {
    const b = JSON.stringify(body);
    const headers = { "content-type": "application/json", "content-length": String(Buffer.byteLength(b)), "cf-connecting-ip": "203.0.113.7", authorization: "Bearer " + TOK[who] };
    const r = new Request("https://forms.test/gen/tts", { method: "POST", headers, body: b });
    const res = await generate(r, new URL(r.url), env, "https://app.socialmediacorner.co", { waitUntil() {} }, { fetch: el.f });
    const bytes = new Uint8Array(await res.arrayBuffer());
    return { status: res.status, headers: res.headers, bytes };
  };
  const ay = who => {
    const uid = db.prepare("SELECT id FROM users WHERE email = ?").get(`${who}@ornek.test`).id;
    return Number(db.prepare("SELECT n FROM gen_usage WHERE day = ? AND key = ?").get(sesAy(), "u:" + uid)?.n ?? 0);
  };
  const tc = () => Number(db.prepare("SELECT COALESCE(SUM(n), 0) AS n FROM gen_usage WHERE kind = 'tc'").get().n);
  return { tts, calls: el.calls, ay, tc };
}
const GOVDE = { metin: "Merhaba dünya", ses: "tr-TR-Kadin", yeni: true, zaman: true };

test("ttsRoute: bayrak '1' + zaman:true → /with-timestamps, Accept JSON; gövde aynı; ses baytları base64'ten; x-ses-kelime açık", async () => {
  const s = kur({ f18: JSON.stringify({ altyazi: "1" }) });
  const r = await s.tts(GOVDE);
  assert.equal(r.status, 200);
  assert.equal(s.calls.length, 1);
  assert.equal(s.calls[0].url, EL + VID + "/with-timestamps?output_format=mp3_44100_192");
  assert.equal(s.calls[0].init.headers.Accept, "application/json");
  assert.ok(!("zaman" in s.calls[0].json), "ElevenLabs gövdesi normal TTS ile aynı");
  assert.equal(s.calls[0].json.text, "Merhaba dünya");
  assert.equal(r.headers.get("content-type"), "audio/mpeg");
  assert.deepEqual(Array.from(r.bytes), Array.from(MP3));
  const k = SV.kelimeCoz(r.headers.get("x-ses-kelime"));
  assert.deepEqual(k.map(e => e.k), ["Merhaba", "dünya"]);
  assert.match(r.headers.get("access-control-expose-headers"), /x-ses-rid, x-ses-kalan.*x-ses-kelime/);
  assert.equal(s.ay("pro"), 1, "hak normal yolla aynı (1)");
});

test("ttsRoute: bayrak '' yalnız yönetim; kullanıcı listesi; kapalı/zamansız/örnek istek normal yol", async () => {
  const bos = kur({ f18: JSON.stringify({ altyazi: "" }) });
  const p = await bos.tts(GOVDE, "pro");
  assert.equal(bos.calls[0].url, EL + VID + "?output_format=mp3_44100_192");
  assert.equal(bos.calls[0].init.headers.Accept, "audio/mpeg");
  assert.equal(p.status, 200);
  assert.equal(p.headers.get("x-ses-kelime"), null);
  assert.doesNotMatch(p.headers.get("access-control-expose-headers"), /x-ses-kelime/);
  const y = await bos.tts(GOVDE, "yon");
  assert.ok(bos.calls[1].url.includes("/with-timestamps"), "yönetim hesabı (user_perms admin) açık");
  assert.ok(y.headers.get("x-ses-kelime"));
  // değişken hiç yok → "" (yalnız yönetim)
  const yok = kur();
  await yok.tts(GOVDE, "pro");
  assert.ok(!yok.calls[0].url.includes("/with-timestamps"));
  // kullanıcı listesi: pro kullanıcı id'si 1
  const liste = kur({ f18: JSON.stringify({ altyazi: "7,1" }) });
  await liste.tts(GOVDE, "pro");
  assert.ok(liste.calls[0].url.includes("/with-timestamps"));
  // bayrak açık ama zaman yok / zaman "true" (dize) / örnek dinleme → normal
  const acik = kur({ f18: JSON.stringify({ altyazi: "1" }) });
  await acik.tts({ metin: "Merhaba dünya", ses: "tr-TR-Kadin", yeni: true });
  await acik.tts({ metin: "Merhaba dünya", ses: "tr-TR-Kadin", yeni: true, zaman: "true" });
  await acik.tts({ ornek: true, ses: "tr-TR-Kadin", zaman: true });
  assert.equal(acik.calls.length, 3);
  for (const c of acik.calls) assert.ok(!c.url.includes("/with-timestamps"), c.url);
  // bozuk JSON bayrak → yalnız yönetim
  const bozuk = kur({ f18: "{bozuk" });
  await bozuk.tts(GOVDE, "pro");
  assert.ok(!bozuk.calls[0].url.includes("/with-timestamps"));
});

test("ttsRoute: zamanlı yanıt bozuk JSON / ses yok → 502 tts_hata ve aylık hak iade; alignment null → ses var, başlık yok", async () => {
  for (const j of [() => "{bozuk", () => ({ alignment: hizala("a") }), () => ({ audio_base64: "", alignment: null })]) {
    const s = kur({ f18: JSON.stringify({ altyazi: "1" }), el: sahteEL(j) });
    const r = await s.tts(GOVDE);
    assert.equal(r.status, 502);
    assert.equal(JSON.parse(new TextDecoder().decode(r.bytes)).error, "tts_hata");
    assert.equal(r.headers.get("x-ses-rid"), null);
    assert.equal(s.ay("pro"), 0, "hak iade");
    assert.equal(s.tc(), Array.from("Merhaba dünya").length, "200 alındı → ElevenLabs ücreti maliyet sayacında kalır");
  }
  const s = kur({ f18: JSON.stringify({ altyazi: "1" }), el: sahteEL(() => ({ audio_base64: b64(MP3), alignment: null, normalized_alignment: null })) });
  const r = await s.tts(GOVDE);
  assert.equal(r.status, 200);
  assert.deepEqual(Array.from(r.bytes), Array.from(MP3));
  assert.equal(r.headers.get("x-ses-kelime"), null);
  assert.ok(r.headers.get("x-ses-rid"));
  // uyumsuz alignment da başlıksız ses
  const u = kur({ f18: JSON.stringify({ altyazi: "1" }), el: sahteEL(() => ({ audio_base64: b64(MP3), alignment: { characters: ["a"], character_start_times_seconds: [], character_end_times_seconds: [] } })) });
  const ru = await u.tts(GOVDE);
  assert.equal(ru.status, 200);
  assert.equal(ru.headers.get("x-ses-kelime"), null);
});

test("ttsRoute: TTS_ZAMANLI_MAX üstü metin zamanlı yol kullanmaz (CPU); normal ses, kelime başlığı yok; sınırda zamanlı", async () => {
  assert.equal(TTS_ZAMANLI_MAX, 600);
  const uzun = "a ".repeat(300) + "b"; // 601 kod noktası
  const s = kur({ f18: JSON.stringify({ altyazi: "1" }) });
  const r = await s.tts({ ...GOVDE, metin: uzun });
  assert.equal(r.status, 200);
  assert.ok(!s.calls[0].url.includes("/with-timestamps"));
  assert.equal(r.headers.get("x-ses-kelime"), null);
  const sinir = "a ".repeat(299) + "bc"; // 600
  const s2 = kur({ f18: JSON.stringify({ altyazi: "1" }), el: sahteEL(() => ({ audio_base64: b64(MP3), alignment: hizala(sinir) })) });
  const r2 = await s2.tts({ ...GOVDE, metin: sinir });
  assert.equal(r2.status, 200);
  assert.ok(s2.calls[0].url.includes("/with-timestamps"));
  assert.ok(r2.headers.get("x-ses-kelime"));
  // normal yolda boş olmayan başarılı yanıt tc'yi değiştirmez (yalnız rezervasyon)
  assert.equal(s.tc(), 601);
});

/* ---------- istemci: seslendir ---------- */

globalThis.fetch = () => { throw new Error("gerçek ağ isteği yasak"); };
const RID = "abcdefgh12." + "ABCDEFGHIJKLMNOPQRSTUV";
const yanit = (kelime) => ({
  ok: true, status: 200,
  headers: { get: k => ({ "content-type": "audio/mpeg", "x-ses-rid": RID, "x-ses-kalan": "3", "x-ses-kelime": kelime || "" })[k.toLowerCase()] || null },
  arrayBuffer: async () => new Uint8Array([1, 2, 3, 4]).buffer,
});
function taklit(yanitlar) {
  const cagri = [];
  const f = async (url, init) => { cagri.push({ url, govde: JSON.parse(init.body) }); return yanitlar[Math.min(cagri.length - 1, yanitlar.length - 1)]; };
  f.cagri = cagri;
  return f;
}
const coz = async () => ({ duration: 1.2, sampleRate: 24000, length: 28800, numberOfChannels: 1, getChannelData: () => new Float32Array(28800) });

test("istemci: ttsIste kelimeleri döndürür (başlık yoksa null); calistir zaman:true gönderir ve hazır maddeye taşır", async () => {
  const x = kelimeBaslik(kelimeZamanlari(hizala("Bir iki")));
  const r = await SV.ttsIste({ api: "https://api.ornek.test", jeton: "j", govde: { metin: "Bir iki" }, fetch: taklit([yanit(x)]) });
  assert.deepEqual(r.kelimeler.map(e => e.k), ["Bir", "iki"]);
  const r2 = await SV.ttsIste({ api: "https://api.ornek.test", jeton: "j", govde: {}, fetch: taklit([yanit("")]) });
  assert.equal(r2.kelimeler, null);
  const f = taklit([yanit(x), yanit("")]);
  const d = { acik: true, ses: "tr-TR-Kadin", metinler: [], rid: "", ridSon: 0, ridKar: 0 };
  const s = await SV.calistir({ maddeler: [{ i: 0, metin: "Bir iki" }, { i: 1, metin: "Üç." }], durum: d, ses: "tr-TR-Kadin", zaman: true, onayli: true,
    api: "https://api.ornek.test", jeton: "j", fetch: f, coz, simdi: () => 1_000_000 });
  assert.equal(f.cagri[0].govde.zaman, true);
  assert.equal(f.cagri[1].govde.zaman, true);
  assert.deepEqual(s.hazir[0].kelimeler.map(e => e.k), ["Bir", "iki"]);
  assert.equal(s.hazir[1].kelimeler, null, "eski/bayraksız ses → null");
  const f2 = taklit([yanit(x)]);
  await SV.calistir({ maddeler: [{ i: 0, metin: "Bir" }], durum: { ...d, rid: "" }, ses: "tr-TR-Kadin", onayli: true, api: "https://api.ornek.test", jeton: "j", fetch: f2, coz, simdi: () => 1_000_000 });
  assert.ok(!("zaman" in f2.cagri[0].govde), "zaman verilmezse gövdede yok");
  // seslendirme bileşeni calistir'e zaman:true verir ve klipler() kelimeleri taşır (kaynak denetimi)
  const K = KAYNAK("aivideo-seslendir.js");
  assert.match(K, /dil: film\(\)\.dil === 'en' \? 'en' : 'tr', zaman: true,/);
  assert.match(K, /out\.push\(\{ bas: Z\[i\]\.bas, bit: Z\[i\]\.bit, buffer: buf, kelimeler: onbellek\.kelime\(st\.ses, m\) \}\)/);
  assert.match(K, /onbellek\.koy\(st\.ses, x\.metin, x\.buffer, x\.model, x\.kelimeler\)/);
});

test("klipDeposu kelime zamanları: anahtar aynı (F18-9 ses+metin), zamansız klip null, taşmada birlikte atılır", () => {
  const D = SV.klipDeposu(2), k1 = [{ k: "Bir", b: 0, s: 0.3 }];
  D.koy("tr-TR-Kadin", "Bir", { duration: 1 }, "eleven_v3", k1);
  assert.deepEqual(D.kelime("tr-TR-Kadin", " Bir "), k1, "anahtar metni kırpar");
  assert.equal(D.model("tr-TR-Kadin", "Bir"), "eleven_v3");
  D.koy("tr-TR-Kadin", "Eski", { duration: 1 }, undefined);
  assert.equal(D.kelime("tr-TR-Kadin", "Eski"), null, "zamansız (eski) klip → null, ses yine var");
  assert.ok(D.al("tr-TR-Kadin", "Eski"));
  D.koy("tr-TR-Kadin", "Bir", { duration: 1 }, undefined, null);
  assert.equal(D.kelime("tr-TR-Kadin", "Bir"), null, "zamansız yeniden seslendirme eski kelimeleri siler");
  D.koy("tr-TR-Kadin", "Üç", { duration: 1 }, undefined, k1);
  D.koy("tr-TR-Kadin", "Dört", { duration: 1 }, undefined, k1);
  assert.equal(D.size, 2);
  assert.deepEqual(D.kelime("tr-TR-Kadin", "Üç"), k1);
  D.koy("tr-TR-Kadin", "Beş", { duration: 1 }, undefined, k1);
  assert.ok(!D.has("tr-TR-Kadin", "Üç"));
  assert.equal(D.kelime("tr-TR-Kadin", "Üç"), null, "sınır aşılınca en eski klip kelimeleriyle atılır");
  assert.deepEqual(D.kelime("tr-TR-Kadin", "Dört"), k1);
});

/* ---------- istemci: SmcAvAltyazi ---------- */

const kel = (...l) => l.map(([k, b, s]) => ({ k, b, s }));
const buf = sn => ({ duration: sn });

test("hizUyarYerel SmcAvSes.hizUyar ile birebir", () => {
  for (const a of [0, 0.3, 1, 2.5, 4, 6.1, 9]) for (const b of [0, 0.4, 0.9, 2, 3.3, 5, 8]) {
    assert.equal(AY.hizUyarYerel(a, b), SES.hizUyar(a, b), `${a}/${b}`);
  }
});

test("cizelge: sahne başına yerleşir, ×hız oranıyla sıkışır, sonraki klipte kesilir; kelimesiz klip aralık üretmez", () => {
  assert.equal(AY.cizelge([], 10), null);
  assert.equal(AY.cizelge([{ bas: 0, bit: 3, buffer: buf(2), kelimeler: null }], 10), null, "eski önbellek → null");
  // klip 4,6 sn, yer 4 sn → oran min(1.15, 4.6/3.6) = 1.15
  const oran = SES.hizUyar(4.6, 4);
  assert.equal(oran, 1.15);
  const cz = AY.cizelge([
    { bas: 2, bit: 6, buffer: buf(4.6), kelimeler: kel(["Bir", 0, 0.3], ["iki", 0.4, 0.8], ["üç.", 0.9, 1.2], ["Dört", 1.4, 1.7], ["beş", 4.5, 4.6]) },
    { bas: 6, bit: 9, buffer: buf(2), kelimeler: null },
    { bas: 9, bit: 12, buffer: buf(2), kelimeler: kel(["Son", 0, 0.5]) },
  ], 11);
  assert.ok(Math.abs(cz.gruplar[0].k[1].b - (2 + 0.4 / oran)) < 1e-9);
  // "beş" 2 + 4.5/1.15 = 5.91 < 6 → girer; aralık sonu 6 (sonraki klip)
  assert.deepEqual(cz.araliklar[0], [2, 6]);
  // son klip: aralık sahne sonu (bit 12) ile film sonu (11) arasından kısa olanı → konuşma bitse de sahne boyunca kelime altyazısı (sahne altyazısına geri sıçrama yok)
  assert.deepEqual(cz.araliklar[1], [9, 11]);
  assert.equal(AY.kapsar(cz, 7), false, "kelimesiz sahne → geri dönüş");
  assert.equal(AY.kapsar(cz, 2.1), true);
  // cümle sonu yeni grup: ["Bir","iki","üç."] ["Dört"] ; >0.5 sn duraksama: ["beş"]
  assert.deepEqual(cz.gruplar.map(g => g.k.map(x => x.k)), [["Bir", "iki", "üç."], ["Dört"], ["beş"], ["Son"]]);
  for (const g of cz.gruplar) assert.ok(g.son >= g.s - 1e-9 && g.son <= 11);
  // sonraki klibin başını geçen kelime kesilir
  const kes = AY.cizelge([{ bas: 0, bit: 1, buffer: buf(1), kelimeler: kel(["a", 0, 0.2], ["b", 1.5, 1.7]) }, { bas: 1, bit: 2, buffer: buf(1), kelimeler: null }], 2);
  assert.deepEqual(kes.gruplar.map(g => g.k.map(x => x.k)), [["a"]]);
  assert.deepEqual(kes.araliklar, [[0, 1]]);
  // film sonu sınırı
  const fs = AY.cizelge([{ bas: 0, bit: 5, buffer: buf(1), kelimeler: kel(["a", 0, 0.2], ["b", 6, 6.2]) }], 3);
  assert.deepEqual(fs.araliklar, [[0, 3]]);
});

test("cizelge gruplama: ≤3 kelime, ≤18 harf, yakın grup titremesiz devralır", () => {
  const cz = AY.cizelge([{ bas: 0, bit: 10, buffer: buf(3), kelimeler: kel(
    ["bu", 0, 0.1], ["bir", 0.15, 0.3], ["deneme", 0.35, 0.6], ["daha", 0.65, 0.8],
    ["olağanüstüderecede", 0.85, 1.3], ["uzun", 1.35, 1.5]) }], 10);
  const G = cz.gruplar.map(g => g.k.map(x => x.k));
  assert.deepEqual(G, [["bu", "bir", "deneme"], ["daha"], ["olağanüstüderecede"], ["uzun"]]);
  for (const g of cz.gruplar) {
    assert.ok(g.k.length <= AY.GRUP_KELIME);
    if (g.k.length > 1) assert.ok(g.k.map(x => x.k).join(" ").length <= AY.GRUP_HARF);
  }
  assert.equal(cz.gruplar[0].son, cz.gruplar[1].b, "yakın grup: arada boşluk kalmaz");
  const bul = AY.grupBul(cz, 0.2);
  assert.equal(bul.g, cz.gruplar[0]);
  assert.equal(bul.etkin, 1, "0,2 sn'de başlamış son kelime 'bir'");
});

test("guvenliAlt: 9:16'da alt arayüz bölgesi (480/1920) dışında; SmcAvPlatform varsa onu kullanır; yatayda alt %10", () => {
  for (const [w, h] of [[1080, 1920], [720, 1280], [540, 960]]) {
    const g = AY.guvenliAlt(w, h);
    assert.ok(g.alt <= h - 480 * h / 1920 + 0.5, `${w}x${h}`);
    assert.equal(g.sag, Math.round(140 * w / 1080));
    assert.equal(g.sol, Math.round(60 * w / 1080));
  }
  assert.deepEqual(AY.guvenliAlt(1920, 1080), { alt: 972, sol: 96, sag: 96 });
  assert.deepEqual(AY.guvenliAlt(1080, 1080), { alt: 972, sol: 54, sag: 54 });
  const eski = globalThis.SmcAvPlatform;
  try {
    globalThis.SmcAvPlatform = { altyaziY: (p, w, h) => h - 600, guvenliAlan: () => ({ alt: 420, sol: 60, sag: 120 }) };
    assert.deepEqual(AY.guvenliAlt(1080, 1920, "instagram"), { alt: 1320, sol: 60, sag: 120 });
    assert.equal(AY.guvenliAlt(1080, 1920).alt, 1440, "platform verilmezse birleşik en kötü durum");
  } finally { if (eski === undefined) delete globalThis.SmcAvPlatform; else globalThis.SmcAvPlatform = eski; }
});

/* ölçen sahte 2B bağlam: genişlik = karakter × yazı boyu × 0,6 */
function sahteCtx() {
  const iz = { yazi: [], dolgu: [], renk: [] };
  let fs = 10;
  const ctx = {
    _font: "", fillStyle: "", textAlign: "", textBaseline: "",
    get font() { return this._font; },
    set font(v) { this._font = v; fs = Number(/(\d+)px/.exec(v)[1]); },
    measureText: s => ({ width: Array.from(s).length * fs * 0.6 }),
    save() {}, restore() {}, beginPath() {},
    roundRect(x, y, w, h) { iz.dolgu.push({ x, y, w, h }); },
    fill() { iz.renk.push(ctx.fillStyle); },
    fillText(s, x, y) { iz.yazi.push({ s, x, y, renk: ctx.fillStyle, fs }); },
  };
  return { ctx, iz };
}

test("ciz: aralık dışı false (sahne altyazısı), gruplar arası true ama çizimsiz; etkin kelime amber; kutu güvenli alanda", () => {
  const cz = AY.cizelge([{ bas: 1, bit: 5, buffer: buf(3), kelimeler: kel(["Merhaba", 0, 0.4], ["dünya.", 0.5, 0.9], ["Yeni", 2.5, 2.8]) }], 8);
  const { ctx, iz } = sahteCtx();
  assert.equal(AY.ciz(ctx, cz, 0.5, 1080, 1920, {}), false);
  assert.equal(AY.ciz(ctx, cz, 6, 1080, 1920, {}), false);
  assert.equal(AY.ciz(ctx, null, 2, 1080, 1920, {}), false);
  assert.equal(iz.yazi.length, 0);
  assert.equal(AY.ciz(ctx, cz, 2.5, 1080, 1920, {}), true, "grup arası boşluk: sahne altyazısı da çizilmez");
  assert.equal(iz.yazi.length, 0);
  assert.equal(AY.ciz(ctx, cz, 1.6, 1080, 1920, {}), true);
  assert.deepEqual(iz.yazi.map(y => y.s), ["Merhaba", "dünya."]);
  assert.equal(iz.yazi[1].renk, "#14110a", "etkin kelime koyu yazı");
  assert.ok(iz.renk.includes(AY.VURGU));
  const zemin = iz.dolgu[0];
  assert.ok(zemin.y + zemin.h <= 1920 - 480 + 0.5, "kutu alt arayüz bölgesine girmez");
  assert.ok(zemin.x >= 60 - 0.5 && zemin.x + zemin.w <= 1080 - 140 + 0.5, "yanlarda güvenli");
  // logo tabanı kutuyu yukarı iter, en fazla %30'a kadar
  const { ctx: c2, iz: i2 } = sahteCtx();
  AY.ciz(c2, cz, 1.6, 1080, 1920, { taban: 1200 });
  assert.ok(i2.dolgu[0].y + i2.dolgu[0].h <= 1200 + 0.5);
  const { ctx: c3, iz: i3 } = sahteCtx();
  AY.ciz(c3, cz, 1.6, 1080, 1920, { taban: 10 });
  assert.equal(i3.dolgu[0].y + i3.dolgu[0].h, Math.round(1920 * 0.3));
  // sığmayan grup: küçülür ve iki satıra kırılır, yine güvenli genişlikte
  const uzun = AY.cizelge([{ bas: 0, bit: 3, buffer: buf(2), kelimeler: kel(["olağanüstüderecedeuzunkelime", 0, 0.5]) }], 3);
  const { ctx: c4, iz: i4 } = sahteCtx();
  AY.ciz(c4, uzun, 0.1, 540, 960, {});
  assert.ok(i4.dolgu[0].w <= 540 - 2 * Math.round(60 * 540 / 1080) + 1);
});

test("ciz: uzun tek kelime / iki uzun kelime kırılımdan sonra da güvenli alanda kalır (yazı orantılı küçülür)", () => {
  for (const [w, h, kel1] of [[540, 960, ["Sürdürülebilirlikçilerimizdenmişsiniz"]], [1080, 1920, ["Sürdürülebilirliği", "Kurumsallaştırma"]],
    [640, 640, ["Sürdürülebilirlik", "Dönüştürülebilirlik"]], [480, 270, ["Sürdürülebilirlikçilerimizden"]]]) {
    const cz = AY.cizelge([{ bas: 0, bit: 3, buffer: buf(2), kelimeler: kel(...kel1.map((k, i) => [k, i * 0.4, i * 0.4 + 0.35])) }], 3);
    const { ctx, iz } = sahteCtx();
    assert.equal(AY.ciz(ctx, cz, 0.1, w, h, {}), true);
    const g = AY.guvenliAlt(w, h);
    assert.ok(iz.yazi.length >= 1, `${w}x${h}`);
    for (const y of iz.yazi) {
      const gen = Array.from(y.s).length * y.fs * 0.6;
      assert.ok(y.x >= g.sol - 0.5, `${w}x${h} ${y.s} sol taşma x=${y.x}`);
      assert.ok(y.x + gen <= w - g.sag + 0.5, `${w}x${h} ${y.s} sağ taşma ${y.x + gen} > ${w - g.sag}`);
    }
    const z = iz.dolgu[0];
    assert.ok(z.x >= g.sol - 0.5 && z.x + z.w <= w - g.sag + 0.5);
  }
  // sığan kısa grupta boyut değişmez (kırpma yalnız taşmada)
  const k = AY.cizelge([{ bas: 0, bit: 3, buffer: buf(2), kelimeler: kel(["Merhaba", 0, 0.4]) }], 3);
  const { ctx, iz } = sahteCtx();
  AY.ciz(ctx, k, 0.1, 1080, 1920, {});
  assert.equal(iz.yazi[0].fs, Math.round(1080 * 0.058));
});

test("disa.kareCiz: kelime çizimi true ise sahne altyazısı atlanır, false/yoksa eski altyaziCiz; cizO kelime+platform taşır", () => {
  const eskiM = globalThis.SmcAvMotor, eskiA = globalThis.SmcAvAltyazi, eskiK = globalThis.SmcAvKlip;
  try {
    globalThis.SmcAvKlip = undefined;
    globalThis.SmcAvMotor = { ciz() {}, guvenliAlan: (w, h) => ({ x: 0, y: 0, w, h }) };
    const cagri = [];
    let don = true;
    globalThis.SmcAvAltyazi = { ciz: (ctx, cz, t, w, h, o) => { cagri.push({ cz, t, o }); return don; } };
    const cue = [{ bas: 0, son: 10, satirlar: ["Sahne metni"] }];
    const { ctx, iz } = sahteCtx();
    const CZ = { gruplar: [], araliklar: [[0, 1]] };
    D.kareCiz(ctx, { sahneler: [] }, 1, { w: 1080, h: 1920, yak: true, cueler: cue, kelime: CZ, platform: "tiktok" });
    assert.equal(cagri.length, 1);
    assert.equal(cagri[0].cz, CZ);
    assert.deepEqual(cagri[0].o, { taban: null, platform: "tiktok" });
    assert.equal(iz.yazi.length, 0, "kelime katmanı çizdi → sahne altyazısı yok");
    don = false;
    D.kareCiz(ctx, { sahneler: [] }, 1, { w: 1080, h: 1920, yak: true, cueler: cue, kelime: CZ });
    assert.deepEqual(iz.yazi.map(y => y.s), ["Sahne metni"], "geri dönüş: eski altyazı");
    iz.yazi.length = 0; cagri.length = 0;
    D.kareCiz(ctx, { sahneler: [] }, 1, { w: 1080, h: 1920, yak: true, cueler: cue });
    assert.equal(cagri.length, 0, "kelime yoksa çağrılmaz");
    assert.deepEqual(iz.yazi.map(y => y.s), ["Sahne metni"]);
    iz.yazi.length = 0;
    D.kareCiz(ctx, { sahneler: [] }, 1, { w: 1080, h: 1920, yak: false, cueler: cue, kelime: CZ });
    assert.equal(cagri.length + iz.yazi.length, 0, "yak kapalı → hiç altyazı");
    delete globalThis.SmcAvAltyazi;
    D.kareCiz(ctx, { sahneler: [] }, 1, { w: 1080, h: 1920, yak: true, cueler: cue, kelime: CZ });
    assert.deepEqual(iz.yazi.map(y => y.s), ["Sahne metni"], "modül yüklenmemiş (eski önbellek) → eski altyazı");
  } finally {
    globalThis.SmcAvMotor = eskiM; globalThis.SmcAvKlip = eskiK;
    if (eskiA === undefined) delete globalThis.SmcAvAltyazi; else globalThis.SmcAvAltyazi = eskiA;
  }
  const DK = KAYNAK("aivideo-disa.js");
  assert.equal((DK.match(/kelime: o\.kelime \|\| null, platform: o\.platform,/g) || []).length, 2, "webcodecs + kayıt yolu");
  const A = KAYNAK("aivideo.js");
  assert.match(A, /yak:yak\.i\.checked,logoKarar:x\[1\],sinyal:sin,kelime:kelimeAl\(s\),/);
  assert.match(A, /if\(s==='yok'\|\|!A\|\|!sv\|\|!yak\.i\.checked\)return null/);
});

test("HTML: aivideo-altyazi.js seslendir'den sonra, disa'dan önce defer yüklenir (TR + EN)", () => {
  for (const f of ["../../sites/app.socialmediacorner.co/ai-video.html", "../../sites/app.socialmediacorner.co/en/ai-video.html"]) {
    const h = readFileSync(new URL(f, import.meta.url), "utf8");
    const a = h.indexOf('/assets/aivideo-seslendir.js?v=f5"'), b = h.indexOf('/assets/aivideo-altyazi.js?v=f1" defer'), c = h.indexOf('/assets/aivideo-disa.js?v=f13"');
    assert.ok(a > 0 && b > a && c > b, f);
  }
});
