/* Stüdyo · LinkedIn telefon düzeni (tas9'da studyo-linkedin.js'ten ayrıldı). studyo-linkedin.js'ten önce yüklenir; formKatla kurar
   ve yardımcılarını verir. Ağ, taslak ve kredi işi yoktur: yalnız var olan öğelerin yeri değişir. */
(function(){'use strict';
var d=document;
/* tas6: telefon ve tablet sonucu (<1024). Üst satır: konu + simge düğmeler; ekranın altında tek yapışık çubuk (#li-arac): o anki paylaş
   eylemi, Kopyala, Düzenle, Metni ayarla. Öğeler kopyalanmaz, taşınır: dinleyiciler ve yayın akışı aynı kalır. ≥1024'te, form açılınca ya da
   sonuç kapanınca hepsi eski yerine döner. Kısa pencerede (≤500) çubuk akışta kalır: dar ekranda taslağın altında, yatay
   telefonda (≥560 genişlik) gönderinin sağında, Paylaş'la birlikte. */
/* taşınan öğe odağı elinde tutar */
function tasi(oge,is){var a=d.activeElement,od=a&&a!==d.body&&oge.contains(a);is();if(od&&d.activeElement!==a)a.focus({preventScroll:true})}
function telKur(sat,gm,sonucAc,Y){
  var $=Y.$,$$=Y.$$,el=Y.el,T=Y.T,simge=Y.simge;
  var ar=$('#li-arac'),so=$('#d-sonuc'),ur=$('#uret'),yk=window.matchMedia&&window.matchMedia('(min-height:501px)'),yt=window.matchMedia&&window.matchMedia('(min-width:560px) and (max-height:500px)'),yer=[],son=[false,false,false];
  if(!ar||!so||!ur||!gm)return null;
  var ye=el('button','btn btn-cizgi btn-kucuk li-konu-yeniden'),yb=el('span','li-konu-bedel'),ge=el('a','btn btn-cizgi btn-kucuk li-konu-gecmis'),ga=T('Geçmiş','History');
  ye.type='button';ye.appendChild(simge(['M20 11a8 8 0 0 0-14.3-4.3L3.5 9M3.5 4v5h5M4 13a8 8 0 0 0 14.3 4.3l2.2-2.3M20.5 20v-5h-5']));ye.appendChild(yb);
  var gh=T('/hesap/gecmis','/en/hesap/history');ge.href=gh;ge.title=ga;ge.setAttribute('aria-label',ga);ge.appendChild(simge(['M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.3M3.5 3.8v4.5H8','M12 7.5V12l3 2']));
  sat.appendChild(ye);sat.appendChild(ge);
  /* aynı üretim düğmesi çalışır; form önce açılır ki eksik alan ya da kilit nedeni görünsün (üretim başlayınca form zaten açılır) */
  ye.addEventListener('click',function(){sonucAc(true);if(ur.disabled||ur.getAttribute('aria-disabled')==='true')$('#konu').focus();else{ur.focus({preventScroll:true});ur.click()}});
  /* yer değiştiren her öğe eski yerinde bir işaret bırakır */
  function gotur(x,hedef,once){
    if(!x||yer.some(function(k){return k.x===x}))return;
    var k={x:x,iz:d.createComment('tas6')};x.parentNode.insertBefore(k.iz,x);yer.push(k);
    tasi(x,function(){hedef.insertBefore(x,once||null)})}
  function geri(sec){
    yer=yer.filter(function(k){if(!sec(k.x))return true;
      if(k.iz.parentNode)tasi(k.x,function(){k.iz.parentNode.replaceChild(k.x,k.iz)});return false})}
  /* çubuğun ilk düğmesi: hesap bağlı değilse "Hesap bağla", yoksa paylaş / kuyrukta gör / yeniden aç (hangisi görünürse) */
  function cubuk(){
    var hb=$('.li-yy-hesap>.li-yy-bir')||yer.map(function(k){return k.x}).filter(function(x){return x.matches('.li-yy-bir:not(.li-yy-gonder,.li-yy-kuyrukta,.li-yy-yeniden)')})[0],bag=!!hb&&!hb.hidden;
    var asil=$$('#d-sonuc :is(.li-yy-asama,.li-yy-gonder,.li-yy-kuyrukta,.li-yy-yeniden)');
    geri(function(x){return bag?asil.indexOf(x)>=0:x===hb});
    (bag?[hb]:asil).forEach(function(x){gotur(x,ar,$('#li-kopya'))});
  }
  /* panel.js tek ambere belge sırasıyla karar verir; çubuk kartın ardına taşınınca sıra şaşmasın: çubuktaki ilk birincilin eski yerinden
     sonra gelenler (ör. "Hesap bağla" varken "Şimdi yayınla") o sürece aday olmaz */
  function oncelik(al){
    var degis=false,bas=al?yer.filter(function(k){return k.x.hasAttribute('data-birincil')&&!k.x.hidden&&ar.contains(k.x)})
      .sort(function(a,b){return a.iz.compareDocumentPosition(b.iz)&4?-1:1})[0]:null;
    $$('#li-yayin [data-birincil],[data-li-bekler]').forEach(function(x){
      var sonra=!!bas&&x!==bas.x&&!ar.contains(x)&&!!(bas.iz.compareDocumentPosition(x)&4),bek=x.hasAttribute('data-li-bekler');
      if(sonra&&!bek){x.setAttribute('data-li-bekler','');x.removeAttribute('data-birincil');degis=true}
      else if(!sonra&&bek){x.removeAttribute('data-li-bekler');if(x.classList.contains('btn-ana'))x.setAttribute('data-birincil','');degis=true}});
    if(degis&&typeof window.smcBirincil==='function')window.smcBirincil();
  }
  function esle(){
    var t=son[0]&&!gm.matches,u=t&&!son[1],w=son[2]&&!gm.matches,al=u&&!!yk&&yk.matches,bd=$('.st-bedel',ur),dg=$('.li-konu-ac',sat);
    yb.textContent=bd?bd.textContent.trim():'';yb.hidden=!yb.textContent;
    ye.title=T('Yeni taslaklar yaz','Write new drafts');ye.setAttribute('aria-label',ye.title+(yb.textContent?' · '+yb.textContent:''));
    ye.hidden=ge.hidden=!(u||w);sat.toggleAttribute('data-li-ust',u||w);
    sat.toggleAttribute('data-li-bekle',w);ye.disabled=w;if(dg)dg.disabled=w; /* tas7: beklerken aynı satır, çalışmayan düğmelerle */
    if(w){ge.removeAttribute('href');ge.setAttribute('role','link');ge.setAttribute('aria-disabled','true')}
    else{ge.href=gh;ge.removeAttribute('role');ge.removeAttribute('aria-disabled')}
    if(u)gotur($('#son-menu[data-grup]')||$('#yeni-taslak'),sat);else geri(function(x){return x.id==='son-menu'||x.id==='yeni-taslak'});
    if(t&&!(yt&&yt.matches))gotur($('#li-arac-paylas'),$('.li-metin'),$('#li-arac-not'));else geri(function(x){return x.id==='li-arac-paylas'});
    if(al){gotur(ar,so);cubuk()}else{geri(function(x){return x.matches('.li-yy-bir,.li-yy-gonder,.li-yy-asama')});geri(function(x){return x===ar})}
    ar.toggleAttribute('data-li-alt',al);
    if(al)ar.classList.remove('li-arac--serbest','li-arac--yapisik');
    oncelik(al);
  }
  /* çubuktan paylaşınca hata ya da hızlı paylaşım adımları yayın kartında, çubuğun altında kalır: ilk çıkan kutu bir kez görünür alana kaydırılır
     (arada başka taslağa geçildiyse kaydırılmaz). Yalnız kaydırır: odak ve duyuru yayın kartının işi. Yakalama evresinde dinlenir ki düğmenin kendi işinden önce işaretlensin. */
  var iste=false;
  so.addEventListener('click',function(e){if(e.target.closest('#sekmeler'))iste=false;else if(e.target.closest('#li-arac[data-li-alt]>:is(.li-yy-gonder,.li-yy-yeniden)'))iste=true},true);
  function kaydir(k){k.scrollIntoView({block:'nearest',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
  function goster(){
    if(!iste)return;
    var k=$('#li-yayin :is(.li-yy-cikti>.ck-uyari--hata,.li-yy-hata:not([hidden]),.li-yy-hizli:not([hidden]))'),g=$('.li-yy-gonder',ar);
    if(k){iste=false;kaydir(k)}
    else if(!g||g.hidden)iste=false;
  }
  /* yatay telefonda araç sütunu yerinde kalır, "Metni ayarla" hatası uzun kartın altında çıkar: kutu bir kez görünür alana kaydırılır, odak düğmede kalır */
  function aracHata(kay){
    if(!yt||!yt.matches||gm.matches)return;
    var k=$('#li-arac-durum');
    if(k&&!k.hidden&&k.getAttribute('data-tur')==='hata'&&kay.some(function(r){return r.target===k}))kaydir(k)}
  /* tas11: basış anı. Bekleme kartı, basarken ekranda duran örnek kartın yerinden, o görünmüyorsa kullanıcının yazdığı konunun yerinden kendi
     yerine iner: ekran tek karede değişir, göz kartı kaybetmez. Az hareket seçiliyse kart yerinde açılır. */
  var bas=null,az=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)');
  ur.addEventListener('click',function(){
    bas=null;if(gm.matches)return;
    [$('#d-bos .ts-gonderi'),$('#konu')].some(function(x){
      var r=x&&x.getClientRects().length&&x.getBoundingClientRect();
      if(!r||r.top<40||r.top+60>window.innerHeight)return false;
      bas={y:r.top,z:Date.now()};return true})
  },true);
  function tasiGel(){
    var b=bas,k=$('#d-yuk .li-kart');bas=null;
    if(!b||!k||!k.animate||!az||az.matches||Date.now()-b.z>1500)return;
    var f=b.y-k.getBoundingClientRect().top;
    if(Math.abs(f)<9)return;
    k.animate([{transform:'translateY('+Math.round(f)+'px)'},{transform:'none'}],{duration:260,easing:'cubic-bezier(.2,.7,.2,1)'});
    k=$('#d-yuk .li-bk-sekme');if(k&&f<0)k.animate([{opacity:0},{opacity:0,offset:.4},{opacity:1}],{duration:260}) // kart sekmelerin üstünden geçerken etiketler yarım görünmesin
  }
  if(yk&&yk.addEventListener)yk.addEventListener('change',esle);
  if(yt&&yt.addEventListener)yt.addEventListener('change',esle);
  if(gm.addEventListener)gm.addEventListener('change',esle);
  /* yayın kartı, kabuk menüsü ve hesap durumu sonradan gelir. Yalnız yeri değişecek öğe taşınır, döngü olmaz */
  new MutationObserver(function(kay){if(son[0]){esle();goster();aracHata(kay)}}).observe(so,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  function yaz(s,a,w){son=[s,a,!!w];esle()}
  yaz.gel=tasiGel;
  return yaz;
}
window.smcLiTelefon=telKur;
})();
