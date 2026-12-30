/* vpux214 (GX5.1 + GX3.5 kalıcı): Viral Pro › Projeler. Formun üstündeki "Projeler" düğmesi son 30 günün biten Pro videolarını
   (/gen/aivideo/pro/liste, vpux213; bitti/taslak, sayfa 30, imleçli) listeler. Video dosyası saklanmaz: "Aç" /pro/is'i okur ve sonuç
   ekranı sahne kodlarından yerelde yeniden çizer (imza eşleşmesi). Kayıt eski bir sahne kabuğuyla yapıldıysa (girdi.kabuk ≠ güncel kp)
   çizilmez, "eski sürüm" durumu gösterilir (Y6); kabuk null (vpux213 öncesi iş) ve aynı kabuğun eski v'si (kp1 v1/v2) uyumlu sayılır.
   Satır: kapak küçük resmi (liste palet taşımaz: nötr yüzey + başlığın baş harfi), iki satır başlık, meta "Hazır · İkili seç · 30 sn ·
   23.12" (+ kaynak_is zincirinden "Sürüm n" rozeti), "Aç" + Diğer (Sil). Durumlar: 3 satır iskelet (aria-busy, gizli durum duyurusu), boş
   ck-durum (tek birincil "Pro video başlat"), hata ck-durum--hata + Kod VP-LST + "Yeniden dene".
   Sil onay sormaz (geri alınabilir eylem, KIT-B:451): satır gizlenir, CK.toast "Video silindi · Geri al". Silme toast kapanınca gider
   (Kapat/Esc, yeni toast'un eskiyi atması, sayfadan çıkış: keepalive). Kit eylemli toast'u kendiliğinden kapatmaz (bilesenler.js 1.3.1):
   süre sayacı yok, Geri al kullanıcı kapatana dek durur. /pro/sil 404 = zaten silinmiş = başarı; 409 suruyor (adım kilidi) 60 sn arayla
   en çok 6 kez yeniden denenir; başka hatada satır geri gelir. Başka cihazda silinmiş iş açılırsa satır düşer, VP-404 yerine yumuşak
   bilgi cümlesi. Ekran ve sonuç yerleşimi Viral Pro arayüzünde (aivideo-pro-arayuz.js); bu dosya yalnız Projeler ekranını kurar.
   vpux34 (?v=p6; YOL vpux34-3/4): süren işler de listede (sunucu yonetmen/sahne/tur). Meta satırının başında bilgi rozeti (kit ck-rozet--bilgi):
   "Hazırlanıyor" (plan ya da sahneler) / "Kalite turları bekliyor · 2/4" (tur_no / sunucunun tur_max'ı). "Aç" sürmekte olan işi tarayıcı
   kaydından bağımsız sürdürür (o.devam(is_id) → sürücü devam; başka cihazda başlamış iş de). Diğer › Sil yalnız silinebilen işte
   (bitti/taslak/tur; sunucu SIL_DURUM): plan ya da sahneler hazırlanırken menü yok (sunucu 409 durum verirdi). Yönetmendeki işin
   başlığı henüz yok: "Yeni Pro video".
   vpux37 (?v=p8; YOL vpux3 vpux37): 'tur' işi izlenebilir (bütün sahnelerin kodu var; "Aç" sonucu hemen kurar, turlar sayfa açıkken sürer):
   rozet "İzlenebilir · kalite turu 2/3 bekliyor" (sıradaki tur = tur_no + 1 / tur_max; sonuç kartının "Kalite turları sürüyor · 2/3"
   satırıyla aynı sayım; Projeler'deyken turlar sürmez, "bekliyor" bunu söyler — inceleme 3). "Kalite kontrolünden geçti" iddiası yok.
   hata2 (?v=p9): silinen satır gizliyken Projeler'den çıkılıp dönülürse eski satır DOM'da değildir; Geri al ve silme hatası yeni
   listeyi yeniler (Geri al odağı satırın Aç'ına götürür, hata odağı kaydırmaz). */
