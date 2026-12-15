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

/* ---- muzikSecici (F8d açılır-kapanır müzik alanı): küçük DOM taklidi + taklit SmcAvSes (ses üretilmez, çalınmaz) ---- */
class MOlay { constructor(tip, ek) { this.type = tip; this.target = null; this.durdu = false; this.onlendi = false; Object.assign(this, ek); } stopPropagation() { this.durdu = true; } preventDefault() { this.onlendi = true; } }
class MDugum {
  constructor(ad) { this.tagName = ad.toUpperCase(); this.children = []; this.parentNode = null; this.className = ""; this.id = ""; this._yazi = ""; this.attrs = {}; this.dinle = {}; this.hidden = false; this.checked = false; this.type = ""; this.name = ""; this.value = ""; }
  appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  dispatchEvent(e) { if (!e.target) e.target = this; for (let n = this; n && !e.durdu; n = n.parentNode) (n.dinle[e.type] || []).forEach((f) => f.call(n, e)); return true; }
  contains(x) { for (let n = x; n; n = n.parentNode) if (n === this) return true; return false; }
  focus() { globalThis.document.activeElement = this; }
  click() { this.dispatchEvent(new MOlay("click")); }
  get textContent() { return this._yazi + this.children.map((c) => c.textContent).join(""); }
  set textContent(v) { this._yazi = String(v); this.children = []; }
  sinifli(s) { const o = []; const gez = (n) => n.children.forEach((c) => { if ((" " + c.className + " ").includes(" " + s + " ")) o.push(c); gez(c); }); gez(this); return o; }
}
function muzikKur(ek) {
  globalThis.document = { createElement: (ad) => new MDugum(ad), activeElement: null };
  const kayit = { baglam: 0, ornek: [], oynat: [], durdur: 0 };
  const SS = {
    PARCALAR: [
      { id: "p1", ad: { tr: "Sabah", en: "Morning" }, ruh: { tr: "sakin", en: "calm" }, bpm: [90, 100] },
      { id: "p2", ad: { tr: "Koşu", en: "Run" }, ruh: { tr: "enerjik", en: "upbeat" }, bpm: [120, 128] },
    ],
    parcaGecerli: (id) => ["oto", "p1", "p2"].includes(id),
    baglam: () => { kayit.baglam++; return {}; },
    ornek: (id, o) => { kayit.ornek.push([id, o]); return { id }; },
    oynat: (K) => { const h = { K, durdur() { kayit.durdur++; h.durdu = true; }, bitince(f) { h.bit = f; } }; kayit.oynat.push(h); return h; },
  };
  const olay = { degisti: [], duyur: [] };
  const m = SV.muzikSecici(Object.assign({ EN: false, SS, tarz: () => "veri", deger: "oto", degisti: (v) => olay.degisti.push(v), duyur: (t) => olay.duyur.push(t) }, ek));
  const q = (s) => m.kok.sinifli(s);
  return { m, SS, kayit, olay, q, ac: q("av-muzik-ac")[0], panel: q("av-muzik-panel")[0], ustDinle: q("av-muzik-dinle")[0] };
}

test("muzikSecici: varsayılan kapalı (aria-expanded=false, panel hidden, aria-controls), özet tarza göre; aç/kapa düğmesi", () => {
  const { m, ac, panel, q } = muzikKur();
  assert.equal(ac.getAttribute("aria-expanded"), "false");
  assert.equal(panel.hidden, true);
  assert.equal(ac.getAttribute("aria-controls"), panel.id);
  assert.ok(panel.id);
  assert.equal(q("av-muzik-ad")[0].textContent, "Otomatik");
  assert.equal(q("av-muzik-ruh")[0].textContent, " · Veri odaklı");
  assert.equal(m.deger(), "oto");
  /* fieldset + gizli legend; 1 otomatik + 2 parça, ortak name, for=id */
  const fs = q("av-parcalar")[0];
  assert.equal(fs.tagName, "FIELDSET");
  assert.equal(fs.children[0].tagName, "LEGEND");
  const kartlar = q("av-parca");
  assert.equal(kartlar.length, 3);
  const r = kartlar.map((k) => k.children[0]);
  assert.ok(r.every((x) => x.type === "radio" && x.name === r[0].name));
  kartlar.forEach((k) => assert.equal(k.children[1].getAttribute("for"), k.children[0].id));
  assert.equal(q("av-parca-bpm")[0].textContent, "90–100 BPM");
  ac.click();
  assert.equal(ac.getAttribute("aria-expanded"), "true");
  assert.equal(panel.hidden, false);
  ac.click();
  assert.equal(ac.getAttribute("aria-expanded"), "false");
  assert.equal(panel.hidden, true);
});

