/* F19-9 Viral Pro kartı (yalnız aivideo-vp-kapi.js yükler: /gen/quota aivideo_pro alanı = sunucu kapısı geçti).
   #aivideo-kok'un ÖNÜNE ayrı bir kart koyar; aivideo.js'e ve standart/Yaratıcı/Viral akışına dokunmaz.
   Giriş: serbest istem (sohbet gibi), Pro rozeti, biçim çipleri (sunucunun listesi, plan #49 sırası; test = beta), süre,
   maliyet/süre notu (4–8 dk; hak bilgisi sunucudan). Bekleme: tur n / en çok, adım, ≤ 90 sn'de bir insan mesajı, İptal.
   Son: kp1 önizleme (SmcAvSahne host), WebCodecs + AivideoMux ile MP4 (yoksa MediaRecorder webm), İndir + SmcYayin kartı.
   F19-11: beta etiketi sunucunun beta listesi VEYA SmcAvPro.bicimBilgi(id).beta (biçim üst verisi) ile konur (betaMi):
   burç ızgarası, ilk ne gördün, mum seç testi; worker eski beta listesini gönderse de etiket görünür.
   Satır içi stil/betik yok (CSP); metinler textContent. Node'da module.exports = { METIN, BICIM_SIRA, betaMi } (parite testi). */
