/* Kolokyum: kolokyum.html (yalnızca girişli) ve Takvim'in altı aynı içeriği gösterir. Metin data/kolokyum.json'da;
   takım sırası, oturum başlangıcı ve süreler (10 + 15 dk) data/events.json'daki kolokyum olayında, saatler buradan hesaplanır. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, S = window.Site, esc = S.esc;
  var kap = document.querySelector('[data-kolokyum]');
  if (!kap) return;
  var d = null, olay = null, H = Number(kap.getAttribute('data-kolokyum')) || 1;   // başlık düzeyi
  function bas(n, m, ek) { return '<h' + n + (ek || '') + '>' + esc(m) + '</h' + n + '>'; }
  function dk(s) { var p = s.split(':'); return p[0] * 60 + +p[1]; }
  function saat(x) { return ('0' + Math.floor(x / 60)).slice(-2) + (I.dil === 'en' ? ':' : '.') + ('0' + x % 60).slice(-2); }
  function ara(a, b) { return '<span class="ko-saat">' + saat(a) + '–' + saat(b) + '</span>'; }
  function sure(n) { return '<span class="ko-sure">' + n + ' ' + esc(t('kolokyum.dk')) + '</span>'; }
  function ust(ikon, a, b, ad) { return '<div class="ko-ust">' + (ikon ? S.ikon(ikon) : '') + bas(H + 2, ad) + ara(a, b) + sure(b - a) + '</div>'; }
  function oturum(x) {
    var o = olay.oturumlar[x.no], ilk = dk(o.bas), z = ilk;
    var l = o.takimlar.map(function (no) {
      var a = z, b = a + olay.sunum_dk; z = b + olay.juri_dk;
      return '<li><b class="ko-takim">' + esc(t('takim.ad')) + ' ' + no + '</b>' + ara(a, z) + '<span class="ko-cubuk">' +
        '<i class="ko-sunum" style="flex:' + olay.sunum_dk + '" title="' + esc(t('takvim.sunum')) + '">' + olay.sunum_dk + ' ' + esc(t('kolokyum.dk')) + '<span class="gizli"> ' + esc(t('takvim.sunum')) + '</span></i>' +
        '<i class="ko-juri" style="flex:' + olay.juri_dk + '" title="' + esc(t('takvim.juri')) + '">' + olay.juri_dk + ' ' + esc(t('kolokyum.dk')) + '<span class="gizli"> ' + esc(t('takvim.juri')) + '</span></i></span></li>';
    }).join('');
    return '<li class="kart ko-kart ko-oturum">' + ust('sunum', ilk, z, I.sec(x.ad)) + '<ol class="ko-takimlar">' + l + '</ol></li>';
  }
  function adim(x) {
    if (x.tur === 'oturum') return oturum(x);
    var a = dk(x.bas), b = dk(x.bit);
    if (x.tur === 'ara') return '<li class="ko-ara"><b>' + esc(I.sec(x.ad)) + '</b>' + ara(a, b) + sure(b - a) + '</li>';
    return '<li class="kart ko-kart">' + ust(x.ikon, a, b, I.sec(x.ad)) + (x.kisiler ? '<ul class="ko-kisiler">' + x.kisiler.map(function (k) {
      return '<li><i data-yuz="' + esc(k.ad) + '"></i><b>' + esc(k.ad) + '</b><span>' + esc(I.sec(k.gorev)) + '</span><p>' + esc(I.sec(k.konu)) + '</p></li>';
    }).join('') + '</ul>' : '') + '</li>';
  }
  function bilgiKart(ikon, ad, m) { return '<li>' + S.ikon(ikon) + '<span>' + esc(ad) + '</span><b>' + esc(m) + '</b></li>'; }
  function ciz() {
    if (!d) return;
    kap.innerHTML = '<header class="ko-afis"><p class="ust-etiket">' + esc(t('nav.kolokyum')) + '</p>' + bas(H, I.sec(d.baslik)) + '<p class="ko-tarih">' + esc(I.sec(d.tarih)) + '</p></header>' +
      '<section>' + bas(H + 1, t('kolokyum.kriter')) + '<div data-lejant></div><ol class="ko-metin">' + d.kriter.map(function (k) { return '<li class="kart">' + S.ikon(k.ikon) + '<p>' + esc(I.sec(k.metin)) + '</p></li>'; }).join('') + '</ol></section>' +
      '<section>' + bas(H + 1, t('kolokyum.program')) + '<ul class="ko-bilgi">' + bilgiKart('takvim', I.sec(d.gun), saat(dk(olay.bas)) + '–' + saat(dk(olay.bit))) + bilgiKart('kurum', t('kolokyum.yer'), I.sec(d.yer)) + bilgiKart('kisi', t('kolokyum.ev'), I.sec(d.ev)) + '</ul>' +
      '<p class="ko-anahtar"><span><i class="ko-sunum"></i>' + esc(t('takvim.sunum')) + ' ' + olay.sunum_dk + ' ' + esc(t('kolokyum.dk')) + '</span><span><i class="ko-juri"></i>' + esc(t('takvim.juri')) + ' ' + olay.juri_dk + ' ' + esc(t('kolokyum.dk')) + '</span></p>' +
      '<ol class="ko-akis">' + d.akis.map(adim).join('') + '</ol><p class="not-kutu">' + esc(I.sec(d.program_not)) + '</p></section>';
    window.Alan.lejant(); S.yuzler();
  }
  Promise.all([S.veri('data/kolokyum.json'), S.veri('data/events.json'), I.hazir]).then(function (r) {
    d = r[0]; olay = r[1].olaylar.filter(function (o) { return o.id === 'kolokyum'; })[0]; ciz();
    if (location.hash === '#kolokyum') kap.scrollIntoView();
  }).catch(function (e) { console.warn('[kolokyum] ' + e.message); });
  document.addEventListener('dil-degisti', ciz);
})();
