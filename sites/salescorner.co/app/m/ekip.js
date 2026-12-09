// Sales Corner paneli · "ekip" modülü (ekip daveti, klasör sayfası, klasöre kaydet, Hesabım › Ekip). app.js #/klasor, #/davet ya da Hesabım ilk açılırken (panel boştayken de önceden kurar) import() ile yükler ve kur(C) çağırır.
// C: çekirdeğin paylaşılan bağları (oturum, rpc, yardımcılar, kabuk). Değişen çekirdek durumu C.<ad> ile okunur/yazılır.
export default function kur(C) {
const { $app, EPOSTA_RX, JOBS, MOD, MODS, PAY_MD, PLAN_FALLBACK, S, SITE, acilRpc, api, busy, davetBekleyen, durum, ekErr, ekipAd, ekipBos, erpc, esc, fmtD, fmtDT, fmtN, geriAlBildir, go, hataBildir, hataKutu, htmlParca, htmlYaz, ic, kAd, rwT, klasorA, klasorAd, klasorBos, klasorEkip, loadBen, logo, mad, odakVer, mdLine, mdT, msg, panelGit, ph, planAdi, planEylem, render, renderJob, safeUrl, saveJobs, setMsg, shell, sk, skMetin, store, toast, yukselt, alanKutuHata } = C;
// Tur 32 B9: yükleme hatası görünümü → odak. Yalnız kullanıcı etkileşiminden ya da rota değişiminden sonra (navigator.userActivation;
// ilk soğuk açılışta odak taşınmaz). Odak rota başlığındaysa (#bar-t, rota değişimi) hata başlığına (odakVer kapsayıcıya tabindex=-1 verir);
// odak kaybolduysa (BODY / yeniden çizimle kopan "Tekrar dene") yeni "Tekrar dene"ye, yoksa başlığa. Kullanıcının odakladığı başka öğe korunur.
// Tur 35 A4: yükleme hatası tek kurala uyar (C.kutuOdak): odak kaybolmuşsa ya da rota başlığındaysa kutunun eylemine — 401'de
// "Yeniden giriş yap", yoksa "Tekrar dene", o da yoksa kutu başlığı; ilk açılışta da "Tekrar dene" sonrasında da aynı
const hataOdak = baslik => { const ae = document.activeElement;
  if (!ae || ae === document.body || !ae.isConnected || ae.matches("#bar-t, main.main")) C.kutuOdak(baslik); };
const DAVET_NEDEN = {
  gecersiz: ["err", "Bu davet geçersiz ya da süresi dolmuş. Ekip sahibinden yeni bir davet isteyin.", true],
  kendi: ["err", "Bu davet sizin ekibinize ait; kendi davetinizi kabul edemezsiniz.", true],
  onay: ["warn", "Daveti kabul etmeden önce e-posta adresinizi doğrulayın. Gelen kutunuzdaki doğrulama bağlantısına tıklayıp tekrar deneyin.", false],
  eposta: ["warn", "Bu davet başka bir e-posta adresine gönderilmiş. Davetin geldiği e-posta adresiyle giriş yapın.", false],
  baska_ekip: ["err", "Zaten başka bir ekiptesiniz. Bu daveti kabul etmek için önce Hesabım › Ekip bölümünden mevcut ekipten ayrılın.", true],
  sahip: ["err", "Kendi ekibinizde kullanıcılar var; başka bir ekibe katılamazsınız.", true],
  sahip_plan: ["err", "Ekip sahibinin planı şu an etkin değil. Ekip sahibiyle iletişime geçin.", true],
  koltuk: ["err", "Bu ekip dolu. Ekip sahibinin yer açması gerekiyor.", true],
};
function pageDavet() {
  const j = davetBekleyen(), b = S.ben, r = C.DAVET.sonuc;
  let body;
  if (r && r.ok) {
    body = `${msg("ok", `${ic("check", 16)}<span><b>${esc(ekipAd(r.sahip))}</b> ekibine katıldınız. Araçlardaki kullanımınız ekip planından düşer; ekip klasörünü birlikte kullanırsınız.</span>`)}
      <div class="dv-a"><a class="btn btn-p btn-w" href="#/panel">${panelGit()}</a><a class="btn btn-g btn-w" href="#/klasor">Klasörü aç</a></div>`;
  } else if (!j) {
    body = `${msg("info", "Bekleyen bir ekip davetiniz yok. Davet bağlantısını e-postanızdan yeniden açabilirsiniz.")}
      <div class="dv-a"><a class="btn btn-g btn-w" href="#/panel">${panelGit()}</a></div>`;
  } else {
    body = `<p class="dv-p">Sales Corner'da bir ekibe davet edildiniz. Daveti <b>${esc(b.email)}</b> hesabıyla kabul ediyorsunuz.</p>
      <ul class="dv-l">
        <li>${ic("check", 16)}<span>Araçları kullandığınızda kullanım ekip sahibinin plan hakkından düşer.</span></li>
        <li>${ic("check", 16)}<span>Ekip klasörüne kaydettiğiniz çıktıları ekipteki herkes görür.</span></li>
        <li>${ic("check", 16)}<span>İstediğiniz zaman Hesabım › Ekip bölümünden ayrılabilirsiniz.</span></li></ul>
      <div class="dv-a"><button class="btn btn-p btn-w" type="button" data-davet-kabul>Daveti kabul et</button><button class="btn btn-g btn-w" type="button" data-davet-red>Vazgeç</button></div>
      <div id="dvm"></div>
      <p class="dv-o"><button class="linkbtn" type="button" data-logout>Başka hesapla giriş yap</button></p>`;
  }
  // Sade kabuk: sol menü, üst bar ve durum şeridi çizilmez (ortalı tek kart)
  htmlYaz($app, `<main class="auth-main solo"><div class="auth-card dv"><a class="brand" href="${SITE}/">${logo()}</a>
    <h1>${esc(mad("davet"))}</h1><p class="sub">Ekip arkadaşlarınızla aynı planı ve klasörü kullanın.</p>${body}</div></main>`);
}
async function davetKabul(btn) {
  const j = davetBekleyen();
  if (!j) return render();
  setMsg("dvm", "", "");
  busy(btn, true, "Katılıyorsunuz…");
  let r;
  try { r = await erpc("app_ekip_kabul", { p_jeton: j }); }
  catch (e) { busy(btn, false); return setMsg("dvm", "err", esc(ekErr(e, "Davet şu an kabul edilemedi. Biraz sonra tekrar deneyin."))); }
  if (r && r.ok) {
    store.set("davet", null);
    C.DAVET = { sonuc: r };
    C.EKIP = ekipBos(); C.KLASOR = klasorBos();
    await loadBen();
    if (!S.ben) return render();
    toast(r.zaten ? "Zaten bu ekiptesiniz ✓" : "Ekibe katıldınız ✓");
    if (C.route === "davet") pageDavet(); else go("davet");
    return;
  }
  const n = DAVET_NEDEN[r && r.neden] || ["err", "Davet şu an kabul edilemedi. Biraz sonra tekrar deneyin.", false];
  busy(btn, false);
  if (n[2]) store.set("davet", null);
  setMsg("dvm", n[0], esc(n[1]));
  if (n[2] && btn) btn.remove();
}

// --- Ekip klasörü (#/klasor) ---
function pageKlasor() {
  const ekip = klasorEkip(), b = S.ben || {};
  // T15 P1: denemede, Başlangıç'ta ve süre dolunca "Ekibi yönet" Hesabım'da yalnız "plan seçin" diyen bir sekmeye çıkıyordu (çıkmaz yol).
  // Bu durumda düğme doğrudan çok kullanıcılı planı seçtirir (mevcut plan listesi; ödeme formunu açar, ödeme başlatmaz).
  const ekipPlan = (S.planlar || PLAN_FALLBACK).find(p => Number(p.koltuk) > 1 && p.aylik_tl);
  const ekipUst = !ekip && ekipPlan && (b.plan === "deneme" || b.plan === "baslangic" || !b.aktif);
  const ekipBtn = ekip ? "" : ekipUst
    ? `<a class="btn btn-g btn-s" href="#/fiyatlar" data-yukselt="${esc(ekipPlan.kod)}" data-ipucu="${esc(`${planAdi(ekipPlan.kod, ekipPlan.ad)} planında ${fmtN(ekipPlan.koltuk)} kullanıcı dahil`)}" aria-describedby="ekip-ip">${ic("user", 16)}<span>${esc(planAdi(ekipPlan.kod, ekipPlan.ad))} planını seç</span><span id="ekip-ip" hidden>${esc(`${planAdi(ekipPlan.kod, ekipPlan.ad)} planında ${fmtN(ekipPlan.koltuk)} kullanıcı dahil`)}</span></a>`
    : `<a class="btn btn-g btn-s" href="#/hesap" data-hs="ekip">Ekibi yönet</a>`;
  shell(`${ph(esc(klasorAd()), ekip ? "Ekipteki herkesin kaydettiği çıktılar burada toplanır." : "Kaydettiğiniz çıktılar burada saklanır. Profesyonel planda ekip arkadaşlarınızla paylaşılır.",
    `<div class="kl-a">${ekipBtn}<button class="iconbtn" type="button" data-klasor-yenile aria-label="Klasörü yenile" data-ipucu="Klasörü yenile">${ic("refresh", 16)}</button></div>`)}<div id="klasor-ic">${klasorIc()}</div>`);
  klSuzBagla();
  klasorBirincil();
}
// Tur 31 B1 (E1): kabuğun birincil işareti boşta (requestIdleCallback) konur; yüklü makinede ilk karede işaret yoktu.
// Klasör çizildiği anda aynı kuralla (görünen ilk .btn-p, yoksa [data-birincil]) eşzamanlı işaretlenir; boşta hesap aynı öğeyi bulur.
// Liste yüklenirken (iskelet) içerikte eylem yoktur: o sırada başlıktaki "Klasörü yenile" önerilen eylemdir (data-birincil),
// liste ya da boş durum gelince öneri içerikteki ilk eyleme ("Aç" / boş durum düğmesi / "Tekrar dene") geçer.
function klasorBirincil() {
  const kok = $app.querySelector("main"), ic = document.getElementById("klasor-ic");
  const yen = kok && kok.querySelector(".kl-a [data-klasor-yenile]");
  if (yen && ic) yen.toggleAttribute("data-birincil", !ic.querySelector(".btn-p, [data-birincil]"));
  if (!kok || kok.querySelector("[data-ck-birincil]")) return;
  const gor = e => e.getClientRects().length > 0;
  const b = [...kok.querySelectorAll(".btn-p")].find(gor) || [...kok.querySelectorAll("[data-birincil]")].find(gor);
  if (b) { b.setAttribute("data-ck-birincil", ""); b.classList.add("ck-btn--birincil"); }
}
// T15 P1: boş klasörde birincil eylem doğrudan açık ilk araca gider (Genel bakış üzerinden ikinci tıklama yok); açık araç yoksa Genel bakış.
function klasorBosEylem() {
  const m = S.ben?.aktif ? MODS.find(x => x.k !== "takip" && durum(x.k).ok) : null;
  return m ? `<a class="btn btn-p bos-a" href="#/${m.k}">${ic(m.ik, 16)}<span>${esc(mad(m.k))} başlat</span></a>` : `<a class="btn btn-p bos-a" href="#/panel">${panelGit()}</a>`;
}
function klasorIc() {
  const o = C.KLASOR;
  if (o.v === null && !o.err && !o.yuk) klasorYukle(); else klTazele(o);
  if (o.err) return hataKutu({ baslik: "Klasör yüklenemedi", metin: o.err.replace(/^Klasör yüklenemedi\.\s*/, ""), yenile: "data-klasor-yenile data-birincil", cls: "hk-c", kod: o.kod, tekrar: o.tekrar }); // Tur 27: Kod satırı (ör. 500, AĞ) öteki listelerle aynı
  if (!o.v) return sk(6, { sr: "Klasör yükleniyor…", cls: "isk-c kl-sk", a: true }); // Tur 30 B6: 6 satır, Aç + çöp yer tutucusu
  const ls = Array.isArray(o.v.liste) ? o.v.liste : [];
  if (!ls.length) return `<div class="empty"><span class="big" aria-hidden="true">${ic("folder", 20)}</span><b>Klasör henüz boş</b><p>Bir aracı çalıştırdıktan sonra sonuç sayfasındaki <b>“${esc(klasorA())} kaydet”</b> düğmesiyle çıktıyı buraya ekleyebilirsiniz.</p>${klasorBosEylem()}</div>`;
  // Tur 34 A15: iki ve daha çok kayıtta istemci tarafı arama (başlık, araç, kaydeden; sunucuya gitmez). Eşleşme yoksa boş durum + "Filtreyi temizle".
  const f = ls.length > 1 ? `<div class="lf"><input class="in" type="search" id="klq" aria-label="Klasörde ara" placeholder="Ara: başlık ya da araç" value="${esc(o.q || "")}" autocomplete="off" spellcheck="false" enterkeyhint="search"></div>` : "";
  return `${f}<div id="klm"></div><div class="rows kl">${ls.map(klasorRow).join("")}</div>${f ? lfBos("data-kl-temizle") : ""}`;
}
// Ortak boş filtre durumu (Klasör; Takip aynı kalıbı kendi modülünde kurar): mevcut .empty bileşeni, metni klSuz doldurur
const lfBos = a => `<div class="empty lf-bos" hidden><span class="big" aria-hidden="true">${ic("search", 20)}</span><b></b><p>Başka bir sözcük deneyin ya da filtreyi temizleyip tüm kayıtları görün.</p><button type="button" class="btn btn-g btn-s" ${a}>Filtreyi temizle</button></div>`;
const klAra = x => [kAd(x.modul, x.baslik, 1), MOD[x.modul] ? mad(x.modul) : x.modul, x.kaydeden || ""].join(" ").toLocaleLowerCase("tr");
function klSuz(duyur) {
  const kap = document.getElementById("klasor-ic"), ham = String(C.KLASOR.q || "").trim(), q = ham.toLocaleLowerCase("tr");
  if (!kap || !kap.querySelector("#klq")) return;
  let n = 0;
  kap.querySelectorAll(".kl-r[data-ara]").forEach(r => { const g = !q || r.dataset.ara.includes(q); r.hidden = !g; if (g) n++; });
  const bos = kap.querySelector(".lf-bos");
  if (bos) { bos.hidden = n > 0; bos.querySelector("b").textContent = `“${ham}” ile eşleşen kayıt yok.`; }
  if (duyur) C.srDuyur(n ? (q ? `${fmtN(n)} kayıt gösteriliyor.` : "Tüm kayıtlar gösteriliyor.") : `“${ham}” ile eşleşen kayıt yok.`);
}
function klSuzBagla() {
  const q = document.getElementById("klq");
  if (!q) return;
  q.oninput = () => { C.KLASOR.q = q.value; klSuz(true); };
  const t = document.querySelector("#klasor-ic [data-kl-temizle]");
  if (t) t.onclick = () => { C.KLASOR.q = ""; q.value = ""; klSuz(true); q.focus(); };
  klSuz(false);
}
// Klasör metni md* yardımcılarının ürettiği sade Markdown'dır: başlık, madde, kalın ve https bağlantısı okunur biçimde gösterilir.
// Önce her satır kaçırılır; yalnız bu dört kalıp etikete çevrilir. Kopyalanan metin ham Markdown olarak kalır.
const mdAc = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const mdSatir = s => esc(s)
  .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
  .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, (a, t, u) => { const x = safeUrl(mdAc(u)); return x ? `<a href="${esc(x)}" target="_blank" rel="noopener">${t}</a>` : a; });