test("muzikSecici: seçim özeti ve değeri günceller, degisti + duyur çağrılır; ayarla() olaysız ve geçersizde oto", () => {
  const { m, q, olay, ustDinle } = muzikKur({ EN: true });
  const r2 = q("av-parca")[2].children[0];
  r2.checked = true; r2.dispatchEvent(new MOlay("change"));
  assert.equal(m.deger(), "p2");
  assert.deepEqual(olay.degisti, ["p2"]);
  assert.equal(olay.duyur.at(-1), "Selected: Run");
  assert.equal(q("av-muzik-ad")[0].textContent, "Run");
  assert.equal(q("av-muzik-ruh")[0].textContent, " · upbeat");
  assert.equal(ustDinle.getAttribute("aria-label"), "Listen to selected track: Run");
  m.ayarla("p1");
  assert.equal(m.deger(), "p1");
  assert.deepEqual(olay.degisti, ["p2"], "ayarla olay tetiklemez");
  assert.deepEqual(q("av-parca").map((k) => k.children[0].checked), [false, true, false]);
  m.ayarla("uydurma");
  assert.equal(m.deger(), "oto");
  assert.equal(q("av-muzik-ad")[0].textContent, "Automatic");
});

test("muzikSecici: Escape paneli kapatır ve odağı aç düğmesine verir; panel kapanınca listedeki önizleme durur", () => {
  const { ac, panel, q, kayit } = muzikKur();
  ac.click();
  const b = q("av-parca-dinle")[1];
  b.click();
  assert.equal(kayit.baglam, 1);
  assert.equal(kayit.oynat.length, 1);
  assert.equal(b.getAttribute("aria-pressed"), "true");
  assert.equal(b.textContent, "Durdur");
  assert.equal(kayit.ornek[0][0], "p1");
  assert.equal(kayit.ornek[0][1].sn, 9);
  assert.equal(kayit.ornek[0][1].tarz, "veri");
  const e = new MOlay("keydown", { key: "Escape" });
  panel.dispatchEvent(e);
  assert.ok(e.onlendi);
  assert.equal(panel.hidden, true);
  assert.equal(ac.getAttribute("aria-expanded"), "false");
  assert.equal(globalThis.document.activeElement, ac);
  assert.equal(kayit.durdur, 1, "kapanınca çalar durdu");
  assert.equal(b.getAttribute("aria-pressed"), "false");
  assert.equal(b.textContent, "Dinle");
  /* başka tuş paneli kapatmaz */
  ac.click();
  panel.dispatchEvent(new MOlay("keydown", { key: "ArrowDown" }));
  assert.equal(panel.hidden, false);
  ac.click();
});

test("muzikSecici: tek çalar — yeni Dinle öncekini durdurur, aynı düğme durdurur, bitince sıfırlanır; üst Dinle panel kapanınca sürer", () => {
  const { m, ac, q, kayit, ustDinle } = muzikKur();
  ac.click();
  const [b0, b1] = q("av-parca-dinle");
  b0.click(); b1.click();
  assert.equal(kayit.oynat.length, 2);
  assert.equal(kayit.oynat[0].durdu, true);
  assert.equal(b0.getAttribute("aria-pressed"), "false");
  assert.equal(b1.getAttribute("aria-pressed"), "true");
  b1.click();
  assert.equal(kayit.oynat[1].durdu, true);
  assert.equal(b1.getAttribute("aria-pressed"), "false");
  assert.equal(kayit.oynat.length, 2, "aynı düğme yeniden çalmaz");
  b0.click(); kayit.oynat[2].bit();
  assert.equal(b0.getAttribute("aria-pressed"), "false");
  /* üst Dinle: seçili parça; panel kapanınca durmaz, dur() durdurur */
  ac.click();
  ustDinle.click();
  assert.equal(kayit.ornek.at(-1)[0], "oto");
  assert.equal(ustDinle.getAttribute("aria-pressed"), "true");
  ac.click(); ac.click();
  assert.equal(ustDinle.getAttribute("aria-pressed"), "true");
  /* başka seçicideki çalar bu seçicinin çaları durdurur (modül genelinde tek çalar) */
  const iki = muzikKur();
  iki.ustDinle.click();
  assert.equal(ustDinle.getAttribute("aria-pressed"), "false");
  assert.equal(iki.ustDinle.getAttribute("aria-pressed"), "true");
  iki.m.dur();
  assert.equal(iki.ustDinle.getAttribute("aria-pressed"), "false");
  m.kapat();
  ac.click(); /* modül durumu: kapalı bırak */
  if (ac.getAttribute("aria-expanded") === "true") ac.click();
});

