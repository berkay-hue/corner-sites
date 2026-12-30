// Sales Corner paneli · "palet" modülü (⌘K / Ctrl+K komut paleti). app.js palet ilk açılırken (menüdeki Ara düğmesine gelince önceden indirir) import() ile yükler ve kur(C) çağırır.
// C: çekirdeğin paylaşılan bağları (oturum, rpc, yardımcılar, kabuk). Değişen çekirdek durumu C.<ad> ile okunur/yazılır.
export default function kur(C) {
const { NAV_H, DAR_GENIS, MODS, S, TEMALAR, cekmece, ckTema, darMetin, esc, go, htmlYaz, ic, klasorAd, mad, menuDar, menuDarAyarla, palKabuk, temaEsitle, ygKaydet, ygSik } = C;
let PAL = { liste: [], sec: 0, geri: null };
const palNorm = s => String(s || "").toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i");
function palOgeler() {
  // Tur 36 A1: her sayfa menüdeki grubuyla (g → NAV_H): aramasız listede grup başlıkları çekmece/dar menüyle aynı ad ve sırada
  const b = S.ben || {}, r = (g, k, ad, i, d) => ({ t: "rota", g, k, ad, i, d, git: () => go(k) });
  const o = [r("calisma", "panel", mad("panel"), "home"), r("calisma", "klasor", klasorAd(), "folder"), r("calisma", "egitim", mad("egitim"), "kitap", "Araçları adım adım öğrenin")];
  for (const g of ["pazar", "gorusme"]) for (const m of MODS) if (m.grup === g) o.push(r(g, m.k, mad(m.k), m.ik, m.kisa || ""));
  o.push(r("hesap", "hesap", mad("hesap"), "user"), r("hesap", "fiyatlar", mad("fiyatlar"), "card"), r("hesap", "ozel", mad("ozel"), "zap", "Size özel otomasyon ve entegrasyon"));
  if (b.admin) o.push(r("hesap", "admin", mad("admin"), "shield", "Kullanıcılar, planlar ve kullanım"));
  if (window.__scTema) for (const [k, ad, i] of TEMALAR) o.push({ t: "eylem", k: "tema-" + k, ad: `Tema: ${ad}`, i, git: () => { ckTema.kaydet(k); temaEsitle(); } });
  if (window.__scYogunluk) o.push({ t: "eylem", k: "yogunluk", ad: ygSik() ? "Rahat görünüm" : "Yoğun görünüm", i: ygSik() ? "ygRahat" : "ygSik", git: () => ygKaydet(!ygSik()) });
  if (window.__scMenu && matchMedia(DAR_GENIS).matches) o.push({ t: "eylem", k: "dar", ad: darMetin(menuDar())[0], i: menuDar() ? "panelAc" : "panelKapa", git: () => menuDarAyarla(!menuDar()) });
  o.push({ t: "eylem", k: "cikis", ad: "Çıkış yap", i: "out", git: () => document.querySelector("#shell [data-logout]")?.click() });
  return o;
}
let BAGLI = null;
function palKutu() {
  const d = palKabuk(); // kabuk çekirdekte (app.js); dinleyiciler bir kez bağlanır
  if (BAGLI === d) return d;
  BAGLI = d;
  const q = d.querySelector("#pal-q"), ls = d.querySelector("#pal-ls");
  q.addEventListener("input", () => { PAL.sec = 0; palCiz(); });
  q.addEventListener("keydown", e => {
    const n = PAL.liste.length;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (n) { PAL.sec = (PAL.sec + (e.key === "ArrowDown" ? 1 : -1) + n) % n; palSecGoster(); } }
    else if ((e.key === "Home" || e.key === "End") && e.ctrlKey) { e.preventDefault(); if (n) { PAL.sec = e.key === "Home" ? 0 : n - 1; palSecGoster(); } }
    else if (e.key === "Enter") { e.preventDefault(); palCalistir(PAL.sec); }
    else if (e.key === "Tab") e.preventDefault(); // tek odak durağı: giriş
  });
  ls.addEventListener("mousemove", e => { const li = e.target.closest("[data-i]"); if (li && +li.dataset.i !== PAL.sec) { PAL.sec = +li.dataset.i; palSecGoster(); } });
  ls.addEventListener("mousedown", e => e.preventDefault()); // odak girişte kalsın
  ls.addEventListener("click", e => { const li = e.target.closest("[data-i]"); if (li) palCalistir(+li.dataset.i); });
  d.addEventListener("click", e => { if (e.target === d) palKapat(); }); // perde tıklaması
  // Kapanış olayı sonra gelir: rota değiştiyse render odağı başlığa taşımıştır, ona dokunma.
  // Tur 27: tetikleyici kabukla yeniden çizildiyse güncel "Ara ve git" (data-pal) öğesine dönülür.
  d.addEventListener("close", () => {
    const g = PAL.geri; PAL.geri = null;
    const hedef = g?.isConnected ? g : g?.matches?.("[data-pal]") ? document.querySelector("#shell [data-pal]") : null;
    if (hedef) hedef.focus({ preventScroll: true });
    else if (!document.activeElement || document.activeElement === document.body) (document.getElementById("bar-t") || document.querySelector("main.main"))?.focus({ preventScroll: true });
  });
  return d;
}
function palCiz() {
  const d = document.getElementById("pal"), q = palNorm(d.querySelector("#pal-q").value).trim();
  const tum = palOgeler(), sorgu = q.split(/\s+/).filter(Boolean);
  // T19 P2: süzme + sıralama. Puan: ad sorguyla başlıyor 0, her sorgu sözcüğü adın bir sözcüğünün başı 1, ad içeriyor 2, yalnız açıklama 3.
  // Grup başlıkları bölünmesin diye önce en iyi puanlı grup (eşitlikte Sayfalar), grup içinde puan, eşitlikte özgün sıra.
  const puan = o => {
    const n = palNorm(o.ad), sz = n.split(/[^a-z0-9]+/).filter(Boolean);
    return n.startsWith(q) ? 0 : sorgu.every(w => sz.some(x => x.startsWith(w))) ? 1 : sorgu.every(w => n.includes(w)) ? 2 : 3;
  };
  if (sorgu.length) {
    const bul = tum.map((o, i) => ({ o, i, p: puan(o) })).filter(({ o }) => { const h = palNorm(o.ad + " " + (o.d || "")); return sorgu.every(w => h.includes(w)); });
    const enIyi = {}; bul.forEach(x => { enIyi[x.o.t] = Math.min(enIyi[x.o.t] ?? 9, x.p); });
    const gs = t => (enIyi[t] ?? 9) * 2 + (t === "rota" ? 0 : 1);
    PAL.liste = bul.sort((a, b) => gs(a.o.t) - gs(b.o.t) || a.p - b.p || a.i - b.i).map(x => x.o);
  } else PAL.liste = tum;
  if (PAL.sec >= PAL.liste.length) PAL.sec = 0;
  let onceki = "";
  htmlYaz(d.querySelector("#pal-ls"), PAL.liste.map((o, i) => {
    // Aramada sıralama grupları böler: başlık "Sayfalar"/"Eylemler"; aramasız listede menü grup adı (NAV_H)
    const gk = o.t === "rota" && !sorgu.length ? o.g : o.t;
    const bas = gk !== onceki ? `<li class="pal-h" role="presentation">${esc(o.t !== "rota" ? "Eylemler" : sorgu.length ? "Sayfalar" : NAV_H[o.g])}</li>` : "";
    onceki = gk;
    return `${bas}<li class="pal-o" role="option" id="pal-o-${i}" data-i="${i}" aria-selected="${i === PAL.sec}"><span class="pal-oi" aria-hidden="true">${ic(o.i, 16)}</span><span class="pal-ot">${esc(o.ad)}</span>${o.d ? `<span class="pal-od">${esc(o.d)}</span>` : ""}${o.t === "rota" && o.k === C.route ? `<span class="pal-or">Buradasınız</span>` : ""}</li>`;
  }).join(""));
  d.querySelector("#pal-bos").hidden = PAL.liste.length > 0;
  palSecGoster();
}
function palSecGoster() {
  const d = document.getElementById("pal"), q = d.querySelector("#pal-q");
  d.querySelectorAll(".pal-o").forEach(li => li.setAttribute("aria-selected", String(+li.dataset.i === PAL.sec)));
  const s = PAL.liste.length ? d.querySelector(`#pal-o-${PAL.sec}`) : null;
  if (s) { q.setAttribute("aria-activedescendant", s.id); s.scrollIntoView({ block: "nearest" }); } else q.removeAttribute("aria-activedescendant");
}
function palAc(geri) {
  if (!S.ben || !document.getElementById("shell")) return;
  const d = palKutu();
  if (d.open) { // çekirdek kabuğu açtı, modül şimdi geldi: yazılanı koru, listeyi çiz
    if (geri && !PAL.geri) PAL.geri = geri;
    PAL.sec = 0; palCiz();
    return;
  }
  cekmece(false);
  document.querySelectorAll("details.menu[open]").forEach(m => { m.open = false; });
  PAL.geri = document.activeElement && document.activeElement !== document.body ? document.activeElement : document.querySelector("[data-pal]");
  d.querySelector("#pal-q").value = ""; PAL.sec = 0;
  palCiz();
  d.showModal();
  d.querySelector("#pal-q").focus();
}
function palKapat() { const d = document.getElementById("pal"); if (d?.open) d.close(); }
function palCalistir(i) {
  const o = PAL.liste[i];
  if (!o) return;
  if (o.k === "cikis" || o.t === "rota") PAL.geri = null; // sayfa değişir: odak yeni sayfanın başlığına (render) gider
  palKapat();
  o.git();
}

return { palKapat, palAc };
}
