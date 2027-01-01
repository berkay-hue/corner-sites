// node --test src/chatbot-ux-c1.test.mjs — Chatbot UX C1 hızlı düzeltmeleri (cbux YOL §1 C1): yalnız dosya okur, ağ/DOM yok.
// Her madde bir test: tehlike metni rengi, modal tehlike kontrastı + "Botu sil", ton kaydırıcısı, sabit aç/kapa oku, 44 px segment
// ve test hapları, kod sarma, dar ekran cevap kutusu, İstatistik'te Test sütunu, ölü "Web sitemden çek", dile bağlı yüzde.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const oku = p => readFileSync(new URL("../../sites/app.socialmediacorner.co/" + p, import.meta.url), "utf8");
const CSS = oku("assets/chatbot.css");
// tas2-chatbot: ≥1024 sahne/panel yerleşimi bu dosyada
const TAS = oku("assets/tasarim-chatbot.css").replace(/\/\*[\s\S]*?\*\//g, "");
const JS = oku("assets/chatbot.js");
// @media bloğunun gövdesi (tek düzey iç içe süslü parantez)
const medya = (kosul) => {
  const out = [];
  let i = 0;
  while ((i = CSS.indexOf("@media " + kosul + "{", i)) >= 0) {
    let j = i + ("@media " + kosul + "{").length, d = 1;
    const bas = j;
    for (; j < CSS.length && d; j++) { if (CSS[j] === "{") d++; else if (CSS[j] === "}") d--; }
    out.push(CSS.slice(bas, j - 1));
    i = j;
  }
  return out.join("\n");
};
// chatbot.js içinden tek fonksiyon (2 boşluk girintili, sonraki "\n  function "a kadar) — chatbot-puan.test.mjs onYuz deseni
const fonk = (ad) => {
  const m = JS.match(new RegExp(`function ${ad}\\([\\s\\S]*?\\n  (?=function |/\\*)`));
  assert.ok(m, ad + " bulunamadı");
  return m[0];
};
const yardimci = (loc) => {
  const EN = loc === "en-US";
  const kaynak = fonk("yuzde") + fonk("eslesmeMetni");
  return new Function("LOC", "EN", "T", "f", `${kaynak}; return {yuzde, eslesmeMetni};`)(
    loc, EN, (tr, en) => (EN ? en : tr),
    (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] != null ? String(p[k]) : m)));
};

