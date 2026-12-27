/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Jüri yönergesi (ic.html, Jüri bölümü): önce yönerge, altında oryantasyon videosu. Yalnızca jüri görür ve jüride
   Jüri bölümü Yarışmacı'nın önüne geçer. Yetki veritabanındadır; dosyalar "juri-yonerge" özel kovasından kısa süreli imzalı bağlantıyla açılır.
   Yönerge, öğrenci yönergesiyle aynı görüntüleyicide sayfa görüntüsü olarak açılır (rehber.js); PDF verilmez. Videoda indirme düğmesi ve sağ tık yoktur. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, S = window.Site, A = window.Auth, esc = S.esc;
  var kap = document.querySelector('[data-juri-yonerge]');
  if (!kap || !A.oturumVar()) return;
  var KOVA = 'juri-yonerge', SAYFA = 6, VIDEO = 'juri-oryantasyon.mp4';

  function juriOne() {
    var j = document.getElementById('juri-yonerge'), y = document.getElementById('yarismaci');
    if (y && y.compareDocumentPosition(j) & Node.DOCUMENT_POSITION_FOLLOWING) y.parentNode.insertBefore(j, y);
  }
  if (document.documentElement.classList.contains('juri-var')) juriOne();   // önceki sayfadan bilinen jüri: sayfa sonradan kaymasın

  function ciz() {
    kap.innerHTML = '<p class="not-kutu"><span data-i18n="jy.not">' + esc(t('jy.not')) + '</span> <a href="degerlendirme.html" data-i18n="nav.degerlendirme">' + esc(t('nav.degerlendirme')) + '</a></p>' +
      '<div class="jy-blok"><div class="jy-bas"><h3>' + S.ikon('liste') + ' <span data-i18n="jy.pdf">' + esc(t('jy.pdf')) + '</span></h3></div><div data-jy-belge><p></p></div></div>' +
      '<div class="jy-blok"><div class="jy-bas"><h3>' + S.ikon('film') + ' <span data-i18n="jy.video">' + esc(t('jy.video')) + '</span></h3></div>' +
      '<video class="jy-video" controls controlslist="nodownload noremoteplayback" disablepictureinpicture disableremoteplayback preload="metadata" playsinline width="1920" height="1080" data-i18n-attr="aria-label:jy.video" aria-label="' + esc(t('jy.video')) + '"></video>' +
      '<p class="not-kutu" role="alert" data-i18n="jy.hata" hidden>' + esc(t('jy.hata')) + '</p></div>';
    S.rehber(kap.querySelector('[data-jy-belge]'), { kova: KOVA, sayfa: SAYFA, baglar: [], baslik: function () { return t('jy.pdf'); } });
  }
  // Video sayfanın içinde oynar; adres çubuğunda açılabilecek bir dosya bağlantısı verilmez.
  function videoKoy(c) {
    var v = kap.querySelector('.jy-video');
    v.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    return c.storage.from(KOVA).createSignedUrl(VIDEO, 300).then(function (s) {
      if (s.error) throw s.error;
      return fetch(s.data.signedUrl);
    }).then(function (r) { if (!r.ok) throw new Error('video ' + r.status); return r.blob(); }).then(function (b) {
      v.src = URL.createObjectURL(b) + '#t=1';
    }).catch(function (e) { console.warn('[juri-yonerge] ' + e.message); v.hidden = true; v.nextElementSibling.hidden = false; });
  }
  Promise.all([A.profil(), A.istemci(), I.hazir]).then(function (r) {
    if (!r[0] || r[0].rol !== 'juri') return null;
    juriOne();
    ciz();
    return videoKoy(r[1]);
  }).catch(function (e) { console.warn('[juri-yonerge] ' + e.message); kap.innerHTML = '<p class="not-kutu" role="alert">' + esc(t('jy.hata')) + '</p>'; });
})();
