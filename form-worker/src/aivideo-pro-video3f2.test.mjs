// video3 F2: kp1?v=5 — kabuk sürümü iş düzeyinde. v5 bildiren iş yeni belge ve alanları alır; bildirmeyen, v4 ve eski işler bayt bayt eskisi.
// Çalıştırma: node --test src/aivideo-pro-video3f2.test.mjs (ağ yok; LLM sahte)
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { PRO_DOC, PRO_DOC_V5_EK, PRO_KABUK_ESKI, PRO_KABUK_KAYIT, kabukSec, kabukYeni, isKabukYeni } from "./aivideo-pro-kutuphane-doc.js";
import { proSahneVeri, sahneIstem, sahneOnar, veriKayitlari } from "./aivideo-pro-sahne.js";
import { elestiriIstem } from "./aivideo-pro-elestir.js";
import { GORSEL_KOD } from "./aivideo-gorsel-dil.js";
import {
  generate, d1, APP, F18, IP, tok, freshDb, call, callHam, sahteFetch, akis, sahneAkis, ikili, isEkle, isOku, hepsiKod, png, ozet, SAHNE_IDLER,
} from "./aivideo-pro-test-ortam.mjs";

const require = createRequire(import.meta.url);
const AS = "../../sites/app.socialmediacorner.co/assets/";
const S = require(AS + "aivideo-pro-surucu.js"), P = require(AS + "aivideo-pro-projeler.js");
const KP1 = readFileSync(new URL("../../apps/smc-sahne/public/kp1.html", import.meta.url), "utf8");
const ISTEMCI = readFileSync(new URL(AS + "aivideo-pro.js", import.meta.url), "utf8");
const h = x => createHash("sha256").update(typeof x === "string" ? x : JSON.stringify(x)).digest("hex");
const bayt = x => Buffer.byteLength(typeof x === "string" ? x : JSON.stringify(x));
const YONET = "/gen/aivideo/pro/yonet", SAHNE = "/gen/aivideo/pro/sahne", IMZA = "/gen/aivideo/pro/imza";
const GOVDE = { istem: "1–4 arası bir kutu seç: pazarlama taktiği", bicim: "oto", dil: "tr", sure_sn: 30 };
const EK_BAS = "KABUK v5 EKLERİ — ";
const KIM = [{ id: "k1", ad: "Deniz", rol: "sahip", ifade: "mutlu" }];
const ornek = (o = {}) => ({ bicim: "konu", dil: "tr", baslik: "Örnek", tohum: 7, palet: { bg: "#101018" }, brif: { aci: "x" }, karakterler: KIM, secenekler: [], sahneler: [
  { id: "s1", duzen: "kapak", sure_ms: 3000, metinler: [{ rol: "baslik", metin: "Merhaba" }], karakterler: ["k1"], secenekler: [], yonerge: "ofis" },
  { id: "s2", duzen: "madde", sure_ms: 4000, metinler: [{ rol: "baslik", metin: "%40 artış" }], karakterler: ["k1"], secenekler: [], yonerge: "kutu" },
  { id: "s3", duzen: "kapanis", sure_ms: 3000, metinler: [{ rol: "cta", metin: "Yaz" }], karakterler: [], secenekler: [], yonerge: "" }], ...o });
const V = (id, deger = 42, x = {}) => ({ id, kaynak: "istem", olgu: null, deger, birim: "%", etiket: "örnek veri", donem: "2026", ...x });
const elestiriGirdi = (yeni) => ({ proje: ornek(), sahneler: [{ id: "s1", kod: "x" }], kurallar: null, png64: "AA", tur: 1, turMax: 2, ...(yeni === undefined ? {} : { yeni }) });
const sistem = g => g.system.map(x => x.text).join("\n");
const gov = ist => JSON.stringify(ist.body);

