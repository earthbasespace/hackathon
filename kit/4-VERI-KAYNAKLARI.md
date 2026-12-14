# 4 · Veri Kaynakları

> Sitedeki "Kaynaklar" sayfasıyla aynı liste. Öğrenci siteden veri çekmez: bu dosya yeterlidir,
> gerçek veriyi Claude Code doğrudan NASA'dan alır.

## Altın kural: veri dürüstlüğü

1. **Gerçek veri** ile **oyun kuralı** ayrıdır. Arayüzde ve belgelerde karıştırma.
2. Uydurma ya da tahmini bir sayı **NASA verisi gibi gösterilmez**. Oyun kuralıysa "oyun kuralı" yaz.
3. Gerçek veri çekildiğinde bir **kopya (snapshot)** olarak `src/data/` içine kaydedilir; her kayıtta `source`, `url`, `fetchedAt` (çekilme tarihi) ve `license` bulunur.
4. Canlı veri çekilirse, 6 saniyelik zaman aşımı ve kopyaya geri dönüş olur. Arayüz **CANLI** ya da **KAYITLI + tarih** rozeti gösterir. Kopya **asla canlı diye etiketlenmez.**
5. Bilgi emin değilsen kaynağını yaz ya da "doğrulanmadı" de.
6. NASA logosu, bayrağı ya da görev yaması kullanılmaz. Kurum adı yalnızca veri kaynağı olarak geçer.
7. Arayüzde her sayının yanında kısa kaynak adı (örneğin "NASA kütle dengesi") ya da "örnek oyun değeri" yazar. Yüzdeler oyun puanıdır.
8. **Her sayı iki türden biridir:** kaynaklı NASA / uzay verisi ya da "Oyun" etiketli değer. Başka tür yoktur.
9. **Oyun değeri gerçek veriyle çelişemez.** Çelişirse gerçek veri geçerlidir.
10. **Doğrulanamayan sayı gösterilmez;** yalnızca yön gösterilir (örneğin "artar", "azalır").
11. **Her yapının tek etiketi vardır:** NASA ya da Oyun (liste `2-GOREV-VE-CEKIRDEK.md` §4'te). Açılma günü, yapım süresi ve adet sınırı Oyun'dur.

## Kullanılacak NASA sayıları (yalnızca bunlar)

| Konu | Değer | Kaynak |
|---|---|---|
| Oksijen | Kişi başı günde 0,89 kg | NASA kütle dengesi |
| İçme suyu | Kişi başı günde 2,79 kg | NASA kütle dengesi |
| Yiyecek | Kişi başı günde 1,76 kg | NASA kütle dengesi |
| CO2 | Kişi başı günde 1,08 kg | NASA kütle dengesi |
| Su ve enerji alt sınırı | Günde en az 2,5 L su, 3.035 kcal | NASA-STD-3001 |
| Güç | ISRU (yerinde kaynak üretimi) en büyük tüketici | NASA |
| Reaktör mesafesi | Fisyon reaktörü habitattan 1 km'den uzak | NASA |
| Ay üssü | 3 faz (2032'ye kadar); önce güneşli sırtlarda paneller (direk 20 m'ye kadar), sonra fisyon | NASA Moon Base |

- **Hijyen suyu** için NASA sabit bir sayı vermez: oyunda **örnek oyun değeri** olarak yazılır.
- **NASA-STD-3001** güncel sürümü: Cilt 2, Rev F (2026). Hacim sayısı kullanılmaz.
- Temiz / kirli bölge ayrımı NASA NextSTEP habitat çalışmalarından gelir (ilke olarak, sayı olmadan).

## Yapıların NASA dayanağı

| Yapı(lar) | Dayanak | Kaynak |
|---|---|---|
| Reaktör, soğutma | Fisyon yüzey gücü; radyatörle ısı atımı | https://www.nasa.gov/exploration-systems-development-mission-directorate/fission-surface-power/ |
| Batarya, elektrik rölesi | Enerji depolama; kablo ya da kablosuz güç iletimi (çalışma aşamasında) | https://ntrs.nasa.gov/citations/20220005105 |
| Yaşam desteği, su geri kazanım | ISS yaşam destek sistemi; su yaklaşık %98 geri kazanılır | https://www.nasa.gov/missions/station/iss-research/nasa-achieves-water-recovery-milestone-on-international-space-station/ |
| Uyku alanı, mutfak, hijyen ve egzersiz, revir | Uyku yeri, beslenme, egzersiz ve tıbbi sistem gereklilikleri | NASA-STD-3001 Cilt 2 |
| Radyasyon sığınağı | Güneş patlaması için sığınak tasarımları | https://ntrs.nasa.gov/citations/20150001237 |
| Koridor, hava kilidi | Modüller birbirine bağlanır; hava kilitleri | https://www.nasa.gov/moonbase-systems/ |
| İniş alanı, kargo iniş aracı | Hazırlanmış iniş yüzeyleri; kargo iniş araçları | https://www.nasa.gov/moonbase-systems/ |
| Keşif rover, kamyon, dozer | Ay araçları; lojistik taşıma; yüzey hazırlama ve setler | https://www.nasa.gov/moonbase-systems/ |
| Ekskavatör | Regolit kazan robot (IPEx) | https://www.nasa.gov/infrastructure-pilot-excavator/ |
| Su rafinerisi, maden sahası | Kutuptaki buzdan su çıkarma; maden sahası çalışmaları | https://ntrs.nasa.gov/citations/20205008303 |
| Bilim istasyonu | Ay üssünde bilim istasyonları | https://www.nasa.gov/wp-content/uploads/2026/03/building-the-moon-base.pdf |

**İki NASA bilgisi (kural için):**
- İnişte roketin kaldırdığı toz ve taş yakındaki donanıma zarar verir: Apollo 12 inişi yaklaşık 160 m ötedeki Surveyor 3'ü aşındırdı. https://ntrs.nasa.gov/citations/20120008741
- Ay'da çoğu yerde gece yaklaşık 14 Dünya günü sürer; kutuplara yakın yerlerde süre değişir. https://ntrs.nasa.gov/citations/20080034478

## Ay ve su: iki kısa not
- Ay'da yaklaşık 14 gün gündüz, 14 gün gece olur; gece güneş enerjisi kesilir.
- Su, elektrolizle oksijene ve yakıta dönüştürülebilir.
Kaynak: TÜBİTAK UZAY sunumu, https://www.youtube.com/watch?v=pBWFY5Sm9AA

## NASA ve ortak kaynaklar

| Kaynak | Ne işe yarar | Oyunda neye dönüşür | Bağlantı |
|---|---|---|---|
| **NASA Açık API** | Birçok NASA veri setine tek girişten erişim | Verileri otomatik çekme | https://api.nasa.gov |
| **OSDR** (Açık Bilim Veri Deposu) | Uzay yaşamı ve astronot sağlığı araştırmaları | Mürettebat sağlığı kuralları için dayanak | https://osdr.nasa.gov |
| **RadLab** | Radyasyon dozu ölçümleri | Doz sınırı ve korunma kuralları | bağlantı teyit bekliyor (OSDR içinde aranabilir) |
| **Mars Trek** | Gerçek Mars yüzey ve arazi haritaları | Yerleşim alanı ve arazi | https://trek.nasa.gov/mars/ |
| **Moon Trek** | Gerçek Ay yüzeyi verisi | İniş bölgesi seçimi | https://trek.nasa.gov/moon/ |
| **NASA Moon Base (sistemler)** | Ay üssü planı ve sistemleri | Bölge, güç ve yerleşim kuralları | https://www.nasa.gov/moonbase-systems/ |
| **Moon Base User's Guide** (PDF) | Ay üssü mimarisi kullanıcı kılavuzu | Fazlar, yerleşim, güç | https://nasa.gov/wp-content/uploads/2026/04/moon-base-architecture-users-guide.pdf |
| **Building the Moon Base** (PDF) | Ay üssünün nasıl kurulacağı | Fazlar ve yerleşim sırası | https://www.nasa.gov/wp-content/uploads/2026/03/building-the-moon-base.pdf |
| **CSA** (Kanada Uzay Ajansı) | Kanada Uzay Ajansı'nın açık veri ve içerikleri | Ek içerik | https://www.asc-csa.gc.ca |

## Ek kaynaklar (kit güncellemesi)

NASA ve Türkiye Uzay Ajansı (TUA) dışında, doğrulanabilir ve herkesçe bilinen kaynaklar da kullanılabilir:
ESA, JAXA, CSA, USGS Astrogeology, LRO/LROC, NASA Moon Trek, TÜBİTAK Uzay, hakemli yayınlar ve NASA Space Apps
challenge sayfalarının kaynakları.

- **Kural:** kaynak adı ve bağlantısı yazılır; veri kopya olarak alınır (`source`, `url`, `fetchedAt`, `license`).
  Doğrulanamayan sayı **Oyun** rozetiyle çıkar ya da hiç gösterilmez (altın kural 10).
- **Kendi kaynağını ekle:** kaynağı aç, adres çubuğundaki bağlantıyı kopyala, Claude sohbetine ya da Claude Code'a
  yapıştır. Claude Code veriyi kopya olarak alır ve kaynağını yazar.
- Claude veriyi görmezden gelmez: her verinin oyunda nerede kullanıldığı karar günlüğüne yazılır, "Faz bitti" adımında doğrulanır.
- Yukarıdaki "Kullanılacak NASA sayıları" tablosu değişmez; ek kaynaktan gelen sayı ayrı satırda, kaynak adıyla yazılır.

## Esin kaynağı
- **NASA Moonbase Alpha**: NASA'nın Ay üssü oyunu, nasıl bir oyun olabileceğini görmek için. https://robotics.nasa.gov/moonbase-alpha-nasa-video-game/

## Araçlar
- **Claude:** fikir, araştırma ve kodlama yardımcısı.
- **three.js** (https://threejs.org): tarayıcıda 3D gösterim kütüphanesi.
- **Tripo** (https://developers.tripo3d.ai/tr/docs/cli): metin veya görselden 3D model. Not: yürünebilir iç mekân üretmez.

## Bölgeye göre neyi nerede arayacaksın (öneri)
- **Ay üssü yerleşimi ve güç:** NASA Moon Base sayfası ve iki PDF.
- **Arazi ve eğim:** Moon Trek veya Mars Trek'te bölgeyi seç; basitleştirip kendi kurallarına çevir.
- **Astronot sağlığı ve radyasyon sınırı:** OSDR ve RadLab; sayıyı kullanırsan kaynağını yaz.

## Her kullandığın kaynağı kaydet
Kullandığın her veri, model ya da dış kaynak için `karar-gunlugu.md` ya da `varliklar/KAYITLAR.md` içine
ad, bağlantı, tarih ve lisansı yaz. Sunumda bu liste kaynakçan olur.

© 2026 Said Bilal Darıyemez · Tüm hakları saklıdır
