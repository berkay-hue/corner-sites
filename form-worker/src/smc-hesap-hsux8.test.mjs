// node --test src/smc-hesap-hsux8.test.mjs — hsux8: açık sayfa sonuç ekranları tek kalıp, kayıt mobil düzeni (TR + EN), yalnız istemci.
// 1) Sonuç ekranları au-durum: şifre unuttum "gonderildi" (zarf, tek başlık, adres cümlesi, Yeniden gönder çizgi + Başka bir adres yaz metin,
//    Girişe dön; amber yok) ve şifre yenile "gecersiz" (au-durum-hata, tek başlık, 1 saat açıklaması, amber Yeni bağlantı iste, Girişe dön).
//    Sonuç gelince formun ekran-bas'ı ana bölümle birlikte gizlenir (ekran()). "Başka bir adres yaz" formu adres dolu geri açar, odak alanda.
//    Biletsiz şifre yenilemede "geçersiz" kararı smc-hesap.js acikBasla'da modül beklenmeden verilir (hsux3 sonraki iş).
// 2) Sıfırlama sınırı: gönderildi ekranında sabit cümle; sayı W FORGOT_EMAIL_MAX ile aynı; her durumda aynı (hesabın varlığını açığa çıkarmaz).
// 3) Onay kutusu: align-items:start, kutu ilk satırın ortasında ((satır − kutu)/2); ipucu/hata/bağlantı girintisi kutu sütunu + aralık.
// 4) Kayıt hata özeti: #k-ozet bildirim-hata role=alert "{n} alanı düzelt" / "Fix {n} fields"; alan hataları kalır, odak ilk hatalı alanda.
//    Sayı gönderimde işaretlenen alanların kurallarla sessiz sınanmasından gelir (yazmak sayıyı düşürmez, alan geçerli olunca düşer);
//    yerinde güncelleme aria-live="off", duyuru yalnız gönderimde.
// 5) Sol panel tikleri ve rozet noktası nötr (--au-tik = sahne ikincil mürekkebi); kart metinleri (hak) aynı.
// ?v: smc-hesap.js f103 (33 HTML; hsux7 artırdı, hsux8 f90), studyo-auth.css f18 (16 HTML); MV hesap-giris f8.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const J = oku("assets/smc-hesap.js"), JG = oku("assets/hesap-giris.js"), SA = oku("assets/studyo-auth.css"), SC = oku("assets/studyo.css");
const W = readFileSync(new URL("./platform.js", import.meta.url), "utf8");
function dilim(src, bas, son) { const i = src.indexOf(bas); assert.ok(i >= 0, bas); const j = src.indexOf(son, i); assert.ok(j > i, son); return src.slice(i, j + son.length); }
function bolum(html, ekran) { const i = html.search(new RegExp(`<section (class="auth" )?data-ekran="${ekran}"`)); assert.ok(i >= 0, ekran); return html.slice(i, html.indexOf("</section>", i)); }

const HU = [["hesap/sifre-unuttum.html", "tr"], ["en/hesap/forgot-password.html", "en"]];
const HY = [["hesap/sifre-yenile.html", "tr"], ["en/hesap/reset-password.html", "en"]];
const HK = [["hesap/kayit.html", "tr"], ["en/hesap/register.html", "en"]];
const FORGOT_MAX = +(/FORGOT_EMAIL_MAX = (\d+)/.exec(W) || [])[1];

