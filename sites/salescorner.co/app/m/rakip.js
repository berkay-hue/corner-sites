// Sales Corner paneli · "rakip" modülü (rakip analizi formu, sonuç kartı ve paylaşım metni). app.js #/rakip rotasına girince import() ile yükler ve kur(C) çağırır.
// C: çekirdeğin paylaşılan bağları (oturum, rpc, yardımcılar, kabuk). Değişen çekirdek durumu C.<ad> ile okunur/yazılır.
export default function kur(C) {
const { S, busy, durum, esc, firmaIste, formAlt, htmlEkle, ic, kv, linkBtn, mad, mdJoin, mdKv, mdLink, mdSec, mmss, normUrl, render, resHead, setMsg, startAsync, toolShell, urlRows } = C;
// ---------- Rakip analizi ----------
function pageRakip() {
  // Tur 36 A3: "Formu temizle" sonrası profil önerisi yok (C.FORM_BOS, m/is.js formTemizle)
  const bos = !!C.FORM_BOS?.rakip, b = bos ? {} : S.ben, fp = bos ? {} : C.FIRMA.v || {};
  firmaIste("rakip");
  toolShell("rakip", `<form id="f" data-sk-noform>
    <fieldset class="fgrp"><legend>Firmanız</legend>
      <div class="f"><label for="cn">Firma adınız</label><input class="in" id="cn" required maxlength="150" autocomplete="organization" value="${esc(fp.firma_adi || b.sirket || "")}"></div>
      <div class="f"><label for="cw">Web siteniz</label><input class="in" id="cw" inputmode="url" placeholder="ornek.com" required value="${esc(fp.web || "")}"></div>
    </fieldset>
    <fieldset class="fgrp"><legend>Rakip siteleri <span class="hint">(1–5)</span></legend>
      <div id="urls" class="urls"></div>
      <button type="button" class="btn btn-g btn-s" id="add">${ic("plus", 16)}Rakip ekle</button>
    </fieldset>
    <fieldset class="fgrp"><legend>Teslim</legend>
      <label class="chk"><input type="checkbox" id="mail" checked><span>Sunum linkini e-postama da gönder</span></label>
    </fieldset>
    <div id="m"></div>
    ${formAlt("rakip", `<button class="btn btn-p btn-w" type="submit">Analizi başlat</button>`)}
  </form>`);
  const f = document.getElementById("f"), box = document.getElementById("urls");
  const add = (v = "") => {
    if (box.children.length >= 5) return;
    const i = box.children.length + 1;
    // Kilitli (plan dışı) formda örnek metin dolu değer gibi okunmasın
    const ph = f.classList.contains("kilitli") ? "" : ` placeholder="rakip${i}.com"`;
    htmlEkle(box, "beforeend", `<div class="row"><input class="in" data-url inputmode="url"${ph} aria-label="Rakip ${i}" value="${esc(v)}"><button type="button" class="iconbtn" data-rm aria-label="Adresi kaldır" data-ipucu="Adresi kaldır">${ic("x", 16)}</button></div>`);
    document.getElementById("add").hidden = box.children.length >= 5 || f.classList.contains("kilitli");
  };
  const pr = String(fp.rakipler || "").split(/[,;\n]+/).map(x => x.trim()).filter(x => /\.[a-z]{2,}/i.test(x)).slice(0, 5);
  // T20 P2: süresi dolmuş hesapta (formAlt'taki "sure" kilidi) boş rakip kutusu çizilmez; kayıtlı rakipler soluk dolu alan olarak kalır, hiç yoksa bölüm gizlenir.
  // Etkin denemedeki (plan kilitli) form bilerek aynı kalır.
  const bitti = f.classList.contains("kilitli") && durum("rakip").neden === "sure" && !S.ben?.aktif;
  // Tur 37 A12: "Formu temizle" sonrası satır sayısı ilk açılıştakiyle aynı (profildeki rakip sayısı kadar BOŞ satır; değer yazılmaz) — DOM ve form boyu ilk açılışla birebir, yerleşim sıçramaz
  const prSay = bos ? String((C.FIRMA.v || {}).rakipler || "").split(/[,;\n]+/).map(x => x.trim()).filter(x => /\.[a-z]{2,}/i.test(x)).slice(0, 5).length : 0;
  if (pr.length) pr.forEach(u => add(u)); else if (prSay && !bitti) for (let i = 0; i < Math.max(2, prSay); i++) add(); else if (!bitti) { add(); add(); } else box.closest("fieldset").hidden = true;
  document.getElementById("add").onclick = () => { add(); box.lastElementChild.querySelector("input").focus(); };
  box.onclick = e => { if (e.target.closest("[data-rm]") && box.children.length > 1) { e.target.closest(".row").remove(); document.getElementById("add").hidden = false; } };
  f.onsubmit = async e => {
    e.preventDefault();
    const site = normUrl(f.cw.value);
    if (!site) return setMsg("m", "err", "Web sitenizi geçerli bir adres olarak girin (ör. ornek.com).");
    const raw = urlRows(f).map(i => i.value.trim()).filter(Boolean);
    const urls = raw.map(normUrl);
    if (!urls.length) return setMsg("m", "err", "En az bir rakip sitesi girin.");
    if (urls.some(u => !u)) return setMsg("m", "err", "Rakip adreslerinden biri geçersiz görünüyor.");
    const btn = f.querySelector("[type=submit]");
    busy(btn, true, "Başlatılıyor…"); setMsg("m");
    const name = f.cn.value.trim();
    const res = await startAsync("rakip", { company_name: name, company_website: site, manual_competitor_urls: [...new Set(urls)], eposta: f.mail.checked }, `${name} · ${urls.length} rakip`);
    if (!res.success) { busy(btn, false); return setMsg("m", "err", esc(res.message) + (res.neden ? ` <a href="#/fiyatlar">Planlar →</a>` : "")); }
    render(); C.isOdak?.(btn); // Tur 37 A15: gönder düğmesi yeniden çizimle silinince odak süren işin başlığına
  };
}
// Sonuç kartı (RESULT.rakip) ve paylaşım/klasör markdown'ı (PAY_MD.rakip)
// Tur 34 A10: kart başlığı (j.title) özet şeridinde "Analiz" olarak tekrarlanmaz; başlık tek yerde
function rakipSonuc(j) {
  const r = j.res || {};
  const ac = linkBtn(r.slides_view_url, `Sunumu aç${ic("ext", 16)}`) + linkBtn(r.slides_url, `Google Slides'ta düzenle${ic("ext", 16)}`);
  const pdf = linkBtn(r.slides_pdf_url, `${ic("down", 16)}PDF indir`);
  return `${resHead(j.title || r.rakip_adi || mad("rakip"), r.slideCount ? `<span class="pill">${esc(r.slideCount)} slayt</span>` : "", "rakip")}
    <div class="res-b">${kv([["Öne çıkan rakip", r.rakip_adi], ["Süre", r.elapsed_seconds ? mmss(r.elapsed_seconds) : j.gecmis ? "" : mmss((Date.now() - j.t0) / 1000)]], "ozet")}
    <div class="act res-act">${ac}${pdf}</div>
    <p class="hint">Sunum Google Slides'ta oluşturuldu; düzenleyip müşterinizle paylaşabilirsiniz.</p></div>`;
}
function rakipPay(j) {
  const r = j.res || {};
  return { b: `${mad("rakip")} — ${j.title || r.rakip_adi || ""}`, m: mdJoin(
    mdKv([["Analiz", j.title], ["Öne çıkan rakip", r.rakip_adi], ["Slayt", r.slideCount]]),
    mdSec("Sunum", [mdLink(r.slides_view_url, "Sunumu aç"), mdLink(r.slides_pdf_url, "PDF indir")].filter(Boolean).map(x => "- " + x).join("\n"))) };
}

return { pageRakip, rakipSonuc, rakipPay };
}
