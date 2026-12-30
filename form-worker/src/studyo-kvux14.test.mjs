// node --test src/studyo-kvux14.test.mjs — 27.12 Kısa video kvux14 [ortak: MO; yalnız WebM yolu] (kvux YOL §1 kvux14, AK-D6b).
// MediaRecorder WebM'inde EBML Duration yok → <video>.duration Infinity, Editör/Kütüphane süreyi okuyamıyordu. Yeni küçük yardımcı
// (assets/webm-sure.js) YALNIZ WebM çıkışında tembel yüklenir ve Segment › Info'ya Duration (float64) yazar; bozuk/beklenmedik yapıda blob
// değişmeden döner. MP4 yolu ve Blog MP4'ü değişmez; sunucu onarımı (#970) yedek kalır. Yardımcı Node'un gerçek Blob'uyla vm'de koşar.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const WS = oku("assets/webm-sure.js");
const MO = oku("assets/studyo-motor.js");
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:'"])\/\/[^\n]*/g, "$1");
function islev(src, ad) {
  const i = src.indexOf("function " + ad + "("); assert.ok(i >= 0, ad);
  let d = 0; for (let j = src.indexOf("{", i); j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) return src.slice(i, j + 1); }
  throw new Error(ad);
}
function yardimci() { const window = {}; vm.runInNewContext(WS, { window, Blob, Uint8Array, DataView, Promise, Math, Number, String, Array, Object, isFinite }); return window.SmcWebmSure; }
const W = yardimci();

/* ---------- küçük EBML yazıcı (test verisi) ---------- */
const vint = (v, n) => { n = n || (v < 127 ? 1 : v < 16383 ? 2 : v < 2097151 ? 3 : 4); const o = []; let x = v; for (let k = n - 1; k >= 0; k--) { o[k] = x % 256; x = Math.floor(x / 256); } o[0] |= 0x80 >> (n - 1); return o; };
const idB = (id) => { const o = []; let x = id; while (x > 0) { o.unshift(x % 256); x = Math.floor(x / 256); } return o; };
const el = (id, veri, n) => [...idB(id), ...vint(veri.length, n), ...veri];
const BILINMEZ = [0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff];
const str = (s) => [...Buffer.from(s)];
const uint = (v) => { const o = []; let x = v; do { o.unshift(x % 256); x = Math.floor(x / 256); } while (x > 0); return o; };
const f64 = (v) => { const b = Buffer.alloc(8); b.writeDoubleBE(v); return [...b]; };
const f32 = (v) => { const b = Buffer.alloc(4); b.writeFloatBE(v); return [...b]; };
function webm(o = {}) {
  const { tcs = 1000000, sure = null, sure4 = false, segBilinen = false, seek = false, crc = false, tracksOnce = false, cues = false, doctype = "webm", govde = 4000, app = "Chrome" } = o;
  const ebml = el(0x1a45dfa3, [...el(0x4286, [1]), ...el(0x42f7, [1]), ...el(0x42f2, [4]), ...el(0x42f3, [8]), ...el(0x4282, str(doctype)), ...el(0x4287, [4]), ...el(0x4285, [2])]);
  const info = el(0x1549a966, [...(crc ? el(0xbf, [0, 0, 0, 0]) : []), ...el(0x2ad7b1, uint(tcs)), ...el(0x4d80, str(app)), ...el(0x5741, str("Chrome")),
    ...(sure != null ? el(0x4489, sure4 ? f32(sure) : f64(sure)) : [])]);
  const tracks = el(0x1654ae6b, el(0xae, [...el(0xd7, [1]), ...el(0x83, [1]), ...el(0x86, str("V_VP8"))]));
  const veri = Array.from({ length: govde }, (_, i) => (i * 7 + 3) % 251);
  const cluster = [...idB(0x1f43b675), ...BILINMEZ, ...el(0xe7, [0]), ...el(0xa3, [0x81, 0, 0, 0x80, ...veri])];
  const seekhead = seek ? el(0x114d9b74, el(0x4dbb, [...el(0x53ab, idB(0x1654ae6b)), ...el(0x53ac, [0x40])])) : [];
  const ic = [...seekhead, ...(tracksOnce ? tracks : []), ...info, ...(tracksOnce ? [] : tracks), ...cluster, ...(cues ? el(0x1c53bb6b, el(0xbb, [...el(0xb3, [0]), ...el(0xb7, [...el(0xf7, [1]), ...el(0xf1, [0])])])) : [])];
  const seg = [...idB(0x18538067), ...(segBilinen ? vint(ic.length, 8) : BILINMEZ), ...ic];
  return new Uint8Array([...ebml, ...seg]);
}
/* bağımsız okuyucu: Segment boyu, Info boyu ve Duration değeri (yardımcının kodunu kullanmaz) */
function ozet(u) {
  const id = (i) => { const b = u[i], n = b & 0x80 ? 1 : b & 0x40 ? 2 : b & 0x20 ? 3 : 4; let v = 0; for (let k = 0; k < n; k++) v = v * 256 + u[i + k]; return [v, n]; };
  const boy = (i) => { const b = u[i]; let n = 1, m = 0x80; while (!(b & m)) { n++; m >>= 1; } let v = b & (m - 1), hep = v === m - 1; for (let k = 1; k < n; k++) { v = v * 256 + u[i + k]; if (u[i + k] !== 255) hep = false; } return [v, n, hep]; };
  const oge = (i) => { const [d, n] = id(i), [v, bn, hep] = boy(i + n); return { id: d, veri: i + n + bn, son: i + n + bn + v, boy: v, bilinmez: hep, bn }; };
  const e = oge(0), s = oge(e.son); let j = s.veri, info = null;
  while (j < u.length) { const c = oge(j); if (c.id === 0x1549a966) { info = c; break; } j = c.son; }
  let sure = null, tcs = 1e6; j = info.veri;
  while (j < info.son) { const c = oge(j); if (c.id === 0x4489) sure = c.boy === 8 ? Buffer.from(u.subarray(c.veri, c.son)).readDoubleBE() : Buffer.from(u.subarray(c.veri, c.son)).readFloatBE(); if (c.id === 0x2ad7b1) { tcs = 0; for (let k = c.veri; k < c.son; k++) tcs = tcs * 256 + u[k]; } j = c.son; }
  return { segBoy: s.bilinmez ? "bilinmez" : s.boy, segVeri: s.veri, infoSon: info.son, infoBoy: info.boy, infoBn: info.bn, sure, tcs };
}
const blobOf = (u, type = "video/webm") => new Blob([u], { type });
const bayt = async (b) => new Uint8Array(await b.arrayBuffer());