/* ================= 1) HTML: gönderildi ve geçersiz ekranları au-durum ================= */
test("1a) şifre unuttum TR + EN: 'gonderildi' au-durum bölümü — zarf ikonu, tek başlık, adres cümlesi, tek eylem satırı, Girişe dön; amber yok", () => {
  const M = {
    tr: { h: "E-postanı kontrol et", c: "adresi kayıtlıysa bağlantı yolda. Gelen kutuna ve istenmeyen klasörüne bak.", n: "Birkaç dakikada gelmezse yeniden iste. Bağlantı yalnız bir kez kullanılır.", y: "Yeniden gönder", b: "Başka bir adres yaz", g: ['/hesap/giris', "Girişe dön"] },
    en: { h: "Check your email", c: "— if this address is registered, the link is on its way. Check your inbox and spam folder.", n: "If it doesn’t arrive in a few minutes, ask again. The link works only once.", y: "Send again", b: "Enter a different address", g: ['/en/hesap/login', "Back to log in"] } };
  for (const [p, dl] of HU) {
    const x = oku(p), m = M[dl], s = bolum(x, "gonderildi");
    assert.match(s, /^<section data-ekran="gonderildi" aria-labelledby="h-sifre-tamam" hidden>\s*<div class="au-kart au-durum">/, p);
    assert.ok(s.includes('<span class="st-simge" aria-hidden="true"><svg class="ikon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg></span>'), p + ": zarf");
    assert.equal((s.match(/<h[12]\b/g) || []).length, 1, p + ": tek başlık");
    assert.ok(s.includes(`<div class="ekran-bas">\n        <h2 id="h-sifre-tamam" tabindex="-1">${m.h}</h2>\n        <p class="giris-p"><span class="kullanici" id="sifre-adres"></span> <span>${m.c}</span></p>`), p + ": başlık + adres cümlesi ekran-bas'ta (durumH1)");
    assert.ok(s.includes(`<p class="ince">${m.n} <span id="sifre-sinir">`), p + ": var olan not aynen");
    assert.ok(s.includes(`<div class="au-eylem">\n        <button type="button" class="btn btn-cizgi" id="sifre-tekrar">${m.y}</button>\n        <button type="button" class="btn btn-metin" id="sifre-baska">${m.b}</button>\n      </div>`), p + ": eylem satırı");
    assert.ok(s.includes(`<p class="alt-gecis"><a class="bag" href="${m.g[0]}">${m.g[1]}</a></p>`), p + ": Girişe dön");
    assert.ok(!/btn-ana|data-birincil|data-ck-birincil/.test(s), p + ": bekleme ekranında amber yok");
    // ana bölüm: eski #sifre-tamam kalktı, form ve başlığı yerinde
    const a = bolum(x, "ana");
    assert.ok(!a.includes("sifre-tamam") && !a.includes("sifre-tekrar"), p + ": ana bölümde sonuç yok");
    assert.equal((x.match(/id="(sifre-tamam|h-sifre-tamam|sifre-adres|sifre-tekrar|sifre-baska)"/g) || []).length, 4, p + ": id'ler tek");
  }
});

test("1b) şifre yenile TR + EN: 'gecersiz' au-durum-hata bölümü — tek başlık, 1 saat açıklaması, tek amber Yeni bağlantı iste, Girişe dön; eski #yenile-hata yok", () => {
  const M = {
    tr: { h: "Bu bağlantı geçersiz ya da süresi dolmuş", a: "Bağlantı 1 saat geçerli ve tek kullanımlık.", b: ['/hesap/sifre-unuttum', "Yeni bağlantı iste"], g: ['/hesap/giris', "Girişe dön"], gp: "Bu sayfaya e-postandaki bağlantıyla geldin. Bağlantı 1 saat geçerli ve tek kullanımlık." },
    en: { h: "This link is invalid or has expired", a: "The link is valid for 1 hour and works once.", b: ['/en/hesap/forgot-password', "Request a new link"], g: ['/en/hesap/login', "Back to log in"], gp: "You came here from the link in your email. It is valid for 1 hour and works once." } };
  for (const [p, dl] of HY) {
    const x = oku(p), m = M[dl], s = bolum(x, "gecersiz");
    assert.match(s, /^<section data-ekran="gecersiz" aria-labelledby="h-yenile-gecersiz" hidden>\s*<div class="au-kart au-durum au-durum-hata" role="alert">\s*<span class="st-simge st-simge-hata" aria-hidden="true">/, p);
    assert.equal((s.match(/<h[12]\b/g) || []).length, 1, p);
    assert.ok(s.includes(`<div class="ekran-bas">\n        <h2 id="h-yenile-gecersiz" tabindex="-1">${m.h}</h2>\n        <p class="giris-p">${m.a}</p>\n      </div>`), p);
    assert.equal((s.match(/btn-ana/g) || []).length, 1, p + ": tek amber");
    assert.ok(s.includes(`<a class="btn btn-ana btn-tam" href="${m.b[0]}">${m.b[1]}</a>`), p);
    assert.ok(s.includes(`<p class="alt-gecis"><a class="bag" href="${m.g[0]}">${m.g[1]}</a></p>`), p);
    assert.ok(!x.includes("yenile-hata"), p + ": eski kutu kalktı");
    assert.ok(bolum(x, "ana").includes(`<p class="giris-p">${m.gp}</p>`), p + ": formun cümlesi aynı");
  }
  // HD'nin geçersiz başlığıyla aynı dil (tek kalıp)
  assert.ok(oku("hesap/eposta-dogrula.html").includes(">Bu bağlantı geçersiz ya da süresi dolmuş</h2>"));
  assert.ok(oku("en/hesap/verify-email.html").includes(">This link is invalid or has expired</h2>"));
});

