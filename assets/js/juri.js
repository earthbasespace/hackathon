/* Jüri: herkese açık liste (juri.html) ve puanlama alanı tablosu (degerlendirme.html). Kişiler juri_profil_genel() RPC'sinden,
   gruplar ve ön bilgilerin İngilizcesi data/juri.json'dan. Fotoğraf ve logolar özel kovadan imzalı bağlantıyla açılır. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, S = window.Site, A = window.Auth, esc = S.esc;
  var kap = document.querySelector('[data-juri]'), tablo = document.querySelector('[data-juri-alan]');
  if (!kap && !tablo) return;
  var kisiler = null, tanim = null, c = null, url = {}, hata = false;

  function cev(m) { return m && I.dil === 'en' && tanim.en[m] || m || ''; }
  // "Dr., Peyzaj Mimarı" ya da "Dr. Öğretim Üyesi (Mimar)" → adın önünde "Dr.", altında gerisi
  function unvanBol(k) { var m = /^((?:Prof\. Dr\.|Doç\. Dr\.|Dr\.)(?: Öğr\. Üyesi)?)(?:[,\s]\s*(.+))?$/.exec(k.unvan || ''); return m ? [m[1], m[2] || ''] : ['', k.unvan || '']; }
  function tamAd(k) { var u = unvanBol(k)[0]; return (u ? u + ' ' : '') + k.ad; }
  function altUnvan(k) { return cev(unvanBol(k)[1]); }
  function basHarf(ad) { return ad.split(/\s+/).slice(0, 2).map(function (x) { return x.charAt(0); }).join(''); }
  var alanlar = window.Alan.cipler;
  function gorsel(yol, sinif, ad) {
    return yol && url[yol] ? '<img class="' + sinif + '" src="' + esc(url[yol]) + '" alt="' + esc(ad) + '" loading="lazy">' : '';
  }
  function satirlar(m) { return esc(m).replace(/\n+/g, '<br>'); }
  function kart(k) {
    var is = [cev(k.kurum), cev(k.pozisyon)].filter(Boolean).join(' · ');
    var ayr = [[t('juri.egitim'), k.egitim], [t('juri.calismalar'), k.calismalar]].filter(function (x) { return x[1]; });
    var bag = [[k.linkedin, 'LinkedIn'], [k.kurum_link, t('juri.kurum')], [k.sirket_link, t('juri.sirket')], [k.sosyal_link, t('juri.sosyal')]].map(function (b) { return b[0] ? S.disBag(b[0], b[1]) : ''; }).join('');
    return '<li class="kart juri-kart"><div class="juri-ust"><div class="juri-foto">' + (gorsel(k.foto, '', '') || '<span aria-hidden="true">' + esc(basHarf(k.ad)) + '</span>') + '</div>' +
      '<div><p class="juri-konum">' + esc(cev(k.konum)) + '</p><h3>' + esc(tamAd(k)) + '</h3>' + (altUnvan(k) ? '<p class="juri-unvan">' + esc(altUnvan(k)) + '</p>' : '') + '</div>' + alanlar(k.alanlar) + '</div>' +
      (k.uzmanlik ? '<p class="juri-uzmanlik"><span class="cip">' + esc(cev(k.uzmanlik)) + '</span></p>' : '') +
      '<div class="juri-is">' + gorsel(k.logo, 'juri-logo', '') + gorsel(k.sirket_logo, 'juri-logo', '') + '<p>' + esc(is) + '</p></div>' +
      (k.biyografi || ayr.length ? '<details class="juri-ayrinti"><summary>' + esc(t('juri.ayrinti')) + '</summary><div class="juri-bio" tabindex="0" role="region" aria-label="' + esc(t('juri.ayrinti') + ': ' + k.ad) + '">' + (k.biyografi ? '<p>' + satirlar(k.biyografi) + '</p>' : '') +
        ayr.map(function (x) { return '<h4>' + esc(x[0]) + '</h4><p>' + satirlar(x[1]) + '</p>'; }).join('') + '</div></details>' : '') +
      (bag ? '<p class="juri-baglar">' + bag + '</p>' : '') + '</li>';
  }
  function aiKart() {
    return '<li class="kart juri-kart juri-ai"><div class="juri-ust"><div class="juri-foto">' + S.ikon('kivilcim') + '</div><div><p class="juri-konum">' + esc(t('juri.ai-konum')) + '</p><h3>EarthBase AI</h3></div>' + alanlar(['D', 'E']) + '</div>' +
      '<div class="juri-is"><p>EARTH BASE Canada</p></div></li>';
  }
  // Hangi alanı kaç jüri puanlar
  function sayilar() {
    return '<ul class="juri-sayilar">' + window.Alan.JURI.map(function (h) {
      return '<li class="kat-' + h + '">' + window.Alan.cip(h) + '<b>' + kisiler.filter(function (k) { return k.alanlar.indexOf(h) >= 0; }).length + '</b><span>' + esc(t('juri.kisi')) + '</span></li>';
    }).join('') + '<li class="kat-D">' + alanlar(['D', 'E']) + '<b>AI</b><span>EarthBase AI</span></li></ul>';
  }
  function ciz() {
    if (hata) { if (kap) kap.innerHTML = '<p class="not-kutu" role="alert">' + esc(t('juri.hata')) + '</p>'; if (tablo) tablo.innerHTML = '<p class="not-kutu">' + esc(t('juri.hata')) + '</p>'; return; }
    if (!kisiler) return;
    if (kap) kap.innerHTML = sayilar() + tanim.gruplar.map(function (g) {
      var l = kisiler.filter(function (k) { return k.grup === g.id; });
      return '<section class="juri-grup juri-grup-' + g.id + '" aria-labelledby="jg-' + g.id + '"><h2 id="jg-' + g.id + '">' + S.ikon(g.ikon) + ' ' + esc(I.sec(g.ad)) + '</h2><ul class="juri-izgara">' +
        l.map(kart).join('') + (g.id === 'ai' ? aiKart() : '') + '</ul></section>';
    }).join('');
    if (tablo) {
      var sat = function (ad, kurum, l, k) {
        return '<tr><th scope="row"><span class="juri-mini">' + (k ? gorsel(k.foto, '', '') || '<i aria-hidden="true">' + esc(basHarf(k.ad)) + '</i>' : S.ikon('kivilcim')) + '</span>' + esc(ad) + '</th><td data-etiket="' + esc(t('juri.kurum')) + '">' + esc(kurum) + '</td>' +
          '<td data-etiket="' + esc(t('juri.alan')) + '">' + alanlar(l) + '</td></tr>';
      };
      tablo.innerHTML = '<div class="tablo-kap" tabindex="0" role="region" aria-labelledby="dg-juri"><table class="alan-tablo"><thead><tr><th scope="col">' + esc(t('juri.uye')) + '</th><th scope="col">' + esc(t('juri.kurum')) + '</th><th scope="col">' + esc(t('juri.alan')) + '</th></tr></thead><tbody>' +
        tanim.gruplar.map(function (g) {
          return '<tr class="alan-grup juri-grup-' + g.id + '"><th colspan="3" scope="colgroup">' + S.ikon(g.ikon) + ' ' + esc(I.sec(g.ad)) + '</th></tr>' + (g.id === 'ai' ? sat('EarthBase AI', 'EARTH BASE Canada', ['D', 'E'])
            : kisiler.filter(function (k) { return k.grup === g.id; }).map(function (k) { return sat(tamAd(k), cev(k.kurum), k.alanlar, k); }).join(''));
        }).join('') + '</tbody></table></div>';
    }
  }
  Promise.all([A.istemci(), S.veri('data/juri.json'), I.hazir]).then(function (r) {
    c = r[0]; tanim = r[1];
    return c.rpc('juri_profil_genel');
  }).then(function (r) {
    if (r.error) throw new Error(r.error.message);
    kisiler = r.data; ciz();
    var yollar = [];
    kisiler.forEach(function (k) { [k.foto, k.logo, k.sirket_logo].forEach(function (y) { if (y) yollar.push(y); }); });
    if (!yollar.length) return null;
    return c.storage.from('profil-foto').createSignedUrls(yollar, 3600).then(function (s) {
      if (s.error) return;
      s.data.forEach(function (x) { if (x.signedUrl) url[x.path] = x.signedUrl; });
      ciz();
    });
  }).catch(function (e) { console.warn('[juri] ' + e.message); hata = !kisiler; I.hazir.then(ciz); });
  document.addEventListener('dil-degisti', ciz);
})();
