// node --test src/smc-editor-ai-cekirdek.test.mjs — Editör E3/E4 İSTEMCİ ÇEKİRDEĞİ (henüz editor.js'e bağlı değil; bağlama E1b sonrası):
// assets/editor-sinyal.js (window.smcEditorSinyal): RMS enerji → sessiz aralıklar (eşik, en kısa süre, kenarlar), kare farkı → sahne
// kesimleri, 3 dk analiz kırpması + uyarı, klip başı ≤30 işaret, özet kurucu/kırpıcı (40 klip, 64 KB bütçe), tarayıcı sarmalayıcısı
// (sahte fetch + OfflineAudioContext: imzalı URL yenileme, iptal, ilerleme, önbellek).
// assets/editor-ai.js (window.smcEditorAI): kurgu/revize istek gövdesi (sunucu sözleşmesine birebir), yanıtı projeye uygulayan saf
// birleştirici (kilitli öğe korunumu, geçersiz öğe atma), kilit yardımcıları, ≥50 adım geri al/yinele, sürüm geçmişi + geri bildirim
// istekleri, her hata kodu için TR+EN ileti, tek uçuş + eski yanıtın uygulanmaması.
// Uçtan uca uyum: origin/main form-worker/src/editor-ai.js (E3 #934, E4 #935) yerelde yoksa `git archive` ile geçici klasöre alınıp
// editorAiGirdi / editorRevizeGirdi / editorAiTemizle / editorRevizeTemizle istemci gövdesi ve birleştiriciyle çalıştırılır
// (git ya da ref yoksa bu bölüm atlanır). Ağ yok: fetch sahte, gerçek çağrı hata fırlatır.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire, registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { existsSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const yukle = createRequire(import.meta.url);
const Sg = yukle(fileURLToPath(new URL("assets/editor-sinyal.js", kok)));
const AI = yukle(fileURLToPath(new URL("assets/editor-ai.js", kok)));
const C = yukle(fileURLToPath(new URL("assets/editor-cizelge.js", kok)));
const DEPO = fileURLToPath(new URL("../../", import.meta.url));

const kopya = v => JSON.parse(JSON.stringify(v));
const ertele = () => { let ok, red; const p = new Promise((a, b) => { ok = a; red = b; }); return { p, ok, red }; };

// ───────────────────────── editor-sinyal.js ─────────────────────────

test("sinyal: rmsDizi pencere başı RMS, son kısmi pencere sayılır", () => {
  const o = new Float32Array([0.5, -0.5, 0.5, -0.5, 0, 0, 0.2]);
  const e = Sg.rmsDizi(o, 2, 1); // pencere 2 örnek
  assert.equal(e.length, 4);
  assert.ok(Math.abs(e[0] - 0.5) < 1e-6 && Math.abs(e[1] - 0.5) < 1e-6);
  assert.equal(e[2], 0);
  assert.ok(Math.abs(e[3] - 0.2) < 1e-6);
  assert.deepEqual([...Sg.rmsDizi(new Float32Array(0), 8000, 0.05)], []);
});

test("sinyal: sessiz aralıklar — eşik, en kısa süre, baş/son kenarlar, süre sınırı", () => {
  const o = { pencere: 0.5, esik: 0.01, enKisa: 1, sure: 5 };
  // 0..1.5 sessiz (kenar), 1.5..2.5 ses, 2.5..4.5 sessiz, 4.5..5 ses
  assert.deepEqual(Sg.sessizAraliklar([0, 0, 0, 1, 1, 0, 0, 0, 0, 1], o), [[0, 1.5], [2.5, 4.5]]);
  // eşik altı değil eşik ÜSTÜ sayılır: 0.01 tam eşik sessiz değil
  assert.deepEqual(Sg.sessizAraliklar([0.01, 0.01, 0.01, 1], o), []);
  // en kısa süre: 0.5 sn sessizlik atılır
  assert.deepEqual(Sg.sessizAraliklar([1, 0, 1, 1], o), []);
  // son kenar: sessizlikle biten klip, süreyle kırpılır
  assert.deepEqual(Sg.sessizAraliklar([1, 1, 0, 0, 0, 0], { ...o, sure: 2.8 }), [[1, 2.8]]);
  assert.deepEqual(Sg.sessizAraliklar([], o), []);
});

test("sinyal: sessiz aralık sınırı — en uzunlar kalır, başlangıca göre sıralı", () => {
  const e = [];
  for (let i = 0; i < 40; i++) { e.push(1); for (let j = 0; j < (i % 5) + 2; j++) e.push(0); }
  const a = Sg.sessizAraliklar(e, { pencere: 0.5, esik: 0.01, enKisa: 1, sure: 1e4 });
  assert.equal(a.length, Sg.SABIT.ISARET);
  assert.ok(a.every((x, i) => i === 0 || a[i - 1][0] < x[0]));
  const kisa = a.filter(x => x[1] - x[0] < 1.5).length; // 1 sn'lik (2 pencere) olanlar önce düşer
  assert.equal(kisa, 0);
});

test("sinyal: kare farkı ve sahne kesim noktaları", () => {
  // RGBA (canvas getImageData), parlaklık farkı 0..1
  assert.equal(Sg.kareFarki(new Uint8Array([0, 0, 0, 255]), new Uint8Array([255, 255, 255, 255])), 1);
  assert.equal(Sg.kareFarki(new Uint8Array([10, 20, 30, 255]), new Uint8Array([10, 20, 30, 0])), 0);
  assert.ok(Math.abs(Sg.kareFarki(new Uint8Array([0, 0, 0, 255, 0, 0, 0, 255]), new Uint8Array([255, 255, 255, 255, 0, 0, 0, 255])) - 0.5) < 1e-9);
  assert.equal(Sg.kareFarki(new Uint8Array([1]), new Uint8Array([1, 2])), 0);
  // tepe noktaları: i=1 (0.5) ve i=5 (0.9); t = (i+1)/hz
  assert.deepEqual(Sg.sahneNoktalari([0, 0.5, 0.1, 0, 0.4, 0.9, 0.2], { hz: 2, esik: 0.3, enAz: 1, sure: 10 }), [1, 3]);
  // en az aralık: yakın iki tepeden güçlü olan kalır
  assert.deepEqual(Sg.sahneNoktalari([0, 0.5, 0.1, 0.8, 0], { hz: 2, esik: 0.3, enAz: 2, sure: 10 }), [2]);
  // süre dışı atılır, eşik altı tepe yok
  assert.deepEqual(Sg.sahneNoktalari([0, 0.5, 0.1, 0.8, 0], { hz: 2, esik: 0.3, enAz: 0.5, sure: 1.5 }), [1]);
  assert.deepEqual(Sg.sahneNoktalari([0, 0.2, 0], { hz: 2, esik: 0.3, enAz: 1, sure: 10 }), []);
  // en çok ISARET
  const f = []; for (let i = 0; i < 200; i++) f.push(i % 2 ? 0.9 : 0);
  const n = Sg.sahneNoktalari(f, { hz: 2, esik: 0.3, enAz: 1, sure: 1e4 });
  assert.equal(n.length, Sg.SABIT.ISARET);
  assert.ok(n.every((t, i) => i === 0 || n[i - 1] < t));
});

