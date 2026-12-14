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
  assert.match(AV, /anl=\{film:JSON\.parse\(JSON\.stringify\(P\.film\)\),oran:P\.oran,kalite:Number\(kal\.value\),sahne:Number\(kp\.value\)\|\|0,logo:P\.logoBmp,yak:yak\.i\.checked\}/);
  assert.match(AV, /sonuc\(r,ad,sesBuf,s,anl\)/);
  assert.match(AV, /yayinKur\(r,s,anl\)/);
  const yk = AV.slice(AV.indexOf("function yayinKur("), AV.indexOf("function kapat(){sira++"));
  assert.ok(yk.length > 100);
  assert.doesNotMatch(yk, /P\.film|P\.oran|kal\.value|kp\.value|yak\.i\.checked|P\.logoBmp/);
  assert.match(yk, /var f=anl\.film/);
});