/* ================= 2) sıfırlama sınırı ================= */
test("2) sınır cümlesi TR + EN sabit; sayı W FORGOT_EMAIL_MAX ile aynı; JS'te sınır dalı yok (her durumda aynı cümle)", () => {
  assert.equal(FORGOT_MAX, 3);
  assert.ok(oku(HU[0][0]).includes(`<span id="sifre-sinir">Aynı adrese saatte en çok ${FORGOT_MAX} bağlantı gönderilir.</span>`));
  assert.ok(oku(HU[1][0]).includes(`<span id="sifre-sinir">At most ${FORGOT_MAX} links are sent to the same address per hour.</span>`));
  assert.ok(!/sifre-sinir/.test(JG) && !/sifre-sinir/.test(J), "cümle istemci koduyla değişmez, gizlenmez");
});

/* ---- sahte öğe ---- */
class E {
  constructor(ad, log) { this.ad = ad; this.log = log; this.attrs = {}; this.dinle = {}; this.hidden = false; this.value = ""; this.checked = true; this._t = ""; this.disabled = true; this.tip = "text"; }
  get textContent() { return this._t; } set textContent(v) { this._t = String(v); }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; } removeAttribute(k) { delete this.attrs[k]; } hasAttribute(k) { return k in this.attrs; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  tetik(t, e = {}) { for (const f of this.dinle[t] || []) f.call(this, { preventDefault() {}, ...e }); }
  focus() { this.log.push("odak:" + this.ad); }
  contains(x) { return !!(x && x.ic === this.ad); }
}

function jg({ dil = "tr", sayfa = "unuttum", hash = "", yanit = { _s: 200 }, aktif = null } = {}) {
  const log = [], el = {}, yap = (q) => (el[q] = el[q] || new E(q, log));
  const liste = { unuttum: ["#f-sifre", "#s-eposta", "#sifre-tekrar", "#sifre-baska", "#sifre-adres"], yenile: ["#f-sifre-yeni", "#y-sifre", "#y-sifre2"],
    kayit: ["#f-kayit", "#k-ad", "#k-eposta", "#k-sifre", "#k-kvkk", "#k-ai", "#k-hp", "#k-ozet", "#k-ozet-m"] }[sayfa];
  for (const q of liste) yap(q);
  if (el["#k-ozet"]) el["#k-ozet"].hidden = true;
  const dugme = new E("dugme", log), EN = {};
  const alanlar = ["#k-ad", "#k-eposta", "#k-sifre", "#k-kvkk", "#k-ai"].map((q) => el[q]).filter(Boolean);
  const t = (k, p) => { let r = dil === "en" && EN[k] ? EN[k] : k; if (p) r = r.replace(/\{(\w+)\}/g, (m, x) => (p[x] != null ? String(p[x]) : m)); return r; };
  const $ = (q, k) => (q === "[type=submit]" && k ? dugme : el[q] || null);
  const $$ = (q, k) => (q === '[aria-invalid="true"]' ? alanlar.filter((a) => a.attrs["aria-invalid"] === "true") : []);
  const hataYaz = (i, tr) => { if (tr) i.attrs["aria-invalid"] = "true"; else delete i.attrs["aria-invalid"]; log.push("hata:" + i.ad + (tr ? "+" : "-")); };
  const C = { $, $$, el: () => new E("x", log), t, dil, ORNEK: false, T0: 0, perf() {}, hataYaz, epostaBak: (i) => { hataYaz(i, EPOSTA_HATA(i.value)); return !EPOSTA_HATA(i.value); }, epostaHata: EPOSTA_HATA,
    ilkHata: (f) => { const x = alanlar.find((a) => a.attrs["aria-invalid"] === "true"); if (x) x.focus(); return !x; }, bildir: (m) => log.push("bildir:" + m), bosMu: () => false, mesgul: () => () => {}, zaman: setTimeout,
    notBirak() {}, gitYol() {}, rEk: (x) => x, yol: (k) => k, istek: (y) => { log.push("istek:" + y); return Promise.resolve(yanit); }, tokenYaz() {}, sahipBak() {}, bolumYok: () => false, uyelikKapali() {}, genelHata: () => log.push("genelHata"),
    adresTemizle() {}, ekran: (a, o) => log.push("ekran:" + a + (o ? "+odak" : "")), hataGoster() {}, tekrar() {}, tokenAl: () => null, en: (o) => Object.assign(EN, o) };
  const d = { querySelector: () => null, createElement: () => new E("script", log), createTextNode: () => ({}), head: new E("head", log), activeElement: aktif };
  const w = { document: d, location: { hash }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, Date, setTimeout, Promise };
  w.window = w;
  vm.runInNewContext(JG, w);
  w.ckModul["hesap-giris"].kur(C);
  return { el, log, dugme, EN, t };
}
const bitir = () => new Promise((r) => setTimeout(r, 0));
/* J'deki gerçek epostaHata (EPOSTA ile) — sessiz sayım ve epostaBak aynı kuralı kullanır */
function epostaHataAl() { const w = {}; vm.runInNewContext("var EPOSTA=/" + /EPOSTA=\/(.*?)\/;/.exec(J)[1] + "/;" + dilim(J, "function epostaHata(v){", "}\n") + "this.f=epostaHata;", w); return w.f; }
const EPOSTA_HATA = epostaHataAl();

