// node --test src/radar.test.mjs — Faz 13 Rakip Radarı (src/radar.js): SSRF adres süzgeci, RSS/Atom/site haritası/HTML
// ayrıştırma, tarih okuma, kaynak bulma (sahte ağ: yönlendirme, gövde sınırı, süre), uçlar (sahiplik, plan sınırı, deneme
// bitişi, 20 saat kuralı, kilit, tablo yok, silme, budama, elle kayıt, beğeni, özet, hesap silme) ve saatlik radarTick.
// D1 yerine node:sqlite; gerçek ağ yok (genel fetch çağrılırsa test düşer).
import { test } from "node:test";
import assert from "node:assert/strict";
import { butce, blok } from "./test-sure.mjs";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { createHash, pbkdf2Sync } from "node:crypto";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
const YASAK = async () => { throw new Error("gerçek ağ çağrısı yasak"); };
globalThis.fetch = YASAK;

const { platform } = await import("./platform.js");
const R = await import("./radar.js");
const { rdUrlOk, rdNorm, rdParse, rdDate, rdHtmlList, rdTara, radarTick, RD_MAX, RD_TUT, RD_ALT, RD_ERKEN, RD_GUN, RD_ARALIK, RD_BAYT, RD_TICK_BAYT, RD_TICK_MIN, RD_A_MAX } = R;

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0025_user_disable"].map(n => read(`../migrations/${n}.sql`));
const RADAR = read("../migrations/0029_radar.sql");
const TAKIP = read("../migrations/0030_radar_takip.sql");
const SOSYAL = read("../migrations/0058_radar_sosyal.sql");

function d1(db) {
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })) }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; },
    raw: () => ({ sql, args }),
  });
  const batch = async list => {
    db.exec("BEGIN");
    try {
      const out = list.map(s => {
        const { sql, args } = s.raw(), p = db.prepare(sql);
        if (p.columns().length) return { results: p.all(...args).map(r => ({ ...r })), meta: {} };
        const i = p.run(...args);
        return { results: [], meta: { changes: Number(i.changes) } };
      });
      db.exec("COMMIT");
      return out;
    } catch (e) { db.exec("ROLLBACK"); throw e; }
  };
  return { prepare: sql => stmt(sql), batch };
}

const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co";
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);
const b64u = b => Buffer.from(b).toString("base64url");

