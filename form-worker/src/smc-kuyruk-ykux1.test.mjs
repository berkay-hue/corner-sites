// node --test src/smc-kuyruk-ykux1.test.mjs — Yayın kuyruğu ykux1: ayrıntıda canlı durum (YOL ykux1, §2-O1/O2/O9; bilinen hata 1).
// 1) gorunenDurum tablosu (O2): işleniyor (IG, TikTok, LinkedIn) → Yayınlanıyor, (attempts>0 ya da ertelenmiş hata) + next_try_at →
//    Yeniden denenecek, saati geldi + hata yok → Sırada, +10 dk → gecikti (noktasız); ton tablosu (O1): planlandi nötr,
//    Sırada/Yayınlanıyor bilgi + nokta, kontrol uyarı.
// 2) Zamanlayıcı kuralları (saf): tazeleGecikme geçişte 20 sn, saat uzaksa saatin 1 dk öncesine tek zamanlayıcı (tavanlı), terminalde
//    ve taslak/onayda dur, 10 dk pencere ve 30 istek tavanı; saatSiniri (istek yok) Planlandı → Sırada ve saati geçti anları;
//    imza state|last_error|updated_at|attempts, anlamlı değişiklik anahtarı görünen durum (+ saati geçti).
// 3) Motor (gerçek tazeleKur/tazelePlan/degisimUygula/sessizTazele/tazeleDonus vm'de, sahte saat): gizli sekmede 0 istek, değişince
//    tek duyuru + yerinde çizim, uğraşıdayken çizim yok + [Göster] uyarısı, hata sessiz (sayfaHata yok), terminalde durur, ≤ 30 istek;
//    pencere dolduktan sonra da saati geçti uyarısı (istek yok), işleme döngüsünde (yalnız updated_at) duyuru yok, uyarıdan sonra
//    Yenile yerinde çizer, uçuştaki okumaya bağlanan Yenile meşgul görünür ve sonucu duyurur.
// 4) Bağlantılar: rozet tek kaynak (liste, takvim, başlık, Bilgiler), Yenile düğmeleri sessizTazele + aria-busy, visibilitychange +
//    pageshow, rota tazeleDur, onay sonrası "birkaç dakika" metni, Sıradaki deneme satırı, CSS ton + azaltılmış hareket, ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const K = oku("assets/studyo-kuyruk.js"), KC = oku("assets/studyo-kuyruk.css");
const SAYFA = { tr: oku("yayin-kuyrugu.html"), en: oku("en/publish-queue.html") };

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  let j = src.indexOf("{", i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue; } if (c === q) q = null; continue; }
    if (c === "/" && src[j + 1] === "/") { const n = src.indexOf("\n", j); j = n < 0 ? src.length : n; continue; }
    if (c === "/" && src[j + 1] === "*") { const n = src.indexOf("*/", j + 2); j = n < 0 ? src.length : n + 1; continue; }
    if (c === "'" || c === '"' || c === "`") { q = c; continue; }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + bas);
}
const F = (...adlar) => adlar.map((a) => kes(K, "function " + a + "(")).join("\n");
const V = (ad) => { const m = new RegExp("var " + ad + " = (\\{[\\s\\S]*?\\}|[^;]*);").exec(K); assert.ok(m, "var " + ad); return m[0]; };
const SABIT = [V("ISLEME_KOD"), V("DURUM_AD"), V("GORUNEN_AD"), V("DURUM_TON"), V("TON_SINIF"), V("TERMINAL"), V("DK_MS"), V("TAZE_MS")].join("\n");
const SAF = F("msAl", "isleniyor", "gorunenDurum", "gecisteMi", "hedefMs", "isImza", "gorunenAnahtar", "heldKod", "heldEngelKod", "tazeleGecikme", "saatSiniri");

function saf(en = false) {
  const c = { EN: en };
  vm.runInNewContext("function L(tr, en) { return EN ? en : tr; }\n" + SABIT + "\n" + SAF + "\nthis.f = { gorunenDurum, gecisteMi, isImza, gorunenAnahtar, tazeleGecikme, saatSiniri, hedefMs, TON_SINIF, TAZE_MS, TAZE_SURE, TAZE_N };", c);
  return c.f;
}
const AN = Date.parse("2026-12-25T12:00:00Z");
const Z = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, "Z");
const dk = (n) => AN + n * 60000;
const is = (ek) => ({ id: 1, platform: "instagram", state: "planlandi", run_at: Z(dk(120)), attempts: 0, next_try_at: null, last_error: null, updated_at: Z(dk(-30)), ...ek });