test("sinyal: klipOzet — 3 dk kırpma uyarısı, 600 sn sınırı, görsel süresi, ≤30 işaret, not", () => {
  const v = Sg.klipOzet({ kaynak: "varlik:5", tur: "video", sure: 200, en: 1080, boy: 1920, kirpildi: true, not: "  açılış   sahnesi ", sessiz: [[3, 4], [1, 2]], sahne: [5, 5, 2.004, 250] });
  assert.deepEqual(v.ozet, { kaynak: "varlik:5", sure: 200, en: 1080, boy: 1920, sessiz: [[1, 2], [3, 4]], sahne: [2, 5], not: "açılış sahnesi" });
  assert.deepEqual(v.uyarilar, ["kirpildi"]);
  const u = Sg.klipOzet({ kaynak: "varlik:6", tur: "video", sure: 900 });
  assert.equal(u.ozet.sure, Sg.SABIT.KLIP_SURE);
  assert.ok(u.uyarilar.includes("uzun"));
  assert.equal(Sg.klipOzet({ kaynak: "varlik:7", tur: "gorsel" }).ozet.sure, 5);
  assert.equal(Sg.klipOzet({ kaynak: "varlik:7", tur: "gorsel", kullanim: 12.345 }).ozet.sure, 12.35);
  assert.equal(Sg.klipOzet({ kaynak: "varlik:7", tur: "gorsel", kullanim: 999 }).ozet.sure, 60);
  const cok = Array.from({ length: 45 }, (_, i) => [i * 2, i * 2 + 0.5 + (i % 3)]);
  const s = Sg.klipOzet({ kaynak: "varlik:8", tur: "video", sure: 300, sessiz: cok, sahne: Array.from({ length: 45 }, (_, i) => i + 0.5) });
  assert.equal(s.ozet.sessiz.length, 30);
  assert.equal(s.ozet.sahne.length, 30);
  assert.equal(Sg.klipOzet({ kaynak: "bozuk", tur: "video", sure: 3 }), null);
  assert.equal(Sg.klipOzet({ kaynak: "varlik:9", tur: "video", sure: 0 }), null);
});

test("sinyal: ozetKur — 40 klip sınırı, tekrar, geçersiz, bütçe kırpması", () => {
  const l = Array.from({ length: 42 }, (_, i) => ({ kaynak: "varlik:" + (i + 1), tur: "video", sure: 10 }));
  l.push({ kaynak: "varlik:1", tur: "video", sure: 10 }, { kaynak: "x", tur: "video", sure: 1 });
  const r = Sg.ozetKur(l);
  assert.equal(r.klipler.length, 40);
  assert.deepEqual(r.atilan, ["varlik:41", "varlik:42"]);
  assert.ok(r.uyarilar.some(u => u.kod === "cok_klip"));
  assert.ok(r.uyarilar.some(u => u.kod === "gecersiz"));
  const buyuk = Array.from({ length: 5 }, (_, i) => ({
    kaynak: "varlik:" + (i + 1), tur: "video", sure: 500, not: "uzun not ".repeat(30),
    sessiz: Array.from({ length: 30 }, (_, j) => [j * 10, j * 10 + 2]), sahne: Array.from({ length: 30 }, (_, j) => j * 10 + 5),
  }));
  const k = Sg.ozetKur(buyuk, { butce: 2000 });
  assert.ok(Sg.bayt(JSON.stringify(k.klipler)) <= 2000);
  assert.ok(k.uyarilar.some(u => u.kod === "kirpma"));
  assert.equal(k.klipler.length >= 1, true);
  for (const kod of ["kirpildi", "uzun", "ses_yok", "kare_yok", "cok_klip", "kirpma", "gecersiz"]) {
    const tr = Sg.uyariMetni(kod, "tr"), en = Sg.uyariMetni(kod, "en");
    assert.ok(tr && en && tr !== en, kod);
  }
});

function sahteSes(sure, sessizAralik) {
  const hz = Sg.SABIT.SES_HZ;
  return class {
    constructor(kanal, uzunluk, oran) { this.oran = oran; this.cagri = (this.cagri || 0) + 1; }
    decodeAudioData(buf, ok) {
      const n = Math.round(sure * hz), d = new Float32Array(n);
      for (let i = 0; i < n; i++) { const t = i / hz; d[i] = sessizAralik.some(([a, b]) => t >= a && t < b) ? 0 : (i % 2 ? 0.4 : -0.4); }
      ok({ length: n, sampleRate: hz, numberOfChannels: 1, duration: sure, getChannelData: () => d });
    }
  };
}

test("sinyal: analizEt — imzalı URL yenileme, 3 dk kırpma, kare yoksa uyarı, ilerleme, önbellek", async () => {
  const istekler = [];
  const fetch = async (url, o) => {
    istekler.push([url, o.credentials, o.cache]);
    if (url === "eski") return { ok: false, status: 403, headers: { get: () => null } };
    return { ok: true, status: 200, headers: { get: () => "1000" }, arrayBuffer: async () => new ArrayBuffer(8) };
  };
  const yenilenen = [];
  const ilerleme = [];
  const onbellek = new Map();
  const r = await Sg.analizEt({ kaynak: "varlik:3", tur: "video", url: "eski", not: "giriş" }, {
    fetch, OfflineAudioContext: sahteSes(200, [[10, 12], [190, 195]]), onbellek,
    yenile: async k => { yenilenen.push(k); return "yeni"; }, ilerleme: (p, a) => ilerleme.push([p, a]),
  });
  assert.deepEqual(yenilenen, ["varlik:3"]);
  assert.deepEqual(istekler.map(x => x[0]), ["eski", "yeni"]);
  assert.equal(istekler[0][1], "omit");
  assert.equal(r.sure, 200);
  assert.equal(r.kirpildi, true);
  assert.ok(r.sessiz.length >= 1 && r.sessiz.every(([a, b]) => b <= Sg.SABIT.ANALIZ_SN && a >= 0));
  assert.ok(r.sessiz.some(([a, b]) => Math.abs(a - 10) < 0.06 && Math.abs(b - 12) < 0.06));
  assert.ok(r.uyarilar.includes("kare_yok"));
  assert.deepEqual(ilerleme.at(-1), [1, "kare"]);
  const oz = Sg.klipOzet(r);
  assert.ok(oz.uyarilar.includes("kirpildi") && oz.uyarilar.includes("kare_yok"));
  // önbellek: ikinci çağrı ağa çıkmaz
  const n = istekler.length;
  const r2 = await Sg.analizEt({ kaynak: "varlik:3", tur: "video", url: "yeni" }, { fetch, OfflineAudioContext: sahteSes(200, []), onbellek });
  assert.equal(istekler.length, n);
  assert.deepEqual(r2.sessiz, r.sessiz);
});

test("sinyal: analizEt — iptal, ses hatası, görsel klip, analizHepsi", async () => {
  const ac = new AbortController(); ac.abort();
  await assert.rejects(Sg.analizEt({ kaynak: "varlik:1", tur: "video", url: "u" }, { signal: ac.signal, fetch: async () => { throw new Error("çağrılmamalı"); } }), e => e.kod === "iptal");
  const r = await Sg.analizEt({ kaynak: "varlik:1", tur: "video", url: "u", sure: 9 }, { fetch: async () => ({ ok: false, status: 500, headers: { get: () => null } }) });
  assert.ok(r.uyarilar.includes("ses_yok"));
  assert.equal(r.sure, 9);
  const g = await Sg.analizEt({ kaynak: "varlik:2", tur: "gorsel", kullanim: 4 }, {});
  assert.equal(Sg.klipOzet(g).ozet.sure, 5);
  const adim = [];
  const h = await Sg.analizHepsi([
    { kaynak: "varlik:2", tur: "gorsel", kullanim: 7 },
    { kaynak: "varlik:4", tur: "video", url: "u", sure: 20 },
  ], { fetch: async () => ({ ok: true, status: 200, headers: { get: () => null }, arrayBuffer: async () => new ArrayBuffer(4) }), OfflineAudioContext: sahteSes(20, [[0, 3]]), ilerleme: (p, j, n) => adim.push([p, j, n]) });
  assert.equal(h.klipler.length, 2);
  assert.deepEqual(h.klipler[0], { kaynak: "varlik:2", sure: 7 });
  assert.equal(h.klipler[1].sure, 20);
  assert.ok(Array.isArray(h.klipler[1].sessiz) && h.klipler[1].sessiz[0][0] === 0);
  assert.ok(adim.length >= 2 && adim.at(-1)[0] === 1);
});

