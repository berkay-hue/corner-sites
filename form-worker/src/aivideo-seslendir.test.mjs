// aivideo-seslendir.js (SmcAvSeslendir, F8) — seslendirme akışı: onaysız hak harcanmaz, rid yeniden kullanılır, hata kodları,
// taslak durumu temizliği, süre uydurma, ses listesi. Ağ tamamen taklit (gerçek API / ElevenLabs çağrılmaz).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const YOL = new URL("../../sites/app.socialmediacorner.co/assets/aivideo-seslendir.js", import.meta.url);
const SV = req(YOL.pathname);
const KAYNAK = readFileSync(YOL, "utf8");

globalThis.fetch = () => { throw new Error("gerçek ağ isteği yasak"); };

const RID = "abcdefgh12." + "ABCDEFGHIJKLMNOPQRSTUV";
const RID2 = "zyxwvuts98." + "abcdefghijklmnopqrstuv";
const API = "https://api.ornek.test";

/* taklit Response */
const sesYanit = (rid, kalan) => ({
  ok: true, status: 200,
  headers: { get: (k) => ({ "content-type": "audio/mpeg", "x-ses-rid": rid || "", "x-ses-kalan": kalan == null ? "" : String(kalan) })[k.toLowerCase()] || null },
  arrayBuffer: async () => new Uint8Array([1, 2, 3, 4]).buffer,
});
const hataYanit = (status, j) => ({
  ok: false, status,
  headers: { get: (k) => (k.toLowerCase() === "content-type" ? "application/json" : null) },
  json: async () => j,
});
/* sıralı yanıt veren fetch taklidi; çağrıları kaydeder */
function taklit(yanitlar) {
  const cagri = [];
  const f = async (url, init) => {
    cagri.push({ url, init, govde: init && init.body ? JSON.parse(init.body) : null });
    const y = yanitlar[Math.min(cagri.length - 1, yanitlar.length - 1)];
    if (y instanceof Error) throw y;
    return typeof y === "function" ? y() : y;
  };
  f.cagri = cagri;
  return f;
}
const coz = async () => ({ duration: 1.2, sampleRate: 24000, numberOfChannels: 1, length: 28800, getChannelData: () => new Float32Array(28800) });
const bosDurum = () => ({ acik: true, ses: "tr-TR-Kadin", metinler: [], rid: "", ridSon: 0, ridKar: 0 });
const madde = (i, metin) => ({ i, metin });
const temel = (ek) => Object.assign({ api: API, jeton: "j1", ses: "tr-TR-Kadin", coz, simdi: () => 1_000_000 }, ek);

test("calistir: geçerli rid yokken onay yoksa HİÇ istek atılmaz (hak_onay_gerek)", async () => {
  const f = taklit([sesYanit(RID, 4)]);
  await assert.rejects(calistirOnaysiz(f), (e) => e.kod === "hak_onay_gerek");
  assert.equal(f.cagri.length, 0);
  async function calistirOnaysiz(fetch) {
    return SV.calistir(temel({ maddeler: [madde(0, "Merhaba.")], durum: bosDurum(), fetch, onayli: false }));
  }
});

test("calistir: ilk istek yeni:true, sonrakiler aynı rid ile (tek hak); ilerleme ve kalan hak", async () => {
  const f = taklit([sesYanit(RID, 5), sesYanit("", 5), sesYanit("", 5)]);
  const d = bosDurum(), ilerle = [];
  const s = await SV.calistir(temel({
    maddeler: [madde(0, "Bir."), madde(1, "İki."), madde(3, "Dört.")], durum: d, fetch: f, onayli: true,
    ilerle: (n, top, i) => ilerle.push([n, top, i]),
  }));
  assert.equal(f.cagri.length, 3);
  assert.equal(f.cagri[0].url, API + "/gen/tts");
  assert.equal(f.cagri[0].init.method, "POST");
  assert.equal(f.cagri[0].init.headers.authorization, "Bearer j1");
  assert.deepEqual(f.cagri[0].govde, { metin: "Bir.", ses: "tr-TR-Kadin", yeni: true });
  assert.deepEqual(f.cagri[1].govde, { metin: "İki.", ses: "tr-TR-Kadin", rid: RID });
  assert.deepEqual(f.cagri[2].govde, { metin: "Dört.", ses: "tr-TR-Kadin", rid: RID });
  assert.equal(s.hazir.length, 3);
  assert.deepEqual(s.hazir.map((x) => x.i), [0, 1, 3]);
  assert.equal(s.hata, null);
  assert.equal(s.kalan, 5);
  assert.deepEqual(ilerle, [[0, 3, 0], [1, 3, 1], [2, 3, 3]]);
  assert.equal(d.rid, RID);
  assert.equal(d.ridKar, "Bir.".length + "İki.".length + "Dört.".length);
  assert.ok(d.ridSon > 1_000_000);
});

