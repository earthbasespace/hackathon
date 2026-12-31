#!/usr/bin/env python3
# © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE).
"""Tüm sayfaların ortak kabuğunu (head, üst bölüm, sekme şeridi, alt bölüm, betikler) yeniden yazar.

Derleme adımı değildir: sayfalar düz HTML olarak depoda durur ve doğrudan düzenlenebilir.
Her sayfanın kendi içeriği <!-- icerik --> ... <!-- /icerik --> arasındadır; betik yalnızca onun dışını yazar.
Menüyü ya da alt bilgiyi değiştirince çalıştır, sonra:  sh tools/stamp-version.sh

Kullanım:  python3 tools/kabuk-esitle.py
"""
import os
import re
import sys
import json

KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
# Mutlak adresin tek kaynağı: data/site.json → site.site_url (sonu "/" ile biter).
# canonical, og:url, sitemap.xml ve README bağlantısı buradan üretilir.
SITE = json.load(open(os.path.join(KOK, "data", "site.json"), encoding="utf-8"))["site"]
SITE_URL = SITE["site_url"]


def buyuk(m, dil):
    return (m.replace("i", "İ") if dil == "tr" else m).upper()


def isimler(dil):
    """Yarışma adından üretilen sözlük anahtarları. Tek kaynak: data/site.json → site.ad, site.aciklama.
    "EarthBase Hackathon: Milli ..." → ilk parça üst çubukta büyük yazılır; afişte markanın yerinde logo durur."""
    ad = SITE["ad"][dil]
    ilk, alt = re.split(r"\s?: ", ad, maxsplit=1)   # Fransızcada iki noktadan önce boşluk var
    return {
        "site.logo": ilk, "site.logo-alt": alt, "site.kisa-ad": ad,
        "meta.aciklama": "%s. %s" % (ad, SITE["aciklama"][dil]),
        "index.afis1": buyuk(ilk.replace(SITE["marka"], "").strip(), dil), "index.afis2": buyuk(alt, dil).replace("AI APP", "AI\u00a0APP"),
        "index.afis-en": SITE["ad"]["en"].partition(": ")[2].replace("AI APP", "AI\u00a0APP"),
    }


TR = isimler("tr")
SITE_TR, ACIKLAMA_TR = SITE["ad"]["tr"], TR["meta.aciklama"]

