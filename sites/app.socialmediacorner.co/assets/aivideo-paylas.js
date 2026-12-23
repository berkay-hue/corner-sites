/* aivideo-paylas.js?v=f1 — SmcAvPaylas: AI Video "Paylaş veya planla" kartı (AX6, YOL av2ux A 8.1–8.3; eskiden aivideo.js içindeki PY).
   Kart artık HTML'de değil: kur() bölümü kurar, aivideo.js onu düzenleyicinin sağ sütununa, önizleme kartının hemen altına
   (kalite kontrolünden önce) koyar. Kartın 4 yolu tek role=group: "Videoyu indir" · "Şimdi yayınla" · "Planla" · "Hızlı paylaş".
   Kartta tek açıklama cümlesi (A 8.3): hazırda "İndir, şimdi yayınla ya da 6 güne kadar planla; önce video bu cihazda hazırlanır.",
   video hazırken "Videon hazır: …". Hesap bağlama satırı yalnız hesap bağlı değilken (GET /app/connections; Instagram, TikTok ya da
   YouTube 'connected' değilse; okunamazsa satır yok, sekmeye dönünce yeniden okunur); oturum yoksa giriş satırı (yeni sekmede).
   A 8.2: geçerli dışa aktarım varken yapışkan çubuk (SmcAvArayuz.cubuk) "Videoyu indir" + "Paylaş" olur: video() çubuğu indirme
   kipine alır; dışa aktarım başladıktan sonra proje değiştiyse (bayat) almaz; hazir()/bayat() çubuğu "Videoyu dışa aktar"a döndürür.
   kur({d, w, EN, AZ, jeton, api}) → { kok, bos(), hazir(dis), isliyor(), ilerle(y), video(o), altan(), git(), cubuk(cb), bayat() }
     hazir(dis): yollar doğrudan; seçilen yol (sec) dışa aktar düğmesine (dis) tıklar, dosya bitince o adım kendiliğinden açılır.
     video({url, ad, kur(host) → Promise<SmcYayin kartı|null> | null}): yollar + indirme bağlantısı + yayın kartı (kur yoksa uyarı).
     git(): kart görünür alana kayar ve başlığı odak alır (dışa aktarım bitince ve çubuktaki "Paylaş"ta).
   Yayın kartının içeriği ve sunucu çağrıları studyo-kurgu-yayin.js'te (değişmez). DOM yalnız createElement/textContent/setAttribute. */
