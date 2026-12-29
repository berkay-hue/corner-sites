/* Social Media Corner · hesap: ayarlar — veri indirme, hesabı silme, e-posta doğrulama durumu ve adres değişikliği (Faz 11, tembel modül),
   iyzico abonelik özeti + iki adımlı iptal ve ?odeme=tamam|hata dönüş bildirimi
   smc-hesap.js yalnız ayarlar sayfasında import eder (window.ckModulAl ya da yerel import). Yüklenince DOM'a dokunmaz;
   kur(C) bölümü bağlar. C: smc-hesap.js yardımcıları; değişken durum C.kullanici() / C.taslak() ile okunur, C.tekrar(f) "Yeniden dene"yi kurar.
   Modül kipinde (sıkı) çalışır. TR metinler kaynakta; EN karşılıkları C.en ile smc-hesap sözlüğüne eklenir. */
(function(){
'use strict';
var M=window.ckModul=window.ckModul||{};if(M['hesap-ayar'])return;
M['hesap-ayar']={kur:function(C){
var d=document,$$=C.$$,$=C.$,el=C.el,t=C.t,dil=C.dil,ORNEK=C.ORNEK,perf=C.perf,hataYaz=C.hataYaz,epostaBak=C.epostaBak,ilkHata=C.ilkHata,bildir=C.bildir,bosMu=C.bosMu,mesgul=C.mesgul,zaman=C.zaman,notBirak=C.notBirak,gitYol=C.gitYol,yol=C.yol,istek=C.istek,tokenSil=C.tokenSil,genelHata=C.genelHata,dlgAc=C.dlgAc,koru=C.koru,yerelTemizle=C.yerelTemizle,depo=C.depo;
function KU(){return C.kullanici()}
if(dil==='en')C.en({"Dosya indirilemedi. Başka bir tarayıcıda yeniden dene.":"The file couldn’t be downloaded. Try again in another browser.",
"Verilerin JSON dosyası olarak indirildi.":"Your data was downloaded as a JSON file.",
"ÖRNEK: Verilerin JSON dosyası olarak indirildi.":"SAMPLE: Your data was downloaded as a JSON file.",
"Şifre hatalı.":"Incorrect password.",
"Şu an e-posta gönderemiyoruz. Biraz sonra yeniden dene.":"We can’t send email right now. Try again in a little while.",
"Doğrulandı":"Verified",
"E-posta adresin henüz doğrulanmadı. İçerik üretmek için e-postandaki bağlantıya tıkla; bağlantı 24 saat geçerli.":"Your email address isn’t verified yet. Click the link in your email to create content; the link is valid for 24 hours.",
"Yeni adresin {e} doğrulama bekliyor. Bağlantıya tıklayınca adresin değişir; o zamana kadar bu adresle giriş yaparsın.":"Your new address {e} is waiting for verification. It changes when you click the link; until then you log in with your current address.",
"Doğrulama e-postasını yeniden gönder":"Resend verification email",
"ÖRNEK: Doğrulama e-postası gönderildi.":"SAMPLE: Verification email sent.",
"E-posta adresin zaten doğrulanmış.":"Your email address is already verified.",
"Doğrulama bağlantısını e-postana gönderdik. Bağlantı 24 saat geçerli.":"We’ve sent a verification link to your email. The link is valid for 24 hours.",
"Doğrulama bağlantısını {e} adresine gönderdik. Bağlantı 24 saat geçerli.":"We’ve sent a verification link to {e}. The link is valid for 24 hours.",
"Saatte en çok 3 doğrulama e-postası gönderebiliriz. Bir saat içinde yeniden dene.":"We can send up to 3 verification emails an hour. Try again within the hour.",
"Yeni adres şu anki adresinle aynı.":"The new address is the same as your current one.",
"Bu e-posta başka bir hesapta kayıtlı.":"This email is registered to another account.",
"Aylık":"Monthly","Yıllık":"Yearly","Etkin":"Active","Ödeme alınamadı":"Payment failed","Sona erdi":"Ended","İptal edildi":"Cancelled",
"İptal edildi, {t} tarihine kadar açık":"Cancelled, open until {t}",
"Sonraki yenileme":"Next renewal","Bitiş tarihi":"End date",
"Emin misin? Planın {t} tarihine kadar sürer.":"Are you sure? Your plan stays open until {t}.",
"Emin misin? Planın dönem sonuna kadar sürer.":"Are you sure? Your plan stays open until the end of the billing period.",
"İptal ediliyor…":"Cancelling…",
"Aboneliğin iptal edildi. Planın {t} tarihine kadar açık; sonra yenilenmez.":"Your subscription is cancelled. Your plan stays open until {t} and won’t renew.",
"Aboneliğin iptal edildi. Planın dönem sonuna kadar açık; sonra yenilenmez.":"Your subscription is cancelled. Your plan stays open until the end of the billing period and won’t renew.",
"İptal edilecek etkin bir abonelik bulunamadı. Sayfayı yenileyip yeniden bak. (Kod: {k})":"No active subscription to cancel was found. Reload the page and check again. (Code: {k})",
"Abonelik şu an iptal edilemedi. Biraz sonra yeniden dene. (Kod: {k})":"The subscription couldn’t be cancelled right now. Try again in a little while. (Code: {k})",
"İptal ödeme sağlayıcısında yapıldı ama hesabına henüz yansımadı. Yenileme durdu; birkaç dakika sonra sayfayı yenile, sorun sürerse bize yaz. (Kod: {k})":"The cancellation went through at the payment provider but isn’t on your account yet. Renewal has stopped; reload the page in a few minutes and write to us if it persists. (Code: {k})",
"Ödeme sistemi şu an kapalı. Biraz sonra yeniden dene. (Kod: {k})":"Payments are unavailable right now. Try again in a little while. (Code: {k})",
"Emin misin? Bu dönemin Viral hakları {t} tarihine kadar kullanılabilir; ek paket sonra yenilenmez.":"Are you sure? This period’s Viral credits stay usable until {t}; the add-on won’t renew after that.",
"Emin misin? Bu dönemin Viral hakları dönem sonuna kadar kullanılabilir; ek paket sonra yenilenmez.":"Are you sure? This period’s Viral credits stay usable until the end of the period; the add-on won’t renew after that.",
"Viral ek paketin iptal edildi. Bu dönemin hakları {t} tarihine kadar geçerli; sonra yenilenmez.":"Your Viral add-on is cancelled. This period’s credits stay valid until {t}; it won’t renew after that.",
"Viral ek paketin iptal edildi. Bu dönemin hakları dönem sonuna kadar geçerli; sonra yenilenmez.":"Your Viral add-on is cancelled. This period’s credits stay valid until the end of the period; it won’t renew after that.",
"İptal edilecek etkin bir Viral ek paketi bulunamadı. Sayfayı yenileyip yeniden bak. (Kod: {k})":"No active Viral add-on to cancel was found. Reload the page and check again. (Code: {k})",
"ÖRNEK: Viral ek paketin iptal edildi.":"SAMPLE: Your Viral add-on is cancelled.",
"ÖRNEK: Aboneliğin iptal edildi.":"SAMPLE: Your subscription is cancelled.",
"Ödemen alındı, planın açıldı.":"Payment received, your plan is now active.",
"Ödeme tamamlanamadı. Yeniden deneyebilir ya da bize yazabilirsin.":"The payment couldn’t be completed. You can try again or write to us.",
"Yeni içerik oluştur":"Create new content","Genel bakış":"Overview",
"Aboneliğin iptal edilemediği için hesabın silinmedi. Biraz sonra yeniden dene.":"Your account wasn’t deleted because the subscription couldn’t be cancelled. Try again in a little while.",
"Henüz seçilmedi; ilk AI paylaşımında sorulur.":"Not chosen yet; you’ll be asked on your first AI post.",
"AI ile ürettiğin paylaşımlara etiket eklenir.":"The label is added to posts you make with AI.",
"AI ile ürettiğin paylaşımlara etiket eklenmez.":"The label isn’t added to posts you make with AI.",
"Kaydediliyor…":"Saving…",
"Tercihin kaydedilemedi. Biraz sonra yeniden dene.":"Your choice couldn’t be saved. Try again in a little while."});

/* ---- ayarlar: hesabı sil ---- */
function ayarKur(){
  var f=$('#f-hesap');if(!f)return;perf($('#hesap-sil-ac'));perf($('[type=submit]',f));
  $('#hesap-sil-ac').addEventListener('click',function(){dlgAc($('#dlg-hesap'),this)});
  f.addEventListener('submit',function(e){
    e.preventDefault();var b=$('[type=submit]',f),s=$('#hs-sifre');if(bosMu(b))return;
    hataYaz(s,s.value?'':'Şifreni yaz.');if(!s.value){s.focus();return}
    var bitir=mesgul(b,'Siliniyor…');
    if(ORNEK){zaman(function(){bitir();yerelTemizle();notBirak('ÖRNEK: Hesabın silindi. Bağların ve kayıtlı yetkiler de silindi.','ok');gitYol(yol('giris'))},700);return}
    istek('/app/account/delete','POST',{password:s.value}).then(function(j){
      bitir();
      if(j._s===200){tokenSil();yerelTemizle();C.hesapIsaret(false);notBirak('Hesabın silindi. Bağların ve kayıtlı yetkiler de silindi.','ok');location.assign(yol('giris'));return}
      if(j._s===401&&j.error==='invalid'){hataYaz(s,'Şifre hatalı.');s.focus();return}
      $('#dlg-hesap').close();
      if(j._s===409&&j.error==='abonelik_iptal_edilemedi'){bildir('Aboneliğin iptal edilemediği için hesabın silinmedi. Biraz sonra yeniden dene.','hata');return}
      genelHata(j);
    });
  });
}

/* ---- ayarlar: e-posta doğrulama durumu ve adres değişikliği (yalnız smc /auth/me email_verified + pending_email) ----
   email_verified yoksa (eski sunucu, doğrulama alanı yok) rozet ve kutu çıkmaz. Yeni adres doğrulanana dek users.email değişmez. */
/* inceleme: odak kutudaki düğmedeyken adres doğrulanırsa kutu kalkar; odak başlığa değil Profil'in kalan eylemi "E-postayı değiştir"e döner */
function kutuGerek(u){return u.email_verified===false||!!(typeof u.pending_email==='string'&&u.pending_email)}
function dogrulaDurum(){var k=$('#a-dogrula'),a=d.activeElement;if(!k){dogrulaCiz();return}
  if(a&&a!==k&&k.contains(a)&&!kutuGerek(KU()||{})){dogrulaCiz();var y=$('#eposta-degis-ac');if(y)y.focus();return}
  koru(k,dogrulaCiz,['#eposta-degis-ac','#h-ayarlar'])}
/* ek3 (CLS): kutu her çizilişte kabuk ipucuna bildirilir (ust-hesap.js smcAyarYer): görünürse yüksekliği yazılır, sonraki açılışta theme.js
   yerini ilk karede ayırır (smc-hesap.css html[data-on-a-dogrula]); gizliyse kayıt ve ayrılan yer kalkar. ust-hesap.js yoksa hiçbir şey olmaz */
function yerBildir(k){try{if(typeof window.smcAyarYer==='function')window.smcAyarYer(k)}catch(x){}}
function dogrulaCiz(){
  var u=KU()||{},k=$('#a-dogrula'),e=$('#a-eposta');
  /* rozetten önceki boşluk düğümü de silinir: yeniden çizimde boşluk birikmez */
  $$('.smc-dogru').forEach(function(x){var p=x.previousSibling;if(p&&p.nodeType===3&&p.nodeValue===' ')p.remove();x.remove()});
  if(e&&typeof u.email_verified==='boolean'){e.appendChild(d.createTextNode(' '));e.appendChild(el('span','smc-dogru rozet'+(u.email_verified?' rozet-ok':' rozet-uyari'),t(u.email_verified?'Doğrulandı':'Doğrulanmadı')))}
  if(!k)return;
  k.textContent='';
  var bekleyen=typeof u.pending_email==='string'&&u.pending_email;
  if(!kutuGerek(u)){k.hidden=true;yerBildir(k);return}
  k.appendChild(el('p',null,bekleyen?t('Yeni adresin {e} doğrulama bekliyor. Bağlantıya tıklayınca adresin değişir; o zamana kadar bu adresle giriş yaparsın.',{e:bekleyen}):t('E-posta adresin henüz doğrulanmadı. İçerik üretmek için e-postandaki bağlantıya tıkla; bağlantı 24 saat geçerli.')));
  /* hsux7 (UX-14, OZ-6): doğrulanmamış ya da bekleyen adreste Profil'in tek birincili bu düğmedir (btn-ana + data-birincil, panel.js işaretler) */
  var s=el('div','alt-sira'),b=el('button','btn btn-ana',t('Doğrulama e-postasını yeniden gönder'),{type:'button',id:'dogrula-gonder','data-birincil':''});
  b.addEventListener('click',function(){dogrulaGonder(b)});s.appendChild(b);k.appendChild(s);k.hidden=false;yerBildir(k);
}
function dogrulaGonder(b){
  if(bosMu(b))return;var bitir=mesgul(b,'Gönderiliyor…');
  if(ORNEK){zaman(function(){bitir();bildir('ÖRNEK: Doğrulama e-postası gönderildi.','ok')},600);return}
  istek('/auth/verify/resend','POST',{lang:dil}).then(function(j){
    bitir();
    if(j._s===200&&j.already){KU().email_verified=true;dogrulaDurum();bildir('E-posta adresin zaten doğrulanmış.','ok');return}
    if(j._s===200){if(j.pending_email)bildir('Doğrulama bağlantısını {e} adresine gönderdik. Bağlantı 24 saat geçerli.','ok',{e:j.pending_email});else bildir('Doğrulama bağlantısını e-postana gönderdik. Bağlantı 24 saat geçerli.','ok');return}
    /* hsux7 (VE-10): sınır W verifySlot VERIFY_HOUR_MAX (saatte 3) ile aynı; kullanıcı ne kadar bekleyeceğini bilir */
    if(j._s===429){bildir('Saatte en çok 3 doğrulama e-postası gönderebiliriz. Bir saat içinde yeniden dene.','hata');return}
    if(j._s===503&&j.error==='mail'){bildir('Şu an e-posta gönderemiyoruz. Biraz sonra yeniden dene.','hata');return}
    genelHata(j);
  });
}
function epostaKur(){
  var f=$('#f-eposta'),ac=$('#eposta-degis-ac'),sakla=false,acilis=0;if(!f||!ac)return;
  ac.addEventListener('click',function(){acilis++;var y=$('#e-yeni'),s=$('#e-sifre');if(!sakla){y.value='';s.value=''}sakla=false;hataYaz(y,'');hataYaz(s,'');dlgAc($('#dlg-eposta'),ac);y.focus()});
  f.addEventListener('submit',function(e){
    e.preventDefault();var b=$('[type=submit]',f),y=$('#e-yeni'),s=$('#e-sifre');if(bosMu(b))return;
    var yeni=y.value.trim().toLocaleLowerCase('en-US'),simdi=String((KU()&&KU().email)||'').toLocaleLowerCase('en-US');
    if(epostaBak(y)&&yeni===simdi)hataYaz(y,'Yeni adres şu anki adresinle aynı.');
    hataYaz(s,s.value?'':'Şifreni yaz.');
    if(!ilkHata(f))return;
    var bitir=mesgul(b,'Gönderiliyor…'),sifre=s.value,bu=acilis;
    if(ORNEK){zaman(function(){bitir();$('#dlg-eposta').close();KU().pending_email=yeni;dogrulaDurum();bildir('ÖRNEK: Doğrulama e-postası gönderildi.','ok')},600);return}
    /* profile: updateProfile gövdedeki profili yazar; mevcut profil aynen gönderilir ki silinmesin.
       hata3 (hesap-5): sekmedeki kopya bayat olabilir (başka sekmede AI etiketi değişmiş); kayıttan hemen önce taze profil okunur ve o gönderilir.
       Okunamazsa kaydedilmez, girilenler pencere yeniden açılınca durur. Oturum başka hesaptaysa hiçbir şey yazılmaz, sayfa o hesapla yenilenir.
       Okuma sürerken pencere kapatıldıysa vazgeçilmiştir: kayıt gitmez. */
    istek('/auth/me','GET',undefined,{sure:8000}).then(function(m){
      if(!$('#dlg-eposta').open||bu!==acilis){bitir();return null}
      var u=m._s===200&&m.user,ku=KU();
      if(!u||!u.profile||typeof u.profile!=='object'){bitir();sakla=true;$('#dlg-eposta').close();genelHata(m);return null}
      if(ku&&ku.id!=null&&String(u.id)!==String(ku.id)){bitir();$('#dlg-eposta').close();notBirak('Bu tarayıcıda başka bir hesaba geçildi. E-posta adresin değişmedi.','uyari');location.reload();return null}
      if(ku){ku.profile=u.profile;if(aiGoster)aiGoster()}
      return istek('/app/profile','POST',{email:yeni,password:sifre,lang:dil,profile:u.profile});
    }).then(function(j){
      if(!j)return;
      bitir();
      if(j._s===200&&j.user){
        ['email_verified','pending_email'].forEach(function(k){if(j.user[k]===undefined)delete KU()[k];else KU()[k]=j.user[k]});
        $('#dlg-eposta').close();dogrulaDurum();
        if(j.user.pending_email)bildir('Doğrulama bağlantısını {e} adresine gönderdik. Bağlantı 24 saat geçerli.','ok',{e:j.user.pending_email});
        return;
      }
      if(j._s===400&&j.error==='email'){hataYaz(y,'Geçerli bir e-posta yaz, örneğin ad@sirket.com.');y.focus();return}
      if(j._s===400&&j.error==='missing'){hataYaz(s,'Şifreni yaz.');s.focus();return}
      if(j._s===401&&j.error==='invalid'){hataYaz(s,'Şifre hatalı.');s.focus();return}
      if(j._s===409&&j.error==='email_taken'){hataYaz(y,'Bu e-posta başka bir hesapta kayıtlı.');y.focus();return}
      $('#dlg-eposta').close();
      if(j._s===429){bildir('Çok fazla deneme. Biraz bekleyip yeniden dene.','hata');return}
      if(j._s===503&&j.error==='mail'){bildir('Şu an e-posta gönderemiyoruz. Biraz sonra yeniden dene.','hata');return}
      genelHata(j);
    });
  });
}

/* ---- ayarlar: Profil > AI etiketi (21.12, firmanın tercihi) ----
   users.profile.ai_etiket: 'ac' | 'kapali'; yoksa seçilmedi (yayın kartı ilk AI paylaşımında bir kez sorar). Kayıt yalnız {ai_etiket}
   gönderir; sunucu öbür profil alanlarına ve ada dokunmaz. Gerçekçi AI görüntülü videoda etiket platform kuralıyla her zaman eklenir. */
/* hsux4: modül /auth/me'den önce kurulursa (yavaş API) tercih henüz bilinmez; kullanıcı gelince J dogrulaDurum'u çağırır, seçim de yeniden
   çizilir (aiGoster). Bu olmadan seçili tercih "Henüz seçilmedi" görünüyordu. Bölüm o ana dek inert (Ayarlar HTML), kayıtla çakışmaz. */
var aiGoster=null;
function aiEtiketKur(){
  var g=$('#ay-ai-etiket'),dr=$('#ay-ai-durum');if(!g||!dr)return;
  function tercih(){var p=KU()&&KU().profile,v=p&&p.ai_etiket;return v==='ac'||v==='kapali'?v:null}
  function goster(){
    var v=tercih(),rr=g.querySelectorAll('[role="radio"]');
    if(v&&typeof g.ckSec==='function')g.ckSec(v);
    else for(var i=0;i<rr.length;i++){var bu=!!v&&rr[i].getAttribute('data-deger')===v;rr[i].setAttribute('aria-checked',bu?'true':'false');rr[i].tabIndex=bu||(!v&&i===0)?0:-1}
    dr.textContent=t(v==='ac'?'AI ile ürettiğin paylaşımlara etiket eklenir.':v==='kapali'?'AI ile ürettiğin paylaşımlara etiket eklenmez.':'Henüz seçilmedi; ilk AI paylaşımında sorulur.');
  }
  goster();
  var sira=0;aiGoster=goster;
  g.addEventListener('ck-secim',function(e){
    var v=e.detail&&e.detail.deger;if((v!=='ac'&&v!=='kapali')||v===tercih())return;
    var my=++sira;dr.textContent=t('Kaydediliyor…');
    if(ORNEK){zaman(function(){if(my!==sira)return;var u=KU();if(u){u.profile=u.profile||{};u.profile.ai_etiket=v}goster()},400);return}
    istek('/app/profile','POST',{ai_etiket:v}).then(function(j){
      if(my!==sira)return;
      if(j._s===200&&j.user){var u=KU();if(u){u.profile=(j.user.profile&&typeof j.user.profile==='object')?j.user.profile:(u.profile||{});u.profile.ai_etiket=v}goster();return}
      goster();
      if(j._s===403&&j.error==='email_unverified'){bildir('E-posta adresin henüz doğrulanmadı. İçerik üretmek için e-postandaki bağlantıya tıkla; bağlantı 24 saat geçerli.','uyari');return}
      bildir('Tercihin kaydedilemedi. Biraz sonra yeniden dene.','hata');
    });
  });
}

/* ---- ayarlar: Plan ve haklar > iyzico aboneliği (yalnız smc /auth/me abonelik özeti; ikinci istek yok) ----
   abonelik {plan, donem, para, durum: aktif|odenmedi|iptal|bitti, donem_bitis (UTC "YYYY-AA-GG SS:DD:ss" ya da ISO)[, iptal_zaman]}.
   Alan yoksa ya da durum bilinmiyorsa bölüm gizli kalır (sayfa eskisi gibi). İptal iki adımlı: ilk düğme onay satırını açar
   (tarayıcı onay penceresi yok), "Evet, iptal et" POST /odeme/iptal çağırır; sonuç #ab-sonuc (role=status) satırında duyurulur. */
var AB_PLAN={basic:'Basic',pro:'Pro'},AB_DONEM={aylik:'Aylık',yillik:'Yıllık'};
function abone(){var u=KU(),a=u&&u.abonelik;return a&&typeof a==='object'&&/^(aktif|odenmedi|iptal|bitti)$/.test(a.durum)?a:null}
function abMs(s){if(!s)return NaN;var x=String(s);return Date.parse(x.replace(' ','T')+(/[zZ]|[+-]\d\d:?\d\d$/.test(x)?'':'Z'))}
/* fyux10 (VE-15): tarih Türkiye saatiyle (W tarihYaz ile aynı timeZone) — 23:30 UTC yenileme Ayarlar ekranında ve e-postada aynı gün */
function abTarih(s){var ms=abMs(s);if(isNaN(ms))return '';
  try{return new Intl.DateTimeFormat(dil==='en'?'en-GB':'tr-TR',{timeZone:'Europe/Istanbul',day:'numeric',month:'long',year:'numeric'}).format(new Date(ms))}catch(e){return new Date(ms+3*3600e3).toISOString().slice(0,10)}} /* yedek: Intl timeZone yoksa İstanbul UTC+3 sabit (2016'dan beri yaz saati yok) */
function abIptalEdilir(a){return !!a&&(a.durum==='aktif'||a.durum==='odenmedi')}
function abSonuc(tr,tur,p){var k=$('#ab-sonuc');if(!k)return;k.className='bildirim'+(tur?' bildirim-'+tur:'');k.textContent='';if(tr)k.appendChild(el('p',null,t(tr,p)))}
function abOnay(ac){var on=$('#ab-onay'),b=$('#ab-iptal-ac');if(!on||!b)return;
  if(ac){var tr=abTarih((abone()||{}).donem_bitis);$('#ab-onay-metin').textContent=tr?t('Emin misin? Planın {t} tarihine kadar sürer.',{t:tr}):t('Emin misin? Planın dönem sonuna kadar sürer.')}
  on.hidden=!ac;b.setAttribute('aria-expanded',ac?'true':'false')}
function aboneCiz(){
  var k=$('#ay-abone');if(!k)return;var a=abone(),sira=$('#ab-iptal-sira');
  if(!a){k.hidden=true;k.removeAttribute('data-ab-gecerli');if(sira)sira.hidden=true;abOnay(false);return}
  var tr=abTarih(a.donem_bitis),gecti=abMs(a.donem_bitis)<Date.now(),durum=$('#ab-durum'),rz;
  /* hsux11: abonelik hâlâ geçerliyken (etkin, ödeme alınamadı, iptal edildi ama dönem sürüyor) J'nin tek satırlık plan adı (#ay-plan) ve
     deneme notu gösterilmez (Plan satırı iki kez çıkmaz). İnceleme: bitmiş abonelikte (Sona erdi) şu anki plan J satırında kalır (menü ve hapla aynı) */
  var gec=abIptalEdilir(a)||(a.durum==='iptal'&&!!tr&&!gecti),pp=$('#ay-plan'),pn=$('#ay-plan-not'),pa=$('#ay-plan-ad');
  if(gec)k.setAttribute('data-ab-gecerli','');else k.removeAttribute('data-ab-gecerli');
  if(pp)pp.hidden=gec||!(pa&&pa.textContent);if(pn)pn.hidden=!pp||pp.hidden||!pn.textContent;
  $('#ab-plan').textContent=AB_PLAN[a.plan]||String(a.plan||'').slice(0,40);
  $('#ab-donem').textContent=t(AB_DONEM[a.donem]||'')||String(a.donem||'').slice(0,40);
  durum.textContent='';
  if(a.durum==='aktif')rz=['rozet-ok','Etkin'];
  else if(a.durum==='odenmedi')rz=['rozet-uyari','Ödeme alınamadı'];
  else if(a.durum==='iptal'&&tr&&!gecti)rz=null;
  else if(a.durum==='iptal'&&!tr)rz=['rozet-sessiz','İptal edildi'];
  else rz=['rozet-sessiz','Sona erdi'];
  if(rz)durum.appendChild(el('span','rozet '+rz[0],t(rz[1])));
  else durum.appendChild(el('span',null,t('İptal edildi, {t} tarihine kadar açık',{t:tr})));
  $('#ab-tarih-ad').textContent=t(a.durum==='aktif'?'Sonraki yenileme':'Bitiş tarihi');
  $('#ab-tarih').textContent=tr;$('#ab-tarih').parentNode.hidden=!tr;
  var ip=abIptalEdilir(a);if(sira)sira.hidden=!ip;if(!ip)abOnay(false);
  k.hidden=false;
}
function aboneDurum(){var k=$('#ay-abone'),s=k&&k.closest('.sheet');function f(){aboneCiz();veCiz()}if(s)koru(s,f,['#ab-iptal-ac','#ve-iptal-ac','#ay-kota']);else f()}
function iptalKur(){
  var ac=$('#ab-iptal-ac'),ev=$('#ab-iptal-evet'),vz=$('#ab-vazgec'),on=$('#ab-onay');if(!ac||!ev||!vz||!on)return;
  ac.addEventListener('click',function(){if(bosMu(ac)||!abIptalEdilir(abone()))return;var acik=on.hidden;abSonuc('');abOnay(acik);if(acik)ev.focus()});
  vz.addEventListener('click',function(){if(bosMu(ev))return;abOnay(false);ac.focus()});
  on.addEventListener('keydown',function(e){if(e.key==='Escape'&&!bosMu(ev)){e.preventDefault();abOnay(false);ac.focus()}});
  ev.addEventListener('click',function(){
    if(bosMu(ev))return;var bitir=mesgul(ev,'İptal ediliyor…');
    function bitti(a){bitir();if(a)KU().abonelik=a;abOnay(false);aboneCiz();
      var tr=abTarih(a&&a.donem_bitis);abSonuc(tr?'Aboneliğin iptal edildi. Planın {t} tarihine kadar açık; sonra yenilenmez.':'Aboneliğin iptal edildi. Planın dönem sonuna kadar açık; sonra yenilenmez.','ok',{t:tr});
      var h=$('#h-ay-plan');if(h){if(!h.hasAttribute('tabindex'))h.setAttribute('tabindex','-1');h.focus()}}
    if(ORNEK){zaman(function(){var a=abone(),y={};for(var x in a)y[x]=a[x];y.durum='iptal';bitti(y);abSonuc('ÖRNEK: Aboneliğin iptal edildi.','ok')},600);return}
    istek('/odeme/iptal','POST').then(function(j){
      if(j._s===200&&j.ok){bitti(j.abonelik&&typeof j.abonelik==='object'?j.abonelik:null);return}
      bitir();
      if(j._s===401){C.oturumBitti();return}
      var m={abonelik_yok:'İptal edilecek etkin bir abonelik bulunamadı. Sayfayı yenileyip yeniden bak. (Kod: {k})',
        iptal_edilemedi:'Abonelik şu an iptal edilemedi. Biraz sonra yeniden dene. (Kod: {k})',
        kayit_yazilamadi:'İptal ödeme sağlayıcısında yapıldı ama hesabına henüz yansımadı. Yenileme durdu; birkaç dakika sonra sayfayı yenile, sorun sürerse bize yaz. (Kod: {k})',
        odeme_kapali:'Ödeme sistemi şu an kapalı. Biraz sonra yeniden dene. (Kod: {k})'};
      var tr=typeof j.error==='string'&&Object.prototype.hasOwnProperty.call(m,j.error)?m[j.error]:'';
      if(tr){abSonuc(tr,'hata',{k:j.error});if(j.error==='kayit_yazilamadi'||j.error==='abonelik_yok')abOnay(false);return}
      /* öbür hatalar (ağ, 429, 403 origin, 5xx): onay satırı açık kalır; "Tekrar dene" yalnız onaylanmış düğmeyi yineler */
      if(j._s===0){abSonuc('Sunucuya ulaşılamadı. Bağlantını kontrol edip yeniden dene. (Kod: {k})','hata',{k:'network'});return}
      genelHata(j);
    });
  });
}
/* ---- F18-14: Viral ek paketi (aylık 5 Viral video). /auth/me viral_ek {durum, para, donem_bitis[, iptal_zaman]}; yoksa bölüm gizli.
   İptal ana planla aynı iki adım; POST /odeme/iptal {"tur":"viral"} yalnız ek paketi iptal eder → {ok, viral_ek}. Dönemin hakları bitişe kadar kalır. */
function vEk(){var u=KU(),a=u&&u.viral_ek;return a&&typeof a==='object'&&/^(aktif|odenmedi|iptal|bitti)$/.test(a.durum)?a:null}
function veSonuc(tr,tur,p){var k=$('#ve-sonuc');if(!k)return;k.className='bildirim'+(tur?' bildirim-'+tur:'');k.textContent='';if(tr)k.appendChild(el('p',null,t(tr,p)))}
function veOnay(ac){var on=$('#ve-onay'),b=$('#ve-iptal-ac');if(!on||!b)return;
  if(ac){var tr=abTarih((vEk()||{}).donem_bitis);$('#ve-onay-metin').textContent=tr?t('Emin misin? Bu dönemin Viral hakları {t} tarihine kadar kullanılabilir; ek paket sonra yenilenmez.',{t:tr}):t('Emin misin? Bu dönemin Viral hakları dönem sonuna kadar kullanılabilir; ek paket sonra yenilenmez.')}
  on.hidden=!ac;b.setAttribute('aria-expanded',ac?'true':'false')}
function veCiz(){
  var k=$('#ay-viral-ek');if(!k)return;var a=vEk(),sira=$('#ve-iptal-sira');
  if(!a){k.hidden=true;if(sira)sira.hidden=true;veOnay(false);return}
  var tr=abTarih(a.donem_bitis),gecti=abMs(a.donem_bitis)<Date.now(),durum=$('#ve-durum'),rz;
  durum.textContent='';
  if(a.durum==='aktif')rz=['rozet-ok','Etkin'];
  else if(a.durum==='odenmedi')rz=['rozet-uyari','Ödeme alınamadı'];
  else if(a.durum==='iptal'&&tr&&!gecti)rz=null;
  else if(a.durum==='iptal'&&!tr)rz=['rozet-sessiz','İptal edildi'];
  else rz=['rozet-sessiz','Sona erdi'];
  if(rz)durum.appendChild(el('span','rozet '+rz[0],t(rz[1])));
  else durum.appendChild(el('span',null,t('İptal edildi, {t} tarihine kadar açık',{t:tr})));
  $('#ve-tarih-ad').textContent=t(a.durum==='aktif'?'Sonraki yenileme':'Bitiş tarihi');
  $('#ve-tarih').textContent=tr;$('#ve-tarih').parentNode.hidden=!tr;
  var ip=abIptalEdilir(a);if(sira)sira.hidden=!ip;if(!ip)veOnay(false);
  k.hidden=false;
}
function veIptalKur(){
  var ac=$('#ve-iptal-ac'),ev=$('#ve-iptal-evet'),vz=$('#ve-vazgec'),on=$('#ve-onay');if(!ac||!ev||!vz||!on)return;
  ac.addEventListener('click',function(){if(bosMu(ac)||!abIptalEdilir(vEk()))return;var acik=on.hidden;veSonuc('');veOnay(acik);if(acik)ev.focus()});
  vz.addEventListener('click',function(){if(bosMu(ev))return;veOnay(false);ac.focus()});
  on.addEventListener('keydown',function(e){if(e.key==='Escape'&&!bosMu(ev)){e.preventDefault();veOnay(false);ac.focus()}});
  ev.addEventListener('click',function(){
    if(bosMu(ev))return;var bitir=mesgul(ev,'İptal ediliyor…');
    function bitti(a){bitir();if(a)KU().viral_ek=a;veOnay(false);veCiz();
      var tr=abTarih(a&&a.donem_bitis);veSonuc(tr?'Viral ek paketin iptal edildi. Bu dönemin hakları {t} tarihine kadar geçerli; sonra yenilenmez.':'Viral ek paketin iptal edildi. Bu dönemin hakları dönem sonuna kadar geçerli; sonra yenilenmez.','ok',{t:tr});
      var h=$('#h-ay-plan');if(h){if(!h.hasAttribute('tabindex'))h.setAttribute('tabindex','-1');h.focus()}}
    if(ORNEK){zaman(function(){var a=vEk(),y={};for(var x in a)y[x]=a[x];y.durum='iptal';bitti(y);veSonuc('ÖRNEK: Viral ek paketin iptal edildi.','ok')},600);return}
    istek('/odeme/iptal','POST',{tur:'viral'}).then(function(j){
      if(j._s===200&&j.ok){bitti(j.viral_ek&&typeof j.viral_ek==='object'?j.viral_ek:null);return}
      bitir();
      if(j._s===401){C.oturumBitti();return}
      var m={abonelik_yok:'İptal edilecek etkin bir Viral ek paketi bulunamadı. Sayfayı yenileyip yeniden bak. (Kod: {k})',
        iptal_edilemedi:'Abonelik şu an iptal edilemedi. Biraz sonra yeniden dene. (Kod: {k})',
        kayit_yazilamadi:'İptal ödeme sağlayıcısında yapıldı ama hesabına henüz yansımadı. Yenileme durdu; birkaç dakika sonra sayfayı yenile, sorun sürerse bize yaz. (Kod: {k})',
        odeme_kapali:'Ödeme sistemi şu an kapalı. Biraz sonra yeniden dene. (Kod: {k})'};
      var tr=typeof j.error==='string'&&Object.prototype.hasOwnProperty.call(m,j.error)?m[j.error]:'';
      if(tr){veSonuc(tr,'hata',{k:j.error});if(j.error==='kayit_yazilamadi'||j.error==='abonelik_yok')veOnay(false);return}
      if(j._s===0){veSonuc('Sunucuya ulaşılamadı. Bağlantını kontrol edip yeniden dene. (Kod: {k})','hata',{k:'network'});return}
      genelHata(j);
    });
  });
}
/* fyux10 (OZ-18): ?odeme=tamam — #not (role=status) kit başarı kutusu olur (ck-uyari ck-uyari--ok): başlık var olan cümle, altında
   tek birincil "Yeni içerik oluştur" (/; btn-ana + data-birincil, panel.js amberi buraya taşır, Plan sekmesindeki "Planları gör" çizgiye
   iner) ve ikincil "Genel bakış". İki dize Genel bakış başlığında ve rayda zaten var (yeni metin yok). ?odeme=hata K4 + YENİ-1 kararına
   dek eski tek satır. Sonraki bildir() kutuyu olağan satıra çevirir (sınıf adını yeniden yazar).
   Eylem satırı kit örneğinden farklı olarak gövdenin içinde: kit .ck-uyari yatay flex (sarmasız), kardeş satır 390 px'te başlığı daraltırdı;
   içeride düğmeler başlığın altına iner (kit .ck-uyari__eylem kuralları aynen geçerli, ek CSS yok).
   İnceleme: eylem satırı yalnız ana ekran görünürken açık. /auth/me hatası ya da kapalı ekranında gizlenir (panel.js [hidden] içini atlar,
   amber o ekranın tek çıkışı "Yeniden dene"de kalır); Yeniden dene başarılı olup ana ekran dönünce satır geri gelir. */
function odemeTamam(){var n=$('#not');if(!n)return;
  var g=el('div','ck-uyari__govde'),ey=el('div','ck-uyari__eylem'),ana=$('[data-ekran="ana"]');
  g.appendChild(el('p','ck-uyari__baslik',t('Ödemen alındı, planın açıldı.')));
  ey.appendChild(el('a','btn btn-ana',t('Yeni içerik oluştur'),{href:dil==='en'?'/en/':'/','data-birincil':''}));
  ey.appendChild(el('a','btn btn-cizgi',t('Genel bakış'),{href:yol('genel')}));
  g.appendChild(ey);n.className='ck-uyari ck-uyari--ok';n.textContent='';n.appendChild(g);
  function esle(){ey.hidden=!!(ana&&ana.hidden)}esle();
  if(ana&&window.MutationObserver)new window.MutationObserver(esle).observe(ana,{attributes:true,attributeFilter:['hidden']})}
/* ödeme dönüşü (/odeme/donus → ?odeme=tamam|hata): bildirim satırı + Plan sekmesi; parametre adresten silinir (yenilemede tekrar çıkmaz) */
function odemeDonus(){
  var q=/(?:^|[?&])odeme=([^&]*)/.exec(location.search);if(!q)return;
  var ara=location.search.replace(/^\?/,'').split('&').filter(function(v){return v&&!/^odeme=/.test(v)&&!/^sekme=/.test(v)});ara.push('sekme=plan');
  try{history.replaceState(history.state,'',location.pathname+'?'+ara.join('&')+location.hash)}catch(e){}
  var hedef=$('#s-plan'),kap=hedef&&hedef.closest('[role="tablist"]');
  if(kap)$$('[role="tab"]',kap).forEach(function(x){var bu=x===hedef,p=$('#'+x.getAttribute('aria-controls'));x.setAttribute('aria-selected',bu?'true':'false');x.tabIndex=bu?0:-1;if(p)p.hidden=!bu});
  if(q[1]==='tamam')odemeTamam();
  else if(q[1]==='hata')bildir('Ödeme tamamlanamadı. Yeniden deneyebilir ya da bize yazabilirsin.','hata');
}

C.indirKur();ayarKur();epostaKur();aiEtiketKur();iptalKur();veIptalKur();odemeDonus();
return {dogrulaDurum:function(){dogrulaDurum();aboneDurum();if(aiGoster)aiGoster()}};
}};
})();
