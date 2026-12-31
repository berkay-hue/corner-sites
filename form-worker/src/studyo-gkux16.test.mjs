// node --test src/studyo-gkux16.test.mjs — 26.12 Görsel ve karusel gkux16 (gkux YOL §4 K1 + K3, istemci). Görsel formunun başında kit
// ck-seg "Biçim: Karusel (5–10 slayt) | Tek görsel"; tek görsel = gizli length radyosu #u-1 (value "1"; istek, brif, Geçmiş geri yükleme ve
// "Ayarları değiştirdin" aynı radyodan). Sonuçta tek görselde slayt gezinmesi/şerit/Slayt ekle/satır araçları gizli, terimler tekil, İndir
// ana tıkı tek PNG (▾ yok), Medyayı değiştir tek slaytla (Önceki/şerit/sayaç yok, doğrudan Bitti). Hak, kota ve ücret metinleri aynen (K8).
// Sunucu tarafı (VIDEO_LENGTHS.carousel "1", tek görsel istem dalı, MEDIA_LIM.str 2200): generate-studio / drafts-media / varlik-k3 testleri.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const K = oku("assets/studyo-kabuk.js");
const MD = oku("assets/studyo-medya.js");
const KU = oku("assets/studyo-kurgu.js");
const KE = oku("assets/studyo-kurgu-ek.js");
const KD = oku("assets/kurgu-degis.js");
const KC = oku("assets/studyo-kurgu.css");
const GC = oku("assets/studyo-gorsel.css");
const TR = oku("gorsel.html"), EN = oku("en/visual.html");

