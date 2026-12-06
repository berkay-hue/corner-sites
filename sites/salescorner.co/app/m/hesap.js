// Sales Corner paneli · "hesap" modülü. app.js rotaya girince import() ile yükler ve kur(C) çağırır.
// C: çekirdeğin paylaşılan bağları (oturum, rpc, yardımcılar, kabuk). Değişen çekirdek durumu C.<ad> ile okunur/yazılır.
export default function kur(C) {
const { FIRMA_ALAN, MODS, NEDEN, ODEME_PLAN, PLAN_FALLBACK, PLAN_META, S, abonelikBolum, abonelikVar, api, bindFfKey, bindOdeme, busy, daysLeft, durum, ekipBolum, esc, ffConnect, firmaEksik, firmaIste, fmtD, fmtN, hataKutu, loadBen, loadPlanlar, mad, msg, normUrl, odemeAcik, odemeForm, odemeYukle, payBolum, ph, planAdi, pwField, render, rpc, sb, seritGoster, setMsg, shell, sk, teklifLink, temaSeg, toast, trErr, yillikToplam } = C;
// ---------- Hesabım ----------
function firmaBolum(b) {
  firmaIste("hesap");
  const bas = sag => `<div class="sect-h"><h2 tabindex="-1">Firma profili</h2>${sag}</div>
    <p class="hint sect-d">Briefing ve sekanslar "biz kimiz, ne satıyoruz" bilgisini buradan alır. Bir kez doldurmanız yeterli.</p>`;
  if (C.FIRMA.v === undefined) return `<div id="firma">${bas("")}${sk(3, { s: true, sr: "Firma profili yükleniyor…" })}</div>`;
  if (C.FIRMA.err) return `<div id="firma">${bas("")}${hataKutu({ baslik: "Firma profili yüklenemedi", metin: C.FIRMA.err, yenile: "data-firma-yenile" })}</div>`;
  const f = C.FIRMA.v || {}, eksik = firmaEksik(f), dolu = FIRMA_ALAN.length - eksik.length;
  const ta = (id, lab, n, ph, hint = "") => `<div class="f"><label for="${id}">${lab}${hint ? ` <span class="hint">${hint}</span>` : ""}</label><textarea class="in" id="${id}" maxlength="${n}" rows="3" placeholder="${ph}">${esc(f[id] || "")}</textarea></div>`;
  const inp = (id, lab, n, ph, ex = "", hint = "") => `<div class="f"><label for="${id}">${lab}${hint ? ` <span class="hint">${hint}</span>` : ""}</label><input class="in" id="${id}" maxlength="${n}" placeholder="${ph}" value="${esc(f[id] || (id === "firma_adi" ? b.sirket || "" : ""))}"${ex}></div>`;
  return `<div id="firma">${bas(`<span class="pill ${eksik.length ? "warn" : "ok"}">${eksik.length ? `${dolu} / ${FIRMA_ALAN.length} dolu` : "Tamam"}</span>${eksik.length ? `<span class="meter" aria-hidden="true"><i data-pct="${(dolu / FIRMA_ALAN.length) * 100}"></i></span>` : ""}`)}
    <div id="fpm"></div>
    <form id="fpf" class="hs-fm" data-sk-noform>
      <div class="grid2">${inp("firma_adi", "Firma adı", 160, "Ör. Örnek Yazılım A.Ş.", " required")}${inp("web", "Web sitesi", 300, "ornek.com", ' inputmode="url"')}</div>
      ${inp("sektor", "Sektör", 160, "Ör. B2B SaaS, lojistik, üretim")}
      ${ta("urunler", "Ürün / hizmetler", 800, "Her satıra bir ürün ya da hizmet", "(satır başına bir tane, en fazla 6)")}
      ${ta("hedef", "Hedef müşteri", 600, "Hangi sektör, büyüklük ve roldeki kişilere satıyorsunuz?")}
      ${ta("deger", "Değer önerisi", 800, "Müşteriniz sizi neden seçiyor? Rakiplerden farkınız ne?")}
      <div class="grid2">${inp("rakipler", "Başlıca rakipler", 400, "rakip1.com, rakip2.com", "", "(virgülle)")}${inp("referanslar", "Referans müşteriler", 600, "Firma A, Firma B", "", "(virgülle)")}</div>
      <button class="btn btn-p" type="submit">Firma profilini kaydet</button>
    </form>${logoBolum(b, f)}</div>`;
}
// Sunum logosu: Profesyonel/Ekip/Özel (ve admin) kendi logosunu yükler; diğerlerinde sunumlarda Sales Corner logosu çıkar
const logoPro = b => !!(b && (b.admin || (["profesyonel", "ekip", "ozel"].includes(b.plan) && b.aktif)));
const LOGO_AK = /^[0-9a-f-]{36}$/;
let LOGO_YENI = null; // { veri, oran } — seçilip henüz kaydedilmemiş logo
function logoBolum(b, f) {
  const ak = LOGO_AK.test(String(f.logo_anahtar || "")) ? f.logo_anahtar : "";
  const kutu = src => `<div class="logo-k">${src}</div>`;
  const bas = `<div class="hs-h"><h3>Sunum logosu</h3><span class="pill acc">Pro</span></div>`;
  if (!logoPro(b)) return `<div class="hs-b" id="flogo">${bas}
    <p class="hint">Sunum ve raporlarınızda Sales Corner logosu yer alır. Profesyonel ve üstü planlarda kendi firma logonuzu koyabilirsiniz.</p>
    <div class="hs-ac"><a class="btn btn-g btn-s" href="#/fiyatlar">Planları gör</a></div></div>`;
  const yeni = LOGO_YENI;
  const gor = yeni ? `<img class="logo-i" src="${yeni.veri}" alt="Yeni logo önizleme">`
    : ak ? `<img class="logo-i" src="/api/app/logo/${ak}.png" alt="Firma logosu">`
    : `<span class="hint">Henüz logo yok. Sunumlarda Sales Corner logosu kullanılır.</span>`;
  return `<div class="hs-b" id="flogo">${bas}
    <p class="hint">Logonuz briefing, rakip analizi, sekans ve SEO çıktılarında Sales Corner logosunun yerine çıkar. PNG, JPG ya da WEBP; şeffaf arka planlı PNG en iyi sonucu verir.</p>
    <div id="flm"></div>
    ${kutu(gor)}
    <div class="hs-ac">
      <label class="btn btn-g btn-s">${ak || yeni ? "Başka logo seç" : "Logo seç"}<input type="file" id="flin" accept="image/png,image/jpeg,image/webp" hidden></label>
      ${yeni ? `<button class="btn btn-p btn-s" type="button" data-logo-kaydet>Logoyu kaydet</button><button class="btn btn-g btn-s" type="button" data-logo-vazgec>Vazgeç</button>` : ""}
      ${ak && !yeni ? `<button class="btn btn-g btn-s" type="button" data-logo-kaldir>Logoyu kaldır</button>` : ""}
    </div></div>`;
}
// Seçilen görseli tarayıcıda en fazla 600×300 PNG'ye küçültür (sunucu sınırı 400 bin karakter)
function logoHazirla(file) {
  return new Promise((ok, no) => {
    if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type)) return no(new Error("PNG, JPG ya da WEBP bir görsel seçin."));
    if (file.size > 8 * 1024 * 1024) return no(new Error("Görsel en fazla 8 MB olabilir."));
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const w0 = img.naturalWidth, h0 = img.naturalHeight;
      if (!w0 || !h0) return no(new Error("Görsel okunamadı."));
      const oran = w0 / h0;
      if (oran < 0.2 || oran > 10) return no(new Error("Logo çok ince ya da çok uzun. Daha dengeli oranlı bir logo deneyin."));
      let k = Math.min(1, 600 / w0, 300 / h0), veri = "";
      for (let i = 0; i < 6; i++) {
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        veri = c.toDataURL("image/png");
        if (veri.length <= 390000) return ok({ veri, oran: c.width / c.height });
        k *= 0.75;
      }
      no(new Error("Logo çok büyük. Daha sade ya da küçük bir görsel deneyin."));
    };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error("Görsel okunamadı.")); };
    img.src = url;
  });
}
function logoCiz() {
  const el = document.getElementById("flogo");
  if (el && S.ben) { el.outerHTML = logoBolum(S.ben, C.FIRMA.v || {}); bindLogo(); }
}
function bindLogo() {
  const el = document.getElementById("flogo"), inp = document.getElementById("flin");
  if (!el || !inp) return;
  inp.onchange = async () => {
    const file = inp.files && inp.files[0];
    if (!file) return;
    try { LOGO_YENI = await logoHazirla(file); logoCiz(); }
    catch (err) { setMsg("flm", "err", esc(err.message || "Görsel okunamadı.")); }
  };
  const kaydet = async (p_logo, p_oran, btn, yazi, tamam) => {
    busy(btn, true, yazi); setMsg("flm");
    const o = C.FIRMA; // istek sürerken çıkış/hesap değişirse sonucu yeni oturuma yazma
    try {
      const r = await rpc("app_firma_logo_kaydet", { p_logo, p_oran });
      if (o !== C.FIRMA) return;
      C.FIRMA = { v: r && typeof r === "object" ? r : o.v, yuk: false, err: "" };
      LOGO_YENI = null; logoCiz(); toast(tamam);
    } catch (err) { if (o !== C.FIRMA) return; busy(btn, false); setMsg("flm", "err", esc(trErr(err))); }
  };
  const k = el.querySelector("[data-logo-kaydet]");
  if (k) k.onclick = () => LOGO_YENI && kaydet(LOGO_YENI.veri, LOGO_YENI.oran, k, "Kaydediliyor…", "Logo kaydedildi ✓");
  const v = el.querySelector("[data-logo-vazgec]");
  if (v) v.onclick = () => { LOGO_YENI = null; logoCiz(); };
  const d = el.querySelector("[data-logo-kaldir]");
  if (d) d.onclick = () => kaydet(null, null, d, "Kaldırılıyor…", "Logo kaldırıldı");
}
function bindFirma() {
  bindLogo();
  const ff = document.getElementById("fpf");
  if (!ff) return;
  ff.onsubmit = async e => {
    e.preventDefault();
    const v = k => ff[k].value.trim();
    const web = v("web");
    if (web && !normUrl(web)) return setMsg("fpm", "err", "Web sitesini geçerli bir adres olarak girin (ör. ornek.com).");
    const urunler = ff.urunler.value.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    if (urunler.length > 6) return setMsg("fpm", "err", "En fazla 6 ürün ya da hizmet yazın (satır başına bir tane).");
    if (urunler.some(x => x.length > 120)) return setMsg("fpm", "err", "Her ürün satırı en fazla 120 karakter olabilir.");
    const btn = ff.querySelector("[type=submit]");
    busy(btn, true, "Kaydediliyor…"); setMsg("fpm");
    const o = C.FIRMA;
    try {
      const r = await rpc("app_firma_kaydet", { p: { firma_adi: v("firma_adi"), web: web ? normUrl(web) : "", sektor: v("sektor"), urunler: urunler.join("\n"), hedef: v("hedef"), deger: v("deger"), rakipler: v("rakipler"), referanslar: v("referanslar") } });
      if (o !== C.FIRMA) return;
      C.FIRMA = { v: r && typeof r === "object" ? r : null, yuk: false, err: "" };
      if (S.ben && !S.ben.sirket && C.FIRMA.v?.firma_adi) S.ben.sirket = C.FIRMA.v.firma_adi;
      toast("Firma profili kaydedildi ✓"); render();
    } catch (err) { if (o !== C.FIRMA) return; busy(btn, false); setMsg("fpm", "err", esc(trErr(err))); }
  };
}
// Deneme hatırlatma e-postaları tercihi (yalnız deneme planında görünür; okunamazsa bölüm gizlenir)
let BILD = { v: undefined, yuk: false };
function bildBolum(b) {
  if (b.plan !== "deneme" || !b.aktif || BILD.v === null) return "";
  return `<div class="hs-b" id="bild-sec"><div class="hs-h"><h3>E-posta bildirimleri</h3></div>
      <label class="chk hs-chk"><input type="checkbox" id="bild-dh" ${BILD.v !== false ? "checked" : ""} ${BILD.v === undefined ? "disabled" : ""}><span><b>Deneme hatırlatma e-postaları</b>
      <span class="hint">Denemenizin 1., 7., 12. ve 14. gününde ilk adımlar, henüz denemediğiniz araçlar ve planlar hakkında kısa birer e-posta gönderilir.</span></span></label></div>`;
}
function bindBild() {
  const cb = document.getElementById("bild-dh");
  if (!cb) return;
  const uygula = () => {
    const sec = document.getElementById("bild-sec"), c = document.getElementById("bild-dh");
    if (!sec || !c) return;
    if (BILD.v === null) { sec.remove(); return; }
    c.checked = BILD.v !== false; c.disabled = BILD.v === undefined;
  };
  if (BILD.v === undefined && !BILD.yuk) {
    BILD.yuk = true;
    sb.rpc("app_bildirim").then(({ data, error }) => { BILD.v = error || !data ? null : data.deneme_hatirlat !== false; }, () => { BILD.v = null; })
      .finally(() => { BILD.yuk = false; uygula(); });
  }
  cb.onchange = async () => {
    const v = cb.checked;
    cb.disabled = true;
    try {
      const { data, error } = await sb.rpc("app_bildirim", { p_deneme: v });
      if (error || !data) throw error || new Error("yok");
      BILD.v = data.deneme_hatirlat !== false;
      toast(BILD.v ? "Deneme hatırlatmaları açıldı ✓" : "Deneme hatırlatmaları kapatıldı");
    } catch { cb.checked = !v; toast("Tercih kaydedilemedi; biraz sonra tekrar deneyin."); }
    cb.disabled = false;
  };
}
// Hesabım bölüm gezgini: düğmeler (hash rotasıyla çakışmasın diye #bağlantı değil); URL'ye ve depoya yazılmaz.
// Sıra sayfadaki kart sırasıyla aynı (tek sütun); Görünüm yalnız tema seçici yüklüyse listelenir.
const hsBol = () => [["profil", "Profil"], ["sifre", "Şifre"], ...(window.__scTema ? [["gorunum", "Görünüm"]] : []), ["firma", "Firma profili"], ["ekip", "Ekip"], ["plan", "Plan ve kullanım"], ["baglanti", "Bağlantılar ve bildirimler"], ["oturum", "Oturum"]];
let HS_BOL = hsBol();
let HS_IO = [];
// Yatay kaydırılan bir şeritte (sekme/bölüm) etkin öğeyi görünür tutar; yalnız şerit kayar, sayfa kaymaz.
function hsGezgin() {
  HS_IO.forEach(o => o.disconnect()); HS_IO = [];
  const nav = document.querySelector(".hs-nav");
  if (!nav) return;
  const sec = k => document.querySelector(`.hs [data-sect="${k}"]`);
  const isaretle = k => nav.querySelectorAll("[data-hs-git]").forEach(x => {
    const on = x.dataset.hsGit === k;
    if (on === (x.getAttribute("aria-current") === "location")) return;
    if (on) x.setAttribute("aria-current", "location"); else x.removeAttribute("aria-current");
    if (on) seritGoster(nav, x);
  });
  const ust = () => (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bar")) || 56) + 120;
  const hesapla = () => {
    if (C.route !== "hesap" || !document.body.contains(nav)) { HS_IO.forEach(o => o.disconnect()); HS_IO = []; return; }
    let akt = HS_BOL[0][0];
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
      // Sayfa sonunda: ekranda başlığı görünen en alttaki bölüm etkin sayılır
      for (const [k] of HS_BOL) { const s = sec(k); if (s && s.getBoundingClientRect().top < window.innerHeight - 80) akt = k; }
    } else for (const [k] of HS_BOL) { const s = sec(k); if (s && s.getBoundingClientRect().top <= ust()) akt = k; }
    isaretle(akt);
  };
  nav.addEventListener("click", e => {
    const bt = e.target.closest("[data-hs-git]");
    const s = bt && sec(bt.dataset.hsGit);
    if (!s) return;
    s.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    const h = s.querySelector("h2, h3");
    if (h) h.focus({ preventScroll: true });
    isaretle(bt.dataset.hsGit);
  });
  if ("IntersectionObserver" in window) {
    // Üstten "ust" kadar aşağıdaki 1 px'lik çizgiyi geçen bölüm etkin olur; sayfa sonu ayrı izlenir
    const u = Math.round(ust()), alt = Math.max(0, window.innerHeight - u - 1);
    const cizgi = new IntersectionObserver(hesapla, { rootMargin: `-${u}px 0px -${alt}px 0px` });
    HS_BOL.forEach(([k]) => { const s = sec(k); if (s) cizgi.observe(s); });
    const son = new IntersectionObserver(hesapla, { threshold: [0, 1] });
    const out = document.querySelector(".hs .hs-out");
    if (out) son.observe(out);
    HS_IO = [cizgi, son];
  }
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => seritGoster(nav, nav.querySelector("[aria-current]"))); ro.observe(nav); HS_IO.push(ro); }
  hesapla();
}
function pageHesap() {
  const b = S.ben;
  HS_BOL = hsBol();
  const kalan = (m, d) => d.lim < 0 ? "Sınırsız" : !d.lim ? `<span class="mute">—</span>` : !b.aktif ? `<span class="mute">Süre doldu</span>`
    : `<span class="hs-kl"><span class="hs-kn">${Math.max(0, d.lim - d.kul)}${m.k === "takip" ? " firma" : ""}</span><span class="meter${d.kul >= d.lim ? " full" : d.kul / d.lim >= 0.8 ? " near" : ""}" aria-hidden="true"><i data-pct="${Math.min(100, (d.kul / d.lim) * 100)}"></i></span></span>`;
  shell(`${ph("Hesabım", "Profil, plan ve bağlantı ayarlarınız.")}
  <div class="hs">
    <nav class="hs-nav" aria-label="Hesap bölümleri"><ul>${HS_BOL.map(([k, t]) => `<li><button type="button" data-hs-git="${k}">${t}</button></li>`).join("")}</ul></nav>
    <div class="hs-c">
    <section class="sect hs-pro" data-sect="profil" aria-labelledby="hs-profil">
      <div class="card hs-k"><div class="sect-h"><h2 id="hs-profil" tabindex="-1">Profil</h2></div>
      <p class="hint sect-d">Adınız, şirketiniz ve giriş şifreniz.</p>
      <div id="pm"></div>
      <form id="pf" class="hs-fm" data-sk-noform><div class="grid2">
        <div class="f"><label for="ad">Ad soyad</label><input class="in" id="ad" maxlength="120" value="${esc(b.ad || "")}"></div>
        <div class="f"><label for="sr">Şirket</label><input class="in" id="sr" maxlength="160" value="${esc(b.sirket || "")}"></div></div>
        <div class="f"><label for="em">E-posta</label><input class="in" id="em" value="${esc(b.email)}" disabled></div>
        <button class="btn btn-g" type="submit">Kaydet</button></form></div>
      <div class="card hs-k hs-b" data-sect="sifre"><div class="sect-h hs-h"><h3 id="hs-sifre" tabindex="-1">Şifre değiştir</h3></div><div id="sm"></div>
        <form id="sf" class="hs-fm" data-sk-noform>${pwField("p1", "Yeni şifre", "new-password", 'minlength="8"')}${pwField("p2", "Yeni şifre (tekrar)", "new-password", 'minlength="8"')}<button class="btn btn-g" type="submit">Şifreyi güncelle</button></form></div>
      ${window.__scTema ? `<div class="card hs-k hs-b hs-gor" data-sect="gorunum"><div class="sect-h hs-h"><h3 id="hs-tema" tabindex="-1">Görünüm</h3></div>
        <p class="hint">Panelin renk teması bu cihazda saklanır. Sistem, cihazınızın açık/koyu ayarını izler.</p>${temaSeg("hs-tema")}</div>` : ""}
    </section>
    <section class="sect card hs-k" data-sect="firma" aria-label="Firma profili">${firmaBolum(b)}</section>
    <section class="sect card hs-k" data-sect="ekip" aria-labelledby="hs-ekip"><div class="sect-h"><h2 id="hs-ekip" tabindex="-1">Ekip</h2></div>
      <p class="hint sect-d">Ekip arkadaşlarınız ve paylaştığınız çıktı bağlantıları.</p>
      ${ekipBolum()}
      ${payBolum()}
    </section>
    <section class="sect card hs-k" data-sect="plan" aria-labelledby="hs-plan"><div class="sect-h"><h2 id="hs-plan" tabindex="-1">Plan ve kullanım</h2><span class="pill ${b.aktif ? "acc" : "warn"}">${esc(planAdi(b.plan, b.plan_ad))} · ${b.aktif ? "Geçerlilik: " + fmtD(b.bitis) : "süre doldu"}</span></div>
      <p class="hint sect-d">Bu ayki kullanımınız ve planınızın aylık hakları.</p>
      <div class="scroll-x hs-tw"><table class="tbl hs-tbl"><thead><tr><th scope="col">Araç</th><th scope="col" class="num">Bu ay (${esc(b.ay || "")})</th><th scope="col" class="num">Aylık hak</th><th scope="col" class="num">Kalan</th></tr></thead><tbody>
      ${MODS.map(m => { const d = durum(m.k); return `<tr><td>${esc(mad(m.k))}</td><td class="num" data-l="Bu ay">${d.kul}${m.k === "takip" ? " firma" : ""}</td><td class="num" data-l="Aylık hak">${d.lim < 0 ? "Sınırsız" : d.lim ? d.lim + (m.k === "takip" ? " firma (haftalık)" : "") : `<span class="mute">Plana dahil değil</span>`}</td><td class="num" data-l="Kalan">${kalan(m, d)}</td></tr>`; }).join("")}
      </tbody></table></div>
      ${hesapPlanBolum(b)}
    </section>
    <section class="sect card hs-k" data-sect="baglanti" aria-labelledby="hs-bag"><div class="sect-h"><h2 id="hs-bag" tabindex="-1">Bağlantılar ve bildirimler</h2></div>
      <p class="hint sect-d">Görüşme analizi için Fireflies bağlantınız ve e-posta tercihleriniz.</p>
      <div class="hs-b"><div class="hs-h"><h3>Fireflies bağlantısı</h3><span class="pill ${b.fireflies ? "ok" : ""}">${b.fireflies ? "Bağlı" : "Bağlı değil"}</span></div>
      ${b.fireflies ? `<p class="hint">Görüşme analizi için Fireflies hesabınız bağlı. Anahtarı değiştirmek için yenisini kaydedin.</p><div id="fkm"></div><div class="hs-ac"><button class="btn btn-d btn-s" type="button" id="ffdel">Bağlantıyı kaldır</button></div><details class="hs-dt"><summary>Anahtarı değiştir</summary>${ffConnect(true, true)}</details>` : ffConnect(true)}
      </div>
      ${bildBolum(b)}
    </section>
    <section class="sect card hs-out" data-sect="oturum" aria-labelledby="hs-out"><div><h2 id="hs-out" tabindex="-1">Oturum</h2><p class="hint">Bu cihazdaki oturumunuz kapanır.</p></div><button class="btn btn-g btn-s" type="button" data-logout>Çıkış yap</button></section>
    </div>
  </div>`);
  hsGezgin();
  const pf = document.getElementById("pf");
  pf.onsubmit = async e => {
    e.preventDefault();
    const btn = pf.querySelector("[type=submit]");
    busy(btn, true, "Kaydediliyor…");
    try { S.ben = await rpc("app_profil", { p_ad: pf.ad.value, p_sirket: pf.sr.value }); toast("Profil kaydedildi ✓"); render(); }
    catch (err) { busy(btn, false); setMsg("pm", "err", esc(trErr(err))); }
  };
  bindFirma();
  bindBild();
  bindAbonelik();
  bindHesapPlan();
  if (!S.odeme) odemeYukle().then(() => { if (C.route === "hesap") render(); });
  else if (odemeAcik() && !S.planlar) loadPlanlar().then(() => { if (C.route === "hesap") render(); });
  bindFfKey(render);
  const del = document.getElementById("ffdel");
  if (del) del.onclick = async () => {
    busy(del, true, "Kaldırılıyor…");
    try { await rpc("app_fireflies_kaydet", { p_key: "" }); await loadBen(); C.FF = { list: null, err: "", sel: "" }; toast("Fireflies bağlantısı kaldırıldı"); render(); }
    catch (err) { busy(del, false); setMsg("fkm", "err", esc(trErr(err))); }
  };
  const sf = document.getElementById("sf");
  sf.onsubmit = async e => {
    e.preventDefault();
    if (sf.p1.value.length < 8) return setMsg("sm", "err", "Şifre en az 8 karakter olmalı.");
    if (sf.p1.value !== sf.p2.value) return setMsg("sm", "err", "Şifreler aynı değil.");
    const btn = sf.querySelector("[type=submit]");
    busy(btn, true, "Güncelleniyor…");
    const { error } = await sb.auth.updateUser({ password: sf.p1.value });
    busy(btn, false);
    if (error) return setMsg("sm", "err", esc(trErr(error)));
    sf.reset(); setMsg("sm", "ok", "Şifreniz güncellendi.");
  };
}

