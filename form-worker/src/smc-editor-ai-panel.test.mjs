// node --test src/smc-editor-ai-panel.test.mjs — Editör E3/E4 ARAYÜZ MODÜLÜ (assets/editor-ai-panel.js, window.smcEditorAIPanel;
// henüz editor.js'e bağlı değil, bağlama E2 merge sonrası ayrı PR). Çekirdekler gerçek: editor-ai.js + editor-sinyal.js (#940).
// Sahte DOM (smc-kutuphane-k4-istemci.test.mjs kalıbı, ek bağımlılık yok), sahte istek (ağ yok):
// pencere aç/kapat + Esc + odak tuzağı, kurgu akışı (başarı → projeYaz + rozet; 402 → kredi iletisi; iptal → projeYaz yok),
// revize gövdesinde kilitli öğeler, hepsi kilitliyken pasif düğme, kilit rozeti, kaydetOncesi elle kilitleme, geri al / yinele +
// kısayol (metin alanında yok) + 50 sınırı, sürüm geçmişi + satır içi onay + 409, geri bildirim tek sefer + 500 sınırı,
// çift tıklamada tek istek, istek'e signal geçmesi, kaynakta innerHTML yok, dalda yalnız 3 yeni dosya.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const kok = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const yukle = createRequire(import.meta.url);
const AI = yukle(fileURLToPath(new URL("assets/editor-ai.js", kok)));
const Sg = yukle(fileURLToPath(new URL("assets/editor-sinyal.js", kok)));
const PANEL = yukle(fileURLToPath(new URL("assets/editor-ai-panel.js", kok)));
const PANEL_JS = readFileSync(new URL("assets/editor-ai-panel.js", kok), "utf8");
const PANEL_CSS = readFileSync(new URL("assets/editor-ai-panel.css", kok), "utf8");
const DEPO = fileURLToPath(new URL("../../", import.meta.url));

const kopya = (v) => JSON.parse(JSON.stringify(v));
const bekle = async (n = 3) => { for (let i = 0; i < n; i++) await new Promise((r) => setTimeout(r, 0)); };

/* ---------- sahte DOM ---------- */
class E {
  constructor(tag, doc) { this.tagName = String(tag).toUpperCase(); this.children = []; this.attrs = {}; this.className = ""; this._t = ""; this.hidden = false; this.parentNode = null; this.id = ""; this._l = {}; this._v = undefined; this.disabled = false; this.checked = false; this.type = ""; this.maxLength = -1; this.isContentEditable = false; this.open = false; this._doc = doc }
  get ownerDocument() { return this._doc }
  // tarayıcıdaki gibi: value özniteliği varsayılan değerdir; select ilk option'un değerini verir
  get value() {
    if (this._v !== undefined) return this._v;
    if (this.tagName === "SELECT") { const op = this.children.find((c) => c.tagName === "OPTION"); return op ? (op.getAttribute("value") ?? op.textContent) : "" }
    return this.attrs.value ?? "";
  }
  set value(v) { this._v = String(v) }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join("") }
  set textContent(v) { this._t = String(v); this.children = [] }
  appendChild(c) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); c.parentNode = this; this.children.push(c); return c }
  removeChild(c) { const i = this.children.indexOf(c); if (i < 0) throw new Error("NotFoundError"); this.children.splice(i, 1); c.parentNode = null; return c }
  remove() { if (this.parentNode) this.parentNode.removeChild(this) }
  get firstChild() { return this.children[0] || null }
  get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n === (this._doc && this._doc.body) }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "id") this.id = String(v) }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null }
  removeAttribute(k) { delete this.attrs[k] }
  addEventListener(t, f) { (this._l[t] = this._l[t] || []).push(f) }
  removeEventListener(t, f) { const l = this._l[t] || []; const i = l.indexOf(f); if (i >= 0) l.splice(i, 1) }
  dispatchEvent(e) { (this._l[e.type] || []).slice().forEach((f) => f.call(this, e)); if (e.bubbles && this.parentNode) this.parentNode.dispatchEvent(e); return true }
  click() { if (this.disabled) return; this.dispatchEvent({ type: "click", stopPropagation() {} }) }
  focus() { if (this._doc) this._doc.activeElement = this }
  showModal() { if (this.open) throw new Error("InvalidStateError"); this.open = true }
  close() { this.open = false }
  tum(sinif) { const o = []; const gez = (n) => n.children.forEach((c) => { if (c.className && c.className.split(/\s+/).includes(sinif)) o.push(c); gez(c) }); gez(this); return o }
}
function belge() {
  const d = { _l: {} };
  d.createElement = (t) => new E(t, d);
  d.createElementNS = (ns, t) => new E(t, d);
  d.createTextNode = (s) => { const e = new E("#text", d); e._t = String(s); return e };
  d.body = new E("body", d);
  d.activeElement = d.body;
  d.addEventListener = (t, f) => { (d._l[t] = d._l[t] || []).push(f) };
  d.removeEventListener = (t, f) => { const l = d._l[t] || []; const i = l.indexOf(f); if (i >= 0) l.splice(i, 1) };
  d.tus = (ev) => { ev.pd = false; ev.preventDefault = () => { ev.pd = true }; (d._l.keydown || []).slice().forEach((f) => f(ev)); return ev };
  return d;
}

/* ---------- örnek proje + sahte istek ---------- */
// Yalnız kullanıcı klibi (ai yok → kilitli sayılır)
const PROJE_KULLANICI = () => ({ id: 7, surum: 3, json: { surum: 1, oran: "9:16", klipler: [{ kaynak: "varlik:1", tur: "gorsel", bas: 0, bit: 3 }], metinler: [] } });
// AI kurgusu: k1 kilitsiz, k2 kilitli, m1 kilitsiz metin, m2 kilitli metin
const PROJE_AI = () => ({ id: 7, surum: 4, json: { surum: 1, oran: "9:16",
  klipler: [
    { kaynak: "varlik:1", tur: "gorsel", bas: 0, bit: 3, ai: { id: "k1" } },
    { kaynak: "varlik:2", tur: "gorsel", bas: 0, bit: 2, ai: { id: "k2", kilit: true } },
  ],
  metinler: [
    { metin: "Merhaba", konum: "alt", bas: 0, sure: 1, ai: { id: "m1" } },
    { metin: "Kilitli yazı", konum: "ust", bas: 2, sure: 1, ai: { id: "m2", kilit: true } },
  ] } });
const KURGU_OK = () => ({ ok: true, kurgu: { klipler: [{ kaynak: "varlik:1", araliklar: [[0, 3]] }], metinler: [{ t_bas: 0, t_bit: 2, metin: "Yeni ürün" }] }, kredi: { dusen: 10, bakiye: 5 }, uyari: ["kilit_sure_disi", "bilinmeyen_kod"], _s: 200 });

function kurulum({ dil = "tr", proje, istek, projeYaz, kayitli = 3, duyur, sonucGoster } = {}) {
  const d = belge();
  const kap = new E("div", d); d.body.appendChild(kap);
  const st = { proje: proje || PROJE_KULLANICI(), yazilan: [], istekler: [], kredi: [] };
  const o = {
    dil, ai: AI, sinyal: Sg,
    istek: (yol, yontem, govde, sec) => { st.istekler.push({ yol, yontem, govde: govde === undefined ? undefined : kopya(govde), sec }); return istek ? istek(yol, yontem, govde, sec) : Promise.resolve({ error: "not_found", _s: 404 }) },
    projeAl: () => st.proje,
    projeYaz: (yeni, s) => { st.yazilan.push({ yeni: kopya(yeni), neden: s && s.neden }); st.proje = Object.assign({}, st.proje, { json: yeni }); return projeYaz ? projeYaz(yeni, s) : undefined },
    kayitliSurumAl: () => kayitli,
    klipBilgileri: () => st.proje.json.klipler.map((k) => ({ kaynak: k.kaynak, tur: k.tur })),
    yenile: () => Promise.resolve(null),
    krediYenile: (k) => { st.kredi.push(k) },
  };
  if (duyur) o.duyur = duyur;
  if (sonucGoster) o.sonucGoster = sonucGoster;
  const p = PANEL.kur(kap, o);
  const q = (c) => kap.tum(c)[0];
  return { d, kap, p, q, st };
}
// signal iptal edilene kadar asılı kalan istek (AbortSignal'e uyar)
function asili() {
  const k = { sec: null };
  k.f = (yol, yontem, govde, sec) => { k.sec = sec; return new Promise((ok, red) => { sec.signal.addEventListener("abort", () => red(new Error("AbortError"))) }) };
  return k;
}

