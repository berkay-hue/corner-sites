/* Blog yazısı, "sahne önde" (tas2-blog): panelin karar cümlesi ("Yazın hazır." / "Neredeyse hazır, 2 iş kaldı."), geçen kontrollerin tek satıra
   katlanması ve dar ekranda sonucun sırası. Yeni veri yok: sayı SEO kontrol özetinden okunur. Ekrandaki sıra = DOM sırası = Tab sırası:
   dar ekranda başlık ve araçlar yazının üstüne DOM'da taşınır (css order yok), geniş ekranda panele döner. */
(function(){'use strict';
var d=document,el=function(i){return d.getElementById(i)},h=el('tb-hazir'),ul=el('bl-kontrol-liste'),son=el('d-sonuc');if(!h||!ul||!son)return;
var EN=/^en/i.test(d.documentElement.lang||''),kon=el('bl-kontrol'),tamB=null,tamK=null,NB='\u00a0';
function yaz(o,t){if(o.textContent!==t)o.textContent=t}
function karar(){
  var s=((el('bl-kontrol-ozet')||{}).textContent||'').match(/\d+/g)||[],n=s.length>1?Math.abs(+s[0]-+s[1]):0,kb=el('kayit-bilgi-m');
  yaz(h,n?(EN?'Almost ready: '+n+NB+(n>1?'things':'thing')+NB+'left.':'Neredeyse hazır, '+n+NB+'iş'+NB+'kaldı.'):(EN?'Your post is ready.':'Yazın hazır.'));
  /* satır sonunda sarkan ayraç ("Kaydedildi · ") noktaya döner */
  if(kb&&/\s·\s*$/.test(kb.textContent))kb.textContent=kb.textContent.replace(/\s·\s*$/,'.')+' ';
  katla();
}
/* geçen kontroller tek satıra katlanır, kalan işler açık durur. Düğme listenin kendi satırıdır: kalan işlerle açtığı satırların arasında durur, açınca yeri kaymaz */
function katla(){
  if(!kon)return;var g=0,ilk=null;
  [].forEach.call(ul.children,function(li){var ok=li.getAttribute('data-d')==='ok';if(li===tamK)return;if(ok){g++;if(!ilk)ilk=li}if(li.classList.contains('tb-gecti')!==ok)li.classList.toggle('tb-gecti',ok)});
  if(!tamB){
    tamB=d.createElement('button');tamB.type='button';tamB.className='tb-tamam';tamB.setAttribute('aria-controls','bl-kontrol-liste');tamB.setAttribute('aria-expanded','false');
    tamB.addEventListener('click',function(){ac(tamB.getAttribute('aria-expanded')!=='true')});
    tamK=d.createElement('li');tamK.className='tb-tamam-k';tamK.appendChild(tamB);
  }
  yaz(tamB,EN?g+(g===1?' check passed':' checks passed'):g+' kontrol tamam');if(tamK.hidden!==!g)tamK.hidden=!g;
  if(ilk?ilk.previousElementSibling!==tamK:tamK.parentNode!==ul)ul.insertBefore(tamK,ilk);
  /* yeni yazı kapalı listeyle başlar */
  if(son.hidden&&kon.classList.contains('tb-acik'))ac(false);
}
function ac(a){tamB.setAttribute('aria-expanded',String(a));kon.classList.toggle('tb-acik',a)}
/* dar: başlık, araçlar, yazı, panel. Geniş: yazı; panelde başlık, kontroller, altta araçlar. Taşınan öğedeki odak korunur */
var duz=son.querySelector('.bl-duzen'),bas=el('tb-bas'),kay=el('tb-kay'),dok=son.querySelector('.bl-dok'),pan=son.querySelector('.tb-panel'),ana=son.querySelector('.bl-ana'),
  mq=window.matchMedia?window.matchMedia('(max-width:1023px)'):null;
function yerles(){
  if(!mq||!duz||!bas||!kay||!dok||!pan||!ana)return;
  var dar=mq.matches,od=d.activeElement;if((bas.parentNode===duz)===dar)return;
  if(dar){duz.insertBefore(bas,ana);duz.insertBefore(dok,ana)}else{kay.insertBefore(bas,kay.firstChild);pan.appendChild(dok)}
  if(od&&od!==d.activeElement&&(bas.contains(od)||dok.contains(od)))od.focus({preventScroll:true});
}
if(mq){if(mq.addEventListener)mq.addEventListener('change',yerles);else if(mq.addListener)mq.addListener(yerles)}
yerles();
new MutationObserver(karar).observe(son,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden']});karar();
})();
