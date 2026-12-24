/* vpux215 (GX1.1, GX5.2, GX5.3): Viral Pro sonucu › "Bu videoyla devam et" + Diğer › "Kütüphane’ye kaydet" (window.SmcAvProDevam).
   Grup: sağ sütunda "Bu video nasıl?" ile "Değiştirmek ister misin?" arasında h3 "Bu videoyla devam et" (YOL §2-4 sıra). Bu fazda tek satır
   "Editör’de düzenle" (btn-cizgi, 44 px) + altında tek satır açıklama. Amber yalnız İndir'de kalır.
   Editör aktarımı AI Video'nunkiyle aynı modül (aivideo-editore.js kur(); içi değişmez): dışa aktarılan MP4 Kütüphane'ye yüklenir, her sahne
   o videonun kendi aralığı olarak ayrı Editör klibi olur, /editor?proje=<id> açılır. Onay penceresi metni aynen (AI Video ile ortak). Erişim
   smcHak.editor {acik, kilit}: kilitliyse "Pro" rozetli fiyat bağlantısı, ikisi de değilse grup gizli (Viral bayrağı / kilitliMi'ye dokunulmaz).
   Uyarlayıcı: Pro sahnesi (kod + süre) → { satirlar: [sahnenin metinleri] } (metin proje.sahneler'den, sahne kimliğiyle; 'not' rolü atlanır);
   kareler sonuç ekranındaki zamanla() ile aynı kural (sahne süresi yoksa 3 sn, en az 0,1 sn), fps dışa aktarımla aynı (30).
   Video İndir'in hazırladığı videodur: hazırlık arayüzün İndir ilerleme alanında görünür (hazir video ikinci kez kodlanmaz).
   Kütüphane'ye kaydet: MP4 (webm yedeği) varlik.js yukle() ile; ad proje.baslik (+ uzantı), etiket "Viral Pro" (Kütüphane'de kaynak rozeti;
   varlik.js etiketAyir küçük harfe çevirir). Küçük resim Kütüphane'nin kendi kuralıyla videonun ilk saniyesinden (kapak karesiyle aynı an); ikinci
   dosya yüklenmez (kota). Menü öğesi sürerken aria-busy + aria-disabled; bitti: kit toast "Kütüphane’ye kaydedildi." + "Aç"; hata (kota dahil):
   kit ck-uyari, başlık "Kütüphane’ye kaydedilemedi", altında Kütüphane'nin kendi metni (varlik.js hataMesaj; kota dolu ve dosya sınırı metinleri
   aynen; ağ ve genel hatada bu modülün samimi cümlesi), kotada "Kütüphane’yi aç", dosya sınırında eylem yok (aynı dosya yine aşar), diğerinde
   "Yeniden dene". Kutu rolsüz; başlık + metin panelin canlı bölgesinden (duyur) bir kez okunur. Aynı video ikinci kez yüklenmez. Öğe yalnız Kütüphane bu hesapta açıkken görünür (smcHak.kutuphane / smc-kutuphane '1').
   DOM yalnız createElement/textContent/setAttribute; satır içi stil yok. Saf yardımcılar (filmYap, kareler, toplamSn, kutuphaneAd, kotaMi, boyutMu,
   sahneMetni) DOM'suz; Node testi require eder. */
