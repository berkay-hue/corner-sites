// node --test src/aivideo-f12-8.test.mjs — F12-8a: yaratıcı geçiş örtüsü tepe 0.45; "Sahneye git" geçiş ortasına değil
// geçişin bittiği kareye iner (E18). Motor gecisKare'yi dışa açar; aivideo.js sahneyeGit onu kullanır ve sahne içinde kalır.
// F12-8d: k3 istem sadeleşmesi (av-sahne10-y) + kodDenetim sayaçları (yalnız günlük; kod reddedilmez).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire, registerHooks } from "node:module";

registerHooks({ resolve(spec, ctx, next) {
  if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
  if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
  return next(spec, ctx); } });
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };
const SH = await import("./aivideo-sahne.js");
const SI = await import("./aivideo-sahne-istem.js");
const GD = createRequire(import.meta.url)("./aivideo-gorsel-dil.js");

const req = createRequire(import.meta.url);
const M = req("../../sites/app.socialmediacorner.co/assets/aivideo-motor.js");
const KAYNAK = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/aivideo.js", import.meta.url), "utf8");

test("F12-8a motor: GECIS_NOTR.tepe 0.45, gecisKare dışa açık ve kipe göre kare verir", () => {
  assert.equal(M.GECIS_NOTR.tepe, 0.45);
  assert.equal(M.GECIS_NOTR.kare, 8);
  assert.equal(typeof M.gecisKare, "function");
  const S = [{ gecis: "push" }, { gecis: "push" }, { gecis: "cut" }, { gecis: "flood" }, { gecis: "yok-boyle" }];
  // yaratıcı: cut/bilinmeyen 0, öteki her geçiş nötr 8 kare
  assert.deepEqual(S.map((_, i) => M.gecisKare(S, i, true)), [8, 8, 0, 8, 0]);
  // standart: paket geçişinin kendi süresi
  assert.deepEqual(S.map((_, i) => M.gecisKare(S, i, false)), [M.GECIS_KARE.push, M.GECIS_KARE.push, 0, M.GECIS_KARE.flood, 0]);
  assert.equal(M.gecisKare(S, 99, true), 0, "olmayan sahne");
});

/* sahneyeGit'i kaynaktan çıkarıp sahte bağımla çalıştırır → kareye() hangi kareyle çağrıldı */
function sahneyeGitKos(sahneler, K, n) {
  const m = KAYNAK.match(/function sahneyeGit\(n\)\{[^\n]*\}\}/);
  assert.ok(m, "sahneyeGit bulundu");
  let gidilen = null;
  const odak = [], liste = { children: K.map(() => ({ ac() { odak.push("ac"); }, querySelector: () => null })) };
  const fn = new Function("M", "P", "K", "liste", "oynatDur", "kareye", m[0] + "\nreturn sahneyeGit;")(
    M, { film: { sahneler } }, K, liste, () => {}, k => { gidilen = k; });
  fn(n);
  return { gidilen, odak };
}