/* ---------- yardımcı: geçerli WebM ---------- */
test("geçerli WebM (canlı kayıt: Segment boyu bilinmez, Duration yok): Info'ya float64 Duration eklenir, gövde bayt bayt aynı, tip korunur", async () => {
  const u = webm(), b = blobOf(u), once = ozet(u);
  assert.equal(once.sure, null);
  const c = await W.yaz(b, 15.4);
  assert.notEqual(c, b); assert.equal(c.type, "video/webm"); assert.equal(c.size, b.size + 11);
  const y = await bayt(c), z = ozet(y);
  assert.equal(z.sure, 15400); assert.equal(z.tcs, 1e6); assert.equal(z.segBoy, "bilinmez"); assert.equal(z.infoBoy, once.infoBoy + 11);
  assert.deepEqual([...y.subarray(z.infoSon)], [...u.subarray(once.infoSon)], "Info'dan sonrası (Tracks, Cluster) aynı");
  assert.deepEqual([...y.subarray(0, once.segVeri)], [...u.subarray(0, once.segVeri)], "EBML başlığı + Segment başlığı aynı");
  /* ikinci geçiş: artık geçerli süre var → aynı blob döner (yeniden yazmaz) */
  assert.equal(await W.yaz(c, 20), c);
});

/* Chrome MediaRecorder'ın gerçek başı (headless Chrome, WebM'e zorlanmış Kısa video dışa aktarması, ilk 160 bayt: EBML, Segment boyu bilinmez,
   Info [TimecodeScale, MuxingApp, WritingApp], Tracks [VP9 1080×1920], Cluster boyu bilinmez + Timecode 0) + yapay blok */
