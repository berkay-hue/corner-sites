// node --test src/aivideo-f14-3.test.mjs — F14-3 klip şeması + istem + damga (bayrak arkasında, k5 (b) seçeneği):
// SAHNE_SEMA_YARK/FILM_SEMA_YARK, ortak klip vektörleri (worker sahneTemizle = istemci aivideo-sema.js), SAHNE_SISTEM_YARK_BLOK (≤6144 B,
// YAR3 bayt bayt aynı), sahteKodKlip, klipDenetle (zemin/kart/rakam), klipKisi + klipEsle (Ö7), puan damgası, mod "sahne" klip dalı
// (YARK istemi, av-sahne10-yk damgası, aday değil, önbellek ayrımı, kütüphane atlanır, denetim:klip → sahteKodKlip), plan uçtan uca şema.
// D1 yerine node:sqlite; gerçek ağ yok (LLM + Pexels taklit).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { registerHooks, createRequire } from "node:module";
import { createHash } from "node:crypto";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };

const AVM = await import("./aivideo.js");
const { sahneTemizle, FILM_SEMA_YAR, FILM_SEMA_YARK, SAHNE_SEMA_YARK } = AVM;
const { ORNEK_FILM_1, planMesajiYar, KLIP_PLAN_SATIRI } = await import("./aivideo-istem.js");
const SI = await import("./aivideo-sahne-istem.js");
const { SAHNE_SISTEM_YARK_BLOK, SAHNE_SISTEM_YAR3_BLOK, SAHNE_SISTEM_YAR_BLOK, SAHNE_SISTEM_BLOK, SAHNE_YARK_SURUM, SAHNE_YAR_SURUM, sahteKod, sahteKodKlip, sahneMesajiYar } = SI;
const { denetleOnar, klipDenetle, klipGecerli } = await import("./aivideo-sahne-kontrol.js");
const { klipKisi, klipEsle, klipOut, klipIddia } = await import("./aivideo-klip.js");
const { yaraticiAta, yaraticiKaydet } = await import("./aivideo-sahne.js");
const { generate, genDay } = await import("./generate.js");
const PUAN = await import("./aivideo-puan.js");
const I = createRequire(import.meta.url)("../../sites/app.socialmediacorner.co/assets/aivideo-sema.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const MIG = ["0036_llm_usage", "0037_aivideo_sonuc", "0039_aivideo_sahne", "0040_aivideo_turev"].map(n => read(`../migrations/${n}.sql`));
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0025_user_disable"].map(n => read(`../migrations/${n}.sql`));
const VEKTOR = JSON.parse(read("./aivideo-vektor-f14.json"));

function d1(db) {
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })), success: true }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; },
    raw: () => ({ sql, args }),
  });
  const batch = async list => {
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
const h16 = x => sha(x).slice(0, 16);
const tok = ch => ch.repeat(43);

// Kullanıcılar: A=1 basic, B=2 basic + admin, E=3 enterprise (vg 30)
function freshDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of [...BASE, ...MIG]) db.exec(m);
  const u = (ch, plan, lim = null) => {
    const id = Number(db.prepare("INSERT INTO users (site, email, name, role, pass, plan, plan_limits, created_at) VALUES (?, ?, 'Ad', 'brand', 'x', ?, ?, datetime('now'))")
      .run(SMC, `${ch.toLowerCase()}@ornek.test`, plan, lim).lastInsertRowid);
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(sha(tok(ch)), id);
    return id;
  };
  u("A", "basic"); u("B", "basic"); u("E", "enterprise", '{"linkedin_blog":5,"video_gorsel":30}');
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (2, 'admin')").run();
  return db;
}
const one = (db, sql, ...a) => db.prepare(sql).get(...a);
const all = (db, sql, ...a) => db.prepare(sql).all(...a);
const ayar = (db, k, v) => db.prepare("INSERT OR REPLACE INTO llm_ayar (anahtar, deger, updated_at) VALUES (?, ?, ?)").run(k, v, Date.now());

const USAGE = { input_tokens: 900, output_tokens: 1500, cache_read_input_tokens: 2400, cache_creation_input_tokens: 0 };
const llmOk = obj => ({ status: 200, body: { id: "msg_av", model: "claude-sonnet-5-5-20261201", stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(obj) }], usage: USAGE } });
const kodLlm = kod => llmOk({ kod, teknik: "par", aciklama: "x" });

const dosya = (w, h, o = {}) => ({ id: w * 10 + h, quality: "hd", file_type: "video/mp4", width: w, height: h, fps: 30, link: `https://videos.pexels.com/video-files/1/x_${w}_${h}_30fps.mp4`, ...o });
const video = (id, o = {}) => ({
  id, width: 1080, height: 1920, duration: 12, url: `https://www.pexels.com/video/v-${id}/`, image: "https://images.pexels.com/x.jpg",
  user: { name: "Yazar " + id, url: `https://www.pexels.com/@y${id}` }, video_files: [dosya(1080, 1920), dosya(720, 1280)], ...o,
});

function fakeFetch(q = [], pex = { status: 200, body: { videos: [video(11), video(12), video(13)] } }) {
  const f = async (url, init) => {
    if (url.startsWith("https://challenges.cloudflare.com/")) return Response.json({ success: true });
    if (url === "https://api.anthropic.com/v1/messages") {
      f.bodies.push(JSON.parse(init.body));
      const r = q.shift();
      if (!r) throw new Error("LLM kuyruğu boş");
      return new Response(JSON.stringify(r.body), { status: r.status });
    }
    if (url.startsWith("https://api.pexels.com/")) { f.pex.push(url); return new Response(JSON.stringify(pex.body), { status: pex.status }); }
    throw new Error("beklenmeyen fetch " + url);
  };
  f.bodies = []; f.pex = [];
  return f;
}
const ENV = { GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "s", TURNSTILE_SECRET: "t", GEN_MODEL: "claude-sonnet-5-5",
  GEN_PER_DAY: "3", GEN_IP_PER_DAY: "10", GEN_DAILY_CAP: "300", AIVIDEO_ENABLED: "1", AIVIDEO_YARATICI: "1" };
