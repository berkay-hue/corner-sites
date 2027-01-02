/* aivideo-taslak-db.js?v=f3 — SmcAvTaslakDb: AI Video taslak katmanı (AX2 Y1). aivideo.js'ten taşındı; kod ve davranış aynı.
   aivideo-taslak-yaz.js'ten SONRA, aivideo.js'ten ÖNCE yüklenir. Taslak deposunu (IndexedDB) yalnız bu dosya açar (dbAc/islem);
   aivideo.js'te sil + Geri al (silGit) depoya bu dosyanın dbAc/islem'i üstünden yazar, kendi bağlantısını açmaz.
   - Depo: ad 'smc-aivideo-taslak', sürüm 1 (yükseltilmez), nesne deposu 'taslak' (keyPath id). Ad değişirse studyo-kabuk.js
     yerelTemizle ve Geçmiş (aivideo-projeler.js) da güncellenmeli.
   - dbAc: tek bağlantı sözü; başka sekme sürüm yükseltirse kapanır, açılamazsa bir sonraki çağrı yeniden dener.
     islem(mod, fn): tek işlem; fn'in döndürdüğü isteğin sonucu işlem bitince döner. sahip(): 'smc-yerel-sahip' (hesap etiketi).
   - kur(c) → kayitOku, sonTaslaklar, taslakKaydet, doluMu, doluRed, kayitZamanla, kayitIptal, kayitZ, kayitBosalt.
     c = {S, OZ, VRM, AK, SV, TY, EN, ORANLAR, logoAyarAl, duyur, taslaklar, P}; P() o an açık projeyi döndürür.
     kayitOku: IndexedDB kaydı güvenilmez; sahibi farklı ya da şeması bozuk kayıt null, alanlar izinli değerlere indirilir.
     taslakKaydet: 10/10 sınırı ve bekleyen kayıt SmcAvTaslakYaz'da (TY); geç gelen sonuç yalnız kaydı başlatan proje
     hâlâ açıksa (ac()===p) o projenin satırına yazılır.
     Otomatik kayıt: düzenlemeden 800 ms sonra (kayitZamanla); ekran değişince, sekme gizlenince ya da sayfadan çıkınca
     bekleyen kayıt hemen yazılır (kayitBosalt); düzenleyici kapanınca bekleyen zamanlayıcı düşer (kayitIptal).
   DOM yok, ağ isteği yok. */
