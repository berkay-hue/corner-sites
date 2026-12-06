/* lint yanlış-negatif test paketi — Tur 3 kuralları (her satır BİLEREK ihlal). Kit kipinde taranır. */
try { kaydet(); } catch (hata) { ck.toast(hata); }            // [ham-hata] çıplak hata nesnesi toast'a
ck.toast('Hata: ' + sebep);                                   // [ham-hata] "Hata: " + değer
kutu.textContent = `Hata oluştu: ${yanit}`;                   // [ham-hata] şablon
const st = document.createElement('style');                  // [style-etiketi]
const sc = document.createElement('script');                 // [dinamik-betik]
dugme.setAttribute('onclick', 'gonder()');                    // [satir-ici-olay]
link.href = 'https://fonts.googleapis.com/css2?family=Inter'; // [dis-istek] (.href dış adres; CDN alanı aynı satırda bir kez)
const FONT = 'https://fonts.gstatic.com/s/inter.woff2';       // [dis-istek] CDN alanı değişkende
const API = 'https://api.example.com/v2';                     // [dis-adres] uyarı (kit kipi)
location.href = 'https://ornek.com.tr/';                      // [dis-adres] uyarı: dış adres (dis-istek değil, location yönlendirmesi)
ck.toast('Kayit basarili');                                   // [tr-ascii]
baslik.textContent = 'Sifre';                                 // [tr-ascii] tek sözcük, Büyük harf
/* yanlış pozitif olmamalı: */
try { kaydet(); } catch (e) { ck.toast(ck.hataMetni(e)); }
const yol = '/api/kayit'; const anahtar = 'sifre'; const ad = 'iptal';
const ns = 'http://www.w3.org/2000/svg'; fetch('/api').catch((e) => ileti(ck.hataMetni(e)));
try { yukle(); } catch (err) { toast(trErr(err)); }
const e = document.querySelector('[data-eta]'); if (e) e.textContent = sureMetni();
try { const { error } = sil(); if (error) throw error; toast('Kaldırıldı'); } catch (err) { toast(payErr(err)); }
