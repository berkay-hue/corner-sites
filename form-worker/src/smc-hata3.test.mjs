// node --test src/smc-hata3.test.mjs — hata3 (ACIK-HATALAR-2912 Paket 3), yalnız istemci.
// A) hesap-4: Gelen › ekip cevabının POST yanıtı kaybolursa konuşma yeniden okunur; mesaj yazıldıysa ikinci POST gitmez, kutu temizlenir.
//    Sunucunun açık reddi bu yola girmez. Eski aynı metinli mesaj eşleşmez. Okuma da başarısızsa uyarı çıkar, metin durur.
// B) hesap-5: Ayarlar › e-posta değişikliği taze profille kaydedilir; bayat sekme ai_etiket'i ve öteki alanları geri çevirmez.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { temiz } from "./chatbot-kural.js";

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const JS = oku("assets/chatbot.js"), JA = oku("assets/hesap-ayar.js");
const bekle = async (kosul, ad = "koşul") => { for (let i = 0; i < 200; i++) { if (kosul()) return; await new Promise((c) => setImmediate(c)); } assert.fail(ad + " olmadı"); };
const dur = async () => { for (let i = 0; i < 20; i++) await new Promise((c) => setImmediate(c)); };

/* ================= A) chatbot.js cevapGonder ================= */
/* gönderim bloğu kaynaktan aynen alınır: cevapGonder ve hemen önündeki yardımcıları (iletimHata'dan niyetAdi'na kadar) */
const blok = (() => { const a = JS.indexOf("\n  function iletimHata("), b = JS.indexOf("\n  function niyetAdi("); assert.ok(a > 0 && b > a); return JS.slice(a, b); })();
const AG = { error: "network", _s: 0 };
const ESKI = [{ id: 10, rol: "kullanici", metin: "Merhaba" }, { id: 11, rol: "insan", metin: "Tamamdır" }];
const YENI = (metin, ek = {}) => ({ id: 13, rol: "insan", metin, created_at: "2026-12-29 10:00:00", ...ek });

function gelen({ metin = "Yarın 10'da arıyorum", dil = "tr", mesajlar = ESKI } = {}) {
  const k = { id: 7, kanal: "web", devir: false };
  const st = { bot: 1, istek: [], bekleyen: [], bildirim: [], duyuru: [], genel: [], ac: [], odak: 0, mesgul: 0 };
  const Sx = { gelen: { secili: 7, detay: { ok: true, konusma: k, mesajlar: mesajlar.slice() }, liste: [{ id: 7 }, { id: 8 }], taslak: { 7: metin }, gonderiyor: {}, belirsiz: {} } };
  const kutu = (v) => ({ value: v, isConnected: true, focus() { st.odak++; }, dispatchEvent() { girdi(); } });
  const R = { cevapG: kutu(metin), cevapB: {}, cevapKid: 7, cevapHata: { textContent: "" } };
  const D = {
    S: Sx, R, d: {}, T: (tr, en) => (dil === "en" ? en : tr), f: (m, p) => m.replace(/\{(\w+)\}/g, (_, a) => p[a]), SN: { CEVAP: 1000 },
    kb: () => st.bot, cevapHataYaz: (m, belirsiz) => { R.cevapHata.textContent = m; st.gecersiz = !!m && !belirsiz; },
    api: { mesgul: () => { st.mesgul++; return () => { st.mesgul--; }; } },
    istek: (yol, yontem, govde) => { st.istek.push([yontem, yol, govde]); return new Promise((c) => st.bekleyen.push(c)); },
    eylemHata: (r) => st.genel.push(r), genelYol: (j) => !j || j._s === 401, hataMetni: (r) => (r.error === "hiz" ? "Biraz yavaşla" : ""),
    geriBildir: (m, t) => st.bildirim.push([t, m]), canliDuyur: (m) => st.duyuru.push(m), cevapDurum() {}, konusmaGuncelle() {}, detayCiz() {},
    konusmaAc: (kid) => st.ac.push(kid),
  };
  const gonder = new Function(...Object.keys(D), blok + "\nreturn cevapGonder;")(...Object.values(D));
  const E = { ...D, k, sy() {}, digerAcik: () => false, genelYol: () => false, hataBildir() {}, detayHataCiz() {}, yeniZiyaretci: () => 0, esit: () => false, koruCiz: (_, fn) => fn(), yeniMesajBildir() {}, Event: class { constructor(t) { this.type = t; } } };
  delete E.konusmaAc;
  R.detay = { isConnected: true };
  const girdi = new Function(...Object.keys(E), "return " + dinleyici)(...Object.values(E));
  const yokla = new Function(...Object.keys(E), acBlok + blok + "\nreturn konusmaAc;")(...Object.values(E));
  const yanit = async (r) => { await bekle(() => st.bekleyen.length, "istek"); st.bekleyen.shift()(r); await dur(); };
  return { st, S: Sx, R, gonder: () => gonder(() => {}), yokla: () => yokla(7, true), yanit, post: () => st.istek.filter((x) => x[0] === "POST").length, get: () => st.istek.filter((x) => x[0] === "GET").length };
}
const okundu = (ek) => ({ ok: true, _s: 200, konusma: { id: 7, kanal: "web", devir: true }, mesajlar: [...ESKI, { id: 12, rol: "sistem", metin: "devralindi" }, ...ek] });

