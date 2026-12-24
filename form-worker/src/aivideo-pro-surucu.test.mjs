// node --test src/aivideo-pro-surucu.test.mjs — F19-9: Viral Pro istemci sürücüsü (assets/aivideo-pro-surucu.js).
// Durum makinesi sahte sunucuya karşı (gerçek ağ/LLM yok); son bölümde aynı sürücü gerçek worker yollarına (generate + node:sqlite,
// sahte LLM akışı) bağlanır: istemci–sunucu sözleşmesi uçtan uca.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { denetleOnar } from "./aivideo-sahne-kontrol.js";
import { PRO_BICIM as VP28_BICIM } from "./aivideo-pro-sema.js";
import {
  generate, d1, APP, freshDb, sahteFetch, akis, sahneAkis, F18, IP, tok, png, isOku, SAHNE_IDLER, ikili,
} from "./aivideo-pro-test-ortam.mjs";

const require = createRequire(import.meta.url);
const YOL = fileURLToPath(new URL("../../sites/app.socialmediacorner.co/assets/aivideo-pro-surucu.js", import.meta.url));
const S = require(YOL);

const API = "https://api.test";
const IS = "0123456789abcdef0123456789abcdef";
const ndj = (...satirlar) => new Response(satirlar.map(s => JSON.stringify(s)).join("\n") + "\n", { status: 200, headers: { "content-type": "application/x-ndjson" } });
const js = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });
const sha = async blob => createHash("sha256").update(new Uint8Array(await blob.arrayBuffer())).digest("hex");

function depoYap(ilk = {}) {
  const m = new Map(Object.entries(ilk));
  return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
}
// Sahte SmcAvPro: temas sayfası = küçük PNG baytı, özet = gerçek sha256; çağrıları kaydeder.
function proYap(o = {}) {
  const cagri = [];
  return {
    cagri,
    temasSayfasi: async (proje, sahneler, s) => {
      cagri.push({ proje, sahneler });
      if (s && s.ilerleme) s.ilerleme(1);
      if (o.temasHata) throw new Error("çizilemedi");
      return { blob: new Blob([png(256, cagri.length)], { type: "image/png" }) };
    },
    sayfaOzet: sha,
  };
}
const sahneler = (kod = null) => ["kapak", "cevap_1", "kapanis"].map((id, i) => ({ id, sure: 3 + i, veri: { pro: { sahne: id, duzen: "metin" } }, kod, yedek: false }));
const PROJE = { tohum: 77, dil: "tr", palet: { zemin: "#101010", metin: "#fafafa", vurgu: "#ffb71b", ikincil: "#3a6ea5" } };

// Kurgulanabilir sahte sunucu: yonet → is (sahne) → sahne×n → is (tur) → [imza → sayfa]×tur. puanlar[k] bitti eşiğini belirler.
function sunucu(o = {}) {
  const st = { durum: "sahne", tur_no: 0, tur_max: o.tur_max ?? 3, kodlar: {}, istekler: [], deneme_hak: o.deneme_hak ?? 0 };
  const puanlar = o.puanlar || [6, 9];
  const f = async (u, init) => {
    const yol = u.replace(API, "");
    const govde = init.headers["content-type"] === "image/png" ? init.body : JSON.parse(init.body);
    st.istekler.push({ yol, govde, init });
    const ozel = o.ozel && o.ozel(yol, govde, st, init);
    if (ozel) return ozel;
    if (yol === S.YOL.yonet) return ndj({ t: "bekle" }, { t: "bekle" }, { t: "son", durum: 200, is_id: IS, proje: PROJE });
    if (yol === S.YOL.is) {
      return js({ ok: true, is_id: IS, durum: st.durum, tur_no: st.tur_no, tur_max: st.tur_max, proje: PROJE, deneme_hak: st.deneme_hak,
        sahneler: sahneler().map(s => ({ ...s, kod: st.kodlar[s.id] ?? null, yedek: st.kodlar[s.id] === null })) });
    }
    if (yol === S.YOL.sahne) {
      const y = o.yedek && o.yedek.includes(govde.sahne);
      st.kodlar[govde.sahne] = y ? null : `sahne(function (c, t, y) { /* ${govde.sahne} */ });`;
      if (Object.keys(st.kodlar).length === 3) st.durum = "tur";
      return ndj({ t: "bekle" }, { t: "son", durum: 200, sahne: govde.sahne, kod: st.kodlar[govde.sahne], yedek: !!y });
    }
    if (yol === S.YOL.imza) return js({ ok: true, imza: "e".repeat(64) });
    if (yol.startsWith(S.YOL.sayfa)) {
      const q = new URL(API + yol).searchParams;
      assert.equal(q.get("is"), IS);
      assert.equal(q.get("akis"), "1");
      assert.equal(q.get("imza"), "e".repeat(64));
      st.tur_no = Number(q.get("tur"));
      const puan = puanlar[st.tur_no - 1] ?? 5;
      const bitti = puan >= 8;
      st.durum = bitti ? "bitti" : st.tur_no >= st.tur_max ? "taslak" : "tur";
      return ndj({ t: "bekle" }, { t: "son", durum: st.durum, tur: st.tur_no, tur_max: st.tur_max, puan, esik: 8, bitti, notlar: "not " + st.tur_no,
        uygulanan: 1, deneme_hak: st.deneme_hak, sahneler: [{ id: "kapak", kod: `sahne(function (c, t, y) { /* tur ${st.tur_no} */ });`, yedek: false }] });
    }
    throw new Error("beklenmeyen yol " + yol);
  };
  return { st, f };
}
function kur(o = {}) {
  const olaylar = [], depo = o.depo || depoYap(), Pro = o.Pro || proYap(o);
  let zaman = 0;
  const uykular = [];
  const uyku = o.uyku || (async ms => { uykular.push(ms); });
  const s = S.olustur({ api: API + "/", fetch: o.f, jeton: o.jeton || (() => "J".repeat(43)), depo, Pro, en: o.en, olay: (t, v) => olaylar.push([t, v]), uyku,
    simdi: o.simdi || (() => (zaman += o.adimMs ?? 0)) });
  return { s, olaylar, depo, Pro, uykular, tip: t => olaylar.filter(x => x[0] === t).map(x => x[1]) };
}

test("sürücü: sabitler — p1, 90 sn mesaj aralığı, Pro uçları, dondurulmuş", () => {
  assert.equal(S.SURUM, "p1");
  assert.equal(S.MESAJ_ARALIK, 90000);
  assert.equal(S.DEPO_ANAHTAR, "smc-avpro-is");
  assert.deepEqual(Object.values(S.YOL), ["yonet", "is", "sahne", "imza", "sayfa", "geri", "liste", "sil"].map(x => "/gen/aivideo/pro/" + x));
  assert.ok(Object.isFrozen(S));
});

test("sürücü: TR/EN parite — HATA, ADIM, MESAJ aynı anahtarlar, boş metin yok", () => {
  for (const T of [S.HATA, S.ADIM, S.MESAJ]) {
    assert.deepEqual(Object.keys(T.tr).sort(), Object.keys(T.en).sort());
    for (const dil of ["tr", "en"]) for (const v of Object.values(T[dil])) {
      if (Array.isArray(v)) { assert.ok(v.length); v.forEach(x => assert.ok(typeof x === "string" && x.trim())); }
      else assert.ok(typeof v === "string" && v.trim());
    }
  }
  for (const k of Object.keys(S.MESAJ.tr)) assert.equal(S.MESAJ.tr[k].length, S.MESAJ.en[k].length, k);
  // sunucunun döndürdüğü her hata kodunun metni var
  for (const k of ["not_found", "login_required", "email_unverified", "bad_input", "migration_pending", "pro_mesgul", "pro_gunluk",
    "tavan", "tavan_video", "durum", "tur_sira", "suruyor", "adim_suruyor", "deneme_yok", "imza", "llm_busy", "llm_timeout", "llm_fail", "refused", "server", "kilit"]) {
    assert.ok(S.HATA.tr[k] && S.HATA.en[k], k);
  }
  assert.equal(S.hataMetni("yok_boyle", false), S.HATA.tr.genel);
  assert.equal(S.hataMetni("tavan", true), S.HATA.en.tavan);
});

test("vpux24 U4.1: başlık alan kodların (e-posta, meşgul, ret, geçersiz istem) metni kısa, tek cümle ya da iki, TR/EN eşli; ProHata aynı metni taşır", () => {
  const BEK = {
    tr: { email_unverified: "Doğrulama e-postasını Hesap sayfasından yeniden gönderebilirsin.", pro_mesgul: "Aynı anda tek Pro video hazırlanabilir.",
      refused: "Anlatımı değiştirip tekrar dene.", bad_input: "3 ile 2000 karakter arasında bir anlatım yaz." },
    en: { email_unverified: "You can resend the verification email from the Account page.", pro_mesgul: "Only one Pro video can be prepared at a time.",
      refused: "Change the description and try again.", bad_input: "Write a description between 3 and 2000 characters." },
  };
  for (const dil of ["tr", "en"]) for (const [k, v] of Object.entries(BEK[dil])) {
    assert.equal(S.HATA[dil][k], v, dil + " " + k);
    assert.equal(S.ProHata(k, 409, null, dil === "en").metin, v);
  }
  // öteki kodların metni değişmedi (sınır/tavan/hak metinleri dahil)
  assert.equal(S.HATA.tr.llm_busy, "Model şu anda yoğun. Birkaç dakika sonra tekrar dene.");
  assert.equal(S.HATA.tr.pro_gunluk, "Bugünkü Pro video sınırına ulaştın. Sınırın her gece 00:00’da (Türkiye saati) sıfırlanır.");
  assert.equal(S.HATA.en.deneme_yok, "There is no free retry left for this job.");
});

test("sürücü: YEDEK_KOD sunucu denetiminden (denetleOnar) geçer, onarımsız", () => {
  const r = denetleOnar(S.YEDEK_KOD);
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.onarim, undefined);
  assert.equal(r.kod, S.YEDEK_KOD);
});

test("sürücü: kabukProje palet eşlemesi + sahneListe yedek doldurma", () => {
  const k = S.kabukProje(PROJE);
  assert.deepEqual(k.palet, { bg: "#101010", fg: "#fafafa", vurgu: "#ffb71b", ikincil: "#3a6ea5" });
  assert.deepEqual([k.w, k.h, k.fps, k.tohum, k.dil], [1080, 1920, 30, 77, "tr"]);
  assert.equal(S.kabukProje(null).tohum, 1);
  const L = S.sahneListe([{ id: "a", sure: 0, kod: null }, { id: "b", sure: 4, kod: "x" }, null, { sure: 2 }]);
  assert.equal(L.length, 2);
  assert.deepEqual([L[0].sure, L[0].kod === S.YEDEK_KOD, L[0].yedek], [3, true, true]);
  assert.deepEqual([L[1].kod, L[1].yedek], ["x", false]);
});

