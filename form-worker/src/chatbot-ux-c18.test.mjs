// node --test src/chatbot-ux-c18.test.mjs — Chatbot UX C18 Lead'ler ve İstatistik (cbux YOL §1 C18): yalnız dosya okur, ağ/gerçek DOM
// yok. Her madde bir test: C3-1 lead tablosu kit ck-tablo--kart (ana satır ad/e-posta, ikincil kanal · zaman, e-posta/telefon satır
// bağlantısı, boş hücre gizli; eski data-et kart düzeni kalktı); silince odak (sonraki lead / liste başlığı); C4-1 ck-kpi-grup 4 ana
// KPI + tek satır ikincil metin, C8 kancası kapalı; C4-3 Y ekseni en yüksek değer + "Tablo olarak göster" + nötr seriler (amber/ok/warn
// yok); C4-4 Cevaplanamayan sorular KPI'ların hemen altında, başlıkta sayı, kartlar üstten hizalı; Y4 forced-colors; değişmeyenler; ?v.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const oku = p => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const CSS = oku("assets/chatbot.css");
const JS = oku("assets/chatbot.js");
const TR = oku("chatbot.html");
const EN = oku("en/chatbot.html");
const KURAL = CSS.replace(/\/\*[\s\S]*?\*\//g, "");
const KOD = JS.replace(/\/\*[\s\S]*?\*\//g, "");
const fonk = (ad) => {
  const m = JS.match(new RegExp(`\\n  function ${ad}\\([\\s\\S]*?\\n  (?=function |/\\*|window\\.|var )`));
  assert.ok(m, ad + " bulunamadı");
  return m[0];
};
const blok = (bas) => {
  const out = []; let i = 0;
  while ((i = KURAL.indexOf(bas + "{", i)) >= 0) {
    let j = i + (bas + "{").length, d = 1; const b = j;
    while (d && j < KURAL.length) { if (KURAL[j] === "{") d++; else if (KURAL[j] === "}") d--; j++; }
    out.push(KURAL.slice(b, j - 1)); i = j;
  }
  return out.join("\n");
};
const Tf = (en) => (tr, e) => (en ? e : tr);
const fF = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] != null ? String(p[k]) : m));

/* küçük sahte DOM: sınıf/öznitelik/çocuk tutar; sinif() alt ağaçta arar */
function sahteDom() {
  const el = (tag, at, c) => {
    const e = { tag, at: at || {}, c: [], attrs: {}, olay: {}, stil: {},
      style: { setProperty(k, v) { e.stil[k] = v; } },
      get className() { return this.attrs.class || ""; },
      get textContent() { return (this.at.text || "") + this.c.map(x => (typeof x === "string" ? x : (x && x.textContent) || "")).join(""); },
      appendChild(x) { this.c.push(x); return x; },
      setAttribute(a, v) { this.attrs[a] = String(v); }, removeAttribute(a) { delete this.attrs[a]; },
      getAttribute(a) { return a in this.attrs ? this.attrs[a] : null; }, hasAttribute(a) { return a in this.attrs; },
      addEventListener(t, fn) { (this.olay[t] = this.olay[t] || []).push(fn); },
      focus() { odak.el = e; },
      sinif(s) { return bul(e, x => typeof x === "object" && (" " + (x.attrs.class || "") + " ").includes(" " + s + " ")); },
      etiket(t) { return bul(e, x => typeof x === "object" && x.tag === t); } };
    for (const [k, v] of Object.entries(e.at)) if (k !== "text" && v != null) e.attrs[k] = String(v);
    (c || []).flat().forEach(x => { if (x != null && x !== false) e.c.push(x); });
    return e;
  };
  const odak = { el: null };
  const bul = (e, ok) => { const l = []; const gez = (x) => { if (!x || typeof x !== "object") return; if (x !== e && ok(x)) l.push(x); (x.c || []).forEach(gez); }; gez(e); return l; };
  const h = (tag, at, ...c) => el(tag, at, c);
  const bosalt = (e) => { e.c = []; };
  const ikon = (ad) => el("svg", { class: "cb-ikon", "data-ikon": ad }, []);
  const sr = (t) => el("span", { class: "sr", text: t }, []);
  const dugme = (cls, metin, fn, o) => { const b = el("button", { class: "btn " + cls }, [o && o.ik ? ikon(o.ik) : null, metin]); b.fn = fn; return b; };
  const ikonDugme = (ik, ad, fn, ek) => { const b = el("button", { class: "cb-ikon-d" + (ek ? " " + ek : ""), "aria-label": ad }, [ikon(ik)]); b.fn = fn; return b; };
  let n = 0; const yid = (p) => "cb-" + p + "-" + (++n);
  return { h, bosalt, ikon, sr, dugme, ikonDugme, yid, odak, el };
}

/* ---------- C3-1: lead tablosu ---------- */
function leadOrtam({ en = false, leadler } = {}) {
  const D = sahteDom();
  const R = { leadKap: D.h("div"), leadDaha: D.h("div"), leadToplam: D.h("span", { class: "ipucu" }) };
  const S = { gelen: { leadler, leadToplam: leadler.length, leadDurum: "", leadDevam: false }, bot: { id: 5 }, tas: {} };
  const ctx = { ...D, R, S, T: Tf(en), f: fF, sayi: String, zaman: (s) => "Z(" + s + ")", durumCiz: () => {}, istek: () => new Promise(() => {}),
    canliDuyur() {}, eylemHata() {}, gelenRozetler() {}, onayla() {}, api: { mesgul: () => () => {} }, geriBildir() {}, leadSilOdak() {},
    leadKonusmaAc() {}, testCekmeceAc() {}, leadIskelet() {}, leadYukle() {} };
  const ad = Object.keys(ctx);
  const ciz = new Function(...ad, fonk("leadTabloCiz") + fonk("leadBag") + "\nreturn leadTabloCiz;")(...ad.map(k => ctx[k]));
  ciz();
  return { R, D };
}
const LEADLER = () => [
  { id: 1, ad: "Ayşe Y.", eposta: "ayse@ornek.com", telefon: "+90 555 000 00 00", notu: "Toptan fiyat istiyorum.", kanal: "web", created_at: "2026-12-23 10:00:00", durum: "yeni", konusma_id: 7 },
  { id: 2, ad: "", eposta: "mert@ornek.com", telefon: "", notu: "", kanal: "ig", created_at: "2026-12-21 10:00:00", durum: "islendi", konusma_id: null },
];

