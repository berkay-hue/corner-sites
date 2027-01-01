/* rehber1: Kullanım rehberi (/rehber, /en/guide). Bütün konular HTML'dedir; bu betik yalnız seçileni gösterir, tamamlananları cihazda tutar ve
   varsa videoyu kurar. Betik çalışmazsa konular alt alta okunur. Metin HTML dizesiyle basılmaz (createElement + textContent). */
(function(){
'use strict';
/* Video tablosu: ders → dil → 'mp4 vtt jpg süre'. İlk üçü dosyanın sha256 özetinin ilk 8 hanesidir (?v=), süre d:ss biçimindedir.
   Dosyalar: assets/rehber/<dil>/<ders>.mp4 · .vtt · .jpg. Satırı olmayan derste (ya da dilde) video alanı hiç çizilmez.
   Örnek satır: linkedin:{tr:'0a1b2c3d 4e5f6a7b 8c9d0e1f 1:12'}, */
var VIDEO={
  kurulum:{tr:'bfa41671 23d40d91 09a46cd2 1:25',en:'ecf3c8aa 761b3ddd eb62983e 1:35'},
  baglama:{tr:'f28a0ec7 307a0a2a 2dfcd5db 1:06',en:'71efaa3b 34e46d76 60d35da6 1:02'},
  linkedin:{tr:'5a511b36 1b5069f9 bea92c57 1:40',en:'bb3a41fe 5b3e72f2 485cdd31 1:51'},
  yayinlama:{tr:'d3c2e328 35ca3110 c3dcd651 1:13',en:'f44ce7cc 1c7bd3de 8d1cc724 1:19'},
  gorsel:{tr:'a4fe32c1 58381aa2 2d48c2a7 1:25',en:'761a88f8 ba15f106 c59a697d 1:31'},
  'kisa-video':{tr:'c4193be2 a7f71c1d 9c91d06c 1:25',en:'c97d32f6 f3b5c2bb 3408fa34 1:34'},
  blog:{tr:'f15f2e7b 244f1385 60c55ac9 1:36',en:'5fd1be35 345c27ed 096f70a1 1:42'},
  'ai-video':{tr:'ae273cf8 6e20b8bc 2d306db6 1:27',en:'16aff8dc 5337d784 46892a34 1:40'},
  kutuphane:{tr:'7bd9ba73 2c627fd0 6b3bb284 1:17',en:'aac459cc 14def84c dc54c722 1:27'},
  editor:{tr:'117e25f4 aed9fcff 7a1ce5f4 1:32',en:'ab600613 e74b9229 57f9e970 1:42'},
  radar:{tr:'bfe269e9 d0466216 2a48cda7 1:13',en:'ef926124 84cf3405 7a264160 1:25'},
  chatbot:{tr:'4927c0cd 3acef192 465a5348 1:29',en:'a76b0c00 3dfbf0bd 8b12610d 1:35'},
  plan:{tr:'a4e86805 56e9e983 78f9740e 1:06',en:'74da8298 64b85774 cabb6fd8 1:10'},
};
var d=document,EN=d.documentElement.lang==='en',DIL=EN?'en':'tr',ANAHTAR='smc-rehber';
function T(t,e){return EN?e:t}
var kok=d.querySelector('.rh');if(!kok)return;
var dersler=[].slice.call(kok.querySelectorAll('[data-ders]')),konular=[].slice.call(kok.querySelectorAll('a[data-konu]'));
var idler=dersler.map(function(a){return a.getAttribute('data-ders')});if(!idler.length)return;
var acDugme=d.getElementById('rh-ac'),acAd=kok.querySelector('.rh-ac-simdi'),secili='';

/* tamamlananlar: yalnız bu tarayıcıda; kayıt bozuksa ya da depo kapalıysa boş listeyle sürer */
function oku(){var v=null;try{v=JSON.parse(localStorage.getItem(ANAHTAR)||'[]')}catch(e){}return Array.isArray(v)?idler.filter(function(i){return v.indexOf(i)>=0}):[]}
var tamam=oku();
function yaz(){try{localStorage.setItem(ANAHTAR,JSON.stringify(tamam))}catch(e){}}
function tamamCiz(){
  konular.forEach(function(a){var v=tamam.indexOf(a.getAttribute('data-konu'))>=0,g=a.querySelector('[data-tamam]');a.classList.toggle('rh-konu--tamam',v);if(g)g.hidden=!v});
  dersler.forEach(function(a){var b=a.querySelector('[data-tamamla]');if(b)b.setAttribute('aria-pressed',String(tamam.indexOf(a.getAttribute('data-ders'))>=0))});
  var m=d.getElementById('rh-ilerleme-metin'),p=kok.querySelector('#rh-ilerleme progress');
  if(m)m.textContent=T(idler.length+' konudan '+tamam.length+' tanesi tamam',tamam.length+' of '+idler.length+' topics done');
  if(p)p.value=tamam.length;
}

/* adresteki konu: '&' ile bölünmüş parçalardan ilk tanınan (yerel örnek kipi #ornek ile birlikte yazılabilir) */
function hashKonu(){var h='';try{h=decodeURIComponent(location.hash.slice(1))}catch(e){}return h.split('&').filter(function(x){return idler.indexOf(x)>=0})[0]||''}

/* video */
function ogeYap(ad,sinif,metin){var o=d.createElement(ad);if(sinif)o.className=sinif;if(metin)o.textContent=metin;return o}
function videoKur(ders,id){
  var k=VIDEO[id]&&VIDEO[id][DIL];if(!k||ders.querySelector('.rh-video'))return;
  var p=k.split(' '),yer='/assets/rehber/'+DIL+'/'+id,ad=ders.querySelector('h2').textContent;
  var kutu=ogeYap('figure','rh-video'),v=ogeYap('video'),t=ogeYap('track');
  v.controls=true;v.preload='none';v.setAttribute('playsinline','');v.width=1280;v.height=720;
  v.setAttribute('aria-label',T(ad+' videosu',ad+' video'));v.poster=yer+'.jpg?v='+p[2];
  t.kind='captions';t.srclang=DIL;t.label=T('Türkçe','English');t.src=yer+'.vtt?v='+p[1];v.appendChild(t);
  var hata=ogeYap('div','rh-video-hata');hata.setAttribute('role','alert');hata.hidden=true;
  var yaz=ogeYap('p'),yine=ogeYap('button','btn btn-cizgi',T('Yeniden dene','Try again'));yine.type='button';
  hata.appendChild(yaz);hata.appendChild(yine);
  v.addEventListener('error',function(){v.hidden=true;hata.hidden=false;yaz.textContent=T('Video yüklenemedi. Adımları aşağıdan izleyebilirsin.','The video could not be loaded. You can follow the steps below.')});
  yine.addEventListener('click',function(){hata.hidden=true;yaz.textContent='';v.hidden=false;v.load();v.focus();var s=v.play();if(s&&s.catch)s.catch(function(){})});
  v.src=yer+'.mp4?v='+p[0];
  kutu.appendChild(v);kutu.appendChild(hata);if(p[3])kutu.appendChild(ogeYap('figcaption','',T('Süre ','Length ')+p[3]));
  ders.insertBefore(kutu,ders.querySelector('h3'));
}
function durdur(){[].forEach.call(kok.querySelectorAll('video'),function(v){v.pause()})}

function listeKapat(){if(acDugme)acDugme.setAttribute('aria-expanded','false')}
/* odak: yalnız kullanıcı gezinince başlığa taşınır; sayfa açılışında odağa dokunulmaz */
function ac(id,gezindi){
  if(id!==secili){
    durdur();secili=id;
    dersler.forEach(function(a){a.hidden=a.getAttribute('data-ders')!==id});
    konular.forEach(function(a){if(a.getAttribute('data-konu')===id){a.setAttribute('aria-current','true');if(acAd)acAd.textContent=a.querySelector('.rh-konu-ad').textContent}else a.removeAttribute('aria-current')});
    var dil=d.querySelector('a[hreflang][data-sabit]');if(dil)dil.setAttribute('href',(dil.getAttribute('href')||'').split('#')[0]+'#'+id);
    videoKur(dersler[idler.indexOf(id)],id);
  }
  listeKapat();
  if(gezindi){var ders=dersler[idler.indexOf(id)],h=ders.querySelector('h2');h.focus({preventScroll:true});ders.scrollIntoView({block:'start'})}
}

kok.addEventListener('click',function(e){
  var b=e.target.closest('[data-tamamla]');
  if(b){var id=b.closest('[data-ders]').getAttribute('data-ders'),i;tamam=oku();i=tamam.indexOf(id);if(i<0)tamam.push(id);else tamam.splice(i,1);yaz();tamamCiz();return}
  /* seçili konuya yeniden basınca adres değişmez, hashchange gelmez: liste yine kapanır, başlığa gidilir */
  var a=e.target.closest('a[data-konu]');
  if(a&&a.getAttribute('data-konu')===secili&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();ac(secili,true)}
});
if(acDugme){acDugme.hidden=false;acDugme.addEventListener('click',function(){acDugme.setAttribute('aria-expanded',String(acDugme.getAttribute('aria-expanded')!=='true'))});
  acDugme.parentNode.addEventListener('keydown',function(e){if(e.key==='Escape'&&acDugme.getAttribute('aria-expanded')==='true'){listeKapat();acDugme.focus()}})}
[].forEach.call(kok.querySelectorAll('[data-tamamla]'),function(b){b.hidden=false});
var il=d.getElementById('rh-ilerleme');if(il)il.hidden=false;
/* işaretsiz adrese dönülünce (geri düğmesi) ilk konu açılır; tanınmayan işaret (ör. #icerik, "İçeriğe geç") açık konuyu değiştirmez */
window.addEventListener('hashchange',function(){var id=hashKonu()||(location.hash?'':idler[0]);if(id)ac(id,true)});
window.addEventListener('storage',function(e){if(e.key===ANAHTAR||e.key===null){tamam=oku();tamamCiz()}});
tamamCiz();ac(hashKonu()||idler[0],false);
})();
