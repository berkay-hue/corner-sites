// node --test src/studyo-gkux1.test.mjs — 25.12 Görsel ve karusel gkux1 [ortak: studyo-medya.js + studyo-kabuk.js] Geçmiş'ten taslak açma.
// D1: karusel taslağı (sunucuda platform 'video', meta.kind 'carousel') /gorsel?taslak= ile açılır; sahneler meta.media.scenes'ten ya da
//     generate.js draftBody gövdesinden çözülür, medya sonVer'e gider; q konu + meta'daki length/sector/tone ile dolar.
// D2: Video sayfasında sahneler ayrı ayrı gelir (tek boş sahneye yığılma yok), süre meta.length'ten sahnelere bölünür.
// Hata metni ikiye ayrıldı: başka aracın taslağı → "Bu taslak başka bir araçta üretildi." + o aracın bağlantısı (smc-hesap.js studyoHref
//     eşlemesi); bu sayfada çözülemeyen → "Taslak bu sayfada açılamadı" + ck-durum__kod.
// Y2: açılamayınca (bulunamadı, ağ hatası, çözülemedi) aynı kimlikli yerel son kopya açılır. Y3: yerelde daha yeni ve farklı son taslak
//     varsa Geçmiş'teki açılır + "Geri al" bildirimi; Geri al yerel taslağı ekrana ve kayda geri koyar.
// Kabuk fonksiyonları kaynaktan kesilip küçük sahte ortamda çalıştırılır (studyo-l14.test.mjs deseni); studyo-medya.js bütün olarak yüklenir.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";
import { registerHooks } from "node:module";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };
/* sunucunun gövde biçimi (generate.js draftBody) doğrudan kullanılır: istemci çözümü onunla eş kalır */
const { draftBody } = await import("./generate.js");

const S = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), "utf8");
const KABUK = oku("assets/studyo-kabuk.js");
const MEDYA = oku("assets/studyo-medya.js");
const HESAP = oku("assets/smc-hesap.js");

