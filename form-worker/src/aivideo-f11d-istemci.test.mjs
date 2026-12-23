// node --test src/aivideo-f11d-istemci.test.mjs — F11d istemci boşlukları (sema / kompozitör / akış / aivideo.js):
//   1) istemci aivideoTemizle yaratıcı filmde sunucuyla birebir (yeniFilm yolu dahil: tempo/bölüm/geçiş korunur, hareket yok)
//   2) yaratıcı kipte amaç/ton yalnız kullanıcı seçtiyse gider (standart kip aynen)
//   3) sema sahneTemizle gorsel'i korur (kabuk k2 tarafı apps/smc-sahne/test/kabuk.test.mjs)
//   4) yaratıcıda Geliştir adayları sahne 0 + kapanış dahil (≤40), seçim ≤16 (sahne-host VIDEO_SAHNE_MAX); standart birebir 3
//   5) inceleme: revize kipi sıra ölçütüyle (F1), düzenleyici kipi çevirmez (F2), eski anlık amaç/ton seçilmemiş (F4)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire, registerHooks } from "node:module";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };

const W = await import("./aivideo.js");
const { ORNEK_FILM_1 } = await import("./aivideo-istem.js");
const req = createRequire(import.meta.url);
const KOK = "../../sites/app.socialmediacorner.co/assets/";
const S = req(KOK + "aivideo-sema.js");
const KY = req(KOK + "aivideo-paket/kayit.js");
for (const ad of S.TARZ) KY.kaydet(req(KOK + "aivideo-paket/" + ad + ".js"));
const C = req(KOK + "aivideo-kompozitor.js");
const AK = req(KOK + "aivideo-akis.js");
const oku = p => readFileSync(new URL(KOK + p, import.meta.url), "utf8");
const JS = oku("aivideo.js");
const kopya = x => JSON.parse(JSON.stringify(x));

/* aivideo.test.mjs F11d örneğiyle aynı biçim: yaratıcı plan çıktısı (tür yok, veri alt nesnesi, görsel sahne tarifi) */
const HAM = () => ({ baslik: "x", bpm: 120, tarz: "veri", muzik: { ruh: "kurumsal" }, sahneler: [
  { satirlar: ["Açılış sözü"], gorsel: "g0 mor zemin", vurus: 4 },
  { satirlar: ["Oran"], gorsel: "g1", vurus: 8, veri: { grafik: { tip: "bars", birim: "%", noktalar: [{ e: "A", d: 10 }, { e: "B", d: 20 }] } } },
  { satirlar: ["Akış"], gorsel: "g2", vurus: 8, veri: { dugumler: [{ e: "Bir" }, { e: "İki" }], baglar: [[0, 1]] } },
  { satirlar: ["Kartlar"], gorsel: "g3", vurus: 8, veri: { kartlar: [{ b: "X", a: "Bir açıklama" }, { b: "Y", a: "İki açıklama" }] } },
  { satirlar: ["Son söz"], gorsel: "g4", vurus: 8, veri: { kartlar: [{ b: "Z", a: "düşer" }] } },
] });
/* OZ.isaretle ile aynı: istemci sunucu yanıtındaki özel sahneleri tur 'ozel' yapar (F11c: yaratıcıda hepsi) */
const isaretle = (film, hepsi = true) => {
  film.sahneler.forEach((s, i) => { if (hepsi || i === 0) { s.ozel = { teknik: "cv", yedek_tur: s.tur, kod_id: "p" + i }; s.tur = "ozel"; } });
  return film;
};