(function (kok, fab) {
  const api = fab(kok);
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && kok.document) api.kur(kok);
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const BICIM_SIRA = ['ikili_sec', 'sohbet', 'burc_izgara', 'ilk_ne_gordun', 'test'];   // plan #49
  const METIN = {
    tr: {
      baslik: 'Viral Pro', rozet: 'Pro', beta: 'beta',
      aciklama: 'Yönetmen, sahne kodlayıcı ve eleştirmen birlikte çalışır: video turlar hâlinde çizilir, incelenir ve düzeltilir.',
      istem: 'Ne anlatalım?', istemYer: 'Örnek: Ofiste kahve mi çay mı? İki seçenekli, esprili bir video; son karede takip et çağrısı.',
      bicim: 'Biçim', sure: 'Süre', sn: 'sn',
      b_ikili_sec: 'İkili SEÇ', b_sohbet: 'Sohbet', b_burc_izgara: 'Burç ızgarası', b_ilk_ne_gordun: 'İlk ne gördün', b_test: 'Mum seç testi',
      notSure: 'Hazırlanması 4–8 dakika sürer.', notHakYok: 'AI Video hakkından düşmez.', notHak: 'Her Pro video {n} AI Video hakkı kullanır.',
      notGunluk: 'Günde en çok {n} Pro video.', notTur: 'En çok {n} inceleme turu.',
      basla: 'Pro videoyu başlat', istemKisa: 'En az 3 karakter yaz.', istemUzun: 'En çok 2000 karakter yazabilirsin.',
      bekleBaslik: 'Pro video hazırlanıyor', tur: 'Tur {n} / {m}', turHazirlik: 'Hazırlık', sahneSay: 'Sahne {i} / {n}',
      iptal: 'İptal et', iptalNot: 'İptal edildi. Yeni bir istemle yeniden başlayabilirsin.', kapatUyari: 'Sekmeyi kapatırsan iş kaldığı turdan sürer.',
      hataBaslik: 'Pro video tamamlanamadı', tekrar: 'Ücretsiz yeniden dene', geri: 'Forma dön',
      sonBaslik: 'Pro videon hazır', taslakBaslik: 'Pro videonun taslağı hazır', taslakNot: 'Bütçe tavanı doldu; eldeki en iyi sürüm gösteriliyor.',
      puan: 'Eleştirmen puanı {p} (eşik {e})', yedekNot: '{n} sahne yedek düzenle çizildi.',
      oynat: 'Oynat', durdur: 'Durdur', hazirla: 'Videoyu hazırla', hazirlaniyor: 'Video hazırlanıyor… %{p}', indir: 'İndir',
      disaYok: 'Bu tarayıcı videoyu dışa aktaramıyor. Chrome ya da Edge ile dene.', disaHata: 'Video hazırlanamadı. Tekrar dene.',
      yayinYok: 'Paylaşım bileşeni yüklenemedi; videoyu indirip elle paylaşabilirsin.', yeni: 'Yeni Pro video',
      onizlemeAd: 'Pro video önizlemesi', onizlemeHata: 'Önizleme açılamadı. Sayfayı yenileyip tekrar dene.',
    },
    en: {
      baslik: 'Viral Pro', rozet: 'Pro', beta: 'beta',
      aciklama: 'A director, a scene coder and a critic work together: the video is drawn, reviewed and fixed in rounds.',
      istem: 'What should the video say?', istemYer: 'Example: Coffee or tea at the office? A funny two-choice video ending with a follow call.',
      bicim: 'Format', sure: 'Length', sn: 's',
      b_ikili_sec: 'Pick one', b_sohbet: 'Chat', b_burc_izgara: 'Zodiac grid', b_ilk_ne_gordun: 'What did you see first', b_test: 'Candle pick quiz',
      notSure: 'It takes 4–8 minutes.', notHakYok: 'It does not use AI Video credits.', notHak: 'Each Pro video uses {n} AI Video credits.',
      notGunluk: 'Up to {n} Pro videos a day.', notTur: 'Up to {n} review rounds.',
      basla: 'Start Pro video', istemKisa: 'Write at least 3 characters.', istemUzun: 'You can write up to 2000 characters.',
      bekleBaslik: 'Preparing your Pro video', tur: 'Round {n} / {m}', turHazirlik: 'Preparation', sahneSay: 'Scene {i} / {n}',
      iptal: 'Cancel', iptalNot: 'Cancelled. You can start again with a new prompt.', kapatUyari: 'If you close the tab, the job resumes from its last round.',
      hataBaslik: 'The Pro video could not be completed', tekrar: 'Retry for free', geri: 'Back to the form',
      sonBaslik: 'Your Pro video is ready', taslakBaslik: 'Your Pro video draft is ready', taslakNot: 'The budget cap was reached; showing the best version so far.',
      puan: 'Critic score {p} (threshold {e})', yedekNot: 'Scenes drawn with the fallback layout: {n}.',
      oynat: 'Play', durdur: 'Stop', hazirla: 'Prepare video', hazirlaniyor: 'Preparing video… {p}%', indir: 'Download',
      disaYok: 'This browser cannot export the video. Try Chrome or Edge.', disaHata: 'The video could not be prepared. Please try again.',
      yayinYok: 'The sharing component did not load; download the video and share it manually.', yeni: 'New Pro video',
      onizlemeAd: 'Pro video preview', onizlemeHata: 'The preview could not open. Reload the page and try again.',
    },
  };
  /* biçim beta mı: sunucu listesi (B.beta) ya da istemci üst verisi (P.bicimBilgi(id).beta === true); bilinmeyen biçim beta değil */
  function betaMi(b, B, P) {
    if (B && Array.isArray(B.beta) && B.beta.indexOf(b) >= 0) return true;
    let u = null;
    try { u = P && typeof P.bicimBilgi === 'function' ? P.bicimBilgi(b) : null; } catch (e) { u = null; }
    return !!u && u.beta === true;
  }
  const ONIZ = { w: 360, h: 640 }, DISA = { w: 720, h: 1280, fps: 30, bit: 4e6 };
  const AVC = ['avc1.640028', 'avc1.4d0028', 'avc1.42e01f'];

  function kur(w) {
    const d = w.document;
    const B = w.SmcAvProBilgi, S = w.SmcAvProSurucu, P = w.SmcAvPro;
    const hedef = d.getElementById('aivideo-kok');
    if (!B || !S || !P || !hedef || !hedef.parentNode || d.getElementById('avp-kart')) return;
    const EN = (d.documentElement.getAttribute('lang') || '').slice(0, 2) === 'en';
    const M = METIN[EN ? 'en' : 'tr'];
    const f = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => (o && o[k] != null ? String(o[k]) : ''));
    function el(t, c, x) { const e = d.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
    function dugme(x, c, fn) { const b = el('button', 'btn ' + c, x); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; }
    let uid = 0;
    const kimlik = on => 'avp-' + on + '-' + (++uid);
    function meta(n) { const m = d.querySelector('meta[name="' + n + '"]'); return m ? m.getAttribute('content') || '' : ''; }
    function jeton() {
      const ds = [];
      try { ds.push(w.sessionStorage); } catch (e) { /* yok */ }
      try { ds.push(w.localStorage); } catch (e) { /* yok */ }
      for (const s of ds) {
        let v = null;
        try { v = s && s.getItem('smc-oturum'); } catch (e) { v = null; }
        if (!v) continue;
        let t = v;
        if (v.charAt(0) === '{') { try { t = JSON.parse(v).token; } catch (e) { t = null; } }
        if (typeof t === 'string' && /^[A-Za-z0-9_-]{43}$/.test(t)) return t;
      }
      return null;
    }
    let depo = null;
    try { depo = w.localStorage; } catch (e) { depo = null; }

    const kart = el('section', 'ck-kart av-kart avp-kart');
    kart.id = 'avp-kart';
    kart.setAttribute('aria-labelledby', 'avp-baslik');
    hedef.parentNode.insertBefore(kart, hedef);
    const ust = el('div', 'avp-ust'), bas = el('h2', 'av-baslik', M.baslik), roz = el('span', 'av-ozel-rozet avp-rozet', M.rozet);
    bas.id = 'avp-baslik'; bas.tabIndex = -1;
    ust.appendChild(bas); ust.appendChild(roz); kart.appendChild(ust);
    const govde = el('div', 'avp-govde');
    kart.appendChild(govde);
    const canli = el('p', 'sr');
    canli.setAttribute('role', 'status'); canli.setAttribute('aria-live', 'polite');
    kart.appendChild(canli);
    function duyur(x) { canli.textContent = ''; setTimeout(() => { canli.textContent = x; }, 30); }

    let G = null;   // görünür bölümün öğeleri
    let oniz = null;
    function temizle() { if (oniz) { oniz.kapat(); oniz = null; } govde.textContent = ''; G = {}; }

    const surucu = S.olustur({ api: meta('api-base'), jeton, depo, en: EN, olay: olayAl });
    let sonIstem = '', aktif = false, kosu = 0;
    /* her başlatma kendi numarasını alır: reddedilen söz yalnız hâlâ güncel koşuysa ve hata olayı ekranı kurmadıysa
       hata ekranını kurar (sessiz kayıp yok); iptal kosu'yu ilerletir, eski koşunun geç reddi ekranı ezmez */
    function calis(baslat, baslik) {
      const no = ++kosu;
      bekle(baslik);
      aktif = true;
      let p;
      try { p = baslat(); } catch (e) { p = Promise.reject(e); }
      Promise.resolve(p).catch(h => {
        if (no !== kosu || !aktif) return;
        aktif = false;
        hata(h && typeof h.metin === 'string' && h.kod ? h : { kod: 'genel', metin: S.hataMetni('genel', EN) });
      });
    }

    /* ---- giriş formu ---- */
    function form(not, hataMi) {
      temizle();
      govde.appendChild(el('p', 'av-yazi', M.aciklama));
      const fm = el('form', 'avp-form');
      fm.noValidate = true;
      const alan = el('div', 'alan-k avp-istem'), lb = el('label', null, M.istem), ta = el('textarea', 'st-girdi');
      ta.id = kimlik('istem'); lb.htmlFor = ta.id; ta.rows = 4; ta.maxLength = 2000; ta.placeholder = M.istemYer; ta.value = sonIstem;
      ta.setAttribute('autocomplete', 'off');
      const ah = el('p', 'alan-hata');
      ah.id = kimlik('hata'); ah.hidden = true;
      alan.appendChild(lb); alan.appendChild(ta); alan.appendChild(ah); fm.appendChild(alan);

      const bicimler = BICIM_SIRA.filter(b => Array.isArray(B.bicim) && B.bicim.indexOf(b) >= 0);
      const varsay = bicimler.indexOf('ikili_sec') >= 0 ? 'ikili_sec' : bicimler[0];
      const bs = el('fieldset', 'cipler avp-bicim'), bsira = el('div', 'cip-sira');
      bs.appendChild(el('legend', null, M.bicim)); bs.appendChild(bsira);
      const ad = 'avp-bicim-' + (++uid);
      bicimler.forEach(b => {
        const c = el('div', 'cip'), i = el('input'), l = el('label', null, M['b_' + b] || b);
        i.type = 'radio'; i.name = ad; i.value = b; i.id = kimlik('b'); l.htmlFor = i.id; i.checked = b === varsay;
        if (betaMi(b, B, P)) l.appendChild(el('span', 'avp-beta', M.beta));
        c.appendChild(i); c.appendChild(l); bsira.appendChild(c);
      });
      if (bicimler.length > 1) fm.appendChild(bs);

      const sureler = (Array.isArray(B.sure_sn) ? B.sure_sn : []).filter(n => Number.isInteger(n) && n > 0);
      const ss = el('fieldset', 'cipler avp-sure'), ssira = el('div', 'cip-sira'), sad = 'avp-sure-' + (++uid);
      ss.appendChild(el('legend', null, M.sure)); ss.appendChild(ssira);
      const svar = sureler.indexOf(30) >= 0 ? 30 : sureler[0];   // sunucu varsayılanı 30 sn
      sureler.forEach(n => {
        const c = el('div', 'cip'), i = el('input'), l = el('label', null, n + ' ' + M.sn);
        i.type = 'radio'; i.name = sad; i.value = String(n); i.id = kimlik('s'); l.htmlFor = i.id; i.checked = n === svar;
        c.appendChild(i); c.appendChild(l); ssira.appendChild(c);
      });
      if (sureler.length) fm.appendChild(ss);

      const notlar = [M.notSure, Number(B.hak) > 0 ? f(M.notHak, { n: B.hak }) : M.notHakYok];
      if (Number(B.gunluk) > 0) notlar.push(f(M.notGunluk, { n: B.gunluk }));
      if (Number(B.tur_max) > 0) notlar.push(f(M.notTur, { n: B.tur_max }));
      fm.appendChild(el('p', 'av-yazi avp-not', notlar.join(' · ')));
      if (not) { const n = el('p', 'not ' + (hataMi ? 'not-hata' : 'not-uyari'), not); n.setAttribute('role', 'alert'); fm.appendChild(n); }
      const ey = el('div', 'av-eylem'), bb = dugme(M.basla, 'btn-ana');
      bb.type = 'submit'; bb.setAttribute('data-birincil', '');
      ey.appendChild(bb); fm.appendChild(ey);
      fm.addEventListener('submit', e => {
        e.preventDefault();
        const ist = ta.value.trim();
        const h = ist.length < 3 ? M.istemKisa : ist.length > 2000 ? M.istemUzun : '';
        ah.textContent = h; ah.hidden = !h;
        if (h) { ta.setAttribute('aria-invalid', 'true'); ta.setAttribute('aria-describedby', ah.id); ta.focus(); return; }
        ta.removeAttribute('aria-invalid');
        sonIstem = ist;
        const bc = fm.querySelector('input[name="' + ad + '"]:checked'), sc = fm.querySelector('input[name="' + sad + '"]:checked');
        const g = { istem: ist, bicim: bc ? bc.value : 'oto', dil: EN ? 'en' : 'tr' };
        const sn = sc ? Number(sc.value) : 0;
        if (sn > 0) g.sure_sn = sn;
        calis(() => surucu.baslat(g));
      });
      govde.appendChild(fm);
    }

    /* ---- bekleme ---- */
    function bekle(baslik) {
      temizle();
      const b = el('div', 'avp-bekle');
      b.setAttribute('aria-busy', 'true');
      G.tur = el('p', 'avp-tur', M.turHazirlik);
      G.adim = el('p', 'av-baslik avp-adim', baslik || '');
      G.sahne = el('p', 'av-yazi avp-sahne'); G.sahne.hidden = true;
      G.ilerleme = el('progress', 'ck-ilerleme av-ilerleme');
      G.mesaj = el('p', 'av-yazi avp-mesaj');
      b.appendChild(G.tur); b.appendChild(G.adim); b.appendChild(G.sahne); b.appendChild(G.ilerleme); b.appendChild(G.mesaj);
      b.appendChild(el('p', 'av-yazi avp-not', M.notSure + ' ' + M.kapatUyari));
      const ey = el('div', 'av-eylem');
      ey.appendChild(dugme(M.iptal, 'btn-cizgi', () => {   // sürücü sonraki adımı beklemeden durur; ekran hemen forma döner
        aktif = false; kosu++; surucu.iptal(); bas.textContent = M.baslik; form(M.iptalNot, false); bas.focus();
      }));
      b.appendChild(ey);
      govde.appendChild(b);
      bas.textContent = M.bekleBaslik;
    }
    function turYaz(v) {
      if (!G || !G.tur) return;
      G.tur.textContent = v.tur_max > 0 && v.tur > 0 ? f(M.tur, { n: Math.min(v.tur, v.tur_max), m: v.tur_max }) : M.turHazirlik;
    }

    function olayAl(tip, v) {
      if (!aktif) return;   // iptal sonrası gelen geç olaylar ekranı değiştirmez
      if (tip === 'son' || tip === 'hata') aktif = false;
      if (tip === 'adim') {
        if (!G || !G.adim) bekle();
        turYaz(v);
        if (G.adim.textContent !== v.metin) { G.adim.textContent = v.metin; duyur(v.metin); }
        if (v.adim === 'sahne' && v.sahne_n > 0) {
          G.sahne.hidden = false;
          G.sahne.textContent = f(M.sahneSay, { i: Math.min(v.sahne_i + 1, v.sahne_n), n: v.sahne_n });
          G.ilerleme.max = v.sahne_n; G.ilerleme.value = v.sahne_i;
        } else if (v.adim !== 'temas') { G.sahne.hidden = true; G.ilerleme.removeAttribute('value'); }
      } else if (tip === 'ilerleme' && G && G.ilerleme) {
        G.ilerleme.max = 1; G.ilerleme.value = Math.max(0, Math.min(1, Number(v.oran) || 0));
      } else if (tip === 'mesaj' && G && G.mesaj) {
        G.mesaj.textContent = v.metin;
      } else if (tip === 'tur' && G && G.tur) {
        turYaz(v);
      } else if (tip === 'son') {
        son(v);
      } else if (tip === 'hata') {
        hata(v);
      }
    }

    /* ---- hata ---- */
    function hata(h) {
      bas.textContent = M.baslik;
      if (h.kod === 'iptal') { form(M.iptalNot, false); bas.focus(); return; }
      temizle();
      bas.textContent = M.hataBaslik;
      const n = el('p', 'not not-hata', h.metin);
      n.setAttribute('role', 'alert');
      govde.appendChild(n);
      const ey = el('div', 'av-eylem');
      if (h.is_id && Number(h.ek && h.ek.deneme_hak) > 0) {
        const t = dugme(M.tekrar, 'btn-ana', () => calis(() => surucu.tekrar(h.is_id)));
        t.setAttribute('data-birincil', '');
        ey.appendChild(t);
      }
      ey.appendChild(dugme(M.geri, 'btn-cizgi', () => { surucu.temizle(); bas.textContent = M.baslik; form(); }));
      govde.appendChild(ey);
      bas.focus();
    }

    /* ---- son: önizleme + dışa aktarım + paylaşım ---- */
    function son(r) {
      temizle();
      const taslak = r.durum === 'taslak';
      bas.textContent = taslak ? M.taslakBaslik : M.sonBaslik;
      if (taslak) govde.appendChild(el('p', 'not not-uyari', M.taslakNot));
      const bilgi = [];
      if (typeof r.puan === 'number' && typeof r.esik === 'number') bilgi.push(f(M.puan, { p: r.puan, e: r.esik }));
      if (r.tur_max > 0 && r.tur > 0) bilgi.push(f(M.tur, { n: Math.min(r.tur, r.tur_max), m: r.tur_max }));
      const yedek = (r.sahneler || []).filter(s => s.yedek).length;
      if (yedek) bilgi.push(f(M.yedekNot, { n: yedek }));
      if (bilgi.length) govde.appendChild(el('p', 'av-yazi', bilgi.join(' · ')));
      const ob = el('div', 'av-onizleme avp-onizleme'), cv = el('canvas', 'av-tuval avp-tuval');
      cv.width = ONIZ.w; cv.height = ONIZ.h;
      cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', M.onizlemeAd);
      ob.appendChild(cv); govde.appendChild(ob);
      const ey = el('div', 'av-eylem');
      const oy = dugme(M.oynat, 'btn-cizgi', () => { if (oniz) oniz.oynat(oy); });
      const hz = dugme(M.hazirla, 'btn-ana', () => disaAktar(r, hz, durumP, yayin));
      hz.setAttribute('data-birincil', '');
      ey.appendChild(oy); ey.appendChild(hz);
      ey.appendChild(dugme(M.yeni, 'btn-cizgi', () => { surucu.temizle(); sonIstem = ''; bas.textContent = M.baslik; form(); bas.focus(); }));
      govde.appendChild(ey);
      const durumP = el('p', 'av-yazi avp-disa');
      durumP.setAttribute('role', 'status');
      govde.appendChild(durumP);
      const yayin = el('div', 'avp-yayin');
      govde.appendChild(yayin);
      oniz = onizleme(r, cv, durumP);
      bas.focus();
      duyur(bas.textContent);
    }

    function zamanla(L) {
      let t = 0;
      const z = L.map(s => { const o = { s, bas: t }; t += Math.max(0.1, Number(s.sure) || 3); return o; });
      return { z, toplam: t };
    }
    function hostAc() {
      const HS = w.SmcAvSahne;
      if (!HS || typeof HS.olustur !== 'function') return null;
      return HS.olustur({ kaynak: P.KAYNAK, motor: () => null, sahneMax: P.PRO_SAHNE_MAX || 24 });
    }
    /* t anını tuvale çizer: sahnenin yerel zamanı host.kare'ye; yedek/gelmeyen kare zemin rengine boyanır */
    async function kareCiz(H, Z, ctx, w0, h0, t, zemin) {
      let i = Z.z.length - 1;
      while (i > 0 && Z.z[i].bas > t) i--;
      const s = Z.z[i].s;
      let bmp = null;
      try { bmp = await H.kare(s.id, Math.max(0, t - Z.z[i].bas), w0, h0); } catch (e) { bmp = null; }
      if (bmp) ctx.drawImage(bmp, 0, 0, w0, h0);
      else { ctx.fillStyle = zemin; ctx.fillRect(0, 0, w0, h0); }
    }
    function onizleme(r, cv, durumP) {
      const H = hostAc(), ctx = cv.getContext('2d'), Z = zamanla(r.sahneler || []);
      const zemin = (r.kabuk && r.kabuk.palet && r.kabuk.palet.bg) || '#16181d';
      let hazir = null, kapali = false, oynuyor = false;
      ctx.fillStyle = zemin; ctx.fillRect(0, 0, cv.width, cv.height);
      if (!H || !Z.z.length) { durumP.textContent = M.onizlemeHata; return { kapat() {}, oynat() {}, H: null, Z, hazir: Promise.resolve(false) }; }
      hazir = (async () => {
        await H.ac({ proje: r.kabuk });
        await H.yukle(Z.z.map(x => ({ id: x.s.id, sure: x.s.sure, veri: x.s.veri, kod: x.s.kod })));
        if (!kapali) await kareCiz(H, Z, ctx, cv.width, cv.height, Math.min(1, Z.toplam / 2), zemin);
        return true;
      })().catch(() => { if (!kapali) durumP.textContent = M.onizlemeHata; return false; });
      return {
        H, Z, hazir,
        async oynat(b) {
          if (oynuyor) { oynuyor = false; return; }
          if (!(await hazir)) return;
          oynuyor = true; b.textContent = M.durdur;
          const t0 = (w.performance || Date).now();
          while (oynuyor && !kapali) {
            const t = ((w.performance || Date).now() - t0) / 1000;
            if (t >= Z.toplam) break;
            await kareCiz(H, Z, ctx, cv.width, cv.height, t, zemin);
            await new Promise(res => (w.requestAnimationFrame || setTimeout)(res));
          }
          oynuyor = false;
          if (!kapali) b.textContent = M.oynat;
        },
        kapat() { kapali = true; oynuyor = false; try { H.kapat(); } catch (e) { /* yok */ } },
      };
    }

    async function disaAktar(r, b, durumP, yayin) {
      if (b.getAttribute('aria-disabled') === 'true' || !oniz || !oniz.H) return;
      b.setAttribute('aria-disabled', 'true');
      durumP.textContent = f(M.hazirlaniyor, { p: 0 });
      let sonuc = null;
      try {
        if (!(await oniz.hazir)) throw new Error('host');
        const il = p => { durumP.textContent = f(M.hazirlaniyor, { p: Math.round(p * 100) }); };
        const zemin = (r.kabuk && r.kabuk.palet && r.kabuk.palet.bg) || '#16181d';
        sonuc = await webcodecs(oniz, zemin, il).catch(() => null);
        if (!sonuc) sonuc = await kaydedici(oniz, zemin, il);
        if (!sonuc) { durumP.textContent = M.disaYok; return; }
      } catch (e) { durumP.textContent = M.disaHata; return; } finally { b.removeAttribute('aria-disabled'); }
      durumP.textContent = '';
      yayin.textContent = '';
      const url = URL.createObjectURL(sonuc.blob), a = el('a', 'btn btn-cizgi avp-indir', M.indir);
      a.href = url; a.download = 'viral-pro.' + sonuc.uzanti;
      const ey = el('div', 'av-eylem'); ey.appendChild(a); yayin.appendChild(ey);
      const Y = w.SmcYayin;
      if (!Y || typeof Y.ac !== 'function') { yayin.appendChild(el('p', 'not not-uyari', M.yayinYok)); return; }
      const ilk = (r.proje && typeof r.proje.baslik === 'string' && r.proje.baslik) || sonIstem.slice(0, 80);
      Y.ac({ blob: sonuc.blob, mime: 'video/' + sonuc.uzanti, sureSn: Math.round(oniz.Z.toplam), caption: ilk, baslik: ilk,
        kaynak: 'aivideo', aiEtiketi: true, aiUretim: true, kok: yayin });
    }
    async function webcodecs(O, zemin, il) {
      const VE = w.VideoEncoder, VF = w.VideoFrame, MX = w.AivideoMux;
      if (typeof VE !== 'function' || typeof VF !== 'function' || !MX || typeof MX.olustur !== 'function') return null;
      let codec = null;
      for (const c of AVC) {
        try {
          const s = await VE.isConfigSupported({ codec: c, width: DISA.w, height: DISA.h, bitrate: DISA.bit, framerate: DISA.fps, avc: { format: 'avc' } });
          if (s && s.supported) { codec = c; break; }
        } catch (e) { /* sonraki */ }
      }
      if (!codec) return null;
      const mux = MX.olustur({ video: { codec: 'avc', genislik: DISA.w, yukseklik: DISA.h, fps: DISA.fps }, ses: null });
      const kareUs = 1e6 / DISA.fps, toplam = Math.max(1, Math.round(O.Z.toplam * DISA.fps));
      let hata = null;
      const ve = new VE({
        output: (c, meta) => {
          try {
            const by = new Uint8Array(c.byteLength); c.copyTo(by);
            const avcC = meta && meta.decoderConfig && meta.decoderConfig.description;
            mux.videoEkle(by, c.timestamp, c.duration || kareUs, c.type === 'key', avcC || undefined);
          } catch (x) { hata = hata || x; }
        },
        error: x => { hata = hata || x; },
      });
      ve.configure({ codec, width: DISA.w, height: DISA.h, bitrate: DISA.bit, framerate: DISA.fps, avc: { format: 'avc' } });
      const cv = el('canvas'); cv.width = DISA.w; cv.height = DISA.h;
      const ctx = cv.getContext('2d', { alpha: false }) || cv.getContext('2d');
      try {
        for (let k = 0; k < toplam; k++) {
          if (hata) throw hata;
          await kareCiz(O.H, O.Z, ctx, DISA.w, DISA.h, k / DISA.fps, zemin);
          const vf = new VF(cv, { timestamp: Math.round(k * kareUs), duration: Math.round(kareUs) });
          try { ve.encode(vf, { keyFrame: k % (DISA.fps * 2) === 0 }); } finally { vf.close(); }
          while (ve.encodeQueueSize > 6) await new Promise(res => setTimeout(res, 4));
          if (k % 6 === 0) il(k / toplam);
        }
        await ve.flush();
        if (hata) throw hata;
      } finally { try { ve.close(); } catch (e) { /* kapalı */ } }
      return { blob: new Blob([mux.bitir()], { type: 'video/mp4' }), uzanti: 'mp4' };
    }
    async function kaydedici(O, zemin, il) {
      const MR = w.MediaRecorder;
      const cv = el('canvas'); cv.width = DISA.w; cv.height = DISA.h;
      if (typeof MR !== 'function' || typeof cv.captureStream !== 'function') return null;
      const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(m => !MR.isTypeSupported || MR.isTypeSupported(m));
      if (!mime) return null;
      const ctx = cv.getContext('2d'), st = cv.captureStream(0), iz = st.getVideoTracks()[0], par = [];
      const kay = new MR(st, { mimeType: mime, videoBitsPerSecond: DISA.bit });
      const bitti = new Promise((res, rej) => { kay.onstop = res; kay.onerror = rej; });
      kay.ondataavailable = e => { if (e.data && e.data.size) par.push(e.data); };
      kay.start(1000);
      const toplam = Math.max(1, Math.round(O.Z.toplam * DISA.fps)), t0 = (w.performance || Date).now();
      for (let k = 0; k < toplam; k++) {
        await kareCiz(O.H, O.Z, ctx, DISA.w, DISA.h, k / DISA.fps, zemin);
        if (iz && typeof iz.requestFrame === 'function') iz.requestFrame();
        const bek = t0 + ((k + 1) * 1000) / DISA.fps - (w.performance || Date).now();   // kayıt gerçek zamanlı
        if (bek > 0) await new Promise(res => setTimeout(res, bek));
        if (k % 6 === 0) il(k / toplam);
      }
      kay.stop();
      await bitti;
      return { blob: new Blob(par, { type: 'video/webm' }), uzanti: 'webm' };
    }

    /* açılış: yarım kalmış iş varsa (sekme kapandı/yenilendi) D1'deki son turundan sürer (#44 A) */
    if (surucu.bekleyen()) calis(() => surucu.devam(), S.ADIM[EN ? 'en' : 'tr'].devam);
    else form();
    w.SmcAvProArayuz = { surucu };
  }

  return Object.freeze({ METIN, BICIM_SIRA, betaMi, kur });
});