function mdHtml(src) {
  const out = []; let ul = null, p = null;
  const kapat = () => {
    if (ul) { out.push(`<ul>${ul.join("")}</ul>`); ul = null; }
    if (p) { out.push(`<p>${p.join("<br>")}</p>`); p = null; }
  };
  for (const ham of String(src ?? "").replace(/\r\n?/g, "\n").split("\n")) {
    const l = ham.trimEnd(), h = /^(#{1,3})\s+(.+)$/.exec(l), li = /^\s*[-*]\s+(.+)$/.exec(l);
    if (!l.trim()) kapat();
    else if (h) { kapat(); const n = h[1].length + 2; out.push(`<h${n}>${mdSatir(h[2])}</h${n}>`); }
    else if (li) { if (p) kapat(); (ul || (ul = [])).push(`<li>${mdSatir(li[1])}</li>`); }
    else { if (ul) kapat(); (p || (p = [])).push(mdSatir(l.trim())); }
  }
  kapat();
  return out.join("");
}
// data-* öznitelikleri metin döner; RPC kimlikleri sayı. Karşılaştırma String ile, gönderim sayı ile.
const ekNum = v => (/^\d+$/.test(String(v)) ? Number(v) : v);
function klasorRow(x, i) {
  const o = C.KLASOR, acik = o.acik !== "" && String(o.acik) === String(x.id), id = esc(x.id);
  const kimAd = o.v && o.v.ekip ? (x.ben ? "Siz" : x.kaydeden || "") : "", kim = kimAd ? `<span class="ayr"> · </span><span class="nw">${esc(kimAd)}</span>` : ""; // T15 P3: kaydeden adı yoksa sarkan ayraç basılmaz
  let icerik = "";
  if (acik) {
    const t = o.ic[x.id];
    icerik = `<div class="rw-x">${o.icErr ? msg("err", esc(o.icErr))
      : t === undefined ? skMetin("Çıktı yükleniyor…")
      : `<div class="kl-ic" id="kic-${id}">${mdHtml(t)}</div><pre hidden id="kic-${id}-md">${esc(t)}</pre>
        <button class="btn btn-g btn-s" type="button" data-copy-el="kic-${id}-md">${ic("copy", 16)}Metni kopyala</button>`}</div>`;
  }
  // Tur 30 B5: geri alma süresinde satır yerinde kalır (bekleyen, etkileşimsiz); silme sunucuda kesinleşince kalkar
  // Tur 34 A17: "Geri al" bildirimi açıkken istek henüz gitmedi → çarksız "Silinecek"; bildirim kapanıp istek gidince "Siliniyor…" çarkı
  const bek = !!(o.bek && o.bek.has(String(x.id))), gid = bek && !!(o.gid && o.gid.has(String(x.id)));
  // Tur 38 A13: çöp düğmesi .kl-sil — adı aria-label (title yok); görünür ipucu (data-ipucu) alt satırdaki "Aç"ın üstüne binmez: app.css Tur 38 A bloğu
  const sil = bek ? `<span class="kl-bek-m" data-kl-bek="${id}">${klBekIc(gid)}</span>` : `<button class="btn btn-g btn-s" type="button" data-klasor-ac="${id}"${i === 0 ? " data-birincil" : ""} aria-expanded="${acik}"${acik && !o.icErr && o.ic[x.id] !== undefined ? ` aria-controls="kic-${id}"` : ""}>${acik ? "Kapat" : "Aç"}</button>${x.silinebilir ? `<button class="iconbtn kl-sil" type="button" data-klasor-sor="${id}" aria-label="Kaydı sil" data-ipucu="Kaydı sil">${ic("trash", 16)}</button>` : ""}`;
  return `<div class="rw kl-r${bek ? " kl-bek" : ""}" data-ara="${esc(klAra(x))}"${bek ? ` inert${gid ? ' aria-busy="true"' : ""}` : ""}><span class="rw-i" aria-hidden="true">${ic(MOD[x.modul]?.ik || "file", 16)}</span>
    <span class="rw-b">${rwT(x.modul, x.baslik)}<span class="rw-m" title="${esc([MOD[x.modul] ? mad(x.modul) : x.modul, fmtDT(x.olusturma), kimAd].filter(Boolean).join(" · "))}">${esc(MOD[x.modul] ? mad(x.modul) : x.modul)}<span class="ayr"> · </span><span class="nw">${esc(fmtDT(x.olusturma))}</span>${kim}</span></span>
    <span class="rw-a">${sil}</span>${icerik}</div>`;
}
const klBekIc = gid => gid ? `<span class="spin s" aria-hidden="true"></span>Siliniyor…` : "Silinecek";
// Tur 37 PerfJS P5: yeniden açılışta bellekteki liste hemen çizilir (storage yok); 60 sn'den eskiyse arka planda tazelenir. Yalnız başarıda
// değişir; silme bekliyorken, bir kayıt açıkken, kullanıcı yazdıysa ya da odak listedeyse yeniden çizilmez. Çıkış/yenile C.KLASOR'u değiştirir: geç yanıt atılır.
function klTazele(o) {
  if (o.taze || o.yuk || o.err || !o.v || o.bek?.size || o.gid?.size || Date.now() - (o.t || 0) < 60000) return;
  o.taze = true; const y = C.yaziSay;
  erpc("app_klasor_liste").then(r => {
    if (o !== C.KLASOR || !r || typeof r !== "object" || o.bek?.size || o.gid?.size) return;
    o.v = r; o.t = Date.now();
    const el = document.getElementById("klasor-ic");
    if (el && C.yaziSay === y && !o.acik && !el.contains(document.activeElement) && !document.querySelector("dialog[open]")) klasorCiz();
  }, () => {}).finally(() => { o.taze = false; });
}
async function klasorYukle() {
  const o = C.KLASOR;
  o.yuk = true; o.err = ""; o.kod = "";
  try { const r = await erpc("app_klasor_liste"); o.v = r && typeof r === "object" ? r : { liste: [] }; o.t = Date.now(); }
  catch (e) { o.v = null; o.err = ekErr(e, "Klasör yüklenemedi. Biraz sonra tekrar deneyin."); const hm = C.hataMetni(e) || {}; o.kod = hm.kod || ""; o.tekrar = hm.tekrar !== false; }
  o.yuk = false;
  if (o !== C.KLASOR) return;
  klasorCiz();
  // Tur 31 B15 + Tur 32 B9: odak kaybolduysa yeni "Tekrar dene"ye; rota değişimiyle gelindiyse (odak #bar-t) hata başlığına
  if (o.err) hataOdak("#klasor-ic .hk-t");
}
function klasorCiz() {
  const el = document.getElementById("klasor-ic");
  if (!el || C.route !== "klasor") return;
  const qOdak = document.activeElement && document.activeElement.id === "klq" ? document.activeElement.selectionStart : -1; // aramadayken liste yenilenirse odak arama kutusunda kalır
  htmlYaz(el, klasorIc()); klSuzBagla(); klasorBirincil();
  const q = qOdak >= 0 && document.getElementById("klq");
  if (q) { q.focus(); q.setSelectionRange(qOdak, qOdak); }
}
// T16 P2: Aç/Kapat yalnız ilgili satırları günceller; tetikleyici düğme yerinde kalır (odak düğmede, aria-expanded aynı düğümde değişir).
// Satır ya da düğme bulunamazsa (silme onayı açık, liste değişmiş) tüm liste yeniden çizilir.
function klasorSatirYenile(ids) {
  const kap = document.getElementById("klasor-ic"), ls = C.KLASOR.v && Array.isArray(C.KLASOR.v.liste) ? C.KLASOR.v.liste : null;
  if (!kap || C.route !== "klasor" || !ls) return klasorCiz();
  for (const id of ids) {
    if (id === "") continue;
    const i = ls.findIndex(x => String(x.id) === id), btn = [...kap.querySelectorAll("[data-klasor-ac]")].find(b => b.dataset.klasorAc === id);
    const satir = btn && btn.closest(".kl-r"), yeni = i >= 0 ? htmlParca(klasorRow(ls[i], i)).firstElementChild : null, yb = yeni && yeni.querySelector("[data-klasor-ac]");
    if (!satir || !yb) return klasorCiz();
    for (const a of ["aria-expanded", "aria-controls"]) { if (yb.hasAttribute(a)) btn.setAttribute(a, yb.getAttribute(a)); else btn.removeAttribute(a); }
    btn.textContent = yb.textContent;
    satir.querySelector(":scope > .rw-x")?.remove();
    const x = yeni.querySelector(":scope > .rw-x");
    if (x) satir.append(x);
  }
}
async function klasorAc(id) {
  id = String(id);
  const o = C.KLASOR, eski = o.acik;
  const ciz = ids => klasorSatirYenile(ids);
  if (o.acik === id) { o.acik = ""; return ciz([id]); }
  o.acik = id; o.icErr = "";
  ciz([String(eski), id]);
  if (o.ic[id] !== undefined) return;
  try {
    const r = await erpc("app_klasor_getir", { p_id: ekNum(id) });
    if (o !== C.KLASOR) return;
    o.ic[id] = String((r && r.icerik) || "");
  } catch (e) {
    if (o !== C.KLASOR) return;
    if (String(e && e.code) === "P0002") { hataBildir(e, { metin: ekErr(e) }); C.KLASOR = klasorBos(); return klasorCiz(); }
    if (o.acik === id) o.icErr = ekErr(e, "Çıktı açılamadı. Biraz sonra tekrar deneyin.");
  }
  klasorSatirYenile([id]);
}
// Silme geri alınabilir (Tur 30 B5): satır geri alma süresince yerinde "Silinecek" (bekleyen, inert; Tur 34 A17 çarksız) kalır; sunucu onaylayınca kalkar. "Geri al" bildirimi kullanıcı kapatana, başka işlem başlayana ya da rota
// değişene dek açık kalır; o an (ya da sayfadan çıkarken) aynı RPC (app_klasor_sil) gönderilir. Sunucu reddederse satır geri gelir ve hata bildirilir.
function klasorSil(id, btn) {
  id = String(id);
  const o = C.KLASOR, ls = o.v && Array.isArray(o.v.liste) ? o.v.liste : null;
  const i = ls ? ls.findIndex(x => String(x.id) === id) : -1;
  if (i < 0) return;
  const x = ls[i], acikti = o.acik === id, klavye = !!(btn && btn.matches(":focus-visible"));
  (o.bek || (o.bek = new Set())).add(id); if (acikti) o.acik = "";
  klasorCiz();
  // T29 B12: odak zinciri — silince bildirimin "Geri al" düğmesine; geri alınca satırın sil düğmesine; bildirim kapanınca liste başlığına
  // (h1#bar-t, tabindex=-1). Silinen düğme kalktığı için odak hiçbir adımda BODY'de kalmaz.
  const odakla = klavye || !document.activeElement || document.activeElement === document.body;
  const baslik = kAd(x.modul, x.baslik) || "Kayıt", kisa = baslik.length > 40 ? baslik.slice(0, 39) + "…" : baslik;
  const geriKoy = () => {
    if (o !== C.KLASOR || !o.v || !Array.isArray(o.v.liste)) return false;
    o.bek && o.bek.delete(id); o.gid && o.gid.delete(id);
    if (!o.v.liste.some(y => String(y.id) === id)) o.v.liste.splice(Math.min(i, o.v.liste.length), 0, x);
    if (acikti) o.acik = id;
    klasorCiz();
    return true;
  };
  // Sunucu silmeyi onayladı (ya da kayıt zaten yoktu): satır listeden şimdi kalkar
  const kesinles = () => {
    if (o !== C.KLASOR) return;
    o.bek && o.bek.delete(id); o.gid && o.gid.delete(id);
    if (o.v && Array.isArray(o.v.liste)) { const j = o.v.liste.findIndex(y => String(y.id) === id); if (j >= 0) o.v.liste.splice(j, 1); }
    klasorCiz();
    const ae = document.activeElement;
    if (!ae || ae === document.body || !ae.isConnected) odakVer(["#klasor-ic [data-klasor-ac]", "#klasor-ic", "#bar-t"]);
  };
  const temizle = () => {
    delete o.ic[id];
    for (const k of Object.keys(JOBS)) if (JOBS[k] && String(JOBS[k].klasor) === id) { delete JOBS[k].klasor; delete JOBS[k].klasorU; }
    saveJobs();
  };
  geriAlBildir(`“${kisa}” silindi`, {
    kap: "#bar-t", odakla, bekle: true,
    geriAl: () => { if (geriKoy()) document.querySelector(`#klasor-ic [data-klasor-sor="${CSS.escape(id)}"]`)?.focus(); },
    bitir: async acil => {
      if (acil) { acilRpc("app_klasor_sil", { p_id: ekNum(id) }); temizle(); kesinles(); return; }
      // Tur 34 A17: istek şimdi gidiyor (zamanlama aynı) → satır yerinde "Siliniyor…" çarkı; yalnız işaret değişir, liste yeniden çizilmez
      (o.gid || (o.gid = new Set())).add(id);
      const m = document.querySelector(`#klasor-ic [data-kl-bek="${CSS.escape(id)}"]`);
      if (m) { htmlYaz(m, klBekIc(true)); m.closest(".kl-r")?.setAttribute("aria-busy", "true"); }
      try { await erpc("app_klasor_sil", { p_id: ekNum(id) }); temizle(); kesinles(); }
      catch (e) {
        if (String(e && e.code) === "P0002") { temizle(); kesinles(); return; } // zaten silinmiş: istenen sonuç
        geriKoy();
        // T28 P3: satır geri geldi → odak (kaybolmuşsa) o satırın sil düğmesine; yoksa bildirimin eylem düğmesine
        hataBildir(e, { baslik: "Kayıt silinemedi.", yedek: "Kayıt silinemedi. Biraz sonra tekrar deneyin.", tekrar: () => klasorSil(id), ayniIstek: true, kap: "#klasor-ic", odak: `#klasor-ic [data-klasor-sor="${CSS.escape(id)}"]` });
      }
    },
  });
}
async function klasorKaydet(k, btn) {
  const j = JOBS[k];
  if (!j || j.state !== "done" || !PAY_MD[k]) return;
  let o = null;
  try { o = PAY_MD[k](j); } catch {}
  const m = o ? mdT(o.m) : "";
  if (!m) return setMsg("klasor-m", "err", "Bu çıktıda kaydedilecek içerik bulunamadı.");
  if (new TextEncoder().encode(m).length > 204800) return setMsg("klasor-m", "err", "Çıktı kaydetmek için çok uzun (en fazla 200 KB).");
  const uid = S.session?.user?.id;
  setMsg("klasor-m", "", "");
  busy(btn, true, "Kaydediliyor…");
  try {
    // mad(k): sunucuya giden başlık yedeği (o.b boşsa), gösterim değil
    const r = await erpc("app_klasor_kaydet", { p_modul: k, p_baslik: mdLine(o.b).slice(0, 200) || mad(k), p_icerik: m });
    if (!r || !r.ok || !r.id) throw new Error("gecersiz_yanit");
    if (JOBS[k] !== j || S.session?.user?.id !== uid) return;
    j.klasor = r.id; j.klasorU = uid; saveJobs();
    C.KLASOR = klasorBos();
    if (C.route === k) renderJob(k);
    toast("Klasöre kaydedildi ✓");
  } catch (e) {
    busy(btn, false);
    if (JOBS[k] === j && C.route === k) setMsg("klasor-m", "err", esc(ekErr(e, "Kaydedilemedi. Biraz sonra tekrar deneyin.")));
  }
}

// --- Hesabım › Ekip ---
function ekipBolum() {
  const o = C.EKIP;
  if (o.v === null && !o.err && !o.yuk) ekipYukle();
  let body, pill = "";
  const not = o.not ? msg(o.not[0], esc(o.not[1])) : "";
  if (o.err) body = hataKutu({ baslik: "Ekip bilgisi yüklenemedi", metin: o.err.replace(/^Ekip bilgisi yüklenemedi\.\s*/, ""), yenile: "data-ekip-yenile" });
  else if (!o.v) body = sk(2, { s: true, sr: "Ekip bilgisi yükleniyor…" });
  else if (o.v.uye) {
    const u = o.v.uye;
    body = `<p class="hs-p"><b>${esc(ekipAd(u))}</b> ekibindesiniz${u.sirket || u.ad ? ` <span class="mute">(${esc(u.email)})</span>` : ""}. Araçlardaki kullanımınız ekip planından düşer; ${esc(klasorAd())} sayfasını birlikte kullanırsınız.</p>
      ${u.etkin ? "" : msg("warn", "Ekip sahibinin planı şu an etkin değil; bu sürede kendi planınız geçerli.")}
      <div class="hs-ac">${o.ayril
        ? `<span class="rw-q">Ekipten ayrılınsın mı?</span><button class="btn btn-d btn-s" type="button" data-ekip-ayril>Evet, ayrıl</button><button class="btn btn-g btn-s" type="button" data-ekip-vazgec>Vazgeç</button>`
        : `<a class="btn btn-g btn-s" href="#/klasor">${esc(klasorAd())}</a><button class="btn btn-g btn-s" type="button" data-ekip-ayril-sor>Ekipten ayrıl</button>`}</div>`;
    pill = `<span class="pill">Ekip üyesi</span>`;
  } else if (Number(o.v.koltuk) > 1) {
    const ls = Array.isArray(o.v.uyeler) ? o.v.uyeler : [], dolu = 1 + ls.length, k = Number(o.v.koltuk);
    pill = `<span class="pill ${dolu < k ? "" : "warn"}">${dolu} / ${k} kullanıcı</span>`; // Tur 38 A14: sayım biçimi her yerde "a / b …"
    const satir = x => {
      const akt = x.durum === "aktif";
      const sag = C.EKIP.sor !== "" && String(C.EKIP.sor) === String(x.id)
        ? `<span class="rw-q">${akt ? "Ekipten çıkarılsın mı?" : "Davet iptal edilsin mi?"}</span><button class="btn btn-d btn-s" type="button" data-ekip-cikar="${esc(x.id)}">${akt ? "Evet, çıkar" : "Evet, iptal et"}</button><button class="btn btn-g btn-s" type="button" data-ekip-vazgec>Vazgeç</button>`
        : `<button class="btn btn-g btn-s" type="button" data-ekip-sor="${esc(x.id)}">${akt ? "Çıkar" : "Daveti iptal et"}</button>`;
      return `<div class="rw s hs-r"><div class="rw-b"><span class="rw-t">${esc(x.ad || x.email)}</span>
        <span class="rw-m">${x.ad ? esc(x.email) + " · " : ""}${akt ? "Katıldı: " + esc(fmtD(x.kabul || x.olusturma)) : "Davet: " + esc(fmtD(x.olusturma)) + " · 14 gün geçerli"}</span></div>
        <div class="rw-a"><span class="pill ${akt ? "ok" : "warn"}">${akt ? "Aktif" : "Bekliyor"}</span>${sag}</div></div>`;
    };
    const form = o.v.davet_edebilir && dolu < k
      ? `<form id="ekip-f" class="hs-f" data-sk-noform><div class="f"><label for="ekip-em">Ekip arkadaşınızın e-postası</label><input class="in" id="ekip-em" type="email" maxlength="254" autocomplete="off" required></div>
          <button class="btn btn-p" type="submit">Davet gönder</button></form>`
      : !o.v.aktif ? `<div class="hs-f">${msg("warn", "Planınızın süresi dolduğu için ekip şu an pasif. Planı yenilediğinizde ekip arkadaşlarınız yeniden kullanabilir.")}</div>`
      : dolu >= k ? `<p class="hs-yok hs-f">${o.v.kisi_basi ? "Tüm kullanıcılarınız dolu. Yeni kullanıcı için ek Profesyonel kullanıcı ekleyin ya da Ekip planına geçin (5 kullanıcı dahil)." : "Ekip dolu. Yeni biri için bir kullanıcıyı çıkarın ya da bekleyen bir daveti iptal edin."}</p>${o.v.kisi_basi ? `<div class="hs-ac"><a class="btn btn-g btn-s" href="#/fiyatlar">Planları gör</a></div>` : ""}` : "";
    body = `<p class="hint">${esc(o.v.plan_ad ? planAdi(o.v.plan, o.v.plan_ad) : "Planınız")} ile toplam ${k} kullanıcı (siz + ${k - 1} davet). Ekip arkadaşlarınızın kullanımı planınızın aylık hakkından düşer.</p>
      <div class="rows"><div class="rw s hs-r"><div class="rw-b"><span class="rw-t">Siz</span><span class="rw-m">${esc(S.ben?.email || "")}</span></div><div class="rw-a"><span class="pill">Ekip sahibi</span></div></div>
      ${ls.map(satir).join("")}</div>${form}`;
  } else {
    body = `<p class="hs-yok">${o.v.plan === "ozel" ? "Özel planınızda ekip kullanıcıları için bizimle iletişime geçin." : o.v.plan === "profesyonel" ? "Profesyonel planda fiyat kullanıcı başınadır. Ekip arkadaşı eklemek için ek Profesyonel kullanıcı ekleyin ya da Ekip planına geçin (5 kullanıcı dahil). Ekip arkadaşlarınız aynı plan hakkını ve ortak klasörü kullanır." : "Başlangıç ve Profesyonel planlarda fiyat kullanıcı başınadır. Ekip planında 5 kullanıcı dahildir. Ekip arkadaşlarınız aynı plan hakkını ve ortak klasörü kullanır."}</p>
      ${o.v.plan === "ozel" ? "" : `<div class="hs-ac"><a class="btn btn-g btn-s" href="#/fiyatlar">${esc(planEylem(S.ben || {}))}</a></div>`}`;
  }
  return `<div class="hs-b" id="ekip-bolum"><div class="hs-h"><h3>Kullanıcılar</h3>${pill}</div><div id="ekm">${not}</div>${body}</div>`;
}
async function ekipYukle() {
  const o = C.EKIP;
  o.yuk = true; o.err = "";
  try { const r = await erpc("app_ekip_liste"); o.v = r && typeof r === "object" ? r : null; if (!o.v) throw new Error("gecersiz_yanit"); }
  catch (e) { o.v = null; o.err = ekErr(e, "Ekip bilgisi yüklenemedi. Biraz sonra tekrar deneyin."); }
  o.yuk = false;
  if (o === C.EKIP) { ekipCiz(); if (o.err) hataOdak("#ekip-bolum .hk-t"); }
}
function ekipCiz() {
  const el = document.getElementById("ekip-bolum");
  if (!el) return;
  const inp = document.getElementById("ekip-em"), yazi = inp ? inp.value : "", odak = document.activeElement === inp;
  htmlYaz(el, ekipBolum(), "dis");
  const yeni = document.getElementById("ekip-em");
  if (yeni && yazi) { yeni.value = yazi; if (odak) yeni.focus(); }
}
async function ekipCikar(id, btn) {
  const o = C.EKIP;
  busy(btn, true, "Lütfen bekleyin…");
  let r;
  try { r = await erpc("app_ekip_cikar", { p_id: ekNum(id) }); }
  catch (e) { if (o !== C.EKIP) return; busy(btn, false); return setMsg("ekm", "err", esc(ekErr(e))); }
  if (o !== C.EKIP) return;
  C.EKIP = ekipBos();
  C.EKIP.not = r && r.ok ? ["ok", "Güncellendi."] : ["info", "Bu kayıt zaten kaldırılmış; liste yenilendi."];
  C.KLASOR = klasorBos();
  ekipCiz();
}
async function ekipAyril(btn) {
  const o = C.EKIP;
  busy(btn, true, "Ayrılıyorsunuz…");
  let r;
  try { r = await erpc("app_ekip_ayril"); }
  catch (e) { if (o !== C.EKIP) return; busy(btn, false); return setMsg("ekm", "err", esc(ekErr(e))); }
  if (o !== C.EKIP) return;
  C.EKIP = ekipBos(); C.KLASOR = klasorBos();
  C.EKIP.not = r && r.ok ? ["ok", "Ekipten ayrıldınız. Artık kendi planınız geçerli."] : ["info", "Zaten bir ekipte değilsiniz."];
  const not = C.EKIP.not;
  await loadBen();
  if (!S.ben) return render();
  C.EKIP.not = not;
  if (C.route === "hesap") render();
}
const epostaAnahtar = s => String(s || "").trim().toLowerCase(); // lint-izin: e-posta ASCII anahtar; Türkçe küçük harf "I"yı "ı" yapıp eşleşmeyi bozar
async function ekipDavet(f) {
  const inp = f.querySelector("#ekip-em"), btn = f.querySelector("[type=submit]");
  const email = epostaAnahtar(inp.value);
  // Tur 27: e-posta alanı hatası kutudaki iletiye bağlanır (aria-invalid + aria-describedby → #ekm), odak alana döner
  const alanaBagla = () => alanKutuHata(f, [inp], document.getElementById("ekm"));
  if (!EPOSTA_RX.test(email) || email.length > 254) { setMsg("ekm", "err", "Geçerli bir e-posta adresi girin."); return void alanaBagla(); }
  if (email === epostaAnahtar(S.ben?.email)) { setMsg("ekm", "err", "Kendinizi davet edemezsiniz."); return void alanaBagla(); }
  setMsg("ekm", "", "");
  busy(btn, true, "Davet gönderiliyor…");
  const o = C.EKIP;
  const r = await api("/api/app/ekip-davet", { email });
  if (o !== C.EKIP) return;
  if (!r.success) { busy(btn, false); setMsg("ekm", "err", esc(r.message || "Davet gönderilemedi.")); if (r.status === 400 || r.status === 422) alanaBagla(); return; }
  C.EKIP = ekipBos();
  C.EKIP.not = r.mail === "gonderildi" ? ["ok", `Davet ${email} adresine gönderildi. Bağlantı 14 gün geçerli.`]
    : ["warn", "Davet oluşturuldu ancak e-posta şu an gönderilemedi. Daveti iptal edip biraz sonra yeniden gönderin."];
  ekipCiz();
}
function ekipTik(t) {
  const d = t.dataset;
  if (d.klasor) klasorKaydet(d.klasor, t);
  else if (d.klasorAc) klasorAc(d.klasorAc);
  else if (d.klasorSor) klasorSil(d.klasorSor, t);
  else if (t.hasAttribute("data-klasor-yenile")) { C.KLASOR = klasorBos(); klasorCiz(); }
  else if (d.ekipSor) { C.EKIP.sor = d.ekipSor; C.EKIP.not = null; ekipCiz(); }
  else if (d.ekipCikar) ekipCikar(d.ekipCikar, t);
  else if (t.hasAttribute("data-ekip-vazgec")) { C.EKIP.sor = ""; C.EKIP.ayril = false; ekipCiz(); }
  else if (t.hasAttribute("data-ekip-ayril-sor")) { C.EKIP.ayril = true; C.EKIP.not = null; ekipCiz(); }
  else if (t.hasAttribute("data-ekip-ayril")) ekipAyril(t);
  else if (t.hasAttribute("data-ekip-yenile")) { C.EKIP = ekipBos(); ekipCiz(); }
  else if (t.hasAttribute("data-davet-kabul")) davetKabul(t);
  else if (t.hasAttribute("data-davet-red")) { store.set("davet", null); go("panel"); }
}

return { pageDavet, pageKlasor, klasorAc, ekipBolum, ekipTik, ekipDavet };
}