(function (kok, fab) {
  var m = fab();
  if (typeof module === 'object' && module.exports) module.exports = m; else kok.SmcAvPaylas = m;
})(typeof window !== 'undefined' ? window : this, function () {
'use strict';
var YAZI={baslik:['Paylaş veya planla','Share or schedule'],
  hazir:['İndir, şimdi yayınla ya da 6 güne kadar planla; önce video bu cihazda hazırlanır.','Download, publish now or schedule up to 6 days ahead; the video is prepared on this device first.'],
  video:['Videon hazır: indir, şimdi yayınla ya da 6 güne kadar planla.','Your video is ready: download it, publish now or schedule up to 6 days ahead.'],
  grup:['Paylaşım yolu','Sharing path'],indir:['Videoyu indir','Download video'],hemen:['Şimdi yayınla','Publish now'],plan:['Planla','Schedule'],hizli:['Hızlı paylaş','Quick share'],
  ilerleme:['Video dosyası hazırlanıyor','Preparing the video file'],
  isSec:['Video dosyası bu cihazda hazırlanıyor; bitince seçtiğin adım burada açılır. Sayfa açık kalsın.','Preparing the video file on this device; the step you chose opens here when it is done. Keep this page open.'],
  is:['Video dosyası hazırlanıyor; hazır olunca paylaşım yolları burada açılır.','Preparing the video file; the sharing paths open here when it is ready.'],
  kart:['Paylaşım kartı hazırlanıyor…','Preparing the sharing card…'],
  yok:['Paylaşım bileşeni yüklenemedi; videoyu indirip elle paylaşabilirsin.','The sharing component did not load; download the video and share it manually.'],
  bag:['Otomatik paylaşım ve planlama için Instagram, TikTok ya da YouTube hesabını bağla (yeni sekmede açılır):','To auto-post and schedule, connect your Instagram, TikTok or YouTube account (opens in a new tab):'],bagA:['Bağlı hesaplar','Connected accounts'],
  giris:['Yayınlamak ve planlamak için giriş yap (yeni sekmede açılır; video bu sayfada kalır):','Sign in to publish and schedule (opens in a new tab; the video stays on this page):'],girisA:['Giriş yap','Sign in']};
var YOL={bag:['/hesap/baglantilar','/en/hesap/connections'],giris:['/hesap/giris?r=%2Fai-video','/en/hesap/login?r=%2Fen%2Fai-video']};
/* AI Video'nun otomatik paylaştığı kanallar; LinkedIn bu kartta yok (F18-15) */
var KANAL=['instagram','tiktok','youtube'];
/* GET /app/connections yanıtı → true (en az bir kanal 'connected'), false (hiçbiri), null (okunamadı) */
function bagliMi(j){if(!j||typeof j!=='object'||!Array.isArray(j.connections))return null;
  return j.connections.some(function(r){return !!r&&r.status==='connected'&&KANAL.indexOf(r.platform)>=0})}
function kur(c){
  var d=c.d,w=c.w||{},L=c.EN?1:0,AZ=!!c.AZ;
  function T(k){return YAZI[k][L]}
  function el(ad,sinif,yazi){var e=d.createElement(ad);if(sinif)e.className=sinif;if(yazi!=null)e.textContent=yazi;return e}
  function dugme(yazi,sinif,fn){var b=el('button','btn '+sinif,yazi);b.type='button';b.addEventListener('click',fn);return b}
  var s=el('section','ck-kart av-kart av-paylas'),h=el('h2','av-baslik',T('baslik')),ac=el('p','av-yazi av-py-acik',T('hazir')),dr=el('div','av-paylas-durum'),kart=el('div','av-yy-kart');
  s.id='av-paylas';h.id='h-av-paylas';h.tabIndex=-1;dr.id='av-paylas-durum';kart.id='av-paylas-kart';s.setAttribute('aria-labelledby',h.id);s.hidden=true;
  [h,ac,dr,kart].forEach(function(x){s.appendChild(x)});
  var yay=null,dis=null,bil=null,cub=null,dg=[],no=0,altan=false,sec=null,cb=null,kirli=false,bagP=null,altP=null;
  function bag(m,href,yazi){var p=el('p','ipucu av-py-bag',m+' '),a=el('a','av-bag',yazi);a.href=href;a.target='_blank';a.rel='noopener';p.appendChild(a);return p}
  /* bağlantı durumu sayfa başına bir kez okunur; sekmeye dönünce (yeni sekmede hesap bağlanmış olabilir) yeniden */
  function bagOku(){var t=c.jeton&&c.jeton();if(!t||!c.api||typeof w.fetch!=='function')return Promise.resolve(null);
    if(!bagP)bagP=Promise.resolve().then(function(){return w.fetch(c.api+'/app/connections',{headers:{Authorization:'Bearer '+t},credentials:'omit',cache:'no-store'})})
      .then(function(r){return r&&r.ok?r.json():null}).then(bagliMi).then(null,function(){return null}).then(function(b){if(b===null)bagP=null;return b});
    return bagP}
  /* A 8.3: giriş satırı oturum yokken hep; hesap bağlama satırı yalnız hesabın bağlı olmadığı kesinken */
  function alt(){var oturum=!!(c.jeton&&c.jeton()),p=oturum?bag(T('bag'),YOL.bag[L],T('bagA')):bag(T('giris'),YOL.giris[L],T('girisA'));dr.appendChild(p);altP=p;if(oturum)altYaz(p)}
  function altYaz(p){p.hidden=true;var n=no;bagOku().then(function(b){if(n===no&&altP===p)p.hidden=b!==false})}
  if(d.addEventListener)d.addEventListener('visibilitychange',function(){if(d.visibilityState!=='visible')return;bagP=null;if(altP&&altP.parentNode&&c.jeton&&c.jeton())altYaz(altP)});
  /* odak temizlemeden ÖNCE okunur (silinen düğme odağı body'ye düşürür), sonra başlığa */
  function temiz(){var ic=s.contains(d.activeElement)&&d.activeElement!==h;
    no++;if(yay){yay.kapat();yay=null}kart.textContent='';dr.textContent='';bil=cub=altP=null;dg=[];s.hidden=false;
    if(ic)try{h.focus({preventScroll:true})}catch(_){}}
  /* dört yol tek grup; "Videoyu indir" ilk öğe (hazırda düğme, videoda indirme bağlantısı) */
  function yollar(fn,ilk){var e=el('div','av-eylem av-py-yollar');e.setAttribute('role','group');e.setAttribute('aria-label',T('grup'));e.appendChild(ilk);
    ['hemen','plan','hizli'].forEach(function(x){var b=dugme(T(x),'btn-cizgi av-py-yol',function(){fn(x)});dg.push(b);e.appendChild(b)});dr.appendChild(e);return e}
  /* altan: dışa aktarma karttaki yollardan başladı → hata olunca odak yukarıya (Dışa aktar) değil bu karta döner */
  function git1(y){if(!dis||!dis.isConnected)return;var od=dg.indexOf(d.activeElement)>=0;
    if(dis.getAttribute('aria-disabled')!=='true'){altan=true;sec=y;dis.click()}
    if(dis.getAttribute('aria-busy')!=='true'){altan=false;sec=null;if(od&&dg.indexOf(d.activeElement)>=0){dis.scrollIntoView({block:'center',behavior:AZ?'auto':'smooth'});dis.focus({preventScroll:true})}}}
  function cubukDisa(){if(cb&&cb.disa)cb.disa()}
  var PY={kok:s,
    bos:function(){temiz();dis=null;sec=null;cb=null;s.hidden=true},/* O14: düzenleyici/video yokken kart gizli; çubuk eski düzenleyicinindir */
    hazir:function(g){temiz();dis=g;cubukDisa();ac.textContent=T('hazir');
      var b=dugme(T('indir'),'btn-cizgi av-py-yol av-py-indir',function(){git1('indir')});dg.unshift(b);yollar(git1,b);/* B08: indir önde ve belirgin (amber sayfanın tek birincilinde) */
      bil=el('p','ipucu av-py-durum');bil.setAttribute('role','status');bil.setAttribute('aria-live','polite');dr.appendChild(bil);alt()},
    isliyor:function(){kirli=false;if(!bil)return;dg.forEach(function(b){b.setAttribute('aria-disabled','true')});
      cub=el('progress','ck-ilerleme av-ilerleme');cub.max=100;cub.value=0;cub.setAttribute('aria-label',T('ilerleme'));dr.insertBefore(cub,bil);
      bil.textContent=sec?T('isSec'):T('is')},
    ilerle:function(y){if(cub)cub.value=y},
    video:function(o){var y=sec;sec=null;temiz();var n=no;ac.textContent=T('video');
      var a=el('a','btn btn-cizgi av-py-yol av-py-indir',T('indir'));a.href=o.url;a.download=o.ad;yollar(function(x){if(yay&&yay.yol)yay.yol(x)},a);if(y==='indir')a.click();
      /* A 8.2: dışa aktarım başladığından beri proje değişmediyse çubuk "Videoyu indir" + "Paylaş" */if(cb&&cb.indir&&!kirli)cb.indir({url:o.url,ad:o.ad,paylas:PY.git});
      var bk=el('p','ipucu',T('kart'));dr.appendChild(bk);alt();
      Promise.resolve(typeof o.kur==='function'?o.kur(kart):null).then(null,function(){return null}).then(function(k){bk.remove();if(n!==no){if(k)k.kapat();return}yay=k;
        if(!k)dr.appendChild(el('p','not not-uyari',T('yok')));
        else if(y&&y!=='indir'&&k.yol)k.yol(y)})},
    altan:function(){var x=altan;altan=false;sec=null;return x},
    git:function(){try{s.scrollIntoView({block:'start',behavior:AZ?'auto':'smooth'})}catch(_){}try{h.focus({preventScroll:true})}catch(_){}},
    cubuk:function(x){cb=x||null},
    bayat:function(){kirli=true;cubukDisa()}};
  return PY;
}
return {kur:kur,bagliMi:bagliMi,YAZI:YAZI,KANAL:KANAL};
});
