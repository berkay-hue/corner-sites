// Sales Corner paneli · "odeme" modülü (ödeme formu, form doğrulama, abonelik özeti). app.js Planlar ya da Hesabım ilk açılırken (o modüllerden önce) import() ile yükler ve kur(C) çağırır.
// C: çekirdeğin paylaşılan bağları (oturum, rpc, yardımcılar, kabuk). Değişen çekirdek durumu C.<ad> ile okunur/yazılır.
export default function kur(C) {
const { PLAN_FALLBACK, S, SB_ANON, SITE, alanHatalari, api, busy, esc, fmtD, fmtN, go, msg, odemeAcik, render, sb, setMsg, yillikToplam } = C;
function odemeTutar(p, yillik) {
  const m = Number(p.aylik_tl) || 0, kdv = Number(S.odeme?.kdv) || 20;
  const brut = yillik ? yillikToplam(m) : m;
  return { net: Math.round(brut / (1 + kdv / 100)), brut, kdv };
}
function odemeForm(planlar) {
  // "test": 1 TL aylık test planı (yalnız yönetici; sunucu ayrıca denetler)
  const test = C.ODM.sec === "test" && !!S.odeme?.test && !!S.ben?.admin;
  const p = test ? { kod: "test", ad: "Test planı" } : planlar.find(x => x.kod === C.ODM.sec);
  if (!p || !odemeAcik()) return "";
  const y = test ? false : S.yillik, v = C.ODM.v, b = S.ben || {};
  const t = test ? { net: 0, brut: 1, kdv: 0 } : odemeTutar(p, y);
  const ad0 = String(b.ad || "").trim().split(/\s+/), soy0 = ad0.length > 1 ? ad0.pop() : "";
  const val = (k, d) => esc(v[k] ?? d ?? "");
  const donem = y ? "yıllık" : "aylık";
  // ≥1024 px iki sütun: solda fatura formu, sağda yapışkan sipariş özeti (DESIGN §5.11). Alan adları ve gizli alanların sırası sunucu sözleşmesidir.
  return `<section class="card odm" id="odeme-kutu" aria-labelledby="odm-t">
    <div class="odm-l">
      <h3 id="odm-t">${esc(p.ad)} · ${donem} abonelik</h3>
      <p class="hint odm-lead">Fatura bilgilerinizi girin; ardından iyzico'nun güvenli ödeme sayfasında kart bilgilerinizi gireceksiniz. Kart bilgileriniz bize ulaşmaz.</p>
      <form id="odeme-f" method="post" action="/api/app/odeme/sayfa" data-sk-noform novalidate>
        <input type="hidden" name="access_token" value=""><input type="hidden" name="apikey" value="">
        <input type="hidden" name="plan" value="${esc(p.kod)}"><input type="hidden" name="donem" value="${y ? "yillik" : "aylik"}">
        <fieldset class="fgrp"><legend>Kişi</legend><div class="grid2">
          <div class="f"><label for="o-ad">Ad</label><input class="in" id="o-ad" name="ad" maxlength="60" autocomplete="given-name" value="${val("ad", ad0.join(" "))}" required></div>
          <div class="f"><label for="o-soyad">Soyad</label><input class="in" id="o-soyad" name="soyad" maxlength="60" autocomplete="family-name" value="${val("soyad", soy0)}" required></div>
          <div class="f"><label for="o-tel">Cep telefonu</label><input class="in" id="o-tel" name="tel" inputmode="tel" maxlength="20" autocomplete="tel" placeholder="05xx xxx xx xx" value="${val("tel")}" required></div>
          <div class="f"><label for="o-kimlik">T.C. kimlik no ya da vergi no</label><input class="in" id="o-kimlik" name="kimlik" inputmode="numeric" maxlength="11" autocomplete="off" value="${val("kimlik")}" required></div>
        </div></fieldset>
        <fieldset class="fgrp"><legend>Adres</legend>
          <div class="f"><label for="o-adres">Fatura adresi</label><input class="in" id="o-adres" name="adres" maxlength="300" autocomplete="street-address" value="${val("adres")}" required></div>
          <div class="grid2"><div class="f"><label for="o-sehir">Şehir</label><input class="in" id="o-sehir" name="sehir" maxlength="60" autocomplete="address-level1" value="${val("sehir")}" required></div></div>
        </fieldset>
        <label class="chk odm-onay"><input type="checkbox" name="onay" value="1"${v.onay ? " checked" : ""}><span><a href="${SITE}/hizmet-sartlari" target="_blank" rel="noopener">Hizmet Şartları</a>, <a href="${SITE}/on-bilgilendirme-formu" target="_blank" rel="noopener">Ön Bilgilendirme Formu</a>, <a href="${SITE}/mesafeli-satis-sozlesmesi" target="_blank" rel="noopener">Mesafeli Satış Sözleşmesi</a> ve <a href="${SITE}/iade-politikasi" target="_blank" rel="noopener">Teslimat ve İade Şartları</a>'nı okudum; aboneliğin her ${y ? "yıl" : "ay"} aynı kartla otomatik yenileneceğini ve Hesabım sayfasından istediğim an iptal edebileceğimi; hizmetin ödeme onayıyla anında ifa edildiğinden cayma hakkımın bulunmadığını kabul ediyorum. Kişisel verilerim <a href="${SITE}/kvkk" target="_blank" rel="noopener">KVKK Aydınlatma Metni</a>'ne göre işlenir.</span></label>
        <div id="odm-m">${C.ODM.hata ? msg("err", esc(C.ODM.hata)) : ""}</div>
        <div class="odm-act"><button class="btn btn-p" type="submit">Ödemeye geç</button><button type="button" class="btn btn-g" data-odeme-kapat>Vazgeç</button></div>
      </form>
    </div>
    <aside class="odm-oz" aria-label="Sipariş özeti">
      <div class="odm-pl"><b>${esc(p.ad)}</b><span>${donem} abonelik</span></div>
      <div class="odm-tt"><b>₺${fmtN(t.brut)}</b><span>KDV dahil · ${y ? "yılda" : "ayda"} bir</span></div>
      <p class="hint">${test ? "Test: abonelik kaydı oluşur, hesabınızın mevcut planı değişmez. Denemeden sonra Hesabım'dan iptal edin." : `₺${fmtN(t.net)} + %${t.kdv} KDV`}</p>
      <img class="odm-iyz" src="/_a/odeme/iyzico_ile_ode_colored_horizontal.svg" alt="iyzico ile Öde" height="26" loading="lazy">
    </aside>
  </section>`;
}
// Bütün hatalı alanları birlikte döndürür ([[alan, ileti], …]); kurallar değişmedi
function odemeDogrula(f) {
  const tel = f.tel.value.replace(/[^\d+]/g, ""), kim = f.kimlik.value.replace(/\D/g, ""), h = [];
  if (f.ad.value.trim().length < 2) h.push([f.ad, "Ad gerekli."]);
  if (f.soyad.value.trim().length < 2) h.push([f.soyad, "Soyad gerekli."]);
  if (!/^(\+?90|0)?5\d{9}$/.test(tel)) h.push([f.tel, "Cep telefonu 05xx xxx xx xx biçiminde olmalı."]);
  if (!/^\d{10,11}$/.test(kim)) h.push([f.kimlik, "T.C. kimlik no (11 hane) ya da vergi no (10 hane) gerekli."]);
  if (f.adres.value.trim().length < 10) h.push([f.adres, "Fatura adresini eksiksiz yazın."]);
  if (f.sehir.value.trim().length < 2) h.push([f.sehir, "Şehir gerekli."]);
  if (!f.onay.checked) h.push([f.onay, "Devam etmek için koşulları onaylayın."]);
  return h;
}
function bindOdeme() {
  document.querySelectorAll("[data-odeme]").forEach(x => (x.onclick = () => {
    C.ODM.sec = x.dataset.odeme; C.ODM.hata = ""; render(); // Planlar ya da Hesabım: geçerli rota yeniden çizilir
    setTimeout(() => { const k = document.getElementById("odeme-kutu"); if (k) { k.scrollIntoView({ behavior: "smooth", block: "start" }); document.getElementById("o-ad")?.focus({ preventScroll: true }); } }, 0);
  }));
  const kap = document.querySelector("[data-odeme-kapat]");
  if (kap) kap.onclick = () => { C.ODM.sec = ""; C.ODM.hata = ""; render(); };
  const f = document.getElementById("odeme-f");
  if (!f) return;
  f.oninput = () => { for (const k of ["ad", "soyad", "tel", "kimlik", "adres", "sehir"]) C.ODM.v[k] = f[k].value; C.ODM.v.onay = f.onay.checked; };
  f.onsubmit = async e => {
    e.preventDefault();
    const h = odemeDogrula(f);
    if (h.length) { C.ODM.hata = h.length > 1 ? `Formda düzeltilmesi gereken ${h.length} alan var.` : h[0][1]; setMsg("odm-m", "err", esc(C.ODM.hata)); alanHatalari(f, h); return; }
    C.ODM.hata = ""; setMsg("odm-m");
    const btn = f.querySelector("[type=submit]");
    busy(btn, true, "Ödeme sayfası hazırlanıyor…");
    const { data } = await sb.auth.getSession();
    const tok = data.session?.access_token;
    if (!tok) { busy(btn, false); return go("giris"); }
    f.access_token.value = tok; f.apikey.value = SB_ANON;
    HTMLFormElement.prototype.submit.call(f);
  };
}
function abonelikBolum() {
  if (!odemeAcik() || !S.abonelik) return "";
  const a = S.abonelik, pl = (S.planlar || PLAN_FALLBACK).find(x => x.kod === a.plan);
  const DUR = { aktif: ["Etkin", "ok"], bekliyor: ["Onay bekliyor", "info"], odenmedi: ["Ödeme alınamadı", "bad"], iptal: ["İptal edildi", "warn"] };
  const [dt, dc] = DUR[a.durum] || [a.durum, ""];
  const iptalEdilebilir = a.durum === "aktif" || a.durum === "odenmedi";
  // Tek satır özet + satır içi iptal onayı (DESIGN §5.11)
  return `<section class="card pad abn" id="abonelik-bolum">
    <div class="abn-r"><div class="abn-t"><h3>Abonelik</h3><span class="pill ${dc}">${esc(dt)}</span></div>${iptalEdilebilir && !C.ODM.iptal ? `<button type="button" class="btn btn-g btn-s" data-abn-iptal>Aboneliği iptal et</button>` : ""}</div>
    <div id="abm">${C.ODM.sonuc === "tamam" ? msg("ok", "Ödemeniz alındı; planınız hesabınıza tanımlandı.") : C.ODM.sonuc === "hata" ? msg("err", "Ödeme tamamlanamadı. Kartınızdan çekim yapılmadıysa planlar sayfasından tekrar deneyebilirsiniz.") : ""}</div>
    <p>${[esc(pl?.ad || a.plan || ""), `${a.donem === "yillik" ? "yıllık" : "aylık"} ödeme`, "iyzico ile kartınızdan otomatik"].filter(Boolean).join(" · ")}</p>
    <p class="hint">${a.durum === "iptal" ? `Yenileme durduruldu. Planınız ${esc(fmtD(a.bitis))} tarihine kadar açık kalır.` : a.durum === "odenmedi" ? "Son yenileme ödemesi alınamadı. Kartınızı kontrol edin ya da bizimle iletişime geçin." : a.durum === "bekliyor" ? "Ödeme onayı bekleniyor; birkaç dakika içinde güncellenir." : `Sonraki yenileme: ${esc(fmtD(a.bitis))}`}</p>
    ${iptalEdilebilir && C.ODM.iptal ? `<div class="abn-ok"><span>Yenileme durdurulsun mu? Ödediğiniz dönemin sonuna kadar planınız açık kalır.</span><button type="button" class="btn btn-d btn-s" data-abn-iptal-ok>Aboneliği iptal et</button><button type="button" class="btn btn-g btn-s" data-abn-iptal-no>Vazgeç</button></div>` : ""}
  </section>`;
}

return { odemeForm, bindOdeme, abonelikBolum };
}