test("1 gorunenDurum: §2-O2 tablosu (TR + EN)", () => {
  const f = saf(), e = saf(true);
  const g = (ek) => f.gorunenDurum(is(ek), AN);
  assert.equal(g({ last_error: "ig_in_progress", run_at: Z(dk(-3)) }).ad, "Yayınlanıyor");
  assert.equal(g({ last_error: "tt_processing", platform: "tiktok" }).kod, "yayinlaniyor");
  assert.equal(g({ platform: "tiktok", uploaded: true, run_at: Z(dk(-2)) }).kod, "yayinlaniyor", "TikTok yüklendi dalı");
  assert.equal(g({ platform: "tiktok", uploaded: false, run_at: Z(dk(60)) }).kod, "planlandi");
  const y = g({ attempts: 1, last_error: "error", next_try_at: Z(dk(8)), run_at: Z(dk(-15)) });
  assert.deepEqual([y.kod, y.ad, y.ton, y.nokta], ["yeniden", "Yeniden denenecek", "uyari", false]);
  assert.equal(g({ attempts: 2, next_try_at: null, run_at: Z(dk(60)) }).kod, "planlandi", "next_try_at yoksa yeniden denenecek denmez");
  // saati ≤ 5 dk önce geçmiş planlandı → Sırada (Yayınlanıyor denmez)
  const s = g({ run_at: Z(dk(-5)) });
  assert.deepEqual([s.kod, s.ad, s.ton, s.nokta, s.gecikti], ["sirada", "Sırada", "bilgi", true, false]);
  assert.equal(g({ run_at: Z(dk(-10)) }).gecikti, false, "tam 10 dk: henüz uyarı yok");
  assert.equal(g({ run_at: Z(dk(-11)) }).gecikti, true, "10 dk'dan çok geçti + hata yok → uyarı");
  assert.equal(g({ run_at: Z(dk(-30)), last_error: "ig_auth_budget" }).gecikti, false, "hata varsa saati geçti uyarısı yok");
  assert.equal(g({ run_at: Z(dk(-30)), last_error: "ig_auth_budget" }).kod, "planlandi", "hata var, sıradaki deneme yok: Sırada denmez (O2)");
  // sunucu denemeyi saymadan erteledi (attempt:false; attempts 0 + next_try_at): Sırada değil Yeniden denenecek
  for (const k of ["ig_quota", "ig_429", "tt_429", "ig_auth_budget", "token_changed"]) {
    const x = g({ run_at: Z(dk(-5)), last_error: k, next_try_at: Z(dk(40)) });
    assert.deepEqual([x.kod, x.ton, x.nokta, x.gecikti], ["yeniden", "uyari", false, false], k);
  }
  // LinkedIn medya yükleme/işleme (attempt:false) → Yayınlanıyor
  for (const k of ["li_processing", "li_uploading"]) assert.equal(g({ platform: "linkedin", run_at: Z(dk(-3)), last_error: k, next_try_at: Z(dk(1)) }).kod, "yayinlaniyor", k);
  // saati geçmiş iş noktasız (şu an işleniyor izlenimi yok); yeniden denemede etkin saat next_try_at
  assert.equal(g({ run_at: Z(dk(-11)) }).nokta, false);
  assert.equal(g({ attempts: 1, last_error: "error", run_at: Z(dk(-40)), next_try_at: Z(dk(-11)) }).gecikti, true, "sıradaki deneme gecikti");
  assert.equal(g({ attempts: 1, last_error: "error", run_at: Z(dk(-40)), next_try_at: Z(dk(-9)) }).gecikti, false);
  assert.equal(g({ run_at: Z(dk(1)) }).kod, "planlandi");
  for (const [st, ton] of [["taslak", "notr"], ["onay_bekliyor", "uyari"], ["yayinlaniyor", "bilgi"], ["yayinlandi", "ok"], ["kontrol", "uyari"], ["basarisiz", "hata"], ["iptal", "sessiz"]]) {
    const x = f.gorunenDurum(is({ state: st, run_at: Z(dk(-3)) }), AN);
    assert.equal(x.kod, st, st + " görünende değişmez");
    assert.equal(x.ton, ton, st + " tonu");
  }
  assert.equal(f.gorunenDurum(is({ state: "planlandi", run_at: Z(dk(60)) }), AN).ton, "notr", "planlandi nötr (olağan durum)");
  assert.equal(f.gorunenDurum(is({ state: "yayinlaniyor" }), AN).nokta, true);
  assert.equal(f.TON_SINIF.bilgi, "kq-rozet-bilgi");
  assert.ok(!Object.values(f.TON_SINIF).includes("rozet-bilgi"), "çerçeveli rozet-bilgi kuyrukta yok");
  assert.equal(e.gorunenDurum(is({ run_at: Z(dk(-3)) }), AN).ad, "Queued");
  assert.equal(e.gorunenDurum(is({ last_error: "ig_in_progress" }), AN).ad, "Publishing");
  assert.equal(e.gorunenDurum(is({ attempts: 1, next_try_at: Z(dk(8)) }), AN).ad, "Retrying");
  assert.equal(f.gorunenDurum(null, AN).kod, null);
});

