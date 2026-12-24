/* gbux1 inceleme (24.12): Genel bakış iskeletinin satır sayısı. Eşzamanlı ve .gb-izgara'dan hemen önce yüklenir: ızgara ayrıştırılıp
   boyanmadan önce kökte data-gb-t (taslak 2–5) ve data-gb-b (bağlantı 2–4) yazar, smc-hesap.css fazla iskelet satırlarını gizler.
   Değer, smc-hesap.js'in son çizimde yazdığı localStorage smc-gb-n'den gelir ("taslak,bağlantı"; yalnız iki sayı). Değer yoksa
   öznitelik yazılmaz: taslak 2, bağlantı 3 satır (canlıda YouTube bağlanabilir). Defer ile çalışsaydı ilk boyamadan sonra gelir, kayma olurdu.
   gbux2: üçüncü alan "1" ise (son açılışta Sıradaki adım şeridi vardı) data-gb-adim="1" yazılır; smc-hesap.css boş #gb-adim için şerit boyunda
   yer ayırır. Betik #gb-adim'den önce durur: ayrılan yer ilk boyamada hazırdır.
   gbux2 inceleme: "2" konu satırlı şerit (Bugün silinecek) için daha uzun yer; ipucu varken başlıktaki .gb-yeni (betikten önce ayrıştırılmış)
   ilk boyamada .btn-cizgi olur ve data-birincil'i bırakır — şerit gelince amberden çizgiye dönüş görünmez; ipucu bayatsa smc-hesap.js geri verir. */
(function(){
  try{
    var v=String(window.localStorage.getItem('smc-gb-n')||'').split(','),r=document.documentElement,a=parseInt(v[0],10),b=parseInt(v[1],10);
    if(!isNaN(a))r.setAttribute('data-gb-t',String(Math.max(2,Math.min(5,a))));
    if(!isNaN(b))r.setAttribute('data-gb-b',String(Math.max(2,Math.min(4,b))));
    if(v[2]==='1'||v[2]==='2'){r.setAttribute('data-gb-adim',v[2]);var y=document.querySelector('.gb-yeni');
      if(y){y.classList.remove('btn-ana');y.classList.add('btn-cizgi');y.removeAttribute('data-birincil')}}
  }catch(e){}
})();
