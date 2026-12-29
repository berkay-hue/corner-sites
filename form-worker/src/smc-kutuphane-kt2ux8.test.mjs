// node --test src/smc-kutuphane-kt2ux8.test.mjs — Kütüphane kt2ux8 (29.12): Kütüphanemden seç penceresi (kutuphane-secici.js). Yalnız istemci;
// sunucu (GET /app/varlik?q= zaten vardı), varlik.js (V), Editör'ün kendi seçicisi (#dlg-ed-sec), hak/kota/yasal metinler değişmez.
// 1 GET kopyası varlik-cop.js ile AYNEN · 2 arama: q + tür, 300 ms bekleme, Enter beklemez, önceki istek kesilir, geç yanıt atılır ·
//   3 tekil/çoğul sayım (TR + EN) · 4 tür seçimi ck-seg radiogroup + ck-secim · 5 seçili dosya: aria-current + ✓, Tab durağı ·
//   6 ad küçük resmin altında, perde yok; dama yalnız yüklenmiş logoda · 7 "Yeniden dene" · 8 iki stil bloğu eş · 9 ?v zinciri
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");
const sade = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const KS = oku("assets/kutuphane-secici.js"), KSKOD = sade(KS), COP = oku("assets/varlik-cop.js");
const VCSS = sade(oku("assets/varlik.css")), KCSS = sade(oku("assets/studyo-kurgu.css"));
const bekle = async (n = 12) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };

/* ---------- küçük sahte DOM (createElement / NS, olaylar, öznitelikler, ağaç) ---------- */
function belgeKur(en = false) {
  const d = { activeElement: null };
  function oge(tag) {
    const o = { tagName: String(tag).toUpperCase(), nodeType: 1, hidden: false, ozn: {}, cocuk: [], ust: null, _t: "", dinle: {}, value: "", files: null, tabIndex: 0, odak: 0, sinif: new Set(),
      classList: { add: (...k) => k.forEach((x) => o.sinif.add(x)), remove: (...k) => k.forEach((x) => o.sinif.delete(x)), toggle(k, on) { if (on === undefined) on = !o.sinif.has(k); if (on) o.sinif.add(k); else o.sinif.delete(k); return on; }, contains: (k) => o.sinif.has(k) },
      setAttribute(k, v) { if (k === "class") o.className = v; else o.ozn[k] = String(v); }, getAttribute(k) { return k === "class" ? o.className : (k in o.ozn ? o.ozn[k] : null); },
      removeAttribute(k) { delete o.ozn[k]; }, hasAttribute(k) { return k in o.ozn; },
      toggleAttribute(k, v) { if (v === undefined) v = !(k in o.ozn); if (v) o.ozn[k] = ""; else delete o.ozn[k]; return v; },
      appendChild(x) { if (x.ust) x.remove(); x.ust = o; o.cocuk.push(x); return x; },
      insertBefore(x, ref) { if (x.ust) x.remove(); x.ust = o; const i = ref ? o.cocuk.indexOf(ref) : -1; if (i < 0) o.cocuk.push(x); else o.cocuk.splice(i, 0, x); return x; },
      remove() { if (o.ust) { const p = o.ust; p.cocuk = p.cocuk.filter((c) => c !== o); o.ust = null; } },
      get isConnected() { let x = o; while (x.ust) x = x.ust; return x === d.body; },
      get firstChild() { return o.cocuk[0] || null; },
      get nextSibling() { if (!o.ust) return null; const s = o.ust.cocuk; return s[s.indexOf(o) + 1] || null; },
      addEventListener(t, f) { (o.dinle[t] = o.dinle[t] || []).push(f); },
      removeEventListener(t, f) { o.dinle[t] = (o.dinle[t] || []).filter((x) => x !== f); },
      yay(t, e = {}) { const ev = { type: t, target: o, preventDefault() { ev.dp = true; }, stopPropagation() {}, ...e }; (o.dinle[t] || []).slice().forEach((f) => f(ev)); return ev; },
      replaceChild(x, eski) { const i = o.cocuk.indexOf(eski); if (x.ust) x.remove(); x.ust = o; if (i >= 0) { o.cocuk[i] = x; eski.ust = null; } else o.cocuk.push(x); return eski; },
      contains(x) { while (x && x !== o) x = x.ust; return !!x; },
      querySelectorAll(q) { const l = []; const gez = (y) => y.cocuk.forEach((c) => { if (c.sinif.has(q.slice(1))) l.push(c); gez(c); }); gez(o); return l; },
      click() { return o.yay("click"); }, focus() { o.odak++; d.activeElement = o; }, scrollIntoView() {} };
    Object.defineProperty(o, "className", { get() { return [...o.sinif].join(" "); }, set(v) { o.sinif = new Set(String(v).split(/\s+/).filter(Boolean)); } });
    Object.defineProperty(o, "textContent", { get() { return o._t + o.cocuk.map((c) => c.textContent).join(""); }, set(v) { o._t = String(v); o.cocuk.forEach((c) => (c.ust = null)); o.cocuk = []; } });
    return o;
  }
  d.createElement = (t) => oge(t);
  d.createElementNS = (ns, t) => { const o = oge(t); o.ns = ns; return o; };
  d.body = oge("body");
  d.documentElement = { getAttribute: (k) => (k === "lang" ? (en ? "en" : "tr") : null) };
  d.querySelector = (s) => (s === 'meta[name="api-base"]' ? { getAttribute: () => "https://api.test" } : null);
  d.addEventListener = () => {}; d.removeEventListener = () => {};
  return d;
}