function kes(src, bas) {
  const i = src.indexOf("\n" + bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  const re = /\n(?=function |var |\/\*)/g;
  re.lastIndex = i + 1;
  const m = re.exec(src);
  return src.slice(i + 1, m ? m.index : src.length);
}

/* ---- studyo-medya.js: cfg.taslakCevir ---- */
function medyaCfg(mod = "gorsel", en = false) {
  let cfg = null;
  const kok = { getAttribute: (k) => (k === "data-mod" ? mod : null), dispatchEvent: () => true };
  const Studyo = {
    T: (tr, e) => (en ? e : tr), $: (s) => (s === "#studyo-medya" ? kok : null), el: () => ({}), dil: () => (en ? "en" : "tr"), depo: () => null,
    kaydet: (c) => { cfg = c; }, kopyala() {}, toast() {}, olay() {},
  };
  const ctx = { window: { Studyo }, document: { addEventListener() {} }, JSON, Number, String, Array, Math, Object };
  vm.createContext(ctx);
  vm.runInContext(MEDYA, ctx);
  assert.ok(cfg && typeof cfg.taslakCevir === "function", "cfg.taslakCevir yok");
  return cfg;
}
const D7 = {
  angle: "carousel", title: "Sepet terkini azaltmanın 7 yolu", caption: "Sepete ürün ekleyip çıkan 10 kişiden 7'si dönmüyor.\n\n#eticaret",
  scenes: [
    { text: "Sepet terkini *7 adımda* azalt", sub: "Kaydır, hepsini gör →", secs: 0 },
    { text: "Kargo ücretini *baştan* göster", sub: "Sürpriz maliyet — terkin bir numaralı nedeni.", secs: 0 },
    { text: "Bu listeyi *kaydet*", sub: "", secs: 0 },
  ],
};
const MEDIA = { template: "kart", aspect: "4:5", palette: "gece", caption: "Kayıttaki açıklama", photos: [{ k: "p1", src: "https://images.pexels.com/photos/1/a.jpeg" }],
  scenes: [{ text: "Medya 1", sub: "alt 1", secs: 0, foto: "p1" }, { text: "Medya 2", sub: "", secs: 0 }] };
const satir = (o = {}) => ({ id: 555, platform: "video", created_at: "2026-12-25 09:00:00", topic: "Sepet terki", body: draftBody(D7), meta: { kind: "carousel", tone: "samimi", lang: "tr", length: 10, sector: "eticaret" }, ...o });

test("D1 taslakCevir (Görsel): meta.media.scenes önce; yoksa draftBody gövdesi (ilk ' — ' ayırır, ilk boş satırdan sonrası açıklama)", () => {
  const c = medyaCfg("gorsel");
  const m = c.taslakCevir(satir({ meta: { kind: "carousel", media: MEDIA } }));
  assert.deepEqual(JSON.parse(JSON.stringify(m.scenes)), [{ text: "Medya 1", sub: "alt 1", secs: 0 }, { text: "Medya 2", sub: "", secs: 0 }]);
  assert.equal(m.caption, D7.caption, "gövdedeki tam açıklama (kayıttaki açıklamayı kurgu sonVer uygular)");
  const g = c.taslakCevir(satir());
  assert.equal(g.scenes.length, 3, "sahneler ayrı ayrı");
  assert.deepEqual(JSON.parse(JSON.stringify(g.scenes[1])), { text: "Kargo ücretini *baştan* göster", sub: "Sürpriz maliyet — terkin bir numaralı nedeni.", secs: 0 }, "yalnız ilk ' — ' ayırır");
  assert.deepEqual(JSON.parse(JSON.stringify(g.scenes[2])), { text: "Bu listeyi *kaydet*", sub: "", secs: 0 });
  assert.equal(g.caption, D7.caption, "açıklamadaki boş satırlar korunur");
  assert.equal(g.angle, "carousel");
  // meta JSON metni olarak da gelebilir; CRLF gövde
  assert.equal(c.taslakCevir(satir({ meta: JSON.stringify({ kind: "carousel" }), body: draftBody(D7).replace(/\n/g, "\r\n") })).scenes.length, 3);
  // medyasız ve açıklamasız gövde: kayıttaki açıklama yedek
  assert.equal(c.taslakCevir(satir({ body: "Tek sahne — alt", meta: { kind: "carousel", media: { scenes: [], caption: "yedek" } } })).caption, "yedek");
});

test("D1 taslakCevir: başka tür null (karusel ≠ video, instagram, kind'sız satır Görsel'in değil); sahnesiz gövde null", () => {
  const c = medyaCfg("gorsel");
  assert.equal(c.taslakCevir(satir({ meta: { kind: "video" } })), null);
  assert.equal(c.taslakCevir(satir({ meta: {} })), null, "kind'sız video satırı Kısa video'nun (studyoHref)");
  assert.equal(c.taslakCevir(satir({ platform: "instagram", meta: { kind: "carousel" } })), null);
  assert.equal(c.taslakCevir(satir({ body: "" })), null, "sahnesiz");
  assert.equal(c.taslakCevir(satir({ body: "\n\nyalnız açıklama" })), null, "sahnesiz, açıklamalı");
  assert.equal(c.taslakCevir(satir({ body: null })), null);
  assert.equal(c.taslakCevir(null), null);
});

test("D2 taslakCevir (Video): sahneler ayrı ayrı; süre meta.length'ten bölünür; kayıtlı sahne süresi korunur; kind'sız eski satır açılır", () => {
  const v = medyaCfg("video");
  const t = v.taslakCevir(satir({ id: 556, meta: { kind: "video", length: 30 } }));
  assert.equal(t.scenes.length, 3, "tek sahneye yığılma yok");
  assert.ok(t.scenes.every((s) => s.secs === 10), "30 sn / 3 sahne");
  assert.equal(t.angle, "video");
  assert.equal(v.taslakCevir(satir({ meta: { length: 15 } })).scenes.length, 3, "kind'sız satır Video'nun");
  assert.equal(v.taslakCevir(satir({ meta: { kind: "carousel" } })), null, "karusel Video sayfasında açılmaz");
  const k = v.taslakCevir(satir({ meta: { kind: "video", length: 60, media: { scenes: [{ text: "a", secs: 4 }, { text: "b", secs: 6 }] } } }));
  assert.deepEqual(k.scenes.map((s) => s.secs), [4, 6], "kurgudaki süreler");
  assert.ok(v.taslakCevir(satir({ meta: { kind: "video", length: 45 } })).scenes.every((s) => s.secs === 0), "bilinmeyen süre: kurgu varsayılanı");
});

test("D2 süre bölme (inceleme #5): yarım saniyelik adımlar, artan baştaki sahnelere; 7 sahnede toplam tam 15/30/60 sn", () => {
  const v = medyaCfg("video");
  const yedi = draftBody({ ...D7, scenes: Array.from({ length: 7 }, (_, i) => ({ text: "Sahne " + (i + 1), sub: "", secs: 0 })) });
  for (const len of [15, 30, 60]) {
    const sc = v.taslakCevir(satir({ body: yedi, meta: { kind: "video", length: len } })).scenes;
    assert.equal(sc.length, 7);
    assert.equal(sc.reduce((a, s) => a + s.secs, 0), len, len + " sn");
    assert.ok(sc.every((s) => (s.secs * 2) % 1 === 0), "0,5'in katları (kurgu kis() aynı değeri tutar)");
    assert.ok(sc[0].secs >= sc[6].secs && sc[0].secs - sc[6].secs <= 0.5);
  }
  assert.deepEqual([...v.taslakCevir(satir({ body: yedi, meta: { kind: "video", length: 30 } })).scenes.map((s) => s.secs)], [4.5, 4.5, 4.5, 4.5, 4, 4, 4]);
});

/* ---- studyo-kabuk.js: taslakAc ---- */
function eleman(tag) {
  const e = { tagName: tag, className: "", href: "", cocuk: [], attrs: {} };
  Object.defineProperty(e, "textContent", { get() { return e.cocuk.map((c) => (typeof c === "string" ? c : c.textContent)).join(""); }, set(v) { e.cocuk = v === "" ? [] : [String(v)]; } });
  Object.defineProperty(e, "firstChild", { get: () => e.cocuk[0] || null }); e.addEventListener = () => {}; e.setAttribute = (k, v) => { e.attrs[k] = String(v); };
  e.appendChild = (c) => { e.cocuk.push(c.metinDugumu != null ? c.metinDugumu : c); return c; };
  return e;
}
function kabukOrtam({ kind = "carousel", mod = "gorsel", en = false, toast = true, al, ls: ilk = {}, ornek = "", form = null } = {}) {
  const ls = new Map(Object.entries(ilk));
  const kayit = { uygula: [], durum: [], toast: [], kapat: 0, konuOlay: 0, odak: 0, sina: 0, yaz: 0 };
  const not = eleman("p"); not.hidden = true; not.id = "aktarim-not";
  const baslik = { focus() { kayit.odak++; belge.activeElement = baslik; } };
  const belge = { activeElement: null, createElement: eleman, createElementNS: (n, t) => eleman(t), createTextNode: (t) => ({ metinDugumu: t }) };
  const D = { mesgul: false, kartVar: false, view: "bos", sonKayit: null };
  const mcfg = medyaCfg(mod, en);
  const cfg = { kind, sonVer() {}, sonAl: () => ({ m: "sayfa" }), taslakCevir: mcfg.taslakCevir };
  const ck = toast ? { toast(o) { kayit.toast.push(o); const el = { isConnected: true }; return { el, kapat() { kayit.kapat++; el.isConnected = false; } }; } } : undefined;
  const konu = { value: "", focus() {}, dispatchEvent(e) { if (e.type === "input") kayit.konuOlay++; return true; } };
  const ctx = {
    D, cfg, EN: en, d: belge, form, NS: "svg", aktarimSinif: null, Event: class { constructor(t, o) { this.type = t; this.bubbles = !!(o && o.bubbles); } }, ORNEK_KIP: !!ornek, location: { hash: ornek, pathname: "/gorsel", search: "" }, JSON, Number, String, Array, Date, Math, isFinite,
    T: (tr, e) => (en ? e : tr), koruK: (k, f) => f(), azHareket: () => true, konu, KONU_MAX: 300, hesapYol: () => "/hesap/giris",
    localStorage: { getItem: (k) => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => ls.set(k, String(v)), removeItem: (k) => ls.delete(k) },
    window: { ck, ckOdak: null, innerWidth: 1280 },
    $: (s) => (s === "#aktarim-not" ? not : s === "#sonuc-baslik" ? baslik : null),
    al: al || (() => Promise.reject({ kod: "genel" })), oturumJeton: () => "tok", oturumSina: () => { kayit.sina++; },
    durum: (m) => kayit.durum.push(m),
    sonUygula: (k, tarih, sessiz, notMetin) => { kayit.uygula.push({ k: JSON.parse(JSON.stringify(k)), sessiz: !!sessiz, not: notMetin || "" }); D.sonKayit = k; D.kartVar = true; D.view = "sonuc"; return true; },
  };
  const kod = ["function el(", "function depo(", "function dilAl(", "var SON_GUN=", "function sonAnah(", "function jsonOku(", "function sonAcik(", "function sonMedya(",
    "var sonDonuk=", "function sonYaz(", "function sonOku(", "function urlTaslakSil(", "function uyariSimge(", "function aktarimUst(", "function aktarimNot(", "function aktarimDuyur(", "function aktarimBitir(", "function aktarimBirak(", "function baslikOdak(", "var ARAC=", "function aracKind(", "function taslakMetaAl(", "function taslakArac(", "function formMeta(", "function konuYaz(", "function secili(", "var formIz=", "function formImza(", "function formDegisti(", "var FORM_AYAR=", "function formFark(", "function formAyar(", "function odakSonuca(", "function sonYedek(",
    "function taslakAcilamadi(", "function medyaKapsar(", "function sonFarkli(", "function baslikOdak(", "var gecBek=", "function gecBekBitir(", "function gecmisGeriAl(", "function taslakAc(", "function medyaYerel("].map((b) => kes(KABUK, b)).join("\n");
  vm.createContext(ctx);
  vm.runInContext(kod + "\nthis.f={taslakAc:taslakAc,taslakArac:taslakArac,ARAC:ARAC,gecBekBitir:gecBekBitir};", ctx);
  const ac = async (id) => { ctx.f.taslakAc(id); for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r)); };
  /* kv2ux9: not kit yapısında: simge + ck-uyari__govde > (ck-uyari__metin, ck-durum__kod, ck-uyari__eylem > düğme) */
  const govde = () => { const g = not.cocuk.find((c) => c.className === "ck-uyari__govde"); return g ? g.cocuk : []; };
  const notMetin = () => govde().filter((c) => c.className === "ck-uyari__metin").map((c) => c.textContent).join("");
  const notOgeler = () => govde().flatMap((c) => (c.className === "ck-uyari__eylem" ? c.cocuk : c.className === "ck-uyari__metin" ? [] : [c])).map((c) => ({ tag: c.tagName, cls: c.className, metin: c.textContent, href: c.href }));
  return { ctx, D, f: ctx.f, ls, kayit, not, konu, baslik, ac, notMetin, notOgeler, son: () => JSON.parse(ls.get("studyo-son-" + kind) || "null") };
}
/* sahte form: radyo grupları (length / sector / tone) */
function sahteForm(gruplar) {
  const r = [], olay = [];
  for (const [ad, degerler, secili, kilit = []] of gruplar) for (const v of degerler) {
    const x = { name: ad, value: v, c: v === secili, disabled: false, aria: kilit.includes(v) ? "true" : null, getAttribute(k) { return k === "aria-disabled" ? this.aria : null; } };
    Object.defineProperty(x, "checked", { get() { return x.c; }, set(b) { if (b) r.forEach((y) => { if (y.name === ad) y.c = false; }); x.c = !!b; } });
    r.push(x);
  }
  return { r, olay, firstElementChild: null, insertBefore() {}, querySelectorAll(sel) { const m = sel.match(/name="([^"]+)"/); return r.filter((x) => x.name === m[1]); }, dispatchEvent(e) { olay.push(e.type + (e.bubbles ? "+" : "")); return true; },
    secili: (ad) => (r.find((x) => x.name === ad && x.checked) || {}).value };
}
const tamam = (x) => () => Promise.resolve({ ok: true, draft: x });
const yerel = (id, ts, ek = {}) => JSON.stringify({ v: 1, ts, lang: "tr", r: { drafts: [{ angle: "carousel", title: "Yerel", caption: "y", scenes: [{ text: "Yerel 1", sub: "", secs: 0 }] }], draft_ids: [id] }, q: { topic: "Yerel konu" }, media: { yer: 1 }, ...ek });

