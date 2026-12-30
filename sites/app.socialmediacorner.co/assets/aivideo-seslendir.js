/* AI Video (F8) — müzik parçası seçici, seslendirme (TTS) ve sesli önizleme. global SmcAvSeslendir.
   Ağ: yalnız API tabanına POST /gen/tts ve GET /gen/tts/sesler (Bearer; dış kaynak/CDN yok). Hak harcayan istek
   (yeni:true) YALNIZ kullanıcı onayından sonra gider; aynı videoda 24 saat içindeki değişiklikler rid ile hak harcamaz.
   AudioContext yalnız kullanıcı jestinde, eşzamanlı kurulur/sürdürülür (SmcAvSes.baglam). DOM yalnız textContent/createElement. */
(function (kok, kur) {
  'use strict';
  const api = kur(kok);
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && !kok.SmcAvSeslendir) kok.SmcAvSeslendir = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (kok) {
  'use strict';

  const TTS_MAX = 1500, SAHNE_MAX = 40, RID_KAR = 6000, RID_OM = 24 * 3600 * 1000 - 5 * 60 * 1000, ZAMAN_ASIMI = 30000;
  const TTS_ID = /^[a-z]{2}-[A-Z]{2}-[A-Za-z]{2,30}$/;
  const RID_RE = /^[A-Za-z0-9_-]{8,160}\.[A-Za-z0-9_-]{22}$/;
  const HIZ_SINIR = 1.15;
  /* F9C: listede en çok SES_MAX ses (sunucu ~30 yuva döner; eski 12 sınırı kalktı) */
  const SES_MAX = 40;
  /* sesDiz(sesler, d) → film dili d için sıralı liste: önce o dilin yerel sesleri, sonra o dilin öteki sesleri, sonra öteki
     dillerin çok dilli (cok) sesleri (sunucu sırasıyla); en çok SES_MAX. cok olmayan başka dil sesi gösterilmez. */
  function sesDiz(sesler, d) {
    const L = (Array.isArray(sesler) ? sesler : []).filter(s => s && typeof s.id === 'string' && typeof s.dil === 'string');
    return L.filter(s => s.dil === d && s.yerel).concat(L.filter(s => s.dil === d && !s.yerel), L.filter(s => s.dil !== d && s.cok))
      .slice(0, SES_MAX);
  }
  /* uç yokken (yerel deneme / eski worker) gösterilen yedek: sunucu tablosunun ilk yuvaları, aynı sıralama mantığıyla */
  const YEDEK_TABAN = Object.freeze([
    Object.freeze({ id: 'tr-TR-Kadin', dil: 'tr', ad: 'Derya', cinsiyet: 'kadin', yerel: true, cok: true }),
    Object.freeze({ id: 'tr-TR-Erkek', dil: 'tr', ad: 'Adam', cinsiyet: 'erkek', yerel: true, cok: true }),
    Object.freeze({ id: 'tr-TR-KadinB', dil: 'tr', ad: 'Duygu', cinsiyet: 'kadin', yerel: true, cok: true }),
    Object.freeze({ id: 'tr-TR-ErkekB', dil: 'tr', ad: 'Doğa', cinsiyet: 'erkek', yerel: true, cok: true }),
    Object.freeze({ id: 'en-US-Kadin', dil: 'en', ad: 'Hope', cinsiyet: 'kadin', yerel: true, cok: true }),
    Object.freeze({ id: 'en-US-Erkek', dil: 'en', ad: 'Mark', cinsiyet: 'erkek', yerel: true, cok: true }),
    Object.freeze({ id: 'en-US-Anlatici', dil: 'en', ad: 'Alicia', cinsiyet: 'kadin', yerel: false, cok: true }),
    Object.freeze({ id: 'en-GB-Erkek', dil: 'en', ad: 'Christopher', cinsiyet: 'erkek', yerel: true, cok: true }),
  ]);
  const YEDEK = Object.freeze({
    tr: Object.freeze(sesDiz(YEDEK_TABAN, 'tr')),
    en: Object.freeze(sesDiz(YEDEK_TABAN, 'en')),
  });
  /* LINK.ek(en, taban): ek paket formu tanıtım sitesinde; taban (köken) sayfadaki "Teklif al" bağlantısından okunur
     (kodda sabit dış adres yok). Taban bulunamazsa düğme gizlenir. */
  const LINK = Object.freeze({
    pro: en => (en ? '/en/pricing' : '/fiyatlar'),
    ek: (en, taban) => String(taban || '').replace(/\/+$/, '') + (en
      ? '/en/contact?konu=Extra%20voiceover%20pack%20(%2B6)#form'
      : '/iletisim?konu=Ek%20seslendirme%20paketi%20(%2B6)#form'),
  });
  /* tanitimKoku(doc) → https kökeni (menüdeki a[data-teklif]) ya da '' */
  function tanitimKoku(d) {
    try {
      const a = d && d.querySelector && d.querySelector('a[data-teklif]');
      const u = a ? new URL(a.href) : null;
      return u && u.protocol === 'https:' ? u.origin : '';
    } catch (_) { return ''; }
  }

  /* ---------- saf yardımcılar (Node testli) ---------- */
  const SON_NOKTA = /[.!?…:;,]$/;
  /* varsayilanMetin(sahne) → sahnenin satırlarından okunacak metin (kapanış dahil), en çok 1500 karakter */
  function varsayilanMetin(s) {
    const L = s && Array.isArray(s.satirlar) ? s.satirlar : [];
    return L.map(x => String(x == null ? '' : x).replace(/\s+/g, ' ').trim()).filter(Boolean)
      .map(x => (SON_NOKTA.test(x) ? x : x + '.')).join(' ').slice(0, TTS_MAX);
  }
  function varsayilanMetinler(film) {
    return (film && Array.isArray(film.sahneler) ? film.sahneler : []).slice(0, SAHNE_MAX).map(varsayilanMetin);
  }
  function ridGecerli(d, simdi) {
    const t = Number.isFinite(simdi) ? simdi : Date.now();
    return !!(d && typeof d.rid === 'string' && RID_RE.test(d.rid) && Number(d.ridSon) > t && Number(d.ridSon) <= t + RID_OM + 60000);
  }
  /* durumTemizle(x) → taslakta saklanan seslendirme durumu (ses, metinler, rid) ya da null */
  function durumTemizle(x, simdi) {
    if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
    const ses = typeof x.ses === 'string' && TTS_ID.test(x.ses) ? x.ses : '';
    const metinler = Array.isArray(x.metinler)
      ? x.metinler.slice(0, SAHNE_MAX).map(m => (typeof m === 'string' ? m.slice(0, TTS_MAX) : null)) : [];
    const r = { acik: x.acik === true, ses, metinler, rid: '', ridSon: 0, ridKar: 0 };
    if (ridGecerli(x, simdi)) {
      r.rid = x.rid; r.ridSon = Number(x.ridSon);
      const k = Math.round(Number(x.ridKar));
      r.ridKar = Number.isFinite(k) ? Math.min(RID_KAR, Math.max(0, k)) : 0;
    }
    return r;
  }
  /* sureUydurVurus(sesSn, vurusSn) → sesi hızlandırmadan sığdıran vuruş sayısı (1..32) */
  function sureUydurVurus(sn, vurusSn) {
    const v = Number(vurusSn) > 0 ? Number(vurusSn) : 0.5;
    return Math.min(32, Math.max(1, Math.ceil((Math.max(0, Number(sn) || 0) + 0.4) / v)));
  }
  /* sigar(sesSn, yerSn) → ses en çok ×1,15 hızlanarak sahneye sığıyor mu (aivideo-ses hizUyar ile aynı ölçü) */
  function sigar(sn, yer) { return sn / Math.max(0.5, yer - 0.4) <= HIZ_SINIR + 1e-9; }
  /* sesFiltre(sesler, dil) → film diline göre sıralı ses listesi (sesDiz); boşsa yedek */
  function sesFiltre(sesler, dil) {
    const d = dil === 'en' ? 'en' : 'tr';
    const l = sesDiz(sesler, d);
    return l.length ? l : YEDEK[d].slice();
  }
  /* sesGrupla(liste, en) → [{cinsiyet, baslik, sesler}] — önce kadın, sonra erkek; boş grup yok; grup içi sıra korunur */
  function sesGrupla(l, en) {
    const L = Array.isArray(l) ? l : [];
    return [
      { cinsiyet: 'kadin', baslik: en ? 'Female voices' : 'Kadın sesleri', sesler: L.filter(s => s && s.cinsiyet !== 'erkek') },
      { cinsiyet: 'erkek', baslik: en ? 'Male voices' : 'Erkek sesleri', sesler: L.filter(s => s && s.cinsiyet === 'erkek') },
    ].filter(g => g.sesler.length);
  }
  const sayi = v => (typeof v === 'number' && Number.isFinite(v) ? v : /^\d+$/.test(String(v == null ? '' : v)) ? Number(v) : null);

  /* hataMetni(hata, en, sahneI) → kullanıcıya gösterilecek TR/EN metin */
  function hataMetni(e, en, i) {
    const T = (tr, eng) => (en ? eng : tr);
    const kod = String(e && e.kod || 'genel'), sc = String(e && e.scope || ''), nd = String(e && e.neden || '');
    const n = Number.isInteger(i) && i >= 0 ? i + 1 : null;
    switch (kod) {
      case 'tts_kapali': return T('Seslendirme yakında.', 'Voiceover coming soon.');
      case 'not_ready': return T('Seslendirme şu an kullanılamıyor. Biraz sonra yeniden dene.', 'Voiceover isn’t available right now. Try again a little later.');
      case 'login_required': case 'oturum': return T('Seslendirme için giriş yap.', 'Sign in to use voiceover.');
      case 'email_unverified': return T('E-postanı doğrula, sonra seslendirme kullanılabilir.', 'Verify your email to use voiceover.');
      case 'tts_limit':
        if (sc === 'user') return T('Bugünkü sahne sesi sınırına ulaştın; yarın yenilenir.', 'You’ve hit today’s scene-audio limit; it renews tomorrow.');
        if (sc === 'month') return T('Bu ayın toplam seslendirme kotası doldu.', 'This month’s total voiceover quota is used up.');
        if (sc === 'ornek') return T('Bugünkü ücretsiz ses örneği sınırına ulaştın; yarın yenilenir.', 'You’ve hit today’s free voice-sample limit; it renews tomorrow.');
        if (sc === 'user_month') return T('Bu ayki seslendirme karakter sınırına ulaştın.', 'You’ve reached this month’s voiceover character limit.');
        if (sc === 'ornek_month') return T('Bu ayki ücretsiz ses örneği sınırına ulaştın; gelecek ay yenilenir.', 'You’ve reached this month’s free voice sample limit; it resets next month.');
        if (sc === 'ornek_global') return T('Ses örnekleri şu an çok yoğun. Biraz sonra yeniden dene.', 'Voice samples are very busy right now. Try again a little later.');
        return T('Seslendirme şu an çok yoğun. Biraz sonra yeniden dene.', 'Voiceover is very busy right now. Try again a little later.');
      case 'ses_hak_yok':
        if (e && (e.plan === 'demo' || e.plan === 'free')) return T('Seslendirme Basic ve Pro planlarda.', 'Voiceover comes with Basic and Pro.');
        return T('Bu ayın seslendirme hakların bitti.', 'You’ve used this month’s voiceover credits.');
      case 'ses_oturum_bitti': case 'rid_gecersiz':
        return T('Bu videonun seslendirme oturumu bitti; yeniden seslendirme 1 hak kullanır.', 'This video’s voiceover session has ended; voicing it again uses 1 credit.');
      case 'tts_hata':
        if (nd === 'ses_yok') return T('Bu ses artık sunulmuyor, başka ses seç.', 'This voice is no longer offered; pick another one.');
        if (nd === 'kredi') return T('Seslendirme servisi bu ay doldu; yöneticiye bildirildi.', 'The voiceover service is used up for this month; the admin has been notified.');
        if (nd === 'anahtar') return T('Seslendirme yapılandırması hatalı (yönetici).', 'Voiceover is misconfigured (admin).');
        if (nd === 'yogun') return T('Servis yoğun, birkaç saniye sonra yeniden dene.', 'The service is busy; try again in a few seconds.');
        return T('Ses alınamadı, yeniden dene.', 'Couldn’t get the audio; try again.');
      case 'coz': return T('Ses çözülemedi (tarayıcı).', 'The audio couldn’t be decoded (browser).');
      case 'metin_uzun': case 'too_large':
        return n ? T('Sahne ' + n + ' metni seslendirme için çok uzun; kısalt.', 'Scene ' + n + ' text is too long for voiceover; shorten it.')
          : T('Metin seslendirme için çok uzun; kısalt.', 'The text is too long for voiceover; shorten it.');
      case 'toplam_uzun':
        return T('Seslendirilecek metinlerin toplamı ' + RID_KAR + ' karakteri aşıyor; metinleri kısalt.', 'The texts to voice add up to more than ' + RID_KAR + ' characters; shorten them.');
      case 'metin_bos':
        return n ? T('Sahne ' + n + ' için okunacak metin yok.', 'There’s no text to read for scene ' + n + '.')
          : T('Okunacak metin yok.', 'There’s no text to read.');
      case 'ses_gecersiz': return T('Bu ses kullanılamıyor; başka bir ses seç.', 'This voice isn’t available; pick another one.');
      case 'ag': case 'zaman': return T('Seslendirme sunucusuna ulaşılamadı. Bağlantını kontrol edip yeniden dene.', 'Couldn’t reach the voiceover service. Check your connection and try again.');
      case 'hak_onay_gerek': return T('Seslendirme için onay gerekiyor; düğmeye basıp onayla — 1 hak kullanır.', 'Voiceover needs your confirmation; press the button and confirm — uses 1 credit.');
      case 'iptal': return T('Seslendirme iptal edildi; hazır olan sahnelerin sesi duruyor.', 'Voiceover cancelled; scenes already voiced keep their audio.');
      case 'rid_yok': return T('Seslendirme oturumu açılamadı; yeniden dene.', 'Couldn’t open the voiceover session; try again.');
      default: return T('Ses oluşturulamadı. Yeniden dene.', 'Couldn’t create the audio. Try again.');
    }
  }

  /* F18-9: ses modeli (sunucu x-ses-model başlığı; yoksa varsayılan v2). Önbellek anahtarı modeli İÇERMEZ (ses + metin): sunucu
     sahne başına v3'ten v2'ye düşebilir, yönetim ayarı oturum ortasında değişebilir; aynı ses + metnin klibi hangi modelden gelmiş
     olursa olsun geçerlidir (aksi halde karışık modelli toplu işte klipler gizlenir, yeniden seslendirme rid bütçesini yer).
     Model klip başına ayrıca tutulur; yalnız dışa aktarma imzasına (v2 dışı sahneler) girer. */
  const MODEL_VARS = 'eleven_multilingual_v2', MODEL_RE = /^eleven_[a-z0-9_]{2,40}$/;
  const modelAl = m => (typeof m === 'string' && MODEL_RE.test(m) ? m : MODEL_VARS);
  const kAnahtar = (ses, metin) => ses + '\u0001' + String(metin).trim();
  /* klipDeposu(sinir) → {koy(ses, metin, buffer, model, kelimeler), al, has, model, kelime, size}; sinir aşılınca en eski klip
     (modeli ve kelime zamanlarıyla) atılır. F18-1 kelimeler: klip başına kelime zamanları; zamansız (eski/bayrak kapalı) klipte
     kayıt yok → kelime() null → sahne altyazısı. Anahtar değişmez: eski klipler geçerli kalır, yalnız kelime altyazısı almaz. */
  function klipDeposu(sinir) {
    const buf = new Map(), mod = new Map(), kel = new Map();
    return {
      koy(ses, metin, b, model, kelimeler) {
        const k = kAnahtar(ses, metin);
        buf.delete(k); buf.set(k, b); mod.set(k, modelAl(model));
        if (Array.isArray(kelimeler) && kelimeler.length) kel.set(k, kelimeler); else kel.delete(k);
        while (buf.size > sinir) { const e = buf.keys().next().value; buf.delete(e); mod.delete(e); kel.delete(e); }
      },
      al(ses, metin) { return buf.get(kAnahtar(ses, metin)) || null; },
      has(ses, metin) { return buf.has(kAnahtar(ses, metin)); },
      model(ses, metin) { return mod.get(kAnahtar(ses, metin)) || MODEL_VARS; },
      kelime(ses, metin) { return kel.get(kAnahtar(ses, metin)) || null; },
      get size() { return buf.size; },
    };
  }
  /* modelIzi(depo, ses, metinler) → '' (hepsi v2 ya da klipsiz: imza F18-9 öncesiyle aynı) | "i=model,…" (v2 dışı klipli sahneler) */
  function modelIzi(depo, ses, metinler) {
    const iz = [];
    metinler.forEach((m, i) => { if (m && depo.has(ses, m) && depo.model(ses, m) !== MODEL_VARS) iz.push(i + '=' + depo.model(ses, m)); });
    return iz.join(',');
  }

  /* F18-1 kelimeCoz(x-ses-kelime) → [{k, b, s}] sn | null — sunucu base64(UTF-8 JSON {v:1, k:[[kelime, bas_ms, bit_ms]]});
     bozuk/eski sürüm/boş → null (sahne altyazısına dönülür). */
  function kelimeCoz(x) {
    if (typeof x !== 'string' || !x || x.length > 12000) return null;
    try {
      const bin = kok.atob(x), u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const j = JSON.parse(new kok.TextDecoder().decode(u));
      if (!j || j.v !== 1 || !Array.isArray(j.k) || !j.k.length) return null;
      const out = [];
      let once = 0;
      for (const e of j.k.slice(0, 400)) {
        if (!Array.isArray(e) || typeof e[0] !== 'string' || !e[0].trim()) return null;
        const b = Number(e[1]), s = Number(e[2]);
        if (!isFinite(b) || !isFinite(s) || b < once || s < b) return null;
        once = b;
        out.push({ k: e[0].trim().slice(0, 64), b: b / 1000, s: s / 1000 });
      }
      return out;
    } catch (_) { return null; }
  }

  /* ttsIste({api, jeton, govde, fetch, sinyal}) → Promise<{ab, rid, kalan, model, kelimeler}> | ret {kod, scope, max, neden, kalan, ek_paket, plan, field} */
  async function ttsIste(o) {
    const f = o.fetch || kok.fetch;
    if (!o.jeton) throw { kod: 'oturum' };
    if (typeof f !== 'function') throw { kod: 'ag' };
    const AC = kok.AbortController, ac = typeof AC === 'function' ? new AC() : null, dis = o.sinyal || null;
    let zaman = false;
    const z = setTimeout(() => { zaman = true; if (ac) ac.abort(); }, ZAMAN_ASIMI);
    const zincir = () => { if (ac) ac.abort(); };
    if (dis) { if (dis.aborted) zincir(); else if (dis.addEventListener) dis.addEventListener('abort', zincir); }
    const agHata = () => ({ kod: dis && dis.aborted ? 'iptal' : zaman ? 'zaman' : 'ag' });
    try {
      if (dis && dis.aborted) throw { kod: 'iptal' };
      let r;
      try {
        r = await f(o.api + '/gen/tts', {
          method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + o.jeton },
          body: JSON.stringify(o.govde), credentials: 'omit', cache: 'no-store', signal: ac ? ac.signal : undefined,
        });
      } catch (_) { throw agHata(); }
      const bas = k => String((r.headers && typeof r.headers.get === 'function' && r.headers.get(k)) || '');
      if (r.ok && !/json/i.test(bas('content-type'))) {
        let ab;
        try { ab = await r.arrayBuffer(); } catch (_) { throw agHata(); }
        if (!ab || !ab.byteLength) throw { kod: 'tts_hata' };
        const rid = bas('x-ses-rid');
        return { ab, rid: RID_RE.test(rid) ? rid : '', kalan: sayi(bas('x-ses-kalan')), model: modelAl(bas('x-ses-model')), kelimeler: kelimeCoz(bas('x-ses-kelime')) };
      }
      let j = null;
      try { j = await r.json(); } catch (_) { j = null; }
      if (!j || typeof j !== 'object') throw { kod: 'genel', durum: r.status };
      throw {
        kod: String(j.error || j.hata || 'genel'), scope: j.scope, max: j.max, neden: j.neden, kalan: sayi(j.kalan),
        ek_paket: j.ek_paket, plan: j.plan, field: j.field, durum: r.status,
      };
    } finally {
      clearTimeout(z);
      if (dis && dis.removeEventListener) dis.removeEventListener('abort', zincir);
    }
  }

  /* sesCoz(ArrayBuffer, AudioContext?) → Promise<AudioBuffer> | ret {kod:'coz'} */
  function sesCoz(ab, c) {
    return new Promise((ok, red) => {
      let C = c;
      if (!C) {
        const O = kok.OfflineAudioContext || kok.webkitOfflineAudioContext;
        try { C = O ? new O(1, 1, 44100) : null; } catch (_) { C = null; }
      }
      if (!C || typeof C.decodeAudioData !== 'function') { red({ kod: 'coz' }); return; }
      let bitti = false;
      const iyi = b => { if (bitti) return; bitti = true; if (b && b.duration > 0) ok(b); else red({ kod: 'coz' }); };
      const kotu = () => { if (bitti) return; bitti = true; red({ kod: 'coz' }); };
      try {
        const p = C.decodeAudioData(ab.slice(0), iyi, kotu);
        if (p && typeof p.then === 'function') p.then(iyi, kotu);
      } catch (_) { kotu(); }
    });
  }

  /* seslerAl({api, fetch}) → Promise<{durum:'yok'|'kapali'|'acik', sesler:[{id, dil, ad, cinsiyet, yerel, cok}]}> (asla ret etmez) */
  async function seslerAl(o) {
    const f = o.fetch || kok.fetch, AC = kok.AbortController, ac = typeof AC === 'function' ? new AC() : null;
    if (typeof f !== 'function') return { durum: 'yok', sesler: [] };
    const z = setTimeout(() => { if (ac) ac.abort(); }, 8000);
    try {
      const r = await f(o.api + '/gen/tts/sesler', { method: 'GET', credentials: 'omit', cache: 'no-store', signal: ac ? ac.signal : undefined });
      let j = null;
      try { j = await r.json(); } catch (_) { j = null; }
      if (!j || j.ok === false || typeof j.acik !== 'boolean') return { durum: 'yok', sesler: [] };
      const sesler = (Array.isArray(j.sesler) ? j.sesler : []).filter(s => s && typeof s.id === 'string' && TTS_ID.test(s.id)).slice(0, SES_MAX)
        .map(s => {
          const ad = typeof s.ad === 'string' && s.ad.trim() && s.ad.trim().length <= 30 ? s.ad.trim() : s.id.split('-')[2];
          return { id: s.id, dil: s.id.slice(0, 2), ad, cinsiyet: s.cinsiyet === 'erkek' ? 'erkek' : 'kadin', yerel: s.yerel === true, cok: s.cok === true };
        });
      return { durum: j.acik ? 'acik' : 'kapali', sesler };
    } catch (_) {
      return { durum: 'yok', sesler: [] };
    } finally { clearTimeout(z); }
  }

  /* calistir({maddeler:[{i, metin}], durum, ses, dil?, onayli, api, jeton, fetch, coz, sinyal, ilerle, simdi}) — dil: film dili (cok yuvada) 
     zaman:true → sunucudan kelime zamanları istenir (F18-1; bayrak kapalıysa sunucu yok sayar, kelimeler null).
     → Promise<{hazir:[{i, metin, buffer, model, kelimeler}], atlanan:[{i, hata}], hata, kalan}>
     Geçerli rid yoksa ve onayli değilse HİÇ istek atmadan {kod:'hak_onay_gerek'} ile ret eder (hak harcanmaz). */
  async function calistir(o) {
    const d = o.durum, M = Array.isArray(o.maddeler) ? o.maddeler : [], simdi = o.simdi || Date.now;
    const toplam = M.reduce((n, m) => n + m.metin.length, 0);
    if (toplam > RID_KAR) throw { kod: 'toplam_uzun' };
    if (!(ridGecerli(d, simdi()) && (d.ridKar || 0) + toplam <= RID_KAR)) {
      if (!o.onayli) throw { kod: 'hak_onay_gerek' };
      d.rid = ''; d.ridSon = 0; d.ridKar = 0;
    }
    const s = { hazir: [], atlanan: [], hata: null, kalan: null };
    for (let n = 0; n < M.length; n++) {
      const m = M[n];
      if (o.sinyal && o.sinyal.aborted) { s.hata = { kod: 'iptal' }; break; }
      if (o.ilerle) o.ilerle(n, M.length, m.i);
      const yeni = !d.rid, govde = { metin: m.metin, ses: o.ses };
      if (typeof o.dil === 'string' && /^[a-z]{2}$/.test(o.dil)) govde.dil = o.dil;
      if (yeni) govde.yeni = true; else govde.rid = d.rid;
      if (o.zaman === true) govde.zaman = true;
      let r;
      try {
        /* hak harcayan ilk (yeni:true) istek iptalle kesilmez: sunucu hakkı düşmüş olabilir, rid'i kaybetmeyelim.
           İptal bu istek dönünce döngü başında uygulanır (zaman aşımı yine geçerli). */
        r = await ttsIste({ api: o.api, jeton: o.jeton, govde, fetch: o.fetch, sinyal: yeni ? null : o.sinyal });
      } catch (e0) {
        const e = e0 && e0.kod ? e0 : { kod: 'genel' };
        if (e.kod === 'metin_bos' || e.kod === 'metin_uzun' || e.kod === 'too_large') { s.atlanan.push({ i: m.i, hata: e }); continue; }
        if (e.kod === 'ses_oturum_bitti' || e.kod === 'rid_gecersiz') { d.rid = ''; d.ridSon = 0; d.ridKar = 0; }
        if (e.kalan != null) s.kalan = e.kalan;
        e.i = m.i; s.hata = e; break;
      }
      if (r.kalan != null) s.kalan = r.kalan;
      if (yeni && r.rid) { d.rid = r.rid; d.ridSon = simdi() + RID_OM; d.ridKar = 0; }
      if (d.rid) d.ridKar = (d.ridKar || 0) + m.metin.length;
      let buf;
      try { buf = await (o.coz || sesCoz)(r.ab); } catch (_) { s.hata = { kod: 'coz', i: m.i }; break; }
      s.hazir.push({ i: m.i, metin: m.metin, buffer: buf, model: modelAl(r.model), kelimeler: r.kelimeler || null });
      if (yeni && !r.rid) { s.hata = { kod: 'rid_yok' }; break; }
    }
    return s;
  }

  /* fnv32(str) → kısa anahtar (önizleme önbelleği için) */
  function fnv32(s) {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(36);
  }

  /* ---------- tek örnek çalar: bir örnek başlayınca öncekini durdurur ---------- */
  let aktif = null;
  function ornekDur() { const a = aktif; aktif = null; if (a) a.dur(); }
  function ornekBasla(a) { ornekDur(); aktif = a; }

  /* ---------- DOM yardımcıları ---------- */
  let sayac = 0;
  const uid = o => 'avsv-' + o + '-' + (++sayac);
  function el(ad, sinif, yazi) {
    const e = kok.document.createElement(ad);
    if (sinif) e.className = sinif;
    if (yazi != null) e.textContent = yazi;
    return e;
  }
  function dugme(yazi, sinif, fn) {
    const b = el('button', 'btn ' + (sinif || ''), yazi);
    b.type = 'button';
    if (fn) b.addEventListener('click', fn);
    return b;
  }
  const ondalik = (x, en) => { const s = (Math.round(x * 10) / 10).toFixed(1); return en ? s : s.replace('.', ','); };

  /* muzikSecici({EN, SS, tarz:()=>string, deger, degisti(id), duyur}) → {kok, deger(), ayarla(id), dur(), kapat()}
     Açılır-kapanır alan (F8d): kapalıyken tek satır (başlık + seçili parça özeti + seçili parçayı çalan "Dinle"),
     açılınca kart ızgarası. "Otomatik (tarza uygun)" + SMC'nin ürettiği telifsiz parçalar; her kartta jest içinde
     çalan 9 sn'lik "Dinle". Açık/kapalı durumu yalnız modül içinde tutulur (kalıcı değil). */
  let muzikAcik = false;
  const TARZ_AD = {
    kinetik: ['Kinetik yazı', 'Kinetic type'], veri: ['Veri odaklı', 'Data-led'], kurumsal: ['Kurumsal', 'Corporate'], neon: ['Neon', 'Neon'],
    editoryal: ['Editoryal', 'Editorial'], brutal: ['Brütal', 'Brutalist'], minimal: ['Minimal', 'Minimal'], pop: ['Pop', 'Pop'],
    sinematik: ['Sinematik', 'Cinematic'], retro: ['Retro', 'Retro'], organik: ['Organik', 'Organic'],
  };
  function muzikSecici(o) {
    const T = (tr, en) => (o.EN ? en : tr), SS = o.SS, L = o.EN ? 'en' : 'tr', ad = uid('parca');
    let deger = SS.parcaGecerli(o.deger) ? o.deger : 'oto';
    const kokE = el('div', 'av-muzik'), ust = el('div', 'av-muzik-ust');
    const ac = dugme('', 'av-muzik-ac'), panel = el('div', 'av-muzik-panel');
    panel.id = uid('mpanel');
    ac.className = 'av-muzik-ac';
    ac.setAttribute('aria-controls', panel.id);
    ac.appendChild(el('span', 'av-muzik-baslik', T('Müzik', 'Music')));
    const ozet = el('span', 'av-muzik-ozet'), ozAd = el('span', 'av-muzik-ad'), ozRuh = el('span', 'av-muzik-ruh');
    ozet.appendChild(ozAd); ozet.appendChild(ozRuh); ac.appendChild(ozet);
    const ustDinle = dugme(T('Dinle', 'Listen'), 'btn-cizgi btn-kucuk av-muzik-dinle');
    ustDinle.setAttribute('aria-pressed', 'false');
    ust.appendChild(ac); ust.appendChild(ustDinle); kokE.appendChild(ust);
    const fs = el('fieldset', 'av-parcalar');
    fs.appendChild(el('legend', 'sr', T('Müzik parçası', 'Music track')));
    const liste = [{ id: 'oto', ad: T('Otomatik (tarza uygun)', 'Automatic (matches style)'), ruh: T('Videonun tarzına göre üretilir', 'Made to fit the video’s style'), bpm: '' }]
      .concat(SS.PARCALAR.map(p => ({ id: p.id, ad: p.ad[L], ruh: p.ruh[L], bpm: Array.isArray(p.bpm) ? p.bpm[0] + '–' + p.bpm[1] + ' BPM' : '' })));
    const radyo = [];
    liste.forEach(p => {
      const kart = el('div', 'av-parca'), r = el('input'), lb = el('label', 'av-parca-etiket');
      r.type = 'radio'; r.name = ad; r.value = p.id; r.id = uid('pr'); r.checked = p.id === deger;
      lb.setAttribute('for', r.id);
      lb.appendChild(el('span', 'av-parca-ad', p.ad));
      lb.appendChild(el('span', 'av-parca-ruh', p.ruh));
      if (p.bpm) lb.appendChild(el('span', 'av-parca-bpm', p.bpm));
      r.addEventListener('change', () => {
        if (!r.checked) return;
        deger = p.id; ustDur(); ozetYaz();
        if (o.duyur) o.duyur(T('Seçildi: ', 'Selected: ') + p.ad);
        if (o.degisti) o.degisti(deger);
      });
      const b = dugme(T('Dinle', 'Listen'), 'btn-cizgi btn-kucuk av-parca-dinle');
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', T('Dinle: ', 'Listen: ') + p.ad);
      b.addEventListener('click', () => dinle(p.id, b));
      kart.appendChild(r); kart.appendChild(lb); kart.appendChild(b); fs.appendChild(kart); radyo.push(r);
    });
    panel.appendChild(fs);
    panel.appendChild(el('p', 'ipucu', T('Parçalar SMC tarafından üretilir ve telifsizdir; videoda kullanabilirsin.', 'Tracks are made by SMC and royalty-free; you can use them in your video.')));
    kokE.appendChild(panel);
    function ozetYaz() {
      if (deger === 'oto') {
        const t = o.tarz ? TARZ_AD[o.tarz()] : null;
        ozAd.textContent = T('Otomatik', 'Automatic');
        ozRuh.textContent = ' · ' + (t ? t[o.EN ? 1 : 0] : T('tarza uygun', 'matches style'));
      } else {
        const p = liste.find(x => x.id === deger) || liste[0];
        ozAd.textContent = p.ad; ozRuh.textContent = ' · ' + p.ruh;
      }
      ustDinle.setAttribute('aria-label', T('Seçili parçayı dinle: ', 'Listen to selected track: ') + ozAd.textContent);
    }
    function acKapa(v) {
      muzikAcik = !!v; panel.hidden = !muzikAcik; ac.setAttribute('aria-expanded', muzikAcik ? 'true' : 'false');
      if (!muzikAcik && aktif && panel.contains(aktif.dugme)) ornekDur(); /* liste çaları durur, üst Dinle etkilenmez */
    }
    ac.addEventListener('click', () => acKapa(panel.hidden));
    panel.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      e.preventDefault(); acKapa(false); ac.focus();
    });
    ustDinle.addEventListener('click', () => dinle(deger, ustDinle));
    /* üst Dinle seçili parçayı çalar: parça ya da tarz (Otomatik çözümü) değişince eski örnek susar */
    function ustDur() { if (aktif && aktif.dugme === ustDinle) ornekDur(); }
    function dinle(id, b) {
      if (aktif && aktif.dugme === b) { ornekDur(); return; }
      ornekDur();
      const c = SS.baglam(); /* jest içinde, eşzamanlı (iOS) */
      if (!c) { if (o.duyur) o.duyur(T('Tarayıcın ses çalmayı desteklemiyor.', 'Your browser can’t play audio.')); return; }
      let K;
      try { K = SS.ornek(id, { sn: 9, tarz: o.tarz ? o.tarz() : undefined }); } catch (_) { return; }
      const h = SS.oynat(K, { baglam: c, ornekHizi: 24000 });
      if (!h) return;
      const a = {
        dugme: b,
        dur() { h.durdur(); b.setAttribute('aria-pressed', 'false'); b.textContent = T('Dinle', 'Listen'); },
      };
      ornekBasla(a);
      b.setAttribute('aria-pressed', 'true'); b.textContent = T('Durdur', 'Stop');
      h.bitince(() => { if (aktif === a) ornekDur(); });
    }
    ozetYaz(); acKapa(muzikAcik);
    return {
      kok: kokE,
      deger: () => deger,
      ayarla(v) { deger = SS.parcaGecerli(v) ? v : 'oto'; ustDur(); radyo.forEach(r => { r.checked = r.value === deger; }); ozetYaz(); },
      dur() { if (aktif && kokE.contains(aktif.dugme)) ornekDur(); },
      kapat() { if (aktif && kokE.contains(aktif.dugme)) ornekDur(); },
    };
  }

  /* onSes({SS, kaynak:()=>({anahtar, uret:()=>Promise<AudioBuffer|null>})|null, onHata}) → {calis(tFn, jest), dur, sessiz(v), saat(), tazele(), kapat}
     Önizleme sesi: tampon anahtar başına bir kez üretilir; oynatıcı saati ses çalarken ses saatine bağlanır. */
  function onSes(o) {
    const SS = o.SS;
    let anahtar = null, soz = null, h = null, sessiz = false, kimlik = 0, sonT = null, uretAb = null;
    /* süren (artık geçersiz) sentezi durdur: dilimli sentez sinyali her dilimde denetler */
    function uretKes() { if (uretAb) { uretAb.abort(); uretAb = null; } }
    function dur() { kimlik++; sonT = null; if (h) { h.durdur(); h = null; } }
    function calis(tFn, jest) {
      dur(); ornekDur();
      const k = o.kaynak();
      if (!k) return;
      const c = jest ? SS.baglam() : SS.mevcutBaglam();
      if (!c) return;
      if (k.anahtar !== anahtar || !soz) {
        anahtar = k.anahtar;
        uretKes();
        const AC = kok.AbortController, ac = typeof AC === 'function' ? new AC() : null;
        uretAb = ac;
        const benim = soz = Promise.resolve().then(() => k.uret(ac ? ac.signal : undefined)).catch(e => {
          if (soz === benim) { anahtar = null; soz = null; }
          if (o.onHata && !(e && e.kod === 'iptal')) o.onHata(e);
          return null;
        });
        benim.then(() => { if (uretAb === ac) uretAb = null; });
      }
      const ben = kimlik;
      sonT = tFn;
      soz.then(buf => {
        if (ben !== kimlik || !buf) return;
        const bas = Math.max(0, tFn());
        if (bas >= buf.duration - 0.05) return;
        const y = SS.oynat(buf, { baglam: c, bas, sessiz });
        if (!y) return;
        h = y;
        y.bitince(() => { if (h === y) h = null; });
      });
    }
    return {
      calis, dur,
      sessiz(v) { sessiz = !!v; if (h) h.sessiz(sessiz); },
      /* bağlam çalışmıyorsa (askıda / iOS 'interrupted') saat donar: null → oynatıcı kendi saatine döner */
      saat() { return h && h.baglam.state === 'running' ? Math.max(0, h.baglam.currentTime - h.baslangic) : null; },
      sesVar() { return !!o.kaynak(); },
      /* film/ses ayarı değişti: anahtar farklıysa önbelleği bırak; çalıyorsa yeni sesle kaldığı yerden sürdür */
      tazele() {
        const k = o.kaynak(), yeniA = k ? k.anahtar : null;
        if (yeniA === anahtar) return;
        uretKes(); anahtar = null; soz = null;
        if (sonT) { const t = sonT; calis(t, false); }
      },
      kapat() { dur(); uretKes(); anahtar = null; soz = null; },
    };
  }

  /* seslendirme({EN, SS, film:()=>film, zaman:()=>[{bas, bit}] sn, api, jeton:()=>string, fetch?, coz?, degisti(), sureUydur(i, vurus),
     duyur, durum}) → {kok, klipler(), anahtar(), durum(), filmDegisti(), dur(), kapat()} */
  function seslendirme(o) {
    const EN = !!o.EN, T = (tr, en) => (EN ? en : tr), SS = o.SS, w = kok, doc = kok.document;
    const st = durumTemizle(o.durum) || { acik: false, ses: '', metinler: [], rid: '', ridSon: 0, ridKar: 0 };
    const onbellek = klipDeposu(120), ornekOn = new Map();
    let sesDurum = 'yukleniyor', sesler = [], dilSon = '', ab = null, sonKalan = null, kapali = false;
    const metinAl = i => {
      const m = st.metinler[i];
      if (typeof m === 'string') return m;
      const f = o.film(), s = f && f.sahneler ? f.sahneler[i] : null;
      return varsayilanMetin(s);
    };

    const b = el('section', 'ck-kart av-kart av-sv');
    const h = el('h2', 'av-baslik', T('Seslendirme', 'Voiceover'));
    h.id = uid('bas'); b.setAttribute('aria-labelledby', h.id); b.appendChild(h);
    b.appendChild(el('p', 'av-yazi', T('Sahne metinlerini seçtiğin sesle okutur; konuşma sırasında müzik kendiliğinden kısılır.', 'Reads your scene texts in the voice you pick; the music ducks automatically under speech.')));
    const ac = el('div', 'av-sv-ac'), kut = el('input'), kutL = el('label', 'av-sv-kutu');
    kut.type = 'checkbox'; kut.id = uid('ac'); kut.checked = st.acik; kutL.htmlFor = kut.id;
    kutL.appendChild(kut); kutL.appendChild(el('span', '', T('Seslendirme ekle', 'Add voiceover')));
    ac.appendChild(kutL); b.appendChild(ac);
    const hak = el('p', 'av-hak'); hak.hidden = true; b.appendChild(hak);
    const yakinda = el('p', 'ipucu av-sv-yakinda', T('Sesler yükleniyor…', 'Loading voices…')); b.appendChild(yakinda);

    const gv = el('div', 'av-sv-govde'); gv.hidden = !st.acik; b.appendChild(gv);
    const sesSat = el('div', 'av-sv-ses'), sesL = el('label', 'alan-k'), sesSec = el('select', 'st-girdi');
    sesSec.id = uid('ses'); sesL.htmlFor = sesSec.id;
    sesL.appendChild(el('span', 'alan-e', T('Ses', 'Voice'))); sesL.appendChild(sesSec); sesSat.appendChild(sesL);
    const sesDinle = dugme(T('Dinle', 'Listen'), 'btn-cizgi btn-kucuk av-sv-dinle', () => ornekCal());
    sesDinle.setAttribute('aria-pressed', 'false');
    sesDinle.setAttribute('aria-label', T('Seçili sesi dinle (ücretsiz)', 'Listen to the selected voice (free)'));
    sesSat.appendChild(sesDinle); gv.appendChild(sesSat);
    gv.appendChild(el('p', 'ipucu', T('Ses örneklerini dinlemek ücretsiz. Metinleri düzenleyebilirsin; boş bırakılan sahne okunmaz.', 'Listening to voice samples is free. You can edit the texts; empty scenes are not read.')));
    const liste = el('ol', 'av-sv-liste'); gv.appendChild(liste);
    const maliyet = el('p', 'av-sv-maliyet'); gv.appendChild(maliyet);
    const eylem = el('div', 'av-eylem');
    const olustur = dugme(T('Seslendirmeyi oluştur', 'Create voiceover'), 'btn-ana btn-kucuk', () => baslat());
    /* İptal: süren hak harcayan ilk istek kesilmez (calistir), o dönünce durur — kullanıcıya söylenir */
    const iptal = dugme(T('İptal', 'Cancel'), 'btn-cizgi btn-kucuk', () => {
      if (!ab) return;
      ab.abort(); iptal.disabled = true;
      durumP.textContent = T('İptal ediliyor… Süren sahne bitince durur.', 'Cancelling… Stops after the current scene.');
    });
    iptal.hidden = true;
    eylem.appendChild(olustur); eylem.appendChild(iptal); gv.appendChild(eylem);
    const onaySat = el('div', 'av-sv-onay'); onaySat.hidden = true; onaySat.setAttribute('role', 'group');
    const onayMetin = el('p', 'av-yazi'); onaySat.appendChild(onayMetin);
    const onayE = el('div', 'av-eylem'), onayEvet = dugme('', 'btn-ana btn-kucuk'), onayHayir = dugme(T('Vazgeç', 'Cancel'), 'btn-cizgi btn-kucuk');
    onayE.appendChild(onayEvet); onayE.appendChild(onayHayir); onaySat.appendChild(onayE); gv.appendChild(onaySat);
    onaySat.setAttribute('aria-label', T('Seslendirme onayı', 'Voiceover confirmation'));
    const ilerleme = el('progress', 'av-ilerleme'); ilerleme.hidden = true; gv.appendChild(ilerleme);
    const durumP = el('p', 'ipucu av-sv-durum'); durumP.setAttribute('aria-live', 'polite'); gv.appendChild(durumP);
    const hataP = el('p', 'alan-hata av-sv-hata'); hataP.setAttribute('role', 'alert'); gv.appendChild(hataP);
    const panel = el('div', 'av-sv-panel'); panel.hidden = true;
    const panelB = el('p', 'av-yazi'); panel.appendChild(panelB);
    const panelS = el('div', 'av-eylem');
    const pro = el('a', 'btn btn-cizgi btn-kucuk', T('Pro’ya geç (ayda 6)', 'Go Pro (6 a month)')); pro.href = LINK.pro(EN);
    const ek = el('a', 'btn btn-ana btn-kucuk', T('Ek hak al (+6 video · 299 TL)', 'Get extra credits (+6 videos · $7)'));
    const tKok = tanitimKoku(doc);
    ek.href = tKok ? LINK.ek(EN, tKok) : '#'; ek.hidden = !tKok; ek.target = '_blank'; ek.rel = 'noopener';
    panelS.appendChild(pro); panelS.appendChild(ek); panel.appendChild(panelS);
    panel.appendChild(el('p', 'ipucu', T('Ödeme sonrası hakların 1 iş günü içinde hesabına eklenir. Ses örneklerini dinlemek ücretsiz.', 'Credits are added to your account within 1 business day of payment. Listening to voice samples is free.')));
    gv.appendChild(panel);

    let satirlar = [];
    const film = () => o.film() || { sahneler: [] };
    const sahneSay = () => Math.min(SAHNE_MAX, film().sahneler.length);

    /* ---- hak bilgisi ---- */
    function hakBilgi() { const H = w.smcHak, s = H && H.son; return s && s.seslendirme && typeof s.seslendirme === 'object' ? s.seslendirme : null; }
    function planYok() { const s = hakBilgi(); return !!(s && s.limit === 0 && !s.ek && !ridGecerli(st)); }
    function yonMu(s) { return !!s && s.limit == null && s.sinirsiz === true; }
    function hakYaz() {
      const s = hakBilgi();
      if (sonKalan != null && !s) { hak.textContent = T('Kalan seslendirme hakkı: ' + sonKalan, 'Voiceover credits left: ' + sonKalan); hak.hidden = false; return; }
      if (yonMu(s)) { hak.textContent = T('Seslendirme: Sınırsız · yönetici', 'Voiceover: Unlimited · admin'); hak.hidden = false; return; }  /* 23.12 yönetici (limit null + sinirsiz) */
      if (!s || typeof s.limit !== 'number') { hak.hidden = true; hak.textContent = ''; return; }
      const ana = Math.max(0, s.limit - (s.used || 0)), e = s.ek || 0;
      if (s.limit === 0 && !e) {
        hak.textContent = T('Paketinde seslendirme yok — Basic ve Pro planlarda var · ses örnekleri ücretsiz', 'Your plan has no voiceover — it comes with Basic and Pro · voice samples are free');
      } else {
        hak.textContent = T('Bu ay: ' + ana + '/' + s.limit + ' seslendirme hakkı' + (e ? ' · Ek: ' + e : ''), 'This month: ' + ana + '/' + s.limit + ' voiceover credits' + (e ? ' · Extra: ' + e : ''));
      }
      hak.hidden = false;
    }
    function panelGoster(e) {
      const plan = String(e && e.plan || '');
      const kalanYazi = e && e.kalan != null ? ' ' + T('Kalan: ' + e.kalan, 'Left: ' + e.kalan) : '';
      panelB.textContent = hataMetni(e || { kod: 'ses_hak_yok' }, EN) + kalanYazi;
      pro.hidden = plan === 'pro';
      panel.hidden = false;
    }

    /* ---- ses listesi ---- */
    /* F9C: cinsiyete göre optgroup; başka dilin çok dilli sesi "çok dilli" etiketli. Film dili değişince seçili ses yeni dilin
       sesi değilse listenin ilkine (yeni dilin yerel sesi) geçilir; ilk kurulumda kayıtlı ses korunur. */
    function sesListesi() {
      const dil = film().dil === 'en' ? 'en' : 'tr';
      const l = sesFiltre(sesler, dil);
      while (sesSec.firstChild) sesSec.removeChild(sesSec.firstChild);
      sesGrupla(l, EN).forEach(g => {
        const og = el('optgroup');
        og.label = g.baslik;
        g.sesler.forEach(s => {
          const op = el('option', '', s.dil === dil ? s.ad : s.ad + ' · ' + T('çok dilli', 'multilingual'));
          op.value = s.id; og.appendChild(op);
        });
        sesSec.appendChild(og);
      });
      const secili = l.find(s => s.id === st.ses);
      if (!secili || (dilSon && dilSon !== dil && secili.dil !== dil && l[0].dil === dil)) st.ses = l.length ? l[0].id : '';
      sesSec.value = st.ses;
      dilSon = dil;
    }
    function kullanilabilir() { return sesDurum === 'acik' && !kapali; }
    function erisim() {
      const ok = kullanilabilir();
      kut.disabled = !ok;
      yakinda.hidden = ok;
      if (sesDurum === 'yukleniyor') yakinda.textContent = T('Sesler yükleniyor…', 'Loading voices…');
      else if (!ok) yakinda.textContent = T('Seslendirme yakında. Şimdilik müzikli video oluşturabilirsin.', 'Voiceover is coming soon. For now you can make videos with music.');
      gv.hidden = !(ok && st.acik);
    }

    /* ---- sahne satırları ---- */
    function satirKur() {
      while (liste.firstChild) liste.removeChild(liste.firstChild);
      satirlar = [];
      const f = film(), n = sahneSay();
      for (let i = 0; i < n; i++) {
        const li = el('li', 'av-sv-sahne'), ta = el('textarea', 'st-girdi av-sv-metin'), lb = el('label', 'alan-e');
        ta.id = uid('m'); lb.htmlFor = ta.id; ta.maxLength = TTS_MAX; ta.rows = 2;
        const s = f.sahneler[i];
        lb.textContent = T('Sahne ' + (i + 1), 'Scene ' + (i + 1)) + (s && s.tur === 'kapanis' ? T(' (kapanış)', ' (closing)') : '');
        ta.value = metinAl(i);
        const ust = el('div', 'av-sv-ust'), say = el('span', 'av-sv-sayac');
        say.id = uid('say'); ta.setAttribute('aria-describedby', say.id);
        ust.appendChild(lb); ust.appendChild(say); li.appendChild(ust); li.appendChild(ta);
        const alt = el('div', 'av-sv-alt'), dz = el('span', 'av-sv-sdurum');
        const uydur = dugme(T('Sahne süresini sese uydur', 'Fit scene length to voice'), 'btn-cizgi btn-kucuk', () => sureUydur(i));
        uydur.hidden = true;
        const sifir = dugme(T('Sahne metnine dön', 'Use scene text'), 'btn-cizgi btn-kucuk', () => {
          st.metinler[i] = null; ta.value = metinAl(i); metinDegisti();
        });
        alt.appendChild(dz); alt.appendChild(uydur); alt.appendChild(sifir); li.appendChild(alt);
        ta.addEventListener('input', () => {
          const v = ta.value.slice(0, TTS_MAX);
          while (st.metinler.length <= i) st.metinler.push(null);
          st.metinler[i] = v === varsayilanMetin(film().sahneler[i]) ? null : v;
          metinDegisti();
        });
        liste.appendChild(li);
        satirlar.push({ ta, say, dz, uydur, sifir });
      }
      satirYaz();
    }
    function metinDegisti() { satirYaz(); if (o.degisti) o.degisti(); }
    function klipSuresi(i) { const buf = onbellek.al(st.ses, metinAl(i)); return buf ? buf.duration : null; }
    function satirYaz() {
      const Z = o.zaman ? o.zaman() : [];
      satirlar.forEach((r, i) => {
        const m = metinAl(i), sn = klipSuresi(i), z = Z[i];
        r.say.textContent = m.length + '/' + TTS_MAX;
        r.sifir.hidden = typeof st.metinler[i] !== 'string';
        let yazi, sig = true;
        if (!m.trim()) yazi = T('Okunmayacak (metin boş)', 'Won’t be read (empty text)');
        else if (sn == null) yazi = T('Seslendirilmedi', 'Not voiced yet');
        else {
          sig = !z || sigar(sn, z.bit - z.bas);
          yazi = T('Hazır · ' + ondalik(sn, EN) + ' sn', 'Ready · ' + ondalik(sn, EN) + ' s')
            + (sig ? '' : T(' · sahneye sığmıyor (en çok %15 hızlanır, sonu kısılır)', ' · doesn’t fit the scene (sped up 15% at most, the end fades)'));
        }
        r.dz.textContent = yazi;
        r.uydur.hidden = sig;
      });
      maliyetYaz();
    }
    function bekleyen() {
      const M = [];
      for (let i = 0; i < sahneSay(); i++) {
        const m = metinAl(i).trim();
        if (m && !onbellek.has(st.ses, m)) M.push({ i, metin: m });
      }
      return M;
    }
    function oturumAcik(M) {
      const k = (M || bekleyen()).reduce((n, m) => n + m.metin.length, 0);
      return ridGecerli(st) && (st.ridKar || 0) + k <= RID_KAR;
    }
    function maliyetYaz() {
      const M = bekleyen(), k = M.reduce((n, m) => n + m.metin.length, 0);
      if (!M.length) {
        maliyet.textContent = sahneSay() && klipler().length ? T('Tüm sahneler seslendirildi.', 'All scenes are voiced.') : T('Okunacak metin yok.', 'There’s no text to read.');
      } else {
        maliyet.textContent = T(M.length + ' sahne · ' + k + ' karakter · ', M.length + ' scene' + (M.length > 1 ? 's' : '') + ' · ' + k + ' characters · ')
          + (oturumAcik(M) ? T('Bu videonun seslendirme oturumu açık; değişiklikler hak harcamaz.', 'This video’s voiceover session is open; changes don’t use credits.')
            : yonMu(hakBilgi()) ? T('Sınırsız · yönetici', 'Unlimited · admin') : T('1 hak kullanır', 'Uses 1 credit'));
      }
      olustur.disabled = !!ab || !M.length || !st.ses || (planYok() && !oturumAcik(M));
    }
    function sureUydur(i) {
      const sn = klipSuresi(i), f = film();
      if (sn == null || !o.sureUydur || !(f.bpm > 0)) return;
      const v = sureUydurVurus(sn, 60 / f.bpm);
      o.sureUydur(i, v);
      if (o.duyur) o.duyur(T('Sahne ' + (i + 1) + ' süresi ' + v + ' vuruşa ayarlandı.', 'Scene ' + (i + 1) + ' set to ' + v + ' beats.'));
    }

    /* ---- onay: tarayıcı onay penceresi değil, sayfa içi satır ya da ckOdak diyaloğu ---- */
    function onayIste(baslik, metin, tamam) {
      const O = w.ckOdak;
      if (O && typeof O.onayDialog === 'function' && w.ck && typeof w.ck.onayla === 'function') {
        return Promise.resolve(O.onayDialog({ baslik, metin, tamam, iptal: T('Vazgeç', 'Cancel'), donus: olustur })).then(Boolean, () => false);
      }
      return new Promise(ok => {
        onayMetin.textContent = baslik + ' ' + metin;
        onayEvet.textContent = tamam;
        onaySat.hidden = false;
        olustur.disabled = true;
        const bitir = v => {
          onaySat.hidden = true;
          onayEvet.removeEventListener('click', evet); onayHayir.removeEventListener('click', hayir);
          olustur.focus();
          ok(v);
        };
        const evet = () => bitir(true), hayir = () => bitir(false);
        onayEvet.addEventListener('click', evet); onayHayir.addEventListener('click', hayir);
        onayEvet.focus();
      });
    }

    async function baslat() {
      if (ab || kapali) return;
      hataP.textContent = ''; panel.hidden = true;
      const M = bekleyen();
      if (!M.length) return;
      const jeton = o.jeton ? o.jeton() : '';
      if (!jeton) { hataP.textContent = hataMetni({ kod: 'oturum' }, EN); return; }
      const toplam = M.reduce((n, m) => n + m.metin.length, 0);
      if (toplam > RID_KAR) { hataP.textContent = hataMetni({ kod: 'toplam_uzun' }, EN); return; }
      let onayli = false;
      if (!oturumAcik(M) && yonMu(hakBilgi())) onayli = true;  /* 23.12 yönetici: kullanıcı hakkı yok → hak onayı sorulmaz */
      else if (!oturumAcik(M)) {
        const s = hakBilgi(), kalan = s && typeof s.limit === 'number' ? Math.max(0, s.limit - (s.used || 0)) + (s.ek || 0) : null;
        onayli = await onayIste(T('Seslendirme 1 hak kullanır.', 'Voiceover uses 1 credit.'),
          T(M.length + ' sahne, ' + toplam + ' karakter seslendirilecek. Bu video için 1 seslendirme hakkı kullanılır; 24 saat içindeki değişiklikler ek hak harcamaz.' + (kalan != null ? ' Kalan hakkın: ' + kalan + '.' : ''),
            M.length + ' scene' + (M.length > 1 ? 's' : '') + ', ' + toplam + ' characters will be voiced. This uses 1 voiceover credit for this video; changes within 24 hours use no extra credit.' + (kalan != null ? ' Credits left: ' + kalan + '.' : '')),
          T('Onayla · 1 hak', 'Confirm · 1 credit'));
        if (!onayli || kapali) { maliyetYaz(); return; }
      }
      ornekDur();
      const AC = w.AbortController;
      ab = typeof AC === 'function' ? new AC() : { abort() { this.signal.aborted = true; }, signal: { aborted: false } };
      iptal.hidden = false; olustur.disabled = true; olustur.setAttribute('aria-busy', 'true');
      ilerleme.hidden = false; ilerleme.max = M.length; ilerleme.value = 0;
      let s;
      try {
        s = await calistir({
          maddeler: M, durum: st, ses: st.ses, dil: film().dil === 'en' ? 'en' : 'tr', zaman: true, onayli, api: o.api, jeton, fetch: o.fetch, coz: o.coz, sinyal: ab.signal,
          ilerle: (n, top, i) => {
            ilerleme.value = n;
            durumP.textContent = T('Sahne ' + (i + 1) + ' seslendiriliyor… (' + (n + 1) + '/' + top + ')', 'Voicing scene ' + (i + 1) + '… (' + (n + 1) + '/' + top + ')');
          },
        });
      } catch (e) {
        s = { hazir: [], atlanan: [], hata: e && e.kod ? e : { kod: 'genel' }, kalan: null };
      }
      ab = null;
      if (kapali) return;
      iptal.hidden = true; iptal.disabled = false; ilerleme.hidden = true; olustur.removeAttribute('aria-busy');
      s.hazir.forEach(x => { onbellek.koy(st.ses, x.metin, x.buffer, x.model, x.kelimeler); });
      if (s.kalan != null) sonKalan = s.kalan;
      hakYaz();
      const parca = [];
      if (s.hazir.length) parca.push(T(s.hazir.length + ' sahne seslendirildi. Önizlemede Oynat’a bas.', s.hazir.length + ' scene' + (s.hazir.length > 1 ? 's' : '') + ' voiced. Press Play in the preview.'));
      if (s.kalan != null) parca.push(T('Kalan hak: ' + s.kalan + '.', 'Credits left: ' + s.kalan + '.'));
      durumP.textContent = parca.join(' ');
      const hm = [];
      s.atlanan.forEach(a => hm.push(hataMetni(a.hata, EN, a.i)));
      if (s.hata) {
        hm.push(hataMetni(s.hata, EN, s.hata.i));
        if (s.hata.kod === 'ses_hak_yok') panelGoster(s.hata);
      }
      hataP.textContent = hm.join(' '); /* durumP aria-live + hataP role=alert duyurur; ayrıca duyur() yok (çift okuma) */
      satirYaz();
      if (o.degisti) o.degisti();
    }

    function ornekCal() {
      if (aktif && aktif.dugme === sesDinle) { ornekDur(); return; }
      ornekDur();
      if (!st.ses) return;
      const c = SS.baglam(); /* jest içinde, eşzamanlı (iOS) */
      if (!c) { hataP.textContent = T('Tarayıcın ses çalmayı desteklemiyor.', 'Your browser can’t play audio.'); return; }
      const ses = st.ses, dil = film().dil === 'en' ? 'en' : 'tr', ok2 = ses + '|' + dil;
      const ac2 = typeof w.AbortController === 'function' ? new w.AbortController() : null;
      let y = null;
      const a = {
        dugme: sesDinle,
        dur() { if (ac2) ac2.abort(); if (y) y.durdur(); sesDinle.setAttribute('aria-pressed', 'false'); sesDinle.textContent = T('Dinle', 'Listen'); },
      };
      ornekBasla(a);
      sesDinle.setAttribute('aria-pressed', 'true'); sesDinle.textContent = T('Durdur', 'Stop');
      hataP.textContent = '';
      /* örnek film dilinde okunur (çok dilli ses Türkçe filmde Türkçe örnek); önbellek ses+dil */
      const hazir = ornekOn.get(ok2);
      const p = hazir ? Promise.resolve(hazir)
        : ttsIste({ api: o.api, jeton: o.jeton ? o.jeton() : '', govde: { ornek: true, ses, dil }, fetch: o.fetch, sinyal: ac2 ? ac2.signal : null })
          .then(r => (o.coz || sesCoz)(r.ab, c)).then(buf => { ornekOn.set(ok2, buf); return buf; });
      p.then(buf => {
        if (aktif !== a) return;
        y = SS.oynat(buf, { baglam: c });
        if (!y) { ornekDur(); return; }
        y.bitince(() => { if (aktif === a) ornekDur(); });
      }, e => {
        if (aktif === a) ornekDur();
        if (e && e.kod === 'iptal') return;
        hataP.textContent = hataMetni(e, EN);
      });
    }

    kut.addEventListener('change', () => {
      st.acik = kut.checked; erisim();
      if (!st.acik) ornekDur();
      if (o.degisti) o.degisti();
    });
    sesSec.addEventListener('change', () => { ornekDur(); st.ses = sesSec.value; satirYaz(); if (o.degisti) o.degisti(); });

    function klipler() {
      if (!st.acik || !kullanilabilir()) return [];
      const Z = o.zaman ? o.zaman() : [], out = [];
      for (let i = 0; i < Math.min(sahneSay(), Z.length); i++) {
        const m = metinAl(i).trim();
        const buf = m ? onbellek.al(st.ses, m) : null;
        if (buf) out.push({ bas: Z[i].bas, bit: Z[i].bit, buffer: buf, kelimeler: onbellek.kelime(st.ses, m) });
      }
      return out;
    }

    sesListesi(); erisim(); satirKur(); hakYaz();
    (w.smcHakCb = w.smcHakCb || []).push(() => { if (!kapali) { hakYaz(); maliyetYaz(); } });
    if (o.api) {
      seslerAl({ api: o.api, fetch: o.fetch }).then(r => {
        if (kapali) return;
        sesDurum = r.durum; sesler = r.sesler;
        sesListesi(); erisim(); satirYaz();
        if (o.degisti && st.acik) o.degisti();
      });
    } else { sesDurum = 'yok'; erisim(); }

    return {
      kok: b,
      klipler,
      anahtar() {
        const k = klipler();
        if (!k.length) return '';
        const ids = [], mt = [];
        for (let i = 0; i < sahneSay(); i++) { mt.push(metinAl(i).trim()); ids.push(i + ':' + mt[i]); }
        const iz = modelIzi(onbellek, st.ses, mt);
        return fnv32((iz ? iz + '|' : '') + st.ses + '|' + ids.join('\u0002') + '|' + k.map(x => x.bas.toFixed(3) + '-' + x.bit.toFixed(3)).join(','));
      },
      durum() {
        return { acik: st.acik, ses: st.ses, metinler: st.metinler.slice(0, SAHNE_MAX), rid: st.rid, ridSon: st.ridSon, ridKar: st.ridKar };
      },
      filmDegisti() {
        if ((film().dil === 'en' ? 'en' : 'tr') !== dilSon) sesListesi();
        if (satirlar.length !== sahneSay()) { satirKur(); return; }
        satirlar.forEach((r, i) => { if (typeof st.metinler[i] !== 'string' && doc.activeElement !== r.ta) r.ta.value = metinAl(i); });
        satirYaz();
      },
      dur() { if (aktif && b.contains(aktif.dugme)) ornekDur(); },
      kapat() { kapali = true; if (ab) ab.abort(); if (aktif && b.contains(aktif.dugme)) ornekDur(); },
    };
  }

  return {
    TTS_MAX, TTS_ID, RID_RE, RID_OM, RID_KAR, SAHNE_MAX, HIZ_SINIR, YEDEK, LINK, tanitimKoku,
    varsayilanMetin, varsayilanMetinler, ridGecerli, durumTemizle, sureUydurVurus, sigar, sesFiltre, sesGrupla, SES_MAX, hataMetni,
    kelimeCoz, ttsIste, sesCoz, seslerAl, calistir, fnv32, kAnahtar, modelAl, klipDeposu, modelIzi, ornekDur, muzikSecici, onSes, seslendirme,
  };
});
