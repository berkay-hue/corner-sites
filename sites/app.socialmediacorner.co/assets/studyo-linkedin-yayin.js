/* Stüdyo · LinkedIn "Yayınla / Paylaş" kartı (09.12). Yalnız / ve /en/ (LinkedIn stüdyosu): studyo-linkedin.js'in köprüsünü
   (S.liKopru) okur; kart #cubuk-not'un (araç çubuğu iletisi) hemen sonrasına kurulur, sonuç gösterilirken görünür.
   Hızlı paylaş (API'siz, her zaman): metin panoya kopyalanır, LinkedIn paylaşım sayfası yeni sekmede açılır, seçili sekmenin eki
   varsa iner (video/belge dosyası; çok görselli karusel PDF), stok fotoğraf için "Fotoğrafı aç" bağlantısı verilir.
   Otomatik paylaş: yalnız GET /publish/jobs cevabında platforms 'linkedin' içeriyorsa görünür (iş açılır → onaya gönderilir →
   seçilen saate onaylanır; studyo-kurgu-yayin.js ile aynı akış). Seçili sekmenin eki varsa ve liste media_upload:true +
   li_formats biçimi içeriyorsa (11.12) medya önce POST /publish/media ile yüklenir, işe LinkedIn platform_opts gider:
   tek görsel → image, MP4 video → video, PDF → document (başlık metnin ilk satırı), çok görselli karusel → document (PDF'e
   çevrilir, varsayılan) ya da multi_image (2–10). Yükleme kapalıysa (503 not_ready) gönderi yalnız metinle gider.
   "Kuyrukta planla" bağlantısı seçili ekin kimliğini (&ek=) taşır; ek yalnız bellekteyse önce IndexedDB'ye yazılır.
   Kanal listesi kart ilk görünür olduğunda, oturum varsa bir kez okunur; başarısızlık sessizdir (yalnız hızlı paylaş).
   Satır içi stil ve innerHTML yok; dış adres yalnız LinkedIn paylaşım sayfası ve stok fotoğraf. */
