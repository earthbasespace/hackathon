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
    if (!yol) return;
    c.storage.from(KOVA).createSignedUrl(yol, 600).then(function (r) {
      if (r.error) return;
      var img = new Image(); img.alt = ''; img.src = r.data.signedUrl; el.innerHTML = ''; el.appendChild(img);
    });
  }
  function doldur() {
    $('jp-ad').textContent = veri.ad;
    ALAN.forEach(function (a) { $('jp-' + a).value = veri[a] || ''; });
    ['foto', 'logo'].forEach(function (n) { $('jp-' + n).value = ''; onizle(n); });
  }
  function yukle() {
    return c.from('juri_profil').select('*').eq('no', no).single().then(function (r) { if (r.error) throw new Error(r.error.message); veri = r.data; doldur(); });
  }
  function gorselYukle(ne, yeni) {   // yeni dosya önce yüklenir; kayıt başarılı olunca eskisi kaldırılır
    var d = $('jp-' + ne).files[0];
    if (!d) return Promise.resolve();
    return G.kucult(d, true).then(function (b) {
      var yol = 'juri-' + no + '/' + ne + '-' + G.rastgele() + '.jpg';
      return c.storage.from(KOVA).upload(yol, b, { contentType: 'image/jpeg' }).then(function (r) { if (r.error) throw r.error; yeni[ne] = yol; });
    });
  }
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
    var d = {}, eski = [], dugme = form.querySelector('[type=submit]');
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
    gorselYukle('foto', d).then(function () { return gorselYukle('logo', d); }).then(function () {
      return c.from('juri_profil').update(d).eq('no', no).select('no');
    }).then(function (r) {
      if (r.error || !r.data.length) throw new Error(r.error ? r.error.message : 'satır yok');
      ['foto', 'logo'].forEach(function (n) { if (d[n] && veri[n]) eski.push(veri[n]); });
      if (eski.length) c.storage.from(KOVA).remove(eski);
      return yukle();
    }).then(function () { mesaj(function () { return t('juri-profil.kaydedildi'); }); }, function (er) { console.warn('[juri-profil] ' + (er.message || er)); mesaj(hataMetni(er), true); })
      .then(function () { dugme.disabled = false; });
  });
  document.addEventListener('dil-degisti', function () { if (son) $('jp-mesaj').textContent = son(); });

  Promise.all([A.profil(), A.istemci(), I.hazir]).then(function (r) {
    if (!r[0] || !r[0].juriNo) return;
    c = r[1]; no = r[0].juriNo;
    document.getElementById('juri-profil-kap').hidden = false;
    return yukle();
  }).catch(function (e) { console.warn('[juri-profil] ' + e.message); });
})();
