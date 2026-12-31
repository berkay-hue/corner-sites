/* Açılış sahnesi (tasarim1 yön B "Sahne önde"): sonucun aynı motorla canlı örneği. Yalnız önizleme çizer; form gönderimine, taslağa,
   hakka ve yayına dokunmaz, ağ çağrısı yapmaz. data-tur="video" | "gorsel"; metinler T(tr,en). Stil: tasarim-sahne.css */
(function(){'use strict';
var S=document.getElementById('ts-sahne'),M=window.SmcMotor,f=document.getElementById('form'),konu=document.getElementById('konu');
if(!S)return;
/* motor gelmezse sahne kalkar, başlık ve açıklama görünür (css) */
if(!M||!f||!konu){S.hidden=true;return}
var EN=document.documentElement.lang==='en',T=function(tr,en){return EN?en:tr};
var tur=S.dataset.tur,VID=tur==='video';
var q=function(s,k){return (k||document).querySelector(s)},qa=function(s,k){return [].slice.call((k||document).querySelectorAll(s))};
var secili=function(ad){var i=q('#form input[name="'+ad+'"]:checked');return i?i.value:''};
function el(t,c,m){var e=document.createElement(t);if(c)e.className=c;if(m!=null)e.textContent=m;return e}
var az=window.matchMedia('(prefers-reduced-motion:reduce)'),genis=window.matchMedia('(min-width:1024px)');
var metin=function(){return (konu.value||'').replace(/[*]/g,'').replace(/\s+/g,' ').trim()},duz=function(s){return s.replace(/\*/g,'')};
var etiket=q('.ts-etiket',S),not=q('.ts-not',S),tuval=q('.ts-tuval',S),serit=q('.ts-serit',S),cizgi=q('.ts-cizgi',S),saat=q('.ts-saat',S),oyn=q('.ts-oynat',S),sar=q('.ts-tuval-sar',S),bos=document.getElementById('d-bos');
var p=null,t=0,suan=-1,oynar=false,son=0,raf=0,imza='',sira='',bekle=0,durdu=false;
var VS=EN?[['Build your morning in *3 steps*','5 minutes before coffee'],['Start with a glass of *water*','Before you pick up your phone'],['One *single* priority','Write it in one sentence'],['Scan your calendar in *2 minutes*','Before the first meeting'],['*Start* with the easy one','It builds momentum'],['*Mute* notifications','The first hour is yours'],['*Clear* your desk','One minute is enough'],['Press *play*','Same playlist every morning'],['*Protect* it until noon','No meetings'],['Try it *tomorrow*','Save this so you remember']]:[['Sabah rutinini *3 adımda* kur','Kahveden önce 5 dakika'],['Önce bir bardak *su*','Telefonu eline almadan'],['Günün *tek* önceliği','Bir cümleyle yaz'],['Takvimi *2 dakikada* tara','İlk toplantıdan önce'],['Kolay işle *başla*','İvme kazandırır'],['Bildirimleri *sustur*','İlk bir saat senin'],['Masanı *topla*','Bir dakika yeter'],['Müziği *aç*','Her sabah aynı liste'],['Öğlene kadar *koru*','Toplantı koyma'],['Yarın sabah *dene*','Kaydet, unutma']];
var GS=EN?[['*Mistakes* in your first message','When you write to a customer'],['Writing too *long*','Two sentences are enough'],['*Selling* right away','Ask their question first'],['The *same* text for everyone','Start with their name'],['Replying *late*','The first hour matters'],['A *vague* ending','Ask one clear question'],['Example: *before*','“Hello, I would like to introduce our product…”'],['Example: *after*','“Hi Emma, is your order on the way?”'],['*Test* yourself','Read your last five messages'],['*Save* this list','Open it for your next message'],['Ask *one question* in your first message','A short, clear message gets a reply']]:[['İlk mesajındaki *hatalar*','Müşteriye yazarken'],['Çok *uzun* yazmak','İki cümle yeter'],['Hemen *satmak*','Önce sorusunu sor'],['Herkese *aynı* metin','Adıyla başla'],['Geç *dönmek*','İlk bir saat önemli'],['Belirsiz *bitirmek*','Tek bir soru sor'],['Örnek: *önce*','“Merhaba, ürünümüzü tanıtmak isterim…”'],['Örnek: *sonra*','“Merhaba Ece, siparişin yolda mı?”'],['Kendini *dene*','Son beş mesajını oku'],['Bu listeyi *kaydet*','Sonraki mesajında aç'],['İlk mesajında *tek soru* sor','Kısa ve net mesaj yanıt alır']];
var SEC={video:{15:[0,1,2,9],30:[0,1,2,3,4,9],60:[0,1,2,3,4,5,6,7,8,9]},gorsel:{1:[10],5:[0,1,2,3,9],7:[0,1,2,3,4,5,9],10:[0,1,2,3,4,5,6,7,8,9]}};
var AD=EN?['First','Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth','Ninth']:['İlk','İkinci','Üçüncü','Dördüncü','Beşinci','Altıncı','Yedinci','Sekizinci','Dokuzuncu'];
var foto=null;
function fotoYap(){if(foto)return foto;var c=el('canvas');c.width=540;c.height=960;var x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,960);g.addColorStop(0,'#c9d3d6');g.addColorStop(.55,'#e6dccb');g.addColorStop(1,'#b9a88d');x.fillStyle=g;x.fillRect(0,0,540,960);
  x.fillStyle='#f4ead6';x.beginPath();x.arc(390,330,64,0,7);x.fill();
  [['#8d978f',560,70,.011],['#66746d',660,54,.016],['#414f4a',770,40,.013]].forEach(function(k,n){x.fillStyle=k[0];x.beginPath();x.moveTo(0,960);for(var i=0;i<=540;i+=6)x.lineTo(i,k[1]-Math.sin(i*k[3]+n*2)*k[2]);x.lineTo(540,960);x.fill()});
  return foto=c}
function tekMi(){var b=q('#gs-bicim [aria-checked=true]');return !!b&&b.dataset.deger==='tek'}
function kareler(){return qa('.ts-kare',serit)}
function kareAdi(i){return T(VID?'Sahne ':'Slayt ',VID?'Scene ':'Slide ')+(i+1)+': '+duz(p.scenes[i].text)}
/* Şerit yalnız sahne sayısı değişince yeniden kurulur: konu yazılırken odak ve kaydırma yerinde kalır */
function seritKur(adet){
  serit.textContent='';cizgi.textContent='';
  p.scenes.forEach(function(s,i){
    var li=el('li'),b=el('button','ts-kare'),c=el('canvas');b.type='button';b.tabIndex=i?-1:0;
    c.setAttribute('aria-hidden','true');b.appendChild(el('span','ts-no',i+1));b.appendChild(c);li.appendChild(b);serit.appendChild(li);
    b.addEventListener('click',function(){elle();git(i)});
    var d=el('span','ts-dilim');d.appendChild(el('i'));cizgi.appendChild(d)});
  serit.hidden=adet<2;
}
function kur(){
  var uz=q('#gs-uzunluk input'),n=VID?secili('length')||'30':tekMi()?'1':(uz&&secili(uz.name))||'7';if(!SEC[tur][n])n=VID?'30':'7';
  var k=metin(),oran=secili('kr_oran')||(VID?'9:16':'4:5'),g=secili('scene_images')||secili('gorsel'),resim=!!g&&g!=='yok';
  if(!M.aspects[oran])oran=VID?'9:16':'4:5';
  var im=[k,n,oran,g].join('|');if(im===imza)return;imza=im;
  var ORN=VID?VS:GS,dizi=SEC[tur][n],adet=dizi.length,sn=VID?+n/adet:3,yeni=n+'|'+adet!==sira;
  var sahne=dizi.map(function(x,i){
    var s=!k?{text:ORN[x][0],sub:ORN[x][1]}:i===0?{text:k.length>90?k.slice(0,88)+'…':k,sub:''}:i===adet-1?{text:T('Kapanış ve *çağrı*','Closing and *call to action*'),sub:T('Yapay zekâ yazacak','AI will write this')}:{text:AD[i]+' *'+T(VID?'sahne':'slayt',VID?'scene':'slide')+'*',sub:T('Yapay zekâ yazacak','AI will write this')};
    s.secs=sn;if(resim&&i%2===0)s.image=fotoYap();return s});
  var kart=M.templates.filter(function(z){return z.id==='kart'})[0];
  p={template:VID?'kinetik':'kart',aspect:oran,palette:VID?'krem':(kart&&kart.palette)||'krem',lang:EN?'en':'tr',brand:{name:T('Örnek Marka','Sample Brand'),handle:T('ornekmarka','samplebrand')},scenes:sahne};
  S.classList.toggle('ts-canli',!!k);etiket.textContent=k?T('Canlı önizleme','Live preview'):T('Örnek','Sample');
  not.textContent=(VID?'≈ '+adet+T(' sahne · ',' scenes · ')+n+T(' sn',' s'):adet===1?T('Tek görsel','Single image'):adet+T(' slayt',' slides'))+' · '+oran;
  var a=M.aspects[oran];S.style.setProperty('--ts-oran',a[0]/a[1]);S.style.setProperty('--ts-adet',adet);S.dataset.oran=oran;S.dataset.adet=adet;
  if(yeni){sira=n+'|'+adet;seritKur(adet);t=VID?Math.min(sn*.55,1.6):0}
  kareler().forEach(function(b,i){b.setAttribute('aria-label',kareAdi(i))});
  suan=-1;boyutla();adla();
}
/* Önizlemenin adı ekrandaki sahneyi söyler; kendiliğinden oynarken değişmez */
function adla(){tuval.setAttribute('aria-label',(S.classList.contains('ts-canli')?T('Canlı önizleme: ','Live preview: '):T('Örnek önizleme: ','Sample preview: '))+kareAdi(idx()))}
function planla(){clearTimeout(bekle);bekle=setTimeout(function(){requestAnimationFrame(kur)},120)}
function boy(c,en){var a=M.aspects[p.aspect],o=Math.min(2,window.devicePixelRatio||1),w=Math.max(2,Math.round(Math.min(a[0],en*o))),h=Math.round(w*a[1]/a[0]);if(c.width!==w||c.height!==h){c.width=w;c.height=h}}
function boyutla(){if(!p||!S.offsetWidth)return;boy(tuval,tuval.clientWidth||300);
  if(serit.offsetWidth)qa('.ts-kare canvas',serit).forEach(function(c,i){boy(c,c.clientWidth||80);try{M.drawSlide(c.getContext('2d'),p,i)}catch(e){}});ciz()}
function sureT(){return p.scenes.reduce(function(a,s){return a+s.secs},0)}
function idx(){var g=0;for(var i=0;i<p.scenes.length;i++){g+=p.scenes[i].secs;if(t<g-.001)return i}return p.scenes.length-1}
function dk(n){return Math.floor(n/60)+':'+('0'+Math.floor(n%60)).slice(-2)}
function yaz(e,m){if(e.textContent!==m)e.textContent=m}
function ciz(){var i=idx(),x=tuval.getContext('2d'),bas=0;
  try{if(VID)M.draw(x,p,t);else M.drawSlide(x,p,i)}catch(e){}
  qa('.ts-dilim',cizgi).forEach(function(d,n){var s=p.scenes[n].secs;d.style.setProperty('--dolu',Math.max(0,Math.min(1,VID?(t-bas)/s:n<=i?1:0)).toFixed(3));bas+=s});
  yaz(saat,VID?dk(t)+' / '+dk(Math.round(sureT())):(i+1)+' / '+p.scenes.length);
  if(i!==suan){suan=i;var odak=serit.contains(document.activeElement);kareler().forEach(function(b,n){if(n===i)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');if(!odak)b.tabIndex=n===i?0:-1})}}
function git(i){t=0;for(var n=0;n<i;n++)t+=p.scenes[n].secs;if(VID)t+=Math.min(p.scenes[i].secs*.55,1.6);ciz();adla()}
function adim(z){if(!oynar)return;t+=Math.min(.1,(z-son)/1000);son=z;if(t>=sureT())t=0;if(S.offsetWidth)ciz();raf=requestAnimationFrame(adim)}
function oynat(a){oynar=a;S.classList.toggle('ts-oynuyor',a);if(oyn&&VID)oyn.setAttribute('aria-label',a?T('Örneği duraklat','Pause the sample'):T('Örneği oynat','Play the sample'));cancelAnimationFrame(raf);if(a){son=performance.now();raf=requestAnimationFrame(adim)}}
/* Kullanıcı bir sahne seçince örnek durur; kendiliğinden yalnız geniş ekranda ve hareket isteniyorsa oynar */
function elle(){durdu=true;if(oynar)oynat(false)}
function kendi(){return VID&&S.hasAttribute('data-hazir')&&!durdu&&!az.matches&&genis.matches&&!document.hidden&&S.offsetWidth>0}
if(VID&&oyn)oyn.addEventListener('click',function(){durdu=oynar;oynat(!oynar);adla()});
qa('[data-yon]',S).forEach(function(b){b.addEventListener('click',function(){var n=p.scenes.length;elle();git((idx()+ +b.dataset.yon+n)%n)})});
serit.addEventListener('keydown',function(e){
  var b=kareler(),i=b.indexOf(document.activeElement),n=b.length,y={ArrowDown:i+1,ArrowRight:i+1,ArrowUp:i-1,ArrowLeft:i-1,Home:0,End:n-1}[e.key];
  if(i<0||y==null||e.altKey||e.ctrlKey||e.metaKey)return;
  e.preventDefault();y=(y+n)%n;elle();git(y);b.forEach(function(x,k){x.tabIndex=k===y?0:-1});b[y].focus()});
['input','change'].forEach(function(o){f.addEventListener(o,planla)});
document.addEventListener('click',function(e){if(e.target.closest('[data-konu],#gs-bicim'))planla()});
window.addEventListener('pageshow',planla);
document.addEventListener('visibilitychange',function(){if(document.hidden){if(oynar)oynat(false)}else if(!oynar&&kendi())oynat(true)});
new ResizeObserver(boyutla).observe(sar);
if(bos)new MutationObserver(function(){if(bos.hidden){if(oynar)oynat(false);return}kur();boyutla();if(!oynar&&kendi())oynat(true)}).observe(bos,{attributes:true,attributeFilter:['hidden']});
var hazir=M.ready&&M.ready();kur();if(hazir&&hazir.then)hazir.then(boyutla);
/* Adreste kayıtlı taslak varken ya da son sonuç geri gelirken örnek gösterilmez (css: data-hazir yoksa sahne gizli, zemin kalır): taslak gelirse yerini sonuç alır.
   Taslak açılamazsa (not çıkar ya da adresten silinir) veya yanıt gecikirse örnek görünür */
var geldi=performance.now(),uyari=document.getElementById('aktarim-not'),yol=S.querySelector('.ts-ust').appendChild(el('span','ts-yol'));
/* yanıt hemen gelmezse sahnenin yerinde iskelet ve durum yazısı */
yol.setAttribute('role','status');setTimeout(function(){if(!taslakYolda())return;S.setAttribute('data-yolda','');yol.textContent=T('Taslak açılıyor…','Opening draft…')},400);
function taslakYolda(){return !(bos&&bos.hidden)&&/[?&](taslak|draft)=/.test(location.search)&&!(uyari&&!uyari.hidden)&&performance.now()-geldi<12000||sonYolda()}
/* bu tarayıcıda son sonuç kayıtlıysa kabuk onu geri getirir (studyo-kabuk.js sonOku ile aynı koşul) */
function sonYolda(){if(VID||bos&&bos.hidden||performance.now()-geldi>3000)return false;try{var k=JSON.parse(localStorage.getItem('studyo-son-carousel')||'null'),y=k?Date.now()-k.ts:0;return !!k&&k.v===1&&y<=2592e5&&y>=-6e4&&k.lang===(EN?'en':'tr')&&!!k.r&&!!(k.r.drafts||[]).length}catch(e){return false}}
function goster(){if(taslakYolda())return void setTimeout(goster,150);S.setAttribute('data-hazir','');if(!(bos&&bos.hidden)&&kendi())oynat(true)}
/* sayfa betikleri son sonucu DOMContentLoaded'a dek geri yükler: örnek ondan önce açılmaz */
if(document.readyState==='complete')goster();else document.addEventListener('DOMContentLoaded',function(){setTimeout(goster,0)});
})();