/* ================= 1) JG: gönderildi / başka adres / geçersiz ================= */
test("1c) şifre unuttum: başarıda adres yazılır, 'gonderildi' ekranı odakla açılır (form gizlenmez, ekran() ana bölümü saklar); hata dallarında ekran değişmez", async () => {
  const a = jg({ yanit: { _s: 200 } });
  a.el["#s-eposta"].value = " deniz@ornekajans.com.tr ";
  a.el["#f-sifre"].tetik("submit"); await bitir();
  assert.equal(a.el["#sifre-adres"].textContent, "deniz@ornekajans.com.tr");
  assert.equal(a.log.at(-1), "ekran:gonderildi+odak");
  assert.equal(a.el["#f-sifre"].hidden, false, "form kendi hidden'ı ile gizlenmez (ana bölüm gizlenir)");
  // 503 mail: bildirim, ekran yok
  const b = jg({ yanit: { _s: 503, error: "mail" } }); b.el["#s-eposta"].value = "a@b.co"; b.el["#f-sifre"].tetik("submit"); await bitir();
  assert.ok(!b.log.some((x) => x.startsWith("ekran:")), b.log.join(","));
  // 400: alan hatası, ana ekran + odak alanda
  const c = jg({ yanit: { _s: 400, error: "email" } }); c.el["#s-eposta"].value = "a@b.co"; c.el["#f-sifre"].tetik("submit"); await bitir();
  assert.deepEqual(c.log.slice(-4), ["hata:#s-eposta+", "bildir:", "ekran:ana", "odak:#s-eposta"]);
  assert.ok(!JG.includes("#sifre-tamam"), "eski kutuya başvuru yok");
});

test("1d) 'Başka bir adres yaz': bildirim temizlenir, form (adres dolu) geri açılır, odak e-posta alanında; Yeniden gönder ekranı değiştirmez", async () => {
  const a = jg();
  a.el["#s-eposta"].value = "deniz@ornekajans.com.tr";
  a.el["#f-sifre"].tetik("submit"); await bitir();
  a.el["#sifre-baska"].tetik("click");
  assert.deepEqual(a.log.slice(-3), ["bildir:", "ekran:ana", "odak:#s-eposta"]);
  assert.equal(a.el["#s-eposta"].value, "deniz@ornekajans.com.tr", "adres korunur");
  const n = a.log.length; a.el["#sifre-tekrar"].tetik("click"); await bitir();
  assert.deepEqual(a.log.slice(n), ["istek:/auth/forgot", "bildir:Bağlantı yeniden gönderildi."]);
});

