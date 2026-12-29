/* editor-kayit.js?v=f3 — SMC Editör UX adım 10 (YOL E10, I37–I40): güvenli kayıt (window.smcEditorKayit). Sunucu DEĞİŞMEZ: mevcut
   PUT /app/editor/:id (iyimser kilit: gövdedeki surum satırınkinden farklıysa 409 {error:'surum', surum}) ve POST /app/editor
   (yeni proje; kullanıcı başı 50 sınırı 429 limit) kullanılır. editor.js yalnız bağlantı satırlarıyla çağırır (kur / degisti / elle /
   terkHazirla / yokEt); asıl PUT editor.js kaydet(b, {kip, bitti}) içinde kalır (AI kaydetOncesi, doğrulama, kayitGovde aynı).
   1) Otomatik kayıt (otoKur, saf durum makinesi, Node testli): son değişiklikten OTO_MS (3 sn) sonra; yalnız kirli + çevrimiçi + başka
      kayıt / klip yüklemesi / dışa aktarma / terk penceresi yokken (engel varsa KONTROL_MS aralıkla yeniden bakar; yarım varlık
      kaydedilmez). Değişiklik imzası (json + ad) aynıysa zamanlayıcı yeniden kurulmaz (başarısız kayıttan sonra döngü yok).
      Başarısızlıkta bir kez sessiz yeniden deneme, sonra görünür hata (editor.js durumKur: kit ck-uyari--hata satırı, "Kod: …" yalnız
      ck-durum__kod, tek eylem "Yeniden dene"). Yerel doğrulama hatası (ör. boş ad) aynı satırda nedeniyle bir kez görünür (eylemsiz);
      Kaydet birincile döner. Oturum/yetki (401/403) yeniden denenmez: kabuk genelHata. Çevrimdışıyken bekler, 'online' olayında sürer.
      inceleme (f2): takılıyken (hata / yerel / çevrimdışı) Kaydet birincil kalır, durum alanı "Kaydediliyor…" demez, hata satırı yalnız
      metni değişince yeniden yazılır; 404 (proje başka yerde silindi) 409 gibi kilitler ve Kopya olarak kaydet sunar; kopya kaydedildiyse
      düğme "Kopyayı aç" olur (ikinci POST yok); proje kapanınca süren "Kaydet ve çık"ın meşgul hâli kalkar.
      Otomatik kayıt sağlıklıyken Kaydet ikincil kalır (her düzenlemede amber yanıp sönmez); hata / çevrimdışı / yerel hata / oturumda
      birincile döner. Kayıt durumu alanı (U.kayitDurum) otomatik turda sessizdir (aria-live=off): ekran okuyucuya yalnız ilk otomatik
      kayıtta bir kez söylenir; elle kayıtta (Kaydet, ⌘S, Yeniden dene) alan yeniden polite olur.
   2) ⌘S / Ctrl+S: belge düzeyi keydown (editor.js E:1600 deseni); tarayıcının "sayfayı kaydet"i engellenir, metin alanında da çalışır,
      açık pencere içinde yalnız engellenir (iş yapmaz).
   3) #dlg-ed-terk "Kaydet ve çık" (editor.html; mevcut iki düğmenin SAĞINDA, sıra Berkay kararı): kayıt başarılıysa çıkış, değilse pencere
      açık kalır ve hata pencerede yazılır. Yalnız "Projelere dön" onayında ve çakışma yokken görünür (ÖRNEK'te gizli).
   4) 409: "Bu proje başka yerde değişti" (çakışma bandı durumKur ile) + "Kopya olarak kaydet" (POST /app/editor, ad "X (kopya)", kotaya
      sayılır; başarıda kopya açılır) + "Sayfayı yenile" (editor.js'in Yeniden yükle akışı: kaydedilmemiş değişiklik onayı). Kilitte
      Kaydet aria-disabled + aria-describedby (bandın metni), otomatik kayıt durur; pasif Kaydet'e tıklama nedeni duyurur.
   beforeunload davranışı editor.js kirliKur'da, değişmedi. Metinler M (tr/en aynı anahtarlar). innerHTML ve satır içi stil yok. */
