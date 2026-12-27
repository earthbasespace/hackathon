#!/bin/sh
# © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE).
# Telif metninin tek kaynağı: data/site.json → site.telif
# Bu betik şunları o metinden yeniden yazar: LICENSE (depo kökü), kit/LISANS.txt,
# README.md ve kit/README.md içindeki işaretli telif notu. Alt bilgi metni sitede doğrudan site.json'dan okunur.
# kit-zip.sh bunu kendiliğinden çağırır; metni değiştirince yalnızca site.json'u düzenle.
set -eu
cd "$(dirname "$0")/.."
python3 -c '
import json, re
t = json.load(open("data/site.json"))["site"]["telif"]
govde = "Tüm hakları saklıdır.\n\n" + t + "\n"
open("LICENSE", "w").write(govde)
open("kit/LISANS.txt", "w").write(govde)
ilk = t.split(". ")[0] + ". " + t.split(". ")[1].rstrip(".") + "."  # "© 2026 ... Bu eğitim içeriğinin ... yayınlanamaz."
for yol, bag in (("README.md", "[LICENSE](./LICENSE)"), ("kit/README.md", "[LISANS.txt](./LISANS.txt)")):
    s = open(yol).read()
    blok = "<!-- telif: tools/telif-esitle.sh üretir, elle düzenleme -->\n" + ilk + "\nTam metin: " + bag + " (kaynağı `data/site.json` → `telif`).\n<!-- /telif -->"
    s2, n = re.subn(r"<!-- telif:.*?<!-- /telif -->", lambda m: blok, s, flags=re.S)
    if n != 1: raise SystemExit("Telif bloğu bulunamadı: " + yol)
    open(yol, "w").write(s2)
'
echo "Telif metni eşitlendi: LICENSE, kit/LISANS.txt, README.md, kit/README.md"