// sahte belge: <video> (loadeddata / seeked olayları, duration) + <canvas> (kareyi currentTime'a göre üretir; 5. sn'de sahne değişir)
function sahteBelge({ sure, takil = Infinity }) {
  const seekler = [];
  return {
    seekler,
    createElement(tur) {
      if (tur === "canvas") {
        let son = 0;
        return { width: 0, height: 0, getContext: () => ({
          drawImage: v => { son = v.currentTime; },
          getImageData: (x, y, g, h) => { const d = new Uint8ClampedArray(g * h * 4); d.fill(son < 5 ? 20 : 230); return { data: d }; },
        }) };
      }
      const dinle = {};
      const v = {
        duration: NaN, videoWidth: 0, videoHeight: 0, _t: 0,
        addEventListener: (o, f) => { (dinle[o] ||= new Set()).add(f); },
        removeEventListener: (o, f) => { dinle[o] && dinle[o].delete(f); },
        removeAttribute() {}, load() {},
        set src(u) { if (!u) return; setTimeout(() => { v.duration = sure; v.videoWidth = 1280; v.videoHeight = 720; for (const f of [...(dinle.loadeddata || [])]) f(); }, 0); },
        get currentTime() { return v._t; },
        set currentTime(t) { v._t = t; seekler.push(t); if (seekler.length > takil) return; setTimeout(() => { for (const f of [...(dinle.seeked || [])]) f(); }, 0); },
      };
      return v;
    },
  };
}

test("sinyal: analizEt — ses yok ve varlık süresi boşsa süre videodan alınır, klip özete girer", async () => {
  const belge = sahteBelge({ sure: 8 });
  const r = await Sg.analizEt({ kaynak: "varlik:5", tur: "video", url: "u" }, { belge, fetch: async () => ({ ok: false, status: 500, headers: { get: () => null } }) });
  assert.ok(r.uyarilar.includes("ses_yok"));
  assert.ok(!r.uyarilar.includes("kare_yok"));
  assert.equal(r.sure, 8);
  assert.deepEqual([r.en, r.boy], [1280, 720]);
  assert.ok(r.sahne.some(t => Math.abs(t - 5) <= 0.5), JSON.stringify(r.sahne));
  const oz = Sg.klipOzet(r);
  assert.ok(oz && oz.ozet, "klip özete girmeli");
  assert.equal(oz.ozet.sure, 8);
  const h = Sg.ozetKur([r]);
  assert.equal(h.klipler.length, 1);
  assert.equal(h.klipler[0].kaynak, "varlik:5");
  // ne varlık ne ses ne video süresi: seek denenmez, NaN currentTime yazılmaz
  const b2 = sahteBelge({ sure: NaN });
  const r2 = await Sg.analizEt({ kaynak: "varlik:6", tur: "video", url: "u" }, { belge: b2, fetch: async () => ({ ok: false, status: 500, headers: { get: () => null } }) });
  assert.deepEqual(b2.seekler, []);
  assert.ok(!(r2.sure > 0));
});

test("sinyal: analizEt — seek zaman aşımında o ana kadarki kare farkları atılmaz (kısmi sonuç + uyarı)", async () => {
  const eski = Sg.SABIT.ARAMA_MS;
  Sg.SABIT.ARAMA_MS = 30;
  try {
    const belge = sahteBelge({ sure: 9, takil: 14 }); // 14. seek'ten sonra seeked gelmez (t = 7 sn)
    const r = await Sg.analizEt({ kaynak: "varlik:7", tur: "video", url: "u", sure: 9 }, { belge, fetch: async () => ({ ok: false, status: 500, headers: { get: () => null } }) });
    assert.ok(!r.uyarilar.includes("kare_yok"), JSON.stringify(r.uyarilar));
    assert.ok(r.uyarilar.includes("kare_kismi"));
    assert.ok(r.sahne.some(t => Math.abs(t - 5) <= 0.5), JSON.stringify(r.sahne));
    const oz = Sg.klipOzet(r);
    assert.ok(oz.uyarilar.includes("kare_kismi"));
    assert.ok(Sg.uyariMetni("kare_kismi", "tr") !== Sg.uyariMetni("kare_kismi", "en"));
    // ilk karede (fark yokken) zaman aşımı: kısmi sonuç olmaz, eskisi gibi kare_yok
    const b2 = sahteBelge({ sure: 9, takil: 0 });
    const r2 = await Sg.analizEt({ kaynak: "varlik:8", tur: "video", url: "u", sure: 9 }, { belge: b2, fetch: async () => ({ ok: false, status: 500, headers: { get: () => null } }) });
    assert.ok(r2.uyarilar.includes("kare_yok"));
    assert.ok(!r2.uyarilar.includes("kare_kismi"));
  } finally {
    Sg.SABIT.ARAMA_MS = eski;
  }
});

// ───────────────────────── editor-ai.js: istek gövdesi ─────────────────────────

const OZET = [{ kaynak: "varlik:11", sure: 10, en: 1080, boy: 1920, sessiz: [[1, 2]], sahne: [4], not: "açılış" }, { kaynak: "varlik:12", sure: 8 }, { kaynak: "varlik:13", sure: 5 }];
const PROJE = () => ({
  surum: 1, oran: "9:16",
  klipler: [
    { kaynak: "varlik:11", tur: "video", bas: 0, bit: 4, ai: { id: "k1", gecis: { id: "g1", tur: "soluk" } } },
    { kaynak: "varlik:12", tur: "video", bas: 2, bit: 6, ai: { id: "k2", kilit: true } },
    { kaynak: "varlik:13", tur: "gorsel", bas: 0, bit: 3 },
  ],
  metinler: [
    { metin: "Merhaba", konum: "alt", bas: 0, sure: 2, ai: { id: "m1" } },
    { metin: "Kilitli yazı", konum: "ust", bas: 3, sure: 2, ai: { id: "m2", kilit: true } },
  ],
});

test("ai: kurguGovde sözleşmeye birebir (kip, surum, not, klipler)", () => {
  const r = AI.kurguGovde(3, { hedef_sn: 30, platform: "instagram", amac: "  Yeni ürün  ", ton: "" }, OZET);
  assert.deepEqual(r, { ok: true, govde: { kip: "kurgu", surum: 3, not: { hedef_sn: 30, platform: "instagram", amac: "Yeni ürün" },
    klipler: [{ kaynak: "varlik:11", sure: 10, en: 1080, boy: 1920, sessiz: [[1, 2]], sahne: [4], not: "açılış" }, { kaynak: "varlik:12", sure: 8 }, { kaynak: "varlik:13", sure: 5 }] } });
  assert.equal(AI.kurguGovde(3, { hedef_sn: 30 }, OZET).govde.not.platform, "genel");
  const h = (s, n, k) => AI.kurguGovde(s, n, k).hata;
  assert.equal(h(0, { hedef_sn: 30 }, OZET).field, "surum");
  assert.equal(h(1, { hedef_sn: 45 }, OZET).field, "not.hedef_sn");
  assert.equal(h(1, {}, OZET).field, "not.hedef_sn");
  assert.equal(h(1, { hedef_sn: 15, platform: "x" }, OZET).field, "not.platform");
  assert.equal(h(1, { hedef_sn: 15, amac: "a".repeat(301) }, OZET).field, "not.amac");
  assert.equal(h(1, { hedef_sn: 15, ton: "a".repeat(41) }, OZET).field, "not.ton");
  assert.equal(h(1, { hedef_sn: 15 }, []).field, "klipler");
  assert.equal(h(1, { hedef_sn: 15 }, [{ kaynak: "varlik:1", sure: 601 }]).field, "klipler.0.sure");
  assert.equal(h(1, { hedef_sn: 15 }, [{ kaynak: "varlik:1", sure: 1 }, { kaynak: "varlik:1", sure: 2 }]).field, "klipler.1.kaynak");
  assert.equal(h(1, { hedef_sn: 15 }, [{ kaynak: "varlik:1", sure: 5, sessiz: Array.from({ length: 31 }, (_, i) => [i / 10, i / 10 + 0.05]) }]).field, "klipler.0.sessiz");
  const b = AI.kurguGovde(1, { hedef_sn: 15 }, Array.from({ length: 40 }, (_, i) => ({ kaynak: "varlik:" + (i + 1), sure: 500, not: "ş".repeat(200),
    sessiz: Array.from({ length: 30 }, (_, j) => [j * 10 + 0.123456789, j * 10 + 5.456789123]), sahne: Array.from({ length: 30 }, (_, j) => j * 10 + 7.891234567) })));
  assert.equal(b.ok, false);
  assert.equal(b.hata.error, "boyut");
  assert.equal(b.hata.max, AI.SABIT.MAX_BAYT);
});