async function call(db, body, { who = "E", q = [], env = {} } = {}) {
  const e = { DB: d1(db), ...ENV, ...env }, f = fakeFetch(q);
  const pending = [], ctx = { waitUntil: p => pending.push(p) };
  const text = JSON.stringify(body);
  const headers = { "content-type": "application/json", "cf-connecting-ip": "203.0.113.7", "content-length": String(Buffer.byteLength(text)), authorization: `Bearer ${tok(who)}` };
  const req = new Request("https://forms.test/gen/aivideo", { method: "POST", headers, body: text });
  const res = await generate(req, new URL(req.url), e, APP, ctx, { fetch: f });
  await Promise.all(pending.splice(0));
  return { status: res.status, body: await res.json(), f };
}
const metinOf = b => (Array.isArray(b.system) ? b.system.map(x => x.text).join("") : b.system);
const userOf = b => { const c = b.messages[0].content; return Array.isArray(c) ? c.map(x => x.text).join("") : c; };

let pN = 0;
const proje = () => `proje-f143-${String(++pN).padStart(4, "0")}`;
const KLIP = { id: 7, url: "https://videos.pexels.com/video-files/7/x_720_1280_30fps.mp4", w: 720, h: 1280, sure: 12, yazar: "Y", yazar_url: "", pexels_url: "" };
// Yaratıcı (hepsi:true) atama; klip verilirse sahne 2'ye klip_2 yazılır (klipYanit'in json_set'i ile aynı yer)
async function kur(db, { klip = KLIP, s2 } = {}) {
  const pid = proje(), film = structuredClone(ORNEK_FILM_1);
  const a = await yaraticiAta({ db: d1(db), env: {} }, { uid: 3, proje: pid, day: genDay(), film, oran: "9:16", dil: "tr", brif: ["Haftalık rapor"], hepsi: true });
  if (klip) a.atama.klip_2 = klip;
  if (s2) Object.assign(a.atama.s.find(x => x.sahne_i === 2), s2);
  await yaraticiKaydet(d1(db), { uid: 3, proje: pid, day: genDay(), vg: 3, atama: a.atama });
  return pid;
}
const sahne = (db, o, opt = {}) => call(db, { mod: "sahne", ...o }, opt);
const kodSatir = (db, id) => one(db, "SELECT istem_surum, aday, kod FROM aivideo_sahne_kod WHERE id = ?", id);

// ---------- şema + vektör ----------
test("şema: SAHNE_SEMA_YARK klip zorunlu; FILM_SEMA_YAR klipsiz kalır; FILM_SEMA_YARK sahneleri YARK", () => {
  assert.ok(SAHNE_SEMA_YARK.required.includes("klip"));
  assert.equal(SAHNE_SEMA_YARK.properties.klip.type, "string");
  assert.ok(!JSON.stringify(FILM_SEMA_YAR).includes('"klip"'), "bayrak kapalı şema klip bilmez");
  assert.deepEqual(FILM_SEMA_YARK.properties.sahneler.items, SAHNE_SEMA_YARK);
  const { sahneler: a, ...ya } = FILM_SEMA_YARK.properties, { sahneler: b, ...yb } = FILM_SEMA_YAR.properties;
  assert.deepEqual(ya, yb, "sahneler dışında aynı");
  assert.deepEqual(FILM_SEMA_YARK.required, FILM_SEMA_YAR.required);
});

test("vektör: worker sahneTemizle ve istemci aivideo-sema.js klip için aynı sonucu verir (18 durum)", () => {
  assert.equal(VEKTOR.length, 18);
  for (const v of VEKTOR) {
    const g = { ...ORNEK_FILM_1.sahneler[1], ...("klip" in v ? { klip: v.klip } : {}) };
    const w = sahneTemizle(structuredClone(g)), c = I.sahneTemizle(structuredClone(g));
    assert.equal(w.klip ?? null, v.beklenen, `worker ${v.ad}`);
    assert.equal(c.klip ?? null, v.beklenen, `istemci ${v.ad}`);
    if (v.beklenen === null) { assert.ok(!("klip" in w), `worker ${v.ad} alan yok`); assert.ok(!("klip" in c), `istemci ${v.ad} alan yok`); }
  }
});

test("vektör: klipsiz sahne worker ve istemcide eskisiyle aynı (klip alanı eklenmez)", () => {
  for (const s of ORNEK_FILM_1.sahneler) {
    const w = sahneTemizle(structuredClone(s)), c = I.sahneTemizle(structuredClone(s));
    assert.ok(!("klip" in w) && !("klip" in c));
    assert.deepEqual(sahneTemizle({ ...structuredClone(s), klip: "" }), w);
  }
});

