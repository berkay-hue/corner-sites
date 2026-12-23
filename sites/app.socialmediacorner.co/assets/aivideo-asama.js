/* aivideo-asama.js?v=f4 — SmcAvAsama: AI Video üretim beklemesinin aşama listesi (AX4, YOL O4 / A 4.1–4.2).
   Viral Pro beklemesindeki desenle aynı: ol (aria-label) + her aşama li[data-durum=bekliyor|etkin|bitti]; etkin aşamada
   aria-current="step", bitenlerde yalnız ekran okuyucuya " (tamamlandı)". Nokta (boş/dolu) ve etkin noktanın nabzı CSS'te
   (aivideo.css "AX4" bölümü; prefers-reduced-motion'da nabız yok). Belirsiz <progress> çubuğu YOK (kitte :indeterminate yok).
   Bu bileşen canlı bölge değildir ve duyuru yapmaz: başlangıç ve sonuç duyurusu aivideo.js'te (O4: yalnız başta ve sonda).
   kur({d, w, EN}) → { kok, basla(o), ilerle(i, ust), mesaj(m), bitir(), onizleme(o) }
     basla({ust, uzun}): ilk aşama etkin; aşamalar sunucudan olay gelmediği için tahmini süreyle ilerler (ZAMAN, ms) ve
       ust dizinini geçmez (yaratıcı plan isteğinde ust = 0). UZUN_MS'den sonra tek satır süre notu görünür; uzun:false ise hiç
       görünmez (inceleme: yaratıcı yol özel sahnelerle dakikalar sürer, "30–60 sn" yanlış söz olur; orada sayaç ilerlemeyi anlatır).
     ilerle(i, ust): aşamayı i'ye getirir (geri gitmez), zamanla ilerleme sınırını ust yapar.
     mesaj(m): listenin altında tek satır ayrıntı (yaratıcı yolda özel sahne sayacı); boşsa gizli.
     bitir(): zamanlayıcı durur, liste gizlenir ve başa döner.
     onizleme({on, sira, dugme, mq}) (AX12, YOL av2ux A 4.3): basla listeyi yerleştirir: mq eşleşiyorsa (≥1024, iki sütun) örnek oynatıcının
       bekle(true) yuvasına (çerçeve ck-iskelet tuvaline döner), değilse eylem satırına (sira) düğmenin (dugme) hemen önüne (≤860'ta
       yapışkan satır: düğmenin hemen üstü, B07 dışa aktarım ilerlemesiyle aynı yer). Bekleme sürerken genişlik eşiği geçilirse yer değişir
       (genişlik dinleyicisi yalnız basla–bitir arasında bağlı).
       bitir on.bekle(false) çağırır (örnek film geri gelir) ve listeyi formdaki eski yerine koyar. Liste tek: duyuru ve odak değişmez.
   Tek zamanlayıcı (setTimeout zinciri; bir sonraki eşiğe kadar uyur). DOM yalnız createElement/textContent/setAttribute. */