/* ---------- saf yardımcılar ---------- */
test("panel: dışa açılan API, TR/EN anahtar eşitliği, kur eksik bağımlılıkta null", () => {
  for (const k of ["M", "metin", "kur", "gorselMi", "kilitsizSay", "metinAlaniMi", "kisayol", "cakismaMi", "tarihMetin"]) assert.ok(k in PANEL, k);
  assert.deepEqual(Object.keys(PANEL.M.tr).sort(), Object.keys(PANEL.M.en).sort());
  assert.equal(PANEL.metin("en", "kurgula"), "Edit with AI");
  assert.equal(PANEL.metin("tr", "kredi", { n: 10 }), "Bu işlem 10 kredi kullanır.");
  assert.equal(PANEL.kur(null, { ai: AI, sinyal: Sg }), null);
  assert.equal(PANEL.kur(new E("div", belge()), {}), null); // window yok, ai/sinyal verilmedi
  assert.equal(PANEL.kilitsizSay(PROJE_AI().json, AI.kilitliMi), 2);
  assert.equal(PANEL.kilitsizSay(PROJE_KULLANICI().json, AI.kilitliMi), 0);
  assert.equal(PANEL.cakismaMi({ _s: 409 }), true);
  assert.equal(PANEL.cakismaMi({ durum: "cakisma" }), true);
  assert.equal(PANEL.cakismaMi({ _s: 200 }), false);
  assert.equal(PANEL.tarihMetin("bozuk", "tr"), "bozuk");
  assert.notEqual(PANEL.tarihMetin("2026-12-20 10:00:00", "tr"), "2026-12-20 10:00:00");
});

test("panel: kısayol çözümü — Cmd/Ctrl+Z geri, Shift ile yinele, Ctrl+Y yinele, Alt ve düz Z yok; metin alanı tanıma", () => {
  assert.equal(PANEL.kisayol({ key: "z", metaKey: true }), "geri");
  assert.equal(PANEL.kisayol({ key: "z", ctrlKey: true }), "geri");
  assert.equal(PANEL.kisayol({ key: "Z", metaKey: true, shiftKey: true }), "yinele");
  assert.equal(PANEL.kisayol({ key: "y", ctrlKey: true }), "yinele");
  assert.equal(PANEL.kisayol({ key: "z" }), null);
  assert.equal(PANEL.kisayol({ key: "z", ctrlKey: true, altKey: true }), null);
  assert.equal(PANEL.kisayol({ key: "a", ctrlKey: true }), null);
  for (const t of ["INPUT", "TEXTAREA", "SELECT"]) assert.equal(PANEL.metinAlaniMi({ tagName: t }), true, t);
  assert.equal(PANEL.metinAlaniMi({ tagName: "DIV", isContentEditable: true }), true);
  assert.equal(PANEL.metinAlaniMi({ tagName: "BUTTON" }), false);
  assert.equal(PANEL.metinAlaniMi(null), false);
});

/* ---------- pencere ---------- */
test("pencere: aç → modal + odak not alanında; Tab/Shift+Tab tuzakta döner; Esc kapatır, odak tetikleyiciye döner; EN metinler", () => {
  const { d, p, q } = kurulum();
  const dlg = q("eap-dlg"), amac = q("eap-amac"), vazgec = q("eap-vazgec"), kurgula = q("eap-kurgula");
  assert.equal(dlg.tagName, "DIALOG");
  assert.equal(dlg.open, false);
  assert.ok(dlg.getAttribute("aria-labelledby"));
  kurgula.click();
  assert.equal(dlg.open, true);
  assert.equal(d.activeElement, amac);
  assert.equal(amac.maxLength, AI.SABIT.SINIR.amac);
  assert.equal(q("eap-kredi").textContent.length > 0, true);
  assert.ok(dlg.textContent.includes("Bu işlem 10 kredi kullanır."));
  // hedef süre 15/30/60, 30 seçili; platform genel
  const radyo = dlg.tum("eap-radyo");
  assert.deepEqual(radyo.map((r) => r.value), ["15", "30", "60"]);
  assert.deepEqual(radyo.map((r) => r.checked), [false, true, false]);
  assert.equal(q("eap-platform").value, "genel");
  // odak tuzağı: son öğeden Tab → ilk; ilk öğeden Shift+Tab → son
  vazgec.focus();
  const t1 = { type: "keydown", key: "Tab", preventDefault() { t1.pd = true } };
  dlg.dispatchEvent(t1);
  assert.equal(t1.pd, true); assert.equal(d.activeElement, amac);
  const t2 = { type: "keydown", key: "Tab", shiftKey: true, preventDefault() { t2.pd = true } };
  dlg.dispatchEvent(t2);
  assert.equal(d.activeElement, vazgec);
  // Esc
  const esc = { type: "keydown", key: "Escape", preventDefault() { esc.pd = true } };
  dlg.dispatchEvent(esc);
  assert.equal(esc.pd, true);
  assert.equal(dlg.open, false);
  assert.equal(d.activeElement, kurgula);
  // tarayıcının cancel olayı da aynı yoldan kapatır; Vazgeç düğmesi de
  p.ac(); assert.equal(dlg.open, true);
  const c = { type: "cancel", preventDefault() { c.pd = true } };
  dlg.dispatchEvent(c); assert.equal(c.pd, true); assert.equal(dlg.open, false);
  p.ac(); vazgec.click(); assert.equal(dlg.open, false);
  p.ac(); p.kapat(); assert.equal(dlg.open, false);
  const en = kurulum({ dil: "en" });
  assert.equal(en.q("eap-kurgula").textContent, "Create a new edit"); // UX adım 4: pencere AI bölümündeki bu düğmeden açılır
  assert.equal(en.q("eap-ai-git").textContent, "Edit with AI");
  assert.equal(en.q("eap-duzelt").textContent, "Revise");
  assert.ok(en.q("eap-dlg").textContent.includes("This uses 10 credits."));
});

/* ---------- E3 kurgu akışı ---------- */
test("kurgu: başarı → signal'li tek POST, projeYaz(ai_kurgu), AI rozeti, uyarılar TR, kredi yenileme, pencere kapanır, geri al etkin", async () => {
  const duyulan = [];
  const { p, q, st, d } = kurulum({ istek: () => Promise.resolve(KURGU_OK()), duyur: (m) => duyulan.push(m) });
  p.durum().geri === false || assert.fail("başta geri al pasif olmalı"); // UX adım 1 (E1): panel düğmesi kalktı, durum() API
  p.ac();
  q("eap-amac").value = "Yeni ürün tanıtımı";
  q("eap-ton").value = "samimi";
  q("eap-platform").value = "tiktok";
  q("eap-dlg").tum("eap-radyo").forEach((r) => { r.checked = r.value === "15" });
  q("eap-baslat").click();
  assert.equal(q("eap-baslat").getAttribute("aria-busy"), "true");
  assert.equal(q("eap-durdur").hidden, false);
  assert.equal(q("eap-ilerleme").hidden, false);
  await bekle();
  assert.equal(st.istekler.length, 1);
  const r = st.istekler[0];
  assert.equal(r.yol, "/app/editor/7/ai");
  assert.equal(r.yontem, "POST");
  assert.equal(r.govde.kip, "kurgu");
  assert.equal(r.govde.surum, 3);
  assert.deepEqual(r.govde.not, { hedef_sn: 15, platform: "tiktok", amac: "Yeni ürün tanıtımı", ton: "Samimi" });
  assert.equal(r.govde.klipler[0].kaynak, "varlik:1");
  // #940 BAĞLAMA KONTROL MADDESİ: istek'in 4. argümanı {signal: AbortSignal}
  assert.ok(r.sec && r.sec.signal instanceof AbortSignal);
  assert.equal(r.sec.signal.aborted, false);
  assert.equal(st.yazilan.length, 1);
  assert.equal(st.yazilan[0].neden, "ai_kurgu");
  const yeni = st.yazilan[0].yeni;
  assert.ok(yeni.klipler.every((k) => k.ai && typeof k.ai.id === "string"));
  assert.equal(yeni.metinler[0].metin, "Yeni ürün");
  assert.equal(q("eap-dlg").open, false);
  assert.equal(q("eap-baslat").getAttribute("aria-busy"), null);
  assert.deepEqual(st.kredi, [{ dusen: 10, bakiye: 5 }]);
  // uyarı: bilinen kod metne çevrilir, bilinmeyen kod "genel" metni olarak listelenmez
  const li = q("eap-uyarilar").children.map((x) => x.textContent);
  assert.deepEqual(li, [AI.uyariMetin("kilit_sure_disi", "tr")]);
  assert.equal(q("eap-uyari").hidden, false);
  assert.ok(duyulan.some((m) => m.startsWith(PANEL.metin("tr", "kurgu_tamam") + " ")), "UX adım 4: tamam iletisi + özet tek duyuru");
  // rozet: AI klibi kilitsiz → aria-pressed=false, TR etiket; geri al etkin
  const b = p.rozet(yeni.klipler[0], "klip", 0);
  assert.equal(b.tagName, "BUTTON");
  assert.equal(b.getAttribute("aria-pressed"), "false");
  assert.equal(b.getAttribute("aria-label"), PANEL.metin("tr", "rozet_kilitle"));
  assert.ok(b.textContent.includes("AI"));
  assert.equal(p.durum().geri, true);
  assert.equal(q("eap-gb").hidden, false); // geri bildirim açıldı
  // geri al → AI öncesi proje
  d.body.focus();
  assert.equal(p.geriAl(), true);
  assert.equal(st.yazilan.at(-1).neden, "geri");
  assert.deepEqual(st.yazilan.at(-1).yeni, PROJE_KULLANICI().json);
  assert.equal(p.yinele(), true);
  assert.deepEqual(st.yazilan.at(-1).yeni, yeni);
});

