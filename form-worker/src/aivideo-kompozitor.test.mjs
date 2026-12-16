// node --test src/aivideo-kompozitor.test.mjs — F10 U3: paket yapi + kompozitör (aivideo-kompozitor.js) + tohum + benzerlik.
//   - 11 paketin yapi alanı geçerli, dondurulmuş, birbirinden farklı (baskın hareket dili ayrı); tercih korunur.
//   - Aynı film + tarz, farklı 3 tohum → farklı imza; aynı tohum → birebir aynı film; çıktı temizleyicinin sabit noktası,
//     istemci = worker, kalite kapısı temiz, bpm paket aralığında, geçişler paketin izinli setinde, içerik (metin/tür) aynı.
//   - Benzerlik: son imzalarla %80'i aşan sonuç tohum+1 ile yeniden denenir (en çok 5).
//   - Eski proje (tohum/yonetim/imza/hareket yok) temizleyiciden aynen çıkar; tarz bpm sınırı yalnız tohumlu filmde.
//   - F10 vektörleri (aivideo-vektor-f10.json) istemci ve worker'da birebir; sabitler ve hareket/yonetim temizleyicileri eş.
//   - Saflık: kompozitör tohumlu çağrıda Math.random / Date.now kullanmaz.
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
const req = createRequire(import.meta.url);
const KOK = "../../sites/app.socialmediacorner.co/assets/";
const S = req(KOK + "aivideo-sema.js");
const K = req(KOK + "aivideo-paket/kayit.js");
const ADLAR = ["neon", "editoryal", "brutal", "sinematik", "minimal", "pop", "retro", "organik", "kinetik", "veri", "kurumsal"];
const PK = Object.fromEntries(ADLAR.map(ad => [ad, req(KOK + "aivideo-paket/" + ad + ".js")]));
for (const ad of ADLAR) K.kaydet(PK[ad]);
const C = req(KOK + "aivideo-kompozitor.js");
const KAYNAK = readFileSync(new URL(KOK + "aivideo-kompozitor.js", import.meta.url), "utf8");
const VEKTOR = JSON.parse(readFileSync(new URL("./aivideo-vektor-f10.json", import.meta.url), "utf8"));

const film = (tarz, sablon = 0, dil = "tr") => {
  const r = S.sablonUret(S.SABLONLAR[sablon].id, {}, { dil, sure: 30, tarz });
  assert.ok(r.ok, tarz);
  return r.film;
};
const hedef = f => ({ dil: f.dil, palet: f.palet, tarz: f.tarz, kaynakli: true, ...(Array.isArray(f.renkler) ? { renkler: f.renkler } : {}) });
const enCok = o => Object.entries(o).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0][0];

/* ---------- paket yapi ---------- */
test("11 paket: yapi isteğe bağlı alan geçerli, dondurulmuş, adlar kütüphanede; tercih korunur; dosya ≤12 KB", () => {
  for (const ad of ADLAR) {
    const p = PK[ad], y = p.yapi;
    assert.ok(p.tercih && typeof p.tercih === "object", ad + " tercih");
    assert.ok(y && Object.isFrozen(y), ad + " yapi donmuş");
    const n = readFileSync(new URL(KOK + "aivideo-paket/" + ad + ".js", import.meta.url)).length;
    assert.ok(n <= 12 * 1024, `${ad} ${n} B`);
    assert.ok(Number.isInteger(y.sahne.min) && Number.isInteger(y.sahne.max) && y.sahne.min >= 3 && y.sahne.min <= y.sahne.max && y.sahne.max <= 12, ad + " sahne");
    for (const k of Object.keys(y.tur)) assert.ok(S.TUR.includes(k) && y.tur[k] >= 0, ad + " tur " + k);
    assert.deepEqual([...y.bpm], [...S.TARZ_BPM[ad]], ad + " bpm = TARZ_BPM");
    assert.ok(y.doruk[0] >= 0.3 && y.doruk[1] <= 0.6 && y.doruk[0] < y.doruk[1], ad + " doruk");
    assert.ok(y.ritim[0] >= 0.45 && y.ritim[1] <= 0.85 && y.ritim[0] <= y.ritim[1], ad + " ritim");
    for (const x of y.acilis) assert.ok(["soru", "rakam", "sert"].includes(x), ad + " acilis " + x);
    for (const x of y.kapanis) assert.ok(["cta", "hap", "sessiz"].includes(x), ad + " kapanis " + x);
    for (const [alan, liste] of [["giris", S.H_GIRIS], ["cikis", S.H_CIKIS], ["egri", S.H_EGRI], ["kamera", S.H_KAMERA]]) {
      const a = y[alan];
      assert.ok(a && Object.keys(a).length >= 2, ad + " " + alan);
      for (const [k, v] of Object.entries(a)) assert.ok(liste.includes(k) && v > 0, `${ad} ${alan}.${k}`);
    }
    /* kompozitörün okuduğu biçim de dolu */
    const Y = C.yapiAl(p);
    assert.ok(Y && Y.giris.length && Y.cikis.length && Y.egri.length && Y.kamera_stil.length && Y.acilis.length && Y.kapanis.length, ad + " yapiAl");
  }
});

test("11 tarz → 11 farklı yapı; baskın giriş/çıkış/eğri/kamera dörtlüsü ≥10 farklı, baskın giriş ≥7 farklı", () => {
  const js = ADLAR.map(ad => JSON.stringify(PK[ad].yapi));
  assert.equal(new Set(js).size, 11);
  const dortlu = ADLAR.map(ad => { const y = PK[ad].yapi; return [enCok(y.giris), enCok(y.cikis), enCok(y.egri), enCok(y.kamera)].join(" "); });
  assert.ok(new Set(dortlu).size >= 10, dortlu.join("\n"));
  assert.ok(new Set(ADLAR.map(ad => enCok(PK[ad].yapi.giris))).size >= 7);
  assert.ok(new Set(ADLAR.map(ad => enCok(PK[ad].yapi.kamera))).size >= 6);
});