test("calistir: geçerli rid varsa onaysız da çalışır ve yeni:true GÖNDERMEZ (hak harcanmaz)", async () => {
  const f = taklit([sesYanit("", 3)]);
  const d = { ...bosDurum(), rid: RID, ridSon: 1_000_000 + 3600_000, ridKar: 100 };
  const s = await SV.calistir(temel({ maddeler: [madde(2, "Yeni metin.")], durum: d, fetch: f, onayli: false }));
  assert.equal(f.cagri.length, 1);
  assert.equal(f.cagri[0].govde.rid, RID);
  assert.ok(!("yeni" in f.cagri[0].govde));
  assert.equal(s.hazir.length, 1);
  assert.equal(d.ridKar, 100 + "Yeni metin.".length);
});

test("calistir: rid karakter bütçesi aşılacaksa yeniden onay ister; süresi geçmiş rid geçersiz", async () => {
  const f = taklit([sesYanit(RID2, 2)]);
  const d = { ...bosDurum(), rid: RID, ridSon: 1_000_000 + 3600_000, ridKar: SV.RID_KAR - 3 };
  await assert.rejects(SV.calistir(temel({ maddeler: [madde(0, "Uzunca.")], durum: d, fetch: f })), (e) => e.kod === "hak_onay_gerek");
  const eski = { ...bosDurum(), rid: RID, ridSon: 999_999, ridKar: 0 };
  await assert.rejects(SV.calistir(temel({ maddeler: [madde(0, "A.")], durum: eski, fetch: f })), (e) => e.kod === "hak_onay_gerek");
  assert.equal(f.cagri.length, 0);
  const s = await SV.calistir(temel({ maddeler: [madde(0, "A.")], durum: eski, fetch: f, onayli: true }));
  assert.equal(f.cagri[0].govde.yeni, true);
  assert.equal(eski.rid, RID2);
  assert.equal(s.hazir.length, 1);
});

test("calistir: toplam > 6000 karakter istek atmadan reddedilir (toplam_uzun)", async () => {
  const f = taklit([sesYanit(RID)]);
  const M = Array.from({ length: 5 }, (_, i) => madde(i, "x".repeat(1300)));
  await assert.rejects(SV.calistir(temel({ maddeler: M, durum: bosDurum(), fetch: f, onayli: true })), (e) => e.kod === "toplam_uzun");
  assert.equal(f.cagri.length, 0);
});

test("calistir: yeni istekte rid başlığı gelmezse rid_yok ile durur (sonraki sahne yeni hak harcamaz)", async () => {
  const f = taklit([sesYanit("", 4), sesYanit(RID, 4)]);
  const s = await SV.calistir(temel({ maddeler: [madde(0, "Bir."), madde(1, "İki.")], durum: bosDurum(), fetch: f, onayli: true }));
  assert.equal(f.cagri.length, 1);
  assert.equal(s.hazir.length, 1);
  assert.equal(s.hata.kod, "rid_yok");
});