test("ai: kurguCikar + revizeGovde sözleşmeye birebir (id, kilit, sonra_i, istek)", () => {
  const c = AI.kurguCikar(PROJE(), OZET);
  assert.deepEqual(c.kurgu, {
    klipler: [{ id: "k1", kaynak: "varlik:11", araliklar: [[0, 4]] }, { id: "k2", kaynak: "varlik:12", araliklar: [[2, 6]], kilit: true },
      { id: "e1", kaynak: "varlik:13", araliklar: [[0, 3]], kilit: true }],
    metinler: [{ id: "m1", t_bas: 0, t_bit: 2, metin: "Merhaba" }, { id: "m2", t_bas: 3, t_bit: 5, metin: "Kilitli yazı", kilit: true }],
    gecisler: [{ id: "g1", sonra_i: 0, tur: "soluk" }],
  });
  const r = AI.revizeGovde(4, "Daha hızlı yap", { hedef_sn: 30 }, OZET, c.kurgu);
  assert.equal(r.ok, true);
  assert.deepEqual(Object.keys(r.govde), ["kip", "surum", "istek", "not", "klipler", "kurgu"]);
  assert.equal(r.govde.kip, "revize");
  assert.equal(r.govde.surum, 4);
  assert.equal(r.govde.istek, "Daha hızlı yap");
  assert.deepEqual(r.govde.kurgu, c.kurgu);
  assert.equal(AI.revizeTahmin(c.kurgu), r.tahmin);
  assert.equal(AI.revizeGovde(4, "", {}, OZET, c.kurgu).hata.field, "istek");
  assert.equal(AI.revizeGovde(4, "x".repeat(301), {}, OZET, c.kurgu).hata.field, "istek");
  assert.equal(AI.revizeGovde(4, "tamam", undefined, OZET, c.kurgu).govde.not, undefined);
  const bozuk = kopya(c.kurgu); bozuk.klipler[0].id = "boşluk var";
  assert.equal(AI.revizeGovde(4, "tamam", {}, OZET, bozuk).hata.error, "id");
  const sure = kopya(c.kurgu); sure.klipler[0].araliklar = [[0, 50]];
  assert.match(AI.revizeGovde(4, "tamam", {}, OZET, sure).hata.field, /^kurgu\.klipler\.0/);
  const cok = { klipler: Array.from({ length: 40 }, (_, i) => ({ id: "k" + i, kaynak: "varlik:11", araliklar: Array.from({ length: 20 }, (_, j) => [j * 0.4, j * 0.4 + 0.35]) })), metinler: [], gecisler: [] };
  const t = AI.revizeGovde(4, "tamam", {}, OZET, cok);
  assert.equal(t.ok, false);
  assert.equal(t.hata.error, "cok_buyuk");
  assert.equal(t.hata.max, AI.SABIT.TOK_TAHMIN);
  assert.equal(AI.kurguCikar({ surum: 1, oran: "9:16", klipler: [{ kaynak: "varlik:99", tur: "video", bas: 0, bit: 1 }] }, OZET).hata.error, "ozet_eksik");
});

// ───────────────────────── editor-ai.js: birleştirici ─────────────────────────

test("ai: uygula kurgu — yeni kurgu, kilitli klip ve elle metin korunur, geçersizler atılır, girdi değişmez", () => {
  const p = PROJE();
  p.metinler.push({ metin: "Elle yazdığım", konum: "orta", bas: 1, sure: 1 });
  const once = kopya(p);
  const r = AI.uygula(p, { ok: true, kurgu: {
    klipler: [
      { kaynak: "varlik:11", araliklar: [[0, 3], [5, 8]] },
      { kaynak: "varlik:99", araliklar: [[0, 2]] },
      { kaynak: "varlik:13", araliklar: [[0, 4]] },
      { kaynak: "varlik:12", araliklar: [[9, 3]] },
    ],
    metinler: [{ t_bas: 0, t_bit: 2, metin: "Yeni ürün" }, { t_bas: 1, t_bit: 2, metin: "varlik:12" }],
    gecisler: [{ sonra_i: 0, tur: "soluk" }], baslik: "Yeni ürün", muzik_onerisi: { ruh_hali: "enerjik", tempo: "hizli" }, toplam_sn: 10,
  }, kredi: { dusen: 10, bakiye: 90 } }, { kip: "kurgu", ozet: OZET });
  assert.deepEqual(p, once);
  assert.equal(C.dogrula(r.proje), null);
  const kl = r.proje.klipler;
  assert.deepEqual(kl.map(k => [k.kaynak, k.bas, k.bit]), [["varlik:11", 0, 3], ["varlik:12", 2, 6], ["varlik:11", 5, 8], ["varlik:13", 0, 4]]);
  assert.deepEqual(kl[1].ai, { id: "k2", kilit: true }); // kilitli klip yerinde
  assert.equal(kl[0].ai.id, kl[2].ai.id); // aynı AI klibi iki aralık → tek grup
  assert.notEqual(kl[0].ai.id, "k2");
  assert.ok(r.uyari.includes("klip_yok") && r.uyari.includes("aralik_gecersiz") && r.uyari.includes("metin_gecersiz"));
  const m = r.proje.metinler.map(x => x.metin);
  assert.deepEqual(m, ["Kilitli yazı", "Elle yazdığım", "Yeni ürün"]); // AI metni (m1) yerine yenisi; kilitli + etiketsiz kalır
  assert.equal(r.proje.ai.baslik, "Yeni ürün");
  assert.deepEqual(r.proje.ai.muzik_onerisi, { ruh_hali: "enerjik", tempo: "hizli" });
  assert.equal(AI.uygula(C.yeniProje("9:16"), { kurgu: { klipler: [{ kaynak: "varlik:99", araliklar: [[0, 1]] }] } }, { kip: "kurgu", ozet: OZET }).hata.error, "uygulanamadi"); // 25.12: sunucu başarılıyken (kredi düşmüş) "iade edildi" denmez
  // kilitli klip varsa geçersiz AI yanıtı projeyi boşaltmaz: kilitli klip kalır
  assert.deepEqual(AI.uygula(p, { kurgu: { klipler: [{ kaynak: "varlik:99", araliklar: [[0, 1]] }] } }, { kip: "kurgu", ozet: OZET }).proje.klipler.map(k => k.ai && k.ai.id), ["k2"]);
});

