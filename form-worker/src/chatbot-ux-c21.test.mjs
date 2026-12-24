// node --test src/chatbot-ux-c21.test.mjs — Chatbot C21 (cbux YOL §1 C21): Kanallar "Sitene kur" kartındaki satır, sunucu widget'ı
// sitede gördüyse (C20, GET bot web_son_gorulme + web_son_alan) "Sitende görüldü: 5 dk önce · magazam.com" olur; yoksa C16'nın
// konuşma yedeği aynen. Sahte yanıtla iki dal da çizilir. Yalnız dosya okur; ağ/gerçek DOM yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const oku = p => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const JS = oku("assets/chatbot.js");
const TR = oku("chatbot.html");
const EN = oku("en/chatbot.html");
const fonk = (ad) => {
  const m = JS.match(new RegExp(`\\n  function ${ad}\\([\\s\\S]*?\\n  (?=function |/\\*|window\\.|var )`));
  assert.ok(m, ad + " bulunamadı");
  return m[0];
};
const Tf = (en) => (tr, e) => (en ? e : tr);
const fF = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] != null ? String(p[k]) : m));

function sahteDom() {
  const yap = (tag, at, c) => {
    const e = { tag, at: at || {}, c: [], attrs: {}, hidden: !!(at && at.hidden), title: "",
      get textContent() { return (this.at && this.at.text ? this.at.text : "") + this.c.map(x => (x && x.textContent) || "").join(""); },
      appendChild(x) { this.c.push(x); return x; }, setAttribute(a, v) { this.attrs[a] = v; }, removeAttribute(a) { delete this.attrs[a]; if (a === "title") this.title = ""; } };
    (c || []).flat().forEach(x => { if (x != null && x !== false) e.c.push(x); });
    return e;
  };
  return { h: (tag, at, ...c) => yap(tag, at, c), bosalt: (e) => { e.c = []; }, ikon: (ad) => ({ ikon: ad, textContent: "" }) };
}
const sqlZaman = (dkOnce) => new Date(Date.now() - dkOnce * 60000).toISOString().slice(0, 19).replace("T", " ");

function kur(bot, yanit, en = false) {
  const D = sahteDom(), cagri = [];
  const R = { kurSon: D.h("p", { class: "cb-kur-son", hidden: true }) };
  const S = { bot: { id: 7, ...bot } };
  const istek = (yol, y) => { cagri.push(yol + " " + y); return Promise.resolve(yanit || { ok: true, konusmalar: [] }); };
  const kaynak = fonk("utc") + fonk("goreli") + fonk("kurSonYukle") + fonk("kurSonZaman") + fonk("kurSonYaz") + fonk("kurGorulmeYaz") + fonk("onceYaz");
  const o = new Function("R", "S", "h", "bosalt", "ikon", "T", "f", "istek", "zaman", "LOC",
    `${kaynak}; return {kurSonYukle};`)(R, S, D.h, D.bosalt, D.ikon, Tf(en), fF, istek, () => "tam", en ? "en-US" : "tr-TR");
  return { ...o, R, S, cagri };
}
const bekle = () => new Promise(r => setTimeout(r, 0));
const ikonu = p => p.c.find(x => x && x.ikon)?.ikon;