test("1d-2) 'Yeniden gönder' önce 503 sonra 400: forma dönerken eski 503 bildirimi temizlenir (forma taşınmaz)", async () => {
  const a = jg({ yanit: { _s: 200 } });
  a.el["#s-eposta"].value = "deniz@ornekajans.com.tr";
  a.el["#f-sifre"].tetik("submit"); await bitir();
  // jg yanıtı örnek başına sabit: 503 ve 400 dalları iki örnekle
  const b = jg({ yanit: { _s: 503, error: "mail" } }); b.el["#s-eposta"].value = "deniz@ornekajans.com.tr";
  b.el["#sifre-tekrar"].tetik("click"); await bitir();
  assert.equal(b.log.at(-1), "bildir:Şu an e-posta gönderemiyoruz. Biraz sonra yeniden dene.");
  const c = jg({ yanit: { _s: 400, error: "email" } }); c.el["#s-eposta"].value = "deniz@ornekajans.com.tr";
  c.el["#sifre-tekrar"].tetik("click"); await bitir();
  assert.deepEqual(c.log.slice(-4), ["hata:#s-eposta+", "bildir:", "ekran:ana", "odak:#s-eposta"]);
  assert.match(JG, /function formaDon\(\)\{bildir\(''\);ekran\('ana'\);i\.focus\(\)\}/);
  assert.ok(JG.includes("if(bk)bk.addEventListener('click',formaDon);"));
});

test("1e) şifre yenile: biletsiz açılış 'gecersiz' (odak yalnız formdaysa); reset_invalid → 'gecersiz' + odak başlıkta", async () => {
  assert.ok(jg({ sayfa: "yenile" }).log.includes("ekran:gecersiz"));
  assert.ok(jg({ sayfa: "yenile", aktif: { ic: "#f-sifre-yeni" } }).log.includes("ekran:gecersiz+odak"));
  const b = jg({ sayfa: "yenile", hash: "#t=" + "y".repeat(43), yanit: { _s: 400, error: "reset_invalid" } });
  assert.ok(!b.log.some((x) => x.startsWith("ekran:")), "biletli açılışta form kalır");
  b.el["#y-sifre"].value = b.el["#y-sifre2"].value = "GizliSifre-123";
  b.el["#f-sifre-yeni"].tetik("submit"); await bitir();
  assert.equal(b.log.at(-1), "ekran:gecersiz+odak");
  assert.ok(!JG.includes("yenile-hata"));
});

test("1f) J acikBasla: biletsiz şifre yenile 'gecersiz' ekranını modül beklemeden açar; biletli ya da başka sayfa 'ana'; bilet biçimi JG ile aynı", () => {
  const kos = (sayfa, hash) => { const log = [];
    const w = { SAYFA: sayfa, ORNEK: false, d: {}, $: () => null, tokenAl: () => null, ekran: (a) => log.push("ekran:" + a), tsBasla() {}, uyelikDurum() {}, tokenSil() {}, hedefYol: () => "/", dogrulaYukle() {},
      hataGoster() {}, location: { hash, replace() {} }, yokla: () => new Promise(() => {}) };
    vm.runInNewContext(dilim(J, "var YENI_BILET=", ";\n") + dilim(J, "function acikBasla(){", "\n}\n") + "\nacikBasla();", w); return log[0]; };
  assert.equal(kos("sifre-yenile", ""), "ekran:gecersiz");
  assert.equal(kos("sifre-yenile", "#t=kisa"), "ekran:gecersiz");
  assert.equal(kos("sifre-yenile", "#t=" + "y".repeat(43)), "ekran:ana");
  assert.equal(kos("sifre-unuttum", ""), "ekran:ana");
  assert.equal(kos("giris", ""), "ekran:ana");
  const jBilet = /var YENI_BILET=\/(.*)\/;/.exec(J)[1], jgBilet = /m=\/(\(\?:\^\|&\)t=)\(([^)]*)\)(\(\?:&\|\$\))\/\.exec\(location\.hash/.exec(JG);
  assert.equal(jBilet, jgBilet[1] + jgBilet[2] + jgBilet[3]);
});