test("ai: uygula revize — kilitli klip/metin/geçiş istemcide de korunur, eksikse geri konur", () => {
  const p = PROJE();
  const r = AI.uygula(p, { kurgu: {
    klipler: [
      { id: "k1", kaynak: "varlik:11", araliklar: [[1, 3]] },
      { id: "k2", kaynak: "varlik:12", araliklar: [[0, 8]] }, // kilitli: sunucu süzmemiş gibi
      { id: "ai1", kaynak: "varlik:12", araliklar: [[6, 7.5]] },
    ],
    metinler: [{ id: "m1", t_bas: 0, t_bit: 1.5, metin: "Merhaba" }, { id: "m2", t_bas: 0, t_bit: 1, metin: "Değişti" }],
    gecisler: [{ id: "g1", sonra_i: 1, tur: "kaydir" }],
  }, uyari: ["kilit_sure_disi"] }, { kip: "revize", ozet: OZET });
  assert.equal(C.dogrula(r.proje), null);
  const kl = r.proje.klipler;
  const k2 = kl.find(k => k.ai && k.ai.id === "k2");
  assert.deepEqual([k2.kaynak, k2.bas, k2.bit, k2.ai.kilit], ["varlik:12", 2, 6, true]); // kilitli aralık [0,8] isteği yok sayıldı
  assert.deepEqual(k2.ai.gecis, { id: "g1", tur: "kaydir" }); // kilitsiz geçiş kilitli klibin ardına taşınabilir
  assert.ok(kl.some(k => k.kaynak === "varlik:13" && k.bit === 3)); // etiketsiz (elle) klip kilitli → geri kondu
  assert.deepEqual(kl.find(k => k.ai && k.ai.id === "k1") && [kl.find(k => k.ai.id === "k1").bas, kl.find(k => k.ai.id === "k1").bit], [1, 3]);
  assert.ok(r.uyari.includes("kilit_geri"));
  assert.ok(r.uyari.includes("kilit_sure_disi"));
  const m2 = r.proje.metinler.find(x => x.ai && x.ai.id === "m2");
  assert.deepEqual(m2, p.metinler[1]);
  assert.equal(r.proje.metinler.find(x => x.ai && x.ai.id === "m1").sure, 1.5);
  for (const k of AI.SABIT ? Object.keys(AI.M.tr).filter(x => x.startsWith("u_")) : []) {
    assert.ok(AI.uyariMetin(k.slice(2), "tr") && AI.uyariMetin(k.slice(2), "en") && AI.uyariMetin(k.slice(2), "tr") !== AI.uyariMetin(k.slice(2), "en"), k);
  }
});

test("ai: uygula — AI 20+ metin döndürse de kilitli metin atılmaz (sınır yalnız kilitsiz metinlere)", () => {
  const p = PROJE();
  const coklu = Array.from({ length: 25 }, (_, i) => ({ t_bas: 0, t_bit: 1, metin: "Yeni " + i }));
  // revize: kilitli m2 yanıtta yok → geri konur; kilitsizler 19'da kesilir
  const r = AI.uygula(p, { kurgu: { klipler: [{ id: "k1", kaynak: "varlik:11", araliklar: [[0, 4]] }, { id: "k2", kaynak: "varlik:12", araliklar: [[2, 6]] }], metinler: coklu } }, { kip: "revize", ozet: OZET });
  assert.ok(r.proje, JSON.stringify(r.hata));
  assert.ok(r.proje.metinler.length <= AI.SABIT.METIN_MAX);
  assert.deepEqual(r.proje.metinler.find(x => x.ai && x.ai.id === "m2"), p.metinler[1]);
  assert.ok(r.uyari.includes("metin_cok") && r.uyari.includes("kilit_geri"));
  // revize: kilitli m2 yanıtın SONUNDA (21. sırada) gelse de korunur
  const r2 = AI.uygula(p, { kurgu: { klipler: [{ id: "k1", kaynak: "varlik:11", araliklar: [[0, 4]] }], metinler: [...coklu, { id: "m2", t_bas: 0, t_bit: 1, metin: "Değişti" }] } }, { kip: "revize", ozet: OZET });
  assert.deepEqual(r2.proje.metinler.find(x => x.ai && x.ai.id === "m2"), p.metinler[1]);
  assert.equal(r2.proje.metinler.length, AI.SABIT.METIN_MAX);
  // kurgu: kilitli metin önde, kilitsizler kalan yere sığar
  const r3 = AI.uygula(p, { kurgu: { klipler: [{ kaynak: "varlik:11", araliklar: [[0, 4]] }], metinler: coklu } }, { kip: "kurgu", ozet: OZET });
  assert.equal(r3.proje.metinler.length, AI.SABIT.METIN_MAX);
  assert.deepEqual(r3.proje.metinler[0], p.metinler[1]);
  assert.ok(r3.uyari.includes("metin_cok"));
});

test("ai: elle düzeltme kilitler; kilitle / kilitAc / kilitliListe", () => {
  const p = PROJE();
  assert.equal(AI.elleEsitle(p, p), p);
  const s = kopya(p); s.klipler[0].bit = 3.5; s.metinler[0].metin = "Selam";
  const e = AI.elleEsitle(p, s);
  assert.equal(e.klipler[0].ai.kilit, true);
  assert.equal(e.metinler[0].ai.kilit, true);
  assert.deepEqual(AI.kilitliListe(e).map(x => [x.tur, x.i]), [["klip", 0], ["klip", 1], ["klip", 2], ["metin", 0], ["metin", 1]]);
  assert.deepEqual(AI.kilitliListe(p), [{ tur: "klip", i: 1, id: "k2" }, { tur: "klip", i: 2, id: null }, { tur: "metin", i: 1, id: "m2" }]);
  const a = AI.kilitAc(p, "klip", 1);
  assert.equal(a.klipler[1].ai.kilit, undefined);
  assert.equal(p.klipler[1].ai.kilit, true); // girdi değişmez
  const b = AI.kilitAc(p, "klip", 2); // etiketsiz → kimlik alır, kilitsiz
  assert.equal(AI.kilitliMi(b.klipler[2]), false);
  assert.ok(b.klipler[2].ai.id);
  assert.equal(AI.kilitle(p, "klip", 0).klipler[0].ai.kilit, true);
  assert.equal(AI.kilitle(p, "metin", 0).metinler[0].ai.kilit, true);
  assert.equal(AI.kilitle(p, "klip", 9), p);
  assert.equal(AI.kilitle(p, "gecis", 0).klipler[0].ai.gecis.kilit, true);
  const g = kopya(p); delete g.klipler[0].ai.gecis;
  assert.deepEqual(AI.elleEsitle(p, g).klipler[0].ai.gecis, { tur: "kes", kilit: true });
});

test("ai: geri al / yinele — ≥50 adım, en eski düşer, yeni işlem yineleyi boşaltır", () => {
  let y = AI.yiginYeni(10);
  assert.equal(y.max, 50);
  for (let i = 0; i < 55; i++) y = AI.yiginKaydet(y, { n: i });
  assert.equal(y.geri.length, 50);
  assert.deepEqual(y.geri[0], { n: 5 });
  let r = AI.geriAl(y, { n: 55 });
  assert.deepEqual(r.durum, { n: 54 });
  r = AI.geriAl(r.yigin, r.durum);
  assert.deepEqual(r.durum, { n: 53 });
  assert.equal(AI.yinelenebilir(r.yigin), true);
  const ileri = AI.yinele(r.yigin, r.durum);
  assert.deepEqual(ileri.durum, { n: 54 });
  const dal = AI.yiginKaydet(ileri.yigin, ileri.durum);
  assert.equal(AI.yinelenebilir(dal), false);
  assert.deepEqual(AI.yinele(dal, { n: 0 }).durum, null);
  let bos = AI.yiginYeni();
  assert.equal(AI.geriAlinabilir(bos), false);
  assert.equal(AI.geriAl(bos, { n: 1 }).durum, null);
  const d = { a: [1] }; bos = AI.yiginKaydet(bos, d); d.a.push(2);
  assert.deepEqual(bos.geri[0], { a: [1] }); // kopya saklanır
  assert.equal(AI.yiginYeni(80).max, 80);
});

// ───────────────────────── editor-ai.js: tek uçuş + eski yanıt ─────────────────────────

