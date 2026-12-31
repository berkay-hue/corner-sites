/* Stüdyo · Kurgu (A8-S3b, 23.11): SmcMotor üstünde video / karusel düzenleyici.
   studyo-medya.js'in #studyo-medya üzerinde attığı iptal edilebilir 'studyo:taslak' olayını devralır (preventDefault)
   ve canlı önizleme + tasarım / marka / sahne ayarları + dışa aktarma kurar. Boş durumda "örnek" önizleme oynatır.
   Kurulum hata verirse olay iptal edilmez: studyo-medya.js'in yedek sahne listesi çizilir ve "Tekrar dene" notu çıkar.
   Satır içi stil yok: renk ve oranlar JS'ten CSS değişkeni olarak verilir (style.setProperty; CSP style-src 'self' uyumlu).
   Yüklenen logo / arka plan fotoğrafı yalnız tarayıcıda kalır (blob: URL), hiçbir yere gönderilmez.
   gkux16 (K1): Görsel'de istek length "1" ise (Biçim: Tek görsel; studyo-medya.js) st.tek: tek slayt düzenlenir. Slayt gezinmesi (‹ ›,
   sayaç), film şeridi, Slayt ekle ve satırdaki taşı/sil gizli; terim sayısız "Slayt" (tekil), özet "Tek görsel", İndir ana tıkı tek PNG
   (studyo-kurgu-ek.js), Medyayı değiştir penceresi tek slaytla (kurgu-degis.js). Hak ve plan metinleri aynen.
   gkux17 (K2): karuselde İndir ana tıkı "Tümü (PDF)" (kurgu-degis.js pdfAktar, istemcide); bilgi satırı "tek PDF; ayrı PNG'ler yandaki menüde",
   belge simgesi (IK.belge) menüdeki PDF seçeneği için. */
(function(){'use strict';
var S=window.Studyo;if(!S)return;
var T=S.T,$=S.$,el=S.el,d=document,EN=S.dil()==='en';
var kok=$('#studyo-medya');if(!kok)return;
var MOD=kok.getAttribute('data-mod')==='gorsel'?'gorsel':'video',VID=MOD==='video';
var AZ=S.azHareket();
/* Faz 9: seslendirme ve ek bölümler ayrı dosyalarda (studyo-kurgu-ses.js, studyo-kurgu-ek.js; bu dosyadan önce defer yüklenir).
   Paylaşılan kapanış durumu ctx ile verilir (getter/setter); davranış aynı. Dosyalar yoksa olay iptal edilmez, studyo-medya yedeği çizilir. */
if(typeof S.kurguSes!=='function'||typeof S.kurguEk!=='function')return;
var ctx={S:S,T:T,el:el,d:d,EN:EN,MOD:MOD,VID:VID,ikon:ikon,dugme:dugme,ipucuVer:ipucuVer,pasif:pasif,dby:dby,pasifMi:pasifMi,dk:dk,get DOGRULA(){return DOGRULA},tekil:tekil,tekilK:tekilK,get M(){return M},set M(v){M=v},get st(){return st},
get R(){return R},bul:bul,oynatYaz:oynatYaz,sesOlustur:sesOlustur,grup:grup,guncelle:guncelle,hesapYolu:hesapYolu,girisYol:girisYol,$:$,AZ:AZ,get TURLER(){return TURLER},get MAXB(){return MAXB},nedenP:nedenP,
get MESGUL_NEDEN(){return MESGUL_NEDEN},sureSoz:sureSoz,iki:iki,get marka(){return marka},proje:proje,sahneNo:sahneNo,boyut:boyut,slug:slug,indir:indir,bekle:bekle,ilk4:ilk4,get DURAK(){return DURAK},sahneyeGit:sahneyeGit,slaytGit:slaytGit,
get sesTampon(){return sesTampon},get sesCtx(){return sesCtx},listeKur:listeKur,kartAc:kartAc,get PX(){return PX},get SK(){return SK},set SK(v){SK=v},stokVar:stokVar,stokKilit:stokKilit,denemeDurum:denemeDurum,denemeKalan:denemeKalan,
get DENEME_BITTI(){return DENEME_BITTI},kilitSatir:kilitSatir,kaynakMetni:kaynakMetni,dis:dis,kunye:kunye,vidKunye:vidKunye,get DG(){return DG},set DG(v){DG=v},get DG_T(){return DG_T},set DG_T(v){DG_T=v},
get YEREL_N(){return YEREL_N},set YEREL_N(v){YEREL_N=v},medyaTur:medyaTur,medyaAd:medyaAd,odakHedef:odakHedef,gorselYenile:gorselYenile,aramaMetni:aramaMetni,stokYonu:stokYonu,stokHata:stokHata,stokYayin:stokYayin,
get OTO(){return OTO},gorselNesne:gorselNesne,baskaDugme:baskaDugme,vidBirak:vidBirak,baskaVideo:baskaVideo,gTercih:gTercih,
vidSureBak:vidSureBak,vidSnParam:vidSnParam,vidGecerli:vidGecerli,vidKirpilir:vidKirpilir,vidSureSinif:vidSureSinif,pxSrc:pxSrc,vidAc:vidAc,vidKoy:vidKoy,izgaraYaz:izgaraYaz,stokIstek:stokIstek,sesSureUzat:sesSureUzat,liIsaret:liIsaret,sn:sn,
kayitZamanla:kayitZamanla,zamanda:zamanda,ozetYaz:ozetYaz,tekMi:tekMi,yayinaGit:yayinaGit,ackYaz:ackYaz,pdfYap:pdfYap,
kutAcik:kutAcik,kutDurum:kutDurum,varlikId:varlikId,varlikRef:varlikRef,varlikSrc:varlikSrc,varlikKoy:varlikKoy,varlikAl:varlikAl,varlikBirak:varlikBirak,kutSec:kutSec,kutAc:kutAc,kutDugme:kutDugme,kutYokMetni:kutYokMetni,
get STOK_ONB(){return STOK_ONB}};
var KS=S.kurguSes(ctx),KE=S.kurguEk(ctx);
ctx.KS=KS;ctx.KE=KE;
/* kvux13 inceleme #3: seslendirme başlayınca/bitince İndir'in bilgi satırı da tazelenir ("ses hazırlanıyor" ilk sahnenin sesi bitmeden görünür) */
if(typeof KS.sesIzle==='function')KS.sesIzle(function(){aktarBilgiYaz()});
/* 09.12: video yayınla/paylaş kartı (studyo-kurgu-yayin.js) aynı ctx'i köprüden okur; davranış değişmez */
ctx.kok=kok;S.kurguKopru=ctx;
var ridGecerli=KS.ridGecerli,sesCtx=KS.sesCtx,sesDur=KS.sesDur,sesDur2=KS.sesDur2,sesHakBilgi=KS.sesHakBilgi,sesKartKur=KS.sesKartKur,sesOto=KS.sesOto,sesTampon=KS.sesTampon,
sesVarsayilan=KS.sesVarsayilan,sesYaz=KS.sesYaz,seslerAl=KS.seslerAl;
var aktarKur=KE.aktarKur,indirKur=KE.indirKur,indirYaz=KE.indirYaz,kaynakKur=KE.kaynakKur,markaKur=KE.markaKur,sil=KE.sil,sure=KE.sure,tasi=KE.tasi,vidSekmeVar=KE.vidSekmeVar,yerelBirak=KE.yerelBirak;
/* Faz 11: tembel modüller (ilk tıklamada import(); boşta panel.js önceden alır). kurgu-degis.js: aktarma işi, görsel değiştir
   penceresi, stok seçici, LinkedIn'e ekle. kurgu-ses-ui.js: seslendirme üretimi + "Dinle". Yüklenemezse ckModulHata satırı
   ("Tekrar dene" tek istek atar). Aynı anda gelen tıklamalarda son tıklama geçerli. ?v sürümü burada (MV). */
var MV={'kurgu-degis.js':'f29','kurgu-ses-ui.js':'f7','varlik.js':'f3','kutuphane-secici.js':'f5'},LZ={},LZB={};
/* dalga2c: ola(true) yükleme sürerken (düğmesi beklemede), ola(false) modül gelince ya da gelmeyince */
function tembel(ad,kap,cb,ola){
  if(LZ[ad]){cb(LZ[ad]);return}
  LZB[ad]=cb;if(ola){LZB[ad+'_o']=ola;ola(true)}if(LZB[ad+'_y'])return;LZB[ad+'_y']=1;
  var Y=window.ckModulAl||function(a,v){return import('/assets/'+a+'?v='+v)};
  Y(ad,MV[ad]).then(function(){
    LZB[ad+'_y']=0;var m=window.ckModul&&window.ckModul[ad.replace(/\.js$/,'')];
    if(!m)throw new Error('module_load');
    if(!LZ[ad])LZ[ad]=m.kur(ctx);var f=LZB[ad];LZB[ad]=null;tembelBitti(ad);if(f)f(LZ[ad]);
  }).then(null,function(){
    LZB[ad+'_y']=0;LZB[ad]=null;tembelBitti(ad);
    if(window.ckModulHata&&kap&&!kap.querySelector('.ck-hata-satir'))window.ckModulHata(kap,function(){tembel(ad,kap,cb,ola)});
  });
}
function tembelBitti(ad){var o=LZB[ad+'_o'];LZB[ad+'_o']=null;if(o)o(false)}
function degisM(){return LZ['kurgu-degis.js']}
/* gk2ux8: Yayınla kartının hazır JPEG'lerinden PDF (LinkedIn belgesi). Üretici PDF indirmeyle aynı (kurgu-degis.js pdfYap); slaytlar yeniden
   çizilmez. Modül ya da dosya okunamazsa reddeder, kart görselleri indirir. tembel() kullanılmaz: bekleyen tıklamanın yerini almasın */
function pdfYap(bl){
  var ad='kurgu-degis.js',Y=window.ckModulAl||function(a,v){return import('/assets/'+a+'?v='+v)};
  return Promise.resolve(LZ[ad]||Y(ad,MV[ad])).then(function(){
    if(!LZ[ad]){var m=window.ckModul&&window.ckModul['kurgu-degis'];if(!m)throw new Error('module_load');LZ[ad]=m.kur(ctx)}
    var sy=[],z=Promise.resolve();
    bl.forEach(function(b){z=z.then(function(){return jpegBas(b.slice(0,65536))}).then(function(ab){
      var j=LZ[ad].jpegBilgi(new Uint8Array(ab));if(!j||!j.w||!j.h)throw new Error('pdf_hata');sy.push({jpg:b,w:j.w,h:j.h,n:j.n})})});
    return z.then(function(){return LZ[ad].pdfYap(sy)});
  });
}
function jpegBas(b){
  if(typeof b.arrayBuffer==='function')return b.arrayBuffer();
  return new Promise(function(ok,red){var r=new FileReader();r.onload=function(){ok(r.result)};r.onerror=function(){red(new Error('pdf_hata'))};r.readAsArrayBuffer(b)});
}
function kapOf(b){return b&&b.parentNode||R.eylem||kok}
function degisAc(i,b){tembel('kurgu-degis.js',kapOf(b),function(m){m.degisAc(i,b)})}
function secici(i,b,tur){tembel('kurgu-degis.js',kapOf(b),function(m){m.secici(i,b,tur)})}
function degisKapat(){var m=degisM();if(m)m.degisKapat()}
function degisYaz(){var m=degisM();if(m)m.degisYaz()}
function degisZamanla(){var m=degisM();if(m)m.degisZamanla()}
function sesliMi(){return !!(VID&&st&&st.sahneler.some(function(s){return !!sesTampon(s)}))}
/* ses bağlamı tıklama jesti içinde açılsın diye modül gelmeden önce çağrılır */
ctx.aktar=function(fn){if(sesliMi())sesCtx();tembel('kurgu-degis.js',kapOf(R.aktarBilgi),function(m){m[fn]()},KE.hazirlik)};
ctx.sesUI=function(fn){var b=fn==='sesDinle'?R.sesDinle:R.sesOlustur;tembel('kurgu-ses-ui.js',kapOf(b),function(m){m[fn]()})};
function sesOlustur(){ctx.sesUI('sesOlustur')}
/* K3 (21.12): Kütüphane — yalnız /gen/quota kutuphane:true iken görünür (hak-cip.js → smcHak.kutuphane); kapalıyken eski akış aynen.
   Sahne görseli {kaynak:'varlik',varlik:<id>}: kayda "varlik:<id>" yazılır, görüntü varlik.js blob: önbelleğinden gelir (SmcMotor değişmez).
   Dosya silinmiş ya da erişilemiyorsa kırık görsel yok: sahne renkte kalır, "Görsel kütüphaneden silindi" uyarısı. */
var VR_RE=/^varlik:([1-9]\d{0,15})$/,VP=null,KUT_SIRA=[];
function kutAcik(){var h=window.smcHak;return !!(h&&h.kutuphane&&h.kutuphane.acik===true)}
/* true | false | null (henüz bilinmiyor; son bilinen açık durum sessionStorage'da) */
function kutDurum(){var h=window.smcHak;if(!h)return false;var k=h.kutuphane;if(k&&(k.acik===true||k.acik===false))return k.acik;try{return window.sessionStorage.getItem('smc-kutuphane')==='1'?true:null}catch(e){return null}}
function varlikId(v){var n=0,m;if(typeof v==='number')n=v;else if(typeof v==='string'){m=VR_RE.exec(v)||/^([1-9]\d{0,15})$/.exec(v);n=m?Number(m[1]):0}return Number.isSafeInteger(n)&&n>0?n:0}
function varlikRef(r){if(r&&typeof r==='object')return r.kaynak==='varlik'?varlikId(r.varlik!=null?r.varlik:r.id):varlikId(r.varlik_id!=null?r.varlik_id:r.varlik);return varlikId(r)}
/* sunucu "varlik:" ile başlayan serbest metni reddeder (400 host): alt metin buna benzemesin */
function altTemiz(a){a=kirp(a,300);return /^\s*varlik\s*:/i.test(a)?'':a}
function varlikAl(){
  var V=window.smcVarlik;if(V&&typeof V.blobUrl==='function')return Promise.resolve(V);
  if(VP)return VP;
  var Y=window.ckModulAl||function(a,v){return import('/assets/'+a+'?v='+v)};
  VP=Promise.resolve().then(function(){return Y('varlik.js',MV['varlik.js'])}).then(function(){var V=window.smcVarlik;if(!V||typeof V.blobUrl!=='function')throw new Error('module_load');return V});
  VP.then(null,function(){VP=null});
  return VP;
}
/* pxSrc/pxVid'in kütüphane karşılığı: {id,url} (url yalnız blob:); silinmiş/erişilemez dosyada ret */
function varlikSrc(ref){
  var id=varlikRef(ref);if(!id)return Promise.reject(new Error('ref'));
  return varlikAl().then(function(V){return V.blobUrl(id,false)}).then(function(u){if(typeof u!=='string'||u.indexOf('blob:')!==0)throw new Error('url');return {id:id,url:u}});
}
function varlikKullanimda(id){
  if(marka&&(marka.logoVarlik===id||marka.arkaVarlik===id))return true;
  return !!(st&&st.sahneler.some(function(s){var g=s.gorsel,b=s.bekleyen;return !!(g&&g.kaynak==='varlik'&&g.varlik===id||b&&b.kaynak==='varlik'&&b.varlik===id)}));
}
/* tam boy blob başka sahne/marka kullanmıyorsa bırakılır (aynı turda yeniden konan görsel korunur) */
function varlikBirak(id){id=varlikId(id);if(!id)return;setTimeout(function(){if(varlikKullanimda(id))return;var V=window.smcVarlik;if(V&&typeof V.tamBirak==='function'){try{V.tamBirak(id)}catch(e){}}},0)}
function kutYokMetni(){return T('Görsel kütüphaneden silindi','Image was removed from your library')}
/* o: {sec: kullanıcı seçti (begen + duyuru), geri: kayıttan geri yükleme (kayıt tetiklenmez)} */
function varlikKoy(i,id,alt,o){
  o=o||{};id=varlikId(id);var s=st&&st.sahneler[i],kd=kutDurum();if(!id||!s||kd===false)return;
  var bu=st,ham={kaynak:'varlik',varlik:id,src:'varlik:'+id,alt:altTemiz(alt)};
  delete s.varlikYok;
  if(!o.sec){s.bekleyen=ham;s.elle=true}
  function yer(){return st===bu?st.sahneler.indexOf(s):-1}
  /* vrAtla: yükleme sürerken kayıt yapıldı ve başvuru o kayda yazılmadı (medyaAl) → geri yüklemede de gerçek kayıt */
  function kaydet(){var atla=!!s.vrAtla;delete s.vrAtla;if(o.geri&&!atla){st.geri=true;guncelle();st.geri=false}else guncelle()}
  function yukle(){
    varlikSrc(id).then(function(r){
      return new Promise(function(coz,red){var im=new Image();im.onload=function(){if(im.naturalWidth>0)coz({im:im,url:r.url});else red(new Error('img'))};im.onerror=function(){red(new Error('img'))};im.src=r.url});
    }).then(function(x){
      var j=yer();if(j<0||(!o.sec&&s.bekleyen!==ham)){varlikBirak(id);return}
      yerelBirak(s);if(s.video){vidBirak(s.video.el);s.video=null}
      s.gorsel={img:x.im,kaynak:'varlik',varlik:id,id:'varlik:'+id,photographer:'',photographer_url:'',url:'',alt:ham.alt,thumb:x.url,src:'varlik:'+id,w:x.im.naturalWidth,h:x.im.naturalHeight};
      s.bekleyen=null;s.vbekleyen=null;delete s.varlikYok;s.elle=true;s.oto=false;if(o.sec)s.begen=true;
      gorselYenile(j);kaydet();
      if(o.sec){if(DG&&DG.dlg.open)degisYaz();S.durum(T(tekil(j)+': kütüphanendeki görsel eklendi.',tekil(j)+': image from your library added.'))}
    },function(){
      varlikBirak(id);var j=yer();if(j<0)return;
      if(o.sec){var m=T('Görsel kütüphaneden silindi. Başka bir görsel seç.','Image was removed from your library. Pick another image.');S.durum(m);S.toast(m);return}
      if(s.bekleyen!==ham)return;
      s.bekleyen=null;s.varlikYok=id;gorselYenile(j);kaydet();
      S.durum(T(tekil(j)+': görsel kütüphaneden silindi.',tekil(j)+': image was removed from your library.'));
    });
  }
  if(kd===true){yukle();return}
  /* bayrak henüz bilinmiyor: smc:kutuphane gelince yalnız açıksa yüklenir; kapalı ya da yine bilinmiyorsa (/gen/quota hatası) bekleyen düşer, eski akış */
  KUT_SIRA.push(function(){
    if(kutDurum()===true){yukle();return}
    var j=yer();if(j>=0&&!o.sec&&s.bekleyen===ham){s.bekleyen=null;gorselYenile(j)}
  });
}
function kutAc(tur,acan,cb,secili){if(!kutAcik())return;tembel('kutuphane-secici.js',kapOf(acan),function(m){m.ac({tur:tur,acan:acan,secili:secili||0},cb)})}
function kutSec(i,b){kutAc('gorsel',b,function(sec){if(sec&&sec.id)varlikKoy(i,sec.id,sec.ad,{sec:true})},varlikRef(st&&st.sahneler[i]&&st.sahneler[i].gorsel))}
function kutDugme(i,cls){
  var b=dugme((cls||'btn-hafif')+' kr-kut-ac','kutuphane',T('Kütüphanem','My library'));b.appendChild(el('span','sr',' · '+tekil(i)));
  b.setAttribute('aria-haspopup','dialog');b.addEventListener('click',function(){kutSec(i,b)});return b;
}
function kutModV(){var y=window.ckYukle;if(kutAcik()&&y&&y.MOD_V){y.MOD_V['varlik.js']=MV['varlik.js'];y.MOD_V['kutuphane-secici.js']=MV['kutuphane-secici.js']}}
d.addEventListener('smc:kutuphane',function(e){
  var a=e&&e.detail?e.detail.acik:null,q=KUT_SIRA;KUT_SIRA=[];kutModV();
  q.forEach(function(f){try{f(a)}catch(x){}});
  if(st&&R.liste&&(kutAcik()||R.liste.querySelector('.kr-kut-ac')))gorselTumu();
  if(DG&&DG.dlg.open)degisZamanla();
});
(function(){var y=window.ckYukle;if(y&&y.MOD_V){y.MOD_V['kurgu-degis.js']=MV['kurgu-degis.js'];if(VID)y.MOD_V['kurgu-ses-ui.js']=MV['kurgu-ses-ui.js']}kutModV()})();
/* E1·G: çerez şeridi (panel.js .ckb, html.ckb-acik) açıkken yapışkan önizleme kartı şeridin üstünde biter; --cerez-h CSS'te düşülür */
(function(){var r=d.documentElement,ro=null,izli=null;
  /* Faz 9 INP: çekmece açıkken şerit gizli (boot.css) ve içerik perde altında; ölçüm atlanır, kapanınca sınıf değişimi yeniden ölçer */
  function olc(){if(r.classList.contains('pn-cekmece'))return;var b=d.querySelector('.ckb'),h=b&&!b.hidden&&r.classList.contains('ckb-acik')?Math.ceil(b.getBoundingClientRect().height+24):0;
    r.style.setProperty('--cerez-h',h+'px');
    if(b&&b!==izli&&window.ResizeObserver){if(ro)ro.disconnect();ro=new ResizeObserver(olc);ro.observe(b);izli=b}}
  if(window.MutationObserver)new MutationObserver(olc).observe(r,{attributes:true,attributeFilter:['class']});
  window.addEventListener('resize',olc);olc();
})();
var TK='smc-kurgu-'+MOD,TURLER=['image/png','image/jpeg','image/webp'],MAXB=5*1024*1024,MAXS=30,UZ_MET=70,UZ_ALT=120,UZ_ACK=2200;
var NS='http://www.w3.org/2000/svg';
var IK={
  oynat:'M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z',
  dur:'M8 5v14M16 5v14',geri:'m15 6-6 6 6 6',ileri:'m9 6 6 6-6 6',yukari:'m6 15 6-6 6 6',asagi:'m6 9 6 6 6-6',
  sil:'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',ekle:'M12 5v14M5 12h14',
  indir:'M12 4v11m-5-5 5 5 5-5M5 20h14',yukle:'M12 20V9m-5 5 5-5 5 5M5 4h14',kapat:'M6 6l12 12M18 6 6 18',
  resim:'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9.5h.01',
  tasarim:'M12 3a9 9 0 1 0 0 18c1 0 1.6-.7 1.6-1.5 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.8.7-1.5 1.5-1.5H16a5 5 0 0 0 5-5c0-4.3-4-7.8-9-7.8zM7.5 11.5h.01M10 7.5h.01M14.5 7.5h.01',
  marka:'M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9zM7.5 7.5h.01',sahne:'M4 6h16M4 12h16M4 18h10',aciklama:'M5 5h14v10H9l-4 4z',
  video:'M3 5h13v14H3zM16 10l5-3v10l-5-3',tekrar:'M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4',
  arama:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4.2-4.2',
  kilit:'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5zM12 15v2',
  buyut:'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',kucult:'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
  ses:'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
  sesKapali:'M4 9h4l5-4v14l-5-4H4zM16 9l6 6M22 9l-6 6',
  kutuphane:'M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z',
  uyari:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8v5M12 16h.01',
  vurgu:'M9.5 11.5 16 5l4 4-6.5 6.5zM9.5 11.5 8 15l2 2 3.5-1.5M8 15l-3 4h4l1-2M13 20h7',
  belge:'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  resimler:'M3 8h13v12H3zM7 8V4h14v12h-5M3 17l4-4 3 3 2-2 4 4',
  bilgi:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01'
};

function ikon(ad,cls){
  var s=d.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');
  s.setAttribute('class','ikon'+(cls?' '+cls:''));var p=d.createElementNS(NS,'path');p.setAttribute('d',IK[ad]);s.appendChild(p);return s;
}
function dugme(cls,ik,metin,etiket){
  var b=el('button','btn '+cls);b.type='button';
  if(ik)b.appendChild(ikon(ik,ik==='oynat'?'ikon-dolu':''));
  if(metin)b.appendChild(el('span',null,metin));
  if(etiket){b.setAttribute('aria-label',etiket);ipucuVer(b,etiket)}
  return b;
}
/* Faz 6: title yerine ipucu. ckOdak.ipucu varsa o (data-ipucu, title kalkar, adsız ikon düğmeye aria-label);
   yoksa aynısı yerelde. ac: bilgi metni ekran okuyucuya da gider (gizli sr kabında span + aria-describedby). */
var ipSay=0;
function ipucuVer(b,m,ac){
  if(!b)return;b.removeAttribute('title');
  if(!m){b.removeAttribute('data-ipucu');if(b._ipSr){b._ipSr.textContent='';dby(b,b._ipSr.id,false)}return}
  var O=window.ckOdak;
  if(!ac&&O&&O.ipucu){O.ipucu(b,m);return}
  b.setAttribute('data-ipucu',m);
  if(!b.getAttribute('aria-label')&&!b.textContent.trim())b.setAttribute('aria-label',m);
  if(ac){var k=d.getElementById('kr-ip-sr');if(!k){k=el('div');k.id='kr-ip-sr';k.hidden=true;d.body.appendChild(k)}
    if(!b._ipSr){b._ipSr=el('span');b._ipSr.id='kr-ip-'+(++ipSay);k.appendChild(b._ipSr)}
    b._ipSr.textContent=m;dby(b,b._ipSr.id,true)}
}
/* Faz 6: yeniden çizimde odak korunur (ckOdak.koru; yoksa yerel: id > data-odak-anahtar > sınıf+sıra, yoksa kökteki ilk odaklanabilir) */
function koruCiz(kok,ciz){
  var O=window.ckOdak;if(O&&O.koru)return O.koru(kok,ciz);
  var a=d.activeElement;if(!kok||!a||a===kok||!kok.contains(a))return ciz();
  var sec=a.id?'#'+(window.CSS&&CSS.escape?CSS.escape(a.id):a.id):a.getAttribute('data-odak-anahtar')?'[data-odak-anahtar="'+a.getAttribute('data-odak-anahtar')+'"]':null,sira=-1,sinif=a.classList[0];
  if(!sec&&sinif){sira=Array.prototype.indexOf.call(kok.getElementsByClassName(sinif),a)}
  ciz();
  var h=sec?kok.querySelector(sec):sinif&&sira>=0?kok.getElementsByClassName(sinif)[sira]:null;
  if(!h||h.disabled||h.hidden)h=kok.querySelector('button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]');
  if(h&&d.activeElement!==h)h.focus({preventScroll:true});
}
function pasif(b,x){if(!b)return;if(x)b.setAttribute('aria-disabled','true');else b.removeAttribute('aria-disabled')}
/* Faz 5 C-2: devre dışı düğmeye görünür neden + aria-describedby */
function dby(b,id,on){if(!b||!id)return;var l=(b.getAttribute('aria-describedby')||'').split(/\s+/).filter(function(x){return x&&x!==id});
  if(on)l.push(id);if(l.length)b.setAttribute('aria-describedby',l.join(' '));else b.removeAttribute('aria-describedby')}
function nedenP(id,sonra,metin,on){var p=d.getElementById(id);
  if(!p){if(!on||!sonra||!sonra.parentNode)return null;p=el('p','ipucu st-neden');p.id=id;sonra.parentNode.insertBefore(p,sonra.nextSibling)}
  if(p.textContent!==metin)p.textContent=metin;p.hidden=!on;return p}
/* kvux4 (AK-D5): Video'da meşgul nedeni dışa aktarmayı ve çıkışı söyler (kayıt bloğunda İptal var); Görsel'de eski metin (iş kısa, İptal yok) */
var MESGUL_NEDEN=VID?T('Dışa aktarma sürüyor; bitince ya da İptal edince açılır.','Export in progress; available again when it finishes or you press Cancel.'):T('Önceki istek sürüyor.','The previous request is still running.');
function pasifMi(b){return b.getAttribute('aria-disabled')==='true'}
function sn(x){var v=Math.round(x*10)/10;return EN?v+' s':String(v).replace('.',',')+' sn'}
/* dakika:saniye (48 → "0:48", 75,4 → "1:15") */
function dk(x){var v=Math.max(0,Math.round(x));return Math.floor(v/60)+':'+(v%60<10?'0':'')+(v%60)}
/* 403 email_unverified (ücretli uçlar): seo-analiz/chatbot ile aynı metin */
var DOGRULA=T('Önce e-posta adresini doğrula. Doğrulama e-postasını Ayarlar sayfasından yeniden gönderebilirsin.','Please verify your email first. You can resend the verification email from Settings.');
function sure(t){t=Math.max(0,Math.floor(t+0.0001));return Math.floor(t/60)+':'+(t%60<10?'0':'')+(t%60)}
function sureSoz(t){t=Math.max(0,Math.round(t));return EN?t+(t===1?' second':' seconds'):t+' saniye'}
function kis(x){x=Number(x)||3.5;return Math.min(15,Math.max(1.5,Math.round(x*2)/2))}
function iki(n){return n<10?'0'+n:''+n}
function oranSayi(a){var x=String(a).split(':');return (+x[0]||1)/(+x[1]||1)}
/* 05.12 video uyumu. Oran sınıfı |ln(klip oranı / kare oranı)| üzerinden; eşikler sunucudaki stockFit ile aynı (generate.js STOCK_FIT).
   0 = kırpma fark edilmez, 1 = az kırpılır, 2 = belirgin kırpılır (yalnız son çare), 3 = uymaz (otomatik seçilmez). Ölçü bilinmiyorsa 2. */
var VID_ESIK=[0.23,0.36,0.58];
function vidOran(v){
  if(!v)return 0;
  var f=v.file||{},c=[[v.fw,v.fh],[f.width,f.height],[v.w,v.h],[v.width,v.height]],k,a,b;
  for(k=0;k<c.length;k++){a=+c[k][0];b=+c[k][1];if(a>0&&b>0)return a/b}
  return 0;
}
function vidSapma(v,a){var r=vidOran(v);return r>0?Math.abs(Math.log(r/oranSayi(a))):-1}
function vidOranSinif(v,a){var x=vidSapma(v,a);return x<0?2:x<=VID_ESIK[0]?0:x<=VID_ESIK[1]?1:x<=VID_ESIK[2]?2:3}
function vidKirpilir(v,a){return vidSapma(v,a)>VID_ESIK[1]}
/* Klip, sahne süresi + bir sonraki sahneye geçiş boyunca oynar (motor syncVid). Geçiş süresi şablondan; eski motor vermezse 0,7 sn. */
function vidGecis(){var t=st&&M&&M.templates?tplO(st.t.template):null,x=t?+t.tr:NaN;return x>=0?x:0.7}
function vidKalis(s){
  var n=st?st.sahneler.indexOf(s):-1,son=n>=0&&n===st.sahneler.length-1;
  return (+(s&&s.secs)||0)+(son?0:vidGecis());
}
function vidGerek(s){return vidKalis(s)+0.3}
/* Süre sınıfı: 0 = yeter, 1 = biraz kısa (motor son kareyi tutar, başa sarmaz), 2 = daha kısa (başa sarar; son çare), 3 = çok kısa (seçilmez).
   Yüklü klipte gerçek süre (el.duration) motorla aynı ölçülür: eksik VID_TUT'u (motordaki VID_HOLD) aşmıyorsa 1, pay eklenmez.
   Adayda yalnız Pexels'in tam saniyeye yuvarladığı süre vardır: 0,3 sn pay eklenir ve en çok 1 sn kısa olan 1 sayılır
   (yuvarlama payıyla gerçek eksik VID_TUT'u aşmaz). Süre bilinmiyorsa 1. */
var VID_TUT=1.2;
function vidSureSinif(v,s){
  var e=v&&v.el,ger=!!e&&e.duration>0&&isFinite(e.duration),du=ger?e.duration:+(v&&(v.duration||v.dur))||0,g=ger?vidKalis(s):vidGerek(s);
  if(!(du>0))return 1;
  return du>=g?0:du>=g-(ger?VID_TUT+0.01:1)?1:du>=Math.max(2,0.75*g)?2:3;
}
/* /gen/stock secs parametresi: 0,5..60, en çok bir ondalık */
function vidSnParam(n){n=+n;return n>0?String(Math.min(60,Math.max(0.5,Math.round(n*10)/10))):''}
function nesne(){return EN?'scene':'sahne'}
function tekMi(){return !!(!VID&&st&&st.tek)}
function birim(n){return tekMi()?T('Tek görsel','Single image'):VID?(EN?n+(n===1?' scene':' scenes'):n+' sahne'):(EN?n+(n===1?' slide':' slides'):n+' slayt')}
/* gkux16: tek görselde sıra numarası yok; inceleme 6: terim pencerenin geri kalanıyla aynı, "Görsel" ("Bu görsel için", "Görsel önizlemesi").
   tekilK: EN cümle içi biçim ("Photo added to the image." / "… to slide 3."); "Görsel görseli" gibi çakışan cümleler kendi dalında */
function tekil(i){return tekMi()?T('Görsel','Image'):VID?T((i+1)+'. sahne','Scene '+(i+1)):T((i+1)+'. slayt','Slide '+(i+1))}
function tekilK(i){return tekMi()?'the image':tekil(i).toLocaleLowerCase('en-US')}

/* ---- tercihler (cihazda) ---- */
function tercihOku(){try{var x=JSON.parse(S.depo(TK)||'{}');return x&&typeof x==='object'?x:{}}catch(e){return {}}}
function tercihYaz(){if(!st)return;try{S.depo(TK,JSON.stringify({template:st.t.template,aspect:st.t.aspect,palette:st.t.paletSecildi?st.t.palette:'',vurgu:st.t.vurgu||'',ad:st.t.ad,kulp:st.t.kulp}))}catch(e){}}

/* ---- motor yardımcıları ---- */
var M=null,st=null,R={};
/* 09.12: video sayfasında alt araç çubuğu yok — kopyala düğmeleri ilgili panel grubuna taşınır (açıklama → Gönderi açıklaması, sahne → Sahneler);
   ARAC/KSB yüklemede bir kez yakalanır, kur() ve hata yolunda aracGeri() ile #studyo-medya'ya geri döner (eski .kr silinirken kaybolmasın) */
var ARAC=kok.querySelector('.st-arac'),KSB=VID?d.getElementById('sb-kopya-sahne'):null;
function aracGeri(){if(!ARAC)return;if(KSB&&KSB.parentNode!==ARAC){KSB.classList.remove('btn-kucuk','kr-kopya-sahne');ARAC.appendChild(KSB)}ARAC.classList.remove('kr-arac');if(ARAC.parentNode!==kok)kok.appendChild(ARAC)}
var marka={logo:null,logoUrl:'',logoAd:'',arka:null,arkaUrl:'',arkaAd:''};
function bul(a,id){for(var i=0;i<a.length;i++)if(a[i].id===id)return a[i];return null}
function tplO(id){return bul(M.templates,id)||M.templates[0]}
function adi(o){return o?(EN?o.name_en:o.name_tr):''}
function paletId(){return st.t.paletSecildi&&bul(M.palettes,st.t.palette)?st.t.palette:tplO(st.t.template).palette}
function proje(ek){
  ek=ek||{};var tp=ek.template||st.t.template,pid=ek.template&&!st.t.paletSecildi?tplO(tp).palette:paletId();
  return {template:tp,aspect:ek.aspect||st.t.aspect,palette:st.t.vurgu?{id:pid,accent:st.t.vurgu}:pid,
    brand:{name:st.t.ad,handle:st.t.kulp},logo:marka.logo,bgImage:marka.arka,lang:EN?'en':'tr',
    /* gk2ux7: tek slaytlık görselde motor sayfa göstergesi çizmez; Video ve çok slaytta alan yok sayılır */
    tek:!VID&&st.sahneler.length===1,
    scenes:st.sahneler.map(function(s){return {text:s.text,sub:s.sub,secs:VID?s.secs:0,image:s.video&&s.video.hazir?s.video.el:(s.gorsel?s.gorsel.img:null),audio:ek.template?null:sesTampon(s)}})};
}
function baslangiclar(){var a=[],t=0;st.sahneler.forEach(function(s){a.push(t);t+=VID?s.secs:0});st.basla=a;st.toplam=t}
function sahneNo(t){var a=st.basla||[0],i=0;while(i<a.length-1&&t>=a[i+1])i++;return i}
function oturan(i){var b=st.basla[i]||0,s=st.sahneler[i]?st.sahneler[i].secs:3.5;return b+Math.max(0.3,Math.min(s*0.7,s-0.2))}
/* kv2ux1 (1.1): oynat dairesi sahnenin yazısını örtmez. daireYer saf: kutular = sahne başına [x0,y0,x1,y1] (px) listeleri, g×y çerçeve, c daire çapı,
   e = altındaki etiketin {g,y,ara} ölçüsü (yoksa null). Ortaya en yakın boş yeri döndürür (% x, % y); boş yer yoksa en az örteni. Yatayda ortada kalmak yeğlenir. */
function daireYer(kutular,g,y,c,e){
  var pay=8,r=c/2,hep=[].concat.apply([],kutular),iyi=null;
  function ort(k,x0,y0,x1,y1){var a=Math.min(k[2],x1)-Math.max(k[0],x0),b=Math.min(k[3],y1)-Math.max(k[1],y0);return a>0&&b>0?a*b:0}
  for(var iy=0;iy<=50;iy++)for(var ix=0;ix<=20;ix++){
    var cx=g*ix/20,cy=y*iy/50,yg=Math.max(r,e?e.g/2:0),alt=cy+r+(e?e.ara+e.y:0);
    if(cx-yg<pay||cx+yg>g-pay||cy-r<pay||alt>y-pay)continue;
    var o=0;hep.forEach(function(k){o+=ort(k,cx-r-pay,cy-r-pay,cx+r+pay,cy+r+pay);if(e)o+=ort(k,cx-yg-pay,cy+r,cx+yg+pay,alt+pay)});
    var u=Math.abs(cx-g/2)*2+Math.abs(cy-y/2);
    if(!iyi||o<iyi.o-.5||(Math.abs(o-iyi.o)<=.5&&u<iyi.u))iyi={o:o,u:u,x:ix*5,y:iy*2};
  }
  return iyi||{o:0,u:0,x:50,y:50};
}
/* sahnelerin yazı kutuları (çerçeve oranı 0–1): motor görünmeyen küçük bir tuvale oturmuş kareyi ve sahnenin son anını çizer (kısa sahnede alt satır
   oturan karede daha girmemiş olur), her fillText'in yeri kaydedilir */
var yaziOnb={k:'',v:[]};
function yaziKutulari(){
  var t=st.t,k=JSON.stringify([t.template,t.aspect,t.ad,t.kulp,!!marka.logo,!!(R.cerceve&&R.cerceve.classList.contains('hazir')),st.sahneler.map(function(s){return [s.text,s.sub,s.secs,!!(s.gorsel||s.video)]})]);
  if(yaziOnb.k===k)return yaziOnb.v;
  var a=M.aspects[t.aspect]||M.aspects['9:16'],cv=el('canvas');cv.width=360;cv.height=Math.round(360*a[1]/a[0]);
  var c=cv.getContext('2d'),as=c.fillText,l=[],W=cv.width,H=cv.height,p=proje();
  c.fillText=function(m,x,y){
    if(c.globalAlpha>.05&&String(m).trim()){
      var o=c.measureText(m),q=c.getTransform(),xs=[],ys=[];
      [[x-o.actualBoundingBoxLeft,y-o.actualBoundingBoxAscent],[x+o.actualBoundingBoxRight,y-o.actualBoundingBoxAscent],[x-o.actualBoundingBoxLeft,y+o.actualBoundingBoxDescent],[x+o.actualBoundingBoxRight,y+o.actualBoundingBoxDescent]].forEach(function(n){xs.push((q.a*n[0]+q.c*n[1]+q.e)/W);ys.push((q.b*n[0]+q.d*n[1]+q.f)/H)});
      l.push([Math.min.apply(null,xs),Math.min.apply(null,ys),Math.max.apply(null,xs),Math.max.apply(null,ys)]);
    }
    return as.apply(c,arguments);
  };
  var v=st.sahneler.map(function(s,i){l=[];[oturan(i),(st.basla[i]||0)+s.secs-.05].forEach(function(z){try{M.draw(c,p,z)}catch(e){}});return l});
  yaziOnb={k:k,v:v};return v;
}
/* durakken: önce bütün sahnelerde boş kalan yer (daire sahneden sahneye oynamaz), yoksa duran sahnenin boş yeri; etiket sığmıyorsa yalnız daire hesaplanır */
function daireYaz(){
  var b=R.buyuk;if(!VID||!b||b.hidden||!st||!st.oynat||!R.cerceve)return;
  var g=R.cerceve.clientWidth,y=R.cerceve.clientHeight,c=b.offsetWidth;if(!g||!y||!c)return;
  var v=yaziKutulari().map(function(l){return l.map(function(k){return [k[0]*g,k[1]*y,k[2]*g,k[3]*y]})});
  var bu=[v[sahneNo(st.oynat.time)]||[]],et=b.hasAttribute('data-yazi')?{g:Math.min(124,g-24),y:24,ara:8}:null,s=null;
  [[v,et],[bu,et],[v,null],[bu,null]].some(function(d){s=daireYer(d[0],g,y,c,d[1]);return s.o<=.5});
  b.style.setProperty('--kr-x',s.x+'%');b.style.setProperty('--kr-y',s.y+'%');
}
function boyut(cv,aspect,cssW,tavan){
  var a=M.aspects[aspect]||M.aspects['9:16'],dpr=window.devicePixelRatio||1;
  var w=Math.max(48,Math.min(tavan||a[0],Math.round((cssW||cv.clientWidth||360)*dpr))),h=Math.round(w*a[1]/a[0]);
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
}
function senkron(){
  var t=S.medya&&S.medya.taslak;if(!t||!st)return;
  t.scenes=st.sahneler.map(function(s){var o={text:s.text,sub:s.sub,secs:VID?s.secs:0};if(s.q)o.q=s.q;return o});
  t.caption=st.aciklama;
}
function slug(){
  var s=String((st.taslak&&st.taslak.title)||(st.sahneler[0]&&st.sahneler[0].text)||'').toLocaleLowerCase('tr');
  var m={'ç':'c','ğ':'g','ı':'i','ö':'o','ş':'s','ü':'u','â':'a','î':'i','û':'u'};
  s=s.replace(/[çğıöşüâîû]/g,function(c){return m[c]});
  try{s=s.normalize('NFKD').replace(/[̀-ͯ]/g,'')}catch(e){}
  s=s.replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40).replace(/-+$/,'');
  return s||'taslak';
}
function indir(blob,ad){
  var u=URL.createObjectURL(blob),a=d.createElement('a');a.href=u;a.download=ad;a.rel='noopener';a.hidden=true;
  d.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},1500);
}
function bekle(ms){return new Promise(function(r){setTimeout(r,ms)})}