// smc: kullanıcı 1 (A, pro), 2 (M, pro); brandcorner.co: 3 (B)
function freshDb({ radar = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of BASE) db.exec(m);
  if (radar) { db.exec(RADAR); db.exec(TAKIP); db.exec(SOSYAL); }
  const u = (site, email) => Number(db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, ?, ?, 'brand', 'x')").run(site, email, email.split("@")[0]).lastInsertRowid);
  const s = (t, uid) => db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(t), uid);
  s(tok("A"), u(SMC, "a@ornek.test"));
  s(tok("M"), u(SMC, "m@ornek.test"));
  s(tok("B"), u("brandcorner.co", "b@ornek.test"));
  db.exec("UPDATE users SET plan = 'pro'");
  return db;
}
const ENV = { PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1" };
function setup(db = freshDb()) {
  const env = { DB: d1(db), ...ENV };
  const call = async (method, path, { token = tok("A"), body, origin = APP } = {}) => {
    const headers = { "cf-connecting-ip": "10.0.0.1", "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const req = new Request(`https://forms.test${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await platform(req, new URL(req.url), env, origin, async () => {});
    return { status: res.status, body: await res.json() };
  };
  return { db, env, call };
}
const n = (db, sql, ...a) => Number(db.prepare(sql).get(...a).n);

// ---- sahte ağ ----
// harita: adres → {body, ct, status} | {loc, status} | fonksiyon; yoksa 404 html. log: istenen adresler
function web(map, log = []) {
  return async (u, init) => {
    log.push(u);
    assert.equal(init?.redirect, "manual");
    const v = map[u];
    if (v === undefined) return new Response("<html>yok</html>", { status: 404, headers: { "content-type": "text/html" } });
    if (typeof v === "function") return v(u, init);
    if (v.loc) return new Response(null, { status: v.status || 302, headers: { location: v.loc } });
    return new Response(v.body, { status: v.status || 200, headers: { "content-type": v.ct || "application/rss+xml; charset=utf-8" } });
  };
}
const O = "https://rakip.example.com";
const gun = i => new Date(Date.now() - i * RD_GUN);
const ist = t => new Date(t + 3 * 36e5).toISOString().slice(0, 10);
const rss = (adet, { yol = "/blog/yazi-", bas = 1 } = {}) => `<?xml version="1.0"?><rss version="2.0"><channel><title>Rakip</title>`
  + Array.from({ length: adet }, (_, k) => `<item><title><![CDATA[Yazı ${k + bas} &amp; not]]></title><link>${O}${yol}${k + bas}</link>`
    + `<pubDate>${gun(k + bas).toUTCString()}</pubDate></item>`).join("") + `</channel></rss>`;
const HTML = (head = "", body = "") => `<!doctype html><html><head><title>Rakip</title>${head}</head><body>${body}</body></html>`;
const urlset = list => `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`
  + list.map(([loc, lm]) => `<url><loc>${loc}</loc>${lm ? `<lastmod>${lm}</lastmod>` : ""}</url>`).join("") + `</urlset>`;
const B8 = () => ({ n: RD_ALT, bitis: Date.now() + 10000 });

// ---- adres süzgeci ----
test("rdUrlOk: yerel/iç/IP/kimlikli/portlu/şemasız adresler red, herkese açık http/https kabul", () => {
  for (const u of ["http://localhost/", "http://127.0.0.1/", "http://10.0.0.1/", "http://169.254.169.254/latest/meta-data", "http://[::1]/",
    "http://0x7f000001/", "http://2130706433/", "https://user:pw@rakip.example.com/", "https://rakip.example.com:8080/", "http://a.local/",
    "http://b.internal/", "http://intranet/", "ftp://rakip.example.com/", "javascript:alert(1)", "http://0177.0.0.1/", "https://app.socialmediacorner.co/x",
    "http://evil.lan/", "http://x.arpa/", "", null, "https://" + "a".repeat(500) + ".com/"])
    assert.equal(rdUrlOk(u), false, String(u));
  for (const u of ["https://rakip.example.com/", "http://rakip.example.com:80/feed", "https://www.örnek.com.tr/blog", "https://xn--rnek-zoa.com/", "https://a-b.co/"])
    assert.equal(rdUrlOk(u), true, u);
  assert.equal(rdNorm("rakip.example.com/blog#x"), "https://rakip.example.com/blog");
  assert.equal(rdNorm("ftp://x.com"), "");
  assert.equal(rdNorm("a b.com"), "");
});

// ---- ayrıştırma ----
test("rdParse: RSS (CDATA, varlık), Atom (rel=alternate), site haritası (başlık yoldan), dizin, tanınmayan → null", () => {
  const p = rdParse(rss(3));
  assert.equal(p.kind, "rss");
  assert.equal(p.items.length, 3);
  assert.deepEqual(p.items[0], { title: "Yazı 1 & not", link: `${O}/blog/yazi-1`, t: Date.parse(gun(1).toUTCString()) });
  const a = rdParse(`<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><entry><title type="html">Atom &lt;b&gt;bir&lt;/b&gt;</title>`
    + `<link rel="replies" href="${O}/c"/><link rel="alternate" href="${O}/blog/a1"/><updated>2026-12-01T10:00:00Z</updated></entry></feed>`);
  assert.deepEqual(a, { kind: "atom", items: [{ title: "Atom bir", link: `${O}/blog/a1`, t: Date.parse("2026-12-01T10:00:00Z") }] });
  const s = rdParse(urlset([[`${O}/blog/ilk-yazi-basligi.html`, "2026-11-02"], [`${O}/`, ""]]));
  assert.equal(s.kind, "sitemap");
  assert.deepEqual(s.items[0], { title: "ilk yazi basligi", link: `${O}/blog/ilk-yazi-basligi.html`, t: Date.UTC(2026, 10, 2) });
  assert.equal(s.items[1].t, 0);
  const i = rdParse(`<sitemapindex><sitemap><loc>${O}/page-sitemap.xml</loc></sitemap><sitemap><loc><![CDATA[${O}/post-sitemap.xml]]></loc></sitemap></sitemapindex>`);
  assert.deepEqual(i, { kind: "index", items: [], subs: [`${O}/page-sitemap.xml`, `${O}/post-sitemap.xml`] });
  assert.equal(rdParse(HTML()), null);
  assert.equal(rdParse(""), null);
  // kapanmamış öğe (gövde sınırında kesik) düşürmez
  assert.equal(rdParse(rss(2).replace("</item></channel></rss>", "")).items.length, 2);
});

test("rdDate: ISO, datetime özniteliği, Türkçe ve İngilizce ay adları; tarih yoksa 0", () => {
  assert.equal(rdDate("yayın 2025-03-12 tarihinde"), Date.UTC(2025, 2, 12));
  assert.equal(rdDate('<time datetime="2024-01-05T09:00">'), Date.UTC(2024, 0, 5));
  assert.equal(rdDate("12 Mart 2025"), Date.UTC(2025, 2, 12));
  assert.equal(rdDate("3 Şubat 2026"), Date.UTC(2026, 1, 3));
  assert.equal(rdDate("1 Ağustos, 2025"), Date.UTC(2025, 7, 1));
  assert.equal(rdDate("ARALIK"), 0);
  assert.equal(rdDate("21 Aralık 2025"), Date.UTC(2025, 11, 21));
  assert.equal(rdDate("March 12, 2025"), Date.UTC(2025, 2, 12));
  assert.equal(rdDate("Sept 3rd, 2025"), Date.UTC(2025, 8, 3));
  assert.equal(rdDate("5 Jan 2026"), Date.UTC(2026, 0, 5));
  assert.equal(rdDate("32 Mart 2025"), 0);
  assert.equal(rdDate("hiç tarih yok"), 0);
  assert.equal(rdDate(""), 0);
  assert.equal(rdDate(null), 0);
});

test("rdHtmlList: aynı sitedeki yazı yolları, tekrar birleşir (en uzun başlık), dış site/menü/kategori dışı, tarih yakından", () => {
  const html = HTML("", `<nav><a href="/blog/">Blog</a><a href="/hakkimizda">Biz</a></nav>`
    + `<article><a href="/blog/ilk-yazi"><img src="x.png"></a><h2><a href="https://www.rakip.example.com/blog/ilk-yazi?utm=1">İlk yazının uzun başlığı</a></h2><time datetime="2026-11-20">20 Kasım</time></article>`
    + `<article><a href='/en/blog/second-post'>Second post title here</a><span>March 3, 2026</span></article>`
    + `<article><a href="https://baska.example.com/blog/x">Dış</a><a href="/blog/kisa">Kısa</a></article>`
    + `<a href="mailto:a@b.c">m</a><a href="javascript:void(0)">j</a>`);
  const l = rdHtmlList(html, `${O}/blog`);
  assert.deepEqual(l, [
    { title: "İlk yazının uzun başlığı", link: `${O}/blog/ilk-yazi`, t: Date.UTC(2026, 10, 20) },
    { title: "Second post title here", link: `${O}/en/blog/second-post`, t: Date.UTC(2026, 2, 3) },
    { title: "kisa", link: `${O}/blog/kisa`, t: 0 },
  ]);
  assert.deepEqual(rdHtmlList("", O), []);
  assert.deepEqual(rdHtmlList(html, "bozuk"), []);
});

test("rdHtmlList: kasıtlı ağır sayfa doğrusal (CPU) — 4000 aynı bağlantı tek öğe, ≤60 bağlantı, en çok RD_A_MAX <a>", async () => {
  const ayni = HTML("", `<time datetime="2026-11-02"></time>` + `<a href="/blog/ayni-yazi-basligi">Aynı yazı başlığı</a>`.repeat(4000)).slice(0, RD_MAX);
  let l = rdHtmlList(ayni, `${O}/blog`);
  assert.deepEqual(l, [{ title: "Aynı yazı başlığı", link: `${O}/blog/ayni-yazi-basligi`, t: 0 }]);
  const cok = HTML("", Array.from({ length: 4000 }, (_, i) => `<a href="/blog/yazi-${i}">Yazı başlığı ${i}</a>`).join(""));
  l = rdHtmlList(cok, `${O}/blog`);
  assert.equal(l.length, 60);
  assert.equal(l[59].link, `${O}/blog/yazi-59`);
  // ardışık olmayan tekrar: tarih ikinci geçişin penceresinde bulunur; B'nin penceresi sonraki bağlantıda biter
  l = rdHtmlList(HTML("", `<a href="/blog/a-yazisi">A yazısı başlık</a><a href="/blog/b-yazisi">B yazısı başlık</a><a href="/blog/a-yazisi">A</a><time datetime="2026-10-05"></time>`), `${O}/blog`);
  assert.deepEqual(l.map(x => [x.link.slice(-8), x.t]), [["a-yazisi", Date.UTC(2026, 9, 5)], ["b-yazisi", 0]]);
  // ilk RD_A_MAX bağlantı yazı değilse sonrası okunmaz
  const dolgu = HTML("", `<a href="/x">x</a>`.repeat(RD_A_MAX) + `<a href="/blog/gec-yazi">Geç kalan yazı</a>`);
  assert.deepEqual(rdHtmlList(dolgu, `${O}/blog`), []);
  // ana iş parçacığı CPU saati; bütçe aşılırsa en çok 3 yeniden ölçüm (test-sure.mjs)
  const { ort } = await butce(async () => ({ ort: await blok(() => { for (let i = 0; i < 5; i++) { rdHtmlList(ayni, `${O}/blog`); rdHtmlList(cok.slice(0, RD_MAX), `${O}/blog`); } }) / 5 }),
    { turlar: 1, kosul: s => s.ort < 40 });
  assert.ok(ort < 40, "rdHtmlList ağır sayfada yavaş");
});

// ---- kaynak bulma ----
test("rdTara: verilen RSS doğrudan; içerik tarihe göre sıralı, İstanbul günü, 50 ile sınırlı", async () => {
  const log = [];
  const s = await rdTara({ web: `${O}/`, feed: `${O}/feed` }, { fetch: web({ [`${O}/feed`]: { body: rss(60) } }, log), B: B8() });
  assert.equal(s.ok, true);
  assert.equal(s.kaynak, "rss");
  assert.equal(s.feed_url, `${O}/feed`);
  assert.equal(s.items.length, RD_TUT);
  assert.deepEqual(s.items[0], { link: `${O}/blog/yazi-1`, baslik: "Yazı 1 & not", tarih: ist(Date.parse(gun(1).toUTCString())) });
  assert.deepEqual(log, [`${O}/feed`]);
});

test("rdTara: sayfadaki alternate bağlantı (yorum akışı sona), yoksa /feed", async () => {
  const head = `<link rel="alternate" type="application/rss+xml" href="/comments/feed"><link rel="alternate stylesheet" href="/x.css">`
    + `<link rel="alternate" type="application/atom+xml" href="/akis.atom">`;
  const log = [];
  let s = await rdTara({ web: `${O}/` }, { fetch: web({ [`${O}/`]: { body: HTML(head), ct: "text/html" }, [`${O}/akis.atom`]: { body: rss(2) } }, log), B: B8() });
  assert.deepEqual([s.ok, s.feed_url, log], [true, `${O}/akis.atom`, [`${O}/`, `${O}/akis.atom`]]);
  const log2 = [];
  s = await rdTara({ web: `${O}/` }, { fetch: web({ [`${O}/`]: { body: HTML(), ct: "text/html" }, [`${O}/feed`]: { body: rss(2) } }, log2), B: B8() });
  assert.deepEqual([s.ok, s.kaynak, s.feed_url, log2.length], [true, "rss", `${O}/feed`, 2]);
});

test("rdTara: site haritası dizini → yazı haritası; tarihsiz harita → robots.txt'teki blog haritası", async () => {
  const yazilar = [1, 2, 3].map(i => [`${O}/blog/y${i}`, ist(gun(i).getTime())]);
  let s = await rdTara({ web: `${O}/` }, {
    fetch: web({
      [`${O}/`]: { body: HTML(), ct: "text/html" },
      [`${O}/sitemap.xml`]: { body: `<sitemapindex><sitemap><loc>${O}/page-sitemap.xml</loc></sitemap><sitemap><loc>${O}/post-sitemap.xml</loc></sitemap></sitemapindex>`, ct: "application/xml" },
      [`${O}/post-sitemap.xml`]: { body: urlset(yazilar), ct: "text/xml" },
    }),
    B: B8(),
  });
  assert.deepEqual([s.ok, s.kaynak, s.feed_url, s.items.map(i => i.link)], [true, "sitemap", `${O}/post-sitemap.xml`, yazilar.map(y => y[0])]);
  const log = [];
  s = await rdTara({ web: `${O}/` }, {
    fetch: web({
      [`${O}/`]: { body: HTML(), ct: "text/html" },
      [`${O}/sitemap.xml`]: { body: urlset([[`${O}/`, ""], [`${O}/hakkimizda`, ""]]), ct: "application/xml" },
      [`${O}/robots.txt`]: { body: `User-agent: *\nSitemap: ${O}/sitemap.xml\nSitemap: ${O}/blog-sitemap.xml\n`, ct: "text/plain" },
      [`${O}/blog-sitemap.xml`]: { body: urlset(yazilar), ct: "application/xml" },
    }, log),
    B: B8(),
  });
  assert.deepEqual([s.ok, s.feed_url, s.items.length], [true, `${O}/blog-sitemap.xml`, 3]);
  assert.ok(log.length <= RD_ALT, String(log.length));
});

test("rdTara: hiçbir akış yoksa /blog sayfasındaki yazı listesi; boş site → bos", async () => {
  const blog = HTML("", `<a href="/blog/bir-yazi-basligi">Birinci yazı başlığı</a> 2 Aralık 2026 <a href="/blog/iki">İkinci yazı başlığı</a> 1 Aralık 2026`);
  let s = await rdTara({ web: `${O}/` }, { fetch: web({ [`${O}/`]: { body: HTML(), ct: "text/html" }, [`${O}/blog`]: { body: blog, ct: "text/html" } }), B: B8() });
  assert.deepEqual([s.ok, s.kaynak, s.items.map(i => i.tarih)], [true, "html", ["2026-12-02", "2026-12-01"]]);
  s = await rdTara({ web: `${O}/` }, { fetch: web({ [`${O}/`]: { body: HTML(), ct: "text/html" } }), B: B8() });
  assert.deepEqual(s, { ok: false, error: "bos", feed_url: "", kaynak: "", items: [] });
  s = await rdTara({ web: `${O}/` }, { fetch: async () => { throw new TypeError("ağ"); }, B: B8() });
  assert.equal(s.error, "baglanti");
});

test("rdTara: yönlendirme zinciri izlenir; iç adrese yönlendirme ve 4'ten fazla yönlendirme reddedilir", async () => {
  let s = await rdTara({ web: `${O}/`, feed: `${O}/feed` }, {
    fetch: web({ [`${O}/feed`]: { loc: "/feed/" }, [`${O}/feed/`]: { loc: "https://cdn.rakip.example.com/rss", status: 301 }, ["https://cdn.rakip.example.com/rss"]: { body: rss(2) } }),
    B: B8(),
  });
  assert.deepEqual([s.ok, s.feed_url], [true, "https://cdn.rakip.example.com/rss"]);
  const log = [];
  s = await rdTara({ web: `${O}/` }, { fetch: web({ [`${O}/`]: { loc: "http://127.0.0.1/admin" } }, log), B: B8() });
  assert.equal(s.error, "yonlendirme");
  assert.ok(!log.some(u => u.includes("127.0.0.1")), log.join());
  const log2 = [], m = {};
  for (let i = 0; i < 6; i++) m[`${O}/r${i}`] = { loc: `${O}/r${i + 1}` };
  m[`${O}/r6`] = { body: rss(1) };
  s = await rdTara({ web: `${O}/r0` }, { fetch: web(m, log2), B: B8() });
  assert.equal(s.error, "yonlendirme");
  assert.equal(log2.filter(u => /\/r\d$/.test(u)).length, 5);
  assert.ok(log2.length <= RD_ALT);
  s = await rdTara({ web: "http://169.254.169.254/" }, { fetch: YASAK, B: B8() });
  assert.equal(s.error, "url");
});

test("rdTara: gövde RD_MAX'ta kesilir (sınır ötesindeki öğe görülmez); izin dışı içerik türü atlanır", async () => {
  const dolgu = rss(40, { yol: "/blog/eski-", bas: 30 }).replace("</channel></rss>", "") + `<!-- ${"x".repeat(RD_MAX)} -->`
    + `<item><title>En yeni</title><link>${O}/blog/sinir-otesi</link><pubDate>${new Date().toUTCString()}</pubDate></item></channel></rss>`;
  const s = await rdTara({ web: `${O}/`, feed: `${O}/feed` }, { fetch: web({ [`${O}/feed`]: { body: dolgu } }), B: B8() });
  assert.equal(s.ok, true);
  assert.equal(s.items.length, 40);
  assert.ok(!s.items.some(i => i.link.includes("sinir-otesi")));
  const t = await rdTara({ web: `${O}/`, feed: `${O}/feed` }, { fetch: web({ [`${O}/feed`]: { body: rss(2), ct: "image/png" } }), B: B8() });
  assert.equal(t.error, "tur");
});

test("rdTara: süre bitince istek kesilir → zaman; alt istek sınırı aşılmaz", async () => {
  const log = [];
  const yavas = (u, init) => { log.push(u); return new Promise((_, rej) => init.signal.addEventListener("abort", () => rej(init.signal.reason))); };
  const t0 = Date.now();
  const s = await rdTara({ web: `${O}/` }, { fetch: yavas, B: { n: RD_ALT, bitis: Date.now() + 50 } });
  assert.equal(s.error, "zaman");
  assert.equal(log.length, 1);
  assert.ok(Date.now() - t0 < 2000);
  const B = { n: 2, bitis: Date.now() + 10000 }, log2 = [];
  const r = await rdTara({ web: `${O}/` }, { fetch: web({ [`${O}/`]: { body: HTML(), ct: "text/html" } }, log2), B });
  assert.equal(log2.length, 2);
  assert.equal(r.ok, false);
});

test("rdTara: bir taramada okunan toplam gövde RD_BAYT ile sınırlı (CPU); bütçe bitince istek atılmaz", async () => {
  const log = [], dolu = HTML("", "x".repeat(RD_MAX));
  const m = Object.fromEntries(["/", "/feed", "/rss.xml", "/blog/feed", "/sitemap.xml", "/blog"].map(p => [`${O}${p}`, { body: dolu, ct: "text/html" }]));
  const B = B8();
  const s = await rdTara({ web: `${O}/` }, { fetch: web(m, log), B });
  assert.equal(s.ok, false);
  assert.equal(log.length, Math.ceil(RD_BAYT / RD_MAX));
  assert.ok(B.bayt <= 0 && B.n > 0, JSON.stringify(B));
});

// ---- uçlar ----
const FIRMA = { ad: "Rakip A.Ş.", site: "rakip.example.com", ig: "@rakip.tr", li: "https://tr.linkedin.com/company/rakip-as" };

test("ekle/liste: alanlar normalleşir, 201; başka kullanıcı ve brandcorner.co göremez (404)", async () => {
  const { call } = setup();
  const r = await call("POST", "/app/radar/add", { body: FIRMA });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const f = r.body.firma;
  assert.deepEqual([f.ad, f.site, f.feed, f.ig, f.li], ["Rakip A.Ş.", "https://rakip.example.com/", "", "https://www.instagram.com/rakip.tr/", "https://www.linkedin.com/company/rakip-as/"]);
  assert.deepEqual(r.body.limits, { max: 5, used: 1, plan: "pro", plan_required: null });
  assert.deepEqual(f.durum, { son_tarama: 0, sonraki: 0, son_hata: "", feed_url: "", kaynak: "", tara_ne_zaman: 0, li_oto: false, li_son: 0, li_hata: "", li_bul: "" });
  const g = await call("POST", "/app/radar/add", { body: { ad: "B", site: "https://rakip2.example.com/blog/feed" } });
  assert.deepEqual([g.body.firma.site, g.body.firma.feed], ["https://rakip2.example.com/", "https://rakip2.example.com/blog/feed"]);
  const l = await call("GET", "/app/radar");
  assert.deepEqual([l.status, l.body.takipler.length, l.body.yeni7, l.body.limits.used], [200, 2, 0, 2]);
  assert.deepEqual(l.body.takipler.map(t => [t.firma, t.sira, t.kapsam_disi, t.rakipler.map(x => x.id)]), [["Rakip A.Ş.", 1, false, [f.id]], ["B", 2, false, [g.body.firma.id]]]);
  assert.equal((await call("GET", "/app/radar", { token: tok("M") })).body.takipler.length, 0);
  for (const [m, p] of [["POST", `/app/radar/${f.id}/edit`], ["POST", `/app/radar/${f.id}/delete`], ["POST", `/app/radar/${f.id}/run`], ["POST", "/app/radar/99/run"], ["POST", "/app/radar/0/delete"]]) {
    const x = await call(m, p, { token: tok("M"), body: FIRMA });
    assert.deepEqual([x.status, x.body.error], [404, "not_found"], p);
  }
  const k = await call("POST", "/app/radarkayit/add", { token: tok("M"), body: { firma_id: f.id, kanal: "instagram", link: "https://www.instagram.com/p/ABC123/" } });
  assert.equal(k.status, 404);
  const b = await call("GET", "/app/radar", { token: tok("B"), origin: "https://brandcorner.co" });
  assert.equal(b.status, 404);
});

test("ekle: alan ve adres hataları (SSRF dahil) 400", async () => {
  const { call } = setup();
  const cases = [
    [{ ...FIRMA, ad: "" }, "alan", "ad"], [{ ...FIRMA, ad: "x".repeat(81) }, "alan", "ad"], [{ ad: "X", site: "" }, "alan", "kaynak"], [{ ad: "X" }, "alan", "kaynak"],
    [{ ...FIRMA, site: "http://127.0.0.1/" }, "url", "site"], [{ ...FIRMA, site: "localhost:8080" }, "url", "site"], [{ ...FIRMA, site: "ftp://x.com" }, "url", "site"],
    [{ ...FIRMA, ig: "https://www.instagram.com/p/ABC/" }, "alan", "ig"], [{ ...FIRMA, ig: "https://evil.com/rakip" }, "alan", "ig"],
    [{ ...FIRMA, li: "https://www.linkedin.com/feed/" }, "alan", "li"], [{ ...FIRMA, li: "a b" }, "url", "li"],
  ];
  for (const [body, error, alan] of cases) {
    const r = await call("POST", "/app/radar/add", { body });
    assert.deepEqual([r.status, r.body.error, r.body.alan], [400, error, alan], JSON.stringify(body));
  }
  assert.equal((await call("GET", "/app/radar")).body.takipler.length, 0);
});

test("plan sınırı: basic/demo 2. firma 403 plan (pro gerekir); pro 6. firma 403 (plan_required null); tanınmayan plan basic", async () => {
  const { db, call } = setup();
  db.exec("UPDATE users SET plan = 'basic' WHERE id = 1");
  assert.equal((await call("POST", "/app/radar/add", { body: FIRMA })).status, 201);
  let r = await call("POST", "/app/radar/add", { body: FIRMA });
  assert.deepEqual([r.status, r.body], [403, { ok: false, error: "plan", neden: "plan", limit: 1, used: 1, plan_required: "pro" }]);
  for (let i = 0; i < 5; i++) assert.equal((await call("POST", "/app/radar/add", { token: tok("M"), body: FIRMA })).status, 201);
  r = await call("POST", "/app/radar/add", { token: tok("M"), body: FIRMA });
  assert.deepEqual([r.status, r.body.limit, r.body.used, r.body.plan_required], [403, 5, 5, null]);
  db.exec("UPDATE users SET plan = 'eski' WHERE id = 1"); // tanınmayan plan → basic
  const l = await call("GET", "/app/radar");
  assert.deepEqual(l.body.limits, { max: 1, used: 1, plan: "basic", plan_required: "pro" });
  // plan düşürüldü: sınır üstündeki firma taranmaz ama silinir
  db.exec("UPDATE users SET plan = 'basic' WHERE id = 2");
  const ids = db.prepare("SELECT id FROM radar_firma WHERE user_id = 2 ORDER BY id").all().map(x => x.id);
  r = await call("POST", `/app/radar/${ids[3]}/run`, { token: tok("M") });
  assert.deepEqual([r.status, r.body.error, r.body.limit], [403, "plan", 1]);
  assert.equal((await call("POST", `/app/radar/${ids[3]}/delete`, { token: tok("M") })).status, 200);
});

test("deneme bitmiş demo: yazan uçlar 403 trial_ended; liste ve silme açık", async () => {
  const { db, call } = setup();
  const f = (await call("POST", "/app/radar/add", { body: FIRMA })).body.firma;
  const k = (await call("POST", "/app/radarkayit/add", { body: { firma_id: f.id, kanal: "instagram", link: "https://www.instagram.com/p/ABC123/" } })).body.kayit;
  db.exec("UPDATE users SET plan = 'demo', created_at = datetime('now', '-30 days') WHERE id = 1");
  for (const [p, body] of [["/app/radar/add", FIRMA], [`/app/radar/${f.id}/edit`, FIRMA], [`/app/radar/${f.id}/run`, {}],
    ["/app/radarkayit/add", { firma_id: f.id, kanal: "instagram", link: "https://www.instagram.com/p/XYZ123/" }], [`/app/radarkayit/${k.id}/like`, { begeni: true }]]) {
    const r = await call("POST", p, { body });
    assert.deepEqual([r.status, r.body.error, r.body.trial_ended, r.body.plan], [403, "trial_ended", true, "demo"], p);
  }
  assert.equal((await call("GET", "/app/radar")).status, 200);
  assert.equal((await call("POST", `/app/radarkayit/${k.id}/delete`)).status, 200);
  assert.equal((await call("POST", `/app/radar/${f.id}/delete`)).status, 200);
});

test("şimdi tara: sonuç yazılır, ilk tur yeni sayılmaz; 20 saat içinde 409 erken; kilitliyse 409 calisiyor; hata 1 gün sonra", async t => {
  const { db, call } = setup();
  const f = (await call("POST", "/app/radar/add", { body: { ad: "R", site: `${O}/feed` } })).body.firma;
  t.mock.method(globalThis, "fetch", web({ [`${O}/feed`]: { body: rss(3) } }));
  const t0 = Date.now();
  let r = await call("POST", `/app/radar/${f.id}/run`);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const d = r.body.firma.durum;
  assert.deepEqual([d.son_hata, d.feed_url, d.kaynak, r.body.firma.icerik.length], ["", `${O}/feed`, "rss", 3]);
  assert.ok(d.son_tarama >= t0 && d.sonraki === d.son_tarama + RD_ARALIK && d.tara_ne_zaman === d.son_tarama + RD_ERKEN);
  assert.deepEqual(r.body.firma.icerik.map(i => i.yeni), [true, true, true]); // tarihli: son 7 gün
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM radar_blog WHERE ilk_tur = 1"), 3);
  assert.equal(n(db, "SELECT kilit AS n FROM radar_durum WHERE firma_id = ?", f.id), 0);
  r = await call("POST", `/app/radar/${f.id}/run`);
  assert.deepEqual([r.status, r.body.error, r.body.neden, r.body.ne_zaman], [409, "erken", "erken", d.son_tarama + RD_ERKEN]);
  db.prepare("UPDATE radar_durum SET son_tarama = ?, kilit = ? WHERE firma_id = ?").run(Date.now() - RD_ERKEN - 1000, Date.now() + 60000, f.id);
  r = await call("POST", `/app/radar/${f.id}/run`);
  assert.deepEqual([r.status, r.body.error], [409, "calisiyor"]);
  db.prepare("UPDATE radar_durum SET kilit = 0, hata_say = 0 WHERE firma_id = ?").run(f.id);
  globalThis.fetch.mock.mockImplementation(web({}));
  r = await call("POST", `/app/radar/${f.id}/run`);
  assert.equal(r.status, 200);
  const d2 = r.body.firma.durum;
  assert.deepEqual([d2.son_hata, d2.feed_url, d2.sonraki - d2.son_tarama, r.body.firma.icerik.length], ["http_404", `${O}/feed`, RD_GUN, 3]);
});

test("ikinci tur: tarihsiz yeni içerik ilk_gorulme ile yeni; 60 öğe 50'ye budanır; düzenlemede kaynak değişirse içerik silinir", async t => {
  const { db, call } = setup();
  const f = (await call("POST", "/app/radar/add", { body: { ad: "R", site: `${O}/sitemap.xml` } })).body.firma;
  t.mock.method(globalThis, "fetch", web({ [`${O}/sitemap.xml`]: { body: urlset([[`${O}/blog/a`, ""], [`${O}/blog/b`, ""], [`${O}/blog/c`, ""]]), ct: "application/xml" } }));
  assert.equal((await call("POST", `/app/radar/${f.id}/run`)).status, 200);
  db.prepare("UPDATE radar_durum SET son_tarama = ? WHERE firma_id = ?").run(Date.now() - RD_ERKEN - 1, f.id);
  globalThis.fetch.mock.mockImplementation(web({ [`${O}/sitemap.xml`]: { body: urlset([[`${O}/blog/a`, ""], [`${O}/blog/b`, ""], [`${O}/blog/c`, ""], [`${O}/blog/d`, ""]]), ct: "application/xml" } }));
  let r = await call("POST", `/app/radar/${f.id}/run`);
  assert.deepEqual(r.body.firma.icerik.filter(i => i.yeni).map(i => i.link), [`${O}/blog/d`]);
  assert.equal(r.body.firma.yeni7, 1);
  let l = await call("GET", "/app/radar?ozet=1");
  assert.deepEqual(l.body.ozet, { firma: 1, rakip: 1, yeni7: 1, firmalar: [{ id: f.takip_id, ad: "R", rakip: 1, yeni7: 1, son_tarama: r.body.firma.durum.son_tarama, son_hata: "", li_hata: "" }] });
  // RSS'e geç: kaynak değişti → eski içerik silinir, durum sıfırlanır (son_tarama kalır)
  r = await call("POST", `/app/radar/${f.id}/edit`, { body: { ad: "R2", site: `${O}/feed` } });
  assert.deepEqual([r.status, r.body.firma.ad, r.body.firma.icerik.length, r.body.firma.durum.kaynak], [200, "R2", 0, ""]);
  assert.ok(r.body.firma.durum.son_tarama > 0);
  db.prepare("UPDATE radar_durum SET son_tarama = ? WHERE firma_id = ?").run(Date.now() - RD_ERKEN - 1, f.id);
  globalThis.fetch.mock.mockImplementation(web({ [`${O}/feed`]: { body: rss(60) } }));
  r = await call("POST", `/app/radar/${f.id}/run`);
  assert.equal(r.body.firma.icerik.length, RD_TUT);
  db.prepare("UPDATE radar_durum SET son_tarama = ? WHERE firma_id = ?").run(Date.now() - RD_ERKEN - 1, f.id);
  globalThis.fetch.mock.mockImplementation(web({ [`${O}/feed`]: { body: rss(10, { bas: 0 }).replace(/yazi-(\d+)/g, "yeni-$1") } }));
  r = await call("POST", `/app/radar/${f.id}/run`);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM radar_blog WHERE firma_id = ?", f.id), RD_TUT);
  assert.equal(r.body.firma.icerik[0].link, `${O}/blog/yeni-0`);
  // aynı kaynakla düzenleme içeriği korur
  r = await call("POST", `/app/radar/${f.id}/edit`, { body: { ad: "R3", site: `${O}/feed`, ig: "rakip" } });
  assert.deepEqual([r.body.firma.icerik.length, r.body.firma.ig], [RD_TUT, "https://www.instagram.com/rakip/"]);
  l = await call("GET", "/app/radar");
  assert.equal(l.body.takipler[0].rakipler[0].icerik.length, RD_TUT);
});

test("elle kayıt: doğrulama, 201, beğeni, 50'ye budama (beğenilen ve yeni kalır), silme; firma silme hepsini siler", async () => {
  const { db, call } = setup();
  const f = (await call("POST", "/app/radar/add", { body: FIRMA })).body.firma;
  const bad = [
    [{ kanal: "x", link: "https://www.instagram.com/p/ABC123/" }, "kanal"], [{ kanal: "instagram", link: "" }, "link"],
    [{ kanal: "instagram", link: "https://www.instagram.com/rakip/" }, "link"], [{ kanal: "linkedin", link: "https://www.instagram.com/p/ABC123/" }, "link"],
    [{ kanal: "instagram", link: "http://www.instagram.com/p/ABC123/" }, "link"], [{ kanal: "instagram", link: "https://www.instagram.com/p/ABC123/", metin: 5 }, "metin"],
    [{ kanal: "instagram", link: "https://www.instagram.com/p/ABC123/", metin: "x".repeat(2001) }, "metin"],
    [{ kanal: "instagram", link: "https://www.instagram.com/p/ABC123/", tarih: "2026-02-30" }, "tarih"],
    [{ kanal: "instagram", link: "https://www.instagram.com/p/ABC123/", tarih: "2099-01-01" }, "tarih"],
  ];
  for (const [b, alan] of bad) {
    const r = await call("POST", "/app/radarkayit/add", { body: { firma_id: f.id, ...b } });
    assert.deepEqual([r.status, r.body.error, r.body.alan], [400, "alan", alan], JSON.stringify(b));
  }
  assert.deepEqual((await call("POST", "/app/radarkayit/add", { body: { firma_id: "abc", kanal: "instagram" } })).body.alan, "firma_id");
  let r = await call("POST", "/app/radarkayit/add", { body: { firma_id: String(f.id), kanal: "linkedin", link: "https://www.linkedin.com/posts/rakip_baslik-activity-123?utm=x", metin: "  not  ", tarih: "2026-12-01" } });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const k = r.body.kayit;
  assert.deepEqual([k.firma_id, k.kanal, k.link, k.metin, k.tarih, k.begeni], [f.id, "linkedin", "https://www.linkedin.com/posts/rakip_baslik-activity-123", "not", "2026-12-01", false]);
  r = await call("POST", `/app/radarkayit/${k.id}/like`, { body: { begeni: true } });
  assert.deepEqual(r.body, { ok: true, id: k.id, begeni: true });
  assert.equal((await call("POST", `/app/radarkayit/${k.id}/like`, { token: tok("M"), body: { begeni: false } })).status, 404);
  for (let i = 0; i < 55; i++) {
    const x = await call("POST", "/app/radarkayit/add", { body: { firma_id: f.id, kanal: "instagram", link: `https://www.instagram.com/p/POST${i}abc/` } });
    assert.equal(x.status, 201);
  }
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM radar_kayit WHERE firma_id = ?", f.id), RD_TUT);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM radar_kayit WHERE id = ?", k.id), 1); // beğenilen en eski kalır
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM radar_kayit WHERE link LIKE '%POST54abc%'"), 1);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM radar_kayit WHERE link LIKE '%POST0abc%'"), 0);
  const l = await call("GET", "/app/radar");
  assert.equal(l.body.takipler[0].rakipler[0].kayitlar.length, RD_TUT);
  // rrux2: "yeni" = yayın tarihi son 7 gün → 2026-12-01 tarihli beğenilen kayıt yeni sayılmaz, bugünkü 49 kayıt yeni
  assert.equal(l.body.takipler[0].rakipler[0].yeni7, RD_TUT - 1);
  assert.equal(l.body.takipler[0].yeni7, RD_TUT - 1);
  assert.equal((await call("POST", `/app/radarkayit/${k.id}/delete`, { token: tok("M") })).status, 404);
  assert.deepEqual((await call("POST", `/app/radarkayit/${k.id}/delete`)).body, { ok: true, id: k.id });
  db.prepare("INSERT INTO radar_blog (firma_id, link, ilk_gorulme) VALUES (?, 'https://x.com/blog/a', 1)").run(f.id);
  r = await call("POST", `/app/radar/${f.id}/delete`);
  assert.deepEqual([r.status, r.body.id, r.body.limits.used], [200, f.id, 0]);
  for (const tb of ["radar_takip", "radar_firma", "radar_durum", "radar_blog", "radar_kayit"]) assert.equal(n(db, `SELECT COUNT(*) AS n FROM ${tb}`), 0, tb);
});

