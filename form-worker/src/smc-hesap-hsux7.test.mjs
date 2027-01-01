// node --test src/smc-hesap-hsux7.test.mjs — hsux7: Ayarlar (TR /hesap/ayarlar, EN /en/hesap/settings), yalnız istemci.
// 1) Profil birincili (UX-14, OZ-6, K9): J Faz 8 listesinden #eposta-degis-ac çıktı; doğrulanmış Profil'de amber yok. Doğrulanmamış ya da bekleyen
//    adreste hesap-ayar.js kutudaki "Doğrulama e-postasını yeniden gönder"i btn-ana + data-birincil yazar (panel.js tek işaret).
// 2) Diyalog (UX-15, SH yolu): açık .dlg-k içindeki .btn-ana birincil dolguyu alır; diyalog açıkken sayfanın birincili hayalete iner (ekranda tek amber).
// 3) Tek sekme çizgisi (UX-16): ilk bölümün üst çizgisini kaldıran kural bölüm kuralının zinciriyle yazıldı (önce özgüllüğü düşük kalıyordu).
// 4) Dar ekranda dört sekme (HI-6, B10): ≤400 px aralık 2 px + iç boşluk 8 px; ≤359 px 2×2 ızgara. Sekme adları, kimlikleri ve ?sekme= aynı.
// 5) Bu cihazdan çıkış (UX-18, H-8): Oturum bölümüne btn-cizgi [data-cikis]; J cikisKur #cikis ile aynı işi bağlar.
// 6) Döküm ve segment (UX-19): ≤560 px'te dökümlerde etiket üstte; seçimsiz AI etiketi segmentinde iki seçenek kenarlıklı, yüzey zeminli.
// 7) Doğrulama tazelenir (HI-14): visibilitychange (görünür) + doğrulanmamış/bekleyen adres → tek /auth/me; kutu, rozet ve adres güncellenir.
// 8) Gönderim sınırı (VE-10): 429 metni sunucunun saatlik sınırıyla (platform.js VERIFY_HOUR_MAX) aynı sayıyı söyler.
// 9) Veri indirme (HI-12 madde 1 ve 4): /app/export 60 sn süreyle istenir; dosya girintisiz yazılır.
// ?v: smc-hesap.js f103 (33 HTML), smc-hesap.css f72 (12 HTML); MV hesap-ayar f14 (inceleme sonrası son artış).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const J = oku("assets/smc-hesap.js"), JA = oku("assets/hesap-ayar.js"), SH = oku("assets/smc-hesap.css");
const W = readFileSync(new URL("./platform.js", import.meta.url), "utf8");
const SAYFA = { tr: oku("hesap/ayarlar.html"), en: oku("en/hesap/settings.html") };
function dilim(src, bas, son) { const i = src.indexOf(bas); assert.ok(i >= 0, bas); const j = src.indexOf(son, i); assert.ok(j > i, son); return src.slice(i, j + son.length); }
const yorumsuz = (x) => x.replace(/\/\*[\s\S]*?\*\//g, "");

/* ================= HTML ================= */
test("5a) Oturum bölümü: 'Bu cihazdan çıkış yap' (btn-cizgi, data-cikis) 'Tüm cihazlardan'ın önünde; metin ve öbür düğme aynı (TR + EN)", () => {
  const M = { tr: ["Oturum", "Yalnız bu cihazdan ya da giriş yaptığın tüm cihazlardan çıkabilirsin.", "Bu cihazdan çıkış yap", "Tüm cihazlardan çıkış yap"],
    en: ["Session", "Log out of this device only, or of every device you are logged in on.", "Log out of this device", "Log out of all devices"] };
  for (const [dil, h] of Object.entries(SAYFA)) {
    const [bas, p, bu, tum] = M[dil];
    const o = dilim(h, '<section class="sheet" aria-labelledby="h-ay-oturum"', "</section>");
    assert.ok(o.includes(`<h2 id="h-ay-oturum">${bas}</h2>\n          <p>${p}</p>\n          <div class="alt-sira">\n` +
      `            <button type="button" class="btn btn-cizgi" data-cikis>${bu}</button>\n` +
      `            <button type="button" class="btn btn-cizgi" id="cikis-tum">${tum}</button>\n          </div>`), dil);
    assert.equal((h.match(/data-cikis\b/g) || []).length, 1, dil + ": tek sayfa içi çıkış düğmesi");
    assert.equal((h.match(/id="cikis"/g) || []).length, 1, dil + ": menüdeki #cikis aynı");
    // hsux4 bekletmesi sürer: oturum bilinmeden çıkış yok
    assert.ok(o.startsWith('<section class="sheet" aria-labelledby="h-ay-oturum" aria-busy="true" inert data-hs-bekle>'), dil);
    assert.ok(!/style=|onclick=/.test(o), dil);
  }
});

test("4a/B10) sekme adları, kimlikleri ve sırası değişmedi; ?sekme= değerleri aynı (J AY_SEKME)", () => {
  const AD = { tr: ["Profil", "Plan ve kullanım", "Görünüm", "Veriler"], en: ["Profile", "Plan and usage", "Appearance", "Data"] };
  for (const [dil, h] of Object.entries(SAYFA)) {
    const l = [...h.matchAll(/<button type="button" class="ck-sekme" role="tab" id="s-([a-z]+)" aria-controls="p-\1" aria-selected="(true|false)">([^<]+)<\/button>/g)];
    assert.deepEqual(l.map((x) => x[1]), ["profil", "plan", "gorunum", "veri"], dil);
    if (dil === "tr") assert.deepEqual(l.map((x) => x[3]), AD.tr);
    else assert.equal(l.length, 4);
  }
  assert.ok(J.includes("var AY_SEKME={profil:'profil',plan:'plan',gorunum:'gorunum',veriler:'veri'};"));
});

test("B7/B5) silme diyaloğu ve Plan sekmesi işaretlemesi değişmedi; e-posta diyaloğunun gönder düğmesi btn-ana, Vazgeç btn-cizgi", () => {
  const SIL = { tr: "<li>LinkedIn, Instagram ve TikTok bağların ve kayıtlı yetkiler (platformdaki izni o platformun ayarlarından kaldırırsın)</li>", en: null };
  for (const [dil, h] of Object.entries(SAYFA)) {
    const dl = dilim(h, '<dialog class="dlg-k" id="dlg-hesap"', "</dialog>");
    assert.equal((dl.match(/<li>/g) || []).length, 3, dil + ": silme listesi 3 madde");
    if (SIL[dil]) assert.ok(dl.includes(SIL[dil]));
    assert.match(dl, /<button type="submit" class="btn btn-tehlike">/, dil);
    const de = dilim(h, '<dialog class="dlg-k" id="dlg-eposta"', "</dialog>");
    assert.match(de, /<div class="dlg-alt">\n        <button type="submit" class="btn btn-ana">[^<]+<\/button>\n        <button type="button" class="btn btn-cizgi" data-kapat>/, dil);
    const pl = dilim(h, '<div class="ck-sekme-panel" role="tabpanel" id="p-plan"', '<div class="ck-sekme-panel" role="tabpanel" id="p-gorunum"');
    // iptal sırası ve "Planları gör" tonu (hsux11 / B5) aynı: iptal satırı kotadan önce, Planları gör btn-cizgi ve en sonda
    assert.ok(pl.indexOf('id="ab-iptal-sira"') < pl.indexOf('id="ay-kota"'), dil);
    assert.match(pl, /<div class="alt-sira"><a class="btn btn-cizgi" href="\/(en\/pricing|fiyatlar)">[^<]+<\/a><\/div>\n        <\/section>/, dil);
  }
});

/* ================= 1) Profil birincili ================= */
test("1a) J Faz 8 listesi: #eposta-degis-ac yok; Plan ve Veriler işaretleri aynı", () => {
  const a = dilim(J, "function ayarSekmeKur(){", "\n}\n");
  assert.ok(a.includes("['#p-plan .alt-sira a.btn','#p-veri section:not(.sheet-hata)>[data-indir]'].forEach(function(sel){var x=$(sel);if(x)x.setAttribute('data-birincil','')});"));
  assert.ok(!/'#eposta-degis-ac'/.test(yorumsuz(a)), "e-posta değiştir birincil değil");
  for (const h of Object.values(SAYFA)) assert.match(h, /<button type="button" class="btn btn-cizgi" id="eposta-degis-ac">/);
});

/* ---- hesap-ayar.js küçük sahte DOM ---- */
function ayarKur({ u = {}, dil = "tr", yanit } = {}) {
  class E {
    constructor(tag, id) { this.tagName = tag; this.id = id || ""; this.attrs = {}; this.children = []; this.hidden = false; this._t = ""; this.ev = {}; this.className = ""; this.parentNode = null; }
    set textContent(v) { this._t = String(v); this.children = []; }
    get textContent() { return this._t + this.children.map((c) => c.textContent).join(""); }
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
    setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
    hasAttribute(k) { return k in this.attrs; } removeAttribute(k) { delete this.attrs[k]; }
    addEventListener(t, f) { (this.ev[t] = this.ev[t] || []).push(f); }
    fire(t) { (this.ev[t] || []).forEach((f) => f.call(this, { preventDefault() {} })); }
    remove() { const p = this.parentNode; if (p) p.children = p.children.filter((x) => x !== this); }
    get previousSibling() { const p = this.parentNode; if (!p) return null; const i = p.children.indexOf(this); return i > 0 ? p.children[i - 1] : null; }
    contains(x) { for (let n = x; n; n = n.parentNode) if (n === this) return true; return false; }
    closest() { return null; } focus() { odak.el = this; }
  }
  const odak = { el: null };
  const byId = { "a-dogrula": new E("div", "a-dogrula"), "a-eposta": new E("dd", "a-eposta"), "eposta-degis-ac": new E("button", "eposta-degis-ac") };
  byId["a-dogrula"].hidden = true;
  const U = { email: "a@b.co", ...u };
  const kayit = { bildir: [], istek: [] };
  const tum = (k, s) => { const o = []; const gez = (e) => { for (const c of e.children || []) { if (s(c)) o.push(c); gez(c); } }; gez(k); return o; };
  const C = {
    $: (s) => (s[0] === "#" ? byId[s.slice(1)] || null : null),
    $$: (s) => (s === ".smc-dogru" ? tum(byId["a-eposta"], (x) => /smc-dogru/.test(x.className)) : []),
    el: (tag, cls, txt, ozn) => { const e = new E(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (ozn) for (const k of Object.keys(ozn)) e.setAttribute(k, ozn[k]); return e; },
    t: (s, p) => (p ? s.replace(/\{(\w+)\}/g, (m, k) => (p[k] != null ? String(p[k]) : m)) : s),
    dil, ORNEK: false, perf() {}, hataYaz() {}, epostaBak() {}, ilkHata() {},
    bildir: (...a) => kayit.bildir.push(a), bosMu: (b) => b.getAttribute("aria-busy") === "true",
    mesgul: (b) => { b.setAttribute("aria-busy", "true"); return () => b.removeAttribute("aria-busy"); },
    zaman: setTimeout, notBirak() {}, gitYol() {}, yol: (x) => x, tokenSil() {}, dlgAc() {}, yerelTemizle() {}, depo() {},
    istek: (p, m, g) => { kayit.istek.push([p, m, g]); return Promise.resolve(yanit || { _s: 0, error: "network" }); },
    genelHata() {}, oturumBitti() {}, koru: (k, f) => f(), kullanici: () => U, indirKur() {}, en() {},
  };
  const metin = (t) => ({ nodeType: 3, nodeValue: t, textContent: t, parentNode: null, remove() { const p = this.parentNode; if (p) p.children = p.children.filter((x) => x !== this); } });
  const ctx = { window: {}, document: { createTextNode: metin, get activeElement() { return odak.el; } }, Intl, Date, location: { search: "", pathname: "/hesap/ayarlar", hash: "" }, history: { replaceState() {} } };
  vm.runInNewContext(JA, ctx);
  const m = ctx.window.ckModul["hesap-ayar"].kur(C);
  return { m, byId, U, kayit, odak };
}
const dugme = (k) => k.children.flatMap((c) => c.children).find((x) => x.attrs.id === "dogrula-gonder");

test("1b) doğrulanmamış ve bekleyen adreste kutudaki 'yeniden gönder' btn-ana + data-birincil (Profil'in tek birincili); doğrulanmışta kutu ve düğme yok", () => {
  for (const u of [{ email_verified: false }, { email_verified: true, pending_email: "yeni@b.co" }]) {
    const { m, byId } = ayarKur({ u });
    m.dogrulaDurum();
    const k = byId["a-dogrula"], b = dugme(k);
    assert.equal(k.hidden, false); assert.ok(b, "düğme var");
    assert.equal(b.className, "btn btn-ana");
    assert.equal(b.getAttribute("data-birincil"), "");
    assert.equal(b.getAttribute("type"), "button");
    assert.equal(b.textContent, "Doğrulama e-postasını yeniden gönder");
  }
  const { m, byId } = ayarKur({ u: { email_verified: true } });
  m.dogrulaDurum();
  assert.equal(byId["a-dogrula"].hidden, true);
  assert.equal(dugme(byId["a-dogrula"]), undefined);
  assert.equal(byId["a-eposta"].textContent.trim(), "Doğrulandı");
  // eski çizgi sınıfı kalmadı
  assert.ok(!/'btn btn-cizgi',t\('Doğrulama e-postasını yeniden gönder'\)/.test(JA));
});

/* ================= 8) 429 ================= */
test("inceleme 1) kutu kapanınca odak başlığa değil 'E-postayı değiştir'e döner; kutu sürüyorsa odak taşınmaz; rozet boşluğu birikmez", () => {
  const { m, byId, U, odak } = ayarKur({ u: { email_verified: false } });
  m.dogrulaDurum();
  const b = dugme(byId["a-dogrula"]); b.focus(); assert.equal(odak.el, b);
  U.email_verified = true; m.dogrulaDurum();
  assert.equal(byId["a-dogrula"].hidden, true); assert.equal(odak.el, byId["eposta-degis-ac"]);
  // dört çizimden sonra e-posta satırında tek boşluk + tek rozet
  m.dogrulaDurum(); m.dogrulaDurum();
  assert.equal(byId["a-eposta"].children.length, 2); assert.equal(byId["a-eposta"].textContent, " Doğrulandı");
  // hâlâ doğrulanmamış: koru yolu, odak "E-postayı değiştir"e atlamaz
  const T = ayarKur({ u: { email_verified: false } }); T.m.dogrulaDurum();
  dugme(T.byId["a-dogrula"]).focus(); T.m.dogrulaDurum();
  assert.notEqual(T.odak.el, T.byId["eposta-degis-ac"]); assert.equal(T.byId["a-dogrula"].hidden, false);
  // odak kutu dışındaysa dokunulmaz
  const D2 = ayarKur({ u: { email_verified: false } }); D2.m.dogrulaDurum(); D2.U.email_verified = true; D2.m.dogrulaDurum(); assert.equal(D2.odak.el, null);
});
test("8) 429: 'Saatte en çok 3 doğrulama e-postası gönderebiliriz. Bir saat içinde yeniden dene.' (EN karşılığı); sayı W VERIFY_HOUR_MAX ile aynı", async () => {
  const TR = "Saatte en çok 3 doğrulama e-postası gönderebiliriz. Bir saat içinde yeniden dene.";
  const { m, byId, kayit } = ayarKur({ u: { email_verified: false }, yanit: { _s: 429, error: "rate" } });
  m.dogrulaDurum(); dugme(byId["a-dogrula"]).fire("click");
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(kayit.istek[0].slice(0, 2), ["/auth/verify/resend", "POST"]);
  assert.deepEqual(kayit.bildir.at(-1), [TR, "hata"]);
  const n = +/const VERIFY_HOURS = \d+, VERIFY_HOUR_MAX = (\d+),/.exec(W)[1];
  assert.equal(n, 3); assert.ok(TR.startsWith(`Saatte en çok ${n} `));
  assert.ok(JA.includes(`"${TR}":"We can send up to ${n} verification emails an hour. Try again within the hour.",`));
  assert.ok(!JA.includes("Çok fazla doğrulama e-postası istendi."), "eski metin kalktı");
});

/* ================= J vm yardımcıları ================= */
class D {
  constructor(id) { this.id = id; this.attrs = {}; this.ev = {}; this._t = ""; }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; } removeAttribute(k) { delete this.attrs[k]; } hasAttribute(k) { return k in this.attrs; }
  addEventListener(t, f) { (this.ev[t] = this.ev[t] || []).push(f); } tik() { (this.ev.click || []).forEach((f) => f.call(this, {})); }
  get textContent() { return this._t; } set textContent(v) { this._t = String(v); }
}

/* ================= 5) Bu cihazdan çıkış ================= */
test("5b) J cikisKur: #cikis ve sayfa içi button[data-cikis] aynı işi yapar — POST /auth/logout, jeton + yerel kayıt silinir, 'Çıkış yaptın.', giriş", async () => {
  const kod = dilim(J, "function cikisKur(){", "\n  })}");
  assert.ok(kod.startsWith("function cikisKur(){$$('#cikis,button[data-cikis]').forEach(function(b){"));
  for (const hangi of ["menu", "sayfa"]) {
    const menu = new D("cikis"), sayfa = new D(""); sayfa.setAttribute("data-cikis", "");
    const k = { istek: [], sil: 0, temiz: 0, not: null, git: null };
    const ctx = {
      $$: (q) => (q === "#cikis,button[data-cikis]" ? [menu, sayfa] : []), $: () => null, perf() {},
      bosMu: (b) => b.getAttribute("aria-busy") === "true", mesgul: (b, m) => { b.setAttribute("aria-busy", "true"); k.mesgul = m; return () => b.removeAttribute("aria-busy"); },
      ORNEK: false, istek: (p, m, g) => { k.istek.push([p, m, g]); return Promise.resolve({ _s: 200 }); },
      tokenSil: () => k.sil++, yerelTemizle: () => k.temiz++, notBirak: (t, tur) => { k.not = [t, tur]; }, yol: (x) => "/hesap/" + x,
      /* kaux2 (GÜV-1): çıkış location.replace ile (çıkış yapılan sayfa geçmişte kalmaz); assign çağrılmaz */
      location: { replace: (u) => { k.git = u; }, assign: (u) => { k.atama = u; } }, gitYol() {}, genelHata() {},
    };
    vm.runInNewContext(kod + "\ncikisKur();", ctx);
    (hangi === "menu" ? menu : sayfa).tik();
    assert.equal(k.mesgul, "Çıkış yapılıyor…");
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(JSON.stringify(k.istek), '[["/auth/logout","POST",{}]]', hangi);
    assert.equal(k.sil, 1); assert.equal(k.temiz, 1);
    assert.equal(JSON.stringify(k.not), '["Çıkış yaptın.","ok"]'); assert.equal(k.git, "/hesap/giris"); assert.equal(k.atama, undefined);
  }
});

/* ================= 7) Görünürlük tazelemesi ================= */
function tazeleKur({ u, yanit, ornek = false, gorunum = "visible" } = {}) {
  const kod = dilim(J, "function ayarTazeleKur(){", "ayarDogrula()})}}") + "\n" + dilim(J, "function dogrulaIz(u){", ".join('\\n')}");
  const ev = [], k = { istek: [], ciz: 0 }, eposta = new D("a-eposta"), kim = new D("kim");
  eposta.textContent = u.email; kim.textContent = u.email;
  let coz; const bekle = new Promise((r) => { coz = r; });
  const d = { visibilityState: gorunum, addEventListener: (t, f) => ev.push([t, f]) };
  /* kaux4: ayarTazeleKur smcOturumTazele sürerken (window.smcOturumTazele.sur) istek atmaz. kaux4 inceleme: denetim setTimeout 0 ile
     ertelenir; burada hemen çalıştırılır (sıra testi smc-kabuk-kaux4.test.mjs 3d'de) */
  const ctx = { window: {}, d, setTimeout: (f) => f(), ORNEK: ornek, KULLANICI: u, $: (q) => (q === "#a-eposta" ? eposta : null), $$: (q) => (q === ".alt-kim .kullanici" ? [kim] : []),
    istek: (p, m, g, s) => { k.istek.push([p, m, g, s]); return bekle.then(() => yanit); }, ayarDogrula: () => k.ciz++ };
  vm.runInNewContext(kod + "\nayarTazeleKur();", ctx);
  const olay = () => ev.filter((x) => x[0] === "visibilitychange").forEach((x) => x[1]());
  return { ev, k, d, olay, coz, eposta, kim, ctx };
}
test("7a) doğrulanmamış hesap: gizliyken istek yok; görünür olunca tek /auth/me (8 sn); sürerken yeni olay istek atmaz; sonuç kutuyu yeniden çizer", async () => {
  const u = { email: "a@b.co", email_verified: false };
  const T = tazeleKur({ u, yanit: { _s: 200, user: { email: "a@b.co", email_verified: true } } });
  assert.equal(T.ev.length, 1);
  T.d.visibilityState = "hidden"; T.olay(); assert.equal(T.k.istek.length, 0, "gizli");
  T.d.visibilityState = "visible"; T.olay(); T.olay();
  assert.equal(T.k.istek.length, 1, "sürerken ikinci istek yok");
  assert.deepEqual(T.k.istek[0].slice(0, 3), ["/auth/me", "GET", undefined]);
  assert.equal(T.k.istek[0][3].sure, 8000);
  T.coz(); await new Promise((r) => setTimeout(r, 0));
  assert.equal(u.email_verified, true); assert.equal(T.k.ciz, 1);
  // artık doğrulanmış: sonraki dönüşlerde istek yok (sürekli yoklama yok)
  T.olay(); assert.equal(T.k.istek.length, 1);
});
test("7b) bekleyen adres doğrulandıysa: pending_email kalkar, adres ve menüdeki kimlik yeni adres olur", async () => {
  const u = { email: "a@b.co", email_verified: true, pending_email: "yeni@b.co" };
  const T = tazeleKur({ u, yanit: { _s: 200, user: { email: "yeni@b.co", email_verified: true } } });
  T.olay(); T.coz(); await new Promise((r) => setTimeout(r, 0));
  assert.equal("pending_email" in u, false); assert.equal(u.email, "yeni@b.co");
  assert.equal(T.eposta.textContent, "yeni@b.co"); assert.equal(T.kim.textContent, "yeni@b.co"); assert.equal(T.k.ciz, 1);
});
test("inceleme 2) durum aynıysa (adres hâlâ doğrulanmamış) kutu yeniden çizilmez; sonraki dönüşte yine tek istek", async () => {
  const u = { email: "a@b.co", email_verified: false }, T = tazeleKur({ u, yanit: { _s: 200, user: { email: "a@b.co", email_verified: false } } });
  T.olay(); T.coz(); await new Promise((r) => setTimeout(r, 0));
  assert.equal(T.k.istek.length, 1); assert.equal(T.k.ciz, 0, "aynı durum: çizim yok");
  T.olay(); await new Promise((r) => setTimeout(r, 0)); assert.equal(T.k.istek.length, 2); assert.equal(T.k.ciz, 0);
  // yalnız bekleyen adres değişirse çizilir
  const v = { email: "a@b.co", email_verified: true, pending_email: "x@b.co" }, P = tazeleKur({ u: v, yanit: { _s: 200, user: { email: "a@b.co", email_verified: true, pending_email: "y@b.co" } } });
  P.olay(); P.coz(); await new Promise((r) => setTimeout(r, 0)); assert.equal(v.pending_email, "y@b.co"); assert.equal(P.k.ciz, 1);
});
test("7c) doğrulanmış hesapta, ÖRNEK kipinde ve hata/401 yanıtında hiçbir şey değişmez", async () => {
  const v = tazeleKur({ u: { email: "a@b.co", email_verified: true } }); v.olay(); assert.equal(v.k.istek.length, 0);
  const o = tazeleKur({ u: { email: "a@b.co", email_verified: false }, ornek: true }); assert.equal(o.ev.length, 0, "ÖRNEK: dinleyici yok");
  for (const yanit of [{ _s: 401, error: "auth" }, { _s: 0, error: "network" }]) {
    const u = { email: "a@b.co", email_verified: false }, T = tazeleKur({ u, yanit });
    T.olay(); T.coz(); await new Promise((r) => setTimeout(r, 0));
    assert.equal(u.email_verified, false); assert.equal(T.k.ciz, 0);
    T.olay(); assert.equal(T.k.istek.length, 2, "hata sonrası bir sonraki dönüşte yeniden denenir");
  }
  // yalnız Ayarlar'da kurulur (ayarSekmeKur .ay-sekmeler bulunca)
  const a = dilim(J, "function ayarSekmeKur(){", "\n}\n");
  assert.ok(a.indexOf("var kap=$('.ay-sekmeler');if(!kap)return;") < a.indexOf("ayarTazeleKur();"));
  assert.equal((J.match(/ayarTazeleKur\(\);/g) || []).length, 1, "tek çağrı");
});

/* ================= 9) Veri indirme ================= */
test("9) /app/export 60 sn süreyle istenir (istek iptal sayacı 60000); dosya girintisiz JSON", () => {
  const ik = dilim(J, "function indirKur(){", "\n})})}");
  assert.ok(ik.includes("istek('/app/export',undefined,undefined,{sure:60000}).then(function(j){"));
  // istek(): sure 60000 → AbortController 60 sn'de keser, yöntem GET, gövde yok
  const kod = dilim(J, "function istek(yolu,yontem,govde,sec){", "\n}\n");
  const k = {}; const ctx = { API: "https://api.x", SON_HATA: null, tokenAl: () => null, zaman: (f, ms) => { k.ms = ms; return 1; }, clearTimeout() {},
    AbortController: class { constructor() { this.signal = {}; } abort() {} }, fetch: (u, o) => { k.u = u; k.o = o; return Promise.resolve({ status: 200, text: () => Promise.resolve("{}") }); } };
  vm.runInNewContext(kod + "\nistek('/app/export',undefined,undefined,{sure:60000});", ctx);
  assert.equal(k.ms, 60000); assert.equal(k.o.method, "GET"); assert.equal(k.o.body, undefined); assert.equal(k.u, "https://api.x/app/export");
  // indir(): girintisiz
  const ind = dilim(J, "function indir(veri,ad){", "return false}}");
  assert.ok(ind.includes("new Blob([JSON.stringify(veri)],{type:'application/json'})"));
  const blob = []; const c2 = { URL: { createObjectURL: () => "blob:x", revokeObjectURL() {} }, Blob: class { constructor(p) { blob.push(p[0]); } }, JSON,
    el: () => ({ click() {}, remove() {} }), d: { body: { appendChild() {} } }, zaman() {} };
  vm.runInNewContext(ind + "\nindir({a:1,b:[2,3]},'x.json');", c2);
  assert.equal(blob[0], '{"a":1,"b":[2,3]}');
});

/* ================= CSS ================= */
const ayarCss = () => SH.slice(SH.indexOf("/* T9 sekmeler"), SH.indexOf("@media (min-width:900px){\n  body[data-sayfa=\"ayarlar\"]"));
test("3) tek sekme çizgisi: ilk bölümün üst çizgisini kaldıran kural bölüm kuralının zinciriyle (eski zayıf seçici yok)", () => {
  const b = ayarCss();
  assert.ok(b.includes('body[data-sayfa="ayarlar"] .st-icerik .kol.ayar .ck-sekme-panel>.sheet:first-child{border-top:0}'));
  assert.ok(!SH.includes('body[data-sayfa="ayarlar"] .st-icerik .ck-sekme-panel>.sheet:first-child{border-top:0}'), "eski seçici kalktı");
  // bölüm kuralı (border-top) aynı zincirle: özgüllük eşit, sonra gelen kazanır
  const i = SH.indexOf('body[data-sayfa="ayarlar"] .st-icerik .kol.ayar .ck-sekme-panel>.sheet{display:grid;'), j = SH.indexOf(".ck-sekme-panel>.sheet:first-child{border-top:0}");
  assert.ok(i > 0 && j > i);
});
test("4b) dar sekmeler: ≤400 px aralık 2 px + iç boşluk 8 px; ≤359 px 2×2 ızgara, maske yok; kit dosyalarına dokunulmaz (kural SH'de, sayfa kapsamlı)", () => {
  const b = ayarCss();
  assert.ok(b.includes('@media (max-width:400px){\n  body[data-sayfa="ayarlar"] .st-icerik .ay-sekmeler .ck-sekmeler__liste{gap:var(--ck-s2)}\n  body[data-sayfa="ayarlar"] .st-icerik .ay-sekmeler .ck-sekme{padding:0 var(--ck-s8)}\n}'));
  assert.ok(b.includes('@media (max-width:359.98px){\n  body[data-sayfa="ayarlar"] .st-icerik .ay-sekmeler .ck-sekmeler__liste{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));row-gap:var(--ck-s8);overflow:visible;mask-image:none}\n  body[data-sayfa="ayarlar"] .st-icerik .ay-sekmeler .ck-sekme{justify-content:center}\n}'));
  // kit sekmesi 44 px yüksekliği ve kenarı değişmez (yalnız aralık/iç boşluk/yerleşim)
  assert.ok(!/\.ay-sekmeler \.ck-sekme\{[^}]*(min-height|height|border)/.test(b));
});
test("2) diyalog: açık .dlg-k içindeki .btn-ana dolgulu (hover, kapalı, zorunlu renk); diyalog açıkken sayfa birincili hayalet", () => {
  const b = ayarCss();
  for (const k of ['body[data-sayfa="ayarlar"] dialog.dlg-k[open] .btn-ana{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}',
    '@media (hover:hover) and (pointer:fine){body[data-sayfa="ayarlar"] dialog.dlg-k[open] .btn-ana:hover{background:var(--accent-hover);border-color:var(--accent-hover);color:var(--on-accent)}}',
    'body[data-sayfa="ayarlar"]:has(dialog.dlg-k[open]) #icerik [data-ck-birincil]:not(.btn-tehlike){background:transparent;border-color:var(--line);color:var(--ink)}',
    '  body[data-sayfa="ayarlar"] dialog.dlg-k[open] .btn-ana{forced-color-adjust:none;background:Highlight;border-color:Highlight;color:HighlightText}']) assert.ok(b.includes(k), k);
  // tehlike düğmesi (silme diyaloğu) ve Vazgeç (btn-cizgi) bu kurala girmez
  assert.ok(!/dlg-k\[open\] \.btn-(tehlike|cizgi)/.test(b));
});
test("6) döküm ≤560 px'te etiket üstte (bütün Ayarlar dökümleri; eski ≤389 Profil kuralının yerine); seçimsiz AI etiketi kenarlıklı + yüzey zeminli", () => {
  assert.ok(SH.includes('@media (max-width:560px){\n  body[data-sayfa="ayarlar"] .st-icerik .dokum>div{grid-template-columns:minmax(0,1fr);gap:var(--s1)}\n}'));
  assert.ok(!SH.includes("@media (max-width:389.98px){\n  body[data-sayfa=\"ayarlar\"]"), "eski kural kalktı");
  // hsux11: 561–768 px'teki 88 px sütun kuralı kalktı ("Sonraki yenileme" kırılıyordu); arada 112 px (--dokum-sutun) geçerli
  assert.ok(!SH.includes('body[data-sayfa="ayarlar"] .st-icerik .dokum>div{grid-template-columns:var(--s-px88) minmax(0,1fr)}'));
  assert.ok(ayarCss().includes('body[data-sayfa="ayarlar"] .st-icerik #ay-ai-etiket:not(:has([aria-checked="true"]))>[role="radio"]{border-color:var(--line);background:var(--ck-surface);color:var(--ink)}'));
  // inceleme: seçimsizken üzerine gelince zemin bir ton değişir (yalnız ince imleçte)
  assert.ok(ayarCss().includes('@media (hover:hover) and (pointer:fine){body[data-sayfa="ayarlar"] .st-icerik #ay-ai-etiket:not(:has([aria-checked="true"]))>[role="radio"]:hover{background:var(--ck-surface-2)}}'));
});
test("CSS: yeni kurallar Ayarlar kapsamında, ham renk ve px yok (kırılım koşulları hariç)", () => {
  const b = yorumsuz(ayarCss());
  for (const s of b.split("\n").map((x) => x.trim()).filter((x) => x.startsWith("body"))) assert.match(s, /^body\[data-sayfa="ayarlar"\]/, s);
  assert.ok(!/#[0-9a-f]{3,6}\b|\d+px/.test(b.replace(/@media[^{]*\{/g, "").replace(/1px solid var\(--line\)/g, "").replace(/2px solid var\(--danger\)/g, "")), "ham renk/px yok");
});

/* ================= ?v ================= */
test("?v: smc-hesap.js f103 (33), smc-hesap.css f72 (12) TR + EN; eski f93–f94 / f66–f67 yok; MV hesap-ayar f14", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const say = { j: 0, sh: 0 };
  for (const p of html) {
    const h = oku(p);
    say.j += (h.match(/<script src="\/assets\/smc-hesap\.js\?v=f122" defer><\/script>/g) || []).length;
    say.sh += (h.match(/<link rel="stylesheet" href="\/assets\/smc-hesap\.css\?v=f76">/g) || []).length;
    assert.ok(!/smc-hesap\.js\?v=f9[34]"|smc-hesap\.css\?v=f6[67]"/.test(h), p);
  }
  assert.deepEqual(say, { j: 35, sh: 12 });
  assert.match(J, /var MV=\{'hesap-giris\.js':'f10','hesap-ayar\.js':'f18','hesap-kurulum\.js':'f7'\}/);
  for (const f of ["hak-yonetici-istemci.test.mjs", "smc-aivideo-ax19.test.mjs"])
    assert.ok(readFileSync(new URL("./" + f, import.meta.url), "utf8").includes('"smc-hesap.js": ["f122", "f121", "f120", "f119", "f118", "f117", "f116", "f115", "f114", "f113", "f112", "f111", "f110", "f109", "f108", "f107", "f106", "f105", "f104", "f103", "f102", "f101", "f100", "f99", "f98", "f97", "f96", "f95", "f94", "f93", "f92",'), f);
});
