/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Kolokyum: kolokyum.html ve Takvim'in altı (ic- hâlleri dahil) aynı içeriği gösterir. Metin herkese data/kolokyum-acik.json'da;
   iç sayfada tam yetkili jüriye kapalı data/kolokyum.json (öğrenci konuşmacının adı yalnızca orada).
   takım sırası, oturum başlangıcı ve süreler (sunum, soru-cevap, jüri, ara) data/events.json'daki kolokyum olayında, saatler buradan hesaplanır. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, S = window.Site, esc = S.esc;
  var kap = document.querySelector('[data-kolokyum]');
  if (!kap) return;
  var d = null, olay = null, H = Number(kap.getAttribute('data-kolokyum')) || 1;   // başlık düzeyi
  var BOLUM = ['sunum', 'soru', 'juri', 'ara'];   // olaydaki sunum_dk, soru_dk, juri_dk, ara_dk
  function bolumAd(b) { return { sunum: t('takvim.sunum'), soru: t('takvim.soru'), juri: t('takvim.juri'), ara: t('takvim.ara') }[b]; }
  function bas(n, m, ek) { return '<h' + n + (ek || '') + '>' + esc(m) + '</h' + n + '>'; }
  function dk(s) { var p = s.split(':'); return p[0] * 60 + +p[1]; }
  function saat(x) { return ('0' + Math.floor(x / 60)).slice(-2) + (I.dil === 'tr' ? '.' : ':') + ('0' + x % 60).slice(-2); }
  function ara(a, b) { return '<span class="ko-saat">' + saat(a) + '–' + saat(b) + '</span>'; }
  function sure(n) { return '<span class="ko-sure">' + n + ' ' + esc(t('kolokyum.dk')) + '</span>'; }
  function ust(ikon, a, b, ad) { return '<div class="ko-ust">' + (ikon ? S.ikon(ikon) : '') + bas(H + 2, ad) + ara(a, b) + sure(b - a) + '</div>'; }
  // Oturumun üst satırı: çubuklarla aynı oranda, her rengin adı ve dakikası
  function olcu() {
    return '<p class="ko-olcu">' + BOLUM.map(function (b) { return '<span style="flex:' + olay[b + '_dk'] + '"><i class="ko-' + b + '"></i>' + esc(bolumAd(b)) + ' <b>' + olay[b + '_dk'] + ' ' + esc(t('kolokyum.dk')) + '</b></span>'; }).join('') + '</p>';
  }
  function oturum(x) {
    var o = olay.oturumlar[x.no], ilk = dk(o.bas), z = ilk;
    var l = o.takimlar.map(function (no, i) {   // son takımın arası program saatine eklenmez: yalnızca "Ara" yazar
      var a = z, son = i === o.takimlar.length - 1, cubuk = BOLUM.map(function (b) {
        if (b === 'ara' && son) return '<i class="ko-ara" style="flex:' + olay.ara_dk + '" title="' + esc(bolumAd(b)) + '"><span>' + esc(bolumAd(b)) + '</span></i>';
        var x = z, n = olay[b + '_dk']; z += n;
        return '<i class="ko-' + b + '" style="flex:' + n + '" title="' + esc(bolumAd(b)) + ' ' + saat(x) + '–' + saat(z) + '">' + (b === 'ara' ? '<span>' + esc(bolumAd(b)) + '</span><span class="gizli"> ' : '<span class="gizli">' + esc(bolumAd(b)) + ' </span><span>') + saat(x) + '–' + saat(z) + '</span></i>';
      }).join('');
      return '<li><b class="ko-takim">' + esc(t('takim.ad')) + ' ' + no + '</b>' + ara(a, z) + '<span class="ko-cubuk">' + cubuk + '</span></li>';
    }).join('');
    return '<li class="kart ko-kart ko-oturum">' + ust('sunum', ilk, z, I.sec(x.ad)) + olcu() + '<ol class="ko-takimlar">' + l + '</ol></li>';
  }
  function adim(x) {
    if (x.tur === 'oturum') return oturum(x);
    var a = dk(x.bas), b = dk(x.bit);
    if (x.tur === 'ara') return '<li class="ko-ara"><b>' + esc(I.sec(x.ad)) + '</b>' + ara(a, b) + sure(b - a) + '</li>';
    return '<li class="kart ko-kart">' + ust(x.ikon, a, b, I.sec(x.ad)) + (x.kisiler ? '<ul class="ko-kisiler">' + x.kisiler.map(function (k) {
      return '<li>' + (k.foto ? '<i class="yuz"' + S.buyutOz(k.ad) + '><img src="' + esc(k.foto) + '" alt=""></i>' : k.uye ? '<i data-uye-yuz="' + k.uye + '" data-ad="' + esc(k.ad) + '"></i>' : '<i data-yuz="' + esc(k.ad) + '"></i>') + '<b>' + esc(k.ad) + '</b><span>' + esc(I.sec(k.gorev)) + '</span><p>' + esc(I.sec(k.konu)) + '</p></li>';
    }).join('') + '</ul>' : '') + '</li>';
  }
  function bilgiKart(ikon, ad, m) { return '<li>' + S.ikon(ikon) + '<span>' + esc(ad) + '</span><b>' + esc(m) + '</b></li>'; }
  function ciz() {
    if (!d) return;
    kap.innerHTML = '<header class="ko-afis"><p class="ust-etiket">' + esc(t('nav.kolokyum')) + '</p>' + bas(H, I.sec(d.baslik)) + '<p class="ko-tarih">' + esc(I.sec(d.tarih)) + '</p></header>' +
      '<section>' + bas(H + 1, t('kolokyum.kriter')) + '<div data-lejant></div><ol class="ko-metin">' + d.kriter.map(function (k) { return '<li class="kart">' + S.ikon(k.ikon) + '<p>' + esc(I.sec(k.metin)) + '</p></li>'; }).join('') + '</ol></section>' +
      '<section>' + bas(H + 1, t('kolokyum.program')) + '<ul class="ko-bilgi">' + bilgiKart('takvim', I.sec(d.gun), saat(dk(olay.bas)) + '–' + saat(dk(olay.bit))) + bilgiKart('kurum', t('kolokyum.yer'), I.sec(d.yer)) + bilgiKart('kisi', t('kolokyum.ev'), I.sec(d.ev)) + '</ul>' +
      '<p class="ko-anahtar">' + BOLUM.map(function (b) { return '<span><i class="ko-' + b + '"></i>' + esc(bolumAd(b)) + ' ' + olay[b + '_dk'] + ' ' + esc(t('kolokyum.dk')) + '</span>'; }).join('') + '</p>' +
      '<ol class="ko-akis">' + d.akis.map(adim).join('') + '</ol>' + d.program_not.map(function (m) { return '<p class="not-kutu">' + esc(I.sec(m)) + '</p>'; }).join('') + '</section>';
    window.Alan.lejant(); S.yuzler(); S.uyeYuz();
  }
  function metin() {
    var acik = function () { return S.veri('data/kolokyum-acik.json'); };
    if (document.body.getAttribute('data-katman') !== 'ic') return acik();
    return window.Auth.profil().then(function (p) { return window.Kilit.seviye(p) === 'uc' ? S.veri('data/kolokyum.json') : acik(); }).catch(acik);
  }
  Promise.all([metin(), S.veri('data/events.json'), I.hazir]).then(function (r) {
    d = r[0]; olay = r[1].olaylar.filter(function (o) { return o.id === 'kolokyum'; })[0]; ciz();
    if (location.hash === '#kolokyum') kap.scrollIntoView();
  }).catch(function (e) { console.warn('[kolokyum] ' + e.message); });
  document.addEventListener('dil-degisti', ciz);
})();
