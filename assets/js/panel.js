/* Giriş sonrası ana sayfa (panel.html): içerik sayfadadır; burada yalnızca eski bağlantılar profil.html'e taşınır. */
(function () {
  'use strict';
  if (/^#(sifre|profil-duzen)$/.test(location.hash)) location.replace('profil.html' + location.hash);
})();