test("2 zamanlayıcı kuralı: geçişte 20 sn, uzaksa tek zamanlayıcı, terminal/tavan dur; imza", () => {
  const f = saf();
  const G = (ek, n = 0, bas = 0, an = AN) => f.tazeleGecikme(is(ek), an, n, bas);
  assert.equal(f.TAZE_MS, 20000); assert.equal(f.TAZE_SURE, 600000); assert.equal(f.TAZE_N, 30);
  // geçişte tanımı (YOL): planlandi ve run_at ≤ şimdi+10 dk, yayinlaniyor, işleniyor, TikTok yüklendi
  assert.equal(f.gecisteMi(is({ run_at: Z(dk(10)) }), AN), true);
  assert.equal(f.gecisteMi(is({ run_at: Z(dk(11)) }), AN), false);
  assert.equal(f.gecisteMi(is({ state: "yayinlaniyor" }), AN), true);
  assert.equal(f.gecisteMi(is({ last_error: "ig_in_progress", run_at: Z(dk(60)) }), AN), true);
  assert.equal(f.gecisteMi(is({ platform: "tiktok", uploaded: true, run_at: Z(dk(60)) }), AN), true);
  for (const st of ["yayinlandi", "basarisiz", "kontrol", "iptal", "taslak", "onay_bekliyor"]) assert.equal(f.gecisteMi(is({ state: st, run_at: Z(dk(-1)) }), AN), false, st);
  // terminal + taslak/onay: dur
  for (const st of ["yayinlandi", "basarisiz", "kontrol", "iptal", "taslak", "onay_bekliyor"]) assert.equal(G({ state: st, run_at: Z(dk(-1)) }), -1, st);
  assert.equal(G({ state: "yayinlaniyor" }), 20000);
  assert.equal(G({ last_error: "ig_in_progress", run_at: Z(dk(-3)) }), 20000);
  assert.equal(G({ run_at: Z(dk(-3)) }), 20000, "Sırada: 20 sn");
  assert.equal(G({ run_at: Z(dk(1)) }), 20000, "saat ≤ 1 dk: 20 sn");
  // uzak saat: saatin 1 dk öncesine tek zamanlayıcı, istek yok
  assert.equal(G({ run_at: Z(dk(30)) }), 29 * 60000);
  assert.equal(G({ run_at: Z(dk(8)) }), 7 * 60000);
  assert.equal(G({ run_at: Z(dk(60 * 24 * 90)) }), 2147483647, "setTimeout tavanı (24,8 gün) aşılmaz");
  // yeniden denemede etkin saat next_try_at
  assert.equal(f.hedefMs(is({ run_at: Z(dk(-15)), next_try_at: Z(dk(8)) })), dk(8));
  assert.equal(G({ run_at: Z(dk(-15)), attempts: 1, next_try_at: Z(dk(8)) }), 7 * 60000);
  assert.equal(G({ run_at: Z(dk(-15)), attempts: 1, next_try_at: Z(dk(-1)) }), 20000);
  assert.equal(G({ run_at: null }), -1, "tarihsiz planlandi beklenmez");
  // tavanlar: 30 istek, pencere 10 dk
  assert.equal(G({ state: "yayinlaniyor" }, 29), 20000);
  assert.equal(G({ state: "yayinlaniyor" }, 30), -1);
  assert.equal(G({ state: "yayinlaniyor" }, 5, AN - 599999), 20000);
  assert.equal(G({ state: "yayinlaniyor" }, 5, AN - 600000), -1, "10 dk pencere doldu");
  assert.equal(G({ run_at: Z(dk(30)) }, 30), -1, "30 istekten sonra uzak zamanlayıcı da kurulmaz");
  // imza ve görünen anahtar
  assert.equal(f.isImza(is({ attempts: 2, last_error: "error" })), "planlandi|error|" + Z(dk(-30)) + "|2");
  assert.equal(f.isImza(is({})), f.isImza(is({ body: "başka metin", remote_id: "x" })), "imza yalnız 4 alan");
  assert.notEqual(f.isImza(is({})), f.isImza(is({ updated_at: Z(dk(-1)) })));
  assert.equal(f.gorunenAnahtar(is({ run_at: Z(dk(-20)) }), AN), "sirada!");
  assert.equal(f.gorunenAnahtar(is({ run_at: Z(dk(-3)) }), AN), "sirada");
  assert.equal(f.gorunenAnahtar(is({ last_error: "ig_in_progress", run_at: Z(dk(-3)) }), AN), "yayinlaniyor");
  for (const le of ["ig_in_progress", null]) assert.equal(f.gorunenAnahtar(is({ state: "yayinlaniyor", last_error: le }), AN), "yayinlaniyor",
    "cron'un işleme döngüsü (planlandi ↔ yayinlaniyor) anahtarı değiştirmez");
  assert.equal(f.gorunenAnahtar(is({ attempts: 1, last_error: "error", next_try_at: Z(dk(8)) }), AN), f.gorunenAnahtar(is({ attempts: 2, last_error: "ig_429", next_try_at: Z(dk(9)) }), AN),
    "yalnız hata kodu değişti: anlamlı değil");
  // saatSiniri: istek atmadan görünenin saatle değişeceği an
  const S2 = (ek, an = AN) => f.saatSiniri(is(ek), an);
  assert.equal(S2({ run_at: Z(dk(30)) }), 30 * 60000, "Planlandı → Sırada saatin kendisinde");
  assert.equal(S2({ run_at: Z(dk(-3)) }), 7 * 60000 + 1000, "Sırada → saati geçti (+10 dk + 1 sn)");
  assert.equal(S2({ run_at: Z(dk(-11)) }), -1, "zaten gecikti");
  assert.equal(S2({ attempts: 1, last_error: "error", run_at: Z(dk(-40)), next_try_at: Z(dk(5)) }), 15 * 60000 + 1000, "yeniden: next_try_at + 10 dk");
  assert.equal(S2({ last_error: "ig_in_progress", run_at: Z(dk(-3)) }), -1, "işlenirken saat sınırı yok");
  assert.equal(S2({ last_error: "ig_auth_budget", run_at: Z(dk(5)) }), -1, "hatalı planlandı Sırada'ya geçmez");
  for (const st of ["yayinlaniyor", "yayinlandi", "kontrol", "taslak"]) assert.equal(S2({ state: st, run_at: Z(dk(-3)) }), -1, st);
});