/* ================= 4) kayıt hata özeti ================= */
test("4a) HTML TR + EN: #k-ozet bildirim-hata role=alert, gizli başlar, ekran-bas'tan sonra formun hemen üstünde, sayfada tek", () => {
  for (const [p] of HK) {
    const x = oku(p), a = bolum(x, "ana");
    assert.equal((x.match(/id="k-ozet"/g) || []).length, 1, p);
    assert.match(a, /<\/div>\n      <div class="bildirim bildirim-hata" id="k-ozet" role="alert" hidden><p id="k-ozet-m"><\/p><\/div>\n      <form data-sk-noform class="form au-form" id="f-kayit"/, p);
  }
});

test("4b) boş gönder: özet '{n} alanı düzelt' (EN 'Fix {n} fields', tekilde 'Fix 1 field'); alan hataları kalır; özet odaktan ÖNCE yazılır, odak ilk hatalı alana", () => {
  for (const dl of ["tr", "en"]) {
    const k = jg({ sayfa: "kayit", dil: dl });
    for (const c of ["#k-kvkk", "#k-ai"]) k.el[c].checked = false;
    k.el["#f-kayit"].tetik("submit");
    assert.equal(k.el["#k-ozet"].hidden, false, dl);
    assert.equal(k.el["#k-ozet-m"].textContent, dl === "en" ? "Fix 5 fields" : "5 alanı düzelt");
    const i = k.log.indexOf("odak:#k-ad"); assert.ok(i > 0 && k.log.indexOf("hata:#k-ai+") < i, k.log.join(","));
    assert.ok(!k.log.some((x) => x.startsWith("istek:")), "gönderim yok");
    // alanlar gerçekten düzeldikçe sayı yenilenir (yerinde güncelleme sessiz); sıfırda özet kalkar
    const deger = { "#k-ad": "Deniz", "#k-eposta": "deniz@ornekajans.com.tr", "#k-sifre": "GizliSifre-123" };
    for (const q of ["#k-ad", "#k-eposta", "#k-sifre"]) { k.el[q].value = deger[q]; delete k.el[q].attrs["aria-invalid"]; k.el["#f-kayit"].tetik("input"); }
    assert.equal(k.el["#k-ozet"].attrs["aria-live"], "off", "yerinde güncelleme duyurulmaz");
    k.el["#k-kvkk"].checked = true; k.el["#k-kvkk"].tetik("change"); k.el["#f-kayit"].tetik("change");
    assert.equal(k.el["#k-ozet-m"].textContent, dl === "en" ? "Fix 1 field" : "1 alanı düzelt");
    k.el["#k-ai"].checked = true; k.el["#k-ai"].tetik("change"); k.el["#f-kayit"].tetik("change");
    assert.equal(k.el["#k-ozet"].hidden, true); assert.equal(k.el["#k-ozet-m"].textContent, "");
  }
  // incelemedeki sıra: tek harf yazmak alan hata metnini siler ama sayıyı DÜŞÜRMEZ; alan geçerli olunca düşer; onaylar işaretlense de
  // geçersiz alan kaldıkça özet kapanmaz; gönderim duyuruyu geri açar (aria-live kalkar)
  for (const dl of ["tr", "en"]) {
    const k = jg({ sayfa: "kayit", dil: dl }), m = () => k.el["#k-ozet-m"].textContent, yaz = (q, v) => { k.el[q].value = v; delete k.el[q].attrs["aria-invalid"]; k.el["#f-kayit"].tetik("input"); };
    const N = (n) => (dl === "en" ? (n === 1 ? "Fix 1 field" : `Fix ${n} fields`) : `${n} alanı düzelt`);
    for (const c of ["#k-kvkk", "#k-ai"]) k.el[c].checked = false;
    k.el["#f-kayit"].tetik("submit"); assert.equal(m(), N(5)); assert.ok(!("aria-live" in k.el["#k-ozet"].attrs), "gönderimde duyurulur");
    yaz("#k-ad", "D"); assert.equal(m(), N(4), "geçerli ad düşürür");
    yaz("#k-sifre", "abc"); assert.equal(m(), N(4), "kısa şifre düşürmez");
    yaz("#k-eposta", "x"); assert.equal(m(), N(4), "geçersiz e-posta düşürmez");
    for (const c of ["#k-kvkk", "#k-ai"]) { k.el[c].checked = true; k.el[c].tetik("change"); k.el["#f-kayit"].tetik("change"); }
    assert.equal(k.el["#k-ozet"].hidden, false, "şifre ve e-posta geçersizken özet kapanmaz"); assert.equal(m(), N(2));
    k.el["#f-kayit"].tetik("submit"); assert.equal(m(), N(2)); assert.ok(!("aria-live" in k.el["#k-ozet"].attrs));
    yaz("#k-eposta", "deniz@ornekajans.com.tr"); assert.equal(m(), N(1));
    // gönderimde işaretlenmemiş alan (ad geçerliydi) sonradan bozulsa da sayıya girmez; yeni gönderimde girer
    yaz("#k-ad", ""); assert.equal(m(), N(1), "işaretsiz alan sayıyı artırmaz");
    k.el["#f-kayit"].tetik("submit"); assert.equal(m(), N(2));
  }
  assert.equal(EPOSTA_HATA("x"), "Geçerli bir e-posta yaz, örneğin ad@sirket.com."); assert.equal(EPOSTA_HATA("  "), "E-postanı yaz."); assert.equal(EPOSTA_HATA(" a@b.co "), "");
  assert.ok(J.includes("function epostaBak(i){hataYaz(i,epostaHata(i.value));return !i.hasAttribute('aria-invalid')}"));
  assert.ok(J.includes("epostaBak:epostaBak,epostaHata:epostaHata,"));
  // özet kapalıyken yazmak onu açmaz (yalnız gönderim açar)
  const z = jg({ sayfa: "kayit" }); z.el["#k-ad"].attrs["aria-invalid"] = "true"; z.el["#f-kayit"].tetik("input");
  assert.equal(z.el["#k-ozet"].hidden, true);
  // dolu ve geçerli gönderim: özet gizli kalır
  const g = jg({ sayfa: "kayit" }); for (const q of ["#k-ad", "#k-eposta"]) g.el[q].value = "x@y.co"; g.el["#k-sifre"].value = "GizliSifre-123";
  g.el["#f-kayit"].tetik("submit"); assert.equal(g.el["#k-ozet"].hidden, true);
  assert.ok(JG.includes('"{n} alanı düzelt":"Fix {n} fields","1 alanı düzelt":"Fix 1 field"'));
});

