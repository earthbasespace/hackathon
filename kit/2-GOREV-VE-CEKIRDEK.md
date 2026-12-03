# 2 · Görev ve Çekirdek Kurallar

> Hem Claude sohbet hem Claude Code bu dosyayı okur. Buradaki sayıların çoğu
> **başlangıç değeridir**; takım karar kartlarıyla değiştirir.

## 1. Görev

Bir uzay habitatı simülasyonu tasarlayıp **tarayıcıda çalışan 3D bir uygulama** olarak yapıyorsunuz.

**Kitle:** lisans ve lisansüstü öğrenciler. Ürün bir çocuk oyunu değil;
yerleşim kararlarının sonuçlarını gösteren bir **simülasyon / tasarım test aracı**. Puan, süre
ve hikâye gibi oyun öğeleri istenirse eklenir, zorunlu değildir.

**Temel fikir:** Oyuncu (mimar) 10 modülden istediklerini bir ızgaraya yerleştirir. Yerleşim sonucu
değiştirir: koridorla bağlanan modül çalışır, yan yana gelenler birbirinin verimini etkiler, kaynaklar
her gün hesaplanır, **görev başarı yüzdesi** yerleşimin kalitesini gösterir.

## 2. Yöntem: sen karar verirsin

Teknik işi Claude Code yapar. Sizin işiniz **karar vermek, çıktıyı görmek, düzelttirmek**.
Her fazda sohbet size karar kartları sorar. Önerisi hazır olur, ama kendi seçeneğinizi yazabilirsiniz.
Özgünlük kararlarınızdan gelir: bölge, kurallar, yapı tasarımları.

## 3. İlke

**Her kararın bir bedeli olsun.** Bedava ve tamamen güvenli seçenek yoktur: her modül güç harcar
ve yer kaplar, her yerleşim bir şey kazandırıp bir şey kaybettirir.
**Basit ama doğru, güzel ama yanlıştan iyidir.**

## 4. Modüller: tam 10 tane

Takım 10 modülün **hepsini** Tripo ile hazırlar (bağlam modülleri dahil). Oyuncu simülasyonda
istediğini ekler. Adlar ve sayılar başlangıçtır; takım karar kartıyla değiştirebilir.
Sayıların yanında kaynak yazar; kaynak yoksa **örnek oyun değeri, değiştirebilirsiniz**.

| # | Modül | Tür | Ne yapar | Sayı |
|---|---|---|---|---|
| 1 | Yaşam desteği (oksijen) | zorunlu | Oksijen üretir, CO2 temizler | Kişi başı günde 0,89 kg O2, 1,08 kg CO2 (NASA kütle dengesi) |
| 2 | Güç | zorunlu | Tüm modüllere enerji verir | Yaşam desteği ve en büyük tüketici yerinde kaynak üretimi (ISRU) en çok enerjiyi harcar; oyunda güç, modül sayısı ve ekip sayısıyla ölçeklenir (örnek oyun değeri, değiştirebilirsiniz). |
| 3 | Uyku / özel yaşam alanı | zorunlu | Mürettebatı barındırır (temiz alan) | 4 kişi (örnek oyun değeri, değiştirebilirsiniz) |
| 4 | Sera | isteğe bağlı | Yiyecek üretir, ikmali azaltır | Kişi başı günde 1,76 kg yiyecek gerekir (NASA kütle dengesi); sera bunun %30'unu karşılar (örnek oyun değeri, değiştirebilirsiniz) |
| 5 | Su geri kazanım | isteğe bağlı | Kullanılmış suyu geri kazanır | Kişi başı günde 2,79 kg içme suyu (NASA kütle dengesi); hijyen suyu örnek oyun değeri |
| 6 | Mutfak ve gıda deposu | isteğe bağlı | Yiyecek israfını azaltır (temiz alan) | Kişi başı günde 3.035 kcal (NASA-STD-3001) |
| 7 | Hijyen ve egzersiz | isteğe bağlı | Sağlık ve konforu artırır (kirli alan) | Verim +%10 (örnek oyun değeri, değiştirebilirsiniz) |
| 8 | Bilim ve veri ölçüm istasyonu | isteğe bağlı | Görev başarısını artırır (temiz alan) | Başarı +%10 (örnek oyun değeri, değiştirebilirsiniz) |
| 9 | Rover garajı | ek | Bağlam katar; bilime küçük katkı | Başarı +%2 (örnek oyun değeri, değiştirebilirsiniz) |
| 10 | İniş alanı (uzay mekiği) | ek | Bağlam katar; ikmal noktası | Yaşam alanından uzak durur (örnek oyun değeri) |

