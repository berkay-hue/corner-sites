// Sales Corner paneli · "ozel" modülü (Size özel çözümler sayfası: paketler, seçim çubuğu). app.js #/ozel rotasına girince import() ile yükler ve kur(C) çağırır.
// C: çekirdeğin paylaşılan bağları (oturum, rpc, yardımcılar, kabuk). Değişen çekirdek durumu C.<ad> ile okunur/yazılır.
export default function kur(C) {
const { S, esc, ic, ozLink, ph, shell } = C;
// ---------- Size özel ----------
const OZ_PAKET = [
  { k: "hiz", ad: "Satış Hızlandırma", ic: ic("zap", 20), d: "Görüşme anında ekibinizin yanında duran araçlar.", li: ["Canlı satış destek Chrome eklentisi", "Görüşmede itiraz cevapları ve konuşma ipuçları", "Toplantı öncesi otomatik briefing", "Görüşme notlarının CRM'e aktarımı"] },
  { k: "veri", ad: "Lead ve Veri", ic: ic("search", 20), hot: true, d: "Hedef pazarınızı tarar, temiz ve kullanılabilir veri çıkarır.", li: ["HTML sorgusu ile web'den düzenli veri", "Keyword scanner ile fırsat ve sinyal takibi", "Rakip fiyat ve içerik izleme", "Google Sheets veya CRM'e otomatik aktarım"] },
  { k: "ai", ad: "Entegrasyon ve Kişisel AI", ic: ic("cpu", 20), d: "Satış sürecinizin tamamına bağlanan, size özel yapay zekâ.", li: ["HubSpot, Pipedrive, Salesforce entegrasyonu", "Şirket verinizle çalışan kişisel AI asistan", "Teklif ve e-posta taslağı üretici", "Slack / Teams bildirim botları"] },
];
const OZ_KAT = [
  { k: "html", ad: "HTML sorgusu", ic: ic("code"), d: "Herhangi bir web sayfasından firma, ürün, fiyat ve iletişim bilgisini düzenli tabloya çevirir." },
  { k: "ext", ad: "Canlı satış destek eklentisi", ic: ic("head"), d: "Görüşme sırasında tarayıcıda itiraz cevapları, fiyat bilgisi ve sıradaki adım önerisi gösterir." },
  { k: "kw", ad: "Keyword scanner", ic: ic("scan"), d: "Siteleri, haberleri ve ilanları anahtar kelimelerinize göre tarar; fırsat çıkınca haber verir." },
  { k: "crm", ad: "CRM entegrasyonu", ic: ic("link"), d: "Panel çıktılarını HubSpot, Pipedrive veya Salesforce kayıtlarına otomatik yazar." },
  { k: "rakip", ad: "Rakip izleme", ic: ic("radar"), d: "Rakiplerin fiyat, kampanya ve sayfa değişikliklerini takip eder, haftalık özet gönderir." },
  { k: "sekans", ad: "E-posta ve sekans otomasyonu", ic: ic("mail"), d: "Segmentinize göre kişiselleştirilmiş takip e-postalarını hazırlar ve sıraya koyar." },
  { k: "rapor", ad: "Otomatik satış raporu", ic: ic("chart"), d: "Pipeline ve aktivite verinizi haftalık rapora çevirip yöneticinize iletir." },
  { k: "bot", ad: "Bildirim botu", ic: ic("bell"), d: "Sıcak lead, yeni form ya da fırsat değişikliğinde Slack, Teams veya WhatsApp'a bildirim düşer." },
  { k: "teklif", ad: "Teklif üretici", ic: ic("file"), d: "Görüşme notlarından markanıza uygun teklif dokümanı taslağı çıkarır." },
];
const OZ_ADIM = [
  ["Keşif", "30 dakikalık görüşmede sürecinizi ve hedefinizi dinliyoruz."],
  ["Prototip", "İlk çalışan sürümü kısa sürede sizinle birlikte deniyoruz."],
  ["Kurulum", "Ekibinizin araçlarına bağlıyor, kullanımı anlatıyoruz."],
  ["Destek", "Ölçüyor, iyileştiriyor ve yeni ihtiyaçlara göre büyütüyoruz."],
];
const OZ_SEL = new Set();
function ozSecilen() {
  return [...OZ_PAKET.filter(p => OZ_SEL.has("p:" + p.k)).map(p => p.ad + " paketi"), ...OZ_KAT.filter(x => OZ_SEL.has("k:" + x.k)).map(x => x.ad)];
}
function ozBar() {
  const s = ozSecilen(), bar = document.getElementById("oz-bar");
  if (!bar) return;
  // Seçim çubuğu yalnız seçim varken görünür; düğmenin seçili görünümü .oz-sel + aria-pressed ile verilir
  bar.hidden = !s.length;
  bar.querySelector("b").textContent = s.length;
  document.getElementById("oz-cta").href = ozLink(s.length ? s : ["Size özel çözüm"]);
  document.querySelectorAll(".oz-pick").forEach(x => {
    const on = OZ_SEL.has(x.dataset.oz);
    x.setAttribute("aria-pressed", on);
    if (x.matches(".oz-sel") !== on) x.classList.toggle("oz-sel", on);
  });
}
function pageOzel() {
  // Seçim düğmesi: artı/onay ikonu ve metni .oz-sel sınıfına göre CSS değiştirir; ekran okuyucu için ad başa eklenir
  const sec = (k, ad, kisa) => `<button type="button" class="oz-pick" data-oz="${k}" aria-pressed="false"><span class="sr">${esc(ad)}: </span><span class="oz-off" aria-hidden="true">${ic("plus", 16)}</span><span class="oz-on" aria-hidden="true">${ic("check", 16)}</span><span class="oz-off">${kisa ? "Ekle" : "Listeye ekle"}</span><span class="oz-on">Listede</span></button>`;
  const paket = p => `<div class="card pad oz-pk">${p.hot ? `<span class="pill oz-tag">En çok istenen</span>` : ""}
    <div class="oz-ph"><h3>${esc(p.ad)}</h3><span class="oz-fy">Teklif ile</span></div>
    <p class="hint">${esc(p.d)}</p>
    <ul class="oz-li">${p.li.map(t => `<li>${ic("check", 16)}<span>${esc(t)}</span></li>`).join("")}</ul>
    <div class="oz-pf">${sec("p:" + p.k, p.ad + " paketi")}<a class="linkbtn" href="${esc(ozLink([p.ad + " paketi"]))}" data-teklif>Bu paket için teklif al${ic("arrow", 16)}</a></div></div>`;
  const item = x => `<li class="card oz-it"><span class="rw-i" aria-hidden="true">${x.ic}</span><b class="oz-ad">${esc(x.ad)}</b>${sec("k:" + x.k, x.ad, true)}<p class="oz-d">${esc(x.d)}</p></li>`;
  shell(`${ph("Size özel çözümler")}
  <section class="oz-hero" aria-labelledby="oz-t">
    <h2 id="oz-t">İhtiyacınız olan satış aracını sizin için geliştirelim.</h2>
    <p>HTML sorgusundan canlı satış destek eklentisine, keyword scanner'dan CRM entegrasyonuna kadar; ekibinizin her gün tekrarladığı işi otomasyona çeviriyoruz.</p>
    <div class="oz-act"><a class="btn btn-p" href="${esc(ozLink(["Size özel çözüm"]))}" data-teklif>Ücretsiz keşif görüşmesi</a><button type="button" class="btn btn-g" data-oz-to="oz-paket">Paketleri gör</button></div>
  </section>
  <div class="oz-h" id="oz-paket"><h3>Hazır size özel paketler</h3><p>En sık istenen çözümleri paketledik; kapsamı şirketinize göre uyarlıyoruz.</p></div>
  <div class="plans oz-plans">${OZ_PAKET.map(paket).join("")}</div>
  <div class="oz-h"><h3>Geliştirebileceklerimiz</h3><p>İhtiyacınız olanları listeye ekleyin, teklifinizi buna göre hazırlayalım.</p></div>
  <ul class="oz-kat">${OZ_KAT.map(item).join("")}</ul>
  <div class="oz-h"><h3>Nasıl çalışıyoruz?</h3><p>Fikirden çalışan araca dört adım.</p></div>
  <ol class="oz-steps">${OZ_ADIM.map((a, i) => `<li><span class="oz-n" aria-hidden="true">${i + 1}</span><b>${a[0]}</b><p>${a[1]}</p></li>`).join("")}</ol>
  <div class="banner oz-more">${ic("chat", 16)}<p><b>Listede olmayan bir fikriniz mi var?</b> Satış ekibinizin elle yaptığı, tekrar eden her iş otomasyon adayıdır. Anlatın, uygulanabilir mi birlikte bakalım.</p></div>
  <div class="oz-bar" id="oz-bar" aria-live="polite" hidden><span class="oz-bt"><b>0</b> çözüm seçildi</span><a class="btn btn-p btn-s" id="oz-cta" href="${esc(ozLink(["Size özel çözüm"]))}" data-teklif>Teklif iste</a></div>`);
  document.querySelectorAll("[data-oz]").forEach(x => (x.onclick = () => { const k = x.dataset.oz; OZ_SEL.has(k) ? OZ_SEL.delete(k) : OZ_SEL.add(k); ozBar(); }));
  document.querySelectorAll("[data-oz-to]").forEach(x => (x.onclick = () => document.getElementById(x.dataset.ozTo)?.scrollIntoView({ behavior: "smooth", block: "start" })));
  ozBar();
}

return { pageOzel };
}