/* ---------- 1) sema yaratıcı yol = sunucu ---------- */
test("F11d sema aivideoTemizle yaratıcı: istemci = sunucu (ham plan, tarz hedefli/hedefsiz, eski kayıt); sabit nokta", () => {
  for (const hedef of [{ sure: 30, yaratici: true }, { sure: 45, yaratici: true, tarz: "kinetik", dil: "en" }, { yaratici: true, palet: "gece", kaynakli: true }]) {
    const w = W.aivideoTemizle(HAM(), hedef), s = S.aivideoTemizle(HAM(), hedef);
    assert.ok(w.ok && s.ok, JSON.stringify(hedef));
    assert.deepEqual(s.film, w.film, "film: " + JSON.stringify(hedef));
    assert.deepEqual(s.uyarilar, w.uyarilar, "uyarılar: " + JSON.stringify(hedef));
    assert.deepEqual(s.film.sahneler.map(x => x.gorsel), ["g0 mor zemin", "g1", "g2", "g3", "g4"], "gorsel korunur");
    assert.deepEqual(s.film.sahneler.map(x => x.bolum), ["build", "build", "build", "build", "resolve"], "hook/peak zorlaması yok");
    // temiz film yaratıcı yoldan ikinci kez geçince değişmez (istemci sunucu çıktısını yeniden temizler)
    const t2 = S.aivideoTemizle(kopya(s.film), { ...hedef, tarz: s.film.tarz });
    assert.deepEqual(t2.film, s.film, "sabit nokta");
  }
  assert.equal(S.aivideoTemizle(HAM(), { sure: 30, yaratici: true }).film.tarz, "minimal", "modelin tarzı yok sayılır (sunucuyla aynı)");
  const e = S.aivideoTemizle(kopya(ORNEK_FILM_1), { sure: 30, yaratici: true }), we = W.aivideoTemizle(kopya(ORNEK_FILM_1), { sure: 30, yaratici: true });
  assert.ok(e.ok); assert.deepEqual(e.film, we.film, "eski (tur'lu) kayıt");
  // dışa açık yardımcılar: yaraticiSahne veri → tür (son sahne satırlıysa kapanış), yaraticiTamamla sunucuyla aynı
  assert.equal(S.yaraticiSahne(kopya(HAM().sahneler[1]), false).tur, "data");
  assert.equal(S.yaraticiSahne(kopya(HAM().sahneler[4]), true).tur, "kapanis");
  assert.equal(S.yaraticiSahne(kopya(HAM().sahneler[2]), false).tur, "diagram");
  const oz = { tur: "ozel", ozel: { teknik: "cv" } };
  assert.equal(S.yaraticiSahne(oz, true), oz, "tür/özel sahneye dokunulmaz");
  const f1 = { tarz: "yok", sahneler: [{ tur: "kapanis", satirlar: ["a"] }, { tur: "grid", satirlar: ["son"], kartlar: [{ b: "x" }] }] };
  assert.deepEqual(S.yaraticiTamamla(kopya(f1)), W.yaraticiTamamla(kopya(f1)));
});

test("F11d sema standart yol değişmedi: yaratici bayrağı yokken hook/peak akışı, gorsel yalnız string ≤200", () => {
  const r = S.aivideoTemizle(kopya(ORNEK_FILM_1), { sure: 30 }), w = W.aivideoTemizle(kopya(ORNEK_FILM_1), { sure: 30 });
  assert.deepEqual(r.film, w.film);
  assert.equal(r.film.sahneler[0].bolum, "hook");
  const s = S.sahneTemizle({ tur: "kinetic", satirlar: ["a"], gorsel: "x".repeat(300) }, {});
  const sw = W.sahneTemizle({ tur: "kinetic", satirlar: ["a"], gorsel: "x".repeat(300) }, {});
  assert.deepEqual(s, sw, "sahneTemizle gorsel: istemci = sunucu");
  assert.equal(s.gorsel.length, 200);
  for (const g of [5, "", "   ", null, ["x"]]) assert.deepEqual(S.sahneTemizle({ tur: "kinetic", satirlar: ["a"], gorsel: g }, {}), W.sahneTemizle({ tur: "kinetic", satirlar: ["a"], gorsel: g }, {}), JSON.stringify(g));
  assert.ok(!("gorsel" in S.sahneTemizle({ tur: "kinetic", satirlar: ["a"], gorsel: "  " }, {})), "boş tarif alan açmaz");
  assert.ok(!("gorsel" in S.sahneTemizle({ tur: "kinetic", satirlar: ["a"] }, {})), "alan yoksa eklenmez");
});

test("F11d sema revizeTemizle secenek.yaratici: revizeAkis yok (sunucu yaratıcı çıktısının sabit noktası); 3 argüman = eski davranış", () => {
  const film = W.aivideoTemizle(HAM(), { sure: 30, yaratici: true }).film;
  isaretle(film);
  const gon = new Map(film.sahneler.map((s, i) => [i, kopya(s)]));
  const raw = { sahneler: [{ i: 0, sahne: { satirlar: ["Yeni açılış"], gorsel: "yeni" } }, { i: 4, sahne: { satirlar: ["Yeni son"], gorsel: "son" } }] };
  const w = W.revizeTemizle(kopya(raw), gon, { dil: "tr", bpm: film.bpm, sahne_sayisi: film.sahneler.length }, { yaratici: true });
  assert.ok(w.ok, JSON.stringify(w));
  const s = S.revizeTemizle({ sahneler: kopya(w.sahneler) }, gon, { dil: "tr", bpm: film.bpm }, { yaratici: true });
  assert.ok(s.ok);
  assert.deepEqual(s.sahneler, w.sahneler, "istemci sunucunun yaratıcı çıktısını bozmaz (sahne 0 hook/cut olmaz)");
  // aynı girdi standart yoldan: sahne 0 hook + cut (revizeAkis) — eski davranış
  const st = S.revizeTemizle({ sahneler: kopya(w.sahneler) }, gon, { dil: "tr", bpm: film.bpm });
  const s0 = st.sahneler.find(x => x.i === 0).sahne;
  assert.deepEqual([s0.bolum, s0.gecis], ["hook", "cut"]);
  assert.deepEqual(S.revizeTemizle({ sahneler: kopya(w.sahneler) }, gon, { dil: "tr", bpm: film.bpm }, { yaratici: false }), st, "yaratici:false = 3 argüman");
});