(function (kok, fab) {
  const api = fab(kok);
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && !kok.SmcAvProDevam) kok.SmcAvProDevam = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const METIN = {
    tr: {
      devamBaslik: 'Bu videoyla devam et', kutuphane: 'Kütüphane’ye kaydet', kutHazirla: 'Video hazırlanıyor; bitince Kütüphane’ye kaydedilecek.',
      kutYukle: 'Kütüphane’ye kaydediliyor… %{y}', kutTamam: 'Kütüphane’ye kaydedildi.', kutZaten: 'Bu video Kütüphane’nde zaten kayıtlı.', ac: 'Aç',
      kutVazgecti: 'Video hazırlanmadı; Kütüphane’ye kaydedilmedi.', kutAc: 'Kütüphane’yi aç', yenidenDene: 'Yeniden dene',
      ag: 'Bağlantı kurulamadı; tekrar dene.', genel: 'Bir sorun çıktı; biraz sonra tekrar dene.', kutHata: 'Kütüphane’ye kaydedilemedi',
      kutHataDuyur: 'Kütüphane’ye kaydedilemedi. {m}', etiket: 'Viral Pro', adYok: 'Viral Pro videosu',
    },
    en: {
      devamBaslik: 'Continue with this video', kutuphane: 'Save to Library', kutHazirla: 'Preparing the video; it will be saved to your Library when done.',
      kutYukle: 'Saving to your Library… {y}%', kutTamam: 'Saved to your Library.', kutZaten: 'This video is already in your Library.', ac: 'Open',
      kutVazgecti: 'The video wasn’t prepared; nothing was saved to your Library.', kutAc: 'Open Library', yenidenDene: 'Try again',
      ag: 'Could not connect; try again.', genel: 'Something went wrong; try again in a moment.', kutHata: 'Couldn’t save to your Library',
      kutHataDuyur: 'Couldn’t save to your Library. {m}', etiket: 'Viral Pro', adYok: 'Viral Pro video',
    },
  };
  const ORAN = '9:16', FPS = 30, AD_MAX = 80, VARLIK_V = 'f1';
  const f = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => (o && o[k] != null ? String(o[k]) : ''));
  const kisalt = (s, n) => { const a = Array.from(String(s == null ? '' : s).replace(/\s+/g, ' ').trim()); return a.length > n ? a.slice(0, n - 1).join('').trim() + '…' : a.join(''); };
  const sureSn = s => Math.max(0.1, Number(s && s.sure) || 3);   // aivideo-pro-arayuz.js zamanla() ile aynı kural

  /* Proje sahnesinin ekranda okunan metinleri (rol 'not' hariç), tek satır */
  function sahneMetni(ps) {
    const m = ps && Array.isArray(ps.metinler) ? ps.metinler : [];
    return m.filter(x => x && x.rol !== 'not' && typeof x.metin === 'string' && x.metin.trim()).map(x => x.metin.replace(/\s+/g, ' ').trim()).join(' ');
  }
  /* filmYap(proje, L, yedek) → aivideo-editore.js editorJson'un beklediği { baslik, sahneler: [{ satirlar }] } (sahne sırası = L) */
  function filmYap(proje, L, yedek) {
    const p = proje && typeof proje === 'object' ? proje : {};
    const PS = Array.isArray(p.sahneler) ? p.sahneler : [];
    const ls = Array.isArray(L) ? L : [];
    const baslik = typeof p.baslik === 'string' && p.baslik.trim() ? p.baslik.trim() : (yedek || '');
    return {
      baslik,
      sahneler: ls.map((s, i) => {
        const ps = (s && s.id != null ? PS.find(x => x && x.id === s.id) : null) || PS[i] || null;
        const m = sahneMetni(ps);
        return { satirlar: m ? [m] : [] };
      }),
    };
  }
  function toplamSn(L) { return (Array.isArray(L) ? L : []).reduce((t, s) => t + sureSn(s), 0); }
  /* kareler(L, fps) → [{ bas, kare }] (kare cinsinden; SmcAvSema.sahneKareleri biçimi). Sınırlar birikimli süreden yuvarlanır: ardışık, boşluksuz */
  function kareler(L, fps) {
    const r = Number(fps) > 0 ? Number(fps) : FPS;
    let t = 0;
    return (Array.isArray(L) ? L : []).map(s => {
      const bas = Math.round(t * r);
      t += sureSn(s);
      return { bas, kare: Math.max(1, Math.round(t * r) - bas) };
    });
  }
  function kutuphaneAd(baslik, uzanti, yedek) {
    const s = kisalt(baslik, AD_MAX) || yedek || 'Viral Pro';
    return s + '.' + (uzanti === 'webm' ? 'webm' : 'mp4');
  }
  function kotaMi(j) { return !!j && Number(j._s) === 413 && (j.error === 'kota_adet' || j.error === 'kota_boyut'); }
  /* dosya bu tür için çok büyük (413 size): aynı dosyayı yeniden göndermek yine aşar; "Yeniden dene" çıkmaz */
  function boyutMu(j) { return !!j && Number(j._s) === 413 && !kotaMi(j); }
  /* varlik.js turBul MIME'yi tam eşler: codecs ekli tür sadeleşir (aivideo-editore.js ile aynı) */
  function kayitDosya(blob, uzanti) {
    const t = /webm/i.test(String((blob && blob.type) || uzanti || '')) ? 'video/webm' : 'video/mp4';
    return blob.type === t ? blob : blob.slice(0, blob.size, t);
  }

  /* kur({ w, d, EN, el, dugme, kimlik, durum, duyur }) → { grup(r, x), kutuphane(r, x) }. el/dugme/durum arayüzün kendi yardımcıları */
  function kur(o) {
    const { w, d, EN, el, kimlik } = o;
    const M = METIN[EN ? 'en' : 'tr'], dil = EN ? 'en' : 'tr', LIB = EN ? '/en/library' : '/kutuphane';

    /* grup(r, x) — x = { hazirla() → Promise<{ blob, uzanti, sure }|null>, L, proje, ad } → { kok, birak() } | null (Editör modülü yoksa) */
    function grup(r, x) {
      const E = w.SmcAvEditore;
      if (!E || typeof E.kur !== 'function') return null;
      const sec = el('section', 'avp-devam'), h = el('h3', 'avp-geri-baslik avp-devam-baslik', M.devamBaslik), yer = el('div', 'avp-devam-sira');
      h.id = kimlik('dv'); sec.setAttribute('aria-labelledby', h.id);
      sec.appendChild(h); sec.appendChild(yer);   // yer kur'dan önce bölümde: Editör durum satırı bölümün içine eklenir
      const film = () => filmYap(x.proje, x.L, x.ad);
      let eda = null;
      const disa = () => {
        Promise.resolve().then(() => x.hazirla()).then(s => {
          if (!eda) return;
          if (s && s.blob) eda.sonuc({ blob: s.blob, uzanti: s.uzanti, sure: s.sure }, { film: film(), oran: ORAN });
          else eda.vazgec();
        }, () => { if (eda) eda.vazgec(); });
        return true;
      };
      try {
        eda = E.kur({ EN, yer, film, oran: () => ORAN, fps: FPS, sure: () => toplamSn(x.L), kareler: () => kareler(x.L, FPS), disa });
      } catch (e) { eda = null; }
      if (!eda || !eda.kok) return null;
      /* erişim yoksa (açık da kilitli de değil) bütün grup gizli; Editör modülü kendi öğesini smc:editor ile günceller, bu dinleyici ondan sonra */
      let birakildi = false;
      const gun = () => { if (!birakildi) sec.hidden = !!eda.kok.hidden; };
      if (typeof d.addEventListener === 'function') d.addEventListener('smc:editor', gun);
      gun();
      return {
        kok: sec,
        birak() {
          birakildi = true;
          if (typeof d.removeEventListener === 'function') d.removeEventListener('smc:editor', gun);
          if (eda) { try { eda.birak(); } catch (e) { /* yok */ } }
        },
      };
    }

    function kutAcik() {
      const H = w.smcHak, k = H && H.kutuphane;
      if (k && (k.acik === true || k.acik === false)) return k.acik;
      try { return w.sessionStorage.getItem('smc-kutuphane') === '1'; } catch (e) { return false; }
    }
    function modul() {
      const V0 = w.smcVarlik;
      if (V0 && typeof V0.yukle === 'function') return Promise.resolve(V0);
      const Y = w.ckModulAl || ((a, v) => import('/assets/' + a + '?v=' + v));
      return Promise.resolve().then(() => Y('varlik.js', VARLIK_V)).then(() => {
        const V = w.smcVarlik;
        if (!V || typeof V.yukle !== 'function') throw new Error('module_load');
        return V;
      });
    }
    function toastAc(metin) {
      const ck = w.ck;
      const ac = () => { try { w.location.assign(LIB); } catch (e) { /* yok */ } };
      if (!ck || typeof ck.toast !== 'function') { o.duyur(metin); return; }
      try { ck.toast({ metin, tur: 'basari', eylem: M.ac, eylemFn: ac }); } catch (e) { o.duyur(metin); }
    }

    /* kutuphane(r, x) — x = { hazirla(), hazir() (video hazır mı), neden() (hazırlanmadıysa arayüzün nedeni, yoksa ''), ad, uzanti?,
       yer (uyarı kutusunun yeri), durumYaz(metin) } → Diğer menüsü öğesi { x, sinif, fn(tetikleyici), bagla(), birak() }. bagla(): menü kurulduktan sonra (oge atanmış) görünürlüğü bağlar */
    function kutuphane(r, x) {
      let mesgul = false, yuklu = null, tetik = null, dinle = null;
      const spec = { x: M.kutuphane, sinif: 'avp-diger-kutuphane', fn: b => kaydet(b) };
      const mesgulYaz = v => {
        const g = spec.oge;
        if (!g) return;
        if (v) { g.setAttribute('aria-busy', 'true'); g.setAttribute('aria-disabled', 'true'); } else { g.removeAttribute('aria-busy'); g.removeAttribute('aria-disabled'); }
      };
      const uyariSil = () => { if (x.yer) x.yer.textContent = ''; };
      /* Kütüphane'nin metni: kota ve dosya sınırı aynen; ağ ve genel hatada (Kütüphane sözlüğü "siz" der) bu modülün samimi cümlesi */
      function hataMetni(j, V) {
        const s = Number(j && j._s) || 0, e = j && typeof j.error === 'string' ? j.error : '';
        if (s === 0 || e === 'network' || !V || typeof V.hataMesaj !== 'function') return M.ag;
        const t = V.hataMesaj(j || {}, dil);
        return typeof V.metin === 'function' && t === V.metin('genel', dil) ? M.genel : t;
      }
      function uyari(j, V) {
        uyariSil();
        if (!x.yer) return;
        const metin = hataMetni(j, V);
        const ey = kotaMi(j) ? [{ x: M.kutAc, href: LIB }] : boyutMu(j) ? [] : [{ x: M.yenidenDene, fn: () => kaydet(null) }];
        const k = o.durum('uyari', { baslik: M.kutHata, metin }, null, ey, true);   // rolsüz: önceden olmayan canlı bölge güvenilir okunmaz
        k.className += ' avp-kut-kutu';
        x.yer.appendChild(k);
        o.duyur(f(M.kutHataDuyur, { m: metin }));
      }
      function bitir() { mesgul = false; mesgulYaz(false); }
      function kaydet(b) {
        if (b) tetik = b;
        const odak = b || tetik;
        if (odak && typeof odak.focus === 'function') odak.focus();   // menü kapanır; Yeniden dene kalkınca odak boşa düşmez
        if (mesgul) return Promise.resolve(false);
        mesgul = true; mesgulYaz(true); uyariSil();
        const hazirdi = typeof x.hazir === 'function' && x.hazir();
        const p = Promise.resolve().then(() => x.hazirla());
        if (!hazirdi) x.durumYaz(M.kutHazirla);
        let V = null;
        return p.then(s => {
          if (!s || !s.blob) {   // tarayıcı dışa aktaramıyorsa arayüz nedeni kendisi yazdı (durum satırında kalır, üstüne yazılmaz)
            bitir();
            if (!(typeof x.neden === 'function' && x.neden())) x.durumYaz(M.kutVazgecti);
            return false;
          }
          if (yuklu && yuklu.blob === s.blob) { bitir(); x.durumYaz(''); toastAc(M.kutZaten); return true; }
          x.durumYaz(f(M.kutYukle, { y: 0 }));
          let adim = 0;
          return modul().then(V_ => {
            V = V_;
            return V.yukle(kayitDosya(s.blob, s.uzanti), { ad: kutuphaneAd(x.ad, s.uzanti, M.adYok), etiket: M.etiket }, (a, y) => {
              if (a !== 'dosya') return;
              const n = Math.floor(Math.round((y || 0) * 100) / 25);   // %25 adımlarında (canlı bölge seyrek; aivideo-editore.js ile aynı)
              if (n <= adim) return;
              adim = n; x.durumYaz(f(M.kutYukle, { y: n * 25 }));
            });
          }).then(y => {
            const id = y && y.ok ? Number(y.id) : 0;
            bitir(); x.durumYaz('');
            if (Number.isSafeInteger(id) && id > 0) { yuklu = { blob: s.blob, id }; toastAc(M.kutTamam); return true; }
            uyari(y && y.hata, V);
            return false;
          });
        }).catch(() => { bitir(); x.durumYaz(''); uyari({ _s: 0, error: 'network' }, V); return false; });
      }
      /* birak(): ekran değişince (temizle) dinleyici hemen kalkar; hazır videoyu (x.hazirla zinciri) bellekte tutmaz */
      const birak = () => {
        if (dinle && typeof d.removeEventListener === 'function') d.removeEventListener('smc:kutuphane', dinle);
        dinle = null; yuklu = null;
      };
      spec.bagla = () => {
        const li = spec.oge && spec.oge.parentNode;
        if (!li) return;
        birak();
        dinle = () => { if (!li.isConnected) { birak(); return; } li.hidden = !kutAcik(); };
        li.hidden = !kutAcik();
        if (typeof d.addEventListener === 'function') d.addEventListener('smc:kutuphane', dinle);
      };
      spec.birak = birak;
      spec.kaydet = kaydet;
      return spec;
    }
    return { grup, kutuphane };
  }

  return Object.freeze({ METIN, ORAN, FPS, sahneMetni, filmYap, toplamSn, kareler, kutuphaneAd, kotaMi, boyutMu, kayitDosya, kur });
});
