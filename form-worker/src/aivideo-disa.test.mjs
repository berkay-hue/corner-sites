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
// E1b: kodlayıcı/mux/ses/MediaRecorder döngüsü video-kodla.js'e taşındı; o iç yapıya bakan kaynak kuralları KODLA'yı okur
const KODLA = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/video-kodla.js", import.meta.url), "utf8");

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

test("dosyaAdi (F10 U5): varyasyon tohumu ada yazılır; tohumsuz ad değişmez; uzunluk sınırı", () => {
  assert.equal(D.dosyaAdi("Yeni ürün", "mp4", 123456), "yeni-urun-t2n9c.mp4");
  assert.notEqual(D.dosyaAdi("a", "mp4", 1), D.dosyaAdi("a", "mp4", 2));
  for (const t of [undefined, null, NaN, "x"]) assert.equal(D.dosyaAdi("Yeni ürün", "mp4", t), "yeni-urun.mp4");
  assert.ok(D.dosyaAdi("a b ".repeat(80), "mp4", 4294967295).length <= 72);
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
  assert.ok(!/fetch\(|XMLHttpRequest|https?:\/\//.test(KODLA));
  assert.ok(!/\beval\(|new Function|innerHTML|insertAdjacentHTML|outerHTML/.test(KODLA));
  assert.ok(!/new (webkit)?AudioContext/.test(KODLA));
  assert.ok(/keyFrame: k % anahtar === 0/.test(KODLA));
  assert.ok(/o\.ios \? 2 : 6/.test(KODLA));
});

test("kaynak kuralları: flush/durdu sonrası iptal, AudioData her durumda kapanır, arka planda kısılmayan bırakma, gizlenince duraklama", () => {
  assert.ok(/await ae\.flush\(\);\s*if \(iptalMi\(o\.sinyal\)\) throw hataYap\('iptal'\)/.test(KODLA));
  assert.ok(/await ve\.flush\(\);\s*if \(iptalMi\(o\.sinyal\)\) throw hataYap\('iptal'\)/.test(KODLA));
  assert.ok(/await durdu;\s*if \(iptalMi\(o\.sinyal\)\) throw hataYap\('iptal'\)/.test(KODLA));
  assert.ok(/try \{ ae\.encode\(ad\); \} finally \{ ad\.close\(\); \}/.test(KODLA));
  assert.ok(!/bekle\(0\)/.test(KAYNAK) && !/bekle\(0\)/.test(KODLA), "kodlama döngüsü setTimeout(0) ile bırakmaz");
  assert.ok(/MessageChannel/.test(KODLA));
  const wc = KODLA.slice(KODLA.indexOf("async function webcodecsBir"), KODLA.indexOf("async function webcodecsAktar"));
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
  assert.match(KODLA, /oncu: AAC_ONCU/);
  assert.match(KODLA, /const tam = new Float32Array\(SES_PARCA \* ch\)/);
  assert.doesNotMatch(KODLA.slice(KODLA.indexOf("const tam =")), /^\s*const d = new Float32Array/m);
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

/* ---------- F9A logo boyutu + konumu: logoAyar / logoKutu (önizleme = kapak = dışa aktarma aynı saf yerleşim) ---------- */
const MOTOR = req("../../sites/app.socialmediacorner.co/assets/aivideo-motor.js");
globalThis.SmcAvMotor = globalThis.SmcAvMotor || MOTOR;
const OLCULER = [[1080, 1920], [1080, 1350], [1080, 1080], [1920, 1080], [540, 960], [960, 540]];
const yakin = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, m + ": " + a + " ≠ " + b);
function icerde(k, G, m) {
  assert.ok(k.x >= G.x - 1e-6 && k.y >= G.y - 1e-6, m + " sol/üst taşma");
  assert.ok(k.x + k.w <= G.x + G.w + 1e-6 && k.y + k.h <= G.y + G.h + 1e-6, m + " sağ/alt taşma");
  assert.ok(k.w > 0 && k.h > 0, m + " boş kutu");
}

test("logoAyar: varsayılan %20 sol alt; sınırlar, yuvarlama ve bozuk (eski) kayıtlar", () => {
  assert.deepEqual(D.LOGO_BOYUT, { min: 8, max: 40, varsayilan: 20 });
  assert.deepEqual([...D.LOGO_KONUM].sort(), ["sag-alt", "sag-ust", "sol-alt", "sol-ust"]);
  for (const x of [undefined, null, 5, "x", [], {}, { boyut: "30" }, { boyut: NaN }, { boyut: Infinity }, { konum: "orta" }, { konum: 3 }]) {
    assert.deepEqual(D.logoAyar(x), { boyut: 20, konum: "sol-alt" }, JSON.stringify(x));
  }
  assert.deepEqual(D.logoAyar({ boyut: 2, konum: "sag-ust" }), { boyut: 8, konum: "sag-ust" });
  assert.deepEqual(D.logoAyar({ boyut: 99, konum: "sol-ust" }), { boyut: 40, konum: "sol-ust" });
  assert.deepEqual(D.logoAyar({ boyut: 33.6, konum: "sag-alt", fazla: 1 }), { boyut: 34, konum: "sag-alt" });
  assert.equal(D.logoTavan(20), 0.08);
  yakin(D.logoTavan(8), 0.032, "tavan %8");
  yakin(D.logoTavan(40), 0.25, "tavan %40 (en çok %25)");
  for (let b = 8; b < 40; b++) assert.ok(D.logoTavan(b + 1) > D.logoTavan(b), "tavan boyutla artar " + b);
});

test("logoKutu: %20 sol alt = F9 öncesi sabit yerleşim (G.w·0,2, tavan G.h·0,08)", () => {
  for (const [w, h] of OLCULER) {
    const G = MOTOR.guvenliAlan(w, h);
    for (const [bw, bh] of [[400, 100], [100, 100], [100, 400]]) {
      let lw = G.w * 0.2, lh = lw * bh / bw;
      if (lh > G.h * 0.08) { lh = G.h * 0.08; lw = lh * bw / bh; }
      for (const ayar of [undefined, null, {}, { boyut: 20, konum: "sol-alt" }]) {
        const k = D.logoKutu({ w, h }, bw, bh, ayar);
        yakin(k.x, G.x, "x"); yakin(k.y, G.y + G.h - lh, "y"); yakin(k.w, lw, "w"); yakin(k.h, lh, "h");
        assert.equal(k.konum, "sol-alt");
      }
    }
  }
});

test("logoKutu: 4 konum köşelere yapışır, boyut sınırları, oran korunur, güvenli alan dışına taşmaz", () => {
  for (const [w, h] of OLCULER) {
    const G = MOTOR.guvenliAlan(w, h);
    for (const [bw, bh] of [[1000, 10], [10, 1000], [300, 200], [1, 1], [4000, 3000]]) {
      for (const boyut of [8, 14, 20, 30, 40, -5, 500]) {
        for (const konum of D.LOGO_KONUM) {
          const k = D.logoKutu({ w, h }, bw, bh, { boyut, konum });
          const m = `${w}x${h} ${bw}x${bh} %${boyut} ${konum}`;
          icerde(k, G, m);
          yakin(k.w / k.h, bw / bh, m + " oran");
          const b = Math.min(40, Math.max(8, boyut));
          assert.ok(k.w <= G.w * b / 100 + 1e-6, m + " genişlik sınırı");
          assert.ok(k.h <= G.h * D.logoTavan(b) + 1e-6, m + " yükseklik tavanı");
          assert.ok(k.h <= G.h * 0.25 + 1e-6, m + " en çok %25");
          if (konum.startsWith("sag")) yakin(k.x + k.w, G.x + G.w, m + " sağ kenar"); else yakin(k.x, G.x, m + " sol kenar");
          if (konum.endsWith("ust")) yakin(k.y, G.y, m + " üst kenar"); else yakin(k.y + k.h, G.y + G.h, m + " alt kenar");
        }
      }
    }
  }
  // aşırı geniş logo genişliğe, aşırı uzun logo yükseklik tavanına dayanır
  const G = MOTOR.guvenliAlan(1080, 1920);
  const genis = D.logoKutu({ w: 1080, h: 1920 }, 1000, 10, { boyut: 40 });
  yakin(genis.w, G.w * 0.4, "geniş logo genişliğe dayanır");
  const uzun = D.logoKutu({ w: 1080, h: 1920 }, 10, 1000, { boyut: 40 });
  yakin(uzun.h, G.h * 0.25, "uzun logo tavana dayanır");
  // boyut büyüdükçe kutu büyür (kaydırıcı görünür etki)
  const k8 = D.logoKutu({ w: 1080, h: 1920 }, 300, 200, { boyut: 8 }), k40 = D.logoKutu({ w: 1080, h: 1920 }, 300, 200, { boyut: 40 });
  assert.ok(k40.w > k8.w * 3);
});

test("logoKutu: yarım ölçek önizleme ile tam ölçek dışa aktarma orantılı (WYSIWYG); verilen G kullanılır; geçersiz girdi null", () => {
  for (const konum of D.LOGO_KONUM) {
    const tam = D.logoKutu({ w: 1080, h: 1920 }, 500, 200, { boyut: 33, konum }, { rozet: true });
    const yarim = D.logoKutu({ w: 540, h: 960 }, 500, 200, { boyut: 33, konum }, { rozet: true });
    for (const a of ["x", "y", "w", "h"]) yakin(yarim[a] * 2, tam[a], konum + " " + a);
  }
  const G = { x: 10, y: 20, w: 100, h: 200 };
  const k = D.logoKutu({ w: 120, h: 240, G }, 100, 100, { boyut: 40, konum: "sag-alt" });
  icerde(k, G, "verilen G");
  for (const [ol, bw, bh] of [[null, 10, 10], [{ w: 0, h: 10 }, 10, 10], [{ w: 10, h: 10 }, 0, 10], [{ w: 10, h: 10 }, 10, NaN], [{ w: 10, h: 10 }, Infinity, 10], [{ w: "x", h: 10 }, 10, 10]]) {
    assert.equal(D.logoKutu(ol, bw, bh, {}), null);
  }
});

test("logoKutu: sağ üstte 'Temsili veri' rozeti varsa logo rozetin altına iner; diğer köşeler etkilenmez", () => {
  for (const [w, h] of OLCULER) {
    const G = MOTOR.guvenliAlan(w, h), u = Math.min(w, h) / 100, rozetAlt = G.y + u * 2.6 * 1.9;
    for (const boyut of [8, 20, 40]) {
      const k = D.logoKutu({ w, h }, 300, 200, { boyut, konum: "sag-ust" }, { rozet: true });
      assert.ok(k.y >= rozetAlt, `${w}x${h} %${boyut} rozetin altında`);
      icerde(k, G, "rozetli sağ üst");
      for (const konum of ["sol-ust", "sol-alt", "sag-alt"]) {
        assert.deepEqual(D.logoKutu({ w, h }, 300, 200, { boyut, konum }, { rozet: true }), D.logoKutu({ w, h }, 300, 200, { boyut, konum }));
      }
      // sol üst logo (en çok %40) sağdaki rozetle (≈%30) yatayda çakışmaz
      const su = D.logoKutu({ w, h }, 1000, 10, { boyut: 40, konum: "sol-ust" }, { rozet: true });
      assert.ok(su.x + su.w <= G.x + G.w * 0.6);
    }
  }
  const f = film();
  const grafikli = JSON.parse(JSON.stringify(f));
  grafikli.sahneler[0].grafik = { tur: "bar", kaynakli: false };
  assert.equal(D.rozetVar(grafikli), true);
  grafikli.sahneler[0].grafik.kaynakli = true;
  assert.equal(D.rozetVar(grafikli), false);
  assert.equal(D.rozetVar(null), false);
  assert.equal(D.rozetVar({ sahneler: "x" }), false);
});

test("altyaziTaban: varsayılan G.h·%10 üstü; alttaki büyük logo altyazıyı yukarı iter, küçük logo itmez", () => {
  const G = MOTOR.guvenliAlan(1080, 1920), v = G.y + G.h - G.h * 0.1;
  assert.equal(D.altyaziTaban(G), v);
  assert.equal(D.altyaziTaban(G, null), v);
  assert.equal(D.altyaziTaban(G, v + 50), v, "aşağı inmez");
  assert.equal(D.altyaziTaban(G, v - 50), v - 50);
  assert.equal(D.altyaziTaban(G, -999), G.y, "güvenli alanın üstüne çıkmaz");
  const u = 1080 / 100;
  const kucuk = D.logoKutu({ w: 1080, h: 1920 }, 300, 200, { boyut: 20, konum: "sol-alt" });
  assert.equal(D.altyaziTaban(G, kucuk.y - u), v, "%20 logo: altyazı bugünkü yerinde");
  const buyuk = D.logoKutu({ w: 1080, h: 1920 }, 300, 200, { boyut: 40, konum: "sag-alt" });
  assert.ok(D.altyaziTaban(G, buyuk.y - u) <= buyuk.y, "altyazı büyük logonun üstünde biter");
});

test("logoCiz: drawImage logoKutu ile aynı kutuya; bozuk bitmap çizilmez; kareCiz/kapak/aktar logoAyar'ı geçirir", () => {
  const cagri = [];
  const ctx = { drawImage: (...a) => cagri.push(a) };
  const bmp = { width: 400, height: 100 };
  const k = D.logoCiz(ctx, bmp, 1080, 1920, null, { boyut: 30, konum: "sag-ust" });
  assert.deepEqual(cagri[0].slice(1), [k.x, k.y, k.w, k.h]);
  assert.deepEqual(k, D.logoKutu({ w: 1080, h: 1920 }, 400, 100, { boyut: 30, konum: "sag-ust" }, { rozet: false }));
  assert.equal(D.logoCiz(ctx, null, 1080, 1920), null);
  assert.equal(D.logoCiz(ctx, { width: 0, height: 5 }, 1080, 1920), null);
  assert.equal(D.logoCiz({ drawImage() { throw new Error("x"); } }, bmp, 1080, 1920).konum, "sol-alt", "drawImage hatası yutulur");
  assert.equal(cagri.length, 1);
  assert.ok(KAYNAK.includes("logoCiz(ctx, o.logo, w, h, film, o.logoAyar, t, o.logoKarar)"), "kareCiz ortak logoCiz (F15: t + oto kararı)");
  assert.equal((KAYNAK.match(/logoAyar: o\.logoAyar/g) || []).length, 3, "kapak + iki dışa aktarma yolu logoAyar geçirir");
  assert.ok(!/G\.w \* 0\.2/.test(KAYNAK), "eski sabit logo yerleşimi kalmadı");
});

/* ---------- F11: özel sahne kareleri dışa aktarmada kabuktan beklenir ---------- */
test("ozelAl: özel sahne yoksa null; varsa kabuk karesi beklenir, gelmeyen/hatalı kare haritada olmaz; kareCiz motora geçirir", async () => {
  const M = req("../../sites/app.socialmediacorner.co/assets/aivideo-motor.js");
  const eskiM = globalThis.SmcAvMotor, eskiH = globalThis.SmcAvSahne;
  try {
    delete globalThis.SmcAvMotor; delete globalThis.SmcAvSahne;
    const f = film();
    assert.equal(await D.ozelAl(f, 1, 1080, 1920), null, "motor yok");
    globalThis.SmcAvMotor = M;
    assert.equal(await D.ozelAl(f, 1, 1080, 1920), null, "özel sahne yok");
    f.sahneler[1] = { ...f.sahneler[1], tur: "ozel", ozel: { teknik: "par", yedek_tur: "kinetic", kod_id: "k2" } };
    const K = S.sahneKareleri(f, 30), t = (K[1].bas + 4) / 30;
    assert.deepEqual(await D.ozelAl(f, t, 1080, 1920), {}, "kabuk yok → boş harita (şablon)");
    const bmp = { width: 1080, height: 1920 }, cagri = [];
    let kip = "ok";
    globalThis.SmcAvSahne = {
      async kare(id, yt, w, h) {
        cagri.push([id, yt, w, h]);
        await new Promise(r => setTimeout(r, 2));
        if (kip === "hata") throw new Error("zaman");
        return kip === "ok" ? bmp : null;
      },
    };
    const h = await D.ozelAl(f, t, 1080, 1920);
    assert.deepEqual(Object.keys(h), ["s1_k2"]);
    assert.equal(h.s1_k2, bmp);
    assert.equal(cagri[0][0], "s1_k2");
    assert.ok(Math.abs(cagri[0][1] - 4 / 30) < 1e-9);
    assert.deepEqual(cagri[0].slice(2), [1080, 1920]);
    kip = "hata";
    assert.deepEqual(await D.ozelAl(f, t, 1080, 1920), {});
    kip = "null";
    assert.deepEqual(await D.ozelAl(f, t, 1080, 1920), {});
    assert.equal(await D.ozelAl(f, (K[0].bas + 4) / 30, 1080, 1920), null, "özel olmayan sahne karesi");
    // kareCiz: ozel haritası motora olcu.ozel olarak gider
    const giden = [];
    globalThis.SmcAvMotor = { ciz: (ctx, fl, tt, mo) => giden.push(mo), ustBosluk: () => 0 };
    D.kareCiz({}, f, t, { w: 1080, h: 1920, ozel: h });
    D.kareCiz({}, f, t, { w: 1080, h: 1920 });
    assert.equal(giden[0].ozel, h);
    assert.ok(!("ozel" in giden[1]));
  } finally {
    if (eskiM === undefined) delete globalThis.SmcAvMotor; else globalThis.SmcAvMotor = eskiM;
    if (eskiH === undefined) delete globalThis.SmcAvSahne; else globalThis.SmcAvSahne = eskiH;
  }
});

test("kaynak kuralları (F11): kapak, webcodecs ve kayıt ilk karesi ozelAl bekler; gerçek zamanlı kayıt döngüsü beklemez; bitmap'ler burada kapatılmaz", () => {
  assert.equal((KAYNAK.match(/await ozelAl\(/g) || []).length, 3, "kapak + webcodecs + kayıt ilk karesi");
  // F11 D: MediaRecorder döngüsü duvar saatiyle akar; kabuğu beklemek kaydı dondurur → senkron ozelKaynak (cizO.ozel = null)
  const kayit = KAYNAK.slice(KAYNAK.indexOf("async function kayitAktar"), KAYNAK.indexOf("function aktar(", KAYNAK.indexOf("async function kayitAktar")));
  // E1b: for (;;) döngüsü video-kodla.js'te; gerçek zamanlı karede kareCiz senkron çağrılır, disa'nın gercekZaman dalı beklemez
  const kd = KODLA.slice(KODLA.indexOf("async function kayitAktar"));
  const dongu = kd.slice(kd.indexOf("for (;;)"), kd.indexOf("kayit.stop();"));
  assert.ok(dongu.length > 100 && !/await o\.kareCiz\(/.test(dongu), "kayıt döngüsünde kare beklenmez");
  assert.match(dongu, /o\.kareCiz\(ctx, k \/ fps, \{ k, gercekZaman: true \}\)/);
  const gz = kayit.slice(kayit.indexOf("if (b.gercekZaman)"), kayit.indexOf("return (async")).replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(gz.length > 50 && !/await /.test(gz), "gerçek zamanlı dalda ozelAl beklenmez");
  assert.match(gz, /cizO\.ozel = null;\s*kareCiz\(ctx, film, t, cizO\)/);
  const govde = KAYNAK.slice(KAYNAK.indexOf("async function ozelAl"), KAYNAK.indexOf("function kareCiz"));
  assert.ok(!/\.close\(/.test(govde));
});

/* ---------- F11c (§3.4): paralel + önden okuma + hazirBekle + onden + kuyruk dolu yeniden isteği + MediaRecorder uyarısı ---------- */
function ozelFilm() {
  const f = film(null, 88);
  f.sahneler = f.sahneler.map((s, i) => ({ ...s, tur: "ozel", ozel: { teknik: "par", yedek_tur: "kinetic", kod_id: "k" + i } }));
  return f;
}
function sahteH(o = {}) {
  const log = [], bmp = { width: 1080, height: 1920 };
  const H = {
    SURE: { ac: 5000, hazir: 5000, nabiz: 3000, kare: 2000 }, _aktif: 3, k: -1, bmp,
    aktif(n) { if (Number.isInteger(n)) { log.push(["aktif", n]); H._aktif = n; } return H._aktif; },
    dolu: () => (o.dolu ? o.dolu() : false),
    durum: id => (o.durum ? o.durum(id) : "hazir"),
    hazirBekle(id, ms) { log.push(["hazirBekle", id, ms, H.k]); return Promise.resolve(o.hazirBekle ? o.hazirBekle(id, ms) : "hazir"); },
    onden(id) { log.push(["onden", id, H.k]); return true; },
    kare(id, t, w, h) { log.push(["kare", id, t, H.k]); return Promise.resolve(o.kare ? o.kare(id, t, w, h) : bmp); },
  };
  return { H, log };
}
async function ortamla(H, f) {
  const eskiM = globalThis.SmcAvMotor, eskiH = globalThis.SmcAvSahne;
  globalThis.SmcAvMotor = req("../../sites/app.socialmediacorner.co/assets/aivideo-motor.js");
  globalThis.SmcAvSahne = H;
  try { return await f(globalThis.SmcAvMotor); } finally {
    if (eskiM === undefined) delete globalThis.SmcAvMotor; else globalThis.SmcAvMotor = eskiM;
    if (eskiH === undefined) delete globalThis.SmcAvSahne; else globalThis.SmcAvSahne = eskiH;
  }
}
/* dışa aktarma döngüsü taklidi: her kare ozelAl(…, d) → sonunda d.bitir() */
async function disaDongu(H, f, M, kareler) {
  const d = D.disaDurum(f), toplam = M.kareSayisi(f, 30), H0 = [];
  for (let k = 0; k < (kareler || toplam); k++) { H.k = k; H0.push(await D.ozelAl(f, k / 30, 1080, 1920, d)); }
  return { d, haritalar: H0 };
}

test("F11c ozelAl paralel ve önden okuma", async () => {
  const f = ozelFilm(), K = S.sahneKareleri(f, 30);
  assert.equal(D.ONDEN_KARE, 90); assert.equal(D.ILERI_TEK, 4); assert.equal(D.ILERI_GECIS, 3); assert.equal(D.DOLU_BEKLE, 50);
  assert.ok(K[0].kare > 90 && K[1].kare > 90, "sınama filmi: sahneler 3 sn'den uzun");
  const gk = globalThis.SmcAvMotor; // yalnız geri yüklemede

  /* 1) aynı karenin iki sahnesi paralel istenir (biri bitmeden öbürü başlar) — d ile ve d'siz */
  for (const dli of [false, true]) {
    const bekl = [];
    const { H } = sahteH({ kare: () => new Promise(r => bekl.push(r)) });
    await ortamla(H, async M => {
      const tg = (K[1].bas + 2) / 30;
      assert.equal(M.ozelKareler(f, tg, 30).length, 2, "geçiş karesi iki sahne");
      const d = dli ? D.disaDurum(f) : undefined;
      const p = D.ozelAl(f, tg, 1080, 1920, d);
      for (let i = 0; i < 20 && bekl.length < 2; i++) await new Promise(r => setImmediate(r));
      assert.ok(bekl.length >= 2, "iki istek de bekliyor (sıralı değil)");
      bekl.forEach(r => r(H.bmp));
      const h = await p;
      assert.deepEqual(Object.keys(h).sort(), ["s0_k0", "s1_k1"]);
      if (d) d.bitir();
    });
  }

  /* 2) tam dışa aktarma: hazirBekle ilk kareden önce, onden kalan 90 karede, önden okuma, aktif 2 → geri, 0 yedek kare */
  {
    const { H, log } = sahteH(), bilgi = [], eskiInfo = console.info;
    console.info = (...a) => bilgi.push(a.join(" "));
    try {
      await ortamla(H, async M => {
        const toplam = M.kareSayisi(f, 30);
        const { d, haritalar } = await disaDongu(H, f, M);
        assert.equal(H._aktif, 2, "dışa aktarma boyunca en çok 2 canlı iframe");
        assert.equal(d.bitir(), 0); assert.equal(d.bitir(), 0, "bitir iki kez çağrılabilir");
        assert.equal(H._aktif, 3, "bitince eski sınır geri");
        assert.deepEqual(log.filter(x => x[0] === "aktif").map(x => x[1]), [2, 3]);
        assert.deepEqual(bilgi, ["aivideo-disa: 0 kare yedekle çizildi"]);
        assert.equal(haritalar.length, toplam);
        haritalar.forEach((h, k) => assert.equal(Object.keys(h).length, M.ozelKareler(f, k / 30, 30).length, "kare " + k));
        // her sahne için hazirBekle tek kez, SURE.ac + SURE.hazir ile ve o sahnenin ilk karesinden önce
        const hb = log.filter(x => x[0] === "hazirBekle");
        assert.deepEqual(hb.map(x => x[1]), ["s0_k0", "s1_k1", "s2_k2"]);
        hb.forEach(x => assert.equal(x[2], 10000));
        for (const id of ["s0_k0", "s1_k1", "s2_k2"]) {
          const ih = log.findIndex(x => x[0] === "hazirBekle" && x[1] === id), ik = log.findIndex(x => x[0] === "kare" && x[1] === id);
          assert.ok(ih >= 0 && ik > ih, id + ": hazirBekle ilk kare isteğinden önce");
        }
        // onden: sonraki sahne kalan ONDEN_KARE (90) karede bir kez
        const on = log.filter(x => x[0] === "onden");
        assert.deepEqual(on.map(x => [x[1], x[2]]), [["s1_k1", K[1].bas - 90], ["s2_k2", K[2].bas - 90]]);
        // önden okuma: tek sahnede k+1..k+4 aynı anahtarla (yerel t birebir) istenir
        const k0 = 40, yerel = j => M.ozelKareler(f, (k0 + j) / 30, 30)[0].t;
        const ileri = log.filter(x => x[0] === "kare" && x[3] === k0 && x[1] === "s0_k0").map(x => x[2]);
        for (let j = 1; j <= 4; j++) assert.ok(ileri.includes(yerel(j)), "önden okuma k+" + j);
        assert.ok(!ileri.includes(M.ozelKareler(f, (k0 + 5) / 30, 30)[0].t), "k+5 istenmez");
        // geçişte sahne başına en çok 3 önden okuma
        const kg = K[1].bas + 1, say = {};
        log.filter(x => x[0] === "kare" && x[3] === kg).forEach(x => { say[x[1]] = (say[x[1]] || 0) + 1; });
        assert.ok(say.s0_k0 >= 1 && say.s1_k1 >= 1);
        // geçiş karesinde: o karenin kendi isteği (1) + ≤3 önden okuma
        assert.ok(say.s0_k0 <= 1 + 3 && say.s1_k1 <= 1 + 3, JSON.stringify(say));
      });
    } finally { console.info = eskiInfo; }
  }

  /* 3) kuyruk doluyken gelen null hata değildir: 50 ms sonra yeniden istenir; dolu değilken null yeniden istenmez */
  {
    let n = 0;
    const { H, log } = sahteH({ dolu: () => n < 2, kare: () => (++n <= 2 ? null : { width: 1080, height: 1920 }) });
    await ortamla(H, async () => {
      const t0 = Date.now(), h = await D.ozelAl(f, 1, 1080, 1920);
      assert.ok(h.s0_k0, "üçüncü denemede kare geldi");
      assert.equal(log.filter(x => x[0] === "kare").length, 3);
      assert.ok(Date.now() - t0 >= 90, "iki kez DOLU_BEKLE beklendi");
    });
    const { H: H2, log: l2 } = sahteH({ kare: () => null });
    await ortamla(H2, async () => {
      assert.deepEqual(await D.ozelAl(f, 1, 1080, 1920), {});
      assert.equal(l2.filter(x => x[0] === "kare").length, 1, "dolu değilken null = o karenin yedeği, yeniden istek yok");
    });
    const { H: H3, log: l3 } = sahteH({ dolu: () => true, durum: () => "yedek", kare: () => null });
    await ortamla(H3, async () => {
      assert.deepEqual(await D.ozelAl(f, 1, 1080, 1920), {});
      assert.equal(l3.filter(x => x[0] === "kare").length, 1, "sahne yedeğe düştüyse bekleme yok");
    });
  }

  /* 4) 8 sn'de açılan sahne (SURE.ac + SURE.hazir = 10 sn bütçe içinde) → 0 yedek kare; 11 sn'lik sahne → tümü yedek, kare istenmez */
  {
    const { H, log } = sahteH({ hazirBekle: (id, ms) => ((id === "s1_k1" ? 8000 : 100) <= ms ? "hazir" : "yedek") });
    await ortamla(H, async M => {
      const { d } = await disaDongu(H, f, M);
      assert.equal(d.bitir(), 0, "yavaş açılan sahne yedeğe düşmedi");
      assert.ok(log.some(x => x[0] === "kare" && x[1] === "s1_k1"));
    });
    const { H: H2, log: l2 } = sahteH({ hazirBekle: (id, ms) => ((id === "s1_k1" ? 11000 : 100) <= ms ? "hazir" : "yedek") });
    await ortamla(H2, async M => {
      const { d, haritalar } = await disaDongu(H2, f, M);
      const s1 = haritalar.filter((h, k) => M.ozelKareler(f, k / 30, 30).some(x => x.id === "s1_k1")).length;
      assert.equal(d.bitir(), s1, "s1'in her karesi yedek sayıldı");
      assert.ok(!l2.some(x => x[0] === "kare" && x[1] === "s1_k1"), "yedek sahneye kare isteği yok");
      assert.ok(haritalar.every(h => !h.s1_k1));
    });
  }

  /* 5) tek kare zaman aşımı (null) → yalnız o kare yedek; sahne sürer */
  {
    const kotu = (K[0].bas + 50) / 30;
    const { H } = sahteH({ kare: (id, t) => (id === "s0_k0" && t === kotu ? null : { width: 1080, height: 1920 }) });
    await ortamla(H, async M => {
      const { d, haritalar } = await disaDongu(H, f, M, 60);
      assert.equal(d.bitir(), 1);
      assert.ok(!haritalar[50].s0_k0 && haritalar[49].s0_k0 && haritalar[51].s0_k0);
    });
  }
  assert.equal(globalThis.SmcAvMotor, gk);

  /* 6) kaynak: webcodecs döngüsü d'yi geçirir, kapat bitir'i çağırır, sonuçta yedekKare var */
  assert.match(KAYNAK, /denemeBasla: \(\) => \{ dd = disaDurum\(film\); \}/);
  assert.match(KAYNAK, /cizO\.ozel = await ozelAl\(film, k \/ FPS, w, h, dd\);/);
  assert.match(KAYNAK, /if \(dd\.bitir\) dd\.bitir\(\);/);
  assert.match(KAYNAK, /yedekKare: dd\.yedekKare/);
  assert.match(KAYNAK, /denemeBitir: \(\) => \{ if \(dd\.bitir\) dd\.bitir\(\); \}/);
  assert.match(KAYNAK, /' kare yedekle çizildi'/);
});

test("F11c MediaRecorder uyarısı TR/EN", async () => {
  const U = D.UYARI_METIN;
  assert.ok(Object.isFrozen(U));
  assert.equal(U.gercek_zaman[0], "Tarayıcın hızlı dışa aktarmayı desteklemiyor; video gerçek zamanlı kaydediliyor, bu sekmeyi açık tut.");
  assert.ok(U.gercek_zaman[1].length > 20 && U.gercek_zaman[1] !== U.gercek_zaman[0] && /real time/.test(U.gercek_zaman[1]));
  for (const k of Object.keys(U)) assert.equal(U[k].length, 2, k + ": TR + EN");
  // matris: MediaRecorder yollarında gercek_zaman; WebCodecs yolunda yok
  let m = await D.matris(sahteOrtam({ tipler: ["video/webm"] }).env, {});
  assert.equal(m.yol, "mediarecorder-webm"); assert.ok(m.uyarilar.includes("gercek_zaman"));
  m = await D.matris(sahteOrtam({ tipler: ["video/mp4;codecs=avc1,mp4a"] }).env, {});
  assert.ok(m.yol.indexOf("mediarecorder") === 0); assert.ok(m.uyarilar.includes("gercek_zaman"));
  m = await D.matris(sahteOrtam({ avc: ["avc1.640028"], aac: true, tipler: ["video/webm"] }).env, {});
  assert.equal(m.yol, "webcodecs"); assert.ok(!m.uyarilar.includes("gercek_zaman"));
  // yolSec saf kararı değişmedi (uyarı matriste eklenir)
  assert.deepEqual(D.yolSec({ avc: null, mr: { mp4: null, webm: "video/webm" } }).uyarilar, ["webm"]);
  // arayüz: DISA_UYARI'da olmayan kod SmcAvDisa.UYARI_METIN'den okunur (TR/EN aynı dizi)
  const JS = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/aivideo.js", import.meta.url), "utf8");
  assert.match(JS, /var m=DISA_UYARI\[k\]\|\|\(D\.UYARI_METIN\|\|\{\}\)\[k\];if\(m\)uy\.appendChild\(el\('li','ipucu',m\[EN\?1:0\]\)\)/);
});

test("F14-6: aktar/kapak klip kilidini açar ve fırlatsa da kapatır; kareCiz motoru disaCiz içinde çağırır; eski klip modülünde sessiz", async () => {
  const eskiK = globalThis.SmcAvKlip, eskiM = globalThis.SmcAvMotor;
  const iz = [];
  try {
    globalThis.SmcAvKlip = { disaBasla: () => iz.push("bas"), disaBitir: () => iz.push("bit"), disaCiz: fn => { iz.push("izin"); return fn(); } };
    globalThis.SmcAvMotor = undefined;
    await assert.rejects(D.aktar({ sahneler: [] }, {}));
    assert.deepEqual(iz, ["bas", "bit"], "aktar hata verse de kilit kalkar");
    iz.length = 0;
    globalThis.SmcAvMotor = { fontlarHazir: async () => { throw new Error("font"); } };
    await assert.rejects(D.kapak({ sahneler: [] }, {}));
    assert.deepEqual(iz, ["bas", "bit"], "kapak hata verse de kilit kalkar");
    iz.length = 0;
    globalThis.SmcAvMotor = { ciz: () => iz.push("ciz") };
    D.kareCiz({}, { sahneler: [] }, 0, { w: 10, h: 10 });
    assert.deepEqual(iz, ["izin", "ciz"]);
    iz.length = 0;
    globalThis.SmcAvKlip = { klipHazir: async () => 0 }; // önbellekteki eski klip.js: kilit işlevleri yok
    D.kareCiz({}, { sahneler: [] }, 0, { w: 10, h: 10 });
    await assert.rejects(D.aktar(null, {}));
    assert.deepEqual(iz, ["ciz"]);
  } finally { globalThis.SmcAvKlip = eskiK; globalThis.SmcAvMotor = eskiM; }
});

test("F14-6 inceleme: kapak çalışan aktarın bitmesini bekler (sırayla; ikisi aynı klip havuzunu paylaşır), hata sırayı kilitlemez", async () => {
  const eskiK = globalThis.SmcAvKlip, eskiM = globalThis.SmcAvMotor;
  const iz = [];
  let ac;
  try {
    globalThis.SmcAvKlip = { disaBasla: () => iz.push("bas"), disaBitir: () => iz.push("bit") };
    const kapi = new Promise(r => { ac = r; });
    let n = 0;
    globalThis.SmcAvMotor = { fontlarHazir: async () => { n++; iz.push("font" + n); if (n === 1) await kapi; else throw new Error("font"); } };
    const a = D.aktar({ sahneler: [] }, {});
    const k = D.kapak({ sahneler: [] }, {});
    await new Promise(r => setTimeout(r, 20));
    assert.deepEqual(iz, ["bas", "font1"], "kapak aktar sürerken başlamadı");
    ac();
    await assert.rejects(a);
    await assert.rejects(k);
    assert.deepEqual(iz.slice(0, 3), ["bas", "font1", "bit"], "önce aktar bitti");
    assert.equal(iz[3], "bas", "sonra kapak başladı");
    assert.equal(iz.at(-1), "bit");
    iz.length = 0;
    await assert.rejects(D.aktar(null, {}));
    assert.deepEqual(iz, ["bas", "bit"], "hata sonrası sıra açık");
  } finally { globalThis.SmcAvKlip = eskiK; globalThis.SmcAvMotor = eskiM; }
});
