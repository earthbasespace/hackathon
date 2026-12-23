/* Ortak jüri hesabının ilk puanlama tablosu (puant.html, 1–10). Kişisel jüri hesapları A–E kriterlerini puanlama.html'de puanlar.
   Takım ve girişsiz ziyaretçi ipucu görmeden yönlendirilir.
   Asıl koruma veritabanındadır (juri_puan tablosu, yalnızca ozel.juri_mi()). Öğrenci adı yoktur: takım no × rol × jüri üyesi. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, A = window.Auth, S = window.Site;
  if (!A.oturumVar()) { location.replace('index.html'); return; }
  var TAKIM = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], ROL = ['DR', 'YL', 'L', 'K12'];
  var c = null, puanlar = [], uyeler = [], kirli = {};
  var secim = document.getElementById('puant-uye'), tablo = document.getElementById('puant-tablo'),
    ozet = document.getElementById('puant-ozet'), mesaj = document.getElementById('puant-mesaj');

  function anahtar(n, r) { return n + '|' + r; }
  function uye() { return secim.value; }
  function bul(n, r, u) {
    for (var i = 0; i < puanlar.length; i++) { var p = puanlar[i]; if (p.takim_no === n && p.rol === r && p.juri_uyesi === u) return p; }
    return null;
  }
  function dur(metin, tamam) { mesaj.textContent = metin || ''; mesaj.className = 'form-mesaj' + (tamam ? ' form-mesaj--tamam' : ''); }

  function uyeCiz() {
    var once = secim.value;
    // Kayıtta değişmeyen değer (deger), ekranda seçili dildeki ad (etiket).
    secim.innerHTML = uyeler.map(function (u) { return '<option value="' + S.esc(u.deger) + '">' + S.esc(u.etiket()) + '</option>'; }).join('');
    if (once) secim.value = once;
  }
  function tabloCiz() {
    var h = '<thead><tr><th scope="col">' + S.esc(t('puant.takim')) + '</th>' + ROL.map(function (r) { return '<th scope="col">' + r + '</th>'; }).join('') + '</tr></thead><tbody>';
    TAKIM.forEach(function (n) {
      h += '<tr><th scope="row">' + S.esc(t('takim.ad')) + ' ' + n + '</th>' + ROL.map(function (r) {
        var p = bul(n, r, uye());
        return '<td><input type="number" min="1" max="10" step="1" inputmode="numeric" data-n="' + n + '" data-r="' + r + '" value="' + (p ? p.puan : '') +
          '" aria-label="' + S.esc(t('takim.ad') + ' ' + n + ' · ' + r) + '"></td>';
      }).join('') + '</tr>';
    });
    tablo.innerHTML = h + '</tbody>';
  }
  function ort(l) { return l.length ? l.reduce(function (a, b) { return a + b; }, 0) / l.length : null; }
  function yaz(x) { return x == null ? '–' : x.toFixed(1).replace('.', I.dil === 'en' ? '.' : ','); }
  function ozetCiz() {
    var satir = TAKIM.map(function (n) {
      var rolOrt = ROL.map(function (r) { return ort(puanlar.filter(function (p) { return p.takim_no === n && p.rol === r; }).map(function (p) { return p.puan; })); });
      var dolu = rolOrt.filter(function (x) { return x != null; });
      var juri = {};
      puanlar.forEach(function (p) { if (p.takim_no === n) juri[p.juri_uyesi] = 1; });
      return { n: n, rolOrt: rolOrt, ort: ort(dolu), juri: Object.keys(juri).length };
    });
    var sirali = satir.filter(function (s) { return s.ort != null; }).sort(function (a, b) { return b.ort - a.ort; });
    satir.forEach(function (s) { var i = sirali.indexOf(s); s.sira = i < 0 ? null : i + 1; });
    satir.sort(function (a, b) { return (a.sira || 99) - (b.sira || 99) || a.n - b.n; });
    ozet.innerHTML = '<thead><tr><th scope="col">' + S.esc(t('puant.sira')) + '</th><th scope="col">' + S.esc(t('puant.takim')) + '</th>' +
      ROL.map(function (r) { return '<th scope="col">' + r + '</th>'; }).join('') +
      '<th scope="col">' + S.esc(t('puant.ortalama')) + '</th><th scope="col">' + S.esc(t('puant.juri-sayisi')) + '</th></tr></thead><tbody>' +
      satir.map(function (s) {
        return '<tr><td>' + (s.sira || '–') + '</td><th scope="row">' + S.esc(t('takim.ad')) + ' ' + s.n + '</th>' +
          s.rolOrt.map(function (x) { return '<td>' + yaz(x) + '</td>'; }).join('') + '<td><strong>' + yaz(s.ort) + '</strong></td><td>' + s.juri + '</td></tr>';
      }).join('') + '</tbody>';
  }
  function ciz() { uyeCiz(); tabloCiz(); ozetCiz(); }

  function yukle() {
    return c.from('juri_puan').select('takim_no,rol,juri_uyesi,puan').then(function (r) {
      if (r.error) throw r.error;
      puanlar = r.data || [];
    });
  }
  function kaydet(liste) {
    if (!liste.length) return Promise.resolve();
    var u = uye(), ekle = [], sil = [];
    liste.forEach(function (x) {
      var v = x.value.trim(), n = Number(x.getAttribute('data-n')), r = x.getAttribute('data-r');
      if (v === '') sil.push({ n: n, r: r });
      else if (/^([1-9]|10)$/.test(v)) ekle.push({ takim_no: n, rol: r, juri_uyesi: u, puan: Number(v) });
      else throw new Error('aralik');
    });
    var isler = [];
    if (ekle.length) isler.push(c.from('juri_puan').upsert(ekle, { onConflict: 'takim_no,rol,juri_uyesi' }));
    sil.forEach(function (s) { isler.push(c.from('juri_puan').delete().match({ takim_no: s.n, rol: s.r, juri_uyesi: u })); });
    return Promise.all(isler).then(function (r) {
      r.forEach(function (x) { if (x.error) throw x.error; });
      return yukle();
    });
  }
  function kaydetKirli() {
    var l = Object.keys(kirli).map(function (k) { return kirli[k]; });
    kirli = {};
    var s;
    try { s = kaydet(l); } catch (e) { dur(t('puant.aralik')); return; }
    s.then(function () { ozetCiz(); dur(l.length ? t('puant.kaydedildi') : '', true); }, function () { dur(t('puant.hata')); });
  }

  tablo.addEventListener('change', function (e) {
    var x = e.target;
    if (!x.matches('input')) return;
    kirli[anahtar(x.getAttribute('data-n'), x.getAttribute('data-r'))] = x;
    kaydetKirli();
  });
  document.getElementById('puant-kaydet').addEventListener('click', function () {
    Array.prototype.forEach.call(tablo.querySelectorAll('input'), function (x) {
      var p = bul(Number(x.getAttribute('data-n')), x.getAttribute('data-r'), uye());
      if (String(p ? p.puan : '') !== x.value.trim()) kirli[anahtar(x.getAttribute('data-n'), x.getAttribute('data-r'))] = x;
    });
    kaydetKirli();
  });
  secim.addEventListener('change', function () { dur(); tabloCiz(); });

  Promise.all([A.profil(), I.hazir]).then(function (r) {
    var p = r[0];
    if (!p || p.rol !== 'juri' || p.misafir) { location.replace(p ? 'panel.html' : 'index.html'); return null; }
    if (p.juriNo) { location.replace('puanlama.html'); return null; }
    return Promise.all([A.istemci(), S.veri('data/people.json').catch(function () { return {}; })]).then(function (x) {
      c = x[0];
      // data/people.json boşsa "Jüri üyesi 1–3" kullanılır.
      var kisi = ((x[1] || {}).kisiler || []).filter(function (k) { return k && k.rol === 'juri' && k.ad; })
        .map(function (k) { var ad = typeof k.ad === 'object' ? k.ad.tr : k.ad; return { deger: ad, etiket: function () { return I.sec(k.ad); } }; });
      uyeler = kisi.length ? kisi : [1, 2, 3].map(function (i) { return { deger: 'Jüri üyesi ' + i, etiket: function () { return t('puant.uye-varsayilan') + ' ' + i; } }; });
      return yukle();
    }).then(function () {
      ciz();
      document.body.classList.add('puant-tamam');
    });
  }).catch(function () { location.replace('index.html'); });
  document.addEventListener('dil-degisti', function () { if (c) ciz(); });
})();
