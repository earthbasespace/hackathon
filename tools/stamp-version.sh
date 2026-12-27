#!/bin/sh
# © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE).
# Tüm HTML sayfalarındaki CSS/JS sürüm etiketini (?v=...) şimdiki tarih-saate göre günceller.
# Böylece tarayıcılar eski CSS/JS dosyasını önbellekten kullanmaz.
# Push'tan ÖNCE çalıştır:  sh tools/stamp-version.sh
set -eu
cd "$(dirname "$0")/.."
SURUM=$(date '+%Y%m%d-%H%M')
for f in *.html; do
  # ?v=<herhangi> → ?v=<yeni sürüm> (yalnızca assets/ altındaki css/js bağlantıları)
  perl -pi -e "s#(assets/(?:css|js)/[A-Za-z0-9_-]+\.(?:css|js))(\?v=[^\"]*)?\"#\$1?v=$SURUM\"#g" "$f"
done
echo "Sürüm: v=$SURUM"
grep -c "?v=$SURUM" *.html