# id: (katman, aktif iç menü öğesi, TR başlık, ek betikler)
SAYFALAR = {
    "index":                  ("dis", None,            "Ana sayfa", []),
    "hakkinda":               ("dis", None,            "Hakkında", []),
    "juri":                   ("dis", None,            "Jüri", ["bilgi.js", "alan.js", "juri.js"]),
    "takimlar":               ("dis", None,            "Takımlar", ["takimlar.js"]),
    "siralama":               ("dis", None,            "Sıralama", ["bilgi.js", "alan.js", "siralama.js"]),
    "oduller":                ("dis", None,            "Ödüller", []),
    "kapanis":                ("dis", None,            "Kapanış mesajı", []),
    "giris":                  ("dis", None,            "Giriş", ["giris.js"]),
    "404":                    ("dis", None,            "Sayfa bulunamadı", []),
    "panel":                  ("ic",  None,            "Hesabım", ["panel.js"]),
    "profil":                 ("ic",  None,            "Profil", ["gorsel.js", "sifre.js", "profil-duzen.js", "juri-profil.js"]),
    "ic-juri":                ("ic",  "ic-juri",       "Jüri", ["bilgi.js", "alan.js", "juri.js"]),
    "ic-kapanis":             ("ic",  None,            "Kapanış mesajı", []),   # içeriği kapanis.html ile aynı (oradan alınır)
    "ic-siralama":            ("ic",  "ic-siralama",   "Sıralama", ["bilgi.js", "alan.js", "siralama.js"]),
    "puanlama":               ("ic",  "puanlama",      "Puanlama", ["bilgi.js", "alan.js", "puanlama.js"]),
    "ai-degerlendirme":       ("ic",  "ai-degerlendirme", "AI değerlendirme", ["bilgi.js", "alan.js", "ai-degerlendirme.js"]),
    "puan-tablosu":           ("ic",  "puan-tablosu",  "Puan tablosu", ["bilgi.js", "alan.js", "puan-tablosu.js"]),   # yalnızca juri_yetki.puan_tablosu hesabı
    "ic":                     ("ic",  None,            "Yönerge", ["rehber.js", "juri-yonerge.js"]),
    "gorev":                  ("ic",  "gorev",         "Program", ["ortak.js", "gorev.js"]),
    "kaynaklar":              ("ic",  "kaynaklar",     "Kaynaklar", ["ortak.js", "kaynaklar.js"]),
    "vaka-analizleri":        ("ic",  "kaynaklar",     "Vaka analizleri", []),
    "ic-takimlar":            ("ic",  "ic-takimlar",   "Takımlar", ["takimlar.js"]),
    "adimlar":                ("ic",  "adimlar",       "Adımlar", []),
    "takvim":                 ("dis", None,            "Takvim", ["bilgi.js", "alan.js", "calendar.js", "kolokyum.js"]),
    "kolokyum":               ("dis", None,            "Kolokyum", ["bilgi.js", "alan.js", "kolokyum.js"]),
    "ic-takvim":              ("ic",  "ic-takvim",     "Takvim", ["bilgi.js", "alan.js", "calendar.js", "kolokyum.js"]),
    "ic-kolokyum":            ("ic",  "ic-kolokyum",   "Kolokyum", ["bilgi.js", "alan.js", "kolokyum.js"]),
    "teslim":                 ("ic",  "teslim",        "Teslim", ["bilgi.js", "teslim.js"]),
    "promptlar":              ("ic",  "promptlar",     "Prompt'lar", ["promptlar.js"]),
    "degerlendirme":          ("ic",  "degerlendirme", "Değerlendirme", ["bilgi.js", "alan.js", "degerlendirme.js", "juri.js"]),
    "takim-rolleri":          ("ic",  "takim-rolleri", "Takım rolleri", []),
    "yol-haritasi":           ("ic",  "yol-haritasi",  "Fazlar", ["ortak.js", "yol-haritasi.js", "sss.js"]),
    "referanslar":            ("ic",  "referanslar",   "Referanslar", []),
    "referanslar-yazilimlar": ("ic",  "referanslar",   "Yazılımlar", []),
    "referanslar-ajanslar":   ("ic",  "referanslar",   "Uzay ajansları", []),
    "referanslar-vaka":       ("ic",  "referanslar",   "Uzay mimarlığı", []),
    "medya":                  ("ic",  "medya",         "Medya", ["medya.js"]),
    "sss":                    ("ic",  "sss",           "Sık sorulanlar", ["sss.js"]),
    "juri-sorulari":          ("ic",  "juri-sorulari", "Jüri soruları", ["gorsel.js", "juri-soru.js"]),
    "puant":                  ("ic",  None,            "Puanlama", ["puant.js"]),
    "odul-toreni":            ("ic",  "odul-toreni",   "Ödül töreni program", []),
    "ic-oduller":             ("ic",  "ic-oduller",    "Ödüller", []),
    "odul-teslim":            ("ic",  "odul-teslim",   "Ödül töreni teslim", ["odul.js"]),
}
# İçeriği başka bir sayfayla aynı olanlar: {sayfa: içeriğin alındığı sayfa}
AYNI = {"ic-kapanis": "kapanis", "ic-takvim": "takvim", "ic-kolokyum": "kolokyum", "oduller": "ic-oduller"}
# Arama motorlarına kapalı sayfalar.
NOINDEX = {"giris", "panel", "teslim", "takimlar", "ic-takimlar", "404", "puant", "puanlama", "ai-degerlendirme", "puan-tablosu", "profil", "promptlar", "siralama", "ic-siralama", "ic-juri", "kolokyum", "juri-sorulari", "ic-kapanis", "odul-toreni", "odul-teslim", "ic-oduller", "ic-takvim", "ic-kolokyum"}
# Oturum isteyen sayfalar: head içindeki betik, içerik çizilmeden giriş ekranına yönlendirir.
GIRISLI = {"panel", "teslim", "profil", "ic-takimlar", "ic-takvim", "ic-kolokyum", "siralama", "ic-siralama", "juri-sorulari", "ic-kapanis", "odul-toreni", "odul-teslim", "ic-oduller"}
# Yalnızca jüri: oturum yoksa ipucu vermeden ana sayfaya gider (rol denetimi puant.js, puanlama.js ve veritabanı kurallarında).
JURI_SAYFA = {"puant", "puanlama", "ai-degerlendirme", "puan-tablosu"}
# nihai-sonuc.html artık Program'a (gorev.html#nihai-sonuc) yönlendiren ayrı, kabuksuz bir sayfadır.

