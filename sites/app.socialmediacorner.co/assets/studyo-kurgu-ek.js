/* Stüdyo · Kurgu — ek bölümler: dışa aktarma, marka alanları, sahne taşı/sil, görsel değiştir penceresi, stok seçici kurulumu
   (Faz 9'da studyo-kurgu.js'ten ayrıldı). Kurgu'dan önce defer yüklenir; kurgu S.kurguEk(ctx) ile çağırır. */
(function(){'use strict';
var S=window.Studyo;if(!S)return;
S.kurguEk=function(ctx){
var $=ctx.$,AZ=ctx.AZ,EN=ctx.EN,MOD=ctx.MOD,S=ctx.S,T=ctx.T,VID=ctx.VID,ara=ctx.ara,aramaMetni=ctx.aramaMetni,baskaDugme=ctx.baskaDugme,baskaVideo=ctx.baskaVideo,bekle=ctx.bekle,boyut=ctx.boyut,d=ctx.d,dby=ctx.dby,
denemeDurum=ctx.denemeDurum,denemeKalan=ctx.denemeKalan,dis=ctx.dis,dugme=ctx.dugme,el=ctx.el,gTercih=ctx.gTercih,girisYol=ctx.girisYol,gorselNesne=ctx.gorselNesne,gorselYenile=ctx.gorselYenile,guncelle=ctx.guncelle,iki=ctx.iki,
ikon=ctx.ikon,ilk4=ctx.ilk4,indir=ctx.indir,ipucuVer=ctx.ipucuVer,kaynakMetni=ctx.kaynakMetni,kilitSatir=ctx.kilitSatir,kunye=ctx.kunye,listeKur=ctx.listeKur,medyaAd=ctx.medyaAd,medyaTur=ctx.medyaTur,nedenP=ctx.nedenP,
odakHedef=ctx.odakHedef,oynatYaz=ctx.oynatYaz,pasif=ctx.pasif,pasifMi=ctx.pasifMi,proje=ctx.proje,sahneNo=ctx.sahneNo,sahneyeGit=ctx.sahneyeGit,slaytGit=ctx.slaytGit,slug=ctx.slug,stokHata=ctx.stokHata,stokKilit=ctx.stokKilit,
stokVar=ctx.stokVar,stokYayin=ctx.stokYayin,stokYonu=ctx.stokYonu,sureSoz=ctx.sureSoz,tekil=ctx.tekil,vidBirak=ctx.vidBirak,vidKunye=ctx.vidKunye;
/* ---- dışa aktarma ---- */
function aktarKur(){
  var k=el('section','kr-aktar');k.setAttribute('aria-labelledby','kr-aktar-h-'+MOD);
  var h=el('h3','kr-aktar-h',T('Diğer indirmeler','More downloads'));h.id='kr-aktar-h-'+MOD;k.appendChild(h);
  var f=ctx.M.videoFormat(),dg=el('div','kr-aktar-d');
  if(VID){
    var etk=f&&f.ext==='mp4'?T('İndir (MP4)','Download (MP4)'):T('İndir (WebM)','Download (WebM)');
    var vb=dugme('btn-cizgi kr-indir-d','indir',etk);ctx.R.videoB=vb;
    if(!f){pasif(vb,true);vb.hidden=true}
    vb.addEventListener('click',function(){if(!pasifMi(vb))videoAktar()});(ctx.R.eylem||dg).appendChild(vb);
    var pb=dugme('btn-cizgi','indir',T('Bu kareyi PNG indir','Download this frame as PNG'));ctx.R.pngB=pb;
    pb.addEventListener('click',function(){if(!pasifMi(pb))pngAktar()});dg.appendChild(pb);
  }else{
    var hb=dugme('btn-cizgi kr-indir-d','indir',T('Tüm slaytları indir','Download all slides'));ctx.R.hepsiB=hb;hb.addEventListener('click',function(){if(!pasifMi(hb))hepsiAktar()});(ctx.R.eylem||dg).appendChild(hb);
    var sb=dugme('btn-cizgi','resim',T('Bu slaytı PNG indir','Download this slide as PNG'));ctx.R.pngB=sb;
    sb.addEventListener('click',function(){if(!pasifMi(sb))pngAktar()});dg.appendChild(sb);
  }
  k.appendChild(dg);
  ctx.R.aktarBilgi=el('p','ipucu kr-aktar-bilgi');k.appendChild(ctx.R.aktarBilgi);
  if(VID&&!f){var u=el('p','not not-uyari',T('Bu tarayıcı video kaydını desteklemiyor; kareleri PNG olarak indirebilirsin.','This browser can’t record video; you can still download frames as PNG.'));k.appendChild(u)}

  /* Görsel kaynakları: sahnelere Pexels fotoğrafı eklenince görünür; künye paylaşırken açıklamaya kopyalanır */
  var kn=el('div','kr-kaynak');kn.hidden=true;ctx.R.kaynak=kn;
  var kb=el('div','kr-kaynak-ust');kb.appendChild(el('p','st-etiket',T('Görsel kaynakları','Image credits')));
  var kc=dugme('btn-cizgi kr-kaynak-kopya',null,T('Kopyala','Copy'),T('Görsel kaynaklarını kopyala','Copy image credits'));
  kc.addEventListener('click',function(){var m=kaynakMetni();if(!m)return;S.kopyala(m,function(){var mesaj=T('Görsel kaynakları kopyalandı.','Image credits copied.');S.toast(mesaj);S.durum(mesaj)},function(){S.durum(T('Kopyalanamadı; metni seçip kopyala.','Couldn’t copy; select the text and copy it.'))})});
  kb.appendChild(kc);kn.appendChild(kb);
  ctx.R.kaynakMetin=el('p','kr-kaynak-metin');kn.appendChild(ctx.R.kaynakMetin);
  kn.appendChild(el('p','ipucu',T('Paylaşırken gönderi açıklamasına eklemen iyi olur.','It’s good practice to add this to your post caption.')));
  k.appendChild(kn);

  var ky=el('div','kr-kayit');ky.hidden=true;ctx.R.kayit=ky;
  var ku=el('div','kr-kayit-ust');ctx.R.yuzde=el('span','kr-yuzde','');ku.appendChild(el('span','kr-kayit-ad',T('Video kaydediliyor','Recording video')));ku.appendChild(ctx.R.yuzde);
  var ip=dugme('btn-hafif btn-kucuk','kapat',T('İptal','Cancel'));ip.addEventListener('click',function(){if(ctx.st.iptal)ctx.st.iptal.abort()});ku.appendChild(ip);
  ky.appendChild(ku);
  var bar=el('div','st-ilerleme kr-cubuk');bar.setAttribute('role','progressbar');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');bar.setAttribute('aria-valuenow','0');
  bar.setAttribute('aria-label',T('Video kaydı','Video recording'));ctx.R.cubuk=bar;ctx.R.cubukIc=el('span');bar.appendChild(ctx.R.cubukIc);ky.appendChild(bar);
  ky.appendChild(el('p','ipucu',T('Kayıt gerçek zamanlı; sekmeyi açık tut.','Recording runs in real time; keep this tab open.')));
  k.appendChild(ky);
  ctx.R.aktarNot=el('p','not kr-aktar-not');k.appendChild(ctx.R.aktarNot);
  return k;
}
function aktarNot(m,tur){ctx.R.aktarNot.textContent=m||'';ctx.R.aktarNot.className='not kr-aktar-not'+(m&&tur?' not-'+tur:'')}
function mesgul(x){ctx.st.mesgul=x;var mn='kr-'+MOD+'-mesgul';nedenP(mn,ctx.R.aktarNot,ctx.MESGUL_NEDEN,x);
  [ctx.R.videoB,ctx.R.pngB,ctx.R.hepsiB].forEach(function(b){if(b){pasif(b,x);dby(b,mn,x)}});if(ctx.R.videoB&&!ctx.M.videoFormat())pasif(ctx.R.videoB,true);if(ctx.R.kr)ctx.R.kr.classList.toggle('kr-mesgul',x);oynatYaz()}
function ilerleYaz(p){var y=Math.round(Math.max(0,Math.min(1,p||0))*100);ctx.R.yuzde.textContent='%'+y;if(EN)ctx.R.yuzde.textContent=y+'%';ctx.R.cubuk.setAttribute('aria-valuenow',String(y));ctx.R.cubukIc.style.setProperty('--ilerleme',y+'%')}
/* Faz 10: metin ckHata.metin'den geçer (hata bir HTTP kodu taşıyorsa "(Kod: N)" eklenir); ckHata yoksa yerel metin */
function hataMetni(sorun){var t=hataMetniYerel(sorun),H=window.ckHata;return H&&H.metin?H.metin(sorun,t):t}
function hataMetniYerel(sorun){
  var k=sorun&&sorun.message;
  if(k==='video_unsupported')return T('Bu tarayıcı video kaydını desteklemiyor; kareleri PNG olarak indirebilirsin.','This browser can’t record video; you can still download frames as PNG.');
  if(k==='empty_video')return T('Kayıt boş çıktı. Sekmeyi açık tutup tekrar dene.','The recording came out empty. Keep the tab open and try again.');
  return T('Dışa aktarılamadı. Tekrar dene; olmazsa kareleri PNG olarak indir.','Export failed. Try again, or download the frames as PNG.');
}
function videoAktar(){
  if(ctx.st.mesgul)return;
  if(!ctx.M.videoFormat()){aktarNot(hataMetni({message:'video_unsupported'}),'uyari');return}
  /* F2: seslendirme varsa ortak ses bağlamı bu tıklamada (jest içinde) açılır; Safari yeni bağlamı askıda tutarsa motor onu kullanır */
  var sesli=VID&&ctx.st.sahneler.some(function(s){return !!ctx.sesTampon(s)});if(sesli)ctx.sesCtx();
  var ac=new AbortController();ctx.st.iptal=ac;
  if(ctx.st.oynat)ctx.st.oynat.pause();mesgul(true);aktarNot('');
  ctx.R.kayit.hidden=false;ilerleYaz(0);
  S.durum(T('Video kaydı başladı. Yaklaşık '+sureSoz(ctx.st.toplam)+' sürer.','Video recording started. It takes about '+sureSoz(ctx.st.toplam)+'.'));
  var ad='smc-'+slug()+'.';
  ctx.M.exportVideo(proje(),{signal:ac.signal,onProgress:ilerleYaz}).then(function(r){
    indir(r.blob,ad+r.ext);var m=T('Video indirildi ('+r.ext.toLocaleUpperCase('en-US')+').','Video downloaded ('+r.ext.toLocaleUpperCase('en-US')+').');
    if(sesli&&r.audio===false){m=T('Video sessiz indirildi ('+r.ext.toLocaleUpperCase('en-US')+'): tarayıcı seslendirmeyi kayda almadı. Önizlemeyi bir kez oynatıp tekrar indir.','Video downloaded without sound ('+r.ext.toLocaleUpperCase('en-US')+'): the browser didn’t record the voiceover. Play the preview once, then download again.');aktarNot(m,'uyari');S.durum(m);return}
    aktarNot(m,'ok');S.toast(m);S.durum(m);
  },function(e){
    if(e&&e.name==='AbortError'){aktarNot(T('Kayıt iptal edildi.','Recording cancelled.'));S.durum(T('Kayıt iptal edildi.','Recording cancelled.'))}
    else{var m=hataMetni(e);aktarNot(m,'hata');S.durum(m)}
  }).then(function(){if(ctx.st&&ctx.st.iptal===ac){ctx.st.iptal=null;ctx.R.kayit.hidden=true;mesgul(false)}});
}
function pngAktar(){
  if(ctx.st.mesgul)return;
  var i=VID?(ctx.st.oynat?sahneNo(ctx.st.oynat.time):0):ctx.st.slayt;
  mesgul(true);aktarNot('');
  ctx.M.exportPng(proje(),i).then(function(b){
    indir(b,'smc-'+slug()+'-'+iki(i+1)+'.png');var m=T(tekil(i)+' PNG olarak indirildi.',tekil(i)+' downloaded as PNG.');aktarNot(m,'ok');S.toast(m);S.durum(m);
  },function(){aktarNot(T('PNG oluşturulamadı. Tekrar dene.','Couldn’t create the PNG. Try again.'),'hata')}).then(function(){mesgul(false)});
}
function hepsiAktar(){
  if(ctx.st.mesgul)return;
  mesgul(true);aktarNot('');var s=slug(),n=ctx.st.sahneler.length;
  S.durum(T(n+' slayt hazırlanıyor…','Preparing '+n+' slides…'));
  ctx.M.exportAllPng(proje()).then(function(bl){
    var z=Promise.resolve();
    bl.forEach(function(b,i){z=z.then(function(){indir(b,'smc-'+s+'-'+iki(i+1)+'.png');aktarNot(T((i+1)+' / '+bl.length+' indirildi…',(i+1)+' / '+bl.length+' downloaded…'));return i<bl.length-1?bekle(400):null})});
    return z.then(function(){var m=T(bl.length+' slayt PNG olarak indirildi.',bl.length+' slides downloaded as PNG.');aktarNot(m,'ok');S.toast(m);S.durum(m)});
  }).catch(function(){aktarNot(T('Slaytlar indirilemedi. Tekrar dene.','Couldn’t download the slides. Try again.'),'hata')}).then(function(){mesgul(false)});
}
/* Marka */
function markaKur(){
  var ic=el('div');
  var sat=el('div','kr-iki');
  sat.appendChild(metinAlani('ad',T('Marka adı','Brand name'),ctx.st.t.ad,60,T('Örn. Ayşe Seramik','e.g. Ayse Ceramics'),function(v){ctx.st.t.ad=v}));
  sat.appendChild(metinAlani('kulp',T('Hesap adı','Handle'),ctx.st.t.kulp,40,'@markan',function(v){ctx.st.t.kulp=v}));
  ic.appendChild(sat);
  ic.appendChild(yukleAlani('logo',T('Logo','Logo'),T('Logo yükle','Upload logo'),T('Köşede küçük görünür. Şeffaf PNG en iyisi.','Shown small in the corner. A transparent PNG works best.')));
  ic.appendChild(yukleAlani('arka',T('Arka plan fotoğrafı','Background photo'),T('Fotoğraf yükle','Upload photo'),T('Metin okunsun diye üstüne koyu bir katman eklenir.','A dark layer is added on top so the text stays readable.')));
  ic.appendChild(el('p','ipucu',T('PNG, JPG ya da WebP, en fazla 5 MB. Dosyalar yalnız bu tarayıcıda kalır, sunucuya gönderilmez.','PNG, JPG or WebP, up to 5 MB. Files stay in this browser and are never uploaded.')));
  return ic;
}
function metinAlani(ad,etiket,deger,max,ph,yaz){
  var k=el('div','kr-girdi-k'),id='kr-'+MOD+'-'+ad;
  var l=el('label','st-etiket',etiket);l.htmlFor=id;k.appendChild(l);
  var i=el('input','st-girdi');i.type='text';i.id=id;i.maxLength=max;i.value=deger||'';i.placeholder=ph;i.autocomplete='off';i.spellcheck=false;
  var tz=0;i.addEventListener('input',function(){yaz(i.value.slice(0,max));clearTimeout(tz);tz=setTimeout(function(){guncelle({tercih:true})},120)});
  k.appendChild(i);return k;
}
function yukleAlani(tur,baslik,dugmeM,ipucuM){
  var k=el('div','kr-yukle'),id='kr-'+MOD+'-'+tur+'-dosya',hid=id+'-hata',iid=id+'-ipucu';
  k.appendChild(el('p','st-etiket kr-yukle-ad',baslik));
  var sat=el('div','kr-yukle-sat');
  var i=el('input','sr');i.type='file';i.id=id;i.accept='image/png,image/jpeg,image/webp';i.setAttribute('aria-describedby',iid+' '+hid);
  var l=el('label','btn btn-cizgi btn-kucuk kr-yukle-d');l.htmlFor=id;l.appendChild(ikon('yukle'));var ls=el('span',null,dugmeM);l.appendChild(ls);
  var on=el('div','kr-yukle-on');on.hidden=true;
  var img=el('img','kr-yukle-res');img.alt='';img.width=40;img.height=40;on.appendChild(img);
  var fad=el('span','kr-yukle-dosya');on.appendChild(fad);
  var kal=dugme('btn-hafif btn-kucuk','kapat',T('Kaldır','Remove'),T(baslik+' kaldır','Remove '+baslik.toLocaleLowerCase('en-US')));on.appendChild(kal);
  sat.appendChild(i);sat.appendChild(l);sat.appendChild(on);k.appendChild(sat);
  var ip=el('p','ipucu',ipucuM);ip.id=iid;k.appendChild(ip);
  var h=el('p','alan-hata');h.id=hid;h.setAttribute('role','alert');k.appendChild(h);
  function hata(m){h.textContent=m||'';if(m)i.setAttribute('aria-invalid','true');else i.removeAttribute('aria-invalid')}
  function yaz(){
    var var_=!!ctx.marka[tur];on.hidden=!var_;
    if(var_){img.src=ctx.marka[tur+'Url'];fad.textContent=ctx.marka[tur+'Ad'];ls.textContent=T('Değiştir','Replace')}else{img.removeAttribute('src');fad.textContent='';ls.textContent=dugmeM}
  }
  i.addEventListener('change',function(){
    var f=i.files&&i.files[0];i.value='';if(!f)return;hata('');
    if(ctx.TURLER.indexOf(f.type)<0){hata(T('Yalnız PNG, JPG ya da WebP yükleyebilirsin.','Only PNG, JPG or WebP files.'));return}
    if(f.size>ctx.MAXB){hata(T('Dosya 5 MB’tan büyük; daha küçük bir dosya seç.','The file is over 5 MB; pick a smaller one.'));return}
    var u=URL.createObjectURL(f),im=new Image();
    im.onload=function(){
      if(!(im.naturalWidth>0)){URL.revokeObjectURL(u);hata(T('Görsel açılamadı.','Couldn’t open the image.'));return}
      if(ctx.marka[tur+'Url'])URL.revokeObjectURL(ctx.marka[tur+'Url']);
      ctx.marka[tur]=im;ctx.marka[tur+'Url']=u;ctx.marka[tur+'Ad']=f.name.slice(0,60);yaz();guncelle();
      S.durum(T(baslik+' eklendi.',baslik+' added.'));
    };
    im.onerror=function(){URL.revokeObjectURL(u);hata(T('Görsel açılamadı; başka bir dosya dene.','Couldn’t open the image; try another file.'))};
    im.src=u;
  });
  kal.addEventListener('click',function(){
    if(ctx.marka[tur+'Url'])URL.revokeObjectURL(ctx.marka[tur+'Url']);
    ctx.marka[tur]=null;ctx.marka[tur+'Url']='';ctx.marka[tur+'Ad']='';hata('');yaz();guncelle();
    S.durum(T(baslik+' kaldırıldı.',baslik+' removed.'));i.focus();
  });
  yaz();
  return k;
}
function tasi(i,y,odak){
  var j=i+y;if(j<0||j>=ctx.st.sahneler.length)return;
  var a=ctx.st.sahneler;var x=a[i];a[i]=a[j];a[j]=x;
  listeKur();guncelle({yapi:true});
  if(!VID)slaytGit(j);else sahneyeGit(j);
  var li=ctx.R.liste.querySelector('[data-i="'+j+'"]');
  var b=li&&li.querySelector(odak==='yukari'?'.kr-so-arac button:nth-child(1)':'.kr-so-arac button:nth-child(2)');
  if(b&&pasifMi(b))b=li.querySelector(odak==='yukari'?'.kr-so-arac button:nth-child(2)':'.kr-so-arac button:nth-child(1)');
  if(b)b.focus();
  S.durum(T(tekil(i)+' artık '+(j+1)+'. sırada.',tekil(i)+' is now number '+(j+1)+'.'));
}
function sil(i){
  if(ctx.st.sahneler.length<=1)return;
  var gs=ctx.st.sahneler.splice(i,1)[0];yerelBirak(gs);if(gs&&gs.video){vidBirak(gs.video.el);gs.video=null}
  if(!VID&&ctx.st.slayt>=ctx.st.sahneler.length)ctx.st.slayt=ctx.st.sahneler.length-1;
  listeKur();guncelle({yapi:true});
  var j=Math.min(i,ctx.st.sahneler.length-1);
  var t=ctx.R.liste.querySelector('[data-i="'+j+'"] textarea');if(t)t.focus({preventScroll:false});
  S.durum(T(tekil(i)+' silindi.',tekil(i)+' deleted.'));
}
function kisaMetin(z){var m=String(z.text||z.sub||'').replace(/\*/g,'').replace(/\s+/g,' ').trim();return m.length>42?m.slice(0,40)+'…':m}
function degisTamam(z){var t=medyaTur(z);return !!z.begen||t==='video'||t==='foto'||t==='yerel'}
/* bayat popstate koruması: studyo-kabuk.js'teki geriGit/geriYut ile aynı ortak sayaç (window.smcGeri) */
function geriGit(){window.smcGeri=(window.smcGeri|0)+1;history.back()}
function geriYut(e){if(e.smcYut===undefined){e.smcYut=(window.smcGeri|0)>0;if(e.smcYut)window.smcGeri--}return e.smcYut}
function yerelBirak(s){if(s&&s.gorsel&&s.gorsel.yerel){try{URL.revokeObjectURL(s.gorsel.src)}catch(e){}}}
function degisKur(){
  if(ctx.DG)return ctx.DG;
  var x={},dlg=el('dialog','kr-degis');dlg.id='kr-degis';dlg.setAttribute('aria-labelledby','kr-degis-h');dlg.setAttribute('aria-describedby','kr-degis-ipucu');
  var ic=el('div','kr-degis-ic');dlg.appendChild(ic);
  var bas=el('div','kr-degis-bas');
  var h=el('h2','kr-degis-h',T('Medyayı değiştir','Swap media'));h.id='kr-degis-h';h.tabIndex=-1;bas.appendChild(h);
  x.say=el('span','kr-degis-say');bas.appendChild(x.say);
  x.bitti=dugme('btn-ana kr-degis-bitti',null,T('Bitti','Done'));bas.appendChild(x.bitti);
  var kp=dugme('btn-hafif kr-ikon-d kr-degis-kapat','kapat',null,T('Kapat','Close'));bas.appendChild(kp);ic.appendChild(bas);
  x.serit=el('ol','kr-degis-serit');x.serit.setAttribute('aria-label',T('Sahneler','Scenes'));ic.appendChild(x.serit);
  var gv=el('div','kr-degis-govde');
  x.sahne=el('div','kr-degis-sahne');x.cv=el('canvas','kr-degis-cv');x.cv.setAttribute('role','img');x.sahne.appendChild(x.cv);gv.appendChild(x.sahne);
  var yan=el('div','kr-degis-yan');
  x.no=el('h3','kr-degis-no');yan.appendChild(x.no);
  x.metin=el('p','kr-degis-metin');yan.appendChild(x.metin);
  x.bilgi=el('div','kr-degis-bilgi');yan.appendChild(x.bilgi);
  var sh=el('p','kr-degis-sec-h',T('Bu sahne için','For this scene'));sh.id='kr-degis-sec-h';yan.appendChild(sh);
  x.sec=el('div','kr-degis-sec');x.sec.setAttribute('role','group');x.sec.setAttribute('aria-labelledby','kr-degis-sec-h');yan.appendChild(x.sec);
  x.hata=el('p','alan-hata kr-degis-hata');x.hata.setAttribute('role','alert');yan.appendChild(x.hata);
  yan.appendChild(el('p','ipucu kr-degis-not',T('Yüklediğin dosya yalnız bu sekmede kalır (kaydedilmez); PNG, JPG ya da WebP, en fazla 5 MB.','Your upload stays in this tab only (not saved); PNG, JPG or WebP, up to 5 MB.')));
  gv.appendChild(yan);ic.appendChild(gv);
  var alt=el('div','kr-degis-alt');
  x.onc=dugme('btn-cizgi kr-degis-onc','geri',T('Önceki','Previous'));alt.appendChild(x.onc);
  var ip=el('p','ipucu kr-degis-ipucu',T('← → ile sahneler arasında geç · Esc kapatır','Use ← → to move between scenes · Esc closes'));ip.id='kr-degis-ipucu';alt.appendChild(ip);
  x.snr=dugme('btn-cizgi kr-degis-snr',null,T('Sonraki','Next'));x.snr.appendChild(ikon('ileri'));alt.appendChild(x.snr);ic.appendChild(alt);
  /* Faz 5 C-2: uçtaki Önceki/Sonraki kapalıyken nedeni okunur (sr) ve fareyle görünür (title) */
  x.oncN=el('span','sr',T('Zaten ilk sıradasın.','Already at the first one.'));x.oncN.id='kr-'+MOD+'-dg-ilk';x.oncN.hidden=true;alt.appendChild(x.oncN);
  x.snrN=el('span','sr',T('Zaten son sıradasın.','Already at the last one.'));x.snrN.id='kr-'+MOD+'-dg-son';x.snrN.hidden=true;alt.appendChild(x.snrN);
  x.durum=el('p','sr');x.durum.setAttribute('role','status');ic.appendChild(x.durum);
  x.dosya=el('input','sr kr-degis-dosya');x.dosya.type='file';x.dosya.accept=ctx.TURLER.join(',');x.dosya.tabIndex=-1;x.dosya.setAttribute('aria-hidden','true');ic.appendChild(x.dosya);
  d.body.appendChild(dlg);
  x.dlg=dlg;x.h=h;x.i=0;x.acan=null;x.hist=false;
  function kapandi(){
    clearTimeout(ctx.DG_T);d.documentElement.classList.remove('kr-degis-acik');
    if(x.hist){x.hist=false;try{if(history.state&&history.state.krDegis)geriGit()}catch(e){}}
    var o=x.acan;x.acan=null;if(x.sessiz){x.sessiz=false;return}
    if(!(o&&o.isConnected)){var li=ctx.R.liste&&ctx.R.liste.querySelector('[data-i="'+x.i+'"]');o=li&&li.querySelector('.kr-gorsel-degis')||ctx.R.degisB}
    if(o&&o.isConnected&&o.focus)o.focus();
  }
  x.kapandi=kapandi;
  dlg.addEventListener('close',kapandi);
  dlg.addEventListener('cancel',function(e){e.preventDefault();degisKapat()});
  kp.addEventListener('click',degisKapat);x.bitti.addEventListener('click',degisKapat);
  x.onc.addEventListener('click',function(){if(!pasifMi(x.onc))degisGit(x.i-1)});
  x.snr.addEventListener('click',function(){if(!pasifMi(x.snr))degisGit(x.i+1)});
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
      degisDurum(T(tekil(i)+' için kendi dosyan eklendi; yalnız bu sekmede kalır.','Your file was added to '+tekil(i).toLocaleLowerCase('en-US')+'; it stays in this tab only.'));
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
function degisAc(i,tetik){
  if(!ctx.st||!ctx.M||!ctx.st.sahneler.length)return;var x=degisKur();
  if(ctx.st.oynat&&ctx.st.oynat.playing){ctx.st.oynat.pause();oynatYaz()}
  x.i=Math.max(0,Math.min(ctx.st.sahneler.length-1,i|0));x.acan=tetik||ctx.R.degisB;degisHata('');x.durum.textContent='';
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
  var s=ctx.st.sahneler[k];degisDurum(tekil(k)+(s.text?': '+kisaMetin(s):'')+' · '+medyaAd(medyaTur(s)));
}
/* yeniden çizim: şerit, büyük önizleme, bilgi ve seçenekler; odak data-dg anahtarıyla aynı düğmeye geri konur */
function degisYaz(){
  var x=ctx.DG;clearTimeout(ctx.DG_T);if(!x||!x.dlg.open||!ctx.st||!ctx.M)return;
  var n=ctx.st.sahneler.length;if(!n){degisKapat();return}
  if(x.i>=n)x.i=n-1;var i=x.i,s=ctx.st.sahneler[i],t=medyaTur(s);
  var fo=d.activeElement,fk=fo&&x.dlg.contains(fo)?fo.getAttribute('data-dg'):null;
  var p=proje(),a=ctx.M.aspects[ctx.st.t.aspect]||ctx.M.aspects['9:16'],hz=0;
  x.serit.textContent='';x.serit.setAttribute('data-yon',a[0]>a[1]?'yatay':a[0]<a[1]?'dikey':'kare');
  ctx.st.sahneler.forEach(function(z,k){
    var ok=degisTamam(z);if(ok)hz++;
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
  x.say.textContent=T(hz+'/'+n+' sahne hazır',hz+'/'+n+(n===1?' scene':' scenes')+' ready');
  /* büyük önizleme: kutuya sığan en büyük boy (yalnız çizim; oynatıcı ayrı) */
  var bw=x.sahne.clientWidth||320,bh=x.sahne.clientHeight||320,w=Math.max(96,Math.floor(Math.min(bw,bh*a[0]/a[1])));
  boyut(x.cv,ctx.st.t.aspect,w);x.cv.style.setProperty('--dg-w',w+'px');
  try{ctx.M.drawSlide(x.cv.getContext('2d'),p,i)}catch(e){}
  x.cv.setAttribute('aria-label',T(tekil(i)+' önizlemesi','Preview of '+tekil(i).toLocaleLowerCase('en-US'))+(s.text?': '+kisaMetin(s):''));
  x.no.textContent=tekil(i)+' / '+n;
  x.metin.textContent=String(s.text||'').replace(/\*/g,'')||T('(Ekran metni boş)','(No screen text)');
  x.bilgi.textContent='';x.bilgi.appendChild(el('span','kr-medya-tur',medyaAd(t)));
  if(t==='video')x.bilgi.appendChild(vidKunye(s.video));else if(t==='foto')x.bilgi.appendChild(kunye(s.gorsel));
  /* seçenekler */
  /* Başka görsel/video yüklenirken düğme meşgul kalsın: aynı sahnede seçenekler yeniden kurulmaz */
  var mesgul=x.secI===i&&x.sec.querySelector('[aria-busy="true"]');x.secI=i;
  if(!mesgul){
  x.sec.textContent='';
  function ek(b,key){b.setAttribute('data-dg',key);x.sec.appendChild(b);return b}
  if(stokVar()){
    var sb=ek(dugme('btn-cizgi kr-degis-stok','arama',T('Stok ara','Search stock')),'stok');sb.setAttribute('aria-haspopup','dialog');
    var q=s.q||VID&&(ilk4(s.text)||ilk4(s.sub))||ctx.st.q||ctx.st.konu||'';
    if(q){var qs=el('span','kr-degis-q','“'+q+'”');sb.appendChild(qs)}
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
  var rb=ek(dugme('btn-cizgi kr-degis-renk','tasarim',T('Görselsiz (renk)','No media (colour)')),'renk');rb.setAttribute('aria-pressed',t==='yok'?'true':'false');
  rb.addEventListener('click',function(){
    if(!ctx.st||ctx.st.sahneler[i]!==s)return;
    yerelBirak(s);if(s.video){vidBirak(s.video.el);s.video=null}
    s.gorsel=null;s.bekleyen=null;s.vbekleyen=null;s.elle=true;s.oto=false;s.begen=true;
    gorselYenile(i);guncelle();degisYaz();
    degisDurum(T(tekil(i)+' görselsiz; tema rengi kullanılır.',tekil(i)+' has no media; the theme colour is used.'));
  });
  var gb=ek(dugme('btn-hafif kr-degis-begen',null,s.begen?T('Beğenildi ✓','Kept ✓'):T('Bu sahneyi beğendim','Keep this scene')),'begen');gb.setAttribute('aria-pressed',s.begen?'true':'false');
  gb.addEventListener('click',function(){
    if(!ctx.st||ctx.st.sahneler[i]!==s)return;s.begen=true;
    if(i<ctx.st.sahneler.length-1)degisGit(i+1);else{degisYaz();x.bitti.focus();degisDurum(T('Tüm sahneler gözden geçti. Bitti ile kapat.','All scenes reviewed. Press Done to close.'))}
  });
  }
  pasif(x.onc,i===0);pasif(x.snr,i>=n-1);
  if(x.oncN){var u0=i===0,u1=i>=n-1;x.oncN.hidden=!u0;x.snrN.hidden=!u1;dby(x.onc,x.oncN.id,u0);dby(x.snr,x.snrN.id,u1);[[x.onc,u0,x.oncN],[x.snr,u1,x.snrN]].forEach(function(z){z[0].removeAttribute('title');if(z[1])z[0].setAttribute('data-ipucu',z[2].textContent);else z[0].removeAttribute('data-ipucu')})}
  if(fk){var z=x.dlg.querySelector('[data-dg="'+fk+'"]');if(z&&z!==d.activeElement)z.focus({preventScroll:true})}
}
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
  var ab=dugme('btn-cizgi kr-stok-arab','arama',T('Ara','Search'));ab.type='submit';f.appendChild(ab);ic.appendChild(f);
  x.durum=el('p','sr');x.durum.setAttribute('role','status');ic.appendChild(x.durum);
  x.govde=el('div','kr-stok-govde');ic.appendChild(x.govde);
  x.izgara=el('div','kr-stok-izgara');x.izgara.setAttribute('role','group');x.izgara.setAttribute('aria-label',T('Arama sonuçları','Search results'));x.govde.appendChild(x.izgara);
  x.bos=el('div','kr-stok-bos');x.bos.hidden=true;x.govde.appendChild(x.bos);
  x.hata=el('div','not not-hata kr-stok-hata');x.hata.hidden=true;
  x.hataM=el('span');x.hata.appendChild(x.hataM);
  x.tekrar=dugme('btn-cizgi','tekrar',T('Tekrar dene','Try again'));x.hata.appendChild(x.tekrar);
  /* oturum düştüyse (401 login_required) tekrar yerine giriş bağlantısı; giriş sonrası bu sayfaya döner */
  x.giris=el('a','btn-cizgi',T('Giriş yap','Sign in'));x.giris.hidden=true;x.hata.appendChild(x.giris);x.govde.appendChild(x.hata);
  x.daha=dugme('btn-cizgi kr-stok-daha',null,T('Daha fazla göster','Show more'));x.daha.hidden=true;ic.appendChild(x.daha);
  var alt=el('div','kr-stok-alt');
  x.vazgec=dugme('btn-hafif kr-stok-vazgec',null,T('Görselsiz devam','Continue without an image'));alt.appendChild(x.vazgec);
  var pk=el('p','kr-stok-pexels');x.pkM=el('span',null,T('Fotoğraflar ','Photos provided by '));pk.appendChild(x.pkM);pk.appendChild(dis(el('a'),ctx.PX,'Pexels'));if(!EN)pk.appendChild(d.createTextNode(' sağlıyor'));
  alt.appendChild(pk);ic.appendChild(alt);
  d.body.appendChild(dlg);
  x.dlg=dlg;x.h=h;x.q=q;x.f=f;x.ac=null;x.sira=0;x.sonuc=[];x.sayfa=1;x.sonraki=false;x.onbellek={};x.i=0;x.acan=null;x.odak=null;
  function kapat(){if(dlg.close){if(dlg.open)dlg.close()}else{dlg.removeAttribute('open');kapandi()}}
  function kapandi(){
    if(x.ac){try{x.ac.abort()}catch(e){}x.ac=null}x.sira++;if(x.harciyor&&x.harciyor.yukle)x.harciyor=null;
    var o=x.odak||x.acan;x.odak=null;x.acan=null;if(o&&o.isConnected&&o.focus)o.focus();
  }
  x.kapat=kapat;
  kp.addEventListener('click',kapat);
  x.vazgec.addEventListener('click',function(){var sx=ctx.st&&ctx.st.sahneler[x.i],yok=!(sx&&(sx.gorsel||sx.video&&sx.video.hazir));kapat();if(yok)S.durum(T('Görsel eklenmedi; sahne görselsiz kalır.','No image added; the scene stays without one.'))});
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
  x.tekrar.addEventListener('click',function(){ara(x.sayfa>1&&x.sonuc.length?x.sayfa:1)});
  x.daha.addEventListener('click',function(){ara(x.sayfa+1)});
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
function vidSekmeVar(){return !!(VID&&typeof S.stok==='function'&&stokVar()&&denemeDurum()!=='var')}
function turSec(t){
  var x=ctx.SK;x.tur=t==='video'?'video':'foto';var v=x.tur==='video';
  x.sV.setAttribute('aria-pressed',v?'true':'false');x.sF.setAttribute('aria-pressed',v?'false':'true');
  x.h.textContent=v?T('Video seç','Choose a video'):T('Görsel seç','Choose an image');
  x.pkM.textContent=v?T('Videolar ','Videos provided by '):T('Fotoğraflar ','Photos provided by ');
  if(x.ac){try{x.ac.abort()}catch(e){}x.ac=null}x.sira++;
  x.izgara.textContent='';x.sonuc=[];x.sayfa=1;x.daha.hidden=true;seciciDurum('');
}
function sure(n){n=Math.round(+n||0);return Math.floor(n/60)+':'+('0'+n%60).slice(-2)}
function odakla(b,j){b.forEach(function(z,k){z.tabIndex=k===j?0:-1});if(b[j])b[j].focus()}
function seciciDurum(tur,m){
  var x=ctx.SK;x.hata.hidden=tur!=='hata';x.bos.hidden=tur!=='bos';
  var gir=tur==='hata'&&/giriş yap|Sign in/.test(m);x.giris.hidden=!gir;if(gir)x.giris.href=girisYol();
  if(tur==='hata'){x.hataM.textContent=m;x.tekrar.hidden=/kullanılamıyor|isn’t available|hakkın doldu|renew tomorrow|giriş yap|Sign in/.test(m)}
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
  if(ctx.DG&&ctx.DG.dlg.open)x.odak=odakHedef(x.i);else{var li=ctx.R.liste&&ctx.R.liste.querySelector('[data-i="'+x.i+'"]');x.odak=li&&li.querySelector('.kr-kilit-bag')||ctx.R.liste&&ctx.R.liste.querySelector('.kr-kilit-bag')}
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
      if(!ctx.st||ctx.st.sahneler[i]!==s){stokYayin(true);S.durum(T('Deneme görseli kullanıldı; sahne silindiği için görsel eklenmedi.','Trial image used; the scene was deleted, so no image was added.'));return}
      ekle(sira!==x.sira);
    },function(e){
      birak();bitir();
      if(e&&e.kod==='plan'){if(sira===x.sira)planKilidi(e);else{S.D.stock=false;S.D.stokKilit=true;stokYayin()}return}
      if(sira!==x.sira)return;
      var m=kullanHata(e);x.durum.textContent=m;S.toast(m);
      if(e&&e.kod==='login_required'){seciciDurum('hata',T('Görsel aramak için giriş yap.','Sign in to search images.'))}
    });
  };
  function ekle(sessiz){
    yerelBirak(s);if(s.video){vidBirak(s.video.el);s.video=null}s.gorsel=gorselNesne(p,im);s.elle=true;s.oto=false;
    /* deneme hakkı bittiyse (kabuk stock=false yaptı) tüm satırlar yeniden çizilir: ötekiler kilide döner */
    function satirlar(){if(stokVar())gorselYenile(i);else stokYayin(true)}
    if(sessiz){satirlar();guncelle();S.durum(T(tekil(i)+' için deneme görseli eklendi.','Trial image added to '+tekil(i).toLocaleLowerCase('en-US')+'.'));return}
    x.odak=null;satirlar();
    x.odak=odakHedef(i);
    x.kapat();guncelle();
    if(VID)sahneyeGit(i);else slaytGit(i);
    S.durum(T(tekil(i)+' için görsel eklendi. Fotoğraf: '+s.gorsel.photographer+' (Pexels).','Image added to '+tekil(i).toLocaleLowerCase('en-US')+'. Photo by '+s.gorsel.photographer+' on Pexels.')+(denemeDurum()==='bitti'?' '+ctx.DENEME_BITTI+'.':''));
  }
  im.onerror=function(){
    birak();b.removeAttribute('aria-busy');b.classList.remove('kr-stok-yukleniyor');if(sira!==x.sira)return;
    var m=T('Bu fotoğraf yüklenemedi; başka birini seç.','This photo couldn’t load; pick another one.');x.durum.textContent=m;S.toast(m);
  };
  im.src=u;
}
function secici(i,tetik,tur){
  if(!ctx.st||!ctx.st.sahneler[i])return;
  var x=seciciKur(),s=ctx.st.sahneler[i];x.i=i;x.acan=tetik;x.odak=null;
  /* E5: video sayfasında Video/Fotoğraf sekmesi; varsayılan: satırın türü, yoksa formdaki tercih */
  var vs=vidSekmeVar();x.sekme.hidden=!vs;
  turSec(vs?(tur||(s.video&&s.video.hazir?'video':s.gorsel?'foto':gTercih()==='video'?'video':'foto')):'foto');
  /* ön değer: sahnenin İngilizce q'su (video ve karusel), video sayfasında yoksa sahne metninin ilk 4 anlamlı kelimesi, sonra taslağın İngilizce q'su */
  var sq=s.q||(VID?(ilk4(s.text)||ilk4(s.sub)):'');
  var on=sq||ctx.st.q||ctx.st.konu||aramaMetni(ctx.st.taslak&&ctx.st.taslak.title)||aramaMetni(s.text)||aramaMetni(s.sub);
  x.qEn=s.q&&on===s.q||!sq&&ctx.st.q&&on===ctx.st.q?on:'';
  /* ön değerin kaynağı kipe göre söylenir: konu varsa videonun/karuselin konusu, yoksa içerik; boşsa hiç anılmaz */
  var kay=!on?'':sq?T('Arama kutusu bu sahneden dolduruldu; istersen değiştir. ','The search is prefilled from this scene; change it if you like. '):ctx.st.konu&&!ctx.st.q?(VID?T('Arama kutusu videonun konusuyla dolu; istersen değiştir. ','The search starts with your video’s topic; change it if you like. '):T('Arama kutusu karuselin konusuyla dolu; istersen değiştir. ','The search starts with your carousel’s topic; change it if you like. ')):T('Arama kutusu içerikten dolduruldu; istersen değiştir. ','The search is prefilled from your content; change it if you like. ');
  x.hedef.textContent=vs?T(tekil(i)+' için arka plan. '+kay+'Sen seçmedikçe değişmez.','Background for '+tekil(i).toLocaleLowerCase('en-US')+'. '+kay+'Nothing changes unless you pick one.'):T(tekil(i)+' için arka plan. '+kay+'Sen seçmedikçe görsel eklenmez.','Background for '+tekil(i).toLocaleLowerCase('en-US')+'. '+kay+'Nothing is added unless you pick a photo.');
  x.vazgec.textContent=s.gorsel||s.video&&s.video.hazir?T('Vazgeç','Cancel'):T('Görselsiz devam','Continue without an image');
  var dn=denemeDurum()==='var';x.deneme.hidden=!dn;
  if(dn){var kl=denemeKalan();x.denemeB.textContent=T(kl+' deneme görseli hakkın var','You have '+kl+' trial image'+(kl===1?'':'s'))}
  x.q.value=on;
  if(x.dlg.showModal){if(!x.dlg.open)x.dlg.showModal()}else x.dlg.setAttribute('open','');
  x.q.focus();x.q.select();
  if(x.q.value)ara(1);else seciciDurum('bos',T('Aramak için bir kelime yaz.','Type a word to search.'));
}
/* ================= BOŞ DURUM: ÖRNEK ================= */
function ornekProje(){
  var sc=VID
    ?(EN?[['Build a morning routine in *3 steps*','Five minutes before coffee',3],['1. Keep your phone *away*','No notifications for 30 minutes',2.5],['2. Write down *one task*','The rest can wait',2.5],['Save it, try it *tomorrow*','',2.5]]
        :[['Sabah rutinini *3 adımda* kur','Kahveden önce 5 dakika',3],['1. Telefonu *uzak tut*','İlk 30 dakika bildirim yok',2.5],['2. Günün *tek işini* yaz','Gerisi bekleyebilir',2.5],['Kaydet, *yarın* dene','',2.5]])
    :(EN?[['What to write in the *first DM*?','Swipe →'],['Use their *name* first','A short, warm opener'],['Ask *one* question','Make it easy to answer'],['Then give *value*','A tip or an example'],['*Save* this list','You’ll need it later']]
        :[['İlk mesaja *ne yazmalı?*','Kaydır →'],['Önce *adıyla* seslen','Kısa ve sıcak bir giriş'],['Tek bir *soru* sor','Cevaplaması kolay olsun'],['Sonra *değer* kat','Bir ipucu ya da örnek'],['Bu listeyi *kaydet*','Sonra lazım olacak']]);
  return {template:VID?'kinetik':'kart',aspect:VID?'9:16':'4:5',palette:VID?'marka':'mercan',lang:EN?'en':'tr',
    brand:{name:T('Örnek Marka','Sample Brand'),handle:EN?'samplebrand':'ornekmarka'},
    scenes:sc.map(function(x){return {text:x[0],sub:x[1],secs:VID?x[2]:0}})};
}
function ornekKur(){
  var bos=$('#d-bos'),Mo=window.SmcMotor;if(!bos||!Mo||bos.querySelector('.kr-ornek'))return;
  if(!ctx.M)ctx.M=Mo;var p=ornekProje(),a=Mo.aspects[p.aspect];
  bos.classList.add('kr-bos');
  var fig=el('figure','kr-ornek');
  var cer=el('div','kr-ornek-cerceve');cer.style.setProperty('--kr-oran',String(a[0]/a[1]));
  var cv=el('canvas','kr-ornek-tuval');cv.setAttribute('role','img');
  cv.setAttribute('aria-label',VID?T('Örnek video önizlemesi: sabah rutini, 4 sahne.','Sample video preview: a morning routine in 4 scenes.'):T('Örnek karusel önizlemesi: ilk mesaj ipuçları, 5 slayt.','Sample carousel preview: first-message tips, 5 slides.'));
  cer.appendChild(cv);cer.appendChild(el('span','kr-rozet',T('Örnek','Sample')));fig.appendChild(cer);
  var cap=el('figcaption','kr-ornek-alt');
  cap.appendChild(el('span',null,VID?T('Örnek önizleme · taslağın böyle oynar','Sample preview · your draft plays like this'):T('Örnek önizleme · slaytların böyle görünür','Sample preview · your slides look like this')));
  var tg=dugme('btn-hafif btn-kucuk kr-ikon-d',null,null,'');cap.appendChild(tg);fig.appendChild(cap);
  var ornekler=bos.querySelector('.st-ornekler');bos.insertBefore(fig,ornekler||null);

  var oyn=null,zam=0,i=0,calis=!AZ,kullanici=false;
  function ciz(){boyut(cv,p.aspect,cv.clientWidth||220,720);Mo.drawSlide(cv.getContext('2d'),p,i)}
  function dugmeYaz(){tg.textContent='';tg.appendChild(ikon(calis?'dur':'oynat',calis?'':'ikon-dolu'));var e=calis?T('Örneği duraklat','Pause sample'):T('Örneği oynat','Play sample');tg.setAttribute('aria-label',e);ipucuVer(tg,e)}
  function bas(){
    if(VID){if(oyn)oyn.resume()}
    else{clearInterval(zam);zam=setInterval(function(){i=(i+1)%p.scenes.length;ciz()},2400)}
  }
  function dur(){if(VID){if(oyn)oyn.pause()}else clearInterval(zam)}
  if(VID){
    oyn=Mo.play(cv,p,{autoplay:calis,loop:true,width:0});
    if(!calis){var P0=p.scenes[0].secs;oyn.seek(P0*0.7)}
  }else{ciz();Mo.ready().then(ciz,ciz);if(calis)bas()}
  if(window.ResizeObserver)new ResizeObserver(function(){if(oyn)oyn.resize();else ciz()}).observe(cer);
  dugmeYaz();
  tg.addEventListener('click',function(){calis=!calis;kullanici=true;if(calis)bas();else dur();dugmeYaz()});
  if(window.MutationObserver)new MutationObserver(function(){if(bos.hidden)dur();else if(calis)bas()}).observe(bos,{attributes:true,attributeFilter:['hidden']});
  d.addEventListener('visibilitychange',function(){if(d.hidden)dur();else if(calis&&!bos.hidden)bas()});
  void kullanici;
}
return {aktarKur:aktarKur,aktarNot:aktarNot,degisAc:degisAc,degisKapat:degisKapat,degisYaz:degisYaz,degisZamanla:degisZamanla,hataMetni:hataMetni,ilerleYaz:ilerleYaz,iskelet:iskelet,markaKur:markaKur,mesgul:mesgul,odakla:odakla,
ornekKur:ornekKur,planKilidi:planKilidi,sec:sec,secici:secici,seciciDurum:seciciDurum,seciciKur:seciciKur,sil:sil,sure:sure,tasi:tasi,vidSekmeVar:vidSekmeVar,yerelBirak:yerelBirak};
};
})();