/* ---------- 1b) kompozitör yeniFilm yaratıcı yolu ---------- */
test("F11d kompozitör: yaratıcı film (ilk/son sahne özel) tempo/vuruş/bölüm/geçiş korunur, hareket yok, tohum + imza kurulur", () => {
  const temiz = S.aivideoTemizle(HAM(), { sure: 30, yaratici: true, tarz: "kinetik" }).film;
  for (const hepsi of [true, false]) {
    const film = isaretle(kopya(temiz), hepsi);
    assert.equal(C.yaraticiMi(film), true);
    const once = kopya(film);
    for (const tohum of [1, 77, 123456]) {
      const r = C.uret(kopya(film), { tohum, sure: 30, gecmis: [] });
      assert.ok(r.imza && S.IMZA_RE.test(r.imza), "imza");
      assert.equal(r.film.tohum, r.tohum);
      assert.equal(r.film.bpm, once.bpm, "bpm (sunucu süre kapısı) korunur");
      assert.equal(r.film.tarz, "kinetik");
      assert.deepEqual(r.film.sahneler.map(x => [x.tur, x.vurus, x.bolum, x.gecis]), once.sahneler.map(x => [x.tur, x.vurus, x.bolum, x.gecis]), "tohum " + tohum);
      assert.ok(r.film.sahneler.every(x => !("hareket" in x)), "yaratıcıda hareket yazılmaz");
      assert.deepEqual(r.film.sahneler.map(x => x.gorsel), once.sahneler.map(x => x.gorsel));
      // istemci temizleyicinin (yaratıcı yol) sabit noktası
      const t = S.aivideoTemizle(kopya(r.film), { dil: r.film.dil, palet: r.film.palet, tarz: r.film.tarz, kaynakli: true, yaratici: true });
      assert.ok(t.ok); assert.deepEqual(t.film, r.film);
    }
    // yeniFilm (aivideo.js akışı) aynı sonucu verir ve geçmişe imza yazar
    const depo = {}, w = { localStorage: { getItem: k => (k in depo ? depo[k] : null), setItem: (k, v) => { depo[k] = String(v); }, removeItem: k => { delete depo[k]; } } };
    const y = C.yeniFilm(kopya(film), w, { sure: 30, tohum: 9 });
    assert.deepEqual(y.sahneler.map(x => [x.vurus, x.bolum, x.gecis]), once.sahneler.map(x => [x.vurus, x.bolum, x.gecis]));
    assert.equal(C.gecmisOku(w).length, 1);
  }
});

test("F11d kompozitör: standart film yaratıcı sayılmaz, hedef ve çıktı eski yol (hareket yazılır, tohum aynı → aynı film)", () => {
  const f = S.sablonUret(S.SABLONLAR[0].id, {}, { dil: "tr", sure: 30, tarz: "kinetik" }).film;
  assert.equal(C.yaraticiMi(f), false);
  // özel sahne ortada ise (F11 standart Yaratıcı sahne) yine standart
  const orta = kopya(f); orta.sahneler[1] = { ...orta.sahneler[1], ozel: { teknik: "cv", yedek_tur: orta.sahneler[1].tur }, tur: "ozel" };
  assert.equal(C.yaraticiMi(orta), false);
  assert.equal(C.yaraticiMi(null), false); assert.equal(C.yaraticiMi({ sahneler: [] }), false);
  const a = C.uret(kopya(f), { tohum: 42, sure: 30, gecmis: [] }), b = C.uret(kopya(f), { tohum: 42, sure: 30, gecmis: [] });
  assert.deepEqual(a.film, b.film);
  assert.ok(a.film.sahneler.some(x => x.hareket), "standartta hareket kurulur");
  assert.ok(!a.film.sahneler.some(x => x.bolum === "peak") || a.film.sahneler.filter(x => x.bolum === "peak").length === 1);
});