/* ---- 3) motor: gerçek fonksiyonlar, sahte saat + sahte kök ---- */
const MOTOR = F("icerikImza", "tazeleDur", "gorunurMu", "tazeleKur", "tazelePlan", "degisimUygula", "sessizTazele", "tazeleDonus", "tazeleUyut", "degisimMetni", "heldDuyuru", "degisimDuyurusu", "guncelMetni");
function motor({ gizli = false, uğraş = false } = {}) {
  let ugr = uğraş;
  let saat = AN, sira = 1;
  const zam = new Map();
  const kayit = { istek: 0, duyuru: [], cizim: 0, uyari: [], sayfaHata: 0, yanit: null };
  const ctx = {
    EN: false, ORNEK: false, tur: 1,
    document: { get visibilityState() { return ctx.__gizli ? "hidden" : "visible"; } }, __gizli: gizli,
    setTimeout: (fn, ms) => { const id = sira++; zam.set(id, { fn, t: saat + ms }); return id; },
    clearTimeout: (id) => { zam.delete(id); },
    simdi: () => saat,
    api: (m, yol) => {
      kayit.istek++; assert.equal(m, "GET"); assert.match(yol, /^\/publish\/jobs\/\d+$/);
      const y = kayit.yanit;
      return { then: (cb) => { const v = () => cb(typeof y === "function" ? y() : y); if (kayit.ertele) kayit.ertelenen = v; else v(); } };
    },
    ugrasiyor: () => ugr,
    yerindeCiz: (j, ev) => { kayit.cizim++; ctx.tazeleKur(j, ev); },
    degisimUyari: (m) => kayit.uyari.push(m),
    duyur: (m) => kayit.duyuru.push(m),
    sayfaHata: () => { kayit.sayfaHata++; },
    hataMetni: (k) => "hata:" + k, hataKodu: (r) => (r && r.data && r.data.error) || "server",
  };
  vm.runInNewContext("function L(tr, en) { return EN ? en : tr; }\n" + SABIT + "\n" + SAF + "\nvar TAZE_SURE = 10 * DK_MS, TAZE_N = 30, ZAMAN_TAVAN = 2147483647; var TAZE = null;\n" + MOTOR +
    "\nthis.tazeleKur = tazeleKur; this.sessizTazele = sessizTazele; this.tazeleDonus = tazeleDonus; this.tazeleUyut = tazeleUyut; this.tazeleDur = tazeleDur; this.durum = () => TAZE;", ctx);
  // saati ilerlet: süresi gelen zamanlayıcılar sırayla çalışır
  const ilerle = (ms) => {
    const son = saat + ms;
    for (;;) {
      let en = null;
      for (const [id, z] of zam) if (z.t <= son && (!en || z.t < en[1].t)) en = [id, z];
      if (!en) break;
      zam.delete(en[0]); saat = en[1].t; en[1].fn();
    }
    saat = son;
  };
  return { ctx, kayit, ilerle, zam, setGizli: (v) => { ctx.__gizli = v; }, setUgras: (v) => { ugr = v; } };
}
const yanit = (j) => ({ status: 200, data: { ok: true, job: j, events: [] } });

