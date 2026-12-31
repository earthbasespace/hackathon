/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Giriş ekranı: iki sekme (Katılımcı, Jüri / Organizatör), tek form. Onaylar zorunludur: katılımcıda üç, jüride iki kutu (kayıt ücreti yok).
   Onay metinleri data/onaylar.json içindedir. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t;
  var form = document.getElementById('giris-form');
  var sekmeler = Array.prototype.slice.call(document.querySelectorAll('[data-sekme]'));
  var idAlan = document.getElementById('giris-id'), sifre = document.getElementById('giris-sifre');
  var mesaj = document.getElementById('giris-mesaj'), dugme = form.querySelector('[type=submit]');
  var TAKIM = window.GirisAyar.takimGirisi, secili = TAKIM ? 'takim' : 'juri', hata = null, sozluk = false;

  // Yalnızca bilinen site içi sayfalara dön; yoksa iç ana sayfa.
  function hedef() {
    var s = new URLSearchParams(location.search).get('donus') || '';
    if (/^(teslim|ic-takimlar|ic-siralama|panel|promptlar|puanlama|ai-degerlendirme|puan-tablosu|odul-toreni|odul-teslim|ic-oduller|ic-takvim|ic-kolokyum)\.html$|^ic\.html(#juri-yonerge)?$|^(profil|panel)\.html(#sifre)?$/.test(s)) return s;
    return 'panel.html';
  }
  if (window.Auth.oturumVar()) { location.replace(hedef()); return; }

  /* ---------- Onaylar ---------- */
  var kutular = Array.prototype.slice.call(form.querySelectorAll('[data-onay]')), onayNot = document.getElementById('onay-not');
  var bekliyor = false, metinler = null, pop = null, acik = null;
  function onaylar() {
    var o = {};
    kutular.forEach(function (k) { o[k.getAttribute('data-onay')] = k.checked; });
    return o;
  }
  function gerekli(k) { return secili !== 'juri' || k.getAttribute('data-onay') !== 'ucret'; }
  function hepsiOnayli() { return kutular.every(function (k) { return k.checked || !gerekli(k); }); }
  function dugmeDurumu() {
    if (!onayNot) return;
    dugme.disabled = bekliyor || !hepsiOnayli();
    if (hepsiOnayli() && hata === 'onay') { hata = null; ciz(); }
    onayNot.hidden = hepsiOnayli() || hata === 'onay';   // aynı uyarı iki kez görünmesin
  }
  kutular.forEach(function (k) { k.addEventListener('change', dugmeDurumu); });
  window.addEventListener('pageshow', dugmeDurumu);   // tarayıcı kutuları geri doldurursa

  function metinCiz() {
    if (!pop || !acik || !metinler) return;
    var m = metinler[acik], govde = pop.querySelector('.modal-govde');
    pop.querySelector('h2').textContent = I.sec(m.baslik);
    govde.textContent = '';
    I.sec(m.metin).split(/\n\s*\n/).forEach(function (p) {
      var el = document.createElement('p');
      el.textContent = p;
      govde.appendChild(el);
    });
    pop.querySelector('button').setAttribute('aria-label', t('genel.kapat'));
  }
  function metinAc(ad, donus) {
    if (!pop) {
      pop = document.createElement('dialog');
      pop.className = 'modal metin-modal';
      pop.setAttribute('aria-labelledby', 'metin-baslik');
      pop.innerHTML = '<div class="modal-ic"><div class="modal-bas"><h2 id="metin-baslik"></h2><button type="button" class="kapat">×</button></div><div class="modal-govde"></div></div>';
      pop.querySelector('button').addEventListener('click', function () { pop.close(); });
      pop.addEventListener('click', function (e) { if (e.target === pop) pop.close(); });
      pop.addEventListener('close', function () { if (pop.donus) pop.donus.focus(); });
      document.body.appendChild(pop);
    }
    acik = ad;
    pop.donus = donus;
    (metinler ? Promise.resolve(metinler) : window.Site.veri('data/onaylar.json')).then(function (d) {
      metinler = d;
      metinCiz();
      if (!pop.open) pop.showModal();
    }).catch(function (e) { hata = 'ag'; ciz(); console.warn('[giris] ' + e.message); });
  }
  form.addEventListener('click', function (e) {
    var b = e.target.closest('[data-metin]');
    if (b) metinAc(b.getAttribute('data-metin'), b);
  });

  function onayMetni() { return secili === 'juri' ? t('giris.onay-not-juri') : t('giris.onay-not'); }
  function ciz() {
    sekmeler.forEach(function (b) {
      var ac = b.getAttribute('data-sekme') === secili;
      b.setAttribute('aria-selected', ac ? 'true' : 'false');
      b.tabIndex = ac ? 0 : -1;
      if (ac) form.setAttribute('aria-labelledby', b.id);
    });
    if (!TAKIM) { sekmeler[0].parentNode.hidden = true; document.querySelector('.giris-ortak').hidden = true; document.getElementById('takim-kapali').hidden = false; }
    if (!sozluk) return;   // sözlük gelince yeniden çizilir
    kutular.forEach(function (k) {   // jüride kayıt ücreti kutusu yok; kapalı alan tarayıcı denetimine de girmez
      k.disabled = !gerekli(k);
      k.closest('.onay-satir').hidden = !gerekli(k);
    });
    onayNot.removeAttribute('data-i18n');
    onayNot.textContent = onayMetni();
    dugmeDurumu();
    document.getElementById('giris-id-etiket').textContent = secili === 'takim' ? t('giris.takim-id') : t('giris.juri-id');
    mesaj.textContent = !hata ? '' : hata === 'bilgi' ? t('giris.hata-bilgi') : hata === 'onay' ? onayMetni() : hata === 'kapali' ? t('giris.takim-kapali') : hata === 'donuk' ? t('giris.hata-donuk') : hata === 'cok' ? t('giris.hata-cok') : hata === 'sekme-juri' ? t('giris.hata-sekme-juri') : hata === 'sekme-takim' ? t('giris.hata-sekme-takim') : t('giris.hata-ag');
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
    if (bekliyor) return;
    if (!hepsiOnayli()) { hata = 'onay'; ciz(); dugmeDurumu(); return; }
    bekliyor = true; dugmeDurumu();
    hata = null; ciz();
    window.Auth.giris(idAlan.value, sifre.value, onaylar(), secili).then(function () {
      location.replace(hedef());
    }).catch(function (er) {
      hata = er.message; ciz();
      bekliyor = false; dugmeDurumu();
      if (hata === 'bilgi') { sifre.focus(); sifre.select(); }
    });
  });

  I.hazir.then(function () { sozluk = true; ciz(); });
  document.addEventListener('dil-degisti', function () { ciz(); metinCiz(); });
  dugmeDurumu();
})();
