/* Stüdyo · Kurgu — F2 AI seslendirme bölümü (Faz 9'da studyo-kurgu.js'ten ayrıldı). Faz 11: seslendirme üretimi + "Dinle" tembel kurgu-ses-ui.js modülünde (ctx.sesUI).
   studyo-kurgu.js'ten önce defer yüklenir; kurgu S.kurguSes(ctx) ile çağırır, ctx kapanış durumunu getter/setter ile verir. */
(function(){'use strict';
var S=window.Studyo;if(!S)return;
S.kurguSes=function(ctx){
var EN=ctx.EN,MOD=ctx.MOD,S=ctx.S,T=ctx.T,VID=ctx.VID,bul=ctx.bul,d=ctx.d,dby=ctx.dby,dk=ctx.dk,dugme=ctx.dugme,el=ctx.el,girisYol=ctx.girisYol,grup=ctx.grup,guncelle=ctx.guncelle,hesapYolu=ctx.hesapYolu,ikon=ctx.ikon,
ipucuVer=ctx.ipucuVer,pasif=ctx.pasif,pasifMi=ctx.pasifMi,sesOlustur=ctx.sesOlustur,tekil=ctx.tekil;
var API_T=(function(){var m=d.querySelector('meta[name="api-base"]');return m?String(m.getAttribute('content')||'').replace(/\/+$/,''):''})();
/* Stüdyo kurgusu yalnız bu 12 yuvayı gösterir (/gen/tts/sesler AI Video için 30 yuva döner; biri gizlenince sıradaki Infinity sesi araya girmesin) */
var STUDYO_SES=['tr-TR-Kadin','tr-TR-Erkek','tr-TR-KadinB','tr-TR-ErkekB','en-US-Kadin','en-US-Erkek','en-US-Anlatici','en-GB-Erkek','de-DE-Kadin','es-ES-Erkek','fr-FR-Erkek','ar-SA-Erkek'];
var TTS_MAX=1500,TTS_ID=/^[a-z]{2}-[A-Z]{2}-[A-Za-z]{2,30}$/,RID_RE=/^[A-Za-z0-9_-]{8,160}\.[A-Za-z0-9_-]{22}$/,RID_OM=24*3600*1000-5*60*1000;
/* E3: liste sunucudan gelir (dile göre yuvalar); uç yoksa arayüz dilinin iki varsayılan yuvası. Eski kimlikler yeni yuvaya döner. */
var SES={durum:'bilinmiyor',sus:false,uretildi:false,P:null,iptal:null,dinle:null,dinleKaynak:null,tampon:{},oto:0,
  liste:EN?[{id:'en-US-Kadin',dil:'en',ad:'Hope',cinsiyet:'kadin',yerel:true},{id:'en-US-Erkek',dil:'en',ad:'Mark',cinsiyet:'erkek',yerel:true}]
          :[{id:'tr-TR-Kadin',dil:'tr',ad:'Derya',cinsiyet:'kadin',yerel:true},{id:'tr-TR-Erkek',dil:'tr',ad:'Adam',cinsiyet:'erkek',yerel:true}]};
var SES_ALIAS={'tr-TR-Sarah':'tr-TR-Kadin','tr-TR-Adam':'tr-TR-Erkek','en-US-Alice':'en-US-Kadin','en-US-George':'en-GB-Erkek','fr-FR-Kadin':'fr-FR-Erkek'};
var SES_GRUP={tr:'Türkçe',en:'English',de:'Deutsch',es:'Español',fr:'Français',ar:'العربية'};
var SES_DIL=EN?{tr:'Turkish',en:'English',de:'German',es:'Spanish',fr:'French',ar:'Arabic'}:{tr:'Türkçe',en:'İngilizce',de:'Almanca',es:'İspanyolca',fr:'Fransızca',ar:'Arapça'};
function sesGecerli(id){return SES.liste.some(function(v){return v.id===id})}
function sesDili(v){return v.dil||String(v.id).slice(0,2)}
function sesAdi(v){return v.ad+' ('+(v.cinsiyet==='erkek'?T('erkek','male'):T('kadın','female'))+(v.yerel===false?T(', çok dilli',', multilingual'):'')+')'}
/* varsayılan: arayüz dilinin kadın sesi → aynı dilden ilk ses → listedeki ilk ses */
function sesVarsayilan(){
  var h=EN?'en-US-Kadin':'tr-TR-Kadin';if(sesGecerli(h))return h;
  var on=EN?'en':'tr';for(var i=0;i<SES.liste.length;i++)if(sesDili(SES.liste[i])===on)return SES.liste[i].id;
  return SES.liste[0].id;
}
function ridGecerli(){return !!(ctx.st&&ctx.st.ses&&ctx.st.ses.rid&&ctx.st.ses.ridSon>Date.now())}
/* kalan hak (KB /gen/quota → S.hak().ses); x-ses-kalan gelince önce aylık, sonra ek haktan düşülür */
function sesHakBilgi(){var h=S.hak&&S.hak();return h&&h.ses&&typeof h.ses.kalan==='number'?h.ses:null}
function sesKalanYaz(k){
  var s=sesHakBilgi();if(!s||!(k>=0))return;
  var fark=s.kalan-k;if(fark>0){var ana=Math.max(0,(s.limit||0)-(s.used||0)),al=Math.min(fark,ana);s.used=(s.used||0)+al;s.ek=Math.max(0,(s.ek||0)-(fark-al))}
  s.kalan=k;
}
function sesBul(id){return bul(SES.liste,id)||SES.liste[0]}
/* okunacak metin: ekran metni + alt satır; vurgu yıldızları atılır, boşluklar sadeleşir, 1500 kod noktasına kırpılır */
function sesMetni(s){
  var a=String(s.text||'').replace(/\*/g,'').replace(/\s+/g,' ').trim(),b=String(s.sub||'').replace(/\*/g,'').replace(/\s+/g,' ').trim();
  var t=a&&b?a+(/[.!?…:;]$/.test(a)?' ':'. ')+b:a||b;
  var c=Array.from(t);return c.length>TTS_MAX?c.slice(0,TTS_MAX).join('').trim():t;
}
function sesAnahtar(s){var m=sesMetni(s);return m?ctx.st.ses.id+'|'+m:''}
function sesTampon(s){if(!VID||!ctx.st||!ctx.st.ses||!ctx.st.ses.acik)return null;var k=sesAnahtar(s);return k&&SES.tampon[k]||null}
function sesEksik(){var a=[];ctx.st.sahneler.forEach(function(s,i){var k=sesAnahtar(s);if(k&&!SES.tampon[k])a.push(i)});return a}
function sesSayi(){var n=0;ctx.st.sahneler.forEach(function(s){if(sesMetni(s))n++});return n}
/* bellekte yalnız şu anki sahnelerin (her iki sesle) tamponu kalır */
function sesBuda(){var kul={};ctx.st.sahneler.forEach(function(s){var m=sesMetni(s);if(m)SES.liste.forEach(function(v){kul[v.id+'|'+m]=1})});Object.keys(SES.tampon).forEach(function(k){if(!kul[k])delete SES.tampon[k]})}
function seslerAl(){
  if(SES.P)return SES.P;
  if(!window.fetch||!API_T){SES.durum='yok';return SES.P=Promise.resolve()}
  var ac=window.AbortController?new AbortController():null,tm=ac?setTimeout(function(){ac.abort()},8000):0,o={method:'GET',credentials:'omit',cache:'no-store'};
  if(ac)o.signal=ac.signal;
  SES.P=fetch(API_T+'/gen/tts/sesler',o).then(function(r){clearTimeout(tm);return r.ok?r.json().then(null,function(){return null}):null},function(){clearTimeout(tm);return null}).then(function(j){
    if(!j||j.ok===false||typeof j.acik!=='boolean'){SES.durum='yok';return}
    var l=(Array.isArray(j.sesler)?j.sesler:[]).filter(function(v){return v&&typeof v.id==='string'&&TTS_ID.test(v.id)&&STUDYO_SES.indexOf(v.id)>=0}).slice(0,12)
      .map(function(v){return {id:v.id,dil:v.id.slice(0,2),ad:typeof v.ad==='string'&&v.ad?v.ad.slice(0,30):v.id.split('-')[2],cinsiyet:v.cinsiyet==='erkek'?'erkek':'kadin',yerel:v.yerel===true}});
    if(l.length)SES.liste=l;
    SES.durum=j.acik?'acik':'kapali';
  });
  return SES.P;
}
function sesKur(){
  var ic=el('div','kr-ses'),id='kr-'+MOD+'-ses';
  ctx.R.sesHak=el('p','kr-ses-hak');ctx.R.sesHak.hidden=true;ic.appendChild(ctx.R.sesHak);
  var sat=el('div','kr-ses-ac');
  var cb=el('input','kr-ses-kutu');cb.type='checkbox';cb.id=id+'-ac';cb.checked=!!ctx.st.ses.acik;cb.disabled=true;cb.setAttribute('aria-describedby',id+'-not');ctx.R.sesAc=cb;
  var lb=el('label','kr-ses-l',T('Sahneleri AI sesiyle seslendir','Read the scenes with an AI voice'));lb.htmlFor=cb.id;
  sat.appendChild(cb);sat.appendChild(lb);ic.appendChild(sat);
  var ay=el('div','kr-ses-ayar');ay.hidden=true;ctx.R.sesAyar=ay;
  var sl=el('label','st-etiket kr-ses-etiket',T('Ses','Voice'));sl.htmlFor=id+'-sec';ay.appendChild(sl);
  var ss=el('div','kr-ses-sat');
  var sec=el('select','st-girdi kr-ses-sec');sec.id=id+'-sec';ctx.R.sesSec=sec;ss.appendChild(sec);
  var dn=dugme('btn-cizgi btn-kucuk kr-ses-dinle','oynat',T('Dinle (ücretsiz)','Listen (free)'),T('Seçili sesten kısa örnek dinle','Play a short sample of the selected voice'));dn.setAttribute('aria-pressed','false');ctx.R.sesDinle=dn;ss.appendChild(dn);
  ay.appendChild(ss);
  var dl=el('p','not not-uyari kr-ses-dilnot');dl.hidden=true;ctx.R.sesDilNot=dl;ay.appendChild(dl);
  var kl=el('div','kr-ses-kilit');ctx.R.sesKilit=kl;
  var ob=dugme('btn-ana btn-kucuk kr-ses-olustur','ses',T('Seslendir (1 hak)','Voice it (1 credit)'));ctx.R.sesOlustur=ob;kl.appendChild(ob);
  ctx.R.sesHakNot=el('p','ipucu kr-ses-haknot','');kl.appendChild(ctx.R.sesHakNot);ay.appendChild(kl);
  ay.appendChild(sesPanelKur());
  var il=el('div','kr-ses-ilerleme');il.hidden=true;ctx.R.sesIl=il;
  var iu=el('div','kr-kayit-ust');ctx.R.sesSay=el('span','kr-ses-say','');ctx.R.sesSay.id=id+'-say';iu.appendChild(ctx.R.sesSay);
  var ip=dugme('btn-hafif btn-kucuk','kapat',T('İptal','Cancel'),T('Seslendirmeyi iptal et','Cancel the voiceover'));ip.addEventListener('click',function(){if(SES.iptal)SES.iptal.abort()});iu.appendChild(ip);il.appendChild(iu);
  var bar=el('div','st-ilerleme kr-cubuk');bar.setAttribute('role','progressbar');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');bar.setAttribute('aria-valuenow','0');
  bar.setAttribute('aria-label',T('Seslendirme','Voiceover'));ctx.R.sesBar=bar;ctx.R.sesBarIc=el('span');bar.appendChild(ctx.R.sesBarIc);il.appendChild(bar);ay.appendChild(il);
  ay.appendChild(el('p','ipucu',T('Her sahnenin metni seçtiğin sesle okunur; sahne gerekirse sese göre uzar (en çok 15 sn). Bir video 1 hak kullanır; 24 saat içinde ses ve metin değişiklikleri ek hak harcamaz. Ses videoya eklenir, yalnız bu sekmede tutulur.','Each scene’s text is read in the voice you pick; a scene grows to fit its audio if needed (up to 15 s). One video uses 1 credit; voice and text changes within 24 hours don’t use another. The audio goes into the video and stays only in this tab.')));
  ic.appendChild(ay);
  var nt=el('p','not kr-ses-not');nt.id=id+'-not';nt.setAttribute('aria-live','polite');ctx.R.sesNot=nt;ic.appendChild(nt);
  ic.appendChild(sesHataKur(id));ic.appendChild(sesAcKur());
  cb.addEventListener('change',function(){
    if(SES.durum!=='acik'){cb.checked=false;return}
    ctx.st.ses.acik=cb.checked;ctx.st.ses.geri=false;
    if(!cb.checked){sesDur();sesNot('');guncelle();S.durum(T('Seslendirme kapatıldı.','Voiceover turned off.'));return}
    sesCtx();guncelle();
    sesOto('ac');
  });
  sec.addEventListener('change',function(){
    if(!sesGecerli(sec.value))return;
    sesDur();ctx.st.ses.id=sec.value;sesNot('');guncelle();
    sesOto('ses');
  });
  dn.addEventListener('click',function(){if(!pasifMi(dn))sesDinle()});
  /* dalga1c: seslendirme başlayınca bu düğme gizlenir; odak onda kalsın ki sesYaz "İptal"e taşıyabilsin (Safari tıklanan düğmeyi odaklamaz) */
  ob.addEventListener('click',function(){if(!pasifMi(ob)){if(ob.focus)ob.focus({preventScroll:true});sesCtx();sesOlustur()}});
  return ic;
}
/* B·4: hak bitti paneli — plana göre Pro bağlantısı + herkese ek paket talebi (ödeme akışı yok; hak elle eklenir) */
function sesPanelKur(){
  var p=el('div','kr-ses-panel');p.hidden=true;p.setAttribute('role','status');ctx.R.sesPanel=p;
  ctx.R.sesPanelB=el('p','kr-ses-panel-b',T('Bu ayın seslendirme hakların bitti.','You’ve used this month’s voiceover credits.'));p.appendChild(ctx.R.sesPanelB);
  var sa=el('div','kr-ses-panel-sat');
  var pro=el('a','btn btn-cizgi btn-kucuk kr-ses-pro',T('Pro’ya geç (ayda 6)','Go Pro (6 a month)'));pro.href=EN?'/en/pricing':'/fiyatlar';ctx.R.sesPro=pro;sa.appendChild(pro);
  var ek=el('a','btn btn-ana btn-kucuk kr-ses-ek',T('Ek hak al (+6 video · 299 TL)','Get extra credits (+6 videos · $7)'));
  ek.href=EN?'https://socialmediacorner.co/en/contact?konu=Extra%20voiceover%20pack%20(%2B6)#form':'https://socialmediacorner.co/iletisim?konu=Ek%20seslendirme%20paketi%20(%2B6)#form';
  ek.target='_blank';ek.rel='noopener';ctx.R.sesEk=ek;sa.appendChild(ek);p.appendChild(sa);
  p.appendChild(ctx.R.sesPanelIp=el('p','ipucu',T('Ödeme sonrası hakların 1 iş günü içinde hesabına eklenir. Ses örneklerini dinlemek ücretsiz.','Credits are added to your account within 1 business day of payment. Listening to voice samples is free.')));
  return p;
}
function sesHakYaz(){
  if(!ctx.R.sesHak)return;
  var s=sesHakBilgi();
  /* 23.12 yönetici (sunucu limit null + sinirsiz) */
  if(s&&s.limit==null&&s.sinirsiz===true){ctx.R.sesHak.textContent=T('Seslendirme: Sınırsız · yönetici','Voiceover: Unlimited · admin');ctx.R.sesHak.hidden=false;return}
  if(!s||typeof s.limit!=='number'){ctx.R.sesHak.hidden=true;ctx.R.sesHak.textContent='';return}
  var ana=Math.max(0,s.limit-(s.used||0)),ek=s.ek||0;
  /* F10: planında seslendirme yoksa (demo/ücretsiz, limit 0) "0/0 hak" yerine planı söyle */
  if(s.limit===0&&!ek){ctx.R.sesHak.textContent=T('Seslendirme Basic ve Pro planlarda · ses örnekleri ücretsiz','Voiceover comes with Basic and Pro · voice samples are free');ctx.R.sesHak.hidden=false;return}
  ctx.R.sesHak.textContent=T('Bu ay: '+ana+'/'+s.limit+' seslendirme hakkı'+(ek?' · Ek: '+ek:''),'This month: '+ana+'/'+s.limit+' voiceover credits'+(ek?' · Extra: '+ek:''));
  ctx.R.sesHak.hidden=false;
}
/* E2: değişiklikte kendiliğinden yeniden seslendirme — yalnız geçerli rid varsa (hak harcamaz); yoksa düğme + not */
function sesOto(neden){
  clearTimeout(SES.oto);SES.oto=0;
  if(!ctx.st||!VID||SES.durum!=='acik'||!ctx.st.ses.acik)return;
  if(!sesEksik().length){sesYaz();return}
  /* oturum yoksa otomatik ÜRETME: sesYaz düğmeyi "Seslendir (1 hak)" yapar ve notu yazar */
  if(!ridGecerli()){if(!ctx.R.sesNot.classList.contains('not-hata'))sesNot('');sesYaz();return}
  var bu=ctx.st;
  SES.oto=setTimeout(function(){SES.oto=0;if(ctx.st===bu&&ctx.st.ses.acik&&ridGecerli()&&!SES.iptal)sesOlustur()},neden==='metin'?1200:600);
}
/* kullanıcı jesti içinde önizleme ses bağlamını uyandır */
function sesCtx(){var c=ctx.M&&ctx.M.audioContext&&ctx.M.audioContext();if(c&&c.state!=='running'){try{c.resume()}catch(e){}}return c}
/* sus: metin görünür, ekran okuyucu okumaz (aynı anda başka kanal okuyor) */
function sesNot(m,tur,giris,sus){
  if(!ctx.R.sesNot)return;ctx.R.sesNot.setAttribute('aria-live',sus?'off':'polite');var hk=sesHataAc(m,tur,giris);ctx.R.sesNot.hidden=hk;ctx.R.sesNot.textContent='';ctx.R.sesNot.className='not kr-ses-not'+(m&&tur?' not-'+tur:'');
  if(!m||hk)return;ctx.R.sesNot.appendChild(el('span',null,m));
  if(giris){ctx.R.sesNot.appendChild(d.createTextNode(' '));var hs=giris==='hesap',a=el('a',null,hs?T('Ayarlar sayfasına git','Go to Settings'):T('Giriş yap','Sign in'));a.href=hs?hesapYolu():girisYol();ctx.R.sesNot.appendChild(a)}
}
/* kv2ux8 (10.1): seslendirme hatası not satırı yerine kit uyarı kutusunda: aynı metin + "Kod:" + "Yeniden dene". Yalnız üretim sürerken gelen
   ve sesHata'dan çıkan hata (ses örneği hatası ile giriş/doğrulama bağlantılı not eskisi gibi satırda kalır). Kutu canlı bölge değil: hata
   zaten S.durum ile bir kez duyurulur. Not satırının not-hata/not-uyari sınıfı durur (sesYaz/sesOto hatayı ezmesin). */
var SH=null,sonHata=null;
function sesHataKur(id){
  var k=el('div','ck-uyari ck-uyari--hata kr-ses-hata');k.hidden=true;k.appendChild(ikon('uyari','ck-ikon'));
  var g=el('div','ck-uyari__govde'),m=el('p','ck-uyari__metin','');m.id=id+'-hata';g.appendChild(m);
  var kd=el('p','ck-durum__kod','');g.appendChild(kd);
  var e=el('div','ck-uyari__eylem'),y=dugme('btn-cizgi btn-kucuk kr-ses-yeniden','tekrar',T('Yeniden dene','Try again'));
  y.addEventListener('click',function(){sesYeniden(y)});e.appendChild(y);g.appendChild(e);k.appendChild(g);
  SH={k:k,m:m,kod:kd,e:e,y:y,bos:false};return k;
}
/* aynı istekle düzelmeyen hatalar: yeniden denemek yerine ses/metin değişir ya da beklenir */
function sesBosuna(h){return h.kod==='tts_limit'||h.kod==='metin_uzun'||h.kod==='too_large'||h.kod==='metin_bos'||h.kod==='ses_gecersiz'||h.kod==='tts_hata'&&(h.neden==='ses_yok'||h.neden==='kredi'||h.neden==='anahtar')}
function sesHataAc(m,tur,giris){
  var h=sonHata,x=!!(SH&&m&&tur&&!giris&&SES.iptal&&h&&h.m===m);if(!SH)return false;
  sonHata=null;SH.k.hidden=!x;dby(ctx.R.sesAc,SH.m.id,x);
  if(!x){SH.m.textContent='';SH.kod.textContent='';return false}
  SH.k.classList.toggle('ck-uyari--hata',tur==='hata');SH.k.classList.toggle('ck-uyari--uyari',tur!=='hata');
  SH.m.textContent=m;SH.kod.textContent=T('Kod: ','Code: ')+h.kod;SH.bos=sesBosuna(h);SH.e.hidden=SH.bos;
  return true;
}
/* Onaysız ücretli çağrı yok: oturum açıksa (ya da yönetici) hak harcanmaz, doğrudan dener; değilse önce hak onayı. Onay penceresi açılamıyorsa
   çağrı yapılmaz, ses kartındaki "Seslendir (1 hak)" düğmesine götürür. */
function sesYeniden(tetik){
  var ob=ctx.R.sesOlustur;if(!ctx.st||SES.iptal||SES.soruyor||!ob||ob.hidden||pasifMi(ob))return;
  var hb=sesHakBilgi(),yon=!!hb&&hb.limit==null&&hb.sinirsiz===true,bu=ctx.st;
  var bas=function(){SES.odakIptal=true;sesCtx();sesOlustur();SES.odakIptal=false};
  if(ridGecerli()||yon){bas();return}
  var O=window.ckOdak,ck=window.ck,v=O&&typeof O.onayDialog==='function';
  if(!v&&!(ck&&typeof ck.onayla==='function')){sesKartaGit();return}
  var ek=sesEksik(),n=ek.length,kr=0;ek.forEach(function(i){kr+=sesMetni(bu.sahneler[i]).length});
  var o={baslik:T('Seslendirme 1 hak kullanır.','Voiceover uses 1 credit.'),
    metin:T(n+' sahne, '+kr+' karakter seslendirilecek. Bu video için 1 seslendirme hakkı kullanılır; 24 saat içindeki değişiklikler ek hak harcamaz.'+(hb?' Kalan hakkın: '+hb.kalan+'.':''),
      n+' scene'+(n>1?'s':'')+', '+kr+' characters will be voiced. This uses 1 voiceover credit for this video; changes within 24 hours use no extra credit.'+(hb?' Credits left: '+hb.kalan+'.':'')),
    tamam:T('Onayla · 1 hak','Confirm · 1 credit'),iptal:T('Vazgeç','Cancel'),donus:[tetik]};
  SES.soruyor=true;
  Promise.resolve(v?O.onayDialog(o):ck.onayla(o)).then(function(ok){
    SES.soruyor=false;if(ok!==true||ctx.st!==bu||SES.iptal||!ctx.st.ses.acik||ob.hidden)return;bas();
  },function(){SES.soruyor=false});
}
/* kv2ux8 (10.3): "▶ ile dinle" yerine düğme: önizlemeye kaydırır, sesi açar, baştan oynatır */
function sesAcKur(){
  var b=dugme('btn-cizgi btn-kucuk kr-ses-yeniden kr-ses-dinle-ac','oynat',T('Sesli önizlemeyi aç','Open voiced preview'));b.hidden=true;
  b.addEventListener('click',sesOnizle);ctx.R.sesOnizleB=b;return b;
}
function sesOnizle(){
  var R=ctx.R,o=ctx.st&&ctx.st.oynat;if(!o||ctx.st.mesgul||SES.iptal||!R.oyn)return;
  if(o.playing)o.pause();
  o.seek(0);if(ctx.zamanda)ctx.zamanda(0,ctx.st.toplam,true);
  if(o.muted&&R.sesB)R.sesB.click();
  R.oyn.click();
  if(R.cerceve&&R.cerceve.scrollIntoView)try{R.cerceve.scrollIntoView({block:'center',behavior:S.azHareket&&S.azHareket()?'auto':'smooth'})}catch(e){}
  if(R.tuval&&R.tuval.focus)R.tuval.focus({preventScroll:true});
}
/* hata notunun bağlantısı: oturum yoksa giriş, e-posta doğrulanmadıysa (403 email_unverified) Ayarlar sayfası */
function sesBag(e){var k=e&&e.kod;return k==='login_required'?true:k==='email_unverified'?'hesap':false}
function sesIlerle(k,n){
  var y=n?Math.round(k/n*100):0;
  ctx.R.sesSay.textContent=T('Seslendiriliyor '+k+'/'+n+'…','Voicing '+k+'/'+n+'…');
  ctx.R.sesBar.setAttribute('aria-valuenow',String(y));ctx.R.sesBar.setAttribute('aria-valuetext',T(k+' / '+n+' sahne',k+' of '+n+' scenes'));ctx.R.sesBarIc.style.setProperty('--ilerleme',y+'%');
}
function sesOzet(){
  if(SES.durum==='kapali')return T('yakında','coming soon');
  if(!ctx.st.ses.acik)return T('kapalı (sessiz)','off (silent)');
  var v=sesBul(ctx.st.ses.id),n=sesSayi(),e=sesEksik().length;
  return v.ad+' · '+(SES.iptal?T('hazırlanıyor','creating'):!n?T('metin yok','no text'):e?T('ses yok','no audio'):T('hazır','ready'));
}
function sesYaz(){
  if(!ctx.R.sesAc||!ctx.st)return;
  var du=SES.durum,acik=du==='acik';
  if(ctx.R.sesGrup)ctx.R.sesGrup.hidden=!(acik||du==='kapali');
  if(du!=='bilinmiyor'&&!sesGecerli(ctx.st.ses.id))ctx.st.ses.id=sesVarsayilan();
  var ank=SES.liste.map(function(v){return v.id+(v.yerel?'+':'')}).join(',');
  if(ctx.R.sesSec.getAttribute('data-liste')!==ank){
    /* E3: dile göre gruplu liste; arayüz dili önce */
    ctx.R.sesSec.textContent='';ctx.R.sesSec.setAttribute('data-liste',ank);
    var gr={},sira=EN?['en','tr','de','es','fr','ar']:['tr','en','de','es','fr','ar'];
    SES.liste.forEach(function(v){var dl=sesDili(v);if(!gr[dl]){gr[dl]=el('optgroup');gr[dl].label=SES_GRUP[dl]||dl;if(sira.indexOf(dl)<0)sira.push(dl)}var o=el('option',null,sesAdi(v));o.value=v.id;gr[dl].appendChild(o)});
    sira.forEach(function(dl){if(gr[dl])ctx.R.sesSec.appendChild(gr[dl])});
  }
  ctx.R.sesSec.value=ctx.st.ses.id;
  sesHakYaz();
  if(ctx.R.sesDilNot){
    var sv=sesBul(ctx.st.ses.id),vd=sesDili(sv),md=EN?'en':'tr';
    /* F11: metnin dilini bilmiyoruz (arayüz dili ≠ metin dili); yalnız sesin dilini söyle */
    var dm=acik&&ctx.st.ses.acik&&vd!==md?T('Bu ses '+(SES_DIL[vd]||vd)+' konuşur; metnin dili farklıysa telaffuz bozulabilir.','This voice speaks '+(SES_DIL[vd]||vd)+'; if your text is in another language, pronunciation may suffer.'):'';
    if(ctx.R.sesDilNot.textContent!==dm)ctx.R.sesDilNot.textContent=dm;ctx.R.sesDilNot.hidden=!dm;
  }
  ctx.R.sesAc.disabled=!acik;ctx.R.sesAc.checked=acik&&!!ctx.st.ses.acik;
  ctx.R.sesAyar.hidden=!(acik&&ctx.st.ses.acik);
  var is=!!SES.iptal,n=sesSayi(),e=sesEksik().length;
  ctx.R.sesSec.disabled=is;pasif(ctx.R.sesDinle,is||!acik);
  /* kvux11 (AK-G1): kartın hızlı "Dinle"si yalnız seslendirme açıkken (kapalıyken ses seçimi de görünmez; örnek neyin örneği olduğu belirsizdi) */
  if(ctx.R.sesHizli){ctx.R.sesHizli.hidden=!(acik&&ctx.st.ses.acik);pasif(ctx.R.sesHizli,is||!acik)}
  sesIndirYaz(is);
  if(izSon!==is){izSon=is;sesIzleyenler()}
  /* kvux11 inceleme #1: seslendirme sürerken engellenen yolun kartta bıraktığı neden, seslendirme bitince (yalnız hâlâ o metin duruyorsa) silinir */
  if(!is&&SES.bitince){var bt=SES.bitince;SES.bitince=null;bt.forEach(function(f){try{f()}catch(e){}})}
  [ctx.R.sesSec,ctx.R.sesDinle,ctx.R.sesHizli].forEach(function(b){dby(b,ctx.R.sesSay.id,is)});if(is)ctx.R.sesSay.parentNode.parentNode.setAttribute('aria-busy','true');else ctx.R.sesSay.parentNode.parentNode.removeAttribute('aria-busy');
  var ilOdak=!is&&ctx.R.sesIl.contains(d.activeElement);ctx.R.sesIl.hidden=!is;
  var ob=ctx.R.sesOlustur,sp=ob.querySelector('span'),rg=ridGecerli(),hb=sesHakBilgi(),yon=!!hb&&hb.limit==null&&hb.sinirsiz===true;  /* 23.12 yönetici: hak metni yok */
  /* hak yoksa (ve oturum yoksa) düğme yerine hak bitti paneli */
  var bitti=!rg&&(SES.hakYok||(hb&&hb.kalan<=0));
  if(sp)sp.textContent=rg?T('Sesi güncelle','Update audio'):yon?(ctx.st.ses.yeniden?T('Yeniden seslendir','Voice again'):T('Seslendir','Voice it')):ctx.st.ses.yeniden?T('Yeniden seslendir (1 hak)','Voice again (1 credit)'):T('Seslendir (1 hak)','Voice it (1 credit)');
  /* dalga1c: odak "Seslendir"deyken düğme gizleniyorsa aynı yolla "İptal"e geçer. Odak burada okunur: modül geç yüklenirken kullanıcı başka yere
     geçtiyse odağı çalınmaz */
  if(is&&!ob.hidden&&d.activeElement===ob)SES.odakIptal=true;
  ob.hidden=is||!e||bitti;pasif(ob,is||!e||bitti);
  if(ctx.R.sesKilit)ctx.R.sesKilit.hidden=ob.hidden;
  if(ctx.R.sesHakNot){ctx.R.sesHakNot.textContent=rg?T('Bu videonun seslendirme oturumu açık; değişiklikler hak harcamaz.','This video’s voiceover session is open; changes don’t use credits.'):yon?T('Seslendirme: Sınırsız · yönetici','Voiceover: Unlimited · admin'):T('1 hak kullanır','Uses 1 credit')+(hb?' · '+T('kalan '+hb.kalan,hb.kalan+' left'):'')}
  if(ctx.R.sesPanel){
    if(ctx.R.sesPanel.hidden)ctx.R.sesPanel.setAttribute('aria-live',SES.sus?'off':'polite');
    ctx.R.sesPanel.hidden=!(acik&&ctx.st.ses.acik&&bitti&&e&&!is);
    if(!ctx.R.sesPanel.hidden){
      var pl=(hb&&hb.plan)||SES.hakPlan||(S.hak&&S.hak().plan)||'';
      ctx.R.sesPro.hidden=pl==='pro'||pl==='enterprise';
      var plansiz=pl==='demo'||pl==='free';
      ctx.R.sesPro.textContent=plansiz?T('Basic ve Pro planlarda (Pro’da ayda 6)','On Basic and Pro (6 a month on Pro)'):T('Pro’ya geç (ayda 6)','Go Pro (6 a month)');
      /* F10: hiç hakkı olmayan planda "hakların bitti" + ek paket yanıltıcı; planı söyle, ek düğmesini gizle */
      if(ctx.R.sesPanelB)ctx.R.sesPanelB.textContent=plansiz?T('Seslendirme Basic ve Pro planlarda. Ses örneklerini dinlemek ücretsiz.','Voiceover comes with Basic and Pro. Listening to voice samples is free.'):T('Bu ayın seslendirme hakların bitti.','You’ve used this month’s voiceover credits.');
      if(ctx.R.sesEk)ctx.R.sesEk.hidden=plansiz;
      if(ctx.R.sesPanelIp)ctx.R.sesPanelIp.hidden=plansiz;
    }
  }
  if(SH){SH.y.hidden=ob.hidden||SH.bos;SH.e.hidden=SH.y.hidden}
  if(ctx.R.sesOnizleB)ctx.R.sesOnizleB.hidden=!(acik&&ctx.st.ses.acik&&!is&&n&&!e);
  /* "Yeniden dene" kutusu kapanınca klavye odağı kaybolmasın: görünen "İptal"e geçer */
  if(is&&SES.odakIptal){SES.odakIptal=false;var ib=ctx.R.sesIl.querySelector('button');if(ib&&ib.focus)ib.focus()}
  /* seslendirme bitince "İptal" gizlenir; odak ondaysa görünen sonraki eyleme geçer (başka yerdeki odağa dokunulmaz) */
  if(ilOdak){
    var pn=ctx.R.sesPanel&&!ctx.R.sesPanel.hidden,hd=[SH&&!SH.k.hidden&&SH.y,ctx.R.sesOnizleB,ob,pn&&ctx.R.sesPro,pn&&ctx.R.sesEk,ctx.R.sesAc].filter(function(x){return x&&!x.hidden})[0];
    if(hd)hd.focus();
  }
  if(du==='kapali'){if(ctx.R.sesNot.textContent!==T('Seslendirme yakında.','Voiceover coming soon.'))sesNot(T('Seslendirme yakında.','Voiceover coming soon.'))}
  else if(acik&&ctx.st.ses.acik&&!is&&!ctx.R.sesNot.classList.contains('not-hata')&&!ctx.R.sesNot.classList.contains('not-uyari')){
    var m=!n?T('Seslendirilecek metin yok; sahnelere metin yaz.','There’s no text to read; add text to your scenes.')
      :ctx.st.ses.geri&&e?(rg?T('Ses bu sekmede yok (kaydedilmez); oturum açık, hak harcamadan yeniden hazırlanıyor.','The audio isn’t in this tab (it isn’t saved); the session is open, so it’s being recreated without using a credit.'):T('Ses bu sekmede yok (kaydedilmez). Yeniden seslendirmek 1 hak kullanır.','The audio isn’t in this tab (it isn’t saved). Voicing it again uses 1 credit.'))
      :e&&bitti?''
      :e&&!rg?(ctx.st.ses.yeniden?T('Bu videonun seslendirme oturumu bitti; yeniden seslendirme 1 hak kullanır.','This video’s voiceover session has ended; voicing it again uses 1 credit.'):T('Seslendirmek için düğmeye bas — 1 hak kullanır.','Press to voice — uses 1 credit.'))
      :e?T(e+' sahnenin sesi güncel değil.',e===1?'1 scene’s audio is out of date.':e+' scenes’ audio is out of date.')
      :T('Sesli önizleme hazır. İndirdiğin video da sesli olur.','Voiced preview is ready. Your downloaded video has sound too.');
    if(ctx.R.sesNot.textContent!==m)sesNot(m,e?'':'ok',false,SES.sus);
  }
  if(ctx.R.oz_ses)ctx.R.oz_ses.textContent=sesOzet();
}
/* kvux11 (DG-C1): seslendirme sürerken Video'nun İndir'i pasif; neden eylem satırında kayıt nedeninin yerinde (Oran'dan sonra), aria-describedby.
   Yalnız bu kilidi kurduysa geri açar (kayıt sürerken ya da tarayıcı video kaydedemiyorsa düğme pasif kalır; kvux6 KE.mesgul sözleşmesi) */
var SES_SURUYOR=T('Seslendirme sürüyor; bitince sesli iner.','The voiceover is still being created; your download will have sound once it finishes.');
/* kvux11b (inceleme #1'in "daha iyi" seçeneği): LinkedIn köprüsünde "LinkedIn gönderisine ekle" (.kr-li-ekle) de İndir gibi pasif; iki düğme
   aynı satırda olduğundan neden tek satır ve birleşik söz (iki ayrı satır aynı şeyi iki kez söylerdi). Yalnız bu kilidi kurduysa geri açar
   (liEkle kendi işinde mesgul + pasif kurar; o iş sürerken seslendirme başlayamaz: kayıt kilidi Ses kartını kapatır).
   kvux11b inceleme: söz kendiliğinden bir şey olacağını düşündürmez (bitince kullanıcı yapar: "-abilirsin"); sayfa başındaki köprü şeridinin
   "LinkedIn gönderisine ekle"si (.kr-li-serit button) de aynı kilitle pasif ve aynı nedene bağlı (ölü düğme gibi durmaz) */
var SES_SURUYOR_LI=T('Seslendirme sürüyor; bitince sesli indirip LinkedIn’e ekleyebilirsin.','The voiceover is still being created; once it finishes, you can download the video and attach it to LinkedIn with sound.');
function sesIndirYaz(is){
  var R=ctx.R,vb=R&&R.videoB;if(!VID||!vb||typeof ctx.nedenP!=='function')return;
  var id='kr-'+MOD+'-ses-neden',x=!!is&&!ctx.st.mesgul,ok=R.oranSel&&R.oranSel.parentNode;
  var li=R.eylem&&R.eylem.querySelector?R.eylem.querySelector('.kr-li-ekle'):null;if(li&&li.hidden)li=null;
  ctx.nedenP(id,ok&&ok.parentNode===R.eylem?ok:R.eylem,li?SES_SURUYOR_LI:SES_SURUYOR,x);dby(vb,id,x);
  if(x){SES.indirKilit=vb;pasif(vb,true)}
  else if(SES.indirKilit){var eski=SES.indirKilit;SES.indirKilit=null;if(eski===vb)pasif(vb,!!ctx.st.mesgul||!(ctx.M&&ctx.M.videoFormat&&ctx.M.videoFormat()))}
  if(li)dby(li,id,x);
  if(x&&li){if(SES.liKilit&&SES.liKilit!==li)dby(SES.liKilit,id,false);SES.liKilit=li;pasif(li,true)}
  else if(SES.liKilit){var el2=SES.liKilit;SES.liKilit=null;dby(el2,id,false);pasif(el2,!!ctx.st.mesgul)}
  var ser=li&&d.querySelector?d.querySelector('.kr-li-serit'):null,sb=ser&&ser.querySelector?ser.querySelector('button'):null;
  if(x&&sb){if(SES.liSerit&&SES.liSerit!==sb){dby(SES.liSerit,id,false);pasif(SES.liSerit,false)}SES.liSerit=sb;pasif(sb,true);dby(sb,id,true)}
  else if(SES.liSerit){var el3=SES.liSerit;SES.liSerit=null;dby(el3,id,false);pasif(el3,false)}
}
/* kvux11b: seslendirme kilidi değişince (başladı / bitti) haber verilen dinleyiciler (Yayınla kartı gonderDurum). false dönen dinleyici
   (ör. kartı DOM'dan çıkmış) listeden düşer. Durum KS.sesSuruyor() ile okunur; neden sözleri KS.sesNeden(kip) */
var IZ=[],izSon=null;
function sesIzle(f){if(typeof f==='function'&&IZ.indexOf(f)<0)IZ.push(f)}
function sesIzleyenler(){IZ.slice().forEach(function(f){var r;try{r=f()}catch(e){r=true}if(r===false){var i=IZ.indexOf(f);if(i>=0)IZ.splice(i,1)}})}
function sesSuruyor(){return !!(VID&&SES.iptal)}
function sesNeden(kip){return (SES_KIP[kip]||SES_KIP.indir).neden}
/* kvux11 (DG-C1): dışa aktarma kapısı — tek yardımcı (KD videoAktar, YY planla, KU LinkedIn'e ekle). Seslendirme açık (kutu işaretli) ve sesi
   hazır olmayan sahne varsa kit onayı: "Ses kartına git" (birincil) Ses grubunu açar, odağı kartın mevcut düğmesine verir — seslendirme
   başlamaz, hak metni eklenmez; "Sessiz indir" devam(). Esc ve zemin tıkı hiçbir şey başlatmaz: kit ikisini de "Vazgeç" sayar (false; zemin
   returnValue 'iptal'), bu yüzden iş yalnız "Sessiz indir" düğmesine gerçekten basıldıysa (tık ya da Enter/Space) başlar. Kart odağı kitin
   tetiğe odak geri vermesinden sonra (bir tur sonra) verilir.
   Seslendirme sürüyorsa iş başlamaz, neden söylenir (engel(m) ya da #durum). Dönüş: true = hazır, çağıran hemen sürdürür; false = soruldu/engellendi.
   Ses bağlamı sorudan önce, kullanıcının kendi tıkında uyanır (sessiz inişte de hazır sahnelerin sesi kayda girer).
   kvux11 inceleme: kip ('indir' | 'kuyruk' | 'linkedin') sözü yola göre seçer (kuyruk ve LinkedIn dosya indirmez: "Sessiz aç" / "Sessiz ekle");
   engel(m) bir işlev döndürürse seslendirme bitince çağrılır (kartta kalan neden silinir); açılış odağı sesi kaybettirmeyen "Ses kartına git"te
   (kit iptal yuvasına autofocus verir, burada iptal sessiz iniştir); tüm sahneler sessizse başlık "Bazı" demez; en çok 3 sahne numarayla anılır.
   kvux11b: kip 'gonder' (Yayınla kartı); etiket (isteğe bağlı) ikincil düğmenin adını çağıranın düğmesine uydurur ("Sessiz planla" gibi);
   etiket nesneyse {iptal, fiil:[tr,en]}: metnin fiili de yola uyar (taslak paylaşılmaz, kuyruğa eklenir).
   kvux11b inceleme: seslendirme sürerken sözler kendiliğinden bir şey olacağını düşündürmez; bitince kullanıcının yapacağını söyler */
var SES_KIP={
  indir:{fiil:['sessiz iner','will download without sound'],iptal:T('Sessiz indir','Download anyway'),neden:SES_SURUYOR},
  kuyruk:{fiil:['kuyruğa sessiz gider','will go to the queue without sound'],iptal:T('Sessiz aç','Open anyway'),
    neden:T('Seslendirme sürüyor; bitince kuyrukta sesli açabilirsin.','The voiceover is still being created; once it finishes, you can open the video in the queue with sound.')},
  linkedin:{fiil:['LinkedIn’e sessiz eklenir','will be added to LinkedIn without sound'],iptal:T('Sessiz ekle','Add anyway'),
    neden:T('Seslendirme sürüyor; bitince LinkedIn’e sesli ekleyebilirsin.','The voiceover is still being created; once it finishes, you can attach the video to LinkedIn with sound.')},
  /* kvux11b: Yayınla kartının gönderimi (Yayınla / Planla / Kuyruğa taslak ekle / Videoyu indir ve paylaş); ikincil düğme adı çağıranın
     düğme adına göre (etiket), varsayılan "Sessiz yayınla". Neden Yayın kartının ortak satırında iki düğmeyi birden kapsar */
  gonder:{fiil:['sessiz paylaşılır','will be shared without sound'],iptal:T('Sessiz yayınla','Publish anyway'),
    neden:T('Seslendirme sürüyor; bitince sesli paylaşabilirsin.','The voiceover is still being created; once it finishes, you can share the video with sound.')}
};
function sessizMetin(eks,k,tum){
  var n=eks.length,no=eks.map(function(i){return i+1});
  if(tum)return T('Video '+k.fiil[0]+'.','The video '+k.fiil[1]+'.');
  if(n>3)return T(n+' sahne '+k.fiil[0]+'.',n+' scenes '+k.fiil[1]+'.');
  var son=no[n-1],bas=no.slice(0,-1);
  var tr=(bas.length?bas.map(function(x){return x+'.'}).join(', ')+' ve ':'')+son+'.';
  var en=(n===1?'Scene ':'Scenes ')+(bas.length?bas.join(', ')+' and ':'')+son;
  return T(tr+' sahne '+k.fiil[0]+'.',en+' '+k.fiil[1]+'.');
}
function sesAcikMi(){return !!(VID&&ctx.st&&ctx.st.ses&&ctx.st.ses.acik&&SES.durum==='acik'&&ctx.R.sesAc&&ctx.R.sesAc.checked)}
function sesHazirMi(devam,tetik,engel,kip,etiket){
  if(!sesAcikMi())return true;
  var k=SES_KIP[kip]||SES_KIP.indir;
  if(etiket&&typeof etiket==='object'){if(etiket.fiil&&etiket.fiil.length===2)k={fiil:etiket.fiil,iptal:k.iptal,neden:k.neden};etiket=etiket.iptal}
  if(SES.iptal){
    sesIndirYaz(true);
    if(typeof engel==='function'){var sil=engel(k.neden);if(typeof sil==='function')(SES.bitince=SES.bitince||[]).push(sil)}else S.durum(k.neden);
    return false;
  }
  var eks=sesEksik(),n=eks.length;if(!n)return true;
  var O=window.ckOdak,ck=window.ck;
  if(!ck||typeof ck.onayla!=='function')return true;
  if(SES.soruyor)return false;SES.soruyor=true;
  if(ctx.st.sahneler.some(function(s){return !!sesTampon(s)}))sesCtx();
  var tum=n>=sesSayi();
  var o={baslik:tum?T('Sahnelerin sesi henüz hazır değil','None of the scenes have audio yet'):T('Bazı sahnelerin sesi hazır değil','Some scenes don’t have audio yet'),
    metin:sessizMetin(eks,k,tum),tamam:T('Ses kartına git','Go to the Voice card'),iptal:typeof etiket==='string'&&etiket?etiket:k.iptal,donus:tetik?[tetik]:[]};
  var p=O&&typeof O.onayDialog==='function'?O.onayDialog(o):ck.onayla(o),dl=d.querySelectorAll?d.querySelectorAll('dialog.ck-modal'):[],dg=dl.length?dl[dl.length-1]:null,bu=ctx.st,sessiz=false;
  var sb=dg&&dg.querySelector&&dg.querySelector('button[value="iptal"]');if(sb)sb.addEventListener('click',function(){sessiz=true});
  var tb=dg&&dg.querySelector&&dg.querySelector('button[value="tamam"]');if(tb&&tb.focus)tb.focus();
  Promise.resolve(p).then(function(ok){
    SES.soruyor=false;if(ctx.st!==bu)return;
    if(ok){setTimeout(function(){if(ctx.st===bu)sesKartaGit()},0);return}
    if(sessiz&&typeof devam==='function')devam();
  },function(){SES.soruyor=false});
  return false;
}
/* Ses grubunu açar, görünür alana getirir; odak sırasıyla mevcut "Seslendir" düğmesi → hak bitti panelinin ilk bağlantısı → grup başlığı */
function sesKartaGit(){
  var R=ctx.R,g=R.sesGrup&&R.sesGrup.querySelector('details');if(!g)return;
  g.open=true;
  var h=R.sesOlustur&&!R.sesOlustur.hidden&&R.sesKilit&&!R.sesKilit.hidden?R.sesOlustur:null;
  if(!h&&R.sesPanel&&!R.sesPanel.hidden)h=R.sesPanel.querySelector('a:not([hidden])');
  if(!h)h=g.querySelector('summary');
  if(h&&h.scrollIntoView)try{h.scrollIntoView({block:'center',behavior:S.azHareket&&S.azHareket()?'auto':'smooth'})}catch(e){}
  if(h&&h.focus)h.focus({preventScroll:true});
}
/* son hata sesNot'a taşınır: aynı metin gösterilirken kod ve "Yeniden dene" kararı kaybolmasın */
function sesHata(e,i){var m=sesHataMetni(e,i);sonHata={m:m,kod:e&&e.kod?String(e.kod):'ses_hata',neden:e&&e.neden};return m}
function sesHataMetni(e,i){
  var k=e&&e.kod;
  if(k==='tts_kapali')return T('Seslendirme yakında.','Voiceover coming soon.');
  if(k==='not_ready')return T('Seslendirme şu an kullanılamıyor. Biraz sonra yeniden dene.','Voiceover isn’t available right now. Try again a little later.');
  if(k==='login_required')return T('Seslendirme için giriş yap.','Sign in to use voiceover.');
  if(k==='email_unverified')return ctx.DOGRULA;
  if(k==='tts_limit')return e.scope==='user'?T('Bugünkü sahne sesi sınırına ulaştın; yarın yenilenir.','You’ve hit today’s scene-audio limit; it renews tomorrow.'):e.scope==='month'?T('Bu ayın toplam seslendirme kotası doldu.','This month’s total voiceover quota is used up.'):e.scope==='ornek'?T('Bugünkü ücretsiz ses örneği sınırına ulaştın; yarın yenilenir.','You’ve hit today’s free voice-sample limit; it renews tomorrow.'):e.scope==='user_month'?T('Bu ayki seslendirme karakter sınırına ulaştın.','You’ve reached this month’s voiceover character limit.'):e.scope==='ornek_month'?T('Bu ayki ücretsiz ses örneği sınırına ulaştın; gelecek ay yenilenir.','You’ve reached this month’s free voice sample limit; it resets next month.'):e.scope==='ornek_global'?T('Ses örnekleri şu an çok yoğun. Biraz sonra yeniden dene.','Voice samples are very busy right now. Try again a little later.'):T('Seslendirme şu an çok yoğun. Biraz sonra yeniden dene.','Voiceover is very busy right now. Try again a little later.');
  if(k==='ses_hak_yok')return e.plan==='demo'||e.plan==='free'?T('Seslendirme Basic ve Pro planlarda.','Voiceover comes with Basic and Pro.'):T('Bu ayın seslendirme hakların bitti.','You’ve used this month’s voiceover credits.');
  if(k==='ses_oturum_bitti'||k==='rid_gecersiz')return T('Bu videonun seslendirme oturumu bitti; yeniden seslendirme 1 hak kullanır.','This video’s voiceover session has ended; voicing it again uses 1 credit.');
  if(k==='tts_hata'){var nd=e.neden;
    if(nd==='ses_yok')return T('Bu ses artık sunulmuyor, başka ses seç.','This voice is no longer offered; pick another one.');
    if(nd==='kredi')return T('Seslendirme servisi bu ay doldu; yöneticiye bildirildi.','The voiceover service is used up for this month; the admin has been notified.');
    if(nd==='anahtar')return T('Seslendirme yapılandırması hatalı (yönetici).','Voiceover is misconfigured (admin).');
    if(nd==='yogun')return T('Servis yoğun, birkaç saniye sonra yeniden dene.','The service is busy; try again in a few seconds.');
    return T('Ses alınamadı, yeniden dene.','Couldn’t get the audio; try again.');
  }
  if(k==='coz')return T('Ses çözülemedi (tarayıcı).','The audio couldn’t be decoded (browser).');
  if(k==='metin_uzun'||k==='too_large')return T((i!=null?tekil(i)+' metni':'Metin')+' seslendirme için çok uzun; kısalt.',(i!=null?tekil(i)+' text':'The text')+' is too long for voiceover; shorten it.');
  if(k==='metin_bos')return T((i!=null?tekil(i)+' için ':'')+'okunacak metin yok.','There’s no text to read'+(i!=null?' for '+tekil(i).toLocaleLowerCase('en-US'):'')+'.');
  if(k==='ses_gecersiz')return T('Bu ses kullanılamıyor; başka bir ses seç.','This voice isn’t available; pick another one.');
  if(k==='ag'||k==='zaman')return T('Seslendirme sunucusuna ulaşılamadı. Bağlantını kontrol edip yeniden dene.','Couldn’t reach the voiceover service. Check your connection and try again.');
  return T('Ses oluşturulamadı. Yeniden dene.','Couldn’t create the audio. Try again.');
}
/* ölçülen kelime/sn dile göre cihazda yürüyen ortalama (son ~20 ölçüm; değerler 1,6..3,4). Sunucuya hız ipucu gitmediği
   için yalnız saklanır. Kelime sayımı gen-prompt kelimeSay ile aynı. */
var KH_ANAHTAR='smc-kelime-hizi';
function sesHizKaydet(dil,metin,sure){
  var n=String(metin||'').split(/\s+/).filter(function(x){return /[\p{L}\p{N}]/u.test(x)}).length;
  if(n<3||!(sure>=1))return;
  try{
    var o=JSON.parse(S.depo(KH_ANAHTAR)||'{}');if(!o||typeof o!=='object'||Array.isArray(o))o={};
    var dl=String(dil||'tr').slice(0,2),x=Math.min(3.4,Math.max(1.6,n/sure)),q=o[dl]&&typeof o[dl]==='object'?o[dl]:null;
    var m=q&&q.v>=1.6&&q.v<=3.4?q.v:x,say=q&&q.n>0?Math.min(20,Math.floor(q.n)):0;
    o[dl]={v:Math.round((say?m+(x-m)/(say+1):x)*1000)/1000,n:say+1};
    S.depo(KH_ANAHTAR,JSON.stringify(o));
  }catch(e){}
}
function sesDur(){
  if(SES.iptal){try{SES.iptal.abort()}catch(e){}SES.iptal=null}
  if(SES.dinleKaynak){try{SES.dinleKaynak.stop()}catch(e){}SES.dinleKaynak=null}
  if(SES.dinle){try{SES.dinle.abort()}catch(e){}SES.dinle=null}
}
/* 29.11 seslendirmenin toplamı seçilen video süresini 1 sn'den çok aşıyorsa uyarı metni (yoksa ''). Sahne süreleri sese
   uzadığı için video da uzar; metin kullanıcının olduğundan burada kesilmez, kısaltma önerilir. */
function sesTasma(){
  if(!VID||!ctx.st||!(ctx.st.hedef>0))return '';
  var id=ctx.st.ses.id,top=0;
  for(var i=0;i<ctx.st.sahneler.length;i++){var b=SES.tampon[id+'|'+sesMetni(ctx.st.sahneler[i])];if(b&&b.duration>0)top+=b.duration}
  if(top<=ctx.st.hedef+1)return '';
  return T('Seslendirme videodan uzun ('+dk(top)+' / '+dk(ctx.st.hedef)+'). Metni kısaltıp sesi yeniden oluşturabilirsin.','The voiceover is longer than the video ('+dk(top)+' / '+dk(ctx.st.hedef)+'). Shorten the text and create the audio again.');
}
function sesDur2(){
  if(SES.dinleKaynak){var s=SES.dinleKaynak;SES.dinleKaynak=null;try{s.stop()}catch(e){}}
  if(SES.dinle){var a=SES.dinle;SES.dinle=null;try{a.abort()}catch(e){}}
  dinleYaz(false);
}
/* "Dinle": çalıyorsa durdur; değilse ses bağlamı jest içinde açılır, örnek tembel modülde çalınır. */
function sesDinle(){if(!ctx.st||SES.durum!=='acik')return;if(SES.dinleKaynak||SES.dinle){sesDur2();return}sesCtx();ctx.sesUI('sesDinle')}
function dinleYaz(x){
  var q=ctx.R.sesHizli;if(q){q.textContent='';q.appendChild(ikon(x?'dur':'oynat',x?'':'ikon-dolu'));q.appendChild(el('span',null,x?T('Durdur','Stop'):T('Dinle','Listen')));q.setAttribute('aria-pressed',x?'true':'false')}
  var b=ctx.R.sesDinle;if(!b)return;b.textContent='';b.appendChild(ikon(x?'dur':'oynat',x?'':'ikon-dolu'));b.appendChild(el('span',null,x?T('Durdur','Stop'):T('Dinle (ücretsiz)','Listen (free)')));
  var e=x?T('Örneği durdur','Stop the sample'):T('Seçili sesten kısa örnek dinle','Play a short sample of the selected voice');b.setAttribute('aria-label',e);ipucuVer(b,e);b.setAttribute('aria-pressed',x?'true':'false');
}
/* video: kompakt ses kartı — özet "Ses: <ses> · durum" + hızlı Dinle; ayrıntılar açılınca */
function sesKartKur(){
  var k=el('div','kr-ses-kart');k.hidden=true;
  k.appendChild(grup('ses',T('Ses','Voice'),sesKur(),false));
  var q=dugme('btn-hafif btn-kucuk kr-ses-hizli','oynat',T('Dinle','Listen'));ipucuVer(q,T('Seçili sesten kısa örnek dinle (ücretsiz)','Play a short sample of the selected voice (free)'),true);
  q.setAttribute('aria-pressed','false');q.hidden=true;ctx.R.sesHizli=q;
  q.addEventListener('click',function(){if(!pasifMi(q))sesDinle()});k.appendChild(q);
  return k;
}
return {get RID_OM(){return RID_OM},set RID_OM(v){RID_OM=v},get RID_RE(){return RID_RE},set RID_RE(v){RID_RE=v},get SES(){return SES},set SES(v){SES=v},get SES_ALIAS(){return SES_ALIAS},set SES_ALIAS(v){SES_ALIAS=v},
get TTS_ID(){return TTS_ID},set TTS_ID(v){TTS_ID=v},ridGecerli:ridGecerli,sesBag:sesBag,sesBuda:sesBuda,sesBul:sesBul,sesCtx:sesCtx,sesDili:sesDili,sesDur:sesDur,sesDur2:sesDur2,sesEksik:sesEksik,sesHakBilgi:sesHakBilgi,
sesHakYaz:sesHakYaz,sesHata:sesHata,sesHizKaydet:sesHizKaydet,sesIlerle:sesIlerle,sesKalanYaz:sesKalanYaz,sesKartKur:sesKartKur,sesMetni:sesMetni,sesNot:sesNot,sesOto:sesOto,sesTampon:sesTampon,
sesTasma:sesTasma,sesVarsayilan:sesVarsayilan,sesYaz:sesYaz,seslerAl:seslerAl,dinleYaz:dinleYaz,API_T:API_T,sesHazirMi:sesHazirMi,sesKartaGit:sesKartaGit,sesIndirYaz:sesIndirYaz,SES_SURUYOR:SES_SURUYOR,sesIzle:sesIzle,sesSuruyor:sesSuruyor,sesNeden:sesNeden};
};
})();