test("3a motor: geçişte 20 sn'de bir okur; değişince yerinde çizim + tek duyuru; terminalde durur", () => {
  const m = motor();
  const j = is({ id: 31, run_at: Z(dk(-3)) });
  m.kayit.yanit = yanit(j);
  m.ctx.tazeleKur(j, []);
  m.ilerle(19999); assert.equal(m.kayit.istek, 0);
  m.ilerle(1); assert.equal(m.kayit.istek, 1);
  m.ilerle(20000); assert.equal(m.kayit.istek, 2);
  assert.equal(m.kayit.cizim, 0, "imza aynı: DOM'a dokunulmaz");
  assert.equal(m.kayit.duyuru.length, 0);
  m.kayit.yanit = yanit({ ...j, state: "yayinlandi", updated_at: Z(dk(0)), remote_id: "1" });
  m.ilerle(20000);
  assert.equal(m.kayit.istek, 3);
  assert.equal(m.kayit.cizim, 1, "yerinde çizildi");
  assert.deepEqual(m.kayit.duyuru, ["Durum değişti: Yayınlandı."], "tek duyuru");
  m.ilerle(10 * 60000); assert.equal(m.kayit.istek, 3, "terminal: istek durdu");
  assert.equal(m.zam.size, 0);
});

test("3b motor: gizli sekmede 0 istek; görünür olunca tek okuma; gizlenince zamanlayıcı uyur", () => {
  const m = motor({ gizli: true });
  const j = is({ id: 31, run_at: Z(dk(-3)) });
  m.kayit.yanit = yanit(j);
  m.ctx.tazeleKur(j, []);
  m.ilerle(5 * 60000); assert.equal(m.kayit.istek, 0, "gizli: 0 istek");
  m.setGizli(false); m.ctx.tazeleDonus(); assert.equal(m.kayit.istek, 1, "dönüşte okuma");
  m.ilerle(20000); assert.equal(m.kayit.istek, 2);
  m.setGizli(true); m.ctx.tazeleUyut(); m.ilerle(5 * 60000); assert.equal(m.kayit.istek, 2, "uyudu");
  // terminal işte dönüş okuması yok; 5 sn içinde ikinci dönüş okuması yok
  m.setGizli(false); m.ctx.tazeleDonus(); assert.equal(m.kayit.istek, 3);
  m.ctx.tazeleDonus(); assert.equal(m.kayit.istek, 3, "5 sn içinde tekrar okunmaz");
  const t = motor();
  const y = is({ id: 6, state: "yayinlandi" }); t.kayit.yanit = yanit(y); t.ctx.tazeleKur(y, []);
  t.ctx.tazeleDonus(); t.ilerle(60000); assert.equal(t.kayit.istek, 0, "terminal: dönüşte de okuma yok");
});

test("3c motor: uğraşırken yeniden çizim yok, [Göster] uyarısı + tek duyuru; kontrol ayrı duyurulur", () => {
  const m = motor({ uğraş: true });
  const j = is({ id: 22, state: "yayinlaniyor", platform: "linkedin" });
  m.kayit.yanit = yanit(j); m.ctx.tazeleKur(j, []);
  m.kayit.yanit = yanit({ ...j, state: "kontrol", last_error: "lease_expired", updated_at: Z(dk(0)) });
  m.ilerle(20000);
  assert.equal(m.kayit.cizim, 0, "uğraşıyor: çizim yok");
  assert.deepEqual(m.kayit.uyari, ["Durum değişti: Kontrol et."]);
  assert.deepEqual(m.kayit.duyuru, ["Sonuç belirsiz, kontrol et."], "kontrol duyurusu (D-2.2)");
  assert.equal(m.ctx.durum().j.state, "kontrol", "[Göster] son veriyi çizer");
  m.ilerle(5 * 60000); assert.equal(m.kayit.istek, 1, "kontrol terminal: durdu");
});

test("3d motor: hata sessiz (sayfaHata yok), sonraki tura kalır; Yenile (zorla) sayılmaz ve sonucu duyurur", () => {
  const m = motor();
  const j = is({ id: 21, last_error: "ig_in_progress", run_at: Z(dk(-3)) });
  m.ctx.tazeleKur(j, []);
  m.kayit.yanit = { status: 0, data: { ok: false, error: "network" } };
  m.ilerle(20000); m.ilerle(20000);
  assert.equal(m.kayit.istek, 2); assert.equal(m.kayit.sayfaHata, 0); assert.equal(m.kayit.duyuru.length, 0, "otomatik hata duyurulmaz");
  const b = { a: {}, setAttribute(k, v) { this.a[k] = v; }, removeAttribute(k) { delete this.a[k]; } };
  let mesgul = null;
  m.kayit.yanit = () => { mesgul = b.a["aria-busy"]; return yanit(j); };
  m.ctx.sessizTazele(true, b);
  assert.equal(mesgul, "true", "istek sürerken aria-busy");
  assert.equal(b.a["aria-busy"], undefined, "yanıtta kalkar");
  assert.deepEqual(m.kayit.duyuru, ["Durum güncel: Yayınlanıyor."]);
  assert.equal(m.ctx.durum().n, 2, "Yenile otomatik sayaca girmez");
  m.kayit.yanit = { status: 500, data: { ok: false, error: "server" } };
  m.ctx.sessizTazele(true, b);
  assert.deepEqual(m.kayit.duyuru.slice(-1), ["hata:server"], "Yenile hatası duyurulur, sayfa bozulmaz");
  assert.equal(m.kayit.sayfaHata, 0);
});