test("ndjsonOku: bekle satırları geri çağrılır, son satır sayı durum = http, dizgi durum = iş durumu; parçalı akış; son yoksa 'ag'", async () => {
  let bekle = 0;
  const a = await S.ndjsonOku(ndj({ t: "bekle" }, { t: "bekle" }, { t: "son", durum: 200, is_id: IS }), () => bekle++);
  assert.equal(bekle, 2);
  assert.deepEqual(a, { tamam: true, http: 200, govde: { is_id: IS } });
  const b = await S.ndjsonOku(ndj({ t: "son", durum: "taslak", tur: 2 }));
  assert.deepEqual(b, { tamam: true, http: 200, govde: { durum: "taslak", tur: 2 } });
  const c = await S.ndjsonOku(ndj({ t: "hata", durum: 409, ok: false, error: "tur_sira" }));
  assert.deepEqual([c.tamam, c.http, c.govde.error], [false, 409, "tur_sira"]);
  // satır ortasından bölünmüş parçalar + bozuk satır yok sayılır
  const enc = new TextEncoder(), metin = '{"t":"bekle"}\nbozuk{\n{"t":"son","durum":200,"kod":"ş"}';
  const parcalar = [metin.slice(0, 5), metin.slice(5, 22), metin.slice(22)];
  const rs = new ReadableStream({ pull(ctrl) { const p = parcalar.shift(); if (p === undefined) ctrl.close(); else ctrl.enqueue(enc.encode(p)); } });
  const d = await S.ndjsonOku(new Response(rs), () => bekle++);
  assert.equal(d.govde.kod, "ş");
  await assert.rejects(S.ndjsonOku(ndj({ t: "bekle" })), e => e.kod === "ag");
});

test("akış: yonet → sahneler → 2 tur (puan 6 → 9) → bitti; istemci tur/harcama göndermez; kp1 kabuk + güncel kod", async () => {
  const { st, f } = sunucu();
  const { s, tip, depo, Pro } = kur({ f });
  const r = await s.baslat({ istem: "Pazarlama için kutu seç", bicim: "ikili_sec", dil: "tr", sure_sn: 30 });
  const yollar = st.istekler.map(i => i.yol.split("?")[0].replace("/gen/aivideo/pro/", ""));
  assert.deepEqual(yollar, ["yonet", "is", "sahne", "sahne", "sahne", "is", "imza", "sayfa", "imza", "sayfa"]);
  const yonet = st.istekler[0];
  assert.deepEqual(yonet.govde, { istem: "Pazarlama için kutu seç", bicim: "ikili_sec", dil: "tr", sure_sn: 30, akis: true });
  assert.equal(yonet.init.headers.authorization, "Bearer " + "J".repeat(43));
  assert.equal(yonet.init.credentials, "omit");
  assert.ok(st.istekler.every(i => !/tur_max|usd|esik|puan/.test(typeof i.govde === "string" ? i.govde : JSON.stringify(i.govde ?? ""))));
  // imza gövdesi: tur_no 1 sonra 2, sha256 = gönderilen PNG'nin özeti
  const imzalar = st.istekler.filter(i => i.yol === S.YOL.imza);
  assert.deepEqual(imzalar.map(i => i.govde.tur_no), [1, 2]);
  const sayfa1 = st.istekler.find(i => i.yol.startsWith(S.YOL.sayfa));
  assert.equal(imzalar[0].govde.sha256, await sha(sayfa1.govde));
  assert.equal(sayfa1.init.headers["content-type"], "image/png");
  // sonuç
  assert.equal(r.durum, "bitti");
  assert.deepEqual([r.tur, r.tur_max, r.puan, r.esik], [2, 3, 9, 8]);
  assert.equal(r.kabuk.palet.bg, "#101010");
  assert.match(r.sahneler[0].kod, /tur 2/);
  assert.equal(r.sahneler.every(x => !x.yedek), true);
  // 2. turun temas sayfası 1. turun düzeltilmiş kodunu çizer
  assert.match(Pro.cagri[1].sahneler[0].kod, /tur 1/);
  assert.equal(Pro.cagri[0].proje.w, 1080);
  // olaylar
  assert.equal(tip("son").length, 1);
  assert.equal(tip("hata").length, 0);
  assert.deepEqual(tip("tur").map(t => t.puan), [6, 9]);
  assert.ok(tip("ilerleme").length >= 2);
  assert.deepEqual(tip("is").map(x => x.is_id), [IS]);
  const adimlar = tip("adim").map(a => a.adim);
  for (const a of ["yonet", "sahne", "temas", "imza", "elestiri", "bitti"]) assert.ok(adimlar.includes(a), a);
  assert.equal(tip("adim").find(a => a.adim === "elestiri").tur, 1);
  // iş depoda kalır (yenilemede sonucu yeniden göstermek için); temizle siler
  assert.equal(s.bekleyen(), IS);
  assert.equal(JSON.parse(depo.m.get(S.DEPO_ANAHTAR))[0].is_id, IS);
  s.temizle();
  assert.equal(s.bekleyen(), null);
  assert.equal(s.durum().calisiyor, false);
});

test("akış: tur_max dolunca sunucu taslak der → son durum 'taslak'; yedek sahne kp1 YEDEK_KOD ile çizilir", async () => {
  const { f } = sunucu({ puanlar: [5, 6], tur_max: 2, yedek: ["cevap_1"] });
  const { s, Pro } = kur({ f });
  const r = await s.baslat({ istem: "abc", bicim: "oto" });
  assert.equal(r.durum, "taslak");
  assert.equal(r.tur, 2);
  const y = r.sahneler.find(x => x.id === "cevap_1");
  assert.deepEqual([y.kod === S.YEDEK_KOD, y.yedek], [true, true]);
  assert.equal(Pro.cagri[0].sahneler.find(x => x.id === "cevap_1").kod, S.YEDEK_KOD);
});

test("akış: sahne ucu kod/yedek dönmezse en çok 4 kez dener; iş 'sahne' dışına geçerse /is yeniden okunur", async () => {
  let n = 0;
  const { st, f } = sunucu({
    ozel: (yol, g, st) => {
      if (yol === S.YOL.sahne && g.sahne === "kapak" && n++ < 3) return ndj({ t: "son", durum: 200, sahne: "kapak", kod: null, yedek: false });
      return null;
    },
  });
  const { s } = kur({ f });
  const r = await s.baslat({ istem: "abc" });
  assert.equal(r.durum, "bitti");
  assert.equal(st.istekler.filter(i => i.yol === S.YOL.sahne && i.govde.sahne === "kapak").length, 4);
});

test("tavan_video: imza 409 tavan_video → /is yeniden okunur → taslak sonuç (hata değil)", async () => {
  const { st, f } = sunucu({
    ozel: (yol, g, st) => {
      if (yol === S.YOL.imza && st.tur_no === 1) { st.durum = "taslak"; return js({ ok: false, error: "tavan_video", taslak: true }, 409); }
      return null;
    },
  });
  const { s, tip } = kur({ f });
  const r = await s.baslat({ istem: "abc" });
  assert.equal(r.durum, "taslak");
  assert.equal(tip("hata").length, 0);
  assert.equal(st.istekler.at(-1).yol, S.YOL.is);
});

test("arıza: /is durum ariza → 'ariza' (is_id + deneme_hak ile); ariza=tavan → 'tavan_video'; tekrar() yonet'e tekrar gönderir", async () => {
  for (const [ariza, kod] of [["llm", "ariza"], ["tavan", "tavan_video"]]) {
    const { f } = sunucu({
      deneme_hak: 1,
      ozel: (yol, g, st) => (yol === S.YOL.is ? js({ ok: true, durum: "ariza", ariza, deneme_hak: 1, tur_no: 0, tur_max: 3, proje: PROJE, sahneler: [] }) : null),
    });
    const { s, tip } = kur({ f });
    await assert.rejects(s.baslat({ istem: "abc" }), e => e.kod === kod && e.is_id === IS && e.ek.deneme_hak === 1);
    assert.equal(tip("hata")[0].kod, kod);
    assert.equal(s.durum().hata.kod, kod);
  }
  const { st, f } = sunucu();
  const { s } = kur({ f });
  await s.tekrar(IS);
  assert.deepEqual(st.istekler[0].govde, { tekrar: IS, akis: true });
});

test("hata kodları: sunucu kodu → TR/EN metin; 404 gövdesiz → not_found; ağ kopması → 'ag'", async () => {
  const kodlar = [["pro_gunluk", 429], ["pro_mesgul", 429], ["tavan", 503], ["llm_busy", 503], ["refused", 422], ["bad_input", 400], ["email_unverified", 403], ["login_required", 401], ["migration_pending", 503]];
  for (const [kod, http] of kodlar) {
    for (const en of [false, true]) {
      const { s, tip } = kur({ f: async () => js({ ok: false, error: kod }, http), en });
      await assert.rejects(s.baslat({ istem: "abc" }), e => e.kod === kod && e.http === http);
      assert.equal(tip("hata")[0].metin, S.HATA[en ? "en" : "tr"][kod]);
    }
  }
  // NDJSON içinde hata satırı (yonet akışı)
  const { s: s1 } = kur({ f: async () => ndj({ t: "bekle" }, { t: "hata", durum: 503, ok: false, error: "llm_timeout" }) });
  await assert.rejects(s1.baslat({ istem: "abc" }), e => e.kod === "llm_timeout" && e.http === 503);
  const { s: s2 } = kur({ f: async () => new Response("Not found", { status: 404 }) });
  await assert.rejects(s2.baslat({ istem: "abc" }), e => e.kod === "not_found");
  const { s: s3 } = kur({ f: async () => { throw new TypeError("Failed to fetch"); } });
  await assert.rejects(s3.baslat({ istem: "abc" }), e => e.kod === "ag");
  // geçersiz is_id → server
  const { s: s4 } = kur({ f: async () => ndj({ t: "son", durum: 200, is_id: "kisa" }) });
  await assert.rejects(s4.baslat({ istem: "abc" }), e => e.kod === "server");
  // api yoksa istek yok
  const b = S.olustur({ api: "", fetch: async () => { throw new Error("çağrılmamalı"); } });
  await assert.rejects(b.baslat({ istem: "abc" }), e => e.kod === "ag");
});

