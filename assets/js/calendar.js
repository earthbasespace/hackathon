/* Takvim: data/events.json → olay kartları.
   Kesin tarihli olaylarda "Google Takvim'e ekle" bağlantısı ve .ics indirme; "Hazırlanıyor" olaylarda düğme yok.
   .ics dosyası tarayıcıda üretilir (dış istek yok). */
(function () {
  'use strict';
  var I = window.I18N;
  var S = window.Site;
  var veri = null;
  var siteUrl = '';   /* data/site.json → site.site_url (mutlak adresin tek kaynağı) */
  function takvimSayfasi() { return siteUrl ? siteUrl + 'takvim.html' : ''; }
  function ayrinti(o) { return [I.sec(o.aciklama), takvimSayfasi()].filter(Boolean).join('\n\n'); }

  function gun(tarih) { return tarih.replace(/-/g, ''); }
  function sonrakiGun(tarih) {
    var p = tarih.split('-').map(Number);
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + 1));
    return d.getUTCFullYear() + String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0');
  }
  function bitis(o) { return sonrakiGun(o.bitis || o.tarih); }

  function googleUrl(o) {
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
      '&text=' + encodeURIComponent(I.sec(o.baslik) + ' · ' + I.t('site.kisa-ad')) +
      '&dates=' + gun(o.tarih) + '/' + bitis(o) +
      '&details=' + encodeURIComponent(ayrinti(o));
  }

  function icsKacis(s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
  function icsUrl(o) {
    var damga = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    var satirlar = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//milli-ay-ussu-hackathon//takvim//TR', 'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      'UID:' + o.id + '@milli-ay-ussu-hackathon',
      'DTSTAMP:' + damga,
      'DTSTART;VALUE=DATE:' + gun(o.tarih),
      'DTEND;VALUE=DATE:' + bitis(o),
      'SUMMARY:' + icsKacis(I.sec(o.baslik) + ' · ' + I.t('site.kisa-ad')),
      'DESCRIPTION:' + icsKacis(ayrinti(o)),
    ].concat(takvimSayfasi() ? ['URL:' + takvimSayfasi()] : []).concat([
      'END:VEVENT', 'END:VCALENDAR'
    ]);
    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(satirlar.join('\r\n'));
  }

  function ciz() {
    if (!veri) return;
    Array.prototype.forEach.call(document.querySelectorAll('[data-takvim]'), function (hedef) {
      hedef.innerHTML = (veri.olaylar || []).map(function (o) {
        var dugmeler = o.kesin
          ? '<div class="dugmeler">' +
              '<a class="dugme dugme-kucuk" href="' + S.esc(googleUrl(o)) + '" target="_blank" rel="noopener noreferrer">' + S.esc(I.t('takvim.google')) + '<span class="gizli"> ' + S.esc(I.t('genel.yeni-sekme')) + '</span></a>' +
              '<a class="dugme dugme-kucuk" href="' + S.esc(icsUrl(o)) + '" download="' + S.esc(o.id) + '.ics">' + S.esc(I.t('takvim.ics')).replace('.ics', '<span lang="en">.ics</span>') + '</a>' +
            '</div>'
          : S.cip('hazir');
        return '<li class="kart olay"><span class="olay-tarih">' + S.esc(I.sec(o.gorunen)) + '</span>' +
          '<div><h3>' + S.esc(I.sec(o.baslik)) + '</h3>' + (o.aciklama ? '<p class="soluk-metin">' + S.esc(I.sec(o.aciklama)) + '</p>' : '') + '</div>' +
          dugmeler + '</li>';
      }).join('');
    });
  }

  if (document.querySelector('[data-takvim]')) {
    Promise.all([S.veri('data/events.json'), S.veri('data/site.json').catch(function () { return {}; })])
      .then(function (d) { veri = d[0]; siteUrl = (d[1].site && d[1].site.site_url) || ''; return I.hazir; }).then(ciz).catch(function (e) { console.warn(e.message); });
    document.addEventListener('dil-degisti', ciz);
  }
})();