test("3e motor: tavan — ayrıntı başına ≤ 30 otomatik istek, 10 dk pencere; uzak saatte istek yok", () => {
  const m = motor();
  const j = is({ id: 21, last_error: "ig_in_progress", run_at: Z(dk(-3)) });
  m.kayit.yanit = yanit(j); m.ctx.tazeleKur(j, []);
  m.ilerle(60 * 60000);
  assert.equal(m.kayit.istek, 30, "10 dk / 20 sn = 30, sonra durur");
  m.ctx.tazeleDonus(); assert.equal(m.kayit.istek, 30, "30'dan sonra dönüş okuması da yok");
  // saat 30 dk sonra: 29 dk istek yok, sonra 20 sn aralık
  const u = motor();
  const p = is({ id: 20, run_at: Z(dk(30)) });
  u.kayit.yanit = yanit(p); u.ctx.tazeleKur(p, []);
  u.ilerle(29 * 60000 - 1); assert.equal(u.kayit.istek, 0, "saat uzak: 0 istek");
  u.ilerle(1); assert.equal(u.kayit.istek, 1, "saatin 1 dk öncesinde ilk okuma");
  u.ilerle(60000 - 1); assert.equal(u.kayit.cizim, 0);
  // saat gelince (Planlandı → Sırada) imza aynı ama görünen değişti: istek atmadan, duyurusuz yerinde çizim
  u.ilerle(1);
  assert.equal(u.kayit.istek, 3, "saat sınırı yerel zamanlayıcıyla, istek değil");
  assert.equal(u.kayit.cizim, 1, "Planlandı → Sırada yerinde çizildi");
  assert.equal(u.kayit.duyuru.length, 0, "Planlandı → Sırada duyurulmaz");
  // sayfa değişince temizlenir
  u.ctx.tazeleDur(); u.ilerle(10 * 60000); assert.equal(u.kayit.istek, 3); assert.equal(u.zam.size, 0);
});

test("3f motor: pencere ve tavan dolduktan sonra da saati geçti uyarısı açık sayfada çıkar (istek yok, tek duyuru)", () => {
  const m = motor();
  const j = is({ id: 40, run_at: Z(dk(2)) });
  m.kayit.yanit = yanit(j); m.ctx.tazeleKur(j, []);
  m.ilerle(11 * 60000);
  const istek = m.kayit.istek;
  assert.ok(istek > 0 && istek <= 30);
  assert.equal(m.kayit.duyuru.length, 0, "saat geldi (Planlandı → Sırada): duyuru yok");
  const once = m.kayit.cizim;
  m.ilerle(60000 + 1000); // run_at + 10 dk + 1 sn
  assert.equal(m.kayit.istek, istek, "uyarı için istek atılmaz");
  assert.equal(m.kayit.cizim, once + 1, "saati geçti: yerinde çizim");
  assert.deepEqual(m.kayit.duyuru, ["Saati geçti ama henüz yayınlanmadı."], "tek duyuru");
  assert.equal(m.ctx.durum().cizili, "sirada!");
  m.ilerle(60 * 60000);
  assert.equal(m.kayit.duyuru.length, 1, "ikinci kez duyurulmaz"); assert.equal(m.zam.size, 0, "sonra zamanlayıcı kalmaz");
  // uğraşırken: çizim yok, [Göster] uyarısı saati geçti metniyle
  const u = motor({ uğraş: true });
  const p = is({ id: 41, run_at: Z(dk(-9)) });
  u.kayit.yanit = yanit(p); u.ctx.tazeleKur(p, []);
  u.ilerle(2 * 60000);
  assert.equal(u.kayit.cizim, 0);
  assert.deepEqual(u.kayit.uyari, ["Saati geçti ama henüz yayınlanmadı."]);
  assert.deepEqual(u.kayit.duyuru, ["Saati geçti ama henüz yayınlanmadı."]);
});

test("3g motor: işleme döngüsünde yalnız updated_at değişince duyuru ve [Göster] yok; uğraşırken çizim de yok", () => {
  const m = motor();
  const j = is({ id: 50, last_error: "ig_in_progress", run_at: Z(dk(-3)) });
  m.kayit.yanit = yanit(j); m.ctx.tazeleKur(j, []);
  m.kayit.yanit = yanit({ ...j, state: "yayinlaniyor", last_error: null }); m.ilerle(20000);
  m.kayit.yanit = yanit({ ...j, updated_at: Z(dk(1)) }); m.ilerle(20000);
  assert.equal(m.kayit.duyuru.length, 0, "Yayınlanıyor → Yayınlanıyor duyurulmaz");
  assert.equal(m.kayit.cizim, 2, "imza değişti: duyurusuz yerinde çizim (geçmiş güncel)");
  m.setUgras(true);
  m.kayit.yanit = yanit({ ...j, updated_at: Z(dk(2)), attempts: 0 }); m.ilerle(20000);
  assert.equal(m.kayit.cizim, 2, "uğraşırken çizim yok");
  assert.deepEqual(m.kayit.uyari, [], "uyarı yok");
  assert.equal(m.kayit.duyuru.length, 0);
});

