# © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE).
"""Yerel Supabase scriptlerinin ortak parçası. Anahtarlar yalnızca .env.local'den okunur ve hiçbir yere yazdırılmaz."""
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
TAKIMLAR = list(range(1, 12))
KOVA = "takim-sayfalari"               # girişsiz küme
KOVA_GIRIS = "takim-sayfalari-giris"   # girişli küme


def ayarlar():
    yol = os.path.join(KOK, ".env.local")
    if not os.path.exists(yol):
        sys.exit(".env.local yok. README'deki 'Giriş sistemi' bölümüne bak.")
    d = {}
    for satir in open(yol, encoding="utf-8"):
        satir = satir.strip()
        if satir and not satir.startswith("#") and "=" in satir:
            k, v = satir.split("=", 1)
            d[k.strip()] = v.strip().strip('"').strip("'")
    eksik = [k for k in ("SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY", "BASLANGIC_SIFRESI") if not d.get(k)]
    if eksik:
        sys.exit(".env.local içinde boş: " + ", ".join(eksik))
    d["SUPABASE_URL"] = d["SUPABASE_URL"].rstrip("/")
    if not re.match(r"^https://[a-z0-9-]+\.supabase\.co$", d["SUPABASE_URL"]):
        sys.exit("SUPABASE_URL https://<proje>.supabase.co biçiminde olmalı.")
    return d


class Hata(Exception):
    def __init__(self, kod, govde):
        super().__init__("HTTP %s: %s" % (kod, govde[:300]))
        self.kod, self.govde = kod, govde


def istek(ayar, yontem, yol, veri=None, anahtar=None, jeton=None, basliklar=None, ham=None):
    """anahtar verilmezse service key kullanılır. Yanıt JSON ise çözülür."""
    anahtar = anahtar or ayar["SUPABASE_SERVICE_ROLE_KEY"]
    b = {"apikey": anahtar, "Authorization": "Bearer " + (jeton or anahtar)}
    govde = ham
    if veri is not None:
        govde = json.dumps(veri).encode("utf-8")
        b["Content-Type"] = "application/json"
    b.update(basliklar or {})
    r = urllib.request.Request(ayar["SUPABASE_URL"] + yol, data=govde, method=yontem, headers=b)
    try:
        with urllib.request.urlopen(r, timeout=60) as y:
            s = y.read()
    except urllib.error.HTTPError as e:
        raise Hata(e.code, e.read().decode("utf-8", "replace")) from None
    try:
        return json.loads(s) if s else None
    except ValueError:
        return s


def alan_adi():
    """Sahte posta alan adı; tarayıcı kodu ile aynı yerden okunur."""
    s = open(os.path.join(KOK, "assets/js/giris-ayar.js"), encoding="utf-8").read()
    return re.search(r"alan:\s*'([^']+)'", s).group(1)


def hesaplar(ayar):
    liste = [{"id": "earthbase-takim%d" % n, "rol": "takim", "takim_no": n} for n in TAKIMLAR]
    liste.append({"id": "earthbase-bilal", "rol": "takim", "takim_no": 12})   # tanıtım takımı: gerçek takım verisi görmez
    liste.append({"id": "earthbase-juri", "rol": "juri", "takim_no": None})
    liste.append({"id": "earthbase-misafir", "rol": "juri", "takim_no": None, "misafir": True})   # kurumlar için: jüri gibi görür, yazamaz
    if ayar.get("GERI_OKUR_ID"):   # isteğe bağlı: geri bildirimleri okuyan hesap. Kimliği yalnızca .env.local'de durur.
        liste.append({"id": ayar["GERI_OKUR_ID"], "rol": "juri", "takim_no": None, "geri_okur": True})
    return liste


def baslangic(ayar, kimlik):
    return ayar["BASLANGIC_SIFRESI"].replace("{id}", kimlik)


def kullanicilar(ayar):
    """posta -> kullanıcı kimliği"""
    d = istek(ayar, "GET", "/auth/v1/admin/users?per_page=200")
    return {u["email"]: u["id"] for u in d["users"]}
