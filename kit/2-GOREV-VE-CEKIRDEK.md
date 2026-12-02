# 2 · Görev ve Çekirdek Kurallar

> Hem Claude sohbeti hem Claude Code bu dosyayı okur. Buradaki sayıların çoğu
> **başlangıç değeridir**; takım karar kartlarıyla değiştirir.

## 1. Görev

Bir uzay habitatı simülasyonu tasarlayıp **tarayıcıda çalışan 3D bir uygulama** olarak yapıyorsunuz.

**Kitle:** lisans ve lisansüstü öğrenciler. Ürün bir çocuk oyunu değil;
yerleşim kararlarının sonuçlarını gösteren bir **simülasyon / tasarım test aracı**. Puan, süre
ve hikâye gibi oyun öğeleri istenirse eklenir, zorunlu değildir.

**Temel fikir:** Oyuncu (mimar) modülleri bir ızgaraya yerleştirir. Yerleşim sonucu değiştirir:
koridorla bağlanan modül çalışır, yan yana gelenler birbirinin verimini etkiler, kaynaklar
her gün hesaplanır, **misyon başarı yüzdesi** yerleşimin kalitesini gösterir.

## 2. Yöntem: sen karar verirsin

Teknik işi Claude Code yapar. Sizin işiniz **karar vermek, çıktıyı görmek, düzelttirmek**.
Her fazda sohbet size karar kartları sorar. Önerisi hazır olur, ama kendi seçeneğinizi yazabilirsiniz.
Özgünlük kararlarınızdan gelir: bölge, kurallar, yapı tasarımları.

## 3. Çekirdek: 5 kural (başlangıç değerleriyle)

1. **Bağlan ya da çalışma.** Her modül koridorla merkeze (hub/habitat) bağlı olmalı. Bağlı değilse gri görünür ve üretim yapmaz. Bağlantı kontrolü basit bir grafik taramasıdır (Code yazar).
2. **Günlük denge.** Her gün modüller oksijen, su, yiyecek ve güç üretir ya da tüketir. Herhangi biri sıfıra inerse başarı yüzdesi hızla düşer.
3. **Komşuluk.** Belirli modül çiftleri yan yana gelince verim ±%20 değişir. Başlangıç örnekleri:
   - sera + su arıtma: su verimi artar (+)
   - enerji modülü + yaşam modülü çok yakın: gürültü/ısı nedeniyle konfor düşer (−)
   - tehlikeli ünite (örneğin reaktör) habitattan en az N kare uzakta olmalı
4. **Bölge.** Seçilen bölge güneş verimi, su erişimi ve ısı kaybı çarpanlarını değiştirir. Başlangıç bölge kartları:
   - **Krater kenarı (güneşli sırt):** güneş enerjisi yüksek, su uzak
   - **Kalıcı gölge:** buz bol, güneş yok, ısı kaybı yüksek
   - **Mars ekvator ovası:** toz fırtınası güneşi düşürür, CO2'den oksijen üretilebilir
5. **Başarı yüzdesi.** Başlangıç formülü (ağırlıklı ortalama):
   yaşam desteği (oksijen/su/yiyecek karşılanma oranı) **%40** + mürettebat kapasitesi **%20** + enerji dengesi **%20** + Dünya'ya bağımlılığın azlığı (az ikmal) **%20**.
   Hedef: seçilen sürenin sonunda **%80**.

**Zorunlu ve isteğe bağlı modüller.** Her üste zorunlu modüller ve isteğe bağlı modüller vardır; zorunlu modüller eksikse üs kurulamaz. İsteğe bağlı modüller verimliliği artırır ya da azaltır (örnek değerler, NASA verisiyle kesinleşecek).

> **Önemli:** Yukarıdaki çarpanlar ve yüzdeler **oyun kuralıdır**, NASA verisi değildir.
> Arayüzde "oyun kuralı" olarak belirtilir. Gerçek veri yalnızca `4-VERI-KAYNAKLARI.md`'deki
> kaynaklardan gelir ve kaynağı gösterilir.

