// Sales Corner paneli · "takip" modülü. app.js rotaya girince import() ile yükler ve kur(C) çağırır.
// C: çekirdeğin paylaşılan bağları (oturum, rpc, yardımcılar, kabuk). Değişen çekirdek durumu C.<ad> ile okunur/yazılır.
export default function kur(C) {
const { MOD, NEDEN, S, htmlEkle, acilRpc, api, busy, durum, egBag, esc, fmtD, fmtDT, fmtN, gate, geriAlBildir, gecmisKaydet, gecmisKutu, gecmisYukle, hataBildir, hataKutu, ic, loadBen, mad, msg, normUrl, ph, render, rpc, safeUrl, sb, setMsg, shell, sk, toast, trErr, trKaynak, hataKodIleti, hataMetni, alanHatalari, odakVer } = C;
// Tur 32 B9: yükleme hatası görünümü → odak. Yalnız kullanıcı etkileşiminden ya da rota değişiminden sonra (navigator.userActivation;
// ilk soğuk açılışta odak taşınmaz). Odak rota başlığındaysa (#bar-t, rota değişimi) hata başlığına (odakVer kapsayıcıya tabindex=-1 verir);
// odak kaybolduysa (BODY / yeniden çizimle kopan "Tekrar dene") yeni "Tekrar dene"ye, yoksa başlığa. Kullanıcının odakladığı başka öğe korunur.
// Tur 35 A4: yükleme hatası tek kurala uyar (C.kutuOdak): odak kaybolmuşsa ya da rota başlığındaysa kutunun eylemine — 401'de
// "Yeniden giriş yap", yoksa "Tekrar dene", o da yoksa kutu başlığı; ilk açılışta da "Tekrar dene" sonrasında da aynı
const hataOdak = baslik => { const ae = document.activeElement;
  if (!ae || ae === document.body || !ae.isConnected || ae.matches("#bar-t, main.main")) C.kutuOdak(baslik); };
// ---------- Rakip Radarı (k: takip; firma firma haftalık) ----------
let TK = { list: null, err: "", kod: "", edit: null, sil: "", run: {} };
// Geri alınabilir silmede sunucuya henüz gitmemiş kayıtlar: liste bu arada yeniden yüklenirse satır geri gelmesin
const BEKLEYEN = { tk: new Set(), fy: new Set() };
async function loadTK() {
  TK.err = "";
  const fy = loadFY();
  try { const r = await rpc("app_takip_liste"); TK.list = Array.isArray(r) ? r.filter(x => !BEKLEYEN.tk.has(x.id)) : []; TK.t = Date.now(); }
  catch (e) { const h = hataMetni(e); TK.err = h.t; TK.kod = h.kod; TK.tekrar = h.tekrar; TK.list = []; } // T14 P1: kutuda destek için Kod satırı
  await fy;
}
// ---------- Rakip fiyat alarmı (rakip başına isteğe bağlı fiyat sayfası; kota harcamaz) ----------
// Sunucu işlevi henüz yoksa (göç uygulanmadıysa) bölüm gizlenir; panelin geri kalanı etkilenmez (rpc() yerine doğrudan sb.rpc).
let FY = { list: null, lim: 0, off: false, edit: "", sil: "", m: {}, alan: null }; // alan: { key, t } adres alanının altındaki doğrulama iletisi (T14 P1)
// Silme onaysızdır ve geri alınabilir: satır hemen kalkar, "Geri al" bildirimi kullanıcı kapatana, başka işlem başlayana ya da rota
// değişene dek açık kalır; o an (ya da sayfadan çıkarken) aynı RPC gönderilir. Sunucu reddederse satır geri gelir ve kalıcı hata bildirimi çıkar.
const takipte = () => C.route === "takip";
function fySil(t, fyKey, el) {
  const sira = fyKey.split("|")[1], rk = (t.rakipler || [])[+sira], ls = FY.list || [];
  const i = ls.findIndex(x => x.takip_id === t.id && x.rakip === fyRakip(rk));
  if (i < 0) return;
  const f = ls[i], o = FY, klavye = !!(el && el.matches(":focus-visible"));
  const satir = sel => document.querySelector(`.fy-kart[data-tk-id="${CSS.escape(String(t.id))}"] [data-fy-rk="${sira}"] ${sel}`);
  const geriKoy = () => { if (FY !== o || !FY.list) return false; BEKLEYEN.fy.delete(f.id); if (!FY.list.includes(f)) FY.list.splice(Math.min(i, FY.list.length), 0, f); if (takipte()) render(); return true; };
  BEKLEYEN.fy.add(f.id); ls.splice(i, 1); FY.sil = ""; delete FY.m[fyKey]; render();
  // T28 P3: fareyle silmede de odak BODY'de kalmasın
  if (klavye || !document.activeElement || document.activeElement === document.body) C.odakVer([satir("[data-fy-duz]"), document.querySelector(`.fy-kart[data-tk-id="${CSS.escape(String(t.id))}"] summary`)].filter(Boolean));
  geriAlBildir("Fiyat alarmı kaldırıldı", {
    geriAl: () => { if (geriKoy()) satir("[data-fy-sil]")?.focus(); },
    bitir: async acil => {
      if (acil) return acilRpc("app_fiyat_sil", { p_id: f.id });
      try { const { error, status } = await sb.rpc("app_fiyat_sil", { p_id: f.id }); if (error) throw Object.assign(error, { status }); BEKLEYEN.fy.delete(f.id); }
      catch (err) {
        if (String(err && err.code) === "P0002") return void BEKLEYEN.fy.delete(f.id);
        geriKoy();
        hataBildir(err, { baslik: "Fiyat alarmı kaldırılamadı.", yedek: "Fiyat alarmı kaldırılamadı. Biraz sonra tekrar deneyin.", tekrar: () => { const b = satir("[data-fy-sil]"); if (b) fySil(t, fyKey, b); }, ayniIstek: true, odak: satir("[data-fy-sil]") });
      }
    },
  });
}
function tkSil(t, el) {
  const ls = TK.list || [], i = ls.indexOf(t);
  if (i < 0) return;
  const o = TK, klavye = !!(el && el.matches(":focus-visible"));
  const geriKoy = () => { if (TK !== o || !TK.list) return false; BEKLEYEN.tk.delete(t.id); if (!TK.list.includes(t)) TK.list.splice(Math.min(i, TK.list.length), 0, t); if (takipte()) render(); return true; };
  BEKLEYEN.tk.add(t.id); ls.splice(i, 1); TK.sil = ""; delete TK.run[t.id]; if (TK.edit && TK.edit.id === t.id) TK.edit = null; render();
  // T28 P3: fareyle silmede de odak BODY'de kalmasın (sıradaki satır → yeni takip → sayfa başlığı)
  if (klavye || !document.activeElement || document.activeElement === document.body) C.odakVer([document.querySelectorAll("[data-tk-sil]")[i] || document.querySelector("[data-tk-sil]"), document.querySelector("[data-tk-new]")].filter(Boolean));
  const ad = String(t.firma || "").trim(), kisa = ad.length > 40 ? ad.slice(0, 39) + "…" : ad;
  geriAlBildir(kisa ? `“${kisa}” takibi silindi` : "Takip silindi", {
    geriAl: () => { if (geriKoy()) document.querySelector(`[data-tk-id="${CSS.escape(String(t.id))}"] [data-tk-sil]`)?.focus(); },
    bitir: async acil => {
      if (acil) return acilRpc("app_takip_sil", { p_id: t.id });
      try {
        await rpc("app_takip_sil", { p_id: t.id });
        await loadBen(); BEKLEYEN.tk.delete(t.id); // kalan takip hakkı sayacı; bekleyen ancak sunucu sayısı gelince düşer (sayaç iki kez azalmaz)
        if (takipte() && !TK.edit && !document.activeElement?.closest?.("form")) render();
      } catch (err) {
        if (String(err && err.code) === "P0002") return void BEKLEYEN.tk.delete(t.id);
        geriKoy();
        hataBildir(err, { baslik: "Takip silinemedi.", yedek: "Takip silinemedi. Biraz sonra tekrar deneyin.", tekrar: () => { const b = document.querySelector(`[data-tk-id="${CSS.escape(String(t.id))}"] [data-tk-sil]`); if (b) tkSil(t, b); }, ayniIstek: true, odak: `[data-tk-id="${CSS.escape(String(t.id))}"] [data-tk-sil]` });
      }
    },
  });
}
async function loadFY() {
  try {
    const { data, error } = await sb.rpc("app_fiyat_liste");
    if (error) { FY.off = /PGRST202|could not find the function|does not exist/i.test(hataKodIleti(error)); FY.list = FY.list || []; return; }
    FY.off = false; FY.list = Array.isArray(data?.fiyatlar) ? data.fiyatlar.filter(x => !BEKLEYEN.fy.has(x.id)) : []; FY.lim = Number(data?.limit || 0);
  } catch { FY.list = FY.list || []; }
}
// SQL'deki eşleşmeyle aynı: firma adı, yoksa site; kırpılmış, en çok 150 karakter
const fyRakip = r => String((String(r?.firma || "").trim() || r?.site || "")).trim().slice(0, 150);
const FY_HATA = {
  bos: "Sayfa metni okunamadı. Yalnız JavaScript ile çizilen ya da bot korumalı sayfalar okunamaz.",
  zaman: "Sayfa zamanında yanıt vermedi.", baglanti: "Sayfaya ulaşılamadı.", okuma: "Sayfa okunurken bağlantı kesildi.",
  url: "Adres güvenli bulunmadı.", yonlendirme: "Sayfa çok fazla ya da geçersiz yönlendirme yapıyor.", tur: "Adres bir web sayfası değil.",
};
const fyHata = h => FY_HATA[h] || (/^http_\d{3}$/.test(h || "") ? `Sayfa hata döndürdü (${h.slice(5)}).` : "Sayfa kontrol edilemedi.");
function fyFarkHtml(fk) {
  if (!fk || typeof fk !== "object") return "";
  const ek = Array.isArray(fk.eklenen) ? fk.eklenen : [], ck = Array.isArray(fk.cikan) ? fk.cikan : [];
  const n1 = Number(fk.toplam_eklenen ?? ek.length), n2 = Number(fk.toplam_cikan ?? ck.length);
  return `<details class="fy-fark"><summary>${ic("chev", 16)}<span>Son değişiklik</span><span class="pill fy-ek">+${fmtN(n1)}</span><span class="pill fy-ck">−${fmtN(n2)}</span>${fk.tarih ? `<span class="hint">${fmtDT(fk.tarih)}</span>` : ""}</summary>
    <ul>${ek.map(x => `<li class="fy-ek"><span aria-hidden="true">+</span> ${esc(x)}</li>`).join("")}${ck.map(x => `<li class="fy-ck"><span aria-hidden="true">−</span> <s>${esc(x)}</s></li>`).join("")}</ul>
    ${n1 > ek.length || n2 > ck.length ? `<p class="hint">İlk ${FY_FARK_N} eklenen ve ${FY_FARK_N} kaldırılan satır gösteriliyor; fiyat içeren satırlar önce.</p>` : ""}</details>`;
}
const FY_FARK_N = 20;
function fyDurum(f) {
  if (f.aktif === false) return `<span class="pill warn">Durduruldu</span>`;
  if (f.son_hata) return `<span class="pill bad">Okunamadı</span>`;
  if (!f.son_kontrol) return `<span class="pill">İlk kontrol bekliyor</span>`;
  if (f.son_degisim) return `<span class="pill info">Değişti · ${esc(fmtDT(f.son_degisim))}</span>`;
  return `<span class="pill ok">Değişiklik yok</span>`;
}
function fyBolum(t) {
  if (FY.off || FY.list === null) return "";
  const rk = Array.isArray(t.rakipler) ? t.rakipler : [];
  if (!rk.length) return "";
  const kapali = ["sure", "plan"].includes(durum("takip").neden);
  const satir = (r, i) => {
    const ad = fyRakip(r), key = `${t.id}|${i}`, f = FY.list.find(x => x.takip_id === t.id && x.rakip === ad);
    const m = FY.m[key] ? msg(FY.m[key].kind, FY.m[key].html) : "";
    const gad = String(r.firma || "").trim() || ad || "Rakip";
    const ust = `<b class="fy-ad">${esc(gad)}</b>`;
    if (FY.edit === key) {
      const ah = FY.alan && FY.alan.key === key ? FY.alan.t : "", hid = `fyu-${key}-hata`;
      return `<form class="fy-row fy-form" data-fy-form="${i}" novalidate><label for="fyu-${esc(key)}">${ust} <span class="hint">fiyat sayfası adresi</span></label>
        <div class="fy-in"><input class="in" id="fyu-${esc(key)}" name="u" inputmode="url" maxlength="500" placeholder="rakip.com/fiyatlar" value="${esc(FY.v ?? (f ? f.url : ""))}" required${ah ? ` aria-invalid="true" aria-describedby="${esc(hid)}"` : ""}>
        <button class="btn btn-p btn-s" type="submit">Kaydet</button><button class="btn btn-g btn-s" type="button" data-fy-vaz>Vazgeç</button></div>${ah ? `<p class="hint f-hata" id="${esc(hid)}">${ic("alert", 16)}<span>${esc(ah)}</span></p>` : ""}${m}</form>`;
    }
    if (!f) {
      return `<div class="fy-row" data-fy-rk="${i}"><div class="fy-ust"><div class="fy-b">${ust}<span class="hint">Fiyat sayfası eklenmedi</span></div>${kapali ? "" : `<div class="fy-act"><button type="button" class="btn btn-g btn-s" data-fy-duz>${ic("plus", 16)}Fiyat sayfası ekle</button></div>`}</div>${m}</div>`;
    }
    const u = safeUrl(f.url), tamAd = u ? new URL(u).hostname.replace(/^www\./, "") + new URL(u).pathname.replace(/\/$/, "") : "", goster = tamAd.slice(0, 70); // Tur 31 B8: 70 karakterde kesilen adresin erişilebilir adı tam adres (aria-label; görünen metin + aynı "(yeni sekmede açılır)" eki)
    const sil = FY.sil === key;
    return `<div class="fy-row" data-fy-rk="${i}">
      <div class="fy-ust"><div class="fy-b">${ust}${u ? `<a class="fy-url" href="${esc(u)}" target="_blank" rel="noopener nofollow"${goster !== tamAd ? ` aria-label="${esc(tamAd)} (yeni sekmede açılır)"` : ""}>${esc(goster)}<span class="sr"> (yeni sekmede açılır)</span></a>` : ""}</div>
        <div class="fy-act">${sil ? `<span class="fy-sor">Fiyat alarmı kaldırılsın mı?</span><button type="button" class="btn btn-d btn-s" data-fy-silok>Kaldır</button><button type="button" class="btn btn-g btn-s" data-fy-silno>Vazgeç</button>`
        : `${fyDurum(f)}${kapali ? "" : `<button type="button" class="iconbtn" data-fy-duz aria-label="${esc(gad)} fiyat sayfasını düzenle" data-ipucu="${esc(gad)} fiyat sayfasını düzenle">${ic("pen", 16)}</button>`}<button type="button" class="iconbtn" data-fy-sil aria-label="${esc(gad)} fiyat alarmını kaldır" data-ipucu="${esc(gad)} fiyat alarmını kaldır">${ic("trash", 16)}</button>`}</div></div>
      <p class="fy-meta">Son kontrol: <b>${esc(fmtDT(f.son_kontrol))}</b> · Son değişim: <b>${esc(fmtDT(f.son_degisim))}</b></p>
      ${f.son_hata ? `<p class="fy-not">${esc(fyHata(f.son_hata))}${f.aktif === false ? " Kontrol durduruldu; adresi düzenleyip kaydederek yeniden başlatabilirsiniz." : ""}</p>` : !f.son_kontrol ? `<p class="fy-not">İlk kontrol bir saat içinde yapılır ve sayfanın ilk görüntüsü kaydedilir; değişiklik olursa e-postanıza bildirim gelir.</p>` : ""}
      ${fyFarkHtml(f.son_fark)}${m}</div>`;
  };
  const acik = FY.edit.startsWith(t.id + "|") || FY.sil.startsWith(t.id + "|") || Object.keys(FY.m).some(k => k.startsWith(t.id + "|"));
  const n = rk.filter(r => FY.list.some(x => x.takip_id === t.id && x.rakip === fyRakip(r))).length;
  return `<details class="card fy-kart" data-tk-id="${esc(t.id)}"${acik ? " open" : ""}><summary class="fy-bas"><span class="fy-h"><h3>Fiyat alarmı · ${esc(t.firma)}</h3><span class="fy-say">${n} / ${rk.length} rakip</span></span>${ic("chev", 16)}</summary>
    <div class="fy-body"><p class="hint fy-gir">Rakibin fiyat sayfası her gün kontrol edilir; fiyat ya da paket satırları değişince hemen e-posta alırsınız. Kullanım hakkınızdan düşmez.</p>${rk.map(satir).join("")}</div></details>`;
}
async function fyKaydet(form, t, i) {
  const key = `${t.id}|${i}`, ad = fyRakip((t.rakipler || [])[i]), u = normUrl(form.u.value);
  const btn = form.querySelector("[type=submit]");
  FY.v = form.u.value;
  // T14 P1: adres hatası alanın altında (aria-invalid + aria-describedby) ve odak alana döner; genel ileti kutusu yalnız alan dışı hatalar için
  const alanaYaz = t => { FY.alan = { key, t, odak: true }; delete FY.m[key]; };
  if (!u) { alanaYaz("Geçerli bir adres girin (ör. rakip.com/fiyatlar)."); return render(); }
  FY.alan = null;
  busy(btn, true, "Kaydediliyor…");
  try {
    const { data: r, error, status } = await sb.rpc("app_fiyat_ekle", { p_takip_id: t.id, p_rakip: ad, p_url: u });
    if (error) throw Object.assign(error, { status });
    if (r && r.ok === false) {
      const m = { sure: NEDEN.sure(), plan: NEDEN.plan("takip"), url: "Bu adres kabul edilmedi. Herkese açık bir web sayfası adresi girin (ör. rakip.com/fiyatlar).", yok: "Bu takip bulunamadı; sayfayı yenileyin.", rakip: "Bu rakip izleme listesinde bulunamadı; sayfayı yenileyin.", kota: `Planınızla en fazla ${r.limit ?? FY.lim} fiyat sayfası izlenebilir.` };
      if (r.neden === "url") alanaYaz(m.url);
      else FY.m[key] = { kind: "err", html: esc(m[r.neden] || "Kaydedilemedi.") + (r.neden === "kota" || r.neden === "plan" ? ` <a href="#/fiyatlar">Planlar →</a>` : "") };
    } else { FY.edit = ""; FY.v = undefined; FY.alan = null; delete FY.m[key]; await loadFY(); toast("Fiyat alarmı kaydedildi ✓"); }
  } catch (err) {
    const h = hataMetni(err), dog = /^(400|422|22023|23514)$/.test(String(h.kod));
    if (dog) alanaYaz("Sunucu bu adresi kabul etmedi. Herkese açık bir fiyat sayfası adresi girin (ör. rakip.com/fiyatlar)." + (h.kod ? ` Kod: ${h.kod}` : ""));
    else FY.m[key] = { kind: "err", html: esc(h.t) + (h.kod ? ` <small class="hk-kod">Kod: ${esc(h.kod)}</small>` : "") };
  }
  if (C.route === "takip") render();
}
// Yapay zekâ yorumu: yalnız basit biçim etiketleri kalır, bağlantılar güvenli
function tkHtml(h) {
  const ok = new Set(["P", "UL", "OL", "LI", "B", "STRONG", "I", "EM", "BR", "H3", "H4", "A"]);
  let doc;
  try { doc = new DOMParser().parseFromString(`<div>${String(h || "")}</div>`, "text/html"); } catch { return esc(h); }
  const walk = n => [...n.childNodes].map(c => {
    if (c.nodeType === 3) return esc(c.textContent);
    if (c.nodeType !== 1 || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|IFRAME|OBJECT|SVG|MATH)$/i.test(c.tagName)) return "";
    const inner = walk(c);
    if (!ok.has(c.tagName)) return inner;
    const t = c.localName; /* HTML öğesinde zaten küçük harf */
    if (t === "br") return "<br>";
    if (t === "a") { const u = safeUrl(c.getAttribute("href")); return u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${inner}</a>` : inner; }
    return `<${t}>${inner}</${t}>`;
  }).join("");
  return walk(doc.body.firstChild || doc.body);
}
// Kaynağın insan için açılacak adresi: kayıtlı url yoksa (eski sonuç) takipteki rakip ayarından bulunur
function tkKaynakUrl(r, cfg) {
  const u = safeUrl(r.url);
  if (u) return u;
  const c = (Array.isArray(cfg) ? cfg : []).find(x => x && x.firma === r.firma) || {};
  if (r.kaynak === "LinkedIn") { const l = safeUrl(c.linkedin); return l ? l.replace(/\/?$/, "/") + "posts/" : ""; }
  return safeUrl(c.site) || safeUrl(c.feed);
}
function tkListe(l) {
  return `<ul class="tk-items">${l.slice(0, 8).map(x => { const u = safeUrl(x.link); return `<li>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(x.title || u)}</a>` : esc(x.title || "")}${x.tarih ? ` <span class="hint">· ${fmtD(x.tarih)}</span>` : ""}</li>`; }).join("")}</ul>`;
}
// r.toplam kaynakta taranan kayıt sayısıdır; "yeni içerik" yalnız dönem içindeki items'tan sayılır
function tkSonuc(s, cfg) {
  if (!s) return `<p class="hint">Henüz tarama yapılmadı. İlk tarama planlanan saatte otomatik çalışır.</p>`;
  if (s.hata) return msg("err", `${ic("alert", 16)}<span>Son tarama tamamlanamadı: ${esc(trKaynak(s.hata, "Tarama sırasında hata oluştu."))}</span>`, "status");
  const rk = Array.isArray(s.rakipler) ? s.rakipler : [], gun = Number(s.gun) || 7;
  return `${s.yorum_html ? `<div class="tk-yorum md">${tkHtml(s.yorum_html)}</div>` : ""}
  ${rk.length ? `<div class="rows tk-rks">${rk.map(r => {
    const it = Array.isArray(r.items) ? r.items : [], on = Array.isArray(r.onceki) ? r.onceki : [];
    const ku = tkKaynakUrl(r, cfg), n = Number(r.toplam) || 0;
    const bos = `Son ${gun} günde yeni paylaşım yok.`;
    const govde = r.ok === false ? ""
      : it.length ? tkListe(it)
      : on.length ? `<p class="hint">${bos} Kaynaktaki son içerikler:</p>${tkListe(on)}`
      : n ? `<p class="hint">${bos} Kaynakta ${esc(String(n))} içerik tarandı; son içerikler bir sonraki taramadan itibaren burada listelenecek.</p>`
      : `<p class="hint">${bos}</p>`;
    const pill = r.ok === false ? `<span class="pill bad">Okunamadı</span>` : `<span class="pill${it.length ? " ok" : ""}">${it.length ? `${esc(String(it.length))} yeni içerik` : "Yeni içerik yok"}</span>`;
    return `<div class="rw s tk-rk"><div class="rw-b"><span class="rw-t">${esc(r.firma || "Rakip")}</span>${r.kaynak ? `<span class="rw-m" title="${esc(r.kaynak)}">${esc(r.kaynak)}</span>` : ""}</div>
      <div class="rw-a">${pill}${ku ? `<a class="btn btn-g btn-s" href="${esc(ku)}" target="_blank" rel="noopener">${it.length || on.length ? "Kaynağı aç" : "İçeriklere git"}${ic("ext", 16)}<span class="sr"> (yeni sekmede açılır)</span></a>` : ""}</div>
      ${r.error || govde ? `<div class="rw-x">${r.error ? `<p class="hint">${esc(trKaynak(r.error))}</p>` : ""}${govde}</div>` : ""}</div>`;
  }).join("")}</div>` : ""}
  ${s.tarih ? `<p class="hint tk-tar">Tarama: ${fmtDT(s.tarih)}${s.mail === "E-posta gönderildi." ? " · Özet e-postanıza gönderildi" : ""}</p>` : ""}`;
}
// Başarısız taramaların özeti: son taraması tamamlanamayan firma ve okunamayan rakip kaynağı sayısı (takip verisinden)
// Özet uyarısının saydığı sorunlu taramalar (firma taraması hatalı ya da rakip kaynağı okunamadı) kartta açık gelir; özet "altında açık" der.
function tkSorunlu(t) {
  const ss = t && t.son_sonuc;
  if (!ss || t.calisiyor) return false;
  return !!ss.hata || (Array.isArray(ss.rakipler) && ss.rakipler.some(r => r && r.ok === false));
}
// Tur 31 B8: dar ekranda (≤560) yalnız ilk sorunlu taramanın ayrıntısı açık gelir; öteki firmaların düğmeleri ilk ekranlara yaklaşır (390'da liste ~2100 px idi). Geniş ekranda tüm sorunlular açık.
let TK_ILK = null;
function tkAcik(t) { return tkSorunlu(t) && (t === TK_ILK || !matchMedia("(max-width:560px)").matches); }
function tkOzet(ls) {
  let nf = 0, nr = 0;
  for (const t of ls) {
    const ss = t && t.son_sonuc;
    if (!ss || t.calisiyor) continue;
    if (ss.hata) nf++;
    else if (Array.isArray(ss.rakipler)) nr += ss.rakipler.filter(r => r && r.ok === false).length;
  }
  if (!nf && !nr) return "";
  const p = [nf ? `${nf} firmanın taraması tamamlanamadı` : "", nr ? `${nr} rakip kaynağı okunamadı` : ""].filter(Boolean).join(", ");
  return `<div class="msg warn tk-ozet" role="status">${ic("alert", 16)}<span>Son taramada ${p}. Ayrıntılar ilgili firmanın altında açık.</span></div>`;
}
function tkKart(t) {
  const rk = Array.isArray(t.rakipler) ? t.rakipler : [];
  const sil = TK.sil === t.id, rn = TK.run[t.id];
  const adlar = rk.map(r => esc(r.firma || (safeUrl(r.site) ? new URL(r.site).hostname : "Rakip")));
  const tkZaman = `Haftalık · ${t.son_calisma ? `Son tarama ${fmtDT(t.son_calisma)}` : "Henüz taranmadı"}${t.sonraki ? ` · Sonraki tarama ${fmtDT(t.sonraki)}` : ""}`; // Tur 27: kesilen satırın tam metni title'da
  const d = durum("takip"), ss = t.son_sonuc;
  const pill = t.calisiyor ? `<span class="pill info"><span class="spin s" aria-hidden="true"></span>Taranıyor</span>`
    : t.aktif === false ? `<span class="pill warn">Duraklatıldı</span>`
    : ss && ss.hata ? `<span class="pill bad">Tamamlanamadı</span>`
    : tkSorunlu(t) ? `<span class="pill warn">Kısmen okundu</span>`
    : t.son_calisma ? `<span class="pill ok">Tarandı</span>`
    : `<span class="pill">İlk tarama bekliyor</span>`; // sıklık (haftalık) rozet değil, meta satırında: yuva yalnız son taramanın durumunu taşır
  return `<div class="rw tk-rw" data-tk-id="${esc(t.id)}">
    <span class="rw-i" aria-hidden="true">${ic("radar", 16)}</span>
    <div class="rw-b"><span class="rw-t">${esc(t.firma)}</span><span class="rw-m" title="${rk.length} rakip${adlar.length ? ": " + adlar.join(", ") : ""}">${rk.length} rakip${adlar.length ? ": " + adlar.join(", ") : ""}</span><span class="rw-m" title="${esc(tkZaman)}">${esc(tkZaman)}</span></div>
    <div class="rw-a tk-a">${sil ? `<span class="tk-sor">Bu firmanın takibi silinsin mi?</span><button type="button" class="btn btn-d btn-s" data-tk-silok>Evet, sil</button><button type="button" class="btn btn-g btn-s" data-tk-silno>Vazgeç</button>`
      : `${pill}<button type="button" class="btn btn-g btn-s" data-tk-run data-ck-perf="form"${d.neden === "sure" || d.neden === "plan" || t.calisiyor ? " disabled" : ""}>${ic("refresh", 16)}Şimdi tara</button><button type="button" class="iconbtn" data-tk-edit aria-label="${esc(t.firma)} takibini düzenle" data-ipucu="${esc(t.firma)} takibini düzenle">${ic("pen", 16)}</button><button type="button" class="iconbtn tk-sil" data-tk-sil aria-label="${esc(t.firma)} takibini sil" data-ipucu="${esc(t.firma)} takibini sil">${ic("trash", 16)}</button>`}</div>
    <div class="rw-x">${rn ? msg(rn.kind, rn.html) : ""}${ss ? `<details class="tk-son"${tkAcik(t) ? " open" : ""}><summary>${ic("chev", 16)}<span class="ac-g">Son taramayı göster</span><span class="ac-k">Son taramayı gizle</span></summary><div class="tk-body">${tkSonuc(ss, t.rakipler)}</div></details>` : ""}</div>
  </div>`;
}
function tkForm(t) {
  return `<form id="tkf" class="card pad tk-form" novalidate>
    <h3>${t ? "Takibi düzenle" : "Yeni firma takibi"}</h3>
    <div class="f"><label for="tkfirma">Firma adı <span class="hint">(kendi firmanız ya da müşteriniz)</span></label><input class="in" id="tkfirma" required maxlength="150" value="${esc(t ? t.firma : S.ben.sirket || "")}"></div>
    <fieldset class="fgrp tk-rg"><legend>Rakipler</legend><p class="hint">1–6 rakip; her rakip için site, RSS ya da LinkedIn adreslerinden en az birini girin.</p>
      <div id="tkrows" class="tk-rows"></div>
      <button type="button" class="btn btn-g btn-s" id="tkadd">${ic("plus", 16)}Rakip ekle</button></fieldset>
    <div id="tkm"></div>
    <div class="act tk-fa"><button class="btn btn-p" type="submit">${t ? "Kaydet" : "Takibe al"}</button><button class="btn btn-g" type="button" id="tkvaz">Vazgeç</button></div>
  </form>`;
}
// Tur 34 A15: iki ve daha çok takipte istemci tarafı arama (firma ya da rakip adı; sunucuya gitmez). Kartlar ve fiyat alarmları yerinde gizlenir
// (yeniden çizim yok, odak kutuda kalır); eşleşme yoksa ortak boş durum (.empty) + "Filtreyi temizle" (Klasör ile aynı kalıp).
const tkAraKutu = () => `<div class="lf"><input class="in" type="search" id="tkq" aria-label="Takiplerde ara" placeholder="Ara: firma ya da rakip" value="${esc(TK.q || "")}" autocomplete="off" spellcheck="false" enterkeyhint="search"></div>`;
const tkAraBos = `<div class="empty lf-bos" hidden><span class="big" aria-hidden="true">${ic("search", 20)}</span><b></b><p>Başka bir sözcük deneyin ya da filtreyi temizleyip tüm takipleri görün.</p><button type="button" class="btn btn-g btn-s" data-tk-temizle>Filtreyi temizle</button></div>`;
function tkSuz(duyur) {
  const ham = String(TK.q || "").trim(), q = ham.toLocaleLowerCase("tr"), main = document.querySelector(".main");
  if (!main || !main.querySelector("#tkq")) return;
  const uy = new Set((TK.list || []).filter(t => !q || [t.firma, ...(Array.isArray(t.rakipler) ? t.rakipler.map(r => r && r.firma) : [])].join(" ").toLocaleLowerCase("tr").includes(q)).map(t => String(t.id)));
  main.querySelectorAll(".tk-list [data-tk-id], .tk-fys [data-tk-id]").forEach(el => { el.hidden = !uy.has(el.dataset.tkId); });
  const n = main.querySelectorAll(".tk-list [data-tk-id]:not([hidden])").length, bos = main.querySelector(".lf-bos");
  if (bos) { bos.hidden = n > 0; bos.querySelector("b").textContent = `“${ham}” ile eşleşen takip yok.`; }
  if (duyur) C.srDuyur(n ? (q ? `${fmtN(n)} takip gösteriliyor.` : "Tüm takipler gösteriliyor.") : `“${ham}” ile eşleşen takip yok.`);
}
function tkAraBagla() {
  const q = document.getElementById("tkq");
  if (!q) return;
  q.oninput = () => { TK.q = q.value; tkSuz(true); };
  const t = document.querySelector(".main [data-tk-temizle]");
  if (t) t.onclick = e => { e.stopPropagation(); TK.q = ""; q.value = ""; tkSuz(true); q.focus(); };
  tkSuz(false);
}
function pageTakip() {
  const d = durum("takip"), lim = d.lim, kul = d.kul;
  const dolu = lim > 0 && kul >= lim, kapali = d.neden === "sure" || d.neden === "plan";
  // T19 P2: geri alınabilir silme bekliyorken sayaç listeyle aynı sayıyı yazar (sunucu sayısı − bekleyen); "dolu" kararı sunucu sayısıyla kalır
  const kulG = Math.max(0, kul - BEKLEYEN.tk.size);
  const sayac = lim < 0 ? `${kulG} firma takipte` : lim ? `${kulG} / ${lim} firma takipte` : "";
  const ekleBtn = `<button type="button" class="btn btn-p btn-s" data-tk-new${kapali || dolu ? " disabled" : ""}>${ic("plus", 16)}Firma ekle</button>`;
  const bosCta = Array.isArray(TK.list) && !TK.list.length && !TK.edit && !TK.err && !dolu; // boş durumda tek CTA kartın içinde
  // Boş durumda sayaç başlıkta bağlamsız "0 / 1" olarak durmaz; hak, boş kartın içinde cümleyle söylenir
  // T14 P1: liste yüklenemediyse sayaç ve "Firma ekle" başlıkta durmaz (eksik listeye göre sayı/eylem yanıltır); tek eylem kutudaki Tekrar dene
  const sag = TK.err ? "" : (sayac && !bosCta) || (!kapali && !bosCta) ? `<div class="tk-sag">${sayac && !bosCta ? `<span class="tk-say">${sayac}</span>` : ""}${kapali || bosCta || TK.edit ? "" : ekleBtn}</div>` : ""; // Tur 34 A19: form açıkken başlıktaki "Firma ekle" pasif çizilmez, hiç çizilmez (form zaten açık)
  const hak = lim > 0 ? `<p class="hint tk-hak">Planınızla ${lim} firmayı takip edebilirsiniz.</p>` : "";
  const gor = (TK.list || []).filter(t => !TK.edit || TK.edit.id !== t.id);
  const fys = gor.map(fyBolum).filter(Boolean).join("");
  const liste = TK.list === null ? sk(2, { sr: "Takipler yükleniyor…", cls: "isk-tk" })
    : TK.err ? hataKutu({ baslik: "Takipler yüklenemedi", metin: TK.err, yenile: "data-tk-yenile", cls: "hk-c", kod: TK.kod, tekrar: TK.tekrar })
    : !TK.list.length && !TK.edit ? `<div class="card pad empty tk-bos"><div class="big" aria-hidden="true">${ic("radar", 20)}</div><h3>Henüz takip edilen firma yok</h3><p>Bir firma ve rakiplerini ekleyin. Her hafta rakiplerin blog, RSS ve LinkedIn paylaşımları taranır; özet ve aksiyon önerisi e-postanıza gelir.</p>${kapali || dolu ? "" : `<button type="button" class="btn btn-p btn-s bos-a" data-tk-new>${ic("plus", 16)}Firma ekle</button>`}${kapali ? "" : hak}</div>`
    : `${tkOzet(gor)}${gor.length > 1 ? tkAraKutu() : ""}${gor.length ? `<div class="rows tk-list">${(TK_ILK = gor.find(tkSorunlu) || null, gor.map(tkKart).join(""))}</div>` : ""}${fys ? `<div class="tk-fys">${fys}</div>` : ""}${gor.length > 1 ? tkAraBos : ""}`;
  shell(`${ph(mad("takip"), esc(MOD.takip.d) + egBag("takip"), sag)}${gate("takip")}
    ${TK.edit ? tkForm(TK.edit.id ? TK.edit : null) : ""}
    ${liste}
    ${Array.isArray(TK.list) && !TK.list.length && !TK.edit ? "" : `<p class="hint tk-not">Her firma haftada bir otomatik taranır. İsterseniz “Şimdi tara” ile elle de başlatabilirsiniz (firma başına 20 saatte bir).</p>`}
    ${gecmisKutu("takip")}`);
  gecmisYukle("takip");
  const main = document.querySelector(".main");
  main.onclick = async e => {
    const el = e.target.closest("[data-tk-new],[data-tk-edit],[data-tk-sil],[data-tk-silno],[data-tk-silok],[data-tk-run],[data-tk-yenile],[data-fy-duz],[data-fy-vaz],[data-fy-sil],[data-fy-silno],[data-fy-silok]");
    if (!el || el.disabled) return;
    const id = el.closest("[data-tk-id]")?.dataset.tkId;
    const t = id && (TK.list || []).find(x => x.id === id);
    const fyI = el.closest("[data-fy-rk],[data-fy-form]"), fyKey = fyI && id ? `${id}|${fyI.dataset.fyRk ?? fyI.dataset.fyForm}` : "";
    if (fyKey) {
      if (el.hasAttribute("data-fy-duz")) { FY.edit = fyKey; FY.sil = ""; FY.v = undefined; delete FY.m[fyKey]; render(); document.getElementById(`fyu-${fyKey}`)?.focus(); }
      else if (el.hasAttribute("data-fy-vaz")) { FY.edit = ""; FY.v = undefined; FY.alan = null; delete FY.m[fyKey]; render(); }
      else if (el.hasAttribute("data-fy-sil") && t) fySil(t, fyKey, el);
      else if (el.hasAttribute("data-fy-silno")) { FY.sil = ""; render(); }
      else if (el.hasAttribute("data-fy-silok") && t) {
        const f = (FY.list || []).find(x => x.takip_id === t.id && x.rakip === fyRakip((t.rakipler || [])[+fyKey.split("|")[1]]));
        busy(el, true, "Kaldırılıyor…");
        try { if (f) { const { error, status } = await sb.rpc("app_fiyat_sil", { p_id: f.id }); if (error) throw Object.assign(error, { status }); } FY.sil = ""; await loadFY(); toast("Fiyat alarmı kaldırıldı"); }
        catch (err) { FY.sil = ""; hataBildir(err, { baslik: "Fiyat alarmı kaldırılamadı.", yedek: "Fiyat alarmı kaldırılamadı. Biraz sonra tekrar deneyin." }); }
        if (C.route === "takip") render();
      }
      return;
    }
    if (el.hasAttribute("data-tk-new")) { TK.edit = { id: null }; TK.sil = ""; render(); document.getElementById("tkfirma")?.focus(); }
    else if (el.hasAttribute("data-tk-yenile")) { TK.list = null; render(); await loadTK(); if (C.route === "takip") { render(); if (TK.err) hataOdak("#app .hk-t"); } }
    else if (el.hasAttribute("data-tk-edit") && t) { TK.edit = t; TK.sil = ""; render(); window.scrollTo({ top: 0, behavior: "smooth" }); }
    else if (el.hasAttribute("data-tk-sil") && t) tkSil(t, el);
    else if (el.hasAttribute("data-tk-silno")) { TK.sil = ""; render(); }
    else if (el.hasAttribute("data-tk-silok")) {
      busy(el, true, "Siliniyor…");
      try { await rpc("app_takip_sil", { p_id: id }); TK.sil = ""; await Promise.all([loadTK(), loadBen()]); toast("Takip silindi"); }
      catch (err) { TK.sil = ""; hataBildir(err, { baslik: "Takip silinemedi.", yedek: "Takip silinemedi. Biraz sonra tekrar deneyin." }); }
      if (C.route === "takip") render();
    } else if (el.hasAttribute("data-tk-run")) {
      busy(el, true, "Taranıyor…"); delete TK.run[id];
      const r = await api("/api/app/takip/calistir", { id });
      if (r.success) {
        TK.run[id] = { kind: "ok", html: r.takip && r.takip.mail !== "E-posta gönderildi." ? `Tarama tamamlandı. Sonuç aşağıda${r.takip.count ? "." : "; son 7 günde yeni içerik olmadığı için e-posta gönderilmedi."}` : "Tarama tamamlandı. Sonuç aşağıda; özet e-postanıza da gönderildi." }; await loadTK();
        const tt = (TK.list || []).find(x => x.id === id);
        if (tt && tt.son_sonuc && !tt.son_sonuc.hata) gecmisKaydet("takip", { title: tt.firma }, tt.son_sonuc);
      }
      else TK.run[id] = { kind: r.neden === "erken" ? "warn" : "err", html: esc(r.message || "Tarama başlatılamadı.") + (r.ne_zaman ? ` Bir sonraki elle tarama: <b>${fmtDT(r.ne_zaman)}</b>.` : "") };
      if (C.route === "takip") { render(); document.querySelector(`[data-tk-id="${CSS.escape(id)}"] details`)?.setAttribute("open", ""); }
    }
  };
  main.onsubmit = e => {
    const fm = e.target.closest?.("[data-fy-form]");
    if (!fm) return;
    e.preventDefault();
    const t = (TK.list || []).find(x => x.id === fm.closest("[data-tk-id]")?.dataset.tkId);
    if (t) fyKaydet(fm, t, +fm.dataset.fyForm);
  };
  const f = document.getElementById("tkf");
  if (f) {
    const box = document.getElementById("tkrows"), addB = document.getElementById("tkadd");
    let sira = 0; // satır alanlarının kimliği (alan iletisi aria-describedby ile bağlanır); satır silinse de çakışmaz
    const add = (r = {}) => {
      if (box.children.length >= 6) return;
      const i = box.children.length + 1, j = ++sira;
      const alan = (k, ek) => `<span class="tk-in"><input class="in" id="tk-${k}-${j}" data-k="${k}" ${ek} value="${esc(r[k] || "")}"></span>`;
      htmlEkle(box, "beforeend", `<div class="tk-row" data-tk-row><div class="tk-r1">${alan("firma", `maxlength="80" placeholder="Rakip ${i} adı" aria-label="Rakip ${i} adı"`)}<button type="button" class="iconbtn" data-tk-rm aria-label="${i}. rakibi kaldır" data-ipucu="${i}. rakibi kaldır">${ic("x", 16)}</button></div>
        <div class="tk-row3">${alan("site", `inputmode="url" maxlength="300" placeholder="Site / blog (rakip.com)" aria-label="Rakip ${i} sitesi"`)}${alan("feed", `inputmode="url" maxlength="500" placeholder="RSS adresi (isteğe bağlı)" aria-label="Rakip ${i} RSS"`)}${alan("linkedin", `inputmode="url" maxlength="300" placeholder="LinkedIn şirket sayfası" aria-label="Rakip ${i} LinkedIn"`)}</div></div>`);
      addB.hidden = box.children.length >= 6;
    };
    const ilk = TK.edit && Array.isArray(TK.edit.rakipler) && TK.edit.rakipler.length ? TK.edit.rakipler : [{}];
    ilk.forEach(add);
    addB.onclick = () => { add(); box.lastElementChild.querySelector("input").focus(); };
    box.onclick = e => { const x = e.target.closest("[data-tk-rm]"); if (x && box.children.length > 1) { x.closest("[data-tk-row]").remove(); addB.hidden = false; } };
    document.getElementById("tkvaz").onclick = () => { TK.edit = null; render(); };
    // T14 P1: doğrulama alan düzeyinde: bütün hatalar birlikte toplanır, her biri kendi alanının altında (aria-invalid + aria-describedby),
    // odak ilk hatalı alana gider; formun altında kısa özet (ödeme formuyla aynı kalıp). Sunucuya giden veri ve kurallar aynı.
    const hataGoster = h => { setMsg("tkm", "err", esc(h.length > 1 ? `Formda düzeltilmesi gereken ${h.length} alan var.` : h[0][1])); alanHatalari(f, h); };
    f.onsubmit = async e => {
      e.preventDefault();
      const firma = f.tkfirma.value.trim(), h = [];
      if (!firma) h.push([f.tkfirma, "Firma adını girin."]);
      const rakipler = [];
      for (const row of box.querySelectorAll("[data-tk-row]")) {
        const el = k => row.querySelector(`[data-k="${k}"]`), v = k => el(k).value.trim();
        const r = { firma: v("firma") }, bos = !v("site") && !v("feed") && !v("linkedin");
        if (bos && !r.firma) continue;
        if (bos) { h.push([el("site"), `${r.firma} için site, RSS ya da LinkedIn adreslerinden en az birini girin.`]); continue; }
        let gecerli = true;
        for (const k of ["site", "feed", "linkedin"]) {
          if (!v(k)) continue;
          const u = normUrl(v(k));
          if (!u) { h.push([el(k), "Geçerli bir adres girin (ör. rakip.com)."]); gecerli = false; continue; }
          if (k === "linkedin" && !/linkedin\.com\//i.test(u)) { h.push([el(k), "linkedin.com/company/… biçiminde bir adres girin."]); gecerli = false; continue; }
          r[k] = u;
        }
        if (!gecerli) continue;
        if (!r.firma) r.firma = new URL(r.site || r.feed || r.linkedin).hostname.replace(/^www\./, "");
        rakipler.push(r);
      }
      if (!rakipler.length && !h.some(x => x[0].closest("[data-tk-row]"))) h.push([box.querySelector('[data-k="site"]'), "En az bir rakip ekleyin: site, RSS ya da LinkedIn adresinden birini girin."]);
      if (h.length) return hataGoster(h);
      alanHatalari(f, []);
      const btn = f.querySelector("[type=submit]");
      busy(btn, true, "Kaydediliyor…"); setMsg("tkm");
      try {
        const r = await rpc("app_takip_kaydet", { p_id: TK.edit?.id || null, p_firma: firma, p_rakipler: rakipler });
        if (r && r.ok === false) {
          const m = { sure: NEDEN.sure(), plan: NEDEN.plan("takip"), kota: `Planınız en fazla ${r.limit ?? lim} firmayı takip etmeye izin veriyor.`, firma: "Firma adını kontrol edin.", rakip: "Rakip bilgilerini kontrol edin (1–6 rakip, her biri için en az bir adres).", yok: "Bu takip bulunamadı; sayfayı yenileyin." };
          busy(btn, false);
          // Sunucu doğrulaması alan adı döndürdüğünde (firma / rakip) ileti o alana bağlanır
          if (r.neden === "firma") return hataGoster([[f.tkfirma, m.firma]]);
          if (r.neden === "rakip") return hataGoster([[box.querySelector('[data-k="firma"]'), m.rakip]]);
          return setMsg("tkm", "err", esc(m[r.neden] || "Kaydedilemedi.") + (r.neden === "kota" || r.neden === "plan" ? ` <a href="#/fiyatlar">Planlar →</a>` : ""));
        }
        const yeni = !TK.edit?.id;
        TK.edit = null;
        await Promise.all([loadTK(), loadBen()]);
        toast(yeni ? "Firma takibe alındı ✓" : "Takip güncellendi ✓");
        if (C.route === "takip") render();
      } catch (err) {
        busy(btn, false);
        const hm = hataMetni(err), dog = /^(400|422|22023|23514)$/.test(String(hm.kod));
        const kodH = hm.kod ? ` <small class="hk-kod">Kod: ${esc(hm.kod)}</small>` : "";
        if (dog) {
          // T16 P3: 422/400 yanıtında alan adı yok; istemci hatayı alana eşler (hataKodIleti ile sınıflanan iletide geçen alan, yoksa firma adı):
          // alan aria-invalid + aria-describedby alır, odak ilk hatalı alana gider. Gönderilen veri ve kurallar aynı.
          const ham = hataKodIleti(err); // yalnız sınıflandırma (hataIzi), ekrana basılmaz
          const dolu = k => [...box.querySelectorAll(`[data-k="${k}"]`)].find(x => x.value.trim());
          const el = /linkedin/i.test(ham) ? dolu("linkedin") : /rss|feed/i.test(ham) ? dolu("feed") : /site|url|adres/i.test(ham) ? dolu("site") : null;
          const rk = !el && /rakip/i.test(ham) ? box.querySelector('[data-k="firma"]') : null;
          // T19 P2: ileti tek yerde. Alan bulunduysa yalnız alanın altında; bulunamadıysa yalnız form altındaki kutuda (tahminle firma adı işaretlenmez)
          if (el || rk) { setMsg("tkm", "", ""); return void alanHatalari(f, [el ? [el, "Bu adresi kontrol edin."] : [rk, "Rakip bilgilerini kontrol edin (1–6 rakip, her biri için en az bir adres)."]]); }
          setMsg("tkm", "err", esc("Sunucu bilgileri kabul etmedi. Firma adını ve rakip adreslerini kontrol edip yeniden kaydedin.") + kodH);
          // Tur 27: alana eşlenemeyen 422 — Firma adı ve ilk zorunlu rakip alanı (adres) aria-invalid alır, ikisi de bu kutuya bağlanır
          // (aria-describedby); odak Firma adına gider, formda ilk düzenlemede işaretler kalkar. İleti metni ve yeri aynı.
          // Tur 34 A19: işaretlenen iki alanın altında da kısa alan iletisi (mevcut metinler); genel kutu kodla kalır, odak Firma adına
          if (alanHatalari(f, [[f.tkfirma, "Firma adını kontrol edin."], [box.querySelector('[data-k="site"]'), "Bu adresi kontrol edin."]])) return;
        } else setMsg("tkm", "err", esc(hm.t) + kodH);
        // Alan dışı hata (ağ, 5xx): ileti formun altında kodla kalır, odak iletiye gelir (toast'a gitmez)
        const mk = document.querySelector("#tkm .msg"); if (mk) { mk.tabIndex = -1; mk.focus(); }
      }
    };
  }
  // Fiyat alarmı adres hatası: odak bir kez alana döner; alan değişince ileti kalkar
  const fa = FY.alan && document.getElementById(`fyu-${FY.alan.key}`);
  if (fa) {
    if (FY.alan.odak) { FY.alan.odak = false; fa.focus(); }
    fa.addEventListener("input", () => { FY.alan = null; fa.removeAttribute("aria-invalid"); fa.removeAttribute("aria-describedby"); document.getElementById(`${fa.id}-hata`)?.remove(); }, { once: true });
  }
  tkAraBagla();
  if (TK.list === null && !TK.err) loadTK().then(() => { if (C.route === "takip") { render(); if (TK.err) hataOdak("#app .hk-t"); } });
  else tkTazele();
}
// Tur 37 PerfJS P5: yeniden açılışta bellekteki liste hemen çizilir (storage yok); 60 sn'den eskiyse arka planda tazelenir. Yalnız başarıda
// değişir; form/silme/tarama sürerken, kullanıcı yazdıysa ya da odak sayfadaysa yeniden çizilmez. Çıkışta sifirla() TK'yı değiştirir: geç yanıt atılır.
let TK_TAZE = false;
function tkTazele() {
  if (TK_TAZE || !Array.isArray(TK.list) || TK.err || Date.now() - (TK.t || 0) < 60000) return;
  TK_TAZE = true; const t = TK, y = C.yaziSay;
  rpc("app_takip_liste").then(r => {
    if (TK !== t || !Array.isArray(r)) return;
    TK.list = r.filter(x => !BEKLEYEN.tk.has(x.id)); TK.t = Date.now();
    const ae = document.activeElement, bos = !ae || ae === document.body || ae.matches("main.main, #bar-t");
    if (takipte() && C.yaziSay === y && bos && !TK.edit && !TK.sil && !Object.keys(TK.run).length && !document.querySelector("dialog[open]")) render();
  }, () => {}).finally(() => { TK_TAZE = false; });
}

return { pageTakip, tkSonuc, sifirla() { TK = { list: null, err: "", kod: "", edit: null, sil: "", run: {} }; } };
}