const CHROME_BAS = "1a45dfa39f4286810142f7810142f2810442f381084282847765626d42878104428581021853806701ffffffffffffff1549a966992ad7b1830f42404d80864368726f6d655741864368726f6d651654ae6bbeaebcd7810173c5877d31f6c6dc90b983810155ee81018685565f565039e09fb0820438ba82078053c0810155b09055b1810155b9810155ba810155bb81011f43b67501ffffffffffffffe78100";
test("gerçek Chrome başı: Duration Info'nun sonuna eklenir, Tracks ve Cluster baytları aynı kalır", async () => {
  const bas = Buffer.from(CHROME_BAS, "hex"), u = new Uint8Array([...bas, ...el(0xa3, [0x81, 0, 0, 0x80, ...Array(3000).fill(7)])]);
  const o = ozet(u); assert.equal(o.sure, null); assert.equal(o.segBoy, "bilinmez"); assert.equal(o.infoBoy, 25);
  const c = await W.yaz(blobOf(u), 15.305), y = await bayt(c), z = ozet(y);
  assert.equal(z.sure, 15305); assert.equal(z.infoBoy, 36); assert.equal(y.length, u.length + 11);
  assert.deepEqual([...y.subarray(z.infoSon)], [...u.subarray(o.infoSon)]);
  assert.deepEqual([...y.subarray(z.infoSon - 11, z.infoSon)], [0x44, 0x89, 0x88, ...f64(15305)]);
});

test("TimecodeScale 1 ms değilse değer onun biriminde yazılır; Info boy vint'i sığmazsa uzar; bilinen Segment boyu güncellenir", async () => {
  const u1 = webm({ tcs: 1000 }), y1 = ozet(await bayt(await W.yaz(blobOf(u1), 2.5)));
  assert.equal(y1.tcs, 1000); assert.equal(y1.sure, 2500000, "2,5 sn = 2.500.000 × 1 µs");
  const u2 = webm({ segBilinen: true }), o2 = ozet(u2), y2 = ozet(await bayt(await W.yaz(blobOf(u2), 3)));
  assert.equal(y2.segBoy, o2.segBoy + 11); assert.equal(y2.sure, 3000);
  /* Info boyu 1 baytlık vint'e (<=126) sığmıyorsa 2 bayta geçer; dosya yine okunur */
  const u3 = webm({ app: "C".repeat(101) }), o3 = ozet(u3);
  assert.equal(o3.infoBn, 1); assert.equal(o3.infoBoy, 120);
  const c3 = await W.yaz(blobOf(u3), 1), y3 = ozet(await bayt(c3));
  assert.equal(y3.sure, 1000); assert.equal(y3.infoBoy, 131); assert.equal(y3.infoBn, 2); assert.equal(c3.size, u3.length + 12);
  const p = W.planla(webm(), 999999, 1000);
  assert.ok(p && p.ekle === true && p.son > 0);
});

/* ---------- yardımcı: Duration'ı zaten olan WebM ---------- */
test("Duration zaten geçerliyse dosyaya dokunulmaz (aynı blob); 0 / NaN olan Duration yerinde güncellenir (boy aynı, float32 dahil)", async () => {
  const b = blobOf(webm({ sure: 9000 }));
  assert.equal(await W.yaz(b, 15), b);
  for (const sure4 of [false, true]) for (const kotu of [0, NaN, Infinity]) {
    const u = webm({ sure: kotu, sure4 }), c = await W.yaz(blobOf(u), 12.25);
    assert.equal(c.size, u.length, "yerinde: boy değişmez");
    const z = ozet(await bayt(c));
    assert.equal(z.sure, 12250, `${sure4 ? "float32" : "float64"} ${kotu}`);
  }
  /* Duration var ve SeekHead olsa da yerinde güncelleme konum kaydırmaz → güvenli */
  const s = webm({ sure: 0, seek: true }), cs = await W.yaz(blobOf(s), 4);
  assert.equal(cs.size, s.length); assert.equal(ozet(await bayt(cs)).sure, 4000);
});

/* ---------- yardımcı: bozuk / kısa / beklenmedik ---------- */
test("bozuk, kısa ya da beklenmedik yapı: blob DEĞİŞMEDEN döner, hata fırlatılmaz (sessiz yedek)", async () => {
  const durumlar = {
    bos: new Uint8Array(0), tekBayt: new Uint8Array([0x1a]), rastgele: Uint8Array.from({ length: 5000 }, (_, i) => (i * 131 + 17) % 256),
    yalnizEbml: webm().subarray(0, 30), infoKesik: webm().subarray(0, 70), mp4: Uint8Array.from([0, 0, 0, 0x20, ...str("ftypisom"), ...Array(200).fill(0)]),
    doctypeBaska: webm({ doctype: "foo" }), tracksOnce: webm({ tracksOnce: true }), seekHead: webm({ seek: true }), crc: webm({ crc: true }), cues: webm({ cues: true }),
  };
  for (const [ad, u] of Object.entries(durumlar)) {
    const b = blobOf(u); let c;
    await assert.doesNotReject(async () => { c = await W.yaz(b, 10); }, ad);
    assert.equal(c, b, ad);
  }
  /* geçersiz süre ya da blob değil */
  const b = blobOf(webm());
  for (const s of [0, -1, NaN, Infinity, undefined]) assert.equal(await W.yaz(b, s), b, String(s));
  assert.equal(await W.yaz(null, 3), null);
  assert.equal(W.planla(new Uint8Array(4), 4, 1000), null);
  /* okuma hata verirse de aynı blob */
  const bozukOku = { size: 100, type: "video/webm", slice() { return { arrayBuffer: () => Promise.reject(new Error("io")) }; } };
  assert.equal(await W.yaz(bozukOku, 3), bozukOku);
});

