/* aivideo-projeler.js — AI Video projelerinin hafif listesi (yalnız okuma).
   /hesap/gecmis gibi sayfalar AI Video motorunu (aivideo.js) yüklemeden bu cihazdaki
   taslakları listeler. Kaynak: IndexedDB 'smc-aivideo-taslak' (aivideo.js ile AYNI ad, sürüm 1,
   'taslak' deposu, keyPath 'id'). Kayıtlar güvenilmez: id deseni, sahip eşleşmesi, uzunluk ve
   sayı sınırları burada uygulanır; çıktı yalnız textContent ile yazılmalıdır.
   window.SmcAvProjeler: { ozet(kayit,sahip), etiket(ozet|kayit,EN), sirala(liste,sahip), liste(), enSon(), al(id), silinebilir(), sil(id), geriYaz(ham) }
   AX18 (A 12.1): Geçmiş'te silme + Geri al. Sözleşme AI Video proje listesiyle aynı (aivideo.js): SmcAvTaslakYaz.sil ham kaydı
   (logo Blob dahil) aynı işlemde okuyup siler, sonra bosalt bekleyen (cihaz doluyken kaydedilemeyen) projeyi boşalan yere yazar;
   geriYaz daha yeni sürümü ezmez (false), yer dolduysa 'dolu' → ham kayıt bekle() ile bellekte kalır. Yalnız bu cihaz (IndexedDB),
   sunucuya istek yok. aivideo-taslak-yaz.js bu dosyadan önce yüklenir; yoksa silinebilir() false, Sil düğmesi çizilmez. */
