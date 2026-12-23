/* SMC AI Video — Brif ayrıntıları + yazı tabloları (F12-6). window.SmcAvBrif; Node'da module.exports (testler).
   KOD/HATA/GUNLUK/AI_HATA: aivideo.js'in kalite kodu ve hata metni tabloları (aivideo.js ≤900 satır sınırı için aynen taşındı).
   form({EN}) → { kok, goster(y), anlik(), geri(x), doldur(brif), oku() }: Ayrıntılar › İçerik grubundaki "Yaratıcı mod için brif" bölümü
   (UX bölüm 3 G4-4: iç içe açılır değil; başlıklı düz grup, role=group + aria-labelledby; madde sayıları her listenin başlığında):
   ana mesajlar ≤3, aynen kullanılacak ifadeler ≤4, görsel fikirler ≤5, şekil dili, foto hissi. Yalnız Yaratıcı kipte görünür ve
   oku() plan gövdesine brif_ek olarak gider. Sınırlar sunucunun BRIF_SINIR'ı ile aynı; istemci kırpar, sunucu 400 dönmez.
   Madde rozetleri: kullanıcının eklediği ve sunucunun konudan çıkardığı ifadeler "senin ifaden", modelin önerileri "öneri".
   Güvenlik: DOM yalnız createElement/textContent/setAttribute. */
