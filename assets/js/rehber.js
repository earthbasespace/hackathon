/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Bilgilendirme rehberi (ic.html): yalnızca girişli hesaplar görür. Sayfalar özel kovadan kısa süreli imzalı bağlantıyla açılır.
   Sayfa değiştirme, yakınlaştırma, sürükleyerek kaydırma, tam ekran. İndirme düğmesi yoktur; sağ tık ve sürükleyip kaydetme kapalıdır
   (ekran görüntüsü engellenemez). Sayfa sayısı ve sayfadaki bağlantılar: data/rehber.json (scripts/rehber-yukle.py yazar). */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, S = window.Site, A = window.Auth, G = window.GirisAyar;
  if (!A.oturumVar()) return;
  var IMZA_SN = 300, EN_AZ = .4, EN_COK = 5, ADIM = 1.25;

  /* Site.rehber(kap, {kova, sayfa, baglar, baslik}): kap içindeki "Yükleniyor" paragrafının yerine görüntüleyici kurar.
     Sayfalar kovada sayfa-01.webp, sayfa-02.webp… Jüri yönergesi de bunu kullanır (juri-yonerge.js). */
  S.rehber = function (kap, veri) {
  var no = 1, olcek = 1, sayfalar = {}, sira = 0, hata = false;
  var alan, kagit, durum;

  function q(s) { return kap.querySelector(s); }

  function kur() {
    kap.querySelector('p').remove();
    kap.insertAdjacentHTML('beforeend', '<div class="rehber"><div class="rehber-bas" role="toolbar">' +
      '<button type="button" class="kapat" data-git="-1">‹</button><output class="rehber-no" aria-live="polite"></output><button type="button" class="kapat" data-git="1">›</button>' +
      '<span class="yakinlik" role="group"><button type="button" class="kapat" data-yakin="-1">−</button><output class="rehber-oran"></output><button type="button" class="kapat" data-yakin="1">+</button></span>' +
      '<button type="button" class="kapat" data-tam>' + S.ikon('tam-ekran') + '</button></div>' +
      '<div class="rehber-alan" tabindex="0" role="region"><p class="rehber-durum" role="status"></p><div class="rehber-kagit" hidden></div></div></div>');
    alan = q('.rehber-alan'); kagit = q('.rehber-kagit'); durum = q('.rehber-durum');
    var kutu = q('.rehber'), tam = q('[data-tam]');
    if (!kutu.requestFullscreen) tam.hidden = true;   // iPhone
    kutu.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-git')) git(no + Number(b.getAttribute('data-git')));
      else if (b.hasAttribute('data-yakin')) olcekle(olcek * (b.getAttribute('data-yakin') === '1' ? ADIM : 1 / ADIM));
      else if (document.fullscreenElement) document.exitFullscreen();
      else kutu.requestFullscreen().catch(function () { /* izin yok */ });
    });
    ['contextmenu', 'dragstart'].forEach(function (o) { alan.addEventListener(o, function (e) { e.preventDefault(); }); });
    alan.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'ArrowRight') git(no + 1);
      else if (e.key === 'ArrowLeft') git(no - 1);
      else if (e.key === '+' || e.key === '=') olcekle(olcek * ADIM);
      else if (e.key === '-') olcekle(olcek / ADIM);
      else return;
      e.preventDefault();
    });
    alan.addEventListener('wheel', function (e) {   // Ctrl + tekerlek ve dokunmatik yüzey çimdiklemesi
      if (!e.ctrlKey) return;
      e.preventDefault();
      olcekle(olcek * Math.exp(-e.deltaY / 200), e.clientX, e.clientY);
    }, { passive: false });
    surukleme();
    dokunma();
    window.addEventListener('resize', function () { olcekle(olcek); });
    document.addEventListener('fullscreenchange', function () { olcekle(olcek); });
  }

  /* Fareyle sürükleyerek kaydırma */
  function surukleme() {
    var b = null;
    alan.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('a')) return;
      b = { x: e.clientX, y: e.clientY, sx: alan.scrollLeft, sy: alan.scrollTop };
      alan.setPointerCapture(e.pointerId);
      alan.classList.add('tutuldu');
    });
    alan.addEventListener('pointermove', function (e) {
      if (!b) return;
      alan.scrollLeft = b.sx - (e.clientX - b.x);
      alan.scrollTop = b.sy - (e.clientY - b.y);
    });
    ['pointerup', 'pointercancel'].forEach(function (o) { alan.addEventListener(o, function () { b = null; alan.classList.remove('tutuldu'); }); });
  }

  /* İki parmak: yakınlaştırma. Tek parmak yana kaydırma: yakınlaştırılmamışken sayfa değiştirir. */
  function dokunma() {
    var ilkUzak = 0, ilkOlcek = 1, bas = null;
    function uzak(d) { return Math.hypot(d[0].clientX - d[1].clientX, d[0].clientY - d[1].clientY); }
    alan.addEventListener('touchstart', function (e) {
      bas = e.touches.length === 1 && olcek <= 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
      if (e.touches.length === 2) { ilkUzak = uzak(e.touches); ilkOlcek = olcek; }
    }, { passive: true });
    alan.addEventListener('touchmove', function (e) {
      if (e.touches.length !== 2 || !ilkUzak) return;
      e.preventDefault();
      olcekle(ilkOlcek * uzak(e.touches) / ilkUzak, (e.touches[0].clientX + e.touches[1].clientX) / 2, (e.touches[0].clientY + e.touches[1].clientY) / 2);
    }, { passive: false });
    alan.addEventListener('touchend', function (e) {
      if (e.touches.length < 2) ilkUzak = 0;
      if (!bas || e.touches.length) return;
      var dx = e.changedTouches[0].clientX - bas.x, dy = e.changedTouches[0].clientY - bas.y;
      bas = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) git(no + (dx < 0 ? 1 : -1));
    });
    ['gesturestart', 'gesturechange'].forEach(function (o) { alan.addEventListener(o, function (e) { e.preventDefault(); }); });
  }

  /* Ölçek 1 = sayfa alanın genişliğine sığar (en çok 860 px); 1'in altı uzaklaştırır. (x, y) noktası yerinde kalır. */
  function olcekle(o, x, y) {
    olcek = Math.max(EN_AZ, Math.min(EN_COK, o));
    if (Math.abs(olcek - 1) < .02) olcek = 1;
    var r = alan.getBoundingClientRect(), once = kagit.getBoundingClientRect();
    if (x == null) { x = r.left + r.width / 2; y = r.top + (olcek <= 1 ? 0 : r.height / 2); }
    var fx = once.width ? (x - once.left) / once.width : .5, fy = once.height ? (y - once.top) / once.height : 0;
    kagit.style.width = Math.floor(Math.min(alan.clientWidth, 860) * olcek) + 'px';
    var yeni = kagit.getBoundingClientRect();
    alan.scrollLeft += yeni.left + fx * yeni.width - x;
    alan.scrollTop += yeni.top + fy * yeni.height - y;
    metinler();
  }

  function metinler() {
    if (!alan) return;
    q('.rehber-no').innerHTML = '<span class="rehber-sozcuk">' + S.esc(t('rehber.sayfa')) + ' </span>' + no + ' / ' + veri.sayfa;
    q('.rehber-oran').textContent = I.yuzde(Math.round(olcek * 100));
    q('[data-git="-1"]').disabled = no === 1;
    q('[data-git="1"]').disabled = no === veri.sayfa;
    q('[data-yakin="-1"]').disabled = olcek <= EN_AZ + .001;
    q('[data-yakin="1"]').disabled = olcek === EN_COK;
    [['.rehber-bas', veri.baslik()], ['[data-git="-1"]', t('rehber.onceki')], ['[data-git="1"]', t('rehber.sonraki')], ['.yakinlik', t('takimlar.yakinlik')],
      ['[data-yakin="-1"]', t('takimlar.uzaklas')], ['[data-yakin="1"]', t('takimlar.yakinlas')], ['[data-tam]', t('rehber.tam-ekran')], ['.rehber-alan', t('rehber.alan')]].forEach(function (c) {
      q(c[0]).setAttribute('aria-label', c[1]);
    });
    q('[data-tam]').title = t('rehber.tam-ekran');
    durum.textContent = hata ? t('rehber.hata') : t('genel.yukleniyor');
  }

  function yukle(n) {
    if (sayfalar[n]) return sayfalar[n];
    sayfalar[n] = A.istemci().then(function (c) {
      return c.storage.from(veri.kova).createSignedUrl('sayfa-' + (n < 10 ? '0' : '') + n + '.webp', IMZA_SN);
    }).then(function (r) {
      if (r.error) throw r.error;
      return new Promise(function (tamam, red) {
        var im = new Image();
        im.draggable = false;
        im.onload = function () { tamam(im); };
        im.onerror = function () { red(new Error('görüntü')); };
        im.src = r.data.signedUrl;
      });
    });
    sayfalar[n].catch(function () { delete sayfalar[n]; });
    return sayfalar[n];
  }

  function git(n) {
    if (n < 1 || n > veri.sayfa) return;
    var istek = ++sira;
    no = n; hata = false;
    metinler();
    kagit.hidden = true; durum.hidden = false;
    yukle(n).then(function (im) {
      if (istek !== sira) return;
      im.alt = veri.baslik() + ' · ' + t('rehber.sayfa') + ' ' + n;
      kagit.textContent = '';
      kagit.appendChild(im);
      veri.baglar.filter(function (b) { return b.sayfa === n && S.guvenliUrl(b.url); }).forEach(function (b) {
        var a = document.createElement('a');
        a.href = b.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.setAttribute('aria-label', t('rehber.baglanti') + ' ' + t('genel.yeni-sekme'));
        a.style.cssText = 'left:' + b.x + '%;top:' + b.y + '%;width:' + b.en + '%;height:' + b.boy + '%';
        kagit.appendChild(a);
      });
      durum.hidden = true; kagit.hidden = false;
      olcekle(olcek);
      alan.scrollTop = 0;
      if (n < veri.sayfa) yukle(n + 1).catch(function () { /* sıradaki sayfa istenince yeniden denenir */ });
    }).catch(function (e) {
      if (istek === sira) { hata = true; metinler(); }
      console.warn('[rehber] ' + e.message);
    });
  }

  kur();
  git(1);
  document.addEventListener('dil-degisti', metinler);
  };

  var ogrenci = document.querySelector('[data-rehber]');
  if (!ogrenci) return;
  Promise.all([A.profil(), S.veri('data/rehber.json'), I.hazir]).then(function (r) {
    if (!r[0]) return;
    S.rehber(ogrenci, { kova: G.kovaRehber, sayfa: r[1].sayfa, baglar: r[1].baglar, baslik: function () { return t('rehber.baslik'); } });
    if (location.hash === '#rehber') ogrenci.scrollIntoView();
  }).catch(function (e) { var p = ogrenci.querySelector('p'); if (p) p.textContent = t('rehber.hata'); console.warn('[rehber] ' + e.message); });
})();
