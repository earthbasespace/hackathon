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
  }
  // Takımın kendi verdiği ad, "Takım N" altında durur.
  function takimAdi() {
    if (!p || p.rol !== 'takim' || p.misafir) return;
    A.istemci().then(function (c) { return c.from('takim_profil').select('ad').eq('takim_no', p.takim_no).maybeSingle(); }).then(function (r) {
      if (!r.data || !r.data.ad) return;
      document.getElementById('panel-takim-ad').textContent = r.data.ad; goster('panel-takim-ad', true);
    }).catch(function (e) { console.warn('[panel] ' + e.message); });
  }
  Promise.all([A.profil(), I.hazir]).then(function (r) { p = r[0]; ciz(); takimAdi(); }).catch(function () { hata = true; I.hazir.then(ciz); });
  document.addEventListener('dil-degisti', ciz);
})();