test("calistir: metin_uzun / metin_bos atlanır, akış sürer; ses_oturum_bitti rid'i temizler ve durur", async () => {
  const f = taklit([sesYanit(RID, 4), hataYanit(400, { ok: false, error: "metin_uzun" }), sesYanit("", 4), hataYanit(409, { ok: false, error: "ses_oturum_bitti" }), sesYanit("", 4)]);
  const d = bosDurum();
  const s = await SV.calistir(temel({ maddeler: [0, 1, 2, 3, 4].map((i) => madde(i, "Metin " + i + ".")), durum: d, fetch: f, onayli: true }));
  assert.equal(f.cagri.length, 4);
  assert.deepEqual(s.hazir.map((x) => x.i), [0, 2]);
  assert.deepEqual(s.atlanan.map((x) => [x.i, x.hata.kod]), [[1, "metin_uzun"]]);
  assert.equal(s.hata.kod, "ses_oturum_bitti");
  assert.equal(s.hata.i, 3);
  assert.equal(d.rid, "");
  assert.equal(d.ridKar, 0);
});

test("calistir: ses_hak_yok plan/ek paket bilgisiyle döner; iptal sinyali sonraki sahneyi göndermez", async () => {
  const f = taklit([hataYanit(402, { ok: false, error: "ses_hak_yok", plan: "basic", ek_paket: true, kalan: 0 })]);
  const s = await SV.calistir(temel({ maddeler: [madde(0, "A.")], durum: bosDurum(), fetch: f, onayli: true }));
  assert.equal(s.hata.kod, "ses_hak_yok");
  assert.equal(s.hata.plan, "basic");
  assert.equal(s.hata.ek_paket, true);
  assert.equal(s.kalan, 0);
  const sinyal = { aborted: false };
  const f2 = taklit([() => { sinyal.aborted = true; return sesYanit(RID, 1); }, sesYanit("", 1)]);
  const s2 = await SV.calistir(temel({ maddeler: [madde(0, "A."), madde(1, "B.")], durum: bosDurum(), fetch: f2, onayli: true, sinyal }));
  assert.equal(f2.cagri.length, 1);
  assert.equal(s2.hazir.length, 1);
  assert.equal(s2.hata.kod, "iptal");
});

test("calistir: iptal hak harcayan ilk (yeni) isteği kesmez — rid saklanır, sonraki sahne gönderilmez", async () => {
  const ac = new AbortController();
  let ilkSinyal = null;
  const f = taklit([() => { ac.abort(); return sesYanit(RID, 4); }, sesYanit("", 4)]);
  const sar = async (url, init) => { if (!ilkSinyal) ilkSinyal = init.signal; return f(url, init); };
  const d = bosDurum();
  const s = await SV.calistir(temel({ maddeler: [madde(0, "A."), madde(1, "B.")], durum: d, fetch: sar, onayli: true, sinyal: ac.signal }));
  assert.equal(f.cagri.length, 1);
  assert.equal(f.cagri[0].govde.yeni, true);
  assert.equal(ilkSinyal.aborted, false, "ilk isteğin kendi sinyali dış iptale bağlı değil");
  assert.equal(d.rid, RID, "harcanan hakkın oturumu kaybolmaz");
  assert.equal(s.hazir.length, 1);
  assert.equal(s.hata.kod, "iptal");
  assert.equal(s.kalan, 4);
});

test("tanitimKoku: menüdeki Teklif al bağlantısından https kökeni; yoksa boş; LINK.ek tabanla birleşir", () => {
  const d = (href) => ({ querySelector: (q) => (q === "a[data-teklif]" && href ? { href } : null) });
  assert.equal(SV.tanitimKoku(d("https://socialmediacorner.co/iletisim#form")), "https://socialmediacorner.co");
  assert.equal(SV.tanitimKoku(d("http://ornek.test/x")), "");
  assert.equal(SV.tanitimKoku(d(null)), "");
  assert.equal(SV.tanitimKoku(null), "");
  assert.equal(SV.LINK.ek(false, "https://socialmediacorner.co/"), "https://socialmediacorner.co/iletisim?konu=Ek%20seslendirme%20paketi%20(%2B6)#form");
});

