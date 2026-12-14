// node --test src/aivideo-disa.test.mjs — F6 dışa aktarma saf fonksiyonları (sites/app.socialmediacorner.co/assets/aivideo-disa.js):
// SRT/VTT üretimi (zaman biçimi, temizlik, XSS ve '-->' enjeksiyonu), bit hızı formülü, sahte isConfigSupported/isTypeSupported ile
// yol matrisi (her dal + zorla MediaRecorder), dosya adı slug'ı, 25 MB üstü yeniden kodlama kararı, ölçü, WAV başlığı.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
const YOL = "../../sites/app.socialmediacorner.co/assets/aivideo-disa.js";
const D = req(YOL);
const S = req("../../sites/app.socialmediacorner.co/assets/aivideo-sema.js");
const KAYNAK = readFileSync(new URL(YOL, import.meta.url), "utf8");

function film(satirlar, bpm = 120) {
  const r = S.sablonUret(S.SABLONLAR[0].id, { baslik: "Deneme" }, { dil: "tr", sure: 15 });
  assert.ok(r.ok);
  const f = JSON.parse(JSON.stringify(r.film));
  f.bpm = bpm;
  if (satirlar) f.sahneler.forEach((s, i) => { s.satirlar = satirlar[i] || []; });
  return f;
}

test("zamanKod: SRT virgül, VTT nokta, saat taşması ve yuvarlama", () => {
  assert.equal(D.zamanKod(0, ","), "00:00:00,000");
  assert.equal(D.zamanKod(4.1, ","), "00:00:04,100");
  assert.equal(D.zamanKod(61.0005, "."), "00:01:01.001");
  assert.equal(D.zamanKod(3723.45, "."), "01:02:03.450");
  assert.equal(D.zamanKod(-3, ","), "00:00:00,000");
});

test("SRT: numaralı bloklar, sahne sınırları, son satır boş satırla biter", () => {
  const f = film();
  const K = S.sahneKareleri(f, 30);
  const s = D.srt(f);
  const bloklar = s.trim().split("\n\n");
  assert.equal(bloklar.length, f.sahneler.length);
  bloklar.forEach((b, i) => {
    const sat = b.split("\n");
    assert.equal(sat[0], String(i + 1));
    assert.match(sat[1], /^\d\d:\d\d:\d\d,\d{3} --> \d\d:\d\d:\d\d,\d{3}$/);
    assert.equal(sat[1].split(" --> ")[0], D.zamanKod(K[i].bas / 30, ","));
    assert.equal(sat[1].split(" --> ")[1], D.zamanKod((K[i].bas + K[i].kare) / 30, ","));
  });
  assert.ok(s.endsWith("\n"));
});

test("VTT: WEBVTT başlığı, nokta ayraç, cue sayısı", () => {
  const v = D.vtt(film());
  assert.ok(v.startsWith("WEBVTT\n\n"));
  assert.match(v, /\n00:00:00\.000 --> \d\d:\d\d:\d\d\.\d{3}\n/);
  assert.equal((v.match(/ --> /g) || []).length, 3);
});

test("altyazı temizliği: '-->' enjeksiyonu, satır sonu, bidi, sıfır genişlik, XSS", () => {
  const kotu = [
    ["Merhaba --> 99:99:99,999\n\nSahte cue", "<script>alert(1)</script> & <b>kalın</b>"],
    ["A\u202eB\u200bC\u2066D\ufeffE --->F"],
    [],
  ];
  const f = film(kotu);
  for (const cikti of [D.srt(f), D.vtt(f)]) {
    const govde = cikti.split("\n").filter(l => !/^\d\d:\d\d:\d\d[,.]\d{3} --> /.test(l));
    assert.ok(!govde.some(l => l.includes("-->")), "cue metninde --> kalmamalı");
    assert.ok(!/[\u202a-\u202e\u2066-\u2069\u200b-\u200d\u2060\ufeff]/.test(cikti), "bidi/sıfır genişlik kalmamalı");
    assert.ok(!cikti.includes("<script>") && !cikti.includes("<b>"), "etiket ham geçmemeli");
    assert.equal((cikti.match(/ --> /g) || []).length, 2, "boş sahne atlanır, enjeksiyon yeni cue açmaz");
  }
  assert.ok(D.vtt(f).includes("&lt;script&gt;alert(1)&lt;/script&gt; &amp; &lt;b&gt;"));
  assert.ok(D.srt(f).includes("‹script›"));
  assert.ok(D.srt(f).includes("ABCDE →F"));
});

