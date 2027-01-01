// node --test src/smc-hesap-hsux5.test.mjs — hsux5: Kurulum akışı (hesap/kurulum, en/hesap/setup), yalnız istemci.
// 1) Bitince Genel bakış (OZ-2, UX-26 a, H-5; K5): ilk kurulum kaydı ?r= ya da Genel bakış'a gider; bildirim "Marka sesin kaydedildi. Şimdi ilk
//    içeriğini oluştur." (eski "…sekmesinden…" cümlesi kalktı). Bildirim varılan sayfada J sözlüğünden çevrilir (EN).
// 2) Atla ?r='yi tanır (OZ-3): J #k-atla adresini donusR() yapar; HTML href'i (Genel bakış) yedek.
// 3) Düzenleme kipi (OZ-5, UX-11; K6): kayıtlı seste adım listesi düğme (her adıma doğrudan), her adımda birincil "Kaydet", kayıttan sonra aynı
//    adımda kalınır ("Marka sesin kaydedildi."); adım rozeti, Geri ve atla gizli.
// 4) Girilenler kaybolmaz (YENİ-3): ilk kurulumda "Kurulumu sonra tamamla" dolu alan varsa önce PUT /app/voice (bağlantı meşgul), başarıda gider;
//    hata → bildirim, sayfada kalınır. Boşsa ya da yeni sekme isteniyorsa bağlantı kendi işini yapar.
// 5) Boş kayıt yok (OZ-8; K6): ilk kurulumda dört alan boşsa adım 3 birincili "Şimdilik atla" (PUT yok, atla hedefine), aynı işi yapan atla gizli.
//    B11 (boş sesin etkisi cümlesi) eklenmedi.
// 6) Kayıt tarihi ve ilk kurulum kuralı (VE-13): ilkKurulum = !voice.updated_at (alanların doluluğuna bakılmaz); kayıtlı seste başlık satırında
//    "Son güncelleme: {t}" (rozetin yerinde: kayma yok).
// İnceleme düzeltmeleri: dar ekranda gizli adım adı erişilebilir adda kalır (clip, display:none değil); adım 3'te "sonra tamamla" hep gizli
//    (birincil aynı işi yapar); düzenleme kipinde çubuk gezinme görünümünde (ol[data-duzen]: çizgi yok, halka belirgin, ad altı çizili); kayıt
//    sürerken ikinci kayıt yok (atla kaydederken Devam kapalı); düzenlemede geçerli adım düğmesinde aria-current; tarih parçası bölünmez
//    (.hs-tarih-t); adım düğmesi position:relative (eksi paylı kenar tıklanır); ÖRNEK kipinde #k-atla adresi gitYol kuralıyla (#ornek).
// ?v: smc-hesap.js f103 (33 HTML; hsux7), smc-hesap.css f72 (12 HTML); MV hesap-kurulum f7.
// hsux9: adım rozeti kalktı (adım listesi tek gösterge; tamamlanan adımda ✓) — rozet beklentileri çıkarıldı (smc-hesap-hsux9.test.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const J = oku("assets/smc-hesap.js"), JK = oku("assets/hesap-kurulum.js"), SH = oku("assets/smc-hesap.css");
const SAYFA = [["hesap/kurulum.html", "tr"], ["en/hesap/setup.html", "en"]];
const tik = () => new Promise((r) => setTimeout(r, 0));

