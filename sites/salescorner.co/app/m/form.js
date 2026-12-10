// Sales Corner paneli · "form" modülü (Tur 39 P3): alan düzeyi doğrulama, çekirdekten taşındı (gövdeler aynı).
// Hatalı alan aria-invalid alır, iletisi alanın altında durur (aria-describedby); kullanıcı alanı değiştirince ileti kalkar.
// Kurulunca alanHatalari/alanKutuHata C'ye yazılır; bunları kullanan modüller (hesap, ekip, takip, odeme, yonetim → yonetim-islem) MOD_BAG ile önce bunu kurar.
export default function kur(C) {
const { ic, esc, htmlYaz } = C;
const alanHataId = el => `${el.id || el.name || "alan"}-hata`;
function alanTemizle(el) {
  const id = alanHataId(el);
  document.getElementById(id)?.remove();
  const kutu = el.dataset.alanKutu; // Tur 27: alanKutuHata() bağı (ileti form kutusunda; kutu silinmez, yalnız bağ kalkar)
  el.removeAttribute("aria-invalid"); delete el.dataset.alanHata; delete el.dataset.alanKutu;
  const db = (el.getAttribute("aria-describedby") || "").split(/\s+/).filter(x => x && x !== id && x !== kutu);
  if (db.length) el.setAttribute("aria-describedby", db.join(" ")); else el.removeAttribute("aria-describedby");
}
function alanHata(el, metin) {
  if (!el) return;
  const id = alanHataId(el);
  let p = document.getElementById(id);
  if (!p) { p = document.createElement("p"); p.className = "hint f-hata"; p.id = id; (el.type === "checkbox" ? el.closest("label") || el : el).after(p); }
  htmlYaz(p, `${ic("alert", 16)}<span>${esc(metin)}</span>`);
  el.setAttribute("aria-invalid", "true");
  const db = (el.getAttribute("aria-describedby") || "").split(/\s+/).filter(x => x && x !== id);
  el.setAttribute("aria-describedby", [...db, id].join(" "));
  if (!el.dataset.alanHata) { el.dataset.alanHata = "1"; el.addEventListener(el.type === "checkbox" ? "change" : "input", () => alanTemizle(el), { once: true }); }
}
// hatalar: [[alan, metin], …]; önce formdaki eski alan iletileri temizlenir. Hata varsa true döner.
function alanHatalari(form, hatalar) {
  form?.querySelectorAll("[data-alan-hata]").forEach(alanTemizle);
  const h = hatalar.filter(x => x && x[0]);
  h.forEach(([el, m]) => alanHata(el, m));
  const ilk = h[0]?.[0];
  if (ilk) { ilk.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); ilk.focus({ preventScroll: true }); }
  return h.length > 0;
}
// Tur 27: sunucu doğrulama hatası (422/400) alana eşlenemediğinde ileti tek yerde, formun kutusunda kalır; olası alanlar
// aria-invalid alır ve aria-describedby ile o kutuya bağlanır, odak ilk alana gider. Formda bir sonraki düzenlemede işaretler kalkar.
const KUTU_DINLE = new WeakMap(); // form → önceki işaretin dinleyicileri (yeni işaretlemede eskisi kaldırılır)
// Tur 36 A5: öğe [alan, kural] olarak verilirse kural alanın ALTINDA da yazar (aria-describedby önce alan iletisi, sonra kutu).
function alanKutuHata(form, alanlar, kutu) {
  if (form) KUTU_DINLE.get(form)?.abort();
  form?.querySelectorAll("[data-alan-hata]").forEach(alanTemizle);
  const ciftler = alanlar.map(x => Array.isArray(x) ? x : [x, ""]).filter(x => x[0]), h = ciftler.map(x => x[0]);
  if (!form || !kutu?.id || !h.length) return false;
  ciftler.forEach(([el, metin]) => {
    el.dataset.alanHata = "1"; // alanHata() tek seferlik dinleyici eklemesin: işaretleri aşağıdaki form dinleyicisi kaldırır
    if (metin) alanHata(el, metin);
    el.setAttribute("aria-invalid", "true"); el.dataset.alanKutu = kutu.id;
    const db = (el.getAttribute("aria-describedby") || "").split(/\s+/).filter(x => x && x !== kutu.id);
    el.setAttribute("aria-describedby", [...db, kutu.id].join(" "));
  });
  const ac = new AbortController(); KUTU_DINLE.set(form, ac);
  const temizle = () => { ac.abort(); h.forEach(el => { if (el.dataset.alanKutu) alanTemizle(el); }); };
  form.addEventListener("input", temizle, { signal: ac.signal }); form.addEventListener("change", temizle, { signal: ac.signal });
  h[0].scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); h[0].focus({ preventScroll: true });
  return true;
}
const dis = { alanHatalari, alanKutuHata };
Object.assign(C, dis);
return dis;
}
