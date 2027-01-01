// node --test src/studyo-gkux17.test.mjs — 26.12 Görsel ve karusel gkux17 (gkux YOL §4b K2, Berkay kararı): PDF dışa aktarma tamamen istemcide.
// [ortak: kurgu-degis.js + studyo-kurgu-ek.js + studyo-kurgu.js] Motorun PNG çizimi (SmcMotor.drawSlide, oran boyutunda tuval) → JPEG (toBlob
// image/jpeg 0.9) → elle yazılmış PDF 1.4 (her slayt bir sayfa, sayfa slayt oranında, /DCTDecode). Harici kütüphane/servis/sunucu yok.
// a) pdfYap/jpegBilgi: PDF yapısı (başlık, nesneler, xref ofsetleri, trailer, startxref, sayfa sayısı, MediaBox, görüntü baytları), renk uzayı.
// b) pdfAktar akışı: slaytlar sırayla, aynı anda tek tuval (bitince width=0); "PDF hazırlanıyor… 3/7" yalnız aktarNot (görsel), başlangıç bir kez
//    S.durum, başarı yalnız bildirimde (sayfa + boyut); dosya smc-<ad>.pdf (PNG kalıbı); tek görselde 1 sayfa. TR + EN.
// c) Hatalar (gkux7 kalıbı): JPEG/çizim/eski motor → pdf_hata, indirme başlamazsa indir_hata; tek kutu, Yeniden dene pdfAktar, odak R.pdfB; ham metin yok.
// d) KE: karuselde ana "Tümü (PDF)" ▾ "Tüm slaytlar (PNG)", "Bu slayt (PNG)"; tek görselde ana tek PNG, ▾ menüsünde ikincil "PDF"; meşgulken hepsi pasif.
// e) KU: bilgi satırı, belge simgesi, MV f9; Video'nun dışa aktarması değişmedi; KC: iki öğeli menü ≥861'de film şeridinin üstünde (grup katmanı).
// f) kaynak: CSP, ağ/kütüphane yok, motor aynı. g) ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KD = oku("assets/kurgu-degis.js");
const KE = oku("assets/studyo-kurgu-ek.js");
const KU = oku("assets/studyo-kurgu.js");
const KC = oku("assets/studyo-kurgu.css");
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const T = (tr) => tr;
const TEN = (tr, en) => en;

/* ---------- JPEG fikstürü: SOI + APP0 + DQT + SOF + SOS + EOI (yalnız başlık ayrıştırması için; çözülebilir görüntü değil) ---------- */
function jpeg(w, h, { n = 3, sof = 0xc0, dolgu = 40 } = {}) {
  const b = [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00];
  b.push(0xff, 0xdb, 0x00, 0x05, 0x00, 0x01, 0x02);
  const sofL = 8 + 3 * n; b.push(0xff, sof, sofL >> 8, sofL & 255, 8, h >> 8, h & 255, w >> 8, w & 255, n);
  for (let i = 0; i < n; i++) b.push(i + 1, 0x11, 0);
  b.push(0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00);
  for (let i = 0; i < dolgu; i++) b.push((i * 37 + w) & 0x7f);
  b.push(0xff, 0xd9);
  return new Uint8Array(b);
}
const latin = async (blob) => Buffer.from(await blob.arrayBuffer()).toString("latin1");

/* PDF'i bağımsız (basit) ayrıştırıcıyla doğrular: xref ofsetleri gerçekten "k 0 obj"e düşer, startxref xref'i gösterir */
function pdfOku(s) {
  assert.ok(s.startsWith("%PDF-1.4\n%"), "başlık"); assert.ok(s.charCodeAt(10) > 127, "ikili yorum satırı (>127)");
  assert.ok(s.endsWith("%%EOF\n"));
  const sx = +s.match(/startxref\n(\d+)\n%%EOF\n$/)[1];
  assert.ok(s.slice(sx).startsWith("xref\n0 "), "startxref xref'i gösterir");
  const xm = s.slice(sx).match(/^xref\n0 (\d+)\n/); const N = +xm[1];
  const girdi = s.slice(sx + xm[0].length).split("\n").slice(0, N);
  assert.equal(girdi[0], "0000000000 65535 f ");
  for (let k = 1; k < N; k++) {
    assert.match(girdi[k], /^\d{10} 00000 n $/); assert.equal(girdi[k].length + 1, 20, "xref girdisi 20 bayt");
    const off = +girdi[k].slice(0, 10); assert.ok(s.slice(off).startsWith(k + " 0 obj\n"), "nesne " + k + " ofseti");
  }
  const tr = s.slice(sx).match(/trailer\n<< \/Size (\d+) \/Root 1 0 R \/Info 3 0 R >>/); assert.ok(tr, "trailer"); assert.equal(+tr[1], N);
  const nesne = (k) => { const off = +girdi[k].slice(0, 10); return s.slice(off, s.indexOf("\nendobj\n", off)); };
  const sayfa = nesne(2); const kids = [...sayfa.matchAll(/(\d+) 0 R/g)].map((m) => +m[1]); const count = +sayfa.match(/\/Count (\d+)/)[1];
  assert.equal(kids.length, count);
  const sayfalar = kids.map((k) => {
    const p = nesne(k); assert.match(p, /\/Type \/Page \/Parent 2 0 R/);
    const mb = p.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/).slice(1).map(Number);
    const im = +p.match(/\/Im0 (\d+) 0 R/)[1], ic = +p.match(/\/Contents (\d+) 0 R/)[1];
    const c = nesne(ic), cl = +c.match(/\/Length (\d+)/)[1], cs = c.slice(c.indexOf("stream\n") + 7, c.indexOf("\nendstream"));
    assert.equal(cs.length, cl, "içerik akışı uzunluğu"); assert.equal(cs, `q ${mb[0]} 0 0 ${mb[1]} 0 0 cm /Im0 Do Q`);
    const g = nesne(im), gl = +g.match(/\/Length (\d+)/)[1], gs = g.slice(g.indexOf(">>\nstream\n") + 10, g.lastIndexOf("\nendstream"));
    assert.equal(gs.length, gl, "görüntü akışı uzunluğu");
    return { mb, w: +g.match(/\/Width (\d+)/)[1], h: +g.match(/\/Height (\d+)/)[1], cs: g.match(/\/ColorSpace (\/\w+)/)[1], filtre: g.match(/\/Filter (\/\w+)/)[1], bayt: gs, dec: /\/Decode \[1 0 1 0 1 0 1 0\]/.test(g) };
  });
  return { N, count, sayfalar, bilgi: nesne(3) };
}