- **Zorunlu** üç modülden biri eksikse üs kurulamaz.
- **İsteğe bağlı** modül konursa verim artar; konmazsa simülasyon yine oynanır.
- **Ek** modüller oyuna ve mimariye bağlam katar; verime katkısı küçüktür.

## 5. Çekirdek kurallar

1. **Bağlan ya da çalışma.** Modüller koridor ya da hava kilidiyle bağlanır. Bağlı olmayan modül gri görünür ve çalışmaz. (NASA: modüller düğüm ve hava kilidiyle bağlanır; üs tek küme olmak zorunda değildir.)
2. **Günlük denge.** Her gün modüller oksijen, su, yiyecek ve güç üretir ya da tüketir. Biri sıfıra inerse başarı yüzdesi hızla düşer.
3. **Komşuluk.** Yan yana gelen modüller birbirinin verimini değiştirir (aşağıdaki tablo).
4. **Mesafe.** Güç (reaktör) yaşam alanından **uzak** olmalıdır. NASA'ya göre fisyon reaktörü habitattan 1 km'den uzaktadır; oyunda bu ölçeklenir (en az 3 kare: örnek oyun değeri, değiştirebilirsiniz).
5. **Bölge.** Seçilen bölge güneş verimi, su erişimi ve ısı kaybını değiştirir:
   - **Krater kenarı (güneşli sırt):** güneş yüksek, su uzak. NASA Ay üssü planında paneller güneşli sırtlara kurulur.
   - **Kalıcı gölge:** buz bol, güneş yok, ısı kaybı yüksek.
   - **Mars ekvator ovası:** toz güneşi düşürür, CO2'den oksijen üretilebilir.
6. **Moral (0–100).** Uyku / özel alan, egzersiz ve hijyen varsa her gün artar, yoksa düşer; düşük moral verimi düşürür.
7. **Seçilirse:** olaylar (geri sayımlı ön uyarıyla), ikmal (iniş alanı varsa), bilim puanı, kütle bütçesi. Ayrıntı: `3-FAZLAR.md` Faz 2 ve 4.

### Komşuluk tablosu (hepsi örnek oyun değeri, ±%20)

Temiz alan: uyku, mutfak ve gıda deposu, bilim. Kirli alan: hijyen ve egzersiz.
(NASA NextSTEP habitat çalışmalarındaki temiz/kirli bölge ilkesi.)

| Yan yana | Etki |
|---|---|
| mutfak ve gıda deposu + uyku alanı | + |
| mutfak ve gıda deposu + bilim istasyonu | + |
| sera + su geri kazanım | + |
| sera + mutfak ve gıda deposu | + |
| mutfak + hijyen/egzersiz | − |
| uyku alanı + hijyen/egzersiz | − |
| güç (reaktör) + uyku alanı | − (mesafe kuralıyla uyumlu) |

### Başarı yüzdesi (örnek formül)

Yaşam desteği (oksijen/su/yiyecek karşılanma) %40 + mürettebat kapasitesi %20 + enerji dengesi %20 +
az ikmal %20. Hedef: sürenin sonunda %80. Bu **örnektir**, gerçek bir sabit gibi sunulmaz.

> **Önemli:** Çarpanlar ve yüzdeler **oyun kuralıdır**, NASA verisi değildir; arayüzde
> "oyun kuralı" diye yazılır. Yüzdeler oyun puanıdır. Gerçek veri yalnızca
> `4-VERI-KAYNAKLARI.md`'deki kaynaklardan gelir ve kaynağı gösterilir.

## 6. Ekran

- **Üst panel en fazla 3 grup:** Yaşam (oksijen, su/yiyecek, moral) · Enerji (güç) · Görev (başarı %, gün, bilim puanı).
  Her göstergede bar + sayı + ± akış. Sürekli görünür: "Mürettebat: N · Gün X/Y".
