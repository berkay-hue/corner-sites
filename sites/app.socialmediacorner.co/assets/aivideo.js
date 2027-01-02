/* AI Video sekmesi (F5+F6, F9B): başlangıç (tek istem alanı + İstemi geliştir + Ayrıntılar · son proje · taslak aç) → düzenleyici (canvas önizleme, sahne listesi,
   ayarlar (F8d: seçici/palet/grup yardımcıları SmcAvArayuz), kalite kapısı, revize) + Dışa aktar paneli (F6: MP4/WebM, SRT/VTT, kapak JPEG; hepsi cihazda üretilir, sunucuya gitmez).
   Bayrak durumu sunucudan gelir: /gen/quota yanıtında aivideo:true (+ aivideo_kalan {ay,gun}) yalnız AIVIDEO_ENABLED kullanıcıya açıksa
   ("" yöneticiler, "6" virgüllü kullanıcı id listesi, "1" herkes). Yanıtı studyo-kabuk.js (stüdyo sayfaları) ya da hak-cip.js okur ve
   window.smcHak.av(r) ile window.smcHak.aivideo = {acik, kalan} yazar + document'a 'smc:aivideo' olayı atar.
   acik: true → araç; false → "Çok yakında" duvarı (uç zaten 404 döner); null → yanıt alınamadı.
   Motor: aivideo-palet.js → aivideo-sema.js → aivideo-motor.js (window.SmcAvPalet/SmcAvSema/SmcAvMotor), ardından aivideo-mux.js →
   aivideo-ses.js → aivideo-seslendir.js → aivideo-altyazi.js (F18-1 SmcAvAltyazi) → aivideo-arayuz.js → aivideo-akis.js → aivideo-disa.js → aivideo-ozel.js → studyo-kurgu-yayin.js → aivideo-puan-etiket.js → aivideo-puan.js → aivideo-brif.js → … → aivideo-taslak-yaz.js → aivideo-taslak-db.js (AX2: taslak deposu SmcAvTaslakDb) (window.AivideoMux/SmcAvSes/SmcAvSeslendir/SmcAvArayuz/SmcAvAkis/SmcAvDisa/SmcAvOzel/SmcAvPuan/SmcAvBrif; F11 kabuk köprüsü SmcAvSahne motordan önce); hepsi bu dosyadan önce defer yüklenir.
   Ağ: bu dosyadan yalnız POST /gen/aivideo (mod plan|revize|istem; F11 sahne/sahne_sonuc + /gen/quota kredisi SmcAvOzel'de; F13-1 puan/puanlar SmcAvPuan'da (aivideo-puan.js); Bearer oturum jetonu + Turnstile, istem Turnstile'sız). İstem ve elle düzenleme hak harcamaz.
   Seslendirme (F8) isteklerini SmcAvSeslendir yapar (/gen/tts; hak harcayan istek yalnız kullanıcı onayıyla).
   Güvenlik (PLAN E4): DOM yalnız createElement/textContent/setAttribute; IndexedDB taslakları güvenilmez sayılır, açılırken aivideoTemizle'den
   geçer; marka rengi ^#[0-9a-f]{6}$; logo yalnız PNG/JPEG (accept + MIME + sihirli bayt + createImageBitmap), SVG reddedilir, logo cihazda kalır; K4 kütüphane açıksa boş logo/renk marka kitinden dolar (kitBagla → varlik-kit.js aiBagla). */
(function(){
'use strict';
var d=document,w=window,kok=d.getElementById('aivideo-kok');
if(!kok)return;
var EN=(d.documentElement.getAttribute('lang')||'').slice(0,2)==='en';
function T(tr,en){return EN?en:tr}
function el(ad,sinif,yazi){var e=d.createElement(ad);if(sinif)e.className=sinif;if(yazi!=null)e.textContent=yazi;return e}
function dugme(yazi,sinif,fn){var b=el('button','btn '+(sinif||'btn-cizgi'),yazi);b.type='button';if(fn)b.addEventListener('click',fn);return b}
/* UX bölüm 11 (B04-1): kalite satırının sahne düğmesi eylemi söyler: "Sahne 3’e git" (TR yönelme eki sayının okunuşuna göre) */var GIT_EK=['','e','ye','e','e','e','ya','ye','e','a'],GIT_ON=['','a','ye','a','a','ye','a','e','e','a'];function sahneGitY(n){return T('Sahne '+n+'’'+(n%10?GIT_EK[n%10]:n%100?GIT_ON[(n/10|0)%10]:'e')+' git','Go to scene '+n)}
function sayi(v){return typeof v==='number'&&isFinite(v)&&v>=0?Math.floor(v):null}
function metaAl(n){var m=d.querySelector('meta[name="'+n+'"]');return m?(m.getAttribute('content')||'').trim():''}
var API=metaAl('api-base').replace(/\/+$/,''),TS=metaAl('turnstile-sitekey');
var ORNEK=!API||((/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)||/\.pages\.dev$/.test(location.hostname))&&/(^|&)ornek(=|&|$)/.test(location.hash.slice(1)));
var S=w.SmcAvSema,M=w.SmcAvMotor,PL=w.SmcAvPalet,SV=w.SmcAvSeslendir,AR=w.SmcAvArayuz,AK=w.SmcAvAkis,FPS=30,KK=w.SmcAvSahneKart&&AR?w.SmcAvSahneKart.kur({d:d,EN:EN,ikon:AR.ikon}):null;/* UX bölüm 10: sahne kartı eylemleri/ayarları SmcAvSahneKart (aivideo-sahne-kart.js) */
var AZ=!!(w.matchMedia&&w.matchMedia('(prefers-reduced-motion: reduce)').matches);
var son=null,bekleSaat=0,acildi=false,KALAN=null,uidSay=0;
function uid(o){uidSay++;return 'av-'+o+'-'+uidSay}

/* ---------- etiketler ---------- */
var AD={
  palet:{'smc-amber':['SMC amber','SMC amber'],gece:['Gece','Night'],kagit:['Kâğıt','Paper'],okyanus:['Okyanus','Ocean'],orman:['Orman','Forest'],mono:['Mono','Mono'],marka:['Marka renklerim','My brand colors']},
  tarz:{oto:['Otomatik (önerilen)','Automatic (recommended)'],kinetik:['Kinetik yazı','Kinetic type'],veri:['Veri odaklı','Data-led'],kurumsal:['Kurumsal','Corporate'],neon:['Neon','Neon'],editoryal:['Editoryal','Editorial'],
    brutal:['Brütal','Brutalist'],minimal:['Minimal','Minimal'],pop:['Pop','Pop'],sinematik:['Sinematik','Cinematic'],retro:['Retro','Retro'],organik:['Organik','Organic']},
  tur:{kinetic:['Kinetik yazı','Kinetic type'],data:['Veri','Data'],diagram:['Diyagram','Diagram'],grid:['Kartlar','Cards'],kapanis:['Kapanış','Closing'],ozel:['Özel','Custom']},
  bolum:{hook:['Kanca','Hook'],build:['Gelişme','Build'],stop:['Durak','Pause'],peak:['Doruk','Peak'],resolve:['Çözüm','Resolve']},
  gecis:{cut:['Kesme','Cut'],flash:['Flaş','Flash'],flip:['Çevirme','Flip'],flood:['Dolma','Flood'],iris:['İris','Iris'],whip:['Savurma','Whip'],push:['İtme','Push']},
  efekt:{yok:['Yok','None'],sarkac:['Sarkaç','Pendulum'],spot:['Spot ışığı','Spotlight'],uc_adim:['Üç adım','Three steps'],kapanis_hapi:['Kapanış hapı','Closing pill'],parcacik:['Parçacık','Particles'],maske:['Maske','Mask'],sayac:['Sayaç','Counter'],halka:['Halka','Ring']},
  grafik:{bars:['Sütun','Bars'],line:['Çizgi','Line'],count:['Sayaç','Counter'],ring:['Halka','Ring']},
  oran:{'9:16':['9:16 dikey','9:16 vertical'],'4:5':['4:5 gönderi','4:5 post'],'1:1':['1:1 kare','1:1 square'],'16:9':['16:9 yatay','16:9 landscape']},
  dil:{tr:['Türkçe','Turkish'],en:['İngilizce','English']},
  amac:{tanitim:['Tanıtım','Promotion'],egitim:['Eğitim','Education'],duyuru:['Duyuru','Announcement'],kampanya:['Kampanya','Campaign'],marka:['Marka bilinirliği','Brand awareness']},
  ton:{samimi:['Samimi','Friendly'],kurumsal:['Kurumsal','Corporate'],enerjik:['Enerjik','Energetic'],sakin:['Sakin','Calm'],esprili:['Esprili','Witty']}
};
function ad(grup,k){var g=AD[grup]&&AD[grup][k];return g?g[EN?1:0]:String(k)}
function secenek(grup,liste){return liste.map(function(k){return [k,ad(grup,k)]})}
var ORANLAR=['9:16','4:5','1:1','16:9'];
/* F12-6: KOD/HATA/GUNLUK/AI_HATA tabloları + Brif ayrıntıları formu SmcAvBrif içinde (aivideo-brif.js, bu dosyadan önce yüklenir) */var BR=w.SmcAvBrif||{},KOD=BR.KOD||{},HATA=BR.HATA||{},GUNLUK=BR.GUNLUK||{},AI_HATA=BR.AI_HATA||['llm_busy','llm_timeout','llm_fail','invalid_output','refused'];/* inceleme G2: dosya yüklenemezse sessiz kalmaz (genel hata metinleri, Brif ayrıntıları yok) */if(!w.SmcAvBrif&&w.console&&w.console.warn)w.console.warn('[aivideo] aivideo-brif.js yüklenemedi: hata metinleri genel, Brif ayrıntıları gizli.');/* F18-3 Viral kip: anahtar, film.kip/kanca_b taşıma, B kancası düğmesi ve viral hata metinleri SmcAvViral'de (aivideo-viral.js); yüklenmezse viral arayüz yok */var VRM=w.SmcAvViral&&typeof w.SmcAvViral.kipAnahtar==='function'?w.SmcAvViral:null;/* UX bölüm 3 (G4-1/G4-2): Ayrıntılar üç fieldset + kit kontrolleri (ck-secim, ck-onay, logo düğmesi) SmcAvAyrinti'de (aivideo-ayrinti.js); yüklenmezse eski tek sütun */var AY=w.SmcAvAyrinti&&typeof w.SmcAvAyrinti.grupla==='function'?w.SmcAvAyrinti:null;
function kodYazi(x){var k=KOD[x&&x.kod];if(!k)return T('Kalite uyarısı.','Quality warning.');var m=k[EN?1:0];
  if(x.kod==='sure_hedef_disi'&&typeof x.sure==='number')m+=T(' (şu an '+String(x.sure).replace('.',',')+' sn, hedef '+P.sure+' sn).',' (now '+x.sure+' s, target '+P.sure+' s).');else if(x.kod==='sure_hedef_disi')m+='.';
  return m}
function hataYazi(r){var k=r&&typeof r.kod==='string'?r.kod:'',m;if(k==='taslak_dolu'&&TY)return TY.metin('dolu',EN);
  if(k==='daily_limit'){var g=GUNLUK[r.kapsam]||['Bugünkü hakkın bitti.','Today\'s allowance is used up.'];m=g[EN?1:0]}
  else if(r.mod==='istem'&&(k==='llm_fail'||k==='invalid_output'))m=T('AI istemi geliştiremedi; istemi değiştirip yeniden dene.','AI could not improve the prompt; change it and try again.');
  else if(r.mod==='posttan'&&/^(not_found|bad_input|llm_fail|invalid_output)$/.test(k))m=k==='not_found'?T('Kaynak gönderi bulunamadı ya da süresi doldu.','The source post was not found or has expired.'):k==='bad_input'?T('Bu gönderi videoya çevrilemiyor: metni boş ya da bağlantı geçersiz.','This post cannot be turned into a video: its text is empty or the link is invalid.'):T('AI gönderiden brif çıkaramadı; yeniden dene.','AI could not build a brief from the post; try again.');
  else if(k==='too_large'&&r.mod==='revize')m=T('Tek istekte gönderilen sahneler çok uzun; sahneleri tek tek ya da daha az sahneyle düzelt.','The scenes sent in one request are too long; fix them one at a time or fewer at once.');else if(k==='kredi_yetersiz'&&sayi(r.kalanKredi)!==null&&sayi(r.gerek)!==null)m=T('Yeterli kredin yok. Gerekli: '+r.gerek+', kalan: '+r.kalanKredi+'.','Not enough credits. Needed: '+r.gerek+', you have '+r.kalanKredi+'.');
  else m=HATA[k]?HATA[k][EN?1:0]:T('Bir sorun oluştu; yeniden dene.','Something went wrong; try again.');
  /* ücret notu yalnız AI'ın çalıştığı hatalarda anlamlı; fail() her ön kontrolde charged:false döner */
  if(r&&AI_HATA.indexOf(k)>=0){if(r.ucret===false)m+=T(' Hakkın düşmedi.',' No allowance was used.');else if(r.ucret===true)m+=T(' Bu deneme hakkından düştü.',' This attempt used an allowance.')}/* puan 3 (b): sunucu 5xx hatasında destek için kısa kod (istek() durum = HTTP durumu) */if(r&&sayi(r.durum)>=500)m+=T(' Hata kodu: AV-'+r.durum+'.',' Error code: AV-'+r.durum+'.');
  return m}/* puan 3 (c): kredi 0 / yükseltmeyle açılan hatalarda var olan planlar sayfasına tek bağlantı (data-ck-yukselt: panel.js ikinci bağlantı eklemez) */var YUKSELT=['quota','trial_ended','kredi_yetersiz','plan'];function yukseltBag(){var a=el('a','ck-yukselt__bag',T('Planını yükselt','Upgrade your plan'));a.href=EN?'/en/pricing':'/fiyatlar';a.setAttribute('data-ck-yukselt','');return a}

/* ---------- kabuk durumları ---------- */
function anahtar(dr){
  if(!dr||typeof dr!=='object'||dr.acik===undefined)return 'bekle';
  if(dr.acik===true)return 'acik';
  return dr.acik===false?'kapali':'hata';
}
function bolum(id,baslik,sinif){
  var s=el('section','ck-kart av-kart'+(sinif?' '+sinif:''));s.setAttribute('aria-labelledby',id);
  var h=el('h2','av-baslik',baslik);h.id=id;h.tabIndex=-1;s.appendChild(h);return s;
}
function kapali(){
  var s=bolum('av-yakinda-b',T('AI Video çok yakında','AI Video is coming soon'),'av-yakinda');
  s.appendChild(el('span','rozet rozet-notr',T('Erken erişim','Early access')));
  s.appendChild(el('p','av-yazi',T('Konunu yazınca hareketli sahneler ve kinetik yazıyla video oluşturan araç şu an yalnız erken erişimdeki hesaplara açık. Açıldığında bu sayfadan kullanabileceksin.',
    'The tool that plans a video with animated scenes and kinetic type from your topic is open to early-access accounts only for now. You will be able to use it from this page once it opens.')));
  var sira=el('div','av-eylem'),a=el('a','btn btn-cizgi',T('Kısa video aracını kullan','Use the Short video tool'));a.href=EN?'/en/video':'/video';
  sira.appendChild(a);s.appendChild(sira);kok.appendChild(s);
}
/* oturumsuz ziyaretçi: /gen/quota anonim yanıtında aivideo alanı yok (acik:false); "çok yakında" yerine giriş duvarı */
function girisDuvari(){
  var s=bolum('av-giris-b',T('AI Video için giriş yap','Sign in to use AI Video'),'av-yakinda');
  s.appendChild(el('p','av-yazi',T('Konunu yazınca hareketli sahneler ve kinetik yazıyla video oluşturan aracı kullanmak için hesabına giriş yap.',
    'Sign in to your account to use the tool that plans a video with animated scenes and kinetic type from your topic.')));
  var sira=el('div','av-eylem'),g=el('a','btn btn-ana',T('Giriş yap','Sign in'));g.href=EN?'/en/hesap/login?r=%2Fen%2Fai-video':'/hesap/giris?r=%2Fai-video';g.setAttribute('data-birincil','');
  var a=el('a','btn btn-cizgi',T('Kısa video aracını kullan','Use the Short video tool'));a.href=EN?'/en/video':'/video';
  sira.appendChild(g);sira.appendChild(a);s.appendChild(sira);kok.appendChild(s);
}
/* UX adım 2 (A04): durum sözleşmesi (SmcAvBrif.durum) hata kutusu; iç kod yalnız ck-durum__kod satırında (AV-001 genel yükleme hatası, AV-002 önizleme motoru); Tekrar dene sayfayı yeniler. Sözleşmenin "kutuya rol verilmez" kuralına bilinçli istisna: sayfa düzeyi hata, duyur() bölgesi (sr) stüdyo kurulmadan yok → role=alert. brif yüklenmezse yedek yine kit uyarısı. */
function yuklenemedi(tur){var m=tur==='motor',y=m?T('Önizleme motoru yüklenemedi; yeniden dene.','The preview engine failed to load; try again.'):T('AI Video yüklenemedi. Bağlantını kontrol edip yeniden dene.','AI Video could not load. Check your connection and try again.'),u=el('div'),yenile=function(){location.reload()};
  u.setAttribute('role','alert');kok.appendChild(u);if(BR&&BR.durum)return BR.durum(u,{EN:EN,tur:'hata',metin:y,kod:m?'AV-002':'AV-001',eylem:{tekrar:yenile}});
  u.className='ck-uyari ck-uyari--hata av-durum';u.appendChild(el('p','ck-uyari__metin',y));u.appendChild(dugme(T('Yeniden dene','Try again'),'btn-cizgi btn-kucuk',yenile));
}
/* UX adım 2 (A03): hazırlanırken açılacak stüdyonun düzeninde iskelet (hak çipi + iki sütunlu kart: istem alanı | 9:16 önizleme); durum metni yalnız ekran okuyucuda. AX17 (A 1.1): oturum varken derin bağlantı (?sekme=viral-pro) ya da Viral Pro ipucu (smc-viralpro + smc-aivideo; çıkışta yalnız smc-aivideo silinir, bayat smc-viralpro tek başına yetmez) varsa şeridin hemen ardına (kökün dışına: kök kaymaz) şerit yüksekliğinde etiketsiz şerit yeri (iki ck-iskelet sekme + alt çizgi); yalnız şerit gizli ve iskelet/Pro beklemesi görünürken görünür (aivideo.css :has); Pro'su bilinmeyen hesapta satır yok */
function iskelet(){var st=el('p','ck-gizli',T('AI Video hazırlanıyor…','Getting AI Video ready…')),sk=el('div','ck-kart av-kart av-iskelet'),iz=el('div','av-bas-izgara'),L=el('div','av-bas-sol'),R=el('div','av-bas-sag'),c=el('div','ck-iskelet av-isk-cip');try{var sr=d.querySelector('.av-serit'),yer;if(sr&&!d.querySelector('.av-isk-serit')&&oturumJeton()&&(/[?&](sekme|tab)=viral-pro(&|$)/.test(w.location.search||'')||w.sessionStorage.getItem('smc-viralpro')==='1'&&w.sessionStorage.getItem('smc-aivideo')==='1')){yer=el('div','av-isk-serit');yer.setAttribute('aria-hidden','true');[0,1].forEach(function(){yer.appendChild(el('span','ck-iskelet av-isk-sekme'))});sr.parentNode.insertBefore(yer,sr.nextSibling)}}catch(_){}st.setAttribute('role','status');[c,sk].forEach(function(x){x.setAttribute('aria-hidden','true')});['metin ck-iskelet--w80','metin ck-iskelet--w40','metin av-isk-alan','metin ck-iskelet--w60','satir','satir','satir av-isk-dugme'].forEach(function(x){L.appendChild(el('div','ck-iskelet ck-iskelet--'+x))});R.appendChild(el('div','ck-iskelet av-isk-tuval'));iz.appendChild(L);iz.appendChild(R);sk.appendChild(iz);[st,c,sk].forEach(function(x){kok.appendChild(x)})}
function ciz(dr){
  if(acildi){if(dr&&dr.acik===true)cipYaz(dr.kalan);return}
  var a=anahtar(dr);if(a===son)return;
  son=a;kok.textContent='';
  kok.setAttribute('data-durum',a);kok.setAttribute('aria-busy',a==='bekle'?'true':'false');
  if(a==='bekle'){iskelet();return}
  if(bekleSaat){clearTimeout(bekleSaat);bekleSaat=0}
  if(a==='kapali')return oturumJeton()?kapali():girisDuvari();
  if(a==='hata')return yuklenemedi();
  if(!S||!M||!PL||!AR||!KK||!S.sablonUret||!M.ciz||!TK.kayitOku)return yuklenemedi('motor');
  studyoKur(dr.kalan);
}

/* ---------- studyo iskeleti: hak çipi + duyuru + görünüm alanı + Turnstile kutusu ---------- */
var cip,sr,alan,tsKutu,P=null,oy=null,zKalite=0,zSes=0,cizUyar=0,zKarar=0,FL=null;
/* F10 U1: font geç yüklenirse (motor ölçü önbelleğini aynı olayla temizler) açık önizleme bir kez yeniden çizilir */
if(d.fonts&&typeof d.fonts.addEventListener==='function')d.fonts.addEventListener('loadingdone',function(){if(oy&&oy.font&&oy.yeniden)oy.yeniden()});
function studyoKur(kalan){
  acildi=true;kok.textContent='';kok.setAttribute('data-durum','acik');kok.setAttribute('aria-busy','false');
  cip=el('p','av-cip');sr=el('p','sr');sr.setAttribute('role','status');sr.setAttribute('aria-live','polite');
  alan=el('div','av-alan');tsKutu=el('div','av-ts');tsKutu.id='turnstile';
  kok.appendChild(cip);kok.appendChild(sr);kok.appendChild(alan);kok.appendChild(tsKutu);
  cipYaz(kalan);otoAc();w.addEventListener('pagehide',kayitBosalt);w.addEventListener('pagehide',function(){gidiyor=true;if(istemYaz)istemYaz()});w.addEventListener('pageshow',function(e){if(e.persisted){gidiyor=false;if(istemYaz)istemYaz()}});w.addEventListener('pagehide',function(){OZ.iptal()});w.addEventListener('pagehide',function(){if(KA)KA.birak()});
}
function cipYaz(k){
  if(k&&typeof k==='object'){var ay=sayi(k.ay),gun=sayi(k.gun);if(ay!==null&&gun!==null)KALAN={ay:ay,gun:gun,yon:k.sinirsiz===true||!!(KALAN&&KALAN.yon)}}if(mlY)mlY();if(ornY)ornY(); /* 23.12 yon: yönetici (sunucu user_perms; /gen/quota aivideo_kalan.sinirsiz), ay = plan + ek hak. İnceleme UX #4: üretim/revize yanıtının kalan'ında alan yok → bir kez öğrenilen yon kalır */
  if(!cip)return;
  var m=T('Aylık video hakkı (Video ve AI Video ortak)','Monthly video allowance (shared by Video and AI Video)');
  if(ORNEK)m+=T(' · örnek kip: AI kapalı, proje kaydı ve düzenleme açık',' · sample mode: AI off, saving projects and editing on');
  else if(KALAN)m+=KALAN.yon?T(' · Sınırsız · yönetici',' · Unlimited · admin'):KALAN.gun>=1e5?T(' · Sınırsız',' · Unlimited'):T(' · bu ay '+KALAN.ay+', bugün '+KALAN.gun+' hak kaldı',' · '+KALAN.ay+' left this month, '+KALAN.gun+' today'); /* E1: yönetimde gun = 1e6 − kullanım (W SINIRSIZ); planlı hesapta ≤ 40 */
  if(!ORNEK)m+=krediEk();cip.textContent=m;
}/* puan 3 (a): kalan kredi yalnız bu çipte (kip seçicideki ayrı "Kalan: N kredi" satırı kalktı); yalnız kip seçici görünürken (Yaratıcı açık) anlamlı; inceleme: KALAN gelmeden ve Sınırsız dalda da yazılır */function krediEk(){var K=OZ&&OZ.K?OZ.K():null;if(KALAN&&KALAN.yon)return '';return K&&K.acik&&sayi(K.yaratici)&&sayi(K.kalan)!==null?T(' ('+K.kalan+' kredi)',' ('+K.kalan+' credits)'):''}
var duyurSaat=0,mlY=null,ornY=null;/* UX adım 1: maliyet satırı yenileyicisi (yalnız açık brif formunda) */
function duyur(m){var D=w.ckDuyur;if(typeof D==='function'){try{D(m);return}catch(_){}}
  if(!sr)return;sr.textContent='';clearTimeout(duyurSaat);duyurSaat=setTimeout(function(){sr.textContent=m},60)}
/* ---------- AX6 (A 8.1–8.3) "Paylaş veya planla": kart SmcAvPaylas'ta (aivideo-paylas.js), düzenleyicinin sağ sütununda önizlemenin altında (kalite kontrolünden önce) kurulur. Geçerli dışa aktarımda yapışkan çubuk "Videoyu indir" + "Paylaş"; bayat() (düzenleme) çubuğu "Videoyu dışa aktar"a döndürür. Modül yoksa PY null: kart yok, sonuçta uyarı ---------- */
var PY=w.SmcAvPaylas&&typeof w.SmcAvPaylas.kur==='function'?w.SmcAvPaylas.kur({d:d,w:w,EN:EN,AZ:AZ,jeton:oturumJeton,api:API}):null;function bayat(){if(PY)PY.bayat()}
function goster(fn,sessiz){
  kayitBosalt();oynatDur();AR.ornekKapat();if(AR.tarzKapat)AR.tarzKapat();if(P&&P.kapat){P.kapat();P.kapat=null}
  if(PY)PY.bos();alan.textContent='';fn(alan);
  var h=alan.querySelector('h2');if(h&&h.classList.contains('ck-gizli'))h=alan.querySelector('.av-ust-ad')||d.getElementById('h-aivideo')||h;/* UX 2 inceleme: gizli başlık odak halkası göstermez → görünür sayfa başlığı (h1, tabindex=-1); AX10 inceleme 2: düzenleyicide görünür film adı (tabindex=-1, bölüm adı "AI Video düzenleyici" aria-labelledby ile okunur) */if(h&&!sessiz)try{h.focus({preventScroll:false})}catch(_){}
}
function onay(baslik,metin,evet,tetik,fn){var O=w.ckOdak,ck=w.ck;
  if(O&&O.onayDialog&&ck&&ck.onayla){O.onayDialog({baslik:baslik,metin:metin,tamam:evet,iptal:T('Vazgeç','Cancel'),tehlike:true,donus:tetik||[]}).then(function(ok){if(ok)fn()})}}
function aiAcik(){return !ORNEK&&!!API&&!!w.fetch}
function hakYok(){return !!KALAN&&(KALAN.ay===0||KALAN.gun===0)}/* UX adım 1 inceleme: pasif Oluştur gerekçesi hangi hakkın bittiğini söyler (aylık → yükseltme, günlük → yarın) */function hakNot(){return KALAN&&KALAN.ay===0?T('Bu ayki video hakkın bitti.','Your video allowance for this month is used up.'):KALAN&&KALAN.gun===0?T('Bugünkü video hakkın bitti; yarın yenilenir.','Today\'s video allowance is used up; it resets tomorrow.'):T('Hakkın kalmadı.','No allowance left.')}

/* ---------- ağ ---------- */
/* Turnstile: studyo-kabuk.js'teki tek yükleyici (#turnstile kutusu) Studyo.ts ile paylaşılır; burada ayrı betik yüklenmez */
function tsAl(){var St=w.Studyo;if(!TS||!St||!St.ts||typeof St.ts.al!=='function')return Promise.resolve('');
  try{return Promise.resolve(St.ts.al()).then(function(t){return typeof t==='string'?t:''},function(){return ''})}catch(_){return Promise.resolve('')}}
function tsSifirla(){var St=w.Studyo;if(St&&St.ts&&typeof St.ts.sifirla==='function')try{St.ts.sifirla()}catch(_){}}
function oturumJeton(){var ds=[];try{ds.push(w.sessionStorage)}catch(_){}try{ds.push(w.localStorage)}catch(_){}
  for(var i=0;i<ds.length;i++){var v=null;try{v=ds[i]&&ds[i].getItem('smc-oturum')}catch(_){v=null}if(!v)continue;var t=v;
    if(v.charAt(0)==='{'){try{t=JSON.parse(v).token}catch(_){t=null}}if(typeof t==='string'&&/^[A-Za-z0-9_-]{43}$/.test(t))return t}
  return null}
function projeId(){var a='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-',b=new Uint8Array(16),s='';
  if(w.crypto&&w.crypto.getRandomValues)w.crypto.getRandomValues(b);else for(var j=0;j<16;j++)b[j]=Math.floor(Math.random()*256);
  for(var i=0;i<16;i++)s+=a.charAt(b[i]&63);return s}
var aktif=null;
/* istek(govde, ms, signal) → Promise<yanıt>; hata: {kod, kapsam, kalan, ucret}. F11c [D#18]: dış signal iç zaman aşımı denetleyicisiyle birleşir */
function istek(govde,ms,sg){
  var tok=oturumJeton();if(!tok)return Promise.reject({kod:'oturum'});if(sg&&sg.aborted)return Promise.reject({kod:'vazgec',mod:govde.mod});if(govde.mod==='istem'&&govde.kip==='yaratici'&&OZ.k7Acik())govde.kabuk=7;/* video3 F6: brif de k7 istemiyle */
  var ac=w.AbortController?new AbortController():null,iz={vazgec:false,zaman:false};aktif={ac:ac,iz:iz};
  function kes(){iz.vazgec=true;if(ac)ac.abort()}if(sg&&sg.addEventListener)sg.addEventListener('abort',kes);
  var saat=setTimeout(function(){iz.zaman=true;if(ac)ac.abort()},ms);function birak(){clearTimeout(saat);if(sg&&sg.removeEventListener)sg.removeEventListener('abort',kes)}
  return ((govde.mod==='istem'||govde.mod==='posttan')?Promise.resolve(''):tsAl()).then(function(ts){
    govde.ts=ts;var metin=JSON.stringify(govde);
    var bayt=w.TextEncoder?new TextEncoder().encode(metin).length:metin.length;
    if((govde.mod==='plan'&&bayt>(govde.kip==='yaratici'?6144:4096))||(govde.mod==='gelistir'&&bayt>8192)||(govde.mod==='benzer'&&bayt>4096)||bayt>16384)return Promise.reject({kod:'too_large',mod:govde.mod});
    return fetch(API+'/gen/aivideo',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:metin,credentials:'omit',cache:'no-store',signal:ac?ac.signal:undefined})
      .then(function(r){return r.json().then(function(y){return {s:r.status,y:y}},function(){return {s:r.status,y:null}})},function(){return Promise.reject({kod:iz.vazgec?'vazgec':iz.zaman?'zaman':'ag'})});
  }).then(function(x){
    var y=x.y;
    if(x.s===200&&y&&y.ok===true)return y;
    var kod=y&&typeof y.error==='string'?y.error:'bicim';
    return Promise.reject({kod:kod,mod:govde.mod,kapsam:y&&y.scope,kalan:y&&y.kalan,ucret:y?y.charged:undefined,gerek:y&&y.gerek,kalanKredi:y&&y.kalan_kredi,durum:x.s});
  }).then(function(y){birak();aktif=null;tsSifirla();return y},function(r){birak();aktif=null;tsSifirla();return Promise.reject(r&&r.kod?r:{kod:'ag'})});
}
function vazgec(){if(aktif){aktif.iz.vazgec=true;if(aktif.ac)aktif.ac.abort()}}
/* F11 Yaratıcı mod: kredi, kip seçici, özel sahne istekleri ve kabuk bağı SmcAvOzel'de (aivideo-ozel.js) *//* F13-1 puanlama (istem/film/sahne): istek ve arayüz SmcAvPuan'da (aivideo-puan.js, kendi fetch'i); modül yüklenmezse puan arayüzü hiç çıkmaz */var PU=w.SmcAvPuan&&typeof w.SmcAvPuan.kur==='function'?w.SmcAvPuan.kur({w:w,d:d,api:API,jeton:oturumJeton,EN:EN}):null;var OZ=w.SmcAvOzel.kur({krediDegisti:function(){cipYaz()},w:w,T:T,EN:EN,el:el,dugme:dugme,uid:uid,sayi:sayi,duyur:duyur,hataYazi:hataYazi,HATA:HATA,aiAcik:aiAcik,api:API,jeton:oturumJeton,ornek:ORNEK,AR:AR,S:S,M:M,FPS:FPS});/* F11b: türev arayüzü (♥/Geliştir/Benzerini yap) yalnız Yaratıcı mod açıkken; fiyat aivideo_kredi'den *//* F14-5 Gerçek video (Pexels klip): anahtar, plan yanıtı → SmcAvKlip.kur, atıf satırı, Klibi değiştir SmcAvKlipArayuz'da (aivideo-klip-arayuz.js); iki modülden biri yoksa KA null ve hiçbir şey değişmez */var KA=w.SmcAvKlipArayuz&&w.SmcAvKlip&&typeof w.SmcAvKlipArayuz.kur==='function'?w.SmcAvKlipArayuz.kur({w:w,d:d,EN:EN,OZ:OZ,KL:w.SmcAvKlip,duyur:duyur,hataYazi:hataYazi}):null;var TV=null;function tvAl(fn){if(!aiAcik())return;OZ.oku().then(function(K){if(!K||K.acik!==true)return;if(!TV)TV=AR.turev({EN:EN,istek:OZ.istek,duyur:duyur,fiyat:OZ.K,kap:d.body,hataYazi:hataYazi,hataEk:function(r,kapat){/* E3': Geliştir/Benzerini yap 10/10 reddinde "Bir taslak sil" (pencere kapanır, taslak listesi açılır) */if(!TY||!r||r.kod!=='taslak_dolu')return null;return dugme(TY.metin('silGit',EN),'btn-cizgi btn-kucuk av-taslak-git',function(){if(typeof kapat==='function')kapat();taslaklar()})}});fn(TV)},function(){})}

