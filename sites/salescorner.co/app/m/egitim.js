// Sales Corner paneli · "egitim" modülü (Eğitim sayfası: ders listesi, ders görünümü, ilerleme). app.js #/egitim rotasına girince import() ile yükler ve kur(C) çağırır.
// C: çekirdeğin paylaşılan bağları. Ders metinleri m/egitim-icerik.js'te (düz veri; MOD_BAG ile birlikte iner, C.M["egitim-icerik"] sayfa çizilirken okunur).
// Şema: GRUPLAR [{ id, ad }] · DERSLER [{ id, grup, baslik, sure (dk), ozet, arac? (durum anahtarı), ac? { rota, hs?, metin? }, bloklar }].
// Bloklar (baslik her birinde isteğe bağlı): metin { p[] } · adimlar { ogeler } · liste { ogeler } · ipucu { ogeler | p } · tablo { sutunlar, satirlar } · sss { ogeler: [{ s, c }] }.
// Satır içi işaretleme: [[Etiket]] = ekrandaki ad/düğme, ((Tuş)) = klavye tuşu; içerikte HTML yok, her alan esc'ten geçer. Bilinmeyen blok tipi atlanır.
// Video kaydı m/egitim-video.js'te: { "<ders-id>": { sure (sn), v } }; kaydı olmayan (ya da kaydı inmeyen) ders videosuz görünür.
// Ders id'si değişmez: ilerleme kaydı (egitim_<uid>) ve data-eg bağlantıları ona bağlıdır.
export default function kur(C) {
const { M, MOD, NEDEN, PAGES, S, durum, esc, fmtN, htmlYaz, ic, mad, odakVer, ph, planCta, render, sayacBoya, shell, srDuyur, store } = C;
let UID = "", SEC = "", GOR = "liste", SS = 0, KIRIK = "", KONUM = 0, BEKLE = false; // kimin durumu, açık ders, dar ekranda görünen bölüm, dersteki soru sayacı, videosu açılamayan ders ve kaldığı saniye, ertelenen çizim
const icerik = () => M["egitim-icerik"] || { GRUPLAR: [], DERSLER: [] };
const $ = s => document.querySelector(s);
// Listedeki sıra: gruplar GRUPLAR sırasıyla, ders kendi grubunda; önceki/sonraki de bu sırayı izler
const sirali = () => { const { GRUPLAR, DERSLER } = icerik(); return GRUPLAR.flatMap(g => DERSLER.filter(d => d.grup === g.id)); };
const uid = () => S.session?.user?.id || "";
const oku = () => { const a = store.get("egitim_" + uid(), []); return Array.isArray(a) ? a.filter(x => typeof x === "string") : []; };
const yaz = l => store.set("egitim_" + uid(), [...new Set(l)]);
const isaretle = s => esc(String(s ?? "")).replace(/\[\[(.+?)\]\]/g, '<b class="eg-et">$1</b>').replace(/\(\((.+?)\)\)/g, '<kbd class="ck-kbd eg-tus">$1</kbd>');
// Sayının belirtme eki: 1'i, 3'ü, 10'u, 17'si
const EK1 = ["", "i", "si", "ü", "ü", "i", "sı", "si", "i", "u"], EK10 = ["", "u", "si", "u", "ı", "si", "ı", "i", "i", "ı"];
const ekli = n => `${fmtN(n)}'${n === 0 ? "ı" : n % 10 ? EK1[n % 10] : n % 100 ? EK10[(n % 100) / 10] : "ü"}`;

// ---------- Video ----------
// Eksik ya da bozuk kayıt yok sayılır: liste işareti ile oynatıcı aynı süzgeçten geçer
const video = id => { const v = M["egitim-video"], k = v && Object.hasOwn(v, id) ? v[id] : null; return k && typeof k.v === "string" && k.v && Number.isFinite(k.sure) && k.sure > 0 ? k : null; };
const sureYaz = sn => { const t = Math.round(Number(sn) || 0), dk = Math.floor(t / 60), s = t % 60; return [dk && `${fmtN(dk)} dk`, (s || !dk) && `${s} sn`].filter(Boolean).join(" "); };
function vid(d) {
  const k = video(d.id);
  if (!k) return "";
  if (KIRIK === d.id) return '<div class="eg-vid-hata"><p class="hint">Video açılamadı. Bağlantınızı kontrol edip yeniden deneyin ya da dersi aşağıdan okuyun.</p><button type="button" class="btn btn-g" data-eg-vid-dene>Yeniden dene</button></div>';
  const yol = u => esc(`/app/egitim-video/${encodeURIComponent(d.id)}.${u}?v=${encodeURIComponent(k.v)}`);
  return `<div class="eg-vid" data-vid="${esc(`${d.id}?${k.v}`)}"><video controls preload="none" playsinline poster="${yol("jpg")}" aria-label="${esc(d.baslik)} videosu"><source src="${yol("mp4")}" type="video/mp4"><track kind="captions" srclang="tr" label="Türkçe" src="${yol("vtt")}" default></video><p>Video · ${sureYaz(k.sure)}</p></div>`;
}
const dur = () => $(".eg-vid video")?.pause();
const buyuk = v => !!v && (document.fullscreenElement === v || document.pictureInPictureElement === v || !!v.webkitDisplayingFullscreen);
const vidOge = () => { const k = document.createElement("div"); htmlYaz(k, vid(sirali().find(d => d.id === SEC))); return k.firstElementChild; };
function vidBagla(kutu) {
  const v = kutu.querySelector("video");
  // Kaynak hatası kabarcıklanmaz, yakalama evresinde dinlenir; altyazı inmezse video kalır
  kutu.addEventListener("error", e => {
    if (e.target.tagName === "TRACK" || !kutu.isConnected) return;
    const odak = kutu.contains(document.activeElement);
    KIRIK = SEC; KONUM = v.currentTime; kutu.replaceWith(vidOge());
    if (odak) odakVer(["[data-eg-vid-dene]"]);
    srDuyur("Video açılamadı. Yeniden deneyebilir ya da dersin metnini okuyabilirsiniz.");
    if (BEKLE) render();
  }, true);
  // Tam ekranda ertelenen yeniden çizim çıkışta yapılır
  const cik = () => { if (BEKLE && kutu.isConnected && !buyuk(v)) render(); };
  ["fullscreenchange", "webkitendfullscreen", "leavepictureinpicture"].forEach(o => v.addEventListener(o, cik));
  // Chrome, video inmeden (preload="none") görüntüye yapılan ilk tıkta oynatmaz; tarayıcı kendisi başlattıysa dokunulmaz
  v.addEventListener("click", () => { if (v.paused && !v.readyState) setTimeout(() => { if (v.isConnected && v.paused && !v.readyState) v.play().catch(() => {}); }); });
}
function vidDene() {
  const h = $(".eg-vid-hata");
  KIRIK = "";
  const kutu = vidOge(), v = kutu.querySelector("video");
  h.replaceWith(kutu); vidBagla(kutu);
  v.currentTime = KONUM;
  v.focus({ preventScroll: true }); v.play().catch(() => {});
}
// Çizim aynı videoyu yeniden üretirse eski öğe yerine konur: oynatma, konum ve altyazı seçimi sürer. Ders değiştiyse eski video durur.
function koru(ciz) {
  const eski = $(".eg-vid"), odak = !!eski?.contains(document.activeElement);
  ciz();
  const yeni = $(".eg-vid");
  if (eski && yeni && yeni.dataset.vid === eski.dataset.vid) {
    yeni.replaceWith(eski);
    if (odak) eski.querySelector("video").focus({ preventScroll: true });
    return;
  }
  eski?.querySelector("video").pause();
  if (yeni) vidBagla(yeni);
}

// ---------- Bloklar ----------
const ogeler = (l, et) => `<${et}>${(l || []).map(x => `<li>${isaretle(x)}</li>`).join("")}</${et}>`;
const paragraf = l => [].concat(l || []).map(x => `<p>${isaretle(x)}</p>`).join("");
const BLOK = {
  metin: b => paragraf(b.p),
  adimlar: b => ogeler(b.ogeler, "ol"),
  liste: b => ogeler(b.ogeler, "ul"),
  ipucu: b => paragraf(b.p) + ((b.ogeler || []).length > 1 ? ogeler(b.ogeler, "ul") : paragraf(b.ogeler)),
  tablo: b => `<div class="card scroll-x eg-tablo"><table class="tbl ck-tablo ck-tablo--kart"><thead><tr>${b.sutunlar.map(s => `<th scope="col">${isaretle(s)}</th>`).join("")}</tr></thead><tbody>${b.satirlar.map(r => `<tr>${r.map((h, i) => `<td${i ? ` data-etiket="${esc(b.sutunlar[i] || "")}"` : ' class="ck-tablo__ana"'}><span>${isaretle(h)}</span></td>`).join("")}</tr>`).join("")}</tbody></table></div>`,
  sss: b => `<div class="faq">${b.ogeler.map(o => `<details><summary data-eg-s="${SS++}">${isaretle(o.s)}</summary><p>${isaretle(o.c)}</p></details>`).join("")}</div>`,
};
function blok(b) {
  if (!b || !Object.hasOwn(BLOK, b.tip)) return "";
  const ic1 = (b.baslik ? `<h3>${isaretle(b.baslik)}</h3>` : "") + BLOK[b.tip](b);
  return b.tip === "ipucu" ? `<div class="msg info eg-ipucu">${ic("info", 16)}<div>${ic1}</div></div>` : `<div class="eg-b eg-${b.tip}">${ic1}</div>`;
}

// ---------- Parçalar ----------
function ilerleme(n, t) {
  const dk = sirali().reduce((a, d) => a + (Number(d.sure) || 0), 0);
  return `<p>${n >= t ? "Bütün dersleri tamamladınız." : !n ? `${fmtN(t)} ders · yaklaşık ${fmtN(dk)} dk` : `${fmtN(t)} dersten ${ekli(n)} tamamlandı`}</p><span class="meter${n >= t ? " ok" : ""}" aria-hidden="true"><i data-pct="${t ? Math.round(n / t * 100) : 0}"></i></span>`;
}
const navIc = (d, bitti) => `<span class="eg-na">${esc(d.baslik)}</span><span class="eg-ns">${video(d.id) ? ic("play", 16) : ""}${fmtN(d.sure)} dk${video(d.id) ? '<span class="sr">, videolu</span>' : ""}</span><span class="eg-ni">${bitti ? `${ic("check", 16)}<span class="sr">, tamamlandı</span>` : ""}</span>`;
function liste(bitmis) {
  const { GRUPLAR } = icerik(), hepsi = sirali();
  return GRUPLAR.map(g => {
    const l = hepsi.filter(d => d.grup === g.id);
    return l.length ? `<h2 id="eg-g-${esc(g.id)}">${esc(g.ad)}</h2><ul aria-labelledby="eg-g-${esc(g.id)}">${l.map(d => `<li><button type="button" data-eg-ders="${esc(d.id)}"${d.id === SEC ? ' aria-current="true"' : ""}>${navIc(d, bitmis.has(d.id))}</button></li>`).join("")}</ul>` : "";
  }).join("");
}
// Dersin aracı için bu hesabın kalan hakkı ya da kilit nedeni (Rakip Radarı aylık değil, izlenen firma sayısıdır)
function hak(k) {
  if (!k || !MOD[k]) return "";
  const q = durum(k);
  if (q.neden === "yok") return "";
  if (!q.ok) return `<p class="eg-hak">${ic("lock", 16)}<span>${esc(NEDEN[q.neden](k))} ${q.neden === "sure" ? "" : planCta("linkbtn")}</span></p>`;
  const t = k === "takip" ? "İzlenen firma" : "Bu ay kalan hakkınız";
  return `<p class="eg-hak">${ic("info", 16)}<span>${t}: <b class="num">${q.lim < 0 ? "Sınırsız" : k === "takip" ? `${fmtN(q.kul)} / ${fmtN(q.lim)}` : `${fmtN(q.lim - q.kul)} / ${fmtN(q.lim)}`}</b></span></p>`;
}
// Sayfada tek birincil: süre dolduysa durum şeridindeki plan düğmesi birincildir
const bir = () => (S.ben?.aktif || S.ben?.ekip_uye ? "btn-p" : "btn-g");
// Dar ekranda liste görünümünün birincil eylemi: kalınan (ilk girişte ilk) dersi açar
function devam() {
  const d = sirali().find(x => x.id === SEC);
  return d ? `<button type="button" class="btn ${bir()} btn-w" data-eg-ders="${esc(d.id)}">${oku().length || store.get("egitim_son_" + uid(), "") ? "Devam et" : "Başla"}: ${esc(d.baslik)}</button>` : "";
}
const tikIc = b => `${ic(b ? "check" : "circle", 16)}<span>${b ? "Tamamlandı" : "Tamamlandı olarak işaretle"}</span>`;
const hap = b => (b ? '<span class="pill ok">Tamamlandı</span>' : "");
function ders(d, bitti) {
  SS = 0;
  const hepsi = sirali(), i = hepsi.indexOf(d), on = hepsi[i - 1], so = hepsi[i + 1], g = icerik().GRUPLAR.find(x => x.id === d.grup);
  const a = d.ac && Object.hasOwn(PAGES, d.ac.rota) ? d.ac : null;
  // Sayfayı açan bağlantı iki yerde: özetin altında birincil (ilk ekranda), dersin sonunda ikincil
  const cta = cls => (a ? `<a class="btn ${cls}" href="#/${esc(a.rota)}"${a.hs ? ` data-hs="${esc(a.hs)}"` : ""}>${esc(a.metin || `${mad(a.rota)} sayfasını aç`)}</a>` : "");
  const git = (x, ad, cls, yon) => (x ? `<button type="button" class="btn ${cls} ${yon}" id="${yon}" data-eg-ders="${esc(x.id)}"><span class="eg-gy">${ad}<span class="sr">: </span></span><span class="eg-ga">${esc(x.baslik)}</span></button>` : "");
  return `<button type="button" class="linkbtn eg-geri" data-eg-liste><span aria-hidden="true">‹&nbsp;</span>Tüm dersler</button>
    <p class="eg-ust"><span>${esc(g?.ad || "")}</span><span>${fmtN(d.sure)} dk</span><span id="eg-hap">${hap(bitti)}</span></p>
    <h2 id="eg-ders-t" tabindex="-1">${esc(d.baslik)}</h2>
    <p class="eg-ozet">${isaretle(d.ozet)}</p>
    ${hak(d.arac)}
    ${a ? `<p class="eg-bas">${cta(bir())}</p>` : ""}
    ${vid(d)}
    ${(d.bloklar || []).map(blok).join("")}
    <div class="eg-ey">${cta("btn-g")}<button type="button" class="btn btn-g eg-tik" data-eg-tik aria-pressed="${bitti}">${tikIc(bitti)}</button></div>
    ${on || so ? `<div class="eg-git">${git(on, "Önceki ders", "btn-g", "eg-on")}${git(so, "Sonraki ders", a ? "btn-g" : bir(), "eg-so")}</div>` : ""}`;
}

// ---------- Davranış ----------
const bitmisler = () => { const var_ = new Set(sirali().map(d => d.id)); return new Set(oku().filter(x => var_.has(x))); };
function gorunum(g) { GOR = g; const k = $(".eg"); if (k) k.dataset.gor = g; }
function sec(id) {
  const d = sirali().find(x => x.id === id), kap = $(".eg-ders");
  if (!d || !kap) return;
  if (id !== SEC) KIRIK = "";
  SEC = id; store.set("egitim_son_" + uid(), id);
  document.querySelectorAll(".eg-nav [data-eg-ders]").forEach(b => { if (b.dataset.egDers === id) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
  koru(() => htmlYaz(kap, ders(d, bitmisler().has(id))));
  kap.dataset.ders = id;
  const dv = $(".eg-devam"); if (dv) htmlYaz(dv, devam());
  gorunum("ders");
  odakVer(["#eg-ders-t"]);
  // Dersin başı üst çubuğun altında değilse ders başa kayar (html scroll-padding-top çubuğu hesaba katar)
  const ust = kap.getBoundingClientRect().top;
  if (ust < 0 || ust > innerHeight / 2 || getComputedStyle($(".eg-nav")).display === "none") kap.scrollIntoView({ block: "start" });
  $('.eg-nav [aria-current="true"]')?.scrollIntoView({ block: "nearest" });
  if (BEKLE) render(); // küçük penceredeki video DOM'dan çıktı: ertelenen çizim şimdi yapılır
}
function tikla(btn) {
  const b = !bitmisler().has(SEC), l = oku().filter(x => x !== SEC);
  yaz(b ? [...l, SEC] : l);
  const bit = bitmisler(), t = sirali().length, il = $(".eg-ilerleme"), nb = document.querySelector('.eg-nav [aria-current="true"]');
  btn.setAttribute("aria-pressed", String(b));
  htmlYaz(btn, tikIc(b));
  htmlYaz($("#eg-hap"), hap(b));
  if (nb) htmlYaz(nb, navIc(sirali().find(x => x.id === SEC), b));
  htmlYaz(il, ilerleme(bit.size, t)); sayacBoya(il);
  srDuyur(b ? (bit.size >= t ? "Ders tamamlandı. Bütün dersleri tamamladınız." : `Ders tamamlandı. ${fmtN(t)} dersten ${ekli(bit.size)} bitti.`) : `Tamamlandı işareti kaldırıldı.${bit.size ? ` ${fmtN(t)} dersten ${ekli(bit.size)} bitti.` : ""}`);
}
function pageEgitim() {
  const l = sirali(), bit = bitmisler(), bul = id => l.find(d => d.id === id);
  if (UID !== uid()) { sifirla(); UID = uid(); $(".eg-vid")?.remove(); } // önceki kullanıcının videosu ve konumu yenisine geçmez
  const ac = store.get("egitim_ac", ""); // derin bağlantı: bir kez okunur
  // Öğe yerinden oynarsa tarayıcı tam ekranı ve küçük pencereyi kapatır: çizim çıkışa ertelenir
  if (!ac && buyuk($(".eg-vid video"))) { BEKLE = true; return; }
  BEKLE = false;
  if (!$(".eg-ders")) KIRIK = ""; // sayfaya yeni girişte video yeniden denenir
  if (ac) store.set("egitim_ac", "");
  if (bul(ac)) { SEC = ac; GOR = "ders"; store.set("egitim_son_" + UID, ac); }
  if (!bul(SEC)) {
    const son = store.get("egitim_son_" + UID, "");
    if (bul(son)) { SEC = son; GOR = "ders"; } else { SEC = (l.find(d => !bit.has(d.id)) || l[0])?.id || ""; GOR = "liste"; }
  }
  const d = bul(SEC);
  // Aynı ders arka plandan (iş sorgusu, hesap tazeleme) yeniden çizilirse açık sorular ve liste kaydırması yerinde kalır
  const eski = $(`.eg-ders[data-ders="${CSS.escape(SEC)}"]`), acik = eski ? [...eski.querySelectorAll("details[open]>summary")].map(x => x.dataset.egS) : [], kay = eski ? $(".eg-nav").scrollTop : 0;
  koru(() => shell(`${ph("", "Araçları adım adım öğrenin. Dersler kısa; istediğiniz sırayla açabilirsiniz.")}
  ${d ? `<div class="eg-ilerleme">${ilerleme(bit.size, l.length)}</div>
  <div class="eg" data-gor="${GOR}"><div class="eg-devam">${devam()}</div><nav class="eg-nav" aria-label="Dersler">${liste(bit)}</nav><article class="card pad eg-ders" data-ders="${esc(d.id)}" aria-labelledby="eg-ders-t">${ders(d, bit.has(d.id))}</article></div>` : '<p class="hint">Dersler hazırlanıyor.</p>'}`));
  acik.forEach(i => { const x = $(`.eg-ders summary[data-eg-s="${i}"]`); if (x) x.parentElement.open = true; });
  const nav = $(".eg-nav"), cur = $('.eg-nav [aria-current="true"]');
  if (nav && eski) nav.scrollTop = kay;
  else if (nav && cur) nav.scrollTop = Math.max(0, cur.getBoundingClientRect().bottom - nav.getBoundingClientRect().bottom + 8); // geç bir ders açıkken listede görünür kalsın
  $(".eg")?.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.egDers) sec(b.dataset.egDers);
    else if (b.hasAttribute("data-eg-tik")) tikla(b);
    else if (b.hasAttribute("data-eg-vid-dene")) vidDene();
    else if (b.hasAttribute("data-eg-liste")) { dur(); gorunum("liste"); window.scrollTo(0, 0); odakVer(['.eg-nav [aria-current="true"]']); }
  });
}
function sifirla() { UID = ""; SEC = ""; GOR = "liste"; KIRIK = ""; BEKLE = false; }
return { pageEgitim, sifirla };
}