test("D1 kabuk: karusel taslağı Görsel'de açılır; medya meta.media'dan, q konu + length/sector/tone (pickMeta); kayıt yazılır, not yok", async () => {
  const o = kabukOrtam({ al: tamam(satir({ meta: { kind: "carousel", tone: "samimi", lang: "tr", length: 10, sector: "eticaret", style: true, media: MEDIA } })) });
  await o.ac("555");
  assert.equal(o.kayit.uygula.length, 1);
  const { k, sessiz } = o.kayit.uygula[0];
  assert.equal(sessiz, false, "yerelde başka taslak yok: sonUygula kendi duyurusunu yapar");
  assert.equal(k.r.drafts[0].scenes.length, 2, "kurgudaki sahneler");
  assert.deepEqual(k.r.draft_ids, [555]);
  assert.deepEqual(k.media, MEDIA, "medya sonVer'e (sonUygula k.media)");
  assert.deepEqual(k.q, { topic: "Sepet terki", length: 10, sector: "eticaret", tone: "samimi" }, "yalnız sonKaydet alanları; style/lang girmez");
  assert.equal(o.not.hidden, true, "hata notu yok");
  assert.equal(o.son().r.draft_ids[0], 555, "sonYaz");
  assert.equal(o.kayit.toast.length, 0);
  assert.equal(o.konu.value, "Sepet terki", "konu formda da yazılır (brif ile form aynı konu)");
  assert.equal(o.kayit.konuOlay, 1, "input olayı: sayaç + brif yenilenir");
  // medyasız: gövdeden; yerel medya kopyası (studyo-medya-<id>) yedek
  const p = kabukOrtam({ al: tamam(satir()), ls: { "studyo-medya-555": JSON.stringify({ yerelMedya: 1 }) } });
  await p.ac("555");
  assert.equal(p.kayit.uygula[0].k.r.drafts[0].scenes.length, 3);
  assert.deepEqual(p.kayit.uygula[0].k.media, { yerelMedya: 1 });
});