function hesapPlanBolum(b) {
  // Hesabım · Plan (P11 paket 5). Ödeme kapalıysa yalnız eski yol: "Planları gör" (fiyatlar → iletişim formu).
  // Ödeme açıksa: abonelik özeti (app_abonelik_ben) ya da deneme/abonelik yok özeti + plan seçimi. Etkin abonelikte farklı plan
  // ödeme başlatmaz (sunucu app_odeme_kontrol "aktif" ile reddeder); iletişim formuna seçili planla yönlendirir.
  const ac = `<div class="hs-ac"><a class="btn btn-g btn-s" href="#/fiyatlar">Planları gör</a></div>`;
  if (!odemeAcik() || b.ekip_uye) return ac; // ekip üyesi planı ekip sahibinden alır (üst uyarıdaki "Plan seç" ile aynı kural)
  const planlar = S.planlar || PLAN_FALLBACK, y = S.yillik, abn = abonelikVar();
  const deneme = b.plan === "deneme" && b.aktif;
  const ozet = S.abonelik ? abonelikBolum() : `<section class="card pad abn" id="abonelik-bolum">
    <div class="abn-r"><div class="abn-t"><h3>Abonelik</h3><span class="pill${b.aktif ? "" : " warn"}">${deneme ? "Ücretsiz deneme" : "Abonelik yok"}</span></div></div>
    <p>${esc(planAdi(b.plan, b.plan_ad))} · ${!b.aktif ? "süre doldu" : deneme ? `${daysLeft(b.bitis)} gün kaldı` : `Geçerlilik: ${esc(fmtD(b.bitis))}`}</p>
    <p class="hint">${!b.aktif ? esc(NEDEN.sure()) + " Bir plan seçerek kaldığınız yerden devam edebilirsiniz." : deneme ? "Plan seçtiğinizde kalan kullanım haklarınız yeni planınıza göre güncellenir." : "Kartla otomatik yenilenen bir aboneliğiniz yok. Planınızı aşağıdan seçip abone olabilirsiniz."}</p>
  </section>`;
  const it = p => {
    const meta = PLAN_META[p.kod] || {}, mevcut = abn ? S.abonelik.plan === p.kod : b.plan === p.kod && b.aktif;
    const m = Number(p.aylik_tl) || 0, yt = yillikToplam(m), fiyat = y ? Math.round(yt / 12) : m;
    const bt = abn ? (mevcut ? ""
      : `<button type="button" class="btn btn-g btn-s" data-hp-degis="${esc(p.kod)}" aria-pressed="${C.HP.degis === p.kod}">Bu plana geç</button>`)
      : `<button type="button" class="btn ${meta.hot ? "btn-p" : "btn-g"} btn-s" data-odeme="${esc(p.kod)}" aria-pressed="${C.ODM.sec === p.kod}">${mevcut ? "Aboneliği başlat" : "Bu plana geç"}</button>`;
    return `<li class="hp-it${mevcut ? " cur" : ""}"><div class="hp-ad"><div class="hp-ad-h"><b>${esc(planAdi(p.kod, p.ad))}</b>${mevcut ? `<span class="pill ok">Mevcut plan</span>` : ""}</div><span>${esc(meta.d || "")}</span></div>
      <div class="hp-fy"><b class="num">₺${fmtN(fiyat)}</b><span>${Number(p.koltuk) > 1 ? `/ay · ${fmtN(p.koltuk)} kullanıcı` : "/kullanıcı/ay"}</span><span>${y ? `Yıllık ₺${fmtN(yt)} · ` : ""}KDV dahil</span></div>${bt}</li>`;
  };
  const hedef = abn ? planlar.find(p => p.kod === C.HP.degis && ODEME_PLAN.has(p.kod) && p.kod !== S.abonelik.plan) : null;
  const degis = hedef ? `<div class="hp-dg" id="hp-dg">${msg("info", `<span><b>Plan değişikliği için bize yazın.</b> Etkin aboneliğiniz varken panelden yeni bir ödeme başlatılmaz. Mesajınıza ${esc(planAdi(hedef.kod, hedef.ad))} planını ve ödeme dönemini ekledik.</span>`)}
    <div class="hs-ac"><a class="btn btn-p btn-s" href="${esc(teklifLink(`Panelden plan değişikliği talebi: ${hedef.ad} (${y ? "yıllık" : "aylık"} faturalama)\n\nNotumuz: `))}" data-teklif>Bize yazın</a><button type="button" class="btn btn-g btn-s" data-hp-vazgec>Vazgeç</button></div></div>` : "";
  return `${ozet}
    <div class="hp" id="hp-sec">
      <div class="hp-h"><h3 id="hp-t">${abn || (b.aktif && b.plan !== "deneme") ? "Plan değiştir" : "Plan seçin"}</h3><div class="bill" role="group" aria-label="Faturalama"><button type="button" data-bill="0" aria-pressed="${!y}">Aylık</button><button type="button" data-bill="1" aria-pressed="${y}">Yıllık<em>%14 indirim</em></button></div></div>
      <p class="hint">${abn ? "Etkin aboneliğiniz var. Farklı bir plan seçtiğinizde talebinizi iletişim formundan bize iletirsiniz." : "Planı ve ödeme dönemini seçin; fatura bilgilerinizi girip iyzico'nun güvenli ödeme sayfasında kartınızla abone olursunuz."}</p>
      <ul class="hp-l" aria-labelledby="hp-t">${planlar.filter(p => ODEME_PLAN.has(p.kod)).map(it).join("")}</ul>
      ${degis}
      ${abn ? "" : odemeForm(planlar)}
    </div>
    ${ac}`;
}
function bindHesapPlan() {
  const kut = document.getElementById("hp-sec");
  if (!kut) return;
  kut.querySelectorAll("[data-bill]").forEach(x => (x.onclick = () => { S.yillik = x.dataset.bill === "1"; render(); document.querySelector(`#hp-sec [data-bill="${x.dataset.bill}"]`)?.focus({ preventScroll: true }); }));
  kut.querySelectorAll("[data-hp-degis]").forEach(x => (x.onclick = () => {
    C.HP.degis = x.dataset.hpDegis; render();
    const d = document.getElementById("hp-dg");
    if (d) { d.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); d.querySelector("a")?.focus({ preventScroll: true }); }
  }));
  const vz = kut.querySelector("[data-hp-vazgec]");
  if (vz) vz.onclick = () => { const k = C.HP.degis; C.HP.degis = ""; render(); document.querySelector(`#hp-sec [data-hp-degis="${k}"]`)?.focus({ preventScroll: true }); };
  bindOdeme();
}
function bindAbonelik() {
  const i1 = document.querySelector("[data-abn-iptal]"), ok = document.querySelector("[data-abn-iptal-ok]"), no = document.querySelector("[data-abn-iptal-no]");
  if (i1) i1.onclick = () => { C.ODM.iptal = true; C.ODM.sonuc = ""; render(); };
  if (no) no.onclick = () => { C.ODM.iptal = false; render(); };
  if (ok) ok.onclick = async () => {
    busy(ok, true, "İptal ediliyor…");
    const r = await api("/api/app/odeme/iptal", {});
    if (!r.success) { busy(ok, false); return setMsg("abm", "err", esc(r.message || "İptal tamamlanamadı. Lütfen tekrar deneyin.")); }
    C.ODM.iptal = false;
    S.abonelik = { ...S.abonelik, durum: "iptal", bitis: r.bitis || S.abonelik.bitis };
    toast("Abonelik iptal edildi; dönem sonuna kadar planınız açık");
    render();
  };
}
return { pageHesap, firmaBolum, bindFirma, sifirla() { LOGO_YENI = null; BILD = { v: undefined, yuk: false }; } };
}
