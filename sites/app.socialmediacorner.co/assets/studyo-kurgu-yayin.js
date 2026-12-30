/* Stüdyo · "Yayınla / Paylaş" kartı (09.12 video, 10.12 görsel). /video, /en/video, /gorsel ve /en/visual: studyo-kurgu.js'in köprüsünü (S.kurguKopru)
   okur, taslak varken düzenleme panelinin sonuna (Gönderi açıklaması'nın altı) kart kurar
   (taslak yokken .kr yok, kart da yok). 09.12: alt araç çubuğu ve oradaki "Yayınla / Paylaş" düğmesi kaldırıldı.
   Akış: video tarayıcıda üretilir (M.exportVideo, LinkedIn'e ekle ile aynı yol) → POST /publish/media (ham video) →
   her kanal için iş açılır (POST /publish/jobs) → onaya gönderilir (submit) → seçilen saate onaylanır (approve).
   Yedek yol: medya yükleme kapalıysa (media_upload:false ya da 503 not_ready) video indirilir, medyasız taslak eklenir
   (onay yok). TikTok alanları yayın kuyruğundaki kalıpla aynı (gizlilik varsayılansız, etkileşimler kapalı başlar).
   09.12 (Hızlı paylaş): YouTube Shorts ve LinkedIn (sunucuda video yayını yok) ile doğrudan kanalı açık olmayan Instagram/TikTok
   için API'siz yol: video indirilir, açıklama kopyalanır, kanalın yükleme sayfası yeni sekmede açılır. Kanal listesi alınamasa da
   (oturum yok, otomatik yayın kapalı, ağ) kart açılır, hızlı paylaş çalışır.
   10.12 (Görsel): aynı kart /gorsel ve /en/visual'da da kurulur (GORSEL). Slaytlar tarayıcıda PNG üretilir (M.exportAllPng),
   JPEG'e çevrilir (Instagram JPEG ister), sırayla POST /publish/media → Instagram Gönderi (1. slayt), Karusel (ilk 10 slayt,
   platform_opts.items) ya da Hikâye (1. slayt). LinkedIn ve TikTok hızlı paylaş (görseller iner). TikTok ayarları yalnız videoda.
   Satır içi stil ve innerHTML yok; dış adresler TikTok koşul sayfaları ve hızlı paylaş yükleme sayfaları.
   14.12 (AI Video F7, GENEL kip): köprü (studyo-kurgu.js) yoksa kart kendi kendine yeter: window.SmcYayin.ac({blob, mime, sureSn,
   caption, kapak, baslik, kaynak:'aivideo', aiEtiketi, kullaniciMuzik, kok, onSonuc}) hazır videoyla kartı kurar. Video ve Görsel
   sayfaları köprüyle eskisi gibi çalışır (SmcYayin tanımlanmaz). kaynak yalnız 'aivideo' ise POST /publish/jobs gövdesine girer.
   14.12 (AI Video F8, GENEL kip planla): "Planla" gün/saati Türkiye saatiyle (Europe/Istanbul) okunur (sunucu parseRunAt ile aynı
   yöntem); en erken 10 dakika sonrası, en geç 6 gün (yüklenen video 7 gün saklanır). Geçmiş, olmayan (saat geçişi) ve 6 günden uzak
   saat için ayrı hata metni. Köprü kipi (Video/Görsel) eskisi gibi cihaz saatiyle, 5 dakika sınırıyla çalışır.
   21.12 (Editör E5, GENEL kip): kapat() kartın Blob/kapak başvurularını bırakır (yalnız en son açılan kartınsa); window.Studyo yoksa
   (editör) genel duyurular ortak canlı bölgeye (window.ckDuyur, ust-hesap.js) gider.
   26.12 (kvux9, metin ve durum doğruluğu): giriş metni sabit değil, kanal listesi kurulunca gerçek çiplerden yazılır (girisYaz: otomatik
   + hızlı kanal; otomatik yoksa yalnız hızlı yarı; taslak yolunda taslak sözü). "Kuyrukta planla" → "Yayın kuyruğunda aç" (dış bağlantı
   simgesi, davranış aynı). Gönder düğmesi kanal seçili değilken ya da tarayıcı video kaydedemezken baştan pasif; neden görünür ve
   aria-describedby ile okunur (gonderDurum). Video'da 16:9 + YouTube seçiliyse Shorts uyarısı (gönderimi durdurmaz). "Yayın kuyruğunda
   aç" video kaydı sırasında sekme gizlendiyse (KE.gizliIzle, kvux4) yönlendirmeden önce uyarır: yeniden kaydet ya da bu hâliyle aç
   (kayıttan sonra kurgu değiştiyse eski kayıt gitmez). Tarayıcı video kaydedemiyorsa neden giriş metninin yerinde uyarı olarak durur.
   26.12 (kvux11b): Yayınla gönderimi de ses kapısından geçer (KS.sesHazirMi, kip 'gonder'; ikincil düğme Yayınla'nın adına uyar); Stüdyo
   kurgusunda seslendirme sürerken "Yayın kuyruğunda aç" pasif, neden aynı satırda kendi parçasında (KS.sesSuruyor / sesNeden / sesIzle).
   27.12 (ykux6, B4 a, tek zaman kaynağı): köprü kipi (Video/Görsel) de GENEL kipin yolunda: gün/saat İstanbul saatiyle okunur ve yazılır
   (istOku/istDeger + timeZone TZ_IST; 5 dakika sınırı ve hata metinleri aynı). Bütün kiplerde ipucu "İstanbul saati (GMT+3)", run_at
   kuyruktaki gibi +03:00 (istIso), sonuçta "(İstanbul)"; cihaz İstanbul dışındaysa ipucunun altında "Senin saatin N saat ileride/geride."
   satırı (kuyruktaki ykux5 cümlesi).
   29.12 (kv2ux2): ilerleme ve İptal kartın içinde (.kr-yy-ilerle; üstteki kayıt bloğu açılmaz, ekran kaymaz), adımlar sırayla
   Kaydediliyor → Yükleniyor → Planlanıyor. Hatada dosya kaybolmaz: "Videoyu indir" ve yeniden denemede hazır dosya (hazir). Kısmi hatada
   başarılı kanalın seçimi kalkar ("Yalnız kalanları dene"), cevabı kaybolan iş aynı rid ile sorulur (isBul). Başarıda sonuç, eylem
   satırının yerini alır (bittiYaz/formaDon). Sonucu yalnız .kr-yy-cikti okur (tek canlı bölge).
   Taslak iş sürerken ya da hatadan sonra değişirse form yeni taslağa döner, eldeki dosya "Önceki videoyu indir" olur (bekPj/esitle).
   29.12 (kv2ux4): hata tek biçimde: kit ck-uyari kutusu = neden + "Kod:" + TEK eylem (EYLEM tablosu; hataKutu). Dosyayı indirmek, eylemin
   kendisi değilse, yanında sade ikinci düğmedir. "Hemen" sonucu "Sırada: yaklaşık 2 dakika içinde…"; hızlı paylaşta asıl eylem en üstte
   ("Kopyala ve LinkedIn’i aç"). Tarayıcının indirmeyi bitirdiği bilinemez: söz hep "indirmesi başladı".
   29.12 (kv2ux5): sıra Otomatik paylaş → Ne zaman? → Hızlı paylaş (üç ayrı grup). Kanal listesi hatası, Pro metni ve "Hesap bağla" çiplerin
   hemen altında (.kr-yy-yer / .kr-yy-hesap); .kr-yy-cikti yalnız gönderimin sonucu. Yayınla önce, "Yayın kuyruğunda aç" metin düğmesi. */
(function(){'use strict';
var S0=window.Studyo,kc=S0&&S0.kurguKopru,GENEL=!(kc&&kc.kok);
/* yerel köprü (GENEL): studyo-kurgu.js yardımcılarının aynısı; st/M SmcYayin.ac içinde hazır videoyla doldurulur */
function yerel(){
  var dd=document,en=S0&&S0.dil?S0.dil()==='en':(dd.documentElement.getAttribute('lang')||'').slice(0,2)==='en';
  var t=function(tr,e){return en?e:tr};
  var e1=function(tag,cls,icerik){var x=dd.createElement(tag);if(cls)x.className=cls;if(icerik!=null)x.textContent=icerik;return x};
  var NS='http://www.w3.org/2000/svg',IK={yukle:'M12 20V9m-5 5 5-5 5 5M5 4h14',ekle:'M12 5v14M5 12h14',aciklama:'M5 5h14v10H9l-4 4z',indir:'M12 4v11m-5-5 5 5 5-5M5 20h14'};
  function ikon(ad,cls){var s=dd.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');
    s.setAttribute('class','ikon'+(cls?' '+cls:''));var p=dd.createElementNS(NS,'path');p.setAttribute('d',IK[ad]||'');s.appendChild(p);return s}
  function dugme(cls,ik,metin){var b=e1('button','btn '+cls);b.type='button';b.appendChild(ikon(ik));b.appendChild(e1('span',null,metin));return b}
  var x={T:t,el:e1,d:dd,EN:en,VID:true,kok:null,st:null,M:null,R:{kayit:{hidden:true}},KAYNAK:null,KAPAK:null,AI:false,AIU:false,MUZIK:false,slugMetin:'',onSonuc:null,
    DOGRULA:t('Önce e-posta adresini doğrula. Doğrulama e-postasını Ayarlar sayfasından yeniden gönderebilirsin.','Please verify your email first. You can resend the verification email from Settings.'),
    /* kvux4 (AK-D5): Video'nun meşgul metniyle aynı söz; GENEL kipte (AI Video, Editör) kayıt bloğu ve İptal yok, o yüzden yalnız "bitince" */
    MESGUL_NEDEN:t('Dışa aktarma sürüyor; bitince açılır.','Export in progress; available again when it finishes.'),
    hesapYolu:function(){return en?'/en/hesap/settings':'/hesap/ayarlar'},
    girisYol:function(){return (en?'/en/hesap/login':'/hesap/giris')+'?r='+encodeURIComponent(location.pathname)},
    ikon:ikon,dugme:dugme,pasif:function(b,v){if(v)b.setAttribute('aria-disabled','true');else b.removeAttribute('aria-disabled')},
    pasifMi:function(b){return b.getAttribute('aria-disabled')==='true'},
    sureSoz:function(s){s=Math.round(Number(s)||0);return en?s+(s===1?' second':' seconds'):s+' saniye'},
    iki:function(n){return (n<10?'0':'')+n},
    slug:function(){return slugYap(x.slugMetin)},
    indir:function(blob,ad){var u=URL.createObjectURL(blob),a=e1('a');a.href=u;a.download=ad;a.rel='noopener';a.hidden=true;dd.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},1500)},
    bekle:function(ms){return new Promise(function(ok){setTimeout(ok,ms)})},
    sesTampon:function(){return null},sesCtx:function(){},proje:function(){return null},
    KE:{mesgul:function(){},ilerleYaz:function(){},hataMetni:function(){return t('Video hazırlanamadı. Yeniden dışa aktar.','The video could not be prepared. Export it again.')}}};
  return x;
}
function slugYap(m){
  var s=String(m||'').toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g,function(h){return {'ç':'c','ğ':'g','ı':'i','ö':'o','ş':'s','ü':'u','â':'a','î':'i','û':'u'}[h]})
    .normalize('NFKD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40).replace(/-+$/,'');
  return s||'taslak';
}
/* "AI ile üretildi" etiketi açıklamanın sonuna bir kez eklenir (E13); saf, idempotent. Düz beyan, hashtag değil
   (boşluklu "#AI ile …" platformlarda yalnız "#AI" diye bağlanırdı); TR/EN aynı biçimde. */
function aiEkle(m,en){var e=en?'Made with AI':'AI ile üretildi';m=String(m==null?'':m);if(m.indexOf(e)>=0)return m;var t=m.replace(/\s+$/,'');return t?t+'\n\n'+e:e}
/* 21.12 (Berkay): etiket firmanın tercihi (hesap profili ai_etiket: 'ac' | 'kapali'; yoksa sorulmadı). Saf: AI kaynaklı paylaşımda
   tercih yoksa bir kez sorulur (soru gelene dek bugünkü gibi işaretli), varsa kutunun varsayılanı tercihtir (elle değişebilir).
   Gerçekçi AI medya (AIU, F18-15) platform zorunluluğu: tercih ne olursa olsun işaretli ve kilitli. AI kaynaklı değilse işaretsiz. */
function aiVarsayilan(tercih,ai,aiu){
  if(aiu)return {sor:false,isaretli:true,kilitli:true};
  if(!ai)return {sor:false,isaretli:false,kilitli:false};
  if(tercih==='ac'||tercih==='kapali')return {sor:false,isaretli:tercih==='ac',kilitli:false};
  return {sor:true,isaretli:true,kilitli:false};
}
var c=GENEL?yerel():kc,S=GENEL?{durum:(S0&&S0.durum)||function(m){if(typeof window.ckDuyur==='function')window.ckDuyur(m)},medya:null,kopyala:(S0&&S0.kopyala)||function(t,ok,fail){
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,fail);else if(fail)fail()}}:S0;
var GORSEL=!c.VID;
var T=c.T,el=c.el,d=c.d,EN=c.EN,kok=c.kok;
var mt=d.querySelector('meta[name="api-base"]');
var API=((mt&&mt.getAttribute('content'))||'').trim().replace(/\/+$/,'');
var PRO_BAG=(EN?'/en/pricing':'/fiyatlar')+'#pl-pro',BAGLA=EN?'/en/hesap/connections':'/hesap/baglantilar',KUYRUK=EN?'/en/publish-queue':'/yayin-kuyrugu';
var MAX=25000000,UZ=2200,GECIKME=2*60000,UZAK=180*86400000,ERKEN=5*60000;
/* Yüklenen video sunucuda 7 gün saklanır (publish-media.js MEDIA_TTL); onay en geç 6 gün ileriye (MEDIA_PLAN_DAYS) */
var MEDYA_GUN=6,UZAK_MEDYA=MEDYA_GUN*86400000;
/* lim: açıklama üst sınırı (karakter). elle: hızlı paylaş (sunucu yok); yedek: aynı platformun doğrudan kanalı kullanılabiliyorsa gizlenir */
var PL=GORSEL?[{k:'ig_post',p:'instagram',f:'post',ad:T('Instagram Gönderi','Instagram Post'),lim:UZ},
  {k:'ig_carousel',p:'instagram',f:'carousel',ad:T('Instagram Karusel','Instagram Carousel'),lim:UZ},
  {k:'ig_story',p:'instagram',f:'story',ad:T('Instagram Hikâye','Instagram Story'),lim:UZ},
  {k:'linkedin',p:'linkedin',ad:'LinkedIn',elle:true,lim:3000,url:'https://www.linkedin.com/feed/?shareActive=true',ac:T('LinkedIn’i aç','Open LinkedIn')},
  {k:'ig_elle',p:'instagram',ad:'Instagram',elle:true,yedek:true,lim:UZ,url:'https://www.instagram.com/',ac:T('Instagram’ı aç','Open Instagram')},
  {k:'tt_elle',p:'tiktok',ad:'TikTok',elle:true,lim:UZ,url:'https://www.tiktok.com/upload',ac:T('TikTok’u aç','Open TikTok')}]
:[{k:'ig_reels',p:'instagram',f:'reels',ad:T('Instagram Reels','Instagram Reels'),lim:UZ},
  {k:'ig_story',p:'instagram',f:'story',ad:T('Instagram Hikâye','Instagram Story'),lim:UZ},
  {k:'tiktok',p:'tiktok',f:null,ad:'TikTok',lim:UZ},
  {k:'youtube',p:'youtube',f:null,ad:'YouTube Shorts',lim:5000},
  {k:'yt_shorts',p:'youtube',ad:'YouTube Shorts',elle:true,yedek:true,lim:5000,url:'https://www.youtube.com/upload',ac:T('YouTube Studio’yu aç','Open YouTube Studio')},
  {k:'linkedin',p:'linkedin',ad:'LinkedIn',elle:true,lim:3000,url:'https://www.linkedin.com/feed/?shareActive=true',ac:T('LinkedIn’i aç','Open LinkedIn')},
  {k:'ig_elle',p:'instagram',ad:'Instagram',elle:true,yedek:true,lim:UZ,url:'https://www.instagram.com/',ac:T('Instagram’ı aç','Open Instagram')},
  {k:'tt_elle',p:'tiktok',ad:'TikTok',elle:true,yedek:true,lim:UZ,url:'https://www.tiktok.com/upload',ac:T('TikTok’u aç','Open TikTok')}];
/* F18-6: platform kuralları tek kaynaktan (aivideo-platform.js → window.SmcAvPlatform); yoksa yukarıdaki sabitler kalır */
function plt(){var P=window.SmcAvPlatform;return P&&P.TABLO?P:null}
(function(){var P=plt();if(P)PL.forEach(function(x){var t=P.TABLO[x.p];if(t&&t.aciklama_max)x.lim=t.aciklama_max})})();
var PL_AD={instagram:'Instagram',tiktok:'TikTok',youtube:'YouTube Shorts',linkedin:'LinkedIn'};
function dogru(l){return l.filter(function(p){return !p.elle})}
function elleL(l){return l.filter(function(p){return !!p.elle})}
/* TikTok Direct Post incelemesi sürerken yalnız "Sadece ben" (studyo-kuyruk.js TT_DENETIMSIZ ile aynı) */
var TT_DENETIMSIZ=true;
var TT_GIZLILIK={PUBLIC_TO_EVERYONE:T('Herkes','Everyone'),MUTUAL_FOLLOW_FRIENDS:T('Arkadaşlar (karşılıklı takip)','Friends (mutual followers)'),
  FOLLOWER_OF_CREATOR:T('Takipçiler','Followers'),SELF_ONLY:T('Sadece ben','Only me')};
/* YouTube (studyo-kuyruk.js YT_GIZLILIK ile aynı) */
var YT_GIZLILIK={public:T('Herkese açık','Public'),unlisted:T('Liste dışı','Unlisted'),private:T('Özel','Private')},YT_BASLIK_MAX=100;
var TT_MUZIK='https://www.tiktok.com/legal/page/global/music-usage-confirmation/en',TT_BC='https://www.tiktok.com/legal/page/global/bc-policy/en';
var WEBM=GENEL?T('Tarayıcın MP4 üretemedi (WebM). Instagram bu biçimi kabul etmez, TikTok reddedebilir; Chrome ya da Safari’nin güncel sürümüyle yeniden dışa aktar.','Your browser could not produce MP4 (WebM). Instagram does not accept this format and TikTok may reject it; export again with an up-to-date Chrome or Safari.')
  :T('Tarayıcın MP4 üretemedi; Instagram için Chrome/Safari güncel sürüm','Your browser could not produce MP4; for Instagram use an up-to-date Chrome or Safari');
/* kvux4: Video kipinde WebM sözü tek kaynaktan (KE.WEBM_SOZ, İndir altındaki kutunun sözü); KE yoksa eski söz */
function webmSoz(){var K=!GENEL&&!GORSEL&&c.KE;return K&&K.WEBM_SOZ||WEBM}
function yedekSoz(){return gorselTek()?YEDEK.replace('görsellerin indirmesi','görselin indirmesi'):YEDEK}
var YEDEK=GORSEL?T('Doğrudan görsel yükleme yakında açılıyor. Şimdilik görsellerin indirmesi başladı ve taslak kuyruğa eklendi; görseli herkese açık bir bağlantıya koyup kuyrukta ekleyerek onayla.',
  'Direct image upload is opening soon. For now the image download started and the draft was added to the queue; put the image at a public link, add it in the queue and approve.')
  :T('Doğrudan video yükleme yakında açılıyor. Şimdilik videonun indirmesi başladı ve taslak kuyruğa eklendi; videoyu herkese açık bir bağlantıya koyup kuyrukta ekleyerek onayla.',
  'Direct video upload is opening soon. For now the video download started and the draft was added to the queue; put the video at a public link, add it in the queue and approve.');
/* gk2ux3 (Görsel): Yayınla kartında gösterilen ile gönderilen tek kaynaktan gelir. dg: seçili otomatik kanallar.
   engelTur: 'az' (karusel, 2'den az slayt) | 'oran' (akış oranı 4:5–1.91:1; 9:16 yalnız Hikâye) | ''.
   gidenSay: Instagram'a kaç slayt gider (0: gönderilemez ya da otomatik kanal yok; taslakta hepsi iner) */
function engelTur(n,oran,dg){
  if(n<2&&dg.some(function(p){return p.f==='carousel'}))return 'az';
  return oran==='9:16'&&dg.some(function(p){return p.f!=='story'})?'oran':'';
}
function gidenSay(n,oran,dg,taslak){
  if(!n||!dg.length||engelTur(n,oran,dg))return 0;
  if(taslak)return n;
  return dg.some(function(p){return p.f==='carousel'})?Math.min(n,KARUSEL_EN):1;
}
function dosyaAdi(slug,no,n){return 'smc-'+slug+(n>1?'-'+no:'')+'.jpg'}
function hazirSoz(){return gorselTek()?T('Görsel hazırlanamadı. Tarayıcın görseli dosyaya çeviremedi.','Couldn’t prepare the image. Your browser couldn’t turn it into a file.')
  :T('Slaytlar hazırlanamadı. Tarayıcın slaytları dosyaya çeviremedi.','Couldn’t prepare the slides. Your browser couldn’t turn them into files.')}
function gorselTek(){return GORSEL&&!!c.st&&!!c.st.sahneler&&c.st.sahneler.length===1}
var KARUSEL_EN=10;