/* ---------- kurgu-degis vm ortamı ---------- */
function kdOrtam({ n = 7, en = false, tek = false, aspect = "4:5", jpegNull = false, cizimKir = false, indirKir = false, motorEski = false, kir = 0 } = {}) {
  const K = { toast: [], durum: [], not: [], hata: [], indir: [], mesgul: [], cizim: [], tuval: [], canli: 0, enCok: 0, q: [] };
  const st = { mesgul: false, slayt: 2, sahneler: Array.from({ length: n }, (_, i) => ({ text: "s" + i })), oynat: null };
  let kirKalan = kir;
  const doc = {
    createElement(tag) {
      assert.equal(tag, "canvas");
      let w = 0, h = 0, canli = false;
      const cv = {
        get width() { return w; }, set width(v) { w = v; guncel(); }, get height() { return h; }, set height(v) { h = v; guncel(); },
        getContext: () => ({ fillStyle: "", fillRect() {}, canvas: cv }),
        toBlob(cb, tip, q) { K.q.push([tip, q]); const W = w, H = h; setTimeout(() => cb(jpegNull || (kirKalan > 0 && kirKalan--) ? null : new Blob([jpeg(W, H)], { type: tip })), 1); },
      };
      function guncel() { const c = w > 0 && h > 0; if (c && !canli) { K.canli++; K.enCok = Math.max(K.enCok, K.canli); } if (!c && canli) K.canli--; canli = c; }
      K.tuval.push(cv); return cv;
    },
  };
  const aspects = { "9:16": [1080, 1920], "1:1": [1080, 1080], "4:5": [1080, 1350], "16:9": [1920, 1080] };
  const M = motorEski ? { ready: () => Promise.resolve(), aspects, exportPng() {}, exportAllPng() {} } : {
    ready: () => Promise.resolve(), aspects,
    drawSlide(c, p, i) { if (cizimKir) throw new Error("Bir <b>şey</b> oldu"); K.cizim.push([i, c.canvas.width, c.canvas.height, p.aspect]); },
    exportPng: () => Promise.resolve(new Blob(["png"])), exportAllPng: () => Promise.resolve([]), videoFormat: () => null,
  };
  const KEapi = {
    aktarNot: (m, tur) => K.not.push([m || "", tur || ""]),
    aktarHata: (b, m, kod, fn, odak) => K.hata.push({ b: b || "", m, kod, fn, odak }),
    mesgul: (x) => { st.mesgul = x; K.mesgul.push(x); }, hataMetni: () => "x", ilerleYaz() {}, sure() {}, yerelBirak() {}, vidSekmeVar() {},
    bildir: (m) => K.toast.push(m),
  };
  const ctx = { T: en ? TEN : T, EN: en, VID: false, MOD: "gorsel", d: doc, st, M, KE: KEapi, R: { pdfB: { id: "pdf" }, pngB: { id: "png" }, hepsiB: { id: "hepsi" } },
    S: { toast: (m) => K.toast.push("S:" + m), durum: (m) => K.durum.push(m) }, tekMi: () => tek,
    proje: () => ({ aspect, scenes: st.sahneler }), slug: () => "sepet", iki: (x) => ("0" + x).slice(-2), bekle: () => Promise.resolve(), sahneNo: () => 0,
    indir: (b, ad) => { if (indirKir) throw new Error("x"); K.indir.push({ b, ad }); }, tekil: (i) => (i + 1) + ". slayt" };
  const window = {};
  vm.runInNewContext(KD, { window, Promise, Blob, Uint8Array, FileReader: undefined, AbortController, setTimeout, clearTimeout, document: doc });
  const api = window.ckModul["kurgu-degis"].kur(ctx);
  return { api, K, st, ctx };
}
const bitir = async (o) => { for (let i = 0; i < 200 && (o.K.mesgul.length < 2); i++) await bekle(2); await bekle(5); };