test("kurgu: 402 kredi yetersiz → kredi iletisi (TR), projeYaz yok, krediYenile(null); çıplak 402 de kredi iletisi", async () => {
  const a = kurulum({ istek: () => Promise.resolve({ ok: false, error: "kredi", gerekli: 10, bakiye: 2, _s: 402 }) });
  a.p.ac(); a.q("eap-baslat").click(); await bekle();
  assert.equal(a.st.yazilan.length, 0);
  assert.equal(a.q("eap-dlg").open, true);
  const h = a.q("eap-dlg").tum("eap-hata")[0];
  assert.equal(h.hidden, false);
  assert.equal(h.textContent, AI.hataMetin({ error: "kredi", gerekli: 10, bakiye: 2 }, "tr"));
  assert.match(h.textContent, /Kredin yetmiyor/);
  assert.deepEqual(a.st.kredi, [null]);
  assert.equal(a.q("eap-baslat").disabled, false); // meşgul durumu kalktı
  const b = kurulum({ dil: "en", istek: () => Promise.resolve({ _s: 402 }) });
  b.p.ac(); b.q("eap-baslat").click(); await bekle();
  assert.equal(b.q("eap-dlg").tum("eap-hata")[0].textContent, AI.hataMetin({ error: "kredi" }, "en"));
  assert.equal(b.st.yazilan.length, 0);
});

test("kurgu: İptal → signal aborted, projeYaz yok, 'İstek durduruldu'; pencere kapanınca da uçuştaki istek iptal", async () => {
  const k = asili();
  const a = kurulum({ istek: k.f });
  a.p.ac(); a.q("eap-baslat").click(); await bekle();
  assert.ok(k.sec && k.sec.signal instanceof AbortSignal);
  assert.equal(a.q("eap-durdur").hidden, false);
  a.q("eap-durdur").click();
  assert.equal(k.sec.signal.aborted, true);
  await bekle();
  assert.equal(a.st.yazilan.length, 0);
  assert.equal(a.q("eap-durum").textContent, AI.hataMetin({ error: "iptal" }, "tr"));
  assert.equal(a.q("eap-baslat").disabled, false);
  assert.deepEqual(a.st.kredi, [null]); // istek gitmişti: bakiye yeniden okunur
  // pencere kapanışı (Esc) uçuştaki isteği durdurur
  const k2 = asili();
  const b = kurulum({ istek: k2.f });
  b.p.ac(); b.q("eap-baslat").click(); await bekle();
  b.q("eap-dlg").dispatchEvent({ type: "keydown", key: "Escape", preventDefault() {} });
  assert.equal(k2.sec.signal.aborted, true);
  await bekle();
  assert.equal(b.st.yazilan.length, 0);
  // yokEt de iptal eder ve DOM'u kaldırır, belge dinleyicisini söker
  const k3 = asili();
  const c = kurulum({ istek: k3.f });
  c.p.ac(); c.q("eap-baslat").click(); await bekle();
  const dinleyici = c.d._l.keydown.length;
  c.p.yokEt();
  assert.equal(k3.sec.signal.aborted, true);
  assert.equal(c.kap.children.length, 0);
  assert.equal(c.d._l.keydown.length, dinleyici - 1);
  await bekle();
  assert.equal(c.st.yazilan.length, 0);
});

test("kurgu: çift tıklamada tek istek, düğme meşgul; istek sürerken proje değişirse yanıt uygulanmaz", async () => {
  let coz;
  const a = kurulum({ istek: () => new Promise((r) => { coz = r }) });
  a.p.ac();
  const b = a.q("eap-baslat");
  b.click(); b.dispatchEvent({ type: "click" }); // ikinci tıklama disabled'ı atlasa bile
  await bekle();
  b.dispatchEvent({ type: "click" });
  a.q("eap-duzelt").dispatchEvent({ type: "click" });
  await bekle();
  assert.equal(a.st.istekler.length, 1);
  assert.equal(b.disabled, true);
  assert.equal(b.getAttribute("aria-busy"), "true");
  assert.equal(a.q("eap-kurgula").disabled, true);
  assert.equal(a.q("eap-duzelt").disabled, true);
  // istek sürerken proje elle değişti → "eski": uygulanmaz
  a.st.proje = Object.assign({}, a.st.proje, { json: Object.assign({}, a.st.proje.json, { oran: "1:1" }) });
  coz(KURGU_OK());
  await bekle();
  assert.equal(a.st.yazilan.length, 0);
  assert.deepEqual(a.st.kredi, [null]); // sunucu yanıt verdi (kredi düşmüş olabilir) ama uygulanmadı → bakiye yeniden okunur
  assert.equal(b.disabled, false);
  assert.ok(a.q("eap-dlg").tum("eap-hata")[0].textContent.length > 0);
});

/* ---------- E4 revize ---------- */
test("revize: hepsi kilitliyken Düzelt basılabilir ama istek yok → Tümünün kilidini aç'a yönlendirir; kilitsiz sayısı; gövdede kilitli öğeler kilit:true; 5 kredi; signal", async () => {
  const duyurlar = [];
  const a = kurulum({ duyur: (m) => duyurlar.push(m) });
  assert.equal(a.q("eap-duzelt").disabled, false, "E8: pasif düğme nedenini söylemez; basınca yönlendirir");
  assert.equal(a.q("eap-hepsi-kilitli").hidden, false);
  assert.equal(a.q("eap-hepsi-kilitli").textContent, PANEL.metin("tr", "hepsi_kilitli_kisa")); // UX adım 4: görünür kısa açıklama; tam metin basınca duyurulur
  assert.equal(a.q("eap-kilitsiz").textContent, PANEL.metin("tr", "kilitsiz", { n: 0 }));
  a.q("eap-revize-not").value = "Arka planı değiştir"; // görüntü isteği olsa da önce kilit söylenir
  a.q("eap-duzelt").dispatchEvent({ type: "click" });
  await bekle();
  assert.equal(a.st.istekler.length, 0, "kredi harcanmaz");
  assert.equal(a.d.activeElement, a.q("eap-tumunu-ac"), "odak Tümünün kilidini aç düğmesine");
  assert.equal(duyurlar.at(-1), PANEL.metin("tr", "hepsi_kilitli"));
  assert.equal(a.q("eap-gorsel").hidden, true, "görüntü uyarısı kilit yönlendirmesini örtmez");
  assert.ok(PANEL.metin("tr", "hepsi_kilitli").includes("Kredi harcanmadı") && PANEL.metin("en", "hepsi_kilitli").includes("No credits were used"));
  // boş projede ayrı ileti
  const bos = kurulum({ proje: { id: 7, surum: 1, json: { surum: 1, oran: "9:16", klipler: [], metinler: [] } } });
  assert.equal(bos.q("eap-kilitsiz").textContent, PANEL.metin("tr", "bos_proje"));
  assert.equal(bos.q("eap-hepsi-kilitli").hidden, true);

  const yanit = { ok: true, kurgu: {
    klipler: [{ id: "k1", kaynak: "varlik:1", araliklar: [[0, 2]] }, { id: "k2", kaynak: "varlik:2", araliklar: [[0, 2]] }],
    metinler: [{ id: "m1", t_bas: 0, t_bit: 1, metin: "Selam" }, { id: "m2", t_bas: 2, t_bit: 3, metin: "Kilitli yazı" }] },
    kredi: { dusen: 5, bakiye: 0 }, _s: 200 };
  const b = kurulum({ proje: PROJE_AI(), istek: () => Promise.resolve(yanit) });
  assert.equal(b.q("eap-duzelt").disabled, false);
  assert.equal(b.q("eap-hepsi-kilitli").hidden, true);
  assert.equal(b.q("eap-kilitsiz").textContent, "AI'ın değiştirebileceği öğe: 2");
  assert.ok(b.kap.textContent.includes("Bu işlem 5 kredi kullanır."));
  assert.equal(b.q("eap-revize-not").maxLength, AI.SABIT.REVIZE.istek);
  // boş not → istek yok, hata
  b.q("eap-duzelt").click(); await bekle();
  assert.equal(b.st.istekler.length, 0);
  assert.equal(b.q("eap-revize").tum("eap-hata")[0].hidden, false); // UX adım 4: ilk .eap-hata artık AI ile kurgula bölümünde
  b.q("eap-revize-not").value = "Merhaba yazısını değiştir";
  b.q("eap-duzelt").click();
  assert.equal(b.q("eap-duzelt").getAttribute("aria-busy"), "true");
  assert.equal(b.q("eap-revize-durdur").hidden, false);
  await bekle();
  assert.equal(b.st.istekler.length, 1);
  const g = b.st.istekler[0].govde;
  assert.equal(g.kip, "revize");
  assert.equal(g.surum, 4);
  assert.equal(g.istek, "Merhaba yazısını değiştir");
  assert.deepEqual(g.kurgu.klipler.map((k) => [k.id, !!k.kilit]), [["k1", false], ["k2", true]]);
  assert.deepEqual(g.kurgu.metinler.map((m) => [m.id, !!m.kilit]), [["m1", false], ["m2", true]]);
  assert.ok(b.st.istekler[0].sec.signal instanceof AbortSignal);
  assert.equal(b.st.yazilan.length, 1);
  assert.equal(b.st.yazilan[0].neden, "ai_revize");
  const y = b.st.yazilan[0].yeni;
  assert.deepEqual(y.klipler.find((k) => k.ai.id === "k2"), PROJE_AI().json.klipler[1]); // kilitli klip korunur
  assert.equal(y.metinler.find((m) => m.ai.id === "m2").metin, "Kilitli yazı");
  assert.equal(y.metinler.find((m) => m.ai.id === "m1").metin, "Selam");
  assert.equal(b.q("eap-revize-not").value, "");
  assert.deepEqual(b.st.kredi, [{ dusen: 5, bakiye: 0 }]);
  assert.equal(b.q("eap-gb").hidden, false);
});