# İçeriği depoda olmayan sayfalar (kilit.js, _gizli/kapali/): değer, en az gereken seviye. "uc" = tam yetkili hesaplar, "juri" = bütün jüriler, "ortak" = jüriler ve takımlar.
KAPALI = dict({s: "uc" for s in ("gorev", "yol-haritasi", "adimlar", "takim-rolleri", "kaynaklar", "vaka-analizleri", "referanslar", "referanslar-yazilimlar",
                                 "referanslar-ajanslar", "referanslar-vaka", "promptlar", "medya")}, ic="juri", degerlendirme="juri", sss="ortak")
HEP_JURI = {"ic-takimlar", "ic-takvim", "ic-kolokyum"}   # iç menüde bütün jürilere (ödül kipindekiler dahil); takımlar herkese açık hâlini görür
JURI_ICI = {"siralama", "ic-siralama", "puanlama", "ic-juri"}   # içeriği veritabanından gelir; menüde yalnızca jüriye

# Herkese açık menü: (hedef, i18n anahtarı, TR etiket)
MENU_DIS = [
    ("index", "nav.index", "Ana sayfa"),
    ("hakkinda", "nav.hakkinda", "Hakkında"),
    ("juri", "nav.juri", "Jüri"),
    ("takimlar", "nav.takimlar", "Takımlar"),
    ("takvim", "nav.takvim", "Takvim"),
    ("kolokyum", "nav.kolokyum", "Kolokyum"),
    ("oduller", "nav.oduller", "Ödüller"),
    ("siralama", "nav.siralama", "Sıralama"),   # renkli düğme (li)
]
# İç menü: hepsi eşit seviyede (hocanın Canva haritası)
MENU_IC = [
    ("gorev", "nav.brief", "Program"),
    ("kaynaklar", "nav.kaynaklar", "Kaynaklar"),
    ("adimlar", "nav.adimlar", "Adımlar"),
    ("ic-takvim", "nav.takvim", "Takvim"),
    ("takim-rolleri", "nav.takim-rolleri", "Takım rolleri"),
    ("yol-haritasi", "nav.yol-haritasi", "Fazlar"),
    ("referanslar", "nav.referanslar", "Referanslar"),
    ("medya", "nav.medya", "Medya"),
    ("sss", "nav.sss", "SSS"),
    ("juri-sorulari", "nav.juri-sorulari", "Jüri soruları"),   # jüri takımlara sorar
    ("promptlar", "nav.promptlar", "Prompt'lar"),   # yalnızca giriş yapınca
]
# İç menünün sağındaki renkli düğmeler: giriş sonrası ana sayfadakilerle aynı sıra ve renk (CSS: .ad-*). Üçüncü değer: li sınıfı.
HIZLI = [
    ("teslim", "nav.teslim", "Teslim", "teslim", "yalniz-juri"),
    ("degerlendirme", "nav.degerlendirme", "Değerlendirme", "degerlendirme", ""),
    ("ic-juri", "nav.juri", "Jüri", "juri", ""),   # içeride kalır; herkese açık site juri.html
    ("ic-takimlar", "nav.ic-takimlar", "Takımlar", "takimlar", ""),
    ("puanlama", "nav.puanlama", "Puanlama", "puanlama", "yalniz-juri"),   # yalnızca jüri girişinde
    ("ai-degerlendirme", "nav.ai-degerlendirme", "AI değerlendirme", "ai", "yalniz-ai"),   # yalnızca AI puanlarını giren jüri hesabında
    ("puan-tablosu", "nav.puan-tablosu", "Puan tablosu", "tablo", "yalniz-puan"),   # yalnızca bütün jürilerin puanlarını gören hesapta
    ("ic-siralama", "nav.siralama", "Sıralama", "siralama", ""),
    ("ic-kolokyum", "nav.kolokyum", "Kolokyum", "kolokyum", ""),
    ("odul-toreni", "nav.odul-toreni", "ÖDÜL TÖRENİ PROGRAM", "odul", "oturum-ici"),
    ("ic-oduller", "nav.ic-oduller", "ÖDÜLLER", "odul-oduller", "oturum-ici"),
    ("odul-teslim", "nav.odul-teslim", "ÖDÜL TÖRENİ TESLİM", "odul-teslim", "oturum-ici"),   # takım ve jüri: ödül kipinde yalnızca bu üçü görünür
]
# Referanslar'ın alt sayfaları (yalnız o sayfalarda küçük bir şerit)
REFERANS = [("referanslar", "NASA Space Apps Challenge"), ("referanslar-yazilimlar", "Yazılımlar"),
            ("referanslar-ajanslar", "Uzay ajansları"), ("referanslar-vaka", "Uzay mimarlığı vaka çalışmaları")]

