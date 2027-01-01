// node --test src/smc-cms-obux3.test.mjs — Otomatik blog obux3: doğru durum sunumu (obux YOL §obux3, §2 O1/O2/O9).
// assets/cms.js IIFE sarmalı atılarak vm'de (küçük sahte DOM, ağ yok) yüklenir; gerçek fonksiyonlar çağrılır.
// 1) gorunenDurum tek eşleme: state × last_error × site.state tablosu (≥ 14 kombinasyon) → rozet adı, ton, rozet sınıfı, nokta,
//    neden metni, Yaklaşan zaman cümlesi, "Yeniden gönder" (E3.1, E3.2, E3.5, E2.1, E2.2, E2.4, E3.6, E2.3), site satırları (O1).
// 2) Hata metninin kaynağı (O2 / N1 / E3.4 / E4.3): kendi uçlarımızın taşıma/durum kodları yerel HATA; ERROR_HELP yalnız probe
//    ve push kaynaklı kodlarda; "yeniden denenecek" diyen dört kod kesin bitmiş yazıda ve probe formunda yerel metne düşer.
// 3) Çizim: geçmiş satırı (rozet, N2 etiketli tarih, neden satırı, "İçerik silindi" yalnız başlıklı yazıda, Yeniden gönder),
//    Yaklaşan satırı (aynı rozet), site kartı rozeti, N4 hatalı site notu, TR'de "taslak olarak yayınlanacak" yok.
// 4) Değişmeyenler: hak/kota/kilit dizeleri (HATA.quota, trial_ended, PRO_CAGRI, PLAN_*), ?v pinleri.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const JS = oku("assets/cms.js");

/* ---- küçük sahte DOM: yalnız cms.js'in çizimde kullandıkları ---- */
class Dugum {
  constructor(tag, text) { this.tagName = tag ? tag.toUpperCase() : "#text"; this.localName = tag || "#text"; this.childNodes = []; this.at = {}; this.className = ""; this._t = text == null ? "" : String(text); this.hidden = false; this.parentNode = null; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.childNodes.push(c); return c; }
  insertBefore(c, ref) { c.parentNode = this; const i = this.childNodes.indexOf(ref); if (i < 0) this.childNodes.push(c); else this.childNodes.splice(i, 0, c); return c; }
  removeChild(c) { this.childNodes = this.childNodes.filter((x) => x !== c); c.parentNode = null; return c; }
  get firstChild() { return this.childNodes[0] || null; }
  setAttribute(k, v) { this.at[k] = String(v); if (k === "hidden") this.hidden = true; }
  getAttribute(k) { return k in this.at ? this.at[k] : null; }
  hasAttribute(k) { return k in this.at; }
  removeAttribute(k) { delete this.at[k]; }
  addEventListener() {}
  get textContent() { return this.tagName === "#text" ? this._t : this._t + this.childNodes.map((c) => c.textContent).join(""); }
  set textContent(v) { this.childNodes = []; this._t = v == null ? "" : String(v); }
  get classList() { const s = this; return { contains: (c) => s.className.split(/\s+/).includes(c), 0: s.className.split(/\s+/)[0] }; }
  /* düz arama: sınıf (".a.b") ya da etiket */
  tumu(f, out = []) { for (const c of this.childNodes) { if (c.tagName !== "#text") { if (f(c)) out.push(c); c.tumu(f, out); } } return out; }
  sinifli(...k) { return this.tumu((e) => k.every((x) => e.className.split(/\s+/).includes(x))); }
}
function yukle({ en = false } = {}) {
  const govde = JS.slice(JS.indexOf("(function(){\n'use strict';") + "(function(){\n'use strict';".length, JS.lastIndexOf("})();"));
  const document = { documentElement: { getAttribute: (k) => (k === "lang" ? (en ? "en" : "tr") : null) }, createElement: (t) => new Dugum(t), createTextNode: (t) => new Dugum(null, t), body: null, activeElement: null, querySelector: () => null };
  const ctx = { document, window: {}, Intl, Date, URL, Math, JSON, Promise, setTimeout, clearTimeout, console };
  vm.runInNewContext(govde + "\n;this.kur=function(v,h){veri=v;hataYardim=h||{}};", ctx);
  ctx.api = { genelHata() { ctx.__genel = true; } };
  return ctx;
}
const sql = (ms) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
const SA = 36e5, GUN = 864e5;
/* İstanbul'da yarın 12:00 (UTC+3 sabit): "Yarın saat 12:00" günün saatinden bağımsız */
const yarin = () => { const y = new Date(Date.now() + 3 * SA); return sql(Date.UTC(y.getUTCFullYear(), y.getUTCMonth(), y.getUTCDate() + 1, 9, 0, 0)); };
const ERROR_HELP = {
  auth: { tr: "Anahtar ya da kullanıcı bilgisi kabul edilmedi. Anahtarı yeniden oluşturup yapıştırın.", en: "The key or username was not accepted." },
  timeout: { tr: "Site zamanında yanıt vermedi. Biraz sonra yeniden denenecek.", en: "The site did not respond in time. It will be retried later." },
  rate: { tr: "Platform istek sınırına takıldık. Biraz sonra yeniden denenecek.", en: "We hit the platform's rate limit. It will be retried later." },
  server: { tr: "Platform bir hata döndürdü. Biraz sonra yeniden denenecek.", en: "The platform returned an error. It will be retried later." },
  network: { tr: "Siteye bağlanılamadı. Adresi kontrol edin; biraz sonra yeniden denenecek.", en: "Could not reach the site. Check the address; it will be retried later." },
  not_found: { tr: "Site, blog, koleksiyon ya da depo bulunamadı. Adresi ve seçimleri kontrol edin.", en: "Site not found." },
  bad_input: { tr: "Girilen bilgi geçersiz ya da eksik. Alanları kontrol edin.", en: "Some details are invalid or missing." },
  unknown_result: { tr: "Gönderim yanıtı gelmedi; yazı oluşmuş olabilir. Çift yazı olmasın diye tekrar denemedik. Sitenizde kontrol edin.", en: "No response to the send." },
  header_stripped: { tr: "Sunucunuz Authorization başlığını siliyor.", en: "Your server strips the Authorization header." },
  not_ready: { tr: "Bu bağlantı henüz hazır değil (yakında).", en: "This connection is not ready yet (coming soon)." },
};
const site = (o = {}) => ({ id: 1, platform: "wordpress", provider: "wordpress", label: "Kuzey Blog", base_url: "https://blog.kuzey.com", state: "aktif", last_error: null, auto_publish: 0, per_week: 2, days: [2, 4], hour: 10, next_run_at: sql(Date.now() + GUN), ...o });
const yazi = (o = {}) => ({ id: 1, cms_site_id: 1, title: "Başlık", state: "hazir", mode: "draft", remote_url: null, last_error: null, created_at: sql(Date.now() - SA), slot: null, publish_at: null, has_content: true, send_now: 0, content_deleted: false, ...o });
function hazirla(ctx, siteler, yazilar, lim = {}) {
  ctx.kur({ providers: [{ id: "wordpress", name: "WordPress" }], sites: siteler, posts: yazilar, limits: { sites: 1, used: 1, per_week_max: 3, kilit: false, sinirsiz: false, ...lim }, quota: { lb_used: 2, lb_limit: 20, lb_ek: 0, sinirsiz: false } }, ERROR_HELP);
}