/* ---------- a) PDF yazıcı ---------- */
test("a1) pdfYap: her slayt bir sayfa; xref ofsetleri, trailer ve startxref doğru; MediaBox slayt oranında (1 px = 0,75 pt); görüntü /DCTDecode baytları aynen", async () => {
  const { api } = kdOrtam();
  const j1 = jpeg(1080, 1350), j2 = jpeg(1080, 1350, { dolgu: 90 }), j3 = jpeg(1080, 1350, { dolgu: 7 });
  const b = api.pdfYap([j1, j2, j3].map((u) => ({ jpg: new Blob([u], { type: "image/jpeg" }), w: 1080, h: 1350, n: 3 })));
  assert.equal(b.type, "application/pdf");
  const s = await latin(b); const p = pdfOku(s);
  assert.equal(p.count, 3); assert.equal(p.N, 3 + 3 * 3 + 1, "katalog + sayfa ağacı + bilgi + sayfa başına 3 nesne + 0");
  for (const [i, x] of p.sayfalar.entries()) {
    assert.deepEqual(x.mb, [810, 1012.5]); assert.equal(x.w, 1080); assert.equal(x.h, 1350); assert.equal(x.cs, "/DeviceRGB"); assert.equal(x.filtre, "/DCTDecode");
    assert.equal(x.bayt, Buffer.from([j1, j2, j3][i]).toString("latin1"), "JPEG baytları değişmeden gömülü");
  }
  assert.match(p.bilgi, /\/Producer \(Social Media Corner\)/);
  assert.equal(b.size, Buffer.byteLength(s, "latin1"));
});

test("a2) pdfYap: tek sayfa ve öteki oranlar (9:16, 1:1, 16:9); gri ve CMYK JPEG renk uzayı", async () => {
  const { api } = kdOrtam();
  for (const [w, h, pw, ph] of [[1080, 1920, 810, 1440], [1080, 1080, 810, 810], [1920, 1080, 1440, 810], [1080, 1350, 810, 1012.5]]) {
    const p = pdfOku(await latin(api.pdfYap([{ jpg: new Blob([jpeg(w, h)]), w, h, n: 3 }])));
    assert.equal(p.count, 1); assert.deepEqual(p.sayfalar[0].mb, [pw, ph]); assert.equal(p.sayfalar[0].w, w);
  }
  const g = pdfOku(await latin(api.pdfYap([{ jpg: new Blob([jpeg(10, 10, { n: 1 })]), w: 10, h: 10, n: 1 }, { jpg: new Blob([jpeg(10, 10, { n: 4 })]), w: 10, h: 10, n: 4 }])));
  assert.equal(g.sayfalar[0].cs, "/DeviceGray"); assert.equal(g.sayfalar[1].cs, "/DeviceCMYK"); assert.equal(g.sayfalar[1].dec, true, "Adobe CMYK ters çözülür");
});

test("a3) jpegBilgi: SOI denetimi, APP/DQT atlanır, SOF0/SOF2'den boyut + bileşen; JPEG değilse ya da SOF yoksa null", () => {
  const { api } = kdOrtam();
  assert.deepEqual({ ...api.jpegBilgi(jpeg(1080, 1350)) }, { w: 1080, h: 1350, n: 3 });
  assert.deepEqual({ ...api.jpegBilgi(jpeg(1920, 1080, { sof: 0xc2, n: 1 })) }, { w: 1920, h: 1080, n: 1 }, "progresif");
  assert.equal(api.jpegBilgi(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0])), null, "PNG");
  assert.equal(api.jpegBilgi(new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 8, 1, 1, 0, 0, 0x3f, 0])), null, "SOF'suz");
  assert.equal(api.jpegBilgi(new Uint8Array([0xff, 0xd8])), null); assert.equal(api.jpegBilgi(null), null);
  const dht = jpeg(64, 32); const ara = new Uint8Array([...dht.slice(0, 20), 0xff, 0xc4, 0x00, 0x04, 0x00, 0x00, ...dht.slice(20)]);
  assert.deepEqual({ ...api.jpegBilgi(ara) }, { w: 64, h: 32, n: 3 }, "DHT (C4) SOF sayılmaz");
});

/* ---------- b) pdfAktar akışı ---------- */
test("b1) pdfAktar: slaytlar sırayla, aynı anda tek tuval (bitince width=0), JPEG 0.9; ilerleme yalnız aktarNot ('PDF hazırlanıyor… 3/7'), başlangıç bir kez S.durum, başarı yalnız bildirimde", async () => {
  const o = kdOrtam(); o.api.pdfAktar(); await bitir(o);
  assert.deepEqual(o.K.cizim.map((x) => x[0]), [0, 1, 2, 3, 4, 5, 6]); assert.ok(o.K.cizim.every((x) => x[1] === 1080 && x[2] === 1350), "tuval oran boyutunda (exportPng ile aynı)");
  assert.equal(o.K.enCok, 1, "aynı anda tek tuval"); assert.equal(o.K.canli, 0, "tüm tuvaller bırakıldı"); assert.ok(o.K.tuval.every((c) => c.width === 0 && c.height === 0));
  assert.ok(o.K.q.every((x) => x[0] === "image/jpeg" && x[1] === 0.9));
  const notlar = o.K.not.map((x) => x[0]);
  assert.equal(notlar[0], "7 sayfalık PDF hazırlanıyor…"); assert.ok(notlar.includes("PDF hazırlanıyor… 3/7") && notlar.includes("PDF hazırlanıyor… 7/7"), notlar.join(","));
  assert.equal(notlar.at(-1), "", "bitince boşalır"); assert.ok(o.K.not.every((x) => x[1] === ""), "ton yok");
  assert.deepEqual(o.K.durum, ["7 sayfalık PDF hazırlanıyor…", ""], "tek canlı duyuru: başlangıç; bitince bekleyen duyuru iptal (inceleme)");
  assert.equal(o.K.indir.length, 1); assert.equal(o.K.indir[0].ad, "smc-sepet.pdf"); assert.equal(o.K.indir[0].b.type, "application/pdf");
  const p = pdfOku(await latin(o.K.indir[0].b)); assert.equal(p.count, 7);
  assert.match(o.K.toast[0], /^PDF indirmesi başladı: 7 sayfa, \d+ KB\.$/); assert.equal(o.K.toast.length, 1);
  assert.deepEqual(o.K.mesgul, [true, false]); assert.equal(o.K.hata[0].b, "", "önceki hata kutusu gizlenir"); assert.equal(o.K.hata.length, 1);
});

