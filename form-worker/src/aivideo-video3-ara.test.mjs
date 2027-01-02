// video3 ara: yenilemede yazı, süreyle çelişmeyen örnek, geniş ekranda tek satır örnekler.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const KOK = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = y => readFileSync(new URL(y, KOK), "utf8");
const AR = createRequire(import.meta.url)("../../sites/app.socialmediacorner.co/assets/aivideo-arayuz.js");
const JS = oku("assets/aivideo.js");
const K = "studyo-son-aivideo-istem";
const depo = (ilk = {}) => { const m = new Map(Object.entries(ilk)); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem(k, v) { m.set(k, String(v)); }, removeItem(k) { m.delete(k); } }; };
const kur = (sahip = "a1", ses = depo()) => { const yerel = depo(sahip ? { "smc-yerel-sahip": sahip } : {}); return { ses, yerel, w: { sessionStorage: ses, localStorage: yerel } }; };
const B = { konu: "Yeni ürünümüzü anlat", sure: 15, kaynak: "" };

test("istemDepo: yazı yenilemede aynen gelir; boş konu ve sil() kaydı siler", () => {
  const o = kur(), d = AR.istemDepo(o);
  assert.equal(d.oku(), null);
  assert.equal(d.yaz(B), true);
  assert.deepEqual(AR.istemDepo(o).oku(), B, "yeni sayfa aynı brifi okur");
  d.yaz({ ...B, konu: "  " });
  assert.equal(o.ses.getItem(K), null);
  d.yaz(B); d.sil();
  assert.equal(o.ses.getItem(K), null);
});

test("istemDepo: 1 saati geçen, biçimi bozuk ya da bozuk JSON kayıt okunmaz ve silinir", () => {
  for (const ham of [JSON.stringify({ t: Date.now() - 3600001, sahip: "a1", brif: B }), JSON.stringify({ sahip: "a1", brif: B }), JSON.stringify({ t: Date.now(), sahip: "a1", brif: { konu: 5 } }), "{bozuk", "5"]) {
    const o = kur("a1", depo({ [K]: ham }));
    assert.equal(AR.istemDepo(o).oku(), null, ham);
    assert.equal(o.ses.getItem(K), null, ham);
  }
  const uzun = kur("a1", depo({ [K]: JSON.stringify({ t: Date.now(), sahip: "a1", brif: { konu: "x".repeat(900) } }) }));
  assert.equal(AR.istemDepo(uzun).oku().konu.length, 300, "alan sınırı aşılmaz");
});

test("istemDepo: başka hesaba sızmaz; form açıkken hesap değişirse yazı yeni hesaba yazılmaz", () => {
  const o = kur("a1"), d = AR.istemDepo(o);
  d.yaz(B);
  o.yerel.setItem("smc-yerel-sahip", "b2");
  assert.equal(d.yaz(B), false);
  assert.equal(o.ses.getItem(K), null, "eski kayıt da silinir");
  o.ses.setItem(K, JSON.stringify({ t: Date.now(), sahip: "a1", brif: B }));
  assert.equal(AR.istemDepo(o).oku(), null, "B hesabı A'nın yazısını görmez");
  const g = kur(""), e = AR.istemDepo(g);
  e.yaz(B); g.yerel.setItem("smc-yerel-sahip", "a1");
  assert.equal(e.yaz(B), true, "etiket sonradan gelirse bir kez öğrenilir");
});