test("1 gorunenDurum: state × last_error × site.state tablosu (≥ 14 kombinasyon; rozet, ton, metin, zaman, Yeniden gönder)", () => {
  const c = yukle();
  hazirla(c, [site()], []);
  const ileri = yarin(), gecmis = sql(Date.now() - 3 * 60e3), yakin = sql(Date.now() + 2 * SA);
  const AKTIF = site(), DUR = site({ state: "duraklatildi" }), HATALI = site({ state: "hata", last_error: "auth" }), KALDI = site({ state: "kaldirildi" });
  // [ad, yazı, site, kod, rozet, ton, nokta, metin (regex|""), zaman (regex|null), tekrar]
  const T = [
    ["uretiliyor", { state: "uretiliyor", title: null, publish_at: ileri, slot: ileri }, AKTIF, "yaziliyor", "Yazılıyor", "bilgi", true, /^$/, /sitene taslak olarak gönderilecek$/, false],
    ["uretiliyor+busy (E2.2)", { state: "uretiliyor", title: null, last_error: "busy", publish_at: ileri }, AKTIF, "yaziliyor", "Yazılıyor", "bilgi", true, /^Yazma servisi şu an yoğun\. Yazı sırada; birkaç dakika içinde hazırlanmaya devam eder\.$/, /gönderilecek$/, false],
    ["hazir aktif ileri", { publish_at: ileri }, AKTIF, "hazir", "Hazır", "notr", false, /^$/, /^Yarın saat \d\d:\d\d sitene taslak olarak gönderilecek$/, false],
    ["hazir publish kipi", { publish_at: ileri, mode: "publish" }, AKTIF, "hazir", "Hazır", "notr", false, /^$/, /^Yarın saat \d\d:\d\d sitende yayınlanacak$/, false],
    ["hazir gec + etkin (E2.4)", { publish_at: gecmis }, AKTIF, "hazir", "Hazır", "notr", false, /^$/, /^Sırada: birkaç dakika içinde sitene taslak olarak gönderilecek$/, false],
    ["hazir send_now", { publish_at: gecmis, send_now: 1 }, DUR, "hazir", "Hazır", "notr", false, /^$/, /^Sırada: birkaç dakika/, false],
    ["hazir + last_error (E2.1)", { publish_at: yakin, last_error: "timeout" }, AKTIF, "yeniden", "Yeniden denenecek", "uyari", false, /^Gönderim denemesi başarısız oldu; sıradaki deneme (bugün|yarın) saat \d\d:\d\d\.$/, /sıradaki deneme/, false],
    ["hazir + last_error, saati geçti", { publish_at: gecmis, last_error: "server" }, AKTIF, "yeniden", "Yeniden denenecek", "uyari", false, /birkaç dakika içinde yeniden denenecek\.$/, /yeniden denenecek/, false],
    ["hazir + duraklatıldı gec (E3.5)", { publish_at: gecmis }, DUR, "bekliyor", "Bekliyor", "notr", false, /^Site duraklatıldığı için bekliyor\.$/, /^Yayın saati geçti\. Site duraklatıldığı için bekliyor/, false],
    ["hazir + duraklatıldı ileri", { publish_at: ileri, last_error: "timeout" }, DUR, "bekliyor", "Bekliyor", "notr", false, /^Site duraklatıldığı için bekliyor\.$/, /^Site duraklatıldığı için bekliyor\. Devam ettirirsen yarın saat \d\d:\d\d sitene taslak olarak gönderilecek\.$/, false],
    ["hazir + site hata", { publish_at: ileri }, HATALI, "bekliyor", "Bekliyor", "notr", false, /^Bağlantıda sorun olduğu için bekliyor\.$/, /^Bağlantıda sorun olduğu için bekliyor; bağlantı düzelince gönderilir\.$/, false],
    ["hazir + site hata, saati geçti (W resume replanLate)", { publish_at: gecmis }, HATALI, "bekliyor", "Bekliyor", "notr", false, /^Bağlantıda sorun olduğu için bekliyor\.$/, /^Yayın saati geçti\. Bağlantıda sorun olduğu için bekliyor; düzelince sıradaki boş güne kaydırılır\.$/, false],
    ["uretiliyor + duraklatıldı (gidiş vaat edilmez)", { state: "uretiliyor", title: null, publish_at: ileri, slot: ileri }, DUR, "yaziliyor", "Yazılıyor", "bilgi", true, /^$/, /^Site duraklatıldığı için hazır olunca bekleyecek; devam ettirince gönderilir\.$/, false],
    ["uretiliyor + site hata", { state: "uretiliyor", title: null, publish_at: ileri, slot: ileri }, HATALI, "yaziliyor", "Yazılıyor", "bilgi", true, /^$/, /^Bağlantıda sorun olduğu için hazır olunca bekleyecek; bağlantı düzelince gönderilir\.$/, false],
    ["uretiliyor elle (send_now) + duraklatıldı", { state: "uretiliyor", title: null, send_now: 1, publish_at: ileri }, DUR, "yaziliyor", "Yazılıyor", "bilgi", true, /^$/, /sitene taslak olarak gönderilecek$/, false],
    ["gonderiliyor", { state: "gonderiliyor" }, AKTIF, "gonderiliyor", "Gönderiliyor", "bilgi", true, /^$/, null, false],
    ["gonderildi taslak", { state: "gonderildi", remote_url: "https://blog.kuzey.com/?p=1" }, AKTIF, "gonderildi", "Sitene gönderildi (taslak)", "ok", false, /^$/, null, false],
    ["yayinlandi", { state: "yayinlandi", mode: "publish" }, AKTIF, "yayinlandi", "Yayınlandı", "ok", false, /^$/, null, false],
    ["basarisiz llm_fail (E3.1)", { state: "basarisiz", title: null, last_error: "llm_fail", has_content: false, content_deleted: true }, AKTIF, "yazilamadi", "Yazılamadı", "hata", false, /^Bu yazı yazılamadı\.$/, null, false],
    ["basarisiz llm_fail, obux2 sonrası content_deleted false", { state: "basarisiz", title: null, last_error: "llm_fail", has_content: false }, AKTIF, "yazilamadi", "Yazılamadı", "hata", false, /^Bu yazı yazılamadı\.$/, null, false],
    ["basarisiz refused (E3.1)", { state: "basarisiz", title: null, last_error: "refused", has_content: false, content_deleted: true }, AKTIF, "yazilamadi", "Yazılamadı", "hata", false, /^Bu yazı yazılamadı\. Konuyu ya da açıklamayı değiştirmeyi dene\.$/, null, false],
    ["basarisiz timeout (E3.4)", { state: "basarisiz", last_error: "timeout" }, AKTIF, "gonderilemedi", "Gönderilemedi", "hata", false, /^Site zamanında yanıt vermedi\. Biraz sonra yeniden dene\.$/, null, true],
    ["basarisiz network (E3.4)", { state: "basarisiz", last_error: "network" }, AKTIF, "gonderilemedi", "Gönderilemedi", "hata", false, /^Siteye bağlanılamadı\. Adresi kontrol edip biraz sonra yeniden dene\.$/, null, true],
    ["basarisiz rate", { state: "basarisiz", last_error: "rate" }, AKTIF, "gonderilemedi", "Gönderilemedi", "hata", false, /istek sınırına takıldık\. Biraz sonra yeniden dene\.$/, null, true],
    ["basarisiz server", { state: "basarisiz", last_error: "server" }, AKTIF, "gonderilemedi", "Gönderilemedi", "hata", false, /^Platform bir hata döndürdü\. Biraz sonra yeniden dene\.$/, null, true],
    ["basarisiz auth (push, ERROR_HELP)", { state: "basarisiz", last_error: "auth" }, HATALI, "gonderilemedi", "Gönderilemedi", "hata", false, /^Anahtar ya da kullanıcı bilgisi kabul edilmedi\. Anahtarı yeniden/, null, true],
    ["basarisiz içerik silindi", { state: "basarisiz", last_error: "header_stripped", content_deleted: true, has_content: false }, AKTIF, "gonderilemedi", "Gönderilemedi", "hata", false, /Authorization/, null, false],
    ["basarisiz unknown_result (E3.6)", { state: "basarisiz", last_error: "unknown_result" }, AKTIF, "belirsiz", "Sonuç belirsiz", "uyari", false, /^Gönderimin sonucu belli değil; yazı sitende oluşmuş olabilir\. Yeniden göndermeden önce sitende kontrol et\.$/, null, true],
    ["kota quota", { state: "kota", title: null, last_error: "quota" }, AKTIF, "kota", "Kota doldu", "uyari", false, /^Bu ayki blog yazısı hakkın bitti\. Hakkın gelecek ay yenilenir\.$/, null, false],
    ["kota trial_ended (E3.2)", { state: "kota", title: null, last_error: "trial_ended" }, AKTIF, "kota", "Kota doldu", "uyari", false, /^Deneme süren bitti\. Otomatik blogu kullanmak için Pro’ya yükselt\.$/, null, false],
    ["kota rate (B3 bekliyor: var olan metin)", { state: "kota", title: null, last_error: "rate" }, AKTIF, "kota", "Kota doldu", "uyari", false, /^Bu ayki blog yazısı hakkın bitti\./, null, false],
    ["iptal skipped (E3.5)", { state: "iptal", last_error: "skipped" }, AKTIF, "atlandi", "Atlandı", "sessiz", false, /^$/, null, false],
    ["iptal site_removed (E3.5)", { state: "iptal", last_error: "site_removed" }, AKTIF, "iptal", "İptal edildi", "sessiz", false, /^Site kaldırıldığı için iptal edildi\.$/, null, false],
    ["iptal + site kaldırıldı, kod yok (E3.5)", { state: "iptal" }, KALDI, "iptal", "İptal edildi", "sessiz", false, /^Site kaldırıldığı için iptal edildi\.$/, null, false],
    ["iptal, site etkin, kod yok", { state: "iptal" }, AKTIF, "iptal", "İptal edildi", "sessiz", false, /^$/, null, false],
  ];
  assert.ok(T.length >= 14, "en az 14 kombinasyon");
  const SINIF = { ok: "rozet-ok", uyari: "rozet-uyari", hata: "rozet-hata", bilgi: "rozet-bilgi", notr: "rozet-notr", sessiz: "rozet-sessiz" };
  for (const [ad, p, s, kod, rozet, ton, nokta, metin, zaman, tekrar] of T) {
    const g = c.gorunenDurum(yazi(p), s);
    assert.deepEqual([g.kod, g.ad, g.ton, g.sinif, g.nokta], [kod, rozet, ton, SINIF[ton], nokta], ad);
    assert.match(g.metin, metin, ad + " metin");
    if (zaman) assert.match(g.zaman, zaman, ad + " zaman");
    assert.equal(g.tekrar, tekrar, ad + " Yeniden gönder");
    /* §2-O2: kesin bitmiş durumda "yeniden denenecek" yok; yalnız hazir + last_error satırında */
    if (g.kod !== "yeniden") assert.doesNotMatch(g.metin + " " + g.zaman + " " + g.ek, /yeniden denenecek/, ad);
    /* O9: "taslak olarak yayınlanacak" yazılmaz */
    assert.doesNotMatch(g.zaman + g.metin, /taslak olarak yayınlan/, ad);
    /* kod rozette ya da metinde görünmez (Kod: …) */
    assert.doesNotMatch(g.metin, /\(Kod:/, ad);
  }
  /* yazılamadı: hata tonunda, Yeniden gönder yok; unknown_result: sitende aç bağlantısı (dış) */
  assert.equal(c.gorunenDurum(yazi({ state: "basarisiz", last_error: "llm_fail", title: null }), AKTIF).hata, true);
  const b = c.gorunenDurum(yazi({ state: "basarisiz", last_error: "unknown_result" }), AKTIF).bag;
  assert.deepEqual([b.m, b.href, b.dis], ["Sitende aç", "https://blog.kuzey.com/", true]);
  /* remote_url varsa satırın "Sitede aç" eylemi yeter; benzer adlı ikinci bağlantı yok (WCAG 2.4.4) */
  assert.equal(c.gorunenDurum(yazi({ state: "basarisiz", last_error: "unknown_result", remote_url: "https://blog.kuzey.com/?p=7" }), AKTIF).bag, null);
  assert.equal(c.gorunenDurum(yazi({ state: "basarisiz", last_error: "unknown_result" }), site({ base_url: "javascript:alert(1)" })).bag, null, "güvensiz adres bağlanmaz");
  /* kota: var olan Planları gör bağlantısı */
  const kb = c.gorunenDurum(yazi({ state: "kota", last_error: "trial_ended" }), AKTIF).bag;
  assert.deepEqual([kb.m, kb.href, !!kb.dis], ["Planları gör", "/fiyatlar", false]);
  /* kilitte Yeniden gönder yok (sunucu 403 plan_required) */
  hazirla(c, [site()], [], { kilit: true });
  assert.equal(c.gorunenDurum(yazi({ state: "basarisiz", last_error: "timeout" }), AKTIF).tekrar, false);
});

test("1b gorunenDurum EN: aynı tablo İngilizce (rozet ve zaman cümlesi)", () => {
  const c = yukle({ en: true });
  hazirla(c, [site()], []);
  const ileri = yarin(), AKTIF = site(), DUR = site({ state: "duraklatildi" });
  const g = (p, s = AKTIF) => c.gorunenDurum(yazi(p), s);
  assert.deepEqual([g({ publish_at: ileri }).ad, g({ publish_at: ileri }).zaman], ["Ready", g({ publish_at: ileri }).zaman]);
  assert.match(g({ publish_at: ileri }).zaman, /^Goes out tomorrow at \d\d:\d\d as a draft$/);
  assert.match(g({ publish_at: ileri, mode: "publish" }).zaman, /^Goes out tomorrow at \d\d:\d\d directly$/);
  assert.equal(g({ publish_at: ileri, last_error: "timeout" }).ad, "Retrying");
  assert.equal(g({ publish_at: ileri }, DUR).ad, "Waiting");
  assert.equal(g({ state: "basarisiz", last_error: "llm_fail", title: null }).ad, "Not written");
  assert.equal(g({ state: "basarisiz", last_error: "refused", title: null }).metin, "This post couldn’t be written. Try changing the topic or the brief.");
  assert.equal(g({ state: "basarisiz", last_error: "unknown_result" }).ad, "Unconfirmed");
  assert.equal(g({ publish_at: ileri, last_error: "timeout" }).metin, g({ publish_at: ileri, last_error: "timeout" }).zaman);
  assert.match(g({ state: "uretiliyor", publish_at: ileri }, DUR).zaman, /^The site is paused, so it will wait once it’s ready; it goes out after you resume\.$/);
  assert.match(g({ state: "uretiliyor", publish_at: ileri }, site({ state: "hata" })).zaman, /^Because of a connection problem, it will wait once it’s ready; it goes out once the connection is fixed\.$/);
  assert.equal(g({ state: "basarisiz", last_error: "timeout" }).metin, "The site did not respond in time. Try again shortly.");
  assert.equal(g({ state: "iptal", last_error: "skipped" }).ad, "Skipped");
  assert.equal(g({ state: "kota", last_error: "trial_ended" }).metin, "Your trial has ended. Upgrade to Pro to use blog autopilot.");
  assert.match(g({ state: "uretiliyor", last_error: "busy", publish_at: ileri }).ek, /^The writing service is busy right now\./);
});

test("1c gorunenDurum(null, site): O1 site satırları (Etkin ok · Duraklatıldı nötr · Plan düştü / e-posta uyarı · Sorun var hata)", () => {
  const c = yukle();
  hazirla(c, [], []);
  const g = (o) => c.gorunenDurum(null, site(o));
  const T = [
    [{}, "aktif", "Etkin", "rozet-ok"],
    [{ state: "duraklatildi" }, "duraklatildi", "Duraklatıldı", "rozet-notr"],
    [{ state: "duraklatildi", last_error: "plan_frequency" }, "plan", "Plan düştü", "rozet-uyari"],
    [{ state: "duraklatildi", last_error: "email_unverified" }, "eposta", "E-posta doğrulanmadı", "rozet-uyari"],
    [{ state: "duraklatildi", last_error: "plan_required" }, "duraklatildi", "Duraklatıldı", "rozet-notr"],
    [{ state: "hata", last_error: "auth" }, "hata", "Sorun var", "rozet-hata"],
    [{ state: "kaldirildi" }, "kaldirildi", "Kaldırıldı", "rozet-sessiz"],
  ];
  for (const [o, kod, ad, sinif] of T) assert.deepEqual([g(o).kod, g(o).ad, g(o).sinif], [kod, ad, sinif], JSON.stringify(o));
  hazirla(c, [], [], { kilit: true });
  assert.deepEqual([g({ state: "duraklatildi", last_error: "plan_required" }).ad, g({ state: "duraklatildi", last_error: "plan_required" }).sinif], ["Plan düştü", "rozet-uyari"], "kilitte plan nedeniyle duraklatıldı");
  const e = yukle({ en: true });
  hazirla(e, [], []);
  assert.deepEqual(["aktif", "duraklatildi", "hata"].map((s) => e.gorunenDurum(null, site({ state: s })).ad), ["Active", "Paused", "Needs attention"]);
  assert.equal(e.gorunenDurum(null, site({ state: "duraklatildi", last_error: "email_unverified" })).ad, "Email not verified");
  assert.equal(e.gorunenDurum(null, site({ state: "duraklatildi", last_error: "plan_frequency" })).ad, "Plan downgraded");
});

test("2 hata metninin kaynağı (O2 / N1 / E3.4 / E4.3): kendi uçlarımızda yerel HATA, ERROR_HELP yalnız probe/push kaynaklı kodda", () => {
  const c = yukle();
  hazirla(c, [site()], []);
  /* N1: fetch reddi (api.istek → {error:'network',_s:0}) ve worker 500'ü kart eyleminde yerel metin; ERROR_HELP yüklü olsa da */
  assert.equal(c.hataBilgi({ error: "network", _s: 0 }).m, "Sunucuya ulaşılamadı. Bağlantını kontrol edip yeniden dene.");
  assert.equal(c.hataBilgi({ _s: 0 }).m, "Sunucuya ulaşılamadı. Bağlantını kontrol edip yeniden dene.");
  assert.equal(c.hataBilgi({ error: "server", _s: 500 }).m, "Sunucuda bir sorun oldu. Biraz sonra yeniden dene.");
  assert.equal(c.hataBilgi({ _s: 502 }).m, "Sunucuda bir sorun oldu. Biraz sonra yeniden dene.");
  assert.equal(c.hataBilgi({ error: "not_found", _s: 404 }).m, "Site ya da API adresi bulunamadı. Adresi kontrol et.");
  assert.equal(c.hataBilgi({ error: "bad_input", _s: 400, field: "state" }).m, "Bazı alanlar eksik ya da hatalı. Kontrol edip yeniden dene.");
  for (const j of [{ error: "network", _s: 0 }, { error: "server", _s: 500 }, { error: "not_found", _s: 404 }, { error: "bad_input", _s: 400 }, { error: "rate", _s: 429 }])
    assert.doesNotMatch(c.hataBilgi(j).m, /Siteye bağlanılamadı|Platform bir hata|yeniden denenecek|kontrol edin/, JSON.stringify(j));
  /* E4.3: probe/connect formunda 4xx kod sitenin yanıtı; dört "yeniden denenecek" kodu yerel, ötekiler ERROR_HELP */
  assert.equal(c.hataBilgi({ error: "timeout", _s: 400 }, true).m, "Site zamanında yanıt vermedi. Biraz sonra yeniden dene.");
  assert.equal(c.hataBilgi({ error: "server", _s: 400 }, true).m, "Platform bir hata döndürdü. Biraz sonra yeniden dene.");
  assert.equal(c.hataBilgi({ error: "network", _s: 400 }, true).m, "Siteye bağlanılamadı. Adresi kontrol edip biraz sonra yeniden dene.");
  assert.match(c.hataBilgi({ error: "rate", _s: 400 }, true).m, /istek sınırına takıldık\. Biraz sonra yeniden dene\.$/);
  assert.equal(c.hataBilgi({ error: "auth", _s: 400 }, true).m, ERROR_HELP.auth.tr);
  assert.equal(c.hataBilgi({ error: "not_found", _s: 400 }, true).m, ERROR_HELP.not_found.tr);
  /* bad_input (O2): bizim doğrulamamız (field) ya da sitenin 400'ü; probe/connect formunda da yerel HATA, ERROR_HELP'in "siz"li metni yok */
  assert.equal(c.hataBilgi({ error: "bad_input", _s: 400, field: "days" }, true).m, "Bazı alanlar eksik ya da hatalı. Kontrol edip yeniden dene.");
  assert.equal(c.hataBilgi({ error: "bad_input", _s: 400 }, true).m, "Bazı alanlar eksik ya da hatalı. Kontrol edip yeniden dene.");
  /* probe formunda da ağ/5xx bizim: yerel */
  assert.equal(c.hataBilgi({ error: "network", _s: 0 }, true).m, "Sunucuya ulaşılamadı. Bağlantını kontrol edip yeniden dene.");
  assert.equal(c.hataBilgi({ error: "server", _s: 500 }, true).m, "Sunucuda bir sorun oldu. Biraz sonra yeniden dene.");
  /* hak/plan kodları değişmez: yerel HATA + var olan bağlantılar */
  assert.deepEqual([c.hataBilgi({ error: "quota", _s: 402 }).m, c.hataBilgi({ error: "quota", _s: 402 }).bag[1]], ["Bu ayki blog yazısı hakkın bitti. Hakkın gelecek ay yenilenir.", "/fiyatlar"]);
  assert.equal(c.hataBilgi({ error: "email_unverified", _s: 403 }).bag[1], "/hesap/ayarlar");
  /* oturum hatası genel akışa */
  c.__genel = false; assert.equal(c.hataBilgi({ _s: 401 }), null); assert.equal(c.__genel, true);
  /* kaynakMetni: kesin bitmiş yazı/site last_error'u */
  for (const k of ["timeout", "rate", "server", "network"]) assert.doesNotMatch(c.kaynakMetni(k), /yeniden denenecek/, k);
  assert.equal(c.kaynakMetni("auth"), ERROR_HELP.auth.tr);
  assert.equal(c.kaynakMetni("email_unverified"), "Önce e-posta adresini doğrula. Doğrulama e-postasını Ayarlar sayfasından yeniden gönderebilirsin.");
  assert.equal(c.kaynakMetni("unknown_result"), "Gönderimin sonucu belli değil; yazı sitende oluşmuş olabilir. Yeniden göndermeden önce sitende kontrol et.");
  /* sağlayıcı nedeni (wpcom not_ready) sunucu metniyle kalır */
  assert.equal(c.nedenMetni("not_ready"), ERROR_HELP.not_ready.tr);
  /* EN */
  const e = yukle({ en: true }); hazirla(e, [site()], []);
  assert.equal(e.hataBilgi({ error: "network", _s: 0 }).m, "Couldn’t reach the server. Check your connection and retry.");
  assert.equal(e.hataBilgi({ error: "timeout", _s: 400 }, true).m, "The site did not respond in time. Try again shortly.");
  assert.equal(e.hataBilgi({ error: "network", _s: 400 }, true).m, "Couldn’t reach the site. Check the address and try again shortly.");
});

test("2b çağrı yerleri: probe ve connect kaynaklı (true), kart/yazı eylemleri yerel; site kartı last_error kaynakMetni", () => {
  const govde = (ad) => { const i = JS.indexOf("function " + ad + "("); assert.ok(i >= 0, ad); const j = JS.indexOf("\nfunction ", i + 1); return JS.slice(i, j < 0 ? JS.length : j); };
  assert.match(govde("probe"), /hataNot\(a\.fnot,j,true\)/);
  assert.match(govde("kaydet"), /hataNot\(a\.fnot,j,true\)/);
  assert.match(govde("oauthBasla"), /hataNot\(a\.fnot,j\);/, "oauth start bizim ucumuz");
  for (const f of ["kartHata", "yenidenGonder", "yakinHata"]) assert.doesNotMatch(govde(f), /,true\)/, f);
  assert.match(govde("hataMetni"), /var b=HATA\[kod\]/);
  assert.doesNotMatch(govde("hataMetni"), /hataYardim/, "hataMetni sunucu metnine bakmaz");
  const sk = govde("siteKart"), ss = govde("siteSorun");
  /* obux5: durum uyarıları siteSorun'da (hata, e-posta, etkin + not), kilitli kartın hata satırı siteKart'ta */
  assert.equal((sk.match(/kaynakMetni\(s\.last_error\)/g) || []).length, 1);
  assert.equal((ss.match(/kaynakMetni\(s\.last_error\)/g) || []).length, 3);
  assert.doesNotMatch(ss, /hataMetni\(s\.last_error\)/);
  assert.doesNotMatch(sk, /hataMetni\(s\.last_error\)/);
  assert.match(sk, /rozetEl\(gorunenDurum\(null,s\)\)/);
  assert.doesNotMatch(JS, /YAZI_DURUM|SITE_DURUM/, "eski iki tablo kalktı (tek eşleme)");
});