/* ---------- 4) akış: Geliştir adayları / durum / gövde ---------- */
test("F11d akış: yaratıcıda adaylar 0..n-1 (kapanış dahil, ≤40), düz sahne 'cevir' (metin yok), gövde ≤16; standart 3", () => {
  const oz = (i, son) => ({ tur: "ozel", satirlar: ["s" + i], ozel: { teknik: "cv", yedek_tur: son ? "kapanis" : "kinetic", kod_id: "p" + i } });
  const n = 45;
  const buyuk = { sahneler: Array.from({ length: n }, (_, i) => (i === 3 ? { tur: "kinetic", satirlar: ["düz"] } : oz(i, i === n - 1))) };
  assert.equal(AK.SAHNE_MAX, 40);
  assert.equal(AK.yaraticiMi(buyuk), true);
  assert.deepEqual(AK.gelistirAdaylar(buyuk).map(x => x.i), Array.from({ length: 40 }, (_, k) => k), "üst sınır SAHNE_MAX");
  const d = AK.gelistirDurum(buyuk, [0, 3, 5]);
  assert.deepEqual(d.sinif, { 0: "ozel", 3: "cevir", 5: "ozel" });
  assert.equal(d.hepsiMetin, false);
  const kucuk = { sahneler: [oz(0), { tur: "kinetic", satirlar: ["a"] }, { tur: "grid", satirlar: ["b"] }, { tur: "kinetic", satirlar: ["c"] }, { tur: "kinetic", satirlar: ["d"] }, oz(5, true)] };
  const dk = AK.gelistirDurum(kucuk, [1, 2, 3, 4]);
  assert.deepEqual(dk.sinif, { 1: "cevir", 2: "cevir", 3: "cevir", 4: "cevir" }, "OZEL_SAYI yaratıcıda sınır değil");
  // F11d inceleme (F5): seçim üst sınırı sahne-host VIDEO_SAHNE_MAX (16); üstü videoda yedeğe düşerdi
  const H = req(KOK + "aivideo-sahne-host.js");
  assert.equal(AK.GELISTIR_YAR_MAX, 16);
  assert.equal(AK.GELISTIR_YAR_MAX, Math.min(AK.SAHNE_MAX, H.VIDEO_SAHNE_MAX));
  const g16 = AK.gelistirGovde(buyuk, "abcDEF0123456789", Array.from({ length: 16 }, (_, k) => k), "daha canlı");
  assert.ok(g16 && g16.govde.sahneler.length === 16, "16 sahne gönderilebilir");
  assert.equal(AK.gelistirGovde(buyuk, "abcDEF0123456789", Array.from({ length: 17 }, (_, k) => k), "daha canlı"), null, "17 sahne reddedilir");
  assert.equal(AK.gelistirGovde(buyuk, "abcDEF0123456789", [40], "daha canlı"), null, "40. dizin aday değil");
  // standart film: kurallar birebir (sahne 0 / kapanış yok, en çok 3, 4. özele çevrilemeyen 'metin')
  const std = { sahneler: [{ tur: "kinetic", satirlar: ["k"] }, { tur: "ozel", satirlar: ["o"], ozel: { teknik: "cv", yedek_tur: "kinetic" } }, { tur: "kinetic", satirlar: ["1"] }, { tur: "kinetic", satirlar: ["2"] }, { tur: "grid", satirlar: ["3"] }, { tur: "kapanis", satirlar: ["son"] }] };
  assert.equal(AK.yaraticiMi(std), false);
  assert.deepEqual(AK.gelistirAdaylar(std).map(x => x.i), [1, 2, 3, 4]);
  assert.deepEqual(AK.gelistirDurum(std, [2, 3, 4]).sinif, { 2: "cevir", 3: "cevir", 4: "metin" });
  assert.equal(AK.gelistirGovde(std, "abcDEF0123456789", [1, 2, 3, 4], "daha canlı"), null, "standartta 4 sahne reddedilir");
  assert.ok(AK.gelistirGovde(std, "abcDEF0123456789", [1, 2, 3], "daha canlı"));
});