test("D1 q → form: taslağın slayt sayısı, sektör ve tonu formda da seçilir (tek change olayı); eşi olmayan / kilitli seçenek atlanır", async () => {
  const f = sahteForm([["length", ["5", "7", "10"], "7"], ["sector", ["Genel", "E-ticaret"], "Genel"], ["tone", ["samimi", "profesyonel"], "samimi"]]);
  const o = kabukOrtam({ form: f, al: tamam(satir({ meta: { kind: "carousel", length: "10", sector: "E-ticaret", tone: "profesyonel" } })) });
  await o.ac("555");
  assert.deepEqual([f.secili("length"), f.secili("sector"), f.secili("tone")], ["10", "E-ticaret", "profesyonel"]);
  assert.deepEqual(f.olay, ["change+"], "brif + özet bir kez yenilenir");
  const g = sahteForm([["length", ["5", "7", "10"], "7", ["10"]], ["sector", ["Genel"], "Genel"]]);
  const p = kabukOrtam({ form: g, al: tamam(satir({ meta: { kind: "carousel", length: "10", sector: "Diğer", tone: "samimi" } })) });
  await p.ac("555");
  assert.deepEqual([g.secili("length"), g.secili("sector")], ["7", "Genel"], "kilitli 10 ve formda olmayan sektör seçilmez");
  assert.deepEqual(g.olay, [], "değişiklik yoksa olay yok");
  // Geri al: yerel taslağın ayarları geri gelir
  const h = sahteForm([["length", ["5", "7", "10"], "7"]]);
  const y = kabukOrtam({ form: h, al: tamam(satir({ meta: { kind: "carousel", length: "10" } })), ls: { "studyo-son-carousel": yerel(777, Date.now() - 6e4, { q: { topic: "Y", length: "5" } }) } });
  await y.ac("555");
  assert.equal(h.secili("length"), "10");
  y.kayit.toast[0].eylemFn();
  assert.equal(h.secili("length"), "5");
});

