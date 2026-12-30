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
   vpux216 (?v=p3→p4; GX3.4, G13b'nin kısıta uyan yolu): "Değiştirmek ister misin?" içinde ilk yol "Metni düzelt · Ücretsiz" (duzelt()). Geniş
   ekranda (≥861) satır içi st-acilir panel (önizleme yanında görünür), dar ekranda kit ck-modal (≤560'ta alttan açılan tam genişlik sayfa).
   Sahne başına metinler rol etiketiyle ayrı st-girdi'lerde ("Sahne 2 · Cevap" › "Cevap"), üstte video adı, altta seçenek ve karakter
   adları; sınır = min(şema, ⌈özgün × 1,15⌉) (sunucu metinSinir ile aynı; özgün = ilk düzeltmeden önceki uzunluk, metin_duzen.ozgun), sayaç
   "n / m". GX0: sahne kodu y.veri'den okumuyorsa (kodOkur: kodda veri + metinler/etiketler/karakterler erişimi düzenli ifadeyle aranır,
   LLM yok) o grup pasif: "Bu sahnenin yazısı kodda; düzenlenemiyor." "Önizlemede gör" arayüzün önizlemesini düzeltilmiş veriyle yeniden
   kurar (uygula(): sunucu proSahneVeri'nin metin kısmıyla aynı veri; ilk değişen sahnenin ortası çizilir); önizleme kaydedilmemiş metni
   gösterirken önizlemenin altında not + Kaydet / Düzeltmeye dön. Kaydet → surucu.metin (POST /pro/metin; ücretsiz, LLM yok); başarıda
   arayüz kartı yeni metinle yeniden kurar (meta "Düzenlendi"; "Kalite kontrolünden geçti" yazılmaz) ve kit toast "Metin güncellendi." +
   "Geri al" (önceki metinleri aynı uçla geri yazar). Sunucu reddi (bağlantı, kod, uzunluk, biçim kuralı) ilgili alanın altında insan
   diliyle; ağ/çakışma hatası formun altında ck-durum + kod. Yazılan taslak iş başına bellekte (kart yeniden kurulsa da kaybolmaz).
   DOM yalnız createElement/textContent/setAttribute; satır içi stil yok. Saf yardımcılar (filmYap, kareler, toplamSn, kutuphaneAd, kotaMi, boyutMu,
   sahneMetni, kodOkur, metinAlanlar, uygula, farklar, metinSinir, hataKod; vpux43: sayacSayilari, saatDk, isikHesap) DOM'suz; Node testi require eder. */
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
      ag: 'Bağlantı kurulamadı; yeniden dene.', genel: 'Bir sorun çıktı; biraz sonra yeniden dene.', kutHata: 'Kütüphane’ye kaydedilemedi',
      kutHataDuyur: 'Kütüphane’ye kaydedilemedi. {m}', etiket: 'Viral Pro', adYok: 'Viral Pro videosu',
      mdAc: 'Metni düzelt', mdOzet: 'Ücretsiz', mdOzetTaslak: 'Kaydedilmedi', mdGiris: 'Videodaki yazıları düzelt. Çizim, süre ve sahne sırası aynı kalır.',
      mdAd: 'Video adı', mdAdYardim: 'Projeler’de ve paylaşımda da bu ad görünür.', mdSahne: 'Sahne {n} · {d}', mdSecenekler: 'Seçenek adları',
      mdKarakterler: 'Karakterler', mdSecenek: 'Seçenek {n} adı', mdKarakter: 'Karakter {n}', mdSahneKisa: 'Sahne {n}',
      mdAyni: 'Aynı yazı şurada da geçiyor: {l}.', mdPasif: 'Bu sahnenin yazısı kodda; düzenlenemiyor.',
      mdPasifGrup: 'Bu yazılar kodda; düzenlenemiyor.', mdOnizle: 'Önizlemede gör', mdKaydet: 'Kaydet', mdVazgec: 'Değişiklikleri at', mdKapat: 'Kapat',
      mdSayac: '{n} / {m}', mdBos: 'Bu alanı boş bırakamazsın.', mdUzun: 'En çok {m} karakter yazabilirsin; yazı sahneye sığsın.',
      mdUzunUst: 'Saat ya da etiket en çok {m} karakter olabilir; üstteki küçük etikete sığsın.',
      mdBaglanti: 'Bağlantı ekleyemezsin; videoda tıklanmaz.', mdKod: 'Kod ya da etiket gibi görünen kısmı kaldır.',
      mdKontrol: 'Görünmeyen bir karakter var; bu kısmı yeniden yaz.', mdBurc: 'Burç işareti ya da emoji kullanma; işaretler çizimde zaten var.',
      mdSonraki: 'Bu biçimde kapanış, cevabın sonraki videoda geleceğini söylemeli.', mdKural: 'Bu değişiklik videonun kurallarına uymuyor; biraz değiştirip yeniden dene.',
      mdHataSay: '{n} alanı düzeltmen gerekiyor.', mdHataSay1: 'Bir alanı düzeltmen gerekiyor.', mdYok: 'Henüz bir şey değiştirmedin.',
      mdOnizlendi: 'Önizleme düzeltilmiş metinle açıldı.', mdNot: 'Önizlemede kaydedilmemiş düzeltme var; indirmeden önce kaydet.',
      mdDon: 'Düzeltmeye dön', mdKaydediliyor: 'Kaydediliyor…', mdTamam: 'Metin güncellendi.', mdGeriAl: 'Geri al',
      mdGeriAlindi: 'Metin eski hâline döndü.', mdGeriHata: 'Metin eski hâline döndürülemedi; yeniden dene.', mdHata: 'Metin kaydedilemedi',
      mdHataDegisti: 'Bu video şu an güncellenemiyor. Sayfayı yenileyip yeniden dene.', mdHataYok: 'Bu video artık yok; Projeler’den başka birini açabilirsin.',
      mdOnizHata: 'Önizleme açılamadı; yine de kaydedebilirsin.',
    },
    en: {
      devamBaslik: 'Continue with this video', kutuphane: 'Save to Library', kutHazirla: 'Preparing the video; it will be saved to your Library when done.',
      kutYukle: 'Saving to your Library… {y}%', kutTamam: 'Saved to your Library.', kutZaten: 'This video is already in your Library.', ac: 'Open',
      kutVazgecti: 'The video wasn’t prepared; nothing was saved to your Library.', kutAc: 'Open Library', yenidenDene: 'Try again',
      ag: 'Could not connect; try again.', genel: 'Something went wrong; try again in a moment.', kutHata: 'Couldn’t save to your Library',
      kutHataDuyur: 'Couldn’t save to your Library. {m}', etiket: 'Viral Pro', adYok: 'Viral Pro video',
      mdAc: 'Fix the text', mdOzet: 'Free', mdOzetTaslak: 'Not saved', mdGiris: 'Fix the words in your video. Drawings, timing and scene order stay the same.',
      mdAd: 'Video name', mdAdYardim: 'This name also shows in Projects and when you share.', mdSahne: 'Scene {n} · {d}', mdSecenekler: 'Option names',
      mdKarakterler: 'Characters', mdSecenek: 'Option {n} name', mdKarakter: 'Character {n}', mdSahneKisa: 'Scene {n}',
      mdAyni: 'The same text also appears in {l}.', mdPasif: 'This scene’s text is in its code; it can’t be edited.',
      mdPasifGrup: 'These words are in the code; they can’t be edited.', mdOnizle: 'See in preview', mdKaydet: 'Save', mdVazgec: 'Discard changes', mdKapat: 'Close',
      mdSayac: '{n} / {m}', mdBos: 'This field can’t be empty.', mdUzun: 'Use at most {m} characters so the text fits the scene.',
      mdUzunUst: 'A time or label can be at most {m} characters so it fits the small tag.',
      mdBaglanti: 'You can’t add links; they aren’t clickable in a video.', mdKod: 'Remove the part that looks like code or a tag.',
      mdKontrol: 'There’s an invisible character; retype this part.', mdBurc: 'Don’t use zodiac signs or emoji; the drawing already shows the signs.',
      mdSonraki: 'In this format the ending has to say the answer comes in the next video.', mdKural: 'This change doesn’t fit the video’s rules; adjust it and try again.',
      mdHataSay: '{n} fields need a fix.', mdHataSay1: 'One field needs a fix.', mdYok: 'You haven’t changed anything yet.',
      mdOnizlendi: 'The preview now shows the fixed text.', mdNot: 'The preview shows unsaved changes; save before you download.',
      mdDon: 'Back to editing', mdKaydediliyor: 'Saving…', mdTamam: 'Text updated.', mdGeriAl: 'Undo',
      mdGeriAlindi: 'The text is back to how it was.', mdGeriHata: 'Couldn’t restore the text; try again.', mdHata: 'Couldn’t save the text',
      mdHataDegisti: 'This video can’t be updated right now. Reload the page and try again.', mdHataYok: 'This video no longer exists; you can open another one from Projects.',
      mdOnizHata: 'The preview couldn’t open; you can still save.',
    },
  };
  const ORAN = '9:16', FPS = 30, AD_MAX = 80, VARLIK_V = 'f3';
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

  /* vpux216: Metni düzelt alan adları (sahnenin rolü, düzeni); METIN düz kalır. vpux31a: konu biçiminin değer sahnesi düzeni "madde" (Madde / Point).
     vpux33: madde grupları sırasıyla numaralı ("Sahne 3 · Madde 1", yedek çizimdeki büyük numarayla aynı sıra).
     vpux42 (sunucu vpux41): anlatı yapılarının değer sahnesi "an" (An / Moment; "Sahne 2 · An 1", sıra sunucu proSahneVeri no ile aynı: madde
     ve an birlikte sayılır) ve küçük üst etiket rolü "ust" (Saat ya da etiket / Time or label) */
  const AD = {
    tr: { rol: { baslik: 'Başlık', alt: 'Alt yazı', balon: 'Konuşma balonu', secenek: 'Seçenek yazısı', cevap: 'Cevap', gelen: 'Gelen mesaj', giden: 'Giden mesaj', cta: 'Kapanış çağrısı', not: 'Küçük not', ust: 'Saat ya da etiket' },
      duzen: { kapak: 'Kapak', izgara: 'Izgara', secim: 'Seçim', cevap: 'Cevap', sohbet: 'Sohbet', karakter: 'Karakter', metin: 'Metin', sayac: 'Sayaç', kapanis: 'Kapanış', madde: 'Madde', an: 'An' } },
    en: { rol: { baslik: 'Title', alt: 'Subtitle', balon: 'Speech bubble', secenek: 'Option text', cevap: 'Answer', gelen: 'Incoming message', giden: 'Outgoing message', cta: 'Closing call to action', not: 'Small note', ust: 'Time or label' },
      duzen: { kapak: 'Cover', izgara: 'Grid', secim: 'Choice', cevap: 'Answer', sohbet: 'Chat', karakter: 'Character', metin: 'Text', sayac: 'Countdown', kapanis: 'Closing', madde: 'Point', an: 'Moment' } },
  };

  /* ---------- vpux216 (GX3.4): Metni düzelt — saf yardımcılar (sunucu aivideo-pro-metin.js / proSahneVeri ile eş) ---------- */
  /* vpux43: ust = rol "ust" (saat ya da etiket hapı) sahne metni; sunucu metinAlan(yol, proje) UST_MAX ile aynı */
  const MD_MAX = Object.freeze({ baslik: 80, metin: 120, etiket: 40, ad: 40, ust: 24 });   // sunucu PRO_SINIR: BASLIK_MAX, METIN_MAX, SECENEK_ETIKET_MAX, AD_MAX, UST_MAX
  const MD_YOL = /^(?:(baslik)|secenekler\.(\d{1,2})\.etiket|karakterler\.(\d{1,2})\.ad|sahneler\.(\d{1,2})\.metinler\.(\d{1,2})\.metin)$/;
  const harf = s => Array.from(String(s == null ? '' : s)).length;
  const nfc = s => { const t = String(s == null ? '' : s); return typeof t.normalize === 'function' ? t.normalize('NFC') : t; };
  const dizi = v => (Array.isArray(v) ? v : []);
  /* sunucu metinSinir: ⌈özgün × 1,15⌉ tamsayıyla, şema sınırını aşmaz */
  const metinSinir = (n, max) => Math.min(max, Math.max(1, Math.floor((n * 115 + 99) / 100)));
  /* yol → { tur, i, j } | null */
  function yolCoz(yol) {
    const m = typeof yol === 'string' ? MD_YOL.exec(yol) : null;
    if (!m) return null;
    if (m[1]) return { tur: 'baslik' };
    if (m[2] !== undefined) return { tur: 'etiket', i: +m[2] };
    if (m[3] !== undefined) return { tur: 'ad', i: +m[3] };
    return { tur: 'metin', i: +m[4], j: +m[5] };
  }
  function yolOku(p, yol) {
    const y = yolCoz(yol);
    if (!y || !p || typeof p !== 'object') return undefined;
    if (y.tur === 'baslik') return p.baslik;
    if (y.tur === 'etiket') return dizi(p.secenekler)[y.i] && p.secenekler[y.i].etiket;
    if (y.tur === 'ad') return dizi(p.karakterler)[y.i] && p.karakterler[y.i].ad;
    const s = dizi(p.sahneler)[y.i];
    return s && dizi(s.metinler)[y.j] && s.metinler[y.j].metin;
  }
  function yolYaz(p, yol, v) {
    const y = yolCoz(yol);
    if (!y || typeof yolOku(p, yol) !== 'string') return false;
    if (y.tur === 'baslik') p.baslik = v;
    else if (y.tur === 'etiket') p.secenekler[y.i].etiket = v;
    else if (y.tur === 'ad') p.karakterler[y.i].ad = v;
    else p.sahneler[y.i].metinler[y.j].metin = v;
    return true;
  }
  /* GX0: sahne kodu yazıyı y.veri'den mi okuyor? Düzenli ifadeyle (LLM yok): kodda "veri" erişimi + ilgili alan adı. Kod yoksa (yedek çizim
     sürücüde kurulur ve hepsini okur) hepsi açık. */
  function kodOkur(kod) {
    if (typeof kod !== 'string' || !kod.trim()) return { metin: true, secenek: true, karakter: true };
    const v = /\bveri\b/.test(kod);
    return { metin: v && /\bmetinler\b/.test(kod), secenek: v && /\b(?:etiketler|secenekler)\b/.test(kod), karakter: v && /\bkarakterler\b/.test(kod) };
  }
  /* metinAlanlar(proje, L, ozgun, en) → gruplar: [{ tur: 'ad'|'sahne'|'secenek'|'karakter', baslik, no?, okunur, alanlar: [{ yol, etiket, deger,
     max, tur, cok }] }]. ozgun = { yol: özgün uzunluk } (düzeltilmiş işte; yoksa şimdiki uzunluk özgündür). Metinsiz sahne grup açmaz. */
  function metinAlanlar(proje, L, ozgun, en) {
    const p = proje && typeof proje === 'object' ? proje : null;
    if (!p) return [];
    const M = METIN[en ? 'en' : 'tr'], A = AD[en ? 'en' : 'tr'], oz = ozgun && typeof ozgun === 'object' ? ozgun : {};
    const kodlar = new Map(dizi(L).filter(s => s && typeof s.id === 'string').map(s => [s.id, kodOkur(s.kod)]));
    const alan = (yol, etiket, tur) => {
      const deger = yolOku(p, yol), n = Number.isInteger(oz[yol]) && oz[yol] > 0 ? oz[yol] : harf(deger);
      const max = metinSinir(n, MD_MAX[tur]);
      /* kısa sınırlı alan tek satır; satır sonu taşıyan metin çok satırlı (input satır sonunu sessizce siler) */
      return { yol, etiket, deger, tur, max, cok: (tur === 'metin' && max > 40) || /[\r\n]/.test(String(deger || '')), esler: [] };
    };
    const G = [];
    if (typeof p.baslik === 'string') G.push({ tur: 'ad', baslik: M.mdAd, okunur: true, alanlar: [alan('baslik', M.mdAd, 'baslik')] });
    const PS = dizi(p.sahneler);
    let mn = 0;   // vpux33: konu biçiminde madde sırası (sunucu kuralı: ilk ve son sahne madde sayılmaz) → "Sahne 3 · Madde 1"
    PS.forEach((s, i) => {
      const md = p.bicim === 'konu' && s && (s.duzen === 'madde' || s.duzen === 'an') && i > 0 && i < PS.length - 1 ? ++mn : 0;
      const ms = dizi(s && s.metinler);
      if (!ms.some(m => m && typeof m.metin === 'string')) return;
      const say = {}, top = {};
      ms.forEach(m => { if (m && typeof m.metin === 'string') top[m.rol] = (top[m.rol] || 0) + 1; });
      const alanlar = [];
      ms.forEach((m, j) => {
        if (!m || typeof m.metin !== 'string') return;
        say[m.rol] = (say[m.rol] || 0) + 1;
        const ad = A.rol[m.rol] || A.rol.alt;
        alanlar.push(alan('sahneler.' + i + '.metinler.' + j + '.metin', top[m.rol] > 1 ? ad + ' ' + say[m.rol] : ad, m.rol === 'ust' ? 'ust' : 'metin'));
      });
      const k = kodlar.get(s.id);
      const dz = (A.duzen[s.duzen] || A.duzen.metin) + (md ? ' ' + md : '');
      G.push({ tur: 'sahne', no: i + 1, baslik: f(M.mdSahne, { n: i + 1, d: dz }), okunur: !k || k.metin, alanlar });
    });
    /* seçenek ve karakter adları: onları taşıyan sahnelerden en az birinin kodu okuyorsa düzenlenir (hiçbir sahne taşımıyorsa açık) */
    const okurMu = (alanAd, ozellik) => {
      const ss = PS.filter(s => s && dizi(s[alanAd]).length);
      return !ss.length || ss.some(s => { const k = kodlar.get(s.id); return !k || k[ozellik]; });
    };
    const SC = dizi(p.secenekler);
    if (SC.some(x => x && typeof x.etiket === 'string')) G.push({ tur: 'secenek', baslik: M.mdSecenekler, okunur: okurMu('secenekler', 'secenek'),
      alanlar: SC.map((x, i) => (x && typeof x.etiket === 'string' ? alan('secenekler.' + i + '.etiket', f(M.mdSecenek, { n: i + 1 }), 'etiket') : null)).filter(Boolean) });
    const KR = dizi(p.karakterler);
    if (KR.some(x => x && typeof x.ad === 'string')) G.push({ tur: 'karakter', baslik: M.mdKarakterler, okunur: okurMu('karakterler', 'karakter'),
      alanlar: KR.map((x, i) => (x && typeof x.ad === 'string' ? alan('karakterler.' + i + '.ad', f(M.mdKarakter, { n: i + 1 }), 'ad') : null)).filter(Boolean) });
    /* aynı yazı birden çok düzenlenebilir alanda (ör. sahne başlığı "Kutu 1" ile seçenek adı "Kutu 1"): her alan öbürlerini adıyla söyler,
       biri düzeltilip öbürü unutulmasın. Tek harfli yazılar (kapak işaretleri "1", "2") sayılmaz */
    const yer = (g, a) => (g.tur === 'sahne' ? f(M.mdSahneKisa, { n: g.no }) + ' · ' + a.etiket : a.etiket);
    const hep = [];
    G.forEach(g => { if (g.okunur) g.alanlar.forEach(a => { const k = nfc(a.deger).replace(/\s+/g, ' ').trim().toLocaleLowerCase(en ? 'en' : 'tr'); if (harf(k) > 1) hep.push({ k, a, y: yer(g, a) }); }); });
    hep.forEach(x => { x.a.esler = hep.filter(z => z !== x && z.k === x.k).map(z => z.y).slice(0, 3); });
    return G;
  }
  /* farklar(proje, deg) → [{ yol, metin }] yalnız değişenler (NFC; sunucu ile aynı karşılaştırma) */
  function farklar(proje, deg) {
    return Object.keys(deg || {}).filter(y => yolCoz(y)).map(y => ({ yol: y, metin: nfc(deg[y]) }))
      .filter(x => typeof yolOku(proje, x.yol) === 'string' && x.metin !== yolOku(proje, x.yol));
  }
  /* uygula(proje, L, deg) → { proje, L, t } — sunucu proSahneVeri'nin metin kısmı (aynı kesme ve sınırlar; kp1 veriTemizle sınırları):
     veri.baslik, veri.metinler (≤6, ≤120), veri.etiketler (≤8), veri.pro.metinler / secenekler.etiket / karakterler.ad (≤400). Öbür veri
     alanları ve sahne kodu aynen. t: ilk değişen sahnenin ortası (önizleme o anı çizer) */
  const kes = (v, n) => (typeof v === 'string' ? Array.from(v.replace(/[\u0000-\u001f\u007f]+/g, ' ')).slice(0, n).join('') : '');
  /* vpux43: sunucu proSahneVeri'nin metinden türeyen yeni alanları (aynı kural; parite testi): sayaç sahnesinde veri.sayilar
     (sayacSayilari: aivideo-pro-olgu metinSayilari d[0], sıra numarası ve saat hariç, oranlar önce, ≤ 8) ve konu × an sahnesinde
     veri.pro.saat / isik / onceki_saat / duraklar / durak (rol ust metni SS:DD ya da S:DD AM/PM ise; duraklar kısa saat, durak an sırası;
     yalın yıl sayaç sayısı değil). Metni düzelt saati değiştirince önizleme de o saati çizer. */
  const SAAT_RE = /(?<![\p{L}\d])\d{1,2}:\d{2}(?!\d)/gu, Y24_RE = /(?<![\p{L}\d])(?:7\/24|24\/7|1:1|80\/20|1[- ]on[- ]1)(?![\d\p{L}])/giu;
  const NS_RE = /(?<![\p{L}\d.,%])(\d{1,2})\.(\d{2})(?![\d.,])/gu;
  const SON_RE = /(?:\b(?:saat|sabah|öğle|ogle|öğleden sonra|akşam|aksam|gece|at|by|until|from)\s*|\d{1,2}[.:]\d{2}\s*[-–—]\s*)$/iu;
  const SARD_RE = /^(?:[\u0027’](?:d[ae]|t[ae]|d[ae]n|t[ae]n|y?[ae]|e kadar|a kadar)(?!\p{L})|\s+(?:d[ae]|t[ae])(?!\p{L})|\s*(?:am|pm|a\.m\.|p\.m\.)(?!\p{L})|\s*[-–—]\s*\d{1,2}[.:]\d{2}(?!\d))/iu;
  const SY_RE = /(?<![\p{L}\d.,])\d+(?:[.,]\d+)*/gu, ORON_RE = /(?:%|\b[yY][üu]zde|\bYÜZDE)\s*$/u, ORARD_RE = /^\s*(?:%|percent\b|per cent\b|pct\b)/iu;
  const YD_ARD = /^\s*(?:TL|₺|USD|EUR|GBP|\$|€|£|lira|dolar|euro|bin(?!\p{L})|milyon|milyar|k(?!\p{L})|x(?!\p{L})|adet|kişi|kisi|müşteri|musteri|firma|şirket|sirket|çalışan|calisan|kullanıcı|kullanici|takipçi|takipci|lead|people|users?(?!\p{L})|customers?|clients?|companies|firms|employees|followers|leads?(?!\p{L})|dk(?!\p{L})|dakika|saniye|sn(?!\p{L})|gün|gun(?!\p{L})|hafta|ay(?!\p{L})|minutes?|hours?|days?|weeks?|months?|seconds?|km|kg)/iu;
  const YD_ON = /(?:[$€£₺]|\b(?:TL|USD|EUR))\s*$/u;   /* sunucu olgu YIL_DEGIL_ARD_RE / YIL_DEGIL_ON_RE: yalın yıl ("2024'te") sayaç sayısı değil */
  const SRON_RE = /(?:#|\b(?:ad[ıi]m|madde|step|tip|no\.?))\s*$/iu, SRARD_RE = /^(?:[.)](?!\d)|\/\d|[\u0027’]?(?:inci|[ıi]nc[ıi]|uncu|üncü|nc[ıiuü]|st|nd|rd|th)(?!\p{L}))/iu;
  function ilkYorum(t) {   // "10.000" → 10000; "4,5" → 4.5; "12" → 12 (sunucu yorumlar()[0])
    const ay = t.match(/[.,]/g), g = t.split(/[.,]/);
    if (!ay) return Number(t);
    if (g[0].length <= 3 && g.slice(1).every(x => x.length === 3)) return Number(g.join(''));
    return ay.length === 1 ? Number(t.replace(',', '.')) : NaN;
  }
  function sayacSayilari(metinler) {
    const on = [], ard = [];
    dizi(metinler).forEach(s => {
      if (typeof s !== 'string' || !/\d/.test(s)) return;
      let t = s.replace(SAAT_RE, ' ').replace(Y24_RE, ' ');
      if (t.indexOf('.') >= 0) t = t.replace(NS_RE, (m, sa, dk, i) => (Number(sa) <= 23 && Number(dk) <= 59
        && (SON_RE.test(t.slice(Math.max(0, i - 24), i)) || SARD_RE.test(t.slice(i + m.length, i + m.length + 12))) ? ' '.repeat(m.length) : m));
      let n = 0;
      for (const m of t.matchAll(SY_RE)) {
        if (++n > 64) break;
        const d = ilkYorum(m[0]), o = t.slice(Math.max(0, m.index - 8), m.index), a = t.slice(m.index + m[0].length, m.index + m[0].length + 12);
        if (!Number.isFinite(d) || SRON_RE.test(o) || SRARD_RE.test(a) || t.trim() === m[0]) continue;
        const oran = ORON_RE.test(o) || ORARD_RE.test(a);
        if (!oran && /^(?:19|20)\d\d$/.test(m[0]) && !YD_ARD.test(a) && !YD_ON.test(o)) continue;
        (oran ? on : ard).push(d);
      }
    });
    return on.concat(ard).slice(0, 8);
  }
  /* saat: baştaki SS:DD / S.DD + isteğe bağlı AM/PM (yalnız 1..12 saatte) → { dk, kisa } (kisa: zaman çizgisi durağı "06:30" | "1:00 PM") */
  function saatCoz(v) {
    const m = typeof v === 'string' && v.length <= 40 ? /^\s*([01]?\d|2[0-3])\s*[:.]\s*([0-5]\d)(?!\d)(?:\s?([ap])\.?\s?m\.?(?![a-z]))?/i.exec(v) : null;
    if (!m) return null;
    const sa = Number(m[1]), ap = m[3] && sa >= 1 && sa <= 12 ? (m[3] === 'p' || m[3] === 'P' ? 'p' : 'a') : '';
    return { dk: (ap ? (sa % 12) + (ap === 'p' ? 12 : 0) : sa) * 60 + Number(m[2]), kisa: ap ? sa + ':' + m[2] + (ap === 'p' ? ' PM' : ' AM') : (sa < 10 ? '0' : '') + sa + ':' + m[2] };
  }
  const saatDk = v => { const z = saatCoz(v); return z ? z.dk : -1; };
  function isikHesap(dk) {
    const h = dk / 60, r = x => Math.round(x * 100) / 100;
    if (h < 5 || h >= 20) return 0.1;
    if (h < 7) return r(0.1 + (h - 5) / 2 * 0.6);
    if (h < 9) return r(0.7 + (h - 7) / 2 * 0.3);
    return h < 17 ? 1 : r(1 - (h - 17) / 3 * 0.9);
  }
  const ustAl = x => { const m = dizi(x && x.metinler).find(y => y && y.rol === 'ust' && typeof y.metin === 'string'); return m ? kes(m.metin, 24).trim() : ''; };
  function anAlan(pro, PS, ps) {   // sunucu proSahneVeri konu × an dalı (veri.pro.no varsa sahne değer sahnesidir)
    ['saat', 'isik', 'onceki_saat', 'duraklar', 'durak'].forEach(k => { delete pro[k]; });
    const deger = (x, j) => x && (x.duzen === 'madde' || x.duzen === 'an') && j > 0 && j < PS.length - 1;
    const anlar = PS.filter((x, j) => x && x.duzen === 'an' && deger(x, j)), ai = anlar.indexOf(ps), u = ustAl(ps), dk = saatDk(u);
    if (ai < 0) return;
    if (dk >= 0) {
      pro.saat = u; pro.isik = isikHesap(dk);
      const on = ai > 0 ? ustAl(anlar[ai - 1]) : '';
      if (saatDk(on) >= 0) pro.onceki_saat = on;
    }
    const dur = anlar.map(x => saatCoz(ustAl(x)));
    if (dur.length >= 2 && dur.length <= 8 && dur.every(Boolean)) { pro.duraklar = dur.map(x => x.kisa); pro.durak = ai; }
  }
  function uygula(proje, L, deg) {
    const p = JSON.parse(JSON.stringify(proje || {}));
    const fl = farklar(proje, deg);
    fl.forEach(x => yolYaz(p, x.yol, x.metin));
    const PS = dizi(p.sahneler);
    const secById = new Map(dizi(p.secenekler).filter(x => x && typeof x.id === 'string').map(x => [x.id, x]));
    const karById = new Map(dizi(p.karakterler).filter(x => x && typeof x.id === 'string').map(x => [x.id, x]));
    const L2 = dizi(L).map(s => {
      const ps = s && PS.find(x => x && x.id === s.id);
      if (!ps || !s.veri || typeof s.veri !== 'object') return s;
      const v = JSON.parse(JSON.stringify(s.veri)), pro = v.pro && typeof v.pro === 'object' ? v.pro : null;
      const pm = dizi(ps.metinler).filter(m => m && typeof m.metin === 'string').slice(0, 24).map(m => ({ rol: kes(m.rol, 40), metin: kes(m.metin, 400) }));
      v.baslik = kes(p.baslik, 120);
      v.metinler = pm.slice(0, 6).map(m => kes(m.metin, 120));
      v.etiketler = dizi(ps.secenekler).map(id => secById.get(id)).filter(Boolean).slice(0, 24).slice(0, 8).map(x => kes(x.etiket, 120));
      v.sayilar = ps.duzen === 'sayac' ? sayacSayilari(pm.map(m => m.metin)) : [];
      if (pro) {
        if (Array.isArray(pro.metinler)) pro.metinler = pm.slice(0, pro.metinler.length);   // sunucu boyut güvenliği kısaltmışsa aynı uzunluk
        if (Array.isArray(pro.secenekler)) pro.secenekler = pro.secenekler.map(x => { const y = x && secById.get(x.id); return y ? Object.assign({}, x, { etiket: kes(y.etiket, 400) }) : x; });
        if (Array.isArray(pro.karakterler)) pro.karakterler = pro.karakterler.map(x => { const y = x && karById.get(x.id); return y ? Object.assign({}, x, { ad: kes(y.ad, 400) }) : x; });
        if (p.bicim === 'konu' && ps.duzen === 'an') anAlan(pro, PS, ps);
      }
      return Object.assign({}, s, { veri: v });
    });
    /* önizlenecek an: ilk değişen yolun sahnesi (seçenek/karakter: onu taşıyan ilk sahne; ad: kapak) */
    let si = -1;
    fl.forEach(x => {
      if (si >= 0) return;
      const y = yolCoz(x.yol);
      let id = null;
      if (y.tur === 'metin') id = PS[y.i] && PS[y.i].id;
      else if (y.tur === 'etiket') { const sid = p.secenekler[y.i].id; const sh = PS.find(s => dizi(s && s.secenekler).indexOf(sid) >= 0); id = sh ? sh.id : null; }
      else if (y.tur === 'ad') { const kid = p.karakterler[y.i].id; const sh = PS.find(s => dizi(s && s.karakterler).indexOf(kid) >= 0); id = sh ? sh.id : null; }
      const k = id == null ? 0 : L2.findIndex(s => s && s.id === id);
      si = k < 0 ? 0 : k;
    });
    let t = 0;
    for (let i = 0; i < Math.max(0, si); i++) t += sureSn(L2[i]);
    if (L2[si]) t += sureSn(L2[si]) / 2;
    return { proje: p, L: L2, t, n: fl.length };
  }
  /* sunucu ret kodu → insan dili (alan altında); vpux43: saat/etiket alanında (tur ust) uzunluk cümlesi hapı anlatır */
  function hataKod(kod, max, M, tur) {
    const T = { bos: 'mdBos', uzun: tur === 'ust' ? 'mdUzunUst' : 'mdUzun', baglanti: 'mdBaglanti', kod: 'mdKod', etiket: 'mdKod', kontrol: 'mdKontrol', tur: 'mdKural',
      burc_isaret: 'mdBurc', sonraki_video_cta: 'mdSonraki' };
    return f(M[T[kod] || 'mdKural'], { m: max });
  }

  /* kur({ w, d, EN, el, dugme, kimlik, durum, duyur }) → { grup(r, x), kutuphane(r, x) }. el/dugme/durum arayüzün kendi yardımcıları */
  function kur(o) {
    const { w, d, EN, el, kimlik } = o, dugme = o.dugme;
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

    /* ---------- vpux216 (GX3.4): Metni düzelt ----------
       duzelt(r, x) — x = { L, proje, ozgun, dar (≤860: kit ck-modal; değilse satır içi st-acilir), kaydet(metinler) → Promise<{ metin_duzen }>,
       onizle(L2|null, t) → Promise<bool> (null: kayıtlı hâline döner), yenile(proje2, L2, metinDuzen) → yeni "Metni düzelt" tetikleyicisi (kart
       yeniden kurulur), notYer (önizlemenin altındaki not yeri), durum (arayüzün durum kutusu) } → { kok, tetik, birak() } | null (alan yoksa) */
    const TASLAK = new Map();   // iş başına yazılan metinler ({ deg, onizlendi }); kart yeniden kurulsa da kaybolmaz
    const TOAST = new Map();    // iş başına son "Geri al" toast'u: yeni kayıtta kapanır (eski Geri al sonraki düzeltmeyi ezmesin)
    function duzelt(r, x) {
      const id = r && r.is_id;
      const G0 = typeof id === 'string' && id ? metinAlanlar(x.proje, x.L, x.ozgun, EN) : [];
      if (!G0.some(g => g.okunur && g.alanlar.length)) return null;
      let tk = TASLAK.get(id);
      if (!tk) { tk = { deg: {}, onizlendi: false }; TASLAK.set(id, tk); }
      const alanlar = [], notB = [];   // alanlar: { a, g (girdi), hata (p), sy (p) }; notB: önizleme notundaki düğmeler
      let mesgul = false, dlg = null, birakildi = false;

      /* --- form gövdesi (iki kipte aynı) --- */
      const giris = el('p', 'ck-yardim avp-metin-giris', M.mdGiris);
      const gruplar = el('div', 'avp-metin-gruplar');
      G0.forEach(g => {
        /* video adı tek alan: grup adı etiketi tekrar etmesin (fieldset/legend yalnız sahne, seçenek, karakter gruplarında) */
        const fs = el(g.tur === 'ad' ? 'div' : 'fieldset', 'avp-metin-grup' + (g.okunur ? '' : ' avp-metin-grup-pasif'));
        if (g.tur !== 'ad') fs.appendChild(el('legend', 'avp-metin-grup-ad', g.baslik));
        if (!g.okunur) { fs.appendChild(el('p', 'ck-yardim avp-metin-pasif', g.tur === 'sahne' ? M.mdPasif : M.mdPasifGrup)); gruplar.appendChild(fs); return; }
        g.alanlar.forEach(a => {
          const k = el('div', 'alan-k avp-metin-alan'), lb = el('label', null, a.etiket), gi = el(a.cok ? 'textarea' : 'input', 'st-girdi');
          gi.id = kimlik('md'); lb.htmlFor = gi.id;
          if (a.cok) gi.rows = 2; else gi.type = 'text';
          gi.maxLength = a.max * 2;   // UTF-16 sayar; asıl sınır harf() ile (kod noktası, sunucu ile aynı)
          gi.setAttribute('autocomplete', 'off');
          gi.setAttribute('data-yol', a.yol);
          gi.value = Object.prototype.hasOwnProperty.call(tk.deg, a.yol) ? tk.deg[a.yol] : a.deger;
          const alt = el('div', 'avp-metin-alt'), hp = el('p', 'alan-hata'), sy = el('p', 'avp-sayac');
          hp.id = kimlik('mh'); sy.id = kimlik('ms'); hp.hidden = true;
          const yd = a.tur === 'baslik' ? el('p', 'ck-yardim avp-metin-yardim', M.mdAdYardim) : null;
          if (yd) yd.id = kimlik('my');
          const ay = a.esler && a.esler.length ? el('p', 'ck-yardim avp-metin-yardim avp-metin-ayni', f(M.mdAyni, { l: a.esler.join(', ') })) : null;
          if (ay) ay.id = kimlik('ma');
          const tanim = () => [yd && yd.id, ay && ay.id, sy.id].filter(Boolean).join(' ');
          gi.setAttribute('aria-describedby', tanim());
          const o = { a, g: gi, hp, sy, tanim, say: null };
          const say = o.say = () => { sy.textContent = f(M.mdSayac, { n: harf(gi.value), m: a.max }); if (harf(gi.value) > a.max) sy.setAttribute('data-asim', ''); else sy.removeAttribute('data-asim'); };
          gi.addEventListener('input', () => {
            if (gi.value === a.deger) delete tk.deg[a.yol]; else tk.deg[a.yol] = gi.value;
            say();
            if (dp.textContent === M.mdOnizlendi || dp.textContent === M.mdYok) dp.textContent = '';   // yazınca eski bilgi satırı kalkar
            if (!hp.hidden) { const h = yerelHata(o); hataYaz(o, h ? hataKod(h, a.max, M, a.tur) : ''); }   // hata yazarken kalkar
            ozetYaz();
          });
          say();
          k.appendChild(lb); if (yd) k.appendChild(yd); if (ay) k.appendChild(ay); k.appendChild(gi);
          alt.appendChild(hp); alt.appendChild(sy); k.appendChild(alt);
          fs.appendChild(k);
          alanlar.push(o);
        });
        gruplar.appendChild(fs);
      });
      const hataK = el('div', 'avp-metin-hata-kap'), dp = el('p', 'av-yazi avp-metin-durum');
      dp.setAttribute('role', 'status');
      const onB = dugme(M.mdOnizle, 'btn-cizgi avp-metin-onizle', () => onizle());
      const kyB = dugme(M.mdKaydet, 'btn-cizgi avp-metin-kaydet', () => kaydet());
      const vzB = dugme(M.mdVazgec, 'btn-metin avp-metin-vazgec', () => vazgec());
      const eylem = el('div', 'avp-metin-eylem');

      function yerelHata(o) {
        const v = nfc(o.g.value);
        if (!v.trim()) return 'bos';
        if (harf(v) > o.a.max) return 'uzun';
        return '';
      }
      function hataYaz(o, yazi) {
        o.hp.textContent = yazi; o.hp.hidden = !yazi;
        if (yazi) { o.g.setAttribute('aria-invalid', 'true'); o.g.setAttribute('aria-describedby', o.tanim() + ' ' + o.hp.id); }
        else { o.g.removeAttribute('aria-invalid'); o.g.setAttribute('aria-describedby', o.tanim()); }
      }
      function genelHata(h) {
        hataK.textContent = '';
        if (!h) return;
        const kod = h.kod || 'genel', http = Number(h.http) || 0;
        const metin = kod === 'ag' ? M.ag : kod === 'durum' ? M.mdHataDegisti : kod === 'not_found' ? M.mdHataYok : kod === 'bad_input' ? M.mdKural : M.genel;
        const k = o.durum('hata', { baslik: M.mdHata, metin, http }, kod, kod === 'ag' || kod === 'server' || kod === 'genel' ? [{ x: M.yenidenDene, sinif: 'btn-cizgi btn-kucuk', fn: () => kaydet() }] : [], true);
        k.className += ' avp-metin-hata';
        hataK.appendChild(k);
        o.duyur(M.mdHata + '. ' + metin);
      }
      /* ilk hatalı alana odak; kapalı paneli/sayfayı açar */
      function hatalaraGit(l) {
        if (!l.length) return false;
        dp.textContent = l.length > 1 ? f(M.mdHataSay, { n: l.length }) : M.mdHataSay1;
        l[0].g.focus();
        return true;
      }
      function yerelKontrol() {
        const l = [];
        alanlar.forEach(o => { const h = yerelHata(o); hataYaz(o, h ? hataKod(h, o.a.max, M, o.a.tur) : ''); if (h) l.push(o); });
        return l;
      }
      function ozetYaz() {
        const n = farklar(x.proje, tk.deg).length;
        ozet.textContent = n || tk.onizlendi ? M.mdOzetTaslak : M.mdOzet;
      }

      /* --- kap: satır içi panel (geniş) ya da kit ck-modal (dar) --- */
      const ozet = el('span', 'st-ozet avp-metin-ozet', M.mdOzet);
      let kok, tetik;
      if (!x.dar) {
        kok = el('details', 'st-acilir avp-metin-ac');
        const sm = el('summary');
        sm.appendChild(el('span', 'avp-revize-ad', M.mdAc)); sm.appendChild(ozet);
        kok.appendChild(sm);
        const ic = el('div', 'st-acilir-ic avp-metin-ic');
        eylem.appendChild(onB); eylem.appendChild(kyB); eylem.appendChild(vzB);
        ic.appendChild(giris); ic.appendChild(gruplar); ic.appendChild(hataK); ic.appendChild(eylem); ic.appendChild(dp);
        kok.appendChild(ic);
        kok.open = !!tk.acik;
        kok.addEventListener('toggle', () => { tk.acik = kok.open; });
        tetik = sm;
      } else {
        kok = el('div', 'avp-metin-satir');
        tetik = dugme('', 'btn-cizgi avp-metin-ac-dugme', () => sayfaAc());
        tetik.setAttribute('aria-haspopup', 'dialog');
        tetik.appendChild(el('span', 'avp-revize-ad', M.mdAc)); tetik.appendChild(ozet);
        kok.appendChild(tetik);
        dlg = el('dialog', 'ck-modal avp-metin-dlg');
        const fm = el('form', 'ck-modal__ic avp-metin-form'), bs = el('div', 'ck-modal__bas'), h = el('h2', 'ck-modal__baslik', M.mdAc);
        fm.method = 'dialog'; fm.noValidate = true;
        h.id = kimlik('mt'); dlg.setAttribute('aria-labelledby', h.id); dlg.setAttribute('data-ck-disari-kapat', 'hayir');   // yazılan metin zemin tıklamasıyla kaybolmaz
        const kp = dugme('\u00d7', 'btn-metin avp-metin-kapat', () => kapat());
        kp.setAttribute('aria-label', M.mdKapat);
        bs.appendChild(h); bs.appendChild(kp); fm.appendChild(bs);
        const gv = el('div', 'ck-modal__govde avp-metin-govde');
        gv.appendChild(giris); gv.appendChild(gruplar); gv.appendChild(hataK); gv.appendChild(dp);
        fm.appendChild(gv);
        const ay = el('div', 'ck-modal__ayak avp-metin-eylem');
        ay.appendChild(vzB); ay.appendChild(onB); ay.appendChild(kyB);
        fm.appendChild(ay);
        fm.addEventListener('submit', e => { e.preventDefault(); });   // Enter girdide kaydetmez; Kaydet düğmesi açıkça
        dlg.appendChild(fm);
        kok.appendChild(dlg);
      }
      ozetYaz();
      function sayfaAc() {
        if (!dlg) return;
        const ck = w.ck;
        if (ck && typeof ck.baslat === 'function') { try { ck.baslat(kok); } catch (e) { /* yok */ } }   // kit modalBagla (bir kez): data-ck-disari-kapat geçerli olur
        if (ck && ck.modal && typeof ck.modal.ac === 'function') ck.modal.ac(dlg, tetik);
        else if (typeof dlg.showModal === 'function') { dlg.showModal(); if (alanlar[0]) alanlar[0].g.focus(); }
      }
      /* sayfa kapanır; Promise 'close' olayından SONRA çözülür (kit odağı tetikleyiciye o olayda verir: sonraki odak onu ezmesin) */
      function kapat() {
        if (!dlg || !dlg.open) return Promise.resolve();
        return new Promise(coz => {
          let bitti = false;
          const son = () => { if (bitti) return; bitti = true; coz(); };
          dlg.addEventListener('close', () => setTimeout(son, 0), { once: true });
          setTimeout(son, 400);   // close olayı gelmezse (eski tarayıcı) beklemez
          const ck = w.ck;
          try { if (ck && ck.modal && typeof ck.modal.kapat === 'function') ck.modal.kapat(dlg); else dlg.close(); } catch (e) { son(); }
        });
      }
      function ac() {
        if (dlg) { sayfaAc(); return; }
        kok.open = true; tk.acik = true;
        const ilk = alanlar.find(o => o.g.getAttribute('aria-invalid') === 'true') || alanlar[0];
        if (ilk) ilk.g.focus();
      }

      /* --- önizleme notu (önizleme kaydedilmemiş metni gösterirken) --- */
      function notYaz(on) {
        const yer = x.notYer;
        if (!yer) return;
        yer.textContent = '';
        notB.length = 0;
        if (!on) return;
        const k = el('div', 'ck-uyari avp-uyari avp-metin-not'), g = el('div', 'ck-uyari__govde'), p = el('p', 'ck-uyari__metin', M.mdNot), ey = el('div', 'ck-uyari__eylem');
        p.tabIndex = -1;
        g.appendChild(p); k.appendChild(g);
        notB.push(dugme(M.mdKaydet, 'btn-cizgi btn-kucuk avp-metin-not-kaydet', () => kaydet()));
        notB.push(dugme(M.mdDon, 'btn-metin btn-kucuk avp-metin-not-don', () => { if (!mesgul) ac(); }));
        notB.forEach(b => ey.appendChild(b));
        k.appendChild(ey);
        if (mesgul) mesgulYaz(true);
        yer.appendChild(k);
        return p;
      }
      function onizle() {
        if (mesgul || birakildi) return Promise.resolve(false);
        const l = yerelKontrol();
        if (hatalaraGit(l)) return Promise.resolve(false);
        const u = uygula(x.proje, x.L, tk.deg);
        if (!u.n) { dp.textContent = M.mdYok; return Promise.resolve(false); }
        dp.textContent = '';
        tk.onizlendi = true; ozetYaz();
        const np = notYaz(true);
        return kapat().then(() => {
          /* iki kipte de odak İndir'in altındaki notta (ne gördüğünü söyler; Kaydet / Düzeltmeye dön orada). Kaydırmayı arayüz yapar:
             geniş ekranda panel uzunsa önizleme görünür alanın dışında kalır */
          if (np) { try { np.focus({ preventScroll: true }); } catch (e) { np.focus(); } }
          return x.onizle(u.L, u.t);
        }).then(ok => {
          const m = ok === false ? M.mdOnizHata : M.mdOnizlendi;
          if (!dlg) dp.textContent = m;   // panele dönünce de görünür
          o.duyur(m);
          return ok !== false;
        });
      }
      function vazgec() {
        if (mesgul) return;   // kayıt sürüyor: sunucu yazarken taslak atılmaz (kart kaydedilenle kurulur)
        const onc = tk.onizlendi;
        tk.deg = {}; tk.onizlendi = false;
        alanlar.forEach(z => { z.g.value = z.a.deger; z.say(); hataYaz(z, ''); });
        genelHata(null); dp.textContent = '';
        notYaz(false); ozetYaz();
        if (onc) x.onizle(null, 0);
        if (dlg) kapat(); else { kok.open = false; tk.acik = false; tetik.focus(); }   // dar: kit odağı satır düğmesine verir
      }
      /* kayıt sürerken: Kaydet düğmeleri meşgul, öbür eylemler pasif, alanlar salt okunur (gönderilen metinle ekrandaki ayrışmasın) */
      function mesgulYaz(on) {
        mesgul = on;
        const kd = [kyB, notB[0]].filter(Boolean), pa = [onB, vzB, notB[1]].filter(Boolean);
        kd.concat(pa).forEach(b => {
          if (!on) { b.removeAttribute('aria-busy'); b.removeAttribute('aria-disabled'); return; }
          b.setAttribute('aria-disabled', 'true');
          if (kd.indexOf(b) >= 0) b.setAttribute('aria-busy', 'true');
        });
        alanlar.forEach(z => { z.g.readOnly = on; });
      }
      /* sunucu reddi: yol alanına (sahne düzeyindeki kural o sahnenin ilk değişen alanına), yoksa genel kutu */
      function sunucuHata(h, fl) {
        const e = h && h.ek ? h.ek : {};
        if (h && h.kod === 'bad_input' && e.field === 'metin' && typeof e.yol === 'string') {
          let o = alanlar.find(z => z.a.yol === e.yol);
          if (!o) o = alanlar.find(z => z.a.yol.indexOf(e.yol + '.') === 0 && fl.some(q => q.yol === z.a.yol));
          if (!o) o = alanlar.find(z => fl.some(q => q.yol === z.a.yol));
          if (o) {
            hataYaz(o, hataKod(e.kod, Number(e.max) || o.a.max, M, o.a.tur));
            if (dlg && !dlg.open) sayfaAc(); else if (!dlg && !kok.open) { kok.open = true; tk.acik = true; }
            hatalaraGit([o]);
            return;
          }
        }
        if (dlg && !dlg.open) sayfaAc(); else if (!dlg && !kok.open) { kok.open = true; tk.acik = true; }
        genelHata(h || { kod: 'genel' });
      }
      function kaydet() {
        if (mesgul || birakildi) return Promise.resolve(false);
        const fl = farklar(x.proje, tk.deg);
        genelHata(null);
        if (!fl.length) { dp.textContent = M.mdYok; return Promise.resolve(false); }
        const l = yerelKontrol();
        if (l.length) { if (dlg && !dlg.open) sayfaAc(); else if (!dlg && !kok.open) { kok.open = true; tk.acik = true; } hatalaraGit(l); return Promise.resolve(false); }
        const geri = fl.map(z => ({ yol: z.yol, metin: yolOku(x.proje, z.yol) }));
        const gonder = {};
        fl.forEach(z => { gonder[z.yol] = z.metin; });   // kart sunucuya giden metinle kurulur (ekrandaki son hâlle değil)
        mesgulYaz(true); dp.textContent = M.mdKaydediliyor;
        if (dlg ? !dlg.open : !kok.open) o.duyur(M.mdKaydediliyor);   // form kapalıyken (nottaki Kaydet) durum satırı okunmaz
        return Promise.resolve().then(() => x.kaydet(fl)).then(s => {
          mesgulYaz(false);
          const u = uygula(x.proje, x.L, gonder);
          TASLAK.delete(id);
          birakildi = true;   // bu panel eski metne bağlı: kart yeni metinle yeniden kurulur
          const es = TOAST.get(id);
          if (es && typeof es.kapat === 'function') { try { es.kapat(); } catch (e) { /* yok */ } }
          TOAST.delete(id);
          return kapat().then(() => {
            const yeni = x.yenile(u.proje, u.L, s && s.metin_duzen);
            const t = toast(M.mdTamam, yeni, () => geriAl(geri));
            if (t) TOAST.set(id, t);
            return true;
          });
        }, h => { mesgulYaz(false); dp.textContent = ''; sunucuHata(h, fl); return false; });
      }
      /* Geri al: önceki metinler aynı uçla (ücretsiz) geri yazılır; kart o anki hâliyle yeniden kurulur */
      function geriAl(geri) {
        return Promise.resolve().then(() => x.kaydet(geri)).then(s => {
          const deg = {};
          geri.forEach(z => { deg[z.yol] = z.metin; });
          const u = uygula(r.proje, r.sahneler, deg);
          TOAST.delete(id);
          const ta = TASLAK.get(id);
          if (!ta || !farklar(u.proje, ta.deg).length) TASLAK.delete(id);   // o sırada açılmış taslak (yeni yazılan) silinmez
          const yeni = x.yenile(u.proje, u.L, s && s.metin_duzen);
          if (yeni && typeof yeni.focus === 'function') yeni.focus();
          o.duyur(M.mdGeriAlindi);
        }, () => { toast(M.mdGeriHata, null, null, 'hata'); });
      }
      function toast(metin, odak, fn, tur) {
        const ck = w.ck;
        if (!ck || typeof ck.toast !== 'function') { o.duyur(metin); return null; }
        const t = { metin, tur: tur || 'basari' };
        if (fn) { t.eylem = M.mdGeriAl; t.eylemFn = fn; }
        if (odak) t.odakGeri = odak;
        try { return ck.toast(t) || null; } catch (e) { o.duyur(metin); return null; }
      }
      if (tk.onizlendi && farklar(x.proje, tk.deg).length) notYaz(true);   // kart yeniden kuruldu, taslak sürüyor
      return {
        kok, tetik, ac, kaydet, onizle, vazgec, alanlar,
        birak() { birakildi = true; if (dlg && dlg.open) { try { dlg.close(); } catch (e) { /* yok */ } } },
      };
    }
    return { grup, kutuphane, duzelt };
  }

  return Object.freeze({ METIN, ORAN, FPS, sahneMetni, filmYap, toplamSn, kareler, kutuphaneAd, kotaMi, boyutMu, kayitDosya, kur,
    AD, MD_MAX, metinSinir, yolCoz, yolOku, kodOkur, metinAlanlar, farklar, uygula, hataKod, sayacSayilari, saatDk, isikHesap });
});