test("temas: tarayıcıda çizim başarısız → 'temas' (imza/sayfa çağrılmaz)", async () => {
  const { st, f } = sunucu();
  const { s } = kur({ f, temasHata: true });
  await assert.rejects(s.baslat({ istem: "abc" }), e => e.kod === "temas" && e.is_id === IS);
  assert.equal(st.istekler.some(i => i.yol === S.YOL.imza), false);
});

test("sürdürme: depodaki iş /is'ten son turundan sürer (#44 A); bayat/bozuk kayıt silinir; /is 404 → kayıt silinir", async () => {
  const { st, f } = sunucu();
  st.durum = "tur"; st.tur_no = 1;
  for (const id of ["kapak", "cevap_1", "kapanis"]) st.kodlar[id] = "sahne(function (c, t, y) { });";
  const depo = depoYap({ [S.DEPO_ANAHTAR]: JSON.stringify({ is_id: IS, zaman: 0 }) });
  const { s, tip } = kur({ f, depo, simdi: () => 1000 });
  assert.equal(s.bekleyen(), IS);
  const r = await s.devam();
  assert.equal(st.istekler[0].yol, S.YOL.is);
  assert.equal(st.istekler.some(i => i.yol === S.YOL.yonet || i.yol === S.YOL.sahne), false);
  assert.deepEqual(st.istekler.filter(i => i.yol === S.YOL.imza).map(i => i.govde.tur_no), [2]);
  assert.equal(r.durum, "bitti");
  assert.equal(tip("adim")[0].adim, "devam");
  // bayat (24 sa+) ve bozuk kayıt
  const eski = depoYap({ [S.DEPO_ANAHTAR]: JSON.stringify({ is_id: IS, zaman: 0 }) });
  const k1 = kur({ f, depo: eski, simdi: () => 25 * 3600 * 1000 });
  assert.equal(k1.s.bekleyen(), null);
  assert.equal(eski.m.has(S.DEPO_ANAHTAR), false);
  assert.equal(await k1.s.devam(), null);
  const bozuk = depoYap({ [S.DEPO_ANAHTAR]: "{x" });
  assert.equal(kur({ f, depo: bozuk }).s.bekleyen(), null);
  const kotuId = depoYap({ [S.DEPO_ANAHTAR]: JSON.stringify({ is_id: "../x", zaman: 0 }) });
  assert.equal(kur({ f, depo: kotuId, simdi: () => 1 }).s.bekleyen(), null);
  // sunucu işi tanımıyor (başka hesap / silinmiş) → not_found + kayıt silinir
  const d404 = depoYap({ [S.DEPO_ANAHTAR]: JSON.stringify({ is_id: IS, zaman: 0 }) });
  const k2 = kur({ f: async () => js({ ok: false, error: "not_found" }, 404), depo: d404, simdi: () => 1 });
  await assert.rejects(k2.s.devam(), e => e.kod === "not_found");
  assert.equal(d404.m.has(S.DEPO_ANAHTAR), false);
  // yönetmen hâlâ yazıyor
  const k3 = kur({ f: async () => js({ ok: true, durum: "plan", tur_no: 0, tur_max: 4, sahneler: [] }), depo: depoYap({ [S.DEPO_ANAHTAR]: JSON.stringify({ is_id: IS, zaman: 0 }) }), simdi: () => 1 });
  await assert.rejects(k3.s.devam(), e => e.kod === "suruyor");
});

test("iptal: süren istek abort edilir → 'iptal'; depo silinir; iptal sonrası yeni istek yok; çalışırken ikinci başlat → pro_mesgul", async () => {
  let birak;
  const { st, f } = sunucu({
    ozel: (yol, g, st, init) => (yol.startsWith(S.YOL.sayfa)
      ? new Promise((_, red) => { birak = () => {}; init.signal.addEventListener("abort", () => red(new DOMException("abort", "AbortError"))); })
      : null),
  });
  const { s, tip, depo } = kur({ f });
  const p = s.baslat({ istem: "abc" });
  await assert.rejects(s.baslat({ istem: "def" }), e => e.kod === "pro_mesgul");
  assert.equal(tip("hata").at(-1).kod, "pro_mesgul", "pro_mesgul sessiz kalmaz: hata olayı arayüze gider");
  for (let i = 0; i < 50 && !birak; i++) await new Promise(r => setTimeout(r, 1));
  assert.ok(birak, "sayfa isteği beklemede");
  assert.equal(s.durum().calisiyor, true);
  const n = st.istekler.length;
  s.iptal();
  await assert.rejects(p, e => e.kod === "iptal");
  assert.equal(st.istekler.length, n);
  assert.equal(depo.m.has(S.DEPO_ANAHTAR), false);
  assert.equal(tip("hata").at(-1).kod, "iptal");
  assert.equal(s.durum().calisiyor, false);
});

/* ---- 409 'suruyor' (sunucu llmAdim kilidi, PRO_KILIT_MS 300 sn): sürdürmede sınırlı bekle + /is + yeniden dene ---- */
const depoIs = () => depoYap({ [S.DEPO_ANAHTAR]: JSON.stringify({ is_id: IS, zaman: 0 }) });
const suruyor = () => js({ ok: false, error: "suruyor" }, 409);

test("sürdürme: /pro/sahne 409 suruyor → 'bekle' adımı + 25 sn uyku + /is yeniden okunur → aynı sahne yeniden istenir; başka çağrı bitirdiyse atlanır", async () => {
  let kapakSuruyor = 2, cevapBitir = true;
  const { st, f } = sunucu({
    ozel: (yol, g, st) => {
      if (yol !== S.YOL.sahne) return null;
      if (g.sahne === "kapak" && kapakSuruyor-- > 0) return suruyor();
      if (g.sahne === "cevap_1" && cevapBitir) {   // önceki sekme bu sahneyi bekleme sırasında bitirdi
        cevapBitir = false;
        st.kodlar.cevap_1 = "sahne(function (c, t, y) { /* eski sekme */ });";
        return suruyor();
      }
      return null;
    },
  });
  const { s, tip, uykular } = kur({ f, depo: depoIs(), simdi: () => 1 });
  const r = await s.devam();
  assert.equal(r.durum, "bitti");
  assert.equal(tip("hata").length, 0);
  assert.deepEqual(uykular, [25000, 25000, 25000]);
  const bek = tip("adim").filter(a => a.adim === "bekle");
  assert.equal(bek.length, 3);
  assert.equal(bek[0].metin, S.ADIM.tr.bekle);
  assert.deepEqual(bek.map(a => [a.bekle_i, a.bekle_n]), [[1, 13], [2, 13], [1, 13]], "başarılı sahne bekleme sayacını sıfırlar");
  const sahneIst = st.istekler.filter(i => i.yol === S.YOL.sahne).map(i => i.govde.sahne);
  assert.deepEqual(sahneIst, ["kapak", "kapak", "kapak", "cevap_1", "kapanis"], "bitmiş sahne yeniden istenmez; bekleme deneme hakkı yemez");
  // her bekleme sonrası /is yeniden okunur
  const yollar = st.istekler.map(i => i.yol);
  assert.equal(yollar.filter(y => y === S.YOL.is).length >= 1 + 3, true);
  assert.equal(r.sahneler.find(x => x.id === "cevap_1").kod.includes("eski sekme"), true);
});

test("sürdürme: /pro/sayfa 409 suruyor → bekle + /is (hâlâ bu turu bekliyor) → aynı sayfa + aynı imza yeniden; yeniden çizim/imza yok", async () => {
  let sayfaSuruyor = 2;
  const { st, f } = sunucu({
    ozel: (yol) => (yol.startsWith(S.YOL.sayfa) && sayfaSuruyor-- > 0 ? suruyor() : null),
  });
  st.durum = "tur"; st.tur_no = 1;
  for (const id of ["kapak", "cevap_1", "kapanis"]) st.kodlar[id] = "sahne(function (c, t, y) { });";
  const { s, tip, uykular, Pro } = kur({ f, depo: depoIs(), simdi: () => 1 });
  const r = await s.devam();
  assert.equal(r.durum, "bitti");
  assert.equal(tip("hata").length, 0);
  assert.deepEqual(uykular, [25000, 25000]);
  assert.equal(Pro.cagri.length, 1, "temas sayfası bir kez çizilir");
  assert.equal(st.istekler.filter(i => i.yol === S.YOL.imza).length, 1, "imza bir kez");
  const sayfalar = st.istekler.filter(i => i.yol.startsWith(S.YOL.sayfa));
  assert.equal(sayfalar.length, 3);
  assert.ok(sayfalar.every(x => x.yol === sayfalar[0].yol && x.govde === sayfalar[0].govde), "aynı tur/imza/blob");
  // bekleme ile sayfa arasında /is okunur
  const i1 = st.istekler.indexOf(sayfalar[0]), i2 = st.istekler.indexOf(sayfalar[1]);
  assert.ok(st.istekler.slice(i1 + 1, i2).some(x => x.yol === S.YOL.is));
  const ad = tip("adim").map(a => a.adim);
  assert.ok(ad.indexOf("bekle") > ad.indexOf("elestiri"));
  assert.equal(ad[ad.lastIndexOf("bekle") + 1], "elestiri", "bekleme sonrası eleştiri adımına döner");
});

test("sürdürme: /pro/sayfa suruyor iken başka çağrı turu bitirdiyse → 'durum' → /is yeniden okunur → sonuç (hata değil)", async () => {
  let bir = true;
  const { st, f } = sunucu({
    ozel: (yol, g, st) => {
      if (yol.startsWith(S.YOL.sayfa) && bir) { bir = false; st.tur_no = 2; st.durum = "bitti"; return suruyor(); }
      return null;
    },
  });
  st.durum = "tur"; st.tur_no = 1;
  for (const id of ["kapak", "cevap_1", "kapanis"]) st.kodlar[id] = "sahne(function (c, t, y) { });";
  const { s, tip } = kur({ f, depo: depoIs(), simdi: () => 1 });
  const r = await s.devam();
  assert.equal(r.durum, "bitti");
  assert.equal(tip("hata").length, 0);
  assert.equal(st.istekler.filter(i => i.yol.startsWith(S.YOL.sayfa)).length, 1, "bitmiş tur yeniden gönderilmez");
});

