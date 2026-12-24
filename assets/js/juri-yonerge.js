/* Jüri yönergesi (ic.html, Jüri bölümü): önce PDF, altında oryantasyon videosu. Yalnızca jüri görür ve jüride
   Jüri bölümü Yarışmacı'nın önüne geçer. Yetki veritabanındadır; dosyalar "juri-yonerge" özel kovasından kısa süreli imzalı bağlantıyla açılır. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, S = window.Site, A = window.Auth, esc = S.esc;
  var kap = document.querySelector('[data-juri-yonerge]');
  if (!kap || !A.oturumVar()) return;
  var KOVA = 'juri-yonerge', PDF = 'juri-yonergesi.pdf', VIDEO = 'juri-oryantasyon.mp4', url = null, hata = false, gomulu = null;

  function juriOne() {
    var j = document.getElementById('juri-yonerge'), y = document.getElementById('yarismaci');
    if (y.compareDocumentPosition(j) & Node.DOCUMENT_POSITION_FOLLOWING) y.parentNode.insertBefore(j, y);
  }
  if (document.documentElement.classList.contains('juri-var')) juriOne();   // önceki sayfadan bilinen jüri: sayfa sonradan kaymasın

  function ciz() {
    if (hata) { kap.innerHTML = '<p class="not-kutu" role="alert">' + esc(t('jy.hata')) + '</p>'; return; }
    if (!url) return;
    kap.innerHTML = '<p class="not-kutu">' + esc(t('jy.not')) + ' <a href="degerlendirme.html">' + esc(t('nav.degerlendirme')) + '</a></p>' +
      '<div class="jy-blok"><div class="jy-bas"><h3>' + S.ikon('liste') + ' ' + esc(t('jy.pdf')) + '</h3><a class="dugme dugme-kucuk" href="' + esc(url[PDF]) + '" target="_blank" rel="noopener noreferrer">' + esc(t('jy.ac')) + '<span class="gizli"> ' + esc(t('genel.yeni-sekme')) + '</span></a></div>' +
      '<iframe class="jy-pdf" title="' + esc(t('jy.pdf')) + '" hidden></iframe></div>' +
      '<div class="jy-blok"><div class="jy-bas"><h3>' + S.ikon('film') + ' ' + esc(t('jy.video')) + '</h3></div>' +
      '<video class="jy-video" controls preload="metadata" playsinline width="1920" height="1080" aria-label="' + esc(t('jy.video')) + '" src="' + esc(url[VIDEO]) + '#t=1"></video></div>';
    pdfKoy();
  }
  // Geniş ekranda belge sayfanın içinde okunur; telefonda "Aç" düğmesi yeter (telefon tarayıcıları gömülü PDF'in yalnızca ilk sayfasını gösterir).
  function pdfKoy() {
    if (!window.matchMedia('(min-width: 700px)').matches || navigator.pdfViewerEnabled === false) return;
    (gomulu = gomulu || fetch(url[PDF]).then(function (r) { if (!r.ok) throw new Error('pdf ' + r.status); return r.blob(); }).then(function (b) { return URL.createObjectURL(new Blob([b], { type: 'application/pdf' })); }))
      .then(function (u) { var f = kap.querySelector('.jy-pdf'); if (f) { f.src = u + '#view=FitH'; f.hidden = false; } })
      .catch(function (e) { gomulu = null; console.warn('[juri-yonerge] ' + e.message); });
  }
  Promise.all([A.profil(), A.istemci(), I.hazir]).then(function (r) {
    if (!r[0] || r[0].rol !== 'juri') return null;
    juriOne();
    return r[1].storage.from(KOVA).createSignedUrls([PDF, VIDEO], 7200).then(function (s) {
      if (s.error) throw s.error;
      var m = {}; s.data.forEach(function (x) { if (!x.signedUrl) throw new Error(x.path); m[x.path] = x.signedUrl; });
      url = m; ciz();
    });
  }).catch(function (e) { console.warn('[juri-yonerge] ' + e.message); hata = true; ciz(); });
  document.addEventListener('dil-degisti', ciz);
})();
