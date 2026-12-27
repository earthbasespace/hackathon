/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Görseller (profil fotoğrafları, takım fotoğrafı, logolar): kırpma penceresi; çıktı en çok 400 px, JPEG ~150 KB, 200 KB üstü reddedilir (kova da reddeder). */
window.Gorsel = {
  rastgele: function () {
    var a = new Uint8Array(8); crypto.getRandomValues(a);
    return Array.prototype.map.call(a, function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join('');
  },
  jpeg: function (cv, hedefKb, sinirKb) {
    var HEDEF = (hedefKb || 150) * 1024, SINIR = (sinirKb || 200) * 1024;
    return new Promise(function (tamam, hata) {
      (function dene(q) {
        cv.toBlob(function (b) {
          if (!b) { hata(new Error('tur')); return; }
          if (b.size > HEDEF && q > .45) dene(q - .1);
          else if (b.size > SINIR) hata(new Error('buyuk'));
          else tamam(b);
        }, 'image/jpeg', q);
      })(.85);
    });
  },
  /* Ekran görüntüsü: kırpılmaz; uzun kenar en çok 1600 px, hedef 300 KB (kova sınırı 400 KB). Sığmazsa kenar küçültülür. */
  kucult: function (dosya) {
    return new Promise(function (tamam, hata) {
      if (!/^image\//.test(dosya.type)) { hata(new Error('tur')); return; }
      var url = URL.createObjectURL(dosya), img = new Image();
      img.onerror = function () { URL.revokeObjectURL(url); hata(new Error('tur')); };
      img.onload = function () {
        (function dene(kenar) {
          var k = Math.min(1, kenar / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement('canvas'), cx;
          cv.width = Math.max(1, Math.round(img.naturalWidth * k)); cv.height = Math.max(1, Math.round(img.naturalHeight * k));
          cx = cv.getContext('2d'); cx.fillStyle = '#03060a'; cx.fillRect(0, 0, cv.width, cv.height);
          cx.imageSmoothingQuality = 'high'; cx.drawImage(img, 0, 0, cv.width, cv.height);
          Gorsel.jpeg(cv, 290, 300).then(function (b) { URL.revokeObjectURL(url); tamam(b); }, function (e) {
            if (e.message === 'buyuk' && kenar > 700) dene(kenar - 300); else { URL.revokeObjectURL(url); hata(e); }
          });
        })(1600);
      };
      img.src = url;
    });
  },
  /* Kırpma penceresi: sürükleyerek konum, kaydırıcı / - ve + / tekerlek / iki parmakla boyut. Çerçeveyi JPEG verir; vazgeçilirse null.
     tur: 'foto' (daire), 'takim' (4:3), 'logo'. Fotoğraf çerçeveden küçük olabilir, kalan boşluk koyu zeminle dolar.
     Logoda tamamı görünür, zemin beyazdır ve logonun dışında kalan boşluk kesilir. */
  kirp: function (dosya, tur) {
    var t = window.I18N.t, CIKTI = 400, EN_COK = 6, sigdir = tur === 'logo', ZEMIN = sigdir ? '#fff' : '#03060a';
    return new Promise(function (tamam, hata) {
      if (!/^image\//.test(dosya.type)) { hata(new Error('tur')); return; }
      var url = URL.createObjectURL(dosya), img = new Image(), sonuc = null, hataSon = null;
      img.alt = ''; img.draggable = false;
      img.onerror = function () { URL.revokeObjectURL(url); hata(new Error('tur')); };
      img.onload = function () {
        var d = document.createElement('dialog');
        d.className = 'modal kirp';
        d.setAttribute('aria-labelledby', 'kirp-b');
        d.innerHTML = '<h2 id="kirp-b"></h2><p class="alan-not" id="kirp-not"></p><div class="kirp-cerceve' + (tur === 'foto' ? '' : ' kirp-' + tur) + '" tabindex="0" role="group" aria-labelledby="kirp-b" aria-describedby="kirp-not"></div>' +
          '<div class="kirp-boyut"><button type="button" class="dugme dugme-kucuk" data-adim="-1">\u2212</button><input type="range" min="0" max="100" value="0" step="any"><button type="button" class="dugme dugme-kucuk" data-adim="1">+</button></div>' +
          '<div class="kirp-dugmeler"><button type="button" class="dugme dugme-kucuk" data-vazgec></button><button type="button" class="dugme dugme-ana dugme-kucuk" data-kullan></button></div>';
        d.querySelector('h2').textContent = sigdir ? t('kirp.baslik-logo') : t('kirp.baslik');
        d.querySelector('#kirp-not').textContent = t('kirp.not');
        d.querySelector('.kirp-boyut input').setAttribute('aria-label', t('kirp.boyut'));
        d.querySelector('[data-adim="-1"]').setAttribute('aria-label', t('kirp.kucult'));
        d.querySelector('[data-adim="1"]').setAttribute('aria-label', t('kirp.buyut'));
        d.querySelector('[data-vazgec]').textContent = t('kirp.vazgec');
        d.querySelector('[data-kullan]').textContent = t('kirp.kullan');
        document.body.appendChild(d);
        var cer = d.querySelector('.kirp-cerceve'), kay = d.querySelector('input');
        cer.appendChild(img);
        d.showModal();
        var F = cer.clientWidth, G = cer.clientHeight, W = img.naturalWidth, H = img.naturalHeight;
        var sigan = Math.min(F / W, G / H), o = sigdir ? sigan : Math.max(F / W, G / H), enAz = sigdir ? sigan : sigan / 2, enCok = o * EN_COK, x = (F - W * o) / 2, y = (G - H * o) / 2, p = {};
        // Çerçeveden büyükken boşluk bırakmaz, küçükken çerçevenin içinde kalır.
        function sinir(v, boy, cb) { return sigdir && boy <= cb ? (cb - boy) / 2 : Math.min(Math.max(0, cb - boy), Math.max(Math.min(0, cb - boy), v)); }
        function kayYaz() { kay.value = Math.log(o / enAz) / Math.log(enCok / enAz) * 100; }
        function ciz() {
          x = sinir(x, W * o, F); y = sinir(y, H * o, G);
          img.style.width = W * o + 'px'; img.style.height = H * o + 'px';
          img.style.transform = 'translate(' + x + 'px,' + y + 'px)';
        }
        function boyut(yeni, mx, my) {
          yeni = Math.min(enCok, Math.max(enAz, yeni));
          x = mx - (mx - x) * yeni / o; y = my - (my - y) * yeni / o; o = yeni;
          kayYaz();
          ciz();
        }
        function yer(e) { var r = cer.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
        function durum() { var k = Object.keys(p), a = p[k[0]], b = p[k[1]] || a; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, u: Math.hypot(a.x - b.x, a.y - b.y) }; }
        cer.addEventListener('pointerdown', function (e) { if (Object.keys(p).length > 1) return; e.preventDefault(); cer.focus(); cer.setPointerCapture(e.pointerId); p[e.pointerId] = yer(e); });
        cer.addEventListener('pointermove', function (e) {
          if (!p[e.pointerId]) return;
          var once = durum(); p[e.pointerId] = yer(e); var s = durum();
          x += s.x - once.x; y += s.y - once.y;
          if (once.u > 10 && s.u > 10) boyut(o * s.u / once.u, s.x, s.y); else ciz();
        });
        ['pointerup', 'pointercancel'].forEach(function (n) { cer.addEventListener(n, function (e) { delete p[e.pointerId]; }); });
        cer.addEventListener('wheel', function (e) { e.preventDefault(); var m = yer(e); boyut(o * Math.exp(-e.deltaY * .002), m.x, m.y); }, { passive: false });
        cer.addEventListener('keydown', function (e) {
          var k = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key];
          if (k) { e.preventDefault(); x += k[0]; y += k[1]; ciz(); }
          else if (e.key === '+' || e.key === '-') { e.preventDefault(); adim(e.key === '+' ? 1 : -1); }
        });
        function adim(yon) { boyut(o * Math.pow(1.1, yon), F / 2, G / 2); }
        kay.addEventListener('input', function () { boyut(enAz * Math.pow(enCok / enAz, kay.value / 100), F / 2, G / 2); });
        Array.prototype.forEach.call(d.querySelectorAll('[data-adim]'), function (b) { b.addEventListener('click', function () { adim(+b.getAttribute('data-adim')); }); });
        d.querySelector('[data-vazgec]').addEventListener('click', function () { d.close(); });
        d.querySelector('[data-kullan]').addEventListener('click', function () {
          this.disabled = true;
          var sol = sigdir ? Math.max(0, x) : 0, ust = sigdir ? Math.max(0, y) : 0, en = sigdir ? Math.min(F, x + W * o) - sol : F, boy = sigdir ? Math.min(G, y + H * o) - ust : G, k = CIKTI / Math.max(en, boy);
          var cv = document.createElement('canvas'), cx;
          cv.width = Math.max(1, Math.round(en * k)); cv.height = Math.max(1, Math.round(boy * k));
          cx = cv.getContext('2d'); cx.fillStyle = ZEMIN; cx.fillRect(0, 0, cv.width, cv.height);
          cx.imageSmoothingQuality = 'high';
          cx.drawImage(img, (x - sol) * k, (y - ust) * k, W * o * k, H * o * k);
          Gorsel.jpeg(cv).then(function (b) { sonuc = b; }, function (e) { hataSon = e; }).then(function () { d.close(); });
        });
        d.addEventListener('close', function () { URL.revokeObjectURL(url); d.remove(); if (hataSon) hata(hataSon); else tamam(sonuc); });
        ciz(); kayYaz();
        cer.focus();
      };
      img.src = url;
    });
  }
};