test("Y2: metin tehlike düğmesi studyo .btn.btn-metin grisini yener (renk + hover)", () => {
  assert.match(CSS, /\.btn\.btn-metin\.cb-tehlike-metin\{color:var\(--danger\)\}/);
  assert.match(CSS, /\.btn\.btn-metin\.cb-tehlike-metin:hover\{color:var\(--danger\);background:var\(--danger-soft\)\}/);
  // "Bu cevabı sil" bu sınıfla çizilir; "Botu sil" C11'de ⋯ Diğer menüsüne taşındı (ck-acilir__oge--tehlike)
  assert.equal((JS.match(/dugme\('btn-metin cb-tehlike-metin'/g) || []).length, 1);
  assert.match(JS, /var sil=oge\('cop',T\('Botu sil','Delete bot'\),function\(\)\{[\s\S]*?\},'ck-acilir__oge--tehlike'\);/);
});

test("modal tehlike düğmesi: kit --_fg rengi geri gelir (varlik.css:253 eşi); bot silme onayı 'Botu sil' der", () => {
  assert.match(CSS, /body:has\(#cb-kok\) \.ck-modal \.ck-btn--tehlike:not\(:disabled\)\{color:var\(--_fg\)\}/);
  assert.match(JS, /T\('Bot, konuşmaları[^;]*T\('Botu sil','Delete bot'\),function\(\)\{botSil\(btn\)\}/);
  assert.ok(JS.includes("var kok=d.getElementById('cb-kok')"), "#cb-kok kök kimliği");
});

test("B-4/1: ton kaydırıcısı input.cb-ton seçicisiyle mürekkep vurgulu, 44 px dokunma (kural girdiye uyar)", () => {
  assert.match(CSS, /input\.cb-ton\{width:100%;min-height:var\(--cb-d\);accent-color:var\(--ink\)\}/);
  assert.doesNotMatch(CSS, /\.cb-ton input/);
  assert.doesNotMatch(CSS, /(^|[^-])\.cb-ton\{display:grid/m, "girdiye grid düşmez");
  assert.match(JS, /h\('input',\{type:'range',[^}]*class:'cb-ton'/);
});

test("B-2/1: cevap aç/kapa oku sabit 'asagi', açıkken CSS 180° çevirir (yana bakmaz)", () => {
  assert.match(JS, /h\('span',\{class:'cb-niyet-baslik'\},adSp,ozSp\),ikon\('asagi'\)\)/);
  assert.doesNotMatch(JS, /ikon\(acik\?'yukari':'asagi'\)/);
  assert.doesNotMatch(JS, /ikon\(a\?'yukari':'asagi'\)/);
  assert.match(CSS, /\.cb-niyet-ac\[aria-expanded=true\] \.cb-ikon\{transform:rotate\(180deg\)\}/);
  assert.doesNotMatch(CSS, /rotate\(90deg\)/);
});

test("segment kökü: ≤768/kaba işaretçide 44 px; ≤560 tüm seçenekler tek satır eşit sütun (Karma alta düşmez)", () => {
  assert.match(medya("(max-width:768px),(pointer:coarse)"), /\.cb-kok \.segment \.secim label\{min-height:var\(--dokunma\)\}/);
  const dar = medya("(max-width:560px)");
  assert.match(dar, /\.cb-seg-kap \.segment\{display:grid;width:100%;grid-auto-flow:column;grid-template-columns:none;grid-auto-columns:minmax\(0,1fr\)\}/);
  assert.doesNotMatch(CSS, /minmax\(min\(100%,7\.5rem\),1fr\)/, "2+1 kıran auto-fit kalktı");
  // aynı kökten: küçük anahtar ve durum çipi de 44 px genişlik alır
  assert.match(medya("(max-width:768px),(pointer:coarse)"), /\.cb-anahtar:has\(>\.sr\)\{min-width:var\(--dokunma\);justify-content:center\}/);
  // etiketli anahtarlar sola dayalı kalır: geniş kural yalnız etiketi gizli anahtara uygulanır
  assert.doesNotMatch(CSS, /\.cb-anahtar\{min-width:var\(--dokunma\)/);
  assert.match(JS, /h\('span',\{class:o\.gizliEtiket\?'sr':'cb-anahtar-ad',text:etiket\}\)/, "gizli etiket label'ın doğrudan çocuğu .sr");
  assert.match(medya("(max-width:768px),(pointer:coarse)"), /\.cb-durum-cip \.segment \.secim label\{min-width:var\(--dokunma\);min-height:var\(--dokunma\)\}/);
});

test("B-8/3: test önizlemesi hapları ≤768/kaba işaretçide 44 px", () => {
  const m = medya("(max-width:768px),(pointer:coarse)");
  assert.match(m, /\.cb-tel-b\{min-height:var\(--dokunma\);/);
  assert.doesNotMatch(CSS, /\.cb-tel-b\{min-height:36px/);
});

test("A-21/2: yerleştirme kodu sarar (anahtar dar ekranda kesilmez)", () => {
  const kod = CSS.match(/\n\.cb-kod\{[^}]*\}/);
  assert.ok(kod);
  assert.match(kod[0], /white-space:pre-wrap;overflow-wrap:anywhere/);
  assert.doesNotMatch(kod[0], /white-space:pre[;}]/);
});

test("C2-2: cevap kutusu tek satırdan başlar — studyo-hesap textarea.kutu (0,1,1) ezemez (C12'den beri her genişlikte)", () => {
  // C12 (C2-3): kural ≤768 bloğundan genel kurala taşındı; geniş ekranda da tek satır + büyüme
  assert.match(CSS, /(^|\n)\.cb-kok \.cb-cevap \.cb-cevap-g\{width:100%;height:var\(--cb-cevap-h,auto\);min-height:var\(--kontrol\);max-height:9rem;resize:none;field-sizing:content\}/);
  assert.doesNotMatch(CSS, /(^|\n)\s*\.cb-cevap-g\{height/);
  assert.doesNotMatch(medya("(max-width:768px)"), /\.cb-cevap-g\{[^}]*min-height:calc/);
});

test("C4-5: İstatistik'te Test sütunu gizli, ≥1100 tek sütun; sınıfı sekmeCiz ve ilk çizim verir; KPI en çok 4 sütun", () => {
  assert.match(CSS, /\.cb-duzen-gelen \.cb-test-yan,\.cb-duzen-ist \.cb-test-yan\{display:none\}/);
  // tas2-chatbot: eşik 1100 → 1024; tek sütunu artık paneli sahne + panel sütunlarına yayan kural verir
  assert.ok(TAS.includes(".cb-kok :is(.cb-duzen-gelen,.cb-duzen-ist) .cb-test-yan{display:none}"));
  assert.ok(TAS.includes(".cb-kok :is(.cb-duzen-gelen,.cb-duzen-ist) .cb-panel{grid-area:3/1/6/3;border-left:0}"));
  assert.match(JS, /R\.duzen\.classList\.toggle\('cb-duzen-ist',S\.sekme==='istatistik'\)/);
  assert.match(JS, /\(S\.sekme==='istatistik'\?' cb-duzen-ist':''\)/);
  // C18: KPI'lar kit ck-kpi-grup — en çok 4 sütun (≤700'de 2×2; 3 KPI'da 3 sütun)
  assert.match(CSS, /\.cb-kpi-grup\{grid-template-columns:repeat\(4,minmax\(0,1fr\)\)\}/);
});

test("B-4/3: ölü 'Web sitemden çek' düğmesi kalktı; bilgi tabanı ipucu 'yakında' der (TR + EN)", () => {
  assert.ok(!JS.includes("Web sitemden çek") && !JS.includes("Import from my website"));
  assert.ok(!JS.includes("cb-yakinda-sira") && !CSS.includes("cb-yakinda-sira"));
  assert.ok(JS.includes("Düz metin. Başlıklar ve kısa paragraflar en iyi sonucu verir. Web sitenden otomatik çekme yakında."));
  assert.ok(JS.includes("Plain text. Headings and short paragraphs work best. Importing from your website is coming soon."));
});

test("B-8/1 + Y5: yuzde() dile bağlı (TR %85,1 · EN 85.1%); eşleşme 'Eşleşen cevap: Kargo (%82)'; toFixed(2) ve '%'+sayi kalmadı", () => {
  const tr = yardimci("tr-TR"), en = yardimci("en-US");
  assert.equal(tr.yuzde(0.851), "%85,1");
  assert.equal(en.yuzde(0.851), "85.1%");
  assert.equal(tr.yuzde(0.82), "%82");
  assert.equal(en.yuzde(0), "0%");
  assert.equal(tr.yuzde(null), "%0");
  assert.equal(tr.eslesmeMetni("Kargo", 0.82), "Eşleşen cevap: Kargo (%82)");
  assert.equal(en.eslesmeMetni("Shipping", 0.82), "Matched reply: Shipping (82%)");
  assert.equal(tr.eslesmeMetni("Kargo", null), "Eşleşen cevap: Kargo");
  // üç kullanım yeri: KPI, Gelen mesaj etiketi, test önizlemesi
  assert.match(JS, /\['eslesme_orani',T\('Eşleşme oranı','Match rate'\),yuzde\(t\.eslesme_orani\)\]/); // C18: KPI anahtarlı (kpiDegisim)
  assert.match(JS, /class:'cb-eslesme',text:eslesmeMetni\(niyetAdi\(m\.niyet\),m\.puan\)/);
  assert.match(JS, /class:'cb-eslesme',text:eslesmeMetni\(m\.eslesme\.ad\|\|m\.eslesme\.k,m\.eslesme\.puan\)/);
  assert.doesNotMatch(JS, /toFixed\(2\)/);
  assert.doesNotMatch(JS, /'%'\+sayi/);
});
