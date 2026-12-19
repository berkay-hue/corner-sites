/* F18-8 yönetim: "Viral hakkı ver" formu (hesap/admin.html, Kullanıcılar sekmesi).
   POST /app/admin/:id/viral-ver {adet 1..100, tur vr|vp, son_kullanma YYYY-MM-DD}; uç yalnız yönetici, öteki herkese 404.
   Form kendi başına çalışır (smc-admin.js'e dokunmaz): oturum smc-oturum, adres meta api-base.
   Bölüm yalnız yönetici ekranında görünen [data-sekme="kullanici"] içinde durur. Tüm yazı textContent ile. */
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
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',kur);else kur();
})();