test("cueler: uzun metin en çok 2 satıra ortadan bölünür", () => {
  const uzun = "Bu cümle altyazı için kırk iki karakterden kesinlikle daha uzun bir cümledir";
  const c = D.cueler(film([[uzun], ["kısa"], ["son"]]));
  assert.equal(c[0].satirlar.length, 2);
  assert.equal(c[0].satirlar.join(" "), uzun);
  assert.ok(Math.abs(c[0].satirlar[0].length - c[0].satirlar[1].length) < 12);
  assert.deepEqual(c[1].satirlar, ["kısa"]);
  assert.deepEqual(D.cueler(null), []);
  assert.deepEqual(D.cueler({ sahneler: [] }), []);
});

test("bitHizi: min(8 Mbps, 25e6·8/süre·0,9)", () => {
  assert.equal(D.bitHizi(15), 8e6);
  assert.equal(D.bitHizi(22.5), 8e6);
  assert.equal(D.bitHizi(30), 6e6);
  assert.equal(D.bitHizi(60), 3e6);
  assert.equal(D.bitHizi(90), 2e6);
  assert.equal(D.bitHizi(0), 8e6);
  assert.equal(D.bitHizi(NaN), 8e6);
  // 60 sn: video 3 Mbps + AAC 128 kbps ≈ 23,5 MB < 25 MB
  assert.ok((D.bitHizi(60) + D.SES_BIT) * 60 / 8 < 25e6);
});

test("yenidenKodla: 25 MB üstü yalnız ilk denemede %80 ile bir kez", () => {
  assert.deepEqual(D.yenidenKodla(24e6, 6e6, 0), { tekrar: false });
  assert.deepEqual(D.yenidenKodla(25e6, 6e6, 0), { tekrar: false });
  assert.deepEqual(D.yenidenKodla(26e6, 6e6, 0), { tekrar: true, bitHizi: 4.8e6 });
  assert.deepEqual(D.yenidenKodla(26e6, 4.8e6, 1), { tekrar: false });
});

test("yolSec: her dal", () => {
  const mr = (mp4, webm) => ({ mp4: mp4 ? "video/mp4;codecs=avc1,mp4a" : null, webm: webm ? "video/webm;codecs=vp9,opus" : null });
  assert.equal(D.yolSec({ avc: "avc1.640028", aac: true, mr: mr(1, 1) }).yol, "webcodecs");
  let r = D.yolSec({ avc: "avc1.640028", aac: false, mr: mr(1, 1) });
  assert.equal(r.yol, "mediarecorder-mp4"); assert.deepEqual(r.uyarilar, ["aac_yok"]);
  r = D.yolSec({ avc: "avc1.640028", aac: false, mr: mr(0, 1) });
  assert.equal(r.yol, "webcodecs-sessiz"); assert.deepEqual(r.uyarilar, ["ses_eklenemedi"]);
  assert.equal(D.yolSec({ avc: "avc1.640028", aac: false, mr: mr(1, 1) }, { ses: false }).yol, "webcodecs");
  r = D.yolSec({ avc: null, aac: true, mr: mr(0, 1) });
  assert.equal(r.yol, "mediarecorder-webm"); assert.deepEqual(r.uyarilar, ["webm"]);
  assert.equal(D.yolSec({ avc: null, mr: mr(1, 1) }).yol, "mediarecorder-mp4");
  assert.equal(D.yolSec({ avc: null, mr: mr(0, 0) }).yol, "yok");
  assert.equal(D.yolSec({}).yol, "yok");
  assert.equal(D.yolSec({ avc: "avc1.640028", aac: true, mr: mr(1, 1) }, { zorla: "mediarecorder" }).yol, "mediarecorder-mp4");
  assert.equal(D.yolSec({ avc: "avc1.640028", aac: true, mr: mr(0, 1) }, { zorla: "mediarecorder" }).yol, "mediarecorder-webm");
  assert.equal(D.yolSec({ avc: "avc1.640028", aac: true, mr: mr(0, 0) }, { zorla: "mediarecorder" }).yol, "webcodecs");
});

