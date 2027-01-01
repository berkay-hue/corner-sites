// node --test src/smc-hesap-hsux9.test.mjs — hsux9: Kurulum görünümü (hesap/kurulum, en/hesap/setup), yalnız istemci.
// 1) Tek adım göstergesi (UX-10): "Adım n / 3" rozeti kalktı, adım listesi tek gösterge. Tamamlanan adımda rakam yerine ✓ (HTML'de svg
//    role=img aria-label "tamamlandı" / "completed"; li.bitti ile görünür). Panel h2'si adım listesinde adı görünen adımın adı: .ck-gizli.
//    Zorunlu renklerde etkin adım Highlight (rakamın arkasında Canvas levhası yok), tamamlanan CanvasText halka + ✓.
// 2) Eylem sırası (UX-11): DOM sırası Geri, birincil, "sonra tamamla". Geniş ekranda Geri solda, birincil sağda, metin düğmesi en sağda;
//    ≤ 768 px birincil tam genişlik üstte, altında tek satırda Geri ve "sonra tamamla" (Geri yoksa metin ortada; 320'de metin düğmesi
//    kendi içinde sarar, üçüncü satıra düşmez — inceleme 1). hsux5 kararları aynı
//    (ilk kurulumda adım 3'te "sonra tamamla" yok, düzenlemede yalnız Kaydet) — hsux5 testleri sürer.
// 3) Kişisel veri notu nötr (UX-12): bildirim-uyari → kit .ck-uyari .ck-uyari--bilgi; metin bayt bayt aynı.
// 4) Seçili çip (UX-27): her temada ✓ ile başlar (yer baştan ayrılı: genişlik değişmez); zorunlu renklerde Highlight/HighlightText dolgu.
// 5) 30 kelime (HI-14): 30'da "Kelime ekle" alanı (salt okunur) ve "Ekle" aria-disabled, sayaç aria-live="polite" ve yalnız değer değişince
//    yazılır; alanda yazmaya ya da Enter'a basınca sınır cümlesi çıkar; kelime silinince açılır ve sınır cümlesi kalkar.
// 6) Yazılan biçim (VE-14 istemci): "LinkedIn" listede "LinkedIn"; tekrar denetimi sunucunun (platform.js voiceIn → gen-prompt.js fold)
//    birebir istemci kopyasıyla: "linkedin", "LINKEDIN", "lınkedın" → "Bu kelime zaten listede." (var olan dize). PUT /app/voice gövdesi aynı.
// ?v: smc-hesap.js f103 (33 HTML; hsux7 f95 üstüne), smc-hesap.css f72 (12 HTML); MV hesap-kurulum f7, hesap-ayar f14 (hsux7).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";
import { fold } from "./gen-prompt.js";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const J = oku("assets/smc-hesap.js"), JK = oku("assets/hesap-kurulum.js"), SH = oku("assets/smc-hesap.css"), SHC = oku("assets/studyo-hesap.css");
const SAYFA = [["hesap/kurulum.html", "tr"], ["en/hesap/setup.html", "en"]];
const tik = () => new Promise((r) => setTimeout(r, 0));
const ana = (x) => x.slice(x.indexOf('<section data-ekran="ana"'), x.indexOf('<section data-ekran="kapali"'));
const K = 'body[data-sayfa="kurulum"] .st-icerik ';

