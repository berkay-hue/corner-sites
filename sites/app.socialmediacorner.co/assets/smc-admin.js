/* A13 yönetim sayfası (hesap/admin.html). smc-hesap.js oturumu kurar, kullanıcı admin ise
   window.smcAdminBasla(api) çağırır. Tüm veri textContent ve createElement ile yazılır; HTML dizgisi kullanılmaz. */
(function(){
'use strict';
var d=document;
function $(s,k){return (k||d).querySelector(s)}
function $$(s,k){return Array.prototype.slice.call((k||d).querySelectorAll(s))}
function el(tag,cls,txt){var e=d.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=String(txt);return e}
var PLAN_AD={demo:'Demo',basic:'Basic',pro:'Pro',enterprise:'Enterprise'};
var DURUM={taslak:'Taslak',onay_bekliyor:'Onay bekliyor',planlandi:'Planlandı',yayinlaniyor:'Yayınlanıyor',yayinlandi:'Yayınlandı',basarisiz:'Başarısız',kontrol:'Kontrol',iptal:'İptal'};
var HATA={bad_plan:'Geçersiz plan.',bad_limits:'Enterprise için iki kotayı da 1 ile 100000 arasında tam sayı olarak yaz.',not_found:'Kullanıcı bulunamadı.',bad_n:'1 ile 60 arasında tam sayı yaz.',
  self:'Kendi hesabını buradan silemez ya da kapatamazsın.',admin:'Yönetici hesabı silinemez ya da kapatılamaz; önce yönetici yetkisini kaldır.',
  disabled:'Hesap kapalı; önce hesabı aç.',
  no_ip:'Bu kullanıcının bilinen bir IP adresi yok (kayıt ya da giriş kaydı bulunamadı).',self_ip:'Bu IP şu an senin kullandığın adres; yasaklanmadı.',bad_ip:'IP adresi geçersiz.',
  mail:'E-posta gönderim ayarı (SMTP) yok.',banned:'Bu IP yasaklı.'};
function sayi(n){return (n==null||n==='')?'—':Number(n).toLocaleString('tr-TR')}
/* D1 zamanları "YYYY-MM-DD HH:MM:SS" (UTC); İstanbul saatiyle gösterilir */
function zaman(s){
  if(!s)return '—';
  var x=new Date(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(s)?s.replace(' ','T')+'Z':s);
  if(isNaN(x.getTime()))return String(s);
  try{return new Intl.DateTimeFormat('tr-TR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Istanbul'}).format(x)}catch(e){return String(s)}
}
function kota(n,l){return sayi(n)+' / '+(typeof l==='number'&&isFinite(l)?sayi(l):'—')}
/* A15 demo: limits.trial_ends_at (ISO) + trial_ended; bitiş günü İstanbul tarihiyle */
function gun(s){var x=new Date(s);if(!s||isNaN(x.getTime()))return '';try{return new Intl.DateTimeFormat('tr-TR',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Europe/Istanbul'}).format(x)}catch(e){return String(s)}}
function planMetin(u){
  if(!u.plan)return '—';
  var ad=PLAN_AD[u.plan]||u.plan,l=u.limits||{};
  if(u.plan!=='demo')return ad;
  if(l.trial_ended===true)return ad+' · bitti';
  var g=gun(l.trial_ends_at);return g?ad+' · bitiş '+g:ad;
}
/* demo hakkı deneme boyunca toplam; satırdaki sayaç yalnız bu ayı gösterir.
   23.12 ek hak: "338/100 · +5 ek"; yönetici hesabı (sunucu user_perms 'admin') kullanıcı sınırlarından muaf → "Sınırsız · yönetici · bu ay N" */
function ekSay(u,k){return Number(u.ek&&u.ek[k])||0}
function kotaU(u,k){
  if(u.yonetici)return 'Sınırsız · yönetici · bu ay '+sayi(u.month&&u.month[k]||0);
  var t=kota(u.month&&u.month[k],u.limits&&u.limits[k]),e=ekSay(u,k);if(e>0)t+=' · +'+sayi(e)+' ek';
  return u.plan==='demo'?t+' · bu ay':t;
}
/* 27.11 seslendirme: ses {used_month, extra, limit_month} → "2/6 · +6 ek" */
function sesMetin(u){var s=u.ses;if(!s)return '—';if(u.yonetici)return 'Sınırsız · yönetici';var t=sayi(s.used_month||0)+'/'+sayi(s.limit_month||0);return Number(s.extra)>0?t+' · +'+sayi(s.extra)+' ek':t}

/* Faz 5 C-5/C-6: kullanıcının başlatmadığı tam yeniden çizimde kap eski yüksekliğini çizim bitene kadar tutar
   (--gm-min, CSSOM; kural [data-gm-list] smc-admin.css'te) ve sayfa kaydırması yerinde kalır. */
function koruCiz(kap,fn){
  var h=kap.offsetHeight,y=window.scrollY;
  kap.setAttribute('data-gm-list','');
  if(h)kap.style.setProperty('--gm-min',h+'px');
  var r=fn();
  requestAnimationFrame(function(){kap.style.removeProperty('--gm-min');if(window.scrollY!==y)window.scrollTo(0,y)});
  return r;
}
/* tablo: kolonlar [{b:başlık, s:sınıf, v:function(satır)->metin|Node}] */
/* ertele: satırları çağıran (Faz 12 parçalı çizim) ekler; tablo yalnız başlığı ve boş tbody'yi kurar */
function tablo(kap,kol,satirlar,bosMetin,ertele){
  kap.setAttribute('data-gm-list','');
  kap.textContent='';
  if(!satirlar.length){kap.appendChild(el('p','ad-bos',bosMetin||'Kayıt yok.'));return null}
  var sar=el('div','ad-kaydir'),t=el('table','ad-tablo ck-tablo ck-tablo--kart'),th=el('thead'),tr=el('tr'),tb=el('tbody');
  kol.forEach(function(k){var h=el('th',null,k.b);h.setAttribute('scope','col');tr.appendChild(h)});
  th.appendChild(tr);t.appendChild(th);t.appendChild(tb);sar.appendChild(t);kap.appendChild(sar);
  if(!ertele)satirEkle(tb,kol,satirlar);
  return tb;
}
/* Faz 7 B5: dar ekranda kart kipi (kit ck-tablo--kart): her hücre başlığını data-etiket ile taşır; ilk sütun kart başlığı, İşlem sütunu eylem satırı */
function satirYap(kol,r){
  var tr=el('tr');
  kol.forEach(function(k,i){var td=el('td',k.s||null),v=k.v(r);td.setAttribute('data-etiket',k.b);if(i===0&&k.s!=='ad-sayi')td.classList.add('ck-tablo__ana');if(k.b==='İşlem')td.classList.add('ck-tablo__eylem');if(v&&v.nodeType)td.appendChild(v);else td.textContent=v==null?'—':String(v);tr.appendChild(td)});
  return tr;
}
/* Faz 9 B-4: 50+ satırda satırlar DocumentFragment'te kurulur, tbody'ye tek seferde eklenir (özet tabloları; bölüm listeleri parçalı çizilir) */
function satirEkle(tb,kol,satirlar){
  var hedef=satirlar.length>50?document.createDocumentFragment():tb;
  satirlar.forEach(function(r){hedef.appendChild(satirYap(kol,r))});
  if(hedef!==tb)tb.appendChild(hedef);
}

window.smcAdminBasla=function(api){
  var istek=api.istek,ekran=api.ekran,bildir=api.bildir,genelHata=api.genelHata,hataGoster=api.hataGoster,mesgul=api.mesgul,bosMu=api.bosMu;
  var ceviri=api.t||function(m,p){return String(m).replace(/\{(\w+)\}/g,function(x,k){return p&&p[k]!=null?p[k]:x})};
  var yuklendi={},sonraki={},govde={},kullanicilar={},secili=null;

  /* Faz 6 odak: window.ckOdak (ust-hesap.js) çağrı anında aranır, yoksa yerel yedek; odak hiçbir yolda body'ye düşmez */
  function odakGitti(){var a=d.activeElement;return !a||a===d.body||!a.isConnected||!a.getClientRects().length}
  function odakla(x){if(!x.matches('a[href],button,input,select,textarea')&&!x.hasAttribute('tabindex'))x.setAttribute('tabindex','-1');x.focus();return d.activeElement===x}
  function odakVer(l){var O=window.ckOdak;if(O&&O.odakVer)return O.odakVer(l);
    l=l.concat(['#h-admin']);
    for(var i=0;i<l.length;i++){var x=typeof l[i]==='string'?$(l[i]):l[i];if(x&&x.isConnected&&!x.disabled&&x.getClientRects().length&&odakla(x))return x}
    return null}
  /* yeniden çizim: odak kökün içindeyse aynı data-odak-anahtar'lı yeni düğmeye, yoksa kökteki ilk düğmeye, yoksa h1'e */
  function koru(kok,ciz){var O=window.ckOdak;if(O&&O.koru)return O.koru(kok,ciz);
    var a=d.activeElement,ic=!!(kok&&a&&a!==d.body&&kok.contains(a)),k=ic?a.getAttribute('data-odak-anahtar'):null;
    var r=ciz();
    if(ic&&odakGitti())odakVer([k!=null?$('[data-odak-anahtar="'+CSS.escape(k)+'"]',kok):null,$('button',kok)]);
    return r}
  function bolumBaslik(x){var s=x&&x.closest('.ad-bolum');return s?$('h2',s):null}
  /* satır silinince odak: sonraki satırdaki aynı yazılı düğme, yoksa önceki satırınki, yoksa bölüm başlığı, yoksa h1 */
  function satirSil(tr,b){
    if(!tr)return;
    var ic=tr.contains(d.activeElement)||odakGitti(),kom=tr.nextElementSibling||tr.previousElementSibling,m=b?b.textContent:'',aday=null;
    if(kom){var l=$$('button',kom);aday=l.filter(function(x){return x.textContent===m})[0]||l[0]||null}
    var h=bolumBaslik(tr);tr.remove();
    if(ic)odakVer([aday,h]);
  }
  /* onay: kit dialogu (ck.onayla, ckOdak.onayDialog sarmalı) varsa onunla; yoksa çağıran eski iki tık akışına düşer */
  function onayVar(){var O=window.ckOdak,c=window.ck;return !!(O&&O.onayDialog&&c&&typeof c.onayla==='function')}
  function onaySor(b,o,devam){
    window.ckOdak.onayDialog({baslik:o.baslik,metin:o.metin||'',tamam:o.tamam,iptal:'Vazgeç',tehlike:!!o.tehlike,donus:b})
      .then(function(ok){if(ok&&b.isConnected&&!bosMu(b))devam()});
  }

  /* Faz 4: ekrana yalnız güvenli kısa kod çıkar (ham hata metni/ayrıntı gösterilmez) */
  function kod(j){var k=j&&j.error;return (typeof k==='string'&&/^[a-z0-9_]{1,40}$/i.test(k))?k:String((j&&j._s)||'network')}
  /* Faz 6: açılıştaki (ilk) yanıtta odak taşınmaz: sayfa yüklenirken başlığa zorla odak yok, ilk Tab "İçeriğe geç"e gider */
  function cevapHata(j,ilk){
    var o=!ilk;
    if(j._s===404){ekran('yok',o);return}
    if(j._s===503&&j.error==='not_ready'){ekran('yakinda',o);return}
    if(j._s===0||j._s>=500){hataGoster(kod(j),o);return}
    genelHata(j);
  }

  /* ---- özet ---- */
  function ozetCiz(j){
    var dl=$('#ad-ozet');dl.textContent='';
    var p=j.plans||{},gm=j.gen_month||{},top=0;Object.keys(p).forEach(function(k){top+=Number(p[k])||0});
    var kart=[['Hesap',top],['Demo',p.demo||0],['Basic',p.basic||0],['Pro',p.pro||0],['Enterprise',p.enterprise||0],
      ['LinkedIn ve blog (ay)',gm.linkedin_blog?gm.linkedin_blog.n:0],['Video ve görsel (ay)',gm.video_gorsel?gm.video_gorsel.n:0]];
    kart.forEach(function(k){var w=el('div','sheet ad-kutu');w.appendChild(el('dt',null,k[0]));w.appendChild(el('dd',null,sayi(k[1])));dl.appendChild(w)});
    $('#ad-ay').textContent=j.month||'';
    var ay=Object.keys(gm).map(function(k){return {k:k,n:gm[k].n,u:gm[k].users}});
    tablo($('#ad-ay-tablo'),[
      {b:'Tür',v:function(r){return r.k==='linkedin_blog'?'LinkedIn ve blog':r.k==='video_gorsel'?'Video ve görsel':r.k}},
      {b:'Üretim',s:'ad-sayi',v:function(r){return sayi(r.n)}},
      {b:'Kullanıcı',s:'ad-sayi',v:function(r){return sayi(r.u)}}
    ],ay,'Bu ay hesaplı üretim yok.');
    var S=function(k){return {b:k[1],s:'ad-sayi',v:function(r){return sayi(r[k[0]])}}};
    tablo($('#ad-gunluk'),[{b:'Gün',v:function(r){return r.day}}].concat([
      ['ok','Başarılı'],['fail','Hata'],['refused','Ret'],['busy','Meşgul'],['refine_ok','İyileştirme'],['tok_in','Token giriş'],['tok_out','Token çıkış'],
      ['uniq_anon','Tekil anonim'],['anon_full','Anonim kota'],['ip_full','IP kota'],['cap_hit','Tavan'],['copy_ok','Kopyalama'],['share','Paylaşım']
    ].map(S)),j.gen_daily||[],'Son 30 günde üretim kaydı yok.');
    tablo($('#ad-planlog'),[
      {b:'Zaman',v:function(r){return zaman(r.at)}},
      {b:'Kullanıcı',s:'ad-eposta',v:function(r){return r.email}},
      {b:'Yeni plan',v:function(r){return PLAN_AD[r.plan]||r.plan}},
      {b:'Değiştiren',s:'ad-eposta',v:function(r){return r.actor_email||(r.actor_id==null?'—':'#'+r.actor_id)}}
    ],j.plan_log||[],'Henüz plan değişikliği yok.');
    /* 23.12 Ek haklar: hak_log (seslendirme + video ve görsel + LinkedIn ve blog, sıfırlamalar dahil); eski sunucuda ses_log */
    var HAK_TUR_AD={ses:'Seslendirme',vg:'Kısa video ve görsel',lb:'LinkedIn ve blog'};
    tablo($('#ad-seslog'),[
      {b:'Zaman',v:function(r){return zaman(r.at)}},
      {b:'Yönetici',s:'ad-eposta',v:function(r){return r.actor_email||(r.actor_id==null?'—':'#'+r.actor_id)}},
      {b:'Kullanıcı',s:'ad-eposta',v:function(r){return r.email||(r.user_id==null?'—':'#'+r.user_id)}},
      {b:'Tür',v:function(r){return HAK_TUR_AD[r.tur||'ses']||r.tur}},
      {b:'Değişim',s:'ad-sayi',v:function(r){return r.sifir!=null?'Sıfırlandı (önceki '+sayi(r.sifir)+')':'+'+sayi(r.n)}}
    ],j.hak_log||j.ses_log||[],'Henüz ek hak verilmedi.');
    /* Form kaydı silmeleri (son 100): silinen kaydın numarası ve silen yönetici; hesabı silinmişse #id */
    tablo($('#ad-dellog'),[
      {b:'Zaman',v:function(r){return zaman(r.at)}},
      {b:'Kayıt no',s:'ad-sayi',v:function(r){return '#'+r.submission_id}},
      {b:'Silen',s:'ad-eposta',v:function(r){return r.actor_email||(r.actor_id==null?'—':'#'+r.actor_id)}}
    ],j.del_log||[],'Henüz form kaydı silinmedi.');
    if($('#ad-ipban'))ipBanCiz(j.ip_bans||[]);
  }

  /* 01.12 IP yasakları: yasaklanan tam IP, sebep, yasaklanırken seçilen kullanıcı (silindiyse #id), yasaklayan; Kaldır iki tık */
  function ipBanCiz(liste){
    tablo($('#ad-ipban'),[
      {b:'Zaman',v:function(r){return zaman(r.created_at)}},
      {b:'IP',v:function(r){return r.ip}},
      {b:'Kullanıcı',s:'ad-eposta',v:function(r){return r.email||(r.user_id==null?'—':'#'+r.user_id)}},
      {b:'Sebep',s:'ad-uzun',v:function(r){return r.reason||'—'}},
      {b:'Yasaklayan',s:'ad-eposta',v:function(r){return r.actor_email||(r.actor_id==null?'—':'#'+r.actor_id)}},
      {b:'İşlem',v:function(r){return ikiTik('Kaldır','IP yasağını kaldır: '+r.ip,function(b,bitir){
        istek('/app/admin/'+encodeURIComponent(r.id)+'/ipban-sil','POST',{}).then(function(j){
          bitir();
          if(j._s===200||(j._s===404&&j.error==='not_found')){satirSil(b.closest('tr'),b);bildir('IP yasağı kaldırıldı: {ip}','ok',{ip:r.ip});return}
          if(j._s===503&&j.error==='not_ready'){bildir('IP yasak tablosu henüz yok (veritabanı göçü 0024).','uyari');return}
          genelHata(j);
        });
      },{baslik:'IP yasağı kaldırılsın mı?',metin:'IP: '+r.ip,tamam:'Kaldır'})}}
    ],liste,'IP yasağı yok.');
  }

  /* İki tıkla çalışan düğme (formSilDugme ile aynı davranış): ilk tık "Emin misin?", ikinci tık isle(b,bitir). Faz 4: süre sınırı yok (WCAG 2.2.1); odak düğmeden çıkınca eski haline döner.
     Faz 6: o {baslik,metin,tamam,tehlike} verilirse ve kit dialogu varsa onay dialogla sorulur (Vazgeç/Esc/zemin: işlem yok, odak düğmeye); iki tık yedek kalır */
  function ikiTik(metin,etiket,isle,o){
    var b=el('button','btn btn-cizgi btn-kucuk',metin);b.type='button';b.setAttribute('aria-label',etiket);b.setAttribute('data-odak-anahtar',etiket);
    if(o&&(o.tehlike||o.tamam==='Kaldır'))b.setAttribute('data-ck-perf-disla','');
    function geri(){b.removeAttribute('data-onay');b.textContent=metin;b.setAttribute('aria-label',etiket)}
    b.addEventListener('blur',function(){if(b.hasAttribute('data-onay'))geri()});
    b.addEventListener('click',function(){
      if(bosMu(b))return;
      if(o&&onayVar()){onaySor(b,o,function(){isle(b,mesgul(b,'İşleniyor…'))});return}
      if(!b.hasAttribute('data-onay')){b.setAttribute('data-onay','');b.textContent='Emin misin?';b.setAttribute('aria-label','Emin misin? '+etiket+' için yeniden bas.');return}
      geri();isle(b,mesgul(b,'İşleniyor…'));
    });
    return b;
  }

  /* ---- kullanıcılar ---- */
  /* 01.12 e-posta hücresi: rozetler (Yönetici / Doğrulanmadı / Kapalı) + son doğrulama ve şifre yenileme e-postasının sonucu;
     altta doğrulamayı yeniden gönder, şifre yenileme e-postası, hesabı kapat/aç, IP yasakla ve Sil */
  /* doğrulayıcı K13: yönetim ekranı içeridir; sunucunun e-posta hata ayrıntısı (SMTP/Gmail nedeni) teşhis için düz metin olarak, 200 karakterde kesilerek gösterilir */
  function postaSatir(ad,m){return 'Son '+ad+' e-postası: '+(m.ok?'gönderildi':'GÖNDERİLEMEDİ')+' · '+zaman(m.at)+(m.ok?'':' · Kod: mail_failed'+(m.error?' · Ayrıntı: '+String(m.error).slice(0,200):''))}
  function postaDurum(u){
    var m=u.last_mail;
    if(!m)return u.email_verified===false?'Doğrulama e-postası kaydı yok':'';
    return postaSatir('doğrulama',m);
  }
  function epostaHucre(u){
    var w=el('div','ad-hucre'),ust=el('div');ust.appendChild(el('span',null,u.email));
    if(u.admin)ust.appendChild(el('span','rozet rozet-bilgi ad-rozet','Yönetici'));
    if(u.email_verified===false)ust.appendChild(el('span','rozet rozet-uyari ad-rozet','Doğrulanmadı'));
    if(u.disabled_at)ust.appendChild(el('span','rozet rozet-notr ad-rozet','Kapalı'));
    w.appendChild(ust);
    var dt=postaDurum(u);if(dt)w.appendChild(el('span',u.last_mail&&!u.last_mail.ok?'ad-posta ad-posta-hata':'ad-posta',dt));
    var rm=u.last_reset_mail;if(rm)w.appendChild(el('span',rm.ok?'ad-posta':'ad-posta ad-posta-hata',postaSatir('şifre yenileme',rm)));
    if(u.disabled_at)w.appendChild(el('span','ad-posta ad-posta-hata','Hesap kapalı · '+zaman(u.disabled_at)+' · giriş yapamaz'));
    var is=el('div','ad-islem');
    if(u.email_verified===false){
      var g=el('button','btn btn-cizgi btn-kucuk','Doğrulamayı yeniden gönder');g.type='button';g.setAttribute('aria-label','Doğrulama e-postasını yeniden gönder: '+u.email);g.setAttribute('data-odak-anahtar','dogrulama:'+u.id);
      g.addEventListener('click',function(){if(!bosMu(g))dogrulamaGonder(u.id,g)});is.appendChild(g);
    }
    if(!u.disabled_at)is.appendChild(ikiTik('Şifre yenileme e-postası gönder','Şifre yenileme e-postası gönder: '+u.email,function(b,bitir){sifreGonder(u.id,bitir)},
      {baslik:'Şifre yenileme e-postası gönderilsin mi?',metin:u.email,tamam:'Gönder'}));
    if(u.disabled_at)is.appendChild(ikiTik('Hesabı aç','Hesabı aç: '+u.email,function(b,bitir){hesapDurum(u.id,'enable',bitir)},
      {baslik:'Hesap açılsın mı?',metin:u.email,tamam:'Hesabı aç'}));
    else if(!u.admin)is.appendChild(ikiTik('Hesabı kapat','Hesabı kapat: '+u.email,function(b,bitir){hesapDurum(u.id,'disable',bitir)},
      {baslik:'Hesap kapatılsın mı?',metin:u.email+'. Açık oturumları sonlanır ve giriş yapamaz; veriler durur.',tamam:'Hesabı kapat',tehlike:true}));
    is.appendChild(ikiTik('IP yasakla','IP yasakla: '+u.email,function(b,bitir){ipYasakla(u.id,bitir)},
      {baslik:'IP yasaklansın mı?',metin:u.email+'. Bu kullanıcının son IP adresinden giriş, kayıt ve üretim engellenir.',tamam:'IP yasakla',tehlike:true}));
    if(!u.admin)is.appendChild(ikiTik('Sil','Hesabı sil: '+u.email,function(b,bitir){hesapSil(u.id,b,bitir)},
      {baslik:'Hesap silinsin mi?',metin:u.email+'. Bu işlem geri alınamaz.',tamam:'Sil',tehlike:true}));
    w.appendChild(is);
    return w;
  }
  function simdi(){var x=new Date();function p(n){return (n<10?'0':'')+n}return x.getUTCFullYear()+'-'+p(x.getUTCMonth()+1)+'-'+p(x.getUTCDate())+' '+p(x.getUTCHours())+':'+p(x.getUTCMinutes())+':'+p(x.getUTCSeconds())}
  function dogrulamaGonder(id,b){
    var u=kullanicilar[id],bitir=mesgul(b,'Gönderiliyor…');
    istek('/app/admin/'+encodeURIComponent(id)+'/verify-resend','POST',{}).then(function(j){
      bitir();
      if(j._s===200&&j.already){if(u){u.email_verified=true;yenidenCiz()}bildir('{e} zaten doğrulanmış.','ok',{e:u?u.email:'#'+id});return}
      if(j._s===200){if(u){u.last_mail={ok:true,at:simdi()};yenidenCiz()}
        bildir(j.pending_email?'Doğrulama e-postası bekleyen yeni adrese gönderildi ({e}).':'Doğrulama e-postası gönderildi: {e}. Gelmediyse spam klasörüne baktırın.','ok',{e:u?u.email:'#'+id});return}
      if(j._s===502&&j.error==='mail_failed'){if(u){u.last_mail={ok:false,at:simdi(),error:j.detail||''};yenidenCiz()}
        bildir('E-posta gönderilemedi. (Kod: mail_failed)','uyari');return}
      if(j._s===503&&j.error==='mail'){bildir(HATA.mail,'uyari');return}
      if(j._s===503&&j.error==='not_ready'){bildir('E-posta doğrulama sütunları henüz yok (veritabanı göçü 0023).','uyari');return}
      if(j._s===404&&j.error==='not_found'){bildir(HATA.not_found,'uyari');return}
      genelHata(j);
    });
  }
  function sifreGonder(id,bitir){
    var u=kullanicilar[id];
    istek('/app/admin/'+encodeURIComponent(id)+'/reset-send','POST',{}).then(function(j){
      bitir();
      if(j._s===200){if(u){u.last_reset_mail={ok:true,at:simdi()};yenidenCiz()}
        bildir('Şifre yenileme e-postası gönderildi: {e}. Bağlantı 1 saat geçerli; gelmediyse spam klasörüne baktırın.','ok',{e:u?u.email:'#'+id});return}
      if(j._s===502&&j.error==='mail_failed'){if(u){u.last_reset_mail={ok:false,at:simdi(),error:j.detail||''};yenidenCiz()}
        bildir('E-posta gönderilemedi. (Kod: mail_failed)','uyari');return}
      if(j._s===503&&j.error==='mail'){bildir(HATA.mail,'uyari');return}
      if(j._s===400||(j._s===404&&j.error==='not_found')){bildir(HATA[j.error]||('Gönderilemedi (Kod: '+kod(j)+').'),'uyari');return}
      genelHata(j);
    });
  }
  function hesapDurum(id,ne,bitir){
    var u=kullanicilar[id],kapat=ne==='disable';
    istek('/app/admin/'+encodeURIComponent(id)+'/'+ne,'POST',{}).then(function(j){
      bitir();
      if(j._s===200){if(u){if(kapat)u.disabled_at=j.disabled_at||simdi();else delete u.disabled_at;yenidenCiz()}
        bildir(kapat?'Hesap kapatıldı: {e}. Açık oturumları sonlandırıldı, giriş yapamaz; veriler duruyor. IP de engellensin istersen "IP yasakla"ya bas.':'Hesap açıldı: {e}. Kullanıcı yeniden giriş yapabilir.','ok',{e:u?u.email:'#'+id});return}
      if(j._s===400||(j._s===404&&j.error==='not_found')){bildir(HATA[j.error]||('İşlem yapılamadı (Kod: '+kod(j)+').'),'uyari');return}
      if(j._s===503&&j.error==='not_ready'){bildir('Hesap kapatma sütunu henüz yok (veritabanı göçü 0025).','uyari');return}
      genelHata(j);
    });
  }
  function ipYasakla(id,bitir){
    var u=kullanicilar[id];
    istek('/app/admin/'+encodeURIComponent(id)+'/ipban','POST',{}).then(function(j){
      bitir();
      if(j._s===200){delete yuklendi.ozet;bildir('IP yasaklandı: {ip} ({e}). Bu adresten giriş, kayıt ve üretim artık engelli; Özet sekmesindeki IP yasakları listesinden kaldırılabilir.','ok',{ip:j.ban&&j.ban.ip||'',e:u?u.email:'#'+id});return}
      if(j._s===400||(j._s===404&&j.error==='not_found')){bildir(HATA[j.error]||('Yasaklanamadı (Kod: '+kod(j)+').'),'uyari');return}
      if(j._s===503&&j.error==='not_ready'){bildir('IP yasak tablosu henüz yok (veritabanı göçü 0024).','uyari');return}
      genelHata(j);
    });
  }
  function hesapSil(id,b,bitir){
    var u=kullanicilar[id];
    istek('/app/admin/'+encodeURIComponent(id)+'/delete','POST',{}).then(function(j){
      bitir();
      if(j._s===200||(j._s===404&&j.error==='not_found')){
        delete kullanicilar[id];delete onbellek[id];satirSil(b.closest('tr'),b);delete yuklendi.ozet;
        bildir(j._s===200?'Hesap silindi: {e}':'Hesap bulunamadı; zaten silinmiş olabilir.',j._s===200?'ok':'uyari',{e:u?u.email:'#'+id});return}
      if(j._s===400){bildir(HATA[j.error]||('Silinemedi (Kod: '+kod(j)+').'),'uyari');return}
      if(j._s===503&&j.error==='not_ready'){bildir('Hesap şu an silinemedi (Kod: not_ready).','uyari');return}
      genelHata(j);
    });
  }
  function hucre(metin,dugme,sinif){var w=el('div','ad-hucre'+(sinif?' '+sinif:''));w.appendChild(el('span',null,metin));w.appendChild(dugme);return w}
  /* inceleme UX #10: tek ad "Kısa video ve görsel" (Berkay "kısa video" diyor); seçici, sütun, günlük ve bildirim aynı */
  var TUR_K={vg:'video_gorsel',lb:'linkedin_blog'},TUR_AD={vg:'Kısa video ve görsel',lb:'LinkedIn ve blog'};
  /* inceleme UX #2: hak hücreleri dar (ad-hucre-hak, 160 px): 1280 px'te iki hak sütunu ve "Hak ekle" kaydırmasız görünür */
  function hakHucre(u,tur){
    var k=TUR_K[tur],m=kotaU(u,k);if(u.yonetici)return m;
    var b=el('button','btn btn-cizgi btn-kucuk','Hak ekle');b.type='button';b.setAttribute('aria-label','Hak ekle: '+u.email+' — '+TUR_AD[tur]);
    b.setAttribute('data-hak-ac',String(u.id));b.setAttribute('data-hak-tur',tur);b.addEventListener('click',function(){hakAc(u.id,tur,b)});return hucre(m,b,'ad-hucre-hak');
  }
  var KOL_KULLANICI=[
    {b:'E-posta',s:'ad-eposta',v:epostaHucre},
    {b:'Ad',v:function(u){return u.name||'—'}},
    /* düğmeler ilgili hücrede: geniş tabloda en sağdaki sütun kaydırma alanının dışında kalıp görünmüyordu */
    {b:'Plan',v:function(u){var b=el('button','btn btn-cizgi btn-kucuk','Planı değiştir');b.type='button';b.setAttribute('aria-label','Planı değiştir: '+u.email);b.setAttribute('data-plan-ac',String(u.id));b.addEventListener('click',function(){planAc(u.id,b)});return hucre(planMetin(u),b)}},
    /* 23.12 "Hak ekle": hücre metni + düğme (yönetici satırında düğme yok: sınırsız); kısa video önce (en çok istenen) */
    {b:'Kısa video ve görsel (ay)',s:'ad-sayi',v:function(u){return hakHucre(u,'vg')}},
    {b:'LinkedIn ve blog (ay)',s:'ad-sayi',v:function(u){return hakHucre(u,'lb')}},
    {b:'Seslendirme',s:'ad-sayi',v:function(u){if(u.yonetici)return sesMetin(u);var e=el('button','btn btn-cizgi btn-kucuk','Ek hak ver');e.type='button';e.setAttribute('aria-label','Ek seslendirme hakkı ver: '+u.email);e.setAttribute('data-ses-ac',String(u.id));e.addEventListener('click',function(){sesAc(u.id,e)});return hucre(sesMetin(u),e)}},
    {b:'Taslak',s:'ad-sayi',v:function(u){return sayi(u.drafts)}},
    /* A14: cms {sites,aktif,duraklatildi,hata} (kaldırılanlar hariç); alan yoksa ya da site yoksa boş */
    {b:'Blog sitesi',s:'ad-sayi',v:function(u){var c=u.cms;if(!c||!(Number(c.sites)>0))return '';
      var t='CMS '+sayi(c.sites);if(Number(c.duraklatildi)>0)t+=' · '+sayi(c.duraklatildi)+' duraklatıldı';if(Number(c.hata)>0)t+=' · '+sayi(c.hata)+' hata';return t}},
    {b:'Kayıt',v:function(u){return zaman(u.created_at)}},
    {b:'Son oturum',v:function(u){return zaman(u.last_login)}}
  ];
  /* Faz 12 B2: satır önbelleği {imza,tr}; imza satırda görünen alanlardan. İmza aynıysa eski tr (dinleyicili Plan/Ses hücreleri dahil) yeniden kullanılır.
     Plan atanınca ve silinince o satırın kaydı atılır; ilk yüklemede (ekle=false) tümü. Silinmiş kullanıcı bekleyen parçada atlanır. */
  var onbellek={};
  function imza(u){return JSON.stringify([u.email,u.name,u.admin,u.yonetici,u.email_verified,u.disabled_at,u.last_mail,u.last_reset_mail,u.plan,u.limits,u.month,u.ek,u.ses,u.drafts,u.cms,u.created_at,u.last_login])}
  function kullaniciSatir(u,y){
    if(!kullanicilar[u.id])return null;
    var m=imza(u),o=onbellek[u.id];if(o&&o.imza===m)return o.tr;
    y.n++;var tr=satirYap(KOL_KULLANICI,u);tr.__uid=u.id;onbellek[u.id]={imza:m,tr:tr};return tr;
  }
  /* yeniden çizim tbody'yi yerinde günceller (değişmeyen satırlar aynı düğüm); tbody yoksa ya da liste boşsa tablo baştan kurulur */
  function kullaniciTablo(l,ekle){
    var k=$('#ad-kullanicilar'),tb=govde.kullanici;
    if(ekle&&tb){parcaBasla('kullanici',tb,KOL_KULLANICI,l,true,kullaniciSatir);return tb}
    parcaSil('kullanici');
    if(l.length&&tb&&k.contains(tb)){yerinde(tb,l);return tb}
    tb=tablo(k,KOL_KULLANICI,l,'Henüz hesap yok.',true);
    if(tb)parcaBasla('kullanici',tb,KOL_KULLANICI,l,false,kullaniciSatir);else parcaBitti('kullanici');
    return tb;
  }
  /* yerinde: satır sırası kurulur; imzası aynı satır yerinde kalır (yerleşim yok), değişen satır yeni tr ile yer değiştirir, artanlar sondan kalkar.
     Önbellek isabetinde iş yalnız imza karşılaştırması olduğundan eşzamanlıdır; böylece koru() odağı aynı düğümde bulur. */
  function yerinde(tb,l){
    var y={n:0},k=0;
    l.forEach(function(u){var r=kullaniciSatir(u,y);if(!r)return;var c=tb.children[k];if(c!==r)tb.insertBefore(r,c||null);k++});
    while(tb.children.length>k)tb.lastElementChild.remove();
    tb.setAttribute('data-yeni-satir',String(y.n));
  }
  function kullaniciCiz(liste,ekle){
    liste.forEach(function(u){kullanicilar[u.id]=u});
    if(!(ekle&&govde.kullanici)){onbellek={};govde.kullanici=null;ekle=false}
    govde.kullanici=kullaniciTablo(liste,ekle);
  }
  function yenidenCiz(){var l=Object.keys(kullanicilar).map(function(k){return kullanicilar[k]}).sort(function(a,b){return b.id-a.id}),k=$('#ad-kullanicilar');govde.kullanici=koru(k,function(){return koruCiz(k,function(){return kullaniciTablo(l,false)})})}

  /* ---- Faz 11: plan / ek hak diyaloğu ----
     Yeni işaretleme: form #dlg-plan / #dlg-ses (<dialog class="ck-modal ck-diyalog adm-dlg">) içinde; açma/kapama window.ckDiyalog ile
     (çağrı anında aranır; panel.js async). Yoksa yerel yedek: showModal, cancel→kapat, [data-ck-modal-kapat], basması zeminde başlayan
     zemin tıklaması; kapanınca odak tetikleyene ya da aynı kullanıcının yeni düğmesine. Eski işaretleme (diyalog yok): gizli form + Vazgeç + Esc. */
  function dgYerelBagla(dlg){
    if(dlg.__admDg)return;dlg.__admDg=1;var bas=null;
    dlg.addEventListener('pointerdown',function(e){bas=e.target});
    dlg.addEventListener('click',function(e){
      var zemin=e.target===dlg&&bas===dlg;bas=null;if(!dlg.__admYerel)return;
      var k=e.target.closest&&e.target.closest('[data-ck-modal-kapat]');
      if((k&&dlg.contains(k))||zemin)dlg.close('iptal');
    });
    dlg.addEventListener('close',function(){var s=dlg.__admYerel;if(!s)return;dlg.__admYerel=null;
      var O=window.ckOdak;if(O&&typeof O.geriVer==='function')O.geriVer(s.tetik,s.adaylar);
      else odakVer([s.tetik&&s.tetik.isConnected?s.tetik:null].concat(s.adaylar));
      if(s.kapaninca)s.kapaninca(dlg.returnValue)});
  }
  function dgAc(dlg,o){
    var D=window.ckDiyalog;if(D&&typeof D.ac==='function')return D.ac(dlg,o);
    dgYerelBagla(dlg);dlg.__admYerel=o;if(!dlg.open)dlg.showModal();return dlg;
  }
  function dgKapat(dlg,v){var D=window.ckDiyalog;if(D&&typeof D.kapat==='function'&&dlg.__ckDg){D.kapat(dlg,v);return}if(dlg.open)dlg.close(v||'')}
  function dgBul(form,id){var x=$(id)||(form&&form.closest('dialog'));return x&&typeof x.showModal==='function'?x:null}

  /* ---- plan formu ---- */
  var f=$('#f-plan'),sec=$('#plan-sec'),lb=$('#plan-lb'),vg=$('#plan-vg'),ph=$('#plan-hata'),dPlan=dgBul(f,'#dlg-plan');
  function planAcik(){return dPlan?dPlan.open:!f.hidden}
  function entGoster(){var e=sec.value==='enterprise';$$('[data-ent]',f).forEach(function(x){x.hidden=!e})}
  var planDon=null;
  function planAc(id,tetik){
    var u=kullanicilar[id];if(!u)return;secili=id;planDon=tetik||null;sesKapat(false);hakKapat(false);
    $('#plan-kim').textContent=u.email;
    sec.value=PLAN_AD[u.plan]?u.plan:'basic';
    var l=u.limits||{};lb.value=u.plan==='enterprise'&&l.linkedin_blog?l.linkedin_blog:'';vg.value=u.plan==='enterprise'&&l.video_gorsel?l.video_gorsel:'';
    ph.textContent='';entGoster();
    if(dPlan){dgAc(dPlan,{tetik:planDon,adaylar:['[data-plan-ac="'+id+'"]'],kapaninca:function(){if(secili===id){secili=null;planDon=null}ph.textContent=''}});return}
    f.hidden=false;$('#plan-baslik').focus();
  }
  /* odak: tetikleyen düğmeye; tablo yeniden çizildiyse aynı kullanıcının yeni "Planı değiştir" düğmesine, yoksa h1'e */
  function planKapat(odak){if(dPlan){dgKapat(dPlan,odak?'tamam':'iptal');return}
    var id=secili;f.hidden=true;secili=null;ph.textContent='';if(odak)odakVer([planDon&&d.contains(planDon)?planDon:null,id!=null?'[data-plan-ac="'+id+'"]':null]);planDon=null}
  sec.addEventListener('change',entGoster);
  if(!dPlan){
    $('#plan-vazgec').addEventListener('click',function(){planKapat(true)});
    f.addEventListener('keydown',function(e){if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();planKapat(true)}});
  }
  f.addEventListener('submit',function(e){
    e.preventDefault();
    var b=$('button[type="submit"]',f);if(bosMu(b)||secili==null)return;
    var g={plan:sec.value};
    if(g.plan==='enterprise'){
      var a=Number(lb.value),v=Number(vg.value),okA=Number.isInteger(a)&&a>=1&&a<=100000,okV=Number.isInteger(v)&&v>=1&&v<=100000;
      if(!okA||!okV){ph.textContent=HATA.bad_limits;(okA?vg:lb).focus();return}
      g.limits={linkedin_blog:a,video_gorsel:v};
    }
    ph.textContent='';
    var bitir=mesgul(b,'Kaydediliyor…'),id=secili;
    istek('/app/admin/'+encodeURIComponent(id)+'/plan','POST',g).then(function(j){
      bitir();
      if(j._s===200){
        var u=kullanicilar[id];delete onbellek[id];if(u){u.plan=j.plan;u.plan_limits=j.plan_limits;u.limits=j.limits;
          /* seslendirme aylık hakkı plana bağlı (demo bittiyse 0) */
          if(u.ses&&j.limits)u.ses.limit_month=j.limits.trial_ended?0:(Number(j.limits.seslendirme)||0)}
        yenidenCiz();planKapat(true);delete yuklendi.ozet;
        bildir('Plan güncellendi: {e} → {p}.','ok',{e:u?u.email:'#'+id,p:PLAN_AD[j.plan]||j.plan});
        return;
      }
      if(j._s===400||(j._s===404&&j.error==='not_found')){ph.textContent=HATA[j.error]||('Kaydedilemedi (Kod: '+kod(j)+').');return}
      if(j._s===503&&j.error==='not_ready'){ph.textContent='Plan sütunları henüz yok (veritabanı göçü uygulanmalı).';return}
      genelHata(j);
    });
  });

  /* ---- 27.11 ek seslendirme hakkı formu: POST /app/admin/:id/ses-ek {n} (1..60) ---- */
  var fs=$('#f-ses'),sn=$('#ses-n'),sh=$('#ses-hata'),sesId=null,sesDon=null,dSes=dgBul(fs,'#dlg-ses');
  (function(b){if(b&&b.classList.contains('btn-ana')){b.classList.remove('btn-ana');b.classList.add('btn-cizgi')}})($('button[type="submit"]',fs));
  (function(b){if(b)b.setAttribute('data-birincil','')})($('button[type="submit"]',f));
  function sesN(){var n=Number(sn.value);return sn.value!==''&&Number.isInteger(n)&&n>=1&&n<=60?n:null}
  function sesNot(){var n=sesN();$('#ses-not').textContent=n?'Bu kullanıcıya '+n+' ek seslendirme hakkı eklenecek (ücretli ek paket: 6 hak = 299 TL / 7 $).':HATA.bad_n}
  function sesAc(id,tetik){
    var u=kullanicilar[id];if(!u)return;
    if(planAcik())planKapat(false);
    hakKapat(false);
    sesId=id;sesDon=tetik||null;
    $('#ses-kim').textContent=u.email;sn.value='6';sh.textContent='';sesNot();
    if(dSes){dgAc(dSes,{tetik:sesDon,adaylar:['[data-ses-ac="'+id+'"]'],kapaninca:function(){if(sesId===id){sesId=null;sesDon=null}sh.textContent=''}});return}
    fs.hidden=false;$('#ses-baslik').focus();
  }
  /* odak: kapanınca tetikleyen düğmeye; tablo yeniden çizildiyse aynı kullanıcının yeni düğmesine */
  function sesKapat(odak){
    if(dSes){if(dSes.open)dgKapat(dSes,odak?'tamam':'iptal');return}
    if(fs.hidden)return;
    var id=sesId;fs.hidden=true;sesId=null;sh.textContent='';
    if(odak)odakVer([sesDon&&d.contains(sesDon)?sesDon:null,'[data-ses-ac="'+id+'"]']);
    sesDon=null;
  }
  sn.addEventListener('input',sesNot);
  $$('[data-ses-n]',fs).forEach(function(b){b.addEventListener('click',function(){sn.value=b.getAttribute('data-ses-n');sh.textContent='';sesNot();sn.focus()})});
  if(!dSes){
    $('#ses-vazgec').addEventListener('click',function(){sesKapat(true)});
    fs.addEventListener('keydown',function(e){if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();sesKapat(true)}});
  }
  fs.addEventListener('submit',function(e){
    e.preventDefault();
    var b=$('button[type="submit"]',fs);if(bosMu(b)||sesId==null)return;
    var n=sesN();if(!n){sh.textContent=HATA.bad_n;sn.focus();return}
    sh.textContent='';
    var bitir=mesgul(b,'Ekleniyor…'),id=sesId;
    istek('/app/admin/'+encodeURIComponent(id)+'/ses-ek','POST',{n:n}).then(function(j){
      bitir();
      if(j._s===200){
        var u=kullanicilar[id],s=j.ses||{};
        if(u)u.ses={used_month:s.used_month||0,extra:s.extra||0,limit_month:s.plan||0};
        yenidenCiz();sesKapat(true);delete yuklendi.ozet;
        bildir('Ek hak eklendi: {e} (+{n}, toplam ek {t})','ok',{e:u?u.email:'#'+id,n:String(n),t:String(s.extra||0)});
        return;
      }
      if(j._s===400||(j._s===404&&j.error==='not_found')){sh.textContent=HATA[j.error]||('Eklenemedi (Kod: '+kod(j)+').');return}
      if(j._s===503&&j.error==='not_ready'){sh.textContent='Seslendirme sayacı tablosu (gen_usage) henüz yok.';return}
      genelHata(j);
    });
  });

  /* ---- 23.12 ek hak formu: POST /app/admin/:id/hak-ek {tur vg|lb, n 1..1000}; plan hakkı bitince bu bakiyeden düşer, ay dönümünde silinmez.
     Sıfırlama POST /app/admin/:id/hak-ek-sifirla {tur}: iki basış ("Emin misin?"), süre sınırı yok, odak gidince geri döner. ---- */
  var HAK_HATA={bad_tur:'Geçersiz hak türü.',bad_n:'1 ile 1000 arasında tam sayı gir (toplam ek bakiye en çok 100.000).',not_found:HATA.not_found};
  var fh=$('#f-hak'),hn=$('#hak-n'),hh=$('#hak-hata'),hTur=$('#hak-tur'),hSif=$('#hak-sifir'),hakId=null,hakDon=null,dHak=dgBul(fh,'#dlg-hak');
  function hakTurAl(){var x=hTur&&$('[role="radio"][aria-checked="true"]',hTur);return x&&TUR_K[x.getAttribute('data-deger')]?x.getAttribute('data-deger'):'vg'}
  function hakTurSec(tur){if(!hTur)return;if(typeof hTur.ckSec==='function'){hTur.ckSec(tur);return}
    $$('[role="radio"]',hTur).forEach(function(r){var on=r.getAttribute('data-deger')===tur;r.setAttribute('aria-checked',on?'true':'false');r.tabIndex=on?0:-1})}
  function hakN(){var n=Number(hn.value);return hn.value!==''&&Number.isInteger(n)&&n>=1&&n<=1000?n:null}
  /* inceleme UX #9: canlı not (#hak-not, aria-live) yazarken her tuşta değil, girdi durunca (400 ms) bir kez; geçersizken
     girdi aria-invalid, hata #hak-hata (aria-describedby'da). Onay ikinci basış durumu da canlı nota yazılır. */
  var hakNotZ=0;
  function hakNotYaz(hemen){
    clearTimeout(hakNotZ);
    var yaz=function(){var tur=hakTurAl(),n=hakN();
      $('#hak-not').textContent=n?'Bu kullanıcıya '+sayi(n)+' ek '+TUR_AD[tur].toLocaleLowerCase('tr-TR')+' hakkı eklenecek. Plan hakkı bitince bunlardan düşer, ay dönümünde silinmez.':'';
      if(n){hn.removeAttribute('aria-invalid');if(hh.textContent===HAK_HATA.bad_n)hh.textContent=''}else{hn.setAttribute('aria-invalid','true');hh.textContent=HAK_HATA.bad_n}};
    if(hemen)yaz();else hakNotZ=setTimeout(yaz,400);
  }
  /* inceleme UX #3: deneme süresi bitmiş demo kullanıcıda ek hak plan değişene kadar kullanılamaz (sunucu trial_ended kilidi) → uyarı + Planı değiştir */
  function hakDurum(hemen){
    var u=kullanicilar[hakId];if(!u)return;var tur=hakTurAl(),k=TUR_K[tur],e=ekSay(u,k),bitti=!!(u.limits&&u.limits.trial_ended===true);
    $('#hak-durum').textContent='Bu ay '+kota(u.month&&u.month[k],u.limits&&u.limits[k])+' kullanıldı · ek bakiye '+sayi(e);
    var dn=$('#hak-deneme');if(dn)dn.hidden=!bitti;
    hakNotYaz(hemen!==false);
    $('#hak-sifir-k').hidden=!(e>0);sifGeri();
  }
  function sifGeri(){if(!hSif)return;hSif.removeAttribute('data-onay');hSif.textContent='Ek bakiyeyi sıfırla';hSif.setAttribute('aria-label','Ek bakiyeyi sıfırla: '+TUR_AD[hakTurAl()])}
  function hakAc(id,tur,tetik){
    var u=kullanicilar[id];if(!u||!fh)return;
    if(planAcik())planKapat(false);
    sesKapat(false);
    hakId=id;hakDon=tetik||null;
    $('#hak-kim').textContent=u.email;hn.value='10';hh.textContent='';hn.removeAttribute('aria-invalid');hakTurSec(TUR_K[tur]?tur:'vg');hakDurum();
    var aday=['[data-hak-ac="'+id+'"][data-hak-tur="'+tur+'"]','[data-hak-ac="'+id+'"]'];
    if(dHak){dgAc(dHak,{tetik:hakDon,adaylar:aday,kapaninca:function(){if(hakId===id){hakId=null;hakDon=null}hh.textContent='';sifGeri()}});return}
    fh.hidden=false;$('#hak-baslik').focus();
  }
  /* odak: kapanınca tetikleyen düğmeye; tablo yeniden çizildiyse aynı kullanıcı + türün yeni düğmesine */
  function hakKapat(odak){
    if(!fh)return;
    if(dHak){if(dHak.open)dgKapat(dHak,odak?'tamam':'iptal');return}
    if(fh.hidden)return;
    var id=hakId;fh.hidden=true;hakId=null;hh.textContent='';
    if(odak)odakVer([hakDon&&d.contains(hakDon)?hakDon:null,'[data-hak-ac="'+id+'"]']);
    hakDon=null;
  }
  /* başarı: satırın ek/ay alanları sunucu özetinden; satır önbelleği atılır, tablo yerinde yeniden çizilir */
  function hakIsle(id,j){
    var u=kullanicilar[id],h=j.hak||{};delete onbellek[id];
    /* demo'da sunucu used'ı deneme toplamıdır; satır "bu ay" gösterdiği için month yalnız demo dışı planlarda güncellenir (inceleme UX #11) */
    if(u){u.ek=u.ek||{};u.month=u.month||{};Object.keys(TUR_K).forEach(function(t){var x=h[TUR_K[t]];if(x){u.ek[TUR_K[t]]=Number(x.ek)||0;if(u.plan!=='demo')u.month[TUR_K[t]]=Number(x.used)||0}})}
    yenidenCiz();delete yuklendi.ozet;return u;
  }
  if(fh){
    hn.addEventListener('input',function(){hakDurum(false)});
    var hp=$('#hak-plan');if(hp)hp.addEventListener('click',function(){var id=hakId;if(id==null)return;hakKapat(false);planAc(id,$('[data-plan-ac="'+id+'"]'))});
    if(hTur){hTur.addEventListener('ck-secim',hakDurum);hTur.addEventListener('click',function(e){var r=e.target.closest&&e.target.closest('[role="radio"]');if(r&&typeof hTur.ckSec!=='function'){hakTurSec(r.getAttribute('data-deger'));hakDurum()}})}
    $$('[data-hak-n]',fh).forEach(function(b){b.addEventListener('click',function(){hn.value=b.getAttribute('data-hak-n');hakDurum();hn.focus()})});
    if(!dHak){
      $('#hak-vazgec').addEventListener('click',function(){hakKapat(true)});
      fh.addEventListener('keydown',function(e){if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();hakKapat(true)}});
    }
    fh.addEventListener('submit',function(e){
      e.preventDefault();
      var b=$('button[type="submit"]',fh);if(bosMu(b)||hakId==null)return;
      var n=hakN();if(!n){hakNotYaz(true);hn.focus();return}
      hh.textContent='';hn.removeAttribute('aria-invalid');
      var bitir=mesgul(b,'Ekleniyor…'),id=hakId,tur=hakTurAl();
      istek('/app/admin/'+encodeURIComponent(id)+'/hak-ek','POST',{tur:tur,n:n}).then(function(j){
        bitir();
        if(j._s===200){
          var u=hakIsle(id,j),x=(j.hak||{})[TUR_K[tur]]||{};hakKapat(true);
          bildir('Ek hak eklendi: {e} (+{n} {t}, toplam ek {k})','ok',{e:u?u.email:'#'+id,n:sayi(n),t:TUR_AD[tur].toLocaleLowerCase('tr-TR'),k:sayi(x.ek||0)});
          return;
        }
        if(j._s===400||(j._s===404&&j.error==='not_found')){hh.textContent=HAK_HATA[j.error]||('Eklenemedi (Kod: '+kod(j)+').');if(j.error==='bad_n')hn.focus();return}
        if(j._s===503&&j.error==='not_ready'){hh.textContent='Hak sayacı tablosu (gen_usage) henüz yok.';return}
        genelHata(j);
      });
    });
    if(hSif){
      hSif.addEventListener('blur',function(){if(hSif.hasAttribute('data-onay')){sifGeri();hakNotYaz(true)}});
      hSif.addEventListener('click',function(){
        if(bosMu(hSif)||hakId==null)return;
        var tur=hakTurAl();
        if(!hSif.hasAttribute('data-onay')){hSif.setAttribute('data-onay','');hSif.textContent='Emin misin?';hSif.setAttribute('aria-label','Emin misin? '+TUR_AD[tur]+' ek bakiyesini sıfırlamak için yeniden bas.');
          $('#hak-not').textContent=TUR_AD[tur]+' ek bakiyesini sıfırlamak için düğmeye yeniden bas.';return}
        sifGeri();
        var bitir=mesgul(hSif,'Sıfırlanıyor…'),id=hakId;
        istek('/app/admin/'+encodeURIComponent(id)+'/hak-ek-sifirla','POST',{tur:tur}).then(function(j){
          bitir();
          if(j._s===200){
            var u=hakIsle(id,j);if(j.already&&u){u.ek=u.ek||{};u.ek[TUR_K[tur]]=0}
            hakDurum();$('#hak-n').focus();
            bildir(j.already?'{e}: ek bakiye zaten 0.':'Ek bakiye sıfırlandı: {e} ({t}, önceki {k})','ok',{e:u?u.email:'#'+id,t:TUR_AD[tur].toLocaleLowerCase('tr-TR'),k:sayi(j.sifirlanan||0)});
            return;
          }
          if(j._s===400||(j._s===404&&j.error==='not_found')){hh.textContent=HAK_HATA[j.error]||('Sıfırlanamadı (Kod: '+kod(j)+').');return}
          if(j._s===503&&j.error==='not_ready'){hh.textContent='Hak sayacı tablosu (gen_usage) henüz yok.';return}
          genelHata(j);
        });
      });
    }
  }

  /* ---- formlar, taslaklar, kuyruk ---- */
  var KOL_FORM=[
    {b:'Zaman',v:function(r){return zaman(r.created_at)}},
    {b:'Site / sayfa',v:function(r){return r.site+(r.page?' '+r.page:'')}},
    {b:'Alanlar',s:'ad-uzun',v:function(r){return (Array.isArray(r.fields)?r.fields:[]).map(function(x){return Array.isArray(x)?String(x[0])+': '+String(x[1]):String(x)}).join('\n')||'—'}},
    {b:'IP (maskeli)',v:function(r){return r.ip||'—'}},
    {b:'E-posta gitti',v:function(r){return r.emailed?'Evet':'Hayır'}},
    {b:'İşlem',v:function(r){return formSilDugme(r)}}
  ];
  /* Tek form kaydını silme (KVKK talebi vb.): POST /app/admin/:id/submission-delete. Faz 6: kit dialogu varsa onay dialogla
     ("Form kaydı silinsin mi?"); yoksa iki tık: ilki "Emin misin?"e döner, ikincisi siler; odak düğmeden çıkarsa eski haline döner
     (süre sınırı yok, Faz 4). Silinen satır tablodan çıkar, odak sonraki satırın Sil düğmesine. */
  function formSilDugme(r){
    var b=el('button','btn btn-cizgi btn-kucuk','Sil');b.type='button';b.setAttribute('data-ck-perf-disla','');
    var etiket='Form kaydını sil: '+zaman(r.created_at)+' '+r.site;b.setAttribute('aria-label',etiket);
    function geri(){b.removeAttribute('data-onay');b.textContent='Sil';b.setAttribute('aria-label',etiket)}
    b.addEventListener('blur',function(){if(b.hasAttribute('data-onay'))geri()});
    b.addEventListener('click',function(){
      if(bosMu(b))return;
      if(onayVar()){onaySor(b,{baslik:'Form kaydı silinsin mi?',metin:'Bu işlem geri alınamaz.',tamam:'Sil',tehlike:true},sil);return}
      if(!b.hasAttribute('data-onay')){b.setAttribute('data-onay','');b.textContent='Emin misin?';b.setAttribute('aria-label','Emin misin? Silmek için yeniden bas.');return}
      geri();sil();
    });
    function sil(){
      var bitir=mesgul(b,'Siliniyor…');
      istek('/app/admin/'+encodeURIComponent(r.id)+'/submission-delete','POST',{}).then(function(j){
        bitir();
        if(j._s===200||(j._s===404&&j.error==='not_found')){
          satirSil(b.closest('tr'),b);delete yuklendi.ozet;
          bildir(j._s===200?'Form kaydı silindi.':'Kayıt bulunamadı; zaten silinmiş olabilir.',j._s===200?'ok':'uyari');return}
        if(j._s===503&&j.error==='not_ready'){bildir('Form kaydı şu an silinemedi (Kod: not_ready).','uyari');return}
        genelHata(j);
      });
    }
    return b;
  }
  var KOL_TASLAK=[
    {b:'Zaman',v:function(r){return zaman(r.created_at)}},
    {b:'Kullanıcı',s:'ad-eposta',v:function(r){return r.email}},
    {b:'Platform',v:function(r){return r.platform}},
    {b:'Konu',v:function(r){return r.topic||'—'}},
    {b:'Metin (başı)',s:'ad-uzun',v:function(r){return (r.body||'')+(r.len>280?'…':'')}},
    {b:'Uzunluk',s:'ad-sayi',v:function(r){return sayi(r.len)}}
  ];
  var KOL_IS=[
    {b:'No',s:'ad-sayi',v:function(r){return r.id}},
    {b:'Kullanıcı',s:'ad-eposta',v:function(r){return r.email}},
    {b:'Platform',v:function(r){return r.platform}},
    {b:'Kaynak',v:function(r){return r.kaynak==='aivideo'?'AI Video':'—'}},
    {b:'Durum',v:function(r){return DURUM[r.state]||r.state}},
    {b:'Zaman',v:function(r){return zaman(r.run_at)}},
    {b:'Deneme',s:'ad-sayi',v:function(r){return sayi(r.attempts)}},
    {b:'Sonraki deneme',v:function(r){return zaman(r.next_try_at)}},
    {b:'Metin (başı)',s:'ad-uzun',v:function(r){return r.body||'—'}},
    {b:'Son hata',s:'ad-uzun',v:function(r){return r.last_error||'—'}}
  ];
  var KOL_OLAY=[
    {b:'Zaman',v:function(r){return zaman(r.at)}},
    {b:'İş',s:'ad-sayi',v:function(r){return r.job_id}},
    {b:'Kim',v:function(r){return r.actor||'—'}},
    {b:'Geçiş',v:function(r){return (DURUM[r.from_state]||r.from_state||'—')+' → '+(DURUM[r.to_state]||r.to_state||'—')}},
    {b:'Not',s:'ad-uzun',v:function(r){return r.note||'—'}}
  ];
  var BOLUM={
    kullanici:{yol:'/app/admin/users',al:function(j,ekle){kullaniciCiz(j.users||[],ekle)}},
    form:{yol:'/app/admin/submissions',al:function(j,ekle){ciz('form','#ad-formlar',KOL_FORM,j.submissions||[],ekle,'Form gönderisi yok.')}},
    taslak:{yol:'/app/admin/drafts',al:function(j,ekle){ciz('taslak','#ad-taslaklar',KOL_TASLAK,j.drafts||[],ekle,'Taslak yok.')}},
    kuyruk:{yol:'/app/admin/jobs',al:function(j,ekle){ciz('kuyruk','#ad-isler',KOL_IS,j.jobs||[],ekle,'Yayın işi yok.');ciz('olay','#ad-olaylar',KOL_OLAY,j.events||[],ekle,'Olay yok.')}}
  };
  function ciz(ad,sec,kol,liste,ekle,bos){
    if(ekle&&govde[ad]){parcaBasla(ad,govde[ad],kol,liste,true);return}
    parcaSil(ad);govde[ad]=tablo($(sec),kol,liste,bos,true);
    if(govde[ad])parcaBasla(ad,govde[ad],kol,liste,false);else parcaBitti(ad);
  }

  /* ---- Faz 12 B1: parçalı çizim ----
     İlk 25 satır eşzamanlı; kalanlar 50'lik parçalar halinde requestIdleCallback(timeout 200), yoksa setTimeout(16) ile
     DocumentFragment olarak eklenir (parça başına tek yerleşim). cizNesil[ad] her yeni çizimde artar; eski işin parçası kendini bırakır.
     Sekme değişince (sekmeIste/sekmeAc) öteki bölümlerin bekleyen parçası iptal edilir; iş saklanır ve bölüm yeniden gösterilince
     kaldığı yerden sürer (tablo yarım kalmaz). "Daha fazla" aynı yoldan: bekleyen eski iş önce bitirilir, yeniler arkasına eklenir. */
  var ILK=25,PARCA=50,cizNesil={},is={},hedefSekme=null;
  function panelAd(ad){return ad==='olay'?'kuyruk':ad}
  function zamanla(f){var R=window.requestIdleCallback;return R?{i:R(f,{timeout:200})}:{t:setTimeout(f,16)}}
  function parcaIptal(ad){var j=is[ad];if(j&&j.z){if(j.z.i!=null)window.cancelIdleCallback(j.z.i);else clearTimeout(j.z.t);j.z=null}}
  function parcaSil(ad){parcaIptal(ad);delete is[ad];cizNesil[ad]=(cizNesil[ad]||0)+1}
  function parcaAdim(j,son){
    var bit=Math.min(j.l.length,son),fr=d.createDocumentFragment();
    for(;j.i<bit;j.i++){var r=j.yap?j.yap(j.l[j.i],j.y):satirYap(j.kol,j.l[j.i]);if(r)fr.appendChild(r)}
    if(fr.firstChild)j.tb.appendChild(fr);
  }
  function gecerli(j){return is[j.ad]===j&&j.g===cizNesil[j.ad]}
  function beklemeli(j){return hedefSekme!==null&&panelAd(j.ad)!==hedefSekme}
  function parcaSur(j){
    if(!gecerli(j)||j.z)return;
    if(j.i>=j.l.length){delete is[j.ad];parcaBitti(j.ad);return}
    if(beklemeli(j))return;
    j.z=zamanla(function(){j.z=null;if(!gecerli(j)||beklemeli(j))return;parcaAdim(j,j.i+PARCA);parcaSur(j)});
  }
  function parcaBasla(ad,tb,kol,l,ekle,yap){
    var o=is[ad];
    if(ekle&&o&&o.tb===tb){parcaIptal(ad);parcaAdim(o,Infinity)}
    cizNesil[ad]=(cizNesil[ad]||0)+1;
    var j=is[ad]={ad:ad,g:cizNesil[ad],tb:tb,kol:kol,l:l,i:0,yap:yap||null,y:{n:0},z:null};
    if(!beklemeli(j))parcaAdim(j,ILK);
    parcaSur(j);
  }
  /* bölüm yeniden görünür olunca: bekleyen işin ilk 25 satırı (çizilmediyse) hemen, kalanı boşta */
  function parcaDevam(a){Object.keys(is).forEach(function(k){var j=is[k];if(j&&panelAd(k)===a&&!j.z){if(j.i<ILK)parcaAdim(j,ILK);parcaSur(j)}})}
  function parcaDurdur(a){Object.keys(is).forEach(function(k){if(panelAd(k)!==a)parcaIptal(k)})}

  /* ---- Faz 12 B4: liste çizimi bitince kısa duyuru (yalnız sekme değişimi / filtre / "Daha fazla" sonrası; açılışta yok).
     Ortak window.ckDuyur (yalnız son metin); yoksa yerel iptal edilebilir bölge. Taslak/kuyruk duyurulmaz. */
  var DUYURU={kullanici:'{n} kullanıcı gösteriliyor.',form:'{n} mesaj gösteriliyor.'},duyurBekle={},yerelZ=0;
  function yerelDuyur(m){var r=$('#ad-duyuru');if(!r){r=el('p','sr');r.id='ad-duyuru';r.setAttribute('role','status');r.setAttribute('aria-live','polite');r.setAttribute('aria-atomic','true');d.body.appendChild(r)}
    clearTimeout(yerelZ);r.textContent='';if(m)yerelZ=setTimeout(function(){r.textContent=m},40)}
  yerelDuyur.iptal=function(){clearTimeout(yerelZ);var r=$('#ad-duyuru');if(r)r.textContent=''};
  function duyurucu(){return window.ckDuyur||yerelDuyur}
  function duyurIptal(){var D=duyurucu();if(D.iptal)D.iptal()}
  function sayiDuyur(ad){if(!DUYURU[ad])return;var tb=govde[ad],n=tb&&tb.isConnected?tb.children.length:0;duyurucu()(ceviri(DUYURU[ad],{n:n}))}
  function parcaBitti(ad){if(duyurBekle[ad]){duyurBekle[ad]=0;sayiDuyur(ad)}}
  function dahaAyarla(ad,next){sonraki[ad]=next||null;var b=$('[data-daha="'+ad+'"]');if(b)b.hidden=!next}
  /* Faz 11: sekme paneli veri/hata gelene kadar aria-busy=true; aynı bölüm için uçuşta ikinci ilk-yükleme isteği gönderilmez */
  var ucusta={};
  function mesgulPanel(ad,m){var pn=$('[data-sekme="'+ad+'"]');if(!pn)return;if(m)pn.setAttribute('aria-busy','true');else pn.removeAttribute('aria-busy')}
  function bolumYukle(ad,ekle,dugme){
    var B=BOLUM[ad];if(!B)return;
    if(!ekle){if(ucusta[ad])return;ucusta[ad]=1;mesgulPanel(ad,true)}
    var bitir=dugme?mesgul(dugme,'Yükleniyor…'):null;
    istek(B.yol+(ekle&&sonraki[ad]?'?before='+encodeURIComponent(sonraki[ad]):'')).then(function(j){
      if(bitir)bitir();if(!ekle){ucusta[ad]=0;mesgulPanel(ad,false)}
      if(j._s!==200){if(j._s===503&&j.error==='not_ready'){bildir('Bu bölümün tabloları henüz yok (Kod: not_ready).','uyari');return}cevapHata(j);return}
      yuklendi[ad]=true;B.al(j,ekle);dahaAyarla(ad,j.next);sekmeTaze(ad);
    });
  }
  $$('[data-daha]').forEach(function(b){b.addEventListener('click',function(){var a=b.getAttribute('data-daha');if(bosMu(b))return;if(DUYURU[a])duyurBekle[a]=1;bolumYukle(a,true,b)})});

  /* ---- sekmeler ---- */
  /* Faz 10 (C): seçili radio tarayıcıda anında değişir; bölümü gösterme + yükleme ckSekme.ertele ile tıklamanın boyamasından sonraya
     ertelenir (INP). Son seçilen kazanır (nesil sayacı). ckSekme yoksa yerel rAF + setTimeout(0) yedeği. Önbellek yok (imza null). */
  var sekmeNesil=0;
  function yuklu(ad){return ad==='ozet'?!!yuklendi.ozet:!!yuklendi[ad]}
  function sekmeGoster(a,ilk){
    hedefSekme=a;
    $$('[data-sekme]').forEach(function(x){x.hidden=x.getAttribute('data-sekme')!==a});
    bildir('');
    if(DUYURU[a]&&!ilk)duyurBekle[a]=1;
    if(a==='sohbet'){sohbetGoster();return}
    if(a==='maliyet'){maliyetGoster();return}
    if(a==='sahne'){sahneGoster();return}
    if(a==='ozet'&&!yuklendi.ozet)ozetYukle(false);
    else if(a!=='ozet'&&!yuklendi[a])bolumYukle(a,false,null);
    else{if(!ucusta[a])mesgulPanel(a,false);if(is[a])parcaDevam(a);else parcaBitti(a)}
  }
  /* Faz 12 B3: bölüm zaten yüklüyse ckSekme.ertele (aria-busy=true + önbellek) atlanır, yerel rAF yolu: panel hiç meşgul görünmez */
  function sekmeAc(ad,ilk){
    var g=++sekmeNesil,pn=$('[data-sekme="'+ad+'"]'),K=window.ckSekme;
    hedefSekme=ad;parcaDurdur(ad);
    function ciz(){if(g===sekmeNesil)sekmeGoster(ad,ilk===true)}
    if(K&&K.ertele&&pn&&!yuklu(ad)){K.ertele(pn,null,ciz);return}
    var rAF=window.requestAnimationFrame||function(f){return setTimeout(f,16)};
    rAF(function(){setTimeout(ciz,0)});
  }
  /* veri yenilenince bölümün ertelenmiş çizim önbelleği (varsa) atılır */
  function sekmeTaze(ad){var K=window.ckSekme,pn=$('[data-sekme="'+ad+'"]');if(K&&K.gecersiz&&pn)K.gecersiz(pn)}
  /* uzun açılış işini böler: tarayıcı arada boyama/girdi işler (scheduler.yield, yoksa setTimeout 0) */
  function sira(f){var S=window.scheduler;if(S&&typeof S.yield==='function')S.yield().then(f,f);else setTimeout(f,0)}
  /* Faz 11: radio anında değişir; hedef panel (henüz yüklenmediyse) hemen aria-busy olur, öteki panellerin bekleyen işareti kalkar;
     gösterme + yükleme ckErtele(120) ile — art arda ok tuşlarında yalnız son seçim istek atar (ckErtele çağrı anında aranır). */
  var sekmeErt=null;
  function sekmeIste(ad){
    hedefSekme=ad;parcaDurdur(ad);duyurIptal();
    $$('[data-sekme]').forEach(function(x){var a=x.getAttribute('data-sekme');if(a!==ad&&!ucusta[a])x.removeAttribute('aria-busy')});
    if(!yuklu(ad))mesgulPanel(ad,true);
    if(!sekmeErt){var E=window.ckErtele||function(fn,ms){var t,g=function(){var a=arguments;clearTimeout(t);t=setTimeout(function(){fn.apply(null,a)},ms||120)};g.iptal=function(){clearTimeout(t)};return g};
      sekmeErt=E(sekmeAc,120)}
    sekmeErt(ad);
  }
  $$('input[name="sekme"]').forEach(function(r){r.addEventListener('change',function(){if(r.checked)sekmeIste(r.value)})});
  /* Faz 9 B-3: admin liste filtresi (sekme seçimi) kit INP ölçüm hedefi: ilk seçili olmayan seçeneğin etiketi */
  (function(){var fr=$('input[name="sekme"]:not(:checked)');if(!fr)return;var lb=$('label[for="'+fr.id+'"]');(lb||fr).setAttribute('data-ck-perf','filtre')})();

  /* ---- Site sohbetleri: hesabın tüm sohbet botlarının konuşmaları (GET /gen/bot/konusmalar) + canlı cevap.
     Cevap/devir/durum mevcut uçlardan (/gen/bot/:id/konusma/:kid/…). Sekme açıkken liste ve açık konuşma 10 sn'de bir,
     başka sekmedeyken yalnız sekme rozeti 30 sn'de bir yenilenir; sayfa gizliyken istek atılmaz. Arka plan yoklamaları sessiz başarısız olur. */
  var SOHBET_HATA={kanal_kapali:'Bu botun bu kanalı kapalı ya da planın dışında; cevap gönderilemedi.',ig_pencere:'Instagram 24 saat penceresi kapandı; bu konuşmaya artık buradan yazılamaz.',
    ig_token:'Instagram bağlantısı geçersiz; sohbet botu sayfasından yeniden bağla.',deneme_bitti:'Deneme süresi bitti; cevap gönderilemedi.',
    hiz:'Çok hızlı gönderiyorsun. Biraz bekleyip yeniden dene.',not_found:'Konuşma bulunamadı; silinmiş olabilir.',not_ready:'Sohbet tabloları henüz hazır değil.',
    network:'Sunucuya ulaşılamadı. Bağlantını kontrol edip yeniden dene.'};
  var SISTEM={devir_acildi:'Konuşma ekibe devredildi',devralindi:'Ekip konuşmayı devraldı',devir_kapandi:'Bot yeniden açıldı',lead_alindi:'İletişim bilgisi bırakıldı'};
  var ROL={kullanici:'Ziyaretçi',bot:'Bot',insan:'Ekip'};
  var IG_ILETIM={token:'Instagram bağlantısı geçersiz',ig_token:'Instagram bağlantısı geçersiz',pencere:'24 saat penceresi kapalıydı',ig_fazla:'Tek seferde gönderilebilecek mesaj sınırı aşıldı'};
  /* nes: liste nesli (filtre değişince eski yanıt atılır); dnes: detay nesli; ducus: uçuştaki detay isteğinin nesli */
  var SH={l:[],devam:null,sayfa:0,sec:null,det:null,nes:0,ucus:0,dnes:0,ducus:0,gon:0,imza:'',dimza:'',taslak:{},botlar:null,rucus:0};
  function shAnahtar(k){return k.bot_id+'-'+k.id}
  function shAd(k){return k.ad||((k.kanal==='ig'?'Instagram kullanıcısı':'Ziyaretçi')+' #'+k.id)}
  function shYol(s){return '/gen/bot/'+encodeURIComponent(s.bot_id)+'/konusma/'+encodeURIComponent(s.id)}
  function shHataMetin(j){
    var k=j._s===0?'network':kod(j),m=SOHBET_HATA[k];
    if(!m&&j._s===400)m=j.neden==='uzun'?'Cevap en çok 1000 karakter olabilir.':j.neden==='bos'?'Önce bir cevap yaz.':'Geçersiz istek.';
    if(!m&&j._s===404)m=SOHBET_HATA.not_found;
    if(!m&&j._s===429)m=SOHBET_HATA.hiz;
    return (m||'İşlem tamamlanamadı. Biraz sonra yeniden dene.')+' (Kod: '+k+')';
  }
  /* oturum/yetki hataları ortak akıştan (oturum bitti, e-posta doğrulama, izin yok) */
  function shYetki(j){if(j._s===401||(j._s===403&&j.error!=='deneme_bitti')){genelHata(j);return true}return false}
  /* ozetsiz: yoklamanın 3'te 2'si ozet istemez (sunucu ozet sorgusunu atlar; D1 okuma bütçesi) */
  function shSorgu(ofset,ozetsiz){
    var q=[],f=$('#ad-sohbet-durum').value,b=$('#ad-sohbet-bot').value,k=$('#ad-sohbet-kanal').value;
    if(f)q.push('filtre='+encodeURIComponent(f));if(b)q.push('bot='+encodeURIComponent(b));if(k)q.push('kanal='+encodeURIComponent(k));
    if(ofset)q.push('ofset='+encodeURIComponent(ofset));else if(ozetsiz)q.push('ozet=0');
    return '/gen/bot/konusmalar'+(q.length?'?'+q.join('&'):'');
  }
  function rozetYaz(n){
    var r=$('#ad-sohbet-rozet');if(!r)return;
    r.textContent='';
    if(n>0){r.appendChild(d.createTextNode(n>99?'99+':String(n)));r.appendChild(el('span','sr',' cevap bekliyor'))}
    r.hidden=!(n>0);
  }
  function shBotAd(b){return b.site||b.ad||('Bot #'+b.bot_id)}
  function cipDurum(){var v=$('#ad-sohbet-bot').value;$$('.ad-sohbet-cip').forEach(function(c){c.setAttribute('aria-pressed',String(c.getAttribute('data-bot')===v))})}
  /* ozet yalnız ilk sayfada gelir ve filtreden bağımsızdır: rozet + site seçimi + site çipleri */
  function shOzet(o){
    if(!o||typeof o!=='object')return;
    rozetYaz(Number(o.bekleyen)||0);
    var bl=Array.isArray(o.botlar)?o.botlar:[],im=JSON.stringify(bl);
    if(im===SH.botlar)return;SH.botlar=im;
    var s=$('#ad-sohbet-bot'),v=s.value;
    while(s.options.length>1)s.remove(1);
    bl.forEach(function(b){var op=el('option',null,(b.ad||'Bot')+(b.site?' — '+b.site:'')+(b.plan_disi?' (plan dışı)':''));op.value=String(b.bot_id);s.appendChild(op)});
    s.value=v;if(s.value!==v)s.value='';
    var kap=$('#ad-sohbet-botlar');
    koru(kap,function(){
      kap.textContent='';
      bl.forEach(function(b){
        var n=Number(b.bekleyen)||0,c=el('button','ad-sohbet-cip');c.type='button';
        c.setAttribute('data-bot',String(b.bot_id));c.setAttribute('data-odak-anahtar','cip-'+b.bot_id);
        c.appendChild(el('span',null,shBotAd(b)));c.appendChild(el('span','rozet '+(n?'rozet-uyari':'rozet-notr'),String(n)));c.appendChild(el('span','sr',' cevap bekliyor'));
        var po=shPuanOrt(b);if(po){var py=el('span','ad-sohbet-puan-o','★ '+po);py.setAttribute('aria-hidden','true');c.appendChild(py);c.appendChild(el('span','sr',', ortalama puan '+po+'/5, '+(Number(b.puanlanan)||0)+' puan'))}
        c.addEventListener('click',function(){var s2=$('#ad-sohbet-bot'),id=String(b.bot_id);s2.value=s2.value===id?'':id;$('#ad-sohbet-durum').value='bekleyen';sohbetYukle('ilk')});
        kap.appendChild(c);
      });
    });
    kap.hidden=!bl.length;cipDurum();
  }
  /* ziyaretçi puanı (0035, widget X ekranı; 1–5): yoksa ya da göç öncesi null → rozet yok */
  function shPuan(k){var n=Math.round(Number(k&&k.puan));return n>=1&&n<=5?n:0}
  function shPuanRozet(k,uzun){
    var n=shPuan(k);if(!n)return null;
    var r=el('span','rozet rozet-notr ad-sohbet-puan'),y=el('span',null,uzun?'★ ':'★ '+n);y.setAttribute('aria-hidden','true');r.appendChild(y);
    r.appendChild(uzun?d.createTextNode('Ziyaretçi puanı: '+n+'/5'):el('span','sr',' Puan '+n+'/5'));
    return r;
  }
  /* ortalama puan: worker özet.botlar öğesinde puan_ort + puanlanan (göç öncesi null/0) → çipte; puan yoksa gösterilmez */
  function shPuanOrt(b){var x=Number(b.puan_ort),n=Number(b.puanlanan)||0;if(b.puan_ort==null||!(x>0)||!n)return '';
    x=Math.round(x*10)/10;return x.toLocaleString('tr-TR',{minimumFractionDigits:1,maximumFractionDigits:1})}
  function shRozetler(k,kap,uzun){
    if(k.bekleyen)kap.appendChild(el('span','rozet rozet-uyari','Cevap bekliyor'));
    if(k.devir)kap.appendChild(el('span','rozet rozet-bilgi','Devralındı'));
    if(k.durum==='cozuldu')kap.appendChild(el('span','rozet rozet-notr','Çözüldü'));
    if(k.okunmadi)kap.appendChild(el('span','rozet rozet-bilgi','Okunmadı'));
    if(k.lead)kap.appendChild(el('span','rozet rozet-ok','İletişim bıraktı'));
    var pr=shPuanRozet(k,uzun);if(pr)kap.appendChild(pr);
  }
  function shListeCiz(){
    var ul=$('#ad-sohbet-liste');
    koru(ul,function(){
      ul.textContent='';
      if(!SH.l.length){
        var f=$('#ad-sohbet-durum').value;
        ul.appendChild(el('li','ad-bos',SH.botlar==='[]'?'Bu hesapta sohbet botu yok. Botlar Sohbet botu sayfasından kurulur.':f==='bekleyen'?'Cevap bekleyen konuşma yok.':f==='cozuldu'?'Çözülmüş konuşma yok.':'Henüz konuşma yok.'));
        return;
      }
      var fr=d.createDocumentFragment(),sa=SH.sec?shAnahtar(SH.sec):null;
      SH.l.forEach(function(k){
        var li=el('li'),b=el('button','ad-sohbet-satir'),a=shAnahtar(k),ust=el('span','ad-sohbet-ust');b.type='button';
        b.setAttribute('data-odak-anahtar','k-'+a);if(a===sa)b.setAttribute('aria-current','true');
        ust.appendChild(el('span','ad-sohbet-ad',shAd(k)));ust.appendChild(el('span','ad-sohbet-zaman',zaman(k.updated_at)));b.appendChild(ust);
        b.appendChild(el('span','ad-sohbet-kaynak',[k.bot_ad,k.bot_site,k.kanal==='ig'?'Instagram':'Web'].filter(Boolean).join(' · ')));
        var onz=k.son_rol==='kullanici'&&k.son_ziyaretci?k.son_ziyaretci:k.son_mesaj?(k.son_rol==='insan'?'Ekip: ':k.son_rol==='bot'||k.son_ziyaretci?'Bot: ':'')+k.son_mesaj:'';
        if(onz)b.appendChild(el('span','ad-sohbet-onizle',onz));
        var rz=el('span','ad-sohbet-rozetler');shRozetler(k,rz);if(rz.firstChild)b.appendChild(rz);
        b.addEventListener('click',function(){sohbetAc(k)});
        li.appendChild(b);fr.appendChild(li);
      });
      ul.appendChild(fr);
    });
  }
  function shImzaCiz(){var im=JSON.stringify([SH.l,SH.devam]);if(im===SH.imza)return;SH.imza=im;shListeCiz();$('#ad-sohbet-daha').hidden=SH.devam==null}
  function shListeGuncelle(k,s){
    if(!k||!s)return;
    SH.l.forEach(function(x){if(x.bot_id===s.bot_id&&x.id===k.id)Object.assign(x,k)});
    shImzaCiz();
  }
  /* mod: ilk (filtre/sekme/yenile: sayfa 1, panel meşgul) | daha (sonraki sayfa) | yokla (arka plan, sessiz; yüklü sayfaların hepsi
     50'şer ofsetle yeniden çekilir, böylece 2. sayfa ve sonrasındaki durum/rozet değişiklikleri ve silinen konuşmalar da yansır) */
  function sohbetYukle(mod,dugme,ozetsiz){
    var ilk=mod==='ilk',daha=mod==='daha',yok=mod==='yokla';
    if(!ilk&&SH.ucus)return;
    if(daha&&SH.devam==null)return;
    var g=ilk?++SH.nes:SH.nes,bitir=dugme?mesgul(dugme,'Yükleniyor…'):null,n=yok?Math.min(Math.max(SH.sayfa,1),21):1,is=[];
    SH.ucus=1;if(ilk){ucusta.sohbet=1;mesgulPanel('sohbet',true);cipDurum()}
    for(var i=0;i<n;i++)is.push(istek(shSorgu(daha?SH.devam:i*50,ozetsiz)));
    Promise.all(is).then(function(js){
      var j=js[0];
      if(bitir)bitir();
      if(g!==SH.nes)return;
      SH.ucus=0;if(ucusta.sohbet){ucusta.sohbet=0;mesgulPanel('sohbet',false)}
      if(yok&&js.some(function(x){return x._s!==200}))return;
      if(j._s!==200){
        if(mod==='yokla')return;
        if(shYetki(j))return;
        if(j._s===404&&$('#ad-sohbet-bot').value){$('#ad-sohbet-bot').value='';cipDurum();bildir('Seçilen site botu bulunamadı; tüm siteler gösteriliyor. (Kod: not_found)','uyari');sohbetYukle('ilk');return}
        bildir(shHataMetin(j),j._s===503?'uyari':'hata');return;
      }
      yuklendi.sohbet=true;
      /* sayfalar arası kayma (yeni konuşma üste eklenince) aynı satırı iki sayfada getirebilir: ilk görülen kalır */
      var yeni=[],gor={},son=js[js.length-1],dv=son.devam==null?null:son.devam;
      js.forEach(function(x){(Array.isArray(x.konusmalar)?x.konusmalar:[]).forEach(function(k){var a=shAnahtar(k);if(!gor[a]){gor[a]=1;yeni.push(k)}})});
      if(daha){var var_={};SH.l.forEach(function(k){var_[shAnahtar(k)]=1});yeni.forEach(function(k){if(!var_[shAnahtar(k)])SH.l.push(k)});SH.devam=dv;SH.sayfa++}
      else{SH.l=yeni;SH.devam=dv;SH.sayfa=n}
      if(j.ozet)shOzet(j.ozet);
      shImzaCiz();sekmeTaze('sohbet');
      if(ilk)duyurucu()(ceviri('{n} konuşma gösteriliyor.',{n:SH.l.length}));
    });
  }
  function rozetYokla(){
    if(SH.rucus)return;SH.rucus=1;
    istek('/gen/bot/konusmalar?ozet=yalniz').then(function(j){SH.rucus=0;if(j._s===200&&j.ozet)shOzet(j.ozet)});
  }
  function iletimHata(h){var x=/^ig_(\d+)$/.exec(h);return 'İletilemedi: '+(x?'Instagram kabul etmedi (kod '+x[1]+')':IG_ILETIM[h]||('kod '+h))}
  function mesajLi(m){
    if(m.rol==='sistem')return el('li','ad-msj ad-msj-sistem',(SISTEM[m.metin]||m.metin||'')+' · '+zaman(m.created_at));
    var li=el('li','ad-msj ad-msj-'+(m.rol==='kullanici'?'kul':m.rol==='insan'?'insan':'bot')),bas=el('p','ad-msj-bas');
    bas.appendChild(el('span','ad-msj-rol',ROL[m.rol]||m.rol));bas.appendChild(el('span','ad-msj-zaman',zaman(m.created_at)));
    li.appendChild(bas);li.appendChild(el('p','ad-msj-balon',m.metin||''));
    if(m.hata)li.appendChild(el('p','ad-msj-hata',iletimHata(String(m.hata))));
    return li;
  }
  function leadCiz(l){
    var kap=$('#ad-sohbet-lead');kap.textContent='';if(!l)return;
    var dl=el('dl','ad-sohbet-lead');
    function sat(b,v,href){if(!v)return;dl.appendChild(el('dt',null,b));var dd=el('dd');if(href){var a=el('a',null,v);a.href=href;dd.appendChild(a)}else dd.textContent=v;dl.appendChild(dd)}
    sat('Ad',l.ad);sat('E-posta',l.eposta,'mailto:'+l.eposta);sat('Telefon',l.telefon,'tel:'+String(l.telefon||'').replace(/[^\d+]/g,''));sat('Not',l.notu);
    if(!dl.firstChild)return;
    kap.appendChild(el('h3','ad-sohbet-lead-bas','Bıraktığı iletişim bilgisi'));kap.appendChild(dl);
  }
  /* Instagram'da 24 saat penceresi kapalıysa cevap kutusu kapanır (uyarı kutuya bağlanır) */
  function cevapDurum(k){
    var t=$('#ad-sohbet-metin'),b=$('#ad-sohbet-gonder'),kapali=k.kanal==='ig'&&k.ig_pencere===false;
    $('#ad-sohbet-ig').hidden=!kapali;t.disabled=kapali;
    if(kapali)b.setAttribute('aria-disabled','true');else if(!SH.gon)b.removeAttribute('aria-disabled');
    t.setAttribute('aria-describedby',(kapali?'ad-sohbet-ig ':'')+'ad-sohbet-ipucu ad-sohbet-hata');
    $('#ad-sohbet-ipucu').textContent=(k.kanal==='ig'?'Cevap Instagram mesajı olarak gider.':'Ziyaretçi cevabını sitedeki sohbet penceresinde görür.')+(k.devir?'':' Cevap yazınca bot bu konuşmada susar.');
  }
  function detayCiz(){
    var j=SH.det,s=SH.sec;if(!j||!s)return;
    var k=j.konusma||{},ol=$('#ad-sohbet-akis'),dr=$('#ad-sohbet-durumlar');
    $('#ad-sohbet-baslik').textContent=shAd({ad:k.ad,kanal:k.kanal||s.kanal,id:s.id});
    $('#ad-sohbet-meta').textContent=[s.bot_ad,s.bot_site,k.kanal==='ig'?'Instagram':'Web sitesi',k.dil?String(k.dil).toLocaleUpperCase("tr"):'',k.created_at?'Başlangıç '+zaman(k.created_at):''].filter(Boolean).join(' · ');
    dr.textContent='';shRozetler(k,dr,true);dr.hidden=!dr.firstChild;
    $('#ad-sohbet-devir').textContent=k.devir?'Bota geri bırak':'Devral';
    $('#ad-sohbet-coz').textContent=k.durum==='cozuldu'?'Yeniden aç':'Çözüldü işaretle';
    $('#ad-sohbet-devir-not').hidden=!k.devir;
    /* kaydırma: kullanıcı en alttaysa (24 px) ya da konuşma yeni açıldıysa en alta; yukarıda okuyorsa yerinde kalır */
    var sa=shAnahtar(s),yeni=ol.getAttribute('data-k')!==sa,alt=ol.scrollHeight-ol.scrollTop-ol.clientHeight<24;
    ol.textContent='';ol.setAttribute('data-k',sa);
    var ms=Array.isArray(j.mesajlar)?j.mesajlar:[],fr=d.createDocumentFragment();
    if(!ms.length)fr.appendChild(el('li','ad-bos','Bu konuşmada henüz mesaj yok.'));
    ms.forEach(function(m){fr.appendChild(mesajLi(m))});
    ol.appendChild(fr);
    if(yeni||alt)ol.scrollTop=ol.scrollHeight;
    leadCiz(j.lead);cevapDurum(k);
  }
  function sohbetDetay(mod){
    var s=SH.sec;if(!s)return;
    if(mod==='yokla'&&(SH.gon||SH.ducus===SH.dnes))return;
    var g=++SH.dnes;SH.ducus=g;
    istek(shYol(s)).then(function(j){
      if(SH.ducus===g)SH.ducus=0;
      if(g!==SH.dnes||SH.sec!==s)return;
      $('#ad-sohbet-detay').removeAttribute('aria-busy');
      if(j._s!==200){
        if(mod==='yokla')return;
        if(shYetki(j))return;
        if(j._s===404){bildir(SOHBET_HATA.not_found+' (Kod: not_found)','uyari');listeyeDon();sohbetYukle('yokla');return}
        bildir(shHataMetin(j),'hata');
        /* mesajlar hiç yüklenmediyse "yükleniyor" satırı hata + Tekrar dene ile değişir (yoklama başarılı olunca da akış çizilir) */
        var ol=$('#ad-sohbet-akis');
        if(mod==='ilk'&&!ol.getAttribute('data-k')){
          var li=el('li','ad-bos ad-sohbet-yhata'),tb=el('button','btn btn-cizgi','Yeniden dene');tb.type='button';
          tb.addEventListener('click',function(){ol.textContent='';ol.appendChild(el('li','ad-bos','Mesajlar yükleniyor…'));$('#ad-sohbet-detay').setAttribute('aria-busy','true');odakVer(['#ad-sohbet-baslik']);sohbetDetay('ilk')});
          ol.textContent='';li.appendChild(el('span',null,shHataMetin(j)));li.appendChild(tb);ol.appendChild(li);
        }
        return;
      }
      var im=JSON.stringify([j.konusma,j.mesajlar,j.lead]);
      if(im===SH.dimza)return;SH.dimza=im;
      SH.det=j;detayCiz();shListeGuncelle(j.konusma,s);
    });
  }
  function sohbetAc(k){
    var t=$('#ad-sohbet-metin'),dt=$('#ad-sohbet-detay'),ol=$('#ad-sohbet-akis');
    if(SH.sec)SH.taslak[shAnahtar(SH.sec)]=t.value;
    SH.sec={bot_id:k.bot_id,id:k.id,bot_ad:k.bot_ad||'',bot_site:k.bot_site||'',kanal:k.kanal};SH.det={konusma:k,mesajlar:[],lead:null};SH.dimza='';
    t.value=SH.taslak[shAnahtar(SH.sec)]||'';t.removeAttribute('aria-invalid');$('#ad-sohbet-hata').textContent='';
    $('#ad-sohbet-govde').setAttribute('data-acik','');dt.hidden=false;dt.setAttribute('aria-busy','true');
    detayCiz();ol.textContent='';ol.removeAttribute('data-k');ol.appendChild(el('li','ad-bos','Mesajlar yükleniyor…'));leadCiz(null);
    $$('.ad-sohbet-satir').forEach(function(b){if(b.getAttribute('data-odak-anahtar')==='k-'+shAnahtar(SH.sec))b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
    odakVer(['#ad-sohbet-baslik']);
    sohbetDetay('ilk');
  }
  function listeyeDon(){
    var s=SH.sec;if(s)SH.taslak[shAnahtar(s)]=$('#ad-sohbet-metin').value;
    SH.sec=null;SH.det=null;SH.dimza='';SH.dnes++;
    var dt=$('#ad-sohbet-detay');dt.hidden=true;dt.removeAttribute('aria-busy');$('#ad-sohbet-govde').removeAttribute('data-acik');
    shListeCiz();
    odakVer([s?$('[data-odak-anahtar="k-'+CSS.escape(shAnahtar(s))+'"]'):null,'#ad-sohbet-durum']);
  }
  function shGonder(){
    var s=SH.sec,b=$('#ad-sohbet-gonder'),t=$('#ad-sohbet-metin'),h=$('#ad-sohbet-hata');
    if(!s||bosMu(b)||t.disabled)return;
    var m=t.value.trim();
    if(!m||m.length>1000){h.textContent=m?'Cevap en çok 1000 karakter olabilir.':'Önce bir cevap yaz.';t.setAttribute('aria-invalid','true');t.focus();return}
    h.textContent='';t.removeAttribute('aria-invalid');
    var bitir=mesgul(b,'Gönderiliyor…');SH.gon=1;SH.dnes++;
    istek(shYol(s)+'/cevap','POST',{metin:m}).then(function(j){
      bitir();SH.gon=0;
      var ok=j._s>=200&&j._s<300,ta=shAnahtar(s);
      /* başka konuşmaya geçilmişse: düğme o konuşmanın durumuna döner (IG penceresi kapalıysa kapalı kalır); gönderilen metin taslakta kaldıysa silinir */
      if(SH.det&&SH.det.konusma)cevapDurum(SH.det.konusma);
      if(ok&&SH.taslak[ta]!=null&&String(SH.taslak[ta]).trim()===m)delete SH.taslak[ta];
      if(SH.sec!==s){if(ok)sohbetYukle('yokla');else if(!shYetki(j))bildir(shHataMetin(j),'hata');return}
      if(!ok){
        if(shYetki(j))return;
        h.textContent=shHataMetin(j);if(j._s===400)t.setAttribute('aria-invalid','true');
        if(j.error==='ig_pencere'&&SH.det&&SH.det.konusma){SH.det.konusma.ig_pencere=false;cevapDurum(SH.det.konusma)}
        else t.focus();
        return;
      }
      if(t.value.trim()===m)t.value='';delete SH.taslak[shAnahtar(s)];
      if(SH.det){if(j.mesaj)SH.det.mesajlar=(SH.det.mesajlar||[]).concat([j.mesaj]);if(j.konusma)SH.det.konusma=Object.assign({},SH.det.konusma,j.konusma);SH.dimza='';detayCiz();var ol=$('#ad-sohbet-akis');ol.scrollTop=ol.scrollHeight}
      if(j.konusma)shListeGuncelle(j.konusma,s);
      duyurucu()('Cevap gönderildi.');
      sohbetDetay('yokla');sohbetYukle('yokla');
    });
  }
  function shIslem(b,uc,govde,mesaj){
    var s=SH.sec;if(!s||bosMu(b))return;
    var bitir=mesgul(b,'Kaydediliyor…');SH.gon=1;SH.dnes++;
    istek(shYol(s)+'/'+uc,'POST',govde).then(function(j){
      bitir();SH.gon=0;
      if(j._s<200||j._s>=300){if(!shYetki(j))bildir(shHataMetin(j),'hata');return}
      if(SH.sec===s&&SH.det&&j.konusma){SH.det.konusma=Object.assign({},SH.det.konusma,j.konusma);SH.dimza='';detayCiz()}
      if(j.konusma)shListeGuncelle(j.konusma,s);
      duyurucu()(mesaj);
      if(SH.sec===s)sohbetDetay('yokla');sohbetYukle('yokla');
    });
  }
  function sohbetGoster(){
    if(!yuklendi.sohbet){if(!SH.ucus)sohbetYukle('ilk');return}
    if(!ucusta.sohbet)mesgulPanel('sohbet',false);
    sohbetYukle('yokla');if(SH.sec)sohbetDetay('yokla');
  }
  ['#ad-sohbet-durum','#ad-sohbet-bot','#ad-sohbet-kanal'].forEach(function(q){var s=$(q);if(s)s.addEventListener('change',function(){sohbetYukle('ilk')})});
  (function(){
    if(!$('#ad-sohbet-liste'))return;
    $('#ad-sohbet-yenile').addEventListener('click',function(){var b=this;if(bosMu(b))return;sohbetYukle('ilk',b);if(SH.sec)sohbetDetay('yokla')});
    $('#ad-sohbet-daha').addEventListener('click',function(){var b=this;if(bosMu(b))return;sohbetYukle('daha',b)});
    $('#ad-sohbet-don').addEventListener('click',listeyeDon);
    $('#ad-sohbet-devir').addEventListener('click',function(){var k=SH.det&&SH.det.konusma;if(!k)return;shIslem(this,'devir',{devir:!k.devir},k.devir?'Bot bu konuşmada yeniden cevap veriyor.':'Konuşmayı devraldın; bot artık cevap vermez.')});
    $('#ad-sohbet-coz').addEventListener('click',function(){var k=SH.det&&SH.det.konusma;if(!k)return;var coz=k.durum!=='cozuldu';shIslem(this,'durum',{durum:coz?'cozuldu':'acik'},coz?'Konuşma çözüldü olarak işaretlendi.':'Konuşma yeniden açıldı.')});
    $('#ad-sohbet-form').addEventListener('submit',function(e){e.preventDefault();shGonder()});
    var t=$('#ad-sohbet-metin');
    t.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.isComposing){e.preventDefault();shGonder()}});
    t.addEventListener('input',function(){if(t.hasAttribute('aria-invalid')){t.removeAttribute('aria-invalid');$('#ad-sohbet-hata').textContent=''}});
    var tik=0;
    function yokla(){
      if(d.hidden)return;
      if(hedefSekme==='sohbet'&&yuklendi.sohbet){sohbetYukle('yokla',null,++tik%3!==0);if(SH.sec)sohbetDetay('yokla');return}
      if(++tik%3===0)rozetYokla();
    }
    setInterval(yokla,10000);
    d.addEventListener('visibilitychange',function(){if(d.hidden)return;if(hedefSekme==='sohbet'&&yuklendi.sohbet)yokla();else rozetYokla()});
  })();

  /* ---- Maliyet (F2): GET /app/admin/cost özeti, POST /app/admin/cost-price (yeni fiyat), POST /app/admin/cost-ayar (kur/tavan/model).
     Toplama sunucuda (SQL GROUP BY); burada yalnız oran (isabet %, $/çağrı, ort. ms) ve biçim. USD null = fiyatlı satır yok ("—").
     Gün kovaları Europe/Istanbul günüdür; UTC seçimi gün etiketini değiştirmez, yalnız saatli zamanları (güncellendi, kayıt) UTC gösterir. */
  var MH={j:null,nes:0,knes:0,tablo:false,kul:null,siteler:{},ayarDoldu:false};
  var M_HATA={origin:'İstek kaynağı kabul edilmedi.',content_type:'İstek biçimi geçersiz.',json:'İstek gövdesi okunamadı.',
    model:'Model adı geçersiz (claude- ile başlamalı; küçük harf, rakam, nokta ve tire).','in':'Giriş fiyatı 0 ile 1000 arasında olmalı.',
    out:'Çıkış fiyatı 0 ile 1000 arasında olmalı.',cache_read:'Önbellek okuma fiyatı 0 ile 1000 arasında olmalı.',
    cache_write_5m:'Önbellek yazma (5 dk) fiyatı 0 ile 1000 arasında olmalı.',cache_write_1h:'Önbellek yazma (1 sa) fiyatı 0 ile 1000 arasında olmalı.',
    kaynak:'Kaynak en çok 120 karakter olabilir ve denetim karakteri içeremez.',kur_try:'Kur 1 ile 1000 arasında olmalı.',
    gunluk_usd_tavan:'Günlük tavan 0 ile 10000 USD arasında olmalı.',aivideo_model:'Bu model AI video listesinde yok.',
    puan_kutuphane:'Kütüphane bayrağı 0–3 olmalı.',puan_ornek:'Örnek bayrağı 0–3 olmalı.',puan_agirlik:'Ağırlık bayrağı 0–3 olmalı.',puan_rapor:'Rapor bayrağı 0 ya da 1 olmalı.',puan_kontrol_pay:'Kontrol kolu payı 0 ile 50 arasında tam sayı olmalı.',tts_model:'Bu seslendirme modeli izin listesinde yok.',tts_model_viral:'Bu seslendirme modeli izin listesinde yok.',
    metin_bos:'Metin boş olamaz.',metin_uzun:'Metin en çok 300 karakter olabilir.',ses_gecersiz:'Ses bulunamadı.',tts_kapali:'Seslendirme şu an kapalı (anahtar tanımlı değil).',tts_ab_limit:'Bugünkü A/B deneme sınırı doldu (günde 10). Yarın yeniden dene.',model_gecersiz:'1 ile 3 arasında model seç.',tts_ab_kredi:'Bu ayın seslendirme karakter bütçesi dolu; A/B denemesi yapılamaz.',empty:'Değiştirilecek bir alan yok.',
    date:'Tarih geçersiz.',gecerli_gun:'Geçerli gün 14.12.2026 ile bugün arasında olmalı.',
    gecerli_gun_dolu:'Bu modelin o günde ya da öncesinde zaten fiyatı var; geçmiş fiyat değiştirilemez. Geçmiş gün yalnız fiyatsız günleri doldurmak içindir.',range:'Aralık geçersiz: başlangıç bitişten sonra olamaz ve en çok 92 gün seçilebilir.',grup:'Gruplama geçersiz.',
    tz:'Gün etiketi geçersiz.',site:'Site geçersiz.',user:'Kullanıcı geçersiz.',not_found:'Kayıt bulunamadı.',
    network:'Sunucuya ulaşılamadı. Bağlantını kontrol edip yeniden dene.'};
  function mHata(j){var k=j._s===0?'network':kod(j);return (M_HATA[k]||'İşlem tamamlanamadı. Biraz sonra yeniden dene.')+' (Kod: '+k+')'}
  var NF={};
  function nf(a,o){return NF[a]||(NF[a]=new Intl.NumberFormat('tr-TR',o))}
  function sonlu(v){return typeof v==='number'&&isFinite(v)}
  function usd(v){if(!sonlu(v))return '—';var k=v!==0&&Math.abs(v)<1;return nf(k?'u4':'u2',{style:'currency',currency:'USD',minimumFractionDigits:k?4:2,maximumFractionDigits:k?4:2}).format(v)}
  function tl(v){return sonlu(v)?nf('tl',{style:'currency',currency:'TRY',minimumFractionDigits:2,maximumFractionDigits:2}).format(v):'—'}
  function yuzde(v){return sonlu(v)?nf('yz',{style:'percent',minimumFractionDigits:0,maximumFractionDigits:1}).format(v):'—'}
  function ondalik(v){return sonlu(v)?nf('od',{maximumFractionDigits:4}).format(v):'—'}
  function isabet(a){var t=(a.tok_in||0)+(a.cache_read||0)+(a.cache_write||0);return t?(a.cache_read||0)/t:null}
  function cagriBasi(a){var f=(a.n||0)-(a.fiyatsiz||0);return sonlu(a.usd)&&f>0?a.usd/f:null}
  function ortMs(a){return a.n?Math.round((a.ms||0)/a.n):null}
  function kurOf(j){var k=j&&j.ayar&&j.ayar.kur_try?Number(j.ayar.kur_try.deger):NaN;return isFinite(k)&&k>0?k:null}
  function zamanTz(ms){
    var x=new Date(ms);if(ms==null||isNaN(x.getTime()))return '—';
    var u=MH.j&&MH.j.tz==='utc';
    try{return new Intl.DateTimeFormat('tr-TR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:u?'UTC':'Europe/Istanbul'}).format(x)+(u?' UTC':'')}catch(pz){return '—'}
  }
  function kulAd(r){return r.user_id===0?'Ziyaretçi, sistem ve silinmiş hesaplar':(r.email||'Kullanıcı #'+r.user_id)}
  function siteAd(s){return s||'(bilinmiyor)'}
  function tanimsiz(t){return el('span','ad-m-tanimsiz',t||'fiyat tanımsız')}
  function adHucre(ad,r){
    if(r.n&&r.usd==null){var w=el('span','ad-m-ad');w.appendChild(el('span',null,ad));w.appendChild(tanimsiz());return w}
    if(r.fiyatsiz){var v=el('span','ad-m-ad');v.appendChild(el('span',null,ad));v.appendChild(tanimsiz('kısmen fiyatsız · '+sayi(r.fiyatsiz)+' çağrı'));return v}
    return ad;
  }
  /* özellik ve model tabloları ortak sütunları */
  function metrikKol(ilk){
    return [ilk,
      {b:'Çağrı',s:'ad-sayi',v:function(r){return sayi(r.n)}},
      {b:'Başarısız',s:'ad-sayi',v:function(r){return sayi(r.n_fail)}},
      {b:'Giriş token',s:'ad-sayi',v:function(r){return sayi(r.tok_in)}},
      {b:'Çıkış token',s:'ad-sayi',v:function(r){return sayi(r.tok_out)}},
      {b:'Önbellek okuma',s:'ad-sayi',v:function(r){return sayi(r.cache_read)}},
      {b:'Önbellek yazma',s:'ad-sayi',v:function(r){return sayi(r.cache_write)}},
      {b:'İsabet %',s:'ad-sayi',v:function(r){return yuzde(isabet(r))}},
      {b:'USD',s:'ad-sayi',v:function(r){return usd(r.usd)}},
      {b:'$/çağrı',s:'ad-sayi',v:function(r){return usd(cagriBasi(r))}},
      {b:'Ort. ms',s:'ad-sayi',v:function(r){return sayi(ortMs(r))}}];
  }
  function mHataYaz(m,alan){var p=$('#ad-m-hata');p.textContent=m||'';['#ad-m-from','#ad-m-to'].forEach(function(q){var x=$(q);if(alan&&m)x.setAttribute('aria-invalid','true');else x.removeAttribute('aria-invalid')})}
  function gunUtc(g){return Date.parse(g+'T00:00:00Z')}
  function maliyetSorgu(){
    var q=[],f=$('#ad-m-from').value,t=$('#ad-m-to').value,s=$('#ad-m-site').value,g=$('#ad-m-grup').value,z=$('#ad-m-tz').value;
    if(f)q.push('from='+encodeURIComponent(f));if(t)q.push('to='+encodeURIComponent(t));
    if(g&&g!=='gun')q.push('grup='+encodeURIComponent(g));if(z&&z!=='ist')q.push('tz='+encodeURIComponent(z));if(s)q.push('site='+encodeURIComponent(s));
    return q.length?'?'+q.join('&'):'';
  }
  /* istemci ön denetimi: başlangıç ≤ bitiş, en çok 92 gün (sunucu da aynı kuralı uygular) */
  function aralikGecerli(){
    var f=$('#ad-m-from').value,t=$('#ad-m-to').value;
    if(!f||!t)return true;
    var a=gunUtc(f),b=gunUtc(t);
    return isFinite(a)&&isFinite(b)&&a<=b&&(b-a)/864e5+1<=92;
  }
  function maliyetYukle(dugme){
    if(!aralikGecerli()){mHataYaz(mHata({error:'range',_s:400}),true);odakVer(['#ad-m-from']);return}
    mHataYaz('');
    var g=++MH.nes;ucusta.maliyet=1;mesgulPanel('maliyet',true);
    var bitir=dugme?mesgul(dugme,'Yükleniyor…'):null;
    istek('/app/admin/cost'+maliyetSorgu()).then(function(j){
      if(bitir)bitir();
      if(g!==MH.nes)return;
      ucusta.maliyet=0;mesgulPanel('maliyet',false);
      if(j._s!==200){
        if(j._s===503&&j.error==='migration_pending'){bildir('Maliyet tabloları henüz yok (Kod: migration_pending).','uyari');return}
        if(j._s===400){mHataYaz(mHata(j),kod(j)==='date'||kod(j)==='range');return}
        cevapHata(j);return;
      }
      yuklendi.maliyet=true;MH.j=j;maliyetCiz(j);sekmeTaze('maliyet');puanYukle();puanRaporYukle();
    });
  }
  function maliyetGoster(){
    if(!yuklendi.maliyet){if(!ucusta.maliyet)maliyetYukle(null);return}
    if(!ucusta.maliyet)mesgulPanel('maliyet',false);
  }
  function kpi(dl,bas,deger,alt){
    var w=el('div','sheet ad-kutu');w.appendChild(el('dt',null,bas));w.appendChild(el('dd',null,deger));
    if(alt)w.appendChild(el('dd','ad-m-alt',alt));dl.appendChild(w);
  }
  function altMetin(parca){return parca.filter(function(x){return !!x}).join(' · ')}
  function maliyetCiz(j){
    var kur=kurOf(j),T=j.totals||{},D=j.donem||{};
    function tlAlt(v){return kur&&sonlu(v)?'≈ '+tl(v*kur):''}
    $('#ad-m-from').value=j.from||'';$('#ad-m-to').value=j.to||'';$('#ad-m-grup').value=j.grup||'gun';$('#ad-m-tz').value=j.tz||'ist';
    /* site seçenekleri: görülen her site saklanır (süzgeç tek siteye daralınca liste küçülmesin) */
    (j.by_site||[]).forEach(function(r){if(r.site)MH.siteler[r.site]=1});if(j.site)MH.siteler[j.site]=1;
    var ss=$('#ad-m-site');
    while(ss.options.length>1)ss.remove(1);
    Object.keys(MH.siteler).sort(function(a,b){return a.localeCompare(b,'tr')}).forEach(function(s){var o=el('option',null,s);o.value=s;ss.appendChild(o)});
    ss.value=j.site||'';
    var tn=$('#ad-m-tznot');tn.textContent=j.tz_not||'';tn.hidden=!j.tz_not;
    var fz=$('#ad-m-fiyatsiz'),fm=j.fiyatsiz_modeller||[];
    fz.hidden=!fm.length;
    fz.textContent=fm.length?'Fiyatı tanımsız çağrılar USD toplamlarına girmedi: '+fm.map(function(r){return r.model+' ('+sayi(r.n)+' çağrı)'}).join(', ')+'. Fiyatlar bölümünden fiyat ekleyebilirsin.':'';
    var dl=$('#ad-m-kpi');dl.textContent='';
    kpi(dl,'Aralık toplamı',usd(T.usd),altMetin([j.from+' – '+j.to,tlAlt(T.usd)]));
    kpi(dl,'Bugün',usd(D.bugun),altMetin([sayi(D.bugun_n)+' çağrı',tlAlt(D.bugun)]));
    kpi(dl,'Bu ay',usd(D.bu_ay),altMetin([sayi(D.bu_ay_n)+' çağrı',tlAlt(D.bu_ay)]));
    kpi(dl,'Geçen ay',usd(D.gecen_ay),altMetin([sayi(D.gecen_ay_n)+' çağrı',tlAlt(D.gecen_ay)]));
    kpi(dl,'Ay sonu tahmini',usd(D.ay_sonu_tahmin),altMetin(['Ayın '+sayi(D.ay_gecen_gun)+'/'+sayi(D.ay_gun)+' günü',tlAlt(D.ay_sonu_tahmin)]));
    kpi(dl,'Çağrı',sayi(T.n),T.fiyatsiz?sayi(T.fiyatsiz)+' fiyatsız':'');
    kpi(dl,'Faturalı başarısız',yuzde(T.n?T.n_fail/T.n:null),sayi(T.n_fail)+' çağrı');
    kpi(dl,'Önbellek tasarrufu',usd(T.tasarruf_usd),altMetin(['İsabet '+yuzde(isabet(T)),tlAlt(T.tasarruf_usd)]));
    kpi(dl,'$/çağrı',usd(cagriBasi(T)),'Ort. '+sayi(ortMs(T))+' ms');
    tavanCiz(j);
    yaraticiCiz(j);
    grafikCiz(j);
    tablo($('#ad-m-ozellik'),metrikKol({b:'Özellik',v:function(r){return adHucre(r.feature,r)}}),j.by_feature||[],'Seçili aralıkta çağrı yok.');
    tablo($('#ad-m-model'),metrikKol({b:'Model',v:function(r){return adHucre(r.model,r)}}),j.by_model||[],'Seçili aralıkta çağrı yok.');
    maliyetKulTablo(j);
    tablo($('#ad-m-plan'),[
      {b:'Plan',v:function(r){return r.plan==='yok'?'Plan yok':(PLAN_AD[r.plan]||r.plan)}},
      {b:'Kullanıcı',s:'ad-sayi',v:function(r){return sayi(r.kullanici)}},
      {b:'Çağrı',s:'ad-sayi',v:function(r){return sayi(r.n)}},
      {b:'USD',s:'ad-sayi',v:function(r){return usd(r.usd)}},
      {b:'Kullanıcı başı USD',s:'ad-sayi',v:function(r){return usd(sonlu(r.usd)&&r.kullanici?r.usd/r.kullanici:null)}}],j.by_plan||[],'Seçili aralıkta çağrı yok.');
    tablo($('#ad-m-siteler'),[
      {b:'Site',v:function(r){return siteAd(r.site)}},
      {b:'Çağrı',s:'ad-sayi',v:function(r){return sayi(r.n)}},
      {b:'Başarısız',s:'ad-sayi',v:function(r){return sayi(r.n_fail)}},
      {b:'USD',s:'ad-sayi',v:function(r){return usd(r.usd)}},
      {b:'$/çağrı',s:'ad-sayi',v:function(r){return usd(cagriBasi(r))}}],j.by_site||[],'Seçili aralıkta çağrı yok.');
    fiyatCiz(j);
    ayarDoldur(j);
    logCiz(j);
  }
  /* 18.12 ayrı havuz: sunucu aivideo_yonetim_kat verirse iki çubuk (kullanıcılar: toplam − yönetim / tavan; yönetim: yönetim / tavan × kat).
     Alan yoksa (eski sunucu) tek çubuk toplam / tavan. */
  function tavanCiz(j){
    var k=$('#ad-m-tavan'),a=j.ayar&&j.ayar.gunluk_usd_tavan,t=a?Number(a.deger):NaN,D=j.donem||{},b=D.aivideo_bugun,kat=Number(D.aivideo_yonetim_kat);
    k.textContent='';
    if(!isFinite(t)){k.appendChild(el('p','ad-bos','Günlük tavan tanımlı değil; Ayarlar bölümünden girebilirsin.'));return}
    if(!(kat>0)){tavanCubuk(k,b,t,'Bugünkü AI video harcamasının günlük tavana oranı','Tüm siteler, bugün (İstanbul)');return}
    var y=D.aivideo_bugun_yonetim,dg=sonlu(b)&&sonlu(y)?Math.max(0,b-y):null;
    tavanCubuk(k,dg,t,'Kullanıcıların bugünkü AI video harcamasının günlük tavana oranı','Kullanıcılar (yönetim hariç), tüm siteler, bugün (İstanbul)');
    tavanCubuk(k,y,t*kat,'Yönetim hesaplarının bugünkü AI video harcamasının ayrı tavana oranı','Yönetim hesapları, ayrı havuz (tavan × '+sayi(kat)+')');
  }
  function tavanCubuk(k,b,t,etiket,kapsam){
    var h=sonlu(b)?b:0,oran=t>0?h/t:(h>0?1:0),pct=Math.min(100,Math.max(0,oran*100));
    var bar=el('div','ad-m-cubuk'+(oran>=1?' ad-m-cubuk-asim':oran>=0.8?' ad-m-cubuk-uyari':''));
    bar.setAttribute('role','progressbar');bar.setAttribute('aria-label',etiket);
    bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');bar.setAttribute('aria-valuenow',String(Math.round(pct)));
    bar.setAttribute('aria-valuetext',usd(b)+' / '+usd(t)+' ('+yuzde(oran)+')');
    bar.style.setProperty('--ad-m-oran',pct.toFixed(2)+'%');
    bar.appendChild(el('span','ad-m-cubuk-dolu'));
    k.appendChild(bar);
    k.appendChild(el('p','ad-m-satir',altMetin([usd(b)+' / '+usd(t),yuzde(oran),oran>=1?'Tavan aşıldı':oran>=0.8?'Tavana yaklaşıldı':'',kapsam])));
  }
  /* F11c Yaratıcı kartı: sunucu j.yaratici={g7,g30} (§2.6 rapor sorgusu satırı; oranlar 0–1, USD null = fiyatsız/payda 0 → "—").
     Alan yoksa (eski sunucu) kart "henüz yok" der; değerler yalnız textContent ile yazılır. */
  var YR_OLCUT=[['Video','video',sayi],['Planlanan sahne','sahne',sayi],['Çizilen sahne','cizilen',sayi],['Video başı USD','usd_video',usd],
    ['Çizilen sahne başı USD','usd_cizilen_sahne',usd],['Saniye başı USD','usd_saniye',usd],['Tekrar oranı','tekrar_orani',yuzde],
    ['Kesin hata oranı','kesin_hata_orani',yuzde],['Çizim başarı oranı','cizim_orani',yuzde],['İade oranı (video)','iade_orani',yuzde]];
  var YR_NOT=['Aynı gün yeniden plan ilk turun sayaçlarını sıfırlar, LLM maliyeti kalır; video başı USD en çok 2 kat yukarı sapabilir.',
    'LLM kullanımı günlük toplamdır; USD gün ortalamasıdır, videolara tek tek dağıtılmaz.',
    'Tekrar oranı Geliştir ve Benzerini yap sahne çağrılarını da içerir.',
    'Kesin hata ve çizilen aynı sahneyi sayabilir; oranların toplamı 1’i geçebilir.'];
  function yaraticiSatir(y){
    var a=y&&typeof y==='object'?y:{},g7=a.g7&&typeof a.g7==='object'?a.g7:{},g30=a.g30&&typeof a.g30==='object'?a.g30:{};
    return YR_OLCUT.map(function(o){var f=o[2],v7=g7[o[1]],v30=g30[o[1]];return [o[0],f===sayi?sayi(v7):f(v7),f===sayi?sayi(v30):f(v30)]});
  }
  function yaraticiCiz(j){
    var k=$('#ad-m-yaratici');if(!k)return;
    var y=j&&j.yaratici,v30=y&&y.g30&&y.g30.video;
    var tb=tablo(k,[{b:'Ölçüt',v:function(r){return r[0]}},{b:'Son 7 gün',s:'ad-sayi',v:function(r){return r[1]}},{b:'Son 30 gün',s:'ad-sayi',v:function(r){return r[2]}}],
      y?yaraticiSatir(y):[],y?'':'Yaratıcı mod raporu henüz yok.');
    if(!tb)return;
    if(!v30)k.insertBefore(el('p','ad-bos','Son 30 günde yaratıcı video yok.'),k.firstChild);
    var ul=el('ul','ad-m-dipnot');YR_NOT.forEach(function(t){ul.appendChild(el('li',null,t))});k.appendChild(ul);
  }
  /* yığılmış sütun grafik: en pahalı 7 özellik + "Diğer"; renkler sınıf (ad-m-s0…s7, tokenlı) */
  var SVG_NS='http://www.w3.org/2000/svg';
  function svgEl(t,at){var x=d.createElementNS(SVG_NS,t);Object.keys(at||{}).forEach(function(k){x.setAttribute(k,String(at[k]))});return x}
  function grafikVeri(j){
    var oz=(j.by_feature||[]).map(function(r){return r.feature}),seri=oz.slice(0,7),diger=oz.length>7,ix={};
    seri.forEach(function(f,i){ix[f]=i});
    var adlar=seri.slice();if(diger)adlar.push('Diğer');
    var gunler=[],gi={};
    if(j.grup!=='ay'&&j.from&&j.to){for(var t=gunUtc(j.from),s=gunUtc(j.to);t<=s;t+=864e5){var g=new Date(t).toISOString().slice(0,10);gi[g]=gunler.length;gunler.push({g:g,v:adlar.map(function(){return 0}),top:0})}}
    (j.by_day||[]).forEach(function(r){
      if(gi[r.gun]==null){gi[r.gun]=gunler.length;gunler.push({g:r.gun,v:adlar.map(function(){return 0}),top:0})}
      var x=gunler[gi[r.gun]],i=ix[r.feature]!=null?ix[r.feature]:adlar.length-1,u=sonlu(r.usd)?r.usd:0;
      x.v[i]+=u;x.top+=u;
    });
    gunler.sort(function(a,b){return a.g<b.g?-1:a.g>b.g?1:0});
    return {adlar:adlar,gunler:gunler};
  }
  function grafikCiz(j){
    var k=$('#ad-m-grafik'),V=grafikVeri(j),en=0,top=0,ay=j.grup==='ay';
    $('#ad-m-grafik-bas').textContent=(ay?'Aylık':'Günlük')+' maliyet (özelliğe göre)';
    V.gunler.forEach(function(x){if(x.top>en)en=x.top;top+=x.top});
    var b=$('#ad-m-gorunum');b.setAttribute('aria-pressed',MH.tablo?'true':'false');
    k.textContent='';
    if(!en){k.appendChild(el('p','ad-bos','Seçili aralıkta fiyatlı maliyet yok.'));return}
    if(MH.tablo){
      var kol=[{b:ay?'Ay':'Gün',v:function(r){return r.g}}];
      V.adlar.forEach(function(a,i){kol.push({b:a,s:'ad-sayi',v:function(r){return r.v[i]?usd(r.v[i]):'—'}})});
      kol.push({b:'Toplam',s:'ad-sayi',v:function(r){return usd(r.top)}});
      tablo(k,kol,V.gunler,'Seçili aralıkta çağrı yok.');return;
    }
    var n=V.gunler.length,svg=svgEl('svg',{viewBox:'0 0 '+(n*10)+' 100',preserveAspectRatio:'none',role:'img',focusable:'false','class':'ad-m-svg'});
    svg.setAttribute('aria-label',(ay?'Aylık':'Günlük')+' maliyet grafiği: '+sayi(n)+(ay?' ay':' gün')+', toplam '+usd(top)+', en yüksek '+usd(en)+'. Sayılar için Tablo görünümü düğmesini kullan.');
    V.gunler.forEach(function(x,gi){
      var y=100;
      x.v.forEach(function(v,i){
        if(!v)return;
        var h=v/en*100,r=svgEl('rect',{x:gi*10+1,y:y-h,width:8,height:h,'class':'ad-m-s'+(i===7?7:i)});
        r.appendChild(svgEl('title'));r.firstChild.textContent=x.g+' · '+V.adlar[i]+': '+usd(v);
        svg.appendChild(r);y-=h;
      });
    });
    var cer=el('div','ad-m-grafik-cerceve');
    cer.appendChild(el('p','ad-m-eksen-ust','En yüksek '+(ay?'ay':'gün')+': '+usd(en)));
    cer.appendChild(svg);
    var ek=el('div','ad-m-eksen');ek.setAttribute('aria-hidden','true');
    ek.appendChild(el('span',null,V.gunler[0].g));ek.appendChild(el('span',null,V.gunler[n-1].g));
    cer.appendChild(ek);
    var lj=el('ul','ad-m-lejant');lj.setAttribute('aria-label','Renk açıklaması');
    V.adlar.forEach(function(a,i){
      var s=0;V.gunler.forEach(function(x){s+=x.v[i]});
      var li=el('li');li.appendChild(el('span','ad-m-renk ad-m-s'+(i===7?7:i)));li.appendChild(el('span',null,a+' · '+usd(s)));lj.appendChild(li);
    });
    cer.appendChild(lj);
    k.appendChild(cer);
  }
  /* F13-1 AI video puanları (GET /app/admin/puan?gun=7|30|92): yönetim hesabı (asıl sinyal) ve diğer hesaplar ayrı; yalnız toplama, hiçbir şey otomatik kullanılmaz.
     Not metni kullanıcı içeriğidir: tablo() hücreleri textContent ile yazar (HTML dizgisi yok). Etiket adları SmcAvPuanEtiket'ten (yoksa kod). */
  var PU={nes:0},PU_HEDEF={istem:'İstem',film:'Film',sahne:'Sahne'};
  var PU_NOT=['Puanlar yalnız toplanır; hiçbir istem ya da ayar kendiliğinden değişmez.',
    'Yönetim hesabı asıl sinyaldir; diğer hesaplar ancak birkaç bağımsız uygun hesap aynı yönde olunca dikkate alınır.',
    'Notlar yalnız burada okunur; hiçbir AI istemine girmez.',
    'Haftalık rapor (aşağıda) yalnız görünür; hiçbir istemi ya da seçimi etkilemez.'];
  function puEtiket(k){var E=window.SmcAvPuanEtiket;return E&&typeof E.ad==='function'?E.ad(k,'tr'):String(k)}
  function puHesap(r){return 'Kullanıcı #'+r.user_id+(r.uygun?' · uygun':'')}
  function puBolum(kap,bas,kol,satir,bos){var b=el('div','ad-m-puan-bolum');b.appendChild(el('h4','ad-m-puan-bas',bas));var t=el('div');b.appendChild(t);kap.appendChild(b);tablo(t,kol,Array.isArray(satir)?satir:[],bos)}
  function puGrup(kap,ad,g){
    g=g&&typeof g==='object'?g:{};
    var s=el('section','ad-m-puan-grup'),h=el('h3','ad-m-puan-grup-ad',ad);s.appendChild(h);
    s.appendChild(el('p','ad-m-satir',sayi(g.hesap||0)+' hesap · '+sayi(g.uygun_hesap||0)+' uygun hesap'));
    puBolum(s,'Hedefe göre',[{b:'Hedef',v:function(r){return PU_HEDEF[r.hedef]||r.hedef}},{b:'Puan',s:'ad-sayi',v:function(r){return sayi(r.n)}},
      {b:'Ortalama',s:'ad-sayi',v:function(r){return ondalik(r.ort)}},{b:'Hesap',s:'ad-sayi',v:function(r){return sayi(r.hesap)}}],g.hedef,'Bu dönemde puan yok.');
    puBolum(s,'Sürüme göre',[{b:'Hedef',v:function(r){return PU_HEDEF[r.hedef]||r.hedef}},{b:'Kip',v:function(r){return r.kip||'—'}},{b:'Sürüm',v:function(r){return r.surum||'—'}},
      {b:'Puan',s:'ad-sayi',v:function(r){return sayi(r.n)}},{b:'Ortalama',s:'ad-sayi',v:function(r){return ondalik(r.ort)}}],g.surum,'Bu dönemde puan yok.');
    puBolum(s,'Etiketler',[{b:'Etiket',v:function(r){return puEtiket(r.kod)}},{b:'Yön',v:function(r){return r.yon==='eksi'?'Sorunlu':r.yon==='arti'?'İyi':'—'}},
      {b:'Sayı',s:'ad-sayi',v:function(r){return sayi(r.n)}}],g.etiket,'Bu dönemde etiket yok.');
    puBolum(s,'Son notlar',[{b:'Zaman',v:function(r){return zamanTz(r.updated_at)}},{b:'Hedef',v:function(r){return PU_HEDEF[r.hedef]||r.hedef}},
      {b:'Yıldız',s:'ad-sayi',v:function(r){return sayi(r.yildiz)}},{b:'Not',v:function(r){return r.not==null?'—':String(r.not)}},{b:'Hesap',v:puHesap},
      {b:'Proje',v:function(r){return r.proje_id==null?'—':String(r.proje_id)}}],g.notlar,'Bu dönemde not yok.');
    puBolum(s,'Düşük puanlı sahneler',[{b:'Zaman',v:function(r){return zamanTz(r.updated_at)}},{b:'Proje',v:function(r){return r.proje_id==null?'—':String(r.proje_id)}},
      {b:'Sahne',s:'ad-sayi',v:function(r){return typeof r.sahne_i==='number'?sayi(r.sahne_i+1):'—'}},{b:'Sahne kodu',s:'ad-sayi',v:function(r){return r.kod_id==null?'—':sayi(r.kod_id)}},
      {b:'Oy',v:function(r){return r.yildiz===5?'Beğendi':r.yildiz===1?'Beğenmedi':sayi(r.yildiz)}},
      {b:'Etiketler',v:function(r){return Array.isArray(r.etiketler)&&r.etiketler.length?r.etiketler.map(puEtiket).join(', '):'—'}},{b:'Hesap',v:puHesap}],g.dusuk_sahneler,'Bu dönemde sahne puanı yok.');
    kap.appendChild(s);
  }
  function puanCiz(j){
    var k=$('#ad-m-puan');if(!k)return;
    k.textContent='';
    k.appendChild(el('p','ad-m-satir',(j.from||'')+' – '+(j.to||'')+' · son '+sayi(j.gun)+' gün (İstanbul)'));
    /* F13-2a tüm zamanların puan sayısı (hedef × yönetim/uygun/diğer): gölge sürelerini bu sayı belirler */
    var T=j.toplam&&typeof j.toplam==='object'?j.toplam:null;
    if(T)puBolum(k,'Toplam puan sayısı (tüm zamanlar)',[{b:'Hedef',v:function(r){return PU_HEDEF[r.h]||r.h}},{b:'Yönetim',s:'ad-sayi',v:function(r){return sayi(r.yonetim)}},
      {b:'Uygun',s:'ad-sayi',v:function(r){return sayi(r.uygun)}},{b:'Diğer',s:'ad-sayi',v:function(r){return sayi(r.diger)}}],
      ['istem','film','sahne'].map(function(h){var x=T[h]||{};return {h:h,yonetim:x.yonetim||0,uygun:x.uygun||0,diger:x.diger||0}}),'Henüz puan yok.');
    var G=j.gruplar&&typeof j.gruplar==='object'?j.gruplar:{};
    puGrup(k,'Yönetim hesabı (asıl sinyal)',G.yonetim);
    puGrup(k,'Diğer hesaplar',G.diger);
    var ul=el('ul','ad-m-dipnot');PU_NOT.forEach(function(t){ul.appendChild(el('li',null,t))});k.appendChild(ul);
  }
  function puanYukle(){
    var k=$('#ad-m-puan');if(!k)return;
    var s=$('#ad-m-puan-gun'),g=s&&/^(7|30|92)$/.test(s.value)?s.value:'30',n=++PU.nes;
    k.setAttribute('aria-busy','true');
    istek('/app/admin/puan?gun='+g).then(function(j){
      if(n!==PU.nes)return;
      k.removeAttribute('aria-busy');
      if(j._s===200&&j.ok!==false){puanCiz(j);return}
      k.textContent='';
      k.appendChild(el('p','ad-bos',j._s===503&&j.error==='migration_pending'?'Puan tablosu henüz yok (Kod: migration_pending).':mHata(j)));
    });
  }
  (function(){var s=$('#ad-m-puan-gun');if(s)s.addEventListener('change',puanYukle)})();
  /* F13-2b haftalık puan raporu (GET /app/admin/puan-rapor?hafta=YYYY-Www): cron'un yazdığı rapor JSON'u yalnız gösterilir; hiçbir
     istem, seçim ya da ayar değişmez. Notlar kullanıcı içeriğidir: tablo() textContent ile yazar. Çeşitlilik bozulduysa kırmızı uyarı. */
  var PR={nes:0},PR_TUR={kart:'Görsel dil kartı',teknik:'Teknik',sekil_aile:'Şekil ailesi',kutuphane:'Kütüphane kodu',kod:'Sahne kodu'};
  var PR_IHLAL={yetersiz_ornek:'örnek sayısı 30\'un altında',en_sik_pay:'en sık kartın payı üst sınırı aştı',entropi:'çeşitlilik (entropi) düştü',farkli_kart:'farklı kart sayısı düştü'};
  function prYuzde(v){return typeof v==='number'&&isFinite(v)?'%'+(Math.round(v*1000)/10).toLocaleString('tr-TR'):'—'}
  function prYon(v){return v===1?'İyi':v===-1?'Sorunlu':'—'}
  function prDizi(x){return Array.isArray(x)?x:[]}
  function prCiz(j){
    var k=$('#ad-m-puan-rapor');if(!k)return;
    k.textContent='';
    var R=j.rapor&&typeof j.rapor==='object'?j.rapor:null;
    if(!j.hafta){k.appendChild(el('p','ad-bos','Henüz haftalık rapor yok. Haftalık rapor bayrağı (puan_rapor) açıkken Pazartesi sabahı oluşur.'));return}
    k.appendChild(el('p','ad-m-satir',j.hafta+(R&&R.bas?' · '+R.bas+' – '+R.son:'')+' · adım '+sayi(j.adim||0)+'/5'+(j.olusma?' · '+zamanTz(j.olusma):'')));
    if(!R){k.appendChild(el('p','ad-bos','Bu hafta için rapor verisi yok.'));return}
    if(R.hata==='rapor_buyuk')k.appendChild(el('p','ad-hata','Rapor 16 KB sınırına sığmadı; yalnız başlık saklandı.'));
    if((j.adim||0)<5)k.appendChild(el('p','ad-m-satir','Rapor henüz tamamlanmadı; kalan adımlar bir sonraki saatlik çalışmada eklenir.'));
    var C=R.cesitlilik&&typeof R.cesitlilik==='object'?R.cesitlilik:null;
    if(C&&C.ihlal){var u=el('p','ad-hata','Çeşitlilik uyarısı: '+prDizi(C.ihlaller).map(function(x){return PR_IHLAL[x]||x}).join(', ')+'. Bu hafta bütün çarpanlar 1 (etkisiz).');u.setAttribute('role','alert');k.appendChild(u)}
    var H=R.hesap||{};
    puBolum(k,'Puan veren hesaplar',[{b:'Yönetim',s:'ad-sayi',v:function(r){return sayi(r.yonetim)}},{b:'Uygun',s:'ad-sayi',v:function(r){return sayi(r.uygun)}},
      {b:'Diğer',s:'ad-sayi',v:function(r){return sayi(r.diger)}}],[{yonetim:H.yonetim||0,uygun:H.uygun||0,diger:H.diger||0}],'Puan yok.');
    puBolum(k,'Kol ve sürüme göre',[{b:'Kol',v:function(r){return r.kol||'—'}},{b:'Hedef',v:function(r){return PU_HEDEF[r.hedef]||r.hedef}},{b:'Sürüm',v:function(r){return r.surum||'—'}},
      {b:'Aile',v:function(r){return r.aile||'—'}},{b:'Puan',s:'ad-sayi',v:function(r){return sayi(r.n)}},{b:'Ortalama',s:'ad-sayi',v:function(r){return ondalik(r.ort)}},
      {b:'Beğeni oranı',s:'ad-sayi',v:function(r){return prYuzde(r.oran)}}],prDizi(R.kol),'Bu hafta puan yok.');
    if(C)puBolum(k,'Görsel dil çeşitliliği',[{b:'Örnek',s:'ad-sayi',v:function(r){return sayi(r.toplam)}},{b:'Farklı kart',s:'ad-sayi',v:function(r){return sayi(r.farkli)+' / '+sayi(r.N)}},
      {b:'En sık pay',s:'ad-sayi',v:function(r){return prYuzde(r.en_sik_pay)+' (üst '+prYuzde(r.pay_ust)+')'}},{b:'Entropi',s:'ad-sayi',v:function(r){return ondalik(r.entropi)+(r.taban?' (taban '+ondalik(r.taban.entropi)+')':'')}},
      {b:'Durum',v:function(r){return r.ihlal?'Bozuldu':'Normal'}}],[C],'');
    var B=R.birim&&typeof R.birim==='object'?R.birim:{};
    ['kart','teknik','sekil_aile','kutuphane','kod'].forEach(function(t){
      if(!prDizi(B[t]).length)return;
      puBolum(k,'Birimler: '+PR_TUR[t],[{b:'Değer',v:function(r){return String(r.deger)}},{b:'Aile',v:function(r){return r.aile||'—'}},
        {b:'Oy',s:'ad-sayi',v:function(r){return sayi(r.n)}},{b:'Oran',s:'ad-sayi',v:function(r){return prYuzde(r.oran)}},{b:'Wilson alt',s:'ad-sayi',v:function(r){return prYuzde(r.wilson)}},
        {b:'Kaynak + / −',s:'ad-sayi',v:function(r){return sayi(r.kaynak_art)+' / '+sayi(r.kaynak_eks)}},{b:'Yönetim',v:function(r){return prYon(r.yon)}},
        {b:'Çarpan',s:'ad-sayi',v:function(r){return ondalik(r.eski)+' → '+ondalik(r.yeni)}},{b:'Durum',v:function(r){return r.kara?'Kara liste':r.onayli?'Onaylı':'Onaysız'}}],B[t],'');
    });
    if(!Object.keys(B).length)k.appendChild(el('p','ad-bos','Bu hafta özet birimi yok.'));
    var E=R.etiket||{},etKol=[{b:'Etiket',v:function(r){return puEtiket(r.kod)}},{b:'Bu hafta',s:'ad-sayi',v:function(r){return sayi(r.bu)}},
      {b:'Önceki hafta',s:'ad-sayi',v:function(r){return sayi(r.onceki)}},{b:'Değişim',s:'ad-sayi',v:function(r){return (r.degisim>0?'+':'')+sayi(r.degisim)}}];
    puBolum(k,'En sık sorun etiketleri',etKol,prDizi(E.eksi),'Bu hafta sorun etiketi yok.');
    puBolum(k,'En sık beğeni etiketleri',etKol,prDizi(E.arti),'Bu hafta beğeni etiketi yok.');
    var HT=R.hata||{};
    puBolum(k,'AI çağrıları ve hata oranı',[{b:'Özellik',v:function(r){return r.feature}},{b:'Çağrı',s:'ad-sayi',v:function(r){return sayi(r.n)}},
      {b:'Hata',s:'ad-sayi',v:function(r){return sayi(r.n_fail)}}],prDizi(R.llm).concat([{feature:'Toplam · '+prYuzde(HT.oran),n:HT.cagri||0,n_fail:HT.hata||0}]),'');
    puBolum(k,'Geliştir / Benzerini yap',[{b:'Tür',v:function(r){return r.tur==='benzer'?'Benzerini yap':r.tur==='gelistir'?'Geliştir':r.tur}},{b:'Durum',v:function(r){return r.durum}},
      {b:'Sayı',s:'ad-sayi',v:function(r){return sayi(r.n)}}],prDizi(R.gelistir),'Bu hafta türev yok.');
    var O=R.ornek;
    if(O&&typeof O==='object')puBolum(k,'Örnek havuzu',[{b:'Aktif',s:'ad-sayi',v:function(r){return sayi(r.aktif)}},{b:'Gizli',s:'ad-sayi',v:function(r){return sayi(r.gizli)}},
      {b:'Eklenen',s:'ad-sayi',v:function(r){return sayi(r.eklenen)}},{b:'Örnekli üretim',s:'ad-sayi',v:function(r){return sayi(r.iz)}},{b:'Kopyaya yakın',s:'ad-sayi',v:function(r){return sayi(r.kopya)}}],[O],'');
    puBolum(k,'Kural adayları',[{b:'Etiket',v:function(r){return puEtiket(r.etiket)}},{b:'Yön',v:function(r){return r.yon==='eks'?'Sorunlu':'İyi'}},
      {b:'Hedef',v:function(r){return r.hedef?(PU_HEDEF[r.hedef]||r.hedef):'—'}},{b:'Aile',v:function(r){return r.aile||'—'}},{b:'Durum',v:function(r){return r.durum}}],prDizi(R.aday),'Bu hafta kural adayı yok.');
    puBolum(k,'Serbest notlar',[{b:'Gün',v:function(r){return r.day}},{b:'Hedef',v:function(r){return PU_HEDEF[r.hedef]||r.hedef}},{b:'Yıldız',s:'ad-sayi',v:function(r){return sayi(r.yildiz)}},
      {b:'Hesap',v:function(r){return r.yonetim?'Yönetim':'Diğer'}},{b:'Not',v:function(r){return r.not==null?'—':String(r.not)}}],prDizi(R.notlar),'Bu hafta not yok.');
    if(R.kirpildi)k.appendChild(el('p','ad-m-satir','Rapor 16 KB sınırı için kısaltıldı; listelerin sonu kırpıldı.'));
    var ul=el('ul','ad-m-dipnot');
    ['Rapor yalnız görünür; hiçbir istem, seçim ya da ayar kendiliğinden değişmez.',
     'Onay: 28 günde en az 3 bağımsız uygun kaynak aynı yönde, karşı yön en çok %25, en az 2 farklı gün; ya da yönetim oyu. Yönetim reddi müşteri çoğunluğunu geçer.',
     'Çarpan son 12 hafta, yönetim ×3; 5 oydan azsa ya da onaysızsa 1. Haftalık değişim en çok ±0,2.'].forEach(function(t){ul.appendChild(el('li',null,t))});
    k.appendChild(ul);
  }
  function prHaftalar(j){
    var s=$('#ad-m-puan-hafta');if(!s)return;
    var sec=s.value;s.textContent='';
    var o=el('option',null,'Son hafta');o.value='';s.appendChild(o);
    prDizi(j.haftalar).forEach(function(h){var x=el('option',null,h.hafta+(h.adim<5?' (eksik)':''));x.value=h.hafta;s.appendChild(x)});
    s.value=sec;if(s.value!==sec)s.value='';
  }
  function puanRaporYukle(){
    var k=$('#ad-m-puan-rapor');if(!k)return;
    var s=$('#ad-m-puan-hafta'),h=s&&/^\d{4}-W\d{2}$/.test(s.value)?s.value:'',n=++PR.nes;
    k.setAttribute('aria-busy','true');
    istek('/app/admin/puan-rapor'+(h?'?hafta='+h:'')).then(function(j){
      if(n!==PR.nes)return;
      k.removeAttribute('aria-busy');
      if(j._s===200&&j.ok!==false){prHaftalar(j);prCiz(j);return}
      k.textContent='';
      k.appendChild(el('p','ad-bos',j._s===503&&j.error==='migration_pending'?'Rapor tablosu henüz yok (Kod: migration_pending).':mHata(j)));
    });
  }
  (function(){var s=$('#ad-m-puan-hafta');if(s)s.addEventListener('change',puanRaporYukle)})();
  /* kullanıcı tablosu: ilk hücre düğme (Enter/Boşluk ile açılır); açılan kırılım GET /app/admin/cost?user=ID (aynı süzgeç) */
  function maliyetKulTablo(j){
    $('#ad-m-kul-say').textContent=j.user_sayi>(j.by_user||[]).length?'· ilk '+sayi((j.by_user||[]).length)+' / toplam '+sayi(j.user_sayi):'· '+sayi(j.user_sayi||0);
    var tb=tablo($('#ad-m-kullanici'),[
      {b:'Kullanıcı',v:function(r){var b=el('button','ad-m-satir-dugme',kulAd(r));b.type='button';b.setAttribute('data-uid',String(r.user_id));b.setAttribute('data-odak-anahtar','mk-'+r.user_id);
        b.setAttribute('aria-controls','ad-m-kdetay');b.setAttribute('aria-expanded',MH.kul===r.user_id?'true':'false');return b}},
      {b:'Çağrı',s:'ad-sayi',v:function(r){return sayi(r.n)}},
      {b:'Başarısız',s:'ad-sayi',v:function(r){return sayi(r.n_fail)}},
      {b:'Giriş token',s:'ad-sayi',v:function(r){return sayi(r.tok_in)}},
      {b:'Çıkış token',s:'ad-sayi',v:function(r){return sayi(r.tok_out)}},
      {b:'USD',s:'ad-sayi',v:function(r){return usd(r.usd)}},
      {b:'$/çağrı',s:'ad-sayi',v:function(r){return usd(cagriBasi(r))}}],j.by_user||[],'Seçili aralıkta çağrı yok.');
    if(MH.kul!=null&&!(j.by_user||[]).some(function(r){return r.user_id===MH.kul}))detayKapat(false);
    else if(MH.kul!=null)detayYukle(MH.kul,null);
    if(tb)tb.addEventListener('click',function(ev){var b=ev.target.closest('button[data-uid]');if(!b||bosMu(b))return;var u=Number(b.getAttribute('data-uid'));if(MH.kul===u){detayKapat(true);return}detayYukle(u,b)});
  }
  function detayKapat(odak){
    var s=$('#ad-m-kdetay'),u=MH.kul;MH.kul=null;MH.knes++;s.hidden=true;$('#ad-m-kdetay-tablo').textContent='';
    $$('#ad-m-kullanici button[data-uid]').forEach(function(b){b.setAttribute('aria-expanded','false')});
    if(odak&&u!=null)odakVer([$('#ad-m-kullanici button[data-uid="'+u+'"]'),'#ad-m-kullanici']);
  }
  function detayYukle(u,dugme){
    var g=++MH.knes,s=$('#ad-m-kdetay'),bas=$('#ad-m-kdetay-bas'),kap=$('#ad-m-kdetay-tablo');
    MH.kul=u;
    $$('#ad-m-kullanici button[data-uid]').forEach(function(b){b.setAttribute('aria-expanded',Number(b.getAttribute('data-uid'))===u?'true':'false')});
    var r=(MH.j&&MH.j.by_user||[]).filter(function(x){return x.user_id===u})[0];
    bas.textContent=(r?kulAd(r):'Kullanıcı #'+u)+' · özellik kırılımı';
    s.hidden=false;s.setAttribute('aria-busy','true');
    var bitir=dugme?mesgul(dugme,'Yükleniyor…'):null;
    var q=maliyetSorgu();
    istek('/app/admin/cost'+(q?q+'&':'?')+'user='+encodeURIComponent(String(u))).then(function(j){
      if(bitir)bitir();
      if(g!==MH.knes)return;
      s.removeAttribute('aria-busy');
      if(j._s!==200){kap.textContent='';kap.appendChild(el('p','ad-hata',mHata(j)));return}
      if(j.user&&j.user.email)bas.textContent=j.user.email+' · özellik kırılımı';
      tablo(kap,metrikKol({b:'Özellik',v:function(x){return adHucre(x.feature,x)}}),j.by_feature||[],'Bu kullanıcının seçili aralıkta çağrısı yok.');
      if(dugme)odakVer([bas]);
    });
  }
  /* fiyat tablosu: her modelin bugün geçerli satırı "Güncel"; çağrısı olup fiyatı hiç olmayan ve AI video listesindeki fiyatsız modeller kırmızı */
  function fiyatCiz(j){
    var P=j.prices||[],bugun=j.bugun_gun||'',guncel={},var_={},satir=[];
    if(bugun)$('#ad-m-p-gun').max=bugun;
    P.forEach(function(p){var_[p.model]=1;if(!guncel[p.model]&&p.gecerli_gun<=bugun)guncel[p.model]=p});
    P.forEach(function(p){satir.push({p:p,guncel:guncel[p.model]===p})});
    var eksik={};
    (j.fiyatsiz_modeller||[]).concat((j.aivideo_modeller||[]).map(function(m){return {model:m,n:0}})).forEach(function(r){if(!var_[r.model]&&!eksik[r.model]){eksik[r.model]=1;satir.push({p:{model:r.model},yok:true})}});
    tablo($('#ad-m-fiyat'),[
      {b:'Model',v:function(r){return r.p.model}},
      {b:'Geçerli gün',v:function(r){return r.yok?'—':r.p.gecerli_gun}},
      {b:'Giriş',s:'ad-sayi',v:function(r){return r.yok?'—':ondalik(r.p['in'])}},
      {b:'Çıkış',s:'ad-sayi',v:function(r){return r.yok?'—':ondalik(r.p.out)}},
      {b:'Önbellek okuma',s:'ad-sayi',v:function(r){return r.yok?'—':ondalik(r.p.cache_read)}},
      {b:'Yazma 5 dk',s:'ad-sayi',v:function(r){return r.yok?'—':ondalik(r.p.cache_write_5m)}},
      {b:'Yazma 1 sa',s:'ad-sayi',v:function(r){return r.yok?'—':ondalik(r.p.cache_write_1h)}},
      {b:'Kaynak',s:'ad-uzun',v:function(r){return r.yok?'—':(r.p.kaynak||'—')}},
      {b:'Güncellendi',v:function(r){return r.yok?'—':zamanTz(r.p.updated_at)}},
      {b:'Durum',v:function(r){return r.yok?tanimsiz():r.guncel?'Güncel':r.p.gecerli_gun>bugun?'İleri tarihli':'Geçmiş'}},
      {b:'İşlem',v:function(r){if(!r.yok&&!r.guncel)return '';var b=el('button','btn btn-cizgi btn-kucuk','Forma al');b.type='button';b.setAttribute('data-odak-anahtar','mf-'+r.p.model);
        b.setAttribute('aria-label',r.p.model+' fiyatını forma al');b.addEventListener('click',function(){formaAl(r.p)});return b}}],satir,'Henüz fiyat yok. Aşağıdaki formdan ekle.');
    var dl=$('#ad-m-modeller'),m={};dl.textContent='';
    P.concat(j.by_model||[],j.fiyatsiz_modeller||[]).forEach(function(r){if(r.model)m[r.model]=1});(j.aivideo_modeller||[]).forEach(function(x){m[x]=1});
    Object.keys(m).sort(function(a,b){return a.localeCompare(b,'tr')}).forEach(function(x){var o=el('option');o.value=x;dl.appendChild(o)});
  }
  var P_ALAN=[['#ad-m-p-in','in'],['#ad-m-p-out','out'],['#ad-m-p-cr','cache_read'],['#ad-m-p-cw5','cache_write_5m'],['#ad-m-p-cw1h','cache_write_1h']];
  function formaAl(p){
    $('#ad-m-p-model').value=p.model||'';
    P_ALAN.forEach(function(a){var v=p[a[1]];$(a[0]).value=sonlu(v)?String(v):''});
    $('#ad-m-p-kaynak').value=p.kaynak||'';
    $('#ad-m-fiyat-hata').textContent='';
    odakVer([sonlu(p['in'])?'#ad-m-p-kaynak':'#ad-m-p-in']);
  }
  function alanHata(form,kutu,m,yer){
    $$('[aria-invalid]',form).forEach(function(x){x.removeAttribute('aria-invalid')});
    $(yer).textContent=m;
    if(kutu){kutu.setAttribute('aria-invalid','true');odakVer([kutu])}
  }
  function sayiAl(q,min,max){var x=$(q),s=x.value.trim();if(s==='')return x.validity&&x.validity.badInput?{v:NaN,ok:false,x:x}:{bos:true};var v=Number(s);return {v:v,ok:isFinite(v)&&v>=min&&v<=max,x:x}}
  function fiyatGonder(){
    var f=$('#ad-m-fiyat-form'),b=$('#ad-m-fiyat-kaydet');if(bosMu(b))return;
    var model=$('#ad-m-p-model').value.trim(),govdeP={model:model};
    if(!/^claude-[a-z0-9.-]{1,60}$/.test(model)){alanHata(f,$('#ad-m-p-model'),M_HATA.model,'#ad-m-fiyat-hata');return}
    for(var i=0;i<P_ALAN.length;i++){var a=sayiAl(P_ALAN[i][0],0,1000);if(a.bos||!a.ok){alanHata(f,$(P_ALAN[i][0]),M_HATA[P_ALAN[i][1]],'#ad-m-fiyat-hata');return}govdeP[P_ALAN[i][1]]=a.v}
    govdeP.kaynak=$('#ad-m-p-kaynak').value.trim();
    var bugun=MH.j&&MH.j.bugun_gun||'',gx=$('#ad-m-p-gun'),gun=gx.value;
    if(gx.validity&&gx.validity.badInput||gun&&(!/^\d{4}-\d{2}-\d{2}$/.test(gun)||gun<gx.min||bugun&&gun>bugun)){alanHata(f,gx,M_HATA.gecerli_gun,'#ad-m-fiyat-hata');return}
    if(gun&&gun!==bugun)govdeP.gecerli_gun=gun;
    var gunMetin=govdeP.gecerli_gun?govdeP.gecerli_gun+' gününden':'bugünden (İstanbul günü)';
    alanHata(f,null,'','#ad-m-fiyat-hata');
    function gonder(){
      var bitir=mesgul(b,'Kaydediliyor…');
      istek('/app/admin/cost-price','POST',govdeP).then(function(j){
        bitir();
        if(j._s!==200){if(j._s===503&&j.error==='migration_pending'){bildir('Maliyet tabloları henüz yok (Kod: migration_pending).','uyari');return}
          if(j._s===400||j._s===403||j._s===409||j._s===415||j._s===0){var k=kod(j),hx={model:'#ad-m-p-model',kaynak:'#ad-m-p-kaynak',gecerli_gun:'#ad-m-p-gun',gecerli_gun_dolu:'#ad-m-p-gun'};P_ALAN.forEach(function(p){hx[p[1]]=p[0]});alanHata(f,hx[k]?$(hx[k]):null,mHata(j),'#ad-m-fiyat-hata');return}
          cevapHata(j);return}
        bildir('Fiyat kaydedildi: '+model+' ('+gunMetin+' geçerli).','ok');gx.value='';
        maliyetYukle(null);
      });
    }
    if(onayVar())onaySor(b,{baslik:'Fiyat kaydedilsin mi?',metin:model+' için '+gunMetin+' geçerli fiyat kaydedilecek.'+(govdeP.gecerli_gun?' Bu tarihten önceki fiyatsız günler fiyatsız kalır.':' Önceki günlerin maliyeti değişmez.'),tamam:'Kaydet'},gonder);
    else gonder();
  }
  function ayarDoldur(j){
    var s=$('#ad-m-avmodel'),A=j.ayar||{},L=j.aivideo_modeller||[];
    var mevcut=A.aivideo_model?A.aivideo_model.deger:'';
    if(MH.ayarDoldu&&s.options.length===L.length+1)return;
    while(s.options.length>1)s.remove(1);
    L.forEach(function(m){var o=el('option',null,m);o.value=m;s.appendChild(o)});
    $('#ad-m-kur').value=A.kur_try?A.kur_try.deger:'';
    $('#ad-m-tavan-g').value=A.gunluk_usd_tavan?A.gunluk_usd_tavan.deger:'';
    s.value=L.indexOf(mevcut)>=0?mevcut:'';
    /* F13-2a puan bayrakları: kayıtlı değer yoksa 0 (pay boş = 20); data-ilk yalnız değişeni göndermek için */
    $$('.ad-m-bayrak').forEach(function(x){var a=A[x.getAttribute('data-anahtar')],v=a&&/^\d{1,2}$/.test(String(a.deger))?String(a.deger):(x.tagName==='SELECT'?'0':'');
      if(x.tagName==='SELECT'&&!x.querySelector('option[value="'+v+'"]'))v='0';x.value=v;x.setAttribute('data-ilk',v)});
    /* F18-9 seslendirme modeli: izin listesi sunucudan (tts_modeller); boş = varsayılan/genel ayar */
    var TL=j.tts_modeller||[];
    $$('.ad-m-tts').forEach(function(x){while(x.options.length>1)x.remove(1);TL.forEach(function(m){var o=el('option',null,ttsAd(m));o.value=m;x.appendChild(o)});
      var a=A[x.getAttribute('data-anahtar')],v=a&&TL.indexOf(String(a.deger))>=0?String(a.deger):'';x.value=v;x.setAttribute('data-ilk',v)});
    ttsAbDoldur(j);
    MH.ayarDoldu=true;
  }
  /* ElevenLabs model kimliği → seçici etiketi (bilinmeyen kimlik olduğu gibi) */
  var TTS_AD={eleven_multilingual_v2:'v2 · eleven_multilingual_v2',eleven_v3:'v3 · eleven_v3',eleven_v4:'v4 · eleven_v4'};
  function ttsAd(m){return Object.prototype.hasOwnProperty.call(TTS_AD,m)?TTS_AD[m]:m}
  /* ---- F18-9 Ses modeli A/B: POST /app/admin/tts-ab → seçilen 1–3 modelin MP3'ü base64 (yalnız yönetim, günde 10, ≤300 karakter).
     Model kutuları tts_modeller'dan; ilk işaretler tts_ab.modeller_varsayilan (v2 + v3).
     CSP media-src data: içermez; base64 Blob'a çevrilip blob: URL ile çalınır, yeni sonuçta eskiler bırakılır. */
  var AB={url:[],max:300};
  function ttsAbDoldur(j){
    var t=j.tts_ab||{},s=$('#ad-m-ttsab-ses'),L=t.sesler||[],ms=$('#ad-m-ttsab-model-sira'),TL=j.tts_modeller||[],V=t.modeller_varsayilan||TL.slice(0,2);
    if(sonlu(t.max_metin))AB.max=t.max_metin;
    $('#ad-m-ttsab-metin').setAttribute('maxlength',String(AB.max));
    while(s.options.length>1)s.remove(1);
    L.forEach(function(v){var o=el('option',null,v.ad+' · '+(v.cok?'çok dilli':String(v.dil||'').toUpperCase()));o.value=v.id;s.appendChild(o)});/* lint-izin: dil kodu ASCII anahtar (tr, en), Türkçe harf içermez */
    if(ms){ms.textContent='';TL.forEach(function(m,i){var w=el('span','secim'),c=el('input'),l=el('label',null,ttsAd(m));c.type='checkbox';c.name='ttsab-model';c.id='ad-m-ttsab-m'+i;c.value=m;c.checked=V.indexOf(m)>=0;l.htmlFor=c.id;w.appendChild(c);w.appendChild(l);ms.appendChild(w)})}
    ttsAbSay();
  }
  function ttsAbSay(){var m=$('#ad-m-ttsab-metin').value;$('#ad-m-ttsab-say').textContent=Array.from(m).length+'/'+AB.max+' karakter'}
  function ttsAbBirak(){AB.url.forEach(function(u){try{URL.revokeObjectURL(u)}catch(pz){}});AB.url=[]}
  function b64Blob(b){var s=atob(b),n=s.length,a=new Uint8Array(n);for(var i=0;i<n;i++)a[i]=s.charCodeAt(i);return new Blob([a],{type:'audio/mpeg'})}
  function ttsAbCiz(j){
    var k=$('#ad-m-ttsab-sonuc');ttsAbBirak();k.textContent='';
    (j.sonuc||[]).forEach(function(r){
      var w=el('div','alan-k');w.appendChild(el('p','ad-m-form-bas',ttsAd(r.model)));
      if(r.ok&&typeof r.b64==='string'){
        var a=el('audio');a.controls=true;a.preload='metadata';a.setAttribute('aria-label',ttsAd(r.model)+' ses örneği');
        try{var u=URL.createObjectURL(b64Blob(r.b64));AB.url.push(u);a.src=u}catch(pz){}
        w.appendChild(a);w.appendChild(el('p','ince',altMetin([sayi(r.ms)+' ms',sayi(Math.round((r.bayt||0)/1024))+' KB'])));
      }else w.appendChild(el('p','ad-hata','Üretilemedi'+(r.neden||r.code||r.hata?' ('+(r.neden||r.code||r.hata)+')':'')+(r.status?' · HTTP '+r.status:'')+(sonlu(r.ms)?' · '+sayi(r.ms)+' ms':'')));
      k.appendChild(w);
    });
    k.appendChild(el('p','ince','Ses: '+(j.ses||'—')+' · dil: '+(j.dil||'—')+' · bugün kalan deneme: '+sayi(j.kalan)));
    k.hidden=false;
  }
  function ttsAbGonder(){
    var f=$('#ad-m-ttsab-form'),b=$('#ad-m-ttsab-kaydet');if(bosMu(b))return;
    var mx=$('#ad-m-ttsab-metin'),m=mx.value.trim(),g={metin:m},sv=$('#ad-m-ttsab-ses').value;
    if(!m){alanHata(f,mx,M_HATA.metin_bos,'#ad-m-ttsab-hata');return}
    if(Array.from(m).length>AB.max){alanHata(f,mx,M_HATA.metin_uzun,'#ad-m-ttsab-hata');return}
    if(sv)g.ses=sv;
    var mk=$$('#ad-m-ttsab-model-sira input'),sec=mk.filter(function(x){return x.checked}).map(function(x){return x.value});
    if(mk.length){if(sec.length<1||sec.length>3){alanHata(f,mk[0],M_HATA.model_gecersiz,'#ad-m-ttsab-hata');return}g.modeller=sec}
    alanHata(f,null,'','#ad-m-ttsab-hata');
    var bitir=mesgul(b,'Seslendiriliyor…');
    istek('/app/admin/tts-ab','POST',g).then(function(j){
      bitir();
      if(j._s!==200){if(j._s===400||j._s===403||j._s===415||j._s===429||j._s===503||j._s===0){var c=kod(j);alanHata(f,c==='metin_bos'||c==='metin_uzun'?mx:c==='ses_gecersiz'?$('#ad-m-ttsab-ses'):c==='model_gecersiz'?$('#ad-m-ttsab-model-sira input'):null,mHata(j),'#ad-m-ttsab-hata');return}
        cevapHata(j);return}
      ttsAbCiz(j);
      bildir('Klipler hazır; dinleyip karşılaştır. Kalan deneme: '+sayi(j.kalan)+'.','ok');
    });
  }
  function ayarGonder(){
    var f=$('#ad-m-ayar-form'),b=$('#ad-m-ayar-kaydet');if(bosMu(b))return;
    var g={},k=sayiAl('#ad-m-kur',1,1000),t=sayiAl('#ad-m-tavan-g',0,10000),m=$('#ad-m-avmodel').value;
    if(!k.bos){if(!k.ok){alanHata(f,k.x,M_HATA.kur_try,'#ad-m-ayar-hata');return}g.kur_try=k.v}
    if(!t.bos){if(!t.ok){alanHata(f,t.x,M_HATA.gunluk_usd_tavan,'#ad-m-ayar-hata');return}g.gunluk_usd_tavan=t.v}
    if(m)g.aivideo_model=m;
    var BU={puan_kontrol_pay:50,puan_rapor:1},bh=null;
    $$('.ad-m-bayrak').forEach(function(x){if(bh)return;var a=x.getAttribute('data-anahtar'),v=x.value.trim();if(v===''||v===x.getAttribute('data-ilk'))return;
      var n=Number(v);if(!/^\d{1,2}$/.test(v)||n>(BU[a]==null?3:BU[a])){bh=x;return}g[a]=n});
    if(bh){alanHata(f,bh,M_HATA[bh.getAttribute('data-anahtar')],'#ad-m-ayar-hata');return}
    $$('.ad-m-tts').forEach(function(x){var v=x.value;if(v!==(x.getAttribute('data-ilk')||''))g[x.getAttribute('data-anahtar')]=v});
    if(!Object.keys(g).length){alanHata(f,null,M_HATA.empty,'#ad-m-ayar-hata');return}
    alanHata(f,null,'','#ad-m-ayar-hata');
    function gonder(){
      var bitir=mesgul(b,'Kaydediliyor…');
      istek('/app/admin/cost-ayar','POST',g).then(function(j){
        bitir();
        if(j._s!==200){if(j._s===503&&j.error==='migration_pending'){bildir('Maliyet tabloları henüz yok (Kod: migration_pending).','uyari');return}
          if(j._s===400||j._s===403||j._s===415||j._s===0){var c=kod(j),hx={kur_try:'#ad-m-kur',gunluk_usd_tavan:'#ad-m-tavan-g',aivideo_model:'#ad-m-avmodel',tts_model:'#ad-m-tts_model',tts_model_viral:'#ad-m-tts_model_viral'};if(/^puan_[a-z_]+$/.test(c))hx[c]='#ad-m-'+c;alanHata(f,hx[c]?$(hx[c]):null,mHata(j),'#ad-m-ayar-hata');return}
          cevapHata(j);return}
        var ad={kur_try:'USD/TRY kuru',gunluk_usd_tavan:'günlük tavan',aivideo_model:'AI video modeli',puan_kutuphane:'puan kütüphane bayrağı',puan_ornek:'puan örnek bayrağı',puan_agirlik:'puan ağırlık bayrağı',puan_rapor:'puan rapor bayrağı',puan_kontrol_pay:'kontrol kolu payı',tts_model:'seslendirme modeli',tts_model_viral:'viral mod seslendirme modeli'},dg=(j.degisen||[]).map(function(x){return ad[x]||x});
        bildir(dg.length?'Ayarlar kaydedildi: '+dg.join(', ')+'.':'Değişiklik yok; değerler zaten aynı.',dg.length?'ok':'uyari');
        MH.ayarDoldu=false;maliyetYukle(null);
      });
    }
    if(onayVar())onaySor(b,{baslik:'Ayarlar kaydedilsin mi?',metin:'Kur, günlük AI video tavanı, model seçimleri (seslendirme dahil) ve puan bayrakları hemen geçerli olur; değişiklik kayda geçer.',tamam:'Kaydet'},gonder);
    else gonder();
  }
  var LOG_AD={kur_try:'USD/TRY kuru',gunluk_usd_tavan:'Günlük AI video tavanı',aivideo_model:'AI video modeli',puan_kutuphane:'Puan: sahne kütüphanesi',puan_ornek:'Puan: örnek sahne kodları',puan_agirlik:'Puan: seçim ağırlıkları',puan_rapor:'Puan: haftalık rapor',puan_kontrol_pay:'Puan: kontrol kolu payı',tts_model:'Seslendirme modeli',tts_model_viral:'Seslendirme modeli: viral mod'};
  function logDeger(s,fiyat){
    if(s==null||s==='')return '—';
    if(!fiyat)return String(s);
    var p;try{p=JSON.parse(s)}catch(pz){return '—'}
    if(!p||typeof p!=='object')return '—';
    return altMetin([p.gecerli_gun,'giriş '+ondalik(p['in']),'çıkış '+ondalik(p.out),'okuma '+ondalik(p.cache_read),'5 dk '+ondalik(p.cache_write_5m),'1 sa '+ondalik(p.cache_write_1h),p.kaynak?'kaynak: '+p.kaynak:'']);
  }
  function logCiz(j){
    tablo($('#ad-m-log'),[
      {b:'Zaman',v:function(r){return zamanTz(r.ts)}},
      {b:'Yönetici',v:function(r){return r.admin_email||(r.admin_id==null?'Sistem':'Kullanıcı #'+r.admin_id)}},
      {b:'Alan',v:function(r){var a=String(r.alan||'');return a.indexOf('price:')===0?'Fiyat: '+a.slice(6):(LOG_AD[a]||a)}},
      {b:'Eski',s:'ad-uzun',v:function(r){return logDeger(r.eski,String(r.alan||'').indexOf('price:')===0)}},
      {b:'Yeni',s:'ad-uzun',v:function(r){return logDeger(r.yeni,String(r.alan||'').indexOf('price:')===0)}}],j.log||[],'Henüz değişiklik yok.');
  }
  /* CSV: istemcide, son yüklenen özetten. Formül enjeksiyonuna karşı = + - @ sekme ve satır başıyla başlayan hücrelere ' eklenir. */
  function csvHucre(v){var s=v==null?'':String(v);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
  function csvIndir(){
    var j=MH.j;if(!j){mHataYaz('Önce veriyi yükle.');return}
    var bas=['bolum','anahtar','n','n_fail','tok_in','tok_out','cache_read','cache_write','usd','tasarruf_usd','fiyatsiz'],sat=[bas];
    function ekle(b,a,r){sat.push([b,a,r.n,r.n_fail,r.tok_in,r.tok_out,r.cache_read,r.cache_write,r.usd,r.tasarruf_usd,r.fiyatsiz])}
    ekle('toplam',j.from+'/'+j.to,j.totals||{});
    (j.by_day||[]).forEach(function(r){ekle(j.grup==='ay'?'ay':'gun',r.gun+' '+r.feature,r)});
    (j.by_feature||[]).forEach(function(r){ekle('ozellik',r.feature,r)});
    (j.by_model||[]).forEach(function(r){ekle('model',r.model,r)});
    (j.by_user||[]).forEach(function(r){ekle('kullanici',r.user_id===0?'0 (ziyaretçi/sistem/silinmiş hesaplar)':(r.email||'#'+r.user_id),r)});
    (j.by_plan||[]).forEach(function(r){ekle('plan',r.plan,r)});
    (j.by_site||[]).forEach(function(r){ekle('site',r.site||'',r)});
    var metin='﻿'+sat.map(function(r){return r.map(csvHucre).join(',')}).join('\r\n')+'\r\n';
    var u=URL.createObjectURL(new Blob([metin],{type:'text/csv;charset=utf-8'})),a=el('a');
    a.href=u;a.download='smc-maliyet-'+j.from+'-'+j.to+(j.site?'-'+j.site:'')+'.csv';a.hidden=true;
    d.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},1000);
    bildir('CSV indirildi. Dosya kullanıcı e-posta adreslerini içerir (KVKK); paylaşma, işin bitince sil.','uyari');
  }
  (function(){
    var fm=$('#ad-m-filtre');if(!fm)return;
    fm.addEventListener('submit',function(ev){ev.preventDefault();var b=$('#ad-m-uygula');if(bosMu(b))return;detayKapat(false);maliyetYukle(b)});
    ['#ad-m-grup','#ad-m-site','#ad-m-tz'].forEach(function(q){$(q).addEventListener('change',function(){detayKapat(false);maliyetYukle(null)})});
    ['#ad-m-from','#ad-m-to'].forEach(function(q){$(q).addEventListener('input',function(){if($(q).hasAttribute('aria-invalid'))mHataYaz('')})});
    $('#ad-m-csv').addEventListener('click',csvIndir);
    $('#ad-m-gorunum').addEventListener('click',function(){MH.tablo=!MH.tablo;if(MH.j)grafikCiz(MH.j);else this.setAttribute('aria-pressed',MH.tablo?'true':'false')});
    $('#ad-m-kdetay-kapat').addEventListener('click',function(){detayKapat(true)});
    $('#ad-m-kdetay').addEventListener('keydown',function(ev){if(ev.key==='Escape'){ev.preventDefault();detayKapat(true)}});
    $('#ad-m-fiyat-form').addEventListener('submit',function(ev){ev.preventDefault();fiyatGonder()});
    $('#ad-m-ayar-form').addEventListener('submit',function(ev){ev.preventDefault();ayarGonder()});
    $('#ad-m-ttsab-form').addEventListener('submit',function(ev){ev.preventDefault();ttsAbGonder()});
    $('#ad-m-ttsab-metin').addEventListener('input',function(){this.removeAttribute('aria-invalid');ttsAbSay()});
    $$('#ad-m-fiyat-form .kutu, #ad-m-ayar-form .kutu').forEach(function(x){x.addEventListener('input',function(){x.removeAttribute('aria-invalid')})});
  })();

  /* S fazı izleme: Özet sekmesinde "Kütüphane kullanımı" kartı (GET /app/admin/kutuphane; yalnız yönetici, öteki herkese 404).
     Yalnız okuma, İstanbul günü. Kart JS ile kurulur; özet yüklenince ve "Yenile" ile yüklenir. E-posta kullanıcı verisidir:
     tablo() hücreleri textContent ile yazar (HTML dizgisi yok). Dil <html lang>'dan (en → EN, öteki TR). */
  var KK_METIN={
    tr:{baslik:'Kütüphane kullanımı',yenile:'Yenile',yukleniyor:'Yükleniyor…',
      bugun:'Bugün ({gun}, İstanbul): {adet} yükleme · {mb} MB · günlük sayaç {sayac} yükleme, {hesap} hesap',
      saklanan:'Saklanan (MB)',dosya:'Dosya',hesap:'Kullanan hesap',yarim:'Yarım kalan yükleme',yarimAlt:'{n} tanesi 1 saatten eski',
      yakinDepo:'Kotaya yakın (depo)',yakinDepoAlt:'{adet} dosya · {bayt} dolu',yakinGun:'Kotaya yakın (bugün)',yakinGunAlt:'en az {n} yükleme',
      editor:'Editör projesi',editorAlt:'{hesap} hesap · son 7 günde {son7}',editorYok:'yok',
      gunlerBas:'Son 7 gün (İstanbul)',gun:'Gün',yukleme:'Yükleme',mb:'MB',buyukBas:'En çok yer kaplayan 5 hesap',
      kullanici:'Kullanıcı',eposta:'E-posta',kota:'Kota doluluğu',yuzde:'%{n}',bos:'Henüz yükleme yok.',
      yok:'Kütüphane tabloları henüz yok (Kod: migration_pending).',hata:'Kullanım okunamadı. Biraz sonra yeniden dene. (Kod: {kod})',
      not1:'K0 kotası kullanıcı başı {mb} MB, {adet} dosya ve günde {gun} yükleme; kotanın %{esik} ve üstü "yakın" sayılır.',
      not2:'Günlük sayaç açılan her yüklemeyi sayar (sonradan silinenler dahil); hangi hesaba ait olduğu sayaçtan çıkarılamaz.',
      not3:'Silinen dosyalar günlük satırlarda görünmez; küçük resimler MB toplamına girmez.'},
    en:{baslik:'Library usage',yenile:'Refresh',yukleniyor:'Loading…',
      bugun:'Today ({gun}, Istanbul): {adet} uploads · {mb} MB · daily counter {sayac} uploads, {hesap} accounts',
      saklanan:'Stored (MB)',dosya:'Files',hesap:'Accounts using it',yarim:'Unfinished uploads',yarimAlt:'{n} older than 1 hour',
      yakinDepo:'Near quota (storage)',yakinDepoAlt:'{adet} by files · {bayt} by size',yakinGun:'Near quota (today)',yakinGunAlt:'at least {n} uploads',
      editor:'Editor projects',editorAlt:'{hesap} accounts · {son7} in last 7 days',editorYok:'none',
      gunlerBas:'Last 7 days (Istanbul)',gun:'Day',yukleme:'Uploads',mb:'MB',buyukBas:'Top 5 accounts by storage',
      kullanici:'User',eposta:'Email',kota:'Quota used',yuzde:'{n}%',bos:'No uploads yet.',
      yok:'Library tables do not exist yet (Code: migration_pending).',hata:'Could not load usage. Try again in a moment. (Code: {kod})',
      not1:'K0 quota per user: {mb} MB, {adet} files and {gun} uploads a day; {esik}% of a quota or more counts as "near".',
      not2:'The daily counter counts every upload started (including later deleted ones); it cannot tell which account it belongs to.',
      not3:'Deleted files do not show in the daily rows; thumbnails are not included in MB totals.'}
  };
  var KK_DIL=/^en\b/i.test(d.documentElement.lang||'')?'en':'tr',KK=KK_METIN[KK_DIL],KK_YER=KK_DIL==='en'?'en-US':'tr-TR',KKS={nes:0};
  function kkT(k,p){return String(KK[k]).replace(/\{(\w+)\}/g,function(x,a){return p&&p[a]!=null?p[a]:x})}
  function kkSayi(n,o){var v=Number(n);if(n==null||!isFinite(v))return '—';try{return v.toLocaleString(KK_YER,o)}catch(e){return String(v)}}
  function kkMb(n){return kkSayi(n,{maximumFractionDigits:1})}
  function kkKur(){
    var kap=$('#ad-kutuphane');if(kap)return kap;
    var iz=$('[data-sekme="ozet"] .ad-izgara');if(!iz)return null;
    var s=el('div','ad-bolum ad-bolum-tam'),h=el('h2',null,KK.baslik);h.id='ad-kutuphane-bas';s.setAttribute('role','region');s.setAttribute('aria-labelledby','ad-kutuphane-bas');
    var ar=el('div','ad-m-arac'),b=el('button','btn btn-cizgi btn-kucuk',KK.yenile);b.type='button';b.id='ad-kutuphane-yenile';ar.appendChild(b);
    kap=el('div','ad-m-tavan');kap.id='ad-kutuphane';kap.setAttribute('aria-live','polite');
    s.appendChild(h);s.appendChild(ar);s.appendChild(kap);iz.appendChild(s);
    b.addEventListener('click',function(){if(!bosMu(b))kutuphaneYukle(b)});
    return kap;
  }
  function kkKutu(dl,ad,deger,alt){var w=el('div','sheet ad-kutu');w.appendChild(el('dt',null,ad));w.appendChild(el('dd',null,deger));if(alt)w.appendChild(el('span','ad-m-alt',alt));dl.appendChild(w)}
  function kutuphaneCiz(kap,j){
    kap.textContent='';
    var T=j.toplam||{},B=j.bugun||{},Y=j.kotaya_yakin||{},K=j.kota||{},E=j.editor,es=Math.round((Number(K.esik)||0.8)*100);
    kap.appendChild(el('p','ad-m-satir',kkT('bugun',{gun:j.gun||'',adet:kkSayi(B.adet||0),mb:kkMb(B.mb||0),sayac:kkSayi(B.sayac||0),hesap:kkSayi(B.sayac_hesap||0)})));
    var dl=el('dl','ad-ozet');
    kkKutu(dl,KK.saklanan,kkMb(T.mb||0));
    kkKutu(dl,KK.dosya,kkSayi(T.adet||0));
    kkKutu(dl,KK.hesap,kkSayi(T.hesap||0));
    kkKutu(dl,KK.yarim,kkSayi(T.yukleniyor||0),kkT('yarimAlt',{n:kkSayi(T.yukleniyor_eski||0)}));
    kkKutu(dl,KK.yakinDepo,kkSayi(Y.depo||0),kkT('yakinDepoAlt',{adet:kkSayi(Y.adet||0),bayt:kkSayi(Y.bayt||0)}));
    kkKutu(dl,KK.yakinGun,kkSayi(Y.gun||0),kkT('yakinGunAlt',{n:kkSayi(Math.ceil((Number(K.gun_max)||0)*es/100))}));
    if(E)kkKutu(dl,KK.editor,kkSayi(E.proje||0),kkT('editorAlt',{hesap:kkSayi(E.hesap||0),son7:kkSayi(E.son7||0)}));
    else kkKutu(dl,KK.editor,KK.editorYok);
    kap.appendChild(dl);
    kap.appendChild(el('h3','ad-m-satir',KK.gunlerBas));
    var g=el('div');kap.appendChild(g);
    tablo(g,[{b:KK.gun,v:function(r){return r.gun}},{b:KK.yukleme,s:'ad-sayi',v:function(r){return kkSayi(r.adet)}},{b:KK.mb,s:'ad-sayi',v:function(r){return kkMb(r.mb)}}],
      Array.isArray(j.gunler)?j.gunler.slice().reverse():[],KK.bos);
    kap.appendChild(el('h3','ad-m-satir',KK.buyukBas));
    var t=el('div');kap.appendChild(t);
    tablo(t,[{b:KK.kullanici,v:function(r){return '#'+r.user_id}},{b:KK.eposta,s:'ad-eposta',v:function(r){return r.email==null?'—':String(r.email)}},
      {b:KK.dosya,s:'ad-sayi',v:function(r){return kkSayi(r.adet)}},{b:KK.mb,s:'ad-sayi',v:function(r){return kkMb(r.mb)}},
      {b:KK.kota,s:'ad-sayi',v:function(r){var a=K.adet_max?r.adet/K.adet_max:0,y=K.bayt_max?r.bayt/K.bayt_max:0;return kkT('yuzde',{n:kkSayi(Math.round(Math.max(a,y)*100))})}}],
      Array.isArray(j.en_buyuk)?j.en_buyuk:[],KK.bos);
    var ul=el('ul','ad-m-dipnot');
    [kkT('not1',{mb:kkSayi(K.mb_max),adet:kkSayi(K.adet_max),gun:kkSayi(K.gun_max),esik:es}),KK.not2,KK.not3].forEach(function(x){ul.appendChild(el('li',null,x))});
    kap.appendChild(ul);
  }
  function kutuphaneYukle(dugme){
    var kap=kkKur();if(!kap)return;
    var n=++KKS.nes,bitir=dugme?mesgul(dugme,KK.yukleniyor):null;
    kap.setAttribute('aria-busy','true');
    istek('/app/admin/kutuphane').then(function(j){
      if(bitir)bitir();
      if(n!==KKS.nes)return;
      kap.removeAttribute('aria-busy');
      if(j._s===200&&j.ok!==false){kutuphaneCiz(kap,j);return}
      kap.textContent='';
      kap.appendChild(el('p','ad-bos',j._s===503&&j.error==='migration_pending'?KK.yok:kkT('hata',{kod:kod(j)})));
    });
  }

  /* ---- açılış: /app/admin özet + ilk kullanıcı sayfası ---- */
  function ozetYukle(ilk){
    if(ucusta.ozet)return;ucusta.ozet=1;mesgulPanel('ozet',true);
    istek('/app/admin').then(function(j){
      ucusta.ozet=0;mesgulPanel('ozet',false);
      if(j._s!==200){if(ilk)cevapHata(j,true);else if(j._s===503&&j.error==='not_ready')bildir('Özet tabloları henüz yok (Kod: not_ready).','uyari');else cevapHata(j);return}
      yuklendi.ozet=true;ozetCiz(j);sekmeTaze('ozet');kutuphaneYukle();
      /* Faz 10 (C): özet ile kullanıcı tablosu ayrı görevlerde çizilir; ekran tablo hazır olunca açılır (yarış yok) */
      sira(function(){
        if(ilk||!yuklendi.kullanici){kullanicilar={};kullaniciCiz(j.users||[],false);dahaAyarla('kullanici',j.next);yuklendi.kullanici=true;sekmeTaze('kullanici')}
        if(ilk){ekran('ana');var r=$('input[name="sekme"]:checked');if(r&&r.value!=='ozet')sekmeAc(r.value,true)}
      });
    });
  }
  /* ---- Sahne kütüphanesi (F11): GET /app/admin/sahne, POST /app/admin/sahne-karar. Kod bu sayfada ASLA çalışmaz:
     önizleme SmcAvSahne (aivideo-sahne-host.js) ile ayrı kökenli kum havuzlu kabukta çizilir, buraya yalnız kare (ImageBitmap) gelir. */
  var SH={nes:0,j:null,liste:[],next:null,oniz:null};
  var SAHNE_DURUM={aday:'Aday',onayli:'Onaylı',gizli:'Gizli'};
  var SAHNE_PROJE={w:540,h:960,fps:30,tohum:1,palet:{bg:'#0f172a',fg:'#f8fafc',vurgu:'#ffb71b',ikincil:'#334155'},dil:'tr'};
  var SAHNE_VERI={baslik:'Örnek başlık',metinler:['Birinci madde','İkinci madde','Üçüncü madde'],sayilar:[42,68,91],etiketler:['Ocak','Şubat','Mart']};
  function sahneSorgu(){var p=[],du=$('#ad-sahne-durum').value,te=$('#ad-sahne-teknik').value.trim().toLowerCase(); /* lint-izin: teknik ASCII anahtar (/^[a-z]{2,3}$/), Türkçe harf içermez */
    p.push('durum='+encodeURIComponent(du||'aday'));if(te)p.push('teknik='+encodeURIComponent(te));
    var si=$('#ad-sahne-sira');if(si&&(si.value==='begeni'||si.value==='puan'))p.push('sira='+si.value);return '?'+p.join('&')}
  /* F11b beğeni sütunları (0040 aivideo_kutuphane_begenen): begeni = tekil hesap, kırılım ücretli/deneme, en çok beğenen sektör, görsel dil.
     Sunucu alanları göndermezse (F11b kapalı ya da 0040 yok) satır eklenmez; görsel dil adı SmcAvGorselDil yüklüyse ondan, yoksa kod. */
  function sahneBegeni(r){if(!r||(r.begeni==null&&r.gorsel_dil==null))return [];var o=[];
    if(r.begeni!=null)o.push(['Beğeni',sayi(r.begeni||0)+' hesap ('+sayi(r.begeni_ucretli||0)+' ücretli · '+sayi(r.begeni_deneme||0)+' deneme)'],['En çok beğenen sektör',r.begeni_sektor?String(r.begeni_sektor):'—']);
    var G=window.SmcAvGorselDil,k=r.gorsel_dil&&G&&typeof G.bul==='function'?G.bul(r.gorsel_dil):null;
    o.push(['Görsel dil',k?k.ad_tr+' ('+k.kod+')':(r.gorsel_dil?String(r.gorsel_dil):'—')]);
    /* F13-2c sira=puan: sunucu p ve çarpanı hazır gönderir; Beğenmedim (kara) kod havuz dışıdır, onay durumu değişmez */
    if(r.puan_p!=null)o.push(['Puan','p '+(r.puan_p>0?'+':'')+sayi(r.puan_p)+' · çarpan '+Number(r.puan_carpan||1).toFixed(2).replace('.',',')+(r.puan_kara>0?' · Beğenmedim (havuz dışı)':'')]);return o}
  function sahneHata(m,alan){var h=$('#ad-sahne-hata'),t=$('#ad-sahne-teknik');h.textContent=m||'';if(alan){t.setAttribute('aria-invalid','true');odakVer(['#ad-sahne-teknik'])}else t.removeAttribute('aria-invalid')}
  function sahneYukle(dugme,devam){
    var te=$('#ad-sahne-teknik').value.trim();
    if(te&&!/^[a-zA-Z]{2,3}$/.test(te)){sahneHata('Teknik 2–3 harf olmalı (ör. prt).',true);return}
    sahneHata('');
    var g=++SH.nes;ucusta.sahne=1;mesgulPanel('sahne',true);
    var bitir=dugme?mesgul(dugme,'Yükleniyor…'):null;
    istek('/app/admin/sahne'+sahneSorgu()+(devam&&SH.next?'&cursor='+encodeURIComponent(SH.next):'')).then(function(j){
      if(bitir)bitir();
      if(g!==SH.nes)return;
      ucusta.sahne=0;mesgulPanel('sahne',false);
      if(j._s!==200){
        if(j._s===503&&j.error==='migration_pending'){bildir('Sahne kütüphanesi tablosu henüz yok (Kod: migration_pending).','uyari');return}
        if(j._s===400){sahneHata('Süzgeç geçersiz (Kod: '+kod(j)+').',kod(j)==='teknik');return}
        cevapHata(j);return;
      }
      yuklendi.sahne=true;SH.j=j;SH.next=j.next||null;SH.liste=devam?SH.liste.concat(j.liste||[]):(j.liste||[]);sahneCiz(devam);sekmeTaze('sahne');
    });
  }
  function sahneGoster(){
    if(!yuklendi.sahne){if(!ucusta.sahne)sahneYukle(null,false);return}
    if(!ucusta.sahne)mesgulPanel('sahne',false);
  }
  function sahneTarih(ms){if(!ms)return '—';try{return new Date(ms).toLocaleString('tr-TR',{dateStyle:'short',timeStyle:'short'})}catch(_){return '—'}}
  function sahneCiz(devam){
    var j=SH.j||{},sy=j.sayac||{},ul=$('#ad-sahne-liste');
    $('#ad-sahne-sayac').textContent='Aday '+sayi(sy.aday||0)+' · Onaylı '+sayi(sy.onayli||0)+' · Gizli '+sayi(sy.gizli||0);
    if(!devam){sahneOnizKapat();ul.textContent=''}
    var bas=devam?ul.children.length:0;
    SH.liste.slice(bas).forEach(function(r){ul.appendChild(sahneKart(r))});
    if(!SH.liste.length&&!ul.children.length){var li=el('li','ad-bos','Bu süzgeçte sahne kodu yok.');ul.appendChild(li)}
    $('#ad-sahne-daha').hidden=!SH.next;
  }
  function sahneKart(r){
    var li=el('li','sheet ad-sahne-kart');li.setAttribute('data-id',String(r.id));
    var ust=el('div','ad-sahne-ust');ust.appendChild(el('strong','ad-sahne-teknik',String(r.teknik||'—')));
    ust.appendChild(el('span','rozet ad-sahne-durum',SAHNE_DURUM[r.durum]||String(r.durum||'')));li.appendChild(ust);
    var dl=el('dl','ad-sahne-olcu');
    [['Kimlik','#'+r.id],['Oran',r.oran||'—'],['Kullanım',sayi(r.kullanim||0)],['Çizim',sayi(r.cizim_ok||0)+' başarılı · '+sayi(r.cizim_hata||0)+' hata'],['Eklendi',sahneTarih(r.created_at)],['Karar',sahneTarih(r.karar_at)]].concat(sahneBegeni(r)).forEach(function(x){
      var w=el('div');w.appendChild(el('dt',null,x[0]));w.appendChild(el('dd',null,x[1]));dl.appendChild(w)});
    li.appendChild(dl);
    var tuval=el('canvas','ad-sahne-tuval');tuval.width=SAHNE_PROJE.w/2;tuval.height=SAHNE_PROJE.h/2;tuval.hidden=true;
    tuval.setAttribute('role','img');tuval.setAttribute('aria-label','Sahne #'+r.id+' önizlemesi (örnek veriyle, 3 saniye döngü)');li.appendChild(tuval);
    var dn=el('p','ince ad-sahne-oniz-not');dn.hidden=true;dn.setAttribute('aria-live','polite');li.appendChild(dn);
    var ey=el('div','ad-sahne-eylem');
    var bo=el('button','btn btn-cizgi','Önizle');bo.type='button';bo.setAttribute('aria-pressed','false');
    bo.addEventListener('click',function(){if(SH.oniz&&SH.oniz.id===r.id){sahneOnizKapat();return}sahneOniz(r,tuval,dn,bo)});
    ey.appendChild(bo);
    if(r.durum!=='onayli'){var ba=el('button','btn btn-ana','Onayla');ba.type='button';ba.addEventListener('click',function(){sahneKarar(r,'onayli',ba)});ey.appendChild(ba)}
    if(r.durum!=='gizli'){var bg=el('button','btn btn-cizgi','Gizle');bg.type='button';bg.addEventListener('click',function(){sahneKarar(r,'gizli',bg)});ey.appendChild(bg)}
    li.appendChild(ey);
    return li;
  }
  function sahneOnizKapat(){var o=SH.oniz;if(!o)return;SH.oniz=null;o.bitti=true;if(o.saat)cancelAnimationFrame(o.saat);
    o.tuval.hidden=true;o.not.hidden=true;o.dugme.textContent='Önizle';o.dugme.setAttribute('aria-pressed','false');
    var H=window.SmcAvSahne;if(H&&typeof H.kapat==='function')try{H.kapat()}catch(_){}}
  function sahneOniz(r,tuval,dn,bo){
    sahneOnizKapat();
    var H=window.SmcAvSahne;
    if(!H||typeof H.ac!=='function'){dn.hidden=false;dn.textContent='Önizleme yüklenemedi (kum havuzu betiği yok).';return}
    if(typeof r.kod!=='string'||!r.kod){dn.hidden=false;dn.textContent='Bu kaydın kodu yok.';return}
    var o={id:r.id,tuval:tuval,not:dn,dugme:bo,bitti:false,saat:0},sid='k'+r.id;SH.oniz=o;
    bo.textContent='Önizlemeyi kapat';bo.setAttribute('aria-pressed','true');dn.hidden=false;dn.textContent='Kum havuzu hazırlanıyor…';
    var cx=tuval.getContext('2d');
    H.ac({proje:SAHNE_PROJE}).then(function(){return H.yukle([{id:sid,sure:3,veri:SAHNE_VERI,kod:r.kod,i:0}])}).then(function(s){
      if(o.bitti)return;var d0=s&&s[sid];
      if(!d0||!d0.ok){dn.textContent='Kod çizilemedi (Kod: '+String(d0&&d0.hata||'yedek')+'). Videoda bu sahne şablonla çizilir.';return}
      tuval.hidden=false;dn.textContent='Örnek veriyle 3 saniyelik döngü.';
      var t0=performance.now(),ist=false;
      function dongu(){if(o.bitti)return;o.saat=requestAnimationFrame(dongu);if(ist)return;ist=true;
        var t=((performance.now()-t0)/1000)%3;
        H.kare(sid,t,SAHNE_PROJE.w,SAHNE_PROJE.h).then(function(bm){ist=false;if(o.bitti||!bm)return;cx.clearRect(0,0,tuval.width,tuval.height);cx.drawImage(bm,0,0,tuval.width,tuval.height)},function(){ist=false})}
      dongu();
    },function(){if(!o.bitti)dn.textContent='Önizleme açılamadı (kum havuzu kabuğu yanıt vermedi).'});
  }
  function sahneKarar(r,durum,b){
    if(bosMu(b))return;
    var bitir=mesgul(b,'Kaydediliyor…');
    istek('/app/admin/sahne-karar','POST',{id:r.id,durum:durum}).then(function(j){
      bitir();
      if(j._s!==200){if(j._s===503&&j.error==='migration_pending'){bildir('Sahne kütüphanesi tablosu henüz yok (Kod: migration_pending).','uyari');return}cevapHata(j);return}
      bildir('Sahne #'+r.id+' '+(durum==='onayli'?'onaylandı; başka kullanıcılara da sunulabilir.':'gizlendi; artık kullanılmaz.'),'ok');
      sahneYukle(null,false);
    });
  }
  (function(){var fm=$('#ad-sahne-filtre');if(!fm)return;
    fm.addEventListener('submit',function(ev){ev.preventDefault();var b=$('#ad-sahne-uygula');if(bosMu(b))return;sahneYukle(b,false)});
    $('#ad-sahne-durum').addEventListener('change',function(){sahneYukle(null,false)});
    var si=$('#ad-sahne-sira');if(si)si.addEventListener('change',function(){sahneYukle(null,false)});
    $('#ad-sahne-daha').addEventListener('click',function(){var b=$('#ad-sahne-daha');if(bosMu(b))return;sahneYukle(b,true)});
  })();

  ozetYukle(true);
  rozetYokla();
};
})();