test("b2) EN metinleri; tek görselde 1 sayfa, sayaçsız ilerleme ve tekil bildirim; oran 9:16 sayfası 810×1440", async () => {
  const e = kdOrtam({ en: true }); e.api.pdfAktar(); await bitir(e);
  assert.deepEqual(e.K.durum, ["Preparing a 7-page PDF…", ""]); assert.ok(e.K.not.some((x) => x[0] === "Preparing the PDF… 3/7"));
  assert.match(e.K.toast[0], /^PDF download started: 7 pages, \d+ KB\.$/);
  const t = kdOrtam({ tek: true, n: 1 }); t.api.pdfAktar(); await bitir(t);
  assert.deepEqual(t.K.durum, ["PDF hazırlanıyor…", ""], "inceleme: tek sayfa 40 ms'den önce biterse başlangıç duyurusu bildirimden sonra okunmasın"); assert.deepEqual(t.K.not.map((x) => x[0]), ["PDF hazırlanıyor…", ""], "tek görselde sayaç yok");
  assert.equal(t.K.indir[0].ad, "smc-sepet.pdf", "tek görselde de PNG kalıbı (smc-<ad>)"); assert.match(t.K.toast[0], /^PDF indirmesi başladı \(\d+ KB\)\.$/);
  assert.equal(pdfOku(await latin(t.K.indir[0].b)).count, 1);
  const te = kdOrtam({ tek: true, n: 1, en: true }); te.api.pdfAktar(); await bitir(te); assert.match(te.K.toast[0], /^PDF download started \(\d+ KB\)\.$/); assert.deepEqual(te.K.durum, ["Preparing the PDF…", ""]);
  const d = kdOrtam({ aspect: "9:16", n: 2 }); d.api.pdfAktar(); await bitir(d);
  const p = pdfOku(await latin(d.K.indir[0].b)); assert.deepEqual(p.sayfalar[0].mb, [810, 1440]); assert.equal(p.sayfalar[1].h, 1920);
  const b = kdOrtam({ aspect: "yok", n: 1 }); b.api.pdfAktar(); await bitir(b); assert.equal(pdfOku(await latin(b.K.indir[0].b)).sayfalar[0].h, 1920, "geçersiz oran motor gibi 9:16");
});

test("b3) boyut metni: 1 MB altı KB, üstü virgüllü MB (EN noktalı); meşgulken ikinci tık yok sayılır", async () => {
  assert.ok(KD.includes("boyut=mb<1?Math.max(1,Math.round(b.size/1024))+' KB':(EN?mb.toFixed(1):mb.toFixed(1).replace('.',','))+' MB'"));
  const o = kdOrtam(); o.api.pdfAktar(); o.api.pdfAktar(); await bitir(o); assert.equal(o.K.indir.length, 1); assert.deepEqual(o.K.mesgul, [true, false]);
});

test("b4) inceleme: başarı dalı bekleyen başlangıç duyurusunu bildirimden ÖNCE iptal eder (S.durum(''); ck-duyuru 40 ms gecikmeli, tek sayfa daha hızlı biter)", async () => {
  const g = KD.slice(KD.indexOf("function pdfAktar("), KD.indexOf("/* ---- görsel değiştir penceresi"));
  const i = g.indexOf("S.durum('');hazir=true"), j = g.indexOf("bildir(tk?");
  assert.ok(i > 0 && j > i, "S.durum('') bildirimden önce");
  const sira = []; const o = kdOrtam({ tek: true, n: 1 });
  const d0 = o.K.durum.push.bind(o.K.durum), t0 = o.K.toast.push.bind(o.K.toast);
  o.K.durum.push = (m) => { sira.push("durum:" + m); return d0(m); }; o.K.toast.push = (m) => { sira.push("toast"); return t0(m); };
  o.api.pdfAktar(); await bitir(o);
  assert.deepEqual(sira, ["durum:PDF hazırlanıyor…", "durum:", "toast"]);
});