test("A1) yanıt kaybolur, mesaj sunucuda: konuşma okunur, kutu temizlenir, tek POST; meşgul ve gönderim kaydı biter", async () => {
  for (const r of [AG, { _s: 200 }, { _s: 502 }]) {
    const g = gelen();
    g.gonder(); await g.yanit(r);
    assert.deepEqual(g.st.istek.map((x) => x.slice(0, 2)), [["POST", "/gen/bot/1/konusma/7/cevap"], ["GET", "/gen/bot/1/konusma/7"]], JSON.stringify(r));
    assert.equal(g.S.gelen.gonderiyor[7], true, "okuma sürerken yeni gönderim başlamaz");
    g.gonder(); assert.equal(g.post(), 1);
    await g.yanit(okundu([YENI("Yarın 10'da arıyorum")]));
    assert.equal(g.R.cevapG.value, ""); assert.equal(g.S.gelen.taslak[7], undefined);
    assert.equal(g.R.cevapHata.textContent, ""); assert.deepEqual(g.st.genel, []);
    assert.equal(g.S.gelen.detay.mesajlar.filter((m) => m.id === 13).length, 1);
    assert.equal(g.st.duyuru[0], "Cevabın gönderildi; bot bu konuşmada susar.");
    assert.equal(g.st.mesgul, 0); assert.deepEqual(g.S.gelen.gonderiyor, {}); assert.equal(g.st.odak, 1);
    g.gonder(); assert.equal(g.post(), 1, "boş kutu ikinci POST göndermez");
  }
});

test("A2) gönderim sürerken yazılan yeni metin korunur", async () => {
  const g = gelen();
  g.gonder(); g.R.cevapG.value = g.S.gelen.taslak[7] = "Bir de şunu sorayım";
  await g.yanit(AG); await g.yanit(okundu([YENI("Yarın 10'da arıyorum")]));
  assert.equal(g.R.cevapG.value, "Bir de şunu sorayım"); assert.equal(g.S.gelen.taslak[7], "Bir de şunu sorayım");
  assert.equal(g.st.duyuru.length, 1);
});

test("A3) bulunan mesajın iletim hatası bugünkü gibi söylenir", async () => {
  const g = gelen();
  g.gonder(); await g.yanit(AG); await g.yanit(okundu([YENI("Yarın 10'da arıyorum", { hata: "pencere" })]));
  assert.deepEqual(g.st.bildirim, [["hata", "Cevap kaydedildi ama iletilemedi: 24 saat penceresi kapalıydı"]]);
  assert.equal(g.R.cevapG.value, "");
});