test("3h motor: uyarıdan sonra Yenile yerinde çizer ve doğru durumu duyurur", () => {
  const m = motor({ uğraş: true });
  const j = is({ id: 60, run_at: Z(dk(-3)) });
  m.kayit.yanit = yanit(j); m.ctx.tazeleKur(j, []);
  const y = { ...j, state: "yayinlandi", updated_at: Z(dk(0)), remote_id: "1" };
  m.kayit.yanit = yanit(y); m.ilerle(20000);
  assert.deepEqual(m.kayit.uyari, ["Durum değişti: Yayınlandı."]);
  assert.equal(m.kayit.cizim, 0);
  m.ctx.sessizTazele(true, null);
  assert.equal(m.kayit.cizim, 1, "Yenile: bekleyen değişiklik çizilir");
  assert.deepEqual(m.kayit.duyuru, ["Durum değişti: Yayınlandı.", "Durum değişti: Yayınlandı."], "duyuru ekranla aynı (Durum güncel değil)");
  assert.equal(m.ctx.durum().bekleyen, false);
});

test("3i motor: uçuştaki otomatik okumaya bağlanan Yenile meşgul görünür, ikinci istek atmaz, sonucu duyurur", () => {
  const m = motor();
  const j = is({ id: 70, last_error: "ig_in_progress", run_at: Z(dk(-3)) });
  m.kayit.yanit = yanit(j); m.ctx.tazeleKur(j, []);
  m.kayit.ertele = true;
  m.ilerle(20000);
  assert.equal(m.kayit.istek, 1);
  const b = { a: {}, setAttribute(k, v) { this.a[k] = v; }, removeAttribute(k) { delete this.a[k]; } };
  m.ctx.sessizTazele(true, b);
  assert.equal(m.kayit.istek, 1, "ikinci istek yok");
  assert.equal(b.a["aria-busy"], "true", "düğme meşgul");
  m.kayit.ertele = false; m.kayit.ertelenen();
  assert.equal(b.a["aria-busy"], undefined);
  assert.deepEqual(m.kayit.duyuru, ["Durum güncel: Yayınlanıyor."], "sonuç duyurulur");
  assert.equal(m.ctx.durum().n, 1, "otomatik sayaç bir kez");
});

