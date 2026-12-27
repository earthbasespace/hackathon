/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Program sayfası (gorev.html; eski adı Brief): data/site.json → gorev.bolumler.
   Bölümler, sayfadaki [data-gorev-bolum="id id ..."] kaplarına sırayla yerleşir; ayrı "Ayrıntılar" sarmalayıcısı yoktur. */
(function () {
  'use strict';
  var Y = window.Yuzey;
  var kaplar = Array.prototype.slice.call(document.querySelectorAll('[data-gorev-bolum]'));
  if (!kaplar.length) return;

  var takvim = null;   // data/events.json: takvimin tek kaynağı
  function takvimBloklari() {
    return [{ tur: 'tablo', basliklar: ['Ne zaman', 'Ne olacak'], satirlar: takvim.olaylar.map(function (o) {
      var z = window.Site.olayZamani(o, 'tr');
      return [z.gun + ' · ' + z.saat, o.baslik.tr + (o.dipnot ? '*' : '') + (o.yer ? ' (' + o.yer.tr + ')' : '')];
    }) }, { tur: 'p', metin: '* ' + takvim.dipnot.tr }];
  }

  function cipler(dizi, sinif) {
    return (dizi || []).map(function (x) { return '<li class="cip' + (sinif ? ' ' + sinif : '') + '">' + Y.esc(x) + '</li>'; }).join('');
  }

  function blok(b) {
    switch (b.tur) {
      case 'takvim':
        return takvimBloklari().map(blok).join('');
      case 'p':
        return '<p>' + Y.fmt(b.metin) + '</p>';
      case 'liste':
        return '<ul class="liste">' + (b.ogeler || []).map(function (o) { return '<li>' + Y.fmt(o) + '</li>'; }).join('') + '</ul>';
      case 'uyari':
        return '<p class="kutu kutu-uyari"><strong>Dikkat:</strong> ' + Y.fmt(b.metin) + '</p>';
      case 'not':
        return '<p class="kutu kutu-not">' + Y.fmt(b.metin) + '</p>';
      case 'kurallar':
        // Numaralı kural kartları: başlık + tek kısa açıklama.
        return '<ol class="kural-liste">' + (b.ogeler || []).map(function (k) {
          return '<li><p class="kural-ad">' + Y.fmt(k.baslik) + '</p><p>' + Y.fmt(k.metin) + '</p></li>';
        }).join('') + '</ol>';
      case 'ciftler':
        // Komşuluk infografiği: iki yapı ve aralarında + / − işareti.
        return '<ul class="komsu-liste">' + (b.ogeler || []).map(function (c) {
          var arti = c.etki === '+';
          return '<li class="komsu ' + (arti ? 'komsu-arti' : 'komsu-eksi') + '">' +
            '<span class="komsu-yapi">' + Y.esc(c.a) + '</span>' +
            '<span class="komsu-isaret" aria-label="' + (arti ? 'olumlu' : 'olumsuz') + '">' + (arti ? '+' : '−') + '</span>' +
            '<span class="komsu-yapi">' + Y.esc(c.b) + '</span>' +
            (c.not ? '<span class="komsu-not">' + Y.esc(c.not) + '</span>' : '') + '</li>';
        }).join('') + '</ul>';
      case 'gunler':
        // Açılma günü zaman şeridi: her gün bir sütun; üst seviye yapılar ayrı renkte.
        return '<ol class="gun-serit">' + (b.ogeler || []).map(function (g) {
          return '<li><span class="gun-no">' + Y.esc(String(g.gun)) + '. gün</span><ul class="gun-yapilar">' +
            cipler(g.yapilar) + cipler(g.ust, 'cip-ust') + '</ul></li>';
        }).join('') + '</ol>' +
          ((b.ogeler || []).some(function (g) { return g.ust && g.ust.length; }) ? '<p class="kucuk soluk-metin"><span class="cip cip-ust">Üst</span> yalnızca 35 yapılık seviyede</p>' : '');
      case 'oranlar':
        // Yığılı çubuk: toplam 100.
        return '<div class="oran-bar" role="img" aria-label="' + Y.esc((b.ogeler || []).map(function (o) { return o.ad + ' %' + o.deger; }).join(', ')) + '">' +
          (b.ogeler || []).map(function (o, i) {
            return '<span class="oran-dilim oran-' + i + '" style="flex:' + Number(o.deger) + '"><b>%' + Y.esc(String(o.deger)) + '</b></span>';
          }).join('') + '</div><ul class="oran-anahtar">' +
          (b.ogeler || []).map(function (o, i) {
            return '<li><span class="oran-renk oran-' + i + '" aria-hidden="true"></span>' + Y.esc(o.ad) + ' <b>%' + Y.esc(String(o.deger)) + '</b></li>';
          }).join('') + '</ul>';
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

  function bolumHtml(b) {
    return '<section class="kart bolum kraterli" id="' + Y.esc(b.id) + '" aria-labelledby="b-' + Y.esc(b.id) + '">' +
      '<h3 id="b-' + Y.esc(b.id) + '">' + Y.fmt(b.baslik) + '</h3>' +
      (b.bloklar || []).map(blok).join('') + '</section>';
  }

  Promise.all([Y.site, window.Site.veri('data/events.json')]).then(function (r) {
    takvim = r[1];
    var bol = ((r[0].gorev || {}).bolumler) || [];
    var harita = {};
    bol.forEach(function (b) { harita[b.id] = b; });
    kaplar.forEach(function (k) {
      k.innerHTML = k.getAttribute('data-gorev-bolum').split(/\s+/).map(function (id) {
        return harita[id] ? bolumHtml(harita[id]) : '';
      }).join('');
    });
    hashAc();
    window.addEventListener('hashchange', hashAc);
  }).catch(function () { kaplar.forEach(function (k) { Y.hataGoster(k); }); });
  // Bağlantı "Ayrıntılar" içindeki bir bölümü gösteriyorsa kutu açılır, sonra o bölüme gidilir.
  function hashAc() {
    if (!location.hash) return;
    var el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!el) return;
    var d = el.closest('details');
    if (d) d.open = true;
    el.scrollIntoView();
  }
})();