/* ================= 3 + 5) CSS ================= */
test("3) onay: align-items:start (dar ekranda center yok), kutu ilk satırın ortasında; ipucu/hata/bağlantı girintisi = kutu sütunu + aralık; değerler studyo.css .onay ile aynı", () => {
  assert.ok(SA.includes(".au-govde .au-form .onay-k{gap:0;--au-onay-kutu:var(--s4);--au-onay-ara:var(--s2);--au-onay-ust:var(--s0)}"));
  assert.ok(SA.includes(".au-govde .au-form .onay{grid-template-columns:var(--au-onay-kutu) minmax(0,1fr);gap:var(--au-onay-ara);align-items:start;"));
  assert.ok(SA.includes(".au-govde .au-form .onay input{width:var(--au-onay-kutu);height:var(--au-onay-kutu);margin:var(--au-onay-ust) 0 0}"));
  // (satır − kutu) / 2: etiket satırı 20 px (ck-lh-13), kutu 16 → 2 px (s0), kutu 20 → 0
  const tok = (ad, src) => +(new RegExp(`--${ad}:\\s*([\\d.]+)(px|rem)`).exec(src) || [])[1] * ((new RegExp(`--${ad}:\\s*[\\d.]+rem`).test(src)) ? 16 : 1);
  const T = oku("assets/tokens.css"), K = oku("kit/tokens.css");
  assert.equal((tok("ck-lh-13", K) - tok("s4", T)) / 2, tok("s0", T));
  assert.equal((tok("ck-lh-13", K) - tok("s5", T)) / 2, 0);
  assert.ok(SA.includes("margin:var(--s0) 0 0 calc(var(--au-onay-kutu) + var(--au-onay-ara))}"));
  assert.ok(SA.includes("@media (max-width:860px),(pointer:coarse){\n  .au-govde .au-form .onay-k{--au-onay-kutu:var(--s5);--au-onay-ara:var(--s3);--au-onay-ust:0px}\n}"));
  assert.ok(!/\.onay\{[^}]*align-items:center/.test(SA), "dar ekranda ortalama kalktı");
  assert.ok(SA.includes(".au-govde .au-form .onay>span{color:var(--ink2);font:var(--t-13)}"), "etiket satırı 13/20 (hesap ck-lh-13)");
  // studyo.css'in etkin ızgarasıyla aynı değerler (masaüstü s4+s2, dar/dokunmatik s5+s3)
  assert.ok(SC.includes(".onay{grid-template-columns:var(--s4) minmax(0,1fr);gap:var(--s2)}\n@media (max-width:860px),(pointer:coarse){\n  .onay{grid-template-columns:var(--s5) minmax(0,1fr);gap:var(--s3)}"));
});

