/* Faz 5 A-2: komut paleti (Ctrl/⌘K, "/"). ust-hesap.js boşta yükler (?v=f11); kısayol dinleyicisi orada hemen kurulur,
   palet yüklenmeden basılırsa window.smcPaletBekle (açan öğe) bırakılır, burada yüklenince açılır.
   Kabuk: yerel <dialog class="pal"> (üst katman, aria-labelledby) · input#pal-q (combobox, aria-activedescendant) ·
   ul#pal-ls (listbox; gruplar role=group + görünür başlık). Sayfalar raydan (aria-current → "Buradasınız"), ray yoksa
   (Planlar) sabit TR/EN tablo; Planlar menü bağlantısından. Eylemler: birincil eyleme git, tema, yoğunluk (ckYogunluk
   varsa), dil. Çıkış ve Meta inceleme akışları (paylaş/bağla) palette yok.
   Puan: 0 ad sorguyla başlar · 1 sorgunun her sözcüğü adda bir sözcüğün başı · 2 ad sorguyu içerir · 3 yalnız açıklama.
   Sıra: grup (en iyi puan) → puan → özgün sıra. Esc/arka plan kapatır, odak açan öğeye döner. */
(function(){'use strict';
if(window.smcPalet)return;
var d=document,root=d.documentElement,EN=/^en\b/i.test(root.getAttribute('lang')||'');
function T(tr,en){return EN?en:tr}
function $(s,k){return (k||d).querySelector(s)}
function $$(s,k){return Array.prototype.slice.call((k||d).querySelectorAll(s))}
var MOCKHOST=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)||/\.pages\.dev$/.test(location.hostname);
var ORNEK=MOCKHOST&&/(^|&)ornek(=|&|$)/.test(location.hash.slice(1));
function az(){return !!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)}
function metin(x){return String(x==null?'':x).replace(/\s+/g,' ').trim()}

/* öğe biçimi tek yerde: ad/aciklama her zaman dizgi ("undefined" yazılamaz), grup üç anahtardan biri */
var GRUP={burada:{ad:T('Buradasınız','You are here'),sira:0},sayfa:{ad:T('Sayfalar','Pages'),sira:1},eylem:{ad:T('Eylemler','Actions'),sira:2}};
function oge(ad,aciklama,grup,calis,yol,dil){ad=metin(ad);if(!ad||!GRUP[grup]||typeof calis!=='function')return null;return {ad:ad,aciklama:metin(aciklama),grup:grup,calis:calis,yol:yol||'',dil:dil||''}}

/* ray yoksa (Planlar): rayın sabit kopyası [grup, ad, yol] */
var YEDEK=EN?[
  ['Workspace','Overview','/en/overview'],['Workspace','Content history','/en/hesap/history'],
  ['Create','LinkedIn post','/en/'],['Create','Instagram caption','/en/instagram-caption-generator'],['Create','Reels hook','/en/reels-hook-generator'],
  ['Create','Short video','/en/video'],['Create','Images & carousels','/en/visual'],['Create','Blog post','/en/blog'],['Create','SEO analysis','/en/seo-analysis'],
  ['Automate','Blog autopilot','/en/blog-autopilot'],['Automate','Publishing queue','/en/publish-queue'],['Automate','Chatbot','/en/chatbot'],
  ['Brand','Brand voice','/en/hesap/setup'],['Brand','Connected accounts','/en/hesap/connections']
]:[
  ['Çalışma alanı','Genel bakış','/genel-bakis'],['Çalışma alanı','İçerik geçmişi','/hesap/gecmis'],
  ['Oluştur','LinkedIn gönderisi','/'],['Oluştur','Instagram açıklaması','/instagram-aciklama-uretici'],['Oluştur','Reels kancası','/reels-kanca-uretici'],
  ['Oluştur','Kısa video','/video'],['Oluştur','Görsel ve karusel','/gorsel'],['Oluştur','Blog yazısı','/blog'],['Oluştur','SEO analizi','/seo-analizi'],
  ['Otomasyon','Otomatik blog','/blog-otomatik'],['Otomasyon','Yayın kuyruğu','/yayin-kuyrugu'],['Otomasyon','Chatbot','/chatbot'],
  ['Marka','Marka sesi','/hesap/kurulum'],['Marka','Bağlı hesaplar','/hesap/baglantilar']
];
function yolAl(href){try{var u=new URL(href,location.href);return u.origin===location.origin?u.pathname.replace(/\.html$/,'').replace(/\/index$/,'/'):''}catch(e){return ''}}
function buradaMi(yol){return !!yol&&yol===yolAl(location.href)}
function git(href){return function(){kapat(true);location.assign(href)}}
function sadeceKapat(){kapat()}