/* ---------- c) hatalar ---------- */
test("c1) JPEG oluşmazsa pdf_hata: tek kutu (başlık + neden + kod + Yeniden dene → pdfAktar), odak R.pdfB; bildirim ve indirme yok; tuvaller bırakılır", async () => {
  const o = kdOrtam({ jpegNull: true }); o.api.pdfAktar(); await bitir(o);
  const h = o.K.hata.at(-1);
  assert.equal(h.b, "PDF oluşturulamadı."); assert.equal(h.m, "Tarayıcı slaytları PDF’e çeviremedi."); assert.equal(h.kod, "pdf_hata");
  assert.equal(h.fn, o.api.pdfAktar); assert.equal(h.odak.id, "pdf"); assert.deepEqual(o.K.toast, []); assert.deepEqual(o.K.indir, []);
  assert.equal(o.K.not.at(-1)[0], "", "ilerleme notu temizlenir"); assert.deepEqual(o.K.mesgul, [true, false]); assert.equal(o.K.canli, 0);
  assert.deepEqual(o.K.durum, ["7 sayfalık PDF hazırlanıyor…"], "hata duyurusu aktarHata'da (bir kez)");
  const e = kdOrtam({ jpegNull: true, en: true }); e.api.pdfAktar(); await bitir(e); assert.equal(e.K.hata.at(-1).b, "Couldn’t create the PDF."); assert.equal(e.K.hata.at(-1).m, "Your browser couldn’t turn the slides into a PDF.");
  const t = kdOrtam({ jpegNull: true, tek: true, n: 1 }); t.api.pdfAktar(); await bitir(t); assert.equal(t.K.hata.at(-1).m, "Tarayıcı görseli PDF’e çeviremedi.");
});

test("c2) çizim hatası / eski motor (drawSlide yok) → pdf_hata, ham metin yok; indirme başlamazsa indir_hata; Yeniden dene başarıya götürür", async () => {
  const c = kdOrtam({ cizimKir: true }); c.api.pdfAktar(); await bitir(c);
  assert.equal(c.K.hata.at(-1).kod, "pdf_hata"); assert.ok(!/şey|oldu/.test(JSON.stringify(c.K.hata)), "ham hata metni gösterilmez");
  const m = kdOrtam({ motorEski: true }); m.api.pdfAktar(); await bitir(m); assert.equal(m.K.hata.at(-1).kod, "pdf_hata"); assert.deepEqual(m.K.mesgul, [true, false]);
  const y = kdOrtam({ indirKir: true }); y.api.pdfAktar(); await bitir(y);
  const yh = y.K.hata.at(-1); assert.equal(yh.b, "PDF indirmesi başlatılamadı."); assert.equal(yh.m, "Dosya hazırdı ama tarayıcı indirmeyi başlatmadı."); assert.equal(yh.kod, "indir_hata");
  assert.equal(yh.fn, y.api.pdfAktar); assert.deepEqual(y.K.toast, []);
  const r = kdOrtam({ kir: 1 }); r.api.pdfAktar(); await bitir(r); const rh = r.K.hata.at(-1); assert.equal(rh.kod, "pdf_hata");
  r.K.mesgul.length = 0; rh.fn(); await bitir(r); assert.equal(r.K.indir.length, 1, "Yeniden dene PDF'i indirir"); assert.equal(r.K.hata.at(-1).b, "");
});