test("A4) okundu ama mesaj yok: metin durur, kesin 'gitmedi' denmez (TR + EN)", async () => {
  for (const [dil, m] of [["tr", "Cevabının gidip gitmediğini henüz göremiyoruz. Biraz bekleyip konuşmaya bak; görünmüyorsa yeniden gönder."],
    ["en", "We can’t tell yet if your reply was sent. Wait a moment and check the conversation; if it isn’t there, send it again."]]) {
    const g = gelen({ dil });
    g.gonder(); await g.yanit(AG); await g.yanit(okundu([]));
    assert.equal(g.R.cevapHata.textContent, m); assert.equal(g.R.cevapG.value, "Yarın 10'da arıyorum");
    assert.equal(g.st.mesgul, 0); assert.equal(g.st.odak, 1); assert.equal(g.post(), 1);
  }
});

test("A5) okuma da başarısız: 'gitmiş olabilir' uyarısı, metin durur (TR + EN)", async () => {
  for (const [dil, m] of [["tr", "Cevabın gitmiş olabilir. Yeniden göndermeden önce konuşmayı kontrol et."],
    ["en", "Your reply may have been sent. Check the conversation before sending it again."]]) {
    const g = gelen({ dil });
    g.gonder(); await g.yanit(AG); await g.yanit(AG);
    assert.equal(g.R.cevapHata.textContent, m); assert.equal(g.R.cevapG.value, "Yarın 10'da arıyorum");
    assert.equal(g.st.mesgul, 0); assert.equal(g.post(), 1); assert.deepEqual(g.st.genel, []);
  }
});

test("A6) belirsiz kalan cevap yeniden gönderilirse önce konuşma okunur: geç yazılan mesaj ikinci kez gitmez, yoksa gönderilir", async () => {
  const g = gelen();
  g.gonder(); await g.yanit(AG); await g.yanit(okundu([]));
  /* yoklama bu arada geç mesajı getirmiş olabilir: başlangıç anı ilk denemenindir */
  g.S.gelen.detay = okundu([YENI("Yarın 10'da arıyorum")]);
  g.gonder(); await dur();
  assert.equal(g.post(), 1); assert.equal(g.get(), 2);
  await g.yanit(okundu([YENI("Yarın 10'da arıyorum")]));
  assert.equal(g.post(), 1); assert.equal(g.R.cevapG.value, "");
  const y = gelen();
  y.gonder(); await y.yanit(AG); await y.yanit(okundu([]));
  y.gonder(); await y.yanit(okundu([])); assert.equal(y.post(), 2);
  await y.yanit({ ok: true, _s: 200, mesaj: YENI("Yarın 10'da arıyorum"), konusma: { id: 7 } });
  assert.equal(y.R.cevapG.value, "");
  /* okuma yine olmuyorsa körlemesine ikinci POST yok */
  const z = gelen();
  z.gonder(); await z.yanit(AG); await z.yanit(AG); z.gonder(); await z.yanit(AG);
  assert.equal(z.post(), 1); assert.match(z.R.cevapHata.textContent, /gitmiş olabilir/);
  /* metin değiştiyse yeni cevaptır: doğrudan gider */
  const w = gelen();
  w.gonder(); await w.yanit(AG); await w.yanit(okundu([])); w.R.cevapG.value = w.S.gelen.taslak[7] = "Başka cevap"; w.gonder();
  assert.equal(w.post(), 2); assert.equal(w.get(), 1);
});

