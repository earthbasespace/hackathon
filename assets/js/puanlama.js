/* Puanlama (puanlama.html): sütunlar takımlar, satırlar kriterler (data/kriterler.json). Jüri yalnızca atandığı kategorilere 1–5 puan verir.
   Yetki ve gizlilik veritabanındadır (juri_kriter_puan: herkes yalnızca kendi puanını okur ve yazar). Ortak jüri hesabı puant.html'e gider.
   Hücreye dokununca 1–5 düğmeleri açılır; bilgisayarda sayı yazılıp Enter'a da basılabilir. Kayıt kendiliğindendir; bağlantı koparsa
   puan sırada bekler ve yeniden denenir. F ve G yazılmaz: siralama() verisinden hesaplanır (alan.js). */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, A = window.Auth, S = window.Site, L = window.Alan, esc = S.esc;
  if (!A.oturumVar()) { location.replace('index.html'); return; }
  var TAKIM = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  var c = null, profil = null, tanim = null, puan = {}, bekleyen = {}, gidiyor = false, durum = '', saat = null, deneme = 0, sira = {}, kartlar = {}, secili = null;
  var tablo = document.getElementById('pl-tablo'), gosterge = document.getElementById('pl-durum'), secici = document.getElementById('pl-secici');
  var dokunma = window.matchMedia('(pointer: coarse)');

  function anahtar(n, k, i) { return n + '|' + k + '|' + i; }
  function benim() { return tanim.kategoriler.filter(function (k) { return profil.alanlar.indexOf(k.id) >= 0; }); }
  function hucre(a) { return tablo.querySelector('[data-a="' + a + '"]'); }

  function hucreHtml(n, k, x, i) {
    var a = anahtar(n, k.id, i + 1), v = puan[a] || '';
    return '<td><input type="text" class="pl-hucre' + (v ? ' dolu' : '') + '" data-a="' + a + '" value="' + v + '" inputmode="numeric" maxlength="1" autocomplete="off" tabindex="' + (a === secili ? 0 : -1) + '"' +
      (dokunma.matches ? ' readonly' : '') + ' aria-label="' + esc(t('takim.ad') + ' ' + n + ', ' + k.id + (i + 1) + ' ' + I.sec(x.ad)) + '"></td>';
  }
  function hesapSatir(h) {   // F, G: salt okunur
    return '<tr class="pl-grup pl-hesap kat-' + h + '"><th scope="row"><span class="pl-ad">' + L.cip(h) + '<span>' + esc(L.ad(h)) + '</span></span></th>' + TAKIM.map(function (n) {
      var r = sira[n];
      return '<td>' + (r ? '<b>' + L.sayi(L.fg(r)[h.toLowerCase()]) + '</b>' : '–') + '</td>';
    }).join('') + '</tr>';
  }
  function takimBas(n) {   // logo (yoksa takım fotoğrafı), numara, takım adı; takımın profilini yeni sekmede açar
    var k = kartlar[n] || {}, g = k.logo || k.foto;
    return '<a class="pl-takim" href="ic-takimlar.html#takim-' + n + '" target="_blank" rel="noopener"' + (k.ad ? ' title="' + esc(k.ad) + '"' : '') + '><span class="pl-logo">' + (g ? '<img src="' + esc(g) + '" alt="">' : '') + '</span>' +
      '<small>' + esc(t('takim.ad')) + '</small><b>' + n + '</b><span class="pl-takim-ad">' + esc(k.ad || '') + '</span><span class="gizli"> ' + esc(t('genel.yeni-sekme')) + '</span></a>';
  }
  function tabloCiz() {
    tablo.innerHTML = '<thead><tr><th scope="col">' + esc(t('puanlama.kriter')) + '</th>' + TAKIM.map(function (n) {
      return '<th scope="col" data-takim-bas="' + n + '">' + takimBas(n) + '</th>';
    }).join('') + '</tr></thead>' + benim().map(function (k) {
      return '<tbody class="kat-' + k.id + '"><tr class="pl-grup"><th scope="rowgroup"><span class="pl-ad">' + L.cip(k.id) + '<span>' + esc(L.ad(k.id)) +
        (profil.aiAdina.indexOf(k.id) >= 0 ? '<small>' + esc(t('puanlama.ai-adina')) + '</small>' : '') + '</span></span></th>' + TAKIM.map(function (n) { return '<td data-toplam="' + n + '|' + k.id + '"></td>'; }).join('') + '</tr>' +
        k.kriterler.map(function (x, i) {
          return '<tr><th scope="row"><span class="pl-ad"><b>' + k.id + (i + 1) + '</b><span>' + esc(I.sec(x.ad)) + '</span>' + S.bilgi([I.sec(x.soru)].concat(I.sec(x.husus)).join('|'), I.sec(x.ad)) + '</span></th>' +
            TAKIM.map(function (n) { return hucreHtml(n, k, x, i); }).join('') + '</tr>';
        }).join('') + '</tbody>';
    }).join('') + '<tbody>' + hesapSatir('F') + hesapSatir('G') + '</tbody>';
  }
  function toplamCiz() {
    var hepsi = 0, var_ = 0;
    benim().forEach(function (k) {
      TAKIM.forEach(function (n) {
        var top = 0;
        k.kriterler.forEach(function (_, i) { var v = puan[anahtar(n, k.id, i + 1)]; hepsi++; if (v) { var_++; top += v; } });
        tablo.querySelector('[data-toplam="' + n + '|' + k.id + '"]').innerHTML = '<b>' + (top || '–') + '</b><small>/' + k.kriterler.length * 5 + '</small>';
      });
    });
    document.getElementById('pl-toplam').innerHTML = '<b>' + var_ + '</b> / ' + hepsi;
    document.getElementById('pl-cubuk').style.width = var_ / hepsi * 100 + '%';
  }
  function durumCiz() {
    gosterge.className = 'pl-durum pl-durum--' + (durum || 'hazir');
    gosterge.textContent = durum === 'gidiyor' ? t('puanlama.kaydediliyor') : durum === 'hata' ? t('puanlama.bekliyor')
      : durum === 'tamam' ? t('puanlama.kaydedildi') + ' ' + saat.toLocaleTimeString(I.dil === 'en' ? 'en-GB' : 'tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Europe/Istanbul' })
      : t('puanlama.otomatik');
  }
  function ciz() { if (!tanim || !profil) return; kapat(); tabloCiz(); toplamCiz(); durumCiz(); }

  /* ---------- Kayıt ---------- */
  function gonder() {
    var k = Object.keys(bekleyen);
    if (gidiyor || !k.length) return;
    var paket = bekleyen;
    bekleyen = {}; gidiyor = true; durum = 'gidiyor'; durumCiz();
    c.from('juri_kriter_puan').upsert(k.map(function (a) { return paket[a]; }), { onConflict: 'juri_id,takim_no,kategori,kriter' })
      .then(function (r) { if (r.error) throw new Error(r.error.message); }).then(function () {
        gidiyor = false; deneme = 0; saat = new Date(); durum = 'tamam'; durumCiz();
        k.forEach(function (a) { var h = hucre(a); if (h && !bekleyen[a]) { h.classList.remove('bekler'); h.classList.add('yazildi'); setTimeout(function () { h.classList.remove('yazildi'); }, 900); } });
        gonder();
      }).catch(function (e) {
        console.warn('[puanlama] ' + e.message);
        gidiyor = false; durum = 'hata'; durumCiz();
        k.forEach(function (a) { if (!bekleyen[a]) bekleyen[a] = paket[a]; });   // arada değişen puan ezilmez
        setTimeout(gonder, Math.min(30000, 2000 * Math.pow(2, deneme++)));
      });
  }
  window.addEventListener('online', gonder);
  window.addEventListener('beforeunload', function (e) { if (gidiyor || Object.keys(bekleyen).length) { e.preventDefault(); e.returnValue = ''; } });

  function ver(a, v) {   // v: 1–5 ya da null (puan geri alınır, satır silinmez)
    var h = hucre(a), p = a.split('|');
    h.value = v || ''; h.removeAttribute('aria-invalid');
    if ((puan[a] || null) === v) return;
    puan[a] = v;
    h.classList.toggle('dolu', !!v); h.classList.add('bekler');
    bekleyen[a] = { takim_no: Number(p[0]), kategori: p[1], kriter: Number(p[2]), puan: v };
    toplamCiz(); gonder();
  }

  /* ---------- 1–5 düğmeleri ---------- */
  function ac(h) {
    var a = h.getAttribute('data-a'), v = puan[a] || 0, p = a.split('|');
    secici.setAttribute('data-a', a);
    secici.className = 'pl-secici kat-' + p[1];
    secici.innerHTML = '<p>' + esc(h.getAttribute('aria-label')) + '</p><div class="pl-secenek">' + tanim.olcek.map(function (o) {
      return '<button type="button" data-puan="' + o.puan + '" aria-pressed="' + (o.puan === v) + '"><b>' + o.puan + '</b><span>' + esc(I.sec(o.ad)) + '</span></button>';
    }).join('') + '</div>' + (v ? '<button type="button" class="pl-geri" data-puan="0">' + esc(t('puanlama.geri-al')) + '</button>' : '');
    secici.hidden = false;
    yerles(h);
  }
  function yerles(h) {   // telefonda ekranın altında (CSS), bilgisayarda hücrenin altında
    if (window.innerWidth < 700) { secici.style.left = secici.style.top = ''; return; }
    var r = h.getBoundingClientRect(), b = secici.getBoundingClientRect();
    secici.style.left = Math.max(8, Math.min(document.documentElement.clientWidth - b.width - 8, r.left + r.width / 2 - b.width / 2)) + 'px';
    secici.style.top = (r.bottom + 6 + b.height > window.innerHeight ? Math.max(8, r.top - 6 - b.height) : r.bottom + 6) + 'px';
  }
  function kapat() { secici.hidden = true; secici.removeAttribute('data-a'); }

  function odakla(h) {
    if (!h) return;
    var o = secili && hucre(secili);
    if (o) o.tabIndex = -1;
    secili = h.getAttribute('data-a'); h.tabIndex = 0; h.focus();
  }
  function komsu(h, dx, dy) {
    var td = h.closest('td'), tr = td.parentNode, i = Array.prototype.indexOf.call(tr.children, td) + dx;
    if (dy) { var l = Array.prototype.filter.call(tablo.querySelectorAll('tr'), function (x) { return x.querySelector('.pl-hucre'); }); tr = l[l.indexOf(tr) + dy]; }
    return tr && tr.children[i] && tr.children[i].querySelector('.pl-hucre');
  }
  tablo.addEventListener('focusin', function (e) {
    if (!e.target.matches('.pl-hucre')) return;
    if (secili !== e.target.getAttribute('data-a')) odakla(e.target);
    if (!dokunma.matches) e.target.select();
    if (secici.getAttribute('data-a') !== secili) kapat();
  });
  tablo.addEventListener('click', function (e) { if (e.target.matches('.pl-hucre')) ac(e.target); });
  tablo.addEventListener('input', function (e) {
    var h = e.target, v = h.value.trim();
    if (!h.matches('.pl-hucre')) return;
    if (v === '' || /^[1-5]$/.test(v)) { ver(h.getAttribute('data-a'), v ? Number(v) : null); kapat(); h.select(); }
    else { h.setAttribute('aria-invalid', 'true'); h.select(); }
  });
  tablo.addEventListener('focusout', function (e) { if (e.target.matches('.pl-hucre[aria-invalid]')) { e.target.value = puan[e.target.getAttribute('data-a')] || ''; e.target.removeAttribute('aria-invalid'); } });
  tablo.addEventListener('keydown', function (e) {
    var h = e.target, yon = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], Enter: [0, 1] }[e.key];
    if (!h.matches('.pl-hucre')) return;
    if (e.key === ' ') { e.preventDefault(); ac(h); return; }
    if (!yon || h.hasAttribute('aria-invalid')) return;
    e.preventDefault(); kapat(); odakla(komsu(h, yon[0], yon[1]));   // Enter: puan zaten kayıtta, alttaki kritere geçer
  });
  secici.addEventListener('click', function (e) {
    var b = e.target.closest('[data-puan]'), a = secici.getAttribute('data-a');
    if (!b || !a) return;
    ver(a, Number(b.getAttribute('data-puan')) || null);
    kapat(); odakla(hucre(a));
  });
  document.addEventListener('click', function (e) { if (!secici.hidden && !secici.contains(e.target) && !(e.target.matches && e.target.matches('.pl-hucre'))) kapat(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !secici.hidden) { var a = secici.getAttribute('data-a'); kapat(); odakla(hucre(a)); } });
  function izle() { var h = !secici.hidden && hucre(secici.getAttribute('data-a')); if (h) yerles(h); }   // kayınca kutu hücreyi izler
  document.querySelector('.pl-kap').addEventListener('scroll', izle, { passive: true });
  window.addEventListener('scroll', izle, { passive: true });
  window.addEventListener('resize', izle);

  Promise.all([A.profil(), I.hazir]).then(function (r) {
    profil = r[0];
    if (!profil || profil.rol !== 'juri' || profil.misafir) { location.replace(profil ? 'panel.html' : 'index.html'); return null; }
    if (!profil.juriNo) { location.replace('puant.html'); return null; }
    return Promise.all([A.istemci(), S.veri('data/kriterler.json')]).then(function (x) {
      c = x[0]; tanim = x[1];
      return Promise.all([c.from('juri_kriter_puan').select('takim_no,kategori,kriter,puan'), c.rpc('siralama')]);
    }).then(function (y) {
      if (y[0].error) throw new Error(y[0].error.message);
      y[0].data.forEach(function (p) { puan[anahtar(p.takim_no, p.kategori, p.kriter)] = p.puan; });
      if (y[1].error) console.warn('[puanlama] ' + y[1].error.message); else y[1].data.forEach(function (s) { sira[s.takim_no] = s; });
      secili = anahtar(1, benim()[0].id, 1);
      ciz();
      document.body.classList.add('puant-tamam');
      S.takimKart().then(function (m) {
        kartlar = m;
        tablo.querySelectorAll('[data-takim-bas]').forEach(function (h) { h.innerHTML = takimBas(Number(h.getAttribute('data-takim-bas'))); });
      });
    });
  }).catch(function (e) {
    console.warn('[puanlama] ' + e.message);
    I.hazir.then(function () { document.querySelector('.pl-kap').innerHTML = '<p class="not-kutu" role="alert">' + esc(t('giris.hata-ag')) + '</p>'; document.body.classList.add('puant-tamam'); });
  });
  document.addEventListener('dil-degisti', ciz);
})();