/* ---------- 2) + bağlantılar: aivideo.js kaynak sözleşmesi ---------- */
test("F11d aivideo.js: yaratıcıda amaç/ton yalnız seçildiyse; yaratıcı temizlik yolları; Geliştir max; dosya ≤900 satır", () => {
  assert.ok(JS.split("\n").length <= 900, "satır sınırı");
  assert.match(JS, /var amacSec=false,tonSec=false;amac\.addEventListener\('change',function\(\)\{amacSec=true\}\);ton\.addEventListener\('change',function\(\)\{tonSec=true\}\);/);
  assert.match(JS, /if\(yar\)govde\.kip='yaratici';if\(yar&&!amacSec\)delete govde\.amac;if\(yar&&!tonSec\)delete govde\.ton;/, "yalnız yaratıcıda ve seçilmediyse düşer");
  assert.match(JS, /akis:ak\.anlik\(\),amacSec:amacSec,tonSec:tonSec[,}]/, "İstemi geliştir/geri al anlık görüntüsü seçimi taşır");
  assert.match(JS, /if\(AD\.amac\[b\.amac\]\)\{amac\.value=b\.amac;amacSec=sv===true\|\|b\.amacSec===true\}if\(AD\.ton\[b\.ton\]\)\{ton\.value=b\.ton;tonSec=sv===true\|\|b\.tonSec===true\}/, "yalnız açıkça seçilmiş anlık ya da sunucu brifi (F12-1) seçilmiş sayılır");
  assert.match(JS, /function doldur\(b,sv\)\{var n=0;konu\.value=b\.konu;\/\*[^*]*\*\/if\(!sv\|\|!kitle\.value\.trim\(\)\|\|kitle\.value===kitleSv\)\{kitle\.value=b\.kitle\|\|'';kitleSv=sv\?kitle\.value:b\.kitleSv\}/, "F12-1: sunucu brifi elle yazılmış kitleyi ezmez; önceki Geliştir'in kitlesi güncellenir");
  assert.match(JS, /onceki=null,kitleSv=null;/, "F12-1: kitleSv başlangıçta yok");
  assert.match(JS, /amacSec:amacSec,tonSec:tonSec,kitleSv:kitleSv,brif:br\?br\.anlik\(\):null\}\}/, "F12-1: Geri al kitleSv'yi de geri getirir");
  assert.match(JS, /onceki=anlik\(\);var an=doldur\(b,true\),n=aiSay\(\);/, "F12-1: İstemi geliştir sunucu brifiyle doldurur");
  assert.match(JS, /function geriYukle\(\)\{if\(!onceki\)return;doldur\(onceki\);/, "F12-1: Geri al sv olmadan (eski bayraklar)");
  assert.match(JS, /S\.aivideoTemizle\(y\.film,yar\?\{dil:v\.dil,sure:v\.sure,palet:v\.palet,tarz:y\.film&&y\.film\.tarz,renkler:v\.renkler,kaynakli:true,yaratici:true\}:\{dil:v\.dil,sure:v\.sure,palet:v\.palet,tarz:v\.tarz,renkler:v\.renkler,kaynakli:true\}\)/, "plan: standart hedef birebir eski");
  assert.match(oku("aivideo-taslak-db.js"), /S\.aivideoTemizle\(f,OZ\.yaraticiFilm\(f\)\?\{dil:dil,tarz:f\.tarz,kaynakli:true,yaratici:true\}:\{dil:dil,kaynakli:true\}\)/, "kayıt okuma");
  assert.match(JS, /tarz:y\.film\.tarz,renkler:g\.renkler,kaynakli:true,yaratici:true\}\)/, "Benzerini yap");
  assert.match(JS, /S\.revizeTemizle\(y,gon,\{dil:f\.dil,bpm:f\.bpm\},govde\.kip==='yaratici'\?\{yaratici:true\}:undefined\)/, "revize");
  assert.match(JS, /max:AK\.yaraticiMi\(f\)\?AK\.GELISTIR_YAR_MAX:3/, "Geliştir paneli sınırı");
  assert.match(JS, /AK\.yaraticiMi\(f\)\?\{yaratici:true\}:undefined/, "Geliştir yanıtı temizliği");
  assert.ok(!/console\.log\([^)]*(konu|istek|metin)/.test(JS), "kullanıcı metni log'a yazılmaz");
});

test("F12-7f sahne-host: kabuk k6 ?v=2 (inceleme düzeltmesi: atlama sınırı/O(n) öğe sayımı/küme alan sınırı; k5'in üst kümesi: atlamalar[]/atlanan_oge + 2D-2 a/b/e; k5, k3, k2 ve k1 eski istemciler için durur)", () => {
  assert.match(oku("aivideo-sahne-host.js"), /'https:\/\/smc-sahne\.pages\.dev\/k6\?v=2'/);
});

/* ---------- 5) inceleme düzeltmeleri ---------- */
const OZ_ = (s, yt) => ({ ...s, tur: "ozel", ozel: { teknik: "cv", yedek_tur: yt || s.tur || "kinetic" } });
const STD_ORTA = () => {
  const f = S.sablonUret(S.SABLONLAR[0].id, {}, { dil: "tr", sure: 30, tarz: "kinetik" }).film;
  f.sahneler[1] = OZ_(f.sahneler[1]);  // F11 standart Yaratıcı sahne / standart ebeveynin Geliştir çocuğu: özel yalnız ortada
  return f;
};