KURUM = next(k for k in json.load(open(os.path.join(KOK, "data", "links.json"), encoding="utf-8"))["kurumlar"] if k["id"] == "earth-base")
# Alt bilgideki ikonlar ve üst çubuktaki simge: data/links.json → earth-base
SOSYAL = [(b["ad"], b["url"], b["ikon"]) for b in KURUM["baglantilar"]] + [("Web", KURUM["url"], "web")]
INSTAGRAM = next(u for _, u, i in SOSYAL if i == "instagram")
HACKATHON_IG = KURUM["hackathon_instagram"]


def logo(hedef):
    """Yarışma logosu (yatay sembol, beyaz) ve ad; ikisi de yarışmanın Instagram hesabını açar (ana sayfaya menüdeki "Ana sayfa" götürür)."""
    return ('<div class="logo"><a class="logo-simge" href="%s" target="_blank" rel="noopener noreferrer" tabindex="-1" aria-hidden="true">'
            '<img src="assets/img/logo-yatay.png" srcset="assets/img/logo-yatay.png 1x, assets/img/logo-yatay-2x.png 2x" alt="" width="58" height="40"></a>'
            '<a class="logo-ad" href="%s" target="_blank" rel="noopener noreferrer"><span data-i18n="site.logo">%s</span><small data-i18n="site.logo-alt">%s</small>'
            '<span class="gizli">Instagram <span data-i18n="genel.yeni-sekme">(yeni sekmede açılır)</span></span></a></div>'
            % (HACKATHON_IG, HACKATHON_IG, TR["site.logo"], TR["site.logo-alt"]))


SIMGE = """  <link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48">
  <link rel="icon" href="assets/img/simge-192.png" type="image/png" sizes="192x192">
  <link rel="icon" href="assets/img/simge-512.png" type="image/png" sizes="512x512">
  <link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png" sizes="180x180">
"""
DIL = """      <div class="dil" role="group" aria-label="Dil / Language / Langue">
        <button type="button" class="dil-dugme" data-dil="tr" lang="tr" aria-pressed="true" aria-label="TR, Türkçe"><img src="assets/img/bayrak-tr.svg" alt="" width="24" height="16"><span>TR</span></button>
        <div class="dil-ca">
          <button type="button" class="dil-dugme" data-dil-ac aria-expanded="false" aria-controls="dil-liste" aria-label="EN/FR, English / Français"><img src="assets/img/bayrak-ca.svg" alt="" width="32" height="16"><span>EN/FR</span></button>
          <div class="dil-liste" id="dil-liste">
            <button type="button" data-dil="en" lang="en" aria-pressed="false">English</button>
            <button type="button" data-dil="fr" lang="fr" aria-pressed="false">Français</button>
          </div>
        </div>
      </div>"""


GIRIS_HTML = '<span lang="tr">Giriş</span> / <span lang="en">Login</span>'


def menu_dugme(hedef):
    return ('<button type="button" class="menu-dugme" aria-expanded="false" aria-controls="%s">'
            '<svg class="ikon" aria-hidden="true" focusable="false"><use href="assets/img/ikonlar.svg#liste"></use></svg>'
            '<span data-i18n="nav.menu">Menü</span></button>' % hedef)


def gorunur(sid):
    """Menü öğesinin li sınıfı: kapalı sayfa yalnızca açabilene görünür."""
    if sid in ("sss", "juri-sorulari"):   # soru sayfaları
        return "yalniz-juri"
    if sid in HEP_JURI:
        return "hep-juri"
    s = KAPALI.get(sid) or ("juri" if sid in JURI_ICI else "")
    return "yalniz-" + s if s else ""