/* ---------- yardımcı: büyük dosya ---------- */
test("büyük dosya (48 MB): yalnız baş (≤64 KB) + kuyruk (≤64 KB) okunur, gövde kopyalanmadan eklenir; hızlı", async () => {
  const bas = webm({ govde: 1000 }), parca = new Uint8Array(1 << 20).fill(0x5a);
  const buyuk = new Blob([bas, ...Array(48).fill(parca)], { type: "video/webm" });
  const orj = Blob.prototype.arrayBuffer; let okunan = 0, kez = 0;
  Blob.prototype.arrayBuffer = function () { okunan += this.size; kez++; return orj.call(this); };
  let c; const t = performance.now();
  try { c = await W.yaz(buyuk, 61.2); } finally { Blob.prototype.arrayBuffer = orj; }
  const ms = performance.now() - t;
  assert.equal(c.size, buyuk.size + 11);
  assert.ok(kez <= 2 && okunan <= 2 * 65536, `okunan ${okunan} bayt, ${kez} kez`);
  assert.ok(ms < 2000, `süre ${ms.toFixed(0)} ms`);
  const bas2 = await bayt(c.slice(0, 65536)); assert.equal(ozet(bas2).sure, 61200);
  const son = await bayt(c.slice(c.size - 16)); assert.deepEqual([...son], Array(16).fill(0x5a));
});