test("D2 kabuk: Video sayfasında video taslağı sahneleriyle açılır (tek boş sahne yok); q.length 30 kurgu hedefine gider", async () => {
  const o = kabukOrtam({ kind: "video", mod: "video", al: tamam(satir({ id: 556, meta: { kind: "video", length: 30, tone: "samimi" } })) });
  await o.ac("556");
  const k = o.kayit.uygula[0].k;
  assert.equal(k.r.drafts[0].scenes.length, 3);
  assert.equal(k.q.length, 30);
  assert.equal(o.not.hidden, true);
});

test("D1 başka araç: not + o aracın bağlantısı (studyoHref eşlemesi, TR/EN, #ornek korunur); kod yok", async () => {
  const o = kabukOrtam({ al: tamam(satir({ id: 556, meta: { kind: "video" } })) });
  await o.ac("556");
  assert.equal(o.kayit.uygula.length, 0);
  assert.equal(o.not.hidden, false);
  assert.equal(o.notMetin(), "Bu taslak başka bir araçta üretildi.");
  assert.deepEqual(o.notOgeler(), [{ tag: "a", cls: "btn btn-cizgi btn-kucuk", metin: "Kısa video aracında aç", href: "/video?taslak=556" }]);
  assert.deepEqual(o.kayit.durum, ["Bu taslak başka bir araçta üretildi. Kısa video aracında aç."], "ekran okuyucuya da duyurulur (inceleme #6)");
  assert.equal(o.konu.value, "", "açılmayan taslak formu değiştirmez");
  const v = kabukOrtam({ kind: "video", mod: "video", en: true, ornek: "#ornek", al: tamam(satir()) });
  await v.ac("555");
  assert.equal(v.notMetin(), "This draft was made with another tool.");
  assert.deepEqual(v.notOgeler(), [{ tag: "a", cls: "btn btn-cizgi btn-kucuk", metin: "Open it in Images & carousels", href: "/en/visual?taslak=555#ornek" }]);
  const r = kabukOrtam({ al: tamam(satir({ platform: "instagram", meta: { kind: "reels" } })) });
  await r.ac("555");
  assert.equal(r.notOgeler()[0].href, "/reels-kanca-uretici?taslak=555");
  // başka aracın taslağında yerel kopya denenmez
  const y = kabukOrtam({ al: tamam(satir({ id: 556, meta: { kind: "video" } })), ls: { "studyo-son-carousel": yerel(556, Date.now() - 6e4) } });
  await y.ac("556");
  assert.equal(y.kayit.uygula.length, 0);
});

test("D1 eşleme smc-hesap.js studyoHref / STUDYO ile aynı (yol + tür)", () => {
  const o = kabukOrtam();
  const st = new Function(kes(HESAP, "var STUDYO=") + "\nreturn STUDYO;")();
  const harita = { linkedin: "linkedin", blog: "blog", video: "video", gorsel: "gorsel", ig: "ig", reels: "reels" };
  for (const [a, b] of Object.entries(harita)) assert.deepEqual([o.f.ARAC[a][0], o.f.ARAC[a][1]], st[b], a);
  const ta = (p, kind) => o.f.taslakArac({ platform: p, meta: kind == null ? {} : { kind } });
  assert.deepEqual([ta("video", "carousel"), ta("video", "video"), ta("video"), ta("instagram", "reels"), ta("instagram", "caption"), ta("instagram"), ta("instagram", "x"), ta("linkedin"), ta("blog"), ta("x")],
    ["gorsel", "video", "video", "reels", "ig", "ig", "", "linkedin", "blog", ""]);
});