/* ---------- form yardımcıları ---------- */
function alanK(etiket,kontrol,ipucu){
  var k=el('div','alan-k'),id=kontrol.id||(kontrol.id=uid('a')),l=el('label',null,etiket);l.htmlFor=id;k.appendChild(l);k.appendChild(kontrol);
  if(ipucu){var p=el('p','ipucu',ipucu);p.id=id+'-i';kontrol.setAttribute('aria-describedby',p.id);k.appendChild(p)}
  var h=el('p','alan-hata');h.id=id+'-h';h.setAttribute('aria-live','polite');k.appendChild(h);kontrol._hata=h;
  return k}
function alanHata(kontrol,m){if(!kontrol._hata)return;kontrol._hata.textContent=m||'';
  if(m){kontrol.setAttribute('aria-invalid','true');var db=(kontrol.getAttribute('aria-describedby')||'').split(' ').filter(Boolean);if(db.indexOf(kontrol._hata.id)<0)db.push(kontrol._hata.id);kontrol.setAttribute('aria-describedby',db.join(' '))}
  else{kontrol.removeAttribute('aria-invalid');var kd=(kontrol.getAttribute('aria-describedby')||'').split(' ').filter(function(x){return x&&x!==kontrol._hata.id}).join(' ');if(kd)kontrol.setAttribute('aria-describedby',kd);else kontrol.removeAttribute('aria-describedby')}}
function secim(liste,deger){var s=el('select');liste.forEach(function(x){var o=el('option',null,x[1]);o.value=String(x[0]);if(String(x[0])===String(deger))o.selected=true;s.appendChild(o)});return s}
function girdi(tur,deger,max){var i=el('input');i.type=tur;if(deger!=null)i.value=String(deger);if(max)i.maxLength=max;return i}
function yazi(deger,max,satir){var t=el('textarea');t.value=deger||'';if(max)t.maxLength=max;t.rows=satir||3;return t}
function kutucuk(etiket,deger){/* AX13 (A 7.7): kit ck-onay; satır 44 px aivideo.css AX13 bölümünde */var l=el('label','ck-onay'),i=girdi('checkbox');i.checked=!!deger;l.appendChild(i);l.appendChild(el('span',null,etiket));return {k:l,i:i}}
function satirlar(v){return String(v||'').split(/\r?\n/).map(function(x){return x.trim()}).filter(Boolean)}
function cift(v){var i=v.lastIndexOf(':');return i<0?[v.trim(),'']:[v.slice(0,i).trim(),v.slice(i+1).trim()]}
function sayiOku(v){var n=parseFloat(String(v).replace(/\s/g,'').replace(',','.').replace(/[^0-9.\-]/g,''));return isFinite(n)?n:null}
function sayiYaz(n){return EN?String(n):String(n).replace('.',',')}
function zaman(sn){sn=Math.max(0,Math.floor(sn));return Math.floor(sn/60)+':'+(sn%60<10?'0':'')+(sn%60)}
var HEX=/^#[0-9a-f]{6}$/;
function paletVars(){var p=PL.PALETLER['smc-amber'];return [p.vurgu,p.zemin,p.metin]}

/* ortak ayarlar: dil, süre, oran, tarz, palet + marka renkleri + logo (başlangıçtaki Ayrıntılar bölümü). F8d: seçiciler SmcAvArayuz radio grupları (.value select gibi) */
function ayarlar(kap,v){
  var o={};
  var izgara=el('div','av-izgara av-ayar-izgara');
  o.oran=AR.kart({baslik:T('En-boy oranı','Aspect ratio'),liste:secenek('oran',ORANLAR),deger:v.oran,
    /* AI servisi 4:5'i bilmez (ORAN 9:16/1:1/16:9); brifte 4:5 dikey plana çevrilir, kullanıcıya söylenir */
    ipucu:v.ai?T('4:5 seçersen AI videoyu dikey (9:16) düzene göre hazırlar; satırları önizlemede kontrol et.','With 4:5, AI builds for the vertical (9:16) layout; check the lines in the preview.'):null});
  o.sure=AR.segment({EN:EN,baslik:T('Hedef süre','Target length'),liste:S.SURE.map(function(x){return [x,x+T(' sn',' s')]}),deger:v.sure,alt:'sure'});
  /* F9D1: oto = model konuya göre hareket paketini seçer (varsayılan); 11 paket adı sabit (S.TARZ) */
  o.tarz=AR.tarzSec({EN:EN,baslik:T('Stil','Style'),liste:secenek('tarz',[S.TARZ_OTO].concat(S.TARZ)),deger:v.tarz,M:M,S:S,AZ:AZ,
    palet:function(){return {palet:o.palet?o.palet.value:'',renkler:o.renk?o.renk.oku():[]}}});
  o.dil=AR.segment({EN:EN,baslik:T('Video dili','Video language'),liste:secenek('dil',S.DIL),deger:v.dil});
  o.palet=AR.palet({baslik:T('Palet','Palette'),liste:secenek('palet',S.PALET),deger:v.palet,cozum:function(k){return PL.paletCoz({palet:k,renkler:o.renk?o.renk.oku():[]})}});
  [o.oran,o.sure,o.tarz,o.dil,o.palet].forEach(function(x){izgara.appendChild(x)});
  kap.appendChild(izgara);
  o.renk=renkAlanlari(kap,v.renkler);o.palet.yenile('marka');
  o.renk.girdiler.forEach(function(g){g.addEventListener('input',function(){o.palet.yenile('marka');if(o.palet.value==='marka')o.tarz.yenile()})});
  o.palet.addEventListener('change',function(){o.renk.kap.hidden=o.palet.value!=='marka';o.tarz.yenile()});o.renk.kap.hidden=o.palet.value!=='marka'; /* video3 F6: kullanıcı palete gerçekten dokundu mu (seçili karta bilerek basmak ve marka kiti dahil); dokunmadıysa k7 planında paleti sunucu seçer */ o.dokundu=false;function dk(){o.dokundu=true}o.palet.addEventListener('change',dk);o.palet.addEventListener('click',function(e){if(e.target&&e.target.closest&&e.target.closest('input,label'))dk()});o.renk.girdiler.forEach(function(g){g.addEventListener('input',dk)});
  o.logo=FL=logoAlani(kap);
  o.oku=function(){var r={dil:o.dil.value,sure:Number(o.sure.value),oran:o.oran.value,tarz:o.tarz.value,palet:o.palet.value,renkler:[]};
    if(r.palet==='marka'){r.renkler=o.renk.oku();if(r.renkler.length<2){alanHata(o.renk.ilk,T('Marka paleti için en az iki geçerli renk seç.','Choose at least two valid colors for the brand palette.'));return null}alanHata(o.renk.ilk,'')}
    return r};
  return o;
}
function renkAlanlari(kap,deger){
  var f=el('fieldset','av-renkler'),lg=el('legend',null,T('Marka renkleri','Brand colors'));f.appendChild(lg);
  var v=paletVars(),gel=Array.isArray(deger)?deger.filter(function(x){return HEX.test(x)}):[],ii=[];
  [T('Ana renk (vurgu)','Main color (accent)'),T('İkinci renk','Second color'),T('Üçüncü renk','Third color')].forEach(function(e,i){
    var g=girdi('color',gel[i]||v[i]);ii.push(g);f.appendChild(alanK(e,g))});
  f.appendChild(el('p','ipucu',T('Videoda okunabilirlik için renkler otomatik dengelenir.','Colors are balanced automatically for legibility.')));
  kap.appendChild(f);
  return {kap:f,ilk:ii[0],girdiler:ii,oku:function(){var r=[];ii.forEach(function(g){var h=String(g.value||'');if(HEX.test(h)&&r.indexOf(h)<0)r.push(h)});return r}};
}
/* logo: PNG/JPEG ≤1 MB; accept + MIME + sihirli bayt + createImageBitmap. SVG ve ötesi reddedilir. Yalnız bu cihazda (IndexedDB) durur. */
function logoDogrula(f){return new Promise(function(ok,red){
  if(!f||typeof Blob==='undefined'||!(f instanceof Blob))return red('tur');
  if(f.size>1048576)return red('boyut');
  if(f.size<8||(f.type!=='image/png'&&f.type!=='image/jpeg'))return red('tur');
  var oku=f.slice(0,8);var p=oku.arrayBuffer?oku.arrayBuffer():new Promise(function(a,b){var r=new FileReader();r.onload=function(){a(r.result)};r.onerror=b;r.readAsArrayBuffer(oku)});
  p.then(function(ab){var b=new Uint8Array(ab),PNG=[137,80,78,71,13,10,26,10];
    var png=PNG.every(function(x,i){return b[i]===x}),jpg=b[0]===255&&b[1]===216&&b[2]===255;
    if(!((png&&f.type==='image/png')||(jpg&&f.type==='image/jpeg'))||!w.createImageBitmap)return red('tur');
    w.createImageBitmap(f).then(function(bmp){if(!bmp||!bmp.width||!bmp.height)return red('tur');ok(bmp)},function(){red('tur')})},function(){red('tur')})})}
/* F9A logo ayarı {boyut, konum}: temizleme + yerleşim SmcAvDisa'da (logoAyar/logoKutu/logoCiz; önizleme = kapak = dışa aktarma). Kaydırıcı + konum yalnız logo varken görünür */var LOGO_KONUM_AD={'sol-ust':['Sol üst','Top left','sol üstte','top left'],'sag-ust':['Sağ üst','Top right','sağ üstte','top right'],'sol-alt':['Sol alt','Bottom left','sol altta','bottom left'],'sag-alt':['Sağ alt','Bottom right','sağ altta','bottom right'],'son':['Sonda','At the end','sonda','at the end'],'oto':['Otomatik','Auto','otomatik','automatically']};function logoAyarAl(x){var D=w.SmcAvDisa;return D&&D.logoAyar?D.logoAyar(x):{boyut:20,konum:'sol-alt'}}
/* F15 §4.3/§5.1 logoDurum(o) → durum satırı: Otomatik kararı (formda video yok: duz=false), açık köşede levha uyarısı, renk uyumu sonucu */function logoDurum(o){var A=o.ayar,c=o.karar,a=LOGO_KONUM_AD[A.konum]||LOGO_KONUM_AD['sol-alt'],b=c&&LOGO_KONUM_AD[c.konum]||a,s=A.konum!=='oto'?T('Logo hazır: önizlemede '+a[2]+' görünür.','Logo ready: it appears '+a[3]+' in the preview.'):!o.duz?T('Otomatik: yer video oluşunca seçilir.','Auto: the spot is chosen once the video is ready.'):!c?T('Otomatik: uygun yer ölçülüyor…','Auto: finding the best spot…'):c.konum==='son'?T('Otomatik: köşeler dolu, logo sonda.','Auto: corners are busy, logo at the end.'):T('Otomatik: logo '+b[2]+'.','Auto: logo '+b[3]+'.');if(c&&c.konum===A.konum&&c.levha&&c.levha.length)s+=T(' Seçili köşe bazı sahnelerde içerikle çakışıyor; Otomatik ya da Sonda önerilir.',' The chosen corner overlaps content in some scenes; Auto or At the end is recommended.');if(A.renk==='uyum'||A.renk==='saydam')s+=!o.duz?(A.renk==='uyum'?T(' Renge uyum video açılınca uygulanır.',' Color matching is applied when the video opens.'):T(' Arka plan video açılınca kaldırılır.',' The background is removed when the video opens.')):o.renkDurum==='saydam'&&A.renk==='saydam'?T(' Logonun arka planı kaldırıldı.',' The logo background was removed.'):o.renkDurum==='duz-degil'?T(' Logonun arka planı düz değil; özgün haliyle kullanılıyor.',' The logo background isn\'t flat; using it as is.'):o.renkDurum==='boyandi'&&A.renk==='uyum'?T(' Logo paletin rengine boyandı.',' The logo now uses the palette color.'):'';return s}
/* F15 §4.3 kararAl() → Promise<karar|null>, asla reddetmez: açık projede Otomatik/levha ölçümü (disa sırasında, özgün logoyla); anahtar (film+oran+boyut+konum+logo ölçüsü+logo sayacı lgN) aynıysa süren ya da son söz ve sonucu yeniden uygulanır; logo ya da konum değişince kararA/kararP sıfırlanır; sırada bekleyen eski ölçüm atlanır (gecerli() yanlış: yalnız arka plan zamanlayıcısı istemiş, kapak/dışa aktarma beklemiyor ve anahtar eskimiş); Sonda ve logosuzken ölçüm yok. §5.3 turet(): renge uyumlu logo özgünden türetilir (son çağrı kazanır); özgün asla kapatılmaz, türetilmiş bitmap kapatılmaz (yayın kartı anl.logo ile sonradan kullanabilir) */function logoYenile(p){if(P!==p)return;var D=w.SmcAvDisa,L=p.logoBmp;if(L&&D&&D.sonIsit)setTimeout(function(){if(P===p&&p.logoBmp===L)D.sonIsit(L)},0);if(p.lg){p.lg.karar=p.logoKarar;p.lg.renkDurum=p.renkDurum;p.lg.goster()}if(oy&&oy.font&&oy.yeniden)oy.yeniden()}function kararAl(arka){var p=P,D=w.SmcAvDisa,b=p&&(p.logoBmpOz||p.logoBmp);if(!b||!D||!D.logoOtoKarar||p.logoAyar.konum==='son')return Promise.resolve(null);var an=JSON.stringify(p.film)+p.oran+p.logoAyar.boyut+p.logoAyar.konum+b.width+'x'+b.height+'#'+(p.lgN||0);if(p.kararA===an&&p.kararP){if(!arka&&p.kararS)p.kararS.k=true;return p.kararP.then(function(k){if(p.kararA===an&&p.logoKarar!==k){p.logoKarar=k;logoYenile(p)}return k})}var st=p.kararS={k:!arka};p.kararA=an;return p.kararP=D.logoOtoKarar(JSON.parse(JSON.stringify(p.film)),{oran:p.oran,logo:b,logoAyar:p.logoAyar,anahtar:an,gecerli:function(){return st.k||P===p&&p.kararA===an}}).then(function(k){if(p.kararA===an){p.logoKarar=k;logoYenile(p)}return k},function(){if(p.kararA===an)p.kararA='';return null})}function turet(){var p=P,D=w.SmcAvDisa,b=p&&p.logoBmpOz,rr=p&&p.logoAyar.renk,u=!!(b&&(rr==='uyum'||rr==='saydam')&&D&&D.logoTuret&&PL),pa=u?PL.paletCoz(p.film):null,an=u?(rr==='saydam'?rr:rr+JSON.stringify(pa)):'';if(!p||p.turA===an)return p&&p.turP;p.turA=an;var n=p.turN=(p.turN||0)+1;if(!u){p.logoBmp=b||null;p.renkDurum=null;logoYenile(p);return p.turP=null}return p.turP=D.logoTuret(b,pa,rr).then(function(x){if(p.turN===n){p.logoBmp=x&&x.bmp||b;p.renkDurum=x&&x.durum;logoYenile(p)}},function(){if(p.turN===n){p.logoBmp=b;p.renkDurum=null;logoYenile(p)}})}function logoTaze(){turet();clearTimeout(zKarar);zKarar=setTimeout(function(){kararAl(1)},600)}
function logoAlani(kap){
  var i=girdi('file');i.accept='image/png,image/jpeg';
  var k=alanK(T('Logo (isteğe bağlı)','Logo (optional)'),i,T('PNG ya da JPG, en çok 1 MB. Yalnız bu cihazda saklanır; sunucuya gönderilmez.','PNG or JPG, up to 1 MB. Stored on this device only; never sent to the server.'));
  var durum=el('p','ipucu av-logo-durum');durum.setAttribute('aria-live','polite');k.appendChild(durum);var o={blob:null,bmp:null,k:k,i:i,durum:durum,sil:null,ayar:logoAyarAl(null),ilkOto:true,duz:false,karar:null,renkDurum:null},ay=el('div','av-logo-ayar'),by=girdi('range'),byD=el('span','av-logo-deger');ay.hidden=true;
  var sil=dugme(T('Logoyu kaldır','Remove logo'),'btn-cizgi btn-kucuk',function(){if(o.kilitli)return;o.blob=null;o.bmp=null;i.value='';o.goster();if(o.degisti)o.degisti()});sil.hidden=true;k.appendChild(sil);o.sil=sil;by.min='8';by.max='40';by.step='1';by.className='av-kaydirac';byD.setAttribute('aria-hidden','true');var byK=alanK(T('Logo boyutu','Logo size'),by,T('Güvenli alan genişliğinin yüzdesi; varsayılan %20.','Percent of the safe area width; default 20%.'));byK.firstChild.appendChild(d.createTextNode(' '));byK.firstChild.appendChild(byD);ay.appendChild(byK);var kn=AR.segment({EN:EN,baslik:T('Logo konumu','Logo position'),sinif:'av-logo-konum',deger:o.ayar.konum,liste:['sol-ust','sag-ust','sol-alt','sag-alt','son','oto'].map(function(x){return [x,LOGO_KONUM_AD[x][EN?1:0]]})});ay.appendChild(kn);/* F15 §5.1 K4: Özgün / Renge uyumlu */var rk=AR.segment({EN:EN,baslik:T('Logo rengi','Logo color'),sinif:'av-logo-renk',deger:o.ayar.renk||'ozgun',liste:[['ozgun',T('Özgün','Original')],['saydam',T('Arka planı kaldır','Remove background')],['uyum',T('Renge uyumlu','Match colors')]],ipucu:T('Arka planı kaldır: düz arka plan saydamlaşır, renkler aynen kalır. Renge uyumlu: ayrıca logo zeminde okunmuyorsa paletin rengine boyanır. Sonda kartında arka plan hep kaldırılır. Logo cihazından çıkmaz.','Remove background: a flat background becomes transparent and the colors stay. Match colors: if the logo is also hard to see, it takes the palette color. The end card always removes the background. Your logo never leaves your device.')});ay.appendChild(rk);
  function deger(){var y=EN?o.ayar.boyut+'%':'%'+o.ayar.boyut;byD.textContent=y;by.setAttribute('aria-valuetext',y)}o.goster=function(){var a=LOGO_KONUM_AD[o.ayar.konum]||LOGO_KONUM_AD['sol-alt'];
    /* F9: logo çizimi SmcAvDisa.logoCiz'e bağlı; bileşen yüklenmediyse ayarlar açık görünmesin, kullanıcı nedenini bilsin */
    var hazir=!!(w.SmcAvDisa&&w.SmcAvDisa.logoCiz);i.disabled=!hazir||o.kilitli;
    if(!hazir){durum.textContent=T('Logo bileşeni yüklenemedi; logo önizlemede ve videoda görünmez. Sayfayı yenileyip yeniden dene.','The logo component did not load; the logo will not appear in the preview or the video. Reload the page and try again.');sil.hidden=!o.blob;ay.hidden=true;return}
    /* F15: Sonda kaydırıcıyı kullanmaz (değer korunur) */durum.textContent=o.blob?logoDurum(o):'';byK.hidden=a===LOGO_KONUM_AD.son;sil.hidden=!o.blob;ay.hidden=!o.blob};
  o.ayarKur=function(x){o.ayar=logoAyarAl(x);by.value=String(o.ayar.boyut);kn.value=o.ayar.konum;rk.value=o.ayar.renk||'ozgun';deger();o.goster()};o.ayarKur(null);by.addEventListener('input',function(){o.ayar=logoAyarAl({boyut:Number(by.value),konum:o.ayar.konum,renk:o.ayar.renk});deger();if(o.ayarDegisti)o.ayarDegisti()});kn.addEventListener('change',function(){o.ayar=logoAyarAl({boyut:o.ayar.boyut,konum:kn.value,renk:o.ayar.renk});o.goster();if(o.ayarDegisti)o.ayarDegisti()});rk.addEventListener('change',function(){o.ayar=logoAyarAl({boyut:o.ayar.boyut,konum:o.ayar.konum,renk:rk.value});o.goster();if(o.ayarDegisti)o.ayarDegisti()});
  i.addEventListener('change',function(){var f=i.files&&i.files[0];alanHata(i,'');if(!f)return;
    logoDogrula(f).then(function(bmp){var ilk=!o.blob;o.blob=f;o.bmp=bmp;/* F15 K6: ilk logo Otomatik ile başlar */if(ilk&&o.ilkOto)o.ayarKur({boyut:o.ayar.boyut,konum:'oto',renk:o.ayar.renk});else o.goster();duyur(T('Logo eklendi.','Logo added.'));if(o.degisti)o.degisti()},
      function(r){i.value='';alanHata(i,r==='boyut'?T('Logo 1 MB’tan büyük.','The logo is larger than 1 MB.'):T('Yalnız PNG ya da JPG yükleyebilirsin (SVG desteklenmez).','Only PNG or JPG is allowed (SVG is not supported).'))})});
  /* F15 §2: üretim kilidi; goster kilidi açmasın diye bayrak */o.kilitli=false;o.kilit=function(q){o.kilitli=q;var h=!!(w.SmcAvDisa&&w.SmcAvDisa.logoCiz);[i,sil].concat([].slice.call(ay.querySelectorAll('input'))).forEach(function(e){e.disabled=q||(e===i&&!h)})};
  /* UX bölüm 3 (G4-2, O9): yerel Dosya Seç yerine Logo seç düğmesi + dosya adı; goster/kilit düğmeyi eşitler */o.dy=AY?AY.dosya({EN:EN,i:i,k:k,sil:sil,blob:o.blob}):null;if(o.dy){var g0=o.goster,k0=o.kilit;o.goster=function(){g0();o.dy.esitle(o.blob)};o.kilit=function(q){k0(q);o.dy.esitle(o.blob)}}kap.appendChild(k);kap.appendChild(ay);return o;
}/* K4 marka kiti: bağlama mantığı varlik-kit.js smcKit.aiBagla'da (bu dosya 889 satır bütçesinde); boş logo/renk kitten dolar, varlik-kit.js yalnız kütüphane bayrağı açıkken yüklenir, ilk = yüklemeden önceki renkler (dokunuldu mu) */var KIT_V='f11';function kitBagla(c){if(!aiAcik())return;c.ilk=c.o.renk.girdiler.map(function(g){return g.value});c.EN=EN;c.logoDogrula=logoDogrula;c.sonTaslaklar=sonTaslaklar;c.duyur=duyur;var Y=w.ckModulAl||function(a,v){return import('/assets/'+a+'?v='+v)};function yap(){Promise.resolve().then(function(){return Y('varlik-kit.js',KIT_V)}).then(function(){var K=w.smcKit;if(K&&typeof K.aiBagla==='function')K.aiBagla(c)},function(){})}/* modül yalnız bayrak açıkken yüklenir (kurgu-ek kitDoldur gibi): true → hemen, false → hiç, null → smc:kutuphane bir kez */var H=w.smcHak,k=H&&H.kutuphane;if(k&&k.acik===true)yap();else if(!(k&&k.acik===false)){var bir=function(e){d.removeEventListener('smc:kutuphane',bir);if(e&&e.detail&&e.detail.acik===true)yap()};d.addEventListener('smc:kutuphane',bir)}}

