// node --test src/radar-rrux2.test.mjs — Rakip Radarı rrux2 (sunucu, src/radar.js): LinkedIn penceresi toplam bütçeye bağlı
// (rakip başına ≤ 13 sn), tarama yanıtında bulunan, ?ozet=1'de li_hata, elle kayıtta "yeni" = yayın tarihi, çift kayıt 409 zaten,
// içerik kanal başına RD_TUT ve iki ucun CPU bütçesi (≤ 10 ms; D1 yanıtları kaydedilip yeniden oynatılır → yalnız worker işi).
// D1 yerine node:sqlite; gerçek ağ yok (genel fetch çağrılırsa test düşer). Şema/göç yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { butce, blok } from "./test-sure.mjs";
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

// RRUX2_PAKET=<esbuild paketi> (platform + radar dışa aktaran tek dosya) verilirse uçlar paketten koşar: canlıdaki gibi paketli
// worker CPU'su (cf-workers-free-cpu). Verilmezse kaynak modüller.
const PAKET = process.env.RRUX2_PAKET ? await import(process.env.RRUX2_PAKET) : null;
const { platform } = PAKET || await import("./platform.js");
const R = PAKET || await import("./radar.js");
const { radarTick, liBitis, kayitAnahtar, LI_SURE, LI_EK, RD_SURE, RD_TUT, RD_GUN, RD_BAYT, RD_MAX, LI_MAX } = R;

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0025_user_disable"].map(n => read(`../migrations/${n}.sql`));
const GOC = ["0029_radar", "0030_radar_takip", "0058_radar_sosyal"].map(n => read(`../migrations/${n}.sql`));

// D1 sahtesi. bant verilirse: {kayit: []} → her yanıt JSON olarak sıraya yazılır; {oynat: [], i: 0} → sqlite'a gidilmez, sıradaki
// kayıt JSON.parse ile döner (Workers'ta D1 yanıtının çözülmesi de worker CPU'suna girer; sqlite'ın kendi işi girmez).
function d1(db, bant = null) {
  const yaz = v => { if (bant?.kayit) bant.kayit.push(JSON.stringify(v)); return v; };
  const oku = () => JSON.parse(bant.oynat[bant.i++]);
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    all: async () => (bant?.oynat ? oku() : yaz({ results: db.prepare(sql).all(...args).map(r => ({ ...r })) })),
    first: async () => { if (bant?.oynat) return oku(); const r = db.prepare(sql).get(...args); return yaz(r ? { ...r } : null); },
    run: async () => { if (bant?.oynat) return oku(); const i = db.prepare(sql).run(...args); return yaz({ success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }); },
    raw: () => ({ sql, args }),
  });
  const batch = async list => {
    if (bant?.oynat) return oku();
    db.exec("BEGIN");
    try {
      const out = list.map(s => {
        const { sql, args } = s.raw(), p = db.prepare(sql);
        if (p.columns().length) return { results: p.all(...args).map(r => ({ ...r })), meta: {} };
        const i = p.run(...args);
        return { results: [], meta: { changes: Number(i.changes) } };
      });
      db.exec("COMMIT");
      return yaz(out);
    } catch (e) { db.exec("ROLLBACK"); throw e; }
  };
  return { prepare: sql => stmt(sql), batch };
}