test("ai: denetleyici — tek uçuş, eski yanıt uygulanmaz, iptal, ağ hatası, sunucu hatası", async () => {
  const cagri = [];
  let bekleyen = [];
  const istek = (yol, yontem, govde, o) => { const d = ertele(); cagri.push({ yol, yontem, govde, signal: o && o.signal }); bekleyen.push(d); return d.p; };
  const D = AI.denetleyici({ istek });
  const govde = AI.kurguGovde(1, { hedef_sn: 15 }, OZET).govde;
  let surum = 1;
  const a = D.calistir({ projeId: 7, govde, yerelSurumAl: () => surum });
  assert.equal(D.ucusta(7), true);
  const b = await D.calistir({ projeId: 7, govde, yerelSurumAl: () => surum });
  assert.equal(b.durum, "mesgul");
  await new Promise(r => setTimeout(r, 0));
  assert.equal(cagri.length, 1);
  assert.equal(cagri[0].yol, "/app/editor/7/ai");
  assert.equal(cagri[0].yontem, "POST");
  assert.equal(cagri[0].govde, govde);
  assert.ok(cagri[0].signal && typeof cagri[0].signal.aborted === "boolean");
  bekleyen[0].ok({ ok: true, kurgu: { klipler: [] }, kredi: { dusen: 10, bakiye: 5 } });
  assert.equal((await a).durum, "tamam");
  assert.equal(D.ucusta(7), false);
  // eski: istek sırasında proje başka yerde değişti
  const c = D.calistir({ projeId: 7, govde, yerelSurumAl: () => surum });
  await new Promise(r => setTimeout(r, 0));
  surum = 2;
  bekleyen[1].ok({ ok: true, kurgu: { klipler: [] } });
  const cs = await c;
  assert.equal(cs.durum, "eski");
  // iptal: sinyal düşer, yanıt gelse de uygulanmaz
  const d = D.calistir({ projeId: 7, govde, yerelSurumAl: () => surum });
  await new Promise(r => setTimeout(r, 0));
  assert.equal(D.iptal(7), true);
  assert.equal(cagri[2].signal.aborted, true);
  const yeni = D.calistir({ projeId: 7, govde, yerelSurumAl: () => surum }); // iptalden sonra yeni istek başlayabilir
  bekleyen[2].ok({ ok: true, kurgu: { klipler: [] } });
  assert.equal((await d).durum, "iptal");
  await new Promise(r => setTimeout(r, 0));
  bekleyen[3].red(new TypeError("Failed to fetch"));
  const ys = await yeni;
  assert.equal(ys.durum, "hata");
  assert.equal(ys.hata.error, "network");
  assert.equal(D.iptal(7), false);
  // sunucu hatası
  const e = D.calistir({ projeId: 8, govde, yerelSurumAl: () => 1 });
  await new Promise(r => setTimeout(r, 0));
  bekleyen[4].ok({ error: "kredi", gerekli: 10, bakiye: 3, _s: 402 });
  const es = await e;
  assert.equal(es.durum, "hata");
  assert.equal(es.hata.error, "kredi");
  assert.match(AI.hataMetin(es.hata, "tr"), /10/);
  // yerel hatalar ağa çıkmaz
  const n = cagri.length;
  assert.equal((await D.calistir({ projeId: "x", govde })).hata.error, "not_found");
  assert.equal((await D.calistir({ projeId: 9, govde: { kip: "baska" } })).hata.error, "kip");
  assert.equal((await AI.denetleyici({}).calistir({ projeId: 9, govde })).hata.error, "not_ready");
  assert.equal(cagri.length, n);
});

// ───────────────────────── editor-ai.js: hata iletileri + geçmiş/geri bildirim ─────────────────────────

test("ai: her hata kodu için TR + EN ileti", () => {
  const kodlar = [
    ["network", 0], ["zaman", 0], ["auth", 401], ["invalid", 401], ["size", 413], ["json", 400], ["banned", 403], ["kredi", 402], ["plan", 402], ["email_unverified", 403], ["trial_ended", 403], ["varlik", 403],
    ["varlik_tur", 400], ["not_found", 404], ["surum_yok", 404], ["surum", 409], ["boyut", 413], ["cok_buyuk", 413], ["refused", 422],
    ["daily_limit", 429], ["daily_usd_cap", 429], ["limit", 429], ["ai_bos", 502], ["llm_fail", 502], ["llm_busy", 503], ["llm_timeout", 503],
    ["not_ready", 503], ["migration_pending", 503], ["kip", 400], ["id", 400], ["bad_input", 400], ["kilit_kisa"], ["ozet_eksik"], ["sure_disi"],
    ["cok_klip"], ["cok_metin"], ["metin_gecersiz"], ["mesgul"], ["iptal"], ["eski"],
  ];
  const genelTr = AI.hataMetin(null, "tr"), genelEn = AI.hataMetin(null, "en");
  for (const [error, _s] of kodlar) {
    const tr = AI.hataMetin({ error, _s }, "tr"), en = AI.hataMetin({ error, _s }, "en");
    assert.ok(tr && en, error);
    assert.notEqual(tr, en, error);
    if (error !== "bad_input") { assert.notEqual(tr, genelTr, error); assert.notEqual(en, genelEn, error); }
  }
  assert.match(AI.hataMetin({ error: "surum", _s: 409 }, "tr"), /Proje başka sekmede değişti/);
  assert.match(AI.hataMetin({ error: "surum", _s: 409 }, "en"), /Project changed in another tab/);
  assert.match(AI.hataMetin({ _s: 409 }, "tr"), /Proje başka sekmede değişti/);
  const k = AI.hataMetin({ error: "kredi", gerekli: 10, bakiye: 3 }, "tr");
  assert.match(k, /^Kredin yetmiyor/); assert.match(k, /10/); assert.match(k, /3/);
  assert.match(AI.hataMetin({ error: "kredi", gerekli: 5, bakiye: 0 }, "en"), /5/);
  assert.match(AI.hataMetin({ error: "daily_limit", max: 20 }, "tr"), /20/);
  assert.notEqual(AI.hataMetin({ _s: 429 }, "tr"), genelTr);
  // platform katmanı: 401 auth/invalid → oturum, 413 size → boyut, 403 banned → "yeniden dene" değil engel iletisi
  assert.equal(AI.hataMetin({ error: "auth", _s: 401 }, "tr"), AI.metin("tr", "oturum"));
  assert.equal(AI.hataMetin({ error: "invalid", _s: 401 }, "en"), AI.metin("en", "oturum"));
  assert.equal(AI.hataMetin({ error: "size", _s: 413 }, "tr"), AI.metin("tr", "boyut"));
  assert.equal(AI.hataMetin({ _s: 413 }, "en"), AI.metin("en", "boyut"));
  assert.doesNotMatch(AI.hataMetin({ error: "banned", _s: 403 }, "tr"), /Yeniden dene/);
  assert.doesNotMatch(AI.hataMetin({ error: "banned", _s: 403 }, "en"), /Try again/);
  assert.notEqual(AI.hataMetin({ _s: 401 }, "tr"), genelTr);
  assert.equal(AI.hataMetin({ _s: 0 }, "tr"), AI.hataMetin({ error: "network" }, "tr"));
  assert.notEqual(AI.hataMetin({ error: "bad_input", field: "not.hedef_sn" }, "tr"), AI.hataMetin({ error: "bad_input", field: "istek" }, "tr"));
  assert.notEqual(AI.hataMetin({ error: "bad_input", field: "klipler.0.sure" }, "en"), genelEn);
  for (const dil of ["tr", "en"]) assert.ok(Object.keys(AI.M.tr).every(k2 => typeof AI.M[dil][k2] === "string" && AI.M[dil][k2]));
  assert.deepEqual(Object.keys(AI.M.tr).sort(), Object.keys(AI.M.en).sort());
});

test("ai: sürüm geçmişi ve geri bildirim istekleri", async () => {
  const c = [];
  const istek = async (yol, yontem, govde) => { c.push([yol, yontem, govde]); return { ok: true }; };
  await AI.gecmisListe(istek, 5);
  await AI.gecmisOku(istek, 5, 3);
  await AI.geriBildirim(istek, 5, { kip: "revize", puan: -1, not: "  kesim kötü " });
  await AI.geriBildirim(istek, 5, { kip: "kurgu", puan: 1 });
  assert.deepEqual(c, [
    ["/app/editor/5/gecmis", "GET", undefined],
    ["/app/editor/5/gecmis", "POST", { surum: 3 }],
    ["/app/editor/5/geri", "POST", { kip: "revize", puan: -1, not: "kesim kötü" }],
    ["/app/editor/5/geri", "POST", { kip: "kurgu", puan: 1 }],
  ]);
  assert.equal((await AI.gecmisOku(istek, 5, 0)).field, "surum");
  assert.equal((await AI.geriBildirim(istek, 5, { kip: "x", puan: 1 })).error, "bad_input");
  assert.equal((await AI.geriBildirim(istek, 5, { kip: "kurgu", puan: 2 })).field, "puan");
  assert.equal((await AI.geriBildirim(istek, 5, { kip: "kurgu", puan: 1, not: "a".repeat(501) })).field, "not");
  assert.equal((await AI.gecmisListe(istek, "abc")).error, "not_found");
  assert.equal(c.length, 4);
  assert.notEqual(AI.hataMetin({ error: "bad_input", field: "not", max: 500 }, "tr"), AI.hataMetin(null, "tr"));
});