function kes(src, bas) {
  const i = src.indexOf("\n" + bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  const re = /\n(?=function |var |\/\*|if\()/g;
  re.lastIndex = i + 1;
  const m = re.exec(src);
  return src.slice(i + 1, m ? m.index : src.length);
}

/* ---------- HTML: Biçim segmenti, gizli #u-1, metin kancaları (TR + EN) ---------- */
for (const [ad, h, en] of [["gorsel.html", TR, false], ["en/visual.html", EN, true]]) {
  test(`a1) ${ad}: Biçim ck-seg formun ilk bloğu, iki seçenek, Karusel seçili`, () => {
    const f = h.indexOf('<form'), seg = h.indexOf('id="gs-bicim"'), konu = h.indexOf('id="konu"');
    assert.ok(f > 0 && seg > f && seg < konu, "segment formun başında, konudan önce");
    assert.match(h, /<p class="st-etiket" id="gs-bicim-ad">(Biçim|Format)<\/p>/);
    assert.match(h, /<div class="ck-seg ck-seg--tam" role="radiogroup" aria-labelledby="gs-bicim-ad" id="gs-bicim">/);
    const k = en ? "Carousel (5–10 slides)" : "Karusel (5–10 slayt)", t = en ? "Single image" : "Tek görsel";
    assert.ok(h.includes(`<button type="button" role="radio" aria-checked="true" data-deger="karusel">${k}</button>`));
    assert.ok(h.includes(`<button type="button" role="radio" aria-checked="false" data-deger="tek">${t}</button>`));
    assert.equal((h.match(/data-ck-birincil/g) || []).length <= 1, true, "amber tek birincil");
    assert.ok(!/style="/.test(h.slice(seg - 200, seg + 600)), "satır içi stil yok");
  });
  test(`a2) ${ad}: gizli #u-1 (length "1") Slayt sayısı kümesinde; görünen çipler 5/7/10 aynen`, () => {
    const lab = en ? "Single image" : "Tek görsel";
    assert.ok(h.includes(`<input type="radio" name="length" id="u-1" value="1" aria-label="${lab}" tabindex="-1" hidden>`));
    const fs = h.slice(h.indexOf('id="gs-uzunluk"'), h.indexOf("</fieldset>", h.indexOf('id="gs-uzunluk"')));
    assert.deepEqual([...fs.matchAll(/name="length"[^>]*value="(\d+)"/g)].map((m) => m[1]), ["1", "5", "7", "10"]);
    assert.match(fs, /id="u-7" value="7" checked/);
    for (const id of ["gs-alt", "gs-konu-ad", "gs-konu-ipucu", "gs-gorsel-ad", "gs-uret-ad", "gs-bos-h", "gs-bos-p"]) assert.ok(h.includes(`id="${id}"`), id);
    assert.match(h, en ? /<p id="gs-alt">Describe your topic; we write the slides and the caption\. Each slide also downloads as a separate PNG\.<\/p>/
      : /<p id="gs-alt">Konunu yaz; slaytları ve gönderi açıklamasını biz yazalım\. Her slayt ayrı PNG olarak da iner\.<\/p>/);
  });
}

/* ---------- K8: hak / kota / ücret metinleri bayt bayt aynı (taban origin/main c8b014f0 — gkux15 dahil — özeti) ---------- */
function hakParca(src) {
  const out = [];
  for (const m of src.matchAll(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|>[^<>\n]+</g)) { const t = m[0].replace(/\?v=[a-z0-9]+/g, "?v="); if (/Arka plan/.test(t)) continue; if (t === '"me quota"' || t === '"me quota paylas"' || t === "'quota'" || t === "'/gen/quota'") continue; /* kaux8b: istek anahtarı (data-erken, onAl) ve uç adı, kullanıcı metni değil */ if (/\bhak|kredi|credit|\bTL\b|ücret|fiyat|price|plan\b|kota|quota/i.test(t)) out.push(t); }
  return createHash("sha256").update(out.join("\n")).digest("hex").slice(0, 16);
}
test("b1) K8: hak, kota, ücret, plan metinleri tabanla aynı (HTML TR+EN, K, MD, KU, KE, KD)", () => {
  /* kaux2: ?v sürümleri özetten çıkarılır (hak-cip.js / studyo-kabuk.js / ust-hesap.js gibi script src'leri "hak" sözcüğüyle eşleşiyordu;
     her ?v artışı özeti bozuyordu). Sürümsüz özet taban c8b014f0, origin/main 26b28c288 ve bu dalda aynı: metin değişmedi. */
  // dalga3f: özet yalnız düğme sözü "Tekrar dene · 1 hak" → "Yeniden dene · 1 hak" (ve aria adı) için yenilendi; hak sayısı ve öteki hak, ödeme, yasal cümleler bayt bayt aynı
  const BEK = { "gorsel.html": "b53438751cc5cd47", "en/visual.html": "bfe43cd19326f724", "assets/studyo-kabuk.js": "f03f890a4679b3be", "assets/studyo-medya.js": "e3b0c44298fc1c14",
    "assets/studyo-kurgu.js": "5e037dd1b22d26bb", "assets/studyo-kurgu-ek.js": "996ab181db810dcb", "assets/kurgu-degis.js": "ec40d76aca027bc2" }; /* gk2ux7: yalnız "için arka plan." → "arka planı." (görselin arka planı; "plan" sözcüğüyle eşleşiyor, hak metni değil). gk2ux8: KE özeti yalnız iki "Image credits …" duyurusu eklendiği için yenilendi ("credit" = görsel künyesi); tabandaki 3 dize aynen */
  for (const [f, h] of Object.entries(BEK)) assert.equal(hakParca(oku(f)), h, f);
});

/* ---------- MD: Biçim seçimi (sahte form + kit segmenti) ---------- */
function mdSahne({ en = false, kit = true } = {}) {
  const radyo = (v) => ({ id: "u-" + v, value: v, _c: false, disabled: false, attrs: {}, getAttribute(k) { return this.attrs[k] ?? null; },
    get checked() { return this._c; }, set checked(b) { if (b) R.forEach((r) => { r._c = false; }); this._c = !!b; } });
  const R = ["1", "5", "7", "10"].map(radyo); R[2]._c = true;
  const oge = (id, t, attrs = {}) => ({ id, _t: t, attrs: { ...attrs }, hidden: false, get textContent() { return this._t; }, set textContent(v) { this._t = String(v); },
    getAttribute(k) { return this.attrs[k] ?? null; }, setAttribute(k, v) { this.attrs[k] = String(v); }, removeAttribute(k) { delete this.attrs[k]; }, hasAttribute(k) { return k in this.attrs; } });
  const E = {
    "#gs-alt": oge("gs-alt", en ? "Describe your topic; we write the slides and the caption. Each slide also downloads as a separate PNG." : "Konunu yaz; slaytları ve gönderi açıklamasını biz yazalım. Her slayt ayrı PNG olarak da iner."),
    "#gs-konu-ad": oge("gs-konu-ad", "Karusel ne anlatsın?"), "#gs-konu-ipucu": oge("", "Liste…"), "#konu": oge("konu", "", { placeholder: "Örn. 7 adımlık liste" }),
    "#gs-gorsel-ad": oge("", "Slayt görselleri"), "#gs-uret-ad": oge("", "Karusel yaz"), "#gs-bos-h": oge("", "Karuselin burada kurulur"), "#gs-bos-p": oge("", "Kapaktan kapanışa…"),
    "#gs-uzunluk": oge("gs-uzunluk", ""), "#d-bos": oge("d-bos", ""), "#sonuc-baslik": oge("sonuc-baslik", "Karusel taslağın"), "#studyo-medya": oge("studyo-medya", "", { "aria-label": "Karusel taslağı" }),
  };
  const segB = ["karusel", "tek"].map((dv, i) => ({ attrs: { "data-deger": dv, "aria-checked": i ? "false" : "true" }, tabIndex: i ? -1 : 0, getAttribute(k) { return this.attrs[k] ?? null; }, setAttribute(k, v) { this.attrs[k] = String(v); } }));
  const kayit = { sec: [], change: 0, duy: [] };
  const BIC = { querySelectorAll: () => segB };
  if (kit) BIC.ckSec = (dv) => { kayit.sec.push(dv); segB.forEach((b) => { const bu = b.attrs["data-deger"] === dv; b.attrs["aria-checked"] = bu ? "true" : "false"; b.tabIndex = bu ? 0 : -1; }); };
  const $ = (s) => {
    if (s === 'input[name="length"]:checked') return R.find((r) => r.checked) || null;
    let m = s.match(/^input\[name="length"\]\[value="(\d+)"\]$/); if (m) return R.find((r) => r.value === m[1]) || null;
    if (s === "#u-7") return R[2]; if (s === 'input[name="length"]:not(#u-1)') return R[1];
    return E[s] || null;
  };
  const ctx = { konuDurum() { kayit.konu = (kayit.konu || 0) + 1; }, ornekSira: () => -1, ornekEsle() {}, ornekDegisti: false, /* gk2ux1: studyo-gk2ux1.test.mjs sınar */ T: (a, b) => (en ? b : a), MOD: "gorsel", $, String, Array, Event: class { constructor(t) { this.type = t; } }, bicimSessiz: false,
    S: { durum: (m) => kayit.duy.push(m) } };
  ctx.form = { dispatchEvent() { kayit.change++; ctx.bicimYaz(); return true; } };
  ctx.BIC = BIC; ctx.TEK_R = R[0]; ctx.KAR_SON = "";
  vm.createContext(ctx);
  const kod = ["function tekMi(", "function tekSecili(", "var BICIM_METIN=", "function metinYaz(", "function bicimYaz(", "function bicimSec(", "function bicimUygula(", "var SONUC_METIN=", "function sonucBicim("]
    .map((b) => kes(MD, b)).join("\n");
  vm.runInContext(kod + "\nthis.bicimYaz=bicimYaz;this.f={bicimSec:bicimSec,bicimUygula:bicimUygula,sonucBicim:sonucBicim,tekMi:tekMi};", ctx);
  return { f: ctx.f, ctx, R, E, segB, kayit };
}
test("c1) MD: Tek görsel seçilince #u-1 işaretli, Slayt sayısı gizli, metinler tekil; Karusel'e dönünce önceki sayı ve asıl metinler geri", () => {
  const s = mdSahne();
  s.f.bicimSec("tek");
  assert.equal(s.R[0].checked, true); assert.equal(s.E["#gs-uzunluk"].hidden, true); assert.equal(s.kayit.change, 1);
  assert.deepEqual(s.segB.map((b) => b.attrs["aria-checked"]), ["false", "true"]);
  assert.equal(s.E["#gs-alt"].textContent, "Konunu yaz; görseli ve gönderi açıklamasını biz yazalım. Görsel tek PNG olarak iner.");
  assert.equal(s.E["#gs-konu-ad"].textContent, "Görsel ne anlatsın?");
  assert.equal(s.E["#gs-uret-ad"].textContent, "Görsel yaz");
  assert.equal(s.E["#gs-gorsel-ad"].textContent, "Arka plan");
  assert.equal(s.E["#konu"].getAttribute("placeholder"), "Örn. İlk kez ev alacaklar için en önemli tek ipucu");
  assert.equal(s.E["#gs-bos-h"].textContent, "Görselin burada kurulur");
  assert.equal(s.E["#d-bos"].getAttribute("data-bicim"), "tek");
  s.f.bicimSec("karusel");
  assert.equal(s.R[2].checked, true, "7 geri"); assert.equal(s.E["#gs-uzunluk"].hidden, false);
  assert.equal(s.E["#gs-alt"].textContent, "Konunu yaz; slaytları ve gönderi açıklamasını biz yazalım. Her slayt ayrı PNG olarak da iner.");
  assert.equal(s.E["#gs-uret-ad"].textContent, "Karusel yaz"); assert.equal(s.E["#d-bos"].hasAttribute("data-bicim"), false);
  // 10 seçiliyken tek → karusel: 10 korunur
  s.R[3].checked = true; s.f.bicimSec("tek"); s.f.bicimSec("karusel"); assert.equal(s.R[3].checked, true);
  // aynı seçim tekrar: change atılmaz
  const c = s.kayit.change, dy = s.kayit.duy.length; s.f.bicimSec("karusel"); assert.equal(s.kayit.change, c); assert.equal(s.kayit.duy.length, dy, "değişmeyen seçim duyurulmaz");
  // inceleme 7: kullanıcı seçimi tek seferlik duyurulur (alan kalkar/gelir)
  assert.equal(s.kayit.duy[0], "Tek görsel: slayt sayısı gerekmez.");
  assert.equal(s.kayit.duy[1], "Karusel: slayt sayısını seçebilirsin.");
});
test("c2) MD: EN metinler; kit yoksa segment aria-checked/tabIndex elle eşlenir", () => {
  const s = mdSahne({ en: true, kit: false });
  s.f.bicimSec("tek");
  assert.equal(s.E["#gs-alt"].textContent, "Describe your topic; we write the image and the caption. It downloads as a single PNG.");
  assert.equal(s.E["#gs-konu-ad"].textContent, "What should the image say?");
  assert.equal(s.E["#gs-uret-ad"].textContent, "Write image");
  assert.deepEqual(s.segB.map((b) => [b.attrs["aria-checked"], b.tabIndex]), [["false", -1], ["true", 0]]);
});
test("c3) MD: geri yükleme (bicimUygula) taslağın biçimini forma koyar; sonuç başlığı isteğe göre", () => {
  const s = mdSahne();
  s.f.bicimUygula({ length: "1" }); assert.equal(s.R[0].checked, true);
  s.f.bicimUygula({ length: "10" }); assert.equal(s.R[3].checked, true, "karusel sayısı da geri");
  s.f.sonucBicim({ length: "1" });
  assert.equal(s.E["#sonuc-baslik"].textContent, "Görsel taslağın"); assert.equal(s.E["#studyo-medya"].getAttribute("aria-label"), "Görsel taslağı");
  s.f.sonucBicim({ length: "7" });
  assert.equal(s.E["#sonuc-baslik"].textContent, "Karusel taslağın"); assert.equal(s.E["#studyo-medya"].getAttribute("aria-label"), "Karusel taslağı");
  s.f.bicimUygula(null); s.f.bicimUygula({}); assert.equal(s.R[3].checked, true, "q yoksa dokunmaz");
  assert.deepEqual(s.kayit.duy, [], "geri yükleme sessiz (duyuru yalnız kullanıcı seçiminde)");
  assert.equal(s.ctx.bicimSessiz, false);
});
test("c4) MD: yükleme adımları ve hazır duyurusu biçime göre; Görsel dışında (Video) segment yok", () => {
  assert.match(MD, /var YUK_KAR=\[\[0,'Konunu okuyoruz…'/);
  assert.ok(MD.includes("'Kanca ve ana mesaj seçiliyor…'") && MD.includes("'Görselin metni yazılıyor…'"));
  assert.ok(MD.includes("var tk=tekMi(q);CFG.yuk=tk?YUK_TEK:YUK_KAR;CFG.hazirMetin=tk?HAZIR_TEK:HAZIR_KAR"));
  assert.match(MD, /BIC=MOD==='gorsel'\?\$\('#gs-bicim'\):null/);
  assert.match(MD, /if\(!TEK_R\)BIC=null;/);
  assert.match(MD, /if\(o&&o\.geri\)bicimUygula\(q\)/);
  assert.match(MD, /window\.addEventListener\('load',bicimYaz\)/);
  assert.ok(GC.includes("body[data-studyo=gorsel] #d-bos[data-bicim=tek] .kr-ornek-cerceve::after{content:none}"));
  const v = oku("video.html"), ve = oku("en/video.html");
  for (const h of [v, ve]) { assert.ok(!h.includes('id="gs-bicim"') && !h.includes('id="u-1"')); assert.deepEqual([...h.matchAll(/name="length"[^>]*value="(\d+)"/g)].map((m) => m[1]), ["15", "30", "60"]); }
});

/* ---------- K: brif çipi + özet adı ---------- */
test("d1) K: tekBicim istekten ya da formdan; brifAd özetin adı (kvux2: çekmece başlığı biçimden bağımsız 'Konu ve ayarlar') (TR + EN)", () => {
  for (const en of [false, true]) {
    const el = { attrs: {}, getAttribute(k) { return this.attrs[k] ?? null; }, setAttribute(k, v) { this.attrs[k] = v; } }, h = { textContent: "Konu ve ayarlar" };
    let sec = "7";
    const ctx = { T: (a, b) => (en ? b : a), String, brifEl: el, $: (s) => (s === "#cek-baslik" ? h : null), secili: () => sec };
    vm.createContext(ctx);
    vm.runInContext(kes(K, "function tekBicim(") + kes(K, "function brifAd(") + "\nthis.f={tekBicim:tekBicim,brifAd:brifAd};", ctx);
    assert.equal(ctx.f.tekBicim({ length: "1" }), true); assert.equal(ctx.f.tekBicim({ length: 1 }), true); assert.equal(ctx.f.tekBicim({ length: "7" }), false);
    assert.equal(ctx.f.tekBicim(null), false); sec = "1"; assert.equal(ctx.f.tekBicim(null), true);
    ctx.f.brifAd(true);
    assert.equal(el.attrs["aria-label"], en ? "Image brief" : "Görsel özeti"); assert.equal(h.textContent, "Konu ve ayarlar", "başlığa dokunulmaz");
    ctx.f.brifAd(false);
    assert.equal(el.attrs["aria-label"], en ? "Carousel brief" : "Karusel özeti"); assert.equal(h.textContent, "Konu ve ayarlar");
  }
  assert.ok(K.includes("if(tk)c0=[T('Biçim','Format'),T('Tek görsel','Single image')]") || /tk\?\[T\('Biçim','Format'\),T\('Tek görsel','Single image'\)\]/.test(K) || K.includes("[T('Biçim','Format'),T('Tek görsel','Single image')]"));
});

/* ---------- KU: tek görsel durumu ---------- */
test("e1) KU: st.tek yalnız Görsel + length \"1\"; tekil/birim sayısız; fazla sahne gelirse ilki", () => {
  assert.ok(KU.includes("tek:!VID&&!!det.body&&String(det.body.length)==='1'"));
  assert.ok(KU.includes(".slice(0,!VID&&det.body&&String(det.body.length)==='1'?1:MAXS)"));
  /* inceleme 6: tek görselde terim "Görsel" (pencerenin "Bu görsel için" / "Görsel önizlemesi" diliyle aynı); EN cümle içi tekilK */
  for (const [VID, tek, en, i, bek, bn, kk] of [[false, true, false, 0, "Görsel", "Tek görsel", "the image"], [false, true, true, 0, "Image", "Single image", "the image"], [false, false, false, 2, "3. slayt", "7 slayt", "3. slayt"], [false, false, true, 2, "Slide 3", "7 slides", "slide 3"], [true, true, false, 1, "2. sahne", "7 sahne", "2. sahne"]]) {
    const ctx = { VID, EN: en, T: (a, b) => (en ? b : a), st: { tek } };
    vm.createContext(ctx);
    vm.runInContext(kes(KU, "function tekMi(") + kes(KU, "function birim(") + kes(KU, "function tekil(") + kes(KU, "function tekilK(") + "\nthis.f={birim:birim,tekil:tekil,tekilK:tekilK};", ctx);
    assert.equal(ctx.f.tekil(i), bek); assert.equal(ctx.f.birim(7), bn); assert.equal(ctx.f.tekilK(i), kk);
  }
  assert.ok(KU.includes("tekil:tekil,tekilK:tekilK,"), "ctx'e açık (KD)");
  const kucuk = /tekil\([a-z]+\)\.toLocaleLowerCase\('en-US'\)/g;
  assert.deepEqual(KU.match(kucuk), ["tekil(i).toLocaleLowerCase('en-US')"], "EN cümle içi biçim tek yerden (tekilK'nin kendisi)");
  assert.equal(KD.match(kucuk), null);
  // "Görsel görseli kaldırıldı" / "Görsel görselsiz" çakışmaları kendi dalında
  assert.ok(KU.includes("S.durum(tekMi()?T('Arka plan görseli kaldırıldı.','Background image removed.'):T(tekil(i)+' görseli kaldırıldı.',tekil(i)+' image removed.'));"));
  assert.ok(KD.includes("degisDurum(tk?T('Görsel arka plansız; tema rengi kullanılır.','The image has no background; the theme color is used.'):T(tekil(i)+' görselsiz; tema rengi kullanılır.'"));
});
test("e1b) K: inceleme 6 — tek görselde brif görsel çipi sayısız (\"Görselli\"), karuselde \"Görselli · n/m\"", () => {
  for (const en of [false, true]) {
    const ctx = { T: (a, b) => (en ? b : a), VG: true, brifEtiket: () => "" };
    vm.createContext(ctx);
    vm.runInContext(kes(K, "function gorselOzet(") + "\nthis.g=gorselOzet;", ctx);
    assert.equal(ctx.g({ sahne: 1, gorselli: 1, video: 0 }, true), en ? "With images" : "Görselli");
    assert.equal(ctx.g({ sahne: 1, gorselli: 0, video: 0 }, true), en ? "No images" : "Görselsiz");
    const k = ctx.g({ sahne: 7, gorselli: 5, video: 0 }, false);
    assert.equal(k[0], en ? "With images · 5/7" : "Görselli · 5/7");
  }
  assert.ok(K.includes("[T('Görsel','Visuals'),oz?gorselOzet(oz,tk):brifEtiket('scene_images')]]"));
});
test("e1c) KE: inceleme 5 — boş durum örneği Biçim'i izler: tek görselde tek kart, dönmez, oynat yok, ekran okuyucu metni tekil", () => {
  assert.ok(KE.includes("function bicimUyg(){var tk=!VID&&bos.getAttribute('data-bicim')==='tek';if(tk===tekO)return;tekO=tk;p.scenes=tk?TEK:KAR;i=0;etiketYaz();"));
  assert.ok(KE.includes("tg.hidden=tk;if(tk||bos.hidden)dur();else if(calis)bas();ciz()}"));
  /* gk2ux1: araya yalnız yorum girdi (görünmeyen tuvale çizim yok) */
  assert.ok(/clearInterval\(zam\);if\(tekO\)return;(\/\*[^*]*\*\/)?zam=setInterval\(/.test(KE));
  assert.ok(KE.includes("attributeFilter:['hidden','data-bicim']"));
  assert.ok(KE.includes("T('Örnek görsel önizlemesi: ilk mesaj ipucu, tek görsel.','Sample image preview: a first-message tip, single image.')"));
});
test("e2) KU: tek görselde gezinme (‹ › sayaç), şerit, Slayt ekle, satır başı gizli; etiketler tekil", () => {
  assert.ok(KU.includes("if(st.tek){g.hidden=true;R.sira.hidden=true;n.hidden=true}"));
  assert.ok(KU.includes("R.serit=sr;sr.hidden=!!st.tek;"));
  assert.ok(KU.includes("R.ekle=ek;ek.hidden=!!st.tek;"));
  assert.ok(KU.includes("if(st.tek)ust.hidden=true;"));
  assert.ok(KU.includes("grup('sahne',st.tek?T('İçerik','Content'):T('Slaytlar','Slides')"));
  assert.ok(KU.includes("st.tek?T('Görsel eylemleri','Image actions')"));
  assert.ok(KU.includes("if(st.tek){R.tuval.setAttribute('aria-label',T('Görsel önizlemesi','Image preview')"));
  assert.ok(KU.includes("R.oz_sahne.textContent=st.tek?'':"));
  assert.ok(!KU.includes("' PNG':"), "dalga3c: alttaki ölçü satırı yok (biçim düğmenin rozetinde)");
  assert.ok(KU.includes("if(st.tek)kr.setAttribute('data-tek','');"));
  assert.ok(KU.includes("tekMi:tekMi,"), "ctx'e açık (KE, KD)");
  assert.ok(KU.includes("var MV={'kurgu-degis.js':'f29',"));
});

/* ---------- KE: İndir tek PNG ---------- */
test("f1) KE: tek görselde ana İndir pngAktar (gkux17: ▾ menüsünde ikincil 'PDF'); etiket 'İndir · PNG' (TR + EN); karuselde 'İndir · PDF'", () => {
  assert.ok(KE.includes("function secenekler(tek){if(VID)return vidFormat()?VINDIR:VINDIR.slice(1);return tek?[INDIR[2],INDIR[0]]:INDIR}"), "Görsel dalı aynı (kvux13: Video kendi listesinde)");
  assert.ok(KE.includes("tek=tekMi(),sc=secenekler(tek),ana=sc[0];"));
  assert.ok(KE.includes("b.appendChild(ikon('indir'))"), "indirme simgesi aynı");
  for (const [en, tek, yazi, aria] of [[false, true, "PNG", "İndir, PNG"], [true, true, "PNG", "Download, PNG"], [false, false, "PDF", "İndir, tüm slaytlar: PDF, 7 sayfa"], [true, false, "PDF", "Download, all slides: PDF, 7 pages"]]) {
    const R = { indirEk: { textContent: "" }, indirB: { a: {}, setAttribute(k, v) { this.a[k] = v; } } };
    const ctx = { T: (a, b) => (en ? b : a), VID: false, ctx: { R, tekMi: () => tek } };
    vm.createContext(ctx);
    vm.runInContext(kes(KE, "var INDIR=[") + kes(KE, "function tekMi(") + kes(KE, "function indirYaz(") + "\nthis.f={indirYaz:indirYaz};", ctx);
    ctx.f.indirYaz(7);
    assert.equal(R.indirEk.textContent, yazi); assert.equal(R.indirB.a["aria-label"], aria);
  }
});

/* ---------- KD: tek PNG dosya adı + pencere ---------- */
test("g1) KD pngAktar: tek görselde dosya smc-<ad>.png, duyuru 'PNG indirmesi başladı.'; karuselde -01", async () => {
  for (const [tek, ad, msj] of [[true, "smc-ornek.png", "PNG indirmesi başladı."], [false, "smc-ornek-01.png", "1. slaytın PNG indirmesi başladı."]]) {
    const k = { ind: [], bil: [] };
    const ctx = { VID: false, T: (a) => a, ctx: { st: { mesgul: false, sahneler: tek ? [{}] : [{}, {}], slayt: 0 }, tekMi: () => tek, M: { exportPng: () => Promise.resolve("blob") }, R: {} },
      mesgul() {}, aktarNot() {}, aktarHata() {}, bildirKapat() {}, pdfYolu: () => null, slaytYolu: () => null, proje: () => ({}), indir: (b, n) => k.ind.push(n), slug: () => "ornek", iki: (n) => ("0" + n).slice(-2), bildir: (m) => k.bil.push(m), pngKod: () => "" };
    vm.createContext(ctx);
    vm.runInContext(kes(KD, "function tekMi(") + kes(KD, "function bizimTek(") /* gk2ux3 */ + kes(KD, "function pngAktar(") + "\nthis.f={pngAktar:pngAktar};", ctx);
    ctx.f.pngAktar(); await new Promise((r) => setImmediate(r));
    assert.deepEqual(k.ind, [ad]); assert.deepEqual(k.bil, [msj]);
  }
});
test("g2) KD degisYaz: tek görselde şerit/sayaç/Önceki/sıra gizli, 'Bu görsel için', 'Esc kapatır', 'Bu görseli beğendim'; ızgara satırı CSS", () => {
  assert.ok(KD.includes("var tk=tekMi();x.serit.hidden=tk;if(tk)x.ic.setAttribute('data-tek','');else x.ic.removeAttribute('data-tek');x.say.hidden=tk;x.onc.hidden=tk;x.no.hidden=tk;"));
  assert.ok(KD.includes("x.secH.textContent=tk?T('Bu görsel için','For this image')"));
  assert.ok(KD.includes("x.ipucu.textContent=tk?T('Esc kapatır','Esc closes')"));
  assert.ok(KD.includes("tk?T('Bu görseli beğendim','Keep this image')"));
  assert.ok(KD.includes("var u0=i===0&&!tk;"), "Önceki yerine 'ilk slayt' notu da yok");
  assert.ok(KD.includes("tk?T('Görsel önizlemesi','Image preview')"));
  assert.ok(KC.includes(".kr-degis-ic[data-tek]{grid-template-rows:auto minmax(0,1fr) auto}"));
  // son slayt (n=1) → sağdaki düğme Bitti: mevcut kural
  assert.match(KD, /son=i>=n-1/);
});

/* ---------- ?v ---------- */
test("h1) ?v: değişen dosyalar tüm HTML'de yeni sürümde, eski yok (TR + EN)", () => {
  const V = { "studyo-kabuk.js": ["f82", "f81", "f80", "f79", "f78", "f77", "f76", "f75", "f74", "f73", "f72", "f71", "f70", "f69", "f68", "f67", "f66", "f65", "f64", "f63", "f62", "f61", "f60", "f59", "f58", "f57", "f56", "f55", "f54", "f53", "f52", "f51", "f50", "f49", "f46", "f47", "f48"], "studyo-medya.js": ["ap29", "ap28", "ap27", "ap26", "ap25", "ap24", "ap23", "ap22", "ap21", "ap20", "ap17", "ap18", "ap19"], "studyo-kurgu.js": ["f103", "f102", "f101", "f100", "f99", "f96", "f95", "f94", "f93", "f92", "f91", "f90", "f89", "f88", "f87", "f86", "f85", "f84", "f83", "f82", "f81", "f80", "f79", "f78", "f77", "f76", "f75", "f74", "f73", "f72", "f71", "f70", "f69", "f68", "f67", "f66", "f65", "f64", "f63", "f60", "f59", "f58", "f57", "f56", "f55", "f54", "f53", "f52", "f51", "f50", "f49", "f48", "f47", "f46", "f45", "f44", "f42", "f43", "f39", "f40", "f41"], "studyo-kurgu-ek.js": ["f52", "f51", "f50", "f49", "f48", "f47", "f46", "f45", "f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34", "f33", "f32", "f27", "f26", "f25", "f24", "f23", "f22", "f21", "f20", "f19", "f18", "f17", "f16", "f15", "f14", "f11", "f12", "f13"],
    "studyo-gorsel.css": ["f59", "f58", "f57", "f56", "f55", "f52", "f51", "f50", "f49", "f48", "f47", "f46", "f45", "f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34", "f33", "f32", "f31", "f30", "f29", "f28", "f27", "f26", "f25", "f24", "f23", "f22", "f20", "f21"], "studyo-kurgu.css": ["f44", "f43", "f42", "f41", "f40", "f39", "f38", "f37", "f36", "f35", "f34", "f33", "f32", "f31", "f30", "f29", "f28", "f27", "f24", "f23", "f22", "f21", "f20", "f19", "f18", "f17", "f16", "f13", "f14", "f15"] };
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
  }
  assert.equal(say["studyo-medya.js"], 4); assert.equal(say["studyo-kurgu.js"], 4); assert.equal(say["studyo-kurgu-ek.js"], 4); assert.equal(say["studyo-kurgu.css"], 4);
  assert.equal(say["studyo-gorsel.css"], 2); assert.ok(say["studyo-kabuk.js"] >= 20);
});