test("E8 sonucGoster: AI sonucu uygulanınca (kurgu ve düzelt) editör AI bölümünü görünür yapsın diye kip ile çağrılır; hata/iptalde çağrılmaz", async () => {
  const kipler = [];
  const a = kurulum({ istek: () => Promise.resolve(KURGU_OK()), sonucGoster: (k) => kipler.push(k) });
  a.p.ac(); a.q("eap-baslat").click(); await bekle();
  assert.deepEqual(kipler, ["kurgu"]);
  const yanit = { ok: true, kurgu: { klipler: [{ id: "k1", kaynak: "varlik:1", araliklar: [[0, 2]] }, { id: "k2", kaynak: "varlik:2", araliklar: [[0, 2]] }],
    metinler: [{ id: "m1", t_bas: 0, t_bit: 1, metin: "Selam" }, { id: "m2", t_bas: 2, t_bit: 3, metin: "Kilitli yazı" }] }, kredi: { dusen: 5, bakiye: 0 }, _s: 200 };
  const r = []; const b = kurulum({ proje: PROJE_AI(), istek: () => Promise.resolve(yanit), sonucGoster: (k) => r.push(k) });
  b.q("eap-revize-not").value = "Kısalt"; b.q("eap-duzelt").click(); await bekle();
  assert.deepEqual(r, ["revize"]);
  const h = []; const c = kurulum({ istek: () => Promise.resolve({ error: "insufficient_credits", _s: 402 }), sonucGoster: (k) => h.push(k) });
  c.p.ac(); c.q("eap-baslat").click(); await bekle();
  assert.deepEqual(h, []);
});

/* ---------- E8: düzelt anlaşılırlığı ---------- */
test("E8 gorselMi: görüntü düzenlemesi istekleri (TR/EN) yakalanır; kurgu istekleri ve yüzde/facebook gibi sözcükler yakalanmaz", () => {
  for (const m of ["Adama takım elbise giydir", "Arabanın rengini kırmızı yap", "Arka planı değiştir", "Arkaplandaki nesneyi sil",
    "Yüzünü bulanıklaştır", "Saçını sarı yap", "İNSANLARIN YÜZLERİNİ GİZLE", "Make him wear a suit", "Change the background colour",
    "Blur the face", "Remove the object on the left", "Recolor the car", "Arka planı maviye boya", "Arka planı bulanıklaştır",
    "Change the color of the car", "Replace the background", "Arka planı mavi yap", "Arabanın rengini değiştir", "Arka planın rengini değiştir"])
    assert.equal(PANEL.gorselMi(m), true, m);
  // kurgu bağlamı (müzik, sahne, geçiş, yazı) ya da bağlamsız fiil görüntü isteği sayılmaz
  for (const m of ["Erase the logo", "Arka plan müziğini kıs", "Lower the background music", "Reduce the background music volume",
    "Erase the last scene", "Sahne arka planını değiştir", "Renkli geçiş ekle", "Add a colorful transition", "Filtre ekle", "Add a filter",
    "Yazı rengini değiştir", "Change the text color"])
    assert.equal(PANEL.gorselMi(m), false, m);
  for (const m of ["", "   ", "Kısalt", "Merhaba yazısını değiştir", "İlk sahneyi kısalt", "Sona çağrı metni ekle", "Geçişleri yumuşat",
    "İkinci klibi kaldır", "Süreyi yüzde 20 kısalt", "Facebook için 30 saniyeye indir", "Shorten the first scene", "Add a call to action at the end",
    "Smooth the transitions", "Remove the second clip", null, 5])
    assert.equal(PANEL.gorselMi(m), false, String(m));
});

test("E8 düzelt: kapsam satırı + örnek çipler metin kutusuna yazar; görüntü isteği kredi harcamadan uyarır, Yine de gönder gönderir", async () => {
  const duyurlar = [];
  const yanit = { ok: true, kurgu: { klipler: [{ id: "k1", kaynak: "varlik:1", araliklar: [[0, 2]] }, { id: "k2", kaynak: "varlik:2", araliklar: [[0, 2]] }],
    metinler: [{ id: "m1", t_bas: 0, t_bit: 1, metin: "Selam" }, { id: "m2", t_bas: 2, t_bit: 3, metin: "Kilitli yazı" }] }, kredi: { dusen: 5, bakiye: 0 }, _s: 200 };
  const a = kurulum({ proje: PROJE_AI(), istek: () => Promise.resolve(yanit), duyur: (m) => duyurlar.push(m) });
  assert.equal(a.q("eap-kapsam").textContent, PANEL.metin("tr", "kapsam"));
  assert.match(a.q("eap-revize-not").getAttribute("aria-describedby"), /rev-kapsam/);
  assert.equal(a.q("eap-revize-not").getAttribute("rows"), "3");
  const cipler = a.kap.tum("eap-ornek");
  assert.deepEqual(cipler.map((c) => c.textContent), ["ornek1", "ornek2", "ornek3"].map((k) => PANEL.metin("tr", k)));
  assert.equal(a.q("eap-ornekler").getAttribute("role"), "group");
  cipler[2].click();
  assert.equal(a.q("eap-revize-not").value, PANEL.metin("tr", "ornek3"));
  assert.equal(a.d.activeElement, a.q("eap-revize-not"));
  // görüntü isteği: yazarken uyarı görünür, Düzelt istek göndermez, duyurulur
  const not = a.q("eap-revize-not");
  not.value = "Arka planı maviye boya"; not.dispatchEvent({ type: "input" });
  assert.equal(a.q("eap-gorsel").hidden, false);
  assert.equal(a.q("eap-gorsel").textContent.includes(PANEL.metin("tr", "gorsel_uyari")), true);
  a.q("eap-duzelt").click(); await bekle();
  assert.equal(a.st.istekler.length, 0);
  assert.ok(duyurlar.includes(PANEL.metin("tr", "gorsel_uyari")));
  // yazı görüntü isteği olmaktan çıkınca uyarı kalkar; tekrar yazınca Yine de gönder → tek istek
  not.value = "Kısalt"; not.dispatchEvent({ type: "input" });
  assert.equal(a.q("eap-gorsel").hidden, true);
  not.value = "Arka planı maviye boya"; not.dispatchEvent({ type: "input" });
  a.q("eap-yine-gonder").click(); await bekle();
  assert.equal(a.st.istekler.length, 1);
  assert.equal(a.st.istekler[0].govde.istek, "Arka planı maviye boya");
  assert.equal(a.q("eap-gorsel").hidden, true);
  // EN metinler
  const e = kurulum({ dil: "en", proje: PROJE_AI() });
  assert.equal(e.q("eap-kapsam").textContent, PANEL.metin("en", "kapsam"));
  assert.equal(e.q("eap-yine-gonder").textContent, "Send anyway");
});

test("E8 düzelt: hepsi kilitliyken Tümünün kilidini aç → tek geri al adımı, Düzelt açılır, duyurulur; Ctrl+Z geri kilitler; hata sonraki denemede temizlenir", async () => {
  const duyurlar = [];
  const kilitliAI = () => { const p = PROJE_AI(); p.json.klipler[0].ai.kilit = true; p.json.metinler[0].ai.kilit = true; p.json.klipler[0].ai.gecis = { id: "g1", tur: "sol", kilit: true }; p.json.klipler.push({ kaynak: "varlik:3", tur: "gorsel", bas: 0, bit: 1 }); return p };
  const a = kurulum({ proje: kilitliAI(), duyur: (m) => duyurlar.push(m) });
  const once = kopya(a.st.proje.json);
  assert.equal(a.q("eap-duzelt").disabled, false);
  assert.equal(a.q("eap-tumunu-ac").hidden, false);
  assert.equal(a.q("eap-hepsi-kilitli").hidden, false);
  assert.equal(a.p.durum().geri, false);
  a.q("eap-tumunu-ac").click();
  assert.equal(a.st.yazilan.length, 1);
  assert.equal(a.st.yazilan[0].neden, "kilit");
  const y = a.st.yazilan[0].yeni;
  assert.equal(AI.kilitliListe(y).length, 0);
  assert.equal(PANEL.kilitsizSay(y, AI.kilitliMi), 5);
  assert.equal(y.klipler[2].ai.id.length > 0, true); // kullanıcı klibi AI'a açıldı (kural değişmedi: ai alanı verildi)
  assert.equal(a.q("eap-duzelt").disabled, false);
  assert.equal(a.q("eap-tumunu-ac").hidden, true);
  assert.equal(a.q("eap-hepsi-kilitli").hidden, true);
  assert.equal(duyurlar.at(-1), PANEL.metin("tr", "tumu_acildi", { n: 5 }));
  assert.equal(a.p.durum().geri, true);
  // tek adım: bir geri al her şeyi eski haline döndürür
  const ev = a.d.tus({ key: "z", ctrlKey: true, target: a.d.body });
  assert.equal(ev.pd, true);
  assert.deepEqual(a.st.proje.json, once);
  assert.equal(a.p.durum().geri, false);
  assert.equal(a.q("eap-tumunu-ac").hidden, false);
  // odak not kutusuna geçer; kutuya henüz yazılmadıysa Ctrl+Z yine kilidi geri alır, yazıldıysa tarayıcının metin geri almasına kalır
  const f = kurulum({ proje: kilitliAI() });
  const fo = kopya(f.st.proje.json);
  f.q("eap-tumunu-ac").click();
  assert.equal(f.d.activeElement, f.q("eap-revize-not"));
  const ev2 = f.d.tus({ key: "z", ctrlKey: true, target: f.q("eap-revize-not") });
  assert.equal(ev2.pd, true, "boş not kutusunda Ctrl+Z kilidi geri alır");
  assert.deepEqual(f.st.proje.json, fo);
  f.q("eap-tumunu-ac").click();
  const nt = f.q("eap-revize-not"); nt.value = "Kısalt"; nt.dispatchEvent({ type: "input" });
  const ev3 = f.d.tus({ key: "z", ctrlKey: true, target: nt });
  assert.notEqual(ev3.pd, true, "yazı varken metin geri alma korunur");
  assert.equal(AI.kilitliListe(f.st.proje.json).length, 0);
  // hata afişi düzelt alanında; yazmaya başlayınca kalkar
  const b = kurulum({ proje: PROJE_AI() });
  b.q("eap-duzelt").click();
  const h = b.q("eap-revize").tum("eap-hata")[0];
  assert.equal(h.hidden, false);
  b.q("eap-revize-not").value = "K"; b.q("eap-revize-not").dispatchEvent({ type: "input" });
  assert.equal(h.hidden, true);
  // EN
  const e = kurulum({ dil: "en" });
  assert.equal(e.q("eap-tumunu-ac").textContent, "Unlock all");
  assert.equal(e.q("eap-hepsi-kilitli").textContent, PANEL.metin("en", "hepsi_kilitli_kisa"));
});