test("tablo yoksa 503 not_ready; hesap silme radar satırlarını siler (başkasınınkine dokunmaz)", async () => {
  const s0 = setup(freshDb({ radar: false }));
  for (const [m, p] of [["GET", "/app/radar"], ["GET", "/app/radar?ozet=1"], ["POST", "/app/radar/add"], ["POST", "/app/radar/1/run"], ["POST", "/app/radarkayit/1/like"]]) {
    const r = await s0.call(m, p, { body: m === "GET" ? undefined : FIRMA });
    assert.deepEqual([r.status, r.body.error], [503, "not_ready"], p);
  }
  assert.equal((await radarTick(s0.env, YASAK, { sub: 40, d1: 40 })).tarandi, 0);
  const { db, call } = setup();
  const f = (await call("POST", "/app/radar/add", { body: FIRMA })).body.firma;
  await call("POST", "/app/radarkayit/add", { body: { firma_id: f.id, kanal: "instagram", link: "https://www.instagram.com/p/ABC123/" } });
  db.prepare("INSERT INTO radar_blog (firma_id, link, ilk_gorulme) VALUES (?, 'https://x.com/blog/a', 1)").run(f.id);
  await call("POST", "/app/radar/add", { token: tok("M"), body: FIRMA });
  const salt = Buffer.alloc(16, 3), pw = "parola-12345";
  db.prepare("UPDATE users SET pass = ? WHERE id = 1").run(`pbkdf2$10000$${b64u(salt)}$${b64u(pbkdf2Sync(pw, salt, 10000, 32, "sha256"))}`);
  const r = await call("POST", "/app/account/delete", { body: { password: pw } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM radar_firma WHERE user_id = 1"), 0);
  for (const tb of ["radar_blog", "radar_kayit"]) assert.equal(n(db, `SELECT COUNT(*) AS n FROM ${tb}`), 0, tb);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM radar_durum"), 1);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM radar_firma WHERE user_id = 2"), 1);
  assert.deepEqual([n(db, "SELECT COUNT(*) AS n FROM radar_takip WHERE user_id = 1"), n(db, "SELECT COUNT(*) AS n FROM radar_takip WHERE user_id = 2")], [0, 1]);
});