/* ---------- başlangıç (F9B: yalnız istemden video) ----------
   Tek istem alanı (3–300) + "Video oluştur" (mod plan) + "İstemi geliştir" (mod istem: kısa fikir → brif; video hakkı düşmez, Geri al önceki
   değerleri döndürür). Kitle, amaç, ton, kaynaklı rakamlar ve ayarlar "Ayrıntılar" açılır bölümünde (varsayılanlar dolu). Örnek döşemeleri
   yalnız istemi doldurur. AI kapalıysa (örnek kip) iki düğme, hak yoksa "Video oluştur" gerekçeyle pasif; şablon yolu yok. */
/* UX bölüm 4 (G5-1, O4): İstemi geliştir / gönderiden brif sürerken düğme metni (d) ve düğmenin altındaki kısa adım metni (a); sunucu tek istek, adımlar zamanla ilerler ve sonuncusunda durur */var GEL={d:['İstem geliştiriliyor…','Improving the prompt…'],a:[['Fikrin okunuyor…','Reading your idea…'],['Kitle, amaç ve ton seçiliyor…','Choosing audience, goal and tone…'],['Brif yazılıyor…','Writing the brief…']]},PT={d:['Brif hazırlanıyor…','Drafting the brief…'],a:[['Gönderi okunuyor…','Reading the post…'],['Brif yazılıyor…','Writing the brief…']]};
function baslangic(k0){var g0=k0&&typeof k0==='object'&&typeof k0.konu==='string'?k0:null;/* E3': Taslaklar'dan Geri → brif (istem + Ayrıntılar) aynen döner */goster(function(a){
  var s=bolum('av-bas-b',T('Yeni AI Video','New AI Video'));s.querySelector('h2').classList.add('ck-gizli');/* UX 2 (O5): açıklama tek yerde (sayfa başı); sekme adını tekrarlayan başlık yalnız ekran okuyucuda */
  var sonK=el('div','av-eylem av-son');sonK.hidden=true;s.appendChild(sonK);/* E1r §10.1: son projeye otomatik atlama yok; sonK yalnız marka kiti çapası (varlik-kit), son taslaklar formun altında (sonL) */
  var sonL=el('div','av-son-liste');sonL.hidden=true;if(w.indexedDB)sonTaslaklar().then(function(l){projeN=l.length;if(pj)pj.say(projeN);if(!l.length||!sonL.isConnected)return;var ul=el('ul','av-son-ul');sonL.appendChild(el('h3','av-son-baslik',T('Son projeler','Recent projects')));l.slice(0,3).forEach(function(t){var li=el('li','av-son-oge'),b=dugme(t.film.baslik,'btn-cizgi btn-kucuk',function(){if(!mesgul)acBoya(b,t,function(){return mesgul})});b.setAttribute('aria-label',T('Projeyi aç: ','Open project: ')+t.film.baslik);li.appendChild(b);li.appendChild(el('span','ipucu',tarihYaz(t.tarih)));ul.appendChild(li)});sonL.appendChild(ul);sonL.hidden=false},function(){});
  var f=el('form','av-form');f.noValidate=true;/* AX10 (A 2.4 + S-1): sayfa açıklaması yalnız başlangıç formunun ilk satırı (HTML .st-bas p kalktı): düzenleyici, taslaklar ve hata ekranında görünmez; şerit AI Video ile Viral Pro'da aynı y'de */f.appendChild(el('p','av-yazi av-tanim',T('Ne anlatan bir video istediğini yaz, istersen istemini AI ile geliştir; AI videoyu sahne sahne oluşturur, sen önizlemede düzenlersin. Video hakkın yalnız Video oluştur’a basınca düşer.','Describe the video you want, optionally let AI improve your prompt; AI builds it scene by scene and you edit it in the preview. Your video allowance is used only when you press Create video.')));/* AX15 (A-5): kayıt varsa textarea'nın üstünde "Projeler (n) ›"; ilk ekranda (390'da yapışkan satırdaki Taslak aç gizli kalır). Sayı açılışta önceden okunur (projeN), sonL okuması tazeler */var pj=AR.projeGit({EN:EN,n:projeN,ac:function(){if(!mesgul)taslaklar(brifAl())}});f.appendChild(pj.kok);
  var konu=yazi(typeof k0==='string'?k0:g0?g0.konu:'',300,4);konu.required=true;konu.classList.add('av-istem');
  var konuK=alanK(T('Ne anlatan bir video istiyorsun?','What should your video be about?'),konu,T('Örnek: Salonumuzdaki cilt bakımını anlat.','Example: Introduce the facial treatments at our salon.'));
  var sy=el('p','ipucu av-sayac'),ia=el('div','av-istem-alt');ia.appendChild(konuK.querySelector('.ipucu'));ia.appendChild(sy);konuK.appendChild(ia);f.appendChild(konuK);/* AX15 (A 2.2a): alan boşken 3 örnek çip textarea'nın hemen altında (≥1024'te CSS gizler, kart listesi kalır) */var cip=AR.ornekCip({EN:EN,sec:ornSec});f.appendChild(cip);/* UX 2 (A13): sıra girdi → hata → tek satır yardım + sayaç */
  function sayac(){sy.textContent=[...konu.value].length+' / 300';cip.hidden=!!konu.value;if(istemYaz)istemYaz()}istemYaz=null;sayac();konu.addEventListener('input',function(){sayac();ak.konu(konu.value)});
  var ay=el('details','st-acilir av-ayrinti'),sm=el('summary',null,T('Ayrıntılar','Details')),ic=el('div','st-acilir-ic');
  sm.appendChild(el('span','st-ozet',T('Kitle, süre, stil, logo, dil ve ton','Audience, length, style, logo, language and tone')));ay.appendChild(sm);ay.appendChild(ic);
  var kitle=girdi('text','',120);ic.appendChild(alanK(T('Hedef kitle (isteğe bağlı)','Audience (optional)'),kitle));
  var iz=el('div','av-izgara'),amac=secim(secenek('amac',Object.keys(AD.amac)),'tanitim'),ton=secim(secenek('ton',Object.keys(AD.ton)),'samimi');/* F11d §4c: yaratıcı kipte amaç/ton yalnız kullanıcı (ya da İstemi geliştir brifi) seçtiyse gider; varsayılan modele dayatılmaz. Standart kip değişmez */var amacSec=false,tonSec=false;amac.addEventListener('change',function(){amacSec=true});ton.addEventListener('change',function(){tonSec=true});
  iz.appendChild(alanK(T('Amaç','Goal'),amac));iz.appendChild(alanK(T('Ton','Tone'),ton));ic.appendChild(iz);
  var rak=yazi('',600,2);ic.appendChild(alanK(T('Kaynaklı rakamlar (isteğe bağlı)','Sourced figures (optional)'),rak,T('Yalnız buraya yazdığın rakamlar grafikte kaynaklı sayılır; öteki veriler "Temsili" rozetiyle gösterilir.','Only figures you enter here count as sourced; other data shows a "Representative" badge.')));
  var o=ayarlar(ic,{dil:EN?'en':'tr',sure:30,oran:'9:16',tarz:'oto',palet:'smc-amber',ai:true});f.appendChild(ay);var ak=AK.form({EN:EN});f.appendChild(ak.kok);kitBagla({o:o,s:s,sonK:sonK,f:f,ay:ay});/* F11d-5: yaratıcı kipte şablon yok: Stil ızgarası gizlenir (değeri korunur, Standarda dönünce aynı seçimle geri gelir), yerine not (Yaratıcıya geçişte duyurulur). Not yalnız ilk Yaratıcı seçiminde kurulur; standart DOM ve sıra değişmez */var tarzYok=null;function tarzKip(k){var y=k==='yaratici';if(y&&!tarzYok){tarzYok=el('p','ipucu av-tarz-yok',T('Yaratıcı modda şablon kullanılmaz; video sıfırdan kurgulanır.','Creative mode uses no templates; the video is composed from scratch.'));o.tarz.parentNode.insertBefore(tarzYok,o.tarz.nextSibling)}o.tarz.hidden=y;if(tarzYok)tarzYok.hidden=!y;if(br)br.goster(y);if(typeof KA!=='undefined'&&KA)KA.goster(y);if(y)duyur(tarzYok.textContent)}
  /* F11 kip seçici: Standart / Yaratıcı (kredili); yalnız aivideo_kredi.yaratici_acik doğruysa görünür. F11d-5: seçim tarzKip ile Stil ızgarasına yansır */var kipU=OZ.kip(tarzKip);f.appendChild(kipU.kok);if(KA){f.appendChild(KA.anahtar());KA.goster(kipU.yaratici())}/* F12-6: Brif ayrıntıları Ayrıntılar bölümünün sonunda; yalnız Yaratıcı kipte görünür (tarzKip açar/kapar) */var br=BR.form?BR.form({EN:EN}):null;if(br){ic.appendChild(br.kok);br.goster(kipU.yaratici())}if(AY){AY.grupla({EN:EN,ic:ic,kitle:kitle,amac:amac,ton:ton,rak:rak,ayar:o,br:br});AY.kitlestir(f)}/* F18-3: Viral anahtarı yalnız aivideo_kredi.viral varsa (kilitli değil) görünür; kip seçiciden bağımsız (Yaratıcı + Viral birlikte seçilebilir, ipucu maliyeti söyler) */var vrA=VRM?VRM.kipAnahtar(d,EN):null;if(vrA){f.appendChild(vrA.kok);if(aiAcik())VRM.quotaAl(w).then(function(q){/* E1r: Viral Pro hakkı olan hesapta viral üretim tek yerde (Viral Pro sekmesi): anahtar burada gizli */vrA.goster(VRM.kipGoster(q)&&!(q&&q.aivideo_pro&&Array.isArray(q.aivideo_pro.bicim)&&q.aivideo_pro.bicim.length>0))},function(){})}
  var notY=el('span');notY.hidden=true;f.appendChild(notY);var not=el('div','not');not.id=uid('dn');not.hidden=true;not.tabIndex=-1;f.appendChild(not);
  /* AX4 (O4, A 4.1–4.2): üretim beklemesi aşama listesi (SmcAvAsama, aivideo-asama.js); değersiz <progress> yok, aşamalar duyurulmaz */var il=w.SmcAvAsama?w.SmcAvAsama.kur({d:d,w:w,EN:EN}):null;
  var adim=el('p','av-hak');adim.hidden=true;
  var sira=el('div','av-eylem'),gonder=el('button','btn btn-ana',T('Video oluştur','Create video'));gonder.type='submit';gonder.setAttribute('data-birincil','');
  var gel=dugme(T('İstemi geliştir','Improve prompt'),'btn-cizgi av-gel',gelistir),geriAl=dugme(T('Geri al','Undo'),'btn-cizgi',geriYukle),iptal=dugme(T('Vazgeç','Cancel'),'btn-cizgi av-vazgec',vazgec);
  var tas=dugme(T('Proje aç','Open a project'),'btn-cizgi av-tas-ac',function(){if(mesgul)return;if(!w.indexedDB){yaz('not',T('Bu tarayıcı projeleri saklayamıyor.','This browser cannot store projects.'));return}taslaklar(brifAl())});function brifAl(){var b=anlik();b.dil=o.dil.value;b.sure=o.sure.value;b.oran=o.oran.value;b.acik=ay.open;b.rak=rak.value;b.kaynak=ptKay;if(o.dokundu&&(OZ.k7Acik()||palGeri)){b.pal=o.palet.value;b.renk=o.renk.girdiler.map(function(g){return g.value})}return b}istemYaz=function(){if(f.isConnected&&!planAlindi)ID.yaz(brifAl())}; /* video3 F6: dokunulan palet istem kaydıyla geri gelir ve "kullanıcı seçti" sayılır */ var palGeri=false,ornSoz='';function palGeriAl(b){if(typeof b.pal!=='string'||S.PALET.indexOf(b.pal)<0)return;palGeri=true;if(Array.isArray(b.renk))o.renk.girdiler.forEach(function(g,i){if(HEX.test(b.renk[i]))g.value=b.renk[i]});o.palet.value=b.pal;o.palet.yenile('marka');o.palet.dispatchEvent(new w.Event('change',{bubbles:true}))} /* altı örnekli formda kişinin kendi yazdığı istem ilk basışta ezilmez; aynı örneğe ikinci basış yazar */ function ornDur(k){if(!OZ.k7Acik()||!konu.value.trim()||AR.ornekMi(konu.value))return false;if(ornSoz===k){ornSoz='';notGizle();return false}ornSoz=k;var m=T('Yazdığın istem duruyor. Örneği yine de istiyorsan bir daha bas.','Your prompt is still here. Press the example again to replace it.');yaz('not',m);duyur(m);return true}
  geriAl.hidden=true;iptal.hidden=true;[gonder,gel,geriAl,iptal,tas].forEach(function(b){sira.appendChild(b)});var ml=el('p','av-maliyet');f.appendChild(ml);f.appendChild(sira);if(AY&&AY.eylem)AY.eylem({EN:EN,ml:ml,sira:sira});/* UX 3 inceleme B1: yapışık satırda kısa maliyet özeti *//* UX adım 1: ilerleme + adım metni tek blok, düğmenin hemen altında */if(il)f.appendChild(il.kok);f.appendChild(adim);/* F13-1: İstemi geliştir sonrası "Bu istem nasıl?"; proje henüz yok, puan yerelde bekler ve plan sonrası düzenleyicide kaydedilir */var puIst=PU&&aiAcik()?PU.kart({hedef:'istem',satir:true,pid:function(){return null}}):null;if(puIst){puIst.kok.hidden=true;f.insertBefore(puIst.kok,ml)}/* UX bölüm 4 (G5-2): puan tek satır, sonuç şeridinin hemen altında (düğme satırının üstünde) */
  /* AI kapalı gerekçesi (mevcut metinler): örnek kipte ikisi de, hak yoksa yalnız plan pasif (istem hak düşmez) */
  var aiNot=!aiAcik()?T('Örnek kipte AI kapalı.','AI is off in sample mode.'):'',planNot=aiNot||(hakYok()?hakNot():'');
  /* UX adım 1: pasif Oluştur gerekçesi kalıcı kit uyarısında (aria-describedby); aylık hak 0 iken eylemi Planını yükselt; maliyet satırı birincil düğmenin hemen üstünde */var pn=null,pnE=false;function pnYaz(){if(!BR.durum)return;if(!pn){pn=el('div');pn.id=uid('pn');pn.tabIndex=-1;f.insertBefore(pn,ml)}BR.durum(pn,{EN:EN,tur:aiNot?'bilgi':'uyari',metin:planNot,eylem:!aiNot&&(pnE||KALAN&&KALAN.ay===0)?{yukselt:true}:null});gonder.setAttribute('aria-describedby',pn.id);ml.hidden=true}function mlYaz(){if(!f.isConnected&&ml.textContent)return;/* G6-1: hak sonradan 0 gelirse de Oluştur gerekçeyle pasif */if(!planNot&&!mesgul&&aiAcik()&&hakYok()){planNot=hakNot();gonder.setAttribute('aria-disabled','true');pnYaz()}var K=OZ.K?OZ.K():null,y=kipU.yaratici();ml.textContent=aiNot||!BR.maliyet?'':BR.maliyet({EN:EN,kalan:KALAN,kredi:K&&K.acik&&sayi(K.yaratici)?(y?K.yaratici:sayi(K.standart)||5):0,viral:!!vrA&&vrA.viral()&&!y});ml.hidden=!ml.textContent||!!planNot}mlY=mlYaz;mlYaz();f.addEventListener('change',mlYaz);if(planNot){gonder.setAttribute('aria-disabled','true');pnYaz()}if(aiNot)gel.setAttribute('aria-disabled','true');/* E3': cihazda 10/10 kendi taslağı varsa yeni üretim (kredi) başlamaz: uyarı + "Bir taslak sil", Oluştur pasif */var dlU=null;if(!planNot)doluMu().then(function(x){if(!x||planNot||!f.isConnected)return;planNot=TY.metin('dolu',EN);dluKur()});/* AX8 (A 5.2, A19): sunucunun plan reddi (taslak_dolu) da aynı kutuyu kurar: Oluştur pasif + aria-describedby, maliyet satırı yok */function dluKur(){if(!mesgul)gonder.setAttribute('aria-disabled','true');if(!dlU){dlU=TY.uyari(d,EN,function(){taslaklar(brifAl())},'dolu','av-taslak-dolu');gonder.setAttribute('aria-describedby',dlU.id);f.insertBefore(dlU,ml);ml.hidden=true}}/* AX8 (A 5.1, A12): plan arızasında kutudaki Tekrar dene sayfanın tek birincili, Video oluştur konu ya da ayar değişene kadar ikincil */['input','change'].forEach(function(t){f.addEventListener(t,function(){vurgu(false)})});
  var adimSaat=0,mesgul=false,planAlindi=false,ptSecim=null,onceki=null,kitleSv=null;var ornK=null;if(g0){doldur(g0);if(g0.dil){o.dil.value=g0.dil;o.sure.value=g0.sure;o.oran.value=g0.oran}ay.open=!!g0.acik;if(typeof g0.rak==='string')rak.value=g0.rak;palGeriAl(g0)}ornY=function(){var k=OZ.k7Acik();cip.yenile(k);if(ornK)ornK.yenile(k);if(k&&o.dokundu&&istemYaz)istemYaz()};
  /* F15 §2 üretim kilidi: form alanları disabled + data-av-kilit (yalnız kendi kapattığını açar); gonder/gel aria-disabled, Vazgeç ve istem puanı açık; bilgi satırı formun üstünde */var kb=el('p','ipucu av-kilit-bilgi');/* AX4: canlı bölge değil (başlangıç duyurusu işi başlatan yerde, tek sefer) */kb.hidden=true;s.appendChild(kb);var KB={u:T('Video hazırlanıyor. Değiştirmek istersen Vazgeç’e bas.','Your video is being prepared. To change something, press Cancel.'),g:T('Form, sonuç hazır olunca yeniden açılır.','The form unlocks again when the result is ready.'),k:T('Sahneler hazırlanıyor; kredi harcandı, video açılınca form yeniden düzenlenebilir.','Scenes are being prepared; credits are spent, the form unlocks when the video opens.')};
  function kilit(k,m){var ae=d.activeElement;f.querySelectorAll('input,select,textarea,button').forEach(function(e){if(e===gonder||e===gel||e===iptal||(puIst&&puIst.kok.contains(e)))return;if(k){if(!e.disabled){e.disabled=true;e.setAttribute('data-av-kilit','')}}else if(e.hasAttribute('data-av-kilit')){e.disabled=false;e.removeAttribute('data-av-kilit')}});o.logo.kilit(k);if(k)f.setAttribute('data-av-kilit','');else f.removeAttribute('data-av-kilit');AR.ornekKilit(ornK,k);kb.textContent=k?m:'';kb.hidden=!k;if(k&&ae&&ae.hasAttribute&&ae.hasAttribute('data-av-kilit'))try{if(!iptal.hidden)iptal.focus();else{adim.tabIndex=-1;adim.focus()}}catch(_){}}
  function yaz(sinif,m,r,fn){/* UX bölüm 4 inceleme: şerit ezilince Geri al satıra döner (onceki doluysa) */geriAl.hidden=!onceki;/* AX15: hata ve bilgi düğme satırının üstündeki yerinde */if(notY.nextSibling!==not)notY.after(not);/* G6-1: plan isteğinin sınır reddi kalıcı gerekçe kutusuna yazılır (aynı şey iki kutuda söylenmez): kota/kredi gerekçe varken, günlük sınır hak 0 iken, deneme bitti/plan her zaman (Oluştur pasif) */var yk=r&&YUKSELT.indexOf(r.kod)>=0;if(BR.durum&&r&&r.mod==='plan'&&(yk&&(planNot||r.kod==='trial_ended'||r.kod==='plan')||r.kod==='daily_limit'&&planNot&&hakYok())){planNot=m;pnE=yk;gonder.setAttribute('aria-disabled','true');pnYaz();not.hidden=true;duyur(m);pn.focus();return}if(TY&&r&&r.mod==='plan'&&r.kod==='taslak_dolu'){planNot=TY.metin('dolu',EN);dluKur();notGizle(gonder);duyur(planNot);dlU.querySelector('button').focus();return}not.hidden=false;if(!BR.durum){not.className=sinif;not.textContent=m}else BR.durum(not,{EN:EN,tur:sinif==='not'?'bilgi':BR.durumTur(r||{}),metin:m,kod:r&&sayi(r.durum)>=500?'AV-'+r.durum:'',eylem:r&&YUKSELT.indexOf(r.kod)>=0?{yukselt:true}:r&&r.kod==='taslak_dolu'?{yazi:T('Bir proje sil','Delete a project'),fn:function(){taslaklar(brifAl())}}:r&&fn&&BR.tekrarMi(r)?{tekrar:fn,birincil:fn===tkP}:null});vurgu(!!not.querySelector('[data-birincil]'));duyur(BR.durum?m.replace(T(' Hata kodu: ',' Error code: '),T(' Kod: ',' Code: ')):m)}function tkP(){gonder.click()}function vurgu(v){if(!v&&gonder.hasAttribute('data-birincil'))return;gonder.classList.toggle('btn-ana',!v);gonder.classList.toggle('btn-cizgi',v);gonder.toggleAttribute('data-birincil',!v);if(v)return;var b=not.querySelector('[data-birincil]');if(b){b.removeAttribute('data-birincil');b.classList.replace('btn-ana','btn-cizgi')}}/* UX adım 1 inceleme: hata sonrası odak kutuya (sınır reddi gerekçe kutusuna gittiyse dokunmaz); kullanıcı kendisi Vazgeç dediyse başlattığı düğmeye. notGizle: Tekrar dene kutunun içindeyken odak sayfa gövdesine düşmez */function notOdak(r,b){var v=r&&r.kod==='vazgec';if(v||!not.hidden)try{(v?b:not).focus()}catch(_){}}function notGizle(b){if(not.contains(d.activeElement))try{b.focus()}catch(_){}not.hidden=true;geriAl.hidden=!onceki;vurgu(false)}
  function bitir(){mesgul=false;if(planAlindi){planAlindi=false;/* sayfadan çıkarken kesilen hazırlık silinen yazıyı geri getirmez */if(!gidiyor)istemYaz()}clearInterval(adimSaat);if(il)il.bitir();adim.hidden=true;iptal.hidden=true;[gonder,gel].forEach(function(b){b.removeAttribute('aria-busy')});gonder.textContent=T('Video oluştur','Create video');sira.classList.remove('av-uretiliyor');gel.textContent=T('İstemi geliştir','Improve prompt');sira.classList.remove('av-gelistiriliyor');/* G6-1: hata/bitişte hak yeniden okunur; hak yoksa Oluştur gerekçeyle pasif kalır */if(!planNot&&aiAcik()&&hakYok()){planNot=hakNot();pnYaz()}
    if(!planNot)gonder.removeAttribute('aria-disabled');if(!aiNot)gel.removeAttribute('aria-disabled');f.removeAttribute('aria-busy');kilit(false)}
  function mesgulYap(b,G){mesgul=true;b.setAttribute('aria-busy','true');gonder.setAttribute('aria-disabled','true');gel.setAttribute('aria-disabled','true');f.setAttribute('aria-busy','true');/* O4: üretimde birincil düğme durumu söyler, ikinciller gizli (CSS .av-uretiliyor) */if(b===gonder){gonder.textContent=T('Video oluşturuluyor…','Creating video…');sira.classList.add('av-uretiliyor')}else{/* UX bölüm 4 (G5-1): geliştirmede yalnız süren düğme + Vazgeç görünür (CSS .av-gelistiriliyor; maliyet satırı da gizli), altında adım metni */G=G||GEL;var n=0,L=EN?1:0;gel.textContent=G.d[L];sira.classList.add('av-gelistiriliyor');adim.textContent=G.a[0][L];adim.hidden=false;adimSaat=setInterval(function(){n=Math.min(n+1,G.a.length-1);adim.textContent=G.a[n][L]},5000)}iptal.hidden=false;kilit(true,b===gel?KB.g:KB.u)}
  function konuDogru(){var k=konu.value.trim();alanHata(konu,'');if([...k].length<3){alanHata(konu,T('Konu en az 3 karakter olmalı.','The topic must be at least 3 characters.'));konu.focus();return null}return k}
  function anlik(){return {konu:konu.value,kitle:kitle.value,amac:amac.value,ton:ton.value,tarz:o.tarz.value,akis:ak.anlik(),amacSec:amacSec,tonSec:tonSec,kitleSv:kitleSv,brif:br?br.anlik():null}}
  function doldur(b,sv){var n=0;konu.value=b.konu;/* F12-1: sv = sunucu brifi (İstemi geliştir): elle yazılmış kitle ezilmez (boşsa ya da önceki Geliştir sonucu duruyorsa dolar; kitleSv), amaç/ton seçilmiş sayılır (yaratıcı gövdede kalır); Geri al (sv yok) eski değer ve bayrakları aynen yazar */if(!sv||!kitle.value.trim()||kitle.value===kitleSv){kitle.value=b.kitle||'';kitleSv=sv?kitle.value:b.kitleSv}if(AD.amac[b.amac]){amac.value=b.amac;amacSec=sv===true||b.amacSec===true}if(AD.ton[b.ton]){ton.value=b.ton;tonSec=sv===true||b.tonSec===true}/* F11d-5: yaratıcıda brif tarzı Stil seçimine yazılmaz (geri al eski değeri yazar) */if(b.tarz&&(b===onceki||!kipU.yaratici())&&(b.tarz===S.TARZ_OTO||S.TARZ.indexOf(b.tarz)>=0))o.tarz.value=b.tarz;if(b.akis)ak.geri(b.akis);else n=ak.doldur(b.yonetim,b.konu);/* F12-6: Geri al brif durumunu aynen yazar; yaratıcı istem yanıtı (liste alanlı) Brif ayrıntılarını doldurur */if(br){if(b.brif)br.geri(b.brif);else if(sv&&Array.isArray(b.ana_mesajlar))br.doldur(b)}sayac();alanHata(konu,'');return n}
  /* AX15 (A 3.2) + inceleme #4: AI'ın Ayrıntılar'da gerçekten değiştirdiği alan sayısı: doldur öncesi anlık (onceki) ile sonrası karşılaştırılır (AR.aiAlanSay); elle eklenen madde sayılmaz, gönderiden brifte dil/süre/oran da sayılır; özet satırı ve şerit metni için */function aiSay(){return AR.aiAlanSay(onceki,anlik(),{brif:!!(br&&!br.kok.hidden),pt:ptSecim,secim:{dil:o.dil.value,sure:o.sure.value,oran:o.oran.value}})}function geriYukle(){if(!onceki)return;doldur(onceki);onceki=null;/* F18-2: posttan dil/süre/oran seçimlerini de değiştirdiyse eskisi yazılır, adresteki ?kaynak= silinir */var sc=ptSecim;ptSecim=null;if(sc){o.dil.value=sc.dil;o.sure.value=sc.sure;o.oran.value=sc.oran;kaynakUrl('')}geriAl.hidden=true;if(puIst){puIst.sifirla();puIst.kok.hidden=true}AR.ayrintiOzet(sm,0,EN);yaz('not',T('Önceki istem geri yüklendi.','The previous prompt was restored.'));konuK.after(not);konu.focus()}/* UX bölüm 4 (G5-2, O5): Geri al düğme satırında değil, sonucu söyleyen şeridin tek eylemi (ck-uyari--ok); satırda yine 3 düğme, tek birincil Video oluştur */function gelOk(m,od){if(!BR.durum){geriAl.hidden=false;yaz('not',m);return}BR.durum(not,{EN:EN,metin:m,eylem:{yazi:T('Geri al','Undo'),fn:geriYukle}});not.classList.add('ck-uyari--ok');/* AX15 (A 3.2): başarı şeridi textarea'nın hemen altında, "Bu istem nasıl?" onun altında; görünmüyorsa en yakın kenara kaydırılır */konuK.after(not);if(puIst)not.after(puIst.kok);not.hidden=false;geriAl.hidden=true;duyur(m);try{not.scrollIntoView({block:'nearest'})}catch(_){}/* inceleme: gönderiden brif (sayfa açılışı) odağı taşımaz; ilk Enter brifi geri almasın */if(od&&!f.contains(d.activeElement))try{not.querySelector('button').focus()}catch(_){}}
  /* İstemi geliştir: kısa fikir → brif (konu, kitle, amaç, ton, tarz); video hakkı düşmez, aynı fikir önbellekten gelir */
  function gelistir(){if(mesgul)return;if(aiNot){notGizle(gel);yaz('not',aiNot);return}var k=konuDogru();if(!k)return;notGizle(gel);
    mesgulYap(gel);duyur(T('İstem geliştiriliyor…','Improving the prompt…'));
    var ig={mod:'istem',fikir:k,dil:o.dil.value};if(kipU.yaratici())ig.kip='yaratici';istek(ig,30000).then(function(y){bitir();var b=y&&y.brif;
      if(!b||typeof b.konu!=='string'||[...b.konu.trim()].length<3){yaz('not not-hata',hataYazi({kod:'invalid_output',mod:'istem'}));not.focus();return}
      ptSecim=null;onceki=anlik();var an=doldur(b,true),n=aiSay();AR.ayrintiOzet(sm,n,EN);if(puIst){puIst.sifirla();puIst.kok.hidden=false}gelOk(!n?(an?T('İstem geliştirildi; Akış da dolduruldu.','Prompt improved; Flow is filled in.'):T('İstem geliştirildi.','Prompt improved.')):an?T('İstem geliştirildi; Ayrıntılar ve Akış da dolduruldu.','Prompt improved; Details and Flow are filled in.'):T('İstem geliştirildi; Ayrıntılar da dolduruldu.','Prompt improved; Details are filled in.'),true);
    },function(r){bitir();yaz('not not-hata',hataYazi(r),r,gelistir);notOdak(r,gel)});
  }
  /* F10 U7: plan tohumu istemciden (sözleşme: 32 bit tamsayı, önbellek anahtarında). Hata sonrası tekrar aynı tohumla gider (önbellek
     isabeti, hak düşmez); başarılı plandan sonra yeni gönderim yeni tohum = yeni iskelet. Kompozitör sunucunun tohumu ve iskeletiyle kurar. */
  var planTohum=null;
  f.addEventListener('submit',function(e){e.preventDefault();if(mesgul)return;OZ.iptal();kaynakUrl('');
    if(planNot){notGizle(gonder);/* E3': 10/10 metni ikinci kez yazılmaz; duyurulur, odak uyarının "Bir taslak sil" düğmesine */if(dlU&&dlU.isConnected){duyur(planNot);dlU.querySelector('button').focus()}else if(pn)pn.focus();else yaz('not',planNot);return}
    var k=konuDogru();if(!k)return;notGizle(gonder);/* inceleme: doğrulama hatası sonuç şeridini (Geri al) silmez */
    /* kaux4 (VE-2): plan sunucuda alındı (aylık Video+Görsel hakkı, yaratıcıda sahne kredisi harcandı): üst çubuktaki hap ve balon bir kez tazelenir (hak-cip.js smcHak.tazele; Stüdyo sayfasında kabuk sorar, sürerken aynı söz). ac, dur ya da (inceleme) istemci hata yolu (geçersiz film, işleyici istisnası) */function hakTaze(){var H=w.smcHak;if(H&&typeof H.tazele==='function')H.tazele()}var v=o.oku();if(!v){ay.open=true;o.renk.ilk.focus();return}var yar=kipU.yaratici(),lgA={blob:o.logo.blob,bmp:o.logo.bmp,ayar:o.logo.ayar};
    /* AX4: tek başlangıç duyurusu (kilit satırının metni); aşamalar sessiz ilerler, sonuç ya da hata sonda duyurulur. Yaratıcıda plan isteği ilk aşamada kalır */mesgulYap(gonder);if(il)il.basla({ust:yar?0:3,uzun:!yar});duyur(KB.u);
    var pid=projeId(),govde={mod:'plan',proje_id:pid,konu:k,kitle:kitle.value.trim(),amac:amac.value,ton:ton.value,kaynakli_rakam:rak.value.trim(),
      sure:v.sure,oran:v.oran==='4:5'?'9:16':v.oran,dil:v.dil,tarz:v.tarz,palet:v.palet};
    if(v.palet==='marka')govde.renkler=v.renkler;if(v.tarz===S.TARZ_OTO)govde.kacin=sonTarzlar();
    var yn=ak.oku();if(yn)govde.yonetim=yn;var KM=w.SmcAvKompozitor;if(planTohum==null&&KM)planTohum=KM.yeniTohum();if(planTohum!=null)govde.tohum=planTohum;if(yar)govde.kip='yaratici';if(yar&&!amacSec)delete govde.amac;if(yar&&!tonSec)delete govde.ton;/* F11d-5: yaratıcı şablonsuz: tarz oto, son tarz listesi (kacin) gitmez */if(yar){govde.tarz=S.TARZ_OTO;delete govde.kacin}/* video3 F6 */if(yar&&OZ.k7Acik()){govde.kabuk=7;if(!o.dokundu&&v.palet==='smc-amber')govde.paletSec=true}/* F12-6: Brif ayrıntıları yalnız Yaratıcıda gider (silinen madde listede yok) */if(yar&&br){var be=br.oku();if(be)govde.brif_ek=be}if(KA)KA.govde(govde,yar);/* F11b: son görsel diller (yalnız Yaratıcı açık hesapta; kanon dışı) */if(OZ.K()&&OZ.K().acik){var gdl=AK.dilOku(w);if(gdl.length)govde.gecmis_dil=gdl}/* F18-3; Yaratıcı + Viral: kip yaratici + viral:true */var vir=!!vrA&&vrA.viral();if(vir){if(yar)govde.viral=true;else govde.kip='viral'}
    /* AX8 inceleme: 10/10 doluysa plan sunucuya gitmez (kredi harcanmaz); ret yaz()'da açılıştaki kutuyu kurar */doluRed().then(function(){return istek(govde,95000)},function(e){e.mod='plan';throw e}).then(function(y){try{
      if(!yar)bitir();planTohum=null;if(y.kalan)cipYaz(y.kalan);OZ.yanit(y);if(KA)KA.yanit(y,pid);/* F11c: sunucu filmindeki her sahne_i (kapanış dahil) → tur "ozel"; kod_id yer tutucusu temizlik/kompozitör sonrası dizini bulur */if(yar)OZ.isaretle(y.film,y);
      if(govde.paletSec&&y.film&&S.PALET.indexOf(y.film.palet)>=0)v.palet=y.film.palet;var r=S.aivideoTemizle(y.film,yar?{dil:v.dil,sure:v.sure,palet:v.palet,tarz:y.film&&y.film.tarz,renkler:v.renkler,kaynakli:true,yaratici:true}:{dil:v.dil,sure:v.sure,palet:v.palet,tarz:v.tarz,renkler:v.renkler,kaynakli:true});
      if(!r.ok){bitir();hakTaze();yaz('not not-hata',hataYazi({kod:'invalid_output'}));not.focus();return}
      /* F10 U3: kompozitör tohum + paket yapısıyla akış/hareket/imza kurar; yoksa ya da hata olursa film olduğu gibi */if(KM)r.film=KM.yeniFilm(r.film,w,{sure:v.sure,tohum:r.film.tohum,iskelet:y.yapi});if(AK.k7Plan(y.film))r.film.kabuk=7;if(VRM)VRM.filmIsle(r.film,y);/* F11d-5: yaratıcı film şablon listesine (kacin) girmez */if(!yar)sonTarzEkle(r.film.tarz);AK.dilYaz(w,y.gorsel_dil);
      var akisNot=AK.sahneNot(y.uyarilar,EN);
      function ac(ozelNot){bitir();hakTaze();duyur(T('Video oluşturuldu: '+r.film.sahneler.length+' sahne.','Video created: '+r.film.sahneler.length+' scenes.')+(akisNot?' '+akisNot:'')+(ozelNot?' '+ozelNot:''));ID.sil();/* video açıldı: yazı yenilemede geri gelmez */
        duzenleyici({id:pid,film:r.film,oran:v.oran,sure:v.sure,logo:lgA.blob,logoBmp:lgA.bmp,logoAyar:lgA.ayar,uyarilar:r.uyarilar,akisNot:akisNot,ozelNot:ozelNot,tv:OZ.K()&&OZ.K().acik?{konu:k}:null,ip:puIst?puIst.durum():null})}
      /* özel sahne kodları paralel; Vazgeç bu aşamada yok (plan alındı, kredi harcandı) */if(!yar){ac('');return}/* plan alındı, kredi harcandı: yenilemede eski yazı gelmez; sahne hazırlığı hata verir ya da durursa form (ve kaydı) kalır */planAlindi=true;ID.sil();/* AX4 inceleme: odak Vazgeç'teyse gizlenmeden önce kilit satırına (kredi bilgisi okunur, odak gövdeye düşmez; duyuru değil) */var iO=d.activeElement===iptal;iptal.hidden=true;kb.textContent=KB.k;if(iO){kb.tabIndex=-1;try{kb.focus()}catch(_){}}if(il)il.ilerle(1,1);var dur=function(e){bitir();yaz(e?'not not-hata':'not',e?hataYazi(e):T('Sahne hazırlığı durduruldu.','Scene preparation was stopped.'));if(e)not.focus();hakTaze()};OZ.kodlar(r.film,y,pid,function(m){if(il)il.mesaj(m)}).then(function(m){/* F11c [D#18]: iptal edilen kuyruk null döner; eski plan düzenleyiciyi açmaz; F15: kilit açılır */if(m===null)dur();if(m!==null)ac(m)}).catch(function(e){dur(e||{})});
    /* F15: başarı işleyicisinden fırlayan istisna kilidi kilitli bırakmaz */}catch(_){bitir();hakTaze();yaz('not not-hata',hataYazi({kod:'invalid_output'}));not.focus()}},function(r){if(r&&r.kalan)cipYaz(r.kalan);if(r&&r.kod==='quota')cipYaz({ay:0,gun:KALAN?KALAN.gun:0});bitir();if(r&&sayi(r.kalanKredi)!==null)OZ.ayarla({kalan:r.kalanKredi});yaz('not not-hata',vir&&VRM.hata(r,EN)||hataYazi(r),r,tkP);notOdak(r,gonder)});
  });
  s.appendChild(f);s.appendChild(sonL);var mqG=w.matchMedia?w.matchMedia('(min-width: 1024px)'):null,orn=AR.ornek({M:M,S:S,EN:EN,AZ:AZ,genis:!!(mqG&&mqG.matches),kap:kok});/* AX12 (A 4.3): üretimde aşama listesi geniş ekranda örnek çerçevesinde (ck-iskelet), dar ekranda yapışkan satırda düğmenin üstünde; bitince örnek film döner */if(il)il.onizleme({on:orn,sira:sira,dugme:gonder,mq:mqG});
  /* örnek döşemesi yalnız istemi doldurur; planı başlatmaz */
  ornK=AR.ornekler({EN:EN,sec:ornSec});function ornSec(k){if(mesgul)return;konu.value=k;sayac();ak.konu(k);alanHata(konu,'');try{konu.focus()}catch(_){}}/* AX15 (A 2.2b): ≤560'ta 9:16 örnek film "Örneği oynat" açılırında */ornY();ornK.dur=ornDur;AR.basIzgara(s,ornK,AR.ornekKatla(orn,{EN:EN,mq:w.matchMedia?w.matchMedia('(max-width: 560px)'):null}));a.appendChild(s);
  /* F18-2: gönderiden brif (istem hakkı; video hakkı düşmez). Başarılıysa İstemi geliştir gibi doldurur, Geri al açılır; süre/oran/dil önerisi seçimlere yazılır */function posttanDoldur(pk){if(mesgul)return;notGizle(gel);mesgulYap(gel,PT);duyur(T('Gönderi brife çevriliyor…','Turning the post into a brief…'));
    var gv=ptYerel(pk),pg=function(g){var x={mod:'posttan',kaynak:pk,dil:o.dil.value};if(g)x.govde=g;return istek(x,30000)};pg(gv).catch(function(r){if(gv&&r&&r.kod==='too_large')return pg('');throw r}).then(function(y){bitir();var b=y&&y.brif;
      if(!b||typeof b.konu!=='string'||[...b.konu.trim()].length<3){yaz('not not-hata',hataYazi({kod:'invalid_output',mod:'posttan'}));return}
      onceki=anlik();ptSecim={dil:o.dil.value,sure:o.sure.value,oran:o.oran.value};if(b.dil==='tr'||b.dil==='en')o.dil.value=b.dil;if(S.SURE.indexOf(b.sure)>=0)o.sure.value=String(b.sure);if(ORANLAR.indexOf(b.oran)>=0)o.oran.value=b.oran;
      var an=doldur(b,true),n=aiSay();AR.ayrintiOzet(sm,n,EN);if(typeof y.kaynak==='string'&&/^k:[1-9][0-9]{0,11}$/.test(y.kaynak))kaynakUrl(y.kaynak);gelOk((!n?(an?T('Gönderiden brif hazırlandı; Akış da dolduruldu. Düzenle, sonra Video oluştur’a bas.','A brief was drafted from the post; Flow is filled in too. Edit it, then press Create video.'):T('Gönderiden brif hazırlandı. Düzenle, sonra Video oluştur’a bas.','A brief was drafted from the post. Edit it, then press Create video.')):an?T('Gönderiden brif hazırlandı; Ayrıntılar ve Akış da dolduruldu. Düzenle, sonra Video oluştur’a bas.','A brief was drafted from the post; Details and Flow are filled in too. Edit it, then press Create video.'):T('Gönderiden brif hazırlandı; Ayrıntılar da dolduruldu. Düzenle, sonra Video oluştur’a bas.','A brief was drafted from the post; Details are filled in. Edit it, then press Create video.'))+(y.govde===true?T(' Blog’daki düzenlemen kullanıldı.',' Your Blog edits were used.'):''));
    },function(r){bitir();var e=r&&r.kod?Object.assign({},r,{mod:'posttan'}):{kod:'ag',mod:'posttan'};yaz('not not-hata',hataYazi(e),e,function(){posttanDoldur(pk)});notOdak(e,gel)});
  }/* kbtakip (byux13 Sonraki iş): Blog'da gövdesi bu tarayıcıda düzenlenmiş taslak "Videoya çevir"de düzenlenmiş gövdeyle brife çevrilir (posttan govde; başlık sunucudaki kalır). Koşul kabuğun son kaydı studyo-son-blog: aynı taslak kimliği (d:<id>), aynı dil, ≤3 gün, metin ilk hâlden ('sunucu') farklı (studyo-blog.js yerelGovde ile aynı). Yoksa ya da başka taslağınsa Geçmiş'teki ilk hâl; başka cihazda da ilk hâl. Model ilk 4000 karakteri gördüğünden gövde 4000 kod noktasında kesilir. govde'yi tanımayan (eski) sunucu 413 verirse bir kez govde'siz istenir */function ptYerel(pk){var m=/^d:([1-9][0-9]{0,11})$/.exec(pk||''),k=null;if(!m)return '';try{k=JSON.parse(w.localStorage.getItem('studyo-son-blog')||'null')}catch(_){k=null}var y=k&&typeof k==='object'&&typeof k.ts==='number'?Date.now()-k.ts:NaN;if(!(y<=3*864e5&&y>=-6e4)||k.v!==1||k.lang!==(EN?'en':'tr')||!k.r||!Array.isArray(k.r.drafts)||!Array.isArray(k.r.draft_ids)||String(k.r.draft_ids[0])!==m[1])return '';var x=k.r.drafts[0];if(!x||typeof x!=='object'||typeof x.text!=='string'||typeof x.sunucu!=='string')return '';var t=x.text.trim(),s=x.sunucu.trim();return t&&s&&t!==s?Array.from(t).slice(0,4000).join(''):''}/* F18-2 [plan §2B]: başarılı doldurmadan sonra adres ?kaynak=k:<id> (EN ?source=) olur: yenileme/paylaşılan bağlantı taslak silinse de aynı brifi (24 saat önbellekten, hak düşmeden) getirir; Oluştur ve Geri al adresi temizler */function kaynakUrl(v){ptKay=v||'';try{var q=new URLSearchParams(w.location.search);q.delete('kaynak');q.delete('source');if(v)q.set(T('kaynak','source'),v);var k=q.toString();w.history.replaceState(w.history.state,'',w.location.pathname+(k?'?'+k:'')+w.location.hash)}catch(_){}}
  if(ptBekle){var pk=ptBekle;ptBekle='';posttanDoldur(pk)}
  /* F15: bfcache dönüşünde kilit kalmaz */w.addEventListener('pageshow',function(e){if(e.persisted&&mesgul&&f.isConnected){if(aktif)vazgec();else bitir()}});
})}

