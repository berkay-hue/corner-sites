// node --test src/aivideo-pro-surucu.test.mjs — F19-9: Viral Pro istemci sürücüsü (assets/aivideo-pro-surucu.js).
// Durum makinesi sahte sunucuya karşı (gerçek ağ/LLM yok); son bölümde aynı sürücü gerçek worker yollarına (generate + node:sqlite,
// sahte LLM akışı) bağlanır: istemci–sunucu sözleşmesi uçtan uca.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { denetleOnar } from "./aivideo-sahne-kontrol.js";
import { PRO_BICIM as VP28_BICIM, PRO_KANCA_ID, PRO_SINIR } from "./aivideo-pro-sema.js";
import {
  generate, d1, APP, freshDb, sahteFetch, akis, sahneAkis, F18, IP, tok, png, isOku, SAHNE_IDLER, ikili, r2Sahte, VARLIK_ANAHTAR,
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
  assert.deepEqual(Object.values(S.YOL), ["yonet", "is", "sahne", "imza", "sayfa", "geri", "liste", "sil", "metin"].map(x => "/gen/aivideo/pro/" + x));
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
  assert.deepEqual(yonet.govde, { istem: "Pazarlama için kutu seç", bicim: "ikili_sec", dil: "tr", sure_sn: 30, akis: true, arka: 1, arka_sahne: 1 });   // vpux35a arka: 1, vpux35b arka_sahne: 1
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
  assert.deepEqual(st.istekler[0].govde, { tekrar: IS, akis: true, arka: 1, arka_sahne: 1 });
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
  const r = await s.baslat({ istem: "Bu hafta denenecek 4 pazarlama taktiği", bicim: "ikili_sec", dil: "tr", sure_sn: 30 });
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

test("vpux44 sözleşme: kp1 ölçümünde çalışma anı hatası → /pro/imza (onar: 1) Opus'tan önce Sonnet yeniden yazımı → 'onar' adımı → aynı tur yeni kodla yeniden çizilir → imza → eleştiri yeni kodu puanlar", async () => {
  const db = freshDb();
  const { sahteKod } = await import("./aivideo-sahne-istem.js");
  const YENI = sahteKod.replace("var n=12", "var n=17");
  const llm = sahteFetch(akis(), ...SAHNE_IDLER.map(() => sahneAkis()), sahneAkis(YENI), elestiri({ puan: 9, bitti: true }));
  const w = workerFetch(db, llm.f);
  const Pro = proYap();
  const ilk = Pro.temasSayfasi;
  // ilk çizim: cevap_2 kp1'de çalışma hatası verdi (host 'yedek' calisma); sonraki çizim temiz
  Pro.temasSayfasi = async (...a) => { const t = await ilk(...a); return Pro.cagri.length === 1 ? { ...t, kareler: [], olcum: [{ s: "cevap_2", kare: 2, n: "calisma" }] } : t; };
  const { s, tip } = kur({ f: w.f, Pro, jeton: () => tok("B") });
  const r = await s.baslat({ istem: "Bu hafta denenecek 4 pazarlama taktiği", bicim: "ikili_sec", dil: "tr", sure_sn: 30 });
  assert.equal(tip("hata").length, 0, JSON.stringify(tip("hata")[0]));
  assert.deepEqual([r.durum, r.tur], ["bitti", 1], "kapı turu harcamaz");
  assert.equal(Pro.cagri.length, 2, "aynı tur iki kez çizildi");
  assert.equal(Pro.cagri[1].sahneler.find(x => x.id === "cevap_2").kod, YENI, "ikinci çizim yeni kodla");
  assert.equal(llm.istekler.length, 1 + 6 + 1 + 1);
  assert.equal(llm.istekler[7].body.model, "claude-sonnet-5-5");
  assert.ok(llm.istekler[8].body.messages[0].content[1].text.includes(YENI), "Opus yeni kodu görür");
  const adimlar = tip("adim").map(a => a.adim);
  const i = adimlar.indexOf("onar");
  assert.ok(i > 0 && adimlar[i - 1] === "imza" && adimlar[i + 1] === "yeniciz", adimlar.join(","));
  assert.equal(tip("adim")[i].metin, "Sorunlu sahneler yeniden yazılıyor");
  assert.equal(tip("adim")[i + 1].metin, "Yeni sahneler çiziliyor", "inceleme 4: yeniden çizim ayrı adım (liste geri gitmez)");
  assert.equal(adimlar.filter(a => a === "temas").length, 1, "temas adımı turda bir kez");
  assert.equal(r.sahneler.find(x => x.id === "cevap_2").kod, YENI);
  const imzalar = w.kayit.filter(k => k.yol.endsWith("/imza"));
  assert.equal(imzalar.length, 2);
  assert.equal(isOku(db, r.is_id).durum, "bitti");
});

test("vpux44 sürücü: imza gövdesi onar: 1 + akis: true; yeniden çizimden sonra onar: 2; eski sunucu (alanı yok sayar, imza döner) ile akış eskisi; yeniden_ciz en çok iki kez izlenir (üçüncü istekte onar yok)", async () => {
  const { st, f } = sunucu();
  const { s } = kur({ f });
  await s.baslat({ istem: "Pazarlama için kutu seç", bicim: "ikili_sec", dil: "tr", sure_sn: 30 });
  const im = st.istekler.filter(i => i.yol === S.YOL.imza);
  assert.ok(im.every(i => i.govde.onar === 1 && i.govde.akis === true));
  assert.deepEqual(Object.keys(im[0].govde.kurallar), ["kare", "cizilemeyen", "red", "boyut", "sahne"]);
  // savunma: sunucu hep yeniden_ciz derse (yeni sunucu onar: 2'de demez) en çok 2 yeniden çizim (toplam 3), sonra onar alanı gitmez → imza
  const onarlar = [];
  const b = sunucu({ puanlar: [9], ozel: (yol, govde) => {
    if (yol !== S.YOL.imza) return null;
    onarlar.push(govde.onar);
    if (govde.onar) return js({ ok: true, yeniden_ciz: true, onarilan: ["kapak"], sahneler: [{ id: "kapak", kod: "sahne(function (c, t, y) { /* yeni */ });", yedek: false }] });
    return js({ ok: true, imza: "e".repeat(64) });
  } });
  const k = kur({ f: b.f });
  const r = await k.s.baslat({ istem: "Pazarlama için kutu seç", bicim: "ikili_sec", dil: "tr", sure_sn: 30 });
  assert.deepEqual(onarlar, [1, 2, undefined]);
  assert.equal(k.Pro.cagri.length, 3);
  assert.match(k.Pro.cagri[1].sahneler[0].kod, /yeni/);
  assert.deepEqual(k.tip("adim").map(a => a.adim).filter(a => a === "temas" || a === "yeniciz"), ["temas", "yeniciz", "yeniciz"]);
  assert.equal(r.durum, "bitti");
});

test("vpux44 inceleme 3: kapı başka istekte sürerken /pro/imza 409 suruyor → bekle + /is (hâlâ bu tur) → aynı çizimle yeniden sorulur; yeniden çizim yok, eski çizime imza istenmez", async () => {
  let kapiSuruyor = 1;
  const { st, f } = sunucu({ puanlar: [9], ozel: (yol) => (yol === S.YOL.imza && kapiSuruyor-- > 0 ? js({ ok: false, error: "suruyor", adim: "kapi" }, 409) : null) });
  const { s, tip, uykular, Pro } = kur({ f });
  const r = await s.baslat({ istem: "Pazarlama için kutu seç", bicim: "ikili_sec", dil: "tr", sure_sn: 30 });
  assert.equal(r.durum, "bitti");
  assert.equal(tip("hata").length, 0);
  assert.ok(uykular.includes(25000));
  assert.equal(Pro.cagri.length, 1, "temas sayfası bir kez çizilir");
  const im = st.istekler.filter(i => i.yol === S.YOL.imza);
  assert.equal(im.length, 2);
  assert.deepEqual([im[0].govde.onar, im[1].govde.onar, im[1].govde.sha256], [1, 1, im[0].govde.sha256], "aynı çizim, kapının sonucunu görmemiş (onar 1)");
  const i1 = st.istekler.indexOf(im[0]), i2 = st.istekler.indexOf(im[1]);
  assert.ok(st.istekler.slice(i1 + 1, i2).some(x => x.yol === S.YOL.is), "bekleme ile imza arasında /is");
  const ad = tip("adim").map(a => a.adim);
  assert.equal(ad[ad.indexOf("bekle") + 1], "imza", "bekleme sonrası imza adımına döner");
});

test("sözleşme: üye (Pro kapalı) → yonet 404 → not_found; tavan_video → taslak sonucu", async () => {
  const db = freshDb();
  const w = workerFetch(db, async () => { throw new Error("LLM çağrılmamalı"); });
  const S0 = S.olustur({ api: API, fetch: w.f, jeton: () => tok("A"), Pro: proYap() });
  await assert.rejects(S0.baslat({ istem: "Bu hafta denenecek 4 pazarlama taktiği" }), e => e.kod === "not_found" && e.http === 404);
  // video tavanı çok düşük: yönetmen sonrası ilk sahne tahmini tavanı aşar → sahne 409 tavan_video → /is taslak → sonuç (hata değil)
  const db2 = freshDb();
  const llm = sahteFetch(akis());
  const w2 = workerFetch(db2, llm.f, { AIVIDEO_F18: F18({ acik: "", tavan: 0.2 }) });
  const { s, tip } = kur({ f: w2.f, Pro: proYap(), jeton: () => tok("B") });
  const r = await s.baslat({ istem: "Bu hafta denenecek 4 pazarlama taktiği", bicim: "ikili_sec" });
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
  assert.deepEqual(S.kuralOlc(null), { kare: 0, cizilemeyen: [], red: [], boyut: 0, sahne: [] });   // vpux44: sahne sayaçları
  assert.ok(JSON.stringify(S.kuralOlc({ kareler: Array(200).fill({ k: 1, sahne: "y".repeat(99), durum: "yedek" }), red })).length < 8192);
});

test("vpux44 sürücü: kuralOlc sahne başı kp1 sayaçları (temasSayfasi olcum) — biçim, kırpma, ikon adı süzgeci; en kötü durumda bile ≤ 8 KB (sahne kayıtları sondan düşer)", () => {
  const o = S.kuralOlc({ kareler: [], red: [], olcum: [{ s: "cevap_2", kare: 2, ms: 3.4, ka: -5, iy: 1, ad: ["roket", "<x>", "çiçek", "kalkan"], at: 2, bos: 1, n: "calisma" }, null, 5] });
  assert.deepEqual(o.sahne, [{ s: "cevap_2", kare: 2, ms: 3, ka: 0, iy: 1, ad: ["roket", "kalkan"], at: 2, bos: 1, n: "calisma", kd: 0, uc: 0, ck: 0 }]);
  // vpux45: kp1?v=4 ölçüm ekleri (kd düşük kontrast, uc saat/zaman çizgisi çakışması, ck kapanışta CTA küçük) aynı sayaç süzgecinden
  const v45 = S.kuralOlc({ kareler: [], red: [], olcum: [{ s: "kapak", kare: 3, kd: 2.6, uc: "1", ck: -1 }, { s: "kapanis", kare: 1, ck: 1, kd: Infinity }] });
  assert.deepEqual(v45.sahne.map(x => [x.s, x.kd, x.uc, x.ck]), [["kapak", 3, 0, 0], ["kapanis", 0, 0, 1]]);
  const kotu = Array.from({ length: 40 }, (_, i) => ({ s: "s".repeat(39) + i, kare: 1e12, ms: 1e12, ka: 1e12, iy: 1e12, ad: ["a".repeat(40), "b".repeat(40), "c".repeat(40), "d".repeat(40), "e".repeat(40)], at: 1e12, bos: 1, n: "n".repeat(60), kd: 1e12, uc: 1e12, ck: 1e12 }));
  const kareler = Array.from({ length: 30 }, (_, i) => ({ k: i, sahne: "ğ".repeat(60), durum: "yedek" }));
  const red = Array.from({ length: 30 }, (_, i) => ({ id: "ş".repeat(60), hata: "h".repeat(40) }));
  const b = S.kuralOlc({ kareler, red, olcum: kotu, boyut: 1 });
  assert.ok(new TextEncoder().encode(JSON.stringify(b)).length <= 8000, "sunucu KURAL_MAX 8192 altında");
  assert.ok(b.sahne.length > 0 && b.sahne.length <= 24);
  assert.equal(b.sahne[0].ms, 1e9, "sayaç üst sınırı");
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
  const r = await s.baslat({ istem: "Bu hafta denenecek 4 pazarlama taktiği" });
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
  const r = await s.baslat({ istem: "Bu hafta denenecek 4 pazarlama taktiği", bicim: "ikili_sec", dil: "tr", sure_sn: 30 });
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
  const r2 = await k2.s.baslat({ istem: "Bu hafta denenecek 4 pazarlama taktiği", bicim: "ikili_sec" });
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
  await assert.rejects(s.baslat({ istem: "Bu hafta denenecek 4 pazarlama taktiği" }), e => e.kod === "not_found" && e.kaynak_is === undefined);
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
  assert.deepEqual(l, { isler: [{ is_id: IS, durum: "bitti" }], imlec: "1_" + IS, saklama_gun: 30, tur_max: 0 }, "vpux34: eski sunucu tur_max göndermez → 0");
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

// ---- vpux212 (B2.5): yedek kod biçim dalları — deneme biçimlerinin imzası yedek sahnede de kalır; sabit "Sohbet"/"..." yok ----
const { proSahneVeri } = await import("./aivideo-pro-sahne.js");
const { PRO_BICIM_BETA, PRO_DUZEN } = await import("./aivideo-pro-sema.js");
const { PRO_BURC, PRO_MOTIF } = await import("./aivideo-pro-kutuphane-doc.js");
const { readFileSync } = await import("node:fs");
const vm = await import("node:vm");
const { execFileSync } = await import("node:child_process");
/* kp1 kabuğu (seyrek checkout'ta dosya yoksa depodaki HEAD sürümü; kp1 bu fazda değişmez) */
const KP1 = (() => {
  try { return readFileSync(new URL("../../apps/smc-sahne/public/kp1.html", import.meta.url), "utf8"); } catch (e) {
    return execFileSync("git", ["show", "HEAD:apps/smc-sahne/public/kp1.html"], { cwd: fileURLToPath(new URL(".", import.meta.url)), encoding: "utf8", maxBuffer: 8 << 20 });
  }
})();
/* Yedek kodu node:vm'de çalıştırır: tuval ve y.pro saplama, çağrılar kaydedilir. pro: { ad: dönüş } ile işlevin dönüşü değiştirilir
   (kp1 yanlış argümanda undefined döner). Dönen: [{ ad, a }] (ad 'P.burc', 'c.fillText' …) */
function ykCiz(kod, veri, o = {}) {
  let fn = null;
  vm.runInNewContext(kod, { sahne: f => { fn = f; } });
  assert.equal(typeof fn, "function");
  const cagri = [], kutu = Object.freeze({ x: 0, y: 0, w: 100, h: 100, agizX: 540, agizY: 1100 });
  const duz = a => JSON.parse(JSON.stringify(a, (k, v) => (v === undefined ? null : v)));   // vm dizileri bu alemin dizisine (deepEqual)
  const c = new Proxy({}, {
    get: (h, k) => (k === "measureText" ? s => ({ width: String(s).length * 30 }) : k in h ? h[k] : (...a) => { cagri.push({ ad: "c." + String(k), a }); }),
    set: (h, k, v) => { h[k] = v; if (k === "font") cagri.push({ ad: "c.font", a: [v] }); return true; },
  });
  const ozel = o.pro || {};
  const P = new Proxy({ ifadeler: ["notr", "mutlu"], burclar: [...PRO_BURC], motifler: [...PRO_MOTIF] }, {
    get: (h, k) => (k in h ? h[k] : (...a) => { cagri.push({ ad: "P." + String(k), a: duz(a) }); return k in ozel ? ozel[k] : kutu; }),
  });
  const r = (o.w || 1080) / 1080;   // kp1 önizleme/temas küçük tuvalde çizer: ölçüler w ile orantılı
  const y = { veri, palet: { bg: "#000000", fg: "#ffffff" }, pro: P, w: 1080 * r, h: 1920 * r, guvenli: { x: 80 * r, y: 200 * r, w: 920 * r, h: 1520 * r }, font: o.font,
    sure: o.sure || 4, aralik: (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a || 1))) };
  fn(c, o.t == null ? 1.5 : o.t, y);
  return cagri;
}
const ykP = l => l.filter(x => x.ad.startsWith("P.")).map(x => x.ad);
const ykYazi = l => l.filter(x => x.ad === "c.fillText").map(x => x.a[0]);
const ykVeri = (p, id) => proSahneVeri(p, id).veri;
// sahnenin kendi biçim + düzeniyle seçilen yedek kod (sürücünün sahneListe/tur yolu: sahneYedek)
const ykCizB = (b, v, o) => ykCiz(S.yedekKod(b, v && v.pro && v.pro.duzen), v, o);
const YK_PAL = { zemin: "#fff7e6", metin: "#1a1a1a", vurgu: "#ffb71b", ikincil: "#3a6ea5" };
const ykBos = { karakterler: [], yonerge: "", seslendirme: "" };
// aivideo-pro-beta.test.mjs örnekleri; olcek: sahne süreleri çarpanı (2 süre)
function ykBurc(olcek = 1, ad = ["Koç", "Boğa", "İkizler", "Yengeç", "Aslan", "Başak", "Terazi", "Akrep", "Yay", "Oğlak", "Kova", "Balık"]) {
  const k = ad.map((_, i) => `b${i + 1}`);
  const sahneler = [
    { id: "kapak", duzen: "izgara", sure_ms: 3000, ...ykBos, metinler: [{ rol: "baslik", metin: "Burcun ne alır?" }], karakterler: [...k], secenekler: k.map((_, i) => `s${i + 1}`) },
    ...[0, 1, 2, 3, 4, 5].map(j => ({ id: `ikili_${j + 1}`, duzen: "karakter", sure_ms: 1000, ...ykBos, metinler: [{ rol: "alt", metin: "Sepet doldu." }], karakterler: k.slice(j * 2, j * 2 + 2), secenekler: [`s${j * 2 + 1}`, `s${j * 2 + 2}`] })),
    { id: "son", duzen: "kapanis", sure_ms: 3000, ...ykBos, metinler: [{ rol: "cta", metin: "Burcunu yorumlara yaz." }], secenekler: [] },
  ].map(s => ({ ...s, sure_ms: s.sure_ms * olcek }));
  return { sema: "pro1", bicim: "burc_izgara", dil: "tr", baslik: "Burçlar indirim gününde", sure_ms: 12000 * olcek, tohum: 1, palet: { ...YK_PAL },
    karakterler: k.map((id, i) => ({ id, ad: ad[i], rol: "", ifade: "" })), secenekler: k.map((id, i) => ({ id: `s${i + 1}`, etiket: ad[i], karakter: id })),
    sahneler, kapanis: "Takip et.", aciklama: "", etiketler: [] };
}
function ykIlk(olcek = 1, sec = [["kus", "Kuş"], ["yuz", "Yüz"], ["agac", "Ağaç"]]) {
  return { sema: "pro1", bicim: "ilk_ne_gordun", dil: "tr", baslik: "İlk ne gördün?", sure_ms: 27000 * olcek, tohum: 4242, palet: { ...YK_PAL }, karakterler: [],
    secenekler: sec.map(([id, etiket]) => ({ id, etiket, karakter: "" })),
    sahneler: [
      { id: "kapak", duzen: "kapak", sure_ms: 4000, ...ykBos, metinler: [{ rol: "baslik", metin: "İlk ne gördün? Yorumlara yaz" }, ...sec.map(([, e]) => ({ rol: "secenek", metin: e }))], secenekler: sec.map(([id]) => id) },
      ...sec.map(([id, e], i) => ({ id: `cevap_${i + 1}`, duzen: "cevap", sure_ms: 6000, ...ykBos, metinler: [{ rol: "baslik", metin: `Önce ${e} gördüysen` }, { rol: "cevap", metin: "Ayrıntıları yakalarsın." }], secenekler: [id] })),
      { id: "son", duzen: "kapanis", sure_ms: 5000, ...ykBos, metinler: [{ rol: "cta", metin: "Sen ne gördün? Yorumla, kaydet." }], secenekler: [] },
    ].map(s => ({ ...s, sure_ms: s.sure_ms * olcek })), kapanis: "Takip et.", aciklama: "", etiketler: [] };
}
function ykMum(olcek = 1, n = 4, dil = "tr") {
  const sec = Array.from({ length: n }, (_, i) => `mum_${i + 1}`);
  return { sema: "pro1", bicim: "test", dil, baslik: "Bir mum seç", sure_ms: 14000 * olcek, tohum: 8, palet: { ...YK_PAL }, karakterler: [],
    secenekler: sec.map((id, i) => ({ id, etiket: `${i + 1}`, karakter: "" })),
    sahneler: [
      { id: "kapak", duzen: "kapak", sure_ms: 5000, ...ykBos, metinler: [{ rol: "baslik", metin: "Bir mum seç, yorumlara yaz" }], secenekler: [...sec] },
      { id: "sayac", duzen: "sayac", sure_ms: 4000, ...ykBos, metinler: [{ rol: "alt", metin: "3… 2… 1…" }], secenekler: [...sec] },
      { id: "son", duzen: "kapanis", sure_ms: 5000, ...ykBos, metinler: [{ rol: "cta", metin: "Cevaplar sonraki videoda, takip et." }], secenekler: [] },
    ].map(s => ({ ...s, sure_ms: s.sure_ms * olcek })), kapanis: "Takip et.", aciklama: "", etiketler: [] };
}

test("vpux212 B2.5: yedekKod her biçim × düzende sunucu denetiminden onarımsız geçer, kp1 YASAK_SOZ/YASAK_BICIM'e takılmaz; deneme biçiminde sahne kodu eski tek koddan küçük (temas 40 KB bütçesi); her deneme biçiminin dalı var (Y7 parite)", () => {
  const blok = KP1.match(/var YASAK_SOZ = \[([\s\S]*?)\];/)[1].replace(/\/\*[\s\S]*?\*\//g, "");
  const yasak = [...blok.matchAll(/'([^']+)'/g)].map(m => m[1]);
  assert.ok(yasak.length > 60);
  const kRe = new RegExp(`\\b(${yasak.join("|")})\\b`);
  const kBicim = new Function(`return ${KP1.match(/var YASAK_BICIM = (\/.*\/);\n/)[1]}`)();
  for (const b of ["", "bilinmeyen", ...VP28_BICIM]) for (const d of ["", "bilinmeyen", ...PRO_DUZEN]) {
    const kod = S.yedekKod(b, d), r = denetleOnar(kod), ad = b + "/" + d;
    assert.equal(r.ok, true, ad + " " + JSON.stringify(r).slice(0, 200));
    assert.equal(r.onarim, undefined, ad);
    assert.equal(r.kod, kod, ad);
    assert.equal(kRe.exec(kod), null, "kp1 yasak söz " + ad);
    assert.equal(kBicim.exec(kod), null, "kp1 yasak biçim " + ad);
    assert.ok(!/^\s/m.test(kod), "girinti atıldı (kod bütçesi) " + ad);
    assert.equal(S.yedekKod(b, d), kod, "aynı girdi aynı kod " + ad);
    // vpux41: "an" yalnız konu biçiminin düzeni (deneme biçimlerinde bilinmeyen düzen gibi genel dala düşer; yönetmen onu deneme biçiminde yazmaz)
    if (PRO_BICIM_BETA.includes(b) && PRO_DUZEN.includes(d) && d !== "an") assert.ok(Buffer.byteLength(kod) <= 3002, ad + " " + Buffer.byteLength(kod));
    else if (b === "konu" && d === "madde") assert.ok(kod !== S.YEDEK_KOD && Buffer.byteLength(kod) <= 3002, "vpux33: konu × madde kendi dalı " + Buffer.byteLength(kod));
    else if (b === "konu" && d === "an") assert.ok(kod !== S.YEDEK_KOD && Buffer.byteLength(kod) <= 3002, "vpux42: konu × an kendi dalı " + Buffer.byteLength(kod));
    else if (!PRO_BICIM_BETA.includes(b)) assert.equal(kod, S.YEDEK_KOD, "deneme biçimi değil: bugünkü genel kod " + ad);
  }
  assert.ok(Buffer.byteLength(S.YEDEK_KOD) <= 3300, "genel kod büyümedi: " + Buffer.byteLength(S.YEDEK_KOD));
  for (const b of ["", "bilinmeyen", "ikili_sec", "sohbet", null, 7]) assert.equal(S.yedekKod(b, "kapak"), S.YEDEK_KOD, String(b));
  const imza = { burc_izgara: [["izgara", "P.burcIzgara("], ["karakter", "P.burc("]], ilk_ne_gordun: [["kapak", "P.ilkGor("], ["cevap", "P.ilkGor("]], test: [["kapak", "P.mum("], ["sayac", "P.mum("]] };
  assert.deepEqual(Object.keys(imza), [...PRO_BICIM_BETA], "her deneme biçiminin bir dalı var");
  for (const [b, l] of Object.entries(imza)) for (const [d, x] of l) {
    assert.ok(S.yedekKod(b, d).includes(x), b + " " + d + " " + x);
    assert.equal(S.YEDEK_KOD.includes(x), false, "genelde yok: " + x);
    assert.equal(S.yedekKod(b, "kapanis").includes(x), false, "kapanışta dal yok: " + b);
  }
  // düzene göre yalnız gereken genel dal: burç karakter sahnesinde sohbet/kafes kodu yok
  assert.equal(/P\.sohbet|P\.kafes|P\.skor/.test(S.yedekKod("burc_izgara", "karakter")), false);
  assert.ok(S.yedekKod("burc_izgara", "izgara").includes("P.kafes("), "ızgara çizilemezse kafes yedeği");
  assert.equal(S.yedekKod("hasOwnProperty", "kapak"), S.YEDEK_KOD, "nesne anahtarı biçim sayılmaz");
  assert.equal(S.yedekKod("test", "hasOwnProperty"), S.yedekKod("test", ""), "nesne anahtarı düzen sayılmaz");
});

test("vpux212 B2.5: sahneListe ve tur sonucu yedek kodu sahnenin biçim ve düzenine göre seçer (veri.pro.bicim, veri.pro.duzen); kodlu sahne değişmez", () => {
  const L = S.sahneListe([
    { id: "a", sure: 4, kod: null, veri: { pro: { bicim: "test", duzen: "kapak" } } },
    { id: "b", sure: 4, kod: null, veri: { pro: { bicim: "burc_izgara", duzen: "karakter" } } },
    { id: "c", sure: 4, kod: null, veri: { pro: { bicim: "ikili_sec", duzen: "secim" } } },
    { id: "d", sure: 4, kod: null, veri: {} },
    { id: "e", sure: 4, kod: "sahne(function(){})", veri: { pro: { bicim: "test" } } },
  ]);
  assert.deepEqual(L.map(s => s.kod === S.yedekKod(s.veri.pro && s.veri.pro.bicim, s.veri.pro && s.veri.pro.duzen)), [true, true, true, true, false]);
  assert.deepEqual([L[0].kod.includes("P.mum("), L[1].kod.includes("P.burc("), L[2].kod], [true, true, S.YEDEK_KOD]);
  assert.deepEqual(L.map(s => s.yedek), [true, true, true, true, false]);
  assert.equal(L[3].kod, S.YEDEK_KOD);
  assert.equal(L[4].kod, "sahne(function(){})");
  const src = readFileSync(YOL, "utf8");
  assert.ok(src.includes("return Object.assign({}, s, { kod: kod || sahneYedek(s, no.get(s.id)), yedek: !kod });"), "tur sonucunda da biçim + düzene göre (vpux33: madde sırası)");
  assert.equal((src.match(/kod \|\| YEDEK_KOD|: YEDEK_KOD,/g) || []).length, 0, "doğrudan genel koda düşen yol kalmadı");
});

test("vpux212 B2.5: burç ızgarası — kapakta P.burcIzgara (etiket kendi işaretinin hücresinde, sıra karışık gelse de), karakter sahnesinde iki karakter + P.burc rozeti ve adı (2 süre)", () => {
  for (const olcek of [1, 2.5]) {
    const p = ykBurc(olcek), kod = "burc_izgara";
    const k = ykCizB(kod, ykVeri(p, "kapak"), { sure: 3 * olcek });
    assert.deepEqual(ykP(k), ["P.burcIzgara"], "kafes değil " + olcek);
    const oz = k.find(x => x.ad === "P.burcIzgara").a[1];
    assert.deepEqual(oz.etiketler, p.secenekler.map(s => s.etiket));
    assert.ok(oz.alan.y > 200 && oz.alan.y + oz.alan.h <= 1720 + 1, "güvenli alanda");
    assert.ok(ykYazi(k).includes("Burcun ne alır?"), "başlık y.veri'den");
    const s1 = ykCizB(kod, ykVeri(p, "ikili_1"), { sure: olcek });
    assert.deepEqual(ykP(s1), ["P.karakter", "P.burc", "P.karakter", "P.burc", "P.balon"], olcek);
    assert.deepEqual(s1.filter(x => x.ad === "P.burc").map(x => x.a[1]), [0, 1], "Koç, Boğa");
    assert.deepEqual(ykYazi(s1), ["Koç", "Boğa"], "işaretin altında ad");
    assert.equal(s1.find(x => x.ad === "P.balon").a[1], "Sepet doldu.", "balonda sahnenin kendi metni (proje başlığı değil)");
    assert.equal(s1.filter(x => x.ad === "P.karakter")[1].a[5].ayna, true, "ikinci karakter karşıya bakar");
  }
  // sıra karışık: Balık ilk seçenekse de balik hücresine (11) gider; burç adı olmayan etiketler boş hücrelere sırayla
  const ad = ["Balık", "Koç", "Müşteri", "Boğa", "İkizler", "Yengeç", "Aslan", "Başak", "Terazi", "Akrep", "Yay", "Kova"];
  const k = ykCizB("burc_izgara", ykVeri(ykBurc(1, ad), "kapak"));
  assert.deepEqual(k.find(x => x.ad === "P.burcIzgara").a[1].etiketler, ["Koç", "Boğa", "İkizler", "Yengeç", "Aslan", "Başak", "Terazi", "Akrep", "Yay", "Müşteri", "Kova", "Balık"]);
  // İngilizce adlar da eşlenir
  const en = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"].reverse();
  assert.deepEqual(ykCizB("burc_izgara", ykVeri(ykBurc(1, en), "kapak")).find(x => x.ad === "P.burcIzgara").a[1].etiketler, [...en].reverse());
  const s6 = ykCizB("burc_izgara", ykVeri(ykBurc(1, en), "ikili_1"));
  assert.deepEqual(s6.filter(x => x.ad === "P.burc").map(x => x.a[1]), [11, 10], "Pisces, Aquarius");
  // burç adı olmayan karakterde rozet yok, ad yine yazılır
  const tip = ["Fırsatçı", "Sepetçi", "Kararsız", "Hızlı", "Yavaş", "Kuponcu", "Sadık", "Meraklı", "Tasarrufçu", "Gösterişçi", "Planlı", "Son dakikacı"];
  const t1 = ykCizB("burc_izgara", ykVeri(ykBurc(1, tip), "ikili_1"));
  assert.deepEqual([ykP(t1).includes("P.burc"), ykYazi(t1)], [false, ["Fırsatçı", "Sepetçi"]]);
  // kp1 ızgarayı çizemezse (undefined) genel düzen: kafes
  const g = ykCizB("burc_izgara", ykVeri(ykBurc(), "kapak"), { pro: { burcIzgara: undefined } });
  assert.deepEqual(ykP(g), ["P.burcIzgara", "P.kafes"]);
  // kapanış bugünkü kapak kartı
  assert.deepEqual(ykP(ykCizB("burc_izgara", ykVeri(ykBurc(), "son"))), ["P.kapak"]);
});

test("vpux212 B2.5: İlk ne gördün — kapakta seçeneklerin motifleriyle P.ilkGor (id ya da etiket, TR/EN), seçenekler altta; cevapta o okumanın motifi vurgulu; eşleşme yoksa kus·yuz·agac (2 süre)", () => {
  const kod = "ilk_ne_gordun";
  for (const olcek of [0.5, 1]) {
    const p = ykIlk(olcek), k = ykCizB(kod, ykVeri(p, "kapak"), { sure: 4 * olcek });
    assert.deepEqual(ykP(k), ["P.ilkGor"], "düz kapak değil " + olcek);
    const ig = k.find(x => x.ad === "P.ilkGor");
    assert.deepEqual(ig.a[1].map(i => PRO_MOTIF[i]), ["kus", "yuz", "agac"]);
    assert.equal(ig.a[3].vurgu, -1, "kapakta vurgu yok");
    assert.equal(ig.a[3].alan.w, ig.a[3].alan.h, "kare alan");
    assert.deepEqual(ykYazi(k), ["İlk ne gördün? Yorumlara yaz", "Kuş · Yüz · Ağaç"]);
    const c2 = ykCizB(kod, ykVeri(p, "cevap_2"), { sure: 6 * olcek });
    assert.deepEqual(ykP(c2), ["P.ilkGor"]);
    assert.deepEqual([c2[c2.findIndex(x => x.ad === "P.ilkGor")].a[1].map(i => PRO_MOTIF[i]), c2.find(x => x.ad === "P.ilkGor").a[3].vurgu], [["yuz"], 0]);
    assert.deepEqual(ykYazi(c2), ["Önce Yüz gördüysen", "Ayrıntıları yakalarsın."], "rastgele karakter çizilmez");
    assert.deepEqual(ykP(ykCizB(kod, ykVeri(p, "son"))), ["P.kapak"]);
  }
  // etiketle (id eşleşmezse) ve İngilizce
  const en = ykCizB(kod, ykVeri(ykIlk(1, [["o1", "A bird"], ["o2", "Two faces"], ["o3", "Tree"], ["o4", "Kediler"]]), "kapak"));
  assert.deepEqual(en.find(x => x.ad === "P.ilkGor").a[1].map(i => PRO_MOTIF[i]), ["kus", "yuz", "agac", "kedi"]);
  // hiçbiri eşleşmezse algı resmi yine kurulur (en çok 3 motif), cevap sahnesinde resim yok, metin var
  const yok = ykIlk(1, [["o1", "Vazo"], ["o2", "Dalga"]]);
  assert.deepEqual(ykCizB(kod, ykVeri(yok, "kapak")).find(x => x.ad === "P.ilkGor").a[1].map(i => PRO_MOTIF[i]), ["kus", "yuz"]);
  const yc = ykCizB(kod, ykVeri(yok, "cevap_1"));
  assert.deepEqual([ykP(yc), ykYazi(yc)], [[], ["Önce Vazo gördüysen", "Ayrıntıları yakalarsın."]]);
  // "ay" / "ev" gibi kısa adlar yalnız tam kelimede (aynı, evet eşleşmez)
  assert.deepEqual(ykCizB(kod, ykVeri(ykIlk(1, [["o1", "Aynı şekil"], ["o2", "Evet ev"]]), "kapak")).find(x => x.ad === "P.ilkGor").a[1].map(i => PRO_MOTIF[i]), ["ev"]);
});

test("vpux212 B2.5: Mum seç — kapak ve sayaç sahnesinde seçenek sayısı kadar P.mum (1–2 satır, güvenli alanda), altında etiketi; sayaçta 'alt' metni; kapanış kapak kartı (2 süre)", () => {
  const kod = "test";
  for (const olcek of [1, 2]) {
    const p = ykMum(olcek), k = ykCizB(kod, ykVeri(p, "kapak"), { sure: 5 * olcek });
    assert.deepEqual(ykP(k), ["P.mum", "P.mum", "P.mum", "P.mum"], "kafes ya da düz metin değil " + olcek);
    const mm = k.filter(x => x.ad === "P.mum").map(x => x.a);
    assert.deepEqual(mm.map(a => a[4].tohum), [1, 2, 3, 4], "her mumun alevi ayrı");
    assert.ok(mm.every(a => a[1] > 80 && a[1] < 1000 && a[2] - a[3] / 2 > 200 && a[2] + a[3] / 2 < 1720), "güvenli alanda");
    assert.equal(new Set(mm.map(a => a[2])).size, 1, "4 mum tek satır");
    assert.deepEqual(ykYazi(k), ["1", "2", "3", "4", "Bir mum seç, yorumlara yaz"]);
    const sy = ykCizB(kod, ykVeri(p, "sayac"), { sure: 4 * olcek });
    assert.equal(ykP(sy).filter(x => x === "P.mum").length, 4);
    assert.equal(ykP(sy).includes("P.skor"), false, "sayacta anlamsız 100 skoru yok");
    assert.ok(ykYazi(sy).includes("3… 2… 1…"));
    assert.deepEqual(ykP(ykCizB(kod, ykVeri(p, "son"))), ["P.kapak"]);
  }
  const s8 = ykCizB(kod, ykVeri(ykMum(1, 8), "kapak")).filter(x => x.ad === "P.mum").map(x => x.a);
  assert.deepEqual([s8.length, new Set(s8.map(a => a[2])).size], [8, 2], "8 mum iki satır");
});

// vpux43: genel yedek sayaç sahnesi sunucunun veri.sayilar'ındaki gerçek sayıyı sayar (eskiden sayilar hep [] → 100); % sahne metinlerinden önek/sonek
function ykSayac(baslik, alt = "Altı ayda para kaybetti", bicim = "konu") {
  return { sema: "pro1", bicim, dil: "tr", baslik: "Day trade", sure_ms: 8000, tohum: 3, palet: { ...YK_PAL }, karakterler: [], secenekler: [],
    sahneler: [
      { id: "kapak", duzen: "kapak", sure_ms: 4000, ...ykBos, metinler: [{ rol: "baslik", metin: "Day trade" }], secenekler: [] },
      { id: "kanit", duzen: "sayac", sure_ms: 4000, ...ykBos, metinler: [{ rol: "baslik", metin: baslik }, { rol: "alt", metin: alt }], secenekler: [] },
    ], kapanis: "Takip et.", aciklama: "", etiketler: [] };
}
test("vpux43 yedek sayaç: veri.sayilar'daki gerçek sayı (%80 → 80, önek %), 80% → sonek, ondalık tek basamak; sayı yoksa sayaç yok (100 sayılmaz), başlık ortada", () => {
  for (const b of ["konu", "ikili_sec"]) {
    const k = ykCizB(b, ykVeri(ykSayac("%80'den fazlası", "Altı ayda para kaybetti", b), "kanit"));
    const sk = k.find(x => x.ad === "P.skor");
    assert.ok(sk, b);
    assert.deepEqual([sk.a[1], sk.a[3].onEk, sk.a[3].sonEk, sk.a[3].ondalik, sk.a[3].etiket], [80, "%", "", 0, "Altı ayda para kaybetti"], b);
    assert.ok(ykYazi(k).includes("%80'den fazlası"));
  }
  const s2 = ykCizB("konu", ykVeri(ykSayac("80% kaybeder"), "kanit")).find(x => x.ad === "P.skor").a;
  assert.deepEqual([s2[1], s2[3].onEk, s2[3].sonEk], [80, "", "%"]);
  // inceleme 5: % işareti alt satırda ("%80'i") — başlık yüzde içermese de sayaç önek % alır
  const s4 = ykCizB("konu", ykVeri(ykSayac("Yatırımcıların çoğu", "%80'i altı ayda kaybetti"), "kanit")).find(x => x.ad === "P.skor").a;
  assert.deepEqual([s4[1], s4[3].onEk, s4[3].sonEk], [80, "%", ""]);
  // inceleme 4: yalın yıl sayılmaz ("2024'te 1.200 firma" → 1200, "2.024" değil)
  const s5 = ykCizB("konu", ykVeri(ykSayac("2024'te 1.200 firma", "Geçen yıl"), "kanit")).find(x => x.ad === "P.skor").a;
  assert.deepEqual([s5[1], s5[3].onEk, s5[3].sonEk], [1200, "", ""]);
  const s3 = ykCizB("konu", ykVeri(ykSayac("2,5 kat daha hızlı"), "kanit")).find(x => x.ad === "P.skor").a;
  assert.deepEqual([s3[1], s3[3].ondalik, s3[3].onEk, s3[3].sonEk], [2.5, 1, "", ""]);
  const yok = ykCizB("konu", ykVeri(ykSayac("Çoğu kişi kaybeder", "Maliyetler sonrası"), "kanit"));
  assert.deepEqual(ykP(yok).filter(x => x === "P.skor"), [], "sayı yoksa 100 sayan sayaç yok");
  const by = yok.filter(x => x.ad === "c.fillText").find(x => x.a[0] === "Çoğu kişi kaybeder");
  assert.ok(by && by.a[2] > 1920 * 0.3, "başlık ortada: " + (by && by.a[2]));
  assert.ok(Buffer.byteLength(S.YEDEK_KOD) <= 3300);
});

test("vpux212 inceleme 2/7: ad eşlemesi tam ad ya da bilinen ek — 'Kocaman', 'Yayıncı', 'Boğaz', 'kusursuz', 'yüzde', 'category', 'start' eşleşmez; ekli adlar eşleşir; aynı burç ikinci kez hücre almaz", () => {
  const tip = ["Fırsatçı", "Kocaman sepet", "Kararsız", "Hızlı", "Yayıncı", "Kuponcu", "Sadık", "Meraklı", "Boğaz dostu", "Gösterişçi", "Planlı", "Son dakikacı"];
  const p = ykBurc(1, tip);
  assert.deepEqual(ykCizB("burc_izgara", ykVeri(p, "kapak")).find(x => x.ad === "P.burcIzgara").a[1].etiketler, tip, "burç adı yok: hepsi sırayla");
  for (const j of [1, 3, 5]) {
    const s1 = ykCizB("burc_izgara", ykVeri(p, `ikili_${j}`));
    assert.deepEqual([ykP(s1).includes("P.burc"), ykYazi(s1)], [false, tip.slice(j * 2 - 2, j * 2)], "rozet yok " + j);
  }
  const ekli = ["Koçlar", "Boğası", "İkizler'in", "Yengeçler", "Aslanı", "Başak", "Terazi", "Akrep", "Yay'ın", "Oğlak", "Kovanın", "Pisces"];
  assert.deepEqual(ykCizB("burc_izgara", ykVeri(ykBurc(1, [...ekli].reverse()), "kapak")).find(x => x.ad === "P.burcIzgara").a[1].etiketler, ekli, "ekli adlar kendi hücresinde");
  const cift = ["Koç", "Boğa", "Koç", "Yengeç", "Aslan", "Başak", "Terazi", "Akrep", "Yay", "Oğlak", "Kova", "Balık"];
  assert.deepEqual(ykCizB("burc_izgara", ykVeri(ykBurc(1, cift), "kapak")).find(x => x.ad === "P.burcIzgara").a[1].etiketler,
    ["Koç", "Boğa", "", "Yengeç", "Aslan", "Başak", "Terazi", "Akrep", "Yay", "Oğlak", "Kova", "Balık"], "ikinci Koç başka burcun hücresine düşmez");
  const mot = l => ykCizB("ilk_ne_gordun", ykVeri(ykIlk(1, l), "kapak")).find(x => x.ad === "P.ilkGor").a[1].map(i => PRO_MOTIF[i]);
  assert.deepEqual(mot([["o1", "Kusursuz"], ["o2", "Yüzde 50"], ["o3", "Kuşlar"]]), ["kus"]);
  assert.deepEqual(mot([["o1", "Category"], ["o2", "Start"], ["o3", "Stars"]]), ["yildiz"]);
  assert.deepEqual(mot([["o1", "Yüzük"], ["o2", "Yüzme"]]), ["kus", "yuz"], "eşleşme yok: varsayılan resim");
});

test("vpux212 inceleme 4/8: burç karakter sahnesinde iki karakter ayrık (güvenli alanın 0,24 / 0,76'sı, boy 0,42), ad sütunu kendi yarısında; balon başın üstünde (konum ust)", () => {
  const kar = { x: 0, y: 0, w: 100, h: 100, basX: 300, basY: 900, r: 60, agizX: 300, agizY: 930 };
  const s1 = ykCizB("burc_izgara", ykVeri(ykBurc(), "ikili_1"), { pro: { karakter: kar } });
  const k = s1.filter(x => x.ad === "P.karakter").map(x => x.a);
  assert.deepEqual(k.map(a => [Math.round(a[2]), Math.round(a[4])]), [[301, 638], [779, 638]]);
  assert.ok(k[1][2] - k[0][2] > k[0][4] * 0.7, "gövdeler değmez");
  const b = s1.find(x => x.ad === "P.balon").a;
  assert.deepEqual([b[2], b[3], b[4].konum], [300, 840, "ust"], "kuyruk başın tepesinde, balon üstte");
  const t1 = ykCizB("burc_izgara", ykVeri({ ...ykBurc(), sahneler: ykBurc().sahneler.map(s => (s.id === "ikili_1" ? { ...s, karakterler: ["b1"] } : s)) }, "ikili_1"));
  assert.deepEqual(t1.filter(x => x.ad === "P.karakter").map(x => [x.a[2], Math.round(x.a[4])]), [[540, 760]], "tek karakter ortada, eski boy");
});

test("vpux212 inceleme 5/6: kp1 mumu ya da algı resmini çizemezse düşüş (mumsuz etiket kalmaz; ilk ne gördün düz metin, rastgele karakter yok); sira yoksa kapak düzene göre", () => {
  const m = ykCizB("test", ykVeri(ykMum(), "kapak"), { pro: { mum: undefined } });
  assert.deepEqual([ykP(m), ykYazi(m)], [["P.mum", "P.mum", "P.mum", "P.mum", "P.kapak"], []], "mum çizilmezse genel kapak, etiket yok");
  const p = ykIlk(), ig = ykCizB("ilk_ne_gordun", ykVeri(p, "kapak"), { pro: { ilkGor: undefined } });
  assert.deepEqual([ykP(ig), ykYazi(ig)], [["P.ilkGor"], ["İlk ne gördün? Yorumlara yaz", "Kuş · Yüz · Ağaç"]]);
  assert.ok(ig.find(x => x.ad === "c.fillText").a[2] > 200 + 1520 * 0.3, "resim yoksa başlık ortada (düz metin düzeni)");
  const v = ykVeri(p, "cevap_2"), pro = { ...v.pro };
  delete pro.sira;
  const c2 = ykCizB("ilk_ne_gordun", { ...v, pro }).find(x => x.ad === "P.ilkGor").a;
  assert.deepEqual([c2[1].map(i => PRO_MOTIF[i]), c2[3].vurgu], [["yuz"], 0], "sira yok: cevap sahnesi kapak sayılmaz");
  const k0 = ykVeri(p, "kapak"), kp = { ...k0.pro };
  delete kp.sira;
  assert.equal(ykCizB("ilk_ne_gordun", { ...k0, pro: kp }).find(x => x.ad === "P.ilkGor").a[3].vurgu, -1, "sira yok: kapak düzeni kapak");
});

test("vpux212 GX0: yedek kodda sabit kullanıcı metni yok ('Sohbet', '...'); sohbet mesajsızsa telefon ekranı yok, başlık yazılır; başlık karakter adından; kapak metinsizse boş kalır", () => {
  for (const b of ["", ...VP28_BICIM]) for (const d of ["", ...PRO_DUZEN]) {
    const kod = S.yedekKod(b, d);
    assert.equal(/"Sohbet"|"\.\.\."|"Chat"/.test(kod), false, b + "/" + d);
  }
  const kod = S.YEDEK_KOD, pro = (ek) => ({ baslik: "Proje", metinler: [], etiketler: [], sayilar: [], pro: { duzen: "sohbet", sira: 1, bicim: "sohbet", metinler: [], secenekler: [], karakterler: [], ...ek } });
  const a = ykCiz(kod, pro({ metinler: [{ rol: "baslik", metin: "Pazartesi" }] }));
  assert.deepEqual([ykP(a), ykYazi(a)], [[], ["Pazartesi"]], "mesaj yoksa sohbet ekranı ve '...' yok");
  const b = ykCiz(kod, pro({ metinler: [{ rol: "gelen", metin: "Rapor hazır mı?" }, { rol: "giden", metin: "Beş dakika" }], karakterler: [{ id: "k1", ad: "Selin", rol: "", ifade: "" }] }));
  const so = b.find(x => x.ad === "P.sohbet");
  assert.deepEqual([so.a[1].map(m => [m.yazi, m.ben]), so.a[3].baslik], [[["Rapor hazır mı?", false], ["Beş dakika", true]], "Selin"]);
  const b2 = ykCiz(kod, pro({ metinler: [{ rol: "gelen", metin: "Selam" }] }));
  assert.equal(b2.find(x => x.ad === "P.sohbet").a[3].baslik, "Proje", "karakter yoksa başlık y.veri.baslik");
  const b3 = ykCiz(kod, { pro: { duzen: "sohbet", metinler: [{ rol: "gelen", metin: "Selam" }] } });
  assert.equal(b3.find(x => x.ad === "P.sohbet").a[3].baslik, null, "hiç başlık yoksa sabit 'Sohbet' değil boş");
  const c = ykCiz(kod, { pro: { duzen: "kapak", metinler: [] } });
  assert.deepEqual([ykP(c), ykYazi(c)], [[], []], "metinsiz kapakta '...' yok");
  const e = ykCiz(kod, { etiketler: ["Kahve"], pro: { duzen: "kapak", metinler: [] } });
  assert.deepEqual(e.filter(x => x.ad === "P.kapak").map(x => x.a[1]), ["Kahve"], "kapak yazısı y.veri'den");
});

test("vpux212 B2.5: yedek kod yazı boyu ve elle ölçüler tuval genişliğiyle ölçeklenir (kp1 önizleme/temas küçük tuval); yazı ailesi y.font", () => {
  const p = ykBurc(), yazi = l => l.filter(x => x.ad === "c.font").map(x => x.a[0]);
  const b = ykCizB("burc_izgara", ykVeri(p, "kapak")), k = ykCizB("burc_izgara", ykVeri(p, "kapak"), { w: 360, font: "Inter" });
  assert.deepEqual([yazi(b)[0], yazi(k)[0]], ["700 64px sans-serif", "700 21px Inter"], "64 px × 360/1080");
  const s1 = ykCizB("burc_izgara", ykVeri(p, "ikili_1"), { w: 360 });
  assert.deepEqual(s1.filter(x => x.ad === "P.burc").map(x => x.a[4]), [50, 50], "rozet 150 × 1/3");
  const m = ykCizB("test", ykVeri(ykMum(), "kapak"), { w: 540 }).filter(x => x.ad === "P.mum").map(x => x.a);
  assert.ok(m.every(a => a[1] > 40 && a[1] < 500 && a[2] + a[3] / 2 < 860), "mumlar küçük tuvalin güvenli alanında");
  for (const [bc, d] of [["", "kapak"], ["ilk_ne_gordun", "cevap"], ["test", "sayac"]]) {
    const kod = S.yedekKod(bc, d);
    assert.equal(/c\.font = "700 " \+ bo \+/.test(kod), false, "ölçeksiz yazı boyu kalmadı " + bc);
  }
});

test("vpux216 GX3.4 sürücü: metin(is_id, [{yol, metin}]) → POST /pro/metin bağımsız istek; ret ProHata bad_input + ek { field, yol, kod }; /pro/is duzenlendi → sonuç metin_duzen (yalnız bilinen yol, tamsayı)", async () => {
  const sv = sunucu({ ozel: (yol, g) => {
    if (yol === S.YOL.metin) return g.metinler[0].metin.includes("x.co") ? js({ ok: false, error: "bad_input", field: "metin", yol: g.metinler[0].yol, kod: "baglanti" }, 400)
      : js({ ok: true, is_id: g.is_id, duzenlendi: true, metin_ozgun: { baslik: 12, "sahneler.0.metinler.0.metin": 9, kod: 4, "sahneler.1.metinler.0.metin": 0.5 }, metinler: g.metinler });
    if (yol === S.YOL.is) return js({ ok: true, is_id: IS, durum: "bitti", tur_no: 1, tur_max: 3, proje: PROJE, sahneler: sahneler("k"), duzenlendi: true, metin_ozgun: { baslik: 12 } });
    return null;
  } });
  const { s } = kur({ f: sv.f });
  const r = await s.metin(IS, [{ yol: "baslik", metin: "Yeni ad" }]);
  assert.deepEqual(r, { duzenlendi: true, metin_duzen: { ozgun: { baslik: 12, "sahneler.0.metinler.0.metin": 9 } }, metinler: [{ yol: "baslik", metin: "Yeni ad" }] });
  const ist = sv.st.istekler.filter(x => x.yol === S.YOL.metin);
  assert.deepEqual(ist[0].govde, { is_id: IS, metinler: [{ yol: "baslik", metin: "Yeni ad" }] });
  assert.equal(ist[0].init.signal, undefined, "koşudan bağımsız (iptal edilmez)");
  await assert.rejects(s.metin(IS, [{ yol: "baslik", metin: "x.co" }]), e => e.kod === "bad_input" && e.ek && e.ek.field === "metin" && e.ek.yol === "baslik" && e.ek.kod === "baglanti");
  const so = await s.sonuc(IS);
  assert.deepEqual(so.metin_duzen, { ozgun: { baslik: 12 } });
  assert.equal(S.metinDuzen({ duzenlendi: false, metin_ozgun: { baslik: 3 } }), null);
  assert.equal(S.metinDuzen({ duzenlendi: true, metin_ozgun: {} }), null);
  assert.equal(S.metinDuzen({ duzenlendi: true, metin_ozgun: { baslik: 401 } }), null);
});

// ---------------------------------------------------------------- vpux219: marka sesi özeti + marka_sesi bayrağı ----------------------------------------------------------------
test("vpux219 SR: markaOzet — yalnız bilinen ton kimlikleri (≤ 3, tekrar düşer) ve yasak kelime SAYISI; örnek ve kelimeler özetten çıkmaz; var/kismi/yok", () => {
  assert.deepEqual(S.MARKA_TON, ["samimi", "kurumsal", "esprili", "ogretici", "ilham", "net", "veri"]);
  const o = S.markaOzet({ sector: "SaaS", tones: ["net", "uydurma", "net", "samimi", "veri", "ilham"], samples: ["gizli örnek"], banned: ["ucuz", " ", "bedava", 3] });
  assert.deepEqual(o, { durum: "var", tonlar: ["net", "samimi", "veri"], yasak_n: 2 });
  assert.ok(!JSON.stringify(o).includes("ucuz") && !JSON.stringify(o).includes("gizli"));
  assert.deepEqual(S.markaOzet({ tones: [], banned: ["x"] }), { durum: "var", tonlar: [], yasak_n: 1 });
  assert.equal(S.markaOzet({ tones: [], banned: Array.from({ length: 40 }, (_, i) => "k" + i) }).yasak_n, 30);
  assert.deepEqual(S.markaOzet({ sector: "SaaS", tones: [], samples: [], banned: [] }), { durum: "kismi", tonlar: [], yasak_n: 0 });
  assert.equal(S.markaOzet({ sector: "", tones: [], samples: ["örnek"], banned: [] }).durum, "kismi");
  for (const v of [null, undefined, "x", {}, { tones: "samimi", banned: "ucuz" }, { sector: "", tones: [], samples: [" "], banned: [] }]) assert.equal(S.markaOzet(v).durum, "yok", JSON.stringify(v));
  // sunucu ton tablosuyla aynı kimlikler
  return import("./aivideo-pro-istem.js").then(m => assert.deepEqual(Object.keys(m.PRO_MARKA_TON), S.MARKA_TON));
});

test("vpux219 SR: markaSesi() → GET /app/voice (Bearer, credentials omit, gövdesiz); başarılı yanıt önbellekte, yenile:true yeniden okur; hata önbelleğe girmez; 401/ağ/bozuk JSON ProHata", async () => {
  const istek = [];
  let cevap = () => js({ ok: true, voice: { sector: "", tones: ["samimi"], samples: ["ö"], banned: ["ucuz", "bedava"], updated_at: 1 } });
  const f = async (u, init) => { istek.push({ u, init }); return cevap(); };
  const { s } = kur({ f });
  const o = await s.markaSesi();
  assert.deepEqual(o, { durum: "var", tonlar: ["samimi"], yasak_n: 2 });
  assert.equal(istek[0].u, API + "/app/voice");
  assert.equal(istek[0].init.method, "GET");
  assert.equal(istek[0].init.body, undefined);
  assert.equal(istek[0].init.credentials, "omit");
  assert.equal(istek[0].init.headers.authorization, "Bearer " + "J".repeat(43));
  assert.ok(istek[0].init.signal, "zaman aşımı sinyali");
  assert.equal(await s.markaSesi(), o, "aynı söz");
  assert.equal(istek.length, 1);
  cevap = () => js({ ok: true, voice: null });
  assert.deepEqual(await s.markaSesi({ yenile: true }), { durum: "yok", tonlar: [], yasak_n: 0 });
  assert.equal(istek.length, 2);
  // hata önbelleğe girmez
  cevap = () => js({ ok: false, error: "login_required" }, 401);
  await assert.rejects(s.markaSesi({ yenile: true }), e => e.name === "ProHata" && e.kod === "login_required" && e.http === 401);
  cevap = () => js({ ok: true, voice: { tones: ["net"], banned: [] } });
  assert.deepEqual((await s.markaSesi()).tonlar, ["net"], "hatadan sonra yeniden okur");
  assert.equal(istek.length, 4);
  // ağ hatası ve bozuk yanıt
  const { s: s2 } = kur({ f: async () => { throw new TypeError("ağ"); } });
  await assert.rejects(s2.markaSesi(), e => e.kod === "ag");
  const { s: s3 } = kur({ f: async () => new Response("<html>", { status: 502 }) });
  await assert.rejects(s3.markaSesi(), e => e.kod === "server" && e.http === 502);
});

test("vpux219 SR: baslat marka_sesi yalnız boolean ise gövdede (true/false); yoksa ya da başka tipse alan gitmez", async () => {
  for (const [ms, bek] of [[true, true], [false, false], [undefined, undefined], ["true", undefined], [1, undefined]]) {
    const { st, f } = sunucu();
    const { s } = kur({ f });
    await s.baslat({ istem: "Pazarlama için kutu seç", bicim: "ikili_sec", dil: "tr", sure_sn: 30, ...(ms !== undefined && { marka_sesi: ms }) });
    const g = st.istekler[0].govde;
    assert.equal(g.marka_sesi, bek, String(ms));
    assert.equal("marka_sesi" in g, bek !== undefined);
  }
});

test("vpux31a SR: MESAJ_BICIM.konu kanca → madde → kapanış (TR/EN); vpux33: yedekKod konu × madde kendi dalı (sıra numaralı), konu'nun öteki düzenleri genel kod", () => {
  assert.deepEqual(S.MESAJ_BICIM.tr.konu, ["Kanca ve açılış karesi kuruluyor.", "Her madde kendi sahnesine yerleşiyor.", "Kapanış ve takip çağrısı yerleşiyor."]);
  assert.deepEqual(S.MESAJ_BICIM.en.konu, ["Building the hook and the opening frame.", "Placing each point on its own scene.", "Placing the ending and the call to follow."]);
  assert.notEqual(S.yedekKod("konu", "madde"), S.yedekKod("konu", "metin"), "vpux33: madde kendi dalı");
  for (const d of ["kapak", "metin", "sayac", "kapanis", ""]) assert.equal(S.yedekKod("konu", d), S.YEDEK_KOD, "konu " + d + ": genel kod");
  assert.equal(S.yedekKod("sohbet", "madde"), S.YEDEK_KOD, "madde dalı yalnız konu biçiminde");
});

// ---- vpux33 (YOL vpux3 vpux33-3/4): yönetmenin yorumu (kanca + brif) ve yedek kodda konu × madde dalı ----
const KONU33 = (ek = {}) => ({
  bicim: "konu", baslik: "Satış ekibinin pazartesi hataları", kanca_tur: "hata",
  brif: { kitle: "B2B satış ekipleri", sorun: "Pazartesi toplantısı verimsiz geçiyor", aci: "Üç küçük alışkanlık haftayı kurtarır", vaat: "Toplantıyı yarıya indir" }, ...ek,
});
test("vpux33 SR yorum(proje): kanca yalnız bilinen B2B ailesi ('oyun' ve bilinmeyen gösterilmez), kitle ≤ 60 / açı ≤ 80 kod noktası, kontrol ve yön karakterleri atılır, tek satır; alan yoksa null (eski proje)", () => {
  assert.deepEqual(S.yorum(KONU33()), { kanca: "hata", kitle: "B2B satış ekipleri", aci: "Üç küçük alışkanlık haftayı kurtarır" });
  assert.deepEqual([...S.KANCA_ID], PRO_KANCA_ID.filter(k => k !== "oyun"), "sunucu PRO_KANCA_ID ile parite (oyun hariç)");
  assert.deepEqual(S.BRIF_MAX, { kitle: PRO_SINIR.BRIF_KITLE_MAX, aci: PRO_SINIR.BRIF_ACI_MAX }, "sunucu sınırı");
  assert.equal(S.yorum(KONU33({ kanca_tur: "oyun" })).kanca, null, "oyun kancası gösterilmez");
  assert.equal(S.yorum(KONU33({ kanca_tur: "bilinmeyen" })).kanca, null);
  assert.equal(S.yorum(KONU33({ kanca_tur: "hasOwnProperty" })).kanca, null, "nesne anahtarı kanca sayılmaz");
  assert.equal(S.yorum(KONU33({ brif: { kitle: "  B2B\n satış\u202e ekipleri\u0007 ", aci: "x" } })).kitle, "B2B satış ekipleri", "tek satır, kontrol ve yön karakteri yok");
  assert.equal(S.yorum(KONU33({ brif: { kitle: "ç".repeat(60), aci: "a".repeat(81) } })).kitle, "ç".repeat(60), "60 kod noktası sınırda geçer");
  assert.equal(S.yorum(KONU33({ brif: { kitle: "ç".repeat(61), aci: "a".repeat(81) } })).aci, "", "sınırı aşan alan gösterilmez");
  assert.deepEqual(S.yorum(KONU33({ brif: { kitle: 5, aci: ["x"] } })), { kanca: "hata", kitle: "", aci: "" }, "metin olmayan alan boş");
  for (const x of [null, undefined, "x", [], {}, { bicim: "sohbet" }, { brif: "x" }, { kanca_tur: "oyun", brif: {} }]) assert.equal(S.yorum(x), null, JSON.stringify(x));
  assert.deepEqual(S.yorum({ bicim: "ikili_sec", kanca_tur: "soru" }), { kanca: "soru", kitle: "", aci: "" }, "brif'siz proje: yalnız kanca");
});

const KONU33_L = () => [["kapak", 0], ["metin", 1], ["madde", 2], ["madde", 3], ["madde", 4], ["kapanis", 5]]
  .map(([duzen, sira]) => ({ id: "s" + sira, sure: 4, kod: null, veri: { pro: { bicim: "konu", duzen, sira, toplam: 6 } } }));
test("vpux33 SR: sahneListe konu madde sahnelerine sırayla 1, 2, 3 numaralı yedek verir (maddeNo; ilk/son sahne sayılmaz); tur sonucu aynı numara; numara koda sayı olarak gömülür", () => {
  const L = S.sahneListe(KONU33_L());
  assert.deepEqual(L.map(x => x.kod === S.YEDEK_KOD), [true, true, false, false, false, true]);
  assert.deepEqual(L.slice(2, 5).map(x => x.kod), [1, 2, 3].map(n => S.yedekKod("konu", "madde", n)));
  assert.deepEqual(L.slice(2, 5).map(x => /var no = (\d+),/.exec(x.kod)[1]), ["1", "2", "3"]);
  assert.deepEqual([...S.maddeNo(KONU33_L()).entries()], [["s2", 1], ["s3", 2], ["s4", 3]]);
  const ters = KONU33_L(); ters[5].veri.pro.duzen = "madde";
  assert.equal(S.maddeNo(ters).has("s5"), false, "son sahne madde yazılsa da sayılmaz (sunucu kuralı)");
  assert.equal(S.maddeNo([{ id: "a", veri: { pro: { bicim: "sohbet", duzen: "madde", sira: 1, toplam: 3 } } }]).size, 0, "yalnız konu");
  for (const n of [0, -1, 100, 1.5, "2", null]) assert.ok(S.yedekKod("konu", "madde", n).includes("var no = 0,"), "geçersiz numara 0: " + n);
  for (const n of [0, 1, 7, 99]) {
    const kod = S.yedekKod("konu", "madde", n), r = denetleOnar(kod);
    assert.equal(r.ok, true, n + " " + JSON.stringify(r).slice(0, 160));
    assert.equal(r.kod, kod, "onarımsız " + n);
    assert.equal(S.yedekKod("konu", "madde", n), kod, "önbellekli " + n);
  }
});

test("vpux33 SR: konu × madde yedek çizimi taşmasız — büyük numara vurgu renginde, çizgi, başlık (sıra eki tekrar çizilmez) ve alt yazı güvenli alanın içinde, satırlar birbirine binmez (1080 ve 360 px; numarasız da)", () => {
  const veri = (bas, alt) => ({ pro: { bicim: "konu", duzen: "madde", sira: 2, toplam: 6, metinler: [{ rol: "baslik", metin: bas }, { rol: "alt", metin: alt }] } });
  const uzun = "Pazartesi toplantısını gündemsiz başlatmak ekibin bütün haftasını yavaşlatır ve kimse neyin öncelik olduğunu bilmez ".repeat(2);
  for (const w of [1080, 360]) for (const no of [3, 0]) {
    const r = w / 1080, gy = 200 * r, gb = gy + 1520 * r;
    const L = ykCiz(S.yedekKod("konu", "madde", no), veri((no || 2) + ". " + uzun, uzun), { w });
    const yz = L.filter(x => x.ad === "c.fillText");
    const fontlar = L.filter(x => x.ad === "c.font").map(x => Number(/(\d+)px/.exec(x.a[0])[1]));
    if (no) {
      assert.equal(yz[0].a[0], String(no), "önce numara " + w);
      assert.equal(fontlar[0], Math.round(220 * r));
      assert.ok(yz[0].a[2] - 110 * r >= gy, "numaranın üstü güvenli alanda " + w);
    } else assert.equal(yz.some(x => /^\d+$/.test(x.a[0])), false, "numarasız: sayı çizilmez");
    const bas = yz.filter(x => x.a[0] !== String(no) || !no).filter(x => x.a[0] !== String(no));
    assert.ok(!bas.some(x => x.a[0].startsWith((no || 2) + ".")), "başlığın sıra eki atıldı " + no);
    const ys = bas.map(x => x.a[2]);
    assert.ok(ys.length >= 6, "başlık ve alt yazı satırları " + ys.length);
    for (let i = 1; i < ys.length; i++) assert.ok(ys[i] - ys[i - 1] >= 44 * r * 1.2 - 0.01, "satırlar binmez " + w + " " + i);
    assert.ok(Math.min(...ys) - 32 * r >= gy && Math.max(...ys) + 22 * r <= gb, "güvenli alan içinde " + w + " " + no);
  }
  assert.ok(S.yedekKod("konu", "madde", 1).includes('k.vurgu || k.fg || "white"'), "numara vurgu renginde (yoksa yazı rengi)");
});

test("vpux33 inceleme 4 SR: yedek çizim başlıktaki rakamı bozmaz — yalnız madde numarası + '.'/':' + boşluk atılır ('5–10 dakikalık', '1.5 saatlik', '3-5 kişilik' aynen; başka numara atılmaz)", () => {
  const veri = bas => ({ pro: { bicim: "konu", duzen: "madde", sira: 2, toplam: 6, metinler: [{ rol: "baslik", metin: bas }, { rol: "alt", metin: "Kısa" }] } });
  const ilk = (no, bas) => ykCiz(S.yedekKod("konu", "madde", no), veri(bas), { w: 1080 }).filter(x => x.ad === "c.fillText").map(x => x.a[0])
    .filter((x, i) => !(i === 0 && no && x === String(no)) && x !== "Kısa").join(" ");   // başlık satırları (sarılmış olabilir)
  for (const no of [1, 3, 5, 0]) for (const b of ["5–10 dakikalık toplantı kuralı", "1.5 saatlik demo yerine 20 dakika", "3-5 kişilik ekip yeter", "10 dakikada teklif"])
    assert.equal(ilk(no, b), b, no + " " + b);
  assert.equal(ilk(3, "3. Gündemi önceden gönder"), "Gündemi önceden gönder");
  assert.equal(ilk(3, "3: Gündemi önceden gönder"), "Gündemi önceden gönder");
  assert.equal(ilk(3, "2. Gündemi önceden gönder"), "2. Gündemi önceden gönder", "başka madde numarası atılmaz");
  assert.equal(ilk(0, "4. Gündemi önceden gönder"), "Gündemi önceden gönder", "numarasız: 1–2 basamak + nokta + boşluk");
  for (const n of [1, 42, 0]) assert.equal(denetleOnar(S.yedekKod("konu", "madde", n)).ok, true, "sunucu denetimi " + n);
});

// ---- vpux34 (YOL vpux34-2/3): yönetmendeki iş beklenir (çıkmaz yok), Projeler'den devam kaydeder, liste tur_max ----
test("vpux34 SR: kaldığı yerden sürmede iş 'yonetmen'de → 'yonet' adımı + 25 sn uyku + /pro/is; yönetmen bitince sahneler ve turlar (hata yok)", async () => {
  let oku = 0;
  const srv = sunucu({ ozel: (yol, g, st) => {
    if (yol !== S.YOL.is) return null;
    if (++oku <= 3) return js({ ok: true, is_id: IS, durum: "yonetmen", tur_no: 0, tur_max: 3, proje: null, sahneler: [], deneme_hak: 0 });
    return null;
  } });
  const k = kur({ f: srv.f, depo: depoIs(), simdi: () => 1 });
  const r = await k.s.devam();
  assert.equal(r.durum, "bitti");
  assert.deepEqual(k.uykular, [25000, 25000, 25000], "üç yönetmen okumasında üç bekleme");
  const adimlar = k.tip("adim").map(x => x.adim);
  assert.equal(adimlar[0], "devam");
  assert.equal(adimlar.filter(a => a === "yonet").length, 1, "yonet adımı bir kez (her okumada yeniden değil)");
  assert.ok(adimlar.indexOf("sahne") > adimlar.indexOf("yonet"));
  assert.equal(k.tip("hata").length, 0);
  assert.equal(k.tip("is").length, 1, "plan kartı yönetmen bitince bir kez (devam:true)");
  assert.equal(k.tip("is")[0].devam, true);
});

test("vpux34 SR: sunucu kesilen yönetmeni zaman aşımı arızasıyla kapatırsa 'ariza' (vpux24 hata sözleşmesi; is_id, projesiz işte deneme_hak yok); 24 beklemeden sonra hâlâ yönetmendeyse eski 'suruyor' (sonsuz bekleme yok)", async () => {
  let oku = 0;
  const kapanan = sunucu({ ozel: (yol) => (yol === S.YOL.is ? js({ ok: true, is_id: IS, durum: ++oku < 3 ? "yonetmen" : "ariza", ariza: "zaman", iade: 1, tur_no: 0, tur_max: 4, proje: null, sahneler: [], deneme_hak: 0 }) : null) });
  const k = kur({ f: kapanan.f, depo: depoIs(), simdi: () => 1 });
  await assert.rejects(k.s.devam(), e => e.kod === "ariza" && e.is_id === IS && e.metin === S.HATA.tr.ariza && !("deneme_hak" in e.ek));
  assert.equal(k.uykular.length, 2);
  const sonsuz = sunucu({ ozel: (yol) => (yol === S.YOL.is ? js({ ok: true, is_id: IS, durum: "yonetmen", tur_no: 0, tur_max: 4, proje: null, sahneler: [] }) : null) });
  const k2 = kur({ f: sonsuz.f, depo: depoIs(), simdi: () => 1, en: true });
  await assert.rejects(k2.s.devam(), e => e.kod === "suruyor" && e.metin === S.HATA.en.suruyor);
  assert.equal(k2.uykular.length, 24);
  assert.ok(24 * 25000 >= 2 * 300000, "bekleme yönetmen + onarım turunun kilit süresini aşar (sunucu kapatmış olur)");
  assert.equal(sonsuz.st.istekler.filter(i => i.yol === S.YOL.is).length, 25);
});

test("vpux34 SR: yönetmen beklemesinde iptal → 'iptal', yeni istek yok", async () => {
  let ac;
  const srv = sunucu({ ozel: (yol) => (yol === S.YOL.is ? js({ ok: true, is_id: IS, durum: "yonetmen", tur_no: 0, tur_max: 4, proje: null, sahneler: [] }) : null) });
  const k = kur({ f: srv.f, depo: depoIs(), simdi: () => 1, uyku: () => new Promise(r => { ac = r; }) });
  const p = k.s.devam();
  await new Promise(r => setTimeout(r, 0));
  const n = srv.st.istekler.length;
  k.s.iptal(); ac();
  await assert.rejects(p, e => e.kod === "iptal");
  assert.equal(srv.st.istekler.length, n);
});

test("vpux34 SR: devam(is_id) tarayıcı kaydından bağımsız (başka cihazda başlamış iş) ve kayıtta yoksa ekler; kayıttaki işin zamanı yenilenmez; kayıtsız devam() eski yol", async () => {
  const { st, f } = sunucu();
  st.durum = "tur"; st.tur_no = 1;
  for (const id of ["kapak", "cevap_1", "kapanis"]) st.kodlar[id] = "sahne(function (c, t, y) { });";
  const depo = depoYap();
  const k = kur({ f, depo, simdi: () => 5000 });
  assert.equal(k.s.bekleyen(), null);
  const r = await k.s.devam(IS);
  assert.equal(r.durum, "bitti");
  assert.equal(st.istekler[0].yol, S.YOL.is);
  assert.deepEqual(JSON.parse(depo.m.get(S.DEPO_ANAHTAR)), [{ is_id: IS, zaman: 5000 }]);
  // kayıtta olan iş: zaman aynı kalır (24 saatlik ömür açılıştan)
  const d2 = depoYap({ [S.DEPO_ANAHTAR]: JSON.stringify([{ is_id: IS, zaman: 100 }]) });
  st.durum = "tur"; st.tur_no = 1;
  await kur({ f, depo: d2, simdi: () => 9000 }).s.devam(IS);
  assert.deepEqual(JSON.parse(d2.m.get(S.DEPO_ANAHTAR)), [{ is_id: IS, zaman: 100 }]);
  // geçersiz kimlik → kayıttaki iş (yoksa null)
  assert.equal(await kur({ f, depo: depoYap(), simdi: () => 1 }).s.devam("../x"), null);
});

test("vpux34 SR: liste() sunucunun tur_max'ını taşır (1–9 tamsayı; yoksa ya da bozuksa 0); süren satırlar süzülmez", async () => {
  for (const [tm, bek] of [[4, 4], [undefined, 0], ["4", 4], [0, 0], [12, 0], [2.5, 0], [-1, 0]]) {
    const f = async () => js({ ok: true, isler: [{ is_id: IS, durum: "tur", tur_no: 2 }, { is_id: IS2, durum: "yonetmen", tur_no: 0 }], imlec: null, saklama_gun: 30, tur_max: tm });
    const l = await kur({ f }).s.liste();
    assert.equal(l.tur_max, bek, String(tm));
    assert.deepEqual(l.isler.map(x => x.durum), ["tur", "yonetmen"]);
  }
});

test("vpux34 sözleşme: gerçek worker — yönetmen iş bayatlayınca /pro/is 'ariza' (zaman) → sürücü 'ariza' (ilk okumada, bekleme yok); iade 1", async () => {
  const db = freshDb();
  const id = "9".repeat(32);
  db.prepare(`INSERT INTO aivideo_pro_is (is_id, kullanici, durum, tur_no, usd, olusturma, girdi, tohum, proje) VALUES (?, 2, 'yonetmen', 0, 0, ?, '{"istem":"x","bicim":"oto","dil":"tr","sure_sn":30}', 7, NULL)`)
    .run(id, Date.now() - 301000);
  const { f } = workerFetch(db, async () => { throw new Error("LLM yok"); });
  const k = kur({ f, jeton: () => tok("B") });
  await assert.rejects(k.s.devam(id), e => e.kod === "ariza" && e.is_id === id);
  assert.equal(k.uykular.length, 0);
  assert.equal(db.prepare("SELECT iade, ariza FROM aivideo_pro_is WHERE is_id = ?").get(id).ariza, "zaman");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM aivideo_pro_iade WHERE is_id = ?").get(id).n, 1);
});

// ---- vpux34 inceleme 1/6: Projeler'den açılan arızalı iş tarayıcı kaydına yazılmaz; projesiz zaman arızasında hak satırı yok ----
test("vpux34 inceleme 1: devam(is_id) — ilk /pro/is 'ariza' (bayat yönetmen kapandı) → hata, kayda YAZILMAZ (sonraki açılış formla); süren iş (yonetmen/sahne/tur) yazılır", async () => {
  const ar = sunucu({ ozel: (yol) => (yol === S.YOL.is ? js({ ok: true, is_id: IS, durum: "ariza", ariza: "zaman", iade: 1, tur_no: 0, tur_max: 4, proje: null, sahneler: [], deneme_hak: 0 }) : null) });
  const depo = depoYap();
  const k = kur({ f: ar.f, depo, simdi: () => 7 });
  await assert.rejects(k.s.devam(IS), e => e.kod === "ariza" && e.is_id === IS);
  assert.equal(depo.m.get(S.DEPO_ANAHTAR) ?? null, null, "arızalı iş kayda girmez");
  assert.equal(k.s.bekleyen(), null);
  const ac = await k.s.acilis();
  assert.equal(ac.tur, "yok", "sonraki açılışta hata ekranı geri gelmez");
  // tavan arızası da yazılmaz
  const tv = sunucu({ ozel: (yol) => (yol === S.YOL.is ? js({ ok: true, is_id: IS, durum: "ariza", ariza: "tavan", tur_no: 1, tur_max: 4, proje: { sahneler: [] }, sahneler: [], deneme_hak: 1 }) : null) });
  const d2 = depoYap();
  await assert.rejects(kur({ f: tv.f, depo: d2, simdi: () => 7 }).s.devam(IS), e => e.kod === "tavan_video" && e.ek.deneme_hak === 1);
  assert.equal(d2.m.get(S.DEPO_ANAHTAR) ?? null, null);
  // yönetmendeki iş: ilk okumada süren → kayda yazılır (sayfa kapanırsa açılışta sürer), sonra arızaya düşse de kayıt bugünkü gibi kalır
  let n = 0;
  const yo = sunucu({ ozel: (yol) => (yol === S.YOL.is ? js({ ok: true, is_id: IS, durum: ++n < 2 ? "yonetmen" : "ariza", ariza: "zaman", tur_no: 0, tur_max: 4, proje: null, sahneler: [] }) : null) });
  const d3 = depoYap();
  await assert.rejects(kur({ f: yo.f, depo: d3, simdi: () => 9 }).s.devam(IS), e => e.kod === "ariza");
  assert.deepEqual(JSON.parse(d3.m.get(S.DEPO_ANAHTAR)), [{ is_id: IS, zaman: 9 }]);
});

test("vpux34 inceleme 6: arızada deneme_hak yalnız projeli işte taşınır (zaman + proje null → yok; zaman + projeli ve api arızası → var)", async () => {
  for (const [ariza, proje, var_] of [["zaman", null, false], ["zaman", { sahneler: [] }, true], ["api", null, true]]) {
    const sv = sunucu({ ozel: (yol) => (yol === S.YOL.is ? js({ ok: true, is_id: IS, durum: "ariza", ariza, tur_no: 0, tur_max: 4, proje, sahneler: [], deneme_hak: 0 }) : null) });
    await assert.rejects(kur({ f: sv.f, depo: depoIs(), simdi: () => 1 }).s.devam(), e => e.kod === "ariza" && ("deneme_hak" in e.ek) === var_, ariza + " " + !!proje);
  }
});

// ---- vpux35a: yönetmen kuyrukta (arka: 1 → { is_id, kuyrukta: true }; /pro/is yoklaması) ----
const kuyrukSunucu = (yonetmenN = 2, o = {}) => {
  let oku = 0;
  const srv = sunucu({ ...o, ozel: (yol, g, st) => {
    if (o.ozel2) { const r = o.ozel2(yol, g, st, oku); if (r) return r; }
    if (yol === S.YOL.yonet) return js({ ok: true, is_id: IS, kuyrukta: true, charged: false }, 202);
    if (yol === S.YOL.is && ++oku <= yonetmenN) return js({ ok: true, is_id: IS, durum: "yonetmen", tur_no: 0, tur_max: 3, proje: null, sahneler: [], deneme_hak: 0 });
    return null;
  } });
  return srv;
};

test("vpux35a SR: kuyrukta yanıtı → kayıt hemen, 'yonet' adımı bir kez, 3 sn'lik yoklama; 'sahne'ye geçince plan kartı yeni koşu gibi (devam: false), sahneler ve turlar", async () => {
  const srv = kuyrukSunucu(2);
  const k = kur({ f: srv.f, simdi: () => 1 });
  const r = await k.s.baslat({ istem: "Satış ekiplerinin pazartesi hataları", bicim: "oto" });
  assert.equal(r.durum, "bitti");
  const yollar = srv.st.istekler.map(i => i.yol.split("?")[0].replace("/gen/aivideo/pro/", ""));
  assert.deepEqual(yollar.slice(0, 4), ["yonet", "is", "is", "is"], "NDJSON yok; yonetmen okumaları");
  assert.equal(srv.st.istekler[0].govde.arka, 1);
  assert.equal(srv.st.istekler[0].govde.akis, true);
  assert.deepEqual(k.uykular.slice(0, 2), [3000, 3000], "görünür sayfada 3 sn");
  const adimlar = k.tip("adim").map(x => x.adim);
  assert.equal(adimlar.filter(a => a === "yonet").length, 1);
  assert.equal(k.tip("hata").length, 0);
  const is = k.tip("is");
  assert.equal(is.length, 1);
  assert.equal(is[0].devam, false, "kuyruktaki koşu yeni plan (duyuru + otomatik etiketi)");
  assert.equal(is[0].hazir, 0);
  assert.equal(k.tip("mesaj").filter(m => m.adim === "yonet").length, 1, "zaman ilerlemezken 90 sn kuralı: tek cümle");
});

test("vpux35a SR: kayıt kuyrukta yanıtıyla yazılır (sekme kapanırsa açılışta sürer); ilk okuma beklenmeden yazılmış olur", async () => {
  let depoAn = null;
  const depo = depoYap();
  const srv = kuyrukSunucu(1, { ozel2: (yol, g, st, oku) => { if (yol === S.YOL.is && oku === 0) depoAn = depo.getItem(S.DEPO_ANAHTAR); return null; } });
  const k = kur({ f: srv.f, depo, simdi: () => 5 });
  await k.s.baslat({ istem: "Soğuk e-postada en sık 3 hata" });
  assert.ok(depoAn && JSON.parse(depoAn)[0].is_id === IS, "ilk /pro/is'ten önce kayıtta");
});

test("vpux35a SR: yoklama aralığı — gizli sayfada 15 sn (5 × 3 sn uyku), görünürken 3 sn; gizliyken görünür olunca sonraki 3 sn'de okunur", async () => {
  for (const [gizli, beklenen] of [[true, [5, 5]], [false, [1, 1]]]) {
    const srv = kuyrukSunucu(2);
    let uyku = 0;
    const okumada = [];
    const f = async (u, i) => { if (u.endsWith(S.YOL.is)) okumada.push(uyku); return srv.f(u, i); };
    const s = S.olustur({ api: API + "/", fetch: f, jeton: () => "J".repeat(43), depo: depoYap(), Pro: proYap(), olay: () => {}, simdi: () => 1,
      gizli: () => gizli, uyku: async () => { uyku++; } });
    await s.baslat({ istem: "Muhasebe ekiplerinin ay sonu hataları" });
    assert.equal(okumada[0], 0, "kuyrukta yanıtından hemen sonra ilk okuma (işi doğrular)");
    assert.deepEqual([okumada[1] - okumada[0], okumada[2] - okumada[1]], beklenen, "gizli=" + gizli);
  }
  // gizliyken araya görünür olma: 2. uykudan sonra görünür → okuma 2 uykuda
  const srv = kuyrukSunucu(1);
  let uyku = 0, gizli = true;
  const okumada = [];
  const f = async (u, i) => { if (u.endsWith(S.YOL.is)) okumada.push(uyku); return srv.f(u, i); };
  const s = S.olustur({ api: API + "/", fetch: f, jeton: () => "J".repeat(43), depo: depoYap(), Pro: proYap(), olay: () => {}, simdi: () => 1,
    gizli: () => gizli, uyku: async () => { uyku++; if (uyku === 2) gizli = false; } });
  await s.baslat({ istem: "Emlak danışmanlarının ilan hataları" });
  assert.equal(okumada[1], 2, "görünür olunca bir sonraki 3 sn'de");
});

test("vpux35a SR: sunucu kesilen işi zaman arızasıyla kapatırsa 'ariza' (hak satırı yok); 10 dk yoklamadan sonra hâlâ 'yonetmen'de ise eski 'suruyor' (sonsuz yoklama yok); iptal → yeni istek yok", async () => {
  const a = kuyrukSunucu(1, { ozel2: (yol, g, st, oku) => yol === S.YOL.is && oku >= 1 ? js({ ok: true, is_id: IS, durum: "ariza", ariza: "zaman", tur_no: 0, tur_max: 3, proje: null, sahneler: [], deneme_hak: 0 }) : null });
  const k1 = kur({ f: a.f, simdi: () => 1 });
  await assert.rejects(k1.s.baslat({ istem: "B2B satışta takip hataları" }), e => e.kod === "ariza" && e.is_id === IS && !("deneme_hak" in e.ek));
  const b = kuyrukSunucu(1e9);
  const k2 = kur({ f: b.f, simdi: () => 1 });
  await assert.rejects(k2.s.baslat({ istem: "B2B satışta takip hataları" }), e => e.kod === "suruyor" && e.is_id === IS);
  assert.equal(k2.uykular.reduce((t, x) => t + x, 0), 600000, "toplam 10 dk");
  assert.equal(b.st.istekler.filter(i => i.yol === S.YOL.is).length, 201, "ilk okuma + 200 yoklama");
  // iptal: yoklama uykusunda
  const c = kuyrukSunucu(1e9);
  let s3;
  const k3 = kur({ f: c.f, simdi: () => 1, uyku: async () => { s3.iptal(); } });
  s3 = k3.s;
  await assert.rejects(s3.baslat({ istem: "B2B satışta takip hataları" }), e => e.kod === "iptal");
  assert.equal(c.st.istekler.filter(i => i.yol === S.YOL.is).length, 1);
});

test("vpux35a inceleme 1: kuyrukta yönetmen LLM hatasıyla biterse hata NDJSON yolundakiyle aynı (kod + HTTP, iş kimliği ve hak yok), kayıt düşer; durum().kuyruk; devamda projesiz LLM arızasında hak satırı yok", async () => {
  const ndjsonHata = {};
  for (const [kod, http] of [["llm_busy", 503], ["refused", 422], ["llm_timeout", 503], ["llm_fail", 502]]) {
    // eski yol: NDJSON hata satırı
    const n = sunucu({ ozel: yol => yol === S.YOL.yonet ? ndj({ t: "bekle", kar: 0 }, { t: "hata", durum: http, ok: false, error: kod, charged: false }) : null });
    const kn = kur({ f: n.f });
    let eski = null;
    await kn.s.baslat({ istem: "B2B satışta takip hataları" }).catch(e => { eski = e; });
    ndjsonHata[kod] = eski;
    // kuyruk yolu
    const depo = depoYap();
    let durumAni = null;
    const q = kuyrukSunucu(1, { ozel2: (yol, g, st, oku) => yol === S.YOL.is && oku >= 1 ? js({ ok: true, is_id: IS, durum: "ariza", ariza: kod, tur_no: 0, tur_max: 3, proje: null, sahneler: [], deneme_hak: 0 }) : null });
    let k;
    const f = async (u, i) => { if (u.endsWith(S.YOL.is) && k && !durumAni) durumAni = k.s.durum(); return q.f(u, i); };
    k = kur({ f, depo, simdi: () => 1 });
    let yeni = null;
    await k.s.baslat({ istem: "B2B satışta takip hataları" }).catch(e => { yeni = e; });
    assert.ok(yeni && yeni.name === "ProHata", kod);
    assert.deepEqual([yeni.kod, yeni.http, yeni.is_id, yeni.metin, yeni.ek], [eski.kod, eski.http, eski.is_id, eski.metin, eski.ek], kod + " NDJSON ile aynı");
    assert.equal(yeni.kod, kod);
    assert.equal(yeni.http, http);
    assert.equal(yeni.is_id, null, "iş kimliği yok: 'Kaldığı yerden dene' çıkmaz");
    assert.equal(depo.getItem(S.DEPO_ANAHTAR) === null || JSON.parse(depo.getItem(S.DEPO_ANAHTAR)).length === 0, true, kod + " kayıt düştü");
    assert.equal(durumAni.kuyruk, true);
    assert.equal(durumAni.adim, "yonet");
  }
  // kuyruk dışı (devam): projesiz LLM arızası genel 'ariza' kalır, hak satırı yok (deneme hakkı hiç doğmadı)
  const d = sunucu({ ozel: yol => yol === S.YOL.is ? js({ ok: true, is_id: IS, durum: "ariza", ariza: "llm_busy", tur_no: 0, tur_max: 3, proje: null, sahneler: [], deneme_hak: 0 }) : null });
  const k2 = kur({ f: d.f, depo: depoIs() });
  await assert.rejects(k2.s.devam(), e => e.kod === "ariza" && e.is_id === IS && !("deneme_hak" in e.ek));
  assert.equal(k2.s.durum().kuyruk, false);
});

test("vpux35a SR: kuyrukta gelmeyen yanıt (eski sunucu / bayrak kapalı) bugünkü NDJSON akışı; devam() kuyruk bayrağını taşımaz (25 sn bekleme)", async () => {
  const srv = sunucu();
  const k = kur({ f: srv.f });
  const r = await k.s.baslat({ istem: "Pazarlama için kutu seç", bicim: "ikili_sec" });
  assert.equal(r.durum, "bitti");
  assert.equal(k.tip("is")[0].devam, false);
  assert.deepEqual(k.uykular, []);
  // kuyruklu koşudan sonra devam(): yönetmendeki iş eski 25 sn kuralıyla
  let oku = 0;
  const d = sunucu({ ozel: (yol) => yol === S.YOL.is && ++oku <= 1 ? js({ ok: true, is_id: IS, durum: "yonetmen", tur_no: 0, tur_max: 3, proje: null, sahneler: [], deneme_hak: 0 }) : null });
  const k2 = kur({ f: d.f, depo: depoIs(), simdi: () => 1 });
  await k2.s.devam();
  assert.deepEqual(k2.uykular, [25000]);
});

test("vpux35a → vpux35b sözleşme: gerçek worker + kuyruk — baslat → 202 kuyrukta → tüketici yönetmeni yürütür ve 6 sahneyi kuyruğa atar → sürücü /pro/sahne istemeden /pro/is'i yoklar → 'tur' → 2 tur → bitti; LLM 1 + 6 + 2", async () => {
  const ARKA = await import("./aivideo-pro-arka.js");
  const db = freshDb();
  const mesajlar = [];
  const ARKA_F18 = F18({ acik: "", arka: "" });
  const llm = sahteFetch(akis(), ...SAHNE_IDLER.map(() => sahneAkis()), elestiri(), elestiri({ puan: 9, bitti: true }));
  const Q = { send: async m => { mesajlar.push(JSON.parse(JSON.stringify(m))); }, sendBatch: async l => { for (const x of l) mesajlar.push(JSON.parse(JSON.stringify(x.body))); } };
  const w = workerFetch(db, llm.f, { AIVIDEO_F18: ARKA_F18, AVPRO_Q: Q });
  const ENVK = { DB: d1(db), ANTHROPIC_API_KEY: "k", GEN_MODEL: "claude-sonnet-5-5", AIVIDEO_ENABLED: "1", AIVIDEO_F18: ARKA_F18, AVPRO_Q: Q };
  const tuketilen = [];
  const uyku = async () => { while (mesajlar.length) { const m = mesajlar.shift(); await ARKA.proArkaAdim(ENVK, m, { fetch: llm.f }); tuketilen.push(m.adim); } };
  const k = kur({ f: w.f, Pro: proYap(), jeton: () => tok("B"), uyku, simdi: () => 1 });
  const r = await k.s.baslat({ istem: "Satış ekiplerinin bu hafta taktik seçerken yaptığı 4 hata", bicim: "ikili_sec", dil: "tr", sure_sn: 30 });
  assert.equal(k.tip("hata").length, 0, JSON.stringify(k.tip("hata")[0]));
  assert.equal(r.durum, "bitti");
  assert.equal(tuketilen.filter(x => x === "yonet").length, 1);
  assert.equal(tuketilen.filter(x => x === "sahne").length, SAHNE_IDLER.length);
  assert.ok(tuketilen.filter(x => x === "bekci").length <= 3, "bekçi en çok 3");
  assert.equal(isOku(db, r.is_id).arka, 1);
  assert.equal(llm.istekler.length, 1 + 6 + 2);
  assert.equal(w.kayit[0].yol, S.YOL.yonet);
  assert.equal(w.kayit[0].status, 202);
  assert.equal(w.kayit.filter(x => x.yol === S.YOL.sahne).length, 0, "sahneleri tüketici yazdı");
  assert.equal(k.tip("is")[0].devam, false);
  assert.deepEqual(k.tip("arka").map(x => x.arka), [true], "kuyrukta yanıtı (sahneler tek uykuda bitti: /pro/is doğrudan 'tur')");
  assert.equal(isOku(db, r.is_id).gorulmedi, null, "sürücü açıkken /pro/is okuması gorulmedi'yi temizledi");
});

// ---- vpux35b: sahneler kuyrukta (/pro/is arka: true → /pro/sahne yok, yoklama + sayaç; durgunlukta bugünkü yol) ----
/* sahne aşamasında arka: true dönen sahte sunucu. ilerle(oku) → o okumada yazılmış sahne sayısı (sunucu kuyrukta yazıyor); 3'e ulaşınca 'tur' */
const arkaSunucu = (o = {}) => {
  let oku = 0;
  const srv = sunucu({ ...o, ozel: (yol, g, st) => {
    if (o.ozel2) { const r = o.ozel2(yol, g, st, oku); if (r) return r; }
    if (yol === S.YOL.yonet) return js({ ok: true, is_id: IS, kuyrukta: true, charged: false }, 202);
    if (yol === S.YOL.is && st.durum === "sahne") {
      oku++;
      if (oku <= (o.yonetmenN ?? 1)) return js({ ok: true, is_id: IS, durum: "yonetmen", arka: o.yonetArka ?? undefined, tur_no: 0, tur_max: 3, proje: null, sahneler: [], deneme_hak: 0 });
      const n = Math.min(3, o.ilerle ? o.ilerle(oku) : oku - (o.yonetmenN ?? 1) - 1);
      ["kapak", "cevap_1", "kapanis"].slice(0, Math.max(0, n)).forEach(id => { if (!(id in st.kodlar)) st.kodlar[id] = `sahne(function (c, t, y) { /* arka ${id} */ });`; });
      if (Object.keys(st.kodlar).length >= 3) st.durum = "tur";
      return js({ ok: true, is_id: IS, durum: "sahne", ...(o.arkaYok ? {} : { arka: true }), tur_no: 0, tur_max: 3, proje: PROJE, deneme_hak: 0,
        sahneler: sahneler().map(s => ({ ...s, kod: st.kodlar[s.id] ?? null, yedek: false })) });
    }
    return null;
  } });
  return srv;
};

test("vpux35b SR: /pro/is arka: true sahnede → /pro/sahne istenmez; 3 sn'lik yoklama; 'Sahne n / m' sayacı yanıttaki yazılmış sahne sayısından (0 → 1 → 2 → 3); 'tur'da turlar tarayıcıda; 'arka' olayı ve durum().arka", async () => {
  const srv = arkaSunucu();
  let k, arkaAni = null;
  const f = async (u, i) => { if (u.endsWith(S.YOL.imza) && k && arkaAni === null) arkaAni = k.s.durum().arka; return srv.f(u, i); };
  const durumlar = [];
  k = kur({ f, simdi: () => 1, uyku: async ms => { durumlar.push(k.s.durum()); k.uykular.push(ms); } });
  const r = await k.s.baslat({ istem: "Satış ekiplerinin pazartesi hataları", bicim: "oto" });
  assert.equal(r.durum, "bitti");
  assert.equal(k.tip("hata").length, 0);
  const yollar = srv.st.istekler.map(i => i.yol.split("?")[0].replace("/gen/aivideo/pro/", ""));
  assert.equal(yollar.filter(y => y === "sahne").length, 0, "sahne isteği yok");
  assert.deepEqual(srv.st.istekler[0].govde, { istem: "Satış ekiplerinin pazartesi hataları", bicim: "oto", dil: "tr", akis: true, arka: 1, arka_sahne: 1 });
  const sayac = k.tip("adim").filter(a => a.adim === "sahne").map(a => [a.sahne_i, a.sahne_n]);
  assert.deepEqual(sayac, [[0, 3], [1, 3], [2, 3], [3, 3]], "yazılmış sahne sayısı (her okumada bir yeni sahne)");
  assert.ok(k.uykular.every(x => x === 3000), "3 sn");
  assert.deepEqual(k.tip("arka").map(x => x.arka), [true, true], "kuyrukta yanıtı + /pro/is arka (durum().arka false → true)");
  assert.equal(durumlar.some(d => d.adim === "sahne" && d.arka === true), true, "sahne aşamasında durum().arka");
  assert.equal(arkaAni, true, "turlarda da D.arka true kalır (arayüz aşamaya bakar)");
  assert.equal(k.tip("is").length, 1);
  assert.equal(k.tip("is")[0].hazir, 0);
  // mesaj kuralı: sahne cümlesi 90 sn'de bir (zaman ilerlemezken tek)
  assert.equal(k.tip("mesaj").filter(m => m.adim === "sahne").length, 1);
});

test("vpux35b SR: sunucu 150 sn yeni sahne yazmazsa (uyku toplamı) kalan sahneler bugünkü yoldan — yalnız yazılmamışlar; 'arka' false olayı, durum().arka false; ilerleme durgunluk sayacını sıfırlar", async () => {
  // 1 sahne yazıldı, sonra hiç ilerleme yok
  const srv = arkaSunucu({ ilerle: oku => (oku >= 3 ? 1 : 0) });
  const k = kur({ f: srv.f, simdi: () => 1 });
  const r = await k.s.baslat({ istem: "Soğuk e-postada en sık 3 hata" });
  assert.equal(r.durum, "bitti");
  const sahneIst = srv.st.istekler.filter(i => i.yol === S.YOL.sahne).map(i => i.govde.sahne);
  assert.deepEqual(sahneIst, ["cevap_1", "kapanis"], "yazılmış kapak istenmez");
  assert.deepEqual(k.tip("arka").map(x => x.arka), [true, true, false]);
  assert.equal(k.s.durum().arka, false);
  // durgunluk: ilerlemeden sonra 150 sn (50 × 3 sn) bekledi
  const okumalar = srv.st.istekler.filter(i => i.yol === S.YOL.is).length;
  assert.ok(okumalar >= 52 && okumalar <= 56, "okuma " + okumalar);   // yönetmen 1 + sahne 2 + 50 durgun yoklama + tur
  // gizliyken 15 sn'lik uykularla da aynı durgunluk süresi (sonsuz yoklama yok)
  const srv2 = arkaSunucu({ ilerle: () => 0 });
  let uyku = 0;
  const s2 = S.olustur({ api: API + "/", fetch: srv2.f, jeton: () => "J".repeat(43), depo: depoYap(), Pro: proYap(), olay: () => {}, simdi: () => 1, gizli: () => true, uyku: async ms => { uyku += ms; } });
  await s2.baslat({ istem: "Soğuk e-postada en sık 3 hata" });
  assert.ok(uyku >= 150000 && uyku <= 165000 + 3000, "toplam uyku " + uyku);
  assert.ok(srv2.st.istekler.filter(i => i.yol === S.YOL.sahne).length === 3);
});

test("vpux35b SR: arka alanı yoksa (eski worker, bayrak kapalı) sahneler bugünkü yoldan hemen (bekleme yok); kuyrukta yönetmen + eski worker da öyle", async () => {
  const srv = arkaSunucu({ arkaYok: true });
  const k = kur({ f: srv.f, simdi: () => 1 });
  await k.s.baslat({ istem: "Soğuk e-postada en sık 3 hata" });
  assert.deepEqual(srv.st.istekler.filter(i => i.yol === S.YOL.sahne).map(i => i.govde.sahne), ["kapak", "cevap_1", "kapanis"]);
  assert.equal(k.uykular.length, 1, "yalnız yönetmen yoklaması");
  assert.equal(k.s.durum().arka, false);
});

test("vpux35b SR: kaldığı yerden sürmede (devam) 'yonetmen' + arka: true → 3 sn'lik yoklama (25 sn değil); sahne + arka: true → yoklama, devam:true plan kartı; iptal → yeni istek yok", async () => {
  const srv = arkaSunucu({ yonetmenN: 2, yonetArka: true });
  const k = kur({ f: srv.f, depo: depoIs(), simdi: () => 1 });
  const r = await k.s.devam();
  assert.equal(r.durum, "bitti");
  assert.deepEqual(k.uykular.slice(0, 2), [3000, 3000]);
  assert.equal(srv.st.istekler.filter(i => i.yol === S.YOL.sahne).length, 0);
  assert.equal(k.tip("is")[0].devam, true, "devam koşusu: plan kartı sessiz");
  assert.deepEqual(k.tip("arka").map(x => x.arka), [true]);
  // iptal yoklama uykusunda
  const c = arkaSunucu({ ilerle: () => 0 });
  let s3;
  const k3 = kur({ f: c.f, simdi: () => 1, uyku: async () => { if (s3.durum().adim === "sahne") s3.iptal(); } });
  s3 = k3.s;
  await assert.rejects(s3.baslat({ istem: "Soğuk e-postada en sık 3 hata" }), e => e.kod === "iptal");
  const n = c.st.istekler.length;
  assert.equal(c.st.istekler.filter(i => i.yol === S.YOL.sahne).length, 0);
  await new Promise(r => setTimeout(r, 5));
  assert.equal(c.st.istekler.length, n, "iptalden sonra istek yok");
});

test("vpux35b inceleme 1: durgunlukta tarayıcıya dönülünce sunucu sahneyi hâlâ yazıyorsa (409 suruyor) yoklamaya geri dönülür — 'başka sekme' bekleme adımı yok, arka olayı yeniden true, durum().arka true; sunucu bitirir", async () => {
  let sahneIst = 0;
  const srv = arkaSunucu({ ilerle: oku => (oku < 70 ? 1 : 3), ozel2: (yol) => (yol === S.YOL.sahne ? (sahneIst++, js({ ok: false, error: "suruyor" }, 409)) : null) });
  let k;
  const durum = [];
  k = kur({ f: srv.f, simdi: () => 1, uyku: async ms => { k.uykular.push(ms); durum.push(k.s.durum().arka); } });
  const r = await k.s.baslat({ istem: "Soğuk e-postada en sık 3 hata" });
  assert.equal(r.durum, "bitti");
  assert.equal(k.tip("hata").length, 0);
  assert.equal(sahneIst, 1, "durgunlukta bir kez denendi, sonra yoklama");
  assert.deepEqual(k.tip("arka").map(x => x.arka), [true, true, false, true]);
  assert.equal(k.tip("adim").filter(a => a.adim === "bekle").length, 0, "suruyorBekle yok");
  assert.equal(k.tip("mesaj").filter(m => /başka bir sekmede/.test(m.metin)).length, 0);
  assert.equal(durum[durum.length - 1], true, "yoklamaya dönünce kapatma uyarısı yine sunucu metni");
  assert.ok(k.uykular.every(x => x === 3000), "bekleme 25 sn değil, 3 sn yoklama");
});

test("vpux35b inceleme 1: yeni deneme (başarısız yazımdan sonra) de ilerleme sayılır — 390 sn boyunca yeni sahne yazılmasa da deneme 120 sn'de bir artıyorsa tarayıcı sahne istemez", async () => {
  let oku = 0;
  const KOD = "sahne(function (c, t, y) { /* kapak */ });";
  const srv = sunucu({ ozel: (yol, g, st) => {
    if (yol === S.YOL.yonet) return js({ ok: true, is_id: IS, kuyrukta: true, charged: false }, 202);
    if (yol === S.YOL.is && st.durum === "sahne") {
      oku++;
      if (oku >= 130) { ["kapak", "cevap_1", "kapanis"].forEach(id => { st.kodlar[id] = KOD; }); st.durum = "tur"; return null; }
      return js({ ok: true, is_id: IS, durum: "sahne", arka: true, tur_no: 0, tur_max: 3, proje: PROJE, deneme_hak: 0,
        sahneler: sahneler().map(s => ({ ...s, kod: s.id === "kapak" ? KOD : null, yedek: false, deneme: s.id === "cevap_1" ? Math.floor(oku / 40) : s.id === "kapak" ? 1 : 0 })) });
    }
    return null;
  } });
  const k = kur({ f: srv.f, simdi: () => 1 });
  const r = await k.s.baslat({ istem: "Soğuk e-postada en sık 3 hata" });
  assert.equal(r.durum, "bitti");
  assert.equal(srv.st.istekler.filter(i => i.yol === S.YOL.sahne).length, 0);
  assert.deepEqual(k.tip("arka").map(x => x.arka), [true, true]);
});

test("vpux35b inceleme 6: 'yonetmen'de arka: true görülen iş 'sahne'de arka alanı art arda 2 okumada yoksa (35a işi / geri alınan worker) tarayıcı yolu — 150 sn boş yoklama yok, arka olayı false", async () => {
  const srv = arkaSunucu({ yonetArka: true, arkaYok: true });
  const k = kur({ f: srv.f, simdi: () => 1 });
  const r = await k.s.baslat({ istem: "Soğuk e-postada en sık 3 hata" });
  assert.equal(r.durum, "bitti");
  assert.deepEqual(k.uykular, [3000, 3000], "yönetmen yoklaması + tek okumalık pay");
  assert.deepEqual(srv.st.istekler.filter(i => i.yol === S.YOL.sahne).map(i => i.govde.sahne), ["cevap_1", "kapanis"], "sunucunun yazdığı kapak istenmez");
  assert.deepEqual(k.tip("arka").map(x => x.arka), [true, true, false]);
  assert.equal(k.s.durum().arka, false);
  // tek okumalık eksik (yönetmenin iş durumu ile adım sonucu arasındaki an): yoklama sürer
  let n = 0;
  const srv2 = arkaSunucu({ ozel2: (yol, g, st, oku) => {
    if (yol !== S.YOL.is || st.durum !== "sahne" || oku !== 1 || n) return null;
    n++;
    return js({ ok: true, is_id: IS, durum: "sahne", tur_no: 0, tur_max: 3, proje: PROJE, deneme_hak: 0, sahneler: sahneler() });
  }, yonetArka: true });
  const k2 = kur({ f: srv2.f, simdi: () => 1 });
  assert.equal((await k2.s.baslat({ istem: "Soğuk e-postada en sık 3 hata" })).durum, "bitti");
  assert.equal(n, 1);
  assert.equal(srv2.st.istekler.filter(i => i.yol === S.YOL.sahne).length, 0, "arka geri geldi: sahneleri sunucu yazdı");
});

// ---- vpux36: eleştiri kuyrukta (/pro/sayfa arka=1 → 202 { kuyrukta: true }; /pro/is { is_id, tur } yoklaması; durgunlukta bugünkü yol) ----
/* Sahte sunucu: sayfa arka=1 → kuyrukta (o.kuyrukYok ise bugünkü NDJSON). /pro/is { tur } okuması (oku sayacı tur başına) o.adim(oku) → "acik" | "kapali" |
   "bitti" | yanıt nesnesi. "bitti" turu sunucu() ile aynı puan kuralıyla işler ve elestiri.sonuc'u (sayfa yanıtıyla aynı gövde, tekrar: true) verir */
const elestiriSunucu = (o = {}) => {
  let oku = 0;
  const puanlar = o.puanlar || [6, 9];
  const isGovde = (st, ek) => js({ ok: true, is_id: IS, durum: st.durum, tur_no: st.tur_no, tur_max: st.tur_max, proje: PROJE, deneme_hak: st.deneme_hak,
    sahneler: sahneler().map(x => ({ ...x, kod: st.kodlar[x.id] ?? null, yedek: false })), ...ek });
  const srv = sunucu({ ...o, ozel: (yol, g, st) => {
    if (o.ozel2) { const r = o.ozel2(yol, g, st, oku); if (r) return r; }
    if (yol.startsWith(S.YOL.sayfa)) {
      const q = new URL(API + yol).searchParams;
      if (q.get("arka") === "1" && !o.kuyrukYok) { oku = 0; return js({ ok: true, is_id: IS, tur: Number(q.get("tur")), kuyrukta: true, charged: false }, 202); }
      return null;
    }
    if (yol === S.YOL.is && Number.isInteger(g.tur)) {
      const a = (o.adim || (n => (n <= 2 ? "acik" : "bitti")))(++oku, st, g.tur);
      if (a && typeof a === "object") return a;
      if (a === "acik" || a === "kapali") return isGovde(st, { elestiri: { tur: g.tur, acik: a === "acik" } });
      st.tur_no = g.tur;
      const puan = puanlar[g.tur - 1] ?? 5, bitti = puan >= 8;
      st.durum = bitti ? "bitti" : st.tur_no >= st.tur_max ? "taslak" : "tur";
      const sonuc = { ok: true, is_id: IS, durum: st.durum, tur: g.tur, tur_max: st.tur_max, puan, esik: 8, bitti, notlar: "not " + g.tur, uygulanan: 1,
        deneme_hak: st.deneme_hak, sahneler: [{ id: "kapak", kod: `sahne(function (c, t, y) { /* tur ${g.tur} */ });`, yedek: false }], tekrar: true };
      return isGovde(st, { elestiri: { tur: g.tur, acik: false, sonuc } });
    }
    return null;
  } });
  return srv;
};
const sayfaIst = st => st.istekler.filter(i => i.yol.startsWith(S.YOL.sayfa));
const turIs = st => st.istekler.filter(i => i.yol === S.YOL.is && "tur" in i.govde);

test("vpux36 SR: sayfa arka=1 → kuyrukta → /pro/is { is_id, tur } 3 sn'lik yoklama → sonuç elestiri.sonuc'tan; 'tur' olayları NDJSON yoluyla aynı; sayfa tur başına bir kez, yeniden çizim/imza yok", async () => {
  const bugun = sunucu();
  const k0 = kur({ f: bugun.f, simdi: () => 1 });
  const r0 = await k0.s.baslat({ istem: "Soğuk e-postada en sık 3 hata" });
  // eski sunucu arka'yı yok sayar: aynı istek NDJSON döner, akış bugünkü gibi
  assert.ok(sayfaIst(bugun.st).every(i => new URL(API + i.yol).searchParams.get("arka") === "1"), "ilk gönderim arka=1");
  assert.equal(k0.uykular.length, 0);
  const srv = elestiriSunucu();
  const k = kur({ f: srv.f, simdi: () => 1 });
  const r = await k.s.baslat({ istem: "Soğuk e-postada en sık 3 hata" });
  assert.equal(k.tip("hata").length, 0, JSON.stringify(k.tip("hata")[0]));
  assert.equal(r.durum, "bitti");
  assert.equal(r.tur, 2);
  assert.deepEqual(k.tip("tur"), k0.tip("tur"), "tur olayları (puan, eşik, notlar, uygulanan) aynı");
  assert.deepEqual(r.sahneler, r0.sahneler);
  assert.equal(sayfaIst(srv.st).length, 2, "tur başına tek yükleme");
  assert.equal(srv.st.istekler.filter(i => i.yol === S.YOL.imza).length, 2);
  assert.equal(k.Pro.cagri.length, 2);
  assert.deepEqual(turIs(srv.st).map(i => i.govde), [{ is_id: IS, tur: 1 }, { is_id: IS, tur: 1 }, { is_id: IS, tur: 1 }, { is_id: IS, tur: 2 }, { is_id: IS, tur: 2 }, { is_id: IS, tur: 2 }]);
  assert.deepEqual(k.uykular, Array(6).fill(3000));
  const ad = k.tip("adim").map(a => a.adim);
  assert.equal(ad.filter(a => a === "elestiri").length, 2, "eleştiri adımı tur başına bir kez (yoklama adım değiştirmez)");
  assert.ok(!ad.includes("bekle"));
});

test("vpux36 SR: sunucu adımı açmazsa 90 sn (30 × 3 sn) sonra aynı sayfa + aynı imza bugünkü yoldan (arka'sız NDJSON); açık adım beklemeyi uzatır; toplam üst sınır 10 dk", async () => {
  const srv = elestiriSunucu({ adim: () => "kapali" });
  const k = kur({ f: srv.f, simdi: () => 1 });
  const r = await k.s.baslat({ istem: "Soğuk e-postada en sık 3 hata" });
  assert.equal(r.durum, "bitti");
  const sy = sayfaIst(srv.st);
  assert.equal(sy.length, 4, "tur başına: kuyruk denemesi + bugünkü yol");
  assert.deepEqual(sy.map(i => new URL(API + i.yol).searchParams.get("arka")), ["1", null, "1", null]);
  assert.equal(sy[0].yol.replace("&arka=1", ""), sy[1].yol, "aynı tur + imza");
  assert.equal(sy[0].govde, sy[1].govde, "aynı PNG (yeniden çizim yok)");
  assert.equal(k.Pro.cagri.length, 2);
  assert.equal(k.uykular.length, 60);
  // açık adım (tüketici yürütüyor) durgunluk saymaz: 40 açık okuma (120 sn) sonra sonuç → bugünkü yola düşülmez
  const srv2 = elestiriSunucu({ adim: n => (n <= 40 ? "acik" : "bitti") });
  const k2 = kur({ f: srv2.f, simdi: () => 1 });
  assert.equal((await k2.s.baslat({ istem: "Soğuk e-postada en sık 3 hata" })).durum, "bitti");
  assert.equal(sayfaIst(srv2.st).length, 2);
  // hep açık: üst sınırda (≤ 10 dk uyku) bugünkü yol; orada süren adım 409 suruyor → bugünkü bekleme
  const srv3 = elestiriSunucu({ adim: () => "acik", tur_max: 1, puanlar: [9] });
  const k3 = kur({ f: srv3.f, simdi: () => 1 });
  assert.equal((await k3.s.baslat({ istem: "Soğuk e-postada en sık 3 hata" })).durum, "bitti");
  const top = k3.uykular.reduce((a, b) => a + b, 0);
  assert.ok(top <= 600000 && top >= 590000, String(top));
  assert.deepEqual(sayfaIst(srv3.st).map(i => new URL(API + i.yol).searchParams.get("arka")), ["1", null]);
});

test("vpux36 SR: yoklamada iş bu turu artık beklemiyorsa 'durum' → /pro/is yeniden okunur (başka sekme bitirdi → sonuç; arıza → 'ariza'); kuyruk yoksa bugünkü akış; iptal → yeni istek yok", async () => {
  // başka sekme turu işledi ve iş bitti (elestiri.sonuc yok: tur_no ilerledi) → hata değil, sonuç
  const a = elestiriSunucu({ adim: (n, st) => { if (n < 2) return "acik"; st.tur_no = 1; st.durum = "taslak"; return js({ ok: true, is_id: IS, durum: "taslak", tur_no: 1, tur_max: 3, proje: PROJE, deneme_hak: 1, sahneler: sahneler("sahne(function (c, t, y) { });") }); } });
  const ka = kur({ f: a.f, simdi: () => 1 });
  const ra = await ka.s.baslat({ istem: "Soğuk e-postada en sık 3 hata" });
  assert.equal(ra.durum, "taslak");
  assert.equal(ka.tip("hata").length, 0);
  assert.equal(sayfaIst(a.st).length, 1);
  // arıza (ör. 3. geçici LLM hatası iade ile kapattı)
  const b = elestiriSunucu({ adim: (n, st) => { st.durum = "ariza"; return js({ ok: true, is_id: IS, durum: "ariza", ariza: "llm_fail", tur_no: 0, tur_max: 3, proje: PROJE, deneme_hak: 0, sahneler: [] }); },
    ozel2: (yol, g, st) => (yol === S.YOL.is && st.durum === "ariza" ? js({ ok: true, is_id: IS, durum: "ariza", ariza: "llm_fail", tur_no: 0, tur_max: 3, proje: PROJE, deneme_hak: 0, sahneler: [] }) : null) });
  await assert.rejects(kur({ f: b.f, simdi: () => 1 }).s.baslat({ istem: "Soğuk e-postada en sık 3 hata" }), e => e.kod === "ariza" && e.is_id === IS);
  // kuyruk yok (bayrak kapalı / eski worker): bugünkü NDJSON, tur yoklaması yok
  const c = elestiriSunucu({ kuyrukYok: true });
  const kc = kur({ f: c.f, simdi: () => 1 });
  assert.equal((await kc.s.baslat({ istem: "Soğuk e-postada en sık 3 hata" })).durum, "bitti");
  assert.equal(turIs(c.st).length, 0, "kuyruk yoksa tur yoklaması yok");
  // iptal: yoklama uykusunda iptal → 'iptal', yeni istek yok
  const d = elestiriSunucu({ adim: () => "acik" });
  let uyudu;
  const kd = kur({ f: d.f, uyku: () => new Promise(r => { uyudu = r; }) });
  const p = kd.s.baslat({ istem: "Soğuk e-postada en sık 3 hata" });
  for (let i = 0; i < 200 && !uyudu; i++) await new Promise(r => setTimeout(r, 1));
  assert.ok(uyudu);
  const n = d.st.istekler.length;
  assert.ok(sayfaIst(d.st).length === 1);
  kd.s.iptal(); uyudu();
  await assert.rejects(p, e => e.kod === "iptal");
  assert.equal(d.st.istekler.length, n);
});

test("vpux36 sözleşme: gerçek worker + kuyruk + şifreli R2 — tur sayfaları kuyrukta eleştirilir (HTTP 202, tüketici okur-çalıştırır-siler), sürücü /pro/is { tur } yoklar → 2 tur → bitti; LLM 1 + 6 + 2, R2 boş", async () => {
  const ARKA = await import("./aivideo-pro-arka.js");
  const db = freshDb();
  const mesajlar = [], R2 = r2Sahte();
  const ARKA_F18 = F18({ acik: "", arka: "" });
  const llm = sahteFetch(akis(), ...SAHNE_IDLER.map(() => sahneAkis()), elestiri(), elestiri({ puan: 9, bitti: true }));
  const Q = { send: async m => { mesajlar.push(JSON.parse(JSON.stringify(m))); }, sendBatch: async l => { for (const x of l) mesajlar.push(JSON.parse(JSON.stringify(x.body))); } };
  const ek = { AIVIDEO_F18: ARKA_F18, AVPRO_Q: Q, VARLIK: R2, VARLIK_ANAHTAR };
  const w = workerFetch(db, llm.f, ek);
  const ENVK = { DB: d1(db), ANTHROPIC_API_KEY: "k", GEN_MODEL: "claude-sonnet-5-5", AIVIDEO_ENABLED: "1", ...ek };
  const tuketilen = [];
  const uyku = async () => { while (mesajlar.length) { const m = mesajlar.shift(); const r = await ARKA.proArkaAdim(ENVK, m, { fetch: llm.f }); tuketilen.push([m.adim, r.sonuc]); } };
  const k = kur({ f: w.f, Pro: proYap(), jeton: () => tok("B"), uyku, simdi: () => 1 });
  const r = await k.s.baslat({ istem: "Satış ekiplerinin bu hafta taktik seçerken yaptığı 4 hata", bicim: "ikili_sec", dil: "tr", sure_sn: 30 });
  assert.equal(k.tip("hata").length, 0, JSON.stringify(k.tip("hata")[0]));
  assert.equal(r.durum, "bitti");
  assert.equal(r.tur, 2);
  assert.deepEqual(tuketilen.filter(x => x[0] === "elestiri"), [["elestiri", "tamam"], ["elestiri", "tamam"]]);
  assert.deepEqual(w.kayit.filter(x => x.yol === S.YOL.sayfa).map(x => x.status), [202, 202]);
  assert.equal(llm.istekler.length, 1 + 6 + 2);
  assert.equal(R2.m.size, 0, "geçici sayfalar silindi");
  assert.equal(R2.ops.filter(x => x[0] === "put").length, 2);
  assert.equal(isOku(db, r.is_id).durum, "bitti");
  assert.deepEqual(k.tip("tur").map(t => t.puan), [6, 9]);
});

test("vpux36 sözleşme: eleştiri mesajı kaybolursa (tüketici hiç çalışmaz) sürücü 90 sn sonra aynı sayfayı bugünkü yoldan gönderir → bitti; LLM sayısı aynı (çift eleştiri yok); kalan geçici nesneyi cron temizliği siler", async () => {
  const ARKA = await import("./aivideo-pro-arka.js");
  const { geciciTemizle } = await import("./aivideo-pro-gecici.js");
  const db = freshDb();
  const mesajlar = [], R2 = r2Sahte();
  const ARKA_F18 = F18({ acik: "", arka: "" });
  const llm = sahteFetch(akis(), ...SAHNE_IDLER.map(() => sahneAkis()), elestiri(), elestiri({ puan: 9, bitti: true }));
  const Q = { send: async m => { mesajlar.push(JSON.parse(JSON.stringify(m))); }, sendBatch: async l => { for (const x of l) mesajlar.push(JSON.parse(JSON.stringify(x.body))); } };
  const ek = { AIVIDEO_F18: ARKA_F18, AVPRO_Q: Q, VARLIK: R2, VARLIK_ANAHTAR };
  const w = workerFetch(db, llm.f, ek);
  const ENVK = { DB: d1(db), ANTHROPIC_API_KEY: "k", GEN_MODEL: "claude-sonnet-5-5", AIVIDEO_ENABLED: "1", ...ek };
  const kayip = [];
  const uyku = async () => { while (mesajlar.length) { const m = mesajlar.shift(); if (m.adim === "elestiri") { kayip.push(m); continue; } await ARKA.proArkaAdim(ENVK, m, { fetch: llm.f }); } };
  const k = kur({ f: w.f, Pro: proYap(), jeton: () => tok("B"), uyku, simdi: () => 1 });
  const r = await k.s.baslat({ istem: "Satış ekiplerinin bu hafta taktik seçerken yaptığı 4 hata", bicim: "ikili_sec", dil: "tr", sure_sn: 30 });
  assert.equal(k.tip("hata").length, 0, JSON.stringify(k.tip("hata")[0]));
  assert.equal(r.durum, "bitti");
  assert.equal(kayip.length, 2);
  assert.deepEqual(w.kayit.filter(x => x.yol === S.YOL.sayfa).map(x => x.status), [202, 200, 202, 200]);
  assert.equal(llm.istekler.length, 1 + 6 + 2);
  // geç gelen kayıp mesaj LLM'siz biter ve nesnesini siler
  assert.deepEqual(await ARKA.proArkaAdim(ENVK, kayip[0], { fetch: async () => { throw new Error("LLM yok"); } }), { sonuc: "atla", neden: "durum" });
  assert.equal(R2.m.size, 1);
  const sonra = Date.now() + 2 * 3600 * 1000;
  assert.deepEqual(await geciciTemizle({ VARLIK: R2 }, sonra), { liste: 1, silinen: 1, sil: 1 });
  assert.equal(R2.m.size, 0);
});

test("vpux36 inceleme 3: kuyruktaki eleştiri yoklamasında art arda en çok 2 geçici /pro/is hatası (5xx, ağ) yutulur, 3.'sü kullanıcıya gider; geçici olmayan hata (401) hemen; başarılı okuma sayacı sıfırlar", async () => {
  const hatali = (sira, yanit) => {
    let n = 0;
    return (yol, g) => {
      if (yol !== S.YOL.is || !Number.isInteger(g.tur)) return null;
      n++;
      if (!sira.has(n)) return null;
      if (yanit === "ag") throw new TypeError("Failed to fetch");
      return js({ ok: false, error: yanit === 401 ? "auth" : "server" }, yanit === 401 ? 401 : 500);
    };
  };
  // 2 ardışık 500 + aradaki başarılı okumadan sonra 2 ardışık ağ hatası: koşu biter
  const a = elestiriSunucu({ ozel2: hatali(new Set([2, 3])) });
  const ka = kur({ f: a.f, simdi: () => 1 });
  const ra = await ka.s.baslat({ istem: "Soğuk e-postada en sık 3 hata" });
  assert.equal(ka.tip("hata").length, 0, JSON.stringify(ka.tip("hata")[0]));
  assert.equal(ra.durum, "bitti");
  assert.equal(sayfaIst(a.st).length, 2, "yutulan hata yeniden yükleme yapmaz");
  const b = elestiriSunucu({ ozel2: hatali(new Set([1, 2, 4, 5]), "ag") });
  assert.equal((await kur({ f: b.f, simdi: () => 1 }).s.baslat({ istem: "Soğuk e-postada en sık 3 hata" })).durum, "bitti");
  // 3 ardışık 500 → 'server' hatası (iş kimliğiyle sürdürülebilir)
  const c = elestiriSunucu({ ozel2: hatali(new Set([2, 3, 4])) });
  const kc = kur({ f: c.f, simdi: () => 1 });
  await assert.rejects(kc.s.baslat({ istem: "Soğuk e-postada en sık 3 hata" }), e => e.kod === "server" && e.http === 500);
  assert.equal(turIs(c.st).length, 4);
  // 401 geçici değil: ilk hatada
  const d = elestiriSunucu({ ozel2: hatali(new Set([1]), 401) });
  await assert.rejects(kur({ f: d.f, simdi: () => 1 }).s.baslat({ istem: "Soğuk e-postada en sık 3 hata" }), e => e.http === 401);
  assert.equal(turIs(d.st).length, 1);
});

/* ---------- vpux37: dönüşte hazır — 'ara' olayı (izlenebilir), 'elestiri' olayı, durdur() ---------- */
const turdaSunucu = (o = {}) => {
  const srv = sunucu({ puanlar: o.puanlar || [6, 6, 9], ...o });
  srv.st.durum = "tur"; srv.st.tur_no = o.tur_no ?? 1;
  for (const s of sahneler()) srv.st.kodlar[s.id] = `sahne(function (c, t, y) { /* ilk ${s.id} */ });`;
  return srv;
};
const sira = (k, tip, kosul = () => true) => k.olaylar.findIndex(([t, v]) => t === tip && kosul(v));

test("vpux37 SR: kaldığı yerden süren 'tur' işi — ilk turdan önce 'ara' { durum 'tur', biten tur, tur_max, proje, kabuk, sahne kodları, ara, arkadan:false }; her tur bitip iş sürerken o ana kadarki en iyi turun kodlarıyla yeniden (inceleme 2); son durum 'son' (ara yok); ağ akışı aynı", async () => {
  const srv = turdaSunucu();
  const k = kur({ f: srv.f, depo: depoIs(), simdi: () => 1 });
  const r = await k.s.devam();
  assert.equal(r.durum, "bitti");
  assert.equal(k.tip("hata").length, 0);
  const ara = k.tip("ara");
  assert.equal(ara.length, 2, "ilk okuma + tur 2'den sonra (tur 3 son: 'son')");
  const [a1, a2] = ara;
  assert.equal(a1.is_id, IS); assert.equal(a1.durum, "tur"); assert.equal(a1.ara, true); assert.equal(a1.arkadan, false);
  assert.equal(a1.tur, 1, "biten tur"); assert.equal(a1.tur_max, 3);
  assert.deepEqual(a1.proje, PROJE); assert.ok(a1.kabuk && typeof a1.kabuk === "object");
  assert.deepEqual(a1.sahneler.map(s => s.kod), sahneler().map(s => `sahne(function (c, t, y) { /* ilk ${s.id} */ });`));
  assert.equal(a1.taslak_neden, null);
  assert.ok(sira(k, "ara") < sira(k, "adim", v => v.adim === "temas"), "önce izlenebilir, sonra tur");
  assert.equal(a2.tur, 2); assert.equal(a2.arkadan, false);
  /* inceleme 2: tur 2 ilk kodları puanladı (6, en iyinin altında değil) → en iyi = puanlanan sürüm; yamalı "tur 2" kodları henüz
     puanlanmadı, önizlemeye girmez (tur 3 onları çizer) */
  assert.deepEqual(a2.sahneler.map(s => s.kod), a1.sahneler.map(s => s.kod), "önizleme puanlanan (en iyi) sürüm");
  assert.equal(k.Pro.cagri[1].sahneler[0].kod, "sahne(function (c, t, y) { /* tur 2 */ });", "yamalı kodlar sonraki turda çizilir");
  assert.ok(sira(k, "ara", v => v.tur === 2) > sira(k, "tur", v => v.tur === 2) && sira(k, "ara", v => v.tur === 2) < sira(k, "adim", v => v.adim === "temas" && v.tur === 3));
  assert.ok(sira(k, "son") > sira(k, "ara", v => v.tur === 2));
  assert.equal(k.s.durum().ara, true, "durum().ara");
  assert.deepEqual(srv.st.istekler.map(i => i.yol.split("?")[0].replace("/gen/aivideo/pro/", "")), ["is", "imza", "sayfa", "imza", "sayfa"], "ağ akışı değişmedi");
});

test("vpux37 SR: sahneleri tarayıcının yazdığı canlı koşuda (kuyruk yok) ve sahne aşamasından süren işte 'ara' yok (bekleme ekranı turlarda da bugünkü gibi)", async () => {
  const a = sunucu();
  const k = kur({ f: a.f, simdi: () => 1 });
  const r = await k.s.baslat({ istem: "Soğuk e-postada en sık 3 hata" });
  assert.equal(r.durum, "bitti");
  assert.equal(k.tip("ara").length, 0);
  assert.equal(k.s.durum().ara, false);
  const b = sunucu();
  const k2 = kur({ f: b.f, depo: depoIs(), simdi: () => 1 });
  assert.equal((await k2.s.devam()).durum, "bitti");
  assert.equal(k2.tip("ara").length, 0, "ilk okuma 'sahne': sahneleri bu koşu yazdı");
});

test("vpux37 SR: sahneler sunucuda kuyruktayken iş 'tur'a geçince (sahne → tur anı) 'ara' arkadan:true bir kez; sonraki turdan sonra arkadan:false; durgunlukta tarayıcıya dönen koşuda yok", async () => {
  const srv = arkaSunucu();
  const k = kur({ f: srv.f, simdi: () => 1 });
  const r = await k.s.baslat({ istem: "Satış ekiplerinin pazartesi hataları", bicim: "oto" });
  assert.equal(r.durum, "bitti");
  const ara = k.tip("ara");
  assert.deepEqual(ara.map(a => [a.tur, a.arkadan]), [[0, true], [1, false]]);
  assert.equal(ara[0].sahneler.length, 3);
  assert.ok(ara[0].sahneler.every(s => typeof s.kod === "string" && s.kod), "bütün sahnelerin kodu var");
  assert.ok(sira(k, "ara") > sira(k, "adim", v => v.adim === "sahne" && v.sahne_i === 3) && sira(k, "ara") < sira(k, "adim", v => v.adim === "temas"));
  // durgunluk: 150 sn yeni sahne yok → tarayıcı yazar → izlenebilir olayı yok (kişi zaten bekleme ekranında)
  let t = 0;
  const d = arkaSunucu({ ilerle: () => 0 });
  const k2 = kur({ f: d.f, simdi: () => (t += 1000), uyku: async ms => { t += ms; } });
  const r2 = await k2.s.baslat({ istem: "Satış ekiplerinin pazartesi hataları", bicim: "oto" });
  assert.equal(r2.durum, "bitti");
  assert.ok(k2.tip("arka").some(x => x.arka === false), "durgunluk oldu");
  assert.equal(k2.tip("ara").length, 0);
});

test("vpux37 SR: turun eleştirisi kuyruktayken 'elestiri' { kuyruk: true } → yoklama bitince { kuyruk: false }; durum().elestiriArka yoklama boyunca true; kuyruk yoksa olay yok", async () => {
  const srv = elestiriSunucu();
  let k;
  const anlar = [];
  k = kur({ f: srv.f, simdi: () => 1, uyku: async ms => { anlar.push(k.s.durum().elestiriArka); k.uykular.push(ms); } });
  const r = await k.s.baslat({ istem: "Soğuk e-postada en sık 3 hata" });
  assert.equal(r.durum, "bitti");
  assert.deepEqual(k.tip("elestiri").map(x => x.kuyruk), [true, false, true, false], "tur başına aç/kapa");
  assert.ok(anlar.length > 0 && anlar.every(x => x === true), "yoklamada elestiriArka");
  assert.equal(k.s.durum().elestiriArka, false);
  const b = sunucu();
  const k2 = kur({ f: b.f, simdi: () => 1 });
  await k2.s.baslat({ istem: "Soğuk e-postada en sık 3 hata" });
  assert.equal(k2.tip("elestiri").length, 0);
});

test("vpux37 SR: durdur() koşuyu durdurur ama kaydı silmez (izlenebilir sonuçtan çıkış); iptal() siler; durdurulan iş devam ile sürer", async () => {
  const srv = turdaSunucu();
  let s;
  const k = kur({ f: srv.f, depo: depoIs(), simdi: () => 1, Pro: { cagri: [], sayfaOzet: sha, temasSayfasi: async () => { s.durdur(); return { blob: new Blob([png(256, 1)], { type: "image/png" }) }; } } });
  s = k.s;
  await assert.rejects(s.devam(), e => e.kod === "iptal");
  assert.deepEqual(s.bekleyenler(), [IS], "kayıt kaldı");
  assert.equal(k.tip("ara").length, 1, "izlenebilir olayı gitti");
  const k2 = kur({ f: srv.f, depo: k.depo, simdi: () => 1 });
  assert.equal((await k2.s.devam()).durum, "bitti", "kaldığı yerden");
  const k3 = kur({ f: turdaSunucu().f, depo: depoIs(), simdi: () => 1, Pro: { cagri: [], sayfaOzet: sha, temasSayfasi: async () => { k3.s.iptal(); return { blob: new Blob([png(256, 1)], { type: "image/png" }) }; } } });
  await assert.rejects(k3.s.devam(), e => e.kod === "iptal");
  assert.deepEqual(k3.s.bekleyenler(), [], "iptal kaydı siler");
});

test("vpux37 inceleme 2 SR: önizleme o ana kadarki en iyi tur — puanı yükselen sürüm önizlemeye girer; puan düşünce sunucu en iyi turun kodlarına döner (geri_tur) ve önizleme onu gösterir; düşük puanlı ve henüz puanlanmamış yamalı kodlar hiç önizlenmez", async () => {
  const kd = n => `sahne(function (c, t, y) { /* tur ${n} */ });`;
  // tur 2: ilk kodlar 6 → yama "tur 2"; tur 3: "tur 2" 7 → yama "tur 3"; tur 4: "tur 3" 5 < 7 → geri: kodlar tur 3'te puanlanan "tur 2"; tur 5 son
  const puan = { 2: 6, 3: 7, 4: 5, 5: 6 };
  const srv = turdaSunucu({ tur_max: 5, ozel: (yol, g, st) => {
    if (!yol.startsWith(S.YOL.sayfa)) return null;
    const tur = Number(new URL(API + yol).searchParams.get("tur"));
    st.tur_no = tur;
    const geri = tur === 4;
    st.durum = tur >= st.tur_max ? "taslak" : "tur";
    const kod = geri ? kd(2) : kd(tur);
    st.kodlar.kapak = kod;
    return ndj({ t: "bekle" }, { t: "son", durum: st.durum, tur, tur_max: st.tur_max, puan: puan[tur], teslim_puan: geri ? 7 : puan[tur], geri_tur: geri ? 3 : 0,
      esik: 8, bitti: false, notlar: "", uygulanan: geri ? 0 : 1, deneme_hak: 0, sahneler: [{ id: "kapak", kod, yedek: false }] });
  } });
  const k = kur({ f: srv.f, depo: depoIs(), simdi: () => 1 });
  const r = await k.s.devam();
  assert.equal(r.durum, "taslak");
  const ara = k.tip("ara");
  assert.deepEqual(ara.map(a => a.tur), [1, 2, 3, 4], "ilk okuma + tur 2, 3, 4 (tur 5 son)");
  const kapak = ara.map(a => a.sahneler[0].kod);
  assert.equal(kapak[0], "sahne(function (c, t, y) { /* ilk kapak */ });");
  assert.equal(kapak[1], kapak[0], "tur 2: puanlanan ilk sürüm en iyi");
  assert.equal(kapak[2], kd(2), "tur 3: 'tur 2' sürümü 7 aldı, önizlemeye girdi");
  assert.equal(kapak[3], kd(2), "tur 4: 'tur 3' sürümü 5 aldı; sunucunun döndürdüğü en iyi tur");
  assert.ok(!kapak.includes(kd(3)), "düşük puanlı sürüm hiç önizlenmedi");
  assert.equal(ara[3].geri_tur, 3);
  assert.equal(ara[3].puan, 7, "teslim puanı (en iyi)");
  assert.deepEqual(k.Pro.cagri.map(c => c.sahneler[0].kod), ["sahne(function (c, t, y) { /* ilk kapak */ });", kd(2), kd(3), kd(2)], "çizim akışı değişmedi");
});

test("vpux37 SR dosya: başlık notu ?v=p42; 'ara' yalnız ilk okuma 'tur' ya da sunucu kuyruğu; tur sonrası yalnız süren işte; durdur() depoSil çağırmaz", () => {
  const SR = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/aivideo-pro-surucu.js", import.meta.url), "utf8");
  assert.ok(SR.includes("vpux37 (?v=p42"));
  assert.ok(SR.includes("if (!D.ara && (D.ilkDurum === 'tur' || (D.arka && !D.arkaDurgun)))"));
  const i = SR.indexOf("durdur() {"), j = SR.indexOf("},", i);
  assert.ok(i > 0 && !SR.slice(i, j).includes("depoSil"));
});

// ---------------------------------------------------------------- vpux42: sunucu vpux41 an düzeni — yedek kodda konu × an, an yapılarında aşama cümlesi ----------------------------------------------------------------
const YK_GUN = (karakterli = true) => ({ sema: "pro1", bicim: "konu", yapi: "gun_akisi", dil: "tr", baslik: "Bir day traderın günü", sure_ms: 30000, tohum: 5, palet: { ...YK_PAL, vurguUstu: "#1a1a1a" },
  karakterler: karakterli ? [{ id: "trader", ad: "Deniz", rol: "day trader", ifade: "mutlu" }] : [], secenekler: [],
  sahneler: [{ id: "kapak", duzen: "kapak", sure_ms: 4000, ...ykBos, metinler: [{ rol: "baslik", metin: "Bir day traderın günü" }], secenekler: [] },
    ...[["06:30", "Piyasa haberlerini tarıyor"], ["09:15", "Açılış zili, ilk işlem"], ["12:30", "Öğle arası, risk kontrolü"], ["15:45", "Son pozisyonu kapatıyor"], ["18:30", "Günün notlarını yazıyor"]]
      .map(([s, b], i) => ({ id: "an" + (i + 1), duzen: "an", sure_ms: 4400, ...ykBos, karakterler: karakterli ? ["trader"] : [], secenekler: [],
        metinler: [{ rol: "ust", metin: s }, { rol: "baslik", metin: b }, { rol: "alt", metin: "Grafikte kısa bir not ve bir kahve" }] })),
    { id: "son", duzen: "kapanis", sure_ms: 4000, ...ykBos, metinler: [{ rol: "cta", metin: "Takip et" }], secenekler: [] }], kapanis: "Takip et.", aciklama: "", etiketler: [] });

test("vpux42 SR: yedekKod konu × an kendi dalı — genel koddan ve madde dalından ayrı, ≤ 3002 bayt, sunucu denetiminden onarımsız, kp1 YASAK_SOZ/YASAK_BICIM'e takılmaz, önbellekli; numara argümanı yok sayılır; konu'nun öteki düzenleri ve öteki biçimlerin an düzeni bugünkü gibi", () => {
  const kod = S.yedekKod("konu", "an"), r = denetleOnar(kod);
  assert.notEqual(kod, S.YEDEK_KOD);
  assert.notEqual(kod, S.yedekKod("konu", "madde", 1));
  assert.notEqual(kod, S.yedekKod("konu", "madde"));
  assert.ok(Buffer.byteLength(kod) <= 3002, Buffer.byteLength(kod));
  assert.equal(r.ok, true, JSON.stringify(r.hatalar || r));
  assert.equal(r.onarim || r.onarildi || false, false);
  const blok = KP1.match(/var YASAK_SOZ = \[([\s\S]*?)\];/)[1].replace(/\/\*[\s\S]*?\*\//g, "");
  const yasak = [...blok.matchAll(/'([^']+)'/g)].map(m => m[1]);
  assert.ok(yasak.length > 10);
  const kimlik = new Set(kod.replace(/"(?:[^"\\]|\\.)*"/g, '""').match(/[A-Za-z_$][\w$]*/g));
  for (const w of yasak) assert.equal(kimlik.has(w), false, "yasak söz: " + w);
  const yb = KP1.match(/var YASAK_BICIM = (\/[^\n]*\/[a-z]*);/);
  if (yb) assert.equal(vm.runInNewContext(yb[1]).test(kod), false, "YASAK_BICIM");
  assert.equal(S.yedekKod("konu", "an"), kod, "önbellekli");
  assert.equal(S.yedekKod("konu", "an", 3), kod, "an numarasız");
  assert.equal(S.yedekKod("konu", "metin"), S.yedekKod("konu", "kapak") === S.yedekKod("konu", "metin") ? S.yedekKod("konu", "kapak") : S.yedekKod("konu", "metin"));
  assert.equal(S.yedekKod("ikili_sec", "an"), S.YEDEK_KOD, "konu dışı biçimde an düzeni genel kod");
  assert.equal(S.yedekKod("", "an"), S.YEDEK_KOD);
});

test("vpux42 SR: konu × an yedek çizimi — üstte vurgu renginde kapsül hap ve saat, sahnenin karakteri kp1 P.karakter (kim + renk; çizilemezse 0 numaralı figür), başlık + alt yazı güvenli alanda, satırlar binmez, yazılar figürün üstünde biter (1080 ve 360 px; karaktersiz ve saatsiz da)", () => {
  const uzun = "Piyasa açılmadan önce bütün haber akışını ve gece hareketlerini tek tek gözden geçiriyor ".repeat(2);
  for (const w of [1080, 360]) for (const karakterli of [true, false]) {
    const r = w / 1080, gy = 200 * r, gb = gy + 1520 * r, H = f => gy + 1520 * r * f;
    const p = YK_GUN(karakterli);
    p.sahneler[1].metinler[1].metin = uzun; p.sahneler[1].metinler[2].metin = uzun;
    const v = ykVeri(p, "an1");
    assert.equal(v.pro.duzen, "an");
    const L = ykCizB("konu", v, { w });
    const kar = L.filter(x => x.ad === "P.karakter");
    if (karakterli) {
      assert.equal(kar.length, 1, "figür bir kez " + w);
      assert.equal(kar[0].a[1], v.pro.karakterler[0].kim || "trader", "sunucu kadroEsle kim");
      assert.equal(kar[0].a[5].renk, v.pro.karakterler[0].renk || null, "renk sunucudan");
      assert.equal(kar[0].a[5].ifade, "mutlu");
    } else assert.equal(kar.length, 0, "karaktersiz: figür yok " + w);
    const yz = L.filter(x => x.ad === "c.fillText");
    assert.equal(yz[0].a[0], "06:30", "önce saat " + w);
    assert.ok(L.some(x => x.ad === "c.roundRect" || x.ad === "c.rect"), "kapsül");
    assert.ok(L.findIndex(x => x.ad === "c.fill") < L.findIndex(x => x.ad === "c.fillText" && x.a[0] === "06:30"), "hap önce, yazı üstünde");
    assert.ok(yz[0].a[3] <= 920 * r, "hap yazısı güvenli genişlikte");
    const ys = yz.slice(1).map(x => x.a[2]);
    assert.ok(ys.length >= 6, "başlık ve alt satırları " + ys.length);
    const bo = karakterli ? [64, 44] : [72, 52];
    for (let i = 1; i < ys.length; i++) assert.ok(ys[i] - ys[i - 1] >= Math.min(...bo) * r * 1.2 - 0.01, "satırlar binmez " + w + " " + i);
    assert.ok(Math.min(...ys) - bo[0] * r / 2 >= H(0.02) + 88 * r, "başlık haptan sonra " + w);
    assert.ok(Math.max(...ys) + bo[1] * r / 2 <= (karakterli ? H(1) - 1520 * r * 0.44 : gb), "yazılar figürün başından / güvenli alandan önce biter " + w + " " + karakterli);
  }
  // saatsiz an (hikâye): hap yok
  const p = YK_GUN(); p.sahneler[2].metinler = p.sahneler[2].metinler.filter(m => m.rol !== "ust");
  const L = ykCizB("konu", ykVeri(p, "an2"));
  assert.equal(L.some(x => x.ad === "c.roundRect" || x.ad === "c.rect"), false, "ust yoksa hap yok");
  assert.equal(L.filter(x => x.ad === "c.fillText")[0].a[0], "Açılış zili, ilk işlem");
  // kim çizilemezse 0 numaralı figür
  const L2 = ykCizB("konu", ykVeri(YK_GUN(), "an3"), { pro: { karakter: undefined } });
  assert.deepEqual(L2.filter(x => x.ad === "P.karakter").map(x => x.a[1]).slice(-1), [0], "yedek figür 0");
  // roundRect yoksa dikdörtgen (vm'de proxy her yöntemi verir: kodda yedek dal var)
  assert.ok(S.yedekKod("konu", "an").includes("if (c.roundRect) c.roundRect(") && S.yedekKod("konu", "an").includes("else c.rect("));
});

test("vpux42 SR: MESAJ_AN (TR/EN, 1+ cümle, boş yok); mesajListe yalnız konu biçiminin an yapılarında sahne aşamasında MESAJ_AN; madde yapıları, yapısız eski proje ve öteki aşamalar bugünkü gibi; AN_YAPI = sunucu an düzenli yapılar (pov dahil)", async () => {
  const { YAPI_KURAL, PRO_YAPI } = await import("./aivideo-pro-sema.js");
  assert.deepEqual([...S.AN_YAPI].sort(), PRO_YAPI.filter(y => YAPI_KURAL[y].duzen === "an").sort());
  for (const dil of ["tr", "en"]) {
    assert.ok(S.MESAJ_AN[dil].length >= 1 && S.MESAJ_AN[dil].every(x => typeof x === "string" && x.trim() && !/'|_/.test(x)), dil);
    for (const y of S.AN_YAPI) assert.deepEqual(S.mesajListe("sahne", "konu", dil === "en", y), S.MESAJ_AN[dil], dil + " " + y);
    for (const y of ["liste", "adim", "karsilastirma", "mit_gercek", null, undefined, "constructor"]) assert.deepEqual(S.mesajListe("sahne", "konu", dil === "en", y), S.MESAJ_BICIM[dil].konu, dil + " " + y);
    assert.deepEqual(S.mesajListe("yonet", "konu", dil === "en", "gun_akisi"), S.MESAJ[dil].yonet, "yalnız sahne aşaması");
    assert.deepEqual(S.mesajListe("sahne", "sohbet", dil === "en", "gun_akisi"), S.MESAJ_BICIM[dil].sohbet, "yapı yalnız konu biçiminde");
  }
  assert.equal(S.MESAJ_AN.tr[1], "Anlar sırayla kendi sahnelerine yerleşiyor.");
  assert.equal(S.MESAJ_AN.en[1], "Placing each moment on its own scene, in order.");
  for (const dil of ["tr", "en"]) {   // kanca ve kapanış cümlesi konu ile aynı, orta cümle maddeden değil anlardan söz eder
    assert.equal(S.MESAJ_AN[dil].length, S.MESAJ_BICIM[dil].konu.length);
    assert.deepEqual([S.MESAJ_AN[dil][0], S.MESAJ_AN[dil][2]], [S.MESAJ_BICIM[dil].konu[0], S.MESAJ_BICIM[dil].konu[2]], dil);
    assert.notEqual(S.MESAJ_AN[dil][1], S.MESAJ_BICIM[dil].konu[1], dil);
  }
});

test("vpux42 SR: yönetmen yanıtındaki konu projesinin yapısı sahne mesajını seçer (gün akışı → MESAJ_AN); yapısız konu projesi bugünkü konu cümleleri (TR/EN)", async () => {
  for (const en of [false, true]) for (const yapi of ["gun_akisi", undefined]) {
    const proje = { ...PROJE, bicim: "konu", baslik: "Bir day traderın günü", ...(yapi ? { yapi } : {}) };
    const { f } = sunucu({ ozel: (yol) => (yol === S.YOL.yonet ? ndj({ t: "son", durum: 200, is_id: IS, proje, denetim: { ok: true, hatalar: [] } }) : null) });
    let saat = 0;
    const k = kur({ f, en, simdi: () => (saat += S.MESAJ_ARALIK + 1) });
    await k.s.baslat({ istem: "Day traderın bir günü", bicim: "oto" });
    const sm = k.tip("mesaj").filter(m => m.adim === "sahne").map(m => m.metin), d = en ? "en" : "tr";
    const bek = yapi ? S.MESAJ_AN[d] : S.MESAJ_BICIM[d].konu;
    assert.ok(sm.length >= 2 && sm.every(x => bek.includes(x)), en + " " + yapi + " " + sm.join(" | "));
    assert.ok(sm.includes(bek[1]), "orta cümle " + en + " " + yapi);
  }
});