function sayfalar(){
  var l=[],gor={};
  function ekle(ad,aciklama,href,simdi){var y=yolAl(href);if(!y||gor[y])return;gor[y]=1;
    var b=simdi||buradaMi(y),o=oge(ad,aciklama,b?'burada':'sayfa',b?sadeceKapat:git(href),y);if(o)l.push(o)}
  var ray=$$('.st-rail a.st-link[href]');
  ray.forEach(function(a){var g=a.closest('.st-grup'),ga=g&&$('.st-grup-ad',g),s=$('.st-link-ad',a);
    ekle(a.getAttribute('aria-label')||(s&&s.textContent)||a.textContent,ga?ga.textContent:'',a.href,a.getAttribute('aria-current')==='page')});
  if(!ray.length)YEDEK.forEach(function(r){ekle(r[1],r[0],r[2]+(ORNEK?location.hash:''),false)});
  var pl=$('#hesap-menu a[href$="/fiyatlar"],#hesap-menu a[href$="/pricing"]');
  if(pl)ekle(pl.textContent,'',pl.href,pl.getAttribute('aria-current')==='page');
  return l;
}
/* düğmenin adı: aria-label, yoksa görünen metin (bedel çipi .st-bedel, gizli ve aria-hidden parçalar hariç) */
function dugmeAd(b){
  var a=b.getAttribute('aria-label');if(a&&a.trim())return a.trim();
  var p=[];(function yuru(n){for(var c=n.firstChild;c;c=c.nextSibling){
    if(c.nodeType===3)p.push(c.nodeValue);
    else if(c.nodeType===1&&!c.hidden&&c.getAttribute('aria-hidden')!=='true'&&!(c.classList&&(c.classList.contains('st-bedel')||c.classList.contains('sr'))))yuru(c)}})(b);
  return p.join(' ').replace(/\s+/g,' ').trim();
}
function eylemler(){
  var l=[];function ekle(o){if(o)l.push(o)}
  var b=$('main [data-ck-birincil]');
  if(b&&b.getClientRects().length)ekle(oge(T('Birincil eyleme git','Go to main action'),dugmeAd(b),'eylem',function(){
    kapat(true);try{b.scrollIntoView({block:'center',behavior:az()?'auto':'smooth'})}catch(e){b.scrollIntoView()}
    try{b.focus({preventScroll:true})}catch(e){b.focus()}}));
  var tm=window.ckTema;
  if(tm&&typeof tm.kaydet==='function')[['acik',T('Açık','Light')],['koyu',T('Koyu','Dark')],['sistem',T('Sistem','System')]].forEach(function(t){
    ekle(oge(T('Tema: ','Theme: ')+t[1],'','eylem',function(){tm.kaydet(t[0]);kapat()}))});
  var yg=window.ckYogunluk;
  if(yg&&typeof yg.kaydet==='function')[[false,T('Rahat','Comfortable')],[true,T('Sık','Compact')]].forEach(function(t){
    ekle(oge(T('Yoğunluk: ','Density: ')+t[1],'','eylem',function(){yg.kaydet(t[0]);kapat()}))});
  var dl=$('#hesap-menu a[hreflang]');
  if(dl&&dl.href)ekle(oge(dl.textContent,T('Dil','Language'),'eylem',git(dl.href),'',dl.getAttribute('lang')||dl.getAttribute('hreflang')));
  return l;
}

/* puan: Türkçe büyük/küçük + aksan ve ı/i eşitlenir */
function norm(s){s=String(s||'').toLocaleLowerCase('tr');
  if(s.normalize)s=s.normalize('NFD').replace(/[̀-ͯ]/g,'');return s.replace(/ı/g,'i').replace(/\s+/g,' ').trim()}
function sozcuk(s){return s.split(/[^a-z0-9]+/).filter(Boolean)}
/* sözcük başı eşleşmesi; Türkçe ünsüz yumuşaması da sayılır (kuyruk → kuyruğu, kitap → kitabı) */
var YUMUSA={k:'g',p:'b',t:'d',c:'c'};
function basla(x,w){if(x.indexOf(w)===0)return true;var s=w.charAt(w.length-1);
  return w.length>=4&&!!YUMUSA[s]&&x.indexOf(w.slice(0,-1)+YUMUSA[s])===0}
