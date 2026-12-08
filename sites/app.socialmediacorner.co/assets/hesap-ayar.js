/* Social Media Corner · hesap: ayarlar — veri indirme, hesabı silme, e-posta doğrulama durumu ve adres değişikliği (Faz 11, tembel modül)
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
"Çok fazla doğrulama e-postası istendi. Biraz sonra yeniden dene.":"Too many verification emails requested. Try again later.",
"Yeni adres şu anki adresinle aynı.":"The new address is the same as your current one.",
"Bu e-posta başka bir hesapta kayıtlı.":"This email is registered to another account."});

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
      if(j._s===200){tokenSil();yerelTemizle();notBirak('Hesabın silindi. Bağların ve kayıtlı yetkiler de silindi.','ok');location.assign(yol('giris'));return}
      if(j._s===401&&j.error==='invalid'){hataYaz(s,'Şifre hatalı.');s.focus();return}
      $('#dlg-hesap').close();genelHata(j);
    });
  });
}

/* ---- ayarlar: e-posta doğrulama durumu ve adres değişikliği (yalnız smc /auth/me email_verified + pending_email) ----
   email_verified yoksa (eski sunucu, doğrulama alanı yok) rozet ve kutu çıkmaz. Yeni adres doğrulanana dek users.email değişmez. */
function dogrulaDurum(){var k=$('#a-dogrula');if(k)koru(k,dogrulaCiz,['#eposta-degis-ac','#h-ayarlar']);else dogrulaCiz()}
function dogrulaCiz(){
  var u=KU()||{},k=$('#a-dogrula'),e=$('#a-eposta');
  $$('.smc-dogru').forEach(function(x){x.remove()});
  if(e&&typeof u.email_verified==='boolean'){e.appendChild(d.createTextNode(' '));e.appendChild(el('span','smc-dogru rozet'+(u.email_verified?' rozet-ok':' rozet-uyari'),t(u.email_verified?'Doğrulandı':'Doğrulanmadı')))}
  if(!k)return;
  k.textContent='';
  var bekleyen=typeof u.pending_email==='string'&&u.pending_email;
  if(u.email_verified!==false&&!bekleyen){k.hidden=true;return}
  k.appendChild(el('p',null,bekleyen?t('Yeni adresin {e} doğrulama bekliyor. Bağlantıya tıklayınca adresin değişir; o zamana kadar bu adresle giriş yaparsın.',{e:bekleyen}):t('E-posta adresin henüz doğrulanmadı. İçerik üretmek için e-postandaki bağlantıya tıkla; bağlantı 24 saat geçerli.')));
  var s=el('div','alt-sira'),b=el('button','btn btn-cizgi',t('Doğrulama e-postasını yeniden gönder'),{type:'button',id:'dogrula-gonder'});
  b.addEventListener('click',function(){dogrulaGonder(b)});s.appendChild(b);k.appendChild(s);k.hidden=false;
}
function dogrulaGonder(b){
  if(bosMu(b))return;var bitir=mesgul(b,'Gönderiliyor…');
  if(ORNEK){zaman(function(){bitir();bildir('ÖRNEK: Doğrulama e-postası gönderildi.','ok')},600);return}
  istek('/auth/verify/resend','POST',{lang:dil}).then(function(j){
    bitir();
    if(j._s===200&&j.already){KU().email_verified=true;dogrulaDurum();bildir('E-posta adresin zaten doğrulanmış.','ok');return}
    if(j._s===200){if(j.pending_email)bildir('Doğrulama bağlantısını {e} adresine gönderdik. Bağlantı 24 saat geçerli.','ok',{e:j.pending_email});else bildir('Doğrulama bağlantısını e-postana gönderdik. Bağlantı 24 saat geçerli.','ok');return}
    if(j._s===429){bildir('Çok fazla doğrulama e-postası istendi. Biraz sonra yeniden dene.','hata');return}
    if(j._s===503&&j.error==='mail'){bildir('Şu an e-posta gönderemiyoruz. Biraz sonra yeniden dene.','hata');return}
    genelHata(j);
  });
}
function epostaKur(){
  var f=$('#f-eposta'),ac=$('#eposta-degis-ac');if(!f||!ac)return;
  ac.addEventListener('click',function(){var y=$('#e-yeni'),s=$('#e-sifre');y.value='';s.value='';hataYaz(y,'');hataYaz(s,'');dlgAc($('#dlg-eposta'),ac);y.focus()});
  f.addEventListener('submit',function(e){
    e.preventDefault();var b=$('[type=submit]',f),y=$('#e-yeni'),s=$('#e-sifre');if(bosMu(b))return;
    var yeni=y.value.trim().toLocaleLowerCase('en-US'),simdi=String((KU()&&KU().email)||'').toLocaleLowerCase('en-US');
    if(epostaBak(y)&&yeni===simdi)hataYaz(y,'Yeni adres şu anki adresinle aynı.');
    hataYaz(s,s.value?'':'Şifreni yaz.');
    if(!ilkHata(f))return;
    var bitir=mesgul(b,'Gönderiliyor…');
    if(ORNEK){zaman(function(){bitir();$('#dlg-eposta').close();KU().pending_email=yeni;dogrulaDurum();bildir('ÖRNEK: Doğrulama e-postası gönderildi.','ok')},600);return}
    /* profile: updateProfile gövdedeki profili yazar; mevcut profil aynen gönderilir ki silinmesin */
    istek('/app/profile','POST',{email:yeni,password:s.value,lang:dil,profile:(KU()&&KU().profile)||{}}).then(function(j){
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

C.indirKur();ayarKur();epostaKur();
return {dogrulaDurum:dogrulaDurum};
}};
})();