// ---- saatlik cron ----
test("radarTick: bütçe yetmezse taramaz; saatte en çok 3 firma, firma başına ≤8 istek; uygun olmayanlar 1 gün ertelenir", async () => {
  const db = freshDb(), env = { DB: d1(db) };
  db.exec("UPDATE users SET plan = 'pro'");
  const ekle = (uid, web, i) => {
    const tk = Number(db.prepare("INSERT INTO radar_takip (user_id, site, firma, created_at) VALUES (?, ?, ?, 1)").run(uid, SMC, `T${i}`).lastInsertRowid);
    const id = Number(db.prepare("INSERT INTO radar_firma (user_id, site, takip_id, ad, web, created_at) VALUES (?, ?, ?, ?, ?, 1)").run(uid, SMC, tk, `F${i}`, web).lastInsertRowid);
    db.prepare("INSERT INTO radar_durum (firma_id) VALUES (?)").run(id);
    return id;
  };
  const a = [1, 2, 3, 4].map(i => ekle(1, `https://r${i}.example.com/`, i));
  assert.deepEqual(await radarTick(env, YASAK, { sub: 7, d1: 50 }), { sub: 0, d1: 0, bayt: 0, tarandi: 0, atlandi: 0, hata: 0, gecikme: 0, onar: 0 });
  assert.deepEqual(await radarTick(env, YASAK, { sub: 40, d1: 4 }), { sub: 0, d1: 0, bayt: 0, tarandi: 0, atlandi: 0, hata: 0, gecikme: 0, onar: 0 });
  const log = [], sayac = new Map();
  const fx = async (u, init) => { const h = new URL(u).host; sayac.set(h, (sayac.get(h) || 0) + 1); return web({ "https://r1.example.com/": { body: rss(2) } }, log)(u, init); };
  const logs = [];
  const t0 = Date.now();
  let o = await radarTick(env, fx, { sub: 40, d1: 30, log: x => logs.push(x) });
  assert.deepEqual([o.tarandi, o.hata, o.atlandi], [1, 2, 0]);
  assert.equal(o.sub, log.length);
  assert.ok(o.sub <= 3 * RD_ALT && o.d1 <= 30, JSON.stringify(o));
  for (const v of sayac.values()) assert.ok(v <= RD_ALT);
  assert.equal(logs.length, 1);
  const d = db.prepare("SELECT firma_id, sonraki, son_tarama, hata_say, son_hata, kilit FROM radar_durum ORDER BY firma_id").all();
  assert.ok(d[0].sonraki >= t0 + RD_ARALIK && d[0].hata_say === 0 && d[0].kilit === 0);
  assert.ok(d[1].sonraki >= t0 + RD_GUN && d[1].sonraki < t0 + 2 * RD_GUN && d[1].hata_say === 1 && d[1].son_hata === "http_404");
  assert.equal(d[3].son_tarama, 0); // 4. firma sırada bekler
  // 3. hata üst üste → 7 gün
  db.prepare("UPDATE radar_durum SET sonraki = 0, hata_say = 2 WHERE firma_id = ?").run(a[1]);
  db.prepare("UPDATE radar_durum SET sonraki = ? WHERE firma_id IN (?, ?, ?)").run(Date.now() + RD_GUN, a[0], a[2], a[3]);
  o = await radarTick(env, web({}), { sub: 40, d1: 30, log: () => {} });
  assert.deepEqual([o.tarandi, o.hata], [0, 1]);
  const h = db.prepare("SELECT hata_say, sonraki, son_tarama FROM radar_durum WHERE firma_id = ?").get(a[1]);
  assert.deepEqual([h.hata_say, h.sonraki - h.son_tarama], [3, RD_ARALIK]);
  // plan düştü (basic: 1 firma) + deneme bitmiş demo + kapatılmış hesap → atlanır, 1 gün ertelenir
  db.exec("UPDATE radar_durum SET sonraki = 0, kilit = 0");
  db.exec("UPDATE users SET plan = 'basic' WHERE id = 1");
  const m = ekle(2, "https://m.example.com/", 9);
  db.exec("UPDATE users SET plan = 'demo', created_at = datetime('now', '-30 days') WHERE id = 2");
  const t1 = Date.now();
  o = await radarTick(env, web({}), { sub: 0 + 8, d1: 30, log: () => {} });
  assert.equal(o.atlandi, 4);
  for (const id of [a[1], a[2], a[3], m]) assert.ok(db.prepare("SELECT sonraki FROM radar_durum WHERE firma_id = ?").get(id).sonraki >= t1 + RD_GUN);
  db.exec("UPDATE users SET plan = 'pro', created_at = datetime('now'), disabled_at = datetime('now') WHERE id = 2");
  db.exec("UPDATE radar_durum SET sonraki = 0");
  o = await radarTick(env, web({}), { sub: 8, d1: 30, log: () => {} });
  assert.ok(o.atlandi >= 1);
  assert.ok(db.prepare("SELECT sonraki FROM radar_durum WHERE firma_id = ?").get(m).sonraki > Date.now());
  // kilitli firma seçilmez
  db.exec("UPDATE radar_durum SET sonraki = 0, kilit = " + (Date.now() + 60000));
  o = await radarTick(env, YASAK, { sub: 40, d1: 30, log: () => {} });
  assert.deepEqual([o.tarandi, o.hata, o.atlandi, o.d1], [0, 0, 0, 1]);
});

test("radarTick: saatlik toplam okunan bayt RD_TICK_BAYT ile sınırlı (CPU); kalan < RD_TICK_MIN ise yeni firma başlamaz", async () => {
  const db = freshDb(), env = { DB: d1(db) };
  db.exec("UPDATE users SET plan = 'pro'");
  for (const i of [1, 2, 3]) {
    const id = Number(db.prepare("INSERT INTO radar_firma (user_id, site, ad, web, created_at) VALUES (1, ?, ?, ?, 1)").run(SMC, `F${i}`, `https://r${i}.example.com/`).lastInsertRowid);
    db.prepare("INSERT INTO radar_durum (firma_id) VALUES (?)").run(id);
  }
  const dolu = HTML("", "x".repeat(RD_MAX)), log = [], m = {};
  for (const i of [1, 2, 3]) for (const p of ["/", "/feed", "/rss.xml", "/blog/feed", "/sitemap.xml", "/blog", "/feed.xml", "/atom.xml", "/index.xml"]) m[`https://r${i}.example.com${p}`] = { body: dolu, ct: "text/html" };
  const o = await radarTick(env, web(m, log), { sub: 40, d1: 30, log: () => {} });
  assert.ok(o.bayt <= RD_TICK_BAYT && o.bayt > 0, JSON.stringify(o));
  assert.ok(RD_TICK_BAYT - RD_BAYT < RD_TICK_MIN); // ilk firma RD_BAYT okur → kalan bütçe yeni firmaya yetmez
  assert.equal(o.tarandi + o.hata, 1);
  assert.ok(log.length * RD_MAX >= o.bayt && log.length <= Math.ceil(RD_TICK_BAYT / RD_MAX) + 1, String(log.length));
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM radar_durum WHERE son_tarama = 0").get().n, 3 - (o.tarandi + o.hata));
});

// ---- Faz 14: firma takibi (radar_takip) + 1–6 rakip ----
const RK = (i, x = {}) => ({ ad: `Rakip ${i}`, web: `https://r${i}.example.com/`, ...x });
const takipEkle = (call, rakipler, x = {}) => call("POST", "/app/radartakip/add", { body: { firma: "Müşteri A", rakipler }, ...x });

test("takip ekle: 1–6 rakip (0 ve 7 → 400), alan hataları rakip sırasıyla; rakip başına durum; basic'te 6 rakipli 1 takip", async () => {
  const { db, call } = setup();
  db.exec("UPDATE users SET plan = 'basic' WHERE id = 1");
  const bad = [
    [{ firma: "", rakipler: [RK(1)] }, { error: "alan", alan: "firma" }], [{ firma: "x".repeat(81), rakipler: [RK(1)] }, { error: "alan", alan: "firma" }],
    [{ firma: "F", rakipler: [] }, { error: "alan", alan: "rakipler", max: 6 }], [{ firma: "F" }, { error: "alan", alan: "rakipler", max: 6 }],
    [{ firma: "F", rakipler: [1, 2, 3, 4, 5, 6, 7].map(i => RK(i)) }, { error: "alan", alan: "rakipler", max: 6 }],
    [{ firma: "F", rakipler: [RK(1), { ad: "" , web: "x.com" }] }, { error: "alan", alan: "ad", rakip: 1 }],
    [{ firma: "F", rakipler: [RK(1), RK(2, { web: "http://10.0.0.1/" })] }, { error: "url", alan: "web", rakip: 1 }],
    [{ firma: "F", rakipler: [RK(1, { feed: "ftp://x.com/feed" })] }, { error: "url", alan: "feed", rakip: 0 }],
    [{ firma: "F", rakipler: [{ ad: "Boş" }] }, { error: "alan", alan: "kaynak", rakip: 0 }],
    [{ firma: "F", rakipler: ["x"] }, { error: "alan", alan: "rakip", rakip: 0 }],
  ];
  for (const [body, beklenen] of bad) {
    const r = await call("POST", "/app/radartakip/add", { body });
    assert.deepEqual([r.status, r.body], [400, { ok: false, ...beklenen }], JSON.stringify(body));
  }
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM radar_takip"), 0);
  const alti = [RK(1), RK(2, { web: "r2.example.com/blog/feed" }), { ad: "  Yalnız\tIG ", ig: "@yalniz" }, RK(4, { feed: "https://r4.example.com/rss.xml" }), RK(5, { li: "linkedin.com/company/r5" }), RK(6)];
  const r = await takipEkle(call, alti);
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const t = r.body.takip;
  assert.deepEqual([t.firma, t.sira, t.kapsam_disi, t.yeni7, t.rakipler.length], ["Müşteri A", 1, false, 0, 6]);
  assert.deepEqual(r.body.limit, { max: 1, used: 1 });
  assert.deepEqual(r.body.limits, { max: 1, used: 1, plan: "basic", plan_required: "pro" });
  assert.deepEqual(t.rakipler.map(x => [x.ad, x.web, x.feed, x.ig, x.li, x.otomatik, x.takip_id]), [
    ["Rakip 1", "https://r1.example.com/", "", "", "", true, t.id],
    ["Rakip 2", "https://r2.example.com/", "https://r2.example.com/blog/feed", "", "", true, t.id],
    ["Yalnız IG", "", "", "https://www.instagram.com/yalniz/", "", false, t.id],
    ["Rakip 4", "https://r4.example.com/", "https://r4.example.com/rss.xml", "", "", true, t.id],
    ["Rakip 5", "https://r5.example.com/", "", "", "https://www.linkedin.com/company/r5/", true, t.id],
    ["Rakip 6", "https://r6.example.com/", "", "", "", true, t.id],
  ]);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM radar_durum d JOIN radar_firma f ON f.id = d.firma_id WHERE f.takip_id = ? AND d.sonraki = 0", t.id), 6);
  // basic: 2. takip 403 (rakip sayısı plana bağlı değil)
  let x = await takipEkle(call, [RK(7)]);
  assert.deepEqual([x.status, x.body], [403, { ok: false, error: "plan", neden: "plan", limit: 1, used: 1, plan_required: "pro" }]);
  x = await call("POST", "/app/radar/add", { body: FIRMA });
  assert.deepEqual([x.status, x.body.error], [403, "plan"]);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM radar_firma"), 6);
  // pro: 5 takip, 6. 403 (plan_required null)
  for (let i = 0; i < 5; i++) assert.equal((await takipEkle(call, [RK(i), RK(i + 10)], { token: tok("M") })).status, 201);
  x = await takipEkle(call, [RK(1)], { token: tok("M") });
  assert.deepEqual([x.status, x.body.limit, x.body.used, x.body.plan_required], [403, 5, 5, null]);
  const l = await call("GET", "/app/radar", { token: tok("M") });
  assert.deepEqual([l.body.limit, l.body.takipler.map(y => y.sira), l.body.takipler.every(y => y.rakipler.length === 2)], [{ max: 5, used: 5 }, [1, 2, 3, 4, 5], true]);
  const o = await call("GET", "/app/radar?ozet=1", { token: tok("M") });
  assert.deepEqual([o.body.ozet.firma, o.body.ozet.rakip, o.body.ozet.firmalar.map(y => y.rakip), o.body.limits.used], [5, 10, [2, 2, 2, 2, 2], 5]);
  // deneme bitmiş demo: takip ekle/düzenle 403, silme açık
  db.exec("UPDATE users SET plan = 'demo', created_at = datetime('now', '-30 days') WHERE id = 1");
  for (const [p, body] of [["/app/radartakip/add", { firma: "F", rakipler: [RK(1)] }], [`/app/radartakip/${t.id}/edit`, { firma: "F", rakipler: [RK(1)] }]]) {
    const y = await call("POST", p, { body });
    assert.deepEqual([y.status, y.body.error, y.body.trial_ended], [403, "trial_ended", true], p);
  }
  x = await call("POST", `/app/radartakip/${t.id}/delete`);
  assert.deepEqual([x.status, x.body.id, x.body.limit.used], [200, t.id, 0]);
});

