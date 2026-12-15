// Sales Corner paneli · "yonetim" modülü. app.js rotaya girince import() ile yükler ve kur(C) çağırır.
// C: çekirdeğin paylaşılan bağları (oturum, rpc, yardımcılar, kabuk). Değişen çekirdek durumu C.<ad> ile okunur/yazılır.
export default function kur(C) {
let ARA_T = 0; // yönetim aramasının bekleme zamanlayıcısı
const { $app, PLAN_FALLBACK, S, busy, daysLeft, esc, fmtD, fmtDT, fmtN, hataKutu, ic, loadPlanlar, mad, ph, planAdi, planAdiDurum, redirectTo, rpc, sb, sekmeKlavye, seritGoster, setMsg, shell, sk, toast, today, trErr, hataBildir, alanHatalari, htmlEkle, srDuyur = () => {}, cizimOdakSec = () => "", alanKutuHata, hataMetni, hataOdak = () => null, erkenAl = () => null } = C; // Kapı T30: dağıtım anında açık sekmede (eski çekirdek, yeni modül) yeni bağlar yoksa sessiz yedek
// ---------- Yönetim (yalnızca admin) ----------
const admBos = () => ({ rows: null, err: "", q: "", tab: "kul", ilt: null, iltErr: "", iq: "", yeni: false, olay: null, olayErr: "", olayYuk: false, oq: "", kapat: "", form: false, ai: null, aiErr: "", aiYuk: false, aiGun: 30 });
let ADM = admBos();
const admDurum = (r, now) => {
  // Kapalı hesap (yönetici kapattı) "Süresi doldu"dan ayrı görünür: kırmızı değil, çerçeveli soluk rozet
  if (r.kapali) return ["Kapalı", "off"];
  if (!r.onayli) return ["E-posta onaysız", "warn"];
  if (!r.plan) return ["Hesap açılmadı", ""];
  if (new Date(r.bitis) <= now) return ["Süresi doldu", "bad"];
  return r.plan === "deneme" ? ["Denemede", "info"] : ["Ücretli", "ok"];
};
const admLow = s => String(s ?? "").toLocaleLowerCase("tr-TR");
// T31 A2 (arama INP): satırın küçük harfli arama metni bir kez hesaplanır (yerel ayarlı toLocaleLowerCase her tuşta her satırda pahalı).
// Önbellek satır nesnesine bağlı (WeakMap): liste yeniden yüklenince yeni nesneler → yeni metin. Aranan alanlar yerinde değişmez
// (yerinde değişen tek alan okundu, aramada yok); zamana bağlı durum adı her seferinde ayrı eklenir. Sonuç birleşik metnin küçültülmesiyle aynı.
const ARA_LOW = new WeakMap();
const araLow = (o, alanlar) => { let v = ARA_LOW.get(o); if (v === undefined) { v = admLow(alanlar.join(" ")); ARA_LOW.set(o, v); } return v; };
const kulAra = (r, now) => araLow(r, [r.email, r.ad, r.sirket, r.plan]) + " " + admLow(admDurum(r, now)[0]);
// T20 P3: e-posta dar sütunda @ sonrasından satıra iner (kaçışlı metne yalnız <wbr> eklenir; alan adı da sığmazsa CSS harf arasından böler)
// Tur 37 A14: kırılım yalnız @ ve . önünde (kaçıştan SONRA eklenir; esc çıktısında @ ve . yoktur → güvenli); metin/arama değişmez
// Tur 39 P2-g: aynı adres her çizimde yeniden kaçışlanmaz (sınırlı önbellek; çıktı birebir aynı)
const EPW = new Map();
const epW = s => { const k = String(s ?? ""); let v = EPW.get(k); if (v === undefined) { if (EPW.size > 2000) EPW.clear(); v = esc(s).replace(/([@.])/g, "<wbr>$1"); EPW.set(k, v); } return v; };
// T28 P1: sekme dokunuşu yalnız seçili durumu ve paneli eşzamanlı günceller; içerik bir kare boyandıktan sonra çizilir (INP).
// Art arda dokunuşta yalnız son sekme çizilir; sekme düğümleri yeniden çizimde korunduğu için odak yerinde kalır.
let SEKME_T = 0, CIZILI = { tab: "", imza: null }, RO_HEDEF = null;
// Tur 39 P1: çizimin imzası tek yerde (pageAdmin ve "Yalnız okunmamış" hızlı yolu aynı imzayı kullanır)
const admImza = () => [ADM.rows, ADM.ilt, ADM.mail, ADM.olay, ADM.ai, JSON.stringify([ADM.q, ADM.iq, ADM.oq, ADM.yeni, ADM.form, ADM.err, ADM.iltErr, ADM.mailErr, ADM.olayErr, ADM.aiErr, ADM.aiGun, ADM.kapat])];
const SEKME_DOM = new Map(); // sekme → { imza, pan, bar, phA }: hazır düğümler
// T30 (INP): uzun liste parça parça çizilir — ilk PARCA satır/mesaj hemen, kalanı her parçadan önce ana iş parçacığına yol verilerek
// (scheduler.yield; yoksa setTimeout 0). Parçalar bitene kadar panel aria-busy. Satır HTML'i satır nesnesine bağlı önbellekte:
// arama ve süzgeç satırları yeniden üretmez, yalnız süzer.
const PARCA = 20; // Tur 32 A8: ilk boyamada daha az satır (uzun görev kısalır); kalan parçalar boşta
const ertele = () => (globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise(r => setTimeout(r, 0)));
let PARCA_T = 0, PARCA_EKSIK = false, GORUNEN = null, KESIK_ID = 0;
const SATIR_HTML = new WeakMap();
const onbellek = (o, k, uret) => { const c = SATIR_HTML.get(o); if (c && c.k.length === k.length && c.k.every((x, i) => x === k[i])) return c.h; const h = uret(); SATIR_HTML.set(o, { k, h }); return h; };
// T31 A3: fmtDk biçimleyicisi bir kez kurulur (toLocaleDateString seçenekli çağrı her satırda yeni Intl nesnesi kuruyordu); çıktı aynı
const INTL_DK = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", year: "numeric" });
// AI maliyeti sekmesi: tutarlar dolar (liste fiyatı tahmini) + yönetimden girilen kurla TL karşılığı
const INTL_USD = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const INTL_USD4 = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 4 });
const INTL_TL = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const usd = v => { const n = Number(v) || 0; return (n > 0 && n < 0.01 ? INTL_USD4 : INTL_USD).format(n); };
const AI_AD = { analiz: "Haftalık rapor", briefing: "Toplantı brifingi", seo: "SEO analizi", sekans: "Outbound sekans", rakip: "Rakip analizi", "rakip-takip": "Rakip takibi (e-posta raporu)", fireflies: "Görüşme analizi", cv: "CV analizi", photo: "LinkedIn gönderisi (fotoğraftan)", linkedin: "LinkedIn gönderi yazarı", diger: "Diğer" };
const bosta = f => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 500 }) : setTimeout(f, 50));
const bostaIptal = id => (window.cancelIdleCallback ? cancelIdleCallback(id) : clearTimeout(id));
async function parcaCiz(tk, p) {
  const pan = document.getElementById("adm-pan"), kap = $app.querySelector(p.sec);
  if (!pan || !kap) return;
  PARCA_EKSIK = true; pan.setAttribute("aria-busy", "true");
  for (let i = 0; i < p.liste.length; i += PARCA) {
    await ertele();
    if (tk !== PARCA_T || !kap.isConnected) return;
    htmlEkle(kap, "beforeend", p.liste.slice(i, i + PARCA).map(p.uret).join(""));
  }
  PARCA_EKSIK = false; pan.removeAttribute("aria-busy");
}
// T30: arama/süzgeç sonrası görünen sayı ekran okuyucuya bir kez duyurulur (0 sonuçta ekrandaki boş metin)
// Tur 39 P1: "Yalnız okunmamış" açılıp kapanırken bütün mesajlar zaten DOM'daysa (arama boş, parçalar bitmiş, çizim güncel) liste yeniden
// çizilmez; okunmuş mesajlar hidden ile gizlenir/açılır. Boş durum render'ın ürettiği <p> ile birebir aynı. Koşul tutmazsa false → yerinde çizim.
const yeniSuz = () => {
  const ilt = ADM.ilt, pan = document.getElementById("adm-pan"), list = pan && pan.querySelector(".adm-ilt");
  if (ADM.tab !== "ilt" || CIZILI.tab !== "ilt" || PARCA_EKSIK || ADM.iltErr || !ilt || !ilt.length || !list || admLow(ADM.iq)) return false;
  ADM.yeni = !ADM.yeni; const once = admImza(); ADM.yeni = !ADM.yeni;
  if (!CIZILI.imza || CIZILI.imza.length !== once.length || !once.every((x, i) => x === CIZILI.imza[i])) return false;
  const msgs = list.querySelectorAll(":scope > .adm-msg"); if (msgs.length !== ilt.length) return false;
  let n = 0;
  msgs.forEach(el => { const gizle = ADM.yeni && !el.classList.contains("yeni"); if (el.hidden !== gizle) el.hidden = gizle; if (!gizle) n++; });
  list.querySelector(":scope > .adm-yok-p")?.remove();
  if (!n) { const p = document.createElement("p"); p.className = "adm-yok adm-yok-p"; p.textContent = "Okunmamış mesaj yok."; list.append(p); }
  GORUNEN = { n, ad: "mesaj", bos: "Okunmamış mesaj yok." };
  CIZILI = { tab: "ilt", imza: admImza() };
  pan.removeAttribute("aria-busy");
  return true;
};
const sayDuyur = () => { const g = GORUNEN; if (g) srDuyur(g.n ? `${fmtN(g.n)} ${g.ad} gösteriliyor.` : g.bos); };
function sekmeSec(b) {
  const k = b.dataset.atab;
  if (!k || k === ADM.tab) return;
  ADM.tab = k;
  const tl = b.closest('[role="tablist"]');
  // T31 A2 (INP): önce tabindex (yalnız değişen), sonra aria-selected — odaktaki sekmenin tabindex'i stil kirliyken yazılınca
  // Chrome odaklanabilirlik denetimi için tüm stili zorla hesaplıyordu (4× CPU'da ~40 ms)
  const ts = tl ? [...tl.querySelectorAll("[data-atab]")] : [];
  ts.forEach(x => { const v = x === b ? 0 : -1; if (x.tabIndex !== v) x.tabIndex = v; });
  ts.forEach(x => x.setAttribute("aria-selected", String(x === b)));
  const pan = document.getElementById("adm-pan");
  if (pan) { pan.setAttribute("aria-labelledby", b.id); pan.setAttribute("aria-busy", "true"); }
  ++PARCA_T;
  const tk = ++SEKME_T;
  // T31 A2 (INP): şerit kaydırma ölçümü (scrollWidth/getBoundingClientRect = zorunlu yerleşim) tıklama karesinden çıkarıldı;
  // önce aria boyanır, sonra rAF + yield içinde ölçülür ve panel çizilir
  requestAnimationFrame(() => setTimeout(() => { if (tk === SEKME_T && C.route === "admin") { seritGoster(tl, b); pageAdmin(true); } }, 0));
}
// kip: false = tam kabuk; true = sekme değişimi (kabuk yerinde); "yerinde" = aynı sekmede veri/süzgeç değişimi — kabuk, sekme şeridi
// ve araç çubuğu yerinde kalır, yalnız sayaçlar, sekme etiketleri, başlık eylemi ve panel güncellenir (T30: ikinci tam kabuk çizimi yok).
async function pageAdmin(kip = false) {
  const kismi = kip === true, yerinde = kip === "yerinde";
  SEKME_T++;
  const eksikti = PARCA_EKSIK; PARCA_EKSIK = false;
  const ptk = ++PARCA_T;
  let parca = null;
  GORUNEN = null;
  const planlar = S.planlar || PLAN_FALLBACK;
  const rows = ADM.rows, ilt = ADM.ilt;
  const now = Date.now();
  const say = f => (rows || []).filter(f).length;
  const yeniSay = (ilt || []).filter(m => !m.okundu).length;
  const aktif = r => r.plan && new Date(r.bitis) > now;
  // T19 P2: süresi dolan deneme satırında "Deneme (14 gün)" yerine durum adı ("Deneme bitti"); Hesabım ve Plan kartıyla aynı ad
  const planAd = r => planAdiDurum(r.plan, (planlar.find(p => p.kod === r.plan) || {}).ad, aktif(r));
  const fmtDk = d => { if (!d) return "—"; const t = new Date(d); return (isNaN(t) ? String(t) : INTL_DK.format(t)).replace(/ (\d{4})$/, "\u00a0$1"); }; // T31 A3: tek biçimleyici
  const tab = (k, ad, ek = "") => `<button type="button" role="tab" id="atab-${k}" aria-controls="adm-pan" aria-selected="${ADM.tab === k}" data-atab="${k}"${k === "ilt" ? ' data-ck-perf="sekme"' : ""}>${ad}${ek}</button>`;
  // T19 P2: süzülmüş liste tek yerde; CSV görünen satırları indirir, sonuç 0 iken pasif. Liste yüklenemediyse arama da pasif
  const kq = admLow(ADM.q);
  const kulVis = (rows || []).filter(r => !kq || kulAra(r, now).includes(kq));
  const arac = ADM.tab === "kul" ? `<input class="in" id="aq" aria-label="Kullanıcılarda ara" placeholder="Ara: e-posta, ad, şirket" value="${esc(ADM.q)}"${ADM.err ? " disabled" : ""}><button class="btn btn-g btn-s" id="acsv" type="button" ${kulVis.length ? "" : "disabled"}>${ic("down", 16)}CSV indir</button>`
    : ADM.tab === "ilt" ? `<label class="adm-chk"><input type="checkbox" id="iy" ${ADM.yeni ? "checked" : ""}> Yalnız okunmamış</label><input class="in" id="iq" aria-label="İletişim formlarında ara" placeholder="Ara: ad, e-posta, konu" value="${esc(ADM.iq)}">` : "";
  // T20 P1: etkin sekmenin listesi yüklenemediyse tek yeniden yükleme eylemi hata kutusundaki "Tekrar dene"; araç çubuğunda ikinci bir Yenile çizilmez
  const sekmeHata = { kul: ADM.err, ilt: ADM.iltErr, mail: ADM.mailErr, ip: ADM.olayErr, ai: ADM.aiErr }[ADM.tab];
  // Tur 38 A17: Yenile istek atan asıl eylem; sayfa-denetim --performans "form" adımında bunu tıklar (Ata iletişim kutusu kapalıyken görünmez, seçilmez)
  const ayenH = `<button class="btn btn-g btn-s" id="ayen" type="button" data-ck-perf="form">${ic("refresh", 16)}Yenile</button>`;
  // Tur 35 A11: liste yüklenemediyse Yenile yerine aynı boyda görünmez yer tutucu (iskeletteki düzen korunur, CLS yok); odaklanamaz, erişilebilirlik ağacında yok
  const ayenYer = `<button class="btn btn-g btn-s" type="button" data-yer-tut aria-hidden="true" tabindex="-1" disabled>${ic("refresh", 16)}Yenile</button>`;
  const barIc = `${arac}${sekmeHata ? ayenYer : ayenH}`;
  const ekKul = rows ? `<span class="adm-say">${fmtN(rows.length)}</span>` : "", ekIlt = yeniSay ? `<span class="pill info">${fmtN(yeniSay)} yeni</span>` : "";
  const tabs = `<div class="adm-nav"><div class="adm-tabs" role="tablist" aria-label="Yönetim bölümleri">${tab("kul", "Kullanıcılar", ekKul)}${tab("ilt", "İletişim formları", ekIlt)}${tab("mail", "E-posta kayıtları")}${tab("ip", "IP ve etkinlik")}${tab("ai", "AI maliyeti")}</div>
  <div class="adm-bar">${barIc}</div></div>`;
  const spin = sk(5, { s: true, sr: "Liste yükleniyor…", cls: "isk-card" });
  // T14 P1: kutuda "Kod:" satırı (HTTP durumu ya da veritabanı kodu; bildirimle aynı biçim)
  // Tur 32 A1: hataMetni'nin tekrar bayrağı kutuya geçer (B21 kalıbı): 401'de "Tekrar dene" yerine "Yeniden giriş yap" (tur 34 A13: birincil), 5xx/ağda "Tekrar dene"
  const admHata = (baslik, metin, kod, tekrar = true) => `<div class="res-b">${hataKutu({ baslik, metin, yenile: "data-adm-yenile", kod, tekrar })}</div>`;
  // Boş-filtre: arama sonucu boşsa neyin arandığı ve tek dokunuşla aramayı temizleme (liste boş-ilkten ayrı metin)
  const bosAra = (q, id) => `<span class="adm-bos">“${esc(q)}” ile eşleşen kayıt yok.<button type="button" class="btn btn-g btn-s" data-ara-temizle="${id}">Filtreyi temizle</button></span>`;
  let body;
  if (ADM.tab === "ip") {
    const ol = ADM.olay, OLAY = { oturum: "Giriş / oturum", arac: "Araç kullanımı", profil: "Profil güncelleme", yonetim_kapat: "Hesap kapatıldı", yonetim_ac: "Hesap açıldı", yonetim_ip_ban: "IP yasaklandı", yonetim_ip_ac: "IP yasağı kaldırıldı" };
    const olAd = o => OLAY[o] || o;
    body = `<section class="card pad adm-kart"><h3 class="adm-h3">IP yasakla</h3><div id="ibm"></div>
    <form id="ibf" data-sk-noform><div class="adm-f">
      <div class="f adm-fe"><label for="ibi">IP adresi ya da aralık</label><input class="in" id="ibi" required maxlength="64" placeholder="Ör. 203.0.113.7 ya da 203.0.113.0/24" autocomplete="off"></div>
      <div class="f adm-fe"><label for="ibn">Neden (isteğe bağlı)</label><input class="in" id="ibn" maxlength="200" autocomplete="off"></div>
      <button class="btn btn-p btn-s" type="submit">Yasakla</button></div>
      <p class="hint adm-hint">Yasaklı ağdan gelen kullanıcılar uygulamayı kullanamaz; yöneticiler etkilenmez. En geniş aralık IPv4'te /16, IPv6'da /32.</p></form>
    ${ADM.olayErr ? "" : !ol ? "" : (ol.ban || []).length ? `<h4 class="adm-h4">Yasaklı IP'ler (${fmtN(ol.ban.length)})</h4><div class="scroll-x adm-sx adm-kt"><table class="tbl ck-tablo ck-tablo--kart"><thead><tr><th>IP / aralık</th><th>Neden</th><th>Ekleyen</th><th>Tarih</th><th><span class="sr">İşlem</span></th></tr></thead><tbody>${ol.ban.map(b => `<tr><td class="ck-tablo__ana" data-etiket="IP / aralık"><code>${esc(b.ip)}</code></td><td data-etiket="Neden">${esc(b.neden || "—")}</td><td class="adm-m" data-etiket="Ekleyen">${esc(b.ekleyen || "—")}</td><td class="adm-m adm-nw" data-etiket="Tarih">${fmtDT(b.olusturma)}</td><td class="adm-ta ck-tablo__eylem" data-etiket="İşlem"><button class="btn btn-g btn-s" type="button" data-ipac="${esc(b.ip)}">Yasağı kaldır</button></td></tr>`).join("")}</tbody></table></div>` : `<p class="adm-yok adm-yok-t">Yasaklı IP yok.</p>`}</section>
  <section class="card adm-kart"><div class="res-h"><h3>IP adresleri (son 30 gün)</h3><form class="adm-f adm-ara" id="oqf" data-sk-noform><input class="in" id="oq" aria-label="IP kayıtlarında ara" placeholder="Ara: e-posta, IP, ayrıntı" value="${esc(ADM.oq)}"><button class="btn btn-g btn-s" type="submit">Ara</button></form></div>
    ${ADM.olayErr ? admHata("IP kayıtları yüklenemedi", ADM.olayErr, ADM.olayKod, ADM.olayTekrar) : !ol ? spin : (ol.ipler || []).length ? `<div class="scroll-x adm-kt"><table class="tbl ck-tablo ck-tablo--kart"><thead><tr><th>IP</th><th>Hesap</th><th class="num">Kayıt</th><th>Son görülme</th><th>Kullanıcılar</th><th><span class="sr">İşlem</span></th></tr></thead><tbody>${ol.ipler.map(x => `<tr><td class="adm-nw ck-tablo__ana" data-etiket="IP"><code>${esc(x.ip)}</code>${x.yasakli ? ` <span class="pill bad">Yasaklı</span>` : ""}</td><td data-etiket="Hesap">${x.hesap > 1 ? `<span class="pill warn">${fmtN(x.hesap)} hesap</span>` : fmtN(x.hesap)}</td><td class="adm-m num" data-etiket="Kayıt">${fmtN(x.olay)}</td><td class="adm-m adm-nw" data-etiket="Son görülme">${fmtDT(x.son)}</td><td class="adm-m" data-etiket="Kullanıcılar">${(x.emailler || []).map(esc).join("<br>")}${x.hesap > (x.emailler || []).length ? `<br><span class="adm-sub">+${fmtN(x.hesap - x.emailler.length)} daha</span>` : ""}</td><td class="adm-ta ck-tablo__eylem" data-etiket="İşlem">${x.yasakli ? "" : `<button class="btn btn-g btn-s" type="button" data-ipban="${esc(x.ip)}">Yasakla</button>`}</td></tr>`).join("")}</tbody></table></div>` : `<div class="res-b"><p class="adm-yok">${ADM.oq ? "Sonuç yok." : "Henüz IP kaydı yok. Kullanıcılar uygulamayı kullandıkça burada görünür."}</p></div>`}</section>
  <section class="card"><div class="res-h"><h3>Kim ne yaptı</h3></div>
    ${ADM.olayErr ? "" : !ol ? spin : (ol.olay || []).length ? `<div class="scroll-x adm-kt"><table class="tbl ck-tablo ck-tablo--kart"><thead><tr><th>Zaman</th><th>Kullanıcı</th><th>İşlem</th><th>Ayrıntı</th><th>IP</th></tr></thead><tbody>${ol.olay.map(o => `<tr><td class="adm-m adm-nw ck-tablo__ana" data-etiket="Zaman">${fmtDT(o.zaman)}</td><td class="adm-m" data-etiket="Kullanıcı">${esc(o.email || "—")}</td><td data-etiket="İşlem"><span class="pill ${/^yonetim/.test(o.olay) ? "info" : ""}">${esc(olAd(o.olay))}</span></td><td class="adm-m" data-etiket="Ayrıntı">${esc(o.detay || "—")}</td><td class="adm-m" data-etiket="IP"><code>${esc(o.ip || "—")}</code>${o.ua ? `<br><span class="adm-sub adm-ua">${esc(o.ua)}</span>` : ""}</td></tr>`).join("")}</tbody></table></div><p class="hint adm-not">Son 300 kayıt. Kayıtlar 12 ay saklanır, sonra otomatik silinir.</p>` : `<div class="res-b"><p class="adm-yok">${ADM.oq ? "Sonuç yok." : "Henüz kayıt yok."}</p></div>`}</section>`;
  } else if (ADM.tab === "mail") {
    const ml = ADM.mail, TUR = { d1: "1. gün · hoş geldiniz", d7: "7. gün · yarı yol", d12: "12. gün · 2 gün kaldı", d14: "14. gün · son gün" };
    const turAd = t => TUR[t] || t;
    body = `<section class="card"><div class="res-h"><h3>Deneme hatırlatma e-postaları</h3></div>
    ${ADM.mailErr ? admHata("E-posta kayıtları yüklenemedi", ADM.mailErr, ADM.mailKod, ADM.mailTekrar) : !ml ? spin : `<div class="res-b">
      <p class="adm-p">Her gün 07:05 UTC'de (10:05 TSİ) deneme planındaki kullanıcılara 1., 7., 12. ve 14. günde birer e-posta gider; aynı e-posta ikinci kez gönderilmez. Hatırlatmalardan çıkan: <b>${fmtN(ml.cikan || 0)}</b></p>
      <h4 class="adm-h4 adm-h4-i">Bugünkü adaylar (${fmtN((ml.aday || []).length)})</h4>
      ${(ml.aday || []).length ? `<div class="scroll-x adm-sx adm-kt"><table class="tbl ck-tablo ck-tablo--kart"><thead><tr><th>Kullanıcı</th><th>E-posta</th><th>Deneme günü</th></tr></thead><tbody>${ml.aday.map(a => `<tr><td class="ck-tablo__ana" data-etiket="Kullanıcı">${epW(a.email)}</td><td data-etiket="E-posta">${esc(turAd(a.tur))}</td><td data-etiket="Deneme günü">${esc(a.gun)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="adm-yok">Bugün gönderilecek hatırlatma yok.</p>`}
      <h4 class="adm-h4">Son gönderimler</h4>
      ${(ml.log || []).length ? `<div class="scroll-x adm-sx adm-kt"><table class="tbl ck-tablo ck-tablo--kart"><thead><tr><th>Kullanıcı</th><th>E-posta</th><th>Durum</th><th>Zaman</th></tr></thead><tbody>${ml.log.map(l => `<tr><td class="ck-tablo__ana" data-etiket="Kullanıcı">${l.email ? epW(l.email) : "Silinmiş hesap"}${l.plan ? `<br><span class="adm-sub">${esc(l.plan)}</span>` : ""}</td><td data-etiket="E-posta">${esc(turAd(l.tur))}</td><td data-etiket="Durum"><span class="pill ${l.durum === "gonderildi" ? "ok" : "warn"}">${l.durum === "gonderildi" ? "Gönderildi" : "Bekliyor"}</span></td><td class="adm-m adm-nw" data-etiket="Zaman">${fmtDT(l.gonderim)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="adm-yok">Henüz gönderilmiş hatırlatma yok.</p>`}
    </div>`}</section>`;
  } else if (ADM.tab === "ai") {
    const a = ADM.ai, kur = Number(a?.kur) || 0, gun = ADM.aiGun || 30, tp = a?.toplam || {};
    const tl = v => kur ? INTL_TL.format((Number(v) || 0) * kur) : "—";
    const isAd = k => { const [b, ek] = String(k || "diger").split(":"); return esc((AI_AD[b] || mad(b) || b) + (ek === "sayfa-okuma" ? " · sayfa okuma" : ek ? " · " + ek : "")); };
    const stat = (ad, v, alt = "") => `<div class="card stat"><span>${ad}</span><b>${usd(v)}</b><span class="adm-sub">≈ ${tl(v)}${alt}</span></div>`;
    const tablo = (bas, satirlar) => `<div class="scroll-x adm-sx adm-kt"><table class="tbl ck-tablo ck-tablo--kart"><thead><tr>${bas.map(([t, n]) => `<th${n ? ' class="num"' : ""}>${t}</th>`).join("")}</tr></thead><tbody>${satirlar.join("")}</tbody></table></div>`;
    const tut = v => `<td class="adm-m num adm-nw" data-etiket="Maliyet">${usd(v)}</td><td class="adm-m num adm-nw" data-etiket="≈ TL">${tl(v)}</td>`;
    const ist = v => `<td class="adm-m num" data-etiket="İstek">${fmtN(v || 0)}</td>`;
    const bos = t => `<p class="adm-yok adm-yok-t">${t}</p>`;
    const seg = `<div class="seg" role="group" aria-label="Dönem">${[7, 30, 90].map(g => `<button type="button" id="aig-${g}" data-aigun="${g}" aria-pressed="${gun === g}">${g} gün</button>`).join("")}</div>`;
    const hic = a && !Number(a.tum) && !(a.son || []).length;
    body = `<section class="card adm-kart"><div class="res-h"><h3>AI maliyeti</h3>${seg}</div>
    ${ADM.aiErr ? admHata("AI maliyeti yüklenemedi", ADM.aiErr, ADM.aiKod, ADM.aiTekrar) : !a ? spin : `<div class="res-b">
      <div class="stats">${stat("Bugün", a.bugun)}${stat("Bu ay", a.bu_ay)}${stat(`Son ${fmtN(a.gun || gun)} gün`, tp.usd, ` · ${fmtN(tp.istek || 0)} istek`)}${stat("Tümü", a.tum, a.ilk ? ` · ${fmtD(a.ilk)} itibarıyla` : "")}</div>
      ${hic ? `<p class="adm-yok">Kayıt 15 Aralık 2026'da başladı; AI kullanıldıkça burada görünür.</p>` : ""}
      <p class="hint adm-not">Anthropic liste fiyatlarına göre tahmindir; faturadaki tutar küçük farklarla değişebilir. Cloudflare Workers AI (ses yazıya çevirme, görsel) dahil değildir.</p>
    </div>`}</section>
  ${ADM.aiErr || !a ? "" : `<section class="card pad adm-kart"><h3 class="adm-h3">Dolar kuru</h3><div id="aikm"></div>
    <form id="aikf" data-sk-noform><div class="adm-f">
      <div class="f adm-fe"><label for="aik">1 $ kaç ₺</label><input class="in" id="aik" required inputmode="decimal" maxlength="12" autocomplete="off" value="${esc(String(kur || ""))}"></div>
      <button class="btn btn-p btn-s" type="submit">Kaydet</button></div>
      <p class="hint adm-hint">TL karşılıkları bu kurla hesaplanır.${a.kur_guncelleme ? ` Son güncelleme: ${fmtDT(a.kur_guncelleme)}.` : ""}</p></form></section>
  ${hic ? "" : `<section class="card"><div class="res-h"><h3>Özelliğe göre (son ${fmtN(a.gun || gun)} gün)</h3></div>
    ${(a.is || []).length ? tablo([["Özellik"], ["İstek", 1], ["Giriş token", 1], ["Çıkış token", 1], ["Maliyet", 1], ["≈ TL", 1]], a.is.map(x => `<tr><td class="ck-tablo__ana" data-etiket="Özellik">${isAd(x.kaynak)}</td>${ist(x.istek)}<td class="adm-m num" data-etiket="Giriş token">${fmtN(x.giris || 0)}</td><td class="adm-m num" data-etiket="Çıkış token">${fmtN(x.cikis || 0)}</td>${tut(x.usd)}</tr>`)) : bos("Bu dönemde AI kullanımı yok.")}</section>
  <section class="card"><div class="res-h"><h3>Kullanıcıya göre (son ${fmtN(a.gun || gun)} gün)</h3></div>
    ${(a.kisi || []).length ? tablo([["Kullanıcı"], ["İstek", 1], ["Maliyet", 1], ["≈ TL", 1]], a.kisi.map(x => `<tr><td class="ck-tablo__ana" data-etiket="Kullanıcı">${x.email ? epW(x.email) : "Sistem / herkese açık"}</td>${ist(x.istek)}${tut(x.usd)}</tr>`)) + `<p class="hint adm-not">En çok harcayan 50 kullanıcı. Rakip takibi e-postalarında kullanıcı, raporun gittiği adrestir.</p>` : bos("Bu dönemde AI kullanımı yok.")}</section>
  <section class="card"><div class="res-h"><h3>Modele göre (son ${fmtN(a.gun || gun)} gün)</h3></div>
    ${(a.model || []).length ? tablo([["Model"], ["İstek", 1], ["Maliyet", 1], ["≈ TL", 1]], a.model.map(x => `<tr><td class="ck-tablo__ana" data-etiket="Model"><code>${esc(x.model || "—")}</code></td>${ist(x.istek)}${tut(x.usd)}</tr>`)) : bos("Bu dönemde AI kullanımı yok.")}</section>
  <section class="card"><div class="res-h"><h3>Günlük (son ${fmtN(a.gun || gun)} gün)</h3></div>
    ${(a.gunluk || []).length ? tablo([["Gün"], ["İstek", 1], ["Maliyet", 1], ["≈ TL", 1]], a.gunluk.slice().reverse().map(x => `<tr><td class="ck-tablo__ana adm-nw" data-etiket="Gün">${fmtD(x.gun)}</td>${ist(x.istek)}${tut(x.usd)}</tr>`)) : bos("Bu dönemde AI kullanımı yok.")}</section>
  <section class="card"><div class="res-h"><h3>Son çağrılar</h3></div>
    ${(a.son || []).length ? tablo([["Zaman"], ["Özellik"], ["Kullanıcı"], ["Model"], ["Giriş / çıkış token", 1], ["Arama", 1], ["Maliyet", 1]], a.son.map(x => `<tr><td class="adm-m adm-nw ck-tablo__ana" data-etiket="Zaman">${fmtDT(x.zaman)}</td><td data-etiket="Özellik">${isAd(x.kaynak)}</td><td class="adm-m" data-etiket="Kullanıcı">${x.email ? epW(x.email) : "—"}</td><td class="adm-m" data-etiket="Model"><code>${esc(x.model || "—")}</code></td><td class="adm-m num adm-nw" data-etiket="Giriş / çıkış token">${fmtN(x.giris || 0)} / ${fmtN(x.cikis || 0)}</td><td class="adm-m num" data-etiket="Arama">${fmtN(x.arama || 0)}</td><td class="adm-m num adm-nw" data-etiket="Maliyet">${usd(x.usd)}</td></tr>`)) + `<p class="hint adm-not">Son 100 çağrı.</p>` : bos("Henüz çağrı yok.")}</section>`}`}`;
  } else if (ADM.tab === "ilt") {
    const q = admLow(ADM.iq);
    const vis = (ilt || []).filter(m => (!ADM.yeni || !m.okundu) && (!q || araLow(m, [m.ad, m.email, m.konu, m.telefon, m.mesaj, m.sayfa]).includes(q)));
    const iltBos = "Henüz form gönderen yok. salescorner.co/iletisim ve /en/contact formundan gelen yeni mesajlar burada görünür.";
    if (!ADM.iltErr && ilt) GORUNEN = { n: vis.length, ad: "mesaj", bos: !ilt.length ? iltBos : q ? `“${ADM.iq}” ile eşleşen kayıt yok.` : "Okunmamış mesaj yok." };
    const mesaj = m => onbellek(m, [m.okundu], () => {
      const tel = String(m.telefon || "").replace(/[^\d+]/g, "");
      const uzun = String(m.mesaj || "").length > 260;
      return `<article class="adm-msg${m.okundu ? "" : " yeni"}"><div class="adm-mh"><div><b>${esc(m.ad || "İsimsiz")}</b>${m.okundu ? "" : ` <span class="pill info">Yeni</span>`}<div class="adm-sub">${fmtDT(m.olusturma)} · ${esc(m.sayfa || "—")}${m.dil === "en" ? " · EN" : ""}</div></div>
        <button class="btn btn-g btn-s" type="button" data-okundu="${esc(m.id)}" data-v="${m.okundu ? "0" : "1"}">${m.okundu ? "Okunmadı yap" : `${ic("check", 16)}Okundu`}</button></div>
        <div class="adm-mc">${m.email ? `<a href="mailto:${esc(m.email)}">${epW(m.email)}</a>` : ""}${tel ? `<a href="tel:${esc(tel)}">${esc(m.telefon)}</a>` : m.telefon ? `<span>${esc(m.telefon)}</span>` : ""}${m.konu ? `<span class="pill">${esc(m.konu)}</span>` : ""}</div>
        ${m.mesaj ? (uzun ? `<details class="adm-mt"><summary>${esc(String(m.mesaj).slice(0, 220))}… <u>devamı</u></summary><p>${esc(m.mesaj)}</p></details>` : `<p class="adm-mt">${esc(m.mesaj)}</p>`) : ""}</article>`;
    });
    if (!ADM.iltErr && ilt && ilt.length && vis.length > PARCA) parca = { sec: "#adm-pan .adm-ilt", liste: vis.slice(PARCA), uret: mesaj };
    body = `<section class="card">
    ${ADM.iltErr ? admHata("Mesajlar yüklenemedi", ADM.iltErr, ADM.iltKod, ADM.iltTekrar) : !ilt ? spin : !ilt.length ? `<div class="res-b"><p class="adm-yok">${iltBos}</p></div>` : `<div class="adm-ilt">${vis.slice(0, PARCA).map(mesaj).join("") || `<p class="adm-yok adm-yok-p">${q ? bosAra(ADM.iq, "iq") : "Okunmamış mesaj yok."}</p>`}</div>`}
    <p class="hint adm-not">Bu liste yönetim paneli kurulduktan sonra gelen mesajları gösterir; önceki form gönderimleri ayrı form kayıt sisteminde duruyor.</p></section>`;
  } else {
    const q = kq, vis = kulVis;
    const dk = Math.floor(now / 6e4);
    const satir = r => onbellek(r, [ADM.kapat === r.email, planlar, dk], () => {
      const [dt, dc] = admDurum(r, now);
      const adSir = [r.ad, r.sirket].filter(Boolean).join(" · ");
      const ust = r.ad || r.sirket || "", sirSatir = r.ad && r.sirket ? r.sirket : "";
      // Tur 27: hücre iki satır — ad; "şirket · e-posta" tek satır, sığmayan kısım … ile kesilir, tam metin title'da (satır ≤56 px, yoğunda ≤48 px)
      const alt = ust ? [sirSatir, r.email].filter(Boolean).join(" · ") : "Ad / şirket girilmemiş";
      const ku = Object.entries(r.kullanim || {});
      const top = ku.reduce((a, [, v]) => a + (Number(v) || 0), 0);
      const kuUzun = ku.map(([k, v]) => `${mad(k) || k}\u00a0${v}`).join(", "); // T15 P3: dar ekranda satır "· Mesaj…" diye ayraçla başlamaz; ad ile sayı ayrılmaz
      const menu = `<details class="menu rmenu"><summary aria-label="${esc(r.ad || r.email)} için işlemler" data-rm="${esc(r.email)}" data-ipucu="İşlemler">${ic("dots", 20)}</summary><div class="menu-p"><div class="menu-u">${adSir ? `<b>${esc(adSir)}</b><span>${epW(r.email)}</span>` : `<b>${epW(r.email)}</b>`}<span>${[r.plan ? `${esc(planAd(r))}${r.bitis ? `, bitiş ${fmtD(r.bitis)}` : ""}` : "", r.kayit ? `Kayıt ${fmtD(r.kayit)}` : "", r.son_ip ? `IP ${esc(r.son_ip)}` : ""].filter(Boolean).join(" · ")}</span><span>${esc([r.son_giris ? `Son giriş ${fmtDT(r.son_giris)}` : "", `${mad("takip")}: ${r.takip_adet ?? 0}`].filter(Boolean).join(" · "))}</span>${kuUzun ? `<span>Bu ay: ${esc(kuUzun)}</span>` : ""}${r.kapali && r.kapali_neden ? `<span>Kapatma nedeni: ${esc(r.kapali_neden)}</span>` : ""}</div><div class="menu-sep"></div>
        <button class="mi2" type="button" data-edit="${esc(r.email)}" data-plan="${esc(r.plan || "deneme")}">${ic("card", 16)}Planı düzenle</button>${r.onayli ? "" : `<button class="mi2" type="button" data-rmail="dogrula" data-em="${esc(r.email)}">${ic("mail", 16)}Doğrulama e-postası</button>`}<button class="mi2" type="button" data-rmail="sifre" data-em="${esc(r.email)}">${ic("lock", 16)}Şifre yenileme e-postası</button>${r.admin ? "" : `<div class="menu-sep"></div>${r.kapali ? `<button class="mi2" type="button" data-kac="${esc(r.email)}">${ic("user", 16)}Hesabı aç</button>` : `<button class="mi2 adm-tehlike" type="button" data-kapat="${esc(r.email)}">${ic("x", 16)}Hesabı kapat</button>`}`}</div></details>`;
      // Tur 27: tek satırda … ile kesilebilen hücrelerin tam metni title'da
      return `<tr${ADM.kapat === r.email ? ' class="adm-on"' : ""}><td class="adm-cu"><div class="adm-u"><span class="adm-n" title="${esc(ust || r.email)}">${epW(ust || r.email)}</span>${r.admin ? `<span class="pill">Admin</span>` : ""}<span class="adm-e" title="${esc(alt)}">${ust ? (sirSatir ? `${esc(sirSatir)} · ` : "") + epW(r.email) : esc(alt)}</span></div></td>
    <td data-l="Durum"><span class="pill ${dc}" title="${esc(dt)}">${esc(dt)}</span></td>
    <td data-l="Plan">${r.plan ? `<span class="chip" title="${esc(planAd(r))}">${esc(planAd(r))}</span>` : "—"}</td>
    <td class="adm-ck" data-l="Kayıt" title="${esc(fmtDk(r.kayit))}">${fmtDk(r.kayit)}</td>
    <td data-l="Bitiş">${!r.plan ? "—" : aktif(r) ? `<span title="${esc(daysLeft(r.bitis))} gün kaldı">${daysLeft(r.bitis)} gün kaldı</span>` : `<span title="${esc(fmtDk(r.bitis))}">${fmtDk(r.bitis)}</span>`}</td>
    <td class="num adm-cn adm-ky" data-l="Bu ay">${ku.length ? `<span class="adm-kt0">${fmtN(top)}</span><details class="adm-kdd"><summary>${fmtN(top)}<span class="sr">, araç dökümü</span>${ic("chev", 16)}</summary><span class="adm-kd">${esc(kuUzun)}</span></details>` : "—"}</td>
    <td class="num adm-ct" data-l="${esc(mad("takip"))}">${esc(r.takip_adet ?? 0)}</td>
    <td class="adm-cs" data-l="Son giriş" title="${esc(fmtDT(r.son_giris))}">${fmtDT(r.son_giris)}</td>
    <td class="adm-cm">${menu}</td></tr>`;
    });
    if (!ADM.err && rows) GORUNEN = { n: vis.length, ad: "kullanıcı", bos: q ? `“${ADM.q}” ile eşleşen kayıt yok.` : "Henüz kayıtlı kullanıcı yok." };
    if (!ADM.err && rows && vis.length > PARCA) parca = { sec: "#adm-pan .adm-tbl tbody", liste: vis.slice(PARCA), uret: satir };
    // T14 P2: birincil iş (Plan ata) ilk ekranda. T29 B13: formlar başlıktaki "Plan ata" düğmesiyle açılan iletişim kutusunda (islemDiyalog);
    // tablo ilk ekranda ≥10 satır gösterir; satır menüsündeki "Planı düzenle" kutuyu açıp formu doldurur. Durum ADM.form'da (bellekte).
    body = `<section class="card adm-kul">${ADM.err ? admHata("Kullanıcılar yüklenemedi", ADM.err, ADM.errKod, ADM.errTekrar) : !rows ? spin : `<div class="adm-tw"><table class="tbl adm-tbl"><thead><tr><th class="adm-cu" scope="col">Kullanıcı</th><th class="adm-cd" scope="col">Durum</th><th class="adm-cp" scope="col">Plan</th><th class="adm-ck" scope="col">Kayıt</th><th class="adm-cb" scope="col">Bitiş</th><th class="adm-cn num" scope="col">Bu ay</th><th class="adm-ct num" scope="col">${esc(mad("takip"))}</th><th class="adm-cs" scope="col">Son giriş</th><th class="adm-cm" scope="col"><span class="sr">İşlemler</span></th></tr></thead><tbody>
  ${vis.slice(0, PARCA).map(satir).join("") || `<tr><td colspan="9" class="adm-yok">${q ? bosAra(ADM.q, "aq") : "Henüz kayıtlı kullanıcı yok."}</td></tr>`}
  </tbody></table></div>`}</section>`;
  }
  const kpiYok = ADM.err ? "—" : "…"; // liste yüklenemediyse sayaçlar "yükleniyor" gibi görünmesin
  // Panel kapalıyken başlıktaki düğme sayfanın tek birincil eylemi; açıkken nötr olur, birincil formdaki "Ata"ya geçer
  // T19 P2: liste yüklenemediyse (ADM.err) "Plan ata" çizilmez; ekrandaki tek eylem hata kutusundaki "Tekrar dene"
  // Tur 35 A11: hata durumunda "Plan ata" görünmez yer tutucu olarak kalır (ekrandaki tek eylem yine "Tekrar dene"; başlık yüksekliği/genişliği değişmez)
  const formBtn = ADM.tab === "kul" && ADM.err ? `<div class="ph-a" data-yer-tut aria-hidden="true"><button class="btn btn-p btn-s" type="button" tabindex="-1" disabled>${ic("card", 16)}Plan ata${ic("chev", 16)}</button></div>`
    : ADM.tab === "kul" ? `<div class="ph-a"><button class="btn btn-p btn-s" type="button" id="aform" aria-haspopup="dialog" aria-expanded="${ADM.form}"${ADM.form ? ' aria-controls="adm-islem"' : ""}>${ic("card", 16)}Plan ata${ic("chev", 16)}</button></div>` : "";
  // T28 P1: sekme değişiminde kabuk, istatistikler ve sekme şeridi yerinde kalır; yalnız araç çubuğu, başlık eylemi ve panel değişir.
  // Aynı veri ve süzgeçle daha önce çizilmiş sekmenin düğümleri (bağlı olayları ile) yeniden kullanılır.
  const imza = admImza();
  const ayniImza = a => a && a.length === imza.length && a.every((x, i) => x === imza[i]);
  // Tur 32 A6: "Okunmamış mesaj" yönetimin ana KPI'sı (ilk kart, 32/40 .ck-kpi--ana). Kullanıcı listesi yüklenemediyse bütün sayaçlar "—" (tek durum)
  const istat = [ADM.err || ADM.iltErr ? "—" : ilt ? fmtN(yeniSay) : "…", rows ? fmtN(rows.length) : kpiYok, rows ? say(r => aktif(r) && r.plan === "deneme") : kpiYok, rows ? say(r => aktif(r) && r.plan !== "deneme") : kpiYok,
    rows ? say(r => r.plan && !aktif(r)) : kpiYok, rows ? say(r => r.kayit && now - new Date(r.kayit) < 7 * 864e5) : kpiYok];
  const pan0 = (kismi || yerinde) && C.route === "admin" ? document.getElementById("adm-pan") : null, bar0 = pan0 && $app.querySelector(".adm-bar"), ph0 = pan0 && $app.querySelector(".ph");
  const stat0 = yerinde && pan0 ? $app.querySelectorAll(".adm-stats .stat b") : [];
  if (kismi && pan0 && bar0 && ph0 && CIZILI.tab && CIZILI.tab !== ADM.tab) {
    const phA0 = ph0.querySelector(":scope > .ph-a");
    // T30: parçaları bitmemiş sekme önbelleğe alınmaz (dönüşte yeniden çizilir)
    if (eksikti) SEKME_DOM.delete(CIZILI.tab); else SEKME_DOM.set(CIZILI.tab, { imza: CIZILI.imza, pan: [...pan0.childNodes], bar: [...bar0.childNodes], phA: phA0 });
    const hazir = SEKME_DOM.get(ADM.tab);
    if (hazir && ayniImza(hazir.imza)) {
      parca = null;
      bar0.replaceChildren(...hazir.bar); pan0.replaceChildren(...hazir.pan);
      phA0?.remove(); if (hazir.phA) ph0.append(hazir.phA);
    } else {
      htmlEkle(bar0, "icerik", barIc); htmlEkle(pan0, "icerik", body);
      phA0?.remove(); if (formBtn) htmlEkle(ph0, "beforeend", formBtn);
    }
    SEKME_DOM.delete(ADM.tab);
    pan0.setAttribute("aria-labelledby", `atab-${ADM.tab}`); pan0.removeAttribute("aria-busy");
  } else if (yerinde && pan0 && bar0 && ph0 && stat0.length === istat.length && CIZILI.tab === ADM.tab) {
    SEKME_DOM.clear();
    istat.forEach((v, i) => { const t = String(v); if (stat0[i].textContent !== t) stat0[i].textContent = t; });
    stat0[0].parentElement.classList.toggle("adm-kpi-yok", /^[—…]$/.test(istat[0])); // Tur 34 A13: veri yokken ana KPI tiresi öteki tirelerle aynı boyda
    let serit = false;
    [["kul", "Kullanıcılar", ekKul], ["ilt", "İletişim formları", ekIlt]].forEach(([k, ad, ek]) => { const b = document.getElementById(`atab-${k}`); if (b && b.innerHTML !== ad + ek) { htmlEkle(b, "icerik", ad + ek); serit = true; } });
    // T31 A3: etiket değişince şerit ölçümü çizimin ortasında değil, boyamadan sonra (zorunlu yerleşim yok)
    if (serit) requestAnimationFrame(() => setTimeout(() => { const ts = $app.querySelector(".adm-tabs"); if (ts) seritGoster(ts, ts.querySelector('[aria-selected="true"]')); }, 0));
    // Araç çubuğu: odak ve yazılan metin korunur — denetimler yerinde eşitlenir; yapı sekmeye uymuyorsa yeniden çizilir
    const g = id => bar0.querySelector("#" + id), aq = g("aq"), acsv = g("acsv"), iq = g("iq"), iy = g("iy"), ayen = g("ayen");
    if (!(ADM.tab === "kul" ? aq && acsv : ADM.tab === "ilt" ? iq && iy : !bar0.querySelector("input"))) htmlEkle(bar0, "icerik", barIc);
    else {
      if (aq) { aq.disabled = !!ADM.err; if (aq.value !== ADM.q) aq.value = ADM.q; }
      if (acsv) acsv.disabled = !kulVis.length;
      if (iq && iq.value !== ADM.iq) iq.value = ADM.iq;
      if (iy) iy.checked = !!ADM.yeni;
      const yer = bar0.querySelector(":scope > [data-yer-tut]");
      if (sekmeHata) { ayen?.remove(); if (!yer) htmlEkle(bar0, "beforeend", ayenYer); } else { yer?.remove(); if (!ayen) htmlEkle(bar0, "beforeend", ayenH); }
    }
    const phA0 = ph0.querySelector(":scope > .ph-a");
    if (!formBtn) phA0?.remove(); else if (!phA0 || phA0.hasAttribute("data-yer-tut") !== !!ADM.err) { phA0?.remove(); htmlEkle(ph0, "beforeend", formBtn); }
    const ae = document.activeElement, odak = ae && pan0.contains(ae) ? cizimOdakSec(ae) : "";
    htmlEkle(pan0, "icerik", body);
    if (odak && (!document.activeElement || document.activeElement === document.body)) pan0.querySelector(odak)?.focus({ preventScroll: true });
    pan0.setAttribute("aria-labelledby", `atab-${ADM.tab}`); pan0.removeAttribute("aria-busy");
  } else {
  SEKME_DOM.clear();
  const eskiTl = document.querySelector(".adm-tabs"); // T15 P3: sekme şeridi yeniden çizimde aynı düğümler kalır
  const eskiOdak = eskiTl && eskiTl.contains(document.activeElement) ? document.activeElement.id : "";
  shell(`${ph("Yönetim", "Kayıtlı kullanıcılar, planları, kullanım ve iletişim formları.", formBtn)}
  <div class="stats adm-stats">
    <div class="card stat ck-kpi ck-kpi--ana adm-ana${/^[—…]$/.test(istat[0]) ? " adm-kpi-yok" : ""}"><span>Okunmamış mesaj</span><b class="ck-kpi__deger">${istat[0]}</b></div>
    <div class="card stat"><span>Toplam kullanıcı</span><b>${istat[1]}</b></div>
    <div class="card stat"><span>Denemede</span><b>${istat[2]}</b></div>
    <div class="card stat"><span>Ücretli plan</span><b>${istat[3]}</b></div>
    <div class="card stat"><span>Süresi dolan</span><b>${istat[4]}</b></div>
    <div class="card stat"><span>Son 7 gün kayıt</span><b>${istat[5]}</b></div>
  </div>
  ${tabs}<div role="tabpanel" id="adm-pan" aria-labelledby="atab-${ADM.tab}">${body}</div>`);
  { // Ok tuşuyla gezinen odak ve ekran okuyucu konumu sekme değişince kaybolmasın
    const yeniTl = document.querySelector(".adm-tabs"), y = yeniTl ? [...yeniTl.children] : [], o = eskiTl ? [...eskiTl.children] : [];
    if (yeniTl && eskiTl && eskiTl !== yeniTl && y.length === o.length && y.every((x, i) => x.id === o[i].id)) {
      o.forEach((x, i) => { x.setAttribute("aria-selected", y[i].getAttribute("aria-selected")); x.replaceChildren(...y[i].childNodes); });
      yeniTl.replaceWith(eskiTl);
      if (eskiOdak && (!document.activeElement || document.activeElement === document.body)) document.getElementById(eskiOdak)?.focus({ preventScroll: true });
    }
  }
  }
  CIZILI = { tab: ADM.tab, imza };
  if (sekmeHata) hataOdak("#adm-pan", ".hk-t"); // Tur 32 A2: rota değişiminden sonra yükleme hatası → odak hata başlığında (ilk açılışta ve Tekrar dene sonrası dokunulmaz)
  document.querySelectorAll("[data-atab]").forEach(b => (b.onclick = () => sekmeSec(b)));
  sekmeKlavye($app);
  // Tur 39 P2-c: şerit düğümü aynıysa gözlemci korunur (her çizimde disconnect/observe + ilk geri çağrıdaki yerleşim okuması yok);
  // etiket değişimi yerinde yolda, sekme değişimi sekmeSec'te zaten seritGoster'ı çağırır
  { const ts = document.querySelector(".adm-tabs");
    if (!(ts && C.ADM_RO && RO_HEDEF === ts)) { if (C.ADM_RO) C.ADM_RO.disconnect(); C.ADM_RO = null; RO_HEDEF = ts;
    if (ts && window.ResizeObserver) { let rf = 0; C.ADM_RO = new ResizeObserver(() => { if (rf) return; rf = requestAnimationFrame(() => { rf = 0; seritGoster(ts, ts.querySelector('[aria-selected="true"]')); }); }); /* Tur 35 4b: kare başına tek ölçüm */ C.ADM_RO.observe(ts); }
    else if (ts) seritGoster(ts, ts.querySelector('[aria-selected="true"]')); } }
  { // T29 B14: kısalan ad/e-posta (…) klavyeyle ve dokunarak tam okunur: ad ya da e-postası gerçekten kesilen kullanıcı hücresi
    // (.adm-u, satır başına tek durak) odaklanabilir (tabindex=0); odakta (Tab ya da dokunma) iki satır da kaydırılıp tam metin
    // yerinde görünür (app.css). Tek hedef: ad ile e-postanın dokunma alanları üst üste binmez. Genişlik değişince yeniden ölçülür.
    const tw = document.querySelector(".adm-kul .adm-tw"); if (C.ADM_KRO) C.ADM_KRO.disconnect(); C.ADM_KRO = null;
    // T30 (uzun görev): ölçüm boşta zamanlanır (etkileşim karesine düşmez); önce bütün okumalar, sonra yalnız değişen öznitelikler yazılır
    const kesik = () => {
      if (!tw.isConnected) return;
      // Tur 30 B12: Plan sütunundaki kesilen plan rozeti de aynı kalıpla odaklanır (Tab/dokunma) ve tam adı yerinde sarar (title yalnız fareye yetiyordu)
      // Tur 32 A4: Durum rozeti de; kesilen rozet (chip/pill) düğme gibi davranır — dokunma/Enter/Boşluk tam metni açar (.acik + aria-expanded)
      const us = [...tw.querySelectorAll(".adm-u, td[data-l=Plan]>.chip, td[data-l=Durum]>.pill")], ak = document.activeElement;
      const tek = u => u.classList.contains("chip") || u.classList.contains("pill");
      const olc = us.map(u => (u === ak || u.classList.contains("acik") ? null : (tek(u) ? [u] : [...u.querySelectorAll(".adm-n, .adm-e")]).some(el => el.scrollWidth > el.clientWidth + 1)));
      us.forEach((u, i) => {
        if (olc[i] === null) return;
        if (olc[i]) { if (u.getAttribute("tabindex") !== "0") u.tabIndex = 0; if (tek(u) && !u.hasAttribute("aria-expanded")) { u.setAttribute("role", "button"); u.setAttribute("aria-expanded", "false"); } }
        else if (u.hasAttribute("tabindex")) { u.removeAttribute("tabindex"); if (tek(u)) { u.removeAttribute("role"); u.removeAttribute("aria-expanded"); } }
      });
    };
    if (tw) { // özellik ataması: pageAdmin("yerinde") tekrarında dinleyici çoğalmaz
      const ac = r => { const v = !r.classList.contains("acik"); r.classList.toggle("acik", v); r.setAttribute("aria-expanded", String(v)); };
      const rozet = t => t.closest && t.closest(".chip[aria-expanded], .pill[aria-expanded]");
      tw.onclick = e => { const r = rozet(e.target); if (r) ac(r); };
      tw.onkeydown = e => { if (e.key !== "Enter" && e.key !== " ") return; const r = rozet(e.target); if (r && r === e.target) { e.preventDefault(); ac(r); } };
    }
    const planla = () => { bostaIptal(KESIK_ID); KESIK_ID = bosta(kesik); };
    if (tw && window.ResizeObserver) { C.ADM_KRO = new ResizeObserver(planla); C.ADM_KRO.observe(tw); } else if (tw) planla(); }
  const admYenile = async btn => { busy(btn, true, "Yenileniyor…"); ADM.rows = null; ADM.ilt = null; ADM.mail = null; ADM.mailErr = ""; ADM.olay = null; ADM.olayErr = ""; ADM.ai = null; ADM.aiErr = ""; await Promise.all([loadAdm(), loadIlt(), ADM.tab === "mail" ? loadMail() : null, ADM.tab === "ip" ? loadOlay() : null, ADM.tab === "ai" ? loadAi() : null]); if (C.route === "admin") pageAdmin(); };
  const ayen = document.getElementById("ayen");
  if (ayen) ayen.onclick = e => admYenile(e.currentTarget);
  document.querySelectorAll("[data-adm-yenile]").forEach(b => { b.onclick = () => admYenile(b); });
  document.querySelectorAll("[data-ara-temizle]").forEach(b => { b.onclick = () => { const id = b.dataset.araTemizle; if (id === "iq") ADM.iq = ""; else ADM.q = ""; pageAdmin("yerinde"); document.getElementById(id)?.focus(); sayDuyur(); }; });
  // Arama her tuşta bütün listeyi yeniden çizmesin: yazma 120 ms durunca bir kez süzülür; imleç yeri korunur.
  // Tur 29 (INP): tuş işleyicisi yalnız aria-busy yazar (ilk tuşta anında geri bildirim); süzme ve çizim zamanlayıcıda.
  const keepFocus = (id, set) => { const el = document.getElementById(id); if (!el) return; el.oninput = () => { const pb = document.getElementById("adm-pan"); if (pb && pb.getAttribute("aria-busy") !== "true") pb.setAttribute("aria-busy", "true"); /* Tur 35 4f: yalnız değişince yaz */ clearTimeout(ARA_T); ARA_T = setTimeout(() => { const g = document.getElementById(id); if (!g) return; set(g.value); const pos = g.selectionStart; pageAdmin("yerinde"); const n = document.getElementById(id); if (n && document.activeElement !== n) { n.focus(); n.setSelectionRange(pos, pos); } sayDuyur(); }, 120); }; };
  let panTik = {};
  if (ADM.tab === "ip") {
    const BAN_HATA = { ip_gecersiz: "Geçerli bir IP adresi ya da aralık girin (ör. 203.0.113.7 veya 203.0.113.0/24).", aralik_genis: "Aralık çok geniş. IPv4'te en geniş /16, IPv6'da /32 yasaklanabilir.", sunucu_ip: "Bu adres sunucu altyapısına ait, yasaklanamaz.", kendi_ip: "Kendi IP adresinizi yasaklayamazsınız." };
    const banYap = async (ip, ban, neden, btn) => {
      busy(btn, true, "…");
      try {
        const r = await rpc("app_admin_ip_ban", { p_ip: ip, p_ban: ban, p_neden: neden || null });
        if (r && r.ok === false) { busy(btn, false); return { ok: false, t: BAN_HATA[r.neden] || "İşlem yapılamadı.", k: BAN_HATA[r.neden] ? "" : String(r.neden || "") }; } // Tur 31 A6: bilinmeyen neden → "Kod:" satırında
        ADM.olay = null; await loadOlay();
        return { ok: true, t: ban ? `${ip} yasaklandı ✓` : `${ip} yasağı kaldırıldı ✓` };
      } catch (err) { busy(btn, false); return { ok: false, t: trErr(err), k: hkod(err), e: err }; }
    };
    const ibf = document.getElementById("ibf");
    ibf.onsubmit = async e => {
      e.preventDefault();
      const ip = ibf.ibi.value.trim(); if (!ip) return;
      const r = await banYap(ip, true, ibf.ibn.value.trim(), ibf.querySelector("[type=submit]"));
      if (!r.ok) return setMsg("ibm", "err", esc(r.t) + kodSatir(r.k));
      toast(r.t); if (C.route === "admin") pageAdmin();
    };
    document.querySelectorAll("[data-ipban]").forEach(b => (b.onclick = () => { ibf.ibi.value = b.dataset.ipban; ibf.ibn.focus(); ibf.scrollIntoView({ behavior: "smooth", block: "center" }); }));
    document.querySelectorAll("[data-ipac]").forEach(b => (b.onclick = async () => {
      const r = await banYap(b.dataset.ipac, false, null, b);
      if (r.ok) toast(r.t); else hataBildir(r.e || r.t, { metin: r.t, kod: r.k }); if (r.ok && C.route === "admin") pageAdmin();
    }));
    const oqf = document.getElementById("oqf");
    oqf.onsubmit = async e => { e.preventDefault(); ADM.oq = oqf.oq.value.trim().slice(0, 100); ADM.olay = null; ADM.olayErr = ""; pageAdmin(); };
  } else if (ADM.tab === "ilt") {
    keepFocus("iq", v => (ADM.iq = v));
    // Tur 37 PerfJS P2: "Yalnız okunmamış" kutusu önce boyanır (sekmeSec kalıbı); liste rAF + yield içinde yerinde çizilir (seçim karesinde ayrıştırma/yerleşim yok)
    const iy = document.getElementById("iy"); if (iy) iy.onchange = () => {
      ADM.yeni = iy.checked; document.getElementById("adm-pan")?.setAttribute("aria-busy", "true");
      const tk = SEKME_T; requestAnimationFrame(() => setTimeout(() => { if (tk === SEKME_T && C.route === "admin") { if (!yeniSuz()) pageAdmin("yerinde"); sayDuyur(); } }, 0));
    };
    const okunduYap = async b => {
      const id = Number(b.dataset.okundu), v = b.dataset.v === "1";
      const m = (ADM.ilt || []).find(x => Number(x.id) === id); if (!m) return;
      busy(b, true, "…");
      try { await rpc("app_admin_iletisim_okundu", { p_id: id, p_okundu: v }); m.okundu = v; toast(v ? "Okundu olarak işaretlendi" : "Okunmadı olarak işaretlendi"); }
      catch (err) { hataBildir(err, { tekrar: () => document.querySelector(`[data-okundu="${id}"]`)?.click() }); }
      if (C.route === "admin") pageAdmin();
    };
    panTik = { "[data-okundu]": okunduYap };
  } else if (ADM.tab === "ai") {
    const aikf = document.getElementById("aikf");
    if (aikf) aikf.onsubmit = async e => {
      e.preventDefault();
      const btn = aikf.querySelector("[type=submit]"), v = Number(aikf.aik.value.trim().replace(",", "."));
      if (!(v >= 1 && v <= 10000)) return setMsg("aikm", "err", "Geçerli bir kur girin (ör. 51,23).");
      busy(btn, true, "…");
      try {
        await rpc("app_admin_ai_kur", { p_kur: v });
        toast("Kur güncellendi ✓");
        ADM.ai = null; await loadAi(); if (C.route === "admin") pageAdmin("yerinde");
      } catch (err) { busy(btn, false); setMsg("aikm", "err", esc(trErr(err)) + kodSatir(hkod(err))); }
    };
    panTik = { "[data-aigun]": b => { const g = Number(b.dataset.aigun); if (g === ADM.aiGun) return; ADM.aiGun = g; ADM.ai = null; ADM.aiErr = ""; pageAdmin("yerinde"); } };
  } else if (ADM.tab === "kul") {
    keepFocus("aq", v => (ADM.q = v));
    const csv = document.getElementById("acsv"); if (csv) csv.onclick = () => { const q = admLow(ADM.q); islemle("admCsv", (ADM.rows || []).filter(r => !q || kulAra(r, Date.now()).includes(q)), planlar); };
    const rmailYap = async b => {
      busy(b, true, "Gönderiliyor…");
      const r = await islemle("admMailGonder", b.dataset.rmail, b.dataset.em);
      busy(b, false); if (!r) return; if (r.ok) toast(r.t); else hataBildir(r.e || r.t, { metin: r.t });
    };
    // T29 B13: "Plan ata" iletişim kutusu açar (yerel <dialog>, islemDiyalog); kapanınca odak düğmeye döner
    const aform = document.getElementById("aform");
    if (aform) { aform.onclick = () => islemle("islemDiyalog", planlar); } // Tur 37 PerfJS P3: diyalog modülü niyette yüklenir (aşağıda islemNiyet)
    const editYap = x => {
      const det = x.closest("details.menu"); if (det) det.open = false;
      islemle("islemDiyalog", planlar, `summary[data-rm="${CSS.escape(x.dataset.edit)}"]`, { e: x.dataset.edit, p: x.dataset.plan });
    };
    const KAP_HATA = { kullanici_yok: "Kullanıcı bulunamadı.", admin_kapatilamaz: "Yönetici hesabı kapatılamaz." };
    const kapatYap = async (email, kapat, neden, btn) => {
      busy(btn, true, "…");
      try {
        const r = await rpc("app_admin_hesap_kapat", { p_email: email, p_kapat: kapat, p_neden: neden || null });
        if (r && r.ok === false) { busy(btn, false); toast(KAP_HATA[r.neden] || "İşlem yapılamadı. Biraz sonra tekrar deneyin.", "err"); return false; }
        ADM.kapat = ""; ADM.olay = null;
        toast(kapat ? `${email} hesabı kapatıldı ✓` : `${email} hesabı yeniden açıldı ✓`);
        ADM.rows = null; await loadAdm();
      } catch (err) { busy(btn, false); hataBildir(err, { tekrar: () => kapatYap(email, kapat, neden, btn?.isConnected ? btn : null) }); return false; }
      if (C.route === "admin") pageAdmin();
      return true;
    };
    panTik = { "[data-rmail]": rmailYap, "[data-edit]": editYap, "[data-kapat]": b => islemle("kapatDiyalog", b.dataset.kapat, b, kapatYap), "[data-kac]": b => kapatYap(b.dataset.kac, false, null, b) };
  }
  { const pan = document.getElementById("adm-pan"), sec = Object.keys(panTik).join(",");
    if (pan) pan.onclick = !sec ? null : e => { const b = e.target.closest?.(sec); if (!b || !pan.contains(b)) return; const k = Object.keys(panTik).find(s => b.matches(s)); if (k) panTik[k](b); }; }
  if (parca) parcaCiz(ptk, parca);
  const mailYukle = ADM.tab === "mail" && !ADM.mail && !ADM.mailErr && !ADM.mailYuk;
  const olayYukle = ADM.tab === "ip" && !ADM.olay && !ADM.olayErr && !ADM.olayYuk;
  const aiYukle = ADM.tab === "ai" && !ADM.ai && !ADM.aiErr && !ADM.aiYuk;
  if ((!rows && !ADM.err) || (!ilt && !ADM.iltErr) || mailYukle || olayYukle || aiYukle) {
    await Promise.all([!rows && !ADM.err ? loadAdm() : null, !ilt && !ADM.iltErr ? loadIlt() : null, rows ? null : (erkenAl("app_planlar") || loadPlanlar()), mailYukle ? loadMail() : null, olayYukle ? loadOlay() : null, aiYukle ? loadAi() : null]);
    if (C.route === "admin") pageAdmin("yerinde");
  } else if (!yerinde && !kismi) arkaTazele();
}
// Tur 37 PerfJS P5: rota yeniden açılışı — bellekteki liste (yalnız modül belleği; storage yok) hemen çizilir; 60 sn'den eskiyse iki liste
// arka planda paralel tazelenir. Yalnız başarıda değiştirilir (hata eski listeyi silmez); kullanıcı yazdıysa, menü/diyalog açıksa ya da odak
// paneldeyse yeniden çizilmez (yeni veri sonraki çizimde görünür). Çıkışta sifirla() ADM'yi değiştirir: geç gelen yanıt atılır.
let TAZELENIYOR = false;
function arkaTazele() {
  if (TAZELENIYOR || !ADM.rows || !ADM.ilt || Date.now() - (ADM.t || 0) < 60000) return;
  TAZELENIYOR = true; const a = ADM, y = C.yaziSay;
  Promise.all([rpc("app_admin_liste"), rpc("app_admin_iletisim")]).then(([r, i]) => {
    if (ADM !== a) return;
    ADM.rows = r || []; ADM.ilt = i || []; ADM.t = Date.now();
    const pan = document.getElementById("adm-pan");
    if (C.route === "admin" && C.yaziSay === y && pan && !pan.contains(document.activeElement) && !pan.querySelector("details[open]") && !document.querySelector("dialog[open]")) pageAdmin("yerinde");
  }, () => {}).finally(() => { TAZELENIYOR = false; });
}
// T29 B13: "Plan ata" ve "Kullanıcıya e-posta gönder" formları yerel <dialog> + showModal (kapatDiyalog kalıbı): odak kutuda kalır,
// arka plan inert, Esc tarayıcıdan. Kutu sayfanın dışında (body'de) durur: liste geç gelip sayfa yeniden çizilse de kutu ve odağı yerinde kalır.
// İlk odak e-posta alanında (Tur 30 B7). Kapanınca (Esc, Vazgeç, perde, başarılı atama) odak tetikleyiciye döner: başlıktaki "Plan ata" (#aform; düğüm kabukta sabit)
// ya da "Planı düzenle" ile açıldıysa satırın İşlemler düğmesi. Başarılı atamadan sonra liste yeniden çizileceği için odak her zaman #aform'a gider.
// Tur 36 PJ P3: nadir yollar (Plan ata / e-posta diyaloğu, hesap kapatma onayı, elle e-posta, CSV) m/yonetim-islem.js'te. İlk gerektiğinde ya da
// niyette (T37 P3: üzerine gelme/odak/dokunma) yüklenir; adres bu dosyanın ?v'siyle (MOD_V) aynı. Yükleme düşerse hata bildirimi çıkar, sonraki dokunuşta yeniden denenir.
let ISLEM = null;
const islem = () => ISLEM ||= import(new URL("./yonetim-islem.js" + (new URL(import.meta.url).searchParams.get("v") ? "?v=" + encodeURIComponent(new URL(import.meta.url).searchParams.get("v")) : ""), import.meta.url))
  .then(m => m.default(C, { adm: () => ADM, admDurum, admLow, formDurum, hkod, kodSatir, loadAdm, pageAdmin })).catch(e => { ISLEM = null; throw e; });
const islemle = (ad, ...a) => islem().then(m => m[ad](...a), err => { hataBildir(err); });
// Tur 37 PerfJS P3: modül açılışta/boşta değil, ilk niyette yüklenir — İşlemler (⋯), Plan ata ya da CSV üzerine gelince, odaklanınca ya da dokununca.
// Tıklama anında modül çoğunlukla hazırdır; değilse islemle bekler (davranış aynı). Dinleyici modül başına bir kez, yakalama evresinde, pasif.
// Tur 39 P2-h: modül yüklendiyse ya da imleç aynı öğenin üzerindeyse closest() taraması yapılmaz
let NIYET_SON = null;
const islemNiyet = e => { if (ISLEM || e.target === NIYET_SON) return; NIYET_SON = e.target; if (e.target.closest?.("summary[data-rm], #aform, #acsv")) islem().catch(() => { NIYET_SON = null; }); };
for (const t of ["pointerover", "focusin", "touchstart"]) document.addEventListener(t, islemNiyet, { capture: true, passive: true });
function formDurum(ac) {
  ADM.form = ac;
  const b = document.getElementById("aform"); if (!b) return;
  b.setAttribute("aria-expanded", String(ac));
  if (ac) b.setAttribute("aria-controls", "adm-islem"); else b.removeAttribute("aria-controls");
  // Tur 34 A20: düğme türü açık/kapalı durumda değişmez (hep birincil)
}
// T14 P1: hata kutusundaki "Kod:" satırı için (hataMetni: HTTP durumu ya da veritabanı kodu)
const hkod = e => (C.hataMetni(e) || {}).kod || "";
// Tur 31 A6: setMsg iletisine aynı "Kod:" satırı (hesap.js/takip.js kalıbı)
// Tur 32 A1: liste okuma hatası B21 kalıbıyla (app.js loadFirma): okuma bağlamı yedek metni — 422'de form dili ("İşaretli alanları…") çıkmaz
const okumaHata = e => { const h = hataMetni(e, "Bağlantınızı kontrol edip yeniden deneyin."); return { t: h.t, kod: h.kod || "", tekrar: h.tekrar !== false }; };
const kodSatir = k => k ? ` <small class="hk-kod">Kod: ${esc(k)}</small>` : "";
async function loadMail() {
  ADM.mailYuk = true;
  try {
    const { data, error } = await sb.rpc("app_admin_mail_log");
    if (error) throw error;
    ADM.mail = data || { log: [], aday: [], cikan: 0 }; ADM.mailErr = "";
  } catch (e) { const h = okumaHata(e); ADM.mailErr = h.t; ADM.mailKod = h.kod; ADM.mailTekrar = h.tekrar; }
  ADM.mailYuk = false;
}
async function loadOlay() {
  ADM.olayYuk = true;
  try { ADM.olay = (await rpc("app_admin_olaylar", { p_q: ADM.oq || null })) || { olay: [], ban: [], ipler: [] }; ADM.olayErr = ""; }
  catch (e) { const h = okumaHata(e); ADM.olayErr = h.t; ADM.olayKod = h.kod; ADM.olayTekrar = h.tekrar; }
  ADM.olayYuk = false;
}
async function loadAi() {
  ADM.aiYuk = true; const g = ADM.aiGun || 30;
  try { const r = (await rpc("app_admin_ai_maliyet", { p_gun: g })) || {}; if (g === ADM.aiGun) { ADM.ai = r; ADM.aiErr = ""; } }
  catch (e) { if (g !== ADM.aiGun) return; /* eski dönem isteği: yenisinin sonucunu ezmesin */ const h = okumaHata(e); ADM.aiErr = h.t; ADM.aiKod = h.kod; ADM.aiTekrar = h.tekrar; }
  if (g === ADM.aiGun) ADM.aiYuk = false;
}
async function loadAdm() {
  try { ADM.rows = (await (erkenAl("app_admin_liste") || rpc("app_admin_liste"))) || []; /* Tur 33 A: açılışta app_ben ile paralel başlamış söz */ ADM.err = ""; ADM.t = Date.now(); }
  catch (e) { const h = okumaHata(e); ADM.err = h.t; ADM.errKod = h.kod; ADM.errTekrar = h.tekrar; }
}
async function loadIlt() {
  try { ADM.ilt = (await (erkenAl("app_admin_iletisim") || rpc("app_admin_iletisim"))) || []; ADM.iltErr = ""; }
  catch (e) { const h = okumaHata(e); ADM.iltErr = h.t; ADM.iltKod = h.kod; ADM.iltTekrar = h.tekrar; }
}

return { pageAdmin, sifirla() { ADM = admBos(); SEKME_DOM.clear(); CIZILI = { tab: "", imza: null }; PARCA_T++; PARCA_EKSIK = false; } };
}
