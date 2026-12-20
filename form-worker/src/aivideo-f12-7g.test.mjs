// node --test src/aivideo-f12-7g.test.mjs — F12-7g (av-sahne15-y, ONAY 51): karanlık videolar için B1 ANA ÖĞE satırına karşıtlık şartı.
// Yalnız B1 (SAHNE_MESAJ_SABIT_K3) değişir: renk/palet adı yok, blok düzeni ve önbellek işaretleri aynı, viral/plan istemleri aynı.
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({ resolve(spec, ctx, next) {
  if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
  if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
  return next(spec, ctx); } });
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };
const SH = await import("./aivideo-sahne.js");
const SI = await import("./aivideo-sahne-istem.js");

const CUMLE = "ana öğe dolgusu zeminle belirgin karşıtlıkta (≥3:1) bir palet rengi; ikincil yalnız yardımcı öğede";
const boy = s => new TextEncoder().encode(s).length;
const V = { i: 2, n: 7, sure: 4, oran: "9:16", dil: "tr", brif: "Haftalık rapor", gorsel: "masa", metin: "Raporlar tek ekranda", veri: { metinler: [20], sayilar: 0 }, kabuk: 3 };

test("F12-7g sürüm: av-sahne15-y; av-sahne14-y k3 damgası olarak kalır", () => {
  assert.equal(SI.SAHNE_YAR_SURUM, "av-sahne15-y");
  assert.equal(SH.K3_SURUM, "av-sahne15-y");
  for (const d of ["av-sahne13-y", "av-sahne14-y", "av-sahne15-y"]) assert.ok(SH.K3_DAMGA.includes(d), d);
});

test("F12-7g B1: ANA ÖĞE satırında karşıtlık cümlesi bir kez, satırın içinde; renk/palet adı yok", () => {
  const B1 = SI.SAHNE_MESAJ_SABIT_K3;
  assert.equal(B1.split(CUMLE).length, 2, "tek kez");
  const satir = B1.split("\n").find(l => l.startsWith("ANA ÖĞE:"));
  assert.ok(satir && satir.includes(CUMLE), satir);
  assert.ok(satir.startsWith("ANA ÖĞE: ana öğe tuvalin ≥%20'sini y.sekil/y.hacim ile (ham yol değil) kaplar; " + CUMLE + "; arka plan"), satir);
  assert.doesNotMatch(satir, /#[0-9a-f]{3,6}\b|siyah|beyaz|kırmızı|mavi|yeşil|sarı|turuncu|mor|lacivert|gri|pembe|p\.ana|p\.vurgu|palet\.\w/i);
});

test("F12-7g bütçe: B1 cümlesiz ≤1908 B (F12-7e), cümleyle ≤1908 + cümle (ONAY 51 onaylı ek)", () => {
  const B1 = SI.SAHNE_MESAJ_SABIT_K3, ek = boy(CUMLE + "; ");
  assert.equal(ek, 112);
  assert.ok(boy(B1.replace(CUMLE + "; ", "")) <= 1908, String(boy(B1)));
  assert.ok(boy(B1) <= 1908 + ek, String(boy(B1)));
});

test("F12-7g blok düzeni aynı: 3 blok, B1 = SAHNE_MESAJ_SABIT_K3 (1 saat), B2 5 dk, B3 önbelleksiz", () => {
  const B = SI.sahneMesajiYarBloklar(V);
  assert.equal(B.length, 3);
  assert.equal(B[0].text, SI.SAHNE_MESAJ_SABIT_K3);
  assert.deepEqual(B[0].cache_control, { type: "ephemeral", ttl: "1h" });
  assert.deepEqual(B[1].cache_control, { type: "ephemeral" });
  assert.equal(B[2].cache_control, undefined);
  assert.ok(!B[1].text.includes(CUMLE) && !B[2].text.includes(CUMLE), "cümle yalnız B1'de");
});