test("takip düzenle: id'li güncellenir (kaynak değişirse içerik/durum sıfırlanır), id'siz eklenir, eksik silinir; yabancı id 404; sahiplik", async () => {
  const { db, call } = setup();
  const t = (await takipEkle(call, [RK(1), RK(2), { ad: "IG", ig: "@ig" }])).body.takip;
  const [a, b, c] = t.rakipler.map(x => x.id);
  const t2 = (await takipEkle(call, [RK(9)])).body.takip, yabanci = t2.rakipler[0].id;
  const mT = (await takipEkle(call, [RK(8)], { token: tok("M") })).body.takip, mR = mT.rakipler[0].id;
  for (const id of [a, b, c]) db.prepare("INSERT INTO radar_blog (firma_id, link, ilk_gorulme) VALUES (?, ?, 1)").run(id, `https://x.com/blog/${id}`);
  db.prepare("UPDATE radar_durum SET son_hata = 'http_404', hata_say = 2, kaynak = 'rss', son_tarama = 5 WHERE firma_id IN (?, ?)").run(a, b);
  const k = (await call("POST", "/app/radarkayit/add", { body: { firma_id: c, kanal: "instagram", link: "https://www.instagram.com/p/ABC123/" } })).body.kayit;
  const once = db.prepare("SELECT COUNT(*) AS n FROM radar_firma").get().n;
  // yabancı rakip id (başka takip / başka kullanıcı / yok) → 404, hiçbir şey değişmez
  for (const id of [yabanci, mR, 999999]) {
    const r = await call("POST", `/app/radartakip/${t.id}/edit`, { body: { firma: "Yeni", rakipler: [{ id, ...RK(1) }] } });
    assert.deepEqual([r.status, r.body.error, r.body.yok], [404, "not_found", "rakip"], String(id));
  }
  // başka kullanıcının takibi → 404 (düzenle/sil)
  for (const p of [`/app/radartakip/${mT.id}/edit`, `/app/radartakip/${mT.id}/delete`, "/app/radartakip/0/delete", "/app/radartakip/abc/delete"]) {
    const r = await call("POST", p, { body: { firma: "X", rakipler: [RK(1)] } });
    assert.equal(r.status, 404, p);
  }
  let r = await call("POST", `/app/radartakip/${t.id}/edit`, { body: { firma: "X", rakipler: [{ id: a, ...RK(1) }, { id: String(a), ...RK(2) }] } });
  assert.deepEqual([r.status, r.body.alan, r.body.rakip], [400, "id", 1]);
  r = await call("POST", `/app/radartakip/${t.id}/edit`, { body: { firma: "X", rakipler: [1, 2, 3, 4, 5, 6, 7].map(i => RK(i)) } });
  assert.deepEqual([r.status, r.body.alan], [400, "rakipler"]);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM radar_firma").get().n, once);
  assert.equal(db.prepare("SELECT firma FROM radar_takip WHERE id = ?").get(t.id).firma, "Müşteri A");
  // a aynı kaynak (ad değişir, içerik kalır), b kaynak değişir (içerik silinir, durum sıfırlanır, son_tarama kalır), c silinir, d eklenir
  r = await call("POST", `/app/radartakip/${t.id}/edit`, { body: { firma: "Müşteri B", rakipler: [{ id: a, ...RK(1, { ad: "Bir", ig: "bir" }) }, { id: b, ...RK(22) }, RK(4)] } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const y = r.body.takip;
  assert.deepEqual([y.id, y.firma, y.rakipler.map(x => x.ad)], [t.id, "Müşteri B", ["Bir", "Rakip 22", "Rakip 4"]]);
  const [ya, yb, yd] = y.rakipler;
  assert.deepEqual([ya.id, ya.icerik.length, ya.ig, ya.durum.son_hata], [a, 1, "https://www.instagram.com/bir/", "http_404"]);
  assert.deepEqual([yb.id, yb.web, yb.icerik.length, yb.durum.son_hata, yb.durum.kaynak, yb.durum.son_tarama], [b, "https://r22.example.com/", 0, "", "", 5]);
  assert.ok(yd.id > c && yd.durum.sonraki === 0);
  assert.equal(n(db, "SELECT hata_say AS n FROM radar_durum WHERE firma_id = ?", b), 0);
  for (const tb of ["radar_blog", "radar_durum", "radar_kayit"]) assert.equal(n(db, `SELECT COUNT(*) AS n FROM ${tb} WHERE firma_id = ?`, c), 0, tb);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM radar_kayit WHERE id = ?", k.id), 0);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM radar_firma WHERE id = ?", c), 0);
  // öbür takip ve öbür kullanıcı dokunulmadı
  assert.deepEqual([n(db, "SELECT COUNT(*) AS n FROM radar_firma WHERE takip_id = ?", t2.id), n(db, "SELECT COUNT(*) AS n FROM radar_firma WHERE user_id = 2")], [1, 1]);
  // 6'ya kadar ekleme (3 mevcut + 3 yeni)
  r = await call("POST", `/app/radartakip/${t.id}/edit`, { body: { firma: "Müşteri B", rakipler: [...y.rakipler.map(x => ({ id: x.id, ad: x.ad, web: x.web })), RK(5), RK(6), RK(7)] } });
  assert.deepEqual([r.status, r.body.takip.rakipler.length], [200, 6]);
});

test("takip sil: takip + rakipler + içerik/elle kayıt/durum tek batch; öbür takip ve kullanıcı kalır; eski uç son rakipte takibi siler", async () => {
  const { db, call } = setup();
  const t = (await takipEkle(call, [RK(1), RK(2)])).body.takip, t2 = (await takipEkle(call, [RK(3)])).body.takip;
  await takipEkle(call, [RK(4)], { token: tok("M") });
  for (const x of t.rakipler) {
    db.prepare("INSERT INTO radar_blog (firma_id, link, ilk_gorulme) VALUES (?, 'https://x.com/blog/a', 1)").run(x.id);
    await call("POST", "/app/radarkayit/add", { body: { firma_id: x.id, kanal: "instagram", link: "https://www.instagram.com/p/ABC123/" } });
  }
  assert.equal((await call("POST", `/app/radartakip/${t.id}/delete`, { token: tok("M") })).status, 404);
  const r = await call("POST", `/app/radartakip/${t.id}/delete`);
  assert.deepEqual([r.status, r.body.id, r.body.limit, r.body.limits.used], [200, t.id, { max: 5, used: 1 }, 1]);
  for (const tb of ["radar_blog", "radar_durum", "radar_kayit"]) assert.equal(n(db, `SELECT COUNT(*) AS n FROM ${tb} WHERE firma_id IN (?, ?)`, ...t.rakipler.map(x => x.id)), 0, tb);
  assert.deepEqual([n(db, "SELECT COUNT(*) AS n FROM radar_takip"), n(db, "SELECT COUNT(*) AS n FROM radar_firma"), n(db, "SELECT COUNT(*) AS n FROM radar_durum")], [2, 2, 2]);
  assert.equal((await call("POST", `/app/radartakip/${t.id}/delete`)).status, 404);
  // eski uçlar: radar/add tek rakipli takip (firma = ad); radar/:id/delete son rakipte takibi de siler, değilse takip kalır
  const e = await call("POST", "/app/radar/add", { body: FIRMA });
  assert.equal(e.status, 201);
  assert.deepEqual([e.body.firma.takip_id > t2.id, e.body.limits.used, db.prepare("SELECT firma FROM radar_takip WHERE id = ?").get(e.body.firma.takip_id).firma], [true, 2, "Rakip A.Ş."]);
  let x = await call("POST", `/app/radar/${e.body.firma.id}/delete`);
  assert.deepEqual([x.status, x.body.takip_id, x.body.limits.used], [200, e.body.firma.takip_id, 1]);
  const t3 = (await takipEkle(call, [RK(5), RK(6)])).body.takip;
  x = await call("POST", `/app/radar/${t3.rakipler[0].id}/delete`);
  assert.deepEqual([x.status, x.body.limits.used], [200, 2]);
  const l = await call("GET", "/app/radar");
  assert.deepEqual(l.body.takipler.map(y => [y.id, y.rakipler.length]), [[t2.id, 1], [t3.id, 1]]);
  // eski uç düzenle: tek rakip, takip adı değişmez
  x = await call("POST", `/app/radar/${t3.rakipler[1].id}/edit`, { body: { ad: "Yeni ad", web: "r6.example.com" } });
  assert.deepEqual([x.status, x.body.firma.ad, x.body.firma.takip_id], [200, "Yeni ad", t3.id]);
  assert.equal(db.prepare("SELECT firma FROM radar_takip WHERE id = ?").get(t3.id).firma, "Müşteri A");
});

test("tara: plan sırası TAKİP sırası (aynı takibin tüm rakipleri taranır, sonraki takip 403); site/RSS'siz rakip 409 kaynak_yok; kapsam_disi", async t => {
  const { db, call } = setup();
  const t1 = (await takipEkle(call, [{ ad: "R", web: `${O}/feed` }, { ad: "R2", feed: `${O}/feed` }, { ad: "IG", ig: "@ig" }])).body.takip;
  const t2 = (await takipEkle(call, [RK(2)])).body.takip;
  db.exec("UPDATE users SET plan = 'basic' WHERE id = 1");
  t.mock.method(globalThis, "fetch", web({ [`${O}/feed`]: { body: rss(2) } }));
  for (const x of t1.rakipler.slice(0, 2)) {
    const r = await call("POST", `/app/radar/${x.id}/run`);
    assert.deepEqual([r.status, r.body.firma.icerik.length, r.body.firma.takip_id], [200, 2, t1.id], JSON.stringify(r.body));
  }
  let r = await call("POST", `/app/radar/${t1.rakipler[2].id}/run`);
  assert.deepEqual([r.status, r.body.error, r.body.neden], [409, "kaynak_yok", "kaynak_yok"]);
  r = await call("POST", `/app/radar/${t2.rakipler[0].id}/run`);
  assert.deepEqual([r.status, r.body.error, r.body.limit, r.body.used], [403, "plan", 1, 2]);
  const l = await call("GET", "/app/radar");
  assert.deepEqual(l.body.takipler.map(y => [y.id, y.sira, y.kapsam_disi]), [[t1.id, 1, false], [t2.id, 2, true]]);
  assert.deepEqual([l.body.limit, l.body.takipler[0].yeni7, l.body.yeni7], [{ max: 1, used: 2 }, 4, 4]);
  // önce eklenen takip silinince sonraki kapsam içine girer
  assert.equal((await call("POST", `/app/radartakip/${t1.id}/delete`)).status, 200);
  r = await call("POST", `/app/radar/${t2.rakipler[0].id}/run`);
  assert.notEqual(r.status, 403);
});

test("radarTick: takip sırasıyla atlar (6 rakipli 1. takip taranır, 2. takip ertelenir); site/RSS'siz rakip seçilmez; takip_id NULL onarılır", async () => {
  const { db, env, call } = setup();
  db.exec("UPDATE users SET plan = 'basic' WHERE id = 1");
  const t1 = (await takipEkle(call, [RK(1), RK(2), { ad: "IG", ig: "@ig" }])).body.takip;
  db.exec("UPDATE users SET plan = 'pro' WHERE id = 1");
  const t2 = (await takipEkle(call, [RK(3)])).body.takip;
  db.exec("UPDATE users SET plan = 'basic' WHERE id = 1");
  const yetim = Number(db.prepare("INSERT INTO radar_firma (user_id, site, ad, web, created_at) VALUES (2, ?, 'Yetim', 'https://y.example.com/', 1)").run(SMC).lastInsertRowid);
  db.prepare("INSERT INTO radar_durum (firma_id) VALUES (?)").run(yetim);
  const log = [];
  const t0 = Date.now();
  const o = await radarTick(env, web({}, log), { sub: 40, d1: 30, log: () => {} });
  assert.deepEqual([o.tarandi + o.hata, o.atlandi], [3, 1], JSON.stringify(o));
  const d = id => ({ ...db.prepare("SELECT son_tarama, sonraki FROM radar_durum WHERE firma_id = ?").get(id) });
  for (const x of t1.rakipler.slice(0, 2)) assert.ok(d(x.id).son_tarama >= t0, String(x.id));
  assert.deepEqual(d(t1.rakipler[2].id), { son_tarama: 0, sonraki: 0 }); // IG-only: cron'a girmez
  assert.ok(d(t2.rakipler[0].id).son_tarama === 0 && d(t2.rakipler[0].id).sonraki >= t0 + RD_GUN);
  assert.ok(d(yetim).son_tarama >= t0); // takip_id NULL: sıra = takip sayısı + 1 (M'nin 0 takibi → 1), taranır
  // cron yetimi kendi adıyla YENİ takibe bağlar (açık id yok: firma id'si takip id'si olmaz)
  assert.equal(o.onar, 1);
  const tk = db.prepare("SELECT takip_id FROM radar_firma WHERE id = ?").get(yetim).takip_id;
  assert.ok(tk > t2.id && tk !== yetim, String(tk));
  const l = await call("GET", "/app/radar", { token: tok("M") });
  assert.deepEqual(l.body.takipler.map(y => [y.id, y.firma, y.rakipler.map(z => [z.id, z.takip_id])]), [[tk, "Yetim", [[yetim, tk]]]]);
});

test("0030 göçü: 0029 verisinde id'ler korunur, takip_id = id, sonraki takip id'si eskilerden büyük; uçlar eski veriyle çalışır", async () => {
  const db = freshDb({ radar: false });
  db.exec(RADAR);
  const ekle = (uid, ad, web) => Number(db.prepare("INSERT INTO radar_firma (user_id, site, ad, web, feed, ig, li, created_at) VALUES (?, ?, ?, ?, '', '', '', 7)").run(uid, SMC, ad, web).lastInsertRowid);
  const ids = [ekle(1, "Eski 1", "https://e1.example.com/"), ekle(2, "Eski M", "https://em.example.com/"), ekle(1, "Eski 2", "https://e2.example.com/")];
  db.exec("DELETE FROM radar_firma WHERE id = " + ids[1]); // boşluklu id dizisi
  ids.splice(1, 1);
  for (const id of ids) {
    db.prepare("INSERT INTO radar_durum (firma_id, son_tarama, sonraki) VALUES (?, 5, 9)").run(id);
    db.prepare("INSERT INTO radar_blog (firma_id, link, ilk_gorulme) VALUES (?, ?, 1)").run(id, `https://x.com/${id}`);
  }
  db.exec(TAKIP);
  assert.deepEqual(db.prepare("SELECT id, user_id, site, firma, created_at FROM radar_takip ORDER BY id").all().map(r => ({ ...r })),
    [{ id: ids[0], user_id: 1, site: SMC, firma: "Eski 1", created_at: 7 }, { id: ids[1], user_id: 1, site: SMC, firma: "Eski 2", created_at: 7 }]);
  assert.deepEqual(db.prepare("SELECT id, takip_id FROM radar_firma ORDER BY id").all().map(r => [r.id, r.takip_id]), ids.map(i => [i, i]));
  assert.deepEqual([n(db, "SELECT COUNT(*) AS n FROM radar_blog"), n(db, "SELECT COUNT(*) AS n FROM radar_durum WHERE son_tarama = 5")], [2, 2]);
  db.exec(TAKIP.replace(/^ALTER TABLE.*$/m, "")); // tekrar çalışırsa (ALTER hariç) çift satır yok
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM radar_takip"), 2);
  db.exec(SOSYAL); // RR2: eski blog satırları kanal 'blog' olur
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM radar_blog WHERE kanal = 'blog'"), 2);
  const { call } = setup(db);
  const l = await call("GET", "/app/radar");
  assert.deepEqual([l.body.limit, l.body.takipler.map(t => [t.id, t.firma, t.sira, t.rakipler[0].id, t.rakipler[0].icerik.length])], [{ max: 5, used: 2 }, [[ids[0], "Eski 1", 1, ids[0], 1], [ids[1], "Eski 2", 2, ids[1], 1]]]);
  const r = await takipEkle(call, [RK(1)]);
  assert.ok(r.body.takip.id > Math.max(...ids) && r.body.takip.rakipler[0].id > Math.max(...ids), JSON.stringify(r.body.takip));
});