function sahteOrtam({ avc = [], avc720 = [], aac = false, tipler = [], canvasAkis = true, firlat = false } = {}) {
  const istek = [];
  return {
    istek,
    env: {
      VideoEncoder: {
        async isConfigSupported(c) {
          istek.push(c);
          if (firlat) throw new TypeError("x");
          const liste = Math.min(c.width, c.height) <= 720 ? avc720 : avc;
          return { supported: liste.includes(c.codec) };
        },
      },
      AudioEncoder: {
        async isConfigSupported(c) {
          assert.equal(c.codec, "mp4a.40.2"); assert.equal(c.sampleRate, 48000); assert.equal(c.numberOfChannels, 2);
          return { supported: aac };
        },
      },
      MediaRecorder: { isTypeSupported: t => tipler.includes(t) },
      canvasAkis,
    },
  };
}

test("matris: tam WebCodecs, profil sırası 640028 → 4d0028 → 42e01f", async () => {
  const o = sahteOrtam({ avc: ["avc1.4d0028", "avc1.42e01f"], aac: true });
  const m = await D.matris(o.env, { oran: "9:16" });
  assert.equal(m.yol, "webcodecs");
  assert.equal(m.avc, "avc1.4d0028");
  assert.deepEqual(m.olcu, { w: 1080, h: 1920 });
  assert.deepEqual(o.istek.map(x => x.codec), ["avc1.640028", "avc1.4d0028"]);
  assert.equal(o.istek[0].avc.format, "avc");
});

test("matris: 1080 yoksa 720'ye düşer (çift ölçü + uyarı)", async () => {
  const m = await D.matris(sahteOrtam({ avc720: ["avc1.42e01f"], aac: true }).env, { oran: "9:16" });
  assert.equal(m.yol, "webcodecs"); assert.equal(m.kalite, 720);
  assert.deepEqual(m.olcu, { w: 720, h: 1280 });
  assert.ok(m.uyarilar.includes("kalite_720"));
  const m2 = await D.matris(sahteOrtam({ avc720: ["avc1.42e01f"], aac: true }).env, { oran: "9:16", kalite: 720 });
  assert.equal(m2.kalite, 720); assert.ok(!m2.uyarilar.includes("kalite_720"));
});

test("matris: AAC yok → MediaRecorder MP4, o da yoksa sessiz MP4", async () => {
  let m = await D.matris(sahteOrtam({ avc: ["avc1.640028"], aac: false, tipler: ["video/mp4;codecs=avc1,mp4a"] }).env, {});
  assert.equal(m.yol, "mediarecorder-mp4"); assert.equal(m.mime, "video/mp4;codecs=avc1,mp4a");
  m = await D.matris(sahteOrtam({ avc: ["avc1.640028"], aac: false, tipler: ["video/webm"] }).env, {});
  assert.equal(m.yol, "webcodecs-sessiz"); assert.ok(m.uyarilar.includes("ses_eklenemedi"));
});

test("matris: MP4 içinde Opus asla — düz video/mp4 Opus-MP4 destekleyen tarayıcıda reddedilir", async () => {
  let m = await D.matris(sahteOrtam({ tipler: ["video/mp4", "video/mp4;codecs=opus", "video/webm"] }).env, {});
  assert.equal(m.yol, "mediarecorder-webm"); assert.equal(m.mr.mp4, null);
  m = await D.matris(sahteOrtam({ tipler: ["video/mp4", "video/webm"] }).env, {});
  assert.equal(m.yol, "mediarecorder-mp4"); assert.equal(m.mime, "video/mp4");
  m = await D.matris(sahteOrtam({ tipler: ["video/mp4;codecs=avc1,mp4a.40.2", "video/mp4;codecs=opus"] }).env, {});
  assert.equal(m.mime, "video/mp4;codecs=avc1,mp4a.40.2");
});

