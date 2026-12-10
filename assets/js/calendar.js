/* Takvim: data/events.json → olay kartları.
   Her olayda "Google Takvim'e ekle" bağlantısı ve .ics indirme vardır. Saatler Türkiye saatidir (UTC+3).
   .ics dosyası tarayıcıda üretilir (dış istek yok). */
(function () {
  'use strict';
  var I = window.I18N;
  var S = window.Site;
  var veri = null;
  var siteUrl = '';   /* data/site.json → site.site_url (mutlak adresin tek kaynağı) */
  function takvimSayfasi() { return siteUrl ? siteUrl + 'takvim.html' : ''; }
  function ayrinti(o) { return [o.dipnot ? I.sec(veri.dipnot) : '', takvimSayfasi()].filter(Boolean).join('\n\n'); }

  function utc(tarih, saat) { return new Date(tarih + 'T' + saat + ':00+03:00').toISOString().replace(/[-:]|\.\d+/g, ''); }
  function bas(o) { return utc(o.tarih, o.bas); }
  function bit(o) { return utc(o.tarih, o.bit || o.bas); }

  function googleUrl(o) {
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
      '&text=' + encodeURIComponent(I.sec(o.baslik) + ' · ' + I.t('site.kisa-ad')) +
      '&dates=' + bas(o) + '/' + bit(o) +
      (o.yer ? '&location=' + encodeURIComponent(I.sec(o.yer)) : '') +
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
      'DTSTART:' + bas(o),
      'SUMMARY:' + icsKacis(I.sec(o.baslik) + ' · ' + I.t('site.kisa-ad')),
      'DESCRIPTION:' + icsKacis(ayrinti(o)),
    ].concat(o.bit ? ['DTEND:' + bit(o)] : [], o.yer ? ['LOCATION:' + icsKacis(I.sec(o.yer))] : [], takvimSayfasi() ? ['URL:' + takvimSayfasi()] : []).concat([
      'END:VEVENT', 'END:VCALENDAR'
    ]);
    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(satirlar.join('\r\n'));
  }

  function ciz() {
    if (!veri) return;
    Array.prototype.forEach.call(document.querySelectorAll('[data-takvim]'), function (hedef) {
      hedef.innerHTML = (veri.olaylar || []).map(function (o) {
        var z = S.olayZamani(o, I.dil);
        return '<li class="kart olay"><span class="olay-tarih">' + S.esc(z.gun) + '<span class="olay-saat">' + S.esc(z.saat) + '</span></span>' +
          '<div><h3>' + S.esc(I.sec(o.baslik)) + (o.dipnot ? '*' : '') + '</h3>' + (o.yer ? '<p class="soluk-metin">' + S.esc(I.sec(o.yer)) + '</p>' : '') + '</div>' +
          '<div class="dugmeler">' +
            '<a class="dugme dugme-kucuk" href="' + S.esc(googleUrl(o)) + '" target="_blank" rel="noopener noreferrer">' + S.esc(I.t('takvim.google')) + '<span class="gizli"> ' + S.esc(I.t('genel.yeni-sekme')) + '</span></a>' +
            '<a class="dugme dugme-kucuk" href="' + S.esc(icsUrl(o)) + '" download="' + S.esc(o.id) + '.ics">' + S.esc(I.t('takvim.ics')).replace('.ics', '<span lang="en">.ics</span>') + '</a>' +
          '</div></li>';
      }).join('');
    });
    document.querySelector('[data-takvim-dipnot]').textContent = '* ' + I.sec(veri.dipnot);
  }

  if (document.querySelector('[data-takvim]')) {
    Promise.all([S.veri('data/events.json'), S.veri('data/site.json').catch(function () { return {}; })])
      .then(function (d) { veri = d[0]; siteUrl = (d[1].site && d[1].site.site_url) || ''; return I.hazir; }).then(ciz).catch(function (e) { console.warn(e.message); });
    document.addEventListener('dil-degisti', ciz);
  }
})();