// ---------- istem ----------
test("istem: YARK ≤6144 B, sabit iz; YAR3/YAR/SISTEM bayt bayt aynı; YARK zemin/doku içermez, kart kuralı var", () => {
  const boy = x => Buffer.byteLength(x);
  assert.ok(boy(SAHNE_SISTEM_YARK_BLOK) <= 6144, String(boy(SAHNE_SISTEM_YARK_BLOK)));
  assert.equal(h16(SAHNE_SISTEM_YARK_BLOK), "bd54fce1570b5687", "F14-5b inceleme yk3: kart dolgusu bg/fg ya da vurgu/vurguUstu + son %25 donma yok");
  assert.equal(h16(SAHNE_SISTEM_YAR3_BLOK), "027f58c6bf7d8c2a", "YAR3 (F12-7 8b av-sahne11-y); YARK eski YAR3 tabanından türer, yukarıdaki iz aynı");
  assert.equal(h16(SAHNE_SISTEM_YAR_BLOK), "61960b7ec2983d95");
  assert.equal(h16(SAHNE_SISTEM_BLOK), "a92abfef3424c1b9");
  assert.equal(SAHNE_YARK_SURUM, "av-sahne10-yk3");
  assert.equal(SAHNE_YAR_SURUM, "av-sahne11-y");
  assert.notEqual(SAHNE_SISTEM_YARK_BLOK, SAHNE_SISTEM_YAR3_BLOK);
  assert.ok(!SAHNE_SISTEM_YARK_BLOK.includes("doku("), "doku yardımcısı yok");
  assert.ok(!SAHNE_SISTEM_YARK_BLOK.includes("önce zemini"));
  assert.match(SAHNE_SISTEM_YARK_BLOK, /altta klip oynar/);
  assert.match(SAHNE_SISTEM_YARK_BLOK, /y\.kutu/);
});

test("istem: sahne mesajı klipsiz aynı; klip:true KLİP satırı, kişili klipte rakam/iddia uyarısı", () => {
  const v = { i: 2, n: 7, sure: 4, oran: "9:16", dil: "tr", brif: "Haftalık rapor", gorsel: "masa", metin: "Raporlar tek ekranda", veri: { metinler: [20], sayilar: 0 }, k3: true };
  const duz = sahneMesajiYar(v);
  assert.ok(!duz.includes("KLİP"));
  assert.equal(sahneMesajiYar({ ...v, klip: false }), duz);
  const k = sahneMesajiYar({ ...v, klip: true });
  assert.match(k, /KLİP: altta video klip oynar/);
  assert.ok(!k.includes("Klipte insan var"));
  assert.match(sahneMesajiYar({ ...v, klip: true, klipKisi: true }), /Klipte insan var: sayı, sayac ve iddia yazma\./);
});

test("istem: plan mesajı klipsiz aynı; klip:true yalnız sona KLIP_PLAN_SATIRI ekler", () => {
  const b = { konu: "Haftalık rapor", sure: 30, oran: "9:16", dil: "tr", palet: "smc-amber" };
  const duz = planMesajiYar(b);
  assert.ok(!duz.includes("KLİP"));
  assert.equal(planMesajiYar({ ...b, klip: "1" }), duz, "yalnız true");
  const k = planMesajiYar({ ...b, klip: true });
  assert.ok(k.endsWith(KLIP_PLAN_SATIRI + "\nSMC-AV v1 JSON'u üret."));
  assert.equal(k.replace(KLIP_PLAN_SATIRI, ""), duz);
});

// ---------- kod denetimi ----------
test("sahteKodKlip: genel denetimden ve klip denetiminden (kişili/kişisiz) geçer; sahteKod zemin çizdiği için klipte reddedilir", () => {
  assert.ok(denetleOnar(sahteKodKlip).ok, JSON.stringify(denetleOnar(sahteKodKlip)));
  assert.equal(klipDenetle(sahteKodKlip), "");
  assert.equal(klipDenetle(sahteKodKlip, { kisi: true }), "");
  assert.ok(denetleOnar(sahteKod).ok);
  assert.equal(klipDenetle(sahteKod), "klip:zemin");
});

test("klipDenetle: tam kare dolgu/doku → zemin; kartsız metin → kart; kişili klipte sayı → rakam; yorum/dizgi sayılmaz", () => {
  const K = (g) => `sahne(function(c,t,y){${g}})`;
  const kart = "y.kutu(c,10,10,100,40,{dolgu:y.palet.bg});";
  assert.equal(klipDenetle(K("c.fillRect(0,0,y.w,y.h);" + kart + "y.metin(c,'a',{});")), "klip:zemin");
  assert.equal(klipDenetle(K("c.fillRect(0,0,c.canvas.width,c.canvas.height);")), "klip:zemin");
  assert.equal(klipDenetle(K("y.kutu(c,0,0,y.w,y.h,{});")), "klip:zemin");
  assert.equal(klipDenetle(K("y.doku(c,{});" + kart + "y.metin(c,'a',{});")), "klip:zemin");
  assert.equal(klipDenetle(K("y.metin(c,'a',{});")), "klip:kart");
  assert.equal(klipDenetle(K(kart + "y.metin(c,'a',{});y.metin(c,'b',{});")), "klip:kart", "her metinden önce kart");
  assert.equal(klipDenetle(K(kart + "c.fillText('a',1,1);")), "");
  assert.equal(klipDenetle(K(kart + "y.metin(c,'a',{});" + kart + "y.metin(c,'b',{});")), "");
  const sayi = K(kart + "y.metin(c,String(y.veri.sayilar[0]),{});");
  assert.equal(klipDenetle(sayi), "");
  assert.equal(klipDenetle(sayi, { kisi: true }), "klip:rakam");
  assert.equal(klipDenetle(K(kart + "y.sayac(c,5,{});"), { kisi: true }), "klip:rakam");
  assert.equal(klipDenetle(K("/* c.fillRect(0,0,y.w,y.h); y.metin(c) */" + kart + "y.metin(c,'y.doku( sayilar',{});")), "", "yorum ve dizgi atılır");
  assert.equal(klipDenetle(null), "klip:zemin");
  assert.equal(klipDenetle(K("")), "");
});

