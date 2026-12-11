/* Hesabım: rol, bağlantılar, şifre değiştirme; jüri hesabında geri bildirim listesi. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, A = window.Auth;
  if (!A.oturumVar()) return;
  var p = null, hata = false, sonuc = null;
  var form = document.getElementById('sifre-form'), yeni = document.getElementById('sifre-yeni'), tekrar = document.getElementById('sifre-tekrar');
  var mesaj = document.getElementById('sifre-mesaj');

  function ciz() {
    document.getElementById('panel-rol').textContent = hata ? t('giris.hata-ag') : !p ? t('genel.yukleniyor')
      : p.rol === 'juri' ? t('panel.juri') : t('takim.ad') + ' ' + p.takim_no;
    mesaj.textContent = !sonuc ? '' : sonuc === 'tamam' ? t('sifre.tamam') : sonuc === 'kisa' ? t('sifre.kisa') : sonuc === 'farkli' ? t('sifre.farkli')
      : sonuc === 'ayni' ? t('sifre.ayni') : sonuc === 'zayif' ? t('sifre.zayif') : t('giris.hata-ag');
    mesaj.className = 'form-mesaj' + (sonuc === 'tamam' ? ' form-mesaj--tamam' : '');
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    sonuc = yeni.value.length < 8 ? 'kisa' : yeni.value !== tekrar.value ? 'farkli' : null;
    ciz();
    if (sonuc) return;
    var d = form.querySelector('[type=submit]');
    d.disabled = true;
    A.sifreDegistir(yeni.value).then(function () { sonuc = 'tamam'; form.reset(); }, function (er) { sonuc = er.message; })
      .then(function () { d.disabled = false; ciz(); });
  });
  if (location.hash === '#sifre') document.getElementById('sifre').open = true;
  window.addEventListener('hashchange', function () { if (location.hash === '#sifre') document.getElementById('sifre').open = true; });

  /* Jüri / organizatör: gelen geri bildirimler (yeniden eskiye, en çok 500). Erişimi veritabanı kuralı belirler. */
  var gb = null, gbHata = false;
  function gbCiz() {
    if (!p || p.rol !== 'juri') return;
    var durum = document.getElementById('gb-durum'), liste = document.getElementById('gb-liste');
    document.getElementById('geri-bildirimler').hidden = false;
    durum.textContent = gbHata ? t('giris.hata-ag') : !gb ? t('genel.yukleniyor') : gb.length ? '' : t('geri.yok');
    durum.hidden = !durum.textContent;
    liste.textContent = '';
    (gb || []).forEach(function (g) {
      var li = document.createElement('li'), ust = document.createElement('p'), ad = document.createElement('strong'), metin = document.createElement('p');
      li.className = 'kart';
      ust.className = 'gb-ust';
      ad.textContent = g.takim_no ? t('takim.ad') + ' ' + g.takim_no : t('panel.juri');
      ust.appendChild(ad);
      ust.appendChild(document.createTextNode(' · ' + new Date(g.zaman).toLocaleString(I.dil === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' })));
      metin.className = 'gb-metin';
      metin.textContent = g.mesaj;
      li.appendChild(ust);
      li.appendChild(metin);
      liste.appendChild(li);
    });
  }
  function gbAl() {
    if (!p || p.rol !== 'juri') return;
    gbCiz();
    A.istemci().then(function (c) { return c.from('geri_bildirim').select('takim_no,mesaj,zaman').order('zaman', { ascending: false }).limit(500); })
      .then(function (r) { if (r.error) throw new Error(r.error.message); gb = r.data; gbHata = false; })
      .catch(function (e) { gbHata = true; console.warn('[panel] ' + e.message); }).then(gbCiz);
  }
  document.addEventListener('geri-bildirim-gitti', gbAl);

  Promise.all([A.profil(), I.hazir]).then(function (r) { p = r[0]; ciz(); gbAl(); }).catch(function () { hata = true; ciz(); });
  document.addEventListener('dil-degisti', function () { ciz(); gbCiz(); });
})();
