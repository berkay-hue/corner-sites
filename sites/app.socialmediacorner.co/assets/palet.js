/* Faz 5 A-2: komut paleti (Ctrl/⌘K, "/"). İstisna: Kütüphane'de "/" sayfa aramasına (#vk-ara) gider (varlik-sayfa.js, yakalama evresi), palet orada Ctrl/⌘K ile açılır. Faz 11: ust-hesap.js boşta yalnız önceden alır (prefetch), ilk açılışta yükler
   (ckModulAl('palet.js','f28')); kısayol dinleyicisi orada hemen kurulur, palet yüklenmeden basılırsa window.smcPaletBekle
   (açan öğe) bırakılır, burada yüklenince açılır. Faz 11: bu dosya yalnız KABUK (dialog, arama, liste, klavye); sayfa/eylem
   verisi ve puanlama palet-veri.js'te (ckModulAl('palet-veri.js','f11')), kabuk açılınca gelir. Veri gelene dek liste
   aria-busy + "Yükleniyor…"; gelmezse "Bu bölüm yüklenemedi. (Kod: module_load)" + "Tekrar dene" (window.ckModulHata).
   Kabuk: yerel <dialog class="pal"> (üst katman, aria-labelledby) · input#pal-q (combobox, aria-activedescendant) ·
   ul#pal-ls (listbox; gruplar role=group + görünür başlık). Sayfalar raydan (aria-current → "Buradasınız"), ray yoksa
   (Planlar) sabit TR/EN tablo; Planlar menü bağlantısından. Eylemler: birincil eyleme git, tema, yoğunluk (ckYogunluk
   varsa), dil. Çıkış ve Meta inceleme akışları (paylaş/bağla) palette yok.
   Puan: 0 ad sorguyla başlar · 1 sorgunun her sözcüğü adda bir sözcüğün başı · 2 ad sorguyu içerir · 3 yalnız açıklama.
   Sıra: grup (en iyi puan) → puan → özgün sıra. Esc/arka plan kapatır, odak açan öğeye döner.
   gbux11: boş sorguda grup sırası GRUP[g].bos (Eylemler → Sayfalar → Buradasınız; ilk seçili satır bir eylem), sorgu yazılınca GRUP[g].sira.
   kaux6: boş sorguda o.ara satırları (Tema, Yoğunluk, Dil) çizilmez; ilk satır sayfadan çıkaransa (o.cikar) ön seçim yok (↓ ilk satıra
   gider, Enter bir şey yapmaz; ek2: o durumda alttaki klavye ipucu (.pal-ipucu) gizli, satır seçilince döner). o.secili satırda ✓ (aria-hidden, .pal-isaret) ve aria-current="true".
   ≤560 px ve kaba işaretçide arama satırının sağında 44×44 Kapat (.st-rail-kapat deseni, panel.css .pal-kapat); görünürken Tab ve
   Shift+Tab arama ile Kapat arasında döner (veri hatasında Tab "Tekrar dene"ye gider). Kapat da Esc gibi odağı açan öğeye verir.
   kbtakip (gbux12 bulgu 3): paleti açan tıklamanın çift tık / çift dokunuştaki ikinci yarısı modal açıldığı için arka plana (ya da levhada
   Kapat'a, bir satıra) düşer ve paleti hemen kapatırdı. Açılıştan sonraki ERKEN_MS içindeki ya da açılışı yapan çoklu tıklamanın parçası olan
   (detail > 1, ERKEN_COK_MS içinde, açan tıklamanın ERKEN_YAKIN px yakınında) işaretçi tıklaması arka planda, Kapat'ta ve satırlarda yok
   sayılır; odak aramada kalır. Pencere yalnız açılış bir işaretçi tıklamasıyla olduysa kurulur (window.event click + detail > 0; soğuk açılışta
   olay yok: açan öğe [data-palet] düğmesi ya da hesap düğmesi). Ctrl/⌘K, "/" ve klavyeyle (detail 0) açılışta pencere yok. Esc, klavye ve
   sonraki tek tıklama aynen. */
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
function an(){try{return performance.now()}catch(e){return Date.now()}}