/* cevap kutusunun gerçek input dinleyicisi ve konusmaAc (yoklama) kaynaktan alınır */
const dinleyici = JS.match(/R\.cevapG\.addEventListener\('input',(function\(\)\{[^\n]*\})\);/)[1];
const acBlok = (() => { const a = JS.indexOf("\n  function konusmaAc("), b = JS.indexOf("\n  function sekmeRozetYenile("); assert.ok(a > 0 && b > a); return JS.slice(a, b); })();
const yaz = (g, v) => { g.R.cevapG.value = v; g.R.cevapG.dispatchEvent({ type: "input" }); };

test("A6b) belirsiz kaldıktan sonra bir harf yazıp silmek korumayı düşürmez: ikinci POST gitmez", async () => {
  const g = gelen();
  g.gonder(); await g.yanit(AG); await g.yanit(AG);
  yaz(g, "Yarın 10'da arıyorumx"); assert.equal(g.R.cevapHata.textContent, ""); yaz(g, "Yarın 10'da arıyorum");
  g.gonder(); await g.yanit(okundu([YENI("Yarın 10'da arıyorum")]));
  assert.equal(g.post(), 1); assert.equal(g.R.cevapG.value, "");
  /* gönderildiği anlaşıldıktan sonra bilerek yazılan aynı metin yeni cevaptır */
  yaz(g, "Yarın 10'da arıyorum"); g.gonder(); assert.equal(g.post(), 2);
});

test("A6c) belirsiz uyarısı canlı bölgeden de duyurulur; metin geçersiz sayılmaz", async () => {
  for (const son of [AG, okundu([])]) {
    const g = gelen();
    g.gonder(); await g.yanit(AG); await g.yanit(son);
    assert.deepEqual(g.st.duyuru, [g.R.cevapHata.textContent]); assert.ok(g.st.duyuru[0]); assert.equal(g.st.gecersiz, false);
  }
  const b = gelen({ metin: "  " }); b.gonder(); assert.equal(b.st.gecersiz, true);
});

test("A6d) yoklama belirsiz mesajı getirince metin ve uyarı kalkar; farklı taslak, süren gönderim ve başka mesaj etkilenmez", async () => {
  const kur = async () => { const g = gelen(); g.gonder(); await g.yanit(AG); await g.yanit(AG); g.st.duyuru.length = 0; g.st.odak = 0; return g; };
  const g = await kur();
  g.yokla(); await g.yanit(okundu([]));
  assert.equal(g.R.cevapG.value, "Yarın 10'da arıyorum"); assert.match(g.R.cevapHata.textContent, /gitmiş olabilir/);
  g.yokla(); await g.yanit(okundu([YENI("Yarın 10'da arıyorum")]));
  assert.equal(g.R.cevapG.value, ""); assert.equal(g.R.cevapHata.textContent, ""); assert.equal(g.S.gelen.taslak[7], undefined);
  assert.deepEqual(g.S.gelen.belirsiz, {}); assert.deepEqual(g.st.duyuru, ["Cevabın gönderildi."]); assert.equal(g.st.odak, 0); assert.equal(g.post(), 1);
  const y = await kur(); yaz(y, "Bir de şunu sorayım"); y.yokla(); await y.yanit(okundu([YENI("Yarın 10'da arıyorum")]));
  assert.equal(y.R.cevapG.value, "Bir de şunu sorayım"); assert.equal(y.S.gelen.taslak[7], "Bir de şunu sorayım"); assert.deepEqual(y.S.gelen.belirsiz, {});
  const h = await kur(); h.yokla(); await h.yanit(okundu([YENI("Yarın 10'da arıyorum", { hata: "pencere" })]));
  assert.deepEqual(h.st.bildirim, [["hata", "Cevap kaydedildi ama iletilemedi: 24 saat penceresi kapalıydı"]]); assert.deepEqual(h.st.duyuru, []);
  const s = await kur(); s.S.gelen.gonderiyor[7] = true; s.yokla(); await s.yanit(okundu([YENI("Yarın 10'da arıyorum")]));
  assert.equal(s.R.cevapG.value, "Yarın 10'da arıyorum", "gönderim sürerken sonucu gönderim yazar");
});

