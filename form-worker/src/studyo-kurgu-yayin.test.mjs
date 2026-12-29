// node --test src/studyo-kurgu-yayin.test.mjs — AI Video F7: studyo-kurgu-yayin.js GENEL kip (köprüsüz) ve köprülü kip ayrımı.
// Sahte window/document ile vm içinde çalıştırılır: köprü yoksa window.SmcYayin.ac tanımlanır; köprü varsa (Video/Görsel)
// SmcYayin tanımlanmaz ve modül hata atmaz. "AI ile üretildi" etiketi idempotent; kaynak yalnız 'aivideo' ise gövdeye girer.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const YOL = "../../sites/app.socialmediacorner.co/assets/studyo-kurgu-yayin.js";
const KAYNAK = readFileSync(new URL(YOL, import.meta.url), "utf8");

function belge(lang = "tr") {
  return {
    documentElement: { getAttribute: a => (a === "lang" ? lang : null) },
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: () => { throw new Error("yükleme anında DOM kurulmamalı"); },
  };
}
function calistir(window) {
  let fetchSayisi = 0;
  const ctx = {
    window, document: window.document, navigator: {}, location: { pathname: "/ai-video" },
    fetch: () => { fetchSayisi++; throw new Error("ağ isteği yasak"); },
    setTimeout, clearTimeout, Promise, URL, TextEncoder, console,
  };
  vm.runInNewContext(KAYNAK, ctx, { filename: "studyo-kurgu-yayin.js" });
  return { fetchSayisi };
}

test("GENEL kip: köprü yoksa window.SmcYayin.ac tanımlanır, yüklemede ağ isteği yok", () => {
  const window = { document: belge("tr") };
  const r = calistir(window);
  assert.equal(typeof window.SmcYayin, "object");
  assert.equal(typeof window.SmcYayin.ac, "function");
  assert.equal(r.fetchSayisi, 0);
  // blob ya da kök yoksa sessizce null
  assert.equal(window.SmcYayin.ac({}), null);
  assert.equal(window.SmcYayin.ac({ blob: { size: 1 } }), null);
});

test("GENEL kip: Studyo var ama kurguKopru yok (ai-video sayfası) → yine GENEL", () => {
  const window = { document: belge("en"), Studyo: { dil: () => "en", durum() {}, kopyala() {} } };
  calistir(window);
  assert.equal(typeof window.SmcYayin.ac, "function");
});

test("köprülü kip (Video/Görsel): SmcYayin tanımlanmaz, modül hata atmaz", () => {
  let dinleyici = null;
  const kok = { addEventListener: (ad, f) => { dinleyici = ad; } };
  const kopru = { kok, VID: true, d: belge("tr"), EN: false, T: (tr) => tr, el: () => ({}), R: {}, st: null, M: null };
  const window = { document: kopru.d, Studyo: { kurguKopru: kopru, durum() {}, kopyala() {} } };
  assert.doesNotThrow(() => calistir(window));
  assert.equal(window.SmcYayin, undefined);
  assert.equal(dinleyici, "input");
});

test("_aiEkle: TR/EN etiketi bir kez, sona boş satırla eklenir", () => {
  const window = { document: belge("tr") };
  calistir(window);
  const ai = window.SmcYayin._aiEkle;
  assert.equal(ai("Merhaba", false), "Merhaba\n\nAI ile üretildi");
  assert.equal(ai("Merhaba\n\nAI ile üretildi", false), "Merhaba\n\nAI ile üretildi");
  assert.equal(ai(ai("Hi  ", true), true), "Hi\n\nMade with AI");
  assert.equal(ai("", false), "AI ile üretildi");
  assert.equal(ai(null, true), "Made with AI");
});

test("_slug: Türkçe harfler ve boş başlık", () => {
  const window = { document: belge("tr") };
  calistir(window);
  assert.equal(window.SmcYayin._slug("Çığır Açan Ürün Şov!"), "cigir-acan-urun-sov");
  assert.equal(window.SmcYayin._slug(""), "taslak");
});