(function(kok,kur){var api=kur(kok);if(typeof module==='object'&&module&&module.exports)module.exports=api;else if(kok&&!kok.SmcAvProjeler)kok.SmcAvProjeler=api})(typeof globalThis!=='undefined'?globalThis:this,function(kok){
'use strict';
var DB_AD='smc-aivideo-taslak',DB_SURUM=1,DEPO='taslak',SAKLA=10,BASLIK_MAX=60,SAHNE_MAX=16;
var ID_RE=/^[A-Za-z0-9_-]{8,64}$/,HEX=/^#[0-9a-f]{6}$/;
var ORANLAR=['9:16','4:5','1:1','16:9'];
/* düzenleyiciyle aynı varsayılanlar (aivideo.js kayitOku): geçersiz oran → 9:16, izinli olmayan süre → 30 sn */
var SURELER=[15,30,45,60];
/* aivideo-palet.js PALETLER'in özet kopyası: zemin, vurgu, metin (motor yüklenmeden şerit rengi) */
var PALET={'smc-amber':['#15120e','#ffb71b','#fbf6ee'],gece:['#0b1020','#8aa6ff','#eef2ff'],kagit:['#f6f1e7','#b4360b','#1d1b17'],
  okyanus:['#062a33','#2ee6c9','#e8fbff'],orman:['#0f1f17','#9be15d','#f0f7ee'],mono:['#0d0d0d','#d9d9d9','#f5f5f5']};

function metin(s,max){if(typeof s!=='string')return '';
  var t=s.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim();
  if(t.length>max)t=t.slice(0,max-1).replace(/\s+$/,'')+'…';return t}
function renkler(f){
  if(f.palet==='marka'&&Array.isArray(f.renkler)){var r=[];
    for(var i=0;i<f.renkler.length&&r.length<3;i++){var h=typeof f.renkler[i]==='string'?f.renkler[i].toLocaleLowerCase('en'):'';if(HEX.test(h))r.push(h)}
    if(r.length)return r}
  var p=typeof f.palet==='string'&&Object.prototype.hasOwnProperty.call(PALET,f.palet)?PALET[f.palet]:PALET['smc-amber'];return p.slice()}
/* güvenilmez kayıt → özet ya da null (sahip eşleşmezse null) */
function ozet(x,sahip){
  if(!x||typeof x!=='object'||typeof x.id!=='string'||!ID_RE.test(x.id))return null;
  if(String(x.sahip||'')!==String(sahip||''))return null;
  var f=x.film&&typeof x.film==='object'&&!Array.isArray(x.film)?x.film:null;if(!f)return null;
  var baslik=metin(f.baslik,BASLIK_MAX)||metin(x.ad,BASLIK_MAX)||'AI video';
  var sahne=Array.isArray(f.sahneler)?Math.min(f.sahneler.length,SAHNE_MAX):0;
  var sure=SURELER.indexOf(x.sure)>=0?x.sure:30;
  var tarih=typeof x.tarih==='number'&&isFinite(x.tarih)&&x.tarih>0&&x.tarih<8.64e15?Math.floor(x.tarih):0;
  var o={id:x.id,baslik:baslik,sahne:sahne,oran:ORANLAR.indexOf(x.oran)>=0?x.oran:'9:16',sure:sure,tarih:tarih,renkler:renkler(f),dil:f.dil==='en'?'en':'tr'};
  /* F11b: türev (çocuk) proje — kayıttaki tv {tur, ebeveyn_id, ebeveyn_ad}; yalnız geçerliyse eklenir (düz projenin özeti değişmez) */
  var t=turev(x.tv);if(t){o.tur=t.tur;o.ebeveyn_id=t.ebeveyn_id;o.ebeveyn_ad=t.ebeveyn_ad}
  return o}
function turev(v){if(!v||typeof v!=='object'||(v.tur!=='gelistir'&&v.tur!=='benzer')||typeof v.ebeveyn_id!=='string'||!ID_RE.test(v.ebeveyn_id))return null;
  return {tur:v.tur,ebeveyn_id:v.ebeveyn_id,ebeveyn_ad:metin(v.ebeveyn_ad,BASLIK_MAX)}}
/* çocuk proje etiketi: "Geliştirilmiş · <ebeveyn adı>" / "Benzeri · <ebeveyn adı>"; düz projede ''. x = özet ya da ham kayıt (tv alanı) */
function etiket(x,EN){var t=x&&typeof x==='object'?turev(x.tv&&typeof x.tv==='object'?x.tv:x):null;if(!t)return '';
  var on=t.tur==='gelistir'?(EN?'Improved':'Geliştirilmiş'):(EN?'Similar':'Benzeri');return t.ebeveyn_ad?on+' · '+t.ebeveyn_ad:on}
/* ham liste → geçerli, sahibe ait, yeniden eskiye, en çok n (varsayılan 10) */
function sirala(a,sahip,n){if(!Array.isArray(a))return [];var l=[],g={};
  for(var i=0;i<a.length&&i<500;i++){var o=ozet(a[i],sahip);if(o&&!g[o.id]){g[o.id]=1;l.push(o)}}
  l.sort(function(p,q){return q.tarih-p.tarih});return l.slice(0,n>0?n:SAKLA)}

function sahipOku(){try{return kok.localStorage.getItem('smc-yerel-sahip')||''}catch(_){return ''}}
var DB=null;
function dbAc(){if(DB)return DB;DB=new Promise(function(ok,red){var idb=kok&&kok.indexedDB;if(!idb)return red(0);var r;
  try{r=idb.open(DB_AD,DB_SURUM)}catch(_){return red(0)}
  r.onupgradeneeded=function(){try{r.result.createObjectStore(DEPO,{keyPath:'id'})}catch(_){}};
  r.onsuccess=function(){var db=r.result;db.onversionchange=function(){try{db.close()}catch(_){}DB=null};ok(db)};
  r.onerror=function(){red(0)};r.onblocked=function(){red(0)}});
  DB.then(null,function(){DB=null});return DB}
function hamListe(){return dbAc().then(function(db){return new Promise(function(ok,red){var tx,rq;
  try{tx=db.transaction(DEPO,'readonly');rq=tx.objectStore(DEPO).getAll()}catch(_){return red(0)}
  rq.onsuccess=function(){ok(Array.isArray(rq.result)?rq.result:[])};rq.onerror=function(){red(0)}})})}
function liste(){return hamListe().then(function(a){return sirala(a,sahipOku())},function(){return []})}
function enSon(){return liste().then(function(l){return l[0]||null})}
function al(id){if(typeof id!=='string'||!ID_RE.test(id))return Promise.resolve(null);
  return hamListe().then(function(a){var l=sirala(a,sahipOku(),500);for(var i=0;i<l.length;i++)if(l[i].id===id)return l[i];return null},function(){return null})}
function destek(){return !!(kok&&kok.indexedDB)}
function tyAl(){var T=kok&&kok.SmcAvTaslakYaz;return T&&typeof T.sil==='function'&&typeof T.geriYaz==='function'&&typeof T.bosalt==='function'&&typeof T.bekle==='function'?T:null}
/* görünür proje süzgeci (10 sınırını yalnız listede görünen kayıtlar doldurur; sahip karşılaştırması TY.karar'da) */
function gecerli(x){return !!(x&&typeof x==='object'&&ozet(x,x.sahip))}
function silinebilir(){return !!(tyAl()&&destek())}
/* yalnız bu hesabın listede görünen projesi silinir; {ham, yazilan} (yazilan = boşalan yere yazılan bekleyen proje sayısı).
   Kayıt bu hesabın listesinde yoksa (başka sekmede silinmiş) hiçbir şeye dokunulmaz, {ham:null, yazilan:0} döner: çağıran listeyi yeniler (inceleme #3);
   depo okunamazsa reddedilir (al() gibi null'a düşmez, "silindi" sanılmaz) */
function sil(id){var T=tyAl(),ben=sahipOku();if(!T||typeof id!=='string'||!ID_RE.test(id))return Promise.reject(0);
  return hamListe().then(function(a){if(!sirala(a,ben,500).some(function(o){return o.id===id}))return {ham:null,yazilan:0};return dbAc().then(function(db){return T.sil(db,id).then(function(ham){
    return T.bosalt(db,gecerli,ben).then(function(n){return {ham:ham,yazilan:n}},function(){return {ham:ham,yazilan:0}})})})})}
/* true = geri yazıldı, false = daha yeni sürüm korundu, 'dolu' = cihazda 10/10 proje: bellekte bekler, bir proje silinince yazılır */
function geriYaz(ham){var T=tyAl();if(!T||!gecerli(ham))return Promise.reject(0);
  return dbAc().then(function(db){return T.geriYaz(db,ham,gecerli)}).then(function(y){if(y==='dolu')T.bekle(ham);return y})}

return {DB_AD:DB_AD,DB_SURUM:DB_SURUM,DEPO:DEPO,SAKLA:SAKLA,ID_RE:ID_RE,ozet:ozet,etiket:etiket,sirala:sirala,liste:liste,enSon:enSon,al:al,destek:destek,silinebilir:silinebilir,sil:sil,geriYaz:geriYaz};
});