const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co";
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);
function freshDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of [...BASE, ...GOC]) db.exec(m);
  const u = email => Number(db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, ?, ?, 'brand', 'x')").run(SMC, email, email.split("@")[0]).lastInsertRowid);
  const s = (t, uid) => db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(t), uid);
  s(tok("A"), u("a@ornek.test"));
  db.exec("UPDATE users SET plan = 'pro'");
  return db;
}
function setup() {
  const db = freshDb(), env = { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1" };
  const istek = (method, path, body) => {
    const headers = { "cf-connecting-ip": "10.0.0.1", "content-type": "application/json", authorization: `Bearer ${tok("A")}` };
    return new Request(`https://forms.test${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  };
  const yolla = req => platform(req, new URL(req.url), env, APP, async () => {});
  const call = async (method, path, { body } = {}) => {
    const res = await yolla(istek(method, path, body));
    return { status: res.status, body: await res.json() };
  };
  return { db, env, call, istek, yolla };
}
const n = (db, sql, ...a) => Number(db.prepare(sql).get(...a).n);
const takipEkle = (call, rakipler, firma = "Müşteri A") => call("POST", "/app/radartakip/add", { body: { firma, rakipler } });

// ---- sahte ağ ----
const O = "https://rakip.example.com";
const LI = "https://www.linkedin.com/company/rakip-as/", LIK = LI.slice(0, -1);
const gun = i => new Date(Date.now() - i * RD_GUN);
const ist = t => new Date(t + 3 * 36e5).toISOString().slice(0, 10);
const rss = (adet, bas = 1) => `<?xml version="1.0"?><rss version="2.0"><channel><title>Rakip</title>`
  + Array.from({ length: adet }, (_, k) => `<item><title>Yazı ${k + bas}</title><link>${O}/blog/yazi-${k + bas}</link><pubDate>${gun(k + bas).toUTCString()}</pubDate></item>`).join("")
  + `</channel></rss>`;
const liPost = i => `https://www.linkedin.com/posts/rakip-as_gonderi-${i}-activity-75400000000000000${i}0-AbCd`;
const liHead = (adet, dolgu = "") => `<!DOCTYPE html><html><head><title>Rakip | LinkedIn</title><script type="application/ld+json">${JSON.stringify({ "@context": "http://schema.org", "@graph": Array.from({ length: adet }, (_, i) => ({
  "@type": "SocialMediaPosting", author: { "@type": "Organization", name: "Rakip" }, datePublished: gun(1 + i).toISOString(), text: `Rakip gönderisi ${i + 1}`, url: liPost(i + 1),
})) })}</script>${dolgu}</head><body><p>gövde</p></body></html>`;
const yanit = (body, ct = "application/rss+xml; charset=utf-8", status = 200) => new Response(body, { status, headers: { "content-type": ct } });
const html = b => yanit(b, "text/html; charset=utf-8");
const r999 = () => ({ status: 999, ok: false, headers: new Headers(), body: null });
// harita: adres → yanıt üreten işlev ya da {body, ct}; yoksa 404. log: istenen adresler
function web(map, log = []) {
  return async (u, init) => {
    log.push(u);
    assert.equal(init?.redirect, "manual");
    const v = map[u];
    if (v === undefined) return new Response("<html>yok</html>", { status: 404, headers: { "content-type": "text/html" } });
    if (typeof v === "function") return v(u, init);
    return yanit(v.body, v.ct);
  };
}

// ---- 1. LinkedIn penceresi toplam bütçeye bağlı (HI-1, VE-5) ----
test("rrux2 liBitis: LinkedIn penceresi min(şimdi + LI_SURE, blog bitişi + LI_EK); rakip başına ≤ 13 sn", () => {
  assert.deepEqual([LI_SURE, LI_EK, RD_SURE], [6000, 3000, 10000]);
  const t0 = 1_000_000, bitis = t0 + RD_SURE;
  assert.equal(liBitis(bitis, t0 + 500), t0 + 6500, "hızlı blog: LinkedIn LI_SURE'nin tamamını alır");
  assert.equal(liBitis(bitis, t0 + 8000), t0 + 13000, "yavaş blog: blog bitişinden en çok 3 sn sonra kapanır");
  assert.equal(liBitis(bitis, t0 + 14000), t0 + 13000, "blog bütçeyi aştıysa pencere çoktan kapanmış");
  for (let s = 0; s <= 20000; s += 250) assert.ok(liBitis(bitis, t0 + s) - t0 <= RD_SURE + LI_EK);
});

// Sahte saat: blog isteği `blogMs`, ilk LinkedIn isteği `liMs` sürer ve aynı şirket sayfasına yönlendirir (ikinci istek gerekir).
// Her isteğin başlangıç anı (taramanın başından ms) kaydedilir. Gerçek bekleme yok: yalnız Date.now ilerletilir.
function yavasAg(t, { blogMs, liMs }) {
  const gercek = Date.now.bind(Date);
  let ofs = 0;
  t.mock.method(Date, "now", () => gercek() + ofs);
  const iz = [], bas = { t: 0 };
  const fx = async (u, init) => {
    assert.equal(init?.redirect, "manual");
    iz.push({ u, at: ofs - bas.t });
    if (u === `${O}/`) { ofs += blogMs; return yanit(rss(2)); }
    if (u === LIK) { ofs += liMs; return new Response(null, { status: 302, headers: { location: LI } }); }
    if (u === LI) return html(liHead(2));
    return new Response("yok", { status: 404, headers: { "content-type": "text/html" } });
  };
  return { fx, iz, bas, basla: () => { bas.t = ofs; }, gecen: () => ofs - bas.t };
}

test("rrux2 Şimdi tara: yavaş blog + LinkedIn → LinkedIn isteği 13. saniyeden sonra başlamaz (önceden 16 sn'ye uzuyordu)", async t => {
  const { env, call } = setup();
  env.RADAR_LI = "1";
  const ids = (await takipEkle(call, [1, 2, 3, 4].map(i => ({ ad: `R${i}`, web: O, li: LI })))).body.takip.rakipler.map(r => r.id);
  const kosu = async (id, ayar) => {
    const ag = yavasAg(t, ayar);
    t.mock.method(globalThis, "fetch", ag.fx);
    ag.basla();
    const r = await call("POST", `/app/radar/${id}/run`);
    t.mock.restoreAll();
    assert.equal(r.status, 200, JSON.stringify(r.body));
    const li = ag.iz.filter(x => /linkedin/.test(x.u));
    assert.ok(li.every(x => x.at < RD_SURE + LI_EK), JSON.stringify(ag.iz));
    return { d: r.body.firma.durum, li: li.length, blog: r.body.firma.icerik.filter(i => i.kanal === "blog").length, liIcerik: r.body.firma.icerik.filter(i => i.kanal === "linkedin").length };
  };
  // blog 9,5 sn, LinkedIn ilk isteği 4 sn: 13,5. sn'de pencere kapalı → ikinci istek yok (eski kural 15,5 sn'ye dek izin verirdi)
  let k = await kosu(ids[0], { blogMs: 9500, liMs: 4000 });
  assert.deepEqual([k.d.li_hata, k.d.son_hata, k.li, k.blog, k.liIcerik], ["zaman", "", 1, 2, 0]);
  // blog bütçeyi aştı (13,5 sn): LinkedIn'e hiç istek gitmez → "istek" (tarama sınırı; LinkedIn'e sorulmadı, "zaman" değil); blog kaydedilir
  k = await kosu(ids[1], { blogMs: 13500, liMs: 100 });
  assert.deepEqual([k.d.li_hata, k.d.son_hata, k.li, k.blog], ["istek", "", 0, 2]);
  // blog 8 sn: LinkedIn'e blog bitişinden sonra da 3 sn kalır (yalnız blog bitişine bağlasaydık 10,5. sn'de keserdi)
  k = await kosu(ids[2], { blogMs: 8000, liMs: 2500 });
  assert.deepEqual([k.d.li_hata, k.li, k.liIcerik], ["", 2, 2]);
  // hızlı blog: LinkedIn 6 sn'lik penceresinin tamamını alır
  k = await kosu(ids[3], { blogMs: 500, liMs: 4000 });
  assert.deepEqual([k.d.li_hata, k.li, k.liIcerik], ["", 2, 2]);
});

test("rrux2 cron aynı kural: radarTick'te yavaş blog → LinkedIn penceresi kapanır, li_hata zaman; blog kaydedilir", async t => {
  const { db, env, call } = setup();
  env.RADAR_LI = "1";
  const id = (await takipEkle(call, [{ ad: "R", web: O, li: LI }])).body.takip.rakipler[0].id;
  const ag = yavasAg(t, { blogMs: 9500, liMs: 4000 });
  ag.basla();
  const out = await radarTick(env, ag.fx, { sub: 40, d1: 40, log: () => {} });
  t.mock.restoreAll();
  assert.equal(out.tarandi, 1);
  assert.equal(ag.iz.filter(x => /linkedin/.test(x.u)).length, 1, JSON.stringify(ag.iz));
  const d = db.prepare("SELECT li_hata, son_hata FROM radar_durum WHERE firma_id = ?").get(id);
  assert.deepEqual([d.li_hata, d.son_hata, n(db, "SELECT COUNT(*) AS n FROM radar_blog WHERE kanal = 'blog'")], ["zaman", "", 2]);
});

// ---- 2. Tarama yanıtında bulunan (VE-4) ----
test("rrux2 bulunan: ilk taramada bulunanların hepsi, aynı içerikte 0, bir yeni yazıda 1; LinkedIn dahil; eski alanlar yerinde", async t => {
  const { db, env, call } = setup();
  const harita = { [`${O}/`]: { body: rss(3) } };
  t.mock.method(globalThis, "fetch", web(harita));
  const id = (await takipEkle(call, [{ ad: "R", web: O }])).body.takip.rakipler[0].id;
  const kos = async () => { db.exec("UPDATE radar_durum SET son_tarama = 0, kilit = 0"); return call("POST", `/app/radar/${id}/run`); };
  let r = await kos();
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(Object.keys(r.body).sort(), ["bulunan", "firma", "ok"]);
  assert.deepEqual([r.body.bulunan, r.body.firma.icerik.length, r.body.firma.id], [3, 3, id]);
  r = await kos();
  assert.deepEqual([r.body.bulunan, r.body.firma.icerik.length], [0, 3]);
  harita[`${O}/`] = { body: rss(4) };
  r = await kos();
  assert.deepEqual([r.body.bulunan, r.body.firma.icerik.length], [1, 4]);
  // hata: bulunan 0, firma yine döner
  harita[`${O}/`] = { body: "yok", ct: "text/plain" };
  r = await kos();
  assert.deepEqual([r.status, r.body.bulunan, r.body.firma.durum.son_hata !== ""], [200, 0, true]);
  // LinkedIn açık: blog + LinkedIn satırları birlikte sayılır
  env.RADAR_LI = "1";
  const id2 = (await takipEkle(call, [{ ad: "L", web: "https://l.example.com/", li: LI }], "Müşteri B")).body.takip.rakipler[0].id;
  globalThis.fetch.mock.mockImplementation(web({ "https://l.example.com/": { body: rss(2).replaceAll(O, "https://l.example.com") }, [LIK]: { body: liHead(3), ct: "text/html" } }));
  r = await call("POST", `/app/radar/${id2}/run`);
  assert.deepEqual([r.status, r.body.bulunan, r.body.firma.icerik.filter(i => i.kanal === "linkedin").length], [200, 5, 3]);
});

// ---- 3. Genel bakış özetinde li_hata (VE-6) ----
test("rrux2 ?ozet=1: firma öğesinde li_hata = LinkedIn'i otomatik okunan ilk hatalı rakibin kodu; yoksa ''; son_hata anlamı aynı", async t => {
  const { db, env, call } = setup();
  env.RADAR_LI = "1";
  t.mock.method(globalThis, "fetch", web({ [`${O}/`]: { body: rss(2) }, [LIK]: r999 }));
  const t1 = (await takipEkle(call, [{ ad: "Kişi sayfalı", web: O, li: "https://www.linkedin.com/in/biri/" }, { ad: "R", web: O, li: LI }], "F1")).body.takip;
  const t2 = (await takipEkle(call, [{ ad: "Yalnız blog", web: O }], "F2")).body.takip;
  for (const r of [...t1.rakipler, ...t2.rakipler]) assert.equal((await call("POST", `/app/radar/${r.id}/run`)).status, 200);
  // kişi sayfalı rakip otomatik okunmaz: durumuna eski bir kod yazılsa da özete girmez
  db.prepare("UPDATE radar_durum SET li_hata = 'oran' WHERE firma_id = ?").run(t1.rakipler[0].id);
  let o = (await call("GET", "/app/radar?ozet=1")).body.ozet;
  assert.deepEqual(o.firmalar.map(f => [f.ad, f.son_hata, f.li_hata]), [["F1", "", "engel"], ["F2", "", ""]]);
  assert.deepEqual(Object.keys(o.firmalar[0]).sort(), ["ad", "id", "li_hata", "rakip", "son_hata", "son_tarama", "yeni7"]);
  // aynı takipte iki hatalı rakip: ilk rakibin (id sırası) kodu
  const t3 = (await takipEkle(call, [{ ad: "A", li: LI }, { ad: "B", li: "https://www.linkedin.com/company/b-as/" }], "F3")).body.takip;
  db.prepare("UPDATE radar_durum SET li_hata = ? WHERE firma_id = ?").run("authwall", t3.rakipler[0].id);
  db.prepare("UPDATE radar_durum SET li_hata = ? WHERE firma_id = ?").run("oran", t3.rakipler[1].id);
  o = (await call("GET", "/app/radar?ozet=1")).body.ozet;
  assert.equal(o.firmalar[2].li_hata, "authwall");
  // bayrak kapalı: LinkedIn okunmaz → li_hata hep ''
  env.RADAR_LI = "0";
  o = (await call("GET", "/app/radar?ozet=1")).body.ozet;
  assert.deepEqual(o.firmalar.map(f => f.li_hata), ["", "", ""]);
  // tam liste ve durum biçimi değişmedi
  const l = (await call("GET", "/app/radar")).body;
  assert.ok(!("li_hata" in l.takipler[0]) && l.takipler[0].rakipler[1].durum.li_hata === "engel");
});

// ---- 4. Elle kayıtta "yeni" = yayın tarihi (VE-8) ----
test("rrux2 elle kayıt yeni: yayın tarihi son 7 gün (İstanbul günü); bugün eklenen eski tarihli kayıt yeni değil; eklenme anı sayılmaz", async () => {
  const { db, call } = setup();
  const tk = (await takipEkle(call, [{ ad: "R", ig: "@rakip" }])).body.takip, fid = tk.rakipler[0].id;
  const ekle = async (kod, tarih) => (await call("POST", "/app/radarkayit/add", { body: { firma_id: fid, kanal: "instagram", link: `https://www.instagram.com/p/${kod}/`, ...(tarih ? { tarih } : {}) } })).body.kayit;
  const eski = await ekle("ESKI01", ist(Date.now() - 10 * RD_GUN));
  const bugun = await ekle("BUGUN1");
  const sinir = await ekle("SINIR1", ist(Date.now() - 7 * RD_GUN));
  const disi = await ekle("DISI01", ist(Date.now() - 8 * RD_GUN));
  assert.deepEqual([eski.yeni, bugun.yeni, sinir.yeni, disi.yeni], [false, true, true, false]);
  assert.deepEqual(Object.keys(bugun).sort(), ["begeni", "created_at", "firma_id", "id", "kanal", "link", "metin", "tarih", "yeni"]);
  // yakın tarihli ama 30 gün önce eklenmiş kayıt: yine yeni (eklenme anı değil yayın tarihi)
  db.prepare("UPDATE radar_kayit SET created_at = ? WHERE id = ?").run(Date.now() - 30 * RD_GUN, bugun.id);
  let l = (await call("GET", "/app/radar")).body;
  let r = l.takipler[0].rakipler[0];
  assert.deepEqual(Object.fromEntries(r.kayitlar.map(k => [k.link.split("/")[4], k.yeni])), { ESKI01: false, BUGUN1: true, SINIR1: true, DISI01: false });
  assert.deepEqual([r.yeni7, l.takipler[0].yeni7, l.yeni7], [2, 2, 2]);
  const o = (await call("GET", "/app/radar?ozet=1")).body.ozet;
  assert.deepEqual([o.yeni7, o.firmalar[0].yeni7], [2, 2]);
  // tek rakip çıktısı (eski uç düzenleme → firmaTek) aynı sayıyı verir
  const e = (await call("POST", `/app/radar/${fid}/edit`, { body: { ad: "R", ig: "@rakip" } })).body.firma;
  assert.deepEqual([e.yeni7, e.kayitlar.filter(k => k.yeni).length], [2, 2]);
  // rozet ile satır aynı: yeni7 = yeni işaretli içerik + yeni işaretli kayıt
  assert.equal(r.yeni7, r.icerik.filter(i => i.yeni).length + r.kayitlar.filter(k => k.yeni).length);
});

// ---- 5. Çift kayıt (VE-14) ----
test("rrux2 kayitAnahtar: alt alan adı, kullanıcı adı öneki, sondaki / ve reel/p farkı aynı gönderi; farklı gönderi farklı", () => {
  const li = "https://www.linkedin.com/posts/rakip_baslik-activity-123";
  assert.equal(kayitAnahtar("linkedin", li), kayitAnahtar("linkedin", "https://tr.linkedin.com/posts/rakip_baslik-activity-123/"));
  assert.notEqual(kayitAnahtar("linkedin", li), kayitAnahtar("linkedin", li + "4"));
  const ig = kayitAnahtar("instagram", "https://www.instagram.com/p/ABC123/");
  assert.equal(ig, "ig:ABC123");
  for (const u of ["https://instagram.com/rakip.tr/p/ABC123", "https://www.instagram.com/reel/ABC123/"]) assert.equal(kayitAnahtar("instagram", u), ig, u);
  assert.notEqual(kayitAnahtar("instagram", "https://www.instagram.com/p/ABC124/"), ig);
  assert.deepEqual([kayitAnahtar("instagram", "çöp"), kayitAnahtar("linkedin", "")], ["", ""]);
  // LinkedIn gönderi kimliği: otomatik satırın /posts/<slug>-activity-N-xxxx biçimi = akıştan yapıştırılan /feed/update/urn:li:activity:N
  const oto = "https://www.linkedin.com/posts/rakip-as_gonderi-activity-7540000000000000001-AbCd";
  for (const u of ["https://www.linkedin.com/feed/update/urn:li:activity:7540000000000000001/", "https://tr.linkedin.com/feed/update/urn%3Ali%3Aactivity%3A7540000000000000001"]) {
    assert.equal(kayitAnahtar("linkedin", u), kayitAnahtar("linkedin", oto), u);
  }
  assert.equal(kayitAnahtar("linkedin", oto), "li:activity:7540000000000000001");
  assert.notEqual(kayitAnahtar("linkedin", oto), kayitAnahtar("linkedin", "https://www.linkedin.com/feed/update/urn:li:activity:75400000000000000012/"));
  assert.notEqual(kayitAnahtar("linkedin", oto), kayitAnahtar("linkedin", "https://www.linkedin.com/feed/update/urn:li:ugcPost:7540000000000000001/"));
  // kimliksiz yol: yüzde kodlamasının harf büyüklüğü aynı gönderi
  assert.equal(kayitAnahtar("linkedin", "https://www.linkedin.com/pulse/b%c3%bcy%c3%bcme-rakip"), kayitAnahtar("linkedin", "https://www.linkedin.com/pulse/b%C3%BCy%C3%BCme-rakip/"));
});

test("rrux2 çift kayıt: aynı rakipte aynı gönderi (elle ya da otomatik LinkedIn satırı) 409 zaten; başka rakipte serbest; satır eklenmez", async t => {
  const { db, env, call } = setup();
  env.RADAR_LI = "1";
  const tk = (await takipEkle(call, [{ ad: "R", web: O, li: LI }, { ad: "Öteki", ig: "@oteki" }])).body.takip;
  const [fid, fid2] = tk.rakipler.map(r => r.id);
  const ekle = (firma_id, kanal, link) => call("POST", "/app/radarkayit/add", { body: { firma_id, kanal, link } });
  let r = await ekle(fid, "instagram", "https://www.instagram.com/rakip/p/ABC123/");
  assert.equal(r.status, 201, JSON.stringify(r.body));
  for (const u of ["https://www.instagram.com/rakip/p/ABC123/", "https://instagram.com/p/ABC123", "https://www.instagram.com/reel/ABC123/?igsh=x"]) {
    r = await ekle(fid, "instagram", u);
    assert.deepEqual([r.status, r.body.error, r.body.neden, r.body.yer], [409, "zaten", "zaten", "kayit"], u);
  }
  assert.equal((await ekle(fid2, "instagram", "https://www.instagram.com/p/ABC123/")).status, 201, "başka rakipte aynı gönderi serbest");
  assert.equal((await ekle(fid, "instagram", "https://www.instagram.com/p/ABC124/")).status, 201);
  r = await ekle(fid, "linkedin", "https://www.linkedin.com/posts/rakip_baslik-activity-123?utm_source=x");
  assert.equal(r.status, 201);
  r = await ekle(fid, "linkedin", "https://tr.linkedin.com/posts/rakip_baslik-activity-123/");
  assert.deepEqual([r.status, r.body.yer], [409, "kayit"]);
  // otomatik okunan LinkedIn gönderisi: elle eklenmek istenince 409 zaten (yer: otomatik)
  t.mock.method(globalThis, "fetch", web({ [`${O}/`]: { body: rss(2) }, [LIK]: { body: liHead(2), ct: "text/html" } }));
  assert.equal((await call("POST", `/app/radar/${fid}/run`)).status, 200);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM radar_blog WHERE kanal = 'linkedin' AND firma_id = ?", fid), 2);
  r = await ekle(fid, "linkedin", liPost(1) + "/");
  assert.deepEqual([r.status, r.body.error, r.body.yer], [409, "zaten", "otomatik"]);
  // aynı otomatik gönderi akıştan (/feed/update/urn:li:activity:N) yapıştırılınca da 409 otomatik
  const kimlik = /activity-(\d+)-/.exec(liPost(2))[1];
  r = await ekle(fid, "linkedin", `https://www.linkedin.com/feed/update/urn:li:activity:${kimlik}/`);
  assert.deepEqual([r.status, r.body.error, r.body.yer], [409, "zaten", "otomatik"]);
  // blog satırıyla aynı yol LinkedIn sayılmaz; öteki rakipte otomatik satır yok → serbest
  assert.equal((await ekle(fid2, "linkedin", liPost(1))).status, 201);
  assert.deepEqual([n(db, "SELECT COUNT(*) AS n FROM radar_kayit WHERE firma_id = ?", fid), n(db, "SELECT COUNT(*) AS n FROM radar_kayit WHERE firma_id = ?", fid2)], [3, 2]);
  // doğrulama hâlâ önce: bozuk bağlantı 400 (409 değil); başka kullanıcının rakibi 404
  assert.deepEqual([(await ekle(fid, "instagram", "https://www.instagram.com/rakip/")).status, (await ekle(999, "instagram", "https://www.instagram.com/p/ABC123/")).status], [400, 404]);
});

// ---- 6. İçerik kanal başına RD_TUT (VE-19): GERİ ALINDI ----
// Kanal başına 50 (PARTITION BY firma_id, kanal) en kötü veride paketli worker GET CPU'sunu ≈ 9,9 → ≈ 11,9 ms'ye çıkardı (> 10 ms);
// YOL kuralı gereği geri alındı. Bu test bugünkü sözleşmeyi korur: rakip başına toplam RD_TUT, yeni önce; liste = tek rakip çıktısı.
test("rrux2 içerik rakip başına RD_TUT (blog + LinkedIn birlikte, 6. madde CPU yüzünden geri alındı); liste ve tek rakip çıktısı aynı", async () => {
  const { db, call } = setup();
  const fid = (await takipEkle(call, [{ ad: "R", web: O, li: LI }])).body.takip.rakipler[0].id;
  const ins = db.prepare("INSERT INTO radar_blog (firma_id, link, baslik, tarih, ilk_gorulme, kanal) VALUES (?, ?, 'x', ?, ?, ?)");
  db.exec("BEGIN");
  for (let k = 0; k < RD_TUT + 20; k++) {
    ins.run(fid, `${O}/blog/y-${k}`, ist(Date.now() - (2 * k) * RD_GUN), Date.now() - k, "blog");
    ins.run(fid, liPost(100 + k), ist(Date.now() - (2 * k + 1) * RD_GUN), Date.now() - k, "linkedin");
  }
  db.exec("COMMIT");
  const r = (await call("GET", "/app/radar")).body.takipler[0].rakipler[0];
  assert.deepEqual([r.icerik.length, r.icerik.filter(i => i.kanal === "blog").length, r.icerik.filter(i => i.kanal === "linkedin").length], [RD_TUT, RD_TUT / 2, RD_TUT / 2]);
  const tarih = r.icerik.map(i => i.tarih);
  assert.deepEqual(tarih, [...tarih].sort().reverse(), "tarih sırası (yeni önce)");
  const e = (await call("POST", `/app/radar/${fid}/edit`, { body: { ad: "R", web: O, li: LI } })).body.firma;
  assert.deepEqual(e.icerik.map(i => i.id), r.icerik.map(i => i.id));
});

// ---- 7. CPU (HI-6 ucuz kısım): iki uç ≤ 10 ms. D1 yanıtları kaydedilir, ölçümde yeniden oynatılır ----
// KESİN ölçüm (RADAR_CPU=1 ya da RRUX2_PAKET): 10 ms sınırı. Kapıda (tüm test dosyaları paralel) iş parçacığı Apple Silicon'da
// verimlilik çekirdeğine düşer, CPU saati 4–5 kat şişer (ölçüldü: 4,5 → 23,6 ms) → kapıda yalnız gerileme bekçisi (KAT × sınır):
// karmaşıklık bozulmasını (ör. satır başına sorgu) yakalar, yük gürültüsüne düşmez.
const KESIN = !!(process.env.RADAR_CPU || process.env.RRUX2_PAKET), KAT = KESIN ? 1 : 6;
const UZUN = ("Rakibin bu gönderisi B2B içerik takvimi, ürün duyurusu ve müşteri hikâyesi üzerine bir not. ".repeat(25)).slice(0, 2000);
async function cpuOlc(env, db, yolla, istekYap, { fx = null } = {}) {
  const bant = { kayit: [] };
  env.DB = d1(db, bant);
  if (fx) globalThis.fetch = fx;
  const ilk = await yolla(istekYap());
  const ilkGovde = await ilk.json();
  assert.equal(ilk.status, 200, JSON.stringify(ilkGovde).slice(0, 200));
  env.DB = d1(db, { oynat: bant.kayit, i: 0 });
  const tur = async () => {
    env.DB = d1(db, { oynat: bant.kayit, i: 0 });
    const req = istekYap();
    let res;
    const isle = await blok(async () => { res = await yolla(req); });
    // Workers yanıt dizgisini UTF-8'e kodlar (worker CPU'su): ayrıca ölçülüp eklenir. Node'un JS akış katmanı (res.arrayBuffer)
    // workerd'de yok → ölçüme girmez.
    const metin = await res.text();
    const kodla = await blok(() => { new TextEncoder().encode(metin); });
    assert.equal(res.status, 200);
    return { ms: isle + kodla };
  };
  for (let i = 0; i < 3; i++) await tur();
  const { ms } = await butce(tur, { turlar: 5, kosul: s => s.ms <= 10 * KAT });
  return { ms, govde: ilkGovde };
}

// 5 takip × 6 rakip; rakip başına 50 blog + 50 LinkedIn satırı (LinkedIn metni 280 karakter) + 50 elle kayıt × `metin` karakter
async function agirVeri(metin) {
  const { db, env, istek, yolla, call } = setup();
  for (let a = 0; a < 5; a++) await takipEkle(call, [1, 2, 3, 4, 5, 6].map(j => ({ ad: `Rakip ${a}-${j}`, web: `https://r${a}x${j}.example.com/`, li: `https://www.linkedin.com/company/r${a}x${j}/` })), `Firma ${a}`);
  const ins = db.prepare("INSERT INTO radar_blog (firma_id, link, baslik, tarih, ilk_gorulme, kanal) VALUES (?, ?, ?, ?, ?, ?)");
  const insK = db.prepare("INSERT INTO radar_kayit (firma_id, user_id, kanal, link, metin, tarih, created_at) VALUES (?, 1, 'instagram', ?, ?, ?, ?)");
  db.exec("BEGIN");
  for (const { id } of db.prepare("SELECT id FROM radar_firma").all()) {
    for (let k = 0; k < RD_TUT; k++) {
      ins.run(id, `https://r${id}.example.com/blog/b2b-icerik-takvimi-nasil-kurulur-${k}`, `Rakip ${id} blog yazısı ${k}: B2B içerik takvimi nasıl kurulur ve neden önemlidir?`, ist(Date.now() - k * RD_GUN), Date.now() - k, "blog");
      ins.run(id, `https://www.linkedin.com/posts/r${id}_gonderi-${k}-activity-7540000000000000${String(k).padStart(3, "0")}-AbCd`, UZUN.slice(0, 280), ist(Date.now() - k * RD_GUN), Date.now() - k, "linkedin");
      insK.run(id, `https://www.instagram.com/p/R${id}K${k}abc/`, UZUN.slice(0, metin), ist(Date.now() - k * RD_GUN), Date.now() - k);
    }
  }
  db.exec("COMMIT");
  const { ms, govde } = await cpuOlc(env, db, yolla, () => istek("GET", "/app/radar"));
  if (process.env.RADAR_MS) console.log(`# rrux2 GET (kayıt ${metin} kr) cpu ms`, ms.toFixed(2), "bayt", JSON.stringify(govde).length);
  const rk = govde.takipler.flatMap(t => t.rakipler);
  assert.deepEqual([rk.length, rk.every(r => r.icerik.length === RD_TUT && r.kayitlar.length === RD_TUT)], [30, true]);
  return ms;
}

test("rrux2 CPU GET /app/radar ağır veri: 5 takip × 6 rakip × (50 blog + 50 LinkedIn + 50 kayıt × 300 karakter) ≤ 10 ms", async () => {
  const ms = await agirVeri(300);
  assert.ok(ms <= 10 * KAT, `GET /app/radar ağır: ${ms.toFixed(2)} ms CPU (sınır ${10 * KAT})`);
});

// En kötü veri (her kayıt 2000 karakter, yanıt ≈ 3,8 MB) origin/main'de de 10 ms sınırında (paketli worker ≈ 9–11 ms; yük kayıt
// metninin çözülmesi + JSON + UTF-8). YOL §5 HI-6: kesme/sayfalama ayrı sunucu fazı. Kesin kipte sınır 11 ms: bugünkü 9,7–10,2 ms
// ölçüm gürültüsüne düşmez, ücretsiz plan sınırını belirgin aşan gerilemeyi (ör. kanal başına 50 ≈ 11,9 ms) yakalar.
test("rrux2 CPU GET /app/radar en kötü veri (50 kayıt × 2000 karakter): sınırda, gerileme bekçisi ≤ 11 ms", async () => {
  const ms = await agirVeri(2000);
  assert.ok(ms <= 11 * KAT, `GET /app/radar en kötü: ${ms.toFixed(2)} ms CPU (sınır ${11 * KAT})`);
});

test("rrux2 CPU POST /app/radar/:id/run: blog 600 KB + LinkedIn 200 KB ≤ 10 ms", async () => {
  const { db, env, istek, yolla, call } = setup();
  env.RADAR_LI = "1";
  const id = (await takipEkle(call, [{ ad: "R", web: O, li: LI }])).body.takip.rakipler[0].id;
  // ana sayfa ve /feed: 200 KB HTML (akış yok) → /rss.xml: 200 KB RSS (yüzlerce yazı) = 600 KB; LinkedIn 200 KB (JSON-LD <head>'de
  // değil: gövdenin tamamı LI_MAX'a dek okunur)
  const dolgu = n => "<p>" + "Rakip sayfasi icerik metni. ".repeat(Math.ceil(n / 28)).slice(0, n) + "</p>";
  const ana = `<!doctype html><html><head><title>Rakip</title></head><body>${dolgu(RD_MAX)}</body></html>`.slice(0, RD_MAX);
  let rs = rss(400);
  rs = rs.replace("</channel>", `<description>${"x".repeat(Math.max(0, RD_MAX - Buffer.byteLength(rs) - 40))}</description></channel>`);
  const liSay = `<!DOCTYPE html><html><head><title>Rakip | LinkedIn</title></head><body>${dolgu(LI_MAX - 5000)}`
    + `<script type="application/ld+json">${JSON.stringify({ "@graph": Array.from({ length: 10 }, (_, i) => ({ "@type": "SocialMediaPosting", author: { "@type": "Organization" }, datePublished: gun(i + 1).toISOString(), text: `G ${i}`, url: liPost(i + 1) })) })}</script></body></html>`;
  const okunan = [];
  const fx = async (u, init) => {
    assert.equal(init?.redirect, "manual");
    const g = u === `${O}/` || u === `${O}/feed` ? html(ana) : u === `${O}/rss.xml` ? yanit(rs) : u === LIK ? html(liSay) : new Response("yok", { status: 404, headers: { "content-type": "text/html" } });
    okunan.push([u, g.status]);
    return g;
  };
  db.exec("UPDATE radar_durum SET son_tarama = 0, kilit = 0");
  const { ms, govde } = await cpuOlc(env, db, yolla, () => istek("POST", `/app/radar/${id}/run`), { fx });
  if (process.env.RADAR_MS) console.log("# rrux2 run cpu ms", ms.toFixed(2));
  globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };
  const bayt = (Buffer.byteLength(ana) * 2) + Buffer.byteLength(rs);
  assert.ok(bayt >= RD_BAYT - 1000 && bayt <= RD_BAYT, String(bayt));
  assert.ok(okunan.some(([u]) => u === LIK) && okunan.some(([u]) => u === `${O}/rss.xml`), JSON.stringify(okunan.slice(0, 8)));
  // 50 blog + 10 LinkedIn yazıldı; çıktı rakip başına RD_TUT (yeni önce)
  assert.deepEqual([govde.bulunan, govde.firma.durum.son_hata, govde.firma.durum.li_hata, govde.firma.icerik.length], [RD_TUT + 10, "", "", RD_TUT]);
  assert.ok(ms <= 10 * KAT, `POST run 600 KB + 200 KB: ${ms.toFixed(2)} ms CPU (sınır ${10 * KAT})`);
});