test("A7) önceden gönderilmiş aynı metinli mesaj, ziyaretçi ve bot mesajı eşleşmez", async () => {
  const g = gelen({ metin: "Tamamdır" });
  g.gonder(); await g.yanit(AG);
  await g.yanit(okundu([{ id: 13, rol: "kullanici", metin: "Tamamdır" }, { id: 14, rol: "bot", metin: "Tamamdır" }]));
  assert.equal(g.R.cevapG.value, "Tamamdır"); assert.match(g.R.cevapHata.textContent, /henüz göremiyoruz/);
});

test("A8) sunucunun metin temizliği karşılaştırmada hesaba katılır", async () => {
  const ham = " \u0007Merhaba\u0000 dünya\n\nikinci satır\u000b ";
  const g = gelen({ metin: ham });
  g.gonder(); await g.yanit(AG); await g.yanit(okundu([YENI(temiz(ham).trim())]));
  assert.equal(g.R.cevapG.value, "");
});

test("A9) sunucunun açık reddi konuşmayı okutmaz, bugünkü yol aynı", async () => {
  for (const r of [{ error: "hiz", _s: 429 }, { error: "invalid", alan: "metin", _s: 400 }, { error: "kanal_kapali", _s: 409 }, { error: "internal", _s: 500 }, { error: "ig_token", _s: 502 }, { _s: 401, error: "unauthorized" }]) {
    const g = gelen();
    g.gonder(); await g.yanit(r);
    assert.equal(g.get(), 0, r.error); assert.equal(g.R.cevapG.value, "Yarın 10'da arıyorum");
    if (r.error === "hiz") assert.equal(g.R.cevapHata.textContent, "Biraz yavaşla");
  }
});

test("A10) başka konuşmaya ya da bota geçilmişse sonuç oraya yazılmaz; doğru konuşma okunur, yalnız bildirim çıkar", async () => {
  for (const degis of [(g) => { g.S.gelen.secili = 8; g.S.gelen.detay = { konusma: { id: 8 }, mesajlar: [] }; g.R.cevapKid = 8; }, (g) => { g.st.bot = 2; g.S.gelen.secili = null; g.S.gelen.detay = null; }]) {
    for (const [son, bildirim, taslak] of [[okundu([YENI("Yarın 10'da arıyorum")]), /^Cevabın gönderildi\.$/, undefined], [okundu([]), /henüz göremiyoruz/, "Yarın 10'da arıyorum"], [AG, /gitmiş olabilir/, "Yarın 10'da arıyorum"]]) {
      const g = gelen();
      g.gonder(); degis(g); g.R.cevapG = { value: "öteki kutu", isConnected: true, focus() { assert.fail("odak çalındı"); } };
      await g.yanit(AG);
      assert.equal(g.st.istek[1][1], "/gen/bot/1/konusma/7");
      await g.yanit(son);
      assert.equal(g.R.cevapG.value, "öteki kutu"); assert.equal(g.R.cevapHata.textContent, "");
      assert.equal(g.st.bildirim.length, 1); assert.match(g.st.bildirim[0][1], bildirim);
      assert.equal(g.S.gelen.taslak[7], taslak); assert.deepEqual(g.st.ac, []);
    }
  }
});

test("A11) normal akış aynı: başarıda tek POST, konuşma yalnız sonradan sessizce yenilenir", async () => {
  const g = gelen();
  g.gonder(); await g.yanit({ ok: true, _s: 200, mesaj: YENI("Yarın 10'da arıyorum"), konusma: { id: 7, devir: true } });
  assert.equal(g.st.istek.length, 1); assert.equal(g.R.cevapG.value, ""); assert.deepEqual(g.st.ac, [7]);
});

