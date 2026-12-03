/* Ortak yardımcılar: veri yükleme, güvenli metin, alt bilgi. */
(function () {
  'use strict';

  var Y = (window.Yuzey = {});

  Y.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  // Metni güvenle HTML'e çevirir: `kod` → <code>, TEYİT BEKLİYOR → etiket.
  Y.fmt = function (s) {
    var h = Y.esc(s);
    h = h.replace(/`([^`]+)`/g, '<code>$1</code>');
    h = h.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    h = h.replace(/TEYİT BEKLİYOR/g, '<span class="teyit">TEYİT BEKLİYOR</span>');
    return h;
  };

  // Yalnızca https:// ya da göreli bağlantılara izin ver.
  Y.guvenliUrl = function (u) {
    if (typeof u !== 'string') return '';
    u = u.trim();
    if (/^https:\/\/[^\s]+$/i.test(u)) return u;
    if (/^\.{0,2}\/?[A-Za-z0-9_\-]/.test(u) && !/^[a-z][a-z0-9+.\-]*:/i.test(u) && u.charAt(0) !== '/') return u;
    return '';
  };

  Y.disMi = function (u) {
    return /^https:\/\//i.test(u);
  };

  // indir: true ise göreli dosyaya download özniteliği eklenir.
  Y.baglanti = function (url, metin, sinif, indir) {
    var u = Y.guvenliUrl(url);
    if (!u) return '';
    var dis = Y.disMi(u);
    return (
      '<a class="' + (sinif || '') + '" href="' + Y.esc(u) + '"' +
      (dis ? ' target="_blank" rel="noopener noreferrer"' : '') +
      (indir && !dis ? ' download' : '') + '>' +
      Y.esc(metin) +
      (dis ? '<span class="gizli"> (yeni sekmede açılır)</span><span aria-hidden="true" class="ok"> ↗</span>' : '') +
      '</a>'
    );
  };

  Y.veri = function (yol) {
    return fetch(yol, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(yol + ' yüklenemedi (' + r.status + ')');
      return r.json();
    });
  };

  Y.hataGoster = function (hedef) {
    if (!hedef) return;
    hedef.innerHTML =
      '<div class="kutu kutu-uyari" role="alert"><strong>İçerik yüklenemedi.</strong> ' +
      'Sayfayı yenilemeyi dene. Siteyi bilgisayarında dosya olarak açtıysan bir yerel sunucu kullan ' +
      '(<code>python3 -m http.server</code>).</div>';
  };

  // localStorage her zaman try/catch içinde.
  Y.depo = {
    oku: function (anahtar) {
      try {
        var v = window.localStorage.getItem(anahtar);
        return v ? JSON.parse(v) : null;
      } catch (e) {
        return null;
      }
    },
    yaz: function (anahtar, deger) {
      try {
        window.localStorage.setItem(anahtar, JSON.stringify(deger));
        return true;
      } catch (e) {
        return false;
      }
    },
    sil: function (anahtar) {
      try {
        window.localStorage.removeItem(anahtar);
        return true;
      } catch (e) {
        return false;
      }
    }
  };

  // Yenileme notu: sayfanın üstünde küçük, kapatılabilir bir not.
  // Kapatılınca sürüm localStorage'a yazılır; sürüm değişince (stamp-version.sh) yeniden görünür.
  (function yenilemeNotu() {
    var surum = '';
    var s = document.querySelector('script[src*="assets/js/ortak.js"]');
    var m = s && /[?&]v=([^&]+)/.exec(s.getAttribute('src'));
    if (m) surum = m[1];
    var ANAHTAR = 'yenileme-notu-kapali';
    if (Y.depo.oku(ANAHTAR) === surum) return;
    var not = document.createElement('div');
    not.className = 'yenile-notu';
    not.setAttribute('role', 'note');
    not.innerHTML = '<div class="kap yenile-ic"><p>Güncel görmüyorsan sayfayı yenile: ' +
      'Windows <kbd>Ctrl+Shift+R</kbd> (ya da <kbd>Ctrl+F5</kbd>), Mac <kbd>Cmd+Shift+R</kbd>.</p>' +
      '<button type="button" class="yenile-kapat" aria-label="Notu kapat">×</button></div>';
    not.querySelector('button').addEventListener('click', function () {
      Y.depo.yaz(ANAHTAR, surum);
      not.remove();
    });
    var atla = document.querySelector('.atla');
    if (atla && atla.nextSibling) atla.parentNode.insertBefore(not, atla.nextSibling);
    else document.body.insertBefore(not, document.body.firstChild);
  })();

  // site.json bir kez yüklenir; alt bilgi ve data-site alanları doldurulur.
  Y.site = Y.veri('data/site.json').then(function (d) {
    var s = d.site || {};
    Array.prototype.forEach.call(document.querySelectorAll('[data-site]'), function (el) {
      var k = el.getAttribute('data-site');
      if (s[k]) el.innerHTML = Y.fmt(s[k]);
    });
    // İletişim bağlantıları (alt bilgi).
    Array.prototype.forEach.call(document.querySelectorAll('[data-iletisim]'), function (el) {
      el.innerHTML = (s.iletisim || []).map(function (x) { return Y.baglanti(x.url, x.ad, ''); }).filter(Boolean).join(' · ');
    });
    return d;
  });
  // Hata sayfa betiklerinde ele alınır; burada yakalanmamış söz uyarısını önle.
  Y.site.catch(function () {});
})();