test("revize: İptal düğmesi uçuştaki isteği durdurur, projeYaz yok", async () => {
  const k = asili();
  const a = kurulum({ proje: PROJE_AI(), istek: k.f });
  a.q("eap-revize-not").value = "Kısalt";
  a.q("eap-duzelt").click(); await bekle();
  assert.ok(k.sec);
  a.q("eap-revize-durdur").click();
  assert.equal(k.sec.signal.aborted, true);
  await bekle();
  assert.equal(a.st.yazilan.length, 0);
  assert.equal(a.q("eap-duzelt").disabled, false);
});

/* ---------- kilit rozeti + kaydetOncesi ---------- */
test("kilit: rozet aria-pressed + TR/EN etiket; tıklama kilitle/aç → projeYaz(kilit), geri alınabilir; kullanıcı öğesi kilitli rozet", () => {
  const a = kurulum({ proje: PROJE_AI() });
  const j = a.st.proje.json;
  const r1 = a.p.rozet(j.klipler[0], "klip", 0);
  assert.equal(r1.getAttribute("aria-pressed"), "false");
  assert.equal(r1.getAttribute("type") === null ? r1.type : r1.getAttribute("type"), "button");
  r1.click();
  assert.equal(a.st.yazilan.at(-1).neden, "kilit");
  assert.equal(a.st.yazilan.at(-1).yeni.klipler[0].ai.kilit, true);
  assert.equal(a.q("eap-kilitsiz").textContent, PANEL.metin("tr", "kilitsiz", { n: 1 }));
  const r2 = a.p.rozet(a.st.proje.json.klipler[0], "klip", 0);
  assert.equal(r2.getAttribute("aria-pressed"), "true");
  assert.equal(r2.getAttribute("aria-label"), PANEL.metin("tr", "rozet_ac"));
  assert.ok(r2.className.includes("eap-rozet-kilitli"));
  assert.ok(r2.children.some((c) => c.tagName === "SVG" && c.getAttribute("aria-hidden") === "true"));
  r2.click();
  assert.equal(a.st.yazilan.at(-1).yeni.klipler[0].ai.kilit, undefined);
  assert.equal(a.p.durum().geri, true);
  // metin rozeti
  const rm = a.p.rozet(a.st.proje.json.metinler[1], "metin", 1);
  assert.equal(rm.getAttribute("aria-pressed"), "true");
  rm.click();
  assert.equal(a.st.yazilan.at(-1).yeni.metinler[1].ai.kilit, undefined);
  // hepsini kilitle → Düzelt pasif
  const b = kurulum({ proje: PROJE_AI() });
  b.p.rozet(b.st.proje.json.klipler[0], "klip", 0).click();
  b.p.rozet(b.st.proje.json.metinler[0], "metin", 0).click();
  assert.equal(b.q("eap-duzelt").disabled, false, "E8: hepsi kilitliyken de basılabilir (yönlendirir)");
  assert.equal(b.q("eap-hepsi-kilitli").hidden, false);
  // kullanıcı öğesi: kilitli (ai yok); açınca AI etiketi alır
  const c = kurulum({ dil: "en" });
  const ru = c.p.rozet(c.st.proje.json.klipler[0], "klip", 0);
  assert.equal(ru.getAttribute("aria-pressed"), "true");
  assert.equal(ru.getAttribute("aria-label"), "Your item, locked; unlock it so AI can change it");
  assert.ok(ru.className.includes("eap-rozet-kullanici"));
  ru.click();
  assert.ok(typeof c.st.proje.json.klipler[0].ai.id === "string");
  assert.equal(c.q("eap-duzelt").disabled, false);
  // geçersiz öğe → gizli yer tutucu
  const yok = c.p.rozet(null, "klip", 0);
  assert.equal(yok.hidden, true);
});

test("kaydetOncesi: elle değişen AI klibi ve metni kilitlenir; değişmeyen aynen döner", () => {
  const a = kurulum({ proje: PROJE_AI() });
  const j = a.st.proje.json;
  assert.equal(a.p.kaydetOncesi(j), j); // değişiklik yok
  const elle = kopya(j);
  elle.klipler[0].bit = 2.5;
  elle.metinler[0].metin = "Elle düzelttim";
  a.p.adim(j);
  a.st.proje = Object.assign({}, a.st.proje, { json: elle });
  const kay = a.p.kaydetOncesi(elle);
  assert.notEqual(kay, elle);
  assert.equal(kay.klipler[0].ai.kilit, true);
  assert.equal(kay.metinler[0].ai.kilit, true);
  assert.equal(elle.klipler[0].ai.kilit, undefined); // girdi değişmez
  // sonraki kayıtta referans güncel: tekrar aynı json → aynen
  assert.equal(a.p.kaydetOncesi(kay), kay);
});

/* ---------- geri al / yinele ---------- */
test("geri al/yinele: kısayollar (metin alanında ve pencere açıkken yok), düğme etkinliği, ≥50 adım sınırı", () => {
  const a = kurulum({ proje: PROJE_AI() });
  // UX adım 1 (E1): panelde ayrı Geri al düğmesi yok (araç çubuğundaki Geri al AI.geriAl çağırır); aynı denetim durum()/geriAl() ile
  assert.ok(!a.q("eap-geri"));
  // UX adım 1 inceleme: paneldeki tek başına Yinele de kalktı (araç çubuğundaki Yinele AI.yinele çağırır); denetim durum()/yinele() ile
  assert.ok(!a.q("eap-yinele"));
  const geri = { get disabled() { return !a.p.durum().geri; }, click() { a.p.geriAl(); } },
    yin = { get disabled() { return !a.p.durum().yinele; }, click() { a.p.yinele(); } };
  assert.equal(geri.disabled, true); assert.equal(yin.disabled, true);
  // 60 elle değişiklik
  for (let i = 0; i < 60; i++) {
    const once = a.st.proje.json, yeni = kopya(once);
    yeni.metinler[0].metin = "v" + (i + 1);
    a.p.adim(once);
    a.st.proje = Object.assign({}, a.st.proje, { json: yeni });
    a.p.guncelle(); // sözleşme: her elle değişiklikten sonra
  }
  // ilk elle değişiklikte m1 hemen kilitlendi (tek 'elle' yazımı), sonrakiler zaten kilitli
  assert.deepEqual(a.st.yazilan.map((x) => x.neden), ["elle"]);
  assert.equal(a.st.proje.json.metinler[0].ai.kilit, true);
  const taban = a.st.yazilan.length;
  assert.equal(geri.disabled, false); assert.equal(yin.disabled, true);
  // metin alanında yazarken tetiklenmez
  const ta = new E("textarea", a.d);
  let ev = a.d.tus({ key: "z", metaKey: true, target: ta });
  assert.equal(ev.pd, false); assert.equal(a.st.yazilan.length, taban);
  ev = a.d.tus({ key: "z", ctrlKey: true, target: { tagName: "DIV", isContentEditable: true } });
  assert.equal(a.st.yazilan.length, taban);
  // pencere açıkken tetiklenmez
  a.p.ac();
  a.d.tus({ key: "z", metaKey: true, target: a.d.body });
  assert.equal(a.st.yazilan.length, taban);
  a.p.kapat();
  // Cmd+Z → geri
  ev = a.d.tus({ key: "z", metaKey: true, target: a.d.body });
  assert.equal(ev.pd, true);
  assert.equal(a.st.yazilan.at(-1).neden, "geri");
  assert.equal(a.st.proje.json.metinler[0].metin, "v59");
  // Shift+Ctrl+Z → yinele
  a.d.tus({ key: "Z", ctrlKey: true, shiftKey: true, target: a.d.body });
  assert.equal(a.st.yazilan.at(-1).neden, "yinele");
  assert.equal(a.st.proje.json.metinler[0].metin, "v60");
  // düğme ile yinele pasif (yığın boş); yinelenecek bir şey yokken kısayol yutulmaz (tarayıcı / editör kısayolu çalışır)
  assert.equal(yin.disabled, true);
  const sayi = a.st.yazilan.length;
  ev = a.d.tus({ key: "y", ctrlKey: true, target: a.d.body });
  assert.equal(ev.pd, false); assert.equal(a.st.yazilan.length, sayi);
  // en çok 50 adım geri
  let n = 0;
  while (a.p.geriAl()) n++;
  assert.equal(n, AI.SABIT.YIGIN);
  assert.ok(AI.SABIT.YIGIN >= 50);
  assert.equal(a.st.proje.json.metinler[0].metin, "v10");
  assert.equal(geri.disabled, true); assert.equal(yin.disabled, false);
  ev = a.d.tus({ key: "z", metaKey: true, target: a.d.body }); // geri alınacak adım kalmadı
  assert.equal(ev.pd, false);
  yin.click();
  assert.equal(a.st.proje.json.metinler[0].metin, "v11");
  geri.click();
  assert.equal(a.st.proje.json.metinler[0].metin, "v10");
  // yeni elle değişiklik yinele yığınını boşaltır
  a.p.adim(a.st.proje.json);
  assert.equal(yin.disabled, true);
});