test("ai + sinyal: modüller window kalıbı, CSP dostu (eval/Function/innerHTML yok)", async () => {
  const { readFileSync } = await import("node:fs");
  for (const ad of ["editor-sinyal.js", "editor-ai.js"]) {
    const s = readFileSync(new URL("assets/" + ad, kok), "utf8");
    assert.doesNotMatch(s, /\beval\s*\(|new Function|innerHTML|outerHTML|insertAdjacentHTML|document\.write/, ad);
    assert.match(s, ad === "editor-ai.js" ? /smcEditorAI/ : /smcEditorSinyal/);
  }
});

// ───────────────────────── sunucu sözleşmesi uçtan uca (origin/main) ─────────────────────────

let gecici = null;
const asilFetch = globalThis.fetch;
after(() => { if (gecici) rmSync(gecici, { recursive: true, force: true }); globalThis.fetch = asilFetch; });

async function sunucu() {
  let dizin = fileURLToPath(new URL("./", import.meta.url));
  if (!existsSync(join(dizin, "editor-ai.js")) || !existsSync(join(dizin, "editor-gecmis.js"))) {
    try {
      execFileSync("git", ["-C", DEPO, "rev-parse", "--verify", "-q", "origin/main"], { stdio: "ignore" });
      gecici = mkdtempSync(join(tmpdir(), "smc-editor-ai-"));
      const arsiv = execFileSync("git", ["-C", DEPO, "archive", "origin/main", "form-worker/src"], { maxBuffer: 256 * 1024 * 1024 });
      execFileSync("tar", ["-x", "-C", gecici], { input: arsiv, maxBuffer: 256 * 1024 * 1024 });
      writeFileSync(join(gecici, "package.json"), '{"type":"module"}');
      dizin = join(gecici, "form-worker", "src");
      if (!existsSync(join(dizin, "editor-ai.js"))) return null;
    } catch { return null; }
  }
  registerHooks({
    resolve(spec, ctx, next) {
      if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
      if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
      return next(spec, ctx);
    },
  });
  globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };
  const yol = ad => pathToFileURL(join(dizin, ad)).href;
  try {
    await import(yol("platform.js"));
    const E = await import(yol("editor.js"));
    const A = await import(yol("editor-ai.js"));
    const G = await import(yol("editor-gecmis.js"));
    return { E, A, G };
  } catch { return null; }
}
const SV = await sunucu();
const atla = SV ? false : "origin/main sunucu kaynağı alınamadı (git/ref yok)";

test("sözleşme: sabitler sunucuyla aynı", { skip: atla }, () => {
  const { A, G, E } = SV, S = AI.SABIT;
  assert.equal(S.KURGU_KREDI, A.EDITOR_AI_KREDI);
  assert.equal(S.REVIZE_KREDI, A.EDITOR_REVIZE_KREDI);
  assert.equal(S.MAX_BAYT, A.EDITOR_AI_MAX_BAYT);
  assert.equal(S.KLIP, A.EDITOR_AI_KLIP);
  assert.equal(S.KLIP_SURE, A.EDITOR_AI_KLIP_SURE);
  assert.equal(S.ISARET, A.EDITOR_AI_ISARET);
  assert.equal(S.GUN, A.EDITOR_AI_GUN);
  assert.deepEqual([...S.HEDEF], [...A.EDITOR_AI_HEDEF]);
  assert.deepEqual([...S.PLATFORM], [...A.EDITOR_AI_PLATFORM]);
  assert.deepEqual([...S.GECIS], [...A.EDITOR_AI_GECIS]);
  assert.deepEqual([...S.TEMPO], [...A.EDITOR_AI_TEMPO]);
  assert.deepEqual({ ...S.SINIR }, { ...A.EDITOR_AI_SINIR });
  assert.deepEqual({ ...S.REVIZE }, { ...A.EDITOR_REVIZE_SINIR });
  assert.equal(S.TOK_TAHMIN, A.EDITOR_REVIZE_TOK_TAHMIN);
  assert.equal(S.GERI_NOT, G.EDITOR_GERI_NOT);
  assert.equal(S.GERI_GUN, G.EDITOR_GERI_GUN);
  assert.equal(S.GECMIS, E.EDITOR_GECMIS);
  assert.equal(S.KLIP_MAX, E.EDITOR_KLIP_MAX);
  const T = Sg.SABIT;
  assert.equal(T.KLIP, A.EDITOR_AI_KLIP);
  assert.equal(T.KLIP_SURE, A.EDITOR_AI_KLIP_SURE);
  assert.equal(T.ISARET, A.EDITOR_AI_ISARET);
  assert.equal(T.NOT, A.EDITOR_AI_SINIR.not);
  assert.equal(T.MAX_BAYT, A.EDITOR_AI_MAX_BAYT);
});

test("sözleşme: sinyal özeti + kurgu gövdesi sunucu doğrulayıcısından geçer, AI yanıtı projeye uygulanır", { skip: atla }, () => {
  const { A } = SV;
  const ses = Sg.sessizAraliklar(Array.from({ length: 4000 }, (_, i) => (i % 97 < 20 ? 0 : 0.3)), { pencere: 0.05, esik: 0.01, enKisa: 0.5, sure: 200 });
  const oz = Sg.ozetKur([
    { kaynak: "varlik:1", tur: "video", sure: 200, kirpildi: true, sessiz: ses, sahne: [3.5, 12, 40.25], en: 1920, boy: 1080, not: "ürün tanıtımı" },
    { kaynak: "varlik:2", tur: "gorsel", kullanim: 4 },
    { kaynak: "varlik:3", tur: "video", sure: 950, en: 720, boy: 1280 },
  ]);
  const kg = AI.kurguGovde(2, { hedef_sn: 30, platform: "tiktok", amac: "Yeni ürün tanıtımı", ton: "samimi" }, oz.klipler);
  assert.equal(kg.ok, true);
  const g = A.editorAiGirdi(kopya(kg.govde)); // geçersizse 400 bad_input fırlatır
  assert.equal(g.surum, 2);
  assert.deepEqual(g.not, { amac: "Yeni ürün tanıtımı", hedef_sn: 30, ton: "samimi", platform: "tiktok" });
  assert.equal(g.klipler.length, 3);
  for (const [i, k] of g.klipler.entries()) {
    const yerel = kg.govde.klipler[i];
    assert.equal(k.kaynak, yerel.kaynak); assert.equal(k.sure, yerel.sure);
    assert.deepEqual(k.sessiz, yerel.sessiz || []); assert.deepEqual(k.sahne, yerel.sahne || []);
    assert.equal(k.not, yerel.not || "");
  }
  const t = A.editorAiTemizle({
    klipler: [{ kaynak: "varlik:1", araliklar: [[0, 6], [12, 20]] }, { kaynak: "varlik:2", araliklar: [[0, 4]] }, { kaynak: "varlik:3", araliklar: [[100, 108]] }],
    metinler: [{ t_bas: 0, t_bit: 3, metin: "Yeni ürün" }], gecisler: [{ sonra_i: 0, tur: "soluk" }], baslik: "Yeni ürün tanıtımı",
    muzik_onerisi: { ruh_hali: "samimi", tempo: "orta" },
  }, g);
  assert.ok(t);
  const p = AI.uygula(C.yeniProje("9:16"), { ok: true, kurgu: t, kredi: { dusen: 10, bakiye: 0 } }, { kip: "kurgu", ozet: oz.klipler });
  assert.equal(p.hata, undefined);
  assert.equal(C.dogrula(p.proje), null);
  assert.ok(p.proje.klipler.length >= 3);
  assert.ok(p.proje.klipler.every(k => k.ai && k.ai.id));
  assert.equal(p.proje.metinler[0].metin, "Yeni ürün");
});

