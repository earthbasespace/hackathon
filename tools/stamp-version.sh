#!/bin/sh
# Tüm HTML sayfalarındaki CSS/JS sürüm etiketini (?v=...) ve alt bilgideki
# "Sürüm: ..." yazısını şimdiki tarih-saate göre günceller.
# Böylece tarayıcılar eski CSS/JS dosyasını önbellekten kullanmaz.
# Push'tan ÖNCE çalıştır:  sh tools/stamp-version.sh
set -eu
cd "$(dirname "$0")/.."
SURUM=$(date '+%Y%m%d-%H%M')
GORUNEN=$(date '+%Y-%m-%d %H:%M')
for f in *.html; do
  # ?v=<herhangi> → ?v=<yeni sürüm> (yalnızca assets/ altındaki css/js bağlantıları)
  perl -pi -e "s#(assets/(?:css|js)/[A-Za-z0-9_-]+\.(?:css|js))(\?v=[^\"]*)?\"#\$1?v=$SURUM\"#g" "$f"
  perl -pi -e "s#(<p class=\"soluk surum\">)Sürüm: [^<]*(</p>)#\${1}Sürüm: $GORUNEN\$2#" "$f"
done
echo "Sürüm: $GORUNEN (v=$SURUM)"
grep -c "?v=$SURUM" *.html
