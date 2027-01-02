/* SMC AI Video — akış arayüzü (F10 U5). window.SmcAvAkis; Node'da module.exports (testler).
   form({EN}) → { kok, oku, doldur, anlik, geri }: Oluştur formundaki katlanır "Akış" bölümü. oku() yalnız Oto OLMAYAN
   alanları verir (hepsi Oto ise null): worker'da gönderilen alan konu metninden çıkarılanı ezer. doldur(brif.yonetim)
   kullanıcının elle seçtiği alana dokunmaz; Oto ya da önceki briften gelen alanı yazar.
   varyasyon({...}) → { kok, degistir, geri, kilit, esitle }: yeni tohumla YALNIZ kompozitör çalışır; ağ, hak, LLM yok.
   Sonuçtan sadece hareket, geçiş, doruk yeri ve tempo/vuruş alınır; metin, sahne sırası ve öteki alanlar hiç yazılmaz.
   Kullanıcının elle değiştirdiği geçiş, bölüm ya da zamanlama kilitlenir (kilit taslağa da yazılır).
   Güvenlik: DOM yalnız createElement/textContent/setAttribute. */
(function (kok, kur) {
  'use strict';
  const api = kur(kok);
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && !kok.SmcAvAkis) kok.SmcAvAkis = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (kok) {
  'use strict';

  const GERI = 5;
  let sayac = 0, sahneNo = 0;
  const uid = o => 'avk-' + o + '-' + (++sayac);
  const kopyala = x => JSON.parse(JSON.stringify(x));
  const sinirla = (x, a, b) => Math.min(b, Math.max(a, x));
  function el(ad, sinif, yazi) {
    const e = kok.document.createElement(ad);
    if (sinif) e.className = sinif;
    if (yazi != null) e.textContent = yazi;
    return e;
  }

  /* ---------- form ---------- */
  const OTO = ['oto', 'Oto', 'Auto'];
  const ALAN = {
    tempo: { ad: ['Tempo', 'Pace'], liste: [['sakin', 'Sakin', 'Calm'], ['orta', 'Orta', 'Medium'], ['hizli', 'Hızlı', 'Fast']] },
    ton: { ad: ['Anlatım havası', 'Mood'], liste: [['ciddi', 'Ciddi', 'Serious'], ['samimi', 'Samimi', 'Friendly'], ['enerjik', 'Enerjik', 'Energetic'], ['ilham', 'İlham verici', 'Inspiring']] },
    sahne_sayisi: { ad: ['Sahne sayısı', 'Number of scenes'], liste: Array.from({ length: 11 }, (_, i) => [String(i + 4), String(i + 4), String(i + 4)]) },
    acilis: { ad: ['Açılış', 'Opening'], liste: [['soru', 'Soruyla', 'With a question'], ['rakam', 'Rakamla', 'With a number'], ['sert', 'Sert girişle', 'With a bold start']] },
    kapanis: { ad: ['Kapanış', 'Ending'], liste: [['cta', 'Eylem çağrısıyla', 'With a call to action'], ['hap', 'Akılda kalan sözle', 'With a memorable line'], ['sessiz', 'Sessiz bitişle', 'With a quiet finish']] },
  };
  const ANAHTAR = Object.keys(ALAN);
  const VURGU = [['rakam', 'Rakamlar', 'Numbers'], ['urun', 'Ürün', 'Product'], ['fiyat', 'Fiyat', 'Price'], ['musteri', 'Müşteri', 'Customer'], ['cta', 'Eylem çağrısı', 'Call to action']];

  function form(o) {
    const EN = !!(o && o.EN), d = EN ? 1 : 0, T = (tr, en) => (EN ? en : tr);
    const det = el('details', 'st-acilir av-ayrinti av-akis'), sm = el('summary', null, T('Akış', 'Flow'));
    const ozet = el('span', 'st-ozet'), ic = el('div', 'st-acilir-ic'), izgara = el('div', 'av-izgara');
    sm.appendChild(ozet); det.appendChild(sm); det.appendChild(ic);
    const ipucu = el('p', 'ipucu', T('Oto bıraktığını AI konuya göre seçer. Anlatım havası seçersen sahnelerin sesinde ve hareketinde Ayrıntılar’daki Ton’un yerine geçer.',
      'AI picks anything left on Auto. If you choose a mood, it takes the place of the Tone in Details for both wording and motion.'));
    ic.appendChild(ipucu); ic.appendChild(izgara);
    const S = {}, elle = new Set();
    for (const k of ANAHTAR) {
      const A = ALAN[k], kap = el('div', 'alan-k'), l = el('label', null, A.ad[d]), s = el('select');
      for (const x of [OTO].concat(A.liste)) { const op = el('option', null, x[d + 1]); op.value = x[0]; s.appendChild(op); }
      s.value = 'oto'; s.id = uid(k); s.name = 'akis_' + k; l.htmlFor = s.id;
      s.addEventListener('change', () => { if (s.value === 'oto') elle.delete(k); else elle.add(k); ozetle(); });
      kap.appendChild(l); kap.appendChild(s); izgara.appendChild(kap); S[k] = s;
    }
    const fs = el('fieldset', 'cipler av-vurgu'), sira = el('div', 'cip-sira');
    fs.appendChild(el('legend', null, T('Vurgu (birden çok seçilebilir)', 'Emphasis (choose any)'))); fs.appendChild(sira);
    const kutular = VURGU.map(x => {
      const c = el('div', 'cip'), i = el('input'), l = el('label', null, x[d + 1]);
      i.type = 'checkbox'; i.value = x[0]; i.id = uid('vurgu'); i.name = 'akis_vurgu'; l.htmlFor = i.id;
      i.addEventListener('change', () => { if (vurguOku().length) elle.add('vurgu'); else elle.delete('vurgu'); ozetle(); });
      /* Enter formu göndermesin: onay kutusunda beklenen tuş Boşluk (gönderim hak düşer) */
      i.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
      c.appendChild(i); c.appendChild(l); sira.appendChild(c);
      return i;
    });
    ic.appendChild(fs);

    let brif = null;
    const kelime = s => new Set(String(s == null ? '' : s).toLocaleLowerCase(EN ? 'en' : 'tr').match(/[\p{L}\p{N}]+/gu) || []);
    const vurguOku = () => kutular.filter(i => i.checked).map(i => i.value);
    const vurguYaz = l => kutular.forEach(i => { i.checked = Array.isArray(l) && l.includes(i.value); });
    const secYaz = (k, v) => { const s = String(v); S[k].value = ALAN[k].liste.some(x => x[0] === s) ? s : 'oto'; };
    const adi = k => ALAN[k].liste.find(x => x[0] === S[k].value)[d + 1];
    function ozetle() {
      const p = [];
      for (const k of ANAHTAR) {
        if (S[k].value === 'oto') continue;
        p.push(k === 'sahne_sayisi' ? T(S[k].value + ' sahne', S[k].value + ' scenes') : k === 'acilis' || k === 'kapanis' ? ALAN[k].ad[d] + ': ' + adi(k) : adi(k));
      }
      const v = VURGU.filter((x, i) => kutular[i].checked).map(x => x[d + 1]);
      if (v.length) p.push(T('Vurgu: ', 'Emphasis: ') + v.join(', '));
      ozet.textContent = p.length ? p.join(' · ') : T('Otomatik', 'Automatic');
    }
    function oku() {
      const y = {};
      for (const k of ANAHTAR) if (S[k].value !== 'oto') y[k] = k === 'sahne_sayisi' ? Number(S[k].value) : S[k].value;
      const v = vurguOku();
      if (v.length) y.vurgu = v;
      return Object.keys(y).length ? y : null;
    }
    /* doldur(yonetim, konu) → yazılan alan sayısı; elle seçilen korunur, önceki briften kalan temizlenir */
    function doldur(y, konu) {
      const b = y && typeof y === 'object' ? y : {};
      brif = typeof konu === 'string' ? konu : null;
      let n = 0;
      for (const k of ANAHTAR) if (!elle.has(k)) { secYaz(k, b[k]); if (S[k].value !== 'oto') n++; }
      if (!elle.has('vurgu')) { vurguYaz(b.vurgu); if (vurguOku().length) n++; }
      ozetle();
      if (n) det.open = true;
      return n;
    }
    /* konu(k): brifin doldurduğu seçimler o konuya aittir; metnin yarısından çoğu değiştiyse (ya da silindiyse) elle
       seçilmeyenler Oto'ya döner. Küçük düzeltmede kalırlar. Dönüş: temizlendi mi. */
    function konu(k) {
      if (brif === null) return false;
      const a = kelime(brif), b = kelime(k);
      let n = 0;
      for (const x of b) if (a.has(x)) n++;
      if (n * 2 >= Math.max(a.size, b.size) && n) return false;
      doldur({});
      return true;
    }
    const anlik = () => ({ y: oku(), elle: [...elle], brif });
    function geri(x) {
      const y = (x && x.y) || {};
      ANAHTAR.forEach(k => secYaz(k, y[k])); vurguYaz(y.vurgu); brif = x && typeof x.brif === 'string' ? x.brif : null;
      elle.clear(); ((x && x.elle) || []).forEach(k => elle.add(k));
      ozetle();
    }
    const genis = () => sm.setAttribute('aria-expanded', det.open ? 'true' : 'false');
    det.addEventListener('toggle', genis); genis(); ozetle();
    return { kok: det, oku, doldur, konu, anlik, geri };
  }

  /* sahneNot(y.uyarilar, EN) → kibar satır ya da '' (worker: {kod:'sahne_sayisi', istenen, gelen}) */
  function sahneNot(uyarilar, EN) {
    const u = (Array.isArray(uyarilar) ? uyarilar : []).find(x => x && x.kod === 'sahne_sayisi');
    if (!u || !Number.isInteger(u.istenen) || !Number.isInteger(u.gelen) || u.istenen === u.gelen) return '';
    const az = u.gelen < u.istenen;
    return EN ? 'You asked for ' + u.istenen + ' scenes; this story came together in ' + u.gelen + '. You can ' + (az ? 'duplicate' : 'delete') + ' scenes below if you like.'
      : u.istenen + ' sahne istemiştin; anlatım ' + u.gelen + ' sahnede toplandı. İstersen aşağıdan sahne ' + (az ? 'kopyalayabilirsin.' : 'silebilirsin.');
  }

  /* ---------- varyasyon ---------- */
  /* sahne nesnesi → { id, taban: ilk vuruş, son: son bilinen {gecis, bolum, vurus}, kG: geçiş kilitli } */
  const META = new WeakMap();
  const iz = s => ({ gecis: s.gecis, bolum: s.bolum, vurus: s.vurus });
  const meta = (s, kG) => { const m = { id: ++sahneNo, taban: s.vurus, son: iz(s), kG: !!kG }; META.set(s, m); return m; };
  /* tasi: düzenlenen sahne yeni nesneye geçti; kopya: kopyalanan sahne yeni kimlik alır, geçiş kilidi taşınır */
  function tasi(eski, yeni) { const m = eski && META.get(eski); if (m && yeni && yeni !== eski) META.set(yeni, m); return yeni; }
  function kopya(eski, yeni) {
    const m = eski && META.get(eski);
    if (m) { const y = meta(yeni, m.kG || eski.gecis !== m.son.gecis); y.taban = m.taban; y.son.vurus = m.son.vurus; }
    return yeni;
  }
  function filmTasi(eski, yeni) {
    if (eski && yeni && eski !== yeni && eski.sahneler.length === yeni.sahneler.length) eski.sahneler.forEach((s, i) => tasi(s, yeni.sahneler[i]));
    return yeni;
  }
  function kilitAl(x) {
    if (!x || typeof x !== 'object') return null;
    return { zaman: x.zaman === true, bolum: x.bolum === true, gecis: (Array.isArray(x.gecis) ? x.gecis : []).filter(i => Number.isInteger(i) && i >= 0 && i < 64).slice(0, 64) };
  }

  /* F11b türev bilgisi (taslağa yazılır): { begeni, tur: 'gelistir'|'benzer'|null, ebeveyn_id, ebeveyn_ad }; bozuk/eksikse null */
  const PID = /^[A-Za-z0-9_-]{8,64}$/;
  function tvAl(x) {
    if (!x || typeof x !== 'object') return null;
    const tur = x.tur === 'gelistir' || x.tur === 'benzer' ? x.tur : null, eb = typeof x.ebeveyn_id === 'string' && PID.test(x.ebeveyn_id) ? x.ebeveyn_id : null;
    const t = { begeni: x.begeni === true, tur: tur && eb ? tur : null, ebeveyn_id: tur && eb ? eb : null, ebeveyn_ad: tur && eb && typeof x.ebeveyn_ad === 'string' ? x.ebeveyn_ad.trim().slice(0, 80) : '' };
    const k = typeof x.konu === 'string' ? x.konu.trim().slice(0, 300) : '';
    if (k) t.konu = k; /* F11b benzer: yerel aynı konu kontrolü için planın konusu (yalnız doluysa yazılır) */
    return t.begeni || t.tur || k ? t : null;
  }

  /* ---------- F11b Geliştir: aday sahneler, seçim sınıfı, gövde ve çocuk film ---------- */
  const OZEL_SAYI = 3;
  const ozelMi = s => !!(s && s.tur === 'ozel' && s.ozel && typeof s.ozel === 'object');
  function sahneYazi(s) {
    if (!s) return '';
    if (Array.isArray(s.satirlar) && s.satirlar.length) return s.satirlar.join(' ');
    if (Array.isArray(s.dugumler)) return s.dugumler.map(x => x && x.e).filter(Boolean).join(' → ');
    if (Array.isArray(s.kartlar)) return s.kartlar.map(x => x && x.b).filter(Boolean).join(' · ');
    return '';
  }
  /* gelistirAdaylar(film) → [{i, yazi, ozel}]: 0 < i < n, kapanış hariç (sunucu 0<i<n ister; kapanış özele çevrilemez).
     Standartta kapanış özel sahne olsa bile (ozel.yedek_tur 'kapanis') aday olmaz. Yaratıcı film: 0 ≤ i < SAHNE_MAX, kapanış dahil (F11d). */
  const kapanisMi = s => s.tur === 'kapanis' || (ozelMi(s) && s.ozel.yedek_tur === 'kapanis');
  /* F11d (§9): yaratıcı film = ilk ya da son sahnesi özel (sunucu/motor/özel ile aynı ölçüt). Yaratıcıda sahne 0 ve kapanış da
     seçilebilir; üst sınır OZEL_SAYI değil SAHNE_MAX (sunucu AV.SAHNE). Standart kurallar birebir F11b. */
  const SAHNE_MAX = 40;
  function yaraticiMi(film) {
    const l = film && Array.isArray(film.sahneler) ? film.sahneler : [];
    return l.length > 0 && (ozelMi(l[0]) || ozelMi(l[l.length - 1]));
  }
  /* F11d inceleme (F2): kip sahne sırasından okunur (ilk/son özel). Düzenleyicide taşı/sil/kopyala/tür değişimi filmi
     Standart↔Yaratıcı arasında çevirmesin diye aday sahne listesi kipi koruyor mu bakılır; korumuyorsa değişiklik reddedilir. */
  function kipKorur(onceSahneler, sonraSahneler) {
    return yaraticiMi({ sahneler: onceSahneler }) === yaraticiMi({ sahneler: sonraSahneler });
  }
  /* F11d inceleme (F5): yaratıcı Geliştir'de seçilebilecek en çok sahne; sahne-host VIDEO_SAHNE_MAX (16) üstü video yedeğe düşerdi */
  const GELISTIR_YAR_MAX = Math.min(SAHNE_MAX, 16);
  function gelistirAdaylar(film) {
    const l = film && Array.isArray(film.sahneler) ? film.sahneler : [];
    const yar = yaraticiMi(film);
    return l.map((s, i) => ({ i, s })).filter(x => (yar ? x.i < SAHNE_MAX : x.i > 0 && !kapanisMi(x.s || {})) && x.s)
      .map(x => ({ i: x.i, yazi: sahneYazi(x.s).trim().slice(0, 80), ozel: ozelMi(x.s) }));
  }
  /* gelistirDurum(film, secili[]) → {sinif: {i: 'ozel'|'cevir'|'metin'}, hepsiMetin}
     çocuktaki özel sayısı ebeveyninkiyle başlar; özel olmayan seçim sınır (3) altındaysa özele çevrilir, değilse yalnız metin */
  function gelistirDurum(film, secili) {
    const l = film && Array.isArray(film.sahneler) ? film.sahneler : [];
    let n = l.filter(ozelMi).length;
    const sinif = {}, dz = Array.from(new Set((secili || []).filter(i => Number.isInteger(i) && l[i]))).sort((a, b) => a - b);
    const yar = yaraticiMi(film);  /* F11d: yaratıcıda metin sınıfı yok; özel olmayan her seçim özele çevrilir (sunucu gelistirSinif) */
    dz.forEach(i => {
      if (ozelMi(l[i])) sinif[i] = 'ozel';
      else if (yar) sinif[i] = 'cevir';
      else if (n < OZEL_SAYI && l[i].tur !== 'kapanis') { sinif[i] = 'cevir'; n++; } else sinif[i] = 'metin';
    });
    return { sinif, hepsiMetin: dz.length > 0 && dz.every(i => sinif[i] === 'metin') };
  }
  /* video3 F6: proje k7 kabuğuyla mı üretildi (kayıtlı film.kabuk ya da sahnedeki k7 işareti) */
  const k7Film = f => !!f && (f.kabuk === 7 || (Array.isArray(f.sahneler) && f.sahneler.some(s => s && s.ozel && s.ozel.k7)));
  /* sunucunun plan yanıtı k7 mi: kadraj yalnız k7 planında vardır; ayar o arada kapandıysa k3 planı döner */
  const k7Plan = f => !!f && Array.isArray(f.sahneler) && f.sahneler.some(s => s && s.kadraj);
  /* gelistirGovde(film, ebeveynId, dizin, istek, sure, sekil?) → {govde, gon: Map(i → gönderilen sahnenin tam kopyası)} | null
     özel kod (≤12 KB) gövdeye girmez; film_ozet revize ile aynı. F12-6: sekil yalnız SEKIL_YONERGE değerlerinden biriyse
     gövdeye girer ("ayni"/bilinmeyen = alan yok; sunucu bilinmeyene 400 döner) */
  const SEKIL_YONERGE = ['yumusak', 'ikon', 'organik', 'keskin'];
  function gelistirGovde(film, ebeveynId, dizin, istek, sure, sekil) {
    if (!film || !Array.isArray(film.sahneler) || typeof ebeveynId !== 'string' || !PID.test(ebeveynId)) return null;
    const ad = new Set(gelistirAdaylar(film).map(x => x.i));
    const dz = Array.from(new Set(Array.isArray(dizin) ? dizin : [])).sort((a, b) => a - b);
    const t = typeof istek === 'string' ? istek.trim() : '';
    if (!dz.length || dz.length > (yaraticiMi(film) ? GELISTIR_YAR_MAX : 3) || !dz.every(i => ad.has(i)) || t.length < 3 || t.length > 300) return null;
    const gon = new Map(), secili = dz.map(i => {
      const c = kopyala(film.sahneler[i]); gon.set(i, c);
      const g = kopyala(c); if (g.ozel) { delete g.ozel.kod; delete g.ozel.k7; }
      return { i, sahne: g };
    });
    const b = typeof film.baslik === 'string' ? film.baslik.trim().slice(0, 60) : '';
    const govde = { mod: 'gelistir', ebeveyn_id: ebeveynId, sahneler: dz, istek: t,
      film_ozet: { baslik: b, bpm: film.bpm, sure, dil: film.dil, palet: film.palet, tarz: film.tarz, sahne_sayisi: film.sahneler.length }, secili };
    if (SEKIL_YONERGE.indexOf(sekil) >= 0) govde.sekil = sekil;
    if (k7Film(film)) govde.kabuk = 7;
    return { gon, govde };
  }
  /* cocukFilm(eb, temiz, y, o?) → {film, secili[]}: temiz = revizeTemizle(...).sahneler [{i, sahne}].
     Seçilmeyen sahneler ebeveynin bayt kopyası; tohum (sunucu), tarz, yönetim, palet, bpm, imza ebeveynden.
     Bütün özel sahnelerin kodu silinir ve "p<i>" yer tutucusu alır: kod HER ZAMAN mod "sahne" ile sunucudan gelir (yerel kod kullanılmaz).
     o.isaretle(film, y): y.ozel ile özele çevrilen sahneleri işaretler (SmcAvOzel.isaretle). */
  function cocukFilm(eb, temiz, y, o) {
    const f = kopyala(eb), secili = [];
    if (k7Film(eb)) f.kabuk = 7;
    (Array.isArray(temiz) ? temiz : []).forEach(x => {
      if (!x || !Number.isInteger(x.i) || !f.sahneler[x.i] || !x.sahne) return;
      const c = f.sahneler[x.i], s = kopyala(x.sahne);
      if (!ozelMi(s) && c.hareket && !s.hareket) s.hareket = kopyala(c.hareket);
      f.sahneler[x.i] = s; secili.push(x.i);
    });
    if (y && Number.isInteger(y.tohum) && y.tohum >= 0 && y.tohum <= 0xffffffff) f.tohum = y.tohum;
    if (o && typeof o.isaretle === 'function' && y) o.isaretle(f, { ozel: (Array.isArray(y.ozel) ? y.ozel : []).filter(z => z && secili.indexOf(z.sahne_i) >= 0) });
    const TK = (o && o.S && o.S.TEKNIK_RE) || /^[a-z]{2,3}$/;
    f.sahneler.forEach((s, i) => {
      if (!ozelMi(s)) return;
      /* tekniği bozuk çevrim: sahne yedek türünde düz şablon kalır (temizlikteki gibi) */
      if (typeof s.ozel.teknik !== 'string' || !TK.test(s.ozel.teknik)) { s.tur = s.ozel.yedek_tur || 'kinetic'; delete s.ozel; return; }
      s.ozel = { teknik: s.ozel.teknik, yedek_tur: s.ozel.yedek_tur, kod_id: 'p' + i };
      delete s.hareket;
    });
    return { film: f, secili };
  }

  /* taslak satırındaki çocuk proje etiketi (aivideo-projeler.js etiket() ile aynı metin; ai-video sayfası o modülü yüklemez) */
  function cocukEtiket(tv, EN) {
    const t = tvAl(tv); if (!t || !t.tur) return '';
    const on = t.tur === 'gelistir' ? (EN ? 'Improved' : 'Geliştirilmiş') : (EN ? 'Similar' : 'Benzeri');
    return t.ebeveyn_ad ? on + ' · ' + t.ebeveyn_ad : on;
  }

  /* ---------- F11b Benzerini yap: aynı konu, görsel dil geçmişi, gövde ---------- */
  /* konuNormal: küçük harf (tr), noktalama silinir, boşluk sıkışır (sunucudaki aynı konu uyarısının yerel ön kontrolü) */
  const konuNormal = s => (typeof s === 'string' ? s.normalize('NFC').toLocaleLowerCase('tr').replace(/[\p{P}\p{S}]+/gu, ' ').replace(/\s+/g, ' ').trim() : '');
  function ayniKonu(a, b) { const x = konuNormal(a); return !!x && x === konuNormal(b); }
  /* smc-av-dil: son görsel dil kartları (en yeni başta, tekil, ≤5). Studyo.depo varsa o, yoksa localStorage; hata sessiz. */
  const DIL_ANAHTAR = 'smc-av-dil', DIL_RE = /^[a-z]{2}$/, DIL_N = 5;
  const dilSuz = l => (Array.isArray(l) ? Array.from(new Set(l.filter(k => typeof k === 'string' && DIL_RE.test(k)))).slice(0, DIL_N) : []);
  function dilOku(w) {
    try {
      const S = w && w.Studyo, ls = w && w.localStorage;
      const h = S && typeof S.depo === 'function' ? S.depo(DIL_ANAHTAR) : ls ? ls.getItem(DIL_ANAHTAR) : null;
      return h ? dilSuz(JSON.parse(h)) : [];
    } catch (e) { return []; }
  }
  /* dilYaz(w, gd): gd = yanıttaki gorsel_dil ({kod}) ya da kod; başa eklenir. Yazılan listeyi döndürür. */
  function dilYaz(w, gd) {
    const kod = gd && typeof gd === 'object' ? gd.kod : gd;
    if (typeof kod !== 'string' || !DIL_RE.test(kod)) return null;
    const l = dilSuz([kod].concat(dilOku(w)));
    try {
      const S = w && w.Studyo;
      if (S && typeof S.depo === 'function') S.depo(DIL_ANAHTAR, JSON.stringify(l));
      else if (w && w.localStorage) w.localStorage.setItem(DIL_ANAHTAR, JSON.stringify(l));
    } catch (e) { /* depo dolu ya da kapalı: geçmiş tamamlayıcıdır, sunucu son 5'i zaten tutar */ }
    return l;
  }
  /* benzerGovde(alanlar {konu, kitle}, ebeveynId, temel {sure, oran, dil, palet, renkler, gecmis_dil}) → gövde | null
     proje_id YOK (çocuk kimliğini sunucu türetir); kip zorla yaratıcı; JSON ≤4096 bayt */
  const SURE = [15, 30, 45, 60], RENK_RE = /^#[0-9a-f]{6}$/;
  function benzerGovde(al, ebeveynId, temel) {
    if (typeof ebeveynId !== 'string' || !PID.test(ebeveynId) || !al) return null;
    const konu = typeof al.konu === 'string' ? al.konu.trim() : '', kitle = typeof al.kitle === 'string' ? al.kitle.trim() : '';
    if (konu.length < 3 || konu.length > 300 || kitle.length > 120) return null;
    const t = temel || {}, oran = t.oran === '4:5' ? '9:16' : (['9:16', '1:1', '16:9'].indexOf(t.oran) >= 0 ? t.oran : '9:16');
    const g = { mod: 'benzer', ebeveyn_id: ebeveynId, konu, kitle, sure: SURE.indexOf(t.sure) >= 0 ? t.sure : 30, oran, dil: t.dil === 'en' ? 'en' : 'tr', kip: 'yaratici' };
    if (typeof t.palet === 'string' && /^[a-z0-9-]{2,24}$/.test(t.palet)) g.palet = t.palet;
    if (g.palet === 'marka') { const r = (Array.isArray(t.renkler) ? t.renkler : []).map(x => (typeof x === 'string' ? x.trim().toLocaleLowerCase('tr') : '')).filter(x => RENK_RE.test(x)).slice(0, 5); if (r.length) g.renkler = r; else delete g.palet; }
    const gd = dilSuz(t.gecmis_dil); if (gd.length) g.gecmis_dil = gd;
    if (t.kabuk === 7) g.kabuk = 7;
    return new TextEncoder().encode(JSON.stringify(g)).length <= 4096 ? g : null;
  }

  /* o: { film: () => film, w, K: SmcAvKompozitor, S: SmcAvSema, EN, sesli: () => bool, sure: () => hedef sn, uygula: fn, duyur: fn, kilit? }
     kilit: null → eski kayıt; elle düzenlenmiş olabilir: yalnız hareket değişir. undefined → yeni video, kilit yok. */
  function varyasyon(o) {
    const EN = !!o.EN, T = (tr, en) => (EN ? en : tr), K = o.K, S = o.S;
    const eskiKayit = o.kilit === null, k0 = kilitAl(o.kilit);
    const kilitli = { zaman: eskiKayit || !!(k0 && k0.zaman), bolum: eskiKayit || !!(k0 && k0.bolum) };
    o.film().sahneler.forEach((s, i) => meta(s, eskiKayit || !!(k0 && k0.gecis.includes(i))));
    let taban = o.film().bpm, son = { bpm: o.film().bpm, tarz: o.film().tarz };
    const yigin = [];

    const bpmAl = f => (f.tohum != null && S.bpmSinir ? S.bpmSinir(f.tarz) : [88, 140]);
    /* esitle: son çalışmadan bu yana elle değişeni bulur ve kilitler. Stil değişikliği tempoyu aralığa çekip vuruşu
       okuma alt sınırına yükseltir; bu kullanıcının zamanlaması değildir, kilitlenmez. */
    function esitle() {
      const f = o.film(), bs = bpmAl(f);
      const stil = f.tarz !== son.tarz && f.bpm === sinirla(son.bpm, bs[0], bs[1]);
      if (f.bpm !== son.bpm && !stil) kilitli.zaman = true;
      for (const s of f.sahneler) {
        const m = META.get(s);
        if (!m) { meta(s, true).taban = sinirla(Math.round(s.vurus * taban / f.bpm), 1, 32); continue; }
        if (s.gecis !== m.son.gecis) m.kG = true;
        if (s.bolum !== m.son.bolum) kilitli.bolum = true;
        if (s.vurus !== m.son.vurus) {
          if (stil && s.vurus === Math.max(m.son.vurus, S.enAzVurus(s, f.bpm))) m.taban = s.vurus;
          else kilitli.zaman = true;
        }
        m.son = iz(s);
      }
      if (stil && f.bpm !== son.bpm) { taban = f.bpm; f.sahneler.forEach(s => { META.get(s).taban = s.vurus; }); }
      son = { bpm: f.bpm, tarz: f.tarz };
      return f;
    }
    const zamanKilitli = () => kilitli.zaman || !!(o.sesli && o.sesli());
    function bitir(f) {
      for (const s of f.sahneler) META.get(s).son = iz(s);
      son = { bpm: f.bpm, tarz: f.tarz };
      dugmeler(); o.uygula();
    }
    const alanYaz = (h, k, v) => { if (v == null) delete h[k]; else h[k] = kopyala(v); };
    function cekim(f) {
      const s = new Map();
      for (const x of f.sahneler) s.set(META.get(x).id, Object.assign(iz(x), { enAz: S.enAzVurus(x, f.bpm), hareket: x.hareket ? kopyala(x.hareket) : null }));
      return { tarz: f.tarz, tohum: f.tohum, imza: f.imza, yonetim: f.yonetim, bpm: f.bpm, s };
    }

    /* iskelet(imza) → { acilis, kapanis } | null (6/7/8 alanlı imza; 8. alan F11b |g:xx): filmin açılış/kapanış arketipi (sunucunun yapi'si ya da tohumun seçtiği).
       Metin bu iskelete göre yazıldığından stil değişikliği ve Varyasyon onu korur; Akış'ta elle seçilen yonetim yine önce gelir. */
    const iskelet = imza => { const p = typeof imza === 'string' ? imza.split('|') : []; return p.length >= 6 && p.length <= 8 ? { acilis: p[4], kapanis: p[5] } : null; };
    /* stilHareket(f) → bool: aynı tohum ve iskeletle yeni stilin paket yapısından hareket; metin, zamanlama, bölüm (doruk yeri),
       geçiş aynı kalır (kompozitör koru). Eski kayıt (tohumsuz) ve hareketi olmayan film değişmez. */
    function stilHareket(f) {
      if (f.tohum == null || !f.sahneler.some(s => s.hareket)) return false;
      let r = null;
      try { r = K.uret(kopyala(f), { tohum: f.tohum, iskelet: iskelet(f.imza), koru: true }); } catch (e) { r = null; }
      const ss = r && r.imza && r.tohum === f.tohum && r.film.sahneler;
      if (!ss || ss.length !== f.sahneler.length || ss.some((s, i) => s.bolum !== f.sahneler[i].bolum)) return false;
      f.imza = r.imza;
      f.sahneler.forEach((s, i) => alanYaz(s, 'hareket', ss[i].hareket));
      return true;
    }
    const stil = () => stilHareket(esitle());

    function degistir() {
      const f = esitle(), zk = zamanKilitli(), g = kopyala(f);
      /* her deneme ilk temponun çevresinde kalsın: art arda basınca tempo ve süre kaymasın */
      if (!zk) { g.bpm = taban; g.sahneler.forEach((s, i) => { s.vurus = META.get(f.sahneler[i]).taban; }); }
      /* süresi hedefte olan film varyasyonda da hedefte kalır; kullanıcının hedeften ayırdığı film kendi süresini korur */
      const hs = o.sure ? o.sure() : 0, hedef = hs > 0 && Math.abs(S.filmSuresi(g) - hs) <= 0.1 * hs + 1e-9;
      const isk = iskelet(f.imza), y = K.yeniFilm(g, o.w, Object.assign(hedef ? { sure: hs } : {}, isk ? { iskelet: isk } : {}));
      if (!y || y === g || y.tohum == null || y.sahneler.length !== f.sahneler.length) {
        o.duyur(T('Varyasyon üretilemedi; video olduğu gibi kaldı.', 'Could not create a variation; your video is unchanged.'));
        return false;
      }
      yigin.push(cekim(f)); if (yigin.length > GERI) yigin.shift();
      f.tohum = y.tohum; alanYaz(f, 'imza', y.imza); alanYaz(f, 'yonetim', y.yonetim);
      if (!zk) f.bpm = y.bpm;
      let flash = f.sahneler.filter((s, i) => i && META.get(s).kG && s.gecis === 'flash').length;
      f.sahneler.forEach((s, i) => {
        const x = y.sahneler[i], m = META.get(s);
        alanYaz(s, 'hareket', x.hareket);
        if (!kilitli.bolum) s.bolum = x.bolum;
        if (!zk) s.vurus = Math.max(x.vurus, S.enAzVurus(s, f.bpm));
        if (!m.kG) { s.gecis = x.gecis; if (i && s.gecis === 'flash' && ++flash > S.AV.FLASH) s.gecis = 'cut'; }
      });
      bitir(f);
      o.duyur(T('Yeni varyasyon hazır; metinler ve sahneler aynı.', 'New variation ready; text and scenes are the same.'));
      return true;
    }
    function geri() {
      if (!yigin.length) return false;
      const f = esitle(), c = yigin.pop(), bs = bpmAl({ tohum: c.tohum, tarz: f.tarz });
      const zk = zamanKilitli() || c.bpm < bs[0] || c.bpm > bs[1];
      for (const k of ['tohum', 'imza', 'yonetim']) alanYaz(f, k, c[k]);
      if (!zk) f.bpm = c.bpm;
      let doruk = 0;
      for (const s of f.sahneler) {
        const m = META.get(s), x = c.s.get(m.id);
        if (x) {
          alanYaz(s, 'hareket', x.hareket);
          if (!m.kG) s.gecis = x.gecis;
          if (!kilitli.bolum) s.bolum = x.bolum;
          /* metin o günden beri uzadıysa okuma süresi korunur; uzamadıysa vuruş birebir döner */
          if (!zk) { const en = S.enAzVurus(s, f.bpm); s.vurus = en > x.enAz ? Math.max(x.vurus, en) : x.vurus; }
        }
        if (!kilitli.bolum && s.bolum === 'peak' && ++doruk > 1) s.bolum = 'build';
      }
      if (c.tarz !== f.tarz) stilHareket(f); /* o günden beri stil değişti: eski paketin hareketi geri gelmesin */
      bitir(f);
      o.duyur(T('Önceki varyasyona dönüldü.', 'Back to the previous variation.'));
      return true;
    }

    const kap = el('div', 'av-varyasyon'), sira = el('div', 'av-eylem'), ip = el('p', 'ipucu', T('Varyasyon yeni bir akış ve hareket dener. Metinler ve sahneler aynı kalır, hak düşmez.', 'Variation tries a new flow and motion. Text and scenes stay the same and it uses no allowance.'));
    const dg = (yazi, fn) => { const b = el('button', 'btn btn-cizgi btn-kucuk', yazi); b.type = 'button'; b.addEventListener('click', fn); sira.appendChild(b); return b; };
    ip.id = uid('i');
    const vb = dg(T('Varyasyon', 'Variation'), () => { degistir(); }), gb = dg(T('Geri', 'Back'), () => { geri(); });
    vb.setAttribute('aria-describedby', ip.id);
    function dugmeler() {
      const n = yigin.length;
      if (n) gb.removeAttribute('aria-disabled'); else gb.setAttribute('aria-disabled', 'true');
      gb.setAttribute('aria-label', n ? T('Geri: önceki varyasyona dön (' + n + ' adım)', 'Back: return to the previous variation (' + n + (n > 1 ? ' steps)' : ' step)')) : T('Geri: önceki varyasyon yok', 'Back: no previous variation'));
    }
    dugmeler(); kap.appendChild(sira); kap.appendChild(ip);
    const kilit = () => { const f = esitle(); return { zaman: kilitli.zaman, bolum: kilitli.bolum, gecis: f.sahneler.map((s, i) => (META.get(s).kG ? i : -1)).filter(i => i >= 0) }; };
    return { kok: kap, degistir, geri, stil, kilit, esitle };
  }

  return Object.freeze({ GERI, form, sahneNot, varyasyon, tasi, kopya, filmTasi, kilitAl, tvAl, OZEL_SAYI, SAHNE_MAX, GELISTIR_YAR_MAX, SEKIL_YONERGE, yaraticiMi, kipKorur, sahneYazi, gelistirAdaylar, gelistirDurum, gelistirGovde, cocukFilm, cocukEtiket, konuNormal, ayniKonu, dilOku, dilYaz, benzerGovde, k7Plan });
});