/* ---- veri modülü (tembel): tek söz, ret olursa sonraki açılış/Tekrar dene yeniden dener ---- */
var V=null,vSoz=null;
function veriAl(){
  if(V)return Promise.resolve(V);if(vSoz)return vSoz;
  var Y=window.ckModulAl||function(ad,v){return import('/assets/'+ad+'?v='+v)};
  vSoz=Promise.resolve().then(function(){return Y('palet-veri.js','f11')}).then(function(){
    var M=window.ckModul&&window.ckModul['palet-veri'];if(!M||typeof M.kur!=='function')throw new Error('palet-veri');
    V=M.kur({T:T,EN:EN,ORNEK:ORNEK,az:az,kapat:kapat,metin:metin,$:$,$$:$$});return V});
  vSoz.catch(function(){vSoz=null});
  return vSoz;
}

/* ---- kabuk ---- */
var dlg,q,kb,ls,bos,hk,ip,TUM=[],GOR=[],sec=-1,acan=null,odaksiz=false,sayac=0,hata=false,acT=-1e9,acX=null,acY=null;
var ERKEN_MS=400,ERKEN_COK_MS=1500,ERKEN_YAKIN=24;
/* detail 0: klavyeyle tetiklenen tıklama, yok sayılmaz. Çoklu tıklama yalnız açan tıklamanın yerindeyse (zincirin devamı) yok sayılır:
   pencereden sonra bir satıra yapılan çift tık çalışır */
function erken(e){if(!e||e.detail===0)return false;var t=an()-acT;if(t<ERKEN_MS)return true;
  return e.detail>1&&t<ERKEN_COK_MS&&(acX===null||Math.abs(e.clientX-acX)<=ERKEN_YAKIN&&Math.abs(e.clientY-acY)<=ERKEN_YAKIN)}