test("C3-1: lead tablosu kit ck-tablo--kart — ana hücre ad (yoksa e-posta) + ikincil 'kanal · zaman'; beş sütun (Ad · Durum · İletişim · Not · eylem), her hücrede data-etiket", () => {
  const { R } = leadOrtam({ leadler: LEADLER() });
  const tab = R.leadKap.c[0];
  assert.equal(tab.className, "cb-tablo cb-lead-tablo ck-tablo ck-tablo--kart");
  const th = tab.etiket("th");
  assert.deepEqual(th.map(x => x.textContent), ["Ad", "Durum", "İletişim", "Not", "İşlem"], "inceleme 3: DOM sırası kartın görsel sırası");
  assert.equal(th[4].c[0].className, "sr", "eylem sütun başlığı görsel olarak gizli");
  const tr = tab.etiket("tbody")[0].c;
  assert.equal(tr.length, 2);
  const [ana1, durum1, ilet1, not1, eylem1] = tr[0].c;
  assert.equal(ana1.className, "ck-tablo__ana cb-td-ad");
  assert.equal(ana1.sinif("cb-lead-ad")[0].textContent, "Ayşe Y.");
  assert.equal(ana1.sinif("ck-tablo__ikincil")[0].textContent, "Web · Z(2026-12-23 10:00:00)");
  assert.equal(eylem1.className, "ck-tablo__eylem cb-td-sil");
  assert.equal(durum1.className, "cb-td-durum");
  assert.equal(ilet1.className, "cb-td-ilet");
  assert.equal(not1.sinif("cb-not-m")[0].textContent, "Toptan fiyat istiyorum.");
  for (const td of tr[0].c.slice(0, 4)) assert.ok(td.getAttribute("data-etiket"), "data-etiket: " + td.className);
  assert.equal(tr[0].getAttribute("data-lead"), "1");
  // ikinci lead: ad yok → ana satır e-posta; Instagram kanalı
  const ana2 = tr[1].c[0];
  assert.equal(ana2.sinif("cb-lead-ad")[0].textContent, "mert@ornek.com");
  assert.equal(ana2.sinif("ck-tablo__ikincil")[0].textContent, "Instagram · Z(2026-12-21 10:00:00)");
  // eski kart düzeni: data-et yok, ckKartTablo çağrısı yok (kart kipi ≤700 CSS'te)
  const t = fonk("leadTabloCiz");
  assert.doesNotMatch(t, /'data-et'/);
  assert.doesNotMatch(t, /ckKartTablo/);
});

test("C3-1: e-posta ve telefon İletişim hücresinde satır bağlantısı (mailto/tel, ikon + .ck-kes metin); boş hücre '—' + gizli 'yok' (kartta gizli)", () => {
  const { R } = leadOrtam({ leadler: LEADLER() });
  const tr = R.leadKap.c[0].etiket("tbody")[0].c;
  const bag = tr[0].c[2].sinif("cb-lead-bag");
  assert.deepEqual(bag.map(a => a.getAttribute("href")), ["mailto:ayse@ornek.com", "tel:+905550000000"]);
  assert.deepEqual(bag.map(a => a.c[0].attrs["data-ikon"]), ["posta", "tel"]);
  assert.deepEqual(bag.map(a => a.c[1].className), ["ck-kes", "ck-kes"]);
  assert.equal(bag[1].c[1].textContent, "+90 555 000 00 00", "telefon görünen biçimde kalır");
  // ikinci lead: telefon yok, not yok
  assert.equal(tr[1].c[2].sinif("cb-lead-bag").length, 1);
  const not2 = tr[1].c[3];
  assert.equal(not2.className, "cb-td-not cb-hucre-bos");
  assert.equal(not2.c[0].getAttribute("aria-hidden"), "true");
  assert.equal(not2.c[0].textContent, "—");
  assert.equal(not2.c[1].textContent, "yok");
  assert.match(fonk("leadTabloCiz"), /sr\(T\('yok','none'\)\)/);
  // EN
  const en = leadOrtam({ en: true, leadler: [{ id: 3, ad: "", eposta: "", telefon: "", notu: "", kanal: "web", created_at: "x", durum: "yeni" }] });
  const tr3 = en.R.leadKap.c[0].etiket("tbody")[0].c[0];
  assert.equal(tr3.c[0].sinif("cb-lead-ad")[0].textContent, "Unnamed visitor");
  assert.equal(tr3.c[2].className, "cb-td-ilet cb-hucre-bos");
  assert.deepEqual(en.R.leadKap.c[0].etiket("th").map(x => x.textContent), ["Name", "Status", "Contact", "Note", "Action"]);
  // inceleme 8: "Konuşmayı aç" ikon hâlinde ipucu (data-ipucu); ad aynı
  assert.equal(tr[0].c[4].sinif("cb-lead-konusma").length, 1, "Konuşmayı aç eylem hücresinde, sil'den önce");
  assert.match(fonk("leadTabloCiz"), /\{ik:'sohbet','data-ipucu':T\('Konuşmayı aç','Open conversation'\)\}/);
});