// F14-5c (R1/R2, F14-K5-UYUM): k5 G4b grupsuz ham dolguyu atlayabilir, kontrastGec α=0'ı siyah sayar → kart yalnız opak dolgulu y.kutu.
test("F14-5c kural 1: yalnız y.kutu kart; ham fillRect/roundRect kart sayılmaz", () => {
  const K = (g) => `sahne(function(c,t,y){${g}})`, M = "y.metin(c,'a',{});";
  assert.equal(klipDenetle(K("c.fillStyle=y.palet.bg;c.fillRect(10,10,100,40);" + M)), "klip:kart");
  assert.equal(klipDenetle(K("c.beginPath();c.roundRect(10,10,100,40,8);c.fill();c.fillText('a',1,1);")), "klip:kart");
  assert.equal(klipDenetle(K("c.fillRect(10,10,100,40);y.kutu(c,10,10,100,40,{dolgu:y.palet.bg});" + M)), "", "ham dolgu + y.kutu → geçer");
  assert.equal(klipDenetle(K("y.kutu(c,10,10,100,40,{dolgu:y.palet.bg});c.fillRect(1,1,2,2);" + M)), "", "kart bayrağını ham dolgu silmez");
});

test("F14-5c kural 2: y.kinetik metin sayılır; kartsız kinetik → kart", () => {
  const K = (g) => `sahne(function(c,t,y){${g}})`, kart = "y.kutu(c,10,10,100,40,{dolgu:y.palet.bg});";
  assert.equal(klipDenetle(K("y.kinetik(c,'a',t,{});")), "klip:kart");
  assert.equal(klipDenetle(K(kart + "y.kinetik(c,'a',t,{});y.kinetik(c,'b',t,{});")), "klip:kart", "her kinetikten önce kart");
  assert.equal(klipDenetle(K(kart + "y.kinetik(c,'a',t,{});")), "");
  assert.equal(klipDenetle(K(kart + "y.kinetik(c,'a',t,{});" + kart + "y.metin(c,'b',{});")), "");
  assert.equal(klipDenetle(K("var y2={kinetik:1};x.y.kinetik2;" + kart + "y.metin(c,'a',{});")), "", "benzer adlar sayılmaz");
});

test("F14-5c kural 3: statik globalAlpha < 1 ya da dolguda α < 0.9 olan kutu kart sayılmaz; çözülemeyen değer eski davranışta", () => {
  const K = (g) => `sahne(function(c,t,y){${g}})`, M = "y.metin(c,'a',{});";
  const kutu = (o) => `y.kutu(c,10,10,100,40,${o});`;
  // globalAlpha
  assert.equal(klipDenetle(K("c.globalAlpha=0.45;" + kutu("{dolgu:y.palet.bg}") + "c.globalAlpha=1;" + M)), "klip:kart");
  assert.equal(klipDenetle(K("c.globalAlpha = .9;" + kutu("{}") + M)), "klip:kart");
  assert.equal(klipDenetle(K("c.globalAlpha=1;c.globalAlpha*=0.5;" + kutu("{}") + M)), "klip:kart", "*= statik çarpılır");
  assert.equal(klipDenetle(K("c.globalAlpha=0.3;c.globalAlpha=1;" + kutu("{}") + M)), "");
  assert.equal(klipDenetle(K("c.globalAlpha=1.0;" + kutu("{}") + M)), "");
  assert.equal(klipDenetle(K("c.save();c.globalAlpha=0.5;c.restore();" + kutu("{}") + M)), "", "restore önceki değere döner");
  assert.equal(klipDenetle(K("c.save();c.globalAlpha=0.5;" + kutu("{}") + "c.restore();" + M)), "klip:kart");
  assert.equal(klipDenetle(K("if(c.globalAlpha==0.5){}" + kutu("{}") + M)), "", "karşılaştırma atama değil");
  assert.equal(klipDenetle(K("c.globalAlpha=k;" + kutu("{}") + M)), "", "ifade çözülemez → kart sayılır (eski davranış)");
  assert.equal(klipDenetle(K("c.globalAlpha=0.5;c.globalAlpha*=k;" + kutu("{}") + M)), "", "çözülemeyen çarpan → eski davranış");
  // dolgu rengi
  assert.equal(klipDenetle(K(kutu("{dolgu:'rgba(0,0,0,0.5)'}") + M)), "klip:kart");
  assert.equal(klipDenetle(K(kutu("{r:4,dolgu:\"hsla(0,0%,0%,.6)\"}") + M)), "klip:kart");
  assert.equal(klipDenetle(K(kutu("{dolgu:'rgb(0 0 0 / 50%)'}") + M)), "klip:kart", "boşluk + / + yüzde sözdizimi");
  assert.equal(klipDenetle(K(kutu("{dolgu:'#00000080'}") + M)), "klip:kart", "#RRGGBBAA");
  assert.equal(klipDenetle(K(kutu("{dolgu:'#000d'}") + M)), "klip:kart", "#RGBA d=0.867");
  assert.equal(klipDenetle(K(kutu("{dolgu:'transparent'}") + M)), "klip:kart");
  assert.equal(klipDenetle(K(kutu("{dolgu:'rgba(0,0,0,0.9)'}") + M)), "", "α 0.9 sınırda geçer");
  assert.equal(klipDenetle(K(kutu("{dolgu:'#000e'}") + M)), "", "#RGBA e=0.933");
  assert.equal(klipDenetle(K(kutu("{dolgu:'#000000e6'}") + M)), "");
  assert.equal(klipDenetle(K(kutu("{dolgu:'#123456'}") + M)), "");
  assert.equal(klipDenetle(K(kutu("{dolgu:'bg'}") + M)), "", "palet anahtarı dizgisi");
  assert.equal(klipDenetle(K("var r='rgba(0,0,0,0.2)';" + kutu("{dolgu:r}") + M)), "", "değişken çözülemez → eski davranış");
  assert.equal(klipDenetle(K(kutu("{dolgu:'rgba(0,0,0,'+a+')'}") + M)), "", "birleştirme çözülemez → eski davranış");
  assert.equal(klipDenetle(K("/* {dolgu:'rgba(0,0,0,.1)'} */" + kutu("{dolgu:'#000'}") + M)), "", "yorum sayılmaz");
  // yarı saydam süs kutusu metinsizse ret yok; sonraki opak kart metni taşır
  assert.equal(klipDenetle(K(kutu("{dolgu:'#0008'}") + kutu("{dolgu:y.palet.bg}") + M)), "");
  assert.equal(klipDenetle(K(kutu("{dolgu:'#0008'}"))), "");
});

