/* aivideo-taslak-yaz.js?v=f1 — E3' AI Video taslak güvenliği (UX-PLAN §4.3, §2.1). aivideo.js'ten ÖNCE yüklenir.
   - kaydet: tek readwrite işlemde (sekmeler arası yarış yok) başka sahibin kayıtlarını siler (hesap değişimi temizliği korunur);
     kendi taslak sayısı SAKLA'ya (10) ulaştıysa YENİ id yazılmaz → {ok:false,dolu:true}. Aynı id üzerine yazma her zaman serbest.
     Hiçbir kendi taslağı kendiliğinden silinmez (eski "en yeni 10 kalsın" kırpması kalktı).
   - sil: ham kaydı (logo Blob dahil) aynı işlemde okuyup siler ve döndürür; geriYaz ham kaydı aynen geri koyar (sınır uygulanmaz:
     geri alma hiçbir şeyi kaybettirmez).
   - bekle/bekleyenler/birak/bosalt: cihaz doluyken kaydedilemeyen üretim sonucu bellekte tutulur, taslak silinince yazılır;
     bekleyen varken sayfadan çıkışta tarayıcı uyarısı (beforeunload).
   - uyari/durumYaz/geriBildirim: 10/10 uyarısı + "Bir taslak sil" düğmesi; 8 sn "Geri al" bildirimi (Kütüphane K1 kalıbı:
     ck.toast, role=status canlı bölge, odakGeri; Escape bildirimi kapatıp odağı geri verir).
   DOM yalnız createElement/textContent; ağ isteği yok. */
