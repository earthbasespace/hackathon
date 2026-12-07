#!/usr/bin/env python3
"""Tüm sayfaların ortak kabuğunu (head, üst bölüm, sekme şeridi, alt bölüm, betikler) yeniden yazar.

Derleme adımı değildir: sayfalar düz HTML olarak depoda durur ve doğrudan düzenlenebilir.
Her sayfanın kendi içeriği <!-- icerik --> ... <!-- /icerik --> arasındadır; betik yalnızca onun dışını yazar.
Menüyü ya da alt bilgiyi değiştirince çalıştır, sonra:  sh tools/stamp-version.sh

Kullanım:  python3 tools/kabuk-esitle.py
"""
import os
import re
import sys

KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SITE_TR = "Millî Ay Üssü Hackathon Tasarım Yarışması"
ACIKLAMA_TR = ("Millî Ay Üssü Hackathon Tasarım Yarışması: lisans ve lisansüstü öğrenciler, "
               "NASA verisine dayanan, tarayıcıda çalışan 3D bir Ay üssü simülasyonu tasarlar.")

# id: (katman, grup, TR başlık, ek betikler)
SAYFALAR = {
    "index":                  ("dis", None,          "Ana sayfa", []),
    "hakkinda":               ("dis", None,          "Hakkında", []),
    "juri":                   ("dis", None,          "Jüri ve kadro", []),
    "takimlar":               ("dis", None,          "Takımlar", []),
    "oduller":                ("dis", None,          "Ödüller", []),
    "ic":                     ("ic",  None,          "Merkez", []),
    "gorev":                  ("ic",  "brief",       "Görev", ["ortak.js", "gorev.js"]),
    "nihai-sonuc":            ("ic",  "brief",       "Nihai sonuç", []),
    "degerlendirme":          ("ic",  "brief",       "Değerlendirme", []),
    "teslim":                 ("ic",  "brief",       "Teslim", []),
    "takvim":                 ("ic",  "brief",       "Takvim", ["calendar.js"]),
    "takim-rolleri":          ("ic",  "brief",       "Takım rolleri", []),
    "adimlar":                ("ic",  None,          "Adımlar", []),
    "kaynaklar":              ("ic",  "kaynak",      "Veri ve araçlar", ["ortak.js", "kaynaklar.js"]),
    "vaka-analizleri":        ("ic",  "kaynak",      "Vaka analizleri", []),
    "yol-haritasi":           ("ic",  None,          "Eğitimler", ["ortak.js", "yol-haritasi.js"]),
    "ic-takimlar":            ("ic",  None,          "Takımlar", []),
    "referanslar":            ("ic",  "referans",    "Referanslar", []),
    "referanslar-yazilimlar": ("ic",  "referans",    "Yazılımlar", []),
    "referanslar-ajanslar":   ("ic",  "referans",    "Uzay ajansları", []),
    "referanslar-vaka":       ("ic",  "referans",    "Uzay mimarlığı", []),
}

# Üst menü: (hedef sayfa, i18n anahtarı, TR etiket, grup)
MENU_DIS = [
    ("index", "nav.index", "Ana sayfa", None),
    ("hakkinda", "nav.hakkinda", "Hakkında", None),
    ("juri", "nav.juri", "Jüri", None),
    ("takimlar", "nav.takimlar", "Takımlar", None),
    ("oduller", "nav.oduller", "Ödüller", None),
]
MENU_IC = [
    ("ic", "nav.ic", "Merkez", None),
    ("gorev", "nav.brief", "Brief", "brief"),
    ("adimlar", "nav.adimlar", "Adımlar", None),
    ("kaynaklar", "nav.kaynaklar", "Kaynaklar", "kaynak"),
    ("yol-haritasi", "nav.yol-haritasi", "Eğitimler", None),
    ("ic-takimlar", "nav.ic-takimlar", "Takımlar", None),
    ("referanslar", "nav.referanslar", "Referanslar", "referans"),
]
SEKMELER = {
    "brief": [("gorev", "Görev"), ("nihai-sonuc", "Nihai sonuç"), ("degerlendirme", "Değerlendirme"),
              ("teslim", "Teslim"), ("takvim", "Takvim"), ("takim-rolleri", "Takım rolleri")],
    "kaynak": [("kaynaklar", "Veri ve araçlar"), ("vaka-analizleri", "Vaka analizleri")],
    "referans": [("referanslar", "Özet"), ("referanslar-yazilimlar", "Yazılımlar"),
                 ("referanslar-ajanslar", "Uzay ajansları"), ("referanslar-vaka", "Uzay mimarlığı")],
}
SEKME_ETIKET = {"brief": "Brief", "kaynak": "Kaynaklar", "referans": "Referanslar"}


