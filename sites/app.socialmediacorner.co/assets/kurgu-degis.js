/* Stüdyo · Kurgu — tembel modül (Faz 11): dışa aktarma işleri, görsel değiştir penceresi, stok seçici (arama/video seçimi;
   ızgara çizimi studyo-kurgu.js'te). studyo-kurgu-ek.js ve studyo-kurgu.js'ten taşındı; davranış aynı. İlk tıklamada (ya da boşta
   önceden) import() ile gelir: window.ckModul['kurgu-degis'].kur(ctx) API döner. Paylaşılan durum ctx getter/setter ile okunur. */
(function(){'use strict';
var MK=window.ckModul=window.ckModul||{};if(MK['kurgu-degis'])return;
MK['kurgu-degis']={kur:function(ctx){
var AZ=ctx.AZ,EN=ctx.EN,MOD=ctx.MOD,S=ctx.S,T=ctx.T,VID=ctx.VID,aramaMetni=ctx.aramaMetni,baskaDugme=ctx.baskaDugme,baskaVideo=ctx.baskaVideo,bekle=ctx.bekle,boyut=ctx.boyut,d=ctx.d,dby=ctx.dby,
denemeDurum=ctx.denemeDurum,denemeKalan=ctx.denemeKalan,dis=ctx.dis,dugme=ctx.dugme,el=ctx.el,gTercih=ctx.gTercih,girisYol=ctx.girisYol,gorselNesne=ctx.gorselNesne,gorselYenile=ctx.gorselYenile,guncelle=ctx.guncelle,iki=ctx.iki,
ikon=ctx.ikon,ilk4=ctx.ilk4,DURAK=ctx.DURAK,indir=ctx.indir,kilitSatir=ctx.kilitSatir,kunye=ctx.kunye,medyaAd=ctx.medyaAd,medyaTur=ctx.medyaTur,
odakHedef=ctx.odakHedef,oynatYaz=ctx.oynatYaz,pasif=ctx.pasif,pasifMi=ctx.pasifMi,proje=ctx.proje,sahneNo=ctx.sahneNo,sahneyeGit=ctx.sahneyeGit,slaytGit=ctx.slaytGit,slug=ctx.slug,stokHata=ctx.stokHata,stokKilit=ctx.stokKilit,
stokVar=ctx.stokVar,stokYayin=ctx.stokYayin,stokYonu=ctx.stokYonu,sureSoz=ctx.sureSoz,tekil=ctx.tekil,tekilK=ctx.tekilK,vidBirak=ctx.vidBirak,vidKunye=ctx.vidKunye;
var KE=ctx.KE,aktarNot=KE.aktarNot,aktarHata=KE.aktarHata||function(){},bildir=KE.bildir||S.toast,bildirKapat=KE.bildirKapat||function(){},hataMetni=KE.hataMetni,ilerleYaz=KE.ilerleYaz,mesgul=KE.mesgul,sure=KE.sure,yerelBirak=KE.yerelBirak,vidSekmeVar=KE.vidSekmeVar,
vidAc=ctx.vidAc,vidGecerli=ctx.vidGecerli,vidKirpilir=ctx.vidKirpilir,vidKoy=ctx.vidKoy,vidSnParam=ctx.vidSnParam,vidSureSinif=ctx.vidSureSinif,pxSrc=ctx.pxSrc;
/* ---- dışa aktarma (düğmeler studyo-kurgu-ek.js aktarKur'da) ---- */
/* kvux4: video dışa aktarması gkux7 sözleşmesinde. Bitiş durumları tek tabloda (kvux YOL §kvux4):
   - başarı: bildirim "MP4 indirmesi başladı." (biçim kaydın kendi biçimi r.ext; WebM düğmedeki gibi yazılır), ses açıkken sesi hazır olmayan sahne varsa
     "(n sahne sessiz)" eki; notta sonraki adım "Paylaşmaya hazır · Yayınla / Paylaş" (KE.aktarHazir; WebM'de "Instagram dışında paylaşmaya
     hazır"). S.durum yok (tek duyuru).
   - tarayıcı sesi almadı (seslendirme vardı, r.audio===false) ya da kayıt sırasında sekme gizlendi (KE.gizliIzle): bildirim yok,
     kartta kit uyarı kutusu + "Yeniden indir" (KE.aktarUyari, S.durum bir kez). Dosya yine iner.
   - hata: kartta tek hata kutusu "Video kaydedilemedi." + neden + kod + "Yeniden dene" (KE.aktarHata, S.durum bir kez). Kodlar:
     video_unsupported (yeniden deneme yok), empty_video, kodek (NotSupportedError), tuval (SecurityError), kayit_hata (öteki). Ham metin yok.
   - iptal: eskisi gibi not + S.durum.
   Bitişte odak gizlenen kayıt bloğunda (İptal) ya da sayfa gövdesinde kaldıysa İndir'e döner. Motor (studyo-motor.js) ve dosya adı aynı. */
var aktarUyari=KE.aktarUyari||function(){},aktarHazir=KE.aktarHazir||function(){},gizliIzle=KE.gizliIzle||function(){return {bitir:function(){return false}}};
function vidHataKod(sorun){var m=sorun&&sorun.message,n=sorun&&sorun.name;return m==='video_unsupported'||m==='empty_video'?m:n==='NotSupportedError'?'kodek':n==='SecurityError'?'tuval':'kayit_hata'}
function vidHata(e){var k=vidHataKod(e);aktarHata(T('Video kaydedilemedi.','Couldn’t record the video.'),hataMetni({message:k}),k,k==='video_unsupported'?null:videoAktar,ctx.R.videoB)}
/* "ses açık": kullanıcının gördüğü seslendirme kutusu işaretli (özellik kapalıyken kutu işaretsiz görünür); sesi hazır olmayan sahne sayısı */
function sessizSahne(){var KS=ctx.KS,R=ctx.R;return VID&&KS&&typeof KS.sesEksik==='function'&&R.sesAc&&R.sesAc.checked&&ctx.st.ses&&ctx.st.ses.acik?KS.sesEksik().length:0}
/* kvux11 (DG-C1): kayıttan önce ses kapısı (KS.sesHazirMi): sesi hazır olmayan sahne varsa onay; "Sessiz indir" bu işi gecti=true ile
   yeniden çağırır (Yeniden dene / Yeniden indir tıkları kapıdan yine geçer). "(n sahne sessiz)" eki kvux4'teki gibi */
function videoAktar(gecti){
  if(ctx.st.mesgul)return;
  aktarHata('');aktarUyari('');
  if(!ctx.M.videoFormat()){vidHata({message:'video_unsupported'});return}
  var KS=ctx.KS;if(gecti!==true&&KS&&typeof KS.sesHazirMi==='function'&&!KS.sesHazirMi(function(){videoAktar(true)},ctx.R.videoB))return;
  /* F2: seslendirme varsa ortak ses bağlamı bu tıklamada (jest içinde) açılır; Safari yeni bağlamı askıda tutarsa motor onu kullanır */
  var sesli=VID&&ctx.st.sahneler.some(function(s){return !!ctx.sesTampon(s)});if(sesli)ctx.sesCtx();
  var ac=new AbortController(),st0=ctx.st;st0.iptal=ac;
  if(st0.oynat)st0.oynat.pause();mesgul(true);aktarNot('');
  ctx.R.kayit.hidden=false;ilerleYaz(0);
  S.durum(T('Video kaydı başladı. Yaklaşık '+sureSoz(st0.toplam)+' sürer.','Video recording started. It takes about '+sureSoz(st0.toplam)+'.'));
  var ad='smc-'+slug()+'.',gz=gizliIzle(),sessiz=sessizSahne(),indi=false,is;
  function bitir(){
    if(ctx.st!==st0||st0.iptal!==ac)return;
    var R=ctx.R,a=d.activeElement,kd=R.kayit&&a&&typeof R.kayit.contains==='function'&&R.kayit.contains(a);
    st0.iptal=null;R.kayit.hidden=true;mesgul(false);
    if(R.videoB&&R.videoB.isConnected!==false&&(!a||a===d.body||kd)&&R.videoB.focus)R.videoB.focus();
  }
  /* inceleme: motor eşzamanlı atarsa da aynı ret yolu (gizliIzle dinleyicisi kalkar, kutu çıkar) */
  try{is=ctx.M.exportVideo(proje(),{signal:ac.signal,onProgress:ilerleYaz})}catch(e0){is=Promise.reject(e0)}
  is.then(function(r){
    var gizli=gz.bitir(),B=r.ext==='webm'?'WebM':String(r.ext||'').toLocaleUpperCase('en-US'),sesYok=sesli&&r.audio===false;
    indir(r.blob,ad+r.ext);indi=true;
    if(sesYok||gizli){
      aktarUyari(sesYok?T('Video sessiz kaydedildi.','The video was recorded without sound.'):T('Kayıt sırasında sekmeden çıktın; videoda takılma olabilir.','You left this tab during recording; the video may stutter.'),
        sesYok&&gizli?T('Tarayıcı seslendirmeyi kayda almadı; kayıt sırasında sekmeden de çıktın. Önizlemeyi bir kez oynatıp yeniden indir.','Your browser didn’t record the voiceover, and you left this tab during recording. Play the preview once, then download again.')
        :sesYok?T('Tarayıcı seslendirmeyi kayda almadı. Önizlemeyi bir kez oynatıp yeniden indir.','Your browser didn’t record the voiceover. Play the preview once, then download again.')
        :T('Önizlemeyi izleyip gerekirse yeniden indir.','Watch the preview and download again if needed.'),videoAktar,ctx.R.videoB);
      return;
    }
    bildir(sessiz?T(B+' indirmesi başladı ('+sessiz+' sahne sessiz).',B+' download started ('+sessiz+(sessiz===1?' scene':' scenes')+' silent).'):T(B+' indirmesi başladı.',B+' download started.'));
    aktarHazir(r.ext==='webm');
  },function(e){
    gz.bitir();
    if(e&&e.name==='AbortError'){aktarNot(T('Kayıt iptal edildi.','Recording cancelled.'));S.durum(T('Kayıt iptal edildi.','Recording cancelled.'))}
    else vidHata(e);
  /* dosya inmişse sonraki adımdaki bir aksaklık "kaydedilemedi" demez (dosya inmiştir) */
  }).then(bitir,function(e){bitir();if(!indi)vidHata(e)});
}
/* gkux7 (DG-A5-1/2, AK-A5-2, O5): indirmeyi tarayıcı yapar; sayfa yalnız başlattığını bilir ("indirildi" denmez, izin reddi görünmez).
   Tek duyuru: başarı yalnız bildirim (bildir(), kendi canlı bölgesi); aktarNot yalnız ilerlemede ("3 / 7 dosya…") görünür, bitince boşalır;
   hepsiAktar'ın başlangıcı ("7 slayt hazırlanıyor…") ayrı olay olarak bir kez S.durum'la duyurulur.
   Hata: kartta tek kutu (aktarHata: başlık + neden + kod + "Yeniden dene"), S.durum bir kez. Kod: motorun boş blob reddi (studyo-motor.js
   canvasBlob) png_fail, öteki düşüşler (kirli tuval SecurityError, ready reddi) png_hata; indirme zinciri yarıda kalırsa indir_hata ve
   kaç dosyanın başladığı yazılır. Ham hata metni gösterilmez. "Yeniden dene" hatadaki slaytı/sahneyi indirir. Başarı bildirimi bildir()
   ile: kit "Geri al" bildirimi açıkken kit bölgesine gider (üst üste binmez). Motor, PNG boyutu ve dosya adları aynı. */
function pngKod(sorun){return sorun&&sorun.message==='png_fail'?'png_fail':'png_hata'}
/* gkux16 (K1): tek görsel (studyo-kurgu.js st.tek) — sıra numarası yok: dosya smc-<ad>.png, metinler "PNG indirmesi başladı." */
function tekMi(){return !!(ctx.tekMi&&ctx.tekMi())}
/* gk2ux3 (Y3): Görsel'de tek slayt da tek görseldir; dosya numarasız, metin tekil (Video'nun tek sahnesi aynı kalır) */
function bizimTek(n){return tekMi()||(!VID&&n===1)}
/* gk2ux5: Görsel'de hata kutusunun ikinci yolu: istenen biçim olmadıysa ötekiyle tek tıkta indir. Tek slaytta PNG'nin ötekisi PDF, PDF'inki PNG */
function pngYolu(n){return VID?null:bizimTek(n)?{ad:T('PNG olarak indir','Download as PNG'),fn:pngAktar}:{ad:T('PNG olarak indir','Download as PNG'),fn:hepsiAktar}}
function pdfYolu(){return VID?null:{ad:T('PDF olarak indir','Download as PDF'),fn:pdfAktar}}
function slaytYolu(n){return bizimTek(n)?pdfYolu():{ad:T('Yalnız bu slaytı indir','Download only this slide'),fn:pngAktar}}
function pngAktar(ix){
  if(ctx.st.mesgul)return;
  var n=ctx.st.sahneler.length,i=typeof ix==='number'&&ix>=0&&ix<n?ix:(VID?(ctx.st.oynat?sahneNo(ctx.st.oynat.time):0):ctx.st.slayt);
  bildirKapat();mesgul(true,true);aktarNot('');aktarHata('');
  var tk=bizimTek(n);
  ctx.M.exportPng(proje(),i).then(function(b){
    indir(b,'smc-'+slug()+(tk?'':'-'+iki(i+1))+'.png');
    bildir(tk?T('PNG indirmesi başladı.','PNG download started.'):VID?T((i+1)+'. sahnenin PNG indirmesi başladı.','Scene '+(i+1)+' PNG download started.'):T((i+1)+'. slaytın PNG indirmesi başladı.','Slide '+(i+1)+' PNG download started.'));
  },function(e){
    aktarHata(tk?T('PNG oluşturulamadı.','Couldn’t create the PNG.'):VID?T((i+1)+'. sahnenin PNG’si oluşturulamadı.','Couldn’t create the PNG for scene '+(i+1)+'.'):T((i+1)+'. slaytın PNG’si oluşturulamadı.','Couldn’t create the PNG for slide '+(i+1)+'.'),VID?T('Tarayıcı kareyi dosyaya çeviremedi.','Your browser couldn’t turn the frame into a file.'):tk?T('Tarayıcı görseli dosyaya çeviremedi.','Your browser couldn’t turn the image into a file.'):T('Tarayıcı slaytı dosyaya çeviremedi.','Your browser couldn’t turn the slide into a file.'),pngKod(e),function(){pngAktar(i)},ctx.R.pngB,pdfYolu());
  }).then(function(){mesgul(false)});
}
function hepsiAktar(){
  if(ctx.st.mesgul)return;
  var s=slug(),n=ctx.st.sahneler.length,hz=T(n+' slayt hazırlanıyor…','Preparing '+n+(n===1?' slide…':' slides…')),k=0,hazir=false,tk=bizimTek(n);
  if(tk)hz=T('Görsel hazırlanıyor…','Preparing the image…');
  /* başlangıç ayrı bir olay: bir kez duyurulur (başarı bitişte yalnız bildirimde) */
  bildirKapat();mesgul(true);aktarHata('');aktarNot(hz);S.durum(hz);
  ctx.M.exportAllPng(proje()).then(function(bl){
    hazir=true;var z=Promise.resolve();
    bl.forEach(function(b,i){z=z.then(function(){indir(b,'smc-'+s+(tk?'':'-'+iki(i+1))+'.png');k=i+1;aktarNot(T((i+1)+' / '+bl.length+' dosya…',(i+1)+' / '+bl.length+(bl.length===1?' file…':' files…')));return i<bl.length-1?bekle(400):null})});
    return z.then(function(){aktarNot('');bildir(tk?T('PNG indirmesi başladı.','PNG download started.'):T(bl.length+' dosyanın indirmesi başlatıldı; tarayıcı izin sorarsa “İzin ver”i seç.','Started downloading '+bl.length+(bl.length===1?' file':' files')+'; if your browser asks, choose “Allow”.'))});
  }).catch(function(e){
    aktarNot('');
    if(hazir)aktarHata(T('İndirme yarıda kaldı.','The download stopped partway.'),T(k+' / '+n+' dosyanın indirmesi başladı; gerisi başlatılamadı.','Started '+k+' of '+n+' downloads; the rest couldn’t start.'),'indir_hata',hepsiAktar,ctx.R.hepsiB,slaytYolu(n));
    else if(tk)aktarHata(T('PNG oluşturulamadı.','Couldn’t create the PNG.'),T('Tarayıcı görseli dosyaya çeviremedi.','Your browser couldn’t turn the image into a file.'),pngKod(e),hepsiAktar,ctx.R.hepsiB,slaytYolu(n));
    else aktarHata(T('PNG dosyaları oluşturulamadı.','Couldn’t create the PNG files.'),T('Tarayıcı slaytları dosyaya çeviremedi.','Your browser couldn’t turn the slides into files.'),pngKod(e),hepsiAktar,ctx.R.hepsiB,slaytYolu(n));
  }).then(function(){mesgul(false)});
}
/* gkux17 (K2, Berkay kararı): "Tümü (PDF)" tamamen istemcide. Motorun PNG'siyle aynı çizim (SmcMotor.drawSlide = exportPng'nin renderFrame'i,
   oran boyutunda tuval) → JPEG (toBlob image/jpeg 0.9) → elle yazılmış PDF 1.4: her slayt bir sayfa, sayfa slayt oranında (1 px = 0,75 pt),
   görüntü /DCTDecode XObject. Harici kütüphane, servis ve sunucu CPU'su yok. Bellek: slaytlar sırayla çizilir, tuval bitince sıfırlanır
   (width=0); JPEG'ler Blob kalır (büyük ArrayBuffer açılmaz), yalnız ilk 64 KB SOF için okunur, PDF Blob parçalarından kurulur.
   Tek duyuru (gkux7 kalıbı): başlangıç bir kez S.durum; "PDF hazırlanıyor… 3/10" yalnız aktarNot'ta (görsel, canlı bölge değil), bitince
   boşalır; başarı yalnız bildirimde. Hata: tek kutu, kod pdf_hata (çizim/JPEG/PDF) ya da indir_hata (indirme başlatılamadı), "Yeniden dene"
   pdfAktar. Dosya adı PNG kalıbında: smc-<ad>.pdf. Tek görselde de çalışır (1 sayfa). */
var PDF_PT=0.75,PDF_JPEG_Q=0.9;
function pdfSayi(v){return String(Math.round(v*100)/100)}
function pdfBayt(s){var u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i)&255;return u}
/* JPEG başlığı: SOI + ilk SOF işaretinden genişlik, yükseklik, bileşen sayısı; JPEG değilse null */
function jpegBilgi(u){
  if(!u||u.length<4||u[0]!==0xFF||u[1]!==0xD8)return null;
  var i=2;
  while(i+9<u.length){
    if(u[i]!==0xFF){i++;continue}
    var m=u[i+1];
    if(m===0xFF){i++;continue}
    if(m===0x01||(m>=0xD0&&m<=0xD8)){i+=2;continue}
    if(m===0xD9||m===0xDA)return null;
    var L=(u[i+2]<<8)|u[i+3];
    if(m>=0xC0&&m<=0xCF&&m!==0xC4&&m!==0xC8&&m!==0xCC)return {h:(u[i+5]<<8)|u[i+6],w:(u[i+7]<<8)|u[i+8],n:u[i+9]};
    i+=2+L;
  }
  return null;
}
/* sayfalar: [{jpg:Blob, w, h, n}] (w×h piksel, n bileşen) → application/pdf Blob. Nesneler: 1 katalog, 2 sayfa ağacı, 3 bilgi; slayt k için
   sayfa 4+3k, içerik 5+3k, görüntü 6+3k. xref girdileri 20 bayt; ofsetler parçaların bayt boyundan sayılır (Blob kopyalanmaz). */
function pdfYap(sayfalar){
  var parca=[],boy=0,ofs=[],n=sayfalar.length,top=3+3*n;
  function ekle(x,b){parca.push(x);boy+=b}
  function yaz(s){var u=pdfBayt(s);ekle(u,u.length)}
  function nesne(no,s){ofs[no]=boy;yaz(no+' 0 obj\n'+s+'\nendobj\n')}
  yaz('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  var kids=[];for(var k=0;k<n;k++)kids.push((4+3*k)+' 0 R');
  nesne(1,'<< /Type /Catalog /Pages 2 0 R >>');
  nesne(2,'<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+n+' >>');
  nesne(3,'<< /Producer (Social Media Corner) >>');
  sayfalar.forEach(function(s,k){
    var pw=pdfSayi(s.w*PDF_PT),ph=pdfSayi(s.h*PDF_PT),ic='q '+pw+' 0 0 '+ph+' 0 0 cm /Im0 Do Q';
    var cs=s.n===1?'/DeviceGray':s.n===4?'/DeviceCMYK /Decode [1 0 1 0 1 0 1 0]':'/DeviceRGB';
    nesne(4+3*k,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+pw+' '+ph+'] /Resources << /XObject << /Im0 '+(6+3*k)+' 0 R >> >> /Contents '+(5+3*k)+' 0 R >>');
    nesne(5+3*k,'<< /Length '+ic.length+' >>\nstream\n'+ic+'\nendstream');
    ofs[6+3*k]=boy;
    yaz((6+3*k)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width '+s.w+' /Height '+s.h+' /ColorSpace '+cs+' /BitsPerComponent 8 /Filter /DCTDecode /Length '+s.jpg.size+' >>\nstream\n');
    ekle(s.jpg,s.jpg.size);yaz('\nendstream\nendobj\n');
  });
  var x=boy,t='xref\n0 '+(top+1)+'\n0000000000 65535 f \n';
  for(var i=1;i<=top;i++)t+=('000000000'+ofs[i]).slice(-10)+' 00000 n \n';
  yaz(t+'trailer\n<< /Size '+(top+1)+' /Root 1 0 R /Info 3 0 R >>\nstartxref\n'+x+'\n%%EOF\n');
  return new Blob(parca,{type:'application/pdf'});
}
function pdfHata(){return new Error('pdf_hata')}
/* Blob.arrayBuffer yoksa (eski Safari) FileReader */
function basOku(b){
  if(typeof b.arrayBuffer==='function')return b.arrayBuffer();
  return new Promise(function(ok,red){var r=new FileReader();r.onload=function(){ok(r.result)};r.onerror=function(){red(pdfHata())};r.readAsArrayBuffer(b)});
}
/* bir slayt: motor çizer (exportPng ile aynı renderFrame), JPEG Blob + SOF bilgisi; tuval hemen bırakılır */
function pdfSlayt(p,i,W,H){
  return new Promise(function(ok,red){
    var cv=d.createElement('canvas');cv.width=W;cv.height=H;
    var c=cv.getContext&&cv.getContext('2d');if(!c){red(pdfHata());return}
    c.fillStyle='#fff';c.fillRect(0,0,W,H);ctx.M.drawSlide(c,p,i);
    cv.toBlob(function(b){cv.width=0;cv.height=0;if(b&&b.size)ok(b);else red(pdfHata())},'image/jpeg',PDF_JPEG_Q);
  }).then(function(b){
    return basOku(b.slice(0,65536)).then(function(ab){var j=jpegBilgi(new Uint8Array(ab));if(!j||!j.w||!j.h)throw pdfHata();return {jpg:b,w:j.w,h:j.h,n:j.n}});
  });
}
function pdfAktar(){
  if(ctx.st.mesgul)return;
  var M=ctx.M,p=proje(),n=ctx.st.sahneler.length,tk=bizimTek(n),ad='smc-'+slug()+'.pdf',hazir=false;
  var hz=tk?T('PDF hazırlanıyor…','Preparing the PDF…'):T(n+' sayfalık PDF hazırlanıyor…','Preparing a '+n+'-page PDF…');
  bildirKapat();mesgul(true);aktarHata('');aktarNot(hz);S.durum(hz);
  Promise.resolve(M&&typeof M.ready==='function'?M.ready():null).then(function(){
    if(!M||typeof M.drawSlide!=='function'||!n)throw pdfHata();
    var a=M.aspects&&(M.aspects[p.aspect]||M.aspects['9:16']);if(!a)throw pdfHata();
    var sayfalar=[],z=Promise.resolve();
    for(var i=0;i<n;i++)(function(i){z=z.then(function(){return pdfSlayt(p,i,a[0],a[1])}).then(function(s){sayfalar.push(s);if(!tk)aktarNot(T('PDF hazırlanıyor… ','Preparing the PDF… ')+(i+1)+'/'+n)})})(i);
    return z.then(function(){var b=pdfYap(sayfalar);sayfalar.length=0;return b});
  }).then(function(b){
    /* inceleme: tek sayfa 40 ms'lik duyuru gecikmesinden önce bitebilir; bekleyen başlangıç duyurusu iptal edilir (son okunan "hazırlanıyor" olmasın) */
    S.durum('');hazir=true;var mb=b.size/1048576,boyut=mb<1?Math.max(1,Math.round(b.size/1024))+' KB':(EN?mb.toFixed(1):mb.toFixed(1).replace('.',','))+' MB';
    indir(b,ad);aktarNot('');
    bildir(tk?T('PDF indirmesi başladı ('+boyut+').','PDF download started ('+boyut+').'):T('PDF indirmesi başladı: '+n+' sayfa, '+boyut+'.','PDF download started: '+n+' pages, '+boyut+'.'));
  }).catch(function(){
    aktarNot('');
    if(hazir)aktarHata(T('PDF indirmesi başlatılamadı.','Couldn’t start the PDF download.'),T('Dosya hazırdı ama tarayıcı indirmeyi başlatmadı.','The file was ready, but your browser didn’t start the download.'),'indir_hata',pdfAktar,ctx.R.pdfB,pngYolu(n));
    else aktarHata(T('PDF oluşturulamadı.','Couldn’t create the PDF.'),tk?T('Tarayıcı görseli PDF’e çeviremedi.','Your browser couldn’t turn the image into a PDF.'):T('Tarayıcı slaytları PDF’e çeviremedi.','Your browser couldn’t turn the slides into a PDF.'),'pdf_hata',pdfAktar,ctx.R.pdfB,pngYolu(n));
  }).then(function(){mesgul(false)});
}
/* ---- görsel değiştir penceresi ----
   gkux10 (AK-A3-6, GR-A3b-1/2, DG-M1 KD kısmı): karuselde terim "slayt" (Video'da "sahne"; VID dalı, tekil() ile aynı kural).
   Tek kapatma: başlıkta yalnız ✕ "Kapat"; ayakta sağdaki düğme son slayta kadar "Sonraki", son slaytta "Bitti" (pencereyi kapatır)
   ve pencerenin tek dolgulu düğmesi (kit ck-btn--birincil: mürekkep; amber yalnız sayfanın data-ck-birincil'inde, panel.js
   diyaloğu birincil adayından çıkarır). Sonda pasif kalıp ipucu açan "Sonraki" yok (orada Esc ilk basışta kapatır); ilk slaytta
   pasif "Önceki"nin ipucu odakta/fare üstündeyken ortak Esc zinciri (ust-hesap.js) önce ipucuyu gizler (WCAG 1.4.13).
   Bitti'ye dönüşten sonra 400 ms ve çift tıkın ikinci tıkı yok sayılır (art arda "Sonraki" pencereyi kapatmasın); son slayta
   gelişte durum duyurusu Bitti'nin kapattığını söyler.
   "Bu slaytı beğendim" aria-pressed geçişli btn-cizgi + ✓ (basılıyken); geçiş yerinde kalır, ilerleme "Sonraki"de. Düğme ile şerit
   ✓'si aynı durumu gösterir (degisTamam): medyası hazır slayt basılı açılır; kapatınca şeritteki ✓ de kalkar (begen===false, o anki
   medyaya bağlı: begenRef; medya değişince slayt yeniden medyasına göre hazır sayılır).
   kv2ux7: "Beğendim" seçenek listesinde değil, "1. sahne / 5" başlığının yanında ayrı geçiş düğmesi (tam adı aria-label'da);
   altında "Şeritte işaretlenir". Liste yalnız medya kaynaklarıdır; görselsizde seçim bir kez, "Görselsiz (renk) ✓" satırında yazar.
   Başlık sayacı konum söyler ("7 slayttan 3." / "Slide 3 of 7"); hazır sayısı yok (✓ şeritte kalır). */
function kisaMetin(z){var m=String(z.text||z.sub||'').replace(/\*/g,'').replace(/\s+/g,' ').trim();return m.length>42?m.slice(0,40)+'…':m}
function degisTamam(z){if(z.begen===false&&z.begenRef===(z.gorsel||z.video||null))return false;var t=medyaTur(z);return !!z.begen||t==='video'||t==='foto'||t==='yerel'||t==='varlik'}
/* bayat popstate koruması: studyo-kabuk.js'teki geriGit/geriYut ile aynı ortak sayaç (window.smcGeri) */
function geriGit(){window.smcGeri=(window.smcGeri|0)+1;history.back()}
function geriYut(e){if(e.smcYut===undefined){e.smcYut=(window.smcGeri|0)>0;if(e.smcYut)window.smcGeri--}return e.smcYut}
function degisKur(){
  if(ctx.DG)return ctx.DG;
  var x={},dlg=el('dialog','kr-degis');dlg.id='kr-degis';dlg.setAttribute('aria-labelledby','kr-degis-h');dlg.setAttribute('aria-describedby','kr-degis-ipucu');
  var ic=el('div','kr-degis-ic');dlg.appendChild(ic);x.ic=ic;
  var bas=el('div','kr-degis-bas');
  var h=el('h2','kr-degis-h',T('Medyayı değiştir','Swap media'));h.id='kr-degis-h';h.tabIndex=-1;bas.appendChild(h);
  x.say=el('span','kr-degis-say');bas.appendChild(x.say);
  var kp=dugme('btn-hafif kr-ikon-d kr-degis-kapat','kapat',null,T('Kapat','Close'));bas.appendChild(kp);ic.appendChild(bas);
  x.serit=el('ol','kr-degis-serit');x.serit.setAttribute('aria-label',VID?T('Sahneler','Scenes'):T('Slaytlar','Slides'));ic.appendChild(x.serit);
  var gv=el('div','kr-degis-govde');
  x.sahne=el('div','kr-degis-sahne');x.cv=el('canvas','kr-degis-cv');x.cv.setAttribute('role','img');x.sahne.appendChild(x.cv);gv.appendChild(x.sahne);
  var yan=el('div','kr-degis-yan');
  x.ust=el('div','kr-degis-ust');x.no=el('h3','kr-degis-no');x.ust.appendChild(x.no);yan.appendChild(x.ust);
  x.begenNot=el('p','ipucu kr-degis-begen-not',T('Şeritte işaretlenir','Marked in the strip'));x.begenNot.id='kr-degis-begen-not';x.ust.appendChild(x.begenNot);
  x.metin=el('p','kr-degis-metin');yan.appendChild(x.metin);
  x.bilgi=el('div','kr-degis-bilgi');yan.appendChild(x.bilgi);
  var sh=el('p','kr-degis-sec-h',VID?T('Bu sahne için','For this scene'):T('Bu slayt için','For this slide'));sh.id='kr-degis-sec-h';yan.appendChild(sh);x.secH=sh;
  x.sec=el('div','kr-degis-sec');x.sec.setAttribute('role','group');x.sec.setAttribute('aria-labelledby','kr-degis-sec-h');yan.appendChild(x.sec);
  x.hata=el('p','alan-hata kr-degis-hata');x.hata.setAttribute('role','alert');yan.appendChild(x.hata);
  yan.appendChild(el('p','ipucu kr-degis-not',T('Yüklediğin dosya yalnız bu sekmede kalır (kaydedilmez); PNG, JPG ya da WebP, en fazla 5 MB.','Your upload stays in this tab only (not saved); PNG, JPG or WebP, up to 5 MB.')));
  gv.appendChild(yan);ic.appendChild(gv);
  var alt=el('div','kr-degis-alt');
  x.onc=dugme('btn-cizgi kr-degis-onc','geri',T('Önceki','Previous'));alt.appendChild(x.onc);
  var ip=el('p','ipucu kr-degis-ipucu',VID?T('← → ile sahneler arasında geç · Esc kapatır','Use ← → to move between scenes · Esc closes'):T('← → ile slaytlar arasında geç · Esc kapatır','Use ← → to move between slides · Esc closes'));ip.id='kr-degis-ipucu';alt.appendChild(ip);x.ipucu=ip;
  x.snr=dugme('ck-btn ck-btn--birincil kr-degis-snr');x.snrSon=null;alt.appendChild(x.snr);ic.appendChild(alt);
  /* Faz 5 C-2: ilk sıradaki Önceki kapalıyken nedeni okunur (sr) ve fareyle görünür (ipucu); Sonraki hiç kapanmaz (sonda Bitti) */
  x.oncN=el('span','sr',T('Zaten ilk sıradasın.','Already at the first one.'));x.oncN.id='kr-'+MOD+'-dg-ilk';x.oncN.hidden=true;alt.appendChild(x.oncN);
  x.durum=el('p','sr');x.durum.setAttribute('role','status');ic.appendChild(x.durum);
  x.dosya=el('input','sr kr-degis-dosya');x.dosya.type='file';x.dosya.accept=ctx.TURLER.join(',');x.dosya.tabIndex=-1;x.dosya.setAttribute('aria-hidden','true');ic.appendChild(x.dosya);
  d.body.appendChild(dlg);
  x.dlg=dlg;x.h=h;x.i=0;x.acan=null;x.hist=false;
  function kapandi(){
    clearTimeout(ctx.DG_T);d.documentElement.classList.remove('kr-degis-acik');
    if(x.hist){x.hist=false;try{if(history.state&&history.state.krDegis)geriGit()}catch(e){}}
    var o=x.acan;x.acan=null;if(x.sessiz){x.sessiz=false;return}
    /* gk2ux5 inceleme: açan düğme gizlenmiş olabilir (kırpma notu, son fotoğraf kaldırılınca kapanır); görünmeyene odak verilemez */
    var gor=function(e){return !!(e&&e.isConnected&&e.getClientRects().length)};
    if(!gor(o)){var li=ctx.R.liste&&ctx.R.liste.querySelector('[data-i="'+x.i+'"]');o=li&&li.querySelector('.kr-gorsel-degis');if(!gor(o))o=ctx.R.degisB}
    if(o&&o.isConnected&&o.focus)o.focus();
  }
  x.kapandi=kapandi;
  dlg.addEventListener('close',kapandi);
  dlg.addEventListener('cancel',function(e){e.preventDefault();degisKapat()});
  kp.addEventListener('click',degisKapat);
  x.onc.addEventListener('click',function(){if(!pasifMi(x.onc))degisGit(x.i-1)});
  x.snr.addEventListener('click',function(e){if(!ctx.st)return;
    if(x.i>=ctx.st.sahneler.length-1){if(e.detail>1||Date.now()-x.snrT<400)return;degisKapat()}else degisGit(x.i+1)});
  dlg.addEventListener('keydown',function(e){
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();degisKapat();return}
    var a=d.activeElement;
    if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))){
      var sr=a&&a.classList&&a.classList.contains('kr-degis-kare');e.preventDefault();
      degisGit(x.i+(e.key==='ArrowRight'?1:-1));
      if(sr){var nb=x.serit.querySelector('[data-dg="k'+x.i+'"]');if(nb)nb.focus()}
      return;
    }
    if(e.key!=='Tab')return;
    var o=Array.prototype.filter.call(dlg.querySelectorAll('button,input:not([tabindex="-1"]),a[href],[tabindex]:not([tabindex="-1"])'),function(z){return !z.disabled&&z.getClientRects().length&&!z.closest('[hidden]')});
    if(!o.length)return;var ilk=o[0],son=o[o.length-1];
    if(e.shiftKey&&(a===ilk||a===h||!dlg.contains(a))){e.preventDefault();son.focus()}
    else if(!e.shiftKey&&(a===son||!dlg.contains(a))){e.preventDefault();ilk.focus()}
  });
  x.dosya.addEventListener('change',function(){
    var f=x.dosya.files&&x.dosya.files[0];x.dosya.value='';if(!f||!ctx.st)return;
    var i=x.i,s=ctx.st.sahneler[i];if(!s)return;degisHata('');
    if(ctx.TURLER.indexOf(f.type)<0){degisHata(T('Yalnız PNG, JPG ya da WebP yükleyebilirsin.','Only PNG, JPG or WebP files.'));return}
    if(f.size>ctx.MAXB){degisHata(T('Dosya 5 MB’tan büyük; daha küçük bir dosya seç.','The file is over 5 MB; pick a smaller one.'));return}
    var u=URL.createObjectURL(f),im=new Image();
    im.onload=function(){
      if(!(im.naturalWidth>0)){URL.revokeObjectURL(u);degisHata(T('Görsel açılamadı.','Couldn’t open the image.'));return}
      if(!ctx.st||ctx.st.sahneler[i]!==s){URL.revokeObjectURL(u);return}
      yerelBirak(s);if(s.video){vidBirak(s.video.el);s.video=null}
      s.gorsel={img:im,id:'yerel-'+(++ctx.YEREL_N),photographer:'',photographer_url:'',url:'',alt:'',thumb:u,src:u,w:im.naturalWidth,h:im.naturalHeight,yerel:true};
      s.bekleyen=null;s.vbekleyen=null;s.elle=true;s.oto=false;s.begen=true;
      gorselYenile(i);guncelle();degisYaz();
      degisDurum(T(tekil(i)+' için kendi dosyan eklendi; yalnız bu sekmede kalır.','Your file was added to '+tekilK(i)+'; it stays in this tab only.'));
    };
    im.onerror=function(){URL.revokeObjectURL(u);degisHata(T('Görsel açılamadı; başka bir dosya dene.','Couldn’t open the image; try another file.'))};
    im.src=u;
  });
  window.addEventListener('popstate',function(e){if(geriYut(e))return;if(x.hist&&dlg.open){x.hist=false;degisKapat()}});
  window.addEventListener('resize',function(){if(dlg.open)degisZamanla()});
  ctx.DG=x;return x;
}
function degisHata(m){if(ctx.DG)ctx.DG.hata.textContent=m||''}
function degisDurum(m){if(!ctx.DG)return;ctx.DG.durum.textContent='';var x=ctx.DG;setTimeout(function(){x.durum.textContent=m||''},30)}
function degisZamanla(){clearTimeout(ctx.DG_T);ctx.DG_T=setTimeout(degisYaz,60)}
/* kvux6 (DG-B1): video kaydı sürerken pencere açılmaz: kayıt ekrandakiyle aynı kalır, sahnenin klibi kayıt ortasında bırakılmaz. Düğme
   pasif ve nedeni eylem satırında (studyo-kurgu-ek.js kayitKilit). İnceleme #3: koruma yalnız kayıt kilidine bakar (st.mesgul'a değil):
   Görsel'in PNG/PDF/Yayınla işlerinde ve kayıttan sonraki yüklemede pencere eskisi gibi açılır (düğme etkin görünüp tıklama yutulmaz) */
function kayitKilitli(){var KE=ctx.KE;return !!(KE&&typeof KE.kayitKilitli==='function'&&KE.kayitKilitli())}
function degisAc(i,tetik){
  if(!ctx.st||kayitKilitli()||!ctx.M||!ctx.st.sahneler.length)return;var x=degisKur();
  if(ctx.st.oynat&&ctx.st.oynat.playing){ctx.st.oynat.pause();oynatYaz()}
  x.i=Math.max(0,Math.min(ctx.st.sahneler.length-1,i|0));x.acan=tetik||ctx.R.degisB;x.snrT=Date.now();degisHata('');x.durum.textContent='';
  if(x.dlg.showModal){if(!x.dlg.open)x.dlg.showModal()}else x.dlg.setAttribute('open','');
  d.documentElement.classList.add('kr-degis-acik');
  if(!x.hist){try{history.pushState({krDegis:1},'');x.hist=true}catch(e){x.hist=false}}
  sahneyeGit(x.i);degisYaz();x.h.focus();
  requestAnimationFrame(function(){if(!x.dlg.open)return;degisYaz();var b=x.serit.querySelector('[aria-current]');if(b&&b.scrollIntoView){try{b.scrollIntoView({block:'nearest',inline:'center'})}catch(e){}}});
}
function degisKapat(){
  var x=ctx.DG;if(!x||!x.dlg.open)return;
  if(ctx.SK&&ctx.SK.dlg.open)ctx.SK.kapat();
  if(x.dlg.close)x.dlg.close();else{x.dlg.removeAttribute('open');x.kapandi()}
}
function degisGit(k){
  var x=ctx.DG;if(!x||!ctx.st)return;k=Math.max(0,Math.min(ctx.st.sahneler.length-1,k));
  if(k===x.i){degisYaz();return}
  x.i=k;degisHata('');sahneyeGit(k);degisYaz();
  var b=x.serit.querySelector('[data-dg="k'+k+'"]');if(b&&b.scrollIntoView){try{b.scrollIntoView({block:'nearest',inline:'center',behavior:AZ?'auto':'smooth'})}catch(e){}}
  var s=ctx.st.sahneler[k],sn=k===ctx.st.sahneler.length-1;
  degisDurum(tekil(k)+(s.text?': '+kisaMetin(s):'')+' · '+medyaAd(medyaTur(s))+(sn?(VID?T('. Son sahne; Bitti pencereyi kapatır.','. Last scene; Done closes this window.'):T('. Son slayt; Bitti pencereyi kapatır.','. Last slide; Done closes this window.')):''));
}
/* yeniden çizim: şerit, büyük önizleme, bilgi ve seçenekler; odak data-dg anahtarıyla aynı düğmeye geri konur */
function degisYaz(){
  var x=ctx.DG;clearTimeout(ctx.DG_T);if(!x||!x.dlg.open||!ctx.st||!ctx.M)return;
  var n=ctx.st.sahneler.length;if(!n){degisKapat();return}
  if(x.i>=n)x.i=n-1;var i=x.i,s=ctx.st.sahneler[i],t=medyaTur(s);
  var fo=d.activeElement,fk=fo&&x.dlg.contains(fo)?fo.getAttribute('data-dg'):null;
  var p=proje(),a=ctx.M.aspects[ctx.st.t.aspect]||ctx.M.aspects['9:16'];
  x.serit.textContent='';x.serit.setAttribute('data-yon',a[0]>a[1]?'yatay':a[0]<a[1]?'dikey':'kare');
  ctx.st.sahneler.forEach(function(z,k){
    var ok=degisTamam(z);
    var li=el('li'),b=el('button','kr-degis-kare');b.type='button';b.setAttribute('data-dg','k'+k);
    if(k===i)b.setAttribute('aria-current','step');
    var cv=el('canvas');cv.setAttribute('aria-hidden','true');boyut(cv,ctx.st.t.aspect,Math.round(64*a[0]/a[1]));try{ctx.M.drawSlide(cv.getContext('2d'),p,k)}catch(e){}b.appendChild(cv);
    var no=el('span','kr-degis-kno',String(k+1));no.setAttribute('aria-hidden','true');b.appendChild(no);
    var km=el('span','kr-degis-kmet',kisaMetin(z)||'—');km.setAttribute('aria-hidden','true');b.appendChild(km);
    if(ok){var tk=el('span','kr-degis-tik','✓');tk.setAttribute('aria-hidden','true');b.appendChild(tk)}
    b.setAttribute('aria-label',tekil(k)+(z.text?': '+kisaMetin(z):'')+' · '+medyaAd(medyaTur(z))+(ok?T(' · hazır',' · done'):''));
    b.addEventListener('click',function(){degisGit(k)});
    li.appendChild(b);x.serit.appendChild(li);
  });
  x.say.textContent=VID?T(n+' sahneden '+(i+1)+'.','Scene '+(i+1)+' of '+n):T(n+' slayttan '+(i+1)+'.','Slide '+(i+1)+' of '+n);
  /* gkux16 (K1): tek görselde şerit, konum sayacı, Önceki ve sıra başlığı yok; sağdaki düğme doğrudan Bitti. Pencere aynı nesne olduğundan
     (ilk açılışta kurulur) her çizimde ayarlanır: aynı sayfada karusel ↔ tek görsel arasında geçilebilir */
  var tk=tekMi();x.serit.hidden=tk;if(tk)x.ic.setAttribute('data-tek','');else x.ic.removeAttribute('data-tek');x.say.hidden=tk;x.onc.hidden=tk;x.no.hidden=tk;x.begenNot.hidden=tk;
  x.secH.textContent=tk?T('Bu görsel için','For this image'):VID?T('Bu sahne için','For this scene'):T('Bu slayt için','For this slide');
  x.ipucu.textContent=tk?T('Esc kapatır','Esc closes'):VID?T('← → ile sahneler arasında geç · Esc kapatır','Use ← → to move between scenes · Esc closes'):T('← → ile slaytlar arasında geç · Esc kapatır','Use ← → to move between slides · Esc closes');
  /* büyük önizleme: kutuya sığan en büyük boy (yalnız çizim; oynatıcı ayrı) */
  var bw=x.sahne.clientWidth||320,bh=x.sahne.clientHeight||320,w=Math.max(96,Math.floor(Math.min(bw,bh*a[0]/a[1])));
  boyut(x.cv,ctx.st.t.aspect,w);x.cv.style.setProperty('--dg-w',w+'px');
  try{ctx.M.drawSlide(x.cv.getContext('2d'),p,i)}catch(e){}
  x.cv.setAttribute('aria-label',(tk?T('Görsel önizlemesi','Image preview'):T(tekil(i)+' önizlemesi','Preview of '+tekilK(i)))+(s.text?': '+kisaMetin(s):''));
  x.no.textContent=tekil(i)+' / '+n;
  x.metin.textContent=String(s.text||'').replace(/\*/g,'')||T('(Ekran metni boş)','(No screen text)');
  x.bilgi.textContent='';x.bilgi.hidden=t==='yok';x.bilgi.appendChild(el('span','kr-medya-tur',medyaAd(t)));
  if(t==='video')x.bilgi.appendChild(vidKunye(s.video));else if(t==='foto'||t==='varlik')x.bilgi.appendChild(kunye(s.gorsel));
  else if(t==='silik')x.bilgi.appendChild(el('p','kr-varlik-yok-not',T('Görsel kütüphaneden silindi. Başka bir görsel seç ya da renkle devam et.','Image was removed from your library. Pick another image or continue with color.')));
  /* seçenekler */
  /* Başka görsel/video yüklenirken düğme meşgul kalsın: aynı sahnede seçenekler yeniden kurulmaz */
  var mesgul=x.secI===i&&x.sec.querySelector('[aria-busy="true"]');x.secI=i;
  if(!mesgul){
  x.sec.textContent='';
  function ek(b,key){b.setAttribute('data-dg',key);x.sec.appendChild(b);return b}
  if(stokVar()){
    var sb=ek(dugme('btn-cizgi kr-degis-stok','arama',T('Stok ara','Search stock')),'stok');sb.setAttribute('aria-haspopup','dialog');
    var q=VID?s.q||ilk4(s.text)||ilk4(s.sub)||ctx.st.q||ctx.st.konu||'':slaytArama(s).q;
    /* kv2ux7: sorgu düğme adının altında, ikinci satırda ve kısaltılmadan */
    if(q){var sm=el('span','kr-degis-stok-m');sm.appendChild(sb.lastChild);sm.appendChild(el('span','kr-degis-q','“'+q+'”'));sb.appendChild(sm)}
    sb.addEventListener('click',function(){secici(i,sb,t==='video'?'video':t==='foto'?'foto':undefined)});
    var o=ctx.st.oto,ac=S.stokDurum&&S.stokDurum()==='acik';
    if(t==='foto'&&ac&&o&&o.fotolar&&o.fotolar.length>1)ek(baskaDugme(s,i),'baska');
    if(t==='video'&&ac&&o&&o.videolar&&o.videolar.length>1)ek(baskaVideo(s,i),'baska');
  }else if(stokKilit()){var kl=kilitSatir(i);kl.classList.add('kr-degis-kilit');
    /* pencerede yükleme açık: kilit yalnız stok medyayı kapsar */
    var ki=kl.querySelector('.kr-gorsel-ipucu');if(ki)ki.textContent=denemeDurum()==='bitti'
      ?T('Deneme stok görseli kullanıldı — stok fotoğraf ve video Pro’da sınırsız. Kendi dosyanı yine yükleyebilirsin.','Trial stock image used — stock photos and videos are unlimited on Pro. You can still upload your own file.')
      :T('Stok fotoğraf ve video Pro ve Enterprise planlarında. Kendi dosyanı yine yükleyebilirsin.','Stock photos and videos come with the Pro and Enterprise plans. You can still upload your own file.');
    x.sec.appendChild(kl)}
  var yb=ek(dugme('btn-cizgi kr-degis-yukle','yukle',T('Kendi dosyamı yükle','Upload my own file')),'yukle');
  yb.addEventListener('click',function(){degisHata('');x.dosya.click()});
  /* K3: Kütüphanem — yalnız bayrak açıkken (smcHak.kutuphane.acik===true) */
  if(ctx.kutAcik&&ctx.kutAcik()){var kb=ek(dugme('btn-cizgi kr-degis-kutuphane','kutuphane',T('Kütüphanem','My library')),'kutuphane');kb.setAttribute('aria-haspopup','dialog');kb.addEventListener('click',function(){degisHata('');ctx.kutSec(i,kb)})}
  var rb=ek(dugme('btn-cizgi kr-degis-renk','tasarim',T('Görselsiz (renk)','No media (color)')),'renk');rb.setAttribute('aria-pressed',t==='yok'?'true':'false');
  rb.addEventListener('click',function(){
    if(!ctx.st||ctx.st.sahneler[i]!==s)return;
    yerelBirak(s);if(s.video){vidBirak(s.video.el);s.video=null}
    s.gorsel=null;s.bekleyen=null;s.vbekleyen=null;s.elle=true;s.oto=false;s.begen=true;
    gorselYenile(i);guncelle();degisYaz();
    degisDurum(tk?T('Görsel arka plansız; tema rengi kullanılır.','The image has no background; the theme color is used.'):T(tekil(i)+' görselsiz; tema rengi kullanılır.',tekil(i)+' has no media; the theme color is used.'));
  });
  /* gkux10: geçişli düğme; ad sabit, durum aria-pressed (ekran okuyucu "basılı" der) + görünür ✓ */
  var gb=dugme('btn-cizgi kr-degis-begen',null,T('Beğendim','Keep'));gb.setAttribute('data-dg','begen');
  gb.setAttribute('aria-label',VID?T('Bu sahneyi beğendim','Keep this scene'):tk?T('Bu görseli beğendim','Keep this image'):T('Bu slaytı beğendim','Keep this slide'));if(!tk)gb.setAttribute('aria-describedby','kr-degis-begen-not');
  var gbE=x.ust.querySelector('.kr-degis-begen');if(gbE)gbE.remove();x.ust.insertBefore(gb,x.begenNot);var gbB=degisTamam(s);gb.setAttribute('aria-pressed',gbB?'true':'false');
  var gt=el('span','kr-degis-begen-tik','✓');gt.setAttribute('aria-hidden','true');gt.hidden=!gbB;gb.insertBefore(gt,gb.firstChild);
  gb.addEventListener('click',function(){
    if(!ctx.st||ctx.st.sahneler[i]!==s)return;if(degisTamam(s)){s.begen=false;s.begenRef=s.gorsel||s.video||null}else s.begen=true;degisYaz();
  });
  }
  pasif(x.onc,i===0);
  var u0=i===0&&!tk;x.oncN.hidden=!u0;dby(x.onc,x.oncN.id,u0);x.onc.removeAttribute('title');if(u0)x.onc.setAttribute('data-ipucu',x.oncN.textContent);else x.onc.removeAttribute('data-ipucu');
  /* sağdaki düğme: son slayta kadar Sonraki (→), sonda Bitti; yalnız değişince yeniden yazılır (odak ve ad sabit kalır) */
  var son=i>=n-1;if(x.snrSon!==son){x.snrSon=son;if(son)x.snrT=Date.now();x.snr.textContent='';x.snr.appendChild(el('span',null,son?T('Bitti','Done'):T('Sonraki','Next')));if(!son)x.snr.appendChild(ikon('ileri'))}
  if(fk){var z=x.dlg.querySelector('[data-dg="'+fk+'"]');if(z&&z!==d.activeElement)z.focus({preventScroll:true})}
}
/* ---- stok seçici ---- */
function seciciKur(){
  if(ctx.SK)return ctx.SK;
  var x={},dlg=el('dialog','kr-stok-dlg');dlg.id='kr-stok';dlg.setAttribute('aria-labelledby','kr-stok-h');dlg.setAttribute('aria-describedby','kr-stok-hedef');
  var ic=el('div','dlg kr-stok');dlg.appendChild(ic);
  var bas=el('div','dlg-bas');var h=el('h2',null,T('Görsel seç','Choose an image'));h.id='kr-stok-h';h.tabIndex=-1;bas.appendChild(h);
  var kp=dugme('btn-hafif kr-ikon-d kr-stok-kapat','kapat',null,T('Kapat','Close'));bas.appendChild(kp);ic.appendChild(bas);
  x.hedef=el('p','ipucu kr-stok-hedef');x.hedef.id='kr-stok-hedef';ic.appendChild(x.hedef);
  /* 25.11: Demo/Basic deneme başlığı; secici() her açılışta doldurur/gizler */
  x.deneme=el('div','kr-stok-deneme');x.deneme.hidden=true;x.denemeB=el('p','kr-stok-deneme-b');x.deneme.appendChild(x.denemeB);
  x.deneme.appendChild(el('p','ipucu',T('Seçtiğin fotoğraf bu hakkı kullanır; Pro’da sınırsız.','The photo you pick uses it; unlimited on Pro.')));ic.appendChild(x.deneme);
  /* E5: Video / Fotoğraf sekmesi (yalnız video sayfasında, Pro) */
  x.sekme=el('div','kr-stok-sekme');x.sekme.setAttribute('role','group');x.sekme.setAttribute('aria-label',T('Medya türü','Media type'));x.sekme.hidden=true;
  x.sV=el('button',null,T('Video','Video'));x.sV.type='button';x.sF=el('button',null,T('Fotoğraf','Photo'));x.sF.type='button';
  x.sekme.appendChild(x.sV);x.sekme.appendChild(x.sF);ic.appendChild(x.sekme);x.tur='foto';x.qEn='';
  x.sV.addEventListener('click',function(){if(x.tur!=='video'){turSec('video');ara(1)}});
  x.sF.addEventListener('click',function(){if(x.tur!=='foto'){turSec('foto');ara(1)}});
  var f=el('form','kr-stok-ara');f.setAttribute('role','search');f.setAttribute('data-sk-noform','');f.noValidate=true;
  var l=el('label','sr',T('Görsel ara','Search images'));l.htmlFor='kr-stok-q';f.appendChild(l);
  var q=el('input','st-girdi kr-stok-q');q.type='search';q.id='kr-stok-q';q.maxLength=100;q.autocomplete='off';q.spellcheck=false;q.placeholder=T('Örn. kahve, ofis, deniz','e.g. coffee, office, sea');f.appendChild(q);
  var ab=dugme('btn-cizgi kr-stok-arab','arama',T('Ara','Search'));ab.type='submit';f.appendChild(ab);x.araB=ab;ic.appendChild(f);
  x.durum=el('p','sr');x.durum.setAttribute('role','status');ic.appendChild(x.durum);
  x.govde=el('div','kr-stok-govde');ic.appendChild(x.govde);
  x.izgara=el('div','kr-stok-izgara');x.izgara.setAttribute('role','group');x.izgara.setAttribute('aria-label',T('Arama sonuçları','Search results'));x.govde.appendChild(x.izgara);
  x.bos=el('div','kr-stok-bos');x.bos.hidden=true;x.govde.appendChild(x.bos);
  /* kv2ux7: hata kiti (ck-durum): ne oldu, neden, kod, tek eylem. Rol yok: duyuruyu x.durum (status) yapar, iki kez okunmasın */
  x.hata=el('div','ck-durum ck-durum--hata kr-stok-hata');x.hata.hidden=true;x.hata.appendChild(ikon('uyari','ck-ikon ck-durum__ikon'));
  x.hataB=el('h3','ck-durum__baslik');x.hata.appendChild(x.hataB);
  x.hataM=el('p','ck-durum__metin');x.hata.appendChild(x.hataM);
  x.hataKod=el('p','ck-durum__kod');x.hata.appendChild(x.hataKod);
  var he=el('div','ck-durum__eylem');x.hata.appendChild(he);
  x.tekrar=dugme('btn-cizgi','tekrar',T('Yeniden dene','Try again'));he.appendChild(x.tekrar);
  /* oturum düştüyse (401 login_required) tekrar yerine giriş bağlantısı; giriş sonrası bu sayfaya döner */
  x.giris=el('a','btn btn-cizgi',T('Giriş yap','Sign in'));x.giris.hidden=true;he.appendChild(x.giris);x.govde.appendChild(x.hata);
  x.daha=dugme('btn-cizgi kr-stok-daha',null,T('Daha fazla göster','Show more'));x.daha.hidden=true;ic.appendChild(x.daha);
  var alt=el('div','kr-stok-alt');
  x.vazgec=dugme('btn-hafif kr-stok-vazgec',null,T('Vazgeç','Cancel'));alt.appendChild(x.vazgec);
  var pk=el('p','kr-stok-pexels');x.pkM=el('span',null,T('Fotoğraflar ','Photos provided by '));pk.appendChild(x.pkM);pk.appendChild(dis(el('a'),ctx.PX,'Pexels'));if(!EN)pk.appendChild(d.createTextNode(' sağlıyor'));
  alt.appendChild(pk);ic.appendChild(alt);
  d.body.appendChild(dlg);
  x.dlg=dlg;x.h=h;x.q=q;x.f=f;x.ac=null;x.sira=0;x.sonuc=[];x.sayfa=1;x.sonraki=false;x.onbellek=ctx.STOK_ONB;x.i=0;x.acan=null;x.odak=null;
  function kapat(){if(dlg.close){if(dlg.open)dlg.close()}else{dlg.removeAttribute('open');kapandi()}}
  function kapandi(){
    if(x.ac){try{x.ac.abort()}catch(e){}x.ac=null}x.sira++;if(x.harciyor&&x.harciyor.yukle)x.harciyor=null;
    var o=x.odak||x.acan;x.odak=null;x.acan=null;
    /* açan düğme bu arada yeniden çizildiyse medya penceresindeki karşılığı */
    if(!(o&&o.isConnected)&&ctx.DG&&ctx.DG.dlg.open)o=odakHedef(x.i);if(o&&o.isConnected&&o.focus)o.focus();
  }
  x.kapat=kapat;
  kp.addEventListener('click',kapat);
  x.vazgec.addEventListener('click',function(){var sx=ctx.st&&ctx.st.sahneler[x.i],yok=!(sx&&(sx.gorsel||sx.video&&sx.video.hazir));kapat();if(yok)S.durum(VID?T('Görsel eklenmedi; sahne görselsiz kalır.','No image added; the scene stays without one.'):T('Görsel eklenmedi; slayt görselsiz kalır.','No image added; the slide stays without one.'))});
  dlg.addEventListener('close',kapandi);
  /* 27.11: Esc seçiciyi kapatmıyordu (eski koşul yalnız dialog desteklemeyen tarayıcıda çalışıyordu); cancel de aynı yoldan */
  dlg.addEventListener('cancel',function(e){e.preventDefault();kapat()});
  dlg.addEventListener('keydown',function(e){
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();kapat();return}
    if(e.key!=='Tab')return;
    var o=Array.prototype.filter.call(dlg.querySelectorAll('button,input,a[href],[tabindex]:not([tabindex="-1"])'),function(z){return !z.disabled&&z.getClientRects().length&&!z.closest('[hidden]')});
    if(!o.length)return;var ilk=o[0],son=o[o.length-1],a=d.activeElement;
    if(e.shiftKey&&(a===ilk||a===h||!dlg.contains(a))){e.preventDefault();son.focus()}
    else if(!e.shiftKey&&(a===son||!dlg.contains(a))){e.preventDefault();ilk.focus()}
  });
  dlg.addEventListener('click',function(e){if(e.target===dlg)kapat()});
  f.addEventListener('submit',function(e){e.preventDefault();ara(1)});
  /* kv2ux7: takılan sayfa bir kez yeniden istenir (kendiliğinden tekrar yok). Kutu gizlenirken odak kaybolmasın: ilk sayfada
     "Ara"ya, sonraki sayfada "Daha fazla göster"e geçer; yine olmazsa ara() odağı "Yeniden dene"ye geri verir */
  x.tekrar.addEventListener('click',function(){
    var qq=x.q.value.trim(),s=qq===x.hataQ?x.hataSayfa||1:1;ara(s);if(!qq)return;
    x.tekrarOdak=s>1?x.daha:x.araB;x.tekrarOdak.focus({preventScroll:true})});
  x.daha.addEventListener('click',function(){if(!pasifMi(x.daha))ara(x.sayfa+1)});
  /* ızgarada oklar: dolaşan tabindex; satır uzunluğu ekrandaki yerleşimden okunur */
  x.izgara.addEventListener('keydown',function(e){
    var b=Array.prototype.slice.call(x.izgara.querySelectorAll('.kr-stok-foto')),n=b.indexOf(d.activeElement);if(n<0)return;
    var sut=1;while(sut<b.length&&b[sut].offsetTop===b[0].offsetTop)sut++;
    var y={ArrowRight:1,ArrowLeft:-1,ArrowDown:sut,ArrowUp:-sut}[e.key],j=n;
    if(y!=null)j=Math.max(0,Math.min(b.length-1,n+y));else if(e.key==='Home')j=0;else if(e.key==='End')j=b.length-1;else return;
    e.preventDefault();odakla(b,j);
  });
  ctx.SK=x;return x;
}
function turSec(t){
  var x=ctx.SK;x.tur=t==='video'?'video':'foto';var v=x.tur==='video';
  x.sV.setAttribute('aria-pressed',v?'true':'false');x.sF.setAttribute('aria-pressed',v?'false':'true');
  x.h.textContent=v?T('Video seç','Choose a video'):T('Görsel seç','Choose an image');
  x.pkM.textContent=v?T('Videolar ','Videos provided by '):T('Fotoğraflar ','Photos provided by ');
  if(x.ac){try{x.ac.abort()}catch(e){}x.ac=null}x.sira++;
  x.izgara.textContent='';x.sonuc=[];x.sayfa=1;x.daha.hidden=true;seciciDurum('');
}
function odakla(b,j){b.forEach(function(z,k){z.tabIndex=k===j?0:-1});if(b[j])b[j].focus()}
/* bekle: yeniden denemek işe yaramaz (günlük hak); ekle: hata aramada değil, seçilen görseli eklerken oldu */
function seciciDurum(tur,m,kod,bekle,ekle){
  var x=ctx.SK;x.hata.hidden=tur!=='hata';x.bos.hidden=tur!=='bos';
  var gir=tur==='hata'&&kod==='login_required';x.giris.hidden=!gir;if(gir)x.giris.href=girisYol();
  if(tur==='hata'){x.hataB.textContent=ekle?T('Görsel eklenemedi','Couldn’t add the image'):T('Arama yapılamadı','Search didn’t work');x.hataM.textContent=m;x.hataKod.textContent=T('Kod: ','Code: ')+'stok_'+String(kod||'server').replace(/^stock_/,'');x.tekrar.hidden=!!bekle||gir||/^(not_ready|email_unverified|bad_input)$/.test(kod||'');
    /* kutu sonuçların altında: uzun listede görünmeden kalmasın */
    if(x.hata.scrollIntoView)x.hata.scrollIntoView({block:'nearest'})}
  if(tur==='bos'){x.bos.textContent='';x.bos.appendChild(el('p','kr-stok-bos-b',m));x.bos.appendChild(el('p','ipucu',T('Daha genel bir kelime dene: “kahve” yerine “kafe”, “toplantı” yerine “ofis” gibi.','Try a broader word, like “cafe” instead of “latte” or “office” instead of “meeting”.')))}
}
function iskelet(){
  var x=ctx.SK;x.izgara.textContent='';x.izgara.setAttribute('aria-busy','true');x.izgara.setAttribute('data-yon',stokYonu());
  for(var k=0;k<6;k++){var z=el('span','isk kr-stok-isk');z.setAttribute('aria-hidden','true');x.izgara.appendChild(z)}
}
/* 403 plan (arama ya da deneme harcama): seçici kapanır, satırlar kilide döner, odak o satırın planlar bağlantısına gider.
   25.11: trial_used → deneme bitti sayılır, kilit "Deneme görseli kullanıldı — Pro’da sınırsız" der */
function planKilidi(e){
  var x=ctx.SK;S.D.stock=false;S.D.stokKilit=true;
  if(e&&e.trial_used){var t=S.D.stokDeneme;if(!t||!(t.used>=t.limit))S.D.stokDeneme={limit:t&&t.limit>0?t.limit:1,used:t&&t.limit>0?t.limit:1}}
  x.odak=null;stokYayin();
  if(ctx.DG&&ctx.DG.dlg.open)x.odak=odakHedef(x.i);else{ctx.kartAc(x.i);var li=ctx.R.liste&&ctx.R.liste.querySelector('[data-i="'+x.i+'"]');x.odak=li&&li.querySelector('.kr-kilit-bag')||ctx.R.liste&&ctx.R.liste.querySelector('.kr-kilit-bag')}
  var m=stokHata(e);x.kapat();S.durum(m);if(e&&e.trial_used)S.toast(m);
}
/* deneme hakkı harcanamadıysa (ağ, zaman aşımı, oturum, sunucu): görsel eklenmez, seçici açık kalır */
function kullanHata(e){
  var k=e&&e.kod;
  if(k==='login_required')return T('Görsel eklemek için giriş yap.','Sign in to add an image.');
  if(k==='email_unverified')return ctx.DOGRULA;
  if(k==='not_ready')return T('Görsel ekleme şu an kullanılamıyor; görsel eklenmedi.','Adding images isn’t available right now; no image was added.');
  if(k==='zaman'||k==='ag')return T('Bağlantı kurulamadı; görsel eklenmedi. Bağlantını kontrol edip tekrar seç.','Couldn’t connect; no image was added. Check your connection and pick again.');
  return T('Deneme görseli şu an eklenemedi; görsel eklenmedi. Biraz sonra tekrar seç.','The trial image couldn’t be added right now; no image was added. Pick again in a moment.');
}
function sec(p,b){
  var x=ctx.SK,i=x.i,s=ctx.st&&ctx.st.sahneler[i];if(!s||b.getAttribute('aria-busy')==='true')return;
  /* deneme seçimi sürüyor (fotoğraf yükleniyor ya da /use bekleniyor): ikinci seçim yok sayılır */
  if(x.harciyor||ctx.OTO&&ctx.OTO.harciyor){x.durum.textContent=T('Deneme görseli ekleniyor; bitince başka fotoğraf seçebilirsin.','Adding the trial image; you can pick another photo when it’s done.');return}
  var u=p.src&&(p.src.large2x||p.src.large||p.src.medium);if(!u)return;
  /* deneme planında kilit seçim anında alınır (yükleme bitmeden ikinci fotoğraf ikinci /use açmasın); Pro'da kilit yok */
  var kt=denemeDurum()==='var'&&S.stokKullan?{yukle:true}:null;if(kt)x.harciyor=kt;
  function birak(){if(kt&&x.harciyor===kt)x.harciyor=null}
  b.setAttribute('aria-busy','true');b.classList.add('kr-stok-yukleniyor');
  x.durum.textContent=T('Fotoğraf yükleniyor…','Loading the photo…');
  var im=new Image();im.crossOrigin='anonymous';im.decoding='async';
  var sira=x.sira;
  function bitir(){b.removeAttribute('aria-busy');b.classList.remove('kr-stok-yukleniyor')}
  /* 25.11: fotoğraf önce yüklenir (bozuk fotoğraf deneme hakkını yakmasın), sonra deneme planında POST /gen/stock/use;
     yalnız ok gelirse sahneye eklenir. Pro/Enterprise'da (stokDeneme yok) çağrı yapılmaz. */
  im.onload=function(){
    if(sira!==x.sira||!ctx.st||ctx.st.sahneler[i]!==s){birak();bitir();return}
    if(!(im.naturalWidth>0)){im.onerror();return}
    if(!kt){bitir();ekle();return}
    /* yükleme sürerken hak bitti/kilitlendi: harcama yok, eklenmez */
    if(denemeDurum()!=='var'||x.harciyor!==kt){birak();bitir();return}
    kt.yukle=false;x.durum.textContent=T('Deneme görseli ekleniyor…','Adding the trial image…');
    S.stokKullan(typeof p.id==='number'?p.id:0).then(function(){
      /* hak harcandı: seçici bu arada kapandıysa da görsel sahneye eklenir (hak boşa gitmesin) */
      birak();bitir();
      /* sahne silindi ya da taslak değişti: hak yine de harcandı — kilit/form durumu güncellenir */
      if(!ctx.st||ctx.st.sahneler[i]!==s){stokYayin(true);S.durum(VID?T('Deneme görseli kullanıldı; sahne silindiği için görsel eklenmedi.','Trial image used; the scene was deleted, so no image was added.'):T('Deneme görseli kullanıldı; slayt silindiği için görsel eklenmedi.','Trial image used; the slide was deleted, so no image was added.'));return}
      ekle(sira!==x.sira);
    },function(e){
      birak();bitir();
      if(e&&e.kod==='plan'){if(sira===x.sira)planKilidi(e);else{S.D.stock=false;S.D.stokKilit=true;stokYayin()}return}
      if(sira!==x.sira)return;
      var m=kullanHata(e);x.durum.textContent=m;S.toast(m);
      if(e&&e.kod==='login_required')seciciDurum('hata',m,e.kod,false,true);
    });
  };
  function ekle(sessiz){
    yerelBirak(s);if(s.video){vidBirak(s.video.el);s.video=null}s.gorsel=gorselNesne(p,im);s.elle=true;s.oto=false;
    /* deneme hakkı bittiyse (kabuk stock=false yaptı) tüm satırlar yeniden çizilir: ötekiler kilide döner */
    function satirlar(){if(stokVar())gorselYenile(i);else stokYayin(true)}
    if(sessiz){satirlar();guncelle();S.durum(T(tekil(i)+' için deneme görseli eklendi.','Trial image added to '+tekilK(i)+'.'));return}
    x.odak=null;satirlar();
    x.odak=odakHedef(i);
    x.kapat();guncelle();
    if(VID)sahneyeGit(i);else slaytGit(i);
    S.durum(T(tekil(i)+' için görsel eklendi. Fotoğraf: '+s.gorsel.photographer+' (Pexels).','Image added to '+tekilK(i)+'. Photo by '+s.gorsel.photographer+' on Pexels.')+(denemeDurum()==='bitti'?' '+ctx.DENEME_BITTI+'.':''));
  }
  im.onerror=function(){
    birak();b.removeAttribute('aria-busy');b.classList.remove('kr-stok-yukleniyor');if(sira!==x.sira)return;
    var m=T('Bu fotoğraf yüklenemedi; başka birini seç.','This photo couldn’t load; pick another one.');x.durum.textContent=m;S.toast(m);
  };
  im.src=u;
}
/* gk2ux7 (7.1) Görsel ve karusel: arama slayttan en çok 4 anlamlı kelimeyle başlar (konu cümlesi uzun ve belirsiz sonuç getiriyordu).
   Sıra: slaytın İngilizce sorgusu, slaytın metni, taslağın sorgusu, konu, başlık. Hiçbirinde 3 harfli anlamlı kelime yoksa aynı sırayla 2 harfliler
   ("AI", "3D"). en: sorgu İngilizce, stok ucuna lang=en gider */
/* metnin ilk 4 anlamlı kelimesi, yazıldığı gibi (küçük harfe çevirmek "Instagram"ı "ınstagram" yapıyordu); ek ve olumsuzluk ("Instagram'da", "don't") atılır */
function anlamli(t,enAz){
  return String(t||'').normalize('NFC').replace(/[\p{L}]+n['’]t(?![\p{L}])/giu,' ').replace(/([\p{L}\p{N}])['’][\p{L}]+/gu,'$1 ').split(/[^\p{L}\p{M}\p{N}]+/u).filter(function(x){
    return x.length>=(enAz||3)&&/\p{L}/u.test(x)&&!DURAK[x.toLocaleLowerCase('tr')]&&!DURAK[x.toLocaleLowerCase('en')]}).slice(0,4).join(' ');
}
function kisalt(v){v=aramaMetni(v);return v.split(' ').length<=4?v:anlamli(v)||v.split(' ').slice(0,4).join(' ')}
function slaytArama(s){
  if(s.q)return {q:kisalt(s.q),en:true};
  var st=ctx.st,q=anlamli(s.text)||anlamli(s.sub);if(q)return {q:q,en:false};
  if(st.q)return {q:kisalt(st.q),en:true};
  var ad=st.taslak&&st.taslak.title;
  return {q:anlamli(st.konu)||anlamli(ad)||anlamli(s.text,2)||anlamli(s.sub,2)||anlamli(st.konu,2)||anlamli(ad,2),en:false};
}
function secici(i,tetik,tur){
  if(!ctx.st||!ctx.st.sahneler[i])return;
  var x=seciciKur(),s=ctx.st.sahneler[i];x.i=i;x.acan=tetik;x.odak=null;
  /* E5: video sayfasında Video/Fotoğraf sekmesi; varsayılan: satırın türü, yoksa formdaki tercih */
  var vs=vidSekmeVar();x.sekme.hidden=!vs;
  turSec(vs?(tur||(s.video&&s.video.hazir?'video':s.gorsel?'foto':gTercih()==='video'?'video':'foto')):'foto');
  /* ön değer. Video: sahnenin İngilizce q'su, yoksa sahne metninin ilk 4 anlamlı kelimesi, sonra taslağın q'su ve konu. Görsel: slaytArama */
  var on;
  if(VID){
    var sq=s.q||ilk4(s.text)||ilk4(s.sub);
    on=sq||ctx.st.q||ctx.st.konu||aramaMetni(ctx.st.taslak&&ctx.st.taslak.title)||aramaMetni(s.text)||aramaMetni(s.sub);
    x.qEn=s.q&&on===s.q||!sq&&ctx.st.q&&on===ctx.st.q?on:'';
  }else{var sa=slaytArama(s);on=sa.q;x.qEn=sa.en?on:''}
  /* gk2ux7 (7.1): kısa not; arama boşsa değiştirme cümlesi yok (kutunun altında "bir kelime yaz" var) */
  x.hedef.textContent=T((VID?(i+1)+'. sahnenin':tekMi()?'Görselin':(i+1)+'. slaytın')+' arka planı.'+(on?' Aramayı değiştirebilirsin.':''),'Background for '+tekilK(i)+'.'+(on?' You can change the search.':''));
  var dn=denemeDurum()==='var';x.deneme.hidden=!dn;
  if(dn){var kl=denemeKalan();x.denemeB.textContent=T(kl+' deneme görseli hakkın var','You have '+kl+' trial image'+(kl===1?'':'s'))}
  x.q.value=on;
  if(x.dlg.showModal){if(!x.dlg.open)x.dlg.showModal()}else x.dlg.setAttribute('open','');
  x.q.focus();x.q.select();
  if(x.q.value)ara(1);else seciciDurum('bos',T('Aramak için bir kelime yaz.','Type a word to search.'));
}
function ara(sayfa){
  var x=ctx.SK,qq=x.q.value.trim();
  if(!qq){x.q.focus();seciciDurum('bos',T('Aramak için bir kelime yaz.','Type a word to search.'));x.izgara.textContent='';x.daha.hidden=true;return}
  var vid=x.tur==='video',lg=x.qEn&&qq===x.qEn?'en':(EN?'en':'tr');
  /* video: kare oranı ve sahne süresi de gider (sunucu uyuma göre sıralar); oran önbellek anahtarında, süre değil (aynı arama yeniden sayılmasın) */
  var iq=ctx.stokIstek(x,qq,sayfa,lg),an=iq.an;
  if(x.ac){try{x.ac.abort()}catch(e){}}
  var sira=++x.sira,ac=window.AbortController?new AbortController():null;x.ac=ac;
  /* sonraki sayfada düğme yerinde kalır (odak ondaysa kaybolmasın) */
  seciciDurum('');x.daha.hidden=sayfa===1;
  if(sayfa===1){x.sonuc=[];iskelet()}else{pasif(x.daha,true);x.daha.setAttribute('aria-busy','true')}
  x.durum.textContent=vid?T('Videolar yükleniyor…','Loading videos…'):T('Görseller yükleniyor…','Loading images…');
  var pr=x.onbellek[an]?Promise.resolve(x.onbellek[an]):S.stok(iq.qs,ac);
  pr.then(function(r){
    if(sira!==x.sira)return;x.ac=null;x.tekrarOdak=null;x.onbellek[an]=r;
    var ph=vid?(Array.isArray(r.videos)?r.videos.filter(vidGecerli):[]):Array.isArray(r.photos)?r.photos:[],ilkYeni=x.sonuc.length;
    x.sonuc=x.sonuc.concat(ph);x.sayfa=sayfa;x.sonraki=!!r.next&&sayfa<100;
    ctx.izgaraYaz(ilkYeni,sayfa>1);
    /* yeni sonuç gelmeden liste bittiyse odak gizlenen düğmede kalmasın: son sonuca, yoksa "Ara"ya */
    if(!x.sonraki&&d.activeElement===x.daha){var sb=Array.prototype.slice.call(x.izgara.querySelectorAll('.kr-stok-foto'));if(sb.length)odakla(sb,sb.length-1);else x.araB.focus()}
    x.daha.hidden=!x.sonraki;pasif(x.daha,false);x.daha.removeAttribute('aria-busy');
    if(!x.sonuc.length){seciciDurum('bos',vid?T('“'+qq+'” için video bulunamadı.','No videos found for “'+qq+'”.'):T('“'+qq+'” için fotoğraf bulunamadı.','No photos found for “'+qq+'”.'));x.durum.textContent=T('Sonuç yok.','No results.')}
    else x.durum.textContent=EN?x.sonuc.length+(vid?' videos':' photos')+' shown. Use the arrow keys to move between them.':x.sonuc.length+(vid?' video':' fotoğraf')+' gösteriliyor. Aralarında oklarla gezinebilirsin.';
  },function(e){
    if(sira!==x.sira)return;x.ac=null;
    if(e&&e.kod==='not_ready'){S.D.stock=false;stokYayin()}
    if(e&&e.kod==='plan'){planKilidi(e);return}
    x.izgara.removeAttribute('aria-busy');if(sayfa===1)x.izgara.textContent='';
    var ae=d.activeElement,od=!!ae&&(ae===x.tekrarOdak||ae===x.daha);x.tekrarOdak=null;x.hataSayfa=sayfa;x.hataQ=qq;
    x.daha.hidden=true;pasif(x.daha,false);x.daha.removeAttribute('aria-busy');
    /* günlük kişisel hak dolduysa yeniden denemek işe yaramaz */
    var m=stokHata(e);seciciDurum('hata',m,e&&e.kod,!!e&&e.kod==='limit'&&e.per!=='hour'&&e.scope!=='global');x.durum.textContent=m;
    if(od)(x.tekrar.hidden?x.giris.hidden?x.araB:x.giris:x.tekrar).focus();
  });
}
return {degisAc:degisAc,degisKapat:degisKapat,degisYaz:degisYaz,degisZamanla:degisZamanla,secici:secici,videoAktar:videoAktar,pngAktar:pngAktar,hepsiAktar:hepsiAktar,pdfAktar:pdfAktar,pdfYap:pdfYap,jpegBilgi:jpegBilgi,sec:sec,odakla:odakla};
}};
})();
