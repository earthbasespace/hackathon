# kit/ — Başlangıç kiti

<!-- telif: tools/telif-esitle.sh üretir, elle düzenleme -->
© 2026 Said Bilal Darıyemez. Bu eğitim içeriğinin (videolar, yol haritası, başlangıç kiti ve site) telif hakkı Said Bilal Darıyemez'e aittir; izinsiz kopyalanamaz, çoğaltılamaz, yeniden yayınlanamaz.
Tam metin: [LISANS.txt](./LISANS.txt) (kaynağı `data/site.json` → `telif`).
<!-- /telif -->

Takımın Claude sohbetine ve Claude Code'a verdiği beş dosya. Bu dosyalar çalışmanın asıl kaynağıdır; sitedeki metinle çelişirse kit geçerlidir. Kit yalnızca Faz 0'da indirilir; sonraki fazlarda yeni dosya gerekmez.

## Tek paket

[baslangic-kiti.zip](./baslangic-kiti.zip) beş dosyanın hepsini ve `LISANS.txt` dosyasını içerir (zip içinde klasör yok). Zip açmak istemeyen dosyaları aşağıdan tek tek indirebilir.

| Dosya | Kime | Ne işe yarar |
|---|---|---|
| [1-DANISMAN-TALIMATI.md](./1-DANISMAN-TALIMATI.md) | Claude sohbet ve takım | Claude sohbetin rolü, Project kurulumu, faz döngüsü, karar kartı, ilk Claude Code promptu, devir notu ve karar günlüğü şablonları. |
| [2-GOREV-VE-CEKIRDEK.md](./2-GOREV-VE-CEKIRDEK.md) | Claude sohbet ve Claude Code | Görev, yapı listesi (zorunlu 24 / üst 35), çekirdek kurallar, ekran, karar noktaları, bu hafta yapılmayacaklar. |
| [3-FAZLAR.md](./3-FAZLAR.md) | Herkes (sohbet, Code, takım) | Sekiz fazın amacı, yapılacakları, karar kartları ve "bitti sayılır" maddeleri. Sitedeki yol haritasıyla aynıdır. |
| [4-VERI-KAYNAKLARI.md](./4-VERI-KAYNAKLARI.md) | Claude Code ve veri araştırmacısı | NASA ve ortak veri kaynakları, veri dürüstlüğü kuralları, kaynak kaydı. |
| [5-CLAUDE.md](./5-CLAUDE.md) | Claude Code | Claude Code'un çalışma ve kurulum kuralları, klasör yapısı. Proje kökünde `CLAUDE.md` adıyla durur. |

## Kullanım özeti

5 dosyayı indir → Claude'da yeni Project aç, dosyaları ekle → boş proje klasörünü Code'da seç, dosyaları sürükle → Claude sohbetin verdiği ilk promptu Code'a ver.

Ayrıntılı adımlar `1-DANISMAN-TALIMATI.md` dosyasının başındadır.

## Paketi yeniden üretmek (site bakımı için)

Kit dosyalarından biri değişince depo kökünde çalıştır:

```bash
sh tools/kit-zip.sh
```

Betik beş dosyanın varlığını kontrol eder, `kit/baslangic-kiti.zip` dosyasını yeniden oluşturur ve içeriğini listeler. Sonra zip'i de commit'le.