function puan(o,q,qs){
  if(!q)return 0;
  var n=norm(o.ad);
  if(n.indexOf(q)===0)return 0;
  var ns=sozcuk(n);
  if(qs.length&&qs.every(function(w){return ns.some(function(x){return basla(x,w)})}))return 1;
  if(n.indexOf(q)>=0)return 2;
  var a=norm(o.aciklama);
  if(a&&(a.indexOf(q)>=0||(qs.length&&qs.every(function(w){return sozcuk(a).some(function(x){return basla(x,w)})}))))return 3;
  return -1;
}

/* ---- kabuk ---- */
var dlg,q,ls,bos,TUM=[],GOR=[],sec=-1,acan=null,odaksiz=false,sayac=0;
function kur(){
  if(dlg)return;
  dlg=d.createElement('dialog');dlg.className='pal';dlg.setAttribute('aria-labelledby','pal-baslik');
  var h=d.createElement('h2');h.id='pal-baslik';h.className='sr';h.textContent=T('Komut paleti','Command palette');
  var ara=d.createElement('div');ara.className='pal-ara';
  var ik=d.createElementNS('http://www.w3.org/2000/svg','svg');ik.setAttribute('class','ikon pal-ik');ik.setAttribute('viewBox','0 0 24 24');ik.setAttribute('aria-hidden','true');ik.setAttribute('focusable','false');
  var c=d.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('cx','11');c.setAttribute('cy','11');c.setAttribute('r','7');
  var p=d.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d','m20 20-3.5-3.5');ik.appendChild(c);ik.appendChild(p);
  q=d.createElement('input');q.id='pal-q';q.type='text';q.className='pal-q';
  q.setAttribute('role','combobox');q.setAttribute('aria-expanded','false');q.setAttribute('aria-controls','pal-ls');q.setAttribute('aria-autocomplete','list');
  q.setAttribute('aria-labelledby','pal-baslik');q.setAttribute('placeholder',T('Sayfa ya da eylem ara…','Search pages and actions…'));
  q.setAttribute('autocomplete','off');q.setAttribute('autocapitalize','off');q.setAttribute('spellcheck','false');q.setAttribute('enterkeyhint','go');
  ara.appendChild(ik);ara.appendChild(q);
  ls=d.createElement('ul');ls.id='pal-ls';ls.className='pal-ls';ls.setAttribute('role','listbox');ls.setAttribute('aria-labelledby','pal-baslik');
  bos=d.createElement('p');bos.className='pal-bos';bos.setAttribute('role','status');
  var ip=d.createElement('p');ip.className='pal-ipucu';ip.setAttribute('aria-hidden','true');ip.textContent=T('↑↓ seç · Enter aç · Esc kapat','↑↓ move · Enter open · Esc close');
  dlg.appendChild(h);dlg.appendChild(ara);dlg.appendChild(ls);dlg.appendChild(bos);dlg.appendChild(ip);
  d.body.appendChild(dlg);

  q.addEventListener('input',function(){ciz()});
  q.addEventListener('keydown',function(e){
    if(e.isComposing||e.keyCode===229)return;
    var k=e.key,n=GOR.length;
    if(k==='ArrowDown'){e.preventDefault();if(n)secYap((sec+1)%n)}
    else if(k==='ArrowUp'){e.preventDefault();if(n)secYap((sec-1+n)%n)}
    else if(k==='Home'&&n){e.preventDefault();secYap(0)}
    else if(k==='End'&&n){e.preventDefault();secYap(n-1)}
    else if(k==='Enter'){e.preventDefault();if(sec>=0&&GOR[sec])GOR[sec].calis()}
    else if(k==='Escape'){e.preventDefault();e.stopPropagation();kapat()}
    else if(k==='Tab')e.preventDefault();
  });
  dlg.addEventListener('cancel',function(e){e.preventDefault();kapat()});
  dlg.addEventListener('close',odakGeri);
  /* arka plan: tıklama iletişim kutusunun dikdörtgeni dışında (::backdrop hedefi dialog'un kendisidir) */
  dlg.addEventListener('click',function(e){if(e.target!==dlg)return;var r=dlg.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)kapat()});
  ls.addEventListener('mousemove',function(e){var o=e.target.closest&&e.target.closest('.pal-o');if(!o)return;var i=+o.getAttribute('data-i');if(i!==sec)secYap(i,true)});
  ls.addEventListener('mousedown',function(e){e.preventDefault()});
  ls.addEventListener('click',function(e){var o=e.target.closest&&e.target.closest('.pal-o');if(!o)return;var x=GOR[+o.getAttribute('data-i')];if(x)x.calis()});
}
function secYap(i,fare){
  sec=i;
  $$('.pal-o',ls).forEach(function(o){var bu=+o.getAttribute('data-i')===i;o.setAttribute('aria-selected',bu?'true':'false');
    if(bu&&!fare){try{o.scrollIntoView({block:'nearest'})}catch(e){}}});
  if(i>=0&&GOR[i])q.setAttribute('aria-activedescendant','pal-o-'+i);else q.removeAttribute('aria-activedescendant');
}
function ciz(){
  var ham=norm(q.value),qs=sozcuk(ham),liste=[];
  TUM.forEach(function(o,i){var p=puan(o,ham,qs);if(p>=0)liste.push({o:o,p:p,i:i})});
  var eniyi={};liste.forEach(function(x){var g=x.o.grup;if(eniyi[g]==null||x.p<eniyi[g])eniyi[g]=x.p});
  function gk(g){return eniyi[g]*3+GRUP[g].sira}
  liste.sort(function(a,b){return gk(a.o.grup)-gk(b.o.grup)||a.p-b.p||a.i-b.i});
  GOR=liste.map(function(x){return x.o});
  while(ls.firstChild)ls.removeChild(ls.firstChild);
  var g0=null,ul=null;sayac++;
  GOR.forEach(function(o,i){
    if(o.grup!==g0){g0=o.grup;
      var li=d.createElement('li'),hd=d.createElement('span'),hid='pal-h-'+sayac+'-'+o.grup;
      li.setAttribute('role','group');li.setAttribute('aria-labelledby',hid);li.className='pal-g';
      hd.id=hid;hd.className='pal-h';hd.textContent=GRUP[o.grup].ad;
      ul=d.createElement('ul');ul.setAttribute('role','presentation');ul.className='pal-gl';
      li.appendChild(hd);li.appendChild(ul);ls.appendChild(li)}
    var x=d.createElement('li'),ad=d.createElement('span');
    x.id='pal-o-'+i;x.className='pal-o';x.setAttribute('role','option');x.setAttribute('aria-selected','false');x.setAttribute('data-i',String(i));
    ad.className='pal-ot';ad.textContent=o.ad;if(o.dil)ad.setAttribute('lang',o.dil);x.appendChild(ad);
    if(o.aciklama){var ac=d.createElement('span');ac.className='pal-od';ac.textContent=o.aciklama;x.appendChild(ac)}
    ul.appendChild(x);
  });
  var var_=GOR.length>0;
  ls.hidden=!var_;q.setAttribute('aria-expanded',var_?'true':'false');
  bos.hidden=var_;bos.textContent=var_?'':T('Eşleşen sonuç yok.','No matches.');
  ls.scrollTop=0;secYap(var_?0:-1);
}
function gorunur(x){return !!(x&&x.isConnected&&x.getClientRects().length&&!x.closest('[hidden],[inert]'))}
function odakGeri(){
  if(odaksiz){odaksiz=false;acan=null;return}
  var a=acan;acan=null;
  if(gorunur(a)&&a!==d.body){try{a.focus()}catch(e){}if(d.activeElement===a)return}
  /* açan yok olduysa (yeniden çizim, gizlenen menü): hesap düğmesi → menü düğmesi → h1/main yedeği; odak body'de kalmaz */
  var O=window.ckOdak;if(O&&O.odakVer){O.odakVer(['#hesap-dugme','#pn-menu']);return}
  var h=$('#hesap-dugme');if(gorunur(h))try{h.focus()}catch(e){}
}
function ac(o){
  kur();if(dlg.open)return;
  acan=o&&o.nodeType===1?o:d.activeElement;odaksiz=false;
  TUM=sayfalar().concat(eylemler());
  q.value='';ciz();
  try{dlg.showModal()}catch(e){dlg.setAttribute('open','')}
  q.focus();
}
/* odaksiz: eylem odağı kendisi taşıyor ya da sayfa değişiyor → açan öğeye dönülmez */
function kapat(odaksizMi){if(!dlg||!dlg.open)return;odaksiz=!!odaksizMi;if(dlg.close)dlg.close();else{dlg.removeAttribute('open');odakGeri()}}
window.smcPalet={ac:ac,kapat:function(){kapat()},acikMi:function(){return !!(dlg&&dlg.open)}};
var bek=window.smcPaletBekle;window.smcPaletBekle=null;
if(bek&&!d.querySelector('dialog[open]'))ac(bek===true?null:bek);
})();