test("onSes: anahtar değişince süren sentez iptal edilir; bağlam çalışmıyorsa saat null; sesVar kaynağa bağlı", async () => {
  let anahtar = "a", sinyaller = [], kaynakVar = true;
  const baglam = { state: "running", currentTime: 5 };
  const SS = { baglam: () => baglam, mevcutBaglam: () => (baglam.state === "running" ? baglam : null),
    oynat: () => ({ durdur() {}, sessiz() {}, bitince() {}, baglam, baslangic: 2 }) };
  const on = SV.onSes({ SS, kaynak: () => (kaynakVar ? { anahtar, uret: (sg) => { sinyaller.push(sg); return new Promise(() => {}); } } : null) });
  assert.equal(on.sesVar(), true);
  on.calis(() => 0, true);
  await Promise.resolve(); await Promise.resolve();
  assert.equal(sinyaller.length, 1);
  assert.equal(sinyaller[0].aborted, false);
  anahtar = "b"; on.tazele();
  await Promise.resolve(); await Promise.resolve();
  assert.equal(sinyaller[0].aborted, true, "eski sentez durmalı");
  assert.equal(sinyaller.length, 2);
  on.kapat();
  assert.equal(sinyaller[1].aborted, true);
  kaynakVar = false;
  assert.equal(on.sesVar(), false);
  const on2 = SV.onSes({ SS, kaynak: () => ({ anahtar: "c", uret: async () => ({ duration: 10 }) }) });
  on2.calis(() => 0, true);
  for (let i = 0; i < 6; i++) await Promise.resolve();
  assert.equal(on2.saat(), 3);
  baglam.state = "interrupted";
  assert.equal(on2.saat(), null, "donmuş bağlam saati kullanılmaz");
  on2.kapat();
});

test("ttsIste: oturum yoksa istek atmaz; ağ hatası 'ag'; JSON olmayan hata 'genel'; örnek dinleme gövdesi", async () => {
  const f = taklit([sesYanit("")]);
  await assert.rejects(SV.ttsIste({ api: API, jeton: "", govde: {}, fetch: f }), (e) => e.kod === "oturum");
  assert.equal(f.cagri.length, 0);
  await assert.rejects(SV.ttsIste({ api: API, jeton: "j", govde: {}, fetch: taklit([new Error("x")]) }), (e) => e.kod === "ag");
  const bozuk = { ok: false, status: 500, headers: { get: () => "text/html" }, json: async () => { throw new Error("x"); } };
  await assert.rejects(SV.ttsIste({ api: API, jeton: "j", govde: {}, fetch: taklit([bozuk]) }), (e) => e.kod === "genel" && e.durum === 500);
  const f2 = taklit([sesYanit("")]);
  const r = await SV.ttsIste({ api: API, jeton: "j", govde: { ornek: true, ses: "en-US-Erkek" }, fetch: f2 });
  assert.deepEqual(f2.cagri[0].govde, { ornek: true, ses: "en-US-Erkek" });
  assert.equal(f2.cagri[0].init.credentials, "omit");
  assert.equal(r.ab.byteLength, 4);
  assert.equal(r.rid, "");
  const bos = { ...sesYanit(""), arrayBuffer: async () => new ArrayBuffer(0) };
  await assert.rejects(SV.ttsIste({ api: API, jeton: "j", govde: {}, fetch: taklit([bos]) }), (e) => e.kod === "tts_hata");
});

test("hataMetni: TR/EN farklı ve boş değil; kapsamlar, sahne numarası, plan ayrımı", () => {
  const kodlar = ["tts_kapali", "not_ready", "login_required", "oturum", "email_unverified", "tts_limit", "ses_hak_yok", "ses_oturum_bitti",
    "rid_gecersiz", "tts_hata", "coz", "metin_uzun", "too_large", "toplam_uzun", "metin_bos", "ses_gecersiz", "ag", "zaman",
    "hak_onay_gerek", "iptal", "rid_yok", "bilinmeyen"];
  for (const kod of kodlar) {
    const tr = SV.hataMetni({ kod }, false), en = SV.hataMetni({ kod }, true);
    assert.ok(tr && en && tr !== en, kod);
  }
  assert.match(SV.hataMetni({ kod: "metin_uzun" }, false, 2), /Sahne 3/);
  assert.match(SV.hataMetni({ kod: "metin_uzun" }, true, 0), /Scene 1/);
  assert.match(SV.hataMetni({ kod: "toplam_uzun" }, false), /6000/);
  assert.notEqual(SV.hataMetni({ kod: "tts_limit", scope: "user" }, false), SV.hataMetni({ kod: "tts_limit", scope: "month" }, false));
  assert.match(SV.hataMetni({ kod: "ses_hak_yok", plan: "free" }, false), /Basic ve Pro/);
  assert.match(SV.hataMetni({ kod: "ses_hak_yok", plan: "pro" }, true), /used this month/);
  assert.match(SV.hataMetni({ kod: "tts_hata", neden: "ses_yok" }, false), /başka ses/);
  assert.equal(SV.hataMetni(null, false), SV.hataMetni({ kod: "genel" }, false));
});

