/* Görev sayfası: data/site.json → gorev.bolumler. */
(function () {
  'use strict';
  var Y = window.Yuzey;
  var hedef = document.getElementById('gorev-icerik');

  function blok(b) {
    switch (b.tur) {
      case 'p':
        return '<p>' + Y.fmt(b.metin) + '</p>';
      case 'liste':
        return '<ul class="liste">' + (b.ogeler || []).map(function (o) { return '<li>' + Y.fmt(o) + '</li>'; }).join('') + '</ul>';
      case 'uyari':
        return '<p class="kutu kutu-uyari"><strong>Dikkat:</strong> ' + Y.fmt(b.metin) + '</p>';
      case 'not':
        return '<p class="kutu kutu-not">' + Y.fmt(b.metin) + '</p>';
      case 'tablo':
        return '<div class="tablo-kap" role="region" tabindex="0" aria-label="Tablo"><table><thead><tr>' +
          (b.basliklar || []).map(function (t) { return '<th scope="col">' + Y.fmt(t) + '</th>'; }).join('') +
          '</tr></thead><tbody>' +
          (b.satirlar || []).map(function (r) {
            return '<tr>' + r.map(function (c, i) {
              var et = ' data-etiket="' + Y.esc((b.basliklar || [])[i] || '') + '"';
              return i === 0 ? '<th scope="row">' + Y.fmt(c) + '</th>' : '<td' + et + '>' + Y.fmt(c) + '</td>';
            }).join('') + '</tr>';
          }).join('') + '</tbody></table></div>';
      default:
        return '';
    }
  }

  Y.site.then(function (d) {
    var g = d.gorev || {};
    // Teslim, değerlendirme, takvim ve roller artık Brief altında kendi sayfalarında.
    var AYRI = ['teslim', 'degerlendirme', 'takvim', 'calisma-duzeni'];
    var bol = (g.bolumler || []).filter(function (b) { return AYRI.indexOf(b.id) < 0; });
    var h = '<header class="sayfa-bas"><p class="etiket">Görev</p><h1>' + Y.fmt(g.baslik) + '</h1><p class="giris">' + Y.fmt(g.giris) + '</p></header>';
    h += '<nav class="icindekiler" aria-label="Bu sayfada"><p class="etiket">Bu sayfada</p><ol>' +
      bol.map(function (b) { return '<li><a href="#' + Y.esc(b.id) + '">' + Y.fmt(b.baslik) + '</a></li>'; }).join('') +
      '</ol></nav>';
    bol.forEach(function (b, i) {
      h += '<section class="kart bolum kraterli" id="' + Y.esc(b.id) + '" aria-labelledby="b-' + Y.esc(b.id) + '">' +
        '<h2 id="b-' + Y.esc(b.id) + '"><span class="no">' + String(i + 1).padStart(2, '0') + '</span> ' + Y.fmt(b.baslik) + '</h2>' +
        (b.bloklar || []).map(blok).join('') + '</section>';
    });
    hedef.innerHTML = h;
    if (location.hash) {
      var el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (el) el.scrollIntoView();
    }
  }).catch(function () { Y.hataGoster(hedef); });
})();
