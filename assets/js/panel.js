/* Ana sayfam (panel.html): hangi hesap olduğu ve role göre kısayollar. Şifre ve profil düzenleme profil.html'dedir. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, A = window.Auth;
  if (/^#(sifre|profil-duzen)$/.test(location.hash)) { location.replace('profil.html' + location.hash); return; }   // eski bağlantılar
  if (!A.oturumVar()) return;
  var p = null, hata = false;
  function goster(id, v) { var el = document.getElementById(id); if (el) el.hidden = !v; }
  function ciz() {
    document.getElementById('panel-rol').textContent = hata ? t('giris.hata-ag') : !p ? t('genel.yukleniyor')
      : p.misafir ? t('panel.misafir') : p.rol === 'juri' ? p.gorunenAd || t('panel.juri') : t('takim.ad') + ' ' + p.takim_no;
    if (!p) return;
    var juri = p.rol === 'juri' && !p.misafir;
    goster('panel-juri', juri);
    goster('panel-profilim', !!p.juriNo);
    goster('panel-siralama', !juri);   // jüride sıralama ayrı sayfadadır
    goster('panel-takim', !juri);
  }
  Promise.all([A.profil(), I.hazir]).then(function (r) { p = r[0]; ciz(); }).catch(function () { hata = true; I.hazir.then(ciz); });
  document.addEventListener('dil-degisti', ciz);
})();
