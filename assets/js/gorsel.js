/* Fotoğraf küçültme (profil fotoğrafları ve kurum logosu): en çok 400 px, JPEG ~150 KB; 200 KB üstü reddedilir (kova da reddeder).
   beyaz: saydam logolar için beyaz zemin (JPEG saydamlığı taşımaz). */
window.Gorsel = {
  rastgele: function () {
    var a = new Uint8Array(8); crypto.getRandomValues(a);
    return Array.prototype.map.call(a, function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join('');
  },
  kucult: function (dosya, beyaz) {
    var KENAR = 400, HEDEF = 150 * 1024, SINIR = 200 * 1024;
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
        (function dene(q) {
          cv.toBlob(function (b) {
            if (!b) { hata(new Error('tur')); return; }
            if (b.size > HEDEF && q > .45) dene(q - .1);
            else if (b.size > SINIR) hata(new Error('buyuk'));
            else tamam(b);
          }, 'image/jpeg', q);
        })(.85);
      };
      img.onerror = function () { URL.revokeObjectURL(url); hata(new Error('tur')); };
      img.src = url;
    });
  }
};