test("sözleşme: revize gövdesi sunucudan geçer, kilitli öğeler iki tarafta da korunur", { skip: atla }, () => {
  const { A } = SV;
  const p = PROJE();
  const c = AI.kurguCikar(p, OZET);
  const rg = AI.revizeGovde(1, "Merhaba yazısını kısalt", { hedef_sn: 15 }, OZET, c.kurgu);
  assert.equal(rg.ok, true);
  const g = A.editorRevizeGirdi(kopya(rg.govde));
  assert.equal(A.editorRevizeTahmin(g), rg.tahmin);
  assert.deepEqual(g.kurgu.klipler.map(k => [k.id, k.kilit]), [["k1", false], ["k2", true], ["e1", true]]);
  const t = A.editorRevizeTemizle({
    klipler: [
      { id: "k1", kaynak: "varlik:11", araliklar: [[1, 3]] },
      { id: "k2", kaynak: "varlik:12", araliklar: [[0, 8]] }, // kilitli: sunucu eski hâline döndürür
      { id: "e1", kaynak: "varlik:13", araliklar: [[0, 5]] },
    ],
    metinler: [{ id: "m1", t_bas: 0, t_bit: 1, metin: "Merhaba" }, { id: "m2", t_bas: 0, t_bit: 1, metin: "Kilitli yazı" }],
    gecisler: [{ id: "g1", sonra_i: 0, tur: "kaydir" }], baslik: "", muzik_onerisi: { ruh_hali: "sakin", tempo: "orta" },
  }, g);
  assert.ok(t && t.kurgu);
  const r = AI.uygula(p, { ok: true, kurgu: t.kurgu, uyari: t.uyari, kredi: { dusen: 5, bakiye: 1 } }, { kip: "revize", ozet: OZET });
  assert.equal(r.hata, undefined);
  assert.equal(C.dogrula(r.proje), null);
  assert.deepEqual(r.proje.klipler.find(k => k.ai && k.ai.id === "k2"), p.klipler[1]);
  assert.deepEqual(r.proje.metinler.find(x => x.ai && x.ai.id === "m2"), p.metinler[1]);
  const k1 = r.proje.klipler.find(k => k.ai && k.ai.id === "k1");
  assert.deepEqual([k1.bas, k1.bit], [1, 3]);
  assert.equal(r.proje.metinler.find(x => x.ai && x.ai.id === "m1").sure, 1);
  assert.ok(r.proje.klipler.some(k => k.kaynak === "varlik:13" && k.bas === 0 && k.bit === 3));
});

// ───────────────────────── yalnız yeni dosyalar ─────────────────────────

test("kapsam: bu dal mevcut hiçbir dosyayı değiştirmez (yalnız 3 yeni dosya)", () => {
  let dal = "";
  try {
    dal = execFileSync("git", ["-C", DEPO, "rev-parse", "--abbrev-ref", "HEAD"], { encoding: "utf8" }).trim();
    execFileSync("git", ["-C", DEPO, "rev-parse", "--verify", "-q", "origin/smc-editor-e1a-istemci"], { stdio: "ignore" });
  } catch { return; }
  if (dal !== "smc-editor-ai-cekirdek") return;
  const izinli = new Set(["sites/app.socialmediacorner.co/assets/editor-sinyal.js", "sites/app.socialmediacorner.co/assets/editor-ai.js", "form-worker/src/smc-editor-ai-cekirdek.test.mjs"]);
  const yollar = ["."];
  const degisen = execFileSync("git", ["-C", DEPO, "diff", "--name-only", "origin/smc-editor-e1a-istemci", "--", ...yollar], { encoding: "utf8" }).split("\n").filter(Boolean);
  const yeni = execFileSync("git", ["-C", DEPO, "ls-files", "--others", "--exclude-standard", "--", ...yollar], { encoding: "utf8" }).split("\n").filter(Boolean);
  const durum = execFileSync("git", ["-C", DEPO, "diff", "--name-status", "origin/smc-editor-e1a-istemci", "--", ...yollar], { encoding: "utf8" }).split("\n").filter(Boolean);
  assert.deepEqual([...degisen, ...yeni].filter(f => !izinli.has(f)), []);
  assert.ok(durum.every(s => s.startsWith("A")), durum.join(" | "));
});

// 25.12 ai_bos düzeltmesi (editor-ai.js f2, inceleme f3): sunucu nedeni doğru iletiyi seçer; sunucu başarılıyken yerel uygulama hatası "iade" demez
test("ai f2: ai_bos { neden: degismedi | suzgec } ayrı TR+EN ileti; bilinmeyen neden genel ai_bos iletisi; uygulanamadi iade demez", () => {
  const genelTr = AI.hataMetin({ error: "ai_bos", _s: 502 }, "tr"), genelEn = AI.hataMetin({ error: "ai_bos", _s: 502 }, "en");
  assert.equal(genelTr, AI.M.tr.ai_bos);
  for (const [neden, anahtar] of [["degismedi", "ai_degismedi"], ["suzgec", "ai_suzgec"]]) {
    const tr = AI.hataMetin({ error: "ai_bos", neden, _s: 502 }, "tr"), en = AI.hataMetin({ error: "ai_bos", neden, _s: 502 }, "en");
    assert.equal(tr, AI.M.tr[anahtar]);
    assert.equal(en, AI.M.en[anahtar]);
    assert.notEqual(tr, genelTr);
    assert.notEqual(en, genelEn);
    assert.match(tr, /kredin iade edildi/); // sunucu bu yolda krediyi iade eder (hak metni aynı)
    assert.match(en, /credits were refunded/);
  }
  for (const neden of ["aralik_gecersiz", "klip_kalmadi", "__proto__", 5]) assert.equal(AI.hataMetin({ error: "ai_bos", neden }, "tr"), genelTr, String(neden));
  const ut = AI.hataMetin({ error: "uygulanamadi", yerel: true }, "tr"), ue = AI.hataMetin({ error: "uygulanamadi", yerel: true }, "en");
  assert.equal(ut, AI.M.tr.uygulanamadi);
  assert.equal(ue, AI.M.en.uygulanamadi);
  assert.doesNotMatch(ut, /iade/);
  assert.doesNotMatch(ue, /refund/);
  for (const k of ["ai_degismedi", "ai_suzgec", "uygulanamadi", "ai_bos_revize"]) { assert.ok(AI.M.tr[k] && AI.M.en[k], k); assert.notEqual(AI.M.tr[k], AI.M.en[k], k); }
  // f3 inceleme: düzeltmede (kip revize) genel ai_bos "isteğini" der; nedenli ileti kipten bağımsız; uygulanamadi kredinin düştüğünü söyler
  assert.equal(AI.hataMetin({ error: "ai_bos" }, "tr", "revize"), AI.M.tr.ai_bos_revize);
  assert.match(AI.M.tr.ai_bos_revize, /İsteğini değiştir/);
  assert.match(AI.M.en.ai_bos_revize, /Change your request/);
  assert.equal(AI.hataMetin({ error: "ai_bos" }, "tr", "kurgu"), genelTr);
  assert.equal(AI.hataMetin({ error: "ai_bos", neden: "degismedi" }, "en", "revize"), AI.M.en.ai_degismedi);
  assert.match(AI.M.tr.uygulanamadi, /kredinden düşüldü/);
  assert.match(AI.M.en.uygulanamadi, /used credits/);
  assert.match(AI.M.tr.ai_degismedi, /^İsteğine göre AI/);
  assert.match(AI.M.tr.ai_suzgec, /rakamı ya da ifadeyi/);
  // uygula: kurgu nesnesi yok / klip kalmadı → yerel uygulanamadi
  assert.deepEqual(AI.uygula(C.yeniProje("9:16"), { kurgu: 5 }, { kip: "kurgu", ozet: OZET }).hata, { error: "uygulanamadi", yerel: true });
});