## 4. Karar noktaları (hangi fazda ne sorulur)

| Faz | Karar | Başlangıç önerisi |
|---|---|---|
| 1 | Bölge ve kısa hikâye | 1 bölge seç; Mars ovası ya da Ay kutbu |
| 2 | **Simülasyon süresi** | **10 gün** (7 ya da 14 de olur). Günde 1–1,5 dk, toplam 10–15 dk. 30 gün bir haftaya göre fazla uzun |
| 2 | Modül listesi | 8, 10 ya da 12 modül (habitat, enerji, su, sera, laboratuvar, koridor, depo…); örnek: 3 zorunlu, gerisi isteğe bağlı (takım kararı, kesin değerler NASA araştırmasından sonra) |
| 2 | Bağlanma ve komşuluk tablosu | Yukarıdaki örneklerden başla |
| 2 | Başarı formülü ve kaybetme koşulu | Yukarıdaki ağırlıklar |
| 3 | Yapı görselleri ve stil | Her modül için ayrı görsel (Flow / Gemini ya da kendi eskizi); modül sayısı (8 / 10 / 12) ve zorunlu modüller karar kartıyla kesinleşir |
| 3 | Tripo ile üretilecek model sayısı | 3–5 (diğer modüller basit blok olabilir) |
| 4 | Denge sayıları | Ekip test edip ayarlar |
| 5 | Göstergeler (en fazla 6) ve uyarı biçimi | 3 grup: Yaşam, Enerji, Misyon |
| 6 | Neyin sadeleşeceği | Test notlarına göre |
| 7 | Sunumda öne çıkacak kısım | Ekip seçer |

## 5. İyi bir simülasyon neye benzer (taslak ilkeler)

- **Tek ana gösterge paneli.** Bilgi ekranda dağılmaz. En fazla 6 gösterge, her birinde bar, sayı ve +/− akış.
- **Yazı yerine görsel.** Kritik seviyede (örneğin %20 altı) ilgili çubuk kırmızıya döner ve yanıp söner, sorunlu modülün üstünde ikon belirir. Yazılı liste isteğe bağlı.
- **Harita ya işe yarar ya da yoktur.** Yalnızca arazi bilgisini (eğim, buz, gölge) ya da sorun yerini gösterecekse eklenir.
- **Başarı yüzdesi her an görünür.**
- **Yerleşimin anlamı vardır.** Modülü başka yere koymak sonucu değiştirmelidir.
- **Gerçek veri ile oyun kuralı ayrıdır.** Karıştırılmaz.
- Mümkünse gerçek bir Ay ya da Mars bölgesi ve arazisi kullanılır.

## 6. Bu hafta yapılmayacaklar

Personel ve vardiya ataması, kargo roketi paketleme oyunu, araç simülasyonu (dozer, tarayıcı),
onarım mini oyunu, elektrik ve boru için ayrı ağlar (tek bağlantı ağı yeterli),
Unity ve Blender. Zaman kalırsa sonradan eklenir.

## 7. Teslim (taslak; resmî biçim teyit bekliyor)

- Çalışan simülasyon bağlantısı (GitHub Pages)
- Kısa sunum: problem, veri, kurallar, ekran görüntüleri, öğrenilenler
- Karar günlüğü (`karar-gunlugu.md`)

## 8. Değerlendirme (taslak)

Bilimsel doğruluk (veriyi doğru kullanma), mimari ve mekânsal kurgu, kullanıcı deneyimi (gösterge, uyarılar), özgünlük, sunum. Ağırlıklar ve nihai ölçütler jüri ile netleşecek (teyit bekliyor).

## 9. Takvim

8 Aralık 2026 başlangıç. 15 Aralık'ta ilk saat eleştiri, ardından 3 saatlik revizyon, son saat tekrar eleştiri; sıralama açıklanmaz. Final jüri Ocak 2027 (tarih teyit bekliyor).