test("muzikSecici: üst Dinle çalarken parça değişirse (seçim ya da ayarla) eski parça durur; listedeki önizleme durmaz", () => {
  const { m, ac, q, kayit, ustDinle } = muzikKur();
  ustDinle.click();
  assert.equal(ustDinle.getAttribute("aria-pressed"), "true");
  const r1 = q("av-parca")[1].children[0];
  r1.checked = true; r1.dispatchEvent(new MOlay("change"));
  assert.equal(kayit.oynat.at(-1).durdu, true, "seçim değişince eski parça durdu");
  assert.equal(ustDinle.getAttribute("aria-pressed"), "false");
  ustDinle.click(); assert.equal(kayit.ornek.at(-1)[0], "p1");
  m.ayarla("p2");
  assert.equal(kayit.oynat.at(-1).durdu, true, "ayarla da durdurur");
  assert.equal(ustDinle.getAttribute("aria-pressed"), "false");
  /* listedeki Dinle çalarken seçim değişimi onu kesmez (kullanıcı başka parçayı dinliyor olabilir) */
  ac.click();
  const b0 = q("av-parca-dinle")[0]; b0.click();
  const r2 = q("av-parca")[2].children[0]; r2.checked = true; r2.dispatchEvent(new MOlay("change"));
  assert.equal(b0.getAttribute("aria-pressed"), "true");
  m.kapat();
  if (ac.getAttribute("aria-expanded") === "true") ac.click();
});

test("muzikSecici: ses bağlamı yoksa çalmaz ve duyurur", () => {
  const { q, SS, kayit, olay, ac } = muzikKur();
  SS.baglam = () => null;
  q("av-parca-dinle")[0].click();
  assert.equal(kayit.oynat.length, 0);
  assert.match(olay.duyur.at(-1), /ses çalmayı desteklemiyor/);
  assert.equal(ac.getAttribute("aria-expanded"), "false");
});