(function (kok, kur) {
  'use strict';
  const api = kur(kok);
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && !kok.SmcAvBrif) kok.SmcAvBrif = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (kok) {
  'use strict';
var KOD={
  sema:['Film yapısı geçersiz.','The film structure is invalid.'],kanca:['İlk sahne kanca olmalı ve kesmeyle başlamalı.','The first scene must be a hook that starts with a cut.'],
  kapak:['İlk sahnede kapak yazısı yok.','The first scene has no cover text.'],doruk_yok:['Doruk sahnesi yok; bir sahnenin bölümünü Doruk yap.','No peak scene; set one scene\'s part to Peak.'],
  doruk_cok:['Birden fazla Doruk sahnesi var; yalnız birini bırak.','More than one Peak scene; keep only one.'],doruk_disi:['Doruk filmin ortasına (%30–60) düşmüyor.','The peak does not fall in the middle (30–60%) of the film.'],
  okuma_suresi:['Bu sahne yazıyı okumaya yetmeyecek kadar kısa.','This scene is too short to read its text.'],kapanis_kisa:['Kapanış sahnesi 1,5 saniyeden kısa.','The closing scene is shorter than 1.5 seconds.'],
  satir_uzun:['Bir satırda çok kelime var; satırı böl.','A line has too many words; split it.'],flash_cok:['Çok fazla flaş geçişi var (en çok 2).','Too many flash transitions (max 2).'],
  flash_siki:['Flaş geçişleri çok sık.','Flash transitions are too close together.'],parcacik_ardisik:['Parçacık efekti art arda iki sahnede.','Particle effect on two scenes in a row.'],
  sure_hedef_disi:['Film süresi hedeften uzak','Film length is off target'],satir_genis:['Satır geniş; ekranda küçük görünebilir.','Line is wide; it may look small on screen.'],
  birim_cift:['Birim hem değerde hem birim alanında yazılı.','The unit appears both in the value and the unit field.'],dil_degisimi_cok:['Sahne türü çok sık değişiyor.','Scene types change too often.'],
  temsili_veri:['Grafik verisi kaynaksız; videoda "Temsili" rozeti görünür.','Chart data has no source; the video shows a "Representative" badge.'],
  marka_renk_yok:['Marka paleti için en az 2 geçerli renk gerekli; SMC amber kullanıldı.','Brand palette needs at least 2 valid colors; SMC amber was used.']
};
var HATA={
  not_found:['AI Video bu hesapta açık değil.','AI Video is not enabled for this account.'],login_required:['Oturumun kapanmış; yeniden giriş yap.','Your session has ended; please sign in again.'],
  not_ready:['Servis şu an hazır değil; birazdan tekrar dene.','The service is not ready; try again shortly.'],bad_input:['Bir alan geçersiz; konuyu ve ayarları kontrol et.','A field is invalid; check the topic and settings.'],
  too_large:['İstek çok büyük; konuyu ve rakamları kısalt.','The request is too large; shorten the topic and figures.'],trial_ended:['Deneme süren bitti; devam etmek için paket seç.','Your trial has ended; choose a plan to continue.'],
  plan:['Bu özellik paketinde yok; paketini yükselt.','This feature is not in your plan; upgrade to use it.'],migration_pending:['Bakım sürüyor; birkaç dakika sonra tekrar dene.','Maintenance in progress; try again in a few minutes.'],
  daily_usd_cap:['Bugünkü AI kapasitesi doldu; yarın tekrar dene.','Today\'s AI capacity is used up; try again tomorrow.'],quota:['Bu ayki video hakkın bitti.','Your video allowance for this month is used up.'],
  bot:['Güvenlik doğrulaması geçilemedi; sayfayı yenileyip tekrar dene.','Security check failed; reload the page and try again.'],llm_busy:['AI şu an yoğun; biraz sonra tekrar dene.','AI is busy right now; try again shortly.'],
  llm_timeout:['AI zamanında yanıt vermedi.','AI did not respond in time.'],llm_fail:['AI geçerli bir plan üretemedi.','AI could not produce a valid plan.'],invalid_output:['AI geçerli bir plan üretemedi.','AI could not produce a valid plan.'],
  refused:['AI bu konuyu işlemedi; konuyu değiştirip dene.','AI declined this topic; try a different one.'],
  email_unverified:['Önce e-posta adresini doğrula. Doğrulama e-postasını Hesap sayfasından yeniden gönderebilirsin.','Please verify your email first. You can resend the verification email from the Account page.'],
  ag:['Bağlantı kurulamadı; internetini kontrol et.','Could not connect; check your internet.'],zaman:['İstek zaman aşımına uğradı.','The request timed out.'],vazgec:['İstek iptal edildi.','Request cancelled.'],
  bicim:['Yanıt okunamadı.','The response could not be read.'],oturum:['Önce giriş yap.','Please sign in first.'],
  kredi_yetersiz:['Yeterli kredin yok.','Not enough credits.'],yaratici_kapasite:['Yaratıcı kip bugün dolu, standart kiple devam et.','Creative mode is full today; continue with Standard mode.'],yaratici_yok:['Yaratıcı mod bu hesapta açık değil.','Creative mode is not enabled for this account.'],busy:['Şu an yoğunluk var; sahne şablonla çizildi.','We\'re busy right now; the scene used a template.'],sahne_limit:['Bu proje için yeniden üretme hakkı doldu.','No more regenerations for this project.']
};
var GUNLUK={plan:['Bugünkü AI Video oluşturma hakkın bitti; yarın yenilenir.','You have used today\'s AI Video creations; they reset tomorrow.'],user:['Bugünkü üretim hakkın bitti; yarın yenilenir.','You have used today\'s generations; they reset tomorrow.'],
  revize:['Bugünkü düzeltme hakkın bitti.','You have used today\'s revisions.'],istem:['Bugünkü istem geliştirme hakkın bitti; yarın yenilenir.','You have used today\'s prompt improvements; they reset tomorrow.'],proje:['Bu projedeki düzeltme hakkın doldu.','This project\'s revisions are used up.'],ip:['Bu ağdan bugün çok istek geldi.','Too many requests from this network today.'],sahne:['Bugünkü özel sahne hakkın bitti; sahne şablonla çizildi.','You have used today\'s custom scenes; the scene used a template.']};
var AI_HATA=['llm_busy','llm_timeout','llm_fail','invalid_output','refused'];

  /* ---------- Brif ayrıntıları ---------- */
  /* [anahtar, en çok madde, en çok karakter, en az karakter, rozet kaynağı (istem yanıtı), TR ad, EN ad, TR ipucu, EN ipucu] */
  const LISTE = [
    ['ana_mesajlar', 3, 80, 3, 'oneri', 'Ana mesajlar', 'Key messages', 'En çok 3. Sahneler bu mesajları taşır.', 'Up to 3. The scenes carry these messages.'],
    ['zorunlu_ifadeler', 4, 48, 2, 'sen', 'Aynen kullanılacak ifadeler', 'Exact phrases', 'En çok 4. Yalnız istemde aynen geçen ifadeler kullanılır; istemde olmayan ifade yok sayılır.', 'Up to 4. Only phrases that appear word for word in your prompt are used; others are ignored.'],
    ['gorsel_oneriler', 5, 50, 3, 'oneri', 'Görsel fikirler', 'Visual ideas', 'En çok 5. Rakam, logo ve emoji yazma.', 'Up to 5. No numbers, logos or emoji.'],
  ];
  const SEKIL = [['oto', 'Otomatik', 'Auto'], ['yumusak', 'Yumuşak', 'Soft'], ['keskin', 'Keskin', 'Sharp'], ['organik', 'Organik', 'Organic'], ['cizgisel', 'Çizgisel', 'Line']];
  const FOTO = [['yok', 'Yok', 'Off'], ['his', 'Fotoğraf hissi', 'Photo feel']];
  let sayac = 0;
  const uid = o => 'avb-' + o + '-' + (++sayac);
  const duz = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  /* tek madde: boşluk sadeleşir, en çok mx karakter (kod noktası), en az mn karakter yoksa '' */
  function madde(s, mx, mn) { const a = Array.from(duz(s)).slice(0, mx).join('').trim(); return Array.from(a).length >= mn ? a : ''; }
  const katla = s => s.toLocaleLowerCase('tr');
  /* liste: [{m, k, e}] → temiz, tekil (büyük/küçük harf duyarsız), en çok n. e: kullanıcı elle ekledi (İstemi geliştir silmez) */
  function temizle(l, L) {
    const out = [];
    for (const x of Array.isArray(l) ? l : []) {
      const o = typeof x === 'string' ? { m: x, k: L[4] } : x && typeof x === 'object' ? x : null;
      const m = o ? madde(o.m, L[2], L[3]) : '';
      if (!m || out.some(y => katla(y.m) === katla(m))) continue;
      const y = { m, k: o.k === 'sen' ? 'sen' : 'oneri' };
      if (o.e === true) y.e = true;
      out.push(y);
      if (out.length >= L[1]) break;
    }
    return out;
  }
  const enumSec = (v, liste, vars) => (liste.some(x => x[0] === v) ? v : vars);

  function form(o) {
    const EN = !!(o && o.EN), d = EN ? 1 : 0, T = (tr, en) => (EN ? en : tr), doc = kok.document;
    const el = (ad, sinif, yazi) => { const e = doc.createElement(ad); if (sinif) e.className = sinif; if (yazi != null) e.textContent = yazi; return e; };
    const det = el('div', 'av-brif'), bas = el('p', 'av-brif-baslik', T('Yaratıcı mod için brif', 'Brief for Creative mode')), ic = det;
    bas.id = uid('bas'); det.setAttribute('role', 'group'); det.setAttribute('aria-labelledby', bas.id); det.appendChild(bas); det.hidden = true;
    ic.appendChild(el('p', 'ipucu', T('İstemi geliştir bu alanları doldurur; madde ekleyip silebilirsin. Yalnız Yaratıcı kipte kullanılır.',
      'Improve prompt fills these in; you can add and remove items. Used in Creative mode only.')));
    const veri = {}, ciz = {}, elle = { sekil_dili: false, foto_hissi: false };
    for (const L of LISTE) {
      const k = L[0], fs = el('fieldset', 'av-brif-grup'), lg = el('legend'), say = el('span', 'av-brif-sayi');
      lg.appendChild(doc.createTextNode(L[5 + d] + ' ')); lg.appendChild(say); fs.appendChild(lg);
      const ip = el('p', 'ipucu', L[7 + d]); ip.id = uid('ip'); fs.appendChild(ip);
      /* AX15 (A 6.1): girdi uygulamanın alanı (st-girdi: 16 px, --kontrol yüksekliği; dokunmatikte ve ≤860'ta 44 px), Ekle normal boy:
         ikisi aynı satırda aynı yükseklikte (aivideo.css AX15) */
      const ul = el('ul', 'av-brif-liste'), sat = el('div', 'av-brif-ekle'), gi = el('input', 'st-girdi'), ek = el('button', 'btn btn-cizgi', T('Ekle', 'Add'));
      /* maxLength UTF-16 birimi sayar (emoji 2); asıl sınır madde() kod noktasıyla → tarayıcı sınırı geniş tutulur */
      const dr = el('p', 'ipucu av-brif-durum'); dr.setAttribute('role', 'status'); dr.setAttribute('aria-live', 'polite');
      const bildir = t => { dr.textContent = t; };
      gi.type = 'text'; gi.maxLength = L[2] * 2; gi.id = uid(k); gi.name = 'brif_' + k; gi.setAttribute('aria-label', T('Yeni madde: ', 'New item: ') + L[5 + d]);
      gi.setAttribute('aria-describedby', ip.id); ek.type = 'button';
      /* inceleme A1–A3/A5: her sonuç duyurulur; tekrar ya da kısa maddede yazı kutuda kalır */
      const ekle = () => {
        if (!duz(gi.value)) { bildir(''); return; }
        if (veri[k].length >= L[1]) { bildir(T('Liste dolu (' + L[1] + '/' + L[1] + '). Yeni madde için önce birini sil.', 'The list is full (' + L[1] + '/' + L[1] + '). Remove an item first.')); return; }
        const m = madde(gi.value, L[2], L[3]);
        if (!m) { bildir(T('Madde en az ' + L[3] + ' karakter olmalı.', 'An item needs at least ' + L[3] + ' characters.')); return; }
        if (veri[k].some(y => katla(y.m) === katla(m))) { bildir(T('Bu madde zaten listede.', 'This item is already in the list.')); return; }
        veri[k] = temizle(veri[k].concat([{ m, k: 'sen', e: true }]), L); gi.value = ''; ciz[k](); gi.focus();
        bildir(T('Eklendi: ', 'Added: ') + m);
      };
      ek.addEventListener('click', ekle);
      /* Enter formu göndermesin (gönderim hak düşer): maddeyi ekler */
      gi.addEventListener('keydown', e => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        /* IME (Türkçe dışı klavye) seçimini onaylayan Enter madde eklemez */
        if (e.isComposing || e.keyCode === 229) return;
        ekle();
      });
      sat.appendChild(gi); sat.appendChild(ek); fs.appendChild(ul); fs.appendChild(sat); fs.appendChild(dr); ic.appendChild(fs);
      veri[k] = [];
      ciz[k] = () => {
        while (ul.firstChild) ul.removeChild(ul.firstChild);
        veri[k].forEach((x, i) => {
          const li = el('li', 'av-brif-madde'), r = el('span', 'av-brif-rozet', x.k === 'sen' ? T('senin ifaden', 'your wording') : T('öneri', 'suggestion'));
          const sil = el('button', 'btn btn-hafif btn-kucuk', T('Sil', 'Remove'));
          r.setAttribute('data-kaynak', x.k); sil.type = 'button'; sil.setAttribute('aria-label', T('Sil: ', 'Remove: ') + x.m);
          sil.addEventListener('click', () => { veri[k].splice(i, 1); ciz[k](); gi.focus(); bildir(T('Silindi: ', 'Removed: ') + x.m); });
          li.appendChild(el('span', 'av-brif-metin', x.m)); li.appendChild(r); li.appendChild(sil); ul.appendChild(li);
        });
        ul.hidden = !veri[k].length;
        say.textContent = '(' + veri[k].length + '/' + L[1] + ')';
        /* dolu listede Ekle kapanmaz (odakta kalır, basınca neden söylenir); kutu ipucuyla birlikte durumu da okur */
        const dolu = veri[k].length >= L[1];
        ek.setAttribute('aria-disabled', dolu ? 'true' : 'false');
        gi.setAttribute('aria-describedby', dolu ? ip.id + ' ' + dr.id : ip.id);
        if (!dolu && /^(Liste dolu|The list is full)/.test(dr.textContent)) bildir('');
      };
      dr.id = uid('dr');
    }
    const izgara = el('div', 'av-izgara');
    const secKur = (ad, liste, isim) => {
      const kap = el('div', 'alan-k'), l = el('label', null, ad), s = el('select');
      for (const x of liste) { const op = el('option', null, x[d + 1]); op.value = x[0]; s.appendChild(op); }
      s.id = uid(isim); s.name = 'brif_' + isim; l.htmlFor = s.id; s.value = liste[0][0];
      s.addEventListener('change', () => { elle[isim] = true; });
      kap.appendChild(l); kap.appendChild(s); izgara.appendChild(kap);
      return s;
    };
    const sekil = secKur(T('Şekil dili', 'Shape language'), SEKIL, 'sekil_dili'), foto = secKur(T('Foto hissi', 'Photo feel'), FOTO, 'foto_hissi');
    ic.appendChild(izgara);
    function cizHepsi() { for (const L of LISTE) ciz[L[0]](); }
    /* anlik/geri: Geri al için tam durum (rozetlerle) */
    function anlik() {
      const y = { sekil_dili: sekil.value, foto_hissi: foto.value, elle: { sekil_dili: elle.sekil_dili, foto_hissi: elle.foto_hissi } };
      for (const L of LISTE) y[L[0]] = veri[L[0]].map(x => (x.e ? { m: x.m, k: x.k, e: true } : { m: x.m, k: x.k }));
      return y;
    }
    function geri(x) {
      const b = x && typeof x === 'object' ? x : {};
      for (const L of LISTE) veri[L[0]] = temizle(b[L[0]], L);
      sekil.value = enumSec(b.sekil_dili, SEKIL, 'oto'); foto.value = enumSec(b.foto_hissi, FOTO, 'yok');
      const e = b.elle && typeof b.elle === 'object' ? b.elle : {};
      elle.sekil_dili = e.sekil_dili === true; elle.foto_hissi = e.foto_hissi === true;
      cizHepsi();
    }
    /* doldur(brif): İstemi geliştir (yaratıcı) yanıtı; zorunlu ifadeler kullanıcınındır, öteki maddeler model önerisi → yazılan alan sayısı.
       İnceleme D4: elle eklenen maddeler ve elle seçilen şekil/foto korunur; önce elle olanlar, sonra model (tekrar ve sınır temizle'de) */
    function doldur(b) {
      const x = b && typeof b === 'object' ? b : {}, y = { elle: { sekil_dili: elle.sekil_dili, foto_hissi: elle.foto_hissi } };
      for (const L of LISTE) {
        const el2 = veri[L[0]].filter(z => z.e);
        y[L[0]] = el2.concat((Array.isArray(x[L[0]]) ? x[L[0]] : []).filter(s => typeof s === 'string').map(m => ({ m, k: L[4] })));
      }
      y.sekil_dili = elle.sekil_dili ? sekil.value : x.sekil_dili; y.foto_hissi = elle.foto_hissi ? foto.value : x.foto_hissi;
      geri(y);
      return say();
    }
    /* say() → dolu alan sayısı: dolu listeler + Otomatik olmayan şekil dili + açık foto hissi (doldur'un dönüşü; AX15: Ayrıntılar özeti "AI doldurdu (n alan)") */
    function say() {
      let n = 0;
      for (const L of LISTE) if (veri[L[0]].length) n++;
      if (sekil.value !== 'oto') n++;
      if (foto.value !== 'yok') n++;
      return n;
    }
    /* oku() → brif_ek ya da null (hepsi boş/varsayılan). Yalnız düz metin listeleri; silinen madde zaten veride yok */
    function oku() {
      const y = {};
      let dolu = false;
      for (const L of LISTE) { y[L[0]] = temizle(veri[L[0]], L).map(x => x.m); if (y[L[0]].length) dolu = true; }
      y.sekil_dili = enumSec(sekil.value, SEKIL, 'oto'); y.foto_hissi = enumSec(foto.value, FOTO, 'yok');
      if (y.sekil_dili !== 'oto' || y.foto_hissi !== 'yok') dolu = true;
      return dolu ? y : null;
    }
    function goster(v) { det.hidden = !v; }
    cizHepsi();
    return { kok: det, goster, anlik, geri, doldur, oku, say };
  }

  /* ---------- UX adım 1 (O1, O11): tek durum kutusu + maliyet satırı ----------
     durum(kap, o) → kap'ı (yoksa yeni div) kit uyarısına çevirir: .ck-uyari[.ck-uyari--uyari|--hata].av-durum > .ck-uyari__govde >
     p.ck-uyari__metin (+ p.ck-durum__kod) + .ck-uyari__eylem (tek eylem). o = {EN, tur: 'bilgi'|'uyari'|'hata', metin, kod: 'AV-503',
     eylem: {yukselt:true} | {tekrar:fn, birincil?} | {yazi, fn}}. Sınır/kota uyarı, arıza hata, kullanıcının kendi Vazgeç'i bilgi (durumTur); geçici
     arızada "Tekrar dene" (tekrarMi). İç kod yalnız ck-durum__kod'da: metnin sonundaki " Hata kodu: AV-503." kodun satırına taşınır.
     Kutuya rol verilmez: metin duyur() ile okunur (çift okuma olmaz). Planını yükselt var olan planlar sayfasına gider (data-ck-yukselt: panel.js
     ikinci bağlantı eklemez). Düğme SMC btn sisteminde (btn-cizgi btn-kucuk); amber yalnız sayfanın tek birincilinde kalır.
     AX8 (O16): kod satırı kit/Editör kalıbında "Kod: AV-503" / "Code: AV-503" (kodun kendisi aynen). AX8 (A 5.1): tekrar.birincil → düğme
     btn-ana + data-birincil (sayfanın tek birincili kutudaki Tekrar dene olur; çağıran kendi birincilini o sürece ikincile indirir).
     AX8 inceleme: sınır/kota kodları 5xx ile gelse de (daily_usd_cap, yaratici_kapasite: sunucu 503) geçici arıza sayılmaz; Tekrar dene çıkmaz. */
  const DURUM_UYARI = ['quota', 'trial_ended', 'plan', 'kredi_yetersiz', 'daily_limit', 'daily_usd_cap', 'yaratici_kapasite', 'taslak_dolu', 'too_large'];
  const TEKRAR = ['llm_busy', 'llm_timeout', 'llm_fail', 'invalid_output', 'not_ready', 'migration_pending', 'ag', 'zaman', 'bicim'];
  const durumTur = r => (r && r.kod === 'vazgec' ? 'bilgi' : r && DURUM_UYARI.indexOf(r.kod) >= 0 ? 'uyari' : 'hata');
  const tekrarMi = r => !!r && typeof r === 'object' && DURUM_UYARI.indexOf(r.kod) < 0 && (TEKRAR.indexOf(r.kod) >= 0 || Number(r.durum) >= 500);
  function durum(kap, o) {
    const x = o || {}, EN = !!x.EN, doc = kok.document, tur = x.tur === 'uyari' || x.tur === 'hata' ? x.tur : 'bilgi';
    const el = (ad, sinif, yazi) => { const e = doc.createElement(ad); if (sinif) e.className = sinif; if (yazi != null) e.textContent = yazi; return e; };
    const k = kap || el('div'), kod = typeof x.kod === 'string' && /^[A-Z]{2}-\d{3}$/.test(x.kod) ? x.kod : '';
    let m = duz(x.metin);
    if (kod) m = m.replace(' Hata kodu: ' + kod + '.', '').replace(' Error code: ' + kod + '.', '').trim();
    k.className = 'ck-uyari' + (tur === 'bilgi' ? '' : ' ck-uyari--' + tur) + ' av-durum';
    k.textContent = '';
    const g = el('div', 'ck-uyari__govde');
    g.appendChild(el('p', 'ck-uyari__metin', m));
    if (kod) g.appendChild(el('p', 'ck-durum__kod', (EN ? 'Code: ' : 'Kod: ') + kod));
    k.appendChild(g);
    const e = x.eylem && typeof x.eylem === 'object' ? x.eylem : null;
    let b = null;
    /* formda görünür başka bir yükseltme bağlantısı (kip seçicideki) varsa ikincisi eklenmez: formda tek bağlantı (puan 3 c) */
    const fm = kap && kap.closest ? kap.closest('form') : null;
    const baska = fm ? Array.prototype.some.call(fm.querySelectorAll('[data-ck-yukselt]'), (a) => !k.contains(a) && !(a.closest && a.closest('[hidden]'))) : false;
    if (e && e.yukselt && !baska) {
      b = el('a', 'ck-yukselt__bag', EN ? 'Upgrade your plan' : 'Planını yükselt');
      b.href = EN ? '/en/pricing' : '/fiyatlar';
      b.setAttribute('data-ck-yukselt', '');
    } else if (e && (typeof e.tekrar === 'function' || (e.yazi && typeof e.fn === 'function'))) {
      b = el('button', 'btn ' + (e.tekrar && e.birincil === true ? 'btn-ana' : 'btn-cizgi') + ' btn-kucuk', e.tekrar ? (EN ? 'Try again' : 'Tekrar dene') : e.yazi);
      b.type = 'button';
      if (e.tekrar && e.birincil === true) b.setAttribute('data-birincil', '');
      b.addEventListener('click', e.tekrar || e.fn);
    }
    if (b) { const ey = el('div', 'ck-uyari__eylem'); ey.appendChild(b); g.appendChild(ey); }
    return k;
  }
  /* maliyet({EN, kalan:{ay,gun}, kredi, viral}) → birincil düğmenin üstündeki tek satır: bu üretimin neyi kullandığı + kalan hak.
     kredi: kip seçicinin gösterdiği kip ücreti (Standart/Yaratıcı; kredi görünmüyorsa 0 → "aylık video hakkından düşer").
     Viral (Yaratıcısız) ücreti Viral ipucunda yazar: burada yalnız kalan hak. Aynı projenin gün içindeki yeni planı sunucuda ücretsiz. */
  function maliyet(o) {
    const x = o || {}, T = (tr, en) => (x.EN ? en : tr), k = x.kalan, kr = Number(x.kredi) > 0 ? Math.floor(Number(x.kredi)) : 0;
    const p = [];
    if (!x.viral) p.push(kr ? T('Bu video ' + kr + ' kredi kullanır', 'This video uses ' + kr + ' credits') : T('Bu video aylık video hakkından düşer', 'This video counts against your monthly video allowance'));
    if (k && Number.isFinite(k.ay) && Number.isFinite(k.gun)) p.push(k.gun >= 1e5 ? T('sınırsız hak', 'unlimited allowance') : T('bu ay ' + k.ay + ', bugün ' + k.gun + ' video hakkın kaldı', k.ay + ' videos left this month, ' + k.gun + ' today'));
    return p.length ? p.join(' · ') + '.' : '';
  }

  return { KOD, HATA, GUNLUK, AI_HATA, LISTE, SEKIL, FOTO, form, durum, durumTur, tekrarMi, maliyet };
});
