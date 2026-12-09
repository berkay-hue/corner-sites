// Sales Corner paneli · "giris" modülü (oturumsuz ekranlar: Giriş, Kayıt ol, Şifre sıfırlama, Yeni şifre). Tur 35 A13: app.js'ten taşındı, davranış aynı.
// app.js oturum yokken bu dosyayı oturum isteğiyle paralel yükler ve kur(C) çağırır; çıkışta signOut ile birlikte bekler (ekran eşzamanlı çizilir, #em odağı korunur).
export default function kur(C) {
const { $app, MODS, PLAN_FALLBACK, S, SITE, busy, davetBekleyen, esc, go, hataIleti, htmlYaz, ic, kucuk, loadBen, loadPlanlar, logo, mad, msg, pwField, redirectTo, rpc, sb, setMsg, sonraki, toast, trErr } = C;
const artOnizleme = () => `<div class="art-onz" aria-hidden="true">
  <div class="onz-s"><i class="onz-lg"></i>${MODS.map((m, i) => `<span class="onz-n${i ? "" : " on"}">${ic(m.ik, 16)}<em>${esc(mad(m.k))}</em></span>`).join("")}</div>
  <div class="onz-m"><div class="onz-t"><b>${esc(mad("rakip"))}</b><i></i></div><div class="onz-k"><i></i><i></i><i></i></div><div class="onz-r"><i></i><i></i><i></i><i></i></div></div>
</div>`;
function authLayout(inner) {
  htmlYaz($app, `<div class="auth">
  <aside class="auth-art">
    <a class="brand" href="${SITE}/">${logo()}</a>
    <div class="art-b">
      <p class="art-t">Satışın ağır işini yapay zekâya bırakın.</p>
      <p class="lead">${["rakip", "sekans", "seo", "briefing", "fireflies"].map(k => esc(mad(k))).join(", ")} ve haftalık ${esc(mad("takip"))} tek panelde.</p>
      <ul class="auth-mods" aria-label="Paneldeki araçlar">${MODS.map(m => `<li class="card mod mini"><span class="mi" aria-hidden="true">${ic(m.ik, 20)}</span><b>${esc(mad(m.k))}</b><p><span>${esc(m.kisa)}</span></p></li>`).join("")}</ul>
      ${artOnizleme()}
    </div>
    <small>© ${new Date().getFullYear()} Sales Corner · <a href="${SITE}/kvkk">KVKK</a> · <a href="${SITE}/gizlilik-politikasi">Gizlilik</a> · <a href="${SITE}/cerez-politikasi">Çerez Politikası</a></small>
  </aside>
  <main class="auth-main"><div class="auth-card">
    <a class="brand" href="${SITE}/">${logo()}</a>
    <p class="auth-lead">Satışın ağır işini yapay zekâya bırakın.</p>
    <ul class="auth-pills" aria-label="Paneldeki araçlar">${MODS.map(m => `<li>${ic(m.ik, 16)}<span>${esc(mad(m.k))}</span></li>`).join("")}</ul>
    ${inner}
    <p class="auth-legal"><a href="${SITE}/kvkk">KVKK</a> · <a href="${SITE}/gizlilik-politikasi">Gizlilik</a> · <a href="${SITE}/cerez-politikasi">Çerez Politikası</a></p>
  </div></main>
</div>`);
}
const tabs = on => `<nav class="tabs" aria-label="Giriş ya da kayıt"><button type="button"${on === "giris" ? ' aria-current="page"' : ""} data-go="giris">Giriş yap</button><button type="button"${on === "kayit" ? ' aria-current="page"' : ""} data-go="kayit">Ücretsiz dene</button></nav>`;
const davetNot = t => (davetBekleyen() ? `<div class="trial-note">${ic("mail", 16)}<span>${t}</span></div>` : "");

function pageGiris() {
  authLayout(`<h1>Tekrar hoş geldiniz</h1><p class="sub">Hesabınıza giriş yapın.</p>${tabs("giris")}
  ${davetNot("Ekip davetiniz hazır. Davetin geldiği e-posta adresiyle giriş yapın; hesabınız yoksa “Ücretsiz dene” ile kayıt olun.")}
  <div id="m">${S.authErr ? msg("err", esc(trErr(S.authErr))) : ""}</div>
  <form id="f" data-sk-noform>
    <div class="f"><label for="em">E-posta</label><input class="in" id="em" type="email" autocomplete="email" required></div>
    <div class="f"><div class="row"><label for="pw">Şifre</label><button type="button" class="linkbtn" data-go="sifre">Şifremi unuttum</button></div>
      <div class="pw"><input class="in" id="pw" type="password" autocomplete="current-password" required><button type="button" data-eye="pw" aria-label="Şifreyi göster">Göster</button></div></div>
    <button class="btn btn-p btn-w" type="submit">Giriş yap</button>
  </form>`);
  S.authErr = "";
  const f = document.getElementById("f");
  f.onsubmit = async e => {
    e.preventDefault();
    const btn = f.querySelector("[type=submit]"), email = f.em.value.trim();
    busy(btn, true, "Giriş yapılıyor…"); setMsg("m");
    const { data, error } = await sb.auth.signInWithPassword({ email, password: f.pw.value });
    if (error) {
      busy(btn, false);
      const t = trErr(error);
      setMsg("m", "err", esc(t) + (/doğrulanmadı/.test(t) ? ` <button type="button" class="linkbtn" id="rs">Doğrulama e-postasını tekrar gönder</button>` : ""));
      const rs = document.getElementById("rs");
      if (rs) rs.onclick = () => resend(email);
      return;
    }
    S.session = data.session;
    await loadBen();
    go(sonraki());
  };
}
async function resend(email) {
  const { error } = await sb.auth.resend({ type: "signup", email, options: { emailRedirectTo: redirectTo() } });
  setMsg("m", error ? "err" : "ok", esc(error ? trErr(error) : "Doğrulama e-postası tekrar gönderildi. Gelen kutunuzu (ve spam klasörünü) kontrol edin."));
}
// Rakip Analizi denemede yoksa hangi planda açıldığı plan verisinden (sabit plan adı yok)
function rakipYokNot() {
  const ilk = (S.planlar || PLAN_FALLBACK).find(p => p.kod !== "deneme" && Number((p.kota || {}).rakip));
  return `${mad("rakip")} deneme planında yok${ilk ? `; ${ilk.ad} ve üstü planlarda açılır` : ""}.`;
}
function denemeOzet() {
  const deneme = (S.planlar || PLAN_FALLBACK).find(p => p.kod === "deneme") || PLAN_FALLBACK[0];
  const q = deneme.kota || {};
  const acik = MODS.filter(m => q[m.k]).map(m => m.k === "takip" ? `${q[m.k]} firma için ${kucuk(mad(m.k))}` : `${q[m.k]} ${kucuk(mad(m.k))}`);
  return `Denemede: ${acik.join(", ")}.${q.rakip ? "" : " " + rakipYokNot()}`;
}
async function pageKayit() {
  authLayout(`<h1>14 gün ücretsiz deneyin</h1><p class="sub">Kredi kartı gerekmez. Dakikalar içinde ilk analizinizi alın.</p>${tabs("kayit")}
  ${davetNot("Ekip davetiniz hazır. Davetin geldiği e-posta adresiyle kayıt olun; hesabınız varsa “Giriş yap” sekmesinden girin.")}
  <div class="trial-note">${ic("gift", 16)}<span id="trial-ozet">${esc(denemeOzet())}</span></div>
  <div id="m"></div>
  <form id="f" data-sk-noform>
    <div class="grid2">
      <div class="f"><label for="ad">Ad soyad</label><input class="in" id="ad" autocomplete="name" required maxlength="120"></div>
      <div class="f"><label for="sr">Şirket</label><input class="in" id="sr" autocomplete="organization" maxlength="160"></div>
    </div>
    <div class="f"><label for="em">İş e-postası</label><input class="in" id="em" type="email" autocomplete="email" required></div>
    ${pwField("pw", "Şifre", "new-password", 'minlength="8"', "En az 8 karakter")}
    <div class="f"><label class="chk"><input type="checkbox" id="ok" required><span><a href="${SITE}/kullanim-kosullari" target="_blank" rel="noopener">Kullanım koşullarını</a> ve <a href="${SITE}/hizmet-sartlari" target="_blank" rel="noopener">Hizmet Şartları</a>'nı kabul ediyorum. <a href="${SITE}/kvkk" target="_blank" rel="noopener">KVKK aydınlatma metnini</a> okudum.</span></label></div>
    <button class="btn btn-p btn-w" type="submit">Ücretsiz hesap oluştur</button>
  </form>`);
  const f = document.getElementById("f");
  f.onsubmit = async e => {
    e.preventDefault();
    const btn = f.querySelector("[type=submit]"), email = f.em.value.trim();
    if (f.pw.value.length < 8) return setMsg("m", "err", "Şifre en az 8 karakter olmalı.");
    busy(btn, true, "Hesap oluşturuluyor…"); setMsg("m");
    const { data, error } = await sb.auth.signUp({ email, password: f.pw.value, options: { emailRedirectTo: redirectTo(), data: { ad: f.ad.value.trim(), sirket: f.sr.value.trim() } } });
    busy(btn, false);
    if (error) return setMsg("m", "err", esc(trErr(error)));
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0)
      return setMsg("m", "err", "Bu e-posta ile zaten bir hesap var. <button type=\"button\" class=\"linkbtn\" data-go=\"giris\">Giriş yapın</button> ya da şifrenizi sıfırlayın.");
    if (data.session) {
      S.session = data.session;
      await loadBen();
      if (S.ben && (f.ad.value.trim() || f.sr.value.trim())) { try { S.ben = await rpc("app_profil", { p_ad: f.ad.value.trim(), p_sirket: f.sr.value.trim() }); } catch {} }
      return go(sonraki());
    }
    f.hidden = true;
    setMsg("m", "ok", `<div><b>Neredeyse hazır!</b><br><b>${esc(email)}</b> adresine bir doğrulama bağlantısı gönderdik. Bağlantıya tıklayınca paneliniz açılır.<br><button type="button" class="linkbtn" id="rs">E-posta gelmedi mi? Tekrar gönder</button></div>`);
    document.getElementById("rs").onclick = () => resend(email);
  };
  if (!S.planlar) loadPlanlar().then(() => { const o = document.getElementById("trial-ozet"); if (o) o.textContent = denemeOzet(); });
}
function pageSifre() {
  authLayout(`<h1>Şifrenizi sıfırlayın</h1><p class="sub">E-posta adresinizi girin, size bir sıfırlama bağlantısı gönderelim.</p>
  <div id="m"></div>
  <form id="f" data-sk-noform>
    <div class="f"><label for="em">E-posta</label><input class="in" id="em" type="email" autocomplete="email" required></div>
    <button class="btn btn-p btn-w" type="submit">Sıfırlama bağlantısı gönder</button>
  </form>
  <p class="auth-back"><button type="button" class="linkbtn" data-go="giris">← Girişe dön</button></p>`);
  const f = document.getElementById("f");
  f.onsubmit = async e => {
    e.preventDefault();
    const btn = f.querySelector("[type=submit]");
    busy(btn, true, "Gönderiliyor…");
    const { error } = await sb.auth.resetPasswordForEmail(f.em.value.trim(), { redirectTo: redirectTo() });
    busy(btn, false);
    // Hesap varlığını sızdırmamak için "kullanıcı yok" türü hatalar başarı gibi gösterilir; ağ/5xx/SMTP/rate-limit hataları gösterilir, form açık kalır.
    if (error && !/not.?found|no user|(does not|doesn't) exist/i.test(hataIleti(error))) return setMsg("m", "err", esc(trErr(error)));
    f.hidden = true;
    setMsg("m", "ok", "Bu adresle kayıtlı bir hesap varsa sıfırlama bağlantısı birkaç dakika içinde gelecek. Spam klasörünü de kontrol edin.");
  };
}
function pageYeniSifre() {
  authLayout(`<h1>Yeni şifre belirleyin</h1><p class="sub">Hesabınız için yeni bir şifre seçin.</p>
  <div id="m"></div>
  <form id="f" data-sk-noform>
    ${pwField("p1", "Yeni şifre", "new-password", 'minlength="8"', "En az 8 karakter")}
    ${pwField("p2", "Yeni şifre (tekrar)", "new-password", 'minlength="8"')}
    <button class="btn btn-p btn-w" type="submit">Şifreyi kaydet</button>
  </form>`);
  const f = document.getElementById("f");
  f.onsubmit = async e => {
    e.preventDefault();
    if (f.p1.value.length < 8) return setMsg("m", "err", "Şifre en az 8 karakter olmalı.");
    if (f.p1.value !== f.p2.value) return setMsg("m", "err", "Şifreler aynı değil.");
    const btn = f.querySelector("[type=submit]");
    busy(btn, true, "Kaydediliyor…");
    const { error } = await sb.auth.updateUser({ password: f.p1.value });
    busy(btn, false);
    if (error) return setMsg("m", "err", esc(trErr(error)));
    S.recovery = false;
    await loadBen();
    toast("Şifreniz güncellendi ✓");
    go(sonraki());
  };
}

return { pageGiris, pageKayit, pageSifre, pageYeniSifre };
}
