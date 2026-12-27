#!/bin/sh
# © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE).
# Başlangıç kitini tek pakete çevirir: kit/baslangic-kiti.zip
# kit/ içindeki .md dosyaları değişince çalıştır:  sh tools/kit-zip.sh
# Zip içinde beş kit dosyası ve LISANS.txt bulunur (klasör yok).
# LISANS.txt, data/site.json içindeki "telif" metninden üretilir (tools/telif-esitle.sh).
set -eu
sh "$(dirname "$0")/telif-esitle.sh"
cd "$(dirname "$0")/../kit"
DOSYALAR="1-DANISMAN-TALIMATI.md 2-GOREV-VE-CEKIRDEK.md 3-FAZLAR.md 4-VERI-KAYNAKLARI.md 5-CLAUDE.md LISANS.txt"
for f in $DOSYALAR; do
  [ -f "$f" ] || { echo "Eksik dosya: kit/$f" >&2; exit 1; }
done
rm -f baslangic-kiti.zip
# -X: ek dosya özniteliklerini koyma, -j: klasör yolu olmadan
zip -X -j -q baslangic-kiti.zip $DOSYALAR
echo "Hazır: kit/baslangic-kiti.zip"
unzip -l baslangic-kiti.zip