test("C21 görüldü dalı: 'Sitende görüldü: 5 dk önce · magazam.com' (TR) / 'Seen on your site: 5 min ago · domain.com' (EN); Gelen isteği yok", async () => {
  const a = kur({ web_son_gorulme: sqlZaman(5), web_son_alan: "magazam.com" });
  a.kurSonYukle(); await bekle();
  assert.equal(a.R.kurSon.hidden, false);
  assert.equal(a.R.kurSon.textContent, "Sitende görüldü: 5 dk önce · magazam.com");
  assert.equal(a.R.kurSon.title, "tam", "tam tarih title'da");
  assert.equal(ikonu(a.R.kurSon), "tamam");
  assert.deepEqual(a.cagri, [], "kesin alan varken konuşma listesi istenmez");
  const b = kur({ web_son_gorulme: sqlZaman(5), web_son_alan: "domain.com" }, null, true);
  b.kurSonYukle(); await bekle();
  assert.equal(b.R.kurSon.textContent, "Seen on your site: 5 min ago · domain.com");
  // saat ve gün biçimleri onceYaz'dan (C16 ile aynı)
  const c = kur({ web_son_gorulme: sqlZaman(180), web_son_alan: "magazam.com" });
  c.kurSonYukle(); await bekle();
  assert.equal(c.R.kurSon.textContent, "Sitende görüldü: 3 sa önce · magazam.com");
  // alan adı yoksa ayraç da yok
  const d = kur({ web_son_gorulme: sqlZaman(0), web_son_alan: null });
  d.kurSonYukle(); await bekle();
  assert.equal(d.R.kurSon.textContent, "Sitende görüldü: az önce");
});

test("C21 yedek dalı: web_son_gorulme null / yok (göç öncesi) / bozuksa bugünkü konuşma satırı aynen", async () => {
  const kon = { ok: true, konusmalar: [{ id: 31, son_rol: "bot", created_at: sqlZaman(50), updated_at: sqlZaman(10) }] };
  for (const bot of [{ web_son_gorulme: null, web_son_alan: null }, {}, { web_son_gorulme: "bozuk", web_son_alan: "x.com" }]) {
    const a = kur(bot, kon);
    a.kurSonYukle(); await bekle();
    assert.deepEqual(a.cagri, ["/gen/bot/7/konusmalar?kanal=web GET"], JSON.stringify(bot));
    assert.equal(a.R.kurSon.textContent, "Sitendeki son ziyaretçi konuşması: 10 dk önce");
    assert.equal(ikonu(a.R.kurSon), "sohbet");
  }
  const b = kur({ web_son_gorulme: null }, { ok: true, konusmalar: [] });
  b.kurSonYukle(); await bekle();
  assert.equal(b.R.kurSon.textContent, "Sitende henüz konuşma yok");
  const e = kur({}, { ok: true, konusmalar: [] }, true);
  e.kurSonYukle(); await bekle();
  assert.equal(e.R.kurSon.textContent, "No conversations on your site yet");
  // yedek metin fonksiyonu değişmedi: "görüldü" demez
  assert.doesNotMatch(fonk("kurSonYaz"), /görüldü|seen/i);
});

test("C21: alan adı metin olarak yazılır (HTML dizesi / satır içi stil yok); anahtar yenilenince satır yedeğe döner", () => {
  const g = fonk("kurGorulmeYaz");
  assert.ok(!/innerHTML|insertAdjacentHTML|style\s*[.=:]|\.style\b/.test(g));
  assert.match(g, /h\('span',\{text:/);
  const y = fonk("anahtarYenile");
  assert.match(y, /if\(S\.bot\.web_son_gorulme\)\{S\.bot\.web_son_gorulme=null;S\.bot\.web_son_alan=null;kurSonYukle\(\)\}/);
  // panel kayıt gövdesine salt okunur alanlar girmez (sunucu bilinmeyen alanı 400 ile reddeder)
  assert.ok(!/web_son_gorulme:/.test(JS));
});

test("?v: chatbot.js f59 TR + EN, eski f56/f57/f58 yok; studyo-deneme-kilit V tablosu", () => {
  for (const [ad, h] of [["TR", TR], ["EN", EN]]) {
    assert.ok(h.includes('src="/assets/chatbot.js?v=f59" defer'), ad);
    for (const v of ["f56", "f57", "f58"]) assert.ok(!h.includes("chatbot.js?v=" + v), ad + " eski " + v);
  }
  const kilit = readFileSync(new URL("./studyo-deneme-kilit.test.mjs", import.meta.url), "utf8");
  assert.match(kilit, /"chatbot\.js": "f59"/);
});