/* ================= HTML ================= */
test("1) HTML: rozet yok; adım listesinde rakam + ✓ (role=img, aria-label tamamlandı/completed); panel h2'leri görünür başlık .se-pb (tas2-ses: telefonda görsel gizli, odak hedefi kalır)", () => {
  const TAMAM = { tr: "tamamlandı", en: "completed" };
  for (const [p, dil] of SAYFA) {
    const a = ana(oku(p));
    assert.ok(!a.includes('id="k-adim"') && !/Adım 1 \/ 3|Step 1 of 3/.test(a), p + ": adım rozeti yok");
    assert.equal((a.match(/class="rozet/g) || []).length, 0, p);
    for (const n of [1, 2, 3]) {
      assert.ok(a.includes(`<span class="adim-no"><span class="adim-sayi">${n}</span><svg class="adim-tamam" viewBox="0 0 24 24" role="img" aria-label="${TAMAM[dil]}" focusable="false"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>`), p + ": adım " + n);
      assert.ok(a.includes(`<h2 class="se-pb" id="h-panel-${n}" tabindex="-1">`), p + ": h2 " + n);
    }
    assert.equal((a.match(/<ol class="adimlar"/g) || []).length, 1, p + ": tek gösterge");
    assert.ok(!/style=/.test(a), p + ": satır içi stil yok");
  }
  assert.ok(!JK.includes("k-adim") && !JK.includes("Adım {n} / 3"), "JK rozete dokunmuyor");
});

test("2) HTML: eylem çubuğunda DOM sırası Geri, birincil (tek data-birincil), sonra tamamla", () => {
  for (const [p] of SAYFA) {
    const a = ana(oku(p)), alt = a.slice(a.indexOf('<div class="kurulum-alt">'), a.indexOf("</form>"));
    const g = alt.indexOf('id="k-geri"'), d = alt.indexOf('id="k-devam"'), t = alt.indexOf('id="k-atla"');
    assert.ok(g > 0 && g < d && d < t, p + ": sıra");
    assert.equal((a.match(/data-birincil/g) || []).length, 1, p);
    assert.ok(alt.includes('<button type="submit" class="btn btn-ana" id="k-devam" data-birincil aria-busy="true" aria-disabled="true">'), p);
    assert.ok(alt.includes('<button type="button" class="btn btn-cizgi" id="k-geri" hidden>'), p);
  }
});

test("3) HTML: kişisel veri notu kit bilgi uyarısı; metin aynı (yalnız ton değişti)", () => {
  const METIN = {
    tr: "<strong>Kişisel veri yapıştırma.</strong> Müşteri adı, telefon ya da e-posta varsa önce sil. Örnekler talimat olarak okunmaz, yalnız örnek sayılır.",
    en: "<strong>Don’t paste personal data.</strong> Remove customer names, phone numbers or emails first. Samples are never read as instructions, only as examples.",
  };
  for (const [p, dil] of SAYFA) {
    const a = ana(oku(p));
    assert.ok(a.includes(`<div class="ck-uyari ck-uyari--bilgi"><div class="ck-uyari__govde"><p class="ck-uyari__metin">${METIN[dil]}</p></div></div>`), p);
    assert.ok(!a.includes("bildirim-uyari"), p + ": uyarı tonu yok");
  }
});

test("5) HTML: kelime sayacı aria-live polite; 'Bu kelime zaten listede.' var olan dize (TR + EN)", () => {
  for (const [p] of SAYFA) assert.match(ana(oku(p)), /<p class="sayac" id="kelime-say" aria-live="polite">0 \/ 30<\/p>/, p);
  assert.ok(JK.includes('"Bu kelime zaten listede.":"This word is already on the list.",'));
  assert.ok(JK.includes('"En fazla 30 kelime ekleyebilirsin.":"You can add up to 30 words.",'));
});

/* ================= JK: sahte DOM (hsux5 kalıbı) ================= */
class E {
  constructor(tag, id) { this.tag = tag; this.id = id || ""; this.a = {}; this.hidden = false; this.disabled = false; this._t = ""; this.value = ""; this.checked = false; this.kids = []; this.on = {}; this.odak = 0; this.cls = new Set(); }
  toggleAttribute(k, on) { if (on) this.a[k] = ""; else delete this.a[k]; return !!on; }
  setAttribute(k, v) { this.a[k] = String(v); } getAttribute(k) { return k in this.a ? this.a[k] : null; } removeAttribute(k) { delete this.a[k]; } hasAttribute(k) { return k in this.a; }
  get textContent() { return this._t + this.kids.map((k) => k.textContent).join(""); } set textContent(v) { this._t = String(v); this.kids = []; }
  set className(v) { this.cls = new Set(String(v).split(/\s+/).filter(Boolean)); } get className() { return [...this.cls].join(" "); }
  get classList() { const c = this.cls; return { toggle: (k, on) => { if (on === undefined ? !c.has(k) : on) c.add(k); else c.delete(k); }, add: (k) => c.add(k), remove: (k) => c.delete(k), contains: (k) => c.has(k) }; }
  appendChild(k) { this.kids.push(k); return k; }
  addEventListener(t, f) { (this.on[t] = this.on[t] || []).push(f); }
  fire(t, ek = {}) { const e = { type: t, button: 0, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, defaultPrevented: false, currentTarget: this, target: this, ...ek, preventDefault() { this.defaultPrevented = true; } }; for (const f of this.on[t] || []) f(e); return e; }
  focus() { this.odak++; }
}
const SEKTOR = ["", "tech", "edu"];
function kurulum({ ses } = {}) {
  const id = {}; const yap = (tag, i) => (id[i] = new E(tag, i));
  for (const i of ["k-geri", "k-devam", "k-devam-yazi", "k-atla", "k-tarih", "ton-sayac", "ton-hata", "ornek-ekle", "kelimeler", "kelime-say", "kelime", "kelime-ekle", "ozet", "h-kurulum", "f-kurulum"]) yap(i === "k-atla" ? "a" : "x", i);
  const sek = yap("select", "sektor"); sek.options = SEKTOR.map((v) => { const o = new E("option"); o.value = v; o.textContent = v || "Sektör seç"; return o; });
  Object.defineProperty(sek, "selectedIndex", { get() { return Math.max(0, SEKTOR.indexOf(this.value)); } });
  const tonlar = ["samimi", "net"].map((v) => { const x = new E("input"); x.value = v; return x; });
  const panel = [1, 2, 3].map((n) => { const p = new E("fieldset"); p.a["data-panel"] = String(n); p.hidden = n > 1; return p; });
  const orn = [1, 2, 3].map((n) => { const g = new E("div"); g.a["data-ornek"] = String(n); g.hidden = n > 1; g.ta = yap("textarea", "ornek-" + n); yap("x", "ornek-" + n + "-say"); return g; });
  const li = [1, 2, 3].map((n) => { const l = new E("li"); l.a["data-adim"] = String(n); l.btn = new E("button"); l.btn.disabled = true; return l; });
  for (const n of [1, 2, 3]) yap("h2", "h-panel-" + n);
  const L = { istek: [], hata: [], git: [] };
  const $ = (q, k) => {
    if (k) { if (q === "button") return k.btn || null; if (q === "[type=submit]") return id["k-devam"]; if (q === "textarea") return k.ta; return null; }
    if (q[0] === "#") return id[q.slice(1)] || null;
    const m = q.match(/^\[data-ornek="(\d)"\]$/); if (m) return orn[+m[1] - 1];
    return null;
  };
  const $$ = (q, k) => (k && q === "option" ? k.options : { "[data-panel]": panel, "#f-kurulum>[data-panel]": panel, ".adimlar li": li, "[data-ornek]": orn, "#tonlar input": tonlar, ".adimlar [data-adim-git]": li.map((l) => l.btn) }[q] || []);
  const C = {
    $, $$, el: (tag, cls, txt) => { const e = new E(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; },
    t: (s, p) => (p ? s.replace(/\{(\w+)\}/g, (m, k) => (p[k] != null ? String(p[k]) : m)) : s), dil: "tr", ORNEK: false, sayi: String, perf() {},
    hataYaz: (i, h) => L.hata.push(h), bildir() {}, bosMu: (b) => b.getAttribute("aria-busy") === "true" || b.getAttribute("aria-disabled") === "true",
    mesgul: (b) => { b.setAttribute("aria-busy", "true"); return () => b.removeAttribute("aria-busy"); },
    zaman: (f) => setTimeout(f, 0), notBirak() {}, gitYol: (u) => L.git.push(u), yol: () => "/genel-bakis", donusR: () => "",
    istek: (y, yon, g) => { L.istek.push([yon || "GET", y, g]); if (yon === "PUT") return Promise.resolve({ _s: 200, voice: { ...g, updated_at: "2026-12-28 09:30:00" } }); return Promise.resolve({ _s: 200, voice: ses === undefined ? null : ses }); },
    bolumYok: () => false, genelHata() {}, ekran() {}, hataGoster() {}, oturumBitti() {}, tonAd: (x) => x, tarih: (s) => s, en() {}, on: { voice: null }, tekrar() {},
  };
  const ctx = { window: {}, document: { createTextNode: (x) => { const e = new E("#text"); e.textContent = x; return e; } }, setTimeout };
  vm.runInNewContext(JK, ctx);
  const M = ctx.window.ckModul["hesap-kurulum"].kur(C);
  return {
    id, L, li, tonlar,
    async yukle() { M.kurulumYukle(); await tik(); await tik(); },
    async gonder() { id["f-kurulum"].fire("submit"); await tik(); await tik(); },
    ekle(v) { id.kelime.value = v; id["kelime-ekle"].fire("click"); },
    enter(v) { id.kelime.value = v; id.kelime.fire("keydown", { key: "Enter" }); },
    liste: () => id.kelimeler.kids.filter((k) => k.cls.has("kelime")).map((k) => k.kids[0].textContent),
    kapali: () => [id.kelime.getAttribute("aria-disabled"), id["kelime-ekle"].getAttribute("aria-disabled")],
    put: () => JSON.parse(JSON.stringify(L.istek.filter((x) => x[0] === "PUT"))),
  };
}

test("6) VE-14: kelime yazıldığı biçimde girer; tekrar katlanmış biçimde (Türkçe harf + büyük/küçük) yakalanır; PUT gövdesi aynı biçim", async () => {
  const A = kurulum({ ses: null }); await A.yukle();
  A.ekle("LinkedIn"); assert.deepEqual(A.liste(), ["LinkedIn"]); assert.equal(A.id.kelime.value, "");
  for (const v of ["linkedin", "LINKEDIN", " lınkedın ", "ＬｉｎｋｅｄＩｎ"]) {
    A.L.hata.length = 0; A.ekle(v);
    assert.deepEqual(A.liste(), ["LinkedIn"], v); assert.deepEqual(A.L.hata, ["Bu kelime zaten listede."], v); assert.equal(A.id.kelime.value, v.trim(), v + ": alanda kalır");
  }
  // aynı satırda iki yazım: ilki girer, ikincisi alanda kalır
  A.L.hata.length = 0; A.ekle("İstanbul, istanbul, Işık"); assert.deepEqual(A.liste(), ["LinkedIn", "İstanbul", "Işık"]); assert.equal(A.id.kelime.value, "istanbul");
  A.ekle("ışık"); assert.deepEqual(A.liste(), ["LinkedIn", "İstanbul", "Işık"]);
  A.ekle("Şeker"); A.ekle("şeker"); assert.deepEqual(A.liste(), ["LinkedIn", "İstanbul", "Işık", "Şeker"]);
  // gönderilen gövde: yazılan biçim (eskiden "lınkedın", "i̇stanbul")
  A.id.sektor.value = "tech"; await A.gonder(); await A.gonder(); await A.gonder();
  assert.deepEqual(A.put(), [["PUT", "/app/voice", { sector: "tech", tones: [], samples: [], banned: ["LinkedIn", "İstanbul", "Işık", "Şeker"] }]]);
  // kayıtlı ses yazıldığı gibi gelir; yeni yazım katlanarak karşılaştırılır
  const B = kurulum({ ses: { sector: "tech", tones: [], samples: [], banned: ["LinkedIn", "garanti"], updated_at: "2026-12-20 10:00:00" } }); await B.yukle();
  assert.deepEqual(B.liste(), ["LinkedIn", "garanti"]); B.ekle("GARANTİ"); assert.deepEqual(B.liste(), ["LinkedIn", "garanti"]); assert.deepEqual(B.L.hata.at(-1), "Bu kelime zaten listede.");
  assert.ok(!JK.includes("x.trim().toLocaleLowerCase('tr')"), "girilen kelime Türkçe küçük harfe çevrilmiyor (LinkedIn → lınkedın)");
  assert.ok(JK.includes("var i=$('#kelime'),yeni=i.value.split(',').map(function(x){return x.trim()}).filter(Boolean),"));
});

test("5) HI-14: 30 kelimede alan ve Ekle aria-disabled; Enter sınır cümlesini yazar; silince açılır; kayıtlı 30 kelimede yüklenince kapalı", async () => {
  const A = kurulum({ ses: null }); await A.yukle();
  assert.deepEqual(A.kapali(), [null, null]);
  A.ekle(Array.from({ length: 29 }, (_, i) => "k" + i).join(", "));
  assert.deepEqual(A.kapali(), [null, null]); assert.equal(A.id["kelime-say"].textContent, "29 / 30");
  assert.equal(A.id.kelime.readOnly, false);
  A.ekle("son"); assert.equal(A.liste().length, 30); assert.deepEqual(A.kapali(), ["true", "true"]); assert.equal(A.id["kelime-say"].textContent, "30 / 30");
  assert.equal(A.id.kelime.readOnly, true, "30'da alan salt okunur: yazılan metin alanda sessizce kalmaz");
  A.L.hata.length = 0; A.enter("fazla"); assert.equal(A.liste().length, 30); assert.deepEqual(A.L.hata, ["En fazla 30 kelime ekleyebilirsin."]);
  // inceleme 4: dolu listede alana yazmaya çalışmak da sınır cümlesini gösterir (kısayollar ve Tab değil)
  A.L.hata.length = 0; A.id.kelime.value = "";
  A.id.kelime.fire("keydown", { key: "a" }); assert.deepEqual(A.L.hata, ["En fazla 30 kelime ekleyebilirsin."]);
  for (const ek of [{ key: "Tab" }, { key: "c", metaKey: true }, { key: "Shift" }]) { A.L.hata.length = 0; A.id.kelime.fire("keydown", ek); assert.deepEqual(A.L.hata, [], JSON.stringify(ek)); }
  // bir kelime kaldırılınca açılır
  A.id.kelimeler.kids[0].kids[1].fire("click"); assert.equal(A.liste().length, 29); assert.deepEqual(A.kapali(), [null, null]); assert.equal(A.id.kelime.readOnly, false);
  const B = kurulum({ ses: { sector: "", tones: [], samples: [], banned: Array.from({ length: 30 }, (_, i) => "w" + i), updated_at: "2026-12-20 10:00:00" } }); await B.yukle();
  assert.deepEqual(B.kapali(), ["true", "true"]); assert.equal(B.id.kelime.readOnly, true);
  // sınır cümlesi kelime silinince kalkar (sahte DOM'da gerçek hata öğesiyle)
  assert.ok(JK.includes("i.readOnly=dolu;if(!dolu&&h&&h.textContent===t(SINIR))hataYaz(i,'')"));
});

test("5) inceleme 3: aria-live sayaç yalnız değer değişince yazılır (adım geçişi ve reddedilen Ekle yeniden duyurmaz)", async () => {
  const A = kurulum({ ses: null }); const s = A.id["kelime-say"]; let yaz = 0, d = "0 / 30";
  Object.defineProperty(s, "textContent", { get: () => d, set: (v) => { yaz++; d = String(v); } });
  await A.yukle(); await A.gonder(); await A.gonder(); assert.equal(yaz, 0, "0 / 30 HTML'de: adım geçişi yazmaz");
  A.ekle("LinkedIn"); assert.equal(yaz, 1); assert.equal(d, "1 / 30");
  A.ekle("linkedin"); A.ekle("a|b"); assert.equal(yaz, 1, "reddedilen ekleme sayaçı yeniden yazmaz");
  A.id["k-geri"].fire("click"); assert.equal(yaz, 1);
});

test("1) JK: tamamlanan adım li.bitti (✓ CSS ile görünür); düzenleme kipinde bitti yok", async () => {
  const A = kurulum({ ses: null }); await A.yukle();
  await A.gonder(); assert.deepEqual(A.li.map((l) => l.cls.has("bitti")), [true, false, false]);
  await A.gonder(); assert.deepEqual(A.li.map((l) => l.cls.has("bitti")), [true, true, false]);
  A.id["k-geri"].fire("click"); assert.deepEqual(A.li.map((l) => l.cls.has("bitti")), [true, false, false]);
  const B = kurulum({ ses: { sector: "tech", tones: [], samples: [], banned: [], updated_at: "2026-12-20 10:00:00" } }); await B.yukle();
  B.li[2].btn.fire("click"); assert.deepEqual(B.li.map((l) => l.cls.has("bitti")), [false, false, false]);
});

test("6) inceleme 5: istemci katla, sunucu voiceIn tekrar anahtarıyla (fold(k).f.trim() || k) birebir aynı", () => {
  const bas = JK.indexOf("var KATLA="), son = JK.indexOf("function kelimeEkle");
  assert.ok(bas > 0 && son > bas);
  const ctx = {}; vm.runInNewContext(JK.slice(bas, son) + ";this.katla=katla;", ctx);
  const sunucu = (k) => fold(k).f.trim() || k;
  const ornek = ["LinkedIn", "linkedin", "LINKEDIN", "lınkedın", "ＬｉｎｋｅｄＩｎ", "İstanbul", "I\u0307stanbul", "istanbul", "Işık", "ışık", "Şeker",
    "li\u200Bnkedin", "fiyat\uFE0F", "\uFB01yat", "fiyat", "cafe\u0301", "caf\u00E9", "\u0430pple", "apple", "\u03BFk", "ok", "\u{1D400}BC", "abc",
    "\u00AD", "\u200B", "x\u{E0041}y", "ǅ", "ẞ", "ß", "Ω", "😀", "ab\uFE0E"];
  for (const k of ornek) assert.equal(ctx.katla(k), sunucu(k), JSON.stringify(k));
  // tekrar kararları da aynı (çiftler)
  for (let i = 0; i < ornek.length; i++) for (let j = 0; j < ornek.length; j++)
    assert.equal(ctx.katla(ornek[i]) === ctx.katla(ornek[j]), sunucu(ornek[i]) === sunucu(ornek[j]), ornek[i] + " ~ " + ornek[j]);
});

/* ================= J ================= */
test("J: MV hesap-kurulum f7 (giris f8, ayar f10 hsux7)", () => {
  assert.match(J, /var MV=\{'hesap-giris\.js':'f10','hesap-ayar\.js':'f18','hesap-kurulum\.js':'f7'\}/);
});

/* ================= CSS ================= */
test("CSS (smc-hesap.css, kurulum kapsamı): ✓ geçişi, gizli h2, eylem sırası, bilgi notu, seçili çip ✓ + fc, 30 kelime kapalı görünüm; studyo-hesap.css değişmedi", () => {
  for (const k of [
    // 1) tek gösterge
    K + ":is(#k-atla,#k-tarih)[hidden]{display:none}",
    // 3) not
    K + "#f-kurulum>.form>.ck-uyari{margin-top:calc(0px - var(--s1));font:var(--t-13)}",
    // 4) çip
    K + '.secim-sira .secim label[data-genis]::after{content:"\\2713\\00a0" attr(data-genis);content:"\\2713\\00a0" attr(data-genis)/"";',
    K + ".secim-sira .secim label[data-genis]{position:relative}",
    K + ".secim-sira .secim input:checked+label[data-genis]{align-items:flex-end}",
    K + '.secim-sira .secim input:checked+label[data-genis]::before{content:"\\2713";content:"\\2713"/"";position:absolute;inset-block:0;inset-inline-start:var(--s3);display:flex;align-items:center}',
    K + ".secim-sira .secim input:checked+label{border-color:Highlight;background:Highlight;color:HighlightText;forced-color-adjust:none}",
    // 5) 30 kelime
    K + '#kelime[aria-disabled="true"]{border-style:dashed;background:var(--disabled-alan,var(--sunken))}',
    K + '#kelime-ekle[aria-disabled="true"]:hover{border-style:dashed;border-color:var(--line);background:var(--disabled-alan,var(--sunken));color:var(--ink2);cursor:not-allowed}',
  ]) assert.ok(SH.includes(k), k);
  // tas2-ses: adım göstergesi ve eylem çubuğu tasarim-ses.css'te. Kurallar aynı (✓ geçişi, zorunlu renkte Highlight, metin düğmesi kendi içinde sarar);
  // yerleşim değişti: birincil satırı doldurur, masaüstünde "sonra tamamla" altında tam satır, telefonda yanında, tek satır.
  const TS = oku("assets/tasarim-ses.css"), M = 'body[data-masa="ses"] .st-icerik ';
  for (const k of [
    // ✓ adın sonundaki boşlukta durur: adım bitince ad kaymaz ve ikiye bölünmez (1280 panelinde bölünüyordu)
    M + ".adimlar .adim-tamam{display:none;position:absolute;inset-block-start:calc(50% - 8px);inset-inline-start:calc(100% + 3px);width:10px;height:10px;fill:none;stroke:var(--ok);stroke-width:3;stroke-linecap:round;stroke-linejoin:round}",
    M + ".adimlar li.bitti .adim-tamam{display:block}",
    M + ".adimlar li.bitti .adim-sayi{display:none}",
    M + '.adimlar li[aria-current="step"]>.adim-git{border-bottom:3px solid Highlight}',
    M + ".kurulum-alt .btn{min-height:48px;margin:0}",
    M + ".kurulum-alt .btn-ana{flex:1 1 0;order:0;min-width:0}",
    M + ".kurulum-alt .btn-cizgi{flex:none}",
    M + ".kurulum-alt .btn-metin{color:var(--ink2);font:var(--t-13);white-space:normal}",
    M + ".kurulum-alt .btn-metin{flex:1 1 100%;min-height:var(--kontrol)}",
    M + ".kurulum-alt .btn-metin{flex:none;padding-inline:var(--s2)}", // telefon: bağlantı birincilin yanında tek satır
    M + ".kurulum-alt .btn-metin{flex:0 1 auto;line-height:1.3;text-align:center}", // ≤ 374 px: dar yerde kendi içinde sarar
  ]) assert.ok(TS.includes(k), k);
  for (const k of ["adim-tamam", "adim-sayi", ".kurulum-alt .btn-ana", ".kurulum-alt .btn-cizgi"]) assert.ok(!SH.includes(k), "smc-hesap.css'te eş kural kalmadı: " + k);
  // ✓ sol dolguda: çip dolgusu s3 (smc-hesap.css) ile aynı
  assert.ok(SH.includes(K + ".secim-sira .secim label{min-height:var(--kontrol);padding:0 var(--s3);"));
  assert.ok(!SH.includes("#k-adim"), "rozet kuralı kalmadı");
  assert.ok(!SH.includes(".kurulum-alt .btn-cizgi{flex:0 0 auto;min-width:var(--s-px120)}"), "inceleme 1: 320'de Geri'nin alt sınırı metni üçüncü satıra itmez");
  assert.ok(!SH.includes("tıklanınca sınır cümlesi çıkar"), "inceleme 6: CSS yorumu kitle çelişmez");
  assert.ok(!SH.includes(K + "#f-kurulum>.form>.bildirim{"), "eski not kuralı kalmadı");
  for (const k of ["adim-tamam", "adim-sayi", "ck-uyari--bilgi"]) assert.ok(!SHC.includes(k), "studyo-hesap.css değişmez: " + k);
});

/* ================= ?v ================= */
test("?v: smc-hesap.js f103 (33), smc-hesap.css f72 (12) TR + EN; eski f93–f95 / f66–f68 hiçbir HTML'de yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const say = { j: 0, sh: 0 };
  for (const p of html) {
    const h = oku(p);
    say.j += (h.match(/<script src="\/assets\/smc-hesap\.js\?v=f122" defer><\/script>/g) || []).length;
    say.sh += (h.match(/<link rel="stylesheet" href="\/assets\/smc-hesap\.css\?v=f76">/g) || []).length;
    assert.ok(!/smc-hesap\.js\?v=f9[345]"|smc-hesap\.css\?v=f6[678]"/.test(h), p);
  }
  assert.deepEqual(say, { j: 35, sh: 12 });
});