def li(hedef, anahtar, etiket, aktif, grup_aktif=False, sinif=""):
    cur = ' aria-current="page"' if aktif else ""
    cls = []
    if grup_aktif and not aktif:
        cls.append("grup-aktif")
    if sinif:
        cls.append(sinif)
    c = ' class="%s"' % " ".join(cls) if cls else ""
    return '        <li><a href="%s.html"%s%s data-i18n="%s">%s</a></li>' % (hedef, c, cur, anahtar, etiket)


def ust(sid, katman, grup):
    satir = []
    if katman == "dis":
        for h, k, e, _ in MENU_DIS:
            satir.append(li(h, k, e, h == sid))
        satir.append(li("ic", "nav.giris", "Giriş / Login", False, sinif="nav-giris"))
        logo_href = "index.html"
    else:
        for h, k, e, g in MENU_IC:
            satir.append(li(h, k, e, h == sid, grup_aktif=(g is not None and g == grup)))
        satir.append(li("index", "nav.dis-site", "Herkese açık site", False))
        logo_href = "ic.html"
    return """  <header class="bas">
    <div class="kap bas-ic">
      <a class="logo" href="%s"><img src="assets/img/logo.svg" alt="" width="32" height="32"><span class="logo-ad"><span data-i18n="site.logo">Millî Ay Üssü</span><small data-i18n="site.logo-alt">Hackathon Tasarım Yarışması</small></span></a>
      <nav class="nav" id="ana-menu" aria-label="Ana menü" data-i18n-attr="aria-label:nav.ana">
        <ul class="nav-liste">
%s
        </ul>
      </nav>
      <div class="dil" role="group" aria-label="Dil / Language">
        <button type="button" class="dil-dugme" data-dil="tr" lang="tr" aria-pressed="true">TR</button>
        <button type="button" class="dil-dugme" data-dil="en" lang="en" aria-pressed="false">EN</button>
      </div>
      <button type="button" class="menu-dugme" aria-expanded="false" aria-controls="ana-menu" data-i18n="nav.menu">Menü</button>
    </div>
  </header>
""" % (logo_href, "\n".join(satir))


def serit(sid, grup):
    if not grup:
        return ""
    lis = []
    for h, e in SEKMELER[grup]:
        cur = ' aria-current="page"' if h == sid else ""
        lis.append('        <li><a href="%s.html"%s data-i18n="sekme.%s">%s</a></li>' % (h, cur, h, e))
    return """  <nav class="sekme-serit" aria-label="%s alt sayfaları" data-i18n-attr="aria-label:sekme-grup.%s">
    <div class="kap">
      <ul class="sekme-liste">
%s
      </ul>
    </div>
  </nav>
""" % (SEKME_ETIKET[grup], grup, "\n".join(lis))


def arka(sid):
    if sid == "index":
        return """  <div class="arka arka--sahne">
    <picture>
      <img class="arka-medya" src="assets/img/ay-ussu-1382.webp" srcset="assets/img/ay-ussu-800.webp 800w, assets/img/ay-ussu-1382.webp 1382w" sizes="100vw" width="1382" height="768" alt="Ay yüzeyinde astronotlar, bir gezici araç ve modüler bir Ay üssü; gökyüzünde Dünya." data-i18n-attr="alt:index.gorsel-alt" fetchpriority="high">
    </picture>
  </div>
"""
    return """  <div class="arka" aria-hidden="true">
    <picture>
      <img class="arka-medya" src="assets/img/ay-yuzeyi-1382.webp" srcset="assets/img/ay-yuzeyi-800.webp 800w, assets/img/ay-yuzeyi-1382.webp 1382w" sizes="100vw" width="1384" height="752" alt="">
    </picture>
  </div>
"""


