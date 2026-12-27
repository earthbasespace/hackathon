/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Medya sayfası: data/medya.json içindeki fotoğraflar ve görseller; her biri indirilebilir. Liste boşsa sayfadaki not kalır. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, S = window.Site;
  var hedef = document.querySelector('[data-medya]');
  if (!hedef) return;
  var veri = null;
  function ciz() {
    if (!veri || !veri.ogeler.length) return;
    hedef.innerHTML = '<ul class="medya-izgara">' + veri.ogeler.map(function (o) {
      var ad = I.sec(o.baslik) || '', dosya = String(o.dosya || '');
      if (!/^assets\/medya\/[A-Za-z0-9._-]+$/.test(dosya)) return '';
      return '<li class="kart medya-oge"><a href="' + S.esc(dosya) + '" target="_blank" rel="noopener"><img src="' + S.esc(dosya) + '" alt="' + S.esc(ad) + '" loading="lazy"></a>' +
        '<p class="medya-ad">' + S.esc(ad) + '</p><a class="dugme dugme-kucuk" href="' + S.esc(dosya) + '" download>' + S.esc(t('medya.indir')) + '</a></li>';
    }).join('') + '</ul>';
  }
  Promise.all([S.veri('data/medya.json'), I.hazir]).then(function (r) { veri = r[0]; ciz(); }).catch(function (e) { console.warn('[medya] ' + e.message); });
  document.addEventListener('dil-degisti', ciz);
})();
