/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Ana sayfa: tanıtım, adımlar, tarihler, düğmeler (data/site.json). */
(function () {
  'use strict';
  var Y = window.Yuzey;
  var hedef = document.getElementById('ana-icerik');

  Y.site.then(function (d) {
    var a = d.ana || {};
    var h = '';

    h += '<section class="tanitim" aria-label="Tanıtım">';
    (a.tanitim || []).forEach(function (p) { h += '<p>' + Y.fmt(p) + '</p>'; });
    h += '<div class="dugmeler">' +
      Y.baglanti(a.cta_birincil && a.cta_birincil.href, a.cta_birincil && a.cta_birincil.metin, 'dugme dugme-ana') +
      Y.baglanti(a.cta_ikincil && a.cta_ikincil.href, a.cta_ikincil && a.cta_ikincil.metin, 'dugme dugme-ikincil') +
      '</div></section>';

    h += '<section aria-labelledby="adim-baslik"><h2 id="adim-baslik" class="bolum-baslik">' + Y.fmt(a.adimlar_baslik) + '</h2>';
    h += '<ol class="adimlar">';
    (a.adimlar || []).forEach(function (s, i) {
      h += '<li class="kart kraterli"><span class="no">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<h3>' + Y.fmt(s.baslik) + '</h3><p>' + Y.fmt(s.metin) + '</p></li>';
    });
    h += '</ol></section>';

    if ((a.onemli || []).length) {
      h += '<section aria-labelledby="onemli-baslik"><h2 id="onemli-baslik" class="bolum-baslik">' + Y.fmt(a.onemli_baslik || 'Önemli bilgiler') + '</h2>' +
        '<ul class="liste onemli kutu kutu-not">' + a.onemli.map(function (m) { return '<li>' + Y.fmt(m) + '</li>'; }).join('') + '</ul></section>';
    }

    if ((a.rehber || []).length) {
      h += '<section aria-labelledby="rehber-baslik"><h2 id="rehber-baslik" class="bolum-baslik">' + Y.fmt(a.rehber_baslik) + '</h2>';
      h += '<ul class="kartlar rehber">';
      a.rehber.forEach(function (r) {
        h += '<li class="kart kraterli"><h3>' + Y.fmt(r.baslik) + '</h3><p>' + Y.fmt(r.metin) + '</p>' +
          Y.baglanti(r.href, r.baglanti || r.baslik, 'kart-baglanti') + '</li>';
      });
      h += '</ul></section>';
    }

    h += '<section aria-labelledby="tarih-baslik"><h2 id="tarih-baslik" class="bolum-baslik">' + Y.fmt(a.tarihler_baslik) + '</h2>';
    h += '<ol class="tarihler">';
    (d.tarihler || []).forEach(function (t) {
      h += '<li><span class="tarih">' + Y.fmt(t.tarih) + '</span><span class="tarih-etiket">' + Y.fmt(t.etiket) + '</span></li>';
    });
    h += '</ol></section>';

    hedef.innerHTML = h;
  }).catch(function () { Y.hataGoster(hedef); });
})();