/* ---------- taslaklar (IndexedDB, son 10): depo, kayıt okuma/yazma ve 800 ms otomatik kayıt SmcAvTaslakDb'de (aivideo-taslak-db.js, AX2 Y1); 10/10 sınırı, sil + Geri al, bekleyen kayıt SmcAvTaslakYaz'da (aivideo-taslak-yaz.js) ---------- */
var TY=w.SmcAvTaslakYaz||null,TD=w.SmcAvTaslakDb||{kur:function(){return {}}},TK=TD.kur({S:S,OZ:OZ,VRM:VRM,AK:AK,SV:SV,TY:TY,EN:EN,ORANLAR:ORANLAR,logoAyarAl:logoAyarAl,duyur:duyur,taslaklar:taslaklar,P:function(){return P}}),dbAc=TD.dbAc,islem=TD.islem,sahip=TD.sahip,kayitOku=TK.kayitOku,sonTaslaklar=TK.sonTaslaklar,taslakKaydet=TK.taslakKaydet,doluMu=TK.doluMu,doluRed=TK.doluRed,kayitZamanla=TK.kayitZamanla,kayitIptal=TK.kayitIptal,kayitBosalt=TK.kayitBosalt;/* inceleme: modül yüklenemezse konsolda açıklama (kullanıcı motor kutusunu görür) */if(!w.SmcAvTaslakDb&&w.console&&w.console.warn)w.console.warn('[aivideo] aivideo-taslak-db.js yüklenemedi: taslaklar kapalı, önizleme açılmaz.');
/* F9D1: son kullanılan tarzlar (en çok 3, yalnız geçerli paket adları; kabuğun Studyo.depo'su); oto planda kacin olarak gider, model farklı paket seçer */
var SON_TARZ='smc-av-son-tarz',projeN=0;/* AX15 (A-5): cihazdaki proje sayısı (son okuma); başlangıç formu "Projeler (n)"ı kaymadan bununla çizer */
function tarzDepo(v){var St=w.Studyo;return St&&typeof St.depo==='function'?St.depo(SON_TARZ,v):null}
function sonTarzlar(){var a;try{a=JSON.parse(tarzDepo()||'[]')}catch(_){a=[]}
  return Array.isArray(a)?a.filter(function(x,i){return S.TARZ.indexOf(x)>=0&&a.indexOf(x)===i}).slice(0,3):[]}