test("durumTemizle: taslaktan gelen bozuk veri süzülür; rid yalnız geçerli ve süresi dolmamışsa korunur", () => {
  const simdi = 5_000_000;
  assert.equal(SV.durumTemizle(null, simdi), null);
  assert.equal(SV.durumTemizle([], simdi), null);
  assert.equal(SV.durumTemizle("x", simdi), null);
  const r = SV.durumTemizle({ acik: true, ses: "tr-TR-Kadin", metinler: ["a", 5, "b".repeat(2000)], rid: RID, ridSon: simdi + 1000, ridKar: 99999 }, simdi);
  assert.equal(r.acik, true);
  assert.equal(r.ses, "tr-TR-Kadin");
  assert.deepEqual(r.metinler.slice(0, 2), ["a", null]);
  assert.equal(r.metinler[2].length, SV.TTS_MAX);
  assert.equal(r.rid, RID);
  assert.equal(r.ridKar, SV.RID_KAR);
  const k = SV.durumTemizle({ acik: "evet", ses: "<script>", rid: "kısa", ridSon: simdi + 1000 }, simdi);
  assert.deepEqual(k, { acik: false, ses: "", metinler: [], rid: "", ridSon: 0, ridKar: 0 });
  assert.equal(SV.durumTemizle({ rid: RID, ridSon: simdi - 1 }, simdi).rid, "");
  assert.equal(SV.durumTemizle({ rid: RID, ridSon: simdi + 3 * 24 * 3600_000 }, simdi).rid, "", "gelecekte çok uzak son tarih kabul edilmez");
  assert.equal(SV.durumTemizle({ metinler: new Array(80).fill("x") }, simdi).metinler.length, SV.SAHNE_MAX);
});

test("sureUydurVurus / sigar: ×1,15 sınırı; vuruş 1..32", () => {
  assert.equal(SV.HIZ_SINIR, 1.15);
  assert.ok(SV.sigar(2.0, 2.4));
  assert.ok(SV.sigar(2.3, 2.4));
  assert.ok(!SV.sigar(2.4, 2.4));
  assert.equal(SV.sureUydurVurus(3.6, 0.5), 8);
  assert.equal(SV.sureUydurVurus(0, 0.5), 1);
  assert.equal(SV.sureUydurVurus(100, 0.5), 32);
  assert.equal(SV.sureUydurVurus(1, 0), Math.ceil(1.4 / 0.5));
  for (const sn of [0.7, 1.9, 4.2, 6]) {
    const v = SV.sureUydurVurus(sn, 0.5);
    assert.ok(SV.sigar(sn, v * 0.5), "uydurulan süre sesi hızlandırmadan sığdırır: " + sn);
  }
});

test("varsayilanMetin: satırlar birleşir, noktalama eklenir, 1500 karakterle sınırlı", () => {
  assert.equal(SV.varsayilanMetin({ satirlar: ["  Yeni  ürün ", "Şimdi satışta!", "", null, "Kaçırma"] }), "Yeni ürün. Şimdi satışta! Kaçırma.");
  assert.equal(SV.varsayilanMetin({}), "");
  assert.equal(SV.varsayilanMetin(null), "");
  assert.equal(SV.varsayilanMetin({ satirlar: ["a".repeat(2000)] }).length, SV.TTS_MAX);
  assert.deepEqual(SV.varsayilanMetinler({ sahneler: [{ satirlar: ["A"] }, { satirlar: [] }] }), ["A.", ""]);
});