test("F14-5c kural 4: yalnız cizgi'li (dolgusuz) kutu kart sayılmaz; seçeneksiz kutu dolu karttır", () => {
  const K = (g) => `sahne(function(c,t,y){${g}})`, M = "y.metin(c,'a',{});";
  const kutu = (o) => `y.kutu(c,10,10,100,40${o});`;
  assert.equal(klipDenetle(K(kutu(",{cizgi:y.palet.fg,kalinlik:3}") + M)), "klip:kart");
  assert.equal(klipDenetle(K(kutu(",{r:f(1,2),dolgu:null,cizgi:'fg'}") + M)), "klip:kart", "dolgu:null boş sayılır");
  assert.equal(klipDenetle(K(kutu(",{dolgu:'',cizgi:'fg'}") + M)), "klip:kart", "boş dizgi boş sayılır");
  assert.equal(klipDenetle(K(kutu(",{dolgu:undefined,cizgi}") + M)), "klip:kart", "kısa yazım cizgi");
  assert.equal(klipDenetle(K(kutu(",{dolgu:y.palet.bg,cizgi:y.palet.fg}") + M)), "", "dolgu + çizgi kart");
  assert.equal(klipDenetle(K(kutu("") + M)), "", "seçeneksiz: k5 varsayılan vurgu dolgusu");
  assert.equal(klipDenetle(K(kutu(",{}") + M)), "");
  assert.equal(klipDenetle(K(kutu(",{r:4}") + M)), "");
  assert.equal(klipDenetle(K("var o={cizgi:1};" + kutu(",o") + M)), "", "seçenek değişkeni çözülemez → eski davranış");
  assert.equal(klipDenetle(K(kutu(",{...o,cizgi:1}") + M)), "", "yayma çözülemez → eski davranış");
  assert.equal(klipDenetle(K(kutu(",{dolgu,cizgi:1}") + M)), "", "kısa yazım dolgu çözülemez → kart");
});

test("klipGecerli: yalnız sayısal id + videos.pexels.com https bağlantısı", () => {
  assert.ok(klipGecerli(KLIP));
  for (const x of [null, "x", {}, { id: "7", url: KLIP.url }, { id: 7, url: "http://videos.pexels.com/a.mp4" }, { id: 7, url: "https://evil.test/https://videos.pexels.com/" }, { id: NaN, url: KLIP.url }])
    assert.ok(!klipGecerli(x), JSON.stringify(x));
});

// ---------- Ö7: kişili klip ----------
test("klipKisi/klipOut: Pexels slug'ında insan sözcüğü → kisi:true; nesne klibinde alan yok", () => {
  assert.equal(klipKisi({ url: "https://www.pexels.com/video/woman-working-on-laptop-123/" }), true);
  assert.equal(klipKisi({ url: "https://www.pexels.com/video/team-meeting-9/" }), true);
  assert.equal(klipKisi({ url: "https://www.pexels.com/video/laptop-on-desk-5/" }), false);
  assert.equal(klipKisi({ url: "https://www.pexels.com/video/womanly-shape-5/" }), false, "tam sözcük");
  assert.equal(klipKisi({}), false);
  assert.equal(klipOut(video(1, { url: "https://www.pexels.com/video/man-walking-1/" }), "9:16").kisi, true);
  assert.ok(!("kisi" in klipOut(video(2, { url: "https://www.pexels.com/video/city-night-2/" }), "9:16")));
});

test("klipEsle: insansız klip önce; rakam/iddia taşıyan sahneye kişili klip verilmez", () => {
  const kisi = video(1, { url: "https://www.pexels.com/video/woman-smiling-1/" }), nesne = video(2, { url: "https://www.pexels.com/video/desk-lamp-2/" });
  const sh = (i, o = {}) => ({ sahne_i: i, sure: 4, veri: { sayilar: 0 }, metin: "Raporlar tek ekranda", ...o });
  assert.deepEqual(klipEsle([sh(1)], [kisi, nesne], "9:16").map(x => x.id), [2], "nesne önce");
  assert.deepEqual(klipEsle([sh(1, { veri: { sayilar: 1 } })], [kisi], "9:16"), [], "rakamlı sahneye kişili yok");
  assert.deepEqual(klipEsle([sh(1, { metin: "10 yıl garanti" })], [kisi], "9:16"), [], "iddialı sahneye kişili yok");
  assert.deepEqual(klipEsle([sh(1, { metin: "En iyi çözüm" })], [kisi], "9:16"), []);
  assert.deepEqual(klipEsle([sh(1, { metin: "Ekibinizle birlikte" })], [kisi], "9:16").map(x => [x.id, x.kisi]), [[1, true]], "iddiasız sahneye kişili izinli");
  const e = klipEsle([sh(1, { veri: { sayilar: 2 } }), sh(2)], [kisi, nesne], "9:16");
  assert.deepEqual(e.map(x => [x.sahne_i, x.id]), [[1, 2], [2, 1]], "rakamlı sahne nesneyi alır, kişili iddiasız sahneye");
  assert.equal(klipIddia({ metin: "Hızlı ve kolay" }), false);
  assert.equal(klipIddia({ metin: "%50 daha hızlı" }), true);
});