test("C3-1 CSS: eski lead tablosu kart CSS'i (data-et ::before) kalktı; kart kap genişliğiyle (@container ≤759): ad · durum / iletişim / not · eylem; boş hücre ve başlık satırı kartta gizli", () => {
  assert.doesNotMatch(KURAL, /data-et\b/);
  assert.doesNotMatch(KURAL, /\.cb-tablo\.ck-tablo--kart td\{min-width:0;white-space:normal\}/);
  assert.match(CSS, /C18 C3-1: lead tablosu kit ck-tablo--kart \(kart: \.cb-gelen kabı ≤759, @container\); eski data-et kart düzeni \(≤700\) kalktı/);
  // inceleme 2: kart ekran değil kap genişliğiyle — yan menü açık 900–1000 ekranda tablo ezilmez; ad sütununun alt sınırı var
  assert.doesNotMatch(KURAL, /@media \(max-width:700px\)\{\s*\.cb-lead-kap/);
  assert.match(KURAL, /\.cb-gelen\{[^}]*container-type:inline-size/);
  assert.match(KURAL, /\.cb-tablo \.cb-td-ad\{color:var\(--ink\);overflow-wrap:anywhere;min-width:10rem\}/);
  assert.match(KURAL, /\.cb-td-ilet\{min-width:12rem\}\s*\.cb-lead-tablo \.cb-td-not\{min-width:10rem\}/);
  const m = blok("@container (max-width:759px)");
  assert.match(m, /\.cb-lead-kap\{border:0;background:transparent;overflow:visible\}/);
  assert.match(m, /\.cb-kok \.cb-lead-tablo thead\{position:absolute;width:1px;height:1px;[^}]*clip-path:inset\(50%\)/);
  // inceleme 3 (WCAG 2.4.3): ızgara DOM sırasıyla eş — Tab durum → ✉ ☎ → 💬 → sil, yukarı-aşağı zikzak yok
  assert.match(m, /\.cb-kok \.cb-lead-tablo tbody tr\{display:grid;grid-template-columns:minmax\(0,1fr\) auto;grid-template-areas:"ana durum" "ilet ilet" "not eylem"/);
  assert.doesNotMatch(m, /grid-area:(sil|kon)\b/);
  assert.match(m, /\.cb-kok \.cb-lead-tablo\.ck-tablo--kart td::before\{content:none\}/);
  assert.match(m, /\.cb-kok \.cb-lead-tablo\.ck-tablo--kart td\.cb-hucre-bos\{display:none\}/);
  assert.match(m, /\.cb-lead-tablo \.cb-not-m\{[^}]*-webkit-line-clamp:2/);
  // inceleme 5: dar kartta tarih kesilmez; e-posta satırın tamamını kullanır, sığmazsa telefon alta iner; ≤340 kapta ad 2 satır
  assert.match(m, /\.cb-lead-tablo \.ck-tablo__ikincil\.ck-kes\{white-space:normal\}/);
  assert.match(m, /\.cb-kok \.cb-lead-tablo\.ck-tablo--kart \.cb-td-ilet\{grid-area:ilet;display:flex;flex-wrap:wrap;/);
  assert.match(m, /\.cb-lead-tablo \.cb-lead-bag\{flex:1 1 10rem;max-width:max-content\}/);
  assert.match(blok("@container (max-width:340px)"), /\.cb-lead-tablo \.cb-lead-ad\.ck-kes\{display:-webkit-box;[^}]*-webkit-line-clamp:2/);
  // "Konuşmayı aç" kartta ve sıkışık tabloda (kap ≤899) yalnız ikon; ipucu yalnız o hâlde (geniş kapta ::after yok)
  const d = blok("@container (max-width:899px)");
  assert.match(d, /\.cb-kok \.cb-lead-konusma\{width:var\(--cb-d\);padding:0;justify-content:center\}/);
  assert.match(d, /\.cb-lead-konusma-m\{position:absolute;width:1px;height:1px/, "ad sr ile aynı");
  assert.match(KURAL, /@container \(min-width:900px\)\{\.cb-lead-konusma::after\{content:none\}\}/);
  // dokunma hedefi: satır bağlantısı 44 px (≤768 / dokunma), masaüstünde --hedef
  assert.match(KURAL, /\.cb-lead-bag\{display:flex;[^}]*min-height:var\(--hedef\)\}/);
  assert.match(KURAL, /@media \(max-width:768px\),\(pointer:coarse\)\{\.cb-lead-bag\{min-height:var\(--dokunma\)\}\}/);
  // iskelet son düzenle aynı boy
  assert.match(KURAL, /\.cb-isk-lead\{[^}]*min-height:53px/);
});

test("C18 Ek: lead silinince odak sonraki lead'in sil düğmesine; sonraki yoksa bir öncekine; liste boşsa boş durum başlığına, o da yoksa liste başlığına (tabindex -1)", () => {
  const src = fonk("leadSilOdak");
  const kur = (satirSayi, { gor = true, durum = false } = {}) => {
    const odak = { el: null };
    const dugmeler = Array.from({ length: satirSayi }, (_, i) => ({ ad: "sil" + i, focus() { odak.el = this; } }));
    const satirlar = dugmeler.map(b => ({ querySelector: (s) => (s === ".cb-td-sil .cb-ikon-d" ? b : null) }));
    const yeni = () => ({ at: {}, hasAttribute(a) { return a in this.at; }, setAttribute(a, v) { this.at[a] = v; }, focus() { odak.el = this; } });
    const bas = yeni(), dbas = durum ? yeni() : null;
    const R = { leadKap: { querySelectorAll: (s) => (s === "tbody tr" ? satirlar : []), querySelector: (s) => (s === ".ck-durum__baslik" ? dbas : null) }, leadToplam: bas };
    const fn = new Function("R", "gorunur", src + "\nreturn leadSilOdak;")(R, () => gor);
    return { fn, odak, bas, dbas, dugmeler };
  };
  // ortadaki (1.) silindi, yeniden çizimde 1. sırada bir sonraki lead var
  let o = kur(3); o.fn(1); assert.equal(o.odak.el.ad, "sil1");
  // inceleme 4: yüklü son satır silindi → bir önceki lead (sayfa tepesine sıçramaz)
  o = kur(2); o.fn(2); assert.equal(o.odak.el.ad, "sil1");
  // liste boşaldı → boş durumun başlığı ("Henüz lead yok"; "Test et" hemen ardında)
  o = kur(0, { durum: true }); o.fn(0); assert.equal(o.odak.el, o.dbas); assert.equal(o.dbas.at.tabindex, "-1");
  // boş durum yoksa → "{n} lead" başlığı
  o = kur(0); o.fn(0); assert.equal(o.odak.el, o.bas); assert.equal(o.bas.at.tabindex, "-1");
  // düğmeler görünmüyorsa (ör. gizli) başlık
  o = kur(3, { gor: false }); o.fn(0); assert.equal(o.odak.el, o.bas);
  // silme akışı: sıra filtreden önce alınır, çizimden sonra odak verilir
  assert.match(fonk("leadTabloCiz"), /var sira=S\.gelen\.leadler\.indexOf\(x\);\s*S\.gelen\.leadler=S\.gelen\.leadler\.filter\([^;]*;[^\n]*\n\s*leadTabloCiz\(\);leadSilOdak\(sira\);geriBildir\(T\('Lead silindi\.','Lead deleted\.'\),'ok'\)/);
});

/* ---------- İstatistik ---------- */
function istOrtam({ en = false, j } = {}) {
  const D = sahteDom();
  const R = { ist: D.h("div") };
  const LOC = en ? "en-US" : "tr-TR";
  const sayi = (x) => Number(x || 0).toLocaleString(LOC);
  const yuzde = (x) => { const v = (Math.round(Number(x || 0) * 1000) / 10).toLocaleString(LOC); return en ? v + "%" : "%" + v; };
  const ctx = { ...D, R, S: { ist: { gun: 30 } }, T: Tf(en), f: fF, EN: en, LOC, sayi, yuzde, zaman: (s) => "Z(" + s + ")",
    durumCiz: (k, o) => k.appendChild(D.h("div", { class: "ck-durum", text: o.baslik })), sekmeSec() {}, niyetEkle() {}, testCekmeceAc() {}, istDoksan() {},
    grafik: () => D.h("figure", { class: "cb-grafik-kap" }), grafikTablo: () => D.h("details", { class: "cb-grafik-det" }) };
  const ad = Object.keys(ctx);
  const kod = ["istCiz", "kart", "kpiIkincil", "cogul", "puanOrt"].map(fonk).join("\n") + "\n" + JS.match(/\n  var ESLESMEYEN_SINIR=\d+;/)[0] + "\n" +
    JS.match(/\n  var KIYAS_TABAN=\d+;/)[0] + "\n" + fonk("cevapSay") + fonk("kpiDegisim");
  const api = new Function(...ad, kod + "\nreturn {istCiz:istCiz,kpiDegisim:kpiDegisim,kpiIkincil:kpiIkincil};")(...ad.map(k => ctx[k]));
  if (j) api.istCiz(j);
  return { R, api, D };
}
const IST = () => ({ gun: 30, toplam: { konusma: 96, gelen: 288, hazir: 126, ai: 57, geri: 9, devir: 3, lead: 7, eslesme_orani: 0.851 },
  puan: { ortalama: 4.5, puanlanan: 2 }, gunluk: [{ gun: "2026-12-22", hazir: 4, ai: 3, geri: 0 }],
  eslesmeyen: [{ metin: "toptan alımda indirim var mı", created_at: "a" }, { metin: "kapıda ödeme", created_at: "b" }], niyetler: [{ k: "kargo", ad: "Kargo", n: 57 }] });

test("C4-1: kit ck-kpi-grup — 4 ana KPI (Konuşma, Eşleşme oranı, Lead, Ziyaretçi puanı) + tek satır ikincil metin; amber ana işaret yok", () => {
  const { R } = istOrtam({ j: IST() });
  const dl = R.ist.c[0];
  assert.equal(dl.tag, "dl");
  assert.equal(dl.className, "ck-kpi-grup cb-kpi-grup");
  const k = dl.c;
  assert.equal(k.length, 4);
  assert.deepEqual(k.map(x => x.sinif("ck-kpi__etiket")[0].textContent), ["Konuşma", "Eşleşme oranı", "Lead", "Ziyaretçi puanı"]);
  assert.deepEqual(k.map(x => x.sinif("ck-kpi__deger")[0].textContent), ["96", "%85,1", "7", "4,5/5"]);
  assert.equal(k[3].sinif("cb-kpi-alt")[0].textContent, "2 puan");
  assert.ok(k.every(x => x.className === "ck-kpi"), "ck-kpi--ana (amber nokta) yok");
  assert.equal(R.ist.c[1].className, "ipucu cb-kpi-ikincil");
  assert.equal(R.ist.c[1].textContent, "288 gelen mesaj · 126 hazır, 57 AI cevap · 3 devir");
  // dar ekranda satır yalnız " · " ayracında kırılır: her öbek bölünmez span
  assert.deepEqual(R.ist.c[1].c.filter(x => typeof x === "object").map(x => x.tag), ["span", "span", "span"]);
  assert.match(KURAL, /\.cb-kpi-ikincil>span\{white-space:nowrap\}/);
  // EN + puan yok → 3 KPI, 3 sütun
  const j = IST(); j.puan = null;
  const en = istOrtam({ en: true, j });
  assert.equal(en.R.ist.c[0].className, "ck-kpi-grup cb-kpi-grup cb-kpi-3");
  assert.deepEqual(en.R.ist.c[0].c.map(x => x.sinif("ck-kpi__etiket")[0].textContent), ["Conversations", "Match rate", "Lead"]);
  assert.equal(en.R.ist.c[1].textContent, "288 messages · 126 quick, 57 AI replies · 3 handoffs");
  // inceleme 7: EN tekil ("1 handoffs", "1 ratings" yok)
  const j1 = IST(); Object.assign(j1.toplam, { gelen: 1, devir: 1 }); j1.puan = { ortalama: 5, puanlanan: 1 };
  const en1 = istOrtam({ en: true, j: j1 });
  assert.equal(en1.R.ist.c[1].textContent, "1 message · 126 quick, 57 AI replies · 1 handoff");
  assert.equal(en1.R.ist.c[0].c[3].sinif("cb-kpi-alt")[0].textContent, "1 rating");
  assert.equal(istOrtam({ j: j1 }).R.ist.c[1].textContent, "1 gelen mesaj · 126 hazır, 57 AI cevap · 1 devir");
  // inceleme 9: KPI grubu ile ikincil satır arası s2 (genel s4 kuralını yener)
  assert.match(KURAL, /\.cb-ist>:not\(\.cb-kart\):not\(\.cb-ist-iki\)\{margin-bottom:var\(--s4\)\}\s*\.cb-ist>\.ck-kpi-grup\.cb-kpi-grup\{margin-bottom:var\(--s2\)\}/);
  // eski 8 kutulu cb-kpi ızgarası kalktı; KPI CSS'i kit + sütun sayısı
  assert.doesNotMatch(KURAL, /\.cb-kpi\{|\.cb-kpi-k\b/);
  assert.doesNotMatch(KOD, /ck-kpi--ana/);
  assert.match(KURAL, /\.cb-kpi-grup\{grid-template-columns:repeat\(4,minmax\(0,1fr\)\)\}/);
  assert.match(KURAL, /\.cb-kpi-grup\.cb-kpi-3\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)\}/);
  assert.match(KURAL, /@media \(max-width:700px\)\{\.cb-kpi-grup:not\(\.cb-kpi-3\)\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/);
});

test("C8: sunucu onceki verirse ck-kpi__degisim dolar (ok + işaret + metin, oranda yüzde puanı, aralık gün sayısıyla); vermezse görünüm aynen", () => {
  assert.doesNotMatch(JS, /ONCEKI_SUNUCU/, "geçici bayrak kalktı: alanın varlığı yeter");
  assert.equal((KOD.match(/ck-kpi__degisim/g) || []).length, 2, "tek kanca: kpiDegisim");
  const onc = (t) => ({ toplam: { konusma: 80, gelen: 240, hazir: 100, ai: 40, geri: 20, kota: 0, devir: 2, lead: 7, eslesme_orani: 0.8, ...t }, puan: { ortalama: 3, puanlanan: 4 } });
  const j = Object.assign(IST(), { onceki: onc() });
  const d = istOrtam({ j }).R.ist.sinif("ck-kpi__degisim");
  assert.equal(d.length, 3, "puan kıyaslanmaz (az örnekle oynak)");
  assert.equal(d[0].textContent, "↑ +%20 önceki 30 güne göre");
  assert.equal(d[0].c[0].className, "ck-kpi__yon ck-kpi__yon--artis");
  assert.equal(d[1].textContent, "↑ +5,1 yüzde puan önceki 30 güne göre", "inceleme 9: yandaki 'Ziyaretçi puanı / 2 puan' ile karışmaz");
  assert.equal(d[2].textContent, "Önceki 30 günle aynı");
  // dd her KPI'da değerin (ve varsa alt metnin) ardında
  const k0 = istOrtam({ j }).R.ist.c[0].c[0];
  assert.deepEqual(k0.c.map(x => x.className || x.tag), ["ck-kpi__etiket", "ck-kpi__deger", "ck-kpi__degisim"]);
  // azalış + EN + 7 gün
  const j7 = Object.assign(IST(), { gun: 7, onceki: onc({ konusma: 120, eslesme_orani: 0.9, lead: 5 }) });
  const e = istOrtam({ en: true, j: j7 }).R.ist.sinif("ck-kpi__degisim");
  assert.equal(e[0].textContent, "↓ −20% vs previous 7 days");
  assert.equal(e[0].c[0].className, "ck-kpi__yon ck-kpi__yon--azalis");
  assert.equal(e[1].textContent, "↓ −4.9 pts vs previous 7 days");
  // inceleme 4: önceki lead 5 (küçük taban, < 10) → yüzde değil sayı farkı
  assert.equal(e[2].textContent, "↑ +2 vs previous 7 days");
  const ayni = Object.assign(IST(), { gun: 90, onceki: onc({ konusma: 96, eslesme_orani: 0.851 }) });
  assert.equal(istOrtam({ en: true, j: ayni }).R.ist.sinif("ck-kpi__degisim")[0].textContent, "Same as the previous 90 days");
  // önceki değer 0 ama dönemde veri var: yüzde yerine sayı farkı
  const sifir = Object.assign(IST(), { onceki: onc({ lead: 0 }) });
  assert.equal(istOrtam({ j: sifir }).R.ist.sinif("ck-kpi__degisim")[2].textContent, "↑ +7 önceki 30 güne göre");
  // sunucu önceki dönem vermezse (eski worker) yok; görünüm onceki'siz çizimle aynı
  const yok = istOrtam({ j: IST() });
  assert.equal(yok.R.ist.sinif("ck-kpi__degisim").length, 0);
  assert.equal(JSON.stringify(yok.R.ist.c[0].c.map(x => x.textContent)), JSON.stringify(["Konuşma96", "Eşleşme oranı%85,1", "Lead7", "Ziyaretçi puanı4,5/52 puan"]));
  // önceki dönem tümden boş (yeni bot): "+96" gibi anlamsız artış yok
  const bos = Object.assign(IST(), { onceki: { toplam: { konusma: 0, gelen: 0, hazir: 0, ai: 0, geri: 0, kota: 0, devir: 0, lead: 0, eslesme_orani: 0 }, puan: { ortalama: null, puanlanan: 0 } } });
  assert.equal(istOrtam({ j: bos }).R.ist.sinif("ck-kpi__degisim").length, 0);
  // önceki dönemde konuşma var ama bot cevabı yok: oran (0) kıyaslanmaz, sayılar kıyaslanır
  const cevapsiz = Object.assign(IST(), { onceki: onc({ hazir: 0, ai: 0, geri: 0, kota: 0, eslesme_orani: 0 }) });
  const dc = istOrtam({ j: cevapsiz }).R.ist.c[0].c;
  assert.deepEqual(dc.map(x => x.sinif("ck-kpi__degisim").length), [1, 0, 1, 0]);
  // inceleme 3: bu dönemde bot cevabı yok (hepsi devir): oran "%0 ↓" kıyaslanmaz, sayılar kıyaslanır
  const buCevapsiz = Object.assign(IST(), { onceki: onc() }); Object.assign(buCevapsiz.toplam, { hazir: 0, ai: 0, geri: 0, kota: 0, eslesme_orani: 0 });
  assert.deepEqual(istOrtam({ j: buCevapsiz }).R.ist.c[0].c.map(x => x.sinif("ck-kpi__degisim").length), [1, 0, 1, 0]);
  // inceleme 4: küçük taban (< 10) ya da 10 katı aşan değişim → sayı farkı; 10 ve üstü taban, ≤ 10 kat → yüzde
  const taban = (konusma) => istOrtam({ j: Object.assign(IST(), { onceki: onc({ konusma }) }) }).R.ist.sinif("ck-kpi__degisim")[0].textContent;
  assert.equal(taban(1), "↑ +95 önceki 30 güne göre");
  assert.equal(taban(9), "↑ +87 önceki 30 güne göre");
  assert.equal(taban(10), "↑ +%860 önceki 30 güne göre");
  const kat = Object.assign(IST(), { onceki: onc({ konusma: 10 }) }); kat.toplam.konusma = 1200;
  assert.equal(istOrtam({ j: kat }).R.ist.sinif("ck-kpi__degisim")[0].textContent, "↑ +1.190 önceki 30 güne göre");
  // inceleme 5: metinde yön ile açıklama arasında gerçek boşluk (flex gap'e güvenilmez)
  assert.match(fonk("kpiDegisim"), /' '\+f\(T\('önceki \{n\} güne göre','vs previous \{n\} days'\),g\)/);
  // puan yokken (3 KPI) de kıyas çalışır
  const p0 = Object.assign(IST(), { puan: null, onceki: onc() });
  assert.equal(istOrtam({ j: p0 }).R.ist.sinif("ck-kpi__degisim").length, 3);
  // konuşma yoksa durum ekranı: kıyas çizilmez
  const k0j = Object.assign(IST(), { onceki: onc() }); k0j.toplam.konusma = 0;
  assert.equal(istOrtam({ j: k0j }).R.ist.sinif("ck-kpi__degisim").length, 0);
});

test("C8: örnek kip (ornekIst) sunucuyla aynı biçimde onceki verir (aynı anahtarlar)", () => {
  const src = fonk("ornekIst");
  // sunucu gibi: 90 günde (saklama süresi) onceki gelmez
  assert.match(src, /onceki:gun<90\?onceki:undefined/);
  for (const k of ["konusma", "gelen", "hazir", "ai", "geri", "kota", "devir", "lead", "eslesme_orani"]) assert.match(src, new RegExp("var onceki=\\{toplam:\\{[^}]*\\b" + k + ":"), k);
  assert.match(src, /puan:\{ortalama:4,puanlanan:3,dagilim:\{1:0,2:0,3:1,4:1,5:1\}\}\}/);
});

test("C4-4: Cevaplanamayan sorular KPI'ların hemen altında (başlıkta sayı rozeti), yanında En çok eşleşen; Günlük grafik en altta; kartlar üstten hizalı", () => {
  const { R } = istOrtam({ j: IST() });
  const sira = R.ist.c.map(x => x.className);
  assert.deepEqual(sira, ["ck-kpi-grup cb-kpi-grup", "ipucu cb-kpi-ikincil", "cb-iki cb-ist-iki", "sheet cb-kart"]);
  const [ek, nk] = R.ist.c[2].c;
  const h2 = ek.etiket("h2")[0];
  assert.equal(h2.c[0], "Cevaplanamayan sorular");
  assert.equal(h2.c[1].className, "ck-rozet cb-kart-sayi");
  assert.equal(h2.c[1].textContent, "2 soru");
  assert.equal(nk.etiket("h2")[0].textContent, "En çok eşleşen cevaplar");
  assert.equal(R.ist.c[3].etiket("h2")[0].textContent, "Günlük bot cevapları");
  // EN tekil / çoğul; boşsa rozet yok
  const j1 = IST(); j1.eslesmeyen = j1.eslesmeyen.slice(0, 1);
  assert.equal(istOrtam({ en: true, j: j1 }).R.ist.c[2].c[0].etiket("h2")[0].c[1].textContent, "1 question");
  assert.equal(istOrtam({ en: true, j: IST() }).R.ist.c[2].c[0].etiket("h2")[0].c[1].textContent, "2 questions");
  // inceleme 6: sunucu en yeni 20'yi verir (LIMIT 20) — 20'de toplam bilinmez, rozet "Son 20"
  const j20 = IST(); j20.eslesmeyen = Array.from({ length: 20 }, (_, i) => ({ metin: "s" + i, created_at: "a" }));
  assert.equal(istOrtam({ j: j20 }).R.ist.c[2].c[0].sinif("cb-kart-sayi")[0].textContent, "Son 20");
  assert.equal(istOrtam({ en: true, j: j20 }).R.ist.c[2].c[0].sinif("cb-kart-sayi")[0].textContent, "Latest 20");
  const j19 = IST(); j19.eslesmeyen = j20.eslesmeyen.slice(0, 19);
  assert.equal(istOrtam({ j: j19 }).R.ist.c[2].c[0].sinif("cb-kart-sayi")[0].textContent, "19 soru");
  const j0 = IST(); j0.eslesmeyen = [];
  assert.equal(istOrtam({ j: j0 }).R.ist.c[2].c[0].sinif("cb-kart-sayi").length, 0);
  assert.match(KURAL, /\.cb-ist-iki\{[^}]*align-items:start/);
  assert.match(KURAL, /\.cb-ist-iki>\.cb-kart\{align-content:start;border-top:0\}/);
  // iskelet aynı sıra: 4 KPI → ikincil satır → iki kart → grafik
  assert.match(fonk("istIskelet"), /h\('div',\{class:'ck-kpi-grup cb-kpi-grup'\},k\),iskelet\('ck-iskelet--metin','ck-iskelet--w60'\),\s*h\('div',\{class:'cb-ist-iki'\},kk\(\),kk\(\)\),/);
});

test("C4-3: Y ekseni en yüksek değer etiketi; AI serisi desenli (SVG pattern), seriler nötr — amber, --ok, --warn yok; lejant desenle eş", () => {
  const g = fonk("grafik");
  assert.match(g, /var yek=h\('div',\{class:'cb-grafik-y','aria-hidden':'true'\},h\('span',\{text:sayi\(mx\)\}\)\);/);
  assert.match(g, /return h\('figure',\{class:'cb-grafik-kap'\},yek,s,ek,/);
  assert.match(g, /sv\('pattern',\{id:'cb-desen-ai',width:4,height:4,patternUnits:'userSpaceOnUse'\}\)/);
  assert.match(g, /'class':'cb-g-'\+p\[0\]/);
  assert.match(JS, /function grafikSeri\(\)\{return \[\['hazir',KAYNAK\.hazir\],\['ai','AI'\],\['geri',KAYNAK\.geri\]\]\}/);
  const seriKural = KURAL.split("\n").filter(s => /\.cb-g-|\.cb-lej-|\.cb-desen-/.test(s) && !/forced-colors/.test(s)).join("\n");
  assert.doesNotMatch(seriKural, /--accent|--ok\b|--warn\b|--danger/);
  assert.match(KURAL, /\.cb-g-hazir\{fill:var\(--ink2\)\}/);
  assert.match(KURAL, /\.cb-g-ai\{fill:url\(#cb-desen-ai\)\}/);
  assert.match(KURAL, /\.cb-g-geri\{fill:var\(--surface\);stroke:var\(--ink3\)/);
  assert.match(KURAL, /\.cb-lej-ai\{[^}]*repeating-linear-gradient\(/);
  assert.match(KURAL, /\.cb-grafik-y\{color:var\(--ink3\)/);
});

test("C4-3: grafik verisi klavyeyle tablodan okunur — kapalı details 'Tablo olarak göster', kit ck-tablo, en yeni gün üstte, satır başlığı gün, toplam", () => {
  const D = sahteDom();
  const KAYNAK = { hazir: "Hazır", geri: "Geri dönüş" };
  const yap = (en) => new Function("h", "ikon", "yid", "T", "sayi", "gunAd", "KAYNAK", fonk("gunDeger") + fonk("grafikTablo") + "\nreturn grafikTablo;")(
    D.h, D.ikon, D.yid, Tf(en), String, (s) => "G" + s.slice(-2), en ? { hazir: "Quick", geri: "Fallback" } : KAYNAK);
  const det = yap(false)([{ gun: "2026-12-21", hazir: 1, ai: 2, geri: 0, kota: 1 }, { gun: "2026-12-22", hazir: 4, ai: 3, geri: 0 }]);
  assert.equal(det.tag, "details");
  assert.equal(det.getAttribute("open"), null, "varsayılan kapalı");
  assert.equal(det.c[0].tag, "summary");
  assert.equal(det.c[0].textContent, "Tablo olarak göster");
  const kap = det.c[1];
  assert.equal(kap.className, "ck-tablo-kap cb-grafik-tablo-kap");
  assert.equal(kap.getAttribute("tabindex"), "0");
  assert.equal(kap.getAttribute("role"), "region");
  const tab = kap.c[0];
  assert.equal(tab.className, "ck-tablo cb-grafik-tablo");
  assert.equal(tab.getAttribute("data-ck-tablo-izin"), "");
  const cap = tab.etiket("caption")[0];
  assert.equal(kap.getAttribute("aria-labelledby"), cap.getAttribute("id"));
  assert.equal(cap.textContent, "Günlük bot cevapları, en yeni gün üstte");
  assert.deepEqual(tab.etiket("thead")[0].etiket("th").map(x => x.textContent), ["Gün", "Hazır", "AI", "Geri dönüş", "Toplam"]);
  const tr = tab.etiket("tbody")[0].c;
  assert.deepEqual(tr.map(r => r.c.map(x => x.textContent)), [["G22", "4", "3", "0", "7"], ["G21", "1", "2", "1", "4"]], "en yeni üstte; kota geri dönüşe sayılır");
  assert.equal(tr[0].c[0].tag, "th");
  assert.equal(tr[0].c[0].getAttribute("scope"), "row");
  assert.equal(tr[0].c[1].className, "ck-sayi");
  const en = yap(true)([{ gun: "2026-12-22", hazir: 1, ai: 0, geri: 0 }]);
  assert.equal(en.c[0].textContent, "Show as table");
  assert.deepEqual(en.c[1].c[0].etiket("thead")[0].etiket("th").map(x => x.textContent), ["Day", "Quick", "AI", "Fallback", "Total"]);
  // istCiz grafiğin hemen ardından tabloyu ekler; özet 44 px dokunma, hareket azaltılınca dönüş yok
  assert.match(fonk("istCiz"), /gk\.appendChild\(grafik\(gunluk\)\);gk\.appendChild\(grafikTablo\(gunluk\)\)/);
  assert.match(KURAL, /\.cb-grafik-det>summary\{[^}]*min-height:var\(--hedef\)/);
  assert.match(KURAL, /@media \(max-width:768px\),\(pointer:coarse\)\{\.cb-grafik-det>summary\{min-height:var\(--dokunma\)\}\}/);
  assert.match(blok("@media (prefers-reduced-motion:reduce)"), /\.cb-grafik-det>summary>\.cb-ikon\{transition:none\}/);
  // inceleme 1: kitin .ck-tablo th (sticky top:0) kuralı gövdedeki gün başlıklarına düşmez — kaydırınca "Gün"ün üstüne yığılmaz,
  // alt çizgi veri hücreleriyle aynı hizada (td gibi: yükseklik, dolgu, kenar, yazı)
  assert.match(KURAL, /\.cb-grafik-tablo tbody th\{position:static;z-index:auto;height:var\(--ck-row\);padding:var\(--ck-s4\) var\(--ck-s12\);border-bottom:1px solid var\(--ck-line\);box-shadow:none;background:transparent;font:inherit\}/);
  assert.match(KURAL, /\.cb-grafik-tablo tbody tr:last-child th\{border-bottom:0\}/);
});

test("Y4 forced-colors: çubuklar forced-color-adjust:none + CanvasText dolgu / Canvas iz; seriler CanvasText · desen · GrayText; lejant eş", () => {
  const FC = blok("@media (forced-colors:active)");
  assert.match(FC, /\.cb-cubuk\{forced-color-adjust:none;border:1px solid CanvasText;background:Canvas\}/);
  assert.match(FC, /\.cb-cubuk>\.cb-cubuk-i,\.cb-top-cubuk\{forced-color-adjust:none;background:CanvasText\}/);
  assert.match(FC, /\.cb-g-hazir\{fill:CanvasText;stroke:Canvas\}/);
  assert.match(FC, /\.cb-desen-zemin\{fill:Canvas\}/);
  assert.match(FC, /\.cb-desen-cizgi\{fill:CanvasText\}/);
  assert.match(FC, /\.cb-g-geri\{fill:Canvas;stroke:GrayText\}/);
  assert.match(FC, /\.cb-lejant span\[class\^=cb-lej-\]\{forced-color-adjust:none\}/);
  assert.match(FC, /\.cb-lej-ai\{border-color:CanvasText;background:repeating-linear-gradient\(to bottom,CanvasText 0 2px,Canvas 2px 4px\)\}/);
  assert.match(FC, /\.cb-lej-geri\{border-color:GrayText;background:Canvas\}/);
  assert.match(KURAL, /\.cb-grafik\{[^}]*forced-color-adjust:none\}/);
});

test("değişmeyenler: CSV biçimi, lead durum değerleri, puanOrt, sunucu isteği; C13 Konuşmayı aç ve süzgeç çipleri; yeni istek yok", () => {
  assert.match(fonk("csvIndir"), /\['ad','eposta','telefon','not','kanal','tarih','durum'\]\.map\(csvHucre\)/);
  assert.match(fonk("csvIndir"), /\[x\.ad,x\.eposta,x\.telefon,x\.notu,x\.kanal,x\.created_at,x\.durum\]\.map\(csvHucre\)/);
  const t = fonk("leadTabloCiz");
  assert.match(t, /h\('option',\{value:'yeni',text:T\('Yeni','New'\)\}\),h\('option',\{value:'islendi',text:T\('İşlendi','Done'\)\}\)/);
  assert.match(t, /istek\('\/gen\/bot\/'\+S\.bot\.id\+'\/lead\/'\+x\.id,'POST',\{durum:v\}\)/);
  assert.match(t, /istek\('\/gen\/bot\/'\+S\.bot\.id\+'\/lead\/'\+x\.id\+'\/sil','POST',\{\}\)/);
  assert.match(t, /leadKonusmaAc\(x,b,sel\)/);
  assert.equal(fonk("puanOrt").trim(), `function puanOrt(j){var p=j.puan||{},o=p.ortalama,n=Number(p.puanlanan)||0,x=Number(o);
    if(o==null||!(x>0)||!n)return null;x=Math.round(x*10)/10;
    return {ort:x.toLocaleString(LOC,{minimumFractionDigits:1,maximumFractionDigits:1}),n:n}}`);
  assert.match(fonk("istYukle"), /istek\('\/gen\/bot\/'\+id\+'\/istatistik\?gun='\+gun,'GET'\)/);
  for (const ad of ["istCiz", "kpiIkincil", "kpiDegisim", "grafik", "grafikTablo", "leadBag", "leadSilOdak"]) assert.doesNotMatch(fonk(ad), /istek\(|fetch\(/, ad);
  assert.match(JS, /name="cb-lead-d"|'cb-lead-d'/, "süzgeç çipleri yerinde");
});

test("?v: chatbot.css f50, chatbot.js f60 (C18 + inceleme, C5 sunucu araması + inceleme, C8 önceki dönem kıyası + inceleme, C21 sitende görüldü), paket p7 — TR + EN, eski yok", () => {
  for (const [ad, s] of [["TR", TR], ["EN", EN]]) {
    assert.ok(s.includes("/assets/chatbot.css?v=f50"), ad + " css");
    assert.ok(s.includes("/assets/chatbot.js?v=f60"), ad + " js");
    assert.ok(s.includes("/assets/chatbot-paket.js?v=p7"), ad + " paket");
    for (const eski of ["chatbot.css?v=f48", "chatbot.css?v=f49", "chatbot.js?v=f51", "chatbot.js?v=f52", "chatbot.js?v=f53", "chatbot.js?v=f54", "chatbot.js?v=f55", "chatbot.js?v=f56", "chatbot.js?v=f57", "chatbot.js?v=f58", "chatbot.js?v=f59"]) assert.ok(!s.includes(eski), ad + " eski " + eski);
  }
});
