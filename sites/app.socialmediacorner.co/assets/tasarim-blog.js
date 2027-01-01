/* Yön B blog: "yazım hazır mı" cümlesi. Yeni veri yok: SEO kontrol listesi ve "doğrulanmalı" rozetinden okunur. */
(function(){'use strict';
var d=document,h=d.getElementById('tb-hazir'),ul=d.getElementById('bl-kontrol-liste'),son=d.getElementById('d-sonuc');if(!h||!ul||!son)return;
var EN=/^en/i.test(d.documentElement.lang||''),kon=d.getElementById('bl-kontrol'),tamB=null,yay=d.getElementById('bl-yayin'),kay=d.querySelector('.tb-kay');
if(yay&&kay)kay.insertBefore(yay,d.getElementById('bl-seo').nextSibling);
function yaz(){
  var oz=(d.getElementById('bl-kontrol-ozet')||{}).textContent||'',s=oz.match(/\d+/g)||[],eksik=s.length>1?Math.abs(+s[0]-+s[1]):0;
  var n=eksik,t,kb=d.getElementById('kayit-bilgi-m');
  if(kb&&/\s·\s*$/.test(kb.textContent))kb.textContent=kb.textContent.replace(/\s·\s*$/,'.')+' ';
  if(!n)t=EN?'Your post is ready.':'Yazın hazır.';
  else t=EN?'Almost ready: '+n+(n>1?' things':' thing')+' left.':'Neredeyse hazır, '+n+'\u00a0iş\u00a0kaldı.';
  if(h.textContent!==t)h.textContent=t;
  katla();
}
/* geçen kontroller tek satıra katlanır; kalan işler açık durur */
function katla(){
  if(!kon)return;var g=0;[].forEach.call(ul.children,function(li){var ok=li.getAttribute('data-d')==='ok';if(ok)g++;if(li.classList.contains('tb-gecti')!==ok)li.classList.toggle('tb-gecti',ok)});
  if(!tamB){tamB=d.createElement('button');tamB.type='button';tamB.className='tb-tamam';tamB.setAttribute('aria-controls','bl-kontrol-liste');tamB.setAttribute('aria-expanded','false');
    tamB.addEventListener('click',function(){var a=tamB.getAttribute('aria-expanded')!=='true';tamB.setAttribute('aria-expanded',String(a));kon.classList.toggle('tb-acik',a)});kon.appendChild(tamB)}
  var m=EN?g+(g===1?' check passed':' checks passed'):g+' kontrol tamam';if(tamB.textContent!==m)tamB.textContent=m;if(tamB.hidden!==!g)tamB.hidden=!g;
}
new MutationObserver(yaz).observe(son,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden']});yaz();
})();