test("5) sol panel: --au-tik sahne ikincil mürekkebi; tik ve rozet noktası amber değil; hak metinli kart satırları aynı", () => {
  assert.ok(SA.includes(".au-govde{--au-kart-en:400px;--au-yan-en:264px;--au-ust:48px;--au-tik:var(--sahne-ink2)}"));
  assert.ok(SA.includes(".au-tik{display:grid;place-items:center;flex:none;width:var(--s5);height:var(--s5);border-radius:var(--r-6);background:var(--renk-sahne-ink-12);color:var(--au-tik)}"));
  assert.ok(SA.includes('.au-etiket::before{content:"";flex:none;width:var(--s1b);height:var(--s1b);border-radius:50%;background:var(--au-tik)}'));
  for (const r of SA.match(/\.au-(tik|etiket)[^{]*\{[^}]*\}/g)) assert.ok(!/sahne-accent|sahne-vurgu/.test(r), r);
  assert.ok(oku("hesap/kayit.html").includes("<span>Pexels’ten ücretsiz görsellerle zenginleştir (denemede 1 görsel; Pro’da sınırsız)</span>"));
});

test("değişmeyenler: KVKK ve AI onay metinleri, deneme etiketi TR", () => {
  const k = oku("hesap/kayit.html");
  assert.ok(k.includes("<span>KVKK Aydınlatma Metni’ni ve Çerez Politikası’nı okudum, anladım; Hizmet Şartları’nı kabul ediyorum.</span>"));
  assert.ok(k.includes("<span>Stüdyo’daki metin, görsel ve video taslaklarının yapay zekâ (AI) ile üretildiğini, hatalı olabileceğini ve yayınlamadan önce kontrol etmem gerektiğini biliyor ve kabul ediyorum.</span>"));
  assert.ok(k.includes('<p class="au-etiket"><span data-uyelik="bekle">14 gün ücretsiz deneme</span>'));
});

/* ================= ?v ================= */
test("?v: smc-hesap.js f103 (33; hsux7), studyo-auth.css f18 (16) TR + EN; eski sürüm yok; MV hesap-giris f8; V tablolarında f95 başta", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const say = { j: 0, sa: 0 };
  for (const p of html) {
    const h = oku(p);
    say.j += (h.match(/<script src="\/assets\/smc-hesap\.js\?v=f122" defer><\/script>/g) || []).length;
    say.sa += (h.match(/<link rel="stylesheet" href="\/assets\/studyo-auth\.css\?v=f18">/g) || []).length;
    assert.ok(!/smc-hesap\.js\?v=f(8[0-9]|9[0-3])"|studyo-auth\.css\?v=f1[0-7]"/.test(h), p);
  }
  assert.deepEqual(say, { j: 35, sa: 16 });
  assert.match(J, /var MV=\{'hesap-giris\.js':'f10',/);
  for (const f of ["hak-yonetici-istemci.test.mjs", "smc-aivideo-ax19.test.mjs"])
    assert.ok(readFileSync(new URL("./" + f, import.meta.url), "utf8").includes('"smc-hesap.js": ["f122", "f121", "f120", "f119", "f118", "f117", "f116", "f115", "f114", "f113", "f112", "f111", "f110", "f109", "f108", "f107", "f106", "f105", "f104", "f103", "f102", "f101", "f100", "f99", "f98", "f97", "f96", "f95", "f94", "f93", "f92", "f91", "f90", "f89", "f88", "f87",'), f);
});
