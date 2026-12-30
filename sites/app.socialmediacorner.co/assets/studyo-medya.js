/* Stüdyo · Video / Görsel (A8-S2): /gen/video taslağını (sahneler + açıklama) alır.
   Mod #studyo-medya[data-mod] özniteliğinden okunur: video → kind 'video' (15/30/60 sn), gorsel → kind 'carousel' (5/7/10 slayt).
   gkux14 (Y4, O1): karusel kipinde terim "slayt" (yedek görünüm, yükleme adımları, kopyalama bildirimi); Video'da "sahne" kalır.
   S3b sözleşmesi: her yeni taslakta #studyo-medya üzerinde iptal edilebilir 'studyo:taslak' olayı (bubbles) atılır:
     detail = {kind, mod, draft:{angle,title,scenes:[{text,sub,secs}],caption}, body:{…istek}, lang:'tr'|'en', marka:{name}}
   Dinleyici e.preventDefault() derse yedek sahne listesi çizilmez; dinleyici yoksa ya da iptal etmezse
   #sb-yer içine sade bir sahne listesi + açıklama çizilir. Son taslak Studyo.medya.taslak'ta durur.
   C1: detail.geri=true → kabuk son taslağı geri yüklüyor (goster(r,q,{geri:true})); ardından cfg.sonVer(media) kayıtlı
   kurguyu (studyo-kurgu.js S.medya.sonVer) uygular. cfg.sonAl() kaydedilecek medyayı verir. Taslak no: Studyo.medya.taslakId.
   gkux16 (K1): Görsel'de formun başında kit ck-seg "Biçim: Karusel (5–10 slayt) | Tek görsel" (#gs-bicim). Tek kaynak length radyosu:
   "Tek görsel" gizli #u-1'i (value "1") seçer, "Karusel" son seçilen slayt sayısına (yoksa 7) döner; kabuk length'i, taslak kaydı (q.length,
   sunucu meta.length) ve Geçmiş'ten açılış (formMeta) bu radyoyla çalışır. Seçim değişince "Slayt sayısı" gizlenir, alt başlık, alan adı,
   ipucu, düğme ve boş durum metni tekile döner (asıl metinler HTML'den okunur, EN/TR sayfanın kendi metni). Sonuç başlığı formdan değil
   sonucun isteğinden (q.length) yazılır: biçim sonradan değişse de ekrandaki taslağı anlatır. Hak, bedel ve kota metinleri aynen. */
