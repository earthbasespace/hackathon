# Site bakımı (Claude Code için)

Bu depo, öğrencilere verilen başlangıç kitini (`kit/`) ve rehber siteyi barındırır.
Bu dosya site bakımıyla ilgilidir; öğrencilerin Claude Code kuralları `kit/5-CLAUDE.md` içindedir.

## Kullanıcı verisi (kalıcı kural)
Kullanıcı verisini silen, görünmez yapan, anahtar adını değiştiren ya da tabloyu yeniden kuran hiçbir değişiklik yapma.
Her güncellemeden önce `python3 tools/yedek.py` çalıştır, `sh tools/veri-koruma-kontrol.sh` çalıştır; güncellemeden sonra
`python3 tools/yedek.py` ile yeniden yedek al ve `python3 tools/yedek.py --karsilastir` ile satır sayılarını karşılaştır.
Anahtar adı veya veri biçimi değişecekse eski veriyi okuyup yeniye taşıyan kod şart. Gerçek takım hesaplarına yazarak test etme
(yerelde, test hesabıyla ya da geri alınan bir işlem içinde dene). Yedekler `_gizli/yedek/` altındadır ve asla commit edilmez.

## Push'tan önce çalıştır
0. `python3 tools/yedek.py` ve `sh tools/veri-koruma-kontrol.sh` — hata verirse push etme, önce düzelt.
1. `sh tools/stamp-version.sh` — tüm HTML'lerde CSS/JS `?v=` etiketini günceller. Atlanırsa tarayıcılar eski JS/CSS'i önbellekten kullanır.
2. `kit/` değiştiyse en son `sh tools/kit-zip.sh` — zip'i yeniden üretir.
3. `python3 -m json.tool` ile `data/*.json` dosyalarını doğrula.

## Notlar
- İçerik `data/*.json` içindedir; sayfalar yalnızca iskelettir.
- Kit ve site çelişirse kit geçerlidir; ikisini birlikte güncelle.
- Örnek oyun ekran görüntüleri (`assets/img/ornek-*.jpg`) yalnızca sitededir, kit'e ve zip'e girmez.
