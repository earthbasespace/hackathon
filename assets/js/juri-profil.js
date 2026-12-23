/* Profilim: jüri üyesi kendi profilini düzenler (juri_profil; görseller özel "profil-foto" kovasında juri-<no>/ klasörü).
   Doldurulan alanlar herkese açık Jüri sayfasında kendiliğinden görünür. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, A = window.Auth, G = window.Gorsel;
  var form = document.getElementById('juri-profil');
  if (!form || !A.oturumVar()) return;
  var KOVA = 'profil-foto', ALAN = ['unvan', 'uzmanlik', 'kurum', 'pozisyon', 'egitim', 'biyografi', 'calismalar', 'linkedin', 'kurum_link', 'sosyal_link'];
  var LINK = ['linkedin', 'kurum_link', 'sosyal_link'];
  var c = null, no = null, veri = null, son = null;
  function $(id) { return document.getElementById(id); }
  function mesaj(m, hata) { son = m; var p = $('jp-mesaj'); p.textContent = m ? m() : ''; p.className = 'form-mesaj' + (hata ? '' : ' form-mesaj--tamam'); }

  function onizle(ne) {
    var el = $('jp-' + ne + '-on'), yol = veri[ne];
    el.innerHTML = '';
    el.classList.toggle('dolu', !!yol);
    $('jp-' + ne + '-sil').hidden = !yol;
    $('jp-' + ne + '-sec').textContent = yol ? t('juri-profil.degistir') : t('juri-profil.sec');
    if (!yol) return;
    c.storage.from(KOVA).createSignedUrl(yol, 600).then(function (r) {
      if (r.error || veri[ne] !== yol) return;
      var img = new Image(); img.alt = ''; img.src = r.data.signedUrl; el.innerHTML = ''; el.appendChild(img);
    });
  }
  function gorselMesaj(ne, m, hata) { var p = $('jp-' + ne + '-mesaj'); p.textContent = m ? m() : ''; p.className = 'form-mesaj' + (hata ? '' : ' form-mesaj--tamam'); }
  function doldur() {
    $('jp-ad').textContent = veri.ad;
    ALAN.forEach(function (a) { $('jp-' + a).value = veri[a] || ''; });
    ['foto', 'logo'].forEach(function (n) { onizle(n); });
  }
  function yukle() {
    return c.from('juri_profil').select('*').eq('no', no).single().then(function (r) { if (r.error) throw new Error(r.error.message); veri = r.data; doldur(); });
  }
  // Görsel hemen kaydedilir (formdaki yazılara dokunmaz): yeni dosya yüklenir, kayıt güncellenir, eskisi kaldırılır. b yoksa silinir.
  function gorselKaydet(ne, b) {
    var eski = veri[ne], yol = b ? 'juri-' + no + '/' + ne + '-' + G.rastgele() + '.jpg' : null, d = {}, dugmeler = [$('jp-' + ne + '-sec'), $('jp-' + ne + '-sil')];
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
  ['foto', 'logo'].forEach(function (ne) {
    var giris = $('jp-' + ne), sec = $('jp-' + ne + '-sec');
    sec.addEventListener('click', function () { giris.click(); });
    giris.addEventListener('change', function () {
      var dosya = giris.files[0];
      if (!dosya) return;
      gorselMesaj(ne);
      G.kirp(dosya, ne === 'logo').then(function (b) { return b && gorselKaydet(ne, b); }, function (e) { gorselMesaj(ne, hataMetni(e), true); })
        .then(function () { giris.value = ''; sec.focus(); });
    });
    $('jp-' + ne + '-sil').addEventListener('click', function () {
      if (window.confirm(ne === 'foto' ? t('juri-profil.sil-foto') : t('juri-profil.sil-logo'))) gorselKaydet(ne, null).then(function () { sec.focus(); });
    });
  });
  function hataMetni(e) {
    var m = String(e && e.message || e);
    if (m === 'link') return function () { return t('juri-profil.hata-link'); };
    if (m === 'linkedin' || /linkedin_check/.test(m)) return function () { return t('juri-profil.hata-linkedin'); };
    if (m === 'buyuk' || /size|large|413/i.test(m)) return function () { return t('profil.hata-buyuk'); };
    if (m === 'tur') return function () { return t('profil.hata-tur'); };
    return function () { return t('profil.hata'); };
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = {}, dugme = form.querySelector('[type=submit]');
    try {
      ALAN.forEach(function (a) {
        var v = $('jp-' + a).value.trim();
        if (v && LINK.indexOf(a) >= 0) {
          if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
          v = v.replace(/^http:/i, 'https:');
          if (!/^https:\/\/[^\s<>"]+\.[^\s<>"]+$/.test(v)) throw new Error('link');
          if (a === 'linkedin') { v = v.replace(/^https:\/\/[^/]*/, function (x) { return x.toLowerCase(); }); if (!/^https:\/\/([a-z]+\.)?linkedin\.com\/./.test(v)) throw new Error('linkedin'); }
        }
        d[a] = v || null;
      });
    } catch (er) { mesaj(hataMetni(er), true); return; }
    dugme.disabled = true;
    mesaj(function () { return t('profil.kaydediliyor'); });
    c.from('juri_profil').update(d).eq('no', no).select('no').then(function (r) {
      if (r.error || !r.data.length) throw new Error(r.error ? r.error.message : 'satır yok');
      return yukle();
    }).then(function () { mesaj(function () { return t('juri-profil.kaydedildi'); }); }, function (er) { console.warn('[juri-profil] ' + (er.message || er)); mesaj(hataMetni(er), true); })
      .then(function () { dugme.disabled = false; });
  });
  document.addEventListener('dil-degisti', function () { if (son) $('jp-mesaj').textContent = son(); if (veri) ['foto', 'logo'].forEach(function (n) { gorselMesaj(n); onizle(n); }); });

  Promise.all([A.profil(), A.istemci(), I.hazir]).then(function (r) {
    if (!r[0] || !r[0].juriNo) return;
    c = r[1]; no = r[0].juriNo;
    // Form ancak kayıt geldikten sonra açılır; erken yazılan yazı ezilmesin, boş form kaydı silmesin.
    return yukle().then(function () { document.getElementById('juri-profil-kap').hidden = false; });
  }).catch(function (e) { console.warn('[juri-profil] ' + e.message); });
})();
