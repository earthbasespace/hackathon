/* Giriş ekranı: iki sekme (Katılımcı, Jüri / Organizatör), tek form. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t;
  var form = document.getElementById('giris-form');
  var sekmeler = Array.prototype.slice.call(document.querySelectorAll('[data-sekme]'));
  var idAlan = document.getElementById('giris-id'), sifre = document.getElementById('giris-sifre');
  var mesaj = document.getElementById('giris-mesaj'), dugme = form.querySelector('[type=submit]');
  var secili = 'takim', hata = null, sozluk = false;

  // Yalnızca bilinen site içi sayfalara dön; yoksa iç ana sayfa.
  function hedef() {
    var s = new URLSearchParams(location.search).get('donus') || '';
    return /^(panel|teslim|takimlar|ic-takimlar)\.html(#(takim-\d{1,2}|ozet))?$/.test(s) ? s : 'ic.html';
  }
  if (window.Auth.oturumVar()) { location.replace(hedef()); return; }

  function ciz() {
    sekmeler.forEach(function (b) {
      var ac = b.getAttribute('data-sekme') === secili;
      b.setAttribute('aria-selected', ac ? 'true' : 'false');
      b.tabIndex = ac ? 0 : -1;
      if (ac) form.setAttribute('aria-labelledby', b.id);
    });
    if (!sozluk) return;   // sözlük gelince yeniden çizilir
    document.getElementById('giris-id-etiket').textContent = secili === 'takim' ? t('giris.takim-id') : t('giris.juri-id');
    mesaj.textContent = !hata ? '' : hata === 'bilgi' ? t('giris.hata-bilgi') : hata === 'cok' ? t('giris.hata-cok') : t('giris.hata-ag');
  }
  function sec(b) { secili = b.getAttribute('data-sekme'); hata = null; ciz(); }

  sekmeler.forEach(function (b, i) {
    b.addEventListener('click', function () { sec(b); });
    b.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      var y = sekmeler[(i + 1) % sekmeler.length];
      sec(y);
      y.focus();
    });
  });

  document.getElementById('sifre-goster').addEventListener('change', function () { sifre.type = this.checked ? 'text' : 'password'; });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (dugme.disabled) return;
    dugme.disabled = true;
    hata = null; ciz();
    window.Auth.giris(idAlan.value, sifre.value).then(function () {
      location.replace(hedef());
    }).catch(function (er) {
      hata = er.message; ciz();
      dugme.disabled = false;
      if (hata === 'bilgi') { sifre.focus(); sifre.select(); }
    });
  });

  I.hazir.then(function () { sozluk = true; ciz(); });
  document.addEventListener('dil-degisti', ciz);
})();
