// Sales Corner paneli · "paylas" modülü (paylaşım bağlantısı oluşturma/kapatma, paylaşılan çıktılar listesi). app.js araç sonucu ya da Hesabım ilk açılırken import() ile yükler ve kur(C) çağırır.
// C: çekirdeğin paylaşılan bağları (oturum, rpc, yardımcılar, kabuk). Değişen çekirdek durumu C.<ad> ile okunur/yazılır.
export default function kur(C) {
const { JOBS, PAY_MD, PAY_URL, S, busy, esc, fmtDT, hataBildir, hataKutu, hataMetni, htmlEkle, htmlYaz, kAd, linkBtn, mad, mdLine, mdT, renderJob, rpc, saveJobs, setMsg, sk, toast, odakVer } = C;
// Tur 32 B9: yükleme hatası görünümü → odak. Yalnız kullanıcı etkileşiminden ya da rota değişiminden sonra (navigator.userActivation;
// ilk soğuk açılışta odak taşınmaz). Odak rota başlığındaysa (#bar-t, rota değişimi) hata başlığına (odakVer kapsayıcıya tabindex=-1 verir);
// odak kaybolduysa (BODY / yeniden çizimle kopan "Tekrar dene") yeni "Tekrar dene"ye, yoksa başlığa. Kullanıcının odakladığı başka öğe korunur.
// Tur 35 A4: yükleme hatası tek kurala uyar (C.kutuOdak): odak kaybolmuşsa ya da rota başlığındaysa kutunun eylemine — 401'de
// "Yeniden giriş yap", yoksa "Tekrar dene", o da yoksa kutu başlığı; ilk açılışta da "Tekrar dene" sonrasında da aynı
const hataOdak = baslik => { const ae = document.activeElement;
  if (!ae || ae === document.body || !ae.isConnected || ae.matches("#bar-t, main.main")) C.kutuOdak(baslik); };
function paySec(k) {
  const j = JOBS[k];
  if (!j || j.state !== "done" || !PAY_MD[k]) return "";
  if (j.pay && j.payU === S.session?.user?.id) {
    const u = PAY_URL(j.pay);
    return `<div class="sec" id="pay-sec"><h4>Paylaşım linki</h4>
      <input class="in pay-in" readonly value="${esc(u)}" aria-label="Paylaşım linki" data-pay-in>
      <div class="row bas"><button class="btn btn-g btn-s" type="button" data-copy="${esc(u)}">Kopyala</button>${linkBtn(u, "Aç")}</div>
      <p class="form-not">Bağlantıyı bilen herkes bu çıktıyı görebilir. Paylaşımı Hesabım › Paylaşılan çıktılar bölümünden kapatabilirsiniz.</p></div>`;
  }
  return `<div class="sec" id="pay-sec"><h4>Paylaşım linki</h4>
    <p class="form-lead">Bu çıktının herkese açık, salt okunur bir sayfasını oluşturur. E-posta adresleri maskelenir; kullanım hakkınızdan düşmez.</p>
    <button class="btn btn-g btn-s" type="button" data-paylas="${esc(k)}" data-ck-modal-ac aria-haspopup="dialog" aria-expanded="false">Paylaşım linki oluştur</button></div>`;
}
// T29 B13: herkese açık bağlantı oluşturma onayı yerel <dialog> + showModal (yonetim islemDiyalog kalıbı): odak kutuda kalır,
// arka plan inert, Esc/Vazgeç/perde kapatır; kapanış eşzamanlı (aria-expanded + odak anında). İlk odak Vazgeç'te.
// Vazgeçince odak sayfadaki "Paylaşım linki oluştur" düğmesine, link oluşunca sonuçtaki "Kopyala" düğmesine gider. Kutu body'de durur.
const PAY_AC = k => `#pay-sec [data-paylas="${CSS.escape(k)}"]`;
function payDiyalog(k) {
  document.getElementById("pay-dlg")?.remove();
  htmlEkle(document.body, "beforeend", `<dialog class="kd pay-dlg" id="pay-dlg" aria-modal="true" aria-labelledby="pay-dlg-t" aria-describedby="pay-dlg-d">
    <h2 class="kd-t" id="pay-dlg-t">Paylaşım linki</h2>
    <p class="kd-d" id="pay-dlg-d">Bu çıktının herkese açık, salt okunur bir sayfasını oluşturur. E-posta adresleri maskelenir; kullanım hakkınızdan düşmez.</p>
    <div id="pay-m"></div>
    <div class="kd-a"><button class="btn btn-g" type="button" data-pay-vaz>Vazgeç</button><button class="btn btn-p" type="button" data-paylas="${esc(k)}" data-pay-onay>Paylaşım linki oluştur</button></div>
  </dialog>`);
  const d = document.getElementById("pay-dlg");
  let bitti = false;
  const tetik = () => document.querySelector(PAY_AC(k));
  const durum = ac => { const b = tetik(); if (b) b.setAttribute("aria-expanded", String(ac)); };
  const odakVer = () => {
    const g = (d.dataset.tamam && document.querySelector("#pay-sec [data-copy]")) || tetik();
    (g || document.getElementById("bar-t") || document.querySelector("main.main"))?.focus({ preventScroll: true });
  };
  const bitir = () => { if (bitti) return false; bitti = true; removeEventListener("hashchange", kapan); durum(false); return true; };
  const kapan = () => { bitir(); if (d.open) d.close(); odakVer(); };
  const mesgul = () => d.querySelector("[data-pay-onay]")?.getAttribute("aria-busy") === "true";
  d.querySelector("[data-pay-vaz]").onclick = kapan;
  d.addEventListener("cancel", e => { e.preventDefault(); if (!mesgul()) kapan(); }); // link oluşturulurken Esc kutuyu kapatmasın
  d.addEventListener("click", e => { if (e.target === d && !mesgul()) kapan(); }); // perde tıklaması
  addEventListener("hashchange", kapan);
  d.addEventListener("close", () => { const ilk = bitir(); d.remove(); if (ilk || !document.activeElement || document.activeElement === document.body) odakVer(); });
  d.kapan = kapan;
  durum(true);
  d.showModal();
  d.querySelector("[data-pay-vaz]").focus();
}
function payErr(e) {
  const c = String((e && e.code) || "");
  if (c === "54000") return "Bugünkü paylaşım sınırına ulaştınız (günde 30 link). Yarın tekrar deneyin.";
  if (c === "22023") return "Çıktı boş ya da paylaşım için çok uzun.";
  if (c === "P0002") return "Bu paylaşım bulunamadı; liste yenilendi.";
  return hataMetni(e, "Paylaşım şu an yapılamadı. Biraz sonra tekrar deneyin.").t;
}
async function paylas(k, btn) {
  const j = JOBS[k];
  if (!j || j.state !== "done" || !PAY_MD[k]) return;
  if (!btn?.hasAttribute("data-pay-onay")) return payDiyalog(k); // sayfadaki düğme onay kutusunu açar; oluşturma kutudaki düğmeyle
  let o = null;
  try { o = PAY_MD[k](j); } catch {}
  const m = o ? mdT(o.m) : "";
  if (!m) return setMsg("pay-m", "err", "Bu çıktıda paylaşılacak içerik bulunamadı.");
  if (new TextEncoder().encode(m).length > 204800) return setMsg("pay-m", "err", "Çıktı paylaşım için çok uzun (en fazla 200 KB).");
  const uid = S.session?.user?.id;
  setMsg("pay-m", "", "");
  busy(btn, true, "Link oluşturuluyor…");
  try {
    // mad(k): sunucuya giden başlık yedeği (o.b boşsa), gösterim değil
    const id = await rpc("app_cikti_paylas", { p_modul: k, p_baslik: mdLine(o.b).slice(0, 200) || mad(k), p_icerik: m });
    if (!/^[A-Za-z0-9_-]{22}$/.test(String(id))) throw new Error("gecersiz_yanit");
    if (JOBS[k] !== j || S.session?.user?.id !== uid) return;
    j.pay = id; j.payU = uid; saveJobs();
    C.PAY = { list: null, err: "", yuk: false };
    if (C.route === k) renderJob(k);
    const d = document.getElementById("pay-dlg");
    if (d) { busy(btn, false); d.dataset.tamam = "1"; d.kapan(); }
    toast("Paylaşım linki hazır ✓");
  } catch (e) {
    busy(btn, false);
    if (JOBS[k] === j && C.route === k) setMsg("pay-m", "err", esc(payErr(e)));
  }
}
function payBolum() {
  if (C.PAY.list === null && !C.PAY.err && !C.PAY.yuk) payYukle();
  const acik = C.PAY.list ? C.PAY.list.filter(x => !x.paylasim_iptal).length : 0;
  let body;
  if (C.PAY.err) body = hataKutu({ baslik: "Paylaşılan çıktılar yüklenemedi", metin: C.PAY.err.replace(/^Paylaşılan çıktılar yüklenemedi\.\s*/, "") || "Bağlantınızı kontrol edip yeniden deneyin.", yenile: "data-pay-yenile" });
  else if (!C.PAY.list) body = sk(2, { s: true, sr: "Paylaşılan çıktılar yükleniyor…" });
  else if (!C.PAY.list.length) body = `<p class="hs-yok">Henüz paylaştığınız bir çıktı yok. Araç sonuçlarındaki "Paylaşım linki oluştur" düğmesiyle bağlantı açabilirsiniz.</p>`;
  else body = `<div class="rows">${C.PAY.list.map(payRow).join("")}</div>`;
  return `<div class="hs-b" id="pay-bolum"><div class="hs-h"><h3>Paylaşılan çıktılar</h3>${C.PAY.list && C.PAY.list.length ? `<span class="pill ${acik ? "info" : ""}">${acik} açık</span>` : ""}</div>
    <p class="hint">Kapattığınız bağlantı hemen geçersiz olur; açan kişi "Bu bağlantı artık geçerli değil" mesajını görür.</p>
    <div id="paym"></div>${body}</div>`;
}
function payRow(x) {
  const acik = !x.paylasim_iptal, u = PAY_URL(x.paylas_id);
  return `<div class="rw s hs-r"><div class="rw-b"><span class="rw-t">${esc(kAd(x.modul, x.baslik))}</span><span class="rw-m" title="${esc((mad(x.modul) || x.modul) + " · " + fmtDT(x.olusturma))}">${esc(mad(x.modul) || x.modul)} · ${esc(fmtDT(x.olusturma))}</span></div>
    <div class="rw-a"><span class="pill ${acik ? "ok" : ""}">${acik ? "Açık" : "Kapalı"}</span>${acik ? `<button class="btn btn-g btn-s" type="button" data-copy="${esc(u)}">Linki kopyala</button>${linkBtn(u, "Aç")}<button class="btn btn-d btn-s" type="button" data-pay-kapat="${esc(x.id)}">Paylaşımı kapat</button>` : ""}</div></div>`;
}
async function payYukle() {
  const o = C.PAY;
  o.yuk = true; o.err = "";
  try { const r = await rpc("app_cikti_listem"); o.list = Array.isArray(r) ? r : []; }
  catch (e) { o.list = null; const t = payErr(e); o.err = /^Paylaşım şu an/.test(t) || /^Bu paylaşım/.test(t) ? "Paylaşılan çıktılar yüklenemedi. Biraz sonra tekrar deneyin." : t; }
  o.yuk = false;
  if (o === C.PAY) { payCiz(); if (o.err) hataOdak("#pay-bolum .hk-t"); }
}
function payCiz() { const el = document.getElementById("pay-bolum"); if (el) htmlYaz(el, payBolum(), "dis"); }
async function payKapat(id, btn) {
  const o = C.PAY;
  setMsg("paym", "", "");
  busy(btn, true, "Kapatılıyor…");
  try {
    await rpc("app_cikti_iptal", { p_id: id });
    if (o !== C.PAY) return;
    const x = (o.list || []).find(r => r.id === id);
    if (x) {
      x.paylasim_iptal = true;
      for (const k of Object.keys(JOBS)) if (JOBS[k] && JOBS[k].pay === x.paylas_id) { delete JOBS[k].pay; delete JOBS[k].payU; }
      saveJobs();
    }
    payCiz();
    toast("Paylaşım kapatıldı");
  } catch (e) {
    if (o !== C.PAY) return;
    if (String(e && e.code) === "P0002") { hataBildir(e, { metin: payErr(e) }); C.PAY = { list: null, err: "", yuk: false }; payCiz(); return; }
    busy(btn, false);
    setMsg("paym", "err", esc(payErr(e)));
  }
}

return { payBolum, payCiz, paySec, paylas, payKapat };
}