(function (kok, fab) {
  var m = fab();
  if (typeof module === 'object' && module.exports) module.exports = m; else kok.SmcAvAsama = m;
})(typeof window !== 'undefined' ? window : this, function () {
'use strict';
var ASAMA=[['Konu inceleniyor','Reading your topic'],['Sahneler kuruluyor','Building the scenes'],['Zamanlama ayarlanıyor','Setting the timing'],['Kalite kontrolü yapılıyor','Running quality checks']];
var ZAMAN=[0,10000,25000,40000],UZUN_MS=20000;
var YAZI={liste:['Hazırlık aşamaları','Preparation steps'],bitti:['tamamlandı','done'],uzun:['Genelde 30–60 sn sürer; sayfadan ayrılma.','This usually takes 30–60 s; please stay on this page.']};
function kur(c){
  var d=c.d,w=c.w||{},L=c.EN?1:0,simdi=function(){return Date.now()};
  function el(ad,sinif,yazi){var e=d.createElement(ad);if(sinif)e.className=sinif;if(yazi!=null)e.textContent=yazi;return e}
  var kap=el('div','av-asama-kap'),ol=el('ol','av-asamalar'),msj=el('p','av-asama-not av-asama-mesaj'),uz=el('p','av-asama-not av-asama-uzun',YAZI.uzun[L]);
  ol.setAttribute('aria-label',YAZI.liste[L]);kap.hidden=true;msj.hidden=true;uz.hidden=true;
  var A=ASAMA.map(function(x){var li=el('li','av-asama'),ad=el('span','av-asama-ad',x[L]),sr=el('span','ck-gizli');li.setAttribute('data-durum','bekliyor');li.appendChild(ad);li.appendChild(sr);ol.appendChild(li);return {li:li,ad:ad,sr:sr,y:x[L]}});
  kap.appendChild(ol);kap.appendChild(msj);kap.appendChild(uz);
  var no=-1,ust=ASAMA.length-1,t0=0,saat=0,uzAcik=true;
  function ciz(i){no=i;A.forEach(function(a,j){var dr=i<0||j>i?'bekliyor':j<i?'bitti':'etkin';a.li.setAttribute('data-durum',dr);if(dr==='etkin')a.li.setAttribute('aria-current','step');else a.li.removeAttribute('aria-current');/* etkin aşama süren fiil (…), diğerleri yalın */a.ad.textContent=a.y+(dr==='etkin'?'…':'');a.sr.textContent=dr==='bitti'?' ('+YAZI.bitti[L]+')':''})}
  function dur(){if(saat){(w.clearTimeout||clearTimeout)(saat);saat=0}}
  var on=null,ev=null;function yerles(){if(!on)return;var y=on.on&&typeof on.on.bekle==='function'?on.on.bekle(true):null;if(y&&on.mq&&on.mq.matches)y.appendChild(kap);else if(on.sira)on.sira.insertBefore(kap,on.dugme&&on.dugme.parentNode===on.sira?on.dugme:on.sira.firstChild)}
  function mqD(){if(kap.isConnected===false){mqB(false);return}if(!kap.hidden)yerles()}
  /* inceleme 4: genişlik dinleyicisi yalnız bekleme sürerken bağlı (basla bağlar, bitir çözer): yeni başlangıç ekranları eski örneği tutmaz */
  var mqA=null;function mqB(b){if(mqA){if(mqA.removeEventListener)mqA.removeEventListener('change',mqD);mqA=null}if(b&&on&&on.mq&&on.mq.addEventListener){mqA=on.mq;mqA.addEventListener('change',mqD)}}
  function tik(){saat=0;if(kap.hidden)return;var g=simdi()-t0,i=no;for(var j=0;j<ZAMAN.length;j++)if(g>=ZAMAN[j]&&j<=ust)i=Math.max(i,j);if(i!==no)ciz(i);uz.hidden=!uzAcik||g<UZUN_MS;
    var sonraki=(uzAcik?[UZUN_MS]:[]).concat(ZAMAN.filter(function(z,j){return j>no&&j<=ust})).filter(function(z){return z>g});if(sonraki.length)saat=(w.setTimeout||setTimeout)(tik,Math.min.apply(null,sonraki)-g)}
  return {kok:kap,
    basla:function(o){dur();ust=o&&typeof o.ust==='number'?o.ust:ASAMA.length-1;uzAcik=!(o&&o.uzun===false);t0=simdi();kap.hidden=false;msj.hidden=true;msj.textContent='';uz.hidden=true;ciz(0);yerles();mqB(true);tik()},
    ilerle:function(i,u){if(typeof u==='number')ust=Math.max(u,i);if(i>no)ciz(Math.min(i,ASAMA.length-1));dur();tik()},
    mesaj:function(m){msj.textContent=m||'';msj.hidden=!m},
    bitir:function(){dur();kap.hidden=true;msj.hidden=true;uz.hidden=true;ciz(-1);mqB(false);if(!on)return;if(on.on&&typeof on.on.bekle==='function')on.on.bekle(false);if(ev&&ev.p&&kap.parentNode!==ev.p)ev.p.insertBefore(kap,ev.n&&ev.n.parentNode===ev.p?ev.n:null)},
    onizleme:function(o){mqB(false);on=o||null;ev=kap.parentNode?{p:kap.parentNode,n:kap.nextSibling}:null}};
}
return {kur:kur,ASAMA:ASAMA,ZAMAN:ZAMAN,UZUN_MS:UZUN_MS,YAZI:YAZI};
});
