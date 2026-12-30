// Sales Corner paneli · "is" modülü (Tur 29): araç sayfalarının ortak çekirdeği — form kabuğu (toolShell, gate, quota, formAlt),
// sonuç ekranı (renderJob, RESULT), Son çalışmalar kutusu, iş başlatma (startAsync/startSync), paylaşım metni (PAY_MD),
// SEO/Fireflies yardımcıları. Açılışta (Genel bakış) inmez; araç, klasör, davet ya da Hesabım rotasına girince modYukle ile kurulur.
// C: çekirdeğin paylaşılan bağları. Değişen çekirdek durumu (route, GECMIS, GM_*, BRF_SEKME, FF) C.<ad> ile okunur/yazılır.
// Kurulunca dışa açılanlar C'ye de yazılır: bu modüle bağlı modüller (MOD_BAG) aynı adları C'den alır.
export default function kur(C) {
const { $app, S, ic, MOD, mad, kAd, rwT, planAdi, STEPS, EST, estDk, PLAN_FALLBACK, esc, safeUrl, fmtN, fmtDT, mmss, store, htmlYaz, htmlEkle, toast, sayacBoya, setMsg, sk, hataKutu, busy, trErr, rpc, loadBen, loadPlanlar, api, applyKota, durum, NEDEN, JOBS, saveJobs, GM_MODS, gmUid, gmRpc, gecmisListe, panelGecmis, go, render, planCta, shell, ph, paySec, klasorEkip, klasorAd, klasorA, seoResult, tbCiz, tkSonuc, M, FF_AYAR, odakVer, STATUS, readJSON, wait, addHist } = C;
// Tur 39 P3: iş yoklaması, iade ve geçmiş kaydı çekirdekten buraya taşındı (gövdeler aynı; değişen çekirdek durumu C.GECMIS/C.GM_UID/C.route)
const GM_MAX = 1.5 * 1024 * 1024;
// Geri alınabilir işlem bildirimi (#toast-eylem); durum C.GERI, kapatma/gönderme çekirdekte (Tur 39 P3: gövde aynı)
function geriAlBildir(metin, { geriAl, bitir, kap, odakla, bekle }) {
  C.geriAlBitir();
  const el = document.getElementById("toast-eylem"), ae = document.activeElement;
  // odak: bildirim açılırken odağın olduğu öğe (silinen satırın yerine geçen düğme); kap: liste kabı (yedek)
  C.GERI = { geriAl, bitir, kap: kap || null, odak: ae && ae !== document.body && !ae.closest("#toasts") ? ae : null };
  el.className = "toast on";
  // Tur 30 B5: bekle — işlem henüz sunucuya gitmedi; başarı simgesi (check) yerine bekleme simgesi
  htmlYaz(el, `${ic(bekle ? "clock" : "check", 16)}<span class="toast-m">${esc(metin)}</span><button type="button" class="toast-b" data-geri-al>${ic("undo", 16)}Geri al</button>`
    + `<button type="button" class="toast-x" data-geri-kapat aria-label="Bildirimi kapat">${ic("x", 16)}</button>`);
  // T29 B12: odakla — tetikleyici satırla birlikte kalktıysa odak "Geri al"a (asla BODY); kapanınca kap'a (ör. sayfa başlığı #bar-t)
  if (odakla) el.querySelector("[data-geri-al]")?.focus();
}
// Takip kaynaklarının (site, LinkedIn) hata metinleri: teknik ayrıntı, kod ya da İngilizce ileti kullanıcıya gösterilmez (Tur 39 P3: çekirdekten taşındı)
function trKaynak(e, yedek = "Siteye ulaşılamadı.") {
  const m = C.hataIzi(e, "message", "error").trim();
  const map = [
    [/^LinkedIn araması başarısız/i, "LinkedIn gönderileri bu taramada alınamadı."],
    [/arama anahtarı tanımlı değil/i, "LinkedIn araması şu an kullanılamıyor."],
    [/^geçersiz adres/i, "Adres geçersiz. Site adresini kontrol edin."],
    [/^istek sınırı/i, "Site bu taramada tamamlanamadı."],
    [/^RSS \/ site haritası \/ blog sayfası bulunamadı/i, "Sitede RSS, site haritası ya da blog sayfası bulunamadı."],
  ];
  for (const [rx, t] of map) if (rx.test(m)) return t;
  if (m && !C.HAM.test(m) && !/\d{3}/.test(m) && /[çğıöşüÇĞİÖŞÜ]/.test(m)) return m;
  return yedek;
}
const gmBaslik = s => Array.from(String(s ?? "").replace(/\s+/g, " ").trim()).slice(0, 200).join("") || "Çalışma";
async function gecmisKaydet(k, j, veri) {
  if (!GM_MODS.has(k) || !j || j.kaydedildi || j.gecmis || veri == null || !S.session) return;
  j.kaydedildi = true;
  try {
    const boyut = new TextEncoder().encode(JSON.stringify(veri)).length;
    if (boyut > GM_MAX) { console.warn("Geçmiş kaydı atlandı (içerik 1,5 MB üstü)", k, boyut); return; }
    const uid = gmUid();
    await gmRpc("app_gecmis_kaydet", { p_modul: k, p_baslik: gmBaslik(j.title), p_veri: veri });
    if (C.GM_UID !== uid) return;
  } catch (err) { console.warn("Geçmiş kaydedilemedi", k, err); return; }
  delete C.GECMIS[k]; delete C.GECMIS["*"];
  if (C.route === k) gecmisYukle(k); else if (C.route === "panel") panelGecmis();
}
const polling = {};
async function poll(k) {
  const j = JOBS[k];
  if (!j || polling[k] === j) return;
  polling[k] = j;
  let fails = 0;
  await wait(Math.max(0, 5000 - (Date.now() - j.t0)));
  while (JOBS[k] === j && j.state === "run") {
    if (Date.now() - j.t0 > 12 * 60e3) { j.state = "err"; j.err = "İşlem beklenenden uzun sürdü. Lütfen tekrar deneyin."; break; }
    let r = null, http = 0;
    try { const res = await fetch(STATUS[k] + encodeURIComponent(j.id), { headers: { accept: "application/json" } }); http = res.status; r = await readJSON(res); } catch {}
    if (JOBS[k] !== j) break;
    const done = r && (r.status === "completed" || (k === "rakip" ? r.slides_url || r.slides_view_url : r.presentationUrl || r.presentationViewUrl));
    if (done) {
      j.state = "done"; j.res = r;
      const url = safeUrl(k === "rakip" ? r.slides_view_url || r.slides_url : r.presentationViewUrl || r.presentationUrl || r.publicUrl);
      if (url) addHist({ k, title: j.title, url });
      gecmisKaydet(k, j, r);
    } else if (!r || http >= 500) {
      if (++fails > 4) { j.state = "err"; j.err = (r && (r.message || r.error)) || "Durum bilgisi alınamadı. Lütfen tekrar deneyin."; }
    } else if (r.success === false || r.status === "error" || r.status === "failed") {
      j.state = "err"; j.err = r.error || r.message || "İşlem tamamlanamadı.";
    } else {
      fails = 0;
      if (typeof r.progress === "number") j.prog = Math.max(j.prog || 0, Math.min(99, r.progress));
      if (r.current_step) j.step = String(r.current_step).slice(0, 160);
    }
    saveJobs();
    if (C.route === k) renderJob(k);
    if (j.state === "run") await wait(8000);
  }
  if (polling[k] === j) polling[k] = null;
  saveJobs();
  if (j.state === "err") await iade(k, j);
  if (JOBS[k] === j) {
    if (j.state === "done") toast(`${mad(k)} hazır ✓`);
    if (C.route === k) render(); else if (S.ben && $app.querySelector(".shell")) render();
  }
}
// Yarım kalan/başarısız iş için kullanım hakkı bir kez iade edilir (sunucu işin gerçekten başarısız olduğunu doğrular).
async function iade(k, j) {
  if (!j || !j.id || j.iade || j.state !== "err") return;
  j.iade = 1; saveJobs();
  const r = await api("/api/app/iade", { modul: k, executionId: j.id }).catch(() => null);
  if (!r || !r.success) return;
  j.iade = 2;
  if (r.kota) applyKota(k, r.kota);
  j.err = (j.err || "İşlem tamamlanamadı.") + " Kullanım hakkınız iade edildi.";
  saveJobs();
  toast("Kullanım hakkınız iade edildi");
  if (C.route === k || (S.ben && $app.querySelector(".shell"))) render();
}
function formDoldur(k, v, n = 0) {
  const f = document.getElementById("f");
  if (C.route !== k) return;
  if (!f) { if (n < 30) requestAnimationFrame(() => formDoldur(k, v, n + 1)); return; }
  for (const [id, d] of Object.entries(v)) {
    const x = f.querySelector("#" + CSS.escape(id));
    if (!x) continue;
    if (typeof d === "boolean") x.checked = d; else x.value = d;
    x.dispatchEvent(new Event("input", { bubbles: true }));
  }
  f.querySelector("[type=submit]")?.focus();
}
// Tur 32 B9: yükleme hatası görünümü → odak. Yalnız kullanıcı etkileşiminden ya da rota değişiminden sonra (navigator.userActivation;
// ilk soğuk açılışta odak taşınmaz). Odak rota başlığındaysa (#bar-t, rota değişimi) hata başlığına (odakVer kapsayıcıya tabindex=-1 verir);
// odak kaybolduysa (BODY / yeniden çizimle kopan "Tekrar dene") yeni "Tekrar dene"ye, yoksa başlığa. Kullanıcının odakladığı başka öğe korunur.
// Tur 35 A4: yükleme hatası tek kurala uyar (C.kutuOdak): odak kaybolmuşsa ya da rota başlığındaysa kutunun eylemine — 401'de
// "Yeniden giriş yap", yoksa "Tekrar dene", o da yoksa kutu başlığı; ilk açılışta da "Tekrar dene" sonrasında da aynı
const hataOdak = baslik => { const ae = document.activeElement;
  if (!ae || ae === document.body || !ae.isConnected || ae.matches("#bar-t, main.main")) C.kutuOdak(baslik); };
function gecmisKutu(k) {
  const v = k === "takip" && C.GM_TK ? `<div class="gm-v">
    <div class="gm-vh"><span class="rw-b"><span class="rw-t">${esc(kAd("takip", C.GM_TK.baslik) || mad("takip"))}</span><span class="rw-m" title="${esc(fmtDT(C.GM_TK.olusturma))}">${esc(fmtDT(C.GM_TK.olusturma))}</span></span><button type="button" class="btn btn-g btn-s" data-gecmis-kapat>Kapat</button></div>
    ${tkSonuc(C.GM_TK.veri)}</div>` : "";
  return `<section class="card pc gm" id="gecmis" data-gm="${esc(k)}" aria-labelledby="gm-t">
    <div class="pc-h"><h3 id="gm-t">Son çalışmalar</h3><button type="button" class="iconbtn" data-gecmis-yenile="${esc(k)}" aria-label="Son çalışmaları yenile" data-ipucu="Son çalışmaları yenile">${ic("refresh", 16)}</button></div>
    <div data-gm-list>${gmListeHtml(k, C.GECMIS[k])}</div>${v}</section>`;
}
// T28 P8 · kilitli araçta boş liste nedenini söyler (NEDEN/formAlt kalıbı, mad(k)). Hangi planda açıldığı formdaki kilit satırında
// yazılı olduğu için burada plan adı tekrarlanmaz (kilit mesajı ekranda bir kez); plan kuralı değişmez
function gmKilitNeden(k, d) {
  if (d.neden === "plan") return `Henüz çalışma yok; ${mad(k) || "bu araç"} planınızda açıldığında sonuçlar burada listelenir.`;
  if (d.neden === "sure") return S.ben?.ekip_uye ? "Henüz çalışma yok; ekip yöneticiniz planı yenilediğinde sonuçlar burada listelenir."
    : "Henüz çalışma yok; plan seçtiğinizde sonuçlar burada listelenir.";
  return "Henüz çalışma yok.";
}
// Tur 38 A15: geçmiş listesi hata başlığı araca özgü, tek kalıp "<araç çalışmaları> yüklenemedi" (tanımsız araçta eski genel ad)
const GM_HATA = { rakip: "Rakip analizleri", seo: "SEO analizleri", sekans: "Mesaj sekansları", briefing: "Toplantı hazırlıkları" };
function gmListeHtml(k, c) {
  if (!c || (!c.list && !c.err)) return sk(3, { s: true, sr: "Son çalışmalar yükleniyor…" });
  if (c.err) return hataKutu({ baslik: `${GM_HATA[k] || "Son çalışmalar"} yüklenemedi`, metin: c.t || "Bağlantınızı kontrol edip yeniden deneyin.", kod: c.kod, tekrar: c.tekrar, yenile: `data-gecmis-yenile="${esc(k)}"`, cls: "pc-hk" });
  // T16 P3 · boş durum = metin + 1 eylem: araç açıksa forma götürür. T17 P2: kilitliyse yükseltme yolu formda/durum şeridinde
  // zaten var — burada ikinci "Plan seç" yok (ekranda tek yükseltme çağrısı); ekip üyesinde Genel bakış'a dönüş kalır
  if (!c.list.length) {
    const d = durum(k), ey = d.ok ? `<button type="button" class="linkbtn" data-git="f">İlk çalışmayı başlat</button>` : planCta("linkbtn") ? "" : `<a class="linkbtn" href="#/panel">Genel bakışa dön</a>`;
    return `<p class="hint pc-n"><span>${d.ok ? "Henüz çalışma yok; bu aracı çalıştırdığınızda sonuçlar burada listelenir." : esc(gmKilitNeden(k, d))}</span>${ey}</p>`;
  }
  const acik = k === "takip" ? C.GM_TK && C.GM_TK.id : JOBS[k]?.gecmis && JOBS[k].gecmisId;
  return `<div class="rows gm-l">${c.list.slice(0, 30).map(x => {
    const on = acik != null && String(acik) === String(x.id);
    return `<button type="button" class="rw s" data-gecmis-ac="${esc(x.id)}" data-gecmis-mod="${esc(x.modul)}"${on ? ' aria-current="true"' : ""}><span class="rw-b">${rwT(x.modul, x.baslik, "Çalışma")}<span class="rw-m" title="${esc(fmtDT(x.olusturma))}">${esc(fmtDT(x.olusturma))}</span></span>${on ? `<span class="pill">Açık</span>` : ""}</button>`;
  }).join("")}</div><p class="hint pc-n">Son 3 günün çalışmaları listelenir.</p>`;
}
async function gecmisYukle(k) {
  const box = document.getElementById("gecmis");
  if (!box || box.dataset.gm !== k) return;
  const c = await gecmisListe(k);
  if (C.route !== k || C.GECMIS[k] !== c || document.getElementById("gecmis") !== box) return;
  const el = box.querySelector("[data-gm-list]");
  // Tur 22: yenilemede iskelet kısa olduğundan sayfa kısalıp kaydırma kıstırılıyordu; liste yüksekliği yenileme süresince korunur (tık işleyicisi), sonuçla kalkar
  if (el) { htmlYaz(el, gmListeHtml(k, c)); el.style.removeProperty("--gm-min"); el.removeAttribute("aria-busy"); if (c.err) hataOdak("#gecmis [data-gm-list] .hk-t"); }
  // İş yokken son kayıt kendiliğinden açılır (sayfa başına bir kez; "Yeni çalışma" sonrası açılmaz)
  if (!c.err && c.list.length && !C.GM_OTO[k] && !JOBS[k] && k !== "takip" && !(k === "briefing" && C.BRF_SEKME === "toplu") && !temizlendi(k, c.list[0])) {
    C.GM_OTO[k] = true;
    gecmisAc(k, c.list[0].id, { oto: true });
  }
}
// Tur 34 A1: "Formu temizle" — iş/sonuç kalkar, odak formun ilk alanına, "Geri al"lı bildirim. Temizlenen sonuç yenilemeden sonra
// kendiliğinden geri açılmaz: yalnız istemcide (localStorage sc_app_gm_temiz) araç başına temizleme anı + kayıt kimliği; daha yeni kayıt yine açılır.
const temizlendi = (k, x) => { const z = store.get("gm_temiz", {})[k]; return !!z && !!x && z.u === gmUid() && ((z.id != null && String(z.id) === String(x.id)) || (Date.parse(x.olusturma) || 0) <= z.t); };
function formTemizle(k) {
  const eski = JOBS[k], tm = store.get("gm_temiz", {}), zEski = tm[k];
  delete JOBS[k]; C.GM_OTO[k] = true;
  const bitti = eski && eski.state === "done";
  if (bitti) { tm[k] = { u: gmUid(), t: Date.now(), id: eski.gecmisId ?? C.GECMIS[k]?.list?.[0]?.id ?? null }; store.set("gm_temiz", tm); }
  // Tur 36 A3: temizlenen form profilden (firma adı/web) yeniden doldurulmaz; profil önerisi yalnız ilk açılışta (bu oturum boyunca)
  if (bitti) (C.FORM_BOS ||= {})[k] = true;
  saveJobs(); render();
  if (!bitti) return; // hata kutusundaki "Tekrar dene" (aynı data-reset) yalnız formu geri getirir
  odakVer(["#f :is(input,select,textarea):not([type=hidden]):not([disabled])", "#f"]);
  C.geriAlBildir("Form temizlendi", { kap: `[data-reset="${k}"]`, geriAl: () => {
    const t = store.get("gm_temiz", {}); if (zEski) t[k] = zEski; else delete t[k]; store.set("gm_temiz", t);
    if (!JOBS[k]) { JOBS[k] = eski; saveJobs(); }
    if (C.route === k) { render(); odakVer([`[data-reset="${k}"]`]); }
  }, bitir: () => {} });
}
async function gecmisAc(k, id, o = {}) {
  if (!GM_MODS.has(k) || id == null || id === "") return;
  if (JOBS[k]?.state === "run") { if (!o.oto) toast("Süren çalışma bitince geçmişi açabilirsiniz."); return; }
  const x = [...(C.GECMIS[k]?.list || []), ...(C.GECMIS["*"]?.list || [])].find(y => String(y.id) === String(id));
  const from = C.route, uid = gmUid(), tok = {};
  C.GM_ACILIYOR[k] = tok;
  busy(o.btn, true, "Açılıyor…");
  let v = null;
  try { v = await gmRpc("app_gecmis_getir", { p_id: x ? x.id : id }); } catch (err) { console.warn("Geçmiş kaydı alınamadı", err); v = undefined; }
  if (o.btn && o.btn.isConnected) busy(o.btn, false);
  if (C.GM_ACILIYOR[k] !== tok || C.GM_UID !== uid || C.route !== from) return;
  delete C.GM_ACILIYOR[k];
  if (!v || typeof v !== "object" || v.modul !== k || v.veri == null) {
    if (!o.oto) toast(v === undefined ? "Kayıt şu an açılamadı. Lütfen tekrar deneyin." : "Bu kayıt artık yok; son 3 günün dışında kalmış olabilir.", "err");
    if (v !== undefined) { delete C.GECMIS[k]; delete C.GECMIS["*"]; if (C.route === k) gecmisYukle(k); else if (C.route === "panel") panelGecmis(); }
    return;
  }
  // Beklerken kullanıcı yeni bir çalışma başlattıysa ekrandaki iş ezilmez
  if (JOBS[k] && (o.oto || JOBS[k].state === "run")) return;
  C.GM_OTO[k] = true;
  if (k === "takip") C.GM_TK = { id: v.id, baslik: v.baslik, olusturma: v.olusturma, veri: v.veri };
  else {
    if (k === "briefing" && C.BRF_SEKME === "toplu") { C.BRF_SEKME = "tek"; store.set("brf_sekme", "tek"); }
    JOBS[k] = { state: "done", res: v.veri, title: v.baslik, gecmis: true, gecmisId: v.id, t0: Date.parse(v.olusturma) || Date.now(), kaydedildi: true };
    saveJobs();
  }
  if (from !== k) return go(k);
  // Tur 22: yenilemeden gelen kendiliğinden açılışta tam yeniden çizim (başlık odağı ara düzeni zorlayıp kaydırmayı kıstırıyordu) konumu kaydırmasın
  const y0 = window.scrollY;
  render();
  if (o.oto && window.scrollY !== y0) window.scrollTo(0, y0);
  if (!o.oto) document.getElementById(k === "takip" ? "gecmis" : "out")?.scrollIntoView({ block: "start", behavior: "smooth" });
}
async function startAsync(k, body, title) {
  const res = await api("/api/app/" + k, body);
  if (!res.success) return res;
  applyKota(k, res.kota);
  const id = res.sonuc && res.sonuc.executionId;
  if (!id) return { success: false, message: "İşlem başlatılamadı, lütfen tekrar deneyin." };
  JOBS[k] = { id, t0: Date.now(), title, state: "run", prog: 2, step: "" };
  saveJobs(); poll(k);
  return res;
}
async function startSync(k, path, body, title, onDone) {
  const job = (JOBS[k] = { sync: true, t0: Date.now(), title, state: "run" }), ae = document.activeElement;
  render(); isOdak(ae);
  const res = await api(path, body);
  if (JOBS[k] !== job) return;
  if (res.success) {
    applyKota(k, res.kota);
    job.state = "done"; job.res = res;
    if (onDone) onDone(res);
    const { kota, ...veri } = res;
    gecmisKaydet(k, job, veri);
    toast(`${mad(k)} hazır ✓`);
  } else { job.state = "err"; job.err = res.message; job.neden = res.neden; }
  if (C.route === k || $app.querySelector(".shell")) render();
}
// Saniyelik sayaç: süren işin geçen süresi, ilerleme çubuğu ve adımları (DOM yeniden çizilmez)
setInterval(() => {
  const j = JOBS[C.route];
  if (!j || j.state !== "run") return;
  const out = document.getElementById("out");
  if (!out) return;
  const { el, pct, idx } = isAdim(C.route, j);
  const t = out.querySelector("[data-el]"); if (t) t.textContent = mmss(el);
  const b = out.querySelector("[data-bar]"); if (b) { b.dataset.pct = Math.max(3, pct).toFixed(1); sayacBoya(b); }
  out.querySelectorAll(".steps li").forEach((li, i) => { li.className = i < idx ? "done" : i === idx ? "on" : ""; });
}, 1000);
// Sayının kesme işaretinden sonraki iyelik eki, son okunan sözcüğe göre: 3'ü, 5'i, 10'u, 20'si, 100'ü, 1000'i
function sayEk(n) {
  n = Math.abs(Math.trunc(Number(n) || 0));
  if (!n) return "ı";
  const b = n % 10, o = Math.floor(n / 10) % 10;
  if (b) return ["", "i", "si", "ü", "ü", "i", "sı", "si", "i", "u"][b];
  if (o) return ["", "u", "si", "u", "ı", "si", "ı", "i", "i", "ı"][o];
  return n % 1000000 === 0 ? "u" : n % 1000 === 0 ? "i" : "ü";
}
// T14 P1: kilitli ya da hakkı dolan araç için bir üst plan, plan verisinden (sabit ad/fiyat yok): plan → aracı içeren ilk ücretli plan;
// kota → mevcut sınırdan yüksek (ya da sınırsız) kotalı ilk ücretli plan. Ekip üyesinde ve özel planda yok (planCta ile aynı kural).
function ustPlan(k, d = durum(k)) {
  const b = S.ben;
  if (!b || b.ekip_uye || b.plan === "ozel" || (d.neden !== "plan" && d.neden !== "kota" && d.neden !== "sure")) return null;
  const q = p => Number((p.kota || {})[k] || 0);
  // T16 P3 · sure: aracı içeren ilk ücretli plan (mevcut ücretli plan da yenilenebilir); yalnız gösterim, plan kuralı değişmez
  if (d.neden === "sure") return (S.planlar || PLAN_FALLBACK).find(p => p.kod !== "deneme" && Number(p.aylik_tl) > 0 && q(p) !== 0) || null;
  return (S.planlar || PLAN_FALLBACK).find(p => p.kod !== "deneme" && p.kod !== b.plan && Number(p.aylik_tl) > 0 && (d.neden === "plan" ? q(p) !== 0 : q(p) < 0 || q(p) > d.lim)) || null;
}
// Plan adı + Planlar sayfasındaki biçimde KDV dahil aylık fiyat + tek dokunuşla yükseltme (Planlar'da o planın fatura formu açık gelir).
// Plan listesi henüz yüklenmediyse bir kez yüklenir ve sayfa yeniden çizilir (gösterilen fiyat Planlar sayfasındakiyle aynı kaynaktan).
// T15 P1 · basliksiz: "X ve üstü planlarda açılır" cümlesi kutunun üstündeki neden satırına taşınmışsa kutuda tekrarlanmaz.
function ustPlanHtml(k, d, kucukDugme, basliksiz) {
  const p = ustPlan(k, d);
  if (!p) return "";
  if (!S.planlar) loadPlanlar().then(() => { if (C.route === k && S.session) render(); });
  const ad = planAdi(p.kod, p.ad), n = Number((p.kota || {})[k] || 0);
  const ne = d.neden === "plan" ? `${ad} ve üstü planlarda açılır.` : n < 0 ? `${ad} planında sınırsız.` : k === "takip" ? `${ad} planında ${fmtN(n)} firma takip edilir.` : `${ad} planında ayda ${fmtN(n)} hak.`;
  return `<div class="up-plan">${basliksiz ? "" : `<p class="up-t">${esc(ne)}</p>`}<p class="up-f"><b class="num">₺${fmtN(Number(p.aylik_tl) || 0)}</b><span>${Number(p.koltuk) > 1 ? `/ay · ${fmtN(p.koltuk)} kullanıcı` : "/kullanıcı/ay"} · KDV dahil</span></p></div>`
    // Tur 37 A11: süre bittiğinde birincil eylem üst bandın "Plan seç"i. Tur 38 A11: kutuda ayrıca "X planını seç" çizilmez — tek ikincil
    // bağlantı "Bütün planları karşılaştır" kalır (ekranda bir birincil + bir ikincil yükseltme yolu); süresi dolmamış kilitte düğme aynen
    + (d.neden === "sure" ? "" : `<a class="btn btn-p ${kucukDugme ? "btn-s" : "btn-w"}" href="#/fiyatlar" data-yukselt="${esc(p.kod)}">${esc(ad)} planını seç</a>`)
    + `<a class="up-hep" href="#/fiyatlar">Bütün planları karşılaştır</a>`;
}
// Araç kullanılamıyorsa formun üstündeki kısa not. Süre bitişini üst şerit zaten anlattığı için burada tekrarlanmaz.
function gate(k) {
  const d = durum(k);
  if (d.ok || d.neden === "sure" || !NEDEN[d.neden]) return "";
  const up = ustPlanHtml(k, d, true);
  const cta = up ? `<div class="up-yan">${up}</div>` : planCta("btn btn-g btn-s");
  return `<div class="notice inl${d.neden === "kota" ? " warn" : ""}${up ? " up" : ""}" role="status">${ic(d.neden === "plan" ? "lock" : "alert", 20)}<p>${esc(NEDEN[d.neden](k))}</p>${cta}</div>`;
}
function quota(k) {
  const d = durum(k);
  if (d.lim < 0) return `<div class="quota"><div class="quota-t"><span>Bu ay ${d.kul} kullanım</span><span class="pill ok">Sınırsız</span></div></div>`;
  if (!d.lim) return "";
  const pct = Math.min(100, (d.kul / d.lim) * 100);
  const t = d.kul ? `Bu ay ${d.lim} hakkın ${d.kul}'${sayEk(d.kul)} kullanıldı` : `Bu ay ${d.lim} hakkın hiçbiri kullanılmadı`;
  return `<div class="quota"><div class="quota-t"><span>${t}</span></div><div class="meter${d.kul >= d.lim ? " full" : pct >= 80 ? " near" : ""}" aria-hidden="true"><i data-pct="${pct}"></i></div></div>`;
}
// Formun gönder alanı: düğme + altında kalan hak (durum(k)'dan; sınırsızda "Sınırsız", plan dışında hiç).
// Araç kullanılamıyorsa düğme gizlenmez: yerinde neden ve plan bağlantısı durur (devre dışı düğme yok).
// Dar ekranda alan yapışkandır; zemini opak, form altında düğme yüksekliği kadar boşluk bırakılır.
function formAlt(k, dugme) {
  const d = durum(k);
  if (!d.ok) {
    // T15 P1 · kilit mesajı ekranda bir kez: süre bitişini (neden + "Plan seç") üst şerit anlatır, burada yalnız kısa bağlam kalır;
    // plan dışı araçta neden ile açıldığı plan tek cümle olur ("Rakip Analizi, Başlangıç ve üstü planlarda açılır."), fiyat + yükseltme altında.
    const sure = d.neden === "sure" && !S.ben?.aktif, p = d.neden === "plan" ? ustPlan(k, d) : null;
    // T16 P3: süre dolunca form içinde neden yeniden yazılmaz (şeritte). T20 P2: "Plan seçtiğinizde form yeniden açılır." da kalktı;
    // şerit ("… plan seçin" + "Plan seç") tek kilit mesajı. Ekip üyesi plan seçemediği için ona yalnız kimin açabileceği söylenir.
    const t = sure ? (S.ben?.ekip_uye ? "Ekip yöneticiniz planı yenilediğinde form yeniden açılır." : "")
      : p ? `${mad(k)}, ${planAdi(p.kod, p.ad)} ve üstü planlarda açılır.` : NEDEN[d.neden] ? NEDEN[d.neden](k) : "";
    const ik = d.neden === "kota" ? "alert" : "lock";
    // Tur 34 A14 (Berkay 08.12): süre dolunca da deneme kilidindeki AYNI fiyat + tek tık yükseltme kutusu (ustPlanHtml; plan verisinden,
    // sabit fiyat yok). Şeritteki "Plan seç" tek birincil kalır: ustPlanHtml sure'de eylemi metin bağlantısı çizer (Tur 37 A11). Ekip üyesinde ustPlan yok.
    const up = ustPlanHtml(k, d, false, !!p);
    // Boş kalan kilit kutusu çizilmez (hidden), ama toolShell'in kilit işareti olarak formda durur
    return `<div class="form-alt kapali"${t ? ' role="status"' : sure && !up ? " hidden" : ""}>${t ? `<p class="fa-neden${sure ? " sure" : ""}">${ic(ik, 16)}<span>${esc(t)}</span></p>` : ""}${up || (sure ? "" : planCta("btn btn-p btn-w"))}</div>`;
  }
  const kalan = d.lim < 0 ? "Sınırsız" : d.lim > 0 ? `Bu ay ${Math.max(0, d.lim - d.kul)} hakkınız kaldı` : "";
  return `<div class="form-alt">${dugme}${kalan ? `<p class="kalan num">${kalan}</p>` : ""}</div>`;
}
// Araç → Eğitim dersi: sayfa açıklamasının sonundaki "Nasıl kullanılır?" (data-eg'yi app.js yakalar). takip.js ve fireflies.js C.egBag ile kullanır.
const EG_DERS = { rakip: "rakip-analizi", seo: "seo-analizi", takip: "rakip-radari", sekans: "mesaj-sekansi", briefing: "toplanti-hazirligi", fireflies: "gorusme-analizi" };
const egBag = k => (EG_DERS[k] ? ` <a class="linkbtn" href="#/egitim" data-eg="${k === "briefing" && C.BRF_SEKME === "toplu" ? "toplu-hazirlik" : EG_DERS[k]}">Nasıl kullanılır?</a>` : "");
function toolShell(k, form, intro, right = "") {
  const m = MOD[k];
  // Gönder alanlı formda kalan hak ve engel nedeni düğmenin yanında; üstteki not ve sayaç tekrarlanmaz
  const fa = form.includes('class="form-alt');
  shell(`${ph("", `${esc(intro || m.d)}${egBag(k)}`, right)}${fa ? "" : gate(k)}
  <div class="tool"><div class="tool-l"><div class="card pad">${fa ? "" : quota(k)}${form}</div>${gecmisKutu(k)}</div><section class="card out" id="out" aria-live="polite" aria-label="${esc(mad(k))} sonucu"></section></div>`);
  renderJob(k);
  gecmisYukle(k);
  const f = document.getElementById("f");
  // Düğmesiz (engelli) formda Enter ile örtük gönderim de durur; sayfanın kendi onsubmit'inden önce kayıtlıdır
  if (f && !durum(k).ok) {
    if (fa) {
      f.addEventListener("submit", e => { e.preventDefault(); e.stopImmediatePropagation(); });
      // Kullanılamayan araçta alanlar doldurulamaz: neden, açıldığı plan + fiyat + yükseltme formun başına gelir.
      // T14 P1: içerik inert (tıklanmaz, odaklanmaz, doldurulmaz). T15 P1: kilit görünür de olur — kesik çizgili, soluk zeminli alanlar,
      // ok yerine "izin yok" imleci; metin --mute ile okunur kalır (kontrast kuralı). Kilit nedeni üstteki tek satırda (kilit simgesiyle).
      f.classList.add("kilitli");
      const ka = f.querySelector(":scope>.form-alt.kapali");
      if (ka) f.prepend(ka);
      f.querySelectorAll("[placeholder]").forEach(i => i.removeAttribute("placeholder"));
      f.querySelectorAll("#add, #tkadd").forEach(x => (x.hidden = true));
      f.querySelectorAll(":scope>:not(.form-alt)").forEach(x => { x.inert = true; x.classList.add("kilit-ic"); });
      // T16 P3: onay kutuları da pasif görünür (inert tek başına görünümü değiştirmez)
      f.querySelectorAll(".kilit-ic input[type=checkbox]").forEach(c => (c.disabled = true));
    } else f.querySelectorAll("[type=submit]").forEach(b => (b.disabled = true));
  }
  // Tur 34 A11: sonuç ekranında da formun asıl görev düğmesi (yeni çalışma) tek birincildir; sonucun bağlantıları ("Sunumu aç" vb.) ikincil
  if (f && JOBS[k]?.state === "run") f.querySelectorAll("[type=submit]").forEach(b => { b.disabled = true; b.textContent = "Hazırlanıyor…"; });
  faGozle(f);
}
// T19 P1: ≤860 px yapışkan gönder çubuğu, formun ilk alanı görünüme girene kadar yapışmaz (#f.fa-bekle → app.css). Sonucun altındaki form
// ekrana yeni girerken çubuk formun ilk satırını örtmez; ilk alan göründükten sonra (ya da yukarı kaydıktan sonra) yapışkan kalır.
let FA_IO = null;
function faGozle(f) {
  FA_IO?.disconnect(); FA_IO = null;
  const ilk = f?.querySelector(":scope>.form-alt:not(.kapali)") && f.firstElementChild;
  if (!ilk || !window.IntersectionObserver) return;
  FA_IO = new IntersectionObserver(([e]) => f.classList.toggle("fa-bekle", !e.isIntersecting && e.boundingClientRect.top > 0), { rootMargin: "0px 0px -50% 0px" }); // Tur 30 B14: eşik ekranın üst yarısı (önce alttan 96 px): sonucun altındaki form ekranın alt yarısındayken çubuk yapışıp 2. rakip alanını ve "Rakip ekle"yi örtmez; boş araç sayfasında form üst yarıda başladığı için çubuk ilk ekranda yine görünür
  FA_IO.observe(ilk);
}
const EMPTY = {
  rakip: ["", "Rakip analiziniz burada görünecek", "Firmanızı ve 1–5 rakibi girin. Yapay zekâ siteleri tarar; konumlandırma, fiyat, mesaj ve fırsatları karşılaştıran bir Google Slides sunumu hazırlar."],
  sekans: ["", "Sekansınız burada görünecek", `Firmanızın sitesini ya da elinizdeki dokümanı verin; ${mad("sogukArama").toLocaleLowerCase("tr")} ve çok adımlı LinkedIn mesajları hazırlansın.`],
  seo: ["", "SEO raporunuz burada görünecek", "Bir sayfa adresi girin; SEO puanı, eksikler, anahtar kelime hacimleri ve yayına hazır içerik önerisi çıkarılsın."],
  briefing: ["", "Hazırlığınız burada görünecek", "Görüşeceğiniz firma ve kişiyi girin; toplantıdan önce okuyacağınız araştırma ve fırsat puanı hazırlansın."],
  fireflies: ["", "Görüşme analizi burada görünecek", "Bir toplantı seçip analiz edin: puan, itirazlar, BANT ve takip e-postası."],
};
// Süren işin ilerlemesi; saniyelik sayaçla aynı hesap (ilk çizimde çubuk ve adım sıçramasın)
function isAdim(k, j) {
  const el = (Date.now() - j.t0) / 1000, n = STEPS[k].length;
  const pct = typeof j.prog === "number" && !j.sync ? j.prog : Math.min(95, (el / EST[k]) * 100);
  return { el, pct, idx: Math.min(n - 1, Math.floor((pct / 100) * n)) };
}
// Tur 37 A15: iş başlatılınca / süren iş her yoklamada yeniden çizilince odak BODY'ye düşmez — çizimden önce odak #out içindeyse
// ya da gönderen düğme yeniden çizimle silindiyse, odak süren işin başlığına (yoksa #out) taşınır. Soğuk açılışta (odak zaten BODY) dokunulmaz.
const isOdak = (ae = document.activeElement) => { const a = document.activeElement; if (ae && ae !== document.body && (!a || a === document.body || !a.isConnected)) odakVer(["#out .prog h3", "#out .hk-t", "#out h2", "#out"]); };
function renderJob(k) {
  const out = document.getElementById("out");
  if (!out) return;
  const ae = document.activeElement;
  renderJob0(k, out);
  if (ae && out.contains(ae)) isOdak(ae);
}
function renderJob0(k, out) {
  if (k === "briefing" && C.BRF_SEKME === "toplu") return tbCiz();
  const j = JOBS[k];
  // T12 ölçüt 2: sonuç/kilit varken "Son çalışmalar" sağ sütunda sonucun altına geçer (sol form, sağ sonuç+geçmiş);
  // uzun sonuçlarda (SEO, Görüşme) sonuç tam genişlik iner, geçmiş formun yanına çıkar. DOM sırası değişmez.
  const d0 = j ? null : durum(k), kilit = !!d0 && !d0.ok, uzun = !!j && j.state === "done" && (k === "seo" || k === "fireflies");
  const tl = out.closest(".tool");
  if (tl) { tl.classList.toggle("t-ust", uzun); tl.classList.toggle("t-yan", (!!j || kilit) && !uzun); }
  out.classList.toggle("dolu", !!j || kilit); // boş durumdaki asgari yükseklik yalnız boşken geçerli
  // T15 P1: kilitli araçta sağ panel kilidi üçüncü kez yazmaz; aracın ne üreteceğini gösteren normal boş durum (önizleme) kalır.
  if (!j) {
    // T16 P3: kilitliyken "burada görünecek / … dk sürer" çağrısı yok; yalnız aracın ne ürettiği (önizleme) kalır
    const [, t, p] = EMPTY[k];
    htmlYaz(out, `<div class="empty"><div class="big" aria-hidden="true">${ic(MOD[k].ik, 20)}</div><h3>${kilit ? `${esc(mad(k))} neler hazırlar` : t}</h3><p>${p}</p>
      <ol class="steps how" aria-label="Nasıl hazırlanır">${STEPS[k].map(s => `<li>${esc(s)}</li>`).join("")}</ol>
      ${kilit ? "" : `<p class="hint">Genellikle ${estDk(k)} dk sürer.</p>`}</div>`);
    return;
  }
  if (j.state === "run") {
    const { el, pct, idx } = isAdim(k, j);
    htmlYaz(out, `<div class="prog"><div class="spin" aria-hidden="true"></div><div><h3>${esc(mad(k))} hazırlanıyor</h3><p class="prog-t">${esc(j.title)}</p></div>
      <div class="meter" aria-hidden="true"><i data-bar data-pct="${Math.max(3, pct).toFixed(1)}"></i></div>
      <ol class="steps">${STEPS[k].map((s, i) => `<li${i < idx ? ' class="done"' : i === idx ? ' class="on"' : ""}>${esc(s)}</li>`).join("")}</ol>
      ${j.step ? `<p class="hint">${esc(j.step)}</p>` : ""}
      <p class="hint" aria-live="off">Geçen süre <span data-el>${mmss(el)}</span> · genellikle ${estDk(k)} dk</p>
      ${j.sync ? "" : `<p class="hint">Bu sekme açık kaldığı sürece devam eder; başka sayfalara geçebilirsiniz.</p>`}</div>`);
    sayacBoya(out);
    return;
  }
  if (j.state === "err") {
    const cta = j.neden ? planCta("linkbtn") : "";
    let metin = trErr({ message: j.err || "İşlem tamamlanamadı." });
    // Adres okunamadıysa aynı isteği yinelemek yerine formdaki görünür web adresi alanı işaretlenir ve oraya götürülür
    const u = !cta && /\b(site|web|adres)/i.test(metin) ? [...document.querySelectorAll("#f [inputmode=url]")].find(x => !x.disabled && !x.closest("[hidden]")) : null;
    if (u && k === "sekans") {
      const et = (u.labels?.[0]?.textContent || "").trim(), cm = metin.split(/(?<=\.)\s+/);
      if (et && /okunamad/i.test(cm[0] || "")) metin = [`${et} okunamadı.`, ...cm.slice(1)].join(" ");
    }
    const duz = u ? `<button type="button" class="btn btn-g btn-s" data-adres-duzelt>${ic("pen", 16)}Adresi düzelt</button>` : "";
    htmlYaz(out, `<div class="res-b">${hataKutu({ baslik: `${mad(k)} tamamlanamadı`, metin, yenile: u ? "" : `data-reset="${esc(k)}"`, ek: duz + cta, destek: !cta, alert: true, cls: "hk-k" })}</div>`);
    if (u) {
      const ilk = !document.getElementById("adres-hata");
      u.setAttribute("aria-invalid", "true");
      if (ilk) htmlEkle(u, "afterend", `<p class="hint f-hata" id="adres-hata">${ic("alert", 16)}<span>Bu adres okunamadı. Adresi kontrol edip yeniden gönderin.</span></p>`);
      u.setAttribute("aria-describedby", "adres-hata");
      const git = () => { (document.getElementById("adres-hata") || u).scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); u.focus({ preventScroll: true }); u.select?.(); }; // T15 P3: alanın hemen altındaki hata satırı ortalanır; 390'da yapışkan gönder alanının altında kalmaz
      out.querySelector("[data-adres-duzelt]").onclick = git;
      if (ilk) u.addEventListener("input", () => { u.removeAttribute("aria-invalid"); u.removeAttribute("aria-describedby"); document.getElementById("adres-hata")?.remove(); }, { once: true });
      // Doğrulama hatası yeni geldiyse odak ilk hatalı alana gider (kullanıcı başka bir alana yazmıyorsa; yeniden çizimde tekrar odaklanmaz)
      const ae = document.activeElement;
      if (!j.odaklandi && (!ae || ae === document.body || out.contains(ae) || ae.matches?.("[type=submit], .form-alt *"))) { j.odaklandi = true; git(); }
    }
    return;
  }
  htmlYaz(out, RESULT[k](j) + "");
  sayacBoya(out);
  if (j.gecmis) htmlEkle(out.querySelector(".res-h .row") || out.querySelector(".res-h"), "beforeend", `<span class="pill">${ic("clock", 16)}Geçmiş · ${esc(fmtDT(j.t0))}</span>`);
  // Eylem sırası: birincil eylemler; hemen altında klasör/paylaşım kutusu.
  // Kutu eylem satırının altına alındı: üstte ikinci bir "Klasöre kaydet/Paylaş" düğmesi gerekmez (tek kaydet, tek paylaş).
  const ks = klasorSec(k), ps = paySec(k), rb = out.querySelector(".res-b"), ra = rb?.querySelector(":scope>.res-act");
  // Tur 36 A8: bağlama özel eylemler sayfa içinde (bar sağı her rotada "Yeni çalışma"): eylem satırının sağında
  // "Tekrar çalıştır" (bu oturumda formdan gönderildiyse; formu doldurur, göndermez) ve "Formu temizle".
  if (ra) htmlEkle(ra, "beforeend", resEylem(k));
  if ((ks || ps) && rb) {
    const kutu = `<div class="res-s">${ks}${ps}</div>`;
    // SEO raporunda önce bulgular okunur; kaydet/paylaş kutusu raporun en sonuna gelir.
    if (k === "seo") { htmlEkle(rb, "beforeend", kutu); return; }
    // Eylemi açıklayan ipucu satırı ve SEO rapor alanı eylemlerle birlikte kalsın; kutu onların altına gelir.
    let cap = ra;
    while (cap?.nextElementSibling?.matches("p.hint,#seo-frame")) cap = cap.nextElementSibling;
    if (cap) htmlEkle(cap, "afterend", kutu); else htmlEkle(rb, "beforeend", kutu);
  }
}
const resEylem = k => `<div class="act-r res-ek">${C.FORM_SON?.[k] ? `<button class="btn btn-g btn-s" type="button" data-tekrar="${esc(k)}" aria-describedby="tb-ip">${ic("refresh", 16)}Tekrar çalıştır<span id="tb-ip" hidden>Formu son girdilerinizle doldurur; göndermeden önce değiştirebilirsiniz</span></button>` : ""}<button class="btn btn-g btn-s" type="button" data-reset="${esc(k)}" aria-describedby="yb-ip">${ic("silgi", 16)}Formu temizle<span id="yb-ip" hidden>Formu temizleyip yeni ${esc(mad(k))} başlatın</span></button></div>`;
const linkBtn = (u, t, cls = "btn-g") => (safeUrl(u) ? `<a class="btn ${cls} btn-s" href="${esc(safeUrl(u))}" target="_blank" rel="noopener">${t}</a>` : "");
// Özet şeridinde uzun metin değerleri (toplantı adı, unvan) bir kademe küçük yazılır: istatistik puntosunda iki satıra kırılmasın
const kvUzun = v => typeof v === "string" && !/^[\d\s.,:/%+-]+$/.test(v) && Array.from(v).length > 16;
const kv = (rows, cls = "") => `<div class="kv${cls ? " " + cls : ""}">${rows.filter(r => r[1] !== undefined && r[1] !== null && r[1] !== "").map(([a, v]) => `<div><span>${esc(a)}</span><b${kvUzun(v) ? ' class="uz"' : ""}>${esc(v)}</b></div>`).join("")}</div>`;
// SEO çalışmasının adı her yerde aynı: protokol, baştaki www. ve sondaki / atılmış tam adres (geçmiş kaydı ve formla aynı)
const seoAdres = u => String(u || "").trim().replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/+$/, "");
// Tur 37 A2: m verilince başlık kayıt adı kuralından (kAd) — Son çalışmalar/Klasör ile birebir aynı ad
const resHead = (t, pill = "", m = "") => `<div class="res-h"><div class="row res-t"><h3>${esc(m ? kAd(m, t, 1) || t : t).replace(/\./g, ".<wbr>")}</h3><span class="pill ok">${ic("check", 16)}Hazır</span>${pill}</div></div>`;
function urlRows(f) {
  return [...f.querySelectorAll("[data-url]")];
}
// Sonuç düzeni: özet şeridi → eylem satırı (.res-act; "Formu temizle"/"Tekrar çalıştır" düğmelerini renderJob ekler) → klasör/paylaşım kutusu → içerik
const RESULT = {
  rakip: j => M.rakip?.rakipSonuc(j),
  sekans: j => M.sekans?.sekansSonuc(j),
  seo: j => seoResult(j.res.sonuc || {}),
  briefing: j => {
    const r = j.res.sonuc || {};
    const ac = linkBtn(r.presentationViewUrl || r.presentationUrl, `Sunumu aç${ic("ext", 16)}`) + linkBtn(r.presentationUrl, `Düzenle${ic("ext", 16)}`);
    return `${resHead(j.title || r.firma_adi || r.company || mad("briefing"), r.deal_pct_label ? `<span class="pill">${esc(r.deal_pct_label)}</span>` : "", "briefing")}
    <div class="res-b">${kv([["Kişi", r.kisi_adi || r.person], ["Firma skoru", r.f_skor], ["Kişi skoru", r.k_skor]], "ozet")}
    <div class="act res-act">${ac}</div>
    <div class="sec">${kv([["Toplantı", r.toplanti_tarihi], ["En uygun hizmet", r.en_uygun_hizmet], ["Slayt", r.slideCount]], "sat")}</div>
    ${r.message ? `<p class="hint">${esc(r.message)}</p>` : ""}</div>`;
  },
  fireflies: j => ffResult(j),
};
const mdT = s => String(s ?? "").replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
const mdLine = s => String(s ?? "").replace(/\s+/g, " ").trim();
const mdLink = (u, t) => { const x = safeUrl(u); return x && x.startsWith("https://") && x.length <= 2000 ? `[${mdLine(t).replace(/[\[\]]/g, "")}](${x.replace(/\(/g, "%28").replace(/\)/g, "%29")})` : ""; };
const mdList = arr => (Array.isArray(arr) ? arr.map(x => mdLine(asText(x))).filter(Boolean).map(x => "- " + x).join("\n") : "");
const mdKv = rows => rows.filter(r => r[1] !== undefined && r[1] !== null && mdLine(r[1]) !== "").map(([a, v]) => `- **${a}:** ${mdLine(v)}`).join("\n");
const mdSec = (h, body) => (mdT(body) ? `## ${h}\n\n${mdT(body)}` : "");
const mdJoin = (...p) => p.map(mdT).filter(Boolean).join("\n\n");
const mdSkor = (v, ek = "") => (v !== "" && v != null && Number.isFinite(Number(v)) ? `${Number(v)}/100${ek}` : "");
const PAY_MD = {
  rakip: j => M.rakip?.rakipPay(j),
  sekans: j => M.sekans?.sekansPay(j),
  seo: j => {
    const r = seoTemiz((j.res && j.res.sonuc) || {}) || {}, sc = r.seo_score || {}, pi = r.page_info || {}, g = r.generated_content || {}, c = g.content || {};
    const kw = seoKw(r.keywords);
    const host = seoAdres(r.url);
    return { b: `${mad("seo")}${host ? " — " + host : ""}`, m: mdJoin(
      mdKv([["Adres", r.url], ["SEO puanı", mdSkor(sc.total, sc.level ? " · " + sc.level : "")]]),
      mdSec("Sayfa", mdKv([["Başlık", pi.title || "Başlık yok"], ["Meta açıklama", pi.meta_description || "Meta açıklama yok"], ["H1", pi.h1]])),
      mdSec("Düzeltilmesi gerekenler", mdList(r.issues)),
      mdSec("Anahtar kelimeler", kw.map(t => { const ek = [["hacim", t.volume], ["rekabet", t.competition], ["niyet", t.intent]].filter(x => x[1] != null && mdLine(asText(x[1]))).map(([a, v]) => a + " " + mdLine(asText(v))).join(", "); return `- **${mdLine(asText(t.keyword))}**${ek ? " — " + ek : ""}`; }).join("\n")),
      mdSec("Hazır içerik önerisi", mdKv([["SEO başlığı", g.seo_title], ["Meta açıklama", g.meta_description], ["URL", g.slug ? "/" + String(g.slug).replace(/^\//, "") : ""]])),
      c.intro || (Array.isArray(c.sections) && c.sections.length) ? mdSec("Makale taslağı", mdJoin(c.intro, ...(Array.isArray(c.sections) ? c.sections : []).filter(s => s && (s.h2 || s.content)).map(s => mdJoin(s.h2 ? `### ${mdLine(s.h2)}` : "", mdT(s.content))),
        Array.isArray(c.faq) && c.faq.some(q => q && q.question) ? `### Sık sorulan sorular\n\n${c.faq.filter(q => q && q.question).map(q => mdJoin(`**${mdLine(q.question)}**`, mdT(q.answer))).join("\n\n")}` : "", c.conclusion)) : "") };
  },
  briefing: j => {
    const r = (j.res && j.res.sonuc) || {};
    return { b: `${mad("briefing")} — ${r.firma_adi || r.company || j.title || ""}`, m: mdJoin(
      mdKv([["Firma", r.firma_adi || r.company], ["Kişi", r.kisi_adi || r.person], ["Toplantı", r.toplanti_tarihi], ["En uygun hizmet", r.en_uygun_hizmet], ["Firma skoru", r.f_skor], ["Kişi skoru", r.k_skor], ["Fırsat", r.deal_pct_label]]),
      mdSec("Hazırlık sunumu", mdLink(r.presentationViewUrl, "Sunumu aç")), r.message) };
  },
  fireflies: j => {
    const a = (j.res && j.res.analiz) || {}, meta = (j.res && j.res.meta) || {}, bant = a.bant || {};
    return { b: `${mad("fireflies")} — ${meta.title || j.title || ""}`, m: mdJoin(
      mdKv([["Toplantı", meta.title || j.title], ["Tarih", meta.date ? fmtDT(meta.date) : ""], ["Süre", meta.duration ? Math.round(meta.duration) + " dk" : ""], ["Satış aşaması", a.asama], ["Puan", mdSkor(a.skor)]]),
      mdSec("Özet", mdJoin(a.ozet, a.skor_gerekce)),
      mdSec("Konuşma oranı", (Array.isArray(meta.oranlar) ? meta.oranlar : []).map(o => `- ${mdLine(o && o.ad)}: %${Math.round(Number(o && o.pay) || 0)}`).join("\n")),
      mdSec("Güçlü yönler", mdList(a.guclu)), mdSec("Gelişim alanları", mdList(a.gelisim)),
      mdSec("İtirazlar", (Array.isArray(a.itirazlar) ? a.itirazlar : []).map(i => mdJoin(`**“${mdLine(i && i.itiraz)}”**`, i && i.nasil_yanitlandi ? `Verilen yanıt: ${mdLine(i.nasil_yanitlandi)}` : "", i && i.oneri ? `**Öneri:** ${mdLine(i.oneri)}` : "")).join("\n\n")),
      mdSec("BANT", mdKv([["Bütçe", bant.butce], ["Yetki", bant.yetki], ["İhtiyaç", bant.ihtiyac], ["Zamanlama", bant.zamanlama]])),
      mdSec("Sonraki adımlar", (Array.isArray(a.sonraki_adimlar) ? a.sonraki_adimlar : []).map(s => `- ${mdLine(asText(s && (s.adim || s)))}${s && s.sorumlu ? " — " + mdLine(s.sorumlu) : ""}${s && s.tarih ? " (" + mdLine(s.tarih) + ")" : ""}`).join("\n")),
      mdSec("Riskler", mdList(a.riskler)),
      mdSec("Takip e-postası taslağı", a.takip_epostasi)) };
  },
};
// Araç sonucunun altındaki "Ekip klasörüne kaydet" bölümü
function klasorSec(k) {
  const j = JOBS[k];
  if (!j || j.state !== "done" || !PAY_MD[k]) return "";
  const ad = klasorAd(), ekip = klasorEkip();
  if (j.klasor && j.klasorU === S.session?.user?.id)
    return `<div class="sec" id="klasor-sec"><h4>${esc(ad)}</h4><p class="satir-ic">${ic("check", 16)}Bu çıktı ${ekip ? "ekip klasörüne" : "klasörünüze"} kaydedildi.</p>
      <div class="row bas"><a class="btn btn-g btn-s" href="#/klasor">Klasörü aç</a></div></div>`;
  return `<div class="sec" id="klasor-sec"><h4>${esc(ad)}</h4>
    <p class="form-lead">${ekip ? "Çıktının bir kopyasını ekip klasörüne ekler; ekipteki herkes görür." : "Çıktının bir kopyasını klasörünüze ekler; menüdeki Klasör sayfasından açabilirsiniz."} Kullanım hakkınızdan düşmez.</p>
    <div id="klasor-m"></div><button class="btn btn-g btn-s" type="button" data-klasor="${esc(k)}" data-ck-perf="form">${esc(klasorA())} kaydet</button></div>`;
}
const asText = v => (v == null ? "" : typeof v === "string" || typeof v === "number" ? String(v) : v.message || v.issue || v.title || v.text || v.description || JSON.stringify(v));
// SEO aracında hacim kaynağı yok; yapay zekâ bilinmeyen alanlara "N/A", "-" vb. yazıyor. Bu değerler boş sayılır,
// boş alan/satır/sütun gösterilmez. Asıl veri (j.res) değiştirilmez; temizlenmiş kopya döner.
const seoBos = v => v == null || (typeof v === "string" && /^\s*(n\/?a|-+|—|–|null|undefined)?\s*$/i.test(v));
function seoTemiz(v, d = 0) {
  if (seoBos(v)) return undefined;
  if (d > 8 || typeof v !== "object") return v;
  if (Array.isArray(v)) return v.map(x => seoTemiz(x, d + 1)).filter(x => x !== undefined && !(x && typeof x === "object" && !Array.isArray(x) && !Object.keys(x).length));
  const o = {};
  for (const [k, x] of Object.entries(v)) { const y = seoTemiz(x, d + 1); if (y !== undefined) o[k] = y; }
  return o;
}
const seoKw = kw => (Array.isArray(kw && kw.table) ? kw.table : []).filter(t => t && typeof t === "object" && !seoBos(t.keyword) && String(t.keyword).trim()).slice(0, 25);
// SEO puan halkası: toplam 0–100 (sunucunun verdiği seo_score.total); renk eşiği üstteki rozetle aynı (70 / 45).
function ffConnect(inline, mesajYok) {
  const adim = `<ol class="ff-adim">
      <li><a href="${FF_AYAR}" target="_blank" rel="noopener">Fireflies Settings${ic("ext", 16)}<span class="sr"> (yeni sekmede açılır)</span></a> sayfasını açın.</li>
      <li><b>Developer settings</b> bölümündeki <b>API key</b>'i kopyalayın.</li>
      <li>Aşağıya yapıştırıp kaydedin. Anahtar yalnızca sizin hesabınızın toplantılarını okumak için kullanılır.</li>
    </ol>`;
  const form = `<form id="ffk" data-sk-noform><div class="f"><label for="fk">Fireflies API anahtarı</label><input class="in" id="fk" type="password" autocomplete="off" spellcheck="false" required minlength="10" maxlength="300"></div>
    ${mesajYok ? "" : `<div id="fkm"></div>`}<button class="btn btn-p${inline ? " btn-s" : ""}" type="submit">Bağla</button></form>`;
  if (inline) return `<div class="ff-in">${adim}${form}</div>`;
  return `<div class="card pad ff-bag"><div class="ff-tile" aria-hidden="true">${ic("mic", 20)}</div><h3>Fireflies hesabınızı bağlayın</h3>${adim}${form}</div>`;
}
function bindFfKey(after) {
  const f = document.getElementById("ffk");
  if (!f) return;
  f.onsubmit = async e => {
    e.preventDefault();
    const btn = f.querySelector("[type=submit]");
    busy(btn, true, "Kaydediliyor…");
    try {
      await rpc("app_fireflies_kaydet", { p_key: f.fk.value.trim() });
      f.fk.value = "";
      await loadBen(); C.FF = { list: null, err: "", sel: "" };
      toast("Fireflies bağlandı ✓"); after();
    } catch (err) { busy(btn, false); setMsg("fkm", "err", esc(trErr(err))); }
  };
}
function ffResult(j) {
  const a = (j.res && j.res.analiz) || {}, meta = (j.res && j.res.meta) || {};
  const skor = Number(a.skor);
  const list = (arr, ik, ton) => (Array.isArray(arr) && arr.length ? `<ul class="ff-ul">${arr.map(x => `<li><span class="ff-i ${ton}" aria-hidden="true">${ic(ik, 16)}</span><span>${esc(asText(x))}</span></li>`).join("")}</ul>` : `<p class="hint">Belirtilmedi.</p>`);
  const oran = Array.isArray(meta.oranlar) ? meta.oranlar : [];
  const bant = a.bant || {};
  const itr = Array.isArray(a.itirazlar) ? a.itirazlar : [];
  const adim = Array.isArray(a.sonraki_adimlar) ? a.sonraki_adimlar : [];
  const pay = o => Math.max(0, Math.min(100, Number(o.pay) || 0));
  return `${resHead(meta.title || j.title || mad("fireflies"), Number.isFinite(skor) ? `<span class="pill ${skor >= 70 ? "ok" : skor >= 45 ? "warn" : "bad"}">${skor}/100</span>` : "", "fireflies")}
  <div class="res-b">
    ${kv([["Tarih", meta.date ? fmtDT(meta.date) : ""], ["Süre", meta.duration ? Math.round(meta.duration) + " dk" : ""], ["Satış aşaması", a.asama]], "ozet")}
    <div class="act res-act"></div>
    ${a.ozet ? `<div class="sec"><h4>Özet</h4><div class="md"><p>${esc(a.ozet)}</p>${a.skor_gerekce ? `<p class="hint">${esc(a.skor_gerekce)}</p>` : ""}</div></div>` : ""}
    ${oran.length ? `<div class="sec"><h4>Konuşma oranı</h4><div class="ff-or">${oran.map(o => `<div class="ff-or-r"><span class="ff-or-a">${esc(o.ad)}</span><div class="meter" role="img" aria-label="${esc(o.ad)}: yüzde ${Math.round(pay(o))}"><i data-pct="${pay(o)}"></i></div><b class="num">%${Math.round(Number(o.pay) || 0)}</b></div>`).join("")}</div></div>` : ""}
    <div class="sec grid2 ff-g2"><div><h4>Güçlü yönler</h4>${list(a.guclu, "check", "ok")}</div><div><h4>Gelişim alanları</h4>${list(a.gelisim, "up", "acc")}</div></div>
    ${itr.length ? `<div class="sec"><h4>İtirazlar</h4>${itr.map(i => `<div class="box"><h5>“${esc(i.itiraz)}”</h5>${i.nasil_yanitlandi ? `<p class="hint">Verilen yanıt: ${esc(i.nasil_yanitlandi)}</p>` : ""}${i.oneri ? `<p class="ff-on"><b>Öneri:</b> ${esc(i.oneri)}</p>` : ""}</div>`).join("")}</div>` : ""}
    ${Object.keys(bant).length ? `<div class="sec"><h4>BANT</h4>${kv([["Bütçe", bant.butce], ["Yetki", bant.yetki], ["İhtiyaç", bant.ihtiyac], ["Zamanlama", bant.zamanlama]], "sat")}</div>` : ""}
    ${adim.length ? `<div class="sec"><h4>Sonraki adımlar</h4><ul class="ff-ul ff-adm">${adim.map(x => { const m = [x.sorumlu, x.tarih].filter(Boolean).map(esc).join(" · "); return `<li><span class="ff-i acc" aria-hidden="true">${ic("arrow", 16)}</span><span>${esc(asText(x.adim || x))}${m ? `<span class="hint">${m}</span>` : ""}</span></li>`; }).join("")}</ul></div>` : ""}
    ${Array.isArray(a.riskler) && a.riskler.length ? `<div class="sec"><h4>Riskler</h4>${list(a.riskler, "alert", "warn")}</div>` : ""}
    ${a.takip_epostasi ? `<div class="sec"><div class="row ff-mh"><h4>Takip e-postası taslağı</h4><button class="btn btn-g btn-s" type="button" data-copy-el="ff-mail">${ic("copy", 16)}Kopyala</button></div><div id="ff-mail" class="box pre">${esc(a.takip_epostasi)}</div></div>` : ""}
  </div>`;
}
// Saniyelik sayaç yukarıdaki setInterval ile modül kurulunca başlar (iş yalnız araç rotasında çizilir).
const dis = { egBag, poll, iade, gecmisKaydet, geriAlBildir, trKaynak, isOdak, formDoldur, formTemizle, gecmisKutu, gmListeHtml, gecmisYukle, gecmisAc, startAsync, startSync, ustPlan, ustPlanHtml, gate, quota, formAlt, toolShell, renderJob, linkBtn, kv, seoAdres, resHead, urlRows, mdT, mdLine, mdLink, mdList, mdKv, mdSec, mdJoin, mdSkor, PAY_MD, klasorSec, asText, seoTemiz, seoKw, ffConnect, bindFfKey, ffResult };
Object.assign(C, dis);
return dis;
}