test("F11d inceleme F1: ortada özel sahnesi olan standart film revizeye standart gider; çıktı eski standart çıktıyla bayt bayt aynı", () => {
  const f = STD_ORTA();
  assert.ok(f.sahneler.length >= 3 && f.sahneler[0].tur !== "ozel" && f.sahneler[f.sahneler.length - 1].tur !== "ozel");
  assert.equal(AK.yaraticiMi(f), false, "ölçüt: ilk/son sahne özel değil → standart");
  // revize gövdesinde kip yalnız sıra ölçütüyle (AK.yaraticiMi) yazılır; eski "herhangi biri özel" kuralı yok
  assert.match(JS, /sahne_sayisi:f\.sahneler\.length\}\};\/\*[^*]*\*\/if\(AK\.yaraticiMi\(f\)\)govde\.kip='yaratici';/);
  assert.ok(!/some\(function\(z\)\{return z&&z\.tur==='ozel'\}\)\)govde\.kip/.test(JS), "herhangi-özel ölçütü kalktı");
  // istemci ve sunucu: kipsiz (standart) temizlik = 3 argümanlı eski çağrı; revizeAkis uygulanır (i=0 → hook/cut)
  const gon = new Map([[0, kopya(f.sahneler[0])], [2, kopya(f.sahneler[2])]]);
  const ham = { sahneler: [
    { i: 2, sahne: { ...kopya(f.sahneler[2]), satirlar: ["Yeni ikinci"], bolum: "peak", gecis: "flash" } },
    { i: 0, sahne: { ...kopya(f.sahneler[0]), satirlar: ["Yeni açılış"], bolum: "build", gecis: "push" } },
  ] };
  const oz = { dil: f.dil, bpm: f.bpm, sahne_sayisi: f.sahneler.length };
  const eski = W.revizeTemizle(kopya(ham), gon, oz);
  assert.equal(eski.ok, true);
  assert.deepEqual(W.revizeTemizle(kopya(ham), gon, oz, { yaratici: false }), eski, "sunucu: kip standart → eski yol");
  assert.deepEqual(S.revizeTemizle(kopya(ham), gon, { dil: f.dil, bpm: f.bpm }, undefined), eski, "istemci: seçeneksiz → sunucunun eski çıktısı");
  assert.equal(JSON.stringify(S.revizeTemizle(kopya(ham), gon, { dil: f.dil, bpm: f.bpm })), JSON.stringify(eski), "bayt bayt");
  const s0 = eski.sahneler.find(x => x.i === 0).sahne;
  assert.equal(s0.bolum, "hook"); assert.equal(s0.gecis, "cut");
  // karşı örnek: yaratıcı seçenek çıktıyı değiştirirdi (eski hatada olan buydu)
  assert.notDeepEqual(S.revizeTemizle(kopya(ham), gon, { dil: f.dil, bpm: f.bpm }, { yaratici: true }), eski);
});

test("F11d inceleme F2: düzenleyici (taşı/sil/kopyala/tür) filmin kipini çeviremez", () => {
  const k = t => ({ tur: "kinetic", satirlar: [t] }), o = t => OZ_(k(t));
  const std = [k("a"), o("b"), k("c"), k("d")];
  assert.equal(AK.kipKorur(std, std), true);
  // taşı: ortadaki özel başa/sona gelirse standart → yaratıcı
  assert.equal(AK.kipKorur(std, [std[1], std[0], std[2], std[3]]), false, "özel başa taşınamaz");
  assert.equal(AK.kipKorur([k("a"), k("b"), o("c"), k("d")], [k("a"), k("b"), k("d"), o("c")]), false, "özel sona taşınamaz");
  assert.equal(AK.kipKorur(std, [std[0], std[2], std[1], std[3]]), true, "ortada taşıma serbest");
  // sil: ilk sahne silinince özel başa gelirse red
  assert.equal(AK.kipKorur(std, std.slice(1)), false);
  assert.equal(AK.kipKorur(std, [std[0], std[1], std[2]]), true, "son düz sahne silinir, özel yine ortada");
  assert.equal(AK.kipKorur([k("a"), o("b")], [k("a")]), false, "yaratıcıdan standarta da çevrilmez");
  // kopyala: ortadaki özelin kopyası ortada kalır
  assert.equal(AK.kipKorur(std, [std[0], std[1], kopya(std[1]), std[2], std[3]]), true);
  // tür değişimi: yaratıcı filmde ilk sahne düzleşse de son özel kalırsa kip aynı; ikisi de düzleşirse red
  const yar = [o("a"), o("b"), o("c")];
  assert.equal(AK.kipKorur(yar, [k("a"), yar[1], yar[2]]), true);
  assert.equal(AK.kipKorur([k("a"), yar[1], yar[2]], [k("a"), yar[1], k("c")]), false);
  assert.equal(AK.kipKorur(yar, [yar[2], yar[0], yar[1]]), true, "tümü özel yaratıcı filmde taşıma serbest");
  // aivideo.js: dört yol da aday listeyi kipKorur'dan geçirir (kipRed), red mesajı duyurulur
  assert.match(JS, /function kipRed\(sonra\)\{if\(AK\.kipKorur\(P\.film\.sahneler,sonra\)\)return false;duyur\(/);
  assert.match(JS, /var aday=P\.film\.sahneler\.slice\(\);aday\[i\]=s;if\(kipRed\(aday\)\)return false;P\.film\.sahneler\[i\]=AK\.tasi\(eski,s\)/, "tür ve alan değişimi (sahneDene)");
  assert.match(JS, /var aday=A\.slice\(\);aday\[i\]=A\[j\];aday\[j\]=A\[i\];if\(kipRed\(aday\)\)return;var x=A\[i\];A\[i\]=A\[j\];A\[j\]=x;/, "taşı");
  assert.match(JS, /var aday=P\.film\.sahneler\.slice\(\);aday\.splice\(i\+1,0,c\);if\(kipRed\(aday\)\)return;AK\.kopya/, "kopyala");
  assert.match(JS, /var aday=P\.film\.sahneler\.slice\(\);aday\.splice\(i,1\);if\(kipRed\(aday\)\)return;\s*var silGit=/, "sil (UX bölüm 10: onaysız + Geri al)");
  assert.match(JS, /var b=P\.film\.sahneler\.slice\(\),j=Math\.min\(i,b\.length\);b\.splice\(j,0,x\);if\(kipRed\(b\)\)return;/, "Geri al da kipi koruyarak");
  assert.match(JS, /if\(r===false\)\{if\(tur&&P\.film\.sahneler\[i\]\)tur\.value=P\.film\.sahneler\[i\]\.tur;return false\}/, "reddedilen tür seçimi geri alınır");
});

test("F11d inceleme F4: eski anlık görüntü (amacSec/tonSec yok) amaç/tonu seçilmiş saymaz; yalnız true seçilmiş", () => {
  const m = JS.match(/if\(AD\.amac\[b\.amac\]\)\{[^}]*\}if\(AD\.ton\[b\.ton\]\)\{[^}]*\}/);
  assert.ok(m, "doldur parçası bulundu");
  const calis = (b, sv) => new Function("AD", "amac", "ton", "b", "sv", "var amacSec=false,tonSec=false;" + m[0] + ";return [amacSec,tonSec,amac.value,ton.value]")(
    { amac: { satis: 1 }, ton: { samimi: 1 } }, { value: "" }, { value: "" }, b, sv);
  assert.deepEqual(calis({ amac: "satis", ton: "samimi" }), [false, false, "satis", "samimi"], "eski anlık: değer dolar, seçim sayılmaz");
  assert.deepEqual(calis({ amac: "satis", ton: "samimi", amacSec: true, tonSec: false }), [true, false, "satis", "samimi"]);
  assert.deepEqual(calis({ amac: "satis", ton: "samimi", amacSec: "evet", tonSec: 1 }), [false, false, "satis", "samimi"], "yalnız true");
  assert.deepEqual(calis({ amac: "yok", ton: "yok", amacSec: true, tonSec: true }), [false, false, "", ""], "geçersiz değer seçim de getirmez");
  // F12-1: sunucu brifi (sv=true) geçerli amaç/tonu seçilmiş sayar; geçersiz değer yine seçim getirmez
  assert.deepEqual(calis({ amac: "satis", ton: "samimi" }, true), [true, true, "satis", "samimi"], "sunucu brifi seçilmiş");
  assert.deepEqual(calis({ amac: "yok", ton: "yok" }, true), [false, false, "", ""], "sunucu brifinde geçersiz değer seçim getirmez");
});