const ara = (o, f, l = []) => { if (f(o)) l.push(o); o.cocuk.forEach((c) => ara(c, f, l)); return l; };
const sinifli = (o, k) => ara(o, (x) => x.sinif.has(k));

/* Elle ilerleyen saat: yalnız 300 ms'lik arama beklemesi önemli; 15 sn'lik istek süresi hiç dolmaz */
function ksKur({ en = false, yanit, ck = false } = {}) {
  const d = belgeKur(en), istek = [], saat = new Map(); let no = 0;
  const V = { blobUrl: (id) => Promise.resolve("blob:k/" + id), hataMesaj: () => "hata", blobBirak() {} };
  const win = { document: d, smcVarlik: V, URLSearchParams, AbortController, localStorage: { getItem: () => null },
    setTimeout: (f, ms) => { saat.set(++no, { f, ms }); return no; }, clearTimeout: (i) => saat.delete(i),
    fetch: (u, o) => { const p = new URL(u), k = { yol: p.pathname, q: Object.fromEntries(p.searchParams), sinyal: o.signal }; istek.push(k);
      return new Promise((ok, red) => { o.signal.addEventListener("abort", () => red(new Error("abort"))); Promise.resolve(yanit(k.q, istek.length)).then((j) => ok({ ok: j.ok !== false, status: j.ok === false ? 500 : 200, json: () => Promise.resolve(j) })); }); } };
  if (ck) win.ck = { baslat: (k) => { win.ckKok = k; } };
  win.window = win; vm.createContext(win); vm.runInContext(KS, win);
  const el = (tag, cls, txt) => { const e = d.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const s = win.ckModul["kutuphane-secici"].kur({ T: (a, b) => (en ? b : a), el, d, EN: en, varlikAl: () => Promise.resolve(V), ikon: () => el("svg"),
    dugme: (cls, ik, txt, aria) => { const x = el("button", "btn " + cls); if (txt) x.appendChild(el("span", null, txt)); if (aria) x.setAttribute("aria-label", aria); return x; } });
  const bek = () => [...saat].filter(([, z]) => z.ms === 300);
  return { d, s, istek, win, bek, dolsun() { bek().forEach(([i, z]) => { saat.delete(i); z.f(); }); }, get dlg() { return d.body.cocuk[0]; } };
}
const D = (id, o = {}) => ({ id, tur: "gorsel", durum: "hazir", ad: "f" + id, kucuk: true, ...o });
const kutu = (t) => ara(t.dlg, (x) => x.tagName === "INPUT")[0];
const yaz = (t, m) => { kutu(t).value = m; kutu(t).yay("input"); };

test("1 Kütüphane GET'i (apiTaban, tok, basliklar, jsonIstek, jsonIstekSinyal) varlik-cop.js'tekinin aynen kopyası", () => {
  const al = (s, ad) => { const i = s.indexOf("function " + ad + "("); assert.ok(i >= 0, ad); const satir = s.indexOf("\n", i), tek = s.slice(i, satir); return tek.endsWith("}") ? tek : s.slice(i, s.indexOf("\n}\n", i) + 2); };
  for (const ad of ["apiTaban", "tok", "basliklar", "jsonIstek", "jsonIstekSinyal"]) assert.equal(al(KS, ad), al(COP, ad), ad);
  assert.ok(!/V\.liste\(/.test(KSKOD), "q taşımayan V.liste kullanılmaz");
});

test("2 arama: sorgu q + tür taşır, boşken q gitmez; yazarken 300 ms bekler, Enter beklemez; yeni istek öncekini keser, geç yanıt listeye girmez", async () => {
  for (const en of [false, true]) {
    const t = ksKur({ en, yanit: (q) => ({ varliklar: q.q ? [D(9, { ad: "ürün-kapak.png" })] : [D(1), D(2)] }) });
    t.s.ac({ tur: "gorsel" }); await bekle();
    assert.deepEqual(t.istek.map((i) => [i.yol, i.q]), [["/app/varlik", { tur: "gorsel" }]]);
    assert.equal(kutu(t).placeholder, en ? "Search name or tag" : "Ad ya da etiket ara");
    assert.equal(ara(t.dlg, (x) => x.tagName === "LABEL")[0].textContent, kutu(t).placeholder);
    assert.equal(kutu(t).maxLength, 80);
    yaz(t, "ur"); yaz(t, "uru"); yaz(t, " urun ");
    assert.equal(t.bek().length, 1, "her harf öncekini siler"); assert.equal(t.istek.length, 1, "300 ms dolmadan istek yok");
    t.dolsun(); await bekle();
    assert.deepEqual(t.istek[1].q, { tur: "gorsel", q: "urun" });
    assert.deepEqual(sinifli(t.dlg, "kr-kut-foto").map((b) => b.getAttribute("aria-label")), ["ürün-kapak.png"]);
    yaz(t, "x"); const ev = ara(t.dlg, (x) => x.tagName === "FORM")[0].yay("submit"); await bekle();
    assert.equal(ev.dp, true); assert.equal(t.bek().length, 0, "Enter bekleyen aramayı da üstlenir"); assert.equal(t.istek.length, 3);
  }
  /* yavaş ilk yanıt: kesilir ve sonucu atılır */
  let birak; const t = ksKur({ yanit: (q, n) => (n === 1 ? new Promise((r) => (birak = r)) : { varliklar: [D(5)] }) });
  t.s.ac({ tur: "gorsel" }); await bekle(); yaz(t, "f5"); t.dolsun();
  assert.equal(t.istek[0].sinyal.aborted, true); birak({ varliklar: [D(1), D(2)] }); await bekle();
  assert.deepEqual(sinifli(t.dlg, "kr-kut-foto").map((b) => b.getAttribute("aria-label")), ["f5"]);
  /* pencere kapanınca bekleyen arama ve istek de biter */
  yaz(t, "f"); t.s.kapat(); assert.equal(t.bek().length, 0); await bekle(); assert.equal(t.istek.length, 2);
});

test("2b aramada sonuç yoksa 'Aramaya uyan dosya yok.'; logo araması kendiliğinden Görsel'e geçmez", async () => {
  for (const en of [false, true]) {
    const t = ksKur({ en, yanit: (q) => ({ varliklar: q.q ? [] : [D(1, { tur: "logo" })] }) });
    t.s.ac({ tur: "logo" }); await bekle(); yaz(t, "yok"); t.dolsun(); await bekle();
    assert.deepEqual(t.istek.map((i) => i.q.tur), ["logo", "logo"]);
    assert.equal(sinifli(t.dlg, "kr-stok-bos-b")[0].textContent, en ? "No files match your search." : "Aramaya uyan dosya yok.");
  }
});

test("2c inceleme: yazıp hemen 'Daha fazla göster' süzülmemiş listeye eklemez, aramayı başlatır; değişmeyen metin istek atmaz", async () => {
  const t = ksKur({ yanit: (q) => (q.q ? { varliklar: [D(9)] } : q.once ? { varliklar: [D(3)] } : { varliklar: [D(1), D(2)], sonraki: "2" }) });
  const daha = () => sinifli(t.dlg, "kr-stok-daha")[0], idler = () => sinifli(t.dlg, "kr-kut-foto").map((b) => b.getAttribute("data-id"));
  t.s.ac({ tur: "gorsel" }); await bekle();
  yaz(t, "  "); assert.equal(t.bek().length, 0, "yalnız boşluk"); yaz(t, "");
  yaz(t, "ofis"); daha().focus(); daha().click(); await bekle();
  assert.deepEqual(t.istek.map((i) => i.q), [{ tur: "gorsel" }, { tur: "gorsel", q: "ofis" }]);
  assert.deepEqual(idler(), ["9"]); assert.equal(t.bek().length, 0); assert.equal(t.d.activeElement, kutu(t), "gizlenen düğmedeki odak kutuya");
  yaz(t, ""); t.dolsun(); await bekle(); daha().click(); await bekle();
  assert.deepEqual(t.istek[3].q, { tur: "gorsel", once: "2" }); assert.deepEqual(idler(), ["1", "2", "3"]);
});

test("2d inceleme: logo notu bir kez okunur, elle aramada kalkar ve boş aramayla yan yana durmaz", async () => {
  const t = ksKur({ yanit: (q) => ({ varliklar: q.tur === "logo" || q.q === "yok" ? [] : q.once ? [D(4)] : [D(1), D(2)], sonraki: q.tur === "gorsel" && !q.q && !q.once ? "2" : null }) });
  t.s.ac({ tur: "logo" }); await bekle();
  const not = sinifli(t.dlg, "kr-kut-not")[0], durum = ara(t.dlg, (x) => x.getAttribute("role") === "status")[0];
  assert.equal(not.hidden, false); assert.equal(durum.textContent, not.textContent + " 2 dosya listelendi");
  sinifli(t.dlg, "kr-stok-daha")[0].click(); await bekle(); assert.equal(durum.textContent, "3 dosya listelendi"); assert.equal(not.hidden, false);
  yaz(t, "yok"); t.dolsun(); await bekle();
  assert.equal(not.hidden, true); assert.equal(durum.textContent, "Aramaya uyan dosya yok.");
  yaz(t, ""); t.dolsun(); await bekle(); assert.equal(durum.textContent, "2 dosya listelendi");
});

test("2e inceleme: arama sürerken eski karoda olan odak aynı dosyaya, listede yoksa ya da hata olursa kutuya geçer", async () => {
  for (const [y, beklenen] of [[{ varliklar: [D(3), D(2)] }, "2"], [{ varliklar: [D(3)] }, null], [{ varliklar: [] }, null], [{ ok: false }, null]]) {
    const t = ksKur({ yanit: (q) => (q.q ? y : { varliklar: [D(1), D(2)] }) });
    t.s.ac({ tur: "gorsel" }); await bekle(); yaz(t, "f"); t.dolsun();
    sinifli(t.dlg, "kr-kut-foto")[1].focus(); await bekle();
    const a = t.d.activeElement; assert.equal(a.isConnected, true);
    if (beklenen) { assert.equal(a.getAttribute("data-id"), beklenen); assert.equal(a.tabIndex, 0); } else assert.equal(a, kutu(t));
  }
});

test("2f inceleme: ilk sayfanın bekleyen küçük resmi 'Daha fazla göster'den sonra da karosuna yerleşir", async () => {
  const t = ksKur({ yanit: (q) => (q.once ? { varliklar: [D(3)] } : { varliklar: [D(1)], sonraki: "1" }) }); const coz = {};
  t.win.smcVarlik.blobUrl = (id) => new Promise((r) => (coz[id] = r));
  t.s.ac({ tur: "gorsel" }); await bekle(); sinifli(t.dlg, "kr-stok-daha")[0].click(); await bekle();
  coz[1]("blob:k/1"); await bekle();
  assert.deepEqual(sinifli(t.dlg, "kr-kut-foto").map((b) => ara(b, (x) => x.tagName === "IMG").length), [1, 0]);
});

test("3 sayım: EN 1 file listed / 2 files listed, TR 1 dosya listelendi", async () => {
  for (const [en, n, m] of [[true, 1, "1 file listed"], [true, 2, "2 files listed"], [false, 1, "1 dosya listelendi"], [false, 2, "2 dosya listelendi"]]) {
    const t = ksKur({ en, yanit: () => ({ varliklar: [1, 2].slice(0, n).map((i) => D(i)) }) });
    t.s.ac({ tur: "gorsel" }); await bekle();
    assert.equal(ara(t.dlg, (x) => x.getAttribute("role") === "status")[0].textContent, m);
  }
});

test("4 tür seçimi: kit ck-seg radiogroup; pencere kite tanıtılır, ck-secim tek istek atar, aynı tür yeniden istemez", async () => {
  const t = ksKur({ ck: true, yanit: () => ({ varliklar: [D(1)] }) });
  t.s.ac({ tur: "gorsel" }); await bekle();
  const seg = sinifli(t.dlg, "kr-kut-tur")[0], [g, l] = seg.cocuk;
  assert.ok(seg.sinif.has("ck-seg")); assert.equal(seg.getAttribute("role"), "radiogroup"); assert.ok(seg.getAttribute("aria-label"));
  assert.equal(t.win.ckKok, t.dlg, "ck.baslat pencereyle çağrılır");
  assert.deepEqual([g, l].map((b) => [b.getAttribute("role"), b.getAttribute("data-deger"), b.getAttribute("aria-checked"), b.tabIndex]), [["radio", "gorsel", "true", 0], ["radio", "logo", "false", -1]]);
  g.click(); l.click(); await bekle(); assert.equal(t.istek.length, 1, "kit varken düz tıklama yedeği bağlanmaz");
  seg.yay("ck-secim", { detail: { deger: "logo" } }); seg.yay("ck-secim", { detail: { deger: "logo" } }); await bekle();
  assert.deepEqual(t.istek.map((i) => i.q.tur), ["gorsel", "logo"]); assert.equal(l.getAttribute("aria-checked"), "true");
});

test("5 seçili dosya: yalnız o.secili karosu aria-current + ✓ taşır ve Tab durağıdır; sonraki açılışa taşınmaz; kit kartı yuvadaki logoyu verir", async () => {
  const t = ksKur({ yanit: () => ({ varliklar: [D(1, { tur: "logo" }), D(2, { tur: "logo" }), D(3, { tur: "logo" })] }) });
  t.s.ac({ tur: "logo", secili: 2 }); await bekle();
  const k = sinifli(t.dlg, "kr-kut-foto");
  assert.deepEqual(k.map((b) => [b.getAttribute("aria-current"), sinifli(b, "kr-kut-onay").length, b.tabIndex]), [[null, 0, -1], ["true", 1, 0], [null, 0, -1]]);
  assert.equal(sinifli(k[1], "kr-kut-onay")[0].getAttribute("aria-hidden"), "true");
  t.s.kapat(); t.s.ac({ tur: "logo" }); await bekle();
  assert.equal(ara(t.dlg, (x) => x.getAttribute("aria-current") != null).length, 0);
  assert.ok(sade(oku("assets/varlik-kit.js")).includes("secici.ac({tur:'logo',secili:S[alan],"));
});

test("6 ad küçük resmin altında tek satır (perde yok); dama yalnız küçük resmi yüklenen logoda", async () => {
  const t = ksKur({ yanit: () => ({ varliklar: [D(1, { tur: "logo" }), D(2, { tur: "logo", kucuk: false }), D(3)] }) });
  t.s.ac({ tur: "logo" }); await bekle();
  const k = sinifli(t.dlg, "kr-kut-foto");
  for (const b of k) assert.deepEqual(b.cocuk.map((c) => c.className.split(" ")[0]), ["kr-kut-kare", "kr-kut-ad"], "kare, altında ad");
  assert.deepEqual(k.map((b) => b.cocuk[0].sinif.has("kr-kut-kare--dama")), [true, false, false]);
  assert.ok(!KSKOD.includes("kr-stok-ad"));
  const ad = VCSS.match(/\n\.kr-kut-ad\{([^}]*)\}/)[1];
  assert.ok(/white-space:nowrap/.test(ad) && /text-overflow:ellipsis/.test(ad) && !/position:absolute/.test(ad));
  assert.match(VCSS, /\[aria-current="true"\] \.kr-kut-kare::after\{[^}]*border:3px solid var\(--sel-mark\)/);
});

test("7 hata düğmesi 'Yeniden dene' / 'Try again'; seçicide 'tekrar dene' kalmaz", async () => {
  for (const en of [false, true]) {
    const t = ksKur({ en, yanit: (q, n) => (n === 1 ? { ok: false } : { varliklar: [D(1)] }) });
    t.s.ac({ tur: "gorsel" }); await bekle();
    const h = sinifli(t.dlg, "kr-stok-hata")[0], b = ara(h, (x) => x.tagName === "BUTTON")[0];
    assert.equal(h.hidden, false); assert.equal(b.textContent, en ? "Try again" : "Yeniden dene");
    b.click(); await bekle(); assert.equal(h.hidden, true); assert.equal(sinifli(t.dlg, "kr-kut-foto").length, 1);
  }
  assert.ok(!/tekrar dene/i.test(KSKOD));
});

test("B önizleme: 404'te düşen kart pencere kapanana dek yerini tutar; ≤560'ta birden çok dosyada medya alanı sabit, medya payı aynı", () => {
  const s = oku("assets/varlik-sayfa.js"), v = oku("assets/varlik.css");
  assert.ok(s.includes("if(sessiz&&li&&S.ogeler.length>1){li.classList.add('vk-kart--yok');li.removeAttribute('data-id');li.inert=true}\n    ogeCikar([id])"));
  assert.ok(s.includes("onizNot('');yokKartlar();")); assert.ok(v.includes(".vk-kart.vk-kart--yok{opacity:0}"));
  assert.ok(v.includes(".vk-oniz-sahne:has(.vk-oniz-gez:not([hidden]))>#vk-oniz-govde{min-block-size:min(60dvh,40rem)}") && v.includes(".vk-oniz__medya{max-height:min(60dvh,40rem)}"));
});
test("8 seçici kuralları varlik.css ve studyo-kurgu.css'te eş; telefonda pencere içerik kadar, satır içi stil yok", () => {
  const blok = (s) => s.slice(s.indexOf(".kr-kut-ikon{")).split("\n").map((x) => x.trim()).filter((x) => /kr-kut/.test(x));
  assert.deepEqual(blok(VCSS), blok(KCSS)); assert.ok(blok(VCSS).length > 20);
  assert.ok(VCSS.includes("dialog.kr-stok-dlg.kr-kut-dlg{height:fit-content}"), "height:auto iki kenara sabit pencereyi ekran boyu gerer, levha üstte kalırdı");
  assert.ok(VCSS.includes("dialog.kr-stok-dlg.kr-kut-dlg--ara{min-height:") || VCSS.includes("dialog.kr-stok-dlg.kr-kut-dlg--ara,"), "arama sırasında yükseklik sabit");
  assert.ok(!/\.style\b|setAttribute\('style'|innerHTML/.test(KSKOD));
});

test("9 ?v zinciri: değişen dosyaların eski sürümü hiçbir sayfada ve yükleyicide kalmaz", () => {
  const eski = ["kutuphane-secici.js?v=f3", "varlik.css?v=f47", "varlik-kit.js?v=f7", "studyo-kurgu.css?v=f25", "studyo-kurgu.js?v=f61", "studyo-kurgu-ek.js?v=f30", "aivideo-klip-arayuz.js?v=f46", "aivideo.js?v=f96", "editor-ses.js?v=f10", "varlik-sayfa.js?v=f56",
    "kutuphane-secici.js?v=f4", "varlik.css?v=f48", "varlik-kit.js?v=f8", "studyo-kurgu.css?v=f26", "studyo-kurgu.js?v=f62", "studyo-kurgu-ek.js?v=f31", "aivideo-klip-arayuz.js?v=f47", "aivideo.js?v=f97", "editor-ses.js?v=f11", "varlik-sayfa.js?v=f57"];
  const dosya = (alt, uz) => readdirSync(new URL(alt, kok)).filter((x) => x.endsWith(uz)).map((x) => alt + x);
  for (const p of [...dosya("./", ".html"), ...dosya("en/", ".html"), ...dosya("assets/", ".js")]) {
    const s = p.endsWith(".js") ? sade(oku(p)) : oku(p);
    for (const e of eski) assert.ok(!new RegExp(e.replace(/[.?]/g, "\\$&") + "(?!\\d)").test(s), p + ": " + e);
  }
  const V = [["varlik-kit.js", "f5"], ["studyo-kurgu.js", "f5"], ["aivideo-klip-arayuz.js", "f5"]];
  for (const [f, v] of V) assert.match(sade(oku("assets/" + f)), new RegExp("kutuphane-secici[^\\n]*" + v + "|SECICI_V ?= ?'" + v), f);
});
