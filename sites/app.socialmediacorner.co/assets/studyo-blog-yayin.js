/* Stüdyo · Blog "Yayınla / Paylaş" kartı (09.12). Yalnız /blog ve /en/blog: studyo-blog.js'in köprüsünü (S.blogKopru) okur,
   yazı hazırken kartı .bl-duzen'in ardında (SEO kartından sonra) kurar; .bl-duzen yoksa .bl-ana içinde .bl-dok'tan sonra (sticky .bl-dok pointer-events:none, içine konmaz).
   Kanallar: Web sitesi (otomatik; Otomatik blog’da bağlı CMS sitesine POST /app/cms/:id/push, taslak ya da yayın, şimdi ya da planlı),
   LinkedIn (hızlı paylaş: başlık + açıklama kopyalanır, paylaşım sayfası yeni sekmede açılır), Instagram görseli (/gorsel?konu=).
   GET /app/cms kart ilk görünür olduğunda ve oturum varsa bir kez okunur; hata olursa "Tekrar dene". Yardımcılar
   studyo-kurgu-yayin.js'ten kopyalanıp uyarlandı (o dosya değişmez). Satır içi stil ve innerHTML yok; dış adres LinkedIn paylaşım sayfası.
   byux4: başarılı gönderim yerelde kaydedilir (studyo-blog-gonderim); aynı taslak aynı siteye gitmişse düğme "Gönderildi", değişiklikte yeniden gönderim sorulur.
   byux4 inceleme: saat girdisi durumu yeniler; görsel adresinin boyut sorgusu özete girmez; saati geçmiş plan "Şimdi" sayılır; geri kurulan cümle duyurulmaz;
   onaylanmış gönderimin yeniden denemesi bir daha sormaz; site değişince sonuç alanı o sitenin kaydını gösterir; kayıt anahtarında başlık değil özeti.
   byux7: başlık SEO kartında düzenlenebilir. Gönderim kaydının ve kartın anahtarı üretimin önerdiği başlıktır (köprü kimlik; yoksa başlık): düzenleme
   "Gönderildi" kaydını kaybettirmez, gönderilmiş yazıyı yeniden göndermek yine sorulur. Düzenlenmiş başlık içerik özetine girer (düğme yeniden açılır);
   düzenlenmemişse özet eskisiyle bayt bayt aynı. Başlık ya da açıklama değişince bayat LinkedIn kutusu ve hata satırı kalkar.
   byux7 inceleme: boş başlıkta kendi cümlesi + odak başlık alanına; gönderimden sonra içerik değiştiyse başarı satırının altında "henüz gitmedi" notu. */