test("suruyor sınırı: 13 bekleme (> 5 dk kilit) sonra 'adim_suruyor' (TR/EN metin), sonsuz bekleme yok; ilerleyen adım sayacı sıfırlar", async () => {
  const sonsuz = sunucu({ ozel: (yol) => (yol === S.YOL.sahne ? suruyor() : null) });
  const k = kur({ f: sonsuz.f, depo: depoIs(), simdi: () => 1 });
  await assert.rejects(k.s.devam(), e => e.kod === "adim_suruyor" && e.metin === S.HATA.tr.adim_suruyor && e.is_id === IS);
  assert.equal(k.uykular.length, 13);
  assert.ok(13 * 25000 > 300000, "bekleme toplamı sunucu kilidinden uzun");
  assert.equal(k.tip("hata").at(-1).kod, "adim_suruyor");
  const ks = kur({ f: sunucu({ ozel: (yol) => (yol.startsWith(S.YOL.sayfa) ? suruyor() : null) }).f, en: true, simdi: () => 1 });
  await assert.rejects(ks.s.baslat({ istem: "abc" }), e => e.kod === "adim_suruyor" && e.metin === S.HATA.en.adim_suruyor);
  assert.equal(ks.uykular.length, 13);
  // her sahnede 10 bekleme (toplam 30 > 13) → başarılı istek sayacı sıfırladığı için hata yok
  const say = {};
  const ara = sunucu({ ozel: (yol, g) => (yol === S.YOL.sahne && (say[g.sahne] = (say[g.sahne] || 0) + 1) <= 10 ? suruyor() : null) });
  const k3 = kur({ f: ara.f });
  const r = await k3.s.baslat({ istem: "abc" });
  assert.equal(r.durum, "bitti");
  assert.equal(k3.uykular.length, 30);
});

test("suruyor beklemesinde iptal: uyku abort ile hemen biter → 'iptal', yeni istek yok", async () => {
  const { st, f } = sunucu({ ozel: (yol) => (yol === S.YOL.sahne ? suruyor() : null) });
  let uyudu;
  const uyku = () => new Promise(r => { uyudu = r; });
  const { s } = kur({ f, uyku });
  const p = s.baslat({ istem: "abc" });
  for (let i = 0; i < 50 && !uyudu; i++) await new Promise(r => setTimeout(r, 1));
  assert.ok(uyudu);
  const n = st.istekler.length;
  s.iptal(); uyudu();
  await assert.rejects(p, e => e.kod === "iptal");
  assert.equal(st.istekler.length, n);
});

test("iptal + hemen yeniden başlat: yeni koşu eskinin kapanmasını bekler, kaybolmaz; eskinin geç 'iptal' olayı yeni ekranı ezmez", async () => {
  let birak = null, ilk = true;
  const { st, f } = sunucu({
    ozel: (yol, g, st, init) => {
      if (yol === S.YOL.yonet && ilk) {
        ilk = false;
        return new Promise((_, red) => { init.signal.addEventListener("abort", () => { birak = () => red(new DOMException("abort", "AbortError")); }); });
      }
      return null;
    },
  });
  const { s, tip, olaylar } = kur({ f });
  const p1 = s.baslat({ istem: "eski" });
  await new Promise(r => setTimeout(r, 1));
  s.iptal();                                    // eski istek abort sinyali aldı ama henüz kapanmadı
  const p2 = s.baslat({ istem: "yeni" });       // hemen yeniden gönder
  await assert.rejects(s.baslat({ istem: "üçüncü" }), e => e.kod === "pro_mesgul");
  assert.equal(tip("hata").at(-1).kod, "pro_mesgul");
  const once = olaylar.length;
  birak();                                      // eski koşu şimdi kapanır
  await assert.rejects(p1, e => e.kod === "iptal");
  const r = await p2;
  assert.equal(r.durum, "bitti");
  const sonra = olaylar.slice(once);
  assert.equal(sonra.some(([t, v]) => t === "hata"), false, "eski koşunun 'iptal' olayı susturuldu");
  assert.equal(sonra.at(-1)[0], "son");
  assert.deepEqual(st.istekler.filter(i => i.yol === S.YOL.yonet).map(i => i.govde.istem), ["eski", "yeni"]);
  assert.equal(s.durum().calisiyor, false);
});

test("iptal + yeniden başlat + yeni koşu sırada beklerken yine iptal → yeni koşu hiç istek atmadan 'iptal'", async () => {
  let birak = null, ilk = true;
  const { st, f } = sunucu({
    ozel: (yol, g, st, init) => {
      if (yol === S.YOL.yonet && ilk) {
        ilk = false;
        return new Promise((_, red) => { init.signal.addEventListener("abort", () => { birak = () => red(new DOMException("abort", "AbortError")); }); });
      }
      return null;
    },
  });
  const { s, tip } = kur({ f });
  const p1 = s.baslat({ istem: "eski" });
  await new Promise(r => setTimeout(r, 1));
  s.iptal();
  const p2 = s.baslat({ istem: "yeni" });
  s.iptal();
  birak();
  await assert.rejects(p1, e => e.kod === "iptal");
  await assert.rejects(p2, e => e.kod === "iptal");
  assert.equal(st.istekler.filter(i => i.yol === S.YOL.yonet).length, 1);
  assert.equal(tip("hata").at(-1).kod, "iptal");
  // sonra temiz başlangıç
  const r = await s.baslat({ istem: "son" });
  assert.equal(r.durum, "bitti");
});

test("insan mesajı (#47 + AX7 C05-2): aynı aşamada en çok 90 sn'de bir; aşama değişince yeni aşamanın mesajı hemen (sahte saat)", async () => {
  // sabit saat: aralık hiç dolmaz → her aşamaya girişte tam 1 mesaj, aynı aşamada ikinci mesaj yok
  const k = kur({ f: sunucu().f, simdi: () => 5000 });
  await k.s.baslat({ istem: "abc" });
  const ms = k.tip("mesaj");
  assert.equal(ms[0].adim, "yonet");
  assert.equal(ms[1].adim, "sahne", "plan bitince sahne mesajı 90 sn beklemeden");
  assert.ok(ms.some(m => m.adim === "temas") && ms.some(m => m.adim === "elestiri"), ms.map(m => m.adim).join());
  for (let i = 1; i < ms.length; i++) assert.notEqual(ms[i].adim, ms[i - 1].adim, "sabit saatte aynı aşamada ikinci mesaj yok");
  assert.ok(k.tip("bekle").length >= 3);
  assert.equal(ms.filter(m => m.adim === "sahne").length, 1, "üç sahne adım olayı, tek sahne mesajı");
  // aşama değişiminde mesaj adım olayının hemen ardından (aynı saat okuması: ≤ 1 sn); mesajı olmayan adım (bitti) eski aşamayı değiştirmez
  let t = 0;
  const zaman = [];
  const k2 = kur({ f: sunucu().f, simdi: () => (t += 250) });
  const orj = k2.olaylar.push.bind(k2.olaylar);
  k2.olaylar.push = x => { zaman.push(t); return orj(x); };
  await k2.s.baslat({ istem: "abc" });
  const O = k2.olaylar;
  let onceki = "";
  for (let i = 0; i < O.length; i++) {
    if (O[i][0] !== "adim") continue;
    const a = O[i][1].adim;
    if (a !== onceki && S.MESAJ.tr[a]) {
      assert.equal(O[i + 1][0], "mesaj", "aşama " + a + " değişince sıradaki olay mesaj");
      assert.equal(O[i + 1][1].adim, a);
      assert.ok(zaman[i + 1] - zaman[i] <= 1000, "≤ 1 sn: " + (zaman[i + 1] - zaman[i]));
    }
    if (S.MESAJ.tr[a]) onceki = a;
  }
  // aynı aşama içinde: saat her okumada +30 sn → aynı aşamanın ardışık mesajları arası ≥ 90 sn
  t = 0;
  const mz = [];
  const k3 = kur({ f: sunucu().f, simdi: () => (t += 30000) });
  const orj3 = k3.olaylar.push.bind(k3.olaylar);
  k3.olaylar.push = x => { if (x[0] === "mesaj") mz.push([x[1].adim, t]); return orj3(x); };
  await k3.s.baslat({ istem: "abc" });
  for (let i = 1; i < mz.length; i++) if (mz[i][0] === mz[i - 1][0]) assert.ok(mz[i][1] - mz[i - 1][1] >= 90000, JSON.stringify(mz));
  // bekle (409 suruyor) ↔ sahne: sahneye dönüşte mesaj yine hemen, yeni koşu (baslat) aşama belleğini sıfırlar
  const k5 = kur({ f: sunucu().f, simdi: () => 1 });
  await k5.s.baslat({ istem: "abc" });
  await k5.s.baslat({ istem: "abc" });
  assert.equal(k5.tip("mesaj").filter(m => m.adim === "yonet").length, 2, "ikinci koşuda plan mesajı yine hemen");
  // EN metin
  const k4 = kur({ f: sunucu().f, en: true, simdi: () => 1 });
  await k4.s.baslat({ istem: "abc" });
  assert.equal(k4.tip("mesaj")[0].metin, S.MESAJ.en.yonet[0]);
  assert.equal(k4.tip("adim")[0].metin, S.ADIM.en.yonet);
  assert.equal(S.MESAJ_ARALIK, 90000, "aralık değişmedi");
});

test("AX7 C05-2: 409 suruyor beklemesinden sahneye dönünce sahne mesajı hemen; tek sahne aşamasında ikinci mesaj 90 sn sonra", async () => {
  let n = 0;
  const a = sunucu({ ozel: (yol) => { if (yol === S.YOL.sahne && n++ === 0) return js({ ok: false, error: "suruyor" }, 409); return null; } });
  let t = 0;
  const k = kur({ f: a.f, simdi: () => (t += 1000) });
  await k.s.baslat({ istem: "abc" });
  const sira = k.olaylar.filter(x => x[0] === "mesaj" || x[0] === "adim").map(x => x[0] + ":" + x[1].adim);
  const iBekle = sira.indexOf("adim:bekle");
  assert.ok(iBekle > 0, sira.join());
  assert.equal(sira[iBekle + 1], "mesaj:bekle", "bekle durumunun cümlesi hemen");
  const iDon = sira.indexOf("adim:sahne", iBekle);
  assert.equal(sira[iDon + 1], "mesaj:sahne", "sahneye dönüş: 90 sn beklenmez");
  const sahneMesaj = k.tip("mesaj").filter(m => m.adim === "sahne").map(m => m.metin);
  assert.deepEqual(sahneMesaj.slice(0, 2), S.MESAJ.tr.sahne.slice(0, 2), "aynı aşamada sıradaki mesaj (tekrar yok)");
  assert.equal(S.MESAJ.tr.sahne[0], "Her sahne tek tek kuruluyor.", "C05b: başlıkla çift 'hazırlanıyor' yok");
  assert.equal(S.MESAJ.en.sahne[0], "Each scene is being built one by one.");
});

