// Sales Corner paneli · "fiyatlar" modülü. app.js rotaya girince import() ile yükler ve kur(C) çağırır.
// C: çekirdeğin paylaşılan bağları (oturum, rpc, yardımcılar, kabuk). Değişen çekirdek durumu C.<ad> ile okunur/yazılır.
export default function kur(C) {
const { hataKutu, MODS, NEDEN, ODEME_PLAN, PLAN_FALLBACK, PLAN_META, S, abonelikVar, bindOdeme, daysLeft, esc, fmtN, ic, kucuk, loadPlanlar, mad, msg, odemeAcik, odemeForm, odemeYukle, ozLink, ph, planAdi, shell, teklifLink, yillikToplam } = C;
// ---------- Fiyatlar ----------
async function pageFiyatlar() {
  const planlar = S.planlar || PLAN_FALLBACK;
  const b = S.ben, y = S.yillik;
  // Liste satırı: dahil olan "check", olmayan "x" ikonu (DESIGN §5.11)
  const li = t => `<li>${ic("check", 16)}<span>${esc(t)}</span></li>`;
  const yok = t => `<li class="no">${ic("x", 16)}<span><span class="sr">Dahil değil: </span>${esc(t)}</span></li>`;
  const satir = (q, k) => {
    const v = Number((q || {})[k] || 0);
    if (k === "takip") return v < 0 ? li(`Sınırsız firma için haftalık ${kucuk(mad(k))}`) : v ? li(`${fmtN(v)} firma için haftalık ${kucuk(mad(k))}`) : yok(mad(k));
    return v < 0 ? li(`Sınırsız ${kucuk(mad(k))}`) : v ? li(`Ayda ${fmtN(v)} ${kucuk(mad(k))}`) : yok(mad(k));
  };
  // T15 P1: dolgulu düğme yalnız öne çıkan planda; o plan zaten kullanılıyorsa birincil eylem bir üst planın düğmesidir (T27 B: etkin abonelikte de o düğme dolgulu .btn-p)
  const gorunen = planlar.filter(p => p.kod !== "deneme"), curI = gorunen.findIndex(p => b.plan === p.kod && b.aktif);
  const sonraki = curI >= 0 ? gorunen[curI + 1]?.kod : null;
  // Tur 31 B9: ödeme formu açıkken tek birincil "Ödemeye geç"; kart düğmeleri ikincil (btn-g), seçili kart aria-pressed + seçili kenarla gösterilir
  const odmAcik = odemeAcik() && !abonelikVar() && !!C.ODM.sec && (C.ODM.sec === "test" || planlar.some(x => x.kod === C.ODM.sec));
  const card = p => {
    const meta = PLAN_META[p.kod] || {}, cur = b.plan === p.kod && b.aktif, bir = p.kod === sonraki ? " data-birincil" : "";
    const simdiki = `<p class="plan-cur">${ic("check", 16)}Bu planı kullanıyorsunuz</p>`;
    const cta = cur && !(odemeAcik() && !abonelikVar()) ? simdiki
      : odemeAcik() && ODEME_PLAN.has(p.kod) && abonelikVar() ? (cur ? simdiki : `<a class="btn ${bir ? "btn-p" : "btn-g"} btn-w"${bir} href="${esc(teklifLink(`Panelden plan değişikliği talebi: ${p.ad} (${y ? "yıllık" : "aylık"} faturalama)\n\nNotumuz: `))}" data-teklif>${esc(mad("planIste"))}</a>`)
      : odemeAcik() && ODEME_PLAN.has(p.kod) ? `<button type="button" class="btn ${meta.hot && !odmAcik ? "btn-p" : "btn-g"} btn-w"${odmAcik ? "" : bir} data-odeme="${esc(p.kod)}" aria-pressed="${C.ODM.sec === p.kod}">${cur ? "Aboneliği başlat" : esc(mad("planBuSec"))}</button>`
      : p.kod === "ozel" ? `<a class="btn ${meta.hot ? "btn-p" : "btn-g"} btn-w"${bir} href="${esc(ozLink([planAdi(p.kod, p.ad)]))}" data-teklif>Teklif alın</a>`
      // Tur 39 S-01: ödeme kapalıyken talep satış ekibine gider; düğme bunu söyler, altında tek satır ipucu (subgrid 5 satır: düğme + ipucu tek hücrede)
      : `<div class="plan-cta"><a class="btn ${meta.hot ? "btn-p" : "btn-g"} btn-w"${bir} href="${esc(teklifLink(`Panelden plan talebi: ${p.ad} (${y ? "yıllık" : "aylık"} faturalama)\n\nNotumuz: `))}" data-teklif>Satış ekibiyle başlat</a><p class="hint plan-not">Talebiniz satış ekibimize iletilir.</p></div>`;
    const ust = `<div class="plan-h"><h3>${esc(planAdi(p.kod, p.ad))}</h3>${cur ? `<span class="pill ok">Mevcut plan</span>` : meta.hot ? `<span class="pill">En çok tercih edilen</span>` : ""}</div>`;
    if (p.kod === "ozel") return `<div class="card plan${cur ? " cur" : ""}">${ust}<p>${esc(meta.d)}</p><div class="price"><b>Teklif ile</b></div>
      <ul>${["Bütün araçlar, sınırsız kullanım", "CRM entegrasyonu (HubSpot, Pipedrive, Salesforce…)", "Şirketinize özel kişisel AI asistan", "Kendi süreçlerinize göre iş akışları", "Sunumlarda kendi logonuz", "Özel hesap yöneticisi"].map(li).join("")}</ul>${cta}</div>`;
    const m = Number(p.aylik_tl) || 0, yt = yillikToplam(m), fiyat = y ? Math.round(yt / 12) : m;
    return `<div class="card plan${meta.hot ? " hot" : ""}${cur ? " cur" : ""}">${ust}<p>${esc(meta.d || "")}</p>
      <div class="plan-f"><div class="price"><b class="num">₺${fmtN(fiyat)}</b><span>${Number(p.koltuk) > 1 ? `/ay · ${fmtN(p.koltuk)} kullanıcı` : "/kullanıcı/ay"}${y ? " · yıllık" : ""}</span></div>
      <span class="plan-kdv">${y ? `Yıllık ₺${fmtN(yt)} · ` : ""}KDV dahil</span></div>
      <ul>${MODS.map(x => satir(p.kota, x.k)).join("")}${(meta.ek || []).map(li).join("")}</ul>${cta}</div>`;
  };
  shell(`${ph("Planlar ve fiyatlar", "Ekibinizin büyüklüğüne göre seçin; istediğiniz zaman yükseltin.", `<div class="bill" role="group" aria-label="Faturalama"><button type="button" data-bill="0" aria-pressed="${!y}">Aylık</button><button type="button" data-bill="1" aria-pressed="${y}">Yıllık<em>%14 indirim</em></button></div>`)}
  ${b.plan === "deneme" && b.aktif ? msg("info", `${ic("gift", 16)}<span>Ücretsiz denemedesiniz: ${daysLeft(b.bitis)} gün kaldı. Plan seçtiğinizde kalan kullanım haklarınız yeni planınıza göre güncellenir.</span>`) : ""}
  ${!b.aktif ? msg("info", esc(NEDEN.sure()) + " Bir plan seçerek kaldığınız yerden devam edebilirsiniz; verileriniz ve geçmişiniz korunur.") : ""}
  ${S.odeme?.hata ? hataKutu({ baslik: "Ödeme seçenekleri yüklenemedi", metin: "Planları inceleyebilir, talebinizi satış ekibimize iletebilirsiniz.", yenile: "data-odm-yenile", cls: "odm-hk" }) : ""}
  ${odemeAcik() && abonelikVar() ? msg("info", `<span>Hesabınızda etkin bir abonelik var. Plan değiştirmek için bize yazın; aboneliğinizi <a href="#/hesap" data-hs="plan">Hesabım</a> sayfasından yönetebilirsiniz.</span>`) : ""}
  <div class="plans">${gorunen.map(card).join("")}</div>
  ${odemeAcik() && S.odeme?.test && S.ben?.admin && !abonelikVar() ? `<section class="card pad odm-test"><div class="row"><div><h3>1 TL test aboneliği</h3><p class="hint">Yalnız yönetici testi: ayda ₺1 çekilir, otomatik yenilemeyi denemek içindir.</p></div><button type="button" class="btn btn-g" data-odeme="test"${C.ODM.sec === "test" ? ' aria-pressed="true"' : ""}>Test aboneliği başlat</button></div></section>` : ""}
  ${odemeForm(planlar)}
  <div class="faq">
    <h2>Sık sorulanlar</h2>
    <details><summary>Plan seçince ne oluyor?</summary><p>${odemeAcik() ? "“Bu planı seç” ile fatura bilgilerinizi girip iyzico'nun güvenli ödeme sayfasında kartınızla abone olursunuz. Ödeme onaylanınca plan hesabınıza hemen tanımlanır ve yeni kotalar panelde görünür. Faturanız e-postanıza gönderilir." : "“Satış ekibiyle başlat” ile talebinizi iletin; ödeme ve fatura bilgisini sizinle netleştirip planınızı hesabınıza tanımlıyoruz. Plan tanımlandığı anda yeni kotalar panelde görünür."}</p></details>
    <details><summary>Kullanım hakları nasıl sayılıyor?</summary><p>Her başarılı ${["rakip", "sekans", "seo", "briefing"].map(k => esc(kucuk(mad(k)))).join(", ")} ya da ${esc(kucuk(mad("fireflies")))} o ayın hakkından bir düşer. Haklar her ayın başında (Türkiye saatiyle) yenilenir; kullanılmayan haklar devretmez. ${esc(mad("takip"))}’nda ise aylık hak yerine aynı anda takip edebileceğiniz firma sayısı sınırlıdır; her firma haftada bir otomatik taranır.</p></details>
    <details><summary>Yıllık ödemede ne kazanırım?</summary><p>Yıllık faturalamada aylık fiyata göre %14 indirim uygulanır; yıllık tutar tek seferde ödenir. Fiyatlara %20 KDV dahildir.</p></details>
    <details><summary>İptal edebilir miyim?</summary><p>${odemeAcik() ? "Evet. Hesabım sayfasındaki Abonelik bölümünden yenilemeyi istediğiniz an durdurursunuz; ödediğiniz dönemin sonuna kadar planınız açık kalır. Hesabınız ve geçmiş çalışmalarınız silinmez." : "Evet. Aylık planlarda dönem sonunda yenilemeyi durdurursunuz; hesabınız ve geçmiş çalışmalarınız silinmez."}</p></details>
    <details><summary>Verilerim güvende mi?</summary><p>Girdiğiniz bilgiler yalnızca istediğiniz çıktıyı üretmek için işlenir. Fireflies anahtarınız hesabınıza bağlı saklanır, sadece sizin toplantılarınızı okumak için kullanılır ve istediğiniz an kaldırabilirsiniz.</p></details>
    <details><summary>${esc(mad("ozel"))} neleri kapsar?</summary><p>CRM'inize (HubSpot, Pipedrive, Salesforce vb.) bağlanan, şirketinizin satış süreçlerine ve verilerine göre kurulan kişisel AI asistan ve iş akışları. Kapsamı ihtiyacınıza göre birlikte belirleyip teklif hazırlıyoruz.</p></details>
  </div>`);
  document.querySelectorAll("[data-bill]").forEach(x => (x.onclick = () => { S.yillik = x.dataset.bill === "1"; pageFiyatlar(); }));
  bindOdeme();
  const odmY = document.querySelector("[data-odm-yenile]");
  if (odmY) odmY.onclick = () => { S.odeme = null; pageFiyatlar(); };
  if (!S.planlar) { await loadPlanlar(); if (C.route === "fiyatlar") pageFiyatlar(); }
  if (!S.odeme) { await odemeYukle(); if (C.route === "fiyatlar") pageFiyatlar(); }
}

return { pageFiyatlar };
}