function sonTarzEkle(t){if(S.TARZ.indexOf(t)>=0)tarzDepo(JSON.stringify([t].concat(sonTarzlar().filter(function(x){return x!==t})).slice(0,3)))}
/* F11b Benzerini yap: beğenilen projenin görsel dili + kurgu iskeleti, yeni konu; sunucu kip=yaratici zorlar, proje_id gövdede yok. t = yerel taslak ya da açık proje (yoksa null: süre/oran/palet varsayılan); aynı konu yalnız yerelde kayıtlı konuyla karşılaştırılır */function bzAc(V,x,t,b){var f=t&&t.film||null,ek=t&&t.tv&&t.tv.konu||'';V.benzerPanel({ad:x.baslik,gd:x.gorsel_dil,ayniKonu:function(k){return !!ek&&AK.ayniKonu(k,ek)},gonder:function(al,ilerle){var g=AK.benzerGovde(al,x.proje_id,{sure:t&&t.sure,oran:t&&t.oran,dil:f&&f.dil||(EN?'en':'tr'),palet:f&&f.palet,renkler:f&&f.renkler,gecmis_dil:AK.dilOku(w),kabuk:OZ.k7Acik()||f&&OZ.kabukOf(f)===7?7:3});if(!g)return Promise.reject({kod:'bicim'});return doluRed().then(function(){return istek(g,95000)}).then(function(y){if(y.kalan)cipYaz(y.kalan);OZ.yanit(y);if(!y.film)return Promise.reject({kod:'invalid_output'});var cid=[y.proje_id,y.benzer&&y.benzer.cocuk_id].filter(function(z){return typeof z==='string'&&/^[A-Za-z0-9_-]{8,64}$/.test(z)&&z!==x.proje_id})[0]||projeId();OZ.isaretle(y.film,y);var r=S.aivideoTemizle(y.film,{dil:g.dil,sure:g.sure,palet:g.palet||y.film.palet,tarz:y.film.tarz,renkler:g.renkler,kaynakli:true,yaratici:true});if(!r.ok)return Promise.reject({kod:'invalid_output'});var KM=w.SmcAvKompozitor;if(KM)r.film=KM.yeniFilm(r.film,w,{sure:g.sure,tohum:r.film.tohum,iskelet:y.yapi,benzer:{imza:y.benzer&&y.benzer.imza}});if(AK.k7Plan(y.film))r.film.kabuk=7;AK.dilYaz(w,y.gorsel_dil);var akisNot=AK.sahneNot(y.uyarilar,EN),un=y.uyari==='ayni_konu'?T('Konu öncekiyle aynıydı.','The topic was the same as before.'):'';return OZ.kodlar(r.film,y,cid,ilerle).then(function(ozelNot){return new Promise(function(ok){var go=function(bmp){duzenleyici({id:cid,film:r.film,oran:g.oran,sure:g.sure,logo:bmp?t.logo:null,logoBmp:bmp||null,logoAyar:t&&t.logoAyar,parca:t&&t.parca,uyarilar:r.uyarilar,akisNot:akisNot,ozelNot:ozelNot,tv:{tur:'benzer',ebeveyn_id:x.proje_id,ebeveyn_ad:x.baslik,konu:al.konu}});duyur(T('Benzer proje açıldı: '+r.film.sahneler.length+' sahne.','New project like it opened: '+r.film.sahneler.length+' scenes.')+(un?' '+un:'')+(akisNot?' '+akisNot:'')+(ozelNot?' '+ozelNot:''));ok()};if(t&&(t.logoBmpOz||t.logoBmp))go(t.logoBmpOz||t.logoBmp);else if(t&&t.logo)logoDogrula(t.logo).then(go,function(){go(null)});else go(null)})})},function(r){if(r&&sayi(r.kalanKredi)!==null)OZ.ayarla({kalan:r.kalanKredi});return Promise.reject(r)})}},b)}
function acTaslak(t,sessiz,sonra){var go=function(bmp){duzenleyici({id:t.id,film:t.film,oran:t.oran,sure:t.sure,logo:bmp?t.logo:null,logoBmp:bmp||null,logoAyar:t.logoAyar,uyarilar:[],ses:t.ses,parca:t.parca,kilit:t.kilit||null,tv:t.tv},sessiz);if(sonra)sonra()};if(t.logo)return logoDogrula(t.logo).then(go,function(){go(null)});go(null)}/* puan turu 2 (INP): "Aç" önce "Açılıyor…" boyar (ad da); ağır düzenleyici kurulumu bir sonraki boyamadan sonra başlar. Tek açılış bekçisi (acilan: aynı karede iki farklı Aç), dur() kilidi ertelenen anda da bakılır, hata/bitişte düğme eski hâline döner */var acilan=0;function acBoya(b,t,dur){if(acilan||b.getAttribute('aria-busy')==='true')return;acilan=1;var m0=b.textContent,l0=b.getAttribute('aria-label');b.setAttribute('aria-busy','true');b.textContent=T('Açılıyor…','Opening…');if(l0)b.setAttribute('aria-label',T('Açılıyor: ','Opening: ')+t.film.baslik);var geri=function(){acilan=0;b.removeAttribute('aria-busy');b.textContent=m0;if(l0)b.setAttribute('aria-label',l0)},hata=function(){geri();duyur(T('Proje açılamadı. Yeniden dene.','Could not open the project. Try again.'))};var git=function(){setTimeout(function(){if(dur&&dur()){geri();return}var p;try{p=acTaslak(t,false,geri)}catch(_){hata();return}if(p&&typeof p.then==='function')p.then(null,hata)},0)};if(w.requestAnimationFrame)w.requestAnimationFrame(git);else git()}
/* "Yeni oluştur": bekleyen kaydı hemen yaz, sonra seçim ekranı; kayitBosalt: ekran değişince, sekme gizlenince ya da sayfadan çıkınca da */
function yeniOlustur(){kayitIptal();if(P)taslakKaydet();baslangic()}/* AX10 (A 7.3): düzenleyici araç çubuğunun dar ekran "Diğer ▾" menüsü: l = [[ad, iş], …] → kit ck-acilir (data-ck-acilir-liste: klavyeyle açılınca odak ilk öğede; Esc kapatır, odak tetikleyiciye döner) */function ustDiger(l){var ac=el('div','ck-acilir av-ust-diger'),dg=dugme(T('Diğer','More'),'btn-cizgi btn-kucuk av-ust-diger-ac'),p=el('div','ck-acilir__panel'),ul=el('ul','ck-acilir__liste');p.id=uid('ud');p.hidden=true;dg.setAttribute('data-ck-acilir','');dg.setAttribute('data-ck-acilir-liste','');dg.setAttribute('aria-controls',p.id);dg.setAttribute('aria-expanded','false');if(AR.ikon)dg.appendChild(AR.ikon('asagi','av-ikon av-ust-diger-ok'));l.forEach(function(x){var li=el('li'),b=el('button','ck-acilir__oge',x[0]);b.type='button';b.addEventListener('click',x[1]);li.appendChild(b);ul.appendChild(li)});p.appendChild(ul);ac.appendChild(dg);ac.appendChild(p);/* AX10 inceleme 7: menü açıkken ekran 560'tan genişlerse kapanır (panel gizliyken aria-expanded="true" kalmaz); düğüm sayfadan çıkınca dinleyici kalkar */var mq=w.matchMedia?w.matchMedia('(max-width:560px)'):null;function mqK(){if(!dg.isConnected){mq.removeEventListener('change',mqK);return}if(!mq.matches&&dg.getAttribute('aria-expanded')==='true')dg.click()}if(mq&&mq.addEventListener)mq.addEventListener('change',mqK);return ac}
/* açılış: ?taslak=<id> (EN ?draft=) o taslağı açar; yoksa (E1r §10.1) başlangıç formu, son taslaklar formun altında. ?yeni=1 (EN ?new=1) eski bağlantılar için okunur (sayfa başına bir kez). igux12: taslakla birlikte editore=1 (İçerik geçmişi "Editör’de düzenle") proje açılınca Editör onay penceresini bir kez açar (edOto); parametre de adresten silinir, yenilemede pencere yeniden açılmaz */
var otoYapildi=false,ptBekle='',ptKay='',ID=AR.istemDepo({w:w}),istemYaz=null,gidiyor=false;/* F18-2 Posttan videoya: ?kaynak=d:|k:|j:<id> (EN ?source=) bir kez okunur, adres çubuğundan silinir; boş başlangıç formu açılınca brif sunucudan doldurulur (video kendiliğinden üretilmez) */
function otoParam(){var r={id:'',var_:false,yeni:false,ed:false};try{
  var q=new URLSearchParams(w.location.search),ad=['taslak','draft','yeni','new','kaynak','source'],v=false,kq=q.get('kaynak')||q.get('source')||'';if(/^[dkj]:[1-9][0-9]{0,11}$/.test(kq))ptBekle=kq;r.id=q.get('taslak')||q.get('draft')||'';r.var_=q.has('taslak')||q.has('draft');r.yeni=q.has('yeni')||q.has('new');r.ed=q.get('editore')==='1';ad.concat('editore').forEach(function(k){if(q.has(k)){v=true;q.delete(k)}});if(v){var k=q.toString();w.history.replaceState(w.history.state,'',w.location.pathname+(k?'?'+k:'')+w.location.hash)}}catch(_){}if(!/^[A-Za-z0-9_-]{8,64}$/.test(r.id))r.id='';return r}
/* UX bölüm 7 (B13-1): açılan projenin onayı kalıcı kutu değil kit bildirimi (ck.toast başarı, 6 sn, role=status ile kendisi duyurur); bulunamadı notu ve kit yoksa eski kutu */function otoNot(m,t){if(t&&w.ck&&typeof w.ck.toast==='function'){w.ck.toast({metin:m,tur:'basari'});return}var k=el('div','av-oto');k.appendChild(el('p','not',m));var e=t?alan.querySelector('.av-ust > .av-eylem'):null;if(e&&e.parentNode)e.parentNode.insertBefore(k,e.nextSibling);else alan.insertBefore(k,alan.firstChild);duyur(m)}
function otoAc(){if(otoYapildi){baslangic();return}otoYapildi=true;var r=otoParam();/* video3 ara: yenilemede yazı geri gelir (aivideo-arayuz.js istemDepo). ?yeni = boş başlangıç; ?kaynak= metni ezilmez (kayıt aynı gönderinin düzenlenmiş briflerindense o gelir, gönderi yeniden istenmez) */function dondur(){var b=r.yeni?null:ID.oku();if(r.yeni)ID.sil();if(ptBekle){if(!b||b.kaynak!==ptBekle)b=null;else{kaynakUrl(ptBekle);ptBekle=''}}if(b)try{baslangic(b);return}catch(_){ID.sil()}baslangic()}if(ptBekle||r.yeni||!r.var_||!w.indexedDB){dondur();if(r.var_&&!w.indexedDB)otoNot(T('Bu tarayıcı projeleri saklayamıyor; yeni bir proje başlatabilirsin.','This browser cannot store projects; you can start a new one.'),null);return}
  var karar=false,yer=el('p','not',T('Projelerin kontrol ediliyor…','Checking your projects…'));alan.textContent='';var zYer=setTimeout(function(){if(!karar)alan.appendChild(yer)},300);
  function bitir(t,m){if(karar)return;karar=true;clearTimeout(saat);clearTimeout(zYer);if(!t){dondur();if(m)otoNot(m,null);return}acTaslak(t,true,function(){if(!(r.ed&&edOto(P)))otoNot(m,t)})}var saat=setTimeout(function(){bitir(null,'')},4000);
  sonTaslaklar().then(function(l){var b=null;for(var i=0;i<l.length;i++)if(l[i].id===r.id)b=l[i];bitir(b,b?T('Proje açıldı · ','Project opened · ')+b.film.baslik:T('İstenen proje bu cihazda bulunamadı. ','The requested project was not found on this device. ')+(l.length?T('Yeni bir proje başlatabilir ya da aşağıdaki son projelerden birini açabilirsin.','Start a new project or open one of the recent projects below.'):T('Yeni bir proje başlatabilirsin.','You can start a new project.')))},function(){bitir(null,'')})}/* igux12: ?taslak=<id>&editore=1 ile açılan projede var olan "Editör’de düzenle" onay penceresi (aivideo-editore.js) bir kez açılır; dışa aktarma yalnız pencerede onaylanınca başlar. Kit penceresi yoksa düğme onaysız aktarırdı: o zaman hiçbir şey yapılmaz. Editör kapalı ya da kilitliyse sessizce bırakılır; hak henüz gelmediyse smc:editor en çok 10 sn beklenir. Pencere açılmadan önce Dışa aktar sekmesi seçilir: Vazgeç'te odak düğmeye döner, aktarımın durumu orada görünür. Pencere açıldıysa "Proje açıldı" bildirimi gösterilmez: pencere dışı bölge inert olduğundan duyurulmaz, perdenin arkasında kalır; edOto pencere açtıysa true döner */