(function (kok, fab) {
  var m = fab(kok);
  if (typeof module === 'object' && module.exports) module.exports = m; else kok.SmcAvTaslakYaz = m;
})(typeof window !== 'undefined' ? window : this, function (w) {
  'use strict';
  var SAKLA = 10, GERI_SURE = 8000, DEPO = 'taslak';
  var M = {
    tr: { dolu: 'Bu cihazda 10/10 AI taslağı var. Yeni taslak için birini sil.',
      kaydedilmedi: 'Bu cihazda 10/10 AI taslağı var; bu proje henüz kaydedilmedi. Bir taslak silince otomatik kaydedilir.',
      silGit: 'Bir taslak sil', silindi: 'Taslak silindi.', geriAl: 'Geri al' },
    en: { dolu: 'This device holds 10/10 AI drafts. Delete one to start a new draft.',
      kaydedilmedi: 'This device holds 10/10 AI drafts; this project is not saved yet. It is saved automatically once you delete a draft.',
      silGit: 'Delete a draft', silindi: 'Draft deleted.', geriAl: 'Undo' }
  };
  function metin(ad, en) { var x = M[en ? 'en' : 'tr']; return Object.prototype.hasOwnProperty.call(x, ad) ? x[ad] : ''; }

  /* saf karar: ham = getAll sonucu, id = yazılacak kayıt, ben = sahip, gecerli = görünür taslak süzgeci (görünmeyen bozuk kayıt sınırı doldurmaz) */
  function karar(ham, id, ben, gecerli) {
    var temizle = [], sayi = 0, var_ = false;
    (Array.isArray(ham) ? ham : []).forEach(function (x) {
      if (!x || typeof x !== 'object' || typeof x.id !== 'string') return;
      if (String(x.sahip || '') !== ben) { temizle.push(x.id); return; }
      if (x.id === id) { var_ = true; return; }
      var g = true;
      if (typeof gecerli === 'function') { try { g = !!gecerli(x); } catch (_) { g = false; } }
      if (g) sayi++;
    });
    return { temizle: temizle, sayi: sayi, var_: var_, dolu: !var_ && sayi >= SAKLA };
  }

  function islem(db, mod, fn) {
    return new Promise(function (ok, red) {
      var tx, sonuc;
      try { tx = db.transaction(DEPO, mod); } catch (_) { red(0); return; }
      try { fn(tx.objectStore(DEPO), function (v) { sonuc = v; }); } catch (_) { try { tx.abort(); } catch (__) {} red(0); return; }
      tx.oncomplete = function () { ok(sonuc); };
      tx.onerror = tx.onabort = function () { red(0); };
    });
  }

  function kaydet(db, kayit, gecerli) {
    return islem(db, 'readwrite', function (st, son) {
      var rq = st.getAll();
      rq.onsuccess = function () {
        var k = karar(rq.result, kayit.id, String(kayit.sahip || ''), gecerli);
        k.temizle.forEach(function (id) { st.delete(id); });
        if (!k.dolu) st.put(kayit);
        son(k.dolu ? { ok: false, dolu: true, sayi: k.sayi } : { ok: true, sayi: k.sayi + 1 });
      };
    });
  }

  function say(db, ben, gecerli) {
    return islem(db, 'readonly', function (st, son) {
      var rq = st.getAll();
      rq.onsuccess = function () { var k = karar(rq.result, '', String(ben || ''), gecerli); son({ sayi: k.sayi, dolu: k.sayi >= SAKLA }); };
    });
  }

  function sil(db, id) {
    return islem(db, 'readwrite', function (st, son) {
      var rq = st.get(id);
      rq.onsuccess = function () { var ham = rq.result || null; son(ham); if (ham) st.delete(id); };
    });
  }

  function geriYaz(db, kayit) {
    return islem(db, 'readwrite', function (st, son) { st.put(kayit); son(true); });
  }

  /* bellekteki kaydedilemeyen kayıtlar (id → ham kayıt; en yenisi kalır) */
  var B = {}, korumaVar = false;
  function koru(e) { e.preventDefault(); e.returnValue = ''; return ''; }
  function korumaAyarla() {
    var gerek = Object.keys(B).length > 0;
    if (!w || typeof w.addEventListener !== 'function' || gerek === korumaVar) return;
    korumaVar = gerek;
    if (gerek) w.addEventListener('beforeunload', koru); else w.removeEventListener('beforeunload', koru);
  }
  function bekle(kayit) { if (kayit && typeof kayit.id === 'string') { B[kayit.id] = kayit; korumaAyarla(); } }
  function birak(id) { if (Object.prototype.hasOwnProperty.call(B, id)) { delete B[id]; korumaAyarla(); } }
  function bekleyenler() { return Object.keys(B).map(function (k) { return B[k]; }); }
  /* boşalan yere bekleyenleri yaz; kaç tanesi yazıldı */
  function bosalt(db, gecerli) {
    var l = bekleyenler(), n = 0, i = 0;
    function sonraki() {
      if (i >= l.length) return Promise.resolve(n);
      var k = l[i++];
      return kaydet(db, k, gecerli).then(function (r) { if (r && r.ok) { n++; if (B[k.id] === k) birak(k.id); } return sonraki(); }, function () { return sonraki(); });
    }
    return sonraki();
  }

  function el(d, etiket, sinif, yazi) { var e = d.createElement(etiket); if (sinif) e.className = sinif; if (yazi) e.textContent = yazi; return e; }
  /* 10/10 uyarısı: metin + taslak listesine götüren düğme */
  function uyari(d, en, git, ad) {
    var k = el(d, 'div', 'not av-taslak-dolu');
    k.appendChild(el(d, 'p', 'av-taslak-dolu-yazi', metin(ad || 'dolu', en)));
    var b = el(d, 'button', 'btn btn-cizgi btn-kucuk', metin('silGit', en));
    b.type = 'button';
    b.addEventListener('click', function () { if (typeof git === 'function') git(); });
    k.appendChild(b);
    return k;
  }
  /* düzenleyicideki kayıt durumu satırı: kaydedildi metni ya da kaydedilmedi uyarısı */
  function durumYaz(hedef, dolu, en, git, tamam) {
    if (!hedef) return;
    hedef.textContent = '';
    if (dolu) hedef.appendChild(uyari(hedef.ownerDocument, en, git, 'kaydedilmedi')); else hedef.textContent = tamam || '';
  }
  /* 8 sn "Geri al" bildirimi; ck yoksa null (çağıran düz duyuru yapar) */
  function geriBildirim(o) {
    var CK = w && w.ck;
    if (!CK || typeof CK.toast !== 'function') return null;
    var api = CK.toast({ metin: metin('silindi', o.en) + (o.ek ? ' ' + o.ek : ''), tur: 'basari', eylem: metin('geriAl', o.en), eylemFn: o.geriFn, sure: GERI_SURE, odakGeri: o.odakGeri });
    if (api && api.el && typeof api.kapat === 'function') {
      api.el.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); api.kapat(true); } });
    }
    return api || null;
  }

  return { SAKLA: SAKLA, GERI_SURE: GERI_SURE, M: M, metin: metin, karar: karar, kaydet: kaydet, say: say, sil: sil, geriYaz: geriYaz,
    bekle: bekle, birak: birak, bekleyenler: bekleyenler, bosalt: bosalt, uyari: uyari, durumYaz: durumYaz, geriBildirim: geriBildirim };
});