/* ---- oturum + API (studyo-kuyruk.js ile aynı kalıp) ---- */
function oturum(){
  var depolar=[];try{depolar.push(window.sessionStorage)}catch(_o){}try{depolar.push(window.localStorage)}catch(_o){}
  for(var i=0;i<depolar.length;i++){
    var v=null;try{v=depolar[i]&&depolar[i].getItem('smc-oturum')}catch(_o){v=null}
    if(!v)continue;var t=v;
    if(v.charAt(0)==='{'){try{t=JSON.parse(v).token}catch(_o){t=null}}
    if(typeof t==='string'&&/^[A-Za-z0-9_-]{43}$/.test(t))return t;
  }
  return null;
}
function rastgeleRid(){
  var b=new Uint8Array(16);crypto.getRandomValues(b);var s='';for(var i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function cevapOku(r){
  return r.text().then(function(tx){var v=null;try{v=tx?JSON.parse(tx):null}catch(_j){v=null}
    if(!v||typeof v!=='object')v={ok:false,error:r.ok?'json':'server'};return {status:r.status,data:v}});
}
function ag(){return {status:0,data:{ok:false,error:'network'}}}
function api(method,yol,govde){
  if(!API)return Promise.resolve(ag());
  var t=oturum();if(!t)return Promise.resolve({status:401,data:{ok:false,error:'auth'}});
  var opt={method:method,headers:{Authorization:'Bearer '+t},credentials:'omit',cache:'no-store'};
  if(method!=='GET'){opt.headers['Content-Type']='application/json';opt.body=JSON.stringify(govde||{})}
  return fetch(API+yol,opt).then(cevapOku,ag);
}
/* Ham medya gövdesi: Content-Type video/mp4|video/webm|image/jpeg; Content-Length tarayıcıdan (Blob) */
function medyaYukle(blob,tur){
  if(!API)return Promise.resolve(ag());
  var t=oturum();if(!t)return Promise.resolve({status:401,data:{ok:false,error:'auth'}});
  return fetch(API+'/publish/media',{method:'POST',headers:{Authorization:'Bearer '+t,'Content-Type':tur},body:blob,credentials:'omit',cache:'no-store'}).then(cevapOku,ag);
}
function hataKodu(y){var k=y&&y.data&&y.data.error;if(k)return String(k);if(y&&y.status===401)return 'auth';if(y&&y.status===503)return 'not_ready';return 'server'}
var HATA={
  not_found:T('Bu gönderi bulunamadı. Silinmiş ya da başka bir hesaba ait olabilir.','This post was not found. It may have been removed or belong to another account.'),
  changed:T('Bu gönderi başka bir ekranda değişti, o yüzden onaylanmadı. Güncel hâline kuyrukta bak.','This post was changed on another screen, so it wasn’t approved. Check the current version in the queue.'),
  state:T('Bu gönderinin durumu bu arada değişti. Güncel hâline kuyrukta bak.','The status of this post changed in the meantime. Check the current version in the queue.'),
  limit:T('Kuyrukta en çok 100 açık gönderi olabilir. Önce bazılarını yayınla ya da iptal et.','The queue can hold at most 100 open posts. Publish or cancel some first.'),
  rid:T('Bu istek daha önce kullanıldı. Yeniden dene.','This request was already used. Try again.'),
  duplicate:T('Bu metin bu hesapta zaten planlı ya da yayınlanmış.','This text is already scheduled or published on this account.'),
  not_connected:T('Bu kanal için bağlı hesap yok. Önce hesabını bağla.','No account is connected for this channel. Connect your account first.'),
  body:T('Gönderi metni boş olamaz.','The post text cannot be empty.'),
  too_long:T('Metin bu kanal için çok uzun.','The text is too long for this channel.'),
  media_url:T('Görsel ya da video bağlantısı geçersiz ya da eksik. Instagram için https ile başlayan herkese açık bir bağlantı gerekli.','The image or video link is invalid or missing. Instagram needs a public link that starts with https.'),
  media_type:GORSEL?T('Bu görsel türü bu kanalda desteklenmiyor. JPEG gerekli.','This image type is not supported on this channel. JPEG is required.')
    :T('Bu video türü bu kanalda desteklenmiyor. MP4 ya da WebM gerekli.','This video type is not supported on this channel. MP4 or WebM is required.'),
  tt_opts:T('TikTok paylaşım ayarları eksik: kimlerin görebileceğini seç, sonra onayla.','TikTok posting settings are missing: choose who can view the post, then approve.'),
  tt_branded_private:T('Markalı içerik (ücretli ortaklık) "Sadece ben" ile paylaşılamaz; başka bir görünürlük seç.','Branded content (paid partnership) cannot be posted as "Only me"; choose another visibility.'),
  platform_opts:T('Kanal paylaşım ayarları geçersiz (TikTok ya da YouTube). Ayarları yeniden seç.','The channel posting settings are invalid (TikTok or YouTube). Choose the settings again.'),
  ai_uretim_dogrudan:T('Gerçekçi AI görüntü içeren video Instagram ya da LinkedIn’e otomatik paylaşılamaz. Hızlı paylaşı kullan ve uygulamada “AI ile oluşturuldu” etiketini aç.','A video with realistic AI imagery can’t be posted automatically to Instagram or LinkedIn. Use quick share and turn on the “Made with AI” label in the app.'),
  yt_opts:T('YouTube ayarları eksik: başlık yaz ve videonun çocuklara özel olup olmadığını seç.','YouTube settings are missing: enter a title and choose whether the video is made for kids.'),
  yt_title:T('YouTube başlığında < ve > karakterleri kullanılamaz.','The YouTube title cannot contain < or > characters.'),
  yt_description:T('YouTube açıklamasında < ve > kullanılamaz.','The YouTube description cannot contain < or >.'),
  ig_items:T('Karusel için 2–10 görsel gerekli. Slayt ekle ya da Gönderi seç.','A carousel needs 2–10 images. Add slides or choose Post.'),
  ig_opts:T('Instagram biçimi geçersiz. Gönderi, Reels, Hikâye ya da Karusel seç.','The Instagram format is invalid. Choose Post, Reels, Story or Carousel.'),
  tt_cannot_post_now:T('TikTok bu hesabın şu an paylaşım yapmasına izin vermiyor (günlük sınır). Biraz sonra yeniden dene.','TikTok is not letting this account post right now (daily limit). Try again later.'),
  run_at:T('Gün ve saat geçmiş ya da 180 günden uzak. Yeni bir gün ve saat seç.','The day and time is in the past or more than 180 days away. Pick a new day and time.'),
  run_at_media:GORSEL?T('Gün ve saat geçmiş ya da '+MEDYA_GUN+' günden uzak (yüklenen görseller 7 gün saklanır). Yeni bir gün ve saat seç.','The day and time is in the past or more than '+MEDYA_GUN+' days away (uploaded images are kept for 7 days). Pick a new day and time.')
    :T('Gün ve saat geçmiş ya da '+MEDYA_GUN+' günden uzak (yüklenen video 7 gün saklanır). Yeni bir gün ve saat seç.','The day and time is in the past or more than '+MEDYA_GUN+' days away (uploaded videos are kept for 7 days). Pick a new day and time.'),
  platform:T('Bu kanal şu an kullanılamıyor.','This channel is not available right now.'),
  auth:T('Oturumun kapanmış. Yeniden giriş yap.','Your session has ended. Sign in again.'),
  not_ready:T('Otomatik yayın henüz açık değil.','Automatic publishing is not open yet.'),
  plan_required:T('Otomatik paylaşım Pro planda. Planını yükselttikten sonra yeniden dene.','Auto-sharing is on the Pro plan. Upgrade your plan, then try again.'),
  reconnect_required:T('Bu hesabın paylaşım izni yok. Hesabı yeniden bağla.','This account has no posting permission. Reconnect the account.'),
  network:T('Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.','Could not connect. Check your connection and try again.'),
  email_unverified:c.DOGRULA,
  /* POST /publish/media */
  size:GORSEL?T('Görsel 25 MB’tan büyük. Daha sade bir slayt dene ya da indirip kuyrukta bağlantıyla ekle.','The image is larger than 25 MB. Try a simpler slide, or download it and add it by link in the queue.')
    :T('Video 25 MB’tan büyük. Daha kısa bir video dene ya da indirip kuyrukta bağlantıyla ekle.','The video is larger than 25 MB. Try a shorter video, or download it and add it by link in the queue.'),
  length:GORSEL?T('Görsel boyutu okunamadı. Sayfayı yenileyip yeniden dene.','The image size could not be read. Refresh the page and try again.')
    :T('Video boyutu okunamadı. Sayfayı yenileyip yeniden dene.','The video size could not be read. Refresh the page and try again.'),
  rate:GORSEL?T('Bugünkü 20 görsel/video yükleme hakkın doldu. Yarın yeniden dene ya da görselleri indirip kuyrukta bağlantıyla ekle.','You have used today’s 20 image/video uploads. Try again tomorrow, or download the images and add them by link in the queue.')
    :T('Bugünkü 20 video yükleme hakkın doldu. Yarın yeniden dene ya da videoyu indirip kuyrukta bağlantıyla ekle.','You have used today’s 20 video uploads. Try again tomorrow, or download the video and add it by link in the queue.'),
  empty:GORSEL?T('Görsel boş üretildi. Yeniden dene.','The image came out empty. Try again.'):T('Video boş üretildi. Yeniden dene.','The video came out empty. Try again.')
};
/* GENEL kip planla: istemci denetimi metinleri (sunucunun 400 run_at cevabı HATA.run_at / run_at_media ile yazılır) */
function planHata(kod,taslak){
  if(kod==='uzak')return taslak?T('En geç 180 gün sonrasını seçebilirsin. Daha yakın bir gün seç.','You can pick at most 180 days ahead. Pick a nearer day.')
    :T('En geç '+MEDYA_GUN+' gün sonrasını seçebilirsin (yüklenen video 7 gün saklanır). Daha yakın bir gün seç.','You can pick at most '+MEDYA_GUN+' days ahead (uploaded videos are kept for 7 days). Pick a nearer day.');
  return {gecmis:T('Seçtiğin gün ve saat geçmişte kaldı. İleri bir zaman seç.','The day and time you picked is in the past. Pick a later time.'),
    erken:T('En erken 10 dakika sonrasını seçebilirsin.','You can pick 10 minutes from now at the earliest.'),
    yok:T('Bu saat İstanbul saatinde yok (saat geçişi). Başka bir saat seç.','This time does not exist in Istanbul time (clock change). Pick another time.')}[kod]
    ||T('Geçerli bir gün ve saat seç.','Pick a valid day and time.');
}
function hataMetni(kod,durum){
  var t=HATA[kod]||T('Bir sorun oldu. Biraz sonra yeniden dene.','Something went wrong. Try again in a moment.'),H=window.ckHata;
  if(H&&H.metinKod&&!HATA[kod]&&durum===429)return H.metinKod(429,t);
  return H&&H.metin&&!HATA[kod]&&durum>=500?H.metin(durum,t):t;
}
/* kv2ux4: her hata kodunun TEK eylemi (yayın sonucu kutusu). yol: başka sayfada çözülür (yolBag) · kuyruk: gönderi kuyrukta · indir: dosya
   elde, kuyruğa bağlantıyla eklenir · metin/saat/yt/tt/kanal: karttaki alana götürür · tabloda olmayan her kod: "Yeniden dene" */
var EYLEM={plan_required:'yol',not_connected:'yol',reconnect_required:'yol',email_unverified:'yol',auth:'yol',
  not_found:'kuyruk',changed:'kuyruk',state:'kuyruk',limit:'kuyruk',duplicate:'kuyruk',
  size:'indir',rate:'indir',media_type:'indir',media_url:'indir',not_ready:'indir',
  body:'metin',too_long:'metin',yt_description:'metin',run_at:'saat',run_at_media:'saat',yt_opts:'yt',yt_title:'yt',tt_opts:'tt',tt_branded_private:'tt',
  platform:'kanal',platform_opts:'kanal',ig_items:'kanal',ig_opts:'kanal',ai_uretim_dogrudan:'kanal'};
/* iş kuyruğa girdiyse (onaya gönderme ya da onay adımı) karttaki alanı düzeltmek o işi değiştirmez: yeri kuyruk */
function eylemTur(kod,asama){var t=Object.prototype.hasOwnProperty.call(EYLEM,kod)?EYLEM[kod]:'tekrar';return asama&&asama!=='ac'&&t!=='yol'&&t!=='tekrar'?'kuyruk':t}
/* ckHata'nın metne eklediği "(Kod: N)" kutuda kendi satırına iner. {metin, kod} */
function kodAyir(m){var x=/^([\s\S]*?)\s*\((?:Kod|Code): ([^()]+)\)\s*$/.exec(m);return x?{metin:x[1],kod:x[2]}:{metin:m,kod:''}}
function hataSoz(kod,durum){var x=kodAyir(hataMetni(kod,durum));x.kod=kod==='server'&&durum>0?String(durum):kod;return x}
/* Hataya göre yol bağlantısı (Pro / hesap bağla / hesap / giriş / kuyruk) */
function yolBag(kod){
  var h=null,m=null;
  if(kod==='plan_required'){h=PRO_BAG;m=T('Pro’ya geç','Upgrade to Pro')}
  else if(kod==='not_connected'||kod==='reconnect_required'){h=BAGLA;m=T('Hesap bağla','Connect account')}
  else if(kod==='not_found'){h=KUYRUK;m=T('Kuyrukta aç','Open the queue')}
  else if(kod==='email_unverified'){h=c.hesapYolu();m=T('Ayarlar sayfasına git','Go to Settings')}
  else if(kod==='auth'){h=c.girisYol();m=T('Giriş yap','Sign in')}
  if(!h)return null;
  var a=el('a','kr-yy-bag',m);a.href=h;return a;
}
function kuyrukBag(m){var a=el('a','kr-yy-bag',m||T('Yayın kuyruğunda gör','See it in the publish queue'));a.href=KUYRUK;return a}
/* kvux9: aria-describedby'a kimlik ekler/çıkarır (köprüsüz GENEL kipte de çalışsın diye yerel) */
function dby(b,id,on){if(!b||!id)return;var l=(b.getAttribute('aria-describedby')||'').split(/\s+/).filter(function(x){return x&&x!==id});
  if(on)l.push(id);if(l.length)b.setAttribute('aria-describedby',l.join(' '));else b.removeAttribute('aria-describedby')}
/* kvux9: dış bağlantı simgesi (köprünün ikon tablosunda yok; satır içi stil yok, yalnız path) */
function disIkon(){var NS='http://www.w3.org/2000/svg',s=d.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');
  s.setAttribute('class','ikon kr-yy-dis');var p=d.createElementNS(NS,'path');p.setAttribute('d','M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5');s.appendChild(p);return s}
/* kv2ux4: uyarı ve kopyala simgeleri (köprünün ve GENEL kipin ortak tablosunda yok) */
function cizgi(cls,yol){var NS='http://www.w3.org/2000/svg',s=d.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');
  s.setAttribute('class',cls);var p=d.createElementNS(NS,'path');p.setAttribute('d',yol);s.appendChild(p);return s}
function uyariIkon(){return cizgi('ck-ikon','M12 4 2.8 20h18.4zM12 10v4.5M12 17.2v.1')}
function kopyaIkon(){return cizgi('ikon','M8 8h12v12H8zM4 16V4h12')}
/* kvux9: giriş metni için ad listesi: "A, B ve C" / "A, B and C"; TR'de yönelme eki son ada (Instagram’a, LinkedIn’e) */
var YONELME={Instagram:'’a',TikTok:'’a','YouTube Shorts':'’a',LinkedIn:'’e'};
function adDiz(l){return l.length<2?l.join(''):l.slice(0,-1).join(', ')+T(' ve ',' and ')+l[l.length-1]}
function adlara(l){return adDiz(l)+(EN?'':(YONELME[l[l.length-1]]||'’a'))}
/* kvux9 → kv2ux5: kart giriş cümlesi, karttaki kullanılabilir çiplerden. oto/hz: platform adları (tekil); taslak: medya yükleme kapalı
   (taslakMi). Otomatik kanal yoksa cümle yok: nedeni çiplerin yerinde yazar. Saf; SmcYayin._giris ile testlere açık */
function girisMetni(oto,hz,taslak,tek){
  if(!oto.length)return '';
  var baska=hz.some(function(x){return oto.indexOf(x)<0});
  if(taslak)return (GORSEL&&tek?T('Kuyruğa taslak eklenir; görseli onay adımında eklersin.','The draft is added to the queue; you add the image at the approval step.'):GORSEL?T('Kuyruğa taslak eklenir; görselleri onay adımında eklersin.','The draft is added to the queue; you add the images at the approval step.')
    :T('Kuyruğa taslak eklenir; videoyu onay adımında eklersin.','The draft is added to the queue; you add the video at the approval step.'))+(baska?T(' Diğerlerine hızlıca gönder.',' Quick-share to the rest.'):'');
  return EN?'Post to '+adDiz(oto)+' automatically'+(baska?', or quick-share to the rest.':'.'):adlara(oto)+' otomatik paylaş'+(baska?', diğerlerine hızlıca gönder.':'.');
}
function uzunluk(s){return Array.from(String(s||'')).length}
/* YouTube açıklaması UTF-8 bayt sayar (publish.js cleanBody) */
function bayt(s){return new TextEncoder().encode(String(s||'')).length}
function p2(n){return (n<10?'0':'')+n}
function yerelDeger(ms){var t=new Date(ms);return t.getFullYear()+'-'+p2(t.getMonth()+1)+'-'+p2(t.getDate())+'T'+p2(t.getHours())+':'+p2(t.getMinutes())}
function yerelOku(v){
  var m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(v||''));if(!m)return NaN;
  return new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5]).getTime();
}
/* ykux6: bütün kiplerde İstanbul saatiyle (önceden yalnız GENEL) */
function tarihYaz(ms){try{return new Date(ms).toLocaleString(EN?'en-GB':'tr-TR',{dateStyle:'medium',timeStyle:'short',timeZone:TZ_IST})}catch(_t){return new Date(ms).toISOString()}}
function istYaz(ms){return tarihYaz(ms)+T(' (İstanbul)',' (Istanbul)')}
/* Planlama (F8 GENEL, ykux6 köprü kipi de): gün/saat İstanbul saatiyle (Europe/Istanbul) okunur ve yazılır; sunucu parseRunAt ile aynı yöntem
   (yerel = UTC + fark; fark saat geçişine göre değişir, tutmayan duvar saati "yok"). Saf; SmcYayin._plan ile testlere açık. */
