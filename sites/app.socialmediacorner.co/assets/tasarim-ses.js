/* Marka sesi · canlı örnek: aynı duyuru, seçilen tonla. Hazır metin; AI ve sunucu çağrısı yok, hak harcanmaz. Form ve kayıt hesap-kurulum.js'te;
   bu dosya yalnız okur: #ozet her yeniden çizildiğinde (ton, örnek, kelime, sektör, yükleme) sahneyi ve özet ayrıntısını tamamlar.
   1 ton: üç cümle o tonda. 2 ton: giriş ve kapanış ilk, gövde ikinci tonda. 3 ton: her cümle bir tonda. */
(function(){
'use strict';
var d=document,EN=(d.documentElement.lang||'tr').slice(0,2)==='en';
function T(a,b){return EN?b:a}
var KONU={tech:['Yeni sürüm','The new release'],ecom:['Yeni koleksiyon','The new collection'],health:['Yeni randevu sayfası','The new booking page'],edu:['Yeni eğitim programı','The new course programme'],
fin:['Yeni başvuru ekranı','The new application page'],estate:['Yeni projenin sayfası','The new project page'],food:['Yeni menü','The new menu'],travel:['Yeni sezon programı','The new season programme'],
industry:['Yeni ürün kataloğu','The new product catalogue'],services:['Yeni danışmanlık paketi','The new advisory package'],agency:['Yeni hizmet paketi','The new service package']},GENEL=['Yeni sayfamız','Our new page'];
var TON={
samimi:[['Selam! {k} sonunda hazır.','Hi there! {k} is finally ready.'],['Hazırlarken en çok sizin sorularınızı dinledik; aklınıza takılan ne varsa içinde bulacaksınız.','We listened to your questions while making it, so the answers you need are inside.'],['Bir göz atın, ne düşündüğünüzü bize de yazın.','Take a look and tell us what you think.']],
kurumsal:[['{k} kullanıma açılmıştır.','{k} is now available.'],['Çalışma, müşterilerimizden gelen talepler doğrultusunda hazırlanmıştır.','It was prepared in line with requests from our customers.'],['Ayrıntılı bilgiye web sitemizden ulaşabilirsiniz.','Further details are available on our website.']],
esprili:[['{k} hazır. Ekip artık uyuyabilir.','{k} is ready. The team may now sleep.'],['Kaç taslak çöpe gitti, sormayın; kazanan bu oldu.','Don’t ask how many drafts we binned; this one won.'],['Beğenirseniz bize yazın. Beğenmezseniz de bize yazın.','If you like it, tell us. If you don’t, also tell us.']],
ogretici:[['{k} hazır. Peki nereden başlamalı?','{k} is ready. So where do you start?'],['Önce ihtiyacınızı yazın, sonra seçenekleri karşılaştırın, en son karar verin.','Write down what you need, compare the options, then decide.'],['Bu sırayı kaydedin; seçim yaparken işinize yarar.','Save this order; it helps when you choose.']],
ilham:[['{k} küçük bir fikirle başladı.','{k} started as a small idea.'],['Her adımda biraz daha iyisini aradık ve vazgeçmedik.','We looked for something better at every step and kept going.'],['Sizin ertelediğiniz fikir hangisi? İlk adımı bugün atın.','Which idea have you been putting off? Take the first step today.']],
net:[['{k} hazır.','{k} is ready.'],['Daha az adım, daha hızlı seçim.','Fewer steps, faster choices.'],['Web sitemizde.','On our website.']],
veri:[['{k} hazır: 3 seçenek, 1 sayfa.','{k} is ready: 3 options, 1 page.'],['120 soruyu inceledik; 90’ı aynı konudaydı, oradan başladık.','We reviewed 120 questions; 90 were on one topic, so we started there.'],['Tüm rakamlar web sitemizde.','All the figures are on our website.']]};
var DUZ=['{k} hazır. Ayrıntılar web sitemizde.','{k} is ready. Details are on our website.'];
var UC=[['samimi',T('Samimi','Friendly')],['kurumsal',T('Kurumsal','Corporate')],['net',T('Net ve kısa','Short and clear')]];
function el(t,c,m){var e=d.createElement(t);if(c)e.className=c;if(m!=null)e.textContent=m;return e}
function cumle(x,k){return x[EN?1:0].replace('{k}',k)}
function yazi(tn,k){var n=tn.length;return [0,1,2].map(function(i){return cumle(TON[tn[i%n]][i],k)})}
var form=d.getElementById('f-kurulum'),kap=d.getElementById('se-metin'),ozet=d.getElementById('ozet'),duyuru=d.getElementById('se-duyuru');
if(!form||!kap||!ozet)return;
var ilk=form.querySelector('fieldset[data-panel="1"]'),sektor=d.getElementById('sektor'),sira=false,iste=false;
/* yükleme çubukları HTML'dedir; oturum düşüp yeniden yüklenirken eski metin silinir, aynı çubuklar geri gelir */
var ISKELET=kap.firstElementChild?kap.firstElementChild.cloneNode(true):null;
function mesgul(){return !!ilk&&ilk.getAttribute('aria-busy')==='true'}
function tonlar(){return [].slice.call(form.querySelectorAll('input[name="tone"]:checked')).filter(function(x){return TON[x.value]})}
function ad(x){var l=form.querySelector('label[for="'+x.id+'"]');return l?l.textContent.trim():x.value}
function kisalt(s,n){s=String(s||'').replace(/\s+/g,' ').trim();if(s.length<=n)return s;var k=s.slice(0,n+1),b=k.lastIndexOf(' ');return (b>n/2?k.slice(0,b):s.slice(0,n)).replace(/[\s.,;:!?…-]+$/,'')+'…'}
function bosalt(){
  kap.removeAttribute('data-iz');kap.textContent='';if(ISKELET)kap.appendChild(ISKELET.cloneNode(true));kap.setAttribute('aria-busy','true');
  [].forEach.call(ozet.querySelectorAll('dd'),function(x){x.textContent='';x.appendChild(el('i','se-cubuk'))});if(duyuru)duyuru.textContent='';
}
function sahne(){
  var s=sektor?sektor.value:'',sec=tonlar(),tn=sec.map(function(x){return x.value}),adlar=sec.map(ad),iz=s+'|'+tn.join(),k=(KONU[s]||GENEL)[EN?1:0];
  kap.removeAttribute('aria-busy');if(kap.getAttribute('data-iz')===iz)return '';
  kap.setAttribute('data-iz',iz);kap.textContent='';var g=el('div','se-kagit');kap.appendChild(g);
  if(!tn.length){
    /* henüz ton yok: aynı haber üç tonda yan yana okunur */
    var a=el('p','se-kagit__a',T('Aynı haber, üç farklı ton.','Same news, three tones.'));a.appendChild(el('span','se-gerisi',T(' Sen seçince burada yalnız seninki kalır.',' Once you choose, only yours stays here.')));g.appendChild(a);
    var u=el('ul','se-uc');UC.forEach(function(x){var li=el('li'),c=yazi([x[0]],k),p=el('p','se-uc__m',c[0]);p.appendChild(el('span','se-gerisi',' '+c.slice(1).join(' ')));
      li.appendChild(el('p','se-uc__a',x[1]));li.appendChild(p);u.appendChild(li)});
    g.appendChild(u);
    return T('Örnek metin değişti: ton seçili değil, üç farklı ton yan yana.','Sample text changed: no tone selected, three tones side by side.')}
  var p=yazi(tn,k);
  g.appendChild(el('p','se-kagit__a',T('Örnek Marka','Sample Brand')+' · '+adlar.join(', ')));
  p.forEach(function(x,i){var q=el('p','se-kagit__m',x);if(tn.length>1){q.appendChild(d.createTextNode(' '));q.appendChild(el('span','se-kagit__k',adlar[i%tn.length]))}g.appendChild(q)});
  var z=el('div','se-duz');z.appendChild(el('p','se-duz__a',T('Ton seçmeseydin','Without a tone')));z.appendChild(el('p','se-duz__m',cumle(DUZ,k)));g.appendChild(z);
  return T('Örnek metin değişti: ','Sample text changed: ')+adlar.join(', ')+'. '+p[0];
}
/* özet: sayının altında ne olduğu da okunur (ilk örnek gönderinin başı, yasaklı kelimelerin kendisi) */
function ayrinti(){
  var dd=ozet.querySelectorAll('dd');if(dd.length<4||dd[2].querySelector('.se-ek')||dd[3].querySelector('.se-ek'))return;
  var o=[].slice.call(form.querySelectorAll('textarea[name="sample"]')).map(function(x){return x.value.trim()}).filter(Boolean)[0];
  if(o)dd[2].appendChild(el('span','se-ek','“'+kisalt(o,56)+'”'));
  var kl=[].slice.call(d.querySelectorAll('#kelimeler li.kelime>span')).map(function(x){return x.textContent.trim()}).filter(Boolean);
  if(kl.length){var e=el('span','se-ek');kl.slice(0,4).forEach(function(x,i){if(i)e.appendChild(d.createTextNode(', '));e.appendChild(el('s',null,kisalt(x,24)))});
    if(kl.length>4)e.appendChild(d.createTextNode(T(' ve '+(kl.length-4)+' kelime daha',' and '+(kl.length-4)+' more')));dd[3].appendChild(e)}
}
function ciz(){
  sira=false;var soyle=iste;iste=false;if(mesgul()){bosalt();return}
  var m=sahne();ayrinti();if(soyle&&m&&duyuru)duyuru.textContent=m;
}
function planla(){if(sira)return;sira=true;Promise.resolve().then(ciz)}
/* duyuru yalnız kullanıcı ton ya da sektör değiştirince; yükleme sessiz. Sınırı aşan dördüncü ton geri alınır: iz değişmediği için duyuru da çıkmaz */
form.addEventListener('change',function(e){var x=e.target;if(x===sektor||x.name==='tone'){iste=true;planla()}});
new MutationObserver(planla).observe(ozet,{childList:true});
if(ilk)new MutationObserver(planla).observe(ilk,{attributes:true,attributeFilter:['aria-busy']});
planla();
})();