/* ---------- F11d-2: yaratıcı filmde kalite kapısı / otomatik düzelt / düzenleyici rol izi ---------- */
const YAR_FILM = () => isaretle(S.aivideoTemizle(HAM(), { sure: 30, yaratici: true }).film);

test("F11d-2 kaliteKapisi: yaratıcı filmde kanca/doruk kuralları yok; standart film aynen denetlenir", () => {
  const f = YAR_FILM();
  assert.equal(AK.yaraticiMi(f), true);
  const kodlar = S.kaliteKapisi(f, { sure: 30 }).ihlaller.map(x => x.kod);
  for (const k of ["kanca", "doruk_yok", "doruk_cok", "doruk_disi"]) assert.ok(!kodlar.includes(k), k + " yaratıcıda yok");
  // yalnız son sahne özel olsa da yaratıcı sayılır (yaraticiMi ile aynı ölçüt)
  const f2 = kopya(f); f2.sahneler[0] = { ...f2.sahneler[0], tur: "kinetic" }; delete f2.sahneler[0].ozel;
  assert.equal(AK.yaraticiMi(f2), true);
  assert.ok(!S.kaliteKapisi(f2, { sure: 30 }).ihlaller.some(x => x.kod === "kanca"));
  // standart: hook'u bozulmuş, doruksuz film yine yakalanır (ortadaki özel sahne kipi çevirmez)
  const st = STD_ORTA();
  st.sahneler[0] = { ...st.sahneler[0], bolum: "build" };
  st.sahneler.forEach(s => { if (s.bolum === "peak") s.bolum = "build"; });
  const sk = S.kaliteKapisi(st, { sure: 30 }).ihlaller.map(x => x.kod);
  assert.ok(sk.includes("kanca") && sk.includes("doruk_yok"), JSON.stringify(sk));
  // geçersiz film: sema hatası iki kipte aynı
  assert.deepEqual(S.kaliteKapisi({ sahneler: [] }).ihlaller, [{ kod: "sema" }]);
});