/* ---- v4 işleri bayt bayt eskisi: sha256 değerleri F2 öncesi koddan (e7a0e796b) ---- */
test("v4 sözleşmesi: belge, sahne ve eleştirmen istemi, sahne verisi F2 öncesiyle bayt bayt aynı; yeni alanlar projede olsa da v4 işe girmez", () => {
  const p = ornek(), v = proSahneVeri(p, "s2");
  assert.equal(h(PRO_DOC), "b0750b0d77df2c7597a687aa974f786f170d5bdb498727b0c5b9b682621701d3");
  assert.equal(h(v), "b0fb0ac34aa25c607c77a2e1e35317781e412a38883656bdb827a6b0fcf4de29");
  const s = sahneIstem(p, "s2", v.veri), e = elestiriIstem(elestiriGirdi());
  assert.equal(h(s.system), "ab8afe728bf766e432d4ae01215f59455e19db7106ec2680a92ae168b13cba8a");
  assert.equal(h(s), "92b7b12ca2df29dcf69f04214176bc915a4f66705cee3fd2723a4f230aff1ee8");
  assert.equal(h(e.system), "ba3047c9dd59bf2afb86f1885135038b8aa2efd34adee63bbc8977094ceb10b0");
  assert.equal(h(e), "37091b9e1ec81c8ab8ab745a7319e9bc05be4cafd5fd51a472f764750ed74dae");
  const q = ornek({ kart: [...GORSEL_KOD][0], veriler: [V("a")] });
  assert.equal(JSON.stringify(proSahneVeri(q, "s2")), JSON.stringify(v));
  assert.equal(JSON.stringify(proSahneVeri(q, "s2", false)), JSON.stringify(v));
});

test("kabuk seçimi: bildirilmeyen, v4 ve bozuk değer eski; v5 bildiren sayfa v5, v6 ve üstü bu sunucunun sürümü; iş satırı bozuksa eski", () => {
  assert.deepEqual([PRO_KABUK_ESKI, PRO_KABUK_KAYIT], ["kp1?v=4", "kp1?v=6"]);
  for (const k of [undefined, null, "", "kp1", "kp1?v=1", "kp1?v=4", "kp1?v=05x", "k5?v=9", "KP1?v=5", " kp1?v=5", "kp1?v=5\n", "kp1?v=5&x", 5, {}, ["kp1?v=5"], "kp1?v=99999"])
    assert.equal(kabukSec(k), PRO_KABUK_ESKI, JSON.stringify(k));
  assert.equal(kabukSec("kp1?v=5"), "kp1?v=5", "önbellekte kalan v5 istemcisi");
  for (const k of ["kp1?v=6", "kp1?v=7", "kp1?v=99"]) assert.equal(kabukSec(k), PRO_KABUK_KAYIT, k);
  assert.equal(kabukYeni(PRO_KABUK_KAYIT), true);
  for (const g of [undefined, null, "", "{", "null", "{}", "[]", '{"kabuk":"kp1?v=4"}', '{"kabuk":null}']) assert.equal(isKabukYeni({ girdi: g }), false, String(g));
  assert.equal(isKabukYeni(null), false);
  assert.equal(isKabukYeni({ girdi: '{"kabuk":"kp1?v=5"}' }), true);
});

test("v5 istemleri: eski belge aynen durur, ek bir kez ve önbellekli sistem bloğunda; blok sayısı ve ömrü değişmez", () => {
  const p = ornek(), v4 = sahneIstem(p, "s2", proSahneVeri(p, "s2").veri), v5 = sahneIstem(p, "s2", proSahneVeri(p, "s2", true).veri, "", null, true);
  const e4 = elestiriIstem(elestiriGirdi()), e5 = elestiriIstem(elestiriGirdi(true));
  for (const [a, b] of [[v4, v5], [e4, e5]]) {
    assert.equal(sistem(a).includes(EK_BAS), false);
    assert.equal(sistem(b).split(EK_BAS).length, 2);
    assert.equal(a.system.length, b.system.length);
    assert.deepEqual(a.system.map(x => x.cache_control), b.system.map(x => x.cache_control));
  }
  assert.ok(sistem(v5).includes(PRO_DOC) && sistem(v5).includes(PRO_DOC_V5_EK) && sistem(e5).includes(PRO_DOC_V5_EK));
  assert.equal(h(sahneIstem(p, "s2", {}, "", null, true).system), h(v5.system), "sistem bloğu projeden bağımsız (önbellek bütün işlerde ortak)");
});