/* ---------- sürüm geçmişi ---------- */
function gecmisSatirlari(n) {
  return Array.from({ length: n }, (_, i) => ({ surum: 12 - i, boyut: 2048, created_at: "2026-12-20 10:0" + (i % 10) + ":00" }));
}
test("geçmiş: son 10 satır (tarih), şu anki kayıtta dön yok, satır içi onay (window.confirm yok), dön → gecmisOku + projeYaz(gecmis)", async () => {
  const istek = (yol, yontem, govde) => {
    if (yontem === "GET") return Promise.resolve({ gecmis: gecmisSatirlari(12), _s: 200 });
    return Promise.resolve({ json: { surum: 1, oran: "1:1", klipler: [], metinler: [] }, surum: govde.surum, created_at: "2026-12-20 09:00:00", _s: 200 });
  };
  const a = kurulum({ istek, kayitli: 12 });
  const ac = a.q("eap-gecmis-ac");
  assert.equal(ac.getAttribute("aria-expanded"), "false");
  ac.click();
  assert.equal(ac.getAttribute("aria-expanded"), "true");
  assert.equal(a.q("eap-gecmis").hidden, false);
  await bekle();
  assert.deepEqual(a.st.istekler.map((r) => [r.yol, r.yontem]), [["/app/editor/7/gecmis", "GET"]]);
  const satir = a.q("eap-gecmis-liste").children;
  assert.equal(satir.length, AI.SABIT.GECMIS);
  assert.ok(satir[0].textContent.includes("Sürüm 12"));
  assert.ok(satir[0].textContent.includes(PANEL.metin("tr", "gecmis_simdiki")));
  assert.equal(satir[0].tum("eap-don").length, 0);
  assert.ok(satir[1].children[0].children.some((c) => c.tagName === "TIME" && c.getAttribute("datetime") === "2026-12-20 10:01:00"));
  const don = satir[1].tum("eap-don")[0], onay = satir[1].tum("eap-onay")[0];
  assert.equal(onay.hidden, true);
  don.click();
  assert.equal(onay.hidden, false);
  assert.equal(don.getAttribute("aria-expanded"), "true");
  assert.equal(a.d.activeElement, satir[1].tum("eap-don-evet")[0]);
  assert.equal(a.st.istekler.length, 1); // onaysız istek yok
  // Vazgeç kapatır
  satir[1].tum("eap-don-hayir")[0].click();
  assert.equal(onay.hidden, true);
  assert.equal(a.d.activeElement, don);
  // başka satırın onayı açılınca öncekisi kapanır
  don.click(); satir[2].tum("eap-don")[0].click();
  assert.equal(onay.hidden, true);
  assert.equal(satir[2].tum("eap-onay")[0].hidden, false);
  satir[2].tum("eap-don-hayir")[0].click();
  don.click();
  satir[1].tum("eap-don-evet")[0].click();
  await bekle();
  assert.deepEqual(a.st.istekler.at(-1), { yol: "/app/editor/7/gecmis", yontem: "POST", govde: { surum: 11 }, sec: undefined });
  assert.equal(a.st.yazilan.at(-1).neden, "gecmis");
  assert.equal(a.st.yazilan.at(-1).yeni.oran, "1:1");
  assert.equal(a.q("eap-durum").textContent, "Sürüm 11 geri yüklendi.");
  assert.equal(onay.hidden, true);
  assert.equal(a.p.durum().geri, true); // geri yükleme geri alınabilir
  // kapat / aç yeniden yükler
  ac.click(); assert.equal(a.q("eap-gecmis").hidden, true);
  // boş geçmiş
  const b = kurulum({ istek: () => Promise.resolve({ gecmis: [], _s: 200 }) });
  b.q("eap-gecmis-ac").click(); await bekle();
  assert.equal(b.q("eap-gecmis-durum").textContent, PANEL.metin("tr", "gecmis_bos"));
});

test("geçmiş: projeYaz 409 dönerse 'Proje başka sekmede değişti'; liste hatası TR/EN metin", async () => {
  const istek = (yol, yontem, govde) => (yontem === "GET"
    ? Promise.resolve({ gecmis: gecmisSatirlari(3), _s: 200 })
    : Promise.resolve({ json: { surum: 1, oran: "1:1", klipler: [], metinler: [] }, surum: govde.surum, _s: 200 }));
  const a = kurulum({ istek, kayitli: 12, projeYaz: () => Promise.resolve({ error: "surum", _s: 409 }) });
  a.q("eap-gecmis-ac").click(); await bekle();
  const satir = a.q("eap-gecmis-liste").children[1];
  satir.tum("eap-don")[0].click();
  satir.tum("eap-don-evet")[0].click();
  await bekle();
  const h = a.q("eap-gecmis").tum("eap-hata")[0];
  assert.equal(h.hidden, false);
  assert.equal(h.textContent, "Proje başka sekmede değişti");
  assert.equal(satir.tum("eap-don-evet")[0].disabled, false);
  assert.equal(a.p.durum().geri, false); // reddedilen dönüş geri al yığınına sahte adım eklemez
  // EN + sunucu 409 (gecmisOku'da) aynı ileti
  const b = kurulum({ dil: "en", kayitli: 12, istek: (y, yon) => Promise.resolve(yon === "GET" ? { gecmis: gecmisSatirlari(2), _s: 200 } : { error: "surum", _s: 409 }) });
  b.q("eap-gecmis-ac").click(); await bekle();
  const s2 = b.q("eap-gecmis-liste").children[1];
  s2.tum("eap-don")[0].click(); s2.tum("eap-don-evet")[0].click(); await bekle();
  assert.equal(b.q("eap-gecmis").tum("eap-hata")[0].textContent, "Project changed in another tab");
  assert.equal(b.st.yazilan.length, 0);
  // liste hatası
  const c = kurulum({ istek: () => Promise.resolve({ error: "migration_pending", _s: 503 }) });
  c.q("eap-gecmis-ac").click(); await bekle();
  assert.equal(c.q("eap-gecmis").tum("eap-hata")[0].hidden, false);
  assert.equal(c.q("eap-gecmis-liste").children.length, 0);
});