test("puan: SAHNE_YAR_RE av-sahne10-y, -yk ve -yk2 (F14-5b) damgalarını kabul eder, başkasını etmez", () => {
  const re = PUAN.SAHNE_YAR_RE ?? /^av-sahne\d+-y(?:k\d*)?$/;
  assert.ok(re.test("av-sahne10-y") && re.test("av-sahne10-yk") && re.test("av-sahne11-yk") && re.test("av-sahne10-yk2"));
  assert.ok(re.test(SAHNE_YARK_SURUM), SAHNE_YARK_SURUM);
  assert.ok(!re.test("av-sahne10-yx") && !re.test("av-sahne10-ykk") && !re.test("av-sahne10") && !re.test("av-sahne10-y2"));
  assert.ok(!re.test("av-sahne10-yk2x") && !re.test("av-sahne10-k2"));
  const kaynak = read("./aivideo-puan.js");
  assert.ok(kaynak.includes("SAHNE_YAR_RE = /^av-sahne\\d+-y(?:k\\d*)?$/"), "kaynakta tek düzenli ifade");
});

// ---------- mod "sahne" klip dalı ----------
test("sahne klip: kabuk:3 + atamada klip_2 → YARK istemi, KLİP satırı, damga av-sahne10-yk, aday değil", async () => {
  const db = freshDb(), pid = await kur(db);
  const r = await sahne(db, { proje_id: pid, sahne_i: 2, kabuk: 3 }, { q: [kodLlm(sahteKodKlip)] });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.ok, true, JSON.stringify(r.body));
  assert.equal(r.body.kod, sahteKodKlip);
  assert.equal(r.f.bodies.length, 1);
  assert.equal(metinOf(r.f.bodies[0]), SAHNE_SISTEM_YARK_BLOK);
  assert.match(userOf(r.f.bodies[0]), /KLİP: altta video klip oynar/);
  assert.ok(!userOf(r.f.bodies[0]).includes("Klipte insan var"));
  const k = kodSatir(db, r.body.kod_id);
  assert.deepEqual([k.istem_surum, Number(k.aday)], [SAHNE_YARK_SURUM, 0]);
  // klipsiz sahne aynı projede k3 yolunda kalır
  const r2 = await sahne(db, { proje_id: pid, sahne_i: 3, kabuk: 3 }, { q: [kodLlm(sahteKod)] });
  assert.equal(r2.body.ok, true, JSON.stringify(r2.body));
  assert.equal(metinOf(r2.f.bodies[0]), SAHNE_SISTEM_YAR3_BLOK);
  assert.ok(!userOf(r2.f.bodies[0]).includes("KLİP"));
  assert.equal(kodSatir(db, r2.body.kod_id).istem_surum, SAHNE_YAR_SURUM);
});

test("sahne klip: kişili klipte mesaja rakam/iddia uyarısı; sayı yazan kod denetim:klip ile reddedilir", async () => {
  const db = freshDb(), pid = await kur(db, { klip: { ...KLIP, kisi: true } });
  const rakamli = sahteKodKlip.replace('var m=y.veri.metinler[0]||"";', 'var m=String(y.veri.sayilar[0]||"");');
  assert.notEqual(rakamli, sahteKodKlip);
  const r = await sahne(db, { proje_id: pid, sahne_i: 2, kabuk: 3 }, { q: [kodLlm(rakamli)] });
  assert.match(userOf(r.f.bodies[0]), /Klipte insan var: sayı, sayac ve iddia yazma\./);
  assert.deepEqual([r.body.ok, r.body.error, r.body.tekrar_var, r.body.kural], [false, "denetim", true, "denetim:klip"]);
});

test("sahne klip: kabuk:3 yoksa (k2 istemci) klip dalı yok, eski YAR istemi; geçersiz klip kaydı da klipsiz", async () => {
  const db = freshDb(), pid = await kur(db);
  const r = await sahne(db, { proje_id: pid, sahne_i: 2 }, { q: [kodLlm(sahteKod)] });
  assert.equal(r.body.ok, true, JSON.stringify(r.body));
  assert.equal(metinOf(r.f.bodies[0]), SAHNE_SISTEM_YAR_BLOK);
  assert.ok(!userOf(r.f.bodies[0]).includes("KLİP"));
  assert.notEqual(kodSatir(db, r.body.kod_id).istem_surum, SAHNE_YARK_SURUM);
  const pid2 = await kur(db, { klip: { id: 7, url: "https://evil.test/a.mp4" } });
  const r2 = await sahne(db, { proje_id: pid2, sahne_i: 2, kabuk: 3 }, { q: [kodLlm(sahteKod)] });
  assert.equal(metinOf(r2.f.bodies[0]), SAHNE_SISTEM_YAR3_BLOK);
  assert.equal(kodSatir(db, r2.body.kod_id).istem_surum, SAHNE_YAR_SURUM);
});

