<!-- site-adi -->
# EarthBase Hackathon: Milli Ay Üssü AI APP Tasarımı Yarışması

*EarthBase Hackathon: National Lunar Base AI APP Design Challenge*
<!-- /site-adi -->

<!-- telif: tools/telif-esitle.sh üretir, elle düzenleme -->
© 2026 Said Bilal Darıyemez. Bu eğitim içeriğinin (videolar, yol haritası, başlangıç kiti ve site) telif hakkı Said Bilal Darıyemez'e aittir; izinsiz kopyalanamaz, çoğaltılamaz, yeniden yayınlanamaz.
Tam metin: [LICENSE](./LICENSE) (kaynağı `data/site.json` → `telif`).
<!-- /telif -->

**Siteyi aç:** <!-- site-adresi -->[https://earthbasespace.github.io/hackathon/](https://earthbasespace.github.io/hackathon/)<!-- /site-adresi -->

Lisans ve lisansüstü öğrencilerin NASA verisine dayanan, tarayıcıda çalışan 3D bir Ay üssü simülasyonu tasarladığı yarışmanın statik sitesi. TR/EN.

## Yapı

> 27 Aralık 2026'dan beri iç sayfaların içeriği, verileri, videoları ve başlangıç kiti bu depoda değildir; ikinci bir karara kadar kapalıdır. Aşağıdaki listede geçen bu dosyalar özel depolamadadır (`CLAUDE.md` → Kapalı içerik).

- Herkese açık: `index.html`, `hakkinda.html`, `juri.html`, `takimlar.html`, `oduller.html`, `giris.html`
- İç katman (`ic.html` ana sayfa), menü sırası: Brief (`gorev`), Kaynaklar (`kaynaklar`, `vaka-analizleri`), Takımlar (`ic-takimlar`), `adimlar`, `takvim`, `degerlendirme`, `takim-rolleri`, Eğitimler (`yol-haritasi`), Referanslar (`referanslar`, `referanslar-yazilimlar`, `referanslar-ajanslar`, `referanslar-vaka`), Teslim (`teslim`, girişli). `nihai-sonuc.html` Brief'e yönlendirir.
- `assets/css/style.css`, `assets/js/` (`i18n.js`, `main.js`, `auth.js`, `calendar.js`, `takimlar.js`, `teslim.js`; eski sayfa betikleri `ortak.js`, `gorev.js`, `kaynaklar.js`, `yol-haritasi.js`)
- `i18n/tr.json`, `i18n/en.json` — sözlükler; HTML'de `data-i18n="anahtar"`
- `data/` — `site.json` (görev metni, telif), `phases.json` (fazlar), `kaynaklar.json`, `events.json` (takvimin tek kaynağı: Takvim, Brief tablosu, "Durumun" kartları), `teams.json`, `people.json`, `links.json` (kurumlar)
- `assets/fonts/` — Saira ve Inter (SIL OFL), yerelde barındırılır
- `data/onaylar.json` — giriş ekranındaki üç onayın pop-up metinleri (şimdilik "Belirlenecek.")
- `404.html` — bulunamayan adresler; `.html` yazılmamış adresi doğru sayfaya yönlendirir
- `assets/img/earthbase-*`, `favicon.ico`, `simge-*.png`, `apple-touch-icon.png` — EarthBase logosu ve simgeler
- `kit/` — başlangıç kiti (5 dosya + `baslangic-kiti.zip`)

## Yarışma adı

Tek kaynağı `data/site.json` → `site.ad` (TR/EN). Ad değişirse yalnızca bu değeri güncelle, sonra `python3 tools/kabuk-esitle.py`, `python3 tools/i18n-esitle.py` ve `sh tools/stamp-version.sh` çalıştır.
Sekme başlıkları, `og:title`, afiş, üst çubuk, sözlükler, takvim kayıtları ve bu dosyanın başlığı buradan üretilir. ":" işaretinden önceki parça üst çubukta büyük yazılır. Afişte baştaki `site.marka` yazılmaz; onun yerinde EarthBase logosu durur.

## Adres ve alan adı

Site hiçbir yola bağlı değildir: tüm bağlantılar, görseller, fontlar, CSS, JS, `data/` ve `i18n/` yolları görelidir.
Bu yüzden repo adı değişse de, özel alan adı gelse de aynen çalışır. Takvim `.ics` ve Google Takvim kayıtlarındaki bağlantı, sayfanın o an açık olduğu adresten üretilir.

Mutlak adres yalnızca canonical, `og:url`, `sitemap.xml` ve bu dosyanın başındaki bağlantıda gerekir. Tek kaynağı `data/site.json` → `site.site_url` değeridir (sonu `/` ile biter); ötekileri `tools/kabuk-esitle.py` üretir.
Adres değişirse yalnızca bu değeri güncelle, sonra `python3 tools/kabuk-esitle.py` ve `sh tools/stamp-version.sh` çalıştır.

**Repo adı değişirse:** GitHub Pages adresi de değişir ve eski adres yönlendirilmez; `site_url` değerini güncelle, paylaşılmış bağlantıları duyur.
Yerel klonlarda uzak adresi yeni adla güncelle (`git remote set-url <uzak> <yeni adres>`).
Özel alan adı gelirse: Settings → Pages → Custom domain; ardından `site_url` değerini yeni adresle değiştir.

## Giriş sistemi

Site statiktir; tarayıcı doğrudan Supabase'e bağlanır. Veriyi sayfadaki kod değil, veritabanı kuralları (RLS) ve özel Storage kovası korur.

- **Hesaplar:** 11 takım hesabı ve bir jüri / organizatör hesabı. Yeni kayıt kapalıdır. Şifre listesi repoda tutulmaz.
- **Sayfalar:** `giris.html` (giriş ve üç zorunlu onay), `panel.html` (Hesabım: rol ve kısayollar), `profil.html` (profil düzenleme, şifre), `teslim.html` (takım: kendi bağlantıları, fazı ve bütün takımların bağlantısız durum tablosu; jüri: bütün bağlantılar). Girişten sonra `ic.html`, ya da `?donus=` ile gelinen site içi sayfa açılır.
- **Takım sayfaları iki kümedir:** `takimlar.html` herkese açık kümeyi (`takim-sayfalari`) gösterir. `ic-takimlar.html` oturum varsa girişli kümeyi (`takim-sayfalari-giris`: gerekçeler ve notlar), yoksa açık kümeyi gösterir. İki kova da özeldir; iki sayfa da arama motorlarına kapalıdır.
- **Onaylar:** her başarılı girişte `onay_kayit` tablosuna yeni satır düşer. Jüri hesabı okur.
- **Geri bildirim:** girişli hesaplar takımını ve adını yazarak gönderir (`geri_bildirim` tablosu). Yalnızca profilinde `geri_okur` işareti olan hesap okur; liste o hesabın ana sayfasında çıkar. Hesabın kimliği repoda yazmaz (`.env.local` → `GERI_OKUR_ID`, isteğe bağlı); şifresi `sifre-sifirla.py geri` ile sıfırlanır.
- **Kendi geri bildirimleri:** her hesap ana sayfada kendi gönderdiklerini görür, düzenler ve siler; başka hesabınkini göremez.
- **Hesap adı:** girişliyken üst çubukta "Hesabım" yerine hesabın adı (Takım N, Jüri) yazar; `profiller.gorunen_ad` doluysa o yazılır (yalnızca service_role koyar).
- **Medya:** paylaşım için fotoğraflar `assets/medya/` içine konur ve `data/medya.json` → `ogeler` listesine `{"dosya": "assets/medya/ad.jpg", "baslik": {"tr": "...", "en": "..."}}` olarak eklenir; liste boşken sayfada kısa bir not görünür.
- **Ad listesi:** geri bildirimde takım seçilince ad, o takımın listesinden seçilir (`uyeler` tablosu; yalnızca girişli hesaplar okur). Adlar repoya girmez; tabloyu `python3 scripts/uye-yukle.py TAKIM_LISTESI_PDF --yukle` doldurur. Jüri / organizatör adını yazar.
- **Giriş sekmeleri:** takım hesabı yalnızca Katılımcı, jüri hesabı yalnızca Jüri / Organizatör sekmesinden girer. Katılımcıdan üç, jüriden iki onay (KVKK ve kurallar) istenir.
- **Bilgilendirme rehberi:** girişten sonra ana sayfada (`rehber` kovası, `assets/js/rehber.js`). PDF siteye konmaz, sayfaları görüntü olarak açılır; indirme düğmesi yoktur. Yenilemek için: `python3 scripts/rehber-yukle.py PDF_YOLU --yukle`.
- **Kişisel jüri hesapları:** `python3 tools/juri-hesap-olustur.py` açar (liste `_gizli/juri-kaynak.json`, repoda değildir). Puanlama alanları `juri_yetki` tablosundadır.
- **Puanlama:** `puanlama.html`, kriterler `data/kriterler.json` (A–E, 1–5). Puanlar `juri_kriter_puan` tablosunda; her jüri yalnızca kendi puanını okur ve yazar. Toplamlar yalnızca jüriye açık `juri_toplam()` ile gelir (kriter başına ortalama; A + B + C). Ortak jüri hesabının ilk tablosu `puant.html` ve `juri_puan` olduğu gibi durur. İzin sınaması: `scripts/juri-rls-test.sql` (kendini geri alır).
- **Jüri profili:** `profil.html` → `juri_profil`; herkese açık `juri.html` ve `degerlendirme.html` aynı kayıttan çizilir. Hesap adları gibi alanlar repoda değildir.
- **Teslim alanları:** Teslim Paketi (AI APP, Gameplay, Showreel, Pitch Deck, Sunum) ve Yükle (Veri, Kurallar, Konsept, Gün sonu AI raporu). AI APP = `simulasyon`, Gameplay = `yedek`; yeni beş alan `teslim_ek` tablosunda. Listeden çıkan eski alanlarda kayıt varsa "Önceki alan" olarak görünür kalır.
- **Takım logosu:** `takim_profil.logo` (dosya `profil-foto` kovasında takımın klasöründe); Profil sayfasından yüklenir, üst menüde takım adının yanında görünür.
- **Giriş sonrası ana sayfa:** `panel.html`; arka planı açılış sayfasıyla aynı görseldir.
- **Prompt'lar:** `promptlar.html`, metinler `data/promptlar.json`; giriş yapan herkes görür.
- **Sıralama:** `siralama.html` (herkese açık) ve `ic-siralama.html`; jüri girişinde jüri toplamı ve A–E sekmeleri eklenir.
- **Kod:** `assets/js/giris-ayar.js` (proje adresi ve herkese açık anahtar), `auth.js`, `giris.js`, `panel.js`, `teslim.js`, `takimlar.js`, `geri-bildirim.js`, `rehber.js`.
- **Veritabanı:** `supabase/migrations/`. Bağlantı silinmez, boşaltılır; her değişiklik `teslim_gecmis` tablosuna düşer.
- **Takım sayfalarını yeniden girişe bağlamak:** Supabase SQL Editor'da `drop policy takim_sayfalari_girissiz_oku on storage.objects;` çalıştır. Kova her zaman özeldir; görüntüler kısa süreli imzalı bağlantıyla açılır.
- **Yerel scriptler** `.env.local` ister (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `BASLANGIC_SIFRESI`). Bu dosya ve `_gizli/` repoda yoktur. Yeni biçim anahtarlar kullanılır: `SUPABASE_ANON_KEY` = publishable (`sb_publishable_…`), `SUPABASE_SERVICE_ROLE_KEY` = secret.
- **Supabase ayarı:** "Allow new users to sign up" kapalı, "Confirm email" açık olmalı (hesapları script onaylı açar; kapatılırsa kullanıcı ID'sini değiştirebilir).

```bash
python3 scripts/hesap-olustur.py                                # 12 hesabı açar; tekrar çalıştırılabilir
python3 scripts/sifre-sifirla.py 4                              # takım 4'ün şifresini başlangıca döndürür (ya da: juri)
python3 scripts/takim-sayfalari-yukle.py PDF_YOLU               # iki kümeyi üretir, _gizli/takim-onizleme/ içine yazar (PyMuPDF gerekir)
python3 scripts/takim-sayfalari-yukle.py PDF_YOLU --yukle       # önizleme denetlendikten sonra yükler
python3 scripts/rls-test.py                                     # erişim kurallarını geçici hesaplarla sınar; takım verisine yazmaz
```

## Dış bağımlılıklar

- `supabase-js` 2.120.0 (giriş, teslim verisi ve özel dosyalar için): jsDelivr CDN, sabit sürüm ve bütünlük özetiyle (SRI) `assets/js/giris-ayar.js` içinde. Yalnızca giriş yaparken ya da oturum varken yüklenir. Sürüm değişirse `ozet` de değişmelidir.
- Örnek oyun Tarla Nöbeti (`oyunlar/tarla-nobeti/index.html`) internet ister: three.js'i CDN'den, veriyi NASA POWER, NASA GIBS ve Open-Meteo'dan çeker. Ay Üssü Komutanı önizleme videosu `assets/video/ay-ussu-komutani.mp4` (yaklaşık 8,7 MB), posteri `assets/img/ornek-ay-ussu-komutani-poster.jpg`.
- Kaynaklar > Esin kaynağı: Possible One ve Surviving Mars: Relaunched kartlarının görseli YouTube video küçük resmidir (`img.youtube.com`, dış bağlantı; mağaza görselleri kopyalanmaz). Possible One pop-up tablosu (`data/possible-one.json`) YouTube'a dakikalı bağlantı verir. İndirilebilir derlemeler (Perplexity, İngilizce): `assets/dosyalar/`.

## Araçlar

```bash
python3 tools/kabuk-esitle.py   # menü/alt bilgi değişince: tüm sayfaların kabuğunu yeniden yazar
python3 tools/i18n-esitle.py    # tr.json'u sayfalardan günceller, eksik TR/EN anahtarlarını listeler
```

## Yayından önce (push'tan önce çalıştır)

```bash
sh tools/stamp-version.sh   # CSS/JS ?v= etiketini günceller
sh tools/kit-zip.sh         # kit/ değiştiyse zip'i yeniden üretir (en son)
```

`stamp-version.sh` çalıştırılmazsa tarayıcılar eski CSS/JS dosyasını önbellekten kullanabilir; sayfa yeni veriyle eski kodu birleştirip bozuk görünür. `data/*.json` zaten her açılışta taze çekilir (`cache: 'no-cache'`).

## Yerelde çalıştırma

Veriler `fetch` ile yüklendiği için dosyayı doğrudan açmak yerine bir sunucu kullan:

```bash
python3 -m http.server 8000
```

Sonra `http://localhost:8000` adresini aç.

Build adımı, framework ya da dış font yoktur (CDN: yalnızca yukarıdaki dış bağımlılıklar). Tüm bağlantılar göreli olduğundan site başka bir hesaba/adrese taşınabilir.
