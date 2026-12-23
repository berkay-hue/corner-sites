/* aivideo-taslak-yaz.js?v=f4 — E3' AI Video taslak güvenliği (UX-PLAN §4.3, §2.1). aivideo.js'ten ÖNCE yüklenir.
   AX16 (A 11.3): kullanıcıya görünen metinde nesnenin adı "proje" ("10/10 AI Video projesi", "Bir proje sil", "Proje silindi."); kod adları (taslak) aynı.
   - kaydet: tek readwrite işlemde (sekmeler arası yarış yok) başka sahibin kayıtlarını siler (hesap değişimi temizliği korunur);
     kendi taslak sayısı SAKLA'ya (10) ulaştıysa YENİ id yazılmaz → {ok:false,dolu:true}. Aynı id üzerine yazma her zaman serbest.
     Hiçbir kendi taslağı kendiliğinden silinmez (eski "en yeni 10 kalsın" kırpması kalktı).
     Karşılaştırılan sahip (ben) çağırandan gelir (güncel sahip()); kaydın sahibi ben değilse (bellekte bekleyen eski hesap kaydı)
     hiçbir şey silinmez ve yazılmaz → {ok:false,sahip:true}.
   - sil: ham kaydı (logo Blob dahil) aynı işlemde okuyup siler ve döndürür; geriYaz ham kaydı aynı işlemde aynen geri koyar.
     Aynı id'nin daha yeni sürümü yazılmışsa (başka sekme) ezmez → false. Bu arada boşalan yer dolduysa (bekleyen kayıt yazıldı
     ya da başka sekmede yeni taslak) 11. taslak YAZILMAZ → 'dolu': çağıran ham kaydı bekle() ile bellekte tutar, kayıp yok.
   - bekle/bekleyenler/birak/bosalt: cihaz doluyken kaydedilemeyen üretim sonucu bellekte tutulur, taslak silinince yazılır;
     bekleyen varken sayfadan çıkışta tarayıcı uyarısı (beforeunload). bosalt sahibi güncel sahip olmayan bekleyeni yazmaz, bırakır.
   - uyari/durumYaz/geriBildirim: 10/10 uyarısı + "Bir proje sil" düğmesi; düzenleyicide kısa durum satırı + ayrı uyarı kutusu;
     "Geri al" bildirimi kitin eylemli toast varsayılanında (kendiliğinden kapanmaz, WCAG 2.2.1; kit Esc zinciri kapatır, odakGeri).
   DOM yalnız createElement/textContent; ağ isteği yok. */