test("liste yükü: 5 takip × 6 rakip × (RD_TUT+ içerik, elle kayıt) tek istekte sınırlı satır döner", async () => {
  const { db, call } = setup();
  for (let i = 0; i < 5; i++) await takipEkle(call, [1, 2, 3, 4, 5, 6].map(j => RK(i * 10 + j)));
  const ins = db.prepare("INSERT INTO radar_blog (firma_id, link, baslik, tarih, ilk_gorulme) VALUES (?, ?, 'B', '2026-12-01', ?)");
  const insK = db.prepare("INSERT INTO radar_kayit (firma_id, user_id, kanal, link, tarih, created_at) VALUES (?, 1, 'instagram', ?, '2026-12-01', ?)");
  const ids = db.prepare("SELECT id FROM radar_firma").all().map(r => r.id);
  db.exec("BEGIN");
  for (const id of ids) for (let k = 0; k < RD_TUT + 20; k++) { ins.run(id, `https://x.com/${id}/${k}`, Date.now() - k * 1000); insK.run(id, `https://www.instagram.com/p/K${id}x${k}/`, Date.now() - k); }
  db.exec("COMMIT");
  // duvar saati (istek süresi); bütçe aşılırsa en çok 3 yeniden ölçüm (test-sure.mjs)
  let r;
  const { ms } = await butce(async () => ({ ms: await blok(async () => { r = await call("GET", "/app/radar"); }, "duvar") }), { turlar: 1, kosul: s => s.ms < 1500 });
  assert.equal(r.status, 200);
  const rk = r.body.takipler.flatMap(t => t.rakipler);
  assert.deepEqual([r.body.takipler.length, rk.length, rk.every(x => x.icerik.length === RD_TUT && x.kayitlar.length === RD_TUT)], [5, 30, true]);
  assert.ok(ms < 1500, `${ms} ms`);
  if (process.env.RADAR_MS) console.log("liste ms", ms.toFixed(1), "bayt", JSON.stringify(r.body).length);
});

test("takip ekle tek batch: rakip adımı düşerse takip de geri alınır (rakipsiz takip kalmaz); geçici ad sızmaz", async () => {
  const { db, env, call } = setup();
  const asil = env.DB.batch;
  env.DB.batch = async list => { const x = list.map(st => st.raw()); if (x.some(q => /INSERT INTO radar_firma/.test(q.sql))) list = [...list, { raw: () => ({ sql: "INSERT INTO yok_tablo VALUES (1)", args: [] }) }]; return asil(list); };
  const r = await takipEkle(call, [RK(1), RK(2)]);
  assert.equal(r.status, 503); // DB hatası (tablo yok kalıbı) → takip satırı da yok
  env.DB.batch = asil;
  assert.deepEqual([n(db, "SELECT COUNT(*) AS n FROM radar_takip"), n(db, "SELECT COUNT(*) AS n FROM radar_firma"), n(db, "SELECT COUNT(*) AS n FROM radar_durum")], [0, 0, 0]);
  const ok = await takipEkle(call, [RK(1), RK(2)]);
  assert.equal(ok.status, 201);
  assert.deepEqual([ok.body.takip.firma, ok.body.takip.rakipler.length], ["Müşteri A", 2]);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM radar_takip WHERE firma LIKE '%' || char(1) || '%'"), 0);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM radar_durum"), 2);
});

test("yetim rakip (eski kod, takip_id NULL): id'si başka takiple çakışsa da karışmaz; plan sayımına girer; liste onarır", async () => {
  const { db, call } = setup();
  db.exec("UPDATE users SET plan = 'basic' WHERE id = 1");
  db.exec("DELETE FROM sqlite_sequence"); // takip ve rakip id'leri aynı sayıdan başlasın
  const t1 = (await takipEkle(call, [RK(1)])).body.takip; // takip 1, rakip 1
  // eski kod (Faz 13) deploy penceresinde: takip_id'siz rakip (id 2) — 2 numaralı takip henüz yok
  const yetim = Number(db.prepare("INSERT INTO radar_firma (user_id, site, ad, web, created_at) VALUES (1, ?, 'Eski Yetim', 'https://y.example.com/', 3)").run(SMC).lastInsertRowid);
  db.prepare("INSERT INTO radar_durum (firma_id) VALUES (?)").run(yetim);
  // basic (1 takip): yetim de takip sayılır → yeni takip 403 plan (used 2)
  let r = await takipEkle(call, [RK(3)]);
  assert.deepEqual([r.status, r.body.error, r.body.used], [403, "plan", 2]);
  // pro: yeni takip (id 2 = yetimin id'si); batch önce yetimi onarır → yetim kendi YENİ takibinde, yeni takibe karışmaz
  db.exec("UPDATE users SET plan = 'pro' WHERE id = 1");
  r = await takipEkle(call, [RK(4)], { body: { firma: "Yeni", rakipler: [RK(4)] } });
  assert.equal(r.status, 201);
  const tk = db.prepare("SELECT takip_id FROM radar_firma WHERE id = ?").get(yetim).takip_id;
  assert.ok(tk && tk !== t1.id && tk !== r.body.takip.id, String(tk));
  assert.deepEqual([r.body.takip.firma, r.body.takip.rakipler.map(x => x.ad)], ["Yeni", ["Rakip 4"]]);
  assert.equal(db.prepare("SELECT firma FROM radar_takip WHERE id = ?").get(tk).firma, "Eski Yetim");
  // liste de onarır: yeniden yetim yapılan satır (id 2 = "Yeni" takibinin id'si) "Yeni"ye karışmaz
  db.exec("DELETE FROM radar_takip WHERE id = " + tk);
  db.exec(`UPDATE radar_firma SET takip_id = NULL WHERE id = ${yetim}`);
  db.exec("UPDATE users SET plan = 'basic' WHERE id = 1");
  r = await call("GET", "/app/radar");
  assert.deepEqual(r.body.limit, { max: 1, used: 3 });
  assert.deepEqual(r.body.takipler.map(t => [t.firma, t.sira, t.rakipler.map(x => x.ad)]),
    [["Müşteri A", 1, ["Rakip 1"]], ["Yeni", 2, ["Rakip 4"]], ["Eski Yetim", 3, ["Eski Yetim"]]]);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM radar_firma WHERE takip_id IS NULL"), 0);
  // özet (genel bakış) de onarır
  db.exec(`DELETE FROM radar_takip WHERE id = (SELECT takip_id FROM radar_firma WHERE id = ${yetim})`);
  db.exec("UPDATE radar_firma SET takip_id = NULL WHERE id = " + yetim);
  r = await call("GET", "/app/radar?ozet=1");
  assert.deepEqual([r.body.ozet.firma, r.body.ozet.rakip], [3, 3]);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM radar_firma WHERE takip_id IS NULL"), 0);
});

test("takip düzenle: yarışta 6 sınırına takılan yeni rakip eklenmez → eksik; silinmiş takip/rakip/kayıt 404 yok alanı", async () => {
  const db = freshDb();
  // öbür sekme: düzenleme mevcut rakipleri OKUDUKTAN sonra, batch'ten önce takibe 6. rakibi ekler
  let araya = null;
  const prx = new Proxy(db, { get: (o, k) => (k !== "prepare" ? (typeof o[k] === "function" ? o[k].bind(o) : o[k]) : sql => {
    const st = o.prepare(sql);
    if (araya && /^SELECT id, web, feed, li FROM radar_firma WHERE takip_id/.test(sql)) {
      const f = araya; araya = null; const all = st.all.bind(st); st.all = (...x) => { const out = all(...x); f(); return out; };
    }
    return st;
  }) });
  const { call } = setup(prx);
  const t = (await takipEkle(call, [1, 2, 3, 4, 5].map(i => RK(i)))).body.takip;
  const mev = t.rakipler.map(x => ({ id: x.id, ad: x.ad, web: x.web }));
  araya = () => db.prepare("INSERT INTO radar_firma (user_id, site, takip_id, ad, web, created_at) VALUES (1, ?, ?, 'Araya', 'https://araya.example.com/', 1)").run(SMC, t.id);
  let r = await call("POST", `/app/radartakip/${t.id}/edit`, { body: { firma: "Müşteri A", rakipler: [...mev, RK(8)] } });
  assert.deepEqual([r.status, r.body.eksik, r.body.takip.rakipler.length], [200, 1, 6], JSON.stringify(r.body));
  assert.ok(!r.body.takip.rakipler.some(x => x.ad === "Rakip 8") && n(db, `SELECT COUNT(*) AS n FROM radar_firma WHERE takip_id = ${t.id}`) === 6);
  // yarış yoksa eksik alanı yok
  const r6 = r.body.takip.rakipler.map(x => ({ id: x.id, ad: x.ad, web: x.web }));
  r = await call("POST", `/app/radartakip/${t.id}/edit`, { body: { firma: "Müşteri A", rakipler: [...r6.slice(0, 5), RK(9)] } });
  assert.deepEqual([r.status, "eksik" in r.body, r.body.takip.rakipler.length], [200, false, 6]);
  // 404 yok alanı: yalnız radar uçları yazar (istemci bunu "zaten silinmiş" sayar); bilinmeyen uç 404'ünde yok alanı yok
  const y = async u => { const x = await call("POST", u); return [x.status, x.body.yok]; };
  assert.deepEqual([await y("/app/radartakip/999999/delete"), await y("/app/radar/999999/delete"), await y("/app/radarkayit/999999/delete"), await y("/app/radaryok/1/delete")],
    [[404, "takip"], [404, "rakip"], [404, "kayit"], [404, undefined]]);
});

test("radarTick: gecikme = seçilen en eski işin beklemesi (ilk taramada created_at)", async () => {
  const { db, env } = setup();
  const t0 = 10 * RD_GUN;
  const tk = Number(db.prepare("INSERT INTO radar_takip (user_id, site, firma, created_at) VALUES (1, ?, 'T', 1)").run(SMC).lastInsertRowid);
  const id = Number(db.prepare("INSERT INTO radar_firma (user_id, site, takip_id, ad, web, created_at) VALUES (1, ?, ?, 'F', 'https://g.example.com/', ?)").run(SMC, tk, t0 - 5 * 36e5).lastInsertRowid);
  db.prepare("INSERT INTO radar_durum (firma_id) VALUES (?)").run(id);
  const logs = [];
  const o = await radarTick(env, web({}), { sub: 40, d1: 30, now: () => t0, log: x => logs.push(x) });
  assert.equal(o.gecikme, 5 * 36e5);
  assert.match(logs.join("\n"), /gecikme_dk=300/);
});

// ---- RR2 (24.12): LinkedIn şirket sayfası otomatik okuma (RADAR_LI bayrağı; varsayılan kapalı) ----
// Örnek: src/radar-li-ornek.html = gerçek oturumsuz şirket sayfası <head> yapısından kırpıldı, içerik nötr örnek veriyle değişti
// (kişi adları yalnız "alınmamalı" sınaması için uydurma). Gerçek LinkedIn/Instagram'a istek yok (globalThis.fetch = YASAK).
const { rdLiAyikla, rdLiBul, rdLiTara, liSirket, liHedef, liUrlOk, liListe, liAcik, LI_MAX, LI_TUT, LI_METIN, LI_YON } = R;
const LI_ORNEK = read("./radar-li-ornek.html");
const LI = "https://www.linkedin.com/company/rakip-as/";
const LIK = LI.slice(0, -1); // istek adresi (kanonik, sonda "/" yok)
const KISI = /Ayşe|Örnekkişi|ornekkisi|Mehmet|Yorumcu/i;
const liSayfa = (body = LI_ORNEK) => ({ body, ct: "text/html; charset=utf-8" });
// Node Response 200–599 dışını kurmaz; LinkedIn'in 999 yanıtı Workers fetch'inde gelir → sahte yanıt nesnesi
const r999 = () => ({ status: 999, ok: false, headers: new Headers(), body: null });
const liPost = i => `https://www.linkedin.com/posts/rakip-as_gonderi-${i}-activity-75400000000000000${i}0-AbCd`;
const liHead = (n, gun0 = 1) => `<!DOCTYPE html><html><head><title>Rakip | LinkedIn</title><script type="application/ld+json">${JSON.stringify({ "@context": "http://schema.org", "@graph": Array.from({ length: n }, (_, i) => ({
  "@type": "SocialMediaPosting", author: { "@type": "Organization", name: "Rakip" }, datePublished: gun(gun0 + i).toISOString(), text: `Rakip gönderisi ${i + 1}`, url: liPost(i + 1),
})) })}</script></head><body>${"<p>gövde</p>".repeat(50)}</body></html>`;