test("3 çizim: Gönderilenler satırı, Sıradaki satırı, N2 tarih etiketi, İçerik silindi, N4 (vm + sahte DOM)", () => {
  const c = yukle();
  const slot = sql(Date.UTC(2026, 11, 29, 7, 0, 0)), olus = sql(Date.UTC(2026, 11, 28, 7, 30, 0));
  const P = [
    /* obux7 inceleme: gönderilmiş yazının "Gönderim:" tarihi yalnız geçmiş slot (ileri slot = erken gönderim, tarih uydurulmaz); test saatten bağımsız */
    yazi({ id: 1, state: "gonderildi", title: "Planlı yazı", slot: sql(Date.UTC(2026, 11, 22, 7, 0, 0)), created_at: olus, remote_url: "https://blog.kuzey.com/?p=9" }),
    yazi({ id: 2, state: "gonderildi", title: "Elle yazı", slot: null, created_at: olus }),
    yazi({ id: 3, state: "basarisiz", title: null, last_error: "llm_fail", has_content: false, content_deleted: true }),
    yazi({ id: 4, state: "basarisiz", title: "Eski yazı", last_error: "timeout", content_deleted: true, has_content: false }),
    yazi({ id: 5, state: "basarisiz", title: "Zaman aşımı", last_error: "timeout" }),
    yazi({ id: 6, state: "basarisiz", title: "Belirsiz", last_error: "unknown_result" }),
    yazi({ id: 7, state: "hazir", title: "Hazır yazı", publish_at: yarin(), slot: yarin() }),
    yazi({ id: 8, state: "uretiliyor", title: null, last_error: "busy", publish_at: sql(Date.now() + 50 * SA), slot: sql(Date.now() + 50 * SA) }),
    yazi({ id: 9, state: "basarisiz", title: "Gönderilemeyen", last_error: "auth", slot, created_at: olus }),
    yazi({ id: 10, state: "kota", title: null, last_error: "quota", slot, created_at: olus, has_content: false }),
    yazi({ id: 11, state: "hazir", title: "Ertelenen", slot, publish_at: sql(Date.UTC(2099, 0, 5, 7, 0, 0)), created_at: olus }),
    yazi({ id: 12, state: "hazir", title: "Yeniden denenecek", last_error: "timeout", slot, publish_at: sql(Date.now() + SA), created_at: olus }),
  ];
  /* obux6: iki site (satır metasında site adı yalnız birden çok sitede yazılır); hazir/uretiliyor Sıradaki yazılar'da, kalanı Gönderilenler'de */
  const S2 = [site(), site({ id: 2, label: "Güney Blog" })];
  hazirla(c, S2, P);
  c.K = { yazilar: new Dugum("div"), sira: new Dugum("div") };
  c.yazilarCiz0();
  const satir = c.K.yazilar.sinifli("cms-yazi");
  const GP = P.filter((p) => p.state !== "hazir" && p.state !== "uretiliyor");
  assert.equal(satir.length, GP.length);
  const bul = (id) => satir[GP.findIndex((p) => p.id === id)];
  const rozet = (e) => e.sinifli("rozet")[0];
  const pler = (e) => e.sinifli("rw-b")[0].childNodes.filter((x) => x.tagName === "P").map((x) => x.textContent);
  /* N2 */
  assert.equal(pler(bul(1))[0], "Kuzey Blog · Gönderim: 22 Aralık 10:00");
  assert.equal(pler(bul(2))[0], "Kuzey Blog · Hazırlandı: 28 Aralık 10:30");
  /* N2 inceleme: "Gönderim:" gönderilmemiş yazıda yok; gidecek hazır yazıda güncel publish_at (slot değil); yazılmamış yazıda tarih yok */
  assert.equal(pler(bul(9))[0], "Kuzey Blog · Hazırlandı: 28 Aralık 10:30");
  assert.equal(pler(bul(10))[0], "Kuzey Blog");
  assert.equal(pler(bul(3))[0], "Kuzey Blog");
  const te = (p) => c.tarihEtiket(p, c.gorunenDurum(p, S2[0]));
  assert.doesNotMatch(te(P[7]), /Gönderim|Hazırlandı/);
  assert.equal(te(P[10]), "Gönderim: 5 Ocak 10:00");
  assert.equal(te(P[11]), "Hazırlandı: 28 Aralık 10:30");
  for (const i of [3, 4, 5, 6, 9, 10]) assert.doesNotMatch(pler(bul(i))[0], /Gönderim:/, "gönderilmemiş yazı " + i);
  for (const p of [P[7], P[11]]) assert.doesNotMatch(te(p), /Gönderim:/, "gönderilmemiş yazı " + p.id);
  /* E3.1: Yazılamadı, hata tonu, İçerik silindi yok, Tekrar gönder yok */
  assert.equal(rozet(bul(3)).textContent, "Yazılamadı");
  assert.equal(rozet(bul(3)).className, "rozet rozet-hata");
  assert.deepEqual(pler(bul(3)).slice(1), ["Bu yazı yazılamadı."]);
  assert.equal(bul(3).sinifli("rw-b")[0].childNodes.filter((x) => x.tagName === "P")[1].className, "alan-hata cms-yazi-acik");
  assert.equal(bul(3).tumu((x) => x.tagName === "BUTTON").length, 0);
  /* başlıklı ve içeriği silinmiş yazıda not kalır */
  assert.ok(pler(bul(4)).includes("İçerik 3 gün sonra silindi."));
  assert.ok(!satir.some((e, i) => !GP[i].title && pler(e).includes("İçerik 3 gün sonra silindi.")), "başlıksız satırda İçerik silindi yok");
  /* E3.4: kesin hata yerel metin + Tekrar gönder (obux6 O5 adı) */
  assert.deepEqual(pler(bul(5)).slice(1), ["Site zamanında yanıt vermedi. Biraz sonra yeniden dene."]);
  assert.deepEqual(bul(5).tumu((x) => x.tagName === "BUTTON").map((b) => b.textContent), ["Tekrar gönder"]);
  /* E3.6: Sonuç belirsiz + Sitende aç (dış bağlantı) */
  const a6 = bul(6).tumu((x) => x.tagName === "A" && x.textContent === "Sitende aç")[0];
  assert.ok(a6, "Sitende aç");
  assert.deepEqual([a6.getAttribute("href"), a6.getAttribute("target"), a6.getAttribute("rel")], ["https://blog.kuzey.com/", "_blank", "noopener noreferrer"]);
  /* Sıradaki yazılar satırı aynı eşlemeden (obux6: Yaklaşan listesi Sıradaki yazılar'a katıldı) */
  c.api = { ...c.api, bosMu: () => false };
  const o7 = c.siraOge(P[6]), o8 = c.siraOge(P[7]);
  /* süren iş: rozet noktası (aria-hidden) */
  const n8 = rozet(o8);
  assert.equal(n8.className, "rozet rozet-bilgi");
  assert.deepEqual([n8.childNodes[0].className, n8.childNodes[0].getAttribute("aria-hidden"), n8.textContent], ["ck-rozet__nokta", "true", "Yazılıyor"]);
  /* Hazır nötr (G4.2) */
  assert.equal(rozet(o7).className, "rozet rozet-notr");
  assert.match(o7.sinifli("cms-yakin-zaman")[0].textContent, /^Yarın saat \d\d:\d\d sitene taslak olarak gönderilecek · Kuzey Blog$/);
  assert.equal(o8.sinifli("rozet")[0].textContent, "Yazılıyor");
  assert.ok(pler(o8).some((x) => /^Yazma servisi şu an yoğun/.test(x)), "E2.2 bekleme nedeni");
  /* TR'de "taslak olarak yayınlanacak" ve "yeniden denenecek" (hazir+last_error dışında) yok */
  const hepsi = c.K.yazilar.textContent + o7.textContent + o8.textContent;
  assert.doesNotMatch(hepsi, /taslak olarak yayınlanacak|yeniden denenecek/);
  /* N4 */
  hazirla(c, [site({ state: "hata", last_error: "auth" })], []);
  c.K.sira = new Dugum("div"); c.siraCiz0();
  assert.equal(c.K.sira.textContent, "Bağlantıda sorun var; düzelince sıradaki yazılar burada görünür.");
  hazirla(c, [site({ state: "duraklatildi" })], []);
  c.K.sira = new Dugum("div"); c.siraCiz0();
  assert.equal(c.K.sira.textContent, "Etkin site yok. Duraklatılmış bir siteyi devam ettirince sıradaki yazılar burada görünür.");
  /* N4 inceleme: hatalı + duraklatılmış birlikte → iki kısa cümle */
  hazirla(c, [site({ state: "hata", last_error: "auth" }), site({ id: 2, state: "duraklatildi" })], []);
  c.K.sira = new Dugum("div"); c.siraCiz0();
  assert.equal(c.K.sira.textContent, "Bağlantıda sorun var; düzelince sıradaki yazılar burada görünür. Duraklatılmış siteni devam ettirirsen onun yazıları da burada görünür.");
  const e = yukle({ en: true });
  hazirla(e, [site({ state: "hata", last_error: "auth" })], []);
  e.K = { sira: new Dugum("div") }; e.siraCiz0();
  assert.equal(e.K.sira.textContent, "There’s a problem with the connection; once it’s fixed, upcoming posts appear here.");
  /* N2 EN */
  hazirla(e, [site(), site({ id: 2, label: "Güney Blog" })], [P[0], P[1]]);
  e.K.yazilar = new Dugum("div"); e.yazilarCiz0();
  const em = e.K.yazilar.sinifli("rw-m").map((x) => x.textContent);
  assert.match(em[0], /^Kuzey Blog · Send time: 22 December (at )?10:00$/);
  assert.match(em[1], /^Kuzey Blog · Prepared: 28 December (at )?10:30$/);
});