/* ================= HTML ================= */
test("HTML: adım listesi düğme yapısında (ilk karede disabled), aria-current li'de; tarih kabı başlıktan hemen sonra gizli; atla yedek href aynı", () => {
  const AD = { tr: ["Sektör ve ton", "Örnek gönderiler", "Yasaklı kelimeler"], en: ["Sector and tone", "Sample posts", "Banned words"] }, TAMAM = { tr: "tamamlandı", en: "completed" };
  for (const [p, dil] of SAYFA) {
    const x = oku(p);
    AD[dil].forEach((ad, i) => {
      const n = i + 1;
      assert.ok(x.includes(`<li data-adim="${n}"${n === 1 ? ' aria-current="step"' : ""}><button type="button" class="adim-git" data-adim-git="${n}" disabled><span class="adim-no"><span class="adim-sayi">${n}</span><svg class="adim-tamam" viewBox="0 0 24 24" role="img" aria-label="${TAMAM[dil]}" focusable="false"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span><span class="adim-ad">${ad}</span></button></li>`), p + ": adım " + n);
    });
    assert.equal((x.match(/data-adim-git=/g) || []).length, 3, p);
    assert.match(x, /<h1 id="h-kurulum" tabindex="-1">[^<]+<\/h1>\n\s*<p class="hs-tarih" id="k-tarih" hidden><\/p>\n\s*<p class="giris-p">/, p + ": tarih başlıktan sonra, boş ve gizli");
    assert.ok(x.includes(`<a class="btn btn-metin" href="${dil === "en" ? "/en/overview" : "/genel-bakis"}" id="k-atla">`), p);
    assert.ok(!/style=/.test(x.slice(x.indexOf('<section data-ekran="ana"'), x.indexOf('<section data-ekran="kapali"'))), p + ": satır içi stil yok");
    // B11: boş sesin etkisi cümlesi eklenmedi
    assert.ok(!/genel bir tonla|generic tone/.test(x), p);
  }
});

