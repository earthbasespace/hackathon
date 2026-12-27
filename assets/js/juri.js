/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Jüri: herkese açık liste (juri.html, iç menüyle ic-juri.html) ve puanlama alanı tablosu (degerlendirme.html). Kişiler juri_profil_genel() RPC'sinden,
   gruplar ve ön bilgilerin İngilizcesi data/juri.json'dan. Fotoğraf ve logolar özel kovadan imzalı bağlantıyla açılır. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, S = window.Site, A = window.Auth, esc = S.esc;
  var kap = document.querySelector('[data-juri]'), tablo = document.querySelector('[data-juri-alan]');
  if (!kap && !tablo) return;
  var kisiler = null, tanim = null, c = null, url = {}, hata = false, acik = {};

  function cev(m) { return m && (tanim[I.dil] || {})[m] || m || ''; }
  // "Dr., Peyzaj Mimarı" ya da "Dr. Öğretim Üyesi (Mimar)" → adın önünde "Dr.", altında gerisi
  function unvanBol(k) { var m = /^((?:Prof\. Dr\.|Doç\. Dr\.|Dr\.)(?: Öğr\. Üyesi)?)(?:[,\s]\s*(.+))?$/.exec(k.unvan || ''); return m ? [m[1], m[2] || ''] : ['', k.unvan || '']; }
  function tamAd(k) { var u = unvanBol(k)[0]; return (u ? u + ' ' : '') + k.ad; }
  function altUnvan(k) { return cev(unvanBol(k)[1]); }
  function basHarf(ad) { return ad.split(/\s+/).slice(0, 2).map(function (x) { return x.charAt(0); }).join(''); }
  var alanlar = window.Alan.cipler;
  function gorsel(yol) { return yol && url[yol] ? '<img src="' + esc(url[yol]) + '" alt="" loading="lazy">' : ''; }
  function logo(yol, ad) { var g = gorsel(yol); return g ? '<span class="juri-logo"' + S.buyutOz(ad) + '>' + g + '</span>' : ''; }
  function satirlar(m) { return esc(m).replace(/\n+/g, '<br>'); }
  // Projeler satır satır yazılmışsa liste olur
  function metin(id, m) {
    var l = m.split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
    return id === 'calismalar' && l.length > 1 ? '<ul>' + l.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<p>' + satirlar(m) + '</p>';
  }
  /* Biyografi, Eğitim, Projeler: yan yana elips düğmeler; seçilen bölüm kartın içinde kaydırmasız açılır. */
  function bolumler(k) {
    var l = [['biyografi', t('juri.ayrinti')], ['egitim', t('juri.egitim')], ['calismalar', t('juri.calismalar')]].filter(function (x) { return k[x[0]]; });
    if (!l.length) return '';
    var a = acik[k.no];
    return '<div class="juri-dugmeler">' + l.map(function (x) {
      return '<button type="button" data-jb="' + x[0] + '" aria-expanded="' + (a === x[0]) + '" aria-controls="jb-' + k.no + '" aria-label="' + esc(x[1] + ': ' + k.ad) + '">' + esc(x[1]) + '</button>';
    }).join('') + '</div><div class="juri-metin" id="jb-' + k.no + '"' + (a ? '' : ' hidden') + '>' + (a ? metin(a, k[a]) : '') + '</div>';
  }
  function kart(k) {
    var is = [cev(k.kurum), cev(k.pozisyon)].filter(Boolean).join(' · ');
    var bag = S.simgeBaglar([k.linkedin, k.sosyal_link, k.kurum_link, k.sirket_link], k.ad), foto = gorsel(k.foto);
    return '<li class="kart juri-kart" id="juri-' + k.no + '" data-juri-no="' + k.no + '"><div class="juri-ust"><div class="juri-foto"' + (foto ? S.buyutOz(k.ad) : '') + '>' + (foto || '<span aria-hidden="true">' + esc(basHarf(k.ad)) + '</span>') + '</div>' +
      '<div><p class="juri-konum">' + esc(cev(k.konum)) + '</p><h3>' + esc(tamAd(k)) + '</h3>' + (altUnvan(k) ? '<p class="juri-unvan">' + esc(altUnvan(k)) + '</p>' : '') + '</div>' + alanlar(k.alanlar) + '</div>' +
      (k.uzmanlik ? '<p class="juri-uzmanlik"><span class="cip">' + esc(cev(k.uzmanlik)) + '</span></p>' : '') +
      '<div class="juri-is">' + logo(k.logo, k.kurum || k.ad) + logo(k.sirket_logo, k.ad + ': ' + t('juri.sirket')) + '<p>' + esc(is) + '</p></div>' +
      bolumler(k) +
      (bag ? '<p class="juri-baglar">' + bag + '</p>' : '') + '</li>';
  }
  function aiKart() {
    return '<li class="kart juri-kart juri-ai"><div class="juri-ust"><div class="juri-foto juri-foto--ai">' + window.Alan.aiLogo() + '</div><div><p class="juri-konum">' + esc(t('juri.ai-konum')) + '</p><h3>EARTH BASE AI</h3></div>' + alanlar(window.Alan.AI) + '</div>' +
      '<div class="juri-is"><p>EARTH BASE Canada</p></div></li>';
  }
  // Hangi alanı kaç jüri puanlar
  function sayilar() {
    return '<ul class="juri-sayilar">' + window.Alan.JURI.map(function (h) {
      return '<li class="kat-' + h + '">' + window.Alan.cip(h) + '<b>' + kisiler.filter(function (k) { return k.alanlar.indexOf(h) >= 0; }).length + '</b><span>' + esc(t('juri.kisi')) + '</span></li>';
    }).join('') + '<li class="kat-E">' + alanlar(window.Alan.AI) + '<b>AI</b><span>EARTH BASE AI</span></li></ul>';
  }
  function ciz() {
    if (hata) { if (kap) kap.innerHTML = '<p class="not-kutu" role="alert">' + esc(t('juri.hata')) + '</p>'; if (tablo) tablo.innerHTML = '<p class="not-kutu">' + esc(t('juri.hata')) + '</p>'; return; }
    if (!kisiler) return;
    if (kap) kap.innerHTML = sayilar() + tanim.gruplar.map(function (g) {
      var l = kisiler.filter(function (k) { return k.grup === g.id; });
      if (!l.length && g.id !== 'ai') return '';
      return '<section class="juri-grup juri-grup-' + g.id + '" aria-labelledby="jg-' + g.id + '"><h2 id="jg-' + g.id + '">' + S.ikon(g.ikon) + ' ' + esc(I.sec(g.ad)) + '</h2><ul class="juri-izgara">' +
        l.map(kart).join('') + (g.id === 'ai' ? aiKart() : '') + '</ul></section>';
    }).join('');
    if (tablo) {
      var sat = function (ad, kurum, l, k) {
        return '<tr><th scope="row"><span class="juri-mini"' + (k && gorsel(k.foto) ? S.buyutOz(k.ad) : '') + '>' + (k ? gorsel(k.foto) || '<i aria-hidden="true">' + esc(basHarf(k.ad)) + '</i>' : window.Alan.aiLogo()) + '</span>' + esc(ad) + '</th><td data-etiket="' + esc(t('juri.kurum')) + '">' + esc(kurum) + '</td>' +
          '<td data-etiket="' + esc(t('juri.alan')) + '">' + alanlar(l) + '</td></tr>';
      };
      tablo.innerHTML = '<div class="tablo-kap" tabindex="0" role="region" aria-labelledby="dg-juri"><table class="alan-tablo"><thead><tr><th scope="col">' + esc(t('juri.uye')) + '</th><th scope="col">' + esc(t('juri.kurum')) + '</th><th scope="col">' + esc(t('juri.alan')) + '</th></tr></thead><tbody>' +
        tanim.gruplar.map(function (g) {
          if (g.id !== 'ai' && !kisiler.some(function (k) { return k.grup === g.id; })) return '';
          return '<tr class="alan-grup juri-grup-' + g.id + '"><th colspan="3" scope="colgroup">' + S.ikon(g.ikon) + ' ' + esc(I.sec(g.ad)) + '</th></tr>' + (g.id === 'ai' ? sat('EARTH BASE AI', 'EARTH BASE Canada', window.Alan.AI)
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
      ciz(); git();
    });
  }).catch(function (e) { console.warn('[juri] ' + e.message); hata = !kisiler; I.hazir.then(ciz); });
  // juri.html#juri-4: kişinin kartına iner (Hakkında sayfasındaki yüzlerden)
  function git() {
    var el = kap && /^#juri-\d+$/.test(location.hash) && document.getElementById(location.hash.slice(1));
    if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('hedef'); }
  }
  if (kap) kap.addEventListener('click', function (e) {
    var b = e.target.closest('[data-jb]');
    if (!b) return;
    var li = b.closest('[data-juri-no]'), no = li.getAttribute('data-juri-no'), id = b.getAttribute('data-jb'), p = li.querySelector('.juri-metin');
    var k = kisiler.filter(function (x) { return String(x.no) === no; })[0];
    acik[no] = acik[no] === id ? null : id;
    li.querySelectorAll('[data-jb]').forEach(function (x) { x.setAttribute('aria-expanded', String(x.getAttribute('data-jb') === acik[no])); });
    p.hidden = !acik[no];
    p.innerHTML = acik[no] ? metin(id, k[id]) : '';
  });
  document.addEventListener('dil-degisti', ciz);
})();