function isaretciAcilis(o){var v=window.event;
  if(v&&v.type)return v.type==='click'&&v.detail>0?v:null;
  return o&&o.nodeType===1&&o.matches&&o.matches('button[data-palet=""],#hesap-dugme')?{}:null}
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
  /* gbux11 (HZ-4.4): dar ekranda levhanın kapatma düğmesi (Menü çekmecesindeki st-rail-kapat ile aynı ikon ve ölçü) */
  kb=d.createElement('button');kb.type='button';kb.className='st-rail-kapat pal-kapat';kb.setAttribute('aria-label',T('Komut paletini kapat','Close command palette'));
  var kx=d.createElementNS('http://www.w3.org/2000/svg','svg');kx.setAttribute('class','ikon');kx.setAttribute('viewBox','0 0 24 24');kx.setAttribute('aria-hidden','true');kx.setAttribute('focusable','false');
  var kp=d.createElementNS('http://www.w3.org/2000/svg','path');kp.setAttribute('d','M6 6l12 12M18 6 6 18');kx.appendChild(kp);kb.appendChild(kx);
  ara.appendChild(ik);ara.appendChild(q);ara.appendChild(kb);
  ls=d.createElement('ul');ls.id='pal-ls';ls.className='pal-ls';ls.setAttribute('role','listbox');ls.setAttribute('aria-labelledby','pal-baslik');
  bos=d.createElement('p');bos.className='pal-bos';bos.setAttribute('role','status');
  hk=d.createElement('div');hk.className='pal-hata';hk.hidden=true;
  ip=d.createElement('p');ip.className='pal-ipucu';ip.setAttribute('aria-hidden','true');ip.textContent=T('↑↓ seç · Enter aç · Esc kapat','↑↓ move · Enter open · Esc close');
  dlg.appendChild(h);dlg.appendChild(ara);dlg.appendChild(ls);dlg.appendChild(bos);dlg.appendChild(hk);dlg.appendChild(ip);
  d.body.appendChild(dlg);

  q.addEventListener('input',function(){ciz()});
  q.addEventListener('keydown',function(e){
    if(e.isComposing||e.keyCode===229)return;
    var k=e.key,n=GOR.length;
    if(k==='ArrowDown'){e.preventDefault();if(n)secYap((sec+1)%n)}
    else if(k==='ArrowUp'){e.preventDefault();if(n)secYap(sec<0?n-1:(sec-1+n)%n)}
    else if(k==='Home'&&n){e.preventDefault();secYap(0)}
    else if(k==='End'&&n){e.preventDefault();secYap(n-1)}
    else if(k==='Enter'){e.preventDefault();if(sec>=0&&GOR[sec])GOR[sec].calis();else if(hata)veriYukle()}
    else if(k==='Escape'){e.preventDefault();e.stopPropagation();kapat()}
    else if(k==='Tab'&&!hata){ /* hata satırında Tab "Tekrar dene"ye gider; Kapat görünürse Tab da Shift+Tab da ona (iki öğeli döngü) */
      if(!kapatGor())e.preventDefault();else if(e.shiftKey){e.preventDefault();kb.focus()}}
  });
  kb.addEventListener('click',function(e){if(erken(e)){q.focus();return}kapat()});
  kb.addEventListener('keydown',function(e){if(e.key==='Tab'&&!e.shiftKey&&!hata){e.preventDefault();q.focus()}});
  dlg.addEventListener('cancel',function(e){e.preventDefault();kapat()});
  dlg.addEventListener('close',odakGeri);
  /* arka plan: tıklama iletişim kutusunun dikdörtgeni dışında (::backdrop hedefi dialog'un kendisidir). kbtakip: açılışı yapan çift tıklamanın
     ikinci yarısı (erken) kapatmaz; o basış odağı aramadan da almaz */
  dlg.addEventListener('mousedown',function(e){if(e.target===dlg&&erken(e))e.preventDefault()});
  dlg.addEventListener('click',function(e){if(e.target!==dlg||erken(e))return;var r=dlg.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)kapat()});
  ls.addEventListener('mousemove',function(e){var o=e.target.closest&&e.target.closest('.pal-o');if(!o)return;var i=+o.getAttribute('data-i');if(i!==sec)secYap(i,true)});
  ls.addEventListener('mousedown',function(e){e.preventDefault()});
  ls.addEventListener('click',function(e){var o=e.target.closest&&e.target.closest('.pal-o');if(!o||erken(e))return;var x=GOR[+o.getAttribute('data-i')];if(x)x.calis()});
}
function secYap(i,fare){
  sec=i;
  $$('.pal-o',ls).forEach(function(o){var bu=+o.getAttribute('data-i')===i;o.setAttribute('aria-selected',bu?'true':'false');
    if(bu&&!fare){try{o.scrollIntoView({block:'nearest'})}catch(e){}}});
  if(i>=0&&GOR[i])q.setAttribute('aria-activedescendant','pal-o-'+i);else q.removeAttribute('aria-activedescendant');
  /* ek2 (kaux6 notu): satırlar var ama seçili satır yoksa (birincilsiz sayfada boş palet) Enter bir şey yapmaz: klavye ipucu gizli;
     ↓/↑ ya da fareyle bir satır seçilince geri gelir. Eşleşme yokken ve yüklenirken ipucu eskisi gibi */
  if(ip)ip.hidden=GOR.length>0&&i<0;
}
/* veri gelene dek: liste meşgul + "Yükleniyor…" (durum satırı duyurur); seçim yok */
function yukleniyor(){
  while(ls.firstChild)ls.removeChild(ls.firstChild);
  ls.hidden=false;ls.setAttribute('aria-busy','true');q.setAttribute('aria-expanded','false');q.removeAttribute('aria-activedescendant');
  GOR=[];sec=-1;bos.hidden=false;bos.textContent=T('Yükleniyor…','Loading…');
}
function hataGoster(){
  hata=true;ls.setAttribute('aria-busy','false');ls.hidden=true;bos.hidden=true;bos.textContent='';hk.hidden=false;
  var H=window.ckModulHata;if(H)H(hk,veriYukle);
}
function veriYukle(){
  var odakHk=hk.contains(d.activeElement)||d.activeElement===d.body; /* "Tekrar dene" kaldırılınca odak aramaya döner */
  hata=false;hk.hidden=true;while(hk.firstChild)hk.removeChild(hk.firstChild);
  if(!V)yukleniyor();
  if(odakHk&&dlg.open)try{q.focus()}catch(e){}
  return veriAl().then(function(){
    if(!dlg.open)return;
    TUM=V.sayfalar().concat(V.eylemler());ciz();
    if(d.activeElement!==q)try{q.focus()}catch(e){}
  },function(){if(dlg&&dlg.open)hataGoster()});
}
function ciz(){
  if(!V){if(!hata)yukleniyor();return}
  ls.setAttribute('aria-busy','false');
  var norm=V.norm,sozcuk=V.sozcuk,puan=V.puan,GRUP=V.GRUP;
  var ham=norm(q.value),qs=sozcuk(ham),liste=[],bosQ=!ham;
  TUM.forEach(function(o,i){if(bosQ&&o.ara)return;var p=puan(o,ham,qs);if(p>=0)liste.push({o:o,p:p,i:i})});
  var eniyi={};liste.forEach(function(x){var g=x.o.grup;if(eniyi[g]==null||x.p<eniyi[g])eniyi[g]=x.p});
  function gk(g){var G=GRUP[g];return eniyi[g]*3+(bosQ&&G.bos!=null?G.bos:G.sira)}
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
    ad.className='pal-ot';ad.textContent=o.ad;if(o.dil)ad.setAttribute('lang',o.dil);
    if(o.secili){x.setAttribute('aria-current','true');var is=d.createElement('span');is.className='pal-isaret';is.setAttribute('aria-hidden','true');is.textContent='✓';ad.appendChild(is)}
    x.appendChild(ad);
    if(o.aciklama){var ac=d.createElement('span');ac.className='pal-od';ac.textContent=o.aciklama;x.appendChild(ac)}
    ul.appendChild(x);
  });
  var var_=GOR.length>0;
  ls.hidden=!var_;q.setAttribute('aria-expanded',var_?'true':'false');
  bos.hidden=var_;bos.textContent=var_?'':T('Eşleşen sonuç yok.','No matches.');
  ls.scrollTop=0;secYap(var_&&!(bosQ&&(GOR[0].grup!=='eylem'||GOR[0].cikar))?0:-1);
}
function kapatGor(){return !!(kb&&kb.getClientRects().length)}
function gorunur(x){return !!(x&&x.isConnected&&x.getClientRects().length&&!x.closest('[hidden],[inert]'))}
function odakGeri(){
  if(odaksiz){odaksiz=false;acan=null;return}
  var a=acan;acan=null;
  /* onay 09.12 (E2): palet hiçbir öğe odakta değilken (kısayol, odak sayfada) açıldıysa açan sayfanın kendisidir:
     odak oraya (body) döner, hesap düğmesine atlanmaz. Yerel dialog kapanışı odağı zaten geri verir; içeride kalan olursa bırakılır. */
  if(a===d.body){var f=d.activeElement;if(f&&f!==d.body&&dlg.contains(f))try{f.blur()}catch(e){}return}
  /* Faz 12: geri dönüş sayfayı kaydırmaz (preventScroll; ckOdak.sakin görüş dışındaysa yalnız nearest kaydırır) */
  var O=window.ckOdak;
  if(gorunur(a)&&a!==d.body){if(O&&O.sakin)O.sakin(a);else try{a.focus({preventScroll:true})}catch(e){}if(d.activeElement===a)return}
  /* açan yok olduysa (yeniden çizim, gizlenen menü): hesap düğmesi → menü düğmesi → h1/main yedeği; odak body'de kalmaz */
  if(O&&O.odakVer){O.odakVer(['#hesap-dugme','#pn-menu']);return}
  var h=$('#hesap-dugme');if(gorunur(h))try{h.focus({preventScroll:true})}catch(e){}
}
function ac(o){
  kur();if(dlg.open)return;
  acan=o&&o.nodeType===1?o:(d.activeElement||d.body);odaksiz=false;
  q.value='';TUM=[];
  /* kabuk hemen açılır; veri varsa aynı karede çizilir, yoksa "Yükleniyor…" ve gelince çizilir */
  if(V){TUM=V.sayfalar().concat(V.eylemler());hata=false;hk.hidden=true;ciz()}
  try{dlg.showModal()}catch(e){dlg.setAttribute('open','')}
  var ia=isaretciAcilis(o);acT=ia?an():-1e9;acX=ia&&typeof ia.clientX==='number'?ia.clientX:null;acY=acX===null?null:ia.clientY;q.focus();
  if(!V)veriYukle();
}
/* odaksiz: eylem odağı kendisi taşıyor ya da sayfa değişiyor → açan öğeye dönülmez */
function kapat(odaksizMi){if(!dlg||!dlg.open)return;odaksiz=!!odaksizMi;if(dlg.close)dlg.close();else{dlg.removeAttribute('open');odakGeri()}}
window.smcPalet={ac:ac,kapat:function(){kapat()},acikMi:function(){return !!(dlg&&dlg.open)}};
var bek=window.smcPaletBekle;window.smcPaletBekle=null;
if(bek&&!d.querySelector('dialog[open]'))ac(bek===true?null:bek);
})();
