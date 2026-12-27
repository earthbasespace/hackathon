/* Soru sor (eski adıyla geri bildirim): yalnızca girişliyken.
   Takım hesabı: sağ altta her sayfada "Soru sor" düğmesi; Sık sorulanlarda (sss.html) ayrıca kutu.
   Soran takımını, adını, konuyu (faz ya da menü başlığı) ve kime sorduğunu seçer. Bütün sorular Sık sorulanlarda konularına göre herkese görünür (sss.js).
   Ana sayfadaki kutunun altında takımın sorduğu sorular durumlarıyla görünür; cevaplanmamış soru düzenlenir ve silinir.
   Jüri hesabı: soru sormaz; Sık sorulanlardaki "Gelen sorular" panelinde adını yazarak (isteğe bağlı) cevaplar.
   Hesabı, zamanı, günlük sınırı ve yetkiyi veritabanı belirler (supabase/migrations). Eski geri bildirimleri yine yalnızca yetkili hesap okur. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, A = window.Auth, S = window.Site;
  var EN_COK = 1000, CEVAP_EN_COK = 3000, GUNLUK = 10, DEPO = 'ayussu-geri', AD_DEPO = 'ayussu-cevaplayan';   // bu cihazdan günde en çok 10 soru
  var profil = null, adet = 0, uyeler = {}, dugme = null, pop = null, formlar = [];
  if (document.body.getAttribute('data-sayfa') === 'giris') return;

  function gonderilen() {
    try { return JSON.parse(localStorage.getItem(DEPO) || '[]').filter(function (z) { return Date.now() - z < 864e5; }); } catch (e) { return []; }
  }
  function kaydet() { try { localStorage.setItem(DEPO, JSON.stringify(gonderilen().concat(Date.now()))); } catch (e) { /* yok say */ } }
  function zamanYaz(z) {
    return new Date(z).toLocaleString(I.yerel(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });
  }
  // "Ad Soyad (Takım Lideri · Yüksek lisans)": statü üye listesinden.
  function adEtiket(no, ad) {
    var u = (uyeler[no] || []).filter(function (x) { return x.ad === ad; })[0];
    return u && u.unvan ? ad + ' (' + u.unvan + ')' : ad;
  }
  function adi(no) { return no ? t('takim.ad') + ' ' + no : t('panel.juri'); }
  // Ekran görüntüsü linki: yalnızca https, en çok 500 karakter (veritabanı da aynı kuralla denetler).
  function gecerliLink(v) { return /^https:\/\/\S+$/.test(v) && v.length <= 500; }
  function gorselBag(g) {
    return g.gorsel_link && gecerliLink(g.gorsel_link) ? '<p class="gb-gorsel"><a href="' + S.esc(g.gorsel_link) + '" target="_blank" rel="noopener noreferrer">' +
      S.esc(t('soru.gorsel-bag')) + '<span class="gizli"> ' + S.esc(t('genel.yeni-sekme')) + '</span></a></p>' : '';
  }
  window.SoruGorsel = gorselBag;
  function sssBag(sinif, id) { return '<a href="sss.html#' + (id ? 's-' + id : 'katilimci-sorulari') + '"' + (sinif ? ' class="' + sinif + '"' : '') + '>' + S.esc(t('geri.sss-bag')) + '</a>'; }

  /* Konular: fazlar ve menü başlıkları (veritabanındaki listeyle aynı). Sık sorulanlar bu sırayla gruplar. */
  var KONU = ['faz-0', 'faz-1', 'faz-2', 'faz-3', 'faz-4', 'faz-5', 'faz-6', 'faz-7', 'yonerge', 'brief', 'kaynaklar', 'takimlar', 'adimlar', 'takvim',
    'degerlendirme', 'takim-rolleri', 'referanslar', 'medya', 'teslim', 'diger'];
  function konuAd(k) {
    return ({ 'faz-0': t('soru.konu-faz-0'), 'faz-1': t('soru.konu-faz-1'), 'faz-2': t('soru.konu-faz-2'), 'faz-3': t('soru.konu-faz-3'),
      'faz-4': t('soru.konu-faz-4'), 'faz-5': t('soru.konu-faz-5'), 'faz-6': t('soru.konu-faz-6'), 'faz-7': t('soru.konu-faz-7'),
      yonerge: t('nav.rehber'), brief: t('nav.brief'), kaynaklar: t('nav.kaynaklar'), takimlar: t('nav.ic-takimlar'), adimlar: t('nav.adimlar'), takvim: t('nav.takvim'),
      degerlendirme: t('nav.degerlendirme'), 'takim-rolleri': t('nav.takim-rolleri'), referanslar: t('nav.referanslar'), medya: t('nav.medya'), teslim: t('nav.teslim') })[k] || t('soru.konu-diger');
  }
  // Bulunulan sayfaya göre önerilen konu (Fazlar'da açık faz penceresi).
  var SAYFA_KONU = { ic: 'yonerge', gorev: 'brief', kaynaklar: 'kaynaklar', 'ic-takimlar': 'takimlar', adimlar: 'adimlar', takvim: 'takvim', degerlendirme: 'degerlendirme',
    'takim-rolleri': 'takim-rolleri', referanslar: 'referanslar', 'referanslar-ajanslar': 'referanslar', 'referanslar-vaka': 'referanslar',
    'referanslar-yazilimlar': 'referanslar', 'vaka-analizleri': 'referanslar', medya: 'medya', teslim: 'teslim' };
  function sayfaKonu() {
    var sayfa = document.body.getAttribute('data-sayfa'), m = document.querySelector('dialog[open] #modal-kod');
    if (sayfa === 'yol-haritasi' && m && /FAZ (\d)/.test(m.textContent)) return 'faz-' + /FAZ (\d)/.exec(m.textContent)[1];
    return SAYFA_KONU[sayfa] || '';
  }
  // Kime: hazır liste; "Başka" seçilirse elle yazılır. Kaydedilen değer görünen metindir.
  var KIME = ['org', 'juri', 'arzuhan', 'cem', 'bilal', 'dr', 'yl', 'takimlar'];
  function kimeMetin(k) {
    return ({ org: t('soru.kime-org'), juri: t('soru.kime-juri'), arzuhan: t('soru.kime-arzuhan'), cem: t('soru.kime-cem'), bilal: t('soru.kime-bilal'),
      dr: t('soru.kime-dr'), yl: t('soru.kime-yl'), takimlar: t('soru.kime-takimlar') })[k] || '';
  }
  /* Jüri üyeleri de tek tek seçilebilir (jüri profillerinden gelir); listede zaten kısa adıyla olanlar yinelenmez. */
  var KIME_JURI = [];
  function kimeJuriAl() {
    return A.istemci().then(function (c) { return c.rpc('juri_profil_genel'); }).then(function (r) {
      KIME_JURI = (r.data || []).slice().sort(function (a, b) { return a.no - b.no; }).map(function (x) { return x.ad; }).filter(function (a) { return a && !/^(Arzuhan|Cem|Said Bilal) /.test(a); });
    }).catch(function () { /* liste gelmezse genel "Jüri" seçeneği kalır */ });
  }
  window.SoruKonu = { liste: KONU, ad: konuAd };

  /* ---------- Soru formu (pop-up, ana sayfa ve Sık sorulanlardaki kutu) ---------- */
  function formKur(hedef, on) {
    var f = { sonuc: null, gidiyor: false };
    hedef.innerHTML = '<form class="form gb-form" novalidate><div class="gb-kim"><div><label for="' + on + '-takim"></label><select id="' + on + '-takim" required></select></div>' +
      '<div><label for="' + on + '-ad"></label><select id="' + on + '-ad" required></select><input id="' + on + '-adyaz" type="text" maxlength="80" autocomplete="name" hidden></div></div>' +
      '<div class="gb-kim"><div><label for="' + on + '-konu"></label><select id="' + on + '-konu" required></select></div>' +
      '<div><label for="' + on + '-kime"></label><select id="' + on + '-kime"></select><input id="' + on + '-kimeyaz" type="text" maxlength="120" hidden></div></div>' +
      '<label for="' + on + '-mesaj"></label><textarea id="' + on + '-mesaj" rows="5" maxlength="' + EN_COK + '" aria-describedby="' + on + '-sayac ' + on + '-not" required></textarea>' +
      '<p class="alan-not" id="' + on + '-sayac"></p><p class="alan-not" id="' + on + '-not"></p>' +
      '<label for="' + on + '-gorsel"></label><input id="' + on + '-gorsel" type="url" maxlength="500" inputmode="url" autocomplete="off" placeholder="https://" aria-describedby="' + on + '-gorsel-not">' +
      '<p class="alan-not" id="' + on + '-gorsel-not"></p><p class="form-mesaj" role="status"></p><div class="gb-dugmeler"><button type="submit" class="dugme dugme-ana"></button>' +
      '<button type="button" class="dugme gb-vazgec" hidden></button></div></form>';
    var form = hedef.firstChild, sec = form.querySelectorAll('select'), takim = sec[0], adSec = sec[1], adYaz = document.getElementById(on + '-adyaz'), alan = form.querySelector('textarea');
    var konu = sec[2], kime = sec[3], kimeYaz = document.getElementById(on + '-kimeyaz'), gorsel = document.getElementById(on + '-gorsel');
    konu.innerHTML = '<option value=""></option>' + KONU.map(function (k) { return '<option value="' + k + '"></option>'; }).join('');
    kime.innerHTML = '<option value=""></option>' + KIME.map(function (k) { return '<option value="' + k + '"></option>'; }).join('') + '<optgroup data-juri>' +
      KIME_JURI.map(function (a) { return '<option value="j:' + S.esc(a) + '"></option>'; }).join('') + '</optgroup><option value="baska"></option>';
    if (!KIME_JURI.length) kime.querySelector('optgroup').remove();
    function kimeDeger() { return kime.value === 'baska' ? kimeYaz.value.trim() : /^j:/.test(kime.value) ? kime.value.slice(2) : kime.value ? kimeMetin(kime.value) : ''; }
    function kimeKur(v) {   // kayıtlı metni listeyle eşleştirir; eşleşmezse "Başka" + metin
      var k = KIME.filter(function (x) { return kimeMetin(x) === v; })[0] || (KIME_JURI.indexOf(v) >= 0 ? 'j:' + v : null);
      kime.value = !v ? '' : k || 'baska'; kimeYaz.value = !v || k ? '' : v; kimeGoster();
    }
    function kimeGoster() {
      kimeYaz.hidden = kime.value !== 'baska';
      kime.closest('div').querySelector('label').htmlFor = kime.value === 'baska' ? kimeYaz.id : kime.id;
    }
    kime.addEventListener('change', function () { kimeGoster(); if (kime.value === 'baska') kimeYaz.focus(); });
    konu.value = sayfaKonu();
    /* Takım seçiliyse ad o takımın listesinden seçilir; liste yoksa yazılır. */
    function liste() { return (uyeler[takim.value] || []).map(function (u) { return u.ad; }); }
    function ad() { return liste().length ? adSec : adYaz; }
    function adlar() {
      var l = liste(), once = adSec.value;
      adSec.innerHTML = '<option value=""></option>' + l.map(function (a) { return '<option value="' + S.esc(a) + '">' + S.esc(adEtiket(takim.value, a)) + '</option>'; }).join('');
      if (l.indexOf(once) >= 0) adSec.value = once;
      adSec.hidden = !l.length; adSec.required = !!l.length;
      adYaz.hidden = !!l.length; adYaz.required = !l.length;
      form.querySelectorAll('label')[1].htmlFor = ad().id;
      f.ciz && f.ciz();
    }
    takim.addEventListener('change', adlar);
    var h = '<option value=""></option>';
    for (var i = 1; i <= adet; i++) h += '<option value="' + i + '"></option>';
    if (profil.takim_no > adet) h += '<option value="' + profil.takim_no + '"></option>';   // tanıtım takımı
    takim.innerHTML = h;
    takim.value = String(profil.takim_no);
    /* Düzenleme: form seçilen soruyla dolar, düğme "Kaydet" olur. */
    f.duzenle = function (g) {
      f.id = g.id; f.sonuc = null;
      takim.value = g.secilen_takim ? String(g.secilen_takim) : '';
      adlar();
      ad().value = g.ad;
      konu.value = g.konu || 'diger';
      kimeKur(g.kime || '');
      alan.value = g.soru;
      gorsel.value = g.gorsel_link || '';
      f.ciz();
      form.scrollIntoView({ block: 'center' });
      alan.focus();
    };
    function bitir() { f.id = null; alan.value = ''; gorsel.value = ''; kimeKur(''); konu.value = sayfaKonu(); f.ciz(); }
    form.querySelector('.gb-vazgec').addEventListener('click', function () { bitir(); f.sonuc = null; f.ciz(); });
    f.ilk = function () { (takim.value ? ad() : takim).focus(); };
    f.temizle = function () { f.sonuc = null; f.ciz(); };
    f.konuTazele = function () { if (!f.id && !alan.value) konu.value = sayfaKonu() || konu.value; };
    f.birak = function () { f.id = null; alan.value = ''; gorsel.value = ''; f.sonuc = null; f.ciz(); };
    f.ciz = function () {
      var e = form.querySelectorAll('label'), m = form.querySelector('.form-mesaj'), d = form.querySelector('[type=submit]');
      e[0].textContent = t('geri.takim'); e[1].textContent = t('geri.ad'); e[2].textContent = t('soru.konu'); e[3].textContent = t('soru.kime'); e[4].textContent = t('geri.etiket');
      Array.prototype.forEach.call(konu.options, function (o) { o.textContent = o.value ? konuAd(o.value) : t('soru.konu-sec'); });
      Array.prototype.forEach.call(kime.options, function (o) { o.textContent = !o.value ? t('soru.kime-sec') : o.value === 'baska' ? t('soru.kime-baska') : /^j:/.test(o.value) ? o.value.slice(2) : kimeMetin(o.value); });
      if (kime.querySelector('optgroup')) kime.querySelector('optgroup').label = t('jsoru.uyeler');
      kimeYaz.setAttribute('aria-label', t('soru.kime-yaz')); kimeYaz.placeholder = t('soru.kime-yaz');
      Array.prototype.forEach.call(takim.options, function (o) { o.textContent = !o.value ? t('geri.takim-sec') : t('takim.ad') + ' ' + o.value; });
      adSec.options[0].textContent = t('geri.ad-sec');
      d.textContent = f.id ? t('geri.kaydet') : t('geri.gonder'); d.disabled = f.gidiyor;
      var v = form.querySelector('.gb-vazgec');
      v.hidden = !f.id; v.textContent = t('geri.vazgec');
      document.getElementById(on + '-sayac').textContent = alan.value.length + ' / ' + EN_COK;
      document.getElementById(on + '-not').textContent = t('soru.sor-not');
      e[5].textContent = t('soru.gorsel');
      document.getElementById(on + '-gorsel-not').textContent = t('soru.gorsel-not');
      m.className = 'form-mesaj' + (f.sonuc === 'tamam' || f.sonuc === 'kaydedildi' ? ' form-mesaj--tamam' : '');
      m.innerHTML = !f.sonuc ? '' : f.sonuc === 'tamam' ? S.esc(t('geri.tamam')) + ' ' + sssBag('', f.yeniId) : S.esc(f.sonuc === 'kaydedildi' ? t('geri.kaydedildi') :
        f.sonuc === 'eksik' ? t('geri.eksik') : f.sonuc === 'link' ? t('soru.gorsel-hata') : f.sonuc === 'sinir' ? t('geri.sinir') : t('geri.hata'));
    };
    form.addEventListener('input', f.temizle);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (f.gidiyor) return;
      var kim = ad().value.trim(), mesaj = alan.value.trim(), link = gorsel.value.trim();
      var eksik = !takim.value ? takim : kim.length < 2 ? ad() : !konu.value ? konu : kime.value === 'baska' && !kimeYaz.value.trim() ? kimeYaz : !mesaj ? alan : null;
      if (eksik) { f.sonuc = 'eksik'; f.ciz(); eksik.focus(); return; }
      if (link && !gecerliLink(link)) { f.sonuc = 'link'; f.ciz(); gorsel.focus(); return; }
      if (!f.id && gonderilen().length >= GUNLUK) { f.sonuc = 'sinir'; f.ciz(); return; }
      f.gidiyor = true; f.sonuc = null; f.ciz();
      var v = { ad: kim, secilen_takim: Number(takim.value), konu: konu.value, kime: kimeDeger() || null, soru: mesaj, gorsel_link: link || null }, id = f.id;
      A.istemci().then(function (c) {
        return id ? c.from('soru').update(v, { count: 'exact' }).eq('id', id) : c.from('soru').insert(v).select('id');
      }).then(function (r) {
        f.yeniId = !id && r.data && r.data[0] ? r.data[0].id : null;
        if (r.error) throw new Error(/gunluk-sinir/.test(r.error.message) ? 'sinir' : r.error.message);
        if (id && r.count === 0) throw new Error('bulunamadı');
        if (!id) kaydet();
        bitir();
        f.sonuc = id ? 'kaydedildi' : 'tamam';
        benimAl();
        if (window.SSS && window.SSS.yenile) window.SSS.yenile();
      }).catch(function (er) { f.sonuc = er.message === 'sinir' ? 'sinir' : 'hata'; console.warn('[soru] ' + er.message); })
        .then(function () { f.gidiyor = false; f.ciz(); });
    });
    adlar();
    f.ciz();
    formlar.push(f);
    return f;
  }

  function popAc() {
    if (!pop) {
      pop = document.createElement('dialog');
      pop.className = 'modal metin-modal';
      pop.setAttribute('aria-labelledby', 'gb-baslik');
      pop.innerHTML = '<div class="modal-ic"><div class="modal-bas"><h2 id="gb-baslik"></h2><button type="button" class="kapat">×</button></div><div class="modal-govde"></div></div>';
      document.body.appendChild(pop);
      pop.form = formKur(pop.querySelector('.modal-govde'), 'gb');
      pop.querySelector('.kapat').addEventListener('click', function () { pop.close(); });
      pop.addEventListener('click', function (e) { if (e.target === pop) pop.close(); });
      pop.addEventListener('close', function () { pop.form.temizle(); if (dugme) dugme.focus(); });
    }
    metinler();
    pop.form.konuTazele();
    pop.showModal();
    pop.form.ilk();
  }

  function metinler() {
    if (dugme) dugme.textContent = profil && profil.rol === 'juri' ? t('soru.dugme-juri') + (bekleyen() ? ' (' + bekleyen() + ')' : '') : t('geri.dugme');
    if (pop) { pop.querySelector('h2').textContent = t('geri.baslik'); pop.querySelector('.kapat').setAttribute('aria-label', t('genel.kapat')); }
    formlar.forEach(function (f) { f.ciz(); });
    listeCiz();
    benimCiz();
    panelCiz();
    if (rozetSayi) rozetCiz();
  }

  /* ---------- Eski geri bildirimler (ic.html, yalnızca yetkili hesap; yeniden eskiye, en çok 500) ---------- */
  var liste = null, listeHata = false;
  function listeCiz() {
    var hedef = document.getElementById('gl-liste');
    if (!hedef || !profil || !profil.geriOkur) return;
    var durum = document.getElementById('gl-durum');
    document.getElementById('geri-bildirimler').hidden = false;
    durum.textContent = listeHata ? t('giris.hata-ag') : !liste ? t('genel.yukleniyor') : liste.length ? '' : t('geri.yok');
    durum.hidden = !durum.textContent;
    hedef.innerHTML = (liste || []).map(function (g) {
      return '<li class="kart"><p class="gb-ust"><strong>' + S.esc(adi(g.secilen_takim)) + ' · ' + S.esc(g.ad) + '</strong> · ' + S.esc(zamanYaz(g.zaman)) +
        (g.secilen_takim !== g.takim_no ? ' · ' + S.esc(t('geri.hesap')) + ': ' + S.esc(adi(g.takim_no)) : '') + '</p><p class="gb-metin">' + S.esc(g.mesaj) + '</p></li>';
    }).join('');
  }
  function listeAl() {
    listeCiz();
    A.istemci().then(function (c) { return c.from('geri_bildirim').select('takim_no,secilen_takim,ad,mesaj,zaman').order('zaman', { ascending: false }).limit(500); })
      .then(function (r) { if (r.error) throw new Error(r.error.message); liste = r.data; listeHata = false; })
      .catch(function (e) { listeHata = true; console.warn('[geri-bildirim] ' + e.message); }).then(listeCiz);
  }

  function konuSatir(g) {
    return '<p class="soluk-metin gb-konu">' + S.esc(t('soru.konu')) + ': ' + S.esc(konuAd(g.konu || 'diger')) + (g.kime ? ' · ' + S.esc(t('soru.kime')) + ': ' + S.esc(g.kime) : '') + '</p>';
  }

  /* ---------- Takımın sorduğu sorular (ic.html): durum; cevaplanmamışsa düzenle, sil ---------- */
  var benim = null, benimHata = false, kutuForm = null;
  function benimCiz() {
    var hedef = document.getElementById('gk-liste');
    if (!hedef || !kutuForm) return;
    document.getElementById('gk-liste-b').textContent = t('geri.benim');
    var durum = document.getElementById('gk-durum');
    durum.textContent = benimHata ? t('giris.hata-ag') : !benim ? t('genel.yukleniyor') : benim.length ? '' : t('geri.benim-yok');
    durum.hidden = !durum.textContent;
    hedef.innerHTML = (benim || []).map(function (g, i) {
      var cevapli = !!g.cevap_zaman;
      return '<li class="kart"><p class="gb-ust"><strong>' + S.esc(adi(g.secilen_takim)) + ' · ' + S.esc(adEtiket(g.secilen_takim, g.ad)) + '</strong> · ' + S.esc(zamanYaz(g.zaman)) +
        (g.duzenlendi ? ' · ' + S.esc(t('geri.duzenlendi')) : '') + ' <span class="cip ' + (cevapli ? 'cip--tamam' : 'cip--yakinda') + '">' +
        S.esc(cevapli ? t('soru.cevaplandi') : t('soru.bekliyor')) + '</span></p>' + konuSatir(g) + '<p class="gb-metin">' + S.esc(g.soru) + '</p>' + gorselBag(g) +
        (cevapli ? '<p class="gb-islem">' + sssBag('dugme dugme-kucuk', g.id) + '</p>' :
          '<p class="gb-islem"><button type="button" class="dugme dugme-kucuk" data-duzenle="' + i + '">' + S.esc(t('geri.duzenle')) + '</button>' +
          '<button type="button" class="dugme dugme-kucuk gb-sil" data-sil="' + i + '">' + S.esc(t('geri.sil')) + '</button></p>') + '</li>';
    }).join('');
  }
  function benimAl() {
    if (!kutuForm) return;
    A.istemci().then(function (c) { return c.from('soru').select('id,secilen_takim,ad,konu,kime,soru,gorsel_link,zaman,duzenlendi,cevap_zaman').order('zaman', { ascending: false }).limit(200); })
      .then(function (r) { if (r.error) throw new Error(r.error.message); benim = r.data; benimHata = false; })
      .catch(function (e) { benimHata = true; console.warn('[soru] ' + e.message); }).then(benimCiz);
  }
  function benimTikla(e) {
    var b = e.target.closest('button');
    if (!b || !benim) return;
    if (b.hasAttribute('data-duzenle')) { kutuForm.duzenle(benim[Number(b.getAttribute('data-duzenle'))]); return; }
    var g = benim[Number(b.getAttribute('data-sil'))];
    if (!g || !window.confirm(t('geri.sil-onay'))) return;
    b.disabled = true;
    A.istemci().then(function (c) { return c.from('soru').delete({ count: 'exact' }).eq('id', g.id); }).then(function (r) {
      if (r.error || !r.count) throw new Error(r.error ? r.error.message : 'silinemedi');
      if (kutuForm.id === g.id) kutuForm.birak();
      benimAl();
    }).catch(function (er) { b.disabled = false; window.alert(t('geri.hata')); console.warn('[soru] ' + er.message); });
  }

  /* ---------- Jüri: gelen sorular (sss.html #cevapla). Bekleyenler önce, sonra yayındakiler. ---------- */
  var sorular = null, panelHata = false, taslak = {}, panelMesaj = {}, isleniyor = {};
  function bekleyen() { return (sorular || []).filter(function (s) { return !s.cevap; }).length; }
  function kayitliAd() { try { return localStorage.getItem(AD_DEPO) || ''; } catch (e) { return ''; } }
  function panelCiz() {
    var hedef = document.getElementById('cv-liste');
    if (!hedef || !profil || profil.rol !== 'juri') return;
    document.getElementById('cevapla').hidden = false;
    var durum = document.getElementById('cv-durum');
    durum.textContent = panelHata ? t('giris.hata-ag') : !sorular ? t('genel.yukleniyor') : sorular.length ? t('soru.bekleyen') + ': ' + bekleyen() : t('soru.yok');
    var odak = document.activeElement && hedef.contains(document.activeElement) ? document.activeElement.id : '';
    hedef.innerHTML = (sorular || []).map(function (s) {
      var d = taslak[s.id] || {}, cevap = d.cevap != null ? d.cevap : s.cevap || '', kim = d.ad != null ? d.ad : s.cevap ? s.cevaplayan || '' : kayitliAd(), m = panelMesaj[s.id];
      return '<li class="kart" id="cv-' + s.id + '"><p class="gb-ust"><strong>' + S.esc(adi(s.secilen_takim)) + ' · ' + S.esc(adEtiket(s.secilen_takim, s.ad)) + '</strong> · ' + S.esc(zamanYaz(s.zaman)) +
        (s.secilen_takim !== s.takim_no ? ' · ' + S.esc(t('geri.hesap')) + ': ' + S.esc(adi(s.takim_no)) : '') +
        ' <span class="cip ' + (s.cevap ? 'cip--tamam' : 'cip--hazir') + '">' + S.esc(s.cevap ? t('soru.cevaplandi') : t('soru.bekliyor')) + '</span></p>' +
        konuSatir(s) + '<p class="gb-metin">' + S.esc(s.soru) + '</p>' + gorselBag(s) +
        '<form class="form gb-form cv-form" data-id="' + s.id + '" novalidate>' +
        '<label for="cv-ad-' + s.id + '">' + S.esc(t('soru.cevaplayan')) + '</label><input id="cv-ad-' + s.id + '" type="text" maxlength="80" autocomplete="name" value="' + S.esc(kim) + '" aria-describedby="cv-adnot-' + s.id + '">' +
        '<p class="alan-not" id="cv-adnot-' + s.id + '">' + S.esc(t('soru.cevaplayan-not')) + '</p>' +
        '<label for="cv-m-' + s.id + '">' + S.esc(t('soru.cevap')) + '</label><textarea id="cv-m-' + s.id + '" rows="4" maxlength="' + CEVAP_EN_COK + '" required>' + S.esc(cevap) + '</textarea>' +
        '<p class="form-mesaj' + (m === 'tamam' ? ' form-mesaj--tamam' : '') + '" role="status">' + (m ? S.esc(m === 'tamam' ? t('soru.yayinlandi') : m === 'kaldirildi' ? t('soru.kaldirildi') : m === 'eksik' ? t('soru.eksik') : t('geri.hata')) : '') + '</p>' +
        '<div class="gb-dugmeler"><button type="submit" class="dugme dugme-ana"' + (isleniyor[s.id] ? ' disabled' : '') + '>' + S.esc(s.cevap ? t('soru.guncelle') : t('soru.cevapla')) + '</button>' +
        (s.cevap ? '<button type="button" class="dugme" data-kaldir>' + S.esc(t('soru.kaldir')) + '</button>' : '') +
        '<button type="button" class="dugme gb-sil" data-sil>' + S.esc(t('soru.sil')) + '</button></div></form></li>';
    }).join('');
    if (odak && document.getElementById(odak)) document.getElementById(odak).focus();
  }
  function panelAl() {
    return A.istemci().then(function (c) { return c.from('soru').select('id,takim_no,secilen_takim,ad,konu,kime,soru,gorsel_link,zaman,cevap,cevaplayan,cevap_zaman').order('zaman', { ascending: false }).limit(500); })
      .then(function (r) {
        if (r.error) throw new Error(r.error.message);
        sorular = r.data.filter(function (s) { return !s.cevap; }).concat(r.data.filter(function (s) { return s.cevap; }));
        panelHata = false;
      }).catch(function (e) { panelHata = true; console.warn('[soru] ' + e.message); }).then(function () { metinler(); });
  }
  function panelIslem(id, degisim, mesaj) {
    isleniyor[id] = true; panelMesaj[id] = null; panelCiz();
    A.istemci().then(function (c) {
      return degisim ? c.from('soru').update(degisim, { count: 'exact' }).eq('id', id) : c.from('soru').delete({ count: 'exact' }).eq('id', id);
    }).then(function (r) {
      if (r.error || !r.count) throw new Error(r.error ? r.error.message : 'satır yok');
      delete taslak[id];
      panelMesaj[id] = mesaj;
      if (window.SSS && window.SSS.yenile) window.SSS.yenile();
    }).catch(function (e) { panelMesaj[id] = 'hata'; console.warn('[soru] ' + e.message); })
      .then(function () { isleniyor[id] = false; return panelAl(); });
  }
  function panelKur() {
    var hedef = document.getElementById('cv-liste');
    hedef.addEventListener('input', function (e) {
      var f = e.target.closest('.cv-form'), id = f && Number(f.getAttribute('data-id'));
      if (!f) return;
      taslak[id] = { ad: f.querySelector('input[type=text]').value, cevap: f.querySelector('textarea').value };
    });
    hedef.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target, id = Number(f.getAttribute('data-id')), kim = f.querySelector('input[type=text]').value.trim(), cevap = f.querySelector('textarea').value.trim();
      if (kim.length === 1 || !cevap) { panelMesaj[id] = 'eksik'; panelCiz(); (!cevap ? document.getElementById('cv-m-' + id) : document.getElementById('cv-ad-' + id)).focus(); return; }
      try { localStorage.setItem(AD_DEPO, kim); } catch (er) { /* yok say */ }
      panelIslem(id, { cevap: cevap, cevaplayan: kim || null }, 'tamam');
    });
    hedef.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-kaldir], button[data-sil]');
      if (!b) return;
      var id = Number(b.closest('.cv-form').getAttribute('data-id'));
      if (b.hasAttribute('data-kaldir')) { if (window.confirm(t('soru.kaldir-onay'))) panelIslem(id, { cevap: null, cevaplayan: null }, 'kaldirildi'); return; }
      if (window.confirm(t('soru.sil-onay'))) panelIslem(id, null, null);
    });
    panelAl();
  }

  /* Takım üyelerinin adları ve statüleri (girişli hesaplar okur). Gelmezse ad elle yazılır. */
  function uyeAl() {
    return A.istemci().then(function (c) { return c.from('uyeler').select('takim_no,ad,unvan'); }).then(function (r) {
      if (r.error) throw new Error(r.error.message);
      uyeler = {};
      r.data.forEach(function (u) { (uyeler[u.takim_no] = uyeler[u.takim_no] || []).push(u); });
      Object.keys(uyeler).forEach(function (k) { uyeler[k].sort(function (a, b) { return a.ad.localeCompare(b.ad, 'tr'); }); });
    }).catch(function (e) { console.warn('[soru] ' + e.message); });
  }

  /* Takım: cevaplamadığı jüri sorusu varsa menüde sayı ve sağ altta bağlantı (juri-sorulari.html). */
  var rozetSayi = 0, rozetDugme = null;
  function rozetCiz() {
    document.querySelectorAll('.bas a[href="juri-sorulari.html"]').forEach(function (a) {
      var r = a.nextElementSibling;
      if (!r) { r = document.createElement('b'); r.className = 'nav-rozet'; a.insertAdjacentElement('afterend', r); }
      r.hidden = !rozetSayi; r.textContent = rozetSayi; r.setAttribute('aria-label', t('soru.bekleyen') + ': ' + rozetSayi);
    });
    if (rozetSayi && !rozetDugme && document.body.getAttribute('data-sayfa') !== 'juri-sorulari') {
      rozetDugme = document.createElement('a'); rozetDugme.href = 'juri-sorulari.html'; rozetDugme.className = 'geri-dugme juri-soru-dugme'; document.body.appendChild(rozetDugme);
    }
    if (rozetDugme) { rozetDugme.hidden = !rozetSayi; rozetDugme.textContent = t('jsoru.yeni') + ' (' + rozetSayi + ')'; }
  }
  function rozetAl() {
    A.istemci().then(function (c) { return c.rpc('juri_soru_bekleyen'); }).then(function (r) { if (!r.error) { rozetSayi = Number(r.data) || 0; rozetCiz(); } }).catch(function () { /* bağlantı yok: sayı çıkmaz */ });
  }
  window.JuriSoruRozet = rozetAl;

  function durum() {
    if (!A.oturumVar()) { if (dugme) { dugme.remove(); dugme = null; } return; }
    Promise.all([A.profil(), S.veri('data/teams.json'), uyeAl(), kimeJuriAl()]).then(function (r) {
      if (!r[0] || dugme) return;
      profil = r[0]; adet = r[1].adet;
      if (profil.misafir) return;   // misafir yalnızca görür: soru sormaz, cevaplamaz
      if (profil.rol === 'juri') {
        if (profil.geriOkur && document.getElementById('gl-liste')) listeAl();
        var panel = document.getElementById('cv-liste');
        if (!panel && !profil.tam) return;   // SSS sayfası kapalı
        if (!panel) {   // öbür sayfalarda sağ altta "Gelen sorular" bağlantısı
          dugme = document.createElement('a');
          dugme.href = 'sss.html#cevapla';
          dugme.className = 'geri-dugme';
          document.body.appendChild(dugme);
        }
        if (panel) panelKur(); else panelAl();
        metinler();
        return;
      }
      if (!window.GirisAyar.takimTam) return;   // sorular sayfaları takıma kapalı
      rozetAl();
      setInterval(function () { if (!document.hidden) rozetAl(); }, 60000);
      dugme = document.createElement('button');
      dugme.type = 'button';
      dugme.className = 'geri-dugme';
      dugme.setAttribute('aria-haspopup', 'dialog');
      dugme.addEventListener('click', popAc);
      document.body.appendChild(dugme);
      var kutu = document.querySelector('[data-geri-kutu]');
      if (kutu) {
        document.body.classList.add('gb-kutulu');
        kutuForm = formKur(kutu, 'gk');
        document.getElementById('geri-bildirim').hidden = false;
        document.getElementById('gk-liste').addEventListener('click', benimTikla);
        benimAl();
      }
      var sssKutu = document.querySelector('[data-soru-kutu]');
      if (sssKutu) {
        document.body.classList.add('gb-kutulu');
        formKur(sssKutu, 'gs');
        document.getElementById('soru-sor').hidden = false;
      }
      metinler();
    }).catch(function () { /* bağlantı yok: düğme çıkmaz */ });
  }

  /* Jüri ve takım: her sayfada sağ altta kapanış mesajı bağlantısı (kapanis.html). */
  var mesajBag = null;
  function mesajDugme() {
    if (!A.oturumVar()) { if (mesajBag) { mesajBag.remove(); mesajBag = null; } return; }
    A.profil().then(function (p) {
      if (!p || p.misafir || mesajBag || document.body.getAttribute('data-sayfa') === 'kapanis') return;
      mesajBag = document.createElement('a');
      mesajBag.href = 'kapanis.html'; mesajBag.className = 'geri-dugme mesaj-dugme';
      mesajYazi(); document.body.appendChild(mesajBag);
    }).catch(function () { /* bağlantı yok: düğme çıkmaz */ });
  }
  function mesajYazi() { if (mesajBag) mesajBag.innerHTML = S.ikon('zarf') + '<span>' + S.esc(t('kapanis.dugme')) + '</span>'; }

  I.hazir.then(durum);
  I.hazir.then(mesajDugme);
  document.addEventListener('oturum-degisti', mesajDugme);
  document.addEventListener('dil-degisti', mesajYazi);
  document.addEventListener('oturum-degisti', durum);
  document.addEventListener('dil-degisti', metinler);
})();
