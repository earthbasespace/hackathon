# Uzay Habitatı Yol Haritası

<!-- telif: tools/telif-esitle.sh üretir, elle düzenleme -->
© 2026 Said Bilal Darıyemez. Bu eğitim içeriğinin (videolar, yol haritası, başlangıç kiti ve site) telif hakkı Said Bilal Darıyemez'e aittir; izinsiz kopyalanamaz, çoğaltılamaz, yeniden yayınlanamaz.
Tam metin: [LICENSE](./LICENSE) (kaynağı `data/site.json` → `telif`).
<!-- /telif -->

**Siteyi aç:** [https://earthbasespace.github.io/hackathon/](https://earthbasespace.github.io/hackathon/)

Mimarlık öğrencilerinin bir haftada NASA verisine dayanan, tarayıcıda çalışan 3D bir habitat simülasyonu yapması için 4 sayfalık statik rehber site.

## Yapı

- `index.html`, `gorev.html`, `kaynaklar.html`, `yol-haritasi.html` — sayfalar (yalnızca iskelet)
- `data/site.json` — başlıklar, tarihler, ana sayfa ve görev metinleri
- `data/phases.json` — yol haritası fazları (`video` ve `dosyalar` alanları dahil)
- `data/kaynaklar.json` — kaynak listesi
- `assets/` — CSS, JS ve SVG dokular
- `kit/` — başlangıç kiti (5 dosya + `baslangic-kiti.zip`); zip'i `sh tools/kit-zip.sh` yeniden üretir
- `docs/` — ileride eklenecek belgeler
- `TEYIT-LISTESI.md` — teyit bekleyen bilgiler

İçeriği değiştirmek için yalnızca `data/*.json` dosyalarını düzenle. Metin içinde `` `kod` `` yazımı kod olarak, `TEYİT BEKLİYOR` ise işaretli etiket olarak gösterilir.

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