test("D1 açılamadı: bu sayfanın türü ama çözülemiyor ya da gövde yok → 'Taslak bu sayfada açılamadı' + ck-durum__kod (TR/EN)", async () => {
  const o = kabukOrtam({ al: tamam(satir({ body: "" })) });
  await o.ac("555");
  assert.equal(o.notMetin(), "Taslak bu sayfada açılamadı");
  assert.deepEqual(o.notOgeler(), [{ tag: "span", cls: "ck-durum__kod", metin: "Kod: format", href: "" }, { tag: "a", cls: "btn btn-cizgi btn-kucuk", metin: "Geçmişi aç", href: "/hesap/gecmis" }], "neden, kod, sonra tek eylem: Geçmiş (inceleme #8; sıra kv2ux9)");
  assert.deepEqual(o.kayit.durum, ["Taslak bu sayfada açılamadı"]);
  const e = kabukOrtam({ en: true, al: () => Promise.resolve({ ok: true, draft: { id: 555 } }) });
  await e.ac("555");
  assert.equal(e.notMetin(), "The draft couldn’t be opened on this page");
  assert.deepEqual(e.notOgeler().map((x) => x.metin + "|" + x.href), ["Code: format|", "Open History|/en/hesap/history"]);
});

test("Y2 yedek: bulunamadı / ağ hatası / çözülemedi → aynı kimlikli yerel son kopya açılır (sessiz + kendi notu); başka kimlik açılmaz", async () => {
  const YN = "Geçmiş’teki taslak açılamadı; bu tarayıcıdaki son kopyası açıldı.";
  for (const al of [() => Promise.reject({ kod: "not_found", status: 404 }), () => Promise.reject({ kod: "genel" }), tamam(satir({ body: "" }))]) {
    const o = kabukOrtam({ al, ls: { "studyo-son-carousel": yerel(555, Date.now() - 3600e3) } });
    await o.ac("555");
    assert.equal(o.kayit.uygula.length, 1);
    assert.equal(o.kayit.uygula[0].sessiz, true);
    assert.equal(o.kayit.uygula[0].k.r.drafts[0].title, "Yerel");
    assert.equal(o.kayit.uygula[0].not, YN, "not sonuç başlığının altındaki satırda (sonNot): gören kullanıcı da okur (inceleme #3)");
    assert.equal(o.not.hidden, true, "kapalı çekmecedeki #aktarim-not kullanılmaz");
    assert.deepEqual(o.kayit.durum, [YN], "tek duyuru");
    assert.equal(o.konu.value, "Yerel konu", "yerel kopyanın konusu formda");
  }
  const b = kabukOrtam({ al: () => Promise.reject({ kod: "not_found" }), ls: { "studyo-son-carousel": yerel(777, Date.now() - 3600e3) } });
  await b.ac("555");
  assert.equal(b.kayit.uygula.length, 0);
  assert.equal(b.notMetin(), "Taslak bulunamadı ya da 3 günlük saklama süresi doldu.");
  const g = kabukOrtam({ al: () => Promise.reject({ kod: "genel" }) });
  await g.ac("555");
  assert.equal(g.notMetin(), "Taslak şu an açılamadı. Bağlantını kontrol edip yeniden dene.");
  assert.deepEqual(g.notOgeler().map((x) => x.tag + "|" + x.metin), ["button|Yeniden dene"], "li2ux10 (CK-21)");
  // oturum kapandıysa yedek yok: giriş bağlantısı
  const a = kabukOrtam({ al: () => Promise.reject({ kod: "auth" }), ls: { "studyo-son-carousel": yerel(555, Date.now() - 3600e3) } });
  await a.ac("555");
  assert.equal(a.kayit.uygula.length, 0);
  assert.equal(a.kayit.sina, 1);
  assert.equal(a.notOgeler()[0].metin, "Giriş yap");
  // üretim sürerken yedek uygulanmaz
  const m = kabukOrtam({ al: () => Promise.reject({ kod: "not_found" }), ls: { "studyo-son-carousel": yerel(555, Date.now() - 3600e3) } });
  m.D.mesgul = true; await m.ac("555");
  assert.equal(m.kayit.uygula.length, 0);
  // EN
  const e = kabukOrtam({ en: true, al: () => Promise.reject({ kod: "not_found" }), ls: { "studyo-son-carousel": yerel(555, Date.now() - 3600e3).replace('"lang":"tr"', '"lang":"en"') } });
  await e.ac("555");
  assert.equal(e.kayit.uygula[0].not, "The draft from your History couldn’t be opened; the last copy in this browser was opened instead.");
});