/* ---------- imza ve belirlenimcilik ---------- */
test("aynı film + tarz: farklı 3 tohum → farklı 3 imza (11 tarz × 6 şablon); aynı tohum → birebir aynı film", () => {
  for (const ad of ADLAR) {
    for (let sb = 0; sb < S.SABLONLAR.length; sb++) {
      const f = film(ad, sb);
      const im = [11, 22, 33].map(t => C.uret(f, { tohum: t }).imza);
      for (const x of im) assert.ok(S.IMZA_RE.test(x), `${ad}/${sb} imza ${x}`);
      assert.equal(new Set(im).size, 3, `${ad}/${sb}: ${im.join(" ; ")}`);
    }
    const f = film(ad, 1);
    const a = C.uret(f, { tohum: 4242 }), b = C.uret(structuredClone(f), { tohum: 4242 });
    assert.deepEqual(a.film, b.film, ad);
    assert.equal(a.imza, b.imza);
    assert.equal(a.film.tohum, 4242);
    assert.equal(a.film.imza, a.imza);
  }
});

test("çıktı: sabit nokta, istemci = worker, kapı temiz, bpm aralıkta, geçiş izinli, içerik değişmez, hareket temiz", () => {
  for (const ad of ADLAR) {
    const izin = ["cut", ...(PK[ad].tercih.gecis || [])];
    for (const sb of [0, 2, 4]) {
      const f = film(ad, sb);
      for (const t of [1, 99, 0xfffffffe]) {
        const o = C.uret(f, { tohum: t }).film, n = o.sahneler.length, et = `${ad}/${sb}/${t}`;
        const r = S.aivideoTemizle(structuredClone(o), hedef(o));
        assert.ok(r.ok, et);
        assert.deepEqual(r.film, o, et + " sabit nokta");
        assert.deepEqual(W.aivideoTemizle(structuredClone(o), hedef(o)).film, o, et + " worker");
        assert.deepEqual(S.kaliteKapisi(o).ihlaller, [], et + " kapı");
        assert.ok(o.bpm >= PK[ad].yapi.bpm[0] && o.bpm <= PK[ad].yapi.bpm[1], et + " bpm " + o.bpm);
        assert.equal(o.tohum, t >>> 0);
        let flash = 0;
        o.sahneler.forEach((s, i) => {
          if (i > 0) assert.ok(izin.includes(s.gecis), `${et} geçiş ${i} ${s.gecis}`);
          if (i > 0 && s.gecis === "flash") flash++;
          assert.ok(s.hareket, `${et} hareket ${i}`);
          assert.deepEqual(S.hareketTemizle(s.hareket), s.hareket);
          assert.deepEqual(W.hareketTemizle(s.hareket), s.hareket);
        });
        assert.ok(flash <= S.AV.FLASH, et + " flash");
        assert.equal(n, f.sahneler.length);
        assert.deepEqual(o.sahneler.map(s => [s.tur, s.satirlar, s.kartlar, s.grafik]), f.sahneler.map(s => [s.tur, s.satirlar, s.kartlar, s.grafik]), et + " içerik");
        assert.equal(o.baslik, f.baslik);
        assert.equal(o.sahneler.filter(s => s.bolum === "peak").length, 1, et + " tek doruk");
        assert.ok(Math.abs(S.filmSuresi(o) - S.filmSuresi(f)) <= 3, `${et} süre ${S.filmSuresi(f)} → ${S.filmSuresi(o)}`);
      }
    }
  }
});

test("yonetim: tempo paketin üçte birine eşlenir; açılış/kapanış imzaya ve ilk/son sahneye geçer; ton geçerli", () => {
  for (const ad of ADLAR) {
    const f = film(ad, 1), b = PK[ad].yapi.bpm;
    for (const tempo of ["sakin", "orta", "hizli"]) {
      for (const t of [3, 7]) {
        const r = C.uret(f, { tohum: t, yonetim: { tempo } });
        assert.ok(r.film.bpm >= b[0] && r.film.bpm <= b[1], `${ad} ${tempo} ${r.film.bpm}`);
        assert.equal(C.kova(r.film.bpm, b), tempo, `${ad} ${tempo} bpm ${r.film.bpm}`);
        assert.equal(r.imza.split("|")[3], tempo);
        assert.deepEqual(r.film.yonetim, { tempo });
      }
    }
    const r = C.uret(f, { tohum: 5, yonetim: { acilis: "soru", kapanis: "sessiz", ton: "ciddi", vurgu: ["rakam"] } });
    const p = r.imza.split("|");
    assert.equal(p[4], "soru"); assert.equal(p[5], "sessiz");
    assert.equal(r.film.sahneler[0].hareket.giris, "harf_harf", ad);
    assert.equal(r.film.sahneler.at(-1).hareket.giris, "solma", ad);
    assert.deepEqual(r.film.yonetim, { ton: "ciddi", vurgu: ["rakam"], acilis: "soru", kapanis: "sessiz" });
  }
  /* geçersiz yonetim yok sayılır; film.yonetim de kaynak olabilir */
  const f = film("neon");
  assert.ok(!("yonetim" in C.uret(f, { tohum: 1, yonetim: { tempo: "uc", acilis: "x" } }).film));
  assert.equal(C.uret({ ...f, yonetim: { tempo: "hizli" } }, { tohum: 1 }).imza.split("|")[3], "hizli");
});

test("benzerlik: kendisiyle 1, farklıyla <1; geçmişte aynı imza varsa tohum+1… denenir (en çok 5)", () => {
  const a = C.uret(film("minimal"), { tohum: 10 }).imza;
  assert.equal(C.benzerlik(a, a), 1);
  assert.equal(C.benzerlik(a, "x"), 0);
  assert.equal(C.benzerlik("", ""), 0);
  for (const ad of ADLAR) {
    const f = film(ad, 0), t = 500;
    const ilk = C.uret(f, { tohum: t });
    assert.equal(ilk.deneme, 1);
    const r = C.uret(f, { tohum: t, gecmis: [ilk.imza, "çöp", 5] });
    assert.ok(r.deneme >= 2 && r.deneme <= C.DENEME, ad + " deneme " + r.deneme);
    assert.equal(r.tohum, t + r.deneme - 1);
    assert.equal(r.film.tohum, r.tohum);
    assert.notEqual(r.imza, ilk.imza);
    assert.equal(r.benzerlik, C.benzerlik(r.imza, ilk.imza));
    /* adaylar t..t+4: eşiğin altındaki ilk aday seçilir; hiçbiri değilse en az benzeyen */
    const b = [0, 1, 2, 3, 4].map(d => C.benzerlik(C.uret(f, { tohum: t + d }).imza, ilk.imza));
    const ilkIyi = b.findIndex(x => x <= C.ESIK);
    if (ilkIyi >= 0) assert.equal(r.deneme, ilkIyi + 1, ad);
    else assert.equal(r.benzerlik, Math.min(...b), ad);
  }
  /* tohum taşması: 0xffffffff + 1 → 0 */
  const f = film("pop"), u = C.uret(f, { tohum: 0xffffffff });
  const v = C.uret(f, { tohum: 0xffffffff, gecmis: [u.imza] });
  assert.ok(v.tohum >= 0 && v.tohum < 5, String(v.tohum));
});