/* ---------- d) KE: İndir ▾ ---------- */
class E {
  constructor(tag, doc, cls) { this.tagName = String(tag).toUpperCase(); this.doc = doc; this.className = cls || ""; this.cocuk = []; this.attrs = {}; this.hidden = false; this.parentNode = null; this.dinle = {}; this._t = ""; this.id = ""; }
  get textContent() { return this._t + this.cocuk.map((c) => c.textContent).join(""); }
  set textContent(v) { this._t = String(v == null ? "" : v); this.cocuk = []; }
  get isConnected() { let x = this; while (x.parentNode) x = x.parentNode; return x === this.doc.body; }
  get classList() { const e = this; return { add: (...c) => { for (const k of c) if (!e.sinifVar(k)) e.className = (e.className + " " + k).trim(); }, remove: (...c) => { e.className = e.className.split(/\s+/).filter((x) => !c.includes(x)).join(" "); }, toggle: (k, v) => { if (v === undefined ? !e.sinifVar(k) : v) e.classList.add(k); else e.classList.remove(k); }, contains: (k) => e.sinifVar(k) }; }
  sinifVar(k) { return this.className.split(/\s+/).includes(k); }
  appendChild(c) { if (c.parentNode) c.parentNode.cocuk = c.parentNode.cocuk.filter((x) => x !== c); c.parentNode = this; this.cocuk.push(c); return c; }
  insertBefore(c, ref) { if (!ref) return this.appendChild(c); c.parentNode = this; this.cocuk.splice(this.cocuk.indexOf(ref), 0, c); return c; }
  get firstChild() { return this.cocuk[0] || null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  click() { (this.dinle.click || []).forEach((f) => f({ target: this })); }
  focus() { this.doc.activeElement = this; }
  contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; }
  closest(sel) { const k = sel.replace(/^\./, ""); let x = this; while (x) { if (x.sinifVar && x.sinifVar(k)) return x; x = x.parentNode; } return null; }
  hepsi() { return this.cocuk.flatMap((c) => [c, ...c.hepsi()]); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) { const k = sel.replace(/^\./, ""); return this.hepsi().filter((e) => e.sinifVar(k)); }
}
const pasif = (b, x) => { if (!b) return; if (x) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled"); };
const pasifMi = (b) => b.getAttribute("aria-disabled") === "true";
function keOrtam({ tek = false, en = false, kit = true, n = 7 } = {}) {
  const doc = { activeElement: null }; doc.body = new E("body", doc); doc.createElement = (t) => new E(t, doc); doc.createElementNS = (ns, t) => new E(t, doc);
  const K = { aktar: [], durum: [] };
  const window = { addEventListener() {}, Studyo: {} }; if (kit) window.ck = { baslat() {}, toast() { return { el: new E("div", doc), kapat() {} }; } };
  const eylem = new E("div", doc, "kr-eylem"); doc.body.appendChild(eylem);
  const st = { mesgul: false, slayt: 0, sahneler: Array.from({ length: n }, (_, i) => ({ text: "s" + i })) };
  const ctx = { T: en ? TEN : T, EN: en, VID: false, MOD: "gorsel", d: doc, st, tekMi: () => tek, el: (t, c, m) => { const e = new E(t, doc, c); if (m != null) e.textContent = m; return e; },
    dugme: (cls, ik, m) => { const b = new E("button", doc, "btn " + cls); if (m) b.appendChild(new E("span", doc)).textContent = m; return b; }, ikon: (ad) => { const s = new E("svg", doc, "ikon"); s.ad = ad; return s; },
    pasif, pasifMi, dby() {}, nedenP() {}, S: { toast() {}, durum: (m) => K.durum.push(m), kopyala() {} }, M: { videoFormat: () => null }, R: { eylem, liste: new E("ol", doc), ekle: new E("button", doc) },
    aktar: (fn) => K.aktar.push(fn), listeKur() {}, guncelle() {}, oynatYaz() {}, slaytGit() {}, sahneyeGit() {}, tekil: (i) => (i + 1) + ". slayt", kaynakMetni: () => "", AZ: false, vidBirak() {}, varlikBirak() {},
    stokVar: () => true, denemeDurum: () => "", MESGUL_NEDEN: "", kutDurum: () => false, marka: {}, $: () => null };
  class MO { observe() {} disconnect() {} }
  vm.runInNewContext(KE, { window, document: doc, MutationObserver: MO, URL: { revokeObjectURL() {} }, Promise, setTimeout, clearTimeout });
  const api = window.Studyo.kurguEk(ctx);
  const g = api.indirKur(); eylem.appendChild(g); doc.body.appendChild(api.aktarKur());
  return { api, ctx, doc, K, g };
}

test("d1) karusel: ana 'İndir · PDF' → pdfAktar (tek birincil, amber yalnız orada); ▾ menüsü PDF + 'Tüm slaytlar (PNG)' + 'Bu slayt (PNG)', iki satırlı (gk2ux5); R.pdfB ana", () => {
  const o = keOrtam(); const [ana, ok, p] = o.g.cocuk;
  assert.equal(ana.getAttribute("data-birincil"), ""); assert.ok(ana.sinifVar("btn-ana")); assert.ok(ok.sinifVar("btn-cizgi") && !ok.sinifVar("btn-ana")); assert.equal(ok.hidden, false);
  assert.equal(ana.textContent, "İndirPDF"); assert.equal(ana.getAttribute("aria-label"), "İndir, tüm slaytlar: PDF, 7 sayfa");
  const og = p.querySelectorAll("ck-acilir__oge"); assert.deepEqual(og.map((x) => [x.getAttribute("data-indir"), x.textContent]), [["pdf", "PDFtek dosya, LinkedIn belgesi için"], ["hepsi", "Tüm slaytlar (PNG)7 dosya, Instagram için"], ["tek", "Bu slayt (PNG)1. slayt"]]);
  ana.click(); og.forEach((x) => x.click()); assert.deepEqual(o.K.aktar, ["pdfAktar", "pdfAktar", "hepsiAktar", "pngAktar"]);
  assert.equal(o.ctx.R.pdfB, ana); assert.equal(o.ctx.R.indirB, ana); assert.equal(o.ctx.R.hepsiB, og[1]); assert.equal(o.ctx.R.pngB, og[2]);
  assert.equal(o.doc.body.querySelectorAll("btn-ana").length, 1, "tek btn-ana");
  const e = keOrtam({ en: true }); assert.equal(e.g.cocuk[0].getAttribute("aria-label"), "Download, all slides: PDF, 7 pages");
  assert.deepEqual(e.g.cocuk[2].querySelectorAll("ck-acilir__oge").map((x) => x.textContent), ["PDFone file, for a LinkedIn document", "All slides (PNG)7 files, for Instagram", "This slide (PNG)slide 1"]);
  assert.equal(keOrtam({ n: 1 }).g.cocuk[0].getAttribute("aria-label").endsWith("PDF, 1 sayfa"), true);
  assert.equal(keOrtam({ n: 1, en: true }).g.cocuk[0].getAttribute("aria-label"), "Download, all slides: PDF, 1 page");
});

test("d2) tek görsel: ana 'İndir · PNG' → pngAktar; ▾ görünür, menüde PNG ve PDF (gk2ux5) → pngAktar / pdfAktar; R.pngB ana, R.pdfB öğe; Yeniden dene odağı ▾", () => {
  const o = keOrtam({ tek: true, n: 1 }); const [ana, ok, p] = o.g.cocuk;
  assert.equal(ana.textContent, "İndirPNG"); assert.equal(ana.getAttribute("aria-label"), "İndir, PNG"); assert.equal(ok.hidden, false); assert.equal(o.g.sinifVar("kr-indir-g--tek"), false);
  const og = p.querySelectorAll("ck-acilir__oge"); assert.deepEqual(og.map((x) => [x.getAttribute("data-indir"), x.textContent, x.cocuk[0].ad]), [["tek", "PNGtek görsel", "resim"], ["pdf", "PDFtek sayfa", "belge"]]);
  ana.click(); og[1].click(); assert.deepEqual(o.K.aktar, ["pngAktar", "pdfAktar"]); assert.equal(o.doc.activeElement, ok, "öğe seçilince odak ▾'ya");
  assert.equal(o.ctx.R.pngB, ana); assert.equal(o.ctx.R.pdfB, og[1]); assert.equal(o.ctx.R.hepsiB, undefined, "tek görselde 'Tüm slaytlar' yok");
  o.api.aktarHata("PDF oluşturulamadı.", "", "pdf_hata", () => {}, o.ctx.R.pdfB); o.doc.body.querySelector("kr-aktar-yeniden").click(); assert.equal(o.doc.activeElement, ok);
  const e = keOrtam({ tek: true, n: 1, en: true }); assert.deepEqual(e.g.cocuk[2].querySelectorAll("ck-acilir__oge").map((x) => x.textContent), ["PNGsingle image", "PDFone page"]); assert.equal(e.g.cocuk[0].getAttribute("aria-label"), "Download, PNG");
  const z = keOrtam({ tek: true, n: 1, kit: false }); assert.equal(z.g.cocuk[1].hidden, true); assert.ok(z.g.sinifVar("kr-indir-g--tek")); z.g.cocuk[0].click(); assert.deepEqual(z.K.aktar, ["pngAktar"]);
});

test("d3) meşgulken ana parça aria-busy, ▾ ve tüm menü öğeleri (PDF dahil) pasif; bitince geri", () => {
  for (const tek of [false, true]) {
    const o = keOrtam({ tek, n: tek ? 1 : 7 }); const [ana, ok, p] = o.g.cocuk; const og = p.querySelectorAll("ck-acilir__oge");
    o.api.mesgul(true); assert.equal(ana.getAttribute("aria-busy"), "true"); assert.ok(pasifMi(ana) && pasifMi(ok) && og.every(pasifMi));
    o.api.mesgul(false); assert.equal(ana.getAttribute("aria-busy"), null); assert.ok(!pasifMi(ana) && !pasifMi(ok) && !og.some(pasifMi));
  }
  assert.ok(KE.includes("[ctx.R.videoB,ctx.R.pngB,ctx.R.hepsiB,ctx.R.pdfB,ctx.R.indirB,ctx.R.anaOge,ctx.R.indirOk].filter(function(b,i,a){return b&&a.indexOf(b)===i})"), "aynı düğme iki kez işlenmez");
});

/* ---------- e) KU + Video ---------- */
test("e1) KU: Görsel'de alttaki bilgi satırı yok (dalga3c: ölçü önizlemenin üstünde); belge simgesi; MV kurgu-degis f9", () => {
  assert.ok(KU.includes("if(!VID){R.aktarBilgi.textContent='';R.aktarBilgi.hidden=true;"), "dalga3c: menüyle ve ölçüyle tekrar eden satır yok");
  assert.ok(!KU.includes("dosyalar sırayla iner"), "ana tık artık PNG dizisi değil");
  assert.ok(KU.includes("  belge:'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',\n"));
  assert.ok(KU.includes("var MV={'kurgu-degis.js':'f29',"));
  assert.ok(KU.includes("ctx.aktar=function(fn){if(sesliMi())sesCtx();tembel('kurgu-degis.js',kapOf(R.aktarBilgi),function(m){m[fn]()},KE.hazirlik)};"), "pdfAktar aynı tembel yoldan");
});

test("e2) Video: kvux13'ten beri bölünmüş İndir (ana tık video, ▾ 'Bu kare (PNG)'); PDF yalnız Görsel'de", () => {
  const s = KU.slice(KU.indexOf("function eylemKur(){"), KU.indexOf("\n}\n", KU.indexOf("function eylemKur(){")));
  assert.ok(s.includes("  ey.appendChild(indirKur());") && !s.includes("if(!VID)ey.appendChild(indirKur());"), "bölünmüş İndir iki sayfada (kvux13)");
  const vl = KE.slice(KE.indexOf("var VINDIR=["), KE.indexOf("];", KE.indexOf("var VINDIR=[")));
  assert.ok(vl.includes("{id:'video',fn:'videoAktar',ref:'videoB'}") && vl.includes("{id:'kare',fn:'pngAktar',ref:'pngB',ikon:'resim',ad:T('Bu kare (PNG)','This frame (PNG)')}"));
  const ak = KE.slice(KE.indexOf("function aktarKur(){"), KE.indexOf("function aktarNot("));
  assert.ok(!/PDF|pdf/.test((vl + ak).replace(/\/\*[\s\S]*?\*\//g, "")), "Video seçeneklerinde ve durum bloğunda PDF yok");
  assert.ok(KD.includes("function videoAktar(gecti){\n  if(ctx.st.mesgul)return;\n  aktarHata('');"), "videoAktar aynı");
});

test("e3) KC: İndir grubu kendi katmanında (kit --ck-z-ic; isolation korunur) → iki öğeli menü film şeridinin kareleri altında kalmaz; brif çubuğunun altında", () => {
  assert.ok(KC.includes("body:is([data-studyo=video],[data-studyo=gorsel]) .kr-indir-g{display:flex;flex:1 1 var(--s-px200);min-width:0;isolation:isolate;z-index:var(--ck-z-ic)}"));
  assert.ok(KC.includes(".kr-kare{position:relative;"), "şerit kareleri konumlu (sorunun kaynağı)");
  const zi = +oku("assets/tokens.css").match(/--ck-z-ic:(\d+)/)[1], zb = +oku("kit/tokens.css").match(/--ck-z-bar: ?(\d+)/)[1]; assert.ok(zi >= 1 && zi < zb, zi + " < " + zb);
});

/* ---------- f) kaynak ---------- */
test("f1) kaynak: CSP uyumu, ağ/kütüphane/sunucu yok, motor değişmedi; PNG yolları ve kodları aynı", () => {
  const pdf = KD.slice(KD.indexOf("/* gkux17 (K2"), KD.indexOf("/* ---- görsel değiştir"));
  const kod = pdf.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(!/innerHTML|insertAdjacentHTML|\.style\.|setAttribute\('style'|fetch\(|XMLHttpRequest|import\(|importScripts|new Worker|eval\(|Function\(/.test(kod), "DOM dizesi, satır içi stil, ağ ya da dış kod yok");
  assert.ok(kod.includes("ctx.M.drawSlide(c,p,i)") && kod.includes("'image/jpeg',PDF_JPEG_Q") && kod.includes("var PDF_PT=0.75,PDF_JPEG_Q=0.9;"));
  assert.ok(kod.includes("cv.toBlob(function(b){cv.width=0;cv.height=0;"), "tuval hemen bırakılır");
  assert.ok(kod.includes("b.slice(0,65536)"), "JPEG'in yalnız başı okunur (büyük ArrayBuffer yok)");
  assert.ok(kod.includes("'pdf_hata',pdfAktar,ctx.R.pdfB") && kod.includes("'indir_hata',pdfAktar,ctx.R.pdfB"));
  assert.ok(kod.includes("indir(b,ad)") && kod.includes("ad='smc-'+slug()+'.pdf'"));
  const motor = oku("assets/studyo-motor.js");
  assert.ok(motor.includes("function drawSlide(ctx, project, index) { renderFrame(ctx, norm(project), 0, index || 0); }") && motor.includes("renderFrame(cv.getContext('2d'), P, 0, index || 0);"), "drawSlide = exportPng çizimi");
  assert.ok(/drawSlide: drawSlide,/.test(motor) && /aspects: aspects,/.test(motor));
  assert.ok(KD.includes("pngKod(e),function(){pngAktar(i)},ctx.R.pngB,") && KD.includes("'indir_hata',hepsiAktar,ctx.R.hepsiB,"), "gkux7 PNG kodları aynı");
});

/* ---------- g) ?v ---------- */
test("g1) ?v: studyo-kurgu.js f45 (kvux2), studyo-kurgu-ek.js f15, studyo-kurgu.css f17 (Görsel + Video, TR + EN; inceleme sonrası bir kez daha), tembel kurgu-degis.js f10; eski sürüm hiçbir HTML'de yok; motor f8 aynı", () => {
  const V = { "studyo-kurgu.js": ["f108", "f107", "f106", "f105", "f104", "f103", "f102", "f101", "f100", "f99", "f96", "f95", "f94", "f93", "f92", "f91", "f90", "f89", "f88", "f87", "f86", "f85", "f84", "f83", "f82", "f81", "f80", "f79", "f78", "f77", "f76", "f75", "f74", "f73", "f72", "f71", "f70", "f69", "f68", "f67", "f66", "f65", "f64", "f63", "f60", "f59", "f58", "f57", "f56", "f55", "f54", "f53", "f52", "f51", "f50", "f49", "f48", "f47", "f46", "f45", "f44", "f43", "f42", "f41"], "studyo-kurgu-ek.js": ["f55", "f54", "f53", "f52", "f51", "f50", "f49", "f48", "f47", "f46", "f45", "f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34", "f33", "f32", "f27", "f26", "f25", "f24", "f23", "f22", "f21", "f20", "f19", "f18", "f17", "f16", "f15", "f14", "f13"], "studyo-kurgu.css": ["f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34", "f33", "f32", "f31", "f30", "f29", "f28", "f27", "f24", "f23", "f22", "f21", "f20", "f19", "f18", "f17", "f16", "f15"] };
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const say = {};
  for (const p of html) {
    const h = oku(p);
    for (const [f, [y, ...es]] of Object.entries(V)) {
      const q = f.replace(/\./g, "\\.");
      for (const e of es) assert.equal((h.match(new RegExp(`/assets/${q}\\?v=${e}"`, "g")) || []).length, 0, `${p} ${f} eski ${e}`);
      const tum = (h.match(new RegExp(`/assets/${q}\\?v=`, "g")) || []).length, yeni = (h.match(new RegExp(`/assets/${q}\\?v=${y}"`, "g")) || []).length;
      assert.equal(tum, yeni, `${p} ${f}`); say[f] = (say[f] || 0) + yeni;
    }
    if (/studyo-motor\.js\?v=/.test(h)) assert.match(h, /studyo-motor\.js\?v=f12"/, p);
  }
  assert.equal(say["studyo-kurgu.js"], 4); assert.equal(say["studyo-kurgu-ek.js"], 4); assert.equal(say["studyo-kurgu.css"], 4);
  assert.ok(KU.includes("var MV={'kurgu-degis.js':'f29',") && !/'kurgu-degis\.js':'f[89]'/.test(KU));
});