test("kaynak sözleşmesi: yalnız 'aivideo' gövdeye girer; ai etiketi TikTok is_aigc ile eşlenir; yeni medya yükleme yolu yok", () => {
  assert.match(KAYNAK, /if\(c\.KAYNAK\)govde\.kaynak=c\.KAYNAK;/);
  assert.match(KAYNAK, /c\.KAYNAK=o\.kaynak==='aivideo'\?'aivideo':null/);
  assert.match(KAYNAK, /is_aigc/);
  assert.equal((KAYNAK.match(/fetch\(API\+'\/publish\/media'/g) || []).length, 1, "tek medya yükleme ucu");
  assert.equal((KAYNAK.match(/medyaYukle\(/g) || []).length, 3, "GENEL kip yeni medyaYukle çağrısı eklemez");
  // CSP/DOM kuralları
  const kod = KAYNAK.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(kod, /innerHTML|insertAdjacentHTML|outerHTML|\bconfirm\(|\balert\(|\.style\.[a-z]+\s*=/);
});

test("AI etiketi: sayaç etiketli uzunluğu sayar, etiket değişince yeniden sayılır, TikTok is_aigc kutusuyla iki yönlü eşit", () => {
  assert.match(KAYNAK, /function sayYaz\(\)\{var u=uzunluk\(aiK&&aiK\.k\.checked\?aiEkle\(ta\.value,EN\):ta\.value\)/);
  assert.match(KAYNAK, /aiK\.k\.addEventListener\('change',sayYaz\)/);
  assert.match(KAYNAK, /aiK\.k\.addEventListener\('change',function\(\)\{ttYz\.k\.checked=aiK\.k\.checked\}\)/);
  assert.match(KAYNAK, /ttYz\.k\.addEventListener\('change',function\(\)\{if\(aiK\.k\.checked!==ttYz\.k\.checked\)\{aiK\.k\.checked=ttYz\.k\.checked;sayYaz\(\)\}\}\)/);
  // gönderim denetimi sayaçla aynı metni (etiketli) ölçer
  assert.match(KAYNAK, /if\(aiK&&aiK\.k\.checked\)metin=aiEkle\(metin,EN\);\s*var asan=s\.filter\(function\(p\)\{return p\.f!=='story'&&uzunluk\(metin\)/);
});

test("aivideo.js: yayın kartı açıklama/kapak dışa aktarma anındaki film anlık görüntüsünden üretilir (sonraki düzenleme sızmaz)", () => {
  const AV = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/aivideo.js", import.meta.url), "utf8");
  assert.match(AV, /anl=\{film:JSON\.parse\(JSON\.stringify\(P\.film\)\),oran:P\.oran,kalite:Number\(kal\.value\),sahne:Number\(kp\.value\)\|\|0,logo:P\.logoBmp,logoAyar:P\.logoAyar,yak:yak\.i\.checked\}/); // F9A: logo ayarı da anlık görüntüde (P.logoAyar yerinde değişmez, yenisiyle değişir)
  assert.match(AV, /sonuc\(r,ad,sesBuf,s,anl\)/);
  assert.match(AV, /yayinKur\(r,s,anl\)/);
  const yk = AV.slice(AV.indexOf("function yayinKur("), AV.indexOf("function kapat(){sira++"));
  assert.ok(yk.length > 100);
  assert.doesNotMatch(yk, /P\.film|P\.oran|kal\.value|kp\.value|yak\.i\.checked|P\.logoBmp|P\.logoAyar/);
  assert.match(yk, /var f=anl\.film/);
});

/* F8: GENEL kip "Planla" — Türkiye saati (Europe/Istanbul), en erken 10 dk, en geç 6 gün (yüklenen video); köprü değişmez */
function planAl(lang = "tr") {
  const window = { document: belge(lang) };
  calistir(window);
  return window.SmcYayin._plan;
}

test("GENEL planla: saat dilimsiz değer Türkiye saati okunur, run_at kuyruktaki gibi +03:00 olur (ykux6; önce UTC ISO Z)", () => {
  const P = planAl();
  assert.equal(P.ERKEN, 10 * 60000);
  assert.equal(P.UZAK, 6 * 86400000);
  assert.equal(new Date(P.oku("2027-01-10T12:00").ms).toISOString(), "2027-01-10T09:00:00.000Z");
  assert.equal(new Date(P.oku("2027-07-10T00:30").ms).toISOString(), "2027-07-09T21:30:00.000Z");
  assert.equal(P.deger(Date.UTC(2027, 0, 10, 9, 0)), "2027-01-10T12:00");
  const simdi = Date.UTC(2027, 0, 10, 6, 0); // 09:00 Türkiye
  const r = P.denetle("2027-01-10T12:00", { simdi });
  assert.equal(r.ok, true);
  assert.equal(r.runAt, "2027-01-10T12:00:00+03:00");
  assert.equal(Date.parse(r.runAt), Date.UTC(2027, 0, 10, 9, 0), "aynı an");
  assert.match(r.runAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00\+03:00$/);
});

test("GENEL planla: geçmiş, 10 dk'dan erken, 6 günden uzak, takvimde olmayan gün ve saat geçişinde olmayan saat ayrı kodlar", () => {
  const P = planAl();
  const simdi = Date.UTC(2027, 0, 10, 6, 0); // 2027-01-10 09:00 Türkiye
  assert.equal(P.denetle("2027-01-10T08:59", { simdi }).kod, "gecmis");
  assert.equal(P.denetle("2027-01-10T09:05", { simdi }).kod, "erken");
  assert.equal(P.denetle("2027-01-10T09:10", { simdi }).ok, true, "tam 10 dk sonrası kabul");
  assert.equal(P.denetle("2027-01-16T08:59", { simdi }).ok, true, "6 gün içi kabul");
  assert.equal(P.denetle("2027-01-16T09:30", { simdi }).kod, "uzak");
  assert.equal(P.denetle("2027-01-20T09:30", { simdi, uzak: 180 * 86400000 }).ok, true, "taslakta 180 gün");
  assert.equal(P.denetle("2027-02-30T10:00", { simdi }).kod, "bicim");
  assert.equal(P.denetle("", { simdi }).kod, "bicim");
  assert.equal(P.denetle("10.01.2027 12:00", { simdi }).kod, "bicim");
  // Türkiye'de yaz saati yok; saat geçişi denetimi aynı kodla başka dilimde sınanır (sunucu parseRunAt ile aynı döngü)
  assert.equal(P.oku("2027-03-28T02:30", "Europe/Berlin").kod, "yok");
  assert.equal(P.oku("2027-03-28T03:30", "Europe/Berlin").ms, Date.UTC(2027, 2, 28, 1, 30));
  for (const k of ["gecmis", "erken", "uzak", "yok", "bicim"]) {
    assert.ok(P.hata(k, false).length > 10, k);
  }
  assert.match(P.hata("erken", false), /10 dakika/);
  assert.match(P.hata("uzak", false), /6 gün/);
  assert.match(P.hata("uzak", true), /180 gün/);
  assert.match(P.hata("yok", false), /saat geçişi/);
  const PE = planAl("en");
  assert.match(PE.hata("erken", false), /10 minutes/);
  assert.match(PE.hata("uzak", false), /6 days/);
});

test("GENEL planla: gönderim yolu — çift gönderim kilidi, kaynak/AI etiketi sözleşmesi, sunucu 400 run_at metni, kuyruk bağlantısı", () => {
  // planlı + GENEL → planDenetle; köprü (Video/Görsel) 5 dk/MEDYA_GUN denetimini korur, ykux6'dan beri İstanbul saatiyle (istOku)
  assert.match(KAYNAK, /if\(planli&&GENEL\)\{var pd=planDenetle\(ti\.value,\{uzak:uzak\(\)\}\);if\(!pd\.ok\)\{hataYaz\(planHata\(pd\.kod,taslak\),ti\);return\}ms=pd\.ms\}/);
  assert.match(KAYNAK, /else if\(planli\)\{var po=istOku\(ti\.value\);ms=po\.ms;/);
  assert.match(KAYNAK, /if\(!\(ms>=Date\.now\(\)\+ERKEN-60000&&ms<=Date\.now\(\)\+uzak\(\)-60000\)\)\{hataYaz\(hataMetni\(taslak\?'run_at':'run_at_media'\),ti\);return\}\}/);
  // kilit: is bayrağı denetimden önce, kayıt/yükleme başlamadan set edilir
  const g = KAYNAK.slice(KAYNAK.indexOf("function gonder(gecti){"), KAYNAK.indexOf("function planla(gecti){"));
  assert.ok(g.indexOf("if(is||!st0||!R0||!M)return;") >= 0);
  assert.ok(g.indexOf("planDenetle(") < g.indexOf("is=true;pasifYap(true)"), "denetim kilitten önce, ağdan önce");
  assert.ok(g.indexOf("is=true;pasifYap(true)") < g.indexOf("medyaYukle("), "kilit yüklemeden önce");
  assert.match(g, /runAt:istIso\(ms\)/);
  // iş gövdesi: run_at + kaynak yalnız 'aivideo'; sunucunun max_days'li 400'ü 6 gün metnine çevrilir
  assert.match(KAYNAK, /if\(o\.runAt\)govde\.run_at=o\.runAt;/);
  assert.match(KAYNAK, /if\(kod==='run_at'&&y\.data&&y\.data\.max_days\)kod='run_at_media';/);
  assert.match(KAYNAK, /\/publish\/jobs\/'\+id\+'\/approve',onayGovde\(y\.data\.job,o\.runAt\)\)/);
  assert.match(KAYNAK, /run_at_media:GORSEL\?/);
  // ipucu/değer/sonuç İstanbul saatiyle (ykux6: köprü kipi de)
  assert.match(KAYNAK, /timeStyle:'short',timeZone:TZ_IST\}/);
  assert.match(KAYNAK, /if\(zPlan\.checked&&!ti\.value\)ti\.value=istDeger\(Date\.now\(\)\+60\*60000\);/);
  // sayfa altı üç yol: SmcYayin.ac yol(hemen|plan|hizli) döndürür
  assert.match(KAYNAK, /return \{kok:kk,yol:ky\.yol,/);
  assert.match(KAYNAK, /function yolSec\(ad\)\{/);
  // kuyruk bağlantısı (TR/EN)
  assert.ok(KAYNAK.includes("/yayin-kuyrugu") && KAYNAK.includes("/en/publish-queue"));
});

/* hata4: kart, açtığı işin özetini ve saatini onayla birlikte gönderir (publish.js gorulen sözleşmesi) */
function islev(ad) {
  const i = KAYNAK.indexOf("function " + ad + "("); assert.ok(i >= 0, ad);
  let n = 0;
  for (let j = KAYNAK.indexOf("{", i); j < KAYNAK.length; j++) { if (KAYNAK[j] === "{") n++; else if (KAYNAK[j] === "}" && --n === 0) return KAYNAK.slice(i, j + 1); }
}
async function kanal(job, onay, EN = false) {
  const istek = [];
  const T = (a, b) => (EN ? b : a), bag = m => ({ textContent: m || "bag", bag: 1 });
  const el = () => ({ c: [], appendChild(x) { this.c.push(x); } });
  const cik = {};
  const k = { rastgeleRid: () => "r", GORSEL: false, KARUSEL_EN: 10, MEDYA_GUN: 6, c: {}, T, el, d: { createTextNode: m => ({ textContent: m }) }, yolBag: () => null, kuyrukBag: bag, YEDEK: "", istYaz: () => "", window: {},
    ciktiYaz: (p, tur) => { cik.p = p; cik.tur = tur; }, S: { durum() {} }, cikti: { textContent: "", focus() {} }, ridler: {}, dosyaEk() {}, ayikla() {}, gb: {}, hataGoster: o => { cik.o = o; },
    isAc: () => Promise.resolve({ status: 200, data: { ok: true, job } }),
    api: (y, yol, g) => { istek.push([yol, g]); return Promise.resolve(/approve$/.test(yol) ? onay : { status: 200, data: { ok: true } }); } };
  const hata = /var HATA=\{[\s\S]*?\n\};/.exec(KAYNAK) || /HATA=\{[\s\S]*?\n\s*\};/.exec(KAYNAK);
  const ad = ["hataKodu", "hataMetni", "isBul", "kanalIs", "sonucYaz"].concat(KAYNAK.includes("function onayGovde(") ? ["onayGovde"] : []);
  const f = new Function("k", "with(k){" + (hata[0].startsWith("var") ? "" : "var ") + hata[0].replace(/LIM\w*/g, "0") + ad.map(islev).join("\n") + "\nreturn {kanalIs,sonucYaz,hataMetni}}")(new Proxy(k, { has: (t, a) => a in t }));
  const r = await f.kanalIs({ p: "instagram", ad: "Instagram Reels", f: "reels" }, { metin: "m", url: "u", runAt: "2027-01-02T12:00:00+03:00" });
  if (!r.ok) f.sonucYaz([r], {}, { dosyalar: [], elle: [] });
  return { r, istek, cik, soz: f.hataMetni };
}
test("hata4: onay işin özetini ve saatini gönderir; ozet yoksa eski gövde", async () => {
  const ok = { status: 200, data: { ok: true } };
  const a = await kanal({ id: 5, ozet: "o1", run_at: "2027-01-02T09:00:00.000Z" }, ok);
  assert.deepEqual(a.istek.at(-1), ["/publish/jobs/5/approve", { run_at: "2027-01-02T12:00:00+03:00", gorulen: { ozet: "o1", run_at: "2027-01-02T09:00:00.000Z" } }]);
  const b = await kanal({ id: 5 }, ok);
  assert.deepEqual(b.istek.at(-1), ["/publish/jobs/5/approve", { run_at: "2027-01-02T12:00:00+03:00" }]);
});
test("hata4: 409 changed tek denemede kalır; satır değişikliği söyler ve kuyruğa yol verir", async () => {
  for (const en of [false, true]) {
    const a = await kanal({ id: 5, ozet: "o1", run_at: null }, { status: 409, data: { ok: false, error: "changed", job: {} } }, en);
    assert.equal(a.istek.filter(([y]) => /approve$/.test(y)).length, 1);
    assert.equal(a.r.kod, "changed");
    /* kv2ux4: satır hataKutu'ya {ad, kod, asama} olarak gider; söz HATA'dan, "Kuyrukta aç" EYLEM'den (kutu testi: studyo-kv2ux4) */
    const x = a.cik.o.l[0];
    assert.deepEqual([x.ad, x.kod, x.ek, a.cik.o.tur], ["Instagram Reels", "changed", "", "hata"]);
    assert.equal(a.soz(x.kod), (en ? "This post was changed on another screen, so it wasn’t approved. Check the current version in the queue." : "Bu gönderi başka bir ekranda değişti, o yüzden onaylanmadı. Güncel hâline kuyrukta bak."));
    assert.match(KAYNAK, /changed:'kuyruk'/);
  }
});
