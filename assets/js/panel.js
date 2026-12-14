/* Hesabım: rol, bağlantılar, şifre değiştirme. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, A = window.Auth;
  if (!A.oturumVar()) return;
  var p = null, hata = false, sonuc = null;
  var form = document.getElementById('sifre-form'), yeni = document.getElementById('sifre-yeni'), tekrar = document.getElementById('sifre-tekrar');
  var mesaj = document.getElementById('sifre-mesaj');

  function ciz() {
    document.getElementById('panel-rol').textContent = hata ? t('giris.hata-ag') : !p ? t('genel.yukleniyor')
      : p.rol === 'juri' ? t('panel.juri') : t('takim.ad') + ' ' + p.takim_no;
    document.getElementById('puant-bag').hidden = !(p && p.rol === 'juri');   // puanlama yalnızca jüriye
    mesaj.textContent = !sonuc ? '' : sonuc === 'tamam' ? t('sifre.tamam') : sonuc === 'kisa' ? t('sifre.kisa') : sonuc === 'farkli' ? t('sifre.farkli')
      : sonuc === 'ayni' ? t('sifre.ayni') : sonuc === 'zayif' ? t('sifre.zayif') : t('giris.hata-ag');
    mesaj.className = 'form-mesaj' + (sonuc === 'tamam' ? ' form-mesaj--tamam' : '');
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    sonuc = yeni.value.length < 8 ? 'kisa' : yeni.value !== tekrar.value ? 'farkli' : null;
    ciz();
    if (sonuc) return;
    var d = form.querySelector('[type=submit]');
    d.disabled = true;
    A.sifreDegistir(yeni.value).then(function () { sonuc = 'tamam'; form.reset(); }, function (er) { sonuc = er.message; })
      .then(function () { d.disabled = false; ciz(); });
  });
  if (location.hash === '#sifre') document.getElementById('sifre').open = true;
  window.addEventListener('hashchange', function () { if (location.hash === '#sifre') document.getElementById('sifre').open = true; });

  Promise.all([A.profil(), I.hazir]).then(function (r) { p = r[0]; ciz(); }).catch(function () { hata = true; ciz(); });
  document.addEventListener('dil-degisti', ciz);
})();