test("Y3: yerelde daha yeni ve farklı son taslak → Geçmiş'teki açılır + 'Geri al' bildirimi (sessiz); Geri al yereli ekrana ve kayda koyar", async () => {
  const o = kabukOrtam({ al: tamam(satir({ meta: { kind: "carousel", media: MEDIA } })), ls: { "studyo-son-carousel": yerel(777, Date.now() - 6e4) } });
  await o.ac("555");
  assert.equal(o.kayit.uygula.length, 1);
  assert.equal(o.kayit.uygula[0].sessiz, true, "bildirim kendi canlı bölgesi; durum yazılmaz");
  assert.equal(o.son().r.draft_ids[0], 555, "açılış hemen uygulanır");
  assert.equal(o.kayit.toast.length, 1);
  assert.equal(o.kayit.toast[0].metin, "Geçmiş’teki taslak açıldı.");
  assert.equal(o.kayit.toast[0].eylem, "Geri al");
  assert.deepEqual(o.kayit.durum, []);
  o.kayit.toast[0].eylemFn();
  assert.equal(o.kayit.uygula.length, 2);
  assert.deepEqual(o.kayit.uygula[1].k.r.draft_ids, [777]);
  assert.deepEqual(o.son().r.draft_ids, [777], "kayıt yerel taslağa döner");
  assert.deepEqual(o.son().media, { yer: 1 }, "yerel medya sayfadan yeniden okunmaz");
  assert.equal(o.kayit.odak, 1, "odak sonuç başlığına");
  assert.equal(o.kayit.toast[0].odakGeri, o.baslik, "kapatınca odak sonuç başlığına (inceleme #4; #konu kapalı çekmecede)");
  assert.equal(o.konu.value, "Yerel konu", "Geri al konuyu da geri yazar (inceleme #2)");
  // Geri al üretim sürerken bir şey yapmaz
  const p = kabukOrtam({ al: tamam(satir()), ls: { "studyo-son-carousel": yerel(777, Date.now() - 6e4) } });
  await p.ac("555"); p.D.mesgul = true; p.kayit.toast[0].eylemFn();
  assert.equal(p.kayit.uygula.length, 1);
  assert.deepEqual(p.son().r.draft_ids, [555]);
});

test("Y3 eski Geri al (inceleme #1): sonra gelen sonucun üstüne yazmaz; yeni üretim / Temizle / düzenleme bildirimi kapatır", async () => {
  // bildirim açıkken yeni sonuç geldi (D.sonKayit değişti): Geri al hiçbir şey yapmaz
  const o = kabukOrtam({ al: tamam(satir()), ls: { "studyo-son-carousel": yerel(777, Date.now() - 6e4) } });
  await o.ac("555");
  const yeni = { v: 1, ts: Date.now(), lang: "tr", r: { drafts: [{ title: "Yeni" }], draft_ids: [999] }, q: { topic: "Yeni" }, media: null };
  o.D.sonKayit = yeni; o.ls.set("studyo-son-carousel", JSON.stringify(yeni));
  o.kayit.toast[0].eylemFn();
  assert.equal(o.kayit.uygula.length, 1, "yerel taslak geri gelmez");
  assert.deepEqual(o.son().r.draft_ids, [999], "yeni sonucun kaydı durur");
  // gecBekBitir (yeni üretim, Temizle, Yeni taslak, sonuçta düzenleme, sayfadan çıkış) bildirimi kapatır; sonra Geri al etkisiz
  const p = kabukOrtam({ al: tamam(satir()), ls: { "studyo-son-carousel": yerel(777, Date.now() - 6e4) } });
  await p.ac("555");
  p.f.gecBekBitir();
  assert.equal(p.kayit.kapat, 1);
  p.kayit.toast[0].eylemFn();
  assert.equal(p.kayit.uygula.length, 1);
  assert.deepEqual(p.son().r.draft_ids, [555]);
  // ikinci açılış öncekini kapatır
  const z = kabukOrtam({ al: tamam(satir()), ls: { "studyo-son-carousel": yerel(777, Date.now() - 6e4) } });
  await z.ac("555");
  z.D.kartVar = false; z.ctx.f.taslakAc("555", true); for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r));
  assert.equal(z.kayit.kapat, 1, "zorla açılış önceki bildirimi kapatır");
});