(function (kok, fab) {
  var m = fab(kok);
  if (typeof module === 'object' && module.exports) module.exports = m; else kok.SmcAvTaslakDb = m;
})(typeof window !== 'undefined' ? window : this, function (w) {
'use strict';
var DB=null,DB_AD='smc-aivideo-taslak',DB_SURUM=1,KAYIT_MS=800;
function dbAc(){if(DB)return DB;DB=new Promise(function(ok,red){if(!w.indexedDB)return red(0);var r;try{r=w.indexedDB.open(DB_AD,DB_SURUM)}catch(_){return red(0)}
  r.onupgradeneeded=function(){try{r.result.createObjectStore('taslak',{keyPath:'id'})}catch(_){}};r.onsuccess=function(){var db=r.result;db.onversionchange=function(){try{db.close()}catch(_){}DB=null};ok(db)};r.onerror=function(){red(0)};r.onblocked=function(){red(0)}});
  DB.then(null,function(){DB=null});return DB}
function islem(mod,fn){return dbAc().then(function(db){return new Promise(function(ok,red){var tx,sonuc;try{tx=db.transaction('taslak',mod)}catch(_){return red(0)}
  var rq=fn(tx.objectStore('taslak'));if(rq)rq.onsuccess=function(){sonuc=rq.result};tx.oncomplete=function(){ok(sonuc)};tx.onerror=tx.onabort=function(){red(0)}})})}
function sahip(){try{return w.localStorage.getItem('smc-yerel-sahip')||''}catch(_){return ''}}
function hamListe(){return islem('readonly',function(st){return st.getAll()}).then(function(a){return Array.isArray(a)?a:[]})}
function kur(c){
var S=c.S,OZ=c.OZ,VRM=c.VRM,AK=c.AK,SV=c.SV,TY=c.TY||null,EN=!!c.EN,ORANLAR=c.ORANLAR,logoAyarAl=c.logoAyarAl,ac=c.P,zKayit=0;
function T(tr,en){return EN?en:tr}
/* güvenilmez kayıt → temiz taslak ya da null */
function kayitOku(x){
  if(!x||typeof x!=='object'||typeof x.id!=='string'||!/^[A-Za-z0-9_-]{8,64}$/.test(x.id))return null;
  if(String(x.sahip||'')!==sahip())return null;
  var f=x.film&&typeof x.film==='object'?x.film:null;if(!f)return null;
  var dil=f.dil==='en'?'en':'tr',r=S.aivideoTemizle(f,OZ.yaraticiFilm(f)?{dil:dil,tarz:f.tarz,kaynakli:true,yaratici:true}:{dil:dil,kaynakli:true});if(!r.ok)return null;
  /* F11d: yaratıcı kayıtta sunucu ile aynı yol (akış/doruk/tarz bpm sınırı yok; tarz kayıttaki). aivideoTemizle akış/zamanlama/doruk düzeltmesi de yapar; kayıtlı taslakta kullanıcının bölüm/geçiş/efekt/vuruş seçimi korunsun:
     sahneler yalnız sahne bazında temizlenir (düzenleyicideki sahneDene ile aynı) */
  var ham=Array.isArray(f.sahneler)?f.sahneler.slice(0,S.AV.SAHNE_HAM):[],ss=[];
  for(var i=0;i<ham.length&&ss.length<S.AV.SAHNE;i++){var sh=S.sahneTemizle(ham[i],{tr:dil==='tr',kaynakli:true});if(sh)ss.push(sh)}
  if(ss.length===r.film.sahneler.length)r.film.sahneler=ss;if(VRM)VRM.filmIsle(r.film,f);if(typeof x.kabuk==='number'&&typeof OZ.kabuk==='number'&&x.kabuk>OZ.kabuk&&x.kabuk!==7)r.film.sahneler.forEach(function(sh){if(sh&&sh.ozel&&sh.ozel.kod)delete sh.ozel.kod}); /* F12-3: daha yeni kabukla yazılmış özel kod bu istemcide çizilemez → kod düşer, sunucudan yeniden istenir */if(x.kabuk===7)r.film.kabuk=7;/* video3 F6: k7 projesi k7'de açılır (ayar kapansa da) */
  return {id:x.id,film:r.film,oran:ORANLAR.indexOf(x.oran)>=0?x.oran:'9:16',sure:S.SURE.indexOf(x.sure)>=0?x.sure:30,
    logo:typeof Blob!=='undefined'&&x.logo instanceof Blob?x.logo:null,logoAyar:logoAyarAl(x.logoAyar),tarih:typeof x.tarih==='number'&&isFinite(x.tarih)?x.tarih:0,
    ses:SV?SV.durumTemizle(x.ses):null,parca:w.SmcAvSes&&typeof x.parca==='string'&&w.SmcAvSes.parcaGecerli(x.parca)?x.parca:'oto',kilit:AK.kilitAl(x.kilit),tv:AK.tvAl(x.tv)}}
function taslakKaydet(){var P=ac();if(!P||!w.indexedDB)return;var p=P;
  var kayit={id:P.id,ad:S.metin(P.film.baslik,60),film:JSON.parse(JSON.stringify(P.film)),oran:P.oran,sure:P.sure,logo:P.logo||null,logoAyar:logoAyarAl(P.logoAyar),tarih:Date.now(),sahip:sahip(),kabuk:S.filmKabuk?S.filmKabuk(P.film):OZ.kabuk,
    ses:P.sesDurum?P.sesDurum():null,parca:P.parca||'oto',kilit:P.vr?P.vr.kilit():null,tv:AK.tvAl(P.tv)};
  /* E3': kendi taslağı 10/10 iken yeni id yazılmaz, hiçbir taslak kendiliğinden silinmez; kaydedilemeyen kayıt bellekte bekler (taslak silinince yazılır), uyarı + "Bir taslak sil" */(TY?dbAc().then(function(db){return TY.kaydet(db,kayit,kayitOku,sahip())}):islem('readwrite',function(st){return st.put(kayit)})).then(function(r){var dolu=!!(r&&r.dolu);if(dolu){TY.bekle(kayit);if(!p.doluDuyur)c.duyur(TY.metin('kaydedilmedi',EN));p.doluDuyur=1}else{p.doluDuyur=0;if(TY)TY.birak(kayit.id)}
    if(ac()===p&&p.kayitDurum){if(TY)TY.durumYaz(p.kayitDurum,dolu,EN,c.taslaklar,T('Taslak bu cihaza kaydedildi.','Draft saved on this device.'),p.doluKutu);else p.kayitDurum.textContent=T('Taslak bu cihaza kaydedildi.','Draft saved on this device.')}},function(){if(ac()===p&&p.kayitDurum)p.kayitDurum.textContent=T('Taslak kaydedilemedi.','Could not save the draft.')})}
function sonTaslaklar(){return hamListe().then(function(ham){return ham.map(kayitOku).filter(Boolean).sort(function(p,q){return q.tarih-p.tarih})})}
function doluMu(){return TY&&w.indexedDB?dbAc().then(function(db){return TY.say(db,sahip(),kayitOku)}).then(function(r){return !!(r&&r.dolu)},function(){return false}):Promise.resolve(false)}function doluRed(){return doluMu().then(function(x){if(x)return Promise.reject({kod:'taslak_dolu'})})}
function kayitZ(){zKayit=0;taslakKaydet()}function kayitZamanla(){clearTimeout(zKayit);zKayit=setTimeout(kayitZ,KAYIT_MS)}function kayitIptal(){if(zKayit){clearTimeout(zKayit);zKayit=0}}
function kayitBosalt(){if(zKayit){clearTimeout(zKayit);zKayit=0;if(ac())taslakKaydet()}}
return {kayitOku:kayitOku,sonTaslaklar:sonTaslaklar,taslakKaydet:taslakKaydet,doluMu:doluMu,doluRed:doluRed,kayitZamanla:kayitZamanla,kayitIptal:kayitIptal,kayitZ:kayitZ,kayitBosalt:kayitBosalt}}
return {DB_AD:DB_AD,DB_SURUM:DB_SURUM,DEPO:'taslak',KAYIT_MS:KAYIT_MS,dbAc:dbAc,islem:islem,sahip:sahip,hamListe:hamListe,kur:kur};
});
