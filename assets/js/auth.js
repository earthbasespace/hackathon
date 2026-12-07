/* Giriş katmanı. Şimdilik giriş formu ve kayıt yok: "Giriş / Login" düğmesi doğrudan ic.html'ye götürür.
   Supabase buraya bağlanacak: requireLogin() oturumu denetleyip yoksa false döndürecek. */
(function () {
  'use strict';
  window.Auth = {
    requireLogin: function () {
      return true;
    }
  };
})();
