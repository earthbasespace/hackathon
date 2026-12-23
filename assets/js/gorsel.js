/* Fotoğraf küçültme (profil fotoğrafları ve kurum logosu): en çok 400 px, JPEG ~150 KB; 200 KB üstü reddedilir (kova da reddeder).
   beyaz: saydam logolar için beyaz zemin (JPEG saydamlığı taşımaz). */
window.Gorsel = {
  rastgele: function () {
    var a = new Uint8Array(8); crypto.getRandomValues(a);
    return Array.prototype.map.call(a, function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join('');
  },
  kucult: function (dosya, beyaz) {
    var KENAR = 400;
    return new Promise(function (tamam, hata) {
      if (!/^image\//.test(dosya.type)) { hata(new Error('tur')); return; }
      var img = new Image(), url = URL.createObjectURL(dosya);
      img.onload = function () {
        URL.revokeObjectURL(url);
        var o = Math.min(1, KENAR / Math.max(img.naturalWidth, img.naturalHeight));
        var cv = document.createElement('canvas');
        cv.width = Math.round(img.naturalWidth * o); cv.height = Math.round(img.naturalHeight * o);
        var cx = cv.getContext('2d');
        if (beyaz) { cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); }
        cx.drawImage(img, 0, 0, cv.width, cv.height);
        Gorsel.jpeg(cv).then(tamam, hata);
      };
      img.onerror = function () { URL.revokeObjectURL(url); hata(new Error('tur')); };
      img.src = url;
    });
  },
  jpeg: function (cv) {
    var HEDEF = 150 * 1024, SINIR = 200 * 1024;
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
  /* Kırpma penceresi: sürükleyerek konum, kaydırıcı / tekerlek / iki parmakla boyut. Seçilen kareyi JPEG verir; vazgeçilirse null.
     sigdir (logo): görselin tamamı sığabilir, zemin beyazdır ve görselin dışında kalan boşluk kesilir. */
  kirp: function (dosya, sigdir) {
    var t = window.I18N.t, CIKTI = 400, EN_COK = 6;
    return new Promise(function (tamam, hata) {
      if (!/^image\//.test(dosya.type)) { hata(new Error('tur')); return; }
      var url = URL.createObjectURL(dosya), img = new Image(), sonuc = null, hataSon = null;
      img.alt = ''; img.draggable = false;
      img.onerror = function () { URL.revokeObjectURL(url); hata(new Error('tur')); };
      img.onload = function () {
        var d = document.createElement('dialog');
        d.className = 'modal kirp';
        d.setAttribute('aria-labelledby', 'kirp-b');
        d.innerHTML = '<h2 id="kirp-b"></h2><p class="alan-not" id="kirp-not"></p><div class="kirp-cerceve' + (sigdir ? ' kirp-logo' : '') + '" tabindex="0" role="group" aria-labelledby="kirp-b" aria-describedby="kirp-not"></div>' +
          '<label class="kirp-boyut"><span></span><input type="range" min="0" max="100" value="0"></label>' +
          '<div class="kirp-dugmeler"><button type="button" class="dugme dugme-kucuk" data-vazgec></button><button type="button" class="dugme dugme-ana dugme-kucuk" data-kullan></button></div>';
        d.querySelector('h2').textContent = sigdir ? t('kirp.baslik-logo') : t('kirp.baslik');
        d.querySelector('#kirp-not').textContent = t('kirp.not');
        d.querySelector('.kirp-boyut span').textContent = t('kirp.boyut');
        d.querySelector('[data-vazgec]').textContent = t('kirp.vazgec');
        d.querySelector('[data-kullan]').textContent = t('kirp.kullan');
        document.body.appendChild(d);
        var cer = d.querySelector('.kirp-cerceve'), kay = d.querySelector('input');
        cer.appendChild(img);
        d.showModal();
        var F = cer.clientWidth, W = img.naturalWidth, H = img.naturalHeight;
        var enAz = sigdir ? Math.min(F / W, F / H) : Math.max(F / W, F / H), o = enAz, x = (F - W * o) / 2, y = (F - H * o) / 2, p = {};
        function sinir(v, boy) { return boy <= F ? (F - boy) / 2 : Math.min(0, Math.max(F - boy, v)); }
        function ciz() {
          x = sinir(x, W * o); y = sinir(y, H * o);
          img.style.width = W * o + 'px'; img.style.height = H * o + 'px';
          img.style.transform = 'translate(' + x + 'px,' + y + 'px)';
        }
        function boyut(yeni, mx, my) {
          yeni = Math.min(enAz * EN_COK, Math.max(enAz, yeni));
          x = mx - (mx - x) * yeni / o; y = my - (my - y) * yeni / o; o = yeni;
          kay.value = Math.log(o / enAz) / Math.log(EN_COK) * 100;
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
          else if (e.key === '+' || e.key === '-') { e.preventDefault(); boyut(o * (e.key === '+' ? 1.1 : 1 / 1.1), F / 2, F / 2); }
        });
        kay.addEventListener('input', function () { boyut(enAz * Math.pow(EN_COK, kay.value / 100), F / 2, F / 2); });
        d.querySelector('[data-vazgec]').addEventListener('click', function () { d.close(); });
        d.querySelector('[data-kullan]').addEventListener('click', function () {
          this.disabled = true;
          var sol = Math.max(0, x), ust = Math.max(0, y), en = Math.min(F, x + W * o) - sol, boy = Math.min(F, y + H * o) - ust, k = CIKTI / Math.max(en, boy);
          var cv = document.createElement('canvas'), cx;
          cv.width = Math.max(1, Math.round(en * k)); cv.height = Math.max(1, Math.round(boy * k));
          cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
          cx.imageSmoothingQuality = 'high';
          cx.drawImage(img, (sol - x) / o, (ust - y) / o, en / o, boy / o, 0, 0, cv.width, cv.height);
          Gorsel.jpeg(cv).then(function (b) { sonuc = b; }, function (e) { hataSon = e; }).then(function () { d.close(); });
        });
        d.addEventListener('close', function () { URL.revokeObjectURL(url); d.remove(); if (hataSon) hata(hataSon); else tamam(sonuc); });
        ciz();
        cer.focus();
      };
      img.src = url;
    });
  }
};