test("sahne klip: kötü kod iki kez → önce kural denetim:klip, sonra sahteKodKlip (klip_yedek, damga yk, aday değil)", async () => {
  const db = freshDb(), pid = await kur(db);
  const r1 = await sahne(db, { proje_id: pid, sahne_i: 2, kabuk: 3 }, { q: [kodLlm(sahteKod)] });
  assert.deepEqual([r1.body.ok, r1.body.error, r1.body.tekrar_var, r1.body.kural], [false, "denetim", true, "denetim:klip"]);
  assert.equal(one(db, "SELECT COUNT(*) AS n FROM aivideo_sahne_kod").n, 0);
  const r2 = await sahne(db, { proje_id: pid, sahne_i: 2, kabuk: 3, tekrar: true, onceki_hata: "denetim:klip" }, { q: [kodLlm(sahteKod)] });
  assert.deepEqual([r2.body.ok, r2.body.klip_yedek, r2.body.kod, r2.body.kaynak], [true, true, sahteKodKlip, "llm"], JSON.stringify(r2.body));
  assert.match(userOf(r2.f.bodies[0]), /denetim|klip/i);
  const k = kodSatir(db, r2.body.kod_id);
  assert.deepEqual([k.istem_surum, Number(k.aday), k.kod], [SAHNE_YARK_SURUM, 0, sahteKodKlip]);
  assert.equal(one(db, "SELECT iade FROM aivideo_yaratici WHERE proje_id = ?", pid).iade, 0, "yedek kod hata sayılmaz");
});

test("sahne klip: onceki_hata denetim:klip klipsiz sahnede ve k2'de 400; klip sahnesinde kabul", async () => {
  const db = freshDb(), pid = await kur(db);
  for (const o of [{ sahne_i: 3, kabuk: 3 }, { sahne_i: 2 }]) {
    const r = await sahne(db, { proje_id: pid, tekrar: true, onceki_hata: "denetim:klip", ...o });
    assert.deepEqual([r.status, r.body.field], [400, "onceki_hata"], JSON.stringify(o));
    assert.equal(r.f.bodies.length, 0);
  }
  const r = await sahne(db, { proje_id: pid, sahne_i: 2, kabuk: 3, tekrar: true, onceki_hata: "denetim:klip" }, { q: [kodLlm(sahteKodKlip)] });
  assert.equal(r.body.ok, true, JSON.stringify(r.body));
  assert.ok(userOf(r.f.bodies[0]).length > 0);
});

test("sahne klip önbelleği: klipsiz k3 isteği yk kodunu almaz, klip isteği klipsiz kodu almaz", async () => {
  const db = freshDb(), pid = await kur(db);
  const r = await sahne(db, { proje_id: pid, sahne_i: 2, kabuk: 3 }, { q: [kodLlm(sahteKodKlip)] });
  assert.equal(kodSatir(db, r.body.kod_id).istem_surum, SAHNE_YARK_SURUM);
  const tekrar = await sahne(db, { proje_id: pid, sahne_i: 2, kabuk: 3 });
  assert.deepEqual([tekrar.body.ok, tekrar.body.onbellek, tekrar.body.kod_id], [true, true, r.body.kod_id], "klip → klip önbelleği");
  // aynı sahneye klipsiz (k3) kod yazılmış olsun; klip isteği onu almaz, yk koduna döner
  db.prepare("INSERT INTO aivideo_sahne_kod (user_id, proje_id, sahne_i, teknik, kaynak, istem_surum, kod, boyut, durum, created_at) VALUES (3, ?, 2, 'par', 'llm', ?, ?, 10, 'uretildi', ?)")
    .run(pid, SAHNE_YAR_SURUM, sahteKod, Date.now() + 1000);
  const k2 = await sahne(db, { proje_id: pid, sahne_i: 2, kabuk: 3 });
  assert.equal(k2.body.kod_id, r.body.kod_id, "yeni klipsiz satır klip isteğine dönmez");
  // klip kaydı kalkınca (bayrak kapalı yeni plan değil, aynı satır) klipsiz istek yk kodunu almaz
  const at = JSON.parse(one(db, "SELECT atama FROM aivideo_yaratici WHERE proje_id = ?", pid).atama);
  delete at.klip_2;
  db.prepare("UPDATE aivideo_yaratici SET atama = ? WHERE proje_id = ?").run(JSON.stringify(at), pid);
  const ks = await sahne(db, { proje_id: pid, sahne_i: 2, kabuk: 3 });
  assert.equal(ks.body.onbellek, true);
  assert.notEqual(ks.body.kod_id, r.body.kod_id);
  assert.equal(kodSatir(db, ks.body.kod_id).istem_surum, SAHNE_YAR_SURUM);
  // k2 istemci yk kodunu önbellekten hiç almaz
  db.prepare("DELETE FROM aivideo_sahne_kod WHERE istem_surum = ?").run(SAHNE_YAR_SURUM);
  const k2c = await sahne(db, { proje_id: pid, sahne_i: 2 }, { q: [kodLlm(sahteKod)] });
  assert.notEqual(k2c.body.kod_id, r.body.kod_id);
  assert.ok(!k2c.body.onbellek);
});