(function(kok){
'use strict';
var OTO_MS=3000,KONTROL_MS=1000,CEVRIMICI_MS=500;
var M={tr:{
  cakisma_b:'Bu proje başka yerde değişti',
  cakisma_m:'Daha yeni bir hâli başka bir sekmede ya da cihazda kaydedildi. Üzerine yazmamak için Kaydet kapalı. Değişikliklerini kopya olarak sakla ya da sayfayı yenileyip son hâli aç; yenilersen buradaki değişiklikler kaybolur.',
  kopya:'Kopya olarak kaydet',
  kopya_suruyor:'Kopya kaydediliyor…',
  kopya_ek:' (kopya)',
  kopya_ok:'Kopya kaydedildi: {ad}. Artık kopyada çalışıyorsun.',
  kopya_hata:'Kopya kaydedilemedi. {m}',
  yenile:'Sayfayı yenile',
  kilit_duyuru:'Kaydet kapalı, çünkü bu proje başka yerde değişti. Değişikliklerini kopya olarak kaydedebilirsin.',
  hata_b:'Değişikliklerin kaydedilemedi',
  guvence:'Değişikliklerin bu sekmede duruyor; sekmeyi kapatma.',
  yeniden_dene:'Yeniden dene',
  kaydediliyor:'Kaydediliyor…',
  oto_duyuru:'Kaydedildi. Bundan sonra değişikliklerin otomatik kaydedilir.',
  terk_hata_b:'Kaydedilemedi, editörde kaldın',
  terk_cakisma:'Bu proje başka yerde değişti. Vazgeç’e basıp değişikliklerini kopya olarak kaydedebilirsin.',
  silindi_b:'Bu proje artık yok',
  silindi_m:'Başka bir sekmede ya da cihazda silinmiş olabilir. Değişikliklerin bu sekmede duruyor; kaybetmemek için kopya olarak kaydet.',
  kilit_yok_duyuru:'Kaydet kapalı, çünkü bu proje artık yok. Değişikliklerini kopya olarak kaydedebilirsin.',
  terk_yok:'Bu proje artık yok. Vazgeç’e basıp değişikliklerini kopya olarak kaydedebilirsin.',
  kopya_ac:'Kopyayı aç',
  kopya_limit:'Kopya kaydedilemedi: en çok {max} proje olabilir. Başka bir sekmede projelerinden birini silip yeniden dene.'
},en:{
  cakisma_b:'This project changed somewhere else',
  cakisma_m:'A newer version was saved in another tab or on another device. Save is turned off so nothing gets overwritten. Keep your changes as a copy, or reload the page to open the latest version; reloading discards the changes here.',
  kopya:'Save as a copy',
  kopya_suruyor:'Saving copy…',
  kopya_ek:' (copy)',
  kopya_ok:'Copy saved: {ad}. You’re now working in the copy.',
  kopya_hata:'Couldn’t save the copy. {m}',
  yenile:'Reload page',
  kilit_duyuru:'Save is turned off because this project changed somewhere else. You can save your changes as a copy.',
  hata_b:'Your changes weren’t saved',
  guvence:'Your changes are still in this tab; keep it open.',
  yeniden_dene:'Try again',
  kaydediliyor:'Saving…',
  oto_duyuru:'Saved. From now on your changes are saved automatically.',
  terk_hata_b:'Couldn’t save, so you’re still in the editor',
  terk_cakisma:'This project changed somewhere else. Choose Cancel, then save your changes as a copy.',
  silindi_b:'This project no longer exists',
  silindi_m:'It may have been deleted in another tab or on another device. Your changes are still in this tab; save them as a copy to keep them.',
  kilit_yok_duyuru:'Save is turned off because this project no longer exists. You can save your changes as a copy.',
  terk_yok:'This project no longer exists. Choose Cancel, then save your changes as a copy.',
  kopya_ac:'Open the copy',
  kopya_limit:'Couldn’t save the copy: you can have up to {max} projects. Delete one of your projects in another tab, then try again.'
}};
function metin(dil,k,p){
  var s=M[dil==='en'?'en':'tr'],r=Object.prototype.hasOwnProperty.call(s,k)?s[k]:k;
  if(p)r=r.replace(/\{(\w+)\}/g,function(m,a){return p[a]!=null?String(p[a]):m});
  return r;
}
/* ⌘S / Ctrl+S (Shift/Alt yok: ⌘⇧S "farklı kaydet" gibi başka kısayollara dokunulmaz). inceleme: önce ev.key (Latin harf veren
   düzenlerde — Türkçe F, Dvorak — S harfinin olduğu tuş; fiziksel KeyS'teki başka harf kayıt sayılmaz); key Latin harf değilse
   (Kiril, Yunan vb.) fiziksel konum (code KeyS). */
function kaydetTusu(ev){
  if(!ev||!(ev.metaKey||ev.ctrlKey)||ev.altKey||ev.shiftKey)return false;
  var k=ev.key;
  if(typeof k==='string'&&/^[A-Za-z]$/.test(k))return k==='s'||k==='S';
  return ev.code==='KeyS';
}
/* Kopya adı: "X (kopya)"; en çok max karakter (sunucu ad sınırı, Array.from = kod noktası). Ad sığmazsa kök kısaltılır, ek hep kalır. */
function kopyaAd(ad,dil,max){
  var ek=metin(dil,'kopya_ek'),kokAd=String(ad==null?'':ad).trim(),m=typeof max==='number'&&max>0?max:80;
  var oda=m-Array.from(ek).length,h=Array.from(kokAd);
  if(h.length>oda)kokAd=h.slice(0,Math.max(0,oda)).join('').trim();
  return (kokAd+ek).trim();
}
/* Otomatik kayıt durum makinesi (DOM'suz). o: {oto (false: yalnız elle — ÖRNEK), zaman {set(f,ms), clear(z)}, gecikme, kontrol,
   kirliMi(), imza(), engel() → '' | neden, cevrimici(), kaydet(kip, b, bitti(r, j)), yenile(), sessizlik(), kilitle(tip),
   hataGoster(r, j), hataKaldir(), genelHata(j), ilkOto()}.
   kip: 'oto' (zamanlayıcı) | 'elle' (Kaydet, ⌘S) | 'dene' (hata satırındaki Yeniden dene) | 'dlg' (Kaydet ve çık).
   Durumlar: temiz · zaman (zamanlayıcı kurulu: ilk bekleme ya da sessiz yeniden deneme) · bekle (engel; kontrol aralığıyla yeniden bakar)
   · ucus (otomatik PUT sürüyor) · cevrimdisi · yerel (yerel doğrulama) · hata · durdu (oturum/yetki) · kilit (409 ya da 404; kalıcı).
   inceleme: takili ('yerel' | 'hata') bir sonraki başarılı kayda kadar kalır. Takılıyken her düzenleme yine bir otomatik deneme kurar
   (ad düzelince kayıt kendiliğinden olur) ama durum alanı "Kaydediliyor…" demez, Kaydet birincil kalır (amber ↔ ikincil gidip gelmez),
   sessiz ikinci deneme yapılmaz ve hata satırı yalnız metni değişince yeniden yazılır. Çevrimdışıyken de aynı (bekliyorMu false).
   404 (proje başka yerde silindi) 409 gibi kilitler: Yeniden dene hiç başarılı olamaz, tek yol Kopya olarak kaydet (kilitTip 'yok').
   Aynı anda tek PUT: istek sürerken gelen elle/dene/dlg isteği sıraya girer (son gelen kalır; yerine geçilenin sonra'sı 'mesgul' alır).
   yokEt (proje kapandı): süren ve sıradaki isteklerin sonra'sı {durum:'eski'} ile bir kez çağrılır (meşgul düğme açık kalmaz). */
function otoKur(o){
  var Z=o.zaman,GEC=typeof o.gecikme==='number'?o.gecikme:OTO_MS,KON=typeof o.kontrol==='number'?o.kontrol:KONTROL_MS,oto=o.oto!==false;
  var s={durum:'temiz',z:0,imza:null,deneme:0,ucus:null,sira:null,kilit:false,kilitTip:'',takili:'',bitti:false,ilkOk:false};
  function f(ad){return typeof o[ad]==='function'?o[ad]:function(){}}
  var yenile=f('yenile');
  function iptal(){if(s.z){Z.clear(s.z);s.z=0}}
  function zamanla(ms){iptal();s.durum='zaman';s.z=Z.set(calis,ms)}
  function kirli(){return !!o.kirliMi()}
  function cevrimici(){return o.cevrimici()!==false}
  function degisti(){
    if(s.bitti||s.kilit)return;
    if(!kirli()){
      s.imza=null;
      if(!s.ucus){iptal();s.durum='temiz';if(s.takili){s.takili='';f('hataKaldir')()}}   // geri alındı: kaydedilecek bir şey yok
      return;
    }
    var i=o.imza();if(i===s.imza)return;
    s.imza=i;s.deneme=0;
    if(!oto||s.durum==='durdu')return;   // oturum/yetki düştüyse yalnız elle (kabuk genelHata bir kez)
    f('sessizlik')();
    if(s.ucus){if(s.ucus.kip==='oto')s.durum='ucus';return}   // istek bitince yeniden bakılır
    zamanla(GEC);
  }
  function calis(){
    s.z=0;if(s.bitti||s.kilit)return;
    if(!kirli()){s.durum='temiz';yenile();return}
    if(!cevrimici()){s.durum='cevrimdisi';yenile();return}
    if(s.ucus||o.engel()){s.durum='bekle';s.z=Z.set(calis,KON);yenile();return}
    baslat('oto',null,null);
  }
  function baslat(kip,b,sonra){
    s.ucus={kip:kip,sonra:sonra};if(kip==='oto')s.durum='ucus';
    o.kaydet(kip,b,function(r,j){bitti(r,j)});
  }
  function siradaki(){
    if(!s.sira||s.kilit)return false;
    var q=s.sira;s.sira=null;iptal();baslat(q.kip,q.b,q.sonra);return true;
  }
  function bitti(r,j){
    var u=s.ucus;s.ucus=null;if(s.bitti)return;
    r=r&&typeof r==='object'?r:{durum:'genel'};
    var kip=u?u.kip:'oto';
    if(u&&typeof u.sonra==='function')u.sonra(r,j);
    var silindi=r.durum==='hata'&&!!j&&j._s===404;
    if(r.durum==='cakisma'||silindi){
      s.kilit=true;s.kilitTip=silindi?'yok':'cakisma';s.takili='';iptal();s.durum='kilit';
      var q=s.sira;s.sira=null;if(q&&typeof q.sonra==='function')q.sonra({durum:'kilit'});
      f('kilitle')(s.kilitTip);yenile();return;
    }
    if(r.durum==='ok'){
      s.deneme=0;s.takili='';f('hataKaldir')();
      if(kip==='oto'&&!s.ilkOk){s.ilkOk=true;f('ilkOto')()}
      if(siradaki())return;
      if(kirli()&&oto)zamanla(GEC);else s.durum='temiz';
      yenile();return;
    }
    if(siradaki())return;
    if(r.durum==='eski'||r.durum==='ornek'){s.durum='temiz';yenile();return}
    if(r.durum==='mesgul'){if(oto&&kirli())zamanla(KON);yenile();return}
    if(r.durum==='yerel'){
      s.durum='yerel';s.takili='yerel';
      if(kip==='oto'||kip==='dene')f('hataGoster')(r,j);   // neden bir kez görünür (elle: kaydet bildirdi ve ad kutusuna odakladı)
      yenile();return;
    }
    if(r.durum==='genel'&&j&&j._s){s.durum='durdu';if(kip!=='elle')f('genelHata')(j);yenile();return}   // oturum/yetki: denemek yararsız
    if(kip==='oto'&&s.deneme<1&&s.takili!=='hata'){s.deneme++;zamanla(GEC);yenile();return}   // sessiz tek yeniden deneme
    s.durum='hata';s.takili='hata';
    if(kip==='oto'||kip==='dene')f('hataGoster')(r,j);   // elle: kaydet bildirdi; dlg: pencere gösterir
    yenile();
  }
  function iste(kip,b,sonra){
    if(s.bitti)return false;
    if(s.kilit){if(typeof sonra==='function')sonra({durum:'kilit'});return false}
    if(s.ucus){
      if(kip==='elle'&&s.ucus.kip==='elle')return false;   // çift tıklama / basılı ⌘S ikinci PUT açmaz
      var e=s.sira;s.sira={kip:kip,b:b,sonra:sonra};
      if(e&&typeof e.sonra==='function')e.sonra({durum:'mesgul'});
      return true;
    }
    iptal();baslat(kip,b,sonra);return true;
  }
  return {
    degisti:degisti,iste:iste,
    cevrimici:function(){if(s.bitti||s.kilit||!oto||s.ucus)return;if((s.durum==='cevrimdisi'||s.takili==='hata')&&kirli())zamanla(CEVRIMICI_MS)},
    /* kayıt durum alanı: otomatik kayıt yakında ya da sürüyor ("Kaydediliyor…"); takılıyken ya da çevrimdışıyken hayır */
    bekliyorMu:function(){return oto&&!s.kilit&&!s.takili&&cevrimici()&&(s.durum==='zaman'||s.durum==='ucus')},
    /* Kaydet'in birincil olması gerekir mi: otomatik kayıt yoksa ya da takıldıysa (kilitte asla) */
    elleGerek:function(){return !s.kilit&&(!oto||!!s.takili||!cevrimici()||s.durum==='durdu'||s.durum==='cevrimdisi')},
    kilitliMi:function(){return s.kilit},
    kilitTip:function(){return s.kilitTip},
    durum:function(){return s.durum},
    yokEt:function(){
      if(s.bitti)return;
      s.bitti=true;iptal();
      var u=s.ucus,q=s.sira;s.ucus=null;s.sira=null;
      [u,q].forEach(function(x){if(x&&typeof x.sonra==='function')x.sonra({durum:'eski'})});
    }
  };
}
/* Kopyadan sonra açılan proje "Kaydedildi · SS:DD" ile açılır (modül düzeyi: kur her projede yeniden çağrılır) */
var KOPYA={bekleyen:null};

/* DOM bağlama (proje başına bir kez; proje kapanınca yokEt). o: {belge, kok, dil, oto, projeId, kaydetB, kayitDurum, cakisma, yenidenB,
   terkDlg, terkKaydet, adMax, kirliMi, imza, engel, kaydet(kip, b, bitti), yenile, kopyaVeri() → {ad, json}, ac(id), cik(), kaydedildi(),
   istek, bosMu, genelHata, surenKur(b, m) → bitir, durumYaz(kap, tur, m, kod, eylem, ek), hataMetin(j), hataKod(j), eylemsiz(m)} */
function kur(o){
  var d=o.belge,g=o.kok,dil=o.dil==='en'?'en':'tr',oto=o.oto!==false;
  function T(k,p){return metin(dil,k,p)}
  var kd=o.kayitDurum,kb=o.kaydetB,cak=o.cakisma,yenB=o.yenidenB,terkDlg=o.terkDlg,terkB=o.terkKaydet;
  var hataEl=null,hataAnahtar='',terkHata=null,kopyaHata=null,kopyaId=null,yok=false,dinle=[];
  function on(h,olay,fn,yak){if(!h||typeof h.addEventListener!=='function')return;h.addEventListener(olay,fn,yak);dinle.push([h,olay,fn,yak])}
  function duyur(m){if(m&&g&&typeof g.ckDuyur==='function')g.ckDuyur(m)}
  function canli(v){if(kd)kd.setAttribute('aria-live',v)}
  function kaldir(x){if(x&&x.parentNode)x.parentNode.removeChild(x)}
  function icinde(x){var a=d.activeElement;return !!(x&&a&&x.contains(a))}
  function hataMetni(r,j){
    var m=r&&r.metin?r.metin:o.hataMetin(j||{});
    return r&&r.durum==='yerel'?m:o.eylemsiz(m)+' '+T('guvence');
  }
  function hataKod(r,j){return r&&r.durum==='yerel'?null:o.hataKod(j||{})}
  var A=otoKur({oto:oto,
    zaman:{set:function(fn,ms){return g.setTimeout(fn,ms)},clear:function(z){g.clearTimeout(z)}},
    kirliMi:o.kirliMi,imza:o.imza,
    engel:function(){return terkDlg&&terkDlg.open?'terk':(o.engel()||'')},
    cevrimici:function(){var n=g.navigator;return !n||n.onLine!==false},
    kaydet:o.kaydet,yenile:o.yenile,
    sessizlik:function(){canli('off')},
    kilitle:kilitle,hataGoster:hataGoster,hataKaldir:hataKaldir,genelHata:o.genelHata,
    ilkOto:function(){duyur(T('oto_duyuru'))}});
  if(oto)canli('off');

  function elle(b){
    if(yok)return;
    if(A.kilitliMi()){kilitSoyle();return}
    canli('polite');
    A.iste('elle',b||kb,null);
  }
  /* ---- otomatik kayıt hatası: çakışma bandının hemen üstünde tek satır (role=alert), "Yeniden dene" ----
     inceleme: metin + kod aynıysa satır yeniden yazılmaz (role=alert her düzenlemede yeniden duyurulmaz). Yerel doğrulama hatasında
     (ör. boş ad) neden yazılır, eylem yok (Yeniden dene işe yaramaz; ad düzelince otomatik kayıt kendiliğinden olur). */
  function hataGoster(r,j){
    if(yok)return;
    var yerelP=!!r&&r.durum==='yerel',m=hataMetni(r,j),kod=hataKod(r,j),an=(yerelP?'y':'h')+'|'+m+'|'+(kod||'');
    if(hataEl&&hataEl.parentNode&&an===hataAnahtar)return;
    var odak=icinde(hataEl);hataAnahtar=an;
    hataEl=o.durumYaz(hataEl,'hata',m,kod,yerelP?null:{yazi:T('yeniden_dene'),fn:dene},{baslik:T('hata_b'),satir:true});
    hataEl.className+=' ed-ky-uyari ed-ky-hata';hataEl.id='ed-ky-hata';
    if(!hataEl.parentNode&&cak&&cak.parentNode)cak.parentNode.insertBefore(hataEl,cak);
    if(odak){var bb=hataEl.querySelector('button');if(bb)bb.focus()}
  }
  function hataKaldir(){
    hataAnahtar='';
    if(!hataEl)return;
    var odak=icinde(hataEl);kaldir(hataEl);hataEl=null;
    if(odak&&kb)kb.focus();   // Yeniden dene başarılı: odak düşmez, Kaydet'e geçer
  }
  function dene(ev){
    var b=ev&&ev.currentTarget;if(yok||(b&&o.bosMu(b)))return;
    if(A.kilitliMi()){kilitSoyle();return}
    canli('polite');
    var bitir=b?o.surenKur(b,T('kaydediliyor')):function(){};
    if(!A.iste('dene',kb,function(){bitir()}))bitir();
  }
  /* ---- 409 çakışma: bant (durumKur satır) + Kopya olarak kaydet (birincil) + Sayfayı yenile; Kaydet kilitli ----
     inceleme: tip 'yok' (404, proje başka yerde silindi): aynı bant "Bu proje artık yok" + yalnız Kopya olarak kaydet (yeniden açılacak
     proje yok); bandı burada görünür yaparız (editor.js yalnız 409'da açar). */
  function kilitle(tip){
    if(yok)return;
    var silindi=tip==='yok';
    hataKaldir();
    if(cak){
      o.durumYaz(cak,'hata',T(silindi?'silindi_m':'cakisma_m'),null,{yazi:T('kopya'),fn:kopya},{baslik:T(silindi?'silindi_b':'cakisma_b'),satir:true});
      cak.className+=' ed-ky-uyari ed-ky-cakisma';
      var mt=cak.querySelector('.ck-uyari__metin');if(mt)mt.id='ed-ky-neden';
      var ey=cak.querySelector('.ck-uyari__eylem'),kopB=ey&&ey.querySelector('button');
      if(kopB){kopB.className='btn btn-ana btn-kucuk';kopB.id='ed-ky-kopya';kopB.setAttribute('data-birincil','')}
      if(yenB&&ey&&!silindi){yenB.textContent=T('yenile');yenB.className='btn btn-cizgi btn-kucuk';ey.appendChild(yenB)}
      cak.hidden=false;
    }
    if(kb){kb.setAttribute('aria-disabled','true');kb.setAttribute('aria-describedby','ed-ky-neden')}
    if(terkB)terkB.hidden=true;
    if(g&&typeof g.smcBirincil==='function')g.smcBirincil();
  }
  function kilitSoyle(){
    duyur(T(A.kilitTip()==='yok'?'kilit_yok_duyuru':'kilit_duyuru'));
    var k=d.getElementById('ed-ky-kopya');if(k&&typeof k.focus==='function')k.focus();
  }
  /* pasif Kaydet'e tıklama sessiz kalmaz: kit aria-disabled tıklamasını document yakalamada keser, pencere yakalamada açıklanır */
  on(g,'click',function(ev){
    var t=ev.target&&ev.target.closest?ev.target.closest('#ed-kaydet'):null;
    if(!t||t!==kb||!A.kilitliMi())return;
    ev.preventDefault();ev.stopPropagation();kilitSoyle();
  },true);
  /* inceleme: kopya kaydedildiyse (açılışı ağ yüzünden düşse bile) ikinci tıklama yeni POST atmaz (kota): düğme "Kopyayı aç" olur
     ve yalnız kopyayı açar. 50 proje sınırında metin yolu söyler, düğme birincil vurgusunu bırakır (yeniden denemek tek başına yetmez). */
  function kopya(ev){
    var b=ev&&ev.currentTarget;if(yok||!b||o.bosMu(b))return;
    if(kopyaId){KOPYA.bekleyen={id:kopyaId};o.ac(kopyaId);return}
    var v=o.kopyaVeri();if(!v||!v.json)return;
    var ad=kopyaAd(v.ad,dil,o.adMax);
    kaldir(kopyaHata);kopyaHata=null;
    var bitir=o.surenKur(b,T('kopya_suruyor'));
    o.istek('/app/editor','POST',{ad:ad,json:v.json}).then(function(j){
      bitir();if(yok)return;
      if(j&&j._s===200&&j.proje&&j.proje.id){
        kopyaId=j.proje.id;b.textContent=T('kopya_ac');
        KOPYA.bekleyen={id:kopyaId};duyur(T('kopya_ok',{ad:ad}));o.ac(kopyaId);return;
      }
      var limit=!!j&&j._s===429&&j.error==='limit';
      if(!j||j._s===401||(j._s===403&&j.error!=='varlik'))o.genelHata(j||{});
      /* hata bandın içinde (role=alert bölgesi), eylemlerin üstünde; kod yalnız ck-durum__kod */
      kopyaHata=d.createElement('div');kopyaHata.className='ed-ky-kopya-hata';
      var p1=d.createElement('p');p1.className='ck-uyari__metin';
      p1.textContent=limit?T('kopya_limit',{max:typeof j.max==='number'?j.max:50}):T('kopya_hata',{m:o.eylemsiz(o.hataMetin(j||{}))});
      var p2=d.createElement('p');p2.className='ck-durum__kod';p2.textContent=o.kodMetin(o.hataKod(j||{}));
      kopyaHata.appendChild(p1);kopyaHata.appendChild(p2);
      var ey=cak&&cak.querySelector('.ck-uyari__eylem');
      if(ey&&ey.parentNode)ey.parentNode.insertBefore(kopyaHata,ey);
      if(limit&&b.hasAttribute('data-birincil')){
        b.className='btn btn-cizgi btn-kucuk';b.removeAttribute('data-birincil');b.removeAttribute('data-ck-birincil');
        if(g&&typeof g.smcBirincil==='function')g.smcBirincil();
      }
    });
  }
  /* ---- #dlg-ed-terk: "Kaydet ve çık" ---- */
  function terkHazirla(tip){
    terkHataKaldir();
    if(terkB)terkB.hidden=!(oto&&tip==='cik'&&!A.kilitliMi());
  }
  function terkHataKaldir(){kaldir(terkHata);terkHata=null}
  function terkHataGoster(r,j){
    var kt=!!r&&(r.durum==='kilit'||r.durum==='cakisma')?(A.kilitTip()||'cakisma'):(!!r&&r.durum==='hata'&&!!j&&j._s===404?'yok':'');
    if(kt&&terkB)terkB.hidden=true;   // kayıt artık olmaz: tek yol Vazgeç → bantta Kopya olarak kaydet
    var m=kt==='yok'?T('terk_yok'):kt?T('terk_cakisma'):hataMetni(r,j),kod=kt?null:hataKod(r,j);
    terkHata=o.durumYaz(terkHata,'hata',m,kod,null,{baslik:T('terk_hata_b'),satir:true});
    terkHata.className+=' ed-ky-terk-hata';
    var alt=terkDlg&&terkDlg.querySelector('.dlg-alt');
    if(!terkHata.parentNode&&alt&&alt.parentNode)alt.parentNode.insertBefore(terkHata,alt);
    if(terkB&&terkB.hidden){var v=terkDlg.querySelector('[data-kapat]');if(v)v.focus()}
  }
  on(terkB,'click',function(){
    if(yok||!terkB||o.bosMu(terkB))return;
    terkHataKaldir();
    var bitir=o.surenKur(terkB,T('kaydediliyor'));
    A.iste('dlg',kb,function(r,j){
      bitir();if(yok)return;
      if(r&&r.durum==='ok'){o.cik();return}
      terkHataGoster(r,j);
    });
  });
  /* ---- ⌘S / Ctrl+S ---- */
  on(d,'keydown',function(ev){
    if(!kaydetTusu(ev))return;
    ev.preventDefault();
    if(ev.repeat||yok)return;
    var t=ev.target;if(t&&t.closest&&t.closest('dialog'))return;
    elle(kb);
  });
  on(g,'online',function(){A.cevrimici()});
  if(KOPYA.bekleyen&&KOPYA.bekleyen.id===o.projeId){KOPYA.bekleyen=null;if(typeof o.kaydedildi==='function')o.kaydedildi()}

  return {
    degisti:function(){if(!yok)A.degisti()},
    elle:elle,
    bekliyorMu:A.bekliyorMu,elleGerek:A.elleGerek,kilitliMi:A.kilitliMi,durum:A.durum,
    terkHazirla:terkHazirla,
    yokEt:function(){
      if(yok)return;yok=true;A.yokEt();
      dinle.forEach(function(x){x[0].removeEventListener(x[1],x[2],x[3])});dinle=[];
      kaldir(hataEl);hataEl=null;terkHataKaldir();if(terkB)terkB.hidden=true;
    }
  };
}

/* ---- hata2 (f3): yanıtı kaybolan PUT (saf; editor.js kaydet kullanır) ----
   kayipMi: sunucunun işleyip işlemediği belirsiz yanıt (ağ/zaman aşımı _s 0, 5xx, gövdesi okunamayan 200); 4xx kesin rettir.
   kayipEkle: gönderilen sürüm + içerik + beklenen ad saklanır (son KAYIP_MAX). kayipAday: 409'daki sürüm saklananın tam bir üstü mü
   (değilse GET'e gerek yok). kayipBul: sunucudaki proje saklanan gövdenin ta kendisi mi: sürüm +1, aynı proje (created_at), aynı ad ve
   anahtar sırasından bağımsız aynı içerik; bir tanesi bile tutmazsa null → çakışma bandı. */
var KAYIP_MAX=8;
function duz(v){
  if(Array.isArray(v))return v.map(duz);
  if(v&&typeof v==='object'){var c={};Object.keys(v).sort(function(a,b){return a<b?-1:a>b?1:0}).forEach(function(k){c['.'+k]=duz(v[k])});return c}
  return v;
}
function esit(x,y){try{return JSON.stringify(duz(x))===JSON.stringify(duz(y))}catch(e){return false}}
function kayipMi(j,y){var s=Number(j&&j._s)||0;return !!y&&y.durum!=='ok'&&(s<400||s>=500)}
function kayipEkle(l,kayitliAd,govde,kayitli){
  var y={surum:govde.surum,created_at:govde.created_at,ad:govde.ad!=null?govde.ad:kayitliAd,json:JSON.stringify(govde.json),kayitli:kayitli};
  return (l||[]).filter(function(x){return !(x.surum===y.surum&&x.ad===y.ad&&x.json===y.json)}).concat([y]).slice(-KAYIP_MAX);
}
function kayipAday(l,surum){return (l||[]).some(function(x){return x.surum+1===surum})}
function kayipBul(l,p){
  if(!p||typeof p.ad!=='string'||!p.json)return null;
  var b=(l||[]).filter(function(x){
    return x.surum+1===p.surum&&x.created_at===p.created_at&&String(x.ad).trim()===p.ad.trim()&&esit(JSON.parse(x.json),p.json);
  });
  return b.length?b[b.length-1]:null;
}

var api={M:M,metin:metin,OTO_MS:OTO_MS,KONTROL_MS:KONTROL_MS,CEVRIMICI_MS:CEVRIMICI_MS,kaydetTusu:kaydetTusu,kopyaAd:kopyaAd,kayipMi:kayipMi,kayipEkle:kayipEkle,kayipAday:kayipAday,kayipBul:kayipBul,otoKur:otoKur,kur:kur,KOPYA:KOPYA};
if(kok)kok.smcEditorKayit=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:null);