test("sunucu ilerlemezse döngü sınırı: sonsuz döngü yok → 'server'", async () => {
  // /is hep 'sahne' der ama sahne ucu 'durum' 409 döner → her döngü /is'i yeniden okur
  const { st, f } = sunucu({
    ozel: (yol) => (yol === S.YOL.sahne ? js({ ok: false, error: "durum" }, 409) : null),
  });
  const { s } = kur({ f });
  await assert.rejects(s.baslat({ istem: "abc" }), e => e.kod === "server");
  assert.ok(st.istekler.length <= 2 + 40 * 2);
});

/* ---- sözleşme: aynı sürücü gerçek worker yollarına (generate) bağlanır; LLM sahte akış, ağ yok ---- */
const elestiri = (o = {}) => akis({ bitti: false, puan: 6, notlar: "Halka küçük.", yamalar: [], ...o });
function workerFetch(db, llm, env = {}) {
  const ENV = { DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "s", TURNSTILE_SECRET: "t", GEN_MODEL: "claude-sonnet-5-5",
    GEN_PER_DAY: "3", GEN_IP_PER_DAY: "10", GEN_DAILY_CAP: "300", AIVIDEO_ENABLED: "1", AIVIDEO_F18: F18({ acik: "" }), ...env };
  const kayit = [];
  const f = async (u, init) => {
    const url = new URL(u);
    assert.equal(url.origin, API);
    const bayt = init.body instanceof Blob ? new Uint8Array(await init.body.arrayBuffer()) : new TextEncoder().encode(init.body);
    const headers = { ...init.headers, "cf-connecting-ip": IP, "content-length": String(bayt.length) };
    const req = new Request("https://forms.test" + url.pathname + url.search, { method: init.method, headers, body: bayt });
    const pending = [];
    const res = await generate(req, new URL(req.url), ENV, APP, { waitUntil: p => pending.push(p) }, { fetch: llm });
    const metin = await res.text();
    await Promise.all(pending);
    kayit.push({ yol: url.pathname, status: res.status });
    return new Response(metin, { status: res.status, headers: { "content-type": res.headers.get("content-type") || "" } });
  };
  return { f, kayit };
}

test("sözleşme: gerçek worker uçları — yonet → 6 sahne → tur 1 (puan 6) → tur 2 (bitti) ; iş D1'de 'bitti'", async () => {
  const db = freshDb();
  const llm = sahteFetch(akis(), ...SAHNE_IDLER.map(() => sahneAkis()), elestiri(), elestiri({ puan: 9, bitti: true }));
  const w = workerFetch(db, llm.f);
  const Pro = proYap();
  const { s, tip } = kur({ f: w.f, Pro, jeton: () => tok("B") });
  const r = await s.baslat({ istem: "Pazarlama için 4 kutulu seç videosu", bicim: "ikili_sec", dil: "tr", sure_sn: 30 });
  assert.equal(tip("hata").length, 0, JSON.stringify(tip("hata")[0]));
  assert.equal(r.durum, "bitti");
  assert.equal(r.tur, 2);
  assert.equal(r.tur_max, 4);
  assert.deepEqual(r.sahneler.map(x => x.id), SAHNE_IDLER);
  assert.equal(r.sahneler.every(x => !x.yedek && typeof x.kod === "string"), true);
  assert.equal(isOku(db, r.is_id).durum, "bitti");
  assert.equal(llm.istekler.length, 1 + 6 + 2);
  assert.ok(w.kayit.every(k => k.status === 200), JSON.stringify(w.kayit));
  assert.equal(Pro.cagri.length, 2);
  assert.equal(Pro.cagri[0].sahneler.length, 6);
});

test("sözleşme: üye (Pro kapalı) → yonet 404 → not_found; tavan_video → taslak sonucu", async () => {
  const db = freshDb();
  const w = workerFetch(db, async () => { throw new Error("LLM çağrılmamalı"); });
  const S0 = S.olustur({ api: API, fetch: w.f, jeton: () => tok("A"), Pro: proYap() });
  await assert.rejects(S0.baslat({ istem: "Pazarlama için 4 kutulu seç videosu" }), e => e.kod === "not_found" && e.http === 404);
  // video tavanı çok düşük: yönetmen sonrası ilk sahne tahmini tavanı aşar → sahne 409 tavan_video → /is taslak → sonuç (hata değil)
  const db2 = freshDb();
  const llm = sahteFetch(akis());
  const w2 = workerFetch(db2, llm.f, { AIVIDEO_F18: F18({ acik: "", tavan: 0.2 }) });
  const { s, tip } = kur({ f: w2.f, Pro: proYap(), jeton: () => tok("B") });
  const r = await s.baslat({ istem: "Pazarlama için 4 kutulu seç videosu", bicim: "ikili_sec" });
  assert.equal(r.durum, "taslak");
  assert.equal(isOku(db2, r.is_id).durum, "taslak");
  assert.equal(llm.istekler.length, 1);   // tavan sahne çağrısından ÖNCE kesti; ek LLM yok
  assert.equal(r.sahneler.every(x => x.yedek && x.kod === S.YEDEK_KOD), true);   // kodsuz sahneler yedek çizimle önizlenir
  assert.equal(tip("hata").length, 0);
  assert.equal(tip("son").length + tip("hata").length, 1);
});

/* ---- Görev A: sonuç ekranı alanları, revize, geri bildirim ---- */
test("sürücü: kuralOlc — yedek kareler + red listesi, sınırlar ve kırpma", () => {
  const kareler = Array.from({ length: 20 }, (_, i) => ({ k: i, sahne: "s" + i + "x".repeat(60), durum: i % 2 ? "yedek" : "ok" }));
  const red = Array.from({ length: 30 }, (_, i) => ({ id: "r" + i, hata: "h".repeat(40) }));
  const o = S.kuralOlc({ kareler, red, boyut: 1234 });
  assert.equal(o.kare, 20);
  assert.equal(o.cizilemeyen.length, 10);
  assert.equal(o.cizilemeyen[0].k, 1);
  assert.equal(o.cizilemeyen[0].sahne.length, 40);
  assert.equal(o.red.length, 24);
  assert.equal(o.red[0].hata.length, 24);
  assert.equal(o.boyut, 1234);
  assert.deepEqual(S.kuralOlc(null), { kare: 0, cizilemeyen: [], red: [], boyut: 0 });
  assert.ok(JSON.stringify(S.kuralOlc({ kareler: Array(200).fill({ k: 1, sahne: "y".repeat(99), durum: "yedek" }), red })).length < 8192);
});

test("sürücü: sonucEk — teslim_puan önceliği, geçersiz neden null, eski sunucu alanları yok", () => {
  assert.deepEqual(S.sonucEk({ puan: 5, teslim_puan: 9, esik: 8, taslak_neden: "tur", geri_tur: 2, deneme_hak: 1 }),
    { deneme_hak: 1, puan: 9, esik: 8, taslak_neden: "tur", geri_tur: 2 });
  assert.equal(S.sonucEk({ puan: 6 }).puan, 6);
  assert.equal(S.sonucEk({ taslak_neden: "uydurma" }).taslak_neden, null);
  assert.deepEqual(S.sonucEk({}), { deneme_hak: 0, puan: null, esik: null, taslak_neden: null, geri_tur: 0 });
  for (const n of ["tavan", "tur", "esik", "denetim"]) assert.equal(S.sonucEk({ taslak_neden: n }).taslak_neden, n);
});

test("sürücü: revize → yonet {revize, not ≤500 kod noktası, akis}; geri → bağımsız istek, geçersiz puan/boş not atılır", async () => {
  const sv = sunucu({ ozel: (yol, g) => (yol === S.YOL.geri ? js({ ok: true, is_id: g.is_id }) : null) });
  const { s } = kur({ f: sv.f });
  const r = await s.revize(IS, "ş".repeat(600));
  assert.equal(r.durum, "bitti");
  const y = sv.st.istekler.find(x => x.yol === S.YOL.yonet).govde;
  assert.equal(y.revize, IS);
  assert.equal(y.akis, true);
  assert.equal(Array.from(y.not).length, S.NOT_MAX);
  const g1 = await s.geri(IS, 4, "güzel");
  assert.equal(g1.ok, true);
  await s.geri(IS, 7, "   ");
  await s.geri(IS, 2.5, "x".repeat(700));
  const geriler = sv.st.istekler.filter(x => x.yol === S.YOL.geri).map(x => x.govde);
  assert.deepEqual(geriler[0], { is_id: IS, puan: 4, not: "güzel" });
  assert.deepEqual(geriler[1], { is_id: IS });
  assert.equal(geriler[2].puan, undefined);
  assert.equal(geriler[2].not.length, 500);
  assert.equal(sv.st.istekler.filter(x => x.yol === S.YOL.geri).every(x => !x.init.signal), true);
  assert.equal(sv.st.istekler.filter(x => x.yol === S.YOL.geri).every(x => x.init.keepalive === undefined), true, "olağan kayıtta keepalive yok");
  await s.geri(IS, 3, "çıkarken", { keepalive: true });   // vpux210 inceleme 7: sayfadan çıkarken bekleyen kayıt
  assert.equal(sv.st.istekler.filter(x => x.yol === S.YOL.geri).at(-1).init.keepalive, true);
});

test("sürücü: taslak sonucunda taslak_neden/puan/esik aktarılır; imza isteğinde kurallar var", async () => {
  const sv = sunucu({ puanlar: [5, 6, 7], tur_max: 3 });
  const { s } = kur({ f: sv.f });
  const r = await s.baslat({ istem: "Pazarlama için 4 kutulu seç videosu" });
  assert.equal(r.durum, "taslak");
  assert.equal(r.puan, 7);
  assert.equal(r.esik, 8);
  const im = sv.st.istekler.find(x => x.yol === S.YOL.imza).govde;
  assert.equal(typeof im.kurallar, "object");
  assert.equal(typeof im.kurallar.kare, "number");
});