test("RR2 rdLiAyikla: gerçek yapıdan örnek → yalnız şirket gönderileri; alanlar yalnız link/baslik/tarih; kişi adı yok", () => {
  const l = rdLiAyikla(LI_ORNEK, Date.UTC(2026, 11, 24));
  assert.equal(l.length, 8);
  for (const x of l) {
    assert.deepEqual(Object.keys(x), ["link", "baslik", "tarih"]);
    assert.match(x.link, /^https:\/\/www\.linkedin\.com\/posts\/ornek-yazilim_ornek-gonderi-\d-activity-\d+-abCd$/);
    assert.ok(x.baslik.length <= LI_METIN, String(x.baslik.length));
  }
  assert.deepEqual(l.map(x => x.tarih), ["2026-12-22", "2026-12-20", "2026-12-18", "2026-12-16", "2026-12-14", "2026-12-12", "2026-12-10", "2026-12-08"]);
  assert.equal(l[0].baslik, "Yeni ürün güncellememiz yayında! Raporlama ekranı artık daha hızlı ve dışa aktarma tek tıkla.\n\nAyrıntılar blogda.");
  assert.ok(l[7].baslik.endsWith("…") && l[7].baslik.length <= LI_METIN && !/\s…$/.test(l[7].baslik), "uzun metin kelime sınırında kesilir");
  assert.ok(!KISI.test(JSON.stringify(l)), "kişi yazarlı paylaşım, yorum ve yazar adları saklanmaz");
  assert.ok(!l.some(x => x.baslik.includes("dışı adres") || x.baslik.includes("Gövdedeki")), "LinkedIn dışı adres ve <body> kartı okunmaz");
  // en çok LI_TUT; boş/bozuk girdi; bozuk JSON bloğu atlanır, sonraki okunur; gelecekteki tarih (saat kayması > 1 gün) boş
  assert.equal(rdLiAyikla(liHead(15)).length, LI_TUT);
  for (const v of ["", null, 5, "<html><head></head></html>"]) assert.deepEqual(rdLiAyikla(v), []);
  const bozuk = `<script type="application/ld+json">{bozuk</script>` + liHead(1);
  assert.equal(rdLiAyikla(bozuk).length, 1);
  const ileri = liHead(1).replace(/"datePublished":"[^"]+"/, `"datePublished":"${new Date(Date.now() + 3 * RD_GUN).toISOString()}"`);
  assert.equal(rdLiAyikla(ileri)[0].tarih, "");
  // tek nesne ve dizi biçimi; mainEntityOfPage {@id}; feed/update adresi; sorgu atılır
  const tek = `<script type='application/ld+json'>${JSON.stringify({ "@type": ["SocialMediaPosting"], headline: "Başlık", mainEntityOfPage: { "@id": "https://tr.linkedin.com/feed/update/urn:li:activity:1?trk=x" } })}</script>`;
  assert.deepEqual(rdLiAyikla(tek), [{ link: "https://www.linkedin.com/feed/update/urn:li:activity:1", baslik: "Başlık", tarih: "" }]);
});

test("RR2 rdLiAyikla CPU: 200 KB sayfada ≤3 ms (doğrusal indexOf); 40 blok / 100 KB blok tavanı", async () => {
  const sayfa = LI_ORNEK.replace("</body>", "<p>" + "ü".repeat(95000) + "</p></body>");
  assert.ok(sayfa.length >= 100000 && Buffer.byteLength(sayfa) >= 190000, String(Buffer.byteLength(sayfa)));
  const kotu = ("<script>" + "x".repeat(40) + "</script>").repeat(4000) + `<script type="application/ld+json">${"[".repeat(20000)}</script>`;
  for (let i = 0; i < 3; i++) { rdLiAyikla(sayfa); rdLiAyikla(kotu); }
  // ana iş parçacığı CPU saati; 3 turun en iyisi (kötü girdi çok dize üretir, GC anı tek bloğa denk gelir), bütçe aşılırsa
  // en çok 3 yeniden ölçüm (test-sure.mjs)
  const { ms, kotuMs } = await butce(async () => ({
    ms: await blok(() => { for (let i = 0; i < 20; i++) rdLiAyikla(sayfa); }) / 20,
    kotuMs: await blok(() => { for (let i = 0; i < 5; i++) rdLiAyikla(kotu); }) / 5,
  }), { turlar: 3, kosul: s => s.ms <= 3 && s.kotuMs <= 3 });
  assert.ok(ms <= 3, `rdLiAyikla 200 KB: ${ms.toFixed(3)} ms`);
  assert.ok(kotuMs <= 3, "çok sayıda <script> / derin dizi doğrusal kalır");
  assert.deepEqual(rdLiAyikla(kotu), []);
});

test("RR2 SSRF: yalnız https linkedin.com /company/<ad> (+/posts); kişi/vitrin sayfası, başka alan, port, kimlik red", () => {
  const ok = { "https://www.linkedin.com/company/rakip-as/": LI, "https://tr.linkedin.com/company/rakip-as": LI, "https://linkedin.com/company/r%C3%BCya/": "https://www.linkedin.com/company/r%C3%BCya/" };
  for (const [g, c] of Object.entries(ok)) assert.equal(liSirket(g), c, g);
  for (const g of ["https://www.linkedin.com/in/ayse/", "https://www.linkedin.com/showcase/x/", "http://www.linkedin.com/company/x/", "https://www.linkedin.com:8443/company/x/",
    "https://u:p@www.linkedin.com/company/x/", "https://linkedin.com.evil.example/company/x/", "https://evillinkedin.com/company/x/", "https://www.linkedin.com/company/x/posts/",
    "https://www.linkedin.com/company/a$b/", "https://www.instagram.com/rakip/", "https://127.0.0.1/company/x/", "", null, "linkedin.com/company/x"])
    assert.equal(liSirket(g), "", String(g));
  assert.equal(liUrlOk("https://www.linkedin.com/company/rakip-as/posts/"), true);
  for (const u of ["https://www.linkedin.com/authwall?x=1", "https://www.linkedin.com/feed/", "https://rakip.example.com/company/x/", "https://www.linkedin.com/company/x/about/"])
    assert.equal(liUrlOk(u), false, u);
});

test("RR2 rdLiTara: tek GET; yönlendirme yalnız aynı şirket sayfasında; giriş duvarı/999/429/boş → hata kodu (atılmaz)", async () => {
  let log = [];
  let s = await rdLiTara(LI, { fetch: web({ [LIK]: liSayfa() }, log) });
  assert.deepEqual([s.ok, s.error, s.items.length, log], [true, "", 8, [LIK]]);
  log = [];
  // inceleme #1: yönlendirme zinciri (sonda "/", ülke alt alanı) varsayılan bütçeyle (LI_YON + 1 istek) okunur
  s = await rdLiTara(LI, { fetch: web({ [LIK]: { loc: LI, status: 301 }, [LI]: { loc: "https://tr.linkedin.com/company/rakip-as", status: 302 }, "https://tr.linkedin.com/company/rakip-as": liSayfa() }, log) });
  assert.deepEqual([s.ok, s.items.length, log], [true, 8, [LIK, LI, "https://tr.linkedin.com/company/rakip-as"]]);
  assert.equal(LI_YON, 2);
  log = [];
  assert.equal((await rdLiTara(LI, { fetch: web({ [LIK]: { loc: LI }, [LI]: { loc: LIK + "/posts" }, [LIK + "/posts"]: { loc: LIK } }, log) })).error, "yonlendirme", "LI_YON aşılınca");
  assert.equal(log.length, 3);
  const kod = async (map, B) => (await rdLiTara(LI, { fetch: web(map), ...(B ? { B } : {}) })).error;
  assert.equal(await kod({ [LIK]: { loc: "https://www.linkedin.com/authwall?trk=x" } }), "authwall");
  assert.equal(await kod({ [LIK]: { loc: "https://rakip.example.com/" } }, { n: 2, bitis: Date.now() + 5000 }), "yonlendirme");
  assert.equal(await kod({ [LIK]: { loc: "http://169.254.169.254/" } }, { n: 2, bitis: Date.now() + 5000 }), "yonlendirme");
  assert.equal(await kod({ [LIK]: r999 }), "engel");
  assert.equal(await kod({ [LIK]: { body: "", status: 403, ct: "text/html" } }), "engel");
  assert.equal(await kod({ [LIK]: { body: "", status: 429, ct: "text/html" } }), "oran");
  assert.equal(await kod({ [LIK]: { body: "", status: 500, ct: "text/html" } }), "http_500");
  assert.equal(await kod({ [LIK]: liSayfa(HTML()) }), "bos");
  assert.equal(await kod({ [LIK]: liSayfa("<html><head><title>Sign Up | LinkedIn</title></head></html>") }), "authwall");
  assert.equal(await kod({ [LIK]: { body: "{}", ct: "application/json" } }), "tur");
  assert.equal(await kod({ [LIK]: () => { throw new Error("ağ"); } }), "baglanti");
  assert.equal((await rdLiTara("https://www.linkedin.com/in/ayse/", { fetch: YASAK })).error, "url");
  // bütçe 1 istek (blog bütçesi bitmiş) → yönlendirme adımı atılmaz
  log = [];
  assert.equal((await rdLiTara(LI, { fetch: web({ [LIK]: { loc: LI } }, log), B: { n: 1, bitis: Date.now() + 5000 } })).error, "istek");
  assert.equal(log.length, 1);
});

test("RR2 rdLiTara: </head> görülünce gövde okunmaz; LI_MAX tavanı; okunan bayt bütçeye yazılır", async () => {
  const head = liHead(3), parca = new TextEncoder().encode(head.slice(0, head.indexOf("<body"))), dolgu = new TextEncoder().encode("<p>" + "x".repeat(60000) + "</p>");
  let cekilen = 0;
  const akis = () => new ReadableStream({ pull(c) { cekilen++; if (cekilen === 1) c.enqueue(parca); else if (cekilen < 50) c.enqueue(dolgu); else c.close(); } });
  const B = { n: 1, bitis: Date.now() + 5000 };
  const s = await rdLiTara(LI, { fetch: async () => new Response(akis(), { headers: { "content-type": "text/html" } }), B });
  assert.ok(s.ok && s.items.length === 3 && cekilen <= 2, String(cekilen)); // akış en çok bir parça önden çeker
  assert.equal(B.okunan, parca.byteLength);
  // </head> hiç gelmezse LI_MAX'ta durur
  cekilen = 0;
  const B2 = { n: 1, bitis: Date.now() + 5000 };
  const s2 = await rdLiTara(LI, { fetch: async () => new Response(new ReadableStream({ pull(c) { cekilen++; if (cekilen < 50) c.enqueue(dolgu); else c.close(); } }), { headers: { "content-type": "text/html" } }), B: B2 });
  assert.deepEqual([s2.error, B2.okunan], ["bos", LI_MAX]);
  // inceleme #6: <head>'de gönderi yoksa </head>'de durulmaz; gövdedeki JSON-LD (parça parça gelen akış) da okunur
  const govde = liHead(3), hb = govde.indexOf("</head>"), bas = govde.slice(0, govde.indexOf("<script")), bloklar = govde.slice(govde.indexOf("<script"), hb);
  const sayfa = bas + "</head><body><main>" + "y".repeat(30000) + "</main>" + bloklar + "</body></html>", enc = new TextEncoder().encode(sayfa);
  assert.ok(sayfa.indexOf("SocialMediaPosting") > sayfa.indexOf("</head>"));
  let k = 0;
  const B3 = { n: 1, bitis: Date.now() + 5000 };
  const s3 = await rdLiTara(LI, { fetch: async () => new Response(new ReadableStream({ pull(c) { if (k >= enc.length) return c.close(); c.enqueue(enc.subarray(k, k + 4096)); k += 4096; } }), { headers: { "content-type": "text/html" } }), B: B3 });
  assert.deepEqual([s3.ok, s3.items.length, B3.okunan], [true, 3, enc.length]);
});

test("RR2 rdLiBul: sitedeki ilk linkedin.com/company bağlantısı; benzer alan adı, kişi sayfası, linkedin'in kendi sayfası alınmaz", () => {
  assert.equal(rdLiBul(HTML("", `<a href="https://tr.linkedin.com/company/rakip-as?trk=x">LinkedIn</a>`)), LI);
  assert.equal(rdLiBul(`<a href='//www.linkedin.com/company/linkedin'></a><a href=https://linkedin.com/company/rakip-as/>`), LI);
  for (const h of ["notlinkedin.com/company/x", "https://www.linkedin.com/in/ayse", "linkedin.com/company/", "", null, "x".repeat(1000)]) assert.equal(rdLiBul(h), "", String(h).slice(0, 40));
  // inceleme #8: JSON içinde kaçışlı bağlantı (Next.js/Wix); ilk görülen (düz ya da kaçışlı) alınır
  assert.equal(rdLiBul(`<script>{"sosyal":"https:\\/\\/www.linkedin.com\\/company\\/rakip-as\\/"}</script>`), LI);
  assert.equal(rdLiBul(`"https:\\/\\/linkedin.com\\/company\\/rakip-as" <a href="https://www.linkedin.com/company/baska/">`), LI);
  assert.equal(rdLiBul(`<a href="https://www.linkedin.com/company/rakip-as/"> "notlinkedin.com\\/company\\/x"`), LI);
  assert.equal(rdLiBul(`"notlinkedin.com\\/company\\/x"`), "");
});

test("RR2 bayrak: RADAR_LI yok/''/'0' kapalı, '1' herkes, '6,12' yalnız o kullanıcılar", () => {
  for (const e of [{}, { RADAR_LI: "" }, { RADAR_LI: "0" }, null]) assert.deepEqual(liListe(e), { hepsi: false, ids: [] });
  assert.deepEqual(liListe({ RADAR_LI: " 6, 12,x,-1 " }), { hepsi: false, ids: [6, 12] });
  assert.deepEqual([liAcik({ RADAR_LI: "1" }, 99), liAcik({ RADAR_LI: "6,12" }, 12), liAcik({ RADAR_LI: "6,12" }, 1), liAcik(undefined, 1)], [true, true, false, false]);
});