/* ---------- motor: yalnız WebM yolunda, tembel ---------- */
test("motor: yardımcı yalnız WebM çıkışında çağrılır; MP4 yolu onu yüklemez; dönüş biçimi aynı; süre kayıt durduğu an ölçülür", () => {
  const m = yorumsuz(MO);
  assert.ok(m.includes("const WEBM_SURE = '/assets/webm-sure.js?v=w2';"));
  assert.ok(existsSync(new URL("assets/webm-sure.js", S)));
  assert.match(m, /const ham = new Blob\(chunks, \{ type: fmt\.mime \}\);\s*if \(!ham\.size\) \{ reject\(new Error\('empty_video'\)\); return; \}/);
  assert.match(m, /if \(fmt\.ext !== 'webm'\) \{ bitir\(ham\); return; \}\s*const sonra = function \(blob\) \{ if \(signal && signal\.aborted\) \{ reject\(new DOMException\('Aborted', 'AbortError'\)\); return; \} bitir\(blob\); \};\s*webmSureYaz\(ham, kayitSn\)\.then\(sonra, function \(\) \{ sonra\(ham\); \}\);/);
  /* inceleme 1: betik WebM belli olur olmaz kayıtla paralel istenir (yalnız WebM; MP4 yolunda istenmez) */
  assert.match(m, /if \(!fmt\) \{ acKapat\(\); throw new Error\('video_unsupported'\); \}\s*if \(fmt\.ext === 'webm'\) webmSureYukle\(\);/);
  assert.ok(m.includes("resolve({ blob: blob, mime: fmt.mime, ext: fmt.ext, audio: !!adest });"));
  assert.equal((m.match(/webmSureYaz\(/g) || []).length, 2, "tanım + tek çağrı");
  assert.equal((m.match(/webmSureYukle\(/g) || []).length, 3, "tanım + ön yükleme + webmSureYaz içi");
  assert.match(m, /if \(t >= total \+ 0\.3\) \{ state = 'stopping'; kayitSn = \(performance\.now\(\) - t0\) \/ 1000;/);
  /* hiçbir HTML yardımcıyı doğrudan yüklemez (tembel) */
  const gez = (d) => readdirSync(new URL(d, S), { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? (["assets", "kit", "node_modules"].includes(x.name) ? [] : gez(d + x.name + "/")) : x.name.endsWith(".html") ? [d + x.name] : []));
  for (const f of gez("")) assert.ok(!oku(f).includes("webm-sure.js"), f);
});

function motorYukleyici({ yuklenir = true, hata = false, sessiz = false } = {}) {
  const K = { betik: [], zaman: [], kalan: 0 }, window = {};
  const document = { head: { appendChild(s) { K.betik.push(s.src); K.kalan++; s.remove = () => { K.kalan--; }; if (sessiz) return; Promise.resolve().then(() => { if (hata) s.onerror(); else { if (yuklenir) window.SmcWebmSure = W; s.onload(); } }); } }, createElement: () => ({}) };
  const kod = "const WEBM_SURE = '/assets/webm-sure.js?v=w2'; let webmSureP = null;\n" + islev(MO, "webmSureYukle") + "\n" + islev(MO, "webmSureYaz") + "\n;({ webmSureYukle, webmSureYaz })";
  const ctx = { window, document, Promise, setTimeout: (f, ms) => { K.zaman.push({ f, ms }); return K.zaman.length; }, clearTimeout() {} };
  return { K, window, ...vm.runInNewContext(kod, ctx) };
}
test("motor yükleyici: tek betik (önbellekli), yüklenince süre yazılır; yüklenemez / 5 sn'de gelmezse blob aynen döner, sonra yeniden denenir", async () => {
  const b = blobOf(webm());
  const a = motorYukleyici();
  const c1 = await a.webmSureYaz(b, 5), c2 = await a.webmSureYaz(b, 5);
  assert.equal(a.K.betik.length, 1, "betik bir kez eklenir"); assert.equal(a.K.betik[0], "/assets/webm-sure.js?v=w2");
  assert.equal(ozet(await bayt(c1)).sure, 5000); assert.equal(c2.size, b.size + 11);
  const h = motorYukleyici({ hata: true });
  assert.equal(await h.webmSureYaz(b, 5), b, "onerror → aynı blob");
  await h.webmSureYaz(b, 5); assert.equal(h.K.betik.length, 2, "başarısız yükleme önbelleğe girmez");
  assert.equal(h.K.kalan, 0, "başarısız betik head'den kaldırılır (ölü betik birikmez)");
  assert.equal(a.K.kalan, 1, "başarılı betik yerinde kalır");
  const z = motorYukleyici({ sessiz: true }); const p = z.webmSureYaz(b, 5);
  assert.equal(z.K.zaman[0].ms, 5000); z.K.zaman[0].f();
  assert.equal(await p, b, "zaman aşımı → aynı blob"); assert.equal(z.K.kalan, 0, "zaman aşımında betik kaldırılır");
  /* yardımcı boş blob döndürürse (beklenmedik) özgün blob kullanılır */
  const bos = motorYukleyici(); bos.window.SmcWebmSure = { yaz: () => Promise.resolve(new Blob([])) };
  assert.equal(await bos.webmSureYaz(b, 5), b);
  const red = motorYukleyici(); red.window.SmcWebmSure = { yaz: () => Promise.reject(new Error("x")) };
  assert.equal(await red.webmSureYaz(b, 5), b);
});

test("kaynak: yardımcı küçük, CSP uyumlu (innerHTML/eval/satır içi stil yok), yalnız SmcWebmSure dışa açılır; sunucu dosyaları kancasız", () => {
  assert.ok(WS.length < 12000, "küçük: " + WS.length);
  const w = yorumsuz(WS);
  assert.ok(!/innerHTML|eval\(|new Function|\.style\.|document\./.test(w));
  assert.deepEqual(Object.keys(W).sort(), ["planla", "surum", "yaz"]);
  assert.equal(W.surum, "w2");
  for (const f of ["generate.js", "varlik.js"]) { const u = new URL("./" + f, import.meta.url); if (existsSync(u)) assert.ok(!readFileSync(u, "utf8").includes("webm-sure"), f); }
});

/* ---------- ?v ---------- */
test("?v: studyo-motor.js f12 (Video, Görsel, Blog; TR + EN); eski f1–f9 hiçbir HTML'de kalmadı", () => {
  for (const h of ["video.html", "en/video.html", "gorsel.html", "en/visual.html", "blog.html", "en/blog.html"]) {
    const s = oku(h);
    assert.equal(s.split('<script src="/assets/studyo-motor.js?v=f12" defer></script>').length - 1, 1, h);
  }
  const gez = (d) => readdirSync(new URL(d, S), { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? (["assets", "kit", "node_modules"].includes(x.name) ? [] : gez(d + x.name + "/")) : x.name.endsWith(".html") ? [d + x.name] : []));
  for (const f of gez("")) assert.ok(!/studyo-motor\.js\?v=f[1-9]"/.test(oku(f)), f);
});