(function (kok, fab) {
  var m = fab(kok);
  if (typeof module === 'object' && module.exports) module.exports = m; else kok.SmcAvTaslakYaz = m;
})(typeof window !== 'undefined' ? window : this, function (w) {
  'use strict';
  var SAKLA = 10, DEPO = 'taslak';
  var M = {
    tr: { dolu: 'Bu cihazda 10/10 AI Video projesi var. Yeni proje için birini sil.',
      kaydedilmedi: 'Bu cihazda 10/10 AI Video projesi var; bu proje henüz kaydedilmedi. Bir projeyi silince otomatik kaydedilir.',
      kisa: 'Kaydedilmedi: cihazda 10/10 proje var.',
      silGit: 'Bir proje sil', silindi: 'Proje silindi.', geriAl: 'Geri al',
      geriDolu: 'Proje geri alındı ama cihazda 10/10 proje var; henüz kaydedilmedi. Bir projeyi silince otomatik kaydedilir.' },
    en: { dolu: 'This device holds 10/10 AI Video projects. Delete one to start a new project.',
      kaydedilmedi: 'This device holds 10/10 AI Video projects; this one is not saved yet. It is saved automatically once you delete a project.',
      kisa: 'Not saved: 10/10 projects on this device.',
      silGit: 'Delete a project', silindi: 'Project deleted.', geriAl: 'Undo',
      geriDolu: 'Project restored, but this device holds 10/10 projects; it is not saved yet. It is saved automatically once you delete a project.' }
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

  /* ben = güncel sahip (verilmezse kaydın sahibi); kayıt başka sahibinse hiçbir şeye dokunulmaz */
  function kaydet(db, kayit, gecerli, ben) {
    var b = ben != null ? String(ben) : String(kayit.sahip || '');
    if (String(kayit.sahip || '') !== b) return Promise.resolve({ ok: false, sahip: true });
    return islem(db, 'readwrite', function (st, son) {
      var rq = st.getAll();
      rq.onsuccess = function () {
        var k = karar(rq.result, kayit.id, b, gecerli);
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

  /* aynı işlemde bakar: daha yeni sürüm varsa ezmez (false); id yoksa ve kendi taslak sayısı SAKLA'ya ulaştıysa yazmaz ('dolu');
     aksi halde yazar (true). gecerli = görünür taslak süzgeci (kaydet ile aynı); sınır kaydın kendi sahibine göre sayılır */
  function geriYaz(db, kayit, gecerli) {
    return islem(db, 'readwrite', function (st, son) {
      var rq = st.getAll();
      rq.onsuccess = function () {
        var l = Array.isArray(rq.result) ? rq.result : [], v = null, t = function (x) { return x && typeof x.tarih === 'number' && isFinite(x.tarih) ? x.tarih : 0; };
        l.forEach(function (x) { if (x && x.id === kayit.id) v = x; });
        if (v && t(v) >= t(kayit)) { son(false); return; }
        if (!v && karar(l, kayit.id, String(kayit.sahip || ''), gecerli).dolu) { son('dolu'); return; }
        st.put(kayit); son(true);
      };
    });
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
  /* boşalan yere bekleyenleri yaz; kaç tanesi yazıldı. ben = güncel sahip: başka sahibin (hesap değişmiş) bekleyeni yazılmaz, bırakılır */
  function bosalt(db, gecerli, ben) {
    var l = bekleyenler(), n = 0, i = 0;
    function sonraki() {
      if (i >= l.length) return Promise.resolve(n);
      var k = l[i++];
      if (ben != null && String(k.sahip || '') !== String(ben)) { if (B[k.id] === k) birak(k.id); return sonraki(); }
      return kaydet(db, k, gecerli, ben).then(function (r) { if (r && r.ok) { n++; if (B[k.id] === k) birak(k.id); } return sonraki(); }, function () { return sonraki(); });
    }
    return sonraki();
  }

  function el(d, etiket, sinif, yazi) { var e = d.createElement(etiket); if (sinif) e.className = sinif; if (yazi) e.textContent = yazi; return e; }
  /* 10/10 uyarısı: metin + Projeler listesine götüren düğme */
  function uyari(d, en, git, ad, id) {
    /* UX adım 1 (O1): kit uyarı kutusu (ck-uyari--uyari: sınır, arıza değil) + tek eylem "Bir proje sil" (ck-uyari__eylem) */
    var k = el(d, 'div', 'ck-uyari ck-uyari--uyari av-taslak-dolu');
    if (id) k.id = id;
    var g = el(d, 'div', 'ck-uyari__govde');
    g.appendChild(el(d, 'p', 'ck-uyari__metin av-taslak-dolu-yazi', metin(ad || 'dolu', en)));
    var ey = el(d, 'div', 'ck-uyari__eylem');
    var b = el(d, 'button', 'btn btn-cizgi btn-kucuk', metin('silGit', en));
    b.type = 'button';
    b.addEventListener('click', function () { if (typeof git === 'function') git(); });
    ey.appendChild(b);
    g.appendChild(ey);
    k.appendChild(g);
    return k;
  }
  /* düzenleyici: hedef = yapışkan çubuktaki tek satırlık durum (role=status; yalnız kısa düz metin), kutu = çubuk dışındaki
     uyarı kutusu (metin + "Bir proje sil"; bir kez kurulur, kayıt başarılı olunca gizlenir) */
  function durumYaz(hedef, dolu, en, git, tamam, kutu) {
    if (hedef) hedef.textContent = dolu ? metin('kisa', en) : (tamam || '');
    if (!kutu) return;
    if (dolu && !kutu.firstChild) kutu.appendChild(uyari(kutu.ownerDocument, en, git, 'kaydedilmedi'));
    kutu.hidden = !dolu;
  }
  /* "Geri al" bildirimi: sure verilmez → kitin eylemli toast'u kendiliğinden kapanmaz (WCAG 2.2.1), kit Esc zinciri kapatır; ck yoksa null.
     Kit canlı bölgeye metin + ". " + eylem yazar: metnin son noktası atılır (yoksa "Proje silindi.. Geri al" okunur) */
  function geriBildirim(o) {
    var CK = w && w.ck;
    if (!CK || typeof CK.toast !== 'function') return null;
    var m = (metin('silindi', o.en) + (o.ek ? ' ' + o.ek : '')).replace(/[.\s]+$/, '');
    return CK.toast({ metin: m, tur: 'basari', eylem: metin('geriAl', o.en), eylemFn: o.geriFn, odakGeri: o.odakGeri }) || null;
  }

  return { SAKLA: SAKLA, M: M, metin: metin, karar: karar, kaydet: kaydet, say: say, sil: sil, geriYaz: geriYaz,
    bekle: bekle, birak: birak, bekleyenler: bekleyenler, bosalt: bosalt, uyari: uyari, durumYaz: durumYaz, geriBildirim: geriBildirim };
});