test("bayt tavanı: v5 eki ≤ 5 KB; sahne sistemi en çok 7 KB, eleştirmen sistemi en çok 7 KB büyür", () => {
  const p = ornek(), fark = (a, b) => bayt(sistem(b)) - bayt(sistem(a));
  const sf = fark(sahneIstem(p, "s2", {}), sahneIstem(p, "s2", {}, "", null, true)), ef = fark(elestiriIstem(elestiriGirdi()), elestiriIstem(elestiriGirdi(true)));
  assert.ok(bayt(PRO_DOC_V5_EK) <= 5120, "ek " + bayt(PRO_DOC_V5_EK));
  assert.ok(sf > 0 && sf <= 7168, "sahne +" + sf);
  assert.ok(ef > 0 && ef <= 7168, "eleştiri +" + ef);
});

test("belge kp1 ile aynı: işlev, poz, ifade, tut ve giysi adları kabukta var; yasak sözcük yok; örnek kod denetimden geçer", () => {
  for (const ad of ["karakter", "balon", "kareler", "etki", "kamera", "buyukSayi", "yuzluk", "halka", "yaris", "olcek", "seri", "kaynak"]) {
    assert.ok(PRO_DOC_V5_EK.includes(`y.${ad}(`), ad);
    assert.match(KP1, new RegExp(`\\b${ad}: `), ad);
  }
  const satir = re => PRO_DOC_V5_EK.match(re)[1].split(",").map(x => x.trim().split(" ")[0]);
  for (const ad of [...satir(/ {2}poz: ([^\n]+)\.\n/), ...satir(/ {2}ifade: ([^.]+)\./), ...satir(/ {2}tut: ([^.]+)\./), ...satir(/giysi: ([^.]+)\./)])
    assert.match(KP1, new RegExp(`\\b${ad}\\b`), ad);
  const blok = KP1.match(/var YASAK_SOZ = \[([\s\S]*?)\];/)[1].replace(/\/\*[\s\S]*?\*\//g, "");
  const yasak = [...blok.matchAll(/'([^']+)'/g)].map(m => m[1]);
  assert.ok(yasak.length > 60);
  assert.equal(PRO_DOC_V5_EK.match(new RegExp(`\\b(${yasak.join("|")})\\b`)), null);
  const o = PRO_DOC_V5_EK.match(/Örnek \(iki kare\): (.+)$/)[1];
  const r = sahneOnar(`sahne(function(c, t, y){ var m = y.veri.metinler; c.fillStyle = y.palet.bg; c.fillRect(0, 0, y.w, y.h); ${o} });`);
  assert.equal(r.ok, true, JSON.stringify(r).slice(0, 300));
});

/* ---- y.veri.pro beyaz listesi ---- */
test("v5 sahne verisi: dil hep, kart yalnız bilinen kod, veriler doğrulanmış; v4 alanları aynı; 24 kayıt ve 16384 bayt sınırı", () => {
  const temel = proSahneVeri(ornek(), "s2").veri.pro, bos = proSahneVeri(ornek(), "s2", true).veri.pro;
  assert.deepEqual(bos, { ...temel, dil: "tr" });
  assert.equal(proSahneVeri(ornek({ dil: "en" }), "s2", true).veri.pro.dil, "en");
  const kod = [...GORSEL_KOD][0];
  assert.equal(proSahneVeri(ornek({ kart: kod }), "s2", true).veri.pro.kart, kod);
  for (const k of ["xx", "", 3, {}, "__proto__"]) assert.equal("kart" in proSahneVeri(ornek({ kart: k }), "s2", true).veri.pro, false);
  const temiz = veriKayitlari([V("a"), V("a", 9), V("a b"), V(""), V("b", "42"), V("b", NaN), V("b", Infinity), V("b", 1e16), V("b", 5, { kaynak: "uydurma" }), null, 7, [],
    V("c", -3.5, { gizli: "x", olgu: 2, kaynakAd: " Rapor ", yil: 2026, etiket: "e".repeat(500) })]);
  assert.deepEqual(temiz.map(x => [x.id, x.deger]), [["a", 42], ["c", -3.5]]);
  assert.deepEqual(Object.keys(temiz[1]), ["id", "kaynak", "olgu", "deger", "birim", "etiket", "donem", "kaynakAd", "yil"]);
  assert.equal(temiz[1].kaynakAd, "Rapor");
  assert.equal(temiz[1].etiket.length, 90);
  for (const k of [undefined, null, "x", {}, 5]) assert.deepEqual(veriKayitlari(k), []);
  const cok = Array.from({ length: 60 }, (_, i) => V("v" + i, i, { birim: "ğ".repeat(24), etiket: "ş".repeat(90), donem: "ı".repeat(40), kaynakAd: "ö".repeat(60) }));
  assert.equal(veriKayitlari(cok).length, 24);
  const sisman = ornek({ veriler: cok });
  sisman.sahneler[1].metinler = Array.from({ length: 24 }, () => ({ rol: "baslik", metin: "ü".repeat(400) }));
  const a = proSahneVeri(sisman, "s2"), b = proSahneVeri(sisman, "s2", true);
  assert.ok(bayt(b.veri) <= 16384, String(bayt(b.veri)));
  const { dil, kart, veriler, ...kalan } = b.veri.pro;
  assert.deepEqual(kalan, a.veri.pro, "ekler v4 alanlarını düşürmez");
  assert.ok((veriler || []).length < 24);
  const derin = (x, n = 0) => (x && typeof x === "object" ? Math.max(n, ...Object.values(x).map(y => derin(y, n + 1))) : n);
  assert.ok(derin(proSahneVeri(ornek({ veriler: [V("a")] }), "s2", true).veri.pro) <= 4);
});

/* ---- uçtan uca: /yonet → /sahne → /sayfa ---- */
const ac = async (db, ek = {}, proje = ikili()) => {
  const s = sahteFetch(akis(proje));
  const r = await call(db, { ...GOVDE, ...ek }, { path: YONET, f: s.f });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  return { id: r.body.is_id, ist: s.istekler[0] };
};
const yaz = async (db, id, sahne) => {
  const s = sahteFetch(sahneAkis());
  const r = await call(db, { is_id: id, sahne }, { path: SAHNE, f: s.f });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  return { r: r.body, metin: gov(s.istekler[0]) };
};
const eles = async (db, id) => {
  const p = png(), i = await call(db, { is_id: id, tur_no: 1, sha256: ozet(p) }, { path: IMZA });
  const s = sahteFetch(akis({ bitti: false, puan: 6, notlar: "n", yamalar: [] }));
  const r = await callHam(db, p, { is: id, tur: "1", imza: i.body.imza }, { f: s.f });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  return gov(s.istekler[0]);
};
const kabukYaz = (db, id, k) => { const g = JSON.parse(isOku(db, id).girdi || "{}"); if (k === undefined) delete g.kabuk; else g.kabuk = k; db.prepare("UPDATE aivideo_pro_is SET girdi = ? WHERE is_id = ?").run(JSON.stringify(g), id); };

test("uçtan uca: yeni istemcinin işi v5 (belge, kural ve dil); alanı göndermeyen ya da v4 bildiren eski istemcinin işi v4; yönetmen istemi hepsinde aynı", async () => {
  const db = freshDb(), yon = [];
  for (const [ek, kabuk, yeni] of [[{ kabuk: "kp1?v=6" }, "kp1?v=6", true], [{ kabuk: "kp1?v=5" }, "kp1?v=5", true], [{}, "kp1?v=4", false], [{ kabuk: "kp1?v=4" }, "kp1?v=4", false]]) {
    db.exec("DELETE FROM aivideo_pro_is");
    const { id, ist } = await ac(db, ek);
    yon.push(h(ist.body.system));
    assert.doesNotMatch(gov(ist), /kp1\?v=|KABUK v5/, "kabuk bildirimi yönetmene gitmez");
    assert.equal(JSON.parse(isOku(db, id).girdi).kabuk, kabuk);
    const { metin, r } = await yaz(db, id, SAHNE_IDLER[0]);
    assert.equal(metin.includes(EK_BAS), yeni);
    assert.equal(metin.includes('\\\\\\"dil\\\\\\":') || metin.includes('\\"dil\\":\\"tr\\"'), yeni);
    assert.equal(r.veri ? r.veri.pro.dil === "tr" : yeni, yeni);
    assert.equal(/kabuk[\\"]*:6/.test(metin), kabuk === "kp1?v=6", "kp6 işareti yalnız v6 işinde");
  }
  assert.equal(new Set(yon).size, 1, "yönetmenin statik öneki kabuktan bağımsız");
});

test("video3 kp6: v5 işinin verisi bayt bayt aynı, v6 yalnız kabuk işaretini ekler; belge tabure ve grubu, kurallar T ile U'yu taşır", () => {
  const p = ornek({ veriler: [V("a")] });
  const v5 = proSahneVeri(p, "s2", 5), v6 = proSahneVeri(p, "s2", 6);
  assert.equal(JSON.stringify(v5), JSON.stringify(proSahneVeri(p, "s2", true)));
  assert.equal("kabuk" in v5.veri.pro, false);
  const { kabuk, ...kalan } = v6.veri.pro;
  assert.equal(kabuk, 6);
  assert.deepEqual(kalan, v5.veri.pro);
  assert.equal(JSON.stringify(proSahneVeri(p, "s2", 4)), JSON.stringify(proSahneVeri(p, "s2")), "v4 işi eskisi gibi");
  for (const k of ["kp1?v=", "kp1?v=06x", "k7?v=9", 6, {}, null]) assert.equal(kabukSec(k), "kp1?v=4", String(k));
  assert.equal(kabukSec("kp1?v=99"), "kp1?v=6", "bilinmeyen ileri sürüm sunucunun bildiğine iner");
});

test("eleştirmen: v5 iş yeni belgeyle, v4 ve kabuğu kayıtsız eski iş eski belgeyle incelenir", async () => {
  for (const [k, yeni] of [["kp1?v=5", true], ["kp1?v=4", false], [undefined, false]]) {
    const db = freshDb(), id = isEkle(db, { durum: "tur", kodlar: hepsiKod() });
    kabukYaz(db, id, k);
    assert.equal((await eles(db, id)).includes(EK_BAS), yeni, String(k));
  }
});

test("yarım kalmış eski iş: kabuğu v3, v4 ya da kayıtsız iş kalan sahnelerini eski belgeyle sürdürür; açılan v5 iş her sahnede v5 kalır", async () => {
  for (const k of [undefined, null, "kp1?v=3", "kp1?v=4"]) {
    const db = freshDb(), id = isEkle(db, { durum: "sahne" });
    kabukYaz(db, id, k);
    for (const s of SAHNE_IDLER.slice(0, 2)) assert.equal((await yaz(db, id, s)).metin.includes(EK_BAS), false, `${k} ${s}`);
  }
  const db = freshDb(), { id } = await ac(db, { kabuk: "kp1?v=5" });
  for (const s of SAHNE_IDLER.slice(0, 3)) assert.equal((await yaz(db, id, s)).metin.includes(EK_BAS), true);
});

/* ---- karakter tohumu iş düzeyinde ---- */
test("tohum: model planda ne yazarsa yazsın kayıtlı proje işin tohumunu taşır; istemci bunu bütün sahnelere tek proje olarak verir", async () => {
  const db = freshDb(), { id } = await ac(db, { kabuk: "kp1?v=5" }, { ...ikili(), tohum: 123 });
  const is = isOku(db, id), p = JSON.parse(is.proje);
  assert.ok(Number.isInteger(is.tohum));
  assert.equal(p.tohum, is.tohum);
  const r = await call(db, { is_id: id }, {});
  assert.equal(r.body.proje.tohum, is.tohum, "durum yanıtı (önizleme ve dışa aktarma) aynı tohum");
  assert.match(KP1, /kisiKimlik/);
});

/* ---- istemci ---- */
const KAYNAK = (ISTEMCI.match(/https:\/\/smc-sahne\.pages\.dev\/kp1\?v=\d+/) || [""])[0];
function bagla(db, llm, { eskiSunucu = false } = {}) {
  const ENV = { DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "s", TURNSTILE_SECRET: "t", GEN_MODEL: "claude-sonnet-5-5",
    GEN_PER_DAY: "3", GEN_IP_PER_DAY: "10", GEN_DAILY_CAP: "300", AIVIDEO_ENABLED: "1", AIVIDEO_F18: F18({ acik: "" }) };
  const govdeler = [];
  const f = async (u, init) => {
    const url = new URL(u);
    let b = init.body instanceof Blob ? new Uint8Array(await init.body.arrayBuffer()) : init.body;
    if (typeof b === "string") {
      const o = JSON.parse(b);
      if (url.pathname === YONET) govdeler.push({ ...o });
      if (eskiSunucu) { delete o.kabuk; b = JSON.stringify(o); }   // F2 öncesi sunucu alanı okumaz: işe v4 yazar, v4 belgeyle sürer
    }
    const bb = typeof b === "string" ? new TextEncoder().encode(b) : b;
    const req = new Request("https://forms.test" + url.pathname + url.search, { method: init.method, headers: { ...init.headers, "cf-connecting-ip": IP, "content-length": String(bb.length) }, body: bb });
    const bek = [], res = await generate(req, new URL(req.url), ENV, APP, { waitUntil: p => bek.push(p) }, { fetch: llm });
    const m = await res.text();
    await Promise.all(bek);
    return new Response(m, { status: res.status, headers: { "content-type": res.headers.get("content-type") || "" } });
  };
  return { f, govdeler };
}
async function surucu({ kaynak, eskiSunucu } = {}) {
  const db = freshDb(), m = new Map(), olay = [];
  const llm = sahteFetch(akis(), ...SAHNE_IDLER.map(() => sahneAkis()), akis({ bitti: true, puan: 9, notlar: "", yamalar: [] }));
  const w = bagla(db, llm.f, { eskiSunucu });
  const Pro = { temasSayfasi: async () => ({ blob: new Blob([png()], { type: "image/png" }) }), sayfaOzet: async b => ozet(new Uint8Array(await b.arrayBuffer())), ...(kaynak && { KAYNAK: kaynak }) };
  const s = S.olustur({ api: "https://api.test/", fetch: w.f, jeton: () => tok("B"), depo: { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) },
    Pro, olay: (t, v) => olay.push([t, v]), uyku: async () => {}, simdi: () => 0 });
  const r = await s.baslat({ istem: "Bu hafta denenecek 4 pazarlama taktiği", bicim: "ikili_sec", dil: "tr", sure_sn: 30 });
  assert.deepEqual(olay.filter(x => x[0] === "hata"), []);
  assert.equal(r.durum, "bitti");
  const sonraki = llm.istekler.slice(1).map(gov);
  return { db, r, kabuk: JSON.parse(isOku(db, r.is_id).girdi).kabuk, govde: w.govdeler[0], yeni: sonraki.map(x => x.includes(EK_BAS)) };
}
test("sürücü gerçek uçlara karşı: yeni istemci + yeni sunucu v6; önbellekteki v5 istemcisi v5; yeni istemci + eski sunucu v4; eski istemci (bildirim yok) + yeni sunucu v4; hepsi 'bitti'", async () => {
  assert.ok(KAYNAK.endsWith("/kp1?v=6"));
  const a = await surucu({ kaynak: KAYNAK });
  assert.equal(a.govde.kabuk, "kp1?v=6");
  assert.equal(a.kabuk, "kp1?v=6");
  assert.ok(a.yeni.length === 7 && a.yeni.every(Boolean), "6 sahne + eleştiri");
  const d = await surucu({ kaynak: KAYNAK.replace("v=6", "v=5") });
  assert.equal(d.kabuk, "kp1?v=5");
  assert.ok(d.yeni.every(Boolean));
  const b = await surucu({ kaynak: KAYNAK, eskiSunucu: true });
  assert.equal(b.kabuk, "kp1?v=4");
  assert.ok(b.yeni.every(x => !x));
  const c = await surucu({});
  assert.equal("kabuk" in c.govde, false);
  assert.equal(c.kabuk, "kp1?v=4");
  assert.ok(c.yeni.every(x => !x));
  for (const k of [a.kabuk, b.kabuk, c.kabuk, d.kabuk, null, "kp1?v=1"]) assert.equal(P.kabukUyum(k, KAYNAK), "uyumlu", String(k));
  // eski sekme (kp1?v=5) v6 işi açmaz, sayfayı yeniletir; yayın sırası bu yüzden istemci → sunucu
  assert.equal(P.kabukUyum("kp1?v=6", KAYNAK.replace("v=6", "v=5")), "yeni");
});
