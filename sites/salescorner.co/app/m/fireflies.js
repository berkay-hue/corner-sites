// Sales Corner paneli · "fireflies" modülü. app.js rotaya girince import() ile yükler ve kur(C) çağırır.
// C: çekirdeğin paylaşılan bağları (oturum, rpc, yardımcılar, kabuk). Değişen çekirdek durumu C.<ad> ile okunur/yazılır.
export default function kur(C) {
const { JOBS, MOD, S, api, bindFfKey, durum, egBag, esc, ffConnect, fmtDT, formAlt, gate, hataKutu, ic, mad, ph, render, setMsg, shell, sk, startSync, toolShell, trKaynak, odakVer } = C;
// Tur 32 B9: yükleme hatası görünümü → odak. Yalnız kullanıcı etkileşiminden ya da rota değişiminden sonra (navigator.userActivation;
// ilk soğuk açılışta odak taşınmaz). Odak rota başlığındaysa (#bar-t, rota değişimi) hata başlığına (odakVer kapsayıcıya tabindex=-1 verir);
// odak kaybolduysa (BODY / yeniden çizimle kopan "Tekrar dene") yeni "Tekrar dene"ye, yoksa başlığa. Kullanıcının odakladığı başka öğe korunur.
// Tur 35 A4: yükleme hatası tek kurala uyar (C.kutuOdak): odak kaybolmuşsa ya da rota başlığındaysa kutunun eylemine — 401'de
// "Yeniden giriş yap", yoksa "Tekrar dene", o da yoksa kutu başlığı; ilk açılışta da "Tekrar dene" sonrasında da aynı
const hataOdak = baslik => { const ae = document.activeElement;
  if (!ae || ae === document.body || !ae.isConnected || ae.matches("#bar-t, main.main")) C.kutuOdak(baslik); };
async function loadFF(force) {
  if (C.FF.list && !force) return;
  C.FF.err = ""; C.FF.errKod = ""; C.FF.list = null;
  const r = await api("/api/app/fireflies/liste");
  if (r.success) C.FF.list = Array.isArray(r.toplantilar) ? r.toplantilar : [];
  else { C.FF.err = r.message; C.FF.errKod = r.status ? String(r.status) : "AĞ"; C.FF.list = []; } // Tur 29 kapı: kutuda "Kod:" satırı (T28 P4; durum yoksa ağ hatası)
}
function pageFireflies() {
  const b = S.ben;
  if (!b.fireflies) {
    shell(`${ph(mad("fireflies"), esc(MOD.fireflies.d) + egBag("fireflies"))}${gate("fireflies")}${ffConnect()}`);
    return bindFfKey(render);
  }
  const hkT = document.activeElement?.matches?.(".hk-t"); // Tur 32 B9: yeniden çizim hata başlığındaki odağı koparırsa yeni başlığa döner
  const fmtDur = d => (d ? `${Math.round(Number(d))} dk` : "");
  const ffMeta = t => `${fmtDT(t.date)}${t.duration ? " · " + fmtDur(t.duration) : ""}${t.participants?.length ? ` · ${t.participants.length} katılımcı` : ""}`; // Tur 27: kesilen meta satırının tam metni title'da
  const items = C.FF.list === null ? sk(4, { s: true, sr: "Görüşmeler yükleniyor…", cls: "isk-ff" })
    : C.FF.err ? hataKutu({ baslik: "Görüşmeler yüklenemedi", metin: trKaynak(C.FF.err, "Fireflies'a ulaşılamadı. Lütfen tekrar deneyin."), yenile: "data-ff-yenile", kod: C.FF.errKod, ek: `<a class="linkbtn" href="#/hesap">Anahtarı kontrol edin</a>`, cls: "hk-ff" })
    : !C.FF.list.length ? `<p class="hint">Fireflies hesabınızda henüz kayıtlı toplantı yok.</p>`
    : `<div class="rows ff-list" role="group" aria-labelledby="ff-lbl">${C.FF.list.map(t => `<button type="button" class="rw s" data-ff="${esc(t.id)}" aria-pressed="${C.FF.sel === t.id}"><span class="rw-b"><span class="rw-t">${esc(t.title || "Adsız toplantı")}</span><span class="rw-m" title="${esc(ffMeta(t))}">${esc(ffMeta(t))}</span></span><span class="ff-sec" aria-hidden="true">${ic("check", 16)}</span></button>`).join("")}</div>`;
  toolShell("fireflies", `<form id="f" data-sk-noform>
    <div class="row ff-top"><span class="pill ok">${ic("check", 16)}Bağlı</span><button type="button" class="iconbtn" id="ffr" aria-label="Görüşmeleri yenile" data-ipucu="Görüşmeleri yenile">${ic("refresh", 16)}</button></div>
    <p class="ff-lbl" id="ff-lbl">Son toplantılarınız</p>
    ${items}
    <div id="m"></div>
    ${formAlt("fireflies", `<button class="btn btn-p btn-w" type="submit"${C.FF.sel ? "" : " disabled"}>Seçili toplantıyı analiz et</button>`)}
  </form>`, "Fireflies kayıtlarınızı satış koçu gözüyle puanlar; itirazlar, BANT ve takip e-postası.");
  if (hkT && C.FF.err) hataOdak("#app .hk-t");
  const f = document.getElementById("f");
  document.getElementById("ffr").onclick = async () => { C.FF.list = null; render(); await loadFF(true); if (C.route === "fireflies") { render(); if (C.FF.err) hataOdak("#app .hk-t"); } };
  const ffy = document.querySelector("[data-ff-yenile]");
  if (ffy) ffy.onclick = () => document.getElementById("ffr").click();
  f.querySelectorAll("[data-ff]").forEach(x => (x.onclick = () => {
    C.FF.sel = x.dataset.ff;
    f.querySelectorAll("[data-ff]").forEach(y => y.setAttribute("aria-pressed", String(y === x)));
    const sb2 = f.querySelector("[type=submit]");
    if (durum("fireflies").ok && JOBS.fireflies?.state !== "run") sb2.disabled = false;
  }));
  f.onsubmit = e => {
    e.preventDefault();
    const t = (C.FF.list || []).find(x => x.id === C.FF.sel);
    if (!t) return setMsg("m", "err", "Önce bir toplantı seçin.");
    startSync("fireflies", "/api/app/fireflies/analiz", { id: t.id }, t.title || "Toplantı");
  };
  if (C.FF.list === null) loadFF().then(() => { if (C.route === "fireflies") { render(); if (C.FF.err) hataOdak("#app .hk-t"); } });
}
return { pageFireflies };
}
