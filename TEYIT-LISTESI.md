# TEYİT LİSTESİ

Sitede "TEYİT BEKLİYOR" olarak işaretli bilgiler. Teyit edilince ilgili JSON alanını (ve gerekiyorsa kit dosyasını) güncelle; işaret kendiliğinden kalkar.

| # | Dosya | Nerede görünür | Ne eksik |
|---|-------|----------------|----------|
| 1 | `data/site.json` → `tarihler[2]` | Ana sayfa, önemli tarihler şeridi | Ocak 2027 final jürisinin günü |
| 2 | `data/site.json` → `gorev` / `teslim` | Görev › Ne teslim edilir? | Resmî teslim formatı (kit/2 §7 de teyit bekliyor diyor) |
| 3 | `data/site.json` → `gorev` / `degerlendirme` | Görev › Değerlendirme | Değerlendirme ağırlıkları ve nihai ölçütler (kit/2 §8) |
| 4 | `data/site.json` → `gorev` / `takvim` | Görev › Takvim | Final jürinin günü (Ocak 2027) |
| 5 | `data/site.json` → `gorev` / `takvim` | Görev › Takvim | Ödül ayrıntısı (katılım sertifikası dışında; kitte geçmiyor) |
| 6 | `data/kaynaklar.json` → RadLab kartı (`url`) ve `kit/4-VERI-KAYNAKLARI.md` | Kaynaklar › NASA verileri › RadLab | RadLab bağlantısı (kit: "OSDR içinde aranabilir") |

## İşaretsiz ama dikkat

- Tripo komutları resmî belgeye göre doğrulandı (https://developers.tripo3d.com/en/docs/cli.md, tripo-cli 0.9.0): `npm install -g tripo-cli`, `tripo login --region ov|cn`, `tripo login --key`, `tripo doctor`, `tripo balance`, `tripo make <görsel>`, `--dry-run`. Sürüm değişirse resmî belge geçerlidir.
- Toplantı kararı: Tripo hesabı tripo3d.ai'de ücretsiz açılır; model üretimi API kredisiyle yapılır (Developer sayfasından yaklaşık 10 dolar, takım başına bir kişi). Web üyeliğinin kredisi API'ye geçmez. Faz 0'ın bitmesi için `tripo balance` sıfırdan büyük olmalı.
- Faz 0 dışındaki fazların `video` alanları boş; pop-up'ta "Video yakında" görünür.
- Başlangıç kiti yalnızca Faz 0'da indirilir (`kit/baslangic-kiti.zip`). Kit dosyaları değişirse `sh tools/kit-zip.sh` çalıştırılmalı; yoksa zip eski kalır.