// ---- vpux23 (Y4/B2.1): denetim taslağı sahnesiz sonuçlanır; denetimden geçmemiş metin YEDEK_KOD ile çizilmez ----
const DNT_PROJE = { ...PROJE, baslik: "Detaylar için www.ornek.com", bicim: "ikili_sec", sahneler: [{ id: "kapak" }] };
function dntSunucu({ yeni = true, kodlar = ["kapanis_cta"], hak = 1, yonetHata = [{ yol: "baslik", kod: "baglanti" }, { yol: "baslik", kod: "baglanti" }, { yol: "secenekler", kod: "secenek_sayisi" }] } = {}) {
  return sunucu({
    ozel: (yol) => {
      if (yol === S.YOL.yonet) return ndj({ t: "bekle" }, { t: "son", durum: 200, is_id: IS, proje: DNT_PROJE, denetim: { ok: false, hatalar: yonetHata } });
      if (yol === S.YOL.is) return js(yeni
        ? { ok: true, is_id: IS, durum: "taslak", taslak_neden: "denetim", tur_no: 0, tur_max: 3, proje: { baslik: "", bicim: "ikili_sec" }, sahneler: [], deneme_hak: hak, denetim_kodlari: kodlar }
        : { ok: true, is_id: IS, durum: "taslak", taslak_neden: "denetim", tur_no: 0, tur_max: 3, proje: DNT_PROJE, sahneler: sahneler(), deneme_hak: hak });
      return null;
    },
  });
}

test("vpux23 Y4: denetim taslağı — sahneler [], proje yalnız {bicim}, kodlar sunucudan; sahne/temas/imza isteği yok; deneme_hak taşınır", async () => {
  const sv = dntSunucu({ kodlar: ["kapanis_cta", "Kötü kod", "x".repeat(40), "kapanis_cta", "cevap_yok"] });
  const { s, Pro, tip } = kur({ f: sv.f });
  const r = await s.baslat({ istem: "Kahve mi çay mı", bicim: "ikili_sec" });
  assert.deepEqual([r.durum, r.taslak_neden, r.deneme_hak], ["taslak", "denetim", 1]);
  assert.deepEqual(r.sahneler, []);
  assert.deepEqual(r.proje, { bicim: "ikili_sec" });
  assert.deepEqual(r.denetim_kodlari, ["kapanis_cta", "cevap_yok"], "sunucu kodları yönetmen yedeğinden önce; yalnız [a-z0-9_], tekil");
  assert.equal(sv.st.istekler.some(i => i.yol === S.YOL.sahne || i.yol === S.YOL.imza || i.yol.startsWith(S.YOL.sayfa)), false);
  assert.equal(Pro.cagri.length, 0, "temas sayfası çizilmez");
  assert.equal(tip("hata").length, 0);
  assert.equal(JSON.stringify(tip("son")).includes("ornek.com"), false);
});

test("vpux23 Y4: eski sunucu (tam proje + sahneler, kod yok) — yine sahnesiz; kodlar bu koşunun yönetmen yanıtından; kaldığı yerden sürmede yedek yok", async () => {
  const sv = dntSunucu({ yeni: false });
  const { s, Pro } = kur({ f: sv.f });
  const r = await s.baslat({ istem: "Kahve mi çay mı" });
  assert.deepEqual(r.sahneler, []);
  assert.deepEqual(r.proje, { bicim: "ikili_sec" });
  assert.deepEqual(r.denetim_kodlari, ["baglanti", "secenek_sayisi"]);
  assert.equal(Pro.cagri.length, 0);
  assert.equal(JSON.stringify(r).includes("ornek.com"), false);
  // aynı tarayıcıda sonradan kaldığı yerden: önceki koşunun kodları taşınmaz (eski sunucuda kod yok → boş, arayüz genel cümle)
  const depo = depoYap({ "smc-avpro-is": JSON.stringify({ is_id: IS, zaman: Date.now() }) });
  const k2 = kur({ f: dntSunucu({ yeni: false, hak: 0 }).f, depo });
  const r2 = await k2.s.devam();
  assert.deepEqual([r2.durum, r2.deneme_hak, r2.denetim_kodlari, r2.sahneler], ["taslak", 0, [], []]);
});

test("vpux23 denetimKodlari: dizi değilse boş; yalnız küçük harf/rakam/alt çizgi, tekil, en çok 8", () => {
  assert.deepEqual(S.denetimKodlari(null), []);
  assert.deepEqual(S.denetimKodlari("baglanti"), []);
  assert.deepEqual(S.denetimKodlari(["a", "a", "B", "1x", "c_2", null, 3, "<b>", "d", "e", "f", "g", "h", "i", "j"]), ["a", "c_2", "d", "e", "f", "g", "h", "i"]);
});

// ---- vpux28 (G16/N2.1/N2.3): plan olayı ('is') koşu başına bir kez, kaldığı yerden sürmede /pro/is'ten; biçime göre sahne mesajları ----

test("vpux28 N2.3: MESAJ_BICIM her biçimde 3 cümle, TR/EN eş, boş yok; mesajListe sahne + biçim → tablo, bilinmeyen biçim/biçimsiz/öteki aşama → genel liste", () => {
  assert.deepEqual(Object.keys(S.MESAJ_BICIM.tr).sort(), [...VP28_BICIM].sort(), "her sunucu biçiminin tablosu var");
  assert.deepEqual(Object.keys(S.MESAJ_BICIM.en).sort(), Object.keys(S.MESAJ_BICIM.tr).sort());
  for (const b of VP28_BICIM) for (const dil of ["tr", "en"]) {
    const l = S.MESAJ_BICIM[dil][b];
    assert.equal(l.length, S.MESAJ.tr.sahne.length, `${dil}.${b}: genel sahne listesiyle aynı sayıda`);
    l.forEach(x => assert.ok(typeof x === "string" && x.trim() && /[.]$/.test(x) && x.length <= 80, `${dil}.${b}: ${x}`));
    assert.equal(new Set(l).size, l.length, "tekrar yok");
  }
  assert.ok(Object.isFrozen(S));
  assert.deepEqual(S.mesajListe("sahne", "sohbet", false), S.MESAJ_BICIM.tr.sohbet);
  assert.deepEqual(S.mesajListe("sahne", "sohbet", true), S.MESAJ_BICIM.en.sohbet);
  assert.deepEqual(S.mesajListe("sahne", "yok_boyle", false), S.MESAJ.tr.sahne);
  assert.deepEqual(S.mesajListe("sahne", null, true), S.MESAJ.en.sahne);
  assert.deepEqual(S.mesajListe("sahne", "constructor", false), S.MESAJ.tr.sahne, "nesne öz anahtarı biçim sayılmaz");
  assert.deepEqual(S.mesajListe("yonet", "sohbet", false), S.MESAJ.tr.yonet, "biçim yalnız sahne aşamasını etkiler");
  assert.deepEqual(S.mesajListe("bitti", "sohbet", false), [], "mesajı olmayan aşama boş");
});

test("vpux28 G16/N2.3: yönetmen yanıtı → tek 'is' olayı (proje, devam:false, hazir:0); planın biçimi sahne mesajını seçer; /pro/is okuması ikinci olay üretmez", async () => {
  const proje = { ...PROJE, bicim: "sohbet", baslik: "Kargom nerede?" };
  for (const en of [false, true]) {
    const { st, f } = sunucu({ ozel: (yol) => (yol === S.YOL.yonet ? ndj({ t: "son", durum: 200, is_id: IS, proje, denetim: { ok: true, hatalar: [] } }) : null) });
    const k = kur({ f, en, simdi: () => 1 });
    await k.s.baslat({ istem: "abc", bicim: "oto" });
    const is = k.tip("is");
    assert.equal(is.length, 1, "koşu başına bir kez");
    assert.deepEqual([is[0].is_id, is[0].proje.baslik, is[0].devam, is[0].hazir], [IS, "Kargom nerede?", false, 0]);
    const sira = k.olaylar.map(x => x[0] + (x[1] && x[1].adim ? ":" + x[1].adim : ""));
    assert.ok(sira.indexOf("is") > sira.indexOf("adim:yonet") && sira.indexOf("is") < sira.indexOf("adim:sahne"), "plan yönetmenden sonra, sahnelerden önce");
    const sm = k.tip("mesaj").filter(m => m.adim === "sahne");
    assert.equal(sm[0].metin, S.MESAJ_BICIM[en ? "en" : "tr"].sohbet[0], "sahne mesajı biçime göre");
    assert.ok(k.tip("mesaj").filter(m => m.adim === "yonet").every(m => S.MESAJ[en ? "en" : "tr"].yonet.includes(m.metin)), "öteki aşamalar genel");
    assert.ok(st.istekler.filter(i => i.yol === S.YOL.is).length >= 2, "/pro/is birden çok okundu");
  }
  // biçimsiz (eski) proje → genel sahne mesajı; yeni koşu biçimi sıfırlar
  const k2 = kur({ f: sunucu().f, simdi: () => 1 });
  await k2.s.baslat({ istem: "abc" });
  assert.equal(k2.tip("mesaj").find(m => m.adim === "sahne").metin, S.MESAJ.tr.sahne[0]);
});

test("vpux28 G16: kaldığı yerden sürmede 'is' olayı /pro/is'teki kayıtlı projeden (devam:true, hazir = biten sahne); sahne/tur dışında olay yok", async () => {
  const depoIs = () => depoYap({ [S.DEPO_ANAHTAR]: JSON.stringify({ is_id: IS, zaman: 0 }) });
  // sahne aşamasında, 1 sahne bitmiş
  const a = sunucu(); a.st.kodlar.kapak = "sahne(function (c, t, y) { });";
  const k = kur({ f: a.f, depo: depoIs(), simdi: () => 1000 });
  await k.s.devam();
  const is = k.tip("is");
  assert.equal(is.length, 1, "tek olay (sonraki /pro/is okumaları üretmez)");
  assert.deepEqual([is[0].is_id, is[0].devam, is[0].hazir, is[0].proje.tohum], [IS, true, 1, 77]);
  const sira = k.olaylar.map(x => x[0] + (x[1] && x[1].adim ? ":" + x[1].adim : ""));
  assert.ok(sira.indexOf("adim:devam") < sira.indexOf("is") && sira.indexOf("is") < sira.indexOf("adim:sahne"), sira.join());
  // tur aşamasında: hepsi bitmiş
  const b = sunucu(); b.st.durum = "tur"; b.st.tur_no = 1;
  for (const id of ["kapak", "cevap_1", "kapanis"]) b.st.kodlar[id] = "sahne(function (c, t, y) { });";
  const k2 = kur({ f: b.f, depo: depoIs(), simdi: () => 1000 });
  await k2.s.devam();
  assert.deepEqual(k2.tip("is").map(x => [x.devam, x.hazir]), [[true, 3]]);
  // iş zaten bitmiş (sonuç yeniden gösterilir) → plan olayı yok
  const c = sunucu({ ozel: (yol) => (yol === S.YOL.is ? js({ ok: true, is_id: IS, durum: "bitti", tur_no: 2, tur_max: 3, proje: PROJE, sahneler: sahneler("sahne(function(){})"), deneme_hak: 0 }) : null) });
  const k3 = kur({ f: c.f, depo: depoIs(), simdi: () => 1000 });
  await k3.s.devam();
  assert.equal(k3.tip("is").length, 0);
  assert.equal(k3.tip("son").length, 1);
});

