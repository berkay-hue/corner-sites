/* Üst çubuktaki hak hapı + balon: tek modül (stüdyo ve hesap sayfaları aynı metni yazar).
   window.smcHak.yaz(st) hapı çizer. Stüdyo sayfalarında studyo-kabuk.js durumu (sayfa türü, duvar, günlük kalan) verir ve
   /gen/quota'yı kendisi bir kez sorar; kabuksuz sayfalarda bu modül /gen/quota'yı bir kez sorar ve kendisi çizer.
   Yanıtı isteyen sayfa betikleri (ör. Ayarlar → Plan) window.smcHakCb kuyruğuna fonksiyon ekler; yanıt gelince çağrılır
   (smcHak.hazir ise doğrudan smcHak.son okunur).
   kaux2 (VE-1, VE-2): window.smcHak.tazele() hapı yeniden sorar ve bir söz döner. Kabuksuz sayfada tek /gen/quota, sonuç açılıştaki bitir
   yoluyla çizilir (yaz + av + menü bayrakları). İstek sürerken yeni istek atılmaz, ikinci çağrı aynı sözü alır (aynı anda tek istek).
   Tazeleme başarısızsa (ağ, 5xx, zaman aşımı) bilinen son değer kalır; değer hiç yoksa açılıştaki hata yolu çizilir. Stüdyo sayfalarında çağrı studyo-kabuk.js'e (window.smcKabukHak → quotaSor/hakHafif) gider: hap, duvar ve form
   altı satırını kabuk çizer. Açılışta hiç sormayan sayfada (hap ve bekleyen yok) tazele de istek atmaz.
   kaux4 (VE-1, VE-3, VE-6, VE-9): hap reset_at anında ve ayın 1'i 00:00 İstanbul'da bir kez tazelenir (zamanla; Stüdyo ve hesap sayfası
   aynı yoldan); hesap sayfasında günlük tavan dolunca (scope global/user) Stüdyo'daki "Bugünlük kapalı" durumu çizilir; yöneticide
   "Sınırsız" yalnız L>0 iken; örnek kip yalnız yerel alan adında, api-base yoksa hap gizli ve istek yok. Her bitir() sonunda
   document 'smc:hak' olayı (Genel bakış Sıradaki adım şeridi yeniden hesaplanır). */
