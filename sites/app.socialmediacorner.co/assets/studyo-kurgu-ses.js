/* Stüdyo · Kurgu — F2 AI seslendirme bölümü (Faz 9'da studyo-kurgu.js'ten ayrıldı; sesOlustur kurgu'da kalır).
   studyo-kurgu.js'ten önce defer yüklenir; kurgu S.kurguSes(ctx) ile çağırır, ctx kapanış durumunu getter/setter ile verir. */
(function(){'use strict';
var S=window.Studyo;if(!S)return;
S.kurguSes=function(ctx){
var EN=ctx.EN,MOD=ctx.MOD,S=ctx.S,T=ctx.T,VID=ctx.VID,bul=ctx.bul,d=ctx.d,dby=ctx.dby,dk=ctx.dk,dugme=ctx.dugme,el=ctx.el,girisYol=ctx.girisYol,grup=ctx.grup,guncelle=ctx.guncelle,hesapYolu=ctx.hesapYolu,ikon=ctx.ikon,
ipucuVer=ctx.ipucuVer,oynatYaz=ctx.oynatYaz,pasif=ctx.pasif,pasifMi=ctx.pasifMi,sesOlustur=ctx.sesOlustur,tekil=ctx.tekil;
var API_T=(function(){var m=d.querySelector('meta[name="api-base"]');return m?String(m.getAttribute('content')||'').replace(/\/+$/,''):''})();
var TTS_MAX=1500,TTS_ID=/^[a-z]{2}-[A-Z]{2}-[A-Za-z]{2,30}$/,RID_RE=/^[A-Za-z0-9_-]{8,160}\.[A-Za-z0-9_-]{22}$/,RID_OM=24*3600*1000-5*60*1000;
/* E3: liste sunucudan gelir (dile göre yuvalar); uç yoksa arayüz dilinin iki varsayılan yuvası. Eski kimlikler yeni yuvaya döner. */
var SES={durum:'bilinmiyor',uretildi:false,P:null,iptal:null,dinle:null,dinleKaynak:null,tampon:{},oto:0,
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
    var l=(Array.isArray(j.sesler)?j.sesler:[]).filter(function(v){return v&&typeof v.id==='string'&&TTS_ID.test(v.id)}).slice(0,12)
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
  ay.appendChild(el('p','ipucu',T('Her sahnenin metni seçtiğin sesle okunur; sahne gerekirse sese göre uzar (en çok 15 sn). Bir video 1 hak kullanır; 24 saat içinde ses ve metin değişiklikleri ek hak harcamaz. Ses MP4’e eklenir, yalnız bu sekmede tutulur.','Each scene’s text is read in the voice you pick; a scene grows to fit its audio if needed (up to 15 s). One video uses 1 credit; voice and text changes within 24 hours don’t use another. The audio goes into the MP4 and stays only in this tab.')));
  ic.appendChild(ay);
  var nt=el('p','not kr-ses-not');nt.id=id+'-not';nt.setAttribute('aria-live','polite');ctx.R.sesNot=nt;ic.appendChild(nt);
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
  ob.addEventListener('click',function(){if(!pasifMi(ob)){sesCtx();sesOlustur()}});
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
function sesNot(m,tur,giris){
  if(!ctx.R.sesNot)return;ctx.R.sesNot.textContent='';ctx.R.sesNot.className='not kr-ses-not'+(m&&tur?' not-'+tur:'');
  if(!m)return;ctx.R.sesNot.appendChild(el('span',null,m));
  if(giris){ctx.R.sesNot.appendChild(d.createTextNode(' '));var hs=giris==='hesap',a=el('a',null,hs?T('Hesap sayfası','Account page'):T('Giriş yap','Sign in'));a.href=hs?hesapYolu():girisYol();ctx.R.sesNot.appendChild(a)}
}
/* hata notunun bağlantısı: oturum yoksa giriş, e-posta doğrulanmadıysa (403 email_unverified) Hesap sayfası */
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
  if(ctx.R.sesHizli){ctx.R.sesHizli.hidden=!acik;pasif(ctx.R.sesHizli,is||!acik)}
  [ctx.R.sesSec,ctx.R.sesDinle,ctx.R.sesHizli].forEach(function(b){dby(b,ctx.R.sesSay.id,is)});if(is)ctx.R.sesSay.parentNode.parentNode.setAttribute('aria-busy','true');else ctx.R.sesSay.parentNode.parentNode.removeAttribute('aria-busy');
  ctx.R.sesIl.hidden=!is;
  var ob=ctx.R.sesOlustur,sp=ob.querySelector('span'),rg=ridGecerli(),hb=sesHakBilgi();
  /* hak yoksa (ve oturum yoksa) düğme yerine hak bitti paneli */
  var bitti=!rg&&(SES.hakYok||(hb&&hb.kalan<=0));
  if(sp)sp.textContent=rg?T('Sesi güncelle','Update audio'):ctx.st.ses.yeniden?T('Yeniden seslendir (1 hak)','Voice again (1 credit)'):T('Seslendir (1 hak)','Voice it (1 credit)');
  ob.hidden=is||!e||bitti;pasif(ob,is||!e||bitti);
  if(ctx.R.sesKilit)ctx.R.sesKilit.hidden=ob.hidden;
  if(ctx.R.sesHakNot){ctx.R.sesHakNot.textContent=rg?T('Bu videonun seslendirme oturumu açık; değişiklikler hak harcamaz.','This video’s voiceover session is open; changes don’t use credits.'):T('1 hak kullanır','Uses 1 credit')+(hb?' · '+T('kalan '+hb.kalan,hb.kalan+' left'):'')}
  if(ctx.R.sesPanel){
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
  if(du==='kapali'){if(ctx.R.sesNot.textContent!==T('Seslendirme yakında.','Voiceover coming soon.'))sesNot(T('Seslendirme yakında.','Voiceover coming soon.'))}
  else if(acik&&ctx.st.ses.acik&&!is&&!ctx.R.sesNot.classList.contains('not-hata')&&!ctx.R.sesNot.classList.contains('not-uyari')){
    var m=!n?T('Seslendirilecek metin yok; sahnelere metin yaz.','There’s no text to read; add text to your scenes.')
      :ctx.st.ses.geri&&e?(rg?T('Ses bu sekmede yok (kaydedilmez); oturum açık, hak harcamadan yeniden hazırlanıyor.','The audio isn’t in this tab (it isn’t saved); the session is open, so it’s being recreated without using a credit.'):T('Ses bu sekmede yok (kaydedilmez). Yeniden seslendirmek 1 hak kullanır.','The audio isn’t in this tab (it isn’t saved). Voicing it again uses 1 credit.'))
      :e&&bitti?''
      :e&&!rg?(ctx.st.ses.yeniden?T('Bu videonun seslendirme oturumu bitti; yeniden seslendirme 1 hak kullanır.','This video’s voiceover session has ended; voicing it again uses 1 credit.'):T('Seslendirmek için düğmeye bas — 1 hak kullanır.','Press to voice — uses 1 credit.'))
      :e?T(e+' sahnenin sesi güncel değil.',e===1?'1 scene’s audio is out of date.':e+' scenes’ audio is out of date.')
      :T('Sesli önizleme hazır — ▶ ile dinle. MP4 de sesli iner.','Voiced preview ready — press ▶ to listen. The MP4 includes it too.');
    if(ctx.R.sesNot.textContent!==m)sesNot(m,e?'':'ok');
  }
  if(ctx.R.oz_ses)ctx.R.oz_ses.textContent=sesOzet();
}
function sesHata(e,i){
  var k=e&&e.kod;
  if(k==='tts_kapali')return T('Seslendirme yakında.','Voiceover coming soon.');
  if(k==='not_ready')return T('Seslendirme şu an kullanılamıyor. Biraz sonra tekrar dene.','Voiceover isn’t available right now. Try again a little later.');
  if(k==='login_required')return T('Seslendirme için giriş yap.','Sign in to use voiceover.');
  if(k==='email_unverified')return ctx.DOGRULA;
  if(k==='tts_limit')return e.scope==='user'?T('Bugünkü sahne sesi sınırına ulaştın; yarın yenilenir.','You’ve hit today’s scene-audio limit; it renews tomorrow.'):e.scope==='month'?T('Bu ayın toplam seslendirme kotası doldu.','This month’s total voiceover quota is used up.'):e.scope==='ornek'?T('Bugünkü ücretsiz ses örneği sınırına ulaştın; yarın yenilenir.','You’ve hit today’s free voice-sample limit; it renews tomorrow.'):e.scope==='user_month'?T('Bu ayki seslendirme karakter sınırına ulaştın.','You’ve reached this month’s voiceover character limit.'):e.scope==='ornek_month'?T('Bu ayki ücretsiz ses örneği sınırına ulaştın; gelecek ay yenilenir.','You’ve reached this month’s free voice sample limit; it resets next month.'):e.scope==='ornek_global'?T('Ses örnekleri şu an çok yoğun. Biraz sonra tekrar dene.','Voice samples are very busy right now. Try again a little later.'):T('Seslendirme şu an çok yoğun. Biraz sonra tekrar dene.','Voiceover is very busy right now. Try again a little later.');
  if(k==='ses_hak_yok')return e.plan==='demo'||e.plan==='free'?T('Seslendirme Basic ve Pro planlarda.','Voiceover comes with Basic and Pro.'):T('Bu ayın seslendirme hakların bitti.','You’ve used this month’s voiceover credits.');
  if(k==='ses_oturum_bitti'||k==='rid_gecersiz')return T('Bu videonun seslendirme oturumu bitti; yeniden seslendirme 1 hak kullanır.','This video’s voiceover session has ended; voicing it again uses 1 credit.');
  if(k==='tts_hata'){var nd=e.neden;
    if(nd==='ses_yok')return T('Bu ses artık sunulmuyor, başka ses seç.','This voice is no longer offered; pick another one.');
    if(nd==='kredi')return T('Seslendirme servisi bu ay doldu; yöneticiye bildirildi.','The voiceover service is used up for this month; the admin has been notified.');
    if(nd==='anahtar')return T('Seslendirme yapılandırması hatalı (yönetici).','Voiceover is misconfigured (admin).');
    if(nd==='yogun')return T('Servis yoğun, birkaç saniye sonra tekrar dene.','The service is busy; try again in a few seconds.');
    return T('Ses alınamadı, tekrar dene.','Couldn’t get the audio; try again.');
  }
  if(k==='coz')return T('Ses çözülemedi (tarayıcı).','The audio couldn’t be decoded (browser).');
  if(k==='metin_uzun'||k==='too_large')return T((i!=null?tekil(i)+' metni':'Metin')+' seslendirme için çok uzun; kısalt.',(i!=null?tekil(i)+' text':'The text')+' is too long for voiceover; shorten it.');
  if(k==='metin_bos')return T((i!=null?tekil(i)+' için ':'')+'okunacak metin yok.','There’s no text to read'+(i!=null?' for '+tekil(i).toLocaleLowerCase('en-US'):'')+'.');
  if(k==='ses_gecersiz')return T('Bu ses kullanılamıyor; başka bir ses seç.','This voice isn’t available; pick another one.');
  if(k==='ag'||k==='zaman')return T('Seslendirme sunucusuna ulaşılamadı. Bağlantını kontrol edip tekrar dene.','Couldn’t reach the voiceover service. Check your connection and try again.');
  return T('Ses oluşturulamadı. Tekrar dene.','Couldn’t create the audio. Try again.');
}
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
/* "Dinle": seçili sesten kısa örnek (bellekte saklanır; ikinci basış durdurur) */
function sesDinle(){
  if(!ctx.st||SES.durum!=='acik')return;
  if(SES.dinleKaynak||SES.dinle){sesDur2();return}
  var c=sesCtx();if(!c){sesNot(sesHata({kod:'coz'}),'hata');return}
  var id=ctx.st.ses.id,v=sesBul(id),k='ornek|'+id;
  var cal=function(b){
    if(ctx.st&&ctx.st.oynat&&ctx.st.oynat.playing){ctx.st.oynat.pause();oynatYaz()}
    var src=c.createBufferSource();src.buffer=b;src.connect(c.destination);
    src.onended=function(){if(SES.dinleKaynak===src){SES.dinleKaynak=null;dinleYaz(false)}};
    SES.dinleKaynak=src;dinleYaz(true);try{src.start()}catch(e){SES.dinleKaynak=null;dinleYaz(false)}
  };
  if(SES.tampon[k]){cal(SES.tampon[k]);return}
  var tk=S.oturumJeton&&S.oturumJeton();
  if(!tk){sesNot(sesHata({kod:'login_required'}),'uyari',true);return}
  var ac=new AbortController();SES.dinle=ac;dinleYaz(true);
  /* B·4: örnek ücretsiz — metin gönderilmez, sunucu sabit örnek cümleyi okur */
  ttsIste({ornek:true,ses:id},tk,ac.signal).then(function(o){
    var b=o.b;
    if(SES.dinle!==ac)return;SES.dinle=null;SES.tampon[k]=b;if(ctx.st&&ctx.st.ses.id===id)cal(b);else dinleYaz(false);
  },function(e){
    if(SES.dinle!==ac)return;SES.dinle=null;dinleYaz(false);if(e&&e.kod==='iptal')return;
    if(e&&e.kod==='tts_kapali'){SES.durum='kapali';ctx.st.ses.acik=false;guncelle()}
    sesNot(sesHata(e),sesBag(e)?'uyari':'hata',sesBag(e));
  });
}
function sesDur2(){
  if(SES.dinleKaynak){var s=SES.dinleKaynak;SES.dinleKaynak=null;try{s.stop()}catch(e){}}
  if(SES.dinle){var a=SES.dinle;SES.dinle=null;try{a.abort()}catch(e){}}
  dinleYaz(false);
}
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
sesHakYaz:sesHakYaz,sesHata:sesHata,sesHizKaydet:sesHizKaydet,sesIlerle:sesIlerle,sesKalanYaz:sesKalanYaz,sesKartKur:sesKartKur,sesMetni:sesMetni,sesNot:sesNot,sesOto:sesOto,sesSikistir:sesSikistir,sesTampon:sesTampon,
sesTasma:sesTasma,sesVarsayilan:sesVarsayilan,sesYaz:sesYaz,seslerAl:seslerAl,ttsIste:ttsIste};
};
})();