def li(hedef, anahtar, etiket, aktif, sinif=""):
    cur = ' aria-current="page"' if aktif else ""
    c = ' class="%s"' % sinif if sinif else ""
    if anahtar == "nav.promptlar":
        return '        <li class="%s"><a href="%s.html"%s data-i18n="%s">%s</a></li>' % (gorunur(hedef), hedef, cur, anahtar, etiket)
    if anahtar == "nav.giris":   # büyük harfe çevrilince "LOGİN" olmasın: her sözcük kendi dilinde
        return '        <li><a href="%s.html"%s%s data-i18n="%s" data-i18n-html>%s</a></li>' % (hedef, c, cur, anahtar, GIRIS_HTML)
    if hedef == "siralama":
        c = ' class="hizli ad-siralama"'
    g = ' class="%s"' % gorunur(hedef) if gorunur(hedef) else ""
    return '        <li%s><a href="%s.html"%s%s data-i18n="%s">%s</a></li>' % (g, hedef, c, cur, anahtar, etiket)


def hizli_li(aktif):
    return ['        <li%s><a class="hizli ad-%s" href="%s.html"%s data-i18n="%s">%s</a></li>'
            % (' class="%s"' % (s if s in ("yalniz-ai", "yalniz-puan") else gorunur(h) or s) if gorunur(h) or s else "", renk, h, ' aria-current="page"' if h == aktif else "", k, e) for h, k, e, renk, s in HIZLI]


def hesap_li(sid):
    """Oturuma göre görünen öğeler (CSS: .oturum-yok / .oturum-ici, html.oturum-var)."""
    cur = ' aria-current="page"' if sid == "panel" else ""
    return ['        <li class="oturum-yok"><a href="giris.html" class="nav-giris"%s data-i18n="nav.giris" data-i18n-html>%s</a></li>' % (' aria-current="page"' if sid == "giris" else "", GIRIS_HTML),
            '        <li class="oturum-ici"><a class="nav-hesap" href="panel.html"%s data-hesap data-i18n="nav.panel">Hesabım</a></li>' % cur,
            '        <li class="oturum-ici tam-gerek"><a href="profil.html"%s data-profil data-i18n="nav.profil">Profil</a></li>' % (' aria-current="page"' if sid == "profil" else ""),
            '        <li class="oturum-ici"><a href="index.html" data-cikis data-i18n="nav.cikis">Çıkış</a></li>']


def ust(sid, katman, aktif):
    if katman == "dis":
        satir = [li(h, k, e, h == sid) for h, k, e in MENU_DIS]
        satir += hesap_li(sid)
        return """  <header class="bas">
    <div class="kap bas-ic">
      %s
      <nav class="nav" id="ana-menu" aria-label="Ana menü" data-i18n-attr="aria-label:nav.ana">
        <ul class="nav-liste">
%s
        </ul>
      </nav>
%s
      %s
    </div>
  </header>
""" % (logo("index"), "\n".join(satir), DIL, menu_dugme("ana-menu"))
    rehber = '        <li class="yalniz-juri"><a href="ic.html"%s data-i18n="nav.rehber">Yönerge</a></li>' % (' aria-current="page"' if sid == "ic" else "")
    ogeler = [li(h, k, e, h == aktif) for h, k, e in MENU_IC]
    sekmeler = [rehber] + ogeler
    hizli = hizli_li(aktif)
    acilir = (sekmeler + hizli
              + hesap_li(sid) + [li("index", "nav.dis-site", "Herkese açık site", False)])
    return """  <header class="bas bas--ic">
    <div class="kap bas-ic">
      %s
      <div class="ust-baglar">
        <a class="ust-bag" href="index.html" data-i18n="nav.dis-site">Herkese açık site</a>
        <a class="ust-bag oturum-yok" href="giris.html" data-i18n="nav.giris" data-i18n-html>%s</a>
        <a class="ust-bag nav-hesap oturum-ici" href="panel.html"%s data-hesap data-i18n="nav.panel">Hesabım</a>
        <a class="ust-bag oturum-ici tam-gerek" href="profil.html"%s data-profil data-i18n="nav.profil">Profil</a>
        <a class="ust-bag oturum-ici" href="index.html" data-cikis data-i18n="nav.cikis">Çıkış</a>
      </div>
%s
      %s
    </div>
    <nav class="ic-menu" aria-label="İç menü" data-i18n-attr="aria-label:nav.ic-menu">
      <div class="kap">
        <ul class="sekme-liste ic-sekmeler">
%s
        </ul>
        <ul class="ic-hizli">
%s
        </ul>
      </div>
    </nav>
    <nav class="ic-acilir" id="ic-acilir" aria-label="İç menü" data-i18n-attr="aria-label:nav.ic-menu">
      <div class="kap">
        <ul class="nav-liste">
%s
        </ul>
      </div>
    </nav>
  </header>
""" % (logo("ic"), GIRIS_HTML, ' aria-current="page"' if sid == "panel" else "", ' aria-current="page"' if sid == "profil" else "", DIL, menu_dugme("ic-acilir"), "\n".join(sekmeler), "\n".join(hizli), "\n".join(acilir))