test("vpux28 Y4: denetimden geçmeyen yönetmen yanıtında 'is' olayı proje null (metin arayüze gitmez)", async () => {
  const sv = dntSunucu();
  const { s, tip } = kur({ f: sv.f });
  await s.baslat({ istem: "Kahve mi çay mı", bicim: "ikili_sec" });
  assert.deepEqual(tip("is").map(x => [x.is_id, x.proje, x.devam]), [[IS, null, false]]);
  assert.equal(JSON.stringify(tip("is")).includes("ornek.com"), false);
});

test("vpux28 inceleme 6: biçim mesajları doğal dil — EN 'call to follow/comment' (follow call/comment call yok), TR 'okuma' jargonu yok", () => {
  const en = Object.values(S.MESAJ_BICIM.en).flat().join(" "), tr = Object.values(S.MESAJ_BICIM.tr).flat().join(" ");
  assert.ok(!/follow call|comment call|each reading/.test(en), en);
  assert.ok(en.includes("the call to follow") && en.includes("the call to comment"));
  assert.ok(!/okuma/i.test(tr), tr);
  assert.equal(S.MESAJ_BICIM.tr.ilk_ne_gordun[1], "Her olası cevabın sahnesi hazırlanıyor.");
  assert.equal(S.MESAJ_BICIM.en.ilk_ne_gordun[1], "Preparing a scene for each possible answer.");
});