test("yapi'siz paket: yalnız tohum (+yonetim), hareket yok, imza null; boş film olduğu gibi", () => {
  const f = film("minimal");
  const r = C.uret(f, { tohum: 77, paket: { ad: "x" } });
  assert.equal(r.imza, null);
  assert.equal(r.film.tohum, 77);
  assert.ok(r.film.sahneler.every(s => !("hareket" in s)));
  assert.equal(r.film.bpm, f.bpm);
  const { tohum, ...geri } = r.film;
  assert.deepEqual(geri, f);
  const bos = { sahneler: [] };
  assert.equal(C.uret(bos, { tohum: 1 }).film, bos);
  assert.equal(C.uret(null).film, null);
});

test("yeniTohum 32 bit; geçmiş: en çok 5, en yeni başta, tekrar yok, çöp süzülür; yeniFilm geçmişe yazar, hatada film aynen", () => {
  for (let i = 0; i < 20; i++) { const t = C.yeniTohum(); assert.ok(Number.isInteger(t) && t >= 0 && t <= 0xffffffff); }
  const kutu = {};
  const w = { localStorage: { getItem: k => (k in kutu ? kutu[k] : null), setItem: (k, v) => { kutu[k] = String(v); } } };
  assert.deepEqual(C.gecmisOku(w), []);
  const imzalar = [1, 2, 3, 4, 5, 6, 7].map(t => C.uret(film("veri", 0), { tohum: t }).imza);
  for (const x of imzalar) C.gecmisYaz(w, x);
  C.gecmisYaz(w, imzalar[6]);
  C.gecmisYaz(w, "çöp");
  assert.deepEqual(C.gecmisOku(w), imzalar.slice(2).reverse());
  kutu[C.ANAHTAR] = "{bozuk";
  assert.deepEqual(C.gecmisOku(w), []);
  kutu[C.ANAHTAR] = JSON.stringify([1, "x", imzalar[0]]);
  assert.deepEqual(C.gecmisOku(w), [imzalar[0]]);
  /* Studyo.depo öncelikli */
  const dp = {};
  const w2 = { Studyo: { depo: (k, v) => (v === undefined ? dp[k] || null : (dp[k] = v)) }, localStorage: w.localStorage };
  const yf = C.yeniFilm(film("retro"), w2);
  assert.ok(Number.isInteger(yf.tohum) && S.IMZA_RE.test(yf.imza));
  assert.deepEqual(JSON.parse(dp[C.ANAHTAR]), [yf.imza]);
  /* kota hatası sessiz */
  const w3 = { localStorage: { getItem() { throw new Error("yok"); }, setItem() { throw new Error("kota"); } } };
  assert.ok(C.yeniFilm(film("pop"), w3).imza);
  /* bozuk girdi: aynen döner */
  const bozuk = { sahneler: [{ tur: "kinetic" }], get tarz() { throw new Error("x"); } };
  assert.equal(C.yeniFilm(bozuk, w), bozuk);
});

