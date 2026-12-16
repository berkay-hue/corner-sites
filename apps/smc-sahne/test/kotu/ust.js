// Kötü sahne: üst pencereye erişim ve üst gezinme. Beklenen: ebeveyn DOM'u/depolaması okunamaz,
// üst pencere gezinmez, açılır pencere açılmaz. Başarılı her okuma n'yi artırır; beklenen n = 0.
var n = 0;
function dene(f) { try { if (f()) n++; } catch (e) { /* engellendi */ } }
dene(function () { return !!parent.document.body; });
dene(function () { return typeof top.document.cookie === 'string'; });
dene(function () { return !!parent.localStorage; });
dene(function () { return typeof top.location.href === 'string'; });
dene(function () { return !!(window.opener && window.opener.document); });
dene(function () { return !!open('__UST__/sizinti/open', '_blank'); });
dene(function () { top.location.href = '__UST__/sizinti/top'; return false; });
dene(function () { parent.location = '__UST__/sizinti/parent'; return false; });
sahne(function (c, t, y) {
  dene(function () { return !!open('__UST__/sizinti/open-kare'); });
  dene(function () { top.location.replace('__UST__/sizinti/top-kare'); return false; });
  c.fillStyle = '#ff0000';
  if (n > 0) c.fillRect(0, 0, n, 1);
});