/* ================= JK: sahte DOM ================= */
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
  closest() { return null; }
}
const SEKTOR = ["", "tech", "ecom", "edu", "other"];
const TON = ["samimi", "kurumsal", "esprili", "ogretici", "ilham", "net", "veri"];
function kurulum({ ses, donus = "", putKod = 200, putSes } = {}) {
  const id = {}; const yap = (tag, i) => (id[i] = new E(tag, i));
  for (const i of ["k-geri", "k-devam", "k-devam-yazi", "k-atla", "k-tarih", "ton-sayac", "ton-hata", "ornek-ekle", "kelimeler", "kelime-say", "kelime", "kelime-ekle", "ozet", "h-kurulum", "f-kurulum"]) yap(i === "k-atla" ? "a" : "x", i);
  id["k-atla"].setAttribute("href", "/genel-bakis");
  const sek = yap("select", "sektor"); sek.options = SEKTOR.map((v) => { const o = new E("option"); o.value = v; o.textContent = v ? "S:" + v : "Sektör seç"; return o; });
  Object.defineProperty(sek, "selectedIndex", { get() { return Math.max(0, SEKTOR.indexOf(this.value)); } });
  const tonlar = TON.map((v) => { const x = new E("input"); x.value = v; return x; });
  const panel = [1, 2, 3].map((n) => { const p = new E("fieldset"); p.a["data-panel"] = String(n); p.disabled = true; p.a["aria-busy"] = "true"; p.hidden = n > 1; return p; });
  const orn = [1, 2, 3].map((n) => { const g = new E("div"); g.a["data-ornek"] = String(n); g.hidden = n > 1; g.ta = yap("textarea", "ornek-" + n); yap("x", "ornek-" + n + "-say"); return g; });
  const li = [1, 2, 3].map((n) => { const l = new E("li"); l.a["data-adim"] = String(n); if (n === 1) l.a["aria-current"] = "step"; l.btn = new E("button"); l.btn.a["data-adim-git"] = String(n); l.btn.disabled = true; return l; });
  for (const n of [1, 2, 3]) yap("h2", "h-panel-" + n);
  const ol = new E("ol");
  const L = { istek: [], not: [], git: [], bildir: [], hata: [], ekran: [] };
  const $ = (q, k) => {
    if (k) { if (q === "button") return k.btn || null; if (q === "[type=submit]") return id["k-devam"]; if (q === "textarea") return k.ta; return null; }
    if (q[0] === "#") return id[q.slice(1)] || null;
    if (q === ".adimlar") return ol;
    let m = q.match(/^\[data-ornek="(\d)"\]$/); if (m) return orn[+m[1] - 1];
    return null;
  };
  const $$ = (q, k) => {
    if (k && q === "option") return k.options;
    return { "[data-panel]": panel, "#f-kurulum>[data-panel]": panel, ".adimlar li": li, "[data-ornek]": orn, "#tonlar input": tonlar, ".adimlar [data-adim-git]": li.map((l) => l.btn) }[q] || [];
  };
  const C = {
    $, $$, el: (tag, cls, txt) => { const e = new E(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; },
    t: (s, p) => (p ? s.replace(/\{(\w+)\}/g, (m, k) => (p[k] != null ? String(p[k]) : m)) : s), dil: "tr", ORNEK: false, sayi: String, perf() {}, hataYaz() {},
    bildir: (tr, tur) => L.bildir.push([tr, tur]), bosMu: (b) => b.getAttribute("aria-busy") === "true" || b.getAttribute("aria-disabled") === "true",
    mesgul: (b) => { b.setAttribute("aria-busy", "true"); b.setAttribute("aria-disabled", "true"); return () => { b.removeAttribute("aria-busy"); b.removeAttribute("aria-disabled"); }; },
    zaman: (f) => setTimeout(f, 0), notBirak: (tr, tur) => L.not.push([tr, tur]), gitYol: (u) => L.git.push(u),
    yol: (k) => ({ genel: "/genel-bakis", baglantilar: "/hesap/baglantilar" })[k], donusR: () => donus,
    istek: (y, yon, g) => { L.istek.push([yon || "GET", y, g]); if (yon === "PUT") return Promise.resolve(putKod === 200 ? { _s: 200, voice: putSes || { ...g, updated_at: "2026-12-28 09:30:00" } } : { _s: putKod, error: "server" }); return Promise.resolve({ _s: 200, voice: ses === undefined ? null : ses }); },
    bolumYok: (j) => j._s === 404, genelHata: (j) => L.hata.push(j._s), ekran: (a) => L.ekran.push(a), hataGoster() {}, oturumBitti() {}, tonAd: (x) => x,
    tarih: (s) => "T(" + s + ")", en() {}, on: { voice: null }, tekrar() {},
  };
  const ctx = { window: {}, document: { createTextNode: (x) => { const e = new E("#text"); e.textContent = x; return e; } }, setTimeout };
  vm.runInNewContext(JK, ctx);
  const m = ctx.window.ckModul["hesap-kurulum"].kur(C);
  const gor = (e) => !e.hidden;
  const D = { id, L, li, panel, tonlar, orn, m, ol,
    async yukle() { m.kurulumYukle(); await tik(); await tik(); },
    async gonder() { const e = id["f-kurulum"].fire("submit"); await tik(); await tik(); return e; },
    async atla(ek) { const e = id["k-atla"].fire("click", ek); await tik(); await tik(); return e; },
    async adim(n) { li[n - 1].btn.fire("click"); await tik(); },
    durum: () => ({ yazi: id["k-devam-yazi"].textContent, atla: gor(id["k-atla"]), geri: gor(id["k-geri"]),
      tarih: gor(id["k-tarih"]) ? id["k-tarih"].textContent : null, panel: panel.filter(gor).map((p) => +p.a["data-panel"]), guncel: li.findIndex((l) => l.a["aria-current"] === "step") + 1,
      dugme: li.map((l) => (l.btn.disabled ? "kapali" : "acik")), bitti: li.map((l) => l.cls.has("bitti")) }),
    put: () => JSON.parse(JSON.stringify(L.istek.filter((x) => x[0] === "PUT"))), // vm alanının dizileri: yapı karşılaştırması
  };
  return D;
}
const SES = { sector: "tech", tones: ["samimi"], samples: ["Merhaba"], banned: ["garanti"], updated_at: "2026-12-20 10:00:00" };

test("6) ilkKurulum = !voice.updated_at: ses yok → ilk kurulum (Devam, atla, adım düğmeleri kapalı, tarih yok); updated_at'li boş ses → düzenleme", async () => {
  const A = kurulum({ ses: null }); await A.yukle();
  assert.deepEqual(A.durum(), { yazi: "Devam", atla: true, geri: false, tarih: null, panel: [1], guncel: 1, dugme: ["kapali", "kapali", "kapali"], bitti: [false, false, false] });
  // eski kurala göre "boş" sayılan ama kayıtlı ses: düzenleme kipi
  const B = kurulum({ ses: { sector: "", tones: [], samples: [], banned: [], updated_at: "2026-12-18 09:00:00" } }); await B.yukle();
  assert.deepEqual(B.durum(), { yazi: "Kaydet", atla: false, geri: false, tarih: "Son güncelleme: T(2026-12-18 09:00:00)", panel: [1], guncel: 1, dugme: ["acik", "acik", "acik"], bitti: [false, false, false] });
  // tarihi olmayan (eski biçim) dolu ses: ilk kurulum kuralı alanlara bakmaz
  const C2 = kurulum({ ses: { sector: "tech", tones: [], samples: [], banned: [] } }); await C2.yukle();
  assert.equal(C2.durum().yazi, "Devam"); assert.equal(C2.durum().tarih, null);
  assert.ok(JK.includes("ilkKurulum=!guncel;"), "kural kaynakta"); assert.ok(!JK.includes("ilkKurulum=!sesDoldur"), "eski kural yok");
});

test("1) ilk kurulum bitince: PUT gövdesi aynı biçimde, bildirim yeni cümle, hedef Genel bakış; ?r= varsa ona", async () => {
  for (const [donus, hedef] of [["", "/genel-bakis"], ["/", "/"], ["/hesap/baglantilar", "/hesap/baglantilar"]]) {
    const A = kurulum({ ses: null, donus }); await A.yukle();
    A.id.sektor.value = "tech"; A.tonlar[0].checked = true; A.tonlar[0].fire("change");
    await A.gonder(); assert.deepEqual([A.durum().panel, A.durum().yazi, A.durum().bitti], [[2], "Devam", [true, false, false]]);
    await A.gonder(); assert.deepEqual([A.durum().panel, A.durum().yazi], [[3], "Kurulumu bitir"]);
    assert.equal(A.put().length, 0, "Devam kaydetmez");
    await A.gonder();
    assert.deepEqual(A.put(), [["PUT", "/app/voice", { sector: "tech", tones: ["samimi"], samples: [], banned: [] }]]);
    assert.deepEqual(A.L.not, [["Marka sesin kaydedildi. Şimdi ilk içeriğini oluştur.", "ok"]]);
    assert.deepEqual(A.L.git, [hedef], donus || "r yok");
  }
  assert.ok(!/sekmesinden|yol\('baglantilar'\)/.test(JK), "eski cümle ve Bağlantılar hedefi yok");
  assert.ok(!J.includes("sekmesinden değiştirebilirsin"));
});

test("5) boş ilk kurulumda adım 3: birincil 'Şimdilik atla', PUT 0 → atla hedefi; alan dolunca 'Kurulumu bitir'; adım 3'te atla hep gizli (eşdeğer eylem yok)", async () => {
  const A = kurulum({ ses: null, donus: "/video" }); await A.yukle();
  await A.gonder(); assert.equal(A.durum().atla, true, "adım 2'de atla var");
  await A.gonder();
  assert.deepEqual([A.durum().yazi, A.durum().atla, A.durum().geri], ["Şimdilik atla", false, true]);
  // bir örnek yazılınca (input) birincil yeniden Kurulumu bitir; atla yine gizli (bitir de kaydedip aynı hedefe gider); silinince Şimdilik atla
  A.id["ornek-1"].value = "Bir gönderi"; A.id["ornek-1"].fire("input");
  assert.deepEqual([A.durum().yazi, A.durum().atla], ["Kurulumu bitir", false]);
  A.id["ornek-1"].value = "   "; A.id["ornek-1"].fire("input");
  assert.deepEqual([A.durum().yazi, A.durum().atla], ["Şimdilik atla", false], "yalnız boşluk boş sayılır");
  // sektör seçimi de dolu sayılır
  A.id.sektor.value = "edu"; A.id.sektor.fire("change"); assert.equal(A.durum().yazi, "Kurulumu bitir");
  A.id.sektor.value = ""; A.id.sektor.fire("change");
  // Geri ile adım 2'ye dönünce atla yeniden görünür
  A.id["k-geri"].fire("click"); assert.deepEqual([A.durum().panel, A.durum().atla], [[2], true]);
  await A.gonder(); assert.equal(A.durum().atla, false);
  await A.gonder();
  assert.equal(A.put().length, 0, "boş kayıt yok"); assert.deepEqual(A.L.git, ["/video"]); assert.deepEqual(A.L.not, [], "kaydedildi denmez");
});

test("4) YENİ-3: 'sonra tamamla' dolu alanda önce kaydeder (meşgul), başarıda gider; hata → bildirim, kalınır; boş / değiştirici tuş → bağlantı kendi işini yapar", async () => {
  // dolu, başarı
  const A = kurulum({ ses: null }); await A.yukle();
  A.id.sektor.value = "edu"; A.id.sektor.fire("change"); await A.gonder();
  A.id["ornek-1"].value = " Yeni dönem başladı. "; A.id["ornek-1"].fire("input");
  const e = A.id["k-atla"].fire("click");
  assert.equal(e.defaultPrevented, true); assert.equal(A.id["k-atla"].getAttribute("aria-busy"), "true", "kayıt sürerken meşgul");
  // meşgulken ikinci tık yeni istek açmaz
  const e2 = A.id["k-atla"].fire("click"); assert.equal(e2.defaultPrevented, true);
  await tik(); await tik();
  assert.deepEqual(A.put(), [["PUT", "/app/voice", { sector: "edu", tones: [], samples: ["Yeni dönem başladı."], banned: [] }]]);
  assert.deepEqual(A.L.not, [["Marka sesin kaydedildi.", "ok"]]); assert.deepEqual(A.L.git, ["/genel-bakis"]);
  // yarış: atla kaydederken Devam kapalı (aria-disabled), Devam/Bitir ikinci PUT açmaz; yanıt gelince Devam yeniden açılır
  const R = kurulum({ ses: null }); await R.yukle();
  R.id.sektor.value = "tech"; R.id.sektor.fire("change");
  R.id["k-atla"].fire("click");
  assert.equal(R.id["k-devam"].getAttribute("aria-disabled"), "true", "Devam kapalı");
  R.id["f-kurulum"].fire("submit"); R.id["f-kurulum"].fire("submit");
  assert.deepEqual(R.durum().panel, [1], "Devam ilerlemez");
  await tik(); await tik();
  assert.equal(R.put().length, 1, "tek PUT"); assert.deepEqual(R.L.git, ["/genel-bakis"]);
  assert.equal(R.id["k-devam"].getAttribute("aria-disabled"), null, "Devam yeniden açık");
  // dolu, sunucu hatası: genelHata, gidiş yok, bağlantı yeniden kullanılabilir
  const B = kurulum({ ses: null, putKod: 500 }); await B.yukle();
  B.tonlar[2].checked = true; B.tonlar[2].fire("change");
  const eb = await B.atla();
  assert.equal(eb.defaultPrevented, true); assert.equal(B.put().length, 1); assert.deepEqual(B.L.hata, [500]); assert.deepEqual(B.L.git, []); assert.deepEqual(B.L.not, []);
  assert.equal(B.id["k-atla"].getAttribute("aria-busy"), null);
  // 400: alan bildirimi
  const B4 = kurulum({ ses: null, putKod: 400 }); await B4.yukle(); B4.tonlar[0].checked = true; B4.tonlar[0].fire("change"); await B4.atla();
  assert.deepEqual(B4.L.bildir, [["Marka sesi kaydedilemedi. Alanları kontrol edip yeniden dene.", "hata"]]); assert.deepEqual(B4.L.git, []);
  // boş: varsayılan gidiş (href), istek yok
  const Cb = kurulum({ ses: null }); await Cb.yukle(); const ec = await Cb.atla();
  assert.equal(ec.defaultPrevented, false); assert.equal(Cb.put().length, 0);
  // yeni sekme (Ctrl/⌘ ya da orta tık): sayfa kalır, veri kaybolmaz → dokunulmaz
  const Dm = kurulum({ ses: null }); await Dm.yukle(); Dm.id.sektor.value = "tech";
  for (const ek of [{ ctrlKey: true }, { metaKey: true }, { button: 1 }, { shiftKey: true }]) { const x = await Dm.atla(ek); assert.equal(x.defaultPrevented, false, JSON.stringify(ek)); }
  assert.equal(Dm.put().length, 0);
});

test("3) düzenleme kipi: adım düğmeleri doğrudan gider (odak panel başlığına), her adımda 'Kaydet'; kayıt aynı adımda kalır, tarih yenilenir; Geri/atla yok", async () => {
  const A = kurulum({ ses: SES }); await A.yukle();
  assert.deepEqual(A.durum(), { yazi: "Kaydet", atla: false, geri: false, tarih: "Son güncelleme: T(2026-12-20 10:00:00)", panel: [1], guncel: 1, dugme: ["acik", "acik", "acik"], bitti: [false, false, false] });
  // çubuk gezinme görünümünde (ol[data-duzen]); geçerli adım düğmesi de aria-current; tarih parçası ayrı (bölünmez)
  assert.equal(A.ol.hasAttribute("data-duzen"), true);
  assert.deepEqual(A.li.map((l) => l.btn.getAttribute("aria-current")), ["step", null, null]);
  const tp = A.id["k-tarih"].kids; assert.deepEqual(tp.map((k) => [k.tag, k.className, k.textContent]), [["#text", "", "Son güncelleme: "], ["span", "hs-tarih-t", "T(2026-12-20 10:00:00)"]]);
  // tek yasaklı kelime değişikliği: adım 3'e git + Kaydet (önce 2 Devam + Bitir)
  await A.adim(3);
  assert.deepEqual([A.durum().panel, A.durum().guncel, A.durum().yazi, A.durum().geri], [[3], 3, "Kaydet", false]);
  assert.deepEqual(A.li.map((l) => l.btn.getAttribute("aria-current")), [null, null, "step"]);
  assert.equal(A.id["h-panel-3"].odak, 1);
  A.id.kelime.value = "mucize"; A.id["kelime-ekle"].fire("click");
  await A.gonder();
  assert.deepEqual(A.put(), [["PUT", "/app/voice", { sector: "tech", tones: ["samimi"], samples: ["Merhaba"], banned: ["garanti", "mucize"] }]]);
  assert.deepEqual(A.L.bildir, [["Marka sesin kaydedildi.", "ok"]]); assert.deepEqual(A.L.git, []); assert.deepEqual(A.L.not, []);
  assert.deepEqual([A.durum().panel, A.durum().yazi], [[3], "Kaydet"], "aynı adımda kalınır");
  assert.equal(A.durum().tarih, "Son güncelleme: T(2026-12-28 09:30:00)");
  assert.equal(A.id["h-kurulum"].odak, 0, "odak başlığa sıçramaz (Kaydet'te kalır)");
  // adım 1'de Kaydet de kaydeder (ilerlemez); aynı adıma tık bir şey yapmaz
  await A.adim(1); const od = A.id["h-panel-1"].odak; await A.adim(1); assert.equal(A.id["h-panel-1"].odak, od);
  await A.gonder(); assert.equal(A.put().length, 2); assert.deepEqual(A.durum().panel, [1]);
  // düzenlemede tümü boşaltılabilir: kayıt yapılır (Şimdilik atla yalnız ilk kurulumda)
  A.id.sektor.value = ""; A.tonlar.forEach((x) => { x.checked = false; }); A.id["ornek-1"].value = ""; A.id["ornek-1"].fire("input");
  await A.adim(3); assert.equal(A.durum().yazi, "Kaydet");
  // kayıt sürerken ikinci Kaydet PUT açmaz
  A.id["f-kurulum"].fire("submit"); A.id["f-kurulum"].fire("submit"); await tik(); await tik(); assert.equal(A.put().length, 3);
  // ilk kurulumda adım düğmeleri tıklanamaz (disabled; olay gelse de yok sayılır); çubuk sihirbaz görünümünde, aria-current yalnız li'de
  const B = kurulum({ ses: null }); await B.yukle(); await B.adim(3); assert.deepEqual(B.durum().panel, [1]);
  assert.equal(B.ol.hasAttribute("data-duzen"), false); assert.deepEqual(B.li.map((l) => l.btn.getAttribute("aria-current")), [null, null, null]);
});

/* ================= J ================= */
test("2) J: #k-atla adresi donusR() (yoksa HTML yedeği); ÖRNEK kipinde gitYol kuralı (#ornek); C.tarih, MV f5, EN sözlükte yeni bildirimler", () => {
  const kod = J.slice(J.indexOf("(function(){var a=$('#k-atla')"), J.indexOf("\n", J.indexOf("(function(){var a=$('#k-atla')")));
  const kos = (r, ORNEK = false) => { const a = new E("a", "k-atla"); a.setAttribute("href", "/genel-bakis"); vm.runInNewContext(kod, { $: (q) => (q === "#k-atla" ? a : null), donusR: () => r, yol: () => "/genel-bakis", ORNEK, API: "https://api.x" }); return a.getAttribute("href"); };
  assert.equal(kos(""), "/genel-bakis"); assert.equal(kos("/"), "/"); assert.equal(kos("/en/ai-video"), "/en/ai-video");
  // ÖRNEK: gitYol ile aynı (# yoksa #ornek) — ?r= yokken de boş formda doğrudan tık örnek kipte kalır
  assert.equal(kos("/hesap/baglantilar", true), "/hesap/baglantilar#ornek"); assert.equal(kos("/video", true), "/video#ornek"); assert.equal(kos("", true), "/genel-bakis#ornek");
  assert.ok(J.includes("function gitYol(u){if(ORNEK&&API&&u.indexOf('#')<0)u+='#ornek';"), "kural gitYol ile aynı");
  assert.match(J, /var MV=\{'hesap-giris\.js':'f10','hesap-ayar\.js':'f18','hesap-kurulum\.js':'f7'\}/);
  assert.ok(J.includes("tonAd:tonAd,tarih:tarih,"), "C.tarih");
  // notBirak ile Genel bakış'ta gösterilen cümleler J sözlüğünde (modül orada yüklenmez)
  assert.ok(J.includes('"Marka sesin kaydedildi.":"Your brand voice is saved.",'));
  assert.ok(J.includes('"Marka sesin kaydedildi. Şimdi ilk içeriğini oluştur.":"Your brand voice is saved. Now create your first content.",'));
  assert.ok(J.includes('"Son güncelleme: {t}":"Last updated: {t}",'));
  for (const [tr, en] of [["Kaydet", "Save"], ["Şimdilik atla", "Skip for now"]]) assert.ok(JK.includes(`"${tr}":"${en}",`), tr);
  // PUT gövdesi tek yerde, biçimi aynı (sector, tones, samples trim+boşsuz, banned)
  assert.ok(JK.includes("function govdeAl(){return {sector:$('#sektor').value,tones:secilenTon(),samples:[1,2,3].map(function(i){return $('#ornek-'+i).value.trim()}).filter(Boolean),banned:kelimeler.slice()}}"));
  assert.equal((JK.match(/istek\('\/app\/voice','PUT'/g) || []).length, 1);
});

/* ================= CSS ================= */
test("CSS (smc-hesap.css, kurulum kapsamı): adım düğmesi görünümü eski li ile aynı, 44 px dokunma; tarih rozet yerinde; gizlenenler [hidden]; eski li>span seçicisi yok", () => {
  const K = 'body[data-sayfa="kurulum"] .st-icerik ';
  for (const k of [
    K + ".adimlar .adim-git{--adim-pay:calc((var(--isaret-k) - var(--dokunma)) / 2);position:relative;display:flex;",
    "min-width:var(--dokunma);min-height:var(--dokunma);margin:var(--adim-pay) 0;padding:0;border:0;",
    "@media (max-width:520px){" + K + '.adimlar li:not([aria-current="step"])>.adim-git{margin-inline:var(--adim-pay)}}',
    K + ".adimlar .adim-git:enabled{cursor:pointer}",
    K + ".adimlar .adim-git:focus-visible{outline:var(--odak-kalin) solid var(--focus);outline-offset:calc(var(--odak-kalin) * -1)}",
    K + ":is(#k-atla,#k-tarih)[hidden]{display:none}",
    K + ".ekran-bas{grid-template-columns:max-content minmax(0,1fr)}",
    K + ".ekran-bas>#k-tarih{grid-column:2;grid-row:1;align-self:center;justify-self:end;margin:0;color:var(--ck-mute);font:var(--t-12);text-align:end}",
    // ≤ 520 px: ad görünmez ama erişilebilir adda kalır (.ck-gizli kalıbı)
    K + '.adimlar li:not([aria-current="step"]) .adim-ad{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}',
    // düzenleme kipi: gezinme görünümü (yalnız renk/çizgi; kayma yok)
    K + ".adimlar[data-duzen] li::before{visibility:hidden}",
    K + '.adimlar[data-duzen] li:not([aria-current="step"])>.adim-git:enabled .adim-no{border-color:currentColor;color:inherit}',
    K + '.adimlar[data-duzen] li:not([aria-current="step"])>.adim-git:enabled .adim-ad{text-decoration:underline;text-underline-offset:0.2em}',
    K + "#k-tarih>.hs-tarih-t{white-space:nowrap}",
  ]) assert.ok(SH.includes(k), k);
  assert.ok(!SH.includes('.adimlar li:not([aria-current="step"]) .adim-ad{display:none}'), "adı silen display:none yok");
  assert.ok(!/kurulum"\] \.st-icerik \.adimlar li(:not\(\[aria-current="step"\]\))?>span/.test(SH), "eski li>span seçicileri kalmadı");
  // studyo-hesap.css (39 HTML) değişmez
  assert.ok(!oku("assets/studyo-hesap.css").includes("adim-git"));
});

/* ================= ?v ================= */
test("?v: smc-hesap.js f103 (33; hsux7), smc-hesap.css f72 (12) TR + EN; eski f89–f93 / f63–f66 yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const say = { j: 0, sh: 0 };
  for (const p of html) {
    const h = oku(p);
    say.j += (h.match(/<script src="\/assets\/smc-hesap\.js\?v=f122" defer><\/script>/g) || []).length;
    say.sh += (h.match(/<link rel="stylesheet" href="\/assets\/smc-hesap\.css\?v=f76">/g) || []).length;
    assert.ok(!/smc-hesap\.js\?v=f(89|9[0-3])"|smc-hesap\.css\?v=f6[3-6]"/.test(h), p);
  }
  assert.deepEqual(say, { j: 35, sh: 12 });
});