/* ---------- geri bildirim ---------- */
test("geri bildirim: puansız gönderilemez, 500 sınırı (501 → istek yok), tek sefer, gönderildi durumu", async () => {
  const a = kurulum({ istek: (yol) => Promise.resolve(yol.endsWith("/ai") ? KURGU_OK() : { _s: 200 }) });
  a.p.ac(); a.q("eap-baslat").click(); await bekle();
  const gb = a.q("eap-gb"), gonder = a.q("eap-gb-gonder"), not = a.q("eap-gb-not");
  assert.equal(gb.hidden, false);
  assert.equal(gonder.disabled, true);
  // maxLength YOK: tarayıcı UTF-16 birimi sayar, çekirdek karakter (kod noktası) sayar; sınır sayaç + aria-invalid ile
  assert.equal(not.maxLength, -1);
  a.q("eap-gb-kotu").click();
  assert.equal(a.q("eap-gb-kotu").getAttribute("aria-pressed"), "true");
  assert.equal(a.q("eap-gb-iyi").getAttribute("aria-pressed"), "false");
  a.q("eap-gb-iyi").click();
  assert.equal(a.q("eap-gb-iyi").getAttribute("aria-pressed"), "true");
  assert.equal(a.q("eap-gb-kotu").getAttribute("aria-pressed"), "false");
  assert.equal(gonder.disabled, false);
  const once = a.st.istekler.length;
  not.value = "ş".repeat(501);
  not.dispatchEvent({ type: "input" });
  assert.equal(a.q("eap-gb-sayac").textContent, "501 / 500");
  assert.ok(a.q("eap-gb-sayac").className.includes("eap-gb-sayac-fazla"));
  assert.equal(not.getAttribute("aria-invalid"), "true");
  gonder.click(); await bekle();
  assert.equal(a.st.istekler.length, once); // yerel sınır: istek yok
  assert.equal(gb.tum("eap-hata")[0].hidden, false);
  assert.equal(gonder.disabled, false);
  // 500 emoji = 1000 UTF-16 birimi ama 500 karakter: sayaç ve çekirdek aynı sayar, gönderilebilir
  not.value = "😀".repeat(500);
  not.dispatchEvent({ type: "input" });
  assert.equal(a.q("eap-gb-sayac").textContent, "500 / 500");
  assert.ok(!a.q("eap-gb-sayac").className.includes("eap-gb-sayac-fazla"));
  assert.equal(not.getAttribute("aria-invalid"), null);
  gonder.click();
  gonder.dispatchEvent({ type: "click" }); // gönderilirken ikinci tıklama
  await bekle();
  assert.equal(a.st.istekler.length, once + 1);
  assert.deepEqual(a.st.istekler.at(-1).yol, "/app/editor/7/geri");
  assert.deepEqual(a.st.istekler.at(-1).govde, { kip: "kurgu", puan: 1, not: "😀".repeat(500) });
  assert.equal(a.q("eap-gb-durum").textContent, PANEL.metin("tr", "gb_tesekkur"));
  assert.equal(gonder.hidden, true);
  assert.equal(a.q("eap-gb-iyi").disabled, true);
  assert.equal(not.disabled, true);
  gonder.dispatchEvent({ type: "click" });
  a.q("eap-gb-kotu").dispatchEvent({ type: "click" });
  await bekle();
  assert.equal(a.st.istekler.length, once + 1); // tek sefer
  assert.equal(a.q("eap-gb-iyi").getAttribute("aria-pressed"), "true");
});

test("geri bildirim: sunucu hatasında yeniden denenebilir; notsuz gövdede not alanı yok", async () => {
  let kez = 0;
  const a = kurulum({ istek: (yol) => Promise.resolve(yol.endsWith("/ai") ? KURGU_OK() : (++kez === 1 ? { error: "limit", max: 20, _s: 429 } : { _s: 200 })) });
  a.p.ac(); a.q("eap-baslat").click(); await bekle();
  a.q("eap-gb-kotu").click();
  a.q("eap-gb-gonder").click(); await bekle();
  assert.equal(a.q("eap-gb").tum("eap-hata")[0].hidden, false);
  assert.equal(a.q("eap-gb-gonder").disabled, false);
  a.q("eap-gb-gonder").click(); await bekle();
  assert.deepEqual(a.st.istekler.at(-1).govde, { kip: "kurgu", puan: -1 });
  assert.equal(a.q("eap-gb-gonder").hidden, true);
});