/* ================= B) hesap-ayar.js epostaKur ================= */
function ayar({ yanitlar, u = {}, dil = "tr" }) {
  const el = (id) => ({ id, value: "", textContent: "", attrs: {}, ev: {}, isConnected: true, open: false, tabIndex: 0,
    addEventListener(t, f) { (this.ev[t] = this.ev[t] || []).push(f); }, fire(t) { (this.ev[t] || []).forEach((f) => f.call(this, { preventDefault() {}, detail: {} })); },
    setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k] ?? null; }, removeAttribute(k) { delete this.attrs[k]; },
    querySelectorAll: () => [], appendChild() {}, contains: () => false, focus() { st.odak = id; }, close() { this.open = false; } });
  const st = { istek: [], bildir: [], genel: [], not: [], hata: {}, yenile: 0, odak: null };
  const by = Object.fromEntries(["f-eposta", "eposta-degis-ac", "e-yeni", "e-sifre", "dlg-eposta", "ay-ai-etiket", "ay-ai-durum"].map((i) => [i, el(i)]));
  const gonder = el("gonder"), U = { id: 5, email: "a@b.co", profile: { ai_etiket: "ac", bio: "eski" }, ...u };
  const C = { $: (s, k) => (k ? gonder : s[0] === "#" ? by[s.slice(1)] || null : null), $$: () => [], el, t: (s) => s, dil, ORNEK: false, perf() {},
    hataYaz: (a, m) => { st.hata[a.id] = m; }, epostaBak: () => true, ilkHata: () => !Object.values(st.hata).some(Boolean),
    bildir: (...a) => st.bildir.push(a), bosMu: (b) => b.attrs["aria-busy"] === "true", mesgul: (b) => { b.attrs["aria-busy"] = "true"; return () => { delete b.attrs["aria-busy"]; }; },
    zaman: setTimeout, notBirak: (...a) => st.not.push(a), gitYol() {}, yol: (x) => x, tokenSil() { assert.fail("oturum silinmez"); }, dlgAc: (x) => { x.open = true; }, yerelTemizle() { assert.fail("yerel kayıt silinmez"); }, depo() {},
    istek: (p, m, g, s) => { st.istek.push([m, p, g && JSON.parse(JSON.stringify(g)), s]); return Promise.resolve(yanitlar.shift()); },
    genelHata: (j) => st.genel.push(j), koru: (k, f) => f(), kullanici: () => U, indirKur() {}, en() {} };
  const ctx = { window: {}, document: { activeElement: null, createTextNode: (x) => x }, Intl, Date, location: { search: "", pathname: "/", hash: "", reload() { st.yenile++; } }, history: { replaceState() {} } };
  vm.runInNewContext(JA, ctx); ctx.window.ckModul["hesap-ayar"].kur(C);
  const ac = () => by["eposta-degis-ac"].fire("click");
  ac(); by["e-yeni"].value = "yeni@b.co"; by["e-sifre"].value = "gizli-sifre";
  return { st, U, by, ac, mesgul: () => gonder.attrs["aria-busy"] === "true", gonder: async () => { by["f-eposta"].fire("submit"); await dur(); }, posts: () => st.istek.filter((x) => x[0] === "POST") };
}
const TAZE = { ai_etiket: "kapali", bio: "yeni", niches: ["b2b"] };

test("B1) bayat sekme: kayıttan önce taze profil okunur ve o gönderilir; sekmedeki AI etiketi de güncellenir", async () => {
  const a = ayar({ yanitlar: [{ _s: 200, user: { id: 5, email: "a@b.co", profile: TAZE } }, { _s: 200, user: { id: 5, email_verified: true, pending_email: "yeni@b.co" } }] });
  await a.gonder();
  assert.deepEqual(a.st.istek.map((x) => [x[0], x[1]]), [["GET", "/auth/me"], ["POST", "/app/profile"]]);
  assert.deepEqual(a.posts()[0][2], { email: "yeni@b.co", password: "gizli-sifre", lang: "tr", profile: TAZE });
  assert.deepEqual(a.U.profile, TAZE); assert.equal(a.U.pending_email, "yeni@b.co");
  assert.equal(a.by["ay-ai-durum"].textContent, "AI ile ürettiğin paylaşımlara etiket eklenmez.");
  assert.equal(a.by["dlg-eposta"].open, false); assert.equal(a.st.bildir[0][1], "ok");
});

