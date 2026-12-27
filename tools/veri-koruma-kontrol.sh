#!/bin/sh
# © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE).
# Veri koruma kontrolü. Her güncellemeden (push'tan) ÖNCE çalıştır:  sh tools/veri-koruma-kontrol.sh
# Kullanıcı verisini silebilecek ya da görünmez yapabilecek bir değişiklik varsa hata verir (çıkış kodu 1).
set -u
cd "$(dirname "$0")/.."
HATA=0
hata() { echo "HATA: $*"; HATA=1; }
uyari() { echo "UYARI: $*"; }

JS="assets/js"
HTML=$(ls *.html)

# 1) Tarayıcıdaki kayıt anahtarları aynı adla duruyor mu?
for k in yuzey-ilerleme-v1 ayussu-faz-kim ayussu-oturum ayussu-geri ayussu-cevaplayan; do
  grep -rqF "'$k'" "$JS" || hata "localStorage anahtarı kodda yok ya da adı değişmiş: $k"
done
grep -qF "ANAHTAR = 'dil'" "$JS/i18n.js" || hata "localStorage anahtarı kodda yok ya da adı değişmiş: dil"

# 2) Depoyu toptan temizleyen ya da başka depo kullanan kod yok mu?
for d in 'localStorage.clear' 'sessionStorage.clear' 'indexedDB' 'caches.' 'serviceWorker'; do
  if grep -rnF "$d" "$JS" $HTML >/dev/null; then
    hata "yasak kullanım bulundu: $d"
    grep -rnF "$d" "$JS" $HTML | cut -c1-160
  fi
done

# 3) Yeni migration'larda tablo silme, boşaltma, yeniden adlandırma, takım tablolarından satır silme yok mu?
#    Taban: 20261221120000_veri_koruma.sql (bu dosya ve öncesi denetlenmiş kabul edilir).
TABAN=20261221120000
TAKIM_TABLOLARI='takimlar|profiller|takim_faz|faz_bitis|faz_gecmis|teslim_baglanti|teslim_ek|teslim_gecmis|onay_kayit|uyeler|uye_profil|takim_profil|soru|geri_bildirim|juri_puan|takim_ekran|juri_soru_cevap'
for f in supabase/migrations/*.sql; do
  ad=$(basename "$f"); no=${ad%%_*}
  [ "$no" -gt "$TABAN" ] 2>/dev/null || continue
  temiz=$(sed 's/--.*$//' "$f")
  echo "$temiz" | grep -inE 'drop[[:space:]]+table' >/dev/null && hata "$ad: drop table"
  echo "$temiz" | grep -inE '(^|[^_a-z])truncate([^_a-z]|$)' >/dev/null && hata "$ad: truncate"
  echo "$temiz" | grep -inE 'rename' >/dev/null && hata "$ad: rename"
  echo "$temiz" | grep -inE "delete[[:space:]]+from[[:space:]]+(public\.)?($TAKIM_TABLOLARI)([^_a-z]|$)" >/dev/null && hata "$ad: takım tablosundan delete"
  echo "$temiz" | grep -inE "drop[[:space:]]+column" >/dev/null && hata "$ad: drop column"
done

# 4) Teslim alanları: listeden alan çıkarılırsa veri veritabanında durur ama ekrandan kalkar.
for a in simulasyon yedek veri sunum diger1; do
  grep -qE "'$a'|[{ ]$a: t\(" "$JS/teslim.js" || uyari "Teslim ALANLAR listesinden '$a' çıkarılmış: veri duruyor ama ekrandan kalkıyor."
done

if [ "$HATA" -ne 0 ]; then echo "Veri koruma kontrolü BAŞARISIZ."; exit 1; fi
echo "Veri koruma kontrolü tamam."