test("saflık: kaynakta Math.random / Date.now / DOM / ağ yok; tohumlu üretimde Math.random ve Date.now hiç çağrılmaz", () => {
  for (const yasak of [/Math\.random\s*\(/, /Date\.now\s*\(/, /new Date\b/, /\bdocument\./, /\bfetch\s*\(/, /XMLHttpRequest/]) assert.ok(!yasak.test(KAYNAK), String(yasak));
  for (const ad of ADLAR) assert.ok(!/Math\.random|Date\.now/.test(readFileSync(new URL(KOK + "aivideo-paket/" + ad + ".js", import.meta.url), "utf8")), ad);
  const mr = Math.random, dn = Date.now;
  let n = 0;
  Math.random = () => { n++; return mr(); };
  Date.now = () => { n++; return dn(); };
  try {
    for (const ad of ADLAR) C.uret(film(ad, 3), { tohum: 9, yonetim: { tempo: "orta", ton: "enerjik" }, gecmis: [] });
  } finally { Math.random = mr; Date.now = dn; }
  assert.equal(n, 0);
});

/* ---------- eski proje: geriye uyum ---------- */
test("eski proje (tohum/yonetim/imza/hareket yok): temizleyiciden aynen çıkar, yeni anahtar eklenmez, bpm 88–140", () => {
  for (const ad of ADLAR) {
    for (let sb = 0; sb < S.SABLONLAR.length; sb++) {
      const f = film(ad, sb);
      for (const k of ["tohum", "yonetim", "imza"]) assert.ok(!(k in f), ad + " " + k);
      assert.ok(f.sahneler.every(s => !("hareket" in s)));
      const a = S.aivideoTemizle(structuredClone(f), hedef(f)).film, b = W.aivideoTemizle(structuredClone(f), hedef(f)).film;
      assert.deepEqual(a, f, ad + "/" + sb);
      assert.deepEqual(b, f, ad + "/" + sb + " worker");
      assert.ok(f.bpm >= 88 && f.bpm <= 140);
    }
  }
  /* tohumsuz filmde tarz bpm aralığı uygulanmaz (brutal 150 → 140), tohumluda uygulanır */
  const f = { ...film("brutal"), bpm: 150 };
  assert.equal(S.aivideoTemizle(structuredClone(f), hedef(f)).film.bpm, 140);
  assert.equal(S.aivideoTemizle({ ...structuredClone(f), tohum: 1 }, hedef(f)).film.bpm, 150);
});

/* ---------- istemci = worker ---------- */
test("F10 vektörleri: istemci = worker = beklenen", () => {
  assert.ok(VEKTOR.length >= 15);
  for (const v of VEKTOR) {
    const a = S.aivideoTemizle(structuredClone(v.raw), v.hedef), b = W.aivideoTemizle(structuredClone(v.raw), v.hedef);
    assert.deepEqual(a, v.beklenen, v.ad);
    assert.deepEqual(b, v.beklenen, v.ad + " worker");
  }
});

test("sabitler ve hareket/yonetim temizleyicileri istemci = worker (rastgele girdi, tohumlu)", () => {
  for (const k of ["H_GIRIS", "H_CIKIS", "H_EGRI", "H_KAMERA", "YONETIM", "TARZ_BPM", "BPM_SINIR"]) assert.deepEqual(JSON.parse(JSON.stringify(S[k])), JSON.parse(JSON.stringify(W[k])), k);
  assert.equal(S.IMZA_RE.source, W.IMZA_RE.source);
  for (const t of [...ADLAR, "oto", "yok", undefined]) assert.deepEqual(S.bpmSinir(t), W.bpmSinir(t), String(t));
  const r = C.mulberry32(20261215);
  const sec = a => a[Math.floor(r() * a.length)];
  const deger = () => sec([undefined, null, "", 0, 1, 0.3, 0.6, 0.9, -1, "0.5", NaN, [], {}, "solma", "geri", "nefes", "yaklas", "dagilma", "sakin", "hizli",
    "ciddi", "ilham", "rakam", "cta", "soru", "sert", "hap", "sessiz", "oto", "toString", "__proto__", ["rakam", "rakam", "cta", "x"], ["urun"]]);
  for (let i = 0; i < 3000; i++) {
    const o = {};
    for (const k of ["giris", "cikis", "egri", "kamera_stil", "ritim", "tempo", "ton", "vurgu", "acilis", "kapanis", "fazla"]) if (r() < 0.6) o[k] = deger();
    const x = r() < 0.1 ? deger() : o;
    assert.deepEqual(S.hareketTemizle(structuredClone(x)), W.hareketTemizle(structuredClone(x)), JSON.stringify(x));
    assert.deepEqual(S.yonetimTemizle(structuredClone(x)), W.yonetimTemizle(structuredClone(x)), JSON.stringify(x));
  }
});

test("U7 iskelet: sunucunun açılış/kapanışı imzaya geçer; yonetim önce gelir; geçersiz iskelet yok sayılır; yokken çıktı aynı", () => {
  const AC = ["soru", "rakam", "sert"], KP = ["cta", "hap", "sessiz"];
  for (const ad of ADLAR) {
    const f = film(ad, 1);
    for (const t of [1, 7, 99]) {
      const yok = C.uret(f, { tohum: t });
      assert.deepEqual(C.uret(f, { tohum: t, iskelet: undefined }), yok, ad + " iskelet undefined");
      assert.deepEqual(C.uret(f, { tohum: t, iskelet: null }), yok, ad + " iskelet null");
      assert.deepEqual(C.uret(f, { tohum: t, iskelet: { acilis: "x", kapanis: 3 } }), yok, ad + " geçersiz iskelet");
      for (const acilis of AC) for (const kapanis of KP) {
        const r = C.uret(f, { tohum: t, iskelet: { acilis, kapanis } }), p = r.imza.split("|");
        assert.equal(p[4], acilis, `${ad} ${t} açılış`); assert.equal(p[5], kapanis, `${ad} ${t} kapanış`);
        assert.ok(!("yonetim" in r.film), ad + " iskelet yonetim yazmaz");
      }
      const y = C.uret(f, { tohum: t, yonetim: { acilis: "rakam", kapanis: "hap" }, iskelet: { acilis: "soru", kapanis: "sessiz" } }).imza.split("|");
      assert.equal(y[4], "rakam"); assert.equal(y[5], "hap");
    }
  }
});

test("U7 süre: hedef 15/30 sn verilince tohumlu film ±%10 içinde kalır (11 tarz × 3 şablon × bpm × tempo × 8 tohum)", () => {
  for (const sure of [15, 30]) for (const ad of ADLAR) for (const sb of [0, 1, 2]) {
    const r0 = S.sablonUret(S.SABLONLAR[sb].id, {}, { dil: "tr", sure, tarz: ad });
    assert.ok(r0.ok);
    /* modele benzer: bpm tarz aralığının üstünde, vuruşlar süreyi tutacak kadar (kompozitör bpm'i aralığa geri çeker) */
    const b = PK[ad].yapi.bpm, ust = Math.round(b[1]) + 24, f1 = JSON.parse(JSON.stringify(r0.film));
    f1.sahneler.forEach(s => { s.vurus = Math.max(1, Math.min(32, Math.round(s.vurus * ust / f1.bpm))); });
    f1.bpm = ust;
    for (const f of [r0.film, f1]) for (const yonetim of [undefined, { tempo: "sakin" }, { tempo: "hizli" }]) for (let t = 1; t <= 8; t++) {
      const sn = S.filmSuresi(C.uret(f, { tohum: t * 131, sure, ...(yonetim ? { yonetim } : {}) }).film);
      assert.ok(Math.abs(sn - sure) <= 0.1 * sure + 1e-6, `${ad} şablon ${sb} bpm ${f.bpm} ${JSON.stringify(yonetim)} tohum ${t} hedef ${sure} → ${sn}`);
    }
  }
});

test("U7b koru: bpm, vuruş, bölüm (doruk yeri) ve geçiş girdideki gibi kalır; hareket ve imza yeni paketten; aynı tohum aynı çıktı; koru yoksa çıktı aynı", () => {
  const kopya = x => JSON.parse(JSON.stringify(x));
  let n = 0;
  for (const ad of ADLAR) for (const sb of [0, 3, 5]) for (const t of [1, 4242, 3000000001]) {
    const a = C.uret(film(ad, sb), { tohum: t, iskelet: { acilis: "rakam", kapanis: "hap" } }).film;
    const yeni = ADLAR[(ADLAR.indexOf(ad) + 1 + sb) % ADLAR.length], g = { ...kopya(a), tarz: yeni };
    assert.deepEqual(C.uret(kopya(g), { tohum: t, koru: false }), C.uret(kopya(g), { tohum: t }), "koru:false = yok");
    const r = C.uret(kopya(g), { tohum: t, iskelet: { acilis: "rakam", kapanis: "hap" }, koru: true });
    assert.deepEqual(C.uret(kopya(g), { tohum: t, iskelet: { acilis: "rakam", kapanis: "hap" }, koru: true }), r, "aynı tohum aynı");
    const m = `${ad}→${yeni} ş${sb} t${t}`;
    /* girdi = yeni tarzın şemasından geçmiş film (bpm yeni tarzın sınırına kıstırılır; kompozitör bunun üstüne bir şey değiştirmez) */
    const gt = S.aivideoTemizle(kopya(g), hedef(g)); assert.ok(gt.ok, m);
    assert.equal(r.film.bpm, gt.film.bpm, m + " bpm");
    assert.deepEqual(r.film.sahneler.map(s => [s.vurus, s.gecis, s.bolum, s.metin]), gt.film.sahneler.map(s => [s.vurus, s.gecis, s.bolum, s.metin]), m);
    assert.deepEqual(r.film.sahneler.map(s => [s.gecis, s.bolum, s.metin]), a.sahneler.map(s => [s.gecis, s.bolum, s.metin]), m + " geçiş/doruk/metin");
    assert.match(r.imza, /\|rakam\|hap$/, m + " iskelet");
    assert.deepEqual(r.imza.split("|").slice(0, 2), C.uret(film(ad, sb), { tohum: t, iskelet: { acilis: "rakam", kapanis: "hap" } }).imza.split("|").slice(0, 2), m + " tür/geçiş imzası aynı");
    const Y = C.yapiAl(K.al(yeni)), pi = r.film.sahneler.findIndex(s => s.bolum === "peak");
    if (pi > 0 && r.film.sahneler[pi].hareket) { assert.equal(r.film.sahneler[pi].hareket.ritim, Y.ritim[0], m + " doruk ritmi"); n++; }
  }
  assert.ok(n >= 50, "doruklu film: " + n);
});

/* ---------- F11: özel sahne imzası (7. alan), doruk/hareket dışı ---------- */
test("F11 IMZA_RE: 6 alanlı eski imza ve 7 alanlı (teknikler) imza geçerli; bozuk 7. alan reddedilir", () => {
  const alti = "kodkc|cfpcc|kom-s|orta|soru|cta";
  for (const x of [alti, alti + "|-", alti + "|par", alti + "|pa,ty", alti + "|pa,ty,glw", "kokc|cccc|k-mk|hizli|rakam|hap|ab"]) assert.ok(S.IMZA_RE.test(x), x);
  for (const x of [alti + "|", alti + "|p", alti + "|PAR", alti + "|pa,ty,gl,zz", alti + "|pa,,ty", alti + "|pa|ty", alti + "|abcd", alti + "|pa,"]) assert.ok(!S.IMZA_RE.test(x), x);
});

test("F11 benzerlik: 6 alanlı formül değişmez; 7. alan eşitlikle /7 sayılır, yoksa '-'", () => {
  const f10 = (a, b) => {
    const A = a.split("|"), B = b.split("|");
    let dizi = 0, kume = 0;
    for (let k = 0; k < 3; k++) {
      const x = A[k], y = B[k], n = Math.max(x.length, y.length);
      let es = 0;
      for (let i = 0; i < n; i++) if (x[i] === y[i]) es++;
      dizi += n ? es / n : 1;
      const X = new Set(x), Y = new Set(y), bir = new Set([...X, ...Y]);
      kume += [...X].filter(c => Y.has(c)).length / bir.size;
    }
    for (let k = 3; k < 6; k++) kume += A[k] === B[k] ? 1 : 0;
    return { dizi, kume };
  };
  const a = "kdkgc|cfpoc|kom-s|orta|soru|cta", b = "kkdgc|ccpoc|k-oms|hizli|soru|hap";
  const { dizi, kume } = f10(a, b);
  assert.equal(C.benzerlik(a, b), (dizi / 3 + kume / 6) / 2);
  assert.equal(C.benzerlik(a + "|-", b), (dizi / 3 + (kume + 1) / 7) / 2, "7. alan yok = '-'");
  assert.equal(C.benzerlik(a + "|pa", b + "|pa"), (dizi / 3 + (kume + 1) / 7) / 2);
  assert.equal(C.benzerlik(a + "|pa", b + "|ty"), (dizi / 3 + kume / 7) / 2);
  assert.equal(C.benzerlik(a + "|pa", a + "|pa"), 1);
  assert.ok(C.benzerlik(a + "|pa", a + "|ty") < 1);
  assert.equal(C.benzerlik(a + "|pa|x", a), 0, "8 alan geçersiz");
});

test("F11 uret: özel sahne 'o' harfi, 7. alan teknikleri, hareket yok, doruk adayı değil; sabit nokta; özelsiz film imzası 6 alanlı", () => {
  for (const ad of ["neon", "minimal", "kinetik", "veri"]) {
    const f = structuredClone(film(ad, 0));
    assert.equal(C.uret(f, { tohum: 7 }).imza.split("|").length, 6, ad + " özelsiz");
    const oi = f.sahneler.findIndex((s, i) => i > 0 && s.bolum !== "peak" && s.tur !== "kapanis");
    assert.ok(oi > 0);
    f.sahneler[oi] = { ...f.sahneler[oi], tur: "ozel", ozel: { teknik: "par", yedek_tur: f.sahneler[oi].tur, kod_id: "k1" } };
    const oj = f.sahneler.findIndex((s, i) => i > oi && s.bolum !== "peak" && s.tur !== "kapanis");
    if (oj > 0) f.sahneler[oj] = { ...f.sahneler[oj], tur: "ozel", ozel: { teknik: "ty", yedek_tur: f.sahneler[oj].tur } };
    const ozelSay = f.sahneler.filter(s => s.tur === "ozel").length;
    for (let t = 1; t <= 12; t++) {
      const r = C.uret(structuredClone(f), { tohum: t * 977 });
      assert.ok(r && r.film, ad + "/" + t);
      const A = r.imza.split("|");
      assert.ok(S.IMZA_RE.test(r.imza), r.imza);
      assert.equal(A.length, 7, r.imza);
      assert.equal(A[6], ozelSay === 2 ? "par,ty" : "par");
      const ss = r.film.sahneler;
      ss.forEach((s, i) => {
        if (s.tur !== "ozel") return;
        assert.equal(A[0][i], "o");
        assert.equal(A[2][i], "-", "özel sahneye hareket harfi yok");
        assert.ok(!("hareket" in s));
        assert.notEqual(s.bolum, "peak", `${ad}/${t}: özel sahne doruk olmamalı`);
      });
      assert.equal(ss.filter(s => s.tur === "ozel").length, ozelSay);
      assert.deepEqual(S.aivideoTemizle(structuredClone(r.film), hedef(r.film)).film, r.film, "sabit nokta");
    }
    const a = C.uret(structuredClone(f), { tohum: 31 }), b = C.uret(structuredClone(f), { tohum: 31 });
    assert.deepEqual(a.film, b.film, "aynı tohum aynı film");
  }
});

/* ---------- F11b: imza 8. alanı (g:kart), kart temizleyicide, benzer seçeneği ---------- */
const V11 = JSON.parse(readFileSync(new URL("./aivideo-vektor-f11.json", import.meta.url), "utf8"));
const V11B = JSON.parse(readFileSync(new URL("./aivideo-vektor-f11b.json", import.meta.url), "utf8"));
const { createHash } = await import("node:crypto");
const kartli = (tarz, sablon = 0, kod = "gb") => ({ ...film(tarz, sablon), gorsel_dil: kod });

test("f10/f11 vektörleri yeşil: F10 temizleyici vektörleri ve F11 imza vektörleri yeni IMZA_RE ile istemci = worker", () => {
  for (const v of VEKTOR) {
    assert.deepEqual(S.aivideoTemizle(structuredClone(v.raw), v.hedef), v.beklenen, v.ad);
    assert.deepEqual(W.aivideoTemizle(structuredClone(v.raw), v.hedef), v.beklenen, v.ad + " worker");
  }
  for (const x of V11.imza_gecerli) { assert.ok(S.IMZA_RE.test(x), x); assert.ok(W.IMZA_RE.test(x), "worker " + x); }
  for (const x of V11.imza_gecersiz) { assert.ok(!S.IMZA_RE.test(x), x); assert.ok(!W.IMZA_RE.test(x), "worker " + x); }
  assert.equal(String(S.IMZA_RE), String(W.IMZA_RE), "iki taraf birebir aynı ifade");
});

test("F11b imza vektörleri (aivideo-vektor-f11b.json): 6/7/8 alan geçerli/geçersiz istemci = worker; benzerlik beklenen", async () => {
  assert.ok(V11B.imza_gecerli.some(x => x.split("|").length === 8) && V11B.imza_gecersiz.length >= 4);
  for (const x of V11B.imza_gecerli) { assert.ok(S.IMZA_RE.test(x), x); assert.ok(W.IMZA_RE.test(x), "worker " + x); }
  for (const x of V11B.imza_gecersiz) { assert.ok(!S.IMZA_RE.test(x), x); assert.ok(!W.IMZA_RE.test(x), "worker " + x); }
  assert.ok(V11B.benzerlik.length >= 8);
  for (const v of V11B.benzerlik) {
    assert.ok(Math.abs(C.benzerlik(v.a, v.b) - v.beklenen) < 1e-12, `${v.ad}: ${C.benzerlik(v.a, v.b)} ≠ ${v.beklenen}`);
    assert.ok(Math.abs(C.benzerlik(v.b, v.a) - v.beklenen) < 1e-12, v.ad + " simetrik");
  }
  /* kart temizleyicide: yalnız katalog kodu, imzadan sonra; geçersiz kodda anahtar yok; istemci = worker */
  const { GORSEL_KOD } = await import("./aivideo-gorsel-dil.js");
  assert.deepEqual([...S.GORSEL_KOD].sort(), [...GORSEL_KOD].sort(), "sema kart listesi = sunucu kataloğu");
  assert.deepEqual([...S.GORSEL_KOD].sort(), [...req(KOK + "aivideo-gorsel-dil.js").KOD].sort(), "sema = istemci kataloğu");
  const f = C.uret(kartli("pop"), { tohum: 3 }).film;
  for (const T of [S, W]) {
    const r = T.aivideoTemizle(structuredClone(f), hedef(f)).film;
    assert.equal(r.gorsel_dil, "gb");
    assert.deepEqual(Object.keys(r).slice(-2), ["imza", "gorsel_dil"]);
    for (const kotu of ["zz", "GB", "g:gb", 5, null]) assert.ok(!("gorsel_dil" in T.aivideoTemizle({ ...structuredClone(f), gorsel_dil: kotu }, hedef(f)).film), String(kotu));
  }
  assert.deepEqual(S.aivideoTemizle(structuredClone(f), hedef(f)), W.aivideoTemizle(structuredClone(f), hedef(f)));
});

test("kart yoksa F10 vektörleri birebir: kartsız kompozitör çıktısı F11 altın değerleriyle aynı (imza + film sha256); kartlıda 8. alan", () => {
  assert.equal(V11B.kompozitor_altin.length, 22);
  for (const a of V11B.kompozitor_altin) {
    const r = C.uret(film(a.tarz, a.sablon), { tohum: a.tohum });
    assert.equal(r.imza, a.imza, `${a.tarz}/${a.sablon}`);
    assert.equal(r.deneme, a.deneme);
    assert.equal(createHash("sha256").update(JSON.stringify(r.film)).digest("hex"), a.film_sha256, `${a.tarz}/${a.sablon} film`);
    assert.ok(!("gorsel_dil" in r.film));
    assert.ok(r.imza.split("|").length <= 7);
  }
  for (const ad of ADLAR) {
    const r = C.uret(kartli(ad, 1, "ng"), { tohum: 41 }), A = r.imza.split("|");
    assert.equal(A.length, 8, r.imza);
    assert.equal(A[6], "-", "özel sahne yoksa 7. alan '-'");
    assert.equal(A[7], "g:ng");
    assert.ok(S.IMZA_RE.test(r.imza) && W.IMZA_RE.test(r.imza));
    assert.equal(r.film.gorsel_dil, "ng");
    assert.deepEqual(S.aivideoTemizle(structuredClone(r.film), hedef(r.film)).film, r.film, "sabit nokta");
    /* kart yalnız 8. alanı ekler: ilk 6 alan kartsız çıktıyla aynı */
    assert.equal(A.slice(0, 6).join("|"), C.uret(film(ad, 1), { tohum: 41 }).imza);
  }
  /* özel sahne + kart: 7. alan teknik, 8. alan kart */
  const f = kartli("neon", 0, "hy"), oi = f.sahneler.findIndex((s, i) => i > 0 && s.bolum !== "peak" && s.tur !== "kapanis");
  f.sahneler[oi] = { ...f.sahneler[oi], tur: "ozel", ozel: { teknik: "par", yedek_tur: f.sahneler[oi].tur } };
  assert.match(C.uret(f, { tohum: 2 }).imza, /\|par\|g:hy$/);
});

test("F11b güvenlik ağı: benzer dışında geçmişte aynı kart varsa benzerlik en az ESIK sayılır, aday kabul edilmez; kart farklıysa F11 davranışı", () => {
  for (const ad of ["minimal", "pop", "veri"]) {
    const f = kartli(ad, 0, "gb"), t = 700;
    const ilk = C.uret(structuredClone(f), { tohum: t });
    const uzak = ilk.imza.replace(/^[^|]+\|[^|]+\|[^|]+/, "ddddddd|ppppppp|kkkkkkk").replace(/\|g:gb$/, "|g:gb");
    assert.ok(C.benzerlik(ilk.imza, uzak) <= C.ESIK, "iskelet uzak");
    const r = C.uret(structuredClone(f), { tohum: t, gecmis: [uzak] });
    assert.ok(r.benzerlik >= C.ESIK, ad + " kart tekrarı ESIK sayılır");
    assert.equal(r.imza.split("|")[7], "g:gb");
    /* aynı geçmiş, farklı kart: ilk deneme kabul */
    const r2 = C.uret(structuredClone(f), { tohum: t, gecmis: [uzak.replace(/g:gb$/, "g:rg")] });
    assert.equal(r2.deneme, 1);
    assert.equal(r2.imza, ilk.imza);
    /* benzer kipinde kart tekrarı serbest (kart ebeveynden gelir) */
    const r3 = C.uret(structuredClone(f), { tohum: t, gecmis: [uzak], benzer: { imza: uzak.replace(/^[^|]+/, "ddddddd") } });
    assert.ok(!r3.uyari && r3.benzerlik <= C.ESIK);
  }
});

test("benzer eşikleri: ebeveyn geçmişten çıkar, ebeveyne ≤0,95 (tohum+1, iskelet sabit), diğer son videolara 0,8; olmazsa en az benzeyen + benzer_yakin", () => {
  assert.equal(C.ESIK_EBEVEYN, 0.95);
  let n = 0, ilkte = 0, ikisi = 0;
  for (const ad of ADLAR) for (const sb of [0, 2, 4]) for (const t of [5, 977]) {
    const f = kartli(ad, sb, "kl");
    const ebeveyn = C.uret(structuredClone(f), { tohum: t });
    /* aynı tohumla başlar: ilk aday ebeveynle birebir (1 > 0,95) → yeniden denenir */
    const r = C.uret(structuredClone(f), { tohum: t, benzer: { imza: ebeveyn.imza }, gecmis: [ebeveyn.imza] });
    const A = r.imza.split("|"), E = ebeveyn.imza.split("|");
    assert.ok(r.deneme >= 2, `${ad}/${sb}/${t} deneme ${r.deneme}`);
    assert.equal(r.ebeveyn_benzerlik, C.benzerlik(r.imza, ebeveyn.imza));
    assert.equal(r.benzerlik, 0, "ebeveyn geçmiş sayılmaz");
    assert.deepEqual([A[0], A[3], A[4], A[5], A[7]], [E[0], E[3], E[4], E[5], E[7]], "tür, tempo, açılış, kapanış ve kart korunur");
    if (r.uyari) assert.equal(r.uyari, "benzer_yakin");
    else { assert.ok(r.ebeveyn_benzerlik <= 0.95); n++; }
    /* adaylar t..t+4 arasından eşiği geçen ilk aday */
    const b2 = C.uret(structuredClone(f), { tohum: t + 50, benzer: { imza: ebeveyn.imza } });
    if (b2.deneme === 1) ilkte++;
    /* diğer son videolara ESIK: ilk benzer sonucu geçmişe girince aynı tohum başka sonuca kayar */
    const r2 = C.uret(structuredClone(f), { tohum: t, benzer: { imza: ebeveyn.imza }, gecmis: [ebeveyn.imza, r.imza] });
    assert.equal(r2.benzerlik, C.benzerlik(r2.imza, r.imza));
    /* kardeş (aynı iskelet) geçmişteyken ikisi birlikte nadiren tutar; gerçek durum: geçmişte başka bir video */
    const baska = C.uret(structuredClone(kartli(ad, sb, "rg")), { tohum: t + 300 }).imza;
    const r3 = C.uret(structuredClone(f), { tohum: t, benzer: { imza: ebeveyn.imza }, gecmis: [ebeveyn.imza, baska] });
    assert.equal(r3.benzerlik, C.benzerlik(r3.imza, baska));
    if (r3.benzerlik <= C.ESIK && r3.ebeveyn_benzerlik <= 0.95) ikisi++;
    assert.equal(r2.uyari === "benzer_yakin", r2.ebeveyn_benzerlik > 0.95, "uyari yalnız ebeveyn eşiği aşılınca");
    /* r2 = r ancak hiçbir aday iki eşiği birlikte geçemediyse (en az ceza) olabilir */
    if (r2.imza === r.imza) assert.equal(r2.benzerlik, 1);
  }
  assert.ok(n >= 60, "çoğunlukla eşik altında: " + n);
  assert.ok(ilkte >= 40, "farklı tohumda çoğu ilk denemede geçer: " + ilkte);
  assert.ok(ikisi >= 50, "iki eşik birlikte çoğunlukla sağlanır: " + ikisi);
  /* her deneme ebeveynle aynı (tek giriş ailesi, tek geçiş): en az benzeyen + benzer_yakin, film yine döner */
  const pk = PK.minimal, sahte = { ...pk, tercih: { ...pk.tercih, gecis: [] }, yapi: { ...pk.yapi, giris: { solma: 1 } } };
  const f = kartli("minimal", 0, "gb"), e = C.uret(structuredClone(f), { tohum: 9, paket: sahte });
  const y = C.uret(structuredClone(f), { tohum: 9, paket: sahte, benzer: { imza: e.imza } });
  assert.equal(y.uyari, "benzer_yakin");
  assert.equal(y.ebeveyn_benzerlik, 1);
  assert.ok(y.film && y.imza);
  /* benzer yoksa ya da imza geçersizse: F11 yolu, uyari/ebeveyn_benzerlik alanı yok */
  for (const bz of [undefined, { imza: "çöp" }, { imza: 5 }, "x"]) {
    const z = C.uret(structuredClone(f), { tohum: 9, benzer: bz });
    assert.ok(!("uyari" in z) && !("ebeveyn_benzerlik" in z));
  }
});

/* F11b A6 (plan §1.5): standart kipte kart etkileri istemcide — tarz 'oto' ise paket kartın tarz_uyum'undan, eğri ağırlığı kartın
   hareket ailesine, palet_varyant (yalnız var olan roller, sonra paletOnar ≥4,5), doku katmanı (motor). Kart yoksa F10 yolu. */
test("standart kipte iki farklı kart aynı tohumda farklı eğri/palet/doku verir", () => {
  const P = req(KOK + "aivideo-palet.js"), G = req(KOK + "aivideo-gorsel-dil.js");
  const ea = C.kartEtkisi("hy"), eb = C.kartEtkisi("ic");
  assert.deepEqual(ea, { kod: "hy", hareket: "keskin", egri: ["expoOut", "basamak"], palet_varyant: { kontrast: 10 }, doku: "duz", tarz_uyum: ["kinetik", "brutal", "neon"] });
  assert.deepEqual(eb, { kod: "ic", hareket: "akiskan", egri: ["icDis"], palet_varyant: { bg_L: 10, vurgu_S: -5 }, doku: "cizgi", tarz_uyum: ["minimal", "editoryal", "kurumsal"] });
  for (const kotu of ["zz", "", undefined, null, 5]) assert.equal(C.kartEtkisi(kotu), null);
  for (const k of G.KARTLAR) assert.ok(C.kartEtkisi(k.kod).egri.every(e => S.H_EGRI.includes(e)), k.kod);
  const egri = f => f.sahneler.map(s => s.hareket && s.hareket.egri).filter(Boolean);
  const say = (L, aile) => L.filter(e => aile.includes(e)).length;
  for (const sb of [0, 1, 2, 3, 4]) for (const t of [3, 77, 1234, 99991, 4e9]) {
    const f0 = film("kinetik", sb);
    const a = C.uret({ ...structuredClone(f0), gorsel_dil: "hy" }, { tohum: t, tarzOto: true });
    const b = C.uret({ ...structuredClone(f0), gorsel_dil: "ic" }, { tohum: t, tarzOto: true });
    assert.notEqual(JSON.stringify(a.film), JSON.stringify(b.film), `${sb}/${t} çıktı farklı`);
    /* tarz: kartın tarz_uyum'undan (iki kartınki ayrık → tarz farklı); kart 8. alanda */
    assert.ok(ea.tarz_uyum.includes(a.film.tarz) && eb.tarz_uyum.includes(b.film.tarz), `${a.film.tarz}/${b.film.tarz}`);
    assert.equal(a.imza.split("|")[7], "g:hy");
    assert.equal(b.imza.split("|")[7], "g:ic");
    assert.deepEqual(S.aivideoTemizle(structuredClone(a.film), hedef(a.film)).film, a.film, "sabit nokta");
    /* aynı girdi → aynı sonuç */
    assert.deepEqual(C.uret({ ...structuredClone(f0), gorsel_dil: "hy" }, { tohum: t, tarzOto: true }), a);
    const aYok = C.uret(film(a.film.tarz, sb), { tohum: t });
    assert.equal(a.imza.split("|").slice(0, 6).join("|"), aYok.imza.split("|").slice(0, 6).join("|"), "eğri imzada yok: ilk 6 alan kartsızla aynı");
    /* palet: aynı temel palet, farklı varyant; ikisi de ≥4,5 */
    const pa = P.paletVaryant(P.paletCoz(a.film), G.bul("hy").palet_varyant), pb = P.paletVaryant(P.paletCoz(b.film), G.bul("ic").palet_varyant);
    assert.notDeepEqual(pa, pb);
    assert.ok(P.karsitlik(pa.metin, pa.zemin) >= 4.5 && P.karsitlik(pb.metin, pb.zemin) >= 4.5);
  }
  /* eğri: her pakette aynı tarz + tohumla hy (keskin) ve ic (akışkan) kendi ailesini kartsızdan az seçmez, birbirinden fazla seçer;
     toplamda kartsıza göre artar (icDis art arda tekrar edilmediği için bazı paketlerde tavanda kalır) */
  const top = { hyK: 0, icK: 0, yokK: 0, hyA: 0, icA: 0, yokA: 0 };
  for (const tarz of ADLAR) {
    const c = { hyK: 0, icK: 0, yokK: 0, hyA: 0, icA: 0, yokA: 0 };
    for (const sb of [0, 1, 2, 3, 4]) for (const t of [3, 77, 1234, 99991, 4e9]) {
      const f0 = film(tarz, sb);
      const a = egri(C.uret({ ...structuredClone(f0), gorsel_dil: "hy" }, { tohum: t }).film);
      const b = egri(C.uret({ ...structuredClone(f0), gorsel_dil: "ic" }, { tohum: t }).film);
      const y = egri(C.uret(structuredClone(f0), { tohum: t }).film);
      c.hyK += say(a, ea.egri); c.icK += say(b, ea.egri); c.yokK += say(y, ea.egri);
      c.hyA += say(a, eb.egri); c.icA += say(b, eb.egri); c.yokA += say(y, eb.egri);
    }
    assert.ok(c.hyK > c.icK && c.icA > c.hyA, `${tarz} ${JSON.stringify(c)}`);
    assert.ok(c.hyK >= c.yokK && c.icA >= c.yokA, `${tarz} ${JSON.stringify(c)}`);
    for (const k of Object.keys(top)) top[k] += c[k];
  }
  assert.ok(top.hyK > top.yokK && top.icA > top.yokA, JSON.stringify(top));
  /* doku: hy düz, ic çizgi */
  assert.notEqual(ea.doku, eb.doku);
  /* palet varyantı: 6 palet × 12 kart her biri ≥4,5; boş varyant = paletOnar; yeni renk rolü yok */
  for (const ad of Object.keys(P.PALETLER)) {
    const p0 = P.paletCoz({ palet: ad });
    assert.deepEqual(P.paletVaryant(p0, {}), p0);
    for (const k of G.KARTLAR) {
      const q = P.paletVaryant(p0, k.palet_varyant);
      assert.deepEqual(Object.keys(q), Object.keys(p0));
      assert.equal(q.ikincil, p0.ikincil, "ikincil değişmez");
      assert.ok(P.karsitlik(q.metin, q.zemin) >= 4.5, ad + "/" + k.kod);
    }
  }
  /* tarzOto yalnız kart varken; koru ve benzerde tarz değişmez; tarzOto yoksa tarz filmdeki */
  const f = film("veri", 2);
  assert.deepEqual(C.uret(structuredClone(f), { tohum: 5, tarzOto: true }), C.uret(structuredClone(f), { tohum: 5 }));
  assert.equal(C.uret({ ...structuredClone(f), gorsel_dil: "hy" }, { tohum: 5 }).film.tarz, "veri");
  assert.equal(C.uret({ ...structuredClone(f), gorsel_dil: "hy" }, { tohum: 5, tarzOto: true, koru: true }).film.tarz, "veri");
  const ebeveyn = C.uret({ ...structuredClone(f), gorsel_dil: "hy" }, { tohum: 5 }).imza;
  assert.equal(C.uret({ ...structuredClone(f), gorsel_dil: "hy" }, { tohum: 5, tarzOto: true, benzer: { imza: ebeveyn } }).film.tarz, "veri");
});