(function(){'use strict';
var d=document,k=d.getElementById('hak-k'),p=d.getElementById('hak'),y=d.getElementById('hak-yazi'),bl=d.getElementById('hak-balon');
if(p)p.setAttribute('data-ck-perf-disla',''); /* Faz 9: hak hapı INP ölçümünde tıklanmaz */
var EN=(d.documentElement.lang||'').slice(0,2)==='en';function T(a,b){return EN?b:a}
var meta=d.querySelector('meta[name="api-base"]'),API=((meta&&meta.getAttribute('content'))||'').trim().replace(/\/+$/,'');
var MOCK=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)||/\.pages\.dev$/.test(location.hostname);
/* kaux4 (VE-9): örnek kip yalnız yerel alan adında ve adres #ornek (smc-hesap.js ile aynı) taşırken; #oturum yalnız üst çubuklu sayfada
   (.st-ust[data-hesap], ust-hesap.js örnek oturumu) — inceleme: menülü hesap sayfasında #oturum örnek hap basmaz, smc-hesap.js gibi gerçek
   API'yle çalışır. api-base yoksa canlıda örnek sayı basılmaz, hap gizlenir (aşağıda) */
var ORNEK=MOCK&&(d.querySelector('.st-ust[data-hesap]')?/(^|&)(ornek|oturum)(=|&|$)/:/(^|&)ornek(=|&|$)/).test(location.hash.slice(1));
var KABUK=!!d.querySelector('script[src*="studyo-kabuk.js"]');
var AD={linkedin_blog:'LinkedIn+Blog',video_gorsel:T('Video+Görsel','Video+Visual')};
/* AX17 A-1: dar hapta (≤520 ve 861–1180) görünen kısa tür eki; tam ad ekran okuyucuya ayraçla eklenir (studyo.css .hak-tur-uzun / -kisa / -acik) */
var KISA={linkedin_blog:'LI+Blog',video_gorsel:AD.video_gorsel};
/* kabuksuz sayfada duvar metinleri yok: giriş/deneme balonu studyo-kabuk.js DUVAR.giris/deneme (b+m) ile aynı */
var YEDEK={
  giris:{b:T('Üretmek için ücretsiz kayıt ol ya da giriş yap.','Sign up for free or sign in to generate.'),
    m:T('Kayıtla 14 gün ücretsiz deneme başlar: 4 LinkedIn ve blog taslağı, 1 video ve görsel taslağı, 1 marka sesi. Girişten sonra bu sayfaya dönersin.','Signing up starts a 14-day free trial: 4 LinkedIn and blog drafts, 1 video and image draft, 1 brand voice. You’ll come back to this page after signing in.')},
  deneme:{b:T('14 günlük ücretsiz denemen sona erdi.','Your 14-day free trial has ended.'),
    m:T('Taslakların hesabında duruyor. Üretmeye devam etmek için ekipten teklif al ya da planları karşılaştır.','Your drafts stay in your account. To keep generating, get a quote from the team or compare the plans.')},
  /* kaux4 (VE-3): "Bugünlük kapalı" balonu; studyo-kabuk.js DUVAR.global.b / DUVAR.user.b ile aynı */
  global:{b:T('Bugünkü kapasite doldu.','Today’s capacity is full.')},
  user:{b:T('Hesabının bugünkü üretim sınırına ulaştın.','You’ve reached your account’s generation limit for today.')}
};
var SON=null;
function yenMetin(reset){var g=T('gece yarısı (İstanbul saati)','midnight (Istanbul time)');if(!reset)return g;var dk=Math.max(1,Math.round((Date.parse(reset)-Date.now())/6e4));if(!isFinite(dk))return g;
  return g+T(', yaklaşık '+Math.floor(dk/60)+' sa '+(dk%60)+' dk sonra',', in about '+Math.floor(dk/60)+' h '+(dk%60)+' min')}
function tarihMetin(s){var t=Date.parse(s||'');if(!isFinite(t))return '';try{return new Date(t).toLocaleDateString(EN?'en-GB':'tr-TR',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Istanbul'})}catch(e){return ''}}
/* E1: plan_limits ≥ 1e6 (enterprise gibi) sınırsız sayılır; sayı yerine "Sınırsız" yazılır.
   23.12: yönetici hesabı (sunucu user_perms 'admin') kullanıcı başı sınırlardan muaf; /gen/quota unlimited/yonetici:true ve
   month.X {limit:null, sinirsiz:true} döner → "Sınırsız · yönetici". Ek hak (panelden) month.X.ek: kalan = plan kalanı + ek */
function sinirsiz(n){return typeof n==='number'&&n>=1e6}
var YON=T('Sınırsız · yönetici','Unlimited · admin');
function ayAl(ay,tur){var a=tur&&ay&&ay[tur];if(!a||typeof a.used!=='number')return null;
  if(a.sinirsiz===true&&a.limit==null)return {kalan:1e6,pk:1e6,ek:0,limit:null,ad:AD[tur],kisa:KISA[tur],yon:true};
  if(typeof a.limit!=='number')return null;
  var ek=typeof a.ek==='number'&&a.ek>0?a.ek:0,pk=Math.max(0,a.limit-a.used);return {kalan:pk+ek,pk:pk,ek:ek,limit:a.limit,ad:AD[tur],kisa:KISA[tur]}}
/* balon satırları: iki tür + seslendirme (studyo-kurgu.js sesHakYaz ile aynı metin) */
function satirlar(st){var s=[];
  ['linkedin_blog','video_gorsel'].forEach(function(t){var a=ayAl(st.ay,t);if(!a)return;
    s.push(a.yon?a.ad+': '+YON:a.limit===0&&!a.ek?T(a.ad+': planınıza dahil değil',a.ad+': not in your plan'):sinirsiz(a.limit)?T(a.ad+': sınırsız',a.ad+': unlimited'):T(a.ad+': '+a.pk+'/'+a.limit+' kaldı',a.ad+': '+a.pk+'/'+a.limit+' left')+(a.ek?T(' · +'+a.ek+' ek',' · +'+a.ek+' extra'):''))});
  var v=st.ses;if(v&&v.sinirsiz===true&&v.limit==null)s.push(T('Seslendirme: Sınırsız · yönetici','Voiceover: Unlimited · admin'));
  else if(v&&typeof v.limit==='number'){var ana=Math.max(0,v.limit-(v.used||0)),ek=v.ek||0;
    s.push(v.limit===0&&!ek?T('Seslendirme Basic ve Pro planlarda · ses örnekleri ücretsiz','Voiceover comes with Basic and Pro · voice samples are free'):
      T('Bu ay: '+ana+'/'+v.limit+' seslendirme hakkı'+(ek?' · Ek: '+ek:''),'This month: '+ana+'/'+v.limit+' voiceover credits'+(ek?' · Extra: '+ek:'')))}
  return s}
/* Faz 5 C-1: üretim formunun altında tek satır (#st-form-alt, aria-live): hap ile aynı kalan sayı; bitince yenilenme tarihi + Planları gör.
   L12 B9-2: duvar görünürken (sc dolu) gizli: neden, yenilenme tarihi ve plan eylemi duvarın kendisinde (tekrar yok). Misafirde ve hak bilinmezken gizli (0 boşluk). #uret'in aria-describedby bağı studyo-kabuk.js'te (A-4).
   Yer: stüdyo formunda .st-gonder içinde #uret'in hemen ardı; SEO analizinde #sa-form .sa-alt içi. Bir kez kurulur, sonra yalnız metni değişir. */
var FA=null;
function formAltEl(){
  if(FA&&FA.isConnected)return FA;FA=d.getElementById('st-form-alt');if(FA)return FA;
  var u=d.getElementById('uret'),g=u&&u.parentNode&&u.parentNode.classList&&u.parentNode.classList.contains('st-gonder')?u.parentNode:null,
    sa=g?null:d.querySelector('#sa-form .sa-alt');
  if(!g&&!sa)return null;
  FA=d.createElement('p');FA.id='st-form-alt';FA.className='st-form-alt ipucu';FA.setAttribute('aria-live','polite');FA.hidden=true;
  if(g)g.insertBefore(FA,u.nextSibling);else sa.appendChild(FA);return FA}
/* aylık hak ayın ilk günü 00:00 İstanbul (UTC+3 sabit) yenilenir: sonraki ayın 1'i */
function ayYenile(){var n=new Date(Date.now()+3*36e5);return new Date(Date.UTC(n.getUTCFullYear(),n.getUTCMonth()+1,1,0,0)-3*36e5+36e5).toISOString()}
function planBag(e){var a=d.createElement('a');a.href=EN?'/en/pricing':'/fiyatlar';a.textContent=T('Planları gör','See plans');e.appendChild(d.createTextNode(' '));e.appendChild(a)}
/* Faz 6: satır yeniden yazılırken odak içindeki "Planları gör" bağlantısındaysa yeni bağlantıya döner; satır gizlendiyse
   ya da bağlantı kalktıysa formun gönder düğmesine (odak body'ye düşmez) */
function formAlt(st){
  var e=formAltEl();if(!e)return;
  var a=d.activeElement,ic=!!(a&&a!==e&&e.contains(a));formAltCiz(e,st);if(!ic)return;
  a=d.activeElement;if(a&&a!==d.body&&a.isConnected&&a.getClientRects().length)return;
  var x=(!e.hidden&&e.querySelector('a'))||d.getElementById('uret')||d.querySelector('#sa-form button[type="submit"]');if(x)x.focus()}
function formAltCiz(e,st){
  var DV=st.dv||YEDEK,sc=st.sc||'',L=st.left,ay=st.plan&&st.plan!=='anon'?ayAl(st.ay,st.tur):null,v,m='',bag=false,n;
  if(st.giris||sc){e.hidden=true;e.textContent='';return}
  if(st.dBitti){v=DV.deneme||YEDEK.deneme;m=v.b;bag=true}
  else if(st.bel||L==null||!st.plan||st.plan==='anon'){e.hidden=true;e.textContent='';return}
  else if(st.yonetici||ay&&ay.yon){m=T('Yönetici hesabı: sınırsız.','Admin account: unlimited.')}
  else if(ay&&ay.limit===0&&!ay.ek){m=T(ay.ad+' planınıza dahil değil.','Your plan doesn’t include '+ay.ad+'.');bag=true}
  else{n=ay?ay.kalan:Math.max(0,L);
    if(ay?sinirsiz(ay.limit):sinirsiz(n))m=T('Bu ay hakkınız sınırsız.','Your credits are unlimited this month.');
    else if(n>0)m=st.plan==='demo'?T('Denemede '+n+' hakkınız kaldı.','You have '+n+' trial credits left.'):T('Bu ay '+n+' hakkınız kaldı.','You have '+n+' credits left this month.');
    else{m=T('Bu ay hakkınız bitti.','You have no credits left this month.');bag=true;
      if(st.plan!=='demo'){var t1=tarihMetin(ayYenile());if(t1)m+=' '+T(t1+' tarihinde yenilenir.','Renews on '+t1+'.')}}}
  if(!m){e.hidden=true;e.textContent='';return}
  /* aynı metin yeniden yazılmaz (aria-live her yazımda tekrar okumasın) */
  if(e.hidden||e.textContent!==m+(bag?' '+T('Planları gör','See plans'):'')){e.textContent=m;if(bag)planBag(e)}e.hidden=false}
/* AX17 A 1.2: hak bilinmezken (bel) hap "belli değil" yazmaz. /gen/quota yanıtı henüz yoksa ck-iskelet (#hak aria-busy, yazı yalnız ekran
   okuyucuda: "Hak bilgin yükleniyor"); yanıt geldi ama hak hiç okunamadıysa (ağ/zaman aşımı, plan hatası) hap bütünüyle gizlenir, yerine kalıcı
   yazı konmaz (sayfanın kendi uyarısı nedeni söyler). CEVAP: av() ya da bitir() çağrıldı (kabuk yanıt/hata sonrası önce av'i çağırır).
   AX17 inceleme: BIL = hap bir kez bilinen durumla çizildi. Sonradan hak yeniden belirsizleşirse (üretimde ağ/zaman aşımı: hakkın düşüp
   düşmediği hata kartında söylenir) hap kaybolmaz, odak ve yer korunur: iskelete döner (ad "Hak bilgin güncelleniyor"), yanıtla yerine gelir.
   Gizlenen hap odaktaysa odak üst çubuktaki sonraki denetime (hesap düğmesi; yoksa ana içerik) geçer, body'ye düşmez (WCAG 2.4.3) */
var CEVAP=false,BIL=false,ERK='',ISK=null,YUK=T('Hak bilgin yükleniyor','Loading your credits'),GUN=T('Hak bilgin güncelleniyor','Updating your credits');
function bekleCiz(on){if(!p)return;
  if(on&&!ISK&&typeof p.appendChild==='function'){ISK=d.createElement('span');ISK.className='ck-iskelet hak-isk';ISK.setAttribute('aria-hidden','true');p.appendChild(ISK)}
  p.setAttribute('aria-busy',on?'true':'false')}
/* st: {bel,sc,left,cap,reset,giris,dBitti,dSon,plan,ay,ses,tur,dv} — sc yalnız duvar görünümündeyken dolu */
function yaz(st){
  st=st||{};
  /* kaux8d: hap açılış yanıtıyla erken çizildiyse (erkenCiz) kabuğun yanıttan önceki "bilinmiyor" çizimi sayıyı iskelete çevirmez.
     Kabuk yanıtı işleyince (av → CEVAP) ya da belirteç değişince (çıkış, başka hesap) kural biter, her çizim önceki gibi */
  if(ERK){if(st.bel&&!CEVAP&&tok()===ERK)return;ERK=''}
  /* kaux4 (VE-6): yönetici (kullanıcı sınırı yok) L<=0 ise yalnız genel tavan dolmuştur: "Sınırsız" değil, "Bugünlük kapalı" (sunucu yöneticiye
     de 429 scope global verir). Form altı satırı da duvar gibi gizlenir */
  if(!st.sc&&!st.giris&&!st.dBitti&&!st.bel&&typeof st.left==='number'&&st.left<=0&&st.plan&&st.plan!=='anon'&&(st.yonetici||(ayAl(st.ay,st.tur)||{}).yon))st.sc='global';
  SON=st;formAlt(st);bedelYaz(!!st.yonetici||!!((st.plan&&st.plan!=='anon'?ayAl(st.ay,st.tur):null)||{}).yon);if(!p||!y)return;
  var DV=st.dv||YEDEK,sc=st.sc||'',L=st.left,cap=st.cap||3,ust,alt,veri,ay,tur='',kisa='',sat=false,yuk=false;
  if(sc==='yakinda'){ust=T('Çok yakında','Coming soon');alt=T('Araç henüz açılmadı.','The tool isn’t open yet.');veri='?'}
  else if(st.giris||sc==='giris'){var g=DV.giris||YEDEK.giris;ust=T('Giriş yap · 14 gün ücretsiz dene','Sign in · 14-day free trial');alt=g.b+' '+g.m;veri='0'}
  else if(st.dBitti||sc==='deneme'){var dn=DV.deneme||YEDEK.deneme;ust=T('Deneme bitti','Trial ended');alt=dn.b+' '+dn.m;veri='0'}
  else if(sc==='demo'&&DV.demo){ust=T('Deneme hakkı doldu','Trial allowance used');alt=DV.demo.b+' '+DV.demo.m;veri='0';sat=true}
  else if(sc==='kapasite'&&DV.kapasite){ust=T('Kapasite doldu','Capacity is full');alt=DV.kapasite.m;veri='0'}
  else if((sc==='global'||sc==='user')&&DV[sc]){ust=T('Bugünlük kapalı','Closed for today');alt=DV[sc].b+' '+T('Yenilenme: ','Renews: ')+yenMetin(st.reset)+'.';veri='0';sat=true}
  else if(sc==='plan'&&DV.plan){ust=T('Bu ay doldu','Used up this month');alt=DV.plan.b+' '+DV.plan.m;veri='0';sat=true}
  else if(st.yonetici&&L!=null){ust=YON;alt=T('Yönetici hesabında kullanıcı sınırları yok; genel günlük kapasite yine geçerli.','Admin accounts have no per-user limits; the shared daily capacity still applies.');veri='2';sat=true}
  else if(st.bel||L==null){ust=BIL?GUN:YUK;veri='?';sat=true;yuk=true;
    /* üretim yalnız girişli (GEN_LOGIN_REQUIRED): hak aylık (deneme: yenilenmez); "günde N hak" yalnız plan=anon yanıtında */
    alt=st.plan==='demo'?T('Her üretim 1 hak kullanır; deneme hakkı yenilenmez.','Each generation uses 1 credit; trial credits don’t renew.'):st.plan!=='anon'?T('Her üretim 1 hak kullanır; hak ayın ilk günü yenilenir.','Each generation uses 1 credit; credits renew on the 1st of the month.'):T('Her üretim 1 hak kullanır. Günde '+cap+' hak; yenilenme: ','Each generation uses 1 credit. '+cap+' credits a day; renews: ')+yenMetin(st.reset)+'.'}
  else if((ay=st.plan&&st.plan!=='anon'?ayAl(st.ay,st.tur):null)){
    /* girişli → aylık hak ("Bu ay 7/8 kaldı · LinkedIn+Blog"); demo (14 günlük deneme) ayda yenilenmez; günlük sınır daha darsa balonda söylenir */
    tur=ay.ad;kisa=ay.kisa||ay.ad;sat=true;
    /* limit 0 = araç plana dahil değil ("0/0 kaldı" yerine) */
    if(ay.yon){ust=YON;alt=T('Yönetici hesabında kullanıcı sınırları yok; genel günlük kapasite yine geçerli.','Admin accounts have no per-user limits; the shared daily capacity still applies.')}
    else if(ay.limit===0&&!ay.ek){ust=T('Planınıza dahil değil','Not included in your plan');alt=T(ay.ad+' planınıza dahil değil.','Your plan doesn’t include '+ay.ad+'.')}
    else if(ay.ek&&!sinirsiz(ay.limit)&&st.plan!=='demo'){ust=T('Bu ay '+ay.pk+'/'+ay.limit+' · +'+ay.ek+' ek',ay.pk+'/'+ay.limit+' left · +'+ay.ek+' extra');
      alt=T('Planındaki aylık '+ay.ad+' hakkından '+ay.pk+'/'+ay.limit+' kaldı; ayrıca '+ay.ek+' ek hakkın var. Plan hakkı bitince ek haktan düşer; ek hak ay dönümünde silinmez.','You have '+ay.pk+'/'+ay.limit+' of your plan’s monthly '+ay.ad+' allowance left, plus '+ay.ek+' extra credits. Extra credits are used once the plan allowance runs out and don’t expire at month end.')}
    else if(st.plan==='demo'){var bt=tarihMetin(st.dSon);
      /* inceleme UX #7: demo'da ek hak deneme diliyle (ek hak deneme bitince kullanılamaz; bitiş tarihi kalır) */
      if(ay.ek){ust=T('Deneme: '+ay.pk+'/'+ay.limit+' · +'+ay.ek+' ek','Trial: '+ay.pk+'/'+ay.limit+' left · +'+ay.ek+' extra');
        alt=T('14 günlük ücretsiz denemede '+ay.ad+' hakkından '+ay.pk+'/'+ay.limit+' kaldı; ayrıca '+ay.ek+' ek hakkın var. Ek hak da yalnız deneme süresince kullanılır','Your 14-day free trial has '+ay.pk+'/'+ay.limit+' '+ay.ad+' left, plus '+ay.ek+' extra credits. Extra credits can only be used during the trial')+(bt?T('; deneme '+bt+' tarihinde biter.','; the trial ends on '+bt+'.'):'.')}
      else{ust=T('Deneme: '+ay.kalan+'/'+ay.limit+' kaldı','Trial: '+ay.kalan+'/'+ay.limit+' left');
      alt=T('14 günlük ücretsiz denemede '+ay.ad+' hakkı '+ay.limit+'; '+ay.kalan+' kaldı. Deneme hakkı yenilenmez','Your 14-day free trial includes '+ay.limit+' '+ay.ad+'; '+ay.kalan+' left. The trial allowance doesn’t renew')+(bt?T('; deneme '+bt+' tarihinde biter.','; the trial ends on '+bt+'.'):'.')}}
    else if(sinirsiz(ay.limit)){ust=T('Sınırsız','Unlimited');alt=T('Planındaki aylık '+ay.ad+' hakkı sınırsız.','Your plan’s monthly '+ay.ad+' allowance is unlimited.')}
    else{ust=T('Bu ay '+ay.kalan+'/'+ay.limit+' kaldı',ay.kalan+'/'+ay.limit+' left this month');
      alt=T('Planındaki aylık '+ay.ad+' hakkı '+ay.limit+'; '+ay.kalan+' kaldı. Her üretim 1 hak kullanır; hak ayın ilk günü yenilenir.','Your plan’s monthly '+ay.ad+' allowance is '+ay.limit+'; '+ay.kalan+' left. Each generation uses 1 credit; it renews on the 1st of the month.')}
    if(!ay.yon&&L<ay.kalan&&!sinirsiz(L))alt+=' '+T('Bugün en çok '+L+' üretim daha yapabilirsin; yenilenme: ','You can make at most '+L+' more today; renews: ')+yenMetin(st.reset)+'.';
    veri=ay.limit===0&&!ay.ek||L<=0?'0':L===1?'1':'2';
  }
  else{
    ust=L===1?T('1 hak kaldı','1 credit left'):sinirsiz(L)?T('Sınırsız','Unlimited'):T(L+' hak kaldı',L+' credits left');
    alt=sinirsiz(L)?T('Hakkın sınırsız.','Your credits are unlimited.'):(L<=0?T('Bugünkü '+cap+' hakkını kullandın.','You’ve used today’s '+cap+' credits.'):T('Her üretim 1 hak kullanır; bugün '+cap+' hakkından '+L+' kaldı.','Each generation uses 1 credit; '+L+' of today’s '+cap+' left.'))+' '+T('Yenilenme: ','Renews: ')+yenMetin(st.reset)+'.';
    veri=L<=0?'0':L===1?'1':'2';
  }
  y.textContent=ust;if(tur)turEk(tur,kisa);p.setAttribute('data-hak',veri);
  if(!yuk)BIL=true;bekleCiz(yuk&&(!CEVAP||BIL));if(k){var gz=yuk&&CEVAP&&!BIL;if(gz){if(acikMi())kapat();odakTasi()}yerTut(gz)}
  if(bl){bl.textContent=alt;if(sat&&st.plan&&st.plan!=='anon')satirlar(st).forEach(function(x){bl.appendChild(d.createElement('br'));bl.appendChild(d.createTextNode(x))})}
  zamanla(st);
}
/* AX17 A-1 + B-2: tür eki. Geniş hapta tam ad (.hak-tur-uzun) görünür; dar hapta (studyo.css) yerine görünür kısa ek "LI+Blog"
   (.hak-tur-kisa) ve yalnız ekran okuyucuya " (LinkedIn+Blog)" (.hak-tur-acik). AX17 inceleme (WCAG 2.5.3): görünen kısa ek erişilebilir
   adda da geçer ("… · LI+Blog (LinkedIn+Blog)"), sesle "LI+Blog" diyen eşleşir. Video+Görsel zaten kısa: açıklama parçası yok.
   Hap metni ve sayılar değişmez; yönetici hapında da aynı ek */
function turEk(tur,kisa){var s=d.createElement('span'),u=d.createElement('span'),ks=d.createElement('span'),a;s.className='hak-tur';
  u.className='hak-tur-uzun';u.textContent=' · '+tur;ks.className='hak-tur-kisa';ks.textContent=' · '+kisa;s.appendChild(u);s.appendChild(ks);
  if(kisa!==tur){a=d.createElement('span');a.className='hak-tur-acik';a.textContent=' ('+tur+')';s.appendChild(a)}y.appendChild(s)}
/* kaux3 (UX-15'in metinsiz kısmı): hak okunamayınca hap görünmez ama yerini tutar (studyo.css .st-hak-k[data-hak-yok]: visibility hidden;
   erişilebilirlik ağacında yok, odaklanamaz, balon açılmaz). Kit [hidden]'ı katmanlı !important ile kaldırdığından hidden kullanılmaz:
   üst çubuk (arama kutusu, hesap düğmesi) kaymaz. Görünmez hap az önceki iskeletin ölçüsünde kalır (aria-busy iskelet düzeni; görünmez
   öğede erişilebilirlik etkisi yok): 390'da hapın hemen solundaki arama düğmesi de yerinden oynamaz. Hapın hata metni ve ikonu [hak/ödeme]
   kararına kalır (K11). */
function yerTut(gz){if(gz){k.setAttribute('data-hak-yok','');bekleCiz(true)}else k.removeAttribute('data-hak-yok')}
function odakTasi(){var a=d.activeElement;if(!a||!k||typeof k.contains!=='function'||!k.contains(a))return;
  ['hesap-dugme','icerik'].some(function(i){var x=d.getElementById(i);if(!x||typeof x.focus!=='function'||x.getClientRects&&!x.getClientRects().length)return false;x.focus();return d.activeElement===x})}
/* L15 (#1033 ile tutarlılık): yönetici hesabında (sınırsız) düğmelerdeki "1 hak" eki gösterilmez: form düğmesi (.st-bedel; sonuçta
   "Yeni taslaklar yaz"), Görsel/Video özet çubuğundaki "Yeniden üret" (.st-brif-bedel + erişilebilir ad) ve hata kartındaki
   "Yeniden dene · 1 hak" (studyo-kabuk.js yazar; her görünüm değişiminde bu modülü yeniden çağırır, yani yazımdan sonra buraya gelir).
   Yönetici olmayanda metin, erişilebilir ad ve hak miktarı aynen. */
var TEKRAR_HAK=T('Yeniden dene · 1 hak','Try again · 1 credit');
function bedelYaz(yon){
  [].forEach.call(d.querySelectorAll('.st-bedel,.st-brif-bedel'),function(b){if(b.classList.contains('st-bedel'))b.textContent=T('1 hak','1 credit');b.hidden=yon});
  var by=d.getElementById('brif-yeniden');if(by)by.setAttribute('aria-label',yon?T('Yeniden üret','Regenerate'):T('Yeniden üret, 1 hak','Regenerate, 1 credit'));
  var ht=d.getElementById('hata-tekrar');if(yon&&ht&&ht.textContent===TEKRAR_HAK){ht.textContent=T('Yeniden dene','Try again');ht.removeAttribute('aria-label')}
}
/* /gen/quota yanıtı → durum (studyo-kabuk.js hakAl ile aynı daraltma: girişliyken kalan = aylık LinkedIn+Blog ∧ günlük) */
function durumAl(r,tur){
  if(!r)return {bel:true};
  var st={left:typeof r.left==='number'?Math.max(0,r.left):null,cap:typeof r.cap==='number'&&r.cap>0?r.cap:3,reset:typeof r.reset_at==='string'?r.reset_at:'',
    plan:typeof r.plan==='string'?r.plan:null,ay:r.month&&typeof r.month==='object'?r.month:null,
    ses:r.seslendirme&&typeof r.seslendirme==='object'&&typeof r.seslendirme.kalan==='number'?r.seslendirme:null,
    giris:r.login_required===true,yonetici:r.yonetici===true&&r.unlimited===true,dBitti:r.trial_ended===true,dSon:typeof r.trial_ends_at==='string'?r.trial_ends_at:'',tur:tur||'linkedin_blog'};
  var a=st.plan&&st.plan!=='anon'?ayAl(st.ay,st.tur):null;if(a&&(st.left==null||a.kalan<=st.left))st.left=a.kalan;
  /* kaux4 (VE-3): günlük tavan dolu (scope global ya da user, kalan 0) ve bu sayfanın aylık hakkı duruyorsa hesap kabuğunda da Stüdyo'daki
     "Bugünlük kapalı" durumu (yaz sc dalı). Aylık hak da bittiyse "Bu ay doldu" kalır (plan yükseltmek onu açar) */
  if(st.left===0&&(r.scope==='global'||r.scope==='user')&&a&&a.kalan>0&&!st.giris&&!st.dBitti)st.sc=r.scope;
  return st}
function acikMi(){return !!k&&!!k.classList&&k.classList.contains('acik')}
function kapat(){k.classList.remove('acik');p.setAttribute('aria-expanded','false')}
/* Faz 6: açık balon window.ckOdak Esc zincirine bir kez kaydolur (zincir kapatır, odak hapa döner; fare/odak da balonu yeniden göstermesin diye
   balon-kapali eklenir); ckOdak yoksa aşağıdaki Esc dinleyicisi */
var kayitli=false;
function kaydol(){var O=window.ckOdak;if(kayitli||!O||!O.aciklik)return;kayitli=true;O.aciklik(p,bl||k,{kapat:function(){kapat();k.classList.add('balon-kapali')},acikMi:acikMi})}
if(k&&p){
  /* açılınca son durum yeniden çizilir (yenilenme süresi güncel kalsın); erken çizim devredilene dek (ERK) değil, yoksa kabuğun ilk
     "bilinmiyor" çizimi sayıyı bir an iskelete çevirir */
  p.addEventListener('click',function(){var a=!acikMi();k.classList.toggle('acik',a);p.setAttribute('aria-expanded',a?'true':'false');if(a){kaydol();if(SON&&!ERK)yaz(SON)}});
  d.addEventListener('click',function(e){if(acikMi()&&!k.contains(e.target))kapat()});
  d.addEventListener('keydown',function(e){
    if(e.key!=='Escape'||e.defaultPrevented)return;
    /* Faz 6 (WCAG 1.4.13): fare üstünde ya da klavye odağında görünen balon Esc ile gizlenir; odak ve fare yerinde kalır.
       Fare çıkınca, odak gidince ya da hapa tıklanınca gizleme kalkar */
    if(!acikMi()){var g=false;try{g=k.matches(':hover')||p.matches(':focus-visible')}catch(x){}
      if(g&&!k.classList.contains('balon-kapali')){e.preventDefault();k.classList.add('balon-kapali')}return}
    var a=d.activeElement,ic=!a||a===d.body||!a.isConnected||k.contains(a);
    e.preventDefault();kapat();k.classList.add('balon-kapali');if(ic)p.focus();
  });
  function balonAc(){k.classList.remove('balon-kapali')}
  k.addEventListener('mouseleave',balonAc);p.addEventListener('blur',balonAc);p.addEventListener('click',balonAc);
  /* doğrulayıcı K3: balon metnine tıklamak (relatedTarget null) balonu kapatmasın; odak dışarı geçince kapanır, dış tıklamayı document click kapatır */
  k.addEventListener('focusout',function(){setTimeout(function(){var a=d.activeElement;if(a&&a!==d.body&&!k.contains(a))kapat()},0)});
}
/* L12: ayYenile okuma API'si (studyo-kabuk.js plan duvarının "Yenilenme" hücresi aynı tarihi yazar) */
var TZ=null,SOR=!KABUK&&(!!p||!!(window.smcHakCb&&window.smcHakCb.length));
var H=window.smcHak={yaz:yaz,ayYenile:ayYenile,son:null,hazir:false,tazele:tazele,av:av,aivideo:null,avpt:avpt,ku:ku,kutuphane:null,ed:ed,editor:null,vp:vp,viralpro:null};
/* AI Video F5: menüdeki AI Video bağlantısı (a.st-link[data-aivideo], statikte hidden) yalnız /gen/quota yanıtı aivideo:true taşırsa
   görünür (sunucu bayrağı AIVIDEO_ENABLED: "" yalnız yönetici, "6" gibi virgüllü kullanıcı id listesi, "1" herkes). Son açık durum
   sessionStorage smc-aivideo'da: sayfa geçişinde bağlantı yanıtı beklemeden görünür, yanıt kapalı derse gizlenir. Hata (r null)
   görünürlüğü değiştirmez. Stüdyo sayfalarında studyo-kabuk.js çağırır. Olay: document 'smc:aivideo' {acik:true|false|null,kalan}. */
var AVK='smc-aivideo';
function avLink(acik){[].forEach.call(d.querySelectorAll('.st-rail a.st-link[data-aivideo]'),function(a){a.hidden=!acik&&a.getAttribute('aria-current')!=='page'})} /* kendi sayfasında menüdeki yer kaybolmasın */
/* F18-2 Videoya çevir: [data-avpt] öğeleri yalnız /gen/quota aivideo_posttan:true iken görünür; son durum sessionStorage smc-avpt'de
   (sonradan çizilen düğme smcHak.avpt() ile okur). Hata (r null) durumu değiştirmez */
var AVPT='smc-avpt',avptAcik=false;try{avptAcik=sessionStorage.getItem(AVPT)==='1'}catch(e){}
function avpt(){return avptAcik}
function avptYaz(){[].forEach.call(d.querySelectorAll('[data-avpt]'),function(x){x.hidden=!avptAcik})}
function av(r){CEVAP=true;var acik=r&&typeof r==='object'?r.aivideo===true:null,k=acik&&r.aivideo_kalan&&typeof r.aivideo_kalan==='object'?r.aivideo_kalan:null;
  if(acik!==null){avLink(acik);try{if(acik)sessionStorage.setItem(AVK,'1');else sessionStorage.removeItem(AVK)}catch(e){}
    avptAcik=acik&&r.aivideo_posttan===true;try{if(avptAcik)sessionStorage.setItem(AVPT,'1');else sessionStorage.removeItem(AVPT)}catch(e){}avptYaz()}
  H.aivideo={acik:acik,kalan:k};try{d.dispatchEvent(new CustomEvent('smc:aivideo',{detail:H.aivideo}))}catch(e){}if(typeof H.ku==='function')H.ku(r)}
/* K2 Kütüphane: menüdeki [data-kutuphane] bağlantısı /gen/quota kutuphane:true iken görünür (av() ile aynı desen);
   S fazı: kutuphane_kilit:true (bayrak açık, plan Basic/deneme) iken de görünür, adının yanında "Pro" rozeti (proRozet).
   Son durum sessionStorage smc-kutuphane'de: '1' açık, 'k' kilitli (okuyanlar ==='1' bakar, 'k' kapalı sayılır).
   Hata (r null) görünürlüğü değiştirmez. Olay: document 'smc:kutuphane' {acik,kilit}. */
var KUK='smc-kutuphane';
/* kilitli öğe: .st-link-ad içine ck-rozet (dar rayda ad ile birlikte gizlenir); ad + ipucu "· Pro'da var" alır, kilit kalkınca geri döner */
function proRozet(a,on){if(!a||typeof a.querySelector!=='function')return;var r=a.querySelector('[data-pro-rozet]'),m=a.querySelector('.st-link-ad');
  if(a._smcAd==null)a._smcAd=a.getAttribute('aria-label')||'';
  if(on&&!r&&m){r=d.createElement('span');r.className='ck-rozet ck-rozet--bilgi';r.setAttribute('data-pro-rozet','');r.setAttribute('aria-hidden','true');r.textContent='Pro';m.appendChild(d.createTextNode(' '));m.appendChild(r)}
  else if(!on&&r){var o=r.previousSibling;if(o&&o.nodeType===3)o.parentNode.removeChild(o);r.parentNode.removeChild(r)}
  if(!a._smcAd)return;var ad=a._smcAd+(on?T(' · Pro’da var',' · Available on Pro'):'');a.setAttribute('aria-label',ad);a.setAttribute('data-ipucu',ad)}
function kuLink(acik,kilit){[].forEach.call(d.querySelectorAll('.st-rail a.st-link[data-kutuphane]'),function(a){a.hidden=!acik&&!kilit&&a.getAttribute('aria-current')!=='page';proRozet(a,!acik&&!!kilit)})}
function ku(r){var o=!!r&&typeof r==='object',acik=o?r.kutuphane===true:null,kilit=o&&!acik&&r.kutuphane_kilit===true;
  if(acik!==null){kuLink(acik,kilit);try{if(acik)sessionStorage.setItem(KUK,'1');else if(kilit)sessionStorage.setItem(KUK,'k');else sessionStorage.removeItem(KUK)}catch(e){}}
  H.kutuphane={acik:acik,kilit:kilit};try{d.dispatchEvent(new CustomEvent('smc:kutuphane',{detail:H.kutuphane}))}catch(e){}if(typeof H.ed==='function')H.ed(r)}
/* E1a Editör: menüdeki [data-editor] bağlantısı yalnız /gen/quota editor:true iken görünür (ku() ile aynı desen);
   S fazı: editor_kilit:true iken de görünür + "Pro" rozeti. Son durum sessionStorage smc-editor'da ('1' açık, 'k' kilitli).
   E1r: AI Video ile Editör ayrı ürün, menüde ayrı öğe; Editör bağlantısı hep /editor'a gider (E1'in /ai-video yedeği kalktı).
   Hata (r null) görünürlüğü değiştirmez. Olay: document 'smc:editor' {acik,kilit}. */
var EDK='smc-editor';
function edLink(acik,kilit){[].forEach.call(d.querySelectorAll('.st-rail a.st-link[data-editor]'),function(a){a.hidden=!acik&&!kilit&&a.getAttribute('aria-current')!=='page';proRozet(a,!acik&&!!kilit)})}
function ed(r){var o=!!r&&typeof r==='object',acik=o?r.editor===true:null,kilit=o&&!acik&&r.editor_kilit===true;
  if(acik!==null){edLink(acik,kilit);try{if(acik)sessionStorage.setItem(EDK,'1');else if(kilit)sessionStorage.setItem(EDK,'k');else sessionStorage.removeItem(EDK)}catch(e){}}
  H.editor={acik:acik,kilit:kilit};try{d.dispatchEvent(new CustomEvent('smc:editor',{detail:H.editor}))}catch(e){}if(typeof H.vp==='function')H.vp(r)}
/* E1 Viral Pro: [data-viralpro] öğeleri (/ai-video sekme şeridi) yalnız /gen/quota aivideo_pro alanı varken görünür (sunucu alanı yalnız
   proGorunur iken ekler; ed() ile aynı desen). Son durum sessionStorage smc-viralpro'da ('1'): /ai-video, Pro betiğini
   yüklemeden sekmeyi doğru gösterir. Hata (r null) görünürlüğü değiştirmez. Olay: document 'smc:viralpro' {acik}.
   AX19: son bilinen Pro durumu localStorage smc-viralpro'da da tutulur (yalnız '1' bayrağı; kişisel veri yok; çıkışta, oturum bitince ve
   hesap değişince YEREL_TAM siler). Yeni sekmede oturum ipucu yokken bu bayrak + oturum varsa şerit iskelet kipinde açılır (vpOn:
   [data-vp-on] + inert + aria-hidden; aivideo.css içeriği iskelete çevirir): gerçek şeridin yerini her dilde ve genişlikte birebir tutar,
   Pro işlevi tıklanamaz. Yanıt (hata dahil) kipi kaldırır: Pro varsa şerit açılır, yoksa gizlenir ve bayrak silinir. */
var VPK='smc-viralpro';
function vpLink(acik){[].forEach.call(d.querySelectorAll('[data-viralpro]'),function(a){a.hidden=!acik&&a.getAttribute('aria-current')!=='page'})}
function vpOn(on){[].forEach.call(d.querySelectorAll('[data-viralpro]'),function(a){if(on){a.setAttribute('data-vp-on','');a.setAttribute('aria-hidden','true');a.setAttribute('inert','');a.hidden=false}
  else if(a.hasAttribute('data-vp-on')){a.removeAttribute('data-vp-on');a.removeAttribute('aria-hidden');a.removeAttribute('inert');a.hidden=true}})}
function vp(r){var acik=r&&typeof r==='object'?!!r.aivideo_pro&&typeof r.aivideo_pro==='object':null;vpOn(false);
  if(acik!==null){vpLink(acik);try{if(acik)sessionStorage.setItem(VPK,'1');else sessionStorage.removeItem(VPK)}catch(e){}try{if(acik)localStorage.setItem(VPK,'1');else localStorage.removeItem(VPK)}catch(e){}}
  H.viralpro={acik:acik};try{d.dispatchEvent(new CustomEvent('smc:viralpro',{detail:H.viralpro}))}catch(e){}}
try{if(sessionStorage.getItem(AVK)==='1')avLink(true)}catch(e){}
try{var kv=sessionStorage.getItem(KUK);if(kv==='1'||kv==='k')kuLink(kv==='1',kv==='k')}catch(e){}
try{var ev=sessionStorage.getItem(EDK);if(ev==='1'||ev==='k')edLink(ev==='1',ev==='k')}catch(e){}
try{if(sessionStorage.getItem(VPK)==='1'&&sessionStorage.getItem(AVK)==='1')vpLink(true)}catch(e){} /* ikisi birden ister (AX19 öncesi çıkış smc-viralpro'yu silmiyordu; bayat tek anahtar şerit açmaz) */
try{if(!(sessionStorage.getItem(VPK)==='1'&&sessionStorage.getItem(AVK)==='1')&&localStorage.getItem(VPK)==='1'&&tok())vpOn(true)}catch(e){} /* AX19: yeni sekme, yalnız yer tutar */
/* kaux4 (VE-1 adım 3): hak kendiliğinden yenilendiğinde (günlük reset_at, aylık hakta ayın 1'i 00:00 İstanbul) hap bir kez tazelenir
   (smcHak.tazele: hesap sayfasında tek /gen/quota, Stüdyo'da quotaSor/hakHafif; duvar hak gelince kapanır). Zamanlayıcı yalnız o an
   hapı değiştirecekse kurulur: günlük an, günlük sınır aylık kalandan darken ve bugün kullanılmışken (kalan < cap; kalan 0 ama aylık hak
   duruyor dahil; yöneticide kalan 0) ve misafirde; aylık an, sayılı aylık planda (deneme ve yönetici hariç). Her çizimde yeniden hesaplanır, aynı an için tek zamanlayıcı; tetiklenen an yeniden kurulmaz (sunucu saati
   gerideyse döngü yok). An geçmişse ya da ~23 günden uzaksa (2e9 ms, setTimeout sınırı) kurulmaz. Herkes aynı saniyede sormasın diye 1–15 sn yayılır. Sekme gizliyken
   tetiklenirse istek görünür olunca atılır; uykudan dönüşte (zamanlayıcı gecikir) görünür olunca an geçmişse hemen sorulur. Örnek kipte ve
   api-base yokken kurulmaz. */
var ZM=0,ZH=0,ZB=0,ZBEK=false;
function ayBasi(){var n=new Date(Date.now()+108e5);return Date.UTC(n.getUTCFullYear(),n.getUTCMonth()+1,1)-108e5}
function hedefAl(st){
  if(!st||st.giris||st.dBitti||st.bel||typeof st.left!=='number'||!st.plan||st.sc==='yakinda'||st.sc==='kapasite')return 0;
  var L=st.left,a=st.plan!=='anon'?ayAl(st.ay,st.tur):null,g=Date.parse(st.reset||''),h=0,m;
  if(isFinite(g)&&(st.plan==='anon'||(a&&!a.yon?L<a.kalan&&L<st.cap:L<=0)))h=g;
  if(a&&!a.yon&&st.plan!=='demo'&&a.limit>0&&!sinirsiz(a.limit)){m=ayBasi();if(!h||m<h)h=m}
  return h}
function zamanTetik(){ZM=0;ZB=ZH;ZH=0;if(d.visibilityState==='hidden'){ZBEK=true;return}H.tazele()}
function zamanla(st){
  if(ORNEK||!API)return;
  var h=hedefAl(st),now=Date.now();
  if(h&&h===ZH)return;
  if(ZM){clearTimeout(ZM);ZM=0}ZH=0;
  if(!h||h===ZB||h<=now+1000||h-now>2e9)return;
  ZH=h;ZM=setTimeout(zamanTetik,h-now+1000+Math.floor(Math.random()*14000))}
if(typeof d.addEventListener==='function')d.addEventListener('visibilitychange',function(){
  if(d.visibilityState==='hidden')return;
  if(ZBEK){ZBEK=false;H.tazele();return}
  if(ZH&&Date.now()>=ZH){clearTimeout(ZM);zamanTetik()}});
/* AX17: ilk çizim beklerken hap iskelet (statik "Hak" yazısı görünmez); yanıt gelince yaz() yerine koyar */
if(p&&y&&!SON){y.textContent=YUK;bekleCiz(true)}
/* stüdyo sayfası: çizim ve /gen/quota studyo-kabuk.js'te */
if(KABUK)erkenCiz();
if(KABUK)return;
/* kaux8d: stüdyo sayfasında hapın İLK değeri, kabuk betiği inmeden açılış yanıtından (giris-kapisi.js smcHakIstek.ilk, data-erken "paylas"; ek istek yok).
   Çizim kabukla aynı işlev (durumAl → yaz), tür kabuğun AY_TUR kuralıyla aynı: Görsel, Video ve araç sayfalarında video_gorsel, ötekilerde
   linkedin_blog (AI Video kendi akışında, erken çizilmez). Yalnız kalan hak varken çizer: misafir, deneme bitti ve hak bitti görünümü
   duvarla birlikte kabuğundur. Hata, geç yanıt (10 sn), değişen belirteç ya da kabuğun önce davranması: hiçbir şey yazılmaz. BIL geri alınır:
   kabuk hakkı okuyamazsa hap önceki gibi gizlenir */
function erkenCiz(){
  var I=window.smcHakIstek,b=d.body,t,sf,an=Date.now(),s=null;
  if(!p||!y||!b||!I||typeof I.ilk!=='function')return;
  t=tok();sf=b.getAttribute('data-studyo')||'';if(!t||sf==='aivideo')return;
  try{s=I.ilk(t)}catch(e){}
  if(s)s.then(function(r){
    if(CEVAP||!r||r.ok===false||typeof r.left!=='number'||Date.now()-an>10000||tok()!==t)return;
    var st=durumAl(r,sf==='gorsel'||sf==='video'||b.hasAttribute('data-arac')?'video_gorsel':'linkedin_blog');
    if(st.giris||st.dBitti||st.sc||!st.plan||st.plan==='anon'||!(st.left>0))return;
    yaz(st);ERK=t;BIL=false}).then(null,function(){})}
function bitir(r){CEVAP=true;H.son=r||null;H.hazir=true;yaz(durumAl(r));av(r);var q=window.smcHakCb;window.smcHakCb={push:function(f){try{f(H.son)}catch(e){}}};
  if(q&&q.length)q.forEach(function(f){try{f(H.son)}catch(e){}});try{d.dispatchEvent(new CustomEvent('smc:hak',{detail:H.son}))}catch(e){}}
if(!SOR)return;
/* kaux4 (VE-9): api-base yoksa (ve yerel örnek kip değilse) hap görünmez (kaux3: yer tutar), istek atılmaz; bekleyen sayfa betikleri boş yanıtla çağrılır */
if(!API&&!ORNEK){bitir(null);return}
var ORNEK_R={plan:'basic',left:7,cap:20,scope:'plan',month:{linkedin_blog:{limit:8,used:1},video_gorsel:{limit:2,used:0}},seslendirme:{limit:1,used:0,ek:0,kalan:1}};
if(ORNEK){bitir(ORNEK_R);return}
tazele();
/* kaux3 (HI-4): açılıştaki (ya da sonraki) sorgu hak bilgisi vermediyse (bitir(null): ağ, 5xx, zaman aşımı) bağlantı gelince (online) bir kez
   smcHak.tazele (kaux2 çekirdeği; ikinci istek yolu yok). Sorgu sürerken ya da bilinen değer varken istek yok. Stüdyo sayfalarında
   studyo-kabuk.js kendi online dinleyicisiyle sorar. */
try{window.addEventListener('online',function(){if(H.hazir&&!H.son&&!TZ)tazele()})}catch(e){}
function tok(){var r=null;[function(){return sessionStorage},function(){return localStorage}].some(function(f){try{var v=f().getItem('smc-oturum'),t=v;if(v&&v.charAt(0)==='{'){try{t=JSON.parse(v).token}catch(e){t=null}}if(typeof t==='string'&&/^[A-Za-z0-9_-]{43}$/.test(t)){r=t;return true}}catch(e){}return false});return r}
/* kaux8c: kapısı olmayan sayfanın (hesap/admin.html) kimlik kuralı giris-kapisi.js anon() ile aynı: 'smc-anon' geçerli UUID ise o; değilse üretilip aynı anahtara
   yazılır (sunucu UUID ister, boş kimlik 400 bad_input). Depo yazılamazsa sayfa boyunca aynı değer. YED ilk değersiz bildirilir (SORULDU ile aynı neden) */
var YED;
function uuid(){try{if(crypto.randomUUID)return crypto.randomUUID()}catch(e){}var a=new Uint8Array(16);crypto.getRandomValues(a);a[6]=a[6]&15|64;a[8]=a[8]&63|128;var x=Array.prototype.map.call(a,function(b){return(256+b).toString(16).slice(1)}).join('');return x.slice(0,8)+'-'+x.slice(8,12)+'-'+x.slice(12,16)+'-'+x.slice(16,20)+'-'+x.slice(20)}
function anon(){var a='';try{a=localStorage.getItem('smc-anon')||''}catch(e){a=''}
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(a)){try{a=YED||(YED=uuid())}catch(e){return ''}try{localStorage.setItem('smc-anon',a)}catch(e){}}return a}
/* kaux8 (HI-1b): giris-kapisi.js'in <head>'de başlattığı söz (window.smcOnIstek[k]); tek kullanımlık, smc-hesap.js onAl ile aynı kural:
   alınca anahtar, ikisi de alınınca nesne silinir; belirteç ya da gövde tutmazsa söz iptal edilir, istek bugünkü gibi buradan atılır */
function onAl(k,tok,govde){var o=window.smcOnIstek,s=o&&o[k];if(!o||typeof o!=='object')return null;
  try{delete o[k]}catch(e){o[k]=undefined}if(!o.me&&!o.quota){try{delete window.smcOnIstek}catch(e){window.smcOnIstek=undefined}}
  if(!s||!s.p||typeof s.ayni!=='function')return null;if(!s.ayni(tok,govde)){try{s.iptal()}catch(e){}return null}return s}
/* tek /gen/quota; belirteç her çağrıda yeniden okunur (dönüşte güncel oturum). Hata, zaman aşımı ya da ok:false → null.
   kaux8: yalnız ilk sorgu (açılış) giris-kapisi.js'in erken sözünü alır; tazeleme (bfcache, sekme, online, reset_at) hep yeni istek.
   Süre (10 sn) ve yanıt işleme aynı; süre dolunca sözün isteği de iptal edilir. SORULDU ilk değersiz bildirilir: ilk sor() bu satırdan
   önce (yukarıdaki tazele()) çalışır, atama onu geri almamalı. */
var SORULDU;
/* kaux8b: gövde ve seçenekler giris-kapisi.js'ten (window.smcHakIstek; Stüdyo kabuğuyla ortak). Kapısı olmayan tek sayfada (hesap/admin.html) kaynak yok: aynı biçim burada kurulur */
function hakIstek(t){if(typeof window.smcHakIstek==='function')return window.smcHakIstek(t);
  var g=JSON.stringify({anon:anon()}),h={'Content-Type':'application/json'};if(t)h.Authorization='Bearer '+t;return {govde:g,secenek:{method:'POST',headers:h,body:g,credentials:'omit',cache:'no-store'}}}
function sor(){var t=tok(),q=hakIstek(t),o=q.secenek,on=SORULDU?null:onAl('quota',t,q.govde);SORULDU=true;
  var ctl=typeof AbortController==='function'?new AbortController():null,z=ctl?setTimeout(function(){ctl.abort();if(on)on.iptal()},10000):0;if(ctl)o.signal=ctl.signal;
  return (on?on.p:fetch(API+'/gen/quota',o))
    .then(function(r){return r.ok?r.json():null}).then(function(r){return r&&r.ok!==false?r:null},function(){return null})
    .then(function(r){if(z)clearTimeout(z);return r})}
function tazele(){
  if(TZ)return TZ;
  if(KABUK){var f=window.smcKabukHak,s=null;try{s=typeof f==='function'?f():null}catch(e){}
    TZ=Promise.resolve(s).then(function(){TZ=null;return null},function(){TZ=null;return null});return TZ}
  if(!SOR||!API&&!ORNEK)return Promise.resolve(null);
  if(ORNEK){bitir(ORNEK_R);return Promise.resolve(H.son)}
  TZ=sor().then(function(r){TZ=null;if(r||!H.son)bitir(r);return H.son});return TZ}
})();