var TZ_IST='Europe/Istanbul',ERKEN_GENEL=10*60000,tzF={};
function duvar(ms,tz){
  var f=tzF[tz];
  if(!f){try{f=tzF[tz]=new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})}catch(_z){return NaN}}
  var o={};f.formatToParts(new Date(ms)).forEach(function(x){o[x.type]=x.value});
  return Date.UTC(+o.year,+o.month-1,+o.day,(+o.hour)%24,+o.minute);
}
/* "YYYY-MM-DDTHH:MM" → {ms} ya da {kod:'bicim'|'yok'} */
function istOku(v,tz){
  var m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2}(?:\.\d{1,3})?)?$/.exec(String(v||''));if(!m)return {kod:'bicim'};
  var y=+m[1],mo=+m[2],g=+m[3],h=+m[4],mi=+m[5],hedef=Date.UTC(y,mo-1,g,h,mi),t0=new Date(hedef);
  if(t0.getUTCFullYear()!==y||t0.getUTCMonth()!==mo-1||t0.getUTCDate()!==g||h>23||mi>59)return {kod:'bicim'};
  tz=tz||TZ_IST;
  /* Intl saat dilimi yoksa (çok eski tarayıcı) cihaz saati */
  if(!isFinite(duvar(hedef,tz))){var ym=yerelOku(v);return isFinite(ym)?{ms:ym}:{kod:'bicim'}}
  var t=hedef;for(var i=0;i<3;i++)t=hedef-(duvar(t,tz)-t);
  if(duvar(t,tz)!==hedef)return {kod:'yok'};
  return {ms:t};
}
/* ms → "YYYY-MM-DDTHH:MM" (Türkiye saati; datetime-local değeri, min ve max) */
function istDeger(ms,tz){
  var w=duvar(ms,tz||TZ_IST);if(!isFinite(w))return yerelDeger(ms);var t=new Date(w);
  return t.getUTCFullYear()+'-'+p2(t.getUTCMonth()+1)+'-'+p2(t.getUTCDate())+'T'+p2(t.getUTCHours())+':'+p2(t.getUTCMinutes());
}
/* ykux6: ms → "YYYY-MM-DDTHH:MM:SS+03:00": kuyrukla aynı run_at biçimi (fark Intl'den; Türkiye'de sabit +03:00). Intl yoksa ISO (Z) */
function istIso(ms){
  var dk=Math.floor(ms/60000)*60000,w=duvar(dk,TZ_IST);if(!isFinite(w))return new Date(ms).toISOString();
  var f=Math.round((w-dk)/60000),a=Math.abs(f);
  return istDeger(dk)+':'+p2(Math.floor((ms-dk)/1000))+(f<0?'-':'+')+p2(Math.floor(a/60))+':'+p2(a%60);
}
/* ykux6: cihaz saati ile İstanbul arasındaki fark (dakika, o anın ofsetiyle; + cihaz ileride). Kuyruk (ykux5 cihazFarkDk) ile aynı kural ve cümle */
function cihazFarkDk(an){
  var b='';try{b=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(_b){b=''}
  if(/^(Europe\/Istanbul|Asia\/Istanbul|Turkey)$/.test(b))return 0;
  var dk=Math.floor(an/60000)*60000,w=duvar(dk,TZ_IST),o=-new Date(an).getTimezoneOffset();
  return isFinite(w)&&isFinite(o)?o-Math.round((w-dk)/60000):0;
}
function farkMetni(dk){
  if(!dk)return '';
  var m=Math.abs(dk),s=Math.floor(m/60),d=m%60;
  var tr=(s?s+' saat':'')+(s&&d?' ':'')+(d?d+' dakika':'');
  var en=(s?s+(s===1?' hour':' hours'):'')+(s&&d?' ':'')+(d?d+(d===1?' minute':' minutes'):'');
  return dk>0?T('Senin saatin '+tr+' ileride.','Your clock is '+en+' ahead.'):T('Senin saatin '+tr+' geride.','Your clock is '+en+' behind.');
}
/* {ok:true, ms, runAt (+03:00, ykux6)} ya da {ok:false, kod: bicim|yok|gecmis|erken|uzak}. Girdi saniyesiz: erken/uzak için 1 dk pay
   (ti.min/max da dakikaya yuvarlanır). o: {simdi, erken (ms), uzak (ms), tz} */
function planDenetle(v,o){
  o=o||{};var simdi=o.simdi!=null?Number(o.simdi):Date.now(),erken=o.erken!=null?o.erken:ERKEN_GENEL,uz=o.uzak!=null?o.uzak:UZAK_MEDYA;
  var r=istOku(v,o.tz);if(r.kod)return {ok:false,kod:r.kod};
  if(r.ms<simdi)return {ok:false,kod:'gecmis'};
  if(r.ms<simdi+erken-60000)return {ok:false,kod:'erken'};
  if(r.ms>simdi+uz-60000)return {ok:false,kod:'uzak'};
  return {ok:true,ms:r.ms,runAt:istIso(r.ms)};
}

/* ---- kanal listesi (sayfa başına bir kez; "Yeniden dene" yeniler) ---- */
var listeP=null;
function listeAl(yeni){if(!listeP||yeni)listeP=api('GET','/publish/jobs');return listeP}
/* kv2ux5: bağlı hesaplar. GET /publish/jobs'taki platforms sunucuda AÇIK platformlardır, bağlı hesap değildir; bağlantı /app/connections'ta.
   Sayfa başına bir kez okunur, sekmeye dönünce (hesap başka sekmede bağlanmış olabilir) yeniden. Okunamazsa null: satır çıkmaz */
var hesapP=null,hesapYenile=null;
function hesapAl(){if(!hesapP)hesapP=api('GET','/app/connections').then(function(y){return y&&y.data&&Array.isArray(y.data.connections)?y.data.connections:null},function(){return null});return hesapP}
/* 'error' = bağlı ama yenilenmesi gereken hesap: "bağlı hesabın yok" denmez */
function hesapVar(l,pl){return l.some(function(r){return !!r&&(r.status==='connected'||r.status==='error')&&pl.indexOf(r.platform)>=0})}
if(!GENEL&&typeof d.addEventListener==='function')d.addEventListener('visibilitychange',function(){if(d.visibilityState!=='visible')return;hesapP=null;if(hesapYenile)hesapYenile()});
var ttP=null;
/* hesap tercihi (ai_etiket): sayfa başına bir kez okunur; undefined = bilinmiyor, null = sorulmadı; okunamazsa false (soru yok, varsayılan bugünkü gibi) */
var aiTercih,aiTercihP=null;
function aiTercihAl(){if(!aiTercihP)aiTercihP=api('GET','/app/profile').then(function(y){
  if(!(y.data&&y.data.ok&&y.data.user)){aiTercihP=null;return false}
  var t=y.data.user.profile&&y.data.user.profile.ai_etiket;aiTercih=t==='ac'||t==='kapali'?t:null;if(!aiTercih)aiTercihP=null;return aiTercih});return aiTercihP}
function ttAl(yeni){if(!ttP||yeni)ttP=api('GET','/publish/tiktok/creator').then(function(y){if(!(y.data&&y.data.ok))ttP=null;return y});return ttP}

var sayac=0,ackEsitle=null,oranEsitle=null,videoEsitle=null,gidenEsitle=null;
/* 09.12 ("nerede?"): kart koyu önizleme sütunu yerine açık düzenleme panelinin sonunda; .kr yenilenince kart onunla gider,
   yeni .kr gelince (kok childList) yeniden kurulur. */
function kartBul(){var p=c.R&&c.R.kr&&c.R.kr.isConnected?c.R.kr.querySelector('.kr-panel'):null;return p?{p:p,k:p.querySelector('.kr-yayin')}:null}
function kur(){
  var st=c.st,b=kartBul();
  if(st&&c.M&&b&&!b.k)kartKur(b.p);
}

function kartKur(pn){
  var n=++sayac,on='kr-yy'+n+'-';
  var k=el('section','kr-yayin');k.id='kr-yayin';k.setAttribute('aria-labelledby',on+'h');
  var ust=el('div','kr-yy-ust');var rozet=el('span','kr-yy-rozet');rozet.appendChild(c.ikon('yukle'));ust.appendChild(rozet);
  var h=el('h3','kr-yy-baslik',T('Yayınla / Paylaş','Publish / Share'));h.id=on+'h';h.tabIndex=-1;ust.appendChild(h);k.appendChild(ust);
  /* kvux9: giriş metni kanal listesi gelince gerçek çiplerden yazılır (girisYaz); liste okunurken gizli ("okunuyor" satırı görünür) */
  var girisP=el('p','ipucu kr-yy-giris');girisP.hidden=true;k.appendChild(girisP);
  var bekleP=el('p','ipucu kr-yy-yukleniyor',T('Paylaşım kanalları okunuyor…','Reading the publishing channels…'));bekleP.tabIndex=-1;k.appendChild(bekleP);
  var form=el('div','kr-yy-form');form.hidden=true;k.appendChild(form);
  var hata=el('p','alan-hata kr-yy-hata');hata.id=on+'hata';hata.setAttribute('role','alert');hata.hidden=true;
  var cikti=el('div','not kr-yy-cikti');cikti.setAttribute('role','status');cikti.setAttribute('aria-live','polite');cikti.tabIndex=-1;
  /* hızlı paylaş kutusu: gönderimden sonra açık kalır (kopyala / yeniden indir / sayfayı aç), sonraki gönderimde yenilenir */
  var hz=el('div','kr-yy-hizli'),hzTazele=null;hz.hidden=true;hz.tabIndex=-1;hz.setAttribute('role','group');hz.setAttribute('aria-labelledby',on+'hz-h');
  pn.appendChild(k);

  var ui={kanal:{},ilk:null},liste=null,is=false,ackElle=false,ttMax=0,lim=UZ;
  /* kv2ux2: hazir = son hazır dosya (yeniden denemede kayıt/yükleme tekrarlanmaz) · kalan = kısmi hatadan sonra yalnız kalan kanallar seçili ·
     giden = başarıyla gönderilen kanallar (sonuç eylem satırının yerindeyken) · ridler = cevabı kaybolan işin kimliği */
  var hazir=null,kalan=false,giden=null,gidenPj=null,ridler={};
  /* bekPj = hata kutusundaki dosyanın projesi · arada = gönderim sürerken açıklama, saat ya da kanal değişti (iş bitince sonBak bakar) */
  var bekPj=null,bekTek=false,arada=false;
  /* bekAck, bekOran = form kilitliyken stüdyo açıklaması ya da oran değişti: ekran giden paylaşımı göstermeye devam eder, iş bitince bekleneniYaz işler */
  var bekAck=null,bekOran=false;

  /* kv2ux5: üç grup, seçim sırasıyla: otomatik (sunucu kuyruğu) → ne zaman (yalnız otomatik) → hızlı paylaş (indir + kopyala + aç) */
  var kf=el('fieldset','cipler kr-yy-kanal');kf.appendChild(el('legend',null,T('Otomatik paylaş','Auto-post')));
  var ks=el('div','cip-sira');kf.appendChild(ks);
  /* gk2ux3 (Görsel): engel (neden + tek düğme) kanal çiplerinin hemen altında; altında gidecek slaytların küçük resimleri */
  var engP=null,gdP=null,gdL,gdS,engSon='',engIlk=true,tekSon=null;
  if(GORSEL){engP=el('div','ck-uyari ck-uyari--uyari kr-yy-engel');engP.hidden=true;engP.id=on+'engel';kf.appendChild(engP)}
  /* çiplerin yerinde: kanal listesi hatası ya da Pro metni (tek kutu, tek eylem). Canlı bölge değil; hatayı S.durum bir kez duyurur */
  var yer=el('div');yer.hidden=true;kf.appendChild(yer);
  var hesP=el('p','ipucu kr-yy-hesap');hesP.id=on+'hesap';hesP.hidden=true;kf.appendChild(hesP);
  var webmP=el('p','ipucu kr-yy-webm',webmSoz());webmP.id=on+'webm';webmP.hidden=true;kf.appendChild(webmP);
  /* F18-15: gerçekçi AI medyada (c.AIU) Instagram/LinkedIn otomatik kanalı yok: API etiketi açamaz (IG is_ai_generated bağlı değil),
     cron etiketsiz yayımlardı. Yalnız hızlı paylaş (uygulamada etiket elle açılır); sunucu da 400 ai_uretim_dogrudan verir. */
  var aiuP=el('p','ipucu kr-yy-aiu',T('Bu video gerçekçi AI görüntü içerdiği için Instagram ve LinkedIn’e otomatik paylaşım kapalı: bu kanallarda “AI ile oluşturuldu” etiketi yalnız uygulamada açılabiliyor. Hızlı paylaşı kullan ve etiketi paylaşırken aç.','Because this video contains realistic AI imagery, automatic posting to Instagram and LinkedIn is off: on these channels the “Made with AI” label can only be turned on in the app. Use quick share and turn the label on when posting.'));
  aiuP.hidden=!c.AIU;kf.appendChild(aiuP);
  var bosP=el('p','ipucu kr-yy-bos');bosP.hidden=true;kf.appendChild(bosP);
  /* karusel sayısı ve Instagram oranı: yalnız otomatik görsel kanalları */
  if(GORSEL){
    gdP=el('div','kr-yy-giden');gdP.hidden=true;gdL=el('p','ipucu kr-yy-giden-soz');gdS=el('div','kr-yy-giden-sira');gdS.setAttribute('role','img');
    gdP.appendChild(gdL);gdP.appendChild(gdS);kf.appendChild(gdP);
  }
  var otoP=el('p','ipucu kr-yy-oto-ip');otoP.hidden=true;kf.appendChild(otoP);
  form.appendChild(kf);
  /* kvux9 (DG-E1): Video'da 16:9 + YouTube seçiliyse Shorts uyarısı (gönderimi durdurmaz); YouTube çipleri nedeni aria-describedby ile okur */
  var oranP=el('p','not not-uyari kr-yy-oran',T('16:9 video Shorts sayılmaz; Shorts için Oran’ı 9:16 ya da 1:1 yap.','A 16:9 video doesn’t count as a Short; for Shorts, set Ratio to 9:16 or 1:1.'));
  oranP.id=on+'oran';oranP.hidden=true;kf.appendChild(oranP);
  /* zaman */
  var zf=el('fieldset','cipler kr-yy-zaman');zf.appendChild(el('legend',null,T('Ne zaman?','When?')));
  var zs=el('div','cip-sira');zf.appendChild(zs);
  function radyo(deger,metin,secili){var s=el('span','cip'),i=el('input');i.type='radio';i.name=on+'zaman';i.value=deger;i.id=on+'z-'+deger;i.checked=!!secili;
    var l=el('label',null,metin);l.htmlFor=i.id;s.appendChild(i);s.appendChild(l);zs.appendChild(s);return i}
  var zHemen=radyo('hemen',T('Hemen','Now'),true),zPlan=radyo('plan',T('Planla','Schedule'),false);
  var tk=el('div','alan-k kr-yy-tarih');tk.hidden=true;
  var tl=el('label',null,T('Gün ve saat','Day and time'));var ti=el('input','st-girdi');ti.type='datetime-local';ti.id=on+'tarih';tl.htmlFor=ti.id;
  var tip=el('p','ipucu');tip.id=on+'tarih-ip';
  /* ykux6: cihaz İstanbul dışındaysa ipucunun altında fark satırı (kuyruktaki cümle); girdi ikisini birlikte okur */
  var fk=el('p','ipucu kr-yy-fark');fk.id=on+'tarih-fark';fk.hidden=true;
  ti.setAttribute('aria-describedby',tip.id);tk.appendChild(tl);tk.appendChild(ti);tk.appendChild(tip);tk.appendChild(fk);zf.appendChild(tk);
  function farkYaz(){var r=istOku(ti.value),m=farkMetni(cihazFarkDk(r.ms>0?r.ms:Date.now()));if(fk.textContent!==m)fk.textContent=m;fk.hidden=!m;
    ti.setAttribute('aria-describedby',m?tip.id+' '+fk.id:tip.id)}
  /* gkux8: taslak yolunda (medya yükleme kapalı) "Hemen" paylaşmaz, taslağı kuyruğa ekler; ipucu bunu söyler (sinirYaz günceller) */
  var HEMEN=T('Hemen: yaklaşık 2 dakika içinde paylaşılır.','Now: posted in about 2 minutes.'),
    HEMEN_TASLAK=GORSEL?T('Taslak kuyruğa eklenir; görselleri onay adımında eklersin.','The draft is added to the queue; you add the images at the approval step.')
      :T('Taslak kuyruğa eklenir; videoyu onay adımında eklersin.','The draft is added to the queue; you add the video at the approval step.');
  /* gk2ux3: tek görselde tekil söz */
  var HEMEN_TEK=T('Taslak kuyruğa eklenir; görseli onay adımında eklersin.','The draft is added to the queue; you add the image at the approval step.');
  var hemenP=el('p','ipucu',HEMEN);zf.appendChild(hemenP);
  form.appendChild(zf);
  var hf=el('fieldset','cipler kr-yy-kanal kr-yy-kanal-hz');hf.appendChild(el('legend',null,T('Hızlı paylaş','Quick share')));
  var ks2=el('div','cip-sira');hf.appendChild(ks2);
  var elleP=el('p','ipucu kr-yy-elle-ip');elleP.hidden=true;hf.appendChild(elleP);
  form.appendChild(hf);
  /* açıklama */
  var ak=el('div','alan-k kr-yy-ack');
  var al=el('label',null,T('Açıklama','Caption'));var ta=el('textarea','st-girdi');ta.id=on+'ack';ta.rows=5;al.htmlFor=ta.id;
  ta.value=String((c.st&&c.st.aciklama)||'');
  var asr=el('div','kr-yy-say-sira');var hikP=el('p','ipucu kr-yy-hik',T('Hikâyede açıklama görünmez','The caption is not shown in a Story'));hikP.hidden=true;
  var say=el('span','sayac');say.id=on+'ack-say';ta.setAttribute('aria-describedby',say.id);
  asr.appendChild(hikP);asr.appendChild(say);ak.appendChild(al);ak.appendChild(ta);ak.appendChild(asr);form.appendChild(ak);
  /* F18-6: yumuşak uyarı (gönderimi engellemez): kanal başına önerilen etiket sayısı + etkileşim yemi ifadeleri. AIVIDEO_F18.platform'a
     bağlı değil (bilinçli: sunucu verisi istemez; geri alma bu dosyanın önceki ?v'si). IG gönderi/karusel için de 3–5 önerisi geçerli → tavan 5 */
  var plP=el('p','ipucu kr-yy-pl-uyari');plP.id=on+'pl-uyari';plP.hidden=true;ak.appendChild(plP);
  var aiP=null;
  function plUyar(){
    var P=plt();if(!P)return;
    var s=secili().filter(function(p){return p.f!=='story'}),m=[],gor={},enAz=0,adlar=[];
    s.forEach(function(p){var t=P.TABLO[p.p];if(!t||gor[p.p])return;gor[p.p]=1;if(!enAz||t.hashtag_max<enAz){enAz=t.hashtag_max;adlar=[PL_AD[p.p]]}else if(t.hashtag_max===enAz)adlar.push(PL_AD[p.p])});
    var n=(ta.value.match(/#[\p{L}\p{N}_]+/gu)||[]).length;
    if(enAz&&n>enAz)m.push(T(n+' etiket var; '+adlar.join(', ')+' için en çok '+enAz+' önerilir.',n+' hashtags; at most '+enAz+' are recommended for '+adlar.join(', ')+'.'));
    var y=P.yemBul(ta.value);
    if(y.length)m.push(T('Etkileşim yemi gibi görünen ifade: “'+y.join('”, “')+'”. Platformlar bu tür çağrıların erişimini düşürebilir.','Looks like engagement bait: “'+y.join('”, “')+'”. Platforms may reduce reach for such calls.'));
    plP.textContent=m.join(' ');plP.hidden=!m.length;
    if(aiP&&c.AIU){
      /* F18-15: gerçekçi üretken AI medya (aiUretimMi) → beyan TikTok (is_aigc) ve YouTube (containsSyntheticMedia) doğrudan kanalda
         API ile gider; Instagram/LinkedIn ve hızlı paylaş kanallarında etiket uygulamada elle açılmalı: zorunlu hatırlatma */
      var zu=[],gz={};secili().forEach(function(p){if(((p.p!=='tiktok'&&p.p!=='youtube')||p.elle)&&!gz[p.p]){gz[p.p]=1;zu.push(PL_AD[p.p])}});
      aiP.hidden=!zu.length;
      aiP.textContent=zu.length?T('Zorunlu: bu video gerçekçi AI görüntü içeriyor. '+zu.join(', ')+': API bu etiketi açmaz; paylaşırken platform uygulamasında “AI ile oluşturuldu” etiketini açın.','Required: this video contains realistic AI imagery. '+zu.join(', ')+': the API does not set this label; turn on the “Made with AI” label in the platform app when posting.'):'';
    }else if(aiP){
      /* API ile etiket yalnız TikTok doğrudan kanalda açılır (post_info.is_aigc); diğerlerinde uygulamada elle açılmalı */
      var ea=[],ga={};secili().forEach(function(p){if((p.p!=='tiktok'||p.elle)&&!ga[p.p]){ga[p.p]=1;ea.push(PL_AD[p.p])}});
      var ac=!!(aiK&&aiK.k.checked&&ea.length);aiP.hidden=!ac;
      aiP.textContent=ac?T(ea.join(', ')+': bu etiketi API açmaz; video gerçekçi AI görüntü içeriyorsa platform uygulamasında “AI ile oluşturuldu” etiketini açın.',ea.join(', ')+': the API does not set this label; if the video contains realistic AI imagery, turn on the “Made with AI” label in the platform app.'):'';
    }
  }
  /* sayaç gönderilecek metni sayar: GENEL kipte etiket işaretliyse "AI ile üretildi" eki de dahil (gonder() aynı uzunlukla denetler) */
  function sayYaz(){var u=uzunluk(aiK&&aiK.k.checked?aiEkle(ta.value,EN):ta.value);say.textContent=u+' / '+lim;say.classList.toggle('sayac-uyari',u>lim);plUyar();if(hzTazele)hzTazele()}
  /* gk2ux8: sonuçtaki "Gönderi açıklaması" ile bu alan tek metin (köprü ackYaz): son yazılan ikisinde de durur ve Geçmiş'e o kaydedilir.
     GENEL kipte köprü yok; alan eskisi gibi yalnız bu kartın */
  ta.addEventListener('input',function(){if(typeof c.ackYaz==='function')c.ackYaz(ta.value);else ackElle=true;formGeri();sayYaz()});
  /* stüdyo açıklaması değişince (kart açıklamasına elle dokunulmadıysa) eşitlenir; kok dinleyicisi tek (dosya sonunda), son kart bağlanır */
  /* kvux9: Video'da Oran değişince 16:9 Shorts uyarısı ve hızlı paylaş ipucu yenilenir (dinleyici dosya sonunda, son kart bağlanır) */
  oranEsitle=function(){if(is){bekOran=true;return}if(k.isConnected&&!form.hidden)ipYaz()};
  ackEsitle=function(ev){var t=ev.target;if(!ackElle&&k.isConnected&&t&&t.classList&&t.classList.contains('kr-ack')){if(is)bekAck=t.value;else ackAl(t.value)}};
  function ackAl(v){if(ta.value!==v){ta.value=v;formGeri();sayYaz()}}
  function bekleneniYaz(){var v=bekAck,o=bekOran;bekAck=null;bekOran=false;if(v!==null&&!ackElle)ackAl(v);if(o)oranEsitle()}
  sayYaz();
  /* GENEL (AI Video): "AI ile üretildi" etiketi (E13), kendi müzik uyarısı, kapak önizlemesi + indir. Köprü sayfalarında yok. */
  var aiK=null;
  if(GENEL){
    var aiV=aiVarsayilan(aiTercih,c.AI,c.AIU);
    aiK=onay(T('“AI ile üretildi” etiketini açıklamaya ekle','Add the “Made with AI” label to the caption'),c.AI||c.AIU);aiK.l.classList.add('kr-yy-ai');
    if(c.AIU)aiK.k.disabled=true; /* F18-15: gerçekçi AI medyada etiket kaldırılamaz */
    else if(aiTercih!==undefined)aiK.k.checked=aiV.isaretli;
    form.appendChild(aiK.l);aiK.k.addEventListener('change',sayYaz);
    if(c.AIU)form.appendChild(el('p','ipucu kr-yy-ai-zorunlu',T('Bu video gerçekçi AI görüntü içeriyor; platform kuralı gereği etiket her zaman eklenir.','This video contains realistic AI imagery; platform rules require the label to always be added.')));
    /* kullanıcı kutuya elle dokunduysa sonradan gelen tercih kutuyu değiştirmez (programla gönderilen change isTrusted=false) */
    var aiElle=false;aiK.k.addEventListener('change',function(ev){if(ev.isTrusted!==false)aiElle=true});
    var aiS=el('div','kr-yy-hizli kr-yy-ai-sor');aiS.hidden=true;aiS.setAttribute('role','group');aiS.setAttribute('aria-labelledby',on+'ai-sor-h');form.appendChild(aiS);
    var aiUygula=function(v){if(aiK.k.disabled||aiK.k.checked===v)return;aiK.k.checked=v;aiK.k.dispatchEvent(new Event('change'))};
    var aiSor=function(){
      if(!aiS.hidden||!k.isConnected)return;
      var sh=el('p','kr-yy-hz-baslik',T('AI ile ürettiğin paylaşımlara “AI ile üretildi” etiketi eklensin mi?','Add the “Made with AI” label to posts you make with AI?'));sh.id=on+'ai-sor-h';aiS.appendChild(sh);
      var sr=el('div','kr-yy-hz-sira'),ev=el('button','btn btn-cizgi kr-yy-ai-evet',T('Evet, ekle','Yes, add it')),hy=el('button','btn btn-cizgi kr-yy-ai-hayir',T('Hayır, ekleme','No, don’t add it'));
      ev.type='button';hy.type='button';sr.appendChild(ev);sr.appendChild(hy);aiS.appendChild(sr);
      aiS.appendChild(el('p','ipucu',T('Bunu Ayarlar’dan değiştirebilirsin.','You can change this in Settings.')));
      var aiH=el('p','alan-hata kr-yy-ai-hata');aiH.setAttribute('role','alert');aiH.hidden=true;aiS.appendChild(aiH);
      var sec=function(v){
        if(c.pasifMi(ev))return;
        aiUygula(v==='ac');aiElle=true;aiH.hidden=true;c.pasif(ev,true);c.pasif(hy,true);
        api('POST','/app/profile',{ai_etiket:v}).then(function(y){
          c.pasif(ev,false);c.pasif(hy,false);
          if(y.data&&y.data.ok){aiTercih=v;aiTercihP=Promise.resolve(v);aiS.hidden=true;aiK.k.focus();
            S.durum(v==='ac'?T('Kaydedildi: AI ile ürettiğin paylaşımlara etiket eklenecek.','Saved: the label will be added to posts you make with AI.'):T('Kaydedildi: AI ile ürettiğin paylaşımlara etiket eklenmeyecek.','Saved: the label won’t be added to posts you make with AI.'));return}
          aiH.textContent=hataKodu(y)==='email_unverified'?c.DOGRULA:T('Tercihin kaydedilemedi; bu paylaşımda uygulandı. Yeniden dene.','Your choice couldn’t be saved; it was applied to this post. Try again.');aiH.hidden=false;
        });
      };
      ev.addEventListener('click',function(){sec('ac')});hy.addEventListener('click',function(){sec('kapali')});
      aiS.hidden=false;
    };
    if(c.AI&&!c.AIU){
      if(aiTercih===undefined)aiTercihAl().then(function(t){if(t===false||!k.isConnected)return;var v=aiVarsayilan(t,c.AI,c.AIU);if(v.sor)aiSor();else if(!aiElle)aiUygula(v.isaretli)});
      else if(aiV.sor)aiSor();
    }
    form.appendChild(el('p','ipucu kr-yy-ai-ip',T('İşaretliyse paylaşımda açıklamanın sonuna eklenir; TikTok’ta ayrıca “Yapay zekâ ile üretildi” etiketi açılır.','When ticked it is added to the end of the caption when posting; on TikTok the “AI-generated” label is also turned on.')));
    aiP=el('p','ipucu kr-yy-ai-pl');aiP.hidden=true;form.appendChild(aiP);plUyar();
    if(c.MUZIK)form.appendChild(el('p','not not-uyari kr-yy-muzik',T('Kendi müziğinizi kullandınız; yayın hakkınız olduğundan emin olun.','You used your own music; make sure you have the rights to publish it.')));
    if(c.KAPAK){
      var kpk=el('div','kr-yy-kapak'),kpu=URL.createObjectURL(c.KAPAK),kpi=el('img');kpi.src=kpu;kpi.alt=T('Kapak görseli','Cover image');kpi.decoding='async';
      var kpb=c.dugme('btn-cizgi kr-yy-kapak-indir','indir',T('Kapağı indir (JPEG)','Download cover (JPEG)'));
      kpb.addEventListener('click',function(){c.indir(c.KAPAK,'smc-'+c.slug()+'-kapak.jpg')});
      var kpm=el('div','kr-yy-kapak-m');kpm.appendChild(el('p','kr-yy-grup',T('Kapak','Cover')));
      kpm.appendChild(el('p','ipucu',T('Otomatik paylaşımda kanal kapağı videodan seçer; istersen bu kapağı indirip uygulamada elle seçebilirsin.','On auto-post the channel picks the cover from the video; you can download this cover and pick it manually in the app.')));
      kpm.appendChild(kpb);kpk.appendChild(kpi);kpk.appendChild(kpm);form.appendChild(kpk);
      c.kapakUrl=kpu;
    }
  }

  /* TikTok */
  var tf=el('fieldset','secim-grup kr-yy-tt');tf.hidden=true;tf.appendChild(el('legend',null,T('TikTok ayarları','TikTok settings')));
  if(TT_DENETIMSIZ)tf.appendChild(el('p','bildirim kr-yy-tt-bilgi',T('TikTok onayı bekleniyor: şimdilik yalnız "Sadece ben" paylaşılabilir; TikTok hesabı gizli olmalı.','Waiting for TikTok approval: for now only "Only me" can be posted, and the TikTok account must be private.')));
  var ttKim=el('div','kr-yy-tt-kim');tf.appendChild(ttKim);
  var gk=el('div','alan-k');var gl=el('label',null,T('Bu videoyu kimler görebilir?','Who can view this video?'));
  var gs=el('select','st-girdi');gs.id=on+'tt-gz';gl.htmlFor=gs.id;
  var gip=el('p','ipucu',T('TikTok kuralı gereği varsayılan yok; her gönderi için sen seçersin.','TikTok requires you to choose this for every post; there is no default.'));gip.id=on+'tt-gz-ip';gs.setAttribute('aria-describedby',gip.id);
  gk.appendChild(gl);gk.appendChild(gs);gk.appendChild(gip);tf.appendChild(gk);
  function gsYaz(liste2){
    var once=gs.value;while(gs.firstChild)gs.removeChild(gs.firstChild);
    var o0=el('option',null,T('Seç…','Choose…'));o0.value='';gs.appendChild(o0);
    liste2.forEach(function(v){if(typeof v!=='string')return;var o=el('option',null,TT_GIZLILIK[v]||v);o.value=v;gs.appendChild(o)});
    gs.value=liste2.indexOf(once)>=0?once:'';
  }
  gsYaz([]);
  function onay(metin,secili){var l=el('label','onay'),i=el('input');i.type='checkbox';i.checked=!!secili;l.appendChild(i);l.appendChild(el('span',null,metin));return {l:l,k:i}}
  var ef=el('fieldset','cipler kr-yy-tt-iz');ef.appendChild(el('legend',null,T('Kullanıcılar ne yapabilir?','Allow users to')));
  var ttYorum=onay(T('Yorumlara izin ver','Allow comments')),ttDuet=onay(T('Duet\'e izin ver','Allow Duet')),ttStitch=onay(T('Stitch\'e izin ver','Allow Stitch'));
  [ttYorum,ttDuet,ttStitch].forEach(function(x){ef.appendChild(x.l)});
  var izNot=el('p','ipucu',T('TikTok hesap ayarlarında kapalı olan izinler burada açılamaz.','Interactions turned off in the TikTok account settings cannot be turned on here.'));izNot.hidden=true;ef.appendChild(izNot);
  tf.appendChild(ef);
  var mf=el('fieldset','cipler kr-yy-tt-marka');mf.appendChild(el('legend',null,T('İçerik açıklaması','Disclose video content')));
  var ttMarka=onay(T('Bu video bir markayı, ürünü ya da hizmeti tanıtıyor','This video promotes a brand, product or service'));mf.appendChild(ttMarka.l);
  var malt=el('div','kr-yy-tt-alt');malt.hidden=true;
  var ttKendi=onay(T('Kendi markam: video "Tanıtım içeriği" etiketiyle yayınlanır','Your brand: the video is labeled "Promotional content"'));
  var ttUcretli=onay(T('Markalı içerik: video "Ücretli ortaklık" etiketiyle yayınlanır','Branded content: the video is labeled "Paid partnership"'));
  malt.appendChild(ttKendi.l);malt.appendChild(ttUcretli.l);mf.appendChild(malt);
  var markaNot=el('p','ipucu');markaNot.hidden=true;mf.appendChild(markaNot);tf.appendChild(mf);
  var ttYz=onay(T('Yapay zekâyla üretildi (TikTok "Yapay zekâ ile üretildi" etiketi ekler)','Made with AI (TikTok adds an "AI-generated" label)'),true);tf.appendChild(ttYz.l);
  /* GENEL: üstteki etiket ile TikTok AI etiketi iki yönlü eşit (çelişen beyan olmasın: açıklamada etiket + is_aigc=false) */
  if(aiK){ttYz.k.checked=aiK.k.checked;aiK.k.addEventListener('change',function(){ttYz.k.checked=aiK.k.checked});
    ttYz.k.addEventListener('change',function(){if(aiK.k.checked!==ttYz.k.checked){aiK.k.checked=ttYz.k.checked;sayYaz()}})}
  if(c.AIU){ttYz.k.checked=true;ttYz.k.disabled=true}
  if(aiK)ttYz.k.addEventListener('change',function(ev){if(ev.isTrusted!==false)aiElle=true}); /* TikTok kutusundan elle seçim de geç gelen tercihi ezmez */
  var sureNot=el('p','ipucu');sureNot.hidden=true;tf.appendChild(sureNot);
  var rizaP=el('p','ipucu kr-yy-riza');tf.appendChild(rizaP);
  tf.appendChild(el('p','ipucu',T('Onaylanınca video seçtiğin saatte TikTok\'a yüklenir; TikTok videoyu işlediği için paylaşım birkaç dakika sürebilir.','Once approved, the video is uploaded to TikTok at the time you picked; posting can take a few minutes while TikTok processes the video.')));
  form.appendChild(tf);

  /* YouTube */
  var yf=el('fieldset','secim-grup kr-yy-tt kr-yy-yt');yf.hidden=true;yf.appendChild(el('legend',null,T('YouTube ayarları','YouTube settings')));
  var ybk=el('div','alan-k');var ybl=el('label',null,T('Video başlığı (gerekli)','Video title (required)'));
  var yb=el('input','st-girdi');yb.type='text';yb.id=on+'yt-baslik';yb.maxLength=YT_BASLIK_MAX;yb.autocomplete='off';ybl.htmlFor=yb.id;
  var ybs=el('p','ipucu');ybs.id=on+'yt-baslik-ip';yb.setAttribute('aria-describedby',ybs.id);
  function ybSay(){ybs.textContent=T(uzunluk(yb.value)+' / '+YT_BASLIK_MAX+' karakter. < ve > kullanılamaz.',uzunluk(yb.value)+' / '+YT_BASLIK_MAX+' characters. < and > are not allowed.')}
  if(GENEL&&c.slugMetin)yb.value=String(c.slugMetin).replace(/[<>]/g,'').slice(0,YT_BASLIK_MAX);
  yb.addEventListener('input',function(){hataYaz('');ybSay()});ybSay();
  ybk.appendChild(ybl);ybk.appendChild(yb);ybk.appendChild(ybs);yf.appendChild(ybk);
  var ygk=el('div','alan-k');var ygl=el('label',null,T('Görünürlük','Visibility'));
  var yg=el('select','st-girdi');yg.id=on+'yt-gz';ygl.htmlFor=yg.id;
  Object.keys(YT_GIZLILIK).forEach(function(v){var o=el('option',null,YT_GIZLILIK[v]);o.value=v;yg.appendChild(o)});yg.value='public';
  ygk.appendChild(ygl);ygk.appendChild(yg);yf.appendChild(ygk);
  /* çocuklara özel: YouTube (COPPA) gereği varsayılan yok */
  var ycf=el('fieldset','cipler kr-yy-yt-cocuk');ycf.appendChild(el('legend',null,T('Bu video çocuklara özel mi? (gerekli)','Is this video made for kids? (required)')));
  function ySec(deger,metin){var l=el('label','onay'),i=el('input');i.type='radio';i.name=on+'yt-cocuk';i.value=deger;i.id=on+'yt-cocuk-'+deger;
    i.addEventListener('change',function(){hataYaz('')});l.appendChild(i);l.appendChild(el('span',null,metin));ycf.appendChild(l);return i}
  var ycEvet=ySec('evet',T('Evet, çocuklara özel','Yes, it is made for kids')),ycHayir=ySec('hayir',T('Hayır, çocuklara özel değil','No, it is not made for kids'));
  ycf.appendChild(el('p','ipucu',T('YouTube kuralı gereği varsayılan yok; her video için sen seçersin. Çocuklara özel videolarda yorumlar ve bazı özellikler kapanır.','YouTube requires you to choose this for every video; there is no default. Made-for-kids videos have comments and some features turned off.')));
  yf.appendChild(ycf);
  yf.appendChild(el('p','ipucu',T('Onaylanınca video seçtiğin saatte YouTube kanalına yüklenir; 3 dakikaya kadar dikey ya da kare videolar Shorts olarak görünür. Açıklama videonun açıklaması olur (en çok 5000 karakter).','Once approved, the video is uploaded to the YouTube channel at the time you picked; vertical or square videos up to 3 minutes appear as Shorts. The caption becomes the video description (at most 5000 characters).')));
  form.appendChild(yf);
  function ytAyar(){
    var o={title:yb.value.trim(),privacy_status:yg.value||'public',made_for_kids:ycEvet.checked?true:ycHayir.checked?false:null};
    if(c.AIU)o.ai_uretim=true; /* F18-15: sunucu status.containsSyntheticMedia: true gönderir */
    return o;
  }
  function disBag(href,metin){var a=el('a','kr-yy-bag',metin);a.href=href;a.target='_blank';a.rel='noopener';return a}
  function rizaYaz(){
    while(rizaP.firstChild)rizaP.removeChild(rizaP.firstChild);
    var bc=ttMarka.k.checked&&ttUcretli.k.checked,mz=disBag(TT_MUZIK,T('Müzik Kullanım Onayı','Music Usage Confirmation'));
    rizaP.appendChild(d.createTextNode(T('Gönderiyi onaylayarak TikTok\'un ','By approving the post, you agree to TikTok\'s ')));
    if(bc){rizaP.appendChild(disBag(TT_BC,T('Markalı İçerik Politikası','Branded Content Policy')));rizaP.appendChild(d.createTextNode(T(' ve ',' and ')))}
    rizaP.appendChild(mz);rizaP.appendChild(d.createTextNode(T(' koşullarını kabul edersin.','.')));
  }
  function ttKilit(){
    var marka=ttMarka.k.checked,self=gs.value==='SELF_ONLY';
    malt.hidden=!marka;
    if(!marka){ttKendi.k.checked=false;ttUcretli.k.checked=false}
    var so=gs.querySelector('option[value="SELF_ONLY"]');if(so)so.disabled=marka&&ttUcretli.k.checked;
    ttUcretli.k.disabled=self;if(self)ttUcretli.k.checked=false;
    var m='';
    if(marka&&self)m=T('Markalı içerik "Sadece ben" görünürlüğüyle paylaşılamaz; bunun için başka bir görünürlük seç.','Branded content cannot be posted as "Only me"; choose another visibility for it.');
    else if(marka&&ttUcretli.k.checked)m=T('Video "Ücretli ortaklık" etiketiyle yayınlanır.','The video is labeled "Paid partnership".');
    else if(marka&&ttKendi.k.checked)m=T('Video "Tanıtım içeriği" etiketiyle yayınlanır.','The video is labeled "Promotional content".');
    else if(marka)m=T('Seçeneklerden en az birini işaretle.','Tick at least one of the options.');
    markaNot.textContent=m;markaNot.hidden=!m;rizaYaz();
  }
  [ttMarka.k,ttKendi.k,ttUcretli.k].forEach(function(x){x.addEventListener('change',ttKilit)});gs.addEventListener('change',ttKilit);
  ttKilit();
  function ttSureYaz(){
    var sn=c.st?Number(c.st.toplam)||0:0;
    if(ttMax>0){sureNot.hidden=false;
      sureNot.textContent=ttMax%60===0&&ttMax>=60?T('Bu hesap en çok '+(ttMax/60)+' dakikalık video paylaşabilir.','This account can post videos up to '+(ttMax/60)+' minutes long.')
        :T('Bu hesap en çok '+ttMax+' saniyelik video paylaşabilir.','This account can post videos up to '+ttMax+' seconds long.');
      if(sn>ttMax)sureNot.textContent+=' '+T('Bu video '+c.sureSoz(sn)+'; kısalt ya da TikTok\'u seçme.','This video is '+c.sureSoz(sn)+'; shorten it or leave TikTok unselected.');
    }else sureNot.hidden=true;
  }
  var ttTur=0;
  function ttYukle(yeni){
    var my=++ttTur,odak=odakta(ttKim);while(ttKim.firstChild)ttKim.removeChild(ttKim.firstChild);
    ttKim.appendChild(el('p','ipucu',T('TikTok hesabı okunuyor…','Reading the TikTok account…')));
    ttAl(yeni).then(function(y){
      if(my!==ttTur||!k.isConnected)return;
      while(ttKim.firstChild)ttKim.removeChild(ttKim.firstChild);
      var v=y.data;
      if(!v||!v.ok||!v.creator){
        var kod=hataKodu(y),bag=kod==='not_found'||kod==='not_connected'||kod==='reconnect_required';
        var tx=kod==='not_found'||kod==='not_connected'?T('Bağlı TikTok hesabı yok. Önce TikTok hesabını bağla.','No TikTok account is connected. Connect your TikTok account first.')
          :kod==='reconnect_required'?T('TikTok hesabının paylaşım izni yok. Bağlı hesaplar\'da TikTok kartındaki "Paylaşım izni ver" ile izin ver.','Your TikTok account has no posting permission. Use "Allow posting" on the TikTok card in Connected accounts.')
          :kod==='platform'||kod==='plan_required'||kod==='auth'||kod==='tt_cannot_post_now'?hataSoz(kod,y.status).metin
          :T('TikTok hesap bilgisi şu an alınamadı. Yeniden dene.','The TikTok account details could not be loaded right now. Try again.');
        /* kv2ux4: yayın kutusuyla aynı düzen: neden + "Kod:" + tek düğme */
        var p=el('div','ck-uyari ck-uyari--uyari kr-yy-tt-hata'),a=bag?el('a',null,T('Bağlı hesaplar','Connected accounts')):yolBag(kod);
        if(bag)a.href=BAGLA;
        if(a)a.className='btn btn-cizgi btn-kucuk kr-yy-bag';
        else{a=el('button','btn btn-cizgi btn-kucuk kr-yy-tekrar',T('Yeniden dene','Try again'));a.type='button';a.addEventListener('click',function(){ttYukle(true)})}
        p.appendChild(uyariIkon());
        p.appendChild(govdeKur([metinP(tx),kod==='plan_required'?null:kodYaz(kod==='not_found'?'not_connected':hataSoz(kod,y.status).kod,'p')],[a]));
        ttKim.appendChild(p);if(odak&&odakYok())a.focus({preventScroll:true});return;
      }
      var cr=v.creator,hp=el('p','kr-yy-tt-hesap');
      hp.appendChild(d.createTextNode(T('Paylaşılacak TikTok hesabı: ','Posting to TikTok account: ')));
      hp.appendChild(el('strong',null,String(cr.nickname||cr.username||'')));
      if(cr.username)hp.appendChild(d.createTextNode(' (@'+cr.username+')'));
      ttKim.appendChild(hp);
      gsYaz(Array.isArray(v.privacy_options)?v.privacy_options:[]);
      gip.textContent=v.only_self?T('TikTok hesabın gizli: video yalnız "Sadece ben" görünürlüğüyle paylaşılabilir.','Your TikTok account is private: the video can only be posted as "Only me".')
        :T('TikTok kuralı gereği varsayılan yok; her gönderi için sen seçersin.','TikTok requires you to choose this for every post; there is no default.');
      var kilitli=false;
      [[ttYorum,v.comment_disabled],[ttDuet,v.duet_disabled],[ttStitch,v.stitch_disabled]].forEach(function(x){x[0].k.disabled=!!x[1];if(x[1]){x[0].k.checked=false;kilitli=true}});
      izNot.hidden=!kilitli;
      var mx=Number(v.max_duration_sec);ttMax=mx>0?mx:0;ttSureYaz();ttKilit();
      if(odak&&odakYok()&&gs)gs.focus({preventScroll:true});
    });
  }
  function ttAyar(){
    var marka=ttMarka.k.checked;
    var o={privacy_level:gs.value||null,disable_comment:!ttYorum.k.checked,disable_duet:!ttDuet.k.checked,disable_stitch:!ttStitch.k.checked,
      brand_organic_toggle:marka&&ttKendi.k.checked,brand_content_toggle:marka&&ttUcretli.k.checked,is_aigc:ttYz.k.checked,
      duration_sec:Math.max(0.1,Math.round((Number(c.st&&c.st.toplam)||0)*10)/10)};
    if(c.AIU){o.ai_uretim=true;o.is_aigc=true} /* F18-15: sunucu da is_aigc'i zorlar */
    return o;
  }

  form.appendChild(hata);
  var ey=el('div','kr-yy-eylem');
  var gb=c.dugme('btn-ana kr-yy-gonder','yukle',T('Yayınla','Publish'));
  /* kvux9: pasifken tıklama gönderim yapmaz (kit aria-disabled tıklamayı zaten keser); neden görünür satırda, aria-describedby ile okunur */
  gb.addEventListener('click',function(){if(!c.pasifMi(gb))gonder()});
  /* dalga3c: hesapsızken neden satırı telefonda düğmenin bir ekran üstünde kalır; pasif düğmeye basınca satır görünür, odak "Hesap bağla"ya
     geçer. Kit pasif düğmenin tıklamasını document yakalamasında keser, bu yüzden window'da dinlenir; kart sayfadan çıktıysa dinleyici düşer */
  var hesKilit=false;
  function hesGit(e){
    if(!k.isConnected){window.removeEventListener('click',hesGit,true);return}
    if(!hesKilit||!gb.contains(e.target))return;
    var a=hesP.querySelector('a');if(a)a.focus({preventScroll:true,focusVisible:true});gorun(hesP);
  }
  if(!GENEL&&window.addEventListener)window.addEventListener('click',hesGit,true);
  /* Yayın kuyruğunda aç (kvux9; eski adı "Kuyrukta planla"): çıktı tarayıcıda saklanır (IndexedDB 'smc-ek', studyo-kurgu.js ekKaydet) ve
     yayın kuyruğunun formu ?ek=<id> ile bu medya seçili açılır; tarih, kanal ve biçim orada seçilir. Bu adımda sunucuya bir şey gitmez.
     Sayfa değiştiği için simge dış bağlantı (metnin ardında) */
  var pb=null;
  if(typeof c.ekKaydet==='function'&&window.indexedDB){
    pb=c.dugme('btn-metin kr-yy-planla',null,T('Yayın kuyruğunda aç','Open in publish queue'));pb.appendChild(disIkon());
    pb.addEventListener('click',function(){if(!c.pasifMi(pb))planla()});
  }
  /* kv2ux5: asıl eylem önce; Sekme sırası görsel sırayla aynı */
  ey.appendChild(gb);if(pb)ey.appendChild(pb);form.appendChild(ey);
  /* kv2ux2: ilerleme, neden olan düğmenin altında (adım + yüzde + İptal). Canlı bölge değil: adımı bir kez S.durum duyurur, sonucu .kr-yy-cikti */
  var il=el('div','ck-uyari kr-yy-ilerle'),ilG=el('div','ck-uyari__govde'),ilA=el('p','ck-uyari__metin ck-ilerleme-metin kr-yy-adim'),
    ilC=el('progress','ck-ilerleme'),ilN=el('p','ck-uyari__metin kr-yy-sinir'),ilE=el('div','ck-uyari__eylem'),ilD=el('button','btn btn-cizgi btn-kucuk kr-yy-iptal',T('İptal','Cancel')),ilAc=null,ilB=gb;
  il.hidden=true;ilC.max=100;ilC.setAttribute('aria-label',T('Kayıt ilerlemesi','Recording progress'));ilD.type='button';ilE.appendChild(ilD);
  [ilA,ilC,ilN,ilE].forEach(function(x){ilG.appendChild(x)});il.appendChild(ilG);form.appendChild(il);
  ilD.addEventListener('click',function(){if(ilAc)ilAc.abort()});
  /* kvux9 (AK-H5, kvux7 ertelemesi): gönder pasifse nedeni eylem satırının altında görünür ve aria-describedby ile okunur */
  var nedenP=el('p','ipucu st-neden kr-yy-neden');nedenP.id=on+'neden';nedenP.hidden=true;form.appendChild(nedenP);
  /* kvux11b: satırda iki parça (tek neden satırı): gönder nedeni (biçim yok / kanal yok) ve seslendirme nedeni. Gönder kendi parçasına,
     seslendirme parçası iki düğmeye bağlı (aria-describedby; Yayınla pasif değil ama tıklanınca kayıt bu yüzden başlamaz); ikisi birden
     doluysa aralarında boşluk. Sıra: önce kanal (önkoşul), sonra seslendirme (bekleme) — seslendirme parçası iki düğmeyi kapsadığından
     düğme sırasına bağlı değil */
  var nedenG=el('span','kr-yy-neden-g'),nedenA=d.createTextNode(''),nedenK=el('span','kr-yy-neden-k');nedenG.id=on+'neden-g';nedenK.id=on+'neden-k';
  nedenP.appendChild(nedenG);nedenP.appendChild(nedenA);nedenP.appendChild(nedenK);
  var fmtYok=false;
  k.appendChild(cikti);
  k.appendChild(hz);

  function secili(){return PL.filter(function(p){var i=ui.kanal[p.k];return i&&i.checked&&!i.disabled})}
  /* otomatik çiplerin hepsine aynı söz (açıklama kimliği) */
  function otoDby(kim,v){PL.forEach(function(p){if(!p.elle&&ui.kanal[p.k])dby(ui.kanal[p.k],kim,v)})}
  function odakta(x){for(var n=d.activeElement;n;n=n.parentNode)if(n===x)return true;return false}
  /* odaktaki düğme silinince odak sayfa başına düşer; kullanıcı bu arada başka yere geçtiyse dokunulmaz */
  function odakYok(){var a=d.activeElement;return !a||a===d.body||a.isConnected===false}
  /* odak x'te ya da boşta: kilitli (inert) alana tıklanınca odak gövdeye değil, kartı saran odaklanabilir kaba (main) düşer */
  function bosta(x){var a=d.activeElement;return odakYok()||a===x||(a!==k&&a.contains(k))}
  /* iş bitince boşta kalan odak işi başlatan düğmeye döner; sonuç eylem satırının yerindeyse ya da kullanıcı başka alandaysa dokunulmaz */
  function odakGeri(b){if(k.isConnected&&!ey.hidden&&bosta())b.focus({preventScroll:true})}
  function gizliMi(x){for(;x&&x!==k;x=x.parentNode)if(x.hidden)return true;return false}
  /* kv2ux2: gizlenen İptal'deki odak işi başlatan düğmeye döner. ac varsa İptal görünür (yalnız kayıt sürerken) */
  function ilOdak(x){if(odakta(x))ilB.focus({preventScroll:true})}
  function ilYaz(m,oran){
    var y=oran==null?null:Math.round(Math.max(0,Math.min(1,oran||0))*100),t=m+(y==null?'':' · '+T('%'+y,y+'%'));
    if(ilA.textContent!==t)ilA.textContent=t;ilC.hidden=y==null;if(y!=null)ilC.value=y;
  }
  /* üstteki yapışkan çubuk ile telefondaki alt menü kutuyu örtmesin: örtülecek yerdeyse ortaya kaydırılır, yerindeyse sayfa oynamaz */
  function gorun(x){
    if(!x.scrollIntoView)return;
    var q=x.getBoundingClientRect?x.getBoundingClientRect():null,h=window.innerHeight||0;
    if(!q||!h)x.scrollIntoView({block:'nearest'});else if(q.top<180||q.bottom>h-90)x.scrollIntoView({block:'center'});
  }
  function ilAdim(b,m,oran,ac,sinir){
    var yeni=il.hidden;ilB=b;if(!ac)ilOdak(ilE);ilAc=ac||null;ilE.hidden=!ac;ilN.textContent=sinir||'';ilN.hidden=!sinir;ilYaz(m,oran);il.hidden=false;if(yeni)gorun(il);
  }
  function ilKapat(){ilOdak(il);ilAc=null;il.hidden=true}
  function kayitAdim(b,ac,sinir){ilAdim(b,T('Kaydediliyor','Recording'),0,ac,sinir);return function(p){ilYaz(T('Kaydediliyor','Recording'),p)}}
  /* Y2: boyut kayıt bitmeden bilinmez; motorun hız sınırlarından (studyo-motor.js exportVideo) tahmin edilir, o yüzden "aşabilir" */
  function sinirSoz(st0,M,sesli){
    var a=M.aspects&&st0.t&&M.aspects[st0.t.aspect];if(!a)return '';
    var hiz=Math.max(5e6,Math.min(8e6,a[0]*a[1]/2073600*8e6))+(sesli?128000:0);
    return hiz*(Number(st0.toplam)||0)/8>MAX?T('Bu video 25 MB sınırını aşabilir. Aşarsa yayınlanamaz ama dosyayı indirebilirsin.','This video may go over the 25 MB limit. If it does, it can’t be published, but you can download the file.'):'';
  }
  function hazirMi(st0){if(hazir&&!(hazir.st===st0&&ayniMi(hazir.pj,c.proje())))hazir=null;return hazir}
  /* yüklenen dosya sunucuda 7 gün durur, plan en çok 6 gün sonrası: yarım günden eski bağlantı yeniden yüklenir */
  function tazeUrl(h){return h.urls&&Date.now()-h.urlT<43200000?h.urls.slice():[]}
  /* tamamlanan kanalların seçimi kalkar; düğme "Yalnız kalanları dene" olur */
  function ayikla(l){if(!l.length)return;l.forEach(function(p){var i=ui.kanal[p.k];if(i)i.checked=false});kalan=true;durumYaz()}
  /* dosya kaybolmaz: kutudan indirilir. asil: indirmek kutunun tek eylemi; değilse yanında sade ikinci düğme */
  function dosyaD(o,asil){
    var ds=o.dosyalar;bekPj=o.pj;bekTek=ds.length<2;
    var b=c.dugme((asil?'btn-cizgi':'btn-metin')+' btn-kucuk kr-yy-dosya','indir',GORSEL?(ds.length>1?T('Görselleri indir','Download the images'):T('Görseli indir','Download the image')):T('Videoyu indir','Download the video'));
    b.addEventListener('click',function(){if(!c.pasifMi(b))topluIndir(ds,b)});return b;
  }
  /* kv2ux4: yayın kartının tek hata/uyarı kutusu (kit ck-uyari). ust: gövde düğümleri, alt: eylem satırı. Canlı bölge yine .kr-yy-cikti */
  function govdeKur(ust,alt){
    var g=el('div','ck-uyari__govde');ust.forEach(function(x){if(x)g.appendChild(x)});
    alt=alt.filter(Boolean);if(alt.length){var e=el('div','ck-uyari__eylem');alt.forEach(function(x){e.appendChild(x)});g.appendChild(e)}
    return g;
  }
  /* kv2ux5: yerde=true → sonuç alanı yerine çiplerin altındaki kutu (.kr-yy-yer); kapalı çipler nedeni aria-describedby ile okur */
  function yerSil(){while(yer.firstChild)yer.removeChild(yer.firstChild);yer.className='kr-yy-yer';yer.hidden=true}
  function kutuYaz(tur,ust,alt,yerde){
    if(yerde){
      yerSil();ust[0].id=on+'yer';yer.appendChild(uyariIkon());yer.appendChild(govdeKur(ust,alt));
      yer.className='ck-uyari ck-uyari--'+tur+' kr-yy-yer';yer.hidden=false;
      otoDby(on+'yer',true);return;
    }
    ciktiYaz([uyariIkon(),govdeKur(ust,alt)]);cikti.className='ck-uyari ck-uyari--'+tur+' kr-yy-cikti';
  }
  function metinP(m){return el('p','ck-uyari__metin',m)}
  function kodYaz(kod,etiket){return el(etiket,'ck-durum__kod',T('Kod: ','Code: ')+kod)}
  /* hata olmayan bilgi (Pro, kanal yok, dosya saklanamadı): neden + yol; "Kod:" yazılmaz */
  function bilgiYaz(m,a,yerde){if(a)a.className='btn btn-cizgi btn-kucuk kr-yy-bag';kutuYaz('uyari',[metinP(m)],[a],yerde)}
  /* karttaki alana götüren eylemler: [düğme adı, alan] */
  function alanBul(tur){
    if(tur==='metin')return [T('Metni düzelt','Edit the text'),ta];
    if(tur==='saat')return zPlan.checked?[T('Saati seç','Pick a time'),ti]:null;
    if(tur==='yt')return yb?[T('YouTube ayarlarına git','Go to the YouTube settings'),yb]:null;
    if(tur==='tt')return gs?[T('TikTok ayarlarına git','Go to the TikTok settings'),gs]:null;
    return tur==='kanal'&&ui.ilk?[T('Kanal seç','Choose a channel'),ui.ilk]:null;
  }
  /* kutu dururken alan gizlenmiş olabilir (kanal kapandı, "Hemen" seçildi): odak alanı açan seçime gider */
  function alanaGit(tur,x){
    if(gizliMi(x))x=tur==='yt'?ui.kanal.youtube:tur==='tt'?ui.kanal.tiktok:tur==='saat'?zPlan:null;
    x=x||ui.ilk;if(x)x.focus();
  }
  /* hatanın tek eylemi. o.dene: yeniden denemenin düğmesi (gb / pb) ya da işlevi */
  function eylemD(x,o,sinif){
    var tur=x.tur,n=null,al;
    if(tur==='yol')n=yolBag(x.ham);else if(tur==='kuyruk')n=kuyrukBag(T('Kuyrukta aç','Open the queue'));
    if(n){n.className='btn '+sinif+' btn-kucuk kr-yy-bag';return n}
    if(tur==='indir'&&o.dosyalar)return dosyaD(o,true);
    if(tur==='slayt'){
      n=el('button','btn '+sinif+' btn-kucuk kr-yy-duzelt kr-yy-slayt',T((x.slayt+1)+'. slayta git','Go to slide '+(x.slayt+1)));n.type='button';
      n.addEventListener('click',function(){
        if(is)return;c.slaytGit(x.slayt);
        var kr1=c.R&&c.R.kareler&&c.R.kareler[x.slayt];if(kr1){kr1.focus({preventScroll:true});gorun(kr1)}
      });
      return n;
    }
    al=alanBul(tur);
    n=el('button','btn '+sinif+' btn-kucuk '+(al?'kr-yy-duzelt':'kr-yy-tekrar'),al?al[0]:T('Yeniden dene','Try again'));n.type='button';
    n.addEventListener('click',function(){
      if(is)return;
      if(al){alanaGit(tur,al[1]);return}
      if(typeof o.dene==='function'){o.dene();return}
      o.dene.focus();if(!c.pasifMi(o.dene))o.dene.click();
    });
    return n;
  }
  /* o: {l:[{ad?, kod, durum, asama?, ek?} | {metin, kod}], once?, tur?, dosyalar?, hazir?, pj?, dene, kuyruk?}. Kanalların eylemi aynıysa kutuda bir
     kez durur; ayrıysa her satır kendi eylemini taşır, "Yeniden dene" yine tektir (kalan kanalların hepsini dener) */
  function hataKutu(o){
    var l=o.l.map(function(x){
      var h=x.metin?{metin:x.metin,kod:x.kod}:hataSoz(x.kod,x.durum);
      var tur=eylemTur(x.kod,x.asama);if(o.liste&&tur!=='yol')tur='tekrar';
      if(x.slayt>=0)tur='slayt';
      return {ham:x.kod,slayt:x.slayt,tur:tur,kod:x.kod==='plan_required'?'':h.kod,metin:(x.ad?x.ad+': ':'')+h.metin+(x.ek||'')};
    });
    var an=function(x){return x.tur==='yol'?yolBag(x.ham).href:x.tur},ortak=l.every(function(x){return an(x)===an(l[0])});
    var ust=[o.once?metinP(o.once):null,o.eski],alt=[];
    if(l.length===1){ust.push(metinP(l[0].metin));if(l[0].kod)ust.push(kodYaz(l[0].kod,'p'))}
    else if(l.length){
      var ul=el('ul','kr-yy-liste');
      l.forEach(function(x){
        var li=el('li');li.appendChild(d.createTextNode(x.metin+' '));if(x.kod)li.appendChild(kodYaz(x.kod,'span'));
        if(!ortak&&x.tur!=='tekrar'&&x.tur!=='indir'){li.appendChild(d.createTextNode(' '));li.appendChild(eylemD(x,o,'btn-metin'))}
        ul.appendChild(li);
      });
      ust.push(ul);
    }
    var ind=l.some(function(x){return x.tur==='indir'}),asil=ortak?l[0]:l.filter(function(x){return x.tur==='tekrar'})[0]||l.filter(function(x){return x.tur==='indir'})[0];
    if(asil)alt.push(eylemD(asil,o,'btn-cizgi'));
    if(o.dosyalar){
      if(o.hazir&&!GENEL&&l.some(function(x){return x.tur!=='indir'&&x.tur!=='kuyruk'}))ust.push(el('p','kr-yy-hazir',gorselTek()?T('Görselin hazır; yeniden denersen bir daha hazırlanmaz.','Your image is ready; if you try again, it won’t be prepared again.'):GORSEL?T('Görsellerin hazır; yeniden denersen bir daha hazırlanmaz.','Your images are ready; if you try again, they won’t be prepared again.'):T('Videon hazır; yeniden denersen bir daha kaydedilmez.','Your video is ready; if you try again, it won’t be recorded again.')));
      if(!(asil&&asil.tur==='indir'))alt.push(dosyaD(o,ind&&!asil));
    }
    if(o.kuyruk&&!(ortak&&asil&&asil.tur==='kuyruk')){var kb=kuyrukBag();kb.className='btn btn-metin btn-kucuk kr-yy-bag';alt.push(kb)}
    kutuYaz(o.tur||'hata',ust.filter(Boolean),alt,o.yerde);
  }
  function hataGoster(o){hataKutu(o);gorun(cikti)}
  /* dışa aktarma hatası (motor): söz studyo-kurgu.js'ten, kod metindeyse oradan, yoksa motorun kısa adı */
  function aktarHata(_x,m,b){var y=kodAyir(m),ad=_x&&/^[a-z_]{3,24}$/.test(_x.message||'')?_x.message:'export';hataKutu({l:[{metin:y.metin,kod:y.kod||ad}],dene:b})}
  /* başarı: sonuç, eylem satırının yerini alır. Kanal, saat, açıklama ya da video değişince (ya da "Başka kanala paylaş") form geri gelir;
     gönderilmiş kanalların seçimi kalkar ki aynı gönderi ikinci kez gitmesin (video değiştiyse yeni gönderidir, seçim kalır) */
  function bittiYaz(parca,l,pj){
    var e=el('div','ck-uyari__eylem'),a=kuyrukBag(T('Kuyrukta gör','See in the queue')),b=el('button','btn btn-cizgi btn-kucuk kr-yy-baska',T('Başka kanala paylaş','Share to another channel'));
    a.className='btn btn-cizgi btn-kucuk kr-yy-bag';b.type='button';
    b.addEventListener('click',function(){
      if(is)return;var g=giden||[];formaDon();durumYaz();
      var ilk=PL.map(function(p){return ui.kanal[p.k]?p:null}).filter(function(p){return p&&!ui.kanal[p.k].disabled&&g.indexOf(p.k)<0})[0];
      var h=ilk?ui.kanal[ilk.k]:ui.ilk;if(h)h.focus();
    });
    e.appendChild(a);e.appendChild(b);parca.push(e);
    giden=l.map(function(p){return p.k});gidenPj=pj;kalan=false;
    var icte=odakta(ey)||odakta(il),bos=bosta();
    ciktiYaz(parca,'ok');ey.hidden=true;nedenP.hidden=true;etiketYaz();
    if(icte||bos)a.focus({preventScroll:true});
    if(icte)gorun(cikti);
  }
  function formaDon(degisen,secimKalsin){
    if(!giden){if(is)arada=true;return}
    var g=giden,b=cikti.querySelector('.kr-yy-baska');giden=null;gidenPj=null;ey.hidden=false;
    if(!secimKalsin)g.forEach(function(x){if(x!==degisen&&ui.kanal[x])ui.kanal[x].checked=false});
    if(b)b.remove();
  }
  function formGeri(){var g=giden;formaDon();if(g)durumYaz()}
  /* video değişince eski söz kalmaz: başarıda form geri gelir; hata kutusunda "yeniden kaydedilmez" kalkar, indirme düğmesi "Önceki videoyu
     indir", gönder düğmesi olağan adı olur (yeni video kalan kanallara da baştan gider) */
  function esitle(){
    if(is||!k.isConnected)return;
    if(gidenEsitle&&GORSEL)gidenEsitle();
    if(giden&&!ayniMi(gidenPj,c.proje())){formaDon(null,true);durumYaz()}
    if(bekPj&&!ayniMi(bekPj,c.proje())){
      bekPj=null;kalan=false;
      /* büyük slayt kutusu: slayt silindi, oran ya da görsel değişti; "3. slayt" artık başka bir slayt olabilir */
      if(cikti.querySelector('.kr-yy-slayt')){ciktiYaz(null);durumYaz();return}
      var h=cikti.querySelector('.kr-yy-hazir'),b=cikti.querySelector('.kr-yy-dosya'),sp=b&&b.querySelector('span');
      if(h)h.remove();
      if(sp)sp.textContent=GORSEL?(bekTek?T('Önceki görseli indir','Download the previous image'):T('Önceki görselleri indir','Download the previous images')):T('Önceki videoyu indir','Download the previous video');
      durumYaz();
    }
  }
  videoEsitle=esitle;
  /* gönderim biterken: yükleme sürerken yapılan değişiklik "gönderildi" sanılmasın */
  function sonBak(){esitle();if(arada){arada=false;formGeri()}}
  function taslakMi(){return !!liste&&!liste.media_upload}
  /* planlama sınırı: video yüklenecekse 6 gün (sunucuda 7 gün saklanır), taslak yolunda 180 gün */
  function uzak(){return taslakMi()?UZAK:UZAK_MEDYA}
  function sinirYaz(){
    hemenP.textContent=!taslakMi()?HEMEN:gorselTek()?HEMEN_TEK:HEMEN_TASLAK;
    /* ykux6: bütün kiplerde aynı başlangıç "İstanbul saati (GMT+3)." (kuyruktaki saat ipucu); sınırlar kipine göre (GENEL 10 dk, köprü 5 dk) */
    var IST=T('İstanbul saati (GMT+3). ','Istanbul time (GMT+3). ');
    if(GENEL){
      tip.textContent=IST+(taslakMi()?T('En erken 10 dakika sonrası, en geç 180 gün içinde.','At least 10 minutes from now, at most 180 days ahead.')
        :T('En erken 10 dakika sonrası, en geç '+MEDYA_GUN+' gün içinde (yüklenen video 7 gün saklanır).','At least 10 minutes from now, at most '+MEDYA_GUN+' days ahead (uploaded videos are kept for 7 days).'));
      if(zPlan.checked){ti.min=istDeger(Date.now()+ERKEN_GENEL);ti.max=istDeger(Date.now()+uzak()-60000)}
      return;
    }
    tip.textContent=IST+(taslakMi()?T('En erken 5 dakika sonrası, en geç 180 gün içinde.','At least 5 minutes from now, at most 180 days ahead.')
      :GORSEL?T('En erken 5 dakika sonrası, en geç '+MEDYA_GUN+' gün içinde (yüklenen görseller 7 gün saklanır).','At least 5 minutes from now, at most '+MEDYA_GUN+' days ahead (uploaded images are kept for 7 days).')
      :T('En erken 5 dakika sonrası, en geç '+MEDYA_GUN+' gün içinde (yüklenen video 7 gün saklanır).','At least 5 minutes from now, at most '+MEDYA_GUN+' days ahead (uploaded videos are kept for 7 days).'));
    if(zPlan.checked){ti.min=istDeger(Date.now()+ERKEN);ti.max=istDeger(Date.now()+uzak()-60000)}
  }
  function yalnizElle(s){return s.length>0&&!dogru(s).length}
  /* gk2ux8: LinkedIn'e 2+ slayt PDF belgesi olarak gider (kaydırmalı gönderi); tek görsel ve öteki hızlı kanallar görsel dosyası alır */
  function liPdf(s){return GORSEL&&typeof c.pdfYap==='function'&&!!c.st&&c.st.sahneler.length>1&&s.some(function(p){return p.p==='linkedin'})}
  /* PDF'in yanında görsel dosyası isteyen hızlı kanalların adı: "TikTok" / "Instagram ve TikTok" */
  function gorAd(l){return l.filter(function(p){return p.p!=='linkedin'}).map(function(p){return p.ad}).join(T(' ve ',' and '))}
  function etiketYaz(){
    var s=secili(),sp=gb.querySelector('span');
    var m=yalnizElle(s)?(GORSEL?(gorselTek()?T('Görseli indir ve paylaş','Download and share image'):T('Görselleri indir ve paylaş','Download and share images')):T('Videoyu indir ve paylaş','Download and share video')):kalan&&s.length?T('Yalnız kalanları dene','Try only the remaining ones'):taslakMi()?T('Kuyruğa taslak ekle','Add draft to queue'):zPlan.checked?T('Planla','Schedule'):T('Yayınla','Publish');
    if(liPdf(s)&&yalnizElle(s))m=s.length>1?T('Dosyaları indir ve paylaş','Download and share files'):T('PDF’i indir ve paylaş','Download and share PDF');
    if(sp)sp.textContent=m;
  }
  /* açıklama sınırı: seçili kanallardan (Hikâye hariç) en düşüğü */
  function limitAl(s){var m=0;s.forEach(function(p){if(p.f!=='story'&&p.lim&&(!m||p.lim<m))m=p.lim});return m||UZ}
  function durumYaz(){
    var s=secili(),dg=dogru(s),yalnizHik=s.length>0&&s.every(function(p){return p.f==='story'}),hik=s.some(function(p){return p.f==='story'});
    hikP.hidden=!hik;ta.disabled=false;ak.classList.toggle('kr-yy-soluk',yalnizHik);
    lim=limitAl(s);sayYaz();
    var tt=dg.some(function(p){return p.p==='tiktok'});tf.hidden=!tt;if(tt)ttYukle(false);
    yf.hidden=!dg.some(function(p){return p.p==='youtube'});
    /* yalnız hızlı paylaş seçiliyse zaman sorulmaz (video/görseller hemen iner) */
    zf.hidden=yalnizElle(s);
    ipYaz();
    tk.hidden=!zPlan.checked;hemenP.hidden=zPlan.checked;
    sinirYaz();if(zPlan.checked&&!ti.value)ti.value=istDeger(Date.now()+60*60000);if(zPlan.checked)farkYaz();
    etiketYaz();hesapSatir();girisYaz();gonderDurum();
  }
  /* hızlı paylaş ipucu + kvux9 16:9 Shorts uyarısı: kanal ve oran değişince (oranEsitle, dosya sonu) yeniden yazılır */
  function ipYaz(){
    var s=secili(),dg=dogru(s),eh=elleL(s);
    /* kv2ux5: hızlı paylaş ipucu yalnız hızlı kanal seçiliyken; otomatik kanalın notları kendi grubunda */
    var ot=[],ip=gorselTek()?T('Görsel cihazına iner, açılan sayfada yüklersin.','The image saves to your device; upload it on the page that opens.')
      :GORSEL?T('Görseller cihazına iner, açılan sayfada yüklersin.','The images save to your device; upload them on the page that opens.')
      :T('Video cihazına iner, açılan sayfada yüklersin.','The video saves to your device; upload it on the page that opens.');
    if(liPdf(eh))ip=eh.length>1?T('LinkedIn için slaytlar tek PDF olarak, '+gorAd(eh)+' için görseller ayrı ayrı cihazına iner.','For LinkedIn, the slides save as one PDF; for '+gorAd(eh)+', the images save separately.')
      :T('Slaytlar tek PDF olarak cihazına iner, LinkedIn’de belge olarak yüklersin.','The slides save as one PDF; upload it to LinkedIn as a document.');
    if(GORSEL&&dg.some(function(p){return p.f==='carousel'})){var n=c.st?c.st.sahneler.length:0;
      if(n>KARUSEL_EN)ot.push(T('Karusele ilk '+KARUSEL_EN+' slayt girer.','Only the first '+KARUSEL_EN+' slides go into the carousel.'))}
    if(GORSEL)gidenYaz(dg,ot);
    otoP.textContent=ot.join(' ');otoP.hidden=!ot.length;
    /* kvux9 (DG-E1): 16:9'da sabit ipucunun yerini uyarı alır (9:16 ve 1:1'de ipucu aynen kalır) */
    var yt169=!GORSEL&&!!(c.st&&c.st.t&&c.st.t.aspect==='16:9')&&s.some(function(p){return p.p==='youtube'});
    if(!yt169&&eh.some(function(p){return p.p==='youtube'}))ip+=' '+T('YouTube Shorts için video en çok 3 dakika, dikey ya da kare olmalı.','For YouTube Shorts the video must be at most 3 minutes, vertical or square.');
    elleP.textContent=ip;elleP.hidden=!eh.length;
    /* uyarı, seçili YouTube çipinin grubunda durur (otomatik öncelikli) */
    var og=ui.kanal.youtube&&ui.kanal.youtube.checked?kf:hf;if(oranP.parentNode!==og)og.appendChild(oranP);
    oranP.hidden=!yt169;
    ['youtube','yt_shorts'].forEach(function(x){dby(ui.kanal[x],oranP.id,yt169&&!!ui.kanal[x]&&ui.kanal[x].checked)});
  }
  /* gk2ux3: neyin gideceği. Karusel seçili değilken çok slaytta yalnız 1. slayt gider ve not bunu söyler (YY tek kaynak: gidenSay).
     ot: otomatik kanal notları (otoP); engel varken not yerine kutu konuşur */
  function gidenYaz(dg,ot){
    if(!c.st||!c.st.t)return;
    var n=c.st.sahneler.length,oran=c.st.t.aspect,et=engelTur(n,oran,dg),sy=gidenSay(n,oran,dg,taslakMi());
    siraYaz(n);engelYaz(et,dg);
    var po=dg.some(function(p){return p.f==='post'}),hi=dg.some(function(p){return p.f==='story'}),tn='';
    if(et)ot.length=0;
    else if(taslakMi()){
      /* taslakta bütün dosyalar iner, görseli kuyrukta kullanıcı ekler: Gönderi ve Hikâye tek görsel alır */
      if(n>1&&(po||hi)){
        tn=po&&hi?T('Hepsi iner. Gönderi ve Hikâye’ye yalnız 1. slaydı ekle.','All slides download. Add only slide 1 to the post and the story.')
          :po?T('Hepsi iner. Gönderi’ye yalnız 1. slaydı ekle.','All slides download. Add only slide 1 to the post.')
          :T('Hepsi iner. Hikâye’ye yalnız 1. slaydı ekle.','All slides download. Add only slide 1 to the story.');
        ot.push(tn);
      }
    }else if(n>1&&sy===1){
      ot.push(T('Yalnız 1. slayt gider.','Only slide 1 will be sent.')+(!ui.kanal.ig_carousel||ui.kanal.ig_carousel.disabled?'':n>KARUSEL_EN
        ?T(' İlk '+KARUSEL_EN+' slayt için Instagram Karusel’i seç.',' To send the first '+KARUSEL_EN+', choose Instagram Carousel.')
        :T(' Hepsi için Instagram Karusel’i seç.',' To send them all, choose Instagram Carousel.')));
    }else if(n>1&&dg.length>1&&dg.some(function(p){return p.f==='carousel'})){
      ot.push(po&&hi?T('Gönderi ve Hikâye’ye yalnız 1. slayt gider.','Post and Story get slide 1 only.'):po?T('Gönderi’ye yalnız 1. slayt gider.','Post gets slide 1 only.'):T('Hikâye’ye yalnız 1. slayt gider.','Story gets slide 1 only.'));
    }
    kucukYaz(n,oran,sy,tn);
  }
  /* birden çok slaytta ilk seçenek Karusel, tek görselde Gönderi (çip adları aynı); odaktaki çip yerinden oynatılmaz */
  function siraYaz(n){
    var k0=ui.kanal.ig_carousel,p0=ui.kanal.ig_post;if(!k0||!p0||odakta(ks))return;
    var a=k0.parentNode,b=p0.parentNode,once=n>1?a:b,sonra=n>1?b:a;
    if(ks.firstChild!==once){ks.insertBefore(once,ks.firstChild);ks.insertBefore(sonra,once.nextSibling||null)}
    if(!once.firstChild.disabled)ui.ilk=once.firstChild;
  }
  function engelYaz(et,dg){
    var kr0=ui.kanal.ig_carousel,po=ui.kanal.ig_post,imza=et+(et==='az'&&po&&po.checked?'+':'');
    PL.forEach(function(p){if(!p.elle)dby(ui.kanal[p.k],engP.id,!!et&&dg.indexOf(p)>=0&&(et==='az'?p.f==='carousel':p.f!=='story'))});
    if(imza===engSon)return;
    engSon=imza;while(engP.firstChild)engP.removeChild(engP.firstChild);engP.hidden=!et;if(!et)return;
    var az=et==='az',birak=az&&!!po&&po.checked;
    var m=az?T('Karusel için en az 2 slayt gerekli.','A carousel needs at least 2 slides.')
      :T('9:16 yalnız Hikâye için. Instagram Gönderi ve Karusel 4:5, 1:1 ya da 16:9 ister.','9:16 is only for Story. Instagram Post and Carousel need 4:5, 1:1 or 16:9.');
    var b=el('button','btn btn-cizgi btn-kucuk kr-yy-duzelt',!az?T('Oranı 4:5 yap','Set the ratio to 4:5'):birak?T('Karusel’i bırak','Remove Carousel'):T('Gönderi’yi seç','Choose Post'));b.type='button';
    b.addEventListener('click',function(){
      if(is)return;
      if(az){
        kr0.checked=false;if(po&&!po.disabled)po.checked=true;
        hataYaz('');kalan=false;hzSil();formaDon('ig_post');durumYaz();
        var h=po&&!po.disabled?po:kr0;h.focus();
      }else{
        var os=c.R&&c.R.oranSel;if(!os)return;
        os.value='4:5';os.dispatchEvent(new Event('change',{bubbles:true}));
        hataYaz('');durumYaz();
        var z=dg.filter(function(p){return p.f!=='story'&&ui.kanal[p.k]})[0];if(z)ui.kanal[z.k].focus();
      }
      S.durum(az?(birak?T('Karusel bırakıldı.','Carousel removed.'):T('Gönderi seçildi.','Post selected.')):T('Oran 4:5 oldu.','The ratio is now 4:5.'));
    });
    engP.appendChild(uyariIkon());engP.appendChild(govdeKur([metinP(m)],[b]));
    /* kart ilk kurulurken duyurulmaz; sonradan çıkan engel bir kez söylenir */
    if(!engIlk)S.durum(m);
  }
  /* küçük resim sırası: film şeridindeki hazır tuvallerden kopya (yeniden çizim yok). Sığmayanlar "+N" ile söylenir, satır kaymaz */
  function kucukYaz(n,oran,sy,tn){
    gdP.hidden=!sy;if(!sy)return;
    var ad=n>1?T(n+' slayt',n+' slides'):T('1 görsel','1 image');
    gdL.textContent=ad+' · '+oran;
    gdS.setAttribute('aria-label',ad+', '+oran+'.'+(taslakMi()?(tn?' '+tn:''):' '+(sy===n?(n>1?T('Hepsi gider.','All of them will be sent.'):T('Bu görsel gider.','This image will be sent.'))
      :sy===1?T('Yalnız 1. slayt gider.','Only slide 1 will be sent.'):T('İlk '+sy+' slayt gider.','The first '+sy+' slides will be sent.'))));
    while(gdS.firstChild)gdS.removeChild(gdS.firstChild);
    var kl=(c.R&&c.R.kareler)||[],o=String(oran).split(':'),w=Math.max(1,Math.round(40*(Number(o[0])/Number(o[1])||1))),ar=4,en=gdS.clientWidth||0,sig=n;
    if(en&&n*(w+ar)-ar>en)sig=Math.max(1,Math.floor((en-36)/(w+ar)));
    for(var i=0;i<sig;i++){
      var kv=kl[i]&&kl[i].querySelector?kl[i].querySelector('canvas'):null,cv=el('canvas','kr-yy-kucuk'+(i<sy?'':' kr-yy-kucuk-yok'));
      cv.width=w*2;cv.height=80;
      if(kv&&kv.width){try{cv.getContext('2d').drawImage(kv,0,0,cv.width,cv.height)}catch(_k){}}
      gdS.appendChild(cv);
    }
    if(sig<n)gdS.appendChild(el('span','kr-yy-kucuk-art','+'+(n-sig)));
  }
  if(GORSEL){
    /* odak çiplerden klavyeyle çıkınca bekleyen sıra yazılır. relatedTarget yoksa (fareyle basma) dokunulmaz: çip basılıyken kaymasın;
       o durumda tıklamanın kendisi esitle'yi çağırır */
    ks.addEventListener('focusout',function(ev){
      if(!ev.relatedTarget||ks.contains(ev.relatedTarget))return;
      setTimeout(function(){if(!is&&k.isConnected&&c.st)siraYaz(c.st.sahneler.length)},0);
    });
    /* slayt sayısı, oran ya da kare çizimi değişince (studyo-kurgu.js kucukler → c.gidenCiz); tekil/çoğul değiştiyse kartın sözleri de yenilenir */
    gidenEsitle=function(){
      if(is||form.hidden||!k.isConnected||!c.st)return;
      var t=gorselTek();if(tekSon!==null&&tekSon!==t){tekSon=t;durumYaz();return}
      tekSon=t;ipYaz();
    };
    c.gidenCiz=function(){if(gidenEsitle)gidenEsitle()};
    if(typeof window.ResizeObserver==='function'){var gEn=0;new ResizeObserver(function(){var e2=gdS.clientWidth;if(e2&&e2!==gEn){gEn=e2;c.gidenCiz()}}).observe(gdP)}
  }
  /* kvux9 (AK-H3, DG-E2): giriş cümlesi kartta gerçekten duran, kullanılabilir çiplerden (kapalı çip sayılmaz: Pro gerekli, WebM'de
     Instagram). Platform adı bir kez (Reels + Hikâye → Instagram). kv2ux5: "bağlı hesabın yok" satırı görünürken cümle yok (çelişir) */
  function girisYaz(){
    var oto=[],hz=[];
    PL.forEach(function(p){var i=ui.kanal[p.k];if(!i||i.disabled)return;var ad=PL_AD[p.p],l=p.elle?hz:oto;if(l.indexOf(ad)<0)l.push(ad)});
    /* kvux9 inceleme #2: tarayıcı video kaydedemiyorsa neden formdan önce, giriş metninin yerinde uyarı olarak durur (alttaki satır kalır) */
    var m=fmtYok?fmtSoz():hesP.hidden||!hesKapali(secili())?girisMetni(oto,hz,taslakMi(),gorselTek()):'';girisP.textContent=m;girisP.hidden=!m;
    girisP.className=fmtYok?'not not-uyari kr-yy-giris':'ipucu kr-yy-giris';
  }
  function fmtSoz(){var KE=c.KE;return KE&&KE.hataMetni?KE.hataMetni({message:'video_unsupported'}):T('Bu tarayıcı video kaydını desteklemiyor.','This browser can’t record video.')}
  [zHemen,zPlan].forEach(function(x){x.addEventListener('change',function(){formaDon();durumYaz()})});
  /* ykux6: seçilen günün ofsetiyle fark satırı (yaz saati olan cihazda gün değişince fark değişebilir) */
  ti.addEventListener('input',function(){formGeri();farkYaz()});ti.addEventListener('change',function(){formGeri();farkYaz()});
  function hataYaz(m,odak){hata.textContent=m||'';hata.hidden=!m;if(m&&odak&&odak.focus)odak.focus()}
  /* sonuç alanı: [metin, düğüm…]. Yeni sonuç yazılınca bekleyen ilerleme duyurusu düşer: "Yükleniyor…" hatadan sonra okunmasın (gk2ux10) */
  function ciktiYaz(parcalar,tur){
    while(cikti.firstChild)cikti.removeChild(cikti.firstChild);
    cikti.className='not kr-yy-cikti'+(tur?' not-'+tur:'');
    (parcalar||[]).forEach(function(x){if(x==null)return;cikti.appendChild(typeof x==='string'?d.createTextNode(x):x)});
    if(parcalar)S.durum('');
  }
  function kapat(i){i.checked=false;i.disabled=true;i.parentNode.classList.add('cip-kapali')}
  /* WebM: Instagram (otomatik ve hızlı) kapanır. kvux4: Video'da İndir'in altındaki WebM kutusu (KE, c.R.webmU) görünürken uzun uyarı
     burada tekrar edilmez; kapalı çiplerin yanında yalnız kısa neden kalır (KE.WEBM_IG) */
  function igKapat(){
    PL.forEach(function(p){if(p.p!=='instagram'||!ui.kanal[p.k])return;kapat(ui.kanal[p.k]);dby(ui.kanal[p.k],webmP.id,!fmtYok)});
    var wu=!GENEL&&c.R&&c.R.webmU,kisa=wu&&wu.isConnected&&!wu.hidden&&c.KE&&c.KE.WEBM_IG;
    /* kvux9: tarayıcı hiç kaydedemiyorsa (fmtYok) WebM sözü yanlış olur; neden gönder altındaki satırda */
    webmP.textContent=kisa||webmSoz();webmP.hidden=fmtYok;girisYaz();
  }
  function cip(p,sira){
    var s=el('span','cip'),i=el('input');i.type='checkbox';i.id=on+'k-'+p.k;i.value=p.k;
    var l=el('label',null,p.ad);l.htmlFor=i.id;s.appendChild(i);s.appendChild(l);sira.appendChild(s);ui.kanal[p.k]=i;
    /* gk2ux10: kanal değişince önceki kanalın "Hızlı paylaş" kutusu da kapanır; odak seçimde kalır. Gönderim sürerken
       kutu o gönderimindir, durur: silinirse yönerge ve bağlantı geri gelmezdi */
    /* dalga3e: işaretlenen kanal hesap satırını çıkarır ya da değiştirirse söz bir kez duyurulur (Yayınla bu yüzden kapanabilir) */
    i.addEventListener('change',function(){
      var h0=hesSoz();hataYaz('');kalan=false;if(!is)hzSil();formaDon(p.k);durumYaz();
      var h1=hesSoz();if(i.checked&&h1&&h1!==h0)S.durum(h1);
    });return i;
  }
  /* kv2ux5: açık otomatik kanal var ama hiçbirine hesap bağlı değil → çiplerin altında "Hesap bağla" (gönderim beklemeden). Yalnız Video ve
     Görsel: AI Video ve Editör aynı satırı kartın dışında kendisi yazar. pl: kullanılabilir otomatik platformlar (Pro gerekliyse boş).
     hesapNo: yalnız son okumanın cevabı yazılır (sekmeye art arda dönünce geç gelen eski cevap yenisini ezmesin).
     dalga3c: satır açılıp kapanınca Yayınla'nın pasifliği de tazelenir (gonderDurum); gönderim sürerken pasifYap(false) tazeler.
     dalga3e: denetim kanal bazında. hesL son okunan hesap listesi (okunamadıysa null: satır yok, düğme açık), hesAd kullanılabilir otomatik
     platformlar. Hiçbirinin hesabı yoksa genel cümle; bazılarının varsa yalnız seçili hesapsız kanallar adıyla yazılır. */
  var hesapNo=0,hesL=null,hesAd=[],hesM=null;
  function hesapsiz(l){return l.filter(function(p){return !hesapVar(hesL,[p.p])})}
  /* seçili otomatik kanalların hiçbirinin hesabı yok mu (seçili kanal yokken: hiçbir platformun hesabı yok mu) */
  function hesKapali(sl){var o=dogru(sl);return !!hesL&&(o.length?hesapsiz(o).length===o.length:!hesapVar(hesL,hesAd))}
  function hesSoz(){return hesP.hidden||!hesM?'':hesM.textContent.trim()}
  function hesapSatir(){
    var hic=!!hesL&&!hesapVar(hesL,hesAd),ek=hesL&&!hic?hesapsiz(dogru(secili())):[],ad=[];
    ek.forEach(function(p){if(ad.indexOf(PL_AD[p.p])<0)ad.push(PL_AD[p.p])});
    var m=hic?T('Otomatik paylaşım için bağlı hesabın yok. ','You have no connected account for auto-posting. ')
      :ad.length?T(adDiz(ad)+' için bağlı hesabın yok. ','You have no connected account for '+adDiz(ad)+'. '):'';
    if(m){if(!hesM){hesM=hesP.appendChild(d.createTextNode(''));hesP.appendChild(yolBag('not_connected'))}if(hesM.textContent!==m)hesM.textContent=m}
    else if(odakta(hesP)&&ui.ilk)ui.ilk.focus({preventScroll:true});
    hesP.hidden=!m;PL.forEach(function(p){if(!p.elle&&ui.kanal[p.k])dby(ui.kanal[p.k],hesP.id,hic||ek.indexOf(p)>=0)});
  }
  function hesapYaz(pl){
    hesAd=Object.keys(pl);hesapNo++;hesL=null;hesP.hidden=true;hesapYenile=null;if(GENEL||!hesAd.length)return;
    function bak(){var no=++hesapNo;hesapAl().then(function(l){
      if(!k.isConnected||no!==hesapNo)return;
      hesL=l;hesapSatir();girisYaz();gonderDurum();
    })}
    hesapYenile=bak;bak();
  }
  /* v: GET /publish/jobs cevabı ya da null (alınamadı → yalnız hızlı paylaş). Yeniden kurulabilir ("Yeniden dene"). */
  function kanallarKur(v){
    var once={};Object.keys(ui.kanal).forEach(function(x){once[x]=ui.kanal[x].checked&&!ui.kanal[x].disabled});
    [ks,ks2].forEach(function(x){while(x.firstChild)x.removeChild(x.firstChild)});
    ui.kanal={};ui.ilk=null;webmP.hidden=true;
    var acik=v&&Array.isArray(v.platforms)?v.platforms:[],video=v&&Array.isArray(v.media_types)?v.media_types.indexOf(GORSEL?'image':'video')>=0:false;
    var plan=!!(v&&v.plan_required),fmt=null;if(!GORSEL){try{fmt=c.M.videoFormat()}catch(_f){fmt=null}}
    var kullan={};
    dogru(PL).forEach(function(p){
      if(acik.indexOf(p.p)<0)return;
      if(p.p==='instagram'&&!video)return;
      if(c.AIU&&(p.p==='instagram'||p.p==='linkedin'))return; /* F18-15: yalnız hızlı paylaş (aiuP) */
      var i=cip(p,ks);
      /* Pro gerekli: otomatik kanallar görünür ama kapalı (yükseltme bağlantısı çıktıda) */
      if(plan)kapat(i);else kullan[p.p]=true;
    });
    elleL(PL).forEach(function(p){if(p.yedek&&kullan[p.p])return;cip(p,ks2)});
    var varOto=!!ks.firstChild;
    ks.hidden=!varOto;yerSil();hesapYaz(kullan);
    bosP.textContent=GORSEL?(v&&v.ok?T('Bu hesapta otomatik görsel paylaşımı için açık kanal yok; hızlı paylaşı kullanabilirsin.','There is no open channel for automatic image posting on this account; you can use quick share.')
      :T('Otomatik paylaşım şu an kullanılamıyor; hızlı paylaşı kullanabilirsin.','Automatic posting is not available right now; you can use quick share.'))
      :v&&v.ok?T('Bu hesapta otomatik video paylaşımı için açık kanal yok; hızlı paylaşı kullanabilirsin.','There is no open channel for automatic video posting on this account; you can use quick share.')
      :T('Otomatik paylaşım şu an kullanılamıyor; hızlı paylaşı kullanabilirsin.','Automatic posting is not available right now; you can use quick share.');
    /* dalga1c: liste alındı ama açık kanal yok → bağlantıları görebileceği yer (AI Video ve Editör'ün kartı değişmez; liste alınamadıysa sorun
       bağlantıda değil, bağlantı yazılmaz) */
    if(!varOto&&!GENEL&&v&&v.ok){var hb=el('a',null,T('Bağlı hesaplar','Connected accounts'));hb.href=BAGLA;bosP.appendChild(d.createTextNode(T(' Hesaplarını gör: ',' See your accounts: ')));bosP.appendChild(hb);bosP.appendChild(d.createTextNode('.'))}
    bosP.hidden=varOto;
    fmtYok=!GORSEL&&!fmt;
    if(!GORSEL&&(!fmt||fmt.ext==='webm'))igKapat();
    Object.keys(once).forEach(function(x){var i=ui.kanal[x];if(once[x]&&i&&!i.disabled)i.checked=true});
    if(!secili().length){
      var acikP=PL.filter(function(p){return ui.kanal[p.k]&&!ui.kanal[p.k].disabled});
      var tercih=GORSEL?((c.st&&c.st.t&&c.st.t.aspect==='9:16')?'ig_story':(c.st&&c.st.sahneler.length>1?'ig_carousel':'ig_post')):'ig_reels';
      var ilk=ui.kanal[tercih]&&!ui.kanal[tercih].disabled?tercih:(dogru(acikP)[0]||acikP[0]||{}).k;
      if(ilk)ui.kanal[ilk].checked=true;
    }
    ui.ilk=PL.map(function(p){return ui.kanal[p.k]}).filter(function(i){return i&&!i.disabled})[0]||null;
    durumYaz();engIlk=false;
    if(bekleyen){var by=bekleyen;bekleyen=null;yolSec(by)}
  }
  /* GENEL kip (AI Video F8) "Paylaş veya planla" yolları: hemen | plan | hizli. Kanal listesi gelmeden çağrılırsa liste gelince uygulanır.
     Planla otomatik kanal ister; açık kanal yoksa bağlantı (ya da Pro) yolu gösterilir. Köprü kipinde çağrılmaz. */
  var bekleyen=null;
  function yolSec(ad){
    if(!form||form.hidden){bekleyen=ad;return}
    hataYaz('');
    var oto=dogru(PL).filter(function(p){var i=ui.kanal[p.k];return i&&!i.disabled});
    if(ad==='hizli'){var e=PL.filter(function(p){return p.elle&&ui.kanal[p.k]&&!ui.kanal[p.k].disabled})[0];if(e)ui.kanal[e.k].focus();return}
    if(!oto.length){
      /* kv2ux5: neden ve yol zaten çiplerin altındaki kutudaysa ikinci kutu açılmaz, odak oradaki eyleme gider */
      var ye=yer.hidden?null:yer.querySelector('a, button');if(ye){ye.focus();gorun(yer);return}
      var pr=!!(liste&&liste.plan_required);
      bilgiYaz(pr?hataMetni('plan_required'):T('Otomatik paylaşım ve planlama için açık kanal yok; önce hesabını bağla ya da hızlı paylaşı kullan.','There is no open channel for auto-posting and scheduling; connect your account first or use quick share.'),yolBag(pr?'plan_required':'not_connected'));
      cikti.focus();return;
    }
    if(!dogru(secili()).length)ui.kanal[oto[0].k].checked=true;
    (ad==='plan'?zPlan:zHemen).checked=true;durumYaz();
    if(ad==='plan')ti.focus();else (ui.kanal[dogru(secili())[0].k]||zHemen).focus();
  }
  /* kvux9: iş sürerken ikisi de pasif; iş yokken gonderDurum karar verir */
  function pasifYap(x){alanKilit(x);if(x){c.pasif(gb,true);if(pb)c.pasif(pb,true)}else{gonderDurum();bekleneniYaz()}}
  /* dalga2c: iş değerleri başta alır; sürerken alanlar da kilitli (inert), ekran giden paylaşımı gösterir. disabled'a dokunulmaz (secili(), ttKilit
     ve durumYaz onu okur): bitince yalnız burada kilitlenen açılır. İptal ve düğmeler dışarıda; odak kilitlenen alandaysa Yayınla'ya geçer */
  var KLT=null;
  function alanKilit(x){
    if(!x){if(KLT)KLT.forEach(function(e){e.removeAttribute('inert')});KLT=null;return}
    if(KLT)return;
    KLT=[kf,zf,hf,ak,aiK&&aiK.l,aiS,kpk,tf,yf].filter(function(e){return e&&!e.hasAttribute('inert')});
    var ae=d.activeElement;if(ae&&KLT.some(function(e){return e.contains(ae)}))gb.focus({preventScroll:true});
    KLT.forEach(function(e){e.setAttribute('inert','')});
  }
  /* kvux9 (AK-H5): tarayıcı video kaydedemiyorsa (videoFormat yok) gönder ve "Yayın kuyruğunda aç" baştan pasif; kanal seçili değilse
     yalnız gönder pasif. Neden görünür satırda ve düğmelerin aria-describedby'ında. Söz Video'nun kayıt hatasıyla aynı (KE.hataMetni) */
  /* kvux11b (kvux11 inceleme #1'in "daha iyi" seçeneği): Stüdyo kurgusunda seslendirme sürerken (KS.sesSuruyor) "Yayın kuyruğunda aç" de
     İndir gibi pasif; neden iki düğmeyi kapsayan sözle (KS.sesNeden('gonder'): "bitince sesli paylaşabilirsin"). Biçim yoksa tek söz iki
     düğmeye (kayıt zaten olmaz, ses nedeni yazılmaz). Yayınla seslendirmede pasif olmaz (amber birincil; kanal ve biçim nedeni kendi):
     tıklanınca kapı (gonder → KS.sesHazirMi) kayıt başlatmaz, aynı sözü S.durum ile duyurur (hata satırı yazılmaz: bekleme hata değil).
     Seslendirme başlayınca/bitince KS.sesIzle haber verir; kart DOM'dan çıktıysa dinleyici düşer */
  /* dalga3c: hiçbir otomatik kanala hesap bağlı değilken (hesP görünür) yalnız otomatik kanal seçiliyse Yayınla da pasif: istek sunucuda zaten
     reddedilirdi. Neden, çiplerin altındaki "Hesap bağla" satırı; düğme ona aria-describedby ile bağlanır, ikinci cümle yazılmaz. Hızlı paylaş
     kanalı da seçiliyse açık kalır (hesapsız kanal sonuçta "Hesap bağla" ile yazılır). Hesap okunamadıysa satır yok, düğme açık.
     dalga3e: seçili otomatik kanalların hiçbirinin hesabı yoksa da pasif; biri hesaplıysa açık, eksik kanal satırda adıyla durur */
  function sesSurer(){return !GORSEL&&!!pb&&!!c.KS&&typeof c.KS.sesSuruyor==='function'&&c.KS.sesSuruyor()}
  function gonderDurum(){
    if(is)return;
    var sl=secili(),m=fmtYok?fmtSoz()
      :!sl.length?T('Önce en az bir kanal seç.','Choose at least one channel first.'):'';
    var hy=!m&&!elleL(sl).length&&hesKapali(sl);hesKilit=hy;
    var mk=!fmtYok&&sesSurer()?c.KS.sesNeden('gonder'):'';
    if(nedenG.textContent!==m)nedenG.textContent=m;if(nedenK.textContent!==mk)nedenK.textContent=mk;
    var ar=m&&mk?' ':'';if(nedenA.textContent!==ar)nedenA.textContent=ar;
    nedenP.hidden=!!giden||!(m||mk);
    c.pasif(gb,!!m||hy);dby(gb,nedenG.id,!!m);dby(gb,hesP.id,hy);dby(gb,nedenK.id,!!mk);
    if(pb){c.pasif(pb,fmtYok||!!mk);dby(pb,nedenG.id,fmtYok);dby(pb,nedenK.id,!!mk)}
  }
  if(!GORSEL&&pb&&c.KS&&typeof c.KS.sesIzle==='function')c.KS.sesIzle(function(){if(!k.isConnected)return false;gonderDurum()});
  function listeYaz(yeni){
    var odak=odakta(yer)||odakta(cikti);
    /* "Yeniden dene" kutuyla birlikte silinir: odak beklerken bekleme satırında durur, sonra yeni düğmeye ya da ilk kanala geçer */
    function odakAl(){if(!odak||!(odakYok()||odakta(bekleP)))return;var x=yer.querySelector('a, button')||ui.ilk;if(x)x.focus({preventScroll:true})}
    bekleP.hidden=false;if(odak)bekleP.focus({preventScroll:true});form.hidden=true;girisP.hidden=true;kalan=false;giden=null;ey.hidden=false;ciktiYaz(null);
    listeAl(yeni).then(function(y){
      if(!k.isConnected)return;
      bekleP.hidden=true;
      var v=y.data,kod=hataKodu(y);
      if(!v||!v.ok){
        /* kanal listesi yok: otomatik kanallar kapalı, hızlı paylaş açık */
        liste=null;form.hidden=false;kanallarKur(null);
        if(kod==='not_ready')return;
        var hm=T('Kanalların yüklenemedi.','Your channels could not be loaded.');bosP.hidden=true;
        hataKutu({l:[{kod:kod,durum:y.status}],once:hm,liste:true,tur:'uyari',yerde:true,dene:function(){listeYaz(true)}});S.durum(hm+' '+hataSoz(kod,y.status).metin);odakAl();return;
      }
      liste=v;form.hidden=false;kanallarKur(v);
      if(v.plan_required){bosP.hidden=true;bilgiYaz(hataMetni('plan_required'),yolBag('plan_required'),true);S.durum(hataMetni('plan_required'))}
      else if(odak)S.durum(T('Kanalların yüklendi.','Your channels are loaded.'));
      odakAl();
    });
  }
  /* sırayla indir (tarayıcılar art arda indirmeyi engelleyebilir: 400 ms ara); düğme bu sırada pasif */
  function topluIndir(dosyalar,b){
    if(b)c.pasif(b,true);
    var z=Promise.resolve();
    dosyalar.forEach(function(x,i){z=z.then(function(){c.indir(x[0],x[1]);return i<dosyalar.length-1?c.bekle(400):null})});
    return z.then(function(){if(b)c.pasif(b,false)});
  }
  /* "Belge ekle" adı ve yeri LinkedIn Yardım a518909, a528176 ile doğrulandı (30.12) */
  function pdfAdim(l,dosyalar,adim,pdf){
    if(pdf.hata){
      var h=adim('not not-uyari kr-yy-hz-adim',function(bos){return T('PDF hazırlanamadı. Bunun yerine '+dosyalar.length+' görselin indirmesi başladı; ','Couldn’t prepare the PDF. The download of '+dosyalar.length+' images started instead; ')
        +(bos?T('açılan sayfada görselleri yükle. ','upload them on the page that opens. '):T('açılan sayfada görselleri yükle ve açıklamayı yapıştır. ','upload them on the page that opens and paste the caption. '))});
      h.appendChild(el('span','ck-durum__kod',T('Kod: ','Code: ')+'pdf_hata'));return}
    adim('kr-yy-hz-adim',function(bos){return T('PDF indirmesi başladı. LinkedIn’de Belge ekle’yi seç, PDF’i yükle.','PDF download started. On LinkedIn, choose Add a document and upload the PDF.')+(bos?'':T(' Sonra açıklamayı yapıştır.',' Then paste the caption.'))});
    hz.appendChild(el('p','ipucu kr-yy-hz-yer',T('Belge ekle, gönderi penceresinde “Daha fazla” (+) altında; telefonda adı “Belge”. LinkedIn bir de başlık ister.','Add a document is under “More” (+) in the post window; on a phone it’s called “Document”. LinkedIn also asks for a title.')));
    if(pdf.gor)hz.appendChild(el('p','kr-yy-hz-adim',T(gorAd(l)+' için '+dosyalar.length+' görselin indirmesi de başladı. Açılan sayfada görselleri yükle.','The download of '+dosyalar.length+' images for '+gorAd(l)+' started too. Upload them on the page that opens.')));
  }
  /* hızlı paylaş kutusu (kv2ux4): kanal başına "Kopyala ve LinkedIn’i aç" (yeni sekme) en üstte; "yeniden indir" ve "Yalnız kopyala" altında metin düğmesi.
     dosyalar: [[blob, ad], …] (video tek, görsel slayt başına). pdf (gk2ux8, LinkedIn + 2+ slayt): {d:[blob, ad], gor:görseller de indi} ya da
     PDF hazırlanamadıysa {hata:true} (o zaman görseller iner).
     Kopyalanan, alandaki son metindir (GENEL kipte gönderilen metin: etiket eki dahil). Kutu açıkken açıklama boşalır ya da dolarsa hzTazele yalnız
     kopyalamayla ilgili sözleri ve düğmeleri yeniler; bağlantılar ve indirme düğmeleri yerinde kalır, odak oynamaz, yeniden duyurulmaz */
  function hizliYaz(l,dosyalar,metin,pdf){
    while(hz.firstChild)hz.removeChild(hz.firstChild);
    /* dalga3c: Video ve Görsel'de çip grubunun başlığı da "Hızlı paylaş"; kutununki yalnız adı olarak kalır (aria-labelledby), ikinci kez yazılmaz */
    var hh=el('h4',GENEL?'kr-yy-hz-baslik':'sr',T('Hızlı paylaş','Quick share'));hh.id=on+'hz-h';hz.appendChild(hh);
    var metinAl=function(){return GENEL?metin:ta.value},bos=!metinAl().trim(),yz=[];
    var cok=dosyalar.length>1,ad=dosyalar[0][1];
    /* metni açıklamanın dolu ya da boş oluşuna bağlı satır */
    var adim=function(cls,f){var p=el('p',cls),t=d.createTextNode(f(bos));p.appendChild(t);hz.appendChild(p);yz.push(function(){t.textContent=f(bos)});return p};
    if(pdf)pdfAdim(l,dosyalar,adim,pdf);
    else adim('kr-yy-hz-adim',function(bos){return (GORSEL?(cok?T(dosyalar.length+' görselin indirmesi başladı ('+ad+' …). ','The download of '+dosyalar.length+' images started ('+ad+' …). '):T('Görselin indirmesi başladı ('+ad+'). ','The image download started ('+ad+'). '))
      :T('Video indirmesi başladı ('+ad+'). ','The video download started ('+ad+'). '))+
      (GORSEL?(cok?(bos?T('Açılan sayfada görselleri yükle.','On the page that opens, upload the images.'):T('Açılan sayfada görselleri yükle ve açıklamayı yapıştır.','On the page that opens, upload the images and paste the caption.'))
        :(bos?T('Açılan sayfada görseli yükle.','On the page that opens, upload the image.'):T('Açılan sayfada görseli yükle ve açıklamayı yapıştır.','On the page that opens, upload the image and paste the caption.')))
      :(bos?T('Açılan sayfada videoyu yükle.','On the page that opens, upload the video.')
        :T('Açılan sayfada videoyu yükle ve açıklamayı yapıştır.','On the page that opens, upload the video and paste the caption.')))});
    /* kopyalama sonucu: başarı yalnız okunur (düğme "Kopyalandı" der), ret görünür yazılır */
    var dn=el('p','sr kr-yy-hz-ses'),dt=0;dn.setAttribute('role','status');
    function soyle(m,hata){clearTimeout(dt);dn.className=hata?'not not-uyari kr-yy-hz-ses':'sr kr-yy-hz-ses';dn.textContent='';dt=setTimeout(function(){dn.textContent=m},30)}
    function kopya(b){
      S.kopyala(metinAl(),function(){var sp=b&&b.querySelector('span');if(sp){sp.textContent=T('Kopyalandı','Copied');setTimeout(function(){sp.textContent=T('Yalnız kopyala','Copy only')},2500)}soyle(T('Açıklama kopyalandı.','Caption copied.'))},
        function(){soyle(T('Kopyalanamadı; açıklamayı kutudan seçip kopyala.','Could not copy; select the caption in the box and copy it.'),true)});
    }
    var ul=el('ul','kr-yy-hz-bag');
    l.forEach(function(p,i){
      var li=el('li'),a=disBag(p.url,''),at=d.createTextNode(''),ai=kopyaIkon();a.className='btn '+(i?'btn-cizgi':'btn-ink')+' kr-yy-ac';a.appendChild(at);
      a.appendChild(el('span','sr',T(' (yeni sekmede açılır)',' (opens in a new tab)')));
      var ay=function(){at.textContent=bos?p.ac:T('Kopyala ve '+p.ac,'Copy and o'+p.ac.slice(1));if(!bos)a.insertBefore(ai,at);else if(ai.parentNode)a.removeChild(ai)};ay();yz.push(ay);
      a.addEventListener('click',function(){if(!bos)kopya(null)});
      li.appendChild(a);ul.appendChild(li);
    });
    hz.appendChild(ul);
    var sira=el('div','kr-yy-hz-sira');
    if(pdf&&pdf.d){var pb=c.dugme('btn-metin kr-yy-pdf','indir',T('PDF’i yeniden indir','Download the PDF again'));
      pb.addEventListener('click',function(){if(!c.pasifMi(pb))topluIndir([pdf.d],pb)});sira.appendChild(pb)}
    var ib=c.dugme('btn-metin kr-yy-indir','indir',pdf&&pdf.d&&!pdf.gor?T('Görselleri indir','Download the images'):GORSEL?(cok?T('Görselleri yeniden indir','Download the images again'):T('Görseli yeniden indir','Download the image again')):T('Videoyu yeniden indir','Download the video again'));
    ib.addEventListener('click',function(){if(!c.pasifMi(ib))topluIndir(dosyalar,ib)});sira.appendChild(ib);
    var kb=el('button','btn btn-metin kr-yy-kopya');kb.type='button';kb.appendChild(kopyaIkon());kb.appendChild(el('span',null,T('Yalnız kopyala','Copy only')));kb.addEventListener('click',function(){kopya(kb)});
    if(!bos)sira.appendChild(kb);
    hz.appendChild(sira);hz.appendChild(dn);hz.hidden=false;
    hzTazele=function(){
      var y=!metinAl().trim();if(y===bos)return;bos=y;
      yz.forEach(function(f){f()});if(!bos)sira.appendChild(kb);else if(kb.parentNode)sira.removeChild(kb);
      clearTimeout(dt);dn.className='sr kr-yy-hz-ses';dn.textContent='';
    };
  }

  function isAc(p,govde){
    return api('POST','/publish/jobs',govde).then(function(y){
      if(!(y.data&&y.data.ok)&&hataKodu(y)==='rid'){govde.rid=rastgeleRid();return api('POST','/publish/jobs',govde)}
      return y;
    });
  }
  /* kv2ux2 (Y1): cevabı yolda kaybolan ya da yarıda kalan iş, yeniden denemede aynı rid ile sorulur; sunucu var olan işi döndürür (dup), ikinci
     iş açılmaz. Anahtar gövdenin kendisi: metin, dosya ya da kanal seçeneği değişince yeni iş. Bu arada başka ekranda düzenlenen (özet farklı)
     ya da kapanan işe yapışılmaz: yeni rid ile yeni iş açılır */
  function isBul(p,govde){
    var an=p.k+'|'+JSON.stringify([govde.body,govde.media_type,govde.media_url||null,govde.platform_opts,govde.kaynak||null]),e=ridler[an];
    if(e)govde.rid=e.rid;else e=ridler[an]={rid:govde.rid,ozet:null};
    return isAc(p,govde).then(function(y){
      var j=y.data&&y.data.ok&&y.data.job;e.rid=govde.rid;
      if(j&&y.data.dup&&!/^(planlandi|yayinlaniyor|yayinlandi)$/.test(j.state)&&(!/^(taslak|onay_bekliyor)$/.test(j.state)||(e.ozet&&j.ozet!==e.ozet))){
        e.rid=govde.rid=rastgeleRid();e.ozet=null;
        return isAc(p,govde).then(function(y2){e.rid=govde.rid;if(y2.data&&y2.data.job)e.ozet=y2.data.job.ozet||null;return {y:y2,an:an}});
      }
      if(j&&!e.ozet)e.ozet=j.ozet||null;
      return {y:y,an:an};
    });
  }
  /* hata4: onay, kartın açtığı işin sürümünü (özet + saat) söyler; iş arada başka ekranda değiştiyse sunucu 409 changed döner ve
     görülmeyen metin onaylanmaz. ozet yoksa (eski sunucu) gövde eskisi gibi */
  function onayGovde(job,runAt){return job.ozet?{run_at:runAt,gorulen:{ozet:job.ozet,run_at:job.run_at||null}}:{run_at:runAt}}
  /* bir kanal: aç → (yükleme yolunda) onaya gönder → onayla. {p, ok, kod, durum, asama} döner */
  function kanalIs(p,o){
    var govde={rid:rastgeleRid(),platform:p.p,body:p.f==='story'?'':o.metin,media_type:GORSEL?'image':'video',platform_opts:p.p==='tiktok'?o.tt:p.p==='youtube'?o.yt:{format:p.f}};
    /* karusel: öğeler yüklendiyse items (2–10), media_url ilk öğe; taslak yolunda (öğe yok) medyasız düz gönderi —
       sunucu öğesiz karuseli ig_items ile reddeder; görsellerin indirmesi zaten başladı, kullanıcı onayda ekler */
    var tek=false; /* gkux8: karusel tek gönderiye düştü (sonuç satırı söyler) */
    if(p.f==='carousel'){if(o.urls&&o.urls.length>1){govde.platform_opts={format:'carousel',items:o.urls.slice(0,KARUSEL_EN)};govde.media_url=o.urls[0]}else{govde.platform_opts={format:'post'};tek=true}}
    else if(o.url)govde.media_url=o.url;if(o.runAt)govde.run_at=o.runAt;
    if(c.KAYNAK)govde.kaynak=c.KAYNAK;
    function sonuc(y,asama){var kod=hataKodu(y);if(asama==='ac'&&kod==='not_found')kod='not_connected';
      if(kod==='run_at'&&y.data&&y.data.max_days)kod='run_at_media';
      return {p:p,ok:false,kod:kod,durum:y.status,asama:asama}}
    return isBul(p,govde).then(function(b){
      var y=b.y;
      if(!(y.data&&y.data.ok&&y.data.job))return sonuc(y,'ac');
      var id=y.data.job.id,durum=y.data.dup?y.data.job.state:'taslak';
      function tamam(x){delete ridler[b.an];return x}
      if(/^(planlandi|yayinlaniyor|yayinlandi)$/.test(durum))return tamam({p:p,ok:true,ms:Date.parse(y.data.job.run_at)||0,sirada:durum==='planlandi'});
      if(o.taslak)return tamam({p:p,ok:true,tek:tek});
      return (durum==='onay_bekliyor'?Promise.resolve(y):api('POST','/publish/jobs/'+id+'/submit',{})).then(function(y2){
        if(!(y2.data&&y2.data.ok))return sonuc(y2,'gonder');
        return api('POST','/publish/jobs/'+id+'/approve',onayGovde(y.data.job,o.runAt)).then(function(y3){
          if(!(y3.data&&y3.data.ok))return sonuc(y3,'onay');
          return tamam({p:p,ok:true});
        });
      });
    });
  }
  /* kv2ux2: ek = {dosyalar, elle: bu denemede indirilen hızlı paylaş kanalları} */
  function sonucYaz(sonuclar,o,ek){
    var iyi=sonuclar.filter(function(x){return x.ok}),kotu=sonuclar.filter(function(x){return !x.ok}),parca=[],eski=null,ozet='';
    var adlar=function(l){return l.map(function(x){return x.p.ad}).join(', ')};
    /* gkux8: karusel öğesiz gitti (taslak yolunda görsel yüklenmez) → kuyrukta tek gönderi var; söz eylemle aynı olsun.
       Not satırın başında: sürpriz olan bilgi uzun yedek metninde gömülmesin, "(Instagram Karusel)" adının ardına düşmesin. ykux6: planlı satırda saat "(İstanbul)" ekini taşır; ad parantezsiz, " · " ile ayrılır (iki parantez yan yana okunmaz).
       Yükleme yolunda karusel en az 2 öğeyle gider (ig_items denetimi + tüm slaytlar yüklenir), not gerekmez. */
    var tekNot=o.taslak&&iyi.some(function(x){return x.tek})?T('Karusel yerine tek gönderi taslağı açıldı.','A single-post draft was opened instead of a carousel.')+' ':'';
    var tam=!kotu.length;
    if(o.taslak){
      if(iyi.length)ozet=tekNot+yedekSoz()+' ('+adlar(iyi)+') ';
      else ozet=gorselTek()?T('Görselin indirmesi başladı; taslak eklenemedi.','The image download started; the draft could not be added.'):GORSEL?T('Görsellerin indirmesi başladı; taslak eklenemedi.','The image download started; the draft could not be added.'):T('Video indirmesi başladı; taslak eklenemedi.','The video download started; the draft could not be added.');
    }else if(iyi.length){
      /* cevabı önceki denemede kaybolan iş o denemenin saatiyle planlı: saat başına bir grup */
      var gr=[];
      /* kv2ux4: "Hemen" ile giden gönderi planlanmış değil, sıradadır; saat yerine süre yazılır. Yayını başlamış ya da ileri saatli eski iş saatiyle kalır */
      iyi.forEach(function(x){var m=x.ms||o.ms,h=!o.planli&&x.sirada!==false&&(m<=o.ms||istYaz(m)===istYaz(o.ms)),g=gr.filter(function(z){return h?z.h:!z.h&&istYaz(z.ms)===istYaz(m)})[0];if(!g)gr.push(g={ms:m,h:h,l:[]});g.l.push(x)});
      ozet=gr.filter(function(g){return g.h}).map(function(g){return T('Sırada: yaklaşık 2 dakika içinde paylaşılır','Queued: will be shared in about 2 minutes')+' · '+adlar(g.l)})
        .concat(gr.some(function(g){return !g.h})?[T('Planlandı: ','Scheduled: ')+gr.filter(function(g){return !g.h}).map(function(g){return istYaz(g.ms)+' · '+adlar(g.l)}).join('; ')]:[]).join('; ');
      /* önceki denemede planlanmış iş saatini korur; istenen saat başkaysa söylenir ("Hemen" ile yeniden denemedeki dakika farkı sayılmaz) */
      if(iyi.some(function(x){return x.sirada&&x.ms&&istYaz(x.ms)!==istYaz(o.ms)&&(o.planli||x.ms>o.ms)}))eski=el('p','kr-yy-eski',T('Bu gönderi önceki denemede zaten kuyruğa girmiş; yeni saat uygulanmadı. Saatini kuyruktan değiştirebilirsin.','This post was already queued by the previous attempt, so the new time wasn’t applied. You can change its time in the queue.'))}
    /* sonucu yalnız kartın canlı bölgesi (role=status) okur: S.durum ve odak aynı cümleyi ikinci kez okuturdu */
    if(tam){parca.push(ozet);if(eski)parca.push(eski);bittiYaz(parca,iyi.map(function(x){return x.p}).concat(ek.elle),ek.pj)}
    else{
      ayikla(iyi.map(function(x){return x.p}).concat(ek.elle));
      hataGoster({once:ozet.trim(),eski:eski,kuyruk:iyi.length>0,tur:iyi.length?'uyari':'hata',dosyalar:ek.dosyalar,hazir:true,pj:ek.pj,dene:gb,l:kotu.map(function(x){
        /* gonder'de kalan iş taslak, onay'da kalan iş onay bekliyor durumunda */
        return {ad:x.p.ad,kod:x.kod,durum:x.durum,asama:x.asama,ek:x.kod==='changed'||x.kod==='not_found'?'':x.asama==='onay'?T(' Onay bekliyor olarak kuyrukta kaldı.',' It stayed in the queue awaiting approval.'):x.asama==='gonder'?T(' Taslak kuyrukta kaldı.',' The draft stayed in the queue.'):''};
      })});
    }
    if(iyi.length&&typeof c.onSonuc==='function'){try{c.onSonuc({taslak:!!o.taslak,kanallar:iyi.map(function(x){return x.p.k})})}catch(_o){}}
  }

  /* kvux11b: gönderimin ses kapısındaki ikincil düğme, Yayınla düğmesinin o anki adına uyar (etiketYaz ile aynı sıra); inceleme: metnin
     fiili de yola uyar (taslak paylaşılmaz kuyruğa eklenir, hızlı paylaş iner, plan planlanır; Yayınla'da KS varsayılanı "paylaşılır") */
  function sessizEtiket(s){
    return yalnizElle(s)?{iptal:T('Sessiz indir','Download anyway'),fiil:['sessiz iner','will download without sound']}
      :taslakMi()?{iptal:T('Sessiz ekle','Add anyway'),fiil:['kuyruğa sessiz eklenir','will be added to the queue without sound']}
      :zPlan.checked?{iptal:T('Sessiz planla','Schedule anyway'),fiil:['sessiz planlanır','will be scheduled without sound']}
      :T('Sessiz yayınla','Publish anyway');
  }
  function hzSil(){hzTazele=null;while(hz.firstChild)hz.removeChild(hz.firstChild);hz.hidden=true}
  /* sıra ile: aynı hesaba eşzamanlı istek yerine öngörülebilir sonuç */
  function sirayla(s,o){
    var l=[],z=Promise.resolve(),n=s.length;S.durum(T('Planlanıyor…','Scheduling…'));
    s.forEach(function(p,i){z=z.then(function(){ilAdim(gb,T('Planlanıyor…','Scheduling…')+(n>1?' ('+(i+1)+'/'+n+')':''));return kanalIs(p,o).then(function(x){l.push(x)})})});
    return z.then(function(){return l});
  }
  function gonder(gecti){
    var st0=c.st,R0=c.R,M=c.M,KE=c.KE;
    if(is||!st0||!R0||!M)return;
    hataYaz('');
    if(st0.mesgul){hataYaz(c.MESGUL_NEDEN);return}
    var s=secili(),dg=dogru(s),taslak=taslakMi();
    if(!s.length){hataYaz(T('En az bir kanal seç.','Choose at least one channel.'),ui.ilk);return}
    if(dg.length&&!liste)return;
    var metin=ta.value;
    /* otomatik Reels/TikTok için açıklama gerekli; hızlı paylaşta boş olabilir */
    if(dg.some(function(p){return p.f!=='story'})&&!metin.trim()){hataYaz(GORSEL?T('Açıklama boş olamaz (Instagram Gönderi ve Karusel için gerekli).','The caption cannot be empty (required for Instagram Post and Carousel).'):T('Açıklama boş olamaz (Reels, TikTok ve YouTube için gerekli).','The caption cannot be empty (required for Reels, TikTok and YouTube).'),ta);return}
    if(aiK&&aiK.k.checked)metin=aiEkle(metin,EN);
    var asan=s.filter(function(p){return p.f!=='story'&&uzunluk(metin)>(p.lim||UZ)}).sort(function(a,b){return a.lim-b.lim})[0];
    if(asan){var aiDahil=aiK&&aiK.k.checked?T(' (“AI ile üretildi” etiketi dahil)',' (including the “Made with AI” label)'):'';
      hataYaz(T('Açıklama '+asan.ad+' için en çok '+asan.lim+' karakter olabilir'+aiDahil+'.','The caption can be at most '+asan.lim+' characters for '+asan.ad+aiDahil+'.'),ta);return}
    var ms=Date.now()+GECIKME,planli=zPlan.checked&&dg.length>0;
    if(planli&&GENEL){var pd=planDenetle(ti.value,{uzak:uzak()});if(!pd.ok){hataYaz(planHata(pd.kod,taslak),ti);return}ms=pd.ms}
    else if(planli){var po=istOku(ti.value);ms=po.ms;
      /* ykux6: İstanbul saatiyle okunur (saat geçişinde olmayan saat GENEL'deki metinle). En erken 5 dk (ipucu); dakika yuvarlaması için 1 dk pay */
      if(po.kod==='yok'){hataYaz(planHata('yok',taslak),ti);return}
      if(!(ms>=Date.now()+ERKEN-60000&&ms<=Date.now()+uzak()-60000)){hataYaz(hataMetni(taslak?'run_at':'run_at_media'),ti);return}}
    if(GORSEL){gonderGorsel(st0,R0,M,KE,s,dg,metin,taslak,planli,ms);return}
    var tt=dg.some(function(p){return p.p==='tiktok'});
    if(tt){
      if(ttMarka.k.checked&&!ttKendi.k.checked&&!ttUcretli.k.checked){hataYaz(T('İçerik açıklamasında seçeneklerden en az birini işaretle.','In content disclosure, tick at least one of the options.'),ttKendi.k);return}
      if(ttMarka.k.checked&&ttUcretli.k.checked&&gs.value==='SELF_ONLY'){hataYaz(hataMetni('tt_branded_private'),gs);return}
      if(!taslak){
        if(!gs.value){hataYaz(T('TikTok için "Bu videoyu kimler görebilir?" seçimini yap.','For TikTok, choose "Who can view this video?".'),gs);return}
        if(ttMax>0&&(Number(st0.toplam)||0)>ttMax){hataYaz(T('Video '+Math.round(st0.toplam)+' saniye; bu TikTok hesabı en çok '+ttMax+' saniyelik video paylaşabilir. Daha kısa bir video seç.','The video is '+Math.round(st0.toplam)+' seconds; this TikTok account can post videos up to '+ttMax+' seconds. Choose a shorter video.'),gs);return}
      }
    }
    var yt=dg.some(function(p){return p.p==='youtube'});
    if(yt){
      var ytb=yb.value.trim();
      if(/[<>]/.test(ytb)){hataYaz(hataMetni('yt_title'),yb);return}
      /* açıklama: 5000 bayt (Türkçe harf 2, emoji 4 bayt) ve < > yok */
      if(bayt(metin)>5000){hataYaz(T('Açıklama YouTube için en çok 5000 bayt olabilir (Türkçe harfler ve emojiler daha fazla yer tutar).','The description can be at most 5000 bytes for YouTube (accented letters and emoji take more space).'),ta);return}
      if(/[<>]/.test(metin)){hataYaz(hataMetni('yt_description'),ta);return}
      if(uzunluk(ytb)>YT_BASLIK_MAX){hataYaz(T('YouTube başlığı en çok '+YT_BASLIK_MAX+' karakter olabilir.','The YouTube title can be at most '+YT_BASLIK_MAX+' characters.'),yb);return}
      if(!taslak){
        if(!ytb){hataYaz(T('YouTube için video başlığı yaz.','Enter a video title for YouTube.'),yb);return}
        if(!ycEvet.checked&&!ycHayir.checked){hataYaz(T('YouTube için videonun çocuklara özel olup olmadığını seç.','For YouTube, choose whether the video is made for kids.'),ycEvet);return}
      }
    }
    /* kvux11b (öncelikli): video kaydından önce ses kapısı — planla ve İndir ile aynı soru (KS.sesHazirMi, kip 'gonder'): seslendirme
       sürerken neden kartta (bitince silinir), sesi hazır olmayan sahne varsa "Ses kartına git" / "Sessiz yayınla" (düğme adına göre).
       Tüm denetimlerden sonra: "Sessiz yayınla"dan sonra başka bir hata çıkmaz. AI Video / Editör köprüsünde KS yok: kapı yok */
    /* kv2ux2: video değişmediyse kayıt yapılmaz, hazır dosya gider: ses sorusu da yinelenmez (seslendirme sürüyorsa kapı yine söyler) */
    var hz0=hazirMi(st0);if(hz0&&!sesSurer())gecti=true;
    if(gecti!==true&&c.KS&&typeof c.KS.sesHazirMi==='function'&&!c.KS.sesHazirMi(function(){gonder(true)},gb,sesBekle,'gonder',sessizEtiket(s)))return;
    var sesli=st0.sahneler.some(function(x){return !!c.sesTampon(x)});
    var fmt=null;try{fmt=M.videoFormat({audio:sesli})}catch(_f){fmt=null}
    if(!fmt){hataYaz(KE.hataMetni({message:'video_unsupported'}));return}
    var kaydet=!GENEL&&!hz0;
    if(sesli&&kaydet)c.sesCtx();
    var ac=new AbortController();st0.iptal=ac;if(st0.oynat)st0.oynat.pause();
    arada=false;bekPj=null;is=true;pasifYap(true);gb.setAttribute('aria-busy','true');ciktiYaz(null);
    if(!kalan)hzSil();
    /* kv2ux2: üstteki kayıt bloğu açılmaz (KE.mesgul ekranı ona kaydırırdı); ilerleme kartın içinde */
    var ilerle=null,pj=c.proje(),snr='';
    if(kaydet)ilerle=kayitAdim(gb,ac,!taslak&&dg.length?(snr=sinirSoz(st0,M,sesli)):'');else ilAdim(gb,taslak||!dg.length?T('Hazırlanıyor…','Preparing…'):T('Yükleniyor…','Uploading…'));
    KE.mesgul(true);
    if(kaydet)S.durum(T('Video kaydı başladı. Yaklaşık '+c.sureSoz(st0.toplam)+' sürer.','Video recording started. It takes about '+c.sureSoz(st0.toplam)+'.')+(snr?' '+snr:''));
    var o={metin:metin,tt:tt?ttAyar():null,yt:yt?ytAyar():null,taslak:taslak,ms:ms,runAt:istIso(ms),planli:planli,url:null};
    if(taslak&&!planli)o.runAt=null;
    var uretildi=hz0?Promise.resolve({blob:hz0.blob,ext:hz0.ext}):M.exportVideo(pj,{signal:ac.signal,onProgress:ilerle});
    function bitir(){
      if(c.st===st0){if(st0.iptal===ac)st0.iptal=null;KE.mesgul(false)}
      ilKapat();is=false;gb.removeAttribute('aria-busy');pasifYap(false);sonBak();odakGeri(gb);
    }
    uretildi.then(function(r){
      if(c.st!==st0||!k.isConnected)return null;
      /* kvux6 inceleme #2: kayıt bitti, yükleme ve kanal istekleri sürer: Video'nun kayıt kilidi ve çıkış işareti kalkar (KE.kayitBitti) */
      if(c.st===st0){if(st0.iptal===ac)st0.iptal=null;if(typeof KE.kayitBitti==='function')KE.kayitBitti()}
      var blob=r.blob,ext=r.ext==='webm'?'webm':'mp4';
      if(ext==='webm'&&s.some(function(p){return p.p==='instagram'})){igKapat();s=s.filter(function(p){return p.p!=='instagram'})}
      if(!s.length){var wm=webmSoz();ciktiYaz([wm],'uyari');return null}
      if(!blob||!blob.size){hataKutu({l:[{kod:'empty'}],dene:gb});return null}
      if(!hz0)hazir=hz0={st:st0,pj:pj,blob:blob,ext:r.ext,urls:null,urlT:0};
      var ad='smc-'+c.slug()+'.'+ext,dg2=dogru(s),eh=elleL(s),indi=false;
      /* video tek kez iner (hızlı paylaş, taslak ve yedek yol ortak) */
      function indirBir(){if(!indi){indi=true;c.indir(blob,ad)}}
      function yaz(l){sonucYaz(l,o,{dosyalar:[[blob,ad]],elle:eh,pj:pj})}
      function taslakYol(){indirBir();ilAdim(gb,T('Kuyruğa ekleniyor…','Adding to the queue…'));return Promise.all(s.map(function(p){return kanalIs(p,o)})).then(yaz)}
      function planYol(){return sirayla(s,o).then(yaz)}
      if(eh.length){indirBir();hizliYaz(eh,[[blob,ad]],metin)}
      if(!dg2.length){
        var hm=!metin.trim()?T('Video indirmesi başladı. Paylaşım sayfasını açıp yükle.','The video download started. Open the share page and upload it.'):T('Video indirmesi başladı. Açıklamayı kopyalayıp paylaşım sayfasında yükle.','The video download started. Copy the caption and upload it on the share page.');
        S.durum(hm);
        /* odak yalnız düğmede ya da boştaysa kutuya geçer; kullanıcı başka alanda yazıyorsa çalınmaz */
        if(bosta(gb))hz.focus({preventScroll:false});return null;
      }
      s=dg2;
      if(o.taslak)return taslakYol();
      /* sınırı aşan dosya atılmaz: kutudan indirilir */
      if(blob.size>MAX){ayikla(eh);hataGoster({l:[{kod:'size'}],dosyalar:[[blob,ad]],pj:pj,dene:gb});return null}
      var eskiUrl=tazeUrl(hz0);if(eskiUrl.length){o.url=eskiUrl[0];return planYol()}
      ilAdim(gb,T('Yükleniyor…','Uploading…'));S.durum(T('Video yükleniyor…','Uploading the video…'));
      return medyaYukle(blob,'video/'+ext).then(function(y){
        var kod=hataKodu(y);
        if(y.status===503||kod==='not_ready'){
          /* medya deposu kapalı: yedek yol (indir + medyasız taslak) */
          liste.media_upload=false;etiketYaz();sinirYaz();girisYaz();o.taslak=true;if(!planli)o.runAt=null;
          return taslakYol();
        }
        if(!(y.data&&y.data.ok&&typeof y.data.url==='string')){
          ayikla(eh);hataGoster({l:[{kod:kod,durum:y.status}],dosyalar:[[blob,ad]],hazir:true,pj:pj,dene:gb});return null;
        }
        o.url=y.data.url;hz0.urls=[o.url];hz0.urlT=Date.now();
        return planYol();
      });
    }).then(bitir,function(_x){
      if(_x&&_x.name==='AbortError')ciktiYaz([T('Kayıt iptal edildi.','Recording cancelled.')]);else aktarHata(_x,KE.hataMetni(_x),gb);bitir();
    });
  }

  /* Yayın kuyruğunda aç: video → tur 'video'; tek slayt → 'gorsel'; çok slayt → 'karusel' (kareler[], PNG). Taslak numarası
     (sayısal) varsa kuyruğa &taslak= ile geçer. Saklanamazsa (gizli pencere, dolu disk) dosyalar indirilir.
     kvux9: video kaydı sırasında sekme gizlendiyse (KE.gizliIzle, kvux4'ün tek yardımcısı) yönlendirme yapılmaz: kartta uyarı +
     "Yeniden kaydet" / "Bu hâliyle aç" (kayıt saklanmadan bekler; Bu hâliyle aç aynı kaydı kuyruğa götürür) */
  /* kvux11 (DG-C1): video kaydından önce ses kapısı (Stüdyo kurgusunun KS.sesHazirMi'si, İndir ile aynı soru; AI Video / Editör köprüsünde yok).
     "Sessiz aç" planla(true) ile sürer; seslendirme sürüyorsa neden kartta, seslendirme bitince (metin hâlâ oysa) silinir (kvux11 inceleme #1) */
  function sesEngel(m){hataYaz(m);return function(){if(hata.textContent===m)hataYaz('')}}
  /* kvux11b inceleme #2: Yayınla seslendirme yüzünden durunca neden zaten ortak satırda (gonderDurum, iki düğmeye bağlı): kırmızı role=alert
     satırı yazılmaz, söz yalnız S.durum ile duyurulur; satır seslendirme bitince kendiliğinden kalkar. Satır yoksa (kuyruk düğmesi yok) eski yol */
  function sesBekle(m){gonderDurum();if(!nedenP.hidden&&nedenK.textContent===m){S.durum(m);return null}return sesEngel(m)}
  function planla(gecti){
    var st0=c.st,R0=c.R,M=c.M,KE=c.KE;
    if(is||!pb||!st0||!R0||!M)return;
    hataYaz('');
    if(st0.mesgul){hataYaz(c.MESGUL_NEDEN);return}
    var a=(M.aspects&&st0.t&&M.aspects[st0.t.aspect])||[0,0],ad='smc-'+c.slug(),ac=null,sesli=false,uret,gz=null,pj=null;
    if(!GORSEL&&gecti!==true&&c.KS&&typeof c.KS.sesHazirMi==='function'&&!c.KS.sesHazirMi(function(){planla(true)},pb,sesEngel,'kuyruk'))return;
    if(!GORSEL){
      sesli=st0.sahneler.some(function(x){return !!c.sesTampon(x)});
      var fmt=null;try{fmt=M.videoFormat({audio:sesli})}catch(_f){fmt=null}
      if(!fmt){hataYaz(KE.hataMetni({message:'video_unsupported'}));return}
      if(sesli)c.sesCtx();
      ac=new AbortController();st0.iptal=ac;if(st0.oynat)st0.oynat.pause();
    }else if(typeof M.exportAllPng!=='function'){hataKutu({l:[{metin:hazirSoz(),kod:'motor_yok'}],dene:pb});gorun(cikti);return}
    var tid=S.medya&&S.medya.taslakId;tid=tid!=null&&/^[1-9]\d{0,14}$/.test(String(tid))?String(tid):'';
    is=true;pasifYap(true);pb.setAttribute('aria-busy','true');ciktiYaz(null);
    var ilerle=GORSEL?null:kayitAdim(pb,ac,'');
    if(GORSEL)ilAdim(pb,T('Hazırlanıyor…','Preparing…'));
    KE.mesgul(true);
    if(!GORSEL){
      S.durum(T('Video kaydı başladı. Yaklaşık '+c.sureSoz(st0.toplam)+' sürer.','Video recording started. It takes about '+c.sureSoz(st0.toplam)+'.'));
      if(typeof KE.gizliIzle==='function')gz=KE.gizliIzle();
      pj=c.proje();
      uret=M.exportVideo(c.proje(),{signal:ac.signal,onProgress:ilerle}).then(function(r){
        var ext=r.ext==='webm'?'webm':'mp4';
        if(!r.blob||!r.blob.size)return null;
        return {tur:'video',ad:ad+'.'+ext,mime:r.blob.type||('video/'+ext),boyut:r.blob.size,dosya:r.blob,en:a[0],boy:a[1],sure:st0.toplam,sayfa:0,sessiz:sesli&&r.audio===false};
      });
    }else{
      var n=st0.sahneler.length;
      S.durum(n===1?T('Görsel hazırlanıyor…','Preparing the image…'):T(n+' slayt hazırlanıyor…','Preparing '+n+' slides…'));
      uret=M.exportAllPng(c.proje()).then(function(bl){
        if(!bl||!bl.length||bl.some(function(x){return !x||!x.size}))return null;
        if(bl.length===1)return {tur:'gorsel',ad:ad+'.png',mime:'image/png',boyut:bl[0].size,dosya:bl[0],en:a[0],boy:a[1],sure:0,sayfa:1};
        var top=0;bl.forEach(function(x){top+=x.size});
        return {tur:'karusel',ad:ad,mime:'image/png',boyut:top,kareler:bl,en:a[0],boy:a[1],sure:0,sayfa:bl.length};
      });
    }
    function bitir(){
      if(c.st===st0){if(ac&&st0.iptal===ac)st0.iptal=null;KE.mesgul(false)}
      ilKapat();is=false;pb.removeAttribute('aria-busy');pasifYap(false);odakGeri(pb);
    }
    uret.then(function(kay){
      var gizli=gz?gz.bitir():false;gz=null;
      if(c.st!==st0||!k.isConnected)return null;
      /* kvux6 inceleme #1: kayıt bitti; kilit ve çıkış işareti kalkar: kuyruğa yönlendirmede tarayıcı "Siteden ayrılsın mı?" demez */
      if(!GORSEL){if(st0.iptal===ac)st0.iptal=null;if(typeof KE.kayitBitti==='function')KE.kayitBitti()}
      if(!kay){hataKutu({l:[{kod:'empty'}],dene:pb});return null}
      if(gizli){ilKapat();gizliUyar(kay,tid,st0,pj);return null}
      ilAdim(pb,T('Kuyruk açılıyor…','Opening the queue…'));
      return kuyrugaGit(kay,tid);
    }).then(bitir,function(_x){
      if(gz){gz.bitir();gz=null}
      var iptal=_x&&_x.name==='AbortError';
      var m=iptal?T('Kayıt iptal edildi.','Recording cancelled.'):GORSEL?hazirSoz():KE.hataMetni(_x);
      if(iptal)ciktiYaz([m]);else aktarHata(_x,m,pb);bitir();
    });
  }
  /* kvux9: kayıt sırasında sekmeden çıkıldı (gerçek zamanlı kayıt kare atlamış olabilir): Video'nun İndir uyarısıyla aynı söz.
     İnceleme #4: "Bu hâliyle aç" kayıttan sonra kurgu değiştiyse (proje farklı) eski kaydı götürmez, yeniden kaydı önerir; sürerken
     iş meşgul (is), Yayınla ve "Yayın kuyruğunda aç" pasif */
  function gizliUyar(kay,tid,st0,pj){
    var m=T('Kayıt sırasında sekmeden çıktın; videoda takılma olabilir. Yeniden kaydet ya da bu hâliyle yayın kuyruğunda aç.','You left this tab during recording; the video may stutter. Record again, or open it in the publish queue as it is.');
    var yb=yenidenD(),db=el('button','btn btn-metin kr-yy-devam',T('Bu hâliyle aç','Open as it is'));
    db.type='button';
    db.addEventListener('click',function(){
      if(is||c.pasifMi(db))return;
      if(c.st!==st0||!ayniMi(pj,c.proje())){
        var dm=T('Kayıttan sonra videoyu değiştirdin; bu kayıt güncel değil. Güncel hâli için yeniden kaydet.','You changed the video after recording; this recording is out of date. Record again to use the current version.');
        var y2=yenidenD();ciktiYaz([dm,' ',y2],'uyari');y2.focus();return;
      }
      is=true;pasifYap(true);c.pasif(db,true);c.pasif(yb,true);
      var son=function(){is=false;pasifYap(false);c.pasif(db,false);c.pasif(yb,false)};kuyrugaGit(kay,tid).then(son,son);
    });
    ciktiYaz([m,' ',yb,' ',db],'uyari');
    if(bosta(pb))yb.focus();
  }
  function yenidenD(){var b=el('button','btn btn-metin kr-yy-tekrar',T('Yeniden kaydet','Record again'));b.type='button';b.addEventListener('click',function(){if(!is)planla()});return b}
  /* proje karşılaştırması: düz nesne ve dizi alan alan; görsel/video öğesi ve ses tamponu başvuruyla (proje() önbellekteki nesneyi verir) */
  function ayniMi(a,b){
    if(a===b)return true;
    if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;
    if(Array.isArray(a)){if(!Array.isArray(b)||a.length!==b.length)return false;for(var i=0;i<a.length;i++)if(!ayniMi(a[i],b[i]))return false;return true}
    var ts=Object.prototype.toString;if(ts.call(a)!=='[object Object]'||ts.call(b)!=='[object Object]')return false;
    var ka=Object.keys(a);if(ka.length!==Object.keys(b).length)return false;
    return ka.every(function(x){return Object.prototype.hasOwnProperty.call(b,x)&&ayniMi(a[x],b[x])});
  }
  /* kayıt saklanır ve kuyruğun formu ?ek=<id> ile açılır; saklanamazsa dosyalar iner */
  function kuyrugaGit(kay,tid){
    var ad='smc-'+c.slug();
    return c.ekKaydet(kay,tid).then(function(id){
      S.durum(T('Hazır. Yayın kuyruğuna gidiliyor…','Ready. Going to the publish queue…'));
      location.href=KUYRUK+'?ek='+encodeURIComponent(id)+(tid?'&taslak='+tid:'');
    },function(){
      var dosyalar=kay.tur==='karusel'?kay.kareler.map(function(x,i){return [x,ad+'-'+c.iki(i+1)+'.png']}):[[kay.dosya,kay.ad]];
      return topluIndir(dosyalar,null).then(function(){
        var m=T('Tarayıcı dosyayı saklayamadı; bunun yerine indirmesi başladı. Yayın kuyruğunda yeni gönderi formundan dosyayı yükleyebilirsin.','The browser couldn’t store the file, so its download started instead. You can upload it from the new post form in the publish queue.');
        bilgiYaz(m,kuyrukBag(T('Yayın kuyruğunu aç','Open the publish queue')));
      });
    });
  }

  /* Görsel: slaytlar PNG → JPEG; hızlı paylaşta hepsi iner; Instagram'a JPEG yüklenir (Gönderi/Hikâye 1. slayt, Karusel ilk 10) */
  function jpeg(png){
    var ac=window.createImageBitmap?createImageBitmap(png):new Promise(function(ok,red){
      var u=URL.createObjectURL(png),im=new Image();
      im.onload=function(){URL.revokeObjectURL(u);ok(im)};im.onerror=function(){URL.revokeObjectURL(u);red(new Error('img'))};im.src=u;
    });
    return ac.then(function(im){
      var cv=d.createElement('canvas');cv.width=im.width;cv.height=im.height;
      var g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.drawImage(im,0,0);
      if(im.close)im.close();
      return new Promise(function(ok,red){cv.toBlob(function(b){if(b)ok(b);else red(new Error('jpeg'))},'image/jpeg',0.92)});
    });
  }
  function gonderGorsel(st0,R0,M,KE,s,dg,metin,taslak,planli,ms){
    var n=st0.sahneler.length;
    /* engel: neden zaten çiplerin altında; aynı söz ikinci kez kırmızı yazılmaz, odak oradaki düğmeye gider */
    var oran0=st0.t&&st0.t.aspect;if(engelTur(n,oran0,dg)){ipYaz();var eb=engP.querySelector('button');if(eb){eb.focus({preventScroll:true});gorun(engP)}return}
    if(typeof M.exportAllPng!=='function'){hataKutu({l:[{metin:hazirSoz(),kod:'motor_yok'}],dene:gb});gorun(cikti);return}
    arada=false;bekPj=null;is=true;pasifYap(true);gb.setAttribute('aria-busy','true');ciktiYaz(null);
    if(!kalan)hzSil();
    var hz0=hazirMi(st0),pj=c.proje();
    ilAdim(gb,hz0&&!taslak&&dg.length?T('Yükleniyor…','Uploading…'):T('Hazırlanıyor…','Preparing…'));
    KE.mesgul(true);
    if(!hz0)S.durum(n===1?T('Görsel hazırlanıyor…','Preparing the image…'):T(n+' slayt hazırlanıyor…','Preparing '+n+' slides…'));
    var o={metin:metin,tt:null,taslak:taslak,ms:ms,runAt:istIso(ms),planli:planli,url:null,urls:null};
    if(taslak&&!planli)o.runAt=null;
    function bitir(){
      if(c.st===st0)KE.mesgul(false);
      ilKapat();is=false;gb.removeAttribute('aria-busy');pasifYap(false);sonBak();odakGeri(gb);
    }
    var pdf=hz0&&hz0.pdf||null,isPdf=liPdf(s);
    var hzr=hz0?Promise.resolve(hz0.jl):M.exportAllPng(pj).then(function(bl){
      if(!bl||!bl.length)throw new Error('bos');
      /* sırayla çevir: büyük tuvaller aynı anda belleği şişirmesin */
      var jl=[],z=Promise.resolve();
      bl.forEach(function(x){z=z.then(function(){return jpeg(x).then(function(j){jl.push(j)})})});
      return z.then(function(){return jl});
    });
    /* gk2ux8: PDF aynı JPEG'lerden kurulur; kurulamazsa iş durmaz, görseller iner */
    if(isPdf&&!pdf)hzr=hzr.then(function(jl){
      if(c.st!==st0||!k.isConnected)return jl;
      ilAdim(gb,T('PDF hazırlanıyor…','Preparing the PDF…'));
      return Promise.resolve().then(function(){return c.pdfYap(jl)}).then(function(b){pdf=b&&b.size?b:null},function(){pdf=null}).then(function(){return jl});
    });
    hzr.then(function(jl){
      if(c.st!==st0||!k.isConnected)return null;
      if(jl.some(function(b){return !b||!b.size})){hataKutu({l:[{kod:'empty'}],dene:gb});return null}
      if(!hz0)hazir=hz0={st:st0,pj:pj,jl:jl,urls:null,urlT:0};
      if(pdf)hz0.pdf=pdf;
      var dosyalar=jl.map(function(b,i){return [b,dosyaAdi(c.slug(),c.iki(i+1),n)]}),dg2=dogru(s),eh=elleL(s),indi=false;
      /* görseller tek kez iner (hızlı paylaş, taslak ve yedek yol ortak) */
      var once=null,pd=!isPdf?null:pdf?{d:[pdf,'smc-'+c.slug()+'.pdf'],gor:eh.length>1}:{hata:true};
      function indirBir(){
        if(indi)return Promise.resolve();indi=true;
        return once?once.then(function(){return c.bekle(400)}).then(function(){return topluIndir(dosyalar,null)}):topluIndir(dosyalar,null);
      }
      /* PDF varsa önce o iner; görseller yalnız başka hızlı kanal da seçiliyse */
      if(eh.length){if(pd&&pd.d){once=topluIndir([pd.d],null);if(pd.gor)indirBir()}else indirBir();hizliYaz(eh,dosyalar,metin,pd)}
      if(!dg2.length){
        var hm=pd&&pd.d?T('PDF indirmesi başladı. LinkedIn’de Belge ekle’yi seç, PDF’i yükle.','PDF download started. On LinkedIn, choose Add a document and upload the PDF.')+(pd.gor?T(' '+gorAd(eh)+' için görsellerin indirmesi de başladı.',' The image download for '+gorAd(eh)+' started too.'):'')
          :pd?T('PDF hazırlanamadı. Bunun yerine görsellerin indirmesi başladı.','Couldn’t prepare the PDF. The image download started instead.')
          :n===1?(!metin.trim()?T('Görselin indirmesi başladı. Paylaşım sayfasını açıp yükle.','The image download started. Open the share page and upload it.'):T('Görselin indirmesi başladı. Açıklamayı kopyalayıp paylaşım sayfasında yükle.','The image download started. Copy the caption and upload it on the share page.'))
          :!metin.trim()?T('Görsellerin indirmesi başladı. Paylaşım sayfasını açıp yükle.','The image download started. Open the share page and upload them.'):T('Görsellerin indirmesi başladı. Açıklamayı kopyalayıp paylaşım sayfasında yükle.','The image download started. Copy the caption and upload them on the share page.');
        S.durum(hm);
        if(bosta(gb))hz.focus({preventScroll:false});return null;
      }
      s=dg2;
      function yaz(l){sonucYaz(l,o,{dosyalar:dosyalar,elle:eh,pj:pj})}
      function taslakYol(){indirBir();ilAdim(gb,T('Kuyruğa ekleniyor…','Adding to the queue…'));return Promise.all(s.map(function(p){return kanalIs(p,o)})).then(yaz)}
      if(o.taslak)return taslakYol();
      /* yüklenecekler: karusel varsa ilk 10, yoksa yalnız 1. slayt (küçük resim sırasıyla aynı kaynak) */
      var yuk=jl.slice(0,gidenSay(n,oran0,s,false)),buyuk=-1;
      yuk.forEach(function(b,i){if(buyuk<0&&b.size>MAX)buyuk=i});
      if(buyuk>=0){ayikla(eh);
        hataGoster(n>1?{l:[{kod:'size',slayt:buyuk,metin:T((buyuk+1)+'. slayt 25 MB’tan büyük. Görselini değiştir ya da sadeleştir.','Slide '+(buyuk+1)+' is larger than 25 MB. Change or simplify its image.')}],dene:gb}
          :{l:[{kod:'size'}],dosyalar:dosyalar,pj:pj,dene:gb});if(n>1)bekPj=pj;return null}
      /* kv2ux2: önceki denemede yüklenenler yeniden yüklenmez */
      var urls=tazeUrl(hz0),dur=null,z=Promise.resolve();
      if(urls.length<yuk.length)S.durum(yuk.length>1?T('Görseller yükleniyor…','Uploading the images…'):T('Görsel yükleniyor…','Uploading the image…'));
      yuk.forEach(function(b,i){z=z.then(function(){
        if(dur||i<urls.length)return null;
        ilAdim(gb,T('Yükleniyor…','Uploading…')+(yuk.length>1?' ('+(i+1)+'/'+yuk.length+')':''));
        return medyaYukle(b,'image/jpeg').then(function(y){
          if(y.data&&y.data.ok&&typeof y.data.url==='string'){urls.push(y.data.url);if(!hz0.urls||urls.length===1)hz0.urlT=Date.now();hz0.urls=urls.slice();return}
          dur=y;
        });
      })});
      return z.then(function(){
        if(dur){
          var kod=hataKodu(dur);
          if(dur.status===503||kod==='not_ready'){
            /* medya deposu kapalı: yedek yol (indir + medyasız taslak) */
            liste.media_upload=false;etiketYaz();sinirYaz();girisYaz();ipYaz();o.taslak=true;if(!planli)o.runAt=null;
            return taslakYol();
          }
          ayikla(eh);hataGoster({l:[{kod:kod,durum:dur.status}],dosyalar:dosyalar,hazir:true,pj:pj,dene:gb});return null;
        }
        o.url=urls[0];o.urls=urls;
        return sirayla(s,o).then(yaz);
      });
    }).then(bitir,function(_x){
      aktarHata(_x,hazirSoz(),gb);gorun(cikti);bitir();
    });
  }

  listeYaz(false);
  /* kv2ux2: kapanan kart hazır dosyayı bellekte tutmaz */
  return {yol:yolSec,birak:function(){hazir=null;ridler={}}};
}

if(!GENEL){
/* kv2ux2: yayınlandıktan sonra video değişirse Yayın kartının formu geri gelir (değişiklik kendi dinleyicisinde yazılır, sonra bakılır) */
function videoBak(){setTimeout(function(){if(videoEsitle)videoEsitle()},0)}
kok.addEventListener('change',videoBak);kok.addEventListener('click',videoBak);
kok.addEventListener('input',function(ev){if(ackEsitle)ackEsitle(ev);videoBak()});
/* kvux9: oran seçimi (önizleme altındaki .kr-oran-sec ya da formdaki #oran-secim çipleri) kendi dinleyicisinde st.t.aspect'i yazar, sonra buraya kabarır */
if(typeof d.addEventListener==='function')d.addEventListener('change',function(ev){var t=ev.target;if(oranEsitle&&t&&((t.classList&&t.classList.contains('kr-oran-sec'))||t.name==='kr_oran'))oranEsitle()});
kur();
if(window.MutationObserver)new MutationObserver(kur).observe(kok,{childList:true});
}else{
  /* GENEL kip API'si (AI Video F7): hazır video Blob'u ile kartı o.kok içine kurar. Dışa aktarma yeniden yapılmaz;
     M.exportVideo hazır Blob'u döndürür. {kok:kart, kapat()} döner. */
  /* F14-5: o.atif ("Video: Ad / Pexels" satırları, düz metin) varsa açıklamanın sonuna boş satırla eklenir; yoksa açıklama aynen */
  function atifEkle(m,a){a=typeof a==='string'?a.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').trim():'';if(!a)return m;var g=String(m).replace(/\s+$/,'');return g?g+'\n\n'+a:a}
  window.SmcYayin={
    ac:function(o){
      o=o||{};var blob=o.blob,host=o.kok;
      if(!blob||!host||!host.appendChild)return null;
      var ext=/webm/i.test(String(o.mime||blob.type||''))?'webm':'mp4';
      if(c.kapakUrl){try{URL.revokeObjectURL(c.kapakUrl)}catch(_u){}c.kapakUrl=null}
      c.st={aciklama:atifEkle(String(o.caption||''),o.atif),toplam:Math.max(0,Number(o.sureSn)||0),sahneler:[],mesgul:false,t:null};
      var M0=c.M={videoFormat:function(){return {ext:ext}},exportVideo:function(){return Promise.resolve({blob:blob,ext:ext})}};
      c.KAYNAK=o.kaynak==='aivideo'?'aivideo':null;c.KAPAK=o.kapak&&o.kapak.size?o.kapak:null;c.AI=!!o.aiEtiketi;c.AIU=o.aiUretim===true;c.MUZIK=!!o.kullaniciMuzik;
      c.slugMetin=String(o.baslik||'');c.onSonuc=typeof o.onSonuc==='function'?o.onSonuc:null;
      var eski=host.querySelectorAll('.kr-yayin');for(var i=0;i<eski.length;i++)eski[i].remove();
      var ky=kartKur(host);
      var kk=host.querySelector('.kr-yayin');
      /* E5: kapat() bu kartın Blob/kapak başvurularını da bırakır (c.M exportVideo kapanışı Blob'u tutar); yalnız c.M hâlâ bu kartınsa —
         sonradan açılmış bir kartın verisine dokunulmaz. Süren bir gönderim kendi yerel M/st kopyasıyla biter, sonucu yazılmaz. */
      return {kok:kk,yol:ky.yol,kapat:function(){if(kk)kk.remove();ky.birak();if(c.kapakUrl){try{URL.revokeObjectURL(c.kapakUrl)}catch(_u){}c.kapakUrl=null}
        if(c.M===M0){c.M=null;c.st=null;c.KAPAK=null;c.onSonuc=null}}};
    },
    _aiEkle:aiEkle,_aiVarsayilan:aiVarsayilan,_giris:girisMetni,_atifEkle:atifEkle,_slug:slugYap,_giden:{say:gidenSay,engel:engelTur,ad:dosyaAdi},
    _plan:{oku:istOku,deger:istDeger,denetle:planDenetle,hata:planHata,ERKEN:ERKEN_GENEL,UZAK:UZAK_MEDYA}
  };
}
})();