test("F12-8a aivideo.js: sahneyeGit geçişin bittiği kareye iner, ilk sahnede 0, kısa sahnede sahne içinde kalır", () => {
  assert.match(KAYNAK, /function sahneyeGit\(n\)\{[^\n]*M\.gecisKare\(P\.film\.sahneler,n,/);
  const yar = [{ tur: "ozel", gecis: "push" }, { tur: "ozel", gecis: "push" }, { tur: "ozel", gecis: "cut" }, { tur: "ozel", gecis: "push" }];
  const K = [{ bas: 0, kare: 90 }, { bas: 90, kare: 90 }, { bas: 180, kare: 90 }, { bas: 270, kare: 5 }];
  assert.equal(sahneyeGitKos(yar, K, 0).gidilen, 0, "ilk sahnede geçiş yok (motor b.i > 0)");
  assert.equal(sahneyeGitKos(yar, K, 1).gidilen, 90 + M.GECIS_NOTR.kare, "yaratıcı: geçiş bitince");
  assert.equal(sahneyeGitKos(yar, K, 2).gidilen, 180, "cut: sahne başı");
  assert.equal(sahneyeGitKos(yar, K, 3).gidilen, 274, "kısa sahne: son karesine kıstırılır");
  // standart film (özel sahne yok): paket geçiş süresi
  const std = yar.map(s => ({ ...s, tur: "kinetic" }));
  assert.equal(sahneyeGitKos(std, K, 1).gidilen, 90 + M.GECIS_KARE.push);
  // tek özel sahne bile motorda yaratıcı kip (c.yaratici = some ozel)
  const karma = [{ tur: "kinetic", gecis: "push" }, { tur: "kinetic", gecis: "flood" }, { tur: "ozel", gecis: "push" }];
  assert.equal(sahneyeGitKos(karma, K, 1).gidilen, 90 + M.GECIS_NOTR.kare);
  // olmayan sahne: 0, hata yok
  assert.equal(sahneyeGitKos(yar, K, 9).gidilen, 0);
});

test("F12-8a ?v: motor f9, aivideo.js f24 (TR+EN)", () => {
  for (const y of ["ai-video.html", "en/ai-video.html"]) {
    const h = readFileSync(new URL("../../sites/app.socialmediacorner.co/" + y, import.meta.url), "utf8");
    assert.ok(h.includes('/assets/aivideo-motor.js?v=f9"'), y);
    assert.ok(h.includes('/assets/aivideo.js?v=f24"'), y);
  }
  assert.ok(KAYNAK.split("\n").length <= 900, "aivideo.js ≤ 900 satır");
});

// ======== F12-8d ========
const SIFIR = { ikonSay: 0, susSekil: 0, dokuYuksek: 0, alfaDusuk: 0, disAtama: 0, paletDisi: 0, ikonYok: 0 };

test("F12-8d kodDenetim: her sayaç kendi kalıbını sayar; kavramı anan metinde süs sayılmaz", () => {
  const k = "sahne(function(c,t,y){c.fillStyle=y.palet.bg;y.ikon(c,'qqqzzz',1,1,1);y.ikon(c,'roket',1,1,1,{renk:'vurgu'});y.sekil(c,'blob',1,1,2,2,{renk:'rgba(0,0,0,.2)'});y.doku(c,'gren',{yogunluk:0.3});c.globalAlpha=0.2;y.n=1;});";
  assert.deepEqual(SH.kodDenetim(k, "Hızlı kurulum"), { ikonSay: 2, susSekil: 1, dokuYuksek: 1, alfaDusuk: 1, disAtama: 1, paletDisi: 1, ikonYok: 1 });
  // metin "leke" anıyorsa blob süs değil
  assert.equal(SH.kodDenetim(k, "Leke bırakmaz").susSekil, 0);
  // damla yalnız "su"/"yağmur"/"damla" ile; "sunucu" su sayılmaz
  const d = "sahne(function(c,t,y){y.hacim(c,'damla',1,1,1,1);y.sekil(c,'yildiz',1,1,1,1);y.sekil(c,'daire',1,1,1,1);});";
  assert.equal(SH.kodDenetim(d, "Sunucu").susSekil, 2);
  assert.equal(SH.kodDenetim(d, "Su ve YILDIZ").susSekil, 0);
});

test("F12-8d kodDenetim: globalAlpha 1'e dönerse ya da restore varsa alfaDusuk 0; sahne dışı let + y alanı atamaları disAtama", () => {
  assert.equal(SH.kodDenetim("sahne(function(c,t,y){c.globalAlpha=0.3;c.fillRect(0,0,1,1);c.globalAlpha=1;});", "").alfaDusuk, 0);
  assert.equal(SH.kodDenetim("sahne(function(c,t,y){c.save();c.globalAlpha=.1;c.restore();});", "").alfaDusuk, 0);
  assert.equal(SH.kodDenetim("sahne(function(c,t,y){c.globalAlpha=0.5;});", "").alfaDusuk, 0, "0.5 düşük değil");
  const k = "let a=0;const b=1;sahne(function(c,t,y){let yerel=t*2;y.alan=3;y.sayac+=1;y.i++;});";
  assert.equal(SH.kodDenetim(k, "").disAtama, 5);
  assert.equal(SH.kodDenetim("sahne(function(c,t,y){let x=t;const k=y.w;});", "").disAtama, 0, "sahne içi yerel değişken serbest");
});

test("F12-8d kodDenetim: palet dışı renk yalnız 7 anahtar/mevcut/hex dışı dizge; doku ≤0.15 serbest; geçersiz giriş sıfır", () => {
  const k = "sahne(function(c,t,y){y.ikon(c,'ev',1,1,1,{renk:'vurguMetin'});y.sekil(c,'daire',1,1,1,1,{dolgu:'#fff',cizgi:'mevcut'});c.strokeStyle='#12ab34';c.fillStyle='red';y.egri(c,[],{iz:'mavi'});y.doku(c,'gren',{yogunluk:0.15});});";
  const d = SH.kodDenetim(k, "");
  assert.equal(d.paletDisi, 2);
  assert.equal(d.dokuYuksek, 0);
  for (const x of [undefined, null, 5, "", "x".repeat(12289)]) assert.deepEqual(SH.kodDenetim(x, "m"), SIFIR);
  assert.deepEqual(SH.kodDenetim("sahne(function(c,t,y){c.fillStyle=y.palet.bg;});", 7), SIFIR, "metin dizge değilse de çalışır");
});

test("F12-8d k3 bloğu: av-sahne10-y, ≤6144 B; kutu sol-üst + 7 palet, durum t'den, globalAlpha 1, bant kuralı, kavram kuralı; 18 yok", () => {
  const B = SI.SAHNE_SISTEM_YAR3_BLOK;
  assert.equal(SI.SAHNE_YAR_SURUM, "av-sahne10-y");
  assert.ok(SH.K3_DAMGA.includes("av-sahne10-y") && SH.K3_DAMGA.includes("av-sahne9-y"), "eski k3 kodları k3 kalır");
  assert.ok(Buffer.byteLength(B) <= 6144, String(Buffer.byteLength(B)));
  for (const p of ["kutu x,y SOL-ÜST köşe, ikon/sekil/hacim x,y merkez", "7 palet anahtarı ya da y.palet hex değeri",
    "durum yalnız t'den hesaplanır, sahne dışında değişken yok", "globalAlpha'yı çizimden sonra 1'e döndür",
    "İlk karede ana metin ve ana eleman görünür", "boş alan doğrudur", "bant içine ikon, şekil, kutu konmaz", "sahnede en çok 4 ikon",
    "blob/damla/bulut/yildiz yalnız metin anarsa", "{yogunluk ≤0.15}", "anlamsız süs yok"]) assert.ok(B.includes(p), p);
  assert.ok(!B.includes("\n18. ") && !B.includes("şekil ailesi değişir") && !B.includes("daire ve kutu yalnız"));
  // 7 anahtar blokta adıyla geçer
  for (const a of ["bg", "fg", "vurgu", "ikincil", "vurguMetin", "vurguUstu", "soluk"]) assert.ok(B.includes(a), a);
});

test("F12-8d k3 mesajı: ŞEKİL AİLESİ/DİLİ süs uyarısı; FOTO HİSSİ hafif gren, bokeh/vinyet yok; tarifler süs değil", () => {
  const v = { i: 1, n: 5, sure: 3, oran: "9:16", dil: "tr", brif: "konu: k", gorsel: "g", metin: "m", veri: { metinler: [3] }, aile: "organik", onceAile: "yumusak", ikonlar: ["kalp"] };
  const m = SI.sahneMesajiYar({ ...v, sekilDili: "organik", fotoHissi: true });
  assert.ok(m.includes("Öneridir; yalnız kavramı taşıyan şekillerde kullan, süs şekli ekleme."), m);
  assert.ok(m.includes("Şekil çizdiğin yerde bu dili kullan; süs şekli ekleme."), m);
  assert.ok(m.includes("FOTO HİSSİ: hafif gren (doku yogunluk ≤0.15)"), m);
  assert.ok(!/bokeh|vinyet/i.test(m));
  assert.ok(GD.SEKIL_AILE.organik.includes("süs için değil"));
  assert.ok(GD.SEKIL_AILE.kesik_katman.length >= 20 && !GD.SEKIL_AILE.kesik_katman.includes("süs"));
});
