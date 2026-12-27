/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* AI değerlendirme (ai-degerlendirme.html): yalnızca juri_yetki.ai_degerlendirici hesabı açar. Takım seçilir; dosyaları, takımın genel yorumu ve
   A–F kriterleri (1–5 puan, yorum, artılar, eksiler) aynı ekrandadır. Kayıt juri_ai_oneri tablosunadır: öteki jüriler Puanlama'da okur, takımlar görmez,
   hiçbir toplama girmez. Yazma yetkisi veritabanındadır. Artılar ve eksiler satır satır yazılır, tabloda "|" ile ayrılır.
   Kayıt kendiliğindendir; bağlantı koparsa sırada bekler ve yeniden denenir. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, A = window.Auth, S = window.Site, L = window.Alan, esc = S.esc;
  if (!A.oturumVar()) { location.replace('index.html'); return; }
  var TAKIM = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  var ALANLAR = ['sunum', 'showreel', 'proje', 'dr', 'yl', 'fazsunum', 'veri', 'kurallar', 'konsept', 'pitch', 'yedek', 'kazanim', 'katki', 'simulasyon', 'rapor', 'gunluk', 'diger1', 'diger2'];
  var EK = ['gunluk', 'diger1', 'diger2'];   // artık istenmeyen alanlar: yalnızca doluysa görünür
  var c = null, tanim = null, kayit = {}, dosya = [], dosyaSaat = 0, kartlar = {}, no = 1, kat = 'A', bek = {}, gidiyor = false, durum = '', saat = null, zamanla = 0, deneme = 0;
  var secim = document.getElementById('ai-takimlar'), panel = document.getElementById('ai-panel'), gosterge = document.getElementById('pl-durum');

  function anahtar(n, k, i) { return n + '|' + k + '|' + i; }
  function al(a) { return kayit[a] || (kayit[a] = { puan: null, gerekce: '', arti: '', eksi: '' }); }
  function alanAd(a) {
    return { simulasyon: t('teslim.simulasyon'), rapor: t('teslim.rapor'), sunum: t('sunum.baslik'), showreel: t('sunum.showreel'), proje: t('sunum.proje'), dr: t('sunum.dr'), yl: t('sunum.yl'), fazsunum: t('sunum.faz'),
      veri: t('sunum.veri'), kurallar: t('sunum.kaynak'), konsept: t('sunum.konsept'), pitch: t('sunum.pitch'), yedek: t('sunum.gameplay'), kazanim: t('sunum.kazanim'), katki: t('sunum.katki'),
      gunluk: t('teslim.eski-gunluk'), diger1: t('teslim.ek-dosya'), diger2: t('teslim.ek-dosya') + ' 2' }[a];
  }
  function satirlar(m) { return (m || '').split('|').map(function (x) { return x.trim(); }).filter(Boolean).join('\n'); }
  function boruyla(m) { return m.split('\n').map(function (x) { return x.replace(/\|/g, '/').trim(); }).filter(Boolean).join('|'); }
  function say(n, k) {   // puanlanan kriter sayısı
    return tanim.kategoriler.reduce(function (s, x) { return s + (k && x.id !== k ? 0 : x.kriterler.filter(function (_, i) { var v = kayit[anahtar(n, x.id, i + 1)]; return v && v.puan; }).length); }, 0);
  }
  function hepsi() { return tanim.kategoriler.reduce(function (s, x) { return s + x.kriterler.length; }, 0); }

  /* ---------- Çizim ---------- */
  function secimCiz() {
    secim.innerHTML = TAKIM.map(function (n) {
      var k = kartlar[n] || {}, g = k.logo || k.foto, s = say(n);
      return '<button type="button" data-takim="' + n + '" aria-pressed="' + (n === no) + '"' + (s === hepsi() ? ' class="tamam"' : '') + (k.ad ? ' title="' + esc(k.ad) + '"' : '') + '><span class="pl-logo">' + (g ? '<img src="' + esc(g) + '" alt="">' : '') + '</span><span><b>' + esc(t('takim.ad')) + ' ' + n + '</b><small>' + s + ' / ' + hepsi() + '</small></span></button>';
    }).join('');
  }
  function sayilarCiz() {
    var v = TAKIM.reduce(function (s, n) { return s + say(n); }, 0), top = hepsi() * TAKIM.length;
    document.getElementById('pl-toplam').innerHTML = '<b>' + v + '</b> / ' + top;
    document.getElementById('pl-cubuk').style.width = v / top * 100 + '%';
    secim.querySelectorAll('[data-takim]').forEach(function (b) { var s = say(Number(b.getAttribute('data-takim'))); b.querySelector('small').textContent = s + ' / ' + hepsi(); b.classList.toggle('tamam', s === hepsi()); });
    panel.querySelectorAll('[data-kat]').forEach(function (b) { b.querySelector('small').textContent = say(no, b.getAttribute('data-kat')) + ' / ' + kategori(b.getAttribute('data-kat')).kriterler.length; });
  }
  function kategori(k) { return tanim.kategoriler.filter(function (x) { return x.id === k; })[0]; }
  function durumCiz() {
    gosterge.className = 'pl-durum pl-durum--' + (durum === 'yetki' ? 'hata' : durum || 'hazir');
    gosterge.textContent = durum === 'gidiyor' ? t('puanlama.kaydediliyor') : durum === 'hata' ? t('puanlama.bekliyor') : durum === 'yetki' ? t('ai.yetki-yok')
      : durum === 'tamam' ? t('puanlama.kaydedildi') + ' ' + saat.toLocaleTimeString(I.yerel(), { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Europe/Istanbul' }) : t('puanlama.otomatik');
  }
  function dosyaHtml() {
    return '<ul class="ai-dosyalar">' + ALANLAR.map(function (a) {
      var s = dosya.filter(function (x) { return x.takim_no === no && x.alan === a; })[0], u = s && s.url ? S.guvenliUrl(s.url) : '';
      if (!u && EK.indexOf(a) >= 0) return '';
      var ad = '<b>' + esc(alanAd(a)) + '</b>';
      return u ? '<li><a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + ad + '<small>' + esc(new Date(s.guncelleme).toLocaleString(I.yerel(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' })) + '</small><span class="gizli"> ' + esc(t('genel.yeni-sekme')) + '</span></a></li>'
        : '<li class="yok">' + ad + '<small>' + esc(t('teslim.yok')) + '</small></li>';
    }).join('') + '</ul>';
  }
  function metinHtml(a, ad) {   // yorum, artılar, eksiler
    var v = kayit[a] || {};
    return '<div class="ai-metin" data-a="' + a + '">' + [['gerekce', t('ai.yorum'), v.gerekce || '', t('ai.yorum-yaz'), 4000], ['arti', t('ai.artilar'), satirlar(v.arti), t('ai.satir'), 2000], ['eksi', t('ai.eksiler'), satirlar(v.eksi), t('ai.satir'), 2000]].map(function (x) {
      return '<label class="ai-' + x[0] + '"><span>' + esc(x[1]) + '<span class="gizli">: ' + esc(ad) + '</span></span><textarea data-m="' + x[0] + '" rows="3" maxlength="' + x[4] + '" placeholder="' + esc(x[3]) + '">' + esc(x[2]) + '</textarea></label>';
    }).join('') + '</div>';
  }
  function kriterHtml(k, x, i) {
    var a = anahtar(no, k.id, i + 1), p = (kayit[a] || {}).puan, ad = k.id + (i + 1) + ' ' + I.sec(x.ad);
    return '<li class="ai-kriter"><div class="ai-kriter-ust"><h4><b>' + k.id + (i + 1) + '</b> ' + esc(I.sec(x.ad)) + ' ' + L.kriterBilgi(x) + '</h4><div class="ai-puan" role="group" aria-label="' + esc(ad) + '" data-a="' + a + '">' + tanim.olcek.map(function (o) {
      return '<button type="button" data-puan="' + o.puan + '" aria-pressed="' + (o.puan === p) + '" title="' + esc(I.sec(o.ad)) + '" aria-label="' + o.puan + ', ' + esc(I.sec(o.ad)) + '">' + o.puan + '</button>';
    }).join('') + '</div></div>' + metinHtml(a, ad) + '</li>';
  }
  function kriterlerCiz() {
    var k = kategori(kat);
    document.getElementById('ai-kriterler').className = 'ai-kriterler kat-' + kat;
    document.getElementById('ai-kriterler').innerHTML = k.kriterler.map(function (x, i) { return kriterHtml(k, x, i); }).join('');
    panel.querySelectorAll('[data-kat]').forEach(function (b) { var s = b.getAttribute('data-kat') === kat; b.setAttribute('aria-selected', String(s)); b.tabIndex = s ? 0 : -1; });
  }
  function panelCiz() {
    var k = kartlar[no] || {}, ad = t('takim.ad') + ' ' + no;
    panel.innerHTML = '<div class="ai-bas"><h2>' + esc(ad) + (k.ad ? ' <small>' + esc(k.ad) + '</small>' : '') + '</h2><a href="ic-takimlar.html#takim-' + no + '" target="_blank" rel="noopener">' + esc(t('ai.profil')) + '<span class="gizli"> ' + esc(t('genel.yeni-sekme')) + '</span></a></div>' +
      '<h3>' + S.ikon('teslim') + ' ' + esc(t('ai.dosyalar')) + '</h3><div id="ai-dosya">' + dosyaHtml() + '</div>' +
      '<h3>' + S.ikon('kalem') + ' ' + esc(t('ai.takim-yorum')) + '</h3>' + metinHtml(anahtar(no, 'genel', 0), ad) +
      '<h3>' + S.ikon('kivilcim') + ' ' + esc(t('ai.kriterler')) + '</h3><div class="ai-katlar" role="tablist" aria-label="' + esc(t('ai.kriterler')) + '">' + tanim.kategoriler.map(function (x) {
        return '<button type="button" role="tab" id="ai-kat-' + x.id + '" aria-controls="ai-kriterler" class="kat-' + x.id + '" data-kat="' + x.id + '">' + L.rozet(x.id) + '<span>' + esc(L.ad(x.id)) + '</span><small></small></button>';
      }).join('') + '</div><ul class="ai-kriterler" id="ai-kriterler" role="tabpanel"></ul>';
    kriterlerCiz();
  }
  function ciz() { if (!tanim || !c) return; secimCiz(); panelCiz(); sayilarCiz(); durumCiz(); }

  /* ---------- Kayıt ---------- */
  function isaretle(a, bekle) { bek[a] = true; clearTimeout(zamanla); zamanla = setTimeout(gonder, bekle); }
  function gonder() {
    var k = Object.keys(bek);
    clearTimeout(zamanla);
    if (gidiyor || !k.length) return;
    bek = {}; gidiyor = true; durum = 'gidiyor'; durumCiz();
    c.from('juri_ai_oneri').upsert(k.map(function (a) { var p = a.split('|'), v = al(a); return { takim_no: Number(p[0]), kategori: p[1], kriter: Number(p[2]), puan: v.puan, gerekce: v.gerekce.trim(), arti: v.arti, eksi: v.eksi }; }), { onConflict: 'takim_no,kategori,kriter' }).then(function (r) {
      if (r.error) { var e = new Error(r.error.message); e.kod = r.error.code; throw e; }
      gidiyor = false; deneme = 0; saat = new Date(); durum = 'tamam'; durumCiz();
      if (Object.keys(bek).length) gonder();
    }).catch(function (e) {
      console.warn('[ai] ' + e.message);
      gidiyor = false; k.forEach(function (a) { bek[a] = true; });   // metinler kayit[] içinde, en son hâli gider
      durum = e.kod === '42501' ? 'yetki' : 'hata'; durumCiz();
      zamanla = setTimeout(gonder, Math.min(30000, 2000 * Math.pow(2, deneme++)));
    });
  }
  window.addEventListener('online', gonder);
  window.addEventListener('beforeunload', function (e) { if (gidiyor || Object.keys(bek).length) { gonder(); e.preventDefault(); e.returnValue = ''; } });

  /* ---------- Olaylar ---------- */
  function dosyaOku() {
    dosyaSaat = Date.now();
    return Promise.all(['teslim_baglanti', 'teslim_ek'].map(function (x) { return c.from(x).select('takim_no,alan,url,guncelleme').then(function (r) { if (r.error) throw new Error(r.error.message); return r.data; }); })).then(function (r) { dosya = r[0].concat(r[1]); });
  }
  secim.addEventListener('click', function (e) {
    var b = e.target.closest('[data-takim]');
    if (!b) return;
    gonder(); no = Number(b.getAttribute('data-takim'));
    secim.querySelectorAll('[data-takim]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    panelCiz(); sayilarCiz();
    if (Date.now() - dosyaSaat > 20000) dosyaOku().then(function () { document.getElementById('ai-dosya').innerHTML = dosyaHtml(); }).catch(function (x) { console.warn('[ai] ' + x.message); });
  });
  function katSec(k, odak) { kat = k; kriterlerCiz(); if (odak) document.getElementById('ai-kat-' + k).focus(); }
  panel.addEventListener('click', function (e) {
    var b = e.target.closest('[data-kat]'), p = e.target.closest('[data-puan]');
    if (b) katSec(b.getAttribute('data-kat'));
    if (!p) return;
    var g = p.closest('[data-a]'), a = g.getAttribute('data-a'), v = Number(p.getAttribute('data-puan')), y = al(a);
    y.puan = y.puan === v ? null : v;   // aynı puana yeniden basınca geri alınır
    g.querySelectorAll('[data-puan]').forEach(function (x) { x.setAttribute('aria-pressed', String(Number(x.getAttribute('data-puan')) === y.puan)); });
    sayilarCiz(); isaretle(a, 0);
  });
  panel.addEventListener('keydown', function (e) {
    if (!e.target.closest('[data-kat]') || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    var l = tanim.kategoriler.map(function (x) { return x.id; });
    e.preventDefault(); katSec(l[(l.indexOf(kat) + (e.key === 'ArrowRight' ? 1 : l.length - 1)) % l.length], true);
  });
  panel.addEventListener('input', function (e) {
    if (!e.target.matches('[data-m]')) return;
    var a = e.target.closest('[data-a]').getAttribute('data-a'), m = e.target.getAttribute('data-m');
    al(a)[m] = m === 'gerekce' ? e.target.value : boruyla(e.target.value);
    isaretle(a, 700);
  });
  panel.addEventListener('focusout', function (e) { if (e.target.matches('[data-m]')) gonder(); });

  Promise.all([A.profil(), I.hazir]).then(function (r) {
    var p = r[0];
    if (!p || p.rol !== 'juri' || p.misafir || !p.aiDegerlendirici) { location.replace(p ? 'panel.html' : 'index.html'); return null; }
    return Promise.all([A.istemci(), S.veri('data/kriterler.json')]).then(function (x) {
      c = x[0];
      return Promise.all([c.from('juri_ai_oneri').select('takim_no,kategori,kriter,puan,gerekce,arti,eksi'), dosyaOku()]).then(function (y) {
        if (y[0].error) throw new Error(y[0].error.message);   // okunamayan kaydın üstüne yazılmasın
        y[0].data.forEach(function (o) { kayit[anahtar(o.takim_no, o.kategori, o.kriter)] = { puan: o.puan, gerekce: o.gerekce || '', arti: o.arti || '', eksi: o.eksi || '' }; });
        tanim = x[1]; ciz();
        document.body.classList.add('puant-tamam');
        S.takimKart().then(function (m) {   // yazılan metin silinmesin: panelin yalnızca başlığı tazelenir
          kartlar = m; secimCiz();
          var k = m[no] || {};
          if (k.ad) panel.querySelector('.ai-bas h2').innerHTML = esc(t('takim.ad') + ' ' + no) + ' <small>' + esc(k.ad) + '</small>';
        });
      });
    });
  }).catch(function (e) {
    console.warn('[ai] ' + e.message);
    I.hazir.then(function () { panel.innerHTML = '<p class="not-kutu" role="alert">' + esc(t('giris.hata-ag')) + '</p>'; document.body.classList.add('puant-tamam'); });
  });
  document.addEventListener('dil-degisti', ciz);
})();
