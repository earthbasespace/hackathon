#!/bin/sh
# Telif metninin tek kaynağı: data/site.json → site.telif
# Bu betik LICENSE (depo kökü) ve kit/LISANS.txt dosyalarını o metinden yeniden yazar.
# kit-zip.sh bunu kendiliğinden çağırır; metni değiştirince yalnızca site.json'u düzenle.
set -eu
cd "$(dirname "$0")/.."
python3 -c '
import json
t = json.load(open("data/site.json"))["site"]["telif"]
govde = "Tüm hakları saklıdır.\n\n" + t + "\n"
open("LICENSE", "w").write(govde)
open("kit/LISANS.txt", "w").write(govde)
'
echo "Telif metni eşitlendi: LICENSE, kit/LISANS.txt"
