// Sales Corner paneli · "yonetim-islem" alt modülü (Tur 36 PJ P3): yönetimin nadir yolları. Plan ata / e-posta diyaloğu, hesap kapatma onayı,
// elle e-posta gönderme ve CSV dışa aktarma. m/yonetim.js ilk gerektiğinde (ya da kullanıcılar sekmesi çizildikten sonra boşta) import() ile yükler ve kur(C, Y) çağırır.
// Y: yönetim modülünün iç bağları. ADM her kullanımda Y.adm() ile okunur (yonetim.js sifirla() nesneyi yenisiyle değiştirir). İşlevler yonetim.js'teki eski hâlleriyle aynı.
export default function kur(C, Y) {
const { busy, esc, ic, mad, planAdi, redirectTo, rpc, sb, setMsg, toast, today, trErr, alanHatalari, htmlEkle, alanKutuHata, hataMetni } = C;
const { admDurum, admLow, formDurum, hkod, kodSatir, loadAdm, pageAdmin } = Y;
function admCsv(rows, planlar) {
  const now = Date.now();
  const cell = v => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const head = ["E-posta", "Ad", "Şirket", "Durum", "Plan", "Bitiş", "Kayıt", "Son giriş", mad("takip"), "Bu ay kullanım", "Admin"];
  const lines = rows.map(r => [r.email, r.ad, r.sirket, admDurum(r, now)[0], r.plan ? ((planlar.find(p => p.kod === r.plan) || {}).ad || r.plan) : "", r.bitis ? new Date(r.bitis).toISOString().slice(0, 10) : "", r.kayit ? new Date(r.kayit).toISOString().slice(0, 10) : "", r.son_giris ? new Date(r.son_giris).toISOString().slice(0, 16).replace("T", " ") : "", r.takip_adet ?? 0, Object.entries(r.kullanim || {}).map(([k, v]) => `${k}:${v}`).join(" "), r.admin ? "evet" : ""].map(cell).join(";"));
  const blob = new Blob(["﻿" + [head.map(cell).join(";"), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `salescorner-kullanicilar-${today()}.csv`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function islemDiyalog(planlar, geriSec = null, dolu = null) {
  document.getElementById("adm-islem")?.remove();
  htmlEkle(document.body, "beforeend", `<dialog class="kd adm-dlg" id="adm-islem" aria-modal="true" aria-labelledby="adm-islem-t">
    <h2 class="kd-t" id="adm-islem-t">Plan ata</h2><div id="am"></div>
    <form id="af" data-sk-noform><div class="adm-f">
      <div class="f adm-fe"><label for="ae">Kullanıcı e-postası</label><input class="in" id="ae" type="email" autocomplete="off" required></div>
      <div class="f"><label for="ap">Plan</label><select class="in" id="ap">${planlar.map(p => `<option value="${esc(p.kod)}">${esc(planAdi(p.kod, p.ad))}</option>`).join("")}</select></div>
      <div class="f adm-fg"><label for="ag">Gün</label><input class="in" id="ag" type="number" min="0" max="3650" step="1" inputmode="numeric" aria-describedby="ag-ip"><p class="hint adm-ip" id="ag-ip">Boş bırakılırsa bitiş tarihi değişmez.</p></div></div>
      <p class="hint adm-hint">Ör. aylık plan için 30, yıllık için 365. Kullanıcının önce kayıt olmuş olması gerekir.</p></form>
    <section class="adm-ds" aria-labelledby="adm-mail-t"><h3 class="adm-h3" id="adm-mail-t">Kullanıcıya e-posta gönder</h3><div id="amm"></div>
    <form id="amf" data-sk-noform><div class="adm-f">
      <div class="adm-fb"><button class="btn btn-g btn-s" type="button" data-amail="dogrula">Doğrulama e-postası</button>
      <button class="btn btn-g btn-s" type="button" data-amail="sifre">Şifre yenileme e-postası</button></div></div>
      <p class="hint adm-hint">Yukarıdaki e-posta adresine gönderilir. Doğrulama e-postası yalnız e-postasını henüz onaylamamış kullanıcıya gider. Şifre yenileme bağlantısıyla kullanıcı yeni şifresini kendisi belirler. Aynı adrese en fazla dakikada bir gönderilebilir.</p></form></section>
    <div class="kd-a"><button class="btn btn-g" type="button" data-adm-vaz>Vazgeç</button><button class="btn btn-p" type="submit" form="af" data-ck-perf="form">Ata</button></div>
  </dialog>`);
  const d = document.getElementById("adm-islem"), af = d.querySelector("#af"), amf = d.querySelector("#amf");
  let calisiyor = false, geri = geriSec, bitti = false;
  const odakVer = () => {
    const g = (geri && document.querySelector(geri)) || document.getElementById("aform");
    (g || document.getElementById("bar-t") || document.querySelector("main.main"))?.focus({ preventScroll: true });
  };
  // Kapanış eşzamanlı: aria-expanded ve odak Esc/Vazgeç anında güncellenir ("close" olayı tarayıcıda gecikebilir).
  const bitir = () => { if (bitti) return false; bitti = true; removeEventListener("hashchange", kapan); formDurum(false); return true; };
  const kapan = () => { bitir(); if (d.open) d.close(); odakVer(); };
  d.querySelector("[data-adm-vaz]").onclick = kapan;
  d.addEventListener("cancel", e => { e.preventDefault(); if (!calisiyor) kapan(); }); // atama sürerken Esc kutuyu kapatmasın
  d.addEventListener("click", e => { if (e.target === d && !calisiyor) kapan(); }); // perde tıklaması
  addEventListener("hashchange", kapan);
  d.addEventListener("close", () => { // dışarıdan d.close() ya da iptal edilemeyen Esc
    const ilk = bitir();
    d.remove();
    if (ilk || !document.activeElement || document.activeElement === document.body) odakVer();
  });
  if (dolu) { af.ae.value = dolu.e; af.ap.value = dolu.p; }
  af.onsubmit = async e => {
    e.preventDefault();
    if (calisiyor) return;
    const btn = d.querySelector('[type=submit][form="af"]'); // Tur 30 B8: "Ata" alt çubukta (form="af"), Vazgeç solunda
    busy(btn, true, "Atanıyor…");
    const gun = af.ag.value.trim() === "" ? null : Number(af.ag.value);
    if (gun !== null && !(Number.isInteger(gun) && gun >= 0 && gun <= 3650)) { busy(btn, false); setMsg("am", "err", "Gün 0 ile 3650 arasında tam sayı olmalı."); alanKutuHata(af, [af.ag], document.getElementById("am")); return; }
    calisiyor = true;
    try {
      await rpc("app_admin_ata", { p_email: af.ae.value.trim(), p_plan: af.ap.value, p_gun: gun });
      calisiyor = false;
      toast("Plan atandı ✓");
      kapan();
      Y.adm().rows = null; await loadAdm();
      // Tur 30 B7: liste yeniden çizilince odak aynı tetikleyiciye (aynı data anahtarlı satır düğmesi ya da "Plan ata") döner
      if (C.route === "admin") { pageAdmin(); odakVer(); }
    } catch (err) {
      calisiyor = false; busy(btn, false);
      // Tur 30 B4: 400/422 → e-posta (ve gün) alanı aria-invalid + kutuya bağlı, odak ilk alanda; 5xx/ağ → "Kod:" satırı + Tekrar dene
      const hm = hataMetni(err), dog = /^(400|422|22023|23514)$/.test(String(hm.kod));
      const kodH = hm.kod ? ` <small class="hk-kod">Kod: ${esc(hm.kod)}</small>` : "";
      const tekrarH = !dog && hm.tekrar ? `<span class="hk-a"><button type="button" class="btn btn-g btn-s" data-adm-tekrar>${ic("refresh", 16)}Tekrar dene</button></span>`
        : String(hm.kod) === "401" ? '<span class="hk-a"><button type="button" class="btn btn-p btn-s" data-logout>Yeniden giriş yap</button></span>' : ""; // Tur 34 A13: oturum düştüyse giriş yolu
      setMsg("am", "err", `<div class="msg-g">${esc(hm.t)}${kodH}${tekrarH}</div>`);
      const kutu = document.getElementById("am");
      if (dog) { alanKutuHata(af, [af.ae, af.ag.value.trim() ? af.ag : null], kutu); return; }
      const tb = kutu.querySelector("[data-adm-tekrar]");
      if (tb) { tb.onclick = () => { setMsg("am"); btn.focus(); af.requestSubmit(btn); }; tb.focus(); } else kutu.querySelector("[data-logout]")?.focus();
    }
  };
  amf.querySelectorAll("[data-amail]").forEach(b => (b.onclick = async () => {
    const em = af.ae.value.trim(); // Tur 34 A20: tek e-posta alanı (#ae) iki görevde ortak
    if (!af.ae.checkValidity() || !em) { setMsg("amm"); alanHatalari(af, [[af.ae, "Geçerli bir e-posta adresi girin."]]); return; }
    busy(b, true, "Gönderiliyor…"); setMsg("amm");
    const r = await admMailGonder(b.dataset.amail, em);
    busy(b, false); setMsg("amm", r.ok ? "ok" : "err", esc(r.t) + (r.ok ? "" : kodSatir(r.k)));
  }));
  formDurum(true);
  d.showModal();
  af.ae.focus(); // Tur 30 B7: ilk odak e-posta alanında
}
// Hesap kapatma onayı: yerel <dialog> + showModal (odak kutunun içinde kalır, arka plan inert, Esc tarayıcıdan).
// İlk odak Vazgeç'te (birincil değil, güvenli seçenek); kapanınca odak satırın İşlemler düğmesine döner.
function kapatDiyalog(email, tetik, kapatYap) {
  document.getElementById("kd")?.remove();
  const det = tetik.closest("details.menu");
  const geriSec = det ? `summary[data-rm="${CSS.escape(email)}"]` : null;
  if (det) det.open = false;
  Y.adm().kapat = email;
  tetik.closest("tr")?.classList.add("adm-on");
  htmlEkle(document.body, "beforeend", `<dialog class="kd" id="kd" aria-modal="true" aria-labelledby="kd-t" aria-describedby="kd-d">
    <h2 class="kd-t" id="kd-t">Hesap kapatılsın mı?</h2>
    <div class="kd-d" id="kd-d"><p class="kd-e"><b>${esc(email)}</b></p>
      <ul class="kd-l"><li>Kullanıcı oturum açamaz ve araçları kullanamaz; denediğinde “Hesabınız kapatıldı” iletisini görür.</li><li>Hesabı istediğiniz zaman bu satırın menüsündeki <b>Hesabı aç</b> ile yeniden açabilirsiniz.</li><li>Yazdığınız neden yalnız yöneticilere görünür.</li></ul></div>
    <div class="f"><label for="kd-n">Neden <span class="kd-op">(isteğe bağlı)</span></label><input class="in" id="kd-n" maxlength="200" autocomplete="off"></div>
    <div class="kd-a"><button class="btn btn-g" type="button" data-kd-vaz>Vazgeç</button><button class="btn btn-d" type="button" data-kd-ok>Hesabı kapat</button></div>
  </dialog>`);
  const d = document.getElementById("kd"), ok = d.querySelector("[data-kd-ok]");
  let calisiyor = false;
  // Tur 34 A2: odak dönüşü close olayını beklemez (yük altında olay geç gelip odak BODY'de kalıyordu); kapanır kapanmaz tetikleyicinin ⋯ düğmesine,
  // liste bu arada yeniden çizilirse kısa bir süre sonra aynı seçiciyle yeniden denenir. Satır yoksa üst başlık/ana alan.
  const geriOdak = () => { const g = geriSec && document.querySelector(geriSec); (g || (tetik.isConnected && tetik.checkVisibility() ? tetik : null) || document.getElementById("bar-t") || document.querySelector("main.main"))?.focus({ preventScroll: !g }); };
  // Tur 35 A3: vazgeçilince (Vazgeç, Esc, perde) odak kutuyu açan "Hesabı kapat" öğesine döner: satırın menüsü yeniden açılır.
  // Belgedeki dış tıklama dinleyicisi menüyü aynı tıklamada kapattığından açma bir sonraki görev turuna bırakılır; o ana kadar odak ⋯ düğmesinde (BODY'ye düşmez).
  // Satır yeniden çizildiyse aynı e-postanın düğmesi aranır; bulunamazsa ⋯ düğmesinde kalınır. İşlem tamamlanınca öğe değiştiği için yalnız ⋯ düğmesine dönülür.
  const tetikGeri = () => { geriOdak(); setTimeout(() => {
    if (document.querySelector("dialog[open]")) return;
    const g = geriSec && document.querySelector(geriSec), m = (tetik.isConnected ? tetik.closest("details.menu") : null) || g?.closest("details.menu");
    if (!m) return;
    const a = document.activeElement; if (a && a !== document.body && a.isConnected && !m.contains(a)) return; // kullanıcı bu arada başka yere geçtiyse dokunma
    m.open = true;
    const t = tetik.isConnected && m.contains(tetik) ? tetik : m.querySelector(`[data-kapat="${CSS.escape(email)}"]`);
    if (t && t.checkVisibility()) t.focus(); else { m.open = false; geriOdak(); }
  }, 0); };
  const kapan = (tamam) => { if (!d.open) return; d.close(); if (tamam === true) geriOdak(); else tetikGeri(); setTimeout(() => { const a = document.activeElement; if (!a || a === document.body || !a.isConnected) geriOdak(); }, 300); };
  d.querySelector("[data-kd-vaz]").onclick = () => kapan();
  d.addEventListener("cancel", e => { e.preventDefault(); if (!calisiyor) kapan(); }); // istek sürerken Esc kutuyu kapatmasın; Esc = Vazgeç (aynı odak dönüşü)
  d.addEventListener("click", e => { if (e.target === d && !calisiyor) kapan(); }); // perde tıklaması
  // Tur 32 A3: Neden alanında Esc de kutuyu kapatır (yalnız tarayıcı "cancel"ine bırakılmaz); odak "close"da satırın ⋯ düğmesine döner
  d.querySelector("#kd-n").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); ok.click(); } else if (e.key === "Escape" && !e.isComposing) { e.preventDefault(); e.stopPropagation(); if (!calisiyor) kapan(); } });
  d.addEventListener("close", () => {
    d.remove();
    if (Y.adm().kapat === email) { Y.adm().kapat = ""; document.querySelector("tr.adm-on")?.classList.remove("adm-on"); }
    const a = document.activeElement; if (!a || a === document.body || !a.isConnected) geriOdak(); // perde/tarayıcı kapanışı (cancel'sız) için
  });
  ok.onclick = async () => {
    if (calisiyor) return;
    calisiyor = true;
    const tamam = await kapatYap(email, true, d.querySelector("#kd-n").value.trim(), ok);
    calisiyor = false;
    if (tamam) kapan(true); else if (ok.isConnected) ok.focus();
  };
  d.showModal();
  d.querySelector("[data-kd-vaz]").focus();
}
// Yönetici, bir kullanıcıya doğrulama ya da şifre yenileme e-postasını elle yeniden gönderir (Supabase Auth'un kendi e-postaları, aynı şablonlar).
async function admMailGonder(tur, email) {
  const kim = (Y.adm().rows || []).find(r => admLow(r.email) === admLow(email));
  if (!kim) return { ok: false, t: "Bu e-posta ile kayıtlı kullanıcı yok." };
  if (tur === "dogrula" && kim.onayli) return { ok: false, t: "Bu kullanıcının e-postası zaten doğrulanmış. Gerekirse şifre yenileme e-postası gönderin." };
  try {
    const { error } = tur === "dogrula"
      ? await sb.auth.resend({ type: "signup", email: kim.email, options: { emailRedirectTo: redirectTo() } })
      : await sb.auth.resetPasswordForEmail(kim.email, { redirectTo: redirectTo() });
    if (error) throw error;
    return { ok: true, t: `${tur === "dogrula" ? "Doğrulama" : "Şifre yenileme"} e-postası ${kim.email} adresine gönderildi ✓` };
  } catch (e) { return { ok: false, t: trErr(e), k: hkod(e), e }; }
}
return { admCsv, islemDiyalog, kapatDiyalog, admMailGonder };
}