test("kaynak (inceleme #1): bildirim yeni üretimde, Temizle'de, Yeni taslak'ta, sonuçta düzenlemede ve sayfadan çıkışta kapanır", () => {
  assert.ok(/sonBekBitir\(false\);gecBekBitir\(\);uretMesgul\(true\)/.test(KABUK), "yukle başı");
  assert.ok(/pagehide',function\(\)\{sonBekBitir\(false\);gecBekBitir\(\)\}/.test(KABUK), "pagehide");
  assert.ok(/function sonTemizle\(\)\{[\s\S]{0,200}gecBekBitir\(\)/.test(KABUK), "Temizle");
  assert.ok(/\$\('#yeni-taslak'\);if\(yd\)yd\.addEventListener\('click',function\(\)\{gecBekBitir\(\);/.test(KABUK), "Yeni taslak");
  assert.ok(/\$\('#d-sonuc'\);if\(ds\)ds\.addEventListener\('input',gecBekBitir,true\)/.test(KABUK), "sonuçta düzenleme");
  assert.ok(/function sonUygula\(k,tarih,sessiz,notMetin\)[\s\S]{0,600}sonNot\(sonTarih\(tarih\),notMetin\)/.test(KABUK), "Y2 notu sonNot satırına");
});

test("Y3 bildirim yok: yerel daha eski, aynı taslak aynı kurgu, kit bildirimi yok (eski davranış), zorla açılış", async () => {
  const eski = kabukOrtam({ al: tamam(satir()), ls: { "studyo-son-carousel": yerel(777, Date.parse("2026-12-25T08:00:00Z")) } });
  await eski.ac("555");
  assert.equal(eski.kayit.toast.length, 0);
  const ayni = kabukOrtam({ al: tamam(satir({ meta: { kind: "carousel", media: MEDIA } })), ls: { "studyo-son-carousel": yerel(555, Date.now(), { media: MEDIA }) } });
  await ayni.ac("555");
  assert.equal(ayni.kayit.toast.length, 0, "aynı taslak, aynı kurgu");
  const farkli = kabukOrtam({ al: tamam(satir({ meta: { kind: "carousel", media: MEDIA } })), ls: { "studyo-son-carousel": yerel(555, Date.now(), { media: { yerelDuzen: 1 } }) } });
  await farkli.ac("555");
  assert.equal(farkli.kayit.toast.length, 1, "aynı taslağın yerelde farklı kurgusu");
  const yok = kabukOrtam({ toast: false, al: tamam(satir()), ls: { "studyo-son-carousel": yerel(777, Date.now() - 6e4) } });
  await yok.ac("555");
  assert.equal(yok.kayit.uygula[0].sessiz, false, "bildirim yoksa sonUygula duyurur");
  const z = kabukOrtam({ al: tamam(satir()), ls: { "studyo-son-carousel": yerel(777, Date.now() - 6e4) } });
  z.ctx.f.taslakAc("555", true); for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r));
  assert.equal(z.kayit.toast.length, 0, "zorla (blog bekleyen) bildirimsiz");
});

test("kaynak: gkux1 bölümlerinde satır içi stil, HTML dizesi ve innerHTML yok; Geri al kalıbı sonTemizle ile aynı (ck.toast eylem)", () => {
  const k = ["var ARAC=", "function aracKind(", "function taslakArac(", "function formMeta(", "function konuYaz(", "var FORM_AYAR=", "function formFark(", "function formAyar(", "function odakSonuca(", "function sonYedek(", "function taslakAcilamadi(", "function medyaKapsar(", "function sonFarkli(", "var gecBek=", "function gecBekBitir(", "function gecmisGeriAl(", "function taslakAc(", "function uyariSimge(", "function aktarimUst(", "function aktarimNot("].map((b) => kes(KABUK, b)).join("\n");
  const m = kes(MEDYA, "function taslakCevir(");
  for (const s of [k, m]) { assert.ok(!/\.style\b|innerHTML|insertAdjacentHTML|<[a-z]+[\s>]/i.test(s), "stil/HTML"); }
  assert.ok(/ck\.toast\(\{metin:T\('Geçmiş’teki taslak açıldı\.'.*eylem:T\('Geri al','Undo'\)/.test(k));
  assert.ok(/taslakCevir:taslakCevir/.test(MEDYA));
});

test("?v: studyo-kabuk.js f46 her stüdyo HTML'sinde (TR + en/), studyo-medya.js ap17 Görsel + Video (TR + EN); eski sürüm yok", () => {
  const html = [];
  const gez = (d) => { for (const a of readdirSync(new URL(d, S))) { const p = d + a; if (statSync(new URL(p, S)).isDirectory()) { if (!/^(kit|assets|\.)/.test(a)) gez(p + "/"); } else if (a.endsWith(".html")) html.push(p); } };
  gez("");
  const say = { kabuk: 0, medya: 0 }, medyaSayfa = [];
  for (const p of html) {
    const h = oku(p);
    for (const x of h.match(/\/assets\/studyo-kabuk\.js\?v=[A-Za-z0-9]+/g) || []) { assert.equal(x, "/assets/studyo-kabuk.js?v=f79", p); say.kabuk++; }
    for (const x of h.match(/\/assets\/studyo-medya\.js\?v=[A-Za-z0-9]+/g) || []) { assert.equal(x, "/assets/studyo-medya.js?v=ap29", p); say.medya++; medyaSayfa.push(p); }
  }
  assert.deepEqual(say, { kabuk: 20, medya: 4 });
  assert.deepEqual(medyaSayfa.sort(), ["en/video.html", "en/visual.html", "gorsel.html", "video.html"]);
});
