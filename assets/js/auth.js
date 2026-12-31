/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Giriş katmanı (Supabase Auth). Kitaplık yalnızca gerektiğinde yüklenir: oturum varken ya da giriş yapılırken.
   Güvenlik burada değil, veritabanı kurallarındadır (supabase/migrations). */
(function () {
  'use strict';
  var A = window.GirisAyar, I = window.I18N;
  var DEPO = 'ayussu-oturum', TAM = [2, 4, 5, 12];   // TAM: kapalı sayfaları da gören jüri numaraları (asıl denetim: ozel.icerik_tam)
  var TAKIMA_KAPALI = ['ic-takimlar', 'siralama', 'ic-siralama'];   // içeriği veritabanından gelen sayfalar; ötekiler kilit.js ile kapalı
  var ODUL_SAYFA = ['odul-toreni', 'odul-teslim', 'ic-oduller', 'ic-kapanis'];   // ödül kipindeki hesabın iç sayfaları
  var ODUL_JURI = ['ic-takimlar', 'ic-takvim', 'ic-kolokyum'];   // ödül kipindeki jüriye bunlar da açık
  var kok = document.documentElement;
  var istemciSozu = null, profilSozu = null;

  function oturumVar() { try { return !!localStorage.getItem(DEPO); } catch (e) { return false; } }
  function isaretle() {
    var once = kok.classList.contains('oturum-var'), simdi = oturumVar();
    kok.classList.toggle('oturum-var', simdi);
    if (once !== simdi) document.dispatchEvent(new CustomEvent('oturum-degisti'));
  }

  function istemci() {
    if (istemciSozu) return istemciSozu;
    istemciSozu = new Promise(function (tamam, hata) {
      if (!A.url || !A.anahtar) { hata(new Error('ayar-yok')); return; }
      var s = document.createElement('script');
      s.src = A.kutuphane;
      s.integrity = A.ozet;
      s.crossOrigin = 'anonymous';
      s.onload = function () {
        tamam(window.supabase.createClient(A.url, A.anahtar, {
          auth: { storageKey: DEPO, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
        }));
      };
      s.onerror = function () { hata(new Error('ag')); };
      document.head.appendChild(s);
    });
    istemciSozu.catch(function () { istemciSozu = null; });
    return istemciSozu;
  }

  function girisKapali(d) { return d.misafir ? !A.takimTam : d.rol === 'takim' && !A.takimGirisi; }
  function idDuzelt(id) {
    return String(id || '').trim().replace(/[İIı]/g, 'i').toLowerCase().replace(/\s+/g, '');
  }

  /* sekme: 'takim' ya da 'juri'; hesabın rolü sekmeyle aynı olmalı. onay: { kvkk, ucret, kurallar }, katılımcıda
     üçü de true değilse giriş denenmez, kayıt yazılamazsa oturum kapatılır. Jüride kvkk ve kurallar zorunludur (kayıt ücreti yoktur; juri_onay).
     Hata türleri: 'onay' (eksik onay), 'bilgi' (ID ya da şifre yanlış), 'sekme-takim' / 'sekme-juri' (hesap öbür sekmenin),
     'cok' (çok deneme), 'ag' (bağlantı). */
  function giris(id, sifre, onay, sekme) {
    var katilimci = sekme !== 'juri';
    if (!onay || onay.kvkk !== true || onay.kurallar !== true || (katilimci && onay.ucret !== true)) return Promise.reject(new Error('onay'));
    id = idDuzelt(id);
    if (!/^[a-z0-9-]+$/.test(id) || !sifre) return Promise.reject(new Error('bilgi'));
    return istemci().then(function (c) {
      return c.auth.signInWithPassword({ email: id + '@' + A.alan, password: sifre });
    }).then(function (r) {
      if (r.error) throw new Error(r.error.code === 'user_banned' ? 'donuk' : r.error.status === 400 ? 'bilgi' : r.error.status === 429 ? 'cok' : 'ag');
      return istemci().then(function (c) { return c.from('profiller').select('rol,misafir').eq('kullanici_id', r.data.user.id).single(); });
    }).then(function (p) {
      if (p.error) throw new Error('ag');
      if (girisKapali(p.data)) throw new Error('kapali');
      if ((p.data.rol === 'takim') !== katilimci) throw new Error(katilimci ? 'sekme-juri' : 'sekme-takim');
      if (p.data.misafir) return;   // misafir hiçbir şey yazamaz
      return onayYaz(onay, katilimci).catch(function () { return onayYaz(onay, katilimci); });   // bir kez yeniden dene
    }).then(function () {
      profilSozu = null;
      isaretle();
    }, function (e) {
      if (!oturumVar()) throw e;
      return cikis().then(function () { throw e; });
    });
  }
  function onayYaz(onay, katilimci) {
    return istemci().then(function (c) {
      if (!katilimci) return c.from('juri_onay').insert({ kvkk: onay.kvkk, kurallar: onay.kurallar });
      return c.from('onay_kayit').insert({ kvkk: onay.kvkk, ucret: onay.ucret, kurallar: onay.kurallar });
    }).then(function (r) { if (r.error) throw new Error('ag'); });
  }

  /* Takımın tek hesabını birçok kişi kullanır: çıkış yalnızca bu cihazdaki oturumu kapatır (scope: local). */
  function cikis() {
    return istemci().then(function (c) { return c.auth.signOut({ scope: 'local' }); }).catch(function () {}).then(function () {
      try { localStorage.removeItem(DEPO); } catch (e) { /* yok say */ }
      profilSozu = null;
      juriIsaret(false);
      isaretle();
    });
  }

  /* Jüriye özel menü öğeleri (CSS: .yalniz-juri, html.juri-var; AI puanlarını giren hesapta ayrıca .yalniz-ai, html.ai-var; puan tablosunu gören hesapta .yalniz-puan, html.puan-var). Yalnızca görünüm: yetki veritabanındadır.
     Sekme deposundaki iz, sonraki sayfada menünün geç belirmesini önler (kabuk-esitle.py → kapi). */
  function juriIsaret(v, ai, tam, tablo, odul) {   // odul: ödül kipindeki jüri (CSS: .hep-juri, html.juri-odul)
    kok.classList.toggle('juri-odul', !!odul);
    kok.classList.toggle('juri-var', v); kok.classList.toggle('uc-var', !!(v && tam)); kok.classList.toggle('ai-var', !!(v && ai)); kok.classList.toggle('puan-var', !!(v && tablo));
    try { if (v) sessionStorage.setItem('ayussu-juri', '1' + (ai ? 'a' : '') + (tam ? 'u' : '') + (tablo ? 'p' : '')); else if (odul) sessionStorage.setItem('ayussu-juri', 'o'); else sessionStorage.removeItem('ayussu-juri'); } catch (e) { /* yok say */ }
  }

  /* {rol, takim_no, geriOkur, baslangic, juriNo, alanlar, aiAdina} ya da oturum yoksa null. Bağlantı hatasında reddedilir. */
  function profil() {
    if (!oturumVar()) return Promise.resolve(null);
    if (profilSozu) return profilSozu;
    profilSozu = istemci().then(function (c) {
      return c.auth.getSession().then(function (r) {
        var o = r.data && r.data.session;
        if (!o) {
          if (r.error && r.error.name === 'AuthRetryableFetchError') throw new Error('ag');
          try { localStorage.removeItem(DEPO); } catch (e) { /* yok say */ }
          isaretle();
          return null;
        }
        return Promise.all([
          c.from('profiller').select('rol,takim_no,geri_okur,gorunen_ad,misafir').eq('kullanici_id', o.user.id).single(),
          c.from('juri_yetki').select('no,alanlar,ai_adina,ai_degerlendirici,gozlemci,puan_tablosu').maybeSingle()   // yalnızca kişisel jüri hesabında satır vardır
        ]).then(function (r) {
          var p = r[0], y = r[1].data || {};
          if (p.error || (r[1].error && p.data.rol === 'juri')) throw new Error('ag');
          if (girisKapali(p.data)) return cikis().then(function () { return null; });   // eski oturum da kapanır
          var tamMi = TAM.indexOf(y.no) >= 0;
          return { odul: !!A.yalnizOdul && !p.data.misafir && !tamMi && !p.data.geri_okur, juriNo: y.no || null, tam: tamMi, alanlar: y.alanlar || [], aiAdina: y.ai_adina || [], aiDegerlendirici: y.ai_degerlendirici === true, gozlemci: y.gozlemci === true, puanTablosu: y.puan_tablosu === true, rol: p.data.rol, takim_no: p.data.takim_no, geriOkur: p.data.geri_okur === true, misafir: p.data.misafir === true, gorunenAd: p.data.gorunen_ad || '', baslangic: !!(o.user.user_metadata || {}).baslangic_sifresi };
        });
      });
    });
    profilSozu.catch(function () { profilSozu = null; });
    return profilSozu;
  }

  function sifreDegistir(yeni) {
    return istemci().then(function (c) {
      return c.auth.updateUser({ password: yeni, data: { baslangic_sifresi: false } });
    }).then(function (r) {
      if (r.error) throw new Error(r.error.code === 'same_password' ? 'ayni' : r.error.code === 'weak_password' ? 'zayif' : 'ag');
      profilSozu = null;
      var b = document.getElementById('sifre-bandi');
      if (b) b.remove();
    });
  }

  /* Başlangıç şifresine döndürür: başlangıç şifresi giriş ID'siyle aynıdır (organizatör kararı). Şifre zaten buysa da başarılı sayılır.
     Sözün değeri yeni şifredir. */
  function sifreSifirla() {
    var yeni;
    return istemci().then(function (c) {
      return c.auth.getSession().then(function (r) {
        var o = r.data && r.data.session;
        if (!o) throw new Error('ag');
        yeni = String(o.user.email || '').split('@')[0];
        return c.auth.updateUser({ password: yeni, data: { baslangic_sifresi: true } });
      });
    }).then(function (r) {
      if (r.error && r.error.code !== 'same_password') throw new Error(r.error.code === 'weak_password' ? 'zayif' : 'ag');
      profilSozu = null;
      return yeni;
    });
  }

  function giriseGit(donus) {
    window.location.replace('giris.html' + (donus ? '?donus=' + encodeURIComponent(donus) : ''));
  }

  window.Auth = {
    logoYenile: function (yol) { if (yol) logoYukle(yol); else { logoUrl = null; hesapGoster(); } },
    istemci: istemci, oturumVar: oturumVar, giris: giris, cikis: cikis, profil: profil,
    sifreDegistir: sifreDegistir, sifreSifirla: sifreSifirla, giriseGit: giriseGit
  };

  isaretle();
  window.addEventListener('pageshow', function (e) { if (e.persisted) isaretle(); });   // geri tuşuyla dönülen sayfa
  var sayfa = document.body.getAttribute('data-sayfa');

  /* Girişli sayfalar (data-giris): oturum yoksa giriş ekranına. */
  if (document.body.hasAttribute('data-giris') && !oturumVar()) { giriseGit(sayfa + '.html' + location.hash); return; }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-cikis]');
    if (!b) return;
    e.preventDefault();
    cikis().then(function () { window.location.href = 'index.html'; });
  });

  /* Başlangıç şifresi hâlâ duruyorsa kapatılabilir bant. */
  var BANT = 'sifre-bandi-kapandi';
  function bant(p) {
    var bas = document.querySelector('.bas');
    if (!bas || document.getElementById('sifre-bandi')) return;
    try { if (sessionStorage.getItem(BANT)) return; } catch (e) { /* yok say */ }
    var d = document.createElement('div');
    d.id = 'sifre-bandi';
    d.className = 'sifre-bandi';
    d.setAttribute('role', 'status');
    d.innerHTML = '<div class="kap"><p><strong data-i18n="' + (p.juriNo ? 'bant.metin-juri' : 'bant.metin') + '"></strong> <a href="profil.html#sifre" data-i18n="' + (p.juriNo ? 'nav.profilim' : 'bant.bag') + '"></a></p>' +
      '<button type="button" class="kapat" data-i18n-attr="aria-label:bant.kapat">×</button></div>';
    d.querySelector('button').addEventListener('click', function () {
      try { sessionStorage.setItem(BANT, '1'); } catch (e) { /* yok say */ }
      d.remove();
    });
    bas.insertAdjacentElement('afterend', d);
    d.querySelector('strong').textContent = p.juriNo ? I.t('bant.metin-juri') : I.t('bant.metin');
    d.querySelector('a').textContent = p.juriNo ? I.t('nav.profilim') : I.t('bant.bag');
    d.querySelector('button').setAttribute('aria-label', I.t('bant.kapat'));
  }

  /* Hangi hesapla girildiği: üst çubukta "Hesabım" yerine kısa ad, ana sayfada tam cümle. */
  function hesapAdlari(p) {
    var t = I.t;
    if (p.juriNo) return { kisa: p.gorunenAd, uzun: t('hesap.juri-kisa') + ' · ' + p.gorunenAd };
    if (p.gorunenAd) return { kisa: p.gorunenAd, uzun: t('hesap.organizator') + ' ' + p.gorunenAd };
    if (p.misafir) return { kisa: t('hesap.misafir'), uzun: t('panel.misafir') };
    if (p.rol === 'takim') return { kisa: t('takim.ad') + ' ' + p.takim_no, uzun: t('takim.ad') + ' ' + p.takim_no };
    return { kisa: t('hesap.juri-kisa'), uzun: t('panel.juri') };
  }
  var sonProfil = null, logoUrl = null;
  /* Takım logosu, hesap düğmesindeki kişi simgesinin yerine geçer; logo yoksa ya da açılamazsa simge kalır. */
  function logoYukle(yol) {
    istemci().then(function (c) {
      return (yol ? Promise.resolve(yol) : c.from('takim_profil').select('logo').eq('takim_no', sonProfil.takim_no).maybeSingle().then(function (r) { return r.data && r.data.logo; }))
        .then(function (y) { return y ? c.storage.from('profil-foto').createSignedUrl(y, 3600) : null; });
    }).then(function (r) {
      if (!r || r.error) return;
      var img = new Image();
      img.onload = function () { logoUrl = img.src; hesapGoster(); };
      img.src = r.data.signedUrl;
    }).catch(function (e) { console.warn('[logo] ' + e.message); });
  }
  function hesapGoster(p) {
    if (p) sonProfil = p;
    p = sonProfil;
    if (!p) return;
    var a = hesapAdlari(p), etiket = I.t('nav.panel') + ': ' + I.t('hesap.cumle').replace('{ad}', a.uzun);
    Array.prototype.forEach.call(document.querySelectorAll('[data-hesap]'), function (el) {
      el.removeAttribute('data-i18n');
      el.innerHTML = '<svg class="ikon" aria-hidden="true" focusable="false"><use href="assets/img/ikonlar.svg#kisi"></use></svg><span></span>';
      if (logoUrl) { var im = new Image(); im.className = 'hesap-logo'; im.alt = ''; im.src = logoUrl; el.replaceChild(im, el.firstChild); }
      // Herkese açık üst menü dar: kişi adı sığmaz, "Hesabım" yazar (tam ad ipucunda ve iç menüde).
      el.lastChild.textContent = p.gorunenAd && el.closest('.bas:not(.bas--ic)') ? I.t('nav.panel') : a.kisa;
      el.classList.add('hesap-bag');
      el.title = etiket;
      el.setAttribute('aria-label', etiket);
      if (p.odul) el.href = 'odul-teslim.html';
    });
    if (p.juriNo) Array.prototype.forEach.call(document.querySelectorAll('[data-profil]'), function (el) { el.removeAttribute('data-i18n'); el.textContent = I.t('nav.profilim'); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-hesap-satir]'), function (el) {
      el.textContent = I.t('hesap.cumle').replace('{ad}', a.uzun);
    });
  }
  document.addEventListener('dil-degisti', function () { hesapGoster(); });

  /* Girişli sayfanın içeriği oturum doğrulanınca görünür (CSS: body[data-giris]). Bağlantı hatasında sayfa kendi iletisini gösterir. */
  function goster() { document.body.classList.add('oturum-tamam'); }

  if (oturumVar() && sayfa !== 'giris') {
    Promise.all([profil(), I.hazir]).then(function (r) {
      var p = r[0];
      if (!p && document.body.hasAttribute('data-giris')) { giriseGit(sayfa + '.html' + location.hash); return; }
      if (p && p.odul && ODUL_SAYFA.indexOf(sayfa) < 0 && !(p.rol === 'juri' && ODUL_JURI.indexOf(sayfa) >= 0) && (document.body.getAttribute('data-katman') === 'ic' || TAKIMA_KAPALI.indexOf(sayfa) >= 0)) { juriIsaret(false); location.replace('odul-teslim.html'); return; }
      if (p && p.rol === 'takim' && !A.takimTam && TAKIMA_KAPALI.indexOf(sayfa) >= 0) { location.replace('panel.html'); return; }
      goster();
      juriIsaret(!!p && p.rol === 'juri' && !p.misafir && !p.odul, !!p && p.aiDegerlendirici, !!p && p.tam, !!p && p.puanTablosu, !!p && p.rol === 'juri' && p.odul);
      if (p) hesapGoster(p);
      if (p && p.rol === 'takim' && !p.misafir && !p.odul) logoYukle();
      if (p && !p.odul && (p.rol === 'takim' || p.geriOkur || p.juriNo) && p.baslangic) bant(p);   // ortak jüri hesabında bant yok
    }).catch(function (e) { goster(); console.warn('[giris] ' + e.message); });
  }
})();
