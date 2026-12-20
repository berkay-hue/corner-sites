/* F18-8 yönetim: "Viral hakkı ver" formu (hesap/admin.html, Kullanıcılar sekmesi).
   POST /app/admin/:id/viral-ver {adet 1..100, tur vr|vp, son_kullanma YYYY-MM-DD}; uç yalnız yönetici, öteki herkese 404.
   Form kendi başına çalışır (smc-admin.js'e dokunmaz): oturum smc-oturum, adres meta api-base.
   Bölüm yalnız yönetici ekranında görünen [data-sekme="kullanici"] içinde durur. Tüm yazı textContent ile.
   F18-14: Maliyet sekmesine "Paket satın alımları" kartı: GET /app/admin/cost-paket?limit=50 (yalnız yönetici; öteki herkese 404).
   Sekme ilk açıldığında bir kez yüklenir, "Yenile" ile tekrar. Tutarlar kuruş/cent gelir; e-posta yalnız ekranda (CSV yok). */
(function(){
'use strict';
var d=document;
var TOKEN_RE=/^[A-Za-z0-9_-]{43}$/;
var HATA={bad_adet:'Adet 1 ile 100 arasında tam sayı olmalı.',bad_tur:'Tür Viral ya da Viral Pro olmalı.',
  bad_tarih:'Son kullanma bugünden sonra ve en çok 36 ay ileride bir tarih olmalı.',not_found:'Kullanıcı bulunamadı.',
  json:'İstek gövdesi okunamadı.',not_ready:'Viral paket tablosu (aivideo_bakiye) henüz yok; veritabanı göçü uygulanmalı.',network:'Bağlantı kurulamadı.'};
var TUR_AD={vr:'Viral',vp:'Viral Pro'};
function el(tag,cls,txt){var e=d.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=String(txt);return e}
function api(){var m=d.querySelector('meta[name="api-base"]');return ((m&&m.getAttribute('content'))||'').trim().replace(/\/+$/,'')}
function token(){var r=null;[function(){return sessionStorage},function(){return localStorage}].some(function(f){try{var v=f().getItem('smc-oturum');if(v&&TOKEN_RE.test(v)){r=v;return true}}catch(e){}return false});return r}
function iki(n){return (n<10?'0':'')+n}
/* varsayılan: bugün (UTC+3) + 12 ay, ay sonuna kırpılır (sunucu da aynısını yapar) */
function varsayilan(){
  var t=new Date(Date.now()+3*3600e3),y=t.getUTCFullYear()+1,a=t.getUTCMonth()+1,g=t.getUTCDate();
  var son=new Date(Date.UTC(y,a,0)).getUTCDate();if(g>son)g=son;
  return y+'-'+iki(a)+'-'+iki(g);
}
function istek(yol,govde){
  var b=api(),tok=token(),h={'Accept':'application/json','Content-Type':'application/json'};
  if(!b)return Promise.resolve({_s:0,error:'network'});
  if(tok)h.Authorization='Bearer '+tok;
  return fetch(b+yol,{method:'POST',headers:h,body:JSON.stringify(govde),credentials:'omit',cache:'no-store',mode:'cors'})
    .then(function(r){return r.text().then(function(x){var j;try{j=x?JSON.parse(x):{}}catch(e){j={}}if(!j||typeof j!=='object'||Array.isArray(j))j={};j._s=r.status;return j})})
    .catch(function(){return {_s:0,error:'network'}});
}
function alan(id,etiket,girdi){var k=el('div','alan-k'),l=el('label','etiket',etiket);l.htmlFor=id;girdi.id=id;girdi.classList.add('kutu');k.appendChild(l);k.appendChild(girdi);return k}
function kur(){
  var kap=d.querySelector('[data-sekme="kullanici"]'),liste=d.getElementById('ad-kullanicilar');
  if(!kap||!liste||d.getElementById('f-viral'))return;
  var s=el('section','ad-viral');s.setAttribute('aria-labelledby','viral-baslik');
  var h=el('h2','ad-viral-baslik','Viral hakkı ver');h.id='viral-baslik';s.appendChild(h);
  s.appendChild(el('p','ince','Ödemesi alınan Viral / Viral Pro paketini kullanıcıya tanımla. Haklar önce plan içi aylık haktan, sonra son kullanması en yakın paketten düşer.'));
  var f=el('form','ad-plan-alanlar');f.id='f-viral';f.noValidate=true;
  var u=el('input');u.type='number';u.inputMode='numeric';u.min='1';u.step='1';u.required=true;
  var n=el('input');n.type='number';n.inputMode='numeric';n.min='1';n.max='100';n.step='1';n.value='1';n.required=true;
  var t=el('select');['vr','vp'].forEach(function(k){var o=el('option',null,TUR_AD[k]);o.value=k;t.appendChild(o)});
  var g=el('input');g.type='date';g.value=varsayilan();g.required=true;
  f.appendChild(alan('viral-kullanici','Kullanıcı ID',u));
  f.appendChild(alan('viral-adet','Adet',n));
  f.appendChild(alan('viral-tur','Tür',t));
  f.appendChild(alan('viral-sk','Son kullanma',g));
  var b=el('button','btn btn-cizgi','Hakkı ver');b.type='submit';f.appendChild(b);
  s.appendChild(f);
  var not=el('p','ince');not.setAttribute('aria-live','polite');s.appendChild(not);
  var hata=el('p','ad-hata');hata.setAttribute('role','alert');s.appendChild(hata);
  kap.insertBefore(s,liste);
  f.addEventListener('submit',function(e){
    e.preventDefault();if(b.getAttribute('aria-busy')==='true')return;
    hata.textContent='';not.textContent='';
    var id=Number(u.value),adet=Number(n.value);
    if(!Number.isInteger(id)||id<1){hata.textContent='Geçerli bir kullanıcı ID yaz.';u.focus();return}
    if(!Number.isInteger(adet)||adet<1||adet>100){hata.textContent=HATA.bad_adet;n.focus();return}
    if(!/^\d{4}-\d{2}-\d{2}$/.test(g.value)){hata.textContent=HATA.bad_tarih;g.focus();return}
    b.setAttribute('aria-busy','true');b.setAttribute('aria-disabled','true');
    istek('/app/admin/'+encodeURIComponent(String(id))+'/viral-ver',{adet:adet,tur:t.value,son_kullanma:g.value}).then(function(j){
      b.removeAttribute('aria-busy');b.removeAttribute('aria-disabled');
      if(j._s===200){
        var v=j.viral||{};
        not.textContent='Tanımlandı: #'+id+' için '+adet+' '+TUR_AD[t.value]+' (son kullanma '+(j.son_kullanma||g.value)+'). Kalan: Viral '+
          ((v.dahil_kalan||0)+(v.paket_kalan||0))+', Viral Pro '+((v.pro_dahil_kalan||0)+(v.pro_paket_kalan||0))+'.'+
          (v.kilitli?' Hesap demo/denemede: hak plan yükseltilince kullanılabilir.':'');
        return;
      }
      hata.textContent=HATA[j.error]||('Tanımlanamadı (Kod: '+(j.error||j._s)+').');
    });
  });
}
/* ---- F18-14 Paket satın alımları ---- */
var PAKET_AD={vr_tekli:'Viral tek',vr_besli:'Viral 5’li',vp_tekli:'Viral Pro tek',vp_uclu:'Viral Pro 3’lü',vr_test:'Test (1 TL)'};
var SIP_DURUM={bekliyor:'Bekliyor',odendi:'Ödendi',hata:'Hata',iade:'İade'};
var EK_DURUM={aktif:'Aktif',iptal:'İptal edildi',bitti:'Bitti',odenmedi:'Ödenmedi',hata:'Hata'};
var PK_HATA={migration_pending:'Paket tabloları (0049) henüz yok; veritabanı göçü uygulanmalı.',network:'Bağlantı kurulamadı.',not_found:'Bu liste yalnız yöneticiye açık.'};
function tutar(n,para){
  n=Number(n);if(!isFinite(n))return '–';
  var x=n/100;
  return para==='USD'?'$'+x.toFixed(2):x.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})+' TL';
}
function zaman(t){return typeof t==='string'&&t?t.slice(0,16):'–'}
function kisi(r){return '#'+r.user_id+(r.email?' · '+r.email:'')}
function getIstek(yol){
  var b=api(),tok=token(),h={'Accept':'application/json'};
  if(!b)return Promise.resolve({_s:0,error:'network'});
  if(tok)h.Authorization='Bearer '+tok;
  return fetch(b+yol,{method:'GET',headers:h,credentials:'omit',cache:'no-store',mode:'cors'})
    .then(function(r){return r.text().then(function(x){var j;try{j=x?JSON.parse(x):{}}catch(e){j={}}if(!j||typeof j!=='object'||Array.isArray(j))j={};j._s=r.status;return j})})
    .catch(function(){return {_s:0,error:'network'}});
}
function tablo(etiket,basliklar,satirlar){
  var k=el('div','ad-kaydir');k.tabIndex=0;k.setAttribute('role','region');k.setAttribute('aria-label',etiket);
  var t=el('table','ad-tablo'),th=el('thead'),tr=el('tr');
  basliklar.forEach(function(b){var c=el('th',null,b);c.scope='col';tr.appendChild(c)});
  th.appendChild(tr);t.appendChild(th);
  var tb=el('tbody');
  satirlar.forEach(function(s){var r=el('tr');s.forEach(function(v){r.appendChild(el('td',null,v))});tb.appendChild(r)});
  t.appendChild(tb);k.appendChild(t);return k;
}
function pkCiz(kap,j){
  while(kap.firstChild)kap.removeChild(kap.firstChild);
  var tp=j.toplam_30g||{};
  var ozet=el('p','ince ad-m-satir','Son 30 gün (test hariç): '+tutar(tp.TRY||0,'TRY')+' · '+tutar(tp.USD||0,'USD')+' · Viral '+(tp.adet_vr||0)+' hak, Viral Pro '+(tp.adet_vp||0)+' hak.');
  ozet.id='ad-pk-ozet';kap.appendChild(ozet);
  var sip=Array.isArray(j.siparisler)?j.siparisler:[],ek=Array.isArray(j.ek)?j.ek:[];
  kap.appendChild(el('h3','ad-m-satir ad-pk-alt','Tek seferlik paketler'));
  if(!sip.length)kap.appendChild(el('p','ad-bos','Henüz paket siparişi yok.'));
  else kap.appendChild(tablo('Paket siparişleri',['No','Kullanıcı','Paket','Adet','Tutar','Durum','Tarih (UTC)'],sip.map(function(r){
    return ['#'+r.id,kisi(r),(PAKET_AD[r.paket]||r.paket)+(r.test?' · test':''),String(r.adet),tutar(r.tutar,r.para),
      (SIP_DURUM[r.durum]||r.durum)+(r.hata_kod?' ('+r.hata_kod+')':''),zaman(r.created_at)];
  })));
  kap.appendChild(el('h3','ad-m-satir ad-pk-alt','Aylık Viral ek paketi'));
  if(!ek.length)kap.appendChild(el('p','ad-bos','Henüz ek paket aboneliği yok.'));
  else kap.appendChild(tablo('Viral ek paket abonelikleri',['Kullanıcı','Durum','Para','Dönem sonu (UTC)','Yenilenen dönem','Başlangıç (UTC)'],ek.map(function(r){
    return [kisi(r),EK_DURUM[r.durum]||r.durum,r.para||'–',zaman(r.donem_bitis),String(r.donem_sayisi||0),zaman(r.created_at)];
  })));
}
function pkKur(){
  var sek=d.querySelector('[data-sekme="maliyet"]'),iz=sek&&sek.querySelector('.ad-izgara');
  if(!iz||d.getElementById('ad-pk'))return;
  var b=el('div','ad-bolum ad-bolum-tam');b.id='ad-pk';
  var h=el('h2',null,'Paket satın alımları');h.id='ad-pk-bas';b.appendChild(h);
  b.setAttribute('role','region');b.setAttribute('aria-labelledby','ad-pk-bas');
  var arac=el('div','ad-m-arac'),yb=el('button','btn btn-cizgi btn-kucuk','Yenile');yb.type='button';yb.id='ad-pk-yenile';arac.appendChild(yb);b.appendChild(arac);
  var w=el('div','ad-m-tavan');b.appendChild(w);
  var hata=el('p','ad-hata');hata.id='ad-pk-hata';hata.setAttribute('role','alert');w.appendChild(hata);
  var kap=el('div');kap.id='ad-pk-liste';kap.setAttribute('aria-live','polite');w.appendChild(kap);
  iz.appendChild(b);
  var yukleniyor=false,yuklendi=false;
  function yukle(){
    if(yukleniyor)return;yukleniyor=true;hata.textContent='';yb.setAttribute('aria-busy','true');
    getIstek('/app/admin/cost-paket?limit=50').then(function(j){
      yukleniyor=false;yb.removeAttribute('aria-busy');
      if(j._s===200){yuklendi=true;pkCiz(kap,j);return}
      hata.textContent=PK_HATA[j.error]||(j._s===404?PK_HATA.not_found:'Liste alınamadı (Kod: '+(j.error||j._s)+').');
    });
  }
  yb.addEventListener('click',yukle);
  function bak(){if(!yuklendi&&!yukleniyor&&!sek.hidden)yukle()}
  bak();
  if(typeof MutationObserver==='function')new MutationObserver(bak).observe(sek,{attributes:true,attributeFilter:['hidden']});
}
function hepsi(){kur();pkKur()}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',hepsi);else hepsi();
})();