/* ---- vpux211 (B2.3): yönetmen onarım turu — bekleme cümlesi ---- */
test("vpux211: ADIM/MESAJ 'onarim' TR/EN — 'Plan biçimin kurallarına göre düzeltiliyor'; mesajListe onarim → MESAJ.onarim; kod/jargon ve hak/kredi sözü yok", () => {
  assert.equal(S.ADIM.tr.onarim, "Plan biçimin kurallarına göre düzeltiliyor");
  assert.equal(S.ADIM.en.onarim, "Fixing the plan to fit the format’s rules");
  assert.equal(S.MESAJ.tr.onarim.length, 2);
  assert.deepEqual(S.mesajListe("onarim", "ikili_sec", false), S.MESAJ.tr.onarim, "biçim mesajı yalnız sahne aşamasında");
  assert.deepEqual(S.mesajListe("onarim", null, true), S.MESAJ.en.onarim);
  for (const t of [S.ADIM.tr.onarim, S.ADIM.en.onarim, ...S.MESAJ.tr.onarim, ...S.MESAJ.en.onarim]) {
    assert.doesNotMatch(t, /hak|kredi|ücret|credit|charge|free|denetim|VP-|onarım|_|'/i, t);
  }
});

test("vpux211: yönetmen akışında bekle onarim:1 → bir kez 'onarim' adımı (+ mesajı), sonra sahneler; onarımsız akışta adım yok", async () => {
  const yonet = ndj({ t: "bekle", kar: 0 }, { t: "bekle", kar: 300 }, { t: "bekle", kar: 0, onarim: 1 }, { t: "bekle", kar: 120, onarim: 1 }, { t: "bekle", kar: 900, onarim: 1 },
    { t: "son", durum: 200, is_id: IS, proje: PROJE });
  const k = kur({ f: sunucu({ ozel: yol => (yol === S.YOL.yonet ? yonet : null) }).f, simdi: () => 1 });
  const r = await k.s.baslat({ istem: "abc" });
  assert.equal(r.durum, "bitti");
  const ad = k.tip("adim").map(a => a.adim);
  assert.deepEqual(ad.slice(0, 3), ["yonet", "onarim", "sahne"], ad.join());
  assert.equal(ad.filter(a => a === "onarim").length, 1);
  const on = k.tip("adim").find(a => a.adim === "onarim");
  assert.equal(on.metin, S.ADIM.tr.onarim);
  const ms = k.tip("mesaj");
  assert.deepEqual(ms.slice(0, 3).map(m => m.adim), ["yonet", "onarim", "sahne"], "onarım cümlesi aşama değişince hemen; sahneye geçince sahne mesajı");
  assert.equal(ms[1].metin, S.MESAJ.tr.onarim[0]);
  // EN
  const k2 = kur({ f: sunucu({ ozel: yol => (yol === S.YOL.yonet ? ndj({ t: "bekle", onarim: 1 }, { t: "son", durum: 200, is_id: IS, proje: PROJE }) : null) }).f, en: true, simdi: () => 1 });
  await k2.s.baslat({ istem: "abc" });
  assert.equal(k2.tip("adim").find(a => a.adim === "onarim").metin, S.ADIM.en.onarim);
  assert.equal(k2.tip("mesaj").find(m => m.adim === "onarim").metin, S.MESAJ.en.onarim[0]);
  // onarımsız akış (bugünkü sunucu): onarim adımı yok
  const k3 = kur({ f: sunucu().f, simdi: () => 1 });
  await k3.s.baslat({ istem: "abc" });
  assert.equal(k3.tip("adim").some(a => a.adim === "onarim"), false);
});

test("vpux211: onarim:1 yalnız yönetmen adımında işlenir — sahne/sayfa akışındaki bekle satırı adımı değiştirmez", async () => {
  const k = kur({ f: sunucu({ ozel: (yol, g, st) => {
    if (yol === S.YOL.sahne) {
      st.kodlar[g.sahne] = "x";
      if (Object.keys(st.kodlar).length === 3) st.durum = "tur";
      return ndj({ t: "bekle", onarim: 1 }, { t: "son", durum: 200, sahne: g.sahne, kod: "x", yedek: false });
    }
    return null;
  } }).f, simdi: () => 1 });
  const r = await k.s.baslat({ istem: "abc" });
  assert.equal(r.durum, "bitti");
  assert.ok(k.tip("adim").some(a => a.adim === "sahne"));
  assert.equal(k.tip("adim").some(a => a.adim === "onarim"), false);
});

test("vpux211 sözleşme: gerçek worker — ilk plan kuralsız → aynı akışta onarım (onarim adımı), onarılmış planla 6 sahne → bitti; LLM 1 + 1 onarım + 6 + 2", async () => {
  const db = freshDb();
  const kotu = ikili(); kotu.sahneler.splice(3, 1); kotu.sahneler[1].sure_ms += 5000;   // 3. kutunun cevabı yok (cevap_yok)
  const llm = sahteFetch(akis(kotu), akis(), ...SAHNE_IDLER.map(() => sahneAkis()), elestiri(), elestiri({ puan: 9, bitti: true }));
  const w = workerFetch(db, llm.f);
  const { s, tip } = kur({ f: w.f, Pro: proYap(), jeton: () => tok("B") });
  const r = await s.baslat({ istem: "Pazarlama için 4 kutulu seç videosu", bicim: "ikili_sec", dil: "tr", sure_sn: 30 });
  assert.equal(tip("hata").length, 0, JSON.stringify(tip("hata")[0]));
  assert.equal(r.durum, "bitti");
  assert.deepEqual(r.sahneler.map(x => x.id), SAHNE_IDLER);
  const ad = tip("adim").map(a => a.adim);
  assert.deepEqual(ad.slice(0, 3), ["yonet", "onarim", "sahne"], ad.join());
  assert.equal(llm.istekler.length, 1 + 1 + 6 + 2);
  assert.equal(isOku(db, r.is_id).durum, "bitti");
  // ikisi de kuralsız → denetim taslağı ekranı (vpux23): sahnesiz, kodlar sunucudan
  const db2 = freshDb();
  const w2 = workerFetch(db2, sahteFetch(akis(kotu), akis(kotu)).f);
  const k2 = kur({ f: w2.f, Pro: proYap(), jeton: () => tok("B") });
  const r2 = await k2.s.baslat({ istem: "Pazarlama için 4 kutulu seç videosu", bicim: "ikili_sec" });
  assert.equal(r2.durum, "taslak");
  assert.equal(r2.taslak_neden, "denetim");
  assert.deepEqual(r2.denetim_kodlari, ["cevap_yok"]);
  assert.deepEqual(r2.sahneler, []);
  assert.equal(k2.tip("adim").filter(a => a.adim === "onarim").length, 1);
});

/* ---------- vpux214: kayıt listesi (Y2), açılış (Y9), Projeler uçları (GX5.1) ---------- */
const IS2 = "a".repeat(32), IS3 = "b".repeat(32), IS4 = "c".repeat(32);
const kayit = d => JSON.parse(d.m.get(S.DEPO_ANAHTAR) || "null");

test("vpux214 Y2: kayıt en çok 3 işlik liste (en yeni başta, 24 sa); eski tek nesne okunur; iptal/temizle yalnız o işi siler", async () => {
  /* eski biçim → tek satırlık liste, okurken yeni biçime yazılır */
  const d0 = depoYap({ [S.DEPO_ANAHTAR]: JSON.stringify({ is_id: IS, zaman: 0 }) });
  const k0 = kur({ f: async () => js({}), depo: d0, simdi: () => 1000 });
  assert.equal(k0.s.bekleyen(), IS);
  assert.deepEqual(k0.s.bekleyenler(), [IS]);
  assert.deepEqual(kayit(d0), [{ is_id: IS, zaman: 0 }]);
  /* bayat satır düşer, ötekisi kalır; 4. kayıt en eskiyi atar; aynı iş tekrar yazılırsa başa geçer (kopya yok) */
  const H = 3600e3;
  const d1 = depoYap({ [S.DEPO_ANAHTAR]: JSON.stringify([{ is_id: IS, zaman: 30 * H }, { is_id: IS2, zaman: 0 }, { is_id: "../x", zaman: 30 * H }]) });
  const k1 = kur({ f: async () => js({}), depo: d1, simdi: () => 30 * H });
  assert.deepEqual(k1.s.bekleyenler(), [IS], "24 saati geçen ve bozuk satır düştü");
  assert.deepEqual(kayit(d1).map(x => x.is_id), [IS]);
  k1.s.unut(IS);
  assert.equal(d1.m.has(S.DEPO_ANAHTAR), false, "liste boşalınca anahtar silinir");
  /* iki sekme (iki sürücü, tek depo): ikisi de kendi işini yazar, biri ötekini ezmez */
  const ortak = depoYap();
  let t = 1;
  const sunA = sunucu(), sunB = sunucu({ ozel: (yol) => (yol === S.YOL.yonet ? ndj({ t: "son", durum: 200, is_id: IS2, proje: PROJE }) : null) });
  const A = kur({ f: sunA.f, depo: ortak, simdi: () => t++ }), B = kur({ f: sunB.f, depo: ortak, simdi: () => t++ });
  const pa = A.s.baslat({ istem: "a" }), pb = B.s.baslat({ istem: "b" });
  const [ra] = await Promise.allSettled([pa, pb]);   // B'nin sahte sunucusu IS'e göre çizer: sonu önemsiz, kayıt yazıldı mı bakılır
  assert.equal(ra.value.durum, "bitti");
  assert.deepEqual(A.s.bekleyenler().sort(), [IS, IS2].sort(), "iki iş de kayıtlı");
  /* A'nın işi biter + temizle → yalnız A'nın kaydı düşer; B'ninki kalır */
  A.s.temizle();
  assert.deepEqual(B.s.bekleyenler(), [IS2]);
  /* temizle(is_id) ve iptal yalnız kendi işine dokunur */
  const d2 = depoYap({ [S.DEPO_ANAHTAR]: JSON.stringify([{ is_id: IS3, zaman: 5 }, { is_id: IS4, zaman: 4 }]) });
  const k2 = kur({ f: async () => js({}), depo: d2, simdi: () => 10 });
  k2.s.temizle(IS4);
  assert.deepEqual(k2.s.bekleyenler(), [IS3]);
  k2.s.iptal();   // bu koşunun işi yok → başka kayıt silinmez
  assert.deepEqual(k2.s.bekleyenler(), [IS3]);
  /* devam(is_id) verilen işi sürdürür (en yeniyi değil) */
  const d3 = depoYap({ [S.DEPO_ANAHTAR]: JSON.stringify([{ is_id: IS2, zaman: 9 }, { is_id: IS, zaman: 8 }]) });
  const s3 = sunucu(); s3.st.durum = "bitti"; s3.st.tur_no = 2;
  const k3 = kur({ f: s3.f, depo: d3, simdi: () => 10 });
  await k3.s.devam(IS).catch(() => {});
  assert.equal(s3.st.istekler[0].govde.is_id, IS);
});

test("vpux214 Y9: acilis() — biten iş doğrudan sonuç (bekleme yok), süren iş devam, 404 kayıt sessizce düşer, kayıt yoksa 'yok'", async () => {
  const durumlar = { [IS]: "bitti", [IS2]: "sahne", [IS3]: "yok", [IS4]: "taslak" };
  const f = async (u, init) => {
    const g = JSON.parse(init.body);
    const d = durumlar[g.is_id];
    if (d === "yok") return js({ ok: false, error: "not_found" }, 404);
    return js({ ok: true, is_id: g.is_id, durum: d, tur_no: 2, tur_max: 3, proje: PROJE, sahneler: sahneler("sahne(function(){});"), girdi_bicim: "oto", kabuk: "kp1?v=2" });
  };
  /* en yeni silinmiş (404) → düşer; sonraki biten → son (adım olayı yok: bekleme ekranı kurulmaz) */
  const d1 = depoYap({ [S.DEPO_ANAHTAR]: JSON.stringify([{ is_id: IS3, zaman: 9 }, { is_id: IS, zaman: 8 }]) });
  const k1 = kur({ f, depo: d1, simdi: () => 10 });
  const a1 = await k1.s.acilis();
  assert.equal(a1.tur, "son");
  assert.equal(a1.sonuc.is_id, IS);
  assert.equal(a1.sonuc.durum, "bitti");
  assert.equal(a1.sonuc.girdi_bicim, "oto");
  assert.equal(a1.sonuc.kabuk_surum, "kp1?v=2");
  assert.equal(a1.sonuc.kabuk.palet.bg, PROJE.palet.zemin);
  assert.equal(a1.sonuc.kabuk.tohum, 77);
  assert.equal(a1.sonuc.sahneler.length, 3);
  assert.deepEqual(k1.s.bekleyenler(), [IS], "404 kayıt düştü, biten kalır (Yeni Pro video'ya kadar)");
  assert.equal(k1.tip("adim").length, 0);
  assert.equal(k1.s.durum().sonuc.is_id, IS, "temizle()/yeniVideo için tutulur");
  /* süren iş (eskide olsa) önce: devam */
  const d2 = depoYap({ [S.DEPO_ANAHTAR]: JSON.stringify([{ is_id: IS4, zaman: 9 }, { is_id: IS2, zaman: 8 }]) });
  assert.deepEqual(await kur({ f, depo: d2, simdi: () => 10 }).s.acilis(), { tur: "devam", is_id: IS2 });
  /* ağ hatası → o iş devam yoluna (hata orada gösterilir) */
  const d3 = depoYap({ [S.DEPO_ANAHTAR]: JSON.stringify([{ is_id: IS, zaman: 9 }]) });
  assert.deepEqual(await kur({ f: async () => { throw new TypeError("ağ"); }, depo: d3, simdi: () => 10 }).s.acilis(), { tur: "devam", is_id: IS });
  /* kayıt yok / hepsi 404 */
  assert.deepEqual(await kur({ f, depo: depoYap(), simdi: () => 10 }).s.acilis(), { tur: "yok" });
  const d4 = depoYap({ [S.DEPO_ANAHTAR]: JSON.stringify([{ is_id: IS3, zaman: 9 }]) });
  assert.deepEqual(await kur({ f, depo: d4, simdi: () => 10 }).s.acilis(), { tur: "yok" });
  assert.equal(d4.m.has(S.DEPO_ANAHTAR), false);
  /* denetim taslağı: metin/sahne yok, kodlar */
  const fd = async () => js({ ok: true, durum: "taslak", taslak_neden: "denetim", proje: { baslik: "x", bicim: "burc_izgara" }, sahneler: [], denetim_kodlari: ["burc_isaret"], kabuk: null, girdi_bicim: "burc_izgara" });
  const r = await kur({ f: fd, depo: depoYap(), simdi: () => 10 }).s.sonuc(IS);
  assert.deepEqual(r.proje, { bicim: "burc_izgara" });
  assert.deepEqual(r.sahneler, []);
  assert.deepEqual(r.denetim_kodlari, ["burc_isaret"]);
  assert.equal(r.kabuk_surum, null);
  /* bitmemiş iş Projeler'den açılmaz: bitmedi */
  assert.deepEqual(await kur({ f, depo: depoYap(), simdi: () => 10 }).s.sonuc(IS2), { is_id: IS2, bitmedi: true, durum: "sahne" });
  await assert.rejects(kur({ f, depo: depoYap() }).s.sonuc(IS3), e => e.kod === "not_found");
  await assert.rejects(kur({ f, depo: depoYap() }).s.sonuc("../x"), e => e.kod === "not_found");
});

test("vpux214 inceleme 2: tekrar/revize yonet hatası kaynak işi kaynak_is olarak taşır (silinmiş kaynak 404 not_found); baslat taşımaz", async () => {
  const f = async () => js({ ok: false, error: "not_found" }, 404);
  const { s } = kur({ f, depo: depoYap(), simdi: () => 1 });
  await assert.rejects(s.tekrar(IS), e => e.kod === "not_found" && e.kaynak_is === IS && !e.is_id);
  await assert.rejects(s.revize(IS2, "daha kısa"), e => e.kod === "not_found" && e.kaynak_is === IS2);
  await assert.rejects(s.baslat({ istem: "Pazarlama için 4 kutulu seç videosu" }), e => e.kod === "not_found" && e.kaynak_is === undefined);
  await assert.rejects(s.tekrar("../x"), e => e.kod === "not_found" && e.kaynak_is === undefined, "geçersiz kimlik taşınmaz");
});

test("vpux214 GX5.1: liste(imlec) ve sil — bağımsız istek (iptal sonrası da), 404 silmede başarı, 409 suruyor hata, keepalive", async () => {
  const ist = [];
  let silYanit = () => js({ ok: true, is_id: IS, silindi: true });
  const f = async (u, init) => {
    const yol = u.replace(API, ""), g = JSON.parse(init.body);
    ist.push({ yol, g, init });
    if (yol === S.YOL.liste) return js({ ok: true, isler: [{ is_id: IS, durum: "bitti" }, { is_id: "../x" }, null], imlec: g.imlec ? null : "1_" + IS, saklama_gun: 30 });
    if (yol === S.YOL.sil) return silYanit();
    throw new Error(yol);
  };
  const depo = depoYap({ [S.DEPO_ANAHTAR]: JSON.stringify([{ is_id: IS, zaman: 9 }, { is_id: IS2, zaman: 8 }]) });
  const { s } = kur({ f, depo, simdi: () => 10 });
  s.iptal();   // D.iptal açıkken de liste/sil çalışır (bağımsız)
  const l = await s.liste();
  assert.deepEqual(l, { isler: [{ is_id: IS, durum: "bitti" }], imlec: "1_" + IS, saklama_gun: 30 });
  assert.deepEqual(ist[0].g, {});
  assert.equal((await s.liste("1_" + IS)).imlec, null);
  assert.deepEqual(ist[1].g, { imlec: "1_" + IS });
  assert.deepEqual(await s.sil(IS), { is_id: IS, silindi: true });
  assert.equal(ist[2].init.keepalive, undefined);
  assert.deepEqual(s.bekleyenler(), [IS2], "silinen iş tarayıcı kaydından da düşer");
  silYanit = () => js({ ok: false, error: "not_found" }, 404);
  assert.deepEqual(await s.sil(IS2, { keepalive: true }), { is_id: IS2, silindi: true }, "404 = zaten yok = başarı");
  assert.equal(ist[3].init.keepalive, true);
  silYanit = () => js({ ok: false, error: "suruyor" }, 409);
  await assert.rejects(s.sil(IS), e => e.kod === "suruyor" && e.http === 409);
  silYanit = () => js({ ok: false, error: "server" }, 500);
  await assert.rejects(s.sil(IS), e => e.kod === "server");
});