def alt():
    dis = " ".join(
        '<li><a href="%s.html" data-i18n="%s">%s</a></li>' % (h, k, e) for h, k, e, _ in MENU_DIS)
    return """  <footer class="son">
    <div class="kap son-ic">
      <nav aria-label="Alt menü" data-i18n-attr="aria-label:nav.alt">
        <ul class="son-menu">%s <li><a href="ic.html" data-i18n="nav.giris">Giriş / Login</a></li></ul>
      </nav>
      <p data-i18n="alt.metin">Bu site Said Bilal Darıyemez tarafından hazırlanmıştır. Etkinliğin hakları EarthBase (Kanada) ve Mimar Sait Aynacı'ya aittir; Said Bilal Darıyemez konsorsiyum üyesidir. Öğrenci projelerinin hakları sahiplerine aittir; organizatörler projeleri sosyal medya platformlarında sunma hakkını saklı tutar.</p>
      <p data-i18n="alt.kvkk">KVKK aydınlatma metni: Hazırlanıyor.</p>
      <p class="yenile" data-i18n="alt.yenile" data-i18n-html>Güncel görünmüyorsa sayfayı yenile: Windows <kbd>Ctrl+Shift+R</kbd>, Mac <kbd>Cmd+Shift+R</kbd>.</p>
      <p class="soluk surum">Sürüm: {{SURUM}}</p>
    </div>
  </footer>
""" % dis


def sayfa_yaz(sid):
    katman, grup, baslik, ekler = SAYFALAR[sid]
    yol = os.path.join(KOK, sid + ".html")
    eski = open(yol, encoding="utf-8").read() if os.path.exists(yol) else ""
    m = re.search(r"<!-- icerik -->.*?<!-- /icerik -->", eski, re.S)
    if not m:
        sys.exit("İçerik işareti bulunamadı: %s.html" % sid)
    icerik = m.group(0)
    v = re.search(r"\?v=([0-9-]+)", eski)
    v = v.group(1) if v else "0"
    s = re.search(r"Sürüm: ([^<]*)</p>", eski)
    surum = s.group(1) if s else "-"
    tam_baslik = SITE_TR if sid == "index" else "%s · %s" % (baslik, SITE_TR)
    betikler = ["i18n.js", "auth.js", "main.js"] + ekler
    betik_html = "\n".join('  <script src="assets/js/%s?v=%s"></script>' % (b, v) for b in betikler)
    html = """<!DOCTYPE html>
<html lang="tr" class="no-js">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title data-i18n="baslik.%(sid)s">%(tam)s</title>
  <meta name="description" content="%(acik)s" data-i18n-attr="content:meta.aciklama">
  <meta property="og:title" content="%(site)s">
  <meta property="og:description" content="%(acik)s">
  <meta name="color-scheme" content="dark">
  <meta name="theme-color" content="#04070c">
  <link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
  <link rel="preload" href="assets/fonts/saira-latin-standard-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="assets/css/style.css?v=%(v)s">
  <script>document.documentElement.className = 'js';</script>
</head>
<body data-sayfa="%(sid)s" data-katman="%(katman)s">
  <a class="atla" href="#icerik" data-i18n="genel.atla">İçeriğe geç</a>
%(arka)s%(ust)s%(serit)s  <main id="icerik" tabindex="-1">
%(icerik)s
  </main>
%(alt)s%(betik)s
</body>
</html>
""" % {
        "sid": sid, "tam": tam_baslik, "acik": ACIKLAMA_TR, "site": SITE_TR, "v": v, "katman": katman,
        "arka": arka(sid), "ust": ust(sid, katman, grup), "serit": serit(sid, grup), "icerik": icerik,
        "alt": alt().replace("{{SURUM}}", surum), "betik": betik_html,
    }
    open(yol, "w", encoding="utf-8").write(html)


if __name__ == "__main__":
    for sid in SAYFALAR:
        sayfa_yaz(sid)
    print("Kabuk eşitlendi: %d sayfa" % len(SAYFALAR))