/* ---- F9C: film dili başına ≥10 kadın + ≥10 erkek; yerel önce, sonra çok dilli; cinsiyete göre grup ---- */
/* sunucu tablosu (generate.js TTS_TABLE) kaynaktan okunur → /gen/tts/sesler biçimi (el yok) */
const SUNUCU = [...readFileSync(new URL("./generate.js", import.meta.url), "utf8")
  .matchAll(/\{ id: "([a-z]{2}-[A-Z]{2}-[A-Za-z]+)", dil: "[a-z]{2}-[A-Z]{2}", ad: "([^"]+)", cinsiyet: "(kadin|erkek)", el: "[A-Za-z0-9]{20}"(, yerel: true)?(, cok: true)? \}/g)]
  .map((m) => ({ id: m[1], ad: m[2], cinsiyet: m[3], yerel: !!m[4], cok: !!m[5] }));
const sunucuYanit = (sesler) => hataYanit(200, { ok: true, acik: true, sesler });

test("F9C: sunucu tablosuyla tr ve en filmde ayrı ayrı ≥10 kadın + ≥10 erkek; yerel sesler önce, tavan SES_MAX", async () => {
  assert.equal(SUNUCU.length, 30, "generate.js TTS_TABLE 30 yuva okunmalı");
  assert.equal(SV.SES_MAX, 40);
  const ac = await SV.seslerAl({ api: API, fetch: taklit([sunucuYanit(SUNUCU)]) });
  assert.equal(ac.sesler.length, 30, "12 sınırı kalktı");
  assert.ok(ac.sesler.every((s) => s.cok === true));
  for (const d of ["tr", "en"]) {
    const l = SV.sesFiltre(ac.sesler, d);
    const kadin = l.filter((s) => s.cinsiyet === "kadin").length, erkek = l.filter((s) => s.cinsiyet === "erkek").length;
    assert.ok(kadin >= 10, d + " kadın " + kadin);
    assert.ok(erkek >= 10, d + " erkek " + erkek);
    assert.ok(l.length <= SV.SES_MAX);
    assert.equal(new Set(l.map((s) => s.id)).size, l.length, "tekrar yok");
    /* sıra: önce film dilinin yerel sesleri, sonra o dilin yerel olmayanları, sonra öteki dillerin çok dillileri */
    const sinif = (s) => (s.dil === d ? (s.yerel ? 0 : 1) : 2);
    const S = l.map(sinif);
    assert.deepEqual(S, S.slice().sort((a, b) => a - b), d + " sıra");
    assert.equal(l[0].dil, d);
    assert.equal(l[0].yerel, true);
  }
  assert.deepEqual(SV.sesFiltre(ac.sesler, "tr").slice(0, 4).map((s) => s.id), ["tr-TR-Kadin", "tr-TR-Erkek", "tr-TR-KadinB", "tr-TR-ErkekB"]);
  /* en film: Türkçe sesler de çok dilli olarak listede (en film ≥10 kadın için gerekli) */
  assert.ok(SV.sesFiltre(ac.sesler, "en").some((s) => s.id === "tr-TR-Kadin"));
});

test("F9C: sesFiltre cok olmayan başka dil sesini göstermez; tavan 40; seslerAl cok alanını korur ve 40'ta keser", async () => {
  const L = [
    { id: "de-DE-Kadin", dil: "de", ad: "A", cinsiyet: "kadin", yerel: true, cok: false },
    { id: "de-DE-Erkek", dil: "de", ad: "B", cinsiyet: "erkek", yerel: true, cok: true },
    { id: "en-US-Erkek", dil: "en", ad: "Mark", cinsiyet: "erkek", yerel: false, cok: false },
    { id: "en-US-Kadin", dil: "en", ad: "Hope", cinsiyet: "kadin", yerel: true, cok: false },
  ];
  assert.deepEqual(SV.sesFiltre(L, "en").map((s) => s.id), ["en-US-Kadin", "en-US-Erkek", "de-DE-Erkek"]);
  assert.deepEqual(SV.sesFiltre(L, "tr").map((s) => s.id), ["de-DE-Erkek"], "film dilinde ses yoksa çok dilliler");
  const cok = Array.from({ length: 50 }, (_, i) => ({ id: "en-US-Ses" + "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"[i], ad: "S", cinsiyet: i % 2 ? "erkek" : "kadin", cok: true }));
  const ac = await SV.seslerAl({ api: API, fetch: taklit([sunucuYanit(cok)]) });
  assert.equal(ac.sesler.length, 40);
  assert.equal(ac.sesler[0].cok, true);
  assert.equal(SV.sesFiltre(ac.sesler.map((s) => Object.assign({}, s, { dil: "de" })), "en").length, 40);
  const ac2 = await SV.seslerAl({ api: API, fetch: taklit([sunucuYanit([{ id: "tr-TR-Kadin", ad: "Derya", cinsiyet: "kadin", cok: "evet" }])]) });
  assert.equal(ac2.sesler[0].cok, false, "yalnız true kabul");
});

test("F9C: sesGrupla önce kadın sonra erkek, TR/EN başlık, boş grup yok, grup içi sıra korunur", () => {
  const l = [
    { id: "a", cinsiyet: "erkek" }, { id: "b", cinsiyet: "kadin" }, { id: "c", cinsiyet: "erkek" }, { id: "d", cinsiyet: "kadin" },
  ];
  const tr = SV.sesGrupla(l, false);
  assert.deepEqual(tr.map((g) => [g.cinsiyet, g.baslik, g.sesler.map((s) => s.id)]), [
    ["kadin", "Kadın sesleri", ["b", "d"]], ["erkek", "Erkek sesleri", ["a", "c"]],
  ]);
  assert.deepEqual(SV.sesGrupla(l, true).map((g) => g.baslik), ["Female voices", "Male voices"]);
  assert.deepEqual(SV.sesGrupla([{ id: "x", cinsiyet: "erkek" }], true).map((g) => g.baslik), ["Male voices"]);
  assert.deepEqual(SV.sesGrupla(null, false), []);
});

test("F9C: yedek liste (uç yokken) aynı mantıkta — film dilinin yerel sesleri önce, sonra öteki dilin çok dillileri; iki cinsiyet", () => {
  assert.deepEqual(SV.YEDEK.tr.map((s) => s.id).slice(0, 4), ["tr-TR-Kadin", "tr-TR-Erkek", "tr-TR-KadinB", "tr-TR-ErkekB"]);
  assert.deepEqual(SV.YEDEK.en.map((s) => s.id).slice(0, 4), ["en-US-Kadin", "en-US-Erkek", "en-GB-Erkek", "en-US-Anlatici"]);
  for (const d of ["tr", "en"]) {
    const Y = SV.YEDEK[d];
    assert.ok(Object.isFrozen(Y));
    assert.ok(Y.every((s) => s.cok === true && SV.TTS_ID.test(s.id)));
    assert.ok(Y.some((s) => s.cinsiyet === "kadin") && Y.some((s) => s.cinsiyet === "erkek"));
    assert.equal(Y[0].dil, d);
    /* yedek yuvalar sunucu tablosunda aynı ad/cinsiyetle var */
    Y.forEach((s) => {
      const k = SUNUCU.find((x) => x.id === s.id);
      assert.ok(k, s.id);
      assert.equal(k.ad, s.ad);
      assert.equal(k.cinsiyet, s.cinsiyet);
    });
  }
});

test("F9C: calistir film dilini (dil) gönderir; geçersiz dil gönderilmez", async () => {
  const f = taklit([sesYanit(RID, 5), sesYanit("", 5)]);
  await SV.calistir(temel({ maddeler: [madde(0, "Bir.")], durum: bosDurum(), fetch: f, onayli: true, dil: "en" }));
  assert.deepEqual(f.cagri[0].govde, { metin: "Bir.", ses: "tr-TR-Kadin", dil: "en", yeni: true });
  const f2 = taklit([sesYanit(RID, 5)]);
  await SV.calistir(temel({ maddeler: [madde(0, "Bir.")], durum: bosDurum(), fetch: f2, onayli: true, dil: "x<y" }));
  assert.deepEqual(f2.cagri[0].govde, { metin: "Bir.", ses: "tr-TR-Kadin", yeni: true });
});

/* seslendirme widget'ı: ses seçici optgroup'lu; film dili değişince dilin yerel sesine geçer */
function svKur(film, durum) {
  if (!("firstChild" in MDugum.prototype)) {
    Object.defineProperty(MDugum.prototype, "firstChild", { get() { return this.children[0] || null; } });
    MDugum.prototype.removeChild = function (c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; return c; };
  }
  globalThis.document = { createElement: (ad) => new MDugum(ad), activeElement: null };
  return SV.seslendirme({ EN: film.EN, SS: {}, film: () => film, zaman: () => [], api: API, jeton: () => "j", fetch: taklit([sunucuYanit(SUNUCU)]), coz, durum: durum || null });
}
const bul = (n, ad, o = []) => { n.children.forEach((c) => { if (c.tagName === ad) o.push(c); bul(c, ad, o); }); return o; };

test("F9C: seslendirme ses seçici — Kadın/Erkek optgroup, çok dilli etiketi, dil değişince yerel sese geçer", async () => {
  const film = { dil: "tr", sahneler: [{ satirlar: ["Merhaba"] }], EN: false };
  const s = svKur(film);
  await new Promise((r) => setTimeout(r, 0));
  const sec = bul(s.kok, "SELECT")[0];
  const og = sec.children;
  assert.deepEqual(og.map((g) => [g.tagName, g.label]), [["OPTGROUP", "Kadın sesleri"], ["OPTGROUP", "Erkek sesleri"]]);
  const kadin = og[0].children, erkek = og[1].children;
  assert.ok(kadin.length >= 10 && erkek.length >= 10, kadin.length + "/" + erkek.length);
  assert.equal(kadin[0].value, "tr-TR-Kadin");
  assert.equal(kadin[0].textContent, "Derya");
  assert.equal(erkek[0].textContent, "Adam");
  assert.ok(kadin.some((o) => o.textContent === "Hope · çok dilli"));
  assert.equal(s.durum().ses, "tr-TR-Kadin");
  /* film İngilizceye döner → seçili Türkçe ses yerine İngilizce yerel ses; başlıklar EN değil (arayüz dili TR) */
  film.dil = "en";
  s.filmDegisti();
  assert.equal(s.durum().ses, "en-US-Kadin");
  assert.equal(sec.value, "en-US-Kadin");
  const og2 = sec.children;
  assert.ok(og2[0].children.some((o) => o.textContent === "Derya · çok dilli"));
  assert.equal(og2[0].children[0].textContent, "Hope");
  s.kapat();
});

test("F9C: seslendirme EN arayüz — Female/Male voices ve multilingual etiketi; kaydedilmiş çok dilli ses korunur", async () => {
  const film = { dil: "en", sahneler: [{ satirlar: ["Hi"] }], EN: true };
  const s = svKur(film, { acik: true, ses: "tr-TR-Erkek", metinler: [], rid: "", ridSon: 0, ridKar: 0 });
  await new Promise((r) => setTimeout(r, 0));
  const sec = bul(s.kok, "SELECT")[0];
  assert.deepEqual(sec.children.map((g) => g.label), ["Female voices", "Male voices"]);
  assert.ok(sec.children[1].children.some((o) => o.textContent === "Adam · multilingual"));
  assert.equal(s.durum().ses, "tr-TR-Erkek", "kullanıcının kaydettiği çok dilli ses ilk kurulumda korunur");
  assert.equal(sec.value, "tr-TR-Erkek");
  s.kapat();
});
