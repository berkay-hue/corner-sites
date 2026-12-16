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
    const ipucu = el('p', 'ipucu', T('Oto bıraktığını AI konuya göre seçer. Anlatım havası seçersen sahnelerin sesinde ve hareketinde Ayrıntılar\'daki Ton\'un yerine geçer.',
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
    return t.begeni || t.tur ? t : null;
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

    /* iskelet(imza) → { acilis, kapanis } | null: filmin açılış/kapanış arketipi (sunucunun yapi'si ya da tohumun seçtiği).
       Metin bu iskelete göre yazıldığından stil değişikliği ve Varyasyon onu korur; Akış'ta elle seçilen yonetim yine önce gelir. */
    const iskelet = imza => { const p = typeof imza === 'string' ? imza.split('|') : []; return p.length === 6 || p.length === 7 ? { acilis: p[4], kapanis: p[5] } : null; };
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

  return Object.freeze({ GERI, form, sahneNot, varyasyon, tasi, kopya, filmTasi, kilitAl, tvAl });
});