function edOto(pp){var b=pp&&pp.edB,zm=0,ac=false;if(!b)return ac;function dene(){if(P!==pp||!b.isConnected)return true;if(b.hidden){var e=w.smcHak&&w.smcHak.editor;return !!e&&e.acik!==null}var ck=w.ck;if(!ck||!ck.modal||typeof ck.baslat!=='function'||d.querySelector('dialog[open]'))return true;if(pp.sk)pp.sk.ac(b);b.click();ac=!!d.querySelector('dialog[open]');return true}function ol(){if(dene())son()}function son(){clearTimeout(zm);d.removeEventListener('smc:editor',ol)}if(dene())return ac;d.addEventListener('smc:editor',ol);zm=setTimeout(son,10000);return ac}function tarihYaz(t){try{return new Date(t).toLocaleString(EN?'en-GB':'tr-TR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}catch(_){return ''}}
function taslaklar(geri){geri=geri&&typeof geri==='object'&&typeof geri.konu==='string'?geri:null;goster(function(a){
  /* UX bölüm 7 (O2/O3/O13/O15): görünüm SmcAvTaslakListe modülünde (aivideo-taslak-liste.js): saklama tek cümle + n / 10 sayacı, yüklemede iskelet, boşta ck-durum (tek eylem "Yeni video başlat" = başlangıç formu), açılamazsa ck-durum--hata + Tekrar dene; satır = palet küçük resmi + süre, satırın tamamı Aç, Sil hayalet. AX16: kart "Projeler"; saklama cümlesi + sayaç Tüm projeler panelinde (Beğendiklerim'de yok); Beğendiklerim aynı satır bileşeni (satir + yerel film paleti); alttaki Geri yerine kartın üstünde "‹ Yeni video" (kit §4.2) */var s=bolum('av-taslak-b',T('Projeler','Projects')),TL=w.SmcAvTaslakListe.kur({d:d,EN:EN,PL:PL}),ust=TL.ust(),gy=TL.geriGit(function(){baslangic(geri)});
  var ol=el('ul','av-taslaklar'),bos=el('div','av-taslak-durum'),tk=el('div','av-taslak-kap'),tp=el('div','av-sekme-panel');tp.appendChild(ust.kok);tp.appendChild(bos);tp.appendChild(ol);tk.appendChild(tp);s.appendChild(tk);var yerel={};tvAl(function(V){var bp=el('div','av-sekme-panel'),bl=V.liste({satir:TL.satir,tarzAd:function(t){return ad('tarz',t)},film:function(id){return yerel[id]||null},yerel:function(id){return !!yerel[id]},gelistir:function(x){sonTaslaklar().then(function(l){var t=l.filter(function(z){return z.id===x.proje_id})[0];if(t)acTaslak(t,false,function(){if(P&&P.id===t.id)P.glIste=true});else duyur(T('Bu proje bu cihazda yok.','This project is not on this device.'))},function(){})},benzer:function(x,b){sonTaslaklar().then(function(l){bzAc(V,x,l.filter(function(z){return z.id===x.proje_id})[0]||null,b)},function(){bzAc(V,x,null,b)})}});bp.appendChild(bl.kok);tk.appendChild(V.sekmeler(tp,bp,function(i){if(i===1)bl.yukle(false)}).kok)});
  a.appendChild(gy);a.appendChild(s);function um(t){return t.film.sahneler.length+T(' sahne · ',' scenes · ')+t.sure+T(' sn · ',' s · ')+ad('oran',t.oran)+(t.tarih?' · '+tarihYaz(t.tarih):'')}
  function yukle(){if(!ol.children.length)TL.yukleniyor(ol,bos);sonTaslaklar().then(function(ham){
    var l=ham;TL.bitti(ol,bos);yerel={};l.forEach(function(t){yerel[t.id]=t.film||true});
    var bk=(TY?TY.bekleyenler():[]).map(kayitOku).filter(function(t){return t&&!yerel[t.id]});if(!(l.length||bk.length))TL.bos(bos,function(){baslangic(geri)});ust.sayac(l.length,TY?TY.metin('dolu',EN):'');
    bk.forEach(function(t){var r=TL.satir({film:t.film,etiket:T('Kaydedilmedi','Not saved'),ust:um(t)}),ac=r.ac;ac.addEventListener('click',function(){acBoya(ac,t)});ol.appendChild(r.li)});
    l.forEach(function(t){var r=TL.satir({film:t.film,etiket:AK.cocukEtiket(t.tv,EN),ust:um(t),sil:true}),ac=r.ac,sil=r.sil;ac.addEventListener('click',function(){acBoya(ac,t)});
      /* E3' (UX-PLAN §2.1): onaysız siler, ham kayıt (logo Blob dahil) bellekte; "Geri al" (kitin kalıcı eylemli toastu) aynen geri yazar. Bildirim bileşeni yoksa eski onay kutusu kalır. Boşalan yere bekleyen (kaydedilemeyen) proje yazılır */
      var silGit=function(){(TY?dbAc().then(function(db){return TY.sil(db,t.id).then(function(ham){return TY.bosalt(db,kayitOku,sahip()).then(function(n){return [ham,n]})})}):islem('readwrite',function(st){return st.delete(t.id)}).then(function(){return [null,0]})).then(function(x){var ham=x[0],h=s.querySelector('h2'),ek=x[1]?T('Kaydedilmemiş proje kaydedildi.','The unsaved project was saved.'):'';yukle();if(h)h.focus();
        if(!ham||!TY.geriBildirim({en:EN,odakGeri:h,ek:ek,geriFn:function(){dbAc().then(function(db){return TY.geriYaz(db,ham,kayitOku)}).then(function(y){if(y==='dolu')TY.bekle(ham);yukle();duyur(y==='dolu'?TY.metin('geriDolu',EN):y?T('Proje geri alındı.','Project restored.'):T('Bu projenin daha yeni bir sürümü kayıtlı; o korundu.','A newer version of this project is saved; it was kept.'))},function(){duyur(T('Proje geri alınamadı.','Could not restore the project.'))})}}))duyur(T('Proje silindi.','Project deleted.')+(ek?' '+ek:''))},function(){duyur(T('Proje silinemedi.','Could not delete the project.'))})};
      sil.addEventListener('click',function(){if(TY&&w.ck&&typeof w.ck.toast==='function')silGit();else onay(T('Proje silinsin mi?','Delete this project?'),T('"'+t.film.baslik+'" bu cihazdan kalıcı olarak silinir.','"'+t.film.baslik+'" will be permanently removed from this device.'),T('Sil','Delete'),sil,silGit)});
      ol.appendChild(r.li)});
  },function(){TL.bitti(ol,bos);TL.hata(bos,yukle)})}
  yukle();
})}

/* ---------- düzenleyici ---------- */
function oynatDur(){if(oy&&oy.ses)oy.ses.dur();if(oy&&oy.cal){oy.cal=false;if(oy.raf)cancelAnimationFrame(oy.raf);oy.raf=0;if(oy.guncelle)oy.guncelle()}}
/* ---------- dışa aktarma (F6): SmcAvDisa (kodlama/kayıt) + SmcAvSes (ses); hepsi cihazda, ağ isteği yok ---------- */
var DISA_UYARI={kalite_720:['Bu cihaz 1080p kodlayamıyor; video 720p çıkar.','This device cannot encode 1080p; the video will be 720p.'],
  aac_yok:['Bu tarayıcı sesi hızlı kodlayamıyor; video gerçek zamanlı kaydedilir.','This browser cannot encode audio quickly; the video is recorded in real time.'],
  ses_eklenemedi:['Bu tarayıcı sesi MP4’e ekleyemiyor; video sessiz çıkar, sesi ayrıca WAV olarak indirebilirsin.','This browser cannot add audio to MP4; the video is silent and you can download the audio separately as WAV.'],
  webm:['Bu tarayıcı yalnız WebM kaydedebiliyor. Instagram/TikTok bu biçimi kabul etmeyebilir; Chrome ya da Safari ile dışa aktar.','This browser can only record WebM. Instagram/TikTok may not accept this format; export with Chrome or Safari.']};
var DISA_HATA={iptal:['Dışa aktarma iptal edildi.','Export cancelled.'],kodlama:['Video kodlanamadı; 720p ile yeniden dene.','The video could not be encoded; try again at 720p.'],
  denetim:['Oluşan dosya doğrulanamadı; yeniden dene.','The file could not be verified; try again.'],kayit:['Kayıt tamamlanamadı; sayfayı açık tutup yeniden dene.','Recording failed; keep the page open and try again.'],
  destek:['Bu tarayıcı video dışa aktarmayı desteklemiyor. Masaüstü Chrome ya da güncel Safari kullan.','This browser cannot export video. Use desktop Chrome or an up-to-date Safari.'],
  film:['Film okunamadı; sayfayı yenile.','The film could not be read; reload the page.'],
  arkaplan:['Sekme arka plandayken tarayıcı kodlamayı durdurdu; sayfayı açık tutup tekrar başlat.','The browser stopped encoding while the tab was in the background; keep the page open and start again.'],kapak:['Kapak oluşturulamadı.','The cover could not be created.']};
/* F8d: sesK verilirse ses kipi, müzik, ses dosyası ve düzey kaydıraçları oraya (Ayarlar › Ses ve müzik) kurulur */
function disaPanel(sv,sesK){
  var D=w.SmcAvDisa,SS=w.SmcAvSes,b=bolum('av-ihr-b',T('Kapak ve dışa aktar','Cover and export'),'av-disa'),bos=function(){},sk=sesK||b;
  if(!D||!SS||!w.AivideoMux){var hp=el('p','not not-hata',T('Dışa aktarma bileşeni yüklenemedi; sayfayı yenile.','The export component did not load; reload the page.'));b.appendChild(hp);return {b:b,yenile:bos,kapat:bos,ms:null,hata:hp}}
  var MT=SS.METIN[EN?'en':'tr'],IOS=D.ios(),DUSUK=D.dusukBellek?D.dusukBellek():IOS,kalElle=false,mat=null,matA='',sira=0,isNo=0,ab=null,edaB=false,url=null,dosya=null,sonSes=null,sesNot='';
  function hata(x){var k=x&&x.kod;if(k&&x.ses&&MT.hata[k])return MT.hata[k];return (DISA_HATA[k]||['Bir sorun oluştu; yeniden dene.','Something went wrong; try again.'])[EN?1:0]}
  b.appendChild(el('p','av-yazi',T('Video bu cihazda üretilir; hiçbir dosya sunucuya gönderilmez.','The video is rendered on this device; no file is sent to a server.')));
  var iz=el('div','av-izgara'),kp=el('select'),kal=AR.segment({EN:EN,baslik:T('Çözünürlük','Resolution'),liste:[['1080','1080p'],['720','720p']],deger:IOS?'720':'1080',ipucu:IOS||DUSUK?T('Bu cihazda 720p daha hızlı ve güvenli.','720p is faster and safer on this device.'):null});
  /* UX 9 inceleme 4 (O5): "Ses" sekmesinin altında alan adı tekrar etmesin; değer ve davranış aynı */var ses=AR.segment({EN:EN,baslik:T('Ses kaynağı','Audio source'),liste:[['sentez',T('Müzik','Music')],['dosya',T('Kendi ses dosyam','My own audio file')],['yok',T('Ses yok','No audio')]],deger:'sentez'});
  /* UX bölüm 12 (B06-4, O9): kapak karesi kit ck-secim deseni (select.ck-girdi; nötr, amber yok) */kp.className='ck-girdi';iz.appendChild(kal);iz.appendChild(alanK(T('Kapak karesi','Cover frame'),kp));var ks=el('span','ck-secim');kp.parentNode.insertBefore(ks,kp);ks.appendChild(kp);b.appendChild(iz);sk.appendChild(ses);
  /* F8: telifsiz parça kitaplığı (SMC üretimi, cihazda sentez); "Otomatik" önceki çıktının aynısı */
  var sesD=function(){if(P&&P.sesDegisti)P.sesDegisti()};
  var ms=SV&&SS.PARCALAR?SV.muzikSecici({EN:EN,SS:SS,tarz:function(){return P.film.tarz},deger:P.parca,duyur:duyur,degisti:function(v){P.parca=v;sesD()}}):null;if(ms)sk.appendChild(ms.kok);
  var dK=el('div','av-disa-dosya'),dos=girdi('file');dos.accept=SS.KABUL;dK.hidden=true;
  dK.appendChild(el('p','not not-uyari',MT.telif));var dosK=alanK(T('Ses dosyası','Audio file'),dos,MT.dosyaIpucu);dK.appendChild(dosK);sk.appendChild(dK);/* UX 9 (O9): yerel Dosya Seç yerine logo ile aynı düğme + dosya adı (aivideo-ayrinti.js dosya, tur ses) */var dsy=AY&&AY.dosya?AY.dosya({EN:EN,i:dos,k:dosK,tur:'ses'}):null;
  var dz=el('div','av-izgara');
  function kaydirac(et,v){var r=girdi('range',v);r.min='0';r.max='100';r.step='5';r.className='av-kaydirac';
    var f=function(){r.setAttribute('aria-valuetext',T('%'+r.value,r.value+'%'))};r.addEventListener('input',f);f();dz.appendChild(alanK(et,r));return r}
  var mz=kaydirac(MT.muzikDuzeyi,'80'),ef=kaydirac(MT.efektDuzeyi,'100');sk.appendChild(dz);mz.addEventListener('change',sesD);ef.addEventListener('change',sesD);
  var yak=kutucuk(T('Altyazıyı videoya yak (alt bant)','Burn subtitles into the video (lower band)'),false);b.appendChild(yak.k);
  var bic=el('p','av-disa-bicim'),uy=el('ul','av-disa-uyari');b.appendChild(bic);b.appendChild(uy);
  var E=el('div','av-eylem'),git=dugme(T('Videoyu dışa aktar','Export video'),'btn-ana',baslat);git.setAttribute('data-birincil','');
  var iptal=dugme(T('İptal','Cancel'),'btn-cizgi',function(){if(ab)ab.abort()});iptal.hidden=true;
  E.appendChild(git);E.appendChild(iptal);if(PY)PY.hazir(git);b.appendChild(E);/* UX bölüm 12 (B06-1): ek dosyalar tek grup (Kapak + "Altyazı: SRT VTT"), "Editör’de düzenle" ayrı grup (aivideo-arayuz.js disaDosyalar) */
  b.appendChild(AR.disaDosyalar({EN:EN,kapak:kapakIndir,srt:function(){indir(new Blob([D.srt(P.film,FPS)],{type:'application/x-subrip'}),D.dosyaAdi(P.film.baslik,'srt',P.film.tohum))},vtt:function(){indir(new Blob([D.vtt(P.film,FPS)],{type:'text/vtt'}),D.dosyaAdi(P.film.baslik,'vtt',P.film.tohum))}}));
  /* E1r §10.1 m4: "Editör’de düzenle" (aivideo-editore.js): dışa aktarılan video Kütüphane’ye, her sahne ayrı klip, yeni Editör projesi; taslak değişmez. Ayrı grup (AI Video ile Editör ayrı ürün; yalnız aktarım) */var edY=el('div','av-disa-editor');b.appendChild(edY);
  var EDA=w.SmcAvEditore&&w.SmcAvEditore.kur?w.SmcAvEditore.kur({EN:EN,yer:edY,film:function(){return P.film},oran:function(){return P.oran},fps:FPS,sure:function(f){return M.kareSayisi(f,FPS)/FPS},kareler:function(f){return S.sahneKareleri(f,FPS)},disa:function(){if(!ab)baslat();edaB=!!ab;return !!ab}}):null;
  var yok=el('p','not not-hata');yok.id=uid('yok');yok.hidden=true;b.appendChild(yok);
  if(!EDA)edY.hidden=true;else P.edB=EDA.kok.querySelector('.av-ed-dugme');/* açıklama satırı Editör durumuna göre aivideo-editore.js içinde (kilitliyken kilit notu görünür; inceleme 2) */
  /* UX bölüm 12 (B07-2/3, O4): ilerleme + "Sayfa açık kalsın" bandı çubukta, düğmenin yanında (AR.cubuk ilerleme: taşınır); seyrek duyuru */var IL=AR.disaIlerleme({EN:EN}),il=IL.kok;b.appendChild(il);
  var son=el('div','av-disa-sonuc');son.hidden=true;b.appendChild(son);
  /* sonuç/hata notu duyur() ile bir kez okunur (canlı bölge değil: ölçümde "Video hazır" iki kez okunuyordu) */var not=el('p','not');not.hidden=true;b.appendChild(not);

  function indir(blob,ad){var u=URL.createObjectURL(blob),a=el('a');a.href=u;a.download=ad;a.hidden=true;d.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},60000)}
  function serbest(){if(PY&&git)PY.hazir(git);if(url){URL.revokeObjectURL(url);url=null}son.textContent='';son.hidden=true}
  function filmSure(){return M.kareSayisi(P.film,FPS)/FPS}
  function kapakListe(){var v=kp.value||'0',n=P.film.sahneler.length;if(kp.options.length===n)return;kp.textContent='';
    for(var i=0;i<n;i++){var o=el('option',null,T('Sahne ','Scene ')+(i+1)+(i===0?T(' (kapak yazısı)',' (cover text)'):''));o.value=String(i);kp.appendChild(o)}
    kp.value=Number(v)<n?v:'0'}
  function kapakIndir(e){var t=e&&e.currentTarget;if(t)t.setAttribute('aria-busy','true');
    /* F15: kapak Otomatik kararını ve renge uyumlu logoyu bekler */Promise.all([kararAl(),P.turP]).then(function(x){return D.kapak(JSON.parse(JSON.stringify(P.film)),{oran:P.oran,kalite:Number(kal.value),sahne:Number(kp.value)||0,logo:P.logoBmp,logoAyar:P.logoAyar,yak:yak.i.checked,logoKarar:x[0]})}).then(function(bl){
      if(t)t.removeAttribute('aria-busy');indir(bl,D.dosyaAdi(P.film.baslik+(EN?' cover':' kapak'),'jpg',P.film.tohum));duyur(T('Kapak indirildi.','Cover downloaded.'))},
      function(x){if(t)t.removeAttribute('aria-busy');notYaz('not not-hata',hata(x))})}
  function notYaz(s,m){not.className=s;not.textContent=m;not.hidden=!m;if(m)duyur(m)}
  function yolAdi(y){return y==='mediarecorder-webm'?T('WebM (gerçek zamanlı)','WebM (real time)'):y==='mediarecorder-mp4'?T('MP4 (gerçek zamanlı)','MP4 (real time)'):T('MP4 (hızlı)','MP4 (fast)')}
  function matGoster(){uy.textContent='';var y=mat?mat.yol:'yok';
    if(y==='yok'){git.setAttribute('aria-disabled','true');yok.textContent=DISA_HATA.destek[EN?1:0];yok.hidden=false;git.setAttribute('aria-describedby',yok.id);bic.textContent='';return}
    yok.hidden=true;git.removeAttribute('aria-describedby');if(!ab)git.removeAttribute('aria-disabled');
    bic.textContent=T('Biçim: ','Format: ')+yolAdi(y)+' · '+mat.olcu.w+'×'+mat.olcu.h;
    mat.uyarilar.forEach(function(k){var m=DISA_UYARI[k]||(D.UYARI_METIN||{})[k];if(m)uy.appendChild(el('li','ipucu',m[EN?1:0]))})}
  /* E1.5: düşük bellekli cihazda (deviceMemory ≤ 4 ya da iOS) 60 sn üstü film varsayılan 720p; kullanıcı seçtiyse dokunulmaz */
  function kalVarsayilan(){if(kalElle||!D.varsayilanKalite)return;var v=D.varsayilanKalite({ios:IOS,dusuk:DUSUK,sureSn:filmSure()});if(kal.value!==v)kal.value=v}
  function yenile(){if(!P)return;kapakListe();kalVarsayilan();var s=ses.value;dK.hidden=s!=='dosya';dz.hidden=s==='yok';if(ms){ms.kok.hidden=s!=='sentez';if(s!=='sentez')ms.dur()}
    var a=P.oran+'|'+kal.value+'|'+(s!=='yok');if(a===matA)return;matA=a;var n=++sira;git.setAttribute('aria-disabled','true');
    D.matris(null,{oran:P.oran,kalite:Number(kal.value),ses:s!=='yok'}).then(function(m){if(n!==sira)return;mat=m;matGoster()},function(){if(n!==sira)return;mat=null;matGoster()})}
  kal.addEventListener('change',function(){kalElle=true});kal.addEventListener('change',yenile);ses.addEventListener('change',yenile);ses.addEventListener('change',sesD);
  dos.addEventListener('change',function(){alanHata(dos,'');dosya=dos.files&&dos.files[0]||null;sonSes=null;
    if(dosya){var c=SS.dosyaDenetle(dosya);if(!c.ok){alanHata(dos,MT.hata[c.kod]||'');dosya=null}}if(dsy)dsy.esitle(dosya);sesD()});
  /* sesHazirla(film) — dışa aktarılan film kopyasıyla; her ret ses hatası olarak işaretlenir (MT.hata metni seçilsin) */
  function sesHazirla(film,onizle,sg){var s=ses.value,sr=filmSure(),pc=ms?ms.deger():'oto',o={kaynak:s,muzikDuzeyi:Number(mz.value)/100,efektDuzeyi:Number(ef.value)/100,sure:sr};
    if(pc!=='oto')o.parca=pc;var kl=sv?sv.klipler():[];if(kl.length)o.seslendirme=kl;if(sg)o.sinyal=sg;
    /* önizleme 24 kHz (yarı iş); seslendirme varsa tam hız: konuşmayı doğrusal ara değerlemeyle seyreltmek cızırtı/aliasing yapar */
    if(onizle&&s==='sentez'&&!kl.length)o.ornekHizi=24000;
    var isle=function(x){if(x&&typeof x==='object'&&x.kod!=='iptal')x.ses=true;throw x};
    if(s!=='dosya')return Promise.resolve().then(function(){return SS.hazirla(film,o)}).catch(isle);
    if(!dosya){var x=new Error('bos');x.kod='bos';x.ses=true;return Promise.reject(x)}
    var p=sonSes&&sonSes.dosya===dosya&&Math.abs(sonSes.sure-sr)<0.01?Promise.resolve(sonSes.r):SS.kullaniciSes(dosya,{sure:sr,dusuk:DUSUK}).then(function(r){sonSes={dosya:dosya,sure:sr,r:r};return r});
    return p.then(function(r){if(!onizle&&(r.kirpildi||r.donguldu)){sesNot=r.kirpildi?MT.kirpildi:MT.donguldu;notYaz('not',sesNot)}o.dosya=r;return SS.hazirla(film,o)}).catch(isle)}
  /* F18-1: kelime kelime altyazı çizelgesi — yalnız altyazı yakılıyor + ses videoda + seslendirme klipleri kelime zamanlıysa; yoksa null (sahne altyazısı) */
  function kelimeAl(s){var A=w.SmcAvAltyazi;if(s==='yok'||!A||!sv||!yak.i.checked)return null;try{return A.cizelge(sv.klipler(),filmSure())}catch(_){return null}}
  /* görsel satır her yüzdede; ekran okuyucu yalnız aşama değişince ve %25 adımlarında (IL.yaz duyuru) */function ilerle(o,asama){var r=IL.yaz(o,asama);if(PY)PY.ilerle(r.y);if(r.duyuru)duyur(r.duyuru)}
  function bitir(){ab=null;iptal.hidden=true;git.removeAttribute('aria-busy');git.textContent=T('Videoyu dışa aktar','Export video');if(mat&&mat.yol!=='yok')git.removeAttribute('aria-disabled');kal.disabled=ses.disabled=false;IL.goster(false);IL.bant('')}
  function baslat(){
    if(ab||!mat||mat.yol==='yok'||git.getAttribute('aria-disabled')==='true')return;
    var yol=mat.yol,kayit=yol.indexOf('mediarecorder')===0,s=ses.value;
    if(s==='dosya'&&!dosya){alanHata(dos,T('Önce bir ses dosyası seç.','Choose an audio file first.'));if(P.sk)P.sk.ac(dK);(dsy?dsy.dugme:dos).focus();return}
    /* AudioContext yalnız bu tıklamada ve yalnız gerçek zamanlı kayıtta sesi akıtmak için (iOS jest kuralı: await'ten önce) */
    var bag=kayit&&s!=='yok'?SS.baglam():null;
    oynatDur();edaB=false;serbest();if(PY)PY.isliyor();notYaz('not','');IL.sifirla();sesNot='';
    ab=new AbortController();var no=++isNo,sin=ab.signal,film=JSON.parse(JSON.stringify(P.film)),ad=P.film.baslik,m=mat,sesBuf=null,
      /* F7: yayın kartı (açıklama + kapak) dışa aktarılan filmin anlık görüntüsünden üretilir; sonradan yapılan düzenleme karta sızmaz */
      anl={film:JSON.parse(JSON.stringify(P.film)),oran:P.oran,kalite:Number(kal.value),sahne:Number(kp.value)||0,logo:P.logoBmp,logoAyar:P.logoAyar,yak:yak.i.checked};
    /* O4: süren fiil; odak düğmede kalır (ilerleme yanında), sol sütuna atlamaz */git.setAttribute('aria-disabled','true');git.setAttribute('aria-busy','true');git.textContent=T('Dışa aktarılıyor…','Exporting…');iptal.hidden=false;kal.disabled=ses.disabled=true;IL.goster(true);/* UX 9: sonuç ve "Videoyu indir" Dışa aktar sekmesinde; odak çalınmaz */if(P.sk)P.sk.ac(b);
    IL.bant(kayit?T('Bu sekmeyi açık tut: kayıt gerçek zamanlı sürer ('+zaman(filmSure())+'), arka planda duraklar.','Keep this tab open: recording runs in real time ('+zaman(filmSure())+') and pauses in the background.')
      :T('Bu sekmeyi açık tut; arka planda duraklar.','Keep this tab open or the export pauses.'));
    ilerle(0,'ses');
    /* F15: ses + Otomatik kararı + renge uyumlu logo birlikte beklenir; yayın kartı aynı karar ve logoyu alır */Promise.all([s==='yok'?null:sesHazirla(film),kararAl(),P.turP]).then(function(x){var buf=x[0];sesBuf=buf;anl.logoKarar=x[1];anl.logo=P.logoBmp;if(sin.aborted){var x=new Error('iptal');x.kod='iptal';throw x}
      return D.aktar(film,{yol:yol,mime:m.mime,codec:m.avc,olcu:m.olcu,ses:buf,baglam:bag,logo:P.logoBmp,logoAyar:P.logoAyar,yak:yak.i.checked,logoKarar:x[1],sinyal:sin,kelime:kelimeAl(s),ios:IOS,dusuk:DUSUK,ilerleme:ilerle,
        gorunurluk:function(g){if(no!==isNo)return;var bm=kayit?(g?T('Kayıt duraklatıldı; devam etmesi için bu sekmeye dön.','Recording paused; return to this tab to continue.'):T('Kayıt sürüyor; sayfa açık kalsın.','Recording resumed; keep the page open.'))
          :(g?T('Dışa aktarma duraklatıldı; devam etmesi için bu sekmeye dön.','Export paused; return to this tab to continue.'):T('Dışa aktarma sürüyor; sayfa açık kalsın.','Export resumed; keep the page open.'));IL.bant(bm);duyur(bm)}})
    /* inceleme 1/3: hata ve iptal sonucu çubukta görünür kalır (IL.sonuc); klavyeyle İptal düğmesine basınca gizlenen düğmeden düşen odak Dışa aktar düğmesine döner */
    }).then(function(r){if(no!==isNo)return;if(sin.aborted){bitir();if(EDA)EDA.vazgec();if(PY){PY.altan();PY.hazir(git)}notYaz('not',hata({kod:'iptal'}));IL.sonuc(hata({kod:'iptal'}),'bilgi');if(!d.activeElement||d.activeElement===d.body)git.focus();return}bitir();sonuc(r,ad,sesBuf,s,anl);if(EDA)EDA.sonuc(r,anl)},function(x){if(no!==isNo)return;bitir();if(EDA)EDA.vazgec();if(PY)PY.hazir(git);var ip=x&&x.kod==='iptal';notYaz(ip?'not':'not not-hata',hata(x));IL.sonuc(hata(x),ip?'bilgi':'hata');if(PY&&PY.altan())PY.git();else git.focus()});
  }
  function sonuc(r,ad,sesBuf,s,anl){
    url=URL.createObjectURL(r.blob);son.hidden=false;
    var v=el('video','av-disa-video');v.controls=true;v.playsInline=true;v.setAttribute('playsinline','');v.preload='metadata';v.src=url;
    v.setAttribute('aria-label',T('Dışa aktarılan video önizlemesi','Exported video preview'));son.appendChild(v);
    var bil=(r.uzanti==='webm'?'WebM':'MP4')+' · '+D.boyutYaz(r.boyut,EN?'en':'tr')+' · '+zaman(r.sure)+' · '+(r.sesVar?T('sesli','with audio'):T('sessiz','silent'));
    son.appendChild(el('p','av-disa-bicim',bil));if(sesNot)son.appendChild(el('p','not',sesNot));/* inceleme 1: kırpıldı/döngülendi notu "Video hazır" ile ezilmez, sonuç kartında kalır */
    if(r.uzanti==='webm')son.appendChild(el('p','not not-uyari',DISA_UYARI.webm[EN?1:0]));
    if(r.boyut>D.SINIR)son.appendChild(el('p','not not-hata av-disa-sinir',T('Video 25 MB’tan büyük: otomatik paylaşım için yüklenemez. Videoyu indirip hızlı paylaşla elle paylaşabilir ya da 720p ile yeniden dışa aktarabilirsin.','The video is over 25 MB: it cannot be uploaded for auto-posting. Download it and share it manually with quick share, or export again at 720p.')));
    var e=el('div','av-eylem'),a=el('a','btn btn-cizgi',T('Videoyu indir','Download video'));a.href=url;a.download=D.dosyaAdi(ad,r.uzanti,anl.film.tohum);e.appendChild(a);/* AX6 (A 8.2): birincil "Videoyu indir" yapışkan çubukta (sayfada tek amber); buradaki aynı dosyanın ikincil yolu */
    if(!r.sesVar&&sesBuf&&s!=='yok'){son.appendChild(el('p','not not-uyari',T('Ses videoya eklenemedi; sesi WAV olarak ayrıca indirebilirsin.','Audio could not be added to the video; you can download it separately as WAV.')));
      e.appendChild(dugme(T('Sesi indir (WAV)','Download audio (WAV)'),'btn-cizgi',function(){indir(new Blob([D.wavYap(SS.kanallar(sesBuf),sesBuf.sampleRate)],{type:'audio/wav'}),D.dosyaAdi(ad,'wav',anl.film.tohum))}))}
    son.appendChild(e);yayinKur(r,s,anl);/* UX 9 inceleme 1: iş sürerken başka sekmeye geçildiyse sonuç ve "Videoyu indir" görünür olsun */if(P.sk)P.sk.ac(son);notYaz('not not-ok',T('Video hazır: ','Video ready: ')+bil+'.');/* AX6 (A 8.1): bitince odak paylaş kartına; inceleme 3: "Editör’de düzenle" başlattıysa odak sonuçta (Kütüphane yüklemesi bu sekmede) */if(PY)PY.altan();if(PY&&!edaB)PY.git();else a.focus();edaB=false}
  function onizle(){var s=ses.value,f=P.film;if(s==='yok'||(s==='dosya'&&!dosya))return null;
    return {anahtar:[JSON.stringify([f.baslik,f.tarz,f.bpm,f.sahneler.map(function(x){return [x.vurus,x.bolum,x.gecis,x.efekt]})]),filmSure(),s,ms?ms.deger():'oto',mz.value,ef.value,sv?sv.anahtar():'',
      s==='dosya'?[dosya.name,dosya.size,dosya.lastModified].join(':'):''].join('|'),uret:function(sg){return sesHazirla(JSON.parse(JSON.stringify(P.film)),true,sg)}}}
  /* F7 Yayınla / Paylaş: studyo-kurgu-yayin.js (GENEL kip) kartı hazır videoyla açılır; açıklama film.aciklama (yoksa sahne
     metinleri) + film.etiketler, kapak seçili kareden JPEG, kaynak 'aivideo', "AI ile üretildi" varsayılan işaretli (E13).
     Video yeniden kodlanmaz; sunucuya ancak kullanıcı kartta otomatik kanalı seçip Yayınla’ya basınca gider.
     AX6: kart düzenleyicinin sağ sütunundaki #av-paylas'ta açılır (PY); planla Türkiye saatiyle, kuyruk bağlantısı kartın sonuç satırında. */
  function yayinKur(r,s,anl){
    /* AX6: yönlendirme cümlesi ve düğmesi yok (kart düzenleyicide); bileşen yoksa uyarıyı kart yazar (kur null), modül yoksa burada */
    var f=anl.film,no=isNo;if(!PY){son.appendChild(el('p','not not-uyari',T('Paylaşım bileşeni yüklenemedi; videoyu indirip elle paylaşabilirsin.','The sharing component did not load; download the video and share it manually.')));return}
    PY.video({url:url,ad:D.dosyaAdi(f.baslik,r.uzanti,f.tohum),kur:!w.SmcYayin||typeof w.SmcYayin.ac!=='function'?null:function(host){
      return D.kapak(JSON.parse(JSON.stringify(f)),{oran:anl.oran,kalite:anl.kalite,sahne:anl.sahne,logo:anl.logo,logoAyar:anl.logoAyar,yak:anl.yak,logoKarar:anl.logoKarar}).then(null,function(){return null}).then(function(kapak){
        if(no!==isNo)return null;
        return w.SmcYayin.ac({blob:r.blob,mime:'video/'+r.uzanti,sureSn:r.sure,caption:D.yayinMetni(f,KA&&KA.metin()?{en:EN,pay:24+KA.metin().length+2}:{en:EN}),atif:KA?KA.metin():'',kapak:kapak,baslik:f.baslik,kaynak:'aivideo',aiEtiketi:true,aiUretim:!!(w.SmcAvPlatform&&typeof w.SmcAvPlatform.aiUretimMi==='function'&&w.SmcAvPlatform.aiUretimMi(f)),kullaniciMuzik:s==='dosya',kok:host});
      })}});
  }
  /* F8 önizleme sesi: anahtar yalnız sesi değiştiren alanlardan; 'Ses yok' (ya da dosyasız 'Kendi ses dosyam') → sessiz */
  function kapat(){sira++;isNo++;if(ab){ab.abort();bitir()}IL.goster(false);serbest();if(ms)ms.kapat();if(EDA)EDA.birak()}
  yenile();
  return {b:b,yenile:yenile,kapat:kapat,onizle:onizle,ms:ms,git:git,iptal:iptal,il:il}
}
function duzenleyici(o,sessiz){
  kayitBosalt();var eb=P&&P.logoBmp;P={id:o.id,film:o.film,oran:o.oran,sure:o.sure,logo:o.logo||null,logoBmp:o.logoBmp||null,logoBmpOz:o.logoBmp||null,logoKarar:null,logoAyar:logoAyarAl(o.logoAyar),kapat:null,kayitDurum:null,parca:o.parca||'oto',sesDurum:null,sesDegisti:null,acikSahne:null,tv:AK.tvAl(o.tv)};
  /* F10 U1: proje değişince önceki projenin logo bitmap'i serbest bırakılır (aynı bitmap yeni projede sürüyorsa dokunulmaz) */
  if(eb&&eb!==P.logoBmp&&typeof eb.close==='function'&&!(FL&&FL.bmp===eb))/* F15 §5.3: formdaki logo bitmapi kapatılmaz */try{eb.close()}catch(_){}
  var tr=function(){return P.film.dil==='tr'};
  goster(function(a){
  var ust=bolum('av-duz-b',T('AI Video düzenleyici','AI Video editor'));ust.className='av-ust';ust.firstChild.classList.add('ck-gizli');var ua=el('p','av-ust-ad');ua.tabIndex=-1;function uaYaz(){ua.textContent=P.film.baslik;ua.title=P.film.baslik}uaYaz();ust.appendChild(ua);
  /* E1r §10.1 + AX10 (A 7.1a,c / 7.2): üst alan kart değil, önizlemenin üstünde tek satır araç çubuğu: görünür başlık film adı (tek satır, kesilirse title tam ad; Ayarlar'daki Başlık girdisinin salt okunur yansıması), "AI Video düzenleyici" yalnız ekran okuyucuda (gizli h2); hak çipi yerinde kalır. Kayıt durumu (kd) yapışkan hızlı işlem çubuğunda */
  var kd=el('p','ipucu');P.kayitDurum=kd;
  var ustE=el('div','av-eylem av-ust-eylem'),yo=T('Yeni oluştur','Create new'),ty=T('Projeler','Projects');ustE.appendChild(dugme(yo,'btn-cizgi btn-kucuk av-yeni av-ust-genis',yeniOlustur));ustE.appendChild(dugme(ty,'btn-cizgi btn-kucuk av-ust-genis',taslaklar));/* AX10 (A 7.3): Yeni oluştur nötr btn-cizgi (amber yalnız tek birincilde); ≤560'ta ikisi tek "Diğer" açılır menüsünde (kit ck-acilir, eylem listesi; görünürlük CSS kırılımında) */ustE.appendChild(ustDiger([[yo,yeniOlustur],[ty,taslaklar]]));/* F18-3: viral filmde B kancası ↔ A kancası (açılış satırları) */var kbd=VRM?VRM.kancaDugme(d,EN,function(){return P&&P.film},function(){sahneListe();degisti()},duyur):null;ust.appendChild(ustE);if(kbd)ust.appendChild(kbd);/* AX10 inceleme 1: B kancası düğmesi + deneysel notu eylem kutusunda değil araç çubuğunun altında tam satır (dar ekranda yatay taşma yok) */if(o.akisNot)ust.appendChild(el('p','not av-akis-not',o.akisNot));if(o.ozelNot)ust.appendChild(el('p','not av-ozel-not',o.ozelNot));/* E3': 10/10 "kaydedilmedi" uyarısı yapışkan çubuk dışında, sabit kutuda (çubukta yalnız kısa durum) */var dk=el('div','av-taslak-kutu');dk.hidden=true;ust.appendChild(dk);P.doluKutu=dk;
  a.appendChild(ust);if(w.ck&&typeof w.ck.baslat==='function')w.ck.baslat(ust);
  var duz=el('div','av-duzen');a.appendChild(duz);
  var sol=el('div','av-sol'),sag=el('div','av-sag');

  /* önizleme */
  var on=bolum('av-on-b',T('Önizleme','Preview'),'av-onizleme');
  var kutu=el('div','av-oynatici');kutu.tabIndex=0;kutu.setAttribute('role','group');kutu.id=uid('oy');
  kutu.setAttribute('aria-label',T('Önizleme oynatıcısı','Preview player'));
  /* AX13 (A 7.4b + inceleme 1): kısayollar yalnız oynatıcı klavyeyle odakta ve duruyorken, sahnede oynatıcının alt kenarında çip (kit ck-kbd; yer kaplamaz, içerik kaymaz); gizliyken de aria-describedby açıklaması */var ip=el('p','ipucu av-kisayol');[[[T('Boşluk','Space')],T('oynat/duraklat,','play/pause,')],[['←','→'],T('kare kare,','frame by frame,')],[['Shift'],T('+ ok 1 sn,','+ arrow 1 s,')],[['Home','End'],T('baş/son','start/end')]].forEach(function(x){var g=el('span','av-kisayol-g');x[0].forEach(function(k){g.appendChild(el('kbd','ck-kbd',k))});g.appendChild(d.createTextNode(' '+x[1]));ip.appendChild(g)});ip.id=uid('ip');kutu.setAttribute('aria-describedby',ip.id);
  var cv=el('canvas','av-tuval');cv.setAttribute('role','img');cv.setAttribute('aria-label',T('Video önizlemesi; sahne metinleri aşağıdaki “Sahne metinleri” bölümünde.','Video preview; scene text is in the “Scene text” section below.'));
  kutu.appendChild(cv);var sl=el('div','av-sahnelik');sl.appendChild(kutu);sl.appendChild(ip);on.appendChild(sl);var ilr=AR.ilerle({EN:EN,git:function(n){sahneyeGit(n)}});on.appendChild(ilr.kok);
  var kont=el('div','av-kontrol');
  /* UX bölüm 8 (B01-3): önizleme kontrolleri ikon düğmesi (ad aria-label + title); sıra Önceki kare · Oynat · Sonraki kare · Sessiz */var oynat=AR.ikonDugme({ikon:'oynat',ad:T('Oynat','Play'),sinif:'av-oynat-ana',fn:function(){dokun()}});
  var sus=AR.ikonDugme({ikon:'ses',ad:T('Sessiz','Mute'),fn:function(){var v=sus.getAttribute('aria-pressed')!=='true';sus.setAttribute('aria-pressed',String(v));AR.dugmeYaz(sus,v?'sessiz':'ses',T('Sessiz','Mute'));onS.sessiz(v);if(oy)oy.guncelle();duyur(v?T('Önizleme sesi kapatıldı.','Preview sound muted.'):T('Önizleme sesi açıldı.','Preview sound on.'))}});sus.setAttribute('aria-pressed','false');
  var geriK=AR.ikonDugme({ikon:'onceki',ad:T('Önceki kare','Previous frame'),fn:function(){adimAt(-1)}}),ileriK=AR.ikonDugme({ikon:'sonraki',ad:T('Sonraki kare','Next frame'),fn:function(){adimAt(1)}});
  var kay=girdi('range');kay.min='0';kay.step='1';kay.className='av-kaydirac';kay.setAttribute('aria-label',T('Zaman','Time'));
  var sure=el('span','av-sure');sure.setAttribute('aria-hidden','true');
  kont.appendChild(geriK);kont.appendChild(oynat);kont.appendChild(ileriK);kont.appendChild(sus);kont.appendChild(kay);kont.appendChild(sure);on.appendChild(kont);var pp=P;tvAl(function(V){if(P!==pp)return;pp.tb=V.bar({id:pp.id,baslik:pp.film.baslik,imza:pp.film.imza,begeni:!!(pp.tv&&pp.tv.begeni),degis:function(b){var t=pp.tv||{};t.begeni=b;pp.tv=AK.tvAl(t);if(P===pp)taslakKaydet()},gelistir:function(b){glAc(V,b)},benzer:function(b){bzAc(V,{proje_id:pp.id,baslik:pp.film.baslik},pp,b)}});on.appendChild(pp.tb.kok);if(pp.glIste){pp.glIste=false;glAc(V,pp.tb.gelistir)}});/* F11b Geliştir: seçili ≤3 sahne + istek → sunucu yeni proje_id verir; seçilmeyen sahneler aynen kalır, özel sahne kodları çocuk proje için mod:sahne ile sunucudan (yerel ebeveyn kodu kullanılmaz) */function glAc(V,b){var pp=P,f=pp.film,pid=pp.id;V.gelistirPanel({film:f,adaylar:AK.gelistirAdaylar(f),durum:function(s){return AK.gelistirDurum(f,s)},max:AK.yaraticiMi(f)?AK.GELISTIR_YAR_MAX:3,revize:function(dz,t){if(P!==pp)return;tal.value=t;revize(dz,t,tum)},gonder:function(dz,t,ilerle,sk){var g=AK.gelistirGovde(f,pid,dz,t,pp.sure,sk);if(!g)return Promise.reject({kod:'bicim'});return doluRed().then(function(){return istek(g.govde,95000)}).then(function(y){OZ.yanit(y);if(typeof y.proje_id!=='string'||!/^[A-Za-z0-9_-]{8,64}$/.test(y.proje_id)||y.proje_id===pid)return Promise.reject({kod:'bicim'});if(y.durum==='tamam'||!Array.isArray(y.sahneler))return sonTaslaklar().then(function(l){var x=l.filter(function(z){return z.id===y.proje_id})[0];if(!x)return Promise.reject({kod:'zaten'});acTaslak(x,false)});var r=S.revizeTemizle(y,g.gon,{dil:f.dil,bpm:f.bpm},AK.yaraticiMi(f)?{yaratici:true}:undefined);if(!r.ok)return Promise.reject({kod:'invalid_output'});var c=AK.cocukFilm(f,r.sahneler,y,{isaretle:OZ.isaretle,S:S});return OZ.kodlar(c.film,y,y.proje_id,ilerle).then(function(not){duzenleyici({id:y.proje_id,film:c.film,oran:pp.oran,sure:pp.sure,logo:pp.logo,logoBmp:pp.logoBmpOz||pp.logoBmp,logoAyar:pp.logoAyar,parca:pp.parca,uyarilar:r.uyarilar,ozelNot:not,tv:{tur:'gelistir',ebeveyn_id:pid,ebeveyn_ad:f.baslik,konu:pp.tv&&pp.tv.konu}});duyur(T('Geliştirilmiş proje açıldı: '+c.secili.length+' sahne değişti.','Improved project opened: '+c.secili.length+' scenes changed.')+(not?' '+not:''))})},function(r){if(r&&sayi(r.kalanKredi)!==null)OZ.ayarla({kalan:r.kalanKredi});return Promise.reject(r)})}},b)}
  var ga=kutucuk(T('Güvenli alanı göster','Show safe area'),false);on.appendChild(ga.k);/* F13-1: film + (bekleyen ya da kayıtlı) istem puanı; sahne oyları P.pu'da dizine göre */if(PU&&PU.kabukBagla){var pk=P;PU.kabukBagla(function(pid){return pk.id===pid?OZ.kabukOf(pk.film):3})}P.pu=PU&&aiAcik()?PU.depo({pid:P.id,bekleyen:o.ip}):null;if(P.pu)on.appendChild(P.pu.kok);if(KA){var kp=P,KLa=w.SmcAvKlip,kaI=function(){return JSON.stringify(P.film.sahneler.map(function(_,i){return [KLa.atif(i),KLa.varlik?KLa.varlik(i):null]}))},kaS=null,ka=KA.ac(P,function(){if(P!==kp)return;if(oy&&!oy.cal)cizKare();/* AX6 inceleme 2: yalnız klip ataması değişince (Klibi değiştir, dışa aktarım sonrası uygulanan kayıt) dosya eskir; çizim istekleri (seeked/loadeddata) saymaz */var s=kaI();if(s!==kaS){kaS=s;bayat()}});kaS=kaI();if(ka)on.appendChild(ka)}
  /* AX13 (A 7.4a): sahne metinleri kapalı açılırda "Sahne metinleri (n)"; tuval aria-label'ı aynen + aria-details bu açılıra (ekran okuyucu tuvalden ulaşır) */var mtA=el('details','st-acilir av-metin-ac'),mtO=el('summary',null);mtA.id=uid('mt');cv.setAttribute('aria-details',mtA.id);mtA.appendChild(mtO);on.appendChild(mtA);
  var metinler=el('ol','av-metinler');mtA.appendChild(metinler);
  duz.appendChild(on);/* AX6 (A 8.1): paylaş kartı önizlemenin hemen altında (dar ekranda doğrudan; genişte sağ sütunda, kalite kontrolünden önce: ızgara alanı py) */if(PY)duz.appendChild(PY.kok);duz.appendChild(sol);duz.appendChild(sag);
  /* F8 seslendirme (TTS) + sesli önizleme: klipler önizlemede ve dışa aktarmada kullanılır; durum taslağa yazılır */
  var bos=function(){},onS=null,sesTaze=function(){clearTimeout(zSes);zSes=setTimeout(function(){if(onS)onS.tazele()},350)};
  P.sesDegisti=function(){sesTaze();kayitZamanla();bayat()};
  var sv=SV&&w.SmcAvSes?SV.seslendirme({EN:EN,SS:w.SmcAvSes,film:function(){return P.film},api:API,jeton:oturumJeton,duyur:duyur,durum:o.ses||null,degisti:function(){if(P&&P.sesDegisti)P.sesDegisti()},
    zaman:function(){return S.sahneKareleri(P.film,FPS).map(function(k){return {bas:k.bas/FPS,bit:(k.bas+k.kare)/FPS}})},
    sureUydur:function(i,v){var s=P.film.sahneler[i];if(!s)return;s.vurus=Math.min(32,Math.max(v,S.enAzVurus(s,P.film.bpm)));sahneListe();degisti(true)}}):null;
  P.sesDurum=sv?sv.durum:function(){return o.ses||null};
  /* F10 U5 Varyasyon / Geri: yalnız kompozitör (ağ ve hak yok); hareket görünsün diye önizleme baştan oynar (azaltılmış harekette oynamaz) */
  if(w.SmcAvKompozitor){P.vr=AK.varyasyon({film:function(){return P.film},sure:function(){return P.sure},w:w,K:w.SmcAvKompozitor,S:S,EN:EN,kilit:o.kilit,duyur:duyur,sesli:function(){return !!(sv&&sv.klipler().length)},
    uygula:function(){oynatDur();bpmK();yenidenKur();if(!AZ){oy.t=0;oynatBasla(true)}}});on.insertBefore(P.vr.kok,kont.nextSibling)}
  /* Ayarlar (F8d, sol sütun): başlık, oran, süre, Görünüm, Ses ve müzik; Kapak ve dışa aktar ayrı kart (disaPanel) */
  var fa=bolum('av-film-b',T('Ayarlar','Settings'),'av-film');sol.appendChild(fa);
  var bas=girdi('text',P.film.baslik,60);fa.appendChild(alanK(T('Başlık','Title'),bas));
  var fOran=AR.kart({ust:true,baslik:T('En-boy oranı','Aspect ratio'),liste:secenek('oran',ORANLAR),deger:P.oran}),fSure=AR.segment({EN:EN,ust:true,baslik:T('Hedef süre','Target length'),liste:S.SURE.map(function(x){return [x,x+T(' sn',' s')]}),deger:P.sure,alt:'sure'});
  fa.appendChild(fOran);fa.appendChild(fSure);var gor=AR.grup(T('Görünüm','Appearance'));fa.appendChild(gor);
  var renk=null,fPal=AR.palet({baslik:T('Palet','Palette'),liste:secenek('palet',S.PALET),deger:P.film.palet,cozum:function(k){return PL.paletCoz({palet:k,renkler:renk?renk.oku():[]})}});gor.appendChild(fPal);
  renk=renkAlanlari(gor,P.film.renkler);renk.kap.hidden=P.film.palet!=='marka';fPal.yenile('marka');
  /* F11d-5: yaratıcı filmde şablon (Stil) seçici yok; fTarz null, her kullanımı korumalı. Müzik/BPM film.tarz okumayı sürdürür */var fTarz=AK.yaraticiMi(P.film)?null:AR.tarzSec({EN:EN,baslik:T('Stil','Style'),liste:secenek('tarz',S.TARZ),deger:P.film.tarz,M:M,S:S,AZ:AZ,palet:function(){return {palet:P.film.palet,renkler:P.film.renkler||[]}},
    ipucu:T('Stili değiştirmek videoyu yeniden oluşturmaz, hak harcamaz; aynı içerik yeni hareket diliyle çizilir.','Changing the style does not regenerate the video and uses no credit; the same content is redrawn in the new motion style.')}),fDil=AR.segment({EN:EN,baslik:T('Video dili','Video language'),liste:secenek('dil',S.DIL),deger:P.film.dil});
  /* F10 U3: tohumlu (kompozitörlü) filmde tempo aralığı tarza göre (sema bpmSinir); tohumsuz/eski projede bugünkü 88–140 */function bpmA(){return P.film.tohum!=null&&S.bpmSinir?S.bpmSinir(P.film.tarz):[88,140]}var fBpm=girdi('number',P.film.bpm),bpmE=null;function bpmK(){var a=bpmA();fBpm.min=String(a[0]);fBpm.max=String(a[1]);if(bpmE)bpmE.textContent=a[0]+'–'+a[1]}bpmK();fBpm.step='1';
  if(fTarz)gor.appendChild(fTarz);var bpmK2=alanK(T('Tempo (BPM)','Tempo (BPM)'),fBpm,bpmA().join('–'));bpmE=bpmK2.querySelector('.ipucu');gor.appendChild(bpmK2);gor.appendChild(fDil);
  var lg=logoAlani(gor);P.lg=lg;lg.duz=true;lg.ilkOto=!P.logo;lg.blob=P.logo;lg.bmp=P.logoBmpOz;lg.ayarKur(P.logoAyar);lg.degisti=function(){P.logo=lg.blob;P.logoBmpOz=P.logoBmp=lg.bmp;P.logoAyar=logoAyarAl(lg.ayar);P.logoKarar=lg.karar=null;P.kararA='';P.kararP=null;P.lgN=(P.lgN||0)+1;P.turA=null;degisti(true)};lg.ayarDegisti=/* boyut/konum yalnız çizim + kayıt: kalite, ses, dışa aktarma yeniden kurulmaz */function(){var ek=P.logoAyar.konum;P.logoAyar=logoAyarAl(lg.ayar);if(ek!==P.logoAyar.konum){P.logoKarar=lg.karar=null;P.kararA='';P.kararP=null;lg.goster()}cizKare();kayitZamanla();if(P.kayitDurum)P.kayitDurum.textContent='';logoTaze();bayat()};
  var sesG=AR.grup(T('Ses ve müzik','Sound and music'));fa.appendChild(sesG);
  var dp=disaPanel(sv,sesG);if(sv)sesG.appendChild(sv.kok);/* UX bölüm 9 (B01-1/5): Görünüm · Ses · Dışa aktar kit sekmeleri + kısa Seslendirme satırı (aivideo-ayar-sekme.js); modül ya da kit yoksa eski tek sütun */var AS=w.SmcAvAyarSekme;P.sk=AS?AS.kur({EN:EN,kap:fa,gruplar:[gor,sesG,dp.b]}):null;if(!P.sk)sol.appendChild(dp.b);if(AS&&sv)AS.svKisa({EN:EN,kok:sv.kok});var cb=AR.cubuk({EN:EN,kd:kd,hedef:kutu.id,dokun:function(){dokun()},git:dp.git,iptal:dp.iptal,ilerleme:dp.il,hata:dp.hata});duz.appendChild(cb.kok);/* UX 9 inceleme 2: bileşen yüklenemediyse hata metni gizli panelde kalmasın: Dışa aktar sekmesi açık başlar (kit aria-disabled tıklamayı yuttuğundan çubuk düğmesi oraya götüremez; tercih saklanmaz) */if(dp.hata&&P.sk)P.sk.sec('disa');/* AX6 (A 8.2): çubuk paylaş kartına bağlı; Kapak ve dışa aktar ayarı değişince dosya eskir */if(PY)PY.cubuk(cb);dp.b.addEventListener('change',bayat);
  bas.addEventListener('input',function(){var v=S.metin(bas.value,60);if(v){P.film.baslik=v;alanHata(bas,'');degisti(true)}else alanHata(bas,T('Başlık boş olamaz.','Title cannot be empty.'))});
  fDil.addEventListener('change',function(){P.film.dil=fDil.value==='en'?'en':'tr';degisti(true)});
  if(fTarz)fTarz.addEventListener('change',function(){P.film.tarz=fTarz.value;bpmK();var a=bpmA(),b=Math.min(a[1],Math.max(a[0],P.film.bpm));if(b!==P.film.bpm){P.film.bpm=b;fBpm.value=String(b);P.film.sahneler.forEach(function(s){s.vurus=Math.min(32,Math.max(s.vurus,S.enAzVurus(s,b)))});sahneListe()}if(dp.ms)dp.ms.ayarla(dp.ms.deger());if(P.vr)P.vr.stil();degisti(true)});
  function paletUygula(){var p=fPal.value;renk.kap.hidden=p!=='marka';
    if(p==='marka'){var r=renk.oku();if(r.length<2){alanHata(renk.ilk,T('En az iki farklı renk seç.','Choose at least two different colors.'));return}alanHata(renk.ilk,'');P.film.renkler=r}
    else delete P.film.renkler;
    P.film.palet=p;if(fTarz)fTarz.yenile();degisti(true)}
  fPal.addEventListener('change',paletUygula);renk.girdiler.forEach(function(g){g.addEventListener('input',function(){fPal.yenile('marka');if(fPal.value==='marka')paletUygula()})});
  fBpm.addEventListener('change',function(){var n=Math.round(Number(fBpm.value));var a=bpmA();if(!(n>=a[0]&&n<=a[1])){alanHata(fBpm,T('Tempo '+a[0]+' ile '+a[1]+' arasında olmalı.','Tempo must be between '+a[0]+' and '+a[1]+'.'));return}
    alanHata(fBpm,'');P.film.bpm=n;P.film.sahneler.forEach(function(s){s.vurus=Math.min(32,Math.max(s.vurus,S.enAzVurus(s,n)))});sahneListe();degisti(true)});
  fOran.addEventListener('change',function(){P.oran=fOran.value;olcuKur();degisti(true)});
  fSure.addEventListener('change',function(){P.sure=Number(fSure.value);degisti(true)});

  onS=SV&&dp.onizle?SV.onSes({SS:w.SmcAvSes,kaynak:dp.onizle,onHata:bos}):{calis:bos,dur:bos,sessiz:bos,saat:function(){return null},sesVar:function(){return false},tazele:bos,kapat:bos};

  /* kalite */
  var kal=bolum('av-kal-b',T('Kalite kontrolü','Quality check'),'av-kalite');
  var kalOzet=el('p','av-yazi'),kalListe=el('ul','av-kalite-liste'),kalE=el('div','av-eylem');
  var oto=dugme(T('Otomatik düzelt','Fix automatically'),'btn-cizgi btn-kucuk',function(){
    var r=S.otomatikDuzelt(P.film,{sure:P.sure});
    if(!r||!r.ok){duyur(T('Otomatik düzeltme yapılamadı.','Automatic fix failed.'));return}
    var once=S.kaliteKapisi(P.film,{sure:P.sure}),eskiF=P.film;P.film=AK.filmTasi(P.film,r.film);if(VRM&&P.film!==eskiF)VRM.filmIsle(P.film,eskiF);
    var kalan=r.kapi?r.kapi.ihlaller.length:0,fark=Math.max(0,once.ihlaller.length-kalan);
    yenidenKur();duyur(T(fark+' sorun düzeltildi'+(kalan?', '+kalan+' sorun elle düzeltilmeli.':'.'),fark+' issues fixed'+(kalan?', '+kalan+' need a manual fix.':'.')));oto.focus()});
  kalE.appendChild(oto);kal.appendChild(kalOzet);kal.appendChild(kalListe);kal.appendChild(kalE);sag.appendChild(kal);

  /* sahneler */
  var sh=bolum('av-sahne-b',T('Sahneler','Scenes'),'av-sahneler');
  sh.appendChild(el('p','ipucu',T('Sıra değiştirmek için düğmeleri ya da sahnenin düğmelerindeyken Alt+↑/↓ kullan.','Use the buttons, or Alt+↑/↓ while on a scene\'s buttons, to reorder.')));
  var liste=el('ol','av-sahne-liste');sh.appendChild(liste);sag.appendChild(sh);

  /* revize */
  var rv=bolum('av-rev-b',T('AI ile düzelt','Revise with AI'),'av-revize');
  /* UX bölüm 10 (B05-1/3): talimat altında yardım + n / 300 sayacı tek satırda (UX 2 istem düzeni); "Tümünü düzelt" bölümün tek eylemi: btn-ana (amber değil, data-birincil yok), örnek kipte pasif + nedeni düğmenin altında */
  var tal=yazi('',300,3),talK=alanK(T('Talimat','Instruction'),tal,T('Örnek: Daha kısa ve enerjik yaz, rakamları vurgula. Sahne düzeltmesi bu talimatı kullanır; boşsa sahneyi daha çarpıcı yazar.','Example: Make it shorter and punchier, stress the numbers. Scene rewrites use this instruction; if empty, the scene is made punchier.')),talA=el('div','av-istem-alt');talA.appendChild(talK.querySelector('.ipucu'));talA.appendChild(KK.sayac({alan:tal,sinir:300,duyur:duyur}).kok);talK.appendChild(talA);rv.appendChild(talK);
  var rvNot=el('p','not');rvNot.hidden=true;rv.appendChild(rvNot);
  var rvE=el('div','av-eylem av-rev-eylem'),tum=dugme('✦ '+T('Tümünü düzelt','Revise all'),'btn-ana av-rev-tum',function(){if(!aiAcik()){duyur(T('Örnek kipte AI düzeltmesi kapalı.','AI revision is off in sample mode.'));return}
    var t=tal.value.trim();alanHata(tal,'');if(!t){alanHata(tal,T('Önce talimat yaz.','Write an instruction first.'));tal.focus();return}
    revize(P.film.sahneler.map(function(_,i){return i}),t,tum)});
  rvE.appendChild(tum);rv.appendChild(rvE);
  if(!aiAcik()){var rvN=el('p','ipucu av-rev-neden',T('Örnek kipte AI düzeltmesi kapalı.','AI revision is off in sample mode.'));rvN.id=uid('rvn');tum.setAttribute('aria-disabled','true');tum.setAttribute('aria-describedby',rvN.id);rv.appendChild(rvN)}
  sag.appendChild(rv);/* F18-4: viral puanı (deneysel) — yalnız viral kipte ve AIVIDEO_F18.viral açıkken görünür (kipGoster); K sinyalleri istemcide, L1–L7 /gen/aivideo mod viralpuan (Sonnet hakem); K10 geçmişi = bu tarayıcıdaki son taslakların açılış sahneleri (açık proje hariç, en çok 10) */var VP=w.SmcAvViralPuan,vpGecmis=null,vp=VP?VP.bagla({w:w,d:d,EN:EN,film:function(){return P.film},ctx:vpCtx,VRM:VRM,api:API,jeton:oturumJeton,aiAcik:aiAcik,S:S,yenile:function(){sahneListe();degisti()},sahne:function(i){sahneyeGit(i)},bolum:function(id){var b=d.getElementById(id);if(!b)return;try{b.scrollIntoView({block:'start'})}catch(_){}var f=b.querySelector('input,select,textarea,button');if(f)f.focus()},talimat:function(){return tal},duyur:duyur}):null;if(vp)sag.insertBefore(vp.kok,kal.nextSibling);function vpCtx(){var f=P.film||{},sd=sv&&sv.durum?sv.durum():null,tts=sv?!!(sd&&sd.acik):null,kon=[],KL=w.SmcAvKlip,ay=P.logoAyar||{};if(tts)(f.sahneler||[]).forEach(function(s,i){var m=sd.metinler&&sd.metinler[i];kon.push(typeof m==='string'?m:(SV&&SV.varsayilanMetin?SV.varsayilanMetin(s):''))});if(!vpGecmis)vpGecmis=sonTaslaklar().then(function(l){return l.filter(function(x){return x.id!==P.id}).slice(0,10).map(function(x){return VP.sahneMetni(x.film.sahneler&&x.film.sahneler[0])}).filter(Boolean)},function(){return[]});return vpGecmis.then(function(g){return{platform:typeof f.platform==='string'?f.platform:'instagram',tts:tts,konusma:kon,kisi0:KL&&KL.kisi?KL.kisi(0):null,gecmis:g,logo:!!(P.logoBmpOz&&(ay.konum==='son'||ay.konum==='oto')),PL:w.SmcAvPlatform,enAzVurus:S.enAzVurus}})}

  /* --- oynatıcı --- */
  var cx=cv.getContext('2d'),K=[],toplam=1,sonSahne=-1;
  oy={cal:false,t:0,raf:0,bas:0,t0:0,ses:onS,jest:false,guncelle:function(){var sa=oy.cal&&!oy.jest&&sesAcilir(),ik=!oy.cal?'oynat':sa?'ses':'dur',m=!oy.cal?T('Oynat','Play'):sa?T('Sesi aç','Sound on'):T('Duraklat','Pause');AR.dugmeYaz(oynat,ik,m);AR.dugmeYaz(cb.oynat,ik,m);kutu.toggleAttribute('data-av-cal',oy.cal)/* AX13 inceleme 1: oynarken kısayol çipi gizli */}};
  /* otomatik (jestsiz) oynatma iOS/Safari'de sessiz başlar: ilk dokunuş duraklatmaz, sesi o jestte açar; ikinci dokunuş duraklatır */
  function sesAcilir(){return sus.getAttribute('aria-pressed')!=='true'&&!!(onS.sesVar&&onS.sesVar())}
  function dokun(){if(!oy.cal){oynatBasla(true);return}
    if(!oy.jest&&sesAcilir()){oy.jest=true;onS.calis(function(){return oy?oy.t:0},true);oy.guncelle();duyur(T('Önizleme sesi açıldı.','Preview sound on.'));return}
    oynatDur()}
  function olcuKur(){var o2=M.olcuSec(P.oran);cv.width=Math.round(o2.w/2);cv.height=Math.round(o2.h/2);kutu.style.setProperty('--av-oran',o2.w+' / '+o2.h);kutu.setAttribute('data-oran',P.oran)}
  function cizKare(){
    K=S.sahneKareleri(P.film,FPS);var sk=K[K.length-1];toplam=sk.bas+sk.kare;
    if(oy.t>(toplam-1)/FPS)oy.t=(toplam-1)/FPS;
    if(!oy.font)return;var r;try{r=M.ciz(cx,P.film,oy.t,{fps:FPS,onizleme:ga.i.checked,logoPay:P.logoBmp&&w.SmcAvDisa&&w.SmcAvDisa.logoPay?w.SmcAvDisa.logoPay(cv.width,cv.height,P.film,P.logoAyar,P.logoBmp):null})}catch(e){if(!cizUyar++&&w.console)console.warn('[aivideo] önizleme karesi çizilemedi',e);return}
    if(P.logoBmp&&w.SmcAvDisa&&w.SmcAvDisa.logoCiz)w.SmcAvDisa.logoCiz(cx,P.logoBmp,cv.width,cv.height,P.film,P.logoAyar,oy.t,P.logoKarar);
    if(r.toplamKare>0)toplam=r.toplamKare;kay.max=String(toplam-1);kay.value=String(r.kare);
    var vt=zaman(r.kare/FPS)+' / '+zaman((toplam-1)/FPS)+T(' · Sahne ',' · Scene ')+(r.sahne+1)+'/'+P.film.sahneler.length;
    kay.setAttribute('aria-valuetext',vt);sure.textContent=vt;
    if(r.sahne!==sonSahne){sonSahne=r.sahne;ilr.sec(r.sahne);Array.prototype.forEach.call(metinler.children,function(li,i){if(i===r.sahne)li.setAttribute('aria-current','true');else li.removeAttribute('aria-current')})}
  }
  function kareye(k){oy.t=Math.max(0,Math.min(toplam-1,k))/FPS;cizKare()}
  function adimAt(n){oynatDur();kareye(Math.round(oy.t*FPS)+n)}
  /* jest=true yalnız tıklama/tuş işleyicisinden (AudioContext orada kurulur); otomatik oynatma sesi ancak bağlam zaten açıksa çalar */
  function oynatBasla(jest){if(oy.cal)return;if(Math.round(oy.t*FPS)>=toplam-1)oy.t=0;oy.cal=true;oy.bas=performance.now();oy.t0=oy.t;
    oy.jest=jest===true||!!(w.SmcAvSes&&w.SmcAvSes.mevcutBaglam&&w.SmcAvSes.mevcutBaglam());oy.guncelle();
    onS.calis(function(){return oy?oy.t:0},jest===true);
    var adim=function(an){if(!oy||!oy.cal)return;var st=onS.saat();if(st!=null){oy.t=st;oy.t0=st;oy.bas=an}else oy.t=oy.t0+(an-oy.bas)/1000;if(oy.t*FPS>=toplam-1){oy.t=(toplam-1)/FPS;cizKare();oynatDur();return}cizKare();oy.raf=requestAnimationFrame(adim)};
    oy.raf=requestAnimationFrame(adim)}
  kay.addEventListener('input',function(){oynatDur();kareye(Number(kay.value))});
  ga.i.addEventListener('change',cizKare);
  kutu.addEventListener('keydown',function(e){if(e.target!==kutu)return;var k=e.key;
    if(k===' '||k==='Spacebar'){e.preventDefault();dokun()}
    else if(k==='ArrowRight'||k==='ArrowLeft'){e.preventDefault();adimAt((k==='ArrowRight'?1:-1)*(e.shiftKey?FPS:1))}
    else if(k==='Home'){e.preventDefault();oynatDur();kareye(0)}else if(k==='End'){e.preventDefault();oynatDur();kareye(toplam-1)}});
  kutu.addEventListener('click',function(e){if(e.target===cv){kutu.focus();dokun()}});
  function gizlen(){if(d.hidden){oynatDur();kayitBosalt()}}d.addEventListener('visibilitychange',gizlen);
  /* F11 özel sahneler: kodlu tur "ozel" sahneler smc-sahne kabuğunda (ayrı köken, sandbox iframe) çizilir; kod bu sayfada çalışmaz */var OZN=OZ.onizleme({P:function(){return P},oy:function(){return oy},liste:function(){return liste},ciz:function(){cizKare()}});
  P.kapat=function(){OZN.kapat();d.removeEventListener('visibilitychange',gizlen);clearTimeout(zKalite);kayitIptal();clearTimeout(zSes);onS.kapat();if(sv)sv.kapat();dp.kapat();if(fTarz&&fTarz.kapat)fTarz.kapat();if(KA)KA.kapat();if(vp)vp.kapat();KK.geriKapat();oy=null};

  function sahneMetni(s){var p=(s.satirlar||[]).slice();
    if(s.grafik)p.push(s.grafik.noktalar.map(function(x){return x.e+': '+sayiYaz(x.d)+(s.grafik.birim?' '+s.grafik.birim:'')}).join(', ')+(s.grafik.kaynakli?'':T(' (temsili)',' (representative)')));
    if(s.dugumler)p.push(s.dugumler.map(function(x){return x.e}).join(' → '));
    if(s.kartlar)p.push(s.kartlar.map(function(x){return x.a?x.b+': '+x.a:x.b}).join(' · '));
    return p.filter(Boolean).join(' / ')||'—'}
  function metinYaz(){metinler.textContent='';sonSahne=-1;mtO.textContent=T('Sahne metinleri','Scene text')+' ('+P.film.sahneler.length+')';P.film.sahneler.forEach(function(s,i){var li=el('li',null);if(!yar())li.appendChild(el('span','av-metin-bolum',ad('bolum',s.bolum)+': '));li.appendChild(d.createTextNode(sahneMetni(s)));metinler.appendChild(li)});ilr.kur(S.sahneKareleri(P.film,FPS),M.kareSayisi?M.kareSayisi(P.film,FPS):0,function(i){var s=P.film.sahneler[i];return T('Sahne ','Scene ')+(i+1)+(yar()?'':': '+ad('bolum',s.bolum))})}/* F11d-2: yaratıcı filmde rol (bölüm) etiketi gösterilmez, Bölüm seçicisi yok */function yar(){return AK.yaraticiMi(P.film)}function baslikYaz(i,x){return T('Sahne ','Scene ')+(i+1)+(yar()?'':' · '+ad('bolum',x.bolum))+' · '+ad('tur',x.tur)}
  function kalite(){
    var k=S.kaliteKapisi(P.film,{sure:P.sure}),ih=k.ihlaller||[],onr=k.oneriler||[];kalListe.textContent='';
    var dk=(P.uyarilar||[]).filter(function(x){return x&&x.kod==='marka_renk_yok'});
    kalOzet.textContent=ih.length?T(ih.length+' düzeltilecek nokta, '+onr.length+' öneri.',ih.length+' issues, '+onr.length+' suggestions.'):onr.length?T(onr.length+' öneri; engel yok.',onr.length+' suggestions; nothing blocking.'):T('Sorun yok; video yayına hazır görünüyor.','No issues; the video looks ready.');
    function satir(x,tur){var li=el('li','av-kalite-oge');li.appendChild(el('span','rozet '+(tur==='ih'?'rozet-uyari':'rozet-bilgi'),tur==='ih'?T('Sorun','Issue'):T('Öneri','Tip')));
      li.appendChild(el('span','av-kalite-yazi',kodYazi(x)));
      if(typeof x.sahne==='number'&&x.sahne>=0&&x.sahne<P.film.sahneler.length){var n=x.sahne;li.appendChild(dugme(sahneGitY(n+1),'btn-cizgi btn-kucuk',function(){sahneyeGit(n)}))}
      kalListe.appendChild(li)}
    ih.forEach(function(x){satir(x,'ih')});onr.forEach(function(x){satir(x,'on')});dk.forEach(function(x){satir(x,'on')});
    oto.hidden=!ih.length;
  }
  /* F12-8a [E18] sahneye git geçişin bittiği kareye iner (geçiş ortasındaki zemin örtüsüne değil); sahne içinde kalır; kip motorun c.yaratici'siyle aynı (herhangi bir özel sahne) */
  function sahneyeGit(n){oynatDur();var k=K[n],g=k&&n>0&&M.gecisKare?M.gecisKare(P.film.sahneler,n,P.film.sahneler.some(function(s){return s&&s.tur==='ozel'})):0;kareye(k?k.bas+Math.max(0,Math.min(g,k.kare-1)):0);var c=liste.children[n];if(c){if(c.ac)c.ac(true);var f=c.querySelector('select,input,textarea');if(f)f.focus()}}
  function degisti(yapi){if(yapi!==false)metinYaz();cizKare();if(KA&&KA.esitle())cizKare();dp.yenile();bayat();uaYaz();clearTimeout(zKalite);zKalite=setTimeout(kalite,300);kayitZamanla();if(P.kayitDurum)P.kayitDurum.textContent='';if(sv)sv.filmDegisti();sesTaze();AR.temaUygula(duz,PL.paletCoz(P.film));if(vp)vp.tazele();OZN.sonra();logoTaze()}

  /* --- sahne kartları --- */
  var VARS=AR.VARS(T,S);/* F11d inceleme (F2): kip sahne sırasından okunur; taşı/sil/kopyala/tür değişimi filmi Standart↔Yaratıcı çevirmesin */function kipRed(sonra){if(AK.kipKorur(P.film.sahneler,sonra))return false;duyur(T('Bu değişiklik filmin kipini (Standart/Yaratıcı) değiştirir; yapılamaz.','This change would switch the film\'s mode (Standard/Creative); not allowed.'));return true}
  function sahneDene(i,degis){var eski=P.film.sahneler[i],ham=JSON.parse(JSON.stringify(eski));degis(ham);
    var s=S.sahneTemizle(ham,{tr:tr(),kaynakli:true});if(!s)return null;var aday=P.film.sahneler.slice();aday[i]=s;if(kipRed(aday))return false;P.film.sahneler[i]=AK.tasi(eski,s);return s}
  function sahneKart(s,i){
    var kk=el('li','av-sahne'),li=el('div','av-sahne-govde'),n=P.film.sahneler.length,hid=uid('sh');kk.setAttribute('aria-labelledby',hid);
    var h=el('h3','av-alt-baslik',baslikYaz(i,s));h.id=hid;var hp=function(v){return KK.ritim(v,P.film.bpm).hap},su=AR.sahneUst({EN:EN,no:i+1,h:h,tur:s.tur,bolum:yar()?undefined:s.bolum,kart:kk,govde:li,acik:P.acikSahne.has(i),hap:hp(s.vurus),ozet:(s.satirlar||[])[0]||'',degis:function(v){if(v)P.acikSahne.add(i);else P.acikSahne.delete(i)}});kk.ac=function(v){su.ac(v);P.acikSahne.add(i)};kk.appendChild(su.kok);kk.appendChild(li);
    var hata=el('p','alan-hata');hata.setAttribute('aria-live','polite');
    function guncelle(degis,yapi){var r=sahneDene(i,degis);if(r===false){if(tur&&P.film.sahneler[i])tur.value=P.film.sahneler[i].tur;return false}if(!r){hata.textContent=T('Bu sahne için en az bir yazı satırı gerekli.','This scene needs at least one line of text.');return false}
      hata.textContent='';h.textContent=baslikYaz(i,r);su.yaz({bolum:yar()?undefined:r.bolum,hap:hp(r.vurus),ozet:(r.satirlar||[])[0]||''});degisti();if(yapi)sahneListe(i,yapi);return true}
    if(s.tur==='ozel'&&s.ozel)li.appendChild(OZ.kart({s:s,i:i,P:function(){return P},durum:OZN.durum,guncelle:guncelle,VARS:VARS,yenile:function(){sahneListe(i,'ozel-yeniden');degisti()}}));if(KA){var kd=KA.dugme(i);if(kd)li.appendChild(kd)}
    var tur=secim(secenek('tur',s.tur==='ozel'?S.TUR.concat(['ozel']):S.TUR),s.tur);tur.setAttribute('data-k','tur');
    var bol=secim(secenek('bolum',S.BOLUM),s.bolum);bol.setAttribute('data-k','bolum');
    var gec=secim(secenek('gecis',S.GECIS),s.gecis);gec.setAttribute('data-k','gecis');
    var ef=secim(secenek('efekt',S.EFEKT),s.efekt);ef.setAttribute('data-k','efekt');
    var vu=girdi('number',s.vurus);vu.min='1';vu.max='32';vu.step='1';vu.setAttribute('data-k','vurus');
    /* UX bölüm 10 (B02-3/4, O9, O12): Tür/Bölüm/Geçiş/Efekt/Süre "Sahne ayarları" katlamasında (açık durumu P.ayarAcik), select'ler kit ck-secim; süre insan diliyle (≈ sn + dakikada N vuruş) */
    var vuK=alanK(T('Süre (vuruş)','Length (beats)'),vu,KK.ritim(s.vurus,P.film.bpm).yardim),ay=KK.ayar({alanlar:[alanK(T('Tür','Type'),tur),yar()?null:alanK(T('Bölüm','Part'),bol),alanK(T('Geçiş','Transition'),gec),alanK(T('Efekt','Effect'),ef),vuK],vu:vu,vuAlan:vuK,bpm:function(){return P.film.bpm},acik:P.ayarAcik.has(i),degis:function(v){if(v)P.ayarAcik.add(i);else P.ayarAcik.delete(i)}});
    tur.addEventListener('change',function(){var t=tur.value;guncelle(function(x){x.tur=t;delete x.ozel;delete x.grafik;delete x.dugumler;delete x.baglar;delete x.kartlar;if(VARS[t])Object.assign(x,VARS[t](x))},'tur')});
    bol.addEventListener('change',function(){guncelle(function(x){x.bolum=bol.value})});
    gec.addEventListener('change',function(){guncelle(function(x){x.gecis=gec.value})});
    ef.addEventListener('change',function(){guncelle(function(x){x.efekt=ef.value})});
    vu.addEventListener('change',function(){var v=Math.round(Number(vu.value));if(!(v>=1&&v<=32)){alanHata(vu,T('1 ile 32 arasında olmalı.','Must be between 1 and 32.'));return}alanHata(vu,'');guncelle(function(x){x.vurus=v})});
    var sat=yazi((s.satirlar||[]).join('\n'),4*S.AV.SATIR_KAR+8,Math.max(2,(s.satirlar||[]).length));sat.setAttribute('data-k','satirlar');
    li.appendChild(alanK(T('Ekran yazısı (her satır ayrı)','On-screen text (one line each)'),sat,T('En çok 4 satır.','Up to 4 lines.')));li.appendChild(hata);
    sat.addEventListener('input',function(){var l=satirlar(sat.value).slice(0,S.AV.SATIR);guncelle(function(x){x.satirlar=l})});
    if(s.tur==='data'&&s.grafik){var g=s.grafik,gi=el('div','av-izgara');
      var tip=secim(secenek('grafik',S.GRAFIK),g.tip),bir=girdi('text',g.birim||'',8);tip.setAttribute('data-k','tip');bir.setAttribute('data-k','birim');
      gi.appendChild(alanK(T('Grafik','Chart'),tip));KK.sar(tip);gi.appendChild(alanK(T('Birim','Unit'),bir));li.appendChild(gi);
      var nk=yazi(g.noktalar.map(function(x){return x.e+': '+sayiYaz(x.d)}).join('\n'),400,3);nk.setAttribute('data-k','noktalar');
      li.appendChild(alanK(T('Veri (her satıra etiket: değer)','Data (one label: value per line)'),nk,T('En çok 8 nokta.','Up to 8 points.')));
      var ky=kutucuk(T('Veri kaynaklı ("Temsili" rozeti kalkar)','Data is sourced (removes the "Representative" badge)'),g.kaynakli);ky.k.className='ck-onay';li.appendChild(ky.k);
      tip.addEventListener('change',function(){guncelle(function(x){x.grafik.tip=tip.value})});
      bir.addEventListener('input',function(){guncelle(function(x){x.grafik.birim=bir.value})});
      nk.addEventListener('input',function(){var l=satirlar(nk.value).map(cift).map(function(x){return {e:x[0],d:sayiOku(x[1])}}).filter(function(x){return x.e&&x.d!==null}).slice(0,8);
        if(!l.length){alanHata(nk,T('En az bir "etiket: değer" satırı gerekli.','At least one "label: value" line is required.'));return}alanHata(nk,'');guncelle(function(x){x.grafik.noktalar=l})});
      ky.i.addEventListener('change',function(){guncelle(function(x){x.grafik.kaynakli=ky.i.checked})})}
    if(s.tur==='diagram'&&s.dugumler){var dg=yazi(s.dugumler.map(function(x){return x.e}).join('\n'),200,3);dg.setAttribute('data-k','dugumler');
      li.appendChild(alanK(T('Düğümler (her satıra bir tane, 2–5)','Nodes (one per line, 2–5)'),dg));
      dg.addEventListener('input',function(){var l=satirlar(dg.value).slice(0,5);if(l.length<2){alanHata(dg,T('En az iki düğüm gerekli.','At least two nodes are required.'));return}alanHata(dg,'');
        guncelle(function(x){var es=x.dugumler.length;x.dugumler=l.map(function(e){return {e:e}});if(l.length!==es||!Array.isArray(x.baglar))x.baglar=l.slice(1).map(function(_,k){return [k,k+1]})})})}
    if(s.tur==='grid'&&s.kartlar){var kr=yazi(s.kartlar.map(function(x){return x.a?x.b+': '+x.a:x.b}).join('\n'),400,3);kr.setAttribute('data-k','kartlar');
      li.appendChild(alanK(T('Kartlar (her satıra başlık: açıklama, en çok 4)','Cards (one title: description per line, up to 4)'),kr));
      kr.addEventListener('input',function(){var l=satirlar(kr.value).map(cift).filter(function(x){return x[0]}).slice(0,4).map(function(x){return {b:x[0],a:x[1]}});
        if(!l.length){alanHata(kr,T('En az bir kart gerekli.','At least one card is required.'));return}alanHata(kr,'');guncelle(function(x){x.kartlar=l})})}
    li.appendChild(ay.kok);
    /* UX bölüm 10 (B02-1/2, O10): görünür ↑ / ↓ + Yeniden yaz; Kopyala ve Sil "Diğer" menüsünde (aivideo-sahne-kart.js; pasif öğenin nedeni altında, Diğer'de Alt+ok taşır). Sil onaysız: sahne bellekte, tek "Geri al" aynı sıraya koyar, odak sahnede */
    var E=KK.eylem({no:i+1,ilk:i===0,son:i===n-1,ai:aiAcik(),neden:rvN&&rvN.id,kopyaOk:n<S.AV.SAHNE,silOk:n>1,sinir:S.AV.SAHNE,altOk:function(y){tasi(i,y,'diger')},yukari:function(){tasi(i,-1,'yukari')},asagi:function(){tasi(i,1,'asagi')},
      yeniden:function(){revize([i],tal.value.trim()||T('Bu sahneyi daha çarpıcı ve kısa yaz','Make this scene punchier and shorter'),E.yen)},
      kopya:function(){if(P.film.sahneler.length>=S.AV.SAHNE){duyur(T('En çok '+S.AV.SAHNE+' sahne olabilir.','Up to '+S.AV.SAHNE+' scenes.'));return}
      var c=JSON.parse(JSON.stringify(P.film.sahneler[i]));if(c.bolum==='peak')c.bolum='build';if(c.bolum==='hook')c.bolum='build';if(c.gecis==='flash')c.gecis='push';
      var aday=P.film.sahneler.slice();aday.splice(i+1,0,c);if(kipRed(aday))return;AK.kopya(P.film.sahneler[i],c);P.film.sahneler.splice(i+1,0,c);AR.acikKaydir(P.acikSahne,i+1,1);AR.acikKaydir(P.ayarAcik,i+1,1);sahneListe(i+1,'diger');degisti();duyur(T('Sahne '+(i+1)+' kopyalandı; kopya '+(i+2)+'. sırada.','Scene '+(i+1)+' duplicated; the copy is number '+(i+2)+'.'))},
      sil:function(){if(P.film.sahneler.length<=1){duyur(T('Son sahne silinemez.','The last scene cannot be deleted.'));return}var aday=P.film.sahneler.slice();aday.splice(i,1);if(kipRed(aday))return;
      var silGit=function(){var pa=P,x=P.film.sahneler.splice(i,1)[0],ac=P.acikSahne.has(i),aa=P.ayarAcik.has(i);AR.acikKaydir(P.acikSahne,i,-1);AR.acikKaydir(P.ayarAcik,i,-1);sahneListe(Math.min(i,P.film.sahneler.length-1),'diger');degisti();
        if(!KK.geriAl({no:i+1,ad:(x.satirlar||[])[0],odakGeri:sh.querySelector('h2'),geriFn:function(){if(P!==pa||P.film.sahneler.length>=S.AV.SAHNE||P.film.sahneler.indexOf(x)>=0){duyur(T('Sahne geri alınamadı; liste bu sırada değişti.','The scene could not be restored; the list changed in the meantime.'));return}
          var b=P.film.sahneler.slice(),j=Math.min(i,b.length);b.splice(j,0,x);if(kipRed(b))return;P.film.sahneler.splice(j,0,x);AR.acikKaydir(P.acikSahne,j,1);AR.acikKaydir(P.ayarAcik,j,1);if(ac)P.acikSahne.add(j);if(aa)P.ayarAcik.add(j);sahneListe(j,'diger');degisti();duyur(T('Sahne '+(j+1)+' geri alındı.','Scene '+(j+1)+' restored.'))}}))duyur(KK.silMetin(i+1,(x.satirlar||[])[0]))};silGit()}});
    li.appendChild(E.kok);if(P.pu)li.appendChild(P.pu.sahne(i));
    kk.addEventListener('keydown',function(e){if(!e.altKey||(e.key!=='ArrowUp'&&e.key!=='ArrowDown'))return;
      /* form alanında Alt+ok tarayıcının kendi işi (select açma, imleç); yalnız düğmelerde sıra değiştir */
      if(e.target&&e.target.closest&&e.target.closest('select,textarea,input,.ck-acilir__panel'))return;e.preventDefault();
      var k=e.target&&e.target.getAttribute&&e.target.getAttribute('data-k');tasi(i,e.key==='ArrowUp'?-1:1,k||(e.key==='ArrowUp'?'yukari':'asagi'))});
    return kk}
  function tasi(i,yon,odakK){var j=i+yon,A=P.film.sahneler;if(j<0||j>=A.length){duyur(yon<0?T('Sahne zaten ilk sırada.','The scene is already first.'):T('Sahne zaten son sırada.','The scene is already last.'));return}
    var aday=A.slice();aday[i]=A[j];aday[j]=A[i];if(kipRed(aday))return;var x=A[i];A[i]=A[j];A[j]=x;AR.acikTakas(P.acikSahne,i,j);AR.acikTakas(P.ayarAcik,i,j);sahneListe(j,odakK);degisti();duyur(T('Sahne '+(i+1)+', '+(j+1)+'. sıraya taşındı.','Scene '+(i+1)+' moved to position '+(j+1)+'.'))}
  function sahneListe(odakI,odakK){if(KA)KA.esitle();if(!P.acikSahne)P.acikSahne=AR.acikIlk(P.film.sahneler.length,sonSahne);if(!P.ayarAcik)P.ayarAcik=new Set();if(typeof odakI==='number'&&odakK)P.acikSahne.add(odakI);liste.textContent='';P.film.sahneler.forEach(function(s,i){liste.appendChild(sahneKart(s,i))});if(w.ck&&typeof w.ck.baslat==='function')w.ck.baslat(liste);
    if(typeof odakI==='number'&&odakK){var c=liste.children[odakI];if(c){var f=c.querySelector('[data-k="'+odakK+'"]');if(f&&f.getAttribute('aria-disabled')==='true')f=c.querySelector('[data-k="'+({yukari:'asagi',asagi:'yukari'}[odakK]||'diger')+'"]');var dt=f&&f.closest&&f.closest('details');if(dt)dt.open=true;if(f)f.focus()}}}

  /* --- revize (aynı uç, mod:revize; hak harcamaz, günlük/proje sınırı var) --- */
  var rvMesgul=false;
  function revize(dizin,talimat,tetik){
    if(!aiAcik()){duyur(T('Örnek kipte AI düzeltmesi kapalı.','AI revision is off in sample mode.'));return}
    if(rvMesgul)return;rvMesgul=true;rvNot.hidden=false;rvNot.className='not';rvNot.textContent=T('AI düzeltiyor…','AI is revising…');duyur(rvNot.textContent);
    tetik.setAttribute('aria-busy','true');tum.setAttribute('aria-disabled','true');rv.setAttribute('aria-busy','true');
    var gon=new Map(),sahneler=dizin.map(function(i){var c=JSON.parse(JSON.stringify(P.film.sahneler[i]));gon.set(i,c);var g=c;/* F11: özel sahnenin kodu (≤12 KB) revizeye gitmez; yanıtta geri konur */if(c.ozel&&c.ozel.kod){g=JSON.parse(JSON.stringify(c));delete g.ozel.kod;delete g.ozel.k7}return {i:i,sahne:g}});
    var f=P.film,govde={mod:'revize',proje_id:P.id,talimat:S.metin(talimat,300),sahneler:sahneler,
      film_ozet:{baslik:S.metin(f.baslik,60),bpm:f.bpm,sure:P.sure,dil:f.dil,palet:f.palet,tarz:f.tarz,sahne_sayisi:f.sahneler.length}};/* F11c §2 P12: yaratıcı projenin revizesi yaratıcı kiple gider (sunucu kip'i okur) */if(AK.yaraticiMi(f))govde.kip='yaratici';
    function bitti(){rvMesgul=false;tetik.removeAttribute('aria-busy');tum.removeAttribute('aria-disabled');rv.removeAttribute('aria-busy')}
    istek(govde,65000).then(function(y){bitti();
      if(!P||P.film!==f){rvNot.textContent=T('Proje değişti; düzeltme uygulanmadı.','The project changed; the revision was not applied.');return}
      var r=S.revizeTemizle(y,gon,{dil:f.dil,bpm:f.bpm},govde.kip==='yaratici'?{yaratici:true}:undefined);
      if(!r.ok){rvNot.className='not not-hata';rvNot.textContent=hataYazi({kod:'invalid_output',ucret:false});duyur(rvNot.textContent);return}
      /* istek sürerken sahne taşındıysa, silindiyse ya da düzenlendiyse o dizine yazma: yalnız gönderildiği gibi duran sahneler güncellenir */
      var uyg=0,atla=0;
      r.sahneler.forEach(function(x){var g=gon.get(x.i),c=f.sahneler[x.i];
        if(g&&c&&JSON.stringify(c)===JSON.stringify(g)){/* F10 U3: model hareket görmez; sahnenin hareketi korunur */if(c.hareket&&!x.sahne.hareket)x.sahne.hareket=c.hareket;var xo=x.sahne.tur==='ozel'&&x.sahne.ozel,co=c.tur==='ozel'&&c.ozel;if(xo&&co){if(xo.kod_id===undefined&&co.kod_id!==undefined)xo.kod_id=co.kod_id;if(!xo.kod&&co.kod&&xo.kod_id===co.kod_id){xo.kod=co.kod;if(co.k7)xo.k7=co.k7}}if(c.kadraj&&!x.sahne.kadraj){x.sahne.kadraj=c.kadraj;if(c.karakterler&&!x.sahne.karakterler)x.sahne.karakterler=JSON.parse(JSON.stringify(c.karakterler))}
          f.sahneler[x.i]=AK.tasi(c,x.sahne);uyg++}else atla++});
      if(!uyg){rvNot.className='not not-hata';rvNot.textContent=T('Sahneler bu sırada değiştiği için düzeltme uygulanmadı.','The scenes changed in the meantime, so the revision was not applied.');duyur(rvNot.textContent);return}
      var k=y.kalan||{};if(k&&sayi(k.ay)!==null)cipYaz({ay:k.ay,gun:KALAN?KALAN.gun:0});
      var ek=[];if(sayi(k.gun)>=1e5)ek.push(T('sınırsız','unlimited'));else{if(sayi(k.gun)!==null)ek.push(T('bugün '+k.gun,k.gun+' today'));if(sayi(k.proje)!==null)ek.push(T('bu projede '+k.proje,k.proje+' in this project'))}
      rvNot.className='not not-ok';rvNot.textContent=T(uyg+' sahne güncellendi.',uyg+' scenes updated.')+(atla?T(' '+atla+' sahne bu sırada değiştiği için atlandı.',' '+atla+' scenes changed in the meantime and were skipped.'):'')+(ek.length?T(' Kalan düzeltme: ',' Revisions left: ')+ek.join(', ')+'.':'');
      sahneListe(dizin.length===1?dizin[0]:null,dizin.length===1?'revize':null);degisti();duyur(rvNot.textContent);
    },function(r){bitti();rvNot.className='not not-hata';rvNot.textContent=hataYazi(r);duyur(rvNot.textContent)});
  }
  function yenidenKur(){bas.value=P.film.baslik;fDil.value=P.film.dil;fPal.value=P.film.palet;if(fTarz)fTarz.value=P.film.tarz;fBpm.value=String(P.film.bpm);renk.kap.hidden=P.film.palet!=='marka';sahneListe();degisti()}

  P.uyarilar=o.uyarilar||[];
  olcuKur();metinYaz();sahneListe();logoTaze();cizKare();OZN.yukle();kalite();oy.guncelle();taslakKaydet();if(P.pu)P.pu.yukle();AR.temaUygula(duz,PL.paletCoz(P.film));
  /* F10 U1: ilk kare fontlar hazır olunca (en çok 4 sn) çizilir, yedek fontla çizilmiş kare görünmez; logo acTaslak'ta zaten çözülmüş gelir */
  var ilk=function(){if(!oy||oy.font)return;oy.font=true;oy.yeniden=cizKare;cizKare();if(!AZ)oynatBasla(false)};if(M.fontlarHazir)M.fontlarHazir().then(ilk,ilk);else ilk();
  },sessiz);
}

/* ---------- açılış ---------- */
d.addEventListener('smc:aivideo',function(e){ciz(e&&e.detail)});
if(ORNEK){ciz({acik:true,kalan:null})}
else{var H=w.smcHak;if(w.indexedDB)sonTaslaklar().then(function(l){projeN=l.length},function(){});ciz(H&&H.aivideo);
  /* yanıt hiç gelmezse (betik yüklenemedi vb.) bekleme sonsuz kalmasın; /gen/quota zaman aşımı 10 sn */
  if(son==='bekle')bekleSaat=setTimeout(function(){bekleSaat=0;if(son==='bekle')ciz({acik:null})},15000)}
})();
