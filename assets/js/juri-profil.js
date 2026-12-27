/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Profilim: jüri üyesi kendi profilini düzenler (juri_profil; görseller özel "profil-foto" kovasında juri-<no>/ klasörü).
   Doldurulan alanlar herkese açık Jüri sayfasında kendiliğinden görünür. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, A = window.Auth, G = window.Gorsel, S = window.Site;
  var form = document.getElementById('juri-profil');
  if (!form || !A.oturumVar()) return;
  var KOVA = 'profil-foto', ALAN = ['unvan', 'uzmanlik', 'kurum', 'pozisyon', 'egitim', 'biyografi', 'calismalar', 'linkedin', 'kurum_link', 'sirket_link', 'sosyal_link'];
  var LINK = ['linkedin', 'kurum_link', 'sirket_link', 'sosyal_link'];
  var GORSEL = { foto: 'foto', logo: 'logo', sirket_logo: 'logo' };   // alan → kırpma türü ve dosya adı
  // Yazı uzunluğunda sınır yoktur; yalnızca bağlantıların biçimi denetlenir.
  var c = null, no = null, veri = null, son = null;
  function $(id) { return document.getElementById(id); }
  function mesaj(m, hata) { son = m; var p = $('jp-mesaj'); p.textContent = m ? m() : ''; p.className = 'form-mesaj' + (hata ? '' : ' form-mesaj--tamam'); }

  function onizle(ne) {
    var el = $('jp-' + ne + '-on'), yol = veri[ne];
    el.innerHTML = '';
    S.buyutKoy(el, null);
    el.classList.toggle('dolu', !!yol);
    $('jp-' + ne + '-sil').hidden = !yol;
    $('jp-' + ne + '-sec').textContent = yol ? t('juri-profil.degistir') : t('juri-profil.sec');
    if (!yol) return;
    c.storage.from(KOVA).createSignedUrl(yol, 600).then(function (r) {
      if (r.error || veri[ne] !== yol) return;
      var img = new Image(); img.alt = ''; img.src = r.data.signedUrl; el.innerHTML = ''; el.appendChild(img); S.buyutKoy(el, veri.ad);
    });
  }
  function gorselMesaj(ne, m, hata) { var p = $('jp-' + ne + '-mesaj'); p.textContent = m ? m() : ''; p.className = 'form-mesaj' + (hata ? '' : ' form-mesaj--tamam'); }
  function doldur() {
    $('jp-ad').textContent = veri.ad;
    ALAN.forEach(function (a) { $('jp-' + a).value = veri[a] || ''; $('jp-' + a).removeAttribute('aria-invalid'); });
    Object.keys(GORSEL).forEach(onizle);
  }
  function yukle() {
    return c.from('juri_profil').select('*').eq('no', no).single().then(function (r) { if (r.error) throw new Error(r.error.message); veri = r.data; doldur(); });
  }
  // Görsel hemen kaydedilir (formdaki yazılara dokunmaz): yeni dosya yüklenir, kayıt güncellenir, eskisi kaldırılır. b yoksa silinir.
  function gorselKaydet(ne, b) {
    var eski = veri[ne], yol = b ? 'juri-' + no + '/' + GORSEL[ne] + '-' + G.rastgele() + '.jpg' : null, d = {}, dugmeler = [$('jp-' + ne + '-sec'), $('jp-' + ne + '-sil')];
    d[ne] = yol;
    dugmeler.forEach(function (x) { x.disabled = true; });
    gorselMesaj(ne, function () { return t('profil.kaydediliyor'); });
    return (b ? c.storage.from(KOVA).upload(yol, b, { contentType: 'image/jpeg' }) : Promise.resolve({})).then(function (r) {
      if (r.error) throw r.error;
      return c.from('juri_profil').update(d).eq('no', no).select('no');
    }).then(function (r) {
      if (r.error || !r.data.length) { if (yol) c.storage.from(KOVA).remove([yol]); throw new Error(r.error ? r.error.message : 'satır yok'); }
      veri[ne] = yol;
      onizle(ne);
      return eski ? c.storage.from(KOVA).remove([eski]) : {};
    }).then(function (r) {   // "Silindi" ancak dosya da silinince yazar
      if (r.error) { console.warn('[juri-profil] eski dosya: ' + r.error.message); if (!b) throw r.error; }
      gorselMesaj(ne, function () { return b ? t('juri-profil.kaydedildi') : t('juri-profil.silindi'); });
    }).catch(function (e) { console.warn('[juri-profil] ' + (e.message || e)); gorselMesaj(ne, hataMetni(e), true); })
      .then(function () { dugmeler.forEach(function (x) { x.disabled = false; }); });
  }
  Object.keys(GORSEL).forEach(function (ne) {
    var giris = $('jp-' + ne), sec = $('jp-' + ne + '-sec');
    sec.addEventListener('click', function () { giris.click(); });
    giris.addEventListener('change', function () {
      var dosya = giris.files[0];
      if (!dosya) return;
      gorselMesaj(ne);
      G.kirp(dosya, GORSEL[ne]).then(function (b) { return b && gorselKaydet(ne, b); }, function (e) { gorselMesaj(ne, hataMetni(e), true); })
        .then(function () { giris.value = ''; sec.focus(); });
    });
    $('jp-' + ne + '-sil').addEventListener('click', function () {
      if (window.confirm(ne === 'foto' ? t('juri-profil.sil-foto') : ne === 'logo' ? t('juri-profil.sil-logo') : t('juri-profil.sil-sirket-logo'))) gorselKaydet(ne, null).then(function () { sec.focus(); });
    });
  });
  function alanAdi(a) { return form.querySelector('label[for="jp-' + a + '"]').textContent.replace(/\s*\(.*\)$/, ''); }
  // Alanın sorunu, yoksa null. Bağlantıda metnin içinden adres alınır, "https://" yoksa eklenir.
  function alanHatasi(a, v) {
    if (v && a === 'linkedin' && !/^https:\/\/([a-z]+\.)?linkedin\.com\/[^\s<>"]+$/.test(v)) return function () { return t('juri-profil.hata-linkedin'); };
    if (v && LINK.indexOf(a) >= 0 && !/^https:\/\/[^\s<>"]+\.[^\s<>"]+$/.test(v)) return function () { return t('juri-profil.hata-link'); };
    return null;
  }
  function deger(a) {
    var v = $('jp-' + a).value.trim();
    if (!v || LINK.indexOf(a) < 0) return v;
    var ic = /https?:\/\/[^\s<>"]+/i.exec(v);
    v = ic ? ic[0] : 'https://' + v;
    return v.replace(/^https?:\/\/[^/]*/i, function (x) { return x.toLowerCase().replace(/^http:/, 'https:'); });
  }
  function isaretle(hatalar) {
    ALAN.forEach(function (a) { if (hatalar[a]) $('jp-' + a).setAttribute('aria-invalid', 'true'); else $('jp-' + a).removeAttribute('aria-invalid'); });
    var l = Object.keys(hatalar);
    if (!l.length) return;
    mesaj(function () { return t('juri-profil.hata-alan') + ' ' + l.map(function (a) { return alanAdi(a) + ': ' + hatalar[a](); }).join(' '); }, true);
    $('jp-' + l[0]).focus();
  }
  ALAN.forEach(function (a) { $('jp-' + a).addEventListener('input', function () { this.removeAttribute('aria-invalid'); }); });
  function hataMetni(e) {
    var m = String(e && e.message || e);
    if (m === 'buyuk' || /size|large|413/i.test(m)) return function () { return t('profil.hata-buyuk'); };
    if (m === 'tur') return function () { return t('profil.hata-tur'); };
    return function () { return t('profil.hata'); };
  }
  // Veritabanı reddederse hangi alan olduğu kural adından bulunur.
  function kayitHatasi(e) {
    var m = /juri_profil_([a-z_]+)_check/.exec(e.message || ''), h = {};
    if (m && ALAN.indexOf(m[1]) >= 0) { h[m[1]] = alanHatasi(m[1], $('jp-' + m[1]).value.trim()) || function () { return t('juri-profil.hata-kabul'); }; isaretle(h); }
    else if (/fetch|network|load failed/i.test(e.message || '')) mesaj(function () { return t('giris.hata-ag'); }, true);
    else mesaj(hataMetni(e), true);
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = {}, hatalar = {}, dugme = form.querySelector('[type=submit]');
    ALAN.forEach(function (a) {
      var v = deger(a), h = alanHatasi(a, v);
      if (h) hatalar[a] = h;
      d[a] = v || null;
    });
    if (Object.keys(hatalar).length) { isaretle(hatalar); return; }
    dugme.disabled = true;
    mesaj(function () { return t('profil.kaydediliyor'); });
    c.from('juri_profil').update(d).eq('no', no).select('no').then(function (r) {
      if (r.error || !r.data.length) throw new Error(r.error ? r.error.message : 'satır yok');
      return yukle();
    }).then(function () { mesaj(function () { return t('juri-profil.kaydedildi'); }); }, function (er) { console.warn('[juri-profil] ' + (er.message || er)); kayitHatasi(er); })
      .then(function () { dugme.disabled = false; });
  });
  document.addEventListener('dil-degisti', function () { if (son) $('jp-mesaj').textContent = son(); if (veri) Object.keys(GORSEL).forEach(function (n) { gorselMesaj(n); onizle(n); }); });

  Promise.all([A.profil(), A.istemci(), I.hazir]).then(function (r) {
    if (!r[0] || !r[0].juriNo || r[0].gozlemci) return;   // gözlemcinin jüri profili yoktur
    c = r[1]; no = r[0].juriNo;
    // Form ancak kayıt geldikten sonra açılır; erken yazılan yazı ezilmesin, boş form kaydı silmesin.
    return yukle().then(function () { document.getElementById('juri-profil-kap').hidden = false; });
  }).catch(function (e) { console.warn('[juri-profil] ' + e.message); });
})();