(function(){'use strict';
var S=window.Studyo;if(!S)return;
var T=S.T,$=S.$,el=S.el,d=document,EN=S.dil()==='en';
var kok=$('#studyo-medya'),MOD=kok&&kok.getAttribute('data-mod')==='gorsel'?'gorsel':'video',KIND=MOD==='gorsel'?'carousel':'video';
var api={mod:MOD,kind:KIND,taslak:null,govde:null,ciz:yedekCiz};
S.medya=api;

function not(m,tur){var n=$('#cubuk-not');if(!n)return;n.textContent=m||'';n.className='st-cubuk-not not'+(m&&tur?' not-'+tur:'')}
function temizle(x){
  var sc=Array.isArray(x.scenes)?x.scenes:[];
  return {angle:String(x.angle||KIND),title:String(x.title||'').trim(),caption:String(x.caption||'').trim(),
    scenes:sc.map(function(s){s=s||{};var o={text:String(s.text||'').trim(),sub:String(s.sub||'').trim(),secs:Math.max(0,Number(s.secs)||0)};
      /* K3: kutuphane:true yanıtında sahnenin kütüphane görseli (yalnız pozitif tam sayı) */
      var v=s.varlik_id;if(typeof v==='number'&&Number.isSafeInteger(v)&&v>0)o.varlik_id=v;return o}).filter(function(s){return s.text||s.sub})};
}
/* K3 (21.12): "Kütüphanemi kullan" — yalnız /gen/quota kutuphane:true iken (hak-cip.js smcHak.kutuphane) #gorsel-secim'e eklenir;
   işaretliyse /gen/video gövdesine kutuphane:true. Bayrak kapalıyken form ve gövde aynen. */
function kutAcik(){var h=window.smcHak;return !!(h&&h.kutuphane&&h.kutuphane.acik===true)}
var KUT=null;
function kutSira(){
  var fs=$('#gorsel-secim');if(!fs)return;
  if(!kutAcik()){if(KUT){KUT.hidden=true;var c=KUT.querySelector('input');if(c)c.checked=false}return}
  if(KUT){KUT.hidden=false;return}
  KUT=el('div','st-kut-sira');
  var sp=el('span','cip'),cb=el('input');cb.type='checkbox';cb.id='st-kutuphane';
  var lb=el('label',null,T('Kütüphanemi kullan','Use my library'));lb.htmlFor='st-kutuphane';
  lb.appendChild(el('small',null,T('Taslak sahnelerinde kendi görsellerin öncelikli','Your own images come first in draft scenes')));
  sp.appendChild(cb);sp.appendChild(lb);KUT.appendChild(sp);
  var not=fs.querySelector('#gorsel-not');if(not&&not.parentNode===fs)fs.insertBefore(KUT,not);else fs.appendChild(KUT);
}
function kutIste(){var c=KUT&&!KUT.hidden&&kutAcik()&&KUT.querySelector('#st-kutuphane');return !!(c&&c.checked)}
d.addEventListener('smc:kutuphane',kutSira);
kutSira();

/* ---- gkux16 (K1): Biçim seçimi (yalnız Görsel) ---- */
var form=$('#form'),BIC=MOD==='gorsel'?$('#gs-bicim'):null,TEK_R=BIC&&form?$('#u-1',form):null,KAR_SON='',bicimSessiz=false;
if(!TEK_R)BIC=null;
function tekMi(q){return String(q&&q.length!=null?q.length:'')==='1'}
function tekSecili(){return !!(TEK_R&&TEK_R.checked)}
/* [seçici, öznitelik ('' = metin), tek görsel metni]; asıl (karusel) metin ilk yazımda öğeden saklanır */
var BICIM_METIN=[
  ['#gs-alt','',T('Konunu yaz; görseli ve gönderi açıklamasını biz yazalım. Görsel tek PNG olarak iner.','Describe your topic; we write the image and the caption. It downloads as a single PNG.')],
  ['#gs-konu-ad','',T('Görsel ne anlatsın?','What should the image say?')],
  ['#gs-konu-ipucu','',T('Tek bir ipucu, rakam ya da duyuru iyi çalışır.','A single tip, figure or announcement works well.')],
  ['#konu','placeholder',T('Örn. İlk kez ev alacaklar için en önemli tek ipucu','E.g. The one tip every first-time home buyer needs')],
  ['#gs-gorsel-ad','',T('Arka plan','Background')],
  ['#gs-uret-ad','',T('Görsel yaz','Write image')],
  ['#gs-bos-h','',T('Görselin burada kurulur','Your image takes shape here')],
  ['#gs-bos-p','',T('Konunu yaz; görselin metnini ve gönderi açıklamasını hazırlarız.','Type your topic; we write the image text, plus the post caption.')],
  /* boş durum örneği (studyo-kurgu-ek.js ornekKur, DOMContentLoaded'da kurulur; load'da yeniden yazılır) */
  ['#d-bos .kr-ornek-alt>span','',T('Görselin böyle görünür','Your image looks like this')]
],ASIL={};
/* gk2ux1: tek görselde örnek konular da tek fikirlik (form şeridi + tuval listesi, aynı sıra) */
[T('Sepet terkini azaltan tek ipucu','One tip to cut cart abandonment'),T('Bütçede ilk kural: önce birikim','Budget rule one: save first'),T('Masa başında 30 dakikada bir kalk','Get up from your desk every 30 minutes')].forEach(function(t,i){
  var s='#form .gs-ornek-kay>button:nth-of-type('+(i+1)+')',l='#d-bos .st-ornek:nth-of-type('+(i+1)+')';
  BICIM_METIN.push([s,'data-konu',t],[s,'',t],[l,'data-konu',t],[l+'>span','',t])});
/* gk2ux1: konu bir örneğin kendisiyse o örnek seçili (aria-pressed; şerit bu sayede kalır, studyo-gorsel.css); sayaç %80'den (240) sonra görünür.
   Kabuk #konu-sayac'ı her değişimde (yazma, örnek, aktarım, geri yükleme) yeniden yazar; gözlemci yeter (#konu-hata'nın hidden'ı ayrıca).
   Açıklama yalnız görünen parçaları okutur: hata varken ipucu, eşikten önce sayaç aria-describedby'da değil. */
function konuDurum(){
  var k=$('#konu'),sy=$('#konu-sayac'),h=$('#konu-hata');if(!k)return;var v=k.value.trim(),cok=v.length>=240,hata=!!h&&!h.hidden;
  Array.prototype.forEach.call(d.querySelectorAll('#form .gs-ornek-kay>button,#d-bos .st-ornek'),function(b){b.setAttribute('aria-pressed',v&&b.getAttribute('data-konu')===v?'true':'false')});
  if(sy&&sy.parentNode)sy.parentNode.toggleAttribute('data-sayac',cok);
  var l=[];if(!hata&&!cok)l.push('gs-konu-ipucu');if(cok)l.push('konu-sayac');if(hata)l.push('konu-hata');
  if(k.getAttribute('aria-describedby')!==l.join(' '))k.setAttribute('aria-describedby',l.join(' '));
}
/* gk2ux1: biçim değişince konu eski biçimin örneğiyse aynı sıradaki yeni örnek yazılır; elle yazılan ya da taslağı ekranda olan konuya dokunulmaz */
var ornekDegisti=false;
function ornekSira(){var k=$('#konu'),v=k?k.value.trim():'',n=-1;if(v)Array.prototype.forEach.call(d.querySelectorAll('#form .gs-ornek-kay>button'),function(b,i){if(b.getAttribute('data-konu')===v)n=i});return n}
function ornekEsle(i){
  if(i<0||bicimSessiz||d.body.getAttribute('data-kip')==='kompakt')return;
  var k=$('#konu'),b=d.querySelectorAll('#form .gs-ornek-kay>button')[i],y=b&&b.getAttribute('data-konu');if(!y||y===k.value.trim())return;
  k.value=y;ornekDegisti=true;k.dispatchEvent(new Event('input',{bubbles:true}));
}
function metinYaz(liste,tek){liste.forEach(function(m){var e=$(m[0]);if(!e)return;var k=m[0]+'|'+m[1],v=m[1]?e.getAttribute(m[1]):e.textContent;
  if(!(k in ASIL))ASIL[k]=v;var y=tek?m[2]:ASIL[k];if(v===y)return;if(m[1])e.setAttribute(m[1],y);else e.textContent=y})}
/* formdaki seçimi (length radyosu) segmente, "Slayt sayısı"na ve metinlere yansıtır; form change ve açılışta */
function bicimYaz(){
  if(!BIC)return;var tek=tekSecili(),dv=tek?'tek':'karusel';
  if(typeof BIC.ckSec==='function')BIC.ckSec(dv);
  else Array.prototype.forEach.call(BIC.querySelectorAll('[role="radio"]'),function(b){var bu=b.getAttribute('data-deger')===dv;b.setAttribute('aria-checked',bu?'true':'false');b.tabIndex=bu?0:-1});
  var fs=$('#gs-uzunluk');if(fs)fs.hidden=tek;
  /* boş durum örneğinin arkasındaki karusel yığını (hayalet kartlar) tek görselde çizilmez: studyo-gorsel.css #d-bos[data-bicim=tek] */
  var bos=$('#d-bos');if(bos){if(tek)bos.setAttribute('data-bicim','tek');else bos.removeAttribute('data-bicim')}
  var sira=ornekSira();metinYaz(BICIM_METIN,tek);ornekEsle(sira);konuDurum();
  /* kvux2 AK-C2: #gs-uret-ad biçimin adını aldı; sonuç ekrandaysa kabuk yine "Yeniden üret" yazar, sonuç kalkınca bu ad döner */
  if(typeof S.uretEtiket==='function')S.uretEtiket();
}
/* kullanıcı seçimi: radyoyu değiştirir ve form change atar (kabuk brif + "Ayarları değiştirdin" + bicimYaz aynı olaydan) */
function bicimSec(dv){
  if(!BIC)return;var tek=dv==='tek';if(tek===tekSecili()){bicimYaz();return}
  if(tek){var c=$('input[name="length"]:checked',form);if(c&&c!==TEK_R)KAR_SON=c.value;TEK_R.checked=true}
  else{var r=KAR_SON&&$('input[name="length"][value="'+KAR_SON+'"]',form);if(!r||r===TEK_R||r.disabled)r=$('#u-7',form)||$('input[name="length"]:not(#u-1)',form);if(r)r.checked=true}
  ornekDegisti=false;try{form.dispatchEvent(new Event('change',{bubbles:true}))}catch(e){bicimYaz()}
  /* inceleme 7: alan kalkıp geldiği için tek seferlik duyuru (yalnız kullanıcı seçiminde; geri yüklemede sessiz) */
  if(!bicimSessiz&&typeof S.durum==='function')S.durum((tek?T('Tek görsel: slayt sayısı gerekmez.','Single image: no slide count needed.'):T('Karusel: slayt sayısını seçebilirsin.','Carousel: you can pick the number of slides.'))+(ornekDegisti?T(' Örnek konu da değişti.',' The sample topic changed too.'):''))
}
/* geri yüklenen (yerel son taslak) sonucun biçimi formda da seçilir: çekmecedeki form ekrandaki taslakla aynı kipte açılır */
function bicimUygula(q){
  if(!BIC||!q||q.length==null)return;var tek=tekMi(q);if(tek===tekSecili())return;
  bicimSessiz=true;try{if(tek){bicimSec('tek');return}
  var r=$('input[name="length"][value="'+String(q.length)+'"]',form);if(r&&!r.disabled&&r.getAttribute('aria-disabled')!=='true'){KAR_SON=r.value}bicimSec('karusel')}finally{bicimSessiz=false}}
/* sonuç başlığı ve bölge adı ekrandaki sonucun biçimini söyler */
var SONUC_METIN=[['#sonuc-baslik','',T('Görsel taslağın','Your image draft')],['#studyo-medya','aria-label',T('Görsel taslağı','Image draft')]];
function sonucBicim(q){if(MOD==='gorsel')metinYaz(SONUC_METIN,tekMi(q))}
if(BIC){
  BIC.addEventListener('ck-secim',function(e){bicimSec(e.detail&&e.detail.deger)});
  /* kit yüklenmediyse (segment bağlanmadı) tıklama yine çalışır */
  BIC.addEventListener('click',function(e){if(typeof BIC.ckSec==='function')return;var b=e.target.closest('[role="radio"]');if(b&&BIC.contains(b))bicimSec(b.getAttribute('data-deger'))});
  form.addEventListener('change',bicimYaz);
  if($('#konu-sayac')&&window.MutationObserver)new MutationObserver(konuDurum).observe($('#konu-sayac'),{childList:true,characterData:true,subtree:true});
  if($('#konu-hata')&&window.MutationObserver)new MutationObserver(konuDurum).observe($('#konu-hata'),{attributes:true,attributeFilter:['hidden']});
  bicimYaz();
  window.addEventListener('load',bicimYaz);
  formKatla();
}
/* gk2ux4 (9.1): <1024'te hak duvarı varken dolduramadığın form tek satıra iner: "Konun duruyor: …" + "Formu göster". Satır formun dışında durur
   (form duvarda inert). Görünürlük CSS'te (duvarla aynı karede, studyo-gorsel.css 3d); burada yalnız metin ve aç/kapa durumu.
   Açılan form duvarda kilitli (inert) kalır; düğmenin açıklaması nedenini söyler: duvar başlığı */
function formKatla(){
  var iz=form&&form.parentNode,du=$('#d-duvar'),ko=$('#konu');
  if(!iz||!iz.classList.contains('st-izgara')||!du||!ko||!window.MutationObserver)return;
  var sat=el('div','gk-konu-satir'),me=el('p','gk-konu-metin'),dg=el('button','btn btn-cizgi btn-kucuk gk-konu-ac');
  dg.type='button';dg.setAttribute('aria-controls','form');dg.setAttribute('aria-describedby','duvar-baslik');
  function yaz(){
    var a=iz.hasAttribute('data-form-acik'),k=ko.value.replace(/\s+/g,' ').trim();
    me.textContent=k?T('Konun duruyor: ','Your topic: ')+k:T('Konu formu burada duruyor.','Your topic form is right here.');
    dg.textContent=a?T('Formu gizle','Hide form'):T('Formu göster','Show form');
    dg.setAttribute('aria-expanded',a?'true':'false');
  }
  dg.addEventListener('click',function(){iz.toggleAttribute('data-form-acik');yaz()});
  sat.appendChild(me);sat.appendChild(dg);iz.insertBefore(sat,form);yaz();
  new MutationObserver(function(){
    if(du.hidden){iz.removeAttribute('data-form-acik');if(document.activeElement===dg)ko.focus()}
    yaz();
  }).observe(du,{attributes:true,attributeFilter:['hidden']});
  ko.addEventListener('input',yaz);
  /* konu programla da yazılır (örnek, aktarım, geri yükleme): kabuk her değişimde sayacı yeniler */
  var sy=$('#konu-sayac');if(sy)new MutationObserver(yaz).observe(sy,{childList:true,characterData:true,subtree:true});
}

/* ---- kv2ux3: Kısa video formu (yalnız Video) ---- */
if(MOD==='video'&&form&&window.MutationObserver)videoForm();
function videoForm(){
  var ko=$('#konu'),sy=$('#konu-sayac'),iz=form.parentNode,no=$('#gorsel-not'),ad=null,ozu=null;if(!ko)return;
  /* bas 6.2: dar ekranda duvar varken formun yerine geçen satır; görünürlüğü CSS verir (duvarla aynı karede), burada metin; konu boşsa yalnız ayarlar */
  if(iz&&iz.classList.contains('st-izgara')&&$('#d-duvar')){
    var sat=el('p','vd-konu-satir');ad=el('b');ozu=el('span');sat.appendChild(ad);sat.appendChild(ozu);iz.insertBefore(sat,form)}
  /* bas 2.1: konu bir örneğin kendisiyse o örnek seçili (aria-pressed); CSS şeridi bununla açık tutar, kendi cümlende örnekler çekilir */
  function konuYaz(){
    var v=ko.value.replace(/\s+/g,' ').trim();
    Array.prototype.forEach.call(d.querySelectorAll('#form .vd-ornek-kay>button,#d-bos .st-ornek'),function(b){b.setAttribute('aria-pressed',v&&b.getAttribute('data-konu')===v?'true':'false')});
    if(ozu){ad.textContent=v?T('Konun ve ayarların duruyor','Your topic and settings are still here'):T('Ayarların duruyor','Your settings are still here');ozu.textContent=v?' · '+v:''}
  }
  /* bas 1.6: Görselsiz seçiliyken kartın kendi alt satırını yineleyen cümle yazılmaz; plan bilgisi kalır, kalan yoksa satır gizli.
     Metni motor yazar (studyo-kurgu.js gNotYaz); kilit, bekleme, hata ve Görselli/Videolu notları aynen */
  var FAZLA=T('Sahneler yalnız metin ve renkle hazırlanır. Görsel istersen “Görselli”yi seç.','Scenes use text and color only. Pick “With images” if you want photos.');
  function notYaz(){
    var t=no.textContent;if(t.indexOf(FAZLA)===0){t=t.slice(FAZLA.length).trim();no.textContent=t}
    if(no.hidden!==!t)no.hidden=!t;
  }
  konuYaz();ko.addEventListener('input',konuYaz);
  if(sy)new MutationObserver(konuYaz).observe(sy,{childList:true,characterData:true,subtree:true});
  if(no){notYaz();new MutationObserver(notYaz).observe(no,{childList:true,characterData:true,subtree:true})}
}

/* ---- yedek görünüm: S3b motoru devralmazsa ---- */
function yedekCiz(t){
  var y=$('#sb-yer');if(!y)return;y.textContent='';y.hidden=false;
  var toplam=t.scenes.reduce(function(a,s){return a+s.secs},0);
  var oz=el('p','sb-ozet');
  oz.appendChild(el('span',null,KIND==='video'?T(t.scenes.length+' sahne',t.scenes.length+(t.scenes.length===1?' scene':' scenes')):T(t.scenes.length+' slayt',t.scenes.length+(t.scenes.length===1?' slide':' slides'))));
  if(KIND==='video'&&toplam)oz.appendChild(el('span',null,T('toplam ~'+toplam+' sn','~'+toplam+' s total')));
  oz.appendChild(el('span',null,yedekOran()));
  y.appendChild(oz);
  if(t.title){var h=el('h3','sb-baslik',t.title);y.appendChild(h)}
  var ol=el('ol','sb-sahneler');ol.setAttribute('aria-label',KIND==='video'?T('Sahneler','Scenes'):T('Slaytlar','Slides'));
  t.scenes.forEach(function(s,i){
    var li=el('li','sb-sahne');
    li.appendChild(el('span','sb-no',(KIND==='video'?T('Sahne ','Scene '):T('Slayt ','Slide '))+(i+1)));
    if(KIND==='video'&&s.secs){var su=el('span','sb-sure',s.secs+T(' sn',' s'));li.appendChild(su)}
    li.appendChild(el('p','sb-metin',s.text));
    if(s.sub)li.appendChild(el('p','sb-alt',s.sub));
    ol.appendChild(li);
  });
  y.appendChild(ol);
  if(t.caption){
    var ac=el('section','sb-aciklama');ac.setAttribute('aria-labelledby','sb-aciklama-h');
    var hh=el('h3',null,T('Gönderi açıklaması','Post caption'));hh.id='sb-aciklama-h';ac.appendChild(hh);
    var p=el('p',null,t.caption);p.setAttribute('data-sabit','');ac.appendChild(p);
    y.appendChild(ac);
  }
}

/* yedek görünümde oran: kurgunun tercihi (smc-kurgu-<mod>), yoksa türün varsayılanı */
function yedekOran(){
  var a='';try{var x=JSON.parse(S.depo('smc-kurgu-'+MOD)||'{}');a=x&&typeof x.aspect==='string'?x.aspect:''}catch(e){}
  return ['9:16','1:1','4:5','16:9'].indexOf(a)>=0?a:(KIND==='video'?'9:16':'4:5');
}
function kopya(metin,okM){
  if(!metin)return;
  S.kopyala(metin,function(){not(okM,'ok');S.toast(okM);S.olay('copy_ok')},function(){var h=T('Kopyalanamadı; metni seçip elle kopyala.','Couldn’t copy; select the text and copy it by hand.');not(h,'hata');S.toast(h);S.olay('copy_fb')});
}
function sahneMetni(t){return t.scenes.map(function(s,i){return (i+1)+'. '+s.text+(s.sub?'\n   '+s.sub:'')}).join('\n')}
/* gkux1 (D1, D2): Geçmiş'ten ?taslak= açılışı. Sunucu karuseli de videoyu da 'video' satırına yazar, ayrım meta.kind. Bu sayfanın
   türü değilse null döner (kabuk "başka araç" notunu verir); kind'sız eski video satırı Video sayfasınındır (smc-hesap.js studyoHref
   ile aynı). Sahneler önce kayıtlı kurgudan (meta.media.scenes), yoksa gövdeden çözülür: sunucunun taslak gövdesi = sahne satırları
   + ilk "\n\n" + açıklama; satırdaki ilk " — " metni alt satırdan ayırır. Gövdede süre yok: Video'da seçilen süre
   (meta.length 15/30/60) sahnelere bölünür. Sahnesiz gövde null (kabuk "açılamadı" der). Medya kabukta meta.media ile sonVer'e gider. */
function taslakMeta(x){var m=x.meta;if(typeof m==='string'){try{m=JSON.parse(m)}catch(e){m=null}}return m&&typeof m==='object'&&!Array.isArray(m)?m:{}}
/* kvux8 (DG-D1): Geçmiş kopyası küçültülürken (studyo-kurgu.js medyaAl) düşen alt satırlar ve sondaki sahneler yalnız kayıttaki işaret
   (media.kesik) varken gövdeden tamamlanır: kesik.sub = alt satırı küçültmeyle boşalan sahne numaraları (1'den), kesik.sahne = kurgudaki sahne
   sayısı. Gövde hep üretimdeki ilk hâl, kurgu ise sahneyi silip ekleyip taşıyabilir: konuma güvenilmez. Listedeki boş alt satır yalnız sahne metni
   gövdedeki bir sahneyle birebir aynıysa (boşluklar tek; gövde satırı da öyle yazılır) o sahneden gelir; aynı metinli birden çok sahnenin alt satırı
   farklıysa ve konum da tutmuyorsa boş kalır. Sondan düşen sahneler yalnız gövde tam o kadar sahneyse ve tutulan sahnelerin metinleri gövdenin başıyla
   aynıysa gelir. Eşleşme yoksa eksik kalır (yanlış yazmaktansa boş). İşaretsiz kayıtta ya da listede olmayan boş alt satırda hiçbir şey gelmez:
   kullanıcının bilerek boşalttığı alt satır boş kalır. Aynı kural studyo-kurgu.js sonVer'de (kaynak taslak). */
function kesikTamamla(sc,kay,ks){
  if(!ks||typeof ks!=='object'||Array.isArray(ks)||!Array.isArray(kay)||!kay.length)return false;
  var n=Number(ks.sahne),n0=Number.isInteger(n)&&n>sc.length&&n<=30?n:sc.length,deg=false,kul={},i,k;
  function tx(x){return x&&typeof x==='object'?String(x.text||'').replace(/\s+/g,' ').trim():''}
  (Array.isArray(ks.sub)?ks.sub:[]).forEach(function(no){var j=no-1,t,ad=[],s;
    if(!Number.isInteger(no)||j<0||j>=sc.length||sc[j].sub||!(t=tx(sc[j])))return;
    for(i=0;i<kay.length;i++)if(!kul[i]&&kay[i]&&kay[i].sub&&tx(kay[i])===t)ad.push(i);
    s=ad.indexOf(j)>=0?j:ad[0];
    if(s==null||(s!==j&&ad.some(function(x){return String(kay[x].sub)!==String(kay[s].sub)})))return;
    kul[s]=1;sc[j].sub=String(kay[s].sub);deg=true});
  if(n0>sc.length&&kay.length===n0&&sc.every(function(x,j){return tx(x)===tx(kay[j])}))
    for(i=sc.length;i<n0;i++){k=kay[i];if(!k||typeof k!=='object'||!(k.text||k.sub))break;sc.push({text:String(k.text||''),sub:String(k.sub||''),secs:Math.max(0,Number(k.secs)||0)});deg=true}
  return deg}
/* gövdeden gelen sahnenin süresi yok: seçilen sürenin (15/30/60) kalanı yarım saniyelik adımlarla onlara bölünür (artan adım baştakilere,
   toplam tam seçilen süre); kalan yetmezse ya da süre bilinmiyorsa kayıttaki sahnelerin ortalaması. Hiç süre yoksa aşağıdaki eşit bölme (eski yol). */
function sureDoldur(sc,len){var z=sc.filter(function(s){return !(s.secs>0)});if(!z.length||z.length===sc.length)return;
  var top=sc.reduce(function(a,s){return a+(s.secs>0?s.secs:0)},0),kal=len===15||len===30||len===60?len-top:0,ad,taban,art;
  if(kal>=z.length*0.5){ad=Math.round(kal*2);taban=Math.floor(ad/z.length);art=ad-taban*z.length;z.forEach(function(s,j){s.secs=(taban+(j<art?1:0))/2});return}
  var bir=Math.max(0.5,Math.round(top/(sc.length-z.length)*2)/2);z.forEach(function(s){s.secs=bir})}
function taslakCevir(x){
  if(!x||x.platform!=='video'||typeof x.body!=='string')return null;
  var m=taslakMeta(x),kd=typeof m.kind==='string'?m.kind:'';
  if(kd!==KIND&&!(KIND==='video'&&!kd))return null;
  var md=m.media&&typeof m.media==='object'&&!Array.isArray(m.media)?m.media:null,b=x.body.replace(/\r\n?/g,'\n'),i=b.indexOf('\n\n');
  var bas=i>=0?b.slice(0,i):b,cap=i>=0?b.slice(i+2).trim():'',sc;
  var gv=bas.split('\n').map(function(l){var j=l.indexOf(' — ');return j>=0?{text:l.slice(0,j),sub:l.slice(j+3),secs:0}:{text:l,sub:'',secs:0}});
  if(md&&Array.isArray(md.scenes)&&md.scenes.length){
    sc=md.scenes.map(function(s){s=s&&typeof s==='object'?s:{};return {text:String(s.text||''),sub:String(s.sub||''),secs:Number(s.secs)||0}});
    if(kesikTamamla(sc,gv,md.kesik))sureDoldur(sc,Number(m.length))}
  else sc=gv;
  var t=temizle({angle:KIND,title:'',caption:cap||(md&&typeof md.caption==='string'?md.caption:''),scenes:sc});
  if(!t.scenes.length)return null;
  var len=Number(m.length);
  /* süre yarım saniyelik adımlarla bölünür (kurgu kis() de 0,5'e yuvarlar), artan adımlar baştaki sahnelere: toplam tam seçilen süre */
  if(KIND==='video'&&(len===15||len===30||len===60)&&!t.scenes.some(function(s){return s.secs>0})){var n=t.scenes.length,ad=len*2,taban=Math.floor(ad/n),art=ad-taban*n;
    t.scenes.forEach(function(s,j){s.secs=(taban+(j<art?1:0))/2})}
  return t;
}
function kur(){
  var ka=$('#sb-kopya-aciklama');if(ka)ka.addEventListener('click',function(){if(api.taslak)kopya(api.taslak.caption,T('Açıklama kopyalandı.','Caption copied.'))});
  var ks=$('#sb-kopya-sahne');if(ks)ks.addEventListener('click',function(){if(api.taslak)kopya(sahneMetni(api.taslak),KIND==='video'?T('Sahne metinleri kopyalandı.','Scene text copied.'):T('Slayt metinleri kopyalandı.','Slide text copied.'))});
}

var YUK_KAR=[[0,'Konunu okuyoruz…','Reading your topic…'],[5,'Slayt sırası planlanıyor…','Planning the slide order…'],[14,'Slayt metinleri yazılıyor…','Writing the slide text…'],[30,'Açıklama yazılıyor…','Writing the caption…'],[55,'Biraz uzun sürdü; hâlâ yazıyoruz…','Taking a bit longer; still writing…']],
  YUK_TEK=[[0,'Konunu okuyoruz…','Reading your topic…'],[5,'Kanca ve ana mesaj seçiliyor…','Picking the hook and main message…'],[14,'Görselin metni yazılıyor…','Writing the image text…'],[30,'Açıklama yazılıyor…','Writing the caption…'],[55,'Biraz uzun sürdü; hâlâ yazıyoruz…','Taking a bit longer; still writing…']],
  HAZIR_KAR=['Karusel taslağı hazır.','Carousel draft ready.'],HAZIR_TEK=['Görsel taslağı hazır.','Image draft ready.'];
var CFG={
  kind:KIND,yol:'/gen/video',ms:70000,sure:35,hedefMax:0,
  aktarim:MOD==='gorsel'?['studyo-kanca']:['studyo-konu'],
  sureMetin:['genelde 30–45 sn','usually 30–45 s'],
  hazirMetin:MOD==='gorsel'?HAZIR_KAR:['Video taslağı hazır.','Video draft ready.'],
  /* kvux2 AK-C2: sonuç varken çekmecedeki form düğmesi brifteki "Yeniden üret" ile aynı adı taşır (kabuk uretEtiket); bedel çipi aynen */
  uretSonuc:['Yeniden üret','Regenerate'],
  yuk:MOD==='gorsel'?YUK_KAR
    :[[0,'Konunu okuyoruz…','Reading your topic…'],[5,'Açılış kancası seçiliyor…','Picking the opening hook…'],[14,'Sahneler ve süreleri yazılıyor…','Writing the scenes and timings…'],[30,'Açıklama yazılıyor…','Writing the caption…'],[55,'Biraz uzun sürdü; hâlâ yazıyoruz…','Taking a bit longer; still writing…']],
  /* gkux16: yükleme adımları ve hazır duyurusu isteğin biçimine göre (kabuk yukle() bu gövdeyle okur; Tekrar dene aynı gövdeyle) */
  govde:function(q){q.kind=KIND;delete q.goal;if(kutIste())q.kutuphane=true;if(MOD==='gorsel'){var tk=tekMi(q);CFG.yuk=tk?YUK_TEK:YUK_KAR;CFG.hazirMetin=tk?HAZIR_TEK:HAZIR_KAR}},
  goster:function(r,q,o){
    var t=temizle(r.drafts[0]||{});api.taslak=t;api.govde=q;not('');
    sonucBicim(q);if(o&&o.geri)bicimUygula(q);
    api.taslakId=(r&&Array.isArray(r.draft_ids)&&r.draft_ids[0])||null;
    var ad=(window.SMCSes&&SMCSes.oku&&(SMCSes.oku()||{}).name)||'';
    var ev;try{ev=new CustomEvent('studyo:taslak',{bubbles:true,cancelable:true,detail:{kind:KIND,mod:MOD,draft:t,body:q,lang:S.dil(),marka:{name:ad},geri:!!(o&&o.geri)}})}catch(e){ev=null}
    var devraldi=false;if(ev&&kok)devraldi=!kok.dispatchEvent(ev);
    var y=$('#sb-yer');
    if(devraldi){if(y){y.textContent='';y.hidden=true}}else yedekCiz(t);
  },
  /* tek taslak (draft_ids[0]); Planla kuyrukta açıklamayı Instagram metni yapar (studyo-kuyruk.js taslakOn):
     meta.kind 'video' → medya türü Video (Reels), 'carousel' → Görsel */
  taslakId:function(ids){return ids[0]},
  /* gkux14 (AK-A5-3 "üç Planla"): Görsel ve Video'nun kendi Yayınla / Paylaş kartı var; kayıt satırında ikinci Planla yok (LinkedIn ile aynı) */
  kayitPlanla:false,
  taslakCevir:taslakCevir,
  /* C1·3: kabuk (B) son taslağı kaydederken/geri yüklerken; kurgu yoksa no-op */
  sonAl:function(o){return typeof api.sonAl==='function'?api.sonAl(o):null},
  sonVer:function(m){return typeof api.sonVer==='function'?api.sonVer(m):''},
  basla:kur
};
S.kaydet(CFG);
})();
