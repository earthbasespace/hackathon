/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Kapalı içerik. Bazı sayfaların metni, verisi, belgeleri ve videoları depoda değildir; Supabase'de özel "kapali" kovasındadır.
   İzin veritabanındadır (supabase/migrations/20261227090000_kapali_icerik.sql): uc/… tam yetkili hesaplar, juri/… jüri hesapları, ortak/… jüriler ve takımlar.
   Sayfa: <body data-kilit="uc|juri|ortak" data-betik="a.js b.js">; içerik gelince yerine konur, sayfanın betikleri ondan sonra yüklenir.
   Kaynak dosyalar yalnızca yerelde, _gizli/kapali/ altındadır; yüklemek için: python3 tools/kapali-yukle.py */
(function () {
  'use strict';
  var I = window.I18N, A = window.Auth, KOVA = 'kapali', IMZA_SN = 21600;
  var JURI_VERI = ['kriterler', 'fazlar-kisa'], UC_VERI = ['site', 'events', 'kolokyum', 'phases', 'possible-one', 'promptlar', 'kaynaklar', 'medya', 'rehber'], ORTAK_VERI = ['sss'];
  // Tırnak içinde tek başına duran dosya yolu: "assets/video/x.mp4", "./kit/x.zip"
  var DOSYA = /(["'])(?:\.\/)?((?:assets\/(?:video|dosyalar)\/|assets\/img\/(?:ornek-|konusmaci-|sema-|ay-ussu-komutani)|kit\/|oyunlar\/)[\w.\/-]+)\1/g;

  function indir(yol) {
    return A.istemci().then(function (c) { return c.storage.from(KOVA).download(yol); }).then(function (r) {
      if (r.error) throw new Error(yol + ': ' + r.error.message);
      return r.data.text();
    });
  }
  /* Metindeki dosya yollarını süreli bağlantıya çevirir. */
  function imzala(metin) {
    var yollar = [], m;
    DOSYA.lastIndex = 0;
    while ((m = DOSYA.exec(metin))) if (yollar.indexOf(m[2]) < 0) yollar.push(m[2]);
    if (!yollar.length) return metin;
    return A.istemci().then(function (c) { return c.storage.from(KOVA).createSignedUrls(yollar.map(function (y) { return 'uc/dosya/' + y; }), IMZA_SN); }).then(function (r) {
      var u = {};
      (r.data || []).forEach(function (x) { if (x.signedUrl) u[x.path.slice(9)] = x.signedUrl + (/\/kit\/|\.md$/.test(x.path) ? '&download=' + x.path.split('/').pop() : ''); });
      return metin.replace(DOSYA, function (hepsi, t, y) { return u[y] ? t + u[y] + t : hepsi; });
    });
  }
  function yolu(v) {
    var m = /^data\/([\w-]+)\.json$/.exec(v), ad = m && m[1];
    return !ad ? '' : JURI_VERI.indexOf(ad) >= 0 ? 'juri/data/' + ad + '.json' : UC_VERI.indexOf(ad) >= 0 ? 'uc/data/' + ad + '.json' : ORTAK_VERI.indexOf(ad) >= 0 ? 'ortak/data/' + ad + '.json' : '';
  }
  /* seviye: 'uc' (her şey), 'juri' ya da '' (yok). Yalnızca görünüm içindir. */
  function seviye(p) { return !p || p.rol !== 'juri' || p.misafir || p.odul ? '' : p.tam ? 'uc' : 'juri'; }

  window.Kilit = {
    seviye: seviye,
    bizim: function (u) { return String(u).indexOf(window.GirisAyar.url + '/storage/v1/object/sign/' + KOVA + '/') === 0; },
    kapali: function (v) { return !!yolu(v); },
    veri: function (v) { return indir(yolu(v)).then(imzala).then(JSON.parse); }
  };

  /* Depodaki .html dosyası metin olarak açılır: örnek oyun indirilip tarayıcıda çalıştırılır. */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="/' + KOVA + '/uc/dosya/oyunlar/"]');
    if (!a) return;
    e.preventDefault();
    var p = window.open('', '_blank');
    fetch(a.href).then(function (r) { return r.text(); }).then(function (h) {
      var u = URL.createObjectURL(new Blob([h], { type: 'text/html' }));
      if (p) p.location = u; else location.href = u;
    }).catch(function () { if (p) p.close(); });
  });

  var govde = document.body, gerek = govde.getAttribute('data-kilit');
  if (!gerek) return;
  var ana = document.getElementById('icerik'), surum = (/\?v=[\w-]+/.exec(document.currentScript.src) || [''])[0];

  function betikler(l) {   // sırayla çalışır
    l.forEach(function (b) { var s = document.createElement('script'); s.src = 'assets/js/' + b + surum; s.async = false; govde.appendChild(s); });
  }
  function ileti(baslik, metin, giris) {
    ana.innerHTML = '<div class="kap sayfa"><header class="sayfa-bas"><h1 data-i18n="' + baslik + '"></h1><p class="giris" data-i18n="' + metin + '"></p></header>' +
      '<p class="dugmeler"><a class="dugme dugme-ana" href="index.html" data-i18n="nav.index"></a>' + (giris ? '<a class="dugme" href="giris.html" data-i18n="kilit.juri-giris"></a>' : '') + '</p></div>';
    I.uygula(ana);
  }
  function ac(sv) {
    var sayfa = govde.getAttribute('data-sayfa');
    // Sözlüğün kapalı bölümü: dil değişince o dilinki de eklenir.
    I.ek = function (dil) {
      return Promise.all((gerek === 'ortak' ? ['ortak'] : gerek === 'uc' ? ['juri', 'uc'] : sv === 'uc' ? ['juri', 'uc'] : ['juri']).map(function (k) { return indir(k + '/i18n/' + dil + '.json').then(JSON.parse); }));
    };
    return Promise.all([indir((gerek === 'ortak' ? 'ortak' : sv === 'uc' && (gerek === 'uc' || sayfa === 'ic') ? 'uc' : 'juri') + '/sayfa/' + sayfa + '.html').then(imzala), I.hazir.then(function () { return I.degistir(I.dil); })]).then(function (r) {
      ana.innerHTML = r[0];
      I.uygula(ana);
      betikler(['main.js', 'geri-bildirim.js'].concat((govde.getAttribute('data-betik') || '').split(' ').filter(Boolean)));
      var h = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (h) h.scrollIntoView();
    });
  }
  Promise.all([A.profil(), I.hazir]).then(function (r) {
    var sv = seviye(r[0]);
    if (gerek === 'ortak' && r[0] && !r[0].misafir && !r[0].odul) return ac(sv);
    if (sv === 'uc' || (sv && sv === gerek)) return ac(sv);
    ileti('kilit.baslik', 'kilit.metin', !r[0]);
    betikler(['main.js', 'geri-bildirim.js']);
  }).catch(function (e) {
    console.warn('[kilit] ' + e.message);
    ileti('kilit.hata', 'kilit.hata-metin', false);
    betikler(['main.js', 'geri-bildirim.js']);
  });
})();