test("RR2 bayrak kapalı (varsayılan): linkedin.com'a istek yok; LinkedIn'li rakip yalnız blogla taranır; oto.li false", async t => {
  const { db, env, call } = setup();
  const tk = (await takipEkle(call, [{ ad: "R", web: O, li: LI }, { ad: "Yalnız LI", li: LI }])).body.takip;
  const log = [];
  t.mock.method(globalThis, "fetch", web({ [`${O}/`]: { body: rss(2) }, [LIK]: liSayfa() }, log));
  let r = await call("POST", `/app/radar/${tk.rakipler[0].id}/run`);
  assert.deepEqual([r.status, r.body.firma.icerik.map(i => i.kanal), r.body.firma.durum.li_oto, r.body.firma.durum.li_son], [200, ["blog", "blog"], false, 0]);
  r = await call("POST", `/app/radar/${tk.rakipler[1].id}/run`);
  assert.deepEqual([r.status, r.body.error], [409, "kaynak_yok"]);
  const l = await call("GET", "/app/radar");
  assert.deepEqual([l.body.oto, l.body.takipler[0].rakipler.map(x => [x.otomatik, x.durum.li_oto])], [{ li: false, ig: false }, [[true, false], [false, false]]]);
  db.exec("UPDATE radar_durum SET sonraki = 0, kilit = 0, son_tarama = 0");
  await radarTick(env, web({}, log), { sub: 40, d1: 40, log: () => {} });
  assert.ok(!log.some(u => /linkedin\.com/.test(u)), JSON.stringify(log));
  assert.equal(n(db, "SELECT son_tarama AS n FROM radar_durum WHERE firma_id = ?", tk.rakipler[1].id), 0, "yalnız LinkedIn'li rakip cron'a girmez");
});

test("RR2 bayrak açık: Şimdi tara blog + LinkedIn; içerik kartına kanal 'linkedin'; ≤RD_ALT istek; saklanan sütunlarda kişi adı yok", async t => {
  const { db, env, call } = setup();
  env.RADAR_LI = "1";
  const tk = (await takipEkle(call, [{ ad: "R", web: O, li: "tr.linkedin.com/company/rakip-as" }, { ad: "Yalnız LI", li: LI }])).body.takip;
  const log = [], ornek = LI_ORNEK.replaceAll("ornek-yazilim_", "rakip-as_");
  t.mock.method(globalThis, "fetch", web({ [`${O}/`]: { body: rss(2) }, [LIK]: liSayfa(ornek) }, log));
  const t0 = Date.now();
  let r = await call("POST", `/app/radar/${tk.rakipler[0].id}/run`);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const f = r.body.firma, ic = f.icerik;
  assert.deepEqual([f.otomatik, f.durum.li_oto, f.durum.li_hata, f.durum.son_hata], [true, true, "", ""]);
  assert.ok(f.durum.li_son >= t0 && f.durum.sonraki === f.durum.son_tarama + RD_ARALIK);
  assert.deepEqual([ic.filter(i => i.kanal === "blog").length, ic.filter(i => i.kanal === "linkedin").length], [2, 8]);
  const li0 = ic.find(i => i.kanal === "linkedin");
  assert.deepEqual(Object.keys(li0).sort(), ["baslik", "id", "ilk_gorulme", "kanal", "link", "tarih", "yeni"]);
  assert.ok(log.filter(u => /linkedin/.test(u)).length === 1 && log.length <= RD_ALT, JSON.stringify(log));
  // saklanan: radar_blog'un tüm sütunlarında ve radar_durum'da kişi adı yok
  const satir = db.prepare("SELECT * FROM radar_blog WHERE kanal = 'linkedin'").all();
  assert.equal(satir.length, 8);
  assert.ok(!KISI.test(JSON.stringify(satir)) && !KISI.test(JSON.stringify(db.prepare("SELECT * FROM radar_durum").all())));
  // yalnız LinkedIn'li rakip artık taranabilir (409 kaynak_yok değil); blog durumu dokunulmaz
  r = await call("POST", `/app/radar/${tk.rakipler[1].id}/run`);
  assert.deepEqual([r.status, r.body.firma.otomatik, r.body.firma.durum.son_hata, r.body.firma.durum.kaynak, r.body.firma.icerik.length], [200, true, "", "", 8]);
  const l = await call("GET", "/app/radar");
  assert.deepEqual(l.body.oto, { li: true, ig: false });
  // ikinci okuma: aynı gönderiler çift olmaz
  db.exec("UPDATE radar_durum SET son_tarama = 0, kilit = 0");
  await call("POST", `/app/radar/${tk.rakipler[0].id}/run`);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM radar_blog WHERE firma_id = ? AND kanal = 'linkedin'", tk.rakipler[0].id), 8);
});

test("RR2 engel/boş sayfa: LinkedIn hatası taramayı başarısız saymaz (blog kaydedilir, haftalık); li_hata yazılır, bir sonraki başarı temizler", async t => {
  const { db, env, call } = setup();
  env.RADAR_LI = "1";
  const tk = (await takipEkle(call, [{ ad: "R", web: O, li: LI }])).body.takip, id = tk.rakipler[0].id;
  const harita = { [`${O}/`]: { body: rss(3) }, [LIK]: r999 };
  t.mock.method(globalThis, "fetch", web(harita));
  let r = await call("POST", `/app/radar/${id}/run`);
  let d = r.body.firma.durum;
  assert.deepEqual([d.son_hata, d.li_hata, d.sonraki - d.son_tarama, r.body.firma.icerik.length], ["", "engel", RD_ARALIK, 3]);
  for (const [v, k] of [[{ loc: "https://www.linkedin.com/authwall" }, "authwall"], [{ body: "", status: 429, ct: "text/html" }, "oran"], [liSayfa(HTML()), "bos"]]) {
    harita[LIK] = v;
    db.exec("UPDATE radar_durum SET son_tarama = 0, kilit = 0");
    d = (await call("POST", `/app/radar/${id}/run`)).body.firma.durum;
    assert.deepEqual([d.li_hata, d.son_hata, d.sonraki - d.son_tarama], [k, "", RD_ARALIK], JSON.stringify(v).slice(0, 60));
  }
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM radar_blog WHERE kanal = 'blog'"), 3);
  harita[LIK] = liSayfa(liHead(2));
  db.exec("UPDATE radar_durum SET son_tarama = 0, kilit = 0");
  d = (await call("POST", `/app/radar/${id}/run`)).body.firma.durum;
  assert.deepEqual([d.li_hata, d.son_hata], ["", ""]);
});

test("RR2 sitede bulunan LinkedIn adresi: alan boşsa durumda saklanır (rakip alanı değişmez), aynı turda okunur; site değişince silinir", async t => {
  const { db, env, call } = setup();
  const ana = HTML(`<link rel="alternate" type="application/rss+xml" href="/feed">`, `<footer><a href="https://www.linkedin.com/company/rakip-as/">LinkedIn</a></footer>`);
  const harita = { [`${O}/`]: liSayfa(ana), [`${O}/feed`]: { body: rss(2) }, [LIK]: liSayfa(liHead(2)) }, log = [];
  t.mock.method(globalThis, "fetch", web(harita, log));
  const tk = (await takipEkle(call, [{ ad: "R", web: O }])).body.takip, id = tk.rakipler[0].id;
  // bayrak kapalı: adres bulunur ve saklanır ama LinkedIn'e istek yok
  let r = await call("POST", `/app/radar/${id}/run`);
  assert.deepEqual([r.body.firma.li, r.body.firma.durum.li_bul, r.body.firma.durum.li_oto], ["", LI, false]);
  assert.ok(!log.some(u => /linkedin/.test(u)));
  env.RADAR_LI = "1";
  db.exec("UPDATE radar_durum SET son_tarama = 0, kilit = 0");
  r = await call("POST", `/app/radar/${id}/run`);
  assert.deepEqual([r.body.firma.durum.li_oto, r.body.firma.icerik.filter(i => i.kanal === "linkedin").length], [true, 2]);
  // kullanıcı kendi adresini yazınca bulunan adres gösterilmez; LinkedIn satırları ve durumu sıfırlanır
  r = await call("POST", `/app/radartakip/${tk.id}/edit`, { body: { firma: "Müşteri A", rakipler: [{ id, ad: "R", web: O, li: "linkedin.com/company/baska" }] } });
  const f = r.body.takip.rakipler[0];
  assert.deepEqual([f.durum.li_bul, f.durum.li_son, f.icerik.filter(i => i.kanal === "linkedin").length, f.icerik.length], ["", 0, 0, 2]);
  // site değişince blog satırları ve bulunan adres silinir
  r = await call("POST", `/app/radartakip/${tk.id}/edit`, { body: { firma: "Müşteri A", rakipler: [{ id, ad: "R", web: "https://yeni.example.com", li: "" }] } });
  assert.deepEqual([r.body.takip.rakipler[0].icerik.length, n(db, "SELECT COUNT(*) AS n FROM radar_durum WHERE li_bul <> ''")], [0, 0]);
});

test("RR2 kişi/vitrin sayfası girilince (inceleme #2): sitede bulunan başka şirket sayfası okunmaz; Şimdi tara, cron ve durum aynı kural", async t => {
  const KP = "https://www.linkedin.com/in/ayse-ornek/";
  assert.deepEqual([liHedef({ li: KP, li_bul: LI }), liHedef({ li: "", li_bul: LI }), liHedef({ li: LI, li_bul: "https://www.linkedin.com/company/baska/" }), liHedef(null)], ["", LI, LI, ""]);
  const { db, env, call } = setup();
  env.RADAR_LI = "1";
  const ana = HTML(`<link rel="alternate" type="application/rss+xml" href="/feed">`, `<footer><a href="https://www.linkedin.com/company/rakip-as/">LinkedIn</a></footer>`);
  const log = [];
  t.mock.method(globalThis, "fetch", web({ [`${O}/`]: liSayfa(ana), [`${O}/feed`]: { body: rss(2) }, [LIK]: liSayfa(liHead(2)) }, log));
  const tk = (await takipEkle(call, [{ ad: "R", web: O, li: KP }, { ad: "Yalnız kişi", li: KP }])).body.takip;
  let r = await call("POST", `/app/radar/${tk.rakipler[0].id}/run`);
  assert.deepEqual([r.status, r.body.firma.li, r.body.firma.durum.li_oto, r.body.firma.durum.li_bul, r.body.firma.durum.li_son, r.body.firma.icerik.map(i => i.kanal)],
    [200, KP, false, "", 0, ["blog", "blog"]]);
  assert.ok(!log.some(u => /linkedin/.test(u)), JSON.stringify(log));
  r = await call("POST", `/app/radar/${tk.rakipler[1].id}/run`);
  assert.deepEqual([r.status, r.body.error], [409, "kaynak_yok"]);
  // cron: site/RSS'siz kişi sayfalı rakip, durumda li_bul olsa da seçilmez; siteli olanda LinkedIn okunmaz
  db.exec(`UPDATE radar_durum SET sonraki = 0, kilit = 0, son_tarama = 0, li_bul = '${LI}'`);
  db.exec(`INSERT OR IGNORE INTO radar_durum (firma_id, li_bul) VALUES (${tk.rakipler[1].id}, '${LI}')`);
  const o = await radarTick(env, web({ [`${O}/`]: liSayfa(ana), [`${O}/feed`]: { body: rss(2) }, [LIK]: liSayfa(liHead(2)) }, log), { sub: 40, d1: 40, log: () => {} });
  assert.equal(o.tarandi, 1, JSON.stringify(o));
  assert.ok(!log.some(u => /linkedin/.test(u)), JSON.stringify(log));
  assert.equal(n(db, "SELECT son_tarama AS n FROM radar_durum WHERE firma_id = ?", tk.rakipler[1].id), 0);
  const l = await call("GET", "/app/radar");
  assert.deepEqual(l.body.takipler[0].rakipler.map(x => [x.otomatik, x.durum.li_oto, x.durum.li_bul]), [[true, false, ""], [false, false, ""]]);
});

test("RR2 radarTick: bayrak açık kullanıcının LinkedIn'li rakibi (site yoksa da) seçilir; listede olmayan kullanıcınki seçilmez; ≤RD_ALT istek", async () => {
  const { db, env, call } = setup();
  const a = (await takipEkle(call, [{ ad: "LI", li: LI }, { ad: "Web+LI", web: O, li: LI }])).body.takip;
  const m = (await takipEkle(call, [{ ad: "M LI", li: LI }], { token: tok("M") })).body.takip;
  env.RADAR_LI = "1";
  const sayac = new Map(), log = [];
  const fx = async (u, init) => { sayac.set(u, (sayac.get(u) || 0) + 1); return web({ [LIK]: liSayfa(liHead(2)), [`${O}/`]: { body: rss(1) } }, log)(u, init); };
  env.RADAR_LI = "1,0";
  const logs = [];
  let o = await radarTick(env, fx, { sub: 40, d1: 40, log: x => logs.push(x) });
  assert.deepEqual([o.tarandi, o.hata], [2, 0], JSON.stringify(o));
  assert.equal(o.sub, log.length);
  assert.ok(o.sub <= 2 * RD_ALT);
  assert.match(logs[0], / li=2 li_hata=0$/);
  const d = id => db.prepare("SELECT son_tarama, li_son, sonraki FROM radar_durum WHERE firma_id = ?").get(id);
  assert.ok(d(a.rakipler[0].id).li_son > 0 && d(a.rakipler[1].id).li_son > 0);
  assert.equal(d(m.rakipler[0].id).son_tarama, 0, "listede olmayan kullanıcı (2) seçilmez");
  env.RADAR_LI = "1";
  o = await radarTick(env, fx, { sub: 40, d1: 40, log: () => {} });
  assert.equal(o.tarandi, 1);
  assert.ok(d(m.rakipler[0].id).li_son > 0 && d(m.rakipler[0].id).sonraki - d(m.rakipler[0].id).son_tarama === RD_ARALIK);
});

test("RR2 radarTick D1 bütçesi (inceleme #7): LinkedIn'li rakip 5 sorgu ayırır; bütçe yetmezse tarama başlamaz, sayaç aşılmaz", async () => {
  const { env, call } = setup();
  await takipEkle(call, [{ ad: "Web+LI", web: O, li: LI }]);
  env.RADAR_LI = "1";
  const fx = web({ [LIK]: liSayfa(liHead(2)), [`${O}/`]: { body: rss(1) } });
  let o = await radarTick(env, fx, { sub: 40, d1: 5, log: () => {} });
  assert.deepEqual([o.tarandi, o.d1 <= 5], [0, true], JSON.stringify(o));
  o = await radarTick(env, fx, { sub: 40, d1: 6, log: () => {} });
  assert.deepEqual([o.tarandi, o.d1 <= 6], [1, true], JSON.stringify(o));
});