test("matris: WebM, hiçbiri (yok), captureStream yok, isConfigSupported fırlatır, zorla", async () => {
  let m = await D.matris(sahteOrtam({ tipler: ["video/webm;codecs=vp9,opus"] }).env, {});
  assert.equal(m.yol, "mediarecorder-webm");
  m = await D.matris(sahteOrtam({}).env, {});
  assert.equal(m.yol, "yok");
  m = await D.matris(sahteOrtam({ tipler: ["video/webm"], canvasAkis: false }).env, {});
  assert.equal(m.yol, "yok");
  m = await D.matris(sahteOrtam({ firlat: true, aac: true, tipler: ["video/webm"] }).env, {});
  assert.equal(m.yol, "mediarecorder-webm");
  m = await D.matris({}, {});
  assert.equal(m.yol, "yok");
  m = await D.matris(sahteOrtam({ avc: ["avc1.640028"], aac: true, tipler: ["video/mp4;codecs=avc1,mp4a"] }).env, { zorla: "mediarecorder" });
  assert.equal(m.yol, "mediarecorder-mp4");
});

test("dosyaAdi: Türkçe harf, İ/I, işaretler, uzunluk, boş", () => {
  assert.equal(D.dosyaAdi("İstanbul'da Şık ÇĞÖÜ — Yeni Ürün!", "mp4"), "istanbul-da-sik-cgou-yeni-urun.mp4");
  assert.equal(D.dosyaAdi("IŞIK ılık", "srt"), "isik-ilik.srt");
  assert.equal(D.dosyaAdi("Café résumé", "vtt"), "cafe-resume.vtt");
  assert.equal(D.dosyaAdi("", "jpg"), "ai-video.jpg");
  assert.equal(D.dosyaAdi("<script>/../..", "mp4"), "script.mp4");
  assert.equal(D.dosyaAdi("🎬🎬", "WEBM"), "ai-video.webm");
  const uzun = D.dosyaAdi("a b ".repeat(80), "mp4");
  assert.ok(uzun.length <= 64 && !/-\.mp4$/.test(uzun));
  assert.equal(D.dosyaAdi("x", "../mp4"), "x.mp4");
});

test("olcu: tablo, 720 seçeneği, hep çift", () => {
  assert.deepEqual(D.olcu("9:16"), { w: 1080, h: 1920 });
  assert.deepEqual(D.olcu("16:9", 1080), { w: 1920, h: 1080 });
  assert.deepEqual(D.olcu("9:16", 720), { w: 720, h: 1280 });
  assert.deepEqual(D.olcu("4:5", 720), { w: 720, h: 900 });
  assert.deepEqual(D.olcu("1:1", 720), { w: 720, h: 720 });
  assert.deepEqual(D.olcu("bilinmez"), { w: 1080, h: 1920 });
  for (const o of ["9:16", "4:5", "1:1", "16:9"]) for (const k of [720, 1080]) {
    const x = D.olcu(o, k); assert.equal(x.w % 2, 0); assert.equal(x.h % 2, 0);
  }
});

test("wavYap: RIFF/WAVE başlığı, 16 bit, kırpma", () => {
  const ab = D.wavYap([Float32Array.from([0, 1, -1, 2]), Float32Array.from([0.5, -0.5, 0, -2])], 48000);
  const v = new DataView(ab);
  const s = (o, n) => String.fromCharCode(...new Uint8Array(ab, o, n));
  assert.equal(s(0, 4), "RIFF"); assert.equal(s(8, 4), "WAVE"); assert.equal(s(36, 4), "data");
  assert.equal(v.getUint16(22, true), 2); assert.equal(v.getUint32(24, true), 48000); assert.equal(v.getUint16(34, true), 16);
  assert.equal(v.getUint32(40, true), 16); assert.equal(ab.byteLength, 44 + 16);
  assert.equal(v.getInt16(44 + 4, true), 32767);
  assert.equal(v.getInt16(44 + 8, true), -32768);
  assert.equal(v.getInt16(44 + 14, true), -32768);
});