def serit(sid, aktif):
    if aktif != "referanslar":
        return ""
    lis = []
    for h, e in REFERANS:
        cur = ' aria-current="page"' if h == sid else ""
        lis.append('        <li><a href="%s.html"%s data-i18n="sekme.%s">%s</a></li>' % (h, cur, h, e))
    return """  <nav class="sekme-serit" aria-label="Referanslar alt sayfaları" data-i18n-attr="aria-label:sekme-grup.referans">
    <div class="kap">
      <ul class="sekme-liste">
%s
      </ul>
    </div>
  </nav>
""" % "\n".join(lis)


def arka(sid):
    if sid in ("index", "panel"):   # açılış ve giriş sonrası ana sayfa aynı görseli kullanır
        return """  <div class="arka arka--sahne">
    <picture>
      <img class="arka-medya" src="assets/img/ay-ussu-1382.webp" srcset="assets/img/ay-ussu-800.webp 800w, assets/img/ay-ussu-1382.webp 1382w" sizes="max(100vw, 195vh)" width="1382" height="768" alt="Ay yüzeyinde astronotlar, bir gezici araç ve modüler bir Ay üssü; gökyüzünde Dünya." data-i18n-attr="alt:index.gorsel-alt" fetchpriority="high">
    </picture>
  </div>
"""
    return """  <div class="arka" aria-hidden="true">
    <picture>
      <img class="arka-medya" src="assets/img/ay-yuzeyi-1382.webp" srcset="assets/img/ay-yuzeyi-800.webp 800w, assets/img/ay-yuzeyi-1382.webp 1382w, assets/img/ay-yuzeyi-2560.webp 2560w" sizes="max(100vw, 195vh)" width="1384" height="752" alt="">
    </picture>
  </div>
"""


def alt():
    ikonlar = "".join(
        '<li><a href="%s" target="_blank" rel="noopener noreferrer"><svg class="ikon" aria-hidden="true" focusable="false"><use href="assets/img/ikonlar.svg#%s"></use></svg>'
        '<span class="gizli">EarthBase %s <span data-i18n="genel.yeni-sekme">(yeni sekmede açılır)</span></span></a></li>' % (u, i, ad) for ad, u, i in SOSYAL)
    return """  <footer class="son">
    <div class="kap son-ic">
      <p class="son-marka"><img src="assets/img/logo-yatay.png" srcset="assets/img/logo-yatay.png 1x, assets/img/logo-yatay-2x.png 2x" alt="" width="46" height="32"><span data-i18n="site.logo">%s</span></p>
      <ul class="son-sosyal">%s</ul>
      <p data-i18n="alt.metin">Etkinliğin hakları EarthBase (Kanada) ve Mimar Sait Aynacı'ya aittir. Öğrenci projelerinin hakları sahiplerine aittir.</p>
    </div>
  </footer>
""" % (TR["site.logo"], ikonlar)