(function(){'use strict';
var S=window.Studyo,k=S&&S.blogKopru,d=document;if(!k||!S.el||!S.T)return;
var ana=d.querySelector('.bl-sayfa .bl-ana');if(!ana)return;
var T=S.T,el=S.el,EN=/^en\b/i.test(d.documentElement.getAttribute('lang')||'');
var mt=d.querySelector('meta[name="api-base"]');
var API=((mt&&mt.getAttribute('content'))||'').trim().replace(/\/+$/,'');
var OTO=EN?'/en/blog-autopilot':'/blog-otomatik',PRO_BAG=(EN?'/en/pricing':'/fiyatlar')+'#pl-pro',HESAP=EN?'/en/hesap/settings':'/hesap/ayarlar',
  GIRIS=EN?'/en/hesap/login?r=%2Fen%2Fblog':'/hesap/giris?r=%2Fblog',GORSEL=EN?'/en/visual':'/gorsel',
  LI_URL='https://www.linkedin.com/feed/?shareActive=true',LI_MAX=3000,UZAK=30*86400000,SEND=['aktif','duraklatildi','hata'];
var DOGRULA=T('Önce e-posta adresini doğrula. Doğrulama e-postasını Hesap sayfasından yeniden gönderebilirsin.','Please verify your email first. You can resend the verification email from your Account page.');
var IK={yukle:'M12 20V9m-5 5 5-5 5 5M5 4h14',aciklama:'M5 5h14v10H9l-4 4z',gonder:'M4 12h12m-5-5 5 5-5 5M20 5v14',
  uyari:'M12 9v4M12 17h.01M10.3 3.9L2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',tamam:'M5 12.5l4.5 4.5L19 7'};

function ikon(ad){
  var ns='http://www.w3.org/2000/svg',s=d.createElementNS(ns,'svg'),p=d.createElementNS(ns,'path');
  s.setAttribute('class','ikon');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');
  p.setAttribute('d',IK[ad]||IK.yukle);s.appendChild(p);return s;
}
function dugme(cls,ik,metin){var b=el('button','btn '+cls);b.type='button';if(ik)b.appendChild(ikon(ik));b.appendChild(el('span',null,metin));return b}
function pasif(b,x){if(x)b.setAttribute('aria-disabled','true');else b.removeAttribute('aria-disabled')}
function pasifMi(b){return b.getAttribute('aria-disabled')==='true'}
function yeniSekme(a){a.target='_blank';a.rel='noopener';a.appendChild(el('span','sr',T(' (yeni sekmede açılır)',' (opens in a new tab)')));return a}

/* ---- oturum + API (studyo-kurgu-yayin.js ile aynı kalıp) ---- */
function oturum(){
  if(S.oturumJeton){try{return S.oturumJeton()}catch(_o){return null}}
  var depolar=[];try{depolar.push(window.sessionStorage)}catch(_o){}try{depolar.push(window.localStorage)}catch(_o){}
  for(var i=0;i<depolar.length;i++){
    var v=null;try{v=depolar[i]&&depolar[i].getItem('smc-oturum')}catch(_o){v=null}
    if(!v)continue;var t=v;
    if(v.charAt(0)==='{'){try{t=JSON.parse(v).token}catch(_o){t=null}}
    if(typeof t==='string'&&/^[A-Za-z0-9_-]{43}$/.test(t))return t;
  }
  return null;
}
/* rid: sunucu UUID ister (cms.js RID); randomUUID yoksa getRandomValues ile v4 */
function rastgeleRid(){
  try{if(window.crypto&&typeof crypto.randomUUID==='function')return crypto.randomUUID()}catch(_u){}
  var b=new Uint8Array(16);crypto.getRandomValues(b);b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;
  var h=[];for(var i=0;i<16;i++)h.push((b[i]+256).toString(16).slice(1));
  return h.slice(0,4).join('')+'-'+h.slice(4,6).join('')+'-'+h.slice(6,8).join('')+'-'+h.slice(8,10).join('')+'-'+h.slice(10).join('');
}
function cevapOku(r){
  return r.text().then(function(tx){var v=null;try{v=tx?JSON.parse(tx):null}catch(_j){v=null}
    if(!v||typeof v!=='object')v={ok:false,error:r.ok?'json':'server'};return {status:r.status,data:v}});
}
function ag(){return {status:0,data:{ok:false,error:'network'}}}
function api(method,yol,govde){
  if(!API||!window.fetch)return Promise.resolve(ag());
  var t=oturum();if(!t)return Promise.resolve({status:401,data:{ok:false,error:'auth'}});
  var opt={method:method,headers:{Authorization:'Bearer '+t},credentials:'omit',cache:'no-store'};
  if(method!=='GET'){opt.headers['Content-Type']='application/json';opt.body=JSON.stringify(govde||{})}
  return fetch(API+yol,opt).then(cevapOku,ag);
}
function hataKodu(y){var k0=y&&y.data&&y.data.error;if(k0)return String(k0);if(y&&y.status===401)return 'auth';if(y&&y.status===503)return 'not_ready';return 'server'}
var HATA={
  plan_required:T('Web sitesine gönderim Pro planda. Planını yükselttikten sonra yeniden dene.','Sending to your website is on the Pro plan. Upgrade your plan, then try again.'),
  email_unverified:DOGRULA,
  site_state:T('Bu site şu an gönderime hazır değil (bağlantı bekliyor ya da kaldırılmış). Otomatik blog’da sitenin durumuna bak.','This site is not ready to receive posts right now (waiting for connection or removed). Check the site status in Blog autopilot.'),
  not_found:T('Bu site bulunamadı. Kaldırılmış olabilir; Otomatik blog’da kontrol et.','This site was not found. It may have been removed; check Blog autopilot.'),
  daily_limit:T('Günlük gönderim sınırı doldu. Yarın yeniden dene.','The daily sending limit is reached. Try again tomorrow.'),
  bad_input:T('Yazı gönderilemedi: başlık ya da metin geçersiz. Yazıyı yeniden oluşturup dene.','The post could not be sent: the title or text is invalid. Create the post again and retry.'),
  at:T('Gün ve saat geçmiş ya da 30 günden uzak. Yeni bir gün ve saat seç.','The day and time is in the past or more than 30 days away. Pick a new day and time.'),
  markdown:T('Yazı sitene gönderilemeyecek kadar uzun ya da boş.','The post is too long or empty to send to your site.'),
  title:T('Yazının başlığı boş ya da 300 karakterden uzun.','The post title is empty or longer than 300 characters.'),
  auth:T('Oturumun kapanmış. Yeniden giriş yap.','Your session has ended. Sign in again.'),
  not_ready:T('Web sitesine gönderim henüz açık değil.','Sending to your website is not open yet.'),
  network:T('Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.','Could not connect. Check your connection and try again.')
};
function hataMetni(kod,durum){
  var t=HATA[kod]||T('Bir sorun oldu. Biraz sonra yeniden dene.','Something went wrong. Try again in a moment.'),H=window.ckHata;
  if(H&&H.metinKod&&!HATA[kod]&&durum===429)return H.metinKod(429,t);
  return H&&H.metin&&!HATA[kod]&&durum>=500?H.metin(durum,t):t;
}
function bag(href,metin){var a=el('a','bl-yy-bag',metin);a.href=href;return a}
/* Hataya göre yol bağlantısı (Pro / hesap / giriş / Otomatik blog) */
function yolBag(kod){
  if(kod==='plan_required')return bag(PRO_BAG,T('Pro’ya geç','Upgrade to Pro'));
  if(kod==='email_unverified')return bag(HESAP,T('Hesap sayfası','Account page'));
  if(kod==='auth')return bag(GIRIS,T('Giriş yap','Sign in'));
  if(kod==='site_state'||kod==='not_found')return bag(OTO,T('Otomatik blog’u aç','Open Blog autopilot'));
  return null;
}
function uzunluk(s){return Array.from(String(s||'')).length}
function p2(n){return (n<10?'0':'')+n}
function yerelDeger(ms){var t=new Date(ms);return t.getFullYear()+'-'+p2(t.getMonth()+1)+'-'+p2(t.getDate())+'T'+p2(t.getHours())+':'+p2(t.getMinutes())}
function yerelOku(v){
  var m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(v||''));if(!m)return NaN;
  return new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5]).getTime();
}
function tarihYaz(ms){try{return new Date(ms).toLocaleString(EN?'en-GB':'tr-TR',{dateStyle:'medium',timeStyle:'short'})}catch(_t){return new Date(ms).toISOString()}}
function baslikNorm(x){var b=String(x||'').replace(/\s+/g,' ').trim().slice(0,300);if(/[\ud800-\udbff]$/.test(b))b=b.slice(0,-1);return b}
function baslikAl(){return baslikNorm(k.baslik())}
function kimlikAl(){return typeof k.kimlik==='function'?baslikNorm(k.kimlik()):baslikAl()}
function liMetin(){var b=String(k.baslik()||'').trim(),m=String(k.meta()||'').trim();return b&&m?b+'\n\n'+m:(b||m)}
function host(u){try{return new URL(String(u||'')).hostname}catch(_h){return ''}}
/* byux11: Google önizlemesindeki adres seçili sitenin host'u olur (köprü alanAdi); site yoksa / liste hazır değilse null = örnek alan adı. Yalnız görsel */
/* byux11 inceleme 3: Türkçe karakterli alan adı önizlemede punycode (xn--) değil yazıldığı gibi görünür; ham metin URL'nin çözdüğü host'la aynı değilse URL'ninki kalır */
function gorHost(u){
  var h=host(u);if(!h||h.indexOf('xn--')<0)return h;
  var m=/^[a-z][a-z0-9+.-]*:\/\/(?:[^\/?#@]*@)?([^\/?#:\s]+)/i.exec(String(u||'').trim()),r=m?m[1].replace(/İ/g,'i').toLocaleLowerCase('en-US'):'';
  return r&&host('https://'+r)===h?r:h;
}
function alanAdiYaz(){
  var si=webD==='hazir'?seciliSite():null,h=(si&&gorHost(si.s.base_url))||null;
  if(k.alanAdi===h)return;k.alanAdi=h;
  if(typeof k.alanAdiYenile==='function')try{k.alanAdiYenile()}catch(_a){}
}
/* sitenin dili İngilizce mi (lang yoksa sayfa dili); künye ve dil uyarısı buna göre */
function siteEN(s){var l=s&&s.lang;return l==='en'||l==='tr'?l==='en':EN}

/* ---- kart ---- */
var on='bl-yy-';
var kart=el('section','bl-yayin');kart.id='bl-yayin';kart.hidden=true;kart.setAttribute('aria-labelledby',on+'h');
var ust=el('div','bl-yy-ust'),rozet=el('span','bl-yy-rozet');rozet.appendChild(ikon('yukle'));ust.appendChild(rozet);
var h=el('h3','bl-yy-baslik',T('Yayınla / Paylaş','Publish / Share'));h.id=on+'h';h.tabIndex=-1;ust.appendChild(h);kart.appendChild(ust);
kart.appendChild(el('p','ipucu bl-yy-giris',T('Yazıyı bağlı web sitene taslak ya da yayın olarak gönder; LinkedIn için kısa paylaşım metnini kopyala ya da Instagram görseli hazırla.',
  'Send the post to your connected website as a draft or published post; copy a short LinkedIn share text, or make an Instagram visual.')));
var form=el('div','bl-yy-form');kart.appendChild(form);

function radyo(sira,ad,deger,metin,secili){
  var s=el('span','cip'),i=el('input');i.type='radio';i.name=on+ad;i.value=deger;i.id=on+ad+'-'+deger;i.checked=!!secili;
  var l=el('label',null,metin);l.htmlFor=i.id;s.appendChild(i);s.appendChild(l);sira.appendChild(s);return i;
}
function grupSira(fs,id,metin){
  var p=el('p','bl-yy-grup',metin);p.id=on+id;fs.appendChild(p);
  var s=el('div','cip-sira');s.setAttribute('role','group');s.setAttribute('aria-labelledby',p.id);fs.appendChild(s);return {p:p,s:s};
}
/* kanallar: üstte otomatik (Web sitesi), altta hızlı paylaş (LinkedIn, Instagram görseli) */
var kf=el('fieldset','cipler bl-yy-kanal');kf.appendChild(el('legend',null,T('Kanallar','Channels')));
var gOto=grupSira(kf,'g-oto',T('Otomatik','Automatic')),gHz=grupSira(kf,'g-hz',T('Hızlı paylaş','Quick share'));
var kWeb=radyo(gOto.s,'kanal','web',T('Web sitesi','Website'),true);
var kLi=radyo(gHz.s,'kanal','linkedin','LinkedIn',false);
var kIg=radyo(gHz.s,'kanal','instagram',T('Instagram görseli','Instagram visual'),false);
form.appendChild(kf);

/* Web sitesi seçenekleri */
var web=el('div','bl-yy-web');form.appendChild(web);
var sf=el('fieldset','cipler bl-yy-site');sf.appendChild(el('legend',null,T('Site','Site')));
var bekleP=el('p','ipucu bl-yy-yukleniyor',T('Bağlı siteler okunuyor…','Reading your connected sites…'));sf.appendChild(bekleP);
var ss=el('div','cip-sira');sf.appendChild(ss);
/* byux1 (E4-5): seçili sitenin dili (GET /app/cms lang) yazının dilinden (sayfa dili) farklıysa engellemeyen kit uyarısı */
/* role=status yok: uyarı seçili sitenin radyosuna aria-describedby ile bağlanır, kalıcı bağlam olarak okunur */
var dilUy=el('div','ck-uyari ck-uyari--uyari cipler-ara bl-yy-dil');dilUy.id=on+'dil';dilUy.hidden=true;
var dilP=el('p','ck-uyari__metin'),dilG=el('div','ck-uyari__govde');dilG.appendChild(dilP);dilUy.appendChild(dilG);sf.appendChild(dilUy);
var sNot=el('p','ipucu bl-yy-site-not');sNot.hidden=true;sf.appendChild(sNot);
web.appendChild(sf);
var bf=el('fieldset','cipler bl-yy-bicim');bf.appendChild(el('legend',null,T('Nasıl gönderilsin?','How should it be sent?')));
var bs=el('div','cip-sira');bf.appendChild(bs);
var bTaslak=radyo(bs,'bicim','draft',T('Taslak olarak gönder','Send as draft'),true),bYayin=radyo(bs,'bicim','publish',T('Hemen yayınla','Publish right away'),false);
var bIp=el('p','ipucu');bf.appendChild(bIp);web.appendChild(bf);
var zf=el('fieldset','cipler bl-yy-zaman');zf.appendChild(el('legend',null,T('Ne zaman?','When?')));
var zs=el('div','cip-sira');zf.appendChild(zs);
var zSimdi=radyo(zs,'zaman','simdi',T('Şimdi','Now'),true),zPlan=radyo(zs,'zaman','plan',T('Planla','Schedule'),false);
var tk=el('div','alan-k bl-yy-tarih');tk.hidden=true;
var tl=el('label',null,T('Gün ve saat','Day and time'));var ti=el('input','st-girdi');ti.type='datetime-local';ti.id=on+'tarih';tl.htmlFor=ti.id;
var tip=el('p','ipucu',T('En çok 30 gün sonrası.','Up to 30 days ahead.'));tip.id=on+'tarih-ip';ti.setAttribute('aria-describedby',tip.id);
tk.appendChild(tl);tk.appendChild(ti);tk.appendChild(tip);zf.appendChild(tk);
var simdiP=el('p','ipucu',T('Şimdi: birkaç dakika içinde sitene gider.','Now: it reaches your site within a few minutes.'));zf.appendChild(simdiP);
web.appendChild(zf);
var kapakP=el('p','ipucu bl-yy-kapak',T('Kapak görseli ve fotoğrafçı adı da gönderilir.','The cover image and photographer credit are sent too.'));kapakP.hidden=true;web.appendChild(kapakP);

/* hızlı paylaş ipucu (LinkedIn / Instagram) */
var hzIp=el('p','ipucu bl-yy-hz-ip');hzIp.hidden=true;form.appendChild(hzIp);

var hata=el('p','alan-hata bl-yy-hata');hata.id=on+'hata';hata.setAttribute('role','alert');hata.hidden=true;form.appendChild(hata);
var eylem=el('div','bl-yy-eylem');
var gb=dugme('btn-cizgi bl-yy-gonder','gonder',T('Taslak olarak gönder','Send as draft'));gb.setAttribute('aria-describedby',hata.id);eylem.appendChild(gb);
var igA=el('a','btn btn-cizgi bl-yy-gonder bl-yy-ig');igA.appendChild(ikon('yukle'));var igSp=el('span',null,T('Görsel stüdyosunda aç','Open in the visual studio'));igA.appendChild(igSp);yeniSekme(igA);igA.hidden=true;eylem.appendChild(igA);
form.appendChild(eylem);
var cikti=el('div','not bl-yy-cikti');cikti.setAttribute('role','status');cikti.setAttribute('aria-live','polite');cikti.tabIndex=-1;kart.appendChild(cikti);
/* hızlı paylaş kutusu: LinkedIn'den sonra açık kalır (metni kopyala / sayfayı aç), sonraki gönderimde yenilenir */
var hz=el('div','bl-yy-hizli');hz.hidden=true;hz.tabIndex=-1;hz.setAttribute('role','group');hz.setAttribute('aria-labelledby',on+'hz-h');kart.appendChild(hz);

/* byux2 (A5-2/G5-1): kart SEO kartından sonra, .bl-duzen'in ardında: sıra kâğıt › araçlar › SEO › Yayınla. .bl-duzen yoksa .bl-dok'tan sonra */
var dz=ana.parentNode,dok=ana.querySelector('.bl-dok');
if(dz&&dz.classList&&dz.classList.contains('bl-duzen')&&dz.parentNode)dz.parentNode.insertBefore(kart,dz.nextSibling);
else if(dok&&dok.parentNode===ana)ana.insertBefore(kart,dok.nextSibling);else ana.appendChild(kart);
/* byux2 (O1/O2 tek amber): sonuç görünümünde sayfanın tek birincili her planda çalışan "Markdown kopyala" ([data-birincil]); form düğmesi
   ("Yeniden üret · 1 hak") btn-ink alır, panel.js tek birincil sırası onu aday saymaz (studyo-linkedin.js L9 birincilYaz kalıbı). Öteki
   görünümlerde (boş, yükleniyor, hata, duvar) form düğmesi birincil kalır. Görünüm studyo-blog.css'te (.st-uret.btn-ink çizgili) */
var uretB=d.getElementById('uret'),mdB=d.getElementById('bl-kopya-md'),onz=d.querySelector('.bl-sayfa .st-onizle');
function birincilYaz(){
  var ik=onz.getAttribute('data-gorunum')==='sonuc'&&mdB.getAttribute('aria-disabled')!=='true'&&!mdB.disabled;
  if(ik===uretB.classList.contains('btn-ink'))return;
  if(ik)uretB.classList.add('btn-ink');else uretB.classList.remove('btn-ink');
  if(typeof window.smcBirincil==='function')window.smcBirincil();
}
if(uretB&&mdB&&onz){mdB.setAttribute('data-birincil','');birincilYaz();
  if(window.MutationObserver)new MutationObserver(birincilYaz).observe(onz,{attributes:true,attributeFilter:['data-gorunum']})}

/* ---- durum ---- */
/* webD: bekle | hazir | bos | plan | giris | hata | kapali (not_ready: kanal gizlenir) */
var webD='bekle',siteler=[],kalici=null,listeP=null,is=false,son=null,anahtar=null,ilkGorus=false,hzMetin=null,basMeta=null;
function kanal(){return kWeb.checked?'web':kLi.checked?'linkedin':'instagram'}
function seciliSite(){for(var i=0;i<siteler.length;i++){if(siteler[i].i.checked)return siteler[i]}return null}
function hataYaz(m,odak){hata.textContent=m||'';hata.hidden=!m;if(m&&odak&&odak.focus)odak.focus()}
/* sonuç alanı: [metin, düğüm…]; tek canlı bölge (byux1: S.durum'a ikinci kez yazılmaz); ton: ok | uyari | hata (studyo.css .not-*) */
/* sessiz: kullanıcının o an yaptığı bir işin sonucu değil (yenilemede kayıttan kurulan cümle, site değişimi): canlı bölge geçici olarak kapalı, sonraki yazımda açılır */
function ciktiYaz(parcalar,tur,sessiz){
  cikti.setAttribute('aria-live',sessiz?'off':'polite');
  while(cikti.firstChild)cikti.removeChild(cikti.firstChild);
  cikti.className='not bl-yy-cikti'+(tur?' not-'+tur:'');
  (parcalar||[]).forEach(function(x){if(x==null)return;cikti.appendChild(typeof x==='string'?d.createTextNode(x):x)});
}
function hzTemizle(){while(hz.firstChild)hz.removeChild(hz.firstChild);hz.hidden=true}
function sinirYaz(){var t=Date.now();ti.min=yerelDeger(t);ti.max=yerelDeger(t+UZAK-60000)}
/* byux4 (O8): gönderilmiş durumda düğme "Gönderildi" / "Planlandı" + onay simgesi; öteki durumlarda gönder simgesi */
function gbIkon(ad){
  var s=gb.querySelector('svg');if(s&&s.getAttribute('data-ik')===ad)return;
  var y=ikon(ad);y.setAttribute('data-ik',ad);gb.insertBefore(y,s||gb.firstChild);if(s)gb.removeChild(s);
}
function etiketYaz(gk){
  var sp=gb.querySelector('span'),c=kanal(),m,bitti=!!(gk&&gk.tam);
  gbIkon(bitti?'tamam':'gonder');
  if(bitti)m=gk.g.at&&!atGecti(gk.g)?T('Planlandı','Scheduled'):T('Gönderildi','Sent');
  else if(c==='linkedin')m=T('Kopyala ve LinkedIn’i aç','Copy and open LinkedIn');
  else if(zPlan.checked)m=bYayin.checked?T('Yayını planla','Schedule publishing'):T('Taslağı planla','Schedule draft');
  else m=bYayin.checked?T('Sitende yayınla','Publish on your site'):T('Taslak olarak gönder','Send as draft');
  if(sp)sp.textContent=m;
}
function durumYaz(){
  var c=kanal(),w=c==='web';
  if(kWeb.parentNode.hidden&&w){kLi.checked=true;c='linkedin';w=false}
  web.hidden=!w;
  bIp.textContent=bYayin.checked?T('Hemen yayınla: yazı sitende herkese açık olur.','Publish right away: the post goes live on your site.')
    :T('Taslak: yayınlamadan önce sitende gözden geçirirsin.','Draft: you review it on your site before publishing.');
  tk.hidden=!zPlan.checked;simdiP.hidden=zPlan.checked;
  if(zPlan.checked){sinirYaz();if(!ti.value)ti.value=yerelDeger(Date.now()+60*60000)}
  kapakP.hidden=!(w&&k.kapak());
  hzIp.hidden=w;
  hzIp.textContent=c==='linkedin'?T('Başlık ve kısa açıklama kopyalanır, LinkedIn paylaşım sayfası yeni sekmede açılır; metni yapıştırıp paylaşırsın.',
      'The title and short description are copied and the LinkedIn share page opens in a new tab; paste the text and share.')
    :T('Görsel stüdyosu bu yazının başlığıyla yeni sekmede açılır.','The visual studio opens in a new tab with this post’s title.');
  var ig=c==='instagram';gb.hidden=ig;igA.hidden=!ig;
  if(ig){var b=baslikAl().slice(0,200);igA.href=GORSEL+(b?'?konu='+encodeURIComponent(b):'')}
  /* byux4: bu taslak bu siteye aynı kip, saat ve içerikle gönderildiyse düğme pasif "Gönderildi"; bir girdi değişince yeniden açılır */
  var gk=w&&!is?gonderim():null;
  pasif(gb,is||(w&&!(webD==='hazir'&&seciliSite()))||!!(gk&&gk.tam));
  etiketYaz(gk);dilYaz();alanAdiYaz();farkNotu(gk);
}
/* byux7 inceleme 8: gönderimden sonra içerik (başlık, görsel) değiştiyse başarı satırının altında kısa not; aynı içeriğe dönünce kalkar.
   Yazarken duyurulmaz (canlı bölge kapalı; sonraki ciktiYaz açar) */
function farkNotu(gk){
  var v=cikti.querySelector('.bl-yy-cikti-fark'),ger=!!(gk&&!gk.tam&&!is&&gk.g.h!==icerik().h&&cikti.classList.contains('not-ok'));
  if(!!v===ger)return;
  if(v){v.parentNode.removeChild(v);return}
  cikti.setAttribute('aria-live','off');
  var n=el('span','bl-yy-cikti-not bl-yy-cikti-fark');n.appendChild(ikon('uyari'));
  n.appendChild(el('span',null,T('Önceki sürüm gönderildi; değişikliklerin henüz gitmedi.','The earlier version was sent; your changes haven’t gone yet.')));
  cikti.appendChild(n);
}
function dilYaz(){
  var si=seciliSite(),fark=!!(si&&webD==='hazir'&&siteEN(si.s)!==EN);
  siteler.forEach(function(x){if(fark&&x===si)x.i.setAttribute('aria-describedby',dilUy.id);else x.i.removeAttribute('aria-describedby')});
  if(fark===!dilUy.hidden)return;
  while(dilP.firstChild)dilP.removeChild(dilP.firstChild);
  dilUy.hidden=!fark;if(!fark)return;
  dilP.appendChild(d.createTextNode(T('Bu site İngilizce, bu yazı Türkçe. İngilizce yazıyı ','This site is in Turkish, this post is in English. You can generate a Turkish post on the ')));
  dilP.appendChild(bag(EN?'/blog':'/en/blog',T('İngilizce Blog sayfasında','Turkish Blog page')));dilP.appendChild(d.createTextNode(T(' üretebilirsin.','.')));
}
[kWeb,kLi,kIg,bTaslak,bYayin,zSimdi,zPlan].forEach(function(x){x.addEventListener('change',function(){hataYaz('');durumYaz()})});
/* byux4 inceleme 1: gün/saat değişince düğme yeniden açılır (yalnız kip değişiminde değil) */
['input','change'].forEach(function(t){ti.addEventListener(t,function(){hataYaz('');durumYaz()})});

/* not_ready / 503: Web sitesi kanalı tamamen gizlenir, LinkedIn seçilir */
function webKapat(){
  webD='kapali';kWeb.parentNode.hidden=true;gOto.p.hidden=true;gOto.s.hidden=true;
  if(kWeb.checked){kWeb.checked=false;kLi.checked=true}
  durumYaz();
}
function siteNot(parcalar){
  while(sNot.firstChild)sNot.removeChild(sNot.firstChild);
  (parcalar||[]).forEach(function(x){if(x!=null)sNot.appendChild(typeof x==='string'?d.createTextNode(x):x)});
  sNot.hidden=!(parcalar&&parcalar.length);
}
function sitelerKur(v){
  var once=seciliSite();once=once&&once.s.id;
  while(ss.firstChild)ss.removeChild(ss.firstChild);siteler=[];
  var pv={};(Array.isArray(v.providers)?v.providers:[]).forEach(function(p){if(p&&p.id!=null)pv[p.id]=p.name||p.id});
  var hep=Array.isArray(v.sites)?v.sites:[];
  hep.filter(function(s){return s&&SEND.indexOf(s.state)>=0}).forEach(function(s,n){
    /* byux4 (byux3 sonraki iş): etiket yoksa alan adı punycode (xn--) değil okunur biçimde (gorHost) */
    var ad=String(s.label||'').trim()||gorHost(s.base_url)||T('Site','Site'),pr=pv[s.provider]||pv[s.platform]||s.platform||'';
    var i=radyo(ss,'site',String(s.id),pr?ad+' · '+pr:ad,once!=null?String(s.id)===String(once):n===0);
    i.addEventListener('change',function(){hataYaz('');siteCikti();durumYaz()});siteler.push({s:s,i:i});
  });
  if(siteler.length&&!seciliSite())siteler[0].i.checked=true;
  ss.hidden=!siteler.length;
  if(!siteler.length){
    webD='bos';
    siteNot([hep.some(function(s){return s&&s.state!=='kaldirildi'})?T('Gönderime hazır site yok; sitenin bağlantısını Otomatik blog’da kontrol et. ','No site is ready to receive posts; check the site connection in Blog autopilot. ')
      :T('Henüz bağlı site yok. ','No site is connected yet. '),bag(OTO,T('Site bağla','Connect a site'))]);
  }else{webD='hazir';siteNot(null)}
}
function tekrarDugme(){var b=el('button','btn btn-metin bl-yy-tekrar',T('Tekrar dene','Try again'));b.type='button';b.addEventListener('click',function(){listeYaz(true)});return b}
function listeYaz(yeni){
  if(!oturum()){
    /* oturum yok: Web sitesi için giriş bağlantısı; hızlı paylaş çalışır */
    webD='giris';bekleP.hidden=true;ss.hidden=true;
    siteNot([T('Web sitene göndermek için giriş yap. ','Sign in to send to your website. '),bag(GIRIS,T('Giriş yap','Sign in'))]);
    durumYaz();return;
  }
  webD='bekle';bekleP.hidden=false;ss.hidden=true;siteNot(null);durumYaz();
  if(!listeP||yeni)listeP=api('GET','/app/cms');
  listeP.then(function(y){
    if(!kart.isConnected)return;
    bekleP.hidden=true;
    var v=y.data,kod=hataKodu(y);
    if(!v||!v.ok){
      listeP=null;
      if(kod==='not_ready'||y.status===503){webKapat();return}
      webD=kod==='auth'?'giris':'hata';ss.hidden=true;
      var p=[hataMetni(kod,y.status),' '],yb=yolBag(kod);p.push(yb||tekrarDugme());
      if(kod==='plan_required')webD='plan';
      siteNot(p);durumYaz();return;
    }
    if(v.limits&&v.limits.plan_required){
      webD='plan';ss.hidden=true;siteNot([hataMetni('plan_required'),' ',yolBag('plan_required')]);durumYaz();return;
    }
    sitelerKur(v);kayittanKur();durumYaz();
  });
}

/* ---- gönder: Web sitesi ---- */
function basit(s){var x=0;for(var i=0;i<s.length;i++)x=(x*31+s.charCodeAt(i))|0;return x}
/* ---- byux4 (G4-5 + E4-3, DENETIM §2-7 güvenli yol): yerel gönderim kaydı ----
   localStorage 'studyo-blog-gonderim': [{k:'taslakId|başlık özeti',site,mode,at,ts,h}] (inceleme 8: başlığın kendisi tarayıcıda kalmaz). Her taslak + site için son başarılı gönderim; en çok 20 kayıt, 30 gün.
   at: seçilen planlı saat (ISO) ya da null; h: gövde + kapak özeti (görsel değişince de yeniden açılır). Kayıt seçili site, kip, saat ve içerikle
   aynıysa düğme pasif "Gönderildi" / "Planlandı"; biri değişince açılır ama tıklamada ck.onayla sorar (sitede ikinci bir yazı oluşur).
   Deterministik rid YOK: cms.js byRid hata durumundaki satırı da döndürür (başarısız gönderim bir daha denenemezdi). Ağ / sunucu hatasında aynı rid ile
   yeniden deneme eskisi gibi (son). Taslak numarası yoksa kayıt yalnız sayfa belleğinde; depo yoksa ya da yazılamazsa bellekte sürer. */
var KAYIT='studyo-blog-gonderim',KAYIT_MAX=20,KAYIT_OMUR=30*86400000,bellek=[],gecici=[],depoBozuk=false,kurulan=null;
function depo(){try{return window.localStorage||null}catch(_d){return null}}
function kayitGecerli(x,t){
  return !!x&&typeof x==='object'&&typeof x.k==='string'&&x.k.length<=420&&typeof x.site==='string'&&(x.mode==='draft'||x.mode==='publish')
    &&(x.at==null||typeof x.at==='string')&&typeof x.h==='string'&&typeof x.ts==='number'&&x.ts<=t+60000&&t-x.ts<KAYIT_OMUR;
}
function kalicilar(){
  var ls=depoBozuk?null:depo(),v=bellek,t=Date.now();
  if(ls){try{v=JSON.parse(ls.getItem(KAYIT)||'[]')}catch(_k){v=[]}}
  return (Array.isArray(v)?v:[]).filter(function(x){return kayitGecerli(x,t)});
}
function kayitBul(ta,site){var g=null;kalicilar().concat(gecici).forEach(function(x){if(x.k===ta&&x.site===site&&(!g||x.ts>=g.ts))g=x});return g}
function kayitEkle(x){
  var kalici=x.k.charAt(0)!=='|',l=(kalici?kalicilar():gecici).filter(function(y){return !(y.k===x.k&&y.site===x.site)});
  l.push(x);l=l.slice(-KAYIT_MAX);
  if(!kalici){gecici=l;return}
  bellek=l;var ls=depoBozuk?null:depo();if(!ls)return;
  try{ls.setItem(KAYIT,JSON.stringify(l))}catch(_y){depoBozuk=true}
}
function taslakAnahtar(){var id=k.taslakId();return (id==null?'':String(id))+'|'+basit(kimlikAl())}
/* inceleme 2: Pexels görselinin boyut sorgusu (?h=650 / ?w=940) özete girmez; Geçmiş'ten açılan yazıda görsel adresleri başka boyutla gelir */
function pxSade(s){return String(s||'').replace(/(https:\/\/images\.pexels\.com\/[^?\s)"]*)\?[^\s)"]*/g,'$1')}
function icerik(){var md=String(k.govde?k.govde():k.md()||'').trim(),kp=k.kapak(),o=pxSade(md),b=baslikAl();
  return {md:md,kp:kp,h:o.length+':'+basit(o)+':'+pxSade(kp&&kp.url)+(b!==kimlikAl()?':b'+basit(b):'')}}
function kayitAt(g){return g.at?yerelDeger(Date.parse(g.at)):''}
/* inceleme 3: planlanan saati geçmiş kayıt gitmiş sayılır; "Şimdi" ile aynıdır (geçmiş saat formu geçersiz bırakmasın) */
function atGecti(g){return !!g.at&&!(Date.parse(g.at)>Date.now())}
function zamanAyni(g){var v=zPlan.checked?String(ti.value||''):'';return kayitAt(g)===v||(v===''&&atGecti(g))}
function siteBul(id){for(var i=0;i<siteler.length;i++){if(String(siteler[i].s.id)===id)return siteler[i]}return null}
/* seçili site için kayıt; tam: kip, saat ve içerik de aynı (gönderilmiş durum) */
function gonderim(){
  var si=webD==='hazir'?seciliSite():null;if(!si||!k.hazir())return null;
  var g=kayitBul(taslakAnahtar(),String(si.s.id));if(!g)return null;
  return {g:g,si:si,tam:g.mode===(bYayin.checked?'publish':'draft')&&zamanAyni(g)&&g.h===icerik().h};
}
function gecmisCumle(g,ad){
  var t=tarihYaz(g.at?Date.parse(g.at):g.ts);
  if(g.at)return g.mode==='publish'?T('Bu yazı “'+ad+'” sitesinde '+t+' için yayına planlandı.','This post is scheduled to go live on “'+ad+'” on '+t+'.')
    :T('Bu yazı “'+ad+'” sitesine '+t+' için taslak olarak planlandı.','This post is scheduled to reach “'+ad+'” as a draft on '+t+'.');
  return g.mode==='publish'?T('Bu yazı “'+ad+'” sitesinde yayınlanmak üzere gönderildi ('+t+').','This post was sent to go live on “'+ad+'” ('+t+').')
    :T('Bu yazı “'+ad+'” sitesine taslak olarak gönderildi ('+t+').','This post was sent to “'+ad+'” as a draft ('+t+').');
}
/* yenilemede ve Geçmiş'ten açılışta: taslağın en son gönderildiği site, kip ve saat seçilir; sonuç alanı boşsa ne zaman nereye gittiği yazılır.
   Taslak başına bir kez (kurulan); site listesi hazır değilse liste gelince */
function kayittanKur(){
  if(webD!=='hazir'||!k.hazir())return;
  var ta=taslakAnahtar();if(kurulan===ta)return;kurulan=ta;
  var g=null;kalicilar().concat(gecici).forEach(function(x){if(x.k===ta&&siteBul(x.site)&&(!g||x.ts>=g.ts))g=x});
  if(!g)return;
  var si=siteBul(g.site);siteler.forEach(function(x){x.i.checked=x===si});
  var plan=!!g.at&&!atGecti(g);
  bYayin.checked=g.mode==='publish';bTaslak.checked=!bYayin.checked;zPlan.checked=plan;zSimdi.checked=!plan;
  if(plan){sinirYaz();ti.value=kayitAt(g)}
  if(!cikti.firstChild)kayitCikti(g,si);
}
/* inceleme 4: geri kurulan cümle duyurulmaz (byux1 tek duyuru; açılış duyurusunun ardından ikinci okuma olmaz) */
function kayitCikti(g,si){ciktiYaz([gecmisCumle(g,siteAdi(si)),' ',bag(OTO,T('Otomatik blog’da izle','Track it in Blog autopilot'))],'ok',true)}
/* inceleme 7: site değişince eski başarı kutusu kalmaz; seçilen siteye gönderim varsa onun cümlesi, yoksa boş. Hata / uyarı kutusuna dokunmaz */
function siteCikti(){
  if(is||(cikti.firstChild&&!cikti.classList.contains('not-ok')))return;
  var si=seciliSite(),g=si&&k.hazir()?kayitBul(taslakAnahtar(),String(si.s.id)):null;
  if(g)kayitCikti(g,si);else if(cikti.firstChild)ciktiYaz(null,null,true);
}
/* byux3 (A6-2/E4-4/E2-1, O7): geri alınamaz yayında kit onayı (ck.onayla; odak Vazgeç'te başlar, kapanınca gönder düğmesine döner).
   Ne zaman: Yayın + Şimdi her zaman; Yayın + Planla yalnız yazıda doğrulanmalı işareti varsa. Taslak ve işaretsiz planlı gönderim sormaz.
   Vazgeç'te istek gitmez; onayda webGonder(true) her şeyi yeniden doğrular. Kit yüklenmediyse eski davranış (sormadan gönderir) */
var soruyor=false;
function isaretSay(){try{return k.isaret?Math.max(0,k.isaret()|0):0}catch(_i){return 0}}
function siteAdi(si){return String(si.s.label||'').trim()||gorHost(si.s.base_url)||T('bağlı site','your connected site')}
function isaretCumle(n){return T('Yazıda '+n+' doğrulanmalı yer var; köşeli parantezler sitende görünür.','The post has '+n+(n===1?' place':' places')+' to verify; the square brackets will show on your site.')}
/* kit penceresi: kit yoksa ya da tarayıcıda <dialog> showModal yoksa (çok eski Safari) pencere açılmaz, söz çözülmez: sormadan gönder */
function sor(o,devam){
  var ck=window.ck;
  if(!ck||typeof ck.onayla!=='function'||typeof window.HTMLDialogElement!=='function'||typeof HTMLDialogElement.prototype.showModal!=='function'){devam();return}
  soruyor=true;
  /* kit odağı açılıştaki etkin öğeye geri verir; Safari/iOS'ta tık düğmeyi odaklamaz (odak body'de kalırdı) */
  try{gb.focus({preventScroll:true})}catch(_f){}
  ck.onayla(o).then(function(evet){soruyor=false;if(evet&&kart.isConnected&&!kart.hidden)devam()},function(){soruyor=false});
}
function yayinOnay(si,plan,devam){
  var n=isaretSay(),ad=siteAdi(si),m=plan
    ?T('Planladığın saatte “'+ad+'” sitesinde herkese açık olur. Yayından sonra geri almak için sitenden kaldırman gerekir.','It goes public on “'+ad+'” at the time you scheduled. Once it’s live, you’ll need to remove it from your site to undo it.')
    :T('“'+ad+'” sitesinde herkese açık olur. Geri almak için sitenden kaldırman gerekir.','It goes public on “'+ad+'”. To undo it, you’ll need to remove it from your site.');
  if(n)m+=' '+isaretCumle(n);
  sor({baslik:plan?T('Yazı planladığın saatte sitende yayınlansın mı?','Publish the post on your site at the scheduled time?'):T('Yazı sitende hemen yayınlansın mı?','Publish the post on your site right away?'),
    metin:m,tamam:plan?T('Yayını planla','Schedule publishing'):T('Sitende yayınla','Publish on your site'),iptal:T('Vazgeç','Cancel')},devam);
}
/* byux4 (E4-3, O7): bu taslak bu siteye daha önce gönderildiyse ve site dışında bir şey (kip, saat, içerik) değiştiyse tek pencere sorar;
   yayın kipinde yayın onayının cümleleri de aynı pencerede (iki pencere art arda açılmaz). Odak Vazgeç'te, Vazgeç'te istek yok */
function tekrarOnay(si,g,mode,plan,devam){
  var m=gecmisCumle(g,siteAdi(si))+' '+T('Yeniden göndermek sitende ikinci bir yazı oluşturur.','Sending it again creates a second post on your site.'),n=isaretSay();
  if(mode==='publish'){m+=' '+(plan?T('Yeni yazı planladığın saatte herkese açık olur.','The new post goes public at the time you scheduled.'):T('Yeni yazı hemen herkese açık olur.','The new post goes public right away.'));if(n)m+=' '+isaretCumle(n)}
  sor({baslik:T('Yazı yeniden gönderilsin mi?','Send the post again?'),metin:m,tamam:T('Yine de gönder','Send anyway'),iptal:T('Vazgeç','Cancel')},devam);
}
function webGonder(onayli){
  var si=seciliSite();
  if(webD!=='hazir'||!si){
    var m=webD==='giris'?hataMetni('auth'):webD==='plan'?hataMetni('plan_required'):webD==='bos'?T('Önce bir site bağla.','Connect a site first.')
      :webD==='bekle'?T('Bağlı siteler okunuyor; biraz bekle.','Reading your connected sites; wait a moment.'):T('Site listesi alınamadı. Tekrar dene.','The site list could not be loaded. Try again.');
    hataYaz(m);return;
  }
  /* byux7 inceleme 1: başlık alanı en çok 90: boşsa kendi cümlesi ve odak alana (sunucunun 'title' kodu eski metinle kalır) */
  var baslik=baslikAl();if(!baslik){hataYaz(T('Başlık boş; Google önizlemesindeki Başlık alanına yaz.','The title is empty; add one in the Title field of the Google preview.'),typeof k.baslikAlani==='function'?k.baslikAlani():null);return}
  var ic=icerik(),md=ic.md;if(!md){hataYaz(hataMetni('markdown'));return}
  var mode=bYayin.checked?'publish':'draft',at=null,atSec=null;
  var ta=taslakAnahtar(),g=kayitBul(ta,String(si.s.id));
  /* byux4: aynı site, kip, saat ve içerikle gönderilmiş (düğme zaten pasif "Gönderildi"): ikinci istek yok */
  if(g&&g.mode===mode&&zamanAyni(g)&&g.h===ic.h)return;
  if(zPlan.checked){
    var ms=yerelOku(ti.value);
    /* dakika yuvarlaması için 1 dk pay (ti.min saniyesiz yazılır) */
    if(!(ms>=Date.now()-60000&&ms<=Date.now()+UZAK-60000)){sinirYaz();hataYaz(hataMetni('at'),ti);return}
    at=new Date(Math.max(ms,Date.now())).toISOString();atSec=new Date(ms).toISOString();
  }
  var govde={title:baslik,markdown:md,mode:mode},kp=ic.kp;
  if(at)govde.at=at;
  if(kp&&kp.url){govde.cover_url=kp.url;govde.cover_credit=((siteEN(si.s)?'Photo: ':'Fotoğraf: ')+(kp.credit||'Pexels')+' / Pexels').slice(0,200)}
  /* çift tıklama / ağ hatasından sonra yeniden deneme: aynı içerik aynı rid → sunucu aynı satırı döner */
  var an=[si.s.id,mode,at||'',baslik,md.length,basit(md),govde.cover_url||''].join('|');
  /* inceleme 5: aynı gönderim zaten onaylandıysa (ağ / sunucu hatasından sonra yeniden deneme) pencere bir daha açılmaz */
  if(!onayli&&son&&son.an===an&&son.onay)onayli=true;
  /* byux4: bu siteye daha önce gönderilmiş taslak (kip, saat ya da içerik değişti): yeniden gönderim ikinci yazı demek, önce sorulur */
  if(g&&!onayli){tekrarOnay(si,g,mode,!!at,function(){webGonder(true)});return}
  if(mode==='publish'&&!onayli&&(!at||isaretSay())){yayinOnay(si,!!at,function(){webGonder(true)});return}
  govde.rid=son&&son.an===an?son.rid:rastgeleRid();son={an:an,rid:govde.rid,onay:!!onayli};
  is=true;pasif(gb,true);gb.setAttribute('aria-busy','true');ciktiYaz([T('Gönderiliyor…','Sending…')]);
  api('POST','/app/cms/'+encodeURIComponent(si.s.id)+'/push',govde).then(function(y){
    is=false;gb.removeAttribute('aria-busy');
    if(!kart.isConnected)return;
    var kod=hataKodu(y);
    if(y.data&&y.data.ok){
      kayitEkle({k:ta,site:String(si.s.id),mode:mode,at:atSec,ts:Date.now(),h:ic.h});kurulan=ta;
      var izle=bag(OTO,T('Otomatik blog’da izle','Track it in Blog autopilot'));
      var m=at?T('Planlandı: '+tarihYaz(Date.parse(at))+' — o saatte '+(mode==='publish'?'sitende yayınlanır.':'sitene taslak olarak gider.'),
          'Scheduled: '+tarihYaz(Date.parse(at))+' — it '+(mode==='publish'?'goes live on your site':'reaches your site as a draft')+' then.')
        :mode==='publish'?T('Sıraya alındı: birkaç dakika içinde sitende yayında olur.','Queued: it goes live on your site within a few minutes.')
        :T('Sıraya alındı: birkaç dakika içinde sitenin yönetim panelinde taslak olarak görünür.','Queued: it shows up as a draft in your site’s admin panel within a few minutes.');
      /* byux3: taslakta işaret varsa soru yok; başarı satırının ardında uyarı notu (aynı canlı bölge). byux4 (byux3 sonraki iş): onaylı yayında da
         not kalır; köşeli parantezler sitende görüneceği için yayından sonra düzeltmesi söylenir */
      var n=isaretSay(),uy=null;
      if(n){uy=el('span','bl-yy-cikti-not');uy.appendChild(ikon('uyari'));
        uy.appendChild(el('span',null,mode==='draft'?T(n+' doğrulanmalı yer var; yayınlamadan önce sitende düzelt.',n+(n===1?' place to verify; fix it':' places to verify; fix them')+' on your site before publishing.')
          :T(n+' doğrulanmalı yer köşeli parantezle sitende görünecek; yayından sonra sitende düzelt.',n+(n===1?' place to verify will show':' places to verify will show')+' in square brackets on your site; fix '+(n===1?'it':'them')+' there once it’s live.')))}
      ciktiYaz([m,' ',izle,uy],'ok');durumYaz();return;
    }
    if(kod==='not_ready'||y.status===503){son=null;ciktiYaz([hataMetni('not_ready')],'uyari');webKapat();return}
    if(kod==='bad_input'){var f=y.data&&y.data.field;son=null;
      if(f==='at'){hataYaz(hataMetni('at'),ti);ciktiYaz(null);durumYaz();return}
      if(f==='title'||f==='markdown'){kod=f}
    }
    /* sunucunun kesin reddi: aynı rid tekrar kullanılmaz; ağ/sunucu hatasında aynı rid ile yeniden denenir */
    if(kod!=='network'&&kod!=='server'&&!(y.status>=500))son=null;
    var mt2=hataMetni(kod,y.status);
    if(kod==='daily_limit'&&y.data&&y.data.reset_at){var r=Date.parse(y.data.reset_at);if(isFinite(r))mt2=T('Günlük gönderim sınırı doldu. '+tarihYaz(r)+' sonrası yeniden dene.','The daily sending limit is reached. Try again after '+tarihYaz(r)+'.')}
    var p=[mt2],yb=yolBag(kod);if(yb){p.push(' ');p.push(yb)}
    ciktiYaz(p,'hata');
    if(kod==='auth'){webD='giris';siteNot([T('Web sitene göndermek için giriş yap. ','Sign in to send to your website. '),bag(GIRIS,T('Giriş yap','Sign in'))])}
    else if(kod==='plan_required'){webD='plan'}
    else if(kod==='site_state'||kod==='not_found'){listeP=null}
    durumYaz();
  });
}

/* ---- gönder: LinkedIn (hızlı paylaş; sunucu yok) ---- */
function hizliYaz(metin){
  hzTemizle();hzMetin=metin;
  var hh=el('h4','bl-yy-hz-baslik',T('LinkedIn’de paylaş','Share on LinkedIn'));hh.id=on+'hz-h';hz.appendChild(hh);
  hz.appendChild(el('p','bl-yy-hz-adim',T('1. Metni kopyala. 2. LinkedIn paylaşım sayfasını aç. 3. Metni yapıştırıp paylaş.','1. Copy the text. 2. Open the LinkedIn share page. 3. Paste the text and share.')));
  var dn=el('p','sr bl-yy-hz-ses');dn.setAttribute('role','status');
  function duyur(m){dn.textContent='';setTimeout(function(){dn.textContent=m},30)}
  function kopya(b,sessiz){
    S.kopyala(metin,function(){var sp=b&&b.querySelector('span');if(sp){sp.textContent=T('Kopyalandı','Copied');setTimeout(function(){sp.textContent=T('Metni tekrar kopyala','Copy the text again')},2500)}if(!sessiz)duyur(T('Metin kopyalandı.','Text copied.'))},
      function(){if(!sessiz)duyur(T('Kopyalanamadı; metni yazının başlığından ve açıklamasından seçip kopyala.','Could not copy; select the title and description from the post and copy them.'))});
  }
  var sira=el('div','bl-yy-hz-sira');
  var kb=dugme('btn-cizgi bl-yy-kopya','aciklama',T('Metni tekrar kopyala','Copy the text again'));kb.addEventListener('click',function(){kopya(kb,false)});sira.appendChild(kb);
  hz.appendChild(sira);
  var ul=el('ul','bl-yy-hz-bag'),li=el('li'),a=el('a','btn btn-cizgi bl-yy-ac',T('LinkedIn’i aç','Open LinkedIn'));a.href=LI_URL;yeniSekme(a);
  a.addEventListener('click',function(){kopya(null,true)});li.appendChild(a);ul.appendChild(li);hz.appendChild(ul);
  hz.appendChild(dn);hz.hidden=false;
}
function liGonder(){
  var metin=liMetin();
  if(!metin){hataYaz(T('Paylaşılacak başlık ya da açıklama yok.','There is no title or description to share.'));return}
  if(uzunluk(metin)>LI_MAX){hataYaz(T('Metin LinkedIn için en çok '+LI_MAX+' karakter olabilir.','The text can be at most '+LI_MAX+' characters for LinkedIn.'));return}
  /* pencere tıklama anında açılır (açılır pencere engeli); kopyalama ardından */
  var w=null;try{w=window.open(LI_URL,'_blank','noopener')}catch(_w){w=null}
  hizliYaz(metin);
  S.kopyala(metin,function(){var m=T('Metin kopyalandı. LinkedIn’de yapıştırıp paylaş.','Text copied. Paste it on LinkedIn and share.');ciktiYaz([m],'ok')},
    function(){var m=T('Metin kopyalanamadı; aşağıdaki düğmeyle yeniden dene.','The text could not be copied; try again with the button below.');ciktiYaz([m],'uyari')});
  void w;
  var ae=d.activeElement;if(!ae||ae===d.body||ae===gb)hz.focus({preventScroll:false});
}

gb.addEventListener('click',function(){
  hataYaz('');
  if(is||soruyor)return;
  var c=kanal();
  if(c==='linkedin'){liGonder();return}
  if(pasifMi(gb)&&webD==='hazir'&&seciliSite())return;
  webGonder();
});

/* ---- köprü: yazı değişince kart görünür/gizli; ilk görünüşte site listesi bir kez ---- */
k.yenile=function(){
  var var0=!!k.hazir();
  kart.hidden=!var0;
  if(!var0){hataYaz('');ciktiYaz(null);hzTemizle();son=null;anahtar=null;kurulan=null;basMeta=null;return}
  var an=String(k.taslakId()||'')+'|'+kimlikAl(),bm=baslikAl()+'\n'+String(k.meta()||'').trim();
  if(anahtar!==null&&an!==anahtar){hataYaz('');ciktiYaz(null);hzTemizle();son=null}
  /* byux7: aynı taslakta başlık / açıklama düzenlendi: eski hata ve eski metinli LinkedIn kutusu kalkar, gönderim sonucu durur */
  else if(basMeta!==null&&bm!==basMeta){hataYaz('');if(!hz.hidden&&hzMetin!==liMetin())hzTemizle()}
  anahtar=an;basMeta=bm;
  if(!ilkGorus){ilkGorus=true;listeYaz(false)}else{kayittanKur();durumYaz()}
};
k.yenile();
})();