/* ---- durum ---- */
function durumKur(det){
  var tr=tercihOku(),t=det.draft||{},md=det.medya;
  /* C1·3 geri yükleme: kayıtlı medya tercihin önüne geçer (geçersiz alan tercihe düşer) */
  if(md&&typeof md==='object'){
    var pa=typeof md.palette==='string'?md.palette:(md.palette&&typeof md.palette==='object'?md.palette.id:''),br=md.brand&&typeof md.brand==='object'?md.brand:{};
    tr={template:md.template||tr.template,aspect:md.aspect||tr.aspect,palette:pa,vurgu:md.vurgu||(md.palette&&md.palette.accent)||'',
      ad:typeof br.name==='string'&&br.name?br.name.slice(0,60):tr.ad,kulp:typeof br.handle==='string'?br.handle:tr.kulp};
  }
  var tp=tr.template&&bul(M.templates,tr.template)?tr.template:(VID?'kinetik':'kart');
  var as=typeof tr.aspect==='string'&&Object.prototype.hasOwnProperty.call(M.aspects,tr.aspect)?tr.aspect:(VID?'9:16':'4:5');
  var ps=!!(tr.palette&&bul(M.palettes,tr.palette));
  /* kayıtlı medya her zaman bir palet taşır (şablonun varsayılanı dahil): varsayılansa "seçildi" sayma */
  if(ps&&md&&typeof md==='object'&&tr.palette===tplO(tp).palette)ps=false;
  var sah=(Array.isArray(t.scenes)?t.scenes:[]).slice(0,!VID&&det.body&&String(det.body.length)==='1'?1:MAXS).map(function(s){s=s||{};return {text:String(s.text||''),sub:String(s.sub||''),secs:VID?kis(s.secs>0?s.secs:3.5):0,q:qOk(s.q)}});
  if(!sah.length)sah=[{text:'',sub:'',secs:VID?3.5:0}];
  /* 29.11 seçilen video süresi (15/30/60 sn): seslendirme bundan uzunsa not düşülür. Gövde yoksa (eski kayıt) taslağın
     ilk secs toplamı en yakın seçeneğe yuvarlanır. */
  var hb0=det.body&&+det.body.length,hedef=0;
  if(VID){if(hb0===15||hb0===30||hb0===60)hedef=hb0;else{var ts=(Array.isArray(t.scenes)?t.scenes:[]).reduce(function(a,s){return a+(s&&s.secs>0?+s.secs:0)},0);
    if(ts>0)hedef=[15,30,60].reduce(function(a,x){return Math.abs(x-ts)<Math.abs(a-ts)?x:a},15)}}
  /* F2: seslendirme tercihi yalnız {acik,id} olarak kayıtlı medyadan gelir; ses dosyası hiçbir yere yazılmaz */
  /* B·4: imzalı seslendirme oturumu (rid, 24 sa) da kayıtta durur; süresi geçmişse atılır. Eski ses kimlikleri ALIAS ile yeni yuvaya döner. */
  var sv=md&&typeof md==='object'&&md.ses&&typeof md.ses==='object'?md.ses:null,sid=sv&&typeof sv.id==='string'?(KS.SES_ALIAS[sv.id]||sv.id):'';
  var rid=sv&&typeof sv.rid==='string'&&KS.RID_RE.test(sv.rid)?sv.rid:'',rs=rid&&typeof sv.ridSon==='number'&&sv.ridSon>Date.now()?sv.ridSon:0;
  return {taslak:t,ses:{acik:!!(VID&&sv&&sv.acik===true),id:KS.TTS_ID.test(sid)?sid:sesVarsayilan(),geri:!!(VID&&sv&&sv.acik===true),rid:rs?rid:'',ridSon:rs,yeniden:!!(rid&&!rs)},sahneler:sah,aciklama:String(t.caption||''),
    t:{template:tp,aspect:as,palette:ps?tr.palette:'',paletSecildi:ps,vurgu:/^#[0-9a-f]{6}$/i.test(tr.vurgu||'')?tr.vurgu.toLocaleLowerCase('en-US'):'',
      ad:typeof tr.ad==='string'&&tr.ad?tr.ad:String((det.marka&&det.marka.name)||'').slice(0,60),kulp:typeof tr.kulp==='string'?tr.kulp.slice(0,40):''},
    q:qOk(t.q),hedef:hedef,oynat:null,slayt:0,iptal:null,mesgul:false,basla:[0],toplam:0,surukle:false,
    /* gkux16 (K1): tek görsel isteği (length "1"); fazla sahne gelirse yalnız ilki düzenlenir */
    tek:!VID&&!!det.body&&String(det.body.length)==='1'};
}
/* E5: taslağın İngilizce stok sorgusu (sunucu llm qOk ile aynı süzgeç); ekranda gösterilmez, yalnız aramaya gider */
var Q_RE=/^[A-Za-z0-9 ,'&-]{2,60}$/;
function qOk(v){v=typeof v==='string'?v.replace(/\s+/g,' ').trim():'';return Q_RE.test(v)?v:''}
/* sahne metninden ilk 4 anlamlı kelime (q yoksa seçicinin ön değeri). Yazım aynı kalır: küçük harfe çevirince Instagram → ınstagram,
   İstanbul → i̇stanbul oluyordu (gk2ux10); durak kelime iki dilin küçük harfiyle bakılır (kurgu-degis.js anlamli ile aynı) */
var DURAK={};('ve ile bir bu şu o için da de mi ne çok gibi daha en her ama veya ya hem kadar sonra önce olan olarak nasıl neden artık bile siz sen biz ben size sana bize bizim sizin senin '+
  'the a an and or of to in on for with is are be your you it this that our we how why what from at by as not no more most').split(' ').forEach(function(w){DURAK[w]=1});
function ilk4(t){
  var w=String(t||'').replace(/\*/g,' ').split(/[\s.,;:!?…"“”'’‘()\[\]{}\/|#@+=<>–—-]+/);
  return w.filter(function(x){return x.length>=3&&!DURAK[x.toLocaleLowerCase('tr')]&&!DURAK[x.toLocaleLowerCase('en')]&&!/^\d+$/.test(x)}).slice(0,4).join(' ');
}

/* ================= DÜZENLEYİCİ ================= */
function kur(det){
  M=window.SmcMotor;otoDur();tamBirak();clearTimeout(KAYIT_T);KAYIT_T=null;clearTimeout(AK_T);AK_T=null;AK=null;GERI_NOT=null;
  if(DG&&DG.dlg.open){DG.sessiz=true;degisKapat()}
  if(st&&st.oynat){try{st.oynat.stop()}catch(e){}}
  if(st){vidHepsiBirak();st.sahneler.forEach(yerelBirak)}
  if(st&&st.iptal){try{st.iptal.abort()}catch(e){}}
  sesDur();
  if(R.ro){try{R.ro.disconnect()}catch(e){}}if(R.boyRo){try{R.boyRo.disconnect()}catch(e){}}
  aracGeri();var eski=kok.querySelector('.kr');if(eski)eski.remove();
  var hn=kok.querySelector('.kr-hata');if(hn)hn.remove();
  st=durumKur(det);st.konu=aramaMetni(det.body&&det.body.topic);st.ilkOran=st.t.aspect;R={};baslangiclar();
  var arac=ARAC;

  var kr=el('div','kr');R.kr=kr;if(st.tek)kr.setAttribute('data-tek','');
  var iz=el('div','kr-izgara');kr.appendChild(iz);
  iz.appendChild(sahneKur());
  var pn=el('div','kr-panel');iz.appendChild(pn);R.panel=pn;
  /* gkux11 (AK-A3-3): iki sayfada aynı sıra — asıl düzenleme (Sahneler / Slaytlar) her genişlikte açık başlar, Tasarım kapalı (özet satırı
     şablon · palet), sonra Marka ve Gönderi açıklaması; Yayınla kartı panelin sonunda (studyo-kurgu-yayin.js). Oran Tasarım'da değil,
     önizlemenin altındaki tek seçimde (O11). */
  if(VID){
    /* video: oynatıcının altında tek sütun — Sahneler (açık) → Ses kartı → Tasarım → Marka → Açıklama; dışa aktarma oynatıcıda */
    pn.appendChild(grup('sahne',T('Sahneler','Scenes'),sahnelerKur(),true));
    /* kvux13: ses listesi gelince İndir'in bilgi satırındaki ses durumu da tazelenir */
    var sg=sesKartKur();R.sesGrup=sg;pn.appendChild(sg);seslerAl().then(function(){if(st&&R.sesGrup===sg){sesYaz();aktarBilgiYaz();if(st.ses.acik&&st.ses.geri)sesOto('geri')}});
    pn.appendChild(grup('tasarim',T('Tasarım','Design'),tasarimKur(),false));
    pn.appendChild(grup('marka',T('Marka','Brand'),markaKur(),false));
  }else{
    pn.appendChild(grup('sahne',st.tek?T('İçerik','Content'):T('Slaytlar','Slides'),sahnelerKur(),true));
    pn.appendChild(grup('tasarim',T('Tasarım','Design'),tasarimKur(),false));
    pn.appendChild(grup('marka',T('Marka','Brand'),markaKur(),false));
  }
  /* gkux9: "Diğer indirmeler" kartı kalktı (indirme eylem satırında; kvux13'ten beri Video'da da). gkux11: Görsel kaynakları (Pexels yoksa gizli)
     Gönderi açıklamasının hemen önünde — ipucu "açıklamaya ekle" diyor; panelin başında asıl düzenlemeyi aşağı itmez */
  pn.appendChild(kaynakKur());
  /* 09.12: alt araç çubuğu kaldırıldı — "Açıklamayı kopyala" Gönderi açıklaması grubunda (metnin altında), "Sahne metinlerini kopyala"
     sahnelerKur() içinde "Sahne ekle" yanında; görselde (karusel) davranış aynı: araç açıklama grubuna girer */
  var ac=aciklamaKur(arac);pn.appendChild(grup('aciklama',T('Gönderi açıklaması','Post caption'),ac,false));

  var yer=kok.querySelector('.st-motor-yer');if(yer)yer.hidden=true;
  kok.insertBefore(kr,kok.firstChild);
  /* gkux9: İndir ▾ kit açılırı (kurgu sayfa açıldıktan sonra kurulur; yalnız bu grup bağlanır) */
  if(R.indirG&&window.ck&&typeof window.ck.baslat==='function')window.ck.baslat(R.indirG);

  ozetYaz();oynaticiKur();
  R.ro=new ResizeObserver(function(){if(!st)return;if(st.oynat)st.oynat.resize();else slaytCiz();daireYaz();kucuklerZamanla()});
  R.ro.observe(R.cerceve);boyIzle();
  M.ready().then(function(){hazir()},function(){hazir()});
  setTimeout(hazir,2500);
  kucuklerZamanla();
  oranCipYaz(st.t.aspect);
  if(!det.geri&&!det.medya)kayitZamanla();
}
function hazir(){
  if(!R.cerceve||!R.cerceve.isConnected)return;
  R.cerceve.removeAttribute('aria-busy');R.cerceve.classList.add('hazir');
  if(st.oynat)st.oynat.resize();else slaytCiz();
  daireYaz();kucuklerZamanla();
}

/* ---- önizleme sahnesi ---- */
function sahneKur(){
  var k=el('div','kr-sahne-k');R.sahneK=k;
  var ust=el('div','kr-sahne-ust');
  ust.appendChild(el('h3','kr-baslik',T('Önizleme','Preview')));
  R.meta=el('p','kr-meta');ust.appendChild(R.meta);R.sahneUst=ust;k.appendChild(ust);

  var cer=el('div','kr-cerceve');cer.setAttribute('aria-busy','true');R.cerceve=cer;
  cer.appendChild(el('span','isk kr-isk'));
  var cv=el('canvas','kr-tuval');cv.tabIndex=0;cv.setAttribute('role','img');R.tuval=cv;
  cv.addEventListener('keydown',tusla);cv.setAttribute('aria-keyshortcuts',VID?'F M':'F');
  cv.addEventListener('click',function(){if(VID)oynatDurdur()});
  cer.appendChild(cv);
  if(VID){
    var b=el('button','kr-buyuk');b.type='button';b.appendChild(ikon('oynat','ikon-dolu'));b.setAttribute('aria-label',T('Önizlemeyi oynat','Play preview'));
    b.addEventListener('click',function(){oynatDurdur();R.tuval.focus({preventScroll:true})});R.buyuk=b;cer.appendChild(b);
  }
  if(!VID&&!st.tek)yanKur(cer);
  /* C1·6: çerçeve + kontroller tek sarmalda; tam ekran (ya da iPhone'da diyalog) bu sarmalı büyütür, oynatıcı aynı kalır */
  var sar=el('div','kr-oyn-sar');R.sar=sar;sar.appendChild(cer);k.appendChild(sar);
  oranYaz();

  var kn=el('div','kr-kontrol');kn.setAttribute('role','group');kn.setAttribute('aria-label',VID?T('Oynatma','Playback'):st.tek?T('Önizleme','Preview'):T('Slayt gezinme','Slide navigation'));R.kontrol=kn;
  if(VID){
    var o=dugme('btn-cizgi kr-ikon-d',null,null,T('Oynat','Play'));o.addEventListener('click',oynatDurdur);R.oyn=o;kn.appendChild(o);
    var r=el('input','kr-kaydir');r.type='range';r.min='0';r.step='0.05';r.value='0';r.max=String(st.toplam||1);r.setAttribute('aria-label',T('Önizleme konumu','Preview position'));
    /* E4: sürüklerken duraklat (ses kaynakları susar), bırakınca oynuyorsa devam */
    r.addEventListener('pointerdown',function(){st.surukle=true;st.surCal=!!(st.oynat&&st.oynat.playing);if(st.surCal){st.oynat.pause();oynatYaz()}});
    var birak=function(){st.surukle=false;if(st.surCal&&st.oynat){st.surCal=false;sesDur2();st.oynat.resume();oynatYaz()}};
    r.addEventListener('pointerup',birak);
    r.addEventListener('pointercancel',birak);
    r.addEventListener('input',function(){if(st.oynat){st.oynat.seek(+r.value);zamanda(+r.value,st.toplam,true)}});
    r.addEventListener('change',onizKart);
    r.addEventListener('keydown',function(e){if(e.key===' '){e.preventDefault();oynatDurdur()}});
    R.kaydir=r;kn.appendChild(r);
    R.saat=el('span','kr-saat','0:00 / 0:00');R.saat.setAttribute('aria-hidden','true');kn.appendChild(R.saat);
    var sb=dugme('btn-cizgi kr-ikon-d kr-sessiz',null,null,T('Sessiz (M)','Mute (M)'));sb.setAttribute('aria-pressed','false');sb.setAttribute('aria-keyshortcuts','M');
    sb.addEventListener('click',sessizDegis);R.sesB=sb;kn.appendChild(sb);
  }else{
    var g=dugme('btn-cizgi kr-ikon-d','geri',null,T('Önceki slayt','Previous slide'));g.addEventListener('click',function(){if(!pasifMi(g))gez(st.slayt-1)});R.onceki=g;kn.appendChild(g);
    R.sira=el('span','kr-saat');R.sira.id='kr-'+MOD+'-sira';kn.appendChild(R.sira);
    var n=dugme('btn-cizgi kr-ikon-d','ileri',null,T('Sonraki slayt','Next slide'));n.addEventListener('click',function(){if(!pasifMi(n))gez(st.slayt+1)});R.sonraki=n;kn.appendChild(n);
    /* gkux16: tek görselde gezinecek slayt yok: ‹ › ve sayaç gizli; Tam ekran "Önizleme" satırında (gk2ux2, buyutYer) */
    if(st.tek){g.hidden=true;R.sira.hidden=true;n.hidden=true}
  }
  var bt=dugme('btn-cizgi kr-ikon-d kr-buyut-d','buyut',null,T('Tam ekran','Full screen'));bt.setAttribute('aria-keyshortcuts','F');
  bt.addEventListener('click',tamDegis);R.buyutB=bt;kn.appendChild(bt);buyutYer(false);
  sar.appendChild(kn);
  k.appendChild(eylemKur());
  /* gkux9 + kvux13: indirme bilgisi, ilerleme, not, uyarı ve hata eylem satırının hemen altında (kart yok; iki sayfada aynı) */
  k.appendChild(aktarKur());
  /* gkux11: oran notu oran satırının altında (Tasarım'daki oran kartları kalktı); Görsel'de durum bloğundan sonra, İndir bilgisi düğmesine yakın kalır */
  k.appendChild(kirpNotKur());

  var sr=el('ol','kr-serit');sr.setAttribute('aria-label',VID?T('Sahnelere git','Go to scene'):T('Slaytlara git','Go to slide'));R.serit=sr;sr.hidden=!!st.tek;
  /* Görsel'de şerit kontrolün hemen altında, eylemlerin önünde (her genişlikte): odak sırası = görünen sıra. Video'nunkini tasarim-sahne.js taşır */
  k.insertBefore(sr,VID?null:k.querySelector('.kr-eylem'));seritKur();
  return k;
}
/* tas5 (Görsel, <1024): slaytlar parmakla kayar, öncekinin ve sonrakinin kenarı görünür. İkinci bir durum yok: seçili slayt yine st.slayt, onu
   yalnız slaytGit değiştirir. Yandaki iki tuval süs (aria-hidden); ≥1024'te, tam ekranda ve tek görselde ne görünür ne çizilir. */
var GENIS=!VID&&window.matchMedia?window.matchMedia('(min-width: 1024px)'):null;
function yanVar(){return !!(R&&R.yan&&GENIS&&!GENIS.matches&&!tamMi())}
function cek(x){R.cerceve.style.setProperty('--kr-cek',x+'px')}
/* çerçeve `x` px uzaktan yerine kayar; az harekette doğrudan yerinde */
function kay(x){
  var c=R.cerceve;c.classList.remove('kr-gecis');
  if(AZ||!x){cek(0);return}
  cek(x);void c.offsetWidth;c.classList.add('kr-gecis');cek(0);
}
function yanKur(c){
  var s=null,surdu=false;
  R.yan=[-1,1].map(function(y){
    var cv=el('canvas','kr-yan');cv.setAttribute('aria-hidden','true');cv.setAttribute('data-yon',y);cv.hidden=true;
    cv.addEventListener('click',function(){if(!surdu)gez(st.slayt+y)});c.appendChild(cv);return cv});
  c.addEventListener('pointerdown',function(e){surdu=false;s=!e.button&&e.isPrimary!==false&&yanVar()?{id:e.pointerId,x:e.clientX,t:e.timeStamp,dx:0}:null});
  c.addEventListener('pointermove',function(e){
    if(!s||e.pointerId!==s.id)return;
    var x=e.clientX-s.x;if(!surdu){if(Math.abs(x)<8)return;surdu=true;c.classList.remove('kr-gecis');try{c.setPointerCapture(s.id)}catch(h){}}
    if(x>0?st.slayt<=0:st.slayt>=st.sahneler.length-1)x*=.3;
    s.dx=x;cek(x);
  });
  var birak=function(e){
    if(!s||e.pointerId!==s.id)return;
    var x=s.dx,hiz=Math.abs(x)/Math.max(1,e.timeStamp-s.t);s=null;if(!surdu)return;
    if(e.type==='pointerup'&&(Math.abs(x)>c.offsetWidth*.22||(hiz>.35&&Math.abs(x)>24)))gez(st.slayt+(x<0?1:-1),x);else kay(x);
  };
  c.addEventListener('pointerup',birak);c.addEventListener('pointercancel',birak);
}
function yanCiz(){
  if(!R||!R.yan)return;
  var on=yanVar(),p=on?proje():null;R.yanI=st.slayt+st.t.aspect;
  R.yan.forEach(function(cv){
    var i=st.slayt+Number(cv.getAttribute('data-yon'));cv.hidden=!on||!st.sahneler[i];if(cv.hidden)return;
    boyut(cv,st.t.aspect);try{M.drawSlide(cv.getContext('2d'),p,i)}catch(e){}
  });
}
function esikDegis(){if(!st||!R||!R.yan)return;kay(0);yanCiz();R.seritI=-1;seritGoster()}
if(GENIS){if(GENIS.addEventListener)GENIS.addEventListener('change',esikDegis);else if(GENIS.addListener)GENIS.addListener(esikDegis)}
/* gk2ux6: canlı küçük resim yalnız <1024'te (genişte önizleme zaten yanda); eşikte takılır ya da kalkar */
if(GENIS){if(GENIS.addEventListener)GENIS.addEventListener('change',canliEsik);else if(GENIS.addListener)GENIS.addListener(canliEsik)}
/* gk2ux2: sol sütunun boyu --kr-boy'a yazılır; indirme notu, hata ya da kırpma notu sütunu uzatınca (çerez bandı açıkken de) yapışma noktası
   yukarı kayar, sütunun altı ekranda kalır (studyo-gorsel.css) */
function boyIzle(){
  if(!GENIS||!R.sahneK||!window.ResizeObserver)return;
  var k=R.sahneK;R.boyRo=new ResizeObserver(function(){k.style.setProperty('--kr-boy',k.offsetHeight+'px')});R.boyRo.observe(k);
}
/* gk2ux2: tek görselde Tam ekran, "Önizleme" satırının sağında durur (tek başına satır kaplamaz); tam ekrandayken büyüyen sarmalın kontrol satırına
   geçer ki çıkış düğmesi görünsün. Taşınınca odak düğmede kalır. */
function buyutYer(tam){
  var b=R.buyutB;if(VID||!st.tek||!b)return;
  var odak=d.activeElement===b;
  (tam?R.kontrol:R.sahneUst).appendChild(b);R.kontrol.hidden=!tam;
  if(odak)b.focus({preventScroll:true});
}
/* oynatıcının hemen altındaki ana eylemler. gkux9 (O4): birincil İndir satırın başında (bölünmüş İndir ▾, studyo-kurgu-ek.js indirKur; kvux13'ten
   beri Video'da da: ana tık video, ▾ menüsünde "Bu kare (PNG)"), ardından çizgili "Yayınla / Paylaş" ve "Medyayı değiştir", sonra Oran.
   kvux2 AK-D2: "Yayınla / Paylaş" Video'da da (önceden yalnız Görsel): sonuçtan son adıma tek tık. */
var ORAN_AD={'9:16':['Dikey','Vertical'],'1:1':['Kare','Square'],'4:5':['Portre','Portrait'],'16:9':['Yatay','Landscape']};
function eylemKur(){
  var ey=el('div','kr-eylem');ey.setAttribute('role','group');ey.setAttribute('aria-label',VID?T('Video eylemleri','Video actions'):st.tek?T('Görsel eylemleri','Image actions'):T('Karusel eylemleri','Carousel actions'));R.eylem=ey;
  ey.appendChild(indirKur());
  var yb=dugme('btn-cizgi kr-yayin-git','yukle',T('Yayınla / Paylaş','Publish / Share'));yb.addEventListener('click',yayinaGit);R.yayinB=yb;ey.appendChild(yb);
  var db=dugme('btn-cizgi kr-degis-ac','resim',T('Medyayı değiştir','Swap media'));db.setAttribute('aria-haspopup','dialog');db.setAttribute('aria-controls','kr-degis');
  db.addEventListener('click',function(){degisAc(VID?(st.oynat?sahneNo(st.oynat.time):0):st.slayt,db)});R.degisB=db;ey.appendChild(db);
  var ok=el('div','kr-oran-k'),id='kr-'+MOD+'-oran-sec';
  var ol=el('label','kr-oran-l',T('Oran','Ratio'));ol.htmlFor=id;ok.appendChild(ol);
  var se=el('select','st-girdi kr-oran-sec');se.id=id;
  ORANLAR.forEach(function(a){var o=el('option',null,a+' · '+T(ORAN_AD[a][0],ORAN_AD[a][1]));o.value=a;se.appendChild(o)});
  /* kvux6: video kaydı sürerken pasif (studyo-kurgu-ek.js kayitKilit): açılmaz, klavyeyle değişmez (Tab geçer); yine de değişirse (iOS seçicisi
     mousedown'a bakmaz) geri döner ve neden bir kez duyurulur */
  se.addEventListener('mousedown',function(e){if(pasifMi(se))e.preventDefault()});
  se.addEventListener('keydown',function(e){if(pasifMi(se)&&e.key!=='Tab')e.preventDefault()});
  se.value=st.t.aspect;se.addEventListener('change',function(){if(pasifMi(se)){se.value=st.t.aspect;var kn=d.getElementById('kr-'+MOD+'-kayit-neden');if(kn&&!kn.hidden)S.durum(kn.textContent);return}if(se.value!==st.t.aspect){oranSec(se.value);S.durum(oranDuyuru(se.value))}});
  R.oranSel=se;ok.appendChild(se);ey.appendChild(ok);
  return ey;
}
/* tek duyuru: "Oran: 1:1"; kırpma notu görünürse kısa eki de söylenir (not canlı bölge değil) */
function oranDuyuru(a){
  var m=T('Oran: ','Aspect ratio: ')+a;
  if(R.kirpNot&&!R.kirpNot.hidden)m+=VID?T('. Fotoğraf ve videolar kırpılır.','. Photos and videos are cropped.'):R.kirpTek?T('. Fotoğraf kırpılır.','. The photo is cropped.'):T('. Fotoğraflar kırpılır.','. Photos are cropped.');
  return m;
}
/* gk2ux5: "Fotoğrafları gözden geçir": görseli olan ilk slaytın "Görseli değiştir" penceresi; kapanınca odak düğmeye döner (degisAc) */
function kirpGozden(b){for(var i=0;i<st.sahneler.length;i++)if(st.sahneler[i].gorsel||st.sahneler[i].bekleyen)return degisAc(i,b)}
/* oran değişince ve kırpılan medya varsa görünür; görünürken oran seçimini aria-describedby ile açıklar (kirpNot) */
/* tekil/çoğul: kırpılan fotoğraf sayısına göre (karuselde de tek fotoğraf olabilir); kirpNot tazeler */
function kirpSoz(t){return t?[T('Oran değişti, fotoğraf kırpıldı.','Aspect ratio changed; the photo was cropped.'),T('Fotoğrafı gözden geçir','Review photo')]
  :[T('Oran değişti, fotoğraflar kırpıldı.','Aspect ratio changed; photos were cropped.'),T('Fotoğrafları gözden geçir','Review photos')]}
function kirpNotKur(){
  /* gk2ux5: Görsel'de not kit bilgi kutusu + tek eylem; açıklama kimliği yalnız metinde (düğmenin adı oranın açıklamasına karışmasın) */
  if(!VID){
    var k=el('div','ck-uyari kr-kirp-not'),g=el('div','ck-uyari__govde'),e=el('div','ck-uyari__eylem');k.appendChild(ikon('bilgi','ck-ikon'));
    var m=el('p','ck-uyari__metin',kirpSoz(false)[0]);
    var b=dugme('btn-cizgi btn-kucuk kr-kirp-gozden',null,kirpSoz(false)[1]);
    b.addEventListener('click',function(){kirpGozden(b)});m.id='kr-'+MOD+'-kirp-not';R.kirpMetin=m;R.kirpAd=b.querySelector('span')||b;k.hidden=true;
    e.appendChild(b);g.appendChild(m);g.appendChild(e);k.appendChild(g);R.kirpNot=k;return k;
  }
  R.kirpNot=el('p','ipucu kr-kirp-not',T('Oran değişti; fotoğraf ve videolar yeni orana göre kırpılır. Gerekirse “Medyayı değiştir”den düzelt.','Aspect ratio changed; photos and videos are cropped to fit. Fix any with “Swap media” if needed.'));
  R.kirpNot.id='kr-'+MOD+'-kirp-not';R.kirpNot.hidden=true;return R.kirpNot;
}
/* gkux9: "Yayınla / Paylaş" kartı açmaz, ona götürür: kart görünür alana kayar (kartın scroll-margin'i; azaltılmış harekette anında), odak kart
   başlığına (tabIndex=-1) geçer. Kart henüz kurulmadıysa (yayın modülü gelmedi) tek satır durum. */
function yayinaGit(){
  var k=R.kr&&R.kr.querySelector('.kr-yayin'),h=k&&k.querySelector('.kr-yy-baslik');
  if(!k||k.hidden||!h){S.durum(T('Yayınla kartı henüz hazır değil; birazdan yeniden dene.','The Publish card isn’t ready yet; try again in a moment.'));return}
  try{h.focus({preventScroll:true})}catch(e){h.focus()}
  if(k.scrollIntoView)k.scrollIntoView({block:'start',behavior:AZ?'auto':'smooth'});
}
function oranYaz(){
  var a=M.aspects[st.t.aspect];R.cerceve.style.setProperty('--kr-oran',String(a[0]/a[1]));R.cerceve.setAttribute('data-aspect',st.t.aspect);
  if(R.serit)R.serit.style.setProperty('--kr-oran',String(a[0]/a[1]));
  /* gk2ux2: kontrol satırı slaytla aynı genişlikte (studyo-gorsel.css) */
  if(!VID)R.sar.style.setProperty('--kr-oran',String(a[0]/a[1]));
}
function tuvalEtiket(){
  var i=VID?(st.oynat?sahneNo(st.oynat.time):0):st.slayt,s=st.sahneler[i]||{};
  var m=String(s.text||'').replace(/\*/g,'');
  if(st.tek){R.tuval.setAttribute('aria-label',T('Görsel önizlemesi','Image preview')+(m?': '+m:''));return}
  R.tuval.setAttribute('aria-label',(VID?T('Video önizlemesi','Video preview'):T('Karusel önizlemesi','Carousel preview'))+', '+tekil(i)+(m?': '+m:'')+(VID?T('. Boşluk tuşu oynatır ya da duraklatır, oklar 1 saniye kaydırır.','. Space plays or pauses, arrow keys move 1 second.'):T('. Oklarla slayt değiştir.','. Use arrow keys to change slides.')));
}
function tusla(e){
  if((e.key==='f'||e.key==='F')&&!e.metaKey&&!e.ctrlKey&&!e.altKey){e.preventDefault();tamDegis();return}
  if(VID&&(e.key==='m'||e.key==='M')&&!e.metaKey&&!e.ctrlKey&&!e.altKey){e.preventDefault();sessizDegis();return}
  if(e.key===' '||e.key==='Spacebar'){if(VID){e.preventDefault();oynatDurdur()}return}
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault();var y=e.key==='ArrowRight'?1:-1;
    if(VID&&st.oynat){st.oynat.seek(st.oynat.time+y);zamanda(st.oynat.time,st.toplam,true);onizKart()}else if(!VID)gez(st.slayt+y);
  }
}

/* ---- C1·6 büyüt / tam ekran ----
   Fullscreen API (webkit önekli dahil) sarmalı tam ekran yapar; API yoksa (iPhone Safari) ya da reddedilirse sarmal
   bir <dialog> içine taşınır (yerinde yorum düğümü bırakılır, kapanınca geri konur). Tek oynatıcı: kaydırıcı ve tuşlar aynen çalışır. */
function tamEl(){return d.fullscreenElement||d.webkitFullscreenElement||null}
function tamMi(){return !!R.sar&&(tamEl()===R.sar||!!(R.dlg&&R.dlg.open))}
function tamDegis(){if(tamMi())tamKapat();else tamAc()}
function tamAc(){
  var s=R.sar;if(!s||!s.isConnected)return;
  var f=s.requestFullscreen||s.webkitRequestFullscreen;
  if(f){try{var p=f.call(s);if(p&&typeof p.then==='function')p.then(null,function(){if(R.sar===s&&!tamMi())dlgAc()});return}catch(e){}}
  dlgAc();
}
function tamKapat(){
  if(R.dlg&&R.dlg.open){try{R.dlg.close()}catch(e){}return}
  if(!tamEl())return;var x=d.exitFullscreen||d.webkitExitFullscreen;
  if(x){try{var p=x.call(d);if(p&&typeof p.then==='function')p.then(null,function(){})}catch(e){}}
}
function tamBirak(){if(R.sar&&tamMi())tamKapat()}
function dlgAc(){
  var s=R.sar;if(!s||!s.isConnected||!s.parentNode)return;
  var g=d.createElement('dialog');
  if(typeof g.showModal!=='function'){S.durum(T('Tarayıcın tam ekranı desteklemiyor.','Your browser doesn’t support full screen.'));return}
  g.className='kr-buyut-dlg';g.setAttribute('aria-label',VID?T('Video önizlemesi · tam ekran','Video preview · full screen'):st.tek?T('Görsel önizlemesi · tam ekran','Image preview · full screen'):T('Karusel önizlemesi · tam ekran','Carousel preview · full screen'));
  var yer=d.createComment('kr-oyn'),b=R.buyutB;s.parentNode.insertBefore(yer,s);g.appendChild(s);d.body.appendChild(g);R.dlg=g;
  g.addEventListener('close',function(){
    if(yer.parentNode){yer.parentNode.insertBefore(s,yer);yer.parentNode.removeChild(yer)}
    if(g.parentNode)g.parentNode.removeChild(g);
    if(R.dlg===g){R.dlg=null;tamYaz(false);if(b&&b.isConnected)b.focus({preventScroll:true})}
  });
  try{g.showModal()}catch(e){g.close();return}
  tamYaz(true);if(R.tuval)R.tuval.focus({preventScroll:true});
}
function tamYaz(on){
  if(!R.sar)return;R.sar.classList.toggle('kr-tam',on);
  buyutYer(on);kay(0);yanCiz();
  var b=R.buyutB;if(b){b.textContent='';b.appendChild(ikon(on?'kucult':'buyut'));var e=on?T('Tam ekrandan çık','Exit full screen'):T('Tam ekran','Full screen');b.setAttribute('aria-label',e);ipucuVer(b,e)}
  var bu=st;requestAnimationFrame(function(){if(!st||st!==bu)return;if(st.oynat)st.oynat.resize();else slaytCiz()});
}
function tamOlay(){if(R.sar&&!(R.dlg&&R.dlg.open)){var once=R.sar.classList.contains('kr-tam'),on=tamEl()===R.sar;tamYaz(on);
  /* Faz 6: Esc ile tam ekrandan çıkınca odak Tam ekran düğmesine döner */
  if(once&&!on){var b=R.buyutB;if(b&&b.isConnected&&(!R.sar.contains(d.activeElement)||d.activeElement===d.body||d.activeElement===R.tuval))b.focus({preventScroll:true})}}}
d.addEventListener('fullscreenchange',tamOlay);
/* E4: sekme gizlenince önizleme durur (ses arka planda çalmasın) */
d.addEventListener('visibilitychange',function(){if(d.hidden&&st&&st.oynat&&st.oynat.playing){st.oynat.pause();oynatYaz()}});d.addEventListener('webkitfullscreenchange',tamOlay);

/* video oynatıcı */
var sonSn=-1,sonTop=-1,sonI=-1;
function oynaticiKur(){
  sonSn=sonTop=sonI=-1;
  if(!VID){slaytCiz();return}
  /* E4: iOS sessiz anahtarı açıkken de önizleme sesi çalsın */
  if(navigator.audioSession){try{navigator.audioSession.type='playback'}catch(e){}}
  /* ses varken döngü yok: sonda durur, büyük düğme "Tekrar oynat" (motor loop/onEnd'i her karede okur) */
  st.oynOpts={autoplay:!AZ,loop:!sesVarMi(),muted:sessizMi(),onTime:function(t,top){zamanda(t,top)},onEnd:function(){if(R.buyuk)R.buyuk.setAttribute('data-yazi',T('Tekrar oynat','Play again'));oynatYaz()}};
  st.oynat=M.play(R.tuval,proje(),st.oynOpts);
  if(AZ){st.oynat.seek(oturan(0))}
  oynatYaz();sessizYaz();
}
function sesVarMi(){return !!(VID&&st&&st.ses&&st.ses.acik&&st.sahneler.some(function(s){return !!sesTampon(s)}))}
var SESSIZ_K='smc-onz-sessiz';
function sessizMi(){try{return localStorage.getItem(SESSIZ_K)==='1'}catch(e){return false}}
function sessizDegis(){
  if(!st||!st.oynat)return;
  var x=!st.oynat.muted;st.oynat.mute(x);if(st.oynOpts)st.oynOpts.muted=x;
  try{if(x)localStorage.setItem(SESSIZ_K,'1');else localStorage.removeItem(SESSIZ_K)}catch(e){}
  if(!x)sesCtx();
  sessizYaz();S.durum(x?T('Önizleme sessiz.','Preview muted.'):T('Önizleme sesli.','Preview sound on.'));
}
function sessizYaz(){
  var b=R.sesB;if(!b)return;var x=!!(st&&st.oynat&&st.oynat.muted);
  b.textContent='';b.appendChild(ikon(x?'sesKapali':'ses'));b.setAttribute('aria-pressed',x?'true':'false');
  ipucuVer(b,x?T('Sesi aç (M)','Unmute (M)'):T('Sessiz (M)','Mute (M)'));
}
function zamanda(t,top,zorla){
  if(!R.kaydir)return;
  if(top!==sonTop){sonTop=top;R.kaydir.max=String(top)}
  if(!st.surukle||zorla)R.kaydir.value=String(t);
  R.kaydir.style.setProperty('--kr-dolu',(top?Math.min(100,t/top*100):0).toFixed(2)+'%');
  var s=Math.floor(t);
  if(s!==sonSn||zorla){sonSn=s;R.saat.textContent=sure(t)+' / '+sure(top);R.kaydir.setAttribute('aria-valuetext',sureSoz(t)+' / '+sureSoz(top))}
  var i=sahneNo(t);if(i!==sonI){sonI=i;aktifKare(i);kartIsaret();tuvalEtiket();if(st.oynat&&!st.oynat.playing)daireYaz()}
}
/* dalga3f: ok tuşu ya da kaydırıcıyla gidilen sahnenin kartı açılır; oynarken kartlar kendiliğinden açılıp kapanmaz */
function onizKart(){if(st&&st.oynat&&!st.oynat.playing)kartAc(sahneNo(st.oynat.time))}
function oynatDurdur(){
  if(!st||!st.oynat||st.mesgul)return;
  if(st.oynat.playing)st.oynat.pause();
  else{
    /* E4: ses bağlamı jest içinde uyanır; hâlâ askıdaysa ipucu */
    sesDur2();var c=sesVarMi()&&!st.oynat.muted?sesCtx():null;
    if(R.buyuk)R.buyuk.removeAttribute('data-yazi');
    st.oynat.resume();
    if(c)setTimeout(function(){if(c.state!=='running'&&st&&st.oynat&&st.oynat.playing){var m=T('Sesi açmak için dokun','Tap to turn on sound');S.toast(m);if(R.sesB)ipucuVer(R.sesB,m)}},350);
  }
  oynatYaz();
}
function oynatYaz(){
  if(!R.oyn)return;var p=!!(st.oynat&&st.oynat.playing);
  R.oyn.textContent='';R.oyn.appendChild(ikon(p?'dur':'oynat',p?'':'ikon-dolu'));
  var e=p?T('Duraklat','Pause'):T('Oynat','Play');R.oyn.setAttribute('aria-label',e);ipucuVer(R.oyn,e);
  if(R.buyuk)R.buyuk.hidden=p||st.mesgul;
  R.cerceve.classList.toggle('oynuyor',p);daireYaz();
}
function sahneyeGit(i){
  if(!st.oynat)return;sesDur2();kartAc(i);
  if(st.oynat.playing)st.oynat.seek(st.basla[i]||0);else st.oynat.seek(oturan(i));
  zamanda(st.oynat.time,st.toplam,true);
}

/* görsel: slayt slayt */
function slaytCiz(){
  if(VID||!R.tuval)return;
  st.slayt=Math.max(0,Math.min(st.sahneler.length-1,st.slayt));
  boyut(R.tuval,st.t.aspect);
  try{M.drawSlide(R.tuval.getContext('2d'),proje(),st.slayt)}catch(e){}
  var n=st.sahneler.length;
  R.sira.textContent=(st.slayt+1)+' / '+n;
  pasif(R.onceki,st.slayt<=0);pasif(R.sonraki,st.slayt>=n-1);
  /* Faz 5 C-2: uçtaki ok kapalıyken nedeni görünür sayaç söyler */
  dby(R.onceki,R.sira.id,st.slayt<=0);dby(R.sonraki,R.sira.id,st.slayt>=n-1);
  aktifKare(st.slayt);kartIsaret();seritGoster();tuvalEtiket();if(R.yan&&R.yanI!==st.slayt+st.t.aspect)yanCiz();
}
/* dalga2c: ekrandaki slaytın kartı listede de işaretli (nötr çizgi, KC); tek görselde seçilecek kart yok. dalga3f: Video'da yalnız uzun listede (kartı elle kapatan da sırasını görür) */
function kartIsaret(){
  if(!R.liste)return;var i=!VID?st.slayt:!katli()?-1:st.oynat?sahneNo(st.oynat.time):0;
  R.liste.querySelectorAll('.kr-sahne-o').forEach(function(x,k){if(!st.tek&&k===i)x.setAttribute('aria-current','true');else x.removeAttribute('aria-current')});
}
/* tas10: slaydı kullanıcı değiştirince (‹ ›, kaydırma, ok tuşu, küçük slayt) ekran okuyucuya bir kez söylenir; ekleme, kart odağı ve uçta kalan tuş susar */
function gez(i,dx){var o=st.slayt;slaytGit(i,dx);if(st.slayt!==o)S.durum(T('Slayt ','Slide ')+(st.slayt+1)+' / '+st.sahneler.length)}
function slaytGit(i,dx){var o=st.slayt;st.slayt=Math.max(0,Math.min(st.sahneler.length-1,i));slaytCiz();o=st.slayt-o;if(yanVar()&&(o||dx))kay((dx||0)+(Math.abs(o)===1?o*(R.cerceve.offsetWidth+8):0));tasarimCiz();kartAc(st.slayt);if(KE.ogeYaz)KE.ogeYaz()}

/* film şeridi */
function seritKur(){koruCiz(R.serit,seritCiz)}
function seritCiz(){
  R.serit.textContent='';R.kareler=[];
  st.sahneler.forEach(function(s,i){
    var li=el('li'),b=el('button','kr-kare');b.type='button';
    var cv=el('canvas');cv.setAttribute('aria-hidden','true');b.appendChild(cv);
    var no=el('span','kr-kare-no',String(i+1));no.setAttribute('aria-hidden','true');b.appendChild(no);
    if(VID){var su=el('span','kr-kare-sn',sn(s.secs));su.setAttribute('aria-hidden','true');b.appendChild(su)}
    b.setAttribute('aria-label',tekil(i)+(s.text?': '+s.text.replace(/\*/g,'').slice(0,60):''));
    b.addEventListener('click',function(){if(VID)sahneyeGit(i);else gez(i)});
    li.appendChild(b);R.serit.appendChild(li);R.kareler.push(b);
  });
  sonI=-1;R.seritI=-1;aktifKare(VID&&st.oynat?sahneNo(st.oynat.time):st.slayt);
}
function aktifKare(i){
  (R.kareler||[]).forEach(function(b,k){if(k===i)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
}
/* gk2ux2: 400 px'lik sütunda uzun şerit taşar; oklarla gidilen kare görünür kalsın (yalnız şerit kayar, sayfa kaymaz).
   Yalnız slayt değişince ya da şerit yeniden çizilince: elle kaydırılan şerit yazarken geri atlamaz */
function seritGoster(){
  var sr=R.serit,b=(R.kareler||[])[st.slayt];if(!GENIS||!sr||!b||R.seritI===st.slayt)return;
  var s=sr.getBoundingClientRect(),k=b.getBoundingClientRect();if(!s.width)return;
  R.seritI=st.slayt;
  if(!GENIS.matches)sr.scrollLeft+=(k.left+k.right-s.left-s.right)/2; /* tas5: telefonda seçili kare ortada */
  else if(k.left<s.left)sr.scrollLeft-=s.left-k.left;else if(k.right>s.right)sr.scrollLeft+=k.right-s.right;
}
var kucukT=0;
function kucuklerZamanla(){clearTimeout(kucukT);kucukT=setTimeout(kucukler,200)}
function kucukler(){
  if(!st||!R.serit||!R.serit.isConnected)return;
  canliCiz();yanCiz();
  /* gk2ux3: şerit gizliyken de Görsel'in kartı güncel kalır (kareler çizilir, şablon önizlemeleri çizilmez) */
  var gor=!!R.serit.offsetParent;if(!gor&&!ctx.gidenCiz)return;
  var p=proje(),kesik=[];
  (R.kareler||[]).forEach(function(b,i){var cv=b.querySelector('canvas');var a=M.aspects[st.t.aspect];boyut(cv,st.t.aspect,Math.min(150,(b.offsetHeight||84)*a[0]/a[1]));try{if(VID)M.drawSlide(cv.getContext('2d'),p,i);else kesik[i]=kesikCiz(cv.getContext('2d'),p,i)}catch(e){}});
  if(!VID)kesikYaz(kesik);
  if(gor)(R.sablonCv||[]).forEach(function(x){var pp=proje({template:x.id,aspect:'1:1'});boyut(x.cv,'1:1',72);try{M.drawSlide(x.cv.getContext('2d'),pp,0)}catch(e){}});
  /* gk2ux3: Görsel'in Yayınla kartı küçük resimleri bu karelerden kopyalar (studyo-kurgu-yayin.js; yalnız Görsel yazar) */
  if(ctx.gidenCiz)ctx.gidenCiz();
}


/* ---- F2 seslendirme üretimi (sesOlustur, TTS isteği, WSOLA) Faz 11'de tembel kurgu-ses-ui.js'e taşındı; çağrı aşağıdaki tembel() saplamasıyla ---- */


/* ---- panel grupları ---- */
function grup(ad,baslik,ic,acik){
  var g=el('details','st-acilir kr-grup');g.setAttribute('data-grup',ad);if(acik)g.open=true;
  var s=el('summary');s.appendChild(ikon(ad));s.appendChild(el('span',null,baslik));
  var oz=el('span','st-ozet');R['oz_'+ad]=oz;s.appendChild(oz);g.appendChild(s);
  ic.classList.add('st-acilir-ic');g.appendChild(ic);
  if(!VID&&ad==='tasarim')g.addEventListener('toggle',tasarimCiz);
  return g;
}
function ozetYaz(){
  if(!R.oz_tasarim)return;
  /* gkux11: Tasarım özeti yalnız grubun içindekini söyler (şablon · palet); oran meta satırında ve seçimde */
  R.oz_tasarim.textContent=adi(tplO(st.t.template))+' · '+adi(bul(M.palettes,paletId()));
  var mk=[];if(st.t.ad)mk.push(st.t.ad);if(marka.logo)mk.push(T('logo','logo'));if(marka.arka)mk.push(T('fotoğraf','photo'));
  R.oz_marka.textContent=mk.length?mk.join(' · '):T('Eklenmedi','Not added');
  baslangiclar();
  R.oz_sahne.textContent=st.tek?'':birim(st.sahneler.length)+(VID?' · '+sn(st.toplam):'');
  if(R.oz_ses)sesYaz();
  R.oz_aciklama.textContent=st.aciklama?(EN?st.aciklama.length+' chars':st.aciklama.length+' karakter'):T('boş','empty');
  var a=M.aspects[st.t.aspect],oe=' · '+st.t.aspect+' · '+a[0]+'×'+a[1];
  /* kvux13 (AK-D1 eki): Video'da oran ve çözünürlük ayrı parçada; ≤600'de gizli (studyo-video.css), satır yalnız "5 sahne · 15 sn" */
  if(VID){R.meta.textContent=birim(st.sahneler.length)+' · '+sn(st.toplam);R.meta.appendChild(el('span','kr-meta-ek',oe))}else R.meta.textContent=birim(st.sahneler.length)+oe;
  if(!VID)indirYaz(st.sahneler.length);
  kaynakYaz();
  aktarBilgiYaz();
}
/* İndir'in bilgi satırı (aria-describedby). kvux13: Video'da tekrar yok (oran ve çözünürlük meta satırında): "Kayıt videonun süresi kadar sürer
   (15 sn) · sesli/sessiz"; ses durumu Ses kartının durumundan (sesBilgi). Tarayıcı video kaydedemiyorsa satır gizli (yerine neden notu, aktarKur) */
/* dalga3c: Görsel'de satır yok: ölçü önizlemenin üstünde (R.meta), biçim düğmenin rozetinde. Öğe DOM'da kalır (ctx.aktar kapsayıcıyı ondan bulur) */
function aktarBilgiYaz(){
  if(!R.aktarBilgi||!st)return;
  if(!VID){R.aktarBilgi.textContent='';R.aktarBilgi.hidden=true;if(R.indirB)dby(R.indirB,R.aktarBilgi.id,false);return}
  if(!M.videoFormat()){R.aktarBilgi.textContent='';R.aktarBilgi.hidden=true;return}
  var s=sn(st.toplam),m=T('Kayıt videonun süresi kadar sürer ('+s+') · ','Recording takes as long as the video ('+s+') · ')+sesBilgi();
  if(R.aktarBilgi.textContent!==m)R.aktarBilgi.textContent=m;
}
/* Ses kartının durumu tek sözcükle: seslendirme kapalı (ya da hiç sahnenin sesi yok) → sessiz; seslendirme sürüyor → ses hazırlanıyor;
   sesi hazır olmayan sahne varsa "n sahne sessiz"; hepsi hazırsa sesli. Kaynak KS'nin durumu (SES, sesEksik, sesTampon; Ses kartı özetiyle aynı) */
function sesBilgi(){
  var SES=KS.SES;
  if(!(st.ses&&st.ses.acik&&SES&&SES.durum==='acik'&&R.sesAc&&R.sesAc.checked))return T('sessiz','silent');
  if(SES.iptal)return T('ses hazırlanıyor','voiceover in progress');
  if(!st.sahneler.some(function(s){return !!sesTampon(s)}))return T('sessiz','silent');
  var e=KS.sesEksik().length;
  return e?T(e+' sahne sessiz',e+(e===1?' scene':' scenes')+' silent'):T('sesli','with sound');
}
function guncelle(o){
  o=o||{};baslangiclar();senkron();
  if(o.yapi)seritKur()
  if(st.oynat){if(st.oynOpts)st.oynOpts.loop=!sesVarMi();st.oynat.setProject(proje());zamanda(st.oynat.time,st.toplam,true)}else slaytCiz();
  daireYaz();canliCiz();ozetYaz();kucuklerZamanla();kirpNot();geriNotTazele();medyaRenkTazele();
  if(DG&&DG.dlg.open)degisZamanla();
  if(o.tercih)tercihYaz();
  satirlarYaz();kayitZamanla();brifTazele();
}

/* Tasarım */
function secim(ad,deger,secili,icerik,etiket){
  var k=el('div','kr-sec');var id='kr-'+MOD+'-'+ad+'-'+String(deger).replace(/[^a-z0-9]/gi,'');
  var i=el('input');i.type='radio';i.name='kr-'+MOD+'-'+ad;i.value=deger;i.id=id;i.checked=!!secili;
  var l=el('label');l.htmlFor=id;icerik.forEach(function(x){l.appendChild(x)});
  if(etiket)i.setAttribute('aria-label',etiket);
  k.appendChild(i);k.appendChild(l);return {k:k,i:i,l:l};
}
function alanGrubu(baslik,cls){var f=el('fieldset','kr-alan '+(cls||''));f.appendChild(el('legend','st-etiket',baslik));return f}
function tasarimKur(){
  var ic=el('div');R.sablonCv=[];
  /* gk2ux6 (Görsel, <1024): önizleme ekranın dışında kaldığı için seçili slayt, seçeneklerin üstünde canlı görünür (canliCiz ile aynı çizim) */
  if(!VID){var tc=R.canliT=el('canvas','kr-canli-tasarim');tc.setAttribute('aria-hidden','true');ic.appendChild(tc)}
  var f1=alanGrubu(T('Şablon','Template'),'kr-sablonlar');var g1=el('div','kr-sablon-izgara');
  M.templates.forEach(function(tp){
    var cv=el('canvas');cv.setAttribute('aria-hidden','true');R.sablonCv.push({id:tp.id,cv:cv});
    var x=secim('sablon',tp.id,tp.id===st.t.template,[cv,el('span','kr-sec-ad',adi(tp))]);
    x.i.addEventListener('change',function(){if(!x.i.checked)return;st.t.template=tp.id;paletRadyoYaz();guncelle({tercih:true});S.durum(T('Şablon: ','Template: ')+adi(tp))});
    g1.appendChild(x.k);
  });
  f1.appendChild(g1);ic.appendChild(f1);

  /* gkux11 (O11): oran kartları kalktı; oran yalnız önizlemenin altındaki seçimle (eylemKur), not kirpNotKur'da */
  var f3=alanGrubu(T('Renk paleti','Color palette'),'kr-paletler');var g3=el('div','kr-palet-izgara');R.paletRadyo=[];
  M.palettes.forEach(function(p){
    var sw=el('span','kr-renk');sw.setAttribute('aria-hidden','true');sw.style.setProperty('--p-bg',p.bg);sw.style.setProperty('--p-fg',p.fg);sw.style.setProperty('--p-ac',p.accent);
    sw.appendChild(el('span','kr-renk-ac'));sw.appendChild(el('span','kr-renk-fg'));
    var x=secim('palet',p.id,false,[sw,el('span','kr-sec-ad',adi(p))]);
    x.i.addEventListener('change',function(){if(!x.i.checked)return;st.t.palette=p.id;st.t.paletSecildi=true;sifirYaz();guncelle({tercih:true});S.durum(T('Palet: ','Palette: ')+adi(p))});
    R.paletRadyo.push(x.i);g3.appendChild(x.k);
  });
  f3.appendChild(g3);
  var vk=el('div','kr-vurgu');
  var vid='kr-'+MOD+'-vurgu',vi=el('input','kr-vurgu-g');vi.type='color';vi.id=vid;
  var vl=el('label','kr-vurgu-l',T('Kendi vurgu rengin','Your own accent color'));vl.htmlFor=vid;
  vi.value=st.t.vurgu||(bul(M.palettes,paletId())||{}).accent||'#8a63f2';
  vi.addEventListener('input',function(){st.t.vurgu=vi.value.toLocaleLowerCase('en-US');sifirYaz();guncelle()});
  vi.addEventListener('change',function(){tercihYaz();S.durum(T('Vurgu rengi değişti.','Accent color changed.'))});
  R.vurgu=vi;vk.appendChild(vi);vk.appendChild(vl);
  var sf=dugme('btn-hafif btn-kucuk kr-sifir','tekrar',T('Sıfırla','Reset'),T('Renkleri şablona döndür','Reset colors to the template'));
  sf.addEventListener('click',function(){st.t.vurgu='';st.t.paletSecildi=false;st.t.palette='';paletRadyoYaz();sifirYaz();guncelle({tercih:true});S.durum(T('Renkler şablona döndü.','Colors reset to the template.'));vi.focus()});
  R.sifir=sf;vk.appendChild(sf);
  f3.appendChild(vk);ic.appendChild(f3);
  paletRadyoYaz();sifirYaz();
  return ic;
}
function paletRadyoYaz(){var id=paletId();(R.paletRadyo||[]).forEach(function(i){i.checked=i.value===id});if(R.vurgu&&!st.t.vurgu)R.vurgu.value=(bul(M.palettes,id)||{}).accent||'#8a63f2'}
function sifirYaz(){if(R.sifir)R.sifir.hidden=!(st.t.vurgu||st.t.paletSecildi)}

/* ---- C1·7 oran seçimi: önizlemenin altındaki seçim (gkux11: Tasarım'daki kartlar kalktı) ve formdaki #oran-secim çipleri aynı yoldan geçer ---- */
var ORANLAR=['9:16','1:1','4:5','16:9'],OC=$('#oran-secim');
function oranSec(a){
  if(ORANLAR.indexOf(a)<0)return;
  if(st&&M&&M.aspects[a]){
    if(st.t.aspect!==a){
      st.t.aspect=a;oranYaz();if(st.oynat)st.oynat.resize();
      guncelle({tercih:true});kirpNot();vidOranDegis();
    }
  }else{
    var tr=tercihOku();tr.aspect=a;try{S.depo(TK,JSON.stringify(tr))}catch(e){}
  }
  oranCipYaz(a);
}
function oranCipYaz(a){
  if(R&&R.oranSel&&R.oranSel.value!==a)R.oranSel.value=a;
  if(!OC)return;
  OC.querySelectorAll('input[name="kr_oran"]').forEach(function(i){i.checked=i.value===a});
  if(S.brif)S.brif();
}
function kirpNot(){
  if(!R.kirpNot||!st)return;
  var a=st.t.aspect;
  /* gkux11: guncelle'den de çağrılır; taslağın ilk oranına dönülünce ya da kırpılacak medya kalmayınca kapanır */
  R.kirpNot.hidden=a===st.ilkOran||!st.sahneler.some(function(s){return s.gorsel||s.bekleyen||s.video&&vidKirpilir(s.video,a)});
  if(R.kirpMetin){R.kirpTek=st.sahneler.filter(function(s){return s.gorsel||s.bekleyen}).length===1;var soz=kirpSoz(R.kirpTek);if(R.kirpMetin.textContent!==soz[0]){R.kirpMetin.textContent=soz[0];R.kirpAd.textContent=soz[1]}}
  dby(R.oranSel,(R.kirpMetin||R.kirpNot).id,!R.kirpNot.hidden);
}
if(OC&&VID){
  oranCipYaz(ORANLAR.indexOf(tercihOku().aspect)>=0?tercihOku().aspect:'9:16');
  OC.addEventListener('change',function(e){var i=e.target;if(i&&i.name==='kr_oran'&&i.checked)oranSec(i.value)});
}

/* ---- C1·2/3 medya kaydı: kurgu değişince 1,5 sn sonra taslağın medyası kaydedilir.
   S.medyaKaydet (kabuk, POST /app/drafts/:id/media; 404/ağ hatasında yerel yedek) varsa o; yoksa yalnız yerel yedek:
   studyo-medya-<id> + studyo-son-<kind>.media. Şema W'nin sınırlarına göre: ≤12 foto (yalnız Pexels), ≤30 sahne, metin ≤2000, ~7 KB altı.
   gkux15 (DG-A4-3): bu tarayıcıdaki son kayıt (studyo-son-<kind>.media, S.medya.sonAl → kabuk) küçültmesiz ve sınırsız yazılır (medyaAl(true));
   küçültme ve 2200/12 sınırı yalnız sunucuya giden kopyada. MEDYA_STR = sunucu platform.js MEDIA_LIM.str (gkux16 K3: 2000 → 2200, IG sınırı UZ_ACK ile aynı;
   2200'e kadar açıklama Geçmiş'e tam gider, ackSinir ipucu yalnız MB_HEDEF küçültmesinde ya da 2200'ü aşan metinde çıkar). */
var KAYIT_T=null,KIND=VID?'video':'carousel',MB_HEDEF=7000,MEDYA_STR=2200;
function kayitZamanla(){
  if(!st||st.geri)return;
  clearTimeout(KAYIT_T);KAYIT_T=setTimeout(kayitYap,1500);
}
function taslakNo(){
  var tid=S.medya&&S.medya.taslakId;if(tid==null)return '';tid=String(tid);
  return /^[A-Za-z0-9_-]{1,40}$/.test(tid)?tid:'';
}
function kayitYap(){
  KAYIT_T=null;if(!st)return;
  var id=taslakNo();if(!id)return;
  var m=medyaAl();if(!m)return;ackSinir(m,false);
  if(typeof S.medyaKaydet==='function'){try{S.medyaKaydet(id,m);sonMedyaYaz(id,m);return}catch(e){}}
  yerelKaydet(id,m);
}
function yerelKaydet(id,m){
  try{S.depo('studyo-medya-'+id,JSON.stringify(m))}catch(e){}
  sonMedyaYaz(id,m);
}
/* yenilemede sonUygula studyo-son-<kind>.media'yı okur: kurgu değişince o kaydı da güncelle */
function sonMedyaYaz(id,m){
  if(typeof S.sonGuncelle==='function'){try{S.sonGuncelle();return}catch(e){}}
  try{
    var r=JSON.parse(S.depo('studyo-son-'+KIND)||'null');
    if(r&&typeof r==='object'&&r.r&&Array.isArray(r.r.draft_ids)&&String(r.r.draft_ids[0])===id){r.media=st?medyaAl(true):m;S.depo('studyo-son-'+KIND,JSON.stringify(r))}
  }catch(e){}
}
/* tas2: son sonuç geri gelecekse örnek sahne önce görünüp kaybolmasın (koşul studyo-kabuk.js sonOku ile aynı) */
if(!VID)try{(function(){
  var o=document.getElementById('ts-sahne'),k=o&&JSON.parse(S.depo('studyo-son-'+KIND)||'null'),y=k?Date.now()-k.ts:0;
  if(k&&k.v===1&&y<=2592e5&&y>=-6e4&&k.lang===(EN?'en':'tr')&&k.r&&(k.r.drafts||[]).length)o.setAttribute('data-son','');
})()}catch(e){}
window.addEventListener('pagehide',function(){
  if(!KAYIT_T)return;clearTimeout(KAYIT_T);KAYIT_T=null;
  var id=taslakNo(),m=id&&st?medyaAl():null;if(!m)return;
  yerelKaydet(id,m);
  if(typeof S.medyaKaydet==='function'){try{S.medyaKaydet(id,m,{hemen:true})}catch(e){}}
});
function kirp(x,n){x=String(x==null?'':x);return x.length>n?x.slice(0,n):x}
function pxSrc(u){return typeof u==='string'&&u.indexOf('https://images.pexels.com/')===0&&u.length<=600}
function pxSayfa(u){return typeof u==='string'&&(u.indexOf('https://www.pexels.com/')===0||u.indexOf('https://pexels.com/')===0)&&u.length<=600}
/* C2: Videolu klip yalnız videos.pexels.com (worker W2 mediaIn ile aynı sınır) */
function pxVid(u){return typeof u==='string'&&u.indexOf('https://videos.pexels.com/')===0&&u.length<=600&&!/[\s"'<>\\]/.test(u)}
function boyutB(o){var j=JSON.stringify(o);try{return new TextEncoder().encode(j).length}catch(e){return j.length*3}}
/* tam: bu tarayıcıdaki son kayıt için (küçültme yok, açıklama tam, ≤MAXS foto/klip); yoksa sunucuya giden kopya (W sınırları + MB_HEDEF).
   gkux15 (DG-A4-4): kendi yüklenen dosya (s.gorsel.yerel, blob:) kayda girmez; slayt/sahne numarası m.yerel.sahne'ye yazılır (geri yüklemede not) */
function medyaAl(tam){
  if(!st)return null;
  /* K3: başvuru yalnız bayrak kesin açıkken (bilinmiyorsa sunucu 400 host ile tüm kaydı reddedebilir) ve yalnız yüklenip doğrulanmış
     görselden yazılır; yüklenmekte olan (bekleyen) kütüphane görseli silinmiş olabilir (400 varlik) → atlanır, yüklenince yeniden kaydedilir */
  var foto=[],ids={},vid=[],vids={},kd=kutDurum()===true,FM=tam?MAXS:12,yer=[];
  var sah=st.sahneler.slice(0,30).map(function(s,i){
    var b=s.bekleyen,bv=!s.gorsel&&!!b&&b.kaynak==='varlik';if(bv)s.vrAtla=1;
    if(s.gorsel&&s.gorsel.yerel)yer.push(i+1);
    var o={text:kirp(s.text,2000),sub:kirp(s.sub,2000),secs:VID?s.secs:0},g=s.gorsel||(bv?null:b),v=s.video&&s.video.hazir?s.video:s.vbekleyen;
    if(s.q)o.q=s.q;
    if(v&&pxVid(v.src)){
      var vk=String(v.id!=null?v.id:v.src);
      if(vids[vk]==null&&vid.length<FM){
        var kv='v'+(vid.length+1);vids[vk]=kv;
        var y={k:kv,id:v.id!=null?v.id:'',src:v.src,w:+v.w||0,h:+v.h||0,dur:Math.round((+v.dur||0)*10)/10,user:kirp(v.user,120),url:pxSayfa(v.url)?v.url:PX+'/'};
        if(pxSrc(v.poster))y.poster=v.poster;
        if(pxSayfa(v.user_url))y.user_url=v.user_url;
        vid.push(y);
      }
      if(vids[vk]!=null)o.video=vids[vk];
    }
    var vn=g&&g.kaynak==='varlik'&&kd?varlikRef(g):0;
    if(vn){
      /* K3: kütüphane görseli yalnız başvuru: src "varlik:<id>" + {kaynak:"varlik",id}; Pexels url/photographer yazılmaz (sunucu Pexels sayfası ister) */
      var vkey='v:'+vn;
      if(ids[vkey]==null&&foto.length<FM){
        var vk2='p'+(foto.length+1);ids[vkey]=vk2;
        var vf={k:vk2,kaynak:'varlik',id:vn,src:'varlik:'+vn,w:+g.w||0,h:+g.h||0},va=altTemiz(g.alt);if(va)vf.alt=va;
        foto.push(vf);
      }
      if(ids[vkey]!=null)o.foto=ids[vkey];
    }
    else if(g&&pxSrc(g.src)){
      var key=String(g.id!=null?g.id:g.src);
      if(ids[key]==null&&foto.length<FM){
        var k='p'+(foto.length+1);ids[key]=k;
        var f={k:k,id:g.id!=null?g.id:'',src:g.src,w:+g.w||0,h:+g.h||0,alt:kirp(g.alt,300),photographer:kirp(g.photographer,120),url:pxSayfa(g.url)?g.url:PX+'/'};
        if(pxSayfa(g.photographer_url))f.photographer_url=g.photographer_url;
        foto.push(f);
      }
      if(ids[key]!=null)o.foto=ids[key];
    }
    return o;
  });
  var m={template:st.t.template,aspect:st.t.aspect,palette:paletId(),vurgu:st.t.vurgu||'',brand:{name:kirp(st.t.ad,60),handle:kirp(st.t.kulp,40)},
    caption:tam?String(st.aciklama==null?'':st.aciklama):kirp(st.aciklama,MEDYA_STR),scenes:sah,photos:foto};
  /* C2: üç seçenek (yok | stok | video); videolar yalnız klip varsa yazılır (eski kayıt şeması aynı kalır) */
  /* gkux3 inceleme #1: plan bilgisi beklenirken kayıtlı seçim (gBek) korunur; yoksa ara kayıt Görselsiz'e döner */
  if(GS)m.mode=gBek||gTercih();
  if(vid.length)m.videos=vid;
  var lv=kd&&marka.logo&&varlikId(marka.logoVarlik),av=kd&&marka.arka&&varlikId(marka.arkaVarlik),ly=!!marka.logo&&!lv,ay=!!marka.arka&&!av;
  if(ly||ay||yer.length){m.yerel={logo:ly,arka:ay};if(yer.length)m.yerel.sahne=yer}
  /* K3: kütüphaneden seçilen logo / arka plan başvuru olarak kalır (bg_image anahtarı sunucuda görsel türü ister) */
  if(lv||av){m.marka={};if(lv)m.marka.logo='varlik:'+lv;if(av)m.marka.bg_image='varlik:'+av}
  /* F2: yalnız tercih (açık mı, hangi ses); ses verisi asla kayda girmez */
  if(VID&&st.ses&&(st.ses.acik||st.ses.id!==sesVarsayilan()||ridGecerli())){m.ses={acik:!!st.ses.acik,id:st.ses.id};if(ridGecerli()){m.ses.rid=st.ses.rid;m.ses.ridSon=st.ses.ridSon}}
  if(tam){m.tam=1;return m}
  /* küçültme sırası (kvux8, DG-D1): klip künyesinin yeniden kurulabilir alanları (poster, user_url; künye user + url ile kalır, sondaki
     klipten başa) → foto alt → açıklama (ackKes: bayt hesabıyla, emoji fazla kırpılmaz) → alt satırlar → sondaki sahneler. Alt satır ya da
     sahne düşerse kayda işaret yazılır (ölçüme dahil): m.kesik.sub = alt satırı küçültmeyle boşalan sahnelerin numaraları (1'den; zaten boş
     olan sayılmaz, geri açılışta kullanıcının boşalttığı alt satır gelmez), m.kesik.sahne = kurgudaki sahne sayısı (yalnız sahne atıldıysa).
     Geri açılışta eksikler yalnız bu işaret varken tamamlanır (studyo-medya.js taslakCevir gövdeden, sonVer taslaktan); kabuk satırda söyler. */
  var i,n0=sah.length,bos=[];
  for(i=vid.length-1;i>=0&&boyutB(m)>MB_HEDEF;i--)delete vid[i].poster;
  for(i=vid.length-1;i>=0&&boyutB(m)>MB_HEDEF;i--)delete vid[i].user_url;
  if(boyutB(m)>MB_HEDEF)foto.forEach(function(f){delete f.alt});
  if(boyutB(m)>MB_HEDEF)ackKes(m);
  for(i=sah.length-1;i>=0&&boyutB(m)>MB_HEDEF;i--)if(sah[i].sub){sah[i].sub='';bos.unshift(i+1);m.kesik={sub:bos}}
  /* sahne atınca artık kullanılmayan fotoğraf da düşer; ölçüm her adımda süzülmüş hâlde yapılır */
  function fotoSuz(){
    var kul={};sah.forEach(function(x){if(x.foto)kul[x.foto]=1;if(x.video)kul[x.video]=1});m.photos=foto.filter(function(f){return kul[f.k]});
    if(vid.length){m.videos=vid.filter(function(f){return kul[f.k]});if(!m.videos.length)delete m.videos}
    if(m.yerel&&m.yerel.sahne){m.yerel.sahne=yer.filter(function(n){return n<=sah.length});if(!m.yerel.sahne.length)delete m.yerel.sahne}
  }
  fotoSuz();
  while(sah.length>1&&boyutB(m)>MB_HEDEF){sah.pop();m.kesik=m.kesik||{};m.kesik.sahne=n0;
    /* atılan sahnenin alt satırı numara listesinden de düşer: sahne geri açılışta alt satırıyla birlikte gelir */
    if(m.kesik.sub){m.kesik.sub=bos.filter(function(n){return n<=sah.length});if(!m.kesik.sub.length)delete m.kesik.sub}fotoSuz()}
  return m;
}
/* kvux8: açıklama tam aşan bayt kadar kısalır. Eski yol fazlayı bayt olarak bulup karakter olarak kesiyordu (Türkçe harf 2, emoji 4 bayt):
   gerekenden 2–4 kat fazla giderdi. Bayt, JSON.stringify'ın yazdığı gibi sayılır (\n \" \\ 2, öteki denetim karakteri 6, vekil çift 4);
   vekil çift bölünmez. Sayım tutmazsa (beklenmez) birer kod noktası daha düşer. */
function ackKes(m){
  var c=String(m.caption||''),fz=boyutB(m)-MB_HEDEF,i=c.length,k,h,n;
  while(i>0&&fz>0){k=c.charCodeAt(i-1);n=1;
    if(k>=0xDC00&&k<=0xDFFF&&i>1){h=c.charCodeAt(i-2);if(h>=0xD800&&h<=0xDBFF)n=2}
    fz-=n===2?4:k===34||k===92||k===8||k===9||k===10||k===12||k===13?2:k<0x20||(k>=0xD800&&k<=0xDFFF)?6:k<0x80?1:k<0x800?2:3;i-=n}
  m.caption=c.slice(0,i);
  while(m.caption&&boyutB(m)>MB_HEDEF){i=m.caption.length;k=m.caption.charCodeAt(i-1);m.caption=m.caption.slice(0,i-(k>=0xDC00&&k<=0xDFFF&&i>1?2:1))}
}
/* kvux8: studyo-medya.js kesikTamamla'nın eşi (aynı kural): sc kayıttaki sahneler, kay tam kaynak (taslak sahneleri), ks m.kesik. Konuma güvenilmez
   (kurgu sahneyi her yerden silebilir, sona ekleyebilir, taşıyabilir; kaynak hep ilk hâl): listedeki boş alt satır yalnız sahne metni kaynaktaki bir
   sahneyle birebir aynıysa (boşluklar tek) o sahneden gelir; aynı metinli birden çok sahnenin alt satırı farklıysa ve konum da tutmuyorsa boş kalır.
   Sondan düşen sahneler yalnız kaynak tam o kadar sahneyse ve tutulan sahnelerin metinleri kaynağın başıyla aynıysa gelir. Eşleşme yoksa eksik kalır:
   yanlış yazmaktansa boş. */
function kesikTamamla(sc,kay,ks,max){
  if(!ks||typeof ks!=='object'||Array.isArray(ks)||!Array.isArray(kay)||!kay.length)return false;
  var n=Number(ks.sahne),n0=Number.isInteger(n)&&n>sc.length&&n<=max?n:sc.length,deg=false,kul={},i,k;
  function tx(x){return x&&typeof x==='object'?String(x.text||'').replace(/\s+/g,' ').trim():''}
  (Array.isArray(ks.sub)?ks.sub:[]).forEach(function(no){var j=no-1,t,ad=[],s;
    if(!Number.isInteger(no)||j<0||j>=sc.length||sc[j].sub||!(t=tx(sc[j])))return;
    for(i=0;i<kay.length;i++)if(!kul[i]&&kay[i]&&kay[i].sub&&tx(kay[i])===t)ad.push(i);
    s=ad.indexOf(j)>=0?j:ad[0];
    if(s==null||(s!==j&&ad.some(function(x){return String(kay[x].sub)!==String(kay[s].sub)})))return;
    kul[s]=1;sc[j].sub=String(kay[s].sub);deg=true});
  if(n0>sc.length&&kay.length===n0&&sc.every(function(x,j){return tx(x)===tx(kay[j])}))
    for(i=sc.length;i<n0;i++){k=kay[i];if(!k||typeof k!=='object'||!(k.text||k.sub))break;
      var o={text:String(k.text||''),sub:String(k.sub||''),secs:Math.max(0,Number(k.secs)||0)},q=qOk(k.q);if(q)o.q=q;sc.push(o);deg=true}
  return deg}

/* ---- C1·3 geri yükleme: kabuk (B) cfg.sonVer(media) → S.medya.sonVer; taslak önce goster(…,{geri:true}) ile kurulmuş olur ---- */
var sonDet=null;
function sonVer(m){
  if(!m||typeof m!=='object'||Array.isArray(m)||!sonDet||!window.SmcMotor)return;
  var dr={};var t0=sonDet.draft||{};for(var k in t0)if(Object.prototype.hasOwnProperty.call(t0,k))dr[k]=t0[k];
  if(Array.isArray(m.scenes)&&m.scenes.length){dr.scenes=m.scenes.slice(0,MAXS).map(function(x){x=x||{};var o={text:String(x.text||''),sub:String(x.sub||''),secs:Number(x.secs)||0},q=qOk(x.q);if(q)o.q=q;return o});
    /* kvux8: küçültülmüş Geçmiş kopyasında (m.kesik) düşen alt satırlar ve sondaki sahneler taslaktan gelir (?taslak= açılışında taslakCevir onları
       gövdeden tamamlamıştır); işaretsiz kayıtta kayıt aynen geçer */
    if(m.kesik)kesikTamamla(dr.scenes,t0.scenes,m.kesik,MAXS)}
  /* açıklama yalnız boyut sınırında kırpıldıysa (taslağın başı + kayıt sınıra yakın) taslaktaki tam metin kalır; kullanıcı kısalttıysa kayıttaki geçer */
  /* gkux15: bu tarayıcının tam kopyası (tam:1; eski kayıtta sunucu sınırını ya da küçültme bütçesini aşan) açıklamasını olduğu gibi getirir */
  if(typeof m.caption==='string'){var dc=String(dr.caption||'');if(m.tam===1||m.caption.length>MEDYA_STR||boyutB(m)>MB_HEDEF||!(dc.length>m.caption.length&&dc.indexOf(m.caption)===0&&boyutB(m)>MB_HEDEF-400))dr.caption=m.caption}
  var det2={kind:sonDet.kind,mod:sonDet.mod,draft:dr,body:sonDet.body,lang:sonDet.lang,marka:sonDet.marka,geri:true,medya:m};
  try{kur(det2)}catch(e){aracGeri();if(window.console&&console.warn)console.warn('kurgu geri',e&&e.message);return}
  sonDet=det2;st.geri=true;senkron();st.geri=false;
  var ph={};(Array.isArray(m.photos)?m.photos:[]).forEach(function(f){if(f&&typeof f.k==='string'&&(pxSrc(f.src)||f.kaynak==='varlik'&&varlikRef(f)))ph[f.k]=f});
  var bu=st;
  (Array.isArray(m.scenes)?m.scenes:[]).forEach(function(x,i){
    var f=x&&ph[x.foto],s=st.sahneler[i];if(!f||!s)return;
    if(f.kaynak==='varlik'){varlikKoy(i,varlikRef(f),f.alt,{geri:true});return}
    var ham={id:f.id,photographer:String(f.photographer||''),photographer_url:pxSayfa(f.photographer_url)?f.photographer_url:'',url:pxSayfa(f.url)?f.url:PX,alt:String(f.alt||''),src:f.src,w:+f.w||0,h:+f.h||0};
    s.bekleyen=ham;s.elle=true;
    var im=new Image();im.crossOrigin='anonymous';
    im.onload=function(){
      if(st!==bu||s.gorsel||s.bekleyen!==ham||st.sahneler.indexOf(s)<0)return;
      var th=ham.src;try{var u=new URL(ham.src);th=u.origin+u.pathname+'?auto=compress&cs=tinysrgb&h=350'}catch(e){}
      s.gorsel={img:im,id:ham.id,photographer:ham.photographer,photographer_url:ham.photographer_url,url:ham.url,alt:ham.alt,thumb:th,src:ham.src,w:ham.w,h:ham.h};
      s.bekleyen=null;gorselYenile(st.sahneler.indexOf(s));
      st.geri=true;guncelle();st.geri=false;
    };
    im.src=ham.src;
  });
  /* C2: kayıtlı klipler yeniden açılır (hak harcanmaz); yüklenmeyen klip sahnede yoksa fotoğrafı kalır */
  var vh={};(Array.isArray(m.videos)?m.videos:[]).forEach(function(f){if(f&&typeof f.k==='string'&&pxVid(f.src))vh[f.k]=f});
  (Array.isArray(m.scenes)?m.scenes:[]).forEach(function(x,i){
    var f=x&&vh[x.video],s=st.sahneler[i];if(!f||!s)return;
    var ham={id:f.id,src:f.src,poster:pxSrc(f.poster)?f.poster:'',w:+f.w||0,h:+f.h||0,dur:+f.dur||0,user:String(f.user||''),user_url:pxSayfa(f.user_url)?f.user_url:'',url:pxSayfa(f.url)?f.url:PX};
    s.vbekleyen=ham;s.elle=true;
    vidAc(ham.src,function(ve){
      if(st!==bu||s.vbekleyen!==ham||st.sahneler.indexOf(s)<0){if(ve)vidBirak(ve);return}
      s.vbekleyen=null;if(!ve)return;
      vidKoy(s,ham,ve);st.geri=true;guncelle();st.geri=false;
    });
  });
  if(GS&&(m.mode==='video'||m.mode==='stok'||m.mode==='yok')&&(m.mode!=='video'||gVid)){try{S.depo(GTK,m.mode)}catch(e){}gSec(m.mode)}
  /* K3: kütüphaneden logo / arka plan (silinmişse Marka bölümünde uyarı); sahne başvurusu kayıtta yoksa taslağın varlik_id'si */
  if(m.marka&&typeof m.marka==='object'&&!Array.isArray(m.marka)&&typeof KE.markaVarlikKoy==='function'){KE.markaVarlikKoy('logo',varlikId(m.marka.logo));KE.markaVarlikKoy('arka',varlikId(m.marka.bg_image))}
  if(!(Array.isArray(m.scenes)&&m.scenes.length))taslakVarlik(sonDet.draft,true);
  var my=m.yerel&&typeof m.yerel==='object'?m.yerel:{},ys=yerelSahne(my.sahne);
  GERI_NOT={sah:ys.map(function(n){return st.sahneler[n-1]}),logo:!!my.logo,arka:!!my.arka,metin:''};
  ackSinir(ackOlc(),false);
  return geriNotYaz();
}
/* gkux15 inceleme B3: geri yükleme notu (yerel logo / arka plan, yüklenen görselli slaytlar) otoNot'ta durur ve metni kabuğa döner: kabuk onu
   "Son taslağın geri getirildi." duyurusuna ekler (O5 tek duyuru; otoNot canlı bölge değil). Slayta yeniden görsel ya da Marka'ya logo eklendikçe
   (guncelle) not kısalır, hepsi tamamlanınca kalkar; başka bir not panelin üstüne geçtiyse izleme biter */
var GERI_NOT=null;
function geriNotMetin(g){var ys=[],yn=[];
  g.sah.forEach(function(s){var i=s?st.sahneler.indexOf(s):-1;if(i>=0&&!s.gorsel&&!s.video&&!s.bekleyen&&!s.vbekleyen)ys.push(i+1)});ys.sort(function(x,y){return x-y});
  if((g.logo&&!marka.logo)||(g.arka&&!marka.arka))yn.push(T('Logo / arka plan fotoğrafı yalnız bu tarayıcıda tutuluyordu; Marka bölümünden yeniden ekle.','Your logo / background photo was only kept in this browser; add it again in the Brand section.'));
  if(ys.length)yn.push(yerelNot(ys));return yn.join(' ')}
function geriNotYaz(){var g=GERI_NOT;if(!g||!st)return '';var m=geriNotMetin(g);g.metin=m;if(!m){GERI_NOT=null;return ''}otoNot('',m);return m}
function geriNotTazele(){var g=GERI_NOT;if(!g)return;var n=R.oto;if(!st||!n||n.hidden||n.textContent!==g.metin){GERI_NOT=null;return}
  var m=geriNotMetin(g);if(m===g.metin)return;g.metin=m;otoNot('',m);if(!m)GERI_NOT=null}
/* gkux15 (DG-A4-4, K5 önerisi): kendi yüklediğin dosya yalnız o sekmede (blob:) durur; geri yüklemede hangi slaytta/sahnede olduğu söylenir.
   Yalnız ekrandaki sahnelere düşen, tekrarsız tam sayılar (kayıt elle bozulmuş olabilir) */
function yerelSahne(a){var n=st?st.sahneler.length:0,g={};return (Array.isArray(a)?a:[]).filter(function(x){if(typeof x!=='number'||x!==Math.floor(x)||x<1||x>n||g[x])return false;g[x]=1;return true}).sort(function(x,y){return x-y})}
function yerelNot(ys){
  var tr=ys.map(function(n){return n+'.'}),en=ys.map(String),c=ys.length>1;
  function ve(l,v){return l.length>1?l.slice(0,-1).join(', ')+' '+v+' '+l[l.length-1]:l[0]}
  var tA=ve(tr,'ve')+(VID?' sahnedeki':' slayttaki'),eA=(VID?(c?'scenes ':'scene '):(c?'slides ':'slide '))+ve(en,'and');
  return c?T(tA+' yüklediğin görseller yalnız o sekmedeydi; “Medyayı değiştir”den yeniden ekle.','The images you uploaded to '+eA+' were only kept in that tab; add them again from “Swap media”.')
    :T(tA+' yüklediğin görsel yalnız o sekmedeydi; “Medyayı değiştir”den yeniden ekle.','The image you uploaded to '+eA+' was only kept in that tab; add it again from “Swap media”.');
}
/* K3: /gen/video kutuphane:true yanıtında drafts[].scenes[].varlik_id → o sahneye kütüphane karesi (sıra hizalı); yoksa eski Pexels akışı */
function taslakVarlik(dr,geri){
  if(!st||!dr||!Array.isArray(dr.scenes)||kutDurum()===false)return;
  dr.scenes.slice(0,st.sahneler.length).forEach(function(x,i){var id=x&&typeof x==='object'?varlikId(x.varlik_id):0;if(id&&!st.sahneler[i].gorsel&&!st.sahneler[i].bekleyen)varlikKoy(i,id,'',{geri:geri})});
}
/* gkux15: kabuk son kaydı tam ister (cfg.sonAl()); bu tarayıcının alanı dolunca {kucuk:true} ile sunucuya giden küçük kopyayı dener */
if(S.medya){S.medya.sonAl=function(o){return st?medyaAl(!(o&&o.kucuk)):null};S.medya.sonVer=sonVer}
/* kvux11 (AK-C3): kabuk uret() yeni taslaktan önce okur — yeni taslak ekrandaki kurgunun yerine geçince kaybolacak, kayda girmeyen bir şey
   var mı: şu anki sahnelerin seslendirme tamponu (iki sesten biri; örnek ses sayılmaz), süren seslendirme ya da sahneye kendi yüklenen dosya
   (medyaAl'daki m.yerel.sahne; blob: kurulumda bırakılır). Marka logosu / arka planı (m.yerel.logo|arka) modül düzeyinde tutulur ve yeni
   kurguya geçer: kaybolmadığı için sorulmaz. Görsel'de yalnız yerel dosya. Yan etkisiz (medyaAl çağrılmaz) */
function yerelVar(){return st.sahneler.some(function(s){return !!(s.gorsel&&s.gorsel.yerel)})}
function sesTamponVar(){
  var SES=KS.SES,tp=SES.tampon||{};
  return st.sahneler.some(function(s){var m=KS.sesMetni(s);return !!m&&SES.liste.some(function(v){return !!tp[v.id+'|'+m]})});
}
S.kurguKayip=function(){if(!st)return false;if(VID&&(KS.SES.iptal||sesTamponVar()))return true;return yerelVar()};
/* gkux3 (O2): kabuğun brif çipleri sonucu anlatır: slayt/sahne sayısı ve görseli (fotoğraf ya da klip; yüklenmekte olan dahil) olan
   slayt sayısı. Slayt silme/ekleme, görsel ekleme/kaldırma ve geri yüklemeden sonra özet değiştiyse brif yeniden yazılır (S.brif) */
function kurguOzet(){if(!st||!st.sahneler)return null;var g=0,v=0;
  st.sahneler.forEach(function(s){var k=!!(s.video||s.vbekleyen);if(k)v++;if(k||s.gorsel||s.bekleyen)g++});
  return {sahne:st.sahneler.length,gorselli:g,video:v}}
S.kurguOzet=kurguOzet;
var BRIF_IZ='';
function brifTazele(){if(typeof S.brif!=='function')return;var o=kurguOzet(),iz=o?o.sahne+'/'+o.gorselli+'/'+o.video:'';if(iz===BRIF_IZ)return;BRIF_IZ=iz;S.brif()}


/* Sahneler */
function sahnelerKur(){
  var ic=el('div');
  ic.appendChild(el('p','ipucu',VID?T('Kelimeyi seçip “Vurgula”ya bas ya da *yıldız* içine yaz.','Select a word and press “Highlight”, or type it between *stars*.')
    :T('Kelimeyi seç, “Vurgula”ya bas.','Select a word, then “Highlight”.')));
  ic.appendChild(uzunOzetKur());
  var ol=el('ol','kr-sahneler');R.liste=ol;ic.appendChild(ol);
  var ek=dugme('btn-cizgi btn-kucuk kr-ekle','ekle',VID?T('Sahne ekle','Add scene'):T('Slayt ekle','Add slide'));R.ekle=ek;ek.hidden=!!st.tek;
  ek.addEventListener('click',function(){
    if(pasifMi(ek))return;
    st.sahneler.push({text:'',sub:'',secs:VID?3:0});if(katli())R.acikS=st.sahneler[st.sahneler.length-1];listeKur();guncelle({yapi:true});
    var n=st.sahneler.length-1;if(!VID)slaytGit(n);else sahneyeGit(n);
    var t=R.liste.querySelector('[data-i="'+n+'"] textarea');if(t)t.focus();
    S.durum(T(tekil(n)+' eklendi.',tekil(n)+' added.'));
  });
  if(KSB){var alt=el('div','kr-sahne-alt');alt.appendChild(ek);KSB.classList.add('btn-kucuk','kr-kopya-sahne');alt.appendChild(KSB);ic.appendChild(alt)}
  else ic.appendChild(ek);
  listeKur();
  return ic;
}
function sayacYaz(ta,say,max){var n=ta.value.length;say.textContent=n+' / '+max;say.classList.toggle('sayac-uyari',n>max)}
/* gk2ux6 (Görsel): öneri sınırı aşılınca sayaç nötr kalır, tek cümle yalnız etkin kartta görünür (studyo-gorsel.css). "Kesildi" ancak motor o slaytta
   sonu gerçekten "…" ile bitirdiyse yazılır (kesikCiz); uyarı tonu da yalnız o zaman. Kaç slaytta uzun olduğunu listenin üstündeki tek kutu söyler. */
var KESIK=T('Sonu kesildi; kısaltırsan tamamı görünür.','The end is cut off; shorten it to show it all.');
/* gkux13 (GR-A3-5, O9 yumuşak sınır): Ekran metni (UZ_MET) ve Alt satır (UZ_ALT) öneri sınırıdır, hata değil. Aşınca sayaç (Video'da uyarı tonu, .kr-sayac-uzun)
   öne çıkar, altında motorun gerçek davranışı yazar: studyo-motor.js fit() yazıyı sığana dek (minSize'a kadar) küçültür, kaç karakterde başladığı şablona ve
   orana göre değişir ("küçülebilir"); alt satır o boyda da sığmazsa sonu "…" ile kesilir. Ekran metni 160 karakter içinde kesilmiyor (beş şablon × üç oran ölçüldü).
   Not canlı bölge değil: eşik aşıldığı an S.durum ile bir kez duyurulur (duyur yalnız yazarken), alan notu aria-describedby ile okur (Görsel'de Alt satır: kesikYaz).
   Sayım O9: UTF-16 .length, maxLength ile aynı ölçü (emoji 2 sayılır; sayaç 160'ta durmayı açıklar). Sınır değerleri ve maxLength aynı. */
function uzunNot(tur){
  if(!VID)return T('Kısaltırsan daha büyük görünür.','Shorter text shows larger.');
  if(tur==='a')return T('Biraz uzun; sahnede yazı küçülebilir, sığmazsa sonu “…” ile kesilir.','A bit long; the text may get smaller in the scene and is cut off with “…” if it still doesn’t fit.');
  return T('Biraz uzun; sahnede yazı küçülebilir.','A bit long; the text may get smaller in the scene.');
}
function oneriSayac(ta,say,not,max,etiket,duyur){
  var n=ta.value.length,uzun=n>max,once=VID?say.classList.contains('kr-sayac-uzun'):!not.hidden;
  say.textContent=n+' / '+max;say.classList.toggle('kr-sayac-uzun',uzun);
  if(uzun===once)return;
  not.hidden=!uzun;dby(ta,not.id,uzun);
  if(!uzun||!duyur)return;
  /* Görsel'in Alt satırı: kesilip kesilmediği çizimde belli olur; tek cümleyi kesikYaz duyurur */
  if(!VID&&max===UZ_ALT)R.altDuy=ta;else S.durum(etiket+': '+not.textContent);
}
/* gk2ux6: uzun metinli slaytların tek özeti + ilkine götüren düğme. Canlı bölge değil: sınır aşıldığı an oneriSayac bir kez duyurur. Tek görselde yok */
function uzunOzetKur(){
  var k=el('div','ck-uyari kr-uzun-ozet'),b=dugme('btn-hafif btn-kucuk',null,'');k.setAttribute('role','note');k.hidden=true;
  R.uzunMetin=el('p','kr-uzun-m');R.uzunB=b;k.appendChild(R.uzunMetin);
  if(VID){R.uzunAlt=el('p','kr-uzun-m');k.appendChild(R.uzunAlt)}
  k.appendChild(b);R.uzunOzet=k;
  b.addEventListener('click',function(){
    var o=VID?uzunToplu():null,l=o?o.m.concat(o.a):uzunlar(),i=Math.min.apply(null,l),s=st.sahneler[i];if(!s)return;
    kartAc(i);var t=R.liste.querySelector('[data-i="'+i+'"] #kr-'+MOD+'-'+((o?o.m.indexOf(i)>=0:String(s.text||'').length>UZ_MET)?'m':'a')+'-'+i);if(!t)return;
    t.focus({preventScroll:true});
    if(GENIS&&GENIS.matches){t.scrollIntoView({block:'center'});return}
    /* dar ekranda kartın başı (canlı önizleme) da görünür */
    t.closest('li').scrollIntoView({block:'start'});t.scrollIntoView({block:'nearest'});
  });
  return k;
}
function uzunlar(){var a=[];st.sahneler.forEach(function(s,i){if(String(s.text||'').length>UZ_MET||String(s.sub||'').length>UZ_ALT)a.push(i)});return a}
/* dalga3e (Video): aynı uyarı her sahne kartında yineleniyordu. Bir alan iki ya da daha çok sahnede uzunsa cümle listenin üstünde bir kez, sahne
   numaralarıyla yazılır; karttaki not gizlenir (aria-describedby ile yine okunur), turuncu sayaç kalır. Tek sahnede uyarı kartında */
function uzunToplu(){
  var o={m:[],a:[]};st.sahneler.forEach(function(s,i){if(String(s.text||'').length>UZ_MET)o.m.push(i);if(String(s.sub||'').length>UZ_ALT)o.a.push(i)});
  if(o.m.length<2)o.m=[];if(o.a.length<2)o.a=[];return o;
}
/* [0,1,2,4] → "1–3, 5" */
function noDiz(l){
  var a=[];for(var i=0;i<l.length;){var j=i;while(l[j+1]===l[j]+1)j++;if(j-i<2)j=i;a.push(l[i]+1+(j>i?'–'+(l[j]+1):''));i=j+1}
  return a.join(', ');
}
function uzunOzetVid(){
  var k=R.uzunOzet,o=uzunToplu(),a=d.activeElement;
  function yazP(p,l,m){p.hidden=!l.length;if(l.length)p.textContent=m+T(' Sahne ',' Scenes ')+noDiz(l)+'.'}
  yerTut(R.liste&&R.liste.contains(a)?a:null,function(){
    yazP(R.uzunMetin,o.m,T('Ekran metni biraz uzun; sahnede yazı küçülebilir.','Screen text is a bit long; it may get smaller in the scene.'));
    yazP(R.uzunAlt,o.a,T('Alt satır biraz uzun; sahnede yazı küçülebilir, sığmazsa sonu “…” ile kesilir.','Sub line is a bit long; it may get smaller in the scene and is cut off with “…” if it still doesn’t fit.'));
    R.uzunB.textContent=T('İlkine git','Go to first');k.hidden=!(o.m.length||o.a.length);
    ['m','a'].forEach(function(t){st.sahneler.forEach(function(s,i){
      var n=R.liste&&R.liste.querySelector('#kr-'+MOD+'-'+t+'-'+i+'-not');if(n)n.hidden=o[t].length>0||String((t==='m'?s.text:s.sub)||'').length<=(t==='m'?UZ_MET:UZ_ALT);
    })});
  });
}
function uzunOzetYaz(){
  var k=R.uzunOzet;if(!k||!st)return;if(VID){uzunOzetVid();return}var n=st.tek?0:uzunlar().length;
  if(n){R.uzunMetin.textContent=T(n+' slaytta metin uzun.',n===1?'1 slide has long text.':n+' slides have long text.');
    R.uzunB.textContent=n===1?T('Slayta git','Go to slide'):T('İlkine git','Go to first')}
  if(k.hidden===!n)return;
  /* kutu listenin üstünde belirir ya da kalkar: yazılan alan yerinden oynamasın */
  var a=d.activeElement;yerTut(R.liste&&R.liste.contains(a)?a:null,function(){k.hidden=!n});
}
/* motor kesilen alt satırın sonuna ayrı bir "…" çizer: kaynakta olandan fazlası çizildiyse metin gerçekten kesilmiştir */
function kesikCiz(c,p,i){
  var s=st.sahneler[i]||{},say=0,f=c.fillText;
  c.fillText=function(t){if(t==='…')say++;return f.apply(c,arguments)};
  try{M.drawSlide(c,p,i)}finally{delete c.fillText}
  return say>(String(s.text||'')+' '+String(s.sub||'')).split(/\s+/).filter(function(t){return t==='…'}).length;
}
/* son çizimin sonucu slaytla birlikte taşınır: liste yeniden kurulunca (taşıma, silme) not sönüp geri gelmez. kesik yoksa saklanan sonuç sessizce yazılır */
var KESILEN=new WeakMap();
function kesikYaz(kesik){
  if(!R.liste)return;
  st.sahneler.forEach(function(s,i){
    if(kesik)KESILEN.set(s,!!kesik[i]);
    var ta=d.getElementById('kr-'+MOD+'-a-'+i),k=ta&&ta.parentNode,n=k&&k.querySelector('.kr-yazi-not');if(!n)return;
    var v=!!KESILEN.get(s)&&!n.hidden,yeni=v!==k.classList.contains('kr-kesik'),bekler=!!kesik&&R.altDuy===ta;
    if(bekler)R.altDuy=null;
    if(yeni){k.classList.toggle('kr-kesik',v);n.textContent=v?KESIK:uzunNot('a')}
    if(kesik&&!n.hidden&&d.activeElement===ta&&(bekler||yeni&&v))S.durum(T('Alt satır','Sub line')+': '+n.textContent);
  });
  satirlarYaz();
}
function listeKur(){koruCiz(R.liste,listeCiz);canliTak();uzunOzetYaz();if(!VID){kesikYaz();kartIsaret()}else satirlarYaz()}
/* dalga3f: uzun listede (Görsel 8+ slayt, Video 12+ sahne) yalnız seçili kart açık, ötekiler tek satırlık düğme. Eşiğin altında DOM ve görünüm aynı.
   Kapalı kart DOM'da kalır (yazılan metin ve alanın kendi geri alması kaybolmaz), yalnız gizlenir. R.acikS açık sahnenin nesnesidir: taşıma, silme ve
   ekleme sırası değiştirse de doğru kart açık kalır; false = kullanıcı açık kartı kendisi kapattı */
function katli(){return !!(st&&!st.tek&&st.sahneler.length>=(VID?12:8))}
function acikYaz(){
  if(R.acikS===false||R.acikS&&st.sahneler.indexOf(R.acikS)>=0)return;
  R.acikS=st.sahneler[VID?(st.oynat?sahneNo(st.oynat.time):0):st.slayt]||st.sahneler[0];
}
/* kartın kapalı satırında metinle görünen uyarılar; kart açılınca kendi yerlerinde ayrıntılı okunur */
function kartUyari(s){
  var a=[],m=String(s.text||'').length>UZ_MET,k=String(s.sub||'').length>UZ_ALT;
  if(s.varlikYok&&medyaTur(s)==='silik')a.push(kutYokMetni());
  if(s.vkisa)a.push(T('Video sahneden kısa','Video shorter than scene'));
  if(!VID&&k&&KESILEN.get(s))a.push(T('Alt satır kesiliyor','Sub line is cut off'));
  else if(m||k)a.push(T('Metin uzun','Long text'));
  return a;
}
function satirMetni(s){
  var t=[s.text,s.sub].map(function(x){return String(x||'').replace(/\*/g,'').split('\n').map(function(y){return y.trim()}).filter(Boolean)[0]||''});
  return t[0]||t[1];
}
function kartDugme(i){
  var b=el('button','btn btn-hafif kr-ac'),no=el('span','kr-no'),kn=el('span','kr-ac-no',String(i+1));
  b.type='button';b.id='kr-'+MOD+'-ac-'+i;b.setAttribute('aria-controls','kr-'+MOD+'-govde-'+i);
  /* kapalıyken yalnız rakam görünür; ekran okuyucu her durumda tam adı tek parça okur ("3. slayt") */
  kn.setAttribute('aria-hidden','true');no.appendChild(kn);no.appendChild(el('span','kr-ac-ad',tekil(i)));
  b.appendChild(no);
  ['kr-ac-m','kr-ac-u','kr-ac-sn'].forEach(function(c){b.appendChild(d.createTextNode(' '));b.appendChild(el('span',c))});
  b.appendChild(ikon('asagi','kr-ac-ok'));
  b.addEventListener('click',function(){
    /* Safari tıklanan düğmeye odak vermez; odak açılan satırda kalsın */
    b.focus({preventScroll:true});
    if(R.acikS===st.sahneler[i]){kartDegis(false,b);return}
    kartAc(i,b);if(VID)sahneyeGit(i);else slaytGit(i);
  });
  return b;
}
function satirlarYaz(){
  if(!st||!R.liste||!R.liste.classList.contains('kr-katli'))return;
  R.liste.querySelectorAll('.kr-sahne-o').forEach(function(li){
    var s=st.sahneler[+li.getAttribute('data-i')],b=li.querySelector('.kr-ac');if(!s||!b)return;
    var ac=R.acikS===s,m=satirMetni(s),u=kartUyari(s),k=u.join(', '),x=b.querySelector('.kr-ac-u'),mk=b.querySelector('.kr-ac-m'),sk=b.querySelector('.kr-ac-sn');
    li.classList.toggle('kr-kapali',!ac);b.setAttribute('aria-expanded',ac?'true':'false');
    li.querySelectorAll('.kr-so-govde,.kr-sn-k,.kr-so-arac').forEach(function(y){y.hidden=!ac});
    mk.hidden=ac;mk.textContent=m||T('Metin yok','No text');mk.classList.toggle('kr-ac-bos',!m);
    sk.hidden=ac||!VID;if(VID)sk.textContent=sn(s.secs);
    x.hidden=ac||!u.length;
    if(x.getAttribute('data-u')!==k){
      x.setAttribute('data-u',k);x.textContent='';
      if(u.length){x.appendChild(ikon('uyari'));x.appendChild(el('span','kr-ac-ut',u[0]));
        if(u.length>1){var f=el('span',null,'+'+(u.length-1));f.setAttribute('aria-hidden','true');x.appendChild(f);x.appendChild(el('span','sr',', '+u.slice(1).join(', ')))}}
    }
  });
  if(VID)kartIsaret();
}
/* i. kartı açar, önceki kapanır. alan: ekranda yerinde kalacak öğe (yoksa odaktaki). Odak kapanan kartın içindeyse o kartın satır düğmesine geçer */
function kartAc(i,alan){
  var s=st&&st.sahneler[i];if(!s||!katli()||!R.liste||R.acikS===s)return;
  kartDegis(s,alan);
}
function kartDegis(s,alan){
  var li=R.acikS&&R.liste.querySelector('[data-i="'+st.sahneler.indexOf(R.acikS)+'"]'),a=d.activeElement;
  if(li&&a&&li.contains(a)){a=li.querySelector('.kr-ac')||a;a.focus({preventScroll:true})}
  yerTut(alan||a,function(){R.acikS=s;satirlarYaz();R.canliS=s||null;canliTak()});
}
function listeCiz(){
  var ol=R.liste;ol.textContent='';var n=st.sahneler.length,kat=katli();
  if(kat)acikYaz();ol.classList.toggle('kr-katli',kat);
  st.sahneler.forEach(function(s,i){
    var li=el('li','kr-sahne-o');li.setAttribute('data-i',String(i));
    var ust=el('div',VID?'kr-so-ust':'kr-so-ust kr-so-ust-tek');
    /* gkux16: tek görselde satır başı (sıra adı + taşı/sil) yok; grup başlığı "İçerik" yeter */
    if(st.tek)ust.hidden=true;
    ust.appendChild(kat?kartDugme(i):el('span','kr-no',tekil(i)));
    if(VID){
      var sid='kr-'+MOD+'-sn-'+i,sk=el('span','kr-sn-k');var sl=el('label','kr-sn-l',T('Süre','Length'));sl.htmlFor=sid;
      var si=el('input','st-girdi kr-sn');si.type='number';si.id=sid;si.min='1.5';si.max='15';si.step='0.5';si.value=String(s.secs);si.inputMode='decimal';
      si.setAttribute('aria-describedby',sid+'-b');
      var sb=el('span','kr-sn-b',T('sn','s'));sb.id=sid+'-b';
      si.addEventListener('change',function(){var v=kis(si.value);s.secs=v;si.value=String(v);var ks=R.kareler&&R.kareler[i]&&R.kareler[i].querySelector('.kr-kare-sn');if(ks)ks.textContent=sn(v);guncelle();vidSureIsle(true)});
      sk.appendChild(sl);sk.appendChild(si);sk.appendChild(sb);ust.appendChild(sk);
    }
    var ar=el('div','kr-so-arac');
    var yu=dugme('btn-hafif kr-ikon-d','yukari',null,T(tekil(i)+' yukarı taşı','Move '+tekilK(i)+' up'));pasif(yu,i===0);
    var as=dugme('btn-hafif kr-ikon-d','asagi',null,T(tekil(i)+' aşağı taşı','Move '+tekilK(i)+' down'));pasif(as,i===n-1);
    var si2=dugme('btn-hafif kr-ikon-d kr-sil','sil',null,T(tekil(i)+' sil','Delete '+tekilK(i)));pasif(si2,n<=1);
    yu.addEventListener('click',function(){if(!pasifMi(yu))tasi(i,-1,'yukari')});
    as.addEventListener('click',function(){if(!pasifMi(as))tasi(i,1,'asagi')});
    si2.addEventListener('click',function(){if(!pasifMi(si2))sil(i)});
    /* Faz 5 C-2: uçtaki taşı ve tek kalan öğenin sil düğmesi kapalıyken nedeni okunur (sr) ve fareyle görünür (title) */
    ar.appendChild(yu);ar.appendChild(as);ar.appendChild(si2);
    var soN='kr-'+MOD+'-so-'+i;
    [[yu,i===0,'yu',T('Zaten en üstte.','Already at the top.')],[as,i===n-1,'as',T('Zaten en altta.','Already at the bottom.')],[si2,n<=1,'sil',T('Son öğe silinemez; en az bir tane kalmalı.','The last item can’t be deleted; at least one must remain.')]].forEach(function(z){
      if(!z[1])return;var sp=el('span','sr',z[3]);sp.id=soN+'-'+z[2];ar.appendChild(sp);dby(z[0],sp.id,true);var ei=z[0].getAttribute('data-ipucu');z[0].removeAttribute('title');z[0].setAttribute('data-ipucu',(ei?ei+' · ':'')+z[3])});
    ust.appendChild(ar);
    li.appendChild(ust);
    var gv=li;if(kat){gv=el('div','kr-so-govde');gv.id='kr-'+MOD+'-govde-'+i;li.appendChild(gv)}
    gv.appendChild(yaziAlani(i,'m',T('Ekran metni','Screen text'),s.text,UZ_MET,160,2,function(v){s.text=v}));
    gv.appendChild(yaziAlani(i,'a',T('Alt satır','Sub line'),s.sub,UZ_ALT,240,2,function(v){s.sub=v}));
    var gs=gorselSatir(s,i);if(gs)gv.appendChild(gs);
    li.addEventListener('focusin',function(e){
      if(e.target.tagName==='BUTTON'||e.target.tagName==='A')return;
      canliAc(i,e.target);
      if(VID){if(st.oynat&&sahneNo(st.oynat.time)!==i){st.oynat.pause();oynatYaz();sahneyeGit(i)}}
      else if(st.slayt!==i)slaytGit(i);
    });
    ol.appendChild(li);
  });
  pasif(R.ekle,n>=MAXS);
  if(R.ekle){var en='kr-'+MOD+'-dolu';nedenP(en,R.ekle,T('Listede en çok {n} öğe olabilir; yenisini eklemek için birini sil.','The list holds up to {n} items; delete one to add another.').replace('{n}',MAXS),n>=MAXS);dby(R.ekle,en,n>=MAXS)}
  if(R.ekle){R.ekle.removeAttribute('title');if(n>=MAXS)R.ekle.setAttribute('data-ipucu',T('En fazla '+MAXS,'Up to '+MAXS));else R.ekle.removeAttribute('data-ipucu')}
}
function yaziAlani(i,tur,etiket,deger,oneri,max,satir,yaz){
  var k=el('div','kr-yazi'),id='kr-'+MOD+'-'+tur+'-'+i;
  var bas=el('div','kr-yazi-ust');var l=el('label','kr-yazi-l',etiket);l.htmlFor=id;bas.appendChild(l);
  var say=el('span','sayac');say.id=id+'-say';bas.appendChild(say);k.appendChild(bas);
  /* gkux13: kr-ta-oto içeriğe göre büyür (KC field-sizing); desteklemeyen tarayıcıda rows yedeği kalır */
  var ta=el('textarea','st-girdi kr-ta kr-ta-oto');ta.id=id;ta.rows=satir;ta.maxLength=max;ta.value=deger||'';ta.setAttribute('aria-describedby',id+'-say');
  var not=el('p','kr-yazi-not',uzunNot(tur));not.id=id+'-not';not.hidden=true;
  var tz=0;
  ta.addEventListener('input',function(){yaz(ta.value);oneriSayac(ta,say,not,oneri,etiket,true);uzunOzetYaz();
    if(tur==='m'&&R.kareler&&R.kareler[i])R.kareler[i].setAttribute('aria-label',tekil(i)+(ta.value?': '+ta.value.replace(/\*/g,'').slice(0,60):''));
    clearTimeout(tz);tz=setTimeout(function(){guncelle();if(VID&&st&&st.ses&&st.ses.acik)sesOto('metin')},60)});
  if(tur==='m')bas.insertBefore(vurgulaDugme(ta,i),say);
  k.appendChild(ta);k.appendChild(not);oneriSayac(ta,say,not,oneri,etiket,false);
  return k;
}
/* kv2ux6 [sahne 3.1]: yalnız odaktaki sahne kartında canlı küçük resim (Video). Listede tek tuval var (R.canli); hangi karttaysa medya satırındaki
   kareyi örter (KC .kr-canli-var). Sahne nesnesiyle izlenir: taşıma/silme sonrası doğru kartta kalır. Odak listeden çıkınca tuval son kartta durur:
   kaldırmak basılan düğmeyi fare kalkmadan kaydırırdı. Film şeridinin 200 ms beklemesine takılmaz, guncelle içinde hemen çizilir.
   gk2ux6: Görsel'de de var; <1024'te slayt adının yanında (tek görselde kartın başında), en çok 72 px. ≥1024'te tuval yok, kart yine etkin (Vurgula, uzun metin notu) */
/* yerleşim değişirken alan ekranda aynı yerde kalır */
function yerTut(alan,is){
  var y=alan&&alan.getBoundingClientRect().top,f;is();if(!alan)return;
  f=alan.getBoundingClientRect().top-y;if(Math.abs(f)>1)window.scrollBy({top:f,behavior:'instant'});
}
function canliAc(i,alan){
  if(!st)return;var s=st.sahneler[i],e=R.liste.querySelector('.kr-etkin');if(!s||R.canliS===s&&e&&e.getAttribute('data-i')===String(i))return;
  /* önceki kart kısalır, bu kart büyür: tıklanan alan imlecin altından kaymasın */
  yerTut(alan,function(){R.canliS=s;canliTak()});
}
function canliEsik(){canliTak();tasarimCiz()}
function canliTak(){
  if(!st||!R.liste)return;
  var i=R.canliS?st.sahneler.indexOf(R.canliS):-1,cv=R.canli;
  R.liste.querySelectorAll('.kr-etkin,.kr-canli-var').forEach(function(x){x.classList.remove('kr-etkin','kr-canli-var')});
  var li=i<0?null:R.liste.querySelector('[data-i="'+i+'"]'),k=li&&(VID?li.querySelector('.kr-so-medya'):st.tek?li:li.querySelector('.kr-so-ust'));
  if(!k){R.canliS=null;if(cv)cv.remove();return}
  li.classList.add('kr-etkin');
  if(GENIS&&GENIS.matches){if(cv)cv.remove();return}
  if(!cv){cv=R.canli=el('canvas','kr-canli');cv.setAttribute('aria-hidden','true')}
  k.classList.add('kr-canli-var');k.insertBefore(cv,VID?k.querySelector('.kr-gorsel-kucuk,.kr-medya-renk'):k.firstChild);
  canliCiz();
}
/* kenar: uzun kenarın üst sınırı (KC .kr-canli, GC); kutunun oranı tuvalin kendi ölçüsünden gelir */
function canliYaz(cv,i,kenar){
  var a=M.aspects[st.t.aspect]||M.aspects['9:16'];
  boyut(cv,st.t.aspect,kenar*Math.min(1,a[0]/a[1]));
  try{M.drawSlide(cv.getContext('2d'),proje(),i)}catch(e){}
}
function canliCiz(){
  tasarimCiz();
  if(!R.canli||!R.canli.isConnected)return;
  var i=st.sahneler.indexOf(R.canliS);if(i>=0)canliYaz(R.canli,i,VID?92:72);
}
/* Tasarım grubu kapalıyken ya da ≥1024'te tuval görünmez: çizilmez */
function tasarimCiz(){if(R.canliT&&R.canliT.offsetParent&&R.canliT.closest('details').open)canliYaz(R.canliT,st.slayt,120*Math.max(1,tasarimOran()))}
/* 120 px tuvalin boyudur (yatay oranda uzun kenar enidir) */
function tasarimOran(){var a=M.aspects[st.t.aspect]||M.aspects['9:16'];return a[0]/a[1]}
/* kv2ux6 [sahne 3.3]: seçimi (seçim yoksa imleçteki kelimeyi) yıldız arasına alır. İmleç vurguya değiyorsa (yıldızın dış kenarı dahil)
   ya da seçim tek bir vurgunun içindeyse o vurguyu kaldırır; seçim vurgunun dışına taşıyorsa değdiği vurgularla birlikte tek vurgu olur.
   Sonuç: {bas,son,ic} (metnin yeni hâli yerine değişecek aralık) + vurgulu mu; kelime yoksa null. Motor (studyo-motor.js tokenize) yıldız sayısı
   tekse hiçbirini saymaz: eşi olmayan son yıldız burada atılır, yeni çift boşa gitmez */
function vurguHesap(v,b,s){
  var y=[],i;for(i=0;i<v.length;i++)if(v.charAt(i)==='*')y.push(i);
  var tek=y.length%2?y.pop():-1;
  var harf=function(c){return !!c&&!/[\s*]/.test(c)};
  var icinde=function(){for(i=0;i<y.length;i+=2)if(b>=y[i]&&s<=y[i+1]+1)return {bas:y[i],son:y[i+1]+1,ic:v.slice(y[i]+1,y[i+1]),vurgulu:false};return null};
  var h=icinde();if(h)return h;
  if(b===s){while(harf(v.charAt(b-1)))b--;while(harf(v.charAt(s)))s++}
  /* baştaki/sondaki boşluk ve noktalama vurgunun dışında kalır */
  while(b<s&&/[\s*.,;:!?…"“”‘’'()\[\]–—-]/.test(v.charAt(b)))b++;
  while(s>b&&/[\s*.,;:!?…"“”‘’'()\[\]–—-]/.test(v.charAt(s-1)))s--;
  if(b>=s)return null;
  h=icinde();if(h)return h;
  var b0=b,s0=s;for(i=0;i<y.length;i+=2)if(b0<=y[i+1]&&s0>y[i]){b=Math.min(b,y[i]);s=Math.max(s,y[i+1]+1)}
  var k='*'+v.slice(b,s).replace(/\*/g,'')+'*';
  if(tek<0||tek>=b&&tek<s)return {bas:b,son:s,ic:k,vurgulu:true};
  return tek<b?{bas:tek,son:s,ic:v.slice(tek+1,b)+k,vurgulu:true}:{bas:b,son:tek+1,ic:k+v.slice(s,tek),vurgulu:true};
}
function vurgulaDugme(ta,i){
  var b=dugme('btn-hafif kr-vurgula','vurgu',T('Vurgula','Highlight'));b.appendChild(el('span','sr',' · '+tekil(i)));
  /* basınca odak ve seçim metin kutusunda kalır (telefonda klavye kapanmaz) */
  b.addEventListener('mousedown',function(e){e.preventDefault()});
  /* imleç vurgulu bölümdeyse düğme basılı görünür: aynı düğme vurguyu kaldırır */
  var yaz=function(){var h=vurguHesap(ta.value,ta.selectionStart,ta.selectionEnd);b.setAttribute('aria-pressed',h&&!h.vurgulu?'true':'false')};
  b.setAttribute('aria-pressed','false');['focus','select','keyup','click','input'].forEach(function(o){ta.addEventListener(o,yaz)});
  b.addEventListener('click',function(){
    var h=vurguHesap(ta.value,ta.selectionStart,ta.selectionEnd);
    if(!h){S.durum(T('Önce vurgulanacak kelimeyi seç.','Select the word to highlight first.'));ta.focus();return}
    if(ta.value.length-(h.son-h.bas)+h.ic.length>ta.maxLength){S.durum(T('Vurgu için yer kalmadı; metni biraz kısalt.','No room left for the highlight; shorten the text a little.'));ta.focus();return}
    ta.focus();ta.setSelectionRange(h.bas,h.son);
    /* insertText: Ctrl/⌘+Z geri alır ve input olayını kendi doğurur; yoksa aynı iş elle */
    var ok=false;try{ok=d.execCommand('insertText',false,h.ic)}catch(e){}
    if(!ok){ta.setRangeText(h.ic,h.bas,h.son,'end');ta.dispatchEvent(new Event('input',{bubbles:true}))}
    /* aynı kelime seçili kalır: ikinci basış geri alır */
    var x=h.vurgulu?ta.value.indexOf('*',h.bas)+1:h.bas,u=h.ic.replace(/\*/g,'').length;
    if(h.vurgulu)u=ta.value.indexOf('*',x)-x;ta.setSelectionRange(x,x+u);yaz();
    var m=ta.value.slice(x,x+u);S.durum(h.vurgulu?T('“'+m+'” vurgulandı.','“'+m+'” highlighted.'):T('“'+m+'” vurgusu kaldırıldı.','“'+m+'” no longer highlighted.'));
  });
  return b;
}

/* ---- Pexels görselleri (isteğe bağlı; kullanıcı seçmeden hiçbir sahneye görsel eklenmez) ----
   A9b: Pexels yalnız Pro/Enterprise. Quota plan anon|basic dediyse ya da /gen/stock 403 plan döndüyse seçici açılmaz,
   satırda kilit durumu çıkar ("Pro'da var" + kısa açıklama + planlar bağlantısı). Plan bilinmiyorsa (eski worker) eski davranış.
   25.11: Demo/Basic'te ömür boyu 1 deneme görseli (kota stock_trial {limit,used}). Hak varken stock true gelir, seçici açılır;
   fotoğraf seçilince önce POST /gen/stock/use (S.stokKullan) — yalnız ok gelirse sahneye eklenir. Hak bitince kilit
   "Deneme görseli kullanıldı — Pro’da sınırsız" der. */
var PX='https://www.pexels.com',SK=null,STOK_ONB={};
function stokVar(){return !!(S.D&&S.D.stock===true)}
function stokKilit(){var D=S.D||{};return !stokVar()&&(D.stokKilit===true||D.plan==='anon'||D.plan==='basic'||D.plan==='demo')}
/* deneme durumu: 'var' (kalan hak, seçici açık) · 'bitti' (hak kullanıldı) · '' (Pro/Enterprise/anon ya da eski worker) */
function denemeDurum(){var t=S.D&&S.D.stokDeneme;if(!t||!(t.limit>0))return '';return t.used>=t.limit?'bitti':stokVar()?'var':''}
function denemeKalan(){var t=S.D&&S.D.stokDeneme;return t?Math.max(0,t.limit-t.used):0}
var DENEME_BITTI=T('Deneme görseli kullanıldı — Pro’da sınırsız','Trial image used — unlimited on Pro');
/* Faz 4: kilitli seçenekte tek yükseltme çağrısı, plan adı ve fiyatıyla (/fiyatlar ve /en/pricing ile aynı; studyo-fiyat-uyum.test.mjs denetler) */
var PRO_CAGRI=T('Pro’ya geç · 3.299 TL/ay, KDV dahil','Upgrade to Pro · $79/mo, VAT included'),PRO_BAG=(EN?'/en/pricing':'/fiyatlar')+'#pl-pro';
function kilitSatir(i){
  var k=el('div','kr-so-gorsel kr-gorsel-kilit'),id='kr-kilit-'+MOD+'-'+i,bt=denemeDurum()==='bitti';
  var r=el('span','kr-pro-rozet');r.appendChild(ikon('kilit'));r.appendChild(el('span',null,T('Pro’da var','In Pro')));k.appendChild(r);
  var m=el('span','ipucu kr-gorsel-ipucu',bt?DENEME_BITTI+'.':(VID?T('Sahnelere Pexels fotoğrafı ekleme Pro ve Enterprise planlarında.','Adding Pexels photos to scenes comes with the Pro and Enterprise plans.'):T('Slaytlara Pexels fotoğrafı ekleme Pro ve Enterprise planlarında.','Adding Pexels photos to slides comes with the Pro and Enterprise plans.')));m.id=id;k.appendChild(m);
  var a=el('a','kr-kilit-bag',PRO_CAGRI);a.href=PRO_BAG;a.setAttribute('aria-describedby',id);k.appendChild(a);
  return k;
}
/* yalnız önizlemede görünen kaynak sayılır: klibi olan sahnenin fotoğrafı (klip öne geçer) atlanır */
function kaynakAdlari(){var a=[];st.sahneler.forEach(function(s){var n=!(s.video&&s.video.hazir)&&s.gorsel&&s.gorsel.photographer;if(n&&a.indexOf(n)<0)a.push(n)});return a}
function kaynakVidAdlari(){var a=[];st.sahneler.forEach(function(s){var n=s.video&&s.video.hazir&&(s.video.user||'Pexels');if(n&&a.indexOf(n)<0)a.push(n)});return a}
function kaynakMetni(){
  var a=kaynakAdlari(),v=kaynakVidAdlari(),p=[];
  if(a.length)p.push(EN?(a.length===1?'Photo by ':'Photos by ')+a.join(', ')+' on Pexels':(a.length===1?'Fotoğraf: ':'Fotoğraflar: ')+a.join(', ')+' (Pexels)');
  if(v.length)p.push(EN?(v.length===1?'Video by ':'Videos by ')+v.join(', ')+' on Pexels':(v.length===1?'Video: ':'Videolar: ')+v.join(', ')+' (Pexels)');
  return p.join(' · ');
}
function kaynakYaz(){if(!R.kaynak||!st)return;var m=kaynakMetni();R.kaynak.hidden=!m;R.kaynakMetin.textContent=m;kaynakBak()}
function kaynakBak(){if(typeof KE.kaynakDurum==='function')KE.kaynakDurum()}
function dis(a,href,metin){a.href=href;a.target='_blank';a.rel='noopener noreferrer';a.textContent=metin;return a}
function kunye(g){
  if(g&&g.kaynak==='varlik')return el('p','kr-gorsel-kunye',g.alt||T('Kütüphanendeki görsel','Image from your library'));
  var p=el('p','kr-gorsel-kunye');
  if(EN){p.appendChild(d.createTextNode('Photo by '));p.appendChild(dis(el('a'),g.photographer_url||g.url||PX,g.photographer||'Pexels'));p.appendChild(d.createTextNode(' on '));p.appendChild(dis(el('a'),g.url||PX,'Pexels'))}
  else{p.appendChild(d.createTextNode('Fotoğraf: '));p.appendChild(dis(el('a'),g.photographer_url||g.url||PX,g.photographer||'Pexels'));p.appendChild(d.createTextNode(' / '));p.appendChild(dis(el('a'),g.url||PX,'Pexels'))}
  return p;
}
/* kv2ux6 [sahne 9.1]: Video'nun sahne satırında künye tek satır: tür ("Fotoğraf"/"Video") üstündeki satırda zaten yazar, burada ad / Pexels kalır.
   İki bağlantı da durur; uzun adda ad kısalır, Pexels görünür kalır (KC .kr-kunye-tek). Pencere ve Görsel uzun künyeyi kullanır */
function satirKunye(ad,adUrl,url){
  var p=el('p','kr-gorsel-kunye kr-kunye-tek');
  if(ad&&ad!=='Pexels'){p.appendChild(dis(el('a','kr-kunye-ad'),adUrl||url||PX,ad));p.appendChild(el('span','kr-kunye-ara','/'))}
  p.appendChild(dis(el('a','kr-kunye-px'),url||PX,'Pexels'));
  return p;
}
/* C2 klip künyesi: TR "Video: <x> / Pexels", EN "Video by <x> on Pexels"; ad videonun sahibine, Pexels videonun sayfasına */
function vidKunye(v){
  var p=el('p','kr-gorsel-kunye');
  if(EN){p.appendChild(d.createTextNode('Video by '));p.appendChild(dis(el('a'),v.user_url||v.url||PX,v.user||'Pexels'));p.appendChild(d.createTextNode(' on '));p.appendChild(dis(el('a'),v.url||PX,'Pexels'))}
  else{p.appendChild(d.createTextNode('Video: '));p.appendChild(dis(el('a'),v.user_url||v.url||PX,v.user||'Pexels'));p.appendChild(d.createTextNode(' / '));p.appendChild(dis(el('a'),v.url||PX,'Pexels'))}
  return p;
}
function videoSatir(s,i){
  var v=s.video,k=el('div','kr-so-gorsel kr-so-gorsel-var kr-so-video');
  if(v.poster){var im=el('img','kr-gorsel-kucuk');im.src=v.poster;im.alt='';im.width=44;im.height=44;im.decoding='async';k.appendChild(im)}
  else k.appendChild(ikon('oynat','ikon-dolu'));
  var kn=vidKunye(v);k.appendChild(kn);
  /* klip sahneden belirgin kısa: başa sarar. İpucu künyenin içinde (ayrı ızgara hücresi açmaz) */
  s.vkisa=vidSureSinif(v,s)>=2;
  if(s.vkisa){kn.appendChild(el('br'));kn.appendChild(el('span','kr-video-kisa',T('Video sahneden kısa, başa sarar. Daha uzun bir klip seç ya da sahne süresini kısalt.','This clip is shorter than the scene, so it loops. Pick a longer clip or shorten the scene.')))}
  var ar=el('div','kr-gorsel-arac');
  /* E5: elle değiştirme (seçici Video sekmesiyle açılır) ve aynı aramanın sıradaki klibi */
  if(stokVar()){
    var dg=dugme('btn-hafif kr-gorsel-degis','resim',T('Değiştir','Change'));dg.appendChild(el('span','sr',' · '+tekil(i)));dg.setAttribute('aria-haspopup','dialog');
    dg.addEventListener('click',function(){alakasizKapat();secici(i,dg,'video')});ar.appendChild(dg);
  }
  var o=st.oto;if(o&&o.videolar&&o.videolar.length>1&&S.stokDurum&&S.stokDurum()==='acik')ar.appendChild(baskaVideo(s,i));
  var kl=dugme('btn-hafif kr-gorsel-kaldir','kapat',T('Kaldır','Remove'));kl.appendChild(el('span','sr',' · '+tekil(i)));
  kl.addEventListener('click',function(){
    var x=st.sahneler[i];if(!x||!x.video)return;
    vidBirak(x.video.el);x.video=null;x.vbekleyen=null;x.elle=true;
    if(stokVar())gorselYenile(i,'.kr-gorsel-ekle,.kr-gorsel-kaldir');else gorselTumu(i);guncelle();
    S.durum(T(tekil(i)+' videosu kaldırıldı.',tekil(i)+' video removed.'));
  });
  ar.appendChild(kl);k.appendChild(ar);alakasizEkle(k,i);
  return k;
}
/* E5: "Alakasız mı?" notu — otomatik eklenen medyanın ilk sahnesinde bir kez; kapatınca (ya da Değiştir/Başka'ya basınca) bir daha çıkmaz */
var ALAKA_K='smc-alakasiz-not';
function alakasizGoruldu(){try{return localStorage.getItem(ALAKA_K)==='1'}catch(e){return false}}
function alakasizKapat(){try{localStorage.setItem(ALAKA_K,'1')}catch(e){}var n=R.liste&&R.liste.querySelector('.kr-alakasiz');if(n)n.remove()}
function alakasizEkle(k,i){
  if(!VID||!st||alakasizGoruldu())return;
  var ilk=-1;for(var j=0;j<st.sahneler.length;j++){var x=st.sahneler[j];if(x.oto&&(x.video||x.gorsel)){ilk=j;break}}
  if(ilk!==i)return;
  /* tek not: klipler sırasız yüklenir, daha önce başka satıra konmuş not kalmasın */
  var es=R.liste&&R.liste.querySelector('.kr-alakasiz');if(es)es.remove();
  /* kv2ux6 [sahne 9.2]: nötr bilgi kutusu, eylemi içinde ("Medyayı değiştir" pencereyi bu sahnede açar) */
  var n=el('div','ck-uyari kr-alakasiz');n.setAttribute('role','note');n.appendChild(el('span','kr-alakasiz-m',T('Alakasız mı?','Not a fit?')));
  var g=dugme('btn-cizgi kr-alakasiz-git',null,T('Medyayı değiştir','Swap media'));g.appendChild(el('span','sr',' · '+tekil(i)));g.setAttribute('aria-haspopup','dialog');g.setAttribute('aria-controls','kr-degis');
  g.addEventListener('click',function(){var f=k.querySelector('.kr-gorsel-degis');alakasizKapat();degisAc(i,f)});n.appendChild(g);
  var b=dugme('btn-hafif kr-ikon-d','kapat',null,T('Notu kapat','Dismiss note'));b.addEventListener('click',function(){var li=b.closest('li,[data-i]');alakasizKapat();var f=li&&li.querySelector('.kr-gorsel-degis');if(f)f.focus()});
  n.appendChild(b);k.insertBefore(n,k.firstChild);
}
/* kilit satırı tek: görselsiz ilk sahnede (deneme görseli 1. sahnedeyse 2. sahne neden eklenemediğini söyler) */
function ilkBos(){for(var k=0;k<st.sahneler.length;k++)if(!st.sahneler[k].gorsel)return k;return -1}
/* 25.11: deneme görseli kullanıldıysa kilit satırından sonraki görselsiz kartlarda/sahnelerde kısa not (bağlantı yalnız kilit satırında, tekrarlanmaz) */
function kisaKilit(){
  var k=el('div','kr-so-gorsel kr-gorsel-kisa');k.appendChild(ikon('kilit'));
  k.appendChild(el('span','ipucu',VID?T('Diğer sahnelere görsel Pro planda.','Images for other scenes on Pro.'):T('Diğer slaytlara görsel Pro planda.','Images for other slides on Pro.')));
  return k;
}
/* K3: karuselde kütüphane düğmesi + silinmiş dosya uyarısı; bayrak kapalı ve uyarı yokken satır gorselSatir0 ile aynen */
function gorselSatir(s,i){
  var k=gorselSatir0(s,i);
  if(VID||s.video&&s.video.hazir)return k;
  var yok=!s.gorsel&&!s.bekleyen&&!!s.varlikYok,ka=kutAcik();
  if(!yok&&!ka)return k;
  /* Görselsiz seçildiyse (stok açıkken) satır yine yok; stok kapalı planda kütüphane düğmesi tek başına görünür */
  if(!k){if(!yok&&GS&&stokVar()&&gTercih()==='yok')return null;k=el('div','kr-so-gorsel')}
  if(yok){var p=el('p','kr-varlik-yok-sat',kutYokMetni());k.insertBefore(p,k.firstChild)}
  if(ka){
    var b=kutDugme(i,'btn-cizgi'),ar=k.querySelector('.kr-gorsel-arac'),kl=ar&&ar.querySelector('.kr-gorsel-kaldir'),ek=k.querySelector('.kr-gorsel-ekle');
    if(kl)ar.insertBefore(b,kl);else if(ek)ek.parentNode.insertBefore(b,ek.nextSibling);else k.appendChild(b);
  }
  return k;
}
function gorselSatir0(s,i){
  if(VID)return medyaSatir(s,i);
  if(s.video&&s.video.hazir)return videoSatir(s,i);
  if(!s.gorsel&&stokKilit()){if(!GS||i===ilkBos())return kilitSatir(i);return denemeDurum()==='bitti'?kisaKilit():null}
  if(!s.gorsel&&!stokVar())return null;
  if(!s.gorsel&&gTercih()==='yok')return null;
  var k=el('div','kr-so-gorsel');
  if(!s.gorsel){
    var mv=vidSekmeVar();
    var b=dugme('btn-cizgi kr-gorsel-ekle','resim',mv?T('Medya ekle','Add media'):T('Görsel ekle','Add image'));
    b.appendChild(el('span','sr',T(' · '+tekil(i),' · '+tekil(i))));
    b.setAttribute('aria-haspopup','dialog');
    b.addEventListener('click',function(){secici(i,b)});
    k.appendChild(b);k.appendChild(el('span','ipucu kr-gorsel-ipucu',mv?T('İsteğe bağlı · Pexels video ve fotoğrafları','Optional · videos and photos from Pexels'):T('İsteğe bağlı · Pexels fotoğrafları','Optional · photos from Pexels')));
    return k;
  }
  var g=s.gorsel;k.classList.add('kr-so-gorsel-var');
  var im=el('img','kr-gorsel-kucuk');im.src=g.thumb;im.alt=g.alt||'';im.width=44;im.height=44;im.decoding='async';k.appendChild(im);
  k.appendChild(kunye(g));
  var ar=el('div','kr-gorsel-arac');
  var dg=dugme('btn-hafif kr-gorsel-degis','resim',T('Değiştir','Change'));dg.appendChild(el('span','sr',' · '+tekil(i)));dg.setAttribute('aria-haspopup','dialog');
  dg.addEventListener('click',function(){alakasizKapat();secici(i,dg,'foto')});
  var kl=dugme('btn-hafif kr-gorsel-kaldir','kapat',T('Kaldır','Remove'));kl.appendChild(el('span','sr',' · '+tekil(i)));
  kl.addEventListener('click',function(){
    yerelBirak(st.sahneler[i]);st.sahneler[i].gorsel=null;st.sahneler[i].bekleyen=null;st.sahneler[i].elle=true;if(stokVar())gorselYenile(i,'.kr-gorsel-ekle');else gorselTumu(i);guncelle();
    S.durum(tekMi()?T('Arka plan görseli kaldırıldı.','Background image removed.'):T(tekil(i)+' görseli kaldırıldı.',tekil(i)+' image removed.'));
  });
  /* deneme görseli kullanıldıysa değiştirme yok (yeni fotoğraf yeni hak ister); kaldırma serbest */
  if(stokVar())ar.appendChild(dg);
  /* Pro: otomatik aramanın listesinden sıradaki fotoğraf (çağrı yok); deneme planında yok */
  var o=st.oto;if(o&&o.fotolar&&o.fotolar.length>1&&S.stokDurum&&S.stokDurum()==='acik')ar.appendChild(baskaDugme(s,i));
  ar.appendChild(kl);k.appendChild(ar);alakasizEkle(k,i);
  return k;
}
/* ---- 27.11: Medyayı değiştir penceresi (yalnız video) ----
   Sahne listesindeki satır içi medya düzenlemesinin yerini alır. Tam ekran <dialog> (mobilde tam boy sayfa): üstte sahne şeridi
   (küçük resim + no + kısa metin + ✓), ortada büyük önizleme (yalnız M.drawSlide; oynatma yok), yanda seçenekler:
   stok ara (mevcut seçici, ön değer sahnenin anahtar kelimeleri) · kendi dosyan (yalnız bu sekmede) · görselsiz (renk) · beğendim.
   ←/→ ve Önceki/Sonraki sahne değiştirir; Esc, Kapat, Bitti ve tarayıcının Geri tuşu kapatır; odak açan düğmeye döner. */
var DG=null,DG_T=0,YEREL_N=0;
function medyaTur(s){return s.video&&s.video.hazir?'video':s.gorsel?(s.gorsel.kaynak==='varlik'?'varlik':s.gorsel.yerel?'yerel':'foto'):(s.bekleyen||s.vbekleyen)?'bekle':s.varlikYok?'silik':'yok'}
function medyaAd(t){return t==='video'?T('Video','Video'):t==='foto'?T('Fotoğraf','Photo'):t==='yerel'?T('Kendi dosyan','Your file'):t==='varlik'?T('Kütüphanenden','From your library'):t==='silik'?kutYokMetni():t==='bekle'?T('Yükleniyor…','Loading…'):T('Görselsiz (renk)','No media (color)')}
/* kvux10 (AK-E1): görselsiz sahnenin karesi videodaki zeminin renginde (seçilen palet ya da şablonun varsayılanı); CSP uyumlu CSS değişkeni.
   Kart şablonu tuvali vurgu rengiyle boyar (palet zemini yalnız ortadaki kartta), kare de vurgu renginde. Palet ya da şablon değişince guncelle
   satırları yeniden kurmadan kareleri tazeler */
function medyaRenk(sw){var p=bul(M.palettes,paletId());if(p)sw.style.setProperty('--kr-renk',st.t.template==='kart'?p.accent:p.bg)}
function medyaRenkTazele(){if(VID&&R.liste)R.liste.querySelectorAll('.kr-so-medya[data-tur="yok"] .kr-medya-renk').forEach(function(sw){medyaRenk(sw)})}
/* sahne listesinde tek satır: küçük resim (ya da renk) + tür + künye + "Medya ekle" / "Değiştir" (pencereyi o sahnede açar) */
function medyaSatir(s,i){
  var t=medyaTur(s),k=el('div','kr-so-gorsel kr-so-medya'+(t==='yok'||t==='bekle'||t==='silik'?'':' kr-so-gorsel-var'));k.setAttribute('data-tur',t);
  var u=t==='video'?s.video.poster:(t==='foto'||t==='yerel'||t==='varlik')?s.gorsel.thumb:'';
  if(u){var im=el('img','kr-gorsel-kucuk');im.src=u;im.alt='';im.width=44;im.height=44;im.decoding='async';k.appendChild(im)}
  else{var sw=el('span','kr-medya-renk'+(t==='silik'?' kr-varlik-yok':''));sw.setAttribute('aria-hidden','true');if(t==='video')sw.appendChild(ikon('video'));else if(t==='silik')sw.appendChild(ikon('resim'));else if(t==='yok')medyaRenk(sw);k.appendChild(sw)}
  var bl=el('div','kr-medya-bilgi');bl.appendChild(el('span','kr-medya-tur',medyaAd(t)));
  if(t==='video')bl.appendChild(satirKunye(s.video.user,s.video.user_url,s.video.url));else if(t==='foto')bl.appendChild(satirKunye(s.gorsel.photographer,s.gorsel.photographer_url,s.gorsel.url));else if(t==='varlik')bl.appendChild(kunye(s.gorsel));
  /* klip sahneden belirgin kısa: başa sarar. İpucu künyenin kardeşi (künye tek satır + üç nokta; içine konursa kesilir) */
  s.vkisa=t==='video'&&vidSureSinif(s.video,s)>=2;
  if(s.vkisa)bl.appendChild(el('span','kr-video-kisa',T('Video sahneden kısa, başa sarar. Daha uzun bir klip seç ya da sahne süresini kısalt.','This clip is shorter than the scene, so it loops. Pick a longer clip or shorten the scene.')));
  k.appendChild(bl);
  if(kutAcik())k.appendChild(kutDugme(i));
  var b=dugme('btn-hafif kr-gorsel-degis','resim',t==='yok'||t==='silik'?T('Medya ekle','Add media'):T('Değiştir','Swap'));b.appendChild(el('span','sr',' · '+tekil(i)));b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-controls','kr-degis');
  b.addEventListener('click',function(){alakasizKapat();degisAc(i,b)});k.appendChild(b);
  alakasizEkle(k,i);
  return k;
}
/* seçiciden dönüşte odak: pencere açıksa pencerenin stok düğmesi, değilse sahne satırı */
function odakHedef(i){
  if(DG&&DG.dlg.open){degisYaz();return DG.sec.querySelector('[data-dg="stok"],.kr-kilit-bag')||DG.h}
  kartAc(i);var li=R.liste&&R.liste.querySelector('[data-i="'+i+'"]');return li&&(li.querySelector('.kr-gorsel-degis')||li.querySelector('.kr-gorsel-kaldir'));
}
/* tüm görsel satırları; i verilirse odak o satırın eklemesine/kilit bağlantısına (yoksa metnine) */
function gorselTumu(i){
  if(!st||!R.liste)return;st.sahneler.forEach(function(s,k){gorselYenile(k)});if(i==null)return;
  kartAc(i);var li=R.liste.querySelector('[data-i="'+i+'"]'),b=li&&(li.querySelector('.kr-gorsel-ekle,.kr-kilit-bag')||li.querySelector('textarea'));if(b)b.focus();
}
function gorselYenile(i,odak){
  var li=R.liste&&R.liste.querySelector('[data-i="'+i+'"]');if(!li)return;
  var sx=st.sahneler[i];if(sx&&sx.varlikYok&&(sx.gorsel||sx.video&&sx.video.hazir))delete sx.varlikYok;
  var es=li.querySelector('.kr-so-gorsel'),y=gorselSatir(sx,i);
  if(es&&y)es.parentNode.replaceChild(y,es);else if(es)es.remove();else if(y)(li.querySelector('.kr-so-govde')||li).appendChild(y);
  satirlarYaz();if(odak)kartAc(i);
  if(R.canliS===sx)canliTak();
  if(odak&&y){var b=y.querySelector(odak);if(b)b.focus()}
  if(DG&&DG.dlg.open)degisZamanla();
  brifTazele();
}
/* arama kutusunun ön değeri: konu (yoksa başlık, yoksa slayt metni); vurgu yıldızları atılır, 100 karaktere sözcük sınırında kısaltılır */
function aramaMetni(v){
  var t=String(v||'').replace(/\*/g,'').replace(/\s+/g,' ').trim();if(t.length<=100)return t;
  t=t.slice(0,100);var b=t.lastIndexOf(' ');return(b>40?t.slice(0,b):t).replace(/[\s.,;:!?…\-–—]+$/,'');
}
/* giriş sayfası; bu modülün sayfalarından (görsel/video, TR/EN) ?r= ile geri dönülür (kabuktaki hesapYol ile aynı biçim) */
/* Ayarlar sayfası (e-posta doğrulamasını yeniden gönderme burada; seo-analiz/chatbot HESAP ile aynı) */
function hesapYolu(){return EN?'/en/hesap/settings':'/hesap/ayarlar'}
/* dalga3d: adresteki ?taslak= kimliği dönüş yoluna girer (kabuk hesapYol ile aynı biçim) */
function girisYol(){var y=location.pathname.replace(/\.html$/,''),b=EN?'/en/hesap/login':'/hesap/giris',t='';
  try{var q=new URLSearchParams(location.search);t=(q.get('taslak')||q.get('draft')||'').trim()}catch(e){}
  return /^\/(en\/)?(video|gorsel|visual)$/.test(y)?b+'?r='+encodeURIComponent(y+(/^[1-9]\d{0,14}$/.test(t)?'?taslak='+t:'')):b}
function stokYonu(){var a=st.t.aspect;return a==='16:9'?'landscape':a==='1:1'?'square':'portrait'}
/* Faz 11: stok ızgarası burada kalır (seçici kurgu-degis.js'te; tıklama/odak o modüle gider) */
function stokTik(fn,a,b){var m=degisM();if(m)m[fn](a,b)}
function izgaraYaz(ilkYeni,ekle){
  var x=SK;x.izgara.removeAttribute('aria-busy');if(!ekle)x.izgara.textContent='';
  x.izgara.setAttribute('data-yon',stokYonu());
  x.sonuc.slice(ilkYeni).forEach(function(p,k){
    var j=ilkYeni+k,b=el('button','kr-stok-foto');b.type='button';b.tabIndex=-1;
    if(x.tur==='video'){
      var vu=String(p.user||'Pexels'),du=+(p.duration||p.dur)||0,ss=st.sahneler[x.i],rz=[],rm='';
      /* uyum rozetleri: belirgin kırpılacak, sahneden kısa (başa sarar), başka sahnede kullanılıyor. Metin aria-label'a da eklenir */
      if(vidKirpilir(p,st.t.aspect))rz.push([T('Kırpılır','Cropped'),1]);
      if(ss&&vidSureSinif(p,ss)>=2)rz.push([T('Sahneden kısa','Shorter than scene'),1]);
      if(st.sahneler.some(function(y,n){return n!==x.i&&!!y.video&&String(y.video.id)===String(p.id)})){rz.push([T('Kullanılıyor','In use'),0]);b.className+=' kr-stok-kullanimda'}
      rz.forEach(function(r){rm+=' · '+r[0]});
      b.setAttribute('aria-label',T('Video · '+sure(du)+' · '+vu,'Video · '+sure(du)+' · by '+vu)+rm);
      var vi=el('img');vi.alt='';vi.loading='lazy';vi.decoding='async';if(pxSrc(p.poster))vi.src=p.poster;b.appendChild(vi);
      if(du>0){var sr=el('span','kr-stok-sure',sure(du));sr.setAttribute('aria-hidden','true');b.appendChild(sr)}
      if(rz.length){var rk=el('span','kr-stok-rozetler');rk.setAttribute('aria-hidden','true');rz.forEach(function(r){rk.appendChild(el('span','kr-stok-rozet'+(r[1]?' kr-stok-rozet-uyari':''),r[0]))});b.appendChild(rk)}
      b.appendChild(el('span','kr-stok-ad',vu));
      b.addEventListener('click',function(){vidSec(p,b)});
      x.izgara.appendChild(b);return;
    }
    var ad=String(p.photographer||'Pexels'),alt=String(p.alt||'').trim();
    b.setAttribute('aria-label',(alt||T('Fotoğraf','Photo'))+T(' · Fotoğraf: '+ad,' · Photo by '+ad));
    var im=el('img');im.alt='';im.loading='lazy';im.decoding='async';im.src=(p.src&&(p.src.medium||p.src.large))||'';b.appendChild(im);
    b.appendChild(el('span','kr-stok-ad',ad));
    b.addEventListener('click',function(){stokTik('sec',p,b)});
    x.izgara.appendChild(b);void j;
  });
  var bt=Array.prototype.slice.call(x.izgara.querySelectorAll('.kr-stok-foto'));
  var akt=bt.filter(function(z){return z.tabIndex===0})[0];
  if(!akt&&bt.length)bt[0].tabIndex=0;
  if(ekle&&bt[ilkYeni])stokTik('odakla',bt,ilkYeni);
}
/* E5: seçicide video seçimi — klip açılır (CORS/bozuk ise eklenmez), sahneye konur, elle seçildi sayılır */
function vidSec(v,b){
  var x=SK,i=x.i,s=st&&st.sahneler[i];if(!s||b.getAttribute('aria-busy')==='true')return;
  b.setAttribute('aria-busy','true');b.classList.add('kr-stok-yukleniyor');x.durum.textContent=T('Video yükleniyor…','Loading the video…');
  var sira=x.sira;
  vidAc(v.src,function(ve){
    b.removeAttribute('aria-busy');b.classList.remove('kr-stok-yukleniyor');
    if(sira!==x.sira||!st||st.sahneler[i]!==s){vidBirak(ve);return}
    if(!ve){var m=T('Bu video yüklenemedi; başka birini seç.','This video couldn’t load; pick another one.');x.durum.textContent=m;S.toast(m);return}
    yerelBirak(s);s.gorsel=null;s.bekleyen=null;s.vbekleyen=null;s.elle=true;s.oto=false;vidKoy(s,v,ve);
    x.odak=null;x.odak=odakHedef(i);
    x.kapat();guncelle();sahneyeGit(i);
    S.durum(T(tekil(i)+' için video eklendi. Video: '+(v.user||'Pexels')+' (Pexels).','Video added to '+tekilK(i)+'. Video by '+(v.user||'Pexels')+' on Pexels.'));
  });
}
/* Faz 11: arama isteği (oran + sahne süresi; önbellek anahtarında oran var, süre yok) burada; arama arayüzü kurgu-degis.js'te */
function stokIstek(x,qq,sayfa,lg){
  var vid=x.tur==='video',yon=stokYonu(),asp=vid?st.t.aspect:'',ss=vid?st.sahneler[x.i]:null,sv=ss?vidSnParam(ss.secs):'';
  var an=(vid?'v|'+asp+'|':'')+qq.toLocaleLowerCase(EN?'en':'tr')+'|'+yon+'|'+sayfa+'|'+lg;
  return {an:an,qs:(vid?'type=video&':'')+'q='+encodeURIComponent(qq)+'&orientation='+yon+(vid?'&aspect='+encodeURIComponent(asp)+(sv?'&secs='+sv:''):'')+'&page='+sayfa+'&lang='+lg};
}
/* Faz 11: seslendirme sahneyi uzatınca süre kutusu + kare etiketi + video süre denetimi (kurgu-ses-ui.js çağırır) */
function sesSureUzat(x,i,hd){
  if(hd!==x.s.secs){x.s.secs=hd;var gi=R.liste&&R.liste.querySelector('#kr-'+MOD+'-sn-'+i);if(gi)gi.value=String(hd);var ks=R.kareler&&R.kareler[i]&&R.kareler[i].querySelector('.kr-kare-sn');if(ks)ks.textContent=sn(hd);vidSureBak()}
}
function stokHata(e){
  var k=e&&e.kod;
  if(k==='not_ready')return T('Görsel arama şu an kullanılamıyor.','Image search isn’t available right now.');
  if(k==='login_required')return T('Görsel aramak için giriş yap.','Sign in to search images.');
  if(k==='email_unverified')return DOGRULA;
  if(k==='plan')return e.trial_used?DENEME_BITTI+'.':T('Görsel arama Pro ve Enterprise planlarında var.','Image search comes with the Pro and Enterprise plans.');
  if(k==='limit'&&e.per==='hour')return T('Bu saatlik görsel arama sınırı doldu; biraz sonra yeniden dene.','This hour’s image search limit is reached; try again a little later.');
  if(k==='limit')return e.scope==='global'?T('Görsel arama bugün çok yoğun. Biraz sonra yeniden dene.','Image search is very busy today. Try again a little later.'):T('Bugünkü görsel arama hakkın doldu; yarın yenilenir.','You’ve used today’s image searches; they renew tomorrow.');
  if(k==='bad_input')return T('Aramayı 1 ile 100 karakter arasında yaz.','Keep the search between 1 and 100 characters.');
  return T('Görseller yüklenemedi. Bağlantını kontrol edip yeniden dene.','Couldn’t load images. Check your connection and try again.');
}
/* stok seçici araması / ızgara / video seçimi Faz 11'de tembel kurgu-degis.js'e taşındı */
/* kota yanıtı stock bilgisini getirir; durum değişince yalnız görsel satırları yeniden çizilir (yazılan metne dokunulmaz).
   zorla: satır içeriği değişti (görsel eklendi/kaldırıldı), durum aynı olsa da satırlar yeniden çizilir */
var sonStok=null;
function stokYayin(zorla){
  gYaz();
  var v=stokVar()?'acik':stokKilit()?'kilit':'yok';if(v===sonStok&&!zorla)return;sonStok=v;
  if(v!=='acik'&&SK&&SK.dlg.open){/* açık seçici hatayı gösterir; kapatınca satırlar güncellenir */}
  gorselTumu();
}
d.addEventListener('studyo:hak',function(){gHak=true;stokYayin();var s=sesHakBilgi();if(s&&s.kalan>0)KS.SES.hakYok=false;if(st&&R.sesAc)sesYaz()});

/* ---- 25.11: Görselli otomatik doldurma (OTO) ----
   Taslak hazır olunca (Görselli + stok 'acik' ya da 'deneme') konuyla tek S.stokOtomatik araması; liste sayfada tutulur
   (deneme bitince durum kilit olur, yeniden arama yapılamaz). Pro: görselsiz ve elle dokunulmamış her karta/sahneye sırayla
   farklı fotoğraf. Deneme: yalnız ilk karta/sahneye 1 fotoğraf — önce yüklenir, sonra S.stokHarca; ok gelirse eklenir.
   Elle seçim/kaldırma (s.elle) kazanır. Yeni taslak (kur) eski işi iptal eder. Sonuç seçicinin önbelleğine de yazılır. */
var OTO=null;
function otoDur(){var o=OTO;OTO=null;if(o&&o.ac){try{o.ac.abort()}catch(e){}o.ac=null}}
function otoGecerli(o){return !!o&&OTO===o&&!!st&&st===o.st}
function gorselNesne(p,im){
  var u=p.src&&(p.src.large2x||p.src.large||p.src.medium)||'';
  return {img:im,id:p.id,photographer:String(p.photographer||''),photographer_url:p.photographer_url||'',url:p.url||PX,alt:String(p.alt||''),thumb:(p.src&&p.src.medium)||u,src:u,w:+p.width||0,h:+p.height||0};
}
function kartAd(n){return VID?T(n+' sahneye',n+(n===1?' scene':' scenes')):T(n+' slayta',n+(n===1?' slide':' slides'))}
function otoYukMetni(o){return o.tek?T('Deneme görseli ekleniyor…','Adding the trial image…'):T('Görseller ekleniyor…','Adding images…')}
/* panelin üstündeki not; duyurular S.durum ile (not canlı bölge değil) */
function otoNot(tur,m,ek){
  if(!R.kr)return null;var n=R.oto;
  if(!n){var pn=R.kr.querySelector('.kr-panel');if(!pn)return null;n=el('div');n.tabIndex=-1;pn.insertBefore(n,pn.firstChild);R.oto=n}
  /* not gizlenirken odak içindeyse kaybolmasın: ilk görsel düğmesine taşı */
  var od=!m&&n.contains(d.activeElement);
  n.className='not kr-oto'+(tur?' not-'+tur:'');n.textContent='';n.hidden=!m;
  if(od){var hb=null;if(R.liste){R.liste.querySelectorAll('.kr-gorsel-degis,.kr-gorsel-ekle,.kr-kilit-bag').forEach(function(b){if(!hb&&!b.closest('[hidden]'))hb=b});hb=hb||R.liste.querySelector('.kr-ac')}if(hb)hb.focus()}
  if(m){n.appendChild(el('span',null,m));if(ek)n.appendChild(ek)}
  return n;
}
function planBag(){var a=el('a','st-gorsel-bag',PRO_CAGRI);a.href=PRO_BAG;return a}
function otoTekrar(o){
  var b=dugme('btn-cizgi btn-kucuk','tekrar',T('Yeniden dene','Try again'));
  b.addEventListener('click',function(){
    if(!otoGecerli(o)||o.harciyor)return;o.bozuk={};
    var n=o.vid?vidAra(o):otoAra(o);if(n&&n.focus)n.focus();
  });
  return b;
}
function otoKontrol(){
  var tc=GS&&st?gTercih():'yok';
  if(tc!=='stok'&&tc!=='video'||!S.stokOtomatik||!S.stokHarca||!S.stokDurum)return;
  var dr=S.stokDurum();if(dr!=='acik'&&dr!=='deneme')return;
  /* deneme mi: harcamadan önce, iş başında okunur */
  var o={st:st,ac:null,fotolar:null,tek:dr==='deneme',secilen:null,secilenIm:null,sira:0,ayrilan:{},bozuk:{},harciyor:false,
    vid:tc==='video'&&typeof S.stok==='function',videolar:null,vsira:0,vayrilan:{},vbozuk:{},vidNot:''};
  OTO=o;st.oto=o;if(o.vid)vidAra(o);else otoAra(o);
}
/* foto akışı bitince: Videolu'dan düşüldüyse kısa not kalır, yoksa not kapanır */
function otoTemiz(o){otoNot(o&&o.vidNot?'uyari':'',o&&o.vidNot||'')}
/* liste varsa yeniden aramaz (Tekrar dene aynı listeyle); notu döndürür (odak için).
   Her sahne kendi İngilizce q'suyla aranır (stokSorgular); deneme hakkında tek arama (ilk sahne ya da taslak q'su).
   Hepsi boş dönerse konu bir kez daha aranır (kon: zorla verilen sorgu listesi). */
function otoAra(o,kon){
  if(!otoGecerli(o))return null;
  if(o.fotolar)return otoDagit(o);
  var sg=kon||stokSorgular(o),hep=o.tek?sg.hep.slice(0,1):sg.hep,yon=stokYonu(),m=otoYukMetni(o);
  if(!hep.length){otoHata(o,{kod:'bad_input',hata:S.stokHataMetni({kod:'bad_input'})});return null}
  var n=otoNot('',m);S.durum(m);
  var ac=window.AbortController?new AbortController():null,fq={},hata=null;o.ac=ac;
  Promise.all(hep.map(function(x){
    return S.stokOtomatik(x.q,{yon:yon,ac:ac,lang:x.lg}).then(function(r){
      r=r||{};
      if(r.photos&&r.photos.length){
        fq[x.k]=r.photos.slice();
        /* seçici aynı aramayı yeniden yapmasın (ara() ile aynı anahtar) */
        var an=aramaMetni(x.q).toLocaleLowerCase(EN?'en':'tr')+'|'+yon+'|1|'+x.lg;
        if(!STOK_ONB[an])STOK_ONB[an]={photos:r.photos.slice(),next:r.photos.length>=10};
      }else if(!hata||hata.kod==='bos')hata=r;
    });
  })).then(function(){
    if(!otoGecerli(o)||o.ac!==ac)return;o.ac=null;
    var tum=[],gor={};
    hep.forEach(function(x){(fq[x.k]||[]).forEach(function(p){var id=String(p.id);if(!gor[id]){gor[id]=1;tum.push(p)}})});
    if(!tum.length){
      var kq=konuSorgu();
      /* her şey "sonuç yok": konu henüz aranmadıysa bir kez dene (deneme hakkında ikinci arama yok) */
      if(!kon&&!o.tek&&(!hata||hata.kod==='bos')&&kq&&!hep.some(function(x){return x.k===kq.k})){otoAra(o,{hep:[kq],yed:[kq.k]});return}
      otoHata(o,hata||{});return;
    }
    o.fq=fq;o.fyed=sg.yed;o.fotolar=tum;
    otoDagit(o);
  });
  return n;
}
function otoHata(o,r){
  if(!otoGecerli(o))return;
  var k=r&&r.kod,m=(r&&r.hata)||S.stokHataMetni(r),ek=null,tur='hata';
  if(k==='plan'){ek=planBag();stokYayin(true)}
  else if(k==='login_required'){ek=el('a','st-gorsel-bag',T('Giriş yap','Sign in'));ek.href=girisYol()}
  else if(k==='email_unverified'){m=DOGRULA;ek=el('a','st-gorsel-bag',T('Ayarlar sayfasına git','Go to Settings'));ek.href=hesapYolu()}
  else if(k==='bos'||k==='bad_input'){tur='uyari';if(stokVar())m+=' '+(VID?T('Sahnelerde “Görsel ekle” ile kendin arayabilirsin.','You can search yourself with “Add image” on each scene.'):T('Slaytlarda “Görsel ekle” ile kendin arayabilirsin.','You can search yourself with “Add image” on each slide.'))}
  /* günlük kişi limiti yarın yenilenir: Tekrar dene yok; genel yoğunlukta (scope global) var */
  else if(k!=='not_ready'&&!(k==='limit'&&r.scope!=='global'))ek=otoTekrar(o);
  otoNot(tur,m,ek);S.durum(m);
}
/* sahnenin aday listesi — kendi q'sunun sonuçları → taslak q'su → öteki sonuçlar; tekil */
function fotoAday(o,s){
  var a=[],gor={},fq=o.fq||{};
  function ek(l){(l||[]).forEach(function(p){var id=String(p.id);if(!gor[id]){gor[id]=1;a.push(p)}})}
  if(s&&s.q)ek(fq[String(s.q).trim().toLocaleLowerCase('en-US')]);(o.fyed||[]).forEach(function(k){ek(fq[k])});ek(o.fotolar);
  return a;
}
/* sıradaki fotoğraf: önce sahnenin kendi aramasından; bozuk, ayrılmış (yükleniyor), bir sahnede kullanılan, bu sahnede
   daha önce gösterilen ve haric dışında. Hepsi kullanıldıysa liste sırayla yinelenebilir. */
function siradaki(o,haric,s){
  var a=fotoAday(o,s),n=a.length,kul={},gr=s?(s.fgor||(s.fgor={})):{},k,j,p,id;
  st.sahneler.forEach(function(x){if(x.gorsel)kul[String(x.gorsel.id)]=1});
  for(k=0;k<n;k++){p=a[k];id=String(p.id);if(o.bozuk[id]||o.ayrilan[id]||kul[id]||gr[id]||id===haric)continue;gr[id]=1;return p}
  a=o.fotolar||[];n=a.length;
  for(k=0;k<n;k++){j=(o.sira+k)%n;p=a[j];id=String(p.id);if(o.bozuk[id]||id===haric)continue;o.sira=j+1;return p}
  return null;
}
/* fotoğrafı yükler (crossOrigin: tuvale çizilip dışa aktarılabilsin); bozuksa/15 sn'de gelmezse sıradakine geçer.
   cb(p,im) ya da cb(null) (yüklenebilir fotoğraf kalmadı); gecerli() false olursa cb çağrılmaz */
function otoYukle(o,gecerli,cb,haric,s){
  var p=siradaki(o,haric,s);if(!p){cb(null);return}
  var id=String(p.id),im=new Image(),bitti=false,z=0;o.ayrilan[id]=true;
  function son(ok){
    if(bitti)return;bitti=true;clearTimeout(z);im.onload=im.onerror=null;
    if(!gecerli()){delete o.ayrilan[id];return}
    if(ok){delete o.ayrilan[id];cb(p,im);return}
    o.bozuk[id]=true;delete o.ayrilan[id];otoYukle(o,gecerli,cb,haric,s);
  }
  im.crossOrigin='anonymous';im.decoding='async';
  im.onload=function(){son(im.naturalWidth>0)};im.onerror=function(){son(false)};
  z=setTimeout(function(){son(false)},15000);
  im.src=S.stokSrc(p);
}
function otoDagit(o){
  if(o.tek)return otoDeneme(o);
  var hedef=st.sahneler.filter(function(s){return !s.gorsel&&!s.elle&&!s.video});
  if(!hedef.length){otoTemiz(o);return null}
  var m=otoYukMetni(o),n=otoNot('',m);S.durum(m);
  var kalan=hedef.length,eklenen=0,olmadi=0,zam=0;
  function gecerli(){return otoGecerli(o)}
  hedef.forEach(function(s){
    otoYukle(o,gecerli,function(p,im){
      if(!p)olmadi++;
      else{
        var i=st.sahneler.indexOf(s);
        /* bu arada elle seçildi/kaldırıldı ya da sahne silindi: dokunma */
        if(i>=0&&!s.gorsel&&!s.elle&&!s.video){s.gorsel=gorselNesne(p,im);s.oto=true;eklenen++;gorselYenile(i);clearTimeout(zam);zam=setTimeout(function(){if(st===o.st)guncelle()},120)}
      }
      if(--kalan===0)otoBitti(o,eklenen,olmadi);
    },'',s);
  });
  return n;
}
function otoBitti(o,eklenen,olmadi){
  if(!otoGecerli(o))return;
  if(!olmadi){otoTemiz(o);if(eklenen)S.durum(T(kartAd(eklenen)+' görsel eklendi. İstersen değiştir ya da kaldır.','Images added to '+kartAd(eklenen)+'. You can change or remove them.'));return}
  var m=eklenen?T(kartAd(olmadi)+' görsel eklenemedi; fotoğraflar yüklenmedi.','Couldn’t add images to '+kartAd(olmadi)+'; the photos didn’t load.')
    :T('Görseller yüklenemedi. Bağlantını kontrol edip yeniden dene.','Couldn’t load images. Check your connection and try again.');
  otoNot(eklenen?'uyari':'hata',m,otoTekrar(o));S.durum(m);
}
/* deneme: yalnız ilk kart/sahne; fotoğraf önce yüklenir (bozuk fotoğraf hakkı yakmasın), sonra S.stokHarca */
function otoDeneme(o){
  var s=st.sahneler[0];
  if(!s||s.gorsel||s.elle||s.video){otoTemiz(o);return null}
  var m=otoYukMetni(o),n=otoNot('',m);S.durum(m);
  function harca(p,im){
    /* bu arada elle seçim başladı/bitti, sahne silindi ya da hak durumu değişti: harcama yok */
    if(!otoGecerli(o)||st.sahneler.indexOf(s)<0||s.gorsel||s.elle||s.video||(SK&&SK.harciyor)||S.stokDurum()!=='deneme'){otoNot('','');return}
    o.harciyor=true;
    S.stokHarca(p).then(function(ok){
      o.harciyor=false;gYaz();
      if(ok){
        var yer=!!st&&st===o.st&&st.sahneler.indexOf(s)>=0&&!s.gorsel;
        if(yer){s.gorsel=gorselNesne(p,im);s.oto=true}
        stokYayin(true);
        if(!otoGecerli(o))return;
        otoTemiz(o);if(yer){guncelle();S.durum(T((VID?'İlk sahneye':'İlk slayta')+' deneme görseli eklendi. ','Trial image added to the first '+(VID?'scene':'slide')+'. ')+DENEME_BITTI+'.')}
        return;
      }
      if(!otoGecerli(o))return;
      var h=(S.stokHarcaHata&&S.stokHarcaHata())||T('Deneme görseli şu an eklenemedi.','The trial image couldn’t be added right now.');
      if(S.stokDurum()==='kilit'){stokYayin(true);otoNot('hata',h,planBag())}
      else otoNot('hata',h,otoTekrar(o));
      S.durum(h);
    });
  }
  /* Tekrar dene: aynı fotoğraf nesnesi (aynı id yeniden harcanmaz) */
  if(o.secilen&&o.secilenIm){harca(o.secilen,o.secilenIm);return n}
  otoYukle(o,function(){return otoGecerli(o)},function(p,im){
    if(!p){var e=T('Deneme görseli yüklenemedi. Bağlantını kontrol edip yeniden dene.','Couldn’t load the trial image. Check your connection and try again.');otoNot('hata',e,otoTekrar(o));S.durum(e);return}
    o.secilen=p;o.secilenIm=im;harca(p,im);
  },'',s);
  return n;
}
/* Pro: aynı listeden sıradaki fotoğraf, çağrı yok */
function baskaDugme(s,i){
  var b=dugme('btn-hafif kr-gorsel-baska','tekrar',T('Başka görsel','Another image'));b.appendChild(el('span','sr',' · '+tekil(i)));
  b.addEventListener('click',function(){
    var o=st&&st.oto;if(!o||pasifMi(b)||!s.gorsel||st.sahneler[i]!==s)return;
    function gecerli(){return !!st&&st.oto===o&&st.sahneler[i]===s}
    pasif(b,true);b.setAttribute('aria-busy','true');S.durum(T('Başka fotoğraf yükleniyor…','Loading another photo…'));
    otoYukle(o,gecerli,function(p,im){
      if(!p){pasif(b,false);b.removeAttribute('aria-busy');S.durum(T('Başka fotoğraf yüklenemedi.','Couldn’t load another photo.'));return}
      yerelBirak(s);if(s.video){vidBirak(s.video.el);s.video=null}s.gorsel=gorselNesne(p,im);s.elle=true;gorselYenile(i,'.kr-gorsel-baska');guncelle();
      S.durum(T(tekil(i)+' için başka görsel eklendi. Fotoğraf: '+s.gorsel.photographer+' (Pexels).','Another image added to '+tekilK(i)+'. Photo by '+s.gorsel.photographer+' on Pexels.'));
    },String(s.gorsel.id),s);
  });
  return b;
}

/* ---- C2: Videolu (yalnız video sayfası) ----
   Taslak hazır olunca konuyla tek GET /gen/stock?type=video araması (S.stok). Pro: elle dokunulmamış, klibi/görseli olmayan her sahneye
   sırayla farklı mp4 klip; denemede yalnız 1. sahneye 1 klip (önce yüklenir, sonra S.stokHarca — deneme sayacı fotoğrafla ortak).
   Klip <video muted loop playsinline crossorigin=anonymous>; yüklenmez, 15 sn'de gelmez ya da tuvali kirletirse (CORS) sıradaki klip;
   klip kalmazsa o sahneler fotoğraf akışına (otoAra) düşer. Arama hatası / hiç klip yoksa kısa not + fotoğraf. */
function vidGecerli(v){return !!v&&v.id!=null&&pxVid(v.src)}
function vidBirak(v){if(!v)return;try{v.pause();v.removeAttribute('src');v.load()}catch(e){}}
function vidHepsiBirak(){if(!st)return;st.sahneler.forEach(function(s){if(s.video){vidBirak(s.video.el);s.video=null}s.vbekleyen=null})}
/* klibi açar; cb(<video>) ya da cb(null). Tuvale çizilip okunamıyorsa (CORS) null: dışa aktarım bozulmasın */
function vidAc(src,cb){
  var v=d.createElement('video'),bitti=false,z=0;
  function son(ok){
    if(bitti)return;bitti=true;clearTimeout(z);v.removeEventListener('loadeddata',yuk);v.removeEventListener('error',hata);
    if(ok)cb(v);else{vidBirak(v);cb(null)}
  }
  function yuk(){
    if(!(v.videoWidth>0)){son(false);return}
    try{var c=d.createElement('canvas');c.width=2;c.height=2;var x=c.getContext('2d');x.drawImage(v,0,0,2,2);x.getImageData(0,0,1,1);son(true)}catch(e){son(false)}
  }
  function hata(){son(false)}
  v.crossOrigin='anonymous';v.muted=true;v.defaultMuted=true;v.setAttribute('muted','');v.loop=true;v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';
  v.addEventListener('loadeddata',yuk);v.addEventListener('error',hata);
  z=setTimeout(function(){son(false)},15000);
  v.src=src;try{v.load()}catch(e){}
}
function vidKoy(s,v,ve){
  if(s.video&&s.video.el!==ve)vidBirak(s.video.el);
  (s.vgor||(s.vgor={}))[String(v.id)]=1;
  /* fw/fh: oynayan dosyanın gerçek ölçüsü (oran sınıfı için); yalnız bellekte, taslağa yazılmaz (medyaAl 8192 bayt bütçesi) */
  var f=v.file||{};
  s.video={el:ve,hazir:true,id:v.id,src:v.src,poster:pxSrc(v.poster)?v.poster:'',w:+(v.w||v.width)||0,h:+(v.h||v.height)||0,dur:+(v.dur||v.duration)||0,
    fw:+(ve&&ve.videoWidth)||+v.fw||+f.width||0,fh:+(ve&&ve.videoHeight)||+v.fh||+f.height||0,
    user:String(v.user||''),user_url:pxSayfa(v.user_url)?v.user_url:'',url:pxSayfa(v.url)?v.url:PX};
  var i=st?st.sahneler.indexOf(s):-1;if(i>=0)gorselYenile(i);
}
function vidYukMetni(o){return o.tek?T('Deneme videosu ekleniyor…','Adding the trial video…'):T('Video klipleri ekleniyor…','Adding video clips…')}
/* E5: sahnenin aday listesi — kendi q'sunun sonuçları (g 0) → yedek sorgular: taslak q'su, konu (g 1) → öteki sahnelerin sonuçları (g 2); tekil.
   Anahtar stokSorgular ile aynı biçimde (trim + küçük harf): baştaki/sondaki boşluk sahneyi kendi sonuçlarından koparmasın. */
function vidAday(o,s){
  var a=[],gor={},vq=o.vq||{};
  function ek(l,g){(l||[]).forEach(function(v){var id=String(v.id);if(!gor[id]){gor[id]=1;a.push({v:v,g:g})}})}
  if(s&&s.q)ek(vq[String(s.q).trim().toLocaleLowerCase('en-US')],0);(o.vyed||[]).forEach(function(k){ek(vq[k],1)});ek(o.videolar,2);
  return a;
}
/* Sıradaki klip = en uyumlu aday. Hiç seçilmeyenler: bozuk, yükleniyor (öteki sahneye ayrıldı), taslakta bir sahnede kullanılan,
   bu sahnede daha önce gösterilen (tekrar=true ise bu sayılmaz), kare oranına uymayan (sınıf 3), sahneden çok kısa (sınıf 3).
   Öteki sahnelerin sonuçları (g 2) konu dışı olabilir: yalnız oranı tam ya da az kırpılır VE süresi yetenler.
   Puan (küçük iyi) = kaynak [0,2,5] + oran [0,1,4] + süre [0,1,4] + komşu sahneyle aynı çekimci 1; eşitlikte Pexels sırası korunur.
   Uygun klip yoksa null: sahne fotoğrafa düşer (vidYedek → otoAra), o da yoksa şablon rengi kalır. */
function vidSiradaki(o,s,kosul,tekrar){
  var a=vidAday(o,s),kul={},kom={},gr=!tekrar&&s&&s.vgor||{},asp=st.t.aspect,n=st.sahneler.indexOf(s),en=null,enP=99,k,x,v,id,oc,sc,p;
  st.sahneler.forEach(function(y,j){
    if(!y.video)return;kul[String(y.video.id)]=1;
    if(n>=0&&y!==s&&Math.abs(j-n)===1&&y.video.user_url)kom[y.video.user_url]=1;
  });
  /* Paralel dağıtımda komşu sahne klibini henüz yüklüyor olabilir: ayrılan klibin çekimcisi de sayılır. */
  for(k in o.vayrilan){x=o.vayrilan[k];if(x&&x.u&&n>=0&&Math.abs(x.n-n)===1)kom[x.u]=1}
  for(k=0;k<a.length;k++){
    x=a[k];v=x.v;id=String(v.id);if(o.vbozuk[id]||o.vayrilan[id]||kul[id]||gr[id])continue;
    oc=vidOranSinif(v,asp);sc=vidSureSinif(v,s);
    if(oc>2||sc>2||x.g===2&&(oc>1||sc>0))continue;
    if(kosul&&!kosul(v))continue;
    p=[0,2,5][x.g]+[0,1,4][oc]+[0,1,4][sc]+(v.user_url&&kom[v.user_url]?1:0);
    if(p<enP){enP=p;en=v}
  }
  return en;
}
function vidYukle(o,s,cb){
  var v=vidSiradaki(o,s);if(!v){cb(null,null);return}
  var id=String(v.id);o.vayrilan[id]={n:st.sahneler.indexOf(s),u:v.user_url||''};
  vidAc(v.src,function(ve){
    delete o.vayrilan[id];
    if(!otoGecerli(o)){vidBirak(ve);return}
    if(ve){cb(v,ve);return}
    o.vbozuk[id]=true;vidYukle(o,s,cb);
  });
}
/* E5: arama sırası (video ve fotoğraf) — sahnelerin İngilizce q'ları (tekil), sonra taslak q'su; taslak başına en çok 6 arama.
   Konu (kullanıcının yazdığı metin) yalnız hiç İngilizce sorgu yoksa aranır: "satış kapatma" gibi çok anlamlı konular
   Pexels'te ayakkabı/indirim görseli getiriyordu. */
function konuSorgu(){var q=String(st.konu||aramaMetni(st.taslak&&st.taslak.title)||'').trim();return q?{q:q,k:q.toLocaleLowerCase('en-US'),lg:EN?'en':'tr'}:null}
function stokSorgular(o,hedef){
  var sq=[],yed=[],gor={};
  function ek(a,q,lg){q=String(q||'').trim();if(!q)return;var k=q.toLocaleLowerCase('en-US');if(gor[k])return;gor[k]=1;a.push({q:q,k:k,lg:lg})}
  /* hedef: oran değişince yalnız klibi değişecek sahnelerin sorguları (bu sahnelerin videosu VAR, olağan süzgeç onları atlardı) */
  if(hedef)hedef.forEach(function(s){ek(sq,s.q,'en')});
  else (o.tek?st.sahneler.slice(0,1):st.sahneler).forEach(function(s){if(!s.elle&&!s.video&&!s.gorsel)ek(sq,s.q,'en')});
  ek(yed,st.q,'en');
  if(!sq.length&&!yed.length){var kq=konuSorgu();if(kq)ek(yed,kq.q,kq.lg)}
  return {hep:sq.slice(0,Math.max(0,6-yed.length)).concat(yed),yed:yed.map(function(x){return x.k})};
}
/* Pro: aynı aramaların sıradaki klibi (yeni arama yok); bu sahnede gösterilenler tekrar gelmez */
function baskaVideo(s,i){
  var b=dugme('btn-hafif kr-gorsel-baska','tekrar',T('Başka video','Another video'));b.appendChild(el('span','sr',' · '+tekil(i)));
  b.addEventListener('click',function(){
    var o=st&&st.oto;if(!o||!o.videolar||pasifMi(b)||!s.video||st.sahneler[i]!==s)return;
    alakasizKapat();pasif(b,true);b.setAttribute('aria-busy','true');S.durum(T('Başka video yükleniyor…','Loading another video…'));
    function bitir(m){pasif(b,false);b.removeAttribute('aria-busy');if(m)S.durum(m)}
    (function dene(){
      var v=vidSiradaki(o,s);
      if(!v){bitir(T('Başka uygun video kalmadı; “Stok ara” ile kendin ara.','No other suitable video left; use “Search stock” to look yourself.'));return}
      var id=String(v.id);o.vayrilan[id]=true;
      vidAc(v.src,function(ve){
        delete o.vayrilan[id];
        if(!st||st.oto!==o||st.sahneler[i]!==s){vidBirak(ve);return}
        if(!ve){o.vbozuk[id]=true;dene();return}
        yerelBirak(s);s.gorsel=null;s.bekleyen=null;s.elle=true;vidKoy(s,v,ve);gorselYenile(i,'.kr-gorsel-baska');guncelle();
        S.durum(T(tekil(i)+' için başka video eklendi. Video: '+(v.user||'Pexels')+' (Pexels).','Another video added to '+tekilK(i)+'. Video by '+(v.user||'Pexels')+' on Pexels.'));
      });
    })();
  });
  return b;
}
/* fotoğrafa düşüş: kalan sahneler foto akışıyla dolar; not foto akışı bitince de görünür kalır */
function vidYedek(o,m){
  if(!otoGecerli(o))return null;
  o.vid=false;o.vidNot=m;S.durum(m);
  return otoAra(o);
}
/* Arama sonuçları kare oranına göre saklanır (o.vonb[oran]); o.vq / o.vyed / o.videolar hep o.vasp oranının sonuçlarıdır. */
function vidOnbellek(o,asp){
  var c=o.vonb&&o.vonb[asp];if(!c)return false;
  o.vq=c.vq;o.vyed=c.vyed;o.videolar=c.videolar;o.vasp=asp;return true;
}
/* sorgunun secs'i: o q'yu paylaşan sahnelerin en uzunu; yedek sorguda (taslak q'su, konu) bütün sahnelerin en uzunu */
function vidAraSn(k,yedek){
  var m=0;
  st.sahneler.forEach(function(s){var x=+s.secs||0;if((yedek||String(s.q||'').trim().toLocaleLowerCase('en-US')===k)&&x>m)m=x});
  return vidSnParam(m);
}
/* Sorgu başına TEK istek (kare oranı + sahne süresiyle; eski worker bu iki parametreyi yok sayar).
   Denemede yalnız ilk sorgu gider: deneme hakkı tek aramadır, ikinci istek 403 trial_used alır ve ilkiyle yarışırdı.
   cb(bulundu, hepsiHata, arananOran) */
function vidTopla(o,sg,cb){
  var asp=st.t.aspect,hep=o.tek?sg.hep.slice(0,1):sg.hep,ac=window.AbortController?new AbortController():null,vq={},hata=0;o.ac=ac;
  Promise.all(hep.map(function(x){
    var sv=vidAraSn(x.k,sg.yed.indexOf(x.k)>=0);
    return S.stok('type=video&q='+encodeURIComponent(x.q)+'&orientation='+stokYonu()+'&aspect='+encodeURIComponent(asp)+(sv?'&secs='+sv:'')+'&page=1&lang='+x.lg,ac).then(function(r){
      vq[x.k]=(r&&Array.isArray(r.videos)?r.videos:[]).filter(vidGecerli);
    },function(){hata++});
  })).then(function(){
    if(!st||st!==o.st||st.oto!==o||o.ac!==ac)return;o.ac=null;
    var top=[],gor={};hep.forEach(function(x){(vq[x.k]||[]).forEach(function(v){var id=String(v.id);if(!gor[id]){gor[id]=1;top.push(v)}})});
    if(top.length){(o.vonb||(o.vonb={}))[asp]={vq:vq,vyed:sg.yed,videolar:top};if(st.t.aspect===asp||!o.videolar)vidOnbellek(o,asp)}
    cb(top.length>0,hata===hep.length,asp);
  });
}
function vidAra(o){
  if(!otoGecerli(o))return null;
  var asp=st.t.aspect;
  if(o.vasp!==asp)vidOnbellek(o,asp);
  if(o.videolar&&(o.vasp===asp||o.tek))return vidDagit(o);
  var sg=stokSorgular(o),m=vidYukMetni(o),n=otoNot('',m);S.durum(m);
  if(!sg.hep.length)return vidYedek(o,T('Konu boş olduğu için video aranmadı; sahnelere fotoğraf ekleniyor.','No topic to search videos for; adding photos to the scenes instead.'));
  vidTopla(o,sg,function(bulundu,hata,aranan){
    if(!otoGecerli(o))return;
    if(!bulundu){
      vidYedek(o,hata?T('Video araması şu an yapılamadı; sahnelere fotoğraf eklendi.','Video search isn’t available right now; photos were added to the scenes instead.')
        :T('Bu konu için uygun video bulunamadı; sahnelere fotoğraf eklendi.','No suitable video was found for this topic; photos were added to the scenes instead.'));return}
    /* arama sürerken oran değiştiyse yeni oran için (en çok iki kez) yeniden aranır; denemede asla */
    if(st.t.aspect!==aranan&&!o.tek&&(o.vtur=(o.vtur||0)+1)<=2){vidAra(o);return}
    vidDagit(o);
  });
  return n;
}
/* ---- oran / süre değişince OTOMATİK seçilmiş klibi yeniden atama. Elle seçime (s.elle) hiç dokunulmaz; uygun aday yoksa klip yerinde kalır. ---- */
function vidAcikMi(o){return !!o&&!!st&&st===o.st&&!o.tek&&!o.harciyor&&!st.mesgul&&!!S.stokDurum&&S.stokDurum()==='acik'}
function vidYeniden(o,hedef,kosul,cb){
  var kalan=hedef.length,deg=0;
  if(!kalan){cb(0);return}
  function bitti(){if(--kalan===0)cb(deg)}
  hedef.forEach(function(s){
    var eski=s.video;
    (function dene(){
      if(!st||st!==o.st||st.oto!==o){bitti();return}
      var v=vidSiradaki(o,s,function(x){return kosul(x,s)},true);
      if(!v){bitti();return}
      var id=String(v.id);o.vayrilan[id]=true;
      vidAc(v.src,function(ve){
        delete o.vayrilan[id];
        if(!st||st!==o.st||st.oto!==o||st.mesgul||st.sahneler.indexOf(s)<0||s.video!==eski||s.elle||!s.oto){vidBirak(ve);bitti();return}
        if(!ve){o.vbozuk[id]=true;dene();return}
        if(!kosul(v,s)){vidBirak(ve);bitti();return}
        s.oto=true;vidKoy(s,v,ve);deg++;bitti();
      });
    })();
  });
}
function vidOranHedef(o,asp){return st.sahneler.filter(function(s){return !!s.video&&!!s.oto&&!s.elle&&vidKirpilir(s.video,asp)})}
function vidOranAta(o,asp){
  vidYeniden(o,vidOranHedef(o,asp),function(v,s){return st.t.aspect===asp&&vidOranSinif(v,asp)<=1&&vidSureSinif(v,s)<=1},function(deg){
    if(!st||st!==o.st)return;
    if(deg){
      guncelle();
      S.durum(T('Oran değişti; '+deg+' sahnenin videosu yeni orana uyan bir kliple değiştirildi.',
        deg===1?'Aspect ratio changed; the video in 1 scene was swapped for one that fits.':'Aspect ratio changed; the videos in '+deg+' scenes were swapped for ones that fit.'));
    }
    kirpNot();
  });
}
var vidOranZam=0;
/* Oran seçilince: yeni oranda belirgin kırpılacak otomatik klip yoksa hiçbir şey yapılmaz (9:16 ↔ 4:5 gibi; arama da yok).
   Varsa o oranın saklı sonuçlarından atanır; saklı sonuç yoksa yalnız o sahnelerin sorguları bir kez aranır (denemede asla). */
function vidOranDegis(){
  clearTimeout(vidOranZam);
  var o=st&&st.oto;
  if(!vidAcikMi(o)||!o.vonb||o.ac)return;
  var asp=st.t.aspect;
  if(!vidOranHedef(o,asp).length)return;
  if(o.vonb[asp]){vidOnbellek(o,asp);vidOranAta(o,asp);return}
  if(o.vbos&&o.vbos[asp]||typeof S.stok!=='function')return;
  vidOranZam=setTimeout(function(){
    if(!vidAcikMi(o)||st.oto!==o||st.t.aspect!==asp||o.ac)return;
    var hedef=vidOranHedef(o,asp),sg=hedef.length?stokSorgular(o,hedef):null;
    if(!sg||!sg.hep.length)return;
    S.durum(T('Yeni orana uygun videolar aranıyor…','Looking for videos that fit the new aspect ratio…'));
    vidTopla(o,sg,function(bulundu,hata,aranan){
      /* o oranda hiç sonuç yok: aynı oran için yeniden aranmaz */
      if(!bulundu&&!hata)(o.vbos||(o.vbos={}))[aranan]=1;
      if(st.t.aspect!==aranan){vidOranDegis();return}
      if(bulundu)vidOranAta(o,aranan);
    });
  },700);
}
/* satırı yeniden çizer; odak satırdaki bir düğmedeyse aynı düğmeye geri verilir */
function vidSatirYenile(i){
  var li=R.liste&&R.liste.querySelector('[data-i="'+i+'"]'),es=li&&li.querySelector('.kr-so-gorsel'),a=d.activeElement,odak='';
  if(es&&a&&a!==es&&es.contains(a)&&a.classList)odak=a.classList.contains('kr-gorsel-baska')?'.kr-gorsel-baska':a.classList.contains('kr-gorsel-kaldir')?'.kr-gorsel-kaldir':'.kr-gorsel-degis';
  gorselYenile(i,odak);
}
var vidSureZam=0;
function vidSureBak(){clearTimeout(vidSureZam);vidSureZam=setTimeout(function(){vidSureIsle(false)},400)}
/* Sahne süresi değişince: "sahneden kısa" ipucu güncellenir. Seslendirme sahneyi uzattıysa (yalnizIpucu=false) otomatik seçilmiş
   kısa klip, eldeki sonuçlardan süresi yeten ve orana uyan bir kliple değiştirilir; yeni arama yapılmaz. */
function vidSureIsle(yalnizIpucu){
  if(!st||!VID)return;
  var o=st.oto,hedef=[];
  st.sahneler.forEach(function(s,i){
    if(!s.video)return;
    var k=vidSureSinif(s.video,s)>=2;
    if(k!==!!s.vkisa)vidSatirYenile(i);
    if(k&&s.oto&&!s.elle)hedef.push(s);
  });
  if(yalnizIpucu||!hedef.length||!vidAcikMi(o)||!o.videolar||o.ac)return;
  vidYeniden(o,hedef,function(v,s){return vidSureSinif(v,s)===0&&vidOranSinif(v,st.t.aspect)<=1},function(deg){
    if(!deg||!st||st!==o.st)return;
    guncelle();
    S.durum(T('Sahne uzadığı için '+deg+' sahnenin videosu daha uzun bir kliple değiştirildi.',
      deg===1?'A scene got longer, so its video was swapped for a longer clip.':'Scenes got longer, so the videos in '+deg+' scenes were swapped for longer clips.'));
  });
}
function vidDagit(o){
  if(o.tek)return vidDeneme(o);
  var hedef=st.sahneler.filter(function(s){return !s.video&&!s.gorsel&&!s.elle});
  if(!hedef.length){otoTemiz(o);return null}
  var m=vidYukMetni(o),n=otoNot('',m);S.durum(m);
  /* asp0: adaylar bu orana göre seçildi; klipler yüklenirken oran değiştiyse bitişte yeniden atanır (vidBitti'den önce: yedek dalı o.ac kurar) */
  var kalan=hedef.length,eklenen=0,olmadi=0,zam=0,asp0=st.t.aspect;
  hedef.forEach(function(s){
    vidYukle(o,s,function(v,ve){
      if(!v)olmadi++;
      else if(st.sahneler.indexOf(s)>=0&&!s.video&&!s.gorsel&&!s.elle){s.oto=true;vidKoy(s,v,ve);eklenen++;clearTimeout(zam);zam=setTimeout(function(){if(st===o.st)guncelle()},120)}
      else vidBirak(ve);
      if(--kalan===0){if(st===o.st&&st.t.aspect!==asp0)vidOranDegis();vidBitti(o,eklenen,olmadi)}
    });
  });
  return n;
}
function vidBitti(o,eklenen,olmadi){
  if(!otoGecerli(o))return;
  if(!olmadi){otoTemiz(o);if(eklenen)S.durum(T(kartAd(eklenen)+' video klibi eklendi. İstersen kaldır.','Video clips added to '+kartAd(eklenen)+'. You can remove them.'));return}
  vidYedek(o,eklenen?T(kartAd(olmadi)+' uygun video bulunamadı; bu sahnelere fotoğraf eklendi.','No suitable video for '+kartAd(olmadi)+'; photos were added to those scenes instead.')
    :T('Uygun video bulunamadı; sahnelere fotoğraf eklendi.','No suitable videos were found; photos were added to the scenes instead.'));
}
/* deneme: yalnız 1. sahne; klip önce yüklenir (bozuk klip hakkı yakmasın), sonra S.stokHarca */
function vidDeneme(o){
  var s=st.sahneler[0];
  if(!s||s.gorsel||s.elle||s.video){otoTemiz(o);return null}
  var m=vidYukMetni(o),n=otoNot('',m);S.durum(m);
  function harca(v,ve){
    if(!otoGecerli(o)||st.sahneler.indexOf(s)<0||s.gorsel||s.elle||s.video||(SK&&SK.harciyor)||S.stokDurum()!=='deneme'){vidBirak(ve);otoNot('','');return}
    o.harciyor=true;gYaz();
    S.stokHarca({id:v.id}).then(function(ok){
      o.harciyor=false;gYaz();
      if(ok){
        var yer=!!st&&st===o.st&&st.sahneler.indexOf(s)>=0&&!s.gorsel&&!s.video;
        if(yer){s.oto=true;vidKoy(s,v,ve)}else vidBirak(ve);
        o.secilen=o.secilenIm=null;stokYayin(true);
        if(!otoGecerli(o))return;
        otoTemiz(o);if(yer){guncelle();S.durum(T('İlk sahneye deneme videosu eklendi. ','Trial video added to the first scene. ')+DENEME_BITTI+'.')}
        return;
      }
      if(!otoGecerli(o))return;
      var h=(S.stokHarcaHata&&S.stokHarcaHata())||T('Deneme videosu şu an eklenemedi.','The trial video couldn’t be added right now.');
      if(S.stokDurum()==='kilit'){vidBirak(ve);o.secilen=o.secilenIm=null;stokYayin(true);otoNot('hata',h,planBag())}
      else otoNot('hata',h,otoTekrar(o));
      S.durum(h);
    });
  }
  /* Tekrar dene: aynı klip (aynı id yeniden harcanmaz) */
  if(o.secilen&&o.secilenIm){harca(o.secilen,o.secilenIm);return n}
  vidYukle(o,s,function(v,ve){
    if(!v){vidYedek(o,T('Deneme videosu yüklenemedi; ilk sahneye fotoğraf ekleniyor.','Couldn’t load the trial video; adding a photo to the first scene instead.'));return}
    o.secilen=v;o.secilenIm=ve;harca(v,ve);
  });
  return n;
}

/* ---- A11-4: formdaki "Sahne görselleri" seçimi (Görselsiz / Görselli · Pexels) ----
   Yalnız tarayıcıda: /gen/video gövdesine girmez (worker'da görsel alanı yok; kabuk alanları tek tek okur). Seçim, taslaktaki
   sahne satırlarında "Görsel ekle"yi açar/kapar; taslak geldikten sonra değişirse satırlar hemen yenilenir.
   Durum: bekle (kota yanıtı yok) · acik (stock true) · kilit (anon/basic ya da 403 plan) · yok (anahtar yok / plan bilinmiyor).
   Erişim yoksa "Görselli" gizlenmez: kilit ikonu + nedeni görünür, odaklanabilir kalır (aria-disabled), seçilince geri alınıp
   nedeni duyurulur. Form yoksa eski davranış: stock açıksa her satırda "Görsel ekle".
   25.11: varsayılan Görselsiz. Görselli + stok açık iken taslak hazır olunca otomatik doldurma (aşağıda OTO): tek arama,
   Pro'da her karta/sahneye sırayla farklı fotoğraf, denemede yalnız ilk karta/sahneye 1 fotoğraf. Elle seçim/kaldırma kazanır.
   C2: video sayfasında üçüncü seçenek "Videolu" (value=video): erişim kuralı Görselli ile aynı (stok açık); sahnelere Pexels klibi. */
var GS=$('#gorsel-secim'),GTK='smc-gorsel-'+MOD,gHak=false,gSon='';
var gYok=GS&&GS.querySelector('input[value="yok"]'),gStok=GS&&GS.querySelector('input[value="stok"]'),gNot=GS&&$('#gorsel-not');
var gVid=VID&&GS?GS.querySelector('input[value="video"]'):null,gSecili='yok';
function gTercih(){if(!GS)return 'stok';if(!stokVar())return 'yok';return gVid&&gVid.checked?'video':gStok&&gStok.checked?'stok':'yok'}
function gIsaretli(){return gVid&&gVid.checked?gVid:gStok&&gStok.checked?gStok:gYok}
function gRadyo(k){return k==='video'&&gVid?gVid:k==='stok'?gStok:gYok}
/* kayıttan geri yükleme (sonVer): erişim açık değilse kayıtlı seçim bekler (gBek); plan bilgisi gelip erişim açılınca gYaz uygular,
   kilit ya da görsel arama yoksa düşer. change olayı atılmaz (işleyicide otomatik ekleme durdurma ve duyuru yan etkisi var) */
var gBek='';
function gSec(k){if(!GS)return;if(gDurum()==='acik'||k==='yok'){gRadyo(k).checked=true;gSecili=k;gBek=''}else gBek=k;gNotYaz()}
/* Faz 3 açık sorun: kabuğun 'hata' (kota sorgusu başarısız) ve misafir 'kilit' durumları da okunur; sorgu yoldayken 'bekle' */
function gDurum(){
  if(stokVar())return 'acik';if(stokKilit())return 'kilit';
  var x=typeof S.stokDurum==='function'?S.stokDurum():'';
  /* doğrulayıcı K5: kabuk API yok/not_ready'de hakkı bilinmiş sayar ('yok'); olay kurgudan önce yayılmış olabilir */
  if(x==='kilit'||x==='hata'||x==='yok')return x;if(x==='bekle'&&S.D&&S.D.hakSoruluyor)return 'bekle';
  return gHak?'yok':'bekle';
}
/* 25.11: deneme hakkı harcanıyor (POST /gen/stock/use yolda): seçim kısa süre kilitli; eski kabukta OTO bayrağı */
var G_MESGUL=S.GORSEL_MESGUL||T('Görsel ekleniyor… Bitince Görselli/Görselsiz seçimini değiştirebilirsin.','Adding the image… You can switch between with and without images when it’s done.');
function gMesgul(){return typeof S.stokHarciyor==='function'?S.stokHarciyor():!!(OTO&&OTO.harciyor)}
/* L13 A2-3 + N3: kilit nedeni kabukla tek dil (S.stokKilitNot: giriş gerekiyorsa "önce giriş yap", fiyatlı çağrı yok); plan hatasında notta kısa neden (S.hakNotMetni) */
function gNeden(){
  var dr=gDurum();
  if(dr==='kilit')return typeof S.stokKilitNot==='function'?S.stokKilitNot({vid:VID}).metin:denemeDurum()==='bitti'?DENEME_BITTI+'.':T('Görselli seçenek Pro ve Enterprise planlarıyla açılır.','The image option comes with the Pro and Enterprise plans.');
  if(dr==='yok')return T('Görsel arama şu an kullanılamıyor; taslak görselsiz hazırlanır.','Image search isn’t available right now; the draft is made without images.');
  if(dr==='hata'&&typeof S.hakNotMetni==='function')return S.hakNotMetni({vid:VID});
  if(dr==='hata'&&typeof S.hakHataMetni==='function')return S.hakHataMetni();
  return T('Plan bilgisi alınıyor…','Checking your plan…');
}
/* gk2ux1: Görsel'de "Tek görsel" seçili mi (#u-1 yalnız Görsel'de var); not buna göre tekil/çoğul */
var gTek=false;function gTekMi(){var u=VID?null:$('#u-1');return !!(u&&u.checked)}
function gNotYaz(){
  if(!gNot)return;var dr=gDurum(),tekG=gTek=gTekMi();gNot.textContent='';if(!VID)gNot.hidden=false;
  /* doğrulayıcı K2: Tekrar dene notun içinde değil, ardındaki eylem satırında (kabuk hakTekrarKoy) */
  if(typeof S.hakTekrarKoy==='function')S.hakTekrarKoy(gNot,dr==='hata'&&!gMesgul()?gYaz:null);
  if(gMesgul()){gNot.textContent=G_MESGUL;return}
  if(dr==='acik'){
    if(gVid&&gVid.checked){
      gNot.textContent=denemeDurum()==='var'
        ?T('Taslak hazır olunca ilk sahneye 1 deneme videosu otomatik eklenir; istersen kaldırırsın. Pro’da her sahneye.','When the draft is ready, the first scene gets 1 trial video clip automatically; you can remove it. Every scene on Pro.')
        :T('Taslak hazır olunca her sahneye Pexels’ten otomatik video klibi eklenir; video bulunamayan sahnelere fotoğraf konur.','When the draft is ready, each scene gets a Pexels video clip automatically; scenes without a matching clip get a photo.');
      return;
    }
    if(gStok.checked){
      gNot.textContent=denemeDurum()==='var'
        ?(VID?T('Taslak hazır olunca ilk sahneye 1 deneme görseli otomatik eklenir; istersen kaldırırsın. Pro’da sınırsız.','When the draft is ready, the first scene gets 1 trial image automatically; you can remove it. Unlimited on Pro.')
             :tekG?T('Taslak hazır olunca arka plana 1 deneme görseli otomatik eklenir; istersen kaldırırsın. Pro’da sınırsız.','When the draft is ready, the background gets 1 trial image automatically; you can remove it. Unlimited on Pro.')
             :T('Taslak hazır olunca ilk slayta 1 deneme görseli otomatik eklenir; istersen kaldırırsın. Pro’da sınırsız.','When the draft is ready, the first slide gets 1 trial image automatically; you can remove it. Unlimited on Pro.'))
        :(VID?T('Taslak hazır olunca her sahneye Pexels’ten otomatik fotoğraf eklenir; istersen değiştirir ya da kaldırırsın.','When the draft is ready, each scene gets a Pexels photo automatically; you can change or remove it.')
             :tekG?T('Taslak hazır olunca arka plana Pexels’ten otomatik fotoğraf eklenir; istersen değiştirir ya da kaldırırsın.','When the draft is ready, the background gets a Pexels photo automatically; you can change or remove it.')
             :T('Taslak hazır olunca her slayta Pexels’ten otomatik fotoğraf eklenir; istersen değiştirir ya da kaldırırsın.','When the draft is ready, each slide gets a Pexels photo automatically; you can change or remove it.'));
      return;
    }
    gNot.textContent=VID?T('Sahneler yalnız metin ve renkle hazırlanır. Görsel istersen “Görselli”yi seç.','Scenes use text and color only. Pick “With images” if you want photos.')
      :'';
    if(denemeDurum()==='var'){var kl=denemeKalan();gNot.textContent+=(VID?' ':'')+T(kl+' deneme görseli hakkın var; Pro’da sınırsız.','You have '+kl+' trial image'+(kl===1?'':'s')+'; unlimited on Pro.')}
    /* gk2ux1: Görsel'de seçenek kendini anlatır ("metin ve renk"); söylenecek bir şey yoksa not yer tutmaz */
    if(!VID)gNot.hidden=!gNot.textContent;
    return;
  }
  /* L13 A2-3 + N3: kilitte notta kısa neden, yükseltme ayrı ikincil düğme (kabuk eylem satırı, PRO_CAGRI aynen, amber yok); giriş gerekiyorsa düğme yok */
  if(dr==='kilit'&&typeof S.stokKilitNot==='function'){
    var kn=S.stokKilitNot({vid:VID});gNot.textContent=kn.metin;
    if(kn.dugme&&typeof S.gorselEylem==='function'&&typeof S.yukseltDugme==='function')S.gorselEylem(gNot,S.yukseltDugme());
    return;
  }
  gNot.textContent=gNeden();
}
function gYaz(){
  if(!GS)return;var dr=gDurum(),ilk=gSon!==dr&&dr==='acik';
  GS.setAttribute('data-durum',dr);
  var kil=[gStok];if(gVid)kil.push(gVid);
  if(dr==='acik'){
    kil.forEach(function(r){r.removeAttribute('aria-disabled')});
    if(gBek){gRadyo(gBek).checked=true;gBek=''}
    else if(ilk){var k=null;try{k=S.depo(GTK)}catch(e){}gRadyo(k==='video'||k==='stok'?k:'yok').checked=true}
  }else{kil.forEach(function(r){r.setAttribute('aria-disabled','true')});if(gIsaretli()!==gYok)gYok.checked=true;if(dr==='kilit'||dr==='yok')gBek=''}
  /* harcama sürerken tüm seçenekler kilitli (aria-disabled + fieldset aria-busy) */
  if(gMesgul()){gYok.setAttribute('aria-disabled','true');kil.forEach(function(r){r.setAttribute('aria-disabled','true')});GS.setAttribute('aria-busy','true')}
  else{gYok.removeAttribute('aria-disabled');GS.removeAttribute('aria-busy')}
  if(gNot&&gNot.id)[gYok,gStok,gVid].forEach(function(r){dby(r,gNot.id,!!r&&r.getAttribute('aria-disabled')==='true'||!!r&&(r.getAttribute('aria-describedby')||'').indexOf(gNot.id)>=0)});
  gSecili=gIsaretli().value;gSon=dr;gNotYaz();
  /* gkux3: seçim kodla değişti (kayıtlı seçim, kilit): change atılmadığı için brif ("Ayarları değiştirdin") burada yenilenir */
  if(typeof S.brif==='function')S.brif();
}
if(GS){
  [gYok,gStok,gVid].forEach(function(r){if(r)r.addEventListener('change',function(){
    var once=gSecili;
    if(gMesgul()){gRadyo(once).checked=true;S.durum(G_MESGUL);S.toast(G_MESGUL);gNotYaz();return}
    if(gIsaretli()!==gYok&&gDurum()!=='acik'){gYok.checked=true;gSecili='yok';var m=gNeden();S.durum(m);S.toast(m);gNotYaz();return}
    var yeni=gIsaretli().value;gSecili=yeni;
    try{S.depo(GTK,yeni)}catch(e){}
    /* Görselsiz ya da tür değişti: süren otomatik ekleme durur (deneme hakkı harcanıyorsa bitmesi beklenir) */
    if(yeni!==once&&OTO&&!OTO.harciyor){otoDur();otoNot('','')}
    /* Videolu'dan çıkış: klipler kalkar (Görselli'de fotoğraf, Görselsiz'de metin) */
    var vk=false;if(once==='video'&&yeni!=='video'&&st){st.sahneler.forEach(function(s){if(s.video)vk=true});vidHepsiBirak()}
    gNotYaz();
    if(st&&R.liste)st.sahneler.forEach(function(s,i){gorselYenile(i)});
    if(vk)guncelle();
    var dn=denemeDurum()==='var';
    if(yeni==='video'){S.durum(dn?T('Videolu seçildi: taslak hazır olunca ilk sahneye 1 deneme videosu otomatik eklenir.','With video: the first scene gets 1 trial video clip automatically when the draft is ready.')
      :T('Videolu seçildi: taslak hazır olunca sahnelere Pexels video klibi otomatik eklenir.','With video: scenes get Pexels video clips automatically when the draft is ready.'));return}
    S.durum(gStok.checked
      ?(VID?(dn?T('Görselli seçildi: taslak hazır olunca ilk sahneye 1 deneme görseli otomatik eklenir.','With images: the first scene gets 1 trial image automatically when the draft is ready.'):T('Görselli seçildi: taslak hazır olunca sahnelere Pexels fotoğrafı otomatik eklenir.','With images: scenes get Pexels photos automatically when the draft is ready.'))
           :(dn?T('Görselli seçildi: taslak hazır olunca ilk slayta 1 deneme görseli otomatik eklenir.','With images: the first slide gets 1 trial image automatically when the draft is ready.'):T('Görselli seçildi: taslak hazır olunca slaytlara Pexels fotoğrafı otomatik eklenir.','With images: slides get Pexels photos automatically when the draft is ready.')))
      :(VID?T('Görselsiz seçildi: sahneler yalnız metin ve renkle.','No images: scenes use text and color only.'):T('Görselsiz seçildi: slaytlar yalnız metin ve renkle.','No images: slides use text and color only.')));
  })});
  d.addEventListener('studyo:harca',function(){gYaz()});
  /* gk2ux1: not tek görselde tekil yazılır; biçim değişince yenilenir */
  if(!VID&&GS.form)GS.form.addEventListener('change',function(){if(gTekMi()!==gTek)gNotYaz()});
  setTimeout(function(){if(!gHak){gHak=true;gYaz()}},12000);
  var gU=$('.st-ust[data-hesap]');if(gU&&window.MutationObserver)new MutationObserver(function(){if(gDurum()==='kilit')gNotYaz()}).observe(gU,{attributes:true,attributeFilter:['data-hesap']});
  gYaz();
}

/* Açıklama */
/* gkux15 inceleme B1: ipucu sunucuya giden kopyadaki (medyaAl(), MEDYA_STR + MB_HEDEF küçültmesi) gerçek açıklama uzunluğunu söyler; küçültme
   2000'den çok önce de kırpabilir (11 slayt + Pexels: ~900). Yalnız Geçmiş'e kaydedilen taslakta (taslak no var). Ölçü UTF-16 .length (O9, sunucu).
   Yazarken 300 ms sonra, kurgu kaydında (kayitYap) ve geri yüklemede yenilenir; görünür olduğu an (yazarken) bir kez duyurulur, sayı değişince değil */
var AK=null,AK_T=null;
function ackOlc(){if(!st||!taslakNo())return null;try{return medyaAl()}catch(e){return null}}
function ackZamanla(){clearTimeout(AK_T);AK_T=setTimeout(function(){AK_T=null;ackSinir(ackOlc(),true)},300)}
function ackSinir(m,duyur){var a=AK;if(!a||!st)return;
  var top=String(st.aciklama==null?'':st.aciklama).length,n=m&&typeof m.caption==='string'?m.caption.length:top,uzun=n<top&&!!taslakNo();
  if(uzun){var ne=String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',');
    var t=n?T('Geçmiş’e açıklamanın ilk '+n+' karakteri kaydedilir; bu tarayıcıda tamamı durur.','History keeps the first '+ne+' characters of the caption; the full text stays in this browser.')
      :T('Açıklama Geçmiş’e kaydedilmiyor; bu tarayıcıda tamamı durur.','History doesn’t keep this caption; the full text stays in this browser.');
    if(a.kn.textContent!==t)a.kn.textContent=t}
  if(uzun===!a.kn.hidden)return;a.kn.hidden=!uzun;dby(a.ta,a.kn.id,uzun);if(uzun&&duyur)S.durum(a.kn.textContent)}
/* gk2ux8: açıklama başka yerden değişince (Yayınla kartı, "Açıklamaya ekle") tek yol alanın kendi input dinleyicisi: durum, sayaç, Geçmiş kaydı ve
   kart (YY ackEsitle) aynı anda yenilenir. Değer aynıysa hiçbir şey yapılmaz: iki alan birbirini tetiklemez, imleç yerinde kalır */
function ackYaz(v){
  v=String(v==null?'':v);if(!st||st.aciklama===v)return;
  if(AK&&AK.ta.isConnected){AK.ta.value=v;AK.ta.dispatchEvent(new Event('input',{bubbles:true}));return}
  st.aciklama=v;senkron();ozetYaz();kayitZamanla();kaynakBak();
}
function aciklamaKur(arac){
  var ic=el('div'),id='kr-'+MOD+'-aciklama';
  var bas=el('div','kr-yazi-ust');var l=el('label','kr-yazi-l',T('Açıklama metni','Caption text'));l.htmlFor=id;bas.appendChild(l);
  var say=el('span','sayac');say.id=id+'-say';bas.appendChild(say);ic.appendChild(bas);
  var ta=el('textarea','st-girdi kr-ta kr-ack');ta.id=id;ta.rows=7;ta.maxLength=UZ_ACK+200;ta.value=st.aciklama;ta.setAttribute('aria-describedby',id+'-say');
  /* gkux15 (D8 istemci, O9 yumuşak sınır): Geçmiş kaydı açıklamayı kısaltırsa alanın altında kaç karakterin gittiği yazar (ackSinir), metin kesilmez */
  var kn=el('p','kr-yazi-not');kn.id=id+'-kayit';kn.hidden=true;AK={ta:ta,kn:kn};
  ta.addEventListener('input',function(){st.aciklama=ta.value;sayacYaz(ta,say,UZ_ACK);ackZamanla();senkron();ozetYaz();kayitZamanla();kaynakBak()});
  ic.appendChild(ta);ic.appendChild(kn);sayacYaz(ta,say,UZ_ACK);ackSinir(ackOlc(),false);
  if(arac){arac.classList.add('kr-arac');ic.appendChild(arac)}
  return ic;
}

/* ---- olay: taslağı devral ---- */
function onizlemeHatasi(det,sorun){
  var n=el('div','not not-hata kr-hata');n.setAttribute('role','alert');
  n.appendChild(el('span',null,T('Önizleme açılamadı; sahneleri aşağıda düz liste olarak görüyorsun.','The preview couldn’t open; the scenes are listed below as plain text.')));
  var b=dugme('btn-cizgi btn-kucuk','tekrar',T('Yeniden dene','Try again'));
  b.addEventListener('click',function(){
    try{kur(det);var y=$('#sb-yer');if(y){y.textContent='';y.hidden=true}n.remove();if(R.tuval)R.tuval.focus({preventScroll:true});otoKontrol()}
    catch(x){aracGeri();var kr=kok.querySelector('.kr');if(kr)kr.remove();var yer=kok.querySelector('.st-motor-yer');if(yer)yer.hidden=true;S.durum(T('Önizleme yine açılamadı.','The preview still couldn’t open.'))}
  });
  n.appendChild(b);
  kok.insertBefore(n,kok.firstChild);
  if(window.console&&console.warn)console.warn('kurgu',sorun&&sorun.message);
}
kok.addEventListener('studyo:taslak',function(e){
  var det=e.detail||{};
  if(!window.SmcMotor||!det.draft)return;
  var tm=false;sonDet=det;
  /* gkux3 inceleme #2: yeni taslakta (geri yükleme değil) eski kaydın bekleyen görsel seçimi düşer */
  if(!det.geri)gBek='';
  try{kur(det);e.preventDefault();tm=true;taslakVarlik(det.draft,!!det.geri)}
  catch(x){otoDur();
    var kr=kok.querySelector('.kr');if(kr)kr.remove();
    if(st&&st.oynat){try{st.oynat.stop()}catch(z){}}
    aracGeri();
    st=null;onizlemeHatasi(det,x);
  }
  /* geri yüklemede (detail.geri) otomatik görsel araması yok: deneme hakkı harcanmaz, kayıtlı medya sonVer ile gelir */
  if(tm&&!det.geri)otoKontrol();
});
/* sonuç gizlenince önizlemeyi durdur */
var sonucEl=$('#d-sonuc');
if(sonucEl&&window.MutationObserver){
  new MutationObserver(function(){if(sonucEl.hidden&&st&&st.oynat&&st.oynat.playing){st.oynat.pause();oynatYaz()}}).observe(sonucEl,{attributes:true,attributeFilter:['hidden']});
}
if(!M)M=window.SmcMotor;

/* ══ LinkedIn gönderisine ekle (05.12) — AYRI BLOK ══
   LinkedIn sekmesinden “Karusel oluştur / Video oluştur” ile gelindiyse (sekme oturumunda 'studyo-li-donus' işareti)
   eylem çubuğuna tek düğme ekler: çıktı indirilmeden tarayıcıda saklanır (IndexedDB 'smc-ek' › 'dosya') ve LinkedIn
   sayfasına ?ek=<id> ile dönülür; orada gönderiye eklenir (studyo-linkedin.js). Sunucuya hiçbir şey gitmez.
   Kurgunun kendi akışına dokunmaz: yalnız mevcut yardımcıları kullanır (dugme, mesgul, aktarNot, proje, slug, indir…). */
var LI_DONUS='studyo-li-donus',LI_DB='smc-ek',LI_DEPO='dosya',LI_SAAT=6*36e5;
function liIsaret(){
  var j;try{j=JSON.parse(sessionStorage.getItem(LI_DONUS)||'null')}catch(e){j=null}
  if(!j||j.v!==1||j.mod!==MOD||typeof j.ts!=='number')return null;
  var y=Date.now()-j.ts;return y>-6e4&&y<LI_SAAT?j:null;
}
var aktarNot=KE.aktarNot,hataMetni=KE.hataMetni,ilerleYaz=KE.ilerleYaz,mesgul=KE.mesgul;
function liYaz(k){return new Promise(function(ok,red){
  var r;try{r=indexedDB.open(LI_DB,1)}catch(e){red(e);return}
  r.onupgradeneeded=function(){var db=r.result;if(!db.objectStoreNames.contains(LI_DEPO))db.createObjectStore(LI_DEPO,{keyPath:'id'})};
  r.onerror=function(){red(r.error||new Error('idb'))};r.onblocked=function(){red(new Error('idb_blocked'))};
  r.onsuccess=function(){
    var db=r.result,tx;
    try{tx=db.transaction(LI_DEPO,'readwrite');tx.objectStore(LI_DEPO).put(k)}catch(e){db.close();red(e);return}
    tx.oncomplete=function(){db.close();ok()};tx.onerror=tx.onabort=function(){db.close();red(tx.error||new Error('idb_tx'))};
  };
})}
/* Kayıt kimliği + sahip + taslak bağı tek yerde: LinkedIn dönüşü ve Yayınla kartının “Kuyrukta planla”sı aynı şemayı yazar. */
function ekDoldur(k,taslak){
  k.id='ek-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);k.kaynak='studyo';k.ts=Date.now();
  k.taslak=/^[1-9]\d{0,14}$/.test(String(taslak||''))?String(taslak):null;k.sahip=S.depo('smc-yerel-sahip')||'';
  return k;
}
/* Yayın kartı (studyo-kurgu-yayin.js) için: kaydı 'smc-ek'e yazar, kimliği döndürür; sunucuya bir şey gitmez.
   Aynı işlemde studyo-linkedin.js ekSupur sınırları uygulanır (EK_GUN 3 gün, EK_MAX 12, EK_TOPLAM 1,5 GB; yeni kayıt önce
   sayılır), böylece LinkedIn sayfası hiç açılmasa da depo şişmez. Başka hesabın kayıtlarına burada dokunulmaz. */
var EK_GUN=3*864e5,EK_MAX=12,EK_TOPLAM=1500*1048576;
function ekYazSupur(k){return new Promise(function(ok,red){
  var r;try{r=indexedDB.open(LI_DB,1)}catch(e){red(e);return}
  r.onupgradeneeded=function(){var db=r.result;if(!db.objectStoreNames.contains(LI_DEPO))db.createObjectStore(LI_DEPO,{keyPath:'id'})};
  r.onerror=function(){red(r.error||new Error('idb'))};r.onblocked=function(){red(new Error('idb_blocked'))};
  r.onsuccess=function(){
    var db=r.result,tx,os,q;
    try{tx=db.transaction(LI_DEPO,'readwrite');os=tx.objectStore(LI_DEPO);q=os.getAll()}catch(e){db.close();red(e);return}
    q.onsuccess=function(){
      var sah=k.sahip,simdi=Date.now(),say=1,top=Number(k.boyut)||0,a=(q.result||[]).filter(function(x){return x&&typeof x.id==='string'&&x.id!==k.id&&(!sah||!x.sahip||x.sahip===sah)});
      a.sort(function(x,y){return (Number(y.ts)||0)-(Number(x.ts)||0)});
      a.forEach(function(x){
        var ts=Number(x.ts)||0,b=Number(x.boyut)||0;
        if(simdi-ts>EK_GUN||ts-simdi>6e4||say>=EK_MAX||top+b>EK_TOPLAM)os.delete(x.id);else{say++;top+=b}
      });
      os.put(k);
    };
    tx.oncomplete=function(){db.close();ok()};tx.onerror=tx.onabort=function(){db.close();red(tx.error||new Error('idb_tx'))};
  };
})}
ctx.ekKaydet=function(k,taslak){ekDoldur(k,taslak);if((Number(k.boyut)||0)>EK_TOPLAM)return Promise.reject(new Error('buyuk'));return ekYazSupur(k).then(function(){return k.id})};
/* L15 C9-1: köprü kipinde asıl iş bu düğme: sayfanın tek birincili (data-birincil → panel.js data-ck-birincil, amber dolgu), eylem satırının
   başında, kendi satırında; özet çubuğundaki "Yeniden üret · 1 hak" böylece hayalet kalır (işaretsiz .btn-ana). İşaret yoksa ya da
   süresi dolduysa düğme hiç kurulmaz: sayfa eskisi gibi. */
var liB=null,liSer=null;
function liKur(){liDugme();liSerit()}
function liDugme(){
  if(!st||!M||!R.eylem||R.eylem.querySelector('.kr-li-ekle')||!liIsaret())return;
  if(VID&&!M.videoFormat())return;
  var b=dugme('btn-ana kr-li-ekle','yukle',T('LinkedIn gönderisine ekle','Attach to LinkedIn post'));b.setAttribute('data-birincil','');
  b.addEventListener('click',function(){if(!pasifMi(b))liEkle(b)});
  R.eylem.insertBefore(b,R.eylem.firstChild);liB=b;
}
/* L15 C9-2: sayfa başında bilgi şeridi (kit .ck-uyari, varsayılan = bilgi): kullanıcı LinkedIn gönderisi için hazırladığını görür;
   sonuç hazırsa şeritte de "LinkedIn gönderisine ekle" (eylem satırındaki düğmeyi çalıştırır), her zaman "Eklemeden dön" (dönüş
   işareti silinir, ?ek yok). Süre (LI_SAAT, 6 sa) dolduysa şerit yok. body[data-li-kopru]: studyo.css yayın kartının dolgusunu
   bu kipte söndürür (tek amber). Şerit .st-bas içinde, başlığın altında tam satır: genişlik ve hiza başlıkla aynı (metinler div:
   kompakt kipte .st-bas p gizlenir ve soluk yazı alır). role=note: sabit bilgi kutusu, canlı bölge değil (tek duyuru #durum'da).
   Şeritteki ekle düğmesi odağı her zaman asıl düğmeye taşır (meşgulken ilerleme orada görünür), istek yalnız asıl düğme etkinken.
   "Eklemeden dön": işaret yalnız bu sekmede gerçekten gidilecekse silinir: kabuk çıkış onayı tıklamayı durdurduysa (defaultPrevented)
   ya da yeni sekme/pencere (orta tık, Ctrl/⌘/Shift/Alt) ise işaret kalır; böylece "Vazgeç" deyince köprü kopmaz. */
function liSerit(){
  var j=liIsaret(),s=liSer,b=d.body;
  if(!j){if(s&&!s.hidden){s.hidden=true;b.removeAttribute('data-li-kopru')}return}
  if(!s){
    var bas=$('.st-bas');if(!bas)return;
    s=el('div','ck-uyari kr-li-serit');s.setAttribute('role','note');
    var g=el('div','ck-uyari__govde');
    g.appendChild(el('div','ck-uyari__baslik',VID?T('LinkedIn gönderin için video hazırlıyorsun.','You’re making a video for your LinkedIn post.'):T('LinkedIn gönderin için karusel hazırlıyorsun.','You’re making a carousel for your LinkedIn post.')));
    g.appendChild(el('div','ck-uyari__metin',T('Hazır olunca gönderine ekle; LinkedIn taslağına geri dönersin.','When it’s ready, attach it and you’ll go back to your LinkedIn draft.')));
    var ey=el('div','ck-uyari__eylem');
    var e=dugme('btn-cizgi btn-kucuk','yukle',T('LinkedIn gönderisine ekle','Attach to LinkedIn post'));e.hidden=true;
    e.addEventListener('click',function(){var x=liB;if(!x||!x.isConnected||x.hidden)return;x.focus();if(!pasifMi(x))liEkle(x)});
    var a=el('a','btn btn-metin btn-kucuk',T('Eklemeden dön','Go back without attaching'));a.href=j.dil==='en'?'/en/':'/';
    a.addEventListener('click',function(v){if(v.defaultPrevented||v.button||v.metaKey||v.ctrlKey||v.shiftKey||v.altKey)return;try{sessionStorage.removeItem(LI_DONUS)}catch(x){}});
    ey.appendChild(e);ey.appendChild(a);s.appendChild(g);s.appendChild(ey);bas.appendChild(s);liSer=s;s.hidden=true;
  }
  if(s.hidden){s.hidden=false;b.setAttribute('data-li-kopru','')}
  var eb=s.querySelector('button'),hazir=!!(liB&&liB.isConnected&&!liB.hidden);if(eb&&eb.hidden===hazir)eb.hidden=!hazir;
}
/* kvux11 (DG-C1): video kaydından önce ses kapısı (KS.sesHazirMi, İndir ile aynı soru, LinkedIn sözüyle); "Sessiz ekle" bu işi gecti=true ile
   yeniden çağırır; seslendirme sürerken yazılan not seslendirme bitince silinir.
   kvux13: kayıt sırasında sekme gizlendiyse (KE.gizliIzle, kvux4'ün tek yardımcısı; İndir ve Yayınla ile aynı) yönlendirme yapılmaz: kartta uyarı
   kutusu + "Yeniden kaydet" / "Bu hâliyle ekle" (liGizliUyar) */
function liKod(sorun){return sorun&&sorun.message==='png_fail'?'png_fail':sorun&&sorun.message==='bos'?'bos':'png_hata'}
function liEkle(b,gecti){
  if(!st||st.mesgul)return;
  var j=liIsaret();
  if(!j){b.hidden=true;liSerit();aktarNot(T('LinkedIn gönderisine dönüş süresi doldu. Dosyayı indirip LinkedIn sayfasında “Medya ekle” ile yükleyebilirsin.','The link back to your LinkedIn post has expired. Download the file and upload it with “Add media” on the LinkedIn page.'),'uyari');return}
  var a=M.aspects[st.t.aspect]||[0,0],ad='smc-'+slug(),is,ac=null,sesli=false,gz=null,an=null,st0=st;
  if(VID){
    if(!M.videoFormat()){aktarNot(hataMetni({message:'video_unsupported'}),'uyari');return}
    if(gecti!==true&&!KS.sesHazirMi(function(){liEkle(b,true)},b,function(m){aktarNot(m,'uyari');S.durum(m);return function(){if(R.aktarNot&&R.aktarNot.textContent===m)aktarNot('')}},'linkedin'))return;
    sesli=st.sahneler.some(function(s){return !!sesTampon(s)});if(sesli)sesCtx();
    ac=new AbortController();st.iptal=ac;if(st.oynat)st.oynat.pause();
  }
  mesgul(true);pasif(b,true);b.setAttribute('aria-busy','true');aktarNot('');
  if(VID){
    R.kayit.hidden=false;ilerleYaz(0);
    S.durum(T('Video kaydı başladı. Yaklaşık '+sureSoz(st.toplam)+' sürer.','Video recording started. It takes about '+sureSoz(st.toplam)+'.'));
    gz=KE.gizliIzle();an=liAnlik();
    is=M.exportVideo(proje(),{signal:ac.signal,onProgress:ilerleYaz}).then(function(r){
      return {k:{tur:'video',ad:ad+'.'+r.ext,mime:r.blob.type||('video/'+r.ext),boyut:r.blob.size,dosya:r.blob,en:a[0],boy:a[1],sure:st.toplam,sayfa:0,sessiz:sesli&&r.audio===false},dosyalar:[[r.blob,ad+'.'+r.ext]]};
    });
  }else{
    S.durum(st.sahneler.length===1?T('Görsel hazırlanıyor…','Preparing the image…'):T(st.sahneler.length+' slayt hazırlanıyor…','Preparing '+st.sahneler.length+' slides…'));
    is=M.exportAllPng(proje()).then(function(bl){
      if(!bl||!bl.length)throw new Error('bos');
      var top=0;bl.forEach(function(x){top+=x.size});
      return {k:{tur:'karusel',ad:ad,mime:'image/png',boyut:top,kareler:bl,en:a[0],boy:a[1],sure:0,sayfa:bl.length},dosyalar:bl.map(function(x,i){return [x,ad+(bl.length>1?'-'+iki(i+1):'')+'.png']})};
    });
  }
  is.then(function(c){
    var gizli=gz?gz.bitir():false;gz=null;
    /* kvux6 inceleme #1: kayıt bitti; kayıt bloğu gizlenir, kilit ve kabuk işareti kalkar: aşağıdaki yönlendirmede tarayıcı "Siteden ayrılsın mı?" demez */
    if(VID){if(ac&&st&&st.iptal===ac)st.iptal=null;if(R.kayit)R.kayit.hidden=true;KE.kayitBitti()}
    var k=ekDoldur(c.k,j.taslak);
    if(gizli&&st===st0){liGizliUyar(b,c,k,j,st0,an);return}
    return liGonder(c,k,j);
  }).catch(function(e){
    if(gz){gz.bitir();gz=null}
    if(e&&e.name==='AbortError'){var i=T('Kayıt iptal edildi.','Recording cancelled.');aktarNot(i);S.durum(i)}
    else if(VID){var m=hataMetni(e);aktarNot(m,'hata');S.durum(m)}
    /* gk2ux3: neden + "Kod:" + "Yeniden dene" (KD ile aynı kutu; duyuruyu da o yapar) */
    else{var bir=!!st&&st.sahneler.length===1,kd=liKod(e);
      KE.aktarHata(bir?T('Görsel hazırlanamadı.','Couldn’t prepare the image.'):T('Slaytlar hazırlanamadı.','Couldn’t prepare the slides.'),
        bir?T('Tarayıcın görseli dosyaya çeviremedi.','Your browser couldn’t turn it into a file.'):T('Tarayıcın slaytları dosyaya çeviremedi.','Your browser couldn’t turn them into files.'),kd,function(){liEkle(b)},b)}
  }).then(function(){
    if(st){if(ac&&st.iptal===ac)st.iptal=null;if(VID&&R.kayit)R.kayit.hidden=true;mesgul(false)}
    pasif(b,false);b.removeAttribute('aria-busy');
  });
}
/* LinkedIn'e götürür: kayıt tarayıcıda saklanır ve ?ek= ile gönderiye dönülür; saklanamazsa dosya indirilir */
function liGonder(c,k,j){
  return liYaz(k).then(function(){
    S.durum(T('Hazır. LinkedIn gönderine dönülüyor…','Ready. Going back to your LinkedIn post…'));
    location.href=(j.dil==='en'?'/en/':'/')+'?ek='+encodeURIComponent(k.id);
  },function(){
    /* tarayıcı saklayamadı (gizli pencere, dolu disk): dosya yine de kullanıcıda kalsın */
    var z=Promise.resolve();
    c.dosyalar.forEach(function(x,i){z=z.then(function(){indir(x[0],x[1]);return i<c.dosyalar.length-1?bekle(400):null})});
    return z.then(function(){var m=T('Tarayıcı dosyayı saklayamadı; bunun yerine indirildi. LinkedIn sayfasında “Medya ekle” › “Cihazından yükle” ile ekleyebilirsin.','The browser couldn’t store the file, so it was downloaded instead. On the LinkedIn page, attach it with “Add media” › “Upload from your device”.');aktarNot(m,'uyari');S.durum(m)});
  });
}
/* kvux13: gerçek zamanlı kayıt gizli sekmede kare atlamış olabilir: Video'nun İndir uyarısıyla aynı söz (KE.aktarUyari, tek duyuru). "Yeniden kaydet"
   kaydı baştan alır (ses kapısından yine geçer); "Bu hâliyle ekle" aynı kaydı götürür, kayıttan sonra kurgu değiştiyse (liAnlik farklı) eski kaydı
   götürmez, yeniden kaydı önerir. Odak başlatan düğmede kalır (kutu görünür alana gelir) */
function liGizliUyar(b,c,k,j,st0,an){
  var B=T('Kayıt sırasında sekmeden çıktın; videoda takılma olabilir.','You left this tab during recording; the video may stutter.'),yk=T('Yeniden kaydet','Record again');
  KE.aktarUyari(B,T('Önizlemeyi izleyip yeniden kaydet ya da bu hâliyle LinkedIn gönderine ekle.','Watch the preview, then record again or attach it to your LinkedIn post as it is.'),function(){liEkle(b)},b,
    {etiket:yk,ikinci:{ad:T('Bu hâliyle ekle','Attach as it is'),fn:function(){
      if(!st||st!==st0||st.mesgul)return;
      if(!liAyni(an,liAnlik())){KE.aktarUyari(T('Kayıttan sonra videoyu değiştirdin; bu kayıt güncel değil.','You changed the video after recording; this recording is out of date.'),T('Güncel hâli için yeniden kaydet.','Record again to use the current version.'),function(){liEkle(b)},b,{etiket:yk});return}
      mesgul(true,true);pasif(b,true);b.setAttribute('aria-busy','true');
      var son=function(){if(st===st0)mesgul(false);pasif(b,false);b.removeAttribute('aria-busy')};
      liGonder(c,k,j).then(son,son);
    }}});
}
/* kurgunun o anki hâli: düz alanlar metin olarak, görsel/klip/ses/logo nesneleri başvuruyla (proje() her çağrıda yeni nesne verir) */
function liAnlik(){
  var p=proje(),r=[p.logo,p.bgImage];p.logo=p.bgImage=null;
  p.scenes.forEach(function(x){r.push(x.image,x.audio);x.image=x.audio=null});
  return {j:JSON.stringify(p),r:r};
}
function liAyni(a,b){if(!a||!b||a.j!==b.j||a.r.length!==b.r.length)return false;for(var i=0;i<a.r.length;i++)if(a.r[i]!==b.r[i])return false;return true}
liKur();
if(window.MutationObserver)new MutationObserver(liKur).observe(kok,{childList:true});
/* ══ LinkedIn bloğu sonu ══ */
})();