test("istemDepo: depo kapalı ya da doluysa hata vermez; anahtar çıkış temizliğinin önekiyle başlar", () => {
  const at = () => { throw new Error("SecurityError"); };
  const kapali = { get sessionStorage() { return at(); }, get localStorage() { return at(); } };
  const dolu = { sessionStorage: { getItem: () => null, setItem: at, removeItem() {} }, localStorage: depo() };
  for (const w of [kapali, dolu, {}]) { const d = AR.istemDepo({ w }); assert.equal(d.yaz(B), false); assert.equal(d.oku(), null); d.sil(); }
  for (const f of ["assets/ust-hesap.js", "assets/smc-hesap.js"]) assert.match(oku(f), /['"]studyo-son-['"]/, f);
  assert.ok(K.startsWith("studyo-son-"));
});

test("aivideo.js: düzenleyici açılınca silinir; ?yeni temizler; ?kaynak yalnız kendi kaydıyla döner; çıkarken kaydeder", () => {
  assert.match(JS, /hakTaze\(\);duyur\([^;]*;ID\.sil\(\)/);
  const g = JS.match(/function dondur\(\)\{[\s\S]*?\n|function dondur\(\)\{.*/)[0];
  const bas = g.indexOf("{"); let n = 0, i = bas; do { n += g[i] === "{" ? 1 : g[i] === "}" ? -1 : 0; i++; } while (n && i < g.length);
  const govde = g.slice(0, i);
  const calis = (yeni, pt, kayit) => {
    const iz = [];
    const f = new Function("r", "ID", "baslangic", "kaynakUrl", "iz", "var ptBekle=" + JSON.stringify(pt) + ";" + govde + ";try{dondur()}catch(e){iz.push('hata')}return ptBekle;");
    const kalan = f({ yeni }, { oku: () => kayit, sil: () => iz.push("sil") }, b => iz.push(b ? "brif:" + b.konu : "bos"), v => iz.push("url:" + v), iz);
    return { iz, kalan };
  };
  assert.deepEqual(calis(false, "", { konu: "x" }).iz, ["brif:x"]);
  assert.deepEqual(calis(false, "", null).iz, ["bos"]);
  assert.deepEqual(calis(true, "", { konu: "x" }).iz, ["sil", "bos"], "?yeni boş form açar");
  assert.deepEqual(calis(false, "p1", { konu: "x", kaynak: "p2" }), { iz: ["bos"], kalan: "p1" }, "gelen gönderi ezilmez");
  assert.deepEqual(calis(false, "p1", { konu: "x", kaynak: "p1" }), { iz: ["url:p1", "brif:x"], kalan: "" });
  assert.match(JS, /'pagehide',/);
});

test("örnek ve çip metinlerinde süre yazmaz: seçilen süreyle çelişmez (TR/EN)", () => {
  const sure = /\d+\s*(sn|saniye|sec|second)/i;
  const metin = f => AR.ORNEKLER.flat().filter(x => typeof x === "string");
  assert.ok(metin().length >= 6);
  for (const m of metin()) assert.doesNotMatch(m, sure, m);
  for (const h of ["ai-video.html", "en/ai-video.html"]) assert.doesNotMatch(oku(h), /30 saniyede anlat|in 30 seconds/i, h);
});

test("aivideo.js: Yaratıcıda plan alınınca kayıt silinir ve çıkarken yeniden yazılmaz; hazırlık durursa geri yazılır", () => {
  const plan = JS.indexOf("planAlindi=true;ID.sil()");
  assert.ok(plan > JS.indexOf("if(!yar){ac('');return}") && plan < JS.indexOf("OZ.kodlar(r.film,y,pid"), "kredi harcandıktan sonra, sahne hazırlığından önce");
  assert.match(JS, /istemYaz=function\(\)\{if\(f\.isConnected&&!planAlindi\)ID\.yaz\(brifAl\(\)\)\}/);
  assert.match(JS, /function bitir\(\)\{mesgul=false;if\(planAlindi\)\{planAlindi=false;(?:\/\*[^*]*\*\/)?if\(!gidiyor\)istemYaz\(\)\}/, "durma, hata ve bfcache dönüşü bitir()'den geçer; ac() bundan sonra siler");
  /* sayfadan çıkınca OZ.iptal() hazırlığı keser ve bitir() çalışır: bayrak ondan önce kalkmalı, yoksa silinen yazı geri yazılır */
  assert.ok(JS.includes("istemYaz=null,gidiyor=false;"), "bayrak tanımlı");
  const git = JS.indexOf("'pagehide',function(){gidiyor=true;");
  assert.ok(git > 0 && git < JS.indexOf("'pagehide',function(){OZ.iptal()}"));
  assert.ok(JS.includes("'pageshow',function(e){if(e.persisted){gidiyor=false;if(istemYaz)istemYaz()}}"));
});

test("istemDepo: 300 sınırında bölünen emojinin yarısı kalmaz", () => {
  const o = kur("a1"), d = AR.istemDepo(o);
  d.yaz({ ...B, konu: "a".repeat(299) + "😀" });
  assert.equal(d.oku().konu, "a".repeat(299));
  d.yaz({ ...B, konu: "a".repeat(298) + "😀" });
  assert.equal(d.oku().konu, "a".repeat(298) + "😀");
});

test("Viral Pro örnek istemlerinde de süre yazmaz (TR/EN)", () => {
  const VP = oku("assets/aivideo-pro-arayuz.js");
  const m = [...VP.matchAll(/\bornek_\w+: (['"])((?:\\.|(?!\1).)*)\1/g)].map(x => x[2]);
  assert.ok(m.length >= 12, String(m.length));
  for (const x of m) assert.doesNotMatch(x, /\d+\s*(sn|saniye|sec|second)/i, x);
});