test("F11d-2 otomatikDuzelt: yaratıcı film yaratıcı kalır (hook/peak/akış eklenmez); standart sonuç değişmedi", () => {
  const f = YAR_FILM();
  f.sahneler[1].satirlar = ["bir iki üç dört beş altı yedi sekiz dokuz"];
  const r = S.otomatikDuzelt(kopya(f), { sure: 30 });
  assert.equal(r.ok, true);
  assert.equal(AK.yaraticiMi(r.film), true, "kip korunur");
  assert.ok(r.film.sahneler.every(s => s.tur === "ozel"), "özel sahneler korunur");
  assert.ok(!r.film.sahneler.some(s => s.bolum === "hook" || s.bolum === "peak"), JSON.stringify(r.film.sahneler.map(s => s.bolum)));
  assert.ok(r.duzeltmeler.includes("satir_bolundu"));
  assert.ok(!r.kapi.ihlaller.some(x => ["kanca", "doruk_yok", "doruk_cok", "doruk_disi"].includes(x.kod)));
  // standart film: düzeltme sonucu yaratıcı bayraksız eski çağrıyla birebir
  const st = S.sablonUret(S.SABLONLAR[0].id, {}, { dil: "tr", sure: 30, tarz: "kinetik" }).film;
  const z = S.otomatikDuzelt(kopya(st), { sure: 30 });
  const eski = S.aivideoTemizle(kopya(st), { dil: st.dil, sure: 30, palet: st.palet, tarz: st.tarz, renkler: st.renkler });
  assert.deepEqual(z.film, eski.film);
  assert.equal(z.film.sahneler[0].bolum, "hook");
});

test("F11d-2 otomatikDuzelt: yaratıcı filmde kullanıcının tür/geçiş/efekt/veri seçimleri korunur, süre yeniden ölçülür", () => {
  const f = YAR_FILM(), n = f.sahneler.length;
  const veri = S.SABLONLAR.flatMap(t => S.sablonUret(t.id, {}, { dil: "tr", sure: 30, tarz: "kinetik" }).film.sahneler).find(s => s.tur === "data" && s.grafik);
  assert.ok(veri, "şablonda veri sahnesi");
  f.sahneler[n - 1] = kopya(veri);                       // kullanıcı son sahneyi veri yaptı
  Object.assign(f.sahneler[1], { gecis: "cut", efekt: "spot", kamera: "yaklas", mod: "slam" });
  const once = kopya(f.sahneler[1]);
  const r = S.otomatikDuzelt(kopya(f), { sure: 30 });
  assert.equal(r.ok, true);
  assert.equal(AK.yaraticiMi(r.film), true);
  const son = r.film.sahneler[n - 1];
  assert.equal(son.tur, "data", "son veri sahnesi kapanışa çevrilmez");
  assert.deepEqual(son.grafik, S.sahneTemizle(kopya(veri), { tr: true, kaynakli: true }).grafik, "grafik silinmez");
  for (const k of ["gecis", "efekt", "kamera", "mod"]) assert.equal(r.film.sahneler[1][k], S.sahneTemizle(once, { tr: true, kaynakli: true })[k], k);
  const sn = r.film.sahneler.reduce((t, s) => t + s.vurus, 0) * 60 / r.film.bpm;
  assert.ok(Math.abs(sn - 30) <= 3 + 1e-9 || r.uyarilar.some(u => u.kod === "sure_hedef_disi"), String(sn));
  // yalnız ilk sahne özel olsa da yaratıcı sayılır; ozel nesnesi olmayan 'ozel' türü yaratıcı sayılmaz
  const g = kopya(f); g.sahneler[0] = { ...g.sahneler[0], ozel: null };
  g.sahneler[n - 1] = { ...g.sahneler[n - 1], tur: "kinetic" };
  assert.ok(S.kaliteKapisi(g, { sure: 30 }).ihlaller.some(x => x.kod === "kanca"), "ozel nesnesiz film standart denetlenir");
});

test("F11d-2 aivideo.js: yaratıcı filmde bölüm etiketi ve Bölüm seçicisi gösterilmez", () => {
  assert.match(JS, /function yar\(\)\{return AK\.yaraticiMi\(P\.film\)\}/);
  assert.match(JS, /function baslikYaz\(i,x\)\{return T\('Sahne ','Scene '\)\+\(i\+1\)\+\(yar\(\)\?'':' · '\+ad\('bolum',x\.bolum\)\)/);
  assert.match(JS, /if\(!yar\(\)\)li\.appendChild\(el\('span','av-metin-bolum'/, "metin listesi");
  assert.match(JS, /yar\(\)\?null:alanK\(T\('Bölüm','Part'\),bol\)/, "Bölüm seçicisi (UX bölüm 10: Sahne ayarları içinde)");
  assert.match(JS, /bolum:yar\(\)\?undefined:/, "sahne üst bilgisi");
});
