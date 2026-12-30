/* Stüdyo · Kurgu — tembel modül (Faz 11): AI seslendirme üretimi (sesOlustur), TTS isteği, WSOLA hız ayarı ve "Dinle" örneği.
   studyo-kurgu.js ve studyo-kurgu-ses.js'ten taşındı; davranış aynı. Ses bağlamı tıklamada (jest içinde) çağıranda açılır;
   modül ilk "Seslendir"/"Dinle"de (ya da boşta önceden) import() ile gelir: window.ckModul['kurgu-ses-ui'].kur(ctx). */
(function(){'use strict';
var MK=window.ckModul=window.ckModul||{};if(MK['kurgu-ses-ui'])return;
MK['kurgu-ses-ui']={kur:function(ctx){
var S=ctx.S,T=ctx.T,MOD=ctx.MOD,KS=ctx.KS,guncelle=ctx.guncelle,oynatYaz=ctx.oynatYaz,tekil=ctx.tekil,sn=ctx.sn,vidSureBak=ctx.vidSureBak,zamanda=ctx.zamanda,
ozetYaz=ctx.ozetYaz,kayitZamanla=ctx.kayitZamanla,API_T=KS.API_T,RID_RE=KS.RID_RE,
ridGecerli=KS.ridGecerli,sesBag=KS.sesBag,sesBuda=KS.sesBuda,sesBul=KS.sesBul,sesCtx=KS.sesCtx,sesDili=KS.sesDili,sesDur2=KS.sesDur2,sesEksik=KS.sesEksik,
sesHakYaz=KS.sesHakYaz,sesHata=KS.sesHata,sesHizKaydet=KS.sesHizKaydet,sesIlerle=KS.sesIlerle,sesKalanYaz=KS.sesKalanYaz,sesMetni=KS.sesMetni,sesNot=KS.sesNot,
sesOto=KS.sesOto,sesTasma=KS.sesTasma,sesYaz=KS.sesYaz,dinleYaz=KS.dinleYaz;
/* ---- F2 (26.11): AI seslendirme — yalnız video, isteğe bağlı, KAPALI başlar ----
   GET {API}/gen/tts/sesler (oturumsuz) ucu yoksa / yanıt bozuksa grup gizli; acik:false ise kutu kapalı + "yakında".
   Her sahnenin metni POST {API}/gen/tts (Bearer oturum) ile sırayla mp3 alınır, decodeAudioData ile AudioBuffer olur.
   Ses yalnız bu sekmenin belleğinde durur (anahtar: ses|metin); kayda yalnız {acik,id} yazılır. Dönüşte "Sesi yeniden oluştur".
   Sahne süresi sese göre uzar: secs = max(secs, ses + 0,4) (motor sınırı 15 sn). */
/* 29.11 öz ayar (ek hak harcamaz). Sunucu metni gen-prompt KELIME_HIZI (tr 2,3 / en 2,6 kelime/sn, ölçülmemiş tahmin) ile
   boyutlar; gerçek ses yuvadan uzunsa en çok %15 hızlandırılır. Ses AudioBuffer olarak çalındığından playbackRate perdeyi
   de yükseltirdi: onun yerine WSOLA ile perde korunarak kısaltılmış yeni tampon üretilir; önizleme ve dışa aktarma aynı
   tamponu çaldığı için indirilen video önizlemeyle aynıdır. r ≤ 1 ya da hata → tampon aynen döner. */
/* eksik sahne seslerini sırayla al; her biri gelince sahne süresi uzar ve önizleme güncellenir */
function sesOlustur(){
  if(!ctx.st||KS.SES.iptal||KS.SES.durum!=='acik'||!ctx.st.ses.acik)return;
  var tk=S.oturumJeton&&S.oturumJeton();
  if(!tk){sesNot(sesHata({kod:'login_required'}),'uyari',true);sesYaz();return}
  var is=sesEksik().map(function(i){var s=ctx.st.sahneler[i];return {s:s,m:sesMetni(s)}});
  if(!is.length){sesYaz();return}
  if(ctx.st.oynat&&ctx.st.oynat.playing){ctx.st.oynat.pause();oynatYaz()}
  clearTimeout(KS.SES.oto);KS.SES.oto=0;
  if(!ridGecerli()){ctx.st.ses.rid='';ctx.st.ses.ridSon=0}
  var ac=new AbortController(),bu=ctx.st,id=ctx.st.ses.id,n=is.length,k=0,uzun=[],ilkHata=null,denenen={};
  is.forEach(function(x){denenen[id+'|'+x.m]=1});
  KS.SES.iptal=ac;sesIsaret(true);sesNot('');sesIlerle(0,n);sesYaz();
  S.durum(T(n+' sahne seslendiriliyor…','Voicing '+n+(n===1?' scene…':' scenes…')));
  var z=Promise.resolve();
  is.forEach(function(x){z=z.then(function(){
    if(ac.signal.aborted||ctx.st!==bu)throw {kod:'iptal'};
    /* B·4: geçerli rid yoksa ilk istek yeni oturum açar (1 hak); sonrakiler aynı rid ile hak harcamaz */
    var yeni=!bu.ses.rid,gv={metin:x.m,ses:id};if(yeni)gv.yeni=true;else gv.rid=bu.ses.rid;
    return ttsIste(gv,tk,ac.signal).then(function(o){
      if(o.kalan!=null){sesKalanYaz(o.kalan);sesHakYaz()}
      if(yeni){
        if(!o.rid)throw {kod:'tts_hata'};
        bu.ses.rid=o.rid;bu.ses.ridSon=Date.now()+KS.RID_OM;bu.ses.yeniden=false;KS.SES.hakYok=false;kayitZamanla();
      }
      if(ctx.st!==bu)throw {kod:'iptal'};
      var b=o.b,i=ctx.st.sahneler.indexOf(x.s),gec=i>=0&&sesMetni(x.s)===x.m;
      sesHizKaydet(sesDili(sesBul(id)),x.m,b.duration);
      /* 29.11 öz ayar: ses sahne yuvasına (secs − 0,4) sığmıyorsa en çok ×1,15 hızlanır (perde korunur); yine taşarsa eski uzatma sürer */
      if(gec){var hz=Math.min(1.15,b.duration/Math.max(0.5,x.s.secs-0.4));if(hz>1.02)b=sesSikistir(b,hz)}
      KS.SES.tampon[id+'|'+x.m]=b;KS.SES.uretildi=true;k++;
      if(gec){
        var hd=Math.min(15,Math.max(x.s.secs,Math.ceil((b.duration+0.4)*2-1e-6)/2));
        if(b.duration+0.4>15.01)uzun.push(i);
        ctx.sesSureUzat(x,i,hd);
      }
      sesIlerle(k,n);guncelle();
    },function(e){
      if(e&&e.kod==='iptal')throw e;
      var i=ctx.st===bu?ctx.st.sahneler.indexOf(x.s):-1;
      /* boş/uzun metin yalnız o sahneyi atlar; diğer hatalar döngüyü durdurur */
      if(e&&(e.kod==='metin_bos'||e.kod==='metin_uzun'||e.kod==='too_large')){if(!ilkHata)ilkHata={e:e,i:i<0?null:i};return}
      e.i=i<0?null:i;throw e;
    });
  })});
  z.then(function(){
    if(ctx.st!==bu)return;
    KS.SES.sus=true;
    ctx.st.ses.geri=false;sesBuda();
    var m;
    if(ilkHata){m=sesHata(ilkHata.e,ilkHata.i);sesNot(m,'uyari')}
    else if(uzun.length){m=T(uzun.map(function(i){return tekil(i)}).join(', ')+' sesi 15 sn’yi aşıyor ve sonu kesilir; metni kısalt.',uzun.map(function(i){return tekil(i)}).join(', ')+' audio runs past 15 s and gets cut; shorten the text.');sesNot(m,'uyari')}
    else if((m=sesTasma())){sesNot(m,'uyari')}
    else{m=T('Sesli önizleme hazır.','Voiced preview is ready.');sesNot('');S.toast(m);m=''}
    if(m)sesDuyur(m);
    /* E4: başa sar, büyük düğme "Sesli oynat ▶" */
    if(ctx.st.oynat){try{ctx.st.oynat.pause();ctx.st.oynat.seek(0)}catch(x){}zamanda(0,ctx.st.toplam,true);if(ctx.R.buyuk)ctx.R.buyuk.setAttribute('data-yazi',T('Sesli oynat ▶','Play with sound ▶'));oynatYaz()}
  },function(e){
    if(ctx.st!==bu)return;
    KS.SES.sus=true;
    if(e&&e.kod==='iptal'){if(!ctx.st.ses.acik)return;sesNot('');S.durum(T('Seslendirme iptal edildi.','Voiceover cancelled.'));return}
    if(e&&e.kod==='tts_kapali'){KS.SES.durum='kapali';ctx.st.ses.acik=false;sesNot(sesHata(e));sesDuyur(sesHata(e));guncelle();return}
    if(e&&e.kod==='ses_hak_yok'){KS.SES.hakYok=true;if(e.plan)KS.SES.hakPlan=String(e.plan);if(typeof e.kalan==='number')sesKalanYaz(e.kalan);sesNot('');S.durum(sesHata(e));return}
    if(e&&e.kod==='hak_onay_gerek'){bu.ses.rid='';bu.ses.ridSon=0;sesNot('');S.durum(T('Seslendirmek için düğmeye bas — 1 hak kullanır.','Press to voice — uses 1 credit.'));return}
    if(e&&(e.kod==='ses_oturum_bitti'||e.kod==='rid_gecersiz')){bu.ses.rid='';bu.ses.ridSon=0;bu.ses.yeniden=true;sesNot('');S.durum(sesHata(e));return}
    var m=sesHata(e,e&&e.i);sesNot(m,sesBag(e)?'uyari':'hata',sesBag(e));sesDuyur(m);
  }).then(function(){
    if(KS.SES.iptal===ac)KS.SES.iptal=null;
    if(!KS.SES.iptal)sesIsaret(false);
    if(ctx.st===bu)sesYaz();
    KS.SES.sus=false;
    if(ctx.st===bu){ozetYaz();kayitZamanla();
      /* üretim sürerken değişen metin/ses: bu turda denenmemiş eksik varsa (oturum açıkken) bir kez daha */
      if(ctx.st.ses.acik&&ridGecerli()&&sesEksik().some(function(i){return !denenen[ctx.st.ses.id+'|'+sesMetni(ctx.st.sahneler[i])]}))sesOto('metin');
    }
  });
}
/* dalga3b: tur sonu tek kanaldan okunur. Not satırı canlı bölge; görünüyorsa kendisi okur, hata kutusu açıkken (not gizli) ya da Ses kartı kapalıyken #durum okur.
   Tur biterken sesYaz'ın yazdığı ipucu ve hak bitti paneli görünür ama okunmaz (KS.SES.sus) */
function sesDuyur(m){var n=ctx.R.sesNot,k=n&&n.closest('details');if(!n||n.hidden||(k&&!k.open))S.durum(m)}
/* kvux6 (DG-B2, Y4): seslendirme sürerken kabuk bilir: sayfadan çıkışta "Seslendirme sürüyor…" onayı, brif "Yeniden üret" pasif.
   İşaret döngünün sonunda kalkar; kurgu yeniden kurulup seslendirme durdurulduysa da (sesDur → SES.iptal boş) kalkar, yeni tur sürüyorsa kalmaz */
function sesIsaret(x){if(typeof S.mesgulAyar==='function')S.mesgulAyar('ses',x)}
/* tek istek: mp3 → AudioBuffer; dış iptal + 30 sn zaman aşımı */
function ttsIste(govde,tk,dis){
  var ac=new AbortController(),zm=false,tm=setTimeout(function(){zm=true;ac.abort()},30000),bag=function(){ac.abort()};
  if(dis){if(dis.aborted)ac.abort();else dis.addEventListener('abort',bag)}
  var bit=function(){clearTimeout(tm);if(dis)dis.removeEventListener('abort',bag)};
  return fetch(API_T+'/gen/tts',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+tk},body:JSON.stringify(govde),credentials:'omit',cache:'no-store',signal:ac.signal}).then(function(r){
    var ct=String(r.headers.get('content-type')||'');
    if(r.ok&&!/json/i.test(ct)){
      var rid=String(r.headers.get('x-ses-rid')||''),kh=r.headers.get('x-ses-kalan'),kl=kh!=null&&/^\d+$/.test(kh)?+kh:null;
      return r.arrayBuffer().then(function(ab){return {ab:ab,rid:RID_RE.test(rid)?rid:'',kalan:kl}});
    }
    return r.json().then(function(j){j=j||{};throw {kod:String(j.error||j.hata||'genel'),scope:j.scope,max:j.max,neden:j.neden,kalan:j.kalan,ek_paket:j.ek_paket,plan:j.plan,field:j.field}},function(e){if(e&&e.kod)throw e;throw {kod:'genel'}});
  },function(){throw {kod:dis&&dis.aborted?'iptal':zm?'zaman':'ag'}}).then(function(x){bit();if(!x||!x.ab||!x.ab.byteLength)throw {kod:'tts_hata'};return sesCoz(x.ab).then(function(b){return {b:b,rid:x.rid,kalan:x.kalan}})},function(e){bit();if(dis&&dis.aborted)throw {kod:'iptal'};throw e});
}
function sesCoz(ab){
  var c=ctx.M.audioContext&&ctx.M.audioContext();
  if(!c){var O=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!O)return Promise.reject({kod:'coz'});try{c=new O(1,1,44100)}catch(e){return Promise.reject({kod:'coz'})}}
  return new Promise(function(res,rej){
    var ok=function(b){if(b&&b.duration>0)res(b);else rej({kod:'coz'})},no=function(){rej({kod:'coz'})},p;
    try{p=c.decodeAudioData(ab,ok,no)}catch(e){no();return}
    if(p&&typeof p.then==='function')p.then(ok,no);
  });
}
function sesSikistir(b,r){
  try{
    var sr=b.sampleRate,L=b.length,C=b.numberOfChannels,N=2*Math.round(sr*0.015),H=N/2,D=Math.round(sr*0.008),M2=Math.floor(L/r);
    if(!(r>1)||L<N*4||!(M2>0))return b;
    var x0=b.getChannelData(0),w=new Float32Array(N),ws=new Float32Array(M2+N),gi=[],ci=[],i,j,c,k,p,once=0,pos;
    for(i=0;i<N;i++)w[i]=0.5-0.5*Math.cos(2*Math.PI*i/N); // periyodik Hann: %50 örtüşmede toplam 1
    for(c=0;c<C;c++){gi.push(b.getChannelData(c));ci.push(new Float32Array(M2+N))}
    for(k=0;k*H<M2;k++){
      var ideal=Math.min(L-N,Math.round(k*H*r));pos=ideal;
      /* önceki çerçevenin doğal devamına (once+H) en çok benzeyen yer, ±8 ms içinde (normalleştirilmiş ilinti, seyrek örnek) */
      if(k>0){var hd=once+H,en=-Infinity,a0=Math.max(0,ideal-D),a1=Math.min(L-N,ideal+D);
        for(p=a0;p<=a1;p+=2){var sm=0,e=1e-9;for(j=0;j<H;j+=4){var v=x0[p+j];sm+=x0[hd+j]*v;e+=v*v}sm/=Math.sqrt(e);if(sm>en){en=sm;pos=p}}}
      var o=k*H;
      for(c=0;c<C;c++){var xi=gi[c],yo=ci[c];for(j=0;j<N;j++)yo[o+j]+=w[j]*xi[pos+j]}
      for(j=0;j<N;j++)ws[o+j]+=w[j];
      once=pos;
    }
    var nb;try{nb=new AudioBuffer({length:M2,numberOfChannels:C,sampleRate:sr})}catch(e){var cx=ctx.M.audioContext&&ctx.M.audioContext();if(!cx)return b;nb=cx.createBuffer(C,M2,sr)}
    for(c=0;c<C;c++){var y=ci[c];for(i=0;i<M2;i++)if(ws[i]>1e-3)y[i]/=ws[i];nb.getChannelData(c).set(y.subarray(0,M2))}
    return nb.duration>0?nb:b;
  }catch(e){return b}
}
/* "Dinle": seçili sesten kısa örnek (bellekte saklanır; ikinci basış durdurur) */
function sesDinle(){
  if(!ctx.st||KS.SES.durum!=='acik')return;
  if(KS.SES.dinleKaynak||KS.SES.dinle){sesDur2();return}
  var c=sesCtx();if(!c){sesNot(sesHata({kod:'coz'}),'hata');return}
  var id=ctx.st.ses.id,v=sesBul(id),k='ornek|'+id;
  var cal=function(b){
    if(ctx.st&&ctx.st.oynat&&ctx.st.oynat.playing){ctx.st.oynat.pause();oynatYaz()}
    var src=c.createBufferSource();src.buffer=b;src.connect(c.destination);
    src.onended=function(){if(KS.SES.dinleKaynak===src){KS.SES.dinleKaynak=null;dinleYaz(false)}};
    KS.SES.dinleKaynak=src;dinleYaz(true);try{src.start()}catch(e){KS.SES.dinleKaynak=null;dinleYaz(false)}
  };
  if(KS.SES.tampon[k]){cal(KS.SES.tampon[k]);return}
  var tk=S.oturumJeton&&S.oturumJeton();
  if(!tk){sesNot(sesHata({kod:'login_required'}),'uyari',true);return}
  var ac=new AbortController();KS.SES.dinle=ac;dinleYaz(true);
  /* B·4: örnek ücretsiz — metin gönderilmez, sunucu sabit örnek cümleyi okur */
  ttsIste({ornek:true,ses:id},tk,ac.signal).then(function(o){
    var b=o.b;
    if(KS.SES.dinle!==ac)return;KS.SES.dinle=null;KS.SES.tampon[k]=b;if(ctx.st&&ctx.st.ses.id===id)cal(b);else dinleYaz(false);
  },function(e){
    if(KS.SES.dinle!==ac)return;KS.SES.dinle=null;dinleYaz(false);if(e&&e.kod==='iptal')return;
    if(e&&e.kod==='tts_kapali'){KS.SES.durum='kapali';ctx.st.ses.acik=false;guncelle()}
    sesNot(sesHata(e),sesBag(e)?'uyari':'hata',sesBag(e));
  });
}
return {sesOlustur:sesOlustur,sesDinle:sesDinle};
}};
})();