(function (kok, fab) {
  const api = fab(kok);
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && !kok.SmcAvProProjeler) kok.SmcAvProProjeler = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const METIN = {
    tr: {
      projeler: 'Projeler', ekranAd: 'Viral Pro · Projeler', yardim: 'Son 30 günün Pro videoları. Video dosyası saklanmaz; açınca yeniden çizilir.', formaDon: 'Forma dön',
      yukleniyor: 'Projeler yükleniyor.', yuklendi: 'Projeler yüklendi: {n} video.', yuklendi1: 'Projeler yüklendi: 1 video.', bosB: 'Henüz Pro videon yok',
      bosM: 'Bitirdiğin Pro videolar 30 gün burada kalır.', bosEylem: 'Pro video başlat', hataB: 'Projeler açılamadı',
      hataM: 'Bağlantını kontrol edip yeniden dene.', hataOturum: 'Oturumun kapanmış olabilir. Sayfayı yenileyip yeniden dene.',
      hataSunucu: 'Sunucuda geçici bir sorun var. Birazdan yeniden dene.', yenidenDene: 'Yeniden dene', adYok: 'Başlıksız Pro video',
      durumHazir: 'Hazır', durumTaslak: 'Taslak', durumDnt: 'Kurala uymadı', sure: '{n} sn', surum: 'Sürüm {n}',
      ac: 'Aç', acAd: 'Aç: {ad}', aciliyor: 'Açılıyor…', diger: 'Diğer', digerAd: 'Diğer işlemler: {ad}', sil: 'Sil',
      silindi: 'Video silindi.', geriAl: 'Geri al', geriAlindi: 'Video geri geldi.', silHata: 'Video silinemedi. Yeniden dene.',
      yok: 'Bu video artık yok; başka bir cihazda silinmiş olabilir.', acHata: 'Video açılamadı. Yeniden dene.',
      eskiB: 'Bu video eski bir sürümle yapıldı; yeniden çizilemiyor', eskiM: 'Aynı konuyla yeni bir Pro video başlatabilirsin.', eskiEylem: 'Pro video başlat',
      yeniB: 'Bu video daha yeni bir sürümle yapıldı', yeniM: 'Sayfayı yenileyince açabilirsin.', yenile: 'Sayfayı yenile',
      projelereDon: 'Projelere dön', dahaFazla: 'Daha fazla göster', dahaHata: 'Diğer videolar yüklenemedi. Yeniden dene.',
      durumHazirlik: 'Hazırlanıyor', durumTur: 'İzlenebilir · kalite turu {n}/{m} bekliyor', durumTurSayisiz: 'İzlenebilir · kalite turları bekliyor', adPlan: 'Yeni Pro video',
    },
    en: {
      projeler: 'Projects', ekranAd: 'Viral Pro · Projects', yardim: 'Pro videos from the last 30 days. Video files aren’t stored; they’re redrawn when you open them.', formaDon: 'Back to the form',
      yukleniyor: 'Loading projects.', yuklendi: 'Projects loaded: {n} videos.', yuklendi1: 'Projects loaded: 1 video.', bosB: 'No Pro videos yet',
      bosM: 'Pro videos you finish stay here for 30 days.', bosEylem: 'Start a Pro video', hataB: 'Could not load projects',
      hataM: 'Check your connection and try again.', hataOturum: 'You may have been signed out. Reload the page and try again.',
      hataSunucu: 'Something went wrong on our side. Try again in a moment.', yenidenDene: 'Try again', adYok: 'Untitled Pro video',
      durumHazir: 'Ready', durumTaslak: 'Draft', durumDnt: 'Didn’t pass checks', sure: '{n} s', surum: 'Version {n}',
      ac: 'Open', acAd: 'Open: {ad}', aciliyor: 'Opening…', diger: 'More', digerAd: 'More actions: {ad}', sil: 'Delete',
      silindi: 'Video deleted.', geriAl: 'Undo', geriAlindi: 'Video restored.', silHata: 'Could not delete the video. Try again.',
      yok: 'This video no longer exists; it may have been deleted on another device.', acHata: 'Could not open the video. Try again.',
      eskiB: 'This video was made with an older version and can’t be redrawn', eskiM: 'You can start a new Pro video on the same topic.', eskiEylem: 'Start a Pro video',
      yeniB: 'This video was made with a newer version', yeniM: 'Reload the page to open it.', yenile: 'Reload page',
      projelereDon: 'Back to projects', dahaFazla: 'Show more', dahaHata: 'More videos could not load. Try again.',
      durumHazirlik: 'Preparing', durumTur: 'Ready to watch · quality round {n}/{m} pending', durumTurSayisiz: 'Ready to watch · quality rounds pending', adPlan: 'New Pro video',
    },
  };
  const AY = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const IS_RE = /^[0-9a-f]{32}$/, KOD_RE = /^[a-z][a-z0-9_]{0,31}$/;
  const KABUK_RE = /kp([0-9]{1,2})\?v=([0-9]{1,4})$/;
  const SIL_DENE = 6, SIL_ARA = 60 * 1000;   // vpux213 c: 409 suruyor (PRO_KILIT_MS 300 sn) → 60 sn arayla en çok 6 deneme
  const f = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => (o && o[k] != null ? String(o[k]) : ''));

  /* Y6/d: kabuk uyumu. Kayıt "kp1?v=2" | null; güncel = SmcAvPro.KAYNAK (…/kp1?v=2). null → vpux213 öncesi iş (kp1) → uyumlu; aynı kp'nin
     eşit/eski v'si uyumlu (v1/v2 aynı sahne API'si); kayıt daha yeniyse 'yeni' (sayfa eski: yenile); başka/eski kp ya da okunamayan → 'eski' */
  function kabukUyum(kabuk, kaynak) {
    if (kabuk == null || kabuk === '') return 'uyumlu';
    const k = KABUK_RE.exec(String(kabuk)), g = KABUK_RE.exec(String(kaynak || ''));
    if (!k || !g) return 'eski';
    const km = Number(k[1]), kv = Number(k[2]), gm = Number(g[1]), gv = Number(g[2]);
    if (km === gm) return kv <= gv ? 'uyumlu' : 'yeni';
    return km > gm ? 'yeni' : 'eski';
  }
  /* GX3.5: sürüm = kaynak_is zincirinin uzunluğu + 1 (revize ve ücretsiz tekrar). Zincirin halkası listede yoksa (30 günü geçti / silindi)
     yine bir sürüm sayılır; döngüye karşı korumalı */
  function surumNo(x, harita) {
    let n = 1, k = x && x.kaynak_is;
    const gor = {};
    while (typeof k === 'string' && k && !gor[k] && n < 99) {
      gor[k] = 1; n++;
      const y = harita && harita[k];
      k = y ? y.kaynak_is : null;
    }
    return n;
  }
  /* tarih: TR "23.12", EN "Dec 23"; başka yıl TR "23.12.2025", EN "Dec 23, 2025" (yerel saat) */
  function tarihYaz(ms, EN, simdi) {
    const t = new Date(Number(ms)), b = new Date(Number(simdi) || Date.now());
    if (!Number.isFinite(t.getTime())) return '';
    const g = t.getDate(), a = t.getMonth(), y = t.getFullYear(), ayni = y === b.getFullYear();
    if (EN) return AY[a] + ' ' + g + (ayni ? '' : ', ' + y);
    return String(g).padStart(2, '0') + '.' + String(a + 1).padStart(2, '0') + (ayni ? '' : '.' + y);
  }
  /* satır biçimi: proje (planın biçimi) yoksa girdi; Otomatik girdi + plansız → biçimsiz */
  function satirBicim(x) {
    if (x && typeof x.proje_bicim === 'string' && KOD_RE.test(x.proje_bicim)) return x.proje_bicim;
    return x && typeof x.bicim === 'string' && x.bicim !== 'oto' && KOD_RE.test(x.bicim) ? x.bicim : '';
  }
  /* vpux34: süren iş (sunucu ACIK_DURUM) ve silinebilen iş (sunucu SIL_DURUM; parite testi) */
  const SUREN = ['yonetmen', 'sahne', 'tur'], SILINIR = ['bitti', 'taslak', 'tur'];
  const surenMi = x => !!x && SUREN.indexOf(x.durum) >= 0;
  /* süren işin rozeti: tur → "İzlenebilir · kalite turu n/m bekliyor" (vpux37; n = sıradaki tur, m sunucudan, yoksa sayısız), plan/sahne → "Hazırlanıyor" */
  function surenEtiket(x, EN, turMax) {
    const M = METIN[EN ? 'en' : 'tr'];
    if (!surenMi(x)) return '';
    if (x.durum !== 'tur') return M.durumHazirlik;
    const m = Number(turMax), n = Math.max(1, Math.min((Number(x.tur_no) || 0) + 1, m || 0));   // vpux37 inceleme 3: sıradaki tur (kartla aynı)
    return Number.isInteger(m) && m > 0 ? f(M.durumTur, { n, m }) : M.durumTurSayisiz;
  }
  function metaParca(x, EN, bicimAdi, simdi) {
    const M = METIN[EN ? 'en' : 'tr'], p = [];
    if (!surenMi(x)) p.push(x.durum === 'taslak' ? (x.taslak_neden === 'denetim' ? M.durumDnt : M.durumTaslak) : M.durumHazir);   // süren: rozet ayrı (surenEtiket)
    const b = satirBicim(x);
    if (b) p.push(typeof bicimAdi === 'function' ? bicimAdi(b) : b);
    if (Number(x.sure) > 0) p.push(f(M.sure, { n: Math.round(Number(x.sure)) }));
    const t = tarihYaz(x.olusturma, EN, simdi);
    if (t) p.push(t);
    return p;
  }
  const adYaz = (x, EN) => (x && typeof x.baslik === 'string' && x.baslik.trim() ? x.baslik.trim()
    : METIN[EN ? 'en' : 'tr'][x && x.durum === 'yonetmen' ? 'adPlan' : 'adYok']);

  /* o = { w, d, EN, surucu, kaynak, el, dugme, durum, duyur, odak(el), kimlik, bicimAdi, temizle, govde, baslikYaz(x), ac(sonuc), forma(),
           yeni(), devam(is_id) (vpux34) }: arayüz (aivideo-pro-arayuz.js) yardımcıları; ekranı arayüzün temizle()'sinden sonra govde'ye kurar */
  function kur(o) {
    const { w, d, EN, surucu } = o;
    const M = METIN[EN ? 'en' : 'tr'];
    const bekleyen = new Map();   // silinmek üzere gizlenen işler: is_id → { x, li, t, mo, deneme, gidiyor, zaman }
    let ekran = null, sonAcilan = null, simdi = () => Date.now();
    /* inceleme 1: ekran hâlâ Projeler mi (forma/sonuca geçiş PJ.kapat çağırmasa da kök DOM'dan kalkar): geç liste/açma yanıtı formda
       duyuru yapmaz, durum kutusu kurup formun odak hedefini ezmez */
    const etkin = e => !!e && ekran === e && !!e.kok.isConnected;

    function toastAc(metin, s) {
      const ck = w.ck;
      if (!ck || typeof ck.toast !== 'function') { o.duyur(metin); return null; }
      try { return ck.toast(Object.assign({ metin }, s || {})); } catch (e) { o.duyur(metin); return null; }
    }
    /* gizlenen satır aynı listede geri gelir; "henüz projen yok" kutusu açıksa kapanır (hata kutusuna dokunulmaz) */
    function satirGeri(li) {
      li.hidden = false;
      const k = ekran && ekran.durumK;
      if (k && !k.classList.contains('ck-durum--hata')) { k.hidden = true; k.textContent = ''; }
    }
    /* hata4: silme gitmedi ve satır eski ekranda kaldı. Liste baştan yüklenmez (yüklü sayfalar, kaydırma, odak yerinde kalır, ek istek yok):
       satır sunucu sırasındaki yerine (olusturma, sonra is_id; ikisi de azalan) girer. Henüz yüklenmemiş sayfadaysa o sayfayla gelir. */
    const sonra = (a, b) => a.olusturma < b.olusturma || (a.olusturma === b.olusturma && a.is_id < b.is_id);
    function yerlestir(x) {
      const e = ekran;
      if (e.ul.hasAttribute('aria-busy')) return;   // ilk sayfa yolda: yanıtıyla gelir
      if (e.durumK.classList.contains('ck-durum--hata')) { yukle(null, false, null); return; }
      if (e.ul.querySelector('[data-is="' + x.is_id + '"]')) return;
      const im = /^(\d+)_(.+)$/.exec(e.imlec || '');
      if (im && sonra(x, { olusturma: Number(im[1]), is_id: im[2] })) return;
      e.harita[x.is_id] = x;
      const li = satir(x, e.harita), hepsi = Array.from(e.ul.querySelectorAll('.avp-proje'));
      const ref = hepsi.find(y => { const z = e.harita[y.getAttribute('data-is')]; return !!z && sonra(z, x); }) || null;
      /* görünen ilk satır (ya da odaktaki) yerinde kalsın: üste giren satırın boyu kadar kaydırılır (tarayıcı kendi sabitlediyse fark 0) */
      const kutu = y => (typeof y.getBoundingClientRect === 'function' ? y.getBoundingClientRect() : { top: 0, bottom: 0 });
      const sabit = hepsi.find(y => !y.hidden && (y.contains(d.activeElement) || kutu(y).bottom > 0)), ust = sabit ? kutu(sabit).top : 0;
      e.ul.insertBefore(li, ref);
      satirGeri(li);
      if (w.ck && typeof w.ck.baslat === 'function') { try { w.ck.baslat(e.ul); } catch (_) { /* kit */ } }
      const fark = sabit ? kutu(sabit).top - ust : 0;
      if (fark && typeof w.scrollBy === 'function') w.scrollBy(0, fark);
    }
    function silGonder(id, keepalive) {
      const s = bekleyen.get(id);
      if (!s || s.gidiyor) return;
      s.gidiyor = true;
      if (s.mo) { s.mo.disconnect(); s.mo = null; }
      let istek;   // eşzamanlı çağrı: sayfadan çıkışta (pagehide) keepalive isteği sayfa kapanmadan yola çıkar
      try { istek = Promise.resolve(surucu.sil(id, keepalive ? { keepalive: true } : undefined)); } catch (e) { istek = Promise.reject(e); }
      istek.then(() => {
        bekleyen.delete(id);
        if (s.li && s.li.parentNode) s.li.parentNode.removeChild(s.li);
        if (ekran && ekran.ul.isConnected && !ekran.ul.querySelector('.avp-proje:not([hidden])') && !ekran.imlec && ekran.durumK.hidden) bosGoster(true);
      }, e => {
        s.gidiyor = false;
        if (keepalive) return;
        if (e && e.kod === 'suruyor' && s.deneme < SIL_DENE) { s.deneme++; s.zaman = w.setTimeout(() => silGonder(id), SIL_ARA); return; }
        const x = s.x;
        bekleyen.delete(id);
        if (s.li && s.li.isConnected) satirGeri(s.li);
        else if (etkin(ekran)) yerlestir(x);   // hata2: ekrandan çıkılıp dönülmüş, satır eski listede kaldı
        toastAc(M.silHata, { tur: 'hata' });
      });
    }
    function sil(x, li, donus) {
      const id = x.is_id;
      if (bekleyen.has(id)) return;
      const s = { x, li, t: null, mo: null, deneme: 0, gidiyor: false, zaman: null };
      bekleyen.set(id, s);
      li.hidden = true;
      /* odak gizlenen satırda kalmaz: sonraki (yoksa önceki) satırın Aç'ı, o da yoksa başlık */
      const sira = Array.from(ekran.ul.querySelectorAll('.avp-proje:not([hidden]) .avp-proje-ac'));
      const sonraki = sira.find(b => li.compareDocumentPosition(b) & 4) || sira[sira.length - 1] || ekran.baslik;
      if (sonraki && typeof sonraki.focus === 'function') sonraki.focus();
      if (!sira.length && !ekran.imlec) bosGoster(true);
      const t = toastAc(M.silindi, { eylem: M.geriAl, odakGeri: sonraki || donus, eylemFn: () => {
        if (bekleyen.get(id) !== s || s.gidiyor) return;
        bekleyen.delete(id);
        if (s.mo) s.mo.disconnect();
        if (s.zaman) w.clearTimeout(s.zaman);
        if (li.isConnected) {
          satirGeri(li);
          const b = li.querySelector('.avp-proje-ac');
          if (b) b.focus();
        } else if (etkin(ekran)) yukle(null, false, id);   // hata2: Projeler'den çıkılıp dönülmüş, satır yeni listede yok
        o.duyur(M.geriAlindi);
      } });
      s.t = t;
      if (!t) { silGonder(id); return; }   // kit yoksa geri al yok: hemen gider
      const te = t.el, MO = w.MutationObserver;
      if (te && typeof MO === 'function') {   // kit toast'u kapanırken data-cikis koyar ve öğeyi kaldırır (Yeni Pro video toast'uyla aynı)
        s.mo = new MO(() => { if (bekleyen.get(id) === s && (!te.isConnected || te.hasAttribute('data-cikis'))) silGonder(id); });
        s.mo.observe(te, { attributes: true, attributeFilter: ['data-cikis'] });
        if (te.parentNode) s.mo.observe(te.parentNode, { childList: true });
      }
    }
    if (typeof w.addEventListener === 'function') w.addEventListener('pagehide', () => { bekleyen.forEach((s, id) => { if (!s.gidiyor) silGonder(id, true); }); });

    function digerMenu(x, ad, li, ac) {
      const k = o.el('div', 'ck-acilir avp-proje-diger'), b = o.dugme(M.diger, 'btn-hafif btn-kucuk avp-proje-diger-ac');
      const p = o.el('div', 'ck-acilir__panel'), ul = o.el('ul', 'ck-acilir__liste'), i = o.el('li');
      p.id = o.kimlik('pd'); p.hidden = true;
      b.setAttribute('data-ck-acilir', ''); b.setAttribute('data-ck-acilir-liste', ''); b.setAttribute('aria-controls', p.id);
      b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', f(M.digerAd, { ad }));
      const s = o.el('button', 'ck-acilir__oge ck-acilir__oge--tehlike avp-proje-sil', M.sil);   // kit menü öğesi (SMC .btn değil)
      s.type = 'button'; s.addEventListener('click', () => sil(x, li, ac));
      i.appendChild(s); ul.appendChild(i); p.appendChild(ul); k.appendChild(b); k.appendChild(p);
      return k;
    }
    function satir(x, harita) {
      const ad = adYaz(x, EN), li = o.el('li', 'avp-proje');
      li.setAttribute('data-is', x.is_id);
      const kp = o.el('span', 'avp-proje-kapak'), hf = o.el('span', 'avp-proje-harf', Array.from(ad)[0].toLocaleUpperCase(EN ? 'en' : 'tr'));
      kp.setAttribute('aria-hidden', 'true'); kp.appendChild(hf); li.appendChild(kp);
      const bi = o.el('div', 'avp-proje-bilgi'), ap = o.el('p', 'avp-proje-ad', ad), mt = o.el('p', 'avp-proje-meta');
      ap.id = o.kimlik('pa'); mt.id = o.kimlik('pm');
      const se = surenEtiket(x, EN, ekran && ekran.turMax);
      if (se) mt.appendChild(o.el('span', 'ck-rozet ck-rozet--bilgi avp-proje-suren', se));   // vpux34: süren işin durumu
      metaParca(x, EN, o.bicimAdi, simdi()).forEach((t, i) => { if (i || se) mt.appendChild(o.el('span', 'avp-proje-ayrac', ' · ')).setAttribute('aria-hidden', 'true'); mt.appendChild(o.el('span', null, t)); });
      const n = surumNo(x, harita);
      if (n > 1) mt.appendChild(o.el('span', 'ck-rozet avp-proje-surum', f(M.surum, { n })));
      bi.appendChild(ap); bi.appendChild(mt); li.appendChild(bi);
      const ey = o.el('div', 'avp-proje-eylem');
      const ac = o.dugme(M.ac, 'btn-cizgi btn-kucuk avp-proje-ac', () => projeAc(x, ac));
      ac.setAttribute('aria-label', f(M.acAd, { ad })); ac.setAttribute('aria-describedby', mt.id);
      ey.appendChild(ac);
      if (SILINIR.indexOf(x.durum) >= 0) ey.appendChild(digerMenu(x, ad, li, ac));   // vpux34: plan/sahne hazırlanırken silinmez
      li.appendChild(ey);
      return li;
    }
    function iskelet(ul) {
      ul.textContent = ''; ul.setAttribute('aria-busy', 'true');
      for (let i = 0; i < 3; i++) {
        const li = o.el('li', 'avp-proje avp-proje-isk'), bi = o.el('div', 'avp-proje-bilgi');
        li.setAttribute('aria-hidden', 'true');
        li.appendChild(o.el('span', 'ck-iskelet avp-proje-kapak'));
        bi.appendChild(o.el('span', 'ck-iskelet ck-iskelet--metin ck-iskelet--w80'));
        bi.appendChild(o.el('span', 'ck-iskelet ck-iskelet--metin ck-iskelet--w60'));
        li.appendChild(bi); li.appendChild(o.el('span', 'ck-iskelet avp-proje-isk-dugme'));
        ul.appendChild(li);
      }
    }
    function bosGoster(sessiz) {
      if (!ekran) return;
      const k = ekran.durumK;
      k.textContent = ''; k.className = 'ck-durum avp-proje-durum'; k.hidden = false;
      const hb = o.el('h3', 'ck-durum__baslik', M.bosB);
      hb.tabIndex = -1;
      k.appendChild(hb); k.appendChild(o.el('p', 'ck-durum__metin', M.bosM));
      const e = o.el('div', 'ck-durum__eylem'), b = o.dugme(M.bosEylem, 'btn-ana', () => o.forma(true));
      b.setAttribute('data-birincil', '');
      e.appendChild(b); k.appendChild(e);
      if (!sessiz) o.duyur(M.bosB + '. ' + M.bosM);
    }
    /* inceleme 9: ağ kopması bağlantı der; 401/403 oturum; sunucu (5xx, migration_pending) "şu an" — bağlantı suçlanmaz */
    function hataMetin(h) {
      const n = Number(h && h.http) || 0;
      if (h && (h.kod === 'login_required' || h.kod === 'email_unverified' || n === 401 || n === 403)) return M.hataOturum;
      return n >= 500 || (h && (h.kod === 'migration_pending' || h.kod === 'server')) ? M.hataSunucu : M.hataM;
    }
    /* inceleme 3: kutu rolsüz (role=alert yok); cümle yalnız duyur() ile bir kez okunur (surumEkrani kalıbı) */
    function hataGoster(h, metin) {
      const k = o.durum('hata', { baslik: M.hataB, metin, http: h && h.http }, 'liste', [{ x: M.yenidenDene, sinif: 'btn-cizgi', fn: () => yukle(null, true) }], true);
      k.className += ' avp-proje-durum';
      ekran.durumK.replaceWith(k); ekran.durumK = k;
      return k;
    }
    function ekle(isler, odakIlk) {
      const harita = ekran.harita;
      isler.forEach(x => { harita[x.is_id] = x; });
      let ilk = null;
      isler.forEach(x => {
        if (bekleyen.has(x.is_id) || ekran.ul.querySelector('[data-is="' + x.is_id + '"]')) return;
        const li = satir(x, harita);
        ekran.ul.appendChild(li);
        if (!ilk) ilk = li;
      });
      if (w.ck && typeof w.ck.baslat === 'function') { try { w.ck.baslat(ekran.ul); } catch (e) { /* kit */ } }
      if (odakIlk && ilk) { const b = ilk.querySelector('.avp-proje-ac'); if (b) b.focus(); }
    }
    /* hedef (hata2): verilmezse ekran açılışı / yeniden dene. Kimlik: geri alınan satır, yüklenince Aç'ı odaklanır (ilk sayfada yoksa başlık).
       null: silme gitmedi ve liste hata kutusunda (satırlar ekrandaysa liste yenilenmez, bkz. yerlestir); satır sessizce geri gelir; odak yalnız yenilenen listenin içindeyse aynı satıra döner */
    function yukle(imlec, yeniden, hedef) {
      const e = ekran, daha = !!imlec, sessiz = hedef !== undefined, a = sessiz ? d.activeElement : null;
      const icte = !!a && (e.ul.contains(a) || e.durumK.contains(a) || a === e.daha);
      const oSatir = icte && e.ul.contains(a) ? a.closest('.avp-proje') : null;
      const odakId = hedef || (oSatir && oSatir.getAttribute('data-is')) || '';
      const odakla = () => {
        const s = d.activeElement;
        if (!hedef && !(icte && (!s || s === d.body || !s.isConnected))) return;
        o.odak((odakId && e.ul.querySelector('[data-is="' + odakId + '"] .avp-proje-ac')) || e.baslik);
      };
      if (!daha) {
        iskelet(e.ul); e.daha.hidden = true;
        if (e.durumK.classList.contains('ck-durum--hata')) { const k = o.el('div', 'avp-proje-durum'); e.durumK.replaceWith(k); e.durumK = k; }
        e.durumK.hidden = true; e.durumK.textContent = '';
        if (!sessiz) o.duyur(M.yukleniyor);
      } else { e.daha.setAttribute('aria-disabled', 'true'); e.daha.setAttribute('aria-busy', 'true'); }
      const no = ++e.no;
      return Promise.resolve().then(() => surucu.liste(imlec || undefined)).then(r => {
        if (!etkin(e) || no !== e.no) return;
        if (!daha) { e.ul.removeAttribute('aria-busy'); e.ul.textContent = ''; e.harita = {}; }
        e.daha.removeAttribute('aria-disabled'); e.daha.removeAttribute('aria-busy');
        const isler = r.isler.filter(x => !bekleyen.has(x.is_id));
        e.imlec = r.imlec;
        if (Number(r.tur_max) > 0) e.turMax = Number(r.tur_max);   // vpux34: rozetteki n/m
        ekle(isler, daha);
        e.daha.hidden = !r.imlec;
        if (!daha && !e.ul.querySelector('.avp-proje')) { bosGoster(); if (sessiz) odakla(); return; }
        if (sessiz) { odakla(); return; }
        if (!daha) {
          const n = e.ul.querySelectorAll('.avp-proje').length;
          o.duyur(n === 1 ? M.yuklendi1 : f(M.yuklendi, { n }));
          const geri = sonAcilan && e.ul.querySelector('[data-is="' + sonAcilan + '"] .avp-proje-ac');
          if (geri) o.odak(geri); else if (yeniden) o.odak(e.baslik);
        }
      }, h => {
        if (!etkin(e) || no !== e.no) return;
        e.daha.removeAttribute('aria-disabled'); e.daha.removeAttribute('aria-busy');
        if (daha) { toastAc(M.dahaHata, { tur: 'hata' }); return; }
        e.ul.removeAttribute('aria-busy'); e.ul.textContent = '';
        const hm = hataMetin(h), k = hataGoster(h, hm);
        o.duyur(M.hataB + '. ' + hm);
        const hb = k.querySelector('.ck-durum__baslik');
        if ((yeniden || hedef) && hb) o.odak(hb); else if (sessiz) odakla();
      });
    }
    /* ekran: üstte "‹ Forma dön" (btn-metin), görünür h3 "Projeler" (odak; gizli h2 "Viral Pro · Projeler": aynı ad iki kez okunmaz), yardım satırı; liste; durum kutusu; "Daha fazla göster" */
    function goster() {
      o.temizle();
      o.baslikYaz(M.ekranAd);
      const k = o.el('section', 'avp-projeler'), ub = o.el('div', 'avp-projeler-bas');
      const gd = o.dugme(M.formaDon, 'btn-metin avp-geri-git', () => o.forma(false));
      const h = o.el('h3', 'avp-projeler-baslik', M.projeler), yd = o.el('p', 'ck-yardim avp-projeler-yardim', M.yardim);
      h.id = o.kimlik('pj'); h.tabIndex = -1; k.setAttribute('aria-labelledby', h.id);
      ub.appendChild(gd); ub.appendChild(h); ub.appendChild(yd); k.appendChild(ub);
      const ul = o.el('ul', 'avp-projeler-liste'), dk = o.el('div', 'avp-proje-durum');
      ul.setAttribute('aria-labelledby', h.id); dk.hidden = true;
      const daha = o.dugme(M.dahaFazla, 'btn-cizgi avp-proje-daha', () => { if (!daha.hasAttribute('aria-disabled') && ekran && ekran.imlec) yukle(ekran.imlec); });
      daha.hidden = true;
      k.appendChild(ul); k.appendChild(dk); k.appendChild(daha);
      o.govde.appendChild(k);
      ekran = { kok: k, ul, durumK: dk, daha, baslik: h, harita: {}, imlec: null, no: 0, turMax: 0 };
      o.odak(h);
      yukle(null, false);
    }
    /* eski/yeni sürüm: çizilmez. Dönüş tek: üstte "‹ Projelere dön" (btn-metin). Video adı kutunun üstünde (hangi video, bağlam).
       Kutunun tek eylemi metnin söylediği çare: eski → "Pro video başlat" (form, istem odakta), yeni → "Sayfayı yenile"; ikisi de sayfadaki
       tek birincil (inceleme 4) */
    function surumEkrani(x, tur) {
      o.temizle();
      o.baslikYaz(M.ekranAd);
      const k = o.el('section', 'avp-projeler avp-proje-eski'), dn = o.dugme(M.projelereDon, 'btn-metin avp-geri-git', () => goster());
      k.appendChild(dn);
      k.appendChild(o.el('p', 'avp-proje-eski-ad', adYaz(x, EN)));
      const ey = tur === 'yeni'
        ? [{ x: M.yenile, sinif: 'btn-ana', birincil: true, fn: () => { try { w.location.reload(); } catch (e) { /* yok */ } } }]
        : [{ x: M.eskiEylem, sinif: 'btn-ana', birincil: true, fn: () => o.forma(true) }];
      /* eski sürüm uyarı tonunda (çizilemez); yeni sürüm nötr bilgi (sorun yok, sayfa eski) */
      const u = o.durum(tur === 'yeni' ? 'bilgi' : 'uyari', { baslik: tur === 'yeni' ? M.yeniB : M.eskiB, metin: (tur === 'yeni' ? M.yeniM : M.eskiM) }, null, ey, true);
      u.className += ' avp-proje-surum-kutu';
      k.appendChild(u);
      o.govde.appendChild(k);
      const hb = u.querySelector('.ck-uyari__baslik');
      if (hb) o.odak(hb);
      o.duyur((tur === 'yeni' ? M.yeniB + '. ' + M.yeniM : M.eskiB + '. ' + M.eskiM));
    }
    function projeAc(x, b) {
      if (b.hasAttribute('aria-disabled')) return;
      sonAcilan = x.is_id;
      const u0 = kabukUyum(x.kabuk, o.kaynak);
      if (u0 !== 'uyumlu') { surumEkrani(x, u0); return; }
      b.setAttribute('aria-disabled', 'true'); b.setAttribute('aria-busy', 'true'); b.textContent = M.aciliyor;
      const e = ekran;
      const birak = () => { b.removeAttribute('aria-disabled'); b.removeAttribute('aria-busy'); b.textContent = M.ac; };
      Promise.resolve().then(() => surucu.sonuc(x.is_id)).then(r => {
        if (!etkin(e) || !b.isConnected) return;
        birak();
        /* vpux34: süren iş (plan/sahne/kalite turları) → sürücü devam akışı (bekleme ekranı; tarayıcı kaydından bağımsız). Sunucu işi bu
           okumada arızayla kapattıysa (bayat yönetmen) aynı akış hata ekranını kurar; sürücü işi kayda yazmaz (inceleme 1). Eski arayüzde kanca yok */
        if (r && r.bitmedi && typeof o.devam === 'function') { ekran = null; o.devam(x.is_id); return; }
        if (!r || r.bitmedi) { toastAc(M.acHata, { tur: 'hata' }); return; }
        const u = kabukUyum(r.kabuk_surum !== undefined ? r.kabuk_surum : x.kabuk, o.kaynak);
        if (u !== 'uyumlu') { surumEkrani(x, u); return; }
        ekran = null;
        o.ac(Object.assign({}, r, { liste_baslik: x.baslik, liste_surum: surumNo(x, e.harita) }));   // vpux210 inceleme 4: sonuçtaki sürüm seçici aynı numarayla sürer
      }, h => {
        if (!etkin(e)) return;
        birak();
        if (h && h.kod === 'not_found') {   // vpux213 b: başka cihazda silinmiş: VP-404 değil, yumuşak bilgi
          const li = b.closest('.avp-proje');
          const sira = Array.from(e.ul.querySelectorAll('.avp-proje:not([hidden]) .avp-proje-ac')).filter(z => z !== b);
          const sonraki = sira.find(z => li.compareDocumentPosition(z) & 4) || sira[sira.length - 1] || e.baslik;
          if (li && li.parentNode) li.parentNode.removeChild(li);
          if (typeof surucu.unut === 'function') surucu.unut(x.is_id);
          if (sonraki) sonraki.focus();
          if (!sira.length && !e.imlec) bosGoster(true);
          toastAc(M.yok, { tur: 'bilgi' });
          return;
        }
        toastAc(M.acHata, { tur: 'hata' });
      });
    }
    return {
      goster, M,
      kapat() { ekran = null; },
      _bekleyen: bekleyen,
      _saat(fn) { simdi = fn; },
    };
  }

  return Object.freeze({ METIN, kabukUyum, surumNo, tarihYaz, satirBicim, metaParca, adYaz, surenMi, surenEtiket, SUREN, SILINIR, SIL_DENE, SIL_ARA, kur });
});