test("3b site kartı rozeti tek eşlemeden; TR kaynakta 'taslak olarak yayınlanacak' yok", () => {
  assert.doesNotMatch(JS, /taslak olarak yayınlanacak/);
  assert.doesNotMatch(JS, /Hazır, gönderilecek/);
  assert.match(JS, /function gorunenDurum\(p,s\)\{/);
  assert.match(JS, /function rozetEl\(g\)\{/);
  assert.match(JS, /var TON_SINIF=\{ok:'rozet-ok',uyari:'rozet-uyari',hata:'rozet-hata',bilgi:'rozet-bilgi',notr:'rozet-notr',sessiz:'rozet-sessiz'\};/);
  assert.doesNotMatch(JS, /\.innerHTML\s*=|\.style\./, "innerHTML ve satır içi stil yok");
});

test("4 değişmeyenler: hak/kota/kilit dizeleri ve PRO_CAGRI aynen; B3 dizeleri eklenmedi", () => {
  for (const s of [
    "quota:['Bu ayki blog yazısı hakkın bitti. Hakkın gelecek ay yenilenir.','You’ve used this month’s blog posts. Your allowance renews next month.']",
    "trial_ended:['Deneme süren bitti. Otomatik blogu kullanmak için Pro’ya yükselt.','Your trial has ended. Upgrade to Pro to use blog autopilot.']",
    "daily_limit:['Bu site için bugünkü elle yazı hakkını kullandın (günde 1).",
    "var PRO_CAGRI=L('Pro’ya geç · 3.299 TL/ay, KDV dahil','Upgrade to Pro · $79/mo, VAT included');",
    "var PLAN_KILIT_AKTIF=['Planında otomatik blog yok; bu siteye yeni yazı hazırlanmaz ve site sıradaki yazı zamanında duraklatılır.",
  ]) assert.ok(JS.includes(s), s.slice(0, 50));
  assert.doesNotMatch(JS, /hakkın iade edildi|O gün yazı sınırına|O ayın blog yazısı hakkı/, "B3 dizeleri bu turda yok");
});

test("?v: cms.js f35 (obux7) TR + EN sayfada, eski f19…f27 hiçbir HTML'de yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  let say = 0;
  for (const p of html) { const h = oku(p); assert.doesNotMatch(h, /\/assets\/cms\.js\?v=f(19|20|21|22|23|24|25|26|27)"/, p); say += (h.match(/\/assets\/cms\.js\?v=f47"/g) || []).length; }
  assert.equal(say, 2);
  for (const p of ["blog-otomatik.html", "en/blog-autopilot.html"]) assert.ok(oku(p).includes('<script src="/assets/cms.js?v=f47" defer></script>'), p);
});