def kapi(sid):
    """Gövdeden önce: oturum sınıfı; girişli sayfada oturum yoksa hemen yönlendir."""
    git = (" else location.replace('giris.html?donus=' + encodeURIComponent('%s.html' + location.hash));" % sid) if sid in GIRISLI else ""
    if sid in JURI_SAYFA:
        git = " else location.replace('index.html');"
    return ("  <script>document.documentElement.className = 'js'; try { if (localStorage.getItem('ayussu-oturum')) "
            "{ var j = sessionStorage.getItem('ayussu-juri') || ''; document.documentElement.className += ' oturum-var' + (j === 'o' ? ' juri-odul' : j ? ' juri-var' : '') + (/a/.test(j) ? ' ai-var' : '') + (/u/.test(j) ? ' uc-var' : '') + (/p/.test(j) ? ' puan-var' : ''); }%s } catch (e) { /* yok say */ }</script>\n" % git)


def taban():
    """404.html her adreste açılır (GitHub Pages): göreli yollar için sitenin kökü; ".html" yazılmamış adres doğru sayfaya gider."""
    yol = "/" + SITE_URL.split("://", 1)[1].partition("/")[2]
    sayfalar = json.dumps([s for s in SAYFALAR if s != "404"] + ["nihai-sonuc"])
    return """  <base href="%s">
  <script>(function () {
    var kok = '%s', yol = location.pathname;
    if (yol.indexOf(kok) !== 0) { kok = '/'; document.querySelector('base').href = kok; }   // yerel sunucu ya da özel alan adı
    var ad = yol.slice(kok.length).toLowerCase().replace(/\\/+$/, '').replace(/\\.html?$/, '');
    var hedef = kok + ad + '.html';
    if (%s.indexOf(ad) >= 0 && hedef !== yol) location.replace(hedef + location.search + location.hash);
  })();</script>
""".replace("\\\\", "\\") % (yol, yol, sayfalar)


def sayfa_yaz(sid):
    katman, grup, baslik, ekler = SAYFALAR[sid]
    yol = os.path.join(KOK, sid + ".html")
    eski = open(yol, encoding="utf-8").read() if os.path.exists(yol) else ""
    kaynak = open(os.path.join(KOK, AYNI[sid] + ".html"), encoding="utf-8").read() if sid in AYNI else eski
    m = re.search(r"<!-- icerik -->.*?<!-- /icerik -->", kaynak, re.S)
    if not m:
        sys.exit("İçerik işareti bulunamadı: %s.html" % sid)
    icerik = m.group(0)
    for k, d in TR.items():   # afişteki ad
        icerik = re.sub(r'(data-i18n="%s">)[^<]*' % re.escape(k), lambda x: x.group(1) + d, icerik)
    v = re.search(r"\?v=([0-9-]+)", eski)
    v = v.group(1) if v else "0"
    tam_baslik = SITE_TR if sid == "index" else "%s · %s" % (baslik, SITE_TR)
    betikler = ["i18n.js", "giris-ayar.js", "auth.js", "kilit.js"] + ([] if sid in KAPALI else ["main.js", "geri-bildirim.js"] + ekler)   # kapalı sayfada gerisini kilit.js yükler
    betik_html = "\n".join('  <script src="assets/js/%s?v=%s"></script>' % (b, v) for b in betikler)
    html = """<!DOCTYPE html>
<html lang="tr" class="no-js">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
%(taban)s  <title data-i18n="baslik.%(sid)s">%(tam)s</title>
  <meta name="description" content="%(acik)s" data-i18n-attr="content:meta.aciklama">
  <meta name="author" content="Said Bilal Darıyemez">
  <meta property="og:title" content="%(tam)s" data-i18n-attr="content:baslik.%(sid)s">
  <meta property="og:description" content="%(acik)s" data-i18n-attr="content:meta.aciklama">
  <meta property="og:type" content="website">
  <meta property="og:image" content="%(site_url)sassets/img/paylasim.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="EarthBase Hackathon">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="%(site_url)sassets/img/paylasim.png">
%(adres)s%(robots)s  <meta name="color-scheme" content="dark">
  <meta name="theme-color" content="#04070c">
%(simge)s  <link rel="preload" href="assets/fonts/saira-latin-standard-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="assets/css/style.css?v=%(v)s">
%(kapi)s</head>
<body data-sayfa="%(sid)s" data-katman="%(katman)s"%(girisli)s>
  <a class="atla" href="%(atla)s" data-i18n="genel.atla">İçeriğe geç</a>
%(arka)s%(ust)s%(serit)s  <main id="icerik" tabindex="-1">
%(icerik)s
  </main>
%(alt)s%(betik)s
</body>
</html>
""" % {
        "sid": sid, "tam": tam_baslik, "site_url": SITE_URL, "taban": taban() if sid == "404" else "", "simge": SIMGE,
        "adres": "" if sid == "404" else '  <meta property="og:url" content="%s">\n  <link rel="canonical" href="%s">\n' % ((SITE_URL + ("" if sid == "index" else sid + ".html"),) * 2),
        "atla": "404.html#icerik" if sid == "404" else "#icerik", "acik": ACIKLAMA_TR, "site": SITE_TR, "v": v, "katman": katman,
        "arka": arka(sid), "ust": ust(sid, katman, grup), "serit": serit(sid, grup), "icerik": icerik,
        "alt": alt(), "betik": betik_html,
        "kapi": kapi(sid),
        "girisli": (" data-giris" if sid in GIRISLI else "") + (' data-kilit="%s" data-betik="%s"' % (KAPALI[sid], " ".join(ekler)) if sid in KAPALI else ""),
        "robots": '  <meta name="robots" content="%s">\n' % ("noindex, noimageindex" if "takimlar.js" in ekler else "noindex") if sid in NOINDEX or sid in KAPALI else "",
    }
    open(yol, "w", encoding="utf-8").write(html)