/* ---------- güvenlik + kapsam ---------- */
test("güvenlik: kaynakta innerHTML / outerHTML / insertAdjacentHTML / eval / Function / style yazımı / confirm / alert yok; AI metni textContent ile", async () => {
  for (const r of [/innerHTML/, /outerHTML/, /insertAdjacentHTML/, /\beval\s*\(/, /new\s+Function/, /\bFunction\s*\(/, /\.style\b/, /\bconfirm\s*\(/, /\balert\s*\(/, /document\.write/, /\bfetch\s*\(/, /XMLHttpRequest/])
    assert.doesNotMatch(PANEL_JS, r, String(r));
  assert.doesNotMatch(PANEL_CSS, /#[0-9a-fA-F]{3,8}\b/, "sabit renk yok");
  assert.doesNotMatch(PANEL_CSS, /z-index\s*:\s*var\([^)]*,/, "z-index'te var() yedeği yok");
  assert.match(PANEL_CSS, /prefers-reduced-motion/);
  // HTML benzeri AI metni düz metin olarak kalır
  const kotu = "<img src=x onerror=alert(1)>";
  const r = KURGU_OK(); r.kurgu.metinler[0].metin = kotu;
  const a = kurulum({ istek: () => Promise.resolve(r) });
  a.p.ac(); a.q("eap-baslat").click(); await bekle();
  assert.equal(a.st.yazilan[0].yeni.metinler[0].metin, kotu);
  const yok = (n) => { assert.equal(n.tagName === "IMG", false); n.children.forEach(yok) };
  yok(a.kap);
});

test("istek sözleşmesi (#940 bağlama kontrol maddesi): her AI çağrısına {signal} geçer; belge signal→fetch ve ≥75 sn zaman aşımını şart koşar", async () => {
  assert.match(PANEL_JS, /secenek\.signal'i fetch'e geçirmeli/);
  assert.match(PANEL_JS, /en az 75 sn zaman aşımı/);
  const a = kurulum({ proje: PROJE_AI(), istek: (yol) => Promise.resolve(yol.endsWith("/ai") ? KURGU_OK() : { _s: 200 }) });
  a.p.ac(); a.q("eap-baslat").click(); await bekle();
  a.q("eap-revize-not").value = "Kısalt"; a.q("eap-duzelt").click(); await bekle();
  const ai = a.st.istekler.filter((r) => r.yol.endsWith("/ai"));
  assert.equal(ai.length, 2);
  for (const r of ai) { assert.ok(r.sec.signal instanceof AbortSignal); assert.equal(r.sec.signal.aborted, false) }
  assert.notEqual(ai[0].sec.signal, ai[1].sec.signal); // her istek kendi denetleyicisiyle
});

test("kapsam: dal yalnız 3 yeni dosya ekler (mevcut dosya değişmez)", { skip: (() => {
  try { return execFileSync("git", ["-C", DEPO, "rev-parse", "--abbrev-ref", "HEAD"], { encoding: "utf8" }).trim() !== "smc-editor-ai-panel" && "yalnız smc-editor-ai-panel dalında"; }
  catch { return "git yok"; }
})() }, (t) => {
  let degisen;
  try {
    degisen = execFileSync("git", ["-C", DEPO, "diff", "--name-only", "origin/smc-editor-ai-cekirdek"], { encoding: "utf8" }).split("\n").filter(Boolean);
  } catch { t.skip("origin/smc-editor-ai-cekirdek yok"); return; }
  const yeni = execFileSync("git", ["-C", DEPO, "ls-files", "--others", "--exclude-standard"], { encoding: "utf8" }).split("\n").filter(Boolean);
  const izinli = new Set([
    "sites/app.socialmediacorner.co/assets/editor-ai-panel.js",
    "sites/app.socialmediacorner.co/assets/editor-ai-panel.css",
    "form-worker/src/smc-editor-ai-panel.test.mjs",
  ]);
  const disari = [...new Set([...degisen, ...yeni])].filter((f) => !izinli.has(f));
  assert.deepEqual(disari, []);
  // var olan dosyalardan hiçbiri silinmiş/değişmiş değil: diff'teki her dosya ref'te yok
  for (const f of degisen) {
    let varMi = true;
    try { execFileSync("git", ["-C", DEPO, "cat-file", "-e", "origin/smc-editor-ai-cekirdek:" + f], { stdio: "ignore" }); } catch { varMi = false; }
    assert.equal(varMi, false, f + " ref'te var: mevcut dosya değişmiş");
  }
});

/* ---------- kaydedilmemiş elle değişiklikler + yaşam döngüsü ---------- */
test("elle kilit: kaydetmeden AI isteği → önce elle değişen öğe kilitlenir (gövdede kilit:true), AI onu ezmez; guncelle rozeti hemen kilitli gösterir", async () => {
  const yanit = { ok: true, kurgu: {
    klipler: [{ id: "k1", kaynak: "varlik:1", araliklar: [[0, 2]] }, { id: "k2", kaynak: "varlik:2", araliklar: [[0, 2]] }],
    metinler: [{ id: "m1", t_bas: 0, t_bit: 1, metin: "Selam" }, { id: "m2", t_bas: 2, t_bit: 3, metin: "Kilitli yazı" }] },
    kredi: { dusen: 5, bakiye: 0 }, _s: 200 };
  const a = kurulum({ proje: PROJE_AI(), istek: () => Promise.resolve(yanit) });
  // editör guncelle'yi çağırmadan (unutsa bile) elle değişiklik: m1 metni
  const j = a.st.proje.json, elle = kopya(j);
  elle.metinler[0].metin = "Elle yazdım";
  a.p.adim(j);
  a.st.proje = Object.assign({}, a.st.proje, { json: elle });
  a.q("eap-revize-not").value = "Kısalt";
  a.q("eap-duzelt").click(); await bekle();
  assert.equal(a.st.istekler.length, 1);
  const g = a.st.istekler[0].govde;
  assert.deepEqual(g.kurgu.metinler.map((m) => [m.id, !!m.kilit]), [["m1", true], ["m2", true]]);
  assert.deepEqual(a.st.yazilan.map((x) => x.neden), ["elle", "ai_revize"]);
  const y = a.st.yazilan.at(-1).yeni;
  assert.equal(y.metinler.find((m) => m.ai.id === "m1").metin, "Elle yazdım");
  assert.equal(y.metinler.find((m) => m.ai.id === "m1").ai.kilit, true);

  // guncelle: elle değişiklikten hemen sonra rozet kilitli görünür (kayıt beklenmez)
  const b = kurulum({ proje: PROJE_AI() });
  const once = b.st.proje.json, yeni = kopya(once);
  yeni.klipler[0].bit = 2.5;
  b.p.adim(once);
  b.st.proje = Object.assign({}, b.st.proje, { json: yeni });
  b.p.guncelle();
  assert.equal(b.st.yazilan.at(-1).neden, "elle");
  assert.equal(b.p.rozet(b.st.proje.json.klipler[0], "klip", 0).getAttribute("aria-pressed"), "true");
  assert.equal(b.q("eap-kilitsiz").textContent, PANEL.metin("tr", "kilitsiz", { n: 1 }));
  // ardından kaydetOncesi aynı json'u aynen döndürür (kilit zaten işlendi)
  assert.equal(b.p.kaydetOncesi(b.st.proje.json), b.st.proje.json);

  // kilit rozeti tıklaması da önce elle değişikliği işler: kayıtsız m1 düzenlemesi kaybolmaz, kilitlenir
  const c = kurulum({ proje: PROJE_AI() });
  const c0 = c.st.proje.json, c1 = kopya(c0);
  c1.metinler[0].metin = "Elle";
  c.p.adim(c0);
  c.st.proje = Object.assign({}, c.st.proje, { json: c1 });
  c.p.rozet(c.st.proje.json.klipler[0], "klip", 0).click();
  const son = c.st.yazilan.at(-1);
  assert.equal(son.neden, "kilit");
  assert.equal(son.yeni.klipler[0].ai.kilit, true);
  assert.equal(son.yeni.metinler[0].metin, "Elle");
  assert.equal(son.yeni.metinler[0].ai.kilit, true);
  assert.equal(c.p.kaydetOncesi(c.st.proje.json), c.st.proje.json);
});

test("eski: analiz sürerken proje değişirse istek hiç gitmez (kredi yok); kurgu gövdesi id ve sürümü aynı anlık görüntüden alır", async () => {
  const a = kurulum({ istek: () => Promise.resolve(KURGU_OK()) });
  a.p.ac(); a.q("eap-baslat").click();
  // analiz (async) bitmeden elle değişiklik
  a.st.proje = Object.assign({}, a.st.proje, { json: Object.assign({}, a.st.proje.json, { oran: "1:1" }) });
  await bekle(6);
  assert.equal(a.st.istekler.length, 0);
  assert.equal(a.st.yazilan.length, 0);
  assert.deepEqual(a.st.kredi, []); // istek gitmedi → bakiye okunmaz
  assert.ok(a.q("eap-dlg").tum("eap-hata")[0].textContent.length > 0);
  assert.equal(a.q("eap-baslat").disabled, false);
  // revize de aynı
  const b = kurulum({ proje: PROJE_AI(), istek: () => Promise.resolve({ _s: 500 }) });
  b.q("eap-revize-not").value = "Kısalt";
  b.q("eap-duzelt").click();
  b.st.proje = Object.assign({}, b.st.proje, { json: Object.assign({}, b.st.proje.json, { oran: "1:1" }) });
  await bekle(6);
  assert.equal(b.st.istekler.length, 0);
  // değişiklik yoksa: gövde surum'u ile yol id'si aynı proje anlık görüntüsünden
  const c = kurulum({ proje: Object.assign(PROJE_KULLANICI(), { id: 9, surum: 21 }), istek: () => Promise.resolve(KURGU_OK()) });
  c.p.ac(); c.q("eap-baslat").click(); await bekle(6);
  assert.equal(c.st.istekler.length, 1);
  assert.equal(c.st.istekler[0].yol, "/app/editor/9/ai");
  assert.equal(c.st.istekler[0].govde.surum, 21);
});

test("yaşam döngüsü: sifirla tabanı ve yığını sıfırlar; başka proje kilit üretmez; kaydedildi açık geçmişi yeniden okur; yokEt odağı kaldırılan düğmeye döndürmez", async () => {
  const a = kurulum({ proje: PROJE_AI() });
  const j = a.st.proje.json, yuklenen = kopya(j);
  yuklenen.metinler[0].metin = "Sunucudaki yeni hali";
  a.p.adim(j);
  // 409 → Yeniden yükle: editör projeyi sunucudan kurar ve sifirla çağırır
  a.st.proje = Object.assign({}, a.st.proje, { surum: 9, json: yuklenen });
  a.p.sifirla();
  assert.equal(a.p.durum().geri, false);
  assert.equal(a.p.kaydetOncesi(a.st.proje.json), a.st.proje.json); // yüklenen hal elle değişiklik sayılmaz
  assert.equal(a.st.yazilan.length, 0);
  // başka id'li proje açıldı (sifirla unutulsa bile) → karşılaştırma yapılmaz
  const b = kurulum({ proje: PROJE_AI() });
  const diger = PROJE_AI(); diger.id = 8; diger.json.metinler[0].metin = "Başka proje";
  b.st.proje = diger;
  b.p.guncelle();
  assert.equal(b.st.yazilan.length, 0);
  assert.equal(b.p.kaydetOncesi(b.st.proje.json), b.st.proje.json);
  // kaydedildi: geçmiş açıksa yeniden okunur, kapalıysa istek yok
  const c = kurulum({ istek: () => Promise.resolve({ gecmis: gecmisSatirlari(2), _s: 200 }) });
  c.p.kaydedildi(); await bekle();
  assert.equal(c.st.istekler.length, 0);
  c.q("eap-gecmis-ac").click(); await bekle();
  assert.equal(c.st.istekler.length, 1);
  c.p.kaydedildi(); await bekle();
  assert.equal(c.st.istekler.length, 2);
  assert.equal(c.st.istekler[1].yontem, "GET");
  // yokEt: pencere açıkken bile odak kaldırılan Kurgula düğmesine dönmez
  const d = kurulum();
  const odak = new E("button", d.d); d.d.body.appendChild(odak); odak.focus();
  d.q("eap-kurgula").click();
  assert.equal(d.q("eap-dlg").open, true);
  const kurgula = d.q("eap-kurgula");
  d.p.yokEt();
  assert.notEqual(d.d.activeElement, kurgula);
  assert.equal(d.kap.children.length, 0);
});

test("f9 (25.12): düzelt ai_bos { neden } → nedene göre ileti; 'AI düzeltmeyi hazırlıyor' durum satırı hata gelince temizlenir", async () => {
  for (const [neden, dil] of [["degismedi", "tr"], ["suzgec", "en"], [undefined, "tr"]]) {
    const yanit = { ok: false, error: "ai_bos", _s: 502, ...(neden && { neden }) };
    const b = kurulum({ dil, proje: PROJE_AI(), istek: () => Promise.resolve(yanit) });
    b.q("eap-revize-not").value = "Metinleri daha enerjik yap";
    b.q("eap-duzelt").click();
    assert.ok(b.q("eap-durum").textContent.length > 0, "istek sürerken durum satırı dolu");
    await bekle();
    assert.equal(b.st.yazilan.length, 0);
    const h = b.q("eap-revize").tum("eap-hata")[0];
    assert.equal(h.hidden, false);
    assert.equal(h.textContent, AI.hataMetin(yanit, dil, "revize"));
    if (neden) assert.notEqual(h.textContent, AI.hataMetin({ error: "ai_bos" }, dil, "revize"));
    else assert.equal(h.textContent, AI.M[dil].ai_bos_revize, "düzeltmede genel ileti 'isteğini' der (notunu değil)");
    assert.equal(b.q("eap-durum").textContent, "", "hata sonrası 'hazırlıyor' kalmaz");
  }
});

test("f10 inceleme (B2): sunucu başarılı ama yanıt uygulanamadı → durum satırı temizlenir, düşen kredi bakiyeye yansır, iade denmez", async () => {
  for (const dil of ["tr", "en"]) {
    const kredi = { dusen: 5, bakiye: 0 };
    // kilitli klibi olmayan AI kurgusu; yanıt yalnız projede olmayan kaynak döndürür → uygula'da klip kalmaz (yerel uygulanamadi)
    const proje = { id: 7, surum: 4, json: { surum: 1, oran: "9:16", klipler: [{ kaynak: "varlik:1", tur: "gorsel", bas: 0, bit: 3, ai: { id: "k1" } }], metinler: [] } };
    const yanit = { ok: true, kurgu: { klipler: [{ id: "x9", kaynak: "varlik:99", araliklar: [[0, 1]] }], metinler: [], gecisler: [] }, kredi, _s: 200 };
    const b = kurulum({ dil, proje, istek: () => Promise.resolve(yanit) });
    b.q("eap-revize-not").value = "Metinleri daha enerjik yap";
    b.q("eap-duzelt").click();
    await bekle();
    assert.equal(b.st.yazilan.length, 0, "proje değişmedi");
    assert.deepEqual(b.st.kredi, [kredi], "bakiye sunucunun döndürdüğü krediyle yenilendi");
    const h = b.q("eap-revize").tum("eap-hata")[0];
    assert.equal(h.hidden, false);
    assert.equal(h.textContent, AI.M[dil].uygulanamadi);
    assert.doesNotMatch(h.textContent, dil === "tr" ? /iade/ : /refund/);
    assert.equal(b.q("eap-durum").textContent, "", "'hazırlıyor' kalmaz");
  }
});