test("4 bağlantılar: tek rozet kaynağı, Yenile, görünürlük, rota, metinler, CSS, ?v", () => {
  assert.equal((K.match(/durumRozet\(j\)/g) || []).length, 4, "liste, sıradaki kart (tas2-kuyruk), takvim, başlık");
  assert.equal((K.match(/durumRozet\(j, true\)/g) || []).length, 0, "ykux9: Bilgiler'de Durum satırı yok (durum eylem kartının başında)");
  assert.doesNotMatch(K, /\brozet\(j\.state\)|DURUM_ROZET/);
  assert.match(K, /document\.addEventListener\('visibilitychange', function \(\) \{ if \(gorunurMu\(\)\) tazeleDonus\(\); else tazeleUyut\(\); \}\);/);
  assert.match(K, /window\.addEventListener\('pageshow', function \(e\) \{ if \(e\.persisted\) tazeleDonus\(\); \}\);/);
  assert.match(kes(K, "function rota("), /tazeleDur\(\);[^\n]*\n\s*var my = \+\+tur;/, "sayfa değişince temizlenir");
  // Yenile düğmeleri (TikTok yüklendi, yayınlanıyor, geçişteki planlandı) sessizTazele + aria-busy; tam yeniden yükleme yok
  const ay = kes(K, "function ayrintiGoster(");
  assert.equal((ay.match(/yenileDugmesi\(\)/g) || []).length, 3);
  assert.doesNotMatch(ay, /text: L\('Yenile', 'Refresh'\), onclick: function \(\) \{ yenile\(j\.id\); \}/);
  assert.match(kes(K, "function yenileDugmesi("), /sessizTazele\(true, b\)/);
  assert.match(ay, /gecisteMi\(j, simdi\(\)\) \? yenileDugmesi\(\) : null/, "planlandı dalında geçişteyken Yenile var");
  assert.match(ay, /tazeleKur\(j, events\);\n  \}$/);
  assert.doesNotMatch(kes(K, "function sessizTazele("), /sayfaHata/, "tazeleme hatası sayfayı bozmaz");
  // O2 eylem metinleri ve uyarı
  const gk = kes(K, "function gecisKutusu(");
  for (const s of ["Instagram medyayı işliyor; hazır olunca kendiliğinden yayınlanır.", "TikTok videoyu işliyor; hazır olunca kendiliğinden yayınlanır.",
    "Saati geldi; birkaç dakika içinde yayınlanır.", "Saati geçti ama henüz yayınlanmadı. Hesap bağlantını kontrol et: ", "Bir deneme olmadı: ", "'Sıradaki deneme ' + sa + saatEk(st.saat)",
    "It\\'s time to post; it will be published within a few minutes.", "The time has passed but it has not been published yet.",
    "Sıradaki deneme gecikti. Hesap bağlantını kontrol et: ", "Sıradaki deneme birkaç dakika içinde.", "sonHata(j.last_error)"]) assert.ok(gk.includes(s), s);
  assert.ok(kes(K, "function degisimDuyurusu(").includes("'The result is unclear; please check.'"));
  assert.match(gk, /bagLink\('Bağlı hesaplar', 'Connected accounts'\)/);
  assert.match(gk, /if \(kod\) govde\.appendChild\(kodSatiri\(kod\)\);/, "kod yalnız ayrı satırda (ykux9 kodSatiri)");
  assert.ok(gk.includes("kutuHata(j.last_error)"), "ykux9 inceleme 1: kod satırı varken metinde parantezli kod yok");
  assert.doesNotMatch(gk, /MAX_ATTEMPTS|\b5\b deneme|\/ ?5/, "deneme tavanı yazılmaz");
  // ykux9 (A-4.5): olay zamanı göreli kısa biçimde <time> içinde
  // ykux7: kira engeli varken saatin yanına "(bekletiliyor)" eklenir
  assert.match(ay, /if \(gd\.kod === 'yeniden'\) \{ var nms = msAl\(j\.next_try_at\); satirEkle\(L\('Sıradaki deneme', 'Next attempt'\), \[zamanEl\(nms, goreliTarih\(nms\)\), heldEngelKod\(j, gd\) \? L\(' \(bekletiliyor\)', ' \(on hold\)'\) : null\]\); \}/);
  assert.ok(K.includes("L('Onaylandı. Birkaç dakika içinde yayınlanır; bu sayfa kendini günceller.', 'Approved. It will be published within a few minutes; this page updates itself.')"));
  assert.match(K, /isFinite\(ms2\) && ms2 <= simdi\(\) \+ PAY_MS/);
  // uğraşı tanımı ve [Göster]
  const ug = kes(K, "function ugrasiyor(");
  for (const s of ['.kq-iptal [role="group"]:not([hidden])', "div.kq-tekrar:not([hidden])", ".kq-onay-kutu:checked", "closest('.kq-eylem')",
    "querySelectorAll('video, audio')", "!oy[i].paused && !oy[i].ended", "a.closest('video, audio')"]) assert.ok(ug.includes(s), s);
  assert.match(kes(K, "function degisimUyari("), /class: 'ck-uyari kq-degisti'[\s\S]*text: L\('Göster', 'Show'\)/);
  // satır içi stil ve HTML dizesi yok
  for (const a of ["gecisKutusu", "degisimUyari", "yerindeCiz", "sessizTazele", "degisimUygula"]) assert.doesNotMatch(kes(K, "function " + a + "("), /innerHTML|\.style\.|insertAdjacentHTML/);
  // CSS: yalnız .kq-kok kapsamında ton + nokta; azaltılmış harekette durur; fc'de görünür
  assert.match(KC, /\.kq-kok \.rozet\.kq-rozet-bilgi\{background:var\(--ck-info-soft\);color:var\(--ck-info-on-soft\)\}/);
  assert.match(KC, /\.kq-kok \.rozet\.kq-rozet-nokta::before\{[^}]*animation:kq-nabiz var\(--sure-1600\)/);
  assert.match(KC, /@media \(prefers-reduced-motion:reduce\)\{\.kq-kok \.rozet\.kq-rozet-nokta::before\{animation:none\}\}/);
  assert.match(KC, /@media \(forced-colors:active\)\{\.kq-kok \.rozet\.kq-rozet-nokta::before,\.kq-kok \.rozet\[data-durum="kontrol"\]::before\{forced-color-adjust:none;background:CanvasText;color:Canvas\}\}/);
  assert.match(KC, /\.kq-kok \.rozet\[data-durum="kontrol"\]::before\{content:"!"\/"";[^}]*background:var\(--warn-on-soft\);color:var\(--warn-soft\)/, "kontrol işareti görünür (zemin ≠ yazı)");
  assert.doesNotMatch(KC.slice(KC.indexOf("16 · ykux1"), KC.indexOf("E5 · boş kuyruk")), /(^|\})\s*\.rozet-bilgi/, "SC genel .rozet-bilgi kuralına dokunulmaz");
  // ?v: TR + EN tek ve güncel
  for (const [d, h] of Object.entries(SAYFA)) {
    assert.equal(h.split('/assets/studyo-kuyruk.js?v=f55"').length - 1, 1, d);
    assert.equal(h.split('/assets/studyo-kuyruk.css?v=f46"').length - 1, 1, d);
    assert.doesNotMatch(h, /studyo-kuyruk\.js\?v=f2[678]"|studyo-kuyruk\.css\?v=f2[345]"/, d);
  }
});