- Kaynak **%20'nin altına** inince göstergesi kırmızı yanıp söner; sorunlu modülün üstünde ikon belirir.
- **Yerleştirme önizlemesi:** modülü koymadan önce "önce → sonra" etkisi görünür (yeşil +, kırmızı −).
- **Zaman kontrolü:** duraklat / 1x / 2x; yanında "Gün geçir" düğmesi. Olay seçildiyse geri sayımlı uyarı şeridi.
- **Başarısızlıkta** kısa bir rapor (ne bitti, neden) ve "tekrar dene" düğmesi.
- Harita ya işe yarar ya da yoktur. Mümkünse gerçek bir Ay ya da Mars bölgesi kullanılır.

## 7. Karar noktaları (hangi fazda ne sorulur)

| Faz | Karar | Başlangıç önerisi |
|---|---|---|
| 1 | Bölge ve kısa hikâye | 1 bölge seç; Mars ovası ya da Ay kutbu |
| 2 | **Simülasyon süresi** | **10 gün** (7 ya da 14 de olur). Günde 1–1,5 dk, toplam 10–15 dk |
| 2 | Mürettebat · olaylar · kütle bütçesi (isteğe bağlı) | 4 kişi · güneş patlaması · kütle bütçesi kapalı |
| 2 | Modül listesi | Tam 10 modül: 3 zorunlu, 5 isteğe bağlı, 2 ek (yukarıdaki tablodan başla) |
| 2 | Bağlanma, komşuluk ve mesafe | Yukarıdaki tablolardan başla |
| 2 | Başarı formülü ve kaybetme koşulu | Yukarıdaki örnek formül |
| 3 | Yapı görselleri ve stil | Her modül için ayrı görsel (Flow / Gemini ya da kendi eskizi) |
| 3 | Tripo ile üretim | 10 modülün hepsi Tripo ile üretilir; önce standart doku, HD doku yalnızca son modellerde |
| 3 | Astronot figürü (isteğe bağlı) | 1 temsilci (çoğaltılır, rengi değişir) |
| 4 | Başta: eksik kart kontrolü | Mürettebat, olay, kütle, astronot günlükte yoksa sor |
| 4 | Denge sayıları | Ekip test edip ayarlar |
| 5 | Göstergeler ve uyarı biçimi | 3 grup: Yaşam, Enerji, Görev |
| 6 | Neyin sadeleşeceği | Test notlarına göre |
| 7 | Sunumda öne çıkacak kısım | Ekip seçer |

## 8. Bu hafta yapılmayacaklar

Personel ve vardiya ataması, kargo roketi paketleme oyunu, araç simülasyonu (dozer, tarayıcı; rover
garajı yalnızca duran bir modeldir, sürülmez),
onarım mini oyunu, elektrik ve boru için ayrı ağlar (tek bağlantı ağı yeterli),
Unity ve Blender. Zaman kalırsa sonradan eklenir.

## 9. Teslim (taslak; resmî biçim teyit bekliyor)

- Çalışan simülasyon bağlantısı (GitHub Pages); sunumda canlı oynanır
- İnternet olmadan çalışan yedek demo (veri gömülü) ve 60 saniyelik ekran kaydı
- Tek sayfa: "Hangi veriyi neden kullandık"
- Kısa sunum: problem, veri, kurallar, ekran görüntüleri, öğrenilenler
- Karar günlüğü (`karar-gunlugu.md`)

## 10. Değerlendirme (taslak)

Bilimsel doğruluk (veriyi doğru kullanma), mimari ve mekânsal kurgu, kullanıcı deneyimi (gösterge, uyarılar), özgünlük, sunum. Ağırlıklar ve nihai ölçütler jüri ile netleşecek (teyit bekliyor).

## 11. Takvim

8 Aralık 2026 başlangıç. 15 Aralık'ta ilk saat eleştiri, ardından 3 saatlik revizyon, son saat tekrar eleştiri; sıralama açıklanmaz. Final jüri Ocak 2027 (tarih teyit bekliyor).

© 2026 Said Bilal Darıyemez · Tüm hakları saklıdır