(function(){'use strict';
var S=window.Studyo;if(!S)return;
var d=document,T=S.T,el=S.el,EN=S.dil()==='en';
var mt=d.querySelector('meta[name="api-base"]');
var API=((mt&&mt.getAttribute('content'))||'').trim().replace(/\/+$/,'');
var PRO_BAG=(EN?'/en/pricing':'/fiyatlar')+'#pl-pro',BAGLA=EN?'/en/hesap/connections':'/hesap/baglantilar',KUYRUK=EN?'/en/publish-queue':'/yayin-kuyrugu';
var PAYLAS='https://www.linkedin.com/feed/?shareActive=true';
var LIM=3000,GECIKME=2*60000,UZAK=180*86400000,ERKEN=5*60000,MEDYA_MAX=25*1048576,LI_COKLU=10,BASLIK_MAX=200;
var DOGRULA=T('Önce e-posta adresini doğrula. Doğrulama e-postasını Hesap sayfasından yeniden gönderebilirsin.','Please verify your email first. You can resend the verification email from your Account page.');
var NS='http://www.w3.org/2000/svg';
/* L4 C2-2: kopya ikonu araç çubuğundaki Kopyala ile aynı (index #li-kopya: rect 9,9,12,12 rx2 + path); dis = yeni sekmede açılan bağlantı */
var IK={yukle:'M12 20V9m-5 5 5-5 5 5M5 4h14',indir:'M12 4v11m-5-5 5 5 5-5M5 20h14',kopya:'M11 9h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1',dis:'M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4'};
function ikon(ad){
  var s=d.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');
  s.setAttribute('class','ikon');var p=d.createElementNS(NS,'path');p.setAttribute('d',IK[ad]);s.appendChild(p);return s;
}
function dugme(cls,ik,metin){var b=el('button','btn '+cls);b.type='button';if(ik)b.appendChild(ikon(ik));b.appendChild(el('span',null,metin));return b}
function pasif(b,x){if(x)b.setAttribute('aria-disabled','true');else b.removeAttribute('aria-disabled')}
function pasifMi(b){return b.getAttribute('aria-disabled')==='true'}
function girisYol(){var y=location.pathname.replace(/\.html$/,'').replace(/\/index$/,'/');return (EN?'/en/hesap/login':'/hesap/giris')+'?r='+encodeURIComponent(y)}
function hesapYolu(){return EN?'/en/hesap/settings':'/hesap/ayarlar'}

/* ---- API (studyo-kurgu-yayin.js ile aynı kalıp; oturum kabuktan) ---- */
function rastgeleRid(){
  var b=new Uint8Array(16);crypto.getRandomValues(b);var s='';for(var i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function cevapOku(r){
  return r.text().then(function(tx){var v=null;try{v=tx?JSON.parse(tx):null}catch(_j){v=null}
    if(!v||typeof v!=='object')v={ok:false,error:r.ok?'json':'server'};return {status:r.status,data:v}});
}
function ag(){return {status:0,data:{ok:false,error:'network'}}}
function jeton(){try{return S.oturumJeton()}catch(_o){return null}}
function api(method,yol,govde){
  if(!API)return Promise.resolve(ag());
  var t=jeton();if(!t)return Promise.resolve({status:401,data:{ok:false,error:'auth'}});
  var opt={method:method,headers:{Authorization:'Bearer '+t},credentials:'omit',cache:'no-store'};
  if(method!=='GET'){opt.headers['Content-Type']='application/json';opt.body=JSON.stringify(govde||{})}
  return fetch(API+yol,opt).then(cevapOku,ag);
}
/* Ham medya gövdesi (studyo-kurgu-yayin.js ile aynı kalıp): Content-Type image/jpeg|image/png|video/mp4|application/pdf */
function medyaYukle(blob,tur){
  if(!API)return Promise.resolve(ag());
  var t=jeton();if(!t)return Promise.resolve({status:401,data:{ok:false,error:'auth'}});
  return fetch(API+'/publish/media',{method:'POST',headers:{Authorization:'Bearer '+t,'Content-Type':tur},body:blob,credentials:'omit',cache:'no-store'}).then(cevapOku,ag);
}
function hataKodu(y){var k=y&&y.data&&y.data.error;if(k)return String(k);if(y&&y.status===401)return 'auth';if(y&&y.status===503)return 'not_ready';return 'server'}
var HATA={
  not_found:T('Bu gönderi bulunamadı. Silinmiş ya da başka bir hesaba ait olabilir.','This post was not found. It may have been removed or belong to another account.'),
  state:T('Bu gönderinin durumu bu arada değişti. Güncel hâlini görmek için yenile.','The status of this post changed in the meantime. Refresh to see the current version.'),
  limit:T('Kuyrukta en çok 100 açık gönderi olabilir. Önce bazılarını yayınla ya da iptal et.','The queue can hold at most 100 open posts. Publish or cancel some first.'),
  rid:T('Bu istek daha önce kullanıldı. Formu yeniden açıp tekrar dene.','This request was already used. Reopen the form and try again.'),
  duplicate:T('Bu metin bu hesapta zaten planlı ya da yayınlanmış.','This text is already scheduled or published on this account.'),
  not_connected:T('Bağlı LinkedIn hesabı yok. Önce hesabını bağla.','No LinkedIn account is connected. Connect your account first.'),
  body:T('Gönderi metni boş olamaz.','The post text cannot be empty.'),
  too_long:T('Metin LinkedIn için çok uzun (en çok '+LIM+' karakter).','The text is too long for LinkedIn (at most '+LIM+' characters).'),
  run_at:T('Gün ve saat geçmiş ya da 180 günden uzak. Yeni bir gün ve saat seç.','The day and time is in the past or more than 180 days away. Pick a new day and time.'),
  platform:T('Bu kanal şu an kullanılamıyor.','This channel is not available right now.'),
  auth:T('Oturumun kapanmış. Yeniden giriş yap.','Your session has ended. Sign in again.'),
  not_ready:T('Otomatik yayın henüz açık değil.','Automatic publishing is not open yet.'),
  plan_required:T('Otomatik paylaşım Pro planda. Planını yükselttikten sonra yeniden dene.','Auto-post is on the Pro plan. Upgrade your plan, then try again.'),
  reconnect_required:T('Bu hesabın paylaşım izni yok. Hesabı yeniden bağla.','This account has no posting permission. Reconnect the account.'),
  network:T('Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.','Could not connect. Check your connection and try again.'),
  email_unverified:DOGRULA,
  li_opts:T('LinkedIn medya ayarları geçersiz. Medyayı yeniden ekleyip tekrar dene.','The LinkedIn media settings are invalid. Attach the media again and retry.'),
  li_title:T('PDF belge başlığı geçersiz: metnin ilk satırı 1–200 karakter olmalı, < ve > içermemeli.','The PDF document title is invalid: the first line of the text must be 1–200 characters without < or >.'),
  li_items:T('Çoklu görsel gönderisi 2–10 görsel ister.','A multi-image post needs 2–10 images.'),
  media_url:T('Medya bağlantısı geçersiz. Medyayı yeniden ekleyip tekrar dene.','The media link is invalid. Attach the media again and retry.'),
  media_type:T('Bu medya türü LinkedIn’de desteklenmiyor.','This media type is not supported on LinkedIn.'),
  size:T('Medya dosyası 25 MB sınırını aşıyor. Daha küçük bir dosya kullan ya da hızlı paylaşımı seç.','The media file is over the 25 MB limit. Use a smaller file or choose quick share.'),
  rate:T('Bugünkü medya yükleme sınırına ulaştın. Yarın yeniden dene ya da hızlı paylaşımı seç.','You reached today’s media upload limit. Try again tomorrow or choose quick share.'),
  ek_yok:T('Ek dosya bu tarayıcıda bulunamadı. Medyayı yeniden ekle ya da kaldır.','The attachment was not found in this browser. Attach the media again or remove it.'),
  hazirla:T('Medya hazırlanamadı. Tekrar dene; olmazsa hızlı paylaşımı seç.','The media could not be prepared. Try again; if it still fails, choose quick share.')
};
function hataMetni(kod,durum){
  var t=HATA[kod]||T('Bir sorun oldu. Biraz sonra yeniden dene.','Something went wrong. Try again in a moment.'),H=window.ckHata;
  if(H&&H.metinKod&&!HATA[kod]&&durum===429)return H.metinKod(429,t);
  return H&&H.metin&&!HATA[kod]&&durum>=500?H.metin(durum,t):t;
}
/* Hataya göre yol bağlantısı (Pro / hesap bağla / hesap / giriş) */
function yolBag(kod){
  var h=null,m=null;
  if(kod==='plan_required'){h=PRO_BAG;m=T('Pro’ya geç','Upgrade to Pro')}
  else if(kod==='not_connected'||kod==='not_found'||kod==='reconnect_required'){h=BAGLA;m=T('Hesap bağla','Connect account')}
  else if(kod==='email_unverified'){h=hesapYolu();m=T('Hesap sayfası','Account page')}
  else if(kod==='auth'){h=girisYol();m=T('Giriş yap','Sign in')}
  if(!h)return null;
  var a=el('a','li-yy-bag',m);a.href=h;return a;
}
function kuyrukBag(m){var a=el('a','li-yy-bag',m||T('Yayın kuyruğunda gör','See it in the publish queue'));a.href=KUYRUK;return a}
function uzunluk(s){return Array.from(String(s||'')).length}
function p2(n){return (n<10?'0':'')+n}
function yerelDeger(ms){var t=new Date(ms);return t.getFullYear()+'-'+p2(t.getMonth()+1)+'-'+p2(t.getDate())+'T'+p2(t.getHours())+':'+p2(t.getMinutes())}
function yerelOku(v){
  var m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(v||''));if(!m)return NaN;
  return new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5]).getTime();
}
function tarihYaz(ms){try{return new Date(ms).toLocaleString(EN?'en-GB':'tr-TR',{dateStyle:'medium',timeStyle:'short'})}catch(_t){return new Date(ms).toISOString()}}
var listeP=null;
function listeAl(){if(!listeP)listeP=api('GET','/publish/jobs');return listeP}

function basla(){
  var k=S.liKopru,cn=d.getElementById('cubuk-not');
  if(!k||!cn||!cn.parentNode||d.getElementById('li-yayin'))return;
  var on='li-yy-';
  var kart=el('section','li-yayin');kart.id='li-yayin';kart.hidden=true;kart.setAttribute('aria-labelledby',on+'h');
  var ust=el('div','li-yy-ust'),rozet=el('span','li-yy-rozet');rozet.appendChild(ikon('yukle'));ust.appendChild(rozet);
  /* L4 C1-1: tek başlık "Paylaş"; giriş paragrafı yok, ne olacağını kartın tek durum satırı (medP) söyler */
  var h=el('h3','li-yy-baslik',T('Paylaş','Share'));h.id=on+'h';h.tabIndex=-1;ust.appendChild(h);kart.appendChild(ust);

  /* kanallar: hızlı paylaş (her zaman) + otomatik paylaş (sunucu LinkedIn'i açınca). L4 C1-1: seçim yokken (otomatik kanal yok) grup
     gösterilmez; tek seçenekli radyo girdi kutusuna benziyordu. Liste LinkedIn'i döndürünce (açık ya da plan kilitli) görünür. */
  var kf=el('fieldset','cipler li-yy-kanal');kf.hidden=true;kf.appendChild(el('legend',null,T('Kanallar','Channels')));
  function radyo(sira,deger,metin,secili){var s=el('span','cip'),i=el('input');i.type='radio';i.name=on+'kanal';i.value=deger;i.id=on+'k-'+deger;i.checked=!!secili;
    var l=el('label',null,metin);l.htmlFor=i.id;s.appendChild(i);s.appendChild(l);sira.appendChild(s);return i}
  var kgh=el('p','li-yy-grup',T('Hızlı paylaş','Quick share'));kgh.id=on+'g-hz';kf.appendChild(kgh);
  var ks=el('div','cip-sira');ks.setAttribute('role','group');ks.setAttribute('aria-labelledby',kgh.id);kf.appendChild(ks);
  var kHizli=radyo(ks,'hizli','LinkedIn',true);
  var otoK=el('div','li-yy-oto');otoK.hidden=true;
  var kgo=el('p','li-yy-grup',T('Otomatik paylaş','Auto-post'));kgo.id=on+'g-oto';otoK.appendChild(kgo);
  var ks2=el('div','cip-sira');ks2.setAttribute('role','group');ks2.setAttribute('aria-labelledby',kgo.id);otoK.appendChild(ks2);
  var kOto=radyo(ks2,'oto',T('LinkedIn (otomatik)','LinkedIn (automatic)'),false);
  var otoP=el('p','ipucu li-yy-oto-ip');otoK.appendChild(otoP);
  kf.appendChild(otoK);kart.appendChild(kf);

  /* zaman: yalnız otomatik kanalda */
  var zf=el('fieldset','cipler li-yy-zaman');zf.appendChild(el('legend',null,T('Ne zaman?','When?')));
  var zs=el('div','cip-sira');zf.appendChild(zs);
  function zRadyo(deger,metin,secili){var s=el('span','cip'),i=el('input');i.type='radio';i.name=on+'zaman';i.value=deger;i.id=on+'z-'+deger;i.checked=!!secili;
    var l=el('label',null,metin);l.htmlFor=i.id;s.appendChild(i);s.appendChild(l);zs.appendChild(s);return i}
  var zHemen=zRadyo('hemen',T('Hemen','Now'),true),zPlan=zRadyo('plan',T('Planla','Schedule'),false);
  var tk=el('div','alan-k li-yy-tarih');tk.hidden=true;
  var tl=el('label',null,T('Gün ve saat','Day and time')),ti=el('input','st-girdi');ti.type='datetime-local';ti.id=on+'tarih';tl.htmlFor=ti.id;
  var tip=el('p','ipucu',T('Saat bu cihazın saat diliminde. En erken 5 dakika sonrası, en geç 180 gün içinde.','Time is in this device’s time zone. At least 5 minutes from now, at most 180 days ahead.'));tip.id=on+'tarih-ip';
  ti.setAttribute('aria-describedby',tip.id);tk.appendChild(tl);tk.appendChild(ti);tk.appendChild(tip);zf.appendChild(tk);
  var hemenP=el('p','ipucu',T('Hemen: yaklaşık 2 dakika içinde paylaşılır.','Now: posted in about 2 minutes.'));zf.appendChild(hemenP);
  zf.hidden=true;kart.appendChild(zf);
  /* çok görselli karusel, otomatik kanalda: PDF belge (varsayılan) ya da çoklu görsel */
  var bf=el('fieldset','cipler li-yy-bicim');bf.appendChild(el('legend',null,T('Karusel nasıl gitsin?','How should the carousel go?')));
  var bs=el('div','cip-sira');bf.appendChild(bs);
  function bRadyo(deger,metin,secili){var s=el('span','cip'),i=el('input');i.type='radio';i.name=on+'bicim';i.value=deger;i.id=on+'b-'+deger;i.checked=!!secili;
    var l=el('label',null,metin);l.htmlFor=i.id;s.appendChild(i);s.appendChild(l);bs.appendChild(s);return i}
  var bPdf=bRadyo('pdf',T('PDF belge (kaydırmalı)','PDF document (swipeable)'),true),bCoklu=bRadyo('coklu',T('Çoklu görsel','Multiple images'),false);
  /* L4 C8-1: biçimin açıklaması tek satır, seçili biçime göre (medyaYaz yazar); biçim seçimi görünürken medP yazılmaz */
  /* inceleme #4: açıklama grubun içinde; aria-describedby fieldset'te değil radyolarda (grupta iki kez okunmaz, seçim değişince yeni açıklama okunur) */
  var bIp=el('p','ipucu li-yy-bicim-ip');bIp.id=on+'bicim-ip';bf.appendChild(bIp);bPdf.setAttribute('aria-describedby',bIp.id);bCoklu.setAttribute('aria-describedby',bIp.id);
  bf.hidden=true;kart.appendChild(bf);

  var medP=el('p','ipucu li-yy-medya');kart.appendChild(medP);
  var hata=el('p','alan-hata li-yy-hata');hata.id=on+'hata';hata.setAttribute('role','alert');hata.hidden=true;kart.appendChild(hata);
  /* L2 B5-2: 3000 sınırı uyarısı bir kez, araç çubuğunun altında (studyo-linkedin.js); kartta yalnız birincil aria-disabled + eylem satırının hemen üstünde tek satır neden */
  var uzP=el('p','ipucu st-neden li-yy-uzun',T('Önce metni 3000 karaktere indir.','Shorten the text to 3,000 characters first.'));uzP.id=on+'uzun';uzP.hidden=true;kart.appendChild(uzP);
  var ey=el('div','li-yy-eylem');
  /* L1 C1-4: görünen ad = erişilebilir ad (WCAG 2.5.3); ayrı aria-label yok, bağlamı kartın başlığı verir */
  var kq=el('a','btn btn-cizgi li-yy-kuyruk',T('Kuyrukta planla','Schedule in queue'));kq.hidden=true;
  var gb=dugme('btn-ana li-yy-gonder','yukle',T('LinkedIn’de paylaş','Share on LinkedIn'));
  /* L3 N2(b): kuyruk taslağı sunucudan açar; seçili sekmede elle değişiklik (düzenleme, kanca) varsa "Kuyrukta planla"nın hemen altında
     tek satır (dar ekranda düğmenin altında; genişte iki düğmenin altında, grid alanı "not"; DOM sırası değişmez). Bağlantı satırı
     aria-describedby ile okur. Metin kancayı da kapsar ("Elle yaptığın…" değil): kuyruk kayıtlı taslağı açar. */
  var kqNot=el('p','ipucu li-yy-kuyruk-not',T('Kuyruk kayıtlı taslağı açar; buradaki değişiklikler oraya gitmez. Önce Kopyala.','The queue opens the saved draft; changes made here don’t carry over. Copy first.'));kqNot.id=on+'kuyruk-not';kqNot.hidden=true;
  ey.appendChild(kq);ey.appendChild(kqNot);ey.appendChild(gb);kart.appendChild(ey);
  var cikti=el('div','not li-yy-cikti');cikti.setAttribute('role','status');cikti.setAttribute('aria-live','polite');cikti.tabIndex=-1;kart.appendChild(cikti);
  /* L4 C2-1: hızlı paylaşım sonucu kit bilgi kutusu (varsayılan ck-uyari = bilgi, nötr; kitte --bilgi değiştiricisi yok); başlık + adımlar + tek eylem satırı (hizliYaz) */
  var hz=el('div','ck-uyari li-yy-hizli');hz.hidden=true;hz.tabIndex=-1;hz.setAttribute('role','group');hz.setAttribute('aria-labelledby',on+'hz-h');kart.appendChild(hz);
  /* L1 B4-1: kart #cubuk-not'un sonrasına; Kısalt/Ton iletisi araç çubuğunun hemen altında kalır */
  cn.parentNode.insertBefore(kart,cn.nextSibling);

  var liste=null,listeIstendi=false,is=false,anahtar=null;
  function otoMu(){return kOto.checked&&!kOto.disabled&&!otoK.hidden}
  function hataYaz(m,odak){hata.textContent=m||'';hata.hidden=!m;if(m&&odak&&odak.focus)odak.focus()}
  function ciktiYaz(parcalar,tur){
    while(cikti.firstChild)cikti.removeChild(cikti.firstChild);
    cikti.className='not li-yy-cikti'+(tur?' not-'+tur:'');
    (parcalar||[]).forEach(function(x){if(x==null)return;cikti.appendChild(typeof x==='string'?d.createTextNode(x):x)});
  }
  function hzTemizle(){while(hz.firstChild)hz.removeChild(hz.firstChild);hz.hidden=true}
  function sinirYaz(){ti.min=yerelDeger(Date.now()+ERKEN);ti.max=yerelDeger(Date.now()+UZAK-60000)}
  /* L4 C1-1: hızlı paylaşımda kartın tek durum satırı; ek ya da stok fotoğraf varsa ne ineceği aynı cümlenin sonuna eklenir */
  function hizliMetni(){
    var e=k.ek(),f=k.foto(),m=T('Metni kopyalar, LinkedIn’i yeni sekmede açar; orada yapıştırıp paylaşırsın.','Copies the text and opens LinkedIn in a new tab; paste it there and post.');
    if(e&&e.tur==='karusel'&&kareSay(e)>1)m+=T(' Ekli karusel PDF olarak iner.',' The attached carousel downloads as a PDF.');
    else if(e&&e.tur==='video')m+=T(' Ekli video iner.',' The attached video downloads.');
    else if(e&&e.tur==='belge')m+=T(' Ekli PDF belgesi iner.',' The attached PDF document downloads.');
    else if(e)m+=T(' Ekli görsel iner.',' The attached image downloads.');
    else if(f)m+=T(' Stok fotoğrafı, paylaşınca çıkan “Fotoğrafı aç” bağlantısından kaydedersin.',' Save the stock photo from the “Open the photo” link that appears after you share.');
    return m;
  }
  function medyaYaz(){
    var oto=otoMu(),m=oto?otoMedyaMetni(medyaDurum()):hizliMetni();
    /* C8-1: karusel biçimi seçilirken açıklama seçimin altında tek satır (bIp); aynı bilgi medP'de tekrar yazılmaz */
    if(oto&&!bf.hidden){bIp.textContent=m;m=''}
    medP.textContent=m;medP.hidden=!m;
  }
  /* otomatik kanalda medya: liste media_upload:true ve li_formats biçimi içeriyorsa gider */
  function liAcik(f){return !!(liste&&liste.media_upload&&Array.isArray(liste.li_formats)&&liste.li_formats.indexOf(f)>=0)}
  function kareSay(e){return Number(e&&e.sayfa)||0}
  function cokluOlur(e){return kareSay(e)>=2&&kareSay(e)<=LI_COKLU&&liAcik('multi_image')}
  function bicimSec(e){
    if(!e)return null;
    if(e.tur==='video')return 'video';
    if(e.tur==='belge')return 'document';
    if(e.tur!=='karusel')return null;
    if(kareSay(e)<=1)return 'image';
    if(bCoklu.checked&&cokluOlur(e))return 'multi_image';
    return liAcik('document')||!cokluOlur(e)?'document':'multi_image';
  }
  /* {f: LinkedIn biçimi ya da null (yalnız metin), neden, e} */
  function medyaDurum(){
    var e=k.ek();
    if(!e)return {f:null,neden:k.foto()?'foto':'yok',e:null};
    var f=bicimSec(e);
    if(f==='video'&&!/^video\/mp4\b/i.test(String(e.mime||'')))return {f:null,neden:'mp4degil',e:e};
    if(!f||!liAcik(f))return {f:null,neden:'kapali',e:e};
    return {f:f,neden:'',e:e};
  }
  /* L7 notu: MOV (video/quicktime) da otomatik paylaşımda gitmez; uyarı biçimin adını söyler (WebM / MOV) */
  function videoBicim(e){var m=String(e&&e.mime||''),a=String(e&&e.ad||'');
    if(/quicktime/i.test(m)||/\.mov$/i.test(a))return 'MOV';if(/webm/i.test(m)||/\.webm$/i.test(a))return 'WebM';return ''}
  function otoMedyaMetni(md){
    if(md.neden==='yok')return T('Otomatik paylaşımda yalnız metin gider.','Auto-post sends the text only.');
    if(md.neden==='foto')return T('Stok fotoğraf otomatik paylaşımda gönderilmez; yalnız metin gider.','The stock photo is not sent by auto-post; only the text goes.');
    if(md.neden==='mp4degil'){var bc=videoBicim(md.e);
      return T('Bu video '+(bc?bc+', MP4 değil':'MP4 değil')+'; LinkedIn otomatik paylaşımı yalnız MP4 alır, bu yüzden yalnız metin gider. Videoyu MP4 olarak dışa aktar ya da hızlı paylaşımı seç.','This video is '+(bc?'a '+bc+' file, not MP4':'not MP4')+'; LinkedIn auto-post only takes MP4, so only the text goes. Export the video as MP4 or choose quick share.')}
    if(md.neden==='kapali')return T('LinkedIn’e medya gönderimi henüz açık değil; otomatik paylaşımda yalnız metin gider.','Sending media to LinkedIn is not open yet; auto-post sends the text only.');
    if(md.f==='video')return T('Ekli video (MP4) gönderiyle birlikte yüklenir.','The attached video (MP4) is uploaded with the post.');
    if(md.f==='image')return T('Ekli görsel gönderiyle birlikte yüklenir.','The attached image is uploaded with the post.');
    if(md.f==='multi_image')return T(kareSay(md.e)+' görsel çoklu görsel gönderisi olarak yüklenir.','The '+kareSay(md.e)+' images are uploaded as a multi-image post.');
    if(md.e.tur==='karusel')return T('Görseller tek PDF belgeye çevrilip yüklenir; LinkedIn’de kaydırmalı karusel olarak görünür. Belge başlığı metnin ilk satırıdır.','The images are combined into one PDF document and uploaded; it shows as a swipeable carousel on LinkedIn. The document title is the first line of the text.');
    return T('Ekli PDF belge olarak yüklenir; LinkedIn’de kaydırmalı karusel olarak görünür. Belge başlığı metnin ilk satırıdır.','The attached PDF is uploaded as a document; it shows as a swipeable carousel on LinkedIn. The document title is the first line of the text.');
  }
  function bicimYaz(oto){
    var e=k.ek(),cok=oto&&e&&e.tur==='karusel'&&kareSay(e)>1,iki=cok&&cokluOlur(e)&&liAcik('document');
    bf.hidden=!iki;
  }
  /* birincil: iş sürerken ya da metin sınırı aşınca aria-disabled; sınırda neden satırı aria-describedby */
  function gbYaz(u){
    var uz=(u==null?uzunluk(k.metin()):u)>LIM;uzP.hidden=!uz;pasif(gb,is||uz);
    var v=(gb.getAttribute('aria-describedby')||'').split(/\s+/).filter(function(x){return x&&x!==uzP.id});if(uz)v.push(uzP.id);
    if(v.length)gb.setAttribute('aria-describedby',v.join(' '));else gb.removeAttribute('aria-describedby');
  }
  function durumYaz(){
    var oto=otoMu(),u=uzunluk(k.metin());
    bicimYaz(oto);
    zf.hidden=!oto;
    tk.hidden=!zPlan.checked;hemenP.hidden=zPlan.checked;
    if(oto&&zPlan.checked){sinirYaz();if(!ti.value)ti.value=yerelDeger(Date.now()+60*60000)}
    gbYaz(u);
    var sp=gb.querySelector('span');if(sp)sp.textContent=!oto?T('LinkedIn’de paylaş','Share on LinkedIn'):zPlan.checked?T('Planla','Schedule'):T('Yayınla','Publish');
    medyaYaz();
  }
  [kHizli,kOto,zHemen,zPlan,bPdf,bCoklu].forEach(function(x){x.addEventListener('change',function(){hataYaz('');durumYaz()})});

  /* GET /publish/jobs: kart ilk görünür olduğunda, oturum varsa bir kez; hata sessiz (yalnız hızlı paylaş) */
  function listeYaz(){
    if(listeIstendi||!jeton())return;listeIstendi=true;
    listeAl().then(function(y){
      var v=y&&y.data;
      if(!v||!v.ok||!Array.isArray(v.platforms)||v.platforms.indexOf('linkedin')<0)return;
      liste=v;otoK.hidden=false;kf.hidden=false;
      if(v.plan_required){
        kOto.checked=false;kOto.disabled=true;kOto.parentNode.classList.add('cip-kapali');kHizli.checked=true;
        while(otoP.firstChild)otoP.removeChild(otoP.firstChild);
        otoP.appendChild(d.createTextNode(hataMetni('plan_required')+' '));otoP.appendChild(yolBag('plan_required'));
      }else otoP.textContent=v.media_upload&&Array.isArray(v.li_formats)&&v.li_formats.length?T('Metin ve ekli medya seçtiğin saatte bağlı LinkedIn hesabında yayınlanır.','The text and attached media are posted on the connected LinkedIn account at the time you pick.')
        :T('Yalnız metin gider; seçtiğin saatte bağlı LinkedIn hesabında yayınlanır.','Text only; posted on the connected LinkedIn account at the time you pick.');
      durumYaz();
    },function(){});
  }

  /* köprü: metin / sekme / ek / görsel değişince studyo-linkedin.js çağırır (odak çalınmaz) */
  function yenile(){
    var gor=!!k.var();kart.hidden=!gor;if(!gor)return;
    listeYaz();
    var e=k.ek(),id=k.taslakId(),yeni=String(k.nesil?k.nesil():'')+'|'+String(k.sira())+'|'+(id||'')+'|'+(e&&e.id||'');
    if(anahtar!==null&&yeni!==anahtar&&!is){ciktiYaz(null);hzTemizle();hataYaz('')}
    anahtar=yeni;
    var kh=kuyrukHref(id,e&&e.id);
    if(kh){kq.href=kh;kq.hidden=false}else{kq.hidden=true;kq.removeAttribute('href')}
    var fk=!kq.hidden&&!!(k.farkli&&k.farkli());kqNot.hidden=!fk;if(fk)kq.setAttribute('aria-describedby',kqNot.id);else kq.removeAttribute('aria-describedby');
    durumYaz();
  }

  /* kuyruk bağlantısı: taslak (?taslak= / ?draft=) ve/veya stüdyo eki (?ek=, kuyruk formu ön seçer); ek varsa form açık gelir */
  function kuyrukHref(id,ekId){
    var q=[];if(id)q.push((EN?'draft=':'taslak=')+id);if(ekId)q.push('ek='+encodeURIComponent(ekId));
    return q.length?KUYRUK+'?'+q.join('&'):null;
  }
  /* tıklamada ek yalnız bellekteyse önce depoya yazılır; yazılamazsa bağlantı eksiz açılır (kuyrukta medya elle seçilir) */
  kq.addEventListener('click',function(ev){
    var e=k.ek();if(!e||!k.ekKalici||ev.button!==0||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;
    ev.preventDefault();var id=k.taslakId();
    k.ekKalici().then(function(x){return x},function(){return null}).then(function(x){var h=kuyrukHref(id,x);if(h)location.href=h});
  });

  /* hızlı paylaş sonucu (L4 C2-1/C2-2): kit bilgi kutusu "LinkedIn yeni sekmede açıldı" + 2 adım (ek/fotoğraf varsa 3) + tek eylem satırı:
     [Metni tekrar kopyala] [Dosyayı tekrar indir | Fotoğrafı aç ↗] [LinkedIn'i aç ↗]. Duyuru L3 kuralıyla (bitti: tek S.durum; ek uyarısı kutuda adım), kutu canlı bölge değil */
  var dn=null;
  function duyur(m){if(!dn)return;dn.textContent='';setTimeout(function(){dn.textContent=m},30)}
  /* tıklamayla aynı anda, senkron: window.open odağı LinkedIn sekmesine geçirmeden önce kopyalanır */
  function kopyalaHemen(t){
    var ta=el('textarea','sr'),r=false,o=d.activeElement;
    try{ta.value=t;ta.setAttribute('readonly','');ta.setAttribute('aria-hidden','true');ta.tabIndex=-1;d.body.appendChild(ta);ta.select();r=d.execCommand('copy')}catch(_c){r=false}
    if(ta.parentNode)ta.parentNode.removeChild(ta);
    if(o&&o.focus)try{o.focus({preventScroll:true})}catch(_f){}
    return !!r;
  }
  function kopya(b,sessiz){
    var t=k.metin(true);
    S.kopyala(t,function(){var sp=b&&b.querySelector('span');if(sp){sp.textContent=T('Kopyalandı','Copied');setTimeout(function(){sp.textContent=T('Metni tekrar kopyala','Copy the text again')},2500)}if(!sessiz)duyur(T('Metin kopyalandı.','Text copied.'))},
      function(){if(!sessiz)duyur(T('Kopyalanamadı; metni taslaktan seçip kopyala.','Could not copy; select the text in the draft and copy it.'))});
  }
  /* ilk adım kopyalamanın sonucuna göre: kopyalanamadıysa "yapıştır" tek başına söylenmez */
  function yapistirAdim(kop){return kop?T('Kopyalanan metni “Gönderi başlat” kutusuna yapıştır.','Paste the copied text into the “Start a post” box.')
    :T('Önce “Metni kopyala”ya bas, sonra metni “Gönderi başlat” kutusuna yapıştır.','Press “Copy the text”, then paste it into the “Start a post” box.')}
  function hizliYaz(dosya,foto,kopyalandi,uyari){
    hzTemizle();
    var g=el('div','ck-uyari__govde');
    var hh=el('p','ck-uyari__baslik li-yy-hz-baslik',T('LinkedIn yeni sekmede açıldı','LinkedIn opened in a new tab'));hh.id=on+'hz-h';g.appendChild(hh);
    var ol=el('ol','ck-uyari__metin li-yy-hz-adim');
    ol.appendChild(el('li','li-yy-hz-kopya',yapistirAdim(kopyalandi)));
    /* inceleme #2: ek bulunamadı/hazırlanamadı uyarısı ayrı kutu değil, bu listede ikinci adım (aynı bilgi iki kutuda tekrarlanmaz) */
    if(uyari)ol.appendChild(el('li','li-yy-hz-uyari',uyari));
    else if(dosya)ol.appendChild(el('li',null,T('İnen dosyayı ('+dosya.ad+') medya düğmesiyle ekle.','Add the downloaded file ('+dosya.ad+') with the media button.')));
    else if(foto)ol.appendChild(el('li',null,T('Stok fotoğrafı “Fotoğrafı aç” ile kaydedip medya düğmesiyle ekle.','Save the stock photo with “Open the photo” and add it with the media button.')));
    ol.appendChild(el('li',null,T('Gönderiyi paylaş.','Post it.')));
    g.appendChild(ol);
    dn=el('p','sr li-yy-hz-ses');dn.setAttribute('role','status');
    var sira=el('div','ck-uyari__eylem li-yy-hz-sira');
    var kb=dugme('btn-cizgi li-yy-kopya','kopya',kopyalandi?T('Metni tekrar kopyala','Copy the text again'):T('Metni kopyala','Copy the text'));kb.addEventListener('click',function(){kopya(kb,false)});sira.appendChild(kb);
    if(dosya){var ib=dugme('btn-cizgi li-yy-indir','indir',T('Dosyayı tekrar indir','Download the file again'));ib.addEventListener('click',function(){k.indir(dosya.blob,dosya.ad)});sira.appendChild(ib)}
    /* yeni sekme görünür dis ikonuyla; ekran okuyucuya ayrıca " (yeni sekmede açılır)" (görünen ad erişilebilir adın başı) */
    function disBag(href,metin){var a=el('a','btn btn-cizgi li-yy-ac');a.href=href;a.target='_blank';a.rel='noopener';
      a.appendChild(el('span',null,metin));a.appendChild(ikon('dis'));a.appendChild(el('span','sr',T(' (yeni sekmede açılır)',' (opens in a new tab)')));sira.appendChild(a);return a}
    if(foto&&!dosya)disBag(foto.src,T('Fotoğrafı aç','Open the photo'));
    var la=disBag(PAYLAS,T('LinkedIn’i aç','Open LinkedIn'));la.addEventListener('click',function(){kopya(null,true)});
    g.appendChild(sira);g.appendChild(dn);hz.appendChild(g);hz.hidden=false;
  }
  function hizliPaylas(){
    var t=k.metin(true);
    if(!String(t).trim()){hataYaz(hataMetni('body'));return}
    /* L2 B5-2: 3000 üstünde birincil pasif (gbYaz); LinkedIn bu metni zaten kabul etmez */
    if(uzunluk(t)>LIM){gbYaz();return}
    var kopyalandi=kopyalaHemen(t);
    /* senkron kopya olmadıysa pano API'si; o da olmazsa adım metni "Metni kopyala"ya bas der (yapıştır demez). Ayrı hata duyurusu yok:
       bitti'deki tek S.durum aynı şeyi söyler (inceleme #8, L3 tek duyuru) */
    if(!kopyalandi)S.kopyala(t,function(){kopyalandi=true;var x=hz.querySelector('.li-yy-hz-kopya');if(x)x.textContent=yapistirAdim(true);
        var sp=hz.querySelector('.li-yy-kopya span');if(sp)sp.textContent=T('Metni tekrar kopyala','Copy the text again')},function(){});
    /* açılır pencere engeline takılmamak için sekme tıklamayla aynı anda açılır; ek dosya sonra iner */
    try{window.open(PAYLAS,'_blank','noopener')}catch(_w){}
    var foto=k.foto(),ek=k.ek(),bas=anahtar;
    is=true;pasif(gb,true);gb.setAttribute('aria-busy','true');ciktiYaz(null);hzTemizle();
    function bitti(dosya,uyari){
      is=false;gb.removeAttribute('aria-busy');gbYaz();
      /* ek hazırlanırken sekme/taslak/sonuç değiştiyse eski dosya inmez, kutu çizilmez */
      if(anahtar!==bas)return;
      hizliYaz(dosya,dosya||uyari?null:foto,kopyalandi,uyari);
      var m=kopyalandi?T('LinkedIn paylaşım sayfası yeni sekmede açıldı; metni yapıştırıp paylaş.','The LinkedIn share page opened in a new tab; paste the text and post.')
        :T('LinkedIn paylaşım sayfası yeni sekmede açıldı; “Metni kopyala”ya basıp metni yapıştır.','The LinkedIn share page opened in a new tab; press “Copy the text”, then paste it.');
      /* L3 C2-3 tek duyuru: ana bilgi ve (varsa) ek uyarısı tek S.durum'da birlikte; uyarı görünür olarak bilgi kutusunun adımında */
      S.durum(uyari?m+' '+uyari:m);
    }
    if(!ek){bitti(null,null);return}
    k.ekDosya().then(function(dosya){
      if(!dosya){bitti(null,T('Ek dosya bu tarayıcıda bulunamadı; medyayı LinkedIn’de kendin ekle.','The attachment was not found in this browser; add the media on LinkedIn yourself.'));return}
      if(anahtar!==bas){bitti(null,null);return}
      k.indir(dosya.blob,dosya.ad);bitti(dosya,null);
    },function(){bitti(null,T('Ek dosya hazırlanamadı; medyayı LinkedIn’de kendin ekle.','The attachment could not be prepared; add the media on LinkedIn yourself.'))});
  }

  /* otomatik: aç → onaya gönder → onayla (yalnız metin) */
  function isAc(govde){
    return api('POST','/publish/jobs',govde).then(function(y){
      if(!(y.data&&y.data.ok)&&hataKodu(y)==='rid'){govde.rid=rastgeleRid();return api('POST','/publish/jobs',govde)}
      return y;
    });
  }
  /* belge başlığı: metnin ilk dolu satırı (< > atılır, ≤200); yoksa dosya adı */
  function belgeBaslik(metin,e){
    var s=String(metin||'').split(/\r?\n/).map(function(x){return x.replace(/[<>]/g,'').replace(/\s+/g,' ').trim()}).filter(Boolean)[0]||'';
    if(!s)s=String(e&&e.ad||'').replace(/\.[a-z0-9]{2,5}$/i,'').replace(/[<>]/g,'').trim();
    if(!s)s=T('LinkedIn belgesi','LinkedIn document');
    if(s.length<=BASLIK_MAX)return s;
    var a=Array.from(s);while(a.length&&a.join('').length>BASLIK_MAX-1)a.pop();return a.join('').trim()+'…';
  }
  /* tek dosya yükleme: başarıda adres; 503/not_ready → {dus:true} (yalnız metne düş); diğer hatalar {kod,durum} */
  function yukle(b,mime){
    if(!b||!(b.size>0))return Promise.reject({kod:'ek_yok'});
    if(b.size>MEDYA_MAX)return Promise.reject({kod:'size'});
    return medyaYukle(b,mime).then(function(y){
      if(y.data&&y.data.ok&&typeof y.data.url==='string'&&/^https:\/\//.test(y.data.url))return y.data.url;
      var kod=hataKodu(y);if(y.status===503||kod==='not_ready')throw {dus:true};
      throw {kod:kod,durum:y.status};
    });
  }
  function gorselHazir(b){var m=/^\s*image\/(jpeg|png)\s*(;|$)/i.exec(String(b&&b.type||''));
    if(m)return Promise.resolve({b:b,t:/png/i.test(m[1])?'image/png':'image/jpeg'});
    return k.jpeg(b).then(function(j){return {b:j,t:'image/jpeg'}})}
  /* ek → {media_url, media_type, platform_opts}; reddedilirse {dus} ya da {kod} */
  function medyaHazirla(md,metin){
    var e=md.e,f=md.f;
    function hz(h){if(h&&(h.dus||h.kod))throw h;throw {kod:'hazirla'}}
    return k.ekGetir(e.id).then(function(r){
      if(!r)throw {kod:'ek_yok'};
      if(f==='video')return yukle(r.dosya,'video/mp4').then(function(u){return {media_url:u,media_type:'video',platform_opts:{format:'video'}}});
      if(f==='document'){
        var bas=belgeBaslik(metin,e),p=e.tur==='karusel'?k.karuselPdf(r):Promise.resolve(r.dosya);
        return p.then(function(b){return yukle(b,'application/pdf')}).then(function(u){return {media_url:u,media_type:'image',platform_opts:{format:'document',title:bas}}});
      }
      var kar=(Array.isArray(r.kareler)?r.kareler:[]).slice(0,f==='image'?1:LI_COKLU),urls=[],i=0;
      if(!kar.length||(f==='multi_image'&&kar.length<2))throw {kod:f==='image'?'ek_yok':'li_items'};
      function sonraki(){if(i>=kar.length)return Promise.resolve(urls);
        return gorselHazir(kar[i++]).then(function(x){return yukle(x.b,x.t)}).then(function(u){urls.push(u);return sonraki()})}
      return sonraki().then(function(u){return f==='image'?{media_url:u[0],media_type:'image',platform_opts:{format:'image'}}
        :{media_url:u[0],media_type:'image',platform_opts:{format:'multi_image',items:u}}});
    }).then(null,hz);
  }
  function kanalIs(metin,runAt,medya){
    var govde={rid:rastgeleRid(),platform:'linkedin',body:metin,run_at:runAt};
    if(medya){govde.media_url=medya.media_url;govde.media_type=medya.media_type;govde.platform_opts=medya.platform_opts}
    function sonuc(y,asama){var kod=hataKodu(y);if(asama==='ac'&&kod==='not_found')kod='not_connected';return {ok:false,kod:kod,durum:y.status,asama:asama}}
    return isAc(govde).then(function(y){
      if(!(y.data&&y.data.ok&&y.data.job))return sonuc(y,'ac');
      var jid=y.data.job.id;
      return api('POST','/publish/jobs/'+jid+'/submit',{}).then(function(y2){
        if(!(y2.data&&y2.data.ok))return sonuc(y2,'gonder');
        return api('POST','/publish/jobs/'+jid+'/approve',{run_at:runAt}).then(function(y3){
          if(!(y3.data&&y3.data.ok))return sonuc(y3,'onay');
          return {ok:true};
        });
      });
    });
  }
  function otoPaylas(){
    if(!liste)return;
    var t=k.metin(true);
    if(!String(t).trim()){hataYaz(hataMetni('body'));return}
    if(uzunluk(t)>LIM){hataYaz(hataMetni('too_long'));return}
    var ms=Date.now()+GECIKME,planli=zPlan.checked;
    if(planli){ms=yerelOku(ti.value);
      /* en erken 5 dk (ipucu); dakika yuvarlaması için 1 dk pay */
      if(!(ms>=Date.now()+ERKEN-60000&&ms<=Date.now()+UZAK-60000)){hataYaz(hataMetni('run_at'),ti);return}}
    is=true;pasif(gb,true);gb.setAttribute('aria-busy','true');ciktiYaz(null);hzTemizle();
    var md=medyaDurum(),dustu=false;
    S.durum(md.f?T('Medya yükleniyor…','Uploading the media…'):T('LinkedIn gönderisi kuyruğa ekleniyor…','Adding the LinkedIn post to the queue…'));
    /* medya yüklemesi kapalıysa (503 not_ready) yalnız metne düşülür ve sonuçta söylenir; diğer yükleme hataları iş açmaz */
    var hazir=md.f?medyaHazirla(md,t).then(null,function(h){if(h&&h.dus){dustu=true;if(liste)liste.media_upload=false;return null}throw h}):Promise.resolve(null);
    hazir.then(function(medya){
      if(md.f)S.durum(T('LinkedIn gönderisi kuyruğa ekleniyor…','Adding the LinkedIn post to the queue…'));
      return kanalIs(t,new Date(ms).toISOString(),medya);
    },function(h){return {ok:false,kod:h&&h.kod||'hazirla',durum:h&&h.durum||0,asama:'medya'}}).then(function(x){
      if(x.ok){
        var dm=dustu?' '+T('Medya yükleme şu an kapalı; gönderi yalnız metinle eklendi.','Media upload is off right now; the post was added with the text only.'):'';
        ciktiYaz([(planli?T('Planlandı: ','Scheduled: ')+tarihYaz(ms):T('Yayına alındı; yaklaşık 2 dakika içinde paylaşılır.','Queued; posted in about 2 minutes.'))+dm+' · ',kuyrukBag()],dustu?'uyari':'ok');
      }else{
        var kal=x.asama==='onay'?T(' Onay bekliyor olarak kuyrukta kaldı.',' It stayed in the queue awaiting approval.'):x.asama==='gonder'?T(' Taslak kuyrukta kaldı.',' The draft stayed in the queue.'):'';
        var p=[hataMetni(x.kod,x.durum)+kal+' '],yb=yolBag(x.kod);
        if(yb)p.push(yb);else if(x.asama!=='ac'&&x.asama!=='medya')p.push(kuyrukBag(T('Kuyrukta aç','Open the queue')));
        ciktiYaz(p,'hata');
      }
      S.durum(cikti.textContent);
      if(!x.ok)cikti.focus({preventScroll:false});
    },function(){ciktiYaz([hataMetni('network')],'hata');S.durum(hataMetni('network'))}).then(function(){
      is=false;gb.removeAttribute('aria-busy');durumYaz();
    });
  }
  gb.addEventListener('click',function(){
    if(is||pasifMi(gb))return;
    hataYaz('');
    if(otoMu())otoPaylas();else hizliPaylas();
  });

  k.yenile=yenile;
  yenile();
}
if(S.liKopru)basla();
else d.addEventListener('DOMContentLoaded',basla);
})();
