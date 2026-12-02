# Site bakımı (Claude Code için)

Bu depo, öğrencilere verilen başlangıç kitini (`kit/`) ve rehber siteyi barındırır.
Bu dosya site bakımıyla ilgilidir; öğrencilerin Claude Code kuralları `kit/5-CLAUDE.md` içindedir.

## Push'tan önce çalıştır
1. `sh tools/stamp-version.sh` — tüm HTML'lerde CSS/JS `?v=` etiketini ve alt bilgideki "Sürüm" yazısını günceller. Atlanırsa tarayıcılar eski JS/CSS'i önbellekten kullanır.
2. `kit/` değiştiyse en son `sh tools/kit-zip.sh` — zip'i yeniden üretir.
3. `python3 -m json.tool` ile `data/*.json` dosyalarını doğrula.

## Notlar
- İçerik `data/*.json` içindedir; sayfalar yalnızca iskelettir.
- Kit ve site çelişirse kit geçerlidir; ikisini birlikte güncelle.
- Örnek oyun ekran görüntüleri (`assets/img/ornek-*.jpg`) yalnızca sitededir, kit'e ve zip'e girmez.