def site_haritasi():
    """sitemap.xml: arama motorlarına açık sayfalar."""
    adresler = "".join("  <url><loc>%s</loc></url>\n" % (SITE_URL + ("" if s == "index" else s + ".html"))
                       for s in SAYFALAR if s not in NOINDEX and s not in KAPALI)
    with open(os.path.join(KOK, "sitemap.xml"), "w", encoding="utf-8") as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n%s</urlset>\n' % adresler)


def sozlukler():
    """Yarışma adının geçtiği sözlük anahtarları ("baslik.<sayfa>" dahil). İngilizce ve Fransızca sayfa adı kendi sözlüğünde, " · " öncesindedir."""
    for dil in ("tr", "en", "fr"):
        yol = os.path.join(KOK, "i18n", dil + ".json")
        d = json.load(open(yol, encoding="utf-8"))
        d.update(isimler(dil))
        for sid, (_, _, baslik, _) in SAYFALAR.items():
            k, ad = "baslik." + sid, SITE["ad"][dil]
            sayfa = baslik if dil == "tr" else d.get(k, baslik).split(" · ")[0]
            d[k] = ad if sid == "index" else "%s · %s" % (sayfa, ad)
        with open(yol, "w", encoding="utf-8") as f:
            json.dump(d, f, ensure_ascii=False, indent=2)
            f.write("\n")


def yonlendirme():
    """nihai-sonuc.html kabuksuz bir yönlendirme sayfasıdır; yalnızca adı ve simgesi yazılır."""
    yol = os.path.join(KOK, "nihai-sonuc.html")
    s = open(yol, encoding="utf-8").read()
    s = re.sub(r"<title>.*?</title>", "<title>Nihai sonuç · %s</title>" % SITE_TR, s)
    s = re.sub(r'(  <link rel="(icon|apple-touch-icon)"[^\n]*\n)+', SIMGE, s)
    open(yol, "w", encoding="utf-8").write(s)


def benioku():
    """README.md içindeki yarışma adı ve site bağlantısı."""
    yol = os.path.join(KOK, "README.md")
    eski = open(yol, encoding="utf-8").read()
    yeni, n = re.subn(r"(<!-- site-adresi -->).*?(<!-- /site-adresi -->)", r"\g<1>[%s](%s)\g<2>" % (SITE_URL, SITE_URL), eski)
    if n != 1:
        sys.exit("README.md: site-adresi işareti bulunamadı")
    yeni, n = re.subn(r"(<!-- site-adi -->).*?(<!-- /site-adi -->)", lambda m: "%s\n# %s\n\n*%s*\n%s" % (m.group(1), SITE_TR, SITE["ad"]["en"], m.group(2)), yeni, flags=re.S)
    if n != 1:
        sys.exit("README.md: site-adi işareti bulunamadı")
    open(yol, "w", encoding="utf-8").write(yeni)


if __name__ == "__main__":
    for sid in SAYFALAR:
        sayfa_yaz(sid)
    sozlukler()
    yonlendirme()
    site_haritasi()
    benioku()
    print("Kabuk eşitlendi: %d sayfa" % len(SAYFALAR))