test("seslerAl: uç yoksa 'yok', acik:false 'kapali', açıkken geçersiz ses kimlikleri süzülür; sesFiltre dile göre, yoksa yedek", async () => {
  assert.equal((await SV.seslerAl({ api: API, fetch: taklit([new Error("ağ")]) })).durum, "yok");
  assert.equal((await SV.seslerAl({ api: API, fetch: taklit([hataYanit(404, { ok: false, error: "not_found" })]) })).durum, "yok");
  const kap = await SV.seslerAl({ api: API, fetch: taklit([hataYanit(200, { ok: true, acik: false, sesler: [] })]) });
  assert.equal(kap.durum, "kapali");
  const f = taklit([hataYanit(200, { ok: true, acik: true, sesler: [
    { id: "tr-TR-Kadin", ad: "Derya", cinsiyet: "kadin", yerel: true }, { id: "en-US-Erkek", ad: "Mark", cinsiyet: "erkek" },
    { id: "kötü id" }, { id: "tr-TR-Erkek", ad: "x".repeat(50) },
  ] })]);
  const ac = await SV.seslerAl({ api: API, fetch: f });
  assert.equal(f.cagri[0].url, API + "/gen/tts/sesler");
  assert.equal(f.cagri[0].init.method, "GET");
  assert.equal(ac.durum, "acik");
  assert.deepEqual(ac.sesler.map((s) => s.id), ["tr-TR-Kadin", "en-US-Erkek", "tr-TR-Erkek"]);
  assert.equal(ac.sesler[2].ad, "Erkek", "uzun ad yerine kimlikten ad");
  assert.deepEqual(SV.sesFiltre(ac.sesler, "en").map((s) => s.id), ["en-US-Erkek"]);
  assert.deepEqual(SV.sesFiltre(ac.sesler, "tr").map((s) => s.id), ["tr-TR-Kadin", "tr-TR-Erkek"]);
  assert.deepEqual(SV.sesFiltre([], "en").map((s) => s.id), SV.YEDEK.en.map((s) => s.id));
  assert.deepEqual(SV.sesFiltre(null, "xx").map((s) => s.id), SV.YEDEK.tr.map((s) => s.id));
});

test("fnv32 belirlenimli; LINK: Pro fiyat sayfası ve ek paket formu TR/EN", () => {
  assert.equal(SV.fnv32("abc"), SV.fnv32("abc"));
  assert.notEqual(SV.fnv32("abc"), SV.fnv32("abd"));
  assert.equal(SV.LINK.pro(false), "/fiyatlar");
  assert.equal(SV.LINK.pro(true), "/en/pricing");
  assert.match(SV.LINK.ek(false), /iletisim\?konu=Ek%20seslendirme/);
  assert.match(SV.LINK.ek(true), /\/en\/contact\?konu=Extra%20voiceover/);
});

test("kaynak denetimi: DOM yalnız textContent/createElement; confirm/alert/innerHTML/eval yok; ağ yalnız /gen/tts uçları", () => {
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(KAYNAK));
  assert.ok(!/\b(confirm|alert|prompt)\(/.test(KAYNAK));
  assert.ok(!/\beval\(|new Function|XMLHttpRequest/.test(KAYNAK));
  assert.ok(!/setTimeout\(\s*['"`]/.test(KAYNAK));
  assert.ok(!/\.style\.|setAttribute\(\s*['"]style/.test(KAYNAK), "satır içi stil yok");
  assert.ok(!/getUserMedia/.test(KAYNAK), "mikrofon yok");
  const fetchler = [...KAYNAK.matchAll(/\bf\(([^,)]+)/g)].map((m) => m[1].trim());
  assert.deepEqual(fetchler.sort(), ["o.api + '/gen/tts'", "o.api + '/gen/tts/sesler'"].sort());
  const urller = [...KAYNAK.matchAll(/https?:\/\/[^'"\s)]+/g)].map((m) => m[0]);
  assert.deepEqual(urller, [], "kodda sabit dış adres yok (ek paket kökeni sayfadaki bağlantıdan): " + urller.join(" "));
  assert.ok(!/new (window\.)?AudioContext|new C\(\)/.test(KAYNAK), "AudioContext yalnız SmcAvSes.baglam() ile (jestte)");
});