test("sahne klip: kütüphane ataması atlanır (LLM'e gider); klipsiz sahnede kütüphane kodu döner", async () => {
  const db = freshDb();
  const kid = Number(db.prepare("INSERT INTO aivideo_kutuphane (kod, kod_hash, teknik, oran, durum, created_at) VALUES (?, ?, 'par', '9:16', 'onayli', ?)")
    .run(sahteKod, sha(sahteKod), Date.now()).lastInsertRowid);
  const pid = await kur(db, { s2: { kaynak: "kutuphane", kutuphane_id: kid } });
  const r = await sahne(db, { proje_id: pid, sahne_i: 2, kabuk: 3 }, { q: [kodLlm(sahteKodKlip)] });
  assert.deepEqual([r.body.ok, r.body.kaynak, r.f.bodies.length], [true, "llm", 1], JSON.stringify(r.body));
  assert.equal(kodSatir(db, r.body.kod_id).istem_surum, SAHNE_YARK_SURUM);
  const pid2 = await kur(db, { klip: null, s2: { kaynak: "kutuphane", kutuphane_id: kid } });
  const r2 = await sahne(db, { proje_id: pid2, sahne_i: 2, kabuk: 3 });
  assert.deepEqual([r2.body.ok, r2.body.kaynak, r2.f.bodies.length], [true, "kutuphane", 0]);
});

test("sahne_sonuc: yk kodu ok:true beyanında kütüphaneye aday yazılmaz; klipsiz k3 kodu yazılır", async () => {
  const db = freshDb(), pid = await kur(db);
  const r = await sahne(db, { proje_id: pid, sahne_i: 2, kabuk: 3 }, { q: [kodLlm(sahteKodKlip)] });
  db.prepare("UPDATE aivideo_sahne_kod SET aday = 1 WHERE id = ?").run(r.body.kod_id);  // savunma: aday işareti olsa bile damga dışlar
  const s = await call(db, { mod: "sahne_sonuc", kod_id: r.body.kod_id, ok: true });
  assert.equal(s.status, 200);
  assert.equal(one(db, "SELECT COUNT(*) AS n FROM aivideo_kutuphane").n, 0);
  assert.equal(one(db, "SELECT durum FROM aivideo_sahne_kod WHERE id = ?", r.body.kod_id).durum, "cizildi");
  const r2 = await sahne(db, { proje_id: pid, sahne_i: 3, kabuk: 3 }, { q: [kodLlm(sahteKod)] });
  db.prepare("UPDATE aivideo_sahne_kod SET aday = 1 WHERE id = ?").run(r2.body.kod_id);
  await call(db, { mod: "sahne_sonuc", kod_id: r2.body.kod_id, ok: true });
  assert.equal(one(db, "SELECT COUNT(*) AS n FROM aivideo_kutuphane").n, 1);
});

// ---------- plan uçtan uca ----------
const LLM_PLAN = (klip) => llmOk({ ...ORNEK_FILM_1, ozel_aday: [2, 4], sahneler: ORNEK_FILM_1.sahneler.map(s => ({ ...s, ...(klip ? { klip: "Laptop on desk!" } : {}) })) });
const planBody = (o = {}) => ({ mod: "plan", kip: "yaratici", proje_id: proje(), konu: "Haftalık raporlama özelliği tek ekranda", sure: 30, ts: "tok", ...o });

test("plan: yönetim + aivideo_klip=1 + klip:true → FILM_SEMA_YARK şeması, KLİP satırı, atamada sahne klip sorgusu", async () => {
  const db = freshDb();
  ayar(db, "aivideo_klip", "1");
  const b = planBody({ klip: true });
  const r = await call(db, b, { who: "B", q: [LLM_PLAN(true)], env: { PEXELS_API_KEY: "pk-sahte" } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const g = r.f.bodies[0];
  assert.deepEqual(g.output_config.format.schema, FILM_SEMA_YARK);
  assert.ok(userOf(g).includes(KLIP_PLAN_SATIRI.trim()));
  assert.equal(r.f.pex.length, 1);
  assert.match(r.f.pex[0], /query=laptop\+on\+desk|query=laptop%20on%20desk/, "modelin sorgusu ipucu olur");
  const at = JSON.parse(one(db, "SELECT atama FROM aivideo_yaratici WHERE proje_id = ?", b.proje_id).atama);
  assert.ok(at.s.some(x => x.klip === "laptop on desk"), JSON.stringify(at.s.map(x => x.klip)));
});

test("plan: bayrak kapalı yollar FILM_SEMA_YAR + KLİP'siz mesaj; çıktı klip alanı taşımaz", async () => {
  const yollar = [
    { who: "B", ayar: "1", body: {} },                       // klip:true yok
    { who: "B", ayar: "0", body: { klip: true } },           // llm_ayar kapalı
    { who: "E", ayar: "1", body: { klip: true } },           // yönetim değil
    { who: "B", ayar: "1", body: { klip: true }, env: {} },  // PEXELS_API_KEY yok
  ];
  for (const y of yollar) {
    const db = freshDb();
    ayar(db, "aivideo_klip", y.ayar);
    const b = planBody(y.body);
    const r = await call(db, b, { who: y.who, q: [LLM_PLAN(false)], env: y.env ?? { PEXELS_API_KEY: "pk-sahte" } });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    const g = r.f.bodies[0];
    assert.deepEqual(g.output_config.format.schema, FILM_SEMA_YAR, JSON.stringify(y));
    assert.ok(!userOf(g).includes("KLİP"));
    assert.equal(r.f.pex.length, 0);
    assert.ok(!("klip" in r.body));
    const at = JSON.parse(one(db, "SELECT atama FROM aivideo_yaratici WHERE proje_id = ?", b.proje_id).atama);
    assert.ok(at.s.every(x => !("klip" in x)) && !Object.keys(at).some(k => k.startsWith("klip_")));
  }
});