test("B2) taze okuma başarısız: POST yok, var olan hata yolu; pencere yeniden açılınca girilenler durur, sonra temizlenir", async () => {
  for (const r of [{ error: "network", _s: 0 }, { _s: 500 }, { _s: 200 }]) {
    const a = ayar({ yanitlar: [r] });
    await a.gonder();
    assert.equal(a.posts().length, 0); assert.equal(a.st.genel.length, 1); assert.deepEqual(a.U.profile, { ai_etiket: "ac", bio: "eski" });
    assert.equal(a.by["dlg-eposta"].open, false, "bildirim diyaloğun arkasında kalmaz");
    a.ac(); assert.equal(a.by["e-yeni"].value, "yeni@b.co"); assert.equal(a.by["e-sifre"].value, "gizli-sifre");
    a.ac(); assert.equal(a.by["e-yeni"].value, ""); assert.equal(a.by["e-sifre"].value, "");
  }
});

test("B3) oturum başka hesaba geçmiş: hiçbir şey yazılmaz, oturum ve yerel kayıt silinmez, sayfa doğru hesapla yenilenir", async () => {
  const a = ayar({ yanitlar: [{ _s: 200, user: { id: 9, email: "c@d.co", profile: { ai_etiket: "kapali" } } }] });
  await a.gonder();
  assert.equal(a.posts().length, 0); assert.deepEqual(a.U.profile, { ai_etiket: "ac", bio: "eski" });
  assert.deepEqual(a.st.not, [["Bu tarayıcıda başka bir hesaba geçildi. E-posta adresin değişmedi.", "uyari"]]); assert.equal(a.st.yenile, 1);
  a.ac(); assert.equal(a.by["e-sifre"].value, "");
  /* bildirim yenilenen sayfada modülden önce okunur: EN karşılığı ana sözlükte */
  assert.ok(oku("assets/smc-hesap.js").includes('"Bu tarayıcıda başka bir hesaba geçildi. E-posta adresin değişmedi.":"This browser switched to another account. Your email address didn’t change."'));
});

test("B4) sunucunun alan hataları aynı: yanlış şifrede pencere ve yeni adres durur", async () => {
  const a = ayar({ yanitlar: [{ _s: 200, user: { id: 5, profile: TAZE } }, { _s: 401, error: "invalid" }] });
  await a.gonder();
  assert.equal(a.st.hata["e-sifre"], "Şifre hatalı."); assert.equal(a.st.odak, "e-sifre");
  assert.equal(a.by["dlg-eposta"].open, true); assert.equal(a.by["e-yeni"].value, "yeni@b.co");
});

test("B5) okuma sürerken pencere kapatılırsa (Vazgeç/Esc) kayıt gitmez; yeniden açılan pencere eski denemeyi sürdürmez", async () => {
  for (const [yanit, yeniden] of [[{ _s: 200, user: { id: 5, profile: TAZE } }, false], [{ _s: 200, user: { id: 5, profile: TAZE } }, true], [{ error: "network", _s: 0 }, false]]) {
    let coz; const a = ayar({ yanitlar: [new Promise((c) => { coz = c; })] });
    await a.gonder(); assert.equal(a.st.istek.length, 1);
    a.by["dlg-eposta"].close(); if (yeniden) a.ac();
    coz(yanit); await dur();
    assert.equal(a.posts().length, 0); assert.deepEqual(a.st.genel, []); assert.deepEqual(a.st.not, []);
    assert.equal(a.by["dlg-eposta"].open, yeniden); assert.equal(a.mesgul(), false);
  }
});
