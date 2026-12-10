#!/usr/bin/env python3
"""Erişim kurallarını gerçek anon anahtar ve gerçek oturumlarla sınar. Yazdıklarını geri alır.
Hesaplar hâlâ başlangıç şifresindeyken çalıştır.

Kullanım:  python3 scripts/rls-test.py
"""
import secrets
import sys

from ortak import KOVA, Hata, alan_adi, ayarlar, baslangic, istek

ayar = ayarlar()
ANON = ayar["SUPABASE_ANON_KEY"]
hata = 0


def denetle(ad, tamam):
    global hata
    hata += 0 if tamam else 1
    print(("GECTI  " if tamam else "KALDI  ") + ad)


def oturum(kimlik):
    return istek(ayar, "POST", "/auth/v1/token?grant_type=password",
                 {"email": "%s@%s" % (kimlik, alan_adi()), "password": baslangic(ayar, kimlik)}, anahtar=ANON)["access_token"]


def cagir(jeton, yontem, yol, veri=None):
    """Satır listesi; reddedilirse HTTP kodu döner."""
    try:
        return istek(ayar, yontem, yol, veri, anahtar=ANON, jeton=jeton, basliklar={"Prefer": "return=representation"})
    except Hata as e:
        return e.kod


T, F = "/rest/v1/teslim_baglanti", "/rest/v1/takim_faz"
t1, juri = oturum("earthbase-takim1"), oturum("earthbase-juri")
onceki = istek(ayar, "GET", T + "?takim_no=eq.1&alan=eq.diger2&select=url,guncelleme")[0]
son_id = (istek(ayar, "GET", "/rest/v1/teslim_gecmis?select=id&order=id.desc&limit=1") or [{"id": 0}])[0]["id"]

r = cagir(t1, "GET", T + "?select=takim_no")
denetle("takım 1 yalnızca kendi 7 satırını okur", len(r) == 7 and all(x["takim_no"] == 1 for x in r))
denetle("takım 1, takım 2 satırını okuyamaz", cagir(t1, "GET", T + "?takim_no=eq.2") == [])
denetle("takım 1, takım 2 satırını yazamaz", cagir(t1, "PATCH", T + "?takim_no=eq.2&alan=eq.sunum", {"url": "https://example.com/x"}) == [])
denetle("takım 1, takım 2 fazını yazamaz", cagir(t1, "PATCH", F + "?takim_no=eq.2", {"faz": 1}) == [])
r = cagir(t1, "PATCH", T + "?takim_no=eq.1&alan=eq.diger2", {"url": "https://example.com/rls-test"})
denetle("takım 1 kendi satırını yazar, tarih düşer", isinstance(r, list) and len(r) == 1 and bool(r[0]["guncelleme"]))
denetle("https olmayan bağlantı reddedilir", cagir(t1, "PATCH", T + "?takim_no=eq.1&alan=eq.diger2", {"url": "javascript:alert(1)"}) == 400)
r = cagir(t1, "GET", "/rest/v1/teslim_gecmis?id=gt.%d" % son_id)
denetle("değişiklik geçmişe düşer", len(r) == 1 and r[0]["yeni_url"] == "https://example.com/rls-test")
denetle("takım silemez", cagir(t1, "DELETE", T + "?takim_no=eq.1&alan=eq.diger2") in (401, 403))
denetle("takım rolünü değiştiremez", cagir(t1, "PATCH", "/rest/v1/profiller?takim_no=eq.1", {"rol": "juri", "takim_no": None}) in (401, 403))
denetle("jüri 11 takımın hepsini okur", len(cagir(juri, "GET", T + "?select=takim_no")) == 77)
denetle("jüri bağlantı yazamaz", cagir(juri, "PATCH", T + "?takim_no=eq.1&alan=eq.sunum", {"url": "https://example.com/x"}) == [])
denetle("jüri faz yazamaz", cagir(juri, "PATCH", F + "?takim_no=eq.1", {"faz": 1}) == [])
denetle("girişsiz teslim verisi okuyamaz", cagir(ANON, "GET", T) in (401, 403))
denetle("girişsiz profil okuyamaz", cagir(ANON, "GET", "/rest/v1/profiller") in (401, 403))
IMZA = "/storage/v1/object/sign/%s/sayfa-01.jpg" % KOVA
denetle("girişli kullanıcı sayfa için imzalı bağlantı alır", isinstance(cagir(t1, "POST", IMZA, {"expiresIn": 60}), dict))
denetle("girişsiz kullanıcı alamaz", isinstance(cagir(ANON, "POST", IMZA, {"expiresIn": 60}), int))
denetle("kova herkese açık adresten okunamaz", isinstance(cagir(ANON, "GET", "/storage/v1/object/public/%s/sayfa-01.jpg" % KOVA), int))

# Yeni kayıt açık kalsa bile: profili olmayan bir hesap hiçbir şey görmemeli. Geçici hesap açılır ve silinir.
gecici = "rls-test-%s" % secrets.token_hex(4)
sifre = secrets.token_urlsafe(16)
uid = istek(ayar, "POST", "/auth/v1/admin/users", {"email": "%s@%s" % (gecici, alan_adi()), "password": sifre, "email_confirm": True})["id"]
try:
    j = istek(ayar, "POST", "/auth/v1/token?grant_type=password", {"email": "%s@%s" % (gecici, alan_adi()), "password": sifre}, anahtar=ANON)["access_token"]
    denetle("profilsiz hesap teslim verisi, takım adı ve geçmiş göremez",
            all(cagir(j, "GET", "/rest/v1/" + x) == [] for x in ("teslim_baglanti", "takim_faz", "takimlar", "teslim_gecmis", "profiller")))
    denetle("profilsiz hesap takım sayfasını açamaz", isinstance(cagir(j, "POST", IMZA, {"expiresIn": 60}), int))
    denetle("profilsiz hesap kendine profil açamaz", cagir(j, "POST", "/rest/v1/profiller", {"kullanici_id": uid, "rol": "juri"}) in (401, 403))
finally:
    istek(ayar, "DELETE", "/auth/v1/admin/users/" + uid)

denetle("yeni kayıt (sign up) kapalı", istek(ayar, "GET", "/auth/v1/settings", anahtar=ANON)["disable_signup"] is True)

# Geri al: bağlantı eski hâline, testin geçmiş satırları silinir.
istek(ayar, "PATCH", T + "?takim_no=eq.1&alan=eq.diger2", {"url": onceki["url"]})
istek(ayar, "DELETE", "/rest/v1/teslim_gecmis?takim_no=eq.1&alan=eq.diger2&id=gt.%d" % son_id)
istek(ayar, "PATCH", T + "?takim_no=eq.1&alan=eq.diger2", {"guncelleme": onceki["guncelleme"]})
sys.exit("%d test kaldı" % hata if hata else 0)
