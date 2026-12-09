// Sales Corner paneli · "seo" modülü. app.js rotaya girince import() ile yükler ve kur(C) çağırır.
// C: çekirdeğin paylaşılan bağları (oturum, rpc, yardımcılar, kabuk). Değişen çekirdek durumu C.<ad> ile okunur/yazılır.
export default function kur(C) {
const { JOBS, asText, esc, fmtN, formAlt, ic, kv, mad, normUrl, resHead, seoAdres, seoKw, seoTemiz, setMsg, startSync, toolShell } = C;
function pageSeo() {
  // Ekrandaki sonuç (geçmişten açılan dahil) hangi adres içinse form o adresle dolu gelir; yeniden çalıştırmak kullanıcının elindedir.
  // Adres sonuç gövdesinde (res.sonuc.url) durur; eski kayıtlarda res.url de olabilir.
  const sr = JOBS.seo?.state === "done" ? JOBS.seo.res || {} : {};
  const onceki = [sr.sonuc?.url, sr.url].find(x => typeof x === "string" && x.trim()) || "";
  toolShell("seo", `<form id="f" data-sk-noform>
    <div class="f"><label for="u">Sayfa adresi</label><input class="in" id="u" inputmode="url" autocomplete="url" placeholder="ornek.com/hizmetler" value="${esc(onceki)}" required></div>
    <div id="m"></div>
    ${formAlt("seo", `<button class="btn btn-p btn-w" type="submit">SEO analizini başlat</button>`)}
    <p class="hint">Genellikle 30–90 saniye sürer.</p>
  </form>`);
  const f = document.getElementById("f");
  f.onsubmit = e => {
    e.preventDefault();
    const u = normUrl(f.u.value);
    if (!u) return setMsg("m", "err", "Geçerli bir adres girin (ör. ornek.com).");
    startSync("seo", "/api/app/seo", { website_url: u }, new URL(u).hostname + new URL(u).pathname.replace(/\/$/, ""));
  };
}
const SEO_KOL = [["keyword", "Anahtar kelime"], ["volume", "Hacim"], ["competition", "Rekabet"], ["intent", "Niyet"]];
const SEO_SAYI = new Set(["volume"]); // Tur 31 B3: sayı sütunu sağa dayalı + tabular-nums (.tbl .num)
// Tur 35 A7: hacim tr-TR binlik ayırıcıyla (12100 → 12.100); sayı olmayan değer (ör. "1K–10K") olduğu gibi kalır
const seoSayi = (k, v) => (SEO_SAYI.has(k) && /^\d+$/.test(v) ? fmtN(+v) : v);
function seoHalka(tot) {
  const t = Math.min(100, Math.max(0, tot)), d = tot >= 70 ? "ok" : tot >= 45 ? "warn" : "bad";
  return `<div class="seo-halka ${d}" role="img" aria-label="SEO puanı ${esc(tot)}/100"><svg viewBox="0 0 36 36" aria-hidden="true" focusable="false"><circle class="h-bg" cx="18" cy="18" r="15.5" fill="none" stroke-width="3"/><circle class="h-fg" cx="18" cy="18" r="15.5" fill="none" stroke-width="3" pathLength="100" stroke-dasharray="${t} 100" stroke-linecap="round" transform="rotate(-90 18 18)"/></svg><div><b>${esc(tot)}</b><span>SEO puanı</span></div></div>`;
}
// Puan dağılımı çubukları: _worker.js SEO puanlaması her kategoriyi 0–20 arası verir (bonus 4×5 = en çok 20).
// 0–20 dışındaki ya da sayısal olmayan değer çubuksuz, olduğu gibi yazılır (sayı uydurulmaz).
const SEO_KAT_MAX = 20;
function seoDagilim(puan) {
  return `<ul class="seo-dg">${puan.map(([a, v]) => {
    const n = Number(v), ok = Number.isFinite(n) && n >= 0 && n <= SEO_KAT_MAX;
    return `<li><span>${esc(a)}</span><b>${esc(ok ? `${n}/${SEO_KAT_MAX}` : asText(v))}</b>${ok ? `<div class="meter${n / SEO_KAT_MAX < .45 ? " full" : n / SEO_KAT_MAX < .7 ? " near" : " ok"}" aria-hidden="true"><i data-pct="${Math.round(n / SEO_KAT_MAX * 100)}"></i></div>` : ""}</li>`;
  }).join("")}</ul>`;
}
function seoResult(r0) {
  const r = seoTemiz(r0) || {};
  const sc = r.seo_score || {}, br = sc.breakdown || {}, pi = r.page_info || {}, kw = r.keywords || {}, g = r.generated_content || {};
  const tot = Number(sc.total);
  const pill = Number.isFinite(tot) ? `<span class="pill ${tot >= 70 ? "ok" : tot >= 45 ? "warn" : "bad"}">${sc.level ? esc(sc.level) : `${tot}/100`}</span>` : "";
  const lbl = { title_quality: "Başlık", meta_desc_quality: "Meta açıklama", h1_quality: "H1", content_depth: "İçerik derinliği", keyword_density: "Anahtar kelime", bonus_points: "Bonus" };
  const issues = (Array.isArray(r.issues) ? r.issues : []).map(asText).filter(Boolean);
  const table = seoKw(kw);
  const kol = SEO_KOL.filter(([k], i) => !i || table.some(t => t[k] != null && String(asText(t[k])).trim()));
  const c = g.content || {};
  const bolum = (Array.isArray(c.sections) ? c.sections : []).filter(x => x && (x.h2 || x.content));
  const sss = (Array.isArray(c.faq) ? c.faq : []).filter(q => q && q.question);
  const puan = Object.keys(lbl).filter(k => br[k] != null).map(k => [lbl[k], br[k]]);
  const meta = [["SEO başlığı", g.seo_title], ["Meta açıklama", g.meta_description], ["URL", g.slug ? "/" + String(g.slug).replace(/^\//, "") : ""]].filter(x => x[1] != null && String(x[1]).trim());
  const kopya = id => `<button class="btn btn-g btn-s" data-copy-el="${id}">${ic("copy", 16)}Kopyala</button>`;
  // Tur 34 A8: özetin hemen altında veri (anahtar kelime tablosu), sonra düzeltilecekler; puan dağılımı, sayfa ve içerik önerisi aşağıda
  return `${resHead(seoAdres(r.url) || mad("seo"), pill, "seo")}
  <div class="res-b">
    <div class="seo-top">${Number.isFinite(tot) ? seoHalka(tot) : ""}${kv([["Düzeltilmesi gereken", issues.length ? issues.length : ""], ["Anahtar kelime", table.length ? table.length : ""]], "ozet")}</div>
    <div class="act res-act seo-act">${r.html_report ? `<button class="btn btn-g btn-s" id="seo-show" aria-expanded="false" aria-controls="seo-frame">Raporu göster</button><button class="btn btn-g btn-s" id="seo-dl">${ic("down", 16)}HTML indir</button>` : ""}</div>${r.html_report ? `<div id="seo-frame"></div>` : ""}
    ${table.length ? `<div class="sec"><h4>Anahtar kelimeler</h4><div class="card scroll-x seo-tb"><table class="tbl ck-tablo ck-tablo--kart"><thead><tr>${kol.map(([k, a]) => `<th scope="col"${SEO_SAYI.has(k) ? ' class="num"' : ""}>${a}</th>`).join("")}</tr></thead><tbody>${table.map(t => `<tr>${kol.map(([k, a], i) => `${(() => { const v = seoSayi(k, t[k] == null ? "" : String(asText(t[k])).trim()), sn = [i ? "" : "ck-tablo__ana", SEO_SAYI.has(k) ? "num" : ""].filter(Boolean), ek = ` data-etiket="${esc(a)}"`; return v ? `<td${ek}${sn.length ? ` class="${sn.join(" ")}"` : ""}>${esc(v)}</td>` : `<td${ek} class="${["bos", ...sn].join(" ")}"><span aria-hidden="true">—</span><span class="sr">Veri yok</span></td>`; })()}`).join("")}</tr>`).join("")}</tbody></table></div></div>` : ""}
    ${issues.length ? `<div class="sec"><h4>Düzeltilmesi gerekenler</h4><ul class="seo-ul">${issues.map(i => `<li>${esc(i)}</li>`).join("")}</ul></div>` : ""}
    ${puan.length ? `<div class="sec"><h4>Puan dağılımı</h4>${seoDagilim(puan)}</div>` : ""}
    <div class="sec"><h4>Sayfa</h4><div class="box seo-pg"><b>${esc(pi.title || "Başlık yok")}</b><p class="hint">${esc(pi.meta_description || "Meta açıklama yok")}</p>${pi.h1 ? `<p><span class="hint">H1:</span> ${esc(pi.h1)}</p>` : ""}</div></div>
    ${meta.length || c.intro || bolum.length ? `<div class="sec"><h4>Hazır içerik önerisi</h4>
      ${meta.length ? `<div class="card seo-c"><div class="seo-ch"><h5>Meta etiketleri</h5>${kopya("seo-meta")}</div><div id="seo-meta" class="pre seo-cb">${meta.map(([a, v]) => `<b>${a}:</b> ${esc(asText(v))}`).join("\n")}</div></div>` : ""}
      ${c.intro || bolum.length ? `<div class="card seo-c"><div class="seo-ch"><h5>Makale taslağı</h5>${kopya("seo-art")}</div><div id="seo-art" class="md seo-cb">${c.intro ? `<p>${esc(c.intro)}</p>` : ""}${bolum.map(s => `${s.h2 ? `<h3>${esc(s.h2)}</h3>` : ""}${s.content ? `<p class="pre">${esc(s.content)}</p>` : ""}`).join("")}${sss.length ? `<h3>Sık sorulan sorular</h3>${sss.map(q => `<p><b>${esc(q.question)}</b>${q.answer ? `<br>${esc(q.answer)}` : ""}</p>`).join("")}` : ""}${c.conclusion ? `<p>${esc(c.conclusion)}</p>` : ""}</div></div>` : ""}
    </div>` : ""}
  </div>`;
}
// T17 P2: anahtar kelime tablosu ≤560'ta karta döner (.ck-tablo--kart): ilk sütun kart başlığı, öteki hücreler etiket + değer
// Tam rapor: göster/gizle ve indir (Tur 29: çekirdeğin genel tıklama işleyicisinden bu modüle taşındı; srcdoc yolu aynen).
document.addEventListener("click", e => {
  const t = e.target.closest && e.target.closest("#seo-show,#seo-dl");
  if (!t) return;
  const html = JOBS.seo?.res?.sonuc?.html_report;
  if (!html) return;
  if (t.id === "seo-dl") {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
    a.download = "seo-raporu.html"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  } else {
    const box = document.getElementById("seo-frame");
    if (box.firstChild) { box.replaceChildren(); t.textContent = "Raporu göster"; return; }
    // T16: allow-same-origin + importNode yolu Berkay onayı bekliyor (DURUM.md); onaya kadar eski srcdoc yolu
    const fr = document.createElement("iframe");
    fr.setAttribute("sandbox", "allow-popups allow-popups-to-escape-sandbox");
    fr.setAttribute("title", mad("seo"));
    fr.srcdoc = html;
    box.appendChild(fr); t.textContent = "Raporu gizle";
  }
});
// Tam rapor düğmesinin aria-expanded değeri: asıl tıklama işleyicisi #seo-frame'i doldurduktan sonra eşitlenir.
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("#seo-show");
  if (b) setTimeout(() => b.setAttribute("aria-expanded", String(!!document.getElementById("seo-frame")?.firstChild)), 0);
});

return { pageSeo, seoResult };
}
