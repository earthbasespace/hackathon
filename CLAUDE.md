# Site bakımı (Claude Code için)

Bu depo rehber siteyi barındırır. Öğrencilere verilen başlangıç kiti `_gizli/kapali/uc/dosya/kit/` altındadır (aşağıda: Kapalı içerik).
Bu dosya site bakımıyla ilgilidir; öğrencilerin Claude Code kuralları kitteki `5-CLAUDE.md` içindedir.

## Kullanıcı verisi (kalıcı kural)
Kullanıcı verisini silen, görünmez yapan, anahtar adını değiştiren ya da tabloyu yeniden kuran hiçbir değişiklik yapma.
Her güncellemeden önce `python3 tools/yedek.py` çalıştır, `sh tools/veri-koruma-kontrol.sh` çalıştır; güncellemeden sonra
`python3 tools/yedek.py` ile yeniden yedek al ve `python3 tools/yedek.py --karsilastir` ile satır sayılarını karşılaştır.
Anahtar adı veya veri biçimi değişecekse eski veriyi okuyup yeniye taşıyan kod şart. Gerçek takım hesaplarına yazarak test etme
(yerelde, test hesabıyla ya da geri alınan bir işlem içinde dene). Yedekler `_gizli/yedek/` altındadır ve asla commit edilmez.

## Push'tan önce çalıştır
0. `python3 tools/yedek.py` ve `sh tools/veri-koruma-kontrol.sh` — hata verirse push etme, önce düzelt.
1. `sh tools/stamp-version.sh` — tüm HTML'lerde CSS/JS `?v=` etiketini günceller. Atlanırsa tarayıcılar eski JS/CSS'i önbellekten kullanır.
2. Kapalı içerik değiştiyse `python3 tools/kapali-yukle.py`. (`tools/kit-zip.sh` ve `tools/telif-esitle.sh` kit depodayken geçerliydi; çalıştırma.)
3. `python3 -m json.tool` ile `data/*.json` dosyalarını doğrula.

## Kapalı içerik (27 Aralık 2026'dan beri)
Program, Fazlar, Adımlar, Takım rolleri, Kaynaklar, Vaka analizleri, Referanslar, Prompt'lar, Medya, SSS, Yönerge ve
Değerlendirme sayfalarının metni, verisi, videoları ve `kit/` bu depoda DEĞİLDİR; depoya geri koyma.
- Kaynak dosyalar yalnızca yerelde `_gizli/kapali/` altındadır (`uc/` tam yetkili jüriler, `juri/` bütün jüriler, `ortak/` jüriler ve takımlar: SSS). Bu klasörün başka kopyası Supabase'deki özel `kapali` kovasıdır.
- Değişiklikten sonra `python3 tools/kapali-yukle.py` çalıştır. Sayfa kabuğu yine `tools/kabuk-esitle.py`, açılış `assets/js/kilit.js`.
- Takımların dosya ve link yüklemesi 27 Aralık 2026 21.00'de kapandı (görüntüleme ve jüri sorularına yazılı cevap açık). Açmak: `ozel.takim_kilit_zamani()` → 'infinity' (`20261227220000_takim_yukleme_kapali.sql`).
- Bir sayfayı yeniden açmak: `_gizli/kapali/…/sayfa/<ad>.html` içeriğini sayfadaki `<!-- icerik -->` arasına, verisini `data/` altına, sözlüğünü `i18n/` içine geri koy;
  `kabuk-esitle.py` → `KAPALI`dan ve `kilit.js` → `UC_VERI`/`JURI_VERI`den çıkar.
- 31 Aralık 2026'dan beri Takımlar, Takvim, Kolokyum ve Ödüller herkese açık; iç menüde bütün jüriler de görür (`ic-takimlar`, `ic-takvim`, `ic-kolokyum`, `ic-oduller`; CSS `.hep-juri`).
  Öğrenci adı dışarı çıkmaz: Takımlar'da üye künyesi, takım fotoğrafı ve adların yazdığı "Takım sayfası" görüntüleri yalnızca tam yetkili jüride; Kolokyum'un açık metni `data/kolokyum-acik.json` (konuşmacı öğrencinin adı yok), kapalı hâli `kolokyum.json`.
  Aynı içerikli sayfalar `kabuk-esitle.py` → `AYNI`. Takım verisini kapatmak: `ozel.takim_vitrin_acik()` → false. Sıralama yalnızca 2, 4, 5 ve 12 numaralı jürilerde.
- Ödül kipi (29 Aralık 2026): takımlar ve tam yetkili olmayan jüriler girince iç sayfalardan yalnızca `odul-toreni.html`, `ic-oduller.html` ve `odul-teslim.html` görür (jüriler ayrıca Takımlar, Takvim, Kolokyum); 2, 4, 5 ve 12 numaralı jüriler her şeyi görür
  ve bütün ödül yüklemelerini okur. `giris-ayar.js` → `yalnizOdul`, veritabanı `ozel.yalniz_odul()` (`20261229220000_odul_toreni.sql`). Jürilere eski yetkiyi vermek: ikisini de false yap.
  Takımların eski sayfaları ayrıca `ozel.takim_revize_acik()` → false ile kapalı; her şeyi açmak: `takimTam: true` ve `20261227091000_takim_girisi_kapali.sql` sonundaki not.
  Dosya yüklemesi: `odul-toreni` kovası, dosya başına 50 MB, toplam 800 MB. Ortak jüri hesabı ve misafir donuk (`auth.users.banned_until`).

## Notlar
- İçerik `data/*.json` içindedir; sayfalar yalnızca iskelettir.
- Kit ve site çelişirse kit geçerlidir; ikisini birlikte güncelle.
- Örnek oyun ekran görüntüleri (`assets/img/ornek-*.jpg`) yalnızca sitededir, kit'e ve zip'e girmez.
