# Millî Ay Üssü Hackathon Tasarım Yarışması

*National Lunar Base Design Challenge*

<!-- telif: tools/telif-esitle.sh üretir, elle düzenleme -->
© 2026 Said Bilal Darıyemez. Bu eğitim içeriğinin (videolar, yol haritası, başlangıç kiti ve site) telif hakkı Said Bilal Darıyemez'e aittir; izinsiz kopyalanamaz, çoğaltılamaz, yeniden yayınlanamaz.
Tam metin: [LICENSE](./LICENSE) (kaynağı `data/site.json` → `telif`).
<!-- /telif -->

**Siteyi aç:** [https://earthbasespace.github.io/hackathon/](https://earthbasespace.github.io/hackathon/)

Lisans ve lisansüstü öğrencilerin NASA verisine dayanan, tarayıcıda çalışan 3D bir Ay üssü simülasyonu tasarladığı yarışmanın statik sitesi. TR/EN.

## Yapı

- Herkese açık: `index.html`, `hakkinda.html`, `juri.html`, `takimlar.html`, `oduller.html`
- İç katman (`ic.html` merkez): Brief (`gorev`, `nihai-sonuc`, `degerlendirme`, `teslim`, `takvim`, `takim-rolleri`), `adimlar`, Kaynaklar (`kaynaklar`, `vaka-analizleri`), Eğitimler (`yol-haritasi`), `ic-takimlar`, Referanslar (`referanslar`, `referanslar-yazilimlar`, `referanslar-ajanslar`, `referanslar-vaka`)
- `assets/css/style.css`, `assets/js/` (`i18n.js`, `main.js`, `auth.js`, `calendar.js`; eski sayfa betikleri `ortak.js`, `gorev.js`, `kaynaklar.js`, `yol-haritasi.js`)
- `i18n/tr.json`, `i18n/en.json` — sözlükler; HTML'de `data-i18n="anahtar"`
- `data/` — `site.json` (görev metni, telif), `phases.json` (fazlar), `kaynaklar.json`, `events.json` (takvim), `teams.json`, `people.json`, `links.json` (kurumlar, `form_url`)
- `assets/fonts/` — Saira ve Inter (SIL OFL), yerelde barındırılır
- `kit/` — başlangıç kiti (5 dosya + `baslangic-kiti.zip`)

## Araçlar

```bash
python3 tools/kabuk-esitle.py   # menü/alt bilgi değişince: tüm sayfaların kabuğunu yeniden yazar
python3 tools/i18n-esitle.py    # tr.json'u sayfalardan günceller, eksik TR/EN anahtarlarını listeler
```

## Yayından önce (push'tan önce çalıştır)

```bash
sh tools/stamp-version.sh   # CSS/JS ?v= etiketini ve alt bilgideki "Sürüm" yazısını günceller
sh tools/kit-zip.sh         # kit/ değiştiyse zip'i yeniden üretir (en son)
```

`stamp-version.sh` çalıştırılmazsa tarayıcılar eski CSS/JS dosyasını önbellekten kullanabilir; sayfa yeni veriyle eski kodu birleştirip bozuk görünür. `data/*.json` zaten her açılışta taze çekilir (`cache: 'no-cache'`).

## Yerelde çalıştırma

Veriler `fetch` ile yüklendiği için dosyayı doğrudan açmak yerine bir sunucu kullan:

```bash
python3 -m http.server 8000
```

Sonra `http://localhost:8000` adresini aç.

Build adımı, framework, CDN ya da dış font yoktur. Tüm bağlantılar göreli olduğundan site başka bir hesaba/adrese taşınabilir.