test("boyutYaz ve ios", () => {
  assert.equal(D.boyutYaz(12345678, "tr"), "12,3 MB");
  assert.equal(D.boyutYaz(12345678, "en"), "12.3 MB");
  assert.equal(D.boyutYaz(5300, "en"), "5.3 KB");
  assert.equal(D.ios({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)" }), true);
  assert.equal(D.ios({ userAgent: "Mozilla/5.0 (Macintosh)", platform: "MacIntel", maxTouchPoints: 5 }), true);
  assert.equal(D.ios({ userAgent: "Mozilla/5.0 (Macintosh)", platform: "MacIntel", maxTouchPoints: 0 }), false);
});

test("kaynak kuralları: ağ yok, eval yok, innerHTML yok, AudioContext yalnız SmcAvSes.baglam ile", () => {
  assert.ok(!/fetch\(|XMLHttpRequest|https?:\/\//.test(KAYNAK));
  assert.ok(!/\beval\(|new Function|innerHTML|insertAdjacentHTML|outerHTML/.test(KAYNAK));
  assert.ok(!/new (webkit)?AudioContext/.test(KAYNAK));
  assert.ok(!/toLowerCase\(\)|toUpperCase\(\)/.test(KAYNAK));
  assert.ok(/keyFrame: k % anahtar === 0/.test(KAYNAK));
  assert.ok(/o\.ios \? 2 : 6/.test(KAYNAK));
});

test("kaynak kuralları: flush/durdu sonrası iptal, AudioData her durumda kapanır, arka planda kısılmayan bırakma, gizlenince duraklama", () => {
  assert.ok(/await ae\.flush\(\);\s*if \(iptalMi\(o\.sinyal\)\) throw hataYap\('iptal'\)/.test(KAYNAK));
  assert.ok(/await ve\.flush\(\);\s*if \(iptalMi\(o\.sinyal\)\) throw hataYap\('iptal'\)/.test(KAYNAK));
  assert.ok(/await durdu;\s*if \(iptalMi\(o\.sinyal\)\) throw hataYap\('iptal'\)/.test(KAYNAK));
  assert.ok(/try \{ ae\.encode\(ad\); \} finally \{ ad\.close\(\); \}/.test(KAYNAK));
  assert.ok(!/bekle\(0\)/.test(KAYNAK), "kodlama döngüsü setTimeout(0) ile bırakmaz");
  assert.ok(/MessageChannel/.test(KAYNAK));
  const wc = KAYNAK.slice(KAYNAK.indexOf("async function webcodecsBir"), KAYNAK.indexOf("async function webcodecsAktar"));
  assert.ok(/visibilitychange/.test(wc) && /o\.gorunurluk/.test(wc) && /'arkaplan'/.test(wc));
  assert.ok(/decoderConfig\.description/.test(wc.slice(wc.indexOf("AudioEncoder"))), "ses ASC'si kodlayıcıdan");
});

// ---------- F7: düşük bellek kararları, yayın metni, AAC ön dolgu ----------
test("dusukBellek: iOS ya da deviceMemory ≤ 4 GB", () => {
  assert.equal(D.dusukBellek({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)" }), true);
  assert.equal(D.dusukBellek({ userAgent: "Mac", platform: "MacIntel", maxTouchPoints: 5 }), true, "iPadOS masaüstü UA");
  assert.equal(D.dusukBellek({ userAgent: "Chrome", deviceMemory: 4 }), true);
  assert.equal(D.dusukBellek({ userAgent: "Chrome", deviceMemory: 2 }), true);
  assert.equal(D.dusukBellek({ userAgent: "Chrome", deviceMemory: 8 }), false);
  assert.equal(D.dusukBellek({ userAgent: "Firefox" }), false, "deviceMemory yoksa düşük sayılmaz");
  assert.equal(D.dusukBellek({ userAgent: "Chrome", deviceMemory: 0 }), false);
});

test("varsayilanKalite: iOS hep 720; düşük bellekte 60 sn üstü 720; diğerleri 1080", () => {
  assert.equal(D.varsayilanKalite({ ios: true, sureSn: 10 }), "720");
  assert.equal(D.varsayilanKalite({ dusuk: true, sureSn: 60 }), "1080");
  assert.equal(D.varsayilanKalite({ dusuk: true, sureSn: 61 }), "720");
  assert.equal(D.varsayilanKalite({ dusuk: false, sureSn: 120 }), "1080");
  assert.equal(D.varsayilanKalite(), "1080");
});

test("sesKuyrukSiniri: düşük bellekte 8, yoksa 32", () => {
  assert.equal(D.sesKuyrukSiniri({ ios: true }), 8);
  assert.equal(D.sesKuyrukSiniri({ dusuk: true }), 8);
  assert.equal(D.sesKuyrukSiniri({}), 32);
  assert.equal(D.sesKuyrukSiniri(), 32);
});

test("AAC_ONCU 1024 ve aktar mux'a oncu geçirir; ses döngüsü tek ara tampon kullanır", () => {
  assert.equal(D.AAC_ONCU, 1024);
  assert.match(KAYNAK, /oncu: AAC_ONCU/);
  assert.match(KAYNAK, /const tam = new Float32Array\(SES_PARCA \* ch\)/);
  assert.doesNotMatch(KAYNAK.slice(KAYNAK.indexOf("const tam =")), /^\s*const d = new Float32Array/m);
});

test("yayinMetni: açıklama + etiketler; sahne yazısı ve başlık yedeği; temizlik ve tekilleştirme", () => {
  assert.equal(D.yayinMetni({ aciklama: "Merhaba dünya", etiketler: ["b2b", "#SosyalMedya", "B2B", "  "] }), "Merhaba dünya\n\n#b2b #SosyalMedya");
  assert.equal(D.yayinMetni({ sahneler: [{ satirlar: ["a", "b"] }, { satirlar: ["c"] }] }), "a b\nc");
  assert.equal(D.yayinMetni({ baslik: "Başlık", sahneler: [] }), "Başlık");
  assert.equal(D.yayinMetni({ aciklama: "x\u0007y", etiketler: ["a-b c!"] }), "xy\n\n#abc");
  assert.equal(D.yayinMetni(null), "");
  const f = film();
  const m = D.yayinMetni(f);
  assert.ok(m.length > 0);
});

test("yayinMetni: sınır − pay aşılmaz, kelime sınırında '…', etiketler sınırın üçte birine sığar", () => {
  const uzun = Array.from({ length: 800 }, (_, i) => "kelime" + i).join(" ");
  const et = Array.from({ length: 400 }, (_, i) => "etiket" + i);
  for (const sinir of [2200, 3000, 5000, 100]) {
    const m = D.yayinMetni({ aciklama: uzun, etiketler: et }, { sinir });
    assert.ok(Array.from(m).length <= sinir - 24, `sinir ${sinir}: ${Array.from(m).length}`);
    const [govde, etM] = m.split("\n\n");
    assert.ok(govde.endsWith("…"), "kısaltma işareti");
    assert.match(govde.slice(0, -1), /kelime\d+$/, "kelime ortasında kesilmez");
    assert.ok(Array.from(etM || "").length <= Math.floor((sinir - 24) / 3));
  }
  // pay 0 → tam sınır
  const m0 = D.yayinMetni({ aciklama: uzun }, { sinir: 2200, pay: 0 });
  assert.ok(Array.from(m0).length <= 2200 && Array.from(m0).length > 2100);
  // emoji (vekil çift) kod noktası olarak sayılır, yarım kalmaz
  const em = D.yayinMetni({ aciklama: "🙂".repeat(3000) }, { sinir: 2200 });
  assert.ok(Array.from(em).length <= 2176);
  assert.doesNotMatch(em, /[\uD800-\uDBFF](?![\uDC00-\uDFFF])/);
});
