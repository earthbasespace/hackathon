/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Giriş sonrası ana sayfa (panel.html): içerik sayfadadır; burada eski bağlantılar profil.html'e taşınır, takım hesabında profil düğmesi açılır. */
(function () {
  'use strict';
  if (/^#(sifre|profil-duzen)$/.test(location.hash)) location.replace('profil.html' + location.hash);
  window.Auth.profil().then(function (p) { document.getElementById('ana-profil').hidden = !(p && p.rol === 'takim' && !p.misafir); }, function () { /* bağlantı yoksa düğme gizli kalır */ });
})();
